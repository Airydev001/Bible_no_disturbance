'use strict';
const $=s=>document.querySelector(s), view=$('#view');
const store={get(k,d){try{const v=localStorage.getItem('abide.'+k);return v===null?d:JSON.parse(v)}catch{return d}},
 set(k,v){try{localStorage.setItem('abide.'+k,JSON.stringify(v))}catch{toast('Could not save on this device')}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2500)}

/* ---------- Bible ---------- */
const B=window.KJV, names=B.map(b=>b[0]);
const bi=n=>names.findIndex(x=>x.replace(/ /g,'')===n.replace(/ /g,''));
function parse(ref){const m=ref.match(/^(.+) (\d+):(\d+)(?:-(\d+))?$/);return{b:bi(m[1]),c:+m[2]-1,v:+m[3]-1,e:+(m[4]||m[3])-1}}
function text(ref){const r=parse(ref);return B[r.b][1][r.c].slice(r.v,r.e+1).join(' ')}
const readingDate=()=>new Date(Date.now()-3*36e5);
const dayNum=()=>{const d=readingDate();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};

/* Verses that call us to read daily */
const DAILY=['Joshua 1:8','Psalms 119:105','Matthew 4:4','Psalms 1:2-3','2 Timothy 3:16-17','Psalms 119:11','Acts 17:11','James 1:22','Deuteronomy 6:6-7','Hebrews 4:12','Romans 10:17','1 Peter 2:2','Colossians 3:16','John 8:31-32','Psalms 19:7-8','Jeremiah 15:16'];
const TOPICS={
 'Temptation':{k:'tempt lust porn sin addict urge drink drug smoke gambl masturbat',r:['1 Corinthians 10:13','James 4:7','Psalms 119:9-11','Matthew 26:41','Galatians 5:16','Hebrews 2:18']},
 'Anxiety and worry':{k:'anxi worry stress overwhelm panic pressure exam',r:['Philippians 4:6-7','1 Peter 5:7','Matthew 6:34','Isaiah 26:3']},
 'Fear':{k:'fear afraid scared danger nightmare',r:['Isaiah 41:10','2 Timothy 1:7','Psalms 27:1','Psalms 56:3']},
 'Sadness and grief':{k:'sad depress cry grief loss died death heartbr hurt',r:['Psalms 34:18','Matthew 5:4','Revelation 21:4','Psalms 42:11']},
 'Loneliness':{k:'lonely alone reject abandon friend',r:['Deuteronomy 31:6','Psalms 68:6','Matthew 28:20','Hebrews 13:5']},
 'Anger':{k:'angry anger rage fight insult offend revenge',r:['James 1:19-20','Ephesians 4:26-27','Proverbs 15:1','Romans 12:19']},
 'Guilt and forgiveness':{k:'guilt shame forgive asham regret fail backslid',r:['1 John 1:9','Romans 8:1','Psalms 103:12','Isaiah 1:18']},
 'Money and provision':{k:'money job debt rent fees hungry poor business work salary',r:['Philippians 4:19','Matthew 6:31-33','Proverbs 3:9-10','Hebrews 13:5']},
 'Guidance':{k:'decide decision confus direction choose future purpose marriage',r:['Proverbs 3:5-6','James 1:5','Psalms 32:8','Jeremiah 29:11']},
 'Weariness':{k:'tired weary give up exhaust weak hopeless',r:['Matthew 11:28-30','Isaiah 40:31','Galatians 6:9','2 Corinthians 12:9']},
 'Sickness':{k:'sick ill pain heal hospital',r:['Psalms 103:2-4','James 5:14-15','Jeremiah 17:14','Psalms 41:3']},
 'Gratitude':{k:'thank grateful joy happy bless praise',r:['1 Thessalonians 5:16-18','Psalms 100:4','Psalms 107:1']}};
const CRISIS=/suicid|kill(ing)? (myself|my self)|end (my life|it all)|want to die|wanna die|self.?harm|hurt(ing)? (myself|my self)|cut(ting)? (myself|my self)|no reason to live|better off dead/i;
const crisisCard='<div class="card alert"><b>Please do not carry this alone.</b><p>If you might hurt yourself, call <a href="tel:112">112</a> or your local emergency number now, or go to the nearest hospital. Call someone you trust and ask them to stay with you.</p></div>';

/* ---------- Audio (uses the voice on the phone) ---------- */
let audioRun=0;
function stopAudio(){audioRun++;if('speechSynthesis'in window)speechSynthesis.cancel();document.querySelectorAll('.speaking').forEach(e=>e.classList.remove('speaking'))}
function speak(list,from=0,onEnd){
 if(!('speechSynthesis'in window))return toast('This browser cannot read aloud');
 stopAudio();const run=audioRun;
 const next=i=>{if(run!==audioRun)return;if(i>=list.length)return onEnd&&onEnd();
  const u=new SpeechSynthesisUtterance(list[i]);u.lang='en-GB';u.rate=store.get('rate',0.95);
  u.onstart=()=>{document.querySelectorAll('.speaking').forEach(e=>e.classList.remove('speaking'));const el=$('#v'+i);if(el){el.classList.add('speaking');el.scrollIntoView({block:'center',behavior:'smooth'})}};
  u.onend=()=>next(i+1);u.onerror=e=>{if(run===audioRun&&e.error!=='interrupted'&&e.error!=='canceled')toast('No voice available. Check text-to-speech settings.')};
  speechSynthesis.speak(u)};
 next(from)}

/* ---------- Focus ---------- */
let lock=null;
async function setFocus(on){document.body.classList.toggle('focus',on);$('#exitFocus').hidden=!on;
 try{if(on&&navigator.wakeLock)lock=await navigator.wakeLock.request('screen');else if(lock){await lock.release();lock=null}}catch{}
 if(on)toast('Turn on Do Not Disturb to silence other apps')}
$('#exitFocus').onclick=()=>setFocus(false);

/* ---------- Progress ---------- */
function markRead(){const days=store.get('days',[]),t=dayNum();if(!days.includes(t)){days.push(t);store.set('days',days.slice(-800))}}
function pin(ref){store.set('pin',ref);toast('Pinned '+ref)}
const card=(title,ref,extra='')=>`<div class="card"><h2>${title}</h2><div class="verse">${esc(text(ref))}</div><div class="ref">${ref} · KJV</div><div class="row"><button data-open="${ref}">Read</button><button data-hear="${ref}">Listen</button><button data-pin="${ref}">Pin</button>${extra}</div></div>`;

function monthDays(){const d=readingDate(),first=Date.UTC(d.getFullYear(),d.getMonth(),1)/864e5,t=dayNum();return store.get('days',[]).filter(x=>x>=first&&x<=t).length}
const progress=()=>{const n=monthDays();return n?`You have read on ${n} day${n>1?'s':''} this month.`:'A new month with the Word. Start whenever you are ready.'};

/* ---------- Go to a reference ---------- */
const ALIAS={jn:'john',jhn:'john',mt:'matthew',mk:'mark',mrk:'mark',lk:'luke',jas:'james',jdg:'judges',phm:'philemon',php:'philippians',rm:'romans',song:'songofsolomon',sos:'songofsolomon',gn:'genesis',dt:'deuteronomy'};
function lookup(q){const m=q.toLowerCase().replace(/\./g,' ').trim().match(/^([1-3]?)\s*([a-z][a-z ]*?)\s*(?:(\d+)(?:\s*[:\s]\s*(\d+))?)?$/);if(!m)return null;
 let name=m[2].replace(/ /g,'');name=ALIAS[name]||name;const key=m[1]+name,keys=names.map(n=>n.toLowerCase().replace(/ /g,''));
 let b=keys.indexOf(key);if(b<0)b=keys.findIndex(k=>k.startsWith(key));if(b<0)return null;
 let c=+(m[3]||1),v=m[4]?+m[4]:null;if(B[b][1].length===1&&m[3]&&!m[4]){v=c;c=1}
 if(!B[b][1][c-1]||(v!==null&&!B[b][1][c-1][v-1]))return null;return{b,c:c-1,v:v===null?null:v-1}}
const gotoBox=`<form class="row goto"><input name="ref" aria-label="Go to a Bible reference" placeholder="Church mode: John 3:16" autocomplete="off"><button class="primary">Go</button></form>`;
document.addEventListener('submit',e=>{if(!e.target.matches('.goto'))return;e.preventDefault();const r=lookup(e.target.ref.value);
 if(!r)return toast('Not found. Try John 3:16 or Psalm 23');pos={b:r.b,c:r.c,v:r.v||0};store.set('pos',pos);e.target.ref.blur();show('read',r.v??undefined)});

/* ---------- Remember the exact verse ---------- */
let saveT;
addEventListener('scroll',()=>{clearTimeout(saveT);saveT=setTimeout(()=>{if(!$('#prev'))return;
 const i=[...view.querySelectorAll('.v')].findIndex(el=>el.getBoundingClientRect().bottom>60);if(i>=0){pos={b:pos.b,c:pos.c,v:i};store.set('pos',pos)}},200)},{passive:true});
function resume(){const v=pos.v||0;show('read');if(v)$('#v'+v)?.scrollIntoView({block:'start'})}

/* ---------- Screens ---------- */
let pos=store.get('pos',{b:bi('John'),c:0});
const screens={
today(){const ref=DAILY[dayNum()%DAILY.length],p=store.get('pin',null);
 view.innerHTML=`<h1>Quiet Word</h1>${gotoBox}${p?card('📌 My devotion text',p,'<button data-wall="1">Make wallpaper</button>'):''}
 ${card('Why open the Word today',ref)}
 <div class="card"><h2>Your reading</h2><p>${progress()}</p><button class="primary wide" id="go">Continue ${names[pos.b]} ${pos.c+1}${pos.v?':'+(pos.v+1):''}</button></div>`;
 $('#go').onclick=resume},

read(target){const ch=B[pos.b][1][pos.c],hl=store.get('hl',[]);
 view.innerHTML=`<div class="chrome">${gotoBox}<div class="row"><select id="bk" aria-label="Book">${names.map((n,i)=>`<option value="${i}"${i===pos.b?' selected':''}>${n}</option>`).join('')}</select>
 <select id="ch" aria-label="Chapter">${B[pos.b][1].map((_,i)=>`<option value="${i}"${i===pos.c?' selected':''}>${i+1}</option>`).join('')}</select>
 <select id="tr" aria-label="Translation"><option>KJV</option><option disabled>NKJV (needs licence)</option><option disabled>AMP (needs licence)</option><option disabled>MSG (needs licence)</option></select></div>
 <div class="row"><button id="play">▶ Listen</button><button id="stop">■ Stop</button><button id="foc">Focus</button><button id="sm">A−</button><button id="lg">A+</button></div></div>
 <h1>${names[pos.b]} ${pos.c+1}</h1><div class="verse">${ch.map((t,i)=>{const r=`${names[pos.b]} ${pos.c+1}:${i+1}`;return`<span class="v${hl.includes(r)?' hl':''}" id="v${i}" data-ref="${r}" tabindex="0" role="button" aria-expanded="false"><sup>${i+1}</sup>${esc(t)}</span> `}).join('')}</div>
 <div class="row"><button id="prev">← Previous</button><button class="primary" id="done">I have read this</button><button id="next">Next →</button></div>`;
 $('#bk').onchange=e=>go(+e.target.value,0);$('#ch').onchange=e=>go(pos.b,+e.target.value);
 $('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
 $('#done').onclick=()=>{markRead();toast(`Well done. ${progress()}`)};
 $('#play').onclick=()=>speak(ch,0,markRead);$('#stop').onclick=stopAudio;$('#foc').onclick=()=>setFocus(true);
 $('#sm').onclick=()=>size(-2);$('#lg').onclick=()=>size(2);
 view.querySelectorAll('.v').forEach(el=>{el.onclick=()=>verseMenu(el);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();verseMenu(el)}}});
 if(target!==undefined){$('#v'+target)?.scrollIntoView({block:'start'});$('#v'+target)?.classList.add('speaking')}else scrollTo(0,0)},

helper(){view.innerHTML=`<h1>Verse helper</h1><p class="ref">Tell me what you are going through. It is matched on your phone and is not sent anywhere.</p>
 <textarea id="q" rows="3" placeholder="e.g. I am worried about my exams"></textarea>
 <div class="row"><button class="primary" id="ask">Find verses</button></div>
 <div class="row">${Object.keys(TOPICS).map(t=>`<button data-topic="${t}">${t}</button>`).join('')}</div><div id="out"></div>
 <div class="card"><h2>Search the whole Bible</h2><div class="row"><input id="s" placeholder="word or phrase"><button id="sb">Search</button></div><div id="res"></div></div>`;
 const out=ts=>{$('#out').innerHTML=ts.map(t=>TOPICS[t].r.map(r=>card(t,r)).join('')).join('')};
 $('#ask').onclick=()=>{const q=$('#q').value.toLowerCase();if(CRISIS.test(q)){$('#out').innerHTML=crisisCard+card('God is near','Psalms 34:18');return}
  const hit=Object.keys(TOPICS).filter(t=>TOPICS[t].k.split(' ').some(k=>new RegExp('\\b'+k).test(q))).slice(0,2);
  if(hit.length)out(hit);else $('#out').innerHTML='<div class="card">I could not match that. Tap a topic above or search below.</div>'};
 view.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>out([b.dataset.topic]));
 $('#sb').onclick=search;$('#s').onkeydown=e=>{if(e.key==='Enter')search()}},

sos(){const who=store.get('friend',''),wins=store.get('wins',0);
 view.innerHTML=`<h1>Stand firm</h1><p>Stop. Put space between you and it. This moment can pass.</p>
 <div class="card"><h2>5 minutes with God</h2><div class="big" id="clock">5:00</div><p id="breath" style="text-align:center">Press start, then close other apps.</p><button class="primary wide" id="start">Start</button></div>
 ${card('There is a way of escape','1 Corinthians 10:13')}
 <div class="card"><h2>Pray</h2><p class="verse">Lord, I am weak right now and You are not. Show me the way out and give me the will to take it. In Jesus' name, amen.</p></div>
 <div class="card"><h2>Do one thing now</h2><p>Leave the room. Put the phone down after this. Drink water. Talk to a person.</p>
 ${who?`<div class="row"><a class="btn primary" href="tel:${esc(who)}">Call my prayer partner</a><a class="btn" href="sms:${esc(who)}?body=${encodeURIComponent('Please pray with me now. I need support.')}">Send a text</a></div>`:'<p class="ref">Add a prayer partner\'s number under “Me”.</p>'}</div>
 <button class="wide" id="won">I stood firm (${wins})</button>
 <p class="ref">If you are thinking of harming yourself, call 112 or your local emergency number now.</p>`;
 $('#start').onclick=()=>{clearInterval(timer);const end=Date.now()+3e5;
  timer=setInterval(()=>{const left=Math.max(0,Math.round((end-Date.now())/1000));if(!$('#clock'))return clearInterval(timer);
   $('#clock').textContent=`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;
   $('#breath').textContent=!left?'You stayed. Thank God.':(left%10>=5?'Breathe in slowly…':'Breathe out slowly…');if(!left)clearInterval(timer)},250)};
 $('#won').onclick=()=>{store.set('wins',wins+1);toast('Glory to God. Keep going.');show('sos')}},

me(){const marks=store.get('hl',[]);
 view.innerHTML=`<h1>Me</h1>
 <div class="card"><h2>Daily reminder</h2><p class="ref">Adds a repeating alarm to your phone calendar. Works offline.</p><div class="row"><input type="time" id="time" value="06:00"><button id="ics">Add reminder</button></div></div>
 <div class="card"><h2>Prayer partner</h2><div class="row"><input id="friend" type="tel" placeholder="Phone number" value="${esc(store.get('friend',''))}"><button id="sf">Save</button></div></div>
 <div class="card"><h2>Devotion journal</h2><textarea id="j" rows="5" placeholder="What is God saying to you?">${esc(store.get('journal',''))}</textarea></div>
 <div class="card"><h2>Display and audio</h2><div class="row"><button id="theme">Light / dark</button><select id="rate" aria-label="Audio speed">${[[0.75,'Slow'],[0.95,'Normal'],[1.2,'Fast']].map(([v,l])=>`<option value="${v}"${store.get('rate',0.95)===v?' selected':''}>${l} audio</option>`).join('')}</select></div></div>
 <div class="card"><h2>Highlights</h2>${marks.length?marks.map(r=>`<button data-open="${r}">${r}</button> `).join(''):'<span class="ref">Tap a verse while reading to highlight it.</span>'}</div>
 <p class="ref">No ads. No account. No tracking. Your notes stay on this phone.</p>`;
 $('#sf').onclick=()=>{store.set('friend',$('#friend').value.replace(/[^\d+]/g,''));toast('Saved')};
 $('#j').oninput=e=>store.set('journal',e.target.value);
 $('#theme').onclick=()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';store.set('theme',t);document.documentElement.dataset.theme=t};
 $('#rate').onchange=e=>store.set('rate',+e.target.value);
 $('#ics').onclick=()=>{const t=($('#time').value||'06:00').replace(':',''),d=new Date(),day=`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
  save('bible-reminder.ics',new Blob([['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//QuietWord//EN','BEGIN:VEVENT',`UID:abide-${Date.now()}@local`,`DTSTAMP:${day}T000000Z`,`DTSTART:${day}T${t}00`,'DURATION:PT15M','RRULE:FREQ=DAILY','SUMMARY:Time in the Word','BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:Time in the Word','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')],{type:'text/calendar'}))}}
};
let timer;
function show(tab,arg){stopAudio();clearInterval(timer);setFocus(false);
 document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('on',b.dataset.tab===tab);b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});screens[tab](arg);if(tab!=='read')scrollTo(0,0)}
function go(b,c){pos={b,c};store.set('pos',pos);stopAudio();screens.read()}
function step(d){let{b,c}=pos;c+=d;if(c<0){b=(b+65)%66;c=B[b][1].length-1}else if(c>=B[b][1].length){b=(b+1)%66;c=0}go(b,c)}
function size(d){const s=Math.min(31,Math.max(15,store.get('fs',19)+d));store.set('fs',s);document.documentElement.style.setProperty('--fs',s+'px')}
function verseMenu(el){const open=el.nextElementSibling?.classList.contains('menu');document.querySelectorAll('.menu').forEach(m=>m.remove());document.querySelectorAll('.v').forEach(v=>v.setAttribute('aria-expanded','false'));if(open)return;el.setAttribute('aria-expanded','true');
 const ref=el.dataset.ref,m=document.createElement('div');m.className='menu';
 m.innerHTML=`<button data-pin="${ref}">📌 Pin</button><button id="mh">Highlight</button><button id="ml">Listen from here</button><button id="mc">Copy</button>`;el.after(m);m.setAttribute('role','group');m.setAttribute('aria-label','Options for '+ref);m.querySelector('button').focus({preventScroll:true});
 const close=()=>{m.remove();el.setAttribute('aria-expanded','false');el.focus({preventScroll:true})};m.onkeydown=e=>{if(e.key==='Escape')close()};
 $('#mh').onclick=()=>{let h=store.get('hl',[]);h=h.includes(ref)?h.filter(x=>x!==ref):[...h,ref];store.set('hl',h);el.classList.toggle('hl');close();toast(h.includes(ref)?'Highlighted':'Highlight removed')};
 $('#ml').onclick=()=>{m.remove();speak(B[pos.b][1][pos.c],+el.id.slice(1),markRead)};
 $('#mc').onclick=()=>navigator.clipboard?.writeText(`${text(ref)} (${ref}, KJV)`).then(()=>toast('Copied'),()=>toast('Could not copy'))}
function search(){const q=$('#s').value.trim().toLowerCase();if(q.length<3)return toast('Type at least 3 letters');let n=0,h='';
 B.forEach(([name,chs])=>chs.forEach((vs,c)=>vs.forEach((t,v)=>{if(t.toLowerCase().includes(q)&&++n<=60){const r=`${name} ${c+1}:${v+1}`;h+=`<p><button data-open="${r}">${r}</button><br>${esc(t)}</p>`}})));
 $('#res').innerHTML=`<p class="ref">${n} verses${n>60?', showing the first 60':''}</p>`+h}
function save(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast('Saved '+name+'. Open it from Downloads.')}
function wallpaper(){const ref=store.get('pin'),c=document.createElement('canvas');c.width=1080;c.height=2340;const x=c.getContext('2d');
 x.fillStyle='#1f2a44';x.fillRect(0,0,1080,2340);x.textAlign='center';
 let size=60,lines;do{size-=2;x.font=`${size}px Georgia,serif`;lines=[];let l='';for(const w of text(ref).split(' ')){if(x.measureText(l+w).width>880){lines.push(l);l=''}l+=w+' '}lines.push(l)}while(lines.length*size*1.55>1300&&size>28);
 let y=1250-lines.length*size*1.55/2;x.fillStyle='#fff';for(const l of lines){x.fillText(l.trim(),540,y);y+=size*1.55}
 x.fillStyle='#d8b25a';x.font='40px system-ui';x.fillText(ref+' · KJV',540,y+40);c.toBlob(b=>save('my-verse.png',b))}
document.addEventListener('click',e=>{const t=e.target.closest('[data-tab],[data-open],[data-hear],[data-pin],[data-wall]');if(!t)return;const d=t.dataset;
 if(d.tab==='read')resume();else if(d.tab)show(d.tab);else if(d.open){const r=parse(d.open);pos={b:r.b,c:r.c};store.set('pos',pos);show('read',r.v)}
 else if(d.hear)speak([text(d.hear)]);else if(d.pin){pin(d.pin);if($('nav .on')?.dataset.tab==='today')show('today')}else if(d.wall)wallpaper()});
document.documentElement.dataset.theme=store.get('theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
size(0);show('today');
if('serviceWorker'in navigator&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('sw.js').catch(()=>{});
