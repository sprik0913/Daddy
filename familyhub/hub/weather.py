"""Weather from Open-Meteo (free, no account)."""
import time
from .net import fetch_json

SAY = {0: "clear", 1: "mostly sunny", 2: "partly cloudy", 3: "cloudy", 45: "foggy", 48: "foggy", 51: "drizzly", 53: "drizzly",
       55: "drizzly", 56: "icy drizzle", 57: "icy drizzle", 61: "light rain", 63: "rainy", 65: "heavy rain", 66: "freezing rain",
       67: "freezing rain", 71: "light snow", 73: "snowy", 75: "heavy snow", 77: "snow grains", 80: "light showers", 81: "showers",
       82: "heavy showers", 85: "snow showers", 86: "heavy snow showers", 95: "thunderstorms", 96: "thunderstorms with hail",
       99: "thunderstorms with hail"}


def find_town(text):
    """'Holland, Michigan' or 'Holland, MI' or '49423' -> place, or None."""
    name, _, region = (p.strip() for p in text.partition(","))
    found = fetch_json("https://geocoding-api.open-meteo.com/v1/search", {"name": name, "count": 20}).get("results") or []
    states = {"AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California", "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware", "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas", "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota", "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York", "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma", "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont", "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming"}
    region = states.get(region.upper(), region).lower()
    if region:
        found = [p for p in found if region in (p.get("admin1", "").lower(), p.get("country", "").lower(), p.get("country_code", "").lower())]
    p = found[0] if found else None
    return p and {"town": ", ".join(x for x in (p["name"], p.get("admin1")) if x), "lat": p["latitude"], "lon": p["longitude"]}


class Weather:
    def __init__(self, store):
        self.store, self.cache, self.at, self.key = store, None, 0, None

    def get(self):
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
                    "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
                    "temperature_unit": "celsius" if key[2] == "c" else "fahrenheit", "timezone": "auto", "forecast_days": 7})
                d = w["daily"]
                self.cache = {"now": round(w["current"]["temperature_2m"]), "code": w["current"]["weather_code"],
                              "say": SAY.get(w["current"]["weather_code"], "mixed"),
                              "days": [{"date": a, "code": c, "say": SAY.get(c, "mixed"), "high": round(h), "low": round(l), "rain": r or 0}
                                       for a, c, h, l, r in zip(d["time"], d["weather_code"], d["temperature_2m_max"], d["temperature_2m_min"], d["precipitation_probability_max"])]}
                self.at = time.time()
            except Exception:
                pass
        return self.cache
