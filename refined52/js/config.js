// REFINED52: central branding, feature flags and service configuration.
// Rename the whole app by editing BRAND. Nothing else hard-codes these strings.

export const BRAND = {
  parent: 'REFINED',
  program: 'REFINED52',
  programShort: '52',
  tagline: 'Faith. Grace. Sisterhood.',
  taglineLines: ['Faith.', 'Grace.', 'Sisterhood.'],
  promise: 'Refined by the Word. Held by sisters. Made new in Christ.',
  messages: ['Faith is built daily.', 'You are held, not hurried.', 'Come sit at his feet.', 'Strength and dignity.', 'You were never meant to carry it alone.', 'Refined by the Word.', 'Show up. Slow down. Walk with Christ.'],
  secondary: 'Don’t just spend a year reading the Bible. Spend a year letting God refine the woman you are.',
  heroHeadline: 'God’s Word. Your life. A deeper faith.',
  heroSupport: 'Become a woman rooted in Scripture, at rest in Christ, loving her family well and surrounded by sisters who build her up.',
  philosophy: ['Conviction without condemnation.', 'Devotion without perfectionism.'],
  grace: 'We are not earning God’s love through spiritual accomplishments. We grow because of his grace, and there is grace for the days we miss.',
  org: 'Zeeland Fabrication',
  siteUrl: 'https://refined52.pages.dev',
  logo: 'assets/logo.webp',
  icon: 'assets/icon.png',
  leaderTitle: 'Circle Leader',
  sister: 'FORGED52',          // the men's program this one is paired with
  sisterUrl: 'https://forged52.pages.dev',
};

// Programs: REFINED52 is the women's program, the sister of FORGED52 (the men's). Same week, phase and curriculum shape.
export const PROGRAMS = [
  { id: 'refined52', name: 'REFINED52', subtitle: 'Bible-in-a-year discipleship for women', weeks: 52, plans: ['topical', 'chrono'], curriculum: 'data/curriculum.json', flagship: true },
];

export const FLAGS = {
  // Curriculum and study content were drafted for this app and have not yet been reviewed by a pastor.
  // While false, every devotional, article and guide is labeled as a draft for review.
  contentReviewed: false,
  // Tyndale's public NLT API ends January 1, 2027. After that the reader falls back to the bundled WEB.
  // Licensed translations come from API.Bible through the "bible" edge function (key stays server-side).
  apiBible: true,
  nltEnabled: true,
  // Tyndale's old public NLT service: used only as a backup until it shuts off on January 1, 2027.
  legacyNlt: Date.now() < Date.parse('2027-01-01T00:00:00Z'),
  // Audio Bible: off until a licensed NLT recording is available. The WEB narration code stays in place
  // (reader.js, bible.js audioUrl) and returns when this is true.
  audioEnabled: false,
  // Cloud (sync, circles, shared prayer, push): off until REFINED52 has its own Supabase project, so women's
  // circles and reminders never mix with FORGED52's. Everything else works on the device. See README.
  cloud: false,
  aiAssistant: false, // Ask REFINED: set true only after the "ask" edge function is deployed with its key (README). Never client keys.
};

export const SUPABASE = {
  url: 'https://tfqirxldqhlylhcmbovq.supabase.co',
  // Public anon key: safe in the browser. Access is enforced by row-level security on the server.
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmcWlyeGxkcWhseWxoY21ib3ZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MzcyODEsImV4cCI6MjExMTQxMzI4MX0.cYtIa2Qv3gy1KRf_NGY5K962T_zabI5xheNVUeQ5rA0',
};
export const VAPID_PUBLIC = 'BGuzpTkorxKPCsEqmY2NrRVR_O8D71apDDz2drohd_ZoPORh-UZR8dWUiS7xVA-dhDNhboSj5xOhgfSFJjWP06g';

export const PHASES = [
  { n: 1, name: 'The Foundation', weeks: [1, 4], theme: 'Identity in Christ, grace, surrender and faith: who you are before what you do' },
  { n: 2, name: 'The Refining', weeks: [5, 8], theme: 'Sin, repentance, shame, the heart and being made new' },
  { n: 3, name: 'At His Feet', weeks: [9, 12], theme: 'Prayer, Scripture, stillness and rhythms that actually fit a full life' },
  { n: 4, name: 'The Wife', weeks: [13, 16], theme: 'Marriage, respect, encouragement, communication and loving an imperfect husband' },
  { n: 5, name: 'The Mother', weeks: [17, 20], theme: 'Motherhood, patience, presence, mom guilt and faith at home' },
  { n: 6, name: 'The Overwhelmed', weeks: [21, 24], theme: 'Anxiety, overstimulation, weariness, rest and peace in the middle of it' },
  { n: 7, name: 'The Inner Life', weeks: [25, 28], theme: 'Worth, comparison, body image, emotions, the tongue and the battle of the mind' },
  { n: 8, name: 'The Servant', weeks: [29, 32], theme: 'Humility, forgiveness, hospitality and serving without losing yourself' },
  { n: 9, name: 'The Sister', weeks: [33, 36], theme: 'Friendship, loneliness, encouragement and women who sharpen each other' },
  { n: 10, name: 'The Woman of Wisdom', weeks: [37, 40], theme: 'Proverbs 31, wisdom, work, money, the home and godly influence' },
  { n: 11, name: 'The Witness', weeks: [41, 44], theme: 'Your story, courage, hope and sharing Jesus where you already are' },
  { n: 12, name: 'The Legacy', weeks: [45, 52], theme: 'Seasons, suffering, perseverance, the next generation and eternity' },
];
export const phaseOf = (w) => PHASES.find((p) => w >= p.weeks[0] && w <= p.weeks[1]) || PHASES[0];

export const FOCUS_AREAS = ['Marriage', 'Motherhood', 'Prayer', 'Biblical understanding', 'Anxiety and overwhelm', 'Rest and peace', 'Worth and identity', 'Friendship and sisterhood', 'Work and the home', 'Spiritual discipline'];

export const THEMES = [
  { id: 'carbon', name: 'Velvet', note: 'Dark' },
  { id: 'daylight', name: 'Linen', note: 'Light' },
  { id: 'venom', name: 'Sage', note: 'Green' },
  { id: 'contrast', name: 'High contrast', note: 'Accessible' },
];

export const NOTIFY_CATEGORIES = [
  { id: 'reading', name: 'Daily reading' },
  { id: 'memory', name: 'Weekly memory verse' },
  { id: 'prayer', name: 'Prayer reminder' },
  { id: 'mission', name: 'Weekly mission' },
  { id: 'encourage', name: 'Sisterhood encouragement' },
  { id: 'meeting', name: 'Circle meeting reminders' },
  { id: 'discussion', name: 'New circle discussion' },
  { id: 'prayers', name: 'Shared prayer requests' },
];

// Bible translations. API ones load online (never stored on the device); WEB is bundled for offline use.
export const TRANSLATIONS = [
  { id: 'nlt', abbr: 'NLT', name: 'New Living Translation', apiId: 'd6e14a625393b4da-01',
    notice: 'Scripture quotations are taken from the Holy Bible, New Living Translation, copyright © 1996, 2004, 2015 by Tyndale House Foundation. Used by permission of Tyndale House Publishers, Carol Stream, Illinois 60188. All rights reserved.' },
  { id: 'csb', abbr: 'CSB', name: 'Christian Standard Bible', apiId: 'a556c5305ee15c3f-01',
    notice: 'Scripture quotations marked CSB have been taken from the Christian Standard Bible®, Copyright © 2017 by Holman Bible Publishers. Used by permission. Christian Standard Bible® and CSB® are federally registered trademarks of Holman Bible Publishers.' },
  { id: 'niv', abbr: 'NIV', name: 'New International Version', apiId: '78a9f6124f344018-01',
    notice: 'Scripture quotations taken from The Holy Bible, New International Version® NIV®. Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc.™ Used by permission. All rights reserved worldwide.' },
  { id: 'web', abbr: 'WEB', name: 'World English Bible', notice: 'World English Bible (public domain).' },
];
export const trById = (id) => TRANSLATIONS.find((t) => t.id === id) || TRANSLATIONS[0];
