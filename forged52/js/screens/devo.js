// DAILY DEVOTIONAL: a short, original devotional for each day's reading (title, key verse, a few paragraphs,
// a prayer). Keyed by the reading exactly as written in the plan. The key verse shows in the man's chosen
// translation when online (licensed text is fetched, never stored) and in the bundled WEB offline.
import { FLAGS } from '../config.js';
import { store } from '../core/store.js';
import { json, chapter } from '../core/bible.js';
import { P } from '../core/data.js';
import { esc, icon, paintIcons } from '../core/ui.js';

let cache = null;
export const loadDevo = async () => (cache ||= await json('data/devo.json'));
export async function devoFor(ref) { try { return (await loadDevo()).days[ref] || null; } catch { return null; } }

export function devoHTML(e, { eyebrow = 'Today’s devotional' } = {}) {
  return `<div class="dv-k">${icon('flame')} ${esc(eyebrow)}</div>
    <h2 class="dv-t">${esc(e.title)}</h2>
    <figure class="dv-v"><blockquote data-dv-text>${esc(e.verse.t)}</blockquote><figcaption data-dv-ref>${esc(e.verse.label)} · WEB</figcaption></figure>
    <div class="dv-b">${e.p.map((x) => `<p>${esc(x)}</p>`).join('')}</div>
    <p class="dv-pr">${esc(e.prayer)}</p>
    ${FLAGS.contentReviewed ? '' : '<p class="faint" style="margin-top:12px;font-size:.8rem">Original FORGED52 devotional, a draft awaiting pastoral review. Scripture is the authority.</p>'}`;
}
// swap the WEB key verse for the chosen translation when it can be fetched
export function fillVerse(root, e) {
  const v = e.verse; const pref = store.prefs.translation || 'nlt'; if (pref === 'web') return;
  chapter({ usfm: v.u, name: P.BOOKNAME[v.u], ch: v.c, v1: v.a, v2: v.b }, pref).then((r) => {
    if (!r || r.translation === 'WEB' || !r.verses.length) return;
    const t = root.querySelector('[data-dv-text]'), f = root.querySelector('[data-dv-ref]');
    if (t) t.textContent = r.verses.map((x) => x.t).join(' '); if (f) f.textContent = `${v.label} · ${r.translation}`;
  }).catch(() => {});
}
export function mountDevo(el, e, opts) { if (!el || !e) return; el.innerHTML = devoHTML(e, opts); el.hidden = false; paintIcons(el); fillVerse(el, e); }
