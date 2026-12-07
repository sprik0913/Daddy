/* Radiant52 content: reading plans, daily moments, women of the Bible. */
(function(){
const R=(book,spans)=>spans.map(s=>s?book+' '+s:book);
const seq=(book,first,last,step)=>{const o=[];for(let a=first;a<=last;a+=step){o.push(book+' '+a+'-'+Math.min(a+step-1,last))}return o};
const T={
 sunday:[...seq('Rom',1,16,2),...seq('I Cor',1,16,2),...R('II Cor',['1-3','4-5','6-8','9-10','11-13']),'Gal 1-3','Gal 4-6','Eph 1-3','Eph 4-6','Phil 1-2','Phil 3-4','Col 1-2','Col 3-4','I Thes 1-3','I Thes 4-5','II Thes','I Tim 1-3','I Tim 4-6','II Tim 1-2','II Tim 3-4','Titus','Philemon','Heb 1-4','Heb 5-7','Heb 8-10','Heb 11-13','James 1-3','James 4-5','I Peter 1-3','I Peter 4-5','II Peter','I John 1-3','I John 4-5','II John','III John','Jude'],
 monday:[...R('Gen',['1-3','4-7','8-11','12-15','16-19','20-23','24-27','28-31','32-35','36-39','40-43','44-47','48-50']),...seq('Exo',1,40,4),...seq('Lev',1,27,3),...seq('Num',1,36,4),...R('Deut',['1-3','4-6','7-9','10-12','13-15','16-19','20-22','23-25','26-28','29-31','32-34'])],
 tuesday:[...R('Joshua',['1-5','6-10','11-15','16-20','21-24']),...R('Judges',['1-6','7-11','12-16','17-21']),'Ruth',...R('I Sam',['1-5','6-10','11-15','16-20','21-25','26-31']),...R('II Sam',['1-4','5-9','10-14','15-19','20-24']),...R('I Kings',['1-4','5-9','10-13','14-18','19-22']),...seq('II Kings',1,25,5),...R('I Chron',['1-4','5-9','10-14','15-19','20-24','25-29']),...R('II Chron',['1-5','6-10','11-15','16-20','21-24','25-28','29-32','33-36']),'Ezra 1-5','Ezra 6-10','Neh 1-4','Neh 5-9','Neh 10-13','Esther 1-5','Esther 6-10'],
 wednesday:(()=>{const o=['Psalms 1-2'];for(let a=3;a<=114;a+=3)o.push(`Psalms ${a}-${a+2}`);o.push('Psalms 117-118','Psalms 119','Psalms 120-121');for(let a=122;a<=146;a+=3)o.push(`Psalms ${a}-${a+2}`);o.push('Psalms 149-150');return o})(),
 thursday:[...seq('Job',1,42,2),...R('Prov',['1','2-3','4','5-6','7','8-9','10','11-12','13','14-15','16','17-18','19','20-21','22','23-24','25','26-27','28','29-30','31']),...seq('Eccl',1,12,2),...seq('Song',1,8,2)],
 friday:[...R('Isaiah',['1-6','7-11','12-17','18-22','23-28','29-33','34-39','40-44','45-50','51-55','56-61','62-66']),...R('Jer',['1-6','7-11','12-16','17-21','22-26','27-31','32-36','37-41','42-46','47-52']),'Lamentations',...seq('Ezek',1,48,6),'Daniel 1-6','Daniel 7-12','Hosea 1-7','Hosea 8-14','Joel','Amos 1-4','Amos 5-9','Obadiah','Jonah','Micah','Nahum','Habakkuk','Zephaniah','Haggai','Zech 1-7','Zech 8-14','Malachi',...R('Rev',['1-6','7-11','12-17','18-22'])],
 saturday:[...R('Matt',['1-2','3-4','5-7','8-10','11-13','14-16','17-19','20-22','23-25','26-28']),...seq('Mark',1,16,2),...seq('Luke',1,24,2),...R('John',['1-2','3-4','5-6','7-9','10-12','13-15','16-18','19-21']),...seq('Acts',1,28,2)]
};
const CHRONO=`Gen 1-3|Gen 4-7|Gen 8-11|Job 1-5|Job 6-9|Job 10-13|Job 14-17
Job 18-20|Job 21-23|Job 24-28|Job 29-31|Job 32-34|Job 35-37|Job 38-42
Gen 12-15|Gen 16-18|Gen 19-21|Gen 22-24|Gen 25-26|Gen 27-29|Gen 30-31
Gen 32-34|Gen 35-37|Gen 38-40|Gen 41-42|Gen 43-45|Gen 46-47|Gen 48-50
Exo 1-3|Exo 4-6|Exo 7-9|Exo 10-12|Exo 13-15|Exo 16-18|Exo 19-21
Exo 22-24|Exo 25-27|Exo 28-29|Exo 30-32|Exo 33-35|Exo 36-38|Exo 39-40
Lev 1-4|Lev 5-7|Lev 8-10|Lev 11-13|Lev 14-15|Lev 16-18|Lev 19-21
Lev 22-23|Lev 24-25|Lev 26-27|Num 1-2|Num 3-4|Num 5-6|Num 7-8
Num 9-11|Num 12-14|Num 15-17|Num 18-20|Num 21-22|Num 23-25|Num 26-27
Num 28-30|Num 31-32|Num 33-34|Num 35-36|Deut 1-3|Deut 4-6|Deut 7-9
Deut 10-12|Deut 13-16|Deut 17-20|Deut 21-23|Deut 24-27|Deut 28-29|Deut 30-31
Deut 32-34|Psalms 90|Joshua 1-4|Joshua 5-8|Joshua 9-11|Joshua 12-15|Joshua 16-18
Joshua 19-21|Joshua 22-24|Judges 1-3|Judges 4-5|Judges 6-7|Judges 8-9|Judges 10-12
Judges 13-15|Judges 16-18|Judges 19-21|Ruth 1-4|I Sam 1-3|I Sam 4-8|I Sam 9-12
I Sam 13-14|I Sam 15-17|I Sam 18-20|Psalms 11, 59|I Sam 21-24|Psalms 7, 27, 31|Psalms 34, 52
I Sam 25-27|Psalms 17, 35, 54|I Sam 28-31|Psalms 18, 56, 120|II Sam 1-4|Psalms 6, 8-10|II Sam 5-7
Psalms 15-16, 19-21|I Chron 1-2|I Chron 3-5|Psalms 44, 49, 78|I Chron 6|I Chron 7-10|Psalms 102, 105-106
II Sam 8-9|II Sam 10-12|Psalms 51, 32, 86|II Sam 13-15|Psalms 3-4, 12-13, 28|II Sam 16-18|Psalms 22, 26, 40, 58
II Sam 19-21|Psalms 5, 38, 41-42|II Sam 22-23|Psalms 57, 95, 97-99|II Sam 24|I Chron 21-22|Psalms 30, 108-110
I Chron 23-25|Psalms 131, 138-139, 143-145|I Chron 26-29|Psalms 1-2, 33, 43|Psalms 45-46, 48, 84-85, 87|I Kings 1-2|Psalms 37, 71, 94
Psalms 119:1-88|I Kings 3-4|II Chron 1|Psalms 72, 127|Prov 1-3|Prov 4-6|Prov 7-9
Prov 10-12|Prov 13-15|Prov 16-18|Prov 19-21|Prov 22-24|Prov 25-27|Prov 28-29
Prov 30-31|Song 1-4|Song 5-8|I Kings 5-6|I Kings 7-8|I Kings 9|Psalms 50, 73
Psalms 89|I Kings 10-11|Eccl 1-4|Eccl 5-8|Eccl 9-12|I Kings 12-14|II Chron 10-12
I Kings 15|II Chron 13-16|I Kings 16|I Kings 17-19|I Kings 20-21|I Kings 22|II Chron 17-20
II Kings 1-4|II Kings 5-8|II Chron 21|II Kings 9-10|II Chron 22-23|II Kings 11-12|II Kings 13-14
II Chron 24-25|Jonah 1-4|II Kings 15|II Chron 26|Amos 1-4|Amos 5-9|Hosea 1-7
Hosea 8-14|Isaiah 1-4|Isaiah 5-8|Isaiah 9-12|Isaiah 13-17|Isaiah 18-22|Isaiah 23-27
Isaiah 28-30|Isaiah 31-35|II Kings 16-17|II Chron 27-28|Micah 1-4|Micah 5-7|II Chron 29-31
II Kings 18-19|Isaiah 36-39|Isaiah 40-43|Isaiah 44-48|II Kings 20-21|Isaiah 49-53|Isaiah 54-58
Isaiah 59-63|Isaiah 64-66|II Chron 32-33|Nahum 1-3|II Kings 22-23|II Chron 34-35|Zephaniah 1-3
Jeremiah 1-4|Jeremiah 5-8|Jeremiah 9-12|Jeremiah 13-16|Jeremiah 17-20|II Kings 24|Jeremiah 21-26
Jeremiah 27-29|Jeremiah 30-31|Jeremiah 32-34|Jeremiah 35-37|Jeremiah 38-40|Jeremiah 41-44|Jeremiah 45-48
Jeremiah 49-50|Jeremiah 51-52|Habakkuk 1-3|II Kings 25|II Chron 36|Lam 1-2|Lam 3-5
Obadiah|Psalms 74, 79-80, 82|Psalms 101, 103|Psalms 137, 147, 149-150|Ezek 1-4|Ezek 5-8|Ezek 9-12
Ezek 13-15|Ezek 16-17|Ezek 18-20|Ezek 21-22|Ezek 23-24|Ezek 25-28|Ezek 29-32
Ezek 33-35|Ezek 36-38|Ezek 39-40|Ezek 41-43|Ezek 44-46|Ezek 47-48|Daniel 1-3
Daniel 4-6|Daniel 7-9|Daniel 10-12|Ezra 1-3|Ezra 4-6|Haggai 1-2|Zech 1-4
Zech 5-9|Zech 10-14|Esther 1-3|Esther 4-7|Esther 8-10|Ezra 7-10|Neh 1-3
Neh 4-6|Neh 7-9|Neh 10-11|Neh 12-13|Malachi 1-4|Joel 1-3|Psalms 25, 29, 36
Psalms 39, 47, 53, 55, 60-62|Psalms 63-68|Psalms 69, 75-77, 81, 83|Psalms 88, 91-93, 96, 100|Psalms 104, 107, 111-118|Psalms 119:89-176|Psalms 120-126, 128-130, 132-136
Psalms 140-142, 146, 148|I Chron 11-14|I Chron 15-19|I Chron 20|II Chron 2-5|II Chron 6-9|Psalms 14, 23-24
Matt 1-4|Matt 5-7|Matt 8-10|Matt 11-13|Matt 14-16|Matt 17-19|Matt 20-22
Matt 23-25|Matt 26-28|Mark 1-3|Mark 4-6|Mark 7-9|Mark 10-12|Mark 13-14
Mark 15-16|Luke 1-3|Luke 4-6|Luke 7-9|Luke 10-12|Luke 13-15|Luke 16-18
Luke 19-21|Luke 22-24|John 1-3|John 4-6|John 7-9|John 10-12|John 13-15
John 16-18|John 19-21|Acts 1-3|Acts 4-6|Acts 7-8|Acts 9-10|Acts 11-12
Acts 13-14|James 1-5|Gal 1-3|Gal 4-6|Acts 15-16|I Thes 1-5|II Thes 1-3
Acts 17-18|I Cor 1-4|I Cor 5-8|I Cor 9-11|I Cor 12-14|I Cor 15-16|II Cor 1-4
II Cor 5-9|II Cor 10-13|Acts 19-20|Rom 1-4|Rom 5-8|Rom 9-12|Rom 13-16
Acts 21-23|Acts 24-26|Acts 27-28|Eph 1-3|Eph 4-6|Phil 1-4|Col 1-4
Philemon|I Tim 1-6|Titus 1-3, II Tim 1-4|I Peter 1-5|II Peter 1-3, Jude|Heb 1-7|Heb 8-13`;
const DAYS=["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
const PLANS={
 topical:[...Array(52)].map((_,w)=>{const o={week:w+1};DAYS.forEach(d=>o[d]=T[d][w]);return o}),
 chrono:CHRONO.trim().split('\n').map((l,w)=>{const p=l.split('|'),o={week:w+1};DAYS.forEach((d,i)=>o[d]=p[i]);return o})
};

/* ---- daily moments: [thought, do this today, prayer] ---- */
const M={
faith:{name:"Her Faith",items:[
 ["You don't have to have it all together to come to God. He's not waiting for the cleaned-up version of you. He wants this one, today, coffee and all.","Before you check your phone tomorrow, open your Bible first. Just once, see how it feels.","Lord, I come as I am. Meet me here."],
 ["Faith isn't a feeling you wait for. It's a step you take, often while your knees are still shaking.","Name one thing you've been afraid to trust God with. Say it out loud to Him.","Jesus, I trust You with the thing I've been holding back."],
 ["Mary sat at Jesus' feet while Martha ran the kitchen. Jesus didn't say the dishes didn't matter. He said Mary chose what wouldn't be taken from her.","Sit for five quiet minutes today. No list, no phone. Just be with Him.","Lord, quiet the noise in me so I can hear You."],
 ["God's love for you isn't based on your best week. It was settled at the cross before you did a single thing right.","Write 'I am loved' on a sticky note and put it on your bathroom mirror.","Father, let me believe I'm loved on the days I don't feel lovely."],
 ["Worship isn't only Sunday singing. It's folding laundry with a grateful heart and speaking kindly when you're tired.","Turn on a worship song while you do the most boring chore of your day.","Make my ordinary work an offering to You."],
 ["The women at the tomb went early, carrying what they had, not knowing how the stone would move. God moved it anyway.","Do the next faithful thing today, even if you can't see how it all works out.","Lord, move the stones I can't move."],
 ["Prayer doesn't need fancy words. 'Help' is a whole prayer. So is 'Thank You.'","Set three phone alarms today. Each time it goes off, pray one sentence.","Teach me to talk with You all day long."],
 ["Your faith is being watched, not to judge you but to learn from you. Someone is braver because you keep showing up.","Tell someone one way God has been faithful to you this year.","Use my story to point someone to You."]]},
marriage:{name:"Her Marriage",items:[
 ["Men need respect the way women need to feel loved. Your words can be the place he gets refilled after the world drains him.","Text him one specific thing you admire about who he is, not just what he does.","Lord, make my words a refuge for my husband."],
 ["'The wise woman builds her house, but the foolish pulls it down with her own hands.' Every day, our words do one or the other.","Catch yourself before one criticism today and swap it for a thank you.","Help me build my home with my words, not tear it down."],
 ["He might never say it, but he wonders if he's enough: as a provider, a dad, a husband. You have the power to answer that.","Tell him, 'You're a good dad,' or 'I'm proud of you,' and mean it.","God, let my husband know he is enough in You."],
 ["Pray for your husband more than you complain about him. You'll be amazed which one changes the marriage.","Pray for him by name for two minutes: his work, his heart, his walk with God.","Lord, cover my husband today. Guard his mind and his heart."],
 ["Remember who you were when you first fell for him? He's still in there under the bills and the busy.","Plan one small thing just for the two of you this week, even 20 minutes on the porch.","Rekindle what time and stress have dimmed."],
 ["Cheer for him in front of the kids. They learn how to treat their dad, and their future spouse, by watching you.","Brag on him at dinner tonight where the kids can hear.","Let our children see a marriage that honors You."],
 ["Grace in marriage isn't pretending things don't hurt. It's choosing not to keep score.","Let go of one old frustration you've been holding. Don't bring it up again.","Help me forgive like You've forgiven me."],
 ["Your husband is not your enemy. The real enemy would love you two divided. Stand on the same side.","When tension rises today, say, 'We're on the same team,' and mean it.","Make us one, Lord. Guard our marriage."]]},
people:{name:"Her People",items:[
 ["Whether you're single, waiting, or walking through loss, your life is not on hold. God is writing a full story right now.","Write down three people God has put in your life this season. Thank Him for each.","Lord, help me see the life You've already given me."],
 ["Encouragement is a gift you can give anyone: your dad, your brother, your boss, the cashier who looks worn out.","Tell a man in your life (dad, brother, friend, pastor) that you see how hard he works.","Make me someone who builds people up."],
 ["Contentment isn't settling. It's trusting that God's timing is kind, even when it's slow.","When you feel the ache of waiting today, turn it into a one-line prayer.","I trust Your timing with my heart."],
 ["You are not half of anything. In Christ you are whole, chosen, and fully loved right now.","Do one thing today that makes you feel alive, just because.","Remind me I am already whole in You."],
 ["Pray for the people closest to you as if their lives depend on it. In some ways, they do.","Pray by name for three people in your life for one minute each.","Cover the people I love today, Lord."],
 ["Honoring your parents doesn't end when you grow up. It just looks different.","Call or text your mom or dad, or someone who's been like one to you.","Help me honor the people who raised me."],
 ["Ruth was a widow in a foreign land, and God still wrote her into the line of Jesus. Your season doesn't limit His plans.","Ask God, 'What do You want me to do with this season?' Listen.","Use this season of my life for Your glory."],
 ["Hospitality isn't about a perfect house. It's an open door and a pot of coffee.","Invite someone over or out this week. Keep it simple.","Make my life a welcoming place for others."]]},
kids:{name:"Her Kids",items:[
 ["Your kids won't remember a spotless house. They'll remember if you looked up from your phone when they talked.","Give each kid ten minutes of undivided eye contact today.","Lord, help me be present with my children."],
 ["You're the first picture of God's love your children ever see. No pressure, just grace. He fills in your gaps.","Tell each child, 'I love you, and there's nothing you can do to change that.'","Let my kids glimpse Your love through me."],
 ["Hannah prayed for her son before he was born and kept praying after she let him go. Your prayers outlive your presence.","Pray over each child by name tonight while they sleep.","I give my children to You. Guard their hearts."],
 ["Patience isn't never getting frustrated. It's pausing before you respond. Even a three-second pause changes everything.","When you feel the snap coming today, take one slow breath first.","Give me patience I don't have on my own."],
 ["Kids learn faith by watching it lived, not lectured. Let them catch you praying, reading, and saying sorry.","Let your kids see you reading your Bible today.","Make my faith something my children can see."],
 ["Every season of mothering is holy: the sleepless nights, the car-line chats, the teenage silence.","Write a short note and put it in a lunchbox, on a pillow, or in a text.","Thank You for the gift of being their mom."],
 ["When you mess up with your kids (we all do), saying sorry teaches them more than being perfect ever could.","If you snapped this week, go back and apologize. Then hug it out.","Teach me to repair quickly and love deeply."],
 ["You are raising world-changers, not just kids. Speak over them who God made them to be.","Tell each child one quality you see God building in them.","Grow my kids into who You created them to be."]]},
legacy:{name:"Her Legacy",items:[
 ["Not every woman is called to raise children, but every woman is called to pour into the next generation.","Encourage one younger woman or kid in your life today: a niece, a neighbor, a teen at church.","Show me who You want me to invest in."],
 ["Titus 2 asks older women to teach younger ones. Your experience, even your mistakes, is someone's roadmap.","Share one hard-won lesson with someone who's a few steps behind you.","Use what I've learned to help someone else."],
 ["Deborah was called 'a mother in Israel' because she led and strengthened her people. Spiritual mothering is real mothering.","Pray for the kids at your church or in your neighborhood by name.","Make me a spiritual mother to those who need one."],
 ["If you're longing for children, that ache is seen. God holds every tear, and your story isn't finished.","Write down your heart honestly in a prayer, whatever it is.","Lord, You see my longing. Hold me in it."],
 ["Your 'yes' to serving kids at church, coaching, or mentoring can change a family tree.","Look for one place you could serve kids or students this month.","Open a door for me to pour into others."],
 ["The things you build now (faith, character, kindness) are what you leave behind.","Do one kind thing today that no one will ever know about.","Let my life leave a mark that points to You."],
 ["Being an aunt, godmother, teacher, or friend is a sacred role. You might be the safe adult someone needs.","Send a card or text to a kid who's been on your heart.","Make me a safe place for the young people in my life."],
 ["Lois and Eunice passed faith to Timothy one ordinary day at a time. Faithfulness is quiet and powerful.","Tell someone younger how you came to know Jesus.","Let my faith outlive me."]]},
heart:{name:"Her Heart",items:[
 ["Comparison is the thief of joy, and Instagram is its getaway car. Her highlight reel isn't your behind-the-scenes.","Unfollow one account that always leaves you feeling 'less than.'","Free me from comparing myself to anyone but You."],
 ["You are fearfully and wonderfully made. Not 'will be once you lose the weight.' Already.","Look in the mirror and thank God for one thing you've always criticized.","Help me see myself the way You see me."],
 ["Anxiety lies. It says everything depends on you. God says, 'Cast your cares on Me, because I care for you.'","Write your top worry on paper, pray over it, and physically set it down.","I hand You what I can't carry."],
 ["It's okay to not be okay. Even Jesus wept. Tears aren't weakness; they're honesty before God.","Tell a trusted friend or God exactly how you're really doing.","Meet me in my hard places, Lord."],
 ["You can't pour from an empty cup. Rest isn't selfish; God commanded it.","Take 20 minutes for yourself today without guilt: a walk, a bath, a nap.","Teach me to rest in You without guilt."],
 ["Your worth was never in your productivity, your size, or your follower count. It was settled at the cross.","Write: 'My worth is not up for debate.' Read it whenever you doubt.","Root my identity in You alone."],
 ["Bitterness is like drinking poison and expecting the other person to suffer. Forgiveness sets you free.","Pray a blessing over someone who hurt you, even if your voice shakes.","Help me forgive and be free."],
 ["God rejoices over you with singing. Let that sink in: the Creator of the universe sings over you.","Spend two minutes thanking God for five specific things in your life right now.","Thank You for delighting in me."]]},
home:{name:"Her Home",items:[
 ["Your home doesn't need to be Pinterest-perfect to be a place of peace. Peace starts with the woman inside it.","Light a candle or play soft music before the family gets home.","Make my home a place of peace."],
 ["The Proverbs 31 woman wasn't a superwoman. She was faithful in her season, and her family called her blessed.","Do one thing today with excellence, even if it's small.","Help me be faithful in the little things."],
 ["Whether you work outside the home, inside it, or both, your work matters to God. It's an act of worship.","Before you start work today, pray over your tasks.","Bless the work of my hands."],
 ["The table is holy ground. Some of the most important conversations happen over spaghetti.","Have one meal together tonight with no phones. Ask everyone their high and low.","Make our table a place of connection."],
 ["Chaos is normal. Sticky floors, unfolded laundry, crumbs in the car: they mean a family lives here.","Choose one area to let go of perfectionism today. Breathe.","Free me from the pressure to be perfect."],
 ["Speak life in your home. The atmosphere of a house often follows the tone of its mama.","Greet each person who walks in today with a genuine smile.","Let my voice bring life to my home."],
 ["Saying no to good things makes room for the best things. Guard your family's time.","Cancel or decline one thing that's stretching you too thin.","Give me wisdom to protect my family's time."],
 ["Gratitude turns what we have into enough. Your home is full of gifts disguised as chores.","As you clean today, thank God for each person whose mess you're picking up.","Turn my complaints into thanksgiving."]]},
sisters:{name:"Her Sisters",items:[
 ["Women weren't made to do life alone. Who's in your circle? Who knows the real you?","Text a friend: 'How are you really doing?' and wait for the real answer.","Give me deep, true friendships."],
 ["Celebrate other women's wins like they're your own. There's no shortage of blessings in God's kingdom.","Congratulate a woman on something she's accomplished, out loud or in writing.","Make me a cheerleader for other women."],
 ["Mary ran to Elizabeth when her life turned upside down. Who do you run to? Who runs to you?","Reach out to someone who's going through something hard right now.","Make me a safe place for my sisters."],
 ["Gossip feels like connection, but it's poison. Real friendship protects reputations.","If a conversation turns to gossip today, gently change the subject.","Guard my tongue and my friendships."],
 ["Ruth told Naomi, 'Where you go, I will go.' Loyal friendship is rare and beautiful.","Show up for a friend this week: a meal, a coffee, a visit.","Help me be a loyal friend."],
 ["Ask for help. It's not weakness. Letting others serve you is a gift to them, too.","Let someone help you with something this week, and say thank you.","Humble me to receive help."],
 ["Pray for your friends more than you talk about them. Prayer is the deepest kind of love.","Pray for three friends by name today. Then text one of them that you did.","Bless my friends in ways only You can."],
 ["Friendship sometimes needs repair. Pride keeps us apart; humility brings us back.","Reach out to a friend you've drifted from or had friction with.","Restore what's broken in my friendships."]]},
strength:{name:"Her Strength",items:[
 ["'God is within her; she will not fall.' That's not a slogan. It's a promise.","When you feel weak today, say Psalm 46:5 out loud.","Be my strength when I have none left."],
 ["Strong women aren't the ones who never cry. They're the ones who keep getting back up.","Do one hard thing you've been putting off.","Give me courage to keep going."],
 ["Esther was afraid and went to the king anyway. Courage isn't the absence of fear; it's obedience in spite of it.","Do one thing today that scares you a little but that you know is right.","Make me brave like Esther."],
 ["Your body is a temple, not a project. Care for it out of gratitude, not shame.","Move your body for 15 minutes today: a walk, a stretch, a dance in the kitchen.","Help me care for the body You gave me."],
 ["You can do all things through Christ, not all things at once. Give yourself grace.","Cross one thing off your list that doesn't truly need to happen today.","Teach me to walk at Your pace."],
 ["Sabbath is a weekly reminder that the world keeps spinning without you. Rest is an act of trust.","Plan one real block of rest this weekend.","I trust You enough to rest."],
 ["Deborah led a nation, Jael drove a tent peg, Abigail stopped a war. God's women are strong.","Speak up for someone who needs a voice this week.","Use my strength to protect others."],
 ["You've survived 100% of your hardest days. God has carried you this far, and He won't drop you now.","Write down one hard season God brought you through. Thank Him for it.","Thank You for carrying me."]]}
};
const THEME_FOR={sunday:'faith',monday:'marriage',tuesday:'kids',wednesday:'heart',thursday:'home',friday:'sisters',saturday:'strength'};

const NOTES=[
 "I'm so proud of the man you are. Thank you for everything you do for us.",
 "I was just thinking about you and smiling. I'd choose you all over again.",
 "You're an amazing dad. The kids are so lucky to have you.",
 "I see how hard you work. You don't hear it enough: thank you.",
 "Praying for you today. You've got this, and I've got you.",
 "Still my favorite person to come home to. Can't wait to see you tonight.",
 "I respect you so much. I love doing life with you.",
 "Thanks for being my rock. I don't say it enough, but I notice.",
 "Remember when we first met? I'm still that into you. 😊",
 "You make me feel safe. Thank you for leading our family."
];
const FRIEND_NOTES=[
 "Hey! Just thinking about you and praying for you today. How are you really doing?",
 "You're such a good friend. Thank you for being in my life. 💛",
 "I'm reading through the Bible this year and you came to mind. Praying for you today!",
 "Coffee soon? I miss you!",
 "Proud of you, friend. You're doing better than you think.",
 "Whatever you're carrying today, you're not alone. Love you!"
];
const BLESSINGS=[
 "The Lord bless you and keep you. The Lord make His face shine on you and be gracious to you. The Lord turn His face toward you and give you peace.",
 "You are loved, you are chosen, and God has big plans for you.",
 "May you grow strong and brave, and may you always know how much God loves you.",
 "God made you on purpose. There's no one else like you.",
 "May the Lord guard your heart and your mind tonight and always.",
 "You are a gift to our family. I'm so glad God gave you to me.",
 "May you love God with all your heart and love others like Jesus does.",
 "Sleep in peace. God is watching over you, and so am I."
];

/* ---- 52 women of the Bible ---- */
const WOMEN=[
 ["Eve","The first woman","Made by God's own hands, she knew both paradise and failure, and God still clothed her and gave her a future.","Genesis 2–3"],
 ["Sarah","Laughed, then believed","Promised a son at 90, she laughed. God kept His word anyway and named her a mother of nations.","Genesis 18, 21"],
 ["Hagar","Seen by God","Running away and alone in the desert, she gave God a name: 'the God who sees me.'","Genesis 16"],
 ["Rebekah","Ready to go","She said 'I will go' to a future she couldn't see and became part of God's promise.","Genesis 24"],
 ["Leah","Unchosen, never forgotten","Overlooked by her husband, she found her worth in God and became mother of Judah, the line of Jesus.","Genesis 29"],
 ["Rachel","Longing and hope","She knew the ache of waiting for a child and cried out honestly to God, who remembered her.","Genesis 30"],
 ["Shiphrah and Puah","Brave midwives","They defied Pharaoh to save Hebrew baby boys, and God gave them families of their own.","Exodus 1"],
 ["Jochebed","A mother's faith","She hid her baby in a basket on the Nile and trusted God to do what she couldn't. That baby was Moses.","Exodus 2"],
 ["Miriam","Worship leader","She grabbed a tambourine and led the women in song on the far side of the Red Sea.","Exodus 15"],
 ["Zelophehad's daughters","They asked boldly","Five sisters asked Moses for their father's inheritance, and God said, 'They are right.'","Numbers 27"],
 ["Rahab","Redeemed past","A woman with a past hid God's spies, and her faith put her in the family line of Jesus.","Joshua 2, 6"],
 ["Achsah","Asked for more","She asked her father for land with springs of water, and she got both upper and lower springs.","Joshua 15"],
 ["Deborah","Judge and leader","A prophet and judge who led Israel with wisdom and courage, called 'a mother in Israel.'","Judges 4–5"],
 ["Jael","Courage at home","Using what was in her tent, she ended a war and was called 'most blessed among women.'","Judges 4"],
 ["Manoah's wife","Heard from heaven","God's angel came to her first with news of a son, Samson, and she believed.","Judges 13"],
 ["Naomi","Bitter to blessed","She lost everything and said, 'Call me bitter.' God restored her through a loyal daughter-in-law.","Ruth 1, 4"],
 ["Ruth","Loyal love","'Where you go I will go.' Her faithfulness led her to Boaz and into the line of King David.","Ruth 1–4"],
 ["Hannah","She poured out her soul","Mocked and childless, she prayed so hard she was thought drunk. God answered with Samuel.","1 Samuel 1–2"],
 ["Abigail","Wise peacemaker","Married to a foolish man, she stepped in with wisdom and humility and stopped David from bloodshed.","1 Samuel 25"],
 ["Michal","Love and loss","She loved David and saved his life, yet later despised his worship. A warning to guard our hearts.","1 Samuel 19; 2 Samuel 6"],
 ["Bathsheba","Grace after harm","Wronged by a king and grieving deeply, she was still part of God's story, mother of Solomon.","2 Samuel 11–12"],
 ["Rizpah","A mother's vigil","She guarded the bodies of her sons for months, and her faithful grief moved a king to act.","2 Samuel 21"],
 ["The Queen of Sheba","Seeker of wisdom","She traveled far with hard questions and left praising the God of Israel.","1 Kings 10"],
 ["The widow of Zarephath","Last bit of flour","She shared her last meal with Elijah, and her jar never ran dry.","1 Kings 17"],
 ["The Shunammite woman","Hospitable and steady","She built a room for Elijah's successor, and when tragedy struck she said, 'It is well.'","2 Kings 4"],
 ["Jehosheba","She hid a prince","She risked her life to hide baby Joash from a murderous queen, saving David's royal line.","2 Kings 11"],
 ["Huldah","Prophetess","When the lost Book of the Law was found, the king's men went to her to hear what God was saying.","2 Kings 22"],
 ["Esther","For such a time","An orphan turned queen, she risked her life: 'If I perish, I perish.' God saved her people.","Esther 4"],
 ["The Proverbs 31 woman","Worth more than rubies","Strong, wise, generous, and kind. Her children rise up and call her blessed.","Proverbs 31"],
 ["Elizabeth","Blessed in old age","Waiting for years, she became the mother of John the Baptist and spoke blessing over Mary.","Luke 1"],
 ["Mary, mother of Jesus","Let it be","A teenage girl who said, 'I am the Lord's servant,' and carried the Savior of the world.","Luke 1–2"],
 ["Anna","Faithful waiting","A widow who worshiped in the temple for decades and was there the day baby Jesus came.","Luke 2"],
 ["Peter's mother-in-law","Healed to serve","Jesus took her hand and healed her fever, and she got up and served Him.","Mark 1"],
 ["The woman at the well","Fully known, fully loved","Jesus knew her whole story and offered her living water. She ran to tell her town.","John 4"],
 ["The woman who anointed Jesus","Extravagant love","She washed His feet with her tears. Jesus said, 'Her many sins have been forgiven.'","Luke 7"],
 ["Joanna","Generous supporter","A woman of means who used her resources to support Jesus' ministry and was at the empty tomb.","Luke 8, 24"],
 ["The woman with the issue of blood","Reach out","After twelve years of suffering she touched His robe. Jesus called her 'Daughter.'","Mark 5"],
 ["Jairus' daughter","Talitha koum","Jesus took the girl's hand and said, 'Little girl, get up!' And she did.","Mark 5"],
 ["The Syrophoenician woman","Persistent faith","She wouldn't give up asking for her daughter's healing, and Jesus praised her great faith.","Mark 7"],
 ["The bent-over woman","Set free","Bent over for 18 years, she stood up straight at Jesus' touch and praised God.","Luke 13"],
 ["Martha","Busy and beloved","Worried about many things, she was invited to rest, and she confessed Jesus as the Christ.","Luke 10; John 11"],
 ["Mary of Bethany","At His feet","She chose the better thing and later poured costly perfume on Jesus to honor Him.","Luke 10; John 12"],
 ["The widow with two coins","Gave it all","She gave two tiny coins, and Jesus said she gave more than everyone else.","Mark 12"],
 ["The woman caught in adultery","Neither do I condemn you","Dragged into public shame, she met a Savior who sent her accusers away and set her free.","John 8"],
 ["Mary Magdalene","First witness","Freed by Jesus, she followed Him to the cross and was the first to see Him risen.","John 20"],
 ["Rhoda","Joyful servant","She was so excited Peter was free that she forgot to open the door!","Acts 12"],
 ["Tabitha (Dorcas)","Known for kindness","Always doing good and helping the poor. When she died, God raised her back to life.","Acts 9"],
 ["Lydia","Open heart, open home","A businesswoman whose heart God opened. She opened her home to the first church in Europe.","Acts 16"],
 ["Priscilla","Partner in ministry","With her husband Aquila she taught the Word, hosted church, and risked her life for Paul.","Acts 18; Romans 16"],
 ["Phoebe","Trusted servant","A leader in her church, trusted to carry Paul's letter to the Romans.","Romans 16"],
 ["Lois and Eunice","Faith passed down","A grandmother and mother whose sincere faith shaped young Timothy.","2 Timothy 1"],
 ["The Bride","Ready and radiant","At the end of the story, God's people are a bride made ready, dressed in bright, clean linen.","Revelation 19, 21"]
];

const VERSES=[
 ["She is clothed with strength and dignity, and she laughs without fear of the future.","Proverbs 31:25"],
 ["God is within her, she will not fall; God will help her at break of day.","Psalm 46:5"],
 ["Those who look to him are radiant; their faces are never covered with shame.","Psalm 34:5"],
 ["I praise you because I am fearfully and wonderfully made.","Psalm 139:14"],
 ["The LORD your God is with you... he will rejoice over you with singing.","Zephaniah 3:17"],
 ["The wise woman builds her house, but with her own hands the foolish one tears hers down.","Proverbs 14:1"],
 ["Charm is deceptive, and beauty is fleeting; but a woman who fears the LORD is to be praised.","Proverbs 31:30"],
 ["She speaks with wisdom, and faithful instruction is on her tongue.","Proverbs 31:26"],
 ["Blessed is she who has believed that the Lord would fulfill his promises to her!","Luke 1:45"],
 ["Come to me, all you who are weary and burdened, and I will give you rest.","Matthew 11:28"],
 ["Do not be anxious about anything, but in every situation, by prayer and petition, present your requests to God.","Philippians 4:6"],
 ["His mercies never fail. They are new every morning; great is your faithfulness.","Lamentations 3:22–23"],
 ["Do not fear, for I have redeemed you; I have summoned you by name; you are mine.","Isaiah 43:1"],
 ["Your beauty should be that of your inner self, the unfading beauty of a gentle and quiet spirit.","1 Peter 3:4"],
 ["And who knows but that you have come to your royal position for such a time as this?","Esther 4:14"],
 ["Her children arise and call her blessed; her husband also, and he praises her.","Proverbs 31:28"],
 ["Those who hope in the LORD will renew their strength. They will soar on wings like eagles.","Isaiah 40:31"]
];

window.R52={PLANS,DAYS,M,THEME_FOR,NOTES,FRIEND_NOTES,BLESSINGS,WOMEN,VERSES};
})();
