// JOURNEY: the 12-phase, 52-week map and each week's full curriculum.
import { PHASES, FLAGS, BRAND, phaseOf } from '../config.js';
import { store } from '../core/store.js';
import { D, today, reading, week, dateFor, weekDone, missionFor, minutes, P } from '../core/data.js';
import { $, esc, icon, toast, paintIcons, fmt, confirmSheet, celebrate } from '../core/ui.js';
import { openReader, openPassage } from './reader.js';
import { practiceBlock, wirePractice } from './memory.js';

export const screens = { journey: renderMap, week: renderWeek };

const PH_COLORS = ['word', 'forge', 'pray', 'marriage', 'father', 'lead', 'forge', 'bro', 'bro', 'lead', 'pray', 'ach'];
const MARKS = { 1: 'First week', 5: '30 days', 13: '90 days', 26: 'Halfway', 39: '9 months', 52: 'FORGED52' };

function renderMap(main, param = '') {
  if (param === 'catchup') return renderCatchup(main);
  const n = today(), cw = P.weekOf(n), started = P.dayIndex(store.start) >= 0;
  const fullWeeks = Array.from({ length: 52 }, (_, i) => weekDone(i + 1)).filter((c) => c === 7).length;
  const pct = Math.round((store.done.size / 364) * 100);
  const c = P.catchup(store.done, store.start);
  main.innerHTML = `
  <div class="eyebrow" style="color:var(--c-word)">The journey</div><h1 class="h1" style="margin-top:4px">52 weeks. A lifetime of transformation.</h1>
  <section class="panel glow" data-c="word">
    <div style="display:flex;gap:16px;align-items:center">
      <div class="rsvg" style="width:84px;height:84px;flex:none"><svg viewBox="0 0 72 72" aria-hidden="true"><circle class="trk" cx="36" cy="36" r="30" fill="none" stroke-width="7"/><circle class="val" cx="36" cy="36" r="30" fill="none" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - pct}"/></svg><div class="mid"><b class="num">${pct}%</b></div></div>
      <div><div class="h3">Week ${cw} of 52</div><div class="faint">${store.done.size} of 364 readings · ${fullWeeks} full week${fullWeeks === 1 ? '' : 's'} · ${P.chaptersDone(D.plans, store.route, store.done)} chapters</div></div>
    </div>
    <div class="label" style="margin-top:16px">Reading plan</div>
    <div class="seg" id="jPlan"><button type="button" data-p="topical" aria-pressed="${store.route === 'topical'}">Topical</button><button type="button" data-p="chrono" aria-pressed="${store.route === 'chrono'}">Chronological</button></div>
    <p class="faint" style="margin-top:8px">${store.route === 'topical' ? 'Each weekday covers a different part of the Bible: Letters, Foundations, The Story, Prayer & Worship, Wisdom, The Prophets and Jesus.' : 'The Bible in the order events happened, from Creation to Revelation.'} Both read all 1,189 chapters. Switching keeps every completed day.</p>
  </section>
  <a class="trk-today" href="#track"><span class="fs-l">F</span><span class="grow"><span class="mf-k" style="color:var(--accent)">Discipleship</span><span class="mf-t">FORGE Track</span><span class="faint">52 weeks of daily lessons alongside your reading</span></span>${icon('chevron-right')}</a>
  ${started && c.behind > 0 ? `<a class="panel" data-c="bro" href="#journey-catchup" style="display:flex;gap:12px;align-items:center;text-decoration:none"><span class="pk" style="margin:0"><span class="ic">${icon('heart-handshake')}</span></span><span class="grow"><b>Catch-up center</b><br><span class="faint">${c.behind} reading${c.behind === 1 ? '' : 's'} ready whenever you are. No pressure.</span></span>${icon('chevron-right')}</a>` : ''}
  <div class="trail">${PHASES.map((ph, i) => { const col = PH_COLORS[i % PH_COLORS.length]; const wks = Array.from({ length: ph.weeks[1] - ph.weeks[0] + 1 }, (_, k) => ph.weeks[0] + k); const pd = wks.reduce((t, w) => t + weekDone(w), 0), pt = wks.length * 7;
    return `<section class="stage ${wks.includes(cw) ? 'here' : ''} ${pd === pt ? 'done' : ''}" data-c="${col}">
      <div class="node" aria-hidden="true">${pd === pt ? icon('check') : ph.n}</div>
      <div class="stage-body">
        <div class="eyebrow c">Phase ${ph.n} · Weeks ${ph.weeks[0]}–${ph.weeks[1]}${wks.includes(cw) ? ' · You are here' : ''}</div>
        <h2 class="h3" style="margin-top:2px">${esc(ph.name)}</h2>
        <p class="faint" style="margin-top:2px">${esc(ph.theme)}</p>
        <div class="weekrow">${wks.map((w) => { const k = weekDone(w); return `<a class="wkc${k === 7 ? ' done' : ''}${w === cw ? ' cur' : ''}" href="#week-${w}" style="--f:${Math.round(k / 7 * 100)}" aria-label="Week ${w}: ${esc(week(w).theme)}, ${k} of 7 read"><span class="num">${w}</span><small>${esc(week(w).theme)}</small>${MARKS[w] ? `<em>${icon('flag')} ${MARKS[w]}</em>` : ''}</a>`; }).join('')}</div>
      </div></section>`; }).join('')}</div>`;
  main.querySelectorAll('[data-p]').forEach((b) => b.onclick = async () => { if (b.dataset.p === store.route) return; if (await confirmSheet('Switch reading plan?', 'Your completed days stay completed. Upcoming readings will follow the ' + (b.dataset.p === 'chrono' ? 'chronological' : 'topical') + ' plan.', 'Switch')) { store.route = b.dataset.p; store.write(); renderMap(main); paintIcons(main); } });
  requestAnimationFrame(() => main.querySelector('.stage.here')?.scrollIntoView({ block: 'center' }));
}

// Catch-up center: every missed reading in one calm list. Nothing is overdue in God's eyes; this is just a list.
function renderCatchup(main) {
  const n = today(); const missed = []; for (let d = 1; d < n; d++) if (!store.done.has(d)) missed.push(d);
  const draw = () => {
    const left = missed.filter((d) => !store.done.has(d));
    const byWeek = {}; left.forEach((d) => { (byWeek[P.weekOf(d)] ||= []).push(d); });
    main.innerHTML = `
    <header class="topbar"><a class="iconbtn" href="#journey" aria-label="Back to journey">${icon('chevron-left')}</a></header>
    <div class="eyebrow" style="color:var(--c-bro)">Catch-up center</div><h1 class="h1" style="margin-top:4px">${left.length ? 'Pick up any reading, any time' : 'You are all caught up'}</h1>
    <p class="lead" style="margin-top:6px">${left.length ? `${left.length} reading${left.length === 1 ? '' : 's'} from earlier weeks. Read them in any order. Today's reading always stays on Today.` : 'Every reading up to today is complete. Well done, brother.'}</p>
    ${left.length ? `<section class="panel" data-c="bro">${icon('lightbulb')} <b>A gentle pace:</b> <span class="muted">one extra reading a day would catch you up in about ${left.length} days. Or turn on gradual catch-up and Today will add one for you.</span>
      <div class="acts"><button class="btn ${store.prefs.catchup === 'gradual' ? 'done' : 'cc'}" type="button" id="cuGrad">${store.prefs.catchup === 'gradual' ? icon('check') + ' Gradual catch-up is on' : icon('trending-up') + ' Turn on gradual catch-up'}</button></div></section>` : ''}
    ${Object.entries(byWeek).map(([w, ds]) => `<section class="panel quiet" data-c="word"><div class="pk"><span class="ic">${icon('calendar')}</span><span class="t">Week ${w} · ${esc(week(+w).theme)}</span><span class="r">${ds.length} left</span></div>
      <div class="list">${ds.map((d) => { const r = reading(d); return `<div class="li"><button class="tick" type="button" data-done="${d}" aria-pressed="false" aria-label="Mark day ${d} read">${icon('check')}</button><span class="grow"><span class="t">${esc(P.nice(r.ref))}</span><br><span class="s">Day ${d} · ${esc(r.day)} · ~${minutes(r.ref)} min</span></span><button class="iconbtn" type="button" data-read="${d}" aria-label="Read day ${d}">${icon('book-open')}</button></div>`; }).join('')}</div></section>`).join('')}`;
    paintIcons(main);
    main.querySelectorAll('[data-done]').forEach((b) => b.onclick = () => { store.setDone(+b.dataset.done, true); celebrate('var(--c-word)'); draw(); });
    main.querySelectorAll('[data-read]').forEach((b) => b.onclick = () => openReader({ day: +b.dataset.read, onDone: draw }));
    $('#cuGrad')?.addEventListener('click', () => { store.prefs.catchup = store.prefs.catchup === 'gradual' ? 'normal' : 'gradual'; store.write(); toast(store.prefs.catchup === 'gradual' ? 'Today will add one catch-up reading a day' : 'Gradual catch-up off'); draw(); });
  };
  draw();
}

function renderWeek(main, param) {
  const w = Math.max(1, Math.min(52, +param || P.weekOf(today()))); const wk = week(w), ph = phaseOf(w); const n0 = (w - 1) * 7;
  const draft = FLAGS.contentReviewed ? '' : `<div class="draft">${icon('info')}<span>This curriculum is a draft awaiting pastoral review. Read it alongside Scripture and your church’s teaching.</span></div>`;
  const foundationRefs = wk.foundation.split(';').map((s) => s.trim());
  main.innerHTML = `
  <div class="topbar"><a class="iconbtn" href="#journey" aria-label="Back to journey">${icon('arrow-left')}</a><div class="row-btns"><a class="iconbtn" href="#week-${Math.max(1, w - 1)}" aria-label="Previous week">${icon('chevron-left')}</a><a class="iconbtn" href="#week-${Math.min(52, w + 1)}" aria-label="Next week">${icon('chevron-right')}</a></div></div>
  <div class="eyebrow" style="color:var(--c-word)">Phase ${ph.n} · ${esc(ph.name)} · Week ${w}</div><h1 class="h1">${esc(wk.theme)}</h1>
  <p class="quote" style="margin-top:14px">${esc(wk.truth)}</p>
  <div class="refs article" style="margin-top:12px"><div class="refs">${foundationRefs.map((r) => `<button class="refbtn" type="button" data-ref="${esc(r)}">${icon('book-open')} ${esc(r)}</button>`).join('')}</div></div>

  <section class="panel" data-c="forge"><div class="pk"><span class="ic">${icon('flame')}</span><span class="t">Opening devotional</span></div><p class="muted">${esc(wk.devotional)}</p></section>
  <section class="panel quiet" data-c="lead"><div class="pk"><span class="ic">${icon('megaphone')}</span><span class="t">${esc(BRAND.leaderTitle)} message</span></div><p class="muted">${esc(wk.pointman)}</p></section>

  <section class="panel" data-c="word"><div class="section-h"><h2 class="h3">Daily readings</h2><span class="faint num">${weekDone(w)}/7</span></div>
    <div class="list">${Array.from({ length: 7 }, (_, i) => { const n = n0 + i + 1, r = reading(n), on = store.done.has(n); return `<div class="li${n === today() ? ' now' : ''}"><button class="tick" type="button" data-done="${n}" aria-pressed="${on}" aria-label="Mark day ${n} read">${icon('check')}</button><span class="grow"><span class="t">${esc(P.nice(r.ref))}</span><br><span class="s">Day ${n} · ${esc(r.day)}${r.cat ? ' · ' + esc(r.cat) : ''} · ${fmt(dateFor(n), { month: 'short', day: 'numeric' })} · ~${minutes(r.ref)} min</span></span><button class="iconbtn" type="button" data-read="${n}" aria-label="Read day ${n}">${icon('book-open')}</button></div>`; }).join('')}</div></section>

  <section class="panel quiet" data-c="pray"><div class="pk"><span class="ic">${icon('message-circle-question')}</span><span class="t">Daily reflection</span></div><ol class="muted" style="margin-left:18px;display:grid;gap:8px">${wk.reflect.map((q) => `<li>${esc(q)}</li>`).join('')}</ol></section>
  <section class="panel" data-c="memory"><div class="pk"><span class="ic">${icon('brain')}</span><span class="t">Memory verse</span></div>${practiceBlock(wk.memory, 'wkMem')}</section>
  <section class="panel" data-c="forge"><div class="pk"><span class="ic">${icon('target')}</span><span class="t">Mission</span>${store.missions.has(w) ? `<span class="ok">${icon('check')} Done</span>` : ''}</div><p class="q">${esc(missionFor(w))}</p>${wk.alt && missionFor(w) !== wk.alt ? `<p class="faint" style="margin-top:8px">Different season of life? ${esc(wk.alt)}</p>` : ''}<button class="btn ${store.missions.has(w) ? 'done' : 'cc'}" type="button" id="wMission" style="margin-top:12px">${icon(store.missions.has(w) ? 'check-circle-2' : 'circle')} ${store.missions.has(w) ? 'Mission done' : 'Mark mission done'}</button></section>
  <section class="panel" data-c="bro"><div class="pk"><span class="ic">${icon('users')}</span><span class="t">Brotherhood discussion</span></div><ol class="muted" style="margin-left:18px;display:grid;gap:8px">${wk.discuss.map((q) => `<li>${esc(q)}</li>`).join('')}</ol><a class="btn" href="#lead-${w}" style="margin-top:14px">${icon('clipboard-list')} ${esc(BRAND.leaderTitle)} meeting guide</a></section>
  <section class="panel quiet" data-c="bro"><div class="pk"><span class="ic">${icon('notebook-pen')}</span><span class="t">End-of-week reflection</span></div><p class="q">${esc(wk.endweek)}</p><label class="sr" for="wNote">Your end-of-week reflection</label><textarea class="textarea" id="wNote" style="margin-top:10px" placeholder="Private to you">${esc(store.st.weekNotes[w] || '')}</textarea><div class="faint" id="wSaved" style="margin-top:6px">Saved privately</div></section>
  <section class="panel" data-c="pray"><div class="pk"><span class="ic">${icon('hand-heart')}</span><span class="t">Closing prayer</span></div><p class="serif" style="font-size:1.08rem;line-height:1.6">${esc(wk.prayer)}</p></section>
  ${draft}`;
  wirePractice(main, 'wkMem');
  const rer = () => { renderWeek(main, w); paintIcons(main); };
  main.querySelectorAll('[data-ref]').forEach((b) => b.onclick = () => openPassage(b.dataset.ref.replace(/;.*/, '')));
  main.querySelectorAll('[data-done]').forEach((b) => b.onclick = () => { store.setDone(+b.dataset.done); rer(); });
  main.querySelectorAll('[data-read]').forEach((b) => b.onclick = () => openReader({ day: +b.dataset.read, onDone: rer }));
  $('#wMission').onclick = () => { store.setMission(w); rer(); };
  let t = 0; $('#wNote').oninput = (e) => { clearTimeout(t); t = setTimeout(() => { store.st.weekNotes[w] = e.target.value; store.write(); $('#wSaved').textContent = 'Saved privately'; }, 500); };
}
