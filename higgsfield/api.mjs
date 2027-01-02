// The server side of the studio. Keeps the Higgsfield key away from the browser.
// handle(Request, env) -> Response, so it runs under both server.mjs and Netlify.
import { createHash, timingSafeEqual } from 'node:crypto';
import models from './models.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_UPLOAD = 5 * 1024 * 1024;
const MAX_JSON = 100 * 1024;

const json = (body, status = 200, headers = {}) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function sameSecret(a, b) {
  const h = (s) => createHash('sha256').update(String(s)).digest();
  return timingSafeEqual(h(a), h(b));
}

/** Validates what the browser sent and returns the exact Higgsfield path and body. */
export function buildRequest(input) {
  const model = models.find((m) => m.id === input?.model);
  if (!model) throw new HttpError(400, 'Unknown model.');
  const images = Array.isArray(input.images) ? input.images : [];
  if (images.length && !model.image) throw new HttpError(400, `${model.name} does not take photos.`);
  for (const u of images) {
    if (typeof u !== 'string' || !/^https:\/\//.test(u) || !URL.canParse(u)) throw new HttpError(400, 'Bad photo address.');
  }
  const ep = images.length ? model.image : model.text;
  const prompt = typeof input.prompt === 'string' ? input.prompt.trim() : '';
  if (!prompt) throw new HttpError(400, 'Describe what you want first.');
  const body = { prompt };

  for (const [key, spec] of Object.entries(ep.fields)) {
    const v = input.options?.[key];
    if (v === undefined || v === null || v === '') continue;
    const ok = spec.enum ? spec.enum.includes(v)
      : spec.type === 'boolean' ? typeof v === 'boolean'
      : spec.type === 'integer' ? Number.isInteger(v) && v >= spec.minimum && v <= spec.maximum
      : false;
    if (!ok) throw new HttpError(400, `${key.replaceAll('_', ' ')} has a value this model does not accept.`);
    body[key] = v;
  }
  if (model.styles && input.style) {
    if (!UUID.test(input.style)) throw new HttpError(400, 'Bad style.');
    body.style_id = input.style;
  }

  if (images.length) {
    if (ep.images.image_urls) {
      if (images.length > ep.images.image_urls) throw new HttpError(400, 'Too many photos for this model.');
      body.image_urls = images;
    } else {
      const last = ['last_image_url', 'end_image_url'].find((k) => ep.images[k]);
      if (images.length > (last ? 2 : 1)) throw new HttpError(400, 'Too many photos for this model.');
      body.image_url = images[0];
      if (images[1]) body[last] = images[1];
    }
  }
  return { path: ep.path, body };
}

function friendly(status, data) {
  const detail = data?.detail;
  const text = typeof detail === 'string' ? detail
    : Array.isArray(detail) ? detail.map((d) => d?.msg).filter(Boolean).join('. ')
    : detail?.message || '';
  if (status === 401) return 'Higgsfield did not accept the API key. Check HF_API_KEY_ID and HF_API_KEY_SECRET.';
  if (status === 403) return text || 'Your Higgsfield API balance is too low. Add funds at console.higgsfield.ai.';
  if (status === 404) return 'Not found on your Higgsfield account. The model may not be enabled for it.';
  if (status === 423 || status === 503) return 'This model is unavailable right now. Try another one.';
  if (status === 429) return 'Too many generations are running. Wait a moment and try again.';
  return text || `Higgsfield returned an error (${status}).`;
}

async function readJson(req) {
  const raw = await req.text();
  if (raw.length > MAX_JSON) throw new HttpError(413, 'Request is too large.');
  try { return JSON.parse(raw); } catch { throw new HttpError(400, 'Bad request.'); }
}

export async function handle(req, env) {
  const url = new URL(req.url);
  const route = url.pathname.replace(/^\/api\/?/, '');
  const base = env.HF_BASE_URL || 'https://api.higgsfield.ai';
  const configured = Boolean(env.HF_API_KEY_ID && env.HF_API_KEY_SECRET);

  async function hf(path, { method = 'GET', body, headers = {} } = {}) {
    let res;
    try {
      res = await fetch(`${base}/${path}`, {
        method,
        headers: {
          authorization: `Key ${env.HF_API_KEY_ID}:${env.HF_API_KEY_SECRET}`,
          ...(body ? { 'content-type': 'application/json' } : {}),
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(25_000),
      });
    } catch {
      throw new HttpError(502, 'Could not reach Higgsfield. Try again.');
    }
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new HttpError(res.status, friendly(res.status, data));
    return data;
  }

  try {
    if (route === 'config' && req.method === 'GET') {
      return json({ models, configured, locked: Boolean(env.APP_PASSCODE || env.REQUIRE_PASSCODE) });
    }
    // Every other route can spend money or reveal results.
    if (env.REQUIRE_PASSCODE && !env.APP_PASSCODE) {
      throw new HttpError(503, 'Set APP_PASSCODE on the server before using this app online.');
    }
    // The browser URI-encodes it because headers cannot carry every character.
    if (env.APP_PASSCODE && !sameSecret(req.headers.get('x-app-passcode') || '', encodeURIComponent(env.APP_PASSCODE))) {
      throw new HttpError(401, 'Wrong passcode.');
    }
    // A custom header forces a CORS preflight, so other websites cannot use this app's key.
    if (!req.headers.get('x-studio')) throw new HttpError(403, 'Not allowed.');
    if (route === 'unlock' && req.method === 'POST') return json({ ok: true });
    if (!configured) throw new HttpError(503, 'Add your Higgsfield API key to the server first.');

    if (route === 'generate' && req.method === 'POST') {
      const input = await readJson(req);
      if (!UUID.test(input?.key || '')) throw new HttpError(400, 'Bad request.');
      const { path, body } = buildRequest(input);
      const r = await hf(path, { method: 'POST', body, headers: { 'idempotency-key': input.key } });
      return json({ id: r.request_id, status: r.status });
    }
    if (route === 'estimate' && req.method === 'POST') {
      const { path, body } = buildRequest(await readJson(req));
      const r = await hf(`estimate/${path}`, { method: 'POST', body });
      return json({ usd: r?.usd ?? null, note: r?.pricing_description ?? null });
    }
    if (route === 'styles' && req.method === 'GET') {
      const r = await hf('v1/text2image/soul-styles/v2');
      return json((Array.isArray(r) ? r : []).map(({ id, name }) => ({ id, name })));
    }
    if (route === 'upload' && req.method === 'POST') {
      const type = (req.headers.get('content-type') || '').split(';')[0];
      if (!IMAGE_TYPES.includes(type)) throw new HttpError(415, 'Use a JPEG, PNG, WebP or GIF photo.');
      if (Number(req.headers.get('content-length')) > MAX_UPLOAD) throw new HttpError(413, 'That photo is too large.');
      const bytes = await req.arrayBuffer();
      if (!bytes.byteLength || bytes.byteLength > MAX_UPLOAD) throw new HttpError(413, 'That photo is too large or empty.');
      const slot = await hf('files/generate-upload-url', { method: 'POST', body: { content_type: type } });
      // No Higgsfield credentials on this one: it goes to storage, not the API.
      const put = await fetch(slot.upload_url, {
        method: 'PUT', headers: slot.upload_headers, body: bytes, signal: AbortSignal.timeout(25_000),
      }).catch(() => null);
      if (!put?.ok) throw new HttpError(502, 'The photo did not upload. Try again.');
      return json({ url: slot.public_url });
    }
    const m = route.match(/^requests\/([^/]+)(\/cancel)?$/);
    if (m && UUID.test(m[1])) {
      if (!m[2] && req.method === 'GET') {
        const r = await hf(`requests/${m[1]}/status`);
        const urls = [...(r.images || []).map((i) => i.url), r.video?.url].filter((u) => /^https?:\/\//.test(u || ''));
        return json({ status: r.status, urls, error: r.error || null, expires: r.expires_at || null });
      }
      if (m[2] && req.method === 'POST') {
        await hf(`requests/${m[1]}/cancel`, { method: 'POST' });
        return json({ ok: true });
      }
    }
    throw new HttpError(404, 'Not found.');
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Something went wrong on the server.' }, 500);
  }
}
