// BIBLE TIMELINE: one long cartoon chart, in the spirit of the old fold-out "synchronological" charts (original
// FORGED52 artwork and text). From Adam to today: the patriarchs' lives as wavy rivers, then Bible history, then the nations
// flowing side by side (Israel, Egypt, Babylon, Greece, Rome, Britain, France, China...), emperors, world events,
// church history and boxes of notes, laid out like the 1870s Adams chart but drawn fresh as a cartoon.
// A line in the middle shows everything happening at that moment. Data: data/timeline.json (content/timeline).
// Routes: #timeline, #timeline-adam (starts at Adam), #timeline-<year> (e.g. #timeline--221 for 221 BC)
import { FLAGS } from '../config.js';
import { json } from '../core/bible.js';
import { P } from '../core/data.js';
import { $, esc, icon, paintIcons, sheet, sheetHead } from '../core/ui.js';
import { openReader } from './reader.js';
import { ART } from './timeline-art.js';
import { story } from './timeline-story.js';

// Vintage print palette
const INK = '#1a1a1a';
const PAL = { red: '#ff6b5b', gold: '#ffc93c', green: '#6fd36f', blue: '#5cb8ff', pink: '#ff9ec4', tan: '#e7a86a', yellow: '#ffe45c', purple: '#b18cff', sky: '#7fd6ff', sand: '#ffd98a', olive: '#c6e06a' };
const CYCLE = ['red', 'gold', 'green', 'blue', 'pink', 'tan', 'yellow', 'purple', 'olive', 'sky'];
const LANE_P = { era: null, people: 'gold', rulers: 'sky', israel: 'red', judah: 'gold', prophets: 'green', promise: 'yellow', events: 'tan', world: 'sand', church: 'purple', emperors: 'pink' };
const BIBLE = ['people', 'prophets', 'israel', 'judah', 'rulers', 'promise', 'events'];
const GEN_DUP = new Set(['Abraham', 'Isaac', 'Jacob (Israel)', 'Joseph']); // already drawn as rivers
let zoom = 1;

const yrs = (y) => (y < 0 ? `${-y} BC` : `AD ${y}`);
const span = (it) => `${it.ap ? 'About ' : ''}${it.s === it.e ? yrs(it.s) : `${yrs(it.s)} – ${it.e < 0 && it.s < 0 ? -it.e + ' BC' : yrs(it.e)}`}`;
const openRef = (r) => openReader({ chapters: [{ usfm: r.u, name: P.BOOKNAME[r.u], ch: r.c }], startV: r.a, title: `${P.BOOKNAME[r.u]} ${r.c}` });
const refBtns = (refs) => refs?.length ? `<div class="refs" style="margin-top:12px">${refs.map((r, i) => `<button class="refbtn" type="button" data-r="${i}">${icon('book-open')}${esc(r.label)}</button>`).join('')}</div>` : '';
function detail(title, sub, note, refs, extra = '') {
  const s = sheet(`${sheetHead(title, sub)}${note ? `<p style="margin-top:6px;line-height:1.6">${esc(note)}</p>` : ''}${extra}${refBtns(refs)}`, { label: title });
  s.el.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => { s.close(); openRef(refs[+b.dataset.r]); });
}

export async function render(main, param = '') {
  const T = await json('data/timeline.json');
  main.innerHTML = `
  <div class="topbar"><a class="iconbtn" href="#study-bible-timeline" aria-label="Back">${icon('arrow-left')}</a><div class="eyebrow">Study</div><span></span></div>
  <section class="tl-hero rise">
    <div class="eyebrow c">The Bible timeline</div>
    <h1 class="display">6,000 years.<br>One story.</h1>
    <p class="lead" style="margin-top:8px">From Adam to today in 14 chapters. Scroll down the story, tap any picture to read it in Scripture, or open the big chart to see every nation side by side.</p>
  </section>
  <div class="ts-mode" role="tablist" aria-label="View"><button type="button" role="tab" data-mode="story">📖 Story</button><button type="button" role="tab" data-mode="chart">🗺️ Big chart</button></div>
  <div id="tlBody"></div>
  <p class="faint tl-note">Before Abraham, years are counted from Adam using the ages in Genesis 5 and 11 (genealogies can skip generations, and Christians differ on the age of the earth). Later dates follow a traditional early-Exodus chronology (1446 BC) and Edwin Thiele’s dates for the kings; dates before about 1000 BC are approximate and scholars differ. ${FLAGS.contentReviewed ? '' : 'Original FORGED52 chart and artwork, a draft awaiting pastoral review. Scripture is the authority.'}</p>`;
  paintIcons(main);
  const start = param === 'adam' ? 'adam' : /^-?\d+$/.test(param) ? +param : 'adam';
  const setMode = (m) => { if (m === 'story') document.body.classList.remove('tl-full'); try { localStorage.setItem('f52.tlmode', m); } catch {} main.querySelectorAll('[data-mode]').forEach((b) => { b.classList.toggle('on', b.dataset.mode === m); b.setAttribute('aria-selected', b.dataset.mode === m); }); chart($('#tlBody'), T, start, m); };
  main.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => setMode(b.dataset.mode));
  let saved = 'story'; try { saved = localStorage.getItem('f52.tlmode') || 'story'; } catch {}
  setMode(saved === 'chart' ? 'chart' : 'story');
}

function chart(el, T, start, mode) {
  const OFF = T.abraham.bc - T.abraham.am;             // the year of Adam on the BC scale
  const am = (a) => a + OFF;                             // years from Adam -> BC scale
  const G = T.gen.map((g) => ({ ...g, s: am(g.b), e: am(g.d) }));
  const FIRST = OFF - 40, LAST = 2030;
  const JUMPS = [['Adam', OFF], ['Methuselah', am(687)], ['Flood', am(1656)], ['Babel', am(1757)], ['Abraham', -2091], ['Joseph', -1880], ['Exodus', -1446], ['David', -1010], ['Elijah', -860], ['Isaiah', -720], ['Exile', -586], ['Esther', -480], ['Great Wall', -221], ['Jesus', 30], ['Paul', 55], ['Pompeii', 79], ['Rome falls', 476], ['Reformation', 1517], ['USA', 1776], ['Today', 2026]];
  const fmtYear = (y) => (y < T.abraham.bc ? `Year ${y - OFF} from Adam` : yrs(y));

  const openGen = (i) => { const g = G[i]; const with_ = G.filter((o) => o !== g && o.s < g.e && o.e > g.s).map((o) => o.n); detail(g.n, `Born year ${g.b} from Adam · lived ${g.life} years`, g.note, g.refs, `${g.f ? `<p class="muted" style="margin-top:8px">Son of ${esc(g.f)}, born when his father was ${g.b - G.find((o) => o.n === g.f).b}.</p>` : ''}<p class="muted" style="margin-top:8px"><b>Alive at the same time as:</b> ${esc(with_.join(', '))}</p>`); };
  const sameTime = (s, e, not) => [...T.items.filter((o) => o !== not && o.l !== 'era' && o.l !== 'empires' && o.s <= e + 2 && o.e >= s - 2).map((o) => o.t), ...T.nations.flatMap((n) => n.segs.filter((g) => g !== not && g.s <= e && g.e >= s).map((g) => `${n.t}: ${g.t}`))];
  const openItem = (i) => { const it = T.items[i]; const lane = T.lanes.find((l) => l.id === it.l); const o = sameTime(it.s, it.e, it); detail(`${it.ic ? it.ic + ' ' : ''}${it.t}`, `${lane.t} · ${span(it)}`, it.note, it.refs, `${it.j ? `<p class="muted" style="margin-top:8px">${it.j === 'good' ? 'Scripture says he did what was right in the eyes of the Lord.' : 'Scripture says he did evil in the eyes of the Lord.'}</p>` : ''}${o.length ? `<p class="muted" style="margin-top:8px"><b>At the same time:</b> ${esc(o.slice(0, 16).join(' · '))}</p>` : ''}`); };
  const openSeg = (id, k) => { const n = T.nations.find((q) => q.id === id), g = n.segs[k]; const o = sameTime(g.s, g.e, g).filter((t) => !t.startsWith(n.t + ':')); detail(`${n.t}: ${g.t}`, `${yrs(g.s)} – ${g.e >= 2030 ? 'today' : yrs(g.e)}`, g.note, [], o.length ? `<p class="muted" style="margin-top:8px"><b>At the same time:</b> ${esc(o.slice(0, 16).join(' · '))}</p>` : ''); };
  const openPic = (i) => { const p = T.pics[i]; const y = p.am ? am(p.y) : p.y; detail(p.t, fmtYear(y), '', p.refs, `<svg viewBox="0 0 80 64" width="240" height="192" class="tp-big">${ART[p.p] || ''}</svg>`); };
  if (mode === 'story') return story(el, T, { OFF, am, yrs, fmtYear, detail, openGen, openItem, openSeg, start });
  const draw = (midYear) => {
    const SEGS = [[FIRST, -2200, 0.62], [-2200, -50, 1.3], [-50, 100, 5], [100, 1400, 0.55], [1400, LAST, 1.7]];
    const segs = []; let px = 0;
    for (const [a, b, k] of SEGS) { segs.push([a, b, k * zoom, px]); px += (b - a) * k * zoom; }
    const x = (y) => { for (const [a, b, k, p] of segs) if (y <= b) return p + (Math.max(y, a) - a) * k; return px; };
    const yearAt = (q) => { for (const [a, b, k, p] of segs) if (q <= p + (b - a) * k) return a + Math.max(0, q - p) / k; return LAST; };
    const W = Math.ceil(px) + 60;
    const out = []; const over = []; let Y = 0;
    const lblW = (t, size = 11) => t.length * size * 0.56 + 10;
    const heading = (t, y, c = INK, minX = 8, maxX = W - 160) => { const w = t.length * 7.4 + 20; for (let lx = minX; lx < maxX; lx += 760) over.push(`<g class="tp-pill"><rect x="${lx + 2}" y="${y - 10}" width="${w}" height="17" rx="8.5" fill="${INK}"/><rect x="${lx}" y="${y - 12}" width="${w}" height="17" rx="8.5" fill="${c === INK ? '#fff' : '#ffe45c'}" stroke="${INK}" stroke-width="2"/><text class="tp-sec" x="${lx + 10}" y="${y + 1}">${esc(t.toUpperCase())}</text></g>`); };
    const rule = (y) => out.push(`<path d="M0 ${y}H${W}" stroke="${INK}" stroke-width="2" stroke-dasharray="10 6" opacity=".35"/>`);
    const pack = (list, gap = 8) => { const rows = []; return list.map((o) => { let r = rows.findIndex((e) => e + gap < o.x1); if (r < 0) { r = rows.length; rows.push(0); } rows[r] = o.ext; return { ...o, r }; }); };

    // axis ribbon
    const ticks = [];
    for (let a = 0; am(a) < -2166; a += 100) ticks.push([am(a), a === 0 ? 'YEARS FROM ADAM →' : a % 200 || a < 400 ? '' : String(a)]);
    for (let y = -2100; y <= -100; y += 100) ticks.push([y, `${-y} BC`]);
    for (let y = -50; y <= 100; y += 10) ticks.push([y, y < 0 ? `${-y} BC` : y === 0 ? 'BC | AD' : `AD ${y}`]);
    for (let y = 200; y <= 2000; y += y < 1400 ? 200 : 100) ticks.push([y, `AD ${y}`]);
    const axis = (y) => { out.push(`<rect x="0" y="${y}" width="${W}" height="20" fill="${INK}"/>`); ticks.forEach(([t, l]) => out.push(`<text class="tp-ax" x="${x(t) + 3}" y="${y + 14}">${l}</text>`)); };
    axis(0); Y = 26;

    // pictures and note cards share one band, each dropped into the highest free spot (like the crowded old charts)
    const PW = 74, PH = 60, CW = 196, CH = 98;
    const wrap = (t, n) => { const w = t.split(' '), L = ['']; w.forEach((q) => { if ((L[L.length - 1] + ' ' + q).trim().length > n) L.push(q); else L[L.length - 1] = (L[L.length - 1] + ' ' + q).trim(); }); return L; };
    const boxes = [
      ...T.pics.map((p, i) => { const cx = x(p.am ? am(p.y) : p.y), L = p.t.length > 18 ? wrap(p.t, 18).slice(0, 2) : [p.t], half = Math.max(PW / 2, ...L.map((l) => lblW(l, 10) / 2 - 4)); return { k: 'p', i, cx, L, x1: cx - half, x2: cx + half, h: L.length > 1 ? 90 : 80 }; }),
      ...(T.cards || []).map((c, i) => { const x1 = Math.max(8, x(c.am ? am(c.y) : c.y) - CW / 2); return { k: 'c', i, x1, x2: x1 + CW, h: CH + 8 }; }),
    ].sort((p, q) => p.x1 - q.x1);
    const placedB = [];
    const free = (x1, x2, y, h) => !placedB.some((o) => o.x1 < x2 - 2 && o.x2 > x1 + 2 && o.y < y + h && o.y + o.h > y);
    const DX = [0]; for (let d = 10; d <= 110; d += 10) DX.push(d, -d);
    boxes.forEach((bx) => {
      // try the top row first, sliding up to 110px sideways; then the next rows
      const levels = [0, ...new Set(placedB.map((o) => o.y + o.h))].sort((p, q) => p - q);
      let done = false;
      for (const y of levels) { for (const d of DX) { if (bx.x1 + d < 4 || !free(bx.x1 + d, bx.x2 + d, y, bx.h)) continue; bx.dx = d; bx.x1 += d; bx.x2 += d; if (bx.cx != null) bx.cx += d; bx.y = y; done = true; break; } if (done) break; }
      placedB.push(bx);
    });
    const bandH = Math.max(84, ...placedB.map((o) => o.y + o.h));
    placedB.forEach((bx) => {
      const by = Y + bx.y;
      if (bx.k === 'p') { const pc = T.pics[bx.i]; if (bx.dx) out.push(`<path d="M${bx.cx} ${by + 4}Q${bx.cx - bx.dx * 0.2} ${Y - 2} ${bx.cx - bx.dx} ${Y - 4}" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="2 3" opacity=".55"/><circle cx="${bx.cx - bx.dx}" cy="${Y - 4}" r="2.5" fill="#ff3b3b" stroke="${INK}"/>`); out.push(`<g class="tl-hit tp-pic" data-p="${bx.i}" tabindex="0" role="button" aria-label="${esc(pc.t)}"><rect x="${bx.cx - PW / 2}" y="${by}" width="${PW}" height="80" fill="transparent"/><g class="pop"><svg x="${bx.cx - PW / 2}" y="${by}" width="${PW}" height="${PH}" viewBox="0 0 80 64" overflow="visible">${ART[pc.p] || ''}</svg></g>${bx.L.map((l, k) => `<text class="tp-cap" x="${bx.cx}" y="${by + PH + 14 + k * 11}" text-anchor="middle">${esc(l)}</text>`).join('')}</g>`); return; }
      const c = T.cards[bx.i], L = wrap(c.x, 34), lines = L.slice(0, 5); if (L.length > 5) lines[4] = lines[4].replace(/[.,;:]?$/, '…');
      out.push(`<g class="tl-hit tp-card" data-c="${bx.i}" tabindex="0" role="button" aria-label="${esc(c.t)}"><rect x="${bx.x1 + 3}" y="${by + 3}" width="${CW}" height="${CH}" rx="10" fill="${INK}"/><rect x="${bx.x1}" y="${by}" width="${CW}" height="${CH}" rx="10" fill="#fffbe8" stroke="${INK}" stroke-width="2"/><rect x="${bx.x1}" y="${by}" width="${CW}" height="22" rx="10" fill="${PAL[CYCLE[bx.i % CYCLE.length]]}" stroke="${INK}" stroke-width="2"/><text class="tp-ctitle" x="${bx.x1 + 9}" y="${by + 15}">📜 ${esc(c.t)}</text>${lines.map((l, k) => `<text class="tp-ctext" x="${bx.x1 + 9}" y="${by + 37 + k * 12.5}">${esc(l)}</text>`).join('')}</g>`);
    });
    Y += bandH + 4; rule(Y); Y += 12;

    // genealogy rivers
    const adamX = x(OFF);
    if (T.cain?.length) {
      // Cain's family: Genesis gives no ages, so these are drawn as a small tree beside Adam, not to scale
      heading("Cain's line (Genesis 4, no dates given)", Y + 10, INK, 8, adamX + 400); Y += 18;
      const CR = 15, cy0 = Y;
      T.cain.forEach((c, i) => {
        const depth = c.f === 'Adam' ? 0 : T.cain.findIndex((o) => o.n === c.f), px1 = adamX + 10 + Math.max(0, depth) * 46, y = cy0 + i * CR + 8, w = Math.max(90, lblW(c.n.toUpperCase(), 10) + 14);
        const fy = c.f === 'Adam' ? cy0 - 6 : cy0 + T.cain.findIndex((o) => o.n === c.f) * CR + 8;
        out.push(`<g class="tl-hit" data-cn="${i}" tabindex="0" role="button" aria-label="${esc(c.n)}"><path d="M${px1 - 14} ${fy}C${px1 - 14} ${y} ${px1 - 8} ${y} ${px1} ${y}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-dasharray="2 2"/><path d="M${px1} ${y}H${px1 + w}" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M${px1} ${y}H${px1 + w}" stroke="${c.n === 'Abel' ? PAL.sky : '#b9a88c'}" stroke-width="9" stroke-linecap="round"/><text class="tp-gen" x="${px1 + 4}" y="${y + 3.5}">${esc(c.n.toUpperCase())}</text></g>`);
      });
      Y = cy0 + T.cain.length * CR + 10;
    }
    heading('The line of promise: from Adam to Joseph', Y + 10, INK, 8, x(-1790) - 300); Y += 18;
    const GT = Y, GR = 16;
    G.forEach((g, i) => {
      const y = GT + i * GR + 9, x1 = x(g.s), x2 = x(g.e), c = PAL[CYCLE[i % CYCLE.length]];
      let d = `M${x1} ${y}`; for (let q = x1 + 6; q <= x2; q += 6) d += `L${q.toFixed(1)} ${(y + Math.sin(q / 11 + i) * 1.8).toFixed(1)}`;
      if (g.f) { const fi = G.findIndex((o) => o.n === g.f); out.push(`<path d="M${x1} ${GT + fi * GR + 9}C${x1 + 14} ${GT + fi * GR + 9} ${x1 - 6} ${y} ${x1 + 6} ${y}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-dasharray="2 2"/>`); }
      let lab = `<text class="tp-gen" x="${x1 + 8}" y="${y + 3.5}">${esc(g.n.toUpperCase())} ${g.life}</text>`;
      for (let q = x1 + 300; q < x2 - 90; q += 300) lab += `<text class="tp-gen" x="${q}" y="${y + 3.5}">${esc(g.n.toUpperCase())}</text>`;
      out.push(`<g class="tl-hit" data-g="${i}" tabindex="0" role="button" aria-label="${esc(g.n)}, lived ${g.life} years"><path d="${d}" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".45" transform="translate(0 -2.5)"/>${lab}</g>`);
    });
    const flood = x(am(1656));
    out.push(`<rect x="${flood - 2}" y="${GT - 6}" width="4" height="${G.length * GR + 8}" fill="#3d7fb5" opacity=".8"/><text class="tp-mark" x="${flood + 6}" y="${GT + 4}">THE FLOOD</text>`);
    const genBottom = GT + G.length * GR + 4, SPLIT = -1790, splitX = x(SPLIT);
    // a dividing rule where the rivers end and the Bible rows begin
    out.push(`<path d="M${splitX - 6} ${GT - 14}V${genBottom}" stroke="${INK}" stroke-width=".7" opacity=".4"/>`);
    Y = GT - 16;

    // Bible lanes
    const laneY = {};
    const lanes = BIBLE.map((id) => T.lanes.find((l) => l.id === id)).filter(Boolean);
    // Early events (before the rivers end) are pinned onto the patriarch they belong to.
    const PIN = { 'The first promise': 'Adam', 'Abram called': 'Abraham', 'To Abraham': 'Abraham', 'Jacob to Egypt': 'Jacob', 'To Judah': 'Jacob' };
    const pinned = [];
    const drawLane = (lane, minX = 8) => {
      let its = T.items.filter((i) => i.l === lane.id && !(lane.id === 'people' && GEN_DUP.has(i.t))).sort((a, b) => a.s - b.s);
      if (minX > 8) { its.filter((i) => i.s < SPLIT).forEach((i) => pinned.push(i)); its = its.filter((i) => i.s >= SPLIT); }
      // pack by the bars themselves; a name is printed only where it has room (tap or the moment line shows the rest)
      const placed = pack(its.map((it) => { const x1 = x(it.s), x2 = Math.max(x(it.e), x1 + 6), t = (it.ic ? it.ic + ' ' : '') + it.t, w = lblW(t), inside = x2 - x1 > w; return { it, x1, x2, t, w, inside, ext: x2 + (it.s === it.e ? 10 : 0) }; }), -0.5);
      placed.forEach((p) => { const next = placed.filter((q) => q.r === p.r && q.x1 > p.x1).reduce((m, q) => Math.min(m, q.x1), Infinity); p.show = p.inside || (p.x2 + p.w + 6 < next); });
      const rows = Math.max(1, ...placed.map((p) => p.r + 1));
      heading(lane.t, Y + 10, INK, minX); laneY[lane.id] = Y; const top = Y + 15;
      placed.forEach(({ it, x1, x2, t, inside, r, show }, idx) => {
        const y = top + r * 21, fill = it.j === 'good' ? '#8fb573' : it.j === 'evil' ? '#d4694f' : PAL[LANE_P[lane.id] || CYCLE[idx % CYCLE.length]], point = it.s === it.e;
        out.push(`<g class="tl-hit" data-i="${T.items.indexOf(it)}" tabindex="0" role="button" aria-label="${esc(it.t)}, ${esc(span(it))}">${point ? `<circle cx="${x1 + 1.5}" cy="${y + 10}" r="6" fill="${INK}"/><circle cx="${x1}" cy="${y + 8}" r="6" fill="${fill}" stroke="${INK}" stroke-width="2"/>` : `<rect x="${x1 + 2}" y="${y + 2.5}" width="${x2 - x1}" height="16" rx="6" fill="${INK}"/><rect x="${x1}" y="${y}" width="${x2 - x1}" height="16" rx="6" fill="${fill}" stroke="${INK}" stroke-width="2"/>`}${show ? `<text class="tp-lbl" x="${inside ? x1 + 5 : point ? x1 + 9 : x2 + 4}" y="${y + 12}">${esc(t)}</text>` : ''}${inside ? (() => { let s = ''; for (let q = x1 + 480; q < x2 - 160; q += 480) s += `<text class="tp-lbl" x="${q}" y="${y + 13}">${esc(it.t)}</text>`; return s; })() : ''}</g>`);
      });
      Y = top + rows * 21 + 3;
    };

    lanes.forEach((l) => drawLane(l, splitX));
    pinned.forEach((it) => {
      const gi = G.findIndex((g) => g.n === (PIN[it.t] || 'Shem')), g = G[gi], px2 = it.t === 'The first promise' ? x(g.s) + 4 : x(it.s), py = GT + gi * GR + 8;
      out.push(`<g class="tl-hit" data-i="${T.items.indexOf(it)}" tabindex="0" role="button" aria-label="${esc(it.t)}"><path d="M${px2} ${py - 7}l4 7-4 7-4-7z" fill="#fff6dc" stroke="${INK}" stroke-width="1.1"/><text class="tp-pin" x="${px2 + 6}" y="${py - 7}">${esc(it.t)}</text></g>`);
    });
    Y = Math.max(Y, genBottom) + 6;
    // the "stream of time": a wavy black ribbon through the middle of the chart, as on the old printed charts
    { const sy = Y + 14; let top = '', bot = ''; for (let q = 0; q <= W; q += 8) { const w = Math.sin(q / 38) * 3; top += `${q ? 'L' : 'M'}${q} ${(sy - 11 + w).toFixed(1)}`; bot = `L${q} ${(sy + 11 + w).toFixed(1)}` + bot; }
      let mid = ''; for (let q = 0; q <= W; q += 8) mid += `${q ? 'L' : 'M'}${q} ${(sy + Math.sin(q / 38) * 3 + Math.sin(q / 9) * 1.2).toFixed(1)}`;
      out.push(`<path d="${top}${bot.replace(/^L/, 'L')}Z" fill="${INK}"/><path d="${mid}" fill="none" stroke="#fff" stroke-width="1" opacity=".25"/>`);
      ticks.forEach(([t, l]) => { if (l) out.push(`<text class="tp-ax" x="${x(t) + 3}" y="${sy + 4 + Math.sin(x(t) / 38) * 3}">${l}</text>`); });
      Y = sy + 20; }

    // the nations
    heading('The nations, side by side', Y + 10, '#7a2e1c'); Y += 16;
    const natY = {};
    T.nations.forEach((n) => {
      const base = PAL[n.c] || PAL.tan; natY[n.id] = Y;
      out.push(`<text class="tp-nat" x="${x(n.segs[0].s) + 2}" y="${Y + 9}">${esc(n.t.toUpperCase())}</text>`);
      for (let lx = x(n.segs[0].s) + 900; lx < x(n.segs[n.segs.length - 1].e) - 100; lx += 900) out.push(`<text class="tp-nat" x="${lx}" y="${Y + 9}">${esc(n.t.toUpperCase())}</text>`);
      const y = Y + 12;
      n.segs.forEach((sg, k) => {
        const x1 = x(sg.s), x2 = x(sg.e), w = x2 - x1, fits = w > lblW(sg.t, 10.5);
        out.push(`<g class="tl-hit" data-n="${n.id}" data-k="${k}" tabindex="0" role="button" aria-label="${esc(n.t)}: ${esc(sg.t)}, ${esc(yrs(sg.s))} to ${esc(yrs(sg.e))}"><rect x="${x1 + 2}" y="${y + 3}" width="${Math.max(2, w)}" height="20" rx="8" fill="${INK}"/><rect x="${x1}" y="${y}" width="${Math.max(2, w)}" height="20" rx="8" fill="${base}" stroke="${INK}" stroke-width="2"/>${k % 2 ? `<rect x="${x1 + 2}" y="${y + 2}" width="${Math.max(0, w - 4)}" height="16" rx="6" fill="#fff" opacity=".35"/>` : ''}${fits ? `<text class="tp-seg" x="${x1 + 4}" y="${y + 14}">${esc(sg.t.toUpperCase())}</text>` : ''}${fits ? (() => { let s = ''; for (let q = x1 + 520; q < x2 - 180; q += 520) s += `<text class="tp-seg" x="${q}" y="${y + 14}">${esc(sg.t.toUpperCase())}</text>`; return s; })() : ''}</g>`);
      });
      Y = y + 28;
    });
    // the nations flow out of Noah's sons after the Flood (Genesis 10)
    const noahY = GT + G.findIndex((g) => g.n === 'Noah') * GR + 8, fx = x(am(1700));
    [['Sons of Ham: Egypt, Canaan, Babel (Genesis 10:6-10)', 'egypt'], ['Sons of Shem: Asshur, Eber (Genesis 10:21-25)', 'meso'], ['Sons of Japheth: Javan, the Greeks (Genesis 10:2-5)', 'greece']].forEach(([t, id], k) => {
      const ty = natY[id] + 22, tx = x(id === 'greece' ? -1600 : -2181) ; if (!natY[id]) return;
      out.push(`<path d="M${flood} ${noahY}C${fx} ${noahY + 60} ${tx - 120} ${ty - 40} ${tx} ${ty}" fill="none" stroke="${PAL[['red', 'green', 'blue'][k]]}" stroke-width="5" opacity=".75"/><text class="tp-flow" x="${flood - 10}" y="${GT + (16 + k * 2.4) * GR}" text-anchor="end">${esc(t)}</text>`);
    });
    const abY = GT + G.findIndex((g) => g.n === 'Jacob') * GR + 9;
    out.push(`<path d="M${x(-1859)} ${abY}C${x(-1800)} ${abY + 80} ${x(-2000)} ${natY.israel - 40} ${x(-2091)} ${natY.israel + 22}" fill="none" stroke="${PAL.gold}" stroke-width="5" opacity=".85"/>`);

    // world events and church history
    rule(Y); Y += 8;
    ['emperors', 'world', 'church'].map((id) => T.lanes.find((l) => l.id === id)).filter(Boolean).forEach(drawLane);
    Y += 4; axis(Y); Y += 22;
    const H = Y;

    // ruled paper: a red line every century, a fine line every decade in the zoomed years
    const grid = [];
    for (let y = -4200; y <= LAST; y += 100) if (y >= FIRST) grid.push(`<path d="M${x(y)} 20V${H}" stroke="#b5432c" stroke-width="${y % 500 === 0 ? 1 : 0.55}" opacity="${y % 500 === 0 ? 0.55 : 0.35}"/>`);
    for (let y = -50; y <= 100; y += 10) if (y % 100) grid.push(`<path d="M${x(y)} 20V${H}" stroke="#b5432c" stroke-width=".4" opacity=".3"/>`);
    const zoomBand = `<rect x="${x(-50)}" y="20" width="${x(100) - x(-50)}" height="${H - 40}" fill="#fff" opacity=".45"/>`;

    el.innerHTML = `<div class="chips tl-jump" aria-label="Jump to">${JUMPS.map(([l, y]) => `<button class="chip" type="button" data-j="${y}">${esc(l)}</button>`).join('')}</div>
      <div class="tl-zoom"><button class="btn ghost sm" type="button" id="tlFull">${icon('maximize')}Full screen</button><span class="grow"></span><button class="iconbtn" type="button" data-z="-1" aria-label="Zoom out">${icon('minus')}</button><span class="faint">Zoom</span><button class="iconbtn" type="button" data-z="1" aria-label="Zoom in">${icon('plus')}</button></div>
      <div class="tl-mini" role="slider" aria-label="Overview: tap to jump" tabindex="0"><svg viewBox="0 0 ${W} 60" preserveAspectRatio="none">${(() => { const e = T.items.filter((i) => i.l === 'era'); return e.map((it, k) => `<rect x="${x(it.s)}" y="0" width="${Math.max(4, x(it.e) - x(it.s))}" height="60" fill="${PAL[CYCLE[k % CYCLE.length]]}"/>`).join(''); })()}${T.pics.map((p) => `<circle cx="${x(p.am ? am(p.y) : p.y)}" cy="44" r="14" fill="${INK}" opacity=".5"/>`).join('')}</svg><div class="tl-mini-lbls">${[['Adam', OFF], ['Flood', am(1656)], ['Abraham', -2091], ['Moses', -1446], ['David', -1010], ['Exile', -586], ['Jesus', 0], ['Church', 600], ['Reform', 1517], ['Today', 2026]].map(([l, y]) => `<span style="left:${(x(y) / W * 100).toFixed(2)}%">${l}</span>`).join('')}</div><i class="tl-mini-box"></i></div>
      <div class="tl-wrap tp"><div class="tl-scroll"><svg class="tl-svg tp-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bible and world history from Adam to today"><defs><pattern id="tpDots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.3" fill="#f0d9a6"/><circle cx="10" cy="10" r="1.3" fill="#f0d9a6"/></pattern></defs><rect width="${W}" height="${H}" fill="#fff4d6"/><rect width="${W}" height="${H}" fill="url(#tpDots)"/>${zoomBand}${grid.join('')}${out.join('')}${over.join('')}</svg></div><div class="tl-now" aria-hidden="true"><b></b></div></div>
      <div class="tl-key"><span><i class="good"></i>King did right</span><span><i class="evil"></i>King did evil</span><span>Drag sideways and down · tap anything</span></div>
      <div class="tl-moment tp-moment" aria-live="polite"></div>
      <div class="section"><div class="section-h"><h2 class="h3">Did you know these overlapped?</h2></div><div class="list">${T.wfacts.map((f, i) => `<button class="li" type="button" data-wf="${i}" style="width:100%;text-align:left"><span class="tl-yr">${esc(f.am ? 'Year ' + f.y : yrs(f.y))}</span><span class="grow">${esc(f.t)}</span>${icon('chevron-right')}</button>`).join('')}</div></div>
      <div class="section"><div class="section-h"><h2 class="h3">From Adam to Joseph</h2></div><div class="list">${T.facts.map((f, i) => `<button class="li" type="button" data-f="${i}" style="width:100%;text-align:left">${icon('sparkles')}<span class="grow">${esc(f.t)}</span>${icon('chevron-right')}</button>`).join('')}</div></div>`;
    paintIcons(el);
    const sc = el.querySelector('.tl-scroll');
    const mini = el.querySelector('.tl-mini'), box = el.querySelector('.tl-mini-box');
    const syncMini = () => { box.style.left = `${sc.scrollLeft / W * 100}%`; box.style.width = `${Math.max(1.2, sc.clientWidth / W * 100)}%`; };
    const miniGo = (ev) => { const r = mini.getBoundingClientRect(); sc.scrollTo({ left: (ev.clientX - r.left) / r.width * W - sc.clientWidth / 2, behavior: ev.type === 'click' ? 'smooth' : 'auto' }); };
    mini.onclick = miniGo; mini.onpointermove = (ev) => { if (ev.buttons) miniGo(ev); };
    mini.onkeydown = (ev) => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); sc.scrollBy({ left: (ev.key === 'ArrowRight' ? 1 : -1) * sc.clientWidth * 0.8, behavior: 'smooth' }); } };
    sc.addEventListener('scroll', syncMini, { passive: true }); requestAnimationFrame(syncMini);
    const go = (y, smooth) => sc.scrollTo({ left: x(y) - sc.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto' });
    go(midYear ?? (start === 'adam' ? OFF + 300 : start));

    // details
    const wire = (sel, fn) => el.querySelectorAll(sel).forEach((b) => { b.onclick = () => fn(b); b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(b); } }; });
    wire('svg [data-g]', (b) => openGen(+b.dataset.g));
    wire('svg [data-i]', (b) => openItem(+b.dataset.i));
    wire('svg [data-n]', (b) => openSeg(b.dataset.n, +b.dataset.k));
    wire('svg [data-p]', (b) => openPic(+b.dataset.p));
    wire('svg [data-c]', (b) => { const c = T.cards[+b.dataset.c]; detail(c.t, fmtYear(c.am ? am(c.y) : c.y), c.x, c.refs); });
    wire('svg [data-cn]', (b) => { const c = T.cain[+b.dataset.cn]; detail(c.n, `Son of ${c.f} · Genesis gives no ages for this line`, c.note, c.refs); });
    el.querySelectorAll('[data-j]').forEach((b) => b.onclick = () => go(+b.dataset.j, true));
    el.querySelectorAll('[data-wf]').forEach((b) => b.onclick = () => { const f = T.wfacts[+b.dataset.wf], y = f.am ? am(f.y) : f.y; el.querySelector('.tl-wrap').scrollIntoView({ behavior: 'smooth', block: 'center' }); go(y, true); detail('Did you know?', fmtYear(y), f.t, f.refs); });
    el.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { const f = T.facts[+b.dataset.f]; detail('Did you know?', '', f.t, f.refs); });
    el.querySelectorAll('[data-z]').forEach((b) => b.onclick = () => { const mid = Math.round(yearAt(sc.scrollLeft + sc.clientWidth / 2)); zoom = Math.min(3, Math.max(0.5, zoom * (+b.dataset.z > 0 ? 1.4 : 1 / 1.4))); const top = sc.scrollTop; draw(mid); el.querySelector('.tl-scroll').scrollTop = top; });
    const fb = el.querySelector('#tlFull');
    fb.onclick = async () => {
      const on = !document.body.classList.contains('tl-full'); document.body.classList.toggle('tl-full', on);
      fb.innerHTML = `${icon(on ? 'minimize' : 'maximize')}${on ? 'Exit full screen' : 'Full screen'}`; paintIcons(fb);
      try { if (on) { await document.documentElement.requestFullscreen?.(); await screen.orientation?.lock?.('landscape'); } else if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* the in-page full view still works */ }
    };

    // the moment line
    const mo = el.querySelector('.tl-moment'), bub = el.querySelector('.tl-now b'); let last = null, raf = 0;
    const run = () => {
      raf = 0; const c = sc.scrollLeft + sc.clientWidth / 2, y = Math.round(yearAt(c)); if (y === last) return; last = y;
      const y0 = yearAt(c - 16), y1 = yearAt(c + 16); bub.textContent = fmtYear(y);
      const rows = [];
      const alive = G.filter((g) => g.s <= y && g.e >= y);
      if (alive.length) rows.push(['Alive then', alive.map((g) => `<button class="tl-chip" type="button" data-mg="${G.indexOf(g)}"><b>${esc(g.n)}</b> age ${y - g.s}</button>`)]);
      for (const l of [T.lanes.find((q) => q.id === 'era'), ...lanes, ...['emperors', 'world', 'church'].map((id) => T.lanes.find((q) => q.id === id))]) { const a = T.items.filter((i) => i.l === l.id && i.s <= y1 && i.e >= y0); if (a.length) rows.push([l.t, a.map((i) => `<button class="tl-chip ${i.j || ''}" type="button" data-mi="${T.items.indexOf(i)}">${esc((i.ic ? i.ic + ' ' : '') + i.t)}</button>`)]); }
      const nat = T.nations.flatMap((n) => n.segs.map((g, k) => [n, g, k]).filter(([, g]) => g.s <= y1 && g.e >= y0));
      if (nat.length) rows.push(['The nations', nat.map(([n, g, k]) => `<button class="tl-chip" type="button" data-mn="${n.id}" data-mk="${k}"><b>${esc(n.t)}</b> ${esc(g.t)}</button>`)]);
      const pics = T.pics.map((p, i) => [p, i]).filter(([p]) => { const py = p.am ? am(p.y) : p.y; return py >= y0 - 2 && py <= y1 + 2; });
      el.querySelectorAll('.tp-pic.on').forEach((g) => g.classList.remove('on')); pics.forEach(([, i]) => el.querySelector(`.tp-pic[data-p="${i}"]`)?.classList.add('on'));
      if (pics.length) rows.unshift(['Look', pics.map(([p, i]) => `<button class="tl-chip" type="button" data-mp="${i}">${esc(p.t)}</button>`)]);
      mo.innerHTML = `<div class="tl-m-h"><span class="tp-m-year">${esc(fmtYear(y))}</span><span class="faint">what was happening</span></div>${rows.map(([t, a]) => `<div class="tl-m-lane"><span class="tl-m-t">${esc(t)}</span><div class="tl-m-row">${a.join('')}</div></div>`).join('') || '<p class="faint">A quiet stretch. Keep scrolling.</p>'}`;
      mo.querySelectorAll('[data-mg]').forEach((b) => b.onclick = () => openGen(+b.dataset.mg));
      mo.querySelectorAll('[data-mi]').forEach((b) => b.onclick = () => openItem(+b.dataset.mi));
      mo.querySelectorAll('[data-mn]').forEach((b) => b.onclick = () => openSeg(b.dataset.mn, +b.dataset.mk));
      mo.querySelectorAll('[data-mp]').forEach((b) => b.onclick = () => openPic(+b.dataset.mp));
    };
    sc.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(run); }, { passive: true }); run();
  };
  draw(null);
}
