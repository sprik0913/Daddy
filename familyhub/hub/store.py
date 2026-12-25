"""Everything the family saves: one small SQLite file, plus live updates to every open screen."""
import json, os, queue, re, sqlite3, threading, time, datetime as dt
from pathlib import Path

DATA = Path(os.environ.get("FAMILYHUB_DATA", Path.home() / ".familyhub"))
COLS = {"settings", "people", "events", "chores", "days", "rewards", "redeem", "meals",
        "recipes", "items", "timers", "photos", "feeds", "notes", "money", "goals"}
ID = re.compile(r"^[\w.\-]{1,120}$")


def merge(old, new):
    """Deep merge; None removes a key."""
    out = dict(old)
    for k, v in new.items():
        if v is None:
            out.pop(k, None)
        elif isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = merge(out[k], v)
        else:
            out[k] = v
    return out


def pay_allowances(store, today):
    """Each payday since the allowance was set, up to four weeks back in case the Pi was off. Running it twice pays once."""
    paid, ops = store.all("money"), []
    for pid, p in store.all("people").items():
        if not p.get("allowance") or not p.get("payFrom"):
            continue
        for n in range(28, -1, -1):
            d = today - dt.timedelta(n)
            key = f"pay-{pid}-{d}"
            if (d.weekday() + 1) % 7 == p.get("payday", 6) and d.isoformat() >= p["payFrom"] and key not in paid:
                ops.append({"op": "set", "col": "money", "id": key, "data": {"person": pid, "cents": p["allowance"], "note": "Allowance", "date": d.isoformat()}})
    if ops:
        store.write(ops)


def new_id():
    return f"{int(time.time() * 1000):x}{os.urandom(3).hex()}"


class Store:
    def __init__(self, path=None):
        DATA.mkdir(parents=True, exist_ok=True)
        os.chmod(DATA, 0o700)
        self.path = path or DATA / "family.db"
        self.lock = threading.RLock()
        self.db = sqlite3.connect(self.path, check_same_thread=False)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.execute("CREATE TABLE IF NOT EXISTS docs(col TEXT, id TEXT, data TEXT, PRIMARY KEY(col,id))")
        self.db.commit()
        self.docs = {c: {} for c in COLS}
        for c, i, d in self.db.execute("SELECT col,id,data FROM docs"):
            self.docs.setdefault(c, {})[i] = json.loads(d)
        self.listeners = set()

    def all(self, col):
        with self.lock:
            return {i: dict(d) for i, d in self.docs[col].items()}

    def get(self, col, i):
        with self.lock:
            return dict(self.docs[col].get(i, {}))

    def write(self, ops):
        """ops: [{op: set|merge|delete, col, id, data}] - all are checked first, then all are saved."""
        for o in ops:
            if o.get("col") not in COLS or o.get("op") not in ("set", "merge", "delete"):
                raise ValueError("unknown kind of change")
            if o["op"] != "delete" and not isinstance(o.get("data"), dict):
                raise ValueError("data must be an object")
            o["id"] = str(o.get("id") or new_id())
            if not ID.match(o["id"]):
                raise ValueError("bad id")
        changes = []
        with self.lock, self.db:
            for o in ops:
                col, i = o["col"], o["id"]
                if o["op"] == "delete":
                    self.docs[col].pop(i, None)
                    self.db.execute("DELETE FROM docs WHERE col=? AND id=?", (col, i))
                    data = None
                else:
                    base = self.docs[col].get(i, {}) if o["op"] == "merge" else {}
                    data = merge(base, o["data"])
                    self.docs[col][i] = data
                    self.db.execute("INSERT OR REPLACE INTO docs VALUES(?,?,?)", (col, i, json.dumps(data)))
                changes.append({"col": col, "id": i, "data": public(col, data)})
        self.send({"type": "change", "changes": changes})
        return [o["id"] for o in ops]

    def add(self, col, data):
        return self.write([{"op": "set", "col": col, "data": data}])[0]

    # live updates
    def listen(self):
        q = queue.Queue(maxsize=200)
        with self.lock:
            self.listeners.add(q)
        return q

    def unlisten(self, q):
        with self.lock:
            self.listeners.discard(q)

    def send(self, msg):
        with self.lock:
            for q in list(self.listeners):
                try:
                    q.put_nowait(msg)
                except queue.Full:
                    self.listeners.discard(q)

    def backup(self, keep=7):
        """SD cards wear out, so keep a copy for each of the last few days."""
        folder = DATA / "backups"
        folder.mkdir(exist_ok=True)
        target = folder / f"family-{dt.date.today()}.db"
        if not target.exists():
            with self.lock:
                out = sqlite3.connect(target)
                self.db.backup(out)
                out.close()
            for old in sorted(folder.glob("family-*.db"))[:-keep]:
                old.unlink()


def public(col, data):
    """A calendar's private link is a password: screens only learn that it is there."""
    if col == "feeds" and data:
        return {k: v for k, v in data.items() if k != "url"}
    return data
