// A stand-in for the Higgsfield API, for tests. Nothing here reaches the internet or costs money.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#47525c"/></svg>';

export async function startMock() {
  const calls = [], jobs = new Map(), keys = new Map();
  const srv = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    const body = req.headers['content-type'] === 'application/json' && raw.length ? JSON.parse(raw) : raw;
    const path = req.url.slice(1);
    calls.push({ method: req.method, path, headers: req.headers, body });
    const send = (o, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (path === 'file.svg') { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(SVG); return; }
    if (path === 'storage') { res.writeHead(200).end(); return; }
    if (req.headers.authorization !== 'Key id:secret') return send({ detail: 'Invalid credentials' }, 401);
    if (path.startsWith('estimate/')) return send({ usd: '0.094' });
    if (path === 'v1/text2image/soul-styles/v2') return send([{ id: randomUUID(), name: 'Editorial', preview_url: '' }]);
    if (path === 'files/generate-upload-url') {
      return send({ public_url: 'https://cdn.example.com/in.jpg', upload_url: `${srv.url}/storage`, upload_headers: { 'content-type': body.content_type, 'x-amz-tagging': 'retention=temporary' } });
    }
    const m = path.match(/^requests\/([^/]+)\/(status|cancel)$/);
    if (m) {
      const j = jobs.get(m[1]);
      if (!j) return send({ detail: 'Not found' }, 404);
      if (m[2] === 'cancel') { if (j.polls) return send({ detail: 'Already started' }, 400); res.writeHead(202).end(); return; }
      if (++j.polls < 2) return send({ status: 'in_progress', request_id: m[1] });
      return send({ status: 'completed', request_id: m[1], expires_at: new Date(Date.now() + 6e8).toISOString(), images: Array.from({ length: j.n }, () => ({ url: `${srv.url}/file.svg` })) });
    }
    if (body.prompt === 'broke') return send({ detail: 'Insufficient balance' }, 403);
    const key = req.headers['idempotency-key'];
    const id = keys.get(key) || randomUUID();
    if (!keys.has(key)) { keys.set(key, id); jobs.set(id, { polls: 0, n: body.batch_size || 1 }); }
    send({ status: 'queued', request_id: id });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  srv.url = `http://127.0.0.1:${srv.address().port}`;
  return { srv, calls, url: srv.url };
}
