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

const LANE_C = { era: 'lead', people: 'word', rulers: 'sky', world: 'sand', israel: 'forge', judah: 'father', prophets: 'pray', empires: 'bro', promise: 'ach', events: 'memory', church: 'word' };
const ERA_C = ['forge', 'father', 'lead', 'bro', 'ach', 'pray', 'forge', 'memory', 'lead', 'ach', 'word', 'bro'];
const JUMPS = [['Abraham', -2091], ['Egypt', -1876], ['Exodus', -1446], ['Judges', -1300], ['David', -1010], ['Elijah', -860], ['Isaiah', -720], ['Exile', -586], ['Return', -538], ['Silent years', -300], ['Jesus', 30], ['Paul', 55], ['Church', 400], ['Reformation', 1517], ['Today', 2026]];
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
    <p class="lead" style="margin-top:8px">From Adam to Abraham to Jesus to you, with world history running alongside. Drag the chart and the line in the middle shows everything happening at that moment. Tap anything to read it in Scripture.</p>
  </section>
  <div class="seg tl-seg" role="tablist"><a href="#timeline-adam" role="tab" aria-selected="${part === 'adam'}" aria-pressed="${part === 'adam'}">Adam to Joseph</a><a href="#timeline" role="tab" aria-selected="${part === 'story'}" aria-pressed="${part === 'story'}">Abraham to today</a></div>
  <div id="tlBody"></div>
  <p class="faint tl-note">${part === 'adam' ? 'Ages from Genesis 5 and 11 (the traditional Hebrew text). The Greek Old Testament gives some different numbers, and genealogies can skip generations.' : 'Dates before about 1000 BC are approximate. This chart follows a traditional early-Exodus chronology (1446 BC) and Edwin Thiele’s dates for the kings. Scholars differ, especially on early dates.'} ${FLAGS.contentReviewed ? '' : 'Original FORGED52 chart, a draft awaiting pastoral review. Scripture is the authority.'}</p>`;
  paintIcons(main);
  (part === 'adam' ? genealogy : story)($('#tlBody'), T);
}

function zoomBar() { return `<div class="tl-zoom"><button class="btn ghost sm" type="button" id="tlFull">${icon('maximize')}Full screen</button><span class="grow"></span><button class="iconbtn" type="button" data-z="-1" aria-label="Zoom out">${icon('minus')}</button><span class="faint">Zoom</span><button class="iconbtn" type="button" data-z="1" aria-label="Zoom in">${icon('plus')}</button></div>`; }
function wireFull(el) {
  const b = el.querySelector('#tlFull'); if (!b) return;
  b.onclick = async () => {
    const on = !document.body.classList.contains('tl-full'); document.body.classList.toggle('tl-full', on);
    b.innerHTML = `${icon(on ? 'minimize' : 'maximize')}${on ? 'Exit full screen' : 'Full screen'}`; paintIcons(b);
    try { if (on) { await document.documentElement.requestFullscreen?.(); await screen.orientation?.lock?.('landscape'); } else if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* not supported: the in-page full view still works */ }
  };
}
// The "moment" line: a fixed line in the middle of the chart. Scroll, and the panel shows what was happening then.
function wireMoment(el, yearAt, fill, fmt = yrs) {
  const sc = el.querySelector('.tl-scroll'), out = el.querySelector('.tl-moment'), bub = el.querySelector('.tl-now b'); let last = null, raf = 0;
  const run = () => { raf = 0; const c = sc.scrollLeft + sc.clientWidth / 2; const y = Math.round(yearAt(c)); if (y === last) return; last = y; bub.textContent = fmt(y); fill(out, y, yearAt(c - 18), yearAt(c + 18)); };
  sc.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(run); }, { passive: true }); run();
}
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
      let rep = ''; for (let rx = x(g.b) + 420; rx < x(g.d) - 160; rx += 420) rep += `<text class="tl-lbl in" x="${rx}" y="${y + 13}">${esc(g.n)}</text>`;
      s += `<g class="tl-hit" data-g="${i}" tabindex="0" role="button" aria-label="${esc(g.n)}, lived ${g.life} years"><rect class="tl-bar g${i % 6}" x="${x(g.b)}" y="${y}" width="${Math.max(4, w)}" height="${ROW - 12}" rx="6"/><text class="tl-lbl ${fits ? 'in' : ''}" x="${fits ? x(g.b) + 8 : x(g.d) + 6}" y="${y + 13}">${esc(lbl)}</text>${rep}</g>`;
    });
    el.innerHTML = `${zoomBar()}<div class="tl-wrap"><div class="tl-scroll"><svg class="tl-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lifespans from Adam to Joseph">${s}</svg></div><div class="tl-now" aria-hidden="true"><b></b></div></div>
      <div class="tl-moment" aria-live="polite"></div>
      <div class="section"><div class="section-h"><h2 class="h3">Did you know?</h2></div><div class="list">${T.facts.map((f, i) => `<button class="li" type="button" data-f="${i}" style="width:100%;text-align:left">${icon('sparkles')}<span class="grow">${esc(f.t)}</span>${icon('chevron-right')}</button>`).join('')}</div></div>`;
    paintIcons(el);
    const sc = el.querySelector('.tl-scroll'); sc.scrollLeft = midYear != null ? midYear * zoom - sc.clientWidth / 2 : x(874) - sc.clientWidth / 2;
    wireZoom(el, (m) => draw(m)); wireFull(el);
    wireMoment(el, (px) => Math.max(0, Math.min(2400, (px - LEFT) / k)), (out, y) => {
      const alive = G.filter((g) => g.b <= y && g.d >= y);
      out.innerHTML = `<div class="tl-m-h"><span class="eyebrow c">Year ${y} after creation</span><span class="faint">${y >= 1656 && y <= 1657 ? 'The Flood' : alive.length + ' alive'}</span></div>${alive.length ? `<div class="tl-m-row">${alive.map((g) => `<button class="tl-chip" type="button" data-g="${G.indexOf(g)}"><b>${esc(g.n)}</b> age ${y - g.b}</button>`).join('')}</div>` : '<p class="faint">Scroll to see who was alive.</p>'}`;
      out.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => openGen(+b.dataset.g));
    }, (y) => `Year ${y}`);
    const openGen = (i) => {
      const g = G[i]; const with_ = G.filter((o) => o !== g && o.b < g.d && o.d > g.b).map((o) => o.n);
      detail(g.n, `Born year ${g.b} after creation · lived ${g.life} years`, g.note, g.refs, `${g.f ? `<p class="muted" style="margin-top:8px">Son of ${esc(g.f)}, born when his father was ${g.b - G.find((o) => o.n === g.f).b}.</p>` : ''}<p class="muted" style="margin-top:8px"><b>Alive at the same time as:</b> ${esc(with_.join(', '))}</p>`);
    };
    el.querySelectorAll('svg [data-g]').forEach((b) => { const open = () => openGen(+b.dataset.g); b.onclick = open; b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }; });
    el.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { const f = T.facts[+b.dataset.f]; detail('Did you know?', '', f.t, f.refs); });
  };
  draw(null);
}

// ---------- Part 2: Abraham to today ----------
// Piecewise scale: Abraham to 50 BC, then the life of Jesus and the apostles zoomed in, then church history compressed.
const SEGS = [[-2200, -50, 1.25], [-50, 100, 5], [100, 2030, 0.45]];
function scale(z) {
  const L = 12, segs = []; let px = L;
  for (const [a, b, k] of SEGS) { segs.push([a, b, k * z, px]); px += (b - a) * k * z; }
  const x = (y) => { for (const [a, b, k, p] of segs) if (y <= b) return p + (Math.max(y, a) - a) * k; const [a, b, k, p] = segs[segs.length - 1]; return p + (b - a) * k; };
  const yearAt = (px2) => { for (const [a, b, k, p] of segs) if (px2 <= p + (b - a) * k) return a + Math.max(0, px2 - p) / k; return SEGS[SEGS.length - 1][1]; };
  return { x, yearAt, end: px };
}
const lbl = (it) => (it.ic ? it.ic + ' ' : '') + it.t;

function story(el, T) {
  const ROW = 30;
  const draw = (midYear) => {
    const { x, yearAt, end } = scale(zoom), W = Math.ceil(end) + 80;
    let yCur = 44, s = '', labels = '';
    const ticks = [];
    for (let y = -2200; y <= -100; y += 100) ticks.push(y);
    for (let y = -50; y <= 100; y += 10) ticks.push(y);
    for (let y = 200; y <= 2000; y += 100) ticks.push(y);
    s += `<rect class="tl-zoomband" x="${x(-50)}" y="0" width="${x(100) - x(-50)}" height="100%"/><text class="tl-tick strong" x="${x(-50) + 6}" y="32">🔍 THE DAYS OF JESUS AND THE APOSTLES, ZOOMED IN</text>`;
    for (const y of ticks) { const big = y % 500 === 0 || (y >= -50 && y <= 100 && y % 50 === 0) || y === 0; s += `<line class="tl-grid${big ? ' big' : ''}" x1="${x(y)}" x2="${x(y)}" y1="22" y2="100%"/><text class="tl-tick" x="${x(y) + 3}" y="16">${y < 0 ? -y + ' BC' : y === 0 ? 'BC | AD' : 'AD ' + y}</text>`; }
    for (const lane of T.lanes) {
      const its = T.items.filter((i) => i.l === lane.id).sort((a, b) => a.s - b.s);
      const rows = []; const placed = its.map((it) => {
        const x1 = x(it.s), x2 = Math.max(x(it.e), x1 + 6), lw = lbl(it).length * 6.4 + (it.ic ? 10 : 0) + 12, inside = x2 - x1 > lw, ext = inside ? x2 : x2 + lw;
        let r = rows.findIndex((e) => e + 8 < x1); if (r < 0) { r = rows.length; rows.push(0); } rows[r] = ext;
        return { it, x1, x2, r, inside };
      });
      const h = Math.max(1, rows.length) * ROW;
      s += `<rect class="tl-lane ${lane.id}" x="0" y="${yCur - 4}" width="${W}" height="${h + 24}"/>`;
      for (let lx = 12; lx < W - 200; lx += 700) labels += `<text class="tl-lane-t c-${LANE_C[lane.id]}" x="${lx}" y="${yCur + 10}">${esc(lane.t.toUpperCase())}</text>`;
      const top = yCur + 16;
      placed.forEach(({ it, x1, x2, r, inside }, idx) => {
        const y = top + r * ROW, cls = lane.id === 'era' ? `c-${ERA_C[idx % ERA_C.length]}` : it.j === 'good' ? 'good' : it.j === 'evil' ? 'evil' : `c-${LANE_C[lane.id]}`;
        const id = T.items.indexOf(it), point = it.s === it.e;
        s += `<g class="tl-hit" data-i="${id}" tabindex="0" role="button" aria-label="${esc(it.t)}, ${esc(span(it))}">${point ? `<circle class="tl-pt ${cls}" cx="${x1}" cy="${y + 9}" r="6"/>` : `<rect class="tl-bar ${cls}" x="${x1}" y="${y}" width="${x2 - x1}" height="${ROW - 10}" rx="6"/>`}<text class="tl-lbl ${inside ? 'in' : ''}" x="${inside ? x1 + 7 : (point ? x1 + 10 : x2 + 5)}" y="${y + 14}">${esc(lbl(it))}</text>${inside ? (() => { let r = ''; for (let rx = x1 + 520; rx < x2 - 200; rx += 520) r += `<text class="tl-lbl in" x="${rx}" y="${y + 14}">${esc(it.t)}</text>`; return r; })() : ''}</g>`;
      });
      yCur = top + h + 10;
    }
    const H = yCur + 10;
    el.innerHTML = `<div class="chips tl-jump" aria-label="Jump to">${JUMPS.map(([l, y]) => `<button class="chip" type="button" data-j="${y}">${esc(l)}</button>`).join('')}</div>
      ${zoomBar()}
      <div class="tl-key"><span><i class="good"></i>Did right in God’s eyes</span><span><i class="evil"></i>Did evil</span><span>Drag sideways · tap anything</span></div>
      <div class="tl-wrap"><div class="tl-scroll"><svg class="tl-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bible and world timeline from Abraham to today">${s}${labels}</svg></div><div class="tl-now" aria-hidden="true"><b></b></div></div>
      <div class="tl-moment" aria-live="polite"></div>
      <div class="section"><div class="section-h"><h2 class="h3">Did you know these overlapped?</h2></div><div class="list">${T.wfacts.map((f, i) => `<button class="li" type="button" data-wf="${i}" style="width:100%;text-align:left"><span class="tl-yr">${esc(yrs(f.y))}</span><span class="grow">${esc(f.t)}</span>${icon('chevron-right')}</button>`).join('')}</div></div>`;
    paintIcons(el);
    const sc = el.querySelector('.tl-scroll');
    const go = (y, smooth) => sc.scrollTo({ left: x(y) - sc.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto' });
    go(midYear ?? -2091);
    wireZoom(el, () => draw(Math.round(yearAt(sc.scrollLeft + sc.clientWidth / 2)))); wireFull(el);
    const openItem = (i) => {
      const it = T.items[i]; const lane = T.lanes.find((l) => l.id === it.l);
      const others = T.items.filter((o) => o !== it && o.l !== 'era' && o.s <= it.e + 2 && o.e >= it.s - 2).sort((a, b) => a.s - b.s);
      detail(`${it.ic ? it.ic + ' ' : ''}${it.t}`, `${lane.t} · ${span(it)}`, it.note, it.refs, `${it.j ? `<p class="muted" style="margin-top:8px">${it.j === 'good' ? 'Scripture says he did what was right in the eyes of the Lord.' : 'Scripture says he did evil in the eyes of the Lord.'}</p>` : ''}${others.length ? `<p class="muted" style="margin-top:8px"><b>Happening at the same time:</b> ${esc(others.slice(0, 14).map((o) => o.t).join(' · '))}</p>` : ''}`);
    };
    wireMoment(el, yearAt, (out, y, y0, y1) => {
      const by = T.lanes.map((l) => [l, T.items.filter((i) => i.l === l.id && i.s <= y1 && i.e >= y0)]).filter(([, a]) => a.length);
      out.innerHTML = `<div class="tl-m-h"><span class="eyebrow c">Around ${esc(y < 0 ? -y + ' BC' : 'AD ' + y)}</span><span class="faint">what was happening</span></div>${by.map(([l, a]) => `<div class="tl-m-lane"><span class="tl-m-t c-${LANE_C[l.id]}">${esc(l.t)}</span><div class="tl-m-row">${a.map((i) => `<button class="tl-chip ${i.j || ''}" type="button" data-i="${T.items.indexOf(i)}">${esc(lbl(i))}</button>`).join('')}</div></div>`).join('') || '<p class="faint">A quiet stretch. Keep scrolling.</p>'}`;
      out.querySelectorAll('[data-i]').forEach((b) => b.onclick = () => openItem(+b.dataset.i));
    });
    el.querySelectorAll('[data-j]').forEach((b) => b.onclick = () => go(+b.dataset.j, true));
    el.querySelectorAll('[data-wf]').forEach((b) => b.onclick = () => { const f = T.wfacts[+b.dataset.wf]; el.querySelector('.tl-wrap').scrollIntoView({ behavior: 'smooth', block: 'center' }); go(f.y, true); detail('Did you know?', yrs(f.y), f.t, f.refs); });
    el.querySelectorAll('svg [data-i]').forEach((b) => { const open = () => openItem(+b.dataset.i); b.onclick = open; b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }; });
  };
  draw(null);
}
