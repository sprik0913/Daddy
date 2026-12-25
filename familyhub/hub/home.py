"""Lights, plugs, speakers and TVs on the home Wi-Fi. Everything is found and run on the network itself, with no accounts and no cloud.
Works with Philips Hue, TP-Link Kasa, Sonos and Roku. Only talks to addresses inside the house."""
import concurrent.futures, html, http.client, ipaddress, json, logging, os, re, socket, struct, threading, time
from .store import DATA

log = logging.getLogger("home")
FILE = DATA / "home.json"
KASA_PORT = 9999
LOOKING_FOR = ("ssdp:all", "roku:ecp", "urn:schemas-upnp-org:device:ZonePlayer:1", "upnp:rootdevice")
APPS = ("netflix", "youtube", "disney", "prime video", "hulu", "max", "hbo max", "espn", "peacock", "paramount", "apple tv", "plex", "pandora", "spotify", "youtube tv")
KEYS = {"Home", "Back", "Up", "Down", "Left", "Right", "Select", "Play", "VolumeUp", "VolumeDown", "VolumeMute", "PowerOff", "PowerOn"}


class Missing(ValueError):
    pass


def inside(host):
    """True for an address in the house, so nothing found here can point the hub at the internet."""
    try:
        a = ipaddress.ip_address(host)
    except ValueError:
        return False
    return a.version == 4 and a.is_private and not a.is_multicast and not a.is_unspecified


def call(host, port, method, path, body=None, headers=None, wait=3):
    if not inside(host):
        raise ValueError("not in this house")
    c = http.client.HTTPConnection(host, port, timeout=wait)
    try:
        c.request(method, path, body if body is not None else ("" if method == "POST" else None), headers or {})
        r = c.getresponse()
        return r.status, r.read(2_000_000).decode("utf-8", "replace")
    finally:
        c.close()


def tag(xml, name):
    m = re.search(rf"<(?:\w+:)?{name}(?:\s[^>]*)?>(.*?)</(?:\w+:)?{name}>", xml, re.S)
    return html.unescape(m[1]).strip() if m else ""


# ---------- Kasa plugs, switches and bulbs ----------
def scramble(text):
    k, out = 171, bytearray()
    for b in text.encode():
        k ^= b
        out.append(k)
    return bytes(out)


def unscramble(data):
    k, out = 171, bytearray()
    for b in data:
        out.append(k ^ b)
        k = b
    return out.decode("utf-8", "replace")


def kasa(host, ask, port=None):
    if not inside(host):
        raise ValueError("not in this house")
    with socket.create_connection((host, port or KASA_PORT), timeout=3) as s:
        body = scramble(json.dumps(ask))
        s.sendall(struct.pack(">I", len(body)) + body)

        def take(n):
            got = b""
            while len(got) < n:
                more = s.recv(n - len(got))
                if not more:
                    raise OSError("hung up")
                got += more
            return got
        size = struct.unpack(">I", take(4))[0]
        if size > 1_000_000:
            raise OSError("too long")
        return json.loads(unscramble(take(size)))


def kasa_parts(host, info, port):
    """One entry for a plug or switch, or one for each outlet on a strip."""
    bulb = "light_state" in info
    kind = "light" if bulb or re.match(r"(HS2|KS2|ES2|KL|LB)", info.get("model", "")) else "plug"
    base = {"maker": "kasa", "host": host, "port": port, "kind": kind, "bulb": bulb, "dims": "brightness" in info or bool(bulb and info.get("is_dimmable", 1))}
    if info.get("children"):
        return [{**base, "id": f"kasa-{info['deviceId']}-{c['id']}", "name": c.get("alias") or "Outlet", "child": c["id"] if len(c["id"]) > 2 else info["deviceId"] + c["id"]} for c in info["children"]]
    return [{**base, "id": "kasa-" + info["deviceId"], "name": info.get("alias") or info.get("model", "Plug")}]


# ---------- Sonos ----------
def sonos(d, service, action, args="", at=None):
    path = {"AVTransport": "/MediaRenderer/AVTransport/Control", "RenderingControl": "/MediaRenderer/RenderingControl/Control", "ZoneGroupTopology": "/ZoneGroupTopology/Control"}[service]
    body = f'<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body><u:{action} xmlns:u="urn:schemas-upnp-org:service:{service}:1">{args}</u:{action}></s:Body></s:Envelope>'
    code, text = call(*(at or (d["host"], d["port"])), "POST", path, body, {"Content-Type": 'text/xml; charset="utf-8"', "SOAPACTION": f'"urn:schemas-upnp-org:service:{service}:1#{action}"'})
    if code >= 300:
        raise ValueError(f"Nothing is ready to play on {d['name']}. Start some music from the Sonos app first." if action == "Play" else f"{d['name']} didn't take that.")
    return text


def leader(d):
    """In a group only one speaker takes play and pause."""
    groups = tag(sonos(d, "ZoneGroupTopology", "GetZoneGroupState"), "ZoneGroupState")
    for boss, inner in re.findall(r'<ZoneGroup [^>]*Coordinator="([^"]+)"[^>]*>(.*?)</ZoneGroup>', groups, re.S):
        if d["uuid"] in inner:
            m = re.search(rf'UUID="{re.escape(boss)}"[^>]*Location="http://([\d.]+):(\d+)', inner)
            if m and inside(m[1]):
                return m[1], int(m[2])
    return d["host"], d["port"]


ZERO = "<InstanceID>0</InstanceID>"


class Home:
    def __init__(self, changed=lambda: None):
        self.changed = changed
        self.lock = threading.Lock()
        self.scanning = threading.Lock()
        self.saved = {"devices": {}, "hue": {}, "hidden": []}
        self.cache, self.at, self.looked = None, 0, 0
        try:
            self.saved.update(json.loads(FILE.read_text()))
        except (OSError, ValueError):
            pass

    def keep(self):
        tmp = FILE.with_suffix(".tmp")
        with open(os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as f:  # it holds the key to the Hue box
            json.dump(self.saved, f)
        tmp.replace(FILE)

    # ---------- finding things ----------
    def shout(self, wait=4):
        """Ask the whole house who's there. Returns the answers as (address, headers)."""
        found = []
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_TTL, 2)
            s.settimeout(.4)
            end = time.time() + wait
            for n in range(2):
                for st in LOOKING_FOR:
                    try:
                        s.sendto(f'M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: "ssdp:discover"\r\nMX: 2\r\nST: {st}\r\n\r\n'.encode(), ("239.255.255.250", 1900))
                    except OSError as e:
                        log.info("looking: %s", e)
                stop = end if n else time.time() + 1
                while time.time() < stop:
                    try:
                        data, (host, _) = s.recvfrom(65535)
                    except OSError:
                        continue
                    found.append((host, dict((k.strip().lower(), v.strip()) for k, _, v in (l.partition(":") for l in data.decode("utf-8", "replace").split("\r\n")[1:]) if v)))
        finally:
            s.close()
        return found

    def shout_kasa(self, wait=2.5):
        found = {}
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
            s.settimeout(.4)
            end = time.time() + wait
            for _ in range(2):
                try:
                    s.sendto(scramble('{"system":{"get_sysinfo":{}}}'), ("255.255.255.255", KASA_PORT))
                except OSError as e:
                    log.info("looking: %s", e)
            while time.time() < end:
                try:
                    data, (host, _) = s.recvfrom(65535)
                    found[host] = json.loads(unscramble(data))["system"]["get_sysinfo"]
                except (OSError, ValueError, KeyError, TypeError):
                    continue
        finally:
            s.close()
        return found

    def meet(self, host, h):
        """Work out what answered. The address has to be the one that sent the answer."""
        m = re.match(r"http://([\d.]+):(\d+)(/\S*)?$", h.get("location", ""))
        if not m or m[1] != host or not inside(host):
            return []
        port = int(m[2])
        if "hue-bridgeid" in h:
            return [("hue", h["hue-bridgeid"].lower(), host, port)]
        if "roku" in h.get("st", "") + h.get("usn", "").lower():
            _, x = call(host, port, "GET", "/query/device-info")
            i = tag(x, "serial-number") or host
            return [{"id": "roku-" + i, "maker": "roku", "kind": "tv", "host": host, "port": port, "name": tag(x, "user-device-name") or tag(x, "friendly-device-name") or "TV"}]
        if "zoneplayer" in (h.get("st", "") + h.get("usn", "") + h.get("server", "")).lower():
            _, x = call(host, port, "GET", "/xml/device_description.xml")
            u = tag(x, "UDN").removeprefix("uuid:")
            return [{"id": "sonos-" + u, "uuid": u, "maker": "sonos", "kind": "speaker", "host": host, "port": port, "name": tag(x, "roomName") or "Speaker"}] if u else []
        return []

    def scan(self):
        with self.scanning:
            self.looked = time.time()
            with concurrent.futures.ThreadPoolExecutor(8) as pool:
                a, b = pool.submit(self.shout), pool.submit(self.shout_kasa)
                seen = {}
                for host, h in a.result():  # one thing answers several times; keep the answer that says what it is
                    key = (host, h.get("location", ""))
                    if key not in seen or re.search("roku|zoneplayer", h.get("st", "").lower()):
                        seen[key] = h
                jobs, new, hues = [pool.submit(self.meet, host, h) for (host, _), h in seen.items()], [], {}
                for j in jobs:
                    try:
                        for x in j.result():
                            if isinstance(x, tuple):
                                hues[x[1]] = {"host": x[2], "port": x[3]}
                            else:
                                new.append(x)
                    except Exception as e:
                        log.info("couldn't meet a device: %s", e)
                for host, info in b.result().items():
                    try:
                        new += kasa_parts(host, info, KASA_PORT)
                    except KeyError as e:
                        log.info("odd plug: %s", e)
            with self.lock:
                for x in new:
                    self.saved["devices"][x["id"]] = x
                for i, x in hues.items():
                    self.saved["hue"].setdefault(i, {}).update(x)
                self.keep()
            self.at = 0
        self.changed()
        return self.state()

    def link(self):
        """After someone presses the button on the Hue box."""
        why = "I don't see a Hue box. Tap Find my stuff first."
        for i, b in list(self.saved["hue"].items()):
            if b.get("user"):
                continue
            try:
                r = json.loads(call(b["host"], b["port"], "POST", "/api", json.dumps({"devicetype": "familyhub#wall"}))[1])[0]
            except (OSError, ValueError, LookupError, http.client.HTTPException):
                why = "The Hue box didn't answer. Is it plugged in?"
                continue
            if "success" in r:
                with self.lock:
                    b["user"] = r["success"]["username"]
                    self.keep()
                self.at = 0
                self.changed()
                return self.state()
            why = "Press the round button on top of the Hue box, then tap Connect within 30 seconds."
        raise ValueError(why)

    # ---------- how everything is right now ----------
    def rooms(self, i, b):
        """A Hue box gives its rooms, and any light that isn't in one."""
        base = {"maker": "hue", "kind": "light", "dims": True, "bridge": i}
        try:
            got = json.loads(call(b["host"], b["port"], "GET", f"/api/{b['user']}")[1])
            groups = {k: g for k, g in got["groups"].items() if g.get("type") in ("Room", "Zone") and g.get("lights")}
        except (OSError, ValueError, KeyError, TypeError, AttributeError, http.client.HTTPException):
            return [{**base, "id": f"hue-{i}", "name": "Hue lights", "gone": True}]
        inrooms = {l for g in groups.values() for l in g["lights"]}
        out = [{**base, "id": f"hue-{i}-g{k}", "path": f"groups/{k}/action", "name": g["name"], "on": bool(g.get("state", {}).get("any_on")), "level": round(g.get("action", {}).get("bri", 254) / 2.54)} for k, g in groups.items()]
        return out + [{**base, "id": f"hue-{i}-l{k}", "path": f"lights/{k}/state", "name": l["name"], "on": bool(l["state"].get("on")), "level": round(l["state"].get("bri", 254) / 2.54), "gone": not l["state"].get("reachable", True)} for k, l in got.get("lights", {}).items() if k not in inrooms]

    def look(self, d):
        """The live state of one thing."""
        try:
            if d["maker"] == "kasa":
                i = kasa(d["host"], {"system": {"get_sysinfo": {}}}, d["port"])["system"]["get_sysinfo"]
                if d.get("child"):
                    c = next(c for c in i["children"] if d["child"].endswith(c["id"]))
                    return {**d, "on": bool(c["state"])}
                if d["bulb"]:
                    l = i["light_state"]
                    return {**d, "on": bool(l["on_off"]), "level": l.get("brightness", l.get("dft_on_state", {}).get("brightness", 100))}
                return {**d, "on": bool(i["relay_state"]), "level": i.get("brightness", 100)}
            if d["maker"] == "sonos":
                at = leader(d)
                state = tag(sonos(d, "AVTransport", "GetTransportInfo", ZERO, at), "CurrentTransportState")
                what = tag(sonos(d, "AVTransport", "GetPositionInfo", ZERO, at), "TrackMetaData")
                vol = tag(sonos(d, "RenderingControl", "GetVolume", ZERO + "<Channel>Master</Channel>"), "CurrentVolume")
                return {**d, "on": state in ("PLAYING", "TRANSITIONING"), "level": int(vol or 0), "now": " by ".join(filter(None, (tag(what, "title"), tag(what, "creator"))))[:120]}
            if d["maker"] == "roku":
                _, x = call(d["host"], d["port"], "GET", "/query/device-info")
                code, a = call(d["host"], d["port"], "GET", "/query/active-app")
                return {**d, "on": tag(x, "power-mode") in ("", "PowerOn"), "now": tag(a, "app") if code == 200 else ""}
        except (OSError, ValueError, KeyError, TypeError, StopIteration, http.client.HTTPException) as e:
            log.info("%s: %s", d["name"], e)
        return {**d, "gone": True}

    def all(self):
        with self.lock:
            if self.cache is not None and time.time() - self.at < 3:
                return self.cache
            known, hues = list(self.saved["devices"].values()), [(i, b) for i, b in self.saved["hue"].items() if b.get("user")]
            out = []
            if known or hues:
                with concurrent.futures.ThreadPoolExecutor(12) as pool:
                    a, b = [pool.submit(self.rooms, *h) for h in hues], [pool.submit(self.look, d) for d in known]
                    out = [x for j in a for x in j.result()] + [j.result() for j in b]
            self.cache, self.at = out, time.time()
        if any(d.get("gone") for d in out) and time.time() - self.looked > 1800 and not self.scanning.locked():
            self.looked = time.time()  # the router may have given it a new address
            threading.Thread(target=self.scan, daemon=True).start()
        return out

    def state(self):
        order = {"light": 0, "plug": 1, "speaker": 2, "tv": 3}
        show = ("id", "kind", "maker", "name", "on", "level", "dims", "now", "gone")
        hidden = self.saved["hidden"]
        return {"devices": [{**{k: d[k] for k in show if k in d}, **({"hidden": True} if d["id"] in hidden else {})} for d in sorted(self.all(), key=lambda d: (order[d["kind"]], d["name"].lower()))],
                "link": any(not b.get("user") for b in self.saved["hue"].values())}

    # ---------- doing things ----------
    def do(self, i, what, value=None):
        if what in ("hide", "show"):
            with self.lock:
                self.saved["hidden"] = [x for x in self.saved["hidden"] if x != i] + ([i] if what == "hide" else [])
                self.keep()
            self.changed()
            return self.state()
        if what == "lights":  # every light, but never a plug: that could be the freezer
            todo = [d for d in self.all() if d["kind"] == "light" and not d.get("gone") and d["id"] not in self.saved["hidden"] and d.get("on") != bool(value)]
            with concurrent.futures.ThreadPoolExecutor(8) as pool:
                for j in [pool.submit(self.tell, d, "on" if value else "off", None) for d in todo]:
                    j.result()
        else:
            d = next((d for d in self.all() if d["id"] == i), None)
            if not d:
                raise Missing("I can't find that anymore. Tap Find my stuff.")
            r = self.tell(d, str(what), value)
            if what == "apps":
                return r
        self.at = 0
        self.changed()
        return self.state()

    def tell(self, d, what, value):
        try:
            return getattr(self, "tell_" + d["maker"])(d, what, value)
        except (OSError, http.client.HTTPException):
            raise ValueError(f"{d['name']} isn't answering. Is it plugged in?")

    def tell_hue(self, d, what, value):
        if d.get("gone") or "path" not in d:
            raise OSError
        b = self.saved["hue"][d["bridge"]]
        n = max(1, min(100, int(value))) if what == "level" else 0
        body = {"on": {"on": True}, "off": {"on": False}, "level": {"on": True, "bri": round(n * 2.54)}}[what]
        _, r = call(b["host"], b["port"], "PUT", f"/api/{b['user']}/{d['path']}", json.dumps(body))
        if '"error"' in r:
            raise ValueError(f"{d['name']} didn't take that.")

    def tell_kasa(self, d, what, value):
        n = max(1, min(100, int(value))) if what == "level" else 0
        if d["bulb"]:
            ask = {"smartlife.iot.smartbulb.lightingservice": {"transition_light_state": {"ignore_default": 1, "on_off": 0 if what == "off" else 1, **({"brightness": n} if n else {})}}}
        elif what == "level":
            ask = {"smartlife.iot.dimmer": {"set_brightness": {"brightness": n}}, "system": {"set_relay_state": {"state": 1}}}
        else:
            ask = {"system": {"set_relay_state": {"state": {"on": 1, "off": 0}[what]}}}
        if d.get("child"):
            ask["context"] = {"child_ids": [d["child"]]}
        kasa(d["host"], ask, d["port"])

    def tell_sonos(self, d, what, value):
        if what == "level":
            return void(sonos(d, "RenderingControl", "SetVolume", f"{ZERO}<Channel>Master</Channel><DesiredVolume>{max(0, min(100, int(value)))}</DesiredVolume>"))
        action = {"on": "Play", "off": "Pause", "next": "Next", "back": "Previous"}[what]
        sonos(d, "AVTransport", action, ZERO + ("<Speed>1</Speed>" if action == "Play" else ""), leader(d))

    def tell_roku(self, d, what, value):
        if what == "apps":
            _, x = call(d["host"], d["port"], "GET", "/query/apps")
            apps = [{"id": i, "name": html.unescape(n)} for i, n in re.findall(r'<app id="(\d+)"[^>]*>([^<]+)</app>', x)]
            return {"apps": sorted(apps, key=lambda a: next((n for n, w in enumerate(APPS) if a["name"].lower().startswith(w)), 99))[:12]}
        if what == "app":
            path = f"/launch/{int(value)}"
        else:
            key = {"on": "PowerOn", "off": "PowerOff"}.get(what, value)
            if key not in KEYS:
                raise ValueError("unknown button")
            path = "/keypress/" + key
        if call(d["host"], d["port"], "POST", path)[0] == 403:
            raise ValueError("The Roku is blocking this. On the TV open Settings, System, Advanced system settings, Control by mobile apps, and pick Enabled.")

    # ---------- "turn off the kitchen lights" ----------
    def hear(self, text):
        t = re.sub(r"[^\w\s]", "", text.lower()).strip()
        m = re.fullmatch(r"(?:please )?(?:turn|switch|shut) (on|off) (?:the |my )?(.+?)(?: please)?|(?:please )?(?:turn|switch|shut) (?:the |my )?(.+?) (on|off)(?: please)?", t)
        if not m or not (self.saved["devices"] or self.saved["hue"]):
            return None
        way, name = m[1] or m[4], m[2] or m[3]
        if name in ("lights", "all lights", "all the lights", "all of the lights", "every light"):
            if not any(d["kind"] == "light" for d in self.all()):
                return None
            self.do("", "lights", way == "on")
            return f"All the lights are {way}."
        plain = lambda s: re.sub(r"\b(lights?|lamp|tv|speaker|room|plug|switch|the|in)\b|\W", " ", s.lower()).split()
        seen = [d for d in self.all() if d["id"] not in self.saved["hidden"]]
        for word, kind in (("light", "light"), ("tv", "tv"), ("speaker", "speaker")):
            if re.search(rf"\b{word}s?\b", name) and any(d["kind"] == kind for d in seen):
                seen = [d for d in seen if d["kind"] == kind]
        d = next((d for d in seen if d["name"].lower() == name), None) or next((d for d in seen if plain(d["name"]) == plain(name)), None)
        if not d:
            return None
        self.do(d["id"], way)
        return f"{d['name']} is {way}."


def void(_):
    return None
