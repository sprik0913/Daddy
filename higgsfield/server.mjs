// Runs the studio on your own computer: npm start
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { handle } from './api.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
if (existsSync(here('.env'))) process.loadEnvFile(here('.env'));

const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
};
const port = Number(process.env.PORT) || 4173;
// Without a passcode only this computer can open it. With one, phones on the same Wi-Fi can too.
const host = process.env.APP_PASSCODE ? '0.0.0.0' : '127.0.0.1';

createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path.startsWith('/api/')) {
      const chunks = [];
      let size = 0;
      for await (const c of req) {
        if ((size += c.length) > 6 * 1024 * 1024) { res.writeHead(413, { connection: 'close' }).end(); return; }
        chunks.push(c);
      }
      const out = await handle(new Request(new URL(req.url, 'http://localhost'), {
        method: req.method, headers: req.headers,
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks),
      }), process.env);
      res.writeHead(out.status, Object.fromEntries(out.headers));
      res.end(Buffer.from(await out.arrayBuffer()));
      return;
    }
    const file = FILES[path];
    if (!file) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'content-type': file[1], 'cache-control': 'no-cache' });
    res.end(await readFile(here(`public/${file[0]}`)));
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(port, host, () => {
  console.log(`Studio is running at http://localhost:${port}`);
  if (!process.env.HF_API_KEY_ID) console.log('No Higgsfield key yet: copy .env.example to .env and fill it in.');
});
