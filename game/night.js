// 밤 막기. 가계부 숫자(울타리 최대치, 빚 졸개 수, 대장 원금)는 시작할 때 받기만 하고, 결과는 게임 저장에만 남긴다.
const Night=(()=>{
const $=i=>document.getElementById(i);
const KIND={walk:{z:'z1',hp:3,sp:1.2,n:'졸개'},run:{z:'z2',hp:2,sp:2.6,n:'달리기'},shd:{z:'z3',hp:5,sp:.9,n:'방패'},thr:{z:'z2t',hp:2,sp:1.0,n:'던지기'},boss:{z:'boss',hp:28,sp:1.0,n:'대장'}};
const DUR=180,WAVES=[[0,.25],[55,.35],[115,.40]],MAXON=10,SEGHP=20;
const GATES=[{x:.3,y:-4.37,ox:.3,oy:-5.3},{x:5.37,y:-.5,ox:6.3,oy:-.5}];
const HOME=[.7,-1.6],DUST=['#9aa39a','#6f7a70','#c8ccbf','#4f5a52'];
let bot=/bot=1/.test(location.search),me,cfg,on=false,t=0,queue=[],segHp=[],segMax=SEGHP,stats,stick=null,keys=new Set(),combo=0,comboT=0,rollCd=0,target=null,waveShown=-1,dawn=false,endT=0,auto=0,bitN=0,shots=[],traps=[],boss=null;
let ac,mute=false;const beep=(f,d=.08,ty='square',v=.05,to)=>{if(mute)return;try{ac??=new(window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f,ac.currentTime);if(to)o.frequency.exponentialRampToValueAtTime(to,ac.currentTime+d);g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0005,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch{}};
const alive=()=>World.mobs.filter(m=>!m.dead);
const sk=()=>cfg.stats||{str:0,agi:0,vit:0};
const maxHp=()=>5+Math.floor(sk().vit/2);
const won=n=>Math.round(n).toLocaleString('ko-KR');
function fenceState(){const s={};segHp.forEach((h,i)=>{const r=h/SEGHP;s[i+1]=h<=0?0:r<.45?3:r>=1&&cfg.fence>=1?2:1});for(let k=40;k<=45;k++)s[k]=k<40+Math.min(6,cfg.boxes||0)?1:0;s[50]=s[51]=s[52]=s[53]=s[54]=1;World.set(s)}
function start(hero,c){me=hero;cfg=c;on=true;t=0;dawn=false;endT=0;target=null;combo=0;comboT=0;rollCd=0;waveShown=-1;bitN=0;shots=[];
 World.mobs.length=0;World.bits.length=0;World.broken.clear();
 // 울타리: 장부가 정한 최대치 × 지난밤 뒤 남은 비율
 segMax=SEGHP*cfg.fence;segHp=World.segs.map((s,i)=>Math.min(segMax,SEGHP*(c.seg?c.seg[i]:1)));segHp.forEach((h,i)=>{if(h<=0)World.broken.add(i+1)});fenceState();
 traps=(c.traps||[]).map(id=>{const s=World.segs[id-1];return{x:s.ox+(Math.random()-.5)*.3,y:s.oy+(Math.random()-.5)*.3,on:true}});
 stats={kill:{walk:0,run:0,shd:0,thr:0,boss:0},scrap:0,mat:{cloth:0,zip:0,btn:0},faint:0,hit:0,dmg:0,block:0,trap:0};
 me.hp=maxHp();me.down=0;me.hurt=0;me.ctl=true;me.stop();me.speed=3.5*(1+.04*sk().agi);const f=World.free(HOME[0],HOME[1]);me.x=-14+f[0]*.25;me.y=-14.5+f[1]*.25;me.dir=1;
 const mix=c.mix||{walk:.55,run:.25,shd:.1,thr:.1},pickK=()=>{let r=Math.random();for(const k in mix){r-=mix[k];if(r<0)return k}return'walk'};
 queue=[];const total=c.count;let left=total;WAVES.forEach(([at,share],w)=>{const n=w===WAVES.length-1?left:Math.round(total*share);left-=n;for(let i=0;i<n;i++)queue.push({at:at+2+i*(22/Math.max(1,n))*(.7+.6*Math.random()),k:pickK(),w})});
 boss=null;if(c.boss){queue.push({at:20,k:'boss',w:0});boss={...c.boss,hp:KIND.boss.hp,max:KIND.boss.hp,m:null}}
 queue.sort((a,b)=>a.at-b.at);
 World.raw(input);World.dim(.12);World.after(overlay);hud();$('nhud').hidden=false;$('npad').hidden=false;$('nboss').hidden=!boss;beep(160,.8,'sawtooth',.05,55)}
function spawn(q){const S=World.SPAWN,p=S[Math.random()*S.length|0],f=World.free(p[0]+Math.random()-.5,p[1]+Math.random()-.5),K=KIND[q.k];
 const m={k:K.z,kind:q.k,x:-14+f[0]*.25,y:-14.5+f[1]*.25,dir:0,t:0,sp:K.sp*(.9+.2*Math.random()),hp:K.hp,max:K.hp,way:[],re:0,bite:0,chew:0,flash:0,dead:0,stun:0,goal:null,mode:q.k==='boss'||q.k==='thr'?'chase':'fence',cool:1.5+Math.random()};
 World.mobs.push(m);if(q.k==='boss'){boss.m=m;World.say(m.x,m.y,3.2,boss.name+' 대장','#f0c0c8',true);banner(boss.name+' 대장이 나왔어요');beep(90,1,'sawtooth',.07,40)}}
function pickGoal(m){if(inside(m.x,m.y)){m.mode='chase';return}
 if(m.kind==='run'){const holes=[...GATES,...World.segs.filter((s,i)=>segHp[i]<=0)];let b=null,bd=1e9;for(const h of holes){const d=Math.hypot(h.ox-m.x,h.oy-m.y);if(d<bd){bd=d;b=h}}m.mode='gap';m.goal=b;return}
 let b=null,bd=1e9;World.segs.forEach((s,i)=>{const d=Math.hypot(s.ox-m.x,s.oy-m.y)+(segHp[i]<=0?-2:0);if(d<bd){bd=d;b=s}});m.goal=b;m.mode=segHp[b.id-1]<=0?'gap':'fence'}
const inside=(x,y)=>x>-4.3&&x<5.3&&y>-4.3&&y<3.7;
function steer(m,gx,gy,v){const l=Math.hypot(gx,gy)||1;let ux=gx/l*v,uy=gy/l*v;for(const o of World.mobs)if(o!==m&&!o.dead){const ex=m.x-o.x,ey=m.y-o.y,e=Math.hypot(ex,ey),r=o.kind==='boss'||m.kind==='boss'?.9:.6;if(e<r&&e>.01){ux+=ex/e*v*.7;uy+=ey/e*v*.7}}
 if(!World.solid(m.x+ux,m.y)||World.solid(m.x,m.y))m.x+=ux;if(!World.solid(m.x,m.y+uy)||World.solid(m.x,m.y))m.y+=uy;m.dir=(Math.round(Math.atan2(gy,gx)/(Math.PI/4))+8)%8}
function walkTo(m,x,y,dt,ev){m.re-=dt;if(m.re<=0||!m.way.length){m.re=ev+Math.random()*.4;m.way=Math.hypot(x-m.x,y-m.y)<1.4?[]:World.path(m.x,m.y,x,y)}let gx=x-m.x,gy=y-m.y;if(m.way.length){const[a,b]=m.way[0];gx=a-m.x;gy=b-m.y;if(Math.hypot(gx,gy)<.3)m.way.shift()}steer(m,gx,gy,m.sp*dt)}
function chew(i){if(segHp[i]<=0)return;segHp[i]-=1;World.spray(World.segs[i].x,World.segs[i].y,.6,4,['#8a6a50','#5d4a3a','#c8b48e'],1.4);if(segHp[i]<=0){World.broken.add(i+1);World.say(World.segs[i].x,World.segs[i].y,1.6,'울타리가 부서졌어요','#e8c3a0');beep(70,.4,'sawtooth',.07,40);for(const o of alive())if(o.mode!=='chase')o.re=0}fenceState()}
function mobStep(m,dt){m.t+=dt;m.flash=Math.max(0,m.flash-dt);if(m.dead){m.dead+=dt;return}if(m.stun>0){m.stun-=dt;return}
 const dx=me.x-m.x,dy=me.y-m.y,d=Math.hypot(dx,dy);
 for(const tp of traps)if(tp.on&&m.kind!=='boss'&&Math.hypot(tp.x-m.x,tp.y-m.y)<.55){tp.on=false;stats.trap++;World.spray(tp.x,tp.y,.3,12,['#c8ccbf','#8a8070'],2.4);World.shake(5);beep(150,.2,'square',.07,60);hurt(m,3,0,true,true);if(m.dead)return;m.stun=1.4}
 if(m.bite>0){m.bite-=dt;if(m.bite<=0){if(m.biting==='me'){if(d<(m.kind==='boss'?1.35:1.05)&&me.down<=0&&me.roll<=0&&me.hurt<=0)hitMe(m,dx,dy,d,m.kind==='boss'?2:1)}else if(m.biting!=null)chew(m.biting);m.biting=null}return}
 if(m.kind==='thr'){if(me.down>0)return;m.cool-=dt;if(d>4.6||d<1.6&&false){walkTo(m,me.x,me.y,dt,.8);return}m.dir=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;if(d<1.5){walkTo(m,m.x-dx,m.y-dy,dt,.6)}if(m.cool<=0){m.cool=2.6+Math.random()*.8;m.bite=.4;const l=d||1;shots.push({x:m.x,y:m.y,vx:dx/l*4.6,vy:dy/l*4.6,t:0});beep(420,.06,'square',.03,300)}return}
 if(me.down<=0&&(m.kind==='boss'||d<(m.kind==='run'?6:2.4)||inside(m.x,m.y))&&(m.mode==='chase'||d<2.4||m.kind==='run'&&inside(m.x,m.y)))m.mode='chase';
 if(m.mode==='chase'){if(me.down>0){if(m.kind!=='boss'){m.mode='fence';m.goal=null}return}if(d<(m.kind==='boss'?1.15:.85)){m.dir=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;m.bite=m.kind==='boss'?.7:.45;m.biting='me';return}walkTo(m,me.x,me.y,dt,.7);return}
 if(!m.goal||m.mode==='fence'&&segHp[m.goal.id-1]<=0)pickGoal(m);if(!m.goal){m.mode='chase';return}
 if(m.mode==='gap'){const g=m.goal,tx=g.ix??g.x,ty=g.iy??g.y;if(Math.hypot(m.x-g.ox,m.y-g.oy)<.7||Math.hypot(m.x-tx,m.y-ty)<.9||inside(m.x,m.y)){m.mode='chase';return}walkTo(m,g.ox,g.oy,dt,.9);return}
 const g=m.goal,gd=Math.hypot(g.ox-m.x,g.oy-m.y);if(gd<.6){m.dir=(Math.round(Math.atan2(g.y-m.y,g.x-m.x)/(Math.PI/4))+8)%8;m.chew-=dt;if(m.chew<=0){m.chew=1.1;m.bite=.45;m.biting=g.id-1}return}walkTo(m,g.ox,g.oy,dt,1.2)}
function hitMe(m,dx,dy,d,n=1){me.hp-=n;stats.hit+=n;me.hurt=1.1;World.shake(6);World.say(me.x,me.y,1.9,'-'+n,'#f0a0a8');beep(80,.18,'sawtooth',.08);const k=.5/(d||1);if(m&&!World.solid(me.x+dx*k,me.y+dy*k)){me.x+=dx*k;me.y+=dy*k}
 if(me.hp<=0){me.down=3;stats.faint++;me.hurt=0;World.say(me.x,me.y,2,'쓰러졌어요 · 곧 일어나요','#e8e2d2');beep(60,.9,'sawtooth',.07,30)}hud()}
// 베기: 3연타, 마지막이 강하다. 무기 강화와 힘은 한 번 더 때릴 확률을 올린다
function swing(){if(!on||dawn||me.down>0||me.sw>.08||me.roll>0)return;combo=comboT>0?combo%3+1:1;comboT=.62;const big=combo===3;me.swMax=me.sw=big?.46:.34;me.stop();
 const near=alive().map(m=>[Math.hypot(m.x-me.x,m.y-me.y),m]).sort((a,b)=>a[0]-b[0]);const aim=target&&!target.dead?target:near[0]&&near[0][0]<2.4?near[0][1]:null;if(aim)me.turn(aim.x-me.x,aim.y-me.y);
 beep(big?240:330,.1,'triangle',.05,big?90:150);setTimeout(()=>{if(!on)return;me.arc=.2;me.arcR=big?1.6:1.3;const a=me.dir*Math.PI/4;let n=0;
  for(const s of shots)if(!s.dead&&Math.hypot(s.x-me.x,s.y-me.y)<1.4){s.dead=true;World.spray(s.x,s.y,.9,6,['#ece8dc','#c8ccbf'],1.6);World.say(s.x,s.y,1.3,'쳐냈어요','#cfe36a')}
  for(const m of alive()){const D=Math.hypot(m.x-me.x,m.y-me.y),R=(big?1.75:1.5)+(m.kind==='boss'?.35:0);if(D>R)continue;const da=Math.abs(((Math.atan2(m.y-me.y,m.x-me.x)-a+Math.PI*3)%(Math.PI*2))-Math.PI);if(da>(big?1.5:1.15)&&D>.6)continue;if(n>=(big?4:2))break;n++;
   const extra=Math.random()<(cfg.weapon||0)*.06+sk().str*.08?1:0;hurt(m,(big?2:1)+extra,D,big)}},big?170:120)}
function hurt(m,dm,D,big,trap){
 if(m.kind==='shd'&&!trap){const fa=m.dir*Math.PI/4,px=me.x-m.x,py=me.y-m.y,l=Math.hypot(px,py)||1,front=(Math.cos(fa)*px+Math.sin(fa)*py)/l;if(front>.25&&!big){stats.block++;World.spray(m.x+px/l*.4,m.y+py/l*.4,1,6,['#e8e2d2','#a9adab'],1.2);World.say(m.x,m.y,1.8,'막혔어요 · 뒤를 노려요','#e8e2d2');beep(900,.05,'square',.03,600);m.flash=.05;return}if(front>.25&&big){m.stun=1.1;World.say(m.x,m.y,1.8,'방패가 흔들려요','#cfe36a')}}
 m.hp-=dm;stats.dmg+=dm;m.flash=.09;World.spray(m.x,m.y,1,8,DUST);World.shake(big?7:4);beep(120+Math.random()*50,.09,'square',.07,50);
 if(m.kind!=='boss'&&D){const k=big?.75:.4,dx=(m.x-me.x)/(D||1),dy=(m.y-me.y)/(D||1);for(let i=0;i<3;i++)if(!World.solid(m.x+dx*k/3,m.y+dy*k/3)){m.x+=dx*k/3;m.y+=dy*k/3}m.stun=Math.max(m.stun,big?.55:.28)}else m.stun=Math.max(m.stun,.08);
 m.bite=0;m.biting=null;
 if(m.hp<=0){m.dead=.01;stats.kill[m.kind]++;World.spray(m.x,m.y,.9,m.kind==='boss'?30:12,DUST,3);if(target===m)target=null;drop(m);if(m.kind==='boss'){banner(boss.name+' 대장을 물리쳤어요');World.shake(12);for(const o of alive())if(o!==m){o.dead=.01;stats.kill[o.kind]++}}hud()}}
function drop(m){const big=m.kind==='boss',s=big?12:m.kind==='run'||m.kind==='thr'?2:m.kind==='shd'?3:1;if(big||Math.random()<.5){stats.scrap+=s;World.say(m.x,m.y,1.6,'고철 +'+s,'#cfe36a');beep(700,.07,'square',.035,1100)}
 const r=Math.random();const mt=big?['cloth','cloth','zip','btn']:r<.22?['cloth']:r<.3?['btn']:r<.35?['zip']:[];for(const k of mt){stats.mat[k]++;World.say(m.x+.3,m.y,2.1,{cloth:'원단',zip:'지퍼',btn:'단추'}[k]+' +1','#d8d0f0')}}
function roll(){if(!on||dawn||me.down>0||rollCd>0||me.sw>.1)return;let[vx,vy]=dirVec();if(!vx&&!vy){const a=me.dir*Math.PI/4;vx=Math.cos(a);vy=Math.sin(a)}const l=Math.hypot(vx,vy);me.rx=vx/l;me.ry=vy/l;me.turn(vx,vy);me.roll=.35;rollCd=Math.max(.45,.75-.03*sk().agi);me.stop();target=null;beep(200,.12,'sine',.04,90)}
const scr2w=(sx,sy)=>[(sx+sy*2)*.7071,(sx-sy*2)*.7071];
function dirVec(){let sx=0,sy=0;if(keys.has('a')||keys.has('arrowleft'))sx--;if(keys.has('d')||keys.has('arrowright'))sx++;if(keys.has('w')||keys.has('arrowup'))sy--;if(keys.has('s')||keys.has('arrowdown'))sy++;
 if(stick&&stick.l>6){sx=stick.dx/stick.l*Math.min(1,stick.l/40);sy=stick.dy/stick.l*Math.min(1,stick.l/40)}if(!sx&&!sy)return[0,0];const[wx,wy]=scr2w(sx,sy*.5),l=Math.hypot(wx,wy),m=Math.min(1,Math.hypot(sx,sy));return[wx/l*m,wy/l*m]}
function move(dx,dy){const k=4;for(let i=0;i<k;i++){if(!World.solid(me.x+dx/k,me.y))me.x+=dx/k;if(!World.solid(me.x,me.y+dy/k))me.y+=dy/k}}
function step(dt){if(!on)return;t+=dt;comboT=Math.max(0,comboT-dt);rollCd=Math.max(0,rollCd-dt);auto=Math.max(0,auto-dt);me.moving=false;
 if(me.down>0){me.down-=dt;if(me.down<=0){const f=World.free(HOME[0],HOME[1]);me.x=-14+f[0]*.25;me.y=-14.5+f[1]*.25;me.hp=Math.ceil(maxHp()*.6);me.hurt=2;hud();World.say(me.x,me.y,2,'다시 일어났어요','#cfe36a')}}
 else if(me.roll>0){me.roll-=dt;move(me.rx*8.5*dt,me.ry*8.5*dt);me.moving=true}
 else if(!dawn){if(bot&&(!target||target.dead)){const A=alive().filter(m=>m.t>.5);let b=null,bd=1e9;for(const m of A){const d=Math.hypot(m.x-me.x,m.y-me.y)+(m.mode==='fence'&&m.bite>0?-3:0)+(m.kind==='boss'?-2:0);if(d<bd){bd=d;b=m}}target=b}
  const[vx,vy]=dirVec();if(vx||vy){target=null;me.way=[];if(me.sw<=.05){me.turn(vx,vy);move(vx*me.speed*dt,vy*me.speed*dt);me.moving=true}}
  else if(target&&!target.dead){const d=Math.hypot(target.x-me.x,target.y-me.y);if(d>(target.kind==='boss'?1.4:1.15)){if(me.sw<=.05){if(!me.way.length||auto<=0){me.way=World.path(me.x,me.y,target.x,target.y);auto=.5}stepWay(dt)}}else if(me.sw<=0)swing()}
  else if(me.way.length&&me.sw<=.05)stepWay(dt)}
 for(const s of shots){if(s.dead)continue;s.t+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.t>2.2||World.solid(s.x,s.y)&&s.t>.3){s.dead=true;continue}if(Math.hypot(s.x-me.x,s.y-me.y)<.45&&me.down<=0){s.dead=true;if(me.roll>0||me.hurt>0){World.say(me.x,me.y,1.6,'피했어요','#cfe36a')}else hitMe(null,0,0,1)}}
 shots=shots.filter(s=>!s.dead);
 for(const q of queue)if(!q.done&&t>=q.at&&(alive().length<MAXON||q.k==='boss')){q.done=true;spawn(q);if(q.w>waveShown&&q.k!=='boss'){waveShown=q.w;banner(['첫째 무리가 와요','둘째 무리','마지막 무리'][q.w])}}
 for(let i=World.mobs.length;i--;){const m=World.mobs[i];mobStep(m,dt);if(m.dead>1.6)World.mobs.splice(i,1)}
 const allOut=queue.every(q=>q.done)&&!alive().length&&t>8;
 if(!dawn&&(t>=DUR||allOut)){dawn=true;endT=0;for(const m of alive()){m.dead=.01;World.spray(m.x,m.y,.8,6,DUST)}banner('아침이 왔어요');me.cheer=2.4;World.dim(0);beep(520,.25,'triangle',.05,880);setTimeout(()=>beep(660,.3,'triangle',.05,990),220)}
 if(dawn){endT+=dt;if(endT>2.6&&on)finish()}
 if((bitN++&7)===0)hud()}
function stepWay(dt){let m=dt*me.speed;while(m>0&&me.way.length){const[p,q]=me.way[0],dx=p-me.x,dy=q-me.y,l=Math.hypot(dx,dy);if(l>1e-3)me.turn(dx,dy);if(l<=m){me.x=p;me.y=q;me.way.shift();m-=l}else{me.x+=dx/l*m;me.y+=dy/l*m;m=0}}me.moving=true}
// 화면 위에 그리기: 던진 고지서, 함정
function overlay(c){if(!on)return;const S=World.S;
 for(const tp of traps){if(!tp.on)continue;const[x,y]=World.toView(tp.x,tp.y,0).map(v=>v/S);c.fillStyle='#14151a';c.fillRect(Math.round(x-7),Math.round(y-3),14,6);c.fillStyle='#c8ccbf';for(let i=-5;i<=5;i+=3)c.fillRect(Math.round(x+i),Math.round(y-6),1,4)}
 for(const m of World.mobs){if(m.kind!=='shd'||m.dead)continue;const fa=m.dir*Math.PI/4,[x,y]=World.toView(m.x+Math.cos(fa)*.32,m.y+Math.sin(fa)*.32,.75).map(v=>v/S);c.fillStyle='#0c0f12';c.fillRect(Math.round(x-6),Math.round(y-10),12,18);c.fillStyle=m.flash>0?'#ece8dc':'#7a6650';c.fillRect(Math.round(x-5),Math.round(y-9),10,16);c.fillStyle='#5d4a3a';c.fillRect(Math.round(x-5),Math.round(y-4),10,2);c.fillRect(Math.round(x-5),Math.round(y+2),10,2)}
 for(const s of shots){const[x,y]=World.toView(s.x,s.y,.9).map(v=>v/S),r=(s.t*14|0)%2;c.fillStyle='#0c0f12';c.fillRect(Math.round(x-4),Math.round(y-3),9,7);c.fillStyle='#ece8dc';c.fillRect(Math.round(x-3),Math.round(y-2),r?7:5,r?5:6);c.fillStyle='#b34a4e';c.fillRect(Math.round(x-2),Math.round(y-1),3,1)}}
function finish(){on=false;World.raw(null);World.after(null);$('nhud').hidden=$('npad').hidden=$('nboss').hidden=true;stick=null;keys.clear();me.ctl=false;shots=[];
 const K=stats.kill,kills=K.walk+K.run+K.shd+K.thr,left=segHp.reduce((a,h)=>a+Math.max(0,h),0)/(SEGHP*segHp.length),xp=kills*3+(stats.faint?0:10)+(boss?20:0),broken=segHp.filter(h=>h<=0).length;
 const grade=boss?(K.boss?(stats.hit<=3?'S':'A'):'B'):null;
 cfg.end({kills,kill:K,scrap:stats.scrap,mat:stats.mat,xp,fence:Math.round(left*100),seg:segHp.map(h=>Math.max(0,h)/SEGHP),broken,faint:stats.faint,hit:stats.hit,block:stats.block,trap:stats.trap,boss:boss&&{...boss,m:null,won:!!K.boss},grade})}
function banner(s){const b=$('nban');b.textContent=s;b.hidden=false;b.style.animation='none';void b.offsetWidth;b.style.animation='';clearTimeout(banner.t);banner.t=setTimeout(()=>b.hidden=true,2200)}
function hud(){if(!stats)return;const rem=Math.max(0,DUR-t),mm=rem/60|0,ss=rem%60|0;$('ntime').textContent=dawn?'아침':mm+':'+String(ss).padStart(2,'0');PG.set('nbar',1-Math.min(1,t/DUR),{col:'blue',icon:'moon'});
 $('nhp').innerHTML=Array.from({length:maxHp()},(_,i)=>`<i class="${i<me.hp?'on':''}"></i>`).join('');const f=segHp.reduce((a,h)=>a+Math.max(0,h),0)/(SEGHP*segHp.length);$('nfence').textContent=Math.round(f*100)+'%';PG.set('nfb',f,{col:'lime',icon:'fence'});
 const K=stats.kill;$('nkill').textContent=K.walk+K.run+K.shd+K.thr;$('nscrap').textContent=stats.scrap;$('nleft').textContent=queue.filter(q=>!q.done&&q.k!=='boss').length+alive().filter(m=>m.kind!=='boss').length;
 if(boss){const m=boss.m,r=m?Math.max(0,m.hp)/m.max:1,v=boss.from-(boss.from-boss.to)*(1-r);$('nbname').textContent=boss.name+' 대장 · 남은 원금';$('nbval').textContent=won(K.boss?boss.to:v)+'원';PG.set('nbbar',K.boss?0:r,{col:'pink',icon:'skull'})}}
function input(type,e){const r=$('cv').getBoundingClientRect(),st=$('stage').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 if(type==='down'){try{$('cv').setPointerCapture(e.pointerId)}catch{}if(e.clientX-st.left<st.width*.45&&!stick){stick={id:e.pointerId,x0:e.clientX-st.left,y0:e.clientY-st.top,dx:0,dy:0,l:0};pad();return}
  let b=null,bd=48;for(const m of alive()){const p=World.toView(m.x,m.y,.9),d=Math.hypot(p[0]-x,p[1]-y);if(d<bd){bd=d;b=m}}if(b){target=b;auto=0}else{target=null;const w=World.fromView(x,y);me.way=World.path(me.x,me.y,w[0],w[1])}return}
 if(!stick||e.pointerId!==stick.id)return;if(type==='move'){const X=e.clientX-st.left,Y=e.clientY-st.top;stick.dx=X-stick.x0;stick.dy=Y-stick.y0;stick.l=Math.hypot(stick.dx,stick.dy);if(stick.l>56){stick.x0=X-stick.dx/stick.l*56;stick.y0=Y-stick.dy/stick.l*56;stick.dx=X-stick.x0;stick.dy=Y-stick.y0;stick.l=56}pad()}else{stick=null;pad()}}
function pad(){const p=$('nstick');if(!stick){p.hidden=true;return}p.hidden=false;p.style.left=stick.x0+'px';p.style.top=stick.y0+'px';$('nknob').style.transform=`translate(${stick.dx}px,${stick.dy}px)`}
addEventListener('keydown',e=>{if(!on)return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){keys.add(k);e.preventDefault()}if(k==='j'||k===' '){swing();e.preventDefault()}if(k==='k'||k==='shift'){roll();e.preventDefault()}});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
return{start,step,swing,roll,get on(){return on},set mute(v){mute=v},get mute(){return mute},beep,maxHp:s=>5+Math.floor((s?.vit||0)/2),_dbg:()=>({t,segHp,stats,queue,me,boss})}
})();
