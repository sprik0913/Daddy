// Daily content for the Today screen: hero photos, verse of the day, daily missions and check-in support.
// Scripture is referenced by location only; the exact WEB text is looked up from the bundled Bible at runtime,
// so nothing here can alter or invent Scripture. tests/daily.test.mjs checks that every reference exists.

// Hero photos (assets/hero). Each is credited as its license requires; credits are shown in Profile > About.
export const HEROES = [
  { file: 'sunrise.webp', alt: 'Orange sunrise over a mountain ridge', credit: 'Renee Grayson', license: 'CC BY 2.0', src: 'https://commons.wikimedia.org/wiki/File:Orange_sunrise_over_mountains.jpg' },
  { file: 'lake.webp', alt: 'A blue mountain lake below green ridges', credit: 'Vyacheslav Argenberg', license: 'CC BY 4.0', src: 'https://commons.wikimedia.org/wiki/File:Zagedan_Ridge,_Zagedan_Valley,_Caucasus_Mountains,_Karachay-Cherkessia.jpg' },
  { file: 'forge.webp', alt: "A blacksmith's hammer over glowing iron", credit: 'Jorge Royan', license: 'CC BY-SA 3.0', src: "https://commons.wikimedia.org/wiki/File:Vintage_smith's_workshop_-_0172.jpg" },
  { file: 'summit.webp', alt: 'Dawn light behind a snowy summit', credit: 'Yellowstone National Park', license: 'Public domain', src: 'https://commons.wikimedia.org/wiki/File:Sunrise_over_Sheep_Mountain.jpg' },
  { file: 'valley.webp', alt: 'A river running through a green mountain valley', credit: 'Vyacheslav Argenberg', license: 'CC BY 4.0', src: 'https://commons.wikimedia.org/wiki/File:Argun_River_Valley,_Georgia.jpg' },
  { file: 'word.webp', alt: 'An open Bible with a pen', credit: 'Ryk Neethling', license: 'CC BY 2.0', src: 'https://commons.wikimedia.org/wiki/File:Open_Bible_with_pen_(4543060842).jpg' },
];

// Short hero verses: [USFM book, chapter, verse from, verse to, display reference]
export const HERO_VERSES = [
  ['LAM', 3, 22, 23, 'Lamentations 3:22–23'], ['ISA', 40, 29, 31, 'Isaiah 40:29–31'], ['JOS', 1, 9, 9, 'Joshua 1:9'], ['PSA', 46, 1, 1, 'Psalm 46:1'],
  ['PSA', 23, 1, 3, 'Psalm 23:1–3'], ['PSA', 119, 105, 105, 'Psalm 119:105'], ['2CO', 5, 17, 17, '2 Corinthians 5:17'], ['PRO', 3, 5, 6, 'Proverbs 3:5–6'],
  ['MIC', 6, 8, 8, 'Micah 6:8'], ['PSA', 27, 1, 1, 'Psalm 27:1'], ['GAL', 6, 9, 9, 'Galatians 6:9'], ['ISA', 41, 10, 10, 'Isaiah 41:10'],
  ['1CO', 16, 13, 14, '1 Corinthians 16:13–14'], ['ROM', 8, 28, 28, 'Romans 8:28'],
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
  ['marriage', 'Pray intentionally for your wife today, by name, for something specific she is carrying.', 'EPH.5.25', 'Ephesians 5:25'],
  ['brotherhood', 'Send a short message to encourage a man you know is struggling.', 'HEB.3.13', 'Hebrews 3:13'],
  ['faith', 'Spend ten quiet minutes alone with God. No phone, no agenda, just listen and pray.', 'MRK.1.35', 'Mark 1:35'],
  ['character', 'Apologize to someone you have wronged, without excuses.', 'MAT.5.23-24', 'Matthew 5:23–24'],
  ['fatherhood', 'Read a short passage of Scripture with your children, or tell them a Bible story.', 'DEU.6.6-7', 'Deuteronomy 6:6–7'],
  ['stewardship', 'Practice generosity today without telling anyone about it.', 'MAT.6.3-4', 'Matthew 6:3–4'],
  ['faith', 'Name one area of your life you have been holding back from God, and surrender it to him in prayer.', 'ROM.12.1', 'Romans 12:1'],
  ['work', 'Do your hardest task first today, and do it as work for the Lord.', 'COL.3.23', 'Colossians 3:23'],
  ['character', 'Go the whole day without complaining. When you feel like it, give thanks instead.', 'PHP.2.14-15', 'Philippians 2:14–15'],
  ['marriage', 'Ask your wife, “How can I pray for you this week?” and then do it.', 'GAL.6.2', 'Galatians 6:2'],
  ['brotherhood', 'Thank a man who has shaped your faith. Tell him specifically what he did.', 'PHP.1.3', 'Philippians 1:3'],
  ['leadership', 'Serve someone under your leadership in a way that costs you something.', 'MRK.10.43-45', 'Mark 10:43–45'],
  ['faith', 'Memorize one verse today and say it out loud three times before bed.', 'PSA.119.11', 'Psalm 119:11'],
  ['character', 'Before you speak in a tense moment, pause and listen first.', 'JAS.1.19', 'James 1:19'],
  ['fatherhood', 'Give each of your children ten minutes of undivided attention.', 'PSA.127.3', 'Psalm 127:3'],
  ['outreach', 'Pray by name for someone in your life who does not know Jesus.', '1TI.2.1-4', '1 Timothy 2:1–4'],
  ['marriage', 'Write your wife a short note telling her one thing you admire about her.', 'PRO.31.28-29', 'Proverbs 31:28–29'],
  ['character', 'Tell the whole truth today, even in small things where a shortcut would be easy.', 'EPH.4.25', 'Ephesians 4:25'],
  ['stewardship', 'Review your spending this week and thank God for his provision.', 'PHP.4.11-13', 'Philippians 4:11–13'],
  ['faith', 'Turn off the screen an hour early tonight and spend part of it in prayer.', 'PSA.4.4', 'Psalm 4:4'],
  ['brotherhood', 'Confess a struggle to a trusted brother and ask him to pray with you.', 'JAS.5.16', 'James 5:16'],
  ['work', 'Encourage a coworker publicly for good work.', '1TH.5.11', '1 Thessalonians 5:11'],
  ['character', 'Forgive someone in your heart today, and pray for them by name.', 'EPH.4.32', 'Ephesians 4:32'],
  ['fatherhood', 'Pray a blessing over your children before they sleep.', 'NUM.6.24-26', 'Numbers 6:24–26'],
  ['leadership', 'Ask someone for honest feedback on how you lead, and receive it humbly.', 'PRO.12.15', 'Proverbs 12:15'],
  ['outreach', 'Do one practical act of kindness for a neighbor.', 'LUK.10.36-37', 'Luke 10:36–37'],
  ['faith', 'Write down three ways God has been faithful to you this year.', 'PSA.103.2', 'Psalm 103:2'],
  ['marriage', 'Take on one of your wife’s tasks today without being asked.', 'PHP.2.3-4', 'Philippians 2:3–4'],
  ['character', 'Guard your eyes and your mind today. Choose what you watch and read on purpose.', 'PHP.4.8', 'Philippians 4:8'],
  ['brotherhood', 'Invite a man to read the Bible with you this week.', 'ECC.4.9-10', 'Ecclesiastes 4:9–10'],
  ['stewardship', 'Give something away that you do not need to someone who does.', '2CO.9.7', '2 Corinthians 9:7'],
  ['work', 'Pick the one task you have been putting off longest. Set a 10-minute timer and start it now.', 'ECC.11.4', 'Ecclesiastes 11:4'],
  ['work', 'Write tomorrow’s top three tasks on paper tonight, before you go to bed.', 'HAB.2.2', 'Habakkuk 2:2'],
  ['work', 'Before your biggest business decision today, stop and pray for wisdom first.', 'JAS.1.5', 'James 1:5'],
  ['stewardship', 'Look at where your money went this week. Thank God for it, and adjust one thing.', 'PRO.27.23-24', 'Proverbs 27:23–24'],
];
export const MISSION_COLOR = { marriage: 'marriage', fatherhood: 'father', brotherhood: 'bro', leadership: 'lead', faith: 'word', character: 'forge', work: 'lead', stewardship: 'lead', outreach: 'pray' };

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
