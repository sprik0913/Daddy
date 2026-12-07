{
const {PLANS,DAYS,M,THEME_FOR,NOTES,FRIEND_NOTES,BLESSINGS,WOMEN,VERSES}=window.R52;
const SHARE_URL='https://claude.ai/artifact/G5YQfG7wHbRgGtSKjhXT3M';  // set to the public link once shared
const CATS={sunday:"Letters",monday:"Law",tuesday:"History",wednesday:"Psalms",thursday:"Wisdom",friday:"Prophets",saturday:"Gospels & Acts"};
const BOOKS={Gen:['Genesis','GEN'],Exo:['Exodus','EXO'],Lev:['Leviticus','LEV'],Num:['Numbers','NUM'],Deut:['Deuteronomy','DEU'],Joshua:['Joshua','JOS'],Judges:['Judges','JDG'],Ruth:['Ruth','RUT'],
 'I Sam':['1 Samuel','1SA'],'II Sam':['2 Samuel','2SA'],'I Kings':['1 Kings','1KI'],'II Kings':['2 Kings','2KI'],'I Chron':['1 Chronicles','1CH'],'II Chron':['2 Chronicles','2CH'],Ezra:['Ezra','EZR'],Neh:['Nehemiah','NEH'],Esther:['Esther','EST'],
 Job:['Job','JOB'],Psalms:['Psalms','PSA'],Prov:['Proverbs','PRO'],Eccl:['Ecclesiastes','ECC'],Song:['Song of Songs','SNG'],Isaiah:['Isaiah','ISA'],Jer:['Jeremiah','JER'],Jeremiah:['Jeremiah','JER'],Lam:['Lamentations','LAM'],Lamentations:['Lamentations','LAM'],
 Ezek:['Ezekiel','EZK'],Daniel:['Daniel','DAN'],Hosea:['Hosea','HOS'],Joel:['Joel','JOL'],Amos:['Amos','AMO'],Obadiah:['Obadiah','OBA'],Jonah:['Jonah','JON'],Micah:['Micah','MIC'],Nahum:['Nahum','NAM'],Habakkuk:['Habakkuk','HAB'],Zephaniah:['Zephaniah','ZEP'],Haggai:['Haggai','HAG'],Zech:['Zechariah','ZEC'],Malachi:['Malachi','MAL'],
 Matt:['Matthew','MAT'],Mark:['Mark','MRK'],Luke:['Luke','LUK'],John:['John','JHN'],Acts:['Acts','ACT'],Rom:['Romans','ROM'],'I Cor':['1 Corinthians','1CO'],'II Cor':['2 Corinthians','2CO'],Gal:['Galatians','GAL'],Eph:['Ephesians','EPH'],Phil:['Philippians','PHP'],Col:['Colossians','COL'],
 'I Thes':['1 Thessalonians','1TH'],'II Thes':['2 Thessalonians','2TH'],'I Tim':['1 Timothy','1TI'],'II Tim':['2 Timothy','2TI'],Titus:['Titus','TIT'],Philemon:['Philemon','PHM'],Heb:['Hebrews','HEB'],James:['James','JAS'],
 'I Peter':['1 Peter','1PE'],'II Peter':['2 Peter','2PE'],'I John':['1 John','1JN'],'II John':['2 John','2JN'],'III John':['3 John','3JN'],Jude:['Jude','JUD'],Rev:['Revelation','REV']};
// chapter counts for books read whole in one day
const WHOLE={RUT:4,LAM:5,'2TH':3,TIT:3,PHM:1,'2PE':3,'2JN':1,'3JN':1,JUD:1,JOL:3,OBA:1,JON:4,MIC:7,NAM:3,HAB:3,ZEP:3,HAG:2,MAL:4};
const BOOK_RE=/(^|, )((?:I{1,3} )?[A-Za-z]+)/g;
const nice=ref=>ref.replace(BOOK_RE,(m,p,b)=>p+(BOOKS[b]?BOOKS[b][0]:b)).replace(/(\d)-(\d)/g,'$1–$2');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const CHECK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2"><path d="M4 12l5 5L20 6"/></svg>';
const PLAY='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>';
const inPreview=/claude\.ai$|claudeusercontent|claude\.site/.test(location.hostname)||!location.protocol.startsWith('http');

/* ---------- state ---------- */
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parseDate=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const nextSunday=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+((7-d.getDay())%7));return d};
let route=store.get('r52.plan')||'topical';
let start=store.get('r52.start')||iso(nextSunday());
let done=new Set(JSON.parse(store.get('r52.done')||'[]'));
let married=store.get('r52.married')!=='0', kids=store.get('r52.kids')!=='0';
function save(){store.set('r52.plan',route);store.set('r52.start',start);store.set('r52.done',JSON.stringify([...done]));store.set('r52.married',married?'1':'0');store.set('r52.kids',kids?'1':'0')}
function dayIndex(){const s=parseDate(start),n=new Date();n.setHours(0,0,0,0);return Math.round((n-s)/864e5)}
function curDay(){const i=dayIndex();return i<0?1:i>=364?364:i+1}
function dateFor(n){const d=parseDate(start);d.setDate(d.getDate()+n-1);return d}
function reading(n){const w=Math.floor((n-1)/7),k=DAYS[(n-1)%7];return{ref:PLANS[route][w][k],cat:route==='topical'?CATS[k]:'',week:w+1,key:k}}
function moment(n){const r=reading(n);let t=THEME_FOR[r.key];if(t==='marriage'&&!married)t='people';if(t==='kids'&&!kids)t='legacy';
  const set=M[t],i=(r.week-1+DAYS.indexOf(r.key))%set.items.length;return{t,name:set.name,item:set.items[i],week:r.week}}
const fmt=(d,o)=>d.toLocaleDateString(undefined,o);
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),2400)}
function setDone(n,v){n=+n;(v??!done.has(n))?done.add(n):done.delete(n);save();renderAll()}
function setStart(v){if(!v)return;start=v;save();renderAll(true)}
function setRoute(r){route=r;save();renderAll(true)}
async function copy(text,msg){try{await navigator.clipboard.writeText(text);toast(msg||'Copied');return true}catch(e){toast('Press and hold to copy');return false}}

function rowHTML(n,isNow){const r=reading(n),on=done.has(n);
  return `<div class="row${isNow?' now':''}"><button type="button" class="check" data-done="${n}" aria-pressed="${on}" aria-label="Mark day ${n} complete">${CHECK}</button>
  <div><div class="d">${isNow?'Today · ':''}${fmt(dateFor(n),{weekday:'short',month:'short',day:'numeric'})} · Day ${n}</div><div class="r">${nice(r.ref)}</div><div class="c">${r.cat?r.cat+' · ':''}${moment(n).name}</div></div>
  <button type="button" class="play" data-play="${n}" aria-label="Listen to day ${n}">${PLAY}</button></div>`}

/* ---------- TODAY ---------- */
function renderToday(){
  const idx=dayIndex(), n=curDay(), r=reading(n), before=idx<0, after=idx>=364;
  const h=new Date().getHours(), hi=h<12?'Good morning':h<17?'Good afternoon':'Good evening';
  const name=store.get('r52.name');
  $('#tHello').textContent=before?`Starts ${fmt(dateFor(1),{weekday:'long'})}`:after?'You did it. 52 weeks.':`${hi}${name?', '+name:''}`;
  $('#tDate').textContent=fmt(new Date(),{weekday:'long',month:'long',day:'numeric'});
  $('#tKick').textContent=before?`Day 1 · ${fmt(dateFor(1),{weekday:'short',month:'short',day:'numeric'})}`:after?'Finished':`Today's reading · Day ${n} of 364`;
  $('#tRef').textContent=nice(r.ref);
  $('#tCat').textContent=r.cat?`Week ${r.week} · ${r.cat}`:`Week ${r.week}`;
  const isDone=done.has(n),b=$('#tDone');b.classList.toggle('done',isDone);b.querySelector('span').textContent=isDone?'Done today':'Mark complete';
  let st=0;if(!before){let k=done.has(n)?n:n-1;while(k>0&&done.has(k)){st++;k--}}const se=$('#tStreak');se.textContent=`${st} days in a row`;se.hidden=st<2;
  const pct=Math.round(done.size/364*100),cw=Math.ceil(n/7);let sg='';
  for(let w=1;w<=52;w++){let c=0;for(let k=(w-1)*7+1;k<=w*7;k++)if(done.has(k))c++;sg+=`<i class="${c===7?'full':c?'part':''}${!before&&w===cw?' cur':''}"></i>`}
  $('#tSeg').innerHTML=sg;
  $('#tDayOf').textContent=before?`Starts in ${-idx} day${-idx>1?'s':''}`:`Week ${cw} of 52`;$('#tPct').textContent=`${done.size} of 364 read · ${pct}%`;
  $('#tNote').innerHTML=before?`Your plan starts ${fmt(dateFor(1),{weekday:'long'})}. <button class="link-btn" type="button" id="tNow">Start today instead</button>`:'';
  const tn=$('#tNow');if(tn)tn.onclick=()=>{setStart(iso(new Date()));toast('Starting today')};
  renderMoment(n);
  const wo=WOMEN[r.week-1];
  $('#wow').innerHTML=`<div class="ini" aria-hidden="true">${esc(wo[0][0])}</div><div><div class="kicker">Woman of the week · Week ${r.week}</div><h3>${esc(wo[0])}</h3><p><b>${esc(wo[1])}.</b> ${esc(wo[2])}</p><cite>Read her story: ${esc(wo[3])}</cite></div>`;
  const v=VERSES[(Math.max(0,idx))%VERSES.length];$('#vText').textContent=`“${v[0]}”`;$('#vRef').textContent=v[1];
  const w0=(r.week-1)*7+1;let html='';for(let k=w0;k<w0+7;k++)html+=rowHTML(k,!before&&!after&&k===n);
  $('#tWeek').innerHTML=html;$('#tWeekLbl').textContent=`Week ${r.week}`;
}
let jDay=0;
function renderMoment(n){
  const m=moment(n),[th,dd,pr]=m.item;
  $('#mKick').textContent=`Her moment · ${fmt(dateFor(n),{weekday:'long'})}`;
  $('#mTheme').textContent=m.name;$('#mThought').textContent=th;$('#mDo').textContent=dd;$('#mPray').textContent=pr;
  let acts='';const seed=n;
  if(m.t==='marriage') acts=`<button class="btn sm primary" type="button" data-note="${seed%NOTES.length}">Copy a sweet text for him</button>`;
  if(m.t==='sisters'||m.t==='people') acts=`<button class="btn sm primary" type="button" data-fnote="${seed%FRIEND_NOTES.length}">Copy a text for a friend</button>`;
  if(m.t==='kids') acts=`<p style="width:100%;font-size:.98rem"><b>Speak this over them tonight:</b> <i>${esc(BLESSINGS[m.week%BLESSINGS.length])}</i></p>`;
  $('#mActs').innerHTML=acts;$('#mActs').hidden=!acts;
  jDay=n;const ta=$('#mJournal');if(document.activeElement!==ta)ta.value=store.get('r52.j.'+n)||'';
}
$('#mJournal').addEventListener('input',e=>{store.set('r52.j.'+jDay,e.target.value);$('#mSaved').textContent='Saved.';clearTimeout(renderMoment.t);renderMoment.t=setTimeout(()=>$('#mSaved').textContent='Saved on this phone as you type.',1500)});
$('#tListen').onclick=()=>openPlayer(curDay());
$('#tDone').onclick=()=>{const n=curDay();setDone(n);toast(done.has(n)?'Beautiful. See you tomorrow.':'Unmarked')};

/* ---------- PLAN ---------- */
let openWeeks=new Set();
function renderPlan(jump){
  $$('[data-route]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.route===route));
  $('#routeNote').textContent=route==='topical'?'A different part of the Bible each day of the week: Letters, Law, History, Psalms, Wisdom, Prophets, and the Gospels and Acts.':'The Bible in the order events happened, from Creation to Revelation.';
  $('#pStart').value=start;$('#jStart').value=start;
  const n=curDay(),cw=Math.ceil(n/7),idx=dayIndex();
  if(jump||!openWeeks.size)openWeeks=new Set([cw]);
  let html='';
  for(let w=1;w<=52;w++){
    let c=0;for(let k=(w-1)*7+1;k<=w*7;k++)if(done.has(k))c++;
    const d1=dateFor((w-1)*7+1),d7=dateFor(w*7);
    let rows='';if(openWeeks.has(w))for(let k=(w-1)*7+1;k<=w*7;k++)rows+=rowHTML(k,idx>=0&&idx<364&&k===n);
    html+=`<details class="wk${w===cw?' cur':''}" data-w="${w}"${openWeeks.has(w)?' open':''}><summary><div><b>Week ${w}</b>${w===cw?'<span class="tag">Now</span>':''}<span class="dt">${fmt(d1,{month:'short',day:'numeric'})} – ${fmt(d7,{month:'short',day:'numeric'})}</span><span class="who">${esc(WOMEN[w-1][0])}</span></div><span class="cnt">${c}/7<i>${[...Array(7)].map((_,q)=>`<b class="${done.has((w-1)*7+q+1)?'on':''}"></b>`).join('')}</i></span></summary><div class="list">${rows}</div></details>`;
  }
  $('#weeks').innerHTML=html;
  $$('#weeks details').forEach(d=>d.addEventListener('toggle',()=>{const w=+d.dataset.w;if(d.open){openWeeks.add(w);const L=d.querySelector('.list');if(!L.innerHTML){let rows='';for(let k=(w-1)*7+1;k<=w*7;k++)rows+=rowHTML(k,idx>=0&&idx<364&&k===n);L.innerHTML=rows}}else openWeeks.delete(w)}));
  if(jump&&location.hash==='#plan'){const el=$(`#weeks details[data-w="${cw}"]`);if(el&&cw>1)setTimeout(()=>el.scrollIntoView({block:'start',behavior:'smooth'}),60)}
}
$$('[data-route]').forEach(b=>b.onclick=()=>setRoute(b.dataset.route));
$('#pStart').onchange=e=>setStart(e.target.value);
$('#jStart').onchange=e=>{setStart(e.target.value);toast('Start date saved')};
$('#jToday').onclick=()=>{setStart(iso(new Date()));toast('Starting today')};

/* ---------- season ---------- */
function markSeason(){$$('[data-season]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.season==='married'?married:kids))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-season]');if(!b)return;
  if(b.dataset.season==='married')married=!married;else kids=!kids;save();markSeason();renderAll()});
markSeason();

/* ---------- SETUP: calendar ---------- */
$('#jIcs').onclick=()=>{
  const [hh,mm]=($('#jTime').value||'06:00').split(':').map(Number);const pad=x=>String(x).padStart(2,'0');
  const ymd=d=>`${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`;const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Radiant52//Plan//EN','CALSCALE:GREGORIAN'];
  const endT=hh*60+mm+15,eh=Math.floor(endT/60)%24,em=endT%60;
  for(let n=1;n<=364;n++){const d=dateFor(n),r=reading(n),m=moment(n);
    L.push('BEGIN:VEVENT',`UID:r52-${route}-${start}-${n}@radiant52`,`DTSTAMP:${stamp}`,`DTSTART:${ymd(d)}T${pad(hh)}${pad(mm)}00`,`DTEND:${ymd(d)}T${pad(eh)}${pad(em)}00`,`SUMMARY:Radiant52 Day ${n}: ${nice(r.ref)}`,`DESCRIPTION:Week ${r.week} · ${m.name}\\nDo this today: ${m.item[1].replace(/[,;]/g,'\\$&')}`,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Radiant52 reading','TRIGGER:PT0M','END:VALARM','END:VEVENT')}
  L.push('END:VCALENDAR');
  const note=$('#jIcsNote');
  if(inPreview){note.hidden=false;note.textContent='Downloads are blocked inside this preview. Open the shared link in Safari or Chrome and tap this button again to get the calendar file.'}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([L.join('\r\n')],{type:'text/calendar'}));a.download='radiant52-reminders.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);if(!inPreview)toast('Calendar file downloaded')}catch(e){}
};

/* ---------- shared clicks ---------- */
document.addEventListener('click',e=>{
  const c=e.target.closest('[data-done]');if(c){setDone(c.dataset.done);return}
  const p=e.target.closest('[data-play]');if(p){openPlayer(+p.dataset.play);return}
  const nt=e.target.closest('[data-note]');if(nt){copy(NOTES[+nt.dataset.note],'Copied. Paste it in a text to him 💛');return}
  const fn=e.target.closest('[data-fnote]');if(fn){copy(FRIEND_NOTES[+fn.dataset.fnote],'Copied. Send it to her!');return}
});

/* ---------- large text ---------- */
{const b=$('#bigBtn');const set=on=>{document.documentElement.classList.toggle('big',on);b.setAttribute('aria-pressed',on);store.set('r52.big',on?'1':'0')};set(store.get('r52.big')==='1');b.onclick=()=>set(!document.documentElement.classList.contains('big'))}

/* ---------- router ---------- */
function renderAll(jump){renderToday();renderPlan(jump)}
let invitedBy='';
function show(){
  let h=location.hash.slice(1);const joined=store.get('r52.joined')==='1';
  const fm=h.match(/^from-([A-Za-z-]{1,20})$/);
  if(fm){invitedBy=fm[1].replace(/-/g,' ');$('#inviteName').textContent=invitedBy;$('#inviteBanner').hidden=false;h='challenge'}
  if(!['challenge','today','plan','join'].includes(h))h=joined?'today':'challenge';
  $$('.page').forEach(p=>p.hidden=p.dataset.page!==h);
  document.body.classList.toggle('on-landing',h==='challenge');
  if(window.landingFx){h==='challenge'?landingFx.start():landingFx.stop()}
  $$('[data-tab]').forEach(a=>a.dataset.tab===h?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  scrollTo(0,0);
  if(h==='plan')renderPlan(true);
}
addEventListener('hashchange',show);renderAll();

/* ---------- CHALLENGE LANDING ---------- */
{
  // petals drifting up through the dawn
  const c=$('#petals'),g=c.getContext('2d');let W,H,dpr,ps=[],on=false,raf=0;
  const reduceM=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLS=['242,207,126','255,240,200','168,201,182','230,183,101'];
  function size(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;c.width=W*dpr;c.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}
  function spawn(init){return{x:Math.random()*W,y:init?Math.random()*H:H+20,vx:(Math.random()-.5)*.4,vy:-(Math.random()*.7+.35),r:Math.random()*5+3,rot:Math.random()*6.28,vr:(Math.random()-.5)*.03,ph:Math.random()*6.28,col:COLS[Math.random()*COLS.length|0],a:Math.random()*.5+.35}}
  function frame(){raf=requestAnimationFrame(frame);g.clearRect(0,0,W,H);
    for(let i=0;i<ps.length;i++){const p=ps[i];p.ph+=.02;p.x+=p.vx+Math.sin(p.ph)*.5;p.y+=p.vy;p.rot+=p.vr;
      if(p.y<-20){ps[i]=spawn(false);continue}
      g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.fillStyle=`rgba(${p.col},${p.a})`;g.beginPath();g.ellipse(0,0,p.r,p.r*.55,0,0,6.283);g.fill();g.restore()}}
  function fxStart(){if(on||reduceM)return;on=true;size();if(!ps.length)for(let i=0;i<(innerWidth<700?28:55);i++)ps.push(spawn(true));frame()}
  function fxStop(){on=false;cancelAnimationFrame(raf);g.clearRect(0,0,W||0,H||0)}
  addEventListener('resize',()=>{if(on)size()});
  window.landingFx={start:fxStart,stop:fxStop};

  const hrs=$('#hrs');
  function phone(){const h=+hrs.value,yr=Math.round(h*365);$('#hrsOut').textContent=`${h} hrs/day`;$('#phoneYear').textContent=`${yr.toLocaleString()} hrs/yr`;
    $('#barPhone').style.width='100%';$('#barF52').style.width=Math.max(2,91/yr*100)+'%';$('#pctPhone').textContent=Math.round(91/yr*100)+'%'}
  hrs.oninput=phone;phone();
  $$('[data-scroll]').forEach(a=>a.onclick=e=>{e.preventDefault();$(a.dataset.scroll).scrollIntoView({behavior:'smooth'})});

  const open=id=>{$(id).hidden=false;document.body.style.overflow='hidden'};
  const close=el=>{el.hidden=true;document.body.style.overflow=''};
  $$('.sheet').forEach(s=>{s.addEventListener('click',e=>{if(e.target===s||e.target.closest('[data-close]'))close(s)});s.addEventListener('keydown',e=>{if(e.key==='Escape')close(s)})});

  let pickStart='today',pickRoute=route;
  document.addEventListener('click',e=>{if(e.target.closest('[data-accept]')){
    $('#todayLbl').textContent=fmt(new Date(),{weekday:'short',month:'short',day:'numeric'});$('#sundayLbl').textContent=fmt(nextSunday(),{weekday:'short',month:'short',day:'numeric'});
    pickRoute=route;$$('#routeChoice [data-r]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===pickRoute));markSeason();
    $('#burst').classList.remove('go');open('#acceptSheet')}});
  $$('#startChoice [data-start]').forEach(b=>b.onclick=()=>{pickStart=b.dataset.start;$$('#startChoice [data-start]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  $$('#routeChoice [data-r]').forEach(b=>b.onclick=()=>{pickRoute=b.dataset.r;$$('#routeChoice [data-r]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  $('#lockIn').onclick=()=>{
    route=pickRoute;start=pickStart==='today'?iso(new Date()):iso(nextSunday());save();store.set('r52.joined','1');
    const bu=$('#burst');bu.classList.remove('go');void bu.offsetWidth;bu.classList.add('go');if(navigator.vibrate)navigator.vibrate(40);
    setTimeout(()=>{close($('#acceptSheet'));renderAll(true);location.hash='today';toast(pickStart==='today'?'Day 1 starts now ✨':'See you Sunday ✨')},1200);
  };

  const nm=$('#coName');nm.value=store.get('r52.name')||'';
  const prev=()=>{$('#coPreview').textContent=nm.value.trim()||'A friend'};nm.oninput=prev;prev();
  document.addEventListener('click',e=>{if(e.target.closest('[data-callout]')){$('#coLink').textContent='';open('#calloutSheet');setTimeout(()=>nm.focus(),250)}});
  $('#coSend').onclick=async()=>{
    const name=nm.value.trim().replace(/[^A-Za-z -]/g,'').slice(0,20).trim();store.set('r52.name',name);
    const base=inPreview?SHARE_URL:location.origin+location.pathname;
    const url=base+(name?'#from-'+name.replace(/\s+/g,'-'):'#challenge');
    const text=`${name?name+' here! ':''}I'm reading through the whole Bible this year with Radiant52, 15 minutes a day, and I saved you a seat. Will you do it with me?`;
    try{if(navigator.share){await navigator.share({title:'Radiant52',text,url});return}}catch(err){if(err&&err.name==='AbortError')return}
    if(!await copy(text+' '+url,'Invite copied. Paste it in a text to her!'))$('#coLink').textContent=text+' '+url;
    renderToday();
  };
}
show();

/* ---------- PLAYER: read the passage aloud, verse by verse ---------- */
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function parse(ref){
  const out=[];let book=null;
  ref.split(',').map(x=>x.trim()).forEach(part=>{
    const m=part.match(/^((?:I{1,3} )?[A-Za-z]+)\s*(.*)$/);let rest=part;
    if(m&&BOOKS[m[1]]){book=BOOKS[m[1]];rest=m[2]}
    if(!book)return;
    if(!rest){for(let c=1;c<=(WHOLE[book[1]]||1);c++)out.push({name:book[0],usfm:book[1],ch:c});return}
    const vm=rest.match(/^(\d+):(\d+)-(\d+)$/);if(vm){out.push({name:book[0],usfm:book[1],ch:+vm[1],v1:+vm[2],v2:+vm[3]});return}
    const[a,b]=rest.split('-').map(Number);for(let c=a;c<=(b||a);c++)out.push({name:book[0],usfm:book[1],ch:c});
  });
  return out;
}
const P={el:$('#player'),chaps:$('#plChaps'),inn:$('#plIn'),text:$('#plText'),play:$('#plPlay'),icon:$('#plIcon'),voice:$('#plVoice'),narr:$('#plNarr')};
const synth=window.speechSynthesis;
let day=0,chs=[],ci=0,verses=[],vi=0,playing=false,token=0,lock=null,lastFocus=null,usedTr='nlt';
let tr=store.get('r52.tr')||'nlt',rate=+(store.get('r52.rate')||1),size=+(store.get('r52.size')||1.4);
const cache={};
P.el.style.setProperty('--pl-size',size+'rem');
const label=c=>`${c.name} ${c.ch}${c.v1?`:${c.v1}–${c.v2}`:''}`;
async function fetchNLT(c){
  const name=c.usfm==='SNG'?'song':c.name.toLowerCase();let a=c.v1||1,end=c.v2||999,out=[],seen=new Set();
  while(a<=end){
    const b=Math.min(end,a+49);
    const r=await fetch(`https://api.nlt.to/api/passages?ref=${encodeURIComponent(name+'.'+c.ch+':'+a+'-'+b)}&version=NLT&key=TEST`);if(!r.ok)throw new Error(r.status);
    const html=await r.text();let added=0,m;const re=/<verse_export[^>]*\bch="(\d+)"[^>]*\bvn="(\d+)"[^>]*>([\s\S]*?)<\/verse_export>/g;
    while((m=re.exec(html))){const ch=+m[1],n=+m[2];if(ch!==c.ch||n<a||n>b||seen.has(n))continue;
      const h=m[3].replace(/<h[23][^>]*>[\s\S]*?<\/h[23]>/g,'').replace(/<span class="tn-ref">[\s\S]*?<\/span>/g,'').replace(/<span class="tn">[\s\S]*?<\/span>/g,'').replace(/<a class="a-tn">[\s\S]*?<\/a>/g,'').replace(/<span class="vn">[\s\S]*?<\/span>/g,'').replace(/<[^>]+>/g,' ');
      const t=new DOMParser().parseFromString(h,'text/html').body.textContent.replace(/\s+/g,' ').trim();if(!t)continue;seen.add(n);out.push({n,t});added++}
    if(added<b-a+1)break;a=b+1;
  }
  if(!out.length)throw new Error('empty');return out;
}
let WEB=null;
async function localWEB(c){
  if(!WEB){const r=await fetch('assets/web.json');if(!r.ok)throw new Error('web');WEB=await r.json()}
  const ch=(WEB[c.usfm]||[])[c.ch-1];if(!ch)throw new Error('missing');
  const a=c.v1||1,b=c.v2||ch.length;const out=[];for(let v=a;v<=Math.min(b,ch.length);v++)if(ch[v-1])out.push({n:v,t:ch[v-1]});
  return out;
}
async function fetchCh(c){
  const key=tr+'|'+label(c);if(cache[key]){usedTr=cache[key].tr;return cache[key]}
  let v;
  if(tr==='nlt'){try{v=await fetchNLT(c);v.tr='nlt'}catch(e){v=null}}
  if(!v&&tr==='kjv'){try{const q=encodeURIComponent(c.name.toLowerCase()+' '+c.ch+(c.v1?`:${c.v1}-${c.v2}`:''));const r=await fetch(`https://bible-api.com/${q}?translation=kjv`);if(!r.ok)throw 0;const j=await r.json();v=j.verses.map(x=>({n:x.verse,t:x.text.replace(/\s+/g,' ').trim()}));v.tr='kjv'}catch(e){v=null}}
  if(!v){v=await localWEB(c);v.tr='web'}
  usedTr=v.tr;return cache[key]=v;
}
function marks(){$$('[data-rate]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.rate===rate));$$('[data-tr]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tr===tr))}
function setIcon(){P.icon.setAttribute('d',playing?'M6 4h4v16H6zM14 4h4v16h-4z':'M7 4v16l13-8z');P.play.setAttribute('aria-label',playing?'Pause':'Play')}
function loadVoices(){if(!synth)return;const vs=synth.getVoices().filter(v=>/^en/i.test(v.lang));if(!vs.length)return;
  const score=v=>(/premium|enhanced|natural|neural/i.test(v.name)?3:0)+(/samantha|ava|allison|susan|zira|jenny|aria|google us/i.test(v.name)?1:0)+(/en-US/i.test(v.lang)?.5:0);
  const s=vs.slice().sort((a,b)=>score(b)-score(a));const saved=store.get('r52.voice');
  P.voice.innerHTML=s.map(v=>`<option value="${esc(v.name)}">${esc(v.name.replace(/\s*\(.*\)/,''))}</option>`).join('');P.voice.value=saved&&vs.some(v=>v.name===saved)?saved:s[0].name;P.voice.hidden=false}
if(synth){loadVoices();synth.onvoiceschanged=loadVoices}
P.voice.onchange=()=>{store.set('r52.voice',P.voice.value);if(playing){stop();speak()}};
function renderChaps(){P.chaps.innerHTML=chs.map((c,i)=>`<button type="button" data-ci="${i}" class="${i===ci?'cur':''}">${label(c)}</button>`).join('');const c=chs[ci];P.narr.href=`https://www.bible.com/audio-bible/116/${c.usfm}.${c.ch}.NLT`}
async function openCh(i,auto){
  const my=++token;ci=i;vi=0;renderChaps();const c=chs[ci];
  P.inn.innerHTML='<p class="pl-msg">Loading…</p>';
  try{verses=await fetchCh(c)}catch(e){if(my!==token)return;playing=false;setIcon();verses=[];
    P.inn.innerHTML=`<p class="pl-msg">Couldn't load ${label(c)}. Check your connection and press play to try again, or <a href="${P.narr.href}" target="_blank" rel="noopener">play it in the Bible app</a>.</p>`;return}
  if(my!==token)return;
  $('#plCopy').hidden=usedTr!=='nlt';
  P.inn.innerHTML=(tr!==usedTr?`<p class="pl-msg">${tr.toUpperCase()} couldn't be loaded here, so this is the World English Bible (WEB). The Bible app link below plays the NLT with a narrator.</p>`:'')+`<h3>${label(c)}</h3>`+verses.map((v,k)=>`<p data-vi="${k}"><sup>${v.n}</sup>${esc(v.t)}</p>`).join('');
  P.text.scrollTop=0;hl();if(auto)speak(true);
}
function hl(){$$('#plIn p.now').forEach(p=>p.classList.remove('now'));const p=P.inn.querySelector(`p[data-vi="${vi}"]`);if(p){p.classList.add('now');p.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'})}}
function utter(text,end){const u=new SpeechSynthesisUtterance(text);u.rate=rate;u.lang='en-US';const v=synth.getVoices().find(v=>v.name===P.voice.value);if(v)u.voice=v;u.onend=end;u.onerror=e=>{if(e.error!=='interrupted'&&e.error!=='canceled')end()};synth.speak(u)}
function speak(announce){
  if(!synth){toast("This browser can't read aloud. Use the Bible app link.");return}
  if(!verses.length){openCh(ci,true);return}
  playing=true;setIcon();wake(true);const my=token;
  const go=()=>{if(!playing||my!==token)return;
    if(vi>=verses.length){if(ci<chs.length-1)openCh(ci+1,true);else{playing=false;setIcon();wake(false);setDone(day,true);P.inn.insertAdjacentHTML('beforeend','<p class="pl-msg" style="color:var(--rose)!important;margin-top:1em">Finished. Marked complete. ✨</p>');P.text.scrollTop=P.text.scrollHeight}return}
    hl();utter(verses[vi].t,()=>{if(!playing||my!==token)return;vi++;go()})};
  if(announce){const c=chs[ci];utter(`${c.name}, chapter ${c.ch}.`,go)}else go();
}
function stop(){playing=false;token++;synth&&synth.cancel();setIcon();wake(false)}
async function wake(on){try{if(on&&'wakeLock' in navigator&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}else if(!on&&lock){lock.release();lock=null}}catch(e){}}
function openPlayer(n){
  day=n;const r=reading(n);chs=parse(r.ref);if(!chs.length)return;lastFocus=document.activeElement;
  $('#plDay').textContent=`Day ${n}${r.cat?' · '+r.cat:''}`;$('#plRef').textContent=nice(r.ref);
  marks();P.el.hidden=false;document.body.style.overflow='hidden';P.play.focus();stop();openCh(0,false);
}
function closeP(){stop();P.el.hidden=true;document.body.style.overflow='';lastFocus&&lastFocus.focus&&lastFocus.focus()}
P.play.onclick=()=>{if(playing){stop();return}if(synth){try{synth.cancel();const u=new SpeechSynthesisUtterance(' ');u.volume=0;synth.speak(u)}catch(e){}}token++;speak(vi===0)};
$('#plPrev').onclick=()=>{const w=playing;stop();if(vi>0)vi--;else if(ci>0){openCh(ci-1,false);return}hl();if(w)speak()};
$('#plNext').onclick=()=>{const w=playing;stop();if(vi<verses.length-1){vi++;hl();if(w)speak()}else if(ci<chs.length-1)openCh(ci+1,w)};
$('#plClose').onclick=closeP;
P.el.addEventListener('keydown',e=>{if(e.key==='Escape')closeP()});
P.chaps.onclick=e=>{const b=e.target.closest('[data-ci]');if(!b)return;const w=playing;stop();openCh(+b.dataset.ci,w)};
P.inn.onclick=e=>{const p=e.target.closest('p[data-vi]');if(!p)return;const w=playing;stop();vi=+p.dataset.vi;hl();if(w)speak()};
$$('[data-rate]').forEach(b=>b.onclick=()=>{rate=+b.dataset.rate;store.set('r52.rate',rate);marks();if(playing){stop();speak()}});
$$('[data-tr]').forEach(b=>b.onclick=()=>{tr=b.dataset.tr;store.set('r52.tr',tr);marks();const w=playing;stop();openCh(ci,w)});
const sz=d=>{size=Math.max(1.1,Math.min(2.6,+(size+d).toFixed(2)));store.set('r52.size',size);P.el.style.setProperty('--pl-size',size+'rem');hl()};
$('#plBigger').onclick=()=>sz(.15);$('#plSmaller').onclick=()=>sz(-.15);
}
