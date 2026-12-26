'use strict';
// Colors, initials, photographs and icons.
const COLORS = ['#ff6a4d', '#9b7dff', '#3ea6ff', '#ffb12e', '#35c987', '#ff5a92', '#1cc4c9', '#94a0b0'];
const FIRST = [ // colors from earlier versions, swapped for the matching new ones
  '#a2604a', '#7d6c94', '#557a92', '#8d6f36', '#5f7359', '#96596a', '#3f7773', '#66685f',
  '#b8644f', '#8f86ad', '#6d95b0', '#bd9a5c', '#6f9a86', '#a87c62', '#93985f', '#a3a8ac',
  '#c9364f', '#8c6fd0', '#3d8fc9', '#d97a2b', '#2b9c8b', '#b9452f', '#8f9b36', '#8394a1',
  '#e0366f', '#8a4fd3', '#1f86d6', '#e8701a', '#0f9488', '#c43d2f', '#6b7a12', '#5a6472'];
const mark = (n, c, pic) => `<span class="mark" style="--c:${c}${pic ? `;background-image:url(${esc(pic)})` : ''}">${pic ? '' : esc((n || '').trim().slice(0, 1).toUpperCase())}</span>`;
const VIEWS = [['winter', '50% 50%'], ['dusk', '50% 40%'], ['fall', '50% 40%'], ['dawn', '50% 50%'], ['summer', '50% 50%'], ['spring', '50% 50%'], ['storm', '50% 40%']];

const I = (p, f) => `<svg viewBox="0 0 24 24" class="i" aria-hidden="true" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${f ? 0 : 1.7}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const icon = {
  faith: I('<path d="M12 6.500C10 4.700 7 4.500 3 4.500v14c4 0 7 .2 9 2 2-1.800 5-2 9-2v-14c-4 0-7 .2-9 2ZM12 6.500v14"/>'),
  today: I('<path d="M3 11 12 4l9 7v9H14v-6h-4v6H3Z"/>'), calendar: I('<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 2v5M16 2v5"/>'),
  chores: I('<path d="M4 4h16v16H4Z"/><path d="m8 12 3 3 5-6"/>'),
  meals: I('<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-3 0-3-11 1-11v11Z"/>'), lists: I('<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
  weather: I('<path d="M7 19h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 11.500 3.800 3.800 0 0 0 7 19Z"/>'),
  sun: I('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>'),
  rain: I('<path d="M7 14h10a3.500 3.500 0 0 0 .5-7A6 6 0 0 0 6 7.500 3.300 3.300 0 0 0 7 14ZM8 17l-1 4M12.500 17l-1 4M17 17l-1 4"/>'), snow: I('<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500"/>'),
  storm: I('<path d="M7 13h10a3.500 3.500 0 0 0 .5-7A6 6 0 0 0 6 6.500 3.300 3.300 0 0 0 7 13ZM13 14l-4 5h5l-2 4"/>'),
  settings: I('<path d="M4 7h9M19 7h1M4 17h3M13 17h7"/><circle cx="16" cy="7" r="3"/><circle cx="10" cy="17" r="3"/>'),
  star: I('<path d="m12 2.500 2.900 6.300 6.900.8-5.100 4.700 1.400 6.800L12 17.700l-6.100 3.400 1.400-6.800L2.200 9.600l6.900-.8Z"/>', 1), dice: I('<rect x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" stroke-width="2.600"/>'), vote: I('<path d="M7 11v9H4v-9ZM7 11l4-8c2 0 2.600 1.400 2.300 3L13 9h5.500a2 2 0 0 1 2 2.400l-1.400 7A2 2 0 0 1 17 20H7"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'), x: I('<path d="m6 6 12 12M18 6 6 18"/>'), left: I('<path d="m15 5-7 7 7 7"/>'), right: I('<path d="m9 5 7 7-7 7"/>'),
  check: I('<path d="m5 13 4.500 4.500L19 7"/>'), send: I('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  timer: I('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 2M9 2h6"/>'), photo: I('<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m4 17 5-5 4 4 3-3 4 4"/><circle cx="16" cy="9" r="1"/>')
};
