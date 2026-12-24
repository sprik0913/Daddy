"""The family calendar: our own events, holidays, and Google/Apple/Outlook calendars by private link."""
import calendar as cal, datetime as dt, logging, threading
from .net import fetch
from .store import DATA

log = logging.getLogger("calendars")
D = dt.date


def day(s):
    return D.fromisoformat(s)


def easter(y):
    a, b, c = y % 19, y // 100, y % 100
    h = (19 * a + b - b // 4 - (b - (b + 8) // 25 + 1) // 3 + 15) % 30
    l = (32 + 2 * (b % 4) + 2 * (c // 4) - h - c % 4) % 7
    m = (a + 11 * h + 22 * l) // 451
    n = h + l - 7 * m + 114
    return D(y, n // 31, n % 31 + 1)


def nth(y, m, weekday, n):
    if n < 0:
        last = D(y, m, cal.monthrange(y, m)[1])
        return last - dt.timedelta((last.weekday() - weekday) % 7)
    first = D(y, m, 1)
    return first + dt.timedelta((weekday - first.weekday()) % 7 + 7 * (n - 1))


def holidays(y):
    e = easter(y)
    return {D(y, 1, 1): "New Year's Day", nth(y, 1, 0, 3): "Martin Luther King Jr. Day",
            D(y, 2, 14): "Valentine's Day", nth(y, 2, 0, 3): "Presidents' Day",
            e - dt.timedelta(7): "Palm Sunday", e - dt.timedelta(2): "Good Friday", e: "Easter Sunday",
            nth(y, 5, 6, 2): "Mother's Day", nth(y, 5, 0, -1): "Memorial Day", nth(y, 6, 6, 3): "Father's Day",
            D(y, 6, 19): "Juneteenth", D(y, 7, 4): "Independence Day", nth(y, 9, 0, 1): "Labor Day",
            D(y, 10, 31): "Halloween", D(y, 11, 11): "Veterans Day", nth(y, 11, 3, 4): "Thanksgiving",
            D(y, 12, 24): "Christmas Eve", D(y, 12, 25): "Christmas Day", D(y, 12, 31): "New Year's Eve"}


def happens(ev, d):
    """Does one of our own events start on day d?"""
    start = day(ev["date"])
    if d < start or (ev.get("until") and d > day(ev["until"])) or d.isoformat() in (ev.get("skip") or []):
        return False
    r = ev.get("repeat") or "none"
    if r == "none":
        return d == start
    if r == "daily":
        return True
    if r == "weekdays":
        return d.weekday() < 5
    if r in ("weekly", "biweekly"):
        return (d - start).days % (7 if r == "weekly" else 14) == 0
    last = cal.monthrange(d.year, d.month)[1]
    if d.day != min(start.day, last):  # the 31st falls on the last day of short months
        return False
    return r == "monthly" or (r == "yearly" and d.month == start.month)


def sort_key(e):
    return (e["date"], bool(e.get("start")), e.get("start") or "", e["title"])


class Calendars:
    def __init__(self, store):
        self.store, self.feed_events, self.kick = store, {}, threading.Event()
        self.folder = DATA / "calendars"
        self.folder.mkdir(exist_ok=True)

    def between(self, a, b):
        out = []
        for i, ev in self.store.all("events").items():
            try:
                span = max(0, (day(ev["endDate"]) - day(ev["date"])).days) if ev.get("endDate") else 0
                d = a - dt.timedelta(span)
                while d <= b:
                    if happens(ev, d):
                        for n in range(span + 1):
                            x = d + dt.timedelta(n)
                            if a <= x <= b:
                                out.append({**ev, "id": i, "date": x.isoformat(), "first": ev["date"], "on": d.isoformat(),
                                            "start": ev.get("start") if n == 0 else None})
                    d += dt.timedelta(1)
            except (KeyError, ValueError, TypeError):
                continue
        lo, hi = a.isoformat(), b.isoformat()
        for events in list(self.feed_events.values()):
            out += [e for e in events if lo <= e["date"] <= hi]
        if self.store.get("settings", "main").get("holidays", True):
            for y in range(a.year, b.year + 1):
                out += [{"title": t, "date": d.isoformat(), "holiday": True} for d, t in holidays(y).items() if a <= d <= b]
        return sorted(out, key=sort_key)

    def read_feed(self, fid, feed, raw):
        import icalendar, recurring_ical_events
        today = D.today()
        parsed = icalendar.Calendar.from_ical(raw)
        out = []
        for c in recurring_ical_events.of(parsed).between(today - dt.timedelta(62), today + dt.timedelta(400)):
            if str(c.get("STATUS", "")).upper() == "CANCELLED":
                continue
            s = c["DTSTART"].dt
            e = c["DTEND"].dt if "DTEND" in c else s + c["DURATION"].dt if "DURATION" in c else s
            base = {"title": str(c.get("SUMMARY", "Busy")), "place": str(c.get("LOCATION", "")), "feed": fid,
                    "calendar": feed.get("name", "Calendar"), "who": feed.get("who") or []}
            if isinstance(s, dt.datetime):
                s, e = (x.astimezone() if x.tzinfo else x for x in (s, e))
                out.append({**base, "date": s.date().isoformat(), "start": s.strftime("%H:%M"), "end": e.strftime("%H:%M")})
            else:
                for n in range(min(60, max(1, (e - s).days))):
                    out.append({**base, "date": (s + dt.timedelta(n)).isoformat()})
        return out

    def sync(self):
        feeds = self.store.all("feeds")
        for gone in set(self.feed_events) - set(feeds):
            del self.feed_events[gone]
        for fid, feed in feeds.items():
            copy = self.folder / f"{fid}.ics"
            status = "ok"
            try:
                raw = fetch(feed["url"].replace("webcal://", "https://"), limit=30_000_000, public_only=True, timeout=30)
                events = self.read_feed(fid, feed, raw)
                copy.write_bytes(raw)
            except Exception as e:  # keep showing the last good copy
                log.warning("calendar %s: %s", fid, type(e).__name__)
                status = "Couldn't read this calendar. Check the link."
                events = self.feed_events.get(fid)
                if events is None and copy.exists():
                    events = self.read_feed(fid, feed, copy.read_bytes())
                if events is not None:
                    status = "Can't reach it right now. Showing the last copy."
            changed = self.feed_events.get(fid) != events
            self.feed_events[fid] = events or []
            if feed.get("status") != status or feed.get("count") != len(events or []):
                self.store.write([{"op": "merge", "col": "feeds", "id": fid, "data": {"status": status, "count": len(events or [])}}])
            elif changed:
                self.store.send({"type": "calendar"})

    def run(self):
        while True:
            try:
                self.sync()
            except Exception:
                log.exception("calendar sync")
            self.kick.wait(600)
            self.kick.clear()
