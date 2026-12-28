// BIBLE TIMELINE: a scrollable, tappable chart in the spirit of the old fold-out "synchronological" charts.
// Part 1: Adam to Joseph, lifespans from the ages in Genesis 5 and 11, with family-tree connectors.
// Part 2: Abraham to today, side by side: eras, people, kings of Israel and Judah, prophets, world powers,
// the promise of the Messiah, events and church history. Data: data/timeline.json (content/timeline).
// Routes: #timeline (Abraham to today), #timeline-adam
import { FLAGS } from '../config.js';
import { json } from '../core/bible.js';
import { P } from '../core/data.js';
import { $, esc, icon, paintIcons, sheet, sheetHead } from '../core/ui.js';
import { openReader } from './reader.js';

const LANE_C = { era: 'lead', people: 'word', israel: 'forge', judah: 'father', prophets: 'pray', empires: 'bro', promise: 'ach', events: 'memory', church: 'word' };
const ERA_C = ['forge', 'father', 'lead', 'bro', 'ach', 'pray', 'forge', 'memory', 'lead', 'ach', 'word', 'bro'];
const JUMPS = [['Patriarchs', -2166], ['Egypt', -1876], ['Exodus', -1446], ['Judges', -1406], ['Kings', -1050], ['Prophets', -880], ['Exile', -586], ['Return', -538], ['Jesus', -5], ['Church', 100], ['Today', 2026]];
let zoom = 1;

const yrs = (y) => (y < 0 ? `${-y} BC` : `AD ${y}`);
const span = (it) => `${it.ap ? 'About ' : ''}${it.s === it.e ? yrs(it.s) : `${yrs(it.s)} – ${it.e < 0 && it.s < 0 ? -it.e + ' BC' : yrs(it.e)}`}`;
const openRef = (r) => openReader({ chapters: [{ usfm: r.u, name: P.BOOKNAME[r.u], ch: r.c }], startV: r.a, title: `${P.BOOKNAME[r.u]} ${r.c}` });
const refBtns = (refs) => refs.length ? `<div class="refs" style="margin-top:12px">${refs.map((r, i) => `<button class="refbtn" type="button" data-r="${i}">${icon('book-open')}${esc(r.label)}</button>`).join('')}</div>` : '';
function detail(title, sub, note, refs, extra = '') {
  const s = sheet(`${sheetHead(title, sub)}${note ? `<p style="margin-top:6px;line-height:1.6">${esc(note)}</p>` : ''}${extra}${refBtns(refs)}`, { label: title });
  s.el.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => { s.close(); openRef(refs[+b.dataset.r]); });
}

export async function render(main, param = '') {
  const T = await json('data/timeline.json');
  const part = param === 'adam' ? 'adam' : 'story';
  main.innerHTML = `
  <div class="topbar"><a class="iconbtn" href="#study-bible-timeline" aria-label="Back">${icon('arrow-left')}</a><div class="eyebrow">Study</div><span></span></div>
  <section class="tl-hero rise">
    <div class="eyebrow c">Bible timeline</div>
    <h1 class="display">His story,<br>side by side.</h1>
    <p class="lead" style="margin-top:8px">From Adam to Abraham to Jesus to you. Scroll sideways, tap anything to read about it, and see who lived at the same time as who.</p>
  </section>
  <div class="seg tl-seg" role="tablist"><a href="#timeline-adam" role="tab" aria-selected="${part === 'adam'}" aria-pressed="${part === 'adam'}">Adam to Joseph</a><a href="#timeline" role="tab" aria-selected="${part === 'story'}" aria-pressed="${part === 'story'}">Abraham to today</a></div>
  <div id="tlBody"></div>
  <p class="faint tl-note">${part === 'adam' ? 'Ages from Genesis 5 and 11 (the traditional Hebrew text). The Greek Old Testament gives some different numbers, and genealogies can skip generations.' : 'Dates before about 1000 BC are approximate. This chart follows a traditional early-Exodus chronology (1446 BC) and Edwin Thiele’s dates for the kings. Scholars differ, especially on early dates.'} ${FLAGS.contentReviewed ? '' : 'Original FORGED52 chart, a draft awaiting pastoral review. Scripture is the authority.'}</p>`;
  paintIcons(main);
  (part === 'adam' ? genealogy : story)($('#tlBody'), T);
}

function zoomBar() { return `<div class="tl-zoom"><button class="iconbtn" type="button" data-z="-1" aria-label="Zoom out">${icon('minus')}</button><span class="faint">Zoom</span><button class="iconbtn" type="button" data-z="1" aria-label="Zoom in">${icon('plus')}</button></div>`; }
function wireZoom(el, redraw) { el.querySelectorAll('[data-z]').forEach((b) => b.onclick = () => { const sc = el.querySelector('.tl-scroll'); const mid = (sc.scrollLeft + sc.clientWidth / 2) / zoom; zoom = Math.min(3, Math.max(0.5, zoom * (+b.dataset.z > 0 ? 1.4 : 1 / 1.4))); redraw(mid); }); }

// ---------- Part 1: Adam to Joseph ----------
function genealogy(el, T) {
  const G = T.gen, ROW = 30, TOP = 46, LEFT = 10;
  const draw = (midYear) => {
    const k = 1.35 * zoom, W = LEFT + 2420 * k + 40, H = TOP + G.length * ROW + 20, x = (y) => LEFT + y * k;
    const row = Object.fromEntries(G.map((g, i) => [g.n, i]));
    let s = '';
    for (let y = 0; y <= 2400; y += 100) s += `<line class="tl-grid" x1="${x(y)}" x2="${x(y)}" y1="${TOP - 10}" y2="${H}"/><text class="tl-tick" x="${x(y) + 3}" y="${TOP - 16}">${y ? 'Year ' + y : 'Creation'}</text>`;
    s += `<rect class="tl-flood" x="${x(1656)}" y="${TOP - 10}" width="${Math.max(3, 1 * k)}" height="${H - TOP + 10}"/><text class="tl-mark" x="${x(1656) + 6}" y="${TOP + 4}">The Flood · year 1656</text>`;
    s += `<line class="tl-call" x1="${x(2083)}" x2="${x(2083)}" y1="${TOP - 10}" y2="${H}"/><text class="tl-mark" x="${x(2083) + 6}" y="${H - 6}">Abram called</text>`;
    G.forEach((g, i) => {
      const y = TOP + i * ROW + 6, w = (g.d - g.b) * k;
      if (g.f) { const py = TOP + row[g.f] * ROW + ROW / 2; s += `<path class="tl-link" d="M${x(g.b)} ${py} V${y + 9}"/><circle class="tl-dot" cx="${x(g.b)}" cy="${py}" r="3"/>`; }
      const lbl = `${g.n} · ${g.life}`; const fits = w > lbl.length * 6.6 + 14;
      s += `<g class="tl-hit" data-g="${i}" tabindex="0" role="button" aria-label="${esc(g.n)}, lived ${g.life} years"><rect class="tl-bar g${i % 6}" x="${x(g.b)}" y="${y}" width="${Math.max(4, w)}" height="${ROW - 12}" rx="6"/><text class="tl-lbl ${fits ? 'in' : ''}" x="${fits ? x(g.b) + 8 : x(g.d) + 6}" y="${y + 13}">${esc(lbl)}</text></g>`;
    });
    el.innerHTML = `${zoomBar()}<div class="tl-scroll"><svg class="tl-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lifespans from Adam to Joseph">${s}</svg></div>
      <div class="section"><div class="section-h"><h2 class="h3">Did you know?</h2></div><div class="list">${T.facts.map((f, i) => `<button class="li" type="button" data-f="${i}" style="width:100%;text-align:left">${icon('sparkles')}<span class="grow">${esc(f.t)}</span>${icon('chevron-right')}</button>`).join('')}</div></div>`;
    paintIcons(el);
    const sc = el.querySelector('.tl-scroll'); if (midYear != null) sc.scrollLeft = midYear * zoom - sc.clientWidth / 2;
    wireZoom(el, (m) => draw(m));
    el.querySelectorAll('[data-g]').forEach((b) => { const open = () => {
      const g = G[+b.dataset.g]; const with_ = G.filter((o) => o !== g && o.b < g.d && o.d > g.b).map((o) => o.n);
      detail(g.n, `Born year ${g.b} after creation · lived ${g.life} years`, g.note, g.refs, `${g.f ? `<p class="muted" style="margin-top:8px">Son of ${esc(g.f)}, born when his father was ${g.b - G.find((o) => o.n === g.f).b}.</p>` : ''}<p class="muted" style="margin-top:8px"><b>Alive at the same time as:</b> ${esc(with_.join(', '))}</p>`);
    }; b.onclick = open; b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }; });
    el.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { const f = T.facts[+b.dataset.f]; detail('Did you know?', '', f.t, f.refs); });
  };
  draw(null);
}

// ---------- Part 2: Abraham to today ----------
function story(el, T) {
  const A = -2200, MID = 100, Z = 2030, LEFT = 12, ROW = 30;
  const draw = (midPx) => {
    const k = 1.25 * zoom, k2 = k * 0.36;
    const x = (y) => LEFT + (y <= MID ? (y - A) * k : (MID - A) * k + (y - MID) * k2);
    const W = Math.ceil(x(Z)) + 60;
    let yCur = 34, s = '', labels = '';
    // axis
    for (let y = -2200; y <= MID; y += 100) s += `<line class="tl-grid" x1="${x(y)}" x2="${x(y)}" y1="22" y2="100%"/><text class="tl-tick" x="${x(y) + 3}" y="16">${y < 0 ? -y + ' BC' : y === 0 ? '' : 'AD ' + y}</text>`;
    for (let y = 300; y <= 2000; y += 200) s += `<line class="tl-grid" x1="${x(y)}" x2="${x(y)}" y1="22" y2="100%"/><text class="tl-tick" x="${x(y) + 3}" y="16">AD ${y}</text>`;
    s += `<text class="tl-tick strong" x="${x(MID) + 4}" y="30">↔ scale tightens after AD 100</text>`;
    for (const lane of T.lanes) {
      const its = T.items.filter((i) => i.l === lane.id).sort((a, b) => a.s - b.s);
      const rows = []; const placed = its.map((it) => {
        const x1 = x(it.s), x2 = Math.max(x(it.e), x1 + 6), lw = it.t.length * 6.4 + 12, inside = x2 - x1 > lw, ext = inside ? x2 : x2 + lw;
        let r = rows.findIndex((end) => end + 8 < x1); if (r < 0) { r = rows.length; rows.push(0); } rows[r] = ext;
        return { it, x1, x2, r, inside };
      });
      const h = Math.max(1, rows.length) * ROW;
      s += `<rect class="tl-lane" x="0" y="${yCur - 4}" width="${W}" height="${h + 24}"/>`;
      for (let lx = LEFT; lx < W - 200; lx += 900) labels += `<text class="tl-lane-t c-${LANE_C[lane.id]}" x="${lx}" y="${yCur + 10}">${esc(lane.t.toUpperCase())}</text>`;
      const top = yCur + 16;
      placed.forEach(({ it, x1, x2, r, inside }, idx) => {
        const y = top + r * ROW, cls = lane.id === 'era' ? `c-${ERA_C[idx % ERA_C.length]}` : it.j === 'good' ? 'good' : it.j === 'evil' ? 'evil' : `c-${LANE_C[lane.id]}`;
        const id = T.items.indexOf(it), point = it.s === it.e;
        s += `<g class="tl-hit" data-i="${id}" tabindex="0" role="button" aria-label="${esc(it.t)}, ${esc(span(it))}">${point ? `<circle class="tl-pt ${cls}" cx="${x1}" cy="${y + 9}" r="6"/>` : `<rect class="tl-bar ${cls}" x="${x1}" y="${y}" width="${x2 - x1}" height="${ROW - 10}" rx="6"/>`}<text class="tl-lbl ${inside ? 'in' : ''}" x="${inside ? x1 + 7 : (point ? x1 + 10 : x2 + 5)}" y="${y + 14}">${esc(it.t)}</text></g>`;
      });
      yCur = top + h + 10;
    }
    const H = yCur + 10;
    el.innerHTML = `<div class="chips tl-jump" aria-label="Jump to">${JUMPS.map(([l, y]) => `<button class="chip" type="button" data-j="${y}">${esc(l)}</button>`).join('')}</div>
      ${zoomBar()}
      <div class="tl-key"><span><i class="good"></i>Did right in God’s eyes</span><span><i class="evil"></i>Did evil</span></div>
      <div class="tl-scroll"><svg class="tl-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bible timeline from Abraham to today">${s}${labels}</svg></div>`;
    paintIcons(el);
    const sc = el.querySelector('.tl-scroll'); sc.scrollLeft = midPx != null ? midPx * zoom - sc.clientWidth / 2 : 0;
    wireZoom(el, (m) => draw(m));
    el.querySelectorAll('[data-j]').forEach((b) => b.onclick = () => sc.scrollTo({ left: x(+b.dataset.j) - 20, behavior: 'smooth' }));
    el.querySelectorAll('[data-i]').forEach((b) => { const open = () => {
      const it = T.items[+b.dataset.i]; const lane = T.lanes.find((l) => l.id === it.l);
      const same = it.l === 'people' || it.l === 'prophets' || it.l === 'judah' || it.l === 'israel' ? T.items.filter((o) => o !== it && ['people', 'prophets', 'judah', 'israel'].includes(o.l) && o.s <= it.e && o.e >= it.s && o.s !== o.e).map((o) => o.t) : [];
      detail(it.t, `${lane.t} · ${span(it)}`, it.note, it.refs, `${it.j ? `<p class="muted" style="margin-top:8px">${it.j === 'good' ? 'Scripture says he did what was right in the eyes of the Lord.' : 'Scripture says he did evil in the eyes of the Lord.'}</p>` : ''}${same.length ? `<p class="muted" style="margin-top:8px"><b>At the same time:</b> ${esc([...new Set(same)].slice(0, 12).join(', '))}</p>` : ''}`);
    }; b.onclick = open; b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }; });
  };
  draw(null);
}
