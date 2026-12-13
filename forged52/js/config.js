// Central branding, feature flags and service configuration.
// Rename the whole app by editing BRAND. Nothing else hard-codes these strings.

export const BRAND = {
  parent: 'FORGED',
  program: 'FORGED52',
  programShort: '52',
  tagline: 'Faith. Discipline. Brotherhood.',
  taglineLines: ['Faith.', 'Discipline.', 'Brotherhood.'],
  promise: 'Forged by the Word. Strengthened by brothers. Transformed by Christ.',
  messages: ['Faith is built daily.', 'Built through Christ.', 'Enter the Forge.', 'Strength through Scripture.', 'Never walk alone.', 'Forged by the Word.', 'Show up. Stay disciplined. Walk with Christ.'],
  secondary: 'Don’t just spend a year reading the Bible. Spend a year letting God change the man you are.',
  heroHeadline: 'God’s Word. Your life. A deeper faith.',
  heroSupport: 'Become a man rooted in Scripture, devoted to Christ, intentional with his family and surrounded by brothers who sharpen him.',
  philosophy: ['Conviction without condemnation.', 'Discipline without legalism.'],
  grace: 'We are not earning salvation through spiritual accomplishments. We grow in discipleship because of God’s grace.',
  org: 'Zeeland Fabrication',
  siteUrl: 'https://forged52.pages.dev',
  logo: 'assets/logo.webp',
  icon: 'assets/icon.png',
  leaderTitle: 'Point Man',
};

// Programs: FORGED52 is the flagship. Future programs plug in with the same shape.
export const PROGRAMS = [
  { id: 'forged52', name: 'FORGED52', subtitle: 'Bible-in-a-year discipleship', weeks: 52, plans: ['topical', 'chrono'], curriculum: 'data/curriculum.json', flagship: true },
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
  aiAssistant: false, // Ask FORGED: set true only after the "ask" edge function is deployed with its key (README). Never client keys.
};

export const SUPABASE = {
  url: 'https://tfqirxldqhlylhcmbovq.supabase.co',
  // Public anon key: safe in the browser. Access is enforced by row-level security on the server.
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmcWlyeGxkcWhseWxoY21ib3ZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MzcyODEsImV4cCI6MjExMTQxMzI4MX0.cYtIa2Qv3gy1KRf_NGY5K962T_zabI5xheNVUeQ5rA0',
};
export const VAPID_PUBLIC = 'BGuzpTkorxKPCsEqmY2NrRVR_O8D71apDDz2drohd_ZoPORh-UZR8dWUiS7xVA-dhDNhboSj5xOhgfSFJjWP06g';

export const PHASES = [
  { n: 1, name: 'The Foundation', weeks: [1, 4], theme: 'Identity in Christ, salvation, grace, surrender and faith' },
  { n: 2, name: 'The Refining', weeks: [5, 8], theme: 'Sin, temptation, repentance, obedience and character' },
  { n: 3, name: 'The Discipline', weeks: [9, 12], theme: 'Prayer, Scripture, fasting and spiritual habits' },
  { n: 4, name: 'The Husband', weeks: [13, 16], theme: 'Marriage, sacrificial love, faithfulness, communication and serving your spouse' },
  { n: 5, name: 'The Father', weeks: [17, 20], theme: 'Biblical parenting, patience, presence, instruction and generational legacy' },
  { n: 6, name: 'The Steward', weeks: [21, 24], theme: 'Finances, generosity, work, responsibility and stewardship' },
  { n: 7, name: 'The Warrior', weeks: [25, 28], theme: 'Spiritual warfare, courage, perseverance and resisting temptation' },
  { n: 8, name: 'The Servant', weeks: [29, 32], theme: 'Humility, forgiveness, compassion and serving others' },
  { n: 9, name: 'The Brother', weeks: [33, 36], theme: 'Christian friendship, accountability, encouragement and community' },
  { n: 10, name: 'The Leader', weeks: [37, 40], theme: 'Wisdom, integrity, biblical leadership and responsibility' },
  { n: 11, name: 'The Witness', weeks: [41, 44], theme: 'Sharing the gospel, testimony, evangelism and living out your faith' },
  { n: 12, name: 'The Legacy', weeks: [45, 52], theme: 'Purpose, perseverance, discipleship, eternity and generational impact' },
];
export const phaseOf = (w) => PHASES.find((p) => w >= p.weeks[0] && w <= p.weeks[1]) || PHASES[0];

export const FOCUS_AREAS = ['Marriage', 'Fatherhood', 'Prayer', 'Biblical understanding', 'Leadership', 'Financial stewardship', 'Business and work', 'Spiritual discipline', 'Overcoming temptation', 'Brotherhood'];

export const THEMES = [
  { id: 'carbon', name: 'Carbon', note: 'Dark' },
  { id: 'daylight', name: 'Daylight', note: 'Light' },
  { id: 'venom', name: 'Venom', note: 'Green' },
  { id: 'contrast', name: 'High contrast', note: 'Accessible' },
];

export const NOTIFY_CATEGORIES = [
  { id: 'reading', name: 'Daily reading' },
  { id: 'memory', name: 'Weekly memory verse' },
  { id: 'prayer', name: 'Prayer reminder' },
  { id: 'mission', name: 'Weekly mission' },
  { id: 'encourage', name: 'Brotherhood encouragement' },
  { id: 'meeting', name: 'Crew meeting reminders' },
  { id: 'discussion', name: 'New crew discussion' },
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
