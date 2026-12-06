const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SPK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),1700)}
let koVoice=null;function loadVoice(){const v=speechSynthesis.getVoices();koVoice=v.find(x=>/ko/i.test(x.lang))||null}
if('speechSynthesis' in window){loadVoice();speechSynthesis.onvoiceschanged=loadVoice}
function say(t){if(!('speechSynthesis' in window)){toast('Audio is not supported on this browser');return}
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/○○|○/g,'').replace(/\(.*?\)/g,''));u.lang='ko-KR';u.rate=.85;if(koVoice)u.voice=koVoice;speechSynthesis.speak(u);if(!koVoice)toast('Tip: add a Korean voice in your device settings')}
let STARS=new Set(JSON.parse(localStorage.getItem('stars')||'[]'));
const saveStars=()=>{localStorage.setItem('stars',JSON.stringify([...STARS]));const n=$('#starN');if(n)n.textContent=STARS.size}
const sayBtn=t=>`<button class="say" data-say="${esc(t)}" aria-label="Listen">${SPK}<span>Listen</span></button>`;
const copyBtn=t=>`<button class="copy" data-copy="${esc(t)}">Copy</button>`;
const starBtn=(t,en,part)=>`<button class="star ${STARS.has(t)?'on':''}" data-star="${esc(t)}" data-en="${esc(en||'')}" data-part="${esc(part||'')}" aria-label="Save">★</button>`;
const acts=(t,en,part)=>`<div class="acts">${sayBtn(t)}${copyBtn(t)}${starBtn(t,en,part)}</div>`;
let META={};
document.addEventListener('click',e=>{
 const s=e.target.closest('[data-say]');if(s){say(s.dataset.say)}
 const c=e.target.closest('[data-copy]');if(c){navigator.clipboard.writeText(c.dataset.copy).then(()=>toast('Copied. Replace ○○ with the name.'))}
 const st=e.target.closest('[data-star]');if(st){const k=st.dataset.star;META[k]={en:st.dataset.en,part:st.dataset.part};localStorage.setItem('starmeta',JSON.stringify(META));
  if(STARS.has(k)){STARS.delete(k);toast('Removed from My list')}else{STARS.add(k);toast('Saved to My list')}
  $$(`[data-star]`).forEach(b=>{if(b.dataset.star===k)b.classList.toggle('on',STARS.has(k))});saveStars()}
});

/* ---------- illustrations ---------- */
const COL={red:'#d23c32',blue:'#2f62b8',gold:'#ffd23f',jade:'#2f62b8',ink:'#141414'};
function bojagi(w,h,seed=3,pal){ // patchwork motif
 let r=seed;const rnd=()=>{r=(r*9301+49297)%233280;return r/233280};
 const cs=pal||[COL.red,COL.blue,COL.gold,COL.jade,'#ffffff',COL.red,'#f3d9cf','#dfe6f2'];
 const out=[];const split=(x,y,w2,h2,d)=>{if(d>3||(w2<70&&h2<70)){out.push(`<rect x="${x}" y="${y}" width="${w2}" height="${h2}" fill="${cs[Math.floor(rnd()*cs.length)]}"/>`);return}
  if(w2>h2){const k=w2*(.3+rnd()*.4);split(x,y,k,h2,d+1);split(x+k,y,w2-k,h2,d+1)}else{const k=h2*(.3+rnd()*.4);split(x,y,w2,k,d+1);split(x,y+k,w2,h2-k,d+1)}};
 split(0,0,w,h,0);
 return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block" aria-hidden="true">${out.join('')}<g stroke="#fff" stroke-width="3" fill="none">${out.map(o=>{const m=o.match(/x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/);return `<rect x="${m[1]}" y="${m[2]}" width="${m[3]}" height="${m[4]}"/>`}).join('')}</g></svg>`}
function person(pose,x=60){ // side-view pictogram, ink with red hands
 const L=(a,b,c,d,w=18)=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${COL.ink}" stroke-width="${w}" stroke-linecap="round"/>`;
 const H=(cx,cy)=>`<circle cx="${cx}" cy="${cy}" r="11" fill="${COL.ink}"/>`;const hand=(cx,cy)=>`<circle cx="${cx}" cy="${cy}" r="7" fill="${COL.red}"/>`;
 const floor=`<line x1="8" y1="117" x2="152" y2="117" stroke="#d9d4cc" stroke-width="3"/>`;
 if(pose==='stand')return floor+H(x,20)+L(x,38,x,70)+L(x,72,x,106,17)+hand(x+12,52);
 if(pose==='kneel')return floor+H(x,46)+L(x,62,x,86)+L(x,90,x+22,104,17)+L(x+22,106,x-8,106,15)+hand(x+12,74);
 if(pose==='bow')return floor+H(x+44,98)+L(x+2,86,x+30,96)+L(x-6,106,x+22,106,15)+L(x+2,90,x+20,104,17)+hand(x+50,110);
 if(pose==='sit')return floor+H(x,48)+L(x,64,x,88)+L(x,92,x+22,104,17)+L(x+22,106,x-8,106,15)+hand(x+10,90);
 if(pose==='receive')return floor+H(x,48)+L(x,64,x,88)+L(x,92,x+22,104,17)+L(x+22,106,x-8,106,15)+`<rect x="${x+16}" y="62" width="34" height="22" rx="2" fill="#fff" stroke="${COL.ink}" stroke-width="3"/><path d="M${x+16} 62 l17 11 l17 -11" fill="none" stroke="${COL.ink}" stroke-width="2"/>`+hand(x+18,82)+hand(x+46,82);
 if(pose==='drink')return floor+H(x,20)+L(x,38,x,70)+L(x,72,x,106,17)+`<path d="M${x-30} 30 l-8 -6" stroke="${COL.red}" stroke-width="4" stroke-linecap="round"/>`+`<rect x="${x-26}" y="40" width="12" height="16" rx="2" fill="${COL.gold}"/>`+hand(x-20,58)+hand(x-12,62);
 return ''}
const pic=(pose)=>`<svg viewBox="0 0 160 124" role="img" aria-label="${pose}">${person(pose)}</svg>`;
function envSVG(lines,kind){ // vertical envelope with writing
 const ch=[...lines.replace(/\s/g,'')];const st=Math.min(32,150/Math.max(ch.length,1));const y0=128-(ch.length-1)*st/2;
 return `<svg viewBox="0 0 140 230" role="img" aria-label="Envelope ${esc(lines)}"><rect x="10" y="10" width="120" height="210" rx="4" fill="#fff" stroke="${COL.ink}" stroke-width="2.5"/><path d="M10 10 L70 52 L130 10" fill="none" stroke="#cfc9bf" stroke-width="2"/>${kind==='back'?`<text x="24" y="200" font-size="12" font-weight="700" fill="${COL.ink}" font-family="P">홍길동</text><rect x="16" y="186" width="54" height="20" fill="none" stroke="${COL.red}" stroke-width="1.5" stroke-dasharray="3 3"/>`:ch.map((c,i)=>`<text x="70" y="${y0+i*st+9}" text-anchor="middle" font-size="${Math.min(26,st*.82)}" font-weight="800" fill="${COL.ink}" font-family="P">${esc(c)}</text>`).join('')}</svg>`}
function tableSVG(){ // top-down Korean place setting + seating
 const set=(x,y,lab,hi,below)=>`<g transform="translate(${x},${y})"><circle cx="0" cy="0" r="17" fill="#fff" stroke="${COL.ink}" stroke-width="2.5"/><text x="0" y="5" text-anchor="middle" font-size="11" font-weight="800" font-family="P">밥</text><circle cx="42" cy="0" r="17" fill="#fff" stroke="${COL.ink}" stroke-width="2.5"/><text x="42" y="5" text-anchor="middle" font-size="11" font-weight="800" font-family="P">국</text><line x1="72" y1="-18" x2="72" y2="20" stroke="${COL.ink}" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="72" cy="-20" rx="5" ry="7" fill="${COL.ink}"/><line x1="82" y1="-24" x2="82" y2="22" stroke="${COL.red}" stroke-width="2.5"/><line x1="88" y1="-24" x2="88" y2="22" stroke="${COL.red}" stroke-width="2.5"/><text x="44" y="${below?52:-36}" text-anchor="middle" font-size="13" font-weight="${hi?800:600}" fill="${hi?COL.red:'#555'}" font-family="P">${lab}</text></g>`;
 const side=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="14" fill="${c}" opacity=".9"/>`;
 return `<svg class="diagram" viewBox="0 0 640 420" role="img" aria-label="Korean table setting and seating"><rect x="40" y="80" width="560" height="260" rx="14" fill="#f4f3f0" stroke="#d9d4cc" stroke-width="2"/>
 ${[150,220,290,360,430,500].map((x,i)=>side(x,210,[COL.gold,COL.jade,COL.red,COL.gold,COL.jade,COL.red][i])).join('')}
 <text x="320" y="248" text-anchor="middle" font-size="12" fill="#777" font-family="P">shared side dishes (반찬)</text>
 ${set(90,135,'Eldest',1)}${set(260,135,'Elder')}${set(430,135,'Elder')}${set(90,290,'Your partner',0,1)}${set(260,290,'You',0,1)}${set(430,290,'Sibling',0,1)}
 <text x="320" y="40" text-anchor="middle" font-size="14" font-weight="800" fill="${COL.ink}" font-family="P">Far side from the door: seats of honor</text>
 <rect x="280" y="372" width="80" height="12" fill="${COL.blue}"/><text x="320" y="408" text-anchor="middle" font-size="13" font-weight="700" fill="${COL.blue}" font-family="P">Door</text></svg>`}
function seatSVG(){
 const s=(x,y,t,c)=>`<g transform="translate(${x},${y})"><rect width="118" height="50" rx="10" fill="${c||'#fff'}" stroke="${COL.ink}" stroke-width="2"/><text x="59" y="31" text-anchor="middle" font-size="14" font-weight="800" font-family="P" fill="${c?'#fff':COL.ink}">${t}</text></g>`;
 return `<svg class="diagram" viewBox="0 0 620 330" role="img" aria-label="Sanggyeonrye seating"><rect x="70" y="120" width="420" height="90" rx="12" fill="#f4f3f0" stroke="#d9d4cc" stroke-width="2"/>
 ${s(90,52,'His father')}${s(222,52,'His mother')}${s(354,52,'Groom',COL.blue)}
 ${s(90,228,'Her father')}${s(222,228,'Her mother')}${s(354,228,'Bride',COL.red)}
 <text x="20" y="82" font-size="12" font-weight="800" fill="${COL.blue}" font-family="P">HIS SIDE</text><text x="20" y="258" font-size="12" font-weight="800" fill="${COL.red}" font-family="P">HER SIDE</text>
 <rect x="560" y="120" width="12" height="90" fill="${COL.blue}"/><text x="566" y="234" text-anchor="middle" font-size="13" font-weight="700" fill="${COL.blue}" font-family="P">Door</text>
 <text x="280" y="320" text-anchor="middle" font-size="12" fill="#666" font-family="P">Parents sit far from the door. The couple sits nearest it, to order and serve.</text></svg>`}
function handsSVG(){return `<svg class="hands" viewBox="0 0 220 150" role="img" aria-label="Giving with two hands"><rect x="62" y="34" width="96" height="62" rx="4" fill="#fff" stroke="${COL.ink}" stroke-width="3"/><path d="M62 34 L110 66 L158 34" fill="none" stroke="#cfc9bf" stroke-width="2.5"/>
 <line x1="18" y1="140" x2="66" y2="98" stroke="${COL.ink}" stroke-width="20" stroke-linecap="round"/><line x1="202" y1="140" x2="154" y2="98" stroke="${COL.ink}" stroke-width="20" stroke-linecap="round"/><circle cx="68" cy="94" r="12" fill="${COL.red}"/><circle cx="152" cy="94" r="12" fill="${COL.red}"/></svg>`}
function foodArt(k){
 if(k==='송편')return `<svg viewBox="0 0 200 150" role="img" aria-label="Songpyeon"><ellipse cx="100" cy="80" rx="88" ry="58" fill="#fff" stroke="#d9d4cc" stroke-width="3"/>${[[60,64,'#f6f3ea'],[104,56,'#f4c9cf'],[146,72,'#cfe3c4'],[78,100,'#f3dfa2'],[124,102,'#f6f3ea']].map(([x,y,c],i)=>`<path d="M${x-22} ${y+6} Q${x} ${y-26} ${x+22} ${y+6} Z" fill="${c}" stroke="#bdb5a8" stroke-width="1.5" transform="rotate(${i*25-30} ${x} ${y})"/>`).join('')}<path d="M30 40 l20 10 M36 34 l14 16 M44 30 l8 18" stroke="${COL.jade}" stroke-width="2" stroke-linecap="round"/></svg>`;
 if(k==='식혜')return `<svg viewBox="0 0 200 150" role="img" aria-label="Sikhye"><ellipse cx="100" cy="78" rx="70" ry="54" fill="#fff" stroke="#d9d4cc" stroke-width="3"/><ellipse cx="100" cy="78" rx="56" ry="42" fill="#f3ead2"/>${Array.from({length:22},(_,i)=>`<ellipse cx="${70+((i*37)%60)}" cy="${55+((i*23)%46)}" rx="4" ry="2.2" fill="#fffdf6" transform="rotate(${i*31} ${70+((i*37)%60)} ${55+((i*23)%46)})"/>`).join('')}<ellipse cx="108" cy="70" rx="5" ry="3.5" fill="#e9d3a0"/><ellipse cx="96" cy="84" rx="5" ry="3.5" fill="#e9d3a0"/></svg>`;
 return ''}
function bubbleArt(lines){return `<div style="width:100%;max-width:420px">${lines.map(([w,t],i)=>`<div style="display:flex;justify-content:${w==='me'?'flex-end':'flex-start'};margin:10px 0"><span class="bub ${w==='me'?'me':''}" style="font-size:${i?17:20}px;padding:12px 18px">${esc(t)}</span></div>`).join('')}</div>`}

/* ---------- tree ---------- */
function tree(side,D){
 const T=D.titles[side];const W=880,H=420,bw=158,bh=84;const col=i=>14+i*172;
 const row2=side==='wife'?[2,6,'P',4,7]:[2,5,'P',4,7];
 const row3=side==='wife'?{0:3,2:'Y'}:{0:3,1:6,2:'Y'};
 const nodes=[{k:0,x:col(1)+86,y:24},{k:1,x:col(2)+86,y:24}];
 row2.forEach((k,i)=>nodes.push(k==='P'?{p:1,x:col(i),y:178}:{k,x:col(i),y:178}));
 Object.entries(row3).forEach(([i,k])=>nodes.push(k==='Y'?{you:1,x:col(+i),y:318}:{k,x:col(+i),y:318}));
 let s=`<svg class="tree" viewBox="0 0 ${W} ${H}" role="img" aria-label="Family map">`;
 const mid=(col(1)+86+bw+col(2)+86)/2;
 s+=`<path d="M${col(1)+86+bw} 66 H ${col(2)+86} M ${mid} 66 V 140 M ${col(0)+bw/2} 140 H ${col(4)+bw/2} ${[0,1,2,3,4].map(i=>`M ${col(i)+bw/2} 140 V 178`).join(' ')}"/>`;
 s+=`<path d="${Object.keys(row3).map(i=>`M ${col(+i)+bw/2} 262 V 318`).join(' ')}" stroke-dasharray="4 5"/>`;
 nodes.forEach(n=>{let ko,ro,cls='node';
  if(n.you){ko='You';ro='나';cls+=' you'}else if(n.p){ko='Your partner';ro=side==='wife'?'남편 · 남자친구':'아내 · 여자친구'}else{const t=T[n.k];ko=t[3];ro=t[0].replace(' (single)','').replace(' (married)','')}
  s+=`<g class="${cls}" data-k="${n.k??''}" transform="translate(${n.x},${n.y})"><rect width="${bw}" height="${bh}" rx="12"/><text class="t" x="${bw/2}" y="39" text-anchor="middle">${esc(ko)}</text><text class="r" x="${bw/2}" y="62" text-anchor="middle">${esc(ro)}</text></g>`});
 return s+`<text class="r" x="${col(3)}" y="${H-12}">Married siblings: their spouses hang below them.</text></svg>`}

/* ---------- parts ---------- */
const PARTS=[
 ['start','00','Start here','시작하기','ink','knock.jpg',['The 10 rules that cover most situations','A 7-day plan before your first visit','How to use this kit']],
 ['titles','01',"Who's who",'호칭','red','door.jpg',['Tap-to-learn family map for both sides','16 core titles + 11 extended relatives','What the family will call you','Quiz yourself']],
 ['visit','02','The first visit','첫 인사','blue','alley.jpg',['What to wear and what to avoid','7 lines from the door to goodbye','The 8 questions they will ask you']],
 ['sgr','03','Meeting of the parents','상견례','jade','ducks.jpg',['What 상견례 is and how it flows','Who sits where','Lines for you and your parents']],
 ['table','04','At the table','밥상 예절','gold','spoon.jpg',['Place setting and seat of honor','9 table rules','5 compliments for the cook']],
 ['msgs','05','Messages to send','메시지','red',null,['32 ready-to-send messages','17 occasions, formal and warm','Copy, listen, save']],
 ['chat','06','The family group chat','가족 단톡방','blue',null,['What to do when you are added','The tone guide: ^^, ㅎㅎ, ㅋㅋ, ~','6 rules that keep you safe']],
 ['phone','07','Phone calls','안부 전화','jade',null,['A 2-minute call script','What to say if you don\'t understand','Video call tips']],
 ['decode','08','What they really mean','속뜻 해석','gold',null,['20 things parents say','What each one means','A reply you can send']],
 ['money','09','Gifts and money','선물 · 용돈','red','env.jpg',['How much for each occasion','Gifts by budget','Gifts some people avoid','How to write an envelope']],
 ['holidays','10','Seollal and Chuseok','명절','blue','tteokguk.jpg',['What happens hour by hour','The foods','How to do 세배, step by step','Checklists']],
 ['jesa','11','Ancestral rites','제사 · 차례','ink','charye.jpg',['What 제사 is','What you are expected to do','5 questions to ask your partner']],
 ['events','12','Weddings, funerals and milestones','경조사','jade','roof.jpg',['Wedding and funeral etiquette','First birthdays and 70th birthdays','The housewarming gift']],
 ['dates','13','Dates that move','날짜','gold','persimmon.jpg',['Lunar birthday finder','Seollal and Chuseok to 2036','The family year at a glance']],
 ['mistakes','14','15 common mistakes','흔한 실수','red',null,['Fifteen small slips','And what to do instead']],
 ['talk','15','Conversation','대화','blue','tea.jpg',['Safe topics','Answers to 4 common questions','21 everyday phrases']],
 ['print','16','Printables','인쇄용','jade',null,['Wallet card for both sides','Family calendar sheet','Gift and money log']],
];

const IC={
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
spoon:'<ellipse cx="12" cy="6.5" rx="3" ry="4"/><path d="M12 10.5V21"/>',
chop:'<path d="M9 3l1.5 18M15 3l-1.5 18"/>',
bowl:'<path d="M3.5 11h17a8.5 8 0 0 1-17 0z"/><path d="M9 7.5c0-1.2 1-1.8 1-3M14 7.5c0-1.2 1-1.8 1-3"/>',
cup:'<path d="M6 7h10v7a5 5 0 0 1-10 0z"/><path d="M16 9h1.5a2 2 0 0 1 0 4H16"/>',
bottle:'<path d="M10 2.5h4v4l2 3V21H8V9.5l2-3z"/><path d="M8 13h8"/>',
door:'<path d="M5 3h9v18H5z"/><path d="M14 12h7M18 9l3 3-3 3"/>',
chat:'<path d="M4 5h16v11H10l-6 4z"/><path d="M8 10h8"/>',
heart:'<path d="M12 20s-7.5-4.6-7.5-10.2A4 4 0 0 1 12 7.3a4 4 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
mute:'<path d="M4 5h16v11H10l-6 4z"/><path d="M9.5 8l5 5M14.5 8l-5 5"/>',
phone:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
video:'<rect x="3" y="6.5" width="12" height="11" rx="1.5"/><path d="M15 10.5l6-3.5v10l-6-3.5z"/>',
mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
health:'<circle cx="12" cy="12" r="9"/><path d="M12 7.5v9M7.5 12h9"/>',
child:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21c0-4.2 3.3-7 7.5-7s7.5 2.8 7.5 7"/>',
globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3.3 3.2 14.7 0 18M12 3c-3.2 3.3-3.2 14.7 0 18"/>',
tv:'<rect x="3" y="5.5" width="18" height="12" rx="1.5"/><path d="M8 21h8M12 17.5V21"/>',
rings:'<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M10 5.5l2-2.5 2 2.5"/>',
candle:'<path d="M9.5 10h5v11h-5z"/><path d="M12 3c1.3 1.6 1.3 3.4 0 5-1.3-1.6-1.3-3.4 0-5z"/><path d="M7 21h10"/>',
cake:'<path d="M4 13h16v8H4z"/><path d="M4 16.5c2.6 1.6 5.4-1.6 8 0s5.4 1.6 8 0"/><path d="M8 13V9.5M12 13V9.5M16 13V9.5"/>',
star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
house:'<path d="M3 11l9-7 9 7"/><path d="M5.5 9.5V20h13V9.5M10 20v-5h4v5"/>',
won:'<circle cx="12" cy="12" r="9"/><path d="M7.5 8.5l2 7 2.5-6 2.5 6 2-7M7 11.5h10"/>',
gift:'<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13"/><path d="M12 7c-1.5-3.5-5.5-3-4 0M12 7c1.5-3.5 5.5-3 4 0"/>'};
const ic=n=>'';
const REM={
start:['Follow your partner\'s lead in front of the family.','Two hands, a small bow and a warm 네 go a long way.','Agree on money and visits with your partner before every holiday.'],
titles:['Their parents are 아버님 and 어머님 from day one.','Senior siblings on their side: 형님 (or 아주버님 for his older brother).','When unsure, use the title your partner uses.'],
visit:['Bow, then 처음 뵙겠습니다.','Two hands for the gift. Downplay it.','Answer big questions together with your partner.'],
sgr:['It is a meal between two families, not a test of you.','Let the parents lead. Answer briefly and warmly.','Thank both sets of parents before you leave.'],
table:['Wait for the eldest to start.','Spoon for rice, bowl stays on the table.','Never pour your own drink. Turn away to drink.'],
msgs:['Pick the tone first: formal for parents, warm once you are close.','Replace ○○ with the right name.','Short and sincere beats long.'],
chat:['Say hello when you are added.','React to parent photos, even with a sticker.','Never argue in the group, and never leave it.'],
phone:['Start with who you are: 어머님, 저 ○○예요.','Ask about meals and health.','Let the elder hang up first.'],
decode:['Read the intent, not the words.','"Don\'t bring anything" means bring something small.','When unsure, reply warmly and briefly.'],
money:['Cash always goes in an envelope.','New bills, and no amounts with 4.','Decide amounts with your partner first.'],
holidays:['Agree on the plan a week before.','Help in the kitchen. Washing dishes counts.','세배: a deep bow, then 새해 복 많이 받으세요.'],
jesa:['Every family does it differently. Follow theirs.','You are not expected to know the order of dishes.','If you can\'t bow for religious reasons, talk to your partner early.'],
events:['Weddings and funerals: always an envelope.','Funerals: dark clothes, quiet words.','Ask your partner what the family expects.'],
dates:['Seollal and Chuseok move every year.','Many parents celebrate the lunar birthday.','Put the dates in your phone calendar now.'],
mistakes:['Two hands, never one.','Don\'t start eating first or pour your own drink.','No messages late at night.'],
talk:['Food, health and your country are safe topics.','Answer marriage and baby questions together, with a smile.','네 and 그렇죠 keep a conversation going.']};
function opener(p,art){const[id,no,t,ko,c,img,list]=p;
 const R=REM[id];
 return (R?'':'')+`<div class="opener t-${c}"><div class="pan"><div><div class="no">${no}</div><h2>${esc(t)}</h2><div class="kot">${esc(ko)}</div></div><ul>${list.map(l=>`<li>${esc(l)}</li>`).join('')}</ul></div>
 ${img?`<div class="ph" style="background-image:url(../img/${img})" role="img" aria-label="${esc(t)}"></div>`:`<div class="ph art">${art||''}</div>`}</div>${R?`<div class="rem t-${c}"><div class="rh">In short</div><ol>${R.map(x=>`<li>${x}</li>`).join('')}</ol></div>`:''}`}
const cards=(arr,c)=>`<ol class="rules">${arr.map((x,i)=>`<li><span class="rn">${i+1}</span><div><b>${x[0]}</b><p>${x[1]}</p></div></li>`).join('')}</ol>`;
const line=(lab,ko,ro,en,part,extra='')=>{const m=en.match(/^(.*?)\s*\((.*)\)\s*$/);const mean=m?m[1]:en,note=m?m[2]:'';return `<div class="line"><div class="big-ko">${esc(ko)}</div><div class="ro">${esc(ro)}</div><div class="mean">${esc(mean)}</div>${(lab||note)?`<div class="when">${lab?`<b>${esc(lab)}</b>`:''}${note?`<span>${esc(note)}</span>`:''}</div>`:''}${extra}${acts(ko,en,part)}</div>`};

function render(D){
 META=JSON.parse(localStorage.getItem('starmeta')||'{}');
 const P=Object.fromEntries(PARTS.map(p=>[p[0],p]));
 const msgs=D.messages;const nMsg=msgs.reduce((a,o)=>a+o[2].length,0);
 const allTitles=[...D.titles.wife,...D.titles.husband];
 let h='';
 // PRINT COVER
 h+=`<div class="pcover printonly"><div class="pc-img" style="background-image:url(../img/table.jpg)"></div><div class="pc-txt"><div class="eyebrow">The Korean In-Laws Kit</div><h1>Meet the family<br><em>without getting lost.</em></h1><p>What to call, say, send and give: a complete guide for anyone dating or married to a Korean.</p><div class="pc-strip">${bojagi(800,60,7)}</div></div></div>`;
 // HOME
 h+=`<header class="home"><div class="wrap home-grid"><div><div class="eyebrow">The Korean In-Laws Kit</div><h1>Meet the family <em>without getting lost.</em></h1><p class="lede">Everything you need with your Korean partner's family: what to call everyone, what to say, what to send, how much to give, and what's actually going on at the holidays.</p>
 <div class="stats"><div><b>17</b><span>parts</span></div><div><b>${nMsg}</b><span>ready messages</span></div><div><b>${allTitles.length+D.extended.length}</b><span>family titles</span></div><div><b>2036</b><span>dates calculated to</span></div></div>
 <a class="btn red noprint" href="#start">Start here</a></div>
 <div class="collage"><figure class="c1"><img src="../img/table.jpg" alt="A Korean family table"></figure><figure class="c2"><img src="../img/ducks.jpg" alt="Wooden wedding ducks"></figure><figure class="c3"><img src="../img/jeonplate.jpg" alt="Holiday jeon"></figure><div class="chip-ko"><b>어머님</b><span>what you call your partner's mother, from day one</span></div></div></div></header>`;
 h+=`<section class="index"><div class="wrap"><h2>Inside the kit</h2><div class="idx">${PARTS.map((p,i)=>{const feat=[1,5,10].includes(i);return `<a href="#${p[0]}" class="${feat?'feat':'c-'+p[4]}" ${feat?`style="background-image:url(../img/${p[5]||'table.jpg'})"`:''}><span class="no">${p[1]}</span><div><b>${esc(p[2])}</b><br><small>${esc(p[3])}</small></div></a>`}).join('')}</div></div></section>`;
 h+='<main class="wrap">';
 // 00 START
 h+=`<section class="part" id="start">${opener(P.start)}
 <p class="lead">If you only read one page, read this one. Then use the menu to jump to whatever is coming up next: a first visit, a holiday, a message you need to send tonight.</p>
 <h3>The 10 rules</h3>${cards(D.start.rules.map((r,i)=>[r[0],r[1],['red','blue','gold','jade','ink'][i%5]]),'red')}
 <h3>Your first visit: a 7-day plan</h3><div class="hsteps">${D.start.prep.map(s=>`<div><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div>`).join('')}</div>
 <h3 class="noprint">How to use this kit</h3><div class="g3 noprint"><div class="box tint-soft"><h4>Listen</h4>Every Korean line has a Listen button. Your phone reads it aloud in Korean.</div><div class="box tint-soft"><h4>Save ★</h4>Star the lines you need. Find them all under My list at the top.</div><div class="box tint-soft"><h4>Search</h4>Looking for a phrase? Search finds any line in the kit, in English or Korean.</div></div>
 </section>`;
 // 01 TITLES
 h+=`<section class="part" id="titles">${opener(P.titles)}
 ${cards([['Two words per person','One you say <i>to</i> them, one you use <i>about</i> them.','red'],['Their parents: 아버님 · 어머님','From day one, even before marriage.','blue'],['형님 isn\'t only for men','A wife calls her husband\'s older sister 형님 too.','gold'],['Seniority beats age','A younger person on their side can still be your 형님.','jade']],'red')}
 <h3>시댁 and 처가댁: equal respect</h3><div class="eqbox"><div class="eqcol"><div class="eqh">Traditional titles lean one way</div><table class="eqt"><tr><th></th><th>His side</th><th>Her side</th></tr><tr><td>The family home</td><td><b>시댁</b> (honorific)</td><td><b>처가</b> (plain)</td></tr><tr><td>Younger brother</td><td><b>도련님</b> 'young master'</td><td><b>처남</b> (plain)</td></tr><tr><td>Younger sister</td><td><b>아가씨</b> 'miss'</td><td><b>처제</b> (plain)</td></tr></table></div><div class="eqcol"><div class="eqh">What this kit does, and what many couples do now</div><ul class="eqlist"><li>We write <b>시댁</b> and <b>처가댁</b>. 처가댁 is the honorific form of 처가 in the Standard Korean Dictionary, so both families get the same respect.</li><li>In 2020 the National Institute of Korean Language suggested alternatives to 도련님, 서방님 and 아가씨: the person's name + 씨, or your child's name + 삼촌 or 고모.</li><li>On her side, 처제님 is a respectful choice when she is older than you.</li><li>Families differ. Ask your partner which titles their family is happy with before you switch.</li></ul></div></div>
 <h3>The family map</h3><div class="seg noprint" id="side"><button data-s="wife" class="on">I'm the wife / girlfriend</button><button data-s="husband">I'm the husband / boyfriend</button></div>
 <div class="treewrap" id="treebox"></div><div class="tdetail box tint-red noprint" id="tdetail"></div>
 <div class="printonly"><h4 style="margin-top:18px">If you are the husband: her family (처가댁)</h4><div class="treewrap">${tree('husband',D)}</div></div>
 <h3>Full list</h3>${['wife','husband'].map(s=>`<h4 style="margin-top:18px">${s==='wife'?'His family (시댁), if you are the wife':'Her family (처가댁), if you are the husband'}</h4><table class="ttable"><tr><th>Who</th><th>Call them</th><th>Talk about them</th><th>Good to know</th></tr>${D.titles[s].map(t=>`<tr><td><b>${esc(t[0])}</b></td><td><span class="ko">${esc(t[3])}</span><div class="ro">${esc(t[4])}</div></td><td>${esc(t[1])}<div class="ro">${esc(t[2])}</div></td><td>${esc(t[5])}</td></tr>`).join('')}</table>`).join('')}
 <h3>The extended family</h3><p class="mute">At holidays and weddings you'll meet aunts, uncles and grandparents. Use the same title your partner uses.</p><table class="ttable"><tr><th>Who (your partner's)</th><th>Call them</th><th>Talk about them</th><th>Good to know</th></tr>${D.extended.map(t=>`<tr><td><b>${esc(t[0])}</b></td><td><span class="ko">${esc(t[1])}</span><div class="ro">${esc(t[2])}</div></td><td>${esc(t[3])}</td><td>${esc(t[4])}</td></tr>`).join('')}</table>
 <h3>What they will call you</h3><div class="g2">${['If you are the wife','If you are the husband'].map(k=>`<div class="box"><h4>${k}</h4>${D.called.filter(c=>c[0]===k).map(c=>`<div style="padding:10px 0;border-top:1px solid var(--line)"><span class="ko" style="font-size:20px">${esc(c[1])}</span> <span class="ro">${esc(c[2])}</span><div style="font-size:14px">${esc(c[3])}</div></div>`).join('')}</div>`).join('')}</div>
 <h3 class="noprint">Quiz yourself</h3><div class="quiz noprint"><div class="flip" id="flip" role="button" tabindex="0"><div class="q" id="fq"></div><div class="a" id="fa"></div><small id="fs">Tap to reveal</small></div><button class="btn ghost" id="fnext">Next card</button></div>
 </section>`;
 // 02 VISIT
 h+=`<section class="part" id="visit">${opener(P.visit)}
 ${cards([['Bow first, then speak','A 30–45° bow, then 처음 뵙겠습니다.','blue'],['Bring a gift','Fruit, beef set or red ginseng. Two hands.','red'],['Eat, and praise it','Say 맛있어요 more than once.','gold'],['Offer to help twice','Then do the dishes.','jade']],'blue')}
 <div class="split"><div><h3>What to wear</h3><ul class="check">${D.visit.wear.map(w=>`<li><input type="checkbox">${esc(w)}</li>`).join('')}</ul></div><div><h3>Give with two hands</h3><div class="box tint-blue" style="text-align:center">${handsSVG()}<p style="margin:8px 0 0">Gifts, money, a glass, a business card: always two hands, or one hand supporting the other wrist.</p></div></div></div>
 <h3>From the door to goodbye</h3><div class="lines">${D.first.say.map(r=>line(r[0],r[1],r[2],r[3],'First visit')).join('')}</div>
 <h3>The 8 questions they will ask you</h3><div class="decs">${D.first.asked.map(r=>`<div class="dec"><div><span class="bub">${esc(r[0])}</span><div class="ro">${esc(r[1])}</div><div class="means">${esc(r[2])}</div></div><div><div class="mute">You can say</div><span class="bub me">${esc(r[3])}</span>${acts(r[3].replace(/\(.*\)/,'').trim(),r[1],'First visit')}</div></div>`).join('')}</div>
 <h3>Five things to avoid on day one</h3><div class="nope">${D.visit.avoid.map(a=>`<div><b>${esc(a[0])}</b>${esc(a[1])}</div>`).join('')}</div>
 </section>`;
 // 03 SANGGYEONRYE
 const S=D.sgr;
 h+=`<section class="part" id="sgr">${opener(P.sgr)}
 <p class="lead">${esc(S.what)}</p>
 <h3>How it usually goes</h3><div class="steps">${S.flow.map(f=>`<div class="st"><div><b>${esc(f[0])}</b>${esc(f[1])}</div></div>`).join('')}</div>
 <h3>Who sits where</h3><div class="box">${seatSVG()}</div>
 <h3>Tips for the day</h3><div class="g2">${S.tips.map(t=>`<div class="box tint-jade">${esc(t)}</div>`).join('')}</div>
 <h3>Lines for the day</h3><div class="lines">${S.lines.map(r=>line(r[0],r[1],r[2],r[3],'상견례')).join('')}</div>
 <h3>Words you'll hear</h3><div class="g2">${S.terms.map(t=>`<div class="box"><h4>${esc(t[0])}</h4>${esc(t[1])}</div>`).join('')}</div>
 </section>`;
 // 04 TABLE
 h+=`<section class="part" id="table">${opener(P.table)}
 <h3>The place setting</h3><div class="box">${tableSVG()}<p class="mute" style="margin:8px 0 0">Rice on the left, soup on the right, spoon and chopsticks to the right. Shared side dishes in the middle. The eldest sits farthest from the door.</p></div>
 <h3>9 rules at the table</h3><div class="g3">${D.table.rules.map((r,i)=>`<div class="box">${ic(['clock','spoon','bowl','chop','cup','cup','bottle','clock','door'][i])}<h4><span style="color:var(--red)">${String(i+1).padStart(2,'0')}</span> ${esc(r[0])}</h4>${esc(r[1])}</div>`).join('')}</div>
 <h3>Drinking with elders</h3><div class="split"><div class="picto" style="grid-template-columns:1fr 1fr"><figure>${pic('receive')}<figcaption><b>Receive with two hands</b>Hold your glass up when an elder pours.</figcaption></figure><figure>${pic('drink')}<figcaption><b>Turn away to drink</b>Turn your head and cover the glass slightly.</figcaption></figure></div><div class="box tint-gold"><h4>Pouring</h4><p>Pour for elders with two hands, or your right hand with the left touching your right arm. Never pour your own. If you don't drink, accept the first pour and leave it full; a full glass means 'no more, thank you'.</p></div></div>
 <h3>5 things to say about the food</h3><div class="lines">${D.table.praise.map(r=>line('',r[0],r[1],r[2],'At the table')).join('')}</div>
 ${D.sayno?`<h3>Saying no without offending</h3><p class="mute">Most offers come twice. Declining once is polite modesty; a third offer usually means they really want you to accept.</p><div class="lines">${D.sayno.map(r=>line(r[0],r[1],r[2],r[3],'Saying no')).join('')}</div>`:''}
 </section>`;
 // 05 MESSAGES
 h+=`<section class="part" id="msgs">${opener(P.msgs,bubbleArt([['them','생신 축하드려요! 🎂'],['me','어머님, 오늘 맛있는 거 많이 드세요 😊'],['them','고맙다 ^^']]))}
 <p class="lead">${nMsg} messages for ${msgs.length} occasions. Pick the occasion and the tone. Replace ○○ with your name or your partner's.<span class="noprint"> Tap Copy to paste it into KakaoTalk.</span></p>
 <div class="noprint" id="msgview"><div class="chips" id="occ">${msgs.map((o,i)=>`<button class="chip ${i?'':'on'}" data-i="${i}">${esc(o[0])}</button>`).join('')}</div><div id="msgs1"></div></div>
 <div class="printonly">${msgs.map(o=>`<h3>${esc(o[0])}</h3><p class="occh">${esc(o[1])}</p><div class="pmsgs">${o[2].map(m=>msgCard(m,o[0])).join('')}</div>`).join('')}</div>
 </section>`;
 // 06 CHAT
 const C=D.chat;
 h+=`<section class="part" id="chat">${opener(P.chat,phone(C.chat))}
 <p class="lead">${esc(C.intro)}</p>
 <h3>6 rules</h3><div class="g3">${C.rules.map((r,i)=>`<div class="box ${i===5?'tint-red':''}">${ic(['chat','heart','clock','sun','mute','door'][i])}<h4>${esc(r[0])}</h4>${esc(r[1])}</div>`).join('')}</div>
 <h3>The tone guide</h3><div class="tone">${C.tone.map(t=>`<div><b>${esc(t[0])}</b>${esc(t[1])}</div>`).join('')}</div>
 <h3>Messages for the group chat</h3><p class="mute">Part 05 has ready messages for joining the family chat and for replying to good-morning images. <a class="goto" href="#msgs">Go to messages →</a></p>
 </section>`;
 // 07 PHONE
 const PH=D.phone;
 h+=`<section class="part" id="phone">${opener(P.phone,bubbleArt([['them','여보세요?'],['me','어머님, 저 ○○예요. 식사하셨어요?'],['them','그래, 먹었다. 너는?']]))}
 <p class="lead">${esc(PH.intro)}</p><h3>The 2-minute script</h3><div class="lines">${PH.script.map(r=>line(r[0],r[1],r[2],r[3],'Phone')).join('')}</div>
 <h3>Tips</h3><div class="g3">${PH.tips.map((t,i)=>`<div class="box tint-jade">${ic(['phone','video','mic'][i])}${esc(t)}</div>`).join('')}</div></section>`;
 // 08 DECODE
 h+=`<section class="part" id="decode">${opener(P.decode,bubbleArt([['them','아무것도 사 오지 마.'],['me','네~ 그래도 조금만 사 갈게요 😊']]))}
 <p class="lead">Many Korean parents don't say things directly. Read the intent, not the words. When unsure, reply warmly and briefly.</p>
 <div class="decs">${D.decode.map(d=>`<div class="dec"><div><span class="bub">${esc(d[0])}</span><div class="ro">${esc(d[1])}</div><div class="means red">→ ${esc(d[2])}</div></div><div><div class="mute">Reply</div><span class="bub me">${esc(d[3])}</span>${d[3].startsWith('(')?'':acts(d[3],d[1],'Decoder',1)}</div></div>`).join('')}</div>
 </section>`;
 // 09 MONEY
 const G=D.gifts;
 h+=`<section class="part" id="money">${opener(P.money)}
 ${cards([['Always an envelope','Cash is never handed over bare.','red'],['New bills','Banks run out before holidays. Get them early.','gold'],['Agree first','Decide amounts with your partner before every holiday.','blue'],['Round amounts','₩50,000 or ₩100,000. Avoid amounts with 4.','jade']],'red')}
 <h3>How much, for what</h3><div style="overflow-x:auto"><table class="money"><tr><th>Occasion</th><th>What</th><th>Typical</th><th>Note</th></tr>${D.money.map(m=>`<tr><td><b>${esc(m[0])}</b></td><td>${esc(m[1])}</td><td class="amt">${esc(m[2])}</td><td>${esc(m[3])}</td></tr>`).join('')}</table></div><p class="mute" style="margin-top:10px">${esc(D.money_note)}</p>
 <h3>Gifts by budget</h3><div class="budget">${G.gifts.map((g,i)=>`<div>${ic(['won','won','gift','globe'][i])}<b>${esc(g[0])}</b>${esc(g[1])}</div>`).join('')}</div>
 <h3>${G.avoid.length} gifts some people avoid</h3><div class="nope">${G.avoid.map(a=>`<div><b>${esc(a[0])}</b>${esc(a[1])}</div>`).join('')}</div>
 <h3>How to write the envelope</h3><div class="envs">${G.envelope.map(e=>`<figure>${envSVG(e[0]==='Holiday allowance'?'감사합니다':e[1].split(' (')[0],'front')}<figcaption><b>${esc(e[0])}</b>${esc(e[1])}<br>${esc(e[2])}</figcaption></figure>`).join('')}</div>
 <div class="box tint-soft" style="margin-top:14px;display:grid;grid-template-columns:120px 1fr;gap:18px;align-items:center"><div>${envSVG('','back')}</div><div><h4>The back</h4>Write your full name at the bottom left of the back. For couples, write both names or 'Name & Name'. Use black or blue ink, never red.</div></div>
 </section>`;
 // 10 HOLIDAYS
 const HX=D.holx;const fimg={'떡국':'tteokguk.jpg','전':'jeon.jpg','잡채':'japchae.jpg','송편':'','식혜':''};
 h+=`<section class="part" id="holidays">${opener(P.holidays)}
 ${cards([['Decide the plan before','Which family first, how long you stay.','blue'],['Help in the kitchen','Washing dishes counts.','red'],['세배 on 설날','A deep bow, then 새해 복 많이 받으세요.','gold'],['Take the food home','Accept leftovers with thanks.','jade']],'blue')}
 <h3>The day, hour by hour</h3><div class="steps">${D.holiday.map(h2=>`<div class="st"><div><b>${esc(h2[0])}</b>${esc(h2[1])}</div></div>`).join('')}</div>
 <h3>The foods</h3><div class="foods">${HX.foods.map(f=>{const k=f[0].split(' ')[0];const im=fimg[k];return `<figure><div class="fimg ${im?'':'art'}" ${im?`style="background-image:url(../img/${im})"`:''}>${im?'':foodArt(k)}</div><figcaption><b>${esc(f[0])}</b>${esc(f[1])}</figcaption></figure>`}).join('')}</div>
 <h3>세배, step by step</h3><div class="picto">${HX.sebae.map((s,i)=>`<figure>${pic(['stand','kneel','bow','sit','receive'][i])}<figcaption><b>${i+1}. ${esc(s[0])}</b>${esc(s[1])}</figcaption></figure>`).join('')}</div>
 ${acts('새해 복 많이 받으세요','Happy New Year (may you receive many blessings)','설날')}
 <h3>Checklists</h3><div class="g2"><div class="box"><h4>A week before</h4><ul class="check">${['Agree on visit order and how long you stay','Agree on the 용돈 amount for each family','Get new bills for envelopes (banks run out)','Buy a gift set (fruit, 한우, 홍삼)','Pack indoor clothes: neat, comfortable, warm socks'].map(t=>`<li><input type="checkbox">${esc(t)}</li>`).join('')}</ul></div><div class="box"><h4>On the day</h4><ul class="check">${['Greet each elder by title (Part 01)','Offer to help, then help with something','세배 if it is 설날','Hand over the 용돈 envelope with two hands','Send a thank-you message that night (Part 05)'].map(t=>`<li><input type="checkbox">${esc(t)}</li>`).join('')}</ul></div></div>
 <h3>Talk to your partner</h3><div class="g3">${HX.talk.map(t=>`<div class="box tint-blue">${esc(t)}</div>`).join('')}</div>
 </section>`;
 // 11 JESA
 const J=D.jesa;
 h+=`<section class="part" id="jesa">${opener(P.jesa)}<p class="lead">${esc(J.what)}</p>
 <div class="split"><div><h3>Good to know</h3><ul class="check">${J.facts.map(f=>`<li><span style="color:var(--red);font-weight:900">•</span>${esc(f)}</li>`).join('')}</ul></div><div><div class="ask"><b>Ask your partner</b><ul>${J.ask.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></div></div></div></section>`;
 // 12 EVENTS
 h+=`<section class="part" id="events">${opener(P.events)}${D.events.map((e,i)=>`<div class="ev"><div>${ic(['rings','candle','cake','star','house'][i])}<h4>${esc(e[0])}</h4><div class="kt">${esc(e[1])}</div></div><ul>${e[2].map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}
 <h3>At the funeral altar</h3><div class="picto" style="grid-template-columns:repeat(3,1fr)"><figure>${pic('stand')}<figcaption><b>1. Incense or a flower</b>Light incense or lay a white flower.</figcaption></figure><figure>${pic('bow')}<figcaption><b>2. Bow twice</b>Or bow your head deeply once if you don't do floor bows.</figcaption></figure><figure>${pic('stand')}<figcaption><b>3. Bow to the family</b>One bow to the chief mourners. Say little or nothing.</figcaption></figure></div>
 ${line('To the family','얼마나 상심이 크십니까','eolmana sangsimi keusimnikka','How great your sorrow must be.','Funeral')}${D.hospital?`<h3>Visiting someone in hospital (병문안)</h3><div class="g2">${D.hospital.tips.map(t=>`<div class="box"><h4>${esc(t[0])}</h4>${esc(t[1])}</div>`).join('')}</div><div class="lines">${D.hospital.say.map(r=>line('',r[0],r[1],r[2],'Hospital visit')).join('')}</div>`:''}</section>`;
 // 13 DATES
 h+=`<section class="part" id="dates">${opener(P.dates)}
 <p class="lead">Seollal (설날) and Chuseok (추석) follow the lunar calendar, so they move every year. Many parents also celebrate their birthday on the lunar date.</p>
 <h3>Lunar birthday finder</h3><p class="printonly">Use the online kit to convert any lunar birthday to its solar date for every year to 2036 and add reminders to your phone calendar.</p>
 <form class="lunar box" id="lf"><label>Name<input id="lname" value="어머님 생신"></label><label>Lunar month<select id="lm">${Array.from({length:12},(_,i)=>`<option>${i+1}</option>`).join('')}</select></label><label>Lunar day<select id="ld">${Array.from({length:30},(_,i)=>`<option>${i+1}</option>`).join('')}</select></label><label class="lp"><input type="checkbox" id="ll">Leap month (윤달)</label><button class="btn" type="submit">Find the dates</button></form><div class="res" id="lres"></div>
 <h3>Seollal and Chuseok, every year to 2036</h3><div class="cal">${D.hol.map((x,i)=>{const o=(D.holoff||[])[i]||[];return `<div class="y"><b>${x[0]}</b><div><span>설날</span><span style="text-align:right"><strong>${fmt(x[1])}</strong>${o[1]?`<small class="mute" style="display:block;font-size:12px;font-weight:500">Off ${rg(o[1],o[2])}</small>`:''}</span></div><div><span>추석</span><span style="text-align:right"><strong>${fmt(x[2])}</strong>${o[3]?`<small class="mute" style="display:block;font-size:12px;font-weight:500">Off ${rg(o[3],o[4])}</small>`:''}</span></div><div class="mute"><span>어버이날</span><span>May 8</span></div></div>`}).join('')}</div>
 <p class="mute" style="margin-top:10px">Each holiday is at least a three-day public holiday: the day before, the day, and the day after. If one overlaps a Sunday or another public holiday, the next weekday is off too. Days off include substitute holidays under the current rules (2032–2036 are projections); check the official calendar each year. Computed from the Korea Astronomy and Space Science Institute lunar calendar.</p>
 <div class="noprint"><a class="btn ghost" id="holics" href="#">Add all holidays to my calendar (.ics)</a></div>
 <h3>The family year</h3><div class="year">${D.calendar.map(c=>`<div><small>${esc(c[0])}</small><b>${esc(c[1])}</b>${esc(c[2])}</div>`).join('')}</div></section>`;
 // 14 MISTAKES
 h+=`<section class="part" id="mistakes">${opener(P.mistakes,`<div style="width:100%;max-width:440px;aspect-ratio:1/1;border-radius:12px;overflow:hidden">${bojagi(400,400,11,['#fbefeb','#eef1f7','#ffffff','#f4f3f0','#e8b4a6','#9fb0cf','#ffffff','#eef1f7'])}</div>`)}
 <div class="mist">${D.mistakes.map((m,i)=>`<div><span class="i">${String(i+1).padStart(2,'0')}</span><div><b>${esc(m[0])}</b><span>${esc(m[1])}</span></div></div>`).join('')}</div></section>`;
 // 15 TALK
 const TK=D.talk;
 h+=`<section class="part" id="talk">${opener(P.talk)}
 <h3>Safe topics</h3><div class="g3">${TK.safe.map((s,i)=>`<div class="box tint-blue">${ic(['bowl','health','child','globe','tv'][i])}<h4>${esc(s[0])}</h4>${esc(s[1])}</div>`).join('')}</div>
 <h3>Questions you will hear, and good answers</h3><div class="decs">${TK.answers.map(a=>`<div class="dec"><div><span class="bub">${esc(a[0])}</span><div class="ro">${esc(a[1])}</div></div><div><span class="bub me">${esc(a[2])}</span><div class="ro">${esc(a[3])}</div>${acts(a[2],a[3],'Conversation')}</div></div>`).join('')}</div>
 <h3>${D.phrases.length} everyday phrases</h3><div class="phr">${D.phrases.map(p=>`<div><span class="ko">${esc(p[0])}</span><div class="ro">${esc(p[1])}</div><div style="font-size:14px;margin:4px 0 8px">${esc(p[2])}</div>${acts(p[0].split(' / ')[0],p[2],'Phrases')}</div>`).join('')}</div></section>`;
 // 16 PRINT
 h+=`<section class="part" id="print">${opener(P.print,`<div style="width:100%;max-width:440px">${walletCard('wife',D)}</div>`)}
 <h3>Wallet cards</h3><p class="mute noprint">Print this section (or the whole kit) from your browser's print menu, or save it as PDF.</p><div class="wallet">${['wife','husband'].map(s=>walletCard(s,D)).join('')}</div>
 <h3>Family calendar</h3><table class="log"><tr><th style="width:30%">Who</th><th>Birthday (lunar or solar?)</th><th>This year's date</th><th>Gift / message sent</th></tr>${Array.from({length:7},()=>'<tr><td></td><td></td><td></td><td></td></tr>').join('')}</table>
 <h3>Gift and money log</h3><p class="mute">Many Korean families keep track of 경조사 gifts so they can return the same amount later. This table does that.</p><table class="log"><tr><th>Date</th><th>Occasion</th><th>From / to</th><th>Amount or gift</th></tr>${Array.from({length:9},()=>'<tr><td></td><td></td><td></td><td></td></tr>').join('')}</table>
 <div class="noprint" style="margin-top:18px"><button class="btn" onclick="print()">Print or save as PDF</button></div></section>`;
 h+='</main>';
 $('#kit').innerHTML=h;
 // titles interactions
 const renderTree=()=>{const side=$('#side .on').dataset.s;$('#treebox').innerHTML=tree(side,D);const T=D.titles[side];
  const show=k=>{const t=T[k];$$('#treebox .node').forEach(n=>n.classList.toggle('sel',n.dataset.k==String(k)));
   $('#tdetail').innerHTML=`<div><div class="bigt">${esc(t[3])}</div><div class="ro">${esc(t[4])}</div></div><div><div class="mute" style="font-weight:700">${esc(t[0])} · you call them ${esc(t[3])}. About them: ${esc(t[1])}</div><p style="margin:6px 0 10px">${esc(t[5])}</p>${acts(t[3],t[0],'Titles')}</div>`};
  $$('#treebox .node').forEach(n=>n.addEventListener('click',()=>{if(n.dataset.k!=='')show(+n.dataset.k)}));show(0)};
 $$('#side button').forEach(b=>b.addEventListener('click',()=>{$$('#side button').forEach(x=>x.classList.toggle('on',x===b));renderTree()}));renderTree();
 // quiz
 const deck=[...D.titles.wife.map(t=>[t[0]+' (if you are the wife)',t[3],t[4]]),...D.titles.husband.map(t=>[t[0]+' (if you are the husband)',t[3],t[4]]),...D.extended.map(t=>["Your partner's "+t[0].toLowerCase(),t[1],t[2]])];
 let qi=Math.floor(Math.random()*deck.length),shown=false;const qs=()=>{const d=deck[qi];$('#fq').textContent=d[0];$('#fa').textContent=shown?d[1]:'?';$('#fs').textContent=shown?d[2]:'Tap to reveal'};
 $('#flip').onclick=()=>{shown=!shown;qs();if(shown)say(deck[qi][1])};$('#fnext').onclick=()=>{qi=(qi+1+Math.floor(Math.random()*5))%deck.length;shown=false;qs()};qs();
 // messages
 const showOcc=i=>{const o=msgs[i];$$('#occ .chip').forEach(c=>c.classList.toggle('on',+c.dataset.i===i));$('#msgs1').innerHTML=`<p class="occh">${esc(o[1])}</p>`+o[2].map(m=>msgCard(m,o[0])).join('')};
 $$('#occ .chip').forEach(c=>c.addEventListener('click',()=>showOcc(+c.dataset.i)));showOcc(0);
 // checklists
 $$('ul.check input').forEach((c,i)=>{c.checked=localStorage.getItem('ck'+i)==='1';c.addEventListener('change',()=>localStorage.setItem('ck'+i,c.checked?'1':'0'))});
 // lunar
 $('#lf').addEventListener('submit',e=>{e.preventDefault();const k=($('#ll').checked?'L':'')+$('#lm').value+'-'+$('#ld').value;const rows=[];
  Object.entries(D.lunar).forEach(([y,r])=>{let v=r[k];let note='';if(!v&&!$('#ll').checked&&$('#ld').value==='30'){v=r[$('#lm').value+'-29'];if(v)note='No 30th this year, so the 29th'}if(!v&&$('#ll').checked)note='No leap month this year';rows.push([y,v,note])});
  window._ev=rows.filter(r=>r[1]).map(r=>[r[0]+'-'+r[1],$('#lname').value]);
  $('#lres').innerHTML=`<table>${rows.map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1]?fmt(r[0]+'-'+r[1]):'–'}</td><td class="mute">${r[2]}</td></tr>`).join('')}</table><p style="margin-top:12px"><a class="btn" href="#" id="bics">Add these to my calendar (.ics)</a></p>`;
  $('#bics').onclick=ev=>{ev.preventDefault();ics(window._ev,'lunar-birthday.ics')}});
 $('#holics').onclick=e=>{e.preventDefault();const ev=[];D.hol.forEach(x=>{ev.push([x[1],'설날 Seollal']);ev.push([x[2],'추석 Chuseok'])});ics(ev,'korean-holidays.ics')};
 // search index
 const IDX=[];const add=(ko,en,part)=>IDX.push({ko,en,part});
 allTitles.forEach(t=>add(t[3],t[0],'Titles'));D.extended.forEach(t=>add(t[1],t[0],'Titles'));D.first.say.forEach(r=>add(r[1],r[3],'First visit'));D.first.asked.forEach(r=>{add(r[0],r[1],'Questions');add(r[3],r[2],'Answers')});
 msgs.forEach(o=>o[2].forEach(m=>add(m[1],m[2],'Message · '+o[0])));D.decode.forEach(d=>{add(d[0],d[2],'Decoder');add(d[3],'Reply','Decoder')});D.phrases.forEach(p=>add(p[0],p[2],'Phrases'));
 S.lines.forEach(r=>add(r[1],r[3],'상견례'));PH.script.forEach(r=>add(r[1],r[3],'Phone'));D.table.praise.forEach(r=>add(r[0],r[2],'At the table'));TK.answers.forEach(a=>add(a[2],a[3],'Conversation'));
 const listHTML=arr=>arr.length?arr.map(x=>`<div class="it"><small>${esc(x.part)}</small><span class="ko">${esc(x.ko)}</span><div style="font-size:14px;color:var(--ink2)">${esc(x.en)}</div>${acts(x.ko,x.en,x.part,1)}</div>`).join(''):'<p class="mute" style="padding:14px 0">Nothing here yet.</p>';
 const openSheet=(mode)=>{$('#ov').classList.add('open');if(mode==='search'){$('#q').hidden=false;$('#sht').textContent='';$('#q').value='';$('#q').focus();$('#list').innerHTML=listHTML(IDX.slice(0,12))}else{$('#q').hidden=true;$('#sht').textContent='My list ★';$('#list').innerHTML=listHTML([...STARS].map(k=>IDX.find(x=>x.ko===k)||{ko:k,en:(META[k]||{}).en||'',part:(META[k]||{}).part||''}))}};
 $('#bsearch').onclick=()=>openSheet('search');$('#bstar').onclick=()=>openSheet('star');
 $('#q').addEventListener('input',()=>{const v=$('#q').value.trim().toLowerCase();$('#list').innerHTML=listHTML(v?IDX.filter(x=>(x.ko+' '+x.en+' '+x.part).toLowerCase().includes(v)).slice(0,60):IDX.slice(0,12))});
 $('#ov').addEventListener('click',e=>{if(e.target.id==='ov'||e.target.closest('#close'))$('#ov').classList.remove('open')});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#ov').classList.remove('open')});
 $$('.cn').forEach(c=>{const h=c.nextElementSibling;if(h&&h.classList.contains('cn-hint')&&c.scrollWidth<=c.clientWidth+4)h.style.display='none'});
 saveStars();
}
function msgCard(m,occ){return `<div class="msg"><div class="top"><span class="lv ${['Formal','Warm'].includes(m[0])?m[0]:''}">${esc(m[0])}</span>${acts(m[1],m[2],'Message · '+occ,1)}</div><div class="txt">${esc(m[1])}</div><div class="en">${esc(m[2])}</div></div>`}
function phone(chat){return `<div class="phone"><div class="ph-top">우리 가족 (5)</div>${chat.map(([w,t])=>`<div class="m ${w}">${t.startsWith('[photo]')?`<span><i class="pic" style="background-image:url(../img/persimmon.jpg)"></i>${esc(t.replace('[photo] ',''))}</span>`:`<span>${esc(t)}</span>`}</div>`).join('')}</div>`}
function walletCard(s,D){return `<div class="wcard"><h4>${s==='wife'?'His family (시댁)':'Her family (처가댁)'}</h4><table>${D.titles[s].map(t=>`<tr><td>${esc(t[0])}</td><td>${esc(t[3])}</td></tr>`).join('')}</table></div>`}
function rg(a,b){const A=new Date(a+'T12:00:00'),B=new Date(b+'T12:00:00'),m=d=>d.toLocaleDateString('en-US',{month:'short'});return m(A)+' '+A.getDate()+'–'+(A.getMonth()!==B.getMonth()?m(B)+' ':'')+B.getDate()+' ('+(Math.round((B-A)/864e5)+1)+' days)'}
function fmt(iso){const d=new Date(iso+'T12:00:00');return d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}
function ics(evs,name){const p=n=>String(n).padStart(2,'0');let s='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Korean In-Laws Kit//EN\r\n';
 evs.forEach(([d,t],i)=>{const a=d.replace(/-/g,'');const nx=new Date(d+'T12:00:00');nx.setDate(nx.getDate()+1);const b=nx.getFullYear()+p(nx.getMonth()+1)+p(nx.getDate());
  s+=`BEGIN:VEVENT\r\nUID:${a}-${i}@inlawskit\r\nDTSTAMP:20261206T000000Z\r\nDTSTART;VALUE=DATE:${a}\r\nDTEND;VALUE=DATE:${b}\r\nSUMMARY:${t}\r\nBEGIN:VALARM\r\nTRIGGER:-P2D\r\nACTION:DISPLAY\r\nDESCRIPTION:${t} in 2 days\r\nEND:VALARM\r\nEND:VEVENT\r\n`});
 s+='END:VCALENDAR\r\n';const u=URL.createObjectURL(new Blob([s],{type:'text/calendar'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();toast('Calendar file downloaded. Open it to add reminders.')}
async function unlock(code){
 const enc=await (await fetch('data.enc.json')).json();const b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(code.trim().toUpperCase()),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b(enc.s),iterations:enc.i,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
 const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b(enc.v)},key,b(enc.c));return JSON.parse(new TextDecoder().decode(pt))}
async function boot(){
 const go=async c=>{const D=await unlock(c);localStorage.setItem('inlaws_code',c);$('#lockbox').remove();$('#app').hidden=false;render(D);if(location.hash){const t=document.querySelector(location.hash);t&&t.scrollIntoView()}};
 if(window.DEV_DATA){$('#lockbox').remove();$('#app').hidden=false;render(window.DEV_DATA);return}
 const saved=localStorage.getItem('inlaws_code');if(saved){try{await go(saved);return}catch(e){localStorage.removeItem('inlaws_code')}}
 $('#lf0').addEventListener('submit',async e=>{e.preventDefault();$('#err').textContent='';try{await go($('#code').value)}catch(x){$('#err').textContent='That code didn\'t work. Check your purchase email or receipt page.'}});
 const q=new URLSearchParams(location.search).get('code');if(q){$('#code').value=q;try{await go(q.trim());history.replaceState(null,'',location.pathname+location.hash)}catch(x){}}
}
boot();
