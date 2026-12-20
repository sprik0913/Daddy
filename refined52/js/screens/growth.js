// Growth screens: milestones, Scripture declarations, family discipleship and the weekly reflection.
import { FLAGS } from '../config.js';
import { store } from '../core/store.js';
import { today, week, weekDone, dateFor, P } from '../core/data.js';
import { verseText } from '../core/bible.js';
import { DECLARATIONS, FAMILY_PHASES, BEDTIME, SPEAK_OVER, TRADITIONS, STARTERS, MARRIAGE_DEVOTIONALS, REFLECT_QS, IDENTITY_SUGGESTIONS, IDENTITY_LIBRARY, IDENTITY_DECKS, MORNING_PRAYER, MORNING_SCRIPTURE } from '../core/growthdata.js';
import { web } from '../core/bible.js';
import { pick } from '../core/daily.js';
import { $, esc, icon, toast, paintIcons, sheet, sheetHead, fmt, celebrate } from '../core/ui.js';
import { ACHIEVEMENTS, patchSVG } from './achievements.js';
import { openStudio } from './studio.js';

export const screens = { achievements: renderAch, declare: renderDeclare, family: renderFamily, reflect: renderReflect, morning: renderMorning };
const back = (href = '#today') => `<header class="topbar"><a class="iconbtn" href="${href}" aria-label="Back">${icon('chevron-left')}</a></header>`;
const draft = () => (FLAGS.contentReviewed ? '' : `<div class="draft">${icon('info')}<span>This content is a draft awaiting pastoral review. Scripture is the authority; test everything by it.</span></div>`);
const pk = (ic, t, r = '') => `<div class="pk"><span class="ic">${icon(ic)}</span><span class="t">${t}</span>${r}</div>`;
// fill every [data-v="USFM|ch|a|b"] with exact WEB text
const fillVerses = (root) => root.querySelectorAll('[data-v]').forEach((el) => { const [u, c, a, b] = el.dataset.v.split('|'); verseText(u, +c, +a, +b).then((t) => { el.textContent = t; }).catch(() => {}); });
const refKey = (r) => r.slice(0, 4).join('|');
const strRef = (s) => { const m = s.match(/^(\w{3})\.(\d+)\.(\d+)(?:-(\d+))?$/); return [m[1], +m[2], +m[3], +(m[4] || m[3])]; };
const niceRef = (s) => { const [u, c, a, b] = strRef(s); return `${P.BOOKNAME[u]} ${c}:${a}${b !== a ? '–' + b : ''}`; };

// ---------- milestones ----------
function renderAch(main) {
  const got = ACHIEVEMENTS.filter((a) => a.test()), next = ACHIEVEMENTS.filter((a) => !a.test());
  const card = (a, on) => { const [k, of] = a.prog(); return `<button class="patch ${on ? '' : 'locked'}" type="button" data-a="${a.id}">${patchSVG(a)}<b>${esc(a.name)}</b><span>${on ? 'Earned' : `${k} of ${of}`}</span></button>`; };
  main.innerHTML = `${back('#profile')}
  <div class="eyebrow" style="color:var(--c-ach)">Milestones</div><h1 class="h1" style="margin-top:4px">Marks of faithfulness</h1>
  <p class="lead" style="margin-top:6px">Milestones celebrate steady faithfulness over time. None of them depend on a streak, so a missed day never takes one away. They are not a measure of your worth: you are already loved.</p>
  <section class="panel" data-c="ach">${pk('award', 'Earned', `<span class="r">${got.length} of ${ACHIEVEMENTS.length}</span>`)}${got.length ? `<div class="patches">${got.map((a) => card(a, true)).join('')}</div>` : '<p class="muted">Complete your first reading to earn First Spark.</p>'}</section>
  <section class="panel quiet" data-c="ach">${pk('mountain', 'Ahead of you')}<div class="patches">${next.map((a) => card(a, false)).join('')}</div></section>`;
  main.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => { const a = ACHIEVEMENTS.find((x) => x.id === b.dataset.a); const [k, of] = a.prog(); sheet(`<div style="text-align:center">${sheetHead(a.name)}<div style="width:min(180px,55vw);margin:0 auto 12px">${patchSVG(a)}</div><p class="muted">${esc(a.desc)}</p><div class="prog" data-c="ach" style="margin-top:14px"><i style="width:${Math.round((Math.min(k, of) / of) * 100)}%"></i></div><p class="faint" style="margin-top:6px">${Math.min(k, of)} of ${of}</p></div>`, { label: a.name }); });
}

// ---------- declarations ----------
function renderDeclare(main, param = '') {
  const cur = DECLARATIONS.find((d) => d.id === param);
  if (!cur) {
    main.innerHTML = `${back()}
    <div class="eyebrow" style="color:var(--c-lead)">Scripture declarations</div><h1 class="h1" style="margin-top:4px">Speak the truth over your life</h1>
    <p class="lead" style="margin-top:6px">Read God’s Word out loud, then declare what it means for you. Each category separates <b>the Bible’s own words</b> from <b>personal declarations</b> based on them.</p>
    <p class="faint" style="margin-top:8px">Declarations are statements of faith and commitment, not a way to make things happen. God is not obligated by our words; we speak his truth to remind our hearts and to obey it.</p>
    <div class="shortcuts" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${DECLARATIONS.map((d) => `<a class="sc" data-c="${d.c}" href="#declare-${d.id}" style="justify-items:start;text-align:left;padding:14px"><span class="ic">${icon('megaphone')}</span>${esc(d.name)}</a>`).join('')}</div>${draft()}`;
    return;
  }
  main.innerHTML = `${back('#declare')}
  <div class="eyebrow" style="color:var(--c-${cur.c})">Declarations</div><h1 class="h1" style="margin-top:4px">${esc(cur.name)}</h1>
  <section class="panel" data-c="${cur.c}">${pk('book-open', 'The Word of God')}
    ${cur.scripture.map((r) => `<p class="verse" data-v="${refKey(r)}">&nbsp;</p><div class="verse-ref" style="margin-bottom:14px">${esc(r[4])} · WEB <button class="link" type="button" data-img="${refKey(r)}|${esc(r[4])}" style="margin-left:8px;font-size:.8rem">Make image</button></div>`).join('')}
  </section>
  <section class="panel quiet" data-c="${cur.c}">${pk('megaphone', 'My declaration')}
    <p class="faint" style="margin-bottom:10px">Personal statements based on Scripture, not quotations.</p>
    ${cur.declare.map(([t, r]) => `<div class="ublk"><p style="color:var(--text);font-size:1.05rem;font-weight:500">${esc(t)}</p><div class="faint" style="margin-top:4px">Based on ${esc(niceRef(r))}</div></div>`).join('')}
    <div class="acts"><button class="btn cc" type="button" id="dSaid">${icon('check')} I declared these today</button></div>
  </section>${draft()}`;
  fillVerses(main);
  main.querySelectorAll('[data-img]').forEach((b) => b.onclick = async () => { const [u, c, a, bb, label] = b.dataset.img.split('|'); openStudio({ text: await verseText(u, +c, +a, +bb), ref: label, tr: 'WEB' }); });
  $('#dSaid').onclick = () => { store.mark('prayer'); store.write(); celebrate(`var(--c-${cur.c})`); toast('Amen. Walk in it today.'); };
}

// ---------- family ----------
function renderFamily(main) {
  const w = P.weekOf(today()), wk = week(w), ph = Math.min(11, Math.floor((w - 1) / (52 / 12)));
  const f = FAMILY_PHASES[ph], md = MARRIAGE_DEVOTIONALS[w % MARRIAGE_DEVOTIONALS.length];
  main.innerHTML = `${back()}
  <div class="eyebrow" style="color:var(--c-father)">Family discipleship</div><h1 class="h1" style="margin-top:4px">Point your family toward Jesus</h1>
  <p class="lead" style="margin-top:6px">Simple tools for ordinary moments. Pick one this week. You do not have to do it all.</p>
  <section class="panel" data-c="father">${pk('home', 'This week’s family devotional', `<span class="r">Week ${w}</span>`)}
    <div class="h3">${esc(f.title)}</div>
    <p class="verse" style="margin-top:10px" data-v="${refKey(f.story)}">&nbsp;</p><div class="verse-ref">${esc(f.story[4])} · WEB</div>
    <div class="ublk" style="margin-top:14px"><h4>Ages 3–6</h4><p>${esc(f.young)}</p></div>
    <div class="ublk"><h4>Ages 7–12</h4><p>${esc(f.older)}</p></div>
    <div class="ublk"><h4>Teens</h4><p>${esc(f.teen)}</p></div>
    <div class="ublk"><h4>Family prayer</h4><p>${esc(f.pray)}</p></div>
    <div class="ublk"><h4>Family memory verse</h4><p>${esc(wk.memory.ref)}: <span style="color:var(--text)">${esc(wk.memory.text)}</span></p></div>
  </section>
  <section class="panel" data-c="marriage">${pk('heart', 'For your marriage')}<div class="h3">${esc(md.title)}</div><p class="verse" style="margin-top:8px;font-size:1.05rem" data-v="${refKey(md.ref)}">&nbsp;</p><div class="verse-ref">${esc(md.ref[4])} · WEB</div><p class="muted" style="margin-top:10px">${esc(md.text)}</p></section>
  <section class="panel quiet" data-c="father">${pk('message-circle', 'Conversation starters')}<ul class="checklist">${STARTERS.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>
  <section class="panel quiet" data-c="pray">${pk('moon', 'Bedtime prayers')}${BEDTIME.map(([r, t]) => `<div class="ublk"><p style="color:var(--text)">${esc(t)}</p><div class="faint" style="margin-top:4px">Based on ${esc(niceRef(r))}</div></div>`).join('')}</section>
  <section class="panel quiet" data-c="ach">${pk('sparkles', 'Scripture to speak over your children')}${SPEAK_OVER.map((r) => `<p class="serif" style="margin-top:10px;font-size:1.02rem" data-v="${refKey(r)}">&nbsp;</p><div class="faint">${esc(r[4])} (WEB)</div>`).join('')}</section>
  <section class="panel quiet" data-c="bro">${pk('flame', 'Family traditions to try')}<ul class="checklist">${TRADITIONS.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>
  ${draft()}`;
  fillVerses(main);
}

// ---------- weekly reflection ----------
function renderReflect(main, param = '') {
  const cal = today(); const w = Math.max(1, Math.min(52, +param || P.weekOf(cal)));
  store.st.reflections ||= {};
  const saved = store.st.reflections[w] || {};
  const n0 = (w - 1) * 7 + 1, d0 = dateFor(n0), d6 = dateFor(n0 + 6);
  const inWeek = (iso) => { const d = P.parseDate(iso); return d >= P.today0(d0) && d <= P.today0(d6); };
  const log = Object.entries(store.st.log || {}).filter(([d]) => inWeek(d));
  const prayed = [0, 1, 2, 3, 4, 5, 6].filter((i) => store.st.dayParts[n0 + i]?.prayer).length || log.filter(([, e]) => e.prayer).length;
  const dms = Object.keys(store.st.dailyMissions || {}).filter(inWeek).length;
  const chal = log.filter(([, e]) => e.challenge).length;
  main.innerHTML = `${back()}
  <div class="eyebrow" style="color:var(--c-bro)">Weekly reflection · Week ${w}</div><h1 class="h1" style="margin-top:4px">Look back on your week</h1>
  <p class="lead" style="margin-top:6px">${esc(fmt(d0, { month: 'short', day: 'numeric' }))} – ${esc(fmt(d6, { month: 'short', day: 'numeric' }))} · ${esc(week(w).theme)}. Private to you.</p>
  <section class="panel" data-c="bro">${pk('bar-chart-3', 'Your week, from what you recorded')}
    <div class="minis" style="grid-template-columns:repeat(4,1fr)">
      <div class="mini" data-c="word"><b class="num">${weekDone(w)}/7</b><span>Readings</span></div>
      <div class="mini" data-c="pray"><b class="num">${prayed}</b><span>Days prayed</span></div>
      <div class="mini" data-c="forge"><b class="num">${(store.missions.has(w) ? 1 : 0) + dms}</b><span>Missions</span></div>
      <div class="mini" data-c="ach"><b class="num">${chal}</b><span>Challenge days</span></div>
    </div>
    <p class="faint" style="margin-top:10px">Counts come only from what you marked in the app. Prayer, service and faithfulness you did not record still count with God.</p>
  </section>
  <section class="panel quiet" data-c="bro">${REFLECT_QS.map(([k, q]) => `<label class="label" for="rf-${k}" style="margin-top:14px;color:var(--text);font-size:.98rem">${esc(q)}</label><textarea class="textarea" id="rf-${k}" data-k="${k}" placeholder="Write a few words">${esc(saved[k] || '')}</textarea>`).join('')}
    <div class="acts"><button class="btn cc" type="button" id="rfSave">${icon('check')} Save reflection</button><span class="faint" id="rfMsg">${saved.at ? 'Saved ' + esc(fmt(new Date(saved.at), { month: 'short', day: 'numeric' })) : ''}</span></div>
  </section>
  <div class="row-btns" style="margin-top:var(--s5)">${w > 1 ? `<a class="btn ghost" href="#reflect-${w - 1}">${icon('chevron-left')} Week ${w - 1}</a>` : ''}${w < P.weekOf(cal) ? `<a class="btn ghost" href="#reflect-${w + 1}">Week ${w + 1} ${icon('chevron-right')}</a>` : ''}</div>`;
  const save = (quiet) => { const o = { ...(store.st.reflections[w] || {}) }; main.querySelectorAll('[data-k]').forEach((t) => { o[t.dataset.k] = t.value; }); o.at = new Date().toISOString(); store.st.reflections[w] = o; store.mark('journal'); store.write(); $('#rfMsg').textContent = 'Saved privately'; if (!quiet) { celebrate('var(--c-bro)'); toast('Reflection saved'); } };
  let t = 0; main.querySelectorAll('[data-k]').forEach((x) => x.oninput = () => { clearTimeout(t); t = setTimeout(() => save(true), 900); });
  $('#rfSave').onclick = () => save(false);
}

// ---------- Morning Truth: identity cards ----------
const idState = () => (store.st.identity ||= { cards: [], days: {}, rep: {} });
const todayIso = () => P.iso(new Date());
export const morningDone = () => !!store.st.identity?.days?.[todayIso()];

function renderMorning(main) {
  const I = idState(); const d = todayIso();
  const doneToday = !!I.days[d]; const repId = I.rep[d]?.id;
  const streak = (() => { let k = 0; const t = new Date(); for (;;) { const x = new Date(t); x.setDate(t.getDate() - k - (I.days[d] ? 0 : 1)); if (I.days[P.iso(x)]) k++; else break; } return k; })();
  const card = (c, i) => `<article class="idc" data-i="${i}">
      <div class="idc-k">I am a woman who</div>
      <div class="idc-t">${esc(c.truth)}</div>
      ${c.ref ? `<p class="idc-v" data-v="${refKey(strRef(c.ref))}">&nbsp;</p><div class="idc-r">${esc(niceRef(c.ref))} · WEB</div>` : ''}
      ${c.lie ? `<details class="idc-lie"><summary>The lie it replaces</summary><p>“I’m just the kind of woman who ${esc(c.lie)}.”</p></details>` : ''}
      <div class="idc-acts"><button class="btn sm ${repId === c.id ? 'cc' : 'soft'}" type="button" data-rep="${c.id}">${icon('target')} ${repId === c.id ? 'Living this today' : 'Live this today'}</button><button class="circ" type="button" data-edit="${c.id}" aria-label="Edit card">${icon('pencil')}</button></div>
    </article>`;
  main.innerHTML = `
  <header class="topbar"><a class="iconbtn" href="#today" aria-label="Back">${icon('chevron-left')}</a></header>
  <div class="eyebrow" style="color:var(--accent)">Morning Truth</div>
  <h1 class="display" style="font-size:clamp(2.8rem,13vw,4.4rem);margin-top:6px">Who are you<br>today?</h1>
  <p class="lead" style="margin-top:10px">Kill the lie. Speak the truth. Live it out. Your habits follow your identity, so start with who God says you are.</p>
  ${streak ? `<div class="mf-streak">${icon('flame')} <b class="num">${streak}</b> morning${streak === 1 ? '' : 's'} in a row</div>` : ''}

  <section class="fx-launch">
    <img src="assets/hero/forge.webp" alt="" aria-hidden="true">
    <div class="in"><div class="eyebrow" style="color:var(--flame)">Truth Mode</div><div class="fx-lt">Speak the truth.<br>One card at a time.</div>
      <button class="btn cc" type="button" data-run="mix">${icon('play')} Start today’s truths · ${todaysMix().length} cards</button></div>
  </section>
  <div class="decks" aria-label="Decks">${I.cards.length ? `<button class="deck" type="button" data-run="mine"><b>${I.cards.length}</b><span>My cards</span></button>` : ''}${IDENTITY_DECKS.map((k) => `<button class="deck" type="button" data-run="${k.id}">${icon(k.icon)}<span>${esc(k.name)}</span></button>`).join('')}</div>


  <section class="panel quiet">
    <div class="pk"><span class="ic">${icon('layers')}</span><span class="t">My cards</span><span class="r">${I.cards.length} card${I.cards.length === 1 ? '' : 's'}</span></div>
    ${I.cards.length ? `<div class="iddeck" id="mDeck">${I.cards.map(card).join('')}</div><p class="faint" style="margin-top:8px">Swipe through. Say each one out loud like you mean it.</p>`
      : `<div class="mf-empty"><p class="h3">Make your first card</p><p class="muted" style="margin-top:6px">Run a deck above and tap “Add to my cards” on the ones that hit home, or write your own below.</p></div>`}
  </section>

  <section class="panel quiet">
    <div class="pk"><span class="ic">${icon('target')}</span><span class="t">Live it today</span></div>
    ${repId ? `<p class="h3">${esc(I.cards.find((c) => c.id === repId)?.truth || '')}</p><p class="muted" style="margin-top:6px">When the moment comes today (the meltdown at bedtime, the hard conversation, the comparison spiral), say it and do it: “I am a woman who ${esc(I.cards.find((c) => c.id === repId)?.truth || '')}.”</p>`
      : `<p class="muted">Pick one card above to live out today. When the moment comes, say it and act on it.</p>`}
    <div class="acts"><button class="btn ${doneToday ? 'done' : 'cc'}" type="button" id="mDone">${doneToday ? icon('check-circle-2') + ' Rooted today' : icon('sparkles') + ' I spoke it. Let’s go'}</button></div>
  </section>

  <section class="panel" id="mNew" style="margin-top:28px">
    <div class="pk"><span class="ic">${icon('pen-line')}</span><span class="t">Write a new card</span></div>
    <label class="label" for="mLie">The lie I’ve believed: “I’m just the kind of woman who…”</label>
    <input class="input" id="mLie" maxlength="120" placeholder="procrastinates, quits, blows up…">
    <label class="label" for="mTruth" style="margin-top:14px">The truth: “I am a woman who…”</label>
    <input class="input" id="mTruth" maxlength="120" placeholder="tackles tasks head on">
    <input type="hidden" id="mRef">
    <div class="label" style="margin-top:14px">Or start from one of these</div>
    <div class="chips" id="mSug">${IDENTITY_SUGGESTIONS.map((x, i) => `<button class="chip" type="button" data-s="${i}">${esc(x.truth)}</button>`).join('')}</div>
    <p class="faint" id="mRefShow" style="margin-top:10px"></p>
    <div class="acts"><button class="btn cc" type="button" id="mSave">${icon('plus')} Save this card</button></div>
  </section>

  <details class="more" style="margin-top:22px"><summary>${icon('info')} Why this works</summary>
    <div style="margin-top:10px">${MORNING_SCRIPTURE.map((r) => `<p class="verse" style="font-size:1rem;margin-top:10px" data-v="${refKey(r)}">&nbsp;</p><div class="faint">${esc(r[4])} (WEB)</div>`).join('')}
    <p class="muted" style="margin-top:12px">What you believe about yourself drives what you do. Scripture calls it putting off the old self, putting on the new, and renewing your mind. This isn’t positive thinking or speaking things into existence. It’s agreeing with what God already says is true about you in Christ, and then taking the next step he gives you. Grace does the changing; you show up.</p></div></details>
  <p class="faint" style="margin-top:14px">${icon('lock')} Your cards are private.</p>`;
  fillVerses(main); paintIcons(main);
  const rer = () => { renderMorning(main); };
  main.querySelectorAll('[data-s]').forEach((b) => b.onclick = () => { const x = IDENTITY_SUGGESTIONS[+b.dataset.s]; $('#mLie').value = x.lie; $('#mTruth').value = x.truth; $('#mRef').value = x.ref; $('#mRefShow').textContent = 'Anchored in ' + niceRef(x.ref); main.querySelectorAll('[data-s]').forEach((c) => c.setAttribute('aria-pressed', c === b)); });
  $('#mSave').onclick = () => {
    const truth = $('#mTruth').value.trim().replace(/^i am (the type of woman who|a woman who)\s*/i, '').replace(/\.$/, ''); const lie = $('#mLie').value.trim().replace(/^i'?m just the (type|kind) of (woman|girl|person) who\s*/i, '').replace(/\.$/, '');
    if (!truth) { toast('Write the truth first'); return; }
    const sug = IDENTITY_SUGGESTIONS.find((x) => x.truth === truth);
    I.cards.push({ id: 'id' + Date.now().toString(36), truth, lie, ref: $('#mRef').value || (sug ? sug.ref : ''), created: new Date().toISOString() });
    store.write(); celebrate(); toast('Card saved'); rer(); setTimeout(() => $('#mDeck')?.lastElementChild?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' }), 100);
  };
  main.querySelectorAll('[data-rep]').forEach((b) => b.onclick = () => { I.rep[d] = { id: b.dataset.rep }; store.write(); rer(); });
  main.querySelectorAll('[data-run]').forEach((b) => b.onclick = () => {
    const r = b.dataset.run; const deck = IDENTITY_DECKS.find((k) => k.id === r);
    const cards = r === 'mix' ? todaysMix() : r === 'mine' ? I.cards : IDENTITY_LIBRARY.filter((c) => c.deck === r);
    forgeSession(cards, r === 'mix' ? 'Today’s truths' : r === 'mine' ? 'My cards' : deck.name, rer, deck?.note || '');
  });
  main.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => {
    const c = I.cards.find((x) => x.id === b.dataset.edit); if (!c) return;
    const sh = sheet(`${sheetHead('Edit card')}<label class="label" for="eLie">The lie: “I’m just the kind of woman who…”</label><input class="input" id="eLie" value="${esc(c.lie || '')}"><label class="label" for="eTruth" style="margin-top:12px">The truth: “I am a woman who…”</label><input class="input" id="eTruth" value="${esc(c.truth)}"><div class="row-btns" style="margin-top:16px"><button class="btn primary" type="button" id="eSave">Save</button><button class="btn ghost" type="button" id="eDel" style="color:var(--danger)">Delete card</button></div>`, { label: 'Edit card' });
    sh.el.querySelector('#eSave').onclick = () => { const t = sh.el.querySelector('#eTruth').value.trim(); if (!t) return; c.truth = t; c.lie = sh.el.querySelector('#eLie').value.trim(); store.write(); sh.close(); rer(); };
    sh.el.querySelector('#eDel').onclick = () => { I.cards = I.cards.filter((x) => x.id !== c.id); store.st.identity.cards = I.cards; store.write(); sh.close(); rer(); };
  });
  $('#mDone').onclick = () => { if (I.days[d]) return; I.days[d] = true; store.mark('prayer'); store.write(); celebrate('var(--flame)'); toast('Rooted. Now go live it.'); rer(); };
}

// ---------- Truth Mode: full-screen, one card at a time ----------
const PHOTOS = ['forge', 'summit', 'sunrise', 'lake', 'valley', 'word'];
function shuffle(a, seed) { const r = [...a]; let x = seed || Date.now(); for (let i = r.length - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; const j = Math.floor((x / 233280) * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
// today's mix: your own cards first, then 6 from the library that rotate each day
export function todaysMix() {
  const I = idState(); const mine = I.cards; const have = new Set(mine.map((c) => c.truth));
  const day = Math.floor(Date.now() / 864e5);
  return [...mine, ...shuffle(IDENTITY_LIBRARY.filter((c) => !have.has(c.truth)), day).slice(0, Math.max(4, 10 - mine.length))];
}

export async function forgeSession(cards, title, after, note = '') {
  if (!cards.length) return;
  const W = await web().catch(() => null);
  const vt = (ref) => { if (!W || !ref) return ''; const [u, c, a, b] = strRef(ref); return ((W[u] || [])[c - 1] || []).slice(a - 1, b).join(' '); };
  let i = -1; const I = idState(); const start = Date.now();
  const el = document.createElement('div'); el.className = 'fx'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Truth Mode');
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  let closed = false;
  const close = () => { if (closed) return; closed = true; el.remove(); document.removeEventListener('keydown', onKey); removeEventListener('hashchange', onNav); document.body.style.overflow = ''; if (!navigated) after && after(); };
  let navigated = false;
  const onNav = () => { navigated = true; close(); }; // leaving the page (back gesture, nav bar) always closes Truth Mode
  addEventListener('hashchange', onNav);
  const mine = (c) => I.cards.some((x) => x.truth === c.truth);
  const draw = (dir = 1) => {
    if (i >= cards.length) return finish();
    if (i < 0) {
      el.innerHTML = `<img class="fx-bg" src="assets/hero/summit.webp" alt="">
        <div class="fx-top"><div class="fx-head"><span>${esc(title)} · ${cards.length} cards</span><button class="fx-x" type="button" data-x aria-label="Close">${icon('x')}</button></div></div>
        <div class="fx-card">${note ? `<p class="fx-note">${esc(note)}</p>` : ''}<div class="fx-k">First, pray</div><p class="fx-pray">${esc(MORNING_PRAYER)}</p></div>
        <div class="fx-bot"><button class="btn cc fx-go" type="button" data-go>${icon('flame')} Amen. Let’s go</button><div class="fx-hint">Then say each card out loud</div></div>`;
      paintIcons(el); el.querySelector('[data-x]').onclick = close; el.querySelector('[data-go]').onclick = () => { i = 0; draw(1); }; return;
    }
    const c = cards[i]; const photo = PHOTOS[(i + Math.floor(start / 1000)) % PHOTOS.length];
    el.innerHTML = `<img class="fx-bg" src="assets/hero/${photo}.webp" alt="">
      <div class="fx-top"><div class="fx-bars">${cards.map((_, k) => `<i class="${k < i ? 'on' : k === i ? 'cur' : ''}"></i>`).join('')}</div>
        <div class="fx-head"><span>${esc(title)} · ${i + 1}/${cards.length}</span><button class="fx-x" type="button" data-x aria-label="Close">${icon('x')}</button></div></div>
      <div class="fx-card ${dir < 0 ? 'back' : ''}" aria-live="polite">
        <div class="fx-k">I am a woman who</div>
        <div class="fx-t">${esc(c.truth)}</div>
        ${c.ref ? `<p class="fx-v">${esc(vt(c.ref))}</p><div class="fx-r">${esc(niceRef(c.ref))} · WEB</div>` : ''}
        ${c.lie ? `<div class="fx-lie">Not: “I’m just the kind of woman who ${esc(c.lie)}.”</div>` : ''}
      </div>
      <div class="fx-bot">${mine(c) ? `<span class="fx-mine">${icon('check')} In your cards</span>` : `<button class="fx-add" type="button" data-add>${icon('plus')} Add to my cards</button>`}
        <div class="fx-hint">Say it out loud · Tap to continue</div></div>
      <button class="fx-zone l" type="button" data-prev aria-label="Previous card"></button><button class="fx-zone r" type="button" data-next aria-label="Next card"></button>`;
    paintIcons(el);
    el.querySelector('[data-x]').onclick = (e) => { e.stopPropagation(); close(); };
    el.querySelector('[data-add]')?.addEventListener('click', (e) => { e.stopPropagation(); I.cards.push({ id: 'id' + Date.now().toString(36), truth: c.truth, lie: c.lie || '', ref: c.ref || '', created: new Date().toISOString() }); store.write(); toast('Added to your cards'); draw(0); });
    el.querySelector('[data-next]').onclick = () => { i++; try { navigator.vibrate && navigator.vibrate(10); } catch { /* */ } draw(1); };
    el.querySelector('[data-prev]').onclick = () => { if (i > 0) { i--; draw(-1); } };
  };
  let sx = 0; el.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  el.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50 && i >= 0 && i < cards.length) { e.preventDefault(); if (dx < 0) { i++; draw(1); } else if (i > 0) { i--; draw(-1); } } });
  const onKey = (e) => { if (e.key === 'Escape') close(); else if (i < cards.length && (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); i++; draw(1); } else if (e.key === 'ArrowLeft' && i > 0) { i--; draw(-1); } };
  document.addEventListener('keydown', onKey);
  const finish = () => {
    const d = todayIso(); I.days[d] = true; store.mark('prayer'); store.write(); celebrate('var(--flame)');
    el.innerHTML = `<img class="fx-bg" src="assets/hero/forge.webp" alt="">
      <div class="fx-top"><div class="fx-head"><span>${esc(title)}</span><button class="fx-x" type="button" data-x aria-label="Close">${icon('x')}</button></div></div>
      <div class="fx-card fx-done"><div class="fx-flame">${icon('flame')}</div><div class="fx-t">Rooted.</div>
        <p class="fx-v">You spoke ${cards.length} truth${cards.length === 1 ? '' : 's'} over your life. Now pick one to live out today.</p>
        <div class="fx-pick">${cards.slice(0, 12).map((c, k) => `<button type="button" data-pick="${k}">${esc(c.truth)}</button>`).join('')}</div></div>`;
    paintIcons(el);
    el.querySelector('[data-x]').onclick = close;
    el.querySelectorAll('[data-pick]').forEach((b) => b.onclick = () => {
      const c = cards[+b.dataset.pick]; let card = I.cards.find((x) => x.truth === c.truth);
      if (!card) { card = { id: 'id' + Date.now().toString(36), truth: c.truth, lie: c.lie || '', ref: c.ref || '', created: new Date().toISOString() }; I.cards.push(card); }
      I.rep[todayIso()] = { id: card.id }; store.write(); toast('Go live it: ' + c.truth); close();
    });
  };
  draw(1);
}
