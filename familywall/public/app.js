/* Family Wall: one app for the wall screen and every phone. */
(function () {
  'use strict';
  const { ymd, parseYmd, addDays, eventOn, choresFor, starsBalance, streak, uid } = FW;

  // ---------- Globals ----------
  const params = new URLSearchParams(location.search);
  const IS_WALL = params.has('wall');
  const CLIENT = uid();
  let S = null;                 // family state from the Pi
  let feeds = [];               // events from Google / iCloud calendars
  let weather = null;
  let view = 'home';
  let calMonth = new Date(); calMonth.setDate(1);
  let mealOffset = 0;           // weeks from today on the Meals page
  let listId = null;
  let parentUntil = Number(localStorage.getItem('fw-parent-until') || 0);
  const $main = document.getElementById('main');
  const $rail = document.getElementById('rail');

  const NAV = [
    ['home', '🏠', 'Home'],
    ['calendar', '📅', 'Calendar'],
    ['chores', '⭐', 'Chores'],
    ['meals', '🍽️', 'Meals'],
    ['lists', '🛒', 'Lists'],
  ];
  const COLORS = ['#3b82f6', '#ec4899', '#22c55e', '#a855f7', '#f97316', '#14b8a6', '#eab308', '#ef4444', '#6366f1', '#84cc16', '#0ea5e9', '#78716c'];
  const PEOPLE_EMOJI = ['🧔', '👩', '👨', '👱‍♀️', '👧', '👦', '👶', '🧒', '👵', '👴', '🦖', '🦄', '🐶', '🐱', '🦊', '🐼', '🐸', '🦁', '🐯', '🐵', '🐙', '🦋', '🚀', '⚽', '🌸', '🎸', '🦈', '🐝'];
  const CHORE_EMOJI = ['🛏️', '🪥', '🎒', '🧸', '🍽️', '🧺', '🐶', '🐱', '🌱', '📚', '✏️', '🎹', '🧹', '🗑️', '🚿', '👕', '🥣', '💊', '🧼', '🚗', '🍎', '💧', '🏃', '🎻', '🧦', '🪴', '📖', '🛁', '🙏', '❤️'];
  const MEAL_EMOJI = ['🌮', '🍝', '🍕', '🍗', '🍔', '🥞', '🍲', '🥗', '🍜', '🌯', '🍛', '🥩', '🐟', '🍣', '🥪', '🌭', '🍳', '🥘', '🫕', '🍤', '🧀', '🍚', '🥙', '🍱'];
  const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  // ---------- Helpers ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => ymd(new Date());
  const member = (id) => S.members.find((m) => m.id === id);
  const kids = () => S.members.filter((m) => m.kind === 'kid');
  function fmtTime(hhmm) {
    if (!hhmm) return '';
    let [h, m] = hhmm.split(':').map(Number);
    const ap = h >= 12 ? 'p' : 'a';
    h = h % 12 || 12;
    return h + (m ? ':' + String(m).padStart(2, '0') : '') + ap;
  }
  function hhmm(d) { return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function niceDate(ds) { const d = parseYmd(ds); return DAY_LONG[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate(); }

  // All events on a day: family events + linked calendars.
  function eventsOn(ds) {
    const out = [];
    for (const ev of S.events) {
      if (!eventOn(ev, ds)) continue;
      const m = member((ev.memberIds || [])[0]);
      out.push({ id: ev.id, title: ev.title, time: ev.allDay ? '' : ev.time, end: ev.end, allDay: !!ev.allDay || !ev.time, color: m ? m.color : '#94a3b8', who: ev.memberIds || [], notes: ev.notes });
    }
    const dayStart = parseYmd(ds), dayEnd = addDays(dayStart, 1);
    for (const f of feeds) {
      const m = member(f.memberId);
      for (const e of f.events) {
        const st = new Date(e.start), en = new Date(e.end);
        if (e.allDay) {
          const sd = ymd(st), ed = ymd(en); // end is exclusive
          if (!(ds >= sd && ds < ed) && !(sd === ds)) continue;
        } else if (!(st < dayEnd && en > dayStart)) continue;
        out.push({ ext: true, title: e.title, time: e.allDay ? '' : (st >= dayStart ? hhmm(st) : ''), end: e.allDay ? '' : hhmm(en), allDay: e.allDay, color: m ? m.color : '#94a3b8', who: f.memberId ? [f.memberId] : [], src: f.name, location: e.location });
      }
    }
    out.sort((a, b) => (a.allDay === b.allDay ? (a.time || '').localeCompare(b.time || '') : a.allDay ? -1 : 1));
    return out;
  }

  // ---------- Talking to the Pi ----------
  async function load() {
    const r = await fetch('/api/state', { cache: 'no-store' });
    S = await r.json();
    if (!listId && S.lists[0]) listId = S.lists[0].id;
    render();
  }

  async function change(...changes) {
    for (const c of changes) FW.apply(S, c);
    render();
    try {
      const r = await fetch('/api/change', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client: CLIENT, changes }) });
      if (!r.ok) throw new Error('save failed');
      const j = await r.json();
      S.version = j.version;
    } catch (e) {
      toast('😕 Couldn’t save. Check the Wi-Fi.');
      setTimeout(load, 1500);
    }
  }
  const put = (coll, item) => change({ op: 'put', coll, item });
  const del = (coll, id) => change({ op: 'del', coll, id });

  function connect() {
    const es = new EventSource('/api/stream');
    const $c = document.getElementById('conn');
    es.onmessage = (m) => {
      $c.classList.add('hidden');
      const msg = JSON.parse(m.data);
      if (!S || msg.version === S.version) return;
      if (msg.from === CLIENT) { S.version = msg.version; return; }
      if (msg.changes && msg.version === S.version + 1) {
        msg.changes.forEach((c) => FW.apply(S, c));
        S.version = msg.version;
        if (!document.getElementById('sheetwrap')) render(); else pendingRender = true;
      } else load();
    };
    es.onerror = () => $c.classList.remove('hidden');
  }
  let pendingRender = false;

  async function loadFeeds() {
    try {
      const r = await fetch('/api/feeds', { cache: 'no-store' });
      feeds = await r.json();
      render();
    } catch (e) { /* keep last */ }
  }

  // ---------- Weather (Open-Meteo, free, no key) ----------
  const WX = { 0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️', 45: '🌫️', 48: '🌫️', 51: '🌦️', 53: '🌦️', 55: '🌧️', 56: '🌧️', 57: '🌧️', 61: '🌧️', 63: '🌧️', 65: '🌧️', 66: '🌧️', 67: '🌧️', 71: '🌨️', 73: '🌨️', 75: '❄️', 77: '❄️', 80: '🌦️', 81: '🌧️', 82: '⛈️', 85: '🌨️', 86: '❄️', 95: '⛈️', 96: '⛈️', 99: '⛈️' };
  async function loadWeather() {
    const loc = S && S.settings.location;
    if (!loc) { weather = null; return; }
    try {
      const unit = S.settings.units === 'C' ? 'celsius' : 'fahrenheit';
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&temperature_unit=${unit}&timezone=auto&forecast_days=8`;
      const j = await (await fetch(u)).json();
      weather = { now: Math.round(j.current.temperature_2m), code: j.current.weather_code, night: !j.current.is_day, days: {} };
      j.daily.time.forEach((t, i) => { weather.days[t] = { hi: Math.round(j.daily.temperature_2m_max[i]), lo: Math.round(j.daily.temperature_2m_min[i]), code: j.daily.weather_code[i], rain: j.daily.precipitation_probability_max[i] }; });
      render();
    } catch (e) { /* offline */ }
  }
  const wxIcon = (code, night) => (night && code <= 1 ? '🌙' : WX[code] || '🌡️');

  // ---------- Rendering ----------
  function render() {
    if (!S) return;
    if (document.getElementById('sheetwrap')) { pendingRender = true; return; }
    pendingRender = false;
    $rail.innerHTML = '<div class="logo">🏡</div>' +
      NAV.map(([k, i, l]) => `<button class="navbtn ${view === k ? 'on' : ''}" data-a="nav" data-v="${k}"><span class="ico">${i}</span>${l}</button>`).join('') +
      `<div class="spacer"></div><button class="navbtn ${view === 'settings' ? 'on' : ''}" data-a="nav" data-v="settings"><span class="ico">⚙️</span>Settings</button>`;
    const scroll = $main.scrollTop;
    $main.innerHTML = ({ home: viewHome, calendar: viewCalendar, chores: viewChores, meals: viewMeals, lists: viewLists, settings: viewSettings })[view]();
    $main.scrollTop = scroll;
  }

  function topbar() {
    const now = new Date();
    let h = now.getHours() % 12 || 12;
    const m = String(now.getMinutes()).padStart(2, '0');
    const t = today();
    const meal = S.meals[t];
    const wd = weather && weather.days[t];
    return `<div class="topbar">
      <div class="clock" id="clock">${h}:${m}<small>${now.getHours() >= 12 ? 'PM' : 'AM'}</small></div>
      <div class="today-date"><div>${DAY_LONG[now.getDay()]}</div><div>${MONTHS[now.getMonth()]} ${now.getDate()}</div></div>
      <div class="grow"></div>
      ${weather ? `<div class="weather"><span class="big">${wxIcon(weather.code, weather.night)}</span><span class="t">${weather.now}°</span>${wd ? `<span class="hl">H ${wd.hi}°<br>L ${wd.lo}°</span>` : ''}</div>` : ''}
      <button class="dinner-chip" data-a="meal" data-v="${t}"><span class="big">${meal ? esc(meal.emoji || '🍽️') : '🍽️'}</span><span><div class="lbl">Tonight</div><div class="v">${meal ? esc(meal.dinner) : 'Plan dinner'}</div></span></button>
    </div>`;
  }

  function evHtml(e) {
    const tm = e.allDay ? '' : `<span class="tm">${fmtTime(e.time)}${e.end && e.time ? '–' + fmtTime(e.end) : ''}</span>`;
    return `<button class="ev ${e.allDay ? 'allday' : ''}" style="--c:${e.color}" data-a="${e.ext ? 'extev' : 'editev'}" data-v="${e.id || ''}" data-t="${esc(e.title)}" data-src="${esc(e.src || '')}" data-loc="${esc(e.location || '')}">${tm}${esc(e.title)}</button>`;
  }

  function viewHome() {
    const t = today();
    let days = '';
    for (let i = 0; i < 7; i++) {
      const d = addDays(new Date(), i), ds = ymd(d);
      const evs = eventsOn(ds), meal = S.meals[ds], wd = weather && weather.days[ds];
      days += `<div class="day ${i === 0 ? 'today' : ''}">
        <div class="day-h"><div><div class="dn">${i === 0 ? 'Today' : DAY_SHORT[d.getDay()]}</div>${wd ? `<div class="wx">${wxIcon(wd.code)} ${wd.hi}°</div>` : ''}</div><div class="dd">${d.getDate()}</div></div>
        <div class="day-ev" data-a="addev" data-v="${ds}">${evs.map(evHtml).join('') || '<div class="empty-day">Free day</div>'}</div>
        <button class="day-meal ${meal ? '' : 'empty'}" data-a="meal" data-v="${ds}">${meal ? `${esc(meal.emoji || '🍽️')} ${esc(meal.dinner)}` : '＋ dinner'}</button>
      </div>`;
    }
    let people = kids().filter((k) => choresFor(S, k.id, t).length);
    if (!people.length) people = S.members.filter((k) => choresFor(S, k.id, t).length);
    const cards = people.map((k) => kidCard(k, t)).join('') ||
      `<div class="card" style="text-align:center"><div style="font-size:48px">⭐</div><p style="font-weight:800;font-size:19px">No chores yet</p><button class="btn" data-a="nav" data-v="chores">Set up chores</button></div>`;
    return topbar() + `<div class="home"><div class="week">${days}</div><div class="kids">${cards}</div></div>`;
  }

  function kidCard(k, ds) {
    const list = choresFor(S, k.id, ds);
    const done = S.done[ds] || {};
    const n = list.filter((c) => done[c.id]).length;
    const pct = list.length ? Math.round((100 * n) / list.length) : 0;
    const st = streak(S, k.id, ds);
    const order = { morning: 0, afternoon: 1, evening: 2 };
    const sorted = list.slice().sort((a, b) => (order[a.when] ?? 3) - (order[b.when] ?? 3));
    let lastWhen = null, rows = '';
    for (const c of sorted) {
      if (c.when && c.when !== lastWhen && new Set(list.map((x) => x.when)).size > 1) {
        rows += `<div class="when">${{ morning: '☀️ Morning', afternoon: '🌤️ Afternoon', evening: '🌙 Evening' }[c.when] || ''}</div>`;
      }
      lastWhen = c.when;
      const isDone = !!done[c.id];
      rows += `<button class="chore ${isDone ? 'done' : ''}" data-a="tick" data-v="${c.id}" data-d="${ds}"><span class="e">${esc(c.emoji || '✅')}</span><span class="t">${esc(c.title)}</span><span class="s">${'⭐'.repeat(Math.min(c.stars || 1, 3))}</span><span class="check">${isDone ? '✓' : ''}</span></button>`;
    }
    return `<div class="kid" style="--c:${k.color}">
      <div class="kid-h"><div class="avatar">${esc(k.emoji)}</div><div class="grow"><div class="nm">${esc(k.name)}</div><div class="sub">${n} of ${list.length} done${st > 1 ? ` · 🔥 ${st} days` : ''}</div></div><div class="stars">⭐ ${starsBalance(S, k.id)}</div></div>
      <div class="bar"><div style="width:${pct}%"></div></div>
      ${rows}${n === list.length && list.length ? `<div class="alldone">🎉 All done! Great job, ${esc(k.name)}!</div>` : ''}
    </div>`;
  }

  function viewCalendar() {
    const y = calMonth.getFullYear(), mo = calMonth.getMonth();
    const first = new Date(y, mo, 1);
    const start = addDays(first, -first.getDay());
    const t = today();
    let cells = DAY_SHORT.map((d) => `<div class="wd">${d}</div>`).join('');
    const weeks = Math.ceil((first.getDay() + new Date(y, mo + 1, 0).getDate()) / 7);
    for (let i = 0; i < weeks * 7; i++) {
      const d = addDays(start, i), ds = ymd(d);
      const evs = eventsOn(ds);
      const max = 3;
      cells += `<button class="mcell ${d.getMonth() !== mo ? 'other' : ''} ${ds === t ? 'today' : ''}" data-a="day" data-v="${ds}">
        <span class="n">${d.getDate()}</span>
        ${evs.slice(0, max).map((e) => `<span class="mev" style="--c:${e.color}">${e.allDay ? '' : fmtTime(e.time) + ' '}${esc(e.title)}</span>`).join('')}
        ${evs.length > max ? `<span class="more">+${evs.length - max} more</span>` : ''}
        ${S.meals[ds] ? `<span class="more">${esc(S.meals[ds].emoji || '🍽️')} ${esc(S.meals[ds].dinner)}</span>` : ''}
      </button>`;
    }
    return `<h1 class="page">${MONTHS[mo]} ${y}<span class="grow"></span>
      <button class="iconbtn" data-a="month" data-v="-1">‹</button><button class="btn ghost small" data-a="month" data-v="0">Today</button><button class="iconbtn" data-a="month" data-v="1">›</button>
      <button class="btn" data-a="addev" data-v="${t}">＋ Event</button></h1>
      <div class="month">${cells}</div>
      ${S.members.length ? `<div class="row" style="margin-top:14px;flex-wrap:wrap">${S.members.map((m) => `<span class="chip on" style="--c:${m.color}">${esc(m.emoji)} ${esc(m.name)}</span>`).join('')}</div>` : ''}`;
  }

  function viewChores() {
    const t = today();
    const people = S.members.filter((m) => m.kind === 'kid' || S.chores.some((c) => c.memberId === m.id));
    const week = [...Array(7)].map((_, i) => ymd(addDays(new Date(), i - 6)));
    const history = (k) => week.map((ds) => {
      const list = choresFor(S, k.id, ds), done = S.done[ds] || {};
      const n = list.filter((c) => done[c.id]).length;
      const icon = !list.length ? '·' : n === list.length ? '🌟' : n ? '🟡' : '⚪';
      return `<span title="${ds}" style="display:inline-flex;flex-direction:column;align-items:center;font-size:20px;width:34px">${icon}<small class="muted" style="font-size:11px;font-weight:800">${DAY_SHORT[parseYmd(ds).getDay()][0]}</small></span>`;
    }).join('');
    return `<h1 class="page">⭐ Chores & Stars<span class="grow"></span><button class="btn" data-a="addchore">＋ Chore</button></h1>
      <div class="grid2">${people.map((k) => {
        const mine = S.chores.filter((c) => c.memberId === k.id);
        return `<div class="card" style="--c:${k.color};border-top:6px solid ${k.color}">
          <div class="kid-h"><div class="avatar">${esc(k.emoji)}</div><div class="grow"><div class="nm">${esc(k.name)}</div><div class="sub">🔥 ${streak(S, k.id, t)}-day streak</div></div><div class="stars">⭐ ${starsBalance(S, k.id)}</div></div>
          <div style="margin:4px 0 12px">${history(k)}</div>
          ${mine.map((c) => `<button class="chore" data-a="editchore" data-v="${c.id}"><span class="e">${esc(c.emoji)}</span><span class="t">${esc(c.title)}<br><small class="muted" style="font-size:13px">${daysLabel(c.days)} · ${c.stars || 1}⭐</small></span><span class="muted">✏️</span></button>`).join('') || '<p class="muted">No chores yet.</p>'}
          <button class="btn ghost small" data-a="addchore" data-v="${k.id}">＋ Add chore for ${esc(k.name)}</button>
        </div>`;
      }).join('') || '<p class="muted">Add family members in Settings first.</p>'}</div>
      <h2>🎁 Rewards</h2>
      <div class="saved">${S.rewards.map((r) => `<button class="pill" data-a="reward" data-v="${r.id}">${esc(r.emoji)} ${esc(r.title)} <span class="stars" style="font-size:15px;padding:3px 9px">⭐ ${r.cost}</span></button>`).join('')}
        <button class="pill" data-a="addreward">＋ New reward</button></div>
      ${S.redemptions.length ? `<h2>Recently cashed in</h2><div class="card">${S.redemptions.slice(-8).reverse().map((r) => { const m = member(r.memberId); return `<div class="row" style="padding:6px 0;font-weight:700">${m ? esc(m.emoji + ' ' + m.name) : '?'} → ${esc(r.title)} <span class="muted">(${r.cost}⭐, ${esc(r.date)})</span></div>`; }).join('')}</div>` : ''}`;
  }

  function daysLabel(days) {
    const d = (days || []).slice().sort();
    if (d.length === 7) return 'Every day';
    if (d.join() === '1,2,3,4,5') return 'School days';
    if (d.join() === '0,6') return 'Weekends';
    return d.map((x) => DAY_SHORT[x]).join(', ') || 'Never';
  }

  function viewMeals() {
    const base = addDays(new Date(), mealOffset * 7), t = today();
    let cards = '';
    for (let i = 0; i < 7; i++) {
      const d = addDays(base, i), ds = ymd(d), m = S.meals[ds];
      cards += `<button class="mealday ${ds === t ? 'today' : ''}" data-a="meal" data-v="${ds}">
        <div style="font-weight:800">${ds === t ? 'Tonight' : DAY_SHORT[d.getDay()]} <span class="muted">${d.getMonth() + 1}/${d.getDate()}</span></div>
        ${m ? `<div class="big">${esc(m.emoji || '🍽️')}</div><div class="nm">${esc(m.dinner)}</div>${m.note ? `<div class="muted" style="text-align:center;font-size:14px">${esc(m.note)}</div>` : ''}` : '<div class="big" style="opacity:.25">🍽️</div><div class="nm muted">Tap to plan</div>'}
      </button>`;
    }
    return `<h1 class="page">🍽️ Dinners<span class="grow"></span>
      <button class="iconbtn" data-a="mealweek" data-v="-1">‹</button><button class="btn ghost small" data-a="mealweek" data-v="0">This week</button><button class="iconbtn" data-a="mealweek" data-v="1">›</button></h1>
      <div class="meals">${cards}</div>
      <div class="row" style="margin-top:14px;flex-wrap:wrap"><button class="btn" data-a="weekgroceries">🛒 Add this week’s ingredients to Groceries</button></div>
      <h2>Our meals</h2>
      <div class="saved">${S.savedMeals.map((m) => `<button class="pill" data-a="editsaved" data-v="${m.id}">${esc(m.emoji)} ${esc(m.name)}</button>`).join('')}<button class="pill" data-a="editsaved">＋ New meal</button></div>`;
  }

  function viewLists() {
    if (!S.lists.find((l) => l.id === listId)) listId = S.lists[0] && S.lists[0].id;
    const items = S.listItems.filter((i) => i.listId === listId);
    const open = items.filter((i) => !i.done), done = items.filter((i) => i.done);
    const row = (i) => `<button class="list-item ${i.done ? 'done' : ''}" data-a="item" data-v="${i.id}"><span class="check">${i.done ? '✓' : ''}</span>${esc(i.text)}</button>`;
    return `<h1 class="page">🛒 Lists<span class="grow"></span><button class="btn ghost small" data-a="newlist">＋ New list</button></h1>
      <div class="saved" style="margin-bottom:16px">${S.lists.map((l) => `<button class="pill ${l.id === listId ? 'on' : ''}" data-a="pick" data-v="${l.id}">${esc(l.emoji || '📝')} ${esc(l.name)} <small>${S.listItems.filter((i) => i.listId === l.id && !i.done).length}</small></button>`).join('')}</div>
      ${listId ? `<div class="card" style="max-width:760px">
        <form class="addrow" data-form="additem"><input type="text" name="t" placeholder="Add an item…" autocomplete="off" enterkeyhint="done"><button class="btn">Add</button></form>
        <div style="margin-top:8px">${open.map(row).join('') || '<p class="muted">All clear! 🎉</p>'}</div>
        ${done.length ? `<div style="margin-top:14px">${done.map(row).join('')}</div><div class="row" style="margin-top:12px"><button class="btn ghost small" data-a="cleardone">Clear checked (${done.length})</button></div>` : ''}
      </div>
      <div class="row" style="margin-top:14px"><button class="btn danger small" data-a="dellist">Delete this list</button></div>` : '<p class="muted">Make a list to get started.</p>'}`;
  }

  function viewSettings() {
    if (!parentOk()) {
      return `<h1 class="page">⚙️ Settings</h1><div class="card" style="max-width:480px;text-align:center"><div style="font-size:54px">🔒</div><p style="font-weight:800;font-size:20px">Grown-ups only</p><button class="btn" data-a="unlock">Enter PIN</button></div>`;
    }
    const s = S.settings;
    return `<h1 class="page">⚙️ Settings</h1>
      <div class="grid2">
        <div class="card"><h2 style="margin-top:0">👨‍👩‍👧‍👦 Family</h2>
          ${S.members.map((m) => `<button class="chore" style="--c:${m.color}" data-a="editmember" data-v="${m.id}"><span class="avatar" style="width:44px;height:44px;font-size:24px">${esc(m.emoji)}</span><span class="t">${esc(m.name)}<br><small class="muted" style="font-size:13px">${m.kind === 'kid' ? 'Kid' : 'Grown-up'}</small></span><span style="width:18px;height:18px;border-radius:50%;background:${m.color}"></span></button>`).join('')}
          <button class="btn ghost small" data-a="editmember">＋ Add person</button>
        </div>
        <div class="card"><h2 style="margin-top:0">📍 Weather location</h2>
          <p style="font-weight:700">${s.location ? esc(s.location.name) : '<span class="muted">Not set</span>'}</p>
          <form class="addrow" data-form="geo"><input type="search" name="q" placeholder="Town or ZIP code"><button class="btn">Find</button></form>
          <div id="georesults" style="margin-top:8px"></div>
          <div class="row" style="margin-top:12px"><span class="muted" style="font-weight:800">Units</span>
            <button class="chip ${s.units !== 'C' ? 'on' : ''}" data-a="units" data-v="F">°F</button><button class="chip ${s.units === 'C' ? 'on' : ''}" data-a="units" data-v="C">°C</button></div>
        </div>
        <div class="card"><h2 style="margin-top:0">📆 Linked calendars</h2>
          <p class="muted" style="margin-top:0">Show Google, iPhone or Outlook calendars on the wall (view only).</p>
          ${S.feeds.map((f) => { const m = member(f.memberId); const r = feeds.find((x) => x.id === f.id); return `<button class="chore" data-a="editfeed" data-v="${f.id}"><span class="e">📆</span><span class="t">${esc(f.name)}<br><small class="muted" style="font-size:13px">${m ? esc(m.name) : 'Everyone'} · ${r ? (r.error ? '⚠️ ' + esc(r.error) : r.events.length + ' events') : 'loading…'}</small></span><span>✏️</span></button>`; }).join('')}
          <button class="btn ghost small" data-a="editfeed">＋ Link a calendar</button>
        </div>
        <div class="card"><h2 style="margin-top:0">🔒 Parent PIN & screen</h2>
          <form data-form="prefs">
            <label class="field"><span>Family name</span><input type="text" name="familyName" value="${esc(s.familyName)}"></label>
            <label class="field"><span>Parent PIN (4 digits, blank = none)</span><input type="password" name="pin" inputmode="numeric" maxlength="8" value="${esc(s.pin)}"></label>
            <div class="row"><label class="field" style="flex:1"><span>Screen sleeps at</span><input type="time" name="nightStart" value="${esc(s.nightStart)}"></label>
            <label class="field" style="flex:1"><span>Wakes at</span><input type="time" name="nightEnd" value="${esc(s.nightEnd)}"></label></div>
            <label class="row" style="font-weight:800;margin-bottom:14px"><input type="checkbox" name="sounds" ${s.sounds ? 'checked' : ''} style="width:24px;height:24px"> Happy sounds when chores are done</label>
            <button class="btn">Save</button>
          </form>
        </div>
        <div class="card"><h2 style="margin-top:0">📱 Phones</h2>
          <p>On any phone on your Wi-Fi, open:</p>
          <p style="font-size:24px;font-weight:900">${esc(location.host)}</p>
          <p class="muted">Then tap Share → <b>Add to Home Screen</b> (iPhone) or ⋮ → <b>Add to Home screen</b> (Android). It works like an app.</p>
          ${parentUntil > Date.now() ? '<button class="btn ghost small" data-a="lock">🔒 Lock now</button>' : ''}
        </div>
      </div>`;
  }

  // ---------- Sheets (pop-up forms) ----------
  function sheet(title, body, mount) {
    closeSheet();
    const w = document.createElement('div');
    w.id = 'sheetwrap';
    w.innerHTML = `<div id="sheet"><h3>${title}<button class="x" data-close>✕</button></h3>${body}</div>`;
    w.addEventListener('click', (e) => { if (e.target === w || e.target.closest('[data-close]')) closeSheet(); });
    document.body.appendChild(w);
    // Chip groups: single (data-one) or multi (data-many) select.
    w.querySelectorAll('[data-one],[data-many]').forEach((g) => g.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || !g.contains(b)) return;
      e.preventDefault();
      if (g.hasAttribute('data-one')) g.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      else b.classList.toggle('on');
      g.dispatchEvent(new Event('change'));
    }));
    if (mount) mount(w.querySelector('#sheet'));
    const first = w.querySelector('input[autofocus]');
    if (first && !IS_WALL) first.focus();
  }
  function closeSheet() {
    const w = document.getElementById('sheetwrap');
    if (w) w.remove();
    if (pendingRender) render();
  }
  const picked = (root, name) => { const b = root.querySelector(`[data-g="${name}"] .on`); return b ? b.dataset.v : null; };
  const pickedAll = (root, name) => [...root.querySelectorAll(`[data-g="${name}"] .on`)].map((b) => b.dataset.v);
  const chipRow = (name, items, sel, multi) => `<div class="chips" data-g="${name}" ${multi ? 'data-many' : 'data-one'}>${items.map(([v, label, color]) => `<button class="chip ${(multi ? sel.includes(v) : sel === v) ? 'on' : ''}" data-v="${esc(v)}" ${color ? `style="--c:${color}"` : ''}>${label}</button>`).join('')}</div>`;
  const emojiGrid = (name, list, sel) => `<div class="emojis" data-g="${name}" data-one>${list.map((e) => `<button class="${e === sel ? 'on' : ''}" data-v="${e}">${e}</button>`).join('')}</div>`;

  function eventSheet(ev, ds) {
    const isNew = !ev;
    ev = ev || { id: uid(), title: '', date: ds || today(), time: '', end: '', allDay: false, memberIds: [], repeat: 'none', notes: '' };
    sheet(isNew ? '📅 New event' : '📅 Edit event', `
      <label class="field"><span>What</span><input type="text" name="title" value="${esc(ev.title)}" placeholder="Soccer practice" autofocus></label>
      <div class="row"><label class="field" style="flex:1.3"><span>Day</span><input type="date" name="date" value="${ev.date}"></label>
      <label class="field" style="flex:1"><span>Start</span><input type="time" name="time" value="${ev.time || ''}"></label>
      <label class="field" style="flex:1"><span>End</span><input type="time" name="end" value="${ev.end || ''}"></label></div>
      <p class="muted" style="margin:-6px 0 12px;font-size:14px">Leave the times blank for an all-day event.</p>
      <div class="field"><span>Who</span>${chipRow('who', S.members.map((m) => [m.id, esc(m.emoji + ' ' + m.name), m.color]), ev.memberIds || [], true)}</div>
      <div class="field"><span>Repeats</span>${chipRow('repeat', [['none', 'No'], ['daily', 'Daily'], ['weekdays', 'Weekdays'], ['weekly', 'Weekly'], ['biweekly', 'Every 2 weeks'], ['monthly', 'Monthly'], ['yearly', 'Yearly']], ev.repeat || 'none')}</div>
      <label class="field"><span>Notes</span><input type="text" name="notes" value="${esc(ev.notes || '')}" placeholder="Bring shin guards"></label>
      <div class="sheet-actions">${isNew ? '' : '<button class="btn danger" data-x="del">Delete</button>'}<span class="grow"></span><button class="btn" data-x="save">Save</button></div>`, (el) => {
      el.querySelector('[data-x="save"]').onclick = () => {
        const v = (n) => el.querySelector(`[name="${n}"]`).value.trim();
        if (!v('title')) return el.querySelector('[name="title"]').focus();
        const time = v('time');
        put('events', { ...ev, title: v('title'), date: v('date') || today(), time, end: time ? v('end') : '', allDay: !time, memberIds: pickedAll(el, 'who'), repeat: picked(el, 'repeat') || 'none', notes: v('notes') });
        closeSheet();
      };
      const d = el.querySelector('[data-x="del"]');
      if (d) d.onclick = () => { if (confirm(ev.repeat !== 'none' ? 'Delete every repeat of this event?' : 'Delete this event?')) { del('events', ev.id); closeSheet(); } };
    });
  }

  function daySheet(ds) {
    const evs = eventsOn(ds);
    sheet('📅 ' + niceDate(ds), `<div style="display:flex;flex-direction:column;gap:8px">${evs.map(evHtml).join('') || '<p class="muted">Nothing planned.</p>'}</div>
      <div class="sheet-actions"><button class="btn ghost" data-a2="meal">${S.meals[ds] ? esc((S.meals[ds].emoji || '🍽️') + ' ' + S.meals[ds].dinner) : '🍽️ Plan dinner'}</button><span class="grow"></span><button class="btn" data-a2="add">＋ Event</button></div>`, (el) => {
      el.querySelector('[data-a2="add"]').onclick = () => eventSheet(null, ds);
      el.querySelector('[data-a2="meal"]').onclick = () => mealSheet(ds);
      el.addEventListener('click', onAction);
    });
  }

  function choreSheet(c, memberId) {
    const isNew = !c;
    c = c || { id: uid(), memberId: memberId || (kids()[0] || S.members[0] || {}).id, title: '', emoji: '🛏️', days: [0, 1, 2, 3, 4, 5, 6], stars: 1, when: 'morning' };
    sheet(isNew ? '⭐ New chore' : '⭐ Edit chore', `
      <div class="field"><span>For</span>${chipRow('who', S.members.map((m) => [m.id, esc(m.emoji + ' ' + m.name), m.color]), c.memberId)}</div>
      <label class="field"><span>Chore</span><input type="text" name="title" value="${esc(c.title)}" placeholder="Feed the dog" autofocus></label>
      <div class="field"><span>Picture</span>${emojiGrid('emoji', CHORE_EMOJI, c.emoji)}</div>
      <div class="field"><span>Days</span>${chipRow('days', DAY_SHORT.map((d, i) => [String(i), d]), (c.days || []).map(String), true)}
        <div class="row" style="margin-top:6px"><button class="btn ghost small" data-preset="0,1,2,3,4,5,6">Every day</button><button class="btn ghost small" data-preset="1,2,3,4,5">School days</button><button class="btn ghost small" data-preset="0,6">Weekends</button></div></div>
      <div class="field"><span>When</span>${chipRow('when', [['morning', '☀️ Morning'], ['afternoon', '🌤️ Afternoon'], ['evening', '🌙 Evening'], ['', 'Anytime']], c.when || '')}</div>
      <div class="field"><span>Stars earned</span>${chipRow('stars', [['1', '⭐'], ['2', '⭐⭐'], ['3', '⭐⭐⭐'], ['5', '5 ⭐']], String(c.stars || 1))}</div>
      <div class="sheet-actions">${isNew ? '' : '<button class="btn danger" data-x="del">Delete</button>'}<span class="grow"></span><button class="btn" data-x="save">Save</button></div>`, (el) => {
      el.querySelectorAll('[data-preset]').forEach((b) => b.onclick = () => {
        const want = b.dataset.preset.split(',');
        el.querySelectorAll('[data-g="days"] button').forEach((x) => x.classList.toggle('on', want.includes(x.dataset.v)));
      });
      el.querySelector('[data-x="save"]').onclick = () => {
        const title = el.querySelector('[name="title"]').value.trim();
        if (!title) return el.querySelector('[name="title"]').focus();
        put('chores', { ...c, title, memberId: picked(el, 'who'), emoji: picked(el, 'emoji') || '✅', days: pickedAll(el, 'days').map(Number), when: picked(el, 'when') || '', stars: Number(picked(el, 'stars') || 1) });
        closeSheet();
      };
      const d = el.querySelector('[data-x="del"]');
      if (d) d.onclick = () => { if (confirm('Delete this chore? Stars already earned stay.')) { del('chores', c.id); closeSheet(); } };
    });
  }

  function mealSheet(ds) {
    const m = S.meals[ds] || { dinner: '', emoji: '🍽️', note: '' };
    sheet('🍽️ ' + niceDate(ds), `
      <div class="field"><span>Pick a meal</span><div class="saved">${S.savedMeals.map((s) => `<button class="pill ${s.name === m.dinner ? 'on' : ''}" data-saved="${s.id}">${esc(s.emoji)} ${esc(s.name)}</button>`).join('')}</div></div>
      <label class="field"><span>Or type it</span><input type="text" name="dinner" value="${esc(m.dinner)}" placeholder="Grandma’s chili"></label>
      <div class="field"><span>Picture</span>${emojiGrid('emoji', MEAL_EMOJI, m.emoji)}</div>
      <label class="field"><span>Note</span><input type="text" name="note" value="${esc(m.note || '')}" placeholder="Thaw chicken in the morning"></label>
      <div class="sheet-actions">${S.meals[ds] ? '<button class="btn danger" data-x="del">Clear</button>' : ''}<button class="btn ghost" data-x="groc">🛒 Ingredients</button><span class="grow"></span><button class="btn" data-x="save">Save</button></div>`, (el) => {
      const name = el.querySelector('[name="dinner"]');
      el.querySelectorAll('[data-saved]').forEach((b) => b.onclick = () => {
        const s = S.savedMeals.find((x) => x.id === b.dataset.saved);
        name.value = s.name;
        el.querySelectorAll('[data-saved]').forEach((x) => x.classList.toggle('on', x === b));
        el.querySelectorAll('[data-g="emoji"] button').forEach((x) => x.classList.toggle('on', x.dataset.v === s.emoji));
      });
      const save = () => {
        if (!name.value.trim()) return false;
        change({ op: 'set', path: ['meals', ds], value: { dinner: name.value.trim(), emoji: picked(el, 'emoji') || '🍽️', note: el.querySelector('[name="note"]').value.trim() } });
        return true;
      };
      el.querySelector('[data-x="save"]').onclick = () => { if (save()) closeSheet(); else name.focus(); };
      el.querySelector('[data-x="groc"]').onclick = () => {
        const s = S.savedMeals.find((x) => x.name.toLowerCase() === name.value.trim().toLowerCase());
        if (!s || !s.ingredients.length) return toast('Add ingredients to this meal under “Our meals” first');
        save();
        const n = addToGroceries(s.ingredients);
        closeSheet();
        toast(n ? `🛒 Added ${n} item${n > 1 ? 's' : ''}` : '🛒 Already on the list');
      };
      const d = el.querySelector('[data-x="del"]');
      if (d) d.onclick = () => { change({ op: 'set', path: ['meals', ds], value: null }); closeSheet(); };
    });
  }

  function groceryList() {
    let g = S.lists.find((l) => /grocer|shop/i.test(l.name));
    if (!g) { g = { id: uid(), name: 'Groceries', emoji: '🛒' }; put('lists', g); }
    return g;
  }
  function addToGroceries(items) {
    const g = groceryList();
    const have = new Set(S.listItems.filter((i) => i.listId === g.id && !i.done).map((i) => i.text.toLowerCase()));
    const changes = [];
    for (const it of items) {
      const t = it.trim();
      if (!t || have.has(t.toLowerCase())) continue;
      have.add(t.toLowerCase());
      changes.push({ op: 'put', coll: 'listItems', item: { id: uid(), listId: g.id, text: t, done: false } });
    }
    if (changes.length) change(...changes);
    return changes.length;
  }

  function savedMealSheet(m) {
    const isNew = !m;
    m = m || { id: uid(), name: '', emoji: '🍲', ingredients: [] };
    sheet(isNew ? '🍲 New meal' : '🍲 ' + esc(m.name), `
      <label class="field"><span>Meal</span><input type="text" name="name" value="${esc(m.name)}" placeholder="Chili" autofocus></label>
      <div class="field"><span>Picture</span>${emojiGrid('emoji', MEAL_EMOJI, m.emoji)}</div>
      <label class="field"><span>Ingredients (one per line)</span><textarea name="ing" rows="6" placeholder="Ground beef&#10;Beans&#10;Tomatoes">${esc(m.ingredients.join('\n'))}</textarea></label>
      <div class="sheet-actions">${isNew ? '' : '<button class="btn danger" data-x="del">Delete</button>'}<span class="grow"></span><button class="btn" data-x="save">Save</button></div>`, (el) => {
      el.querySelector('[data-x="save"]').onclick = () => {
        const name = el.querySelector('[name="name"]').value.trim();
        if (!name) return;
        put('savedMeals', { ...m, name, emoji: picked(el, 'emoji') || '🍽️', ingredients: el.querySelector('[name="ing"]').value.split(/\n|,/).map((s) => s.trim()).filter(Boolean) });
        closeSheet();
      };
      const d = el.querySelector('[data-x="del"]');
      if (d) d.onclick = () => { del('savedMeals', m.id); closeSheet(); };
    });
  }

  function rewardSheet(r) {
    const isNew = !r;
    r = r || { id: uid(), title: '', emoji: '🎁', cost: 10 };
    const REWARD_EMOJI = ['🎁', '🍦', '🎬', '🌙', '🎮', '📱', '🍕', '🧁', '🛝', '🏊', '🎨', '🧸', '💵', '🍿', '🎳', '🚲'];
    const kidsList = S.members.filter((k) => k.kind === 'kid');
    sheet(isNew ? '🎁 New reward' : `${esc(r.emoji)} ${esc(r.title)}`, `
      ${isNew ? '' : `<div class="field"><span>Who’s cashing in? (${r.cost} ⭐)</span><div class="chips">${kidsList.map((k) => { const b = starsBalance(S, k.id); return `<button class="chip ${b >= r.cost ? '' : 'muted'}" style="--c:${k.color}" data-redeem="${k.id}" ${b >= r.cost ? '' : 'disabled'}>${esc(k.emoji + ' ' + k.name)} · ⭐ ${b}</button>`; }).join('')}</div></div><hr style="border:0;border-top:1px solid var(--line);margin:18px 0">`}
      <label class="field"><span>Reward</span><input type="text" name="title" value="${esc(r.title)}" placeholder="Pick dinner"></label>
      <div class="field"><span>Picture</span>${emojiGrid('emoji', REWARD_EMOJI, r.emoji)}</div>
      <label class="field"><span>Costs (stars)</span><input type="number" name="cost" min="1" value="${r.cost}"></label>
      <div class="sheet-actions">${isNew ? '' : '<button class="btn danger" data-x="del">Delete</button>'}<span class="grow"></span><button class="btn" data-x="save">Save</button></div>`, (el) => {
      el.querySelectorAll('[data-redeem]').forEach((b) => b.onclick = () => parent(() => {
        const k = member(b.dataset.redeem);
        put('redemptions', { id: uid(), memberId: k.id, rewardId: r.id, title: r.title, cost: r.cost, date: today() });
        closeSheet();
        celebrate(`${k.emoji} ${r.emoji} ${k.name} got ${r.title}!`, k.color, true);
      }));
      el.querySelector('[data-x="save"]').onclick = () => parent(() => {
        const title = el.querySelector('[name="title"]').value.trim();
        if (!title) return;
        put('rewards', { ...r, title, emoji: picked(el, 'emoji') || '🎁', cost: Math.max(1, Number(el.querySelector('[name="cost"]').value) || 1) });
        closeSheet();
      });
      const d = el.querySelector('[data-x="del"]');
      if (d) d.onclick = () => parent(() => { del('rewards', r.id); closeSheet(); });
    });
  }

  function memberSheet(m) {
    const isNew = !m;
    m = m || { id: uid(), name: '', emoji: '🧒', color: COLORS[S.members.length % COLORS.length], kind: 'kid' };
    sheet(isNew ? '👋 Add person' : '👋 ' + esc(m.name), `
      <label class="field"><span>Name</span><input type="text" name="name" value="${esc(m.name)}" autofocus></label>
      <div class="field"><span>Kid or grown-up</span>${chipRow('kind', [['kid', '🧒 Kid (gets chores & stars)'], ['adult', '🧑 Grown-up']], m.kind)}</div>
      <div class="field"><span>Picture</span>${emojiGrid('emoji', PEOPLE_EMOJI, m.emoji)}</div>
      <div class="field"><span>Color</span><div class="colors" data-g="color" data-one>${COLORS.map((c) => `<button class="${c === m.color ? 'on' : ''}" data-v="${c}" style="background:${c}"></button>`).join('')}</div></div>
      <div class="sheet-actions">${isNew ? '' : '<button class="btn danger" data-x="del">Remove</button>'}<span class="grow"></span><button class="btn" data-x="save">Save</button></div>`, (el) => {
      el.querySelector('[data-x="save"]').onclick = () => {
        const name = el.querySelector('[name="name"]').value.trim();
        if (!name) return;
        put('members', { ...m, name, kind: picked(el, 'kind') || 'kid', emoji: picked(el, 'emoji') || '🙂', color: picked(el, 'color') || m.color });
        closeSheet();
      };
      const d = el.querySelector('[data-x="del"]');
      if (d) d.onclick = () => {
        if (!confirm(`Remove ${m.name} and their chores?`)) return;
        change({ op: 'del', coll: 'members', id: m.id }, ...S.chores.filter((c) => c.memberId === m.id).map((c) => ({ op: 'del', coll: 'chores', id: c.id })));
        closeSheet();
      };
    });
  }

  function feedSheet(f) {
    const isNew = !f;
    f = f || { id: uid(), name: '', url: '', memberId: '' };
    sheet('📆 Linked calendar', `
      <label class="field"><span>Name</span><input type="text" name="name" value="${esc(f.name)}" placeholder="Mom’s Google calendar"></label>
      <label class="field"><span>Secret calendar address (iCal / .ics link)</span><input type="url" name="url" value="${esc(f.url)}" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"></label>
      <details style="margin:-4px 0 14px"><summary style="font-weight:800;cursor:pointer">Where do I find this?</summary>
        <p><b>Google:</b> on a computer, open calendar.google.com → ⚙️ Settings → click the calendar on the left → scroll to <b>Integrate calendar</b> → copy <b>Secret address in iCal format</b>.</p>
        <p><b>iPhone / iCloud:</b> Calendar app → Calendars → ⓘ next to the calendar → turn on <b>Public Calendar</b> → Share Link.</p>
        <p><b>Outlook:</b> Settings → Calendar → Shared calendars → Publish a calendar → copy the <b>ICS</b> link.</p></details>
      <div class="field"><span>Color it as</span>${chipRow('who', [['', 'Everyone']].concat(S.members.map((m) => [m.id, esc(m.emoji + ' ' + m.name), m.color])), f.memberId || '')}</div>
      <div class="sheet-actions">${isNew ? '' : '<button class="btn danger" data-x="del">Remove</button>'}<span class="grow"></span><button class="btn" data-x="save">Save</button></div>`, (el) => {
      el.querySelector('[data-x="save"]').onclick = () => {
        const url = el.querySelector('[name="url"]').value.trim();
        if (!/^(https?|webcal):\/\//i.test(url)) return toast('Paste the full link starting with https://');
        put('feeds', { ...f, name: el.querySelector('[name="name"]').value.trim() || 'Calendar', url, memberId: picked(el, 'who') || '' });
        closeSheet();
        setTimeout(loadFeeds, 400);
      };
      const d = el.querySelector('[data-x="del"]');
      if (d) d.onclick = () => { del('feeds', f.id); closeSheet(); setTimeout(loadFeeds, 400); };
    });
  }

  // ---------- Parent PIN ----------
  function parentOk() { return !S.settings.pin || parentUntil > Date.now(); }
  function parent(fn) {
    if (parentOk()) return fn();
    let typed = '';
    sheet('🔒 Grown-up PIN', `<div class="pindots" id="dots"></div>
      <div class="pinpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map((k) => `<button ${k === '' ? 'style="visibility:hidden"' : ''} data-k="${k}">${k}</button>`).join('')}</div>
      ${IS_WALL ? '' : '<label class="row" style="justify-content:center;margin-top:16px;font-weight:800"><input type="checkbox" id="remember" style="width:22px;height:22px"> Remember on this phone</label>'}`, (el) => {
      const dots = el.querySelector('#dots');
      el.querySelector('.pinpad').onclick = (e) => {
        const k = e.target.closest('button'); if (!k) return;
        typed = k.dataset.k === '⌫' ? typed.slice(0, -1) : typed + k.dataset.k;
        dots.textContent = '●'.repeat(typed.length);
        if (typed === S.settings.pin) {
          const remember = el.querySelector('#remember') && el.querySelector('#remember').checked;
          parentUntil = Date.now() + (remember ? 90 * 864e5 : 5 * 60e3);
          if (remember) localStorage.setItem('fw-parent-until', String(parentUntil));
          closeSheet();
          fn();
        } else if (typed.length >= S.settings.pin.length) {
          dots.textContent = '✕ try again'; typed = '';
          setTimeout(() => { dots.textContent = ''; }, 900);
        }
      };
    });
  }

  // ---------- Actions ----------
  function onAction(e) {
    const t = e.target.closest('[data-a]');
    if (!t) return;
    const a = t.dataset.a, v = t.dataset.v;
    e.stopPropagation();
    switch (a) {
      case 'nav': view = v; closeSheet(); render(); $main.scrollTop = 0; break;
      case 'tick': tick(v, t.dataset.d, t); break;
      case 'addev': eventSheet(null, v); break;
      case 'editev': eventSheet(S.events.find((x) => x.id === v)); break;
      case 'extev': sheet('📆 ' + esc(t.dataset.t), `<p style="font-size:18px">${t.innerHTML}</p>${t.dataset.loc ? `<p>📍 ${esc(t.dataset.loc)}</p>` : ''}<p class="muted">From “${esc(t.dataset.src)}”. Change it in that calendar’s app.</p>`); break;
      case 'day': daySheet(v); break;
      case 'month': if (v === '0') { calMonth = new Date(); calMonth.setDate(1); } else calMonth.setMonth(calMonth.getMonth() + Number(v)); render(); break;
      case 'meal': mealSheet(v); break;
      case 'mealweek': mealOffset = v === '0' ? 0 : mealOffset + Number(v); render(); break;
      case 'weekgroceries': {
        const base = addDays(new Date(), mealOffset * 7), all = [];
        for (let i = 0; i < 7; i++) {
          const m = S.meals[ymd(addDays(base, i))];
          const s = m && S.savedMeals.find((x) => x.name.toLowerCase() === m.dinner.toLowerCase());
          if (s) all.push(...s.ingredients);
        }
        const n = addToGroceries(all);
        toast(n ? `🛒 Added ${n} item${n > 1 ? 's' : ''} to Groceries` : 'Nothing new to add');
        break;
      }
      case 'editsaved': savedMealSheet(S.savedMeals.find((x) => x.id === v)); break;
      case 'addchore': parent(() => choreSheet(null, v)); break;
      case 'editchore': parent(() => choreSheet(S.chores.find((x) => x.id === v))); break;
      case 'reward': rewardSheet(S.rewards.find((x) => x.id === v)); break;
      case 'addreward': parent(() => rewardSheet()); break;
      case 'pick': listId = v; render(); break;
      case 'item': { const it = S.listItems.find((x) => x.id === v); put('listItems', { ...it, done: !it.done }); break; }
      case 'cleardone': change(...S.listItems.filter((i) => i.listId === listId && i.done).map((i) => ({ op: 'del', coll: 'listItems', id: i.id }))); break;
      case 'newlist': {
        const name = prompt('Name of the new list?');
        if (name && name.trim()) { const l = { id: uid(), name: name.trim(), emoji: '📝' }; listId = l.id; put('lists', l); }
        break;
      }
      case 'dellist': {
        const l = S.lists.find((x) => x.id === listId);
        if (l && confirm(`Delete the “${l.name}” list?`)) change({ op: 'del', coll: 'lists', id: l.id }, ...S.listItems.filter((i) => i.listId === l.id).map((i) => ({ op: 'del', coll: 'listItems', id: i.id })));
        break;
      }
      case 'unlock': parent(render); break;
      case 'lock': parentUntil = 0; localStorage.removeItem('fw-parent-until'); render(); break;
      case 'editmember': memberSheet(S.members.find((x) => x.id === v)); break;
      case 'editfeed': feedSheet(S.feeds.find((x) => x.id === v)); break;
      case 'units': change({ op: 'set', path: ['settings', 'units'], value: v }); setTimeout(loadWeather, 300); break;
      case 'geopick': {
        change({ op: 'set', path: ['settings', 'location'], value: JSON.parse(t.dataset.loc) });
        setTimeout(loadWeather, 300);
        break;
      }
    }
  }

  async function onSubmit(e) {
    const f = e.target.closest('form[data-form]');
    if (!f) return;
    e.preventDefault();
    const kind = f.dataset.form;
    if (kind === 'additem') {
      const inp = f.querySelector('input');
      const text = inp.value.trim();
      if (!text) return;
      put('listItems', { id: uid(), listId, text, done: false });
      setTimeout(() => { const i = $main.querySelector('form[data-form="additem"] input'); if (i) i.focus(); }, 30);
    } else if (kind === 'prefs') {
      const fd = new FormData(f);
      const pin = String(fd.get('pin') || '').replace(/\D/g, '');
      change(
        { op: 'set', path: ['settings', 'familyName'], value: String(fd.get('familyName') || '').trim() || 'Our Family' },
        { op: 'set', path: ['settings', 'pin'], value: pin },
        { op: 'set', path: ['settings', 'nightStart'], value: fd.get('nightStart') || '' },
        { op: 'set', path: ['settings', 'nightEnd'], value: fd.get('nightEnd') || '' },
        { op: 'set', path: ['settings', 'sounds'], value: !!fd.get('sounds') },
      );
      if (pin) parentUntil = Math.max(parentUntil, Date.now() + 5 * 60e3);
      toast('✅ Saved');
    } else if (kind === 'geo') {
      const q = f.querySelector('input').value.trim();
      const box = document.getElementById('georesults');
      if (!q) return;
      box.textContent = 'Searching…';
      try {
        const isZip = /^\d{5}$/.test(q);
        const u = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en${isZip ? '&countryCode=US' : ''}`;
        const j = await (await fetch(u)).json();
        box.innerHTML = (j.results || []).map((r) => {
          const loc = { name: [r.name, r.admin1, r.country_code].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude };
          return `<button class="chore" data-a="geopick" data-loc="${esc(JSON.stringify(loc))}"><span class="e">📍</span><span class="t">${esc(loc.name)}</span></button>`;
        }).join('') || 'No places found.';
      } catch (err) { box.textContent = 'Couldn’t search. Is the internet on?'; }
    }
  }

  function tick(choreId, ds, el) {
    const c = S.chores.find((x) => x.id === choreId);
    if (!c) return;
    const wasDone = S.done[ds] && S.done[ds][choreId];
    change({ op: 'set', path: ['done', ds, choreId], value: wasDone ? null : { s: c.stars || 1, m: c.memberId, t: Date.now() } });
    if (wasDone) return;
    const k = member(c.memberId);
    const list = choresFor(S, c.memberId, ds);
    const allDone = list.every((x) => S.done[ds] && S.done[ds][x.id]);
    const r = el.getBoundingClientRect();
    if (allDone) celebrate(`🎉 ${k ? esc(k.name) : ''} is all done!`, k && k.color, true);
    else { burst(r.right - 30, r.top + r.height / 2, k && k.color, 40); chime(false); }
  }

  // ---------- Celebration ----------
  const cv = document.getElementById('confetti'), cx = cv.getContext('2d');
  let parts = [], animating = false;
  function sizeCanvas() { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; }
  addEventListener('resize', sizeCanvas); sizeCanvas();
  function burst(x, y, color, n) {
    const palette = [color || '#f97316', '#f59e0b', '#22c55e', '#3b82f6', '#ec4899', '#a855f7'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 9;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6, r: 4 + Math.random() * 6, c: palette[i % palette.length], rot: Math.random() * 6, vr: Math.random() * .4 - .2, life: 90 + Math.random() * 40, star: Math.random() < .25 });
    }
    if (!animating) { animating = true; requestAnimationFrame(step); }
  }
  function step() {
    const d = devicePixelRatio;
    cx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter((p) => p.life-- > 0 && p.y < innerHeight + 40);
    for (const p of parts) {
      p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      cx.save(); cx.translate(p.x * d, p.y * d); cx.rotate(p.rot); cx.globalAlpha = Math.min(1, p.life / 30);
      if (p.star) { cx.font = `${p.r * 3.4 * d}px sans-serif`; cx.fillText('⭐', 0, 0); }
      else { cx.fillStyle = p.c; cx.fillRect(-p.r * d, -p.r * d * .5, p.r * 2 * d, p.r * d); }
      cx.restore();
    }
    if (parts.length) requestAnimationFrame(step); else { animating = false; cx.clearRect(0, 0, cv.width, cv.height); }
  }
  function celebrate(msg, color, big) {
    for (let i = 0; i < 5; i++) setTimeout(() => burst(innerWidth * (0.15 + Math.random() * 0.7), innerHeight * (0.2 + Math.random() * 0.3), color, 70), i * 180);
    toast(msg, 2600);
    chime(big);
  }
  let toastTimer;
  function toast(msg, ms = 1800) {
    const el = document.getElementById('toast');
    el.innerHTML = msg;
    el.style.fontSize = msg.length > 40 ? '26px' : '';
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  }
  let audio;
  function chime(big) {
    if (!S.settings.sounds) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const notes = big ? [523, 659, 784, 1047, 1319] : [784, 1175];
      notes.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        const t0 = audio.currentTime + i * (big ? .11 : .08);
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.18, t0 + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + .45);
        o.connect(g).connect(audio.destination); o.start(t0); o.stop(t0 + .5);
      });
    } catch (e) { /* no sound */ }
  }

  // ---------- Wall behaviour: clock, idle return, night mode ----------
  let lastTouch = Date.now(), wokeUntil = 0;
  ['pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, () => { lastTouch = Date.now(); }, true));

  function isNight() {
    const { nightStart: a, nightEnd: b } = S.settings;
    if (!a || !b || a === b) return false;
    const now = hhmm(new Date());
    return a < b ? now >= a && now < b : now >= a || now < b;
  }
  function nightTick() {
    let n = document.getElementById('night');
    const want = IS_WALL && isNight() && Date.now() > wokeUntil;
    if (want && !n) {
      closeSheet();
      n = document.createElement('div');
      n.id = 'night';
      n.onclick = () => { wokeUntil = Date.now() + 3 * 60e3; lastTouch = Date.now(); n.remove(); };
      document.body.appendChild(n);
    }
    if (!want && n) n.remove();
    if (n && want) {
      const d = new Date();
      const tm = (d.getHours() % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0');
      const t = addDays(d, d.getHours() < 12 ? 0 : 1), first = eventsOn(ymd(t)).find((e) => !e.allDay);
      n.innerHTML = `<div class="clock">${tm}</div><div class="sub">${first ? (d.getHours() < 12 ? 'Today' : 'Tomorrow') + ': ' + fmtTime(first.time) + ' ' + esc(first.title) : 'Sleep well 🌙'}</div>`;
    }
  }

  let lastDay = today();
  setInterval(() => {
    if (!S) return;
    // New day: refresh everything (new chores, new week).
    if (today() !== lastDay) { lastDay = today(); render(); }
    // Wall goes back to Home after 3 minutes without a touch.
    if (IS_WALL && view !== 'home' && Date.now() - lastTouch > 3 * 60e3) { view = 'home'; closeSheet(); render(); }
    if (IS_WALL && parentUntil && parentUntil < Date.now() && view === 'settings') render();
    const c = document.getElementById('clock');
    if (c) { const d = new Date(); c.innerHTML = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}<small>${d.getHours() >= 12 ? 'PM' : 'AM'}</small>`; }
    nightTick();
  }, 5000);

  document.addEventListener('click', (e) => { if (!e.target.closest('#sheetwrap')) onAction(e); });
  document.addEventListener('submit', onSubmit);
  if (IS_WALL) document.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- Start ----------
  (async function start() {
    try { await load(); } catch (e) { $main.innerHTML = '<p style="padding:40px;font-size:22px">Can’t reach the Family Wall. Are you on home Wi-Fi?</p>'; setTimeout(start, 4000); return; }
    connect();
    loadWeather(); setInterval(loadWeather, 20 * 60e3);
    loadFeeds(); setInterval(loadFeeds, 10 * 60e3);
    nightTick();
  })();
})();
