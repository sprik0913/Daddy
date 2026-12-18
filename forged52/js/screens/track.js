// FORGE TRACK: the 52-week discipleship curriculum, separate from the Bible-in-a-year reading plan.
// Lessons advance by completion, not by the calendar, so a missed day never puts a man "behind".
// Each lesson follows the FORGE Method: Focus, Observe, Reflect, Go deeper, Execute.
import { FLAGS, trById } from '../config.js';
import { store } from '../core/store.js';
import { json, chapter } from '../core/bible.js';
import { P } from '../core/data.js';
import { $, esc, icon, toast, paintIcons, celebrate } from '../core/ui.js';
import { openReader } from './reader.js';

export const loadTrack = () => json('data/track.json');
const st = () => (store.st.track ||= { done: {}, notes: {}, entries: {} });
const all = (T) => T.weeks.flatMap((w) => w.lessons.map((l) => ({ ...l, week: w.week })));
export function nextLesson(T) { const s = st(); const list = all(T); return list.find((l) => !s.done[l.id]) || null; }
const draft = () => (FLAGS.contentReviewed ? '' : `<div class="draft">${icon('info')}<span>FORGE Track lessons are a draft awaiting pastoral review. Scripture is the authority; test everything by it.</span></div>`);
const label = (r) => r.label;

export async function render(main, param = '') {
  const T = await loadTrack();
  if (param) return lesson(main, T, param);
  const s = st(); const list = all(T); const doneN = list.filter((l) => s.done[l.id]).length; const nx = nextLesson(T);
  main.innerHTML = `
  <header class="topbar"><a class="iconbtn" href="#journey" aria-label="Back">${icon('chevron-left')}</a></header>
  <div class="eyebrow" style="color:var(--accent)">FORGE Track</div>
  <h1 class="h1" style="margin-top:4px">52 weeks of discipleship</h1>
  <p class="lead" style="margin-top:8px">A daily study alongside your Bible reading. Each lesson follows the FORGE Method: <b>Focus</b> on a passage, <b>Observe</b> it in context, <b>Reflect</b> honestly, <b>Go deeper</b> into its teaching, and <b>Execute</b> it today.</p>
  <p class="faint" style="margin-top:6px">Lessons move forward when you finish them, not by the calendar. You are never behind.</p>
  ${nx ? `<a class="trk-next" href="#track-${nx.id}"><span class="eyebrow" style="color:var(--accent)">${doneN ? 'Continue' : 'Start'} · Week ${nx.week}</span><span class="trk-nt">${esc(nx.title)}</span><span class="faint">${esc(label(nx.focus))} · ${doneN} of ${list.length} lessons done</span></a>` : `<div class="panel" data-c="word"><p class="h3">Phase 1 complete.</p><p class="muted" style="margin-top:6px">The next phase is being written and reviewed. Keep reading your plan and running Morning Forge.</p></div>`}
  ${T.phases.map((ph) => { const ws = T.weeks.filter((w) => w.phase === ph.n); const avail = ws.length > 0;
    return `<section class="trk-ph ${avail ? '' : 'soon'}"><div class="trk-phh"><span class="trk-pn">${String(ph.n).padStart(2, '0')}</span><div><div class="h3">${esc(ph.name)}</div><div class="faint">Weeks ${ph.weeks[0]}–${ph.weeks[1]} · ${esc(ph.about)}</div></div></div>
      ${avail ? ws.map((w) => `<div class="trk-wk"><div class="eyebrow">Week ${w.week} · ${esc(w.title)}</div><p class="faint" style="margin-top:2px">${esc(w.big)}</p><div class="list" style="margin-top:8px">${w.lessons.map((l, i) => `<a class="li" href="#track-${l.id}"><span class="tick" aria-pressed="${!!s.done[l.id]}">${icon('check')}</span><span class="grow"><span class="t">Day ${i + 1}: ${esc(l.title)}</span><br><span class="s">${esc(label(l.focus))}</span></span>${icon('chevron-right')}</a>`).join('')}</div></div>`).join('') : '<p class="faint" style="margin:6px 0 0 54px">Being written and reviewed.</p>'}
    </section>`; }).join('')}
  ${draft()}`;
}

async function lesson(main, T, id) {
  const list = all(T); const k = list.findIndex((l) => l.id === id); const L = list[k];
  if (!L) { main.innerHTML = `<p class="muted">Lesson not found.</p><a class="btn" href="#track">FORGE Track</a>`; return; }
  const s = st(); const wk = T.weeks.find((w) => w.week === L.week); const day = wk.lessons.indexOf(wk.lessons.find((x) => x.id === id)) + 1;
  const f = L.focus; const done = !!s.done[id]; const nx = list[k + 1];
  main.innerHTML = `
  <header class="topbar"><a class="iconbtn" href="#track" aria-label="FORGE Track">${icon('chevron-left')}</a><span class="faint">Week ${L.week} · Day ${day}</span></header>
  <div class="eyebrow" style="color:var(--accent)">${esc(wk.title)}</div>
  <h1 class="display" style="font-size:clamp(2.6rem,12vw,4rem);margin-top:6px">${esc(L.title)}</h1>

  <section class="forge-step"><div class="fs-l">F</div><div class="fs-b"><div class="fs-k">Focus · ${esc(f.label)}</div>
    <div class="fs-pass" id="lPass">${f.t ? `<p>${esc(f.t)}</p>` : ''}</div><div class="faint" id="lTr" style="margin-top:6px">World English Bible</div>
    <button class="btn sm soft" type="button" id="lRead" style="margin-top:10px">${icon('book-open')} Read the whole chapter</button></div></section>

  <section class="forge-step"><div class="fs-l">O</div><div class="fs-b"><div class="fs-k">Observe</div><p>${esc(L.observe)}</p></div></section>

  <section class="forge-step"><div class="fs-l">R</div><div class="fs-b"><div class="fs-k">Reflect</div>
    ${L.reflect.map((q) => `<p class="fs-q">${esc(q)}</p>`).join('')}
    <label class="sr" for="lNote">Your reflection</label><textarea class="textarea" id="lNote" placeholder="Write honestly. Private to you.">${esc(s.notes[id] || '')}</textarea>
    <div class="faint" id="lSaved" style="margin-top:6px">${icon('lock')} Private journal</div></div></section>

  <section class="forge-step"><div class="fs-l">G</div><div class="fs-b"><div class="fs-k">Go deeper</div>
    <p>${esc(L.teach)}</p>
    <div class="ublk" style="margin-top:12px"><h4>Where this points to Jesus</h4><p>${esc(L.jesus)}</p></div>
    ${L.thread ? `<div class="fs-k" style="margin-top:16px">The thread · how the whole Bible ties in</div>
    <div class="rc-thread">${L.thread.map((x) => `<button type="button" class="rc-x" data-x="${x.u}|${x.c}|${x.a}"><b>${esc(x.label)}</b><span>${esc(x.why)}</span></button>`).join('')}</div>`
    : `<div class="fs-k" style="margin-top:16px">Cross-references</div>
    <div class="refs" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${(L.xrefs || []).map((r) => `<button class="refbtn" type="button" data-x="${r.u}|${r.c}|${r.a}">${icon('book-open')}${esc(r.label)}</button>`).join('')}</div>`}
    ${L.real ? `<div class="rc-real"><div class="rc-sec" style="color:var(--flame)">${icon('flame')} Straight talk</div><p>${esc(L.real)}</p></div>` : ''}
    ${L.line ? `<div class="rc-take">${esc(L.line)}</div>` : ''}</div></section>

  <section class="forge-step"><div class="fs-l">E</div><div class="fs-b"><div class="fs-k">Execute</div>
    <p class="fs-do">${esc(L.execute)}</p>
    <a class="sec-row" href="#secret-silence" style="margin-top:14px"><div class="grow"><div class="eyebrow c">Be still · 5 minutes</div><div class="muted" style="font-size:.94rem">Sit in silence with this. Bring your fears to God without trying to fix them.</div></div>${icon('wind')}</a>
    <div class="ublk" style="margin-top:14px"><h4>Pray</h4><p class="verse" style="font-size:1.02rem">${esc(L.pray)}</p></div>
    <div class="acts"><button class="btn ${done ? 'done' : 'cc'}" type="button" id="lDone">${done ? icon('check-circle-2') + ' Lesson complete' : icon('flame') + ' I’ll execute this today'}</button>
    ${nx ? `<a class="btn ghost" href="#track-${nx.id}">Next ${icon('chevron-right')}</a>` : ''}</div></div></section>
  ${draft()}`;
  paintIcons(main);
  // focus passage in the chosen translation (licensed text is fetched, never stored)
  const pref = store.prefs.translation || 'nlt';
  chapter({ usfm: f.u, name: P.BOOKNAME[f.u], ch: f.c, v1: f.a, v2: f.b }, pref).then((r) => {
    const box = $('#lPass'); if (!box || !r.verses.length) return;
    box.innerHTML = r.verses.map((v) => `<p><sup>${v.n}</sup> ${esc(v.t)}</p>`).join('');
    $('#lTr').textContent = r.notice || trById('web').notice;
  }).catch(() => {});
  $('#lRead').onclick = () => openReader({ chapters: [{ usfm: f.u, name: P.BOOKNAME[f.u], ch: f.c }], startV: f.a, title: `${P.BOOKNAME[f.u]} ${f.c}` });
  main.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => { const [u, c, a] = b.dataset.x.split('|'); openReader({ chapters: [{ usfm: u, name: P.BOOKNAME[u], ch: +c }], startV: +a, title: `${P.BOOKNAME[u]} ${c}` }); });
  let t = 0; $('#lNote').oninput = (e) => { clearTimeout(t); const v = e.target.value; $('#lSaved').textContent = 'Saving…'; t = setTimeout(() => {
    s.notes[id] = v; const eid = s.entries[id];
    if (eid && store.st.journal.find((x) => x.id === eid)) { if (v.trim()) store.updateEntry(eid, { body: v }); else { store.deleteEntry(eid); delete s.entries[id]; } }
    else if (v.trim()) { const en = store.addEntry({ type: 'reflection', title: 'FORGE: ' + L.title, body: v, ref: f.label, tags: ['forge-track'] }); s.entries[id] = en.id; }
    store.write(); $('#lSaved').textContent = 'Saved to your private journal'; }, 600); };
  $('#lDone').onclick = () => { if (s.done[id]) { delete s.done[id]; store.write(); return lesson(main, T, id); } s.done[id] = P.iso(new Date()); store.mark('track'); store.write(); celebrate(); toast('Now go execute it.'); lesson(main, T, id); };
}
