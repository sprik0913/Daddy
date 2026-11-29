import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { currentStreak, longestStreak, prayerDays, booksDone, activityLevel } from '../js/core/stats.js';
import { pick, MISSIONS, VOTD, HERO_VERSES, MOODS, HEROES } from '../js/core/daily.js';

test('streaks count real consecutive completed days only', () => {
  const done = new Set([1, 2, 3, 5, 6, 7, 8]);
  assert.equal(currentStreak(done, 8), 4, 'today read: run ending today');
  assert.equal(currentStreak(done, 9), 4, 'today not read yet: run ending yesterday still shown');
  assert.equal(currentStreak(done, 10), 0, 'a missed day ends the run');
  assert.equal(longestStreak(done), 4);
  assert.equal(longestStreak(new Set()), 0);
});

test('prayer consistency and books', () => {
  assert.deepEqual(prayerDays({ 3: { prayer: true }, 5: { prayer: true }, 9: { prayer: true } }, 9), { k: 3, of: 7 });
  assert.deepEqual(prayerDays({}, 2), { k: 0, of: 2 });
  const canon = [['RUT', 'Ruth', 4], ['JON', 'Jonah', 4]];
  assert.equal(booksDone(new Set(['RUT.1', 'RUT.2', 'RUT.3', 'RUT.4', 'JON.1']), canon), 1);
  assert.equal(activityLevel({ read: 1, prayer: 1 }), 2); assert.equal(activityLevel(undefined), 0);
});

test('daily content is stable for a day and changes the next day', () => {
  const a = pick(MISSIONS, new Date(2026, 10, 29, 6)), b = pick(MISSIONS, new Date(2026, 10, 29, 23)), c = pick(MISSIONS, new Date(2026, 10, 30, 6));
  assert.equal(a, b); assert.notEqual(a, c);
});

test('every daily Scripture reference exists and hero/verse texts start a sentence', () => {
  const W = JSON.parse(readFileSync(new URL('../data/web.json', import.meta.url)));
  const all = [...VOTD, ...HERO_VERSES, ...MOODS.flatMap((m) => m.refs)];
  for (const [u, c, a, b, label] of all) {
    const ch = W[u]?.[c - 1]; assert.ok(ch && b <= ch.length && a <= b, `${label} exists`);
  }
  for (const [u, c, a] of [...VOTD, ...HERO_VERSES]) assert.match(W[u][c - 1][a - 1], /^[A-Z“"‘]/, `${u} ${c}:${a} starts a sentence`);
  for (const m of MISSIONS) { const [, u, c, a, b] = m[2].match(/^(\w{3})\.(\d+)\.(\d+)(?:-(\d+))?$/); assert.ok(W[u][c - 1][(b || a) - 1], m[3]); }
  for (const h of HEROES) assert.ok(readFileSync(new URL('../assets/hero/' + h.file, import.meta.url)).length > 1000, h.file);
});

test('The Forge: every challenge is complete and quotes Scripture exactly', () => {
  const W = JSON.parse(readFileSync(new URL('../data/web.json', import.meta.url)));
  const F = JSON.parse(readFileSync(new URL('../data/forge.json', import.meta.url)));
  assert.ok(F.challenges.length >= 6);
  for (const c of F.challenges) {
    assert.equal(c.days.length, c.length);
    for (const d of c.days) {
      for (const k of ['title', 'devotional', 'reflect', 'action', 'prayer']) assert.ok(d[k] && d[k].length > (k === 'title' ? 2 : 8), `${c.id} ${k}`);
      assert.equal(d.ref.t, W[d.ref.u][d.ref.c - 1].slice(d.ref.a - 1, d.ref.b).join(' ').trim(), `${c.id} ${d.ref.label} is exact WEB`);
    }
  }
});
