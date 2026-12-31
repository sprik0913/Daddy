'use strict';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return ymd(d); };
const today = () => ymd(new Date());
const fmt = (s, o) => day(s).toLocaleDateString('en-US', o);
const ampm = () => !!(S && cfg().ampm); // 24-hour time unless Settings says otherwise
const GLASS = ['matte', 'forest', 'canyon', 'storm'];
const look = () => [...GLASS, 'titan', 'lake', 'blue'].find(l => l === cfg().look) || 'matte'; // one of GLASS, titan, lake or blue
const clockTime = t => { const [h, m] = t.split(':').map(Number); return !ampm() ? `${pad(h)}:${pad(m)}` : `${h % 12 || 12}${m ? ':' + pad(m) : ''} ${h < 12 ? 'AM' : 'PM'}`; };
const kiosk = new URLSearchParams(location.search).has('kiosk');
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TABS = [['today', 'Today'], ['calendar', 'Calendar'], ['chores', 'Chores'], ['meals', 'Meals'], ['weather', 'Weather'], ['lists', 'Lists'], ['faith', 'Faith'], ['settings', 'Settings']];
const TINY = { headers: { 'Content-Type': 'application/json' }, method: 'POST' };

let S = null, wx = null, tab = 'today', cal = { mode: 'month', at: today(), who: '' }, week = today(), mealsView = 'plan', events = {}, hide = 0, undoOps = null, zoom = 0, sheet = 'radar', totals = {}, alerts = [], kidAt = '';

// ---------- talking to the Pi ----------
async function get(path) {
  const r = await fetch(path), j = await r.json();
  if (!r.ok) throw Error(j.error);
  return j;
}
async function post(path, data) {
  const r = await fetch(path, { ...TINY, body: JSON.stringify(data) }), j = await r.json();
  if (!r.ok) throw Error(j.error);
  return j;
}
const D = c => S.docs[c];
const freshen = p => { const i = FIRST.indexOf(p?.color); if (i >= 0) p.color = COLORS[i % 8]; return p; };
const photo = id => D('photos')[id] && `/photos/${D('photos')[id].file}`;
const face = p => mark(p.name, p.color, photo(p.photo));
// A different family photo every few hours; a mountain until there are some.
const hero = () => { const ph = list('photos').sort((a, b) => a.at - b.at), n = Math.floor(day(today()) / 864e5) * 6 + Math.floor(new Date().getHours() / 4); return ph.length ? photo(ph[n % ph.length].id) : ''; };
const list = c => Object.entries(D(c)).map(([id, d]) => ({ id, ...d }));
const cfg = () => D('settings').main || {};
const people = () => list('people').sort((a, b) => (a.order || 0) - (b.order || 0));
const write = (...ops) => !ops.length ? Promise.resolve({ ids: [] }) : post('/api/write', { ops }).catch(e => { toast(e.message || "That didn't save. Is the Pi on?"); throw e; });
const put = (col, id, data) => write({ op: 'set', col, id, data });
const patch = (col, id, data) => write({ op: 'merge', col, id, data });
async function del(col, id, label) {
  const old = D(col)[id];
  await write({ op: 'delete', col, id });
  toast(`${label} removed`, [{ op: 'set', col, id, data: old }]);
}
function toast(msg, undo) {
  undoOps = undo;
  $('#toast').innerHTML = `<span>${esc(msg)}</span>${undo ? '<button data-act="undo">Undo</button>' : ''}`;
  $('#toast').hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $('#toast').hidden = true, undo ? 8000 : 4500);
}

// ---------- calendar cache ----------
async function load(a, b) {
  const key = a + b;
  try {
    const got = await get(`/api/calendar?from=${a}&to=${b}`);
    if (JSON.stringify(events[key]) !== JSON.stringify(got)) { events[key] = got; draw(); }
  } catch { events[key] ??= []; }
}
const between = (a, b) => { if (!events[a + b]) { events[a + b] = []; load(a, b); } return events[a + b]; };
const refreshCalendar = () => Object.keys(events).forEach(k => load(k.slice(0, 10), k.slice(10)));

// ---------- chores ----------
const dueFor = (pid, d) => list('chores').filter(c => c.who?.includes(pid) && (c.days || [0, 1, 2, 3, 4, 5, 6]).includes(day(d).getDay()));
const isKid = p => p.kid && !/^(mom|mommy|mama|dad|daddy|papa)$/i.test(p.name.trim());
const dueToday = pid => dueFor(pid, today()).filter(c => !isDone(c.id, pid, today())).length;
const isDone = (cid, pid, d) => D('days')[d]?.done?.[`${cid}.${pid}`] != null;
const bucks = c => (c < 0 ? '-' : '') + '$' + (Math.abs(c) / 100).toFixed(c % 100 ? 2 : 0);
const balance = pid => list('money').reduce((n, m) => n + (m.person === pid ? m.cents : 0), 0) + Object.values(D('days')).reduce((n, d) => n + Object.entries(d.paid || {}).reduce((m, [k, v]) => m + (k.endsWith('.' + pid) ? v : 0), 0), 0);
const homework = pid => list('items').filter(i => i.list === 'homework' && (!pid || i.who === pid)).sort((a, b) => !!a.done - !!b.done || (a.due || '9').localeCompare(b.due || '9') || a.at - b.at);
const when = d => { const n = Math.round((day(d) - day(today())) / 864e5); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n > 1 && n < 7 ? fmt(d, { weekday: 'long' }) : fmt(d, { month: 'short', day: 'numeric' }); };
function streak(pid) {
  let n = 0;
  for (let i = 0, d = today(); i < 366; i++, d = plus(d, -1)) {
    const due = dueFor(pid, d);
    if (!due.length) continue;
    if (due.every(c => isDone(c.id, pid, d))) n++; else if (i) break;
  }
  return n;
}
async function tick(cid, pid, d) {
  const c = D('chores')[cid], p = D('people')[pid], was = isDone(cid, pid, d), k = `${cid}.${pid}`, due = dueFor(pid, d), n = due.filter(x => isDone(x.id, pid, d)).length;
  const team = cfg().team, before = team && teamCount(), race = list('timers').find(x => x.race), rest = people().reduce((a, x) => a + dueToday(x.id), 0);
  popped = was ? '' : cid + pid; setTimeout(() => popped = '', 900);
  const all = !was && n + 1 === due.length;
  if (!was) play(all ? [523, 659, 784, 1047, 1319] : [SCALE[Math.min(Math.round((n + 1) / due.length * 7), 6)]], .09); // the note climbs as the list gets shorter
  await patch('days', d, { done: { [k]: was ? null : c.stars || 1 }, paid: { [k]: was || !c.pay ? null : c.pay } });
  if (was) return;
  if (all) { const run = streak(pid) + (isDone(cid, pid, d) ? 0 : 1); cheer(p.name, run > 1 ? `Done for the day, ${run} days in a row` : 'Done for the day', p.color, photo(p.photo)); }
  if (team && before < team.n && before + 1 >= team.n) cheer(team.title, `You earned it together, ${team.n} chores`, '#5f7359');
  if (race && rest === 1) endRace(race, true);
}

// ---------- making chores fun: sound, a finish worth finishing for, a race and a family goal ----------
const SCALE = [392, 440, 523, 587, 659, 784, 880];
const doneOn = d => Object.values(D('days')[d]?.done || {}).filter(v => v != null).length;
const teamCount = () => { const t = cfg().team; return Math.max(0, Object.keys(D('days')).filter(d => d >= t.from).reduce((n, d) => n + doneOn(d), 0) - t.base); };
const clock = s => `${Math.floor(s / 60)}:${pad(s % 60)}`;
const cheers = [];
function cheer(big, small, color, pic) {
  cheers.push([big, small, color, pic]);
  if ($('#win').hidden) nextCheer();
}
function nextCheer() {
  const w = $('#win'), c = cheers.shift();
  clearTimeout(nextCheer.t);
  if (!c) { w.hidden = true; return; }
  const [big, small, color, pic] = c;
  w.style.setProperty('--c', color);
  w.innerHTML = `<i></i><i></i><i></i>${pic ? `<img src="${esc(pic)}" alt="">` : `<span class="seal">${icon.check}</span>`}<h1>${esc(big)}</h1><p>${esc(small)}</p>`;
  w.hidden = false;
  play([523, 659, 784, 1047, 1319], .11);
  nextCheer.t = setTimeout(nextCheer, 6500);
}
function endRace(r, early) {
  if (raced.has(r.id)) return;
  raced.add(r.id);
  write({ op: 'delete', col: 'timers', id: r.id });
  const n = doneOn(today()) - r.base + (early && doneOn(today()) - r.base < r.need ? 1 : 0), best = cfg().raceBest || 0, left = Math.round(r.end - Date.now() / 1000);
  if (n > best) patch('settings', 'main', { raceBest: n });
  if (kiosk || r.by === me) cheer(early ? 'All done' : "Time's up", early ? `Everything finished with ${clock(Math.max(0, left))} to spare` : `${n} chore${n === 1 ? '' : 's'} finished${n > best && n > 0 ? ', a new record' : best ? `, the record is ${best}` : ''}`, '#5f7359');
}
const raced = new Set(), me = Math.random().toString(36).slice(2);
// Flick through what she has left, slower and slower, then land on one.
function pick(pid) {
  const left = dueFor(pid, today()).filter(c => !isDone(c.id, pid, today())), p = D('people')[pid];
  if (!left.length || pick.busy) return;
  pick.busy = true;
  const land = Math.floor(Math.random() * left.length), steps = left.length === 1 ? 0 : left.length * 2 + land;
  const mark = c => { $$('.chore.lit').forEach(e => e.classList.remove('lit')); const e = $$('.chore').find(x => x.dataset.p === pid && x.dataset.id === c.id); e?.classList.add('lit'); };
  const step = i => {
    mark(left[i % left.length]);
    if (i < steps) { play([330], 0, .06); setTimeout(() => step(i + 1), 70 + 260 * (i / steps) ** 3); return; }
    play([659, 880], .12);
    setTimeout(() => { pick.busy = false; $$('.chore.lit').forEach(e => e.classList.remove('lit')); }, 5000);
  };
  step(0);
}
function raceForm() {
  open('Race the clock', `<p style="margin-bottom:18px">Everyone grabs a chore. See how many you can finish before time runs out.${cfg().raceBest ? ` The record is ${cfg().raceBest}.` : ''}</p><div class="row">${[3, 5, 10, 15].map(m => `<button class="btn go big" data-act="race" data-m="${m}">${m} minutes</button>`).join('')}</div>`);
}
function teamForm() {
  const t = cfg().team, each = people().reduce((n, p) => n + dueFor(p.id, today()).length, 0);
  open('Family goal', `<form class="stack" data-form="team"><p>Everyone's chores count toward one thing you all get.</p><label>What you're working for<input id="t-title" required autocomplete="off" value="${esc(t?.title)}" placeholder="Movie night"></label><label>How many chores<input id="t-n" type="number" min="1" max="9999" required inputmode="numeric" value="${t?.n || Math.max(20, each * 5)}"></label>${each ? `<p class="soft">Your family has ${each} chores today.</p>` : ''}<div class="row"><button class="btn go">${t ? 'Save and start over' : 'Start'}</button>${t ? '<button type="button" class="btn end" data-act="delteam">Remove</button>' : ''}</div></form>`);
}

// ---------- drawing the page ----------
const dots = who => who?.length ? `<span class="dots">${who.filter(w => D('people')[w]).map(w => `<i class="dot" style="--c:${D('people')[w].color}" title="${esc(D('people')[w].name)}"></i>`).join('')}</span>` : '';
const evColor = e => e.holiday ? '#8b8d83' : D('people')[e.who?.[0]]?.color || '#66685f';
const evRow = e => `<button class="ev" ${e.id ? `data-act="event" data-id="${esc(e.id)}" data-on="${esc(e.on)}"` : 'disabled'}><time>${e.start ? clockTime(e.start) : 'All day'}</time><span><b>${esc(e.title)}${dots(e.who)}</b>${e.place || e.calendar || (e.kind && KINDS[e.kind] !== e.title) ? `<span class="soft">${esc([KINDS[e.kind] !== e.title && KINDS[e.kind], e.place, e.calendar].filter(Boolean).join(', '))}</span>` : ''}</span></button>`;
const KINDS = { school: 'School', sports: 'Sports', church: 'Church', work: 'Work' };

// The photograph behind everything follows the clock, the season and the weather. Each has a small blurred twin that the glass panels show.
function scene(n) {
  const h = n.getHours(), m = n.getMonth(), wet = wx && wx.code >= 51, snowy = m === 11 || m < 3;
  const pic = h < 5 || h >= 21 ? 'night' : h < 8 ? 'dawn' : h >= (snowy ? 16 : 18) ? 'dusk' : wet && !snowy ? 'storm' : snowy ? 'winter' : m < 6 ? 'spring' : m < 9 ? 'summer' : 'fall';
  const root = document.documentElement; if (root.dataset.pic === pic) return;
  root.dataset.pic = pic; root.style.setProperty('--img', `url(img/${pic}.jpg)`); root.style.setProperty('--blur', `url(img/${pic}-blur.jpg)`);
}
function sky() {
  const n = new Date(), put = (q, html) => $$(q).forEach(e => { if (e.shown !== html) e.innerHTML = e.shown = html; });
  document.documentElement.classList.toggle('light', look() === 'blue'); document.documentElement.classList.toggle('titan', !['lake', 'blue'].includes(look())); document.documentElement.classList.toggle('glass', GLASS.includes(look())); for (const g of GLASS) document.documentElement.classList.toggle(g, look() === g);
  $('#sky').innerHTML ||= '<div class="front"><span class="clock"></span><span class="date"></span><span class="sun"></span></div>';
  scene(n);
  put('.clock', clockText(n));
  put('.date', n.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }));
  $$('.soon').forEach(e => { e.textContent = until(e.dataset.at); });
  if (tab === 'today' && $('.sheet') && nextShown && nextShown !== nextKey()) draw();
  put('.sun', wx ? `<b>${wx.now}°</b> ${esc(wx.say)}` : '');
}
const clockText = n => !ampm() ? `${pad(n.getHours())}:${pad(n.getMinutes())}` : `${n.getHours() % 12 || 12}:${pad(n.getMinutes())}<small>${n.getHours() < 12 ? 'AM' : 'PM'}</small>`;

function draw() {
  if (!S) return;
  const busy = document.activeElement?.closest?.('#main') && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (busy && draw.tab === tab && document.activeElement.value) { draw.later = true; return; }
  const id = busy && draw.tab === tab && document.activeElement.id, scroll = $$('#main .scrollx').map(e => e.scrollLeft);
  draw.tab = tab;
  if (tab === 'kid' && !D('people')[kidAt]) tab = 'today';
  document.body.className = 'on-' + tab + (onWall() ? ' wall' : '');
  if (draw.was !== tab + kidAt) { draw.was = tab + kidAt; const m = $('#main'); m.classList.remove('in'); void m.offsetWidth; m.classList.add('in'); }
  $('#main').innerHTML = views[tab]();
  sky();
  $$('#main .scrollx').forEach((e, i) => e.scrollLeft = scroll[i] || 0);
  if (id) $('#' + id)?.focus({ preventScroll: true });
  $('#nav').innerHTML = TABS.map(([t, n]) => `<button data-act="tab" data-tab="${t}" ${t === tab ? 'aria-current="page"' : ''}>${icon[t]}<span>${n}</span></button>`).join('');
  fit();
}
// On the wall nothing should need scrolling. Today hides the last rows of a full card and says how many; other pages shrink a little.
const onWall = () => kiosk && innerWidth > 1100;
function fit() {
  const m = $('#main'), over = () => document.documentElement.scrollHeight > innerHeight + 1;
  m.style.zoom = ''; m.style.setProperty('--z', 1);
  if (!onWall() || !$('#kb').hidden) return;
  const word = tab === 'today' && $('.home .word', m), verse = word && $('blockquote', word);
  if (word) { verse.style.fontSize = ''; for (let px = parseFloat(getComputedStyle(verse).fontSize); word.scrollHeight > word.clientHeight + 1 && px > 16; px--) verse.style.fontSize = px + 'px'; }
  if (tab === 'today') for (const card of $$('.cols>.card,.hv-schedule .hv-scroll', m)) {
    const rows = $$('.ev,.item,.hv-event,.hv-task', card), more = $('.more', card), full = () => card.scrollHeight > card.clientHeight + 1;
    let gone = +more?.dataset.n || 0;
    while (full() && rows.length > 1) { rows.pop().hidden = true; if (more) { more.hidden = false; more.textContent = `${++gone} more`; } }
  }
  for (const z of [1, .95, .9, .85, .8, .75]) { m.style.zoom = z; m.style.setProperty('--z', z); if (!over()) return; }
  m.style.zoom = ''; m.style.setProperty('--z', 1); // a very long list or the recipe book: leave it readable and let it scroll
}
addEventListener('resize', () => draw());
document.fonts?.ready.then(() => S && fit());
function go(t, keep) { tab = t; draw(); if (!keep) scrollTo({ top: 0 }); if (location.hash.slice(1) !== t) history.replaceState(null, '', '#' + t); }

const askBar = () => `<form data-form="ask" class="row tight ask-bar">
<input id="ask" autocomplete="off" aria-label="Ask ${esc(name())}" placeholder="Ask ${esc(name())}: what's for dinner? Add milk to the list">
<button class="btn icon" aria-label="Send">${icon.send}</button></form>`;
const creed = () => cfg().creed ?? 'As for me and my house, we will serve the LORD.';
const praying = () => list('items').filter(i => i.list === 'prayer' && !i.done).sort((a, b) => a.at - b.at);
const name = () => cfg().assistant || 'Maverick';

// Her picture inside a ring that closes as the chores get done.
const ring = (p, n) => `<span class="ring" style="--c:${p.color}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/>${n ? `<circle class="arc" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="${n} 200"/>` : ''}</svg>${face(p)}</span>`;
function kidCard(p) {
  const t = today(), due = dueFor(p.id, t).length, left = dueToday(p.id), hw = homework(p.id).filter(i => !i.done && i.due && i.due <= plus(t, 1)).length;
  const n = new Date(), now = `${pad(n.getHours())}:${pad(n.getMinutes())}`, next = between(t, t).find(e => e.who?.includes(p.id) && (!e.start || (e.end || e.start) >= now));
  const line = left ? `${left} to do` : due ? 'All done' : hw ? '' : 'Free day';
  return `<button class="person" style="--c:${p.color}" data-act="kid" data-id="${esc(p.id)}">${ring(p, due ? (due - left) / due * 100 : 0)}<span class="who"><b>${esc(p.name)}</b>${line ? `<span>${line}</span>` : ''}${hw ? `<span>${hw} homework</span>` : ''}${next ? `<span class="soft">${next.start ? clockTime(next.start) + ' ' : ''}${esc(next.title)}</span>` : ''}</span></button>`;
}
const notes = () => list('notes').filter(n => Date.now() - n.at < 3 * 864e5).sort((a, b) => b.at - a.at);
const noteCard = n => { const p = D('people')[n.from]; return `<button class="note" style="--c:${p?.color || '#66685f'}" data-act="note" data-id="${esc(n.id)}"><span>${esc(n.text)}</span><small>${esc(p?.name || 'Someone')}</small></button>`; };
const words = v => hide ? v.text.split(' ').map((w, i) => (i * 7 + 3) % 5 < hide ? `<span class="gap" data-act="peek">${esc(w)}</span>` : esc(w)).join(' ') : esc(v.text);
const scripture = more => { const v = S.verse; return `<section class="w word"><small>Today's Scripture</small><blockquote class="${v.text.length > 110 ? 'long' : ''}">${words(v)}</blockquote><p>${esc(v.ref)}</p><div class="row tight"><button class="btn" data-act="hide">${hide >= 4 ? 'Show it all' : hide ? 'Hide more' : 'Memorize'}</button>${more}</div></section>`; };
const wxIcon = (c, h = 12) => window.wxArt && look() === 'matte' ? wxArt(c, h).replace('<svg', '<svg class="i"') : icon[c < 2 ? 'sun' : c < 51 ? 'weather' : c >= 95 ? 'storm' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : 'rain'];
const inReach = () => { const { lat, lon } = cfg(); return lat >= 24 && lat <= 50 && lon >= -126 && lon <= -66; }; // the lower 48
// Four maps. Pictures are listed last first; radar is the past hour, future the next twelve, snow and rain one picture each.
const SHEETS = { radar: 'Radar', future: 'Future', snow: 'Snow', rain: 'Rain' };
const shots = kind => {
  if (kind === 'snow' || kind === 'rain') return totals[kind] ? [totals[kind]] : [];
  const now = Date.now() / 1000, step = kind === 'future' ? 3600 : 300, t = kind === 'future' ? Math.floor(now / 3600) * 3600 + 12 * 3600 : Math.floor((now - 240) / 300) * 300;
  return Array.from({ length: 12 }, (_, i) => t - i * step);
};
// The Weather Service's own colors for inches of snow and rain, so a map can be read back into a number.
const INCHES = {
  snow: [[0.1, '#b1fef5'], [1, '#76c3ce'], [2, '#2e7b9e'], [3, '#00487c'], [4, '#322d91'], [5, '#8252a4'], [6, '#b886b4'], [8, '#c3a8b9'], [10, '#d2b4c6'], [12, '#dc7dbf'], [18, '#f30faf'], [24, '#c50c69'], [36, '#a40d00'], [48, '#ff890b']],
  rain: [[.01, '#7fff00'], [.1, '#00ff00'], [.25, '#088b00'], [.5, '#104e8b'], [.75, '#1e90ff'], [1, '#00b2ee'], [1.25, '#00eeee'], [1.5, '#8968cd'], [1.75, '#912cee'], [2, '#8b008b'], [2.5, '#8b0000'], [3, '#ff0000'], [4, '#ee4000'], [5, '#ff7f00'], [7, '#ce8500'], [10, '#ffd700'], [15, '#ffff00'], [20, '#ffc0b7']] };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function inches(kind, [r, g, b, a]) {
  if (a < 128) return 0;
  if (kind === 'rain') { const off = ([, c]) => rgb(c).reduce((t, v, x) => t + (v - [r, g, b][x]) ** 2, 0); return INCHES.rain.reduce((x, y) => off(y) < off(x) ? y : x)[0]; } // solid bands, each named by where it starts
  let best = [1e9, 0]; const marks = INCHES[kind];
  marks.slice(1).forEach(([n, c], i) => { const [m, from] = marks[i], p = rgb(from), q = rgb(c); for (let k = 0; k <= 10; k++) { const off = [r, g, b].reduce((t, v, x) => t + (v - p[x] - (q[x] - p[x]) * k / 10) ** 2, 0); if (off < best[0]) best = [off, m + (n - m) * k / 10]; } });
  return best[1];
}
const howMuch = (kind, n) => kind === 'snow' ? !n ? 'No snow expected' : n < .75 ? 'Less than an inch' : `About ${Math.round(n)} inch${Math.round(n) === 1 ? '' : 'es'}`
  : !n ? 'No rain expected' : n < .1 ? 'A sprinkle' : `${part(n)} to ${part(INCHES.rain[INCHES.rain.findIndex(([m]) => m === n) + 1]?.[0] ?? 30)} inch${n >= 1 ? 'es' : ''}`;
const part = n => n === .1 ? 'A tenth' : (Math.floor(n) || '') + ({ .25: '¼', .5: '½', .75: '¾' }[n % 1] || '');
const partOfDay = t => { const d = new Date(t * 1000), h = d.getHours(); return fmt(ymd(d), { weekday: 'long' }) + (h < 5 ? ' night' : h < 12 ? ' morning' : h < 17 ? ' afternoon' : ' evening'); };
const strip = (kind, marks) => { const list = INCHES[kind].filter(([n]) => marks.includes(n)); return `<span class="key"><span class="bar" style="background:linear-gradient(90deg,${list.map(([, c]) => c)})"></span><span class="nums">${marks.map((n, i) => `<i>${n < 1 && kind === 'snow' ? 'Dusting' : n < .1 ? 'Light' : String(n).replace(/^0/, '')}${i === marks.length - 1 ? '+ in' : ''}</i>`).join('')}</span></span>`; };
const KEY = { radar: '<span class="key"><span class="bar" style="background:linear-gradient(90deg,#4d6f9d,#2fa14f,#e9d53a,#e8892b,#d8322c)"></span><span class="nums"><i>Light</i><i>Heavy</i></span></span>',
  future: '<span class="key dots"><i style="--c:#40aa5d">Rain</i><i style="--c:#3399bb">Snow</i><i style="--c:#fb694a">Freezing rain</i><i style="--c:#9e9ac8">Sleet</i></span>',
  snow: strip('snow', [.1, 1, 2, 4, 6, 12, 18]), rain: strip('rain', [.01, .1, .5, 1, 2, 3, 5]) };
const layers = (z, small, kind) => { const [base, names = ''] = mapSvg(cfg().lat, cfg().lon, +z, small, cfg().town).split('|'), list = shots(kind), first = kind === 'future' ? list.length - 1 : 0; return base + list.map((t, i) => `<img class="shot ${i === first ? 'on' : ''}" data-t="${t}" src="${kind}/${z}/${t}" alt="">`).join('') + names + `<i class="home"></i><b class="here">${esc((cfg().town || '').split(',')[0])}<small></small></b><span class="when"><b></b>${small ? '' : KEY[kind]}</span>`; };
const radar = (z, small, kind = 'radar') => `<${small ? 'button data-act="tab" data-tab="weather"' : 'div'} class="radar ${kind}" data-z="${z}" data-k="${kind}" data-t="${shots(kind)[0]}" aria-label="${SHEETS[kind]} map">${layers(z, small, kind)}</${small ? 'button' : 'div'}>`;
let tock = 0;
function playRadar() {
  if (document.hidden || !$('#frame').hidden) return;
  tock++;
  for (const r of $$('.radar')) {
    const kind = r.dataset.k, list = shots(kind), slow = kind === 'future' ? 2 : 1;
    if (r.dataset.t !== String(list[0])) { r.dataset.t = list[0]; r.innerHTML = layers(r.dataset.z, r.matches('button'), kind); }
    const s = $$('.shot', r), step = Math.max(0, s.length - 1 - Math.floor(tock / slow) % 18), now = s[step], when = $('.when b', r); // every picture, then hold on the last
    if (!now) { when.textContent = totals[kind] === 0 ? "This map isn't answering" : 'Getting the map'; continue; }
    if (now.dataset.bad) { if (s.every(x => x.dataset.bad)) when.textContent = "This map isn't answering"; continue; }
    if (!now.complete || !now.naturalWidth) continue;
    s.forEach(x => x.classList.toggle('on', x === now));
    const d = new Date(now.dataset.t * 1000), at = clockTime(`${d.getHours()}:${pad(d.getMinutes())}`);
    if (kind === 'radar') when.textContent = step ? at : 'Now';
    else if (kind === 'future') when.textContent = `${ymd(d) === today() ? 'Today' : 'Tomorrow'}, ${at}`;
    else if (!now.dataset.read) {
      now.dataset.read = 1; when.textContent = `${kind === 'snow' ? 'Snow expected' : 'Rain and melted snow'} through ${partOfDay(+now.dataset.t)}`;
      const c = document.createElement('canvas'); c.width = 800; c.height = 500; const x = c.getContext('2d'); x.drawImage(now, 0, 0);
      $('.here small', r).textContent = howMuch(kind, inches(kind, x.getImageData(400, 250, 1, 1).data));
    }
  }
}
const getTotals = () => get('/api/totals').then(t => { totals = t; }).catch(() => { });
const alarm = () => { const on = alerts.filter(a => a.until > Date.now() / 1000), a = on[0]; if (!a) return ''; const d = new Date(a.until * 1000), at = clockTime(`${d.getHours()}:${pad(d.getMinutes())}`), later = a.from > Date.now() / 1000 + 3600; return `<button class="alarm ${/Warning/.test(a.event) ? 'bad' : ''}" data-act="alerts">${icon.storm}<b>${esc(a.event)}</b><span>${later ? `Starts ${ymd(new Date(a.from * 1000)) === today() ? 'today at ' + clockTime(`${new Date(a.from * 1000).getHours()}:${pad(new Date(a.from * 1000).getMinutes())}`) : partOfDay(a.from)}` : `Until ${ymd(d) === today() ? '' : fmt(ymd(d), { weekday: 'long' }) + ' '}${at}`}</span><span class="end">${on.length > 1 ? `${on.length - 1} more` : 'Details'}</span></button>`; };
const alertsOpen = () => open('Weather alerts', alerts.map(a => `<section class="bulletin"><h3>${esc(a.event)}</h3>${a.text.map(p => `<p>${esc(p)}</p>`).join('')}${a.do.length ? `<p class="later">What to do</p>${a.do.map(p => `<p>${esc(p)}</p>`).join('')}` : ''}</section>`).join('') + '<p class="soft">From the National Weather Service.</p>');
document.addEventListener('error', e => { if (e.target.matches?.('.radar img')) { e.target.style.visibility = 'hidden'; e.target.dataset.bad = 1; const i = e.target; setTimeout(() => { if (i.isConnected) { delete i.dataset.bad; i.style.visibility = ''; i.src = i.src.split('?')[0] + '?' + Date.now(); } }, 30000); } }, true);
const mealOf = (d, s) => D('meals')[d]?.[s];
const recipe = id => D('recipes')[id] || S.book.find(r => r.id === id);

// ---------- food, with pictures ----------
const FOODS = { all: 'All', pasta: 'Pasta', chicken: 'Chicken', burgers: 'Burgers', takeout: 'Takeout', bowls: 'Bowls', comfort: 'Comfort', breakfast: 'Breakfast', bread: 'Bread', dessert: 'Dessert', sauce: 'Sauces' };
const SITES = { 'www.recipetineats.com': 'RecipeTin Eats', 'www.kingarthurbaking.com': 'King Arthur Baking', 'www.themealdb.com': 'TheMealDB' };
const site = r => { try { const h = new URL(r.source).hostname; return SITES[h] || h.replace(/^www\./, ''); } catch { return ''; } };
const foodPic = r => r?.pic || (r?.id && S.book.find(x => x.covers === r.id)?.pic) || '';
const tops = () => S.book.filter(r => (r.stars || r.ours) && r.pic);
const isDinner = r => r.dinner !== false && !r.tags?.some(t => ['dessert', 'breakfast', 'bread', 'sauce'].includes(t));
const dinners = () => { const t = tops().filter(isDinner); return t.length > 9 ? t : S.book.filter(isDinner); };
const soonEnough = () => dinners().filter(r => (r.minutes || 0) <= 90); // no 16 hour pizza at five o'clock
const mixed = a => a.map(r => [[...r.id].reduce((n, c) => (n * 31 + c.charCodeAt()) % 9973, 7), r]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const idea = d => { const a = mixed(soonEnough()); return a[Math.round(day(d) / 864e5) % a.length]; }; // something new to try on a night with nothing planned
const macros = r => r.macros?.cal ? r.macros : S.book.find(b => r.source && b.source === r.source)?.macros || {};
const cals = r => { const m = macros(r); return m.cal ? `${m.cal} cal${m.protein != null ? `, ${m.protein}g protein` : ''}` : ''; };
const stars = r => r.stars ? `<span class="stars">${icon.star}${r.stars.toFixed(2)}</span>` : '';
const img = src => src ? `<img src="${esc(src)}" alt="" loading="lazy">` : '';
const food = (r, act, more = '', note = '') => `<button class="food" data-act="${act}" ${more}>${img(foodPic(r))}${stars(r)}<span class="fname"><b>${esc(r.title)}</b>${note || r.minutes ? `<small>${note || mins(r.minutes)}</small>` : ''}${cals(r) ? `<small>${cals(r)}</small>` : ''}</span></button>`;
// One night: the top half opens the day, the picture opens dinner.
function night(d, small) {
  const m = mealOf(d, 'dinner'), r = m ? recipe(m.recipe) : idea(d), e = small ? between(d, d) : [], w = wx?.days.find(x => x.date === d);
  if (small) return `<div class="dayt"><button class="nday" data-act="day" data-date="${d}"><b>${fmt(d, { weekday: 'long' })}</b><time>${fmt(d, { month: 'short', day: 'numeric' })}${w ? `, ${w.high}°` : ''}</time>${e.slice(0, 2).map((x, i) => `<span class="nev"><i class="dot" style="--c:${evColor(x)}"></i><span>${esc(x.title)}${x.start ? ` <span class="soft">${clockTime(x.start)}</span>` : ''}</span>${i && e.length > 2 ? `<small>+${e.length - 2}</small>` : ''}</span>`).join('') || '<span class="nev soft">Nothing planned</span>'}</button>
<button class="dish1" data-act="meal" data-date="${d}" data-slot="dinner" ${m ? '' : `data-idea="${esc(r?.id)}"`}>${img(foodPic(r && { id: m?.recipe, ...r })) || `<i>${icon.meals}</i>`}<b>${m || !r ? '' : '<span class="soft">Idea:</span> '}${esc(m ? m.title : r?.title || 'Pick dinner')}</b></button></div>`;
  return `<div class="night ${m ? '' : 'maybe'} ${d === today() ? 'now' : ''}">${img(foodPic(r && { id: m?.recipe, ...r }))}<button class="nday" data-act="day" data-date="${d}"><b>${fmt(d, { weekday: 'long' })}</b><time>${fmt(d, { month: 'short', day: 'numeric' })}${w ? `, ${w.high}°` : ''}</time></button>
<button class="ndin" data-act="meal" data-date="${d}" data-slot="dinner" ${m ? '' : `data-idea="${esc(r?.id)}"`}><small>${m ? (d === today() ? 'Tonight' : 'Dinner') : 'How about'}</small><b>${esc(m ? m.title : r?.title || 'Pick dinner')}</b></button></div>`;
}
// Tonight gets the big picture.
function tonight() {
  const t = today(), m = mealOf(t, 'dinner'), r = m ? recipe(m.recipe) : idea(t), pic = foodPic(r && { id: m?.recipe, ...r });
  return `<section class="card tonight"><button data-act="meal" data-date="${t}" data-slot="dinner" ${m ? '' : `data-idea="${esc(r?.id)}"`}>${img(pic) || `<i>${icon.meals}</i>`}<small>${m ? "Tonight's dinner" : 'Dinner idea for tonight'}</small><b>${esc(m ? m.title : r?.title || 'Pick dinner')}</b>${r && cals(r) ? `<small>${cals(r)} per serving</small>` : ''}</button><div class="row tight"><button class="btn" data-act="spin">${icon.dice}Spin</button><button class="btn" data-act="vote">${icon.vote}Vote</button></div></section>`;
}
// Today's events, with what's next on top and what's over at the bottom.
const clockNow = () => { const n = new Date(); return `${pad(n.getHours())}:${pad(n.getMinutes())}`; };
const isOver = e => !!e.start && (e.end && e.end > e.start ? e.end : plusHour(e.start)) <= clockNow();
const plusHour = t => { const h = +t.slice(0, 2) + 1; return h > 23 ? '24:00' : pad(h) + t.slice(2); };
const upNext = () => between(today(), today()).filter(e => e.start > clockNow()).sort((a, b) => a.start < b.start ? -1 : 1)[0];
const until = t => { const n = new Date(), m = +t.slice(0, 2) * 60 + +t.slice(3) - n.getHours() * 60 - n.getMinutes(); return m < 1 ? 'now' : m < 60 ? `in ${m} min` : `in ${Math.floor(m / 60)} hr${m % 60 && m < 240 ? ` ${m % 60} min` : ''}`; };
const nextKey = () => tab === 'today' && S ? today() + (upNext()?.start || '') + between(today(), today()).filter(isOver).length : '';
let nextShown = '';
// Every dish flies past, slower and slower, and one stops in the middle.
function spin(on = today()) {
  const all = soonEnough().sort(() => Math.random() - .5), n = 26, row = Array.from({ length: n + 4 }, (_, i) => all[i % all.length]), win = row[n], W = 316;
  open("What's for dinner?", `<div class="reel"><div class="strip">${row.map(r => `<div class="food">${img(foodPic(r))}${stars(r)}<span class="fname"><b>${esc(r.title)}</b></span></div>`).join('')}</div></div><div class="row spun" style="justify-content:center;margin-top:22px"><button class="btn big go" data-act="tonight" data-id="${esc(win.id)}" data-date="${on}">Have it ${nightName(on)}</button><button class="btn big" data-act="recipe" data-id="${esc(win.id)}" data-date="${on}">See the recipe</button><button class="btn big" data-act="spin" data-date="${on}">Spin again</button></div>`, true);
  dlg.classList.add('stage');
  const reel = $('.reel', dlg), strip = $('.strip', dlg), end = n * W - (reel.clientWidth - 300) / 2; let last = 0, t0;
  $$('.food img', strip).forEach(i => { i.loading = 'eager'; });
  const go = t => {
    if (!strip.isConnected) return;
    const k = Math.min(1, (t - (t0 ??= t)) / 4600), x = end * (1 - (1 - k) ** 4), at = Math.floor(x / W);
    strip.style.transform = `translateX(${-x}px)`;
    if (at !== last) { last = at; play([420], 0, .05); }
    if (k < 1) return requestAnimationFrame(go);
    strip.children[n].classList.add('win'); reel.classList.add('done'); dlg.classList.add('landed'); play([523, 784, 1047], .12);
  };
  setTimeout(() => requestAnimationFrame(go), 350);
}
const nightName = d => d === today() ? 'tonight' : fmt(d, { weekday: 'long' });
// Three dishes, one tap each, and the most votes wins.
let poll = null;
function vote(on = today()) {
  if (!people().length) return toast('Add your family in Settings first.');
  poll = { on, c: soonEnough().sort(() => Math.random() - .5).slice(0, 3), got: [] }; voteView();
}
function voteView() {
  const left = people().slice(poll.got.length), now = left[0];
  open(`${now.name}, what do you want?`, `<div class="ballot">${poll.c.map((r, i) => `<button class="food" data-act="cast" data-i="${i}">${img(foodPic(r))}${stars(r)}<span class="fname"><span class="votes">${poll.got.map((g, k) => g === i ? face(people()[k]) : '').join('')}</span><b>${esc(r.title)}</b>${r.minutes ? `<small>${mins(r.minutes)}</small>` : ''}</span></button>`).join('')}</div><div class="row" style="margin-top:20px">${left.map((p, i) => `<span class="${i ? 'later' : 'turn'}">${face(p)}</span>`).join('')}<span class="end row"><button class="btn" data-act="cast" data-i="-1">Skip ${esc(now.name)}</button><button class="btn" data-act="vote" data-date="${poll.on}">Three new ones</button></span></div>`, true);
  dlg.classList.add('stage');
}
function cast(i) {
  poll.got.push(i);
  if (poll.got.length < people().length) { play([660], 0, .08); return voteView(); }
  const n = poll.c.map((_, k) => poll.got.filter(g => g === k).length), top = Math.max(...n), tied = poll.c.filter((_, k) => n[k] === top), r = tied[Math.floor(Math.random() * tied.length)];
  recipeView(r.id, r, poll.on);
  cheer(r.title, !top ? 'Nobody voted, so this one wins' : tied.length > 1 ? 'Won the tie breaker' : `Won with ${top} vote${top === 1 ? '' : 's'}`, '#d9573a', foodPic(r));
}

const views = {
  today() {
    const t = today(), ev = between(t, t), week = Array.from({ length: 6 }, (_, i) => plus(t, i + 1)), ph = hero();
    const counts = between(plus(t, 1), plus(t, 120)).filter(e => e.countdown || ['Christmas Day', 'Easter Sunday', 'Thanksgiving', "Valentine's Day"].includes(e.title)).filter((e, i, a) => a.findIndex(x => x.title === e.title) === i).slice(0, 3), todo = list('items').filter(i => i.list === 'todo' && !i.done).sort((a, b) => a.at - b.at);
    const kids = people().filter(isKid), p = praying();
    const add = (act, label, more = '') => `<button class="btn icon end" data-act="${act}" ${more} aria-label="${label}">${icon.plus}</button>`;
    const next = upNext(), over = ev.filter(isOver), open = ev.filter(e => !isOver(e)).sort((a, b) => (b === next) - (a === next)); nextShown = nextKey();
    const row = (e, cls) => evRow(e).replace('class="ev"', `class="ev ${cls}" style="--c:${evColor(e)}"`).replace('</time>', e === next ? `<em class="soon" data-at="${e.start}">${until(e.start)}</em></time>` : '</time>');
    const fam = (cfg().family || '').trim();
    return `<div class="home"><section class="hero ${fam ? 'named' : ''} ${ph ? 'pic' : ''}" ${ph ? `style="background-image:url('${esc(ph)}')"` : ''} data-family="${esc(fam && !/\s/.test(fam) ? `The ${fam} family` : fam)}"><div class="clock"></div><div class="date"></div>${notes().slice(0, 1).map(noteCard).join('')}</section>
${scripture('<button class="btn" data-act="tab" data-tab="faith">Devotional</button>')}
<section class="w sky">${inReach() ? radar(0, true) : ''}${alarm()}<button class="nowx" data-act="tab" data-tab="weather">${wx ? `<b>${wx.now}°</b><span>${esc(wx.say[0].toUpperCase() + wx.say.slice(1))}<br><span class="soft">High ${wx.days[0].high}°, low ${wx.days[0].low}°</span></span>` : `${icon.weather}<span>${cfg().town ? 'Getting the weather' : 'Set your town'}</span>`}</button></section></div>
${kids.length ? `<div class="people" style="--n:${kids.length > 6 ? Math.ceil(kids.length / 2) : kids.length}">${kids.map(kidCard).join('')}</div>` : ''}
<div class="cols sheet" style="--min:290px">${tonight()}
<section class="card agenda"><div class="row"><h2>Today</h2>${add('newevent', 'Add event', `data-date="${t}"`)}</div>${open.map(e => row(e, e === next ? 'next' : '')).join('') || `<p class="soft">${ev.length ? "That's everything for today." : 'Nothing on the calendar.'}</p>`}${todo.slice(0, 3).map(i => `<div class="item"><button class="t" data-act="check" data-id="${esc(i.id)}" aria-pressed="false"><span class="box">${icon.check}</span>${esc(i.text)}</button></div>`).join('')}${over.map(e => row(e, 'past')).join('')}<button class="more soft" data-act="day" data-date="${t}" hidden></button></section>
<section class="nights" aria-label="The next six days">${week.map(d => night(d, true)).join('')}</section></div>
<div class="line">${counts.map(e => { const n = Math.round((day(e.date) - day(t)) / 864e5); return `<span class="count"><b>${n}</b><span>day${n === 1 ? '' : 's'} to<br>${esc(e.title)}</span></span>`; }).join('')}<button data-act="tab" data-tab="faith">${p.length ? `Praying for <b>${esc(p.slice(0, 3).map(i => i.text).join(', '))}</b>` : 'Add a prayer request'}</button><span class="end row tight"><button class="btn" data-act="tab" data-tab="lists">${todo.length ? `${todo.length} to do` : 'Lists'}</button>${onWall() ? '<button class="btn" data-act="askopen">Ask</button>' : ''}<button class="btn" data-act="newnote">Leave a note</button></span></div>` + (onWall() ? '' : askBar());
  },

  faith() {
    const v = S.verse, p = list('items').filter(i => i.list === 'prayer').sort((a, b) => !!a.done - !!b.done || a.at - b.at), n = nights();
    return `<div class="head"><h1>Faith</h1><button class="btn go" data-act="gather">Start family devotions</button></div><div class="cols" style="--min:380px">${scripture('')}
<section class="card devo"><h2>Today's devotional</h2><p>${esc(v.devo || v.kids)}</p><p class="later">Talk about it</p><p>${esc(v.ask || TALK[Math.round(day(today()) / 864e5) % TALK.length])}</p><p class="later">Pray</p><p>${esc(S.prayers.morning)}</p>
<div class="row" style="margin-top:18px">${n ? `<span class="soft">We've gathered ${n} time${n === 1 ? '' : 's'}</span>` : ''}</div></section>
<section class="card"><h2>Prayer requests</h2><form class="adder" data-form="item" data-list="prayer"><input id="add-prayer" autocomplete="off" aria-label="Add a prayer request" placeholder="Who can we pray for?"><button class="btn go icon" aria-label="Add">${icon.plus}</button></form>${p.map(i => `<div class="item ${i.done ? 'done' : ''}"><button class="t" data-act="check" data-id="${esc(i.id)}" aria-pressed="${!!i.done}"><span class="box">${icon.check}</span><span>${esc(i.text)}${i.done ? '<br><span class="soft">Answered</span>' : ''}</span></button><button class="btn icon bare" data-act="delitem" data-id="${esc(i.id)}" aria-label="Remove ${esc(i.text)}">${icon.x}</button></div>`).join('') || '<p class="soft">Nothing here yet.</p>'}</section></div>`;
  },

  weather() {
    if (!cfg().town) return `<div class="head"><h1>Weather</h1></div><section class="card"><form class="adder" data-form="town"><input id="wx-town" required autocomplete="off" aria-label="Town, State" placeholder="Your town or ZIP code"><button class="btn go">Show my weather</button></form></section>`;
    const head = `<div class="head"><h1>${esc(cfg().town)}</h1><button class="btn go" data-act="townform">Change town</button></div>` + alarm();
    const map = inReach() ? `<section>${radar(zoom, false, sheet)}<div class="sheets">${Object.entries(SHEETS).map(([k, n]) => `<button class="chip" aria-pressed="${sheet === k}" data-act="sheet" data-k="${k}">${n}</button>`).join('')}</div><div class="zooms"><button class="chip" aria-pressed="${!zoom}" data-act="zoom" data-n="0">Near</button><button class="chip" aria-pressed="${!!zoom}" data-act="zoom" data-n="1">Far</button></div></section>` : '';
    if (!wx) return head + `<div class="wxp ${map ? '' : 'alone'}">${map}<section class="card"><p class="soft">The forecast isn't answering. It will show up here when it does.</p></section></div>`;
    const top = Math.max(...wx.days.map(d => d.high)), low = Math.min(...wx.days.map(d => d.low)), span = top - low || 1;
    return head + `<div class="wxp ${map ? '' : 'alone'}">${map}
<section class="card"><div class="wnow"><b>${wx.now}°</b><span>${esc(wx.say[0].toUpperCase() + wx.say.slice(1))}<br><span class="soft">High ${wx.days[0].high}°, low ${wx.days[0].low}°</span></span></div>
<p class="wnext">${wx.wet ? `${wx.wet.snow ? 'Snow' : 'Rain'} likely ${+wx.wet.at.slice(0, 2) === new Date().getHours() ? 'right now' : 'around ' + clockTime(wx.wet.at)}` : 'Dry for the next 12 hours'}</p>
${wx.days.map((d, i) => `<div class="wd"><b>${i ? fmt(d.date, { weekday: 'long' }) : 'Today'}</b>${wxIcon(d.code)}<span class="soft">${d.rain >= 20 ? d.rain + '%' : ''}</span><span class="soft">${d.low}°</span><i><i style="left:${(d.low - low) / span * 100}%;right:${(top - d.high) / span * 100}%"></i></i><span>${d.high}°</span></div>`).join('')}</section></div>
${wx.hours?.length ? `<section class="card hours">${wx.hours.map((h, i) => `<div><span class="soft">${i ? clockTime(h.at) : 'Now'}</span>${wxIcon(h.code, +h.at.slice(0, 2))}<b>${h.temp}°</b><small>${h.rain >= 20 ? h.rain + '%' : ''}</small></div>`).join('')}</section>` : ''}`;
  },

  calendar() {
    const first = cal.mode === 'month' ? cal.at.slice(0, 8) + '01' : cal.at, a = plus(first, -day(first).getDay());
    let b = plus(a, 6);
    if (cal.mode === 'month') { const end = day(first); end.setMonth(end.getMonth() + 1, 0); b = plus(ymd(end), 6 - end.getDay()); }
    const ev = between(a, b).filter(e => (!cal.who || e.holiday || !e.who?.length || e.who.includes(cal.who)) && (!cal.kind || e.kind === cal.kind)), days = [];
    for (let d = a; d <= b; d = plus(d, 1)) days.push(d);
    const max = onWall() ? (days.length > 35 ? 2 : 3) : days.length > 35 ? 3 : 4;
    // What happens every day (school, work) is one quiet line in the month, so a game or a birthday stands out.
    const routine = e => ['daily', 'weekdays'].includes(e.repeat), ink = c => { const n = parseInt(c.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 125 ? '#000' : '#fff'; };
    const pill = e => `<span class="pill" style="--c:${evColor(e)};--t:${ink(evColor(e))}">${cal.mode === 'week' && e.start ? `<b>${clockTime(e.start)}</b> ` : ''}${esc(e.title)}${cal.mode === 'month' && e.start ? ` <b>${clockTime(e.start).replace(' ', '').toLowerCase()}</b>` : ''}${cal.mode === 'week' && e.who?.length ? `<small>${esc(e.who.map(id => D('people')[id]?.name).filter(Boolean).join(', '))}</small>` : ''}</span>`;
    const usual = r => r.length ? `<span class="usual">${r.map(e => `<span><i style="background:${evColor(e)}"></i>${esc(e.title)}</span>`).join('')}</span>` : '';
    return `<div class="head"><h1>${cal.mode === 'month' ? fmt(first, { month: 'long', year: 'numeric' }) : `Week of ${fmt(a, { month: 'long', day: 'numeric' })}`}</h1>
<button class="btn icon" data-act="move" data-n="-1" aria-label="Earlier">${icon.left}</button><button class="btn" data-act="move" data-n="0">Today</button><button class="btn icon" data-act="move" data-n="1" aria-label="Later">${icon.right}</button>
<button class="btn" data-act="mode">${cal.mode === 'month' ? 'Week' : 'Month'}</button><button class="btn go" data-act="newevent" data-date="${cal.mode === 'month' && !today().startsWith(cal.at.slice(0, 7)) ? first : today()}">${icon.plus}Event</button></div>
<div class="head chips"><button class="chip" aria-pressed="${!cal.who}" data-act="who" data-id="">Everyone</button>${people().map(p => `<button class="chip" style="--c:${p.color}" aria-pressed="${cal.who === p.id}" data-act="who" data-id="${esc(p.id)}"><i class="dot"></i>${esc(p.name)}</button>`).join('')}<span class="gapx"></span>${['school', 'sports', 'church'].map(k => `<button class="chip" aria-pressed="${cal.kind === k}" data-act="kind" data-k="${k}">${KINDS[k]}</button>`).join('')}</div>
<section class="card">${cal.mode === 'month' ? `<div class="month" style="--weeks:${days.length / 7}">${DOW.map(d => `<b>${d}</b>`).join('')}` : '<div class="week scrollx">'}${days.map(d => {
      const all = ev.filter(x => x.date === d), same = cal.mode === 'week' ? [] : all.filter(routine), e = all.filter(x => !same.includes(x)).sort((x, y) => cal.mode === 'month' ? !!(x.repeat && x.repeat !== 'none') - !!(y.repeat && y.repeat !== 'none') : 0), few = cal.mode === 'week' ? e : e.slice(0, max - (same.length && days.length > 35 ? 1 : 0));
      return `<button class="day ${d.slice(0, 7) !== first.slice(0, 7) && cal.mode === 'month' ? 'out' : ''} ${d === today() ? 'now' : ''}" data-act="day" data-date="${d}" aria-label="${fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}, ${all.length} events"><span>${cal.mode === 'week' ? fmt(d, { weekday: 'short' }) + ' ' : ''}${+d.slice(8)}</span>${few.map(pill).join('')}${usual(same)}${few.length < e.length ? `<i class="extra">+${e.length - few.length}</i>` : ''}</button>`;
    }).join('')}</div></section>`;
  },

  chores() {
    const ps = people().filter(p => dueFor(p.id, today()).length), free = people().filter(p => isKid(p) && !dueFor(p.id, today()).length);
    const race = list('timers').find(x => x.race), team = cfg().team, got = team ? teamCount() : 0;
    const mid = race ? `<h1 class="race"><span id="race">${clock(Math.max(0, Math.ceil(race.end - Date.now() / 1000)))}</span></h1><span class="racing">${doneOn(today()) - race.base} done</span><button class="btn" data-act="stoptimer" data-id="${esc(race.id)}">Stop</button>`
      : `<h1>Chores</h1>${ps.length ? `${team ? `<button class="team" data-act="teamform"><span><b>${esc(team.title)}</b><span class="soft">${got >= team.n ? 'You earned it' : `${got} of ${team.n}`}</span></span><span class="bar"><i style="width:${Math.min(100, got / team.n * 100)}%"></i></span></button>` : '<button class="btn" data-act="teamform">Family goal</button>'}<button class="btn" data-act="raceform">${icon.timer}Race</button>` : ''}`;
    return `<div class="head">${mid}<button class="btn" data-act="ages">Chores by age</button><button class="btn" data-act="allchores">Edit chores</button><button class="btn go" data-act="newchore">${icon.plus}Chore</button></div>
<div class="cols" style="--min:${ps.length > 4 ? 270 : 330}px">${ps.map(p => { const all = dueFor(p.id, today()).length, left = dueToday(p.id); return `<section class="card tint ${left ? '' : 'alldone'}" style="--c:${p.color}"><div class="kbar"><button class="khead" data-act="kid" data-id="${esc(p.id)}">${ring(p, (all - left) / all * 100)}<span><h2>${esc(p.name)}</h2><span class="soft">${left ? `${left} left` : 'Done'}</span></span></button>${left ? `<button class="btn" data-act="pick" data-id="${esc(p.id)}" aria-label="Pick a chore for ${esc(p.name)}">Pick</button>` : ''}</div>${choreList(p.id)}</section>`; }).join('') || `<section class="card"><p>${people().length ? 'No chores today. Tap Chores by age to fill in a good set for each girl or boy.' : 'Add your family in Settings to start giving out chores.'}</p></section>`}</div>${ps.length && free.length ? `<div class="row free"><span class="soft">Nothing today</span>${free.map(p => `<button class="btn" data-act="kid" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div>` : ''}`;
  },

  kid() {
    const id = kidAt, p = D('people')[id], t = today(), run = streak(id), pic = photo(p.photo), left = dueToday(id), has = dueFor(id, t).length, bal = balance(id), goals = list('goals').filter(g => g.person === id).sort((a, b) => a.cents - b.cents);
    const ev = between(t, plus(t, 6)).filter(e => e.who?.includes(id) || (!e.who?.length && !e.holiday)), days = [...new Set(ev.map(e => e.date))];
    return `<div class="me" style="--c:${p.color}"><section class="w portrait ${pic ? 'pic' : ''}" ${pic ? `style="background-image:url('${esc(pic)}')"` : ''}><button class="btn glass" data-act="style" data-id="${esc(id)}">Edit</button>${pic ? '' : ring(p, has ? (has - left) / has * 100 : 0)}<div><h1>${esc(p.name)}</h1><p>${!has ? 'Nothing due today' : left ? `${left} left today` : 'Done for today'}${run > 2 ? `, ${run} days in a row` : ''}</p></div></section>
<section class="card"><h2>Responsibilities</h2>${choreList(id)}</section>
<section class="card week-list"><div class="row"><h2>This week</h2><button class="btn icon end" data-act="newevent" data-date="${t}" data-who="${esc(id)}" aria-label="Add event">${icon.plus}</button></div>${days.map(d => `<p class="part">${when(d)}</p>${ev.filter(e => e.date === d).map(e => evRow({ ...e, who: [] })).join('')}`).join('') || '<p class="soft">Nothing on the calendar.</p>'}</section>
<div class="stack two-up"><section class="card"><div class="row"><h2>Savings</h2><button class="btn end" data-act="money" data-id="${esc(id)}">Money</button></div><p class="bal">${bucks(bal)}</p><p class="soft">${p.allowance ? `${bucks(p.allowance)} allowance every ${DAYS[p.payday ?? 6]}` : 'No allowance set yet'}</p>
${goals.map(g => `<div class="goal"><button class="t" data-act="goal" data-id="${esc(g.id)}"><b>${esc(g.title)}</b><span>${bucks(Math.min(Math.max(bal, 0), g.cents))} of ${bucks(g.cents)}</span><span class="bar"><i style="width:${Math.max(0, Math.min(100, bal / g.cents * 100))}%"></i></span></button>${bal >= g.cents ? `<button class="btn go" data-act="buy" data-id="${esc(g.id)}">Buy it</button>` : ''}</div>`).join('')}<button class="btn" style="margin-top:18px" data-act="newgoal" data-p="${esc(id)}">${icon.plus}Savings goal</button></section>
<section class="card"><div class="row"><h2>Homework</h2><button class="btn icon end" data-act="newhomework" data-id="${esc(id)}" aria-label="Add homework">${icon.plus}</button></div>${homework(id).map(i => hwRow(i)).join('') || '<p class="soft">All caught up.</p>'}</section></div></div>`;
  },

  meals() {
    const plan = mealsView === 'plan', head = `<div class="head"><h1>${plan ? "What's for dinner" : 'Recipes'}</h1><button class="chip" aria-pressed="${plan}" data-act="mv" data-v="plan">This week</button><button class="chip" aria-pressed="${!plan}" data-act="mv" data-v="book">Recipes</button><button class="btn" data-act="spin">${icon.dice}Spin</button><button class="btn" data-act="vote">${icon.vote}Vote</button>`;
    if (!plan) return head + `<button class="btn" data-act="newrecipe">${icon.plus}Recipe</button></div>${cookbook()}`;
    const days = Array.from({ length: 7 }, (_, i) => plus(week, i)), slot = (d, s, n) => { const m = mealOf(d, s); return `<button class="meal ${m ? '' : 'none'}" data-act="meal" data-date="${d}" data-slot="${s}"><small>${n}</small>${m ? esc(m.title) : 'Add'}</button>`; };
    return head + `<button class="btn" data-act="fill" data-date="${week}">Fill in our dinners</button><button class="btn go" data-act="shop" data-date="${week}">Make the shopping list</button><button class="btn icon" data-act="week" data-n="-7" aria-label="Last week">${icon.left}</button><button class="btn icon" data-act="week" data-n="7" aria-label="Next week">${icon.right}</button></div>
<div class="plan">${days.map(d => `<div class="pday">${night(d)}${slot(d, 'breakfast', 'Breakfast')}${slot(d, 'lunch', 'Lunch')}</div>`).join('')}</div>`;
  },

  lists() {
    const one = (l, title, hint) => {
      const it = list('items').filter(i => i.list === l).sort((a, b) => !!a.done - !!b.done || (l === 'shopping' ? aisle(a.text) - aisle(b.text) : 0) || a.at - b.at);
      let last = null;
      return `<section class="card"><h2>${title}</h2><form class="adder" data-form="item" data-list="${l}"><input id="add-${l}" autocomplete="off" aria-label="Add to ${title}" placeholder="${hint}"><button class="btn go icon" aria-label="Add">${icon.plus}</button></form>
${it.map(i => { const k = aisle(i.text), h = l === 'shopping' && !i.done && k !== last ? `<p class="part">${AISLES[k][0]}</p>` : ''; last = k; return h + `<div class="item ${i.done ? 'done' : ''}"><button class="t" data-act="check" data-id="${esc(i.id)}" aria-pressed="${!!i.done}"><span class="box">${icon.check}</span>${esc(i.text)}</button>${l === 'shopping' && !kiosk && !i.done ? `<a class="soft" target="_blank" rel="noopener noreferrer" href="https://www.amazon.com/s?k=${encodeURIComponent(plain(i.text))}">Amazon</a>` : ''}<button class="btn icon" style="background:none" data-act="delitem" data-id="${esc(i.id)}" aria-label="Remove ${esc(i.text)}">${icon.x}</button></div>`; }).join('') || '<p class="soft">Nothing here yet.</p>'}
${it.some(i => i.done) ? `<button class="btn" style="margin-top:12px" data-act="cleardone" data-list="${l}">Clear checked</button>` : ''}</section>`;
    };
    return `<div class="head"><h1>Lists</h1></div><div class="cols">${one('shopping', 'Shopping', 'Milk, eggs, bread')}${one('todo', 'To do', 'Call the dentist')}<section class="card"><div class="row"><h2>Homework</h2><button class="btn icon end" data-act="newhomework" aria-label="Add homework">${icon.plus}</button></div>${homework().map(i => hwRow(i, true)).join('') || '<p class="soft">All caught up.</p>'}</section></div>`;
  },

  settings() {
    const c = cfg(), ph = list('photos');
    return `<div class="head"><h1>Settings</h1></div><div class="settings">
<section class="card"><h2>Weather town</h2><form data-form="town" class="adder"><input id="wx-town" value="${esc(c.town)}" placeholder="Town, State" aria-label="Town, for the weather"><button class="btn go">Save</button></form></section>
<section class="card"><h2>Our family</h2>${people().map(p => `<div class="item"><button class="t" data-act="person" data-id="${esc(p.id)}">${face(p)}${esc(p.name)}</button></div>`).join('')}<button class="btn go" data-act="person" style="margin-top:10px">${icon.plus}Person</button></section>
<section class="card"><h2>The hub</h2><form class="stack" data-form="settings"><label>Family name<input id="s-family" value="${esc(c.family)}"></label><label>Family verse<input id="s-creed" value="${esc(creed())}"></label>
<label>Name for Ask<input id="s-assistant" value="${esc(name())}"></label><p class="soft">Tap Ask on the Today screen and type a question.</p><label>Food rules and allergies<input id="s-diet" value="${esc(c.diet)}" placeholder="No peanuts, no mushrooms"></label>
<div class="two"><label>Screen dims at<input type="time" id="s-off" value="${esc(c.off || '21:30')}"></label><label>Wakes up at<input type="time" id="s-on" value="${esc(c.on || '06:30')}"></label></div>
<label class="tog"><input type="checkbox" id="s-holidays" ${c.holidays === false ? '' : 'checked'}>Show holidays</label><label class="tog"><input type="checkbox" id="s-24" ${c.ampm ? '' : 'checked'}>24-hour time</label><label class="tog"><input type="checkbox" id="s-sound" ${c.quiet ? '' : 'checked'}>Sounds</label><button class="btn go">Save</button></form></section>
<section class="card stack"><h2>Your phones</h2><p>On the home Wi-Fi, open this address on any phone, then add it to the home screen:</p><h3 style="overflow-wrap:anywhere">${esc(S.address)}</h3><p class="soft">Anyone on your Wi-Fi can open it and make changes.</p></section>
<section class="card"><h2>Google, Apple or Outlook calendars</h2>${list('feeds').map(f => `<div class="item"><span style="flex:1"><b>${esc(f.name)}</b>${dots(f.who)}<br><span class="soft">${f.status === 'ok' ? `${f.count} events coming up` : esc(f.status)}</span></span><button class="btn icon" data-act="delfeed" data-id="${esc(f.id)}" aria-label="Remove ${esc(f.name)}">${icon.x}</button></div>`).join('')}<button class="btn go" data-act="feed" style="margin-top:10px">${icon.plus}Calendar</button></section>
<section class="card"><h2>Our photos</h2><p>${ph.length ? `${ph.length} photo${ph.length === 1 ? '' : 's'}. ` : ''}They play like a photo frame when nobody is using the hub, and can be the big picture on the front screen.</p><div class="row tight" style="margin-top:12px"><label class="btn go" style="display:inline-flex">${icon.photo}Add photos<input id="photo" type="file" accept="image/*" multiple hidden></label>${ph.length ? '<button class="btn" data-act="photos">See them</button><button class="btn" data-act="frame">Play now</button>' : ''}</div></section>
<section class="card"><h2>Look</h2><div class="chips">${[['matte', 'Matte black'], ['forest', 'Forest glass'], ['canyon', 'Canyon glass'], ['storm', 'Storm glass'], ['titan', 'Black titanium'], ['lake', 'Midnight lake'], ['blue', 'Midnight lake, blue']].map(([v, n]) => `<button class="chip" data-act="look" data-v="${v}" aria-pressed="${look() === v}">${n}</button>`).join('')}</div>
<p class="soft" style="margin:12px 0 8px">Big picture on the front screen</p><div class="chips">${[['', look() === 'matte' ? 'No picture' : 'Sunsets'], ['ours', 'Our photos']].map(([v, n]) => `<button class="chip" data-act="big" data-v="${v}" aria-pressed="${(c.pic || '') === v}">${n}</button>`).join('')}</div></section>
<section class="card"><h2>Updates</h2><p style="margin-bottom:12px">The hub updates itself. It checks every 10 minutes.</p><button class="btn" data-act="update">Get the latest version</button></section>
<section class="card stack"><h2>Ask anything</h2><p>${S.hasKey ? `${esc(name())} is connected to Claude and can answer questions, tell stories and write recipes.` : `${esc(name())} already handles the calendar, chores, meals, lists, timers and weather for free. Add a Claude API key to also ask anything, hear stories and get new recipes. Anthropic bills you for what you use.`}</p>
<form data-form="key" class="adder"><input id="s-key" type="password" autocomplete="off" aria-label="Claude API key" placeholder="${S.hasKey ? 'Paste a new key' : 'Paste your key'}"><button class="btn go">Save</button></form>${S.hasKey ? '<button class="btn" data-act="nokey">Disconnect Claude</button>' : ''}</section></div>`;
  }
};

let popped = '';
function choreList(pid) {
  const due = dueFor(pid, today()), parts = [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']];
  return `<div class="chorelist">${parts.map(([w, n]) => { const c = due.filter(x => (x.when || 'morning') === w); return c.length ? `<p class="part">${n}</p>` + c.map(x => { const d = isDone(x.id, pid, today()); return `<button class="chore ${d ? 'done' : ''} ${popped === x.id + pid ? 'pop' : ''}" data-act="tick" data-id="${esc(x.id)}" data-p="${esc(pid)}" aria-pressed="${d}"><span class="box">${icon.check}</span><span>${esc(x.title)}</span>${x.pay ? `<span class="pay">${bucks(x.pay)}</span>` : ''}</button>`; }).join('') : ''; }).join('') || '<p class="soft">Nothing today.</p>'}</div>`;
}
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const hwRow = (i, named) => { const p = named && D('people')[i.who]; return `<div class="item ${i.done ? 'done' : ''}"><button class="t" data-act="check" data-id="${esc(i.id)}" aria-pressed="${!!i.done}"><span class="box">${icon.check}</span><span>${esc(i.text)}${p || i.due ? `<br><span class="${!i.done && i.due < today() ? 'late' : 'soft'}">${esc([p?.name, i.due && (i.due < today() && !i.done ? 'Was due ' : 'Due ') + when(i.due).replace('To', 'to')].filter(Boolean).join(', '))}</span>` : ''}</span></button><button class="btn icon bare" data-act="delitem" data-id="${esc(i.id)}" aria-label="Remove ${esc(i.text)}">${icon.x}</button></div>`; };
let shelf = 'all', newBook;
const cookbook = () => {
  const top = tops(), own = list('recipes').sort((a, b) => b.id < a.id ? -1 : 1), mine = [...own, ...top.filter(r => r.ours && !own.some(o => o.source === r.source))], base = top.length > 9 ? top : [...top, ...S.book.filter(r => !r.stars && !r.ours)];
  const all = shelf === 'mine' ? mine : shelf === 'all' ? [...mine, ...mixed(base.filter(r => !r.ours))] : base.filter(r => r.kind === shelf), star = all.filter(r => r.pic).sort((a, b) => (b.votes || 0) - (a.votes || 0))[shelf === 'all' ? Math.round(day(today()) / 864e5) % 12 : 0] || all[0];
  return `<div class="find"><form class="adder finder" data-form="findrecipe"><input id="rq" autocomplete="off" aria-label="Search recipes" placeholder="Search or paste a link"><button class="btn go">Search</button></form>
<div class="chips shelves">${Object.entries({ all: FOODS.all, ...(mine.length ? { mine: 'Ours' } : {}), ...FOODS }).map(([k, n]) => `<button class="chip" aria-pressed="${shelf === k}" data-act="shelf" data-k="${k}">${n}</button>`).join('')}</div></div>
${top.length < S.foods ? `<p class="soft getting">Getting the best recipes and their photos: ${top.length} of ${S.foods}. This happens once and takes a few minutes.</p>` : ''}
<div class="kitchen">${star ? `<button class="food star" data-act="recipe" data-id="${esc(star.id)}">${img(foodPic(star))}<span class="fname">${star.stars ? `<span class="stars">${icon.star}${star.stars.toFixed(2)}</span><small>${star.votes.toLocaleString()} ratings</small>` : ''}<b>${esc(star.title)}</b>${star.minutes ? `<small>${mins(star.minutes)}, serves ${esc(star.serves)}</small>` : ''}${cals(star) ? `<small>${cals(star)} per serving</small>` : ''}</span></button>` : ''}
<div class="shelfbox"><button class="btn icon slide" data-act="slide" data-n="-1" aria-label="Slide back">${icon.left}</button><button class="btn icon slide fwd" data-act="slide" data-n="1" aria-label="More recipes">${icon.right}</button><div class="shelf scrollx">${all.filter(r => r !== star).map(r => food(r, 'recipe', `data-id="${esc(r.id)}"`)).join('') || '<p class="soft">Nothing here yet.</p>'}</div></div></div>`;
};
const mins = m => m >= 1440 ? `${Math.round(m / 1440)} day${m >= 2160 ? 's' : ''}` : m >= 60 ? `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
const AISLES = [['Fruit and vegetables', /apple|banana|berr|grape|lemon|lime|orange|lettuce|tomato(?!.*(sauce|soup|crushed))|onion|garlic|potato|carrot|celery|broccoli|pepper(?!oni)|cucumber|spinach|avocado|bean(?=s$).*green|green bean|mushroom|corn$/i],
['Meat and fish', /beef|chicken(?!.*broth)|pork|bacon|sausage|turkey|ham\b|salmon|fish|shrimp|steak|roast|pepperoni/i], ['Dairy and eggs', /milk|cheese|butter(?!.*peanut)|egg(?!.*noodle)|yogurt|cream/i], ['Bakery', /bread|bun|bagel|tortilla|roll|taco shell|dough/i], ['Frozen', /frozen|ice cream|popsicle/i],
['Household', /paper|soap|detergent|trash|foil|shampoo|toothpaste|diaper|battery|batteries|clean/i], ['Pantry and everything else', /./]];
const aisle = t => AISLES.findIndex(a => a[1].test(t));
const UNITS = /^(cups?|tablespoons?|tbsps?|tbs|teaspoons?|tsps?|pounds?|lbs?|ounces?|oz|cloves?|cans?|jars?|packets?|packages?|slices?|stalks?|grams?|g|kg|ml|l|pinch|dash)\b\.?\s*(\([^)]*\)\s*)?(of\s+)?/i;
const RANGE = /^(\s*[\d./½⅓⅔¼¾⅛]+(?: \d+\/\d+)?)(\s*(?:[-–]|to)\s*)(?=[\d½⅓⅔¼¾⅛])/; // "2 - 3 cups"
const NUM = /^\s*(\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+|[½⅓⅔¼¾⅛])/;
const plain = t => t.replace(NUM, '').trim().replace(UNITS, '').split(',')[0].replace(/\(.*?\)/g, '').trim() || t;
const VULGAR = { '½': .5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': .25, '¾': .75, '⅛': .125 };
function scale(line, k) {
  if (k === 1) return line;
  const to = line.match(RANGE); if (to) return scale(to[1], k) + to[2] + scale(line.slice(to[0].length), k);
  return line.replace(NUM, m => {
    const t = m.trim(), v = (VULGAR[t] ?? t.split(/\s+/).reduce((n, x) => n + (x.includes('/') ? x.split('/')[0] / x.split('/')[1] : +x), 0)) * k, w = Math.floor(v + .02), f = v - w;
    const near = [[0, ''], [.125, '1/8'], [.25, '1/4'], [1 / 3, '1/3'], [.5, '1/2'], [2 / 3, '2/3'], [.75, '3/4'], [1, '']].reduce((a, b) => Math.abs(b[0] - f) < Math.abs(a[0] - f) ? b : a);
    return [near[0] === 1 ? w + 1 : w || '', near[1]].filter(x => x !== '').join(' ') || '0';
  });
}

// ---------- pop-ups ----------
const dlg = $('#dlg');
let live = null; // redraws the open pop-up when something changes
function open(title, body, wide, redraw) {
  dlg.classList.remove('stage', 'landed');
  dlg.className = wide ? 'wide' : '';
  $('#pop').innerHTML = `<div class="dhead"><h2>${title}</h2><button class="btn icon" data-act="close" aria-label="Close">${icon.x}</button></div>${body}`;
  live = redraw || null;
  if (!dlg.open) dlg.showModal();
  floaters();
}
// An open pop-up covers the whole page, so things that float on top have to move into it, and back out after.
const floaters = () => ['#timers', '#bubble', '#toast', '#kb', '#win'].forEach(x => { const el = $(x), home = dlg.open ? dlg : document.body; if (el.parentNode !== home) home.append(el); });
dlg.addEventListener('close', () => { live = null; $('#kb').hidden = true; floaters(); });
dlg.addEventListener('click', e => { if (e.target === dlg && !$('form', dlg)) dlg.close(); });
const chip = (n, v, label, on, c, type = 'multi') => `<button type="button" class="chip" data-chip="${n}" data-v="${esc(v)}" data-type="${type}" aria-pressed="${!!on}" ${c ? `style="--c:${c}"` : ''}>${c ? '<i class="dot"></i>' : ''}${esc(label)}</button>`;
const chosen = n => $$(`[data-chip="${n}"][aria-pressed=true]`, dlg).map(b => b.dataset.v);
const whoChips = w => `<div class="chips">${people().map(p => chip('who', p.id, p.name, w?.includes(p.id), p.color)).join('')}</div>`;
const val = id => $('#' + id).value.trim();

function eventForm(e = {}, on) {
  const R = [['none', 'Does not repeat'], ['daily', 'Every day'], ['weekdays', 'Every weekday'], ['weekly', 'Every week'], ['biweekly', 'Every two weeks'], ['monthly', 'Every month'], ['yearly', 'Every year']];
  open(e.id ? 'Edit event' : 'New event', `<form class="stack" data-form="event" data-id="${esc(e.id)}" data-on="${esc(on)}"><label>What<input id="e-title" required value="${esc(e.title)}" placeholder="Soccer practice"></label>
<label>Who</label>${whoChips(e.who)}<label>Kind</label><div class="chips">${[['', 'Family'], ...Object.entries(KINDS)].map(([v, n]) => chip('kind', v, n, (e.kind || '') === v, null, 'one')).join('')}</div><div class="two"><label>Day<input id="e-date" type="date" required value="${esc(e.date)}"></label><label>Last day, if longer<input id="e-enddate" type="date" value="${esc(e.endDate)}"></label></div>
<div class="two"><label>Starts<input id="e-start" type="time" value="${esc(e.start)}"></label><label>Ends<input id="e-end" type="time" value="${esc(e.end)}"></label></div>
<div class="two"><label>Repeats<select id="e-repeat">${R.map(([v, n]) => `<option value="${v}" ${e.repeat === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Until<input id="e-until" type="date" value="${esc(e.until)}"></label></div>
<label>Where<input id="e-place" value="${esc(e.place)}"></label><label>Notes<textarea id="e-notes" rows="2">${esc(e.notes)}</textarea></label><label class="tog"><input id="e-count" type="checkbox" ${e.countdown ? 'checked' : ''}>Show a countdown on the Today page</label>
<div class="row"><button class="btn go">Save</button>${e.id ? `${e.repeat && e.repeat !== 'none' ? '<button type="button" class="btn" data-act="skip">Skip just this day</button>' : ''}<button type="button" class="btn end" data-act="delevent">Delete</button>` : ''}</div></form>`);
}
function choreForm(c = {}) {
  open(c.id ? 'Edit chore' : 'New chore', `<form class="stack" data-form="chore" data-id="${esc(c.id)}"><label>Chore<input id="c-title" required value="${esc(c.title)}" placeholder="Feed the dog"></label><label>Who</label>${whoChips(c.who)}
<label>Which days</label><div class="chips">${DOW.map((d, i) => chip('days', i, d, (c.days || [0, 1, 2, 3, 4, 5, 6]).includes(i))).join('')}</div><label>When</label><div class="chips">${[['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']].map(([v, n]) => chip('when', v, n, (c.when || 'morning') === v, null, 'one')).join('')}</div>
<label>Extra pay, on top of allowance</label><div class="chips">${[0, 25, 50, 100, 200, 500].map(n => chip('pay', n, n ? bucks(n) : 'None', (c.pay || 0) === n, null, 'one')).join('')}</div><div class="row"><button class="btn go">Save</button>${c.id ? '<button type="button" class="btn end" data-act="delchore">Delete</button>' : ''}</div></form>`);
}
function personForm(p = {}) {
  const c = p.color || COLORS[people().length % COLORS.length];
  open(p.id ? esc(p.name) : 'New person', `<form class="stack" data-form="person" data-id="${esc(p.id)}"><label>Name<input id="p-name" required value="${esc(p.name)}"></label><label>Color</label><div class="chips">${COLORS.map(x => `<button type="button" class="pick" style="--c:${x}" data-chip="color" data-type="one" data-v="${x}" aria-pressed="${x === c}" aria-label="Color ${x}"></button>`).join('')}</div>
<label class="tog"><input id="p-kid" type="checkbox" ${p.kid ?? true ? 'checked' : ''}>Has chores and an allowance</label><div class="row"><button class="btn go">Save</button>${p.id ? '<button type="button" class="btn end" data-act="delperson">Remove</button>' : ''}</div></form>`);
}
function dayView(d) {
  const e = between(d, d);
  open(fmt(d, { weekday: 'long', month: 'long', day: 'numeric' }), `${e.map(evRow).join('') || '<p class="soft">Nothing planned.</p>'}${mealOf(d, 'dinner') ? `<p style="margin-top:12px"><b>Dinner:</b> ${esc(mealOf(d, 'dinner').title)}</p>` : ''}<button class="btn go" style="margin-top:18px" data-act="newevent" data-date="${d}">${icon.plus}Add event</button>`, false, () => dayView(d));
}
function styleView(id) {
  const p = D('people')[id]; if (!p) return dlg.close();
  const ph = list('photos').sort((a, b) => b.at - a.at);
  open(esc(p.name), `<div class="stack" style="--c:${p.color};gap:18px"><h3>Color</h3><div class="chips">${COLORS.map((c, i) => `<button class="pick" style="--c:${c}" data-act="wear" data-id="${esc(id)}" data-k="color" data-v="${c}" aria-pressed="${c === p.color}" aria-label="Color ${i + 1}"></button>`).join('')}</div>
<h3>Photo</h3>${kiosk && !ph.length ? '<p class="soft">Open the hub on a phone to add photos. They show up here right away.</p>' : ''}<div class="pics">${kiosk ? '' : `<label>${icon.plus}<input class="addpic" data-for="${esc(id)}" type="file" accept="image/*" hidden></label>`}${ph.map(x => `<button data-act="wear" data-id="${esc(id)}" data-k="photo" data-v="${esc(x.id)}" aria-pressed="${p.photo === x.id}"><img src="${esc(photo(x.id))}" alt="" loading="lazy"></button>`).join('')}</div></div>`, true, () => styleView(id));
}
const noteForm = () => open('Leave a note', `<form class="stack" data-form="note"><label>From</label><div class="chips">${people().map(p => chip('from', p.id, p.name, p.id === kidAt && tab === 'kid', p.color, 'one')).join('')}</div><input id="n-text" required autocomplete="off" maxlength="200" aria-label="Your note" placeholder="Good luck today. Love you."><button class="btn go">Put it up</button></form>`);
function noteView(id) {
  const n = D('notes')[id], p = D('people')[n?.from]; if (!n) return dlg.close();
  const more = notes().filter(x => x.id !== id);
  open(`From ${esc(p?.name || 'someone')}`, `<h3 style="font-size:36px">${esc(n.text)}</h3><div class="row" style="margin-top:24px"><button class="btn go" data-act="newnote">Write back</button><button class="btn end" data-act="delnote" data-id="${esc(id)}">Take it down</button></div>${more.length ? `<h3 style="margin:28px 0 12px">Earlier</h3>${more.map(x => `<div class="item"><button class="t" data-act="note" data-id="${esc(x.id)}"><span>${esc(x.text)}<br><span class="soft">${esc(D('people')[x.from]?.name)}</span></span></button></div>`).join('')}` : ''}`);
}
const homeworkForm = who => open('Homework', `<form class="stack" data-form="homework"><label>Who</label><div class="chips">${people().filter(p => p.kid).map(p => chip('hw', p.id, p.name, p.id === who, p.color, 'one')).join('')}</div><label>What<input id="h-text" required autocomplete="off" placeholder="Math, page 42"></label><label>Due<input id="h-due" type="date" value="${plus(today(), 1)}"></label><button class="btn go">Add</button></form>`);
const goalForm = (g, person) => open(g ? 'Savings goal' : 'New savings goal', `<form class="stack" data-form="goal" data-id="${esc(g?.id)}" data-p="${esc(person)}"><label>Saving for<input id="g-title" required autocomplete="off" value="${esc(g?.title)}" placeholder="Soccer cleats"></label><label>Cost in dollars<input id="g-cost" required type="number" min="0.01" step="0.01" inputmode="decimal" value="${g ? g.cents / 100 : ''}"></label><div class="row"><button class="btn go">Save</button>${g ? `<button type="button" class="btn end" data-act="delgoal" data-id="${esc(g.id)}">Remove</button>` : ''}</div></form>`);
function moneyView(id) {
  const p = D('people')[id]; if (!p) return dlg.close();
  const log = [...list('money').filter(m => m.person === id && m.cents).map(m => ({ ...m, day: m.date })), ...list('days').flatMap(d => Object.entries(d.paid || {}).filter(([k]) => k.endsWith('.' + id)).map(([k, cents]) => ({ day: d.id, cents, note: D('chores')[k.slice(0, -id.length - 1)]?.title || 'Chore' })))].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 20);
  open(`${esc(p.name)}: ${bucks(balance(id))}`, `<div class="cols"><div class="stack" style="align-content:start"><form class="stack" data-form="money" data-id="${esc(id)}"><div class="chips">${chip('dir', 1, 'Add', true, null, 'one')}${chip('dir', -1, 'Take out', false, null, 'one')}</div><label>Dollars<input id="m-amt" required type="number" min="0.01" step="0.01" inputmode="decimal"></label><label>What for<input id="m-note" autocomplete="off" placeholder="Birthday money"></label><button class="btn go">Save</button></form>
<form class="stack" style="margin-top:24px" data-form="allowance" data-id="${esc(id)}"><h3>Weekly allowance</h3><div class="two"><label>Dollars<input id="a-amt" type="number" min="0" step="0.01" inputmode="decimal" value="${p.allowance ? p.allowance / 100 : ''}"></label><label>Paid on<select id="a-day">${DAYS.map((d, i) => `<option value="${i}" ${(p.payday ?? 6) === i ? 'selected' : ''}>${d}</option>`).join('')}</select></label></div><button class="btn">Set allowance</button></form></div>
<div><h3>History</h3>${log.map(m => `<div class="item"><span style="flex:1">${esc(m.note)}<br><span class="soft">${fmt(m.day, { month: 'short', day: 'numeric' })}</span></span><b>${m.cents > 0 ? '+' : ''}${bucks(m.cents)}</b>${m.id ? `<button class="btn icon bare" data-act="delmoney" data-id="${esc(m.id)}" aria-label="Remove">${icon.x}</button>` : ''}</div>`).join('') || '<p class="soft">Nothing yet.</p>'}</div></div>`, true, () => moneyView(id));
}
function mealForm(d, s) {
  const m = mealOf(d, s), r = m && recipe(m.recipe), best = tops().length > 9 ? tops() : S.book, wants = r => s === 'dinner' ? isDinner(r) : s === 'breakfast' ? r.tags?.includes('breakfast') : true, all = [...list('recipes'), ...mixed(best.filter(wants))];
  open(`${fmt(d, { weekday: 'long' })} ${s}`, `${m ? `<div class="row" style="margin-bottom:16px"><h3 style="flex:1;font-size:26px">${esc(m.title)}</h3>${r ? `<button class="btn go" data-act="recipe" data-id="${esc(m.recipe)}">Open recipe</button>` : ''}<button class="btn" data-act="clearmeal" data-date="${d}" data-slot="${s}">Clear</button></div>` : ''}
<form class="adder" data-form="meal" data-date="${d}" data-slot="${s}"><input id="m-title" required autocomplete="off" aria-label="Meal" placeholder="Leftovers, pizza night, Grandma's"><button class="btn go">Save</button></form><h3 style="margin:16px 0 10px">Or pick one</h3><div class="book">${all.map(x => food(x, 'setmeal', `data-id="${esc(x.id)}" data-date="${d}" data-slot="${s}"`)).join('')}</div>`, true);
}
let cook = null;
const facts = r => {
  const m = macros(r), one = (k, n, u = '') => m[k] == null ? '' : `<div><b>${m[k]}${u}</b><span>${n}</span></div>`;
  return m.cal || m.protein ? `<section class="facts"><h3>Per serving${m.size ? `<small>${esc(m.size)}</small>` : ''}</h3><div>${one('cal', 'Calories')}${one('protein', 'Protein', 'g')}${one('carbs', 'Carbs', 'g')}${one('fat', 'Fat', 'g')}</div>${r.also ? `<p><b>${esc(r.also.size)}</b>${[['cal', ' cal'], ['protein', 'g protein'], ['carbs', 'g carbs'], ['fat', 'g fat']].filter(([k]) => r.also[k] != null).map(([k, u]) => r.also[k] + u).join(', ')}</p>` : ''}</section>` : '';
};
function recipeView(id, r = recipe(id), on) {
  if (!r) return;
  if (cook?.id !== id || on) cook = { id, r, k: 1, did: new Set(), on: on || today() };
  const web = !id, mine = !!D('recipes')[id], pic = foodPic({ id, ...r }), planned = id && mealOf(cook.on, 'dinner')?.recipe === id;
  open(esc(r.title), `<div class="dish ${pic ? '' : 'plain'}">${img(pic)}<div>${r.stars ? `<p class="rated">${stars(r)} from ${r.votes.toLocaleString()} ratings on ${esc(site(r))}</p>` : ''}<p>${r.minutes ? mins(r.minutes) + ', ' : ''}${r.makes ? `makes ${esc(scale(r.makes, cook.k))}` : `serves ${Math.round(r.serves * cook.k * 10) / 10}`}</p><div class="row tight">${[.5, 1, 2, 3].map(k => `<button class="chip" aria-pressed="${cook.k === k}" data-act="scale" data-k="${k}">${k === .5 ? 'Half' : k + 'x'}</button>`).join('')}</div>${web || planned ? '' : `<button class="btn big go" data-act="tonight" data-id="${esc(id)}" data-date="${cook.on}">Have it ${nightName(cook.on)}</button>`}${planned ? `<button class="btn" data-act="mealform" data-date="${cook.on}">Pick something else</button>` : ''}</div></div>
${facts(r)}
<div class="cols"><div><h3>Ingredients</h3>${r.ingredients.map(i => `<div class="item">${esc(scale(i, cook.k))}</div>`).join('')}<button class="btn" style="margin-top:12px" data-act="shoprecipe">Add to shopping list</button></div>
<div class="stack"><h3>Steps</h3>${r.steps.map((s, i) => { const t = s.match(/(\d+)(?: more)? (minute|hour)/); return `<button class="step ${cook.did.has(i) ? 'did' : ''}" data-act="step" data-i="${i}"><b>${i + 1}</b><span>${esc(s)}</span></button><div class="row tight">${t ? `<button class="btn" data-act="steptimer" data-s="${t[1] * (t[2] === 'hour' ? 3600 : 60)}" data-label="${esc(r.title)}">${icon.timer}${t[1]} ${t[2]}${t[1] > 1 ? 's' : ''}</button>` : ''}</div>`; }).join('') || '<p class="soft">This one has no steps saved.</p>'}</div></div>
<div class="row" style="margin-top:20px">${web ? '<button class="btn go" data-act="keeprecipe">Save to our cookbook</button>' : ''}${mine ? `<button class="btn" data-act="editrecipe" data-id="${esc(id)}">Edit</button><button class="btn end" data-act="delrecipe" data-id="${esc(id)}">Delete</button>` : ''}${!kiosk && /^https?:\/\//.test(r.source) ? `<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(r.source)}">Original page</a>` : ''}</div>`, true);
}
// A link from any app or website. Sharing often adds words around it, so find the link in whatever was pasted.
async function getLink(text, f) {
  const url = text.match(/https?:\/\/[^\s<>"']+/i)?.[0] || (/^[\w-]+(\.[\w-]+)+\/\S*$/.test(text.trim()) ? 'https://' + text.trim() : ''), b = $('.btn', f), was = b.textContent, line = $('#i-say');
  const tell = m => { if (line?.isConnected) { line.hidden = false; line.textContent = m; } else toast(m); };
  if (!url) return tell("That isn't a link. A link starts with https://");
  b.disabled = true; b.textContent = 'Wait'; tell('Getting the recipe. This can take a few seconds.');
  try { const { id } = await post('/api/import', { url }); S = await get('/api/state'); shelf = 'mine'; mealsView = 'book'; $('#rq') && ($('#rq').value = ''); draw(); recipeView(id); toast('Saved. Find it under Ours.'); }
  catch (e) { tell(`It didn't save. ${e.message || "The Pi didn't answer. Are you on the home Wi-Fi?"}`); }
  finally { b.disabled = false; b.textContent = was; }
}
function recipeForm(r = {}) {
  open(r.id ? 'Edit recipe' : 'Add a recipe', `${r.id ? '' : `<form class="adder" data-form="import"><input id="i-url" inputmode="url" autocapitalize="off" autocomplete="off" required aria-label="Recipe link" placeholder="Paste a recipe link"><button class="btn go">Get it</button></form><p id="i-say" role="status" hidden></p><h3 style="margin:18px 0 10px">Or type it in</h3>`}
<form class="stack" data-form="recipe" data-id="${esc(r.id)}"><label>Name<input id="n-title" required value="${esc(r.title)}"></label><div class="two"><label>Minutes<input id="n-min" type="number" min="0" value="${esc(r.minutes)}"></label><label>Serves<input id="n-serves" type="number" min="1" value="${esc(r.serves || 4)}"></label></div>
<label>Ingredients, one on each line<textarea id="n-ing" rows="6" required>${esc(r.ingredients?.join('\n'))}</textarea></label><label>Steps, one on each line<textarea id="n-steps" rows="6">${esc(r.steps?.join('\n'))}</textarea></label><button class="btn go">Save</button></form>`);
}

// first time: meet the family
const START = [['Make your bed', 'morning', 1], ['Brush teeth', 'morning', 1], ['Clear your plate', 'afternoon', 1], ['Read for 20 minutes', 'afternoon', 2], ['Tidy your room', 'evening', 2], ['Brush teeth before bed', 'evening', 1], ['Say prayers', 'evening', 1]];
// What kids can usually do on their own, or nearly, at each age.
const AGES = [
  ['3 to 4', [['Get dressed', 'morning', 1], ['Brush teeth', 'morning', 1], ['Dirty clothes in the hamper', 'afternoon', 1], ['Put your shoes away', 'afternoon', 1], ['Pick up your room', 'evening', 1], ['Say prayers', 'evening', 1]]],
  ['5 to 6', [['Make your bed', 'morning', 1], ['Get dressed', 'morning', 1], ['Brush teeth', 'morning', 1], ['Set the table', 'afternoon', 1], ['Clear your plate', 'afternoon', 1], ['Pick up your room', 'evening', 2], ['Say prayers', 'evening', 1]]],
  ['7 to 9', [['Make your bed', 'morning', 1], ['Brush teeth', 'morning', 1], ['Read for 20 minutes', 'afternoon', 2], ['Wipe the table after dinner', 'afternoon', 1], ['Put away your clean clothes', 'afternoon', 2], ['Pick up your room', 'evening', 2], ['Say prayers', 'evening', 1]]],
  ['10 and up', [['Make your bed', 'morning', 1], ['Read for 20 minutes', 'afternoon', 2], ['Load the dishwasher', 'afternoon', 2], ['Take out the trash', 'afternoon', 2], ['Pick up your room', 'evening', 2], ['Say prayers', 'evening', 1]]]
];
const agesView = () => open('Chores by age', `<form class="stack" data-form="ages">${people().filter(p => p.kid).map(p => `<div class="row">${face(p)}<h3 style="flex:1">${esc(p.name)}</h3><div class="chips">${AGES.map(([a], i) => chip('age-' + p.id, i, a, false, null, 'one')).join('')}</div></div>`).join('') || '<p>Add the kids in Settings first.</p>'}
<p class="soft">This replaces the chores of each child you pick an age for. You can change any chore afterward.</p><button class="btn go">Fill in the chores</button></form>`);
let crew = [{ kid: false }, { kid: false }, { kid: true }, { kid: true }];
function keepCrew() { $$('[data-crew]', dlg).forEach((el, i) => { crew[i].name = $('input', el).value; crew[i].kid = $('[type=checkbox]', el).checked; }); }
function setup() {
  crew.forEach((c, i) => { c.color ??= COLORS[i % 8]; });
  const was = { f: $('#w-family')?.value, t: $('#w-town')?.value, s: $('#w-start')?.checked ?? true };
  open('Who lives here?', `<form class="stack" data-form="setup">${crew.map((c, i) => `<div class="row" data-crew style="flex-wrap:nowrap"><button type="button" data-act="crewbuddy" data-i="${i}" aria-label="Change color">${mark(c.name || (c.kid ? 'D' : i ? 'M' : 'D'), c.color)}</button><input id="w-n${i}" aria-label="Name" placeholder="${c.kid ? 'Daughter' : i ? 'Mom' : 'Dad'}" value="${esc(c.name)}"><label class="tog"><input type="checkbox" ${c.kid ? 'checked' : ''}>Kid</label></div>`).join('')}
<p class="soft">Tap a square to change its color. Leave extra names blank.</p><button type="button" class="btn" data-act="crewadd">${icon.plus}Another person</button><div class="two"><label>Family name<input id="w-family" value="${esc(was.f)}"></label><label>Town, State<input id="w-town" value="${esc(was.t)}"></label></div>
<label class="tog"><input type="checkbox" id="w-start" ${was.s ? 'checked' : ''}>Start the kids off with some everyday chores</label><button class="btn go">Let's go</button></form>`, false);
}

// ---------- what buttons do ----------
const act = {
  gather: () => gather(0), gstep: d => gather(+d.n), gend: () => gather(-1), answered: async d => { await patch('items', d.id, { done: true, doneAt: Date.now() / 1000 }); gather(2); },
  tab: d => go(d.tab), zoom: d => { zoom = +d.n; draw(); }, sheet: d => { sheet = d.k; tock = 0; draw(); if (!totals[sheet] && (sheet === 'snow' || sheet === 'rain')) getTotals(); }, alerts: alertsOpen, askopen: () => open('Ask ' + name(), askBar()), close: () => dlg.close(),
  undo: async () => { if (undoOps) await write(...undoOps); $('#toast').hidden = true; },
  hide: () => { hide = hide >= 4 ? 0 : hide + 1; draw(); }, peek: (d, el) => el.classList.remove('gap'),
  kid: d => { kidAt = d.id; dlg.close(); go('kid'); }, style: d => styleView(d.id), wear: d => patch('people', d.id, { [d.k]: d.v }),
  newnote: noteForm, note: d => noteView(d.id), delnote: async d => { dlg.close(); await write({ op: 'delete', col: 'notes', id: d.id }); }, tick: d => tick(d.id, d.p, today()), pick: d => pick(d.id), cheered: nextCheer, raceform: raceForm, townform: () => open('Change town', `<form class="stack" data-form="town"><label>Town and state, or ZIP code<input id="wx-town" required autocomplete="off" placeholder="${esc(cfg().town)}"></label><p class="late" id="wx-no"></p><div class="row"><button class="btn go big">Save</button></div></form>`), teamform: teamForm, delteam: async () => { dlg.close(); await patch('settings', 'main', { team: null }); },
  race: async d => { dlg.close(); go('chores'); play([523, 784], .15); const now = Date.now() / 1000; await write({ op: 'set', col: 'timers', data: { label: 'Race the clock', race: true, by: me, base: doneOn(today()), need: people().reduce((n, p) => n + dueToday(p.id), 0), start: now, end: now + d.m * 60 } }); },
  event: d => { const e = D('events')[d.id]; if (e) eventForm({ id: d.id, ...e }, d.on); }, newevent: d => eventForm({ date: d.date, who: d.who ? [d.who] : [] }),
  skip: async (d, el) => { const f = el.closest('form').dataset, e = D('events')[f.id]; dlg.close(); await patch('events', f.id, { skip: [...(e.skip || []), f.on] }); toast('Skipped for that day', [{ op: 'set', col: 'events', id: f.id, data: e }]); },
  delevent: (d, el) => { const id = el.closest('form').dataset.id; dlg.close(); del('events', id, 'Event'); },
  move: d => { const n = +d.n; if (!n) cal.at = today(); else if (cal.mode === 'week') cal.at = plus(cal.at, 7 * n); else { const x = day(cal.at.slice(0, 8) + '01'); x.setMonth(x.getMonth() + n); cal.at = ymd(x); } draw(); },
  mode: () => { cal.mode = cal.mode === 'month' ? 'week' : 'month'; draw(); }, who: d => { cal.who = d.id; draw(); }, day: d => dayView(d.date),
  ages: agesView, newchore: () => choreForm(), chore: d => choreForm({ id: d.id, ...D('chores')[d.id] }),
  delchore: (d, el) => { const id = el.closest('form').dataset.id; dlg.close(); del('chores', id, 'Chore'); },
  allchores: () => open('All chores', list('chores').sort((a, b) => a.title.localeCompare(b.title)).map(c => `<div class="item"><button class="t" data-act="chore" data-id="${esc(c.id)}">${esc(c.title)}${dots(c.who)}</button>${c.pay ? `<span class="soft">${bucks(c.pay)}</span>` : ''}</div>`).join('') || '<p>No chores yet.</p>', false, act.allchores),
  kind: d => { cal.kind = cal.kind === d.k ? '' : d.k; draw(); }, newhomework: d => homeworkForm(d.id), newgoal: d => goalForm(null, d.p), goal: d => { const g = D('goals')[d.id]; goalForm({ id: d.id, ...g }, g.person); }, delgoal: d => { dlg.close(); del('goals', d.id, 'Goal'); }, money: d => moneyView(d.id),
  delmoney: d => { const old = D('money')[d.id]; return patch('money', d.id, { cents: 0 }).then(() => toast('Removed', [{ op: 'set', col: 'money', id: d.id, data: old }])); },
  buy: async d => { const g = D('goals')[d.id], { ids } = await write({ op: 'set', col: 'money', data: { person: g.person, cents: -g.cents, note: g.title, date: today() } }, { op: 'delete', col: 'goals', id: d.id }); toast(`${g.title} is paid for.`, [{ op: 'delete', col: 'money', id: ids[0] }, { op: 'set', col: 'goals', id: d.id, data: g }]); },
  person: d => personForm(d.id ? { id: d.id, ...D('people')[d.id] } : {}),
  delperson: (d, el) => { const id = el.closest('form').dataset.id; dlg.close(); del('people', id, D('people')[id].name); },
  crewadd: () => { keepCrew(); crew.push({ kid: true }); setup(); },
  crewbuddy: d => { keepCrew(); const c = crew[d.i]; c.color = COLORS[(COLORS.indexOf(c.color) + 1) % 8]; setup(); },
  mv: d => { mealsView = d.v; draw(); }, week: d => { week = plus(week, +d.n); draw(); }, meal: d => { const m = mealOf(d.date, d.slot); const id = d.slot === 'dinner' && (m ? m.recipe : d.idea); id && recipe(id) ? recipeView(id, recipe(id), d.date) : mealForm(d.date, d.slot); }, mealform: d => mealForm(d.date, 'dinner'),
  spin: d => spin(d.date), vote: d => vote(d.date), cast: d => cast(+d.i), shelf: d => { shelf = d.k; draw(); $('.shelf').scrollLeft = 0; }, slide: d => { const e = $('.shelf'); e.scrollBy({ left: d.n * Math.max(250, e.clientWidth - 250), behavior: 'smooth' }); },
  setmeal: d => { dlg.close(); return patch('meals', d.date, { [d.slot]: { title: recipe(d.id).title, recipe: d.id } }); }, clearmeal: d => { dlg.close(); return patch('meals', d.date, { [d.slot]: null }); },
  tonight: d => { const on = d.date || today(); dlg.close(); toast(`${recipe(d.id).title} ${on === today() ? 'tonight' : 'on ' + nightName(on)}.`); return patch('meals', on, { dinner: { title: recipe(d.id).title, recipe: d.id } }); },
  fill: async d => {
    const all = [...list('recipes'), ...dinners()], week = Array.from({ length: 7 }, (_, i) => plus(d.date, i)), used = new Set(Array.from({ length: 21 }, (_, i) => mealOf(plus(d.date, i - 14), 'dinner')?.title));
    let pool = all.filter(r => !used.has(r.title)).sort(() => Math.random() - .5);
    const empty = week.filter(x => x >= today() && !mealOf(x, 'dinner')), before = empty.map(x => D('meals')[x] ? { op: 'set', col: 'meals', id: x, data: D('meals')[x] } : { op: 'delete', col: 'meals', id: x });
    if (!empty.length) return toast('Every dinner is already planned.');
    await write(...empty.map(x => { if (!pool.length) pool = [...all]; const i = Math.max(0, pool.findIndex(r => [0, 6].includes(day(x).getDay()) || r.minutes <= 45)), r = pool.splice(i, 1)[0]; return { op: 'merge', col: 'meals', id: x, data: { dinner: { title: r.title, recipe: r.id } } }; }));
    toast(`Planned ${empty.length} dinner${empty.length === 1 ? '' : 's'}. Tap one to change it.`, before);
  },
  shop: d => { const r = Array.from({ length: 7 }, (_, i) => plus(d.date, i)).filter(x => x >= today()).flatMap(x => Object.values(D('meals')[x] || {})).map(m => recipe(m.recipe)).filter(Boolean); return r.length ? shop(r.flatMap(x => x.ingredients)) : toast('Plan some meals with recipes first.'); },
  shoprecipe: () => shop(cook.r.ingredients.map(i => scale(i, cook.k))),
  recipe: d => recipeView(d.id, recipe(d.id), d.date), scale: d => { cook.k = +d.k; recipeView(cook.id, cook.r); }, step: d => { const i = +d.i; cook.did.has(i) ? cook.did.delete(i) : cook.did.add(i); dlg.querySelectorAll('.step')[i].classList.toggle('did'); },
  steptimer: d => timer(+d.s, d.label), stoptimer: d => write({ op: 'delete', col: 'timers', id: d.id }),
  newrecipe: () => recipeForm(), editrecipe: d => recipeForm({ id: d.id, ...D('recipes')[d.id] }), delrecipe: d => { dlg.close(); del('recipes', d.id, 'Recipe'); },
  webrecipe: d => { cook = null; recipeView('', found[d.i]); }, keeprecipe: async () => { const { ids } = await write({ op: 'set', col: 'recipes', data: cook.r }); toast('Saved to our cookbook'); recipeView(ids[0], cook.r); },
  check: async d => { const i = D('items')[d.id]; await patch('items', d.id, { done: !i.done, doneAt: i.done ? null : Date.now() / 1000 }); }, delitem: d => del('items', d.id, D('items')[d.id].text),
  cleardone: async d => { const it = list('items').filter(i => i.list === d.list && i.done); await write(...it.map(i => ({ op: 'delete', col: 'items', id: i.id }))); toast(`Cleared ${it.length}`, it.map(({ id, ...data }) => ({ op: 'set', col: 'items', id, data }))); },
  feed: () => open('Add a calendar', `<form class="stack" data-form="feed"><label>Name<input id="f-name" required placeholder="Mom's calendar"></label><label>Whose is it?</label>${whoChips([])}<label>Private calendar link<input id="f-url" required placeholder="https://calendar.google.com/..."></label>
<p><b>Google:</b> on a computer, open Google Calendar, then Settings, pick the calendar, and copy "Secret address in iCal format".</p><p><b>Apple:</b> share the calendar as a public calendar and copy the link.</p><p><b>Outlook:</b> Settings, Shared calendars, Publish a calendar, and copy the ICS link.</p><p class="soft">It's easiest to do this from a phone or computer, where you can paste. The link stays on your Pi. Events only come in; change them in the original app.</p><button class="btn go">Add</button></form>`),
  delfeed: async d => { if (d.sure) { dlg.close(); await write({ op: 'delete', col: 'feeds', id: d.id }); } else open('Remove this calendar?', `<p>${esc(D('feeds')[d.id].name)} will disappear from the hub. The original calendar isn't touched.</p><div class="row" style="margin-top:18px"><button class="btn go" data-act="delfeed" data-sure="1" data-id="${esc(d.id)}">Remove</button><button class="btn" data-act="close">Keep it</button></div>`); },
  nokey: async () => { await post('/api/key', {}); S.hasKey = false; draw(); },
  photos: () => open('Photos', `<div class="book">${list('photos').map(p => `<div class="rec"><img src="/photos/${esc(p.file)}" alt="" loading="lazy" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px"><button class="btn" data-act="delphoto" data-id="${esc(p.id)}">Delete</button></div>`).join('') || '<p>No photos yet.</p>'}</div>`, true, act.photos),
  delphoto: async (d, el) => { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'Tap again to delete'; return; } await write({ op: 'delete', col: 'photos', id: d.id }); },
  look: d => patch('settings', 'main', { look: d.v }), big: d => patch('settings', 'main', { pic: d.v }),
  frame: () => frame(true),
  update: async (d, el) => { el.disabled = true; el.textContent = 'Checking...'; try { const r = await post('/api/update', {}); if (r.updated) { newer.now = true; return toast('Updating. The screen will be back in a few seconds.'); } toast('You already have the latest version.'); } catch { toast("That didn't work. Is the internet up?"); } draw(); },
  joke: () => { const [q, a] = S.fun.jokes[Math.floor(Math.random() * S.fun.jokes.length)]; bubble(q, 9000); setTimeout(() => bubble(a, 7000), 4500); },
  story: d => ask(`Tell a gentle bedtime story, about two minutes long, starring ${D('people')[d.id].name}, with a kind lesson that fits our faith.`)
};
let found = [];
async function upload(path, blob) { const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: blob }), j = await r.json(); if (!r.ok) throw Error(j.error); return j; }
const forms = {
  note: async () => { const from = chosen('from')[0], text = val('n-text'); if (!from) return toast('Tap who it is from.'); dlg.close(); await write({ op: 'set', col: 'notes', data: { from, text, at: Date.now() } }); toast("It's up on the wall."); },
  homework: () => { const who = chosen('hw')[0], text = val('h-text'); if (!who) return toast('Tap whose homework it is.'); dlg.close(); return write({ op: 'set', col: 'items', data: { list: 'homework', who, text, due: val('h-due') || null, done: false, at: Date.now() / 1000 } }); },
  team: () => { const team = { title: val('t-title'), n: +val('t-n'), from: today(), base: doneOn(today()) }; dlg.close(); return patch('settings', 'main', { team }); },
  goal: f => { const data = { person: f.dataset.p, title: val('g-title'), cents: Math.round(val('g-cost') * 100) }; dlg.close(); return write({ op: 'set', col: 'goals', ...(f.dataset.id && { id: f.dataset.id }), data }); },
  money: async f => { const d = +chosen('dir')[0], data = { person: f.dataset.id, cents: d * Math.round(val('m-amt') * 100), note: val('m-note') || (d > 0 ? 'Added' : 'Spent'), date: today() }; $('#m-amt').value = $('#m-note').value = ''; document.activeElement?.blur(); await write({ op: 'set', col: 'money', data }); },
  allowance: async f => { const id = f.dataset.id, allowance = Math.round(val('a-amt') * 100) || 0, payday = +val('a-day'); document.activeElement?.blur(); await patch('people', id, { allowance, payday, payFrom: today() }); toast(allowance ? `${bucks(allowance)} every ${DAYS[payday]}` : 'Allowance is off.'); },
  ask: () => { const t = val('ask'); if (!t) return; $('#ask').value = ''; $('#ask').blur(); if (dlg.open) dlg.close(); return ask(t); },
  event: f => { const id = f.dataset.id, start = val('e-start'), end = $('#e-enddate').value; const data = { ...(D('events')[id] || {}), title: val('e-title'), who: chosen('who'), date: val('e-date'), endDate: end > val('e-date') ? end : null, start: start || null, end: start && val('e-end') || null, repeat: val('e-repeat'), until: val('e-until') || null, place: val('e-place'), kind: chosen('kind')[0] || '', notes: val('e-notes'), countdown: $('#e-count').checked }; dlg.close(); return id ? put('events', id, data) : write({ op: 'set', col: 'events', data }); },
  chore: f => { const data = { title: val('c-title'), who: chosen('who'), days: chosen('days').map(Number), when: chosen('when')[0] || 'morning', stars: 1, pay: +chosen('pay')[0] || 0 }; if (!data.who.length) return toast('Pick who does this chore.'); if (!data.days.length) return toast('Pick at least one day.'); dlg.close(); return write({ op: 'set', col: 'chores', ...(f.dataset.id && { id: f.dataset.id }), data }); },
  ages: async () => {
    const picks = people().filter(p => p.kid).map(p => [p.id, chosen('age-' + p.id)[0]]).filter(([, a]) => a != null);
    if (!picks.length) return toast('Tap an age for at least one child.');
    const ids = picks.map(([p]) => p), all = [0, 1, 2, 3, 4, 5, 6], key = c => [c.title, c.when, c.stars].join('|'), want = new Map(), ops = [], back = [], t = Date.now().toString(36);
    for (const [p, a] of picks) for (const [title, when, stars] of AGES[a][1]) { const c = { title, when, stars }; (want.get(key(c)) || want.set(key(c), { ...c, who: [] }).get(key(c))).who.push(p); }
    for (const { id, ...c } of list('chores')) {
      const w = (c.days || all).length === 7 && want.get(key(c)), who = [...(c.who || []).filter(p => !ids.includes(p)), ...(w ? w.who : [])];
      if (w) want.delete(key(c));
      if (who.join() === (c.who || []).join()) continue;
      ops.push(who.length ? { op: 'merge', col: 'chores', id, data: { who } } : { op: 'delete', col: 'chores', id }); back.push({ op: 'set', col: 'chores', id, data: c });
    }
    [...want.values()].forEach((c, i) => { const id = `a${t}${i}`; ops.push({ op: 'set', col: 'chores', id, data: { ...c, days: all } }); back.push({ op: 'delete', col: 'chores', id }); });
    dlg.close(); await write(...ops); toast('Chores are set.', back);
  },
  person: f => { const id = f.dataset.id, data = { ...(D('people')[id] || { order: Date.now() }), name: val('p-name'), color: chosen('color')[0], kid: $('#p-kid').checked }; dlg.close(); return write({ op: 'set', col: 'people', ...(id && { id }), data }); },
  meal: f => { const t = val('m-title'); dlg.close(); return patch('meals', f.dataset.date, { [f.dataset.slot]: { title: t, recipe: '' } }); },
  item: async f => { const i = $('input', f), t = i.value.trim(); if (!t) return; i.value = ''; await write(...(f.dataset.list === 'shopping' ? t.split(',') : [t]).map(x => x.trim()).filter(x => x && !list('items').some(o => o.list === f.dataset.list && !o.done && o.text.toLowerCase() === x.toLowerCase())).map((x, n) => ({ op: 'set', col: 'items', data: { list: f.dataset.list, text: x[0].toUpperCase() + x.slice(1), done: false, at: Date.now() / 1000 + n / 1000 } }))); },
  town: async () => { const town = val('wx-town'); if (!town) return; toast('Looking for ' + town); let p; try { p = await post('/api/town', { town }); } catch (e) { if ($('#wx-no')) $('#wx-no').textContent = e.message; throw e; } if (dlg.open) dlg.close(); wx = null; alerts = []; toast('Weather is set to ' + p.town); await weather(); draw(); },
  settings: async () => {
    const w = val('s-assistant').split(/\s+/)[0] || 'Maverick';
    await patch('settings', 'main', { family: val('s-family'), creed: val('s-creed'), assistant: w[0].toUpperCase() + w.slice(1), diet: val('s-diet'), off: val('s-off'), on: val('s-on'), holidays: $('#s-holidays').checked, ampm: !$('#s-24').checked, quiet: !$('#s-sound').checked });
    events = {}; draw();
    toast('Saved');
  },
  key: async () => { const { hasKey } = await post('/api/key', { key: val('s-key') }); $('#s-key').value = ''; S.hasKey = hasKey; toast('Connected to Claude'); draw(); },
  feed: async () => { await post('/api/feed', { name: val('f-name'), url: val('f-url'), who: chosen('who') }); dlg.close(); },
  recipe: async f => { const lines = id => val(id).split('\n').map(x => x.trim()).filter(Boolean), id = f.dataset.id; const data = { ...(D('recipes')[id] || {}), title: val('n-title'), minutes: +val('n-min') || 0, serves: +val('n-serves') || 4, ingredients: lines('n-ing'), steps: lines('n-steps') }; const { ids } = await write({ op: 'set', col: 'recipes', ...(id && { id }), data }); cook = null; recipeView(ids[0], data); },
  import: f => getLink(val('i-url'), f),
  findrecipe: async f => {
    if (/https?:\/\//i.test(val('rq'))) return getLink(val('rq'), f);
    const q = val('rq'); if (!q) return;
    const words = q.toLowerCase().split(/\s+/), mine = [...list('recipes'), ...S.book].filter(r => words.every(w => (r.title + r.ingredients.join()).toLowerCase().includes(w)));
    $('#rq').blur();
    found = await get('/api/recipes?q=' + encodeURIComponent(q)).catch(() => null);
    const offline = !found; found ??= [];
    open(`Recipes for "${esc(q)}"`, `<div class="book">${mine.map(r => food(r, 'recipe', `data-id="${esc(r.id)}"`, 'In our cookbook')).join('')}${found.map((r, i) => food(r, 'webrecipe', `data-i="${i}"`, 'From TheMealDB')).join('')}</div>${offline ? "<p style='margin-top:16px'>I couldn't search online just now. Try again in a minute.</p>" : mine.length + found.length ? '' : '<p>Nothing found. Try a simpler word, or paste a link from a recipe website.</p>'}${S.hasKey ? `<button class="btn go" style="margin-top:18px" data-act="askrecipe" data-q="${esc(q)}">Have ${esc(name())} write one</button>` : ''}`, true);
  },
  setup: async () => {
    keepCrew();
    const who = crew.filter(c => c.name?.trim()); if (!who.length) return toast('Add at least one name.');
    const t = Date.now().toString(36), ops = who.map((c, i) => ({ op: 'set', col: 'people', id: `p${t}${i}`, data: { name: c.name.trim(), color: c.color, kid: c.kid, order: i } })), kids = ops.filter(o => o.data.kid).map(o => o.id), town = val('w-town');
    ops.push({ op: 'merge', col: 'settings', id: 'main', data: { family: val('w-family'), ready: true } });
    if (kids.length && $('#w-start').checked) {
      START.forEach(([title, when, n], i) => ops.push({ op: 'set', col: 'chores', id: `c${t}${i}`, data: { title, when, stars: n, who: kids, days: [0, 1, 2, 3, 4, 5, 6] } }));
    }
    await write(...ops); dlg.close();
    if (town) await post('/api/town', { town }).then(weather);
  }
};
act.askrecipe = d => ask(`Write and save a family-friendly recipe for ${d.q}.`);
// At the store you need what to buy, not how to chop it. Can sizes stay.
const toBuy = l => { let was; do { was = l; l = l.replace(/\s*\((?!\s*[\d.]+[\s-]*(oz|ounce|lb))[^()]*\)/gi, ''); } while (l !== was); return l.replace(/\*/g, '').trim(); };
async function shop(lines) {
  const have = new Map(list('items').filter(i => i.list === 'shopping' && !i.done).map(i => [plain(i.text).toLowerCase(), i])), seen = new Map();
  for (const l of lines.map(toBuy)) { const k = plain(l).toLowerCase(); if (!k || /^(.*\bwater|(each |pinch of |pinch )?(cooking |kosher |table |sea )?salt.*|(black )?pepper)$/.test(k) || have.has(k)) continue; seen.has(k) ? seen.get(k).push(l.replace(plain(l), '').replace(/,.*$/, '').trim() || '1') : seen.set(k, [l]); }
  if (!seen.size) return toast("It's all on the list already.");
  const text = a => a[0] + (a.length > 1 ? ` (plus ${a.slice(1).join(', ')})` : '');
  const { ids } = await write(...[...seen.values()].map((a, n) => ({ op: 'set', col: 'items', data: { list: 'shopping', text: text(a), done: false, at: Date.now() / 1000 + n / 1000 } })));
  toast(`Added ${seen.size} things to the shopping list`, ids.map(id => ({ op: 'delete', col: 'items', id })));
}
const timer = (s, label = '') => write({ op: 'set', col: 'timers', data: { label, start: Date.now() / 1000, end: Date.now() / 1000 + s } });

document.addEventListener('click', async e => {
  const c = e.target.closest('[data-chip]');
  if (c) { if (c.dataset.type === 'one') $$(`[data-chip="${c.dataset.chip}"]`, dlg).forEach(x => x.setAttribute('aria-pressed', x === c)); else c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true'); return; }
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) try { await act[b.dataset.act](b.dataset, b); } catch (x) { toast(x.message || "That didn't work."); }
});
document.addEventListener('submit', async e => { e.preventDefault(); $('#kb').hidden = true; try { await forms[e.target.dataset.form](e.target); } catch (x) { toast(x.message || "That didn't work."); } });
document.addEventListener('focusout', () => setTimeout(() => { if (draw.later) { draw.later = false; draw(); } }, 250));
document.addEventListener('change', async e => {
  const who = e.target.dataset.for; if (e.target.id !== 'photo' && !who) return;
  const files = [...e.target.files]; let n = 0;
  for (const f of files) try {
    toast(`Adding photo ${n + 1} of ${files.length}`);
    const img = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1920 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .86));
    const { id } = await upload('/api/photo', blob); n++; if (who) await patch('people', who, { photo: id });
  } catch { /* skip files that aren't pictures */ }
  toast(n === files.length ? `Added ${n} photo${n === 1 ? '' : 's'}` : `Added ${n} of ${files.length}. The others couldn't be read.`);
});

// ---------- the helper ----------
function bubble(text, ms = 9000) { const b = $('#bubble'); b.textContent = text; b.hidden = false; clearTimeout(bubble.t); if (ms) bubble.t = setTimeout(() => b.hidden = true, ms); }
async function ask(text) { bubble('Thinking...', 0); try { const r = await post('/api/ask', { text }); result(r); } catch (e) { bubble(e.message || "I can't reach the Pi."); } }
async function result(r) {
  bubble(r.say, Math.max(6000, r.say.length * 80));
  wake();
  if (r.show === 'gather') return gather(0);
  if (r.show && r.show !== tab) { if (dlg.open && r.show !== 'photos') dlg.close(); r.show === 'photos' ? frame(true) : go(r.show); }
  if (r.recipe) { if (!recipe(r.recipe)) S = await get('/api/state'); recipeView(r.recipe); }
}

// ---------- gather: the Word, a talk, and prayer, one screen at a time ----------
const TALK = ['Where do we need this today?', 'Who do we know that needs to hear this?', 'What would it look like to live this tomorrow?', 'When has God done this for our family?', 'What is the hardest part of this to believe?'];
const nights = () => Object.values(D('days')).filter(d => d.gathered).length;
function gather(n) {
  const g = $('#gather'), v = S.verse, i = Math.round(day(today()) / 864e5), p = praying();
  if (n < 0) { g.hidden = true; return; }
  if (dlg.open) dlg.close();
  document.activeElement?.blur(); $('#kb').hidden = true;
  touched = Date.now();
  if (n === 4) patch('days', today(), { gathered: true }).then(() => { if (!g.hidden && gather.n === 4) $('#gcount').textContent = count(); });
  const count = () => { const c = nights(); return c > 1 ? `This family has gathered ${c} times.` : 'The first of many.'; };
  const [title, body, read] = [
    ['The Word', `<blockquote class="${v.text.length > 110 ? 'long' : ''}">${esc(v.text)}</blockquote><p>${esc(v.ref)}</p>`, `${v.text} ${v.ref}`],
    ['Talk', `<blockquote>${TALK[i % TALK.length]}</blockquote><p class="also">${esc(S.fun.questions[i % S.fun.questions.length])}</p>`],
    ['Who we pray for', p.length ? `<div class="plist">${p.slice(0, 6).map(x => `<div><span>${esc(x.text)}</span><button class="btn" data-act="answered" data-id="${esc(x.id)}">Answered</button></div>`).join('')}</div>${p.length > 6 ? `<p>And ${p.length - 6} more on the list.</p>` : ''}` : '<blockquote>Who needs prayer tonight?</blockquote><p class="also">Go around the room. Each person names one.</p>'],
    ['Pray together', `<blockquote class="prayer">${esc(S.prayers.lords)}</blockquote><p>Matthew 6:9-13</p>`, S.prayers.lords],
    ['', `<blockquote>${esc(creed())}</blockquote><p id="gcount">${count()}</p>`]
  ][gather.n = n];
  g.style.backgroundImage = `url(img/${VIEWS[[0, 4, 1, 3, 5][n]][0]}.jpg)`;
  g.innerHTML = `<header><span>${title}</span><button class="btn icon" data-act="gend" aria-label="Close">${icon.x}</button></header><div class="gbody">${body}</div>
<footer><div class="gbar" aria-label="Part ${n + 1} of 5">${[0, 1, 2, 3, 4].map(x => `<i class="${x <= n ? 'on' : ''}"></i>`).join('')}</div>${n ? `<button class="btn" data-act="gstep" data-n="${n - 1}">Back</button>` : ''}<button class="btn go" data-act="${n < 4 ? 'gstep' : 'gend'}" data-n="${n + 1}">${n < 4 ? 'Next' : 'Amen'}</button></footer>`;
  g.hidden = false;
}

// ---------- timers ----------
let audio;
// A soft bell for each note, one after another.
function play(notes, gap, loud = .2) {
  if (cfg().quiet) return;
  try {
    audio ??= new AudioContext(); audio.resume();
    notes.forEach((hz, i) => [[1, loud], [2.01, loud / 4]].forEach(([m, v]) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * gap; o.frequency.value = hz * m; o.connect(g).connect(audio.destination); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .9); o.start(t); o.stop(t + .95); }));
  } catch { /* no sound here */ }
}
function beep() {
  try { audio ??= new AudioContext(); audio.resume(); [0, .18, .36].forEach((t, i) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = [784, 988, 1175][i]; o.connect(g).connect(audio.destination); g.gain.setValueAtTime(.25, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + t + .3); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .32); }); } catch { /* no sound here */ }
}
function timers() {
  const now = Date.now() / 1000, race = list('timers').find(x => x.race && !raced.has(x.id));
  if (race) { const s = Math.max(0, Math.ceil(race.end - now)); if ($('#race')) { $('#race').textContent = clock(s); $('#race').className = s <= 10 ? 'hurry' : ''; } if (s && s <= 5 && timers.s !== s && kiosk) play([440], 0, .12); timers.s = s; if (!s) endRace(race); }
  const t = list('timers').filter(x => !(x.race && (tab === 'chores' || x.end <= now)) && x.end > now - 600).sort((a, b) => a.end - b.end);
  const html = t.map(x => { const s = Math.max(0, Math.ceil(x.end - now)); return `<div class="tm ${s ? '' : 'ring'}"><small>${esc(x.label || 'Timer')}</small>${s ? `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : 'Time!'}<button class="btn icon" data-act="stoptimer" data-id="${esc(x.id)}" aria-label="Stop timer">${icon.x}</button></div>`; }).join('');
  if (timers.html !== html) $('#timers').innerHTML = timers.html = html;
  if (t.some(x => x.end <= now)) { wake(); if (Math.floor(now) % 2 === 0) beep(); }
}

// ---------- quiet screen: photos by day, a dim clock at night ----------
let touched = Date.now(), shot = 0;
const asleep = () => { const n = new Date(), t = `${pad(n.getHours())}:${pad(n.getMinutes())}`, off = cfg().off || '21:30', on = cfg().on || '06:30'; return off > on ? t >= off || t < on : t >= off && t < on; };
function frame(on) {
  const f = $('#frame'); if (!on) { f.hidden = true; return; }
  if (dlg.open) dlg.close();
  if (tab === 'kid') go('today');
  const dark = asleep() && Date.now() - touched > 6e4, ph = list('photos'), n = new Date(), next = between(today(), today()).find(e => e.start && e.start > `${pad(n.getHours())}:${pad(n.getMinutes())}`);
  const p = !dark && ph.length ? ph[shot % ph.length] : null, [v, at] = VIEWS[shot++ % VIEWS.length], vs = S.verse;
  f.className = dark ? 'dark' : p ? 'pic' : '';
  f.style.background = dark || p ? '' : `#000 url(img/${v}.jpg) ${at}/cover`;
  f.innerHTML = `${p ? `<img src="/photos/${esc(p.file)}" alt="">` : ''}<div class="over"><div><div class="clock">${clockText(n)}</div>${dark ? '' : `${esc(n.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))}${wx ? `, ${wx.now}°` : ''}${next ? `<br>${esc(next.title)} at ${clockTime(next.start)}` : ''}`}</div>${dark || p ? '' : `<div class="fverse ${vs.text.length > 110 ? 'long' : ''}">${esc(vs.text)}<small>${esc(vs.ref)}</small></div>`}</div>`;
  f.hidden = false;
}
function wake() { touched = Date.now(); if (!$('#frame').hidden) frame(false); }
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, e => { const covered = !$('#frame').hidden; wake(); if (covered) { e.preventDefault(); e.stopPropagation(); swallow = Date.now(); } }, true);
let swallow = 0;
addEventListener('click', e => { if (Date.now() - swallow < 600) { swallow = 0; e.stopPropagation(); e.preventDefault(); } }, true);

// ---------- on-screen keyboard for the wall ----------
let shift = true, sym = false, field = null;
function keys() {
  const rows = sym ? ['1234567890', '-/:;()$&@', '.,?!\'"%+='] : ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  $('#kb').innerHTML = rows.map((r, i) => `<div>${i === 2 ? `<button class="w" data-k="shift">${sym ? '' : shift ? 'ABC' : 'abc'}</button>` : ''}${[...r].map(k => `<button data-k="${esc(k)}">${esc(shift && !sym ? k.toUpperCase() : k)}</button>`).join('')}${i === 2 ? '<button class="w" data-k="back">Delete</button>' : ''}</div>`).join('') + `<div><button class="w" data-k="sym">${sym ? 'abc' : '123'}</button><button data-k=",">,</button><button class="sp" data-k=" " aria-label="Space"></button><button class="w" data-k="enter">${field?.tagName === 'TEXTAREA' ? 'New line' : 'Enter'}</button><button class="w" data-k="hide">Hide</button></div>`;
}
if (kiosk) {
  document.documentElement.style.cursor = 'default';
  let lower; document.addEventListener('focusin', e => { const t = e.target; clearTimeout(lower); if (t.matches('textarea,input:not([type=checkbox]):not([type=date]):not([type=time]):not([type=file])')) { field = t; shift = !t.value && t.type !== 'password' && t.type !== 'url'; sym = t.type === 'number'; keys(); $('#kb').hidden = false; setTimeout(() => t.scrollIntoView({ block: 'center' }), 60); } else if (!t.closest('#kb')) lower = setTimeout(() => $('#kb').hidden = true, 350); }); // after the tap lands, so the button doesn't move out from under it
  $('#kb').addEventListener('pointerdown', e => {
    e.preventDefault(); const k = e.target.closest('[data-k]')?.dataset.k; if (k == null || !field) return;
    const put = s => { if (field.type === 'number') field.value += s; else field.setRangeText(s, field.selectionStart, field.selectionEnd, 'end'); field.dispatchEvent(new Event('input', { bubbles: true })); };
    if (k === 'shift') shift = !shift; else if (k === 'sym') sym = !sym; else if (k === 'hide') { field.blur(); $('#kb').hidden = true; return; }
    else if (k === 'enter') { if (field.tagName === 'TEXTAREA') put('\n'); else field.form?.requestSubmit(); return; }
    else if (k === 'back') { if (field.type === 'number') field.value = field.value.slice(0, -1); else { const a = field.selectionStart, b = field.selectionEnd; if (b) field.setRangeText('', a === b ? a - 1 : a, b, 'end'); } }
    else { put(shift && !sym ? k.toUpperCase() : k); shift = false; }
    keys();
  });
}

// ---------- picking a time, a day or a choice by touch, instead of the browser's tiny mouse-sized lists ----------
let dial = null;
const picks = 'input[type=time],input[type=date],select';
function openDial(el) {
  const box = $('#dial'), kind = el.tagName === 'SELECT' ? 'select' : el.type, [h, m] = (el.value || '').split(':').map(Number);
  dial = { el, kind, h: kind === 'time' && el.value ? (ampm() ? h % 12 || 12 : h) : null, m: m || 0, pm: kind === 'time' && el.value ? h > 11 : null, at: kind === 'date' ? (el.value || today()).slice(0, 8) + '01' : '' };
  dial.title = [...(el.closest('label')?.childNodes || [])].find(n => n.nodeType === 3)?.textContent.trim() || 'Choose';
  $('#kb').hidden = true; document.activeElement?.blur?.();
  drawDial(); box.showModal();
}
function drawDial() {
  const d = dial, b = (k, v, text, on, cls = '') => `<button type="button" class="${cls}" data-dial="${k}" data-v="${esc(v)}" aria-pressed="${!!on}">${text}</button>`;
  let body;
  if (d.kind === 'select') body = `<div class="opts">${[...d.el.options].map(o => b('opt', o.value, esc(o.text), o.value === d.el.value)).join('')}</div>`;
  else if (d.kind === 'time' && !ampm()) body = `<p class="read">${d.h === null ? 'Tap the hour' : `${pad(d.h)}:${pad(d.m)}`}</p><p class="part">Hour</p><div class="six6 all">${Array.from({ length: 24 }, (_, i) => b('h', i, pad(i), d.h === i)).join('')}</div>
<p class="part">Minutes</p><div class="six6">${Array.from({ length: 12 }, (_, i) => b('m', i * 5, ':' + pad(i * 5), d.h !== null && d.m === i * 5)).join('')}</div>`;
  else if (d.kind === 'time') {
    const now = d.h ? `${d.h}:${pad(d.m)} ${d.pm === null ? '' : d.pm ? 'PM' : 'AM'}` : 'Tap the hour';
    body = `<p class="read">${now}</p><p class="part">Hour</p><div class="six6">${Array.from({ length: 12 }, (_, i) => b('h', i + 1, i + 1, d.h === i + 1)).join('')}</div>
<p class="part">Minutes</p><div class="six6">${Array.from({ length: 12 }, (_, i) => b('m', i * 5, ':' + pad(i * 5), d.h && d.m === i * 5)).join('')}</div><div class="two" style="margin-top:14px">${b('pm', '', 'AM', d.pm === false)}${b('pm', '1', 'PM', d.pm === true)}</div>`;
  } else {
    const first = day(d.at), end = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    body = `<div class="row"><button type="button" class="btn icon" data-dial="month" data-v="-1" aria-label="Earlier month">${icon.left}</button><h3 style="margin:auto">${fmt(d.at, { month: 'long', year: 'numeric' })}</h3><button type="button" class="btn icon" data-dial="month" data-v="1" aria-label="Later month">${icon.right}</button></div>
<div class="seven">${DOW.map(x => `<b>${x}</b>`).join('')}${'<span></span>'.repeat(first.getDay())}${Array.from({ length: end }, (_, i) => { const v = d.at.slice(0, 8) + pad(i + 1); return b('date', v, i + 1, v === d.el.value, v === today() ? 'today' : ''); }).join('')}</div>`;
  }
  $('#dial').innerHTML = `<div class="dhead"><h2>${esc(d.title)}</h2><button type="button" class="btn icon" data-dial="shut" aria-label="Close">${icon.x}</button></div>${body}<div class="row" style="margin-top:18px">${d.kind === 'time' ? `<button type="button" class="btn go big" data-dial="done" ${d.h === null ? 'disabled' : ''}>Done</button>` : ''}${d.kind !== 'select' && !d.el.required && !/^s-/.test(d.el.id) ? '<button type="button" class="btn end" data-dial="none">Leave it blank</button>' : ''}</div>`;
}
function setDial(v) { dial.el.value = v; for (const t of ['input', 'change']) dial.el.dispatchEvent(new Event(t, { bubbles: true })); $('#dial').close(); }
$('#dial').addEventListener('click', e => {
  const t = e.target.closest('[data-dial]'), d = dial; if (!t) { if (e.target === $('#dial')) $('#dial').close(); return; }
  const k = t.dataset.dial, v = t.dataset.v;
  if (k === 'shut') return $('#dial').close();
  if (k === 'opt' || k === 'date') return setDial(v);
  if (k === 'none') return setDial('');
  if (k === 'done') return setDial(`${pad(ampm() ? d.h % 12 + (d.pm ? 12 : 0) : d.h)}:${pad(d.m)}`);
  if (k === 'h') { d.h = +v; if (d.pm === null) d.pm = d.h < 7 || d.h === 12; } // four o'clock is nearly always the afternoon
  if (k === 'm') d.m = +v;
  if (k === 'pm') d.pm = !!v;
  if (k === 'month') { const n = day(d.at); n.setMonth(n.getMonth() + +v); d.at = ymd(n); }
  drawDial();
});
if (kiosk) {
  document.addEventListener('mousedown', e => { if (e.target.closest?.(picks)) e.preventDefault(); }, true);
  document.addEventListener('click', e => { const el = e.target.closest?.(picks) || e.target.closest?.('label')?.querySelector(picks); if (el && !e.target.closest('button')) { e.preventDefault(); if (!$('#dial').open) openDial(el); } }, true);
}

// ---------- slide with a finger ----------
// Many touchscreens tell the Pi they are a mouse, and a mouse can't drag a page. So on the wall we do it: anything that scrolls follows the finger.
if (kiosk) {
  let d = null, slid = false, glide = 0;
  const scroller = (el, x) => { for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) { const c = getComputedStyle(el); if (/auto|scroll/.test(x ? c.overflowX : c.overflowY) && (x ? el.scrollWidth > el.clientWidth + 1 : el.scrollHeight > el.clientHeight + 1)) return el; if (el.tagName === 'DIALOG') return null; } return x ? null : document.scrollingElement; };
  const stop = () => { cancelAnimationFrame(glide); glide = 0; };
  addEventListener('dragstart', e => e.preventDefault());
  addEventListener('pointerdown', e => {
    stop(); slid = false; d = null;
    if (e.pointerType === 'touch' || e.button || e.target.closest('input:not([data-dial]),textarea,select')) return;
    d = { el: e.target, x: e.clientX, y: e.clientY, at: e.timeStamp, v: 0 };
  }, true);
  addEventListener('pointermove', e => {
    if (!d) return;
    if (!e.buttons) { d = null; return; }
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
      d.side = Math.abs(dx) > Math.abs(dy); d.on = scroller(d.el, d.side);
      if (!d.on) { d = null; return; }
      slid = true; d.on.style.scrollSnapType = 'none';
    }
    const by = d.side ? dx : dy, t = Math.max(1, e.timeStamp - d.at);
    d.on[d.side ? 'scrollLeft' : 'scrollTop'] -= by;
    d.v = d.v * .4 + by / t * .6; d.x = e.clientX; d.y = e.clientY; d.at = e.timeStamp;
  }, true);
  const end = e => {
    if (!d?.on) { d = null; return; }
    const { on, side } = d; let v = e.timeStamp - d.at > 80 ? 0 : d.v, last = performance.now(); d = null;
    const roll = t => { const ms = Math.min(40, t - last); last = t; on[side ? 'scrollLeft' : 'scrollTop'] -= v * ms; v *= Math.exp(-ms / 260); if (Math.abs(v) > .03) glide = requestAnimationFrame(roll); else on.style.scrollSnapType = ''; };
    glide = requestAnimationFrame(roll);
  };
  addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  addEventListener('click', e => { if (slid) { slid = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true); // letting go after a slide is not a tap
}

// ---------- start ----------
const weather = () => { getAlerts(); if (totals.snow || totals.rain) getTotals(); return get('/api/weather').then(w => { wx = w; draw(); }).catch(() => { }); };
const getAlerts = () => get('/api/alerts').then(a => { const was = JSON.stringify(alerts); alerts = a.alerts; if (was !== JSON.stringify(alerts)) draw(); }).catch(() => { });
let drawSoon;
function onChange(changes) {
  for (const c of changes) c.data ? D(c.col)[c.id] = c.col === 'people' ? freshen(c.data) : c.data : delete D(c.col)[c.id];
  if (changes.some(c => ['events', 'feeds', 'settings'].includes(c.col))) refreshCalendar();
  clearTimeout(drawSoon);
  drawSoon = setTimeout(() => { draw(); timers(); if (live && !(document.activeElement?.closest('#dlg') && document.activeElement.value)) { const y = dlg.scrollTop; live(); dlg.scrollTop = y; } }, 30);
}
// A new version waits until nobody is in the middle of something, so half-typed words and open recipes aren't lost.
const newer = { ready: false, now: false, touched: Date.now() };
for (const t of ['pointerdown', 'keydown', 'input', 'wheel']) document.addEventListener(t, () => newer.touched = Date.now(), { capture: true, passive: true });
setInterval(() => { const q = Date.now() - newer.touched; if (newer.ready && !list('timers').some(t => t.end > Date.now() / 1000) && q > (dlg.open ? 36e5 : 6e4)) location.reload(); }, 5000);
async function refresh() { const was = S?.version; S = await get('/api/state'); Object.values(D('people')).forEach(freshen); if (was && was !== S.version) newer.ready = true; if (newer.now && newer.ready) return location.reload(); refreshCalendar(); draw(); if (!Object.keys(D('people')).length && !cfg().ready && !dlg.open) setup(); }
function connect() {
  const es = new EventSource('/api/live');
  let first = true;
  es.onopen = () => { if (!first) refresh().catch(() => { }); first = false; };
  es.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.type === 'change') onChange(m.changes);
    if (m.type === 'calendar') refreshCalendar();
    if (m.type === 'home') window.homeChanged?.();
    if (m.type === 'book') { clearTimeout(newBook); newBook = setTimeout(() => get('/api/state').then(s => { S.book = s.book; if (tab === 'today' || tab === 'meals') draw(); }).catch(() => { }), 4000); }
  };
}
(async function start() {
  try { await refresh(); } catch { $('#main').innerHTML = '<section class="card"><h2>Waking up...</h2><p>Waiting for the Pi. This page will load by itself.</p></section>'; setTimeout(start, 2500); return; }
  const h = location.hash.slice(1); if (views[h] && h !== 'kid') go(h);
  weather(); connect(); timers();
  setInterval(() => { timers(); sky(); }, 1000);
  setInterval(weather, 6e5);
  setInterval(() => { if (!wx && cfg().town) weather(); }, 60000);
  setInterval(playRadar, 400);
  setInterval(getAlerts, 3e5);
  setInterval(() => { if (S.today !== today()) { hide = 0; events = {}; week = cal.at = today(); refresh().catch(() => { }); } }, 20000);
  if (kiosk) setInterval(() => { const quiet = Date.now() - touched; if (dlg.open && cook && $('.step', dlg) && quiet < 36e5) return; if (!$('#gather').hidden) { if (quiet < 36e5) return; gather(-1); } if (list('timers').length) return; if (quiet > (asleep() ? 6e4 : 3e5)) { frame(true); if (quiet > 36e5 && tab !== 'today') go('today'); } }, 15000);
})();
document.addEventListener('scroll', e => { if (e.target.classList?.contains('shelf')) e.target.parentElement.classList.toggle('moved', e.target.scrollLeft > 20); }, true);
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (views[h] && h !== 'kid') go(h); });
