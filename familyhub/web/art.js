'use strict';
// Pictures: the animal buddies, the hillside, flowers and icons.
const COLORS = ['#e0366f', '#8a4fd3', '#1f86d6', '#e8701a', '#0f9488', '#c43d2f', '#6b7a12', '#5a6472'];
const BUDDIES = ['bunny', 'kitty', 'unicorn', 'fox', 'puppy', 'bear', 'owl', 'panda'];

function buddy(kind, c) {
  const ear = (d, inner) => `<path d="${d}" fill="${c}"/>${inner ? `<path d="${inner}" fill="#fff" opacity=".55"/>` : ''}`;
  const flip = s => `${s}<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
  const ears = {
    bunny: flip(ear('M34 40C22 20 24 2 33 2S48 20 46 38Z', 'M35 34C28 20 29 8 33 8S42 22 42 34Z')),
    kitty: flip(ear('M18 46 20 14 46 30Z', 'M24 38 25 23 38 31Z')),
    fox: flip(ear('M16 48 14 10 46 30Z', 'M22 38 21 21 36 31Z')),
    unicorn: `<path d="M50 0 59 30H41Z" fill="#ffc933"/><path d="M45 18l12-5M43 25l15-6" stroke="#d99a00" stroke-width="2"/>` + flip(ear('M20 42 22 16 42 32Z')),
    puppy: '', bear: flip(`<circle cx="24" cy="30" r="14" fill="${c}"/><circle cx="24" cy="30" r="7" fill="#fff" opacity=".5"/>`),
    owl: flip(ear('M18 44 16 16 42 28Z')), panda: flip('<circle cx="24" cy="29" r="14" fill="#2b2b33"/>')
  }[kind] || '';
  const face = kind === 'panda' ? '#fff' : c;
  const extra = {
    unicorn: '<path d="M50 26C30 24 20 36 18 52 28 50 34 42 36 36c6 2 12 0 14-10Z" fill="#ffb3d1"/><path d="M50 26c10 0 16 6 18 12-8 2-16-2-18-12Z" fill="#b9e4ff"/>',
    fox: '<path d="M16 62Q34 58 50 76 66 58 84 62 78 92 50 92T16 62Z" fill="#fff"/>',
    puppy: flip('<path d="M26 32C8 30 6 56 14 68c10 2 14-14 16-26Z" fill="#000" opacity=".28"/>'),
    owl: flip('<circle cx="35" cy="54" r="15" fill="#fff"/>'),
    panda: flip('<ellipse cx="34" cy="55" rx="10" ry="12" fill="#2b2b33" transform="rotate(20 34 55)"/>'),
    bunny: '<ellipse cx="50" cy="72" rx="16" ry="12" fill="#fff" opacity=".7"/>', kitty: '<ellipse cx="50" cy="71" rx="17" ry="12" fill="#fff" opacity=".7"/>',
    bear: '<ellipse cx="50" cy="71" rx="17" ry="13" fill="#fff" opacity=".7"/>'
  }[kind] || '';
  const eye = kind === 'panda' ? '#fff' : '#23212b';
  const nose = kind === 'owl' ? '<path d="M44 62h12l-6 10Z" fill="#ffb020"/>' : '<path d="M45 65h10l-5 6Z" fill="#23212b"/><path d="M50 71c0 6-8 7-10 3m10-3c0 6 8 7 10 3" fill="none" stroke="#23212b" stroke-width="2.4" stroke-linecap="round"/>';
  return `<svg class="buddy" viewBox="0 0 100 100" aria-hidden="true">${ears}<ellipse cx="50" cy="60" rx="37" ry="34" fill="${face}"/>${extra}${flip(`<circle cx="35" cy="55" r="5" fill="${eye}"/><circle cx="36.6" cy="53" r="1.7" fill="${kind === 'panda' ? '#2b2b33' : '#fff'}"/><circle cx="24" cy="68" r="5.5" fill="#ff7d9c" opacity=".55"/>`)}${nose}</svg>`;
}

function flower(x, y, s, c, kind) {
  const petals = kind % 3 === 0 ? [0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-7" r="5.4" transform="rotate(${a})"/>`).join('')
    : kind % 3 === 1 ? [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="0" cy="-8" rx="2.8" ry="6" transform="rotate(${a})"/>`).join('')
    : '<path d="M-8-10q4 3 4 3l4-6 4 6 4-3v9q0 6-8 6t-8-6Z"/>';
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V24M0 16q-8-2-9-8 8 0 9 8" stroke="#1d5f3b" stroke-width="2.6" fill="#1d5f3b"/><g fill="${c}">${petals}</g>${kind % 3 < 2 ? '<circle r="4" fill="#ffd75e"/>' : ''}</g>`;
}

function skyNow(h) {
  if (h < 5.5 || h >= 20.5) return ['#141b4d', '#3b3f86', 'night'];
  if (h < 8) return ['#6fb7e8', '#ffd2b8', 'dawn'];
  if (h < 17.5) return ['#4fb0ec', '#c3ebff', 'day'];
  return ['#5a5fb5', '#ffae86', 'dusk'];
}

function scene(h, blooms, weatherCode) {
  const [a, b, mood] = skyNow(h), night = mood === 'night';
  const t = Math.max(0, Math.min(1, (h - 6) / 14)), sx = night ? 58 : 36 + 28 * t, sy = night ? 6 : 34 - 30 * Math.sin(Math.PI * t);
  const g = night ? ['#33508a', '#27595a', '#1f5140'] : ['#8fd0b0', '#55b27c', '#2f8f5b'];
  const snow = weatherCode >= 71 && weatherCode <= 77 || weatherCode === 85 || weatherCode === 86;
  const rain = weatherCode >= 51 && weatherCode <= 67 || weatherCode >= 80 && weatherCode <= 82 || weatherCode >= 95;
  const rnd = i => (Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1, r = i => Math.abs(rnd(i));
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity="${night ? .16 : .9}"><circle cx="0" cy="0" r="22"/><circle cx="26" cy="-10" r="28"/><circle cx="56" cy="0" r="21"/><rect x="-14" y="0" width="84" height="21" rx="10"/></g>`;
  const orb = `<svg class="orb" viewBox="0 0 130 130" style="left:${sx}%;top:${sy}%" aria-hidden="true">${night ? `<path d="M88 88A38 38 0 1 1 72 28 31 31 0 0 0 88 88Z" fill="#fff3c9"/>` : '<circle cx="65" cy="65" r="62" fill="#fff" opacity=".22"/><circle cx="65" cy="65" r="42" fill="#ffd23f"/>'}</svg>`;
  return `<div class="scene" style="background:linear-gradient(${a},${b})">${orb}</div><svg class="scene" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
${night ? many(46, i => `<circle cx="${r(i) * 1200}" cy="${r(i + 90) * 200}" r="${1 + r(i + 40) * 1.6}" fill="#fff" opacity="${.4 + r(i + 7) * .6}"/>`) : ''}
${cloud(690, 150, .8)}${cloud(960, 146, .6)}${cloud(430, 128, .6)}
<path d="M0 238C160 150 300 214 460 190S760 130 930 184s210 4 270-10V320H0Z" fill="${g[0]}"/>
<path d="M0 262C200 196 380 262 600 232S980 196 1200 246V320H0Z" fill="${g[1]}"/>
<g transform="translate(880 176)"><path d="M-6 58V24L34-8 74 24V58Z" fill="${night ? '#cfd3ee' : '#fff'}"/><path d="M34-8 74 24V58H34Z" fill="#000" opacity=".07"/><path d="M-16 28 34-16 84 28 76 34 34-4-8 34Z" fill="#e0366f"/><rect x="52" y="-14" width="11" height="24" fill="#b52657"/><path d="M26 58V38q8-10 16 0V58Z" fill="#8a4fd3"/><rect x="4" y="30" width="14" height="14" rx="2" fill="${night ? '#ffd75e' : '#9bd8f7'}"/><rect x="52" y="30" width="14" height="14" rx="2" fill="${night ? '#ffd75e' : '#9bd8f7'}"/></g>
${[[1010, 214, 1], [1064, 222, .75], [820, 222, .7]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-4" y="0" width="8" height="26" fill="#7a4a2c"/><circle cy="-14" r="25" fill="${g[2]}"/><circle cx="-8" cy="-20" r="13" fill="#fff" opacity=".12"/></g>`).join('')}
<path d="M0 292C240 246 420 300 660 272S1040 258 1200 286V320H0Z" fill="${g[2]}"/>
${blooms.slice(-90).map((c, i) => flower(20 + ((i * 197 + 60) % 1160), 268 + (i * 53 % 26), .62 + r(i) * .42, c, i)).join('')}
${snow ? many(60, i => `<circle cx="${r(i) * 1200}" cy="${r(i + 60) * 300}" r="${2 + r(i + 5) * 3}" fill="#fff" opacity=".9"/>`) : ''}
${rain ? many(50, i => `<path d="M${r(i) * 1200} ${r(i + 60) * 280}l-5 18" stroke="#fff" stroke-width="2.4" opacity=".55"/>`) : ''}
</svg>`;
}

const I = (p, f) => `<svg viewBox="0 0 24 24" class="i" aria-hidden="true" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${f ? 0 : 2.2}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const icon = {
  today: I('<path d="M3 11 12 4l9 7v9H14v-6h-4v6H3Z"/>'), calendar: I('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 2v5M16 2v5"/>'),
  chores: I('<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8Z"/>'), star: I('<path d="m12 2 3 6.2 6.8.9-5 4.7 1.3 6.8L12 17.3l-6.1 3.3 1.3-6.8-5-4.7L9 8.200Z"/>', 1),
  meals: I('<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-3 0-3-11 1-11v11Z"/>'), lists: I('<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
  settings: I('<path d="M4 7h9M19 7h1M4 17h3M13 17h7"/><circle cx="16" cy="7" r="3"/><circle cx="10" cy="17" r="3"/>'), mic: I('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'), x: I('<path d="m6 6 12 12M18 6 6 18"/>'), left: I('<path d="m15 5-7 7 7 7"/>'), right: I('<path d="m9 5 7 7-7 7"/>'),
  check: I('<path d="m5 13 4.500 4.500L19 7"/>'), speak: I('<path d="M4 9v6h4l5 4V5L8 9ZM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>'), send: I('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  timer: I('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 2M9 2h6"/>'), photo: I('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 17 5-5 4 4 3-3 4 4"/><circle cx="16" cy="9" r="1"/>')
};
