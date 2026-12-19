#!/usr/bin/env node
// Family Wall server: no dependencies, just Node 18+.
// Serves the app, stores the family's data in data/family.json, and pushes live
// updates to every open screen (wall + phones) with Server-Sent Events.
'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const FW = require('./public/model.js');

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'family.json');
const PUBLIC = path.join(__dirname, 'public');

// ---------- State ----------
fs.mkdirSync(DATA_DIR, { recursive: true });
let state;
try {
  state = Object.assign(FW.emptyState(), JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')));
} catch (e) {
  if (fs.existsSync(DATA_FILE)) {
    // Keep a corrupt file rather than overwrite it.
    fs.copyFileSync(DATA_FILE, DATA_FILE + '.broken-' + Date.now());
  }
  state = FW.starterState();
}

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(state));
    fs.renameSync(tmp, DATA_FILE);
    backup();
  }, 250);
}
save();

// One backup per day, keep 14.
function backup() {
  const dir = path.join(DATA_DIR, 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, 'family-' + FW.ymd(new Date()) + '.json');
  if (!fs.existsSync(f)) fs.copyFileSync(DATA_FILE, f);
  const all = fs.readdirSync(dir).filter((n) => n.startsWith('family-')).sort();
  while (all.length > 14) fs.unlinkSync(path.join(dir, all.shift()));
}

// ---------- Live updates ----------
const clients = new Set();
function broadcast(msg) {
  const line = 'data: ' + JSON.stringify(msg) + '\n\n';
  for (const res of clients) res.write(line);
}
setInterval(() => { for (const res of clients) res.write(': ping\n\n'); }, 25000);

// ---------- Calendar feeds (Google / iCloud / Outlook "secret iCal address") ----------
const feedCache = new Map(); // url -> { at, events, error }

function fetchText(url, redirects = 4) {
  return new Promise((resolve, reject) => {
    url = url.replace(/^webcal:\/\//i, 'https://');
    const lib = url.startsWith('https:') ? https : http;
    const req = lib.get(url, { headers: { 'User-Agent': 'FamilyWall/1.0' }, timeout: 15000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) {
        res.resume();
        return resolve(fetchText(new URL(res.headers.location, url).toString(), redirects - 1));
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { body += c; if (body.length > 20e6) req.destroy(new Error('too big')); });
      res.on('end', () => resolve(body));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

function unfold(ics) { return ics.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, ''); }
function icsText(v) { return v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim(); }

// Returns { date: Date, allDay: bool }. Times with TZID are treated as local time on the Pi.
function icsDate(prop) {
  const v = prop.value;
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(v.trim());
  if (!m) return null;
  if (!m[4]) return { date: new Date(+m[1], +m[2] - 1, +m[3]), allDay: true };
  if (m[7]) return { date: new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0))), allDay: false };
  return { date: new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)), allDay: false };
}

function parseIcs(ics) {
  const out = [];
  const lines = unfold(ics).split('\n');
  let ev = null;
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line === 'BEGIN:VEVENT') { ev = { exdates: [] }; continue; }
    if (line === 'END:VEVENT') { if (ev && ev.DTSTART) out.push(ev); ev = null; continue; }
    if (!ev) continue;
    const c = line.indexOf(':');
    if (c < 0) continue;
    const left = line.slice(0, c), value = line.slice(c + 1);
    const [name, ...params] = left.split(';');
    const prop = { value, params };
    if (name === 'EXDATE') value.split(',').forEach((v) => ev.exdates.push({ value: v, params }));
    else if (['DTSTART', 'DTEND', 'SUMMARY', 'RRULE', 'UID', 'RECURRENCE-ID', 'STATUS', 'LOCATION'].includes(name)) ev[name] = prop;
  }
  return out;
}

const DOW = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

// Expand an event (and simple RRULEs) into occurrences inside [from, to).
function expand(ev, from, to) {
  const s = icsDate(ev.DTSTART);
  if (!s) return [];
  const e = ev.DTEND ? icsDate(ev.DTEND) : null;
  const dur = e ? e.date - s.date : (s.allDay ? 86400000 : 3600000);
  const ex = new Set(ev.exdates.map((x) => { const d = icsDate(x); return d ? d.date.getTime() : 0; }));
  const starts = [];
  if (!ev.RRULE) starts.push(s.date);
  else {
    const r = {};
    ev.RRULE.value.split(';').forEach((kv) => { const [k, v] = kv.split('='); r[k] = v; });
    const interval = Number(r.INTERVAL || 1);
    const until = r.UNTIL ? icsDate({ value: r.UNTIL }).date : null;
    let count = r.COUNT ? Number(r.COUNT) : Infinity;
    const byday = r.BYDAY ? r.BYDAY.split(',') : null;
    const limit = until && until < to ? until : to;
    const step = (d, n) => {
      const x = new Date(d);
      if (r.FREQ === 'DAILY') x.setDate(x.getDate() + n);
      else if (r.FREQ === 'WEEKLY') x.setDate(x.getDate() + 7 * n);
      else if (r.FREQ === 'MONTHLY') x.setMonth(x.getMonth() + n);
      else if (r.FREQ === 'YEARLY') x.setFullYear(x.getFullYear() + n);
      else return null;
      return x;
    };
    if (r.FREQ === 'WEEKLY' && byday) {
      // Walk week by week from the week of DTSTART.
      const days = byday.map((d) => DOW[d.slice(-2)]).filter((d) => d !== undefined).sort();
      const weekStart = new Date(s.date); weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      for (let w = 0; w < 600 && count > 0; w++) {
        const ws = new Date(weekStart); ws.setDate(ws.getDate() + 7 * w * interval);
        if (ws > limit) break;
        for (const d of days) {
          const occ = new Date(ws); occ.setDate(occ.getDate() + d);
          if (occ < s.date) continue;
          if (occ > limit || count <= 0) break;
          count--;
          starts.push(occ);
        }
      }
    } else if (r.FREQ === 'MONTHLY' && byday && /^-?\d/.test(byday[0])) {
      // e.g. BYDAY=2TU (second Tuesday) or -1FR (last Friday)
      const m = /^(-?\d)([A-Z]{2})$/.exec(byday[0]);
      const nth = Number(m[1]), dow = DOW[m[2]];
      for (let i = 0; i < 600 && count > 0; i++) {
        const base = new Date(s.date.getFullYear(), s.date.getMonth() + i * interval, 1, s.date.getHours(), s.date.getMinutes());
        let occ;
        if (nth > 0) { occ = new Date(base); occ.setDate(1 + ((dow - base.getDay() + 7) % 7) + 7 * (nth - 1)); }
        else { occ = new Date(base.getFullYear(), base.getMonth() + 1, 0, base.getHours(), base.getMinutes()); occ.setDate(occ.getDate() - ((occ.getDay() - dow + 7) % 7)); }
        if (occ.getMonth() !== base.getMonth()) continue;
        if (occ > limit) break;
        if (occ < s.date) continue;
        count--;
        starts.push(occ);
      }
    } else {
      let d = new Date(s.date);
      for (let i = 0; i < 3000 && d && d <= limit && count > 0; i++) {
        starts.push(d);
        count--;
        d = step(s.date, (i + 1) * interval);
      }
    }
  }
  const title = ev.SUMMARY ? icsText(ev.SUMMARY.value) : '(busy)';
  return starts
    .filter((d) => !ex.has(d.getTime()) && d.getTime() + dur > from.getTime() && d < to)
    .map((d) => ({
      uid: ev.UID ? ev.UID.value : '',
      title,
      allDay: s.allDay,
      start: d.toISOString(),
      end: new Date(d.getTime() + dur).toISOString(),
      location: ev.LOCATION ? icsText(ev.LOCATION.value) : '',
    }));
}

async function loadFeed(feed) {
  const hit = feedCache.get(feed.url);
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit;
  try {
    const text = await fetchText(feed.url);
    const raw = parseIcs(text);
    const from = FW.addDays(new Date(), -45), to = FW.addDays(new Date(), 120);
    // Single changed instances (RECURRENCE-ID) replace the regular occurrence.
    const overrides = new Map();
    for (const ev of raw) if (ev['RECURRENCE-ID']) {
      const d = icsDate(ev['RECURRENCE-ID']);
      if (d) overrides.set((ev.UID ? ev.UID.value : '') + '|' + d.date.getTime(), true);
    }
    let events = [];
    for (const ev of raw) {
      if (ev.STATUS && ev.STATUS.value === 'CANCELLED') continue;
      for (const occ of expand(ev, from, to)) {
        if (!ev['RECURRENCE-ID'] && overrides.has(occ.uid + '|' + new Date(occ.start).getTime())) continue;
        events.push(occ);
      }
    }
    const result = { at: Date.now(), events, error: null };
    feedCache.set(feed.url, result);
    return result;
  } catch (err) {
    const result = { at: Date.now() - 8 * 60 * 1000, events: hit ? hit.events : [], error: String(err.message || err) };
    feedCache.set(feed.url, result);
    return result;
  }
}

// ---------- HTTP ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg' };

function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let b = '';
    req.on('data', (c) => { b += c; if (b.length > 2e6) req.destroy(); });
    req.on('end', () => resolve(b));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/state' && req.method === 'GET') return send(res, 200, state);

    if (url.pathname === '/api/change' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}');
      const changes = Array.isArray(body.changes) ? body.changes : [body];
      let ok = 0;
      for (const c of changes) if (FW.apply(state, c)) ok++;
      if (!ok) return send(res, 400, { error: 'nothing applied' });
      state.version++;
      save();
      broadcast({ version: state.version, from: body.client || '' , changes });
      return send(res, 200, { version: state.version });
    }

    if (url.pathname === '/api/stream') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      res.write('retry: 3000\n');
      res.write('data: ' + JSON.stringify({ version: state.version }) + '\n\n');
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }

    if (url.pathname === '/api/feeds') {
      const results = await Promise.all(state.feeds.filter((f) => f.url).map(async (f) => {
        const r = await loadFeed(f);
        return { id: f.id, memberId: f.memberId, name: f.name, error: r.error, events: r.events };
      }));
      return send(res, 200, results);
    }

    // Static files
    let p = decodeURIComponent(url.pathname);
    if (p === '/') p = '/index.html';
    const file = path.normalize(path.join(PUBLIC, p));
    if (!file.startsWith(PUBLIC)) return send(res, 403, 'no', 'text/plain');
    fs.readFile(file, (err, data) => {
      if (err) return send(res, 404, 'not found', 'text/plain');
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  } catch (err) {
    send(res, 500, { error: String(err.message || err) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Family Wall running: http://localhost:${PORT}  (data: ${DATA_FILE})`);
});
