// Daily content for the Today screen: hero photos, verse of the day, daily missions and check-in support.
// Scripture is referenced by location only; the exact WEB text is looked up from the bundled Bible at runtime,
// so nothing here can alter or invent Scripture. tests/daily.test.mjs checks that every reference exists.

// Hero photos (assets/hero), toned rose and gold for REFINED52. Each is credited as its license requires; credits are shown in Profile > About.
export const HEROES = [
  { file: 'sunrise.webp', alt: 'Orange sunrise over a mountain ridge', credit: 'Renee Grayson', license: 'CC BY 2.0', src: 'https://commons.wikimedia.org/wiki/File:Orange_sunrise_over_mountains.jpg' },
  { file: 'lake.webp', alt: 'A blue mountain lake below green ridges', credit: 'Vyacheslav Argenberg', license: 'CC BY 4.0', src: 'https://commons.wikimedia.org/wiki/File:Zagedan_Ridge,_Zagedan_Valley,_Caucasus_Mountains,_Karachay-Cherkessia.jpg' },
  { file: 'forge.webp', alt: 'Morning light breaking gold and rose through the clouds', credit: 'Renee Grayson', license: 'CC BY 2.0', src: 'https://commons.wikimedia.org/wiki/File:Orange_sunrise_over_mountains.jpg' },
  { file: 'summit.webp', alt: 'Dawn light behind a snowy summit', credit: 'Yellowstone National Park', license: 'Public domain', src: 'https://commons.wikimedia.org/wiki/File:Sunrise_over_Sheep_Mountain.jpg' },
  { file: 'valley.webp', alt: 'A river running through a green mountain valley', credit: 'Vyacheslav Argenberg', license: 'CC BY 4.0', src: 'https://commons.wikimedia.org/wiki/File:Argun_River_Valley,_Georgia.jpg' },
  { file: 'word.webp', alt: 'An open Bible with a pen', credit: 'Ryk Neethling', license: 'CC BY 2.0', src: 'https://commons.wikimedia.org/wiki/File:Open_Bible_with_pen_(4543060842).jpg' },
];

// Short hero verses: [USFM book, chapter, verse from, verse to, display reference]
export const HERO_VERSES = [
  ['LAM', 3, 22, 23, 'Lamentations 3:22–23'], ['ISA', 40, 29, 31, 'Isaiah 40:29–31'], ['JOS', 1, 9, 9, 'Joshua 1:9'], ['PSA', 46, 1, 1, 'Psalm 46:1'],
  ['PSA', 23, 1, 3, 'Psalm 23:1–3'], ['PSA', 119, 105, 105, 'Psalm 119:105'], ['2CO', 5, 17, 17, '2 Corinthians 5:17'], ['PRO', 3, 5, 6, 'Proverbs 3:5–6'],
  ['MIC', 6, 8, 8, 'Micah 6:8'], ['PSA', 27, 1, 1, 'Psalm 27:1'], ['GAL', 6, 9, 9, 'Galatians 6:9'], ['ISA', 41, 10, 10, 'Isaiah 41:10'],
  ['ZEP', 3, 17, 17, 'Zephaniah 3:17'], ['ROM', 8, 28, 28, 'Romans 8:28'], ['PRO', 31, 25, 25, 'Proverbs 31:25'],
];

// Verse of the day: memorable verses across Scripture
export const VOTD = [
  ['JHN', 3, 16, 16, 'John 3:16'], ['ROM', 12, 2, 2, 'Romans 12:2'], ['PRO', 27, 17, 17, 'Proverbs 27:17'], ['JAS', 1, 22, 22, 'James 1:22'],
  ['EPH', 5, 25, 25, 'Ephesians 5:25'], ['EPH', 6, 4, 4, 'Ephesians 6:4'], ['COL', 3, 23, 24, 'Colossians 3:23–24'], ['PHP', 4, 6, 7, 'Philippians 4:6–7'],
  ['MAT', 6, 33, 33, 'Matthew 6:33'], ['GAL', 2, 20, 20, 'Galatians 2:20'], ['2TI', 1, 7, 7, '2 Timothy 1:7'], ['HEB', 12, 1, 2, 'Hebrews 12:1–2'],
  ['PSA', 1, 1, 3, 'Psalm 1:1–3'], ['1CO', 10, 13, 13, '1 Corinthians 10:13'], ['MRK', 10, 45, 45, 'Mark 10:45'], ['PSA', 51, 10, 10, 'Psalm 51:10'],
  ['ROM', 5, 8, 8, 'Romans 5:8'], ['1PE', 5, 6, 7, '1 Peter 5:6–7'], ['DEU', 6, 6, 7, 'Deuteronomy 6:6–7'], ['PRO', 4, 23, 23, 'Proverbs 4:23'],
  ['JHN', 15, 5, 5, 'John 15:5'], ['EPH', 2, 10, 10, 'Ephesians 2:10'], ['HEB', 4, 16, 16, 'Hebrews 4:16'], ['JOS', 24, 15, 15, 'Joshua 24:15'],
  ['ISA', 26, 3, 3, 'Isaiah 26:3'], ['MAT', 11, 28, 30, 'Matthew 11:28–30'], ['1JN', 1, 9, 9, '1 John 1:9'], ['PSA', 23, 1, 3, 'Psalm 23:1–3'],
  ['ROM', 8, 1, 1, 'Romans 8:1'], ['2CO', 12, 9, 9, '2 Corinthians 12:9'], ['PSA', 37, 4, 5, 'Psalm 37:4–5'],
];

// Daily missions: small, optional acts of obedience, each tied to a passage. [category, text, USFM ref, display ref]
export const MISSIONS = [
  ['marriage', 'Pray for your husband today, by name, for something specific he is carrying.', 'COL.1.9', 'Colossians 1:9'],
  ['sisterhood', 'Send a short message to encourage a woman you know is struggling.', 'HEB.3.13', 'Hebrews 3:13'],
  ['faith', 'Spend ten quiet minutes alone with God. No phone, no agenda, just listen and pray.', 'MRK.1.35', 'Mark 1:35'],
  ['character', 'Apologize to someone you have wronged, without excuses.', 'MAT.5.23-24', 'Matthew 5:23–24'],
  ['motherhood', 'Read a short passage of Scripture with your children, or tell them a Bible story.', 'DEU.6.6-7', 'Deuteronomy 6:6–7'],
  ['rest', 'Take a fifteen-minute quiet break today. No noise, no phone. Ask for help to make it happen.', 'MRK.6.31', 'Mark 6:31'],
  ['faith', 'Name one area of your life you have been holding back from God, and surrender it to him in prayer.', 'ROM.12.1', 'Romans 12:1'],
  ['work', 'Do your hardest task first today, and do it as work for the Lord.', 'COL.3.23', 'Colossians 3:23'],
  ['character', 'Go the whole day without complaining. When you feel like it, give thanks instead.', 'PHP.2.14-15', 'Philippians 2:14–15'],
  ['marriage', 'Ask your husband, “How can I pray for you this week?” and then do it.', 'GAL.6.2', 'Galatians 6:2'],
  ['sisterhood', 'Thank a woman who has shaped your faith. Tell her specifically what she did.', 'PHP.1.3', 'Philippians 1:3'],
  ['marriage', 'Tell your husband one specific thing you’re proud of him for.', '1TH.5.11', '1 Thessalonians 5:11'],
  ['faith', 'Memorize one verse today and say it out loud three times before bed.', 'PSA.119.11', 'Psalm 119:11'],
  ['character', 'Before you speak in a tense moment, pause and listen first.', 'JAS.1.19', 'James 1:19'],
  ['motherhood', 'Give each of your children ten minutes of undivided attention, phone in another room.', 'PSA.127.3', 'Psalm 127:3'],
  ['outreach', 'Pray by name for someone in your life who does not know Jesus.', '1TI.2.1-4', '1 Timothy 2:1–4'],
  ['marriage', 'Next time you share something hard with your husband, tell him first what you need: “Just listen” or “Help me fix it.”', 'PRO.20.5', 'Proverbs 20:5'],
  ['character', 'Refuse to repeat anything negative about someone who isn’t there, all day.', 'PRO.16.28', 'Proverbs 16:28'],
  ['rest', 'Go to bed thirty minutes earlier tonight, and thank God for sleep as a gift.', 'PSA.127.2', 'Psalm 127:2'],
  ['faith', 'Turn off the screen an hour early tonight and spend part of it in prayer.', 'PSA.4.4', 'Psalm 4:4'],
  ['sisterhood', 'Tell a trusted friend one real struggle and ask her to pray with you.', 'JAS.5.16', 'James 5:16'],
  ['worth', 'Each time you criticize yourself today, stop and thank God for one way he made you.', 'PSA.139.14', 'Psalm 139:14'],
  ['character', 'Forgive someone in your heart today, and pray for them by name.', 'EPH.4.32', 'Ephesians 4:32'],
  ['motherhood', 'Pray a blessing over your children before they sleep.', 'NUM.6.24-26', 'Numbers 6:24–26'],
  ['motherhood', 'If you lost your temper with your kids today, go back and say, “I was wrong. Will you forgive me?”', 'COL.3.13', 'Colossians 3:13'],
  ['outreach', 'Do one practical act of kindness for a neighbor or a tired mom.', 'LUK.10.36-37', 'Luke 10:36–37'],
  ['faith', 'Write down three ways God has been faithful to you this year.', 'PSA.103.2', 'Psalm 103:2'],
  ['marriage', 'Do one thing for your husband today that makes his life easier, without being asked.', 'PHP.2.3-4', 'Philippians 2:3–4'],
  ['worth', 'Mute or unfollow one account that makes you feel “less than.”', 'PRO.4.23', 'Proverbs 4:23'],
  ['sisterhood', 'Invite a friend to read the Bible with you this week.', 'ECC.4.9-10', 'Ecclesiastes 4:9–10'],
  ['outreach', 'Give something away that you do not need to someone who does.', '2CO.9.7', '2 Corinthians 9:7'],
  ['rest', 'Write down everything on your plate. Hand each item to God, and pick the one thing that’s yours today.', '1PE.5.7', '1 Peter 5:7'],
  ['work', 'Write tomorrow’s top three tasks on paper tonight, before you go to bed.', 'HAB.2.2', 'Habakkuk 2:2'],
  ['worth', 'Say one honest “no” today, kindly and without over-explaining.', 'MAT.5.37', 'Matthew 5:37'],
  ['outreach', 'Invite someone over this week. Keep it simple on purpose.', 'ROM.12.13', 'Romans 12:13'],
];
export const MISSION_COLOR = { marriage: 'marriage', motherhood: 'father', sisterhood: 'bro', faith: 'word', character: 'forge', work: 'lead', rest: 'pray', worth: 'lead', outreach: 'pray' };
// Missions for the user's season of life: a woman who isn't married or has no kids at home doesn't get those missions.
export const missionsFor = (season = {}) => MISSIONS.filter((m) => (m[0] !== 'marriage' || season.married !== false) && (m[0] !== 'motherhood' || season.kids !== false));

// Daily check-in. Private. Scripture and a short prayer, never a diagnosis, and never "more faith" as the fix.
export const MOODS = [
  { id: 'peaceful', name: 'Peaceful', icon: 'sun', refs: [['PSA', 4, 8, 8, 'Psalm 4:8'], ['JHN', 14, 27, 27, 'John 14:27']], prayer: 'Thank you, Father, for your peace today. Help me carry it to the people around me.' },
  { id: 'grateful', name: 'Grateful', icon: 'heart', refs: [['PSA', 103, 1, 2, 'Psalm 103:1–2'], ['1TH', 5, 16, 18, '1 Thessalonians 5:16–18']], prayer: 'Lord, every good thing is from you. Keep me thankful, and make me generous with what you have given.' },
  { id: 'motivated', name: 'Motivated', icon: 'zap', refs: [['COL', 3, 23, 24, 'Colossians 3:23–24'], ['1CO', 15, 58, 58, '1 Corinthians 15:58']], prayer: 'Lord, thank you for the strength I have today. Direct it toward what matters to you, not just to me.' },
  { id: 'struggling', name: 'Struggling', icon: 'cloud-rain', refs: [['PSA', 34, 18, 18, 'Psalm 34:18'], ['2CO', 12, 9, 9, '2 Corinthians 12:9']], prayer: 'Father, today is hard. I do not have to pretend with you. Meet me here, and give me what I need for this one day.' },
  { id: 'anxious', name: 'Anxious', icon: 'wind', refs: [['PHP', 4, 6, 7, 'Philippians 4:6–7'], ['1PE', 5, 6, 7, '1 Peter 5:6–7']], prayer: 'Lord, I hand you what is weighing on me: (name it). Guard my heart and mind, and help me take the next right step.' },
  { id: 'overwhelmed', name: 'Overwhelmed', icon: 'waves', refs: [['MAT', 11, 28, 30, 'Matthew 11:28–30'], ['PSA', 61, 2, 2, 'Psalm 61:2']], prayer: 'Jesus, you invite the weary to come to you. I am coming. Show me what to put down and what to carry today.' },
  { id: 'distant', name: 'Spiritually distant', icon: 'compass', refs: [['JAS', 4, 8, 8, 'James 4:8'], ['PSA', 42, 11, 11, 'Psalm 42:11']], prayer: 'God, I feel far from you. Thank you that your love does not depend on my feelings. Draw me near again.' },
];
export const CHECKIN_NOTE = 'Your check-in stays on this device and in your private backup. Feelings are not a measure of your faith. If you are struggling for more than a few days, talk with someone you trust, your pastor or a counselor. In the US, call or text 988 any time if you are in crisis.';

// Pick an item for a date so it is stable all day and changes at local midnight
export const pick = (list, date = new Date(), salt = 0) => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const k = Math.round((d - new Date(2024, 0, 1)) / 864e5) + salt;
  return list[((k % list.length) + list.length) % list.length];
};
