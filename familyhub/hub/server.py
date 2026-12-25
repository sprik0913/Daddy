"""The Family Hub web server. Run: python -m hub.server"""
import datetime as dt, ipaddress, itertools, json, logging, mimetypes, os, queue, re, socket, subprocess, sys, threading, time, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from . import assistant, home, recipes, weather
from .calendars import Calendars
from .store import DATA, Store, pay_allowances, public

WEB = Path(__file__).parent.parent / "web"
PHOTOS = DATA / "photos"
KINDS = {b"\xff\xd8\xff": "jpg", b"\x89PNG": "png", b"RIFF": "webp"}
log = logging.getLogger("hub")


def git(*args):
    r = subprocess.run(["git", "-C", str(WEB.parent), *args], capture_output=True, text=True, timeout=120, env={**os.environ, "GIT_TERMINAL_PROMPT": "0"})
    if r.returncode:
        raise RuntimeError(r.stderr.strip()[-300:])
    return r.stdout.strip()


def version():
    try:
        return git("rev-parse", "--short", "HEAD")
    except Exception:
        return ""


UPDATING = threading.Lock()


def update():
    with UPDATING:  # the button and the clock could ask at the same moment
        return fetch_newest()


def fetch_newest():
    """Fetch the newest hub. If it passes its own tests, restart both services a moment after replying; if not, go back."""
    old = git("rev-parse", "HEAD")
    git("pull", "--ff-only")
    changed = git("diff", "--name-only", old, "HEAD")
    if not changed:
        return {"updated": False}
    try:
        if "requirements.txt" in changed:
            subprocess.run([sys.executable, "-m", "pip", "install", "-r", str(WEB.parent / "requirements.txt")], check=True, timeout=600)
        for check in (["-c", "import hub.server"], ["-m", "unittest", "discover", "-s", "tests"]):
            subprocess.run([sys.executable, *check], cwd=WEB.parent, check=True, capture_output=True, timeout=300)
    except Exception:
        git("reset", "--keep", old)
        raise
    threading.Timer(1, lambda: subprocess.run(["systemctl", "--user", "--no-block", "restart", "familyhub"])).start()
    return {"updated": True}


class Hub:
    def __init__(self):
        self.store = Store()
        PHOTOS.mkdir(exist_ok=True)
        self.calendars = Calendars(self.store)
        self.weather = weather.Weather(self.store)
        self.radar = weather.Radar(self.store)
        self.alerts = weather.Alerts(self.store)
        self.assistant = assistant.Assistant(self.store, self.calendars, self.weather)
        self.home = home.Home(lambda: self.store.send({"type": "home"}))
        self.thinking = threading.Lock()
        self.version = version()

    def start(self):
        threading.Thread(target=self.calendars.run, daemon=True).start()
        threading.Thread(target=self.housekeeping, daemon=True).start()
        if os.environ.get("INVOCATION_ID"):  # only set when systemd runs the hub
            threading.Thread(target=self.keep_current, daemon=True).start()
        recipes.BEST.changed = lambda: self.store.send({"type": "book"})
        threading.Thread(target=recipes.BEST.run, daemon=True).start()

    def housekeeping(self):
        while True:
            try:
                self.store.backup()
                pay_allowances(self.store, dt.date.today())
                old = [i for i, t in self.store.all("timers").items() if t["end"] < time.time() - 3600]
                week = time.time() - 7 * 86400
                old_items = [i for i, t in self.store.all("items").items() if t["list"] != "prayer" and t.get("done") and t.get("doneAt", week + 1) < week]
                if old or old_items:
                    self.store.write([{"op": "delete", "col": "timers", "id": i} for i in old] + [{"op": "delete", "col": "items", "id": i} for i in old_items])
            except Exception:
                log.exception("housekeeping")
            time.sleep(3600)

    def keep_current(self, wait=600):
        """The Pi looks for a newer hub every ten minutes, all day."""
        bad = ""
        for n in itertools.count(1):
            time.sleep(wait)
            bad = self.look_for_newer(bad if n % 36 else "")  # after six hours try a failed one again, in case it was only the internet

    def look_for_newer(self, bad=""):
        """Returns a version that failed its tests, so it isn't tried again and again."""
        if any(t["end"] > time.time() for t in self.store.all("timers").values()):
            return bad  # never in the middle of a kitchen timer
        try:
            git("fetch", "--quiet")
            new = git("rev-parse", "@{upstream}")
        except Exception as e:
            log.info("couldn't look for a newer hub: %s", e)  # most likely the internet is out
            return bad
        if new == bad or new == git("rev-parse", "HEAD"):
            return bad
        try:
            update()
        except Exception:
            log.exception("update")
            return new
        return bad

    def state(self):
        host = socket.gethostname()
        today = dt.date.today()
        return {"docs": {c: {i: public(c, d) for i, d in self.store.all(c).items()} for c in self.store.docs},
                "book": recipes.BEST.all() + recipes.BOOK, "foods": len(recipes.BEST.LIST), "fun": assistant.FUN, "prayers": assistant.PRAYERS, "verse": assistant.verse(today), "today": today.isoformat(),
                "version": self.version, "hasKey": assistant.has_key(), "address": f"http://{host}.local:{PORT}"}

    def ask(self, text):
        try:
            said = self.home.hear(text)
        except ValueError as e:
            said = str(e)
        if said:
            return {"say": said}
        with self.thinking:
            return self.assistant.ask(text)


PORT = int(os.environ.get("FAMILYHUB_PORT", 8080))
hub = None


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def reply(self, body, code=200, kind="application/json", headers=()):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        for k, v in headers:
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def ours(self):
        """Only answer to the Pi's own names, so an outside website can't pose as the hub."""
        host = re.sub(r":\d+$", "", self.headers.get("Host", "")).strip("[]").lower()
        try:
            ok = not ipaddress.ip_address(host).is_global
        except ValueError:
            ok = host in ("localhost", socket.gethostname().lower()) or host.endswith((".local", ".lan", ".home"))
        if not ok:
            self.reply({"error": "unknown address"}, 403)
        return ok

    def do_GET(self):
        if not self.ours():
            return
        u = urllib.parse.urlsplit(self.path)
        q = {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}
        try:
            if u.path == "/api/state":
                return self.reply(hub.state())
            if u.path == "/api/live":
                return self.live()
            if u.path == "/api/calendar":
                a, b = (dt.date.fromisoformat(q[k]) for k in ("from", "to"))
                if not 0 <= (b - a).days <= 400:
                    raise ValueError("bad range")
                return self.reply(hub.calendars.between(a, b))
            if u.path == "/api/weather":
                return self.reply(hub.weather.get())
            if u.path == "/api/home":
                return self.reply(hub.home.state())
            if u.path == "/api/alerts":
                return self.reply({"alerts": hub.alerts.get()})
            if u.path == "/api/totals":
                return self.reply(hub.radar.totals())
            if m := re.fullmatch(r"/(radar|future|snow|rain)/([01])/(\d{10})", u.path):
                kind, zoom, at = m[1], int(m[2]), int(m[3])
                body = hub.radar.picture(zoom, at) if kind == "radar" else hub.radar.future(zoom, at) if kind == "future" else hub.radar.total(kind, zoom, at)
                return self.reply(body, kind="image/png", headers=[("Cache-Control", f"max-age={7200 if kind == 'radar' else 1200}")])
            if u.path == "/api/recipes":
                return self.reply(recipes.search_web(q.get("q", "")))
            return self.file(u.path)
        except (ValueError, KeyError) as e:
            self.reply({"error": str(e)}, 400)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:
            log.warning("%s: %s", u.path, e)
            self.reply({"error": "That didn't work. Is the internet up?"}, 502)

    def file(self, path):
        root, name = (PHOTOS, path[8:]) if path.startswith("/photos/") else (WEB, urllib.parse.unquote(path).lstrip("/") or "index.html")
        f = (root / name).resolve()
        if not f.is_relative_to(root.resolve()) or not f.is_file():
            return self.reply({"error": "not found"}, 404)
        kind = {".woff2": "font/woff2", ".js": "text/javascript; charset=utf-8", ".webmanifest": "application/manifest+json"}.get(f.suffix) or mimetypes.guess_type(f.name)[0] or "application/octet-stream"
        extra = [("Cache-Control", "max-age=31536000" if root == PHOTOS or f.suffix == ".woff2" else "no-cache")]
        if f.suffix == ".html":
            extra.append(("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; frame-ancestors 'self'"))
            kind += "; charset=utf-8"
        self.reply(f.read_bytes(), kind=kind, headers=extra)

    def live(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True
        line = hub.store.listen()
        try:
            self.wfile.write(b"retry: 2000\n\n")
            self.wfile.flush()
            while True:
                try:
                    msg = f"data: {json.dumps(line.get(timeout=20))}\n\n"
                except queue.Empty:
                    msg = ": still here\n\n"
                self.wfile.write(msg.encode())
                self.wfile.flush()
        except OSError:
            pass
        finally:
            hub.store.unlisten(line)

    def do_POST(self):
        if not self.ours():
            return
        size = int(self.headers.get("Content-Length") or 0)
        kind = self.headers.get("Content-Type", "").split(";")[0]
        photo = self.path == "/api/photo"
        # A browser won't let another website send these types here without permission.
        if size > (15_000_000 if photo else 1_000_000) or kind != ("application/octet-stream" if photo else "application/json"):
            self.close_connection = True
            return self.reply({"error": "not accepted"}, 415)
        body = self.rfile.read(size)
        try:
            if photo:
                ext = next((e for sig, e in KINDS.items() if body.startswith(sig)), None)
                if not ext:
                    raise ValueError("Photos need to be JPG, PNG or WebP.")
                name = f"{int(time.time() * 1000)}{os.urandom(4).hex()}.{ext}"
                (PHOTOS / name).write_bytes(body)
                return self.reply({"id": hub.store.add("photos", {"file": name, "at": time.time()})})
            data = json.loads(body or b"{}")
            self.reply(self.post(self.path, data))
        except (ValueError, KeyError, TypeError) as e:
            self.reply({"error": str(e)}, 400)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:
            log.exception(self.path)
            self.reply({"error": "That didn't work. Is the internet up?"}, 502)

    def post(self, path, d):
        if path == "/api/write":
            ops = d["ops"]
            if any(o.get("col") == "feeds" and o.get("op") != "delete" for o in ops):
                raise ValueError("use /api/feed")
            files = [hub.store.get("photos", str(o.get("id"))).get("file") for o in ops if o.get("col") == "photos" and o.get("op") == "delete"]
            ids = hub.store.write(ops)
            for f in filter(None, files):
                (PHOTOS / Path(f).name).unlink(missing_ok=True)
            if any(o["col"] == "feeds" for o in ops):
                hub.calendars.kick.set()
            return {"ids": ids}
        if path == "/api/ask":
            return hub.ask(str(d.get("text", "")))
        if path == "/api/import":
            url = str(d["url"]).strip()
            have = next((i for i, r in hub.store.all("recipes").items() if r.get("source") == url), None)
            return {"id": have or hub.store.add("recipes", recipes.from_url(url))}
        if path == "/api/feed":
            url = str(d["url"]).strip()
            if not re.match(r"(https|webcal)://", url):
                raise ValueError("The link should start with https:// or webcal://")
            i = hub.store.add("feeds", {"name": str(d.get("name") or "Calendar")[:60], "who": d.get("who") or [], "url": url, "status": "Loading"})
            hub.calendars.kick.set()
            return {"id": i}
        if path == "/api/home":
            what = str(d["what"])
            return hub.home.scan() if what == "scan" else hub.home.link() if what == "link" else hub.home.do(str(d.get("id", "")), what, d.get("value"))
        if path == "/api/update":
            return update()
        if path == "/api/town":
            place = weather.find_town(str(d["town"]))
            if not place:
                raise ValueError("I couldn't find that town. Try the ZIP code.")
            hub.store.write([{"op": "merge", "col": "settings", "id": "main", "data": place}])
            return place
        if path == "/api/key":
            key = str(d.get("key", "")).strip()
            if not key:
                assistant.KEYFILE.unlink(missing_ok=True)
            elif not key.startswith("sk-ant-"):
                raise ValueError("Claude keys start with sk-ant-")
            else:
                with open(os.open(assistant.KEYFILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as f:
                    f.write(key)
            return {"hasKey": assistant.has_key()}
        raise ValueError("unknown request")


def main():
    global hub
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    hub = Hub()
    hub.start()
    ThreadingHTTPServer.daemon_threads = True
    log.info("Family Hub is on http://localhost:%s", PORT)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()


if __name__ == "__main__":
    main()
