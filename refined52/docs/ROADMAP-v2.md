> Inherited from FORGED52, the men's edition this app was copied from. It describes the shared code base; for what is specific to REFINED52, see the README.

# FORGED52 Version 2.0: audit and roadmap

*Forged by the Word. Led by the Spirit. Transformed by Christ.*

This document audits FORGED52 against the Version 2.0 brief and lays out the plan. Every phase is built, tested and reviewed before it goes live. Nothing working is removed, and no one's progress is reset.

## The direction: transformation, not performance

> FORGED52 exists to make disciples of Jesus Christ: men rooted in Scripture, led by the Holy Spirit, devoted to prayer, surrendered in obedience, and faithful in their homes, workplaces and communities.

A man could finish every streak, mission and challenge and still never surrender his life to Christ. So time with Jesus is now the centerpiece, and the tools serve it.

- **Time with God (built).** Today opens with six daily practices: *Be still* (a 2–10 minute silence timer), *Get into the Word* (today's reading, read slowly with context, God and me questions), *Worship* (an attribute of God, a verse, a psalm to pray), *Pray honestly* (private, with prompts like anger, fear, sin, marriage and kids), *Listen* (silence again, the day's hard question, and how to test what you sense against Scripture) and *Obey* (surrender, confess, confront, make it right or obey: one specific step today).
- **Uncomfortable questions (built).** A daily question for conviction, not condemnation ("Do you love Jesus, or what Jesus can do for you?").
- **Guided practices (built).** Silence and solitude, listening prayer, discernment, repentance, praying Scripture, deep worship, biblical fasting (with health cautions), surrender, intercession and recognizing the Holy Spirit. Each one teaches that silence doesn't always bring a feeling, and that not every thought is God's voice.
- **Stats moved to Profile (built).** Streaks, statistics and milestones live in Profile, framed as what you did, not who you are.
- **Brotherhood conversations (built).** A weekly accountability conversation in Crew, built for a phone call or a table, not the app: struggling, hiding, your wife, obedience, prayer and where you need a brother. It's never stored or shared.
- **The 52-week journey (mapped).** Weeks 1–4 Who Jesus really is · 5–8 Salvation, grace and repentance · 9–12 The Holy Spirit · 13–16 Prayer, worship and intimacy with God · 17–20 Sin, temptation and spiritual warfare · 21–24 Surrender, obedience and suffering · 25–28 Biblical marriage · 29–32 Biblical fatherhood · 33–36 Work, wealth and stewardship · 37–40 Humility, character and integrity · 41–44 Brotherhood and accountability · 45–48 Evangelism and making disciples · 49–52 Living fully for the Kingdom. Weeks 1–4 are written in the deep format (whole-Bible thread, straight talk, be still, respond); the rest are written ahead, four weeks at a time.

The measure of success: men put their phones down, open their Bibles, get on their knees and seek God.

## Guiding decisions

- **Two tracks, side by side.** The Bible-in-a-year plans (topical and chronological) stay exactly as they are. The new **FORGE Track** is a separate 52-week discipleship curriculum. It moves forward when a man finishes a lesson, not by the calendar, so he is never "behind" and nobody's current week or themes are disrupted.
- **The FORGE Method** shapes every daily lesson: **Focus** (a short passage), **Observe** (context and explanation), **Reflect** (honest questions and a private journal), **Go deeper** (teaching, the connection to Jesus, cross-references) and **Execute** (a mission and a prayer).
- **Draft until reviewed.** All new teaching shows a "draft awaiting pastoral review" note until a pastor signs off (`FLAGS.contentReviewed`).
- **Licensed Scripture.** NLT, CSB and NIV come through API.Bible; WEB is bundled for offline use. Licensed text is never stored on the device.

## Audit: where FORGED52 stands

| Area in the brief | Status | Notes |
|---|---|---|
| Both full-Bible reading plans | Done | All 1,189 chapters, tested, with a catch-up center |
| Licensed translations | Done | NLT, CSB and NIV through API.Bible; WEB offline |
| Daily discipleship content tied to Scripture | **Phase 1 done** | FORGE Track Phase 1 (weeks 1–4, 28 lessons) written; weeks 5–52 to write |
| Revised 13-phase curriculum | Structure done | Phases defined in `tools/build_track.py`; content phase by phase |
| Morning routine | Done | Morning Forge: identity cards, Forge Mode, 74 cards in 11 decks |
| Evening routine | To build | Phase 4 |
| Private prayer journal, answered prayer | Done | Categories, reminders, updates, timeline |
| Scripture memory | Done | Spaced repetition, weekly verse, custom verses |
| Guided challenges | Done | 7 complete 7-day challenges |
| Hard Questions | Partial | 21 articles; expand with "uncompromised" topics in Phase 3 |
| School of Prayer | Partial | 24 guided prayers; needs teaching lessons (how to pray) |
| Holy Spirit Academy | To build | Phase 3 |
| Kingdom Business Academy | Partial | Business and Money identity decks; needs lesson series |
| The Battle Within | Partial | Temptation challenge and decks; needs a series on lust, pornography, addiction, anger and pride with outside-help resources |
| Lead Your Home | Partial | Family page with devotionals by phase; needs children's lessons, marriage challenges, mission statement builder |
| Brotherhood | Done | Private crews, prayer, posts, Point Man printable guide |
| Monthly self-examination | To build | Phase 4 |
| Learning paths | To build | Phase 4 (husband, father, entrepreneur, new believer) |
| Search across studies | To build | Bible search exists; study search in Phase 4 |
| Cross-references | Partial | Hand-picked per lesson; a full public-domain set (Treasury of Scripture Knowledge) in Phase 4 |
| Decluttered Today | **Done** | Scripture, the FORGE lesson and prayer come first; stats moved to the bottom |
| Clear gospel invitation | To build | "Know Jesus" page (proposed earlier, waiting on wording approval) |

### Known issues and risks

- **Content volume.** The remaining 48 weeks of the FORGE Track are about 336 lessons. Plan: write in 4-week batches, one batch per review cycle.
- **Pastoral review.** The biggest bottleneck. A reviewer checking one batch a week keeps pace.
- **Sensitive topics.** The Battle Within (pornography, addiction) and some Hard Questions need extra review and links to real help (counseling, accountability tools, crisis lines).
- **Activity history** before November 29, 2026 has no dates; totals still count it.

## Roadmap

### Phase 1: foundation (done)
- Audit and roadmap (this document)
- FORGE Track structure, 13 phases, FORGE Method lesson layout
- FORGE Track Phase 1, "The Foundation": weeks 1–4, 28 lessons
  - Week 1: Who Is Jesus?
  - Week 2: The Gospel
  - Week 3: Your New Identity
  - Week 4: Following Jesus
- Decluttered Today; FORGE lesson card on Today, Journey and Study

### Phase 2: the track, batch by batch
Write and review the remaining phases of the FORGE Track, four weeks at a time:
Knowing God, Walking in the Spirit, The Secret Place, The Refining, The Husband, The Father, The Kingdom Builder, The Warrior, The Servant, The Brother, The Witness, The Legacy.

### Phase 3: academies
- **Holy Spirit Academy:** the Trinity, who the Spirit is, gifts, fruit, guidance, conviction versus condemnation, spiritual warfare, baptism in the Spirit (with the major views explained fairly), a Spirit-led life
- **School of Prayer:** how to pray (to the Father, through the Son, in the Spirit), praying Scripture, intercession, listening, fasting, unanswered prayer, worship
- **Kingdom Business Academy:** a Christ-centered business, honest wealth, pricing and profit, leading employees, hard customers, failure and hardship, debt and generosity, ambition versus greed, family-business-faith balance
- **The Battle Within:** pride, anger, lust, pornography, addiction, lukewarm faith, with practical steps and outside help
- **Hard Questions, uncompromised:** more difficult passages and personal questions, each with Scripture, context, views and application

### Phase 4: life and community
- Lead Your Home: children's lessons, weekly marriage challenges, prayers for wife and kids, family mission statement
- Evening routine and monthly self-examination
- Learning paths: husband, father, entrepreneur, new believer
- Printable men's group studies from the FORGE Track
- Search across all studies; full cross-reference set
- "Know Jesus" gospel invitation page

## Biblical standards (applied to every phase)

Scripture is the final authority. Salvation is by grace, not accomplishment; obedience responds to grace. Strength comes with humility and love. Financial success is not a measure of faith, and no content promises wealth for faith or giving. Teaching is kept separate from interpretation, and where faithful Christians differ, the main views are named fairly. Private journals, confessions and prayers stay private.
