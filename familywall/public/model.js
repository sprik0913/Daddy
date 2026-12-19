// Shared data model for Family Wall: used by the browser app and by the Node server.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FW = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Lists of items that carry an `id`.
  const COLLECTIONS = ['members', 'events', 'chores', 'rewards', 'redemptions', 'savedMeals', 'lists', 'listItems', 'feeds'];
  // Top-level keyed objects that `set` may write into.
  const MAPS = ['done', 'meals', 'settings'];

  function emptyState() {
    return {
      version: 0,
      members: [],
      events: [],
      chores: [],
      done: {},            // { 'YYYY-MM-DD': { choreId: { s: stars, t: timestamp } } }
      rewards: [],
      redemptions: [],
      meals: {},           // { 'YYYY-MM-DD': { dinner: 'Tacos', note: '' } }
      savedMeals: [],      // { id, name, emoji, ingredients: [] }
      lists: [],
      listItems: [],
      feeds: [],           // Google / iCloud calendar links: { id, name, url, memberId }
      settings: {
        familyName: 'Our Family',
        location: null,    // { name, lat, lon }
        units: 'F',
        pin: '',
        nightStart: '21:30',
        nightEnd: '06:30',
        weekStart: 0,
        sounds: true,
      },
    };
  }

  function starterState() {
    const s = emptyState();
    const id = uid;
    const mom = id(), dad = id(), k1 = id(), k2 = id();
    s.members = [
      { id: dad, name: 'Dad', emoji: '🧔', color: '#3b82f6', kind: 'adult' },
      { id: mom, name: 'Mom', emoji: '👩', color: '#ec4899', kind: 'adult' },
      { id: k1, name: 'Kid 1', emoji: '🦖', color: '#22c55e', kind: 'kid' },
      { id: k2, name: 'Kid 2', emoji: '🦄', color: '#a855f7', kind: 'kid' },
    ];
    const every = [0, 1, 2, 3, 4, 5, 6], school = [1, 2, 3, 4, 5];
    [k1, k2].forEach((k) => {
      s.chores.push(
        { id: id(), memberId: k, title: 'Make bed', emoji: '🛏️', days: every, stars: 1, when: 'morning' },
        { id: id(), memberId: k, title: 'Brush teeth', emoji: '🪥', days: every, stars: 1, when: 'morning' },
        { id: id(), memberId: k, title: 'Pack backpack', emoji: '🎒', days: school, stars: 1, when: 'evening' },
        { id: id(), memberId: k, title: 'Clean up toys', emoji: '🧸', days: every, stars: 2, when: 'evening' },
      );
    });
    s.rewards = [
      { id: id(), title: 'Pick the movie', emoji: '🎬', cost: 10 },
      { id: id(), title: 'Ice cream trip', emoji: '🍦', cost: 25 },
      { id: id(), title: 'Stay up 30 min late', emoji: '🌙', cost: 40 },
    ];
    s.savedMeals = [
      { id: id(), name: 'Tacos', emoji: '🌮', ingredients: ['Tortillas', 'Ground beef', 'Cheese', 'Lettuce', 'Salsa'] },
      { id: id(), name: 'Spaghetti', emoji: '🍝', ingredients: ['Spaghetti', 'Pasta sauce', 'Parmesan'] },
      { id: id(), name: 'Pizza night', emoji: '🍕', ingredients: ['Pizza dough', 'Mozzarella', 'Pepperoni'] },
      { id: id(), name: 'Chicken & rice', emoji: '🍗', ingredients: ['Chicken', 'Rice', 'Broccoli'] },
      { id: id(), name: 'Breakfast for dinner', emoji: '🥞', ingredients: ['Pancake mix', 'Eggs', 'Bacon', 'Syrup'] },
    ];
    const g = id(), t = id();
    s.lists = [{ id: g, name: 'Groceries', emoji: '🛒' }, { id: t, name: 'To-do', emoji: '📝' }];
    s.listItems = [
      { id: id(), listId: g, text: 'Milk', done: false },
      { id: id(), listId: g, text: 'Bananas', done: false },
    ];
    return s;
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  const SAFE_KEY = /^[A-Za-z0-9_\-:.]{1,64}$/;

  // Apply one change. Returns true if it was valid and applied.
  //   { op: 'put', coll, item }        add or replace an item by id
  //   { op: 'del', coll, id }          remove an item by id
  //   { op: 'set', path: [...], value } write into done / meals / settings (null deletes)
  function apply(state, change) {
    if (!change || typeof change !== 'object') return false;
    if (change.op === 'put' || change.op === 'del') {
      if (!COLLECTIONS.includes(change.coll)) return false;
      const arr = state[change.coll] || (state[change.coll] = []);
      if (change.op === 'put') {
        const item = change.item;
        if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !SAFE_KEY.test(item.id)) return false;
        const i = arr.findIndex((x) => x.id === item.id);
        if (i >= 0) arr[i] = item; else arr.push(item);
      } else {
        const i = arr.findIndex((x) => x.id === change.id);
        if (i < 0) return false;
        arr.splice(i, 1);
      }
      return true;
    }
    if (change.op === 'set') {
      const path = change.path;
      if (!Array.isArray(path) || path.length < 2 || path.length > 3) return false;
      if (!MAPS.includes(path[0])) return false;
      if (!path.every((k) => typeof k === 'string' && SAFE_KEY.test(k))) return false;
      let obj = state[path[0]] || (state[path[0]] = {});
      for (let i = 1; i < path.length - 1; i++) {
        if (!obj[path[i]] || typeof obj[path[i]] !== 'object') obj[path[i]] = {};
        obj = obj[path[i]];
      }
      const last = path[path.length - 1];
      if (change.value === null || change.value === undefined) {
        delete obj[last];
        // Tidy empty day buckets.
        if (path.length === 3 && Object.keys(obj).length === 0) delete state[path[0]][path[1]];
      } else obj[last] = change.value;
      return true;
    }
    return false;
  }

  // ---------- Dates ----------
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseYmd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

  // Does a family event (possibly repeating) fall on this day?
  function eventOn(ev, dayStr) {
    if (ev.date === dayStr) return true;
    if (!ev.repeat || ev.repeat === 'none' || dayStr < ev.date) return false;
    if (ev.until && dayStr > ev.until) return false;
    const a = parseYmd(ev.date), b = parseYmd(dayStr);
    const diff = Math.round((b - a) / 86400000);
    switch (ev.repeat) {
      case 'daily': return true;
      case 'weekdays': return b.getDay() >= 1 && b.getDay() <= 5;
      case 'weekly': return diff % 7 === 0;
      case 'biweekly': return diff % 14 === 0;
      case 'monthly': return a.getDate() === b.getDate();
      case 'yearly': return a.getDate() === b.getDate() && a.getMonth() === b.getMonth();
    }
    return false;
  }

  function choresFor(state, memberId, dayStr) {
    const dow = parseYmd(dayStr).getDay();
    return state.chores.filter((c) => c.memberId === memberId && (c.days || []).includes(dow));
  }

  function starsEarned(state, memberId) {
    const mine = new Set(state.chores.filter((c) => c.memberId === memberId).map((c) => c.id));
    let total = 0;
    for (const day of Object.values(state.done || {})) {
      for (const [cid, v] of Object.entries(day)) {
        if (v && (v.m === memberId || (!v.m && mine.has(cid)))) total += Number(v.s) || 0;
      }
    }
    return total;
  }

  function starsBalance(state, memberId) {
    const spent = state.redemptions.filter((r) => r.memberId === memberId).reduce((a, r) => a + (Number(r.cost) || 0), 0);
    return starsEarned(state, memberId) - spent;
  }

  // Days in a row (ending today, or yesterday if today isn't finished yet) where every chore was done.
  function streak(state, memberId, todayStr) {
    let n = 0;
    let d = parseYmd(todayStr);
    for (let i = 0; i < 366; i++) {
      const ds = ymd(d);
      const list = choresFor(state, memberId, ds);
      const done = (state.done[ds] || {});
      const all = list.length > 0 && list.every((c) => done[c.id]);
      if (list.length === 0) { d = addDays(d, -1); continue; }
      if (all) n++;
      else if (i > 0) break;
      d = addDays(d, -1);
    }
    return n;
  }

  return { COLLECTIONS, MAPS, emptyState, starterState, uid, apply, pad, ymd, parseYmd, addDays, eventOn, choresFor, starsEarned, starsBalance, streak };
});
