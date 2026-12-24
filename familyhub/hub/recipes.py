"""Recipes: a built-in cookbook, TheMealDB search, and importing from any recipe website."""
import html, json, re
from pathlib import Path
from .net import fetch, fetch_json

BOOK = json.loads((Path(__file__).parent / "content" / "recipes.json").read_text())


def clean(s):
    s = html.unescape(html.unescape(str(s or "")))
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s)).strip()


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
                    "ingredients": [clean(i) for i in r["recipeIngredient"]],
                    "steps": steps(r.get("recipeInstructions")), "source": url}
    raise ValueError("I couldn't find a recipe on that page. You can still type it in.")


def from_url(url):
    return from_page(fetch(url, public_only=True).decode("utf-8", "replace"), url)


def meal(m):
    ing = [f"{(m.get(f'strMeasure{i}') or '').strip()} {(m.get(f'strIngredient{i}') or '').strip()}".strip()
           for i in range(1, 21) if (m.get(f"strIngredient{i}") or "").strip()]
    st = [s for s in steps(m.get("strInstructions") or "") if not re.fullmatch(r"(step\s*)?\d+\W*", s, re.I)]
    src = m.get("strSource") or ""
    return {"title": m["strMeal"], "minutes": 0, "serves": 4, "ingredients": ing, "steps": st,
            "source": src if src.startswith("http") else "https://www.themealdb.com/meal/" + str(m["idMeal"])}


def search_web(q):
    found = fetch_json("https://www.themealdb.com/api/json/v1/1/search.php", {"s": q}).get("meals")
    return [meal(m) for m in (found or [])[:12]]


def best(store, q):
    """The recipe whose name shares the most words with q, or None."""
    want = {w.rstrip("s") for w in re.findall(r"[a-z]+", q.lower())} - {"a", "the", "some", "for", "recipe", "and", "with"}
    book = {**{r["id"]: r for r in BOOK}, **store.all("recipes")}
    score = lambda r: len(want & {w.rstrip("s") for w in re.findall(r"[a-z]+", r.get("title", "").lower())})
    i = max(book, key=lambda k: score(book[k]), default=None)
    return (i, book[i]) if i and want and score(book[i]) >= (len(want) + 1) // 2 else (None, None)
