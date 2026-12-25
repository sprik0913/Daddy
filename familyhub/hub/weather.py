"""Weather from Open-Meteo, radar from the National Weather Service, map from the US Geological Survey. All free, no accounts."""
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
                    "hourly": "precipitation_probability,weather_code", "forecast_hours": 12,
                    "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
                    "temperature_unit": "celsius" if key[2] == "c" else "fahrenheit", "timezone": "auto", "forecast_days": 7})
                d, h12 = w["daily"], w["hourly"]
                wet = next(({"at": t[11:16], "snow": c in SNOW} for t, r, c in zip(h12["time"], h12["precipitation_probability"], h12["weather_code"]) if (r or 0) >= 50), None)
                self.cache = {"wet": wet, "now": round(w["current"]["temperature_2m"]), "code": w["current"]["weather_code"],
                              "say": SAY.get(w["current"]["weather_code"], "mixed"),
                              "days": [{"date": a, "code": c, "say": SAY.get(c, "mixed"), "high": round(h), "low": round(l), "rain": r or 0}
                                       for a, c, h, l, r in zip(d["time"], d["weather_code"], d["temperature_2m_max"], d["temperature_2m_min"], d["precipitation_probability_max"])]}
                self.at = time.time()
            except Exception:
                pass
        return self.cache


def in_reach(lat, lon):
    """The radar covers the lower 48 states."""
    return 24 <= lat <= 50 and -126 <= lon <= -66


class Radar:
    """Pictures centered on the family's town: a map that never changes, and what the radar saw every five minutes."""
    WIDE = (480_000, 1_500_000)  # meters across: close up, and the bigger picture
    NOAA = "https://opengeo.ncep.noaa.gov/geoserver/conus/conus_bref_qcd/ows?service=WMS&version=1.1.1&request=GetMap&layers=conus_bref_qcd&styles=&srs=EPSG:3857&width=800&height=500&format=image/png&transparent=true"
    USGS = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/export?bboxSR=3857&imageSR=3857&size=1200,750&format=jpg&f=image"

    def __init__(self, store):
        self.store, self.seen, self.few = store, {}, threading.Semaphore(3)

    def box(self, zoom):
        s = self.store.get("settings", "main")
        if "lat" not in s or not in_reach(s["lat"], s["lon"]):
            raise ValueError("no radar here")
        r, lat = 6378137, math.radians(s["lat"])
        x, y, w = r * math.radians(s["lon"]), r * math.log(math.tan(math.pi / 4 + lat / 2)), self.WIDE[zoom] / math.cos(lat)
        return ",".join(str(round(v, -2)) for v in (x - w / 2, y - w * 5 / 16, x + w / 2, y + w * 5 / 16))

    def map(self, zoom):
        box = self.box(zoom)
        f = DATA / "maps" / f"{box}.jpg"
        if not f.exists():
            body = fetch(f"{self.USGS}&bbox={box}", timeout=40)
            if not body.startswith(b"\xff\xd8"):
                raise RuntimeError("no map")
            f.parent.mkdir(exist_ok=True)
            f.with_suffix(".new").write_bytes(body)
            f.with_suffix(".new").replace(f)
        return f.read_bytes()

    def picture(self, zoom, at):
        now = time.time()
        if at % 300 or not now - 7200 < at <= now:
            raise ValueError("bad time")
        key = (self.box(zoom), at)
        with self.few:  # three at a time, to go easy on the Weather Service
            if key not in self.seen:
                body = fetch(f"{self.NOAA}&bbox={key[0]}&time={dt.datetime.fromtimestamp(at, dt.timezone.utc):%Y-%m-%dT%H:%M:%S.000Z}", timeout=30)
                if not body.startswith(b"\x89PNG"):
                    raise RuntimeError("no radar picture")
                self.seen = {k: v for k, v in list(self.seen.items()) if k[1] > now - 7200} | {key: body}
            return self.seen[key]
