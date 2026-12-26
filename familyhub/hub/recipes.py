"""Recipes: a built-in cookbook, TheMealDB search, and importing from any recipe website."""
import hashlib, html, io, json, logging, re, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from .net import fetch, fetch_json
from .store import DATA

BOOK = json.loads((Path(__file__).parent / "content" / "recipes.json").read_text())
PHOTOS = DATA / "photos"
KINDS = {b"\xff\xd8\xff": "jpg", b"\x89PNG": "png", b"RIFF": "webp"}
log = logging.getLogger("recipes")


def clean(s):
    s = html.unescape(html.unescape(str(s or "")))
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s)).strip()


METRIC = r"\d[\d.,]*(?:\s*(?:kg|g|ml|l)?\s*[-–]\s*\d[\d.,]*)?\s*(?:kg|g|grams?|ml|mls|l|litres?|liters?)\b"
US = r"[\d¼½¾⅓⅔⅛][\d\s./¼½¾⅓⅔⅛–-]*\s*(?:lbs?|pounds?|tablespoons?|teaspoons?|oz|ounces?|cups?|tbsp|tsp|quarts?|pints?|(?:US )?sticks?)\b"


def ingredient(s):
    """Recipe sites leave tangles like "1 lb beef ((, cubed) (Note 2))"."""
    s = re.sub(r"\(\s*(?:see )?notes? \d[^()]*\)", "", clean(s), flags=re.I)
    s = re.sub(r"\s*[-–,;]\s*(?:see )?notes? \d+", "", s, flags=re.I)
    s = re.sub(r"\(\s*[,;]\s*", "(", s)
    s = re.sub(r"\(\s*\(([^()]*)\)\s*\)", r"(\1)", s)
    s = re.sub(r"\(\s*\)", "", s)
    # "2 lb / 1 kg" is one amount said twice. Keep the kitchen one, so doubling a recipe can't leave the other behind.
    s = re.sub(rf"({US})\s*/\s*{METRIC}", r"\1", s, flags=re.I)
    s = re.sub(rf"{METRIC}\s*/\s*({US})", r"\1", s, flags=re.I)
    s = re.sub(rf"({US})\s*\(\s*{METRIC}(?: to {METRIC})?\s*\)", r"\1", s, flags=re.I)
    s = re.sub(rf"^{METRIC}\s*\(\s*({US})\s*\)", r"\1", s, flags=re.I)
    return re.sub(r"\s+([,)])", r"\1", re.sub(r"\s+", " ", s)).strip()


def minutes(iso):
    m = re.match(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?", str(iso or ""))
    return sum(int(x or 0) * k for x, k in zip(m.groups(), (1440, 60, 1))) if m else 0


def steps(x):
    if isinstance(x, str):
        return [clean(s) for s in re.split(r"\r?\n+|(?<=</p>)|(?<=</li>)", x) if clean(s)]
    if isinstance(x, dict):
        return steps(x["itemListElement"]) if "itemListElement" in x else steps(x.get("text") or x.get("name") or "")
    return [s for i in x or [] for s in steps(i)]


def find_recipe(node):
    if isinstance(node, list):
        return next((r for n in node if (r := find_recipe(n))), None)
    if isinstance(node, dict):
        t = node.get("@type")
        if t == "Recipe" or (isinstance(t, list) and "Recipe" in t):
            return node
        return find_recipe([v for v in node.values() if isinstance(v, (dict, list))])


def rating(r):
    a = r.get("aggregateRating")
    a = a[0] if isinstance(a, list) and a else a if isinstance(a, dict) else {}
    try:
        stars, votes = float(a.get("ratingValue") or 0), int(float(a.get("ratingCount") or a.get("reviewCount") or 0))
    except (TypeError, ValueError):
        return {}
    return {"stars": round(stars, 2), "votes": votes} if 0 < stars <= 5 and votes > 0 else {}


def extra(page):
    """Some recipes list a second set of macros, such as for the dressing. It sits beside the recipe in the page's own data."""
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', page, re.S)
    try:
        d = json.loads(m[1])["props"]["pageProps"]["recipe"] if m else {}
        n = {k: d.get(f"{name}_2") for k, name in (("cal", "calories"), ("protein", "protein"), ("carbs", "carbs"), ("fat", "fat"))}
        name = re.sub(r"^for (the )?", "", clean(d.get("macrosFor2")), flags=re.I)[:90]
        n = {k: round(float(v)) for k, v in n.items() if v is not None}
    except (ValueError, KeyError, TypeError, AttributeError):
        return {}
    return {"also": {**n, "size": name}} if name and n.get("cal") else {}


def lighter(body):
    """Some sites hand out photos straight from the camera, and a wall of those would bog down a Pi."""
    try:
        from PIL import Image, ImageOps
        with Image.open(io.BytesIO(body)) as im:
            if max(im.size) <= 1400:
                return body
            im.draft("RGB", (1200, 1200))
            im = ImageOps.exif_transpose(im).convert("RGB")
            im.thumbnail((1200, 1200))
            im.save(out := io.BytesIO(), "JPEG", quality=84)
            return out.getvalue()
    except Exception as e:  # the full-size photo still works
        log.warning("photo kept at full size: %s", e)
        return body


def makes(y):
    """'12 Burritos' says more than 'serves 12'."""
    y = next((t for i in (y if isinstance(y, list) else [y]) if re.fullmatch(r"\d+ [A-Za-z][A-Za-z ]{2,28}", t := clean(i))), "")
    return {"makes": y} if y and not re.search(r"serving|people|portion", y, re.I) else {}


def macros(r):
    """Calories, protein, carbs and fat in one serving, only as the recipe itself gives them. Never worked out or guessed."""
    n = r.get("nutrition")
    n = n[0] if isinstance(n, list) and n else n
    if not isinstance(n, dict):
        return {}
    out = {}
    for k, name in (("cal", "calories"), ("protein", "proteinContent"), ("carbs", "carbohydrateContent"), ("fat", "fatContent")):
        m = re.match(r"\s*(\d+(?:\.\d+)?)\s*(\w*)", str(n.get(name) or "").replace(",", ""))
        if m and m[2].lower() in (("", "cal", "cals", "kcal", "calorie", "calories") if k == "cal" else ("", "g", "gram", "grams")):
            out[k] = round(float(m[1]))
    size = re.sub(r"^for ", "", clean(n.get("servingSize")), flags=re.I)[:60]
    return {**out, **({"size": size} if size and not re.fullmatch(r"1?\s*servings?", size, re.I) else {})} if out else {}


def image(x):
    x = x[0] if isinstance(x, list) and x else x
    x = x.get("url") if isinstance(x, dict) else x
    return x if isinstance(x, str) and x.startswith("http") else ""


def picture(url):
    """Keep our own copy of a recipe's photo, and return where the screens can find it."""
    if not url:
        return ""
    name = "food-" + hashlib.sha1(url.encode()).hexdigest()[:16]
    if old := next(PHOTOS.glob(name + ".*"), None):
        return "/photos/" + old.name
    try:
        body = fetch(url, public_only=True)
    except (OSError, ValueError) as e:
        log.warning("no picture: %s", e)
        return ""
    if not (ext := next((e for sig, e in KINDS.items() if body.startswith(sig)), None)):
        return ""
    if (less := lighter(body)) is not body:
        body, ext = less, "jpg"
    PHOTOS.mkdir(parents=True, exist_ok=True)
    tmp = PHOTOS / (name + "~")
    tmp.write_bytes(body)
    tmp.rename(PHOTOS / f"{name}.{ext}")
    return f"/photos/{name}.{ext}"


def from_page(page, url):
    for block in re.findall(r"<script[^>]*application/ld\+json[^>]*>(.*?)</script>", page, re.S | re.I):
        try:
            r = find_recipe(json.loads(block.strip(), strict=False))
        except ValueError:
            continue
        if r and r.get("recipeIngredient"):
            y = r.get("recipeYield")
            n = re.search(r"\d+", str(y[0] if isinstance(y, list) and y else y or ""))
            return {"title": clean(r.get("name")) or "Recipe", "minutes": minutes(r.get("totalTime")) or
                    minutes(r.get("prepTime")) + minutes(r.get("cookTime")), "serves": int(n[0]) if n else 4,
                    "ingredients": [ingredient(i) for i in r["recipeIngredient"]],
                    "steps": steps(r.get("recipeInstructions")), "source": url, "image": image(r.get("image")), "macros": macros(r),
                    **makes(y), **extra(page), **rating(r)}
    raise ValueError("I couldn't find a recipe on that page. You can still type it in.")


def from_url(url):
    r = from_page(fetch(url, public_only=True).decode("utf-8", "replace"), url)
    pic = picture(r.pop("image"))
    return {**r, "pic": pic}


class Best:
    """Family recipes with top ratings, from the websites that publish them. The Pi reads each page once, slowly, keeps
    a copy at home, and looks again every couple of months. Only the links are part of this project."""
    LIST = json.loads((Path(__file__).parent / "content" / "best.json").read_text())
    AGE = 60 * 86400

    def __init__(self, changed=lambda: None):
        self.file, self.changed = DATA / "best.json", changed
        try:
            self.got = json.loads(self.file.read_text())
        except (OSError, ValueError):
            self.got = {}

    def all(self):
        return [{**self.got[b["id"]], **{k: v for k, v in b.items() if k != "url"}, "tags": [b["kind"]]} for b in self.LIST if b["id"] in self.got]

    def run(self):
        while True:
            missed = self.collect()
            time.sleep(1800 if missed else 86400)

    def collect(self, pause=1):
        missed = 0
        for b in self.LIST:
            old = self.got.get(b["id"])
            if old and old.get("source") == b["url"] and old.get("pic") and "macros" in old and time.time() - old["at"] < self.AGE:
                continue
            try:
                self.got = {**self.got, b["id"]: {**from_url(b["url"]), "at": time.time()}}
                tmp = self.file.with_suffix(".new")
                tmp.write_text(json.dumps(self.got))
                tmp.rename(self.file)
                self.changed()
            except Exception as e:
                missed += 1
                log.warning("%s: %s", b["url"], e)
            time.sleep(pause)
        return missed


BEST = Best()


def meal(m):
    ing = [f"{(m.get(f'strMeasure{i}') or '').strip()} {(m.get(f'strIngredient{i}') or '').strip()}".strip()
           for i in range(1, 21) if (m.get(f"strIngredient{i}") or "").strip()]
    st = [s for s in steps(m.get("strInstructions") or "") if not re.fullmatch(r"(step\s*)?\d+\W*", s, re.I)]
    src = m.get("strSource") or ""
    return {"title": m["strMeal"], "minutes": 0, "serves": 4, "ingredients": ing, "steps": st,
            "image": m.get("strMealThumb") or "", "source": src if src.startswith("http") else "https://www.themealdb.com/meal/" + str(m["idMeal"])}


def search_web(q):
    found = fetch_json("https://www.themealdb.com/api/json/v1/1/search.php", {"s": q}).get("meals")
    found = [meal(m) for m in (found or [])[:12]]
    with ThreadPoolExecutor(6) as pool:
        return [{**r, "pic": p} for r, p in zip(found, pool.map(picture, [r.pop("image") for r in found]))]


def best(store, q):
    """The recipe whose name shares the most words with q, or None."""
    want = {w.rstrip("s") for w in re.findall(r"[a-z]+", q.lower())} - {"a", "the", "some", "for", "recipe", "and", "with"}
    book = {**store.all("recipes"), **{r["id"]: r for r in BEST.all() + BOOK}}
    score = lambda r: len(want & {w.rstrip("s") for w in re.findall(r"[a-z]+", r.get("title", "").lower())})
    i = max(book, key=lambda k: score(book[k]), default=None)
    return (i, book[i]) if i and want and score(book[i]) >= (len(want) + 1) // 2 else (None, None)
