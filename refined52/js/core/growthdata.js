// Content for Declarations, Family discipleship and the weekly reflection. Draft, awaiting pastoral review.
// Scripture appears only as references; exact WEB text is looked up at runtime. tools/build_forge.py validates
// every reference in this file.

// Scripture declarations. "scripture" items are the Bible's own words (shown verbatim from the WEB).
// "declare" items are personal statements of faith inspired by a passage, clearly labeled as such.
// They are truths to believe and obey, not formulas to make things happen.
export const DECLARATIONS = [
  { id: 'identity', name: 'Identity in Christ', c: 'word', scripture: [['2CO', 5, 17, 17, '2 Corinthians 5:17'], ['EPH', 2, 10, 10, 'Ephesians 2:10'], ['ROM', 8, 1, 1, 'Romans 8:1']],
    declare: [['I am a new creation in Christ. My past does not define me.', '2CO.5.17'], ['I am God’s workmanship, created for good works he prepared for me.', 'EPH.2.10'], ['There is no condemnation for me, because I am in Christ Jesus.', 'ROM.8.1']] },
  { id: 'marriage', name: 'Marriage', c: 'marriage', scripture: [['PRO', 31, 11, 12, 'Proverbs 31:11–12'], ['1CO', 13, 4, 7, '1 Corinthians 13:4–7']],
    declare: [['By God’s grace I will do my husband good and not harm, all the days of my life.', 'PRO.31.12'], ['I will be patient and kind at home, and I will not keep a record of wrongs.', '1CO.13.4-5']] },
  { id: 'motherhood', name: 'Motherhood', c: 'father', scripture: [['ISA', 40, 11, 11, 'Isaiah 40:11'], ['PSA', 127, 3, 3, 'Psalm 127:3']],
    declare: [['My children are a gift from the Lord, and I will point them toward him.', 'PSA.127.3'], ['The Lord gently leads me as I care for my children. I don’t have to be perfect; I have to follow him.', 'ISA.40.11']] },
  { id: 'worth', name: 'Worth', c: 'lead', scripture: [['PSA', 139, 13, 14, 'Psalm 139:13–14'], ['ZEP', 3, 17, 17, 'Zephaniah 3:17']],
    declare: [['I am fearfully and wonderfully made. My worth was set by my Maker.', 'PSA.139.14'], ['The Lord delights in me and rejoices over me with singing.', 'ZEP.3.17']] },
  { id: 'work', name: 'Work and home', c: 'lead', scripture: [['COL', 3, 23, 24, 'Colossians 3:23–24'], ['PRO', 16, 3, 3, 'Proverbs 16:3']],
    declare: [['I work for the Lord, not for people. I will do my work with my whole heart.', 'COL.3.23'], ['I commit my plans to the Lord and trust him with the results.', 'PRO.16.3']] },
  { id: 'rest', name: 'Rest', c: 'pray', scripture: [['MAT', 11, 28, 29, 'Matthew 11:28–29'], ['PSA', 46, 10, 10, 'Psalm 46:10']],
    declare: [['I come to Jesus when I’m weary, and he gives me rest.', 'MAT.11.28'], ['I can be still, because he is God and I am not.', 'PSA.46.10']] },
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

// Family discipleship: one conversation per phase of the 52-week journey, so the family follows the same theme as the journey.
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
  { title: 'Listen first', ref: ['JAS', 1, 19, 19, 'James 1:19'], text: 'Ask your husband about his week and listen without fixing or correcting anything. Then tell him what you need from him when you share: listening, help or a hug.' },
  { title: 'Forgive quickly', ref: ['EPH', 4, 26, 26, 'Ephesians 4:26'], text: 'Do not let the sun go down on your anger. Is there anything unresolved between you? Take the first step tonight.' },
  { title: 'Honor him publicly', ref: ['PRO', 31, 11, 12, 'Proverbs 31:11–12'], text: 'Praise your husband in front of your children or friends this week, specifically and sincerely.' },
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

// MORNING TRUTH: identity cards. A woman names a lie she has believed ("I'm just the kind of woman who...")
// and replaces it with a true identity statement anchored in Scripture ("I am a woman who..."), then speaks it
// every morning and acts on it in the moment. Habits follow identity (Romans 12:2; Ephesians 4:22-24). This is not
// self-help or "speaking things into existence": the power is God's truth and his grace to obey it.
// 66 identity cards in 11 decks. Each truth is anchored in a passage (validated by tools/build_forge.py).
export const IDENTITY_DECKS = [
  { id: 'faith', name: 'Faith', icon: 'cross' }, { id: 'worth', name: 'Worth', icon: 'gem' }, { id: 'wife', name: 'Wife', icon: 'heart' },
  { id: 'mother', name: 'Mother', icon: 'baby', note: 'For moms in every season, including stepmoms, foster and adoptive moms, and spiritual mothers.' },
  { id: 'peace', name: 'Peace', icon: 'wind', note: 'For the anxious and overwhelmed. Anxiety is not a lack of faith. Keep using whatever else helps: rest, counseling, your doctor.' },
  { id: 'mind', name: 'Mind', icon: 'brain' }, { id: 'words', name: 'Words', icon: 'message-circle' }, { id: 'sister', name: 'Friendship', icon: 'users' },
  { id: 'home', name: 'Home and work', icon: 'home' },
  { id: 'focus', name: 'Focus', icon: 'zap', note: 'For women who fight procrastination, overwhelm or ADHD. ADHD is real, and it is not a lack of faith. These truths help with follow-through; keep using whatever else helps: lists, timers, coaching, your doctor.' },
  { id: 'money', name: 'Money', icon: 'wallet', note: 'God is the provider. Money is a tool to steward and give, not a reward for faith or a measure of your worth.' },
];
export const IDENTITY_LIBRARY = [
  { deck: 'faith', truth: 'belongs to God and is loved by him', ref: '1JN.3.1', lie: 'has to earn love' },
  { deck: 'faith', truth: 'is a new creation in Christ', ref: '2CO.5.17', lie: 'is defined by her past' },
  { deck: 'faith', truth: 'sits at Jesus’ feet before she runs around', ref: 'LUK.10.41-42', lie: 'is too busy for God' },
  { deck: 'faith', truth: 'trusts the Lord with all her heart', ref: 'PRO.3.5-6', lie: 'has to control everything' },
  { deck: 'faith', truth: 'is forgiven and free from condemnation', ref: 'ROM.8.1', lie: 'can never get past what she did' },
  { deck: 'faith', truth: 'is held by God’s grace on her weak days', ref: '2CO.12.9', lie: 'has to be strong all the time' },
  { deck: 'worth', truth: 'is fearfully and wonderfully made', ref: 'PSA.139.14', lie: 'hates what she sees in the mirror' },
  { deck: 'worth', truth: 'is delighted in by God', ref: 'ZEP.3.17', lie: 'is just tolerated' },
  { deck: 'worth', truth: 'runs her own race and celebrates others', ref: 'GAL.6.4', lie: 'compares herself to everyone' },
  { deck: 'worth', truth: 'lives for an audience of One', ref: 'GAL.1.10', lie: 'needs everyone to like her' },
  { deck: 'worth', truth: 'is clothed with strength and dignity', ref: 'PRO.31.25', lie: 'is not enough' },
  { deck: 'worth', truth: 'is God’s workmanship, made on purpose', ref: 'EPH.2.10', lie: 'is a mistake' },
  { deck: 'wife', truth: 'does her husband good and not harm', ref: 'PRO.31.12', lie: 'takes her stress out on him' },
  { deck: 'wife', truth: 'builds her husband up with her words', ref: '1TH.5.11', lie: 'mostly points out what he does wrong' },
  { deck: 'wife', truth: 'tells her husband what she needs, kindly and clearly', ref: 'EPH.4.15', lie: 'expects him to read her mind' },
  { deck: 'wife', truth: 'covers her husband in prayer', ref: 'COL.1.9', lie: 'complains about him more than she prays for him' },
  { deck: 'wife', truth: 'forgives quickly and does not keep score', ref: '1CO.13.4-5', lie: 'keeps a record of wrongs' },
  { deck: 'wife', truth: 'respects her husband in how she speaks of him', ref: 'EPH.5.33', lie: 'vents about him to her friends' },
  { deck: 'mother', truth: 'is gently led by God as she cares for her children', ref: 'ISA.40.11', lie: 'has to do this all on her own' },
  { deck: 'mother', truth: 'receives new mercy every morning', ref: 'LAM.3.22-23', lie: 'is a bad mom' },
  { deck: 'mother', truth: 'corrects with patience, not anger', ref: 'EPH.6.4', lie: 'yells when the kids push her' },
  { deck: 'mother', truth: 'is present with her kids', ref: 'PSA.127.3', lie: 'is always on her phone' },
  { deck: 'mother', truth: 'talks about God in ordinary moments', ref: 'DEU.6.6-7', lie: 'leaves faith for Sunday' },
  { deck: 'mother', truth: 'apologizes to her children when she is wrong', ref: 'JAS.5.16', lie: 'can never admit she blew it' },
  { deck: 'peace', truth: 'casts her anxiety on God because he cares for her', ref: '1PE.5.7', lie: 'worries about everything' },
  { deck: 'peace', truth: 'takes quiet breaks without guilt', ref: 'MRK.6.31', lie: 'has to keep going until she snaps' },
  { deck: 'peace', truth: 'is guarded by the peace of God', ref: 'PHP.4.6-7', lie: 'is always on edge' },
  { deck: 'peace', truth: 'can be still because God is God', ref: 'PSA.46.10', lie: 'has to hold the world together' },
  { deck: 'peace', truth: 'rests and lets God give sleep to his beloved', ref: 'PSA.127.2', lie: 'never shuts her mind off' },
  { deck: 'peace', truth: 'asks for help when she needs it', ref: 'GAL.6.2', lie: 'has to carry it all alone' },
  { deck: 'mind', truth: 'takes every thought captive', ref: '2CO.10.5', lie: 'believes every thought she has' },
  { deck: 'mind', truth: 'fixes her mind on what is true and lovely', ref: 'PHP.4.8', lie: 'spirals into the worst case' },
  { deck: 'mind', truth: 'is led by the Spirit, not her moods', ref: 'GAL.5.16', lie: 'lets her feelings run her' },
  { deck: 'mind', truth: 'has a spirit of power, love and self-control', ref: '2TI.1.7', lie: 'is ruled by fear' },
  { deck: 'mind', truth: 'brings her emotions to God honestly', ref: 'PSA.42.11', lie: 'stuffs her feelings down' },
  { deck: 'mind', truth: 'guards her heart', ref: 'PRO.4.23', lie: 'lets anything in' },
  { deck: 'words', truth: 'opens her mouth with wisdom and kindness', ref: 'PRO.31.26', lie: 'says whatever she feels' },
  { deck: 'words', truth: 'speaks words that build up and give grace', ref: 'EPH.4.29', lie: 'tears down with her words' },
  { deck: 'words', truth: 'is quick to listen and slow to speak', ref: 'JAS.1.19', lie: 'interrupts and reacts' },
  { deck: 'words', truth: 'refuses to gossip', ref: 'PRO.16.28', lie: 'passes along every story' },
  { deck: 'words', truth: 'gives thanks instead of complaining', ref: 'PHP.2.14', lie: 'complains about everything' },
  { deck: 'words', truth: 'asks once, kindly, instead of nagging', ref: 'PRO.21.19', lie: 'nags until she gets her way' },
  { deck: 'sister', truth: 'lets trusted friends in and asks for help', ref: 'ECC.4.9-10', lie: 'has to do it all alone' },
  { deck: 'sister', truth: 'stays when a friend is hurting', ref: 'RUT.1.16', lie: 'disappears when it gets hard' },
  { deck: 'sister', truth: 'celebrates other women’s blessings', ref: 'ROM.12.15', lie: 'is jealous of other women' },
  { deck: 'sister', truth: 'is honest about her struggles', ref: 'JAS.5.16', lie: 'pretends she has it all together' },
  { deck: 'sister', truth: 'encourages someone every day', ref: 'HEB.3.13', lie: 'keeps encouragement to herself' },
  { deck: 'sister', truth: 'makes peace with the women around her', ref: 'PHP.4.2', lie: 'holds grudges' },
  { deck: 'home', truth: 'builds her house with wisdom', ref: 'PRO.14.1', lie: 'tears down her home with her own hands' },
  { deck: 'home', truth: 'does her work for the Lord', ref: 'COL.3.23', lie: 'thinks her work doesn’t matter' },
  { deck: 'home', truth: 'opens her home to others', ref: 'ROM.12.13', lie: 'waits for a perfect house to invite anyone' },
  { deck: 'home', truth: 'works with willing hands', ref: 'PRO.31.13', lie: 'resents every chore' },
  { deck: 'home', truth: 'laughs at the days to come', ref: 'PRO.31.25', lie: 'dreads the future' },
  { deck: 'home', truth: 'serves gladly without needing applause', ref: 'MAT.6.3-4', lie: 'keeps score of everything she does' },
  { deck: 'focus', truth: 'starts before she feels ready', ref: 'ECC.11.4', lie: 'waits until she feels like it' },
  { deck: 'focus', truth: 'does the next right thing, one task at a time', ref: 'MAT.6.34', lie: 'gets overwhelmed and does nothing' },
  { deck: 'focus', truth: 'writes it down and gets it done', ref: 'HAB.2.2', lie: 'tries to keep it all in her head' },
  { deck: 'focus', truth: 'gets back up every time she falls', ref: 'PRO.24.16', lie: 'is a failure because she fell behind again' },
  { deck: 'focus', truth: 'makes the most of her time', ref: 'EPH.5.15-16', lie: 'loses whole days and doesn’t know where they went' },
  { deck: 'focus', truth: 'asks for help and builds systems that work', ref: 'PRO.15.22', lie: 'has to figure it all out alone' },
  { deck: 'money', truth: 'trusts God as her provider', ref: 'PHP.4.19', lie: 'lies awake worrying about money' },
  { deck: 'money', truth: 'is content with what God has given her', ref: 'HEB.13.5', lie: 'never has enough' },
  { deck: 'money', truth: 'gives generously and finds joy in it', ref: 'ACT.20.35', lie: 'gives only what is left over' },
  { deck: 'money', truth: 'spends wisely and plans ahead', ref: 'PRO.21.20', lie: 'spends to feel better' },
  { deck: 'money', truth: 'knows everything she has comes from God', ref: '1CH.29.14', lie: 'thinks her money is hers' },
  { deck: 'money', truth: 'stays free from debt’s grip', ref: 'PRO.22.7', lie: 'lives on borrowed money' },
];
export const IDENTITY_SUGGESTIONS = IDENTITY_LIBRARY;
export const MORNING_PRAYER = 'God, show me who I am in you. Reveal the lies I have believed about myself, from my past, my failures and the enemy. Replace them with your truth. Give me grace to live like the woman you say I am, today.';
export const MORNING_SCRIPTURE = [['ROM', 12, 2, 2, 'Romans 12:2'], ['EPH', 4, 22, 24, 'Ephesians 4:22–24'], ['2CO', 10, 5, 5, '2 Corinthians 10:5']];
