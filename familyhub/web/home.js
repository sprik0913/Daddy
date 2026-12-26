'use strict';
// The Home page: lights, plugs, speakers and TVs the hub finds on the house Wi-Fi.
{
  const pic = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const P = {
    light: pic('M9 18h6M10 21h4M8.500 15A6.500 6.500 0 1 1 15.500 15V18H8.500Z'), plug: pic('M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0ZM12 17v4'),
    speaker: pic('M7 3h10v18H7ZM12 7v.1M12 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6'), tv: pic('M3 5h18v12H3ZM8 21h8'),
    play: pic('M8 5v14l11-7Z'), pause: pic('M8 5v14M16 5v14'), next: pic('M5 5v14l9-7ZM18 5v14'), back: pic('M19 5v14l-9-7ZM6 5v14'),
  };
  TABS.splice(5, 0, ['home', 'Home']);
  icon.home = pic('M12 3v8M7 6.500a8 8 0 1 0 10 0').replace('<svg', '<svg class="i"');
  let home = null, busy = false, failed = false;
  const shown = k => (home?.devices || []).filter(d => !d.hidden && (!k || d.kind === k));
  const redraw = () => { if (tab === 'home' && !document.activeElement?.matches?.('.hm input[type=range]:active')) draw(); };
  const load = async () => { try { const was = JSON.stringify(home); home = await get('/api/home'); failed = false; if (JSON.stringify(home) !== was) tab === 'today' ? draw() : redraw(); } catch { if (!failed) { failed = true; redraw(); } } };
  const send = async (id, what, value) => {
    const d = home?.devices.find(x => x.id === id);
    if (d && (what === 'on' || what === 'off')) { d.on = what === 'on'; redraw(); } // move right away, then show what really happened
    try { home = await post('/api/home', { id, what, value }); } catch (e) { toast(e.message || "That didn't work."); await load(); }
    redraw();
  };
  const slider = (d, label) => `<input type="range" min="${d.kind === 'light' ? 1 : 0}" max="100" value="${d.level ?? 50}" style="--v:${d.level ?? 50}" data-level="${esc(d.id)}" aria-label="${esc(d.name)} ${label}">`;
  const tile = d => `<div class="hm-tile ${d.on && !d.gone ? 'on' : ''} ${d.gone ? 'gone' : ''}"><button data-act="hmtoggle" data-id="${esc(d.id)}" aria-pressed="${!!d.on}"><span class="hm-i">${P[d.kind]}</span><span><strong>${esc(d.name)}</strong><small>${d.gone ? 'Not answering' : d.on ? d.dims ? `On, ${d.level}%` : 'On' : 'Off'}</small></span></button>${d.dims && d.on && !d.gone ? slider(d, 'brightness') : ''}</div>`;
  const speaker = d => `<div class="hm-play"><div class="top"><div><strong>${esc(d.name)}</strong><small>${d.gone ? 'Not answering' : esc(d.now || (d.on ? 'Playing' : 'Quiet'))}</small></div>${d.gone ? '' : `<button class="btn icon" data-act="hmdo" data-id="${esc(d.id)}" data-what="back" aria-label="Previous song">${P.back}</button><button class="btn icon big ${d.on ? 'go' : ''}" data-act="hmtoggle" data-id="${esc(d.id)}" aria-label="${d.on ? 'Pause' : 'Play'}">${d.on ? P.pause : P.play}</button><button class="btn icon" data-act="hmdo" data-id="${esc(d.id)}" data-what="next" aria-label="Next song">${P.next}</button>`}</div>${d.gone ? '' : slider(d, 'volume')}</div>`;
  const tv = d => `<div class="hm-play"><div class="top"><div><strong>${esc(d.name)}</strong><small>${d.gone ? 'Not answering' : d.on ? esc(d.now || 'On') : 'Off'}</small></div>${d.gone ? '' : `<button class="btn" data-act="hmremote" data-id="${esc(d.id)}">Remote</button><button class="btn ${d.on ? '' : 'go'}" data-act="hmtoggle" data-id="${esc(d.id)}">${d.on ? 'Turn off' : 'Turn on'}</button>`}</div></div>`;

  views.home = () => {
    const lights = shown('light'), plugs = shown('plug'), sp = shown('speaker'), tvs = shown('tv'), on = lights.filter(d => d.on && !d.gone).length, any = shown().length;
    const card = (t, body, c = '') => body ? `<section class="card ${c}"><h2>${t}</h2>${body}</section>` : '';
    const link = home?.link ? `<section class="card solo"><h2>Connect your Hue lights</h2><p>Press the round button on top of the Hue box, then tap Connect.</p><button class="btn go" data-act="hmlink">Connect</button></section>` : '';
    const left = card('Lights', lights.length && `<div class="hm-lights">${lights.map(tile).join('')}</div>`) + card('Plugs and switches', plugs.length && `<div class="hm-lights">${plugs.map(tile).join('')}</div>`);
    const right = card('Speakers', sp.map(speaker).join('')) + card('TVs', tvs.map(tv).join(''));
    const none = !home ? `<section class="card solo"><p>${failed ? "I can't reach the hub right now." : 'Checking on the house...'}</p></section>` : any || home.link ? '' : `<section class="card solo"><h2>Let's find your stuff</h2><p>Tap the button and I'll look around your Wi-Fi for Philips Hue lights, Kasa plugs and switches, Sonos speakers and Roku TVs.</p><button class="btn go" data-act="hmscan" ${busy ? 'disabled' : ''}>${busy ? 'Looking...' : 'Find my stuff'}</button></section>`;
    return `<div class="hm"><div class="hm-top"><h1>Home</h1>${lights.length ? `<button class="btn ${on ? 'go' : ''}" data-act="hmlights" data-on="${on ? '' : 1}">${P.light}${on ? 'All lights off' : 'All lights on'}</button>` : ''}${any || home?.link ? `<button class="btn" data-act="hmscan" ${busy ? 'disabled' : ''}>${busy ? 'Looking...' : 'Find more'}</button><button class="btn" data-act="hmedit">Hide things</button>` : ''}</div>
<div class="hm-grid">${none}${link}${left && right ? `<div class="hm-col">${left}</div><div class="hm-col">${right}</div>` : left || right ? `<div class="hm-col solo">${left}${right}</div>` : ''}</div></div>`;
  };
  // The small button at the top of Today.
  window.homePill = () => { const n = shown('light').filter(d => d.on && !d.gone).length, p = shown('speaker').find(d => d.on && !d.gone && d.now); return shown().length ? `<button data-act="tab" data-tab="home">${P.light}${n ? `${n} light${n > 1 ? 's' : ''} on` : 'Lights off'}${p ? `, ${esc(p.name)} playing` : ''}</button>` : ''; };

  const remote = (d, apps) => open(esc(d.name), `<div class="hm-pad">${[['Back', 'Back'], ['Up', '▲'], ['Home', 'Home'], ['Left', '◀'], ['Select', 'OK'], ['Right', '▶'], ['VolumeDown', 'Vol −'], ['Down', '▼'], ['VolumeUp', 'Vol +'], ['VolumeMute', 'Mute'], ['Play', 'Play']].map(([k, n]) => `<button class="btn" data-act="hmkey" data-id="${esc(d.id)}" data-k="${k}" aria-label="${k}">${n}</button>`).join('')}</div><div class="hm-apps">${apps.map(a => `<button class="btn" data-act="hmapp" data-id="${esc(d.id)}" data-app="${esc(a.id)}">${esc(a.name)}</button>`).join('')}</div>`, true);
  const quiet = (id, what, value) => post('/api/home', { id, what, value }).catch(e => toast(e.message));
  const edit = () => open('Hide things', `<p class="soft">Hidden things stay off this page, and "All lights off" leaves them alone.</p>${(home?.devices || []).map(d => `<div class="item"><span class="t">${esc(d.name)}</span><button class="btn" data-act="hmhide" data-id="${esc(d.id)}" data-what="${d.hidden ? 'show' : 'hide'}">${d.hidden ? 'Show' : 'Hide'}</button></div>`).join('')}`);
  Object.assign(act, {
    hmtoggle: d => { const x = home.devices.find(y => y.id === d.id); return x.gone ? toast(`${x.name} isn't answering. Is it plugged in?`) : send(d.id, x.on ? 'off' : 'on'); },
    hmdo: d => send(d.id, d.what), hmlights: d => send('', 'lights', !!d.on),
    hmscan: async () => { busy = true; redraw(); try { const n = home?.devices.length || 0; home = await post('/api/home', { what: 'scan' }); const more = home.devices.length - n; toast(more > 0 ? `Found ${more} thing${more > 1 ? 's' : ''}.` : home.link ? 'Found your Hue box.' : n ? 'Nothing new.' : "I didn't find anything. Is it on the same Wi-Fi as the Pi?"); } catch (e) { toast(e.message); } busy = false; redraw(); },
    hmlink: async () => { try { home = await post('/api/home', { what: 'link' }); toast('Your Hue lights are connected.'); } catch (e) { toast(e.message); } redraw(); },
    hmedit: edit, hmhide: async d => { await send(d.id, d.what); edit(); },
    hmremote: async d => { const x = home.devices.find(y => y.id === d.id); remote(x, []); try { const r = await post('/api/home', { id: d.id, what: 'apps' }); if (dlg.open && $('.hm-pad', dlg)) remote(x, r.apps); } catch { } },
    hmkey: d => quiet(d.id, 'key', d.k), hmapp: d => quiet(d.id, 'app', d.app),
  });
  document.addEventListener('input', e => { if (e.target.dataset?.level) e.target.style.setProperty('--v', e.target.value); });
  document.addEventListener('change', e => { if (e.target.dataset?.level) { const v = +e.target.value; e.target.blur(); send(e.target.dataset.level, 'level', v); } });
  window.homeChanged = load;
  load(); setInterval(() => { if (!document.hidden && (tab === 'home' || (tab === 'today' && shown().length && Date.now() % 6e4 < 1e4))) load(); }, 1e4);
}
