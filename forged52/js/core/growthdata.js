// Content for Declarations, Family discipleship and the weekly reflection. Draft, awaiting pastoral review.
// Scripture appears only as references; exact WEB text is looked up at runtime. tools/build_forge.py validates
// every reference in this file.

// Scripture declarations. "scripture" items are the Bible's own words (shown verbatim from the WEB).
// "declare" items are personal statements of faith inspired by a passage, clearly labeled as such.
// They are truths to believe and obey, not formulas to make things happen.
export const DECLARATIONS = [
  { id: 'identity', name: 'Identity in Christ', c: 'word', scripture: [['2CO', 5, 17, 17, '2 Corinthians 5:17'], ['EPH', 2, 10, 10, 'Ephesians 2:10'], ['ROM', 8, 1, 1, 'Romans 8:1']],
    declare: [['I am a new creation in Christ. My past does not define me.', '2CO.5.17'], ['I am God’s workmanship, created for good works he prepared for me.', 'EPH.2.10'], ['There is no condemnation for me, because I am in Christ Jesus.', 'ROM.8.1']] },
  { id: 'marriage', name: 'Marriage', c: 'marriage', scripture: [['EPH', 5, 25, 25, 'Ephesians 5:25'], ['1CO', 13, 4, 7, '1 Corinthians 13:4–7']],
    declare: [['By God’s grace I will love my wife as Christ loved the church, giving myself for her.', 'EPH.5.25'], ['I will be patient and kind at home, and I will not keep a record of wrongs.', '1CO.13.4-5']] },
  { id: 'fatherhood', name: 'Fatherhood', c: 'father', scripture: [['DEU', 6, 6, 7, 'Deuteronomy 6:6–7'], ['PSA', 127, 3, 3, 'Psalm 127:3']],
    declare: [['My children are a gift from the Lord, and I will lead them toward him.', 'PSA.127.3'], ['God’s words will be on my heart, and I will talk about them in my home.', 'DEU.6.6-7']] },
  { id: 'work', name: 'Work and business', c: 'lead', scripture: [['COL', 3, 23, 24, 'Colossians 3:23–24'], ['PRO', 16, 3, 3, 'Proverbs 16:3']],
    declare: [['I work for the Lord, not for people. I will do my work with my whole heart.', 'COL.3.23'], ['I commit my plans to the Lord and trust him with the results.', 'PRO.16.3']] },
  { id: 'leadership', name: 'Leadership', c: 'lead', scripture: [['MRK', 10, 43, 45, 'Mark 10:43–45'], ['MIC', 6, 8, 8, 'Micah 6:8']],
    declare: [['I lead by serving, because Jesus came to serve.', 'MRK.10.45'], ['I will do justice, love mercy and walk humbly with my God.', 'MIC.6.8']] },
  { id: 'finances', name: 'Finances', c: 'lead', scripture: [['PHP', 4, 11, 13, 'Philippians 4:11–13'], ['HEB', 13, 5, 5, 'Hebrews 13:5']],
    declare: [['God is my provider. I will be content and generous with what he gives me.', 'HEB.13.5'], ['Money is a tool in my hands, not a master over my heart.', 'MAT.6.24']] },
  { id: 'courage', name: 'Courage', c: 'forge', scripture: [['JOS', 1, 9, 9, 'Joshua 1:9'], ['2TI', 1, 7, 7, '2 Timothy 1:7']],
    declare: [['I will be strong and courageous, because the Lord my God is with me wherever I go.', 'JOS.1.9'], ['God has given me a spirit of power, love and self-control, not fear.', '2TI.1.7']] },
  { id: 'peace', name: 'Peace', c: 'pray', scripture: [['PHP', 4, 6, 7, 'Philippians 4:6–7'], ['ISA', 26, 3, 3, 'Isaiah 26:3']],
    declare: [['I bring my worries to God in prayer, and his peace guards my heart and mind.', 'PHP.4.6-7'], ['I fix my mind on the Lord, and I trust him.', 'ISA.26.3']] },
  { id: 'discipline', name: 'Discipline', c: 'forge', scripture: [['1CO', 9, 24, 27, '1 Corinthians 9:24–27'], ['HEB', 12, 11, 11, 'Hebrews 12:11']],
    declare: [['I train myself for godliness, one faithful day at a time.', '1TI.4.7-8'], ['Discipline is hard now, but it produces a harvest of righteousness and peace.', 'HEB.12.11']] },
  { id: 'faith', name: 'Faith', c: 'word', scripture: [['HEB', 11, 6, 6, 'Hebrews 11:6'], ['PRO', 3, 5, 6, 'Proverbs 3:5–6']],
    declare: [['I trust the Lord with all my heart and do not lean on my own understanding.', 'PRO.3.5-6'], ['God rewards those who seek him. I will seek him.', 'HEB.11.6']] },
  { id: 'temptation', name: 'Overcoming temptation', c: 'forge', scripture: [['1CO', 10, 13, 13, '1 Corinthians 10:13'], ['JAS', 4, 7, 7, 'James 4:7']],
    declare: [['God is faithful. He will show me the way out, and I will take it.', '1CO.10.13'], ['I submit to God. I resist the devil, and he will flee from me.', 'JAS.4.7']] },
];

// Family discipleship: one conversation per phase of the 52-week journey, so the family follows the father's theme.
export const FAMILY_PHASES = [
  { story: ['GEN', 1, 26, 28, 'Genesis 1:26–28'], title: 'Made by God, for God', young: 'Who made you? What does it mean that God made you on purpose?', older: 'What makes a person valuable? How is that different from what the world says?', teen: 'Where do you find your identity: friends, grades, sports, phone? What does God say about who you are?', pray: 'Thank God for making each person in your family on purpose.' },
  { story: ['PSA', 51, 1, 4, 'Psalm 51:1–4'], title: 'Saying sorry to God', young: 'What do you do when you have done something wrong?', older: 'Why does God forgive us when we tell him the truth?', teen: 'What is the difference between being sorry you got caught and real repentance?', pray: 'Ask God to forgive you, and thank him that he does.' },
  { story: ['DAN', 6, 10, 10, 'Daniel 6:10'], title: 'Daniel prays every day', young: 'When can you talk to God? Can you talk to him anytime?', older: 'Why did Daniel keep praying even when it was dangerous?', teen: 'What habits shape your life most? What would it take to build a habit of prayer?', pray: 'Take turns praying one sentence each.' },
  { story: ['GEN', 2, 18, 24, 'Genesis 2:18–24'], title: 'God made families', young: 'What do you love about our family?', older: 'How can we show love to each other this week?', teen: 'What makes a good marriage? What do you hope for in your own future?', pray: 'Pray for Mom and Dad’s marriage, and for each person in the family.' },
  { story: ['LUK', 15, 20, 24, 'Luke 15:20–24'], title: 'The father who runs', young: 'How did the father feel when his son came home?', older: 'What does this story teach us about how God loves us?', teen: 'Is there anything you feel you could never tell God or your parents? This story says you can come home.', pray: 'Thank God that he welcomes us back.' },
  { story: ['MAT', 25, 14, 21, 'Matthew 25:14–21'], title: 'Using what God gives us', young: 'What special things has God given you to take care of?', older: 'How can we use our money, time and talents for God?', teen: 'What gifts do you have that God could use? How are you using them now?', pray: 'Thank God for what he has given your family, and ask him to help you share it.' },
  { story: ['1SA', 17, 45, 47, '1 Samuel 17:45–47'], title: 'David and Goliath', young: 'Why was David not afraid of the giant?', older: 'What “giants” do we face? How can God help us?', teen: 'Where do you need courage right now to do what is right?', pray: 'Pray for courage for each person in the family.' },
  { story: ['JHN', 13, 3, 5, 'John 13:3–5'], title: 'Jesus washes feet', young: 'Who did Jesus help in this story?', older: 'How can each of us serve someone in our family this week?', teen: 'Why is serving others hard? What would change if our family served more?', pray: 'Ask God to show you someone to serve this week.' },
  { story: ['1SA', 18, 1, 4, '1 Samuel 18:1–4'], title: 'David and Jonathan', young: 'What makes a good friend?', older: 'How can you be a good friend to someone this week?', teen: 'Do your friends help you follow Jesus or pull you away? What kind of friend are you?', pray: 'Pray for your friends by name.' },
  { story: ['1KI', 3, 9, 12, '1 Kings 3:9–12'], title: 'Solomon asks for wisdom', young: 'If God said you could ask for anything, what would you ask for?', older: 'Why was asking for wisdom such a good choice?', teen: 'Where do you need wisdom right now? Who do you go to for advice?', pray: 'Ask God for wisdom for each person in your family.' },
  { story: ['ACT', 1, 8, 8, 'Acts 1:8'], title: 'Telling others about Jesus', young: 'Who can you tell about Jesus?', older: 'What is the good news about Jesus, in your own words?', teen: 'What makes it hard to talk about your faith? What would help?', pray: 'Pray by name for people you know who do not know Jesus.' },
  { story: ['PSA', 78, 4, 7, 'Psalm 78:4–7'], title: 'Passing faith on', young: 'What is your favorite story about God?', older: 'What has God done for our family that we should remember?', teen: 'What do you want to carry into your own life from our family’s faith?', pray: 'Thank God for his faithfulness to your family.' },
];
export const BEDTIME = [
  ['NUM.6.24-26', 'The Lord bless you and keep you. Sleep in his peace tonight.'],
  ['PSA.4.8', 'Lord, thank you for today. Keep us safe tonight, and help us rest because you are watching over us.'],
  ['PSA.121.3-4', 'God, you never sleep. Watch over our home tonight, and help us trust you.'],
  ['ZEP.3.17', 'Thank you, Lord, that you delight in us and sing over us. Give us good sleep.'],
];
export const SPEAK_OVER = [['PSA', 139, 13, 14, 'Psalm 139:13–14'], ['JER', 29, 11, 11, 'Jeremiah 29:11'], ['ISA', 54, 13, 13, 'Isaiah 54:13'], ['NUM', 6, 24, 26, 'Numbers 6:24–26'], ['3JN', 1, 4, 4, '3 John 1:4'], ['PRO', 3, 5, 6, 'Proverbs 3:5–6']];
export const TRADITIONS = [
  'A weekly family Bible night: one short passage, three questions and prayer. Keep it under 20 minutes.',
  'Pray a blessing over each child at bedtime, by name.',
  'Keep a family "God did it" jar: write answered prayers on slips of paper and read them at the end of the year.',
  'Serve together once a month: a neighbor, a shelter, a widow from church.',
  'Memorize one verse a month as a family and say it together at dinner.',
  'Celebrate spiritual birthdays (the day each person was baptized or came to faith).',
];
export const STARTERS = [
  'What was the best part of your day? Where did you see God today?', 'Who needs our prayers this week?', 'What is something you are worried about?',
  'If Jesus came to dinner tonight, what would you ask him?', 'When did you feel brave this week?', 'How did someone show you kindness today?',
  'What is one thing you are thankful for right now?', 'What is a question you have about God?',
];
export const MARRIAGE_DEVOTIONALS = [
  { title: 'Pray together for five minutes', ref: ['ECC', 4, 12, 12, 'Ecclesiastes 4:12'], text: 'A threefold cord is not quickly broken. Pray together tonight, even briefly: thank God for one thing about each other, and pray for one need.' },
  { title: 'Listen first', ref: ['JAS', 1, 19, 19, 'James 1:19'], text: 'Ask your wife about her week and listen without fixing anything. Repeat back what you heard before you respond.' },
  { title: 'Forgive quickly', ref: ['EPH', 4, 26, 26, 'Ephesians 4:26'], text: 'Do not let the sun go down on your anger. Is there anything unresolved between you? Take the first step tonight.' },
  { title: 'Honor her publicly', ref: ['PRO', 31, 28, 29, 'Proverbs 31:28–29'], text: 'Praise your wife in front of your children or friends this week, specifically and sincerely.' },
];

// Weekly reflection questions (saved privately)
export const REFLECT_QS = [
  ['taught', 'What did God teach you through Scripture this week?'],
  ['struggle', 'Where did you struggle?'],
  ['grateful', 'What are you grateful for?'],
  ['family', 'How did you serve your family?'],
  ['surrender', 'What is something you need to surrender?'],
  ['next', 'What will you focus on next week?'],
];

// MORNING FORGE: identity cards. A man names a lie he has believed ("I'm just the type of guy who...")
// and replaces it with a true identity statement anchored in Scripture, then speaks it every morning and
// acts on it in the moment. Habits follow identity (Romans 12:2; Ephesians 4:22-24). This is not
// self-help or "speaking things into existence": the power is God's truth and his grace to obey it.
// 48 identity cards in 8 decks. Each truth is anchored in a passage (validated by tools/build_forge.py).
export const IDENTITY_DECKS = [
  { id: 'faith', name: 'Faith', icon: 'cross' }, { id: 'husband', name: 'Husband', icon: 'heart' }, { id: 'father', name: 'Father', icon: 'home' },
  { id: 'discipline', name: 'Discipline', icon: 'flame' }, { id: 'mind', name: 'Mind', icon: 'brain' }, { id: 'work', name: 'Work', icon: 'briefcase' },
  { id: 'brother', name: 'Brotherhood', icon: 'users' }, { id: 'leader', name: 'Leader', icon: 'shield' },
  { id: 'focus', name: 'Focus', icon: 'zap', note: 'Built for men who fight procrastination or ADHD. ADHD is real, and it is not a lack of faith. These truths help with follow-through; keep using whatever else helps: lists, timers, coaching, your doctor.' },
  { id: 'business', name: 'Business', icon: 'building-2', note: 'For business owners: build it on God’s wisdom, run it with integrity, and keep it in its place.' },
  { id: 'money', name: 'Money', icon: 'wallet', note: 'God is the provider. Wealth is a tool to steward and give, not a reward for faith or a measure of a man.' },
];
export const IDENTITY_LIBRARY = [
  { deck: 'faith', truth: 'belongs to God and is loved by him', ref: '1JN.3.1', lie: 'has to earn love' },
  { deck: 'faith', truth: 'is a new creation in Christ', ref: '2CO.5.17', lie: 'is defined by his past' },
  { deck: 'faith', truth: 'is forgiven and free from condemnation', ref: 'ROM.8.1', lie: 'carries his shame everywhere' },
  { deck: 'faith', truth: 'meets with God every morning', ref: 'MRK.1.35', lie: 'only prays when he is desperate' },
  { deck: 'faith', truth: 'trusts God with what he cannot control', ref: 'PRO.3.5-6', lie: 'has to control everything' },
  { deck: 'faith', truth: 'is strong in the Lord, not in himself', ref: 'EPH.6.10', lie: 'runs on his own strength' },
  { deck: 'husband', truth: 'loves his wife like Christ loves the church', ref: 'EPH.5.25', lie: 'loves when it is convenient' },
  { deck: 'husband', truth: 'lives with his wife with understanding', ref: '1PE.3.7', lie: 'does not really listen' },
  { deck: 'husband', truth: 'speaks words that build his wife up', ref: 'EPH.4.29', lie: 'tears down with his words' },
  { deck: 'husband', truth: 'covers his wife in prayer', ref: '1TH.5.17', lie: 'never prays for his wife' },
  { deck: 'husband', truth: 'forgives quickly and does not keep score', ref: '1CO.13.4-5', lie: 'keeps a record of wrongs' },
  { deck: 'husband', truth: 'serves at home without being asked', ref: 'PHP.2.4', lie: 'waits to be told' },
  { deck: 'father', truth: 'is present with his kids', ref: 'PSA.127.3', lie: 'checks out when he gets home' },
  { deck: 'father', truth: 'leads his home toward Jesus', ref: 'JOS.24.15', lie: 'lets someone else lead his family' },
  { deck: 'father', truth: 'corrects with patience, not anger', ref: 'EPH.6.4', lie: 'yells when the kids push him' },
  { deck: 'father', truth: 'talks about God in ordinary moments', ref: 'DEU.6.6-7', lie: 'leaves faith for Sunday' },
  { deck: 'father', truth: 'blesses his children with his words', ref: 'NUM.6.24-26', lie: 'rarely tells his kids he is proud of them' },
  { deck: 'father', truth: 'lives what he wants his kids to become', ref: '1CO.11.1', lie: 'says one thing and does another' },
  { deck: 'discipline', truth: 'tackles tasks head on', ref: 'COL.3.23', lie: 'procrastinates and puts things off' },
  { deck: 'discipline', truth: 'finishes what he starts', ref: '2TI.4.7', lie: 'quits when it gets hard' },
  { deck: 'discipline', truth: 'shows up every day, one faithful day at a time', ref: 'GAL.6.9', lie: 'cannot stay consistent' },
  { deck: 'discipline', truth: 'trains himself for godliness', ref: '1TI.4.7-8', lie: 'drifts wherever life takes him' },
  { deck: 'discipline', truth: 'takes the way out God provides', ref: '1CO.10.13', lie: 'gives in to temptation' },
  { deck: 'discipline', truth: 'keeps his word', ref: 'MAT.5.37', lie: 'makes promises he does not keep' },
  { deck: 'mind', truth: 'takes every thought captive', ref: '2CO.10.5', lie: 'believes every thought he has' },
  { deck: 'mind', truth: 'brings every worry to God', ref: 'PHP.4.6-7', lie: 'worries about everything' },
  { deck: 'mind', truth: 'fixes his mind on what is true', ref: 'PHP.4.8', lie: 'feeds his mind junk' },
  { deck: 'mind', truth: 'is led by the Spirit, not his moods', ref: 'GAL.5.16', lie: 'lets his feelings run him' },
  { deck: 'mind', truth: 'has a spirit of power, love and self-control', ref: '2TI.1.7', lie: 'is ruled by fear' },
  { deck: 'mind', truth: 'guards his heart and his eyes', ref: 'PRO.4.23', lie: 'lets anything in' },
  { deck: 'work', truth: 'does excellent work with integrity', ref: 'PRO.22.29', lie: 'does the bare minimum' },
  { deck: 'work', truth: 'is honest in every deal', ref: 'PRO.11.1', lie: 'cuts corners when no one is looking' },
  { deck: 'work', truth: 'is a faithful steward of what God gives him', ref: 'LUK.16.10', lie: 'is careless with money' },
  { deck: 'work', truth: 'is generous with what he has', ref: '2CO.9.7', lie: 'holds on to everything' },
  { deck: 'work', truth: 'rests and trusts God with the results', ref: 'PSA.127.2', lie: 'never shuts it off' },
  { deck: 'work', truth: 'works hard and keeps going', ref: 'PRO.14.23', lie: 'talks more than he works' },
  { deck: 'brother', truth: 'walks with brothers and asks for help', ref: 'ECC.4.9-10', lie: 'has to do it all alone' },
  { deck: 'brother', truth: 'sharpens the men around him', ref: 'PRO.27.17', lie: 'keeps it surface level' },
  { deck: 'brother', truth: 'carries other men’s burdens', ref: 'GAL.6.2', lie: 'is too busy for people' },
  { deck: 'brother', truth: 'confesses his struggles instead of hiding them', ref: 'JAS.5.16', lie: 'hides what he is fighting' },
  { deck: 'brother', truth: 'encourages someone every day', ref: 'HEB.3.13', lie: 'keeps encouragement to himself' },
  { deck: 'brother', truth: 'is a faithful friend in hard times', ref: 'PRO.17.17', lie: 'disappears when it gets hard' },
  { deck: 'leader', truth: 'leads by serving', ref: 'MRK.10.45', lie: 'expects to be served' },
  { deck: 'leader', truth: 'owns his mistakes and makes them right', ref: 'MAT.5.23-24', lie: 'is too proud to say sorry' },
  { deck: 'leader', truth: 'is humble and teachable', ref: 'JAS.4.10', lie: 'thinks he has nothing to learn' },
  { deck: 'leader', truth: 'does justice, loves mercy and walks humbly', ref: 'MIC.6.8', lie: 'does what is easy' },
  { deck: 'leader', truth: 'is strong and courageous', ref: 'JOS.1.9', lie: 'backs down from what is right' },
  { deck: 'leader', truth: 'puts others first', ref: 'PHP.2.3', lie: 'looks out for himself' },
  { deck: 'focus', truth: 'starts before he feels ready', ref: 'ECC.11.4', lie: 'waits until he feels like it' },
  { deck: 'focus', truth: 'does the next right thing, one task at a time', ref: 'MAT.6.34', lie: 'gets overwhelmed and does nothing' },
  { deck: 'focus', truth: 'finishes the small thing in front of him', ref: 'ZEC.4.10', lie: 'never finishes anything' },
  { deck: 'focus', truth: 'writes it down and gets it done', ref: 'HAB.2.2', lie: 'tries to keep it all in his head' },
  { deck: 'focus', truth: 'keeps his eyes on what matters most', ref: 'PRO.4.25-27', lie: 'chases every distraction' },
  { deck: 'focus', truth: 'makes the most of his time', ref: 'EPH.5.15-16', lie: 'loses whole days and does not know where they went' },
  { deck: 'focus', truth: 'gets back up every time he falls', ref: 'PRO.24.16', lie: 'is a failure because he fell behind again' },
  { deck: 'focus', truth: 'is wonderfully made, not broken', ref: 'PSA.139.14', lie: 'is broken because of how his brain works' },
  { deck: 'focus', truth: 'asks for help and builds systems that work', ref: 'PRO.15.22', lie: 'has to figure it all out alone' },
  { deck: 'business', truth: 'builds his business on God’s wisdom', ref: 'PRO.24.3-4', lie: 'builds on hustle alone' },
  { deck: 'business', truth: 'commits his plans to the Lord', ref: 'PRO.16.3', lie: 'makes every decision without praying' },
  { deck: 'business', truth: 'plans carefully and works diligently', ref: 'PRO.21.5', lie: 'flies by the seat of his pants' },
  { deck: 'business', truth: 'treats his team and customers fairly', ref: 'COL.4.1', lie: 'uses people to get ahead' },
  { deck: 'business', truth: 'deals honestly even when it costs him', ref: 'PRO.16.11', lie: 'bends the truth to close the deal' },
  { deck: 'business', truth: 'asks God for wisdom in hard decisions', ref: 'JAS.1.5', lie: 'has to have every answer' },
  { deck: 'business', truth: 'lets God build what lasts', ref: 'PSA.127.1', lie: 'thinks it all depends on him' },
  { deck: 'business', truth: 'seeks God’s kingdom before his business', ref: 'MAT.6.33', lie: 'has made the business his god' },
  { deck: 'money', truth: 'trusts God as his provider', ref: 'PHP.4.19', lie: 'carries the weight of provision alone' },
  { deck: 'money', truth: 'remembers that God gives him the ability to produce wealth', ref: 'DEU.8.17-18', lie: 'thinks he made it all himself' },
  { deck: 'money', truth: 'knows everything he has comes from God', ref: '1CH.29.14', lie: 'thinks his money is his' },
  { deck: 'money', truth: 'builds wealth slowly and wisely', ref: 'PRO.13.11', lie: 'chases get-rich-quick schemes' },
  { deck: 'money', truth: 'saves and plans for the future', ref: 'PRO.21.20', lie: 'spends whatever he makes' },
  { deck: 'money', truth: 'stays free from debt’s grip', ref: 'PRO.22.7', lie: 'lives on borrowed money' },
  { deck: 'money', truth: 'gives generously and finds joy in it', ref: 'ACT.20.35', lie: 'gives only what is left over' },
  { deck: 'money', truth: 'uses wealth as a tool to bless others', ref: '1TI.6.17-19', lie: 'measures himself by his net worth' },
  { deck: 'money', truth: 'is content with what God has given him', ref: 'HEB.13.5', lie: 'never has enough' },
];
export const IDENTITY_SUGGESTIONS = IDENTITY_LIBRARY;
export const MORNING_PRAYER = 'God, show me who I am in you. Reveal the lies I have believed about myself, from my past, my failures and the enemy. Replace them with your truth. Give me grace to live like the man you say I am, today.';
export const MORNING_SCRIPTURE = [['ROM', 12, 2, 2, 'Romans 12:2'], ['EPH', 4, 22, 24, 'Ephesians 4:22–24'], ['2CO', 10, 5, 5, '2 Corinthians 10:5']];
