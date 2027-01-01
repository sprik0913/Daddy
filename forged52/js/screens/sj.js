// SCRIPTURE JOURNALING: a few verses a day, written out by hand, with silence before God and a listening step.
// The FORGE method: Be still, then Find it, Observe, Reflect, Go to God (listen, then pray), Execute.
// Studies live in data/sj.json (built from content/sj). Everything a man writes stays private on his device
// and in his own cloud row. Passage text shows in his chosen translation (licensed text is fetched live,
// never stored); the bundled WEB is the offline fallback.
// Routes: #scripture, #scripture-<series>, #scripture-<series>-<day>, #scripture-print-<series>-<week>,
//         #scripture-print-blank, #scripture-entries
import { FLAGS } from '../config.js';
import { store } from '../core/store.js';
import { json, chapter } from '../core/bible.js';
import { P } from '../core/data.js';
import { $, esc, icon, paintIcons, toast, share, celebrate, fmt } from '../core/ui.js';
import { timer, stopTimer } from './secret.js';
import { DISCERN, DISCERN_NOTE } from '../core/secretdata.js';

export const PATHS = [
  { id: 'year', icon: 'book-open', title: 'Bible in a year', sub: 'Read the whole Bible in 52 weeks. About 15 minutes a day, with a recap and devotional.' },
  { id: 'journal', icon: 'pen-line', title: 'Scripture journaling', sub: 'A few verses a day. Be still, write it out, listen and pray. About 20 minutes. Great with a small group.' },
  { id: 'devo', icon: 'flame', title: 'Daily devotional', sub: 'One verse and a short devotional every day. About 5 minutes. A good place to start.' },
];
export const METHOD = [
  { k: 'S', title: 'Be still', sub: 'Quiet your heart before you open the Word.', icon: 'wind' },
  { k: 'F', title: 'Find it', sub: 'Read slowly. Write the key verse out by hand.', icon: 'pen-line' },
  { k: 'O', title: 'Observe', sub: 'What does it say? Who, what, where, why?', icon: 'search' },
  { k: 'R', title: 'Reflect', sub: 'What does it show me about God, and about me?', icon: 'lightbulb' },
  { k: 'G', title: 'Go to God', sub: 'Sit in silence and listen. Then pray it back.', icon: 'hand-heart' },
  { k: 'E', title: 'Execute', sub: 'One thing I will do today because of this.', icon: 'target' },
];
const OBSERVE = ['Who is speaking, and to whom?', 'What is happening? What came right before this?', 'Which words or ideas repeat?', 'Is there a command, a promise, a warning or an example?', 'What does it say about God?'];
const STILL = 'Lord, I am here. Quiet my mind. Speak, for your servant is listening.';
const STILL_REF = '1 Samuel 3:10';
const LISTEN_NOTE = 'Ask: Lord, what are you saying to me through this? Then wait. Don’t rush to fill the quiet. A verse may stand out, a person may come to mind, or something may need confessing. Sometimes there’s only stillness, and that’s okay: God is present when you don’t sense anything.';

let cache = null;
export const loadSJ = async () => (cache ||= await json('data/sj.json'));
const box = () => (store.st.sj ||= { active: '', s: {} });
const rec = (id) => (box().s[id] ||= { started: P.iso(new Date()), days: {} });
const flat = (s) => s.weeks.flatMap((w, wi) => w.days.map((d) => ({ ...d, wi })));
const doneCount = (s) => Object.values(box().s[s.id]?.days || {}).filter((d) => d.done).length;
export const nextDay = (s) => { const r = box().s[s.id]?.days || {}; const n = flat(s).findIndex((_, i) => !r[i + 1]?.done); return n < 0 ? 0 : n + 1; };
export async function activeSeries() { const S = await loadSJ(); const id = box().active; return S.series.find((s) => s.id === id) || S.series[0]; }
const COLORS = { word: 'word', forge: 'forge', lead: 'lead', ach: 'ach', father: 'father', pray: 'pray' };

// Today card for men on the journaling path
export async function todayCard(el) {
  if (!el) return; const s = await activeSeries().catch(() => null); if (!s) return;
  const n = nextDay(s), days = flat(s), d = days[(n || 1) - 1], all = days.length, k = doneCount(s);
  const todayDone = Object.values(box().s[s.id]?.days || {}).some((x) => x.done && x.date === P.iso(new Date()));
  el.innerHTML = `<section class="panel rise sj-today" data-c="${COLORS[s.color] || 'word'}">
    <div class="pk"><span class="ic">${icon('pen-line')}</span><span class="t">Scripture journaling</span><span class="r">${todayDone ? `${icon('check')} Journaled today` : `Day ${n || all} of ${all}`}</span></div>
    <div class="eyebrow c" style="margin-top:2px">${esc(s.title)}</div>
    <h2 class="ref-big" style="margin-top:6px">${esc(n ? d.title : 'Study complete')}</h2>
    <div class="faint" style="margin-top:4px">${n ? esc(d.ref.label) + ' · about 20 minutes' : 'Pick your next study'}</div>
    <div class="prog" style="margin-top:12px" aria-label="Study progress"><i style="width:${Math.round(k / all * 100)}%"></i></div>
    <div class="acts"><a class="btn cc" href="#scripture-${s.id}${n ? '-' + n : ''}">${icon(todayDone ? 'rotate-ccw' : 'pen-line')} ${n ? (todayDone ? 'Journal another day' : k ? 'Continue journaling' : 'Start journaling') : 'See the study'}</a><a class="btn ghost" href="#scripture">All studies</a></div>
  </section>`;
  paintIcons(el);
}

export async function render(main, param = '') {
  stopTimer(); document.body.classList.remove('sp-focus'); const nav = $('#nav'); if (nav) nav.hidden = false;
  const S = await loadSJ();
  const [a, b, c] = param.split('-');
  if (a === 'print') return printView(main, S, b, c);
  if (a === 'entries') return entries(main, S);
  const s = S.series.find((x) => x.id === a);
  if (s && b) { await session(main, s, +b); if (nav) nav.hidden = true; document.body.classList.add('sp-focus'); return () => { stopTimer(); document.body.classList.remove('sp-focus'); }; }
  if (s) return seriesView(main, s);
  return home(main, S);
}

// ---------- home ----------
function home(main, S) {
  const act = S.series.find((x) => x.id === box().active);
  const path = store.prefs.path || 'year';
  main.innerHTML = `
  <div class="topbar"><a class="iconbtn" href="#study" aria-label="Back">${icon('arrow-left')}</a><div class="eyebrow">Study</div><a class="iconbtn" href="#scripture-entries" aria-label="My journal entries">${icon('notebook-pen')}</a></div>
  <section class="sj-hero rise">
    <div class="eyebrow c">Scripture journaling</div>
    <h1 class="display">Slow down.<br>Write it out.<br>Hear from God.</h1>
    <p class="lead" style="margin-top:10px">A few verses a day, with a pen in your hand. Be still before God, read slowly, write the verse out, listen and pray, then go live it. Do it alone, or with your small group, five days a week.</p>
  </section>

  <section class="section">
    <div class="section-h"><h2 class="h2">How do you want to meet God in his Word?</h2></div>
    <p class="muted" style="margin-top:4px">Pick what fits your season. It sets what leads your Today screen. You can switch anytime; nothing is lost.</p>
    <div class="sj-paths" id="sjPaths">${PATHS.map((p) => `<button class="option" type="button" data-path="${p.id}" aria-pressed="${path === p.id}">${icon(p.icon)}<span><b>${esc(p.title)}</b><span>${esc(p.sub)}</span></span></button>`).join('')}</div>
  </section>

  ${act ? `<section class="section">${continueCard(act)}</section>` : ''}

  <section class="section">
    <div class="section-h"><h2 class="h2">The FORGE method</h2><span class="faint">Every day, same rhythm</span></div>
    <ol class="sj-method">${METHOD.map((m) => `<li><span class="sj-k">${m.k}</span><span><b>${esc(m.title)}</b><span>${esc(m.sub)}</span></span></li>`).join('')}</ol>
    <p class="faint" style="margin-top:10px">Grab a notebook. Writing by hand slows you down and helps the Word stick. You can also type in the app; it stays private.</p>
  </section>

  <section class="section">
    <div class="section-h"><h2 class="h2">Choose a study</h2><span class="faint">${S.series.length} studies · ${S.series.reduce((n, s) => n + flat(s).length, 0)} days</span></div>
    <div class="sj-grid">${S.series.map((s) => seriesCard(s)).join('')}</div>
  </section>

  <section class="section">
    <div class="panel quiet" data-c="lead">
      <div class="pk"><span class="ic">${icon('users')}</span><span class="t">For small groups</span></div>
      <p class="muted">Every study runs five days a week with a small-group guide for each week: discussion questions built around what the guys wrote. Pick a study together, journal on your own during the week, then meet and share. Print the pages if your guys like paper.</p>
      <div class="acts"><a class="btn soft" href="#scripture-print-blank">${icon('printer')} Print blank journal pages</a></div>
    </div>
  </section>
  ${FLAGS.contentReviewed ? '' : '<p class="faint" style="margin-top:16px;font-size:.8rem">Original FORGED52 studies, a draft awaiting pastoral review. Scripture is the authority.</p>'}`;
  paintIcons(main);
  $('#sjPaths').onclick = (e) => { const b = e.target.closest('[data-path]'); if (!b) return; store.setPref('path', b.dataset.path); $('#sjPaths').querySelectorAll('[data-path]').forEach((x) => x.setAttribute('aria-pressed', x === b)); toast(b.dataset.path === 'journal' ? 'Scripture journaling now leads your Today screen' : b.dataset.path === 'devo' ? 'The devotional now leads your Today screen' : 'Bible in a year leads your Today screen'); };
}
function seriesCard(s) {
  const k = doneCount(s), all = flat(s).length;
  return `<a class="sj-card" data-c="${COLORS[s.color] || 'word'}" href="#scripture-${s.id}"><span class="sj-tag">${esc(s.tag)}</span><b>${esc(s.title)}</b><span class="faint">${esc(s.sub)}</span>${k ? `<span class="prog"><i style="width:${Math.round(k / all * 100)}%"></i></span><span class="faint">${k === all ? 'Complete' : `${k} of ${all} days`}</span>` : ''}</a>`;
}
function continueCard(s) {
  const n = nextDay(s), d = flat(s)[(n || 1) - 1];
  return `<a class="panel sj-cont" data-c="${COLORS[s.color] || 'word'}" href="#scripture-${s.id}${n ? '-' + n : ''}"><div class="eyebrow c">${n ? 'Continue' : 'Complete'} · ${esc(s.title)}</div><div class="h3" style="margin-top:4px">${n ? `Day ${n}: ${esc(d.title)}` : 'You finished this study. Well done.'}</div><div class="faint">${n ? esc(d.ref.label) : 'Pick your next one below'}</div></a>`;
}

// ---------- one study ----------
function seriesView(main, s) {
  const r = box().s[s.id]?.days || {}; const days = flat(s); const n = nextDay(s); let i = 0;
  main.innerHTML = `
  <div class="topbar"><a class="iconbtn" href="#scripture" aria-label="Back">${icon('arrow-left')}</a><div class="eyebrow">${esc(s.tag)}</div><button class="iconbtn" type="button" id="sjShare" aria-label="Invite your group">${icon('share-2')}</button></div>
  <section class="sj-hero rise" data-c="${COLORS[s.color] || 'word'}">
    <div class="eyebrow c">${esc(s.sub)}</div>
    <h1 class="h1" style="margin-top:6px">${esc(s.title)}</h1>
    <p class="lead" style="margin-top:8px">${esc(s.about)}</p>
    <div class="prog" style="margin-top:14px"><i style="width:${Math.round(doneCount(s) / days.length * 100)}%"></i></div>
    <div class="faint" style="margin-top:6px">${doneCount(s)} of ${days.length} days journaled</div>
    <div class="acts"><a class="btn cc" href="#scripture-${s.id}-${n || 1}" id="sjGo">${icon('pen-line')} ${n ? (doneCount(s) ? `Continue · Day ${n}` : 'Start Day 1') : 'Read it again'}</a></div>
  </section>
  ${s.weeks.map((w, wi) => `<section class="section">
    <div class="section-h"><h2 class="h2">Week ${wi + 1}: ${esc(w.t)}</h2></div>
    ${w.mission ? `<div class="sj-mission"><span class="sj-mk">${icon('target')} This week's mission</span><p>${esc(w.mission)}</p></div>` : ''}
    <div class="list">${w.days.map((d) => { i++; const x = r[i]; return `<a class="li" href="#scripture-${s.id}-${i}"><span class="sj-n ${x?.done ? 'on' : ''}">${x?.done ? icon('check') : i}</span><span class="grow"><span class="t">${esc(d.title)}</span><br><span class="s">${esc(d.ref.label)}${x?.e ? ' · ' + esc(x.e.slice(0, 60)) : ''}</span></span>${icon('chevron-right')}</a>`; }).join('')}</div>
    <details class="understand sj-group"><summary>${icon('users')} Small-group guide ${icon('chevron-right').replace('aria-hidden', 'class="chev" aria-hidden')}</summary>
      <div class="ublk"><h4>Open</h4><p>Pray briefly. Then go around: what verse did you write out this week, and why that one?</p></div>
      <div class="ublk"><h4>Discuss</h4><ol class="sp-ol">${w.group.map((q) => `<li>${esc(q)}</li>`).join('')}</ol></div>
      <div class="ublk"><h4>Listen together</h4><p>Take two minutes of silence as a group. Ask God what he’s saying to each of you. Then share anything you sensed, and test it together against Scripture.</p></div>
      <div class="ublk"><h4>Close</h4><p>Everyone shares one Execute step for the coming week. Pray for each other by name.</p></div>
      <div class="acts"><a class="btn sm soft" href="#scripture-print-${s.id}-${wi + 1}">${icon('printer')} Print this week</a><button class="btn sm ghost" type="button" data-wshare="${wi}">${icon('share-2')} Send to the group</button></div>
    </details>
  </section>`).join('')}`;
  paintIcons(main);
  $('#sjGo').addEventListener('click', () => { box().active = s.id; store.write(false); });
  const url = `${location.origin}${location.pathname}#scripture-${s.id}`;
  $('#sjShare').onclick = () => share({ title: s.title, text: `Let's journal through ${s.title} together on FORGED52. A few verses a day, then we meet and talk.`, url });
  main.querySelectorAll('[data-wshare]').forEach((b) => b.onclick = () => { const w = s.weeks[+b.dataset.wshare]; share({ title: `${s.title} · Week ${+b.dataset.wshare + 1}`, text: `${s.title}, Week ${+b.dataset.wshare + 1}: ${w.t}\n\nThis week:\n${w.days.map((d) => `• ${d.ref.label}: ${d.title}`).join('\n')}\n\nWhen we meet:\n${w.group.map((q, k) => `${k + 1}. ${q}`).join('\n')}`, url }); });
}

// ---------- a journaling session ----------
const STEPS = ['still', 'find', 'observe', 'reflect', 'god', 'execute'];
async function session(main, s, n) {
  const days = flat(s); if (n < 1 || n > days.length) n = 1;
  const d = days[n - 1]; box().active = s.id; const r = rec(s.id); const e = (r.days[n] ||= {}); store.write(false);
  let step = e.done ? 1 : (e.step || 0);
  const save = (k, v) => { e[k] = v; e.at = Date.now(); store.write(false); };
  const ta = (k, ph, rows = 4) => `<label class="sr" for="sj_${k}">${esc(ph)}</label><textarea class="textarea sj-ta" id="sj_${k}" data-k="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(e[k] || '')}</textarea>`;
  const bodies = {
    still: () => `<div class="eyebrow c">Be still</div><h2 class="display sp-h" style="margin-top:6px">Before you read, be with him.</h2>
      <figure class="sp-verse"><blockquote>${esc(STILL)}</blockquote><figcaption>Pray it, based on ${STILL_REF}</figcaption></figure>
      <p class="muted" style="margin-top:12px">Put the phone face down when the timer starts. Breathe. Let the noise settle. You’re not trying to feel something; you’re showing up.</p>
      <div class="sp-timer" id="sjStill"></div>`,
    find: () => `<div class="eyebrow c">F · Find it</div><h2 class="h1" style="margin-top:6px">${esc(d.title)}</h2>
      <div class="faint" style="margin-top:4px">${esc(d.ref.label)}</div>
      <div class="sj-look">${icon('eye')} <span><b>Look for:</b> ${esc(d.look)}</span></div>
      <div class="sj-passage" id="sjText"><p class="faint">Loading the passage…</p></div>
      <div class="sj-write"><div class="label">Write it out</div><p class="serif sj-wv" id="sjWrite">${esc(d.write.t)}</p><div class="faint" id="sjWriteRef">${esc(d.write.label)} · WEB</div>
        <p class="muted" style="margin-top:10px">Copy this verse by hand in your journal, slowly. Or type it here.</p>
        <label class="sj-check"><input type="checkbox" id="sjWrote" ${e.wrote ? 'checked' : ''}> I wrote it out by hand</label>
        ${ta('f', 'Type the verse, if you’re not using paper', 3)}</div>`,
    observe: () => `<div class="eyebrow c">O · Observe</div><h2 class="h1" style="margin-top:6px">What does it say?</h2>
      <p class="muted" style="margin-top:6px">Don’t jump to what it means for you yet. Look at what’s actually there.</p>
      <ul class="sj-qs">${OBSERVE.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>
      <button class="link" type="button" data-reread>${icon('book-open')} Read the passage again</button>
      ${ta('o', 'What I notice in the passage', 5)}`,
    reflect: () => `<div class="eyebrow c">R · Reflect</div><h2 class="h1" style="margin-top:6px">What does it mean for me?</h2>
      <div class="sj-ask">${esc(d.ask)}</div>
      <p class="muted" style="margin-top:10px">Also ask: What does this show me about God? Where is Jesus in this? What is it exposing in me?</p>
      ${ta('r', 'Be honest. Nobody sees this but you.', 6)}`,
    god: () => `<div class="eyebrow c">G · Go to God</div><h2 class="h1" style="margin-top:6px">Listen. Then pray.</h2>
      <div class="sj-sub">${icon('ear')} <b>Listen</b></div>
      <p class="muted">${esc(LISTEN_NOTE)}</p>
      <div class="sp-timer" id="sjListen"></div>
      ${ta('l', 'What I sense God saying (test it against Scripture)', 4)}
      <details class="understand"><summary>${icon('shield-check')} How do I know it’s God? ${icon('chevron-right').replace('aria-hidden', 'class="chev" aria-hidden')}</summary>
        <div class="ublk"><ol class="sp-ol">${DISCERN.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><p class="faint" style="margin-top:8px">${esc(DISCERN_NOTE)}</p></div></details>
      <div class="sj-sub" style="margin-top:20px">${icon('hand-heart')} <b>Pray</b></div>
      <p class="muted">Turn the verse into a prayer. Thank him, confess, ask. Use his words, then your own.</p>
      ${ta('g', 'Lord, ...', 5)}`,
    execute: () => `<div class="eyebrow c">E · Execute</div><h2 class="h1" style="margin-top:6px">One thing. Today.</h2>
      ${d.dare ? `<button type="button" class="sj-dare${e.dared ? ' on' : ''}" id="sjDare" aria-pressed="${!!e.dared}"><span class="sj-dk">${icon('zap')} Today's dare</span><span class="sj-dt">${esc(d.dare)}</span><span class="sj-dc">${icon('check')} <span>${e.dared ? 'Done. Well fought.' : 'Tap when you\'ve done it'}</span></span></button>` : ''}
      <p class="muted" style="margin-top:12px">Or write your own: one specific thing you will do today because of what God showed you. Who, what, when.</p>
      ${ta('e', 'Today I will ...', 3)}
      <div class="acts"><button class="btn cc" type="button" id="sjFinish">${icon(e.done ? 'check-circle-2' : 'flame')} ${e.done ? 'Saved' : 'Finish and save'}</button></div>
      <div id="sjDone"></div>`,
  };
  const draw = () => {
    stopTimer(); save('step', step);
    main.innerHTML = `<div class="sj-sess">
      <div class="sj-top"><a class="iconbtn" href="#scripture-${s.id}" aria-label="Close">${icon('x')}</a>
        <div class="sp-dots" role="tablist" aria-label="Steps">${STEPS.map((k, i) => `<button type="button" class="sp-dot ${i === step ? 'on' : ''} ${i < step || (e[STEPS[i]] ) ? 'done' : ''}" data-go="${i}" aria-label="${METHOD[i].title}">${METHOD[i].k}</button>`).join('')}</div>
        <span class="faint num">Day ${n}</span></div>
      <div class="sj-body rise">${bodies[STEPS[step]]()}</div>
      <div class="sp-nav"><button class="btn ghost" type="button" id="sjBack" ${step ? '' : 'style="visibility:hidden"'}>${icon('arrow-left')} Back</button>
        ${step < STEPS.length - 1 ? `<button class="btn cc" type="button" id="sjNext">${step === 0 ? 'I’m ready' : 'Next'} ${icon('arrow-right')}</button>` : ''}</div>
      ${FLAGS.contentReviewed ? '' : '<p class="faint" style="margin-top:14px;font-size:.78rem;text-align:center">Original FORGED52 study, a draft awaiting pastoral review.</p>'}</div>`;
    paintIcons(main); scrollTo(0, 0);
    main.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => { step = +b.dataset.go; draw(); });
    $('#sjBack').onclick = () => { step--; draw(); };
    $('#sjNext')?.addEventListener('click', () => { step++; draw(); });
    main.querySelectorAll('.sj-ta').forEach((t) => { let tm = 0; t.oninput = () => { clearTimeout(tm); tm = setTimeout(() => save(t.dataset.k, t.value), 400); }; t.onblur = () => save(t.dataset.k, t.value); });
    if (STEPS[step] === 'still') timer($('#sjStill'), 2, { onDone: () => save('still', true) });
    if (STEPS[step] === 'god') timer($('#sjListen'), 2, { onDone: () => save('listened', true) });
    if (STEPS[step] === 'find') { passage($('#sjText'), d); writeVerse(d); $('#sjWrote').onchange = (ev) => save('wrote', ev.target.checked); }
    main.querySelector('[data-reread]')?.addEventListener('click', () => { step = 1; draw(); });
    $('#sjFinish')?.addEventListener('click', () => finish());
    $('#sjDare')?.addEventListener('click', (ev) => { const b = ev.currentTarget; save('dared', !e.dared); b.classList.toggle('on', !!e.dared); b.setAttribute('aria-pressed', !!e.dared); b.querySelector('.sj-dc span').textContent = e.dared ? 'Done. Well fought.' : 'Tap when you\'ve done it'; if (e.dared) navigator.vibrate?.(30); });
  };
  const finish = () => {
    main.querySelectorAll('.sj-ta').forEach((t) => { e[t.dataset.k] = t.value; });
    const first = !e.done; e.done = true; e.date = e.date || P.iso(new Date()); e.at = Date.now();
    if (first) { store.mark('sj'); store.mark('journal'); }
    store.write(); if (first) celebrate('var(--accent)');
    const nx = n < days.length ? n + 1 : 0;
    $('#sjDone').innerHTML = `<div class="panel quiet sj-fin" data-c="${COLORS[s.color] || 'word'}" style="margin-top:18px">
      <div class="eyebrow c">${icon('check')} Day ${n} journaled</div>
      <p class="serif" style="margin-top:8px;font-size:1.05rem">“${esc(d.write.t)}”</p><div class="faint">${esc(d.write.label)}</div>
      ${e.e ? `<p style="margin-top:12px"><b>Today I will:</b> ${esc(e.e)}</p>` : ''}
      <div class="acts">${nx ? `<a class="btn cc" href="#scripture-${s.id}-${nx}">Day ${nx} ${icon('arrow-right')}</a>` : `<a class="btn cc" href="#scripture">Pick your next study</a>`}
        <button class="btn ghost" type="button" id="sjShareDay">${icon('share-2')} Share with a brother</button><a class="btn ghost" href="#today">Today</a></div></div>`;
    const fb = $('#sjFinish'); fb.innerHTML = `${icon('check-circle-2')} Saved`; paintIcons(main);
    $('#sjShareDay').onclick = () => share({ title: d.title, text: `${d.write.label}: “${d.write.t}”${e.e ? `\n\nWhat I'm doing about it today: ${e.e}` : ''}\n\n(${s.title}, Day ${n} on FORGED52)` });
  };
  draw();
}
async function passage(el, d, { notice = true } = {}) {
  const v = d.ref; const pref = store.prefs.translation || 'nlt';
  try {
    const res = await chapter({ usfm: v.u, name: P.BOOKNAME[v.u], ch: v.c, v1: v.a, v2: v.b }, pref);
    if (!el.isConnected) return;
    el.innerHTML = `<p class="sj-ptext">${res.verses.map((x) => `<sup>${x.n}</sup>${esc(x.t)}`).join(' ')}</p><div class="faint" style="margin-top:6px">${esc(v.label)} · ${esc(res.translation)}</div>${notice && res.notice ? `<p class="faint" style="font-size:.72rem;margin-top:6px">${esc(res.notice)}</p>` : ''}`;
  } catch { el.innerHTML = '<p class="faint">The passage loads when you are online the first time. Open it in your Bible for now.</p>'; }
}
function writeVerse(d) {
  const v = d.write; const pref = store.prefs.translation || 'nlt'; if (pref === 'web') return;
  chapter({ usfm: v.u, name: P.BOOKNAME[v.u], ch: v.c, v1: v.a, v2: v.b }, pref).then((res) => {
    if (!res || res.translation === 'WEB' || !res.verses.length) return;
    const t = $('#sjWrite'), f = $('#sjWriteRef'); if (t) t.textContent = res.verses.map((x) => x.t).join(' '); if (f) f.textContent = `${v.label} · ${res.translation}`;
  }).catch(() => {});
}

// ---------- my entries ----------
function entries(main, S) {
  const list = [];
  for (const s of S.series) { const days = flat(s); for (const [i, x] of Object.entries(box().s[s.id]?.days || {})) if (x.done || x.o || x.r || x.e) list.push({ s, i: +i, d: days[i - 1], x }); }
  list.sort((a, b) => (b.x.at || 0) - (a.x.at || 0));
  main.innerHTML = `<div class="topbar"><a class="iconbtn" href="#scripture" aria-label="Back">${icon('arrow-left')}</a><div class="eyebrow">Private</div><span></span></div>
  <h1 class="h1">My Scripture journal</h1><p class="lead" style="margin-top:6px">${list.length ? `${list.length} day${list.length > 1 ? 's' : ''} with God in his Word.` : 'Nothing yet.'} Only you can see this.</p>
  <div class="section">${list.length ? list.map(({ s, i, d, x }) => d ? `<details class="panel quiet sj-entry" data-c="${COLORS[s.color] || 'word'}"><summary><div class="eyebrow c">${esc(s.title)} · Day ${i}${x.date ? ' · ' + esc(fmt(new Date(x.date + 'T12:00'), { month: 'short', day: 'numeric' })) : ''}</div><div class="h3">${esc(d.title)}</div><div class="faint">${esc(d.ref.label)}</div></summary>
    ${[['o', 'Observe'], ['r', 'Reflect'], ['l', 'What I sensed'], ['g', 'Prayer'], ['e', 'Execute']].filter(([k]) => x[k]).map(([k, l]) => `<div class="ublk"><h4>${l}</h4><p style="white-space:pre-line">${esc(x[k])}</p></div>`).join('')}
    <div class="acts"><a class="btn sm soft" href="#scripture-${s.id}-${i}">Open</a></div></details>` : '').join('') : `<div class="card flat" style="text-align:center">${icon('pen-line')}<p class="muted" style="margin-top:8px">Your journaling shows up here. <a class="link" href="#scripture">Pick a study</a>.</p></div>`}</div>`;
  paintIcons(main);
}

// ---------- print ----------
function printView(main, S, sid, wk) {
  const blank = sid === 'blank'; const s = S.series.find((x) => x.id === sid); const w = s && s.weeks[(+wk || 1) - 1];
  const lines = (k) => `<div class="pj-lines">${'<i></i>'.repeat(k)}</div>`;
  const page = (d, label) => `<section class="pj-page">
    <div class="pj-head"><b>FORGED52 · Scripture journal</b><span>${esc(label)}</span></div>
    <h2>${d ? esc(d.title) : 'Date: ____________'}</h2><div class="pj-ref">${d ? esc(d.ref.label) : 'Passage: ______________________'}</div>
    ${d ? `<p class="pj-look"><b>Look for:</b> ${esc(d.look)}</p><div class="pj-text" data-pj="${d.ref.u}.${d.ref.c}.${d.ref.a}.${d.ref.b}"></div>` : ''}
    <h3>S · Be still</h3><p class="pj-note">Two minutes of quiet. “Speak, Lord, for your servant is listening.”</p>
    <h3>F · Find it: write ${d ? esc(d.write.label) : 'the verse that grabs you'} out by hand</h3>${lines(4)}
    <h3>O · Observe: what does it say?</h3>${lines(4)}
    <h3>R · Reflect: ${d ? esc(d.ask) : 'what does it show me about God, and about me?'}</h3>${lines(4)}
    <h3>G · Go to God: what I sensed in the silence, and my prayer</h3>${lines(5)}
    <h3>E · Execute: today I will</h3>${lines(2)}
  </section>`;
  const days = w ? w.days : [];
  main.innerHTML = `<div class="topbar no-print"><a class="iconbtn" href="${s ? '#scripture-' + s.id : '#scripture'}" aria-label="Back">${icon('arrow-left')}</a><div class="eyebrow">Print</div><span></span></div>
  <div class="no-print"><h1 class="h1">${blank ? 'Blank journal pages' : esc(s ? `${s.title} · Week ${+wk || 1}` : 'Print')}</h1>
    <p class="muted" style="margin-top:6px">${blank ? 'Print as many as you like. Works with any passage.' : 'One page per day plus the small-group guide. Passages print in your chosen translation.'}</p>
    <div class="acts"><button class="btn cc" type="button" id="pjGo">${icon('printer')} Print</button></div></div>
  <div class="pj">${blank ? page(null, 'Any day') + page(null, 'Any day') : w ? days.map((d, i) => page(d, `${s.title} · Week ${+wk || 1}, Day ${i + 1}`)).join('') + `<section class="pj-page"><div class="pj-head"><b>FORGED52 · Small-group guide</b><span>${esc(s.title)} · Week ${+wk || 1}</span></div><h2>${esc(w.t)}</h2>
    <h3>Open</h3><p>Pray briefly. Go around: what verse did you write out this week, and why that one?</p><h3>Discuss</h3><ol>${w.group.map((q) => `<li>${esc(q)}</li>`).join('')}</ol>
    <h3>Listen together</h3><p>Two minutes of silence. Ask God what he’s saying to each of you. Share what you sensed and test it against Scripture.</p><h3>Close</h3><p>Everyone shares one Execute step. Pray for each other by name.</p>
    <h3>Notes</h3>${lines(8)}</section>` : '<p class="muted">That week isn’t in this study.</p>'}</div>`;
  paintIcons(main);
  main.querySelectorAll('[data-pj]').forEach((el) => { const [u, c, a, b] = el.dataset.pj.split('.'); passage(el, { ref: { u, c: +c, a: +a, b: +b, label: `${P.BOOKNAME[u]} ${c}:${a}–${b}` } }, { notice: true }); });
  $('#pjGo').onclick = () => print();
}

