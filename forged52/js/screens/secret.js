// TIME WITH GOD: daily time with God in six practices (Be still, Word, Worship, Pray honestly, Listen, Obey),
// plus a library of guided spiritual practices. This is the heartbeat of FORGED52: not spiritual performance,
// but time with Jesus. Everything written here is private to this device and the user's own backup.
//   #time              the daily six-step time with God
//   #time-practices  the practice library
//   #time-<id>         one guided practice
import { FLAGS } from '../config.js';
import { store } from '../core/store.js';
import { today, reading, loadDailyRecap, P } from '../core/data.js';
import { verseText } from '../core/bible.js';
import { pick } from '../core/daily.js';
import { STEPS, STILL_PRAYER, SILENCE_NOTE, HARD_QUESTIONS, ATTRIBUTES, PRAY_PROMPTS, OBEY_KINDS, DISCERN, DISCERN_NOTE, PRACTICES, GOAL } from '../core/secretdata.js';
import { $, esc, icon, toast, paintIcons, celebrate } from '../core/ui.js';
import { openReader } from './reader.js';
import { devoFor, mountDevo } from './devo.js';

const PSALMS = [8, 19, 23, 29, 34, 46, 63, 84, 91, 95, 96, 100, 103, 121, 139, 145, 146, 148];
const iso = () => P.iso(new Date());
const box = () => (store.st.secret ||= { days: {}, practices: {} });
export const dayRec = (d = iso()) => box().days[d] || null;
const rec = () => { const b = box(); return (b.days[iso()] ||= { steps: {}, pray: '', listen: '', obey: null, at: new Date().toISOString() }); };
export const hardQuestion = (d = new Date()) => pick(HARD_QUESTIONS, d, 7);
export const attributeFor = (d = new Date()) => pick(ATTRIBUTES, d, 13);
const draft = () => (FLAGS.contentReviewed ? '' : `<div class="draft">${icon('info')}<span>Devotional content is a draft awaiting pastoral review. Scripture is the authority; test everything by it.</span></div>`);
const refLabel = (u, c, a, b) => `${P.BOOKNAME[u]} ${c}:${a}${b && b !== a ? '–' + b : ''}`;
const openRef = (u, c, a) => openReader({ chapters: [{ usfm: u, name: P.BOOKNAME[u], ch: +c }], startV: +a, title: `${P.BOOKNAME[u]} ${c}` });

// ---------- silence timer (shared) ----------
let active = null; // the running timer, stopped on navigation
export function stopTimer() { if (active) { active.stop(); active = null; } }
export function timer(el, mins, { onDone, choices = [2, 5, 10] } = {}) {
  let total = mins * 60000, left = total, end = 0, iv = 0, lock = null;
  const draw = () => {
    const s = Math.max(0, Math.ceil(left / 1000)); const f = total ? 1 - left / total : 0;
    el.querySelector('.sp-time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    el.querySelector('.sp-ring .val').style.strokeDashoffset = String(100 - f * 100);
  };
  const wake = async (on) => { try { if (on && 'wakeLock' in navigator) lock = await navigator.wakeLock.request('screen'); else if (!on && lock) { await lock.release(); lock = null; } } catch { /* not supported */ } };
  const tick = () => { left = end - Date.now(); if (left <= 0) { left = 0; finish(); } draw(); };
  const finish = () => { clearInterval(iv); iv = 0; wake(false); el.classList.remove('running'); el.classList.add('ended'); btn.innerHTML = `${icon('rotate-ccw')} Again`; paintIcons(el); try { navigator.vibrate && navigator.vibrate([60, 80, 60]); } catch { /* ignore */ } onDone && onDone(); };
  el.innerHTML = `<div class="sp-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="trk" cx="60" cy="60" r="54" fill="none" stroke-width="4"/><circle class="val" cx="60" cy="60" r="54" fill="none" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><div class="sp-time num" role="timer" aria-live="off"></div></div>
    <div class="seg sp-len" role="group" aria-label="Minutes">${choices.map((m) => `<button type="button" data-m="${m}" aria-pressed="${m === mins}">${m} min</button>`).join('')}</div>
    <button class="btn cc sp-go" type="button">${icon('play')} Begin</button>`;
  const btn = el.querySelector('.sp-go');
  const api = { stop() { clearInterval(iv); iv = 0; wake(false); } };
  btn.onclick = () => {
    if (iv) { clearInterval(iv); iv = 0; left = end - Date.now(); wake(false); el.classList.remove('running'); btn.innerHTML = `${icon('play')} Resume`; paintIcons(el); return; }
    if (left <= 0) { left = total; el.classList.remove('ended'); }
    stopTimer(); active = api; end = Date.now() + left; iv = setInterval(tick, 250); wake(true); el.classList.add('running'); btn.innerHTML = `${icon('pause')} Pause`; paintIcons(el);
  };
  el.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { if (iv) return; total = left = +b.dataset.m * 60000; el.classList.remove('ended'); btn.innerHTML = `${icon('play')} Begin`; el.querySelectorAll('[data-m]').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); paintIcons(el); });
  draw(); paintIcons(el);
  return api;
}

// ---------- routes ----------
export async function render(main, param = '') {
  stopTimer();
  if (param === 'practices') renderLibrary(main);
  else if (param) renderPractice(main, param);
  else { await renderSession(main); const nav = $('#nav'); if (nav) nav.hidden = true; document.body.classList.add('sp-focus'); }
  return () => { stopTimer(); document.body.classList.remove('sp-focus'); };
}

// ---------- the six practices ----------
let stepIdx = 0, stepDay = '';
async function renderSession(main) {
  const d = iso(); if (stepDay !== d) { stepDay = d; const r0 = dayRec(); stepIdx = r0 ? Math.min(5, STEPS.findIndex((s) => !r0.steps[s.key]) < 0 ? 5 : STEPS.findIndex((s) => !r0.steps[s.key])) : 0; }
  const n = Math.max(1, Math.min(364, today())); const rd = reading(n); const chs = P.parseRef(rd.ref);
  const R = await loadDailyRecap().catch(() => null);
  const deep = R && chs.map((c) => R.chapters[c.usfm + '.' + c.ch]).find((x) => x && x.real);
  const q = hardQuestion(); const attr = attributeFor(); const ps = pick(PSALMS, new Date(), 5);

  const draw = () => {
    stopTimer();
    const r = rec(); const S = STEPS[stepIdx];
    const dots = STEPS.map((s, i) => `<button type="button" class="sp-dot ${r.steps[s.key] ? 'done' : ''} ${i === stepIdx ? 'on' : ''}" data-go="${i}" aria-label="${s.n} ${esc(s.title)}${r.steps[s.key] ? ', done' : ''}"${i === stepIdx ? ' aria-current="step"' : ''}>${r.steps[s.key] ? icon('check') : s.n}</button>`).join('');
    let body = '';
    if (S.key === 'still') body = `
      <figure class="sp-verse"><blockquote>“Be still, and know that I am God.”</blockquote><figcaption>Psalm 46:10 · WEB</figcaption></figure>
      <div class="sp-timer" id="spT"></div>
      <p class="sp-pray">${esc(STILL_PRAYER)}</p>
      <p class="faint sp-note">${esc(SILENCE_NOTE)}</p>`;
    else if (S.key === 'word') body = `
      <div class="eyebrow" style="color:var(--accent)">Today’s reading</div><div class="sp-mid">${esc(P.nice(rd.ref))}</div>
      <button class="btn cc" type="button" id="spRead" style="margin-top:12px">${icon('book-open')} ${store.done.has(n) ? 'Read it again' : 'Open the Word'}</button>
      <div class="sp-qs"><div class="sp-k">Read slowly. Ask:</div>
        <p>${icon('history')} <b>Context.</b> What was happening? Who wrote it, to whom, and why?</p>
        <p>${icon('eye')} <b>God.</b> What does this reveal about who God is?</p>
        <p>${icon('crosshair')} <b>Me.</b> How does this confront the way I live?</p></div>
      ${deep ? `<div class="rc-take" style="margin-top:16px">${esc(deep.line)}</div>${(deep.ask || []).map((a) => `<div class="rc-ask">${icon('message-circle-question')} ${esc(a)}</div>`).join('')}` : ''}
      <section class="panel dv" id="spDevo" hidden style="margin-top:18px"></section>
      <p class="faint sp-note">Prefer paper? Open your physical Bible to ${esc(P.nice(rd.ref))}. Even better.</p>`;
    else if (S.key === 'worship') body = `
      <div class="eyebrow" style="color:var(--accent)">Today, praise him as</div><div class="sp-big">${esc(attr[0])}.</div>
      <p class="sp-lead">${esc(attr[1])}</p>
      <figure class="sp-verse"><blockquote id="spAttr">&nbsp;</blockquote><figcaption>${esc(attr[2][4])} · WEB</figcaption></figure>
      <div class="sp-qs"><div class="sp-k">Out loud, if you can:</div>
        <p>${icon('mic')} “God, you are ${esc(attr[0].toLowerCase())}. You are…” Keep going. Tell him who he is, not what you need.</p>
        <p>${icon('music')} Put on one worship song and actually sing it. Kneel or stand if you’re able.</p>
        <p>${icon('book-open-text')} Pray a psalm back to him, verse by verse.</p></div>
      <button class="btn soft" type="button" id="spPsalm">${icon('book-open')} Pray Psalm ${ps}</button>`;
    else if (S.key === 'pray') body = `
      <div class="sp-mid">Talk to him like he’s really there. He is.</div>
      <p class="sp-lead">${esc(S.body)}</p>
      <div class="chips" id="spChips" style="margin-top:12px">${PRAY_PROMPTS.map((p) => `<button class="chip" type="button" data-p="${esc(p)}">${esc(p)}</button>`).join('')}</div>
      <label class="sr" for="spPray">Your prayer</label><textarea class="textarea sp-ta" id="spPray" placeholder="Lord, honestly…">${esc(r.pray || '')}</textarea>
      <div class="faint" id="spPS" style="margin-top:6px">${icon('lock')} Private. Never shared. You can also just pray out loud and write nothing.</div>`;
    else if (S.key === 'listen') body = `
      <div class="eyebrow" style="color:var(--flame);margin-top:18px">Sit with this question</div>
      <div class="sp-hard">${esc(q)}</div>
      <div class="sp-timer" id="spT"></div>
      <label class="label" for="spListen" style="margin-top:14px">What is God showing you through his Word?</label>
      <textarea class="textarea sp-ta" id="spListen" placeholder="Write what stays with you…">${esc(r.listen || '')}</textarea>
      <details class="understand" style="margin-top:12px"><summary>${icon('shield-check')} How to test what you sense ${icon('chevron-right').replace('aria-hidden', 'class="chev" aria-hidden')}</summary>
        <div class="ublk"><ol class="sp-ol">${DISCERN.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><p class="faint" style="margin-top:8px">${esc(DISCERN_NOTE)}</p></div></details>
      <p class="faint sp-note">Not for condemnation. For conviction, repentance and change. And if you hear nothing, God is still here.</p>`;
    else if (S.key === 'obey') body = `
      <div class="sp-mid">What needs to change because of your time with Jesus?</div>
      <div class="sp-kinds" role="group" aria-label="What kind of step">${OBEY_KINDS.map(([id, t, s]) => `<button type="button" class="sp-kind" data-k="${id}" aria-pressed="${r.obey?.kind === id}"><b>${esc(t)}</b><span>${esc(s)}</span></button>`).join('')}</div>
      <label class="label" for="spObey" style="margin-top:14px">One specific step. Today.</label>
      <textarea class="textarea" id="spObey" placeholder="Today I will…">${esc(r.obey?.text || '')}</textarea>
      <button class="btn cc block" type="button" id="spCommit" style="margin-top:14px">${icon('footprints')} ${r.obey?.text ? 'Update my step' : 'I’ll do it today'}</button>`;

    main.innerHTML = `
      <header class="topbar"><a class="iconbtn" href="#today" aria-label="Close">${icon('x')}</a><a class="link" href="#time-practices">${icon('library')} Practices</a></header>
      <div class="sp-head"><div class="eyebrow" style="color:var(--accent)">Time with God</div><nav class="sp-dots" aria-label="Six practices">${dots}</nav></div>
      <section class="sp-step" aria-labelledby="spH">
        <div class="sp-n">${S.n}</div><h1 class="display sp-h" id="spH">${esc(S.title)}</h1>
        <p class="muted sp-sub">${esc(S.body)}</p>
        ${body}
      </section>
      <div class="sp-nav">${stepIdx ? `<button class="btn ghost" type="button" id="spBack">${icon('chevron-left')} Back</button>` : '<span></span>'}
        ${stepIdx < 5 ? `<button class="btn cc" type="button" id="spNext">${r.steps[S.key] ? 'Next' : 'Done, next'} ${icon('chevron-right')}</button>` : ''}</div>
      ${stepIdx < 5 ? `<p class="faint" style="text-align:center;margin-top:14px"><button class="link" type="button" id="spSkip">Short on time? Skip to Obey</button></p>` : ''}
      ${draft()}`;
    paintIcons(main);

    const save = () => store.write();
    const markStep = (k) => { const rr = rec(); if (!rr.steps[k]) { rr.steps[k] = new Date().toISOString(); if (k === 'pray') store.part(n, 'prayer', true); store.mark('secret'); save(); } };
    main.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => { stepIdx = +b.dataset.go; draw(); scrollTo(0, 0); });
    $('#spBack')?.addEventListener('click', () => { stepIdx--; draw(); scrollTo(0, 0); });
    $('#spNext')?.addEventListener('click', () => { markStep(S.key); stepIdx++; draw(); scrollTo(0, 0); });
    $('#spSkip')?.addEventListener('click', () => { stepIdx = 5; draw(); scrollTo(0, 0); });
    if ($('#spT')) timer($('#spT'), S.key === 'still' ? 5 : 3, { choices: S.key === 'still' ? [2, 5, 10] : [2, 3, 5], onDone: () => { markStep(S.key); toast('Amen. Take your time.'); } });
    if ($('#spDevo')) devoFor(rd.ref).then((e) => mountDevo($('#spDevo'), e));
    $('#spRead')?.addEventListener('click', () => openReader({ day: n, onDone: () => { markStep('word'); } }));
    if ($('#spAttr')) { const [u, c, a, b] = attr[2]; verseText(u, c, a, b).then((t) => { const el = $('#spAttr'); if (el) el.textContent = t; }).catch(() => {}); }
    $('#spPsalm')?.addEventListener('click', () => openRef('PSA', ps, 1));
    const autosave = (id, key) => { const ta = $(id); if (!ta) return; let t = 0; ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { rec()[key] = ta.value; save(); }, 500); }); };
    autosave('#spPray', 'pray'); autosave('#spListen', 'listen');
    main.querySelectorAll('#spChips [data-p]').forEach((b) => b.onclick = () => { const ta = $('#spPray'); ta.value = (ta.value ? ta.value.replace(/\s*$/, '\n\n') : '') + `Lord, about ${b.dataset.p.replace(/^My /, 'my ').replace(/^Someone/, 'someone')}: `; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ta.dispatchEvent(new Event('input')); });
    let kind = r.obey?.kind || '';
    main.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { kind = b.dataset.k; main.querySelectorAll('[data-k]').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    $('#spCommit')?.addEventListener('click', () => {
      const text = $('#spObey').value.trim(); if (!text) { toast('Write one specific step.'); $('#spObey').focus(); return; }
      const rr = rec(); rr.obey = { kind: kind || 'obey', text, at: new Date().toISOString() }; markStep('obey'); save(); celebrate('var(--c-word)');
      finish(main);
    });
  };
  draw();
}

function finish(main) {
  stopTimer(); const r = rec(); const k = OBEY_KINDS.find((x) => x[0] === r.obey?.kind);
  main.innerHTML = `
    <section class="sp-end">
      <div class="eyebrow" style="color:var(--accent)">Time with God</div>
      <h1 class="display sp-h">Now go.</h1>
      <div class="sp-commit"><div class="sp-k">${esc(k ? k[1] : 'Obey')} · today</div><p>${esc(r.obey?.text || '')}</p></div>
      <p class="sp-lead">${esc(GOAL)}</p>
      <p class="sp-pray">Jesus, I’m not doing this to earn your love. I’m doing it because I have it. Walk with me today.</p>
      <div class="acts" style="justify-content:center"><a class="btn cc" href="#today">${icon('check')} Close</a><a class="btn ghost" href="#time-practices">${icon('library')} Go deeper</a></div>
    </section>`;
  paintIcons(main); scrollTo(0, 0);
}

// ---------- practice library ----------
function renderLibrary(main) {
  const done = box().practices || {};
  main.innerHTML = `
    <header class="topbar"><a class="iconbtn" href="#time" aria-label="Back">${icon('chevron-left')}</a></header>
    <div class="eyebrow" style="color:var(--accent)">Time with God</div>
    <h1 class="h1" style="margin-top:4px">Learn to walk with God</h1>
    <p class="lead" style="margin-top:8px">Guided practices men have used for centuries to meet with God. Not techniques to get a feeling, but ways to make room for him.</p>
    <div class="sp-lib">${PRACTICES.map((p) => `<a class="sp-card" href="#time-${p.id}"><span class="sp-ci">${icon(p.icon)}</span><span class="grow"><b>${esc(p.name)}</b><span>${esc(p.about)}</span></span>${(done[p.id] || []).length ? `<span class="ok">${icon('check')} ${(done[p.id] || []).length}</span>` : icon('chevron-right')}</a>`).join('')}</div>
    ${draft()}`;
  paintIcons(main);
}

function renderPractice(main, id) {
  const p = PRACTICES.find((x) => x.id === id);
  if (!p) { main.innerHTML = `<p class="muted">Practice not found.</p><a class="btn" href="#time-practices">All practices</a>`; return; }
  const list = (box().practices ||= {}); const doneToday = (list[id] || []).includes(iso());
  main.innerHTML = `
    <header class="topbar"><a class="iconbtn" href="#time-practices" aria-label="All practices">${icon('chevron-left')}</a></header>
    <div class="eyebrow" style="color:var(--accent)">Guided practice</div>
    <h1 class="display sp-h" style="margin-top:6px">${esc(p.name)}</h1>
    <p class="sp-lead">${esc(p.about)}</p>
    <div class="rc-sec">Why · from Scripture</div>
    <div class="rc-thread">${p.why.map(([u, c, a, b, label, why]) => `<button type="button" class="rc-x" data-x="${u}|${c}|${a}"><b>${esc(label || refLabel(u, c, a, b))}</b><span>${esc(why)}</span></button>`).join('')}</div>
    <div class="rc-sec">How</div>
    <ol class="sp-ol sp-how">${p.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
    ${p.mins ? `<div class="sp-timer" id="spT" style="margin-top:18px"></div>` : ''}
    <div class="rc-real"><div class="rc-sec" style="color:var(--flame)">${icon('shield-check')} Keep it biblical</div><p>${esc(p.guard)}</p></div>
    <p class="sp-pray">${esc(p.prayer)}</p>
    <div class="acts"><button class="btn ${doneToday ? 'done' : 'cc'}" type="button" id="spDid">${doneToday ? icon('check-circle-2') + ' Practiced today' : icon('check') + ' I practiced this'}</button><a class="btn ghost" href="#time">${icon('wind')} Time with God</a></div>
    ${draft()}`;
  paintIcons(main);
  main.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => { const [u, c, a] = b.dataset.x.split('|'); openRef(u, c, a); });
  if ($('#spT')) timer($('#spT'), p.mins, { choices: [...new Set([2, p.mins, 10])].sort((a, b) => a - b) });
  $('#spDid').onclick = () => { const arr = (list[id] ||= []); const d = iso(); if (arr.includes(d)) arr.splice(arr.indexOf(d), 1); else { arr.push(d); store.mark('secret'); celebrate('var(--c-pray)'); toast('Keep making room for him.'); } store.write(); renderPractice(main, id); };
}
