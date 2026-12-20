// Achievement patches: cumulative milestones (never streak-based), drawn as refined-gold vector emblems.
import { BRAND } from '../config.js';
import { store } from '../core/store.js';
import { D, week, P } from '../core/data.js';
import { esc, icon, sheet, sheetHead, download, fmt } from '../core/ui.js';

const weeksComplete = () => { let c = 0; for (let w = 1; w <= 52; w++) { let k = 0; for (let n = (w - 1) * 7 + 1; n <= w * 7; n++) if (store.done.has(n)) k++; if (k === 7) c++; } return c; };
const prayerDays = () => Object.values(store.st.dayParts).filter((p) => p.prayer).length + store.st.journal.filter((e) => e.type === 'prayer').length;
const brotherhood = () => +(localStorage.getItem('forged.crewActs') || 0);
const stewardDone = () => [21, 22, 23, 24].every((w) => store.missions.has(w));

const challengeDone = (id) => !!store.st.challenges?.[id]?.done;
const challengesDone = () => Object.values(store.st.challenges || {}).filter((c) => c.done).length;
// New Testament chapters read, from the plan days actually completed
function ntRead() {
  const nt = new Set(P.CANON.slice(39).map(([u]) => u)); const got = new Set(); let total = 0;
  P.CANON.slice(39).forEach(([, , n]) => { total += n; });
  for (const n of store.done) if (n >= 1 && n <= 364) for (const c of P.parseRef(P.reading(D.plans, store.route, n).ref)) if (nt.has(c.usfm)) got.add(c.usfm + '.' + c.ch);
  return [got.size, total];
}

// Milestones mark faithfulness over time. None is streak-based, so a missed day never takes one away.
export const ACHIEVEMENTS = [
  { id: 'first-fire', name: 'First Spark', desc: 'Completed your first reading.', shape: 'shield', glyph: 'flame', metal: 'copper', test: () => store.done.size >= 1, prog: () => [Math.min(store.done.size, 1), 1] },
  { id: 'first-week', name: 'First Fire', desc: 'Seven days of Scripture read.', shape: 'shield', glyph: 'flame', metal: 'copper', test: () => store.done.size >= 7, prog: () => [Math.min(store.done.size, 7), 7] },
  { id: 'foundation', name: 'The Foundation', desc: 'Completed your first full week.', shape: 'shield', glyph: 'stone', metal: 'bronze', test: () => weeksComplete() >= 1, prog: () => [Math.min(weeksComplete(), 1), 1] },
  { id: 'forged', name: 'Refined', desc: '30 days of Scripture read.', shape: 'round', glyph: 'anvil', metal: 'bronze', test: () => store.done.size >= 30, prog: () => [Math.min(store.done.size, 30), 30] },
  { id: 'faithful', name: 'Steadfast', desc: '90 days of Scripture read.', shape: 'round', glyph: 'cross', metal: 'gold', test: () => store.done.size >= 90, prog: () => [Math.min(store.done.size, 90), 90] },
  { id: 'unshaken', name: 'Unshaken', desc: '180 days of Scripture read.', shape: 'round', glyph: 'mountain', metal: 'gold', test: () => store.done.size >= 180, prog: () => [Math.min(store.done.size, 180), 180] },
  { id: 'word-warrior', name: 'Rooted in the Word', desc: 'Every chapter of the New Testament read in your plan.', shape: 'diamond', glyph: 'sword', metal: 'emerald', test: () => { const [a, b] = ntRead(); return a >= b; }, prog: ntRead },
  { id: 'watchman', name: 'Prayer Warrior', desc: '30 times in prayer.', shape: 'shield', glyph: 'tower', metal: 'slate', test: () => prayerDays() >= 30, prog: () => [Math.min(prayerDays(), 30), 30] },
  { id: 'steward', name: 'Be Still', desc: 'Completed the missions for The Overwhelmed (weeks 21–24).', shape: 'diamond', glyph: 'key', metal: 'bronze', test: stewardDone, prog: () => [[21, 22, 23, 24].filter((w) => store.missions.has(w)).length, 4] },
  { id: 'iron-brother', name: 'Faithful Friend', desc: '10 acts of sisterhood: posts, prayers and encouragement in your circle.', shape: 'diamond', glyph: 'swords', metal: 'gold', test: () => brotherhood() >= 10, prog: () => [Math.min(brotherhood(), 10), 10] },
  { id: 'iron-sharpens', name: 'Sisters in Christ', desc: 'Completed the Sisters in Christ challenge.', shape: 'diamond', glyph: 'swords', metal: 'gold', test: () => challengeDone('sisters-in-christ'), prog: () => [challengeDone('sisters-in-christ') ? 1 : 0, 1] },
  { id: 'faithful-father', name: 'Faithful Mother', desc: 'Completed the motherhood challenge.', shape: 'shield', glyph: 'home', metal: 'emerald', test: () => challengeDone('mothering-with-grace'), prog: () => [challengeDone('mothering-with-grace') ? 1 : 0, 1] },
  { id: 'servant-leader', name: 'Peace in the Chaos', desc: 'Completed the peace-in-the-overwhelm challenge.', shape: 'shield', glyph: 'towel', metal: 'copper', test: () => challengeDone('peace-in-the-overwhelm'), prog: () => [challengeDone('peace-in-the-overwhelm') ? 1 : 0, 1] },
  { id: 'forge-three', name: 'Tempered', desc: 'Completed three challenges.', shape: 'round', glyph: 'anvil', metal: 'copper', test: () => challengesDone() >= 3, prog: () => [Math.min(challengesDone(), 3), 3] },
  { id: 'servant', name: 'The Servant', desc: '12 weekly missions completed.', shape: 'round', glyph: 'towel', metal: 'bronze', test: () => store.missions.size >= 12, prog: () => [Math.min(store.missions.size, 12), 12] },
  { id: 'halfway', name: 'The Halfway Mark', desc: '26 weeks of readings completed.', shape: 'shield', glyph: 'half', metal: 'gold', test: () => store.done.size >= 182, prog: () => [Math.min(store.done.size, 182), 182] },
  { id: 'the-word', name: 'The Word', desc: 'The entire Bible reading plan completed.', shape: 'round', glyph: 'book', metal: 'emerald', test: () => store.done.size >= 364, prog: () => [store.done.size, 364] },
  { id: 'finisher', name: 'REFINED52', desc: 'All 52 weeks of the journey completed.', shape: 'shield', glyph: 'crown', metal: 'gold', test: () => weeksComplete() >= 52, prog: () => [weeksComplete(), 52] },
];
const METAL = { bronze: ['#F4F4F5', '#D4D4D8', '#71717A'], gold: ['#FFF1D6', '#E9C48A', '#8A6424'], copper: ['#FFD9CF', '#F0B4A6', '#8E4A44'], emerald: ['#FFD9CF', '#F0B4A6', '#8E4A44'], slate: ['#F4F4F5', '#A1A1AA', '#52525B'] };

const GLYPH = {
  flame: '<path d="M60 38c8 10 14 16 14 26a14 14 0 0 1-28 0c0-6 3-10 6-13 0 6 3 9 6 9-2-8 0-14 2-22z" fill="currentColor"/>',
  stone: '<path d="M38 70h44v10H38zM44 58h32v10H44zM50 46h20v10H50z" fill="currentColor"/>',
  anvil: '<path d="M36 50h40c0 6 6 8 12 8H74l-4 8 6 8H44l6-8-4-8h-6c-3 0-4-4-4-8z" fill="currentColor"/>',
  cross: '<path d="M56 36h8v14h14v8H64v28h-8V58H42v-8h14z" fill="currentColor"/>',
  tower: '<path d="M46 84V52l-4-8h8v4h6v-4h8v4h6v-4h8l-4 8v32zM56 70v14h8V70z" fill="currentColor"/>',
  key: '<circle cx="50" cy="60" r="10" fill="none" stroke="currentColor" stroke-width="6"/><path d="M58 58h26v6h-4v8h-6v-8h-16z" fill="currentColor"/>',
  swords: '<path d="M40 40l26 26-4 4L36 44zM80 40L54 66l4 4 26-26zM44 70l6 6-8 8-6-6zM76 70l-6 6 8 8 6-6z" fill="currentColor"/>',
  towel: '<path d="M42 44h36v8H42zM46 52h28v32H46z" fill="currentColor" opacity=".9"/><path d="M50 60h20M50 68h20" stroke="#1D211B" stroke-width="2"/>',
  half: '<circle cx="60" cy="62" r="20" fill="none" stroke="currentColor" stroke-width="5"/><path d="M60 42a20 20 0 0 1 0 40z" fill="currentColor"/>',
  crown: '<path d="M40 76l-4-30 14 12 10-18 10 18 14-12-4 30z" fill="currentColor"/>',
  mountain: '<path d="M34 80l18-30 10 14 8-10 16 26z" fill="currentColor"/>',
  sword: '<path d="M58 34h4v36h-4zM48 70h24v5H48zM57 75h6v10h-6z" fill="currentColor"/><path d="M58 34l2-6 2 6z" fill="currentColor"/>',
  home: '<path d="M40 64l20-18 20 18v20H66V72H54v12H40z" fill="currentColor"/>',
  book: '<path d="M38 46c8-3 16-3 22 2v34c-6-5-14-5-22-2zM82 46c-8-3-16-3-22 2v34c6-5 14-5 22-2z" fill="currentColor"/>',
};
const SHAPE = {
  shield: (s) => `<path d="M60 6 L108 20 V62 C108 94 86 112 60 122 C34 112 12 94 12 62 V20 Z" ${s}/>`,
  round: (s) => `<circle cx="60" cy="64" r="54" ${s}/>`,
  diamond: (s) => `<path d="M60 8 L112 64 L60 120 L8 64 Z" ${s}/>`,
};
export function patchSVG(a) {
  const m = METAL[a.metal] || METAL.bronze;
  return `<svg viewBox="0 0 120 128" role="img" aria-label="${esc(a.name)} patch"><defs><linearGradient id="bz-${a.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m[0]}"/><stop offset=".5" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[2]}"/></linearGradient><radialGradient id="bg-${a.id}" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#2D2D2D"/><stop offset="1" stop-color="#101010"/></radialGradient></defs>
    ${SHAPE[a.shape](`fill="url(#bg-${a.id})" stroke="url(#bz-${a.id})" stroke-width="6"`)}
    <g transform="translate(0,-2)">${SHAPE[a.shape](`fill="none" stroke="${m[1]}" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="3 3" transform="translate(60 64) scale(.84) translate(-60 -64)"`)}</g>
    <g style="color:${m[1]}" transform="translate(0,-4)">${GLYPH[a.glyph]}</g>
    <text x="60" y="${a.shape === 'diamond' ? 100 : 106}" text-anchor="middle" font-family="'Playfair Display',serif" font-weight="800" font-size="${a.name.length > 12 ? 11 : 13}" letter-spacing=".6" fill="#FFFFFF">${esc(a.name.toUpperCase())}</text></svg>`;
}
export const earned = () => ACHIEVEMENTS.filter((a) => a.test());

export function checkAchievements() {
  const seen = new Set(store.st.seenAch); const fresh = earned().filter((a) => !seen.has(a.id));
  if (!fresh.length) return;
  fresh.forEach((a) => store.st.seenAch.push(a.id)); store.write();
  const a = fresh[fresh.length - 1];
  sheet(`<div style="text-align:center">${sheetHead('Milestone reached')}<div class="pop" style="width:min(200px,60vw);margin:0 auto 14px">${patchSVG(a)}</div><div class="h2">${esc(a.name)}</div><p class="muted" style="margin-top:6px">${esc(a.desc)}</p><p class="faint" style="margin-top:14px">A marker of faithfulness, not a measure of worth. You were already loved.</p><button class="btn primary block" type="button" data-close style="margin-top:16px">Keep going</button></div>`, { label: 'Milestone' });
}

export function certificate(name) {
  const W = 1600, H = 1100, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = '#161015'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#F0B4A6'; g.lineWidth = 6; g.strokeRect(50, 50, W - 100, H - 100); g.lineWidth = 2; g.strokeRect(70, 70, W - 140, H - 140);
  g.textAlign = 'center'; g.fillStyle = '#F0B4A6'; g.font = '800 38px "Playfair Display", serif'; g.fillText(BRAND.program + ' · CERTIFICATE OF COMPLETION', W / 2, 190);
  g.fillStyle = '#B7B8AE'; g.font = '400 32px "Source Serif 4", serif'; g.fillText('This certifies that', W / 2, 300);
  g.fillStyle = '#F4F0E7'; g.font = '800 150px "Playfair Display", serif'; g.fillText((name || 'A faithful woman').toUpperCase(), W / 2, 430);
  g.fillStyle = '#B7B8AE'; g.font = '400 34px "Source Serif 4", serif';
  g.fillText(store.done.size >= 364 ? 'has read the entire Bible over 52 weeks' : `has read ${store.done.size} of 364 daily readings`, W / 2, 520);
  g.fillText('in the ' + BRAND.program + ' discipleship journey.', W / 2, 570);
  g.fillStyle = '#F0B4A6'; g.font = 'italic 500 30px "Inter", sans-serif'; g.fillText('“I have fought the good fight, I have finished the race, I have kept the faith.”', W / 2, 700);
  g.fillStyle = '#8C8E84'; g.font = '400 26px "Inter", sans-serif'; g.fillText('2 Timothy 4:7 (WEB)', W / 2, 745);
  g.fillStyle = '#F4F0E7'; g.font = '800 34px "Playfair Display", serif'; g.fillText(BRAND.tagline.toUpperCase(), W / 2, 880);
  g.fillStyle = '#8C8E84'; g.font = '400 24px "Inter", sans-serif'; g.fillText(fmt(new Date(), { month: 'long', day: 'numeric', year: 'numeric' }), W / 2, 940);
  cv.toBlob((b) => download('refined52-certificate.png', b, 'image/png'), 'image/png');
}
