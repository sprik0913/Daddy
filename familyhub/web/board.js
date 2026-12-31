'use strict';
// The Board: the whole family's day on one wall. A lane for each person, the weather over the same hours, and a line for right now.
{
  const line = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const I = { ask: line('m10 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM19 2v6m-3-3h6'), plus: line('M5 12h14M12 5v14'), note: line('M20 12v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h6M10 11l9-9 3 3-9 9-4 1Z'), box: line('M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3Z'), tick: line('m5 12 4 4 10-10') };
  const mins = t => +t.slice(0, 2) * 60 + +t.slice(3), daily = e => ['daily', 'weekdays'].includes(e.repeat);
  const span = e => { const a = mins(e.start), b = e.end && e.end > e.start ? mins(e.end) : a + 60; return [a, b]; };
  const names = e => (e.who || []).map(id => D('people')[id]?.name).filter(Boolean).join(', ');
  const LANE = 1180; // about how wide a lane is, to know whether a name fits in its block
  const wide = s => s.length * 9.4 + 22;
  let ahead = 0, on = '';

  // Things that overlap go on a second row. A short block writes its name beside itself, so the name needs room too.
  const lane = (evs, a, b) => {
    const rows = [], px = LANE / (b - a), out = [];
    for (const e of evs.sort((x, y) => (x.start || '') < (y.start || '') ? -1 : 1)) {
      const [s0, f] = e.start ? span(e) : [a, b], s = Math.max(a, s0), w = (f - s) * px, need = wide(e.title), inside = need <= w, left = !inside && (b - f) * px < need;
      const from = left ? s - need / px : s, to = inside || left ? f : f + need / px;
      let r = rows.findIndex(x => x <= from); if (r < 0) r = rows.push(0) - 1; rows[r] = to;
      out.push({ e, s, f, r, mode: inside ? 'in' : left ? 'left' : 'right' });
    }
    return { out, n: Math.max(1, rows.length) };
  };
  const block = ({ e, s, f, r, mode }, a, b, n, d, now) => {
    const at = v => (v - a) / (b - a) * 100, past = d === today() && f <= now;
    return `<button class="bd-ev ${mode} ${past ? 'past' : ''} ${e.start ? '' : 'all'} ${daily(e) ? 'usual' : ''}" ${e.id ? `data-act="event" data-id="${esc(e.id)}" data-on="${esc(e.on)}"` : `data-act="day" data-date="${d}"`} style="left:${at(s)}%;width:${at(f) - at(s)}%;top:${r / n * 100}%;height:${100 / n}%" aria-label="${esc(e.title)}${e.start ? ', ' + clockTime(e.start) : ''}"><i></i><span>${esc(e.title)}</span></button>`;
  };
  const person = (p, t) => {
    const all = ahead ? 0 : dueFor(p.id, t).length, done = all - dueToday(p.id), pic = photo(p.photo);
    return `<button class="bd-who ${all && done === all ? 'done' : ''}" data-act="kid" data-id="${esc(p.id)}"><span class="bd-face">${pic ? `<img src="${esc(pic)}" alt="">` : esc(p.name[0])}</span><strong>${esc(p.name)}</strong>${all ? `<small>${done === all ? I.tick : `<b>${done}</b>/${all}`}</small><u style="--n:${all}"><i style="width:${done / all * 100}%"></i></u>` : ''}</button>`;
  };
  const dayTab = (d, i) => {
    const all = between(d, d), one = all.filter(x => !daily(x)).sort((x, y) => (x.repeat !== 'none') - (y.repeat !== 'none')), e = (!i && upNext()) || one[0] || all[0], w = wx?.days?.find(x => x.date === d), more = all.filter(x => !daily(x)).length - 1;
    return `<button class="bd-day" data-act="board" data-n="${i}" aria-pressed="${i === ahead}"><span><b>${i ? DOW[day(d).getDay()] : 'Today'}</b>${day(d).getDate()}${w ? `<em>${wxArt(w.code, 12)}${w.high}°</em>` : ''}</span><strong>${e ? `<i style="background:${evColor(e)}"></i><span>${esc(e.title)}</span>` : '<q>Open</q>'}${more > 0 ? `<small>+${more}</small>` : ''}</strong></button>`;
  };
  act.board = d => { ahead = +d.n; draw(); clearTimeout(act.board.t); if (ahead) act.board.t = setTimeout(() => { ahead = 0; if (tab === 'today') draw(); }, 90000); }; // the wall goes back to today by itself

  const board = () => {
    const t = today(); if (on !== t) { on = t; ahead = 0; }
    const d = plus(t, ahead), clock = new Date(), now = clock.getHours() * 60 + clock.getMinutes(), evs = between(d, d), ppl = people(), late = !ahead && now > 13 * 60;
    const timed = evs.filter(e => e.start).map(span), a = late ? Math.min(17, Math.floor(now / 60) - 2) * 60 : Math.min(7 * 60, !ahead && now >= 240 ? Math.floor(now / 60) * 60 : 420, ...timed.map(x => Math.floor(x[0] / 60) * 60)), b = Math.max(22 * 60, ahead ? 0 : Math.ceil((now + 1) / 60) * 60, ...timed.map(x => Math.ceil(x[1] / 60) * 60)), at = v => (v - a) / (b - a) * 100;
    const next = upNext(), tom = between(plus(t, 1), plus(t, 1)).filter(x => x.start).sort((x, y) => x.start < y.start ? -1 : 1)[0], hero = next || tom;
    const shared = evs.filter(e => !e.who?.some(id => D('people')[id])), hours = []; for (let h = a / 60; h < b / 60; h++) hours.push(h);
    const lanes = [...(shared.length ? [{ p: { name: 'Everyone', color: '#f5f5f7' }, evs: shared }] : []), ...ppl.map(p => ({ p, evs: evs.filter(e => e.who?.includes(p.id)) }))].map(l => ({ ...l, evs: l.evs.filter(e => !e.start || span(e)[1] > a) }));
    const m = mealOf(t, 'dinner'), r = m ? recipe(m.recipe) : idea(t), pic = foodPic(r && { id: m?.recipe, ...r }), v = S.verse;
    const todo = [...homework().filter(i => !i.done && i.due && i.due <= plus(t, 1)).map(i => ({ ...i, c: D('people')[i.who]?.color, tag: D('people')[i.who]?.name })), ...list('items').filter(i => i.list === 'todo' && !i.done).sort((x, y) => x.at - y.at)];
    const temp = h => { const i = wx?.hours?.findIndex(x => +x.at.slice(0, 2) === h); return !ahead && h * 60 + 59 >= now && i >= 0 ? wx.hours[i] : null; };
    nextShown = nextKey();
    const extra = alarm() + notes().slice(0, 1).map(noteCard).join('');
    return `<section class="bd" aria-label="Today">
<header class="bd-top"><div class="bd-clock"><div class="clock"></div><div class="date"></div></div>
${hero ? `<button class="bd-next" ${hero.id ? `data-act="event" data-id="${esc(hero.id)}" data-on="${esc(hero.on)}"` : `data-act="day" data-date="${next ? t : plus(t, 1)}"`} style="--pc:${names(hero) ? evColor(hero) : '#f5f5f7'}"><small>${next ? `<em class="soon" data-at="${hero.start}">${until(hero.start)}</em>` : 'First thing tomorrow'}</small><strong>${esc(hero.title)}</strong><span><time>${clockTime(hero.start)}</time>${esc([names(hero), hero.place].filter(Boolean).join(', '))}</span></button>` : '<div class="bd-next none"><strong>Nothing coming up</strong></div>'}
<aside><div class="bd-acts">${window.dadPill?.() || ''}<button data-act="askopen">${I.ask}Ask</button><button data-act="newnote" aria-label="Leave a note">${I.note}</button><button class="bd-add" data-act="newevent" data-date="${d}" aria-label="Add event">${I.plus}</button></div>
<button class="bd-wx" data-act="tab" data-tab="weather">${wx ? `${wxArt(wx.code)}<b>${wx.now}°</b><span>${esc(wx.say)}<small>${wx.days[0].high}° high, ${wx.days[0].low}° low</small></span>` : `<span>${cfg().town ? 'Getting the weather' : 'Set your town'}</span>`}</button></aside></header>
${extra ? `<div class="bd-extra">${extra}</div>` : ''}
<nav class="bd-days" aria-label="Pick a day">${Array.from({ length: 7 }, (_, i) => dayTab(plus(t, i), i)).join('')}</nav>
<div class="bd-board" style="--hrs:${hours.length}"><div class="bd-axis"><span></span><div>${hours.map((h, i) => { const w = hours.length < 11 || i % 2 === 0 ? temp(h) : null; return `<span><b>${clockTime(pad(h) + ':00').replace(':00', '')}</b>${w ? `<em>${wxArt(w.code, h)}${w.temp}°</em>` : ''}</span>`; }).join('')}</div></div>
<div class="bd-lanes">${lanes.map(({ p, evs }) => { const { out, n } = lane(evs, a, b); return `<div class="bd-lane n${n}" style="--pc:${esc(p.color)};flex-grow:${n > 1 ? n * .8 : 1}">${p.id ? person(p, t) : `<span class="bd-who all"><strong>${p.name}</strong></span>`}<div class="bd-track">${out.map(x => block(x, a, b, n, d, now)).join('')}</div></div>`; }).join('') || '<button class="bd-none" data-act="tab" data-tab="settings">Add your family in Settings and everyone gets a row here.</button>'}
${lanes.length && !ahead && now >= a && now <= b ? `<div class="bd-over"><i style="width:${at(now)}%"></i><u style="left:${at(now)}%"></u></div>` : ''}</div></div>
<footer class="bd-foot"><button class="bd-food" data-act="meal" data-slot="dinner" data-date="${t}" ${m ? '' : `data-idea="${esc(r?.id)}"`}>${pic ? `<img src="${esc(pic)}" alt="">` : ''}<small>${m ? 'Dinner tonight' : 'Dinner idea'}</small><strong>${esc(m ? m.title : r?.title || 'Pick dinner')}</strong></button>
<div class="bd-todo"><button data-act="tab" data-tab="lists"><small>To do</small></button>${todo.slice(0, 3).map(i => `<button class="bd-task" data-act="check" data-id="${esc(i.id)}" ${i.c ? `style="--pc:${i.c}"` : ''}>${I.box}<span>${esc(i.text)}</span>${i.tag ? `<em>${esc(i.tag)}</em>` : ''}</button>`).join('') || '<p>All caught up.</p>'}${todo.length > 3 ? `<em class="bd-more">${todo.length - 3} more</em>` : ''}</div>
<button class="bd-verse" data-act="tab" data-tab="faith"><q class="${v.text.length > 90 ? 'long' : ''}">${esc(v.text)}</q><small>${esc(v.ref)}</small></button></footer></section>`;
  };
  const before = views.today;
  views.today = () => { if (!onWall() || look() !== 'matte') return before(); try { return board(); } catch (e) { console.error('Today fell back to the older layout', e); return before(); } };
  document.documentElement.classList.add('board');
  // The line for right now moves by itself.
  setInterval(() => { if (tab === 'today' && $('.bd') && !document.hidden && !dlg.open) draw(); }, 6e4);
  if (S && tab === 'today') draw();
}
