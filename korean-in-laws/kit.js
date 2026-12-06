const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SPK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),1600)}
let koVoice=null;function loadVoice(){const v=speechSynthesis.getVoices();koVoice=v.find(x=>/ko/i.test(x.lang))||null}
if('speechSynthesis' in window){loadVoice();speechSynthesis.onvoiceschanged=loadVoice}
function say(t){if(!('speechSynthesis' in window)){toast('Audio not supported on this browser');return}
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/○○/g,''));u.lang='ko-KR';u.rate=.85;if(koVoice)u.voice=koVoice;speechSynthesis.speak(u);if(!koVoice)toast('Tip: add a Korean voice in your phone settings for best audio')}
const sayBtn=t=>`<button class="say" data-say="${esc(t)}">${SPK}Listen</button>`;
const copyBtn=t=>`<button class="copy" data-copy="${esc(t)}">Copy</button>`;
document.addEventListener('click',e=>{const s=e.target.closest('[data-say]');if(s){say(s.dataset.say)}
 const c=e.target.closest('[data-copy]');if(c){navigator.clipboard.writeText(c.dataset.copy).then(()=>toast('Copied. Replace ○○ with the name.'))}});
const IC=[
'<path d="M5 10h14v10H5zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0"/>',
'<path d="M3 7h18v11H3z"/><path d="m3 7 9 6 9-6"/>',
'<path d="M4 21h16M6 21v-8h12v8M6 13c0-2 12-2 12 0M12 9V6M10 6h4"/>',
'<path d="M3 7h18v11H3z"/><path d="m3 7 9 6 9-6"/><path d="M8 4h8"/>',
'<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>',
'<path d="M12 3v18M7 8h10M9 21h6"/>'];
const icon=i=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${IC[i%IC.length]}</svg>`;
const glance=(items)=>`<div class="glance"><b class="k">At a glance</b><ol>${items.map(i=>`<li>${i}</li>`).join('')}</ol></div>`;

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
  if(n.you){ko='You';ro='나';cls+=' you'}else if(n.p){ko='Your partner';ro=side==='wife'?'남편 · 남자친구':'아내 · 여자친구'}else{const t=T[n.k];ko=t[3];ro=t[0].replace(' (single)','')}
  s+=`<g class="${cls}" data-k="${n.k??''}" transform="translate(${n.x},${n.y})"><rect width="${bw}" height="${bh}" rx="14"/><text class="t" x="${bw/2}" y="38" text-anchor="middle">${esc(ko)}</text><text class="r" x="${bw/2}" y="62" text-anchor="middle">${esc(ro)}</text></g>`});
 return s+`<text class="r" x="${col(3)}" y="${H-12}">Married? Siblings' spouses hang below them.</text></svg>`}

function renderTitles(D){
 const side=$('#side .on').dataset.s;$('#treebox').innerHTML=tree(side,D);
 const T=D.titles[side];
 const show=k=>{const t=T[k];$$('.tree .node').forEach(n=>n.classList.toggle('sel',n.dataset.k==String(k)));
  $('#tdetail').innerHTML=`<div class="grid2"><div><div class="muted">${esc(t[0])}</div><div style="font-size:30px;font-weight:700;line-height:1.2">${esc(t[3])} ${sayBtn(t[3])}</div><div class="ro">${esc(t[4])} · what you call them</div></div>
  <div><div class="muted">When you talk <i>about</i> them</div><div class="ko">${esc(t[1])}</div><div class="ro">${esc(t[2])}</div></div></div><p class="tip" style="margin:10px 0 0">${esc(t[5])}</p>`};
 $$('.tree .node').forEach(n=>n.addEventListener('click',()=>{if(n.dataset.k!=='')show(+n.dataset.k)}));show(0);
 $('#ttable').innerHTML=`<table class="money"><tr><th>Who</th><th>Call them</th><th>Talk about them</th></tr>${T.map(t=>`<tr><td>${esc(t[0])}</td><td><span class="ko">${esc(t[3])}</span> ${sayBtn(t[3])}<div class="ro">${esc(t[4])}</div></td><td>${esc(t[1])}</td></tr>`).join('')}</table>`;
}

function render(D){
 const main=$('#kit');
 const msgOcc=D.messages;
 main.innerHTML=`
<section class="part" id="p1"><div class="num">Part 1</div><h2>Who's who, and what to call them</h2>
${glance(['Every relative has two words: one you <b>say to them</b>, one you use to <b>talk about them</b>. Mixing them up is the #1 mistake.','Their parents are <b>아버님</b> and <b>어머님</b> from the first meeting, even before marriage.','Seniority on your partner\'s side beats age. A younger person can still be your 형님.'])}
<div class="seg noprint" id="side"><button data-s="wife" class="on">I'm the wife / girlfriend</button><button data-s="husband">I'm the husband / boyfriend</button></div>
<p class="muted noprint" style="margin:10px 0 4px">Tap anyone on the map.</p>
<div class="card" style="padding:10px"><div class="treewrap" id="treebox"></div><div class="swipe">Swipe to see everyone →</div></div>
<div class="card detail" id="tdetail"></div>
<h3>Full list</h3><div id="ttable"></div>
</section>

<section class="part" id="p2"><div class="num">Part 2</div><h2>The first meeting</h2>
${glance(['Bring a gift and hand it over with two hands (Part 5 has the list).','Say <b>처음 뵙겠습니다</b>, not 안녕하세요.','Expect personal questions. They are not rude in Korea. Answers are below.'])}
<h3>What to say, in order</h3>
<div class="card">${D.first.say.map(r=>`<div class="qa"><div class="muted">${esc(r[0])}</div><div><span class="ko">${esc(r[1])}</span> ${sayBtn(r[1])}</div><div class="ro">${esc(r[2])}</div><div class="tip">${esc(r[3])}</div></div>`).join('')}</div>
<h3>What they will ask you</h3>
<div class="card">${D.first.asked.map(r=>`<div class="qa"><div><span class="bubble">${esc(r[0])}</span> <span class="muted">${esc(r[1])}</span></div><div class="tip">${esc(r[2])}</div><div><span class="bubble me">${esc(r[3])}</span> ${sayBtn(r[3].replace(/\(.*?\)/g,''))}</div></div>`).join('')}</div>
<h3>Table manners in 6 lines</h3>
<ul class="check">${D.first.manners.map(m=>`<li><input type="checkbox">${esc(m)}</li>`).join('')}</ul>
</section>

<section class="part" id="p3"><div class="num">Part 3</div><h2>Messages you can send today</h2>
${glance(['Pick the occasion, pick the tone, tap <b>Copy</b>. Replace ○○ with your name or your partner\'s.','<b>Formal</b> is never wrong. Move to <b>Warm</b> once they write to you with emoji first.','Birthdays and holidays: send in the morning. Never after 9 pm.'])}
<div class="chips noprint" id="occ">${msgOcc.map((o,i)=>`<button class="chip ${i?'':'on'}" data-i="${i}">${esc(o[0])}</button>`).join('')}</div>
<div class="card" id="msgs"></div>
</section>

<section class="part" id="p4"><div class="num">Part 4</div><h2>What their messages really mean</h2>
${glance(['Korean parents rarely say things directly. Read the intent, not the words.','"Don\'t bring anything" means bring something small.','When unsure, reply warmly and briefly. 네 + thanks + emoji is a safe default.'])}
<div class="card">${D.decode.map(d=>`<div class="dec"><div><span class="bubble">${esc(d[0])}</span> <span class="muted">${esc(d[1])}</span></div><div class="means">→ ${esc(d[2])}</div><div><span class="bubble me">${esc(d[3])}</span> ${d[3].startsWith('(')?'':copyBtn(d[3])}</div></div>`).join('')}</div>
</section>

<section class="part" id="p5"><div class="num">Part 5</div><h2>Gifts and money</h2>
${glance(['Money goes in an envelope. Hand it over with two hands.','Avoid sets of 4, knives, handkerchiefs and shoes as gifts.','Agree on amounts with your partner before every holiday.'])}
<div class="card" style="overflow-x:auto"><table class="money"><tr><th>Occasion</th><th>What</th><th>Typical</th><th>Note</th></tr>${D.money.map((m,i)=>`<tr><td><div class="mrow">${icon(i)}<b>${esc(m[0])}</b></div></td><td>${esc(m[1])}</td><td class="amt">${esc(m[2])}</td><td class="tip">${esc(m[3])}</td></tr>`).join('')}</table>
<p class="muted" style="margin:10px 0 0">${esc(D.money_note)}</p></div>
</section>

<section class="part" id="p6"><div class="num">Part 6</div><h2>Surviving 설날 and 추석</h2>
${glance(['Offer to help in the kitchen, twice. Washing dishes counts.','Decide with your partner which family you visit first, before the holiday.','Accept the food they give you to take home.'])}
<div class="timeline">${D.holiday.map(h=>`<div class="st"><b>${esc(h[0])}</b><div class="tip">${esc(h[1])}</div></div>`).join('')}</div>
<h3>Holiday checklist</h3>
<div class="grid2"><div class="card"><b>A week before</b><ul class="check">${['Agree on visit order and how long you stay','Agree on the 용돈 amount for each family','Buy new bills for envelopes (banks run out)','Buy a gift set (fruit, 한우, 홍삼)','Pack indoor clothes: neat, comfortable, warm socks'].map(x=>`<li><input type="checkbox">${x}</li>`).join('')}</ul></div>
<div class="card"><b>On the day</b><ul class="check">${['Greet each elder by title (Part 1)','Offer to help, then help with something','세배 if it is 설날: 새해 복 많이 받으세요','Hand over the 용돈 envelope with two hands','Send a thank-you message that night (Part 3)'].map(x=>`<li><input type="checkbox">${x}</li>`).join('')}</ul></div></div>
</section>

<section class="part" id="p7"><div class="num">Part 7</div><h2>Dates that move every year</h2>
${glance(['설날 and 추석 follow the lunar calendar, so the date changes every year.','Many parents celebrate their birthday on the <b>lunar</b> date. Ask your partner which one.','Enter a lunar birthday below to get every solar date to 2036, then add them to your calendar.'])}
<h3>Lunar birthday finder</h3>
<form class="lunar card" id="lf"><label>Name<input id="lname" value="어머님 생신"></label><label>Lunar month<select id="lm">${Array.from({length:12},(_,i)=>`<option>${i+1}</option>`).join('')}</select></label><label>Lunar day<select id="ld">${Array.from({length:30},(_,i)=>`<option>${i+1}</option>`).join('')}</select></label><label class="lp"><input type="checkbox" id="ll"> Leap month (윤달)</label><button class="btn">Show dates</button></form>
<div class="res" id="lres"></div>
<h3>Holiday dates 2027–2036</h3>
<div class="cal">${D.hol.map(h=>`<div class="y"><b>${h[0]}</b><div class="d"><span>설날</span><strong>${fmt(h[1])}</strong></div><div class="d"><span>추석</span><strong>${fmt(h[2])}</strong></div><div class="d muted"><span>어버이날</span><span>May 8</span></div></div>`).join('')}</div>
<p class="muted">Each holiday is a three-day break: the day before, the day, and the day after. Dates computed from the Korea Astronomy and Space Science Institute lunar calendar.</p>
<div class="noprint"><a class="btn ghost" id="holics" href="#">Add all holidays to my calendar (.ics)</a></div>
</section>

<section class="part" id="p8"><div class="num">Part 8</div><h2>Printables</h2>
${glance(['Print this page, or save it as PDF from your browser\'s print menu.','Cut out the wallet card and keep it in your phone case before the first visit.','12 phrases cover 90% of a family visit.'])}
<h3>Wallet card</h3>
<div class="wallet">${['wife','husband'].map(s=>`<div class="wcard"><h4>${s==='wife'?'His family (시댁)':'Her family (처가)'}</h4><table>${D.titles[s].map(t=>`<tr><td>${esc(t[0])}</td><td>${esc(t[3])}</td></tr>`).join('')}</table></div>`).join('')}</div>
<h3>12 phrases for every visit</h3>
<div class="ph">${D.phrases.map(p=>`<div class="card"><div class="ko">${esc(p[0])}</div><div class="ro">${esc(p[1])}</div><div class="tip">${esc(p[2])}</div><div style="margin-top:6px" class="noprint">${sayBtn(p[0].split(' / ')[0])}</div></div>`).join('')}</div>
<div class="noprint" style="margin-top:18px"><button class="btn" onclick="print()">Print or save as PDF</button></div>
</section>`;
 $$('.check input').forEach((c,i)=>{c.checked=localStorage.getItem('ck'+i)==='1';c.addEventListener('change',()=>localStorage.setItem('ck'+i,c.checked?'1':'0'))});
 $$('#side button').forEach(b=>b.addEventListener('click',()=>{$$('#side button').forEach(x=>x.classList.toggle('on',x===b));renderTitles(D)}));
 renderTitles(D);
 const showOcc=i=>{const o=msgOcc[i];$$('#occ .chip').forEach(c=>c.classList.toggle('on',+c.dataset.i===i));
  $('#msgs').innerHTML=`<div class="muted" style="margin-bottom:6px">${esc(o[1])}</div>`+o[2].map(m=>`<div class="msg"><span class="lv ${['Formal','Warm'].includes(m[0])?m[0]:'other'}">${esc(m[0])}</span> ${copyBtn(m[1])} ${sayBtn(m[1])}<div class="ko" style="margin-top:8px;font-weight:600">${esc(m[1])}</div><div class="en">${esc(m[2])}</div></div>`).join('')};
 $$('#occ .chip').forEach(c=>c.addEventListener('click',()=>showOcc(+c.dataset.i)));showOcc(0);
 const lvc=m=>['Formal','Warm'].includes(m[0])?m[0]:'other';
 $('#msgs').insertAdjacentHTML('afterend',`<div class="printonly">${msgOcc.map(o=>`<div class="card pocc"><h3 style="margin-top:0">${esc(o[0])}</h3><div class="muted" style="margin-bottom:6px">${esc(o[1])}</div>${o[2].map(m=>`<div class="msg"><span class="lv ${lvc(m)}">${esc(m[0])}</span><div class="ko" style="margin-top:8px;font-weight:600">${esc(m[1])}</div><div class="en">${esc(m[2])}</div></div>`).join('')}</div>`).join('')}</div>`);
 $('#ttable').insertAdjacentHTML('afterend',`<div class="printonly">${['wife','husband'].map(s=>`<h4>${s==='wife'?'His family (시댁), if you are the wife':'Her family (처가), if you are the husband'}</h4><table class="money"><tr><th>Who</th><th>Call them</th><th>Talk about them</th><th>Tip</th></tr>${D.titles[s].map(t=>`<tr><td>${esc(t[0])}</td><td><span class="ko">${esc(t[3])}</span><div class="ro">${esc(t[4])}</div></td><td>${esc(t[1])}<div class="ro">${esc(t[2])}</div></td><td class="tip">${esc(t[5])}</td></tr>`).join('')}</table>`).join('')}</div>`);
 $('#lf').insertAdjacentHTML('beforebegin','<p class="printonly muted">The lunar birthday finder is interactive: open your online kit to convert any lunar date and add reminders to your calendar.</p>');
 $('#lf').addEventListener('submit',e=>{e.preventDefault();const k=($('#ll').checked?'L':'')+$('#lm').value+'-'+$('#ld').value;const rows=[];
  Object.entries(D.lunar).forEach(([y,r])=>{let v=r[k];let note='';if(!v&&!$('#ll').checked&&$('#ld').value==='30'){v=r[$('#lm').value+'-29'];if(v)note=' (no 30th this year, so the 29th)'}
   if(!v&&$('#ll').checked){note='No leap month this year';}rows.push([y,v,note])});
  window._ev=rows.filter(r=>r[1]).map(r=>[r[0]+'-'+r[1],$('#lname').value]);
  $('#lres').innerHTML=`<table>${rows.map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1]?fmt(r[0]+'-'+r[1]):'–'}</td><td class="muted">${r[2]}</td></tr>`).join('')}</table><p><a class="btn" href="#" id="bics">Add these to my calendar (.ics)</a></p>`;
  $('#bics').onclick=ev=>{ev.preventDefault();ics(window._ev,'lunar-birthday.ics')}});
 $('#holics').onclick=e=>{e.preventDefault();const ev=[];D.hol.forEach(h=>{ev.push([h[1],'설날 Seollal']);ev.push([h[2],'추석 Chuseok'])});ics(ev,'korean-holidays.ics')};
 const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting)$$('nav.tabs a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+x.target.id))}),{rootMargin:'-40% 0px -55% 0px'});
 $$('section.part').forEach(s=>io.observe(s));
}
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
 const saved=localStorage.getItem('inlaws_code');const go=async c=>{const D=await unlock(c);localStorage.setItem('inlaws_code',c);$('#lockbox').remove();$('#app').hidden=false;render(D);if(location.hash){const t=document.querySelector(location.hash);t&&t.scrollIntoView()}};
 if(window.DEV_DATA){$('#lockbox').remove();$('#app').hidden=false;render(window.DEV_DATA);return}
 if(saved){try{await go(saved);return}catch(e){localStorage.removeItem('inlaws_code')}}
 $('#lf0').addEventListener('submit',async e=>{e.preventDefault();$('#err').textContent='';try{await go($('#code').value)}catch(x){$('#err').textContent='That code didn\'t work. Check your purchase email or receipt page.'}});
 const q=new URLSearchParams(location.search).get('code');if(q){$('#code').value=q;try{await go(q.trim());history.replaceState(null,'',location.pathname+location.hash)}catch(x){}}
}
boot();
