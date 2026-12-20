// Public landing page: introduces REFINED52 and invites women in.
import { BRAND, PHASES } from '../config.js';
import { store } from '../core/store.js';
import { verseText } from '../core/bible.js';
import { esc, icon, paintIcons, share, sheet, sheetHead } from '../core/ui.js';

// Hero: the FORGED52 sunrise photo, toned rose and gold ("the refiner's fire", Malachi 3:3). Credits in the README.
const HERO = `<img src="assets/hero-forge.webp" width="1008" height="832" alt="Morning light breaking gold and rose through the clouds" fetchpriority="high" decoding="async">`;

export async function render(root) {
  const from = (new URLSearchParams(location.search).get('from') || '').replace(/[^A-Za-z .'-]/g, '').slice(0, 20);
  const returning = store.st.onboarded || store.done.size;
  const verses = [['PRO', 31, 25, 26, 'Proverbs 31:25–26'], ['MAL', 3, 3, 3, 'Malachi 3:3'], ['MAT', 11, 28, 29, 'Matthew 11:28–29'], ['PSA', 46, 10, 10, 'Psalm 46:10']];
  root.innerHTML = `<div class="landing">
  <nav class="land-nav" aria-label="Site"><a class="brandmark" href="#welcome"><b>REFINED<span>52</span></b></a><a class="btn sm ${returning ? 'primary' : ''}" href="${returning ? '#today' : '#start'}">${returning ? 'Open app' : 'Get started'}</a></nav>
  <header class="land-hero">
    <div>
      ${from ? `<div class="badge accent" style="margin-bottom:16px">${icon('flag')} ${esc(from)} invited you to take the challenge</div>` : ''}
      <div class="eyebrow">${esc(BRAND.parent)} · A 52-week discipleship journey for women</div>
      <h1 style="margin-top:12px">Faith.<br>Grace.<br><em>Sisterhood.</em></h1>
      <p class="lead" style="margin-top:16px;font-size:1.15rem">Show up. Slow down. Walk with Christ. ${esc(BRAND.heroSupport)}</p>
      <div class="row-btns" style="margin-top:26px"><a class="btn primary" href="#start">${icon('sparkles')} Begin the journey</a><button class="btn" type="button" id="lInvite">${icon('user-plus')} Invite a friend</button></div>
      <p class="faint" style="margin-top:14px">Free. No ads. No account needed to begin.</p>
    </div>
    <div class="forge-art">${HERO}</div>
  </header>

  <section class="land-sec"><div class="big3"><div><b>52</b><span>Weeks</span></div><div><b>66</b><span>Books</span></div><div><b>1</b><span>Commitment</span></div></div>
    <p class="lead" style="margin:26px auto 0;text-align:center">${esc(BRAND.secondary)}</p></section>

  <section class="land-sec"><div class="eyebrow">More than a reading plan</div><h2 class="h1" style="margin-top:8px">Everything you need to grow, in the life you already have</h2>
    <div class="feat" style="margin-top:24px">${[
      ['book-open', 'The whole Bible', 'Read every book in 52 weeks, topical or chronological, with context for every chapter.'],
      ['sparkles', 'Real-life discipleship', 'A weekly theme, devotional and one small step: for marriage, motherhood, friendships, work and the overwhelmed days in between.'],
      ['users', 'Sisterhood', 'Private circles of 2–12 women. Opt-in check-ins, shared prayer, encouragement. No comparison, no rankings.'],
      ['hand-heart', 'Prayer and journaling', 'Guided prayers, a private journal, prayer requests and a record of answered prayer.'],
      ['brain', 'Scripture memory', 'One verse a week with spaced repetition. A few minutes a day.'],
      ['clipboard-list', 'For churches and groups', 'Circle Leader guides for every week: discussion, prayer and a next step, ready to print for Bible study or a moms’ group.'],
    ].map(([ic, t, d]) => `<div class="card">${icon(ic)}<div class="h3" style="margin-top:10px">${t}</div><p class="muted" style="margin-top:6px">${d}</p></div>`).join('')}</div></section>

  <section class="land-sec"><div class="eyebrow">The 52-week journey</div><h2 class="h1" style="margin-top:8px">Twelve phases. One woman, refined.</h2>
    <div class="feat" style="margin-top:20px">${PHASES.map((p) => `<div class="card tight flat"><div class="faint">Weeks ${p.weeks[0]}–${p.weeks[1]}</div><div class="h3">${esc(p.name)}</div><p class="faint" style="margin-top:4px">${esc(p.theme)}</p></div>`).join('')}</div></section>

  <section class="land-sec" id="lShotsSec" hidden><div class="eyebrow">Inside the app</div><div class="shots" style="margin-top:16px" id="lShots"></div></section>

  <section class="land-sec"><div class="eyebrow">Our foundation</div><div class="feat" style="margin-top:18px" id="lVerses">${verses.map(([, , , , r]) => `<div class="card flat"><p class="serif muted" data-v="${r}">…</p><div class="faint" style="margin-top:8px">${r} (WEB)</div></div>`).join('')}</div></section>

  <section class="land-sec"><div class="eyebrow">The mission</div><h2 class="h1" style="margin-top:8px">Refined by the Word.<br>Held by sisters.<br>Made new in Christ.</h2>
    <p class="lead" style="margin-top:14px">We exist to help women be rooted in Scripture and devoted to Jesus Christ: wives who encourage, mothers who are patient and present, friends who are faithful, women at peace in the overwhelm, secure in who God says they are, strong in prayer, connected to sisters and ready to share the hope they have. Single, married, mom or not yet: there is a place for you here.</p>
    <p class="muted" style="margin-top:12px">${esc(BRAND.grace)} ${BRAND.philosophy.map(esc).join(' ')}</p></section>

  <section class="land-sec"><div class="eyebrow">Women’s ministries and small groups</div><h2 class="h2" style="margin-top:8px">Read it together</h2><p class="lead" style="margin-top:10px">Use the weekly Circle Leader guide for a 45-minute Bible study, moms’ group or coffee with a few friends. Pair it with FORGED52, the men’s edition, and couples read the same Bible on the same day. Free for every church and group.</p><a class="btn" href="#start" style="margin-top:16px">${icon('users')} Get started</a></section>

  <section class="land-sec faq"><div class="eyebrow">Questions</div><h2 class="h2" style="margin:8px 0 12px">Frequently asked</h2>${[
    ['Does it cost anything?', 'No. REFINED52 is free, with no ads and no subscriptions.'],
    ['Do I need an account?', 'No. Start reading right away. Your progress is saved on your device, and nothing you write leaves your phone unless you choose to share it.'],
    ['Which Bible translation?', 'The NLT is used where Tyndale’s public NLT service allows (until January 1, 2027). The World English Bible, a public-domain modern translation, is built in and works offline. An audio Bible will be added once a licensed NLT recording is available.'],
    ['How long does it take each day?', 'About 15 minutes of Scripture, or about 25 minutes for the full routine. Everything beyond Scripture is optional. On the days with a baby on your hip, read one chapter and pray one sentence. That counts.'],
    ['Can my husband do it with me?', 'Yes. FORGED52 is the men’s edition at ' + BRAND.sisterUrl.replace('https://', '') + '. Both follow the same reading plan, so you read the same chapters on the same day and can talk about them at dinner.'],
    ['What if I miss days?', 'Nothing is lost. Resume where you left off, catch up gradually, or pick a new start date. Grace, not guilt.'],
    ['Who sees my journal and prayers?', 'Only you. If you join a circle, it can see whether you read today, and only if you choose to share that. Shared prayer requests are only the ones you post to your circle.'],
    ['Is the devotional content reviewed?', 'Scripture is the authority. The devotional and study content was drafted for REFINED52 and is marked as a draft until reviewed by pastors. Test everything by the Word.'],
  ].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>

  <section class="land-sec"><div class="eyebrow">Install</div><h2 class="h2" style="margin-top:8px">Put it on your Home Screen</h2>
    <div class="feat" style="margin-top:16px"><div class="card flat"><div class="h3">iPhone</div><p class="muted" style="margin-top:6px">Open this page in Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.</p></div><div class="card flat"><div class="h3">Android</div><p class="muted" style="margin-top:6px">Open in Chrome, tap the menu, then <b>Install app</b> or <b>Add to Home screen</b>.</p></div><div class="card flat"><div class="h3">Computer</div><p class="muted" style="margin-top:6px">Use it in any browser, or click the install icon in the address bar.</p></div></div>
    <div class="row-btns" style="margin-top:24px"><a class="btn primary" href="#start">${icon('sparkles')} Begin the journey</a></div></section>
  <footer class="land-sec faint" style="text-align:center">${esc(BRAND.program)} · ${esc(BRAND.org)}<br>${esc(BRAND.tagline)}<br><span style="font-size:.75rem">Hero photo: “Orange sunrise over mountains” by Renee Grayson, <a class="link" href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener">CC BY 2.0</a>, via <a class="link" href="https://commons.wikimedia.org/wiki/File:Orange_sunrise_over_mountains.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>, mirrored and color graded.</span></footer>
  </div>`;
  paintIcons(root);
  root.querySelector('#lInvite').onclick = inviteSheet;
  for (const [u, c, a, b, r] of verses) verseText(u, c, a, b).then((t) => { const el = root.querySelector(`[data-v="${r}"]`); if (el) el.textContent = t; }).catch(() => {});
  fetch('assets/screens/list.json').then((r) => r.ok ? r.json() : []).then((list) => { if (!list.length) return; root.querySelector('#lShots').innerHTML = list.map((s) => `<img src="assets/screens/${s.file}" alt="${esc(s.alt)}" loading="lazy" width="440" height="952">`).join(''); root.querySelector('#lShotsSec').hidden = false; }).catch(() => {});
}

export function inviteSheet() {
  const s = sheet(`${sheetHead('Invite a friend', 'Two are better than one')}<p class="muted">She’ll see your name at the top of the page.</p><label class="label" for="ivName" style="margin-top:12px">Your first name</label><input class="input" id="ivName" maxlength="20" value="${esc(store.name)}" autocomplete="given-name"><button class="btn primary block" type="button" id="ivGo" style="margin-top:14px">${icon('send')} Send the invite</button>`, { label: 'Invite a friend' });
  s.el.querySelector('#ivGo').onclick = async () => { const n = s.el.querySelector('#ivName').value.trim().replace(/[^A-Za-z .'-]/g, ''); if (n) { store.name = n; store.write(); }
    await share({ title: BRAND.program, text: `${n ? n + ' here. ' : ''}I'm taking the ${BRAND.program} challenge: the whole Bible in 52 weeks, growing in faith with other women. Join me?`, url: `${BRAND.siteUrl}/${n ? '?from=' + encodeURIComponent(n) : ''}#welcome` }); s.close(); };
}
