// BIBLE TIMELINE, story view: the same data as the big chart, laid out for a phone. One chapter of history at a time,
// scrolling down the page: big cartoon moments, note boxes, who was around, and what the rest of the world was doing.
import { esc, icon, paintIcons } from '../core/ui.js';
import { ART } from './timeline-art.js';

const COLORS = ['#ff6b5b', '#ffc93c', '#6fd36f', '#5cb8ff', '#ff9ec4', '#e7a86a', '#ffe45c', '#b18cff', '#c6e06a', '#7fd6ff'];
const WHO = [['people', 'People of faith'], ['prophets', 'Prophets'], ['israel', 'Kings of Israel'], ['judah', 'Kings of Judah'], ['rulers', 'Rulers'], ['emperors', 'Emperors of Rome'], ['church', 'The church']];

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

  const chip = (attr, label, sub = '', cls = '') => `<button class="ts-chip ${cls}" type="button" ${attr}><b>${esc(label)}</b>${sub ? ` <span>${esc(sub)}</span>` : ''}</button>`;
  const html = chapters.map((c, ci) => {
    const last = ci === chapters.length - 1, col = COLORS[ci % COLORS.length];
    const stops = [
      ...T.pics.map((p, i) => ({ y: Y(p), endsHere: p.p === 'cross', html: `<button class="ts-stop ts-pic" type="button" data-sp="${i}"><span class="ts-yr">${esc(fmtYear(Y(p)))}</span><svg viewBox="0 0 80 64" class="ts-art" aria-hidden="true">${ART[p.p] || ''}</svg><span class="ts-t">${esc(p.t)}</span>${p.refs?.length ? `<span class="ts-ref">${esc(p.refs[0].label)}</span>` : ''}</button>` })),
      ...(T.cards || []).map((k, i) => ({ y: Y(k), html: `<button class="ts-stop ts-fact" type="button" data-sc="${i}" style="--c:${COLORS[(i + 3) % COLORS.length]}"><span class="ts-fact-h">📜 ${esc(k.t)}</span><span class="ts-fact-x">${esc(k.x)}</span></button>` })),
    ].filter((s) => (s.endsHere ? s.y > c.s && s.y <= c.e : inCh(c, s.y, last))).sort((a, b) => a.y - b.y);
    const rows = [];
    if (c.e <= T.abraham.bc + 300) {
      const g = T.gen.map((g, i) => [g, i]).filter(([g]) => am(g.b) < c.e && am(g.d) > c.s);
      if (g.length) rows.push(['Alive in these years', g.map(([g, i]) => chip(`data-sg="${i}"`, g.n, `${g.life} yrs`))]);
    }
    WHO.forEach(([id, t]) => { const a = T.items.map((it, i) => [it, i]).filter(([it]) => it.l === id && it.s < c.e && it.e >= c.s); if (a.length) rows.push([t, a.map(([it, i]) => chip(`data-si="${i}"`, `${it.ic ? it.ic + ' ' : ''}${it.t}`, '', it.j || ''))]); });
    const events = T.items.map((it, i) => [it, i]).filter(([it]) => (it.l === 'events' || it.l === 'promise') && inCh(c, it.s, last));
    if (events.length) rows.push(['What happened', events.map(([it, i]) => chip(`data-si="${i}"`, `${it.ic ? it.ic + ' ' : ''}${it.t}`, yrs(it.s)))]);
    const nat = T.nations.flatMap((n) => n.segs.map((g, k) => [n, g, k]).filter(([, g]) => g.s < c.e && g.e > c.s));
    const world = T.items.map((it, i) => [it, i]).filter(([it]) => it.l === 'world' && it.s < c.e && it.e >= c.s);
    const meanwhile = [...nat.map(([n, g, k]) => chip(`data-sn="${n.id}" data-sk="${k}"`, n.t, g.t, 'nat')), ...world.map(([it, i]) => chip(`data-si="${i}"`, `${it.ic ? it.ic + ' ' : ''}${it.t}`, yrs(it.s), 'world'))];
    return `<section class="ts-ch" id="ts-${ci}" data-ci="${ci}" style="--c:${col}">
      <header class="ts-head"><span class="ts-num">${ci + 1}</span><span class="ts-ic" aria-hidden="true">${c.ic || '✨'}</span><div><h2>${esc(c.t)}</h2><p>${esc(span(c))}</p></div></header>
      ${c.note ? `<p class="ts-note">${esc(c.note)}</p>` : ''}
      ${stops.length ? `<div class="ts-stops">${stops.map((s) => s.html).join('')}</div>` : ''}
      ${rows.map(([t, a]) => `<div class="ts-row"><h3>${esc(t)}</h3><div class="ts-chips">${a.join('')}</div></div>`).join('')}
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

  // highlight the chapter you're in, and pop stops in as they scroll into view
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const i = e.target.dataset.ci; nav.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.go === i)); nav.querySelector(`[data-go="${i}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }), { rootMargin: '-40% 0px -55% 0px' });
    el.querySelectorAll('.ts-ch').forEach((s) => io.observe(s));
    const pop = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); pop.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    el.querySelectorAll('.ts-stop').forEach((s) => { s.classList.add('pre'); pop.observe(s); });
  }
  if (typeof start === 'number') { const i = chapters.findIndex((c, ci) => inCh(c, start, ci === chapters.length - 1)); if (i > 0) requestAnimationFrame(() => goCh(i, false)); }
}
