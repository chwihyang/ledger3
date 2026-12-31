// 안개마을 게임모드: 마을, 밤 준비, 옷장, 재봉대, 성장, 토벌전.
// 가계부 숫자는 부모 화면이 보내 준 요약(fog:sum)만 읽는다. 장부 S는 받지도, 고치지도 않는다.
const Game=(()=>{
const $=i=>document.getElementById(i),won=n=>Math.round(+n||0).toLocaleString('ko-KR'),man=n=>(Math.round((+n||0)/1e4)).toLocaleString('ko-KR')+'만';
const cp=o=>JSON.parse(JSON.stringify(o));
function h(tag,attrs,...kids){const e=document.createElement(tag);for(const k in attrs||{}){const v=attrs[k];if(v==null||v===false)continue;if(k==='cls')e.className=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='html')e.innerHTML=v;else e.setAttribute(k,v===true?'':v)}for(const c of kids.flat(9))if(c!=null&&c!==false)e.append(c instanceof Node?c:document.createTextNode(c));return e}

/* ---- 옷과 꾸미기 목록 (좀비 가계부와 같은 그림) ---- */
const KIND={top:{tee:'티셔츠',long:'긴팔 티',shirt:'오픈 셔츠',knit:'니트',hoodie:'후드',jacket:'워크 재킷',varsity:'바시티 재킷',vest:'패딩 조끼',puffer:'푸퍼',coat:'롱코트'},bottom:{slim:'슬림 팬츠',wide:'와이드 팬츠',cargo:'카고 팬츠',jogger:'조거 팬츠',skirt:'스커트',shorts:'쇼츠'},shoes:{sneaker:'스니커즈',boots:'워크부츠',high:'하이탑'},hat:{beanie:'비니',cap:'볼캡',bucket:'버킷햇'},bag:{cross:'크로스백',backpack:'백팩'}};
const SLOT={top:'상의',bottom:'하의',shoes:'신발',hat:'모자',bag:'가방'};
const HAIR={crop:'짧은 머리',twoblock:'투블럭',part:'가르마 머리',bob:'단발',long:'긴 머리',pony:'묶은 머리',curly:'곱슬',wave:'긴 웨이브',bun:'올림머리'};
const EYE={round:'또렷한 눈',big:'큰 눈',sleepy:'졸린 눈',smile:'웃는 눈',sharp:'날카로운 눈'};
const FACE={'':'없음',glass:'안경',shade:'선글라스',mask:'마스크',beard:'수염',freckle:'주근깨',blush:'볼터치',band:'반창고'},FACEC={glass:'#25282e',shade:'#25282e',mask:'#ece8dc',beard:'#4a342a',freckle:'#a8623e',blush:'#e58a8a',band:'#e8c9a2'};
const PAT={'':'무지',stripe:'줄무늬',wide:'굵은 줄',pin:'세로줄',check:'체크',two:'위아래 배색',half:'좌우 배색',dye:'홀치기',camo:'카모'};
const ART={'':'기본',star:'별',heart:'하트',bolt:'번개',coin:'동전',cat:'고양이',flame:'불꽃',skull:'해골',hand:'좀비 손'};
const SKIN=['#f8dcc8','#f0cdb4','#e2b595','#c9966f','#a06f4d','#6f4a37'],HC=['#2a2426','#5a3a2e','#8a5a3c','#b9986a','#c9a86e','#8d4048','#6e7478','#4a5f86','#c98ba4','#e6dcc4','#4f8a74','#7a5aa6'];
const EC=['#2a2426','#5b3b26','#3d6b8e','#4f7d56','#7c5a9a','#a8783a','#8e3a44','#8a9196'];
const PAL=['#ece8dc','#a9adab','#5d6468','#25282e','#2c3038','#33446e','#4f86a8','#8fc7c0','#3f7d5e','#7c8a52','#7c7a5c','#cfe36a','#d9c27a','#b8a48a','#8a6a50','#b34a4e','#6e2c3a','#d98ba6','#6d5a94','#3a3430'];
const printable=v=>['tee','long','hoodie','knit'].includes(v);
// 처음부터 고를 수 있는 것 · 나머지는 재봉대에서 만든다 (옷은 모양만 바뀌고 능력은 없다)
const FREE=new Set(['top:tee','top:long','top:shirt','top:knit','top:hoodie','top:jacket','top:varsity','bottom:slim','bottom:wide','bottom:cargo','bottom:jogger','bottom:skirt','shoes:sneaker','shoes:boots','hat:beanie','hat:cap','bag:cross','pat:stripe','pat:wide','pat:two','art:star','art:heart']);
const CRAFT=[['top:puffer',{cloth:5,zip:2}],['top:coat',{cloth:6,btn:3}],['top:vest',{cloth:4,zip:1}],['bottom:shorts',{cloth:3,btn:1}],['shoes:high',{cloth:3,btn:2}],['hat:bucket',{cloth:3}],['bag:backpack',{cloth:4,zip:2}],
 ['pat:pin',{cloth:2}],['pat:check',{cloth:3}],['pat:half',{cloth:2}],['pat:dye',{cloth:3,btn:1}],['pat:camo',{cloth:4}],['art:bolt',{cloth:2,btn:1}],['art:coin',{cloth:2,btn:1}],['art:cat',{cloth:2,btn:1}],['art:flame',{cloth:2,btn:1}],['art:skull',{cloth:3,btn:1}],['art:hand',{cloth:3,btn:1}]];
const MAT={cloth:'원단',zip:'지퍼',btn:'단추'};
const NAME={h:'혀누',w:'혜린'},LOOK={
 h:{g:'m',skin:'#f0cdb4',eye:{v:'round',c:'#2a2426'},face:null,hair:{v:'crop',c:'#c9a86e',o:null},top:{v:'jacket',c:'#2c3038',a:'#5d6468'},bottom:{v:'cargo',c:'#7c7a5c',a:'#5d5a44'},shoes:{v:'boots',c:'#3a3430',a:'#25282e'},hat:null,bag:null},
 w:{g:'f',skin:'#f8dcc8',eye:{v:'round',c:'#2a2426'},face:null,hair:{v:'long',c:'#5a3a2e',o:null},top:{v:'knit',c:'#ece8dc',a:'#a9adab'},bottom:{v:'wide',c:'#b8a48a',a:'#8a6a50'},shoes:{v:'sneaker',c:'#ece8dc',a:'#5d6468'},hat:null,bag:{v:'cross',c:'#8a6a50',a:'#5d4a3a'}}};
// 대장 한정 의상: 토벌전을 이기면 받는다
const LTD=[{n:'안개 사냥꾼 코트',s:'top',p:{v:'coat',c:'#25282e',a:'#8fc7c0'}},{n:'새벽 푸퍼',s:'top',p:{v:'puffer',c:'#ece8dc',a:'#4f86a8',p:'two'}},{n:'고지서 바시티',s:'top',p:{v:'varsity',c:'#6e2c3a',a:'#ece8dc'}},{n:'완납 카모 와이드',s:'bottom',p:{v:'wide',c:'#3f7d5e',a:'#25282e',p:'camo'}}];

/* ---- 게임 저장: 이 기기에만, 사람마다 따로. 장부와 다른 곳 ---- */
const KEY='fog_save_v1';
const fresh=w=>({look:cp(LOOK[w]),lv:1,xp:0,pts:0,str:0,agi:0,vit:0,scrap:0,mat:{cloth:0,zip:0,btn:0},wep:0,unlock:[],ltd:[],prints:{},seg:Array(13).fill(1),nights:0,best:0,raids:0,seen:null,traps:0});
let save=(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}})();
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}};
const P=()=>save[save.who]??=fresh(save.who);
const has=k=>FREE.has(k)||P().unlock.includes(k);

/* ---- 가계부 요약: 부모 화면이 보내 준다. 없으면 예시 ---- */
const SAMPLE={sample:true,month:'2027-01',at:'2027-01-16',live:{budget:1094578,spent:529180,left:565398,perDay:35337,dLeft:16,margin:3},fence:1,debts:[{id:'ex1',name:'은행 신용대출',now:11711824,max:11711824},{id:'ex2',name:'두 번째 대출',now:5750776,max:5750776},{id:'ex3',name:'빌린 돈',now:12700000,max:12700000}],debtTotal:30162600,debtMobs:31,save:130000,income:0,pays:[{name:'카드 A 결제계좌',budget:769112,used:224180},{name:'카드 B 결제계좌',budget:325466,used:234000}],cats:[{name:'식비',amt:249000},{name:'보험료',amt:124180},{name:'꾸밈비',amt:100000}],assets:{bank:11669834,save:130000,other:42778800,card:1279204,loan:17462600,borrow:12700000}};SAMPLE.assets.net=SAMPLE.assets.bank+SAMPLE.assets.save+SAMPLE.assets.other-SAMPLE.assets.card-SAMPLE.assets.loan-SAMPLE.assets.borrow;
let SUM=SAMPLE,inFrame=window.parent!==window,linked=false;
addEventListener('message',e=>{if(e.source!==window.parent||!e.data||e.data.type!=='fog:sum')return;SUM=e.data.sum;linked=true;paint();if(!$('lv').hidden)ledgerView()});
const tell=m=>{if(inFrame)window.parent.postMessage(m,'*')};

/* ---- 마을 ---- */
let hero,mate,busy=false,tagsOn=true;
const SPOT={book:{n:'장부',at:[.75,-1.2],tag:[.7,-.5,1.35],dir:2,open:()=>book()},lamp:{n:'밤 막기',at:[3.95,-1.3],tag:[4.5,-2,2.1],dir:7,open:()=>prep()},save:{n:'재봉대',at:[2,1.35],tag:[2.1,1.9,1.95],dir:2,open:()=>bench()},bed:{n:'성장',at:[-1.4,1],tag:[-2.35,1.3,1.1],dir:4,open:()=>grow()},box:{n:'옷장',at:[1.7,-3.75],tag:[2.35,-3.15,.95],dir:1,open:()=>wardrobe()},cart:{n:'토벌전',at:[6.4,-1.85],tag:[6.6,-2.75,1.75],dir:6,hot:true,open:()=>raidList()}};
function events(){if(SUM.sample)return[{id:'ex2',name:'두 번째 대출 (예시)',from:6950776,to:5750776,max:6950776,paid:1200000,cleared:false}];const ev=[],sn=P().seen;for(const d of SUM.debts||[])if(sn&&d.id in sn&&sn[d.id]>d.now)ev.push({id:d.id,name:d.name,from:sn[d.id],to:d.now,max:Math.max(d.max,sn[d.id]),paid:sn[d.id]-d.now,cleared:d.now<=0});return ev}
function syncSeen(){const p=P();if(SUM.sample)return;p.seen??={};let ch=false;for(const d of SUM.debts||[]){if(!(d.id in p.seen)){p.seen[d.id]=d.now;ch=true}else if(d.now>p.seen[d.id]){p.seen[d.id]=d.now;ch=true}}if(ch)keep()}
function fenceStateVillage(){const p=P(),s={};p.seg.forEach((r,i)=>{const m=Math.min(r,SUM.fence);s[i+1]=m<=0?0:m<.45?3:m>=1?2:1});const boxes=Math.min(6,Math.floor((SUM.save||0)/1e6)+((SUM.save||0)>0?1:0));for(let k=40;k<=45;k++)s[k]=k<40+boxes?1:0;s[50]=s[51]=s[52]=s[53]=s[54]=1;World.set(s);return boxes}
function tags(){const el=$('tags');el.replaceChildren(...Object.entries(SPOT).filter(([k])=>k!=='cart'||events().length).map(([k,s])=>h('button',{type:'button','data-k':k,cls:s.hot?'hot':'',onclick:()=>goTo(k)},h('span',{},k==='cart'?s.n+' '+events().length:s.n))))}
function placeTags(){if(!tagsOn||busy){$('tags').hidden=true;return}$('tags').hidden=false;const st=$('stage').getBoundingClientRect(),cv=$('cv').getBoundingClientRect(),vt=$('vtop'),top=vt&&!$('village').hidden?vt.getBoundingClientRect().bottom-st.top+4:0;let top2=top;if(top){const vn=$('vnote');vn.style.top=(top+4)+'px';if(!vn.hidden)top2=vn.getBoundingClientRect().bottom-st.top+6}const put=[];for(const b of $('tags').children){const s=SPOT[b.dataset.k],[x,y]=World.toView(...s.tag),w=b.offsetWidth,hh=b.offsetHeight;let L=Math.round(cv.left-st.left+x-w/2);let T=Math.round(Math.max(top2,cv.top-st.top+y-hh));for(let k=0;k<12;k++){const q=put.find(q=>L<q.r+4&&L+w>q.l-4&&T<q.b+3&&T+hh>q.t-3);if(!q)break;if(k%2===0)L=q.l-w-6;else{L=Math.round(cv.left-st.left+x-w/2);T=q.b+4}}put.push({l:L,r:L+w,t:T,b:T+hh});b.style.transform=`translate(${L}px,${T}px)`}}
function goTo(k){if(busy)return;const s=SPOT[k];hero.go(s.at[0],s.at[1],()=>s.open(),s.dir)}
function paint(){if(!hero)return;syncSeen();tags();const p=P(),L=SUM.live||{},boxes=fenceStateVillage();
 $('vmonth').textContent=(+SUM.month.slice(5))+'월 생활비'+(SUM.sample?' · 예시':'');
 $('vleft').textContent=won(L.left)+'원';$('vleft').className=L.left<0?'neg':'';$('vday').textContent=L.dLeft?`오늘 쓸 수 있는 돈 ${won(L.perDay)}원 · ${L.dLeft}일 남음`:'이 달이 끝났어요';
 PG.set('vlb',L.budget>0?L.left/L.budget:0,{col:'lime'});
 $('vname').textContent=NAME[save.who];$('vlv').textContent='레벨 '+p.lv;World.face($('vface'),p.look).catch(()=>{});
 $('vmat').innerHTML=`<span>고철 <b>${p.scrap}</b></span><span>원단 <b>${p.mat.cloth}</b></span><span>지퍼 <b>${p.mat.zip}</b></span><span>단추 <b>${p.mat.btn}</b></span>`;
 const avg=p.seg.reduce((a,r)=>a+Math.min(r,SUM.fence),0)/13;
 $('vfence').textContent=Math.round(avg*100)+'%';$('vfmax').textContent='최대 '+Math.round(SUM.fence*100)+'%';PG.set('vfb',avg,{col:'lime',icon:'fence'});
 $('vdebt').textContent=(SUM.debts||[]).filter(d=>d.now>0).length+'마리 · 졸개 '+(SUM.debtMobs||0);$('vdsub').textContent='남은 빚 '+man(SUM.debtTotal);{const dm=(SUM.debts||[]).reduce((t,d)=>t+d.max,0);PG.set('vdb',dm?SUM.debtTotal/dm:0,{col:'pink'})}
 $('vsave').textContent=man(SUM.save)+' · 상자 '+boxes;
 const ev=events();$('vnote').hidden=!ev.length;if(ev.length)$('vnote').textContent=`${ev.map(e=>e.name).join(', ')} 원금이 ${man(ev.reduce((a,e)=>a+e.paid,0))}원 줄었어요. 토벌전이 열렸습니다.`;
 hero.wear(p.look);const o=save.who==='h'?'w':'h';mate.wear(save[o]?.look||LOOK[o])}
function roam(dt){if(!mate||busy)return;mate.wait=(mate.wait||2)-dt;if(mate.wait<=0&&!mate.way.length){const ks=Object.keys(SPOT).filter(k=>k!=='cart'),s=SPOT[ks[Math.random()*ks.length|0]];mate.go(s.at[0]+.6,s.at[1]+.4,null);mate.wait=6+Math.random()*6}}

/* ---- 공통 창 ---- */
function sheet(title,...body){busy=true;const c=h('div',{cls:'card box'},h('div',{cls:'shead'},h('h1',{},title),h('button',{cls:'x',type:'button','aria-label':'닫기',onclick:close},'닫기')),...body);$('sheet').replaceChildren(c);$('sheet').hidden=false;c.querySelector('button')?.focus()}
function close(){$('sheet').hidden=true;$('sheet').replaceChildren();busy=false;paint()}
function toast(s){const t=$('toast');t.textContent=s;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2600)}
const btn=(t,f,o={})=>h('button',{type:'button',cls:o.cls||'go',disabled:o.off,onclick:f},t);
const costTxt=c=>Object.entries(c).map(([k,v])=>MAT[k]+' '+v).join(' · ');
const canPay=c=>Object.entries(c).every(([k,v])=>P().mat[k]>=v);
const pay=c=>{for(const[k,v]of Object.entries(c))P().mat[k]-=v};

/* ---- 장부 ---- */
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const CATI=[[/외식|배달|간식|술/,'skew'],[/식|마트|장보|카페|커피/,'bowl'],[/보험/,'shield'],[/병원|의료|약|건강/,'pot'],[/옷|꾸밈|미용|의류|쇼핑|패션/,'shirt'],[/집|주거|월세|관리비|공과|생활/,'house'],[/통신|구독|폰|인터넷|OTT/,'phone'],[/저축|청약|적금/,'pig'],[/책|교육|공부|학원/,'book']];
const catIcon=n=>(CATI.find(([r])=>r.test(n))||[0,'coin'])[1];
function ledgerView(){const L=SUM.live||{},A=SUM.assets||{},pays=SUM.pays||[],cats=(SUM.cats||[]).slice(0,6),debts=(SUM.debts||[]).filter(d=>d.max>0),m=+SUM.month.slice(5),day=+(SUM.at||'').slice(8)||'';
 const pct=(a,b)=>b>0?Math.round(a/b*100):0,g=(f,o)=>PG.svg(Object.assign({live:PG.cells(f)},o));
 /* 칸은 돈 기준: 모든 카드가 같은 '한 칸 = U원'을 쓴다 (가장 큰 카드 예산이 한 줄 20칸에 들어가는 가장 작은 단위) */
 const U=[10000,20000,30000,50000,100000,200000,300000,500000,1000000].find(u=>Math.max(0,...pays.map(x=>x.budget))<=u*20)||1000000;
 const unitTxt=U>=10000?(U/10000)+'만 원':won(U)+'원';
 const mg=(left,budget,col)=>{const cap=budget>0?Math.max(1,Math.round(budget/U)):0,lit=left<=0?0:left>=budget?cap:Math.min(cap,Math.max(1,Math.round(left/U)));let out='',c=cap,l=lit;do{out+=PG.svg({live:Math.min(20,l),cap:Math.min(20,c),col});c-=20;l-=20}while(c>0);return out};
 const pr=x=>{const l=x.budget-x.used,f=x.budget>0?l/x.budget:0;return`<div class="lvpr"><div class="lvrh"><span>${esc(x.name.replace(/\s*결제\s*계좌$/,''))}</span>${f<=.3?`<em class="${l<0?'ov':'lo'}">${l<0?'초과':'LOW'}</em>`:''}<i></i><b class="${l<0?'neg':''}">${won(l)}</b></div>${mg(l,x.budget,l<0?'pink':'lime')}<div class="lvcf"><span>${won(x.used)} / ${won(x.budget)}</span><span>${l<0?'예산 초과':pct(l,x.budget)+'% 남음'}</span></div></div>`};
 const at=(A.bank||0)+(A.save||0)+(A.other||0),dt=(A.card||0)+(A.loan||0)+(A.borrow||0);
 const two=[['입출금 통장',A.bank,'카드값',A.card],['저축 · 청약',A.save,'대출',A.loan],['보증금 · 기타',A.other,'빌린 돈',A.borrow]].map(([a,av,d,dv])=>`<div class="a"><span>${a}</span><b>${man(av||0)}</b></div><div class="d"><span>${d}</span><b>${man(dv||0)}</b></div>`).join('');
 const dr=debts.map(d=>{const paid=Math.round((1-d.now/d.max)*100);return`<div class="lvdr"><span>${esc(d.name)}</span>${d.now>0?g(d.now/d.max,{col:'pink'}):g(0,{col:'pink'})}<b>${d.now>0?man(d.now):'다 갚음'}${paid>0&&d.now>0?` <i>-${paid}%</i>`:''}</b></div>`}).join('')||'<p class="lvmute">등록된 빚이 없어요.</p>';
 const el=$('lv');busy=true;
 el.innerHTML=`<div class="lvwrap">${SUM.sample?'<div class="lvex">예시 숫자 · 가계부와 연결하면 실제 숫자가 나와요</div>':''}
 <section class="lvchest"><div class="lvttl"><span>${m}월 예산</span></div><div class="lvin">
  <div class="lvtop"><div class="lvslot">${PG.icon('coin',4)}<span>${pct(L.left,L.budget)}%</span></div><div class="lvhero"><small>이번 달 남은 예산${L.dLeft?' · '+L.dLeft+'일 남음':''}</small><b class="${L.left<0?'neg':''}">${won(L.left)}원</b><small>${won(L.spent)} / ${won(L.budget)}${L.dLeft?' · 오늘 쓸 수 있는 돈 '+won(L.perDay)+'원':''}</small>${pays.length?mg(L.left,L.budget,L.left<0?'pink':'lime'):g(L.budget>0?L.left/L.budget:0,{col:L.left<0?'pink':'lime'})}</div></div>
  ${pays.length?'<div class="lvcap">결제계좌별 남은 돈</div>'+pays.map(pr).join(''):''}
  <div class="lvcap">이번 달 쓴 곳</div>${cats.length?`<div class="lvcat">${cats.map(c=>`<div><span class="lvfs">${PG.icon(catIcon(c.name),2)}</span><span>${esc(c.name)}</span><b>${won(c.amt)}</b></div>`).join('')}</div>`:'<p class="lvmute">아직 쓴 기록이 없어요.</p>'}
  <p class="lvnote">${pays.length?'게이지 한 칸 = '+unitTxt+' · 빈 칸은 쓴 돈':'게이지 한 칸 = 예산의 5%'} · 울타리 최대 ${Math.round((SUM.fence??1)*100)}%</p></div></section>
 <section class="lvpaper"><div class="lvph"><span>■ 가계 자산</span><b>${SUM.at?(+SUM.at.slice(5,7))+'월 '+day+'일 기준':m+'월 기준'}</b></div>
  <div><small>순자산</small><b class="lvnet${(A.net||0)<0?' neg':''}">${won(A.net||0)}원</b><small>자산 ${man(at)} − 빚 ${man(dt)}</small></div>
  <div class="lvab"><i class="a" style="flex:${Math.max(at,0)}"></i><i class="d" style="flex:${Math.max(dt,0)}"></i></div>
  <div class="lvtwo">${two}</div>
  <div class="lvsec">■ 빚 대장 · 갚을수록 칸이 줄어요</div><div class="lvdbox">${dr}</div>
  <div class="lvft"><span>가계부 숫자를 읽어 오기만 해요.</span><button type="button" class="lvgo" id="lvgo">장부 열기</button><button type="button" class="lvx" id="lvx">닫기</button></div></section></div>`;
 el.hidden=false;const close=()=>{el.hidden=true;el.innerHTML='';busy=false};$('lvx').onclick=close;el.onclick=e=>{if(e.target===el)close()};$('lvgo').onclick=()=>{close();openBook()};$('lvx').focus({preventScroll:true})}
function book(){ledgerView()}
function openBook(){if(linked){tell({type:'fog:nav',tab:'rec'});return}toast('따로 연 게임이라 장부가 없어요. 가계부 앱의 게임모드에서 누르면 장부 화면으로 넘어갑니다.')}

/* ---- 밤 준비 (낮 정비): 고철로 수리 · 함정 · 무기 강화. 다 할 수는 없게 ---- */
function trapSlots(){return 1+Math.min(3,Math.floor((SUM.save||0)/1e6))}
function prep(raid){const p=P(),F=SUM.fence,box=h('div',{cls:'gap'});let traps=Math.min(p.traps||0,trapSlots());
 const miss=()=>p.seg.reduce((a,r)=>a+Math.max(0,Math.min(1,F)-r)*20,0),fixCost=()=>Math.ceil(miss()/4);
 const dr=()=>{const fc=fixCost(),wc=20*(p.wep+1),avg=p.seg.reduce((a,r)=>a+Math.min(r,F),0)/13;
  box.replaceChildren(
   h('p',{},`이번 달 생활비 상태로 울타리는 최대 ${Math.round(F*100)}%까지 세울 수 있어요.`,SUM.sample?h('span',{cls:'ex'},'예시'):'',h('br'),h('span',{cls:'mute'},fenceWhy())),
   h('div',{cls:'row'},h('div',{},h('b',{},'울타리 수리'),h('small',{},`지금 ${Math.round(avg*100)}% · 부서진 칸 ${p.seg.filter(r=>r<=0).length}칸`)),btn(fc?`모두 고치기 · 고철 ${fc}`:'고칠 곳 없음',()=>{if(p.scrap<fc)return toast('고철이 모자라요');p.scrap-=fc;p.seg=p.seg.map(r=>Math.max(r,Math.min(1,F)));keep();dr();Night.beep(500,.1)},{cls:'sm',off:!fc||p.scrap<fc})),
   h('div',{cls:'row'},h('div',{},h('b',{},'함정'),h('small',{},`밤에 한 번 좀비를 붙잡아요 · 자리 ${trapSlots()}개 (저축이 늘면 더 생겨요) · 하나에 고철 5`)),h('div',{cls:'step'},btn('−',()=>{if(traps>0){traps--;dr()}},{cls:'sm',off:!traps}),h('b',{},traps+'개'),btn('+',()=>{if(traps<trapSlots()&&p.scrap>=(traps+1)*5){traps++;dr()}},{cls:'sm',off:traps>=trapSlots()||p.scrap<(traps+1)*5}))),
   h('div',{cls:'row'},h('div',{},h('b',{},`무기 +${p.wep}`),h('small',{},`한 번 더 때릴 확률 ${Math.round(p.wep*6+p.str*8)}% · 강화해도 부서지지 않아요`)),btn(p.wep>=10?'최고 단계':`+${p.wep+1} 강화 · 고철 ${wc}`,()=>{if(p.scrap<wc)return toast('고철이 모자라요');p.scrap-=wc;p.wep++;keep();dr();Night.beep(660,.12,'triangle')},{cls:'sm',off:p.wep>=10||p.scrap<wc})),
   h('p',{cls:'mute'},`가진 고철 ${p.scrap}개${traps?` · 함정을 놓으면 ${p.scrap-traps*5}개 남아요`:''} · 오늘 밤 좀비 약 ${raid?Math.round(count()*.6):count()}마리`),
   btn(raid?raid.name+' 토벌전 시작':'밤 시작',()=>{if(p.scrap<traps*5)return toast('함정을 놓을 고철이 모자라요');p.scrap-=traps*5;p.traps=traps;keep();night(traps,raid)}))};
 dr();sheet(raid?'토벌전 준비':'밤 준비',box)}
function fenceWhy(){const L=SUM.live||{};if(!(L.budget>0))return'이번 달 카드 예산이 아직 없어서 100%예요.';if(L.left<0)return'카드 예산을 넘겨서 10%예요. 다음 달에 다시 올라가요.';const m=SUM.month,dAll=L.dAll||new Date(+m.slice(0,4),+m.slice(5),0).getDate(),base=L.budget-(L.fixed||0);if(!(base>0))return'할부를 빼면 쓸 돈이 없어서 정할 수 없어요. 100%로 둬요.';const a=Math.round(L.left/base*100),b=Math.round(L.dLeft/dAll*100);return`남은 돈 ${a}% − 남은 날짜 ${b}% = ${a-b}. 0 이상이면 100%, -20까지 70%, 그 밑은 40%예요. (할부처럼 정해진 돈은 빼고 셉니다)`}
const count=()=>Math.max(20,SUM.debtMobs||0);
async function night(traps,raid){$('sheet').hidden=true;$('sheet').replaceChildren();busy=true;tagsOn=false;$('village').hidden=true;mate.x=-30;
 const p=P(),ids=[...Array(13)].map((_,i)=>i+1).sort(()=>Math.random()-.5).slice(0,traps);
 Night.start(hero,{count:raid?Math.round(count()*.6):count(),fence:SUM.fence,seg:p.seg,traps:ids,weapon:p.wep,stats:{str:p.str,agi:p.agi,vit:p.vit},boxes:0,boss:raid?{name:raid.name,from:raid.from,to:raid.to,max:raid.max}:null,end:r=>after(r,raid)})}
function after(r,raid){const p=P();p.scrap+=r.scrap;for(const k in r.mat)p.mat[k]+=r.mat[k];p.seg=r.seg;p.nights++;p.best=Math.max(p.best,r.kills);p.xp+=r.xp;let up=0;while(p.xp>=20*p.lv){p.xp-=20*p.lv;p.lv++;p.pts++;up++}
 let gift=null;if(raid){p.raids++;p.seen[raid.id]=raid.to;const free=LTD.filter(x=>!p.ltd.includes(x.n));if(r.grade!=='B'&&free.length){gift=free[0];p.ltd.push(gift.n)}else if(r.grade==='B'){p.mat.cloth+=2}}
 keep();tagsOn=true;$('village').hidden=false;mate.x=-1.5;mate.y=.1;
 const K=r.kill,res=h('div',{cls:'res'},...[['처치',(r.kills+(K.boss||0))+'마리'],['졸개 · 달리기',K.walk+' · '+K.run],['방패 · 던지기',K.shd+' · '+K.thr],['고철',`+${r.scrap}`],['재료',`원단 ${r.mat.cloth} · 지퍼 ${r.mat.zip} · 단추 ${r.mat.btn}`],['울타리 남음',r.fence+'%'],['함정에 걸림',r.trap+'마리'],['쓰러짐',r.faint+'번'],['경험치',`+${r.xp}`]].map(([a,b])=>h('div',{},h('small',{},a),h('b',{},b))));
 sheet(raid?(r.boss.won?raid.name+' 대장을 물리쳤어요':'아침이 와서 대장이 물러났어요'):'아침이 왔어요',
  raid&&h('p',{},`원금 ${won(raid.from)}원 → ${won(raid.to)}원. 갚은 만큼 대장 체력이 줄었어요${raid.cleared?' · 완납했어요! 마당에 기념물이 남아요':''}. 성적 ${r.grade}`,gift?h('br'):'',gift?h('b',{},`한정 의상: ${gift.n}`):r.grade==='B'?h('span',{},' · 원단 2개를 받았어요'):''),
  h('p',{},`레벨 ${p.lv}${up?` (레벨이 올랐어요 · 능력치 점수 ${up})`:''} · 경험치 ${p.xp}/${20*p.lv}`),res,
  h('div',{cls:'two'},btn('한 판 더',()=>prep()),btn(p.pts?'능력치 올리기':'마을로',()=>{p.pts?grow():close()},{cls:'go2'})));
 if(!raid)Night.beep(520,.2,'triangle')}

/* ---- 토벌전: 원금이 지금까지 본 가장 낮은 값보다 줄었을 때 한 번 ---- */
function raidList(){const ev=events();if(!ev.length)return toast('지금 열린 토벌전이 없어요');sheet('토벌전',h('p',{},'대출이나 빌린 돈 원금이 줄면 그 대장과 싸울 수 있어요. 대장 체력은 갚은 만큼만 줄고, 지더라도 똑같이 줄어요. 성적은 전리품만 정합니다.'),...ev.map(e=>h('div',{cls:'row'},h('div',{},h('b',{},e.name),h('small',{},`${won(e.from)}원 → ${won(e.to)}원 · ${won(e.paid)}원 갚음`)),btn('도전',()=>prep(e),{cls:'sm'}))))}

/* ---- 성장 ---- */
function grow(){const p=P(),box=h('div',{cls:'gap'}),dr=()=>box.replaceChildren(
  h('p',{},`레벨 ${p.lv} · 경험치 ${p.xp}/${20*p.lv} · 남은 점수 ${p.pts}`),
  ...[['str','힘',`한 번 더 때릴 확률 +8% (지금 ${p.str})`],['agi','민첩',`빨라지고 구르기를 더 자주 (지금 ${p.agi})`],['vit','체력',`2점마다 체력 한 칸 (지금 ${p.vit} · 체력 ${Night.maxHp(p)}칸)`]].map(([k,n,d])=>h('div',{cls:'row'},h('div',{},h('b',{},n),h('small',{},d)),btn('+1',()=>{if(!p.pts)return;p.pts--;p[k]++;keep();dr()},{cls:'sm',off:!p.pts}))),
  h('p',{cls:'mute'},`밤 ${p.nights}번 · 최고 처치 ${p.best} · 토벌전 ${p.raids}번 · 대장 한정 의상 ${p.ltd.length}/${LTD.length}`));dr();sheet('성장',box)}

/* ---- 옷장: 큰 모습을 돌려 보며 고른다 ---- */
let draft=null,jobs=[],running=false;
const CROP={hair:[40,0,72,64],eye:[54,6,40,34],face:[54,6,40,34],top:[34,26,82,72],bottom:[38,76,76,116],shoes:[40,150,72,42],hat:[40,0,72,64],bag:[34,26,86,92],pat:[36,34,74,62],art:[46,46,46,42]};
async function run(){if(running)return;running=true;while(jobs.length){const j=jobs.shift();if(!j.c.isConnected&&j.n++>0)continue;try{const k=h('canvas');await World.portrait(k,j.l,j.a);const[x,y,w,q]=j.r,dy=j.l.g==='f'?(j.k==='shoes'||j.k==='bottom'?0:8):0;j.c.width=w;j.c.height=q;j.c.getContext('2d').drawImage(k,x,y+dy,w,q,0,0,w,q)}catch{}}running=false}
function tiles(k,opts,v,mod,ch,lockOf){return h('div',{cls:'tiles'},opts.map(([o,n])=>{const c=h('canvas'),l=cp(draft);mod(l,o);jobs.push({c,l,k,r:CROP[k],a:k==='bag'&&o==='backpack'?2:0,n:0});const lk=lockOf&&lockOf(o);return h('button',{type:'button','aria-pressed':String((v||'')===o),cls:lk?'lock':'',onclick:()=>lk?toast(lk):ch(o)},c,h('span',{},n),lk&&h('small',{},'재봉대'))}),(setTimeout(run,0),null))}
function pal(label,cs,v,ch){const w=h('div',{cls:'pal',role:'group','aria-label':label});const dr=()=>w.replaceChildren(...cs.map((c,i)=>h('button',{type:'button','aria-label':label+' '+(i+1),'aria-pressed':String(c===v),style:`background:${c}`,onclick:()=>{v=c;dr();ch(c)}})));dr();const own=h('input',{type:'color',value:v||'#888888','aria-label':label+' 직접 고르기'});own.addEventListener('input',()=>{ch(own.value)});return[h('div',{cls:'colt'},h('span',{},label),h('label',{},'직접 ',own)),w]}
const chips=(opts,v,ch)=>h('div',{cls:'chips'},opts.map(([k,n])=>h('button',{type:'button','aria-pressed':String(k===v),onclick:()=>ch(k)},n)));
function preview(){const c=h('canvas',{width:150,height:196,'aria-label':'캐릭터 미리보기'}),m=h('canvas',{cls:'mini',width:52,height:80,'aria-hidden':'true'});let turn=0,ang=0,draw=null;
 const show=()=>{const n=++turn,k=h('canvas');World.portrait(k,cp(draft),ang).then(()=>{if(n!==turn)return;const g=c.getContext('2d');g.clearRect(0,0,150,196);g.drawImage(k,0,0)}).catch(()=>{});World.walker(cp(draft)).then(f=>{if(n===turn)draw=f}).catch(()=>{})};
 const spin=d=>{ang=(ang+d+4)%4;show()};const s0=performance.now(),tk=t=>{if(!m.isConnected&&t-s0>3000)return;requestAnimationFrame(tk);draw&&draw(m,(7-((t-s0)/1600|0)%8+8)%8,(t-s0)/1000)};requestAnimationFrame(tk);
 const w=h('div',{cls:'pv'},c,m,h('button',{cls:'spin l',type:'button','aria-label':'왼쪽으로 돌리기',onclick:()=>spin(-1)},'‹'),h('button',{cls:'spin r',type:'button','aria-label':'오른쪽으로 돌리기',onclick:()=>spin(1)},'›'));w.up=show;show();return w}
function wardrobe(){const p=P();draft=cp(p.look);let tab='me';const pv=preview(),box=h('div',{cls:'gap wb'}),tabs=h('div',{cls:'tabs'});
 const lockKind=s=>o=>o&&!has(s+':'+o)?'재봉대에서 만들 수 있어요':null,lockP=o=>o&&!has('pat:'+o)?'재봉대에서 만들 수 있어요':null,lockA=o=>o&&!has('art:'+o)&&!(o in p.prints)?'재봉대에서 만들 수 있어요':null;
 const re=()=>{pv.up();const y=box.scrollTop;dr();box.scrollTop=y};
 const garment=k=>{const g=draft[k];const kinds=Object.keys(KIND[k]),opt=(k==='hat'||k==='bag')?[['','없음'],...kinds.map(v=>[v,KIND[k][v]])]:kinds.map(v=>[v,KIND[k][v]]);
  return[tiles(k,opt,g?.v||'',(l,o)=>{l[k]=o?{...(g||{c:PAL[3],a:PAL[11]}),v:o}:null;if(k==='hat'&&o)l.hat.v=o},o=>{draft[k]=o?{...(g||{c:PAL[4],a:PAL[11]}),v:o}:null;re()},lockKind(k)),
   g&&pal('주 색',PAL,g.c,c=>{g.c=c;pv.up()}),g&&pal('포인트 색',PAL,g.a,c=>{g.a=c;pv.up()}),
   g&&(k==='top'||k==='bottom')&&[h('span',{cls:'lab'},'무늬 (주 색 + 포인트 색)'),tiles('pat',Object.entries(PAT),g.p||'',(l,o)=>{l[k]={...g,p:o||null}},o=>{g.p=o||null;re()},lockP)],
   g&&k==='top'&&printable(g.v)&&[h('span',{cls:'lab'},'앞뒤 그림'),tiles('art',[...Object.entries(ART),...Object.keys(p.prints).map(n=>[n,'내 그림 · '+n.slice(2)])],g.g||'',(l,o)=>{l.top={...g,g:o||null};l.bag=null},o=>{g.g=o||null;re()},lockA)]]};
 const T=[['me','기본'],['hair','머리'],['face','얼굴'],['top','상의'],['bottom','하의'],['shoes','신발'],['hat','모자'],['bag','가방'],['ltd','한정 의상']];
 const dr=()=>{jobs=[];tabs.replaceChildren(...T.map(([k,n])=>h('button',{type:'button','aria-pressed':String(k===tab),onclick:()=>{tab=k;dr();box.scrollTop=0}},n)));let k;
  if(tab==='me')k=[h('span',{cls:'lab'},'몸'),chips([['m','남자'],['f','여자']],draft.g,v=>{draft.g=v;re()}),pal('피부',SKIN,draft.skin,c=>{draft.skin=c;pv.up()}),btn('처음 모습으로',()=>{draft=cp(LOOK[save.who]);re()},{cls:'go2'})];
  else if(tab==='hair')k=[tiles('hair',Object.entries(HAIR),draft.hair.v,(l,o)=>{l.hair.v=o;l.hat=null},o=>{draft.hair.v=o;re()}),pal('머리 색',HC,draft.hair.c,c=>{draft.hair.c=c;pv.up()}),h('button',{type:'button',cls:'chip1','aria-pressed':String(!!draft.hair.o),onclick:()=>{draft.hair.o=draft.hair.o?null:HC[8];re()}},'끝부분 투톤'),draft.hair.o&&pal('끝 색',HC,draft.hair.o,c=>{draft.hair.o=c;pv.up()})];
  else if(tab==='face')k=[h('span',{cls:'lab'},'눈'),tiles('eye',Object.entries(EYE),draft.eye.v,(l,o)=>{l.eye.v=o;l.face=null},o=>{draft.eye.v=o;re()}),pal('눈 색',EC,draft.eye.c,c=>{draft.eye.c=c;pv.up()}),h('span',{cls:'lab'},'얼굴 꾸밈'),tiles('face',Object.entries(FACE).filter(([o])=>o!=='beard'||draft.g==='m'),draft.face?.v||'',(l,o)=>{l.face=o?{v:o,c:FACEC[o]}:null},o=>{draft.face=o?{v:o,c:FACEC[o]}:null;re()}),draft.face&&pal('꾸밈 색',PAL,draft.face.c,c=>{draft.face.c=c;pv.up()})];
  else if(tab==='ltd')k=[h('p',{cls:'mute'},'토벌전에서 대장을 이기면 받는 옷이에요.'),...LTD.map(x=>{const own=p.ltd.includes(x.n);return h('div',{cls:'row'},h('div',{},h('b',{},x.n),h('small',{},own?SLOT[x.s]+' · '+KIND[x.s][x.p.v]:'아직 못 받았어요')),btn('입기',()=>{draft[x.s]=cp(x.p);re()},{cls:'sm',off:!own}))})];
  else k=garment(tab);
  box.replaceChildren(...[k].flat(9).filter(Boolean))};dr();
 sheet(NAME[save.who]+' 옷장',h('div',{cls:'dress'},pv,h('div',{cls:'gap'},tabs,box)),h('div',{cls:'two'},btn('이대로 입기',()=>{p.look=cp(draft);keep();close();World.spray(hero.x,hero.y,1.4,18,PAL);toast('새로 입었어요')}),btn('취소',close,{cls:'go2'})))}

/* ---- 재봉대: 모은 재료로 옷·무늬·그림을 만든다. 무기 강화도 여기서 ---- */
function bench(){const p=P(),box=h('div',{cls:'gap'});let tab='make';
 const nameOf=k=>{const[t,v]=k.split(':');return t==='pat'?'무늬 · '+PAT[v]:t==='art'?'그림 · '+ART[v]:SLOT[t]+' · '+KIND[t][v]};
 const dr=()=>box.replaceChildren(h('p',{cls:'mute'},`가진 재료 · 원단 ${p.mat.cloth} · 지퍼 ${p.mat.zip} · 단추 ${p.mat.btn} · 고철 ${p.scrap}`),chips([['make','옷·무늬 만들기'],['draw','그림 직접 그리기'],['wep','무기 강화']],tab,v=>{tab=v;dr()}),
  ...(tab==='make'?CRAFT.map(([k,c])=>{const own=has(k);return h('div',{cls:'row'},h('div',{},h('b',{},nameOf(k)),h('small',{},own?'만들었어요 · 옷장에서 고를 수 있어요':costTxt(c))),btn(own?'완료':'만들기',()=>{if(!canPay(c))return toast('재료가 모자라요. 밤 막기에서 모을 수 있어요');pay(c);p.unlock.push(k);keep();Night.beep(700,.15,'triangle');toast(nameOf(k)+' 완성');dr()},{cls:'sm',off:own||!canPay(c)}))})
  :tab==='wep'?[h('div',{cls:'row'},h('div',{},h('b',{},`무기 +${p.wep}`),h('small',{},`다음 +${p.wep+1}: 고철 ${20*(p.wep+1)} · 실패하지 않아요`)),btn(p.wep>=10?'최고 단계':'강화',()=>{const c=20*(p.wep+1);if(p.scrap<c)return toast('고철이 모자라요');p.scrap-=c;p.wep++;keep();dr();Night.beep(660,.12,'triangle')},{cls:'sm',off:p.wep>=10||p.scrap<20*(p.wep+1)}))]
  :drawPad()));
 const drawPad=()=>{const N=8;let g=Array.from({length:N},()=>Array(N).fill(0));const grid=h('div',{cls:'pix'}),cells=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++){const b=h('button',{type:'button','aria-label':`${y+1}줄 ${x+1}칸`,'aria-pressed':'false'});b.onclick=()=>{g[y][x]^=1;b.setAttribute('aria-pressed',String(!!g[y][x]))};cells.push(b);grid.append(b)}
  const nm=h('input',{maxlength:'6',placeholder:'이름 (예: 돌핀)','aria-label':'그림 이름'}),c={cloth:2};
  return[h('p',{cls:'mute'},'칸을 눌러 티셔츠·긴팔 티·후드·니트 앞뒤에 넣을 그림을 그려요. 다른 회사 로고는 넣지 말아 주세요. 마을에서는 작게 보이고, 옷장 큰 그림에서 잘 보여요.'),grid,nm,
   ...Object.keys(p.prints).map(n=>h('div',{cls:'row'},h('div',{},h('b',{},n.slice(2)),h('small',{},'옷장 › 상의 › 앞뒤 그림에서 골라요')),btn('지우기',()=>{delete p.prints[n];delete World.PRINT[n];keep();dr()},{cls:'sm'}))),
   btn(`저장 · ${costTxt(c)}`,()=>{const rows=g.map(r=>r.map(v=>v?'#':'.').join(''));if(!rows.join('').includes('#'))return toast('칸을 하나 이상 칠해 주세요');if(!canPay(c))return toast('원단이 모자라요');const n='u_'+(nm.value.trim()||'그림'+(Object.keys(p.prints).length+1));pay(c);p.prints[n]=rows;World.PRINT[n]=rows;keep();toast('그림을 저장했어요');dr()})]};
 dr();sheet('재봉대',box)}

/* ---- 시작 ---- */
function who(first){sheet('이 기기는 누가 하나요',h('p',{cls:'mute'},'기기마다 한 사람씩 정해요. 캐릭터와 성장 기록은 이 기기에만 저장되고, 가계부 기록은 바뀌지 않아요.'),h('div',{cls:'two'},['h','w'].map(k=>btn(NAME[k]+(save[k]?' · 레벨 '+save[k].lv:''),()=>{save.who=k;P();keep();close();if(first)toast('마을 이곳저곳을 눌러 보세요. 밤 막기는 등불에서 시작해요.')},{cls:'go'}))))}
async function boot(){World.on(e=>{if(busy||Night.on)return;if(e.id&&e.id>=1&&e.id<=13){goTo('lamp');return}hero.go(e.p[0],e.p[1])},dt=>{Night.step(dt);roam(dt);placeTags()});
 await World.load(p=>PG.set('lbar',p,{col:'lime'}));
 for(const n in (save.h?.prints||{}))World.PRINT[n]=save.h.prints[n];for(const n in (save.w?.prints||{}))World.PRINT[n]=save.w.prints[n];
 hero=new World.Actor(.6,-1.6);mate=new World.Actor(-1.5,.1);mate.speed=2.2;World.actors.push(hero,mate);
 $('load').hidden=true;$('village').hidden=false;$('vwho').onclick=()=>who();if(!save.who){save.who='h';who(true)}paint();tell({type:'fog:ready'})}
return{boot,paint,get save(){return save},set sum(v){SUM=v;paint()},_prep:prep,_ward:wardrobe,_bench:bench}
})();
