// BIBLE TIMELINE, story view: the same data as the big chart, laid out for a phone. One chapter of history at a time,
// scrolling down the page: big cartoon moments, note boxes, who was around, and what the rest of the world was doing.
import { esc, icon, paintIcons } from '../core/ui.js';
import { ART } from './timeline-art.js';

const COLORS = ['#ff6b5b', '#ffc93c', '#6fd36f', '#5cb8ff', '#ff9ec4', '#e7a86a', '#ffe45c', '#b18cff', '#c6e06a', '#7fd6ff'];

// each chapter's cover: a big cartoon and the story in one punchy line
const COVER = {
  'In the beginning': ['creation', 'God speaks, and everything that is shows up. Then man picks the one tree he was told not to.'],
  'The Flood and the nations': ['ark', 'God washes the world and starts over with one family. Then they try to build their way to heaven.'],
  'The patriarchs': ['stars', 'One old man with no kids gets told to count the stars. That\'s how many sons are coming.'],
  'Israel in Egypt': ['bricks', 'Joseph saves Egypt. Four hundred years later, Egypt makes his family slaves.'],
  'The wilderness': ['sea', 'The sea splits, bread falls from the sky, and Israel still complains for forty years.'],
  'Conquest and judges': ['jericho', 'Walls fall at a shout. Then everyone does what\'s right in his own eyes.'],
  'The united kingdom': ['sling', 'A shepherd kid drops a giant and becomes king. His son builds God a house.'],
  'The divided kingdom': ['carmel', 'The kingdom splits in two, and God sends fire, prophets and warning after warning.'],
  'Exile in Babylon': ['lion', 'Jerusalem burns. In Babylon, four young men won\'t bow, not even to save their lives.'],
  'The return': ['walls', 'God brings them home. They rebuild the temple and put the walls back up in 52 days.'],
  'The silent years': ['greatwall', 'Four hundred years with no new prophet. Empires rise, roads get built, and the world gets ready.'],
  'Jesus': ['manger', 'God shows up as a baby. Thirty-three years later, he walks out of a tomb.'],
  'The early church': ['pentecost', 'Fire falls, and a handful of fishermen turn the world upside down.'],
  'The church age': ['press', 'Persecuted, split and revived, the church keeps going. Now it\'s your turn to carry it.'],
};
export function story(el, T, h) {
  const { OFF, am, yrs, fmtYear, detail, openGen, openItem, openSeg, start } = h;
  const Y = (o) => (o.am ? am(o.y) : o.y);
  const eras = T.items.filter((i) => i.l === 'era').sort((a, b) => a.s - b.s);
  const chapters = [
    { t: 'In the beginning', ic: '🌳', s: OFF, e: am(1656), note: 'Creation, the fall, and the long lives before the Flood.' },
    { t: 'The Flood and the nations', ic: '🌈', s: am(1656), e: eras[0].s, note: 'Noah\'s family starts over, Babel scatters the peoples, and the first kingdoms rise.' },
    ...eras.map((e) => ({ t: e.t, ic: e.ic, s: e.s, e: e.e, note: e.note, refs: e.refs })),
  ];
  const inCh = (c, y, last) => y >= c.s && (last ? y <= c.e : y < c.e);
  const span = (c) => (c.s < T.abraham.bc ? `Years ${c.s - OFF}–${Math.min(c.e, T.abraham.bc) - OFF} from Adam` : `${yrs(c.s)} – ${c.e >= 2030 ? 'today' : yrs(c.e)}`);

  const LC = { people: '#ffc93c', prophets: '#6fd36f', israel: '#ff9ec4', judah: '#ffe45c', rulers: '#7fd6ff', emperors: '#ff9ec4', church: '#b18cff', events: '#e7a86a', promise: '#ffe45c' };
  const fmtY = (y) => fmtYear(Math.round(y));
  const rng = (a, b) => (b >= 2030 ? `${yrs(a)}–today` : a < 0 && b < 0 ? `${-a}–${-b} BC` : a > 0 ? `AD ${a}–${b}` : `${yrs(a)}–${yrs(b)}`);
  const NICE = [5, 10, 20, 25, 50, 100, 200, 250, 500];
  // one chapter's lifelines: a bar for everyone alive in it (birth to death, or a reign), and a marker for each event
  function lifelines(c, ci, last) {
    const sp = c.e - c.s, pct = (y) => ((Math.min(Math.max(y, c.s), c.e) - c.s) / sp * 100);
    const rows = [];
    T.gen.forEach((g, i) => { const s = am(g.b), e = am(g.d); if (s < c.e && e > c.s) rows.push({ s, e, t: g.n, sub: `lived ${g.life} yrs`, col: COLORS[i % COLORS.length], attr: `data-sg="${i}"` }); });
    const who = new Set(T.gen.map((g) => g.n.split(' ')[0]));
    T.items.forEach((it, i) => {
      if (!LC[it.l]) return;
      const point = it.s === it.e || it.l === 'events' || it.l === 'promise';
      if (point ? !inCh(c, it.s, last) : !(it.s < c.e && it.e > c.s)) return;
      if (it.l === 'people' && who.has(it.t.split(' ')[0])) return;
      const kind = it.l === 'israel' ? 'Israel ·' : it.l === 'judah' ? (it.s > -931 ? 'Judah ·' : 'King ·') : it.l === 'emperors' ? 'Emperor ·' : '';
      rows.push({ l: it.l, name: it.t, s: it.s, e: point ? it.s : it.e, t: `${it.ic ? it.ic + ' ' : ''}${it.t}`, sub: point ? fmtY(it.s) : `${kind ? kind + ' ' : ''}${rng(it.s, it.e)}`, col: it.j === 'good' ? '#8fd47a' : it.j === 'evil' ? '#ff7b66' : LC[it.l], attr: `data-si="${i}"`, point });
    });
    // a person who was also king: one bar, with the reign in the caption
    for (let k = rows.length - 1; k >= 0; k--) { const r = rows[k]; if (r.l !== 'judah' && r.l !== 'israel') continue; const pr = rows.find((q) => q.l === 'people' && q.name === r.name); if (pr) { pr.sub += ` · king ${rng(r.s, r.e)}`; rows.splice(k, 1); } }
    if (!rows.length) return '';
    rows.sort((a, b) => a.s - b.s || b.e - a.e);
    const step = NICE.find((n) => sp / n <= 5) || 1000, ticks = [];
    for (let y = Math.ceil(c.s / step) * step; y <= c.e; y += step) ticks.push(y);
    const tl = (y) => (y < T.abraham.bc ? String(y - OFF) : y === 0 ? 'BC | AD' : yrs(y));
    return `<div class="ts-life" data-s="${c.s}" data-e="${c.e}">
      <h3>⏳ Who was alive, and what happened</h3>
      <div class="ts-axis">${ticks.map((y) => `<span style="left:${pct(y)}%">${esc(tl(y))}</span>`).join('')}</div>
      <div class="ts-lines">${ticks.map((y) => `<i class="ts-tick" style="left:${pct(y)}%"></i>`).join('')}<i class="ts-now" aria-hidden="true"></i>
        ${rows.map((r) => { const l = pct(r.s), w = Math.max(r.point ? 0 : 1.5, pct(r.e) - l), right = l > 52; return `<button type="button" class="ts-ln ${r.point ? 'pt' : ''}" ${r.attr} data-ls="${r.s}" data-le="${r.e}" style="--c:${r.col}"><span class="ts-bar" style="left:${l}%;width:${w}%">${r.s < c.s ? '<em>◀</em>' : ''}${r.e > c.e ? '<em class="r">▶</em>' : ''}</span><span class="ts-lbl" style="${right ? `right:${Math.max(0, 100 - l - (r.point ? 0 : w))}%;text-align:right` : `left:${l}%`}"><b>${esc(r.t)}</b> <span>${esc(r.sub)}</span></span></button>`; }).join('')}
      </div>
      <label class="ts-slide"><span>Slide to any year</span><input type="range" min="${c.s}" max="${c.e}" value="${Math.round(c.s + sp / 2)}" aria-label="Pick a year in ${esc(c.t)}"></label>
      <p class="ts-alive" aria-live="polite"></p>
    </div>`;
  }
  const chip = (attr, label, sub = '', cls = '') => `<button class="ts-chip ${cls}" type="button" ${attr}><b>${esc(label)}</b>${sub ? ` <span>${esc(sub)}</span>` : ''}</button>`;
  const html = chapters.map((c, ci) => {
    const last = ci === chapters.length - 1, col = COLORS[ci % COLORS.length];
    const stops = [
      ...T.pics.map((p, i) => ({ y: Y(p), endsHere: p.p === 'cross', html: `<button class="ts-stop ts-pic" type="button" data-sp="${i}"><span class="ts-yr">${esc(fmtYear(Y(p)))}</span><svg viewBox="0 0 80 64" class="ts-art" aria-hidden="true">${ART[p.p] || ''}</svg><span class="ts-t">${esc(p.t)}</span>${p.refs?.length ? `<span class="ts-ref">${esc(p.refs[0].label)}</span>` : ''}</button>` })),
      ...(T.cards || []).map((k, i) => ({ y: Y(k), html: `<button class="ts-stop ts-fact" type="button" data-sc="${i}" style="--c:${COLORS[(i + 3) % COLORS.length]}"><span class="ts-fact-h">📜 ${esc(k.t)}</span><span class="ts-fact-x">${esc(k.x)}</span></button>` })),
    ].filter((s) => (s.endsHere ? s.y > c.s && s.y <= c.e : inCh(c, s.y, last))).sort((a, b) => a.y - b.y);
    const life = lifelines(c, ci, last);
    const nat = T.nations.flatMap((n) => n.segs.map((g, k) => [n, g, k]).filter(([, g]) => g.s < c.e && g.e > c.s));
    const world = T.items.map((it, i) => [it, i]).filter(([it]) => it.l === 'world' && it.s < c.e && it.e >= c.s);
    const meanwhile = [...nat.map(([n, g, k]) => chip(`data-sn="${n.id}" data-sk="${k}"`, n.t, g.t, 'nat')), ...world.map(([it, i]) => chip(`data-si="${i}"`, `${it.ic ? it.ic + ' ' : ''}${it.t}`, yrs(it.s), 'world'))];
    return `<section class="ts-ch" id="ts-${ci}" data-ci="${ci}" style="--c:${col}">
      <header class="ts-head"><div class="ts-head-t"><span class="ts-num">${ci + 1}</span><h2>${esc(c.t)}</h2><p>${esc(span(c))}</p></div>${COVER[c.t] ? `<svg viewBox="0 0 80 64" class="ts-cover" aria-hidden="true">${ART[COVER[c.t][0]] || ''}</svg>` : `<span class="ts-ic" aria-hidden="true">${c.ic || '✨'}</span>`}</header>
      ${COVER[c.t] ? `<p class="ts-hook">${esc(COVER[c.t][1])}</p>` : ''}
      ${c.note ? `<p class="ts-note">${esc(c.note)}</p>` : ''}
      ${stops.length ? `<div class="ts-stops">${stops.map((s) => s.html).join('')}</div>` : ''}
      ${life}
      ${meanwhile.length ? `<details class="ts-row ts-mean"><summary><h3>🌍 Meanwhile in the world <span>(${meanwhile.length})</span></h3></summary><div class="ts-chips">${meanwhile.join('')}</div></details>` : ''}
    </section>`;
  }).join('');

  el.innerHTML = `<nav class="ts-nav" aria-label="Chapters">${chapters.map((c, i) => `<button type="button" data-go="${i}" style="--c:${COLORS[i % COLORS.length]}"><span aria-hidden="true">${c.ic || '✨'}</span>${esc(c.t)}</button>`).join('')}</nav><div class="ts-body">${html}</div>`;
  paintIcons(el);

  const nav = el.querySelector('.ts-nav');
  const goCh = (i, smooth = true) => { const s = el.querySelector(`#ts-${i}`); if (s) window.scrollTo({ top: s.getBoundingClientRect().top + window.scrollY - nav.offsetHeight - 70, behavior: smooth ? 'smooth' : 'auto' }); };
  nav.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => goCh(+b.dataset.go));
  el.querySelectorAll('[data-sp]').forEach((b) => b.onclick = () => { const p = T.pics[+b.dataset.sp]; detail(p.t, fmtYear(Y(p)), '', p.refs, `<svg viewBox="0 0 80 64" width="240" height="192" class="tp-big">${ART[p.p] || ''}</svg>`); });
  el.querySelectorAll('[data-sc]').forEach((b) => b.onclick = () => { const k = T.cards[+b.dataset.sc]; detail(k.t, fmtYear(Y(k)), k.x, k.refs); });
  el.querySelectorAll('[data-sg]').forEach((b) => b.onclick = () => openGen(+b.dataset.sg));
  el.querySelectorAll('[data-si]').forEach((b) => b.onclick = () => openItem(+b.dataset.si));
  el.querySelectorAll('[data-sn]').forEach((b) => b.onclick = () => openSeg(b.dataset.sn, +b.dataset.sk));

  el.querySelectorAll('.ts-life').forEach((lf) => {
    const s0 = +lf.dataset.s, e0 = +lf.dataset.e, inp = lf.querySelector('input'), now = lf.querySelector('.ts-now'), out = lf.querySelector('.ts-alive'), lns = [...lf.querySelectorAll('.ts-ln')];
    const upd = () => { const y = +inp.value; now.style.left = `${(y - s0) / (e0 - s0) * 100}%`; const on = []; lns.forEach((b) => { const a = +b.dataset.ls, z = +b.dataset.le, pt = b.classList.contains('pt'), hit = pt ? Math.abs(a - y) <= Math.max(2, (e0 - s0) / 60) : a <= y && z >= y; b.classList.toggle('on', hit); if (hit && !pt) on.push(b.querySelector('b').textContent); }); out.innerHTML = `<b>${esc(fmtY(y))}:</b> ${on.length ? esc(on.join(', ')) : 'nobody on this list'}`; };
    inp.oninput = upd; upd();
  });
  el.querySelectorAll('.ts-ln[data-sg]').forEach((b) => b.onclick = () => openGen(+b.dataset.sg));
  // highlight the chapter you're in, and pop stops in as they scroll into view
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const i = e.target.dataset.ci; nav.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.go === i)); nav.querySelector(`[data-go="${i}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }), { rootMargin: '-40% 0px -55% 0px' });
    el.querySelectorAll('.ts-ch').forEach((s) => io.observe(s));
    const pop = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); pop.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    el.querySelectorAll('.ts-stop').forEach((s) => { s.classList.add('pre'); pop.observe(s); });
  }
  if (typeof start === 'number') { const i = chapters.findIndex((c, ci) => inCh(c, start, ci === chapters.length - 1)); if (i > 0) requestAnimationFrame(() => goCh(i, false)); }
}
