// 안개마을 화면: 미리 그린 배경 4장(울타리 없음/세움/보강/헐거움)을 상태에 따라 합치고, 깊이 값으로 인물을 가린다.
// 인물은 옷 조각을 겹쳐 입히고(좀비 가계부와 같은 그림), 밤에는 좀비와 직접 싸운다.
const World=(()=>{
const W=880,H=560,PX=32.5568,TG=[.9,.8,.6],C30=Math.cos(Math.PI/6),R2=Math.SQRT1_2;
const D=[C30*R2,-C30*R2,.5];
const proj=(x,y,z=0)=>[W/2+((x+y)*R2-(TG[0]+TG[1])*R2)*PX,H/2+(((x-y)-(TG[0]-TG[1]))*R2*.5-(z-TG[2])*C30)*PX];
const zOf=(x,y,z)=>50-(D[0]*(x-TG[0])+D[1]*(y-TG[1])+D[2]*(z-TG[2]));
const unproj=(sx,sy)=>{const r=(sx-W/2)/PX+(TG[0]+TG[1])*R2,q=((sy-H/2)/PX-TG[2]*C30)/.5+(TG[0]-TG[1])*R2;return[(r+q)*R2,(r-q)*R2]};
const FW=52,FH=80,FOOT=FH/2+.90*C30*PX,ZW=72,ZH=108,ZFOOT=ZH/2+.95*C30*PX;
const cv=document.getElementById('cv'),cx=cv.getContext('2d');
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const base=mk(W,H),bx=base.getContext('2d',{willReadFrequently:true}),tmp=mk(120,120),tx=tmp.getContext('2d',{willReadFrequently:true});
let col=[],own=[],dep=[],depth=new Uint16Array(W*H),ids=new Uint8Array(W*H),out,wr=[],fog,ready=false;
let state={},S=2,vw=0,vh=0,cam=[W/2,H/2],follow=true,actors=[],mobs=[],bits=[],ghosts=[],onTap=()=>{},tick=()=>{},raw=null,shakeT=0,dark=0,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const Z={};

async function pix(path){const r=await fetch(path);if(!r.ok)throw Error(path);const b=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});const c=mk(b.width,b.height),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);b.close?.();return g}
// 옷 조각과 좀비는 묶음 그림에서 이름으로 잘라 쓴다
let index;const sheets={},sheetOf=f=>sheets[f]??=pix('pic/'+f+'.png').catch(e=>{delete sheets[f];throw e});
const cache={},get=n=>cache[n]??=(async()=>{index??=fetch('atlas.json').then(r=>{if(!r.ok)throw Error('atlas');return r.json()});const q=(await index)[n];if(!q)throw Error('no '+n);const g=await sheetOf(q[0]);return g.getImageData(q[1],q[2],q[3],q[4])})().catch(e=>{delete cache[n];throw e});
async function load(prog){
 const list=['v0','v1','v2','v3','m0','m1','m2','m3','wr'];let n=0;const N_=list.length+2;
 const r=Object.fromEntries(await Promise.all(list.map(async k=>{const g=await pix('art/'+k+'.png');prog(++n/N_);return[k,g.getImageData(0,0,W,k==='wr'?80:H)]})));
 for(let v=0;v<4;v++){col[v]=new Uint32Array(r['v'+v].data.buffer);const m=r['m'+v].data,o=own[v]=new Uint8Array(W*H),d=dep[v]=new Uint16Array(W*H);for(let i=0;i<W*H;i++){o[i]=m[i*4];d[i]=m[i*4+1]<<8|m[i*4+2]}}
 wr=(await pix('art/wr.png')).getImageData(0,0,224,80);prog(++n/N_);
 const zs=['z1','z2','z3','boss'];(await Promise.all(zs.map(get))).forEach((d,i)=>Z[zs[i]]=d);
 // 던지기: 달리기 그림을 푸른 회색 옷으로 바꿔 구분한다
 {const o=new ImageData(new Uint8ClampedArray(Z.z2.data),Z.z2.width,Z.z2.height),d=o.data;for(let i=0;i<d.length;i+=4){if(d[i+3]<8)continue;const r=d[i],g=d[i+1],b=d[i+2];if(r>g+12&&r>b){const L=(r+g+b)/3;d[i]=L*.78;d[i+1]=L*.86;d[i+2]=L*1.12}}Z.z2t=o}prog(1);
 out=bx.createImageData(W,H);makeFog();ready=true;compose();
}
function makeFog(){fog=mk(256,128);const g=fog.getContext('2d'),im=g.createImageData(256,128),h=(x,y,s)=>{const t=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5;return t-Math.floor(t)};
 const n=(x,y,p)=>{const X=x*p/256,Y=y*p/256,a=Math.floor(X),b=Math.floor(Y),u=X-a,v=Y-b,s=t=>t*t*(3-2*t),q=p/2,g=(i,j)=>h((i+p)%p,(j+q)%q,p);return(g(a,b)*(1-s(u))+g(a+1,b)*s(u))*(1-s(v))+(g(a,b+1)*(1-s(u))+g(a+1,b+1)*s(u))*s(v)};
 for(let y=0;y<128;y++)for(let x=0;x<256;x++){const v=n(x,y,4)*.5+n(x,y,8)*.3+n(x,y,16)*.2,i=(y*256+x)*4;im.data[i]=136;im.data[i+1]=158;im.data[i+2]=172;im.data[i+3]=Math.max(0,Math.min(1,(v-.40)*2.6))*150*Math.sin(Math.PI*(y+.5)/128)**1.3}
 g.putImageData(im,0,0)}
// state[id]: 0 없음, 1~3 해당 그림, -1 흐린 밑그림
function compose(){if(!ready)return;const o=new Uint32Array(out.data.buffer);o.set(col[0]);depth.set(dep[0]);ids.fill(0);
 const st=new Int8Array(256);for(const k in state)st[k]=state[k];
 for(let v=1;v<4;v++){const w=own[v],c=col[v],d=dep[v];for(let i=0;i<W*H;i++){const k=w[i];if(!k)continue;const s=st[k];
  if(s===v){o[i]=c[i];if(d[i]<depth[i])depth[i]=d[i];ids[i]=k}
  else if(v===1&&s===-1){const a=o[i],b=c[i];if(d[i]>=depth[i]-40&&d[i]<=depth[i]+40)continue;const m=(p,q)=>(p*.5+q*.5+18)|0;o[i]=0xff000000|Math.min(255,m(a>>16&255,b>>16&255)+22)<<16|Math.min(255,m(a>>8&255,b>>8&255)+8)<<8|m(a&255,b&255);ids[i]=k}}}
 bx.putImageData(out,0,0)}
function set(s){const a=JSON.stringify(s);if(a!==JSON.stringify(state)){state={...s};compose()}}

/* 길찾기 · 막힌 곳 */
const N=120,G=.25,OX=-14,OY=-14.5,blk=new Uint8Array(N*N),seg=new Uint8Array(N*N);
const RECT=[[-3.3,3.3,2.3,2.8],[-3.3,-2.8,-2.8,2.7],[-3.3,-.5,-2.85,-2.4],[1.1,3.3,-2.85,-2.4],[2.85,3.3,-2.85,-1.3],[2.85,3.3,.3,2.7],[-3,-1.7,.4,2.6],[-3,-2.35,-2.5,-.5],[.05,1.45,-.9,0],[.55,.95,.1,.65],[-.6,-.1,-.7,-.15],[-.9,.8,1.85,2.6],[1,2.95,1.65,2.6],[2.5,2.95,.5,1.35],[-10.6,-6.8,-4.7,-.1],[.4,5.4,6.8,10.6],[9.6,13.3,.5,2.4],[5.8,7.3,-3.2,-2.3],[1.85,2.85,-3.4,-2.9],[3.75,4.85,-3.9,-2.8],[3.9,4.8,.95,2.4],[-2.4,-1.1,-3.2,-2.7],[-4.1,-.7,-4.1,-3.2],[-4.4,5.4,3.7,3.85],[-4.45,-4.3,-4.4,3.8],[-4.4,-1.1,-4.45,-4.3],[1.7,5.4,-4.45,-4.3],[5.3,5.45,-4.4,-1.7],[5.3,5.45,.7,3.8],[4.25,4.5,-2.1,-1.9],[-1.8,-1.6,-4.05,-3.85],[6.25,6.45,3.5,3.7],[-6.45,-6.25,-4.7,-4.5],[8.2,8.4,-1.7,-1.5]];
RECT.forEach(([a,b,c,d])=>{for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=OX+i*G,y=OY+j*G;if(x>a-.17&&x<b+.17&&y>c-.17&&y<d+.17)blk[j*N+i]=1}});
[[10.6,6.4],[-9.2,-8.2],[-5.6,-10.4],[4.7,3.2],[6.2,2],[-6.6,-6.8],[3.4,-7],[9.4,-3],[-7.4,1.6],[9,2.6],[13.2,-9.6],[9,-13.2]].forEach(([a,b])=>{for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(Math.hypot(OX+i*G-a,OY+j*G-b)<.5)blk[j*N+i]=1});
for(let i=0;i<N;i++)for(let j=0;j<N;j++){const[a,b]=proj(OX+i*G,OY+j*G);if(a<24||a>W-24||b<150||b>H-20)blk[j*N+i]=1}
// 울타리 13칸: 선 위의 자리와 바깥쪽 방향. 칸이 부서지면 그 자리 막힘이 풀린다
const SEGP=[[1.3,3.4],[2.9,3.4],[4.5,3.4],[-4,-3.5],[-4,-1.9],[-3.5,-4.75],[-1.9,-4.75],[2.6,-4.75],[4.4,-4.75],[5.7,-3.6],[5.7,-2.4],[5,1.5],[5,2.9]];
const LINE=[[1,3.78],[1,3.78],[1,3.78],[0,-4.37],[0,-4.37],[1,-4.37],[1,-4.37],[1,-4.37],[1,-4.37],[0,5.37],[0,5.37],[0,5.37],[0,5.37]];
const segs=SEGP.map(([sx,sy],i)=>{const[h,v]=LINE[i],fx=h?sx:v,fy=h?v:sy,nx=h?0:Math.sign(v),ny=h?Math.sign(v):0;return{id:i+1,x:fx,y:fy,ox:fx+nx*.75,oy:fy+ny*.75,ix:fx-nx*.75,iy:fy-ny*.75,h}});
for(let i=0;i<N;i++)for(let j=0;j<N;j++){if(!blk[j*N+i])continue;const x=OX+i*G,y=OY+j*G;for(const s of segs){const along=s.h?Math.abs(x-s.x):Math.abs(y-s.y),across=s.h?Math.abs(y-s.y):Math.abs(x-s.x);if(along<.82&&across<.4){seg[j*N+i]=s.id;break}}}
const broken=new Set();
const cell=(x,y)=>[Math.max(0,Math.min(N-1,Math.round((x-OX)/G))),Math.max(0,Math.min(N-1,Math.round((y-OY)/G)))];
const shut=i=>blk[i]&&!(seg[i]&&broken.has(seg[i]));
function solid(x,y){const[a,b]=cell(x,y);return!!shut(b*N+a)}
function free(x,y){let[a,b]=cell(x,y);if(!shut(b*N+a))return[a,b];let best=null,bd=1e9;for(let r=1;r<24&&!best;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const p=a+i,q=b+j;if(p<0||q<0||p>=N||q>=N||shut(q*N+p))continue;const d=i*i+j*j;if(d<bd){bd=d;best=[p,q]}}return best}
function path(x0,y0,x1,y1){const s=free(x0,y0),t=free(x1,y1);if(!s||!t)return[];const S0=s[1]*N+s[0],T=t[1]*N+t[0],g=new Float32Array(N*N).fill(1e9),from=new Int32Array(N*N).fill(-1),bk=[];
 const push=(i,f)=>{const k=f*4|0;(bk[k]??=[]).push(i)};const hh=i=>{const dx=Math.abs(i%N-t[0]),dy=Math.abs((i/N|0)-t[1]);return Math.max(dx,dy)+.414*Math.min(dx,dy)};g[S0]=0;push(S0,hh(S0));
 for(let k=0;k<bk.length;k++)while(bk[k]?.length){const i=bk[k].pop();if(i===T){k=1e9;break}const a=i%N,b=i/N|0;for(let p=-1;p<2;p++)for(let q=-1;q<2;q++){if(!p&&!q)continue;const c=a+p,d=b+q,j=d*N+c;if(c<0||d<0||c>=N||d>=N||shut(j)||(p&&q&&(shut(b*N+c)||shut(d*N+a))))continue;const n=g[i]+(p&&q?1.414:1);if(n<g[j]-1e-4){g[j]=n;from[j]=i;push(j,Math.max(n+hh(j),k/4))}}}
 if(g[T]>1e8)return[];const r=[];for(let i=T;i!==S0&&i>=0;i=from[i])r.push([OX+(i%N)*G,OY+(i/N|0)*G]);r.reverse();return r.filter((p,i)=>{if(!i||i===r.length-1)return true;const a=r[i-1],b=r[i+1];return Math.abs((p[0]-a[0])-(b[0]-p[0]))>1e-6||Math.abs((p[1]-a[1])-(b[1]-p[1]))>1e-6})}
// 좀비가 나오는 곳: 화면 가장자리의 길 끝
const SPAWN=(()=>{const c=[];for(let i=0;i<N;i+=2)for(let j=0;j<N;j+=2){if(blk[j*N+i])continue;const x=OX+i*G,y=OY+j*G,[a,b]=proj(x,y);if((a<60||a>W-60||b>H-56||b<190)&&Math.hypot(x-.6,y+.3)>8)c.push([x,y])}
 const pick=[];if(c.length){pick.push(c[0]);while(pick.length<8){let best=null,bd=-1;for(const p of c){const d=Math.min(...pick.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])));if(d>bd){bd=d;best=p}}if(bd<3)break;pick.push(best)}}return pick.filter(p=>path(p[0],p[1],.6,-.3).length)})();

/* 인물: 투명한 옷 조각을 색칠해 겹친다. 알파 254=주 색, 253=보조 색 */
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const parts=l=>[['skin',l.skin,l.skin],['eye_'+(l.eye?.v||'round'),l.eye?.c||'#2a2426','#2a2426'],l.face&&['face_'+l.face.v,l.face.c,l.face.c],['shoes_'+l.shoes.v,l.shoes.c,l.shoes.a],['bottom_'+l.bottom.v,l.bottom.c,l.bottom.a,l.bottom],['top_'+l.top.v,l.top.c,l.top.a,l.top],l.bag&&['bag_'+l.bag.v,l.bag.c,l.bag.a],['hair_'+l.hair.v,l.hair.c,l.hair.o||l.hair.c],l.hat&&['hat_'+l.hat.v,l.hat.c,l.hat.a]].filter(Boolean);
// 무늬: 0은 주 색, 1은 포인트 색. 길이는 미터 단위라 큰 그림과 작은 그림이 같은 무늬가 된다
const fr=x=>x-Math.floor(x),ns=(u,v)=>Math.sin(u*31+Math.sin(v*23)*1.7)+Math.sin(v*37+Math.sin(u*19)*2.1);
const PT={stripe:(u,v)=>fr(v/.13)<.5?0:1,wide:(u,v)=>fr(v/.30+.12)<.5?0:1,pin:(u,v)=>fr(u/.10)<.24?1:0,check:(u,v)=>((fr(u/.15)<.5?1:0)+(fr(v/.15)<.5?1:0))/2,two:(u,v,m)=>v>m?1:0,half:u=>u<0?0:1,dye:(u,v,m)=>{const d=Math.hypot(u,v-m),k=.5+.5*Math.sin(d*42+Math.sin(Math.atan2(v-m,u)*5)*1.6);return k*k},camo:(u,v)=>{const n=ns(u*1.15,v*1.05);return n>.7?1:n<-.75?2:0}};
const PRINT={bolt:['....##.','...##..','..##...','.#####.','...##..','..##...','.##....','.#.....'],heart:['.##.##.','#######','#######','#######','.#####.','..###..','...#...'],star:['...#...','...#...','.#####.','#######','.#####.','.##.##.','##...##'],skull:['.#####.','#######','#..#..#','#..#..#','#######','.##.##.','.#.#.#.'],cat:['#.....#','##...##','#######','#.###.#','#######','##.#.##','.#####.'],flame:['...#...','..##...','..###..','.####.#','.######','#######','#######','.#####.'],coin:['..###..','.#####.','##.#.##','##...##','##.#.##','.#####.','..###..'],hand:['.#.#.#.','.#.#.##','.#.#.##','.######','#######','#######','.#####.','..####.','..####.']};
const PC={m:[[70,73],[83,68]],f:[[67,76],[81,73]]},PS={5:[20,28],6:[21,30],7:[25,31],0:[29,30]};// 앞·뒤 가슴 중심
async function dress(l,big='',box,ang=0){const P=parts(l),f=l.g==='f'?'f_':'',bi=!!big;if(box)P.splice(P.findIndex(p=>p[0].startsWith('top_'))+1,0,['box',box,box]);const im=await Promise.all(P.map(p=>get(f+p[0]+big))),w=bi?150:im[0].width,H0=im[0].height,o=new ImageData(w,H0),d=o.data,s=bi?95.1:32.56,cw=bi?150:FW,ch=bi?196:FH,hz=bi?(f?39:27):(f?21:18),mid={top_:bi?(f?74:72):(f?31:30),bott:bi?(f?128:126):(f?47:46)};
 im.forEach((g,n)=>{const S_=g.data,q=P[n],c=hex(q[1]),a=hex(q[2]),dk=c.map(v=>v*.55),sk=n===0,hair=q[0].startsWith('hair_')&&q[1]!==q[2],pt=q[3]&&PT[q[3].p],m=mid[q[0].slice(0,4)],back=ang===2;
  for(let y=0;y<H0;y++)for(let x=0;x<w;x++){const j=(y*g.width+x+(bi?ang*150:0))*4,al=S_[j+3];if(al<200||(!bi&&(y/FH|0)===6&&y%FH>71))continue;const i=(y*w+x)*4,k=255-al;let t=null;if(k===1){t=c;if(pt){const v=pt((x%cw-cw/2+.5)/s,(y%ch)/s,m/s);t=v===2?dk:v?[c[0]+(a[0]-c[0])*v,c[1]+(a[1]-c[1])*v,c[2]+(a[2]-c[2])*v]:c}else if(hair){const v=Math.max(0,Math.min(1,(y%ch-hz+.07*s)/(.22*s)));t=[c[0]+(a[0]-c[0])*v,c[1]+(a[1]-c[1])*v,c[2]+(a[2]-c[2])*v]}}else if(k===2)t=q[3]?.g&&/tee|long/.test(q[0])?c:a;
   d[i+3]=255;for(let z=0;z<3;z++)d[i+z]=t?Math.min(255,S_[j+z]*(t[z]+5)/(sk?205:188)):S_[j+z]}
  if(q[3]?.g&&PRINT[q[3].g]&&/tee|long|hoodie|knit/.test(q[0])){const B=PRINT[q[3].g];if(bi&&!(ang&1)){const z=back||!f?3:2,[X,Y]=PC[f?'f':'m'][back?1:0],x0=Math.round(X-B[0].length*z/2),y0=Math.round(Y-B.length*z/2);for(const O of pt?[1,0]:[0])B.forEach((r,v)=>[...r].forEach((e,u)=>{if(e!=='#')return;const T_=O?c.map(q=>q*.22):a;for(let yy=-O;yy<z+O;yy++)for(let xx=-O;xx<z+O;xx++){const x=x0+u*z+xx,y=y0+v*z+yy,j=(y*g.width+x+ang*150)*4,i=(y*w+x)*4;if(S_[j+3]<200)continue;for(let t=0;t<3;t++)d[i+t]=Math.min(255,S_[j+t]*(T_[t]+5)/188)}}))}
   else if(!bi)for(let y=0;y<H0;y++)for(let x=0;x<w;x++){const j=(y*g.width+x)*4,D_=x/FW|0;if(S_[j+3]<200)continue;const E=PS[D_];if(!E)continue;const yy=y%FH-E[1]-(f?3:0),xx=x%FW-E[0];if(xx>=-1&&xx<=1&&yy>=-1&&yy<=1&&(y/FH|0)<7)for(let t=0;t<3;t++)d[j+t]=Math.min(255,S_[j+t]*(a[t]+5)/188)}}});return o}
async function portrait(c,l,ang=0){const o=await dress(l,'_big',null,ang);c.width=150;c.height=196;c.getContext('2d').putImageData(o,0,0)}
async function face(c,l){const o=await dress(l,'_big'),t=mk(150,196);t.getContext('2d').putImageData(o,0,0);c.width=c.height=46;c.getContext('2d').drawImage(t,48,l.g==='f'?16:4,46,46,0,0,46,46)}
// 꾸미기 화면 옆에서 걷는 작은 모습
async function walker(l){const o=await dress(l),t=mk(o.width,o.height);t.getContext('2d').putImageData(o,0,0);return(c,dir,time)=>{c.width=FW;c.height=FH;c.getContext('2d').drawImage(t,dir*FW,(1+(time*9|0)%6)*FH,FW,FH,0,0,FW,FH)}}
// 줄: 0 서기, 1~6 걷기, 7~9 휘두르기, 15 만세
class Actor{constructor(x,y){Object.assign(this,{x,y,dir:7,way:[],t:0,then:null,sw:0,cheer:0,speed:3.5,moving:false,roll:0,hurt:0,down:0,alpha:1})}
 async wear(l){this.look=l;const k=JSON.stringify(l);if(k===this.k)return;this.k=k;const o=await dress(l);if(this.k===k)this.sh=o}
 go(x,y,then,look){this.way=path(this.x,this.y,x,y);this.then=then||null;this.face=look;if(!this.way.length)this.arrive()}
 stop(){this.way=[];this.then=null}
 arrive(){if(this.face!=null)this.dir=this.face;const f=this.then;this.then=null;f&&f()}
 turn(dx,dy){if(dx||dy)this.dir=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8}
 step(dt){this.t+=dt;this.sw=Math.max(0,this.sw-dt);this.cheer=Math.max(0,this.cheer-dt);this.hurt=Math.max(0,this.hurt-dt);
  if(this.down>0||this.ctl)return;this.moving=false;if(!this.way.length)return;let m=dt*this.speed;this.moving=true;while(m>0&&this.way.length){const[p,q]=this.way[0],dx=p-this.x,dy=q-this.y,l=Math.hypot(dx,dy);if(l>1e-3)this.turn(dx,dy);if(l<=m){this.x=p;this.y=q;this.way.shift();m-=l}else{this.x+=dx/l*m;this.y+=dy/l*m;m=0}}
  if(!this.way.length)this.arrive()}
 row(){if(this.down>0)return 0;if(this.sw>0)return this.sw>this.swMax*.62?7:this.sw>this.swMax*.3?8:9;if(this.cheer>0)return 15;return this.moving||this.roll>0?1+(this.t*(this.roll>0?16:10)|0)%6:0}}
const LT=[[1.2,-.3,3.4,.9],[0,1.6,3.2,1],[4.65,-2,2.6,.8],[-1.4,-3.95,2.4,.7],[-6.2,-2.45,3,.9],[2.95,6.1,3,.9],[11.8,.9,3,.9],[6.65,3.6,2.2,.6],[8.6,-1.6,2.2,.6],[-6,-4.6,2.2,.6]];
function lit(x,y){let k=0;for(const[a,b,r,p]of LT){const d=Math.hypot(x-a,y-b)/r;k+=p/(1+d*d*2.2)}k=Math.min(1,k);return[.52+.56*k,.56+.40*k,.70+.12*k]}
function blit(src,sx,sy,w,h,x,y,wx,wy,foot,al,L,flash){ // 화면 좌표 x,y 는 왼쪽 위
 const o=tx.createImageData(w,h),d=o.data,s=src.data,sw=src.width,X=Math.round(x),Y=Math.round(y),z0=zOf(wx,wy,0);
 for(let j=0;j<h;j++){const hy=Math.max(0,(foot-j)/(PX*C30)),zz=((z0-hy*.5-.24)-30)/40*65535,by=Y+j;if(by<0||by>=H)continue;for(let i=0;i<w;i++){const p=((sy+j)*sw+sx+i)*4,a=s[p+3];if(a<8)continue;const bx_=X+i;if(bx_<0||bx_>=W)continue;const q=(j*w+i)*4,hid=depth[by*W+bx_]<zz;
  if(flash){d[q]=d[q+1]=d[q+2]=245}else{d[q]=s[p]*L[0];d[q+1]=s[p+1]*L[1];d[q+2]=s[p+2]*L[2]}d[q+3]=(a<110?0:hid?46:255)*(al??1)}}
 tx.clearRect(0,0,120,120);tx.putImageData(o,0,0);cx.drawImage(tmp,0,0,w,h,X-ox,Y-oy,w,h)}
const spray=(x,y,z,n,c,p=2.2)=>{if(still)n=Math.ceil(n/3);for(let i=0;i<n;i++)bits.push({x,y,z,u:(Math.random()-.5)*p,v:(Math.random()-.5)*p,w:1+Math.random()*2.4,l:.5+Math.random()*.5,c:Array.isArray(c)?c[Math.random()*c.length|0]:c,s:2+(Math.random()*2|0)})};
const say=(x,y,z,t,c,big)=>bits.push({x,y,z,u:0,v:0,w:1.2,l:1.1,t,c,big});
let ox=0,oy=0,T=0,last=0,after=()=>{};
// 세로 폰에서는 위아래를 비워 마을을 더 넓게 보이고, 빈 곳에 창과 버튼을 둔다
function size(){const st=document.getElementById('stage'),w=st.clientWidth,h=st.clientHeight,r=devicePixelRatio||1;S=Math.ceil(Math.max(w/W,Math.min(h/H,w<700?1.25:1.5),w<700?1.18:1.3)*r-1e-6)/r;vw=Math.min(W,Math.ceil(w/S));vh=Math.min(H,Math.ceil(h/S));cv.width=vw;cv.height=vh;cv.style.width=vw*S+'px';cv.style.height=vh*S+'px';cv.style.left=Math.max(0,(w-vw*S)/2)+'px';cv.style.top=Math.max(0,(h-vh*S)/2)+'px'}
function frame(ms){requestAnimationFrame(frame);if(!ready||document.hidden)return;const dt=Math.min(.05,(ms-last)/1000||0);last=ms;T+=dt;tick(dt,T);for(const a of actors)a.step(dt);
 const me=actors[0];if(follow&&me){const p=proj(me.x,me.y,1),k=still?1:1-Math.exp(-dt*5);cam[0]+=(p[0]-cam[0])*k;cam[1]+=(p[1]+vh*.04-cam[1])*k}
 cam[0]=Math.max(vw/2,Math.min(W-vw/2,cam[0]));cam[1]=Math.max(vh/2,Math.min(H-vh/2,cam[1]));shakeT=Math.max(0,shakeT-dt*30);const sk=still?0:shakeT;ox=Math.round(cam[0]-vw/2+(Math.random()-.5)*sk);oy=Math.round(cam[1]-vh/2+(Math.random()-.5)*sk);
 cx.imageSmoothingEnabled=false;cx.globalAlpha=1;cx.drawImage(base,-ox,-oy);
 cx.globalCompositeOperation='lighter';for(const[a,b,z,r]of[[0,1.7,.6,46],[1.18,-.28,1,22],[4.65,-2,1.5,24],[-1.4,-3.95,1.5,24],[6.65,3.6,1.5,20],[8.6,-1.6,1.5,20],[-6.05,-4.6,1.5,20]]){const p=proj(a,b,z),f=still?.16:.13+.05*Math.sin(T*7+a*9)+.03*Math.sin(T*13+b*5),g=cx.createRadialGradient(p[0]-ox,p[1]-oy,1,p[0]-ox,p[1]-oy,r);g.addColorStop(0,`rgba(255,150,60,${f})`);g.addColorStop(1,'rgba(255,120,40,0)');cx.fillStyle=g;cx.fillRect(p[0]-ox-r,p[1]-oy-r,r*2,r*2)}
 cx.globalCompositeOperation='source-over';
 const all=[...actors.map(a=>({z:zOf(a.x,a.y,0),a})),...mobs.map(m=>({z:zOf(m.x,m.y,0),m})),...ghosts.map(g=>({z:zOf(g.x,g.y,0),g}))].sort((p,q)=>q.z-p.z);
 for(const{a,m,g}of all){
  if(a&&a.sh){const p=proj(a.x,a.y);if(a.down<=0){cx.fillStyle='rgba(6,10,10,.34)';cx.beginPath();cx.ellipse(p[0]-ox,p[1]-oy,10,4.5,0,0,7);cx.fill()}
   if(a.roll>0&&!still)for(let k=1;k<3;k++){const q=proj(a.x-a.rx*k*.32,a.y-a.ry*k*.32);blit(a.sh,a.dir*FW,a.row()*FH,FW,FH,q[0]-FW/2,q[1]-FOOT,a.x,a.y,FOOT,.28/k,[.7,.85,1])}
   blit(a.sh,a.dir*FW,a.row()*FH,FW,FH,p[0]-FW/2,p[1]-FOOT,a.x,a.y,FOOT,(a.down>0?.4:a.alpha)*(a.hurt>0&&(T*24&1)?.35:1),lit(a.x,a.y))}
  if(m){const p=proj(m.x,m.y),r=m.dead>0?7+Math.min(2,(m.dead*7)|0):m.bite>0?6:(m.t*6*m.sp|0)%6;if(!m.dead){cx.fillStyle='rgba(6,10,10,.34)';cx.beginPath();cx.ellipse(p[0]-ox,p[1]-oy,11,5,0,0,7);cx.fill()}
   const al=m.dead>1.1?Math.max(0,1-(m.dead-1.1)*2):Math.min(1,m.t*2);blit(Z[m.k],m.dir*ZW,r*ZH,ZW,ZH,p[0]-ZW/2,p[1]-ZFOOT,m.x,m.y,ZFOOT,al,lit(m.x,m.y).map(v=>v*.92),m.flash>0);
   if(!m.dead&&m.hp<m.max){const w=22,x=Math.round(p[0]-ox-w/2),y=Math.round(p[1]-oy-64);cx.fillStyle='#0c0f12';cx.fillRect(x-1,y-1,w+2,5);cx.fillStyle='#cfe36a';cx.fillRect(x,y,Math.max(1,w*m.hp/m.max),3)}}
  if(g){const w=T*.5+g.s,gx=g.x+(still?0:Math.sin(w)*.5),gy=g.y+(still?0:Math.cos(w*.8)*.4),p=proj(gx,gy,.1+(still?0:Math.sin(T*1.6+g.s)*.05));g.sx=p[0];g.sy=p[1];blit(wr,((T*3+g.s*2)|0)%4*56,0,56,80,p[0]-28,p[1]-76,gx,gy,76,g.a,[1,1,1])}}
 if(me&&me.arc>0){me.arc-=dt;const a=me.dir*Math.PI/4,R=me.arcR||1.3;cx.strokeStyle=`rgba(236,240,226,${Math.min(.9,me.arc*5)})`;cx.lineWidth=me.arcR>1.4?4:3;cx.beginPath();for(let i=-5;i<=5;i++){const p=proj(me.x+Math.cos(a+i*.17)*R,me.y+Math.sin(a+i*.17)*R,.8);i===-5?cx.moveTo(p[0]-ox,p[1]-oy):cx.lineTo(p[0]-ox,p[1]-oy)}cx.stroke()}
 for(let i=bits.length;i--;){const b=bits[i];b.l-=dt;if(b.l<=0){bits.splice(i,1);continue}b.x+=b.u*dt;b.y+=b.v*dt;b.z+=b.w*dt;b.w-=dt*(b.t?0:6);if(b.z<0)b.z=0;const p=proj(b.x,b.y,b.z);
  if(b.t){cx.font=(b.big?'15px':'11px')+' G';cx.textAlign='center';cx.globalAlpha=Math.min(1,b.l*2);cx.fillStyle='#0c0f12';cx.fillText(b.t,p[0]-ox+1,p[1]-oy+1);cx.fillStyle=b.c;cx.fillText(b.t,p[0]-ox,p[1]-oy);cx.globalAlpha=1}
  else{cx.fillStyle=b.c;cx.globalAlpha=Math.min(1,b.l*2);cx.fillRect(Math.round(p[0]-ox),Math.round(p[1]-oy),b.s,b.s);cx.globalAlpha=1}}
 const q=still?0:T*5;for(const[y,al,v]of[[-50,.75,1],[vh-84,.8,.7],[vh*.32,.16,-.8]]){cx.globalAlpha=al;const x0=(((q*v-ox)%256)+256)%256;for(let i=-1;i*256<vw;i++)cx.drawImage(fog,Math.round(x0+i*256),Math.round(y))}
 cx.globalAlpha=1;if(dark>0){cx.fillStyle=`rgba(6,10,18,${dark})`;cx.fillRect(0,0,vw,vh)}after(cx,vw,vh)}
const toView=(x,y,z)=>{const p=proj(x,y,z);return[(p[0]-ox)*S,(p[1]-oy)*S]};
const fromView=(sx,sy)=>unproj(sx/S+ox,sy/S+oy);
/* 손가락: 낮에는 끌면 둘러보기·누르면 이동, 밤에는 싸움 조작으로 넘긴다 */
let dn=null;
cv.addEventListener('pointerdown',e=>{if(raw){raw('down',e);return}dn={x:e.clientX,y:e.clientY,c:[...cam],m:false};try{cv.setPointerCapture(e.pointerId)}catch{}});
cv.addEventListener('pointermove',e=>{if(raw){raw('move',e);return}if(!dn)return;const dx=e.clientX-dn.x,dy=e.clientY-dn.y;if(Math.hypot(dx,dy)>9)dn.m=true;if(dn.m){follow=false;cam=[dn.c[0]-dx/S,dn.c[1]-dy/S]}});
cv.addEventListener('pointercancel',e=>{if(raw){raw('up',e);return}dn=null});
cv.addEventListener('pointerup',e=>{if(raw){raw('up',e);return}if(!dn)return;const m=dn.m;dn=null;if(m||!ready)return;const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/S+ox,y=(e.clientY-r.top)/S+oy;
 const g=ghosts.find(g=>Math.abs(g.sx-x)<20&&y>g.sy-76&&y<g.sy+6);let id=0;for(let d=0;d<7&&!id;d++)for(let a=-d;a<=d&&!id;a++)for(const[p,q]of[[a,d],[a,-d],[d,a],[-d,a]]){const X=Math.round(x+p),Y=Math.round(y+q);if(X>=0&&Y>=0&&X<W&&Y<H&&ids[Y*W+X]){id=ids[Y*W+X];break}}
 follow=true;onTap({g,id,p:unproj(x,y)})});
new ResizeObserver(size).observe(document.getElementById('stage'));size();requestAnimationFrame(frame);
return{load,set,Actor,dress,portrait,face,walker,PRINT,toView,fromView,proj,actors,mobs,bits,spray,say,solid,free,path,segs,SPAWN,broken,Z,
 setGhosts(g){ghosts=g},on(t,k){onTap=t;tick=k},raw(f){raw=f;if(f)follow=true},after(f){after=f||(()=>{})},shake(n){shakeT=Math.max(shakeT,n)},dim(v){dark=v},look(){follow=true},
 get ready(){return ready},get S(){return S},peek:()=>({state,cam,S,vw,vh,spawn:SPAWN})}
})();
