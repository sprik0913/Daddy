// TODAY: the dashboard men open every morning. Time with Jesus is the centerpiece, not performance.
// Layout: greeting and Scripture, Time with God (six daily practices + today's hard question), week tracker,
// today's reading, FORGE lesson, prayer, brotherhood, Morning Forge, mission, verse, Forge, check-in, memory.
// Streaks, statistics and milestones live in Profile.
import { BRAND, FLAGS, phaseOf } from '../config.js';
import { store, ls } from '../core/store.js';
import { D, today, started, reading, week, dateFor, minutes, recapFor, bookInfo, missionFor, loadForge, loadDailyRecap, P } from '../core/data.js';
import { verseText } from '../core/bible.js';
import { HEROES, HERO_VERSES, VOTD, MISSIONS, MISSION_COLOR, MOODS, CHECKIN_NOTE, pick } from '../core/daily.js';
import { currentStreak, longestStreak, prayerDays, dateStreak } from '../core/stats.js';
import { cloud, onCloud, latestWord, myCrews, crewStatus, posts, prayers, names } from '../core/cloud.js';
import { $, esc, icon, toast, fmt, greeting, sheet, sheetHead, paintIcons, share, celebrate } from '../core/ui.js';
import { openReader } from './reader.js';
import { practiceBlock, wirePractice, cardFor, reviewCard } from './memory.js';
import { checkAchievements, earned } from './achievements.js';
import { openStudio } from './studio.js';
import { loadTrack, nextLesson } from './track.js';
import { todaysMix, forgeSession } from './growth.js';
import { cover } from './forge.js';
import { dayRec, hardQuestion } from './secret.js';
import { devoFor, mountDevo } from './devo.js';
import { todayCard } from './sj.js';
import { STEPS, OBEY_KINDS } from '../core/secretdata.js';

const ENCOURAGE = [
  'A new day to become the man God has called you to be.', 'Before you lead others, let God lead you.', 'Steady beats intense. Show up today.',
  'You are not earning his love. You are learning to live in it.', 'Iron sharpens iron. Lean on your brothers.', 'Grace got you here. Grace will carry you on.',
  'Lead your home by following Jesus first.', 'His mercies are new this morning. So is your reading.',
];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Which plan day the reading panel shows. null = the calendar's today. Set by tapping the week tracker.
let viewDay = null, viewStamp = '', showYear = false;
let offCloud = null; // one cloud listener at a time, however often Today re-renders

const ring = (c, frac, mid, lab, sub = '') => {
  const f = Math.max(0, Math.min(1, frac || 0));
  return `<div class="rtile" data-c="${c}"><div class="rsvg"><svg viewBox="0 0 72 72" aria-hidden="true"><circle class="trk" cx="36" cy="36" r="30" fill="none" stroke-width="7"/><circle class="val" cx="36" cy="36" r="30" fill="none" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" data-to="${(100 - f * 100).toFixed(1)}"/></svg><div class="mid">${mid}</div></div><div class="lab">${lab}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;
};
const pk = (ic, t, right = '') => `<div class="pk"><span class="ic">${icon(ic)}</span><span class="t">${t}</span>${right}</div>`;
const ok = (t) => `<span class="ok">${icon('check')} ${t}</span>`;


export async function render(main) {
  const now = new Date(), todayStr = P.iso(now);
  if (viewStamp !== todayStr) { viewDay = null; viewStamp = todayStr; } // a new calendar day always opens on today
  const cal = today(), isStarted = started();
  const n = viewDay || cal, isToday = n === cal;
  const r = reading(n), w = r.week, wk = week(w), ph = phaseOf(w), curW = P.weekOf(cal);
  const parts = store.parts(n), done = store.done.has(n);
  const chs = P.parseRef(r.ref), first = chs[0];
  const info = first ? bookInfo(first.usfm) : null;
  const c = P.catchup(store.done, store.start);
  const gradual = store.prefs.catchup === 'gradual' && c.behind > 0;
  const extra = gradual && isToday ? P.gradualToday(store.done, store.start).filter((x) => x !== n) : [];
  const pct = Math.round((store.done.size / 364) * 100);
  const chDone = P.chaptersDone(D.plans, store.route, store.done);
  const path = store.prefs.path || 'year', hideYear = path !== 'year' && !viewDay && !showYear;
  const streak = path !== 'year' ? dateStreak(store.st.log, todayStr) : isStarted ? currentStreak(store.done, cal) : 0, best = longestStreak(store.done);
  const pray = prayerDays(store.st.dayParts, isStarted ? cal : 1);
  const entry = store.dayEntry(n);
  const mins = minutes(r.ref);
  const pos = !done && store.st.readerPos && store.st.readerPos.day === n ? store.st.readerPos : null;
  const q = wk.reflect[((n - 1) % 7) % wk.reflect.length];
  const memCard = cardFor('w' + curW);
  const memWk = week(curW);
  const nameStr = store.name ? esc(store.name) : 'brother';
  const bmKey = first ? `${first.usfm}.${first.ch}` : '';
  const bookmarked = bmKey && store.st.bookmarks.includes(bmKey);
  const draft = FLAGS.contentReviewed ? '' : `<div class="draft">${icon('info')}<span>Devotional content is a draft awaiting pastoral review. Scripture is the authority; test everything by it.</span></div>`;
  const hero = pick(HEROES, now), hv = pick(HERO_VERSES, now, 5), votd = pick(VOTD, now, 11);
  const dm = pick(MISSIONS, now, 3), dmDone = !!store.st.dailyMissions[todayStr];
  const mood = store.st.checkins[todayStr]?.mood;
  const wkStart = (w - 1) * 7 + 1;
  const prayerText = `Lord, as I read ${P.nice(r.ref)} today, open my eyes to see you and my heart to obey. ${wk.prayer}`;
  const votdKey = Array.from({ length: votd[3] - votd[2] + 1 }, (_, i) => `${votd[0]}.${votd[1]}.${votd[2] + i}`).join(',');
  const votdSaved = store.st.saved.some((s) => s.key === votdKey), votdBm = store.st.bookmarks.includes(votdKey);
  const memId = 'c-' + votdKey.split(',')[0];
  const votdMem = !!store.st.memory.custom.find((x) => x.id === memId);
  const earnedCount = earned().length;
  const showThemeTip = ['venom', 'contrast'].includes(store.prefs.theme) && !ls.get('forged.themeTip');

  const flameSVG = `<svg class="flame" viewBox="0 0 24 32" aria-hidden="true"><path d="M12 1c1.6 5.3 7.7 8.6 7.7 16.4A7.7 7.7 0 0 1 4.3 17.4c0-3.6 1.8-5.9 3.7-7.6.2 3.3 1.6 5 3.3 5.6-.9-4.4.2-9.1.7-14.4z" fill="currentColor"/><path d="M12 31a4.8 4.8 0 0 1-4.8-4.8c0-2.8 2.4-4.4 3.3-7 .8 1.6 1.8 2.3 2.8 2.6.3-1 .1-2.3-.2-3.6 2.3 1.8 3.7 4.5 3.7 8A4.8 4.8 0 0 1 12 31z" fill="#FFD3C2" opacity=".9"/></svg>`;
  main.innerHTML = `
  <section class="stage-hero" aria-label="Today">
    <img src="assets/hero/${hero.file}" alt="${esc(hero.alt)}" width="960" height="600" fetchpriority="high" decoding="async">
    <header class="topbar over">
      <a class="brandmark" href="#today" aria-label="FORGED52 home"><b>FORGED<span>52</span></b></a>
      <div class="row-btns">
        <button class="iconbtn" type="button" id="tBell" aria-label="Updates">${icon('bell')}<span class="dot" id="tBellDot" hidden></span></button>
        <a class="avatar" href="#profile" aria-label="Profile" ${store.prefs.photo ? `style="background-image:url(${store.prefs.photo})"` : ''}>${store.prefs.photo ? '' : esc((store.name || 'F')[0].toUpperCase())}</a>
      </div>
    </header>
    <div class="sh-in rise">
      <div class="eyebrow">${fmt(now, { weekday: 'long', month: 'long', day: 'numeric' })} · Week ${curW}</div>
      <h1 class="display">${greeting()},<br>${nameStr}.</h1>
      <p class="sh-lead">${ENCOURAGE[(cal + now.getDate()) % ENCOURAGE.length]}</p>
      <figure class="sh-verse"><blockquote id="tHeroV">&nbsp;</blockquote><figcaption>${esc(hv[4])} · WEB</figcaption></figure>
    </div>
    <button class="credit" type="button" id="tCredit" aria-label="Photo credit">${icon('camera')}</button>
  </section>

  ${showThemeTip ? `<section class="panel rise" id="tTheme">${pk('zap', 'New look')}<p class="muted">FORGED52 has a new bold design. You are using the ${store.prefs.theme === 'venom' ? 'Venom' : 'High contrast'} theme. Want to try the new Carbon theme?</p><div class="acts"><button class="btn cc" type="button" data-tt="carbon">Try Carbon</button><button class="btn ghost" type="button" data-tt="keep">Keep my theme</button></div></section>` : ''}

  <div id="tWord"></div>

  <section class="cmd rise" id="tPlan" aria-label="Today's battle plan"></section>


  ${path === 'journal' ? '<div id="tSJ"></div>' : ''}
  ${path === 'devo' ? `<section class="panel rise dv" id="tDevo" aria-label="Today’s devotional" hidden></section>` : ''}
  ${path !== 'year' ? `<button class="sec-row panel quiet" type="button" id="tYearToggle" aria-expanded="${!hideYear}" style="width:100%;text-align:left"><div class="grow"><div class="eyebrow c">Bible in a year · optional</div><div class="muted" style="font-size:.94rem">Today's reading: ${esc(P.nice(r.ref))}${done ? ' · read' : ''}</div></div>${icon(hideYear ? 'chevron-down' : 'chevron-up')}</button>` : ''}
  <div id="tYear" ${hideYear ? 'hidden' : ''}>
  <nav class="tracker" aria-label="Week ${w}">${[0, 1, 2, 3, 4, 5, 6].map((i) => {
    const dn = wkStart + i, d = dateFor(dn), isDone = store.done.has(dn);
    const st = !isStarted ? (isDone ? 'ahead' : 'up') : dn === cal ? (isDone ? 'done' : 'today') : dn > cal ? (isDone ? 'ahead' : 'up') : isDone ? 'done' : 'missed';
    const cls = [st, dn === cal && isStarted ? 'today' : '', dn === n ? 'sel' : ''].join(' ');
    return `<button type="button" class="${cls}" data-day="${dn}" aria-label="${fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}, ${dn === cal ? (isDone ? 'today, read' : 'today') : st === 'done' ? 'read' : st === 'ahead' ? 'upcoming, read ahead' : st === 'missed' ? 'not read yet' : 'upcoming'}"${dn === n ? ' aria-current="date"' : ''}>${DOW[d.getDay()]}<span class="dd">${isDone ? icon('check') : d.getDate()}</span><i class="seldot"></i></button>`;
  }).join('')}</nav>
  <div class="tracker-key" aria-hidden="true"><span><i style="background:var(--accent)"></i>Read</span><span><i style="background:#101010;box-shadow:inset 0 0 0 2px var(--accent)"></i>Today</span><span><i style="background:var(--card-2)"></i>Coming up</span><span><i style="border:1.5px dashed var(--flame)"></i>To catch up</span></div>
  ${!isStarted ? `<section class="panel rise" data-c="lead">${pk('calendar', 'Getting ready')}<p class="muted">Your journey begins ${fmt(dateFor(1), { weekday: 'long', month: 'long', day: 'numeric' })}. You can read ahead, or start today.</p><div class="acts"><button class="btn cc" type="button" id="tStartNow">Start today</button><a class="btn ghost" href="#profile">Change start date</a></div></section>` : ''}

  ${isStarted && isToday && c.behind > 1 && !gradual && ls.get('forged.cuDismiss') !== todayStr ? `
  <section class="panel rise" data-c="bro" id="tCatch">
    ${pk('heart-handshake', 'Welcome back')}
    <div class="h3">Today is another opportunity to grow.</div>
    <p class="muted" style="margin-top:4px">You have ${c.behind} readings to catch up on, and that's okay. Nothing is lost. Today's reading is below.</p>
    <details class="cmd-fold"><summary>${icon('chevron-down')} See your options</summary><div class="list" style="margin-top:12px">
      <button class="li" type="button" data-cu="gradual" style="width:100%;text-align:left">${icon('trending-up')}<span class="grow"><span class="t">Catch up gradually</span><br><span class="s">One extra reading a day until you're caught up</span></span>${icon('chevron-right')}</button>
      <a class="li" href="#journey-catchup">${icon('list-checks')}<span class="grow"><span class="t">Open the catch-up center</span><br><span class="s">See every missed reading and pick what to read</span></span>${icon('chevron-right')}</a>
      <button class="li" type="button" data-cu="resume" style="width:100%;text-align:left">${icon('rotate-ccw')}<span class="grow"><span class="t">Move my plan forward</span><br><span class="s">Pick up at Day ${c.next}. Completed readings stay completed.</span></span>${icon('chevron-right')}</button>
      <button class="li" type="button" data-cu="keep" style="width:100%;text-align:left">${icon('x')}<span class="grow"><span class="t">Not today</span><br><span class="s">Hide this until tomorrow</span></span></button>
    </div></details>
  </section>` : ''}

  <section class="panel rise ${done ? 'is-done' : ''}" data-c="word" id="tReading" aria-labelledby="tRef">
    ${pk('book-open', isToday ? "Today's reading" : esc(fmt(dateFor(n), { weekday: 'long', month: 'short', day: 'numeric' })), done ? ok('Complete') : `<span class="r">${icon('clock')} ~${mins} min</span>`)}
    <h2 class="ref-big" id="tRef">${esc(P.nice(r.ref))}</h2>
    <div class="faint" style="margin-top:4px">${esc(r.cat || '')}${r.cat ? ' · ' : ''}Day ${n} of 364 · Week ${w}: ${esc(wk.theme)}</div>
    ${info ? `<p class="muted" style="margin-top:10px">${esc(recapFor(first))}</p>` : ''}
    ${pos ? `<div class="prog" aria-label="Reading progress"><i style="width:${Math.round(((pos.ci || 0) / chs.length) * 100)}%"></i></div><div class="faint" style="margin-top:4px">Chapter ${(pos.ci || 0) + 1} of ${chs.length}</div>` : ''}
    <div class="acts">
      <button class="btn cc" type="button" id="tRead">${icon(done ? 'rotate-ccw' : pos ? 'book-open-check' : 'book-open')} ${done ? 'Read again' : pos ? 'Continue reading' : 'Start reading'}</button>
      ${FLAGS.audioEnabled ? `<button class="circ soft" type="button" id="tListen" aria-label="Listen to this reading">${icon('headphones')}</button>` : ''}
      <button class="circ soft" type="button" id="tBm" aria-pressed="${!!bookmarked}" aria-label="${bookmarked ? 'Remove bookmark' : 'Bookmark this reading'}">${icon(bookmarked ? 'bookmark-check' : 'bookmark')}</button>
      <span class="grow"></span>
      <button class="btn ${done ? 'done' : 'soft'}" type="button" id="tDone" aria-pressed="${done}">${done ? icon('check-circle-2') + ' Read' : icon('circle') + ' Mark complete'}</button>
    </div>
    <div id="tRecap"></div>
    ${!isToday ? `<p class="faint" style="margin-top:10px"><button class="link" type="button" id="tBack">Back to today's reading</button></p>` : ''}
    ${extra.length ? `<div class="list" style="margin-top:var(--s4)">${extra.map((x) => `<button class="li" type="button" data-open="${x}" style="width:100%;text-align:left">${icon('rotate-ccw')}<span class="grow"><span class="t">${esc(P.nice(reading(x).ref))}</span><br><span class="s">Catch-up · Day ${x}</span></span>${icon('chevron-right')}</button>`).join('')}</div>` : ''}
    <details class="understand">
      <summary>${icon('lightbulb')} Understand and apply ${icon('chevron-right').replace('aria-hidden', 'class="chev" aria-hidden')}</summary>
      ${info ? `<div class="ublk"><h4>Historical context</h4><p><b>${esc(first.name)}</b>: ${esc(info.when)}. Written by ${esc(info.who)}. ${esc(info.big)}</p></div>` : ''}
      <div class="ublk"><h4>Key takeaway</h4><p>${esc(wk.truth)}</p></div>
      ${chs.length > 1 ? `<div class="ublk"><h4>Chapter by chapter</h4>${chs.map((ch) => `<p style="margin-top:4px"><b>${esc(ch.name)} ${ch.ch}</b> ${esc(recapFor(ch))}</p>`).join('')}</div>` : ''}
      ${info ? `<div class="ublk"><h4>Where Jesus shows up</h4><p>${esc(info.jesus)}</p></div>` : ''}
      <div class="ublk"><h4>Reflection</h4><p class="q" style="color:var(--text)">${esc(q)}</p>
        <label class="sr" for="tJournal">Your reflection</label>
        <textarea class="textarea" id="tJournal" style="margin-top:10px" placeholder="What did God show you? Private to you.">${esc(entry?.body || '')}</textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;gap:10px"><span class="faint" id="tSaved">${entry ? 'Saved privately' : 'Only you can see this'}</span><a class="link" href="#journal">Journal</a></div></div>
      <div class="ublk"><h4>Personal application · this week</h4><p>${esc(missionFor(w))}</p>
        <button class="btn sm ${store.missions.has(w) ? 'done' : 'soft'}" type="button" id="tMission" style="margin-top:8px">${store.missions.has(w) ? icon('check') + ' Mission done' : 'Mark this week’s mission done'}</button></div>
      <details class="more"><summary>${icon('flame')} This week's devotional</summary><p class="muted" style="margin-top:8px">${esc(wk.devotional)}</p><p class="faint" style="margin-top:8px">Foundation: ${esc(wk.foundation)}</p></details>
      ${draft}
    </details>
  </section>

  </div>

  ${path !== 'devo' ? `<section class="panel rise dv" id="tDevo" aria-label="Today’s devotional" hidden></section>` : ''}

  <section class="sp-today rise" id="tSecret" aria-labelledby="tSecH"></section>



  <section class="panel rise" id="tMis" data-c="${MISSION_COLOR[dm[0]] || 'forge'}" aria-labelledby="tDm">
    ${pk('target', "Today's mission", dmDone ? ok('Done') : '<span class="r">Optional</span>')}
    <p class="h3" id="tDm" style="font-weight:600;line-height:1.35">${esc(dm[1])}</p>
    <button class="refbtn" type="button" id="tDmRef" style="margin-top:10px">${icon('book-open')} ${esc(dm[3])}</button>
    <div class="acts"><button class="btn ${dmDone ? 'done' : 'cc'}" type="button" id="tDmDone">${dmDone ? icon('check-circle-2') + ' Done today' : icon('circle') + ' I did this'}</button></div>
  </section>

  <section class="panel quiet rise" id="tPray" data-c="pray" aria-labelledby="tPrayH">
    ${pk('hand-heart', 'Prayer', parts.prayer ? ok('Prayed') : '')}
    <p class="serif" id="tPrayH" style="font-size:1.06rem;line-height:1.6">${esc(prayerText)}</p>
    <div class="section-h" style="margin:var(--s5) 0 8px"><div class="eyebrow c">My prayer requests</div><a class="link" href="#journal-prayer" style="font-size:.84rem">All prayers</a></div>
    <div id="tPrayList"></div>
    <form id="tPrayForm" style="display:flex;gap:6px;margin-top:8px"><label class="sr" for="tPrayIn">New prayer request</label><input class="input" id="tPrayIn" maxlength="300" placeholder="Add a prayer request"><button class="circ soft" type="submit" aria-label="Add prayer request">${icon('plus')}</button></form>
    <div id="tCrewPrayers"></div>
    <div class="acts"><button class="btn ${parts.prayer ? 'done' : 'cc'}" type="button" id="tPrayed">${parts.prayer ? icon('check') + ' Prayed today' : icon('hand-heart') + ' I prayed'}</button><a class="btn ghost" href="#study-prayer">${icon('compass')} Guided prayer</a></div>
  </section>

  <div id="tTrack"></div>

  <div class="lvl-h"><span>${icon('swords')}</span><div><h2>Level up</h2><p>Go further today: train, memorize, check in and stand with your brothers.</p></div></div>
  <section class="panel quiet rise" data-c="bro" id="tBro" aria-labelledby="tBroH">
    ${pk('users', 'Brotherhood')}
    <div id="tBroBody"><a class="sec-row" href="#crew"><div class="grow"><div class="h3" id="tBroH">Start or join a crew</div><div class="muted" style="font-size:.94rem">Optional. Private groups of 2–12 men. Men grow faster together.</div></div>${icon('chevron-right')}</a></div>
    <a class="sec-row" href="#crew" style="margin-top:10px"><div class="grow"><div class="eyebrow c">This week’s conversation</div><div class="muted" style="font-size:.94rem">Where are you struggling? What are you hiding? Call a brother or meet face to face.</div></div>${icon('phone')}</a>
  </section>

  <section id="tMorning" class="mfd" aria-label="Morning Forge"></section>



  <div class="section-title"><h2>Enter the Forge</h2><a href="#forge">All challenges</a></div>
  <div id="tForge" class="chal-row" aria-label="Guided challenges"><p class="faint">Loading challenges…</p></div>

  <div class="shortcuts" aria-label="Shortcuts">
    <a class="sc" data-c="pray" href="#time-practices"><span class="ic">${icon('wind')}</span>Practices</a>
    <a class="sc" data-c="pray" href="#study-prayer"><span class="ic">${icon('hand-heart')}</span>Guided prayer</a>
    <a class="sc" data-c="lead" href="#declare"><span class="ic">${icon('megaphone')}</span>Declarations</a>
    <a class="sc" data-c="father" href="#family"><span class="ic">${icon('home')}</span>Family</a>
    <a class="sc" data-c="memory" href="#memory"><span class="ic">${icon('brain')}</span>Memory</a>
    <a class="sc" data-c="word" href="#journal-sermon"><span class="ic">${icon('notebook-pen')}</span>Sermon notes</a>
    <a class="sc" data-c="word" href="#verse"><span class="ic">${icon('shuffle')}</span>Random verse</a>
    <a class="sc" data-c="bro" href="#reflect"><span class="ic">${icon('calendar-check')}</span>Weekly reflection</a>
    <a class="sc" data-c="forge" href="#journal"><span class="ic">${icon('book-marked')}</span>Journal</a>
  </div>

  <details class="td-more" id="tMore"><summary><span class="grow"><b>Verse of the day, check-in and memory</b><span>Tap to open</span></span>${icon('chevron-down')}</summary>
  <section class="panel quiet open-verse rise" data-c="ach" aria-labelledby="tVotdRef">
    ${pk('sparkles', 'Verse of the day')}
    <p class="verse" id="tVotd">&nbsp;</p>
    <div class="verse-ref" id="tVotdRef">${esc(votd[4])} · WEB</div>
    <div class="toolrow" role="group" aria-label="Verse actions">
      <button class="tool" type="button" data-vt="save" aria-pressed="${votdSaved}">${icon(votdSaved ? 'heart' : 'heart')}Save</button>
      <button class="tool" type="button" data-vt="bm" aria-pressed="${votdBm}">${icon(votdBm ? 'bookmark-check' : 'bookmark')}Bookmark</button>
      <button class="tool" type="button" data-vt="copy">${icon('copy')}Copy</button>
      <button class="tool" type="button" data-vt="share">${icon('share-2')}Share</button>
      <button class="tool" type="button" data-vt="img">${icon('image')}Image</button>
      <button class="tool" type="button" data-vt="mem" aria-pressed="${votdMem}">${icon('brain')}Memorize</button>
    </div>
    <a class="link" href="#verse" style="display:inline-flex;align-items:center;gap:6px;margin-top:14px">${icon('shuffle')} Another verse</a>
  </section>
  <section class="panel quiet rise" data-c="pray" aria-labelledby="tMoodH">
    ${pk('heart-pulse', 'Check in', '<span class="r">' + icon('lock') + ' Private</span>')}
    <p class="h3" id="tMoodH">How is your heart today?</p>
    <div class="moods" style="margin-top:12px" role="group" aria-label="How are you today">${MOODS.map((m) => `<button class="mood" type="button" data-mood="${m.id}" aria-pressed="${mood === m.id}">${icon(m.icon)} ${esc(m.name)}</button>`).join('')}</div>
    <div id="tMoodOut"></div>
  </section>

  <section class="panel quiet rise" data-c="memory" aria-labelledby="tMemH">
    ${pk('brain', 'Scripture memory', parts.memory ? ok('Practiced') : `<span class="r">Level ${memCard.box}/5</span>`)}
    <p class="h3" id="tMemH">${esc(memWk.memory.ref)}</p>
    <details class="understand"><summary>${icon('play')} Practice this week's verse ${icon('chevron-right').replace('aria-hidden', 'class="chev" aria-hidden')}</summary>
      <div style="margin-top:10px">${practiceBlock(memWk.memory, 'tMem')}</div>
      <div class="acts"><button class="btn ${parts.memory ? 'done' : 'cc'}" type="button" id="tMemDone">${parts.memory ? icon('check') + ' Practiced today' : icon('brain') + ' I said it from memory'}</button><a class="btn ghost" href="#memory">Practice mode</a></div>
    </details>
  </section>




  </details>
  <p class="faint" style="text-align:center;margin:var(--s7) 0 0">${esc(BRAND.grace)}</p>`;

  // ----- the command center: today's five moves, a ring and the numbers -----
  let devoE = null;
  const planNow = () => {
    const el = $('#tPlan'); if (!el) return;
    const rec = dayRec(todayStr), k = rec ? STEPS.filter((x) => rec.steps[x.key]).length : 0;
    let dvDone = false; if (devoE?.out) { try { dvDone = JSON.parse(localStorage.getItem(`f52.dvdone.${devoE.title}`) || '[]').length >= devoE.out.length; } catch {} }
    const pp = store.parts(n), rd = store.done.has(n), mi = !!store.st.dailyMissions[todayStr];
    const moves = [
      { id: 'tReading', ic: 'book-open', t: 'Read the Word', s: `${P.nice(r.ref)} · ~${mins} min`, ok: rd },
      ...(devoE ? [{ id: 'tDevo', ic: 'flame', t: 'Devotional', s: devoE.title, ok: dvDone }] : []),
      { id: 'tSecret', ic: 'wind', t: 'Time with God', s: rec?.obey ? 'Met with him' : k ? `${k} of 6 practices` : 'Six practices', ok: !!rec?.obey },
      { id: 'tPray', ic: 'hand-heart', t: 'Pray', s: 'For your home and your brothers', ok: !!pp.prayer },
      { id: 'tMis', ic: 'target', t: "Today's mission", s: dm[1], ok: mi },
    ];
    const got = moves.filter((m) => m.ok).length, all = got === moves.length, C = 2 * Math.PI * 46;
    const line = all ? 'Battle won. Go lead your people.' : got === 0 ? 'The day isn\'t won yet. Start with the Word.' : got >= moves.length - 1 ? 'One more. Finish strong.' : 'Keep swinging. You\'re in the fight.';
    el.classList.toggle('won', all);
    el.innerHTML = `<div class="cmd-top">
        <div class="cmd-ring" role="img" aria-label="${got} of ${moves.length} done"><svg viewBox="0 0 108 108"><circle cx="54" cy="54" r="46" class="bg"/><circle cx="54" cy="54" r="46" class="fg" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - got / moves.length)}"/></svg><div><b>${got}<small>/${moves.length}</small></b><span>done</span></div></div>
        <div class="cmd-txt"><div class="cmd-k">${icon('swords')} Today's battle plan</div><p>${esc(line)}</p></div>
      </div>
      <a class="cmd-stats" href="#profile" aria-label="Your progress">
        <span class="${streak ? 'lit' : ''}"><b>${icon('flame')}${streak}</b><i>day streak</i></span>
        <span><b>${pct}%</b><i>of the Bible</i></span>
        <span><b>${curW}<small>/52</small></b><i>week</i></span>
        <span><b>${best}</b><i>best streak</i></span>
      </a>
      <div class="cmd-moves">${moves.map((m, i) => `<button type="button" class="cmd-mv${m.ok ? ' ok' : ''}" data-go="${m.id}"><span class="cmd-ic">${icon(m.ok ? 'check' : m.ic)}</span><span class="grow"><b>${esc(m.t)}</b><small>${esc(m.s)}</small></span><span class="cmd-n">${m.ok ? 'Done' : String(i + 1).padStart(2, '0')}</span></button>`).join('')}</div>`;
    paintIcons(el);
    el.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => { const t = document.getElementById(b.dataset.go); if (!t) return; if (t.hidden) t.hidden = false; t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  };
  planNow();
  if (!main.dataset.planWired) { main.dataset.planWired = '1'; main.addEventListener('click', () => setTimeout(() => document.getElementById('tPlan') && window.__f52plan?.(), 350)); }
  window.__f52plan = planNow;

  // ----- animate rings -----
  requestAnimationFrame(() => requestAnimationFrame(() => main.querySelectorAll('.rsvg .val[data-to]').forEach((v) => { v.style.strokeDashoffset = v.dataset.to; })));

  // ----- Scripture text (exact WEB) -----
  verseText(hv[0], hv[1], hv[2], hv[3]).then((t) => { const el = $('#tHeroV'); if (el) el.textContent = t; }).catch(() => {});
  let votdText = '';
  verseText(votd[0], votd[1], votd[2], votd[3]).then((t) => { votdText = t; const el = $('#tVotd'); if (el) el.textContent = t; }).catch(() => {});

  // ----- wiring -----
  const rerender = () => render(main).then(() => paintIcons(main));
  const openDay = (day, listen = false) => openReader({ day, listen, onDone: rerender });
  $('#tCredit').onclick = () => sheet(`${sheetHead('Photo')}<p class="muted">${esc(hero.alt)}.</p><p class="faint" style="margin-top:8px">Photo by ${esc(hero.credit)}, ${esc(hero.license)}, via <a class="link" href="${esc(hero.src)}" target="_blank" rel="noopener">Wikimedia Commons</a>. Cropped and color graded for FORGED52.</p>`, { label: 'Photo credit' });
  main.querySelectorAll('[data-tt]').forEach((b) => b.onclick = () => { ls.set('forged.themeTip', '1'); if (b.dataset.tt === 'carbon') { store.prefs.theme = 'carbon'; store.write(); import('../app.js').then((m) => m.applyTheme && m.applyTheme()); } rerender(); });
  main.querySelectorAll('.tracker [data-day]').forEach((b) => b.onclick = () => { const d = +b.dataset.day; viewDay = d === cal ? null : d; rerender().then(() => $('#tReading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); });
  $('#tBack')?.addEventListener('click', () => { viewDay = null; rerender(); });
  $('#tBm').onclick = () => { if (!bmKey) return; const i = store.st.bookmarks.indexOf(bmKey); if (i >= 0) store.st.bookmarks.splice(i, 1); else store.st.bookmarks.push(bmKey); store.write(); toast(i >= 0 ? 'Bookmark removed' : `Bookmarked ${first.name} ${first.ch}`); rerender(); };
  $('#tRead').onclick = () => openDay(n);
  $('#tListen')?.addEventListener('click', () => openDay(n, true));
  main.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => openDay(+b.dataset.open));
  $('#tDone').onclick = () => {
    store.setDone(n);
    if (store.done.has(n)) { celebrate('var(--c-word)'); toast(n === cal ? 'Today’s reading is complete. Well done.' : `Day ${n} complete`); checkAchievements(); } else toast('Marked as not read');
    rerender().then(() => $('#tReading')?.classList.add('done-glow'));
  };
  $('#tStartNow')?.addEventListener('click', () => { store.start = P.iso(new Date()); store.write(); rerender(); });
  main.querySelectorAll('[data-cu]').forEach((b) => b.onclick = () => {
    const m = b.dataset.cu;
    if (m === 'resume') { store.start = P.startFor(c.next); store.prefs.catchup = 'normal'; ls.set('forged.cuDismiss', todayStr); store.write(); toast(`Today is now Day ${P.scheduledDay(store.start)}`); }
    else if (m === 'gradual') { store.prefs.catchup = 'gradual'; store.write(); toast('One extra reading a day until you’re caught up'); }
    else ls.set('forged.cuDismiss', todayStr);
    rerender();
  });
  let jt = 0;
  $('#tJournal').addEventListener('input', (e) => {
    clearTimeout(jt); const v = e.target.value; $('#tSaved').textContent = 'Saving…';
    jt = setTimeout(() => { const ex = store.dayEntry(n); if (ex) { if (v.trim()) store.updateEntry(ex.id, { body: v }); else store.deleteEntry(ex.id); } else if (v.trim()) store.addEntry({ type: 'reflection', title: 'Where I saw God', body: v, day: n, ref: r.ref, prompt: q, date: todayStr }); store.part(n, 'forge', !!v.trim()); $('#tSaved').textContent = 'Saved privately'; }, 600);
  });
  $('#tMission').onclick = () => { store.setMission(w); if (store.missions.has(w)) { celebrate('var(--c-forge)'); toast('Mission done. Lead on.'); checkAchievements(); } rerender(); };

  // verse of the day
  main.querySelector('[aria-label="Verse actions"]').onclick = async (e) => {
    const b = e.target.closest('[data-vt]'); if (!b) return; const a = b.dataset.vt; const text = votdText || await verseText(votd[0], votd[1], votd[2], votd[3]);
    const line = `“${text}” ${votd[4]} (WEB)`;
    if (a === 'save') { const ex = store.st.saved.find((s) => s.key === votdKey); if (ex) store.st.saved = store.st.saved.filter((s) => s !== ex); else store.st.saved.unshift({ key: votdKey, ref: votd[4], text, collections: ['Favorites'], saved: new Date().toISOString() }); store.write(); b.setAttribute('aria-pressed', !ex); toast(ex ? 'Removed from Favorites' : 'Saved to Favorites'); }
    else if (a === 'bm') { const i = store.st.bookmarks.indexOf(votdKey); if (i >= 0) store.st.bookmarks.splice(i, 1); else store.st.bookmarks.push(votdKey); store.write(); b.setAttribute('aria-pressed', i < 0); toast(i >= 0 ? 'Bookmark removed' : 'Bookmarked'); }
    else if (a === 'copy') { try { await navigator.clipboard.writeText(line); toast('Copied'); } catch { toast('Copy is not available here'); } }
    else if (a === 'share') share({ title: votd[4], text: line, url: BRAND.siteUrl });
    else if (a === 'img') openStudio({ text, ref: votd[4], tr: 'WEB' });
    else if (a === 'mem') { if (!store.st.memory.custom.find((x) => x.id === memId)) { store.st.memory.custom.push({ id: memId, ref: votd[4], text }); store.write(); toast('Added to Scripture memory'); } else toast('Already in your memory verses'); b.setAttribute('aria-pressed', 'true'); }
  };

  // daily mission
  $('#tDmRef').onclick = () => { const m = dm[2].match(/^(\w{3})\.(\d+)\.(\d+)(?:-(\d+))?$/); verseText(m[1], +m[2], +m[3], +(m[4] || m[3])).then((t) => sheet(`${sheetHead(dm[3], 'World English Bible')}<p class="verse">${esc(t)}</p>`, { label: dm[3] })); };
  $('#tDmDone').onclick = () => { const on = !store.st.dailyMissions[todayStr]; if (on) { store.st.dailyMissions[todayStr] = true; store.mark('mission'); celebrate('var(--c-forge)'); } else delete store.st.dailyMissions[todayStr]; store.write(); rerender(); };

  // prayer
  $('#tPrayed').onclick = () => { const was = parts.prayer; store.part(n, 'prayer'); if (!was) celebrate('var(--c-pray)'); checkAchievements(); rerender(); };
  const drawPrayers = () => {
    const open = store.st.journal.filter((e) => e.type === 'prayer' && !e.answered).sort((x, y) => (y.remind && y.remind <= todayStr) - (x.remind && x.remind <= todayStr)).slice(0, 4);
    $('#tPrayList').innerHTML = open.length ? `<div class="list">${open.map((e) => `<div class="li"><span class="grow"><span class="t">${esc(e.body)}</span><br><span class="s">${e.remind && e.remind <= todayStr ? icon('bell') + ' Reminder · ' : ''}${esc(e.category || { personal: 'For me', family: 'For my family', others: 'For others' }[e.scope] || 'Prayer')}</span></span><button class="btn sm ghost" type="button" data-ans="${e.id}">Answered</button></div>`).join('')}</div>` : '<p class="faint">No open requests yet.</p>';
    $('#tPrayList').querySelectorAll('[data-ans]').forEach((b) => b.onclick = () => answerSheet(b.dataset.ans, drawPrayers));
    paintIcons($('#tPrayList'));
  };
  drawPrayers();
  $('#tPrayForm').onsubmit = (e) => { e.preventDefault(); const v = $('#tPrayIn').value.trim(); if (!v) return; store.addEntry({ type: 'prayer', title: 'Prayer request', body: v, scope: 'personal', category: 'Personal' }); $('#tPrayIn').value = ''; drawPrayers(); toast('Added to your prayers'); };

  // check-in
  const drawMood = (id) => {
    const m = MOODS.find((x) => x.id === id); const out = $('#tMoodOut'); if (!m) { out.innerHTML = ''; return; }
    out.innerHTML = `<div class="ublk" style="margin-top:14px">${m.refs.map((rf) => `<p class="serif" data-mv="${rf.join('|')}" style="color:var(--text);font-size:1.02rem;margin-top:6px">&nbsp;</p><div class="faint">${esc(rf[4])} (WEB)</div>`).join('')}<h4 style="margin-top:12px">A prayer</h4><p>${esc(m.prayer)}</p></div><p class="faint" style="margin-top:10px">${esc(CHECKIN_NOTE)}</p>`;
    out.querySelectorAll('[data-mv]').forEach((p) => { const [u, ch, a, b] = p.dataset.mv.split('|'); verseText(u, +ch, +a, +b).then((t) => { p.textContent = t; }); });
  };
  drawMood(mood);
  main.querySelectorAll('[data-mood]').forEach((b) => b.onclick = () => {
    const id = b.dataset.mood, same = store.st.checkins[todayStr]?.mood === id;
    if (same) delete store.st.checkins[todayStr]; else store.st.checkins[todayStr] = { mood: id, at: new Date().toISOString() };
    store.write(); main.querySelectorAll('[data-mood]').forEach((x) => x.setAttribute('aria-pressed', !same && x === b)); drawMood(same ? null : id);
  });

  // memory
  $('#tMemDone').onclick = () => { if (!parts.memory) { reviewCard('w' + curW, true); celebrate('var(--c-memory)'); } store.part(n, 'memory', true); rerender(); };
  wirePractice(main, 'tMem');

  // Daily Recap: what you just read, chapter by chapter (open once the reading is done)
  loadDailyRecap().then((R) => {
    const el = $('#tRecap'); if (!el) return;
    const items = chs.map((ch) => ({ ch, r: R.chapters[ch.usfm + '.' + ch.ch] })); const day = (R.days || {})[r.ref];
    if (!day && !items.some((x) => x.r)) return;
    const block = (title, x) => `<div class="rc-ch"><div class="rc-t">${esc(title)}</div><p>${esc(x.story)}</p>
        ${x.thread ? `<div class="rc-sec">The thread</div><div class="rc-thread">${x.thread.map((t) => `<button type="button" class="rc-x" data-rx="${t.u}|${t.c}|${t.a}"><b>${esc(t.label)}</b><span>${esc(t.why)}</span></button>`).join('')}</div>` : ''}
        <div class="rc-row"><b>Where’s God?</b> ${esc(x.god)}</div><div class="rc-row"><b>Where’s Jesus?</b> ${esc(x.jesus)}</div>
        ${x.real ? `<div class="rc-real"><div class="rc-sec" style="color:var(--flame)">${icon('flame')} Straight talk</div><p>${esc(x.real)}</p></div>` : ''}
        <div class="rc-take">${esc(x.line)}</div>
        ${(x.ask || []).map((q) => `<div class="rc-ask">${icon('message-circle-question')} ${esc(q)}</div>`).join('')}
        ${x.do ? `<div class="rc-do"><b>Do this today</b> ${esc(x.do)}</div>` : ''}</div>`;
    const perCh = items.map(({ ch, r: x }) => x ? block(`${ch.name} ${ch.ch}`, x) : `<div class="rc-ch"><div class="rc-t">${esc(ch.name)} ${ch.ch}</div><p>${esc(recapFor(ch))}</p></div>`).join('');
    el.innerHTML = `<details class="recap" ${done ? 'open' : ''}><summary><span class="rc-k">${icon('sparkles')} Daily Recap</span><span class="faint">${done ? 'What you just read' : 'Read first, then recap'}</span>${icon('chevron-down')}</summary>
      ${day ? block(P.nice(r.ref), day) + (chs.length > 1 && items.some((x) => x.r) ? `<details class="rc-more"><summary>${icon('list')} Go chapter by chapter ${icon('chevron-down')}</summary>${perCh}</details>` : '') : perCh}
      ${FLAGS.contentReviewed ? '' : '<p class="faint" style="margin-top:10px">Recaps are a draft awaiting pastoral review. Scripture is the authority.</p>'}</details>`;
    paintIcons(el);
    el.querySelectorAll('[data-rx]').forEach((x) => x.onclick = () => { const [u, c, v] = x.dataset.rx.split('|'); openReader({ chapters: [{ usfm: u, name: P.BOOKNAME[u], ch: +c }], startV: +v, title: `${P.BOOKNAME[u]} ${c}` }); });
  }).catch(() => {});

  // Daily devotional for this reading
  devoFor(r.ref).then((e) => { mountDevo($('#tDevo'), e, { eyebrow: isToday ? 'Today’s devotional' : 'Devotional' }); devoE = e; planNow(); });
  todayCard($('#tSJ'));
  $('#tYearToggle')?.addEventListener('click', () => { showYear = !showYear; rerender(); });

  // Time with God is the centerpiece of Today
  (() => {
    const el = $('#tSecret'); if (!el) return;
    const r = dayRec(todayStr); const k = r ? STEPS.filter((x) => r.steps[x.key]).length : 0; const all = !!r?.obey;
    const ob = r?.obey && OBEY_KINDS.find((x) => x[0] === r.obey.kind);
    el.classList.toggle('done', !!all);
    el.innerHTML = `<div class="sp-tk">Time with God · Six practices</div>
      <h2 class="display sp-th" id="tSecH">${all ? 'You met with God today.' : k ? `Keep going. ${k} of 6.` : 'Now meet with God.'}</h2>
      ${all ? `<div class="sp-commit"><div class="sp-k">${esc(ob ? ob[1] : 'Obey')} · today</div><p>${esc(r.obey.text)}</p></div>`
        : `<p class="sp-tl">You've read his Word. Now be with him: be still, worship, pray, listen and obey. Short on time? Do what you can. Five honest minutes still count.</p>`}
      <ol class="sp-steps">${STEPS.map((x) => `<li class="${r?.steps[x.key] ? 'done' : ''}"><span class="sp-sn">${r?.steps[x.key] ? icon('check') : x.n}</span><span><b>${esc(x.title)}</b><small>${esc(x.sub)}</small></span></li>`).join('')}</ol>
      <div class="sp-q"><div class="sp-qk">${icon('flame')} Today’s question</div><p>${esc(hardQuestion(now))}</p></div>
      <div class="acts"><a class="btn cc" href="#time">${icon(all ? 'rotate-ccw' : k ? 'play' : 'wind')} ${all ? 'Go back in' : k ? 'Continue' : 'Start time with God'}</a><a class="btn ghost" href="#time-practices">${icon('library')} Practices</a></div>`;
    paintIcons(el);
  })();

  // Morning Forge deck: flip through today's identity cards right on Today; tap one to go full screen
  const drawMorning = () => {
    const el = $('#tMorning'); if (!el) return;
    const I = store.st.identity || { cards: [], days: {} }; const forged = !!I.days?.[todayStr]; const mix = todaysMix();
    el.innerHTML = `<div class="mfd-h"><div><div class="mf-k">Morning Forge</div><div class="mfd-t">${forged ? 'Forged today. Go live it.' : 'Speak the truth.'}</div></div>
      <button class="btn ${forged ? 'soft' : 'cc'} sm" type="button" data-mfd-go>${icon(forged ? 'rotate-ccw' : 'play')} ${forged ? 'Again' : 'Start'}</button></div>
      <div class="mfd-row">${mix.map((c, i) => `<button class="mfd-card" type="button" data-mfd="${i}"><span class="mfd-k">I am the type of man who</span><span class="mfd-c">${esc(c.truth)}</span>${c.ref ? `<span class="mfd-r">${esc(c.ref.replace(/^(\w{3})\.(\d+)\.(\d+).*/, (m, u, ch, v) => `${P.BOOKNAME[u]} ${ch}:${v}`))}</span>` : ''}</button>`).join('')}
        <a class="mfd-card more" href="#morning"><span class="mfd-c">All decks</span><span class="mfd-r">74 cards · 11 decks</span></a></div>`;
    paintIcons(el);
    const run = (start) => forgeSession([...mix.slice(start), ...mix.slice(0, start)], 'Today’s forge', () => drawMorning());
    el.querySelector('[data-mfd-go]').onclick = () => run(0);
    el.querySelectorAll('[data-mfd]').forEach((b) => b.onclick = () => run(+b.dataset.mfd));
  };
  drawMorning();

  // FORGE Track: the next discipleship lesson (moves by completion, never "behind")
  loadTrack().then((T) => {
    const el = $('#tTrack'); if (!el) return; const nx = nextLesson(T); const s = store.st.track || { done: {} };
    const doneToday = Object.values(s.done || {}).includes(todayStr);
    if (!nx) { el.innerHTML = ''; return; }
    const wk = T.weeks.find((w) => w.week === Number(nx.id.slice(1, nx.id.indexOf('d'))));
    el.innerHTML = `<a class="trk-today ${doneToday ? 'done' : ''}" href="#track-${nx.id}"><span class="fs-l">${doneToday ? icon('check') : 'F'}</span><span class="grow"><span class="mf-k" style="color:var(--accent)">${doneToday ? 'FORGE lesson done today · up next' : 'Today’s FORGE lesson'} · Week ${wk ? wk.week : ''}</span><span class="mf-t">${esc(nx.title)}</span><span class="faint">${esc(nx.focus.label)} · Focus, Observe, Reflect, Go deeper, Execute</span></span>${icon('chevron-right')}</a>`;
    paintIcons(el);
  }).catch(() => {});

  // The Forge: active challenges first, then a few to start
  loadForge().then((F) => {
    const el = $('#tForge'); if (!el) return;
    const mine = F.challenges.filter((x) => store.st.challenges[x.id] && !store.st.challenges[x.id].done);
    const rest = F.challenges.filter((x) => !store.st.challenges[x.id]);
    el.innerHTML = [...mine, ...rest].slice(0, 6).map((x) => cover(x, store.st.challenges[x.id])).join('');
    paintIcons(el);
  }).catch(() => { const el = $('#tForge'); if (el) el.innerHTML = '<p class="faint">Challenges load when you are online the first time.</p>'; });

  // cloud-driven sections
  const drawCloud = async () => {
    if (!cloud.ready) return;
    try {
      const word = await latestWord();
      if (word && Date.now() - Date.parse(word.created_at) < 10 * 864e5 && $('#tWord')) {
        $('#tWord').innerHTML = `<section class="panel rise" data-c="lead">${pk('megaphone', 'From the ' + esc(BRAND.leaderTitle))}<div class="h3">${esc(word.title)}</div>${word.body ? `<p class="muted" style="margin-top:8px;white-space:pre-line">${esc(word.body)}</p>` : ''}${word.audio_url ? `<audio controls preload="none" src="${esc(word.audio_url)}" style="width:100%;margin-top:12px"></audio>` : ''}${word.video_url && /^https:\/\//.test(word.video_url) ? `<a class="btn" style="margin-top:12px" href="${esc(word.video_url)}" target="_blank" rel="noopener">${icon('play-circle')} Watch</a>` : ''}<div class="faint" style="margin-top:10px">${fmt(new Date(word.created_at), { weekday: 'long', month: 'short', day: 'numeric' })}</div></section>`;
        paintIcons($('#tWord')); $('#tBellDot').hidden = false;
      }
      const crews = await myCrews(); const crew = crews[0];
      if (crew && $('#tBroBody')) {
        const [st, ps, prs] = await Promise.all([crewStatus(crew.id), posts(crew.id, 2), prayers(crew.id)]);
        const sharing = st.filter((m) => m.shares || m.is_me); const inToday = sharing.filter((m) => m.read_today).length;
        const nm = await names([...new Set([...ps.map((x) => x.user_id), ...prs.slice(0, 3).map((x) => x.user_id)])]);
        $('#tBroBody').innerHTML = `<a class="sec-row" href="#crew"><div class="grow"><div class="h3">${esc(crew.name)}</div><div class="faint">${st.length} men · ${inToday} of ${sharing.length} sharing checked in today</div></div>${icon('chevron-right')}</a>
          <div class="eyebrow c" style="margin:var(--s4) 0 4px">This week's question</div><p class="q">${esc(wk.discuss[0])}</p>
          ${ps.length ? `<div class="divider"></div>${ps.map((p) => `<div style="margin-bottom:10px"><span class="faint"><b style="color:var(--text)">${esc(nm[p.user_id] || 'Brother')}</b> · ${esc({ discussion: 'Discussion', encourage: 'Encouragement', testimony: 'Testimony', announcement: 'Announcement' }[p.kind])}</span><p style="margin-top:2px">${esc(p.body.slice(0, 160))}${p.body.length > 160 ? '…' : ''}</p></div>`).join('')}` : ''}`;
        const open = prs.filter((x) => !x.answered).slice(0, 3);
        if (open.length && $('#tCrewPrayers')) $('#tCrewPrayers').innerHTML = `<div class="divider"></div><div class="eyebrow c" style="margin-bottom:6px">Brothers' requests</div>${open.map((x) => `<p class="muted" style="margin-bottom:6px"><b style="color:var(--text)">${esc(nm[x.user_id] || 'Brother')}:</b> ${esc(x.body)}</p>`).join('')}`;
        paintIcons($('#tBro'));
      }
    } catch (e) { console.warn(e); }
  };
  drawCloud();
  if (offCloud) offCloud();
  offCloud = onCloud(drawCloud);

  $('#tBell').onclick = async () => {
    const word = cloud.ready ? await latestWord().catch(() => null) : null;
    const pend = ls.get('f52.pendingCrew');
    const items = [];
    if (word) items.push(`<a class="li" href="#today" data-close>${icon('megaphone')}<span class="grow"><span class="t">${esc(word.title)}</span><br><span class="s">From the ${esc(BRAND.leaderTitle)} · ${fmt(new Date(word.created_at), { month: 'short', day: 'numeric' })}</span></span></a>`);
    if (pend) items.push(`<a class="li" href="#crew" data-close>${icon('user-plus')}<span class="grow"><span class="t">You've been invited to a crew</span><br><span class="s">Code ${esc(pend)}</span></span></a>`);
    if (c.behind > 1) items.push(`<a class="li" href="#journey-catchup" data-close>${icon('heart-handshake')}<span class="grow"><span class="t">Catch-up center</span><br><span class="s">${c.behind} readings ready whenever you are.</span></span></a>`);
    if (now.getDay() === 6 || now.getDay() === 0) items.push(`<a class="li" href="#reflect" data-close>${icon('calendar-check')}<span class="grow"><span class="t">Weekly reflection</span><br><span class="s">Look back on what God did this week.</span></span></a>`);
    sheet(sheetHead('Updates') + (items.length ? `<div class="list">${items.join('')}</div>` : '<p class="muted">You’re all caught up.</p>') + '<p class="faint" style="margin-top:14px">Manage notifications in Profile.</p>', { label: 'Updates' });
  };
  return () => { if (offCloud) { offCloud(); offCloud = null; } };
}

export function answerSheet(id, after) {
  const s = sheet(`${sheetHead('Answered prayer', 'Give thanks and remember what God did.')}<label class="label" for="ansNote">How did God answer? (optional)</label><textarea class="textarea" id="ansNote" placeholder="Write it down so you remember"></textarea><button class="btn primary block" type="button" id="ansSave" style="margin-top:14px">Mark answered</button>`, { label: 'Answered prayer' });
  s.el.querySelector('#ansSave').onclick = () => { store.updateEntry(id, { answered: true, answeredNote: s.el.querySelector('#ansNote').value.trim(), answeredAt: new Date().toISOString() }); s.close(); toast('Praise God'); celebrate('var(--c-ach)'); after && after(); };
}
