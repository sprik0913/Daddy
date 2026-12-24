'use strict';
// Pictures: the animal heads, the mountains, the pines and the icons.
const COLORS = ['#c9364f', '#8c6fd0', '#3d8fc9', '#d97a2b', '#2b9c8b', '#b9452f', '#8f9b36', '#8394a1'];
const ANIMALS = ['wolf', 'bear', 'fox', 'lion', 'eagle', 'stag', 'horse', 'owl'];

// Each head is drawn as its left half: [path, color, opacity]. The right half is a mirror image in shadow.
const DARK = '#0e1113', BONE = '#f1ece1';
const HEADS = {
  wolf: [['M50 20 38 25 23 2 15 34 20 50 6 62 22 66 32 80 43 94 50 97Z'], ['M24 12 20 33 32 27Z', DARK, .55], ['M20 50 6 62 22 66 32 80 41 66Z', BONE, .5], ['M50 20 38 25 25 40 44 52 50 62Z', DARK, .28], ['M50 54 43 62 39 78 44 92 50 95Z', BONE, .92], ['M24 45 42 55 36 59 27 53Z', '#ffd27a'], ['M34 51 39 54 36 58 33 55Z', DARK], ['M50 74 41 74 44 83 50 87Z', DARK]],
  bear: [['M50 18 35 19 31 10 18 9 11 21 17 34 11 54 18 74 33 90 50 95Z'], ['M20 16 28 16 30 23 21 29Z', DARK, .5], ['M50 18 35 19 23 40 42 48 50 46Z', DARK, .26], ['M11 54 18 74 33 90 34 70 24 54Z', DARK, .18], ['M50 52 40 57 32 70 37 86 50 91Z', BONE, .8], ['M27 45 40 51 36 55 29 51Z', DARK], ['M50 58 39 58 42 68 50 73Z', DARK], ['M50 73 48.500 73 48.500 80 38 83 39 85 50 82Z', DARK]],
  fox: [['M50 32 37 28 15 2 11 38 3 56 22 70 40 88 50 95Z'], ['M17 13 17 35 30 29Z', DARK, .65], ['M3 56 22 70 40 88 50 95 50 80 40 64 22 53Z', BONE, .92], ['M50 32 37 28 27 40 43 54 50 60Z', DARK, .16], ['M22 45 41 55 35 59 26 54Z', DARK], ['M50 83 42 81 45 90 50 94Z', DARK]],
  lion: [['M50 2 36 8 24 2 19 17 5 24 9 40 0 54 10 66 8 81 24 85 32 97 50 99Z'], ['M50 2 36 8 24 2 19 17 5 24 9 40 0 54 10 66 8 81 24 85 32 97 50 99V84L34 74 27 58 27 40 36 26 50 22Z', DARK, .32], ['M50 24 41 34 43 60 50 62Z', BONE, .28], ['M50 60 39 62 32 74 40 87 50 90Z', BONE, .8], ['M28 41 43 51 37 55 30 51Z', DARK], ['M50 60 38 59 43 69 50 74Z', DARK], ['M50 74 48.500 74 48.500 80 38 83 39 85.500 50 82.500Z', DARK]],
  eagle: [['M50 96 34 90 36 78 22 84 25 70 11 70 18 56 50 50Z'], ['M50 6 36 10 21 24 13 44 22 42 16 59 27 56 25 73 36 68 38 82 50 80Z', BONE], ['M13 44 22 42 16 59 27 56 25 73 36 68 32 52 20 34Z', DARK, .14], ['M50 34 18 31 23 48 39 55 43 48 50 47Z', DARK, .82], ['M25 39 41 47 37 51 28 47Z', '#ffc24a'], ['M33 43.500 37 45.500 35 49 32 47.500Z', DARK], ['M50 45 41 50 42 66 50 88Z', '#e59a2e'], ['M50 62 42 62 44 72 50 88Z', DARK, .28]],
  stag: [['M50 34 39 36 35 48 40 68 43 90 50 96Z'], ['M39 41 14 36 21 48 36 51Z'], ['M35 42 20 39 24 46 34 48Z', DARK, .45], ['M42 36 31 25 14 22 3 4 9 4 19 17 29 19 27 2 32 2 35 21 46 33Z', BONE, .92], ['M14 22 1 24 2 20 13 18Z', BONE, .92], ['M50 34 44 40 45 66 50 70Z', DARK, .24], ['M50 74 42 76 43 90 50 96Z', BONE, .85], ['M36 50 43 56 41 60 37 57Z', DARK], ['M50 82 43 82 45 90 50 93Z', DARK]],
  horse: [['M50 16 38 20 36 2 26 26 28 38 28 54 35 74 32 86 39 97 50 99Z'], ['M35 9 30 26 36 24Z', DARK, .5], ['M50 4 41 14 38 30 44 44 50 50Z', DARK, .72], ['M50 40 45 50 46 72 50 78Z', BONE, .95], ['M35 74 32 86 39 97 50 99V80Z', DARK, .38], ['M28 40 39 45 36 50 29 47Z', DARK], ['M37 83 44 86 41 92 37 89Z', DARK]],
  owl: [['M50 22 32 18 9 3 14 30 9 56 20 80 38 95 50 98Z'], ['M50 42 32 28 17 38 18 58 36 70 50 60Z', BONE, .8], ['M33 40 42 45 42 55 33 60 24 55 24 45Z', '#ffc24a'], ['M34 45 39 48 38 54 33 55 29 51 29 47Z', DARK], ['M50 46 9 10 16 36 44 45Z', DARK, .62], ['M50 52 43 60 50 78Z', '#e59a2e'], ['M22 72 36 78 50 74 50 80 36 85 24 79ZM32 88 42 89 50 86 50 91 42 95Z', DARK, .28]]
};
function animal(kind, c) {
  const h = HEADS[kind] || HEADS.wolf, half = h.map(([d, f, o]) => `<path d="${d}" fill="${f || c}"${o ? ` opacity="${o}"` : ''}/>`).join('');
  const bodies = h.filter(x => x[1] === undefined || x[1] === BONE && !x[2]).map(x => x[0]).join('');
  return `<svg class="animal" viewBox="0 0 100 100" aria-hidden="true">${half}<g transform="matrix(-1 0 0 1 100 0)">${half}<path d="${bodies}" fill="${DARK}" opacity=".24"/></g></svg>`;
}

const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const rand = i => Math.abs(Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1;

function pine(x, y, s, c, lit) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-1.500-4h3V2h-3Z" fill="#1a1512"/><path d="M0-46-6-33-3-34-10-21-5-22-13-9-7-10-15 0-2-3 0-2 2-3 15 0 7-10 13-9 5-22 10-21 3-34 6-33Z" fill="${c}"/>${lit ? `<path d="M0-46-6-33-3-34-10-21-5-22-13-9-7-10-15 0-2-3Z" fill="#fff" opacity="${lit}"/>` : ''}</g>`;
}

// The jagged line from a summit down to its base, the same every time for a given seed.
function edge(x, y, tx, ty, seed, n = 7) {
  return Array.from({ length: n }, (_, i) => { const t = (i + 1) / n, w = i === n - 1 ? 0 : 1, len = Math.hypot(tx - x, ty - y); return [x + (tx - x) * t + w * (rand(seed + i) - .5) * len * .09, y + (ty - y) * t + w * (rand(seed + i + 50) - .5) * len * .07]; });
}
function peak(x, y, left, right, seed, rock, shade, snow) {
  const base = 330, pts = a => a.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' ');
  const L = edge(x, y, x - left, base, seed), R = edge(x, y, x + right, base, seed + 9), M = edge(x, y, x + right * .12, base, seed + 21, 9);
  const at = (a, t) => { const k = t * a.length - 1, i = Math.max(0, Math.floor(k)), p = i ? a[i - 1] : [x, y]; return [p[0] + (a[i][0] - p[0]) * .8, p[1] + (a[i][1] - p[1]) * .8]; };
  const line = (a, b, n, s) => Array.from({ length: n }, (_, i) => { const t = (i + 1) / (n + 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + (i % 2 ? -9 : 13) * (.6 + rand(s + i))]; });
  const l = at(L, .42), m = at(M, .36), r = at(R, .4);
  return `<path d="M${x} ${y} ${pts(L)} ${pts(M.slice().reverse())}Z" fill="${rock}"/><path d="M${x} ${y} ${pts(R)} ${pts(M.slice().reverse())}Z" fill="${shade}"/>
${[.45, .62, .8].map((t, i) => { const a = at(M, t); return `<path d="M${pts([a])}l${-left * .1 - i * 5} ${34 + i * 8} ${left * .05} ${-6} ${-left * .04} ${44} ${left * .13} ${-40}Z" fill="${shade}" opacity=".7"/>`; }).join('')}
<path d="M${x} ${y} ${pts([...L.filter(p => p[1] < l[1]), l, ...line(l, m, 5, seed), m, ...M.filter(p => p[1] < m[1]).reverse()])}Z" fill="${snow}"/><path d="M${x} ${y} ${pts([...R.filter(p => p[1] < r[1]), r, ...line(r, m, 4, seed + 3), m, ...M.filter(p => p[1] < m[1]).reverse()])}Z" fill="${mix(snow, shade, .52)}"/>`;
}

// Rough-hewn timber, wedged into the rocks on the summit.
const cross = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-3.200 4-2.800-47 2.600-47.500 3.400 4Z" fill="#2a1b12"/><path d="M-3.200 4-2.800-47-.8-47.200-1 4Z" fill="#7a5233"/><path d="M-16-36.500-15.700-31 16.200-31.400 15.800-37Z" fill="#2f1f15"/><path d="M-16-36.500 15.800-37 15.900-35-15.900-34.500Z" fill="#8a5d3a"/><path d="M-2.900-37.200 2.700-30.600M2.700-37.400-2.900-30.600" stroke="#b99a70" stroke-width=".9"/><path d="M-9 7-6 1-2 3 1-1 5 2 9 7Z" fill="#454c4e"/><path d="M1-1 5 2 9 7H2Z" fill="#23292b"/></g>`;

function skyNow(h) {
  if (h < 5.5 || h >= 20.5) return ['#070b10', '#24384a', 'night'];
  if (h < 8) return ['#2f4658', '#e9a878', 'dawn'];
  if (h < 16.5) return ['#3f6f8c', '#b3c5c9', 'day'];
  return ['#232a38', '#e0683a', 'dusk'];
}

function scene(h, pines, code) {
  const [top, low, mood] = skyNow(h), id = mood + (scene.n = (scene.n || 0) + 1), night = mood === 'night', ground = '#15181a';
  const snow = code >= 71 && code <= 77 || code === 85 || code === 86, rain = code >= 51 && code <= 67 || code >= 80 && code <= 82 || code >= 95;
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const far = mix(low, '#33434d', .45), rock = mix('#5b6669', low, night ? .55 : .2), shade = mix('#272f34', low, night ? .2 : .1), white = night ? '#8ea3b5' : mix('#f4f5f2', low, mood === 'day' ? .04 : .3);
  const hill = mix('#1f2f2b', low, night ? .04 : .12), wood = '#18231f';
  const ridge = [[60, 236], [250, 222], [420, 238], [600, 230], [760, 244], [930, 226], [1130, 236]];
  const hillAt = x => 262 - 12 * Math.sin(x / 130) - 7 * Math.sin(x / 47);
  return `<svg class="scene" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sk${id}" x2="0" y2="1"><stop offset=".25" stop-color="${top}"/><stop offset=".8" stop-color="${low}"/></linearGradient><linearGradient id="fog${id}" x2="0" y2="1"><stop stop-color="${low}" stop-opacity="0"/><stop offset="1" stop-color="${low}" stop-opacity=".5"/></linearGradient><radialGradient id="halo${id}"><stop stop-color="#fff2d0" stop-opacity="${night ? .3 : .75}"/><stop offset="1" stop-color="#fff2d0" stop-opacity="0"/></radialGradient></defs>
<path d="M0-400H1200V320H0Z" fill="url(#sk${id})"/>
${night ? many(110, i => `<circle cx="${rand(i) * 1200}" cy="${-300 + rand(i + 90) * 500}" r="${.5 + rand(i + 40)}" fill="#fff" opacity="${.3 + rand(i + 7) * .7}"/>`) + '' : ''}
<circle cx="655" cy="124" r="95" fill="url(#halo${id})"/><circle cx="655" cy="124" r="${night ? 23 : 21}" fill="${night ? '#d9d9d0' : mood === 'day' ? '#fff3d2' : '#ffd38f'}"/>
<g transform="translate(0 10)"><path d="M0 226 70 196 120 208 210 168 268 194 330 178 420 212 520 186 610 208 760 172 840 200 905 176 1000 202 1090 164 1150 188 1200 176V320H0Z" fill="${far}"/></g>
${peak(300, 180, 190, 200, 4, mix(rock, far, .45), mix(shade, far, .45), mix(white, far, .3))}${peak(1010, 172, 220, 230, 33, mix(rock, far, .35), mix(shade, far, .35), mix(white, far, .22))}
${peak(470, 178, 170, 190, 61, mix(rock, far, .15), mix(shade, far, .15), white)}${peak(655, 157, 250, 260, 17, rock, shade, white)}${peak(850, 184, 150, 190, 48, rock, shade, white)}
${cross(655, 159)}
<path d="M0 190H1200V320H0Z" fill="url(#fog${id})"/>
<path d="M0 242 ${ridge.map(p => p.join(' ')).join(' ')} 1200 228V320H0Z" fill="${hill}"/>
${many(92, i => { const x = i * 13.2 + rand(i) * 9; return pine(x.toFixed(1), (250 + rand(i + 5) * 8).toFixed(1), (.42 + rand(i + 9) * .34).toFixed(2), mix(hill, '#0d1614', .35)); })}
<path d="M0 320V${hillAt(0)}${many(41, i => `L${i * 30} ${hillAt(i * 30).toFixed(1)}`)}V320Z" fill="${wood}"/>
<g class="cabin" transform="translate(790 266)"><path d="M31-30c-7-9 7-13 1-22s8-12 3-22" fill="none" stroke="#dfe3e2" stroke-width="3.500" stroke-linecap="round" opacity=".35"/><path d="M27-30h8v16h-8Z" fill="#3a3532"/><path d="M-26 8V-10L-4-26 18-10V8Z" fill="#6b4a33"/><path d="M18 8V-10L-4-26H34L52-10V8Z" fill="#432e21"/><path d="M-26-5H18M-26 0H18M-26 5H18" stroke="#3a281c" stroke-width="1"/><path d="M-32-6-4-30 2-30 24-6 18-6-3-24-26-6Z" fill="#1d1f20"/><path d="M-4-30H36L58-7H22Z" fill="#2b2e30"/><path d="M-9 8V-7H1V8Z" fill="#241811"/><path d="M-21-5h8v7h-8ZM5-5h8v7H5ZM27-3h13v7H27Z" fill="#ffbe55"/><path d="M-17-5v7M9-5v7M33.500-3v7" stroke="#432e21" stroke-width="1"/></g>
<path d="M0 320V300Q180 268 380 290T760 288T1200 284V320Z" fill="${ground}"/>
${pines.slice(-90).map((c, i) => [22 + ((i * 197 + 60) % 1160), 288 + (i * 53 % 18), .5 + rand(i) * .42, c]).sort((a, b) => a[1] - b[1]).map(([x, y, s, c]) => pine(x, y, s.toFixed(2), mix(c, '#1d352c', .66), .1)).join('')}
${snow ? many(90, i => `<circle cx="${rand(i) * 1200}" cy="${rand(i + 60) * 320}" r="${1 + rand(i + 5) * 1.600}" fill="#fff" opacity=".85"/>`) : ''}${rain ? many(80, i => `<path d="M${rand(i) * 1200} ${rand(i + 60) * 300}l-4 16" stroke="#dfe8ec" stroke-width="1.200" opacity=".5"/>`) : ''}
</svg>`;
}

const A = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`, SH = 'fill="#000" opacity=".3"';
const armorArt = [
  A(`<path d="M2 18H46V31H2Z"/><path d="M15 13H33V36H15Z"/><path d="M20 18H28V31H20Z" fill="#15181a"/><path d="M22 23H38V26H22Z"/><path d="M2 26H15V31H2ZM33 26H46V31H33Z" ${SH}/>`),
  A(`<path d="M8 6 17 4 24 11 31 4 40 6 43 17 37 21 38 36 24 45 10 36 11 21 5 17Z"/><path d="M24 11V45L38 36 37 21 43 17 40 6 31 4Z" ${SH}/><path d="M22.500 17h3v6h6v3h-6v11h-3V26h-6v-3h6Z" fill="#15181a"/>`),
  A(`<path d="M6 5H19V27L28 34V42H3V35L6 30Z"/><path d="M27 5H40V27L46 34V42H31V34L27 30Z"/><path d="M3 38H28V42H3ZM31 38H46V42H31ZM6 12H19V15H6ZM27 12H40V15H27ZM6 20H19V23H6ZM27 20H40V23H27Z" ${SH}/>`),
  A(`<path d="M5 6 24 2 43 6V24Q41 38 24 46 7 38 5 24Z"/><path d="M24 2 43 6V24Q41 38 24 46Z" ${SH}/><path d="M22 10h4v8h8v4h-8v15h-4V22h-8v-4h8Z" fill="#15181a"/>`),
  A(`<path d="M22 1h4l3 7h-10Z"/><path d="M7 25Q7 7 24 7T41 25V41L30 46V30H18V46L7 41Z"/><path d="M24 7Q41 7 41 25V41L30 46V30H24Z" ${SH}/><path d="M12 24H36V28H26V38H22V28H12Z" fill="#15181a"/>`),
  A(`<path d="M24 1 29 8V31H19V8Z"/><path d="M24 1 29 8V31H24Z" ${SH}/><path d="M11 31H37V36H11ZM21.500 36h5v8h-5ZM20 43h8v4h-8Z"/>`)
];
const I = (p, f) => `<svg viewBox="0 0 24 24" class="i" aria-hidden="true" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${f ? 0 : 2.2}" stroke-linecap="square" stroke-linejoin="miter">${p}</svg>`;
const icon = {
  today: I('<path d="M3 11 12 4l9 7v9H14v-6h-4v6H3Z"/>'), calendar: I('<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 2v5M16 2v5"/>'),
  chores: I('<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8Z"/>'), star: I('<path d="m12 2 3 6.2 6.8.9-5 4.7 1.3 6.8L12 17.3l-6.1 3.3 1.3-6.8-5-4.7L9 8.200Z"/>', 1),
  meals: I('<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-3 0-3-11 1-11v11Z"/>'), lists: I('<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
  settings: I('<path d="M4 7h9M19 7h1M4 17h3M13 17h7"/><circle cx="16" cy="7" r="3"/><circle cx="10" cy="17" r="3"/>'), mic: I('<rect x="9" y="2" width="6" height="12" rx="1"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'), x: I('<path d="m6 6 12 12M18 6 6 18"/>'), left: I('<path d="m15 5-7 7 7 7"/>'), right: I('<path d="m9 5 7 7-7 7"/>'),
  check: I('<path d="m5 13 4.500 4.500L19 7"/>'), speak: I('<path d="M4 9v6h4l5 4V5L8 9ZM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>'), send: I('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  timer: I('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 2M9 2h6"/>'), photo: I('<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m4 17 5-5 4 4 3-3 4 4"/><circle cx="16" cy="9" r="1"/>')
};
