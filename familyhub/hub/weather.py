"""Weather from Open-Meteo; radar, storm warnings, snow and rain maps from the National Weather Service;
future radar from its HRRR model, drawn by Iowa State University. All free, no accounts."""
import datetime as dt, difflib, math, re, threading, time
from .net import fetch, fetch_json
from .store import DATA

SAY = {0: "clear", 1: "mostly sunny", 2: "partly cloudy", 3: "cloudy", 45: "foggy", 48: "foggy", 51: "drizzly", 53: "drizzly",
       55: "drizzly", 56: "icy drizzle", 57: "icy drizzle", 61: "light rain", 63: "rainy", 65: "heavy rain", 66: "freezing rain",
       67: "freezing rain", 71: "light snow", 73: "snowy", 75: "heavy snow", 77: "snow grains", 80: "light showers", 81: "showers",
       82: "heavy showers", 85: "snow showers", 86: "heavy snow showers", 95: "thunderstorms", 96: "thunderstorms with hail",
       99: "thunderstorms with hail"}

SNOW = {71, 73, 75, 77, 85, 86}


STATES = {"AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California", "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware", "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas", "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota", "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York", "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma", "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont", "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming"}


def find_town(text):
    """'Holland, Michigan', 'holland mi', 'Holland, MI 49423' or '49423' -> place, or None."""
    text = " ".join(text.replace(".", " ").split()).strip(" ,")
    code = re.search(r"\b(\d{5})(-\d{4})?$", text)
    text = re.sub(r"[ ,]+(usa|us|united states)$", "", text[:code.start()].strip(" ,") if code else text, flags=re.I)
    tries, words = [], text.replace(",", " ").split()
    for n in (2, 1):  # the state may follow a comma or just a space
        state = " ".join(words[-n:])
        full = STATES.get(state.upper()) or next((x for x in STATES.values() if x.lower() == state.lower()), None)
        if full and len(words) > n:
            tries.append((" ".join(words[:-n]), full))
    if not tries and "," in text:
        name, region = (p.strip() for p in text.split(",", 1))
        near = difflib.get_close_matches(region.title(), STATES.values(), 1, 0.75)
        tries += [(name, region)] + [(name, n) for n in near]
    elif text and not tries:
        tries.append((text, ""))
    if code:
        tries.append((code[1], "us"))
    for name, region in tries:
        for spelled in dict.fromkeys((name, re.sub(r"^(saint|st) ", "St. ", name, flags=re.I))):
            found = fetch_json("https://geocoding-api.open-meteo.com/v1/search", {"name": spelled, "count": 20}).get("results") or []
            for p in found:
                if not region or region.lower() in (p.get(k, "").lower() for k in ("admin1", "country", "country_code")):
                    return {"town": ", ".join(x for x in (p["name"], p.get("admin1")) if x), "lat": p["latitude"], "lon": p["longitude"]}


class Weather:
    def __init__(self, store):
        self.store, self.cache, self.at, self.key, self.one = store, None, 0, None, threading.Lock()

    def get(self):
        with self.one:  # a second screen waits for the first one's answer
            return self.look()

    def look(self):
        s = self.store.get("settings", "main")
        if "lat" not in s:
            return None
        key = (s["lat"], s["lon"], s.get("units", "f"))
        if key != self.key or time.time() - self.at > 1200:
            if key != self.key:
                self.cache = None
            self.key, self.at = key, time.time() - 1080  # on failure, wait two minutes and try again
            try:
                w = fetch_json("https://api.open-meteo.com/v1/forecast", {
                    "latitude": key[0], "longitude": key[1], "current": "temperature_2m,weather_code",
                    "hourly": "temperature_2m,precipitation_probability,weather_code", "forecast_hours": 12,
                    "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
                    "temperature_unit": "celsius" if key[2] == "c" else "fahrenheit", "timezone": "auto", "forecast_days": 7})
                d, h12 = w["daily"], w["hourly"]
                wet = next(({"at": t[11:16], "snow": c in SNOW} for t, r, c in zip(h12["time"], h12["precipitation_probability"], h12["weather_code"]) if (r or 0) >= 50), None)
                hours = [{"at": t[11:16], "temp": round(x), "code": c, "rain": r or 0} for t, x, c, r in zip(h12["time"], h12["temperature_2m"], h12["weather_code"], h12["precipitation_probability"])]
                self.cache = {"wet": wet, "hours": hours, "now": round(w["current"]["temperature_2m"]), "code": w["current"]["weather_code"],
                              "say": SAY.get(w["current"]["weather_code"], "mixed"),
                              "days": [{"date": a, "code": c, "say": SAY.get(c, "mixed"), "high": round(h), "low": round(l), "rain": r or 0}
                                       for a, c, h, l, r in zip(d["time"], d["weather_code"], d["temperature_2m_max"], d["temperature_2m_min"], d["precipitation_probability_max"])]}
                self.at = time.time()
            except Exception:
                pass
        return self.cache


def tidy(text):
    """Weather Service bulletins are wrapped at 66 letters, with headings like '* WHAT...Heavy snow'."""
    parts = [" ".join(p.split()) for p in re.split(r"\n\s*\n", text or "") if p.strip()]
    return [re.sub(r"^\* ([A-Z][A-Z /]+)\.\.\.", lambda m: m[1].capitalize() + ": ", p) for p in parts]


class Alerts:
    """Warnings, watches and advisories in force at the family's town."""
    BAD = ("Extreme", "Severe", "Moderate", "Minor")

    def __init__(self, store):
        self.store, self.cache, self.at, self.key, self.one = store, [], 0, None, threading.Lock()

    def get(self):
        with self.one:
            s = self.store.get("settings", "main")
            if "lat" not in s:
                return []
            key = (round(s["lat"], 3), round(s["lon"], 3))
            if key != self.key or time.time() - self.at > 240:
                if key != self.key:
                    self.cache = []
                self.key, self.at = key, time.time()
                try:
                    found = [f["properties"] for f in fetch_json("https://api.weather.gov/alerts/active", {"status": "actual", "point": f"{key[0]},{key[1]}"})["features"]]
                    found.sort(key=lambda p: (self.BAD.index(p["severity"]) if p["severity"] in self.BAD else 9, "Warning" not in p["event"]))
                    self.cache = [{"event": p["event"], "from": stamp(p.get("onset") or p.get("effective")), "until": stamp(p.get("ends") or p.get("expires")),
                                   "text": tidy(p.get("description")), "do": tidy(p.get("instruction"))} for p in found if p.get("messageType") != "Cancel"]
                except Exception:
                    pass  # outside the US, or no internet: keep what we knew until it runs out
            return [a for a in self.cache if a["until"] > time.time()]


def stamp(iso):
    return int(dt.datetime.fromisoformat(iso.replace("Z", "+00:00")).timestamp()) if iso else 0


def in_reach(lat, lon):
    """The radar covers the lower 48 states."""
    return 24 <= lat <= 50 and -126 <= lon <= -66


class Radar:
    """Pictures centered on the family's town: what the radar saw every five minutes, what it should see over the next hours,
    and the snow and rain still to come. web/map.js draws the map under them."""
    WIDE = (480_000, 1_500_000)  # meters across: close up, and the bigger picture
    NOAA = "https://opengeo.ncep.noaa.gov/geoserver/conus/conus_bref_qcd/ows?service=WMS&version=1.1.1&request=GetMap&layers=conus_bref_qcd&styles=&srs=EPSG:3857&width=800&height=500&format=image/png&transparent=true"
    NDFD = "https://digital.weather.gov/ndfd.conus/wms?service=WMS&version=1.1.1"
    HRRR = "https://mesonet.agron.iastate.edu/"
    WPC = "https://mapservices.weather.noaa.gov/vector/rest/services/precip/wpc_qpf/MapServer"

    def __init__(self, store):
        self.store, self.seen, self.few = store, {}, threading.Semaphore(3)
        self.known, self.asking = {}, {"snow": threading.Lock(), "rain": threading.Lock()}

    def box(self, zoom):
        s = self.store.get("settings", "main")
        if "lat" not in s or not in_reach(s["lat"], s["lon"]):
            raise ValueError("no radar here")
        r, lat = 6378137, math.radians(s["lat"])
        x, y, w = r * math.radians(s["lon"]), r * math.log(math.tan(math.pi / 4 + lat / 2)), self.WIDE[zoom] / math.cos(lat)
        return ",".join(str(round(v, -2)) for v in (x - w / 2, y - w * 5 / 16, x + w / 2, y + w * 5 / 16))

    def until(self, kind):
        """When the three days on the snow or rain map end. The snow map answers an unknown time with a wrong picture, not an error, so ask."""
        with self.asking[kind]:
            end, asked = self.known.get(kind, (0, 0))
            if time.time() - asked > 1800 or end < time.time():
                if kind == "snow":
                    page = fetch(self.NDFD + "&request=GetCapabilities", timeout=30).decode("utf-8", "replace")
                    times = re.search(r"<Name>ndfd.conus.snow72exd</Name>.*?<Dimension[^>]*>([^<]*)<", page, re.S)[1].split(",")
                    end = stamp(max(t for t in times if len(t) == 16) + "+00:00")
                else:
                    about = fetch_json(self.WPC + "/9/query", {"where": "1=1", "outFields": "end_time", "returnGeometry": "false", "resultRecordCount": 1, "f": "json"})
                    end = stamp(about["features"][0]["attributes"]["end_time"].replace(" ", "T") + "+00:00")
                self.known[kind] = end, time.time()
            return end

    def totals(self):
        found = {}
        for kind in self.asking:
            try:
                found[kind] = self.until(kind)
            except Exception:
                found[kind] = 0  # one can be down without the other
        return found

    def total(self, kind, zoom, at):
        """The snow or rain expected over three days, ending then."""
        if at != self.until(kind):
            raise ValueError("bad time")
        when = dt.datetime.fromtimestamp(at, dt.timezone.utc)
        return self.keep((self.box(zoom), at, kind), 1800, lambda box: f"{self.NDFD}&request=GetMap&layers=ndfd.conus.snow72exd&styles=&srs=EPSG:3857&bbox={box}"
                         f"&width=800&height=500&format=image/png&transparent=true&vtit={when:%Y-%m-%dT%H:%M}" if kind == "snow" else
                         f"{self.WPC}/export?bbox={box}&bboxSR=3857&imageSR=3857&size=800,500&format=png32&transparent=true&layers=show:9&f=image")

    def future(self, zoom, at):
        """What the radar should look like at an hour later today. Each hour's file says which run of the model made it."""
        now = time.time()
        if at % 3600 or not now - 3600 < at <= now + 13 * 3600:
            raise ValueError("bad time")

        def url(box):
            minute = 0
            for _ in range(3):  # a new run may be arriving, hour by hour
                about = fetch_json(f"{self.HRRR}data/gis/images/4326/hrrr/refp_{minute:04}.json")
                if stamp(about["model_forecast_utc"]) == at:
                    break
                minute = (at - stamp(about["model_init_utc"])) // 60
                if not 0 <= minute <= 1080:
                    raise RuntimeError("the model doesn't reach that hour")
            else:
                raise RuntimeError("the model is being updated")
            return (f"{self.HRRR}cgi-bin/wms/hrrr/refp.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=refp_{minute:04}&STYLES=&SRS=EPSG:3857"
                    f"&BBOX={box}&WIDTH=800&HEIGHT=500&FORMAT=image/png&TRANSPARENT=true")
        return self.keep((self.box(zoom), at, "future"), 1800, url)

    def keep(self, key, age, url):
        with self.few:
            now = time.time()
            if key not in self.seen or self.seen[key][1] < now - age:
                for again in (True, False):  # these servers have the odd bad moment
                    try:
                        body = fetch(url(key[0]), timeout=20)
                        if not body.startswith(b"\x89PNG"):
                            raise RuntimeError("no picture")
                        break
                    except Exception:
                        if not again:
                            raise
                        time.sleep(1)
                self.seen = {k: v for k, v in list(self.seen.items()) if v[1] > now - 7200} | {key: (body, now)}
            return self.seen[key][0]

    def picture(self, zoom, at):
        now = time.time()
        if at % 300 or not now - 7200 < at <= now:
            raise ValueError("bad time")
        return self.keep((self.box(zoom), at, "radar"), 7200, lambda box: f"{self.NOAA}&bbox={box}&time={dt.datetime.fromtimestamp(at, dt.timezone.utc):%Y-%m-%dT%H:%M:%S.000Z}")
