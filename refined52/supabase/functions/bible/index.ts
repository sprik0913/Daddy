// Bible text proxy for API.Bible (licensed translations such as the NLT).
// The API key lives only in the Supabase secret API_BIBLE_KEY; it never reaches the app.
// Nothing is stored: each request fetches the passage and returns it with the publisher's
// copyright line and the FUMS data API.Bible requires for usage reporting.
//
//   POST { action: "bibles" }                                   -> Bibles this key can use
//   POST { action: "passage", bibleId, passageId: "JHN.3.16-JHN.3.18" | "JHN.3" }
const ORIGINS = ["https://forged52.pages.dev", "http://localhost:8765"];
const cors = (o: string | null) => ({
  "Access-Control-Allow-Origin": o && (ORIGINS.includes(o) || o.endsWith(".forged52.pages.dev")) ? o : ORIGINS[0],
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const BASE = "https://rest.api.bible/v1";
const ok = /^[A-Za-z0-9-]{4,64}$/, pid = /^[1-3A-Z]{3}\.\d{1,3}(\.\d{1,3})?(-[1-3A-Z]{3}\.\d{1,3}(\.\d{1,3})?)?$/;

Deno.serve(async (req) => {
  const h = { ...cors(req.headers.get("origin")), "content-type": "application/json" };
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  const key = Deno.env.get("API_BIBLE_KEY") || Deno.env.get("API_Bible_Key"); // either spelling
  if (!key) return new Response(JSON.stringify({ configured: false, error: "Bible service not configured" }), { status: 503, headers: h });
  let body: Record<string, string> = {};
  try { body = await req.json(); } catch { /* empty */ }
  const get = (path: string) => fetch(BASE + path, { headers: { "api-key": key } });
  try {
    if (body.action === "bibles") {
      const r = await get("/bibles");
      const j = await r.json();
      if (!r.ok) return new Response(JSON.stringify({ error: j?.message || "API.Bible error", status: r.status }), { status: 502, headers: h });
      const list = (j.data || []).map((b: Record<string, any>) => ({ id: b.id, abbr: b.abbreviationLocal || b.abbreviation, name: b.nameLocal || b.name, lang: b.language?.id }));
      return new Response(JSON.stringify({ configured: true, bibles: list }), { headers: h });
    }
    if (body.action === "passage") {
      if (!ok.test(body.bibleId || "") || !pid.test(body.passageId || "")) return new Response(JSON.stringify({ error: "bad request" }), { status: 400, headers: h });
      const q = "content-type=json&include-notes=false&include-titles=false&include-chapter-numbers=false&include-verse-numbers=true&include-verse-spans=false";
      const r = await get(`/bibles/${body.bibleId}/passages/${body.passageId}?${q}`);
      const j = await r.json();
      if (!r.ok) return new Response(JSON.stringify({ error: j?.message || "API.Bible error", status: r.status }), { status: r.status === 404 ? 404 : 502, headers: h });
      // flatten the JSON content into [{n, t}] verses
      const verses: { n: number; t: string }[] = []; let cur: { n: number; t: string } | null = null;
      const walk = (node: any) => {
        if (!node) return;
        if (Array.isArray(node)) { node.forEach(walk); return; }
        if (node.name === "verse" && node.attrs?.number) { cur = { n: +node.attrs.number, t: "" }; verses.push(cur); return; }
        if (node.type === "text" && typeof node.text === "string") { if (cur) cur.t += node.text; return; }
        if (node.name === "para" && cur) cur.t += " "; // poetry and paragraph breaks become spaces
        if (node.items) walk(node.items);
      };
      walk(j.data?.content);
      return new Response(JSON.stringify({ reference: j.data?.reference, copyright: j.data?.copyright, verses: verses.map((v) => ({ n: v.n, t: v.t.replace(/\s+/g, " ").trim() })).filter((v) => v.t), meta: j.meta || null }), { headers: h });
    }
    return new Response(JSON.stringify({ error: "unknown action" }), { status: 400, headers: h });
  } catch (e) {
    return new Response(JSON.stringify({ error: "Bible service unavailable" }), { status: 502, headers: h });
  }
});
