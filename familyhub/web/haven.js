'use strict';
// The Today screen (Haven). Everything on it is live; app.js keeps an older Today that takes over if this one ever fails to draw.
{
  const line = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const I = {
    ask: line('m10 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM19 2v6m-3-3h6'), plus: line('M5 12h14M12 5v14'), go: line('m9 6 6 6-6 6'), tick: line('m5 12 4 4 10-10'),
    note: line('M20 12v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h6M10 11l9-9 3 3-9 9-4 1Z'), food: line('M3 3v5q0 4 4 4t4-4V3M7 3v18M20 21V3q-6 4-5 12h5'),
    book: line('M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'), box: line('M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3Z'), star: line('m12 3 2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 16.800 6.600 19.700l1.100-6.100L3.200 9.400l6.100-.8Z'),
    home: '<svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16 18 4l15 12M7 14v12m22-12v12M3 25q6-4 15 0t15 0M3 31q6-4 15 0t15 0"/></svg>',
  };
  // Weather in color: sun or moon, cloud, then whatever is falling out of it.
  const CLOUD = 'M13 40a9 9 0 0 1-.6-18A13 13 0 0 1 37 19.500 10.300 10.300 0 0 1 37.500 40Z';
  const wxArt = (c, h = new Date().getHours()) => {
    const dark = h < 6 || h > 20, orb = (x, y, r) => dark ? `<path fill="#e8edf8" d="M${x - r * .2} ${y - r}a${r} ${r} 0 1 0 ${r * 1.2} ${r * 1.3}A${r * .9} ${r * .9} 0 0 1 ${x - r * .2} ${y - r}Z"/>` : `<circle fill="#ffc34d" cx="${x}" cy="${y}" r="${r}"/>`;
    const drops = (color, d, w = 3) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const snow = (c >= 71 && c <= 77) || c === 85 || c === 86, body = c < 2 ? orb(26, 26, 15) : `${c === 2 ? orb(35, 15, 11) : ''}<path fill="${c > 2 ? '#dfe6ee' : '#fff'}" d="${CLOUD}"/>`;
    return `<svg viewBox="0 0 52 52" aria-hidden="true">${body}${snow ? drops('#fff', 'M16 45v.1M25 49v.1M34 45v.1', 4.500) : c >= 95 ? drops('#ffc34d', 'm27 36-5 7h7l-4 7') : c >= 51 ? drops('#6cc0ff', 'm17 44-2 5m11-5-2 5m11-5-2 5') : ''}</svg>`;
  };
  window.wxArt = wxArt;
  icon.faith = line('M12 2v20M5 9h14').replace('<svg', '<svg class="i"');
  const tabTo = t => `data-act="tab" data-tab="${t}"`;

  const kid = (p, t) => {
    const all = dueFor(p.id, t).length, done = all - dueToday(p.id), hw = homework(p.id).filter(i => !i.done && i.due && i.due <= plus(t, 1)).length, pic = photo(p.photo);
    return `<button class="hv-person" data-act="kid" data-id="${esc(p.id)}" style="--pc:${esc(p.color)};--done:${all ? done / all * 100 : 0}%"><span class="hv-ring"><span class="hv-face">${pic ? `<img src="${esc(pic)}" alt="">` : esc(p.name[0])}</span></span>
<span class="hv-who"><strong>${esc(p.name)}</strong><small>${all ? done === all ? I.tick + 'All done' : `${done} of ${all} done` : hw ? '' : 'Free day'}</small>${hw ? `<small>${hw} homework</small>` : ''}</span></button>`;
  };
  const event = (e, t, next) => {
    const who = (e.who || []).map(id => D('people')[id]?.name).filter(Boolean).join(', '), info = [who, e.place || e.calendar || (e.kind && KINDS[e.kind] !== e.title && KINDS[e.kind])].filter(Boolean).join(' · ');
    return `<button class="hv-event ${isOver(e) ? 'past' : ''}" ${e.id ? `data-act="event" data-id="${esc(e.id)}" data-on="${esc(e.on)}"` : `data-act="day" data-date="${t}"`} style="--pc:${evColor(e)}"><time>${e.start ? clockTime(e.start) : 'All day'}</time><span><strong>${esc(e.title)}</strong>${info ? `<small>${esc(info)}</small>` : ''}</span>${e === next ? `<em class="soon" data-at="${e.start}">${until(e.start)}</em>` : ''}</button>`;
  };
  // One line a day. A game or a birthday beats the school that happens every day.
  const ahead = d => {
    const all = between(d, d), daily = e => ['daily', 'weekdays'].includes(e.repeat), e = all.find(x => !daily(x)) || all[0];
    return `<button class="hv-day" data-act="day" data-date="${d}"><span>${DOW[day(d).getDay()]}</span><b>${day(d).getDate()}</b><i style="background:${e ? evColor(e) : '#475160'}"></i><strong class="${e ? '' : 'none'}">${esc(e ? e.title : 'Nothing planned')}</strong><small>${all.length > 1 ? `<em>+${all.length - 1}</em>` : ''}${e ? e.start ? clockTime(e.start) : 'All day' : ''}</small></button>`;
  };
  // The one thing coming up, big and in its own color. Once today is over it's tomorrow's first thing.
  const heroOf = (t, next) => {
    if (next) return { e: next, d: t };
    const d = plus(t, 1), e = between(d, d).filter(x => x.start).sort((a, b) => a.start < b.start ? -1 : 1)[0];
    return e && { e, d };
  };
  const bigNext = ({ e, d }, t) => {
    const who = (e.who || []).map(id => D('people')[id]?.name).filter(Boolean).join(', '), info = [who, e.place].filter(Boolean).join(' · ');
    return `<button class="hv-next" ${e.id ? `data-act="event" data-id="${esc(e.id)}" data-on="${esc(e.on)}"` : `data-act="day" data-date="${d}"`} style="--pc:${evColor(e)}"><span>${d === t ? `Next up<em class="soon" data-at="${e.start}">${until(e.start)}</em>` : 'First thing tomorrow'}</span><b>${esc(e.title)}</b><small><time>${clockTime(e.start)}</time>${esc(info)}</small></button>`;
  };
  const hours = () => wx?.hours?.length ? `<span class="hv-hours">${[2, 4, 6, 8, 10].filter(i => wx.hours[i]).map(i => { const h = wx.hours[i]; return `<span><i>${clockTime(h.at)}</i>${wxArt(h.code, +h.at.slice(0, 2))}<b>${h.temp}°</b></span>`; }).join('')}</span>` : '';
  // Dad dates: one-on-one time with each daughter, and whose turn it is. The one who has waited longest goes next.
  const IDEAS = ['Breakfast out, just the two of you', 'Ice cream and a walk', 'Let her pick the movie', 'Hot chocolate and a bookstore', 'Go fishing', 'Build something in the garage', 'Bike ride to the park', 'Bake her favorite dessert together', 'Mini golf', 'Teach her to change a tire', 'Sunrise donuts', 'Dress up for a dinner out', 'Shoot hoops in the driveway', 'A drive with her playlist', 'Stargaze in the backyard'];
  const lastDate = id => (cfg().dates || {})[id] || '';
  const turns = () => people().filter(isKid).sort((a, b) => lastDate(a.id) < lastDate(b.id) ? -1 : lastDate(a.id) > lastDate(b.id) ? 1 : 0);
  const since = d => { if (!d) return 'Not yet'; const n = Math.round((day(today()) - day(d)) / 864e5); return n < 1 ? 'Today' : n === 1 ? 'Yesterday' : `${n} days ago`; };
  const dadPill = () => { const k = turns(); if (k.length < 2 || cfg().nodates) return ''; const p = k[0]; return `<button class="hv-dad" data-act="daddate" style="--pc:${esc(p.color)}"><i></i><span>Dad date</span><b>${esc(p.name)}'s turn</b><small>${lastDate(p.id) ? since(lastDate(p.id)) : ''}</small></button>`; };
  window.dadPill = dadPill;
  act.daddate = () => open('Dad dates', `<p class="soft">One-on-one time with each of your girls. Whoever has waited longest is next.</p>${turns().map((p, i) => `<div class="item dd"><span class="t">${face(p)}<span><b>${esc(p.name)}</b>${i ? '' : '<em>Next</em>'}<small>${since(lastDate(p.id))}</small></span></span><button class="btn ${i ? '' : 'go'}" data-act="wentdate" data-id="${esc(p.id)}">We went</button></div>`).join('')}<p class="dd-idea"><small>Idea</small>${IDEAS[Math.floor(day(today()) / 864e5) % IDEAS.length]}</p>`, false, act.daddate);
  act.wentdate = async d => { const was = lastDate(d.id) || null; await patch('settings', 'main', { dates: { [d.id]: today() } }); toast(`Date with ${D('people')[d.id].name} saved.`, [{ op: 'merge', col: 'settings', id: 'main', data: { dates: { [d.id]: was } } }]); };
  // The weather card takes the color of the sky right now.
  const skyOf = c => { const h = new Date().getHours(), night = h < 6 || h > 20, kind = (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 51 ? 'rain' : c >= 3 ? 'cloud' : 'clear'; return (night ? 'night ' : 'day ') + kind; };
  const BIG = ['Christmas Day', 'Easter Sunday', 'Thanksgiving', "Valentine's Day"];

  // Lake Michigan at sunset, a new one every four hours, unless Settings asks for the family's own photos.
  const SUNSETS = 5, sunset = () => `img/sunset${(Math.floor(day(today()) / 864e5) + Math.floor(new Date().getHours() / 4)) % SUNSETS + 1}.jpg`;
  const picture = () => (cfg().pic === 'ours' && hero()) || (!['matte', 'lake', 'blue'].includes(look()) ? sunset() : '');

  const haven = () => {
    const t = today(), ph = picture(), next = upNext(), ev = between(t, t), left = ev.filter(e => !isOver(e)), open = left.length > 4 && next ? [next, ...left.filter(e => e !== next)] : left, kids = people().filter(isKid), v = S.verse;
    const m = mealOf(t, 'dinner'), r = m ? recipe(m.recipe) : idea(t), pic = foodPic(r && { id: m?.recipe, ...r }), pray = praying();
    const todo = list('items').filter(i => i.list === 'todo' && !i.done).sort((a, b) => a.at - b.at);
    const counts = between(plus(t, 1), plus(t, 120)).filter(e => e.countdown || BIG.includes(e.title)).filter((e, i, a) => a.findIndex(x => x.title === e.title) === i).slice(0, 3);
    const fam = (cfg().family || '').trim(), title = !fam ? 'Family Hub' : /\s/.test(fam) ? fam : `The ${fam} Family`;
    nextShown = nextKey();
    const matte = look() === 'matte', top = matte && heroOf(t, next), rows = top && next ? open.filter(e => e !== next) : open;
    return `<section class="hv sheet" aria-label="Today"><div class="hv-back">${ph ? `<img src="${esc(ph)}" alt="">` : ''}</div>
<header class="hv-top"><div>${I.home}<span>${esc(title)}</span></div><aside>${dadPill()}${window.homePill?.() || ''}<button data-act="askopen">${I.ask}Ask</button><button data-act="newnote" aria-label="Leave a note">${I.note}</button><button class="hv-add" data-act="newevent" data-date="${t}" aria-label="Add event">${I.plus}</button></aside></header>
<div class="hv-land"><div><div class="clock"></div><div class="date"></div></div><div class="hv-mid">${alarm()}${notes().slice(0, 1).map(noteCard).join('')}${dadPill()}</div>
<button class="hv-weather" data-sky="${wx ? skyOf(wx.code) : ''}" ${tabTo('weather')}><span>${esc(cfg().town || 'Set your town')}${I.go}</span>${wx ? `<b>${wxArt(wx.code)}${wx.now}°</b><small><em>${esc(wx.say)}</em><i>H:${wx.days[0].high}°</i><i>L:${wx.days[0].low}°</i></small>${matte ? hours() : ''}` : cfg().town ? '<small>Getting the weather</small>' : ''}</button></div>
${kids.length ? `<div class="hv-people">${kids.map(p => kid(p, t)).join('')}</div>` : ''}
<div class="hv-grid"><section class="hv-card hv-schedule"><button class="hv-title" data-act="day" data-date="${t}">Today${I.go}</button><div class="hv-scroll">${top ? bigNext(top, t) : ''}${rows.length || (top && next) ? rows.map(e => event(e, t, next)).join('') : `<button class="hv-task" data-act="newevent" data-date="${t}">${I.plus}${ev.length ? "That's everything for today" : 'Nothing planned. Add something'}</button>`}
${todo.slice(0, 3).map(i => `<button class="hv-task" data-act="check" data-id="${esc(i.id)}">${I.box}<span>${esc(i.text)}</span></button>`).join('')}${counts.map(e => { const n = Math.round((day(e.date) - day(t)) / 864e5); return `<button class="hv-task" data-act="day" data-date="${e.date}">${I.star}<span>${esc(e.title)}</span><small>${n === 1 ? 'tomorrow' : `in ${n} days`}</small></button>`; }).join('')}
${ev.filter(isOver).map(e => event(e, t)).join('')}<button class="more" data-act="day" data-date="${t}" hidden></button></div></section>
<section class="hv-card hv-week"><button class="hv-title" ${tabTo('calendar')}>Week ahead${I.go}</button><div class="hv-scroll">${Array.from({ length: 6 }, (_, i) => ahead(plus(t, i + 1))).join('')}</div></section>
<div class="hv-side"><button class="hv-card hv-dinner" data-act="meal" data-slot="dinner" data-date="${t}" ${m ? '' : `data-idea="${esc(r?.id)}"`}>${pic ? `<img src="${esc(pic)}" alt="">` : ''}<span class="hv-label">${I.food}${m ? 'Tonight’s dinner' : 'Dinner idea'}</span><strong>${esc(m ? m.title : r?.title || 'Pick dinner')}${I.go}</strong></button>
<button class="hv-card hv-faith" ${tabTo('faith')}><span class="hv-label">${I.book}Daily Scripture</span><q class="${v.text.length > 90 ? 'long' : ''}">${esc(v.text)}</q><small>${esc(v.ref)}</small>${pray.length ? `<small class="hv-pray">Praying for ${esc(pray.slice(0, 3).map(i => i.text).join(', '))}</small>` : ''}</button></div></div></section>`;
  };
  const before = views.today;
  views.today = () => { try { return haven(); } catch (e) { console.error('Today fell back to the older layout', e); return before(); } };
  if (S && tab === 'today') draw();
}
