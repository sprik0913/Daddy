// DAILY DEVOTIONAL: a short, original devotional for each day's reading (title, key verse, a few paragraphs,
// a prayer), each one built on one of the 50 foundational topics (content/devo/topics.txt). Keyed by the reading exactly as written in the plan. The key verse shows in the man's chosen
// translation when online (licensed text is fetched, never stored) and in the bundled WEB offline.
import { FLAGS } from '../config.js';
import { store } from '../core/store.js';
import { json, chapter } from '../core/bible.js';
import { P } from '../core/data.js';
import { esc, icon, paintIcons, sheet, sheetHead } from '../core/ui.js';

let cache = null;
export const loadDevo = async () => (cache ||= await json('data/devo.json'));
export async function devoFor(ref) {
  try { const d = await loadDevo(), e = d.days[ref]; return e ? { ...e, tn: d.topics?.[e.topic]?.[1] || '' } : null; } catch { return null; }
}

const doneKey = (e) => `f52.dvdone.${e.title}`;
const getDone = (e) => { try { return JSON.parse(localStorage.getItem(doneKey(e)) || '[]'); } catch { return []; } };
export function devoHTML(e, { eyebrow = 'Today’s devotional' } = {}) {
  const done = getDone(e);
  return `<div class="dv2">
    <div class="dv-top"><span class="dv-k">${icon('flame')} ${esc(eyebrow)}</span>${e.tn ? `<span class="dv-issue">${esc(e.tn)}</span>` : ''}</div>
    ${e.hook ? `<p class="dv-hook">${esc(e.hook)}</p>` : ''}
    <h2 class="dv-t"><span>${esc(e.title)}</span></h2>
    <figure class="dv-v"><span class="dv-v-tag">${icon('book-open')} The Word</span><blockquote data-dv-text>${esc(e.verse.t)}</blockquote><figcaption data-dv-ref>${esc(e.verse.label)} · WEB</figcaption></figure>
    <div class="dv-b">${e.p.map((x, i) => `<p${i === 0 ? ' class="dv-first"' : ''}>${esc(x)}</p>`).join('')}</div>
    ${e.line ? `<blockquote class="dv-line"><span aria-hidden="true">“</span>${esc(e.line)}</blockquote>` : ''}
    ${e.out ? `<div class="dv-out"><div class="dv-ok">${icon(e.fight ? 'door-open' : 'footprints')} ${e.fight ? 'The way out' : 'Live it today'}<span class="dv-count" data-dv-count>${done.length}/${e.out.length}</span></div><div class="dv-steps">${e.out.map((x, i) => `<button type="button" class="dv-step${done.includes(i) ? ' on' : ''}" data-dv-step="${i}" aria-pressed="${done.includes(i)}"><span class="dv-box">${icon('check')}</span><span class="dv-n">${i + 1}</span><span class="grow">${esc(x)}</span></button>`).join('')}</div>
      ${e.fight || e.help ? `<button class="link dv-help" type="button" data-dv-help>${icon('life-buoy')} ${e.fight ? 'Need help getting out?' : 'Need someone to talk to?'} You're not alone.</button>` : ''}</div>` : ''}
    ${e.push ? `<div class="dv-push"><div class="dv-pk">${icon('zap')} The challenge</div><p>${esc(e.push)}</p></div>` : ''}
    ${e.more ? `<button class="dv-more" type="button" data-dv-more><span class="grow"><span class="dv-mk">Hungry for more?</span><b>Read ${esc(e.more.label)}</b><span class="faint">${esc(e.more.why)}</span></span>${icon('arrow-right')}</button>` : ''}
    <div class="dv-pr"><span class="dv-pr-k">${icon('hand')} Pray it</span><p>${esc(e.prayer)}</p></div>
    ${FLAGS.contentReviewed ? '' : '<p class="faint" style="margin-top:12px;font-size:.8rem">Original FORGED52 devotional, a draft awaiting pastoral review. Scripture is the authority.</p>'}
  </div>`;
}
function wireSteps(el, e) {
  el.querySelectorAll('[data-dv-step]').forEach((b) => b.onclick = () => {
    const i = +b.dataset.dvStep; let d = getDone(e); d = d.includes(i) ? d.filter((q) => q !== i) : [...d, i];
    try { localStorage.setItem(doneKey(e), JSON.stringify(d)); } catch {}
    b.classList.toggle('on', d.includes(i)); b.setAttribute('aria-pressed', d.includes(i));
    const c = el.querySelector('[data-dv-count]'); if (c) c.textContent = `${d.length}/${e.out.length}`;
    if (d.length === e.out.length) { el.querySelector('.dv-out')?.classList.add('all'); navigator.vibrate?.(30); }
  });
  if (getDone(e).length === e.out?.length) el.querySelector('.dv-out')?.classList.add('all');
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
export function mountDevo(el, e, opts) { if (!el || !e) return; el.innerHTML = devoHTML(e, opts); el.hidden = false; paintIcons(el); fillVerse(el, e); wireSteps(el, e); el.querySelector('[data-dv-help]')?.addEventListener('click', helpSheet); el.querySelector('[data-dv-more]')?.addEventListener('click', () => { const m = e.more; import('./reader.js').then((R) => R.openReader({ chapters: [{ usfm: m.u, name: P.BOOKNAME[m.u], ch: m.c }], startV: m.a, title: `${P.BOOKNAME[m.u]} ${m.c}` })); }); }

// Real help for men who are stuck. Shown from every devotional. Nothing here is tracked.
export function helpSheet() {
  sheet(`${sheetHead('You don’t have to fight alone', 'There is no condemnation for those who are in Christ Jesus. Romans 8:1')}
    <div class="list">
      <div class="li">${icon('users')}<span class="grow"><span class="t">Tell a brother or your pastor</span><br><span class="s">Secrets are where addiction lives. Say it out loud to one safe man this week.</span></span></div>
      <div class="li">${icon('heart-handshake')}<span class="grow"><span class="t">See a Christian counselor</span><br><span class="s">For porn, affairs, anger, trauma and marriage. Ask your church for a referral.</span></span></div>
      <a class="li" href="tel:18006624357">${icon('phone')}<span class="grow"><span class="t">Alcohol or drugs: 1-800-662-4357</span><br><span class="s">SAMHSA National Helpline. Free, confidential, 24/7.</span></span></a>
      <a class="li" href="tel:18004262537">${icon('phone')}<span class="grow"><span class="t">Gambling: 1-800-GAMBLER</span><br><span class="s">National Problem Gambling Helpline. Free and confidential.</span></span></a>
      <a class="li" href="tel:988">${icon('phone')}<span class="grow"><span class="t">In crisis or thinking about suicide: 988</span><br><span class="s">Call or text the 988 Suicide & Crisis Lifeline, any time.</span></span></a>
    </div>
    <p class="faint" style="margin-top:12px">If you drink heavily every day, don’t stop suddenly on your own: alcohol withdrawal can be dangerous. Talk to a doctor first. If anyone is in danger at home, call 911. US numbers shown.</p>
    <a class="btn cc block" href="#time" data-close style="margin-top:14px">${icon('wind')} Take it to God now</a>`, { label: 'Help' });
}
