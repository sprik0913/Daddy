// CHALLENGES: guided 7-day challenges. #forge lists them; #forge-<id> runs one, day by day.
// Progress is private and stored with the rest of the user's data (store.st.challenges).
import { FLAGS } from '../config.js';
import { store } from '../core/store.js';
import { loadForge } from '../core/data.js';
import { $, esc, icon, toast, sheet, sheetHead, paintIcons, confirmSheet, fmt, celebrate } from '../core/ui.js';
import { checkAchievements } from './achievements.js';
import { openStudio } from './studio.js';

// simple emblem art per icon, drawn as SVG so covers stay crisp and light
const ART = {
  'hand-heart': '<path d="M24 40s-14-8-14-18a8 8 0 0 1 14-5 8 8 0 0 1 14 5c0 10-14 18-14 18z" fill="none" stroke="#fff" stroke-width="3"/>',
  heart: '<path d="M24 40s-15-9-15-20a8.5 8.5 0 0 1 15-5.5A8.5 8.5 0 0 1 39 20c0 11-15 20-15 20z" fill="#fff" opacity=".9"/>',
  baby: '<circle cx="24" cy="15" r="6" fill="#fff"/><path d="M12 42c0-9 5-15 12-15s12 6 12 15" fill="none" stroke="#fff" stroke-width="3"/>',
  shield: '<path d="M24 6l15 5v12c0 10-7 17-15 20-8-3-15-10-15-20V11z" fill="none" stroke="#fff" stroke-width="3"/><path d="M24 15v18M17 22h14" stroke="#fff" stroke-width="3"/>',
  briefcase: '<rect x="8" y="16" width="32" height="22" rx="3" fill="none" stroke="#fff" stroke-width="3"/><path d="M18 16v-4h12v4M8 26h32" stroke="#fff" stroke-width="3" fill="none"/>',
  users: '<path d="M6 40c0-7 5-12 12-12s12 5 12 12M30 28c6 0 12 5 12 12" fill="none" stroke="#fff" stroke-width="3"/><circle cx="18" cy="17" r="6" fill="none" stroke="#fff" stroke-width="3"/><circle cx="32" cy="15" r="5" fill="none" stroke="#fff" stroke-width="3"/>',
  sparkles: '<path d="M24 6l3 11 11 3-11 3-3 11-3-11-11-3 11-3z" fill="#fff"/><path d="M38 30l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#fff" opacity=".8"/>',
};
const PHOTO = { 'prayer-life': 'summit', 'love-your-husband': 'sunrise', 'mothering-with-grace': 'valley', 'peace-in-the-overwhelm': 'lake', 'worth-not-comparison': 'forge', 'faithful-friendships': 'word', 'understanding-grace': 'sunrise' };
const img = (x) => `--img:url(/assets/hero/${PHOTO[x.id] || 'summit'}.webp)`;
const prog = (x, p) => { const k = p ? Object.keys(p.days || {}).length : 0; return { k, of: x.length, pct: Math.round((k / x.length) * 100) }; };

// a challenge card (used on Today and in the library)
export function cover(x, p) {
  const g = prog(x, p);
  return `<a class="chal" data-c="${x.color}" href="#forge-${x.id}"><div class="cov" style="${img(x)}"><svg viewBox="0 0 48 48" aria-hidden="true">${ART[x.icon] || ART.sparkles}</svg><b>${esc(x.title)}</b></div>
    <div class="meta">${esc(x.category)} · ${x.length} days${p ? `<div class="prog"><i style="width:${g.pct}%"></i></div><div style="margin-top:4px">${p.done ? 'Completed' : `Day ${Math.min(g.k + 1, x.length)} of ${x.length}`}</div>` : ''}</div></a>`;
}

export const screens = { forge: renderForge };

async function renderForge(main, param = '') {
  const F = await loadForge();
  if (param) return renderChallenge(main, F.challenges.find((x) => x.id === param.split('-day')[0]) || null);
  const mine = F.challenges.filter((x) => store.st.challenges[x.id]);
  const cats = [...new Set(F.challenges.map((x) => x.category))];
  main.innerHTML = `
  <header class="topbar"><a class="iconbtn" href="#today" aria-label="Back">${icon('chevron-left')}</a></header>
  <div class="eyebrow" style="color:var(--flame)">7-day challenges</div>
  <h1 class="h1" style="margin-top:4px">Guided challenges</h1>
  <p class="lead" style="margin-top:6px">Short, focused journeys with daily Scripture, a devotional, a question, an action and a prayer. A few minutes a day.</p>
  ${mine.length ? `<div class="section-title"><h2>Your challenges</h2></div><div class="chal-grid">${mine.map((x) => cover(x, store.st.challenges[x.id])).join('')}</div>` : ''}
  ${cats.map((c) => { const list = F.challenges.filter((x) => x.category === c && !store.st.challenges[x.id]); return list.length ? `<div class="section-title"><h2>${esc(c)}</h2></div><div class="chal-grid">${list.map((x) => cover(x)).join('')}</div>` : ''; }).join('')}
  <p class="faint" style="margin-top:var(--s6)">${F.challenges.length} challenges available now, each complete from day one to the end. More, including 14-, 21- and 30-day journeys, will be added as they are written and reviewed. ${FLAGS.contentReviewed ? '' : 'Devotional content is a draft awaiting pastoral review; Scripture is the authority.'}</p>`;
}

function renderChallenge(main, x) {
  if (!x) { main.innerHTML = `<header class="topbar"><a class="iconbtn" href="#forge" aria-label="Back">${icon('chevron-left')}</a></header><p class="muted">That challenge was not found.</p><a class="btn" href="#forge">All challenges</a>`; return; }
  const p = store.st.challenges[x.id];
  const g = prog(x, p);
  const nextDay = p ? (x.days.findIndex((_, i) => !p.days?.[i + 1]) + 1 || x.length) : 1;
  let open = p ? nextDay : 0;
  const draw = () => {
    const pp = store.st.challenges[x.id], gg = prog(x, pp);
    main.innerHTML = `
    <header class="topbar"><a class="iconbtn" href="#forge" aria-label="All challenges">${icon('chevron-left')}</a></header>
    <div class="chal" data-c="${x.color}" style="width:auto;border-radius:var(--r-lg)"><div class="cov" style="height:240px;padding:20px;${img(x)}"><svg viewBox="0 0 48 48" aria-hidden="true" style="width:64px;height:64px">${ART[x.icon] || ART.sparkles}</svg><div><div style="font-size:.72rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.85">${esc(x.category)} · ${x.length} days</div><b style="font-size:2.4rem;display:block;margin-top:4px">${esc(x.title)}</b></div></div></div>
    <section class="panel" data-c="${x.color}">
      <p class="muted">${esc(x.summary)}</p>
      ${pp ? `<div class="prog" style="margin-top:14px"><i style="width:${gg.pct}%"></i></div><div class="faint" style="margin-top:6px">${gg.k} of ${x.length} days complete${pp.done ? ' · Completed ' + esc(fmt(new Date(pp.done), { month: 'short', day: 'numeric' })) : ''}</div>`
        : `<div class="acts"><button class="btn cc" type="button" id="cStart">${icon('flame')} Start this challenge</button></div>`}
    </section>
    <div class="stack" style="margin-top:var(--s4);gap:var(--s3)">${x.days.map((d, i) => {
      const dn = i + 1, isDone = !!pp?.days?.[dn], isOpen = open === dn;
      return `<section class="panel ${isOpen ? '' : 'quiet'}" data-c="${x.color}" style="margin-top:0">
        <button class="sec-row" type="button" data-open="${dn}" aria-expanded="${isOpen}"><span class="tick" aria-pressed="${isDone}">${icon('check')}</span><div class="grow"><div class="faint">Day ${dn}${d.ref ? ' · ' + esc(d.ref.label) : ''}</div><div class="h3" style="font-size:1.05rem">${esc(d.title)}</div></div>${icon(isOpen ? 'chevron-down' : 'chevron-right')}</button>
        ${isOpen ? `<div style="margin-top:var(--s4)">
          ${d.ref ? `<p class="verse">${esc(d.ref.t)}</p><div class="verse-ref">${esc(d.ref.label)} · WEB</div>` : ''}
          <div class="ublk" style="margin-top:var(--s4)"><h4>Devotional</h4><p>${esc(d.devotional)}</p></div>
          <div class="ublk"><h4>Reflect</h4><p class="q" style="color:var(--text)">${esc(d.reflect)}</p>
            <label class="sr" for="cNote${dn}">Your reflection</label><textarea class="textarea" id="cNote${dn}" data-note="${dn}" style="margin-top:8px" placeholder="Private to you">${esc(pp?.notes?.[dn] || '')}</textarea></div>
          <div class="ublk"><h4>Action step</h4><p>${esc(d.action)}</p></div>
          <div class="ublk"><h4>Pray</h4><p class="serif" style="color:var(--text)">${esc(d.prayer)}</p></div>
          <div class="acts"><button class="btn ${isDone ? 'done' : 'cc'}" type="button" data-done="${dn}">${isDone ? icon('check-circle-2') + ' Day complete' : icon('circle') + ` Complete day ${dn}`}</button>${d.ref ? `<button class="circ soft" type="button" data-img="${dn}" aria-label="Make an image of this verse">${icon('image')}</button>` : ''}</div>
        </div>` : ''}
      </section>`;
    }).join('')}</div>
    ${pp ? `<div class="row-btns" style="margin-top:var(--s6)"><button class="btn ghost" type="button" id="cReset">${icon('rotate-ccw')} Restart challenge</button></div>` : ''}
    ${FLAGS.contentReviewed ? '' : `<div class="draft">${icon('info')}<span>Devotional content is a draft awaiting pastoral review. Scripture is the authority; test everything by it.</span></div>`}`;
    paintIcons(main);
    $('#cStart')?.addEventListener('click', () => { store.st.challenges[x.id] = { started: new Date().toISOString(), days: {}, notes: {} }; store.write(); open = 1; toast('Challenge started'); draw(); });
    main.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => { const d = +b.dataset.open; open = open === d ? 0 : d; draw(); main.querySelector(`[data-open="${d}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    main.querySelectorAll('[data-note]').forEach((t) => { let tm = 0; t.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { const c = (store.st.challenges[x.id] ||= { started: new Date().toISOString(), days: {}, notes: {} }); (c.notes ||= {})[t.dataset.note] = t.value; store.write(); }, 500); }; });
    main.querySelectorAll('[data-img]').forEach((b) => b.onclick = () => { const d = x.days[+b.dataset.img - 1]; openStudio({ text: d.ref.t, ref: d.ref.label, tr: 'WEB' }); });
    main.querySelectorAll('[data-done]').forEach((b) => b.onclick = () => {
      const dn = +b.dataset.done; const c = (store.st.challenges[x.id] ||= { started: new Date().toISOString(), days: {}, notes: {} }); c.days ||= {};
      if (c.days[dn]) delete c.days[dn]; else { c.days[dn] = new Date().toISOString().slice(0, 10); store.mark('challenge'); celebrate(`var(--c-${x.color})`); }
      const k = Object.keys(c.days).length;
      if (k >= x.length && !c.done) { c.done = new Date().toISOString(); store.write(); checkAchievements(); finished(x); }
      else { if (k < x.length) delete c.done; store.write(); }
      if (c.days[dn]) open = Math.min(dn + 1, x.length);
      draw();
    });
    $('#cReset')?.addEventListener('click', async () => { if (await confirmSheet('Restart this challenge?', 'Your completed days for this challenge will be cleared. Your notes stay.', 'Restart')) { const c = store.st.challenges[x.id]; c.days = {}; delete c.done; c.started = new Date().toISOString(); store.write(); open = 1; draw(); } });
  };
  draw();
}

function finished(x) {
  celebrate('var(--c-ach)');
  sheet(`${sheetHead('Challenge complete', x.title)}<p class="muted">You finished all ${x.length} days. Not to earn God’s love, but because you have it. Keep walking in what he showed you.</p><div class="row-btns" style="margin-top:16px"><a class="btn primary" href="#forge" data-close>Choose another challenge</a><a class="btn" href="#achievements" data-close>See milestones</a></div>`, { label: 'Challenge complete' });
}
