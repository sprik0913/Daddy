// DAILY DEVOTIONAL: a short, original devotional for each day's reading (title, key verse, a few paragraphs,
// a prayer), each one built on one of the 50 foundational topics (content/devo/topics.txt). Keyed by the reading exactly as written in the plan. The key verse shows in the reader's chosen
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

export function devoHTML(e, { eyebrow = 'Today’s devotional' } = {}) {
  return `<div class="dv-k">${icon('flame')} ${esc(eyebrow)}</div>
    ${e.tn ? `<div class="dv-tags"><span class="dv-issue">${esc(e.tn)}</span></div>` : ''}
    <h2 class="dv-t">${esc(e.title)}</h2>
    <figure class="dv-v"><blockquote data-dv-text>${esc(e.verse.t)}</blockquote><figcaption data-dv-ref>${esc(e.verse.label)} · WEB</figcaption></figure>
    <div class="dv-b">${e.p.map((x) => `<p>${esc(x)}</p>`).join('')}</div>
    ${e.out ? `<div class="dv-out"><div class="dv-ok">${icon(e.fight ? 'door-open' : 'footprints')} ${e.fight ? 'The way out' : 'Live it today'}</div><ol>${e.out.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      ${e.fight || e.help ? `<button class="link dv-help" type="button" data-dv-help>${icon('life-buoy')} ${e.fight ? 'Need help getting out?' : 'Need someone to talk to?'} You're not alone.</button>` : ''}</div>` : ''}
    <p class="dv-pr">${esc(e.prayer)}</p>
    ${FLAGS.contentReviewed ? '' : '<p class="faint" style="margin-top:12px;font-size:.8rem">Original REFINED52 devotional, a draft awaiting pastoral review. Scripture is the authority.</p>'}`;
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
export function mountDevo(el, e, opts) { if (!el || !e) return; el.innerHTML = devoHTML(e, opts); el.hidden = false; paintIcons(el); fillVerse(el, e); el.querySelector('[data-dv-help]')?.addEventListener('click', helpSheet); }

// Real help for women who are stuck or hurting. Shown from every devotional. Nothing here is tracked.
export function helpSheet() {
  sheet(`${sheetHead('You don’t have to fight alone', 'There is no condemnation for those who are in Christ Jesus. Romans 8:1')}
    <div class="list">
      <div class="li">${icon('users')}<span class="grow"><span class="t">Tell a trusted friend or your pastor</span><br><span class="s">Shame grows in hiding. Say it out loud to one safe person this week.</span></span></div>
      <div class="li">${icon('heart-handshake')}<span class="grow"><span class="t">See a Christian counselor</span><br><span class="s">For anxiety, depression, trauma, a hurting marriage, grief or anything you can’t carry alone. Ask your church for a referral.</span></span></div>
      <div class="li">${icon('baby')}<span class="grow"><span class="t">After a baby: call your doctor or 1-833-TLC-MAMA</span><br><span class="s">Postpartum depression and anxiety are common and treatable. The National Maternal Mental Health Hotline is free, confidential and open 24/7, call or text.</span></span></div>
      <a class="li" href="tel:18006624357">${icon('phone')}<span class="grow"><span class="t">Alcohol or drugs: 1-800-662-4357</span><br><span class="s">SAMHSA National Helpline. Free, confidential, 24/7.</span></span></a>
      <a class="li" href="tel:18004262537">${icon('phone')}<span class="grow"><span class="t">Gambling: 1-800-GAMBLER</span><br><span class="s">National Problem Gambling Helpline. Free and confidential.</span></span></a>
      <a class="li" href="tel:18007997233">${icon('phone')}<span class="grow"><span class="t">Not safe at home: 1-800-799-7233</span><br><span class="s">National Domestic Violence Hotline, 24/7, or text START to 88788. Submission never means staying in danger.</span></span></a>
      <a class="li" href="tel:988">${icon('phone')}<span class="grow"><span class="t">In crisis or thinking about suicide: 988</span><br><span class="s">Call or text the 988 Suicide & Crisis Lifeline, any time.</span></span></a>
    </div>
    <p class="faint" style="margin-top:12px">If you drink heavily every day, don’t stop suddenly on your own: alcohol withdrawal can be dangerous. Talk to a doctor first. If you or your children are in danger, call 911. US numbers shown.</p>
    <a class="btn cc block" href="#time" data-close style="margin-top:14px">${icon('wind')} Take it to God now</a>`, { label: 'Help' });
}
