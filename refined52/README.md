# REFINED52

**Refined by the Word. Rooted in grace. Made new in Christ.**

REFINED52 is the women's edition of FORGED52: a free 52-week Bible discipleship app for women. It covers the whole Bible in 52 weeks, with a weekly theme, devotional, mission, prayer, Scripture memory and 7-day challenges. It speaks to being a godly wife, encouraging and supporting a husband, motherhood, patience, overwhelm and overstimulation, communication (including husbands who fix when you need them to listen), identity and worth, friendship, rest, and what the Bible says about women. There are no ads and no subscriptions, and no account is needed to begin. The name comes from Malachi 3:3: he will sit as a refiner and purifier of silver.

- **Live (production):** https://refined52.pages.dev, a Cloudflare Pages project (`refined52`). First deployed on 2026-12-21 as deployment `72721d62`; the plain-language update (no "sister" wording) is `991f157c`.
- **Men's edition:** FORGED52, https://forged52.pages.dev. Both follow the same reading plans, so couples read the same Bible on the same day.
- **Circles are off (`FLAGS.cloud = false`).** FORGED52's Supabase project holds men's crews, sync and push reminders. So women's circles never mix with the men's, the women's app does not sign in to it. Circles show "coming soon," reminders and device transfer are unavailable, and everything else works on the device. To turn circles on, create a separate Supabase project, apply `supabase/migrations/` and deploy the functions there, put its URL, anon key and VAPID key in `SUPABASE`/`VAPID_PUBLIC` in `js/config.js`, and set `FLAGS.cloud = true`.
- **Licensed translations** (NLT, CSB, NIV) are still fetched through the `bible` edge function on FORGED52's Supabase project. It returns Scripture text only and stores nothing about the user. A separate project can host the same function later.

### What changed from FORGED52

- **Brand:** REFINED52, "Faith. Grace. Strength." New palette: plum-black, rose gold and warm gold (Velvet), linen and berry (Linen), Sage and High contrast. Headlines are set in Playfair Display. New icons, wordmark and social card are in `assets/`.
- **Curriculum:** 52 new weeks in 12 phases: Foundation, Refining, At His Feet, The Wife, The Mother, The Overwhelmed, The Inner Life, The Servant, The Friend, Woman of Wisdom, Witness and Legacy. Every week has an alternate mission for single women and women without children.
- **Biblical womanhood** (Study): 27 topics, among them the wife, encouraging your husband, "when he fixes and you need him to listen," submission (with the main Christian views named and clear abuse caveats), intimacy, an unbelieving husband, motherhood, patience with kids, mom guilt, overwhelm and overstimulation, anxiety, rest, comparison, body image, emotions, the tongue, friendship, boundaries, Proverbs 31, work, singleness, loss, the praying woman and time with God.
- **Challenges:** Prayer Life, Love Your Husband, Mothering with Grace, Peace in the Overwhelm, Worth Not Comparison, Faithful Friendships, Understanding Grace (7 days each).
- **Daily:** 50 women's devotionals, daily recaps (108 chapters and 20 whole-day recaps), REFINE Track phase 1 (28 lessons), daily missions filtered by season of life, Morning Truth identity cards (66 cards in 11 decks), and secret-place questions.
- **Safety:** wherever submission or a hard marriage comes up, the app says plainly that Scripture never asks a woman to stay in danger. The help sheet includes 988, the National Domestic Violence Hotline (1-800-799-7233) and the National Maternal Mental Health Hotline (1-833-TLC-MAMA).
- **Kept for compatibility:** internal ids (`crew` routes, `brotherhood.js`, `forge.js`, `f52.*`/`forged.*` storage keys, `data-c` hooks, theme ids `carbon`/`daylight`/`venom`) are unchanged so the shared code stays easy to merge.

## Architecture

The app is plain HTML, CSS and ES modules. It has no build step or framework, so any static host works.

```
index.html              app shell (nav, main, fullscreen container, toast)
css/tokens.css          design tokens: colors per theme, type, spacing, radii
css/app.css             components and layouts (mobile first; sidebar at >= 960px)
js/config.js            BRAND, PROGRAMS, FLAGS, PHASES, THEMES, notification categories, public keys
js/app.js               hash router, theme, deep links (?plan&week&day sync, ?crew=CODE invites), boot
js/core/plan.js         pure reading-plan logic (unit tested)
js/core/store.js        local persistence + migration from the old app (unit tested)
js/core/bible.js        Scripture: bundled WEB, NLT API, reference lookup, keyword search, audio URLs
js/core/cloud.js        Supabase: anonymous auth, sync, crews, prayer, push, device transfer
js/core/data.js         loads plans, curriculum, recaps; helpers for the current day/week
js/core/ui.js           DOM helpers, sheets (dialogs), toasts, icons, share/download
js/screens/*.js         one module per screen, loaded on demand
data/*.json             compiled content (plans, curriculum, recaps, study, WEB text, audio index)
content/                editable sources for the curriculum, recaps and study center
tools/                  build scripts (curriculum, study, recaps, plan fixes, Cloudflare worker)
supabase/               migrations and edge functions
tests/                  unit tests (node:test) and a Playwright smoke test
```

### Routes

| Hash | Screen |
|---|---|
| `#welcome` | Public landing page (first visit) |
| `#start` | 7-step onboarding |
| `#today` | Daily dashboard: the Word, today's lesson, the Mission, the Prayer, Circle, Scripture memory, completion |
| `#journey`, `#week-N` | 12 phases and 52 weeks; each week's devotional, readings, questions, mission, discussion guide |
| `#study`, `#study-<section>[-<id>]` | Understand the Bible (66 book intros, timeline, covenants, prophecies, genres, places, background), Biblical manhood (20 topics), Hard questions (21), Prayer room (16 guides), Scripture library (22 topics), My library, Study assistant (not configured) |
| `#journey-catchup` | Catch-up center: every missed reading, read in any order |
| `#forge`, `#forge-<id>` | Challenges: 7 complete 7-day challenges |
| `#declare[-<id>]`, `#family`, `#reflect[-N]`, `#achievements` | Scripture declarations, family discipleship, weekly reflection, milestones |
| `#journal-prayer`, `#journal-sermon`, `#journal-answered` | Prayer journal by category, sermon notes, answered-prayer timeline |
| `#crew`, `#lead-N` | Circle (off until a backend exists) and the printable Circle Leader guide |
| `#profile`, `#journal`, `#memory`, `#word` | Profile and settings, private journal, Scripture memory, posting the weekly word |

The old app's links still work. `#challenge`, `#plan`, `#join` and `#why` redirect, and so does `?plan=topical&week=28&day=7`.

## Branding

Every product name, tagline and hero line lives in `BRAND` in `js/config.js`. To rename the app, change it there. Programs are listed in `PROGRAMS`; REFINED52 is the women's program. A future program reuses the same week, phase and curriculum shape.

## Design system: Velvet

Warm and elegant: plum-black surfaces, Playfair Display headlines, rose-toned photography, rose gold for actions and progress, warm gold for streaks and challenges. Colors live in `css/tokens.css`; the component layer is at the end of `css/app.css`.

| Token | Velvet (dark, default) | Linen (light) | Use |
|---|---|---|---|
| `--bg` | `#161015` | linen | Background |
| `--accent` | `#F0B4A6` rose gold (ink `#2A0F14`) | `#7A2E45` berry | Primary actions, progress, completed |
| `--flame` | `#E9C48A` warm gold | `#A8681C` | Streaks, challenges, consistency |

- **Type:** Playfair Display for headlines and numbers; Inter for body and Scripture.
- **Themes:** Velvet (id `carbon`, default), Linen (`daylight`), Sage (`venom`), High contrast. The ids are FORGED52's so stored preferences keep working.
- **Photography:** the FORGED52 hero photos, duotoned plum to cream (`assets/hero/`); `hero-forge.webp` and `hero/forge.webp` are Renee Grayson's sunrise mirrored and graded rose and gold as a "refiner's fire". Credits: Renee Grayson (CC BY 2.0), Vyacheslav Argenberg (CC BY 4.0, two photos), Yellowstone National Park (public domain), Ryk Neethling (CC BY 2.0), via Wikimedia Commons. The landing page footer carries the hero credit line.

## Data and migration (nothing is lost)

- **Legacy keys:** the old app stored progress in `localStorage` keys `f52.*`. These keys are still read and written, so rolling back to the old site keeps working.
- **Backup snapshot:** on first launch, every `f52.*` key is copied into `forged.backup.v0` before anything else happens.
- **New state:** journal entries, highlights, notes, saved verses, memory progress and preferences live in `forged.state` (schema v1).
- **Journal:** daily journal lines from the old app (`f52.j.N`) become journal entries, and the original keys stay in place.
- **Backup and restore:** Profile → Backup exports everything as JSON. Restore is additive, and it saves `forged.backup.beforeImport` first.
- **Cloud copy:** the app signs in anonymously and keeps a private copy in Supabase `progress.data`, protected by row-level security. Device transfer codes move it to a new phone.
- **Database backup:** before the schema changes, the database was backed up outside the repo. Migration `002` only adds columns and tables; nothing was dropped.

## Scripture and licensing

- **World English Bible (WEB):** public domain and bundled in `data/web.json` (from TehShrike/world-english-bible). It is used offline, in the Study library and for memory verses.
- **NLT, CSB, NIV:** licensed through **API.Bible** (Tyndale's permissions office directed us there). The `bible` edge function holds the key (Supabase secret `API_BIBLE_KEY`, or `API_Bible_Key`) and returns passages with each publisher's copyright; the app shows the notice, sends API.Bible's anonymous FUMS usage report, and never stores the text on the device (saved verses and memory cards keep WEB text). Bible IDs are in `TRANSLATIONS` in `js/config.js`. Tyndale's old public NLT API is only a backup until it closes on January 1, 2027.
- **Landing hero photo:** "Orange sunrise over mountains" by Renee Grayson, CC BY 2.0, via Wikimedia Commons (mirrored and color-graded). The credit line is in the landing page footer.
- **Audio:** turned off (`FLAGS.audioEnabled = false`) until a licensed NLT recording is available. The WEB narration (Winfred W. Henson, public domain, ebible.org) is still wired up and returns if the flag is set to true.
- **No text changes:** Scripture text is never edited. Memory and library verses are copied exactly, and a unit test checks every memory verse against the WEB.

## New content (draft, awaiting pastoral review)

- `content/forge.txt` → `data/forge.json` (`python3 tools/build_forge.py`): 7 complete 7-day challenges (prayer, loving your husband, mothering, peace in the overwhelm, worth, friendship, grace). Each day has a WEB passage (exact text attached at build time), devotional, question, action step and prayer. No prosperity teaching. Longer 14/21/30-day challenges are not written yet and are not shown.
- `js/core/daily.js`: hero verses, 31 verses of the day, 31 daily missions with references, check-in Scripture and prayers (private; never treats struggle as a lack of faith; points to 988 and trusted people).
- `js/core/growthdata.js`: declarations (Scripture shown verbatim, personal declarations labeled "Based on …"), family devotionals for each phase with questions for three age groups, bedtime prayers, traditions, conversation starters, weekly reflection questions.
- `content/study/prayer.txt`: 24 guided prayers, adding morning, evening, spiritual warfare, gratitude, repentance, forgiveness, wisdom and surrender.
- `tools/build_forge.py` validates every reference in `daily.js` and `growthdata.js` too.

## Content review status

The 52-week curriculum (`content/curriculum/`), chapter recaps (`content/*.txt`) and the study center (`content/study/`) were drafted for REFINED52 (adapted from FORGED52). They are **marked as drafts awaiting pastoral review** in the app. To mark them reviewed, set `FLAGS.contentReviewed = true`. Where Christians disagree, as with some hard questions, the main views are named rather than one being presented as the only one.

To rebuild the content after editing:

```
python3 tools/build_curriculum.py   # data/curriculum.json (+ reminders weekly table); validates memory refs
python3 tools/build_study.py        # data/study.json; validates every reference against the WEB
python3 tools/build_recap.py        # data/recap.json; checks all 1,189 chapters
```

### Reading plan corrections

The plans came from the original app. Tests showed that Topical skipped 41 chapters and Chronological skipped 34, including 1–3 John and all of Revelation.

The cause was bare book names like "Ruth" being read as chapter 1 only, plus three typos. `tools/fix_plans.py` documents the corrections. No day numbers moved, so existing progress is unaffected. Both plans now read all 1,189 chapters, and `tests/plan.test.mjs` checks this.

## Backend (Supabase)

- **Project:** none yet for REFINED52 (circles are off). The code is shared with FORGED52, whose project is `tfqirxldqhlylhcmbovq`; REFINED52 only calls its `bible` function. A women's project would use the same migrations and functions.
- **Migrations:** in `supabase/migrations/` and applied in order. `001_initial.sql` covers profiles, progress, crews, nudges, push, words and transfer codes. `002_forged_brotherhood.sql` adds the app data column, crew details and meetings, posts, prayer requests, `crew_status` with opt-in sharing, and notification preferences.
- **Edge functions:**
  - `api`: transfer codes, nudges, `crew_notify`, `delete_account`, the weekly word and test pushes.
  - `reminders`: runs hourly through pg_cron with the `x-cron-key` header. It sends daily reading, Sunday memory and mission, evening prayer and crew meeting reminders, each only if that device turned the category on.
- **Secrets:** `VAPID_PUBLIC`, `VAPID_PRIVATE`, `ADMIN_KEY` (leader posting key) and `CRON_KEY`. They live only in Supabase function secrets.
- **Keys in the app:** the browser holds only the public anon key and the public VAPID key (`js/config.js`). Both are designed to be public, and row-level security enforces access.

Deploy a function:

```
curl -X POST "https://api.supabase.com/v1/projects/<ref>/functions/deploy?slug=api" \
  -H "Authorization: Bearer <management token>" \
  -F 'metadata={"entrypoint_path":"index.ts","name":"api","verify_jwt":false}' -F file=@supabase/functions/api/index.ts
```

### Privacy rules built in

- Journals, personal prayers, notes and reading history are never shared.
- Circle members see only a member's name and, if she opts in, whether he read today and how many days this week.
- Prayer requests are visible only when posted to a crew.
- Crew notifications never include the text itself.
- There are no leaderboards or streak rankings, and missed days are never shown to others.

## Deploying to Cloudflare Pages

```
python3 tools/build_worker.py . /tmp/_worker.js        # packs assets/ css/ js/ data/ + root files (about 1.8 MB gzipped; the free limit is 3 MB)
curl -X POST "https://api.cloudflare.com/client/v4/accounts/<account>/pages/projects/refined52/deployments" \
  -H "Authorization: Bearer <token>" -F manifest={} -F branch=preview -F "_worker.js=@/tmp/_worker.js;type=application/javascript+module"
```

- `branch=preview` makes a preview deployment. `branch=main` replaces production.
- Bump `VERSION` in `sw.js` on each release so installed apps pick up the new files.

## Tests

```
node --test tests/*.test.mjs             # 21 unit tests: plans, every weekday/DST/month/year, catch-up, streaks, daily content refs, Forge text exactness, migration
python3 -m http.server 8765 & node tests/e2e.mjs test-results   # Playwright smoke test
```

The smoke test opens every screen at 390, 768 and 1280 px as a returning week-28 user with old-app data. It fails on any page error, console error, horizontal scroll or failed render. It also checks that the old journal entry and theme survived, opens the reader, and walks a new visitor from the landing page through onboarding to Today. Live services (Supabase, NLT, audio) are blocked so the run is repeatable.

## Ask REFINED (AI study assistant)

Built but **not live**: the app shows "Not available yet" until it is configured, and never shows simulated answers.

- Server: `supabase/functions/ask/index.ts` (official Anthropic SDK, Claude Opus 5.5, structured output). The model returns Scripture as references only; the app displays the exact WEB text for each reference and drops any that do not exist. Answers separate direct teaching from interpretation and name differing Christian views.
- Limits: signed-in (anonymous) users, 20 questions a day, logged in `ask_log` without the question text.
- To enable: (1) add `ANTHROPIC_API_KEY` as a Supabase function secret, (2) apply `supabase/migrations/003_ask_log.sql`, (3) deploy the `ask` function (same command as `api`, with `verify_jwt` false; it checks the user itself), (4) have a pastor review the system prompt, (5) set `FLAGS.aiAssistant = true` in `js/config.js` and redeploy.

## Known limitations

- **NLT:** ends January 1, 2027 unless Tyndale licenses continued use.
- **Cross-references, word studies, character studies:** not included; they need a dataset (Treasury of Scripture Knowledge and Strong's are public domain and could be added).
- **Activity calendar:** daily activity is recorded from 2026-11-29 on. Earlier progress counts in totals but has no dates, so it is not drawn on the calendar.
- **Prayer reminders:** a reminder date shows the request at the top of Today on that day; it does not send a separate push.
- **Study assistant:** designed but **not active**. It needs a server-side AI provider behind a Supabase edge function, never a key in the browser, plus content guardrails. The Study tab says so plainly.
- **iPhone notifications:** only work after the app is added to the Home Screen (an iOS 16.4+ requirement).
- **Accounts:** anonymous. Moving to a new device uses a 15-minute transfer code; there is no email sign-in yet, because Supabase's free tier does not allow custom email templates.
- **Offline:** the app works offline after the first visit. NLT text, narration audio and crew features need a connection.
- **Accessibility:** the target is WCAG 2.2 AA: semantic landmarks, labels, focus states, reduced motion, large text and a high-contrast theme. It has not yet had an audit with a screen reader on real devices.

## Integrations needing credentials or licensing

| Integration | Status | Needed |
|---|---|---|
| NLT text | Public API until 2027-01-01 | Tyndale license for continued or commercial use |
| NLT audio | Not included | Tyndale/Hosanna license |
| Cross-references | Not included | A licensed dataset (for example, Treasury of Scripture Knowledge, which is public domain, or a licensed one) |
| AI study assistant | Off | AI provider API key stored as a Supabase secret, plus pastoral review of prompts |
| Email sign-in | Not used | Supabase paid tier or custom SMTP for magic-link templates |
| Push notifications | Working (VAPID) | Nothing more |
