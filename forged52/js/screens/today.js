// TODAY: the dashboard men open every morning.
import { BRAND, FLAGS, phaseOf } from '../config.js';
import { store, ls } from '../core/store.js';
import { D, today, started, reading, week, dateFor, dayFor, minutes, recapFor, bookInfo, missionFor, P } from '../core/data.js';
import { cloud, onCloud, latestWord, myCrews, crewStatus, posts, prayers, names } from '../core/cloud.js';
import { $, esc, icon, toast, fmt, greeting, sheet, sheetHead, paintIcons } from '../core/ui.js';
import { openReader } from './reader.js';
import { practiceBlock, wirePractice, cardFor, reviewCard } from './memory.js';
import { checkAchievements } from './achievements.js';

const ENCOURAGE = [
  'Before you lead others, let God lead you.', 'Steady beats intense. Show up today.', 'You are not earning his love. You are learning to live in it.',
  'Iron sharpens iron. Lean on your brothers.', 'Strength under God’s control looks like humility.', 'Grace got you here. Grace will carry you on.', 'Lead your home by following Jesus first.',
];
const CLOSERS = [
  ['The steadfast love of the LORD never ceases; his mercies never come to an end; they are new every morning.', 'Lamentations 3:22–23'],
  ['He who began a good work in you will bring it to completion at the day of Jesus Christ.', 'Philippians 1:6'],
  ['Your word is a lamp to my feet and a light to my path.', 'Psalm 119:105'],
  ['Let us not grow weary of doing good, for in due season we will reap, if we do not give up.', 'Galatians 6:9'],
];

// Which plan day the Today screen is showing. null = the calendar's today. Set by tapping the week calendar.
let viewDay = null;
let viewStamp = '';
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Monday-to-Sunday calendar week containing `date`, each date mapped to its plan day (or null)
function calWeek(date) {
  const d0 = P.today0(date); const back = (d0.getDay() + 6) % 7; d0.setDate(d0.getDate() - back);
  return [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = new Date(d0); d.setDate(d0.getDate() + i); return { d, n: dayFor(d) }; });
}
function gauge(pct, days, chapters, cap) {
  return `<div class="gauge" role="img" aria-label="${pct}% of the Bible read, ${days} days, ${chapters} chapters">
    <div class="side"><b>${days}</b><span>days read</span></div>
    <div class="arc"><svg viewBox="0 0 200 112" aria-hidden="true"><path class="trk" d="M12 102 A88 88 0 0 1 188 102" fill="none" stroke-width="9" stroke-linecap="round" pathLength="100"/>
      <path class="val" d="M12 102 A88 88 0 0 1 188 102" fill="none" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" data-to="${100 - pct}"/></svg>
      <div class="mid"><b>${pct}<small>%</small></b><span>Bible completed</span></div></div>
    <div class="side r"><b>${chapters}</b><span>chapters read</span></div>
  </div><div class="gauge-cap">${esc(cap)}</div>`;
}
const okMark = (txt) => `<span class="ok">${icon('check')} ${txt}</span>`;
const sumRow = (k, n, title, preview, ok, right = '') => `<summary><div class="sec-k"><span class="n">${n}</span>— ${k}${ok ? okMark(ok) : right ? `<span class="r">${right}</span>` : ''}</div>
  <div class="sec-row"><div class="grow"><div class="sec-t">${title}</div>${preview ? `<div class="sec-p">${preview}</div>` : ''}</div>${icon('chevron-right')}</div></summary>`;

export async function render(main) {
  const todayStr = P.iso(new Date());
  if (viewStamp !== todayStr) { viewDay = null; viewStamp = todayStr; } // a new calendar day always opens on today
  const cal = today(), isStarted = started();
  const n = viewDay || cal, isToday = n === cal;
  const r = reading(n), w = r.week, wk = week(w), ph = phaseOf(w);
  const parts = store.parts(n), done = store.done.has(n);
  const chs = P.parseRef(r.ref), first = chs[0];
  const info = first ? bookInfo(first.usfm) : null;
  const c = P.catchup(store.done, store.start);
  const gradual = store.prefs.catchup === 'gradual' && c.behind > 0;
  const extra = gradual && isToday ? P.gradualToday(store.done, store.start).filter((x) => x !== n) : [];
  const pct = Math.round((store.done.size / 364) * 100);
  const chDone = P.chaptersDone(D.plans, store.route, store.done);
  const entry = store.dayEntry(n);
  const mins = minutes(r.ref);
  const pos = !done && store.st.readerPos && store.st.readerPos.day === n ? store.st.readerPos : null;
  const dayIdx = (n - 1) % 7; const q = wk.reflect[dayIdx % wk.reflect.length];
  const memCard = cardFor('w' + w);
  const nameStr = store.name ? esc(store.name) : 'brother';
  const bmKey = first ? `${first.usfm}.${first.ch}` : '';
  const bookmarked = bmKey && store.st.bookmarks.includes(bmKey);
  const draft = FLAGS.contentReviewed ? '' : `<div class="draft">${icon('info')}<span>Devotional content is a draft awaiting pastoral review. Scripture is the authority; test everything by it.</span></div>`;
  const viewDate = dateFor(n);
  const days = calWeek(isStarted ? viewDate : new Date());
  const prayerText = `Lord, as I read ${P.nice(r.ref)} today, open my eyes to see you and my heart to obey. ${wk.prayer}`;

  main.innerHTML = `
  <header class="topbar">
    <a class="brandmark" href="#today" aria-label="FORGED home"><b>FORGED</b></a>
    <div class="row-btns">
      <button class="iconbtn" type="button" id="tBell" aria-label="Updates">${icon('bell')}<span class="dot" id="tBellDot" hidden></span></button>
      <a class="avatar" href="#profile" aria-label="Profile" ${store.prefs.photo ? `style="background-image:url(${store.prefs.photo})"` : ''}>${store.prefs.photo ? '' : esc((store.name || 'F')[0].toUpperCase())}</a>
    </div>
  </header>

  <section class="greet rise">
    <div class="eyebrow">${fmt(new Date(), { weekday: 'long', month: 'long', day: 'numeric' })}</div>
    <h1 class="h1">${greeting()}, ${nameStr}</h1>
    <div class="theme"><span>Week ${w} of 52</span><span aria-hidden="true">·</span><b>${esc(wk.theme)}</b><span aria-hidden="true">·</span><span>${esc(ph.name)}</span></div>
  </section>

  <nav class="weekcal" aria-label="This week">${days.map(({ d, n: dn }) => {
    const cls = [dn && store.done.has(dn) ? 'on' : '', dn === cal && isStarted ? 'today' : '', dn === n && isStarted ? 'sel' : ''].join(' ');
    return `<button type="button" class="${cls}" ${dn ? `data-day="${dn}"` : 'disabled'} aria-label="${fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}${dn ? ', day ' + dn : ''}${dn && store.done.has(dn) ? ', read' : ''}"${dn === n ? ' aria-current="date"' : ''}>${DOW[d.getDay()]}<span class="dn">${d.getDate()}</span><span class="dot"></span></button>`;
  }).join('')}</nav>

  ${!isToday ? `<p class="faint" style="text-align:center;margin-top:6px">Viewing ${fmt(viewDate, { weekday: 'long', month: 'short', day: 'numeric' })} · <button class="link" type="button" id="tBack">Back to today</button></p>` : ''}

  ${gauge(pct, store.done.size, chDone, `${store.route === 'chrono' ? 'Chronological' : 'Topical'} plan · Week ${w} of 52`)}

  <div id="tWord"></div>

  ${!isStarted ? `<section class="sec rise" style="margin-top:var(--s6)"><div class="sec-k">Getting ready</div><p class="muted">Your journey begins ${fmt(dateFor(1), { weekday: 'long', month: 'long', day: 'numeric' })}. You can read ahead, or start today.</p><div class="row-btns" style="margin-top:12px"><button class="btn primary" type="button" id="tStartNow">Start today</button><a class="btn ghost" href="#profile">Change start date</a></div></section>` : ''}

  ${isStarted && isToday && c.behind > 1 && !gradual && ls.get('forged.cuDismiss') !== P.iso(new Date()) ? `
  <section class="surface rise" id="tCatch" style="margin-top:var(--s6)">
    <div class="h3">Welcome back, brother</div>
    <p class="muted" style="margin-top:4px;font-size:.9375rem">You're ${c.behind} readings behind, and that's okay. Nothing is lost.</p>
    <div class="list" style="margin-top:12px;background:var(--card)">
      <button class="li" type="button" data-cu="resume" style="width:100%;text-align:left">${icon('play')}<span class="grow"><span class="t">Resume where I left off</span><br><span class="s">Pick up at Day ${c.next}. Completed readings stay completed.</span></span>${icon('chevron-right')}</button>
      <button class="li" type="button" data-cu="gradual" style="width:100%;text-align:left">${icon('trending-up')}<span class="grow"><span class="t">Catch up gradually</span><br><span class="s">Two readings a day until you're caught up</span></span>${icon('chevron-right')}</button>
      <button class="li" type="button" data-cu="keep" style="width:100%;text-align:left">${icon('calendar-check')}<span class="grow"><span class="t">Keep today's reading</span><br><span class="s">Continue at my pace</span></span>${icon('chevron-right')}</button>
    </div>
  </section>` : ''}

  <div style="margin-top:var(--s6)">
  <section class="sec rise" aria-labelledby="w01">
    <div class="sec-k"><span class="n">01</span>— Scripture${done ? okMark('Read') : `<span class="r">~${mins} min</span>`}</div>
    <h2 class="word-ref" id="w01">${esc(P.nice(r.ref))}</h2>
    <div class="word-meta">${esc(r.cat || r.day)} · Day ${n}${isToday ? '' : ' · ' + esc(r.day)}</div>
    ${info ? `<p class="word-intro">${esc(recapFor(first))}</p>` : ''}
    <div class="word-acts">
      <button class="btn primary" type="button" id="tRead">${icon(done ? 'rotate-ccw' : 'book-open')} ${done ? 'Read again' : pos ? 'Continue' : 'Read'}</button>
      <button class="circ" type="button" id="tListen" aria-label="Listen">${icon('headphones')}</button>
      <button class="circ" type="button" id="tBm" aria-pressed="${!!bookmarked}" aria-label="${bookmarked ? 'Remove bookmark' : 'Bookmark this reading'}">${icon(bookmarked ? 'bookmark-check' : 'bookmark')}</button>
      <button class="btn ghost ${done ? 'done' : ''}" type="button" id="tDone" aria-pressed="${done}" style="margin-left:auto" title="${done ? 'Tap to mark as not read' : ''}">${done ? icon('check') + ' Read' : 'Mark read'}</button>
    </div>
    ${extra.length ? `<div class="list" style="margin-top:var(--s4)">${extra.map((x) => `<button class="li" type="button" data-open="${x}" style="width:100%;text-align:left">${icon('rotate-ccw')}<span class="grow"><span class="t">${esc(P.nice(reading(x).ref))}</span><br><span class="s">Catch-up · Day ${x}</span></span>${icon('chevron-right')}</button>`).join('')}</div>` : ''}
  </section>

  <details class="sec" aria-labelledby="w02">
    ${sumRow('Reflect', '02', `<span id="w02">${esc(wk.theme)}</span>`, esc(q), entry ? 'Reflected' : '')}
    <div class="sec-body">
      <p class="quote">${esc(wk.truth)}</p>
      <div class="stack" style="margin-top:var(--s4);gap:8px">${chs.map((ch) => `<p style="font-size:.9375rem"><b style="font-weight:600">${esc(ch.name)} ${ch.ch}</b> <span class="muted">${esc(recapFor(ch))}</span></p>`).join('')}</div>
      ${info ? `<details class="more"><summary>${icon('scroll')} Context: ${esc(first.name)}</summary><dl class="kv" style="margin-top:8px"><div><dt>Written by</dt><dd>${esc(info.who)}</dd></div><div><dt>When &amp; where</dt><dd>${esc(info.when)}</dd></div><div><dt>Big idea</dt><dd>${esc(info.big)}</dd></div><div><dt>Where Jesus shows up</dt><dd>${esc(info.jesus)}</dd></div></dl></details>` : ''}
      <details class="more"><summary>${icon('flame')} This week's devotional</summary><p class="muted" style="margin-top:8px">${esc(wk.devotional)}</p><p class="faint" style="margin-top:8px">Foundation: ${esc(wk.foundation)}</p></details>
      <p class="q" style="margin-top:var(--s4)">${esc(q)}</p>
      <label class="sr" for="tJournal">Your reflection</label>
      <textarea class="textarea" id="tJournal" style="margin-top:10px" placeholder="What did God show you? Private to you.">${esc(entry?.body || '')}</textarea>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;gap:10px"><span class="faint" id="tSaved">${entry ? 'Saved privately' : 'Only you can see this'}</span><a class="link" href="#journal">Journal</a></div>
      ${draft}
    </div>
  </details>

  <section class="sec" aria-labelledby="w03">
    <div class="sec-k"><span class="n">03</span>— Apply${store.missions.has(w) ? okMark('Done') : '<span class="r">This week</span>'}</div>
    <div class="sec-t" id="w03">This week's mission</div>
    <p class="sec-p" style="-webkit-line-clamp:unset;display:block">${esc(missionFor(w))}</p>
    <button class="btn sm ${store.missions.has(w) ? 'done' : ''}" type="button" id="tMission" style="margin-top:10px">${store.missions.has(w) ? icon('check') + ' Mission done' : 'Mark done'}</button>
  </section>

  <details class="sec" aria-labelledby="w04">
    ${sumRow('Pray', '04', '<span id="w04">Today\'s prayer</span>', esc(prayerText), parts.prayer ? 'Prayed' : '')}
    <div class="sec-body">
      <p class="serif" style="font-size:1.0625rem;line-height:1.6">${esc(prayerText)}</p>
      <div class="section-h" style="margin:var(--s5) 0 8px"><div class="eyebrow">My prayer requests</div><a class="link" href="#journal" style="font-size:.84rem">All prayers</a></div>
      <div id="tPrayList"></div>
      <form id="tPrayForm" style="display:flex;gap:6px;margin-top:8px"><label class="sr" for="tPrayIn">New prayer request</label><input class="input" id="tPrayIn" maxlength="300" placeholder="Add a request"><select class="select" id="tPrayScope" style="width:auto" aria-label="For"><option value="personal">Me</option><option value="family">Family</option><option value="others">Others</option></select><button class="circ" type="submit" aria-label="Add">${icon('plus')}</button></form>
      <div id="tCrewPrayers"></div>
      <button class="btn ${parts.prayer ? 'done' : 'primary'}" type="button" id="tPrayed" style="margin-top:var(--s4)">${parts.prayer ? icon('check') + ' Prayed today' : icon('hand-heart') + ' I prayed'}</button>
    </div>
  </details>

  <details class="sec" aria-labelledby="w05">
    ${sumRow('Memorize', '05', `<span id="w05">${esc(wk.memory.ref)}</span>`, esc(wk.memory.text), parts.memory ? 'Practiced' : '', `Level ${memCard.box}/5`)}
    <div class="sec-body">
      ${practiceBlock(wk.memory, 'tMem')}
      <div class="row-btns" style="margin-top:var(--s4)"><button class="btn ${parts.memory ? 'done' : ''}" type="button" id="tMemDone">${parts.memory ? icon('check') + ' Practiced today' : icon('brain') + ' I said it from memory'}</button><a class="btn ghost" href="#memory">Practice mode</a></div>
    </div>
  </details>

  <section class="sec" aria-labelledby="w06" id="tBro">
    <div class="sec-k"><span class="n">06</span>— Brotherhood</div>
    <div id="tBroBody"><a class="sec-row" href="#crew"><div class="grow"><div class="sec-t" id="w06">Start or join a crew</div><div class="sec-p">Optional. Men grow faster together.</div></div>${icon('chevron-right')}</a></div>
  </section>
  </div>

  <section id="tComplete" style="margin-top:var(--s4)"></section>

  <details class="more" style="margin-top:var(--s5)"><summary>${icon('timer')} The daily routine (about 25 minutes)</summary>
    <ol class="muted" style="margin:10px 0 0 20px;display:grid;gap:4px;font-size:.9375rem"><li>Opening prayer (1 min)</li><li>Scripture reading or audio (~${mins} min today)</li><li>Understand the passage (3 min)</li><li>Reflect and journal (2 min)</li><li>Practical application (2 min)</li><li>Closing prayer (2 min)</li></ol>
    <p class="faint" style="margin-top:8px">Short on time? Read the Scripture. Everything else is here to help, never to burden.</p></details>
  <p class="faint" style="text-align:center;margin:var(--s7) 0 0">${esc(BRAND.grace)}</p>`;

  requestAnimationFrame(() => requestAnimationFrame(() => { const v = main.querySelector('.gauge .val'); if (v) v.style.strokeDashoffset = v.dataset.to; }));
  main.querySelectorAll('.weekcal [data-day]').forEach((b) => b.onclick = () => { const d = +b.dataset.day; viewDay = d === cal ? null : d; rerender(); });
  $('#tBack')?.addEventListener('click', () => { viewDay = null; rerender(); });
  $('#tBm').onclick = () => { if (!bmKey) return; const i = store.st.bookmarks.indexOf(bmKey); if (i >= 0) store.st.bookmarks.splice(i, 1); else store.st.bookmarks.push(bmKey); store.write(); toast(i >= 0 ? 'Bookmark removed' : 'Bookmarked ' + first.name + ' ' + first.ch); rerender(); };

  // ----- wiring -----
  const rerender = () => render(main).then(() => paintIcons(main));
  const openDay = (day, listen = false) => openReader({ day, listen, onDone: rerender });
  $('#tRead').onclick = () => openDay(n);
  $('#tListen').onclick = () => openDay(n, true);
  main.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => openDay(+b.dataset.open));
  $('#tDone').onclick = () => { store.setDone(n); if (store.done.has(n)) { toast('Well done. Keep going.'); checkAchievements(); } else toast('Marked as not read'); rerender(); };
  $('#tStartNow')?.addEventListener('click', () => { store.start = P.iso(new Date()); store.write(); rerender(); });
  main.querySelectorAll('[data-cu]').forEach((b) => b.onclick = () => {
    const m = b.dataset.cu;
    if (m === 'resume') { store.start = P.startFor(c.next); store.prefs.catchup = 'normal'; ls.set('forged.cuDismiss', P.iso(new Date())); store.write(); toast(`Today is now Day ${P.scheduledDay(store.start)}`); }
    else if (m === 'gradual') { store.prefs.catchup = 'gradual'; store.write(); toast('Two readings a day until you’re caught up'); }
    else { ls.set('forged.cuDismiss', P.iso(new Date())); }
    rerender();
  });
  let jt = 0;
  $('#tJournal').addEventListener('input', (e) => {
    clearTimeout(jt); const v = e.target.value; $('#tSaved').textContent = 'Saving…';
    jt = setTimeout(() => { const ex = store.dayEntry(n); if (ex) { if (v.trim()) store.updateEntry(ex.id, { body: v }); else store.deleteEntry(ex.id); } else if (v.trim()) store.addEntry({ type: 'reflection', title: 'Where I saw God', body: v, day: n, ref: r.ref, prompt: q, date: P.iso(new Date()) }); store.part(n, 'forge', !!v.trim()); $('#tSaved').textContent = 'Saved privately'; }, 600);
  });
  $('#tMission').onclick = () => { store.setMission(w); if (store.missions.has(w)) { toast('Mission done. Lead on.'); checkAchievements(); } rerender(); };
  $('#tPrayed').onclick = () => { store.part(n, 'prayer'); checkAchievements(); rerender(); };
  $('#tMemDone').onclick = () => { if (!parts.memory) reviewCard('w' + w, true); store.part(n, 'memory', true); rerender(); };
  wirePractice(main, 'tMem');

  // prayer requests (private, local + synced to own row)
  const drawPrayers = () => {
    const open = store.st.journal.filter((e) => e.type === 'prayer' && !e.answered).slice(0, 5);
    $('#tPrayList').innerHTML = open.length ? `<div class="list">${open.map((e) => `<div class="li"><span class="grow"><span class="t">${esc(e.body)}</span><br><span class="s">${esc({ personal: 'For me', family: 'For my family', others: 'For others' }[e.scope] || 'Prayer')}</span></span><button class="btn sm ghost" type="button" data-ans="${e.id}">Answered</button></div>`).join('')}</div>` : '<p class="faint">No open requests yet.</p>';
    $('#tPrayList').querySelectorAll('[data-ans]').forEach((b) => b.onclick = () => answerSheet(b.dataset.ans, drawPrayers));
    paintIcons($('#tPrayList'));
  };
  drawPrayers();
  $('#tPrayForm').onsubmit = (e) => { e.preventDefault(); const v = $('#tPrayIn').value.trim(); if (!v) return; store.addEntry({ type: 'prayer', title: 'Prayer request', body: v, scope: $('#tPrayScope').value }); $('#tPrayIn').value = ''; drawPrayers(); toast('Added to your prayers'); };

  // completion
  const drawComplete = () => {
    const p = store.parts(n); const items = [['Scripture', store.done.has(n)], ['Reflect', !!store.dayEntry(n)], ['Apply', store.missions.has(w)], ['Pray', !!p.prayer], ['Memorize', !!p.memory]];
    const count = items.filter((x) => x[1]).length; const closer = CLOSERS[n % CLOSERS.length];
    $('#tComplete').innerHTML = p.complete ? `<div class="surface complete-day pop"><div class="glow">${icon('flame')}</div><div class="h2">Day ${n} complete</div><p class="quote" style="text-align:left;margin:16px auto 0;max-width:520px">${esc(closer[0])}<cite>${esc(closer[1])}</cite></p><p class="faint" style="margin-top:14px">Not to earn his love. Because you have it.</p></div>`
      : `<div class="surface"><div class="section-h" style="margin:0"><div class="h3" style="font-size:1rem">${n === today() ? 'Today' : 'Day ' + n} · ${count} of 5</div><span class="faint num">${count * 20}%</span></div><div class="bar" style="margin:10px 0 12px"><i style="width:${count * 20}%"></i></div><div class="chips">${items.map(([t, ok]) => `<span class="chip" aria-pressed="${ok}">${ok ? icon('check') : ''}${t}</span>`).join('')}</div><button class="btn primary block" type="button" id="tFinish" style="margin-top:14px" ${store.done.has(n) ? '' : 'disabled'}>Complete the day</button>${store.done.has(n) ? '' : '<p class="faint" style="margin-top:8px;text-align:center">Read the Scripture to complete the day. The rest is optional.</p>'}</div>`;
    paintIcons($('#tComplete'));
    $('#tFinish')?.addEventListener('click', () => { store.part(n, 'complete', true); drawComplete(); checkAchievements(); $('#tComplete').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  };
  drawComplete();

  // cloud-driven sections
  const drawCloud = async () => {
    if (!cloud.ready) return;
    try {
      const word = await latestWord();
      if (word && Date.now() - Date.parse(word.created_at) < 10 * 864e5) {
        $('#tWord').innerHTML = `<section class="surface rise" style="margin-top:var(--s6)"><div class="sec-k" style="color:var(--accent)">${icon('megaphone')} From the ${esc(BRAND.leaderTitle)}</div><div class="h3">${esc(word.title)}</div>${word.body ? `<p class="muted" style="margin-top:8px;white-space:pre-line">${esc(word.body)}</p>` : ''}${word.audio_url ? `<audio controls preload="none" src="${esc(word.audio_url)}" style="width:100%;margin-top:12px"></audio>` : ''}${word.video_url && /^https:\/\//.test(word.video_url) ? `<a class="btn" style="margin-top:12px" href="${esc(word.video_url)}" target="_blank" rel="noopener">${icon('play-circle')} Watch</a>` : ''}<div class="faint" style="margin-top:10px">${fmt(new Date(word.created_at), { weekday: 'long', month: 'short', day: 'numeric' })}</div></section>`;
        paintIcons($('#tWord')); $('#tBellDot').hidden = false;
      }
      const crews = await myCrews(); const crew = crews[0];
      if (crew) {
        const [st, ps, prs] = await Promise.all([crewStatus(crew.id), posts(crew.id, 2), prayers(crew.id)]);
        const sharing = st.filter((m) => m.shares || m.is_me); const inToday = sharing.filter((m) => m.read_today).length;
        const nm = await names([...new Set([...ps.map((x) => x.user_id), ...prs.slice(0, 3).map((x) => x.user_id)])]);
        $('#tBroBody').innerHTML = `<a class="sec-row" href="#crew"><div class="grow"><div class="sec-t">${esc(crew.name)}</div><div class="faint">${st.length} men · ${inToday} of ${sharing.length} sharing checked in today</div></div>${icon('chevron-right')}</a>
          <div class="eyebrow" style="margin:var(--s4) 0 4px">This week's question</div><p class="q">${esc(wk.discuss[0])}</p>
          ${ps.length ? `<div class="divider"></div>${ps.map((p) => `<div style="margin-bottom:10px"><span class="faint"><b style="color:var(--text)">${esc(nm[p.user_id] || 'Brother')}</b> · ${esc({ discussion: 'Discussion', encourage: 'Encouragement', testimony: 'Testimony', announcement: 'Announcement' }[p.kind])}</span><p style="margin-top:2px">${esc(p.body.slice(0, 160))}${p.body.length > 160 ? '…' : ''}</p></div>`).join('')}` : ''}
          `;
        const open = prs.filter((x) => !x.answered).slice(0, 3);
        if (open.length) { $('#tCrewPrayers').innerHTML = `<div class="divider"></div><div class="eyebrow" style="margin-bottom:6px">Brothers' requests</div>${open.map((x) => `<p class="muted" style="margin-bottom:6px"><b style="color:var(--text)">${esc(nm[x.user_id] || 'Brother')}:</b> ${esc(x.body)}</p>`).join('')}`; }
        paintIcons($('#tBro'));
      }
    } catch (e) { console.warn(e); }
  };
  drawCloud();
  const off = onCloud(drawCloud);

  $('#tBell').onclick = async () => {
    const word = cloud.ready ? await latestWord().catch(() => null) : null;
    const pend = ls.get('f52.pendingCrew');
    const items = [];
    if (word) items.push(`<a class="li" href="#today" data-close>${icon('megaphone')}<span class="grow"><span class="t">${esc(word.title)}</span><br><span class="s">From the ${esc(BRAND.leaderTitle)} · ${fmt(new Date(word.created_at), { month: 'short', day: 'numeric' })}</span></span></a>`);
    if (pend) items.push(`<a class="li" href="#crew" data-close>${icon('user-plus')}<span class="grow"><span class="t">You've been invited to a crew</span><br><span class="s">Code ${esc(pend)}</span></span></a>`);
    if (c.behind > 1) items.push(`<div class="li">${icon('heart-handshake')}<span class="grow"><span class="t">Welcome back</span><br><span class="s">Pick up at Day ${c.next} whenever you're ready.</span></span></div>`);
    sheet(sheetHead('Updates') + (items.length ? `<div class="list">${items.join('')}</div>` : '<p class="muted">You’re all caught up.</p>') + '<p class="faint" style="margin-top:14px">Manage notifications in Profile.</p>', { label: 'Updates' });
  };
  return () => off();
}

export function answerSheet(id, after) {
  const s = sheet(`${sheetHead('Answered prayer', 'Give thanks and remember what God did.')}<label class="label" for="ansNote">How did God answer? (optional)</label><textarea class="textarea" id="ansNote" placeholder="Write it down so you remember"></textarea><button class="btn primary block" type="button" id="ansSave" style="margin-top:14px">Mark answered</button>`, { label: 'Answered prayer' });
  s.el.querySelector('#ansSave').onclick = () => { store.updateEntry(id, { answered: true, answeredNote: s.el.querySelector('#ansNote').value.trim(), answeredAt: new Date().toISOString() }); s.close(); toast('Praise God'); after && after(); };
}
