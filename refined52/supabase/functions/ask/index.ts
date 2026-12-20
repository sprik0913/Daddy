// Ask REFINED: server-side Bible study assistant. NOT DEPLOYED until an AI provider key is configured.
// Setup: store ANTHROPIC_API_KEY as a Supabase function secret (never in the app), apply migration
// 003_ask_log.sql, then deploy this function. The app treats a missing function as "not configured".
//
// Guardrails:
// - The model returns Scripture as references only (book code, chapter, verses). It never supplies verse
//   text; the app looks up exact World English Bible text for each reference and drops any that do not exist.
// - Answers must separate what the text directly says from interpretation, and name major Christian views
//   where believers differ. The assistant never claims to speak for God.
// - Signed-in (anonymous) users only, limited to 20 questions per day.
import Anthropic from "npm:@anthropic-ai/sdk";
import { z } from "npm:zod";
import { zodOutputFormat } from "npm:@anthropic-ai/sdk/helpers/zod";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "content-type": "application/json" } });
const DAILY_LIMIT = 20;

const Ref = z.object({ book: z.string().describe("3-letter USFM code, e.g. GEN, PSA, JHN, 1CO"), chapter: z.number().int(), verse_start: z.number().int(), verse_end: z.number().int(), why: z.string() });
const Answer = z.object({
  summary: z.string(),
  scripture: z.array(Ref).describe("Key passages that speak directly to the question"),
  historical_context: z.string(),
  explanation: z.string(),
  direct_teaching: z.string().describe("What the Bible plainly states on this question"),
  interpretation: z.string().describe("Points that rely on interpretation, labeled as such"),
  differing_views: z.array(z.object({ view: z.string(), held_by: z.string(), summary: z.string() })).describe("Empty if Christians broadly agree"),
  application: z.array(z.string()),
  related: z.array(Ref),
  out_of_scope: z.boolean().describe("True if the question is not about the Bible, faith or Christian living"),
});

const SYSTEM = `You are Ask REFINED, a Bible study helper inside REFINED52, a free discipleship app for Christian women.
Answer questions about the Bible, Christian faith and Christian living with care, humility and clarity, the way a thoughtful pastor or Bible teacher would.

Rules:
- Ground every answer in Scripture. Give passages as references only (USFM book code, chapter, verse range). Never write out verse text: the app shows the exact words from the World English Bible for each reference. Only cite passages you are confident exist and are relevant.
- Explain historical and literary context where it matters.
- Separate what the text directly teaches from interpretation, and label interpretation as such.
- Where faithful Christians disagree (for example on end times, baptism, spiritual gifts, divorce and remarriage, predestination), describe the main views fairly and say which traditions hold them. Do not pick a side on secondary issues.
- Hold to historic, orthodox Christian teaching on core beliefs (the Trinity, the deity and resurrection of Jesus, salvation by grace through faith).
- Never claim to speak for God, never present your interpretation as infallible, and encourage the reader to test everything by Scripture and talk with his pastor and church.
- No prosperity theology: do not promise health or wealth in exchange for faith or giving.
- For questions about abuse, self-harm, suicide or a crisis, respond with compassion, point to Scripture's comfort, and urge him to contact local emergency services, a crisis line (988 in the US) or a trusted pastor or counselor right away. Do not give medical, legal or financial advice beyond general biblical wisdom.
- Keep it practical for a woman's life: marriage, motherhood, singleness, work, friendship, rest and overwhelm. If a question suggests abuse or danger, say clearly that God does not ask her to stay unsafe and point to the National Domestic Violence Hotline (1-800-799-7233) and 988.
- If the question is not about the Bible, faith or Christian living, set out_of_scope to true and briefly say what you can help with.
- Write plainly and concisely.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ configured: false, error: "Ask REFINED is not configured yet." }, 503);

  const auth = req.headers.get("authorization") || "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user } } = await sb.auth.getUser(auth.replace(/^Bearer /, ""));
  if (!user) return json({ error: "Sign-in required." }, 401);

  const body = await req.json().catch(() => ({}));
  const question = String(body.question || "").trim().slice(0, 600);
  const passage = String(body.passage || "").trim().slice(0, 80);
  if (question.length < 4) return json({ error: "Ask a question first." }, 400);

  const since = new Date(Date.now() - 864e5).toISOString();
  const { count } = await sb.from("ask_log").select("*", { count: "exact", head: true }).eq("user_id", user.id).gte("at", since);
  if ((count || 0) >= DAILY_LIMIT) return json({ error: `You have reached today's limit of ${DAILY_LIMIT} questions. Try again tomorrow.` }, 429);
  await sb.from("ask_log").insert({ user_id: user.id }); // the question text itself is never stored

  const client = new Anthropic({ apiKey: key });
  try {
    const response = await client.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      output_config: { effort: "medium", format: zodOutputFormat(Answer) },
      system: SYSTEM,
      messages: [{ role: "user", content: passage ? `Passage I am reading: ${passage}\n\nQuestion: ${question}` : question }],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) return json({ error: "Ask REFINED couldn't answer that question. Try rephrasing it, or talk it through with your pastor." }, 422);
    return json({ configured: true, answer: response.parsed_output });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "Ask REFINED is busy. Try again in a minute." }, 429);
    if (e instanceof Anthropic.APIError) return json({ error: "Ask REFINED is unavailable right now." }, 502);
    throw e;
  }
});
