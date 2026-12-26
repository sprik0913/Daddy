"""Run: python -m unittest discover tests   (from the familyhub folder)"""
import datetime as dt, os, sys, tempfile, time, unittest
from unittest import mock
from pathlib import Path

os.environ["FAMILYHUB_DATA"] = tempfile.mkdtemp()
sys.path.insert(0, str(Path(__file__).parent.parent))
from hub import assistant, calendars, home, net, recipes, store, weather

T = dt.date.today()


class Hub(unittest.TestCase):
    def setUp(self):
        self.s = store.Store(":memory:")
        self.s.write([{"op": "set", "col": "people", "id": "a", "data": {"name": "Ann", "kid": True}},
                      {"op": "set", "col": "people", "id": "b", "data": {"name": "Beth", "kid": True}},
                      {"op": "set", "col": "chores", "id": "bed", "data": {"title": "Make your bed", "who": ["a", "b"], "days": list(range(7)), "stars": 2}},
                      {"op": "set", "col": "chores", "id": "dog", "data": {"title": "Feed the dog", "who": ["a"], "days": list(range(7)), "stars": 1, "pay": 50}}])
        self.cal = calendars.Calendars(self.s)
        self.a = assistant.Assistant(self.s, self.cal, weather.Weather(self.s))

    def say(self, t):
        r = self.a.quick(t)
        return r and r["say"]

    def items(self, l="shopping"):
        return sorted(i["text"] for i in self.s.all("items").values() if i["list"] == l)

    def test_lists(self):
        self.say("Add milk, eggs and bread to the shopping list.")
        self.assertEqual(self.items(), ["Bread", "Eggs", "Milk"])
        self.assertIn("already", self.say("add milk to the grocery list"))
        self.say("we need paper towels")
        self.assertIn("Paper towels", self.items())
        self.say("add grandma to the prayer list")
        self.assertEqual(self.items("prayer"), ["Grandma"])
        self.say("add call the dentist and the bank to the to do list")
        self.assertEqual(self.items("todo"), ["Call the dentist and the bank"])

    def test_timers(self):
        for text, sec, label in [("set a timer for ten minutes", 600, ""), ("set a timer for twenty five minutes for pasta", 1500, "Pasta"),
                                 ("set a pasta timer for one hour and thirty minutes", 5400, "Pasta"), ("timer for half an hour", 1800, ""), ("set a 5 minute timer", 300, ""),
                                 ("set a timer for an hour", 3600, "")]:
            self.say(text)
            (i, t), = self.s.all("timers").items()
            self.assertEqual((round(t["end"] - t["start"]), t["label"]), (sec, label), text)
            self.assertEqual(self.say("stop the timer"), "Timer stopped.")

    def test_chores(self):
        self.assertIn("Nice work, Ann", self.say("Ann fed the dog"))
        self.assertIn("Nice work, Ann", self.say("Ann made her bed"))
        self.assertEqual(self.a.balance("a"), 50)  # feeding the dog pays extra
        self.assertEqual(self.say("what chores does Ann have"), "Ann is done.")
        self.assertIn("make your bed", self.say("what chores are left"))
        self.assertEqual(self.say("how much money does Ann have"), "Ann has $0.50.")
        self.a.finish("a", next(c for c in self.a.chores_for("a", T) if c["id"] == "dog"), T, False)
        self.assertEqual(self.a.balance("a"), 0)

    def test_allowance(self):
        sat = dt.date(2026, 12, 26)
        self.s.write([{"op": "merge", "col": "people", "id": "a", "data": {"allowance": 500, "payday": 6, "payFrom": "2026-12-19"}}])
        for d in (sat, sat, sat + dt.timedelta(1)):
            store.pay_allowances(self.s, d)
        self.assertEqual(self.a.balance("a"), 1000)
        self.assertEqual(self.a.balance("b"), 0)

    def test_every_verse_has_a_devotional(self):
        for ref in [v[0] for v in assistant.VERSES] + [v[0] for v in assistant.SEASONS.values()]:
            self.assertEqual(len(assistant.DEVOTIONALS[ref]), 2, ref)

    def test_gather(self):
        for text in ("gather the family", "family time", "start our devotions"):
            self.assertEqual(self.a.quick(text)["show"], "gather", text)

    def test_prayers(self):
        self.assertIn("thank you for this food", self.say("say grace"))
        self.assertIn("thank you for this food", self.say("pray for dinner"))
        self.assertIn("Watch over this house", self.say("say a bedtime prayer"))
        self.assertIn("Hallowed", self.say("say the lord's prayer"))
        self.say("pray for grandpa's knee")
        self.say("pray for grandpa's knee")
        for ask in ("what are we praying for", "where we praying for", "who should we pray for"):
            self.assertEqual(self.say(ask), "We're praying for Grandpa's knee.")

    def test_events_by_voice(self):
        self.say("add soccer practice tomorrow at four thirty for beth")
        (e,) = self.s.all("events").values()
        self.assertEqual((e["title"], e["date"], e["start"], e["who"]), ("Soccer practice", (T + dt.timedelta(1)).isoformat(), "16:30", ["b"]))
        self.assertIn("Soccer practice for Beth at 16:30", self.say("what's on the calendar tomorrow"))
        self.s.write([{"op": "merge", "col": "settings", "id": "main", "data": {"ampm": True}}])
        self.assertIn("at 4:30 PM", self.say("what's on the calendar tomorrow"))
        self.s.write([{"op": "merge", "col": "settings", "id": "main", "data": {"ampm": None}}])
        self.assertIn("at 17:30", self.say("add choir tomorrow at 17:30"))
        self.say("schedule dentist on march third at 9 am")
        self.assertTrue(any(e["date"].endswith("03-03") and e["start"] == "09:00" for e in self.s.all("events").values()))

    def test_meals(self):
        self.assertIn("Nothing is planned", self.say("what's for dinner"))
        self.say("let's have tacos for dinner")
        self.assertIn("Taco night", self.say("what's for dinner tonight"))
        self.say("we're having leftovers for dinner tomorrow")
        self.assertIn("Leftovers", self.say("what's for dinner tomorrow"))
        self.assertEqual(self.a.quick("how do i make pancakes")["recipe"], "book-pancakes")
        self.assertEqual(self.a.quick("show me the recipe for mac and cheese")["recipe"], "book-macncheese")

    def test_small_talk(self):
        self.assertRegex(self.say("how many days until christmas"), "Christmas")
        self.assertEqual(self.a.quick("show me the calendar")["show"], "calendar")
        self.assertEqual(self.a.quick("open photos")["show"], "photos")
        self.assertTrue(self.say("read the bible verse"))
        self.assertTrue(self.say("good night"))
        self.assertTrue(self.say("good morning"))
        self.assertIsNone(self.a.quick("why is the sky blue"))
        self.assertIsNone(self.a.quick("tell me a story about a dragon"))

    def test_repeats(self):
        d = dt.date
        on = lambda ev, a, b: [e["date"] for e in self.cal.between(a, b) if not e.get("holiday")]
        def one(**ev):
            for i in self.s.all("events"):
                self.s.write([{"op": "delete", "col": "events", "id": i}])
            self.s.add("events", {"title": "x", **ev})
        one(date="2027-01-31", repeat="monthly")
        self.assertEqual(on(0, d(2027, 1, 1), d(2027, 4, 30)), ["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30"])
        one(date="2027-01-04", repeat="biweekly", skip=["2027-01-18"])
        self.assertEqual(on(0, d(2027, 1, 1), d(2027, 2, 2)), ["2027-01-04", "2027-02-01"])
        one(date="2027-03-01", endDate="2027-03-03")
        self.assertEqual(on(0, d(2027, 3, 2), d(2027, 3, 9)), ["2027-03-02", "2027-03-03"])
        one(date="2028-02-29", repeat="yearly")
        self.assertEqual(on(0, d(2029, 1, 1), d(2029, 12, 31)), ["2029-02-28"])

    def test_holidays(self):
        h = {v: k for k, v in calendars.holidays(2027).items()}
        self.assertEqual((h["Easter Sunday"], h["Thanksgiving"], h["Mother's Day"], h["Memorial Day"]),
                         (dt.date(2027, 3, 28), dt.date(2027, 11, 25), dt.date(2027, 5, 9), dt.date(2027, 5, 31)))

    def test_google_calendar(self):
        try:
            import recurring_ical_events  # noqa
        except ImportError:
            self.skipTest("calendar packages not installed")
        a = T + dt.timedelta(1)
        raw = f"""BEGIN:VCALENDAR
VERSION:2.0
PRODID:x
BEGIN:VEVENT
UID:1
DTSTART;VALUE=DATE:{a:%Y%m%d}
DTEND;VALUE=DATE:{a + dt.timedelta(2):%Y%m%d}
SUMMARY:Camp
END:VEVENT
BEGIN:VEVENT
UID:2
DTSTART:{a:%Y%m%d}T150000
DTEND:{a:%Y%m%d}T160000
RRULE:FREQ=WEEKLY;COUNT=3
EXDATE:{a + dt.timedelta(7):%Y%m%d}T150000
SUMMARY:Piano
END:VEVENT
END:VCALENDAR
""".replace("\n", "\r\n").encode()
        ev = self.cal.read_feed("f", {"name": "Mom", "who": ["a"]}, raw)
        self.assertEqual(sorted((e["title"], e["date"], e.get("start")) for e in ev), sorted([
            ("Camp", a.isoformat(), None), ("Camp", (a + dt.timedelta(1)).isoformat(), None),
            ("Piano", a.isoformat(), "15:00"), ("Piano", (a + dt.timedelta(14)).isoformat(), "15:00")]))

    def test_recipe_page(self):
        page = """<script type="application/ld+json">{"@graph":[{"@type":["Recipe"],"name":"Mom&#39;s Soup","recipeYield":["6 bowls"],"totalTime":"PT1H15M",
        "recipeIngredient":["1 cup rice"],"recipeInstructions":[{"@type":"HowToSection","itemListElement":[{"@type":"HowToStep","text":"Boil <b>it</b>."}]}]}]}</script>"""
        r = recipes.from_page(page, "https://x.test/")
        self.assertEqual((r["title"], r["serves"], r["minutes"], r["steps"]), ("Mom's Soup", 6, 75, ["Boil it ."]))

    def test_updates_itself(self):
        from hub import server
        real, tried = (server.git, server.update), []
        class Box:
            timers = {}
            def all(self, _):
                return self.timers
        h = server.Hub.__new__(server.Hub)
        h.store = Box()
        heads = {"HEAD": "a", "@{upstream}": "a"}
        try:
            server.git = lambda *a: heads[a[1]] if a[0] == "rev-parse" else ""
            server.update = lambda: tried.append(heads["@{upstream}"])
            h.look_for_newer()
            self.assertEqual(tried, [])  # nothing new
            heads["@{upstream}"] = "b"
            h.store.timers = {"t": {"end": time.time() + 60}}
            h.look_for_newer()
            self.assertEqual(tried, [])  # a timer is running
            h.store.timers = {"t": {"end": time.time() - 60}}
            h.look_for_newer()
            self.assertEqual(tried, ["b"])
            def broken():
                tried.append("x")
                raise RuntimeError("tests failed")
            server.update = broken
            bad = h.look_for_newer()
            self.assertEqual((bad, h.look_for_newer(bad), tried), ("b", "b", ["b", "x"]))  # a broken one is tried once
            heads["@{upstream}"] = "c"
            h.look_for_newer(bad)
            self.assertEqual(tried, ["b", "x", "x"])  # and the fix after it is picked up
        finally:
            server.git, server.update = real

    def test_top_recipes(self):
        self.assertEqual(recipes.ingredient("4 lb wings (, cut up (Note 1))"), "4 lb wings (cut up)")
        self.assertEqual(recipes.ingredient("1 tsp soda ((not powder) (Note 2))"), "1 tsp soda (not powder)")
        self.assertEqual(recipes.ingredient("800g - 1 kg / 1.6 - 2 lb beef (mince, Note 1)"), "1.6 - 2 lb beef (mince)")
        self.assertEqual(recipes.ingredient("4 tbsp (60g) butter"), "4 tbsp butter")
        self.assertEqual(recipes.ingredient("750g (1.5 lb) ground lamb"), "1.5 lb ground lamb")
        self.assertEqual(recipes.ingredient("1 to 2 tablespoons (14g to 28g) milk"), "1 to 2 tablespoons milk")
        self.assertEqual(recipes.ingredient("200 g flour"), "200 g flour")  # no kitchen amount given, so leave it
        self.assertEqual(recipes.rating({"aggregateRating": {"ratingValue": "4.96", "ratingCount": "1149"}}), {"stars": 4.96, "votes": 1149})
        for bad in ({}, {"aggregateRating": {"ratingValue": "0", "ratingCount": 9}}, {"aggregateRating": {"ratingValue": "x"}}, {"aggregateRating": []}):
            self.assertEqual(recipes.rating(bad), {})  # never make up a rating
        self.assertEqual(recipes.image([{"url": "https://x.test/a.jpg"}]), "https://x.test/a.jpg")
        self.assertEqual(recipes.image("javascript:x"), "")
        n = {"calories": "583 calories", "proteinContent": "60 g", "carbohydrateContent": "57.4g", "fatContent": "9 g", "servingSize": "for 1/4th of recipe"}
        self.assertEqual(recipes.macros({"nutrition": n}), {"cal": 583, "protein": 60, "carbs": 57, "fat": 9, "size": "1/4th of recipe"})
        self.assertEqual(recipes.macros({"nutrition": {"calories": "1,050 kcal", "servingSize": "1 serving"}}), {"cal": 1050})
        data = '<script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{"recipe":{"macrosFor2":"for the Lime Sauce (2 Tbsp)","calories_2":24,"protein_2":1,"carbs_2":null,"fat_2":0}}}}</script>'
        self.assertEqual(recipes.extra(data), {"also": {"cal": 24, "protein": 1, "fat": 0, "size": "Lime Sauce (2 Tbsp)"}})
        for bad in ("", "<p>x</p>", data.replace("24", "null"), data.replace('"recipe":{', '"other":{')):
            self.assertEqual(recipes.extra(bad), {})
        self.assertEqual([recipes.makes(y) for y in ("12 Dippers", ["4", "4 Servings"], ["13", "13 pancakes"], 6, None)], [{"makes": "12 Dippers"}, {}, {"makes": "13 pancakes"}, {}, {}])
        self.assertEqual(recipes.lighter(b"not a photo"), b"not a photo")
        for bad in ({}, {"nutrition": None}, {"nutrition": "x"}, {"nutrition": {"calories": "2000 kJ", "servingSize": "1 cup"}}):
            self.assertEqual(recipes.macros(bad), {})  # never make up a number
        ids = [b["id"] for b in recipes.Best.LIST]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertTrue(all(b["url"].startswith("https://") and b["title"] and b["kind"] for b in recipes.Best.LIST))
        self.assertLessEqual({b["covers"] for b in recipes.Best.LIST if "covers" in b}, {r["id"] for r in recipes.BOOK})
        best, real, seen = recipes.Best(), recipes.from_url, []
        best.LIST = recipes.Best.LIST[:2]
        def once(url):
            seen.append(url)
            if len(seen) == 1:
                raise OSError("offline")
            return {"title": "x", "source": url, "pic": "/photos/a.jpg", "stars": 5, "votes": 3, "macros": {}}
        try:
            recipes.from_url = once
            self.assertEqual(best.collect(0), 1)  # one page was down
            self.assertEqual(best.collect(0), 0)  # only that one is asked for again
            self.assertEqual((len(seen), best.collect(0), len(seen)), (3, 0, 3))
        finally:
            recipes.from_url = real
        self.assertEqual({r["title"] for r in best.all()}, {b["title"] for b in best.LIST})
        self.assertEqual(len(recipes.Best().got), 2)  # still there after a restart

    def test_private_links_stay_private(self):
        self.assertNotIn("url", store.public("feeds", {"name": "x", "url": "secret"}))
        for bad in ("http://127.0.0.1/", "http://192.168.1.1/", "file:///etc/passwd", "http://localhost:8080/"):
            with self.assertRaises(ValueError):
                net.check_public(bad)

    def test_radar(self):
        r = weather.Radar(self.s)
        with self.assertRaises(ValueError):
            r.box(0)  # no town yet
        self.s.write([{"op": "merge", "col": "settings", "id": "main", "data": {"town": "Austin", "lat": 30.27, "lon": -97.74}}])
        a, b, c, d = map(float, r.box(0).split(","))
        self.assertAlmostEqual((c - a) / (d - b), 1.6, 2)
        self.assertTrue(a < -10880000 < c and b < 3539000 < d)
        now = int(time.time()) // 300 * 300
        for bad in (now + 300, now - 9000, now - 1):
            with self.assertRaises(ValueError):
                r.picture(0, bad)
        with mock.patch.object(weather, "fetch", return_value=b"\x89PNG") as f:
            r.picture(0, now), r.picture(0, now)
            self.assertEqual(f.call_count, 1)
        self.s.write([{"op": "merge", "col": "settings", "id": "main", "data": {"lat": 51.5, "lon": -0.1}}])
        with self.assertRaises(ValueError):
            r.box(0)
        self.assertEqual(self.a.quick("show me the radar")["show"], "weather")

    def test_hourly_weather(self):
        self.s.write([{"op": "merge", "col": "settings", "id": "main", "data": {"town": "Austin", "lat": 30.27, "lon": -97.74}}])
        answer = {"current": {"temperature_2m": 30.4, "weather_code": 71},
                  "hourly": {"time": ["2026-12-25T07:00", "2026-12-25T08:00"], "temperature_2m": [30.4, 28.6], "precipitation_probability": [10, 80], "weather_code": [3, 71]},
                  "daily": {"time": ["2026-12-25"], "weather_code": [71], "temperature_2m_max": [33.2], "temperature_2m_min": [21.1], "precipitation_probability_max": [80]}}
        with mock.patch.object(weather, "fetch_json", return_value=answer):
            w = weather.Weather(self.s).get()
        self.assertEqual(w["hours"][1], {"at": "08:00", "temp": 29, "code": 71, "rain": 80})
        self.assertEqual(w["wet"], {"at": "08:00", "snow": True})

    def test_weather_maps(self):
        r = weather.Radar(self.s)
        self.s.write([{"op": "merge", "col": "settings", "id": "main", "data": {"town": "Austin", "lat": 30.27, "lon": -97.74}}])
        hour = int(time.time()) // 3600 * 3600 + 7200
        iso = lambda t: dt.datetime.fromtimestamp(t, dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        run = hour - 4 * 3600  # the model ran four hours before the hour we want
        about = lambda url: {"model_init_utc": iso(run), "model_forecast_utc": iso(run + 60 * int(url[-9:-5]))}
        with mock.patch.object(weather, "fetch_json", side_effect=about), mock.patch.object(weather, "fetch", return_value=b"\x89PNG") as f:
            r.future(0, hour)
            self.assertIn("LAYERS=refp_0240&", f.call_args[0][0])
            for bad in (hour + 60, hour + 86400, hour - 86400):
                with self.assertRaises(ValueError):
                    r.future(0, bad)
        end = hour // 21600 * 21600 + 259200
        page = f'<Name>ndfd.conus.snow72exd</Name><Dimension name="vtit">{iso(end - 21600)[:16]},{iso(end)[:16]}</Dimension>'
        with mock.patch.object(weather, "fetch", side_effect=lambda u, **k: page.encode() if "Capabilities" in u else b"\x89PNG") as f, \
                mock.patch.object(weather, "fetch_json", return_value={"features": [{"attributes": {"end_time": iso(end)[:19].replace("T", " ")}}]}):
            self.assertEqual(r.totals(), {"snow": end, "rain": end})
            r.total("snow", 1, end)
            self.assertIn("vtit=" + iso(end)[:16], f.call_args[0][0])
            r.total("rain", 1, end)
            self.assertIn("layers=show:9&", f.call_args[0][0])
            with self.assertRaises(ValueError):
                r.total("snow", 1, end - 21600)

    def test_alerts(self):
        self.s.write([{"op": "merge", "col": "settings", "id": "main", "data": {"town": "Austin", "lat": 30.27, "lon": -97.74}}])
        soon = dt.datetime.fromtimestamp(time.time() + 3600, dt.timezone.utc).isoformat()
        one = lambda event, bad, ends, kind="Alert": {"properties": {"event": event, "severity": bad, "onset": None, "effective": soon, "ends": ends, "expires": soon, "messageType": kind, "description": "* WHAT...Heavy\nsnow.\n\n* WHERE...Here.", "instruction": None}}
        a = weather.Alerts(self.s)
        with mock.patch.object(weather, "fetch_json", return_value={"features": [one("Wind Advisory", "Moderate", None), one("Tornado Warning", "Extreme", soon), one("Old Warning", "Severe", "2020-01-01T00:00:00Z"), one("Gone Warning", "Severe", soon, "Cancel")]}):
            got = a.get()
        self.assertEqual([x["event"] for x in got], ["Tornado Warning", "Wind Advisory"])
        self.assertEqual(got[0]["text"], ["What: Heavy snow.", "Where: Here."])

    def test_find_town(self):
        towns = [{"name": "Richmond", "admin1": a, "country": "United States", "country_code": "US", "latitude": 1, "longitude": 2} for a in ("Indiana", "Virginia")]
        def fake(url, q):
            return {"results": towns if q["name"].lower() == "richmond" else towns[1:] if q["name"] == "23220" else []}
        real, weather.fetch_json = weather.fetch_json, fake
        try:
            for text in ("Richmond, Virginia", "richmond virginia", "Richmond VA", "richmond,va", "Richmond, VA 23220", "23220", "Richmond, Virgina", "Richmond, VA, USA"):
                self.assertEqual(weather.find_town(text)["town"], "Richmond, Virginia", text)
            self.assertIsNone(weather.find_town("Nowhere, Virginia"))
        finally:
            weather.fetch_json = real

    def test_verses(self):
        self.assertEqual(assistant.verse(dt.date(2026, 12, 24))["ref"], "Luke 2:11")
        self.assertEqual(assistant.verse(dt.date(2027, 3, 28))["ref"], "Matthew 28:6")


class House(unittest.TestCase):
    """Pretend lights, plugs, a speaker and a TV on this computer."""
    def setUp(self):
        import http.server, json, socketserver, struct, threading
        t = self
        t.sent, t.plug, t.light, t.pressed = [], {"on": 0}, {"on": True, "bri": 254}, False

        class Kasa(socketserver.BaseRequestHandler):
            def handle(self):
                n = struct.unpack(">I", self.request.recv(4))[0]
                ask = json.loads(home.unscramble(self.request.recv(n)))
                if "set_relay_state" in ask["system"]:
                    t.plug["on"] = ask["system"]["set_relay_state"]["state"]
                body = home.scramble(json.dumps({"system": {"get_sysinfo": {"deviceId": "K1", "alias": "Coffee maker", "model": "HS103", "relay_state": t.plug["on"]}}}))
                self.request.sendall(struct.pack(">I", len(body)) + body)

        class Web(http.server.BaseHTTPRequestHandler):
            def log_message(self, *a): pass

            def out(self, body):
                self.send_response(200); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body.encode())

            def do_GET(self):
                self.out({"/query/device-info": "<d><serial-number>R1</serial-number><user-device-name>Den TV</user-device-name><power-mode>PowerOn</power-mode></d>",
                          "/query/active-app": '<a><app id="12">Netflix</app></a>', "/query/apps": '<apps><app id="99" type="x">Zed</app><app id="12" type="x">Netflix</app></apps>',
                          "/api/key1": json.dumps({"lights": {"1": {"name": "Lamp", "state": {"on": t.light["on"], "bri": 254, "reachable": True}}},
                                                   "groups": {"1": {"name": "Kitchen", "type": "Room", "lights": ["1"], "state": {"any_on": t.light["on"]}, "action": {"bri": t.light["bri"]}}}})}[self.path])

            def do_POST(self):
                body = self.rfile.read(int(self.headers["Content-Length"] or 0)).decode()
                t.sent.append(self.path + " " + self.headers.get("SOAPACTION", "").split("#")[-1].strip('"') + body[-400:])
                if self.path == "/api":
                    return self.out(json.dumps([{"success": {"username": "key1"}} if t.pressed else {"error": {"type": 101}}]))
                self.out("<x><CurrentTransportState>PLAYING</CurrentTransportState><CurrentVolume>30</CurrentVolume><TrackMetaData>&lt;dc:title&gt;Amazing Grace&lt;/dc:title&gt;</TrackMetaData></x>")

            def do_PUT(self):
                t.light.update(json.loads(self.rfile.read(int(self.headers["Content-Length"])))); self.out("[]")
        socketserver.ThreadingTCPServer.allow_reuse_address = True
        self.k, self.w = socketserver.ThreadingTCPServer(("127.0.0.1", 0), Kasa), http.server.ThreadingHTTPServer(("127.0.0.1", 0), Web)
        for s in (self.k, self.w):
            threading.Thread(target=s.serve_forever, daemon=True).start()
            self.addCleanup(s.server_close); self.addCleanup(s.shutdown)
        home.FILE.unlink(missing_ok=True)
        self.h, port = home.Home(), self.w.server_port
        info = {"deviceId": "K1", "alias": "Coffee maker", "model": "HS103", "relay_state": 0}
        for x in home.kasa_parts("127.0.0.1", info, self.k.server_address[1]) + self.h.meet("127.0.0.1", {"location": f"http://127.0.0.1:{port}/", "st": "roku:ecp"}) + [
                {"id": "sonos-S", "uuid": "S", "maker": "sonos", "kind": "speaker", "host": "127.0.0.1", "port": port, "name": "Porch"}]:
            self.h.saved["devices"][x["id"]] = x
        self.h.saved["hue"]["b"] = {"host": "127.0.0.1", "port": port}

    def see(self):
        self.h.at = 0
        return {d["name"]: d for d in self.h.state()["devices"]}

    def test_everything(self):
        with self.assertRaisesRegex(ValueError, "round button"):
            self.h.link()
        self.pressed = True
        self.assertFalse(self.h.link()["link"])
        d = self.see()
        self.assertEqual((d["Kitchen"]["on"], d["Kitchen"]["level"], d["Coffee maker"]["on"], d["Porch"]["now"], d["Den TV"]["now"]), (True, 100, False, "Amazing Grace", "Netflix"))
        self.assertNotIn("host", d["Kitchen"])
        self.h.do("kasa-K1", "on")
        self.assertTrue(self.see()["Coffee maker"]["on"])
        self.h.do(d["Kitchen"]["id"], "level", 50)
        self.assertEqual(self.see()["Kitchen"]["level"], 50)
        self.assertEqual(self.h.hear("Turn off all the lights"), "All the lights are off.")
        d = self.see()
        self.assertEqual((d["Kitchen"]["on"], d["Coffee maker"]["on"]), (False, True))  # never the plugs
        self.assertEqual(self.h.hear("turn on the kitchen lights please"), "Kitchen is on.")
        self.assertIsNone(self.h.hear("turn off the timer"))
        self.h.do("sonos-S", "off")
        self.assertTrue(any("Pause" in s for s in self.sent))
        self.assertEqual(self.h.do("roku-R1", "apps")["apps"][0]["name"], "Netflix")
        self.h.do("roku-R1", "app", "12")
        self.assertTrue(any(s.startswith("/launch/12") for s in self.sent))
        with self.assertRaises(ValueError):
            self.h.do("roku-R1", "key", "../x")
        self.assertEqual(home.Home().saved["hue"]["b"]["user"], "key1")
        self.k.shutdown(); self.k.server_close()
        self.assertTrue(self.see()["Coffee maker"]["gone"])

    def test_stays_in_the_house(self):
        for bad in ("8.8.8.8", "example.com", "239.255.255.250"):
            self.assertFalse(home.inside(bad))
        self.assertEqual(self.h.meet("192.168.1.9", {"location": "http://8.8.8.8:80/x", "st": "roku:ecp"}), [])


if __name__ == "__main__":
    unittest.main()
