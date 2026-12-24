// Growth statistics, computed only from what the user actually recorded. Pure functions (unit tested).
// Streaks count consecutive plan days completed. They never reset the plan or hide progress.

// Current run: consecutive completed plan days ending at today's scheduled day (or yesterday's,
// so the streak is not shown as broken before he has had a chance to read today).
export function currentStreak(done, sched) {
  let n = done.has(sched) ? sched : sched - 1, k = 0;
  while (n >= 1 && done.has(n)) { k++; n--; }
  return k;
}
export function longestStreak(done) {
  const days = [...done].sort((a, b) => a - b); let best = 0, run = 0, prev = -1;
  for (const d of days) { run = d === prev + 1 ? run + 1 : 1; prev = d; if (run > best) best = run; }
  return best;
}
// Of the last `span` plan days up to today, how many had prayer recorded
export function prayerDays(dayParts, sched, span = 7) {
  let k = 0; for (let n = Math.max(1, sched - span + 1); n <= sched; n++) if (dayParts[n] && dayParts[n].prayer) k++;
  return { k, of: Math.min(span, sched) };
}
// Books where every chapter in the plan has been read
export function booksDone(chaptersRead, canon) {
  return canon.filter(([u, , n]) => { for (let c = 1; c <= n; c++) if (!chaptersRead.has(u + '.' + c)) return false; return true; }).length;
}
// Activity per calendar date from the private activity log: {"2026-11-29": {read, prayer, mission, memory, challenge}}
export function activityLevel(entry) {
  if (!entry) return 0;
  return ['read', 'prayer', 'mission', 'memory', 'challenge', 'journal', 'track', 'secret', 'sj'].filter((k) => entry[k]).length;
}
// Consecutive calendar days with any recorded time with God, ending today (or yesterday, so the streak isn't
// shown as broken before today's time). Used for men on the journaling or devotional path.
export function dateStreak(log, todayIso) {
  const day = (d) => d.toISOString().slice(0, 10);
  const d = new Date(todayIso + 'T12:00:00Z'); if (!activityLevel(log[todayIso])) d.setUTCDate(d.getUTCDate() - 1);
  let k = 0; while (activityLevel(log[day(d)])) { k++; d.setUTCDate(d.getUTCDate() - 1); }
  return k;
}
