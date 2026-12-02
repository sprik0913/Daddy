// RANDOM VERSE: tap for a new verse. "Encouraging" draws from a curated pool (Scripture library topics,
// verses of the day, hero and check-in verses); "Anywhere" picks any verse in the Bible and widens it back to
// the start of its sentence so it is never shown mid-thought. All text is the exact bundled WEB.
import { BRAND } from '../config.js';
import { store } from '../core/store.js';
import { loadStudy, P } from '../core/data.js';
import { web } from '../core/bible.js';
import { VOTD, HERO_VERSES, MOODS } from '../core/daily.js';
import { $, esc, icon, toast, paintIcons, share, celebrate } from '../core/ui.js';
import { openReader } from './reader.js';
import { openStudio } from './studio.js';

let mode = 'encourage', topic = '', current = null;
const recent = [];

const label = (u, c, a, b) => `${P.BOOKNAME[u]} ${c}:${a}${b > a ? '–' + b : ''}`;
const keyOf = (v) => Array.from({ length: v.b - v.a + 1 }, (_, i) => `${v.u}.${v.c}.${v.a + i}`).join(',');

async function pool() {
  const S = await loadStudy(); const W = await web(); const seen = new Set(); const out = [];
  const add = (u, c, a, b, tag) => { const k = `${u}.${c}.${a}`; if (seen.has(k)) { const ex = out.find((x) => `${x.u}.${x.c}.${x.a}` === k); if (ex && tag && !ex.tags.includes(tag)) ex.tags.push(tag); return; } seen.add(k); const t = (W[u]?.[c - 1] || []).slice(a - 1, b).join(' ').trim(); if (t) out.push({ u, c, a, b, t, tags: tag ? [tag] : [] }); };
  for (const tp of S.library) for (const r of tp.refs) add(r.u, r.c, r.a, r.b, tp.title);
  for (const [u, c, a, b] of [...VOTD, ...HERO_VERSES, ...MOODS.flatMap((m) => m.refs)]) add(u, c, a, b, '');
  return { verses: out, topics: S.library.map((t) => t.title) };
}

// any verse in the Bible, weighted by verse so long books are not underrepresented
async function anywhere() {
  const W = await web(); let total = 0; const books = P.CANON.filter(([u]) => W[u]).map(([u]) => { const n = W[u].reduce((s, ch) => s + ch.length, 0); total += n; return [u, n]; });
  let k = Math.floor(Math.random() * total);
  for (const [u, n] of books) { if (k < n) { for (let c = 0; c < W[u].length; c++) { if (k < W[u][c].length) { let a = k + 1, b = k + 1; const ch = W[u][c];
    while (a > 1 && b - a < 5 && !/^[A-Z“"‘]/.test(ch[a - 1])) a--; // back up to the start of the sentence
    while (b < ch.length && b - a < 3 && !/[.!?”’"]\s*$/.test(ch[b - 1])) b++; // and forward to its end
    return { u, c: c + 1, a, b, t: ch.slice(a - 1, b).join(' ').trim(), tags: [] }; } k -= W[u][c].length; } } k -= n; }
  return null;
}

async function next() {
  if (mode === 'anywhere') { current = await anywhere(); }
  else {
    const { verses } = await pool(); const list = topic ? verses.filter((v) => v.tags.includes(topic)) : verses;
    const fresh = list.filter((v) => !recent.includes(keyOf(v))); const from = fresh.length ? fresh : list;
    current = from[Math.floor(Math.random() * from.length)];
  }
  if (current) { recent.push(keyOf(current)); if (recent.length > 25) recent.shift(); }
  return current;
}

export async function render(main) {
  const { topics } = await pool();
  main.innerHTML = `
  <header class="topbar"><a class="iconbtn" href="#today" aria-label="Back">${icon('chevron-left')}</a></header>
  <div class="eyebrow" style="color:var(--accent)">Random verse</div>
  <h1 class="h1" style="margin-top:4px">Strength through Scripture</h1>
  <div class="seg" id="vMode" style="margin-top:18px;max-width:380px"><button type="button" data-m="encourage" aria-pressed="${mode === 'encourage'}">Encouraging</button><button type="button" data-m="anywhere" aria-pressed="${mode === 'anywhere'}">Anywhere in the Bible</button></div>
  <div class="chips" id="vTopics" style="margin-top:12px" ${mode === 'anywhere' ? 'hidden' : ''}>${['', ...topics].map((t) => `<button class="chip" type="button" data-t="${esc(t)}" aria-pressed="${topic === t}">${t ? esc(t) : 'All topics'}</button>`).join('')}</div>
  <section class="rv-card" id="vCard" aria-live="polite"><p class="rv-text" id="vText">&nbsp;</p><div class="rv-ref" id="vRef">&nbsp;</div></section>
  <div class="acts" style="justify-content:center"><button class="btn cc rv-go" type="button" id="vNext">${icon('shuffle')} New verse</button></div>
  <div class="toolrow" id="vTools" role="group" aria-label="Verse actions" style="margin-top:20px">
    <button class="tool" type="button" data-a="save">${icon('heart')}Save</button>
    <button class="tool" type="button" data-a="copy">${icon('copy')}Copy</button>
    <button class="tool" type="button" data-a="share">${icon('share-2')}Share</button>
    <button class="tool" type="button" data-a="img">${icon('image')}Image</button>
    <button class="tool" type="button" data-a="mem">${icon('brain')}Memorize</button>
    <button class="tool" type="button" data-a="ctx">${icon('book-open')}Context</button>
  </div>
  <p class="faint" style="text-align:center;margin-top:18px">World English Bible. ${mode === 'anywhere' ? 'Any verse in Scripture, shown with its full sentence. Read it in context to understand it well.' : 'Hand-picked verses for strength, hope and direction.'}</p>`;
  paintIcons(main);

  const show = async () => {
    const card = $('#vCard'); card.classList.remove('in'); void card.offsetWidth;
    const v = await next(); if (!v) return;
    $('#vText').textContent = v.t; $('#vRef').textContent = `${label(v.u, v.c, v.a, v.b)} · WEB`;
    card.classList.add('in');
    const saved = store.st.saved.some((s) => s.key === keyOf(v)); main.querySelector('[data-a="save"]').setAttribute('aria-pressed', saved);
    main.querySelector('[data-a="mem"]').setAttribute('aria-pressed', !!store.st.memory.custom.find((x) => x.id === 'c-' + keyOf(v).split(',')[0]));
  };
  await show();
  $('#vNext').onclick = () => { show(); try { navigator.vibrate && navigator.vibrate(8); } catch { /* not supported */ } };
  $('#vCard').onclick = () => show();
  main.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { mode = b.dataset.m; topic = ''; render(main); });
  main.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { topic = b.dataset.t; main.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-pressed', x === b)); show(); });
  $('#vTools').onclick = async (e) => {
    const b = e.target.closest('[data-a]'); if (!b || !current) return; const v = current, ref = label(v.u, v.c, v.a, v.b), k = keyOf(v), line = `“${v.t}” ${ref} (WEB)`;
    const a = b.dataset.a;
    if (a === 'save') { const ex = store.st.saved.find((s) => s.key === k); if (ex) store.st.saved = store.st.saved.filter((s) => s !== ex); else store.st.saved.unshift({ key: k, ref, text: v.t, collections: ['Favorites'], saved: new Date().toISOString() }); store.write(); b.setAttribute('aria-pressed', !ex); toast(ex ? 'Removed from Favorites' : 'Saved to Favorites'); }
    else if (a === 'copy') { try { await navigator.clipboard.writeText(line); toast('Copied'); } catch { toast('Copy is not available here'); } }
    else if (a === 'share') share({ title: ref, text: line, url: BRAND.siteUrl });
    else if (a === 'img') openStudio({ text: v.t, ref, tr: 'WEB' });
    else if (a === 'mem') { const id = 'c-' + k.split(',')[0]; if (!store.st.memory.custom.find((x) => x.id === id)) { store.st.memory.custom.push({ id, ref, text: v.t }); store.write(); celebrate(); toast('Added to Scripture memory'); } else toast('Already in your memory verses'); b.setAttribute('aria-pressed', 'true'); }
    else if (a === 'ctx') openReader({ chapters: [{ usfm: v.u, name: P.BOOKNAME[v.u], ch: v.c }], startV: v.a, title: `${P.BOOKNAME[v.u]} ${v.c}` });
  };
}
