/* 꽃돌 광장 — 라그나로크 느낌의 부부 마을 (가계부 게임모드 시안)
   그림: 받은 캐릭터 시트·배경 그림을 잘라 씀. 가계부 숫자는 읽기만 한다.
   같이 하기(캐릭터·쪽지·우리 화단)는 아티팩트 db에 저장한다. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const won = n => Math.round(n || 0).toLocaleString('ko-KR');
const man = n => { const v = Math.round((n || 0) / 1e4); return v.toLocaleString('ko-KR') + '만'; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const now = () => Date.now();
const day = (t = now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const ago = t => { if (!t) return '기록 없음'; const s = (now() - t) / 1000; if (s < 60) return '방금'; if (s < 3600) return Math.floor(s / 60) + '분 전'; if (s < 86400) return Math.floor(s / 3600) + '시간 전'; return Math.floor(s / 86400) + '일 전'; };
const hhmm = t => { const d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
let tt = 0; function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400); }

/* ---------- 가계부 요약 (예시) ---------- */
const SAMPLE = { sample: true, month: '2027-01', at: '2027-01-12', live: { budget: 1000000, spent: 420000, left: 580000, fixed: 120000, perDay: 29000, dLeft: 20, dAll: 31 }, fence: 1,
  pays: [{ name: '카드 A 결제계좌', budget: 650000, used: 300000 }, { name: '카드 B 결제계좌', budget: 350000, used: 120000 }], rv: 0,
  fcats: [{ id: 'a', name: '식비', subs: [{ id: 'a1', name: '카페' }, { id: 'a2', name: '외식' }] }, { id: 'b', name: '생활비', subs: [{ id: 'b1', name: '생활용품' }] }], fpays: [{ id: 'p1', name: '카드 A' }, { id: 'p2', name: '현금' }],
  cats: [{ name: '식비', amt: 210000 }, { name: '생활비', amt: 90000 }, { name: '꾸밈비', amt: 70000 }, { name: '자동차', amt: 50000 }],
  debts: [{ id: 'd1', name: '대출 A', now: 9000000, max: 10000000 }, { id: 'd2', name: '빌린 돈', now: 3000000, max: 3000000 }], debtTotal: 12000000,
  save: 2000000, assets: { bank: 5000000, save: 2000000, other: 30000000, card: 900000, loan: 9000000, borrow: 3000000, net: 24100000 } };
let SUM = SAMPLE, linked = false;
addEventListener('message', e => { if (e.source !== window.parent || window.parent === window || !e.data) return; if (e.data.type === 'fog:res') { ledRes(e.data); return; } if (e.data.type !== 'fog:sum' || !e.data.sum) return; const first = !linked; SUM = e.data.sum; linked = true; if (first && MAPS.gate) setupNPC(); paintInfo(); if (dlgKind === 'ledger') openLedger(); });
if (window.parent !== window) window.parent.postMessage({ type: 'fog:ready' }, '*');

/* ---------- 내 캐릭터·진행 ---------- */
const WHO = { w: { name: '혜린', look: { hair: 'bob', outfit: 'light', hat: 'ribbon' } }, h: { name: '혀누', look: { hair: 'spiky', outfit: 'heavy', hat: 'none' } } };
const JOB = { light: '경갑 기사', heavy: '중갑 기사', tower: '성기사', battle: '전투 기사', leather: '모험가', robed: '로브 여행자', scout: '정찰병', coat: '방랑 기사' };
const chName = l => l ? JOB[Spr.norm(l).outfit] || '기사' : '';
/* 감정표현 → 잠깐 바뀌는 표정 */
const EMO2EX = { heart: 'smile', bang: 'surprised', q: 'neutral', lol: 'laugh', sweat: 'sad', coin: 'smile', spark: 'determined', zzz: 'sleepy' };
const emoExpr = e => e && now() - e.at < 2600 ? EMO2EX[e.k] : null;
let who = ls.get('ro_who', null);
const other = () => (who === 'w' ? 'h' : 'w');
function freshProg(w) { return { lv: 1, exp: 0, jlv: 1, jexp: 0, coin: 50, sp: 3, st: { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 }, inv: { cloth: 0, thread: 0, star: 0, apple: 2, petal: 0 }, hats: ['none', 'ribbon'], ref: { w: 0, h: 0 }, att: { last: '', streak: 0, days: 0 }, rev: 0, picked: false, dateDay: '', look: Object.assign({}, WHO[w].look) }; }
let P = null; // 내 진행
const me = { x: 850, y: 860, tx: null, ty: null, dir: 0, flip: false, f: 0, t: 0, moving: false, target: null, atkT: 0, msg: null, emo: null };
let partner = null; // { name, look, x, y, map, seen, msg:{text,at}, emo:{k,at}, lv, job, sx, sy }
let notes = []; // 쪽지 기록
let lastRead = ls.get('ro_read', 0);

/* ---------- db (같이 하기) ---------- */
let gRef = null, G = null;
const freshG = () => ({ stage: 0, water: { w: '', h: '' }, grew: '', bloom: 0 });
let db = null, dbOK = false, myRef = null, saveT = 0, posT = 0, lastPosSent = '';
/* 가계부 앱 안에서는 가계부가 대신 저장한다 (가계부 동기화 계정·가계부 암호). 게임 쪽 자료(roc·ron·rog)만 오간다 */
function bridgeDB() {
  const W = window.parent, pend = {}, subs = {}; let seq = 0;
  addEventListener('message', e => { if (e.source !== W || !e.data) return; const d = e.data; if (d.type === 'ro:res' && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } else if (d.type === 'ro:snap' && subs[d.sub]) subs[d.sub](d); });
  const call = (op, path, data) => new Promise((res, rej) => { const id = ++seq; pend[id] = r => r.ok ? res(r) : rej(r); W.postMessage({ type: 'ro:db', op, path, data, id }, '*'); setTimeout(() => { if (pend[id]) { delete pend[id]; rej({ timeout: true }); } }, 9000); });
  const snap = v => ({ exists: v != null, data: () => v });
  const api = {
    doc: path => ({ get: async () => snap((await call('get', path)).data), set: v => call('set', path, v), update: v => call('update', path, v),
      onSnapshot: f => { const sub = 's' + (++seq); subs[sub] = d => f(snap(d.data)); W.postMessage({ type: 'ro:db', op: 'sub', path, sub }, '*'); } }),
    collection: c => { const q = { orderBy: () => q, limit: () => q, onSnapshot: f => { const sub = 's' + (++seq); subs[sub] = d => f({ docs: (d.docs || []).map(x => ({ data: () => x })) }); W.postMessage({ type: 'ro:db', op: 'subc', path: c, sub }, '*'); } }; return q; }
  };
  return call('ping').then(() => api).catch(() => null);
}
async function initDB() {
  try {
    let d = null;
    if (window.claude && window.claude.use) d = await Promise.race([window.claude.use('db'), new Promise(r => setTimeout(() => r(null), 12000))]);
    else if (window.parent !== window) d = await bridgeDB();
    if (!d) return;
    db = d;
    myRef = db.doc('chars/' + who);
    const snap = await myRef.get();
    const data = snap.exists ? snap.data() : null;
    if (data && data.prog && (data.prog.rev || 0) >= (P.rev || 0)) { P = JSON.parse(JSON.stringify(data.prog)); ls.set('ro_prog_' + who, P); }
    if (data && data.map === cur.id && data.x) { me.x = data.x; me.y = data.y; }
    if (!data) await myRef.set(myDoc());
    dbOK = true;
    db.doc('chars/' + other()).onSnapshot(s => {
      if (!s.exists) { partner = null; return; }
      const v = s.data(); const prev = partner;
      partner = Object.assign({}, v, { sx: prev && prev.map === v.map ? prev.sx : v.x, sy: prev && prev.map === v.map ? prev.sy : v.y });
      if (v.emo && v.emo.at && now() - v.emo.at < 30000 && (!prev || !prev.emo || prev.emo.at !== v.emo.at)) fxEmo(partner, v.emo.k, v.emo.at);
      paintParty();
    }, () => {});
    db.collection('notes').orderBy('at', 'desc').limit(60).onSnapshot(q => {
      const arr = q.docs.map(d => d.data()).filter(n => n && typeof n.text === 'string').sort((a, b) => a.at - b.at);
      const fresh = arr.filter(n => !notes.find(o => o.id === n.id));
      notes = arr; paintLog();
      for (const n of fresh) if (n.from !== who && n.at > lastRead && now() - n.at < 60000) toast(WHO[n.from].name + ': ' + n.text.slice(0, 24));
      paintUnread();
    }, () => {});
    gRef = db.doc('garden/main');
    gRef.onSnapshot(s => { if (s.exists) { G = Object.assign(freshG(), s.data()); paintGarden(); } }, () => {});
    sys('같이 하기 연결됨 · ' + WHO[other()].name + '의 캐릭터와 쪽지가 이 마을에 보여요.');
    paintAll();
  } catch (e) { db = null; dbOK = false; }
}
function myDoc() { return { name: WHO[who].name, look: P.look, lv: P.lv, jlv: P.jlv, job: chName(P.look), ref: P.ref, x: Math.round(me.x), y: Math.round(me.y), map: cur.id, seen: now(), msg: me.msg, emo: me.emo, prog: P }; }
function saveProg() {
  P.rev = (P.rev || 0) + 1; ls.set('ro_prog_' + who, P);
  if (!dbOK) return; clearTimeout(saveT);
  saveT = setTimeout(() => { myRef.update({ name: WHO[who].name, look: P.look, lv: P.lv, jlv: P.jlv, job: chName(P.look), ref: P.ref, prog: P, seen: now() }).catch(() => {}); }, 700);
}
function sendPos(force) {
  if (!dbOK) return;
  const k = [Math.round(me.x / 8), Math.round(me.y / 8), cur.id].join(',');
  if (!force && (k === lastPosSent || now() - posT < 2500)) return;
  posT = now(); lastPosSent = k;
  myRef.update({ x: Math.round(me.x), y: Math.round(me.y), map: cur.id, dir: me.dir, seen: now() }).catch(() => {});
}
setInterval(() => { if (dbOK && document.visibilityState === 'visible') myRef.update({ seen: now() }).catch(() => {}); }, 60000);

/* ---------- 맵·NPC ---------- */
let MAPS = {}, cur = null;
const NPC = [];
function setupNPC() {
  NPC.length = 0;
  const g = MAPS.gate.spot, at = k => ({ x: g[k][0], y: g[k][1] });
  NPC.push(Object.assign({ id: 'guide', map: 'gate', name: '안내원 루미', img: 'n_guide', bubble: '출석 · 꽃잎 바꾸기' }, at('guide')));
  NPC.push(Object.assign({ id: 'bank', map: 'gate', name: '보관소 직원', img: 'n_bank', bubble: '보관소 (가계 자산)' }, at('bank')));
  NPC.push(Object.assign({ id: 'smith', map: 'gate', name: '대장장이 볼트', img: 'n_smith', bubble: '제련해 드립니다' }, at('smith')));
  NPC.push(Object.assign({ id: 'hat', map: 'gate', name: '장식 가게', img: 'n_hat', bubble: '머리장식 팔아요' }, at('hat')));
  NPC.push(Object.assign({ id: 'board', map: 'gate', name: '쪽지 게시판', sign: true, bubble: '쪽지함' }, at('board')));
  NPC.push(Object.assign({ id: 'book', map: 'gate', name: '장부 서기', img: 'n_book', bubble: '이번 달 예산 보기' }, at('book')));
  NPC.push(Object.assign({ id: 'flag', map: 'gate', name: '우리집 깃발', spot: true }, at('flag')));
  NPC.push(Object.assign({ id: 'garden', map: 'gate', name: '우리 화단', planter: true }, at('garden')));
  const cats = (SUM.cats || []).slice(0, 6), vs = MAPS.avenue.vend;
  cats.forEach((c, i) => { const [x, y] = vs[i]; NPC.push({ id: 'shop' + i, map: 'avenue', name: c.name + ' 노점', img: 'n_v' + i, x, y, sit: true, left: x > MAPS.avenue.W / 2, vend: c }); });
}
const MOBS = []; const DROPS = [];
const MOBT = {
  fluff: { name: '솜뭉치', hp: 30, exp: 12, coin: [3, 7], drop: [['cloth', .45], ['star', .02]], col: '#f4f1ea' },
  shroom: { name: '버섯돌이', hp: 60, exp: 28, coin: [6, 12], drop: [['thread', .4], ['apple', .15], ['star', .04]], col: '#b5673f' },
  gold: { name: '반짝 솜뭉치', hp: 120, exp: 90, coin: [40, 80], drop: [['star', .8], ['cloth', 1]], col: '#f2d36b' }
};
function spawnMobs() {
  MOBS.length = 0;
  for (let i = 0; i < 9; i++) MOBS.push(mob('fluff')); for (let i = 0; i < 5; i++) MOBS.push(mob('shroom'));
}
function mob(k, x, y) {
  const t = MOBT[k], m = MAPS.garden;
  let p; for (let i = 0; i < 40; i++) { p = [120 + Math.random() * (m.W - 240), 200 + Math.random() * (m.H - 320)]; if (!blocked(m, p[0], p[1])) break; }
  return { k, x: x ?? p[0], y: y ?? p[1], hp: t.hp, max: t.hp, t: Math.random() * 10, vx: 0, vy: 0, hit: 0, dead: 0 };
}
const ITEM = { cloth: '천 조각', thread: '실타래', star: '별 조각', apple: '사과', petal: '벚꽃잎' };
function blocked(m, x, y) { for (const [a, b, w, h] of m.solid) if (x > a && x < a + w && y > b && y < b + h) return true; return x < 20 || y < 30 || x > m.W - 20 || y > m.H - 10; }

/* ---------- 그리기 ---------- */
const cv = $('cv'), ctx = cv.getContext('2d');
let VW = 0, VH = 0, Z = 1, DPR = 1, camX = 0, camY = 0, camFree = false, fcx = 0, fcy = 0;
function size() {
  DPR = Math.min(2, window.devicePixelRatio || 1); VW = innerWidth; VH = innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  Z = clamp(Math.min(VW / 1280, VH / 860), .55, 1.1);
}
addEventListener('resize', size);
const HEAD = Math.round(320 * Spr.CS) + 16; // 말풍선이 뜨는 높이(발에서 위로)
function emoIcon(c, k, x, y, s) {
  // 8x8 도트 이모티콘
  const P8 = {
    heart: ['.##.##..', '########', '########', '.######.', '..####..', '...##...', '........', '........'],
    bang: ['...##...', '...##...', '...##...', '...##...', '...##...', '........', '...##...', '........'],
    q: ['..####..', '.##..##.', '.....##.', '....##..', '...##...', '........', '...##...', '........'],
    lol: ['#.#.#.#.', '#.#.#.#.', '###.###.', '#.#.#.#.', '#.#.#.#.', '........', '##..##..', '........'],
    sweat: ['...#....', '..###...', '.#####..', '.#####..', '..###...', '........', '........', '........'],
    coin: ['..####..', '.#....#.', '#..##..#', '#.#....#', '#..##..#', '#....#.#', '.#.##.#.', '..####..'],
    spark: ['...#....', '...#....', '.#.#.#..', '..###...', '#######.', '..###...', '.#.#.#..', '...#....'],
    zzz: ['#####...', '...#....', '..#.....', '.#......', '#####...', '....###.', '.....#..', '....###.']
  };
  const col = { heart: '#e0475b', bang: '#e0a12e', q: '#4f7fc4', lol: '#e0a12e', sweat: '#6fb3d2', coin: '#e0a12e', spark: '#f2c94c', zzz: '#7a86a8' }[k] || '#333';
  const g = P8[k]; if (!g) return;
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - 6 * s, y - 6 * s, 12 * s, 12 * s, 3 * s); c.fill(); c.strokeStyle = '#5a6a86'; c.lineWidth = s * .6; c.stroke();
  c.fillStyle = col; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (g[j][i] === '#') c.fillRect(x + (i - 4) * s, y + (j - 4) * s, s, s);
}
const EMOS = [['heart', '하트'], ['bang', '놀람'], ['q', '물음표'], ['lol', 'ㅋㅋ'], ['sweat', '땀'], ['coin', '돈'], ['spark', '반짝'], ['zzz', '졸림']];
const FX = [];
function fxEmo(ent, k, at) { FX.push({ kind: 'emo', ent, k, t0: at && now() - at < 30000 ? now() : now(), life: 3600 }); }
function fxText(x, y, txt, col) { FX.push({ kind: 'txt', x, y, txt, col, t0: now(), life: 1100 }); }
function fxPillar(ent) { FX.push({ kind: 'pillar', ent, t0: now(), life: 2200 }); }

function wrap(txt, max) { const out = []; let line = ''; for (const ch of txt) { line += ch; if (line.length >= max) { out.push(line); line = ''; } } if (line) out.push(line); return out.slice(0, 3); }
function bubble(c, x, y, txt, opt = {}) {
  c.font = '11px G, sans-serif';
  const lines = wrap(txt, opt.max || 14), pad = 6, lh = 14;
  const w = Math.max(...lines.map(l => c.measureText(l).width)) + pad * 2 + (opt.bag ? 16 : 0), h = lines.length * lh + pad;
  const bx = Math.round(x - w / 2), by = Math.round(y - h);
  c.fillStyle = opt.bag ? 'rgba(255,252,240,.96)' : 'rgba(255,255,255,.96)'; c.strokeStyle = opt.bag ? '#a08a5a' : '#6e7f9c'; c.lineWidth = 1;
  c.beginPath(); c.roundRect(bx + .5, by + .5, w, h, 5); c.fill(); c.stroke();
  if (!opt.bag) { c.beginPath(); c.moveTo(x - 4, by + h); c.lineTo(x, by + h + 5); c.lineTo(x + 4, by + h); c.fill(); }
  if (opt.bag) { c.fillStyle = '#c99a4a'; c.beginPath(); c.arc(bx + 10, by + h / 2 + 1, 5, 0, Math.PI * 2); c.fill(); c.fillStyle = '#8a6430'; c.fillRect(bx + 8, by + h / 2 - 5, 4, 2); }
  c.fillStyle = '#2d3442'; c.textBaseline = 'top';
  lines.forEach((l, i) => c.fillText(l, bx + pad + (opt.bag ? 14 : 0), by + 4 + i * lh));
  return [bx, by, w, h];
}
function label(c, x, y, txt, col = '#fff', sub) {
  c.font = '11px G, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
  c.lineWidth = 3; c.strokeStyle = 'rgba(30,30,40,.85)'; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y);
  if (sub) { c.font = '10px G, sans-serif'; c.strokeText(sub, x, y + 13); c.fillStyle = '#e6eaf2'; c.fillText(sub, x, y + 13); }
  c.textAlign = 'start';
}
function drawSign(c, x, y) {
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x, y, 20, 6, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6b4a35'; c.fillRect(x - 3, y - 44, 6, 44);
  c.fillStyle = '#9a6b45'; c.beginPath(); c.roundRect(x - 26, y - 62, 52, 30, 3); c.fill(); c.fillStyle = '#c99a6a'; c.fillRect(x - 22, y - 58, 44, 22);
  c.fillStyle = '#fff8e8'; c.fillRect(x - 18, y - 55, 14, 10); c.fillRect(x, y - 53, 16, 12); c.fillStyle = '#e0475b'; c.fillRect(x - 12, y - 56, 3, 3); c.fillRect(x + 7, y - 54, 3, 3);
}
function drawMob(c, m, t) {
  const T = MOBT[m.k], b = Math.abs(Math.sin(m.t * 3)) * 6, x = m.x, y = m.y;
  c.save(); c.translate(x, y); c.scale(1.5, 1.5); c.translate(-x, -y);
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x, y, 16, 5, 0, 0, Math.PI * 2); c.fill();
  if (m.dead) c.globalAlpha = Math.max(0, 1 - (now() - m.dead) / 500);
  const flash = now() - m.hit < 120;
  if (m.k === 'shroom') {
    c.fillStyle = flash ? '#fff' : '#efe3cf'; c.beginPath(); c.roundRect(x - 9, y - 18 - b * .5, 18, 18, 5); c.fill();
    c.fillStyle = flash ? '#fff' : T.col; c.beginPath(); c.ellipse(x, y - 22 - b * .5, 20, 13, 0, Math.PI, 0); c.fill(); c.fillRect(x - 20, y - 23 - b * .5, 40, 4);
    c.fillStyle = '#f6efe2'; [[-9, -27], [5, -30], [10, -24]].forEach(([dx, dy]) => { c.beginPath(); c.arc(x + dx, y + dy - b * .5, 3, 0, Math.PI * 2); c.fill(); });
    c.fillStyle = '#2b1d1a'; c.fillRect(x - 5, y - 12 - b * .5, 2, 4); c.fillRect(x + 3, y - 12 - b * .5, 2, 4);
  } else {
    const r = m.k === 'gold' ? 17 : 14;
    c.fillStyle = flash ? '#fff' : T.col;
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; c.beginPath(); c.arc(x + Math.cos(a) * r * .55, y - r - b + Math.sin(a) * r * .45, r * .62, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x - 5, y - r - b - 6, 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2b1d1a'; c.fillRect(x - 6, y - r - b, 3, 4); c.fillRect(x + 3, y - r - b, 3, 4);
    c.fillStyle = '#f2a3b4'; c.fillRect(x - 10, y - r - b + 4, 3, 2); c.fillRect(x + 7, y - r - b + 4, 3, 2);
    if (m.k === 'gold') { c.fillStyle = '#fff6c0'; c.fillRect(x + 10, y - 40 - b, 2, 6); c.fillRect(x + 8, y - 38 - b, 6, 2); }
  }
  c.globalAlpha = 1;
  c.restore();
  if (m.hp < m.max && !m.dead) { c.fillStyle = '#334'; c.fillRect(x - 24, y + 6, 48, 6); c.fillStyle = '#e0475b'; c.fillRect(x - 23, y + 7, 46 * m.hp / m.max, 4); }
}
function drawPortal(c, x, y, t) {
  for (let i = 0; i < 3; i++) { c.strokeStyle = `rgba(120,180,255,${.55 - i * .15})`; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y, 34 - i * 9 + Math.sin(t * 3 + i) * 3, 13 - i * 3, 0, 0, Math.PI * 2); c.stroke(); }
  for (let i = 0; i < 8; i++) { const a = t * 2 + i * .8; c.fillStyle = 'rgba(200,230,255,.8)'; c.fillRect(x + Math.cos(a) * 26, y - 10 - ((t * 40 + i * 17) % 50), 3, 3); }
}
function frame(t) {
  const sec = t / 1000;
  step(sec);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#34302e'; ctx.fillRect(0, 0, VW, VH);
  /* 넓은 화각: 맵이 화면보다 작으면 가운데에 두고 둘레는 어둡게 */
  Z = clamp(Math.min(VW / 1560, VH / 1040), .5, .9);
  if (cur.W * Z < VW && cur.H * Z < VH) Z = Math.min(VW / cur.W, VH / cur.H);
  const vw = VW / Z, vh = VH / Z;
  if (me.moving) camFree = false;
  const tx = camFree ? fcx : me.x - vw / 2, ty = camFree ? fcy : me.y - vh / 2;
  camX = cur.W <= vw ? (cur.W - vw) / 2 : clamp(tx, 0, cur.W - vw);
  camY = cur.H <= vh ? (cur.H - vh) / 2 : clamp(ty, 0, cur.H - vh);
  if (camFree) { fcx = camX; fcy = camY; }
  ctx.setTransform(DPR * Z, 0, 0, DPR * Z, -camX * DPR * Z, -camY * DPR * Z);
  ctx.drawImage(cur.bg, 0, 0);
  for (const pt of cur.portals) { drawPortal(ctx, pt.x, pt.y, sec); label(ctx, pt.x, pt.y + 14, pt.label, '#cfe4ff'); }
  drawPetals(sec, false);
  if (me.tx != null && me.moving && !stick) { ctx.strokeStyle = 'rgba(80,220,160,.9)'; ctx.lineWidth = 2; const s = 7 + Math.sin(sec * 10) * 2; ctx.strokeRect(me.tx - s, me.ty - s * .5, s * 2, s); }
  // 깊이 순서로 그리기
  const ents = [];
  for (const n of NPC) if (n.map === cur.id) ents.push({ y: n.y, d: () => drawNPC(n, sec) });
  for (const pr of cur.props) ents.push({ y: pr.y, d: () => ctx.drawImage(pr.img, pr.x - pr.img.width * pr.s / 2, pr.y - pr.img.height * pr.s, pr.img.width * pr.s, pr.img.height * pr.s) });
  if (cur.mobs) { for (const m of MOBS) ents.push({ y: m.y, d: () => drawMob(ctx, m, sec) }); for (const d of DROPS) ents.push({ y: d.y, d: () => drawDrop(d, sec) }); }
  if (partner && partner.map === cur.id) ents.push({ y: partner.sy, d: () => drawPartner(sec) });
  ents.push({ y: me.y, d: () => drawMe(sec) });
  ents.sort((a, b) => a.y - b.y).forEach(e => e.d());
  // 말풍선·이름은 맨 위
  for (const n of NPC) if (n.map === cur.id) npcTop(n);
  if (partner && partner.map === cur.id) partnerTop();
  meTop();
  drawPetals(sec, true);
  drawFX(sec);
  drawMini();
  requestAnimationFrame(frame);
}
function drawNPC(n, sec) {
  if (n.sign) { drawSign(ctx, n.x, n.y); return; }
  if (n.planter) { drawPlanter(n, sec); return; }
  if (n.spot) { drawFlag(n, sec); return; }
  if (n.sit) {
    Spr.draw(ctx, '', 0, n.x, n.y, { img: Spr.IMG[n.img], sit: true });
    const sx = n.left ? n.x - 92 : n.x + 30;
    ctx.fillStyle = 'rgba(40,30,30,.22)'; ctx.beginPath(); ctx.ellipse(sx + 31, n.y - 2, 40, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a5434'; ctx.fillRect(sx, n.y - 48, 62, 44); ctx.fillStyle = '#a8784c'; ctx.fillRect(sx, n.y - 48, 62, 9); ctx.fillStyle = '#5a3c24'; ctx.fillRect(sx + 4, n.y - 6, 8, 6); ctx.fillRect(sx + 50, n.y - 6, 8, 6);
    const col = ['#e0475b', '#f2c94c', '#6fb3d2', '#8cc46a', '#c27ba0', '#f0a35e'];
    for (let k = 0; k < 4; k++) { ctx.fillStyle = col[(k + n.x) % col.length | 0]; ctx.fillRect(sx + 6 + k * 14, n.y - 60 + (k % 2) * 4, 11, 12 - (k % 2) * 4); }
    return;
  }
  Spr.draw(ctx, '', 0, n.x, n.y, { img: Spr.IMG[n.img], idle: true, ph: sec * 2 + n.x });
}
function npcTop(n) {
  const ny = n.sign ? n.y - 66 : n.planter ? n.y - 150 : n.spot ? n.y - 300 : n.y - (n.sit ? HEAD - 22 : HEAD + 6);
  if (n.vend) { const c = n.vend, txt = c.name + ' ' + man(c.amt) + ' 씀'; n.hit = bubble(ctx, n.x, ny, txt, { bag: true, max: 18 }); }
  else if (n.planter) n.hit = bubble(ctx, n.x, ny, gardenLine(), { max: 18 });
  else if (n.spot) n.hit = bubble(ctx, n.x, ny, flagLine(), { max: 18 });
  else if (n.bubble) n.hit = bubble(ctx, n.x, ny, n.bubble, { max: 16 });
  label(ctx, n.x, n.y + 4, n.name, '#cfe9ff');
}
function lookOf(p) { return p.look || WHO[p === partner ? other() : who].look; }
function drawPartner(sec) {
  const p = partner;
  const off = !p.seen || now() - p.seen > 150000;
  const dx = p.x - p.sx, dy = p.y - p.sy, d = Math.hypot(dx, dy);
  if (d > 1) { const sp = Math.min(d, 2.4); p.sx += dx / d * sp; p.sy += dy / d * sp; p.walk = true; p.pdir = Math.abs(dx) > Math.abs(dy) ? 2 : dy < 0 ? 1 : 0; p.pflip = dx < 0; } else p.walk = false;
  const L = lookOf(p);
  Spr.draw(ctx, '', off ? 0 : p.walk ? p.pdir : (p.dir ?? 0), p.sx, p.sy, { look: L, walk: p.walk, ph: sec * 9, flip: p.walk ? p.pflip : false, sit: off, blade: cur.mobs && !off, expr: off ? 'sleepy' : emoExpr(p.emo) });
  if (off) { ctx.font = '14px G'; ctx.fillStyle = '#7a86a8'; ctx.fillText('z', p.sx + 34, p.sy - HEAD + 20 - (sec * 8 % 10)); ctx.fillText('Z', p.sx + 42, p.sy - HEAD + 4 - (sec * 6 % 10)); }
}
function partnerTop() {
  const p = partner, off = !p.seen || now() - p.seen > 150000;
  const last = [...notes].reverse().find(n => n.from === other());
  const msg = p.msg && p.msg.text ? p.msg : last ? { text: last.text, at: last.at } : null;
  if (msg && now() - msg.at < 3 * 86400000) p.hit = bubble(ctx, p.sx, p.sy - (off ? HEAD - 28 : HEAD), msg.text, { max: 14 });
  else p.hit = null;
  label(ctx, p.sx, p.sy + 4, (p.name || WHO[other()].name) + (partner.sample ? ' (예시)' : ''), '#ffd6e4', off ? '쉬는 중 · ' + ago(p.seen) : 'Lv ' + (p.lv || 1) + ' · 접속 중');
}
function drawMe(sec) {
  const ae = now() - me.atkT;
  Spr.draw(ctx, '', me.dir, me.x, me.y, { look: P.look, walk: me.moving, ph: sec * 9, flip: me.flip, atk: ae < 420 ? ae / 420 : null, blade: cur.mobs, expr: emoExpr(me.emo) });
}
function meTop() {
  if (me.msg && now() - me.msg.at < 9000) bubble(ctx, me.x, me.y - HEAD, me.msg.text, { max: 14 });
  label(ctx, me.x, me.y + 4, (P.ref.w ? '+' + P.ref.w + ' ' : '') + WHO[who].name, '#ffffff', 'Lv ' + P.lv + ' ' + chName(P.look));
}
function drawDrop(d, sec) {
  const b = Math.sin(sec * 4 + d.x) * 2; const col = { cloth: '#f2e8d6', thread: '#c27ba0', star: '#f2c94c', apple: '#d8392f', coin: '#e0a12e' }[d.k];
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(d.x, d.y, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(d.x, d.y - 8 + b, 6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 1.2; ctx.stroke();
  if (d.k === 'star') { ctx.fillStyle = '#fff'; ctx.fillRect(d.x - 1, d.y - 12 + b, 2, 2); }
}
function drawFX(sec) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i], a = (now() - f.t0) / f.life;
    if (a >= 1) { FX.splice(i, 1); continue; }
    if (f.kind === 'emo') { const e = f.ent, x = e === partner ? partner.sx : e.x, y = (e === partner ? partner.sy : e.y) - HEAD - 18 - Math.sin(a * 10) * 2; if (e === partner && (!partner || partner.map !== cur.id)) continue; emoIcon(ctx, f.k, x + 22, y + 10, 2.2); }
    if (f.kind === 'txt') { ctx.font = 'bold 16px G'; ctx.textAlign = 'center'; ctx.globalAlpha = 1 - a; ctx.lineWidth = 3; ctx.strokeStyle = '#2a1c1c'; ctx.strokeText(f.txt, f.x, f.y - 60 - a * 40); ctx.fillStyle = f.col || '#fff'; ctx.fillText(f.txt, f.x, f.y - 60 - a * 40); ctx.globalAlpha = 1; ctx.textAlign = 'start'; }
    if (f.kind === 'pillar') {
      const x = f.ent.x, y = f.ent.y; const g = ctx.createLinearGradient(0, y - 260, 0, y); g.addColorStop(0, 'rgba(255,250,200,0)'); g.addColorStop(1, `rgba(255,240,170,${.55 * (1 - a)})`);
      ctx.fillStyle = g; ctx.fillRect(x - 40, y - 260, 80, 260);
      for (let k = 0; k < 10; k++) { ctx.fillStyle = `rgba(255,255,220,${1 - a})`; ctx.fillRect(x - 24 + ((k * 37) % 48), y - (a * 200 + k * 19) % 200, 3, 3); }
      ctx.font = 'bold 20px G'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#5a3a10'; ctx.strokeText('LEVEL UP!', x, y - 200 - a * 20); ctx.fillStyle = '#ffe27a'; ctx.fillText('LEVEL UP!', x, y - 200 - a * 20); ctx.textAlign = 'start';
    }
  }
}
function drawMini() {
  const m = $('mcv').getContext('2d'), w = 260, h = 200, sx = w / cur.W, sy = h / cur.H;
  m.drawImage(cur.bg, 0, 0, w, h);
  for (const pr of cur.props) { m.fillStyle = pr.k === 'cherry' ? '#f3a9c0' : '#9a6b45'; m.fillRect(pr.x * sx - 3, pr.y * sy - 4, 6, 6); }
  m.fillStyle = 'rgba(255,255,255,.18)'; m.fillRect(0, 0, w, h);
  for (const n of NPC) if (n.map === cur.id) { m.fillStyle = n.vend ? '#c99a4a' : n.planter ? '#e0475b' : '#3a7a3a'; m.fillRect(n.x * sx - 3, n.y * sy - 3, 6, 6); }
  if (partner && partner.map === cur.id) { m.fillStyle = '#e0475b'; m.beginPath(); m.arc(partner.sx * sx, partner.sy * sy, 5, 0, Math.PI * 2); m.fill(); }
  m.fillStyle = '#2f63b5'; m.beginPath(); m.arc(me.x * sx, me.y * sy, 5, 0, Math.PI * 2); m.fill(); m.strokeStyle = '#fff'; m.lineWidth = 2; m.stroke();
}

/* ---------- 움직임·전투 ---------- */
let lastT = 0;
function speed() { const used = SUM.live && SUM.live.budget > 0 ? SUM.live.spent / SUM.live.budget : 0; return (used >= .9 ? 1.9 : 2.8) * 60; }
function step(sec) {
  const dt = Math.min(.05, lastT ? sec - lastT : 0); lastT = sec;
  // 목표(몹·NPC·줍기)
  if (me.target) {
    const tg = me.target, tx = tg.x, ty = tg.y + (tg.kind === 'npc' ? 40 : 0), d = Math.hypot(tx - me.x, ty - me.y);
    const reach = tg.kind === 'mob' ? 70 : tg.kind === 'drop' ? 18 : 80;
    if (d > reach) { me.tx = tx; me.ty = ty; }
    else {
      me.tx = null; me.moving = false;
      if (tg.kind === 'npc') { me.target = null; face(tg.x - me.x, tg.y - me.y); openNPC(tg.ref); }
      else if (tg.kind === 'drop') { me.target = null; pick(tg.ref); }
      else if (tg.kind === 'mob') { face(tg.x - me.x, tg.y - me.y); attack(tg.ref, sec); if (tg.ref.dead) me.target = null; }
    }
    if (tg.kind === 'mob') { tg.x = tg.ref.x; tg.y = tg.ref.y; }
  }
  if (stick && stick.l > 6) { const k = Math.min(1, stick.l / 40), ux = stick.dx / stick.l, uy = stick.dy / stick.l; me.target = null; me.tx = clamp(me.x + ux * 60, 20, cur.W - 20); me.ty = clamp(me.y + uy * 60, 30, cur.H - 12); me.spk = .45 + .55 * k; } else me.spk = 1;
  if (me.tx != null) {
    const dx = me.tx - me.x, dy = me.ty - me.y, d = Math.hypot(dx, dy), sp = speed() * dt * (me.spk || 1);
    if (d < 3 && !stick) { me.tx = null; me.moving = false; sendPos(true); }
    else {
      const nx = me.x + dx / d * Math.min(sp, d), ny = me.y + dy / d * Math.min(sp, d);
      if (!blocked(cur, nx, ny)) { me.x = nx; me.y = ny; }
      else if (!blocked(cur, nx, me.y)) me.x = nx;
      else if (!blocked(cur, me.x, ny)) me.y = ny;
      else { me.tx = null; me.target = null; }
      me.moving = true; face(dx, dy);
      for (const pt of cur.portals) if (Math.hypot(me.x - pt.x, me.y - pt.y) < 40) { warp(pt.to, cur.id); break; }
      sendPos(false);
    }
  } else me.moving = false;
  // 가까운 전리품은 잠깐 뒤 저절로 줍기
  for (const d of [...DROPS]) if (now() - (d.t0 || 0) > 700 && Math.hypot(d.x - me.x, d.y - me.y) < 150) pick(d);
  stepPetals(dt); checkDate();
  // 몹
  if (cur.mobs) for (let i = MOBS.length - 1; i >= 0; i--) {
    const m = MOBS[i]; m.t += dt;
    if (m.dead) { if (now() - m.dead > 600) { MOBS.splice(i, 1); setTimeout(() => { if (MAPS.garden) MOBS.push(mob(Math.random() < .06 ? 'gold' : Math.random() < .65 ? 'fluff' : 'shroom')); }, 4000 + Math.random() * 5000); } continue; }
    if (Math.random() < dt * .4) { const a = Math.random() * Math.PI * 2; m.vx = Math.cos(a) * 34; m.vy = Math.sin(a) * 34; }
    if (Math.random() < dt * .3) { m.vx = 0; m.vy = 0; }
    const nx = m.x + m.vx * dt, ny = m.y + m.vy * dt; if (!blocked(cur, nx, ny)) { m.x = nx; m.y = ny; }
  }
}
function face(dx, dy) { if (Math.abs(dx) > Math.abs(dy) * 1.1) { me.dir = 2; me.flip = dx < 0; } else { me.dir = dy < 0 ? 1 : 0; me.flip = false; } }
function attack(m, sec) {
  const st = P.st, gap = Math.max(.42, 1.1 - st.agi * .03);
  if (sec - (me.lastAtk || 0) < gap) return;
  me.lastAtk = sec; me.atkT = now();
  const crit = Math.random() < .03 + st.dex * .01;
  let dmg = Math.round((6 + st.str * 2 + P.ref.w * 3) * (0.85 + Math.random() * .3) * (crit ? 1.6 : 1));
  m.hp -= dmg; m.hit = now();
  { const dx = m.x - me.x, dy = m.y - me.y, d = Math.hypot(dx, dy) || 1, nx = m.x + dx / d * 14, ny = m.y + dy / d * 8; if (!blocked(cur, nx, ny)) { m.x = nx; m.y = ny; } }
  fxText(m.x, m.y, (crit ? '치명! ' : '') + dmg, crit ? '#ffd36b' : '#ffffff');
  if (m.hp <= 0) kill(m);
}
function kill(m) {
  m.dead = now(); const T = MOBT[m.k];
  const coin = T.coin[0] + Math.floor(Math.random() * (T.coin[1] - T.coin[0] + 1));
  DROPS.push({ k: 'coin', n: coin, x: m.x - 8, y: m.y + 4, t0: now() });
  for (const [k, p] of T.drop) if (Math.random() < p * (1 + P.st.luk * .02)) DROPS.push({ k, n: 1, x: m.x + (Math.random() * 30 - 15), y: m.y + 6 + Math.random() * 10, t0: now() });
  gainExp(T.exp);
}
const needExp = lv => Math.round(40 * Math.pow(lv, 1.6));
function gainExp(n) {
  P.exp += n; let up = false;
  while (P.exp >= needExp(P.lv)) { P.exp -= needExp(P.lv); P.lv++; P.sp += 3; up = true; }
  if (up) { fxPillar(me); sys('레벨 업! Base Lv ' + P.lv + ' · 스테이터스 포인트 +3'); }
  saveProg(); paintInfo();
}
function pick(d) {
  const i = DROPS.indexOf(d); if (i < 0) return; DROPS.splice(i, 1);
  if (d.k === 'coin') { P.coin += d.n; fxText(d.x, d.y, '+' + d.n + ' 코인', '#ffe27a'); }
  else { P.inv[d.k] = (P.inv[d.k] || 0) + d.n; fxText(d.x, d.y, ITEM[d.k] + ' 획득', '#cfe9ff'); sys(ITEM[d.k] + ' 1개 획득'); }
  saveProg(); paintInfo();
}
function warp(id, from) {
  camFree = false; cur = MAPS[id]; const back = from && cur.portals.find(pt => pt.to === from); const sp = back ? back.sp : cur.spawn;
  me.x = sp[0]; me.y = sp[1]; me.tx = null; me.target = null; DROPS.length = 0; PET.length = 0;
  if (cur.mobs && !MOBS.length) spawnMobs();
  $('mname').textContent = cur.name; sys(cur.name + '(으)로 이동했습니다.'); sendPos(true);
}

/* ---------- 입력 ---------- */
let downAt = null, drag = null;
const toWorld = e => [e.clientX / Z + camX, e.clientY / Z + camY];
/* 끌어서 움직이기: 화면 아무 데나 누른 채 끌면 그 쪽으로 계속 걸어요 (안개마을과 같은 떠 있는 조이스틱) */
let stick = null;
cv.addEventListener('pointerdown', e => {
  downAt = [e.clientX, e.clientY];
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
});
function padShow() { const p = $('pad'); if (!stick) { p.hidden = true; return; } p.hidden = false; p.style.left = stick.x0 + 'px'; p.style.top = stick.y0 + 'px'; $('knob').style.transform = `translate(${stick.dx}px,${stick.dy}px)`; }
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!stick && Math.hypot(dx, dy) > 10) { stick = { x0: drag.x, y0: drag.y, dx: 0, dy: 0, l: 0 }; me.target = null; camFree = false; }
  if (!stick) return;
  stick.dx = e.clientX - stick.x0; stick.dy = e.clientY - stick.y0; stick.l = Math.hypot(stick.dx, stick.dy);
  if (stick.l > 56) { stick.x0 = e.clientX - stick.dx / stick.l * 56; stick.y0 = e.clientY - stick.dy / stick.l * 56; stick.dx = e.clientX - stick.x0; stick.dy = e.clientY - stick.y0; stick.l = 56; }
  padShow();
});
const stickEnd = () => { const had = !!stick; stick = null; drag = null; padShow(); if (had) { me.tx = null; me.moving = false; sendPos(true); } return had; };
cv.addEventListener('pointercancel', () => { stickEnd(); downAt = null; });
cv.addEventListener('pointerup', e => {
  if (stickEnd()) { downAt = null; return; }
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 12) { downAt = null; return; }
  downAt = null; camFree = false;
  const wx = e.clientX / Z + camX, wy = e.clientY / Z + camY;
  // 말풍선·캐릭터 누르기
  for (const n of NPC) if (n.map === cur.id) {
    const inB = n.hit && wx >= n.hit[0] && wx <= n.hit[0] + n.hit[2] && wy >= n.hit[1] && wy <= n.hit[1] + n.hit[3];
    const hh = n.sign ? 70 : n.planter ? 150 : n.spot ? 330 : n.sit ? HEAD - 30 : HEAD;
    if (inB || (Math.abs(wx - n.x) < (n.planter ? 100 : 44) && wy > n.y - hh && wy < n.y + 14)) { me.target = { kind: 'npc', ref: n, x: n.x, y: n.y }; return; }
  }
  if (partner && partner.map === cur.id) {
    const p = partner, inB = p.hit && wx >= p.hit[0] && wx <= p.hit[0] + p.hit[2] && wy >= p.hit[1] && wy <= p.hit[1] + p.hit[3];
    if (inB || (Math.abs(wx - p.sx) < 44 && wy > p.sy - HEAD && wy < p.sy + 14)) { openParty(); return; }
  }
  if (cur.mobs) {
    for (const d of DROPS) if (Math.hypot(wx - d.x, wy - (d.y - 8)) < 18) { me.target = { kind: 'drop', ref: d, x: d.x, y: d.y }; return; }
    for (const m of MOBS) if (!m.dead && Math.abs(wx - m.x) < 44 && wy > m.y - 84 && wy < m.y + 14) { me.target = { kind: 'mob', ref: m, x: m.x, y: m.y }; return; }
  }
  me.target = null; me.tx = clamp(wx, 20, cur.W - 20); me.ty = clamp(wy, 30, cur.H - 12);
});

/* ---------- 창 ---------- */
function openDlg(title, html, onBind) { $('dtitle').textContent = title; $('dbody').innerHTML = html; $('dlg').hidden = false; if (onBind) onBind($('dbody')); }
function closeDlg() { $('dlg').hidden = true; $('dbody').innerHTML = ''; dlgKind = ''; }
let dlgKind = '';
$('dx').onclick = closeDlg;
function openNPC(n) {
  if (n.vend) return openShop(n.vend);
  ({ guide: openGuide, bank: openBank, smith: openSmith, hat: openHat, board: openBoard, book: openLedger, flag: openFlag, garden: openGarden })[n.id]();
}
function barHTML(cls, f) { return `<div class="bar ${cls}"><i style="width:${clamp(f, 0, 1) * 100}%"></i></div>`; }
function exNote() { return SUM.sample ? '<p class="note" style="color:#b0603a;margin-top:6px">숫자는 예시예요. 가계부 앱 게임모드에서는 실제 숫자가 나와요.</p>' : ''; }
function openShop(c) {
  const L = SUM.live || {}, f = L.budget > 0 ? c.amt / L.budget : 0;
  dlgKind = 'shop';
  openDlg(c.name + ' 노점', `<p>이번 달 <b>${esc(c.name)}</b>에 쓴 돈</p><p style="font-size:20px;font-weight:700;margin:4px 0">${won(c.amt)}원</p>${barHTML('wt', f)}<p class="note" style="margin-top:4px">카드 예산 ${won(L.budget)}원 중 ${Math.round(f * 100)}%</p>${exNote()}<div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn" id="tobook">장부에서 기록 보기</button></div>`, b => { b.querySelector('#tobook').onclick = toBook; });
}
function openLedger() {
  const L = SUM.live || {}, pays = SUM.pays || [];
  dlgKind = 'ledger';
  const pr = pays.map(x => { const l = x.budget - x.used; return `<div class="li"><div class="nm">${esc(x.name.replace(/\s*결제\s*계좌$/, ''))}<small>${won(x.used)} / ${won(x.budget)}</small></div><b style="color:${l < 0 ? '#c4524c' : '#2f63b5'}">${won(l)}원</b></div>`; }).join('');
  openDlg('장부 서기 · ' + (+((SUM.month || '').slice(5)) || '') + '월 예산', `<p class="mut">이번 달 남은 예산</p><p style="font-size:22px;font-weight:700;margin:2px 0 4px">${won(L.left)}원</p>${barHTML('hp', L.budget > 0 ? L.left / L.budget : 0)}<p class="note" style="margin:4px 0 8px">${won(L.spent)} / ${won(L.budget)} · 오늘 쓸 수 있는 돈 ${won(L.perDay)}원 · ${L.dLeft || 0}일 남음</p><div class="list">${pr}</div>${SUM.rv ? `<p class="note" style="margin-top:6px;color:#b0603a">검토 필요 ${SUM.rv}건 · 장부에서 카테고리를 확인해 주세요</p>` : ''}${exNote()}${SUM.smsOnly ? '<p class="note" style="margin-top:6px">보기 전용 기기라서 카드 승인 문자 붙여넣기만 가계부에 저장돼요.</p>' : ''}<div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn${SUM.smsOnly ? ' pr' : ''}" id="lsms">문자 붙여넣기</button>${SUM.smsOnly ? '' : '<button class="btn" id="ladd">기록하기</button>'}<span class="sp"></span><button class="btn${SUM.smsOnly ? '' : ' pr'}" id="tobook">장부 열기</button></div>`, b => { b.querySelector('#tobook').onclick = toBook; b.querySelector('#lsms').onclick = openSms; const ad = b.querySelector('#ladd'); if (ad) ad.onclick = openAdd; });
}

/* ---------- 장부에 넣기: 게임은 글자만 모아 가계부에 넘기고, 저장은 가계부가 검사해서 한다 ---------- */
let ledWait = false;
function ledSend(msg) {
  const r = $('lres');
  if (!(linked && window.parent !== window)) { if (r) { r.textContent = '따로 연 게임이라 장부가 없어요. 가계부 앱 게임모드에서 쓰면 바로 기록돼요.'; r.className = 'note no'; } return; }
  if (ledWait) return; ledWait = true; if (r) { r.textContent = '가계부에 넣는 중…'; r.className = 'note'; }
  window.parent.postMessage(Object.assign({ who }, msg), '*');
  setTimeout(() => { if (ledWait) { ledWait = false; const q = $('lres'); if (q) { q.textContent = '가계부가 답하지 않아요. 다시 눌러 주세요'; q.className = 'note no'; } } }, 6000);
}
function ledRes(d) {
  ledWait = false; const r = $('lres');
  if (!r) { toast(d.msg || ''); return; }
  r.textContent = d.msg || ''; r.className = 'note ' + (d.ok ? 'ok' : 'no');
  if (d.ok) { const t = $('lsmst'); if (t) t.value = ''; const a = $('lamt'); if (a) { a.value = ''; $('lmemo').value = ''; } sys(d.msg); }
}
function openSms() {
  dlgKind = 'sms';
  openDlg('장부 서기 · 문자 붙여넣기', `<p class="note" style="margin-bottom:6px">카드 승인 문자나 바우처 문자를 복사해 붙여넣으세요. 여러 개를 한 번에 넣어도 돼요. 바로 집계되고 '검토' 표시가 붙어요. 같은 문자는 한 번만 들어가요.</p>
  <textarea id="lsmst" class="f" rows="7" placeholder="KB국민카드4379승인&#10;2,800원 일시불&#10;12/29 18:34&#10;가맹점 이름"></textarea>
  <p id="lres" class="note" role="status" style="min-height:1.5em;margin-top:4px"></p>${exNote()}
  <div class="row"><button class="btn" id="lback">돌아가기</button><span class="sp"></span><button class="btn pr" id="lgo">기록하기</button></div>`, b => {
    b.querySelector('#lback').onclick = openLedger;
    b.querySelector('#lgo').onclick = () => { const t = $('lsmst').value.trim(); if (!t) { $('lres').textContent = '붙여넣은 문자가 없어요'; return; } ledSend({ type: 'fog:sms', text: t.slice(0, 20000) }); };
    setTimeout(() => $('lsmst') && $('lsmst').focus(), 60);
  });
}
function openAdd() {
  dlgKind = 'add';
  const cats = SUM.fcats || [], pays = SUM.fpays || [], o = a => a.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');
  openDlg('장부 서기 · 새 기록', `<div class="grid2"><label class="fl">날짜<input id="ldate" class="f" type="date" value="${esc(SUM.at || today())}"></label><label class="fl">금액 (원)<input id="lamt" class="f" inputmode="numeric" placeholder="0"></label>
  <label class="fl">대분류<select id="lcat" class="f">${o(cats)}</select></label><label class="fl">소분류<select id="lsub" class="f"></select></label>
  <label class="fl">결제수단<select id="lpay" class="f">${o(pays)}</select></label><label class="fl">할부<select id="linst" class="f"><option value="1">일시불</option>${[2, 3, 4, 5, 6, 10, 12, 24].map(n => `<option value="${n}">${n}개월</option>`).join('')}</select></label></div>
  <label class="fl">내용<input id="lmemo" class="f" maxlength="40" placeholder="예: 투썸 커피"></label>
  <p id="lres" class="note" role="status" style="min-height:1.5em;margin-top:4px"></p>${exNote()}
  <div class="row"><button class="btn" id="lback">돌아가기</button><span class="sp"></span><button class="btn pr" id="lgo">기록하기</button></div>`, b => {
    const subs = () => { const c = cats.find(x => x.id === $('lcat').value); $('lsub').innerHTML = '<option value="">선택 안 함</option>' + o((c && c.subs) || []); };
    b.querySelector('#lcat').onchange = subs; subs();
    b.querySelector('#lback').onclick = openLedger;
    b.querySelector('#lgo').onclick = () => { const amt = +String($('lamt').value).replace(/[^\d-]/g, ''); if (!amt) { $('lres').textContent = '금액을 적어 주세요'; return; } ledSend({ type: 'fog:add', rec: { d: $('ldate').value, amt, cat: $('lcat').value, sub: $('lsub').value, pay: $('lpay').value, inst: +$('linst').value, memo: $('lmemo').value.trim() } }); };
  });
}
function toBook() { if (linked && window.parent !== window) { window.parent.postMessage({ type: 'fog:nav', tab: 'rec' }, '*'); closeDlg(); } else toast('따로 연 게임이라 장부가 없어요. 가계부 앱 게임모드에서 열려요.'); }
function openBank() {
  const A = SUM.assets || {}, at = (A.bank || 0) + (A.save || 0) + (A.other || 0), dt = (A.card || 0) + (A.loan || 0) + (A.borrow || 0);
  const debts = (SUM.debts || []).map(d => `<div class="li"><div class="nm">${esc(d.name)}<small>${d.now < d.max ? '갚은 비율 ' + Math.round((1 - d.now / d.max) * 100) + '%' : '아직 그대로'}</small></div><div style="width:90px">${barHTML('wt', d.max ? d.now / d.max : 0)}</div><b style="width:52px;text-align:right">${man(d.now)}</b></div>`).join('');
  dlgKind = 'bank';
  openDlg('보관소 · 가계 자산', `<p class="mut">순자산</p><p style="font-size:22px;font-weight:700;margin:2px 0">${won(A.net)}원</p><p class="note">자산 ${man(at)} − 빚 ${man(dt)}</p>
  <div class="grid2" style="margin:8px 0"><div class="li"><div class="nm">입출금</div><b>${man(A.bank)}</b></div><div class="li"><div class="nm">카드값</div><b>${man(A.card)}</b></div><div class="li"><div class="nm">저축·청약</div><b>${man(A.save)}</b></div><div class="li"><div class="nm">대출</div><b>${man(A.loan)}</b></div><div class="li"><div class="nm">보증금·기타</div><b>${man(A.other)}</b></div><div class="li"><div class="nm">빌린 돈</div><b>${man(A.borrow)}</b></div></div>
  <p class="mut" style="margin-bottom:4px">빚 목록</p><div class="list">${debts || '<p class="note">빚이 없어요.</p>'}</div>${exNote()}`);
}
function today() { return day(); }
function openGuide() {
  const a = P.att, done = a.last === today(), pt = P.inv.petal || 0;
  dlgKind = 'guide';
  openDlg('안내원 루미', `<p>어서 오세요, ${esc(WHO[who].name)} 님!</p>
  <div class="li" style="margin-top:8px"><div class="nm">오늘의 출석<small>연속 ${a.streak}일 · 모두 ${a.days}일</small></div><button class="btn pr" id="att" ${done ? 'disabled' : ''}>${done ? '받았어요' : '출석 받기'}</button></div>
  <p class="note" style="margin:6px 0">출석하면 코인과 재료를 줘요. ${esc(WHO[other()].name)} 님도 오늘 들어왔으면 <b>함께 출석</b> 보너스(별 조각)를 더 줘요. 이번 달 예산을 잘 지키는 중이면(울타리 100%) 코인이 2배예요.</p>
  <div class="li"><div class="nm">벚꽃잎 바꾸기<small>벚꽃 거리·정원에 떨어진 꽃잎을 주워 오세요 (가진 꽃잎 ${pt}장)</small></div><button class="btn" id="px1" ${pt >= 10 ? '' : 'disabled'}>10장 → 40코인</button></div>
  <div class="li"><div class="nm">꽃잎 별<small>꽃잎 30장을 별 조각 1개로 바꿔요</small></div><button class="btn" id="px2" ${pt >= 30 ? '' : 'disabled'}>바꾸기</button></div>`, b => {
    b.querySelector('#att').onclick = attend;
    b.querySelector('#px1').onclick = () => { P.inv.petal -= 10; P.coin += 40; saveProg(); paintInfo(); sys('꽃잎 10장을 40코인으로 바꿨어요.'); openGuide(); };
    b.querySelector('#px2').onclick = () => { P.inv.petal -= 30; P.inv.star = (P.inv.star || 0) + 1; saveProg(); paintInfo(); sys('꽃잎 30장을 별 조각 1개로 바꿨어요.'); openGuide(); };
  });
}
function attend() {
  const a = P.att, t = today(); if (a.last === t) return;
  const y = day(now() - 86400000);
  a.streak = a.last === y ? a.streak + 1 : 1; a.days++; a.last = t;
  const good = (SUM.fence ?? 1) >= 1;
  let coin = Math.round((30 + Math.min(a.streak, 10) * 5) * (1 + P.st.vit * .05) * (good ? 2 : 1));
  const mats = ['cloth', 'thread'][Math.floor(Math.random() * 2)];
  P.coin += coin; P.inv[mats] = (P.inv[mats] || 0) + 2;
  P.jexp = (P.jexp || 0) + 1; if (P.jexp >= 1) { P.jlv++; P.jexp = 0; }
  const both = partner && !partner.sample && partner.seen && day(partner.seen) === t;
  if (both) P.inv.star = (P.inv.star || 0) + 1;
  saveProg(); paintInfo(); fxEmo(me, 'spark');
  sys(`출석 완료! 코인 +${coin}${good ? ' (예산 지키는 중 2배)' : ''}, ${ITEM[mats]} +2, Job Lv ${P.jlv}${both ? ' · 함께 출석 보너스 별 조각 +1' : ''}`);
  openGuide();
}
const REF = [100, 100, 100, 100, 80, 60, 50, 35, 25, 15];
function refCost(n) { return { coin: 20 * (n + 1), star: n >= 4 ? 1 : 0 }; }
function openSmith() {
  dlgKind = 'smith';
  const hatName = (Spr.HATS.find(h => h.id === P.look.hat) || {}).name || '없음';
  const wName = ['heavy', 'tower'].includes(Spr.norm(P.look).outfit) ? '로드 블레이드' : '기사 검';
  const row = (k, nm) => { const n = P.ref[k], c = refCost(n), rate = n >= 10 ? 0 : Math.min(100, REF[n] + P.st.int * .5); const can = n < 10 && P.coin >= c.coin && (P.inv.star || 0) >= c.star && !(k === 'h' && P.look.hat === 'none'); return `<div class="li"><div class="nm"><b>+${n}</b> ${esc(nm)}<small>${n >= 10 ? '최고 단계예요' : `성공 ${Math.round(rate)}% · 코인 ${c.coin}${c.star ? ' · 별 조각 ' + c.star : ''}`}</small></div><button class="btn pr" data-ref="${k}" ${can ? '' : 'disabled'}>제련</button></div>`; };
  openDlg('대장장이 볼트 · 제련', `<p class="note" style="margin-bottom:6px">+4까지는 항상 성공해요. 그 위로는 실패하면 재료가 사라지고 한 단계 내려가요(+4 아래로는 안 내려가요). 무기 제련은 정원 사냥 공격력이 세져요. 무기 단계는 이름 앞에 +로 보여요.</p><div class="list">${row('w', wName + ' (' + chName(P.look) + ')')}${row('h', hatName)}</div><p class="note" style="margin-top:6px">가진 것: 코인 ${P.coin} · 별 조각 ${P.inv.star || 0}</p><div id="anvil" style="height:28px;margin-top:6px;text-align:center;font-weight:700"></div>`, b => {
    b.querySelectorAll('[data-ref]').forEach(btn => btn.onclick = () => refine(btn.dataset.ref));
  });
}
let refining = false;
function refine(k) {
  if (refining) return;
  const n = P.ref[k], c = refCost(n), rate = Math.min(100, REF[n] + P.st.int * .5);
  if (P.coin < c.coin || (P.inv.star || 0) < c.star) return;
  P.coin -= c.coin; P.inv.star = (P.inv.star || 0) - c.star; refining = true;
  const an = $('anvil'); let i = 0; const hits = ['깡!', '깡! 깡!', '깡! 깡! 깡!'];
  const iv = setInterval(() => { if (an) an.textContent = hits[i] || ''; i++; if (i > 3) { clearInterval(iv); done(); } }, 380);
  function done() {
    refining = false;
    const ok = Math.random() * 100 < rate;
    if (ok) { P.ref[k] = n + 1; fxEmo(me, 'spark'); sys(`제련 성공! +${n + 1}`); }
    else { P.ref[k] = Math.max(4, n - 1); if (P.ref[k] > n) P.ref[k] = n; fxEmo(me, 'sweat'); sys(`제련 실패… +${P.ref[k]}`); }
    saveProg(); paintInfo();
    if (dlgKind === 'smith') { openSmith(); const a = $('anvil'); if (a) { a.textContent = ok ? '성공! +' + P.ref[k] : '아… 실패'; a.style.color = ok ? '#2f8a3a' : '#c4524c'; } }
  }
}
function hatCanvas(id) { const c = Spr.hatIcon(id, 64, 48); c.className = 'hico'; return c; }
function openHat() {
  dlgKind = 'hat';
  const list = Spr.HATS.filter(h => h.id !== 'none' && h.price >= 0);
  openDlg('장식 가게', `<p class="note" style="margin-bottom:6px">코인은 벚꽃 정원의 솜뭉치·버섯돌이를 잡거나 출석하면 모여요. 산 장식은 꾸미기에서 바꿔 쓸 수 있어요. (가진 코인 ${P.coin})</p><div class="list">${list.map(h => { const own = P.hats.includes(h.id); return `<div class="li"><span data-h="${h.id}"></span><div class="nm">${h.name}<small>${own ? '가지고 있어요' : h.price + ' 코인'}</small></div>${own ? `<button class="btn" data-wear="${h.id}">쓰기</button>` : `<button class="btn pr" data-buy="${h.id}" ${P.coin >= h.price ? '' : 'disabled'}>사기</button>`}</div>`; }).join('')}</div><p class="note" style="margin-top:6px">벚꽃 브로치는 팔지 않아요. 우리 화단이 활짝 피면 둘 다 받아요.</p>`, b => {
    b.querySelectorAll('[data-h]').forEach(el => el.replaceWith(hatCanvas(el.dataset.h)));
    b.querySelectorAll('[data-buy]').forEach(btn => btn.onclick = () => { const h = Spr.HATS.find(x => x.id === btn.dataset.buy); if (P.coin < h.price) return; P.coin -= h.price; P.hats.push(h.id); P.look.hat = h.id; saveProg(); paintInfo(); sys(h.name + '을(를) 샀어요.'); openHat(); });
    b.querySelectorAll('[data-wear]').forEach(btn => btn.onclick = () => { P.look.hat = btn.dataset.wear; saveProg(); toast('머리장식을 바꿨어요'); });
  });
}
function openBoard() { setTab('note'); $('chatb').hidden = false; openParty(); }
function openStat() {
  dlgKind = 'stat';
  const st = P.st, rows = [['str', 'STR', '공격력 +2'], ['agi', 'AGI', '공격 속도'], ['vit', 'VIT', '출석 코인 +5%'], ['int', 'INT', '제련 성공 +0.5%'], ['dex', 'DEX', '치명타 +1%'], ['luk', 'LUK', '드롭률 +2%']];
  const atk = 6 + st.str * 2 + P.ref.w * 3;
  openDlg('스테이터스', `<div class="stat">${rows.map(([k, n, d]) => `<b>${n}</b><span>${st[k]}</span><button class="plus" data-st="${k}" ${P.sp > 0 && st[k] < 99 ? '' : 'disabled'}>▶</button><span class="mut" style="font-size:11px">${d}</span>`).join('')}</div>
  <div class="grid2" style="margin-top:8px"><div class="li"><div class="nm">공격력</div><b>${atk}</b></div><div class="li"><div class="nm">남은 포인트</div><b>${P.sp}</b></div><div class="li"><div class="nm">Base Lv</div><b>${P.lv}</b></div><div class="li"><div class="nm">Job Lv</div><b>${P.jlv}</b></div></div><p class="note" style="margin-top:6px">레벨이 오를 때마다 포인트 3개를 받아요. Job Lv은 출석할 때마다 1씩 올라요.</p>`, b => {
    b.querySelectorAll('[data-st]').forEach(btn => btn.onclick = () => { if (P.sp <= 0) return; P.st[btn.dataset.st]++; P.sp--; saveProg(); openStat(); paintInfo(); });
  });
}
function openInv() {
  dlgKind = 'inv';
  const items = Object.keys(ITEM).map(k => `<div class="li"><div class="nm">${ITEM[k]}<small>${{ cloth: '솜뭉치가 떨어뜨려요', thread: '버섯돌이가 떨어뜨려요', star: '제련 +5부터 필요해요', apple: '먹으면 기분이 좋아져요' }[k]}</small></div><b>${P.inv[k] || 0}</b>${k === 'apple' ? `<button class="btn" id="eat" ${(P.inv.apple || 0) > 0 ? '' : 'disabled'}>먹기</button>` : ''}</div>`).join('');
  openDlg('아이템', `<div class="list">${items}</div><p class="note" style="margin-top:6px">코인 ${P.coin}</p>`, b => {
    const e = b.querySelector('#eat'); if (e) e.onclick = () => { P.inv.apple--; saveProg(); emote('heart'); openInv(); };
  });
}
/* 꾸미기: 혜린 님이 그린 머리 8 · 표정 8 · 의상 8 · 배색 8 · 장식 */
const PRESET = [
  ['경갑 기사', { hair: 'spiky', outfit: 'light', pal: '' }], ['중갑 기사', { hair: 'sidepart', outfit: 'heavy', pal: '' }], ['성기사', { hair: 'long', outfit: 'tower', pal: '' }],
  ['흑기사', { hair: 'cropped', outfit: 'heavy', pal: 'charcoal' }], ['장미 기사', { hair: 'pony', outfit: 'tower', pal: 'burgundy' }], ['숲의 정찰병', { hair: 'swept', outfit: 'scout', pal: 'forest' }],
  ['푸른 방랑자', { hair: 'wavy', outfit: 'coat', pal: 'navy' }], ['모래 여행자', { hair: 'bob', outfit: 'robed', pal: 'sand' }]];
let lookTab = 'hair', tryHat = '';
function lookCanvas(look, dir, w, h, s, flip) { const c = document.createElement('canvas'); c.width = w; c.height = h; const draw = () => { const x = c.getContext('2d'); x.clearRect(0, 0, w, h); Spr.draw(x, '', dir, w / 2, h - 4, { look, s, flip }); }; draw(); Spr.need(Spr.norm(look).outfit).then(draw); return c; }
function chCard(i, on) { return `<button class="chc" data-pick="${i}" aria-pressed="${on}"><span data-pv="${i}"></span><b>${PRESET[i][0]}</b></button>`; }
function openLook() {
  dlgKind = 'look';
  const L = Object.assign(P.look, Spr.norm(P.look));
  const tryH = tryHat && !P.hats.includes(tryHat) ? Spr.HATS.find(h => h.id === tryHat) : null;
  if (lookTab !== 'acc') tryHat = '';
  const hats = Spr.HATS.filter(h => P.hats.includes(h.id));
  const cards = (k, arr, pv) => `<div class="chg sm">${arr.map(([v, n]) => `<button class="chc" data-k="${k}" data-v="${v}" aria-pressed="${L[k] === v}"><span data-${pv}="${v}"></span><small>${n}</small></button>`).join('')}</div>`;
  const sw = pal => `<div class="sw2"><button data-k="hc" data-v="" aria-pressed="${!L.hc}" class="org" aria-label="원래 색">원래</button>${pal.map(c => `<button data-k="hc" data-v="${c}" aria-pressed="${L.hc === c}" style="background:${c}" aria-label="머리색"></button>`).join('')}</div>`;
  const tabs = [['hair', '머리'], ['face', '표정'], ['wear', '의상'], ['color', '배색'], ['acc', '장식']];
  const body = lookTab === 'hair' ? `<p class="lab">머리 모양</p>${cards('hair', Spr.HAIRS, 'hairpv')}<p class="lab">머리색</p>${sw(Spr.PAL.hair)}`
    : lookTab === 'face' ? `<p class="lab">기본 표정 · 감정표현을 누르면 잠깐 다른 표정이 돼요</p>${cards('expr', Spr.EXPR, 'expv')}`
    : lookTab === 'wear' ? `<p class="lab">의상</p>${cards('outfit', Spr.OUTF, 'bodypv')}`
    : lookTab === 'color' ? `<p class="lab">옷 배색 (밝은색 · 주색 · 어두운색)</p><div class="pals">${Spr.PALS.map(([v, n, c]) => `<button class="palb" data-k="pal" data-v="${v}" aria-pressed="${L.pal === v}"><i style="background:linear-gradient(90deg,${c[0]} 0 33%,${c[1]} 33% 67%,${c[2]} 67%)"></i><small>${n}</small></button>`).join('')}</div>`
    : `<p class="lab">머리장식 (가진 것 ${hats.length - 1}개 · 모두 ${Spr.HATS.length - 1}개) · 안 가진 것도 눌러서 미리 써 볼 수 있어요</p>${tryH ? `<div class="li" style="margin-bottom:6px"><div class="nm">${esc(tryH.name)} 미리 보는 중<small>${tryH.price < 0 ? '우리 화단이 활짝 피면 받아요' : tryH.price + ' 코인 · 가진 코인 ' + P.coin}</small></div>${tryH.price < 0 ? '' : `<button class="btn pr" id="buyh" ${P.coin >= tryH.price ? '' : 'disabled'}>사서 쓰기</button>`}</div>` : ''}<div class="hatg">${Spr.HATS.map(h => { const own = P.hats.includes(h.id); return `<button class="hatb" ${own ? `data-k="hat" data-v="${h.id}"` : `data-try="${h.id}"`} aria-pressed="${own ? L.hat === h.id && !tryH : tryH === h}" style="${own ? '' : 'opacity:.72'}"><span data-hi="${h.id}"></span><small>${esc(h.name)}${own ? '' : `<br>${h.price < 0 ? '보상' : h.price + '코인'}`}</small></button>`; }).join('')}</div>`;
  openDlg('꾸미기', `<div class="pv"><canvas id="pv" width="150" height="200"></canvas><div style="flex:1;min-width:0"><p class="lab" style="margin-top:0">추천 조합</p><div class="chips">${PRESET.map(([n], i) => `<button class="chip" data-pre="${i}">${n}</button>`).join('')}<button class="chip pr" id="rnd">랜덤</button></div>
    <p class="note" style="margin-top:6px">${esc(chName(L))} · 바꾸면 ${esc(WHO[other()].name)} 님 기기에서도 이 모습으로 보여요${dbOK ? '' : ' (같이 하기가 연결되면)'}.</p></div></div>
    <div class="tabs2">${tabs.map(([k, n]) => `<button data-tab2="${k}" aria-selected="${lookTab === k}">${n}</button>`).join('')}</div><div class="lookb">${body}</div>`, b => {
    let rot = 0; const pv = b.querySelector('#pv').getContext('2d');
    const view = () => Object.assign({}, L, { hat: tryH ? tryH.id : L.hat });
    const draw = () => { pv.clearRect(0, 0, 150, 200); Spr.draw(pv, '', [0, 2, 1, 2][rot], 75, 194, { s: .52, flip: rot === 3, look: view(), walk: true, ph: performance.now() / 1000 * 9 }); };
    Spr.need(L.outfit).then(draw);
    const iv = setInterval(() => { if (dlgKind !== 'look') return clearInterval(iv); draw(); }, 90);
    const iv2 = setInterval(() => { if (dlgKind !== 'look') return clearInterval(iv2); rot = (rot + 1) % 4; }, 1600);
    const done = () => { P.picked = true; saveProgSoft(); paintInfo(); openLook(); };
    b.querySelectorAll('[data-tab2]').forEach(x => x.onclick = () => { lookTab = x.dataset.tab2; openLook(); });
    b.querySelectorAll('[data-try]').forEach(x => x.onclick = () => { tryHat = x.dataset.try; openLook(); });
    const bh = b.querySelector('#buyh'); if (bh) bh.onclick = () => { if (P.coin < tryH.price) return; P.coin -= tryH.price; P.hats.push(tryH.id); L.hat = tryH.id; tryHat = ''; saveProg(); paintInfo(); sys(tryH.name + '을(를) 사서 썼어요.'); openLook(); };
    b.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { tryHat = ''; L[x.dataset.k] = x.dataset.v; done(); });
    b.querySelectorAll('[data-pre]').forEach(x => x.onclick = () => { Object.assign(L, PRESET[+x.dataset.pre][1]); done(); });
    b.querySelector('#rnd').onclick = () => { const pick = a => a[Math.random() * a.length | 0]; L.hair = pick(Spr.HAIRS)[0]; L.outfit = pick(Spr.OUTF)[0]; L.pal = pick(Spr.PALS)[0]; L.hc = pick(['', '', '', ...Spr.PAL.hair]); L.hat = pick(P.hats); done(); };
    b.querySelectorAll('[data-hi]').forEach(el => el.replaceWith(hatCanvas(el.dataset.hi)));
    b.querySelectorAll('[data-hairpv]').forEach(el => { const c = Spr.face(Object.assign({}, L, { hair: el.dataset.hairpv, hat: 'none' }), 56); c.className = 'fpv'; el.replaceWith(c); });
    b.querySelectorAll('[data-expv]').forEach(el => { const c = Spr.face(Object.assign({}, L, { expr: el.dataset.expv, hat: 'none' }), 56); c.className = 'fpv'; el.replaceWith(c); });
    b.querySelectorAll('[data-bodypv]').forEach(el => el.replaceWith(lookCanvas(Object.assign({}, L, { outfit: el.dataset.bodypv }), 0, 64, 92, .3)));
  });
}
function openParty() {
  dlgKind = 'party';
  const p = partner, nm = WHO[other()].name;
  const st = !p ? '아직 들어온 적이 없어요' : p.sample ? '예시 캐릭터예요' : (!p.seen || now() - p.seen > 150000) ? '쉬는 중 · 마지막 접속 ' + ago(p.seen) : '지금 접속 중' + (p.map !== cur.id ? ' (' + (MAPS[p.map] ? MAPS[p.map].name : '') + ')' : '');
  const mine = notes.slice(-30);
  openDlg('파티 · 우리집', `<div class="li"><img class="face" src="${Spr.face(p ? lookOf(p) : WHO[other()].look, 64).toDataURL()}" alt=""><div class="nm"><b>${esc(nm)}</b><small>${esc(st)}</small><small>${p ? 'Lv ' + (p.lv || 1) + ' · Job Lv ' + (p.jlv || 1) : ''}</small></div><button class="btn" id="pheart">하트 보내기</button></div>
  <p class="mut" style="margin:8px 0 4px">쪽지 (실시간이 아니어도 다음에 들어오면 보여요)</p>
  <div class="list" style="max-height:200px;overflow:auto">${mine.length ? mine.map(n => `<div class="li" style="align-items:flex-start"><div class="nm"><b style="color:${n.from === 'w' ? '#b8396a' : '#2f63b5'}">${esc(WHO[n.from].name)}</b> ${esc(n.text)}<small>${hhmm(n.at)}</small></div></div>`).join('') : '<p class="note">아직 쪽지가 없어요. 아래 채팅창에 쓰면 말풍선과 쪽지로 남아요.</p>'}</div>
  ${dbOK ? '' : `<p class="note" style="margin-top:8px;color:#b0603a">지금은 이 기기에만 저장돼요. 같이 하려면 이 화면을 ${esc(nm)} 님에게 <b>편집할 수 있게</b> 공유해 주세요. 그러면 서로의 캐릭터와 쪽지가 보여요.</p>`}`, b => {
    b.querySelector('#pheart').onclick = () => { emote('heart'); send('♥'); };
  });
  markRead();
}
function openHelp() {
  dlgKind = 'help';
  openDlg('안내', `<div class="note" style="line-height:1.7">
  <p><b>움직이기</b> 바닥을 누르면 그 자리로 걸어가요. 화면 아무 데나 누른 채 끌면 동그란 조이스틱이 나오고, 끄는 쪽으로 계속 걸어요(많이 끌수록 빨라요). 손을 떼면 멈춰요. 사람이나 말풍선을 누르면 다가가서 말을 걸어요.</p>
  <p><b>HP</b> 이번 달 남은 카드 예산 · <b>SP</b> 오늘 쓸 수 있는 돈 · <b>무게</b> 예산을 쓴 비율 (90% 넘으면 걸음이 느려져요)</p>
  <p><b>성문 광장</b> 안내원(출석·꽃잎 바꾸기), 보관소(가계 자산), 장부 서기, 대장장이(제련), 장식 가게, 쪽지 게시판이 있어요.</p>
  <p><b>우리집 깃발</b> 이번 달 예산 상태에 따라 색이 바뀌어요. 초록은 여유, 노랑은 조심, 빨강은 초과예요.</p>
  <p><b>우리 화단</b> 둘이 같은 날 물을 주면 꽃이 한 단계 자라요. 다섯 단계가 되면 활짝 피어 둘 다 코인과 벚꽃 브로치를 받아요.</p>
  <p><b>벚꽃 거리</b> 노점 상인들이 카테고리별로 이번 달 쓴 돈을 보여 줘요. 떨어지는 벚꽃잎은 가까이 가면 저절로 주워요.</p>
  <p><b>벚꽃 데이트</b> 벚꽃나무 아래에 ${esc(WHO[other()].name)} 님 캐릭터와 같이 있으면 하루 한 번 하트와 경험치를 받아요. 상대가 쉬는 중이어도 그 자리에 앉아 있으니 옆에 가면 돼요.</p>
  <p><b>벚꽃 정원</b> 솜뭉치·버섯돌이를 눌러서 잡으면 코인·재료가 나와요. 가끔 반짝 솜뭉치도 나와요.</p>
  <p><b>같이 하기</b> 채팅창에 쓰면 말풍선과 쪽지로 남아서 상대가 나중에 들어와도 보여요. 고른 캐릭터와 장식도 서로의 기기에 보여요.</p>
  <p><b>장부 서기</b> 카드 승인 문자를 붙여넣거나 새 기록을 넣을 수 있어요. 게임은 새 기록 추가만 하고, 기존 기록을 고치거나 지우는 건 가계부에서만 해요.</p></div>`);
}
function openMap() {
  dlgKind = 'map';
  const rows = [['gate', '성문 광장', '안내원·보관소·장부·대장장이·우리 화단'], ['avenue', '벚꽃 거리', '카테고리 노점 · 벚꽃 데이트'], ['garden', '벚꽃 정원', '솜뭉치·버섯돌이 사냥 · 벚꽃잎']];
  openDlg('맵', `<div class="list">${rows.map(([k, n, d]) => `<div class="li"><div class="nm">${n}<small>${d}</small></div><button class="btn" data-w="${k}" ${cur.id === k ? 'disabled' : ''}>이동</button></div>`).join('')}</div>`, b => b.querySelectorAll('[data-w]').forEach(x => x.onclick = () => { warp(x.dataset.w); closeDlg(); }));
}
function openOpt() {
  dlgKind = 'opt';
  openDlg('옵션', `<div class="li"><div class="nm">이 기기 캐릭터<small>지금: ${esc(WHO[who].name)}</small></div><button class="btn" id="sw">바꾸기</button></div><p class="note" style="margin-top:6px">${dbOK ? '같이 하기 연결됨' : '같이 하기 연결 안 됨 (이 기기에만 저장)'}</p>`, b => { b.querySelector('#sw').onclick = () => { ls.set('ro_who', null); location.reload(); }; });
}
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (!o) return;
  ({ stat: openStat, inv: openInv, look: openLook, party: openParty, ledger: openLedger, map: openMap, help: openHelp, opt: openOpt })[o.dataset.open]();
});
document.querySelectorAll('[data-fold]').forEach(b => b.onclick = () => { const k = b.dataset.fold, el = $(k === 'info' ? 'infob' : 'chatb'); el.hidden = !el.hidden; if (k === 'info') $('menu').hidden = el.hidden; b.textContent = el.hidden ? '+' : '–'; });
// 창 끌기
document.querySelectorAll('[data-drag]').forEach(h => {
  h.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const w = $(h.dataset.drag), r = w.getBoundingClientRect(); const ox = e.clientX - r.left, oy = e.clientY - r.top;
    w.style.transform = 'none'; w.style.left = r.left + 'px'; w.style.top = r.top + 'px'; w.style.right = 'auto'; w.style.bottom = 'auto';
    const mv = ev => { w.style.left = clamp(ev.clientX - ox, 0, innerWidth - 60) + 'px'; w.style.top = clamp(ev.clientY - oy, 0, innerHeight - 24) + 'px'; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
});

/* ---------- 채팅·이모티콘 ---------- */
let tab = 'all';
const SYS = [];
function sys(t) { SYS.push({ text: t, at: now() }); if (SYS.length > 40) SYS.shift(); paintLog(); }
function setTab(t) { tab = t; document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t))); paintLog(); if (t === 'note') markRead(); }
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => setTab(b.dataset.tab));
function paintLog() {
  const el = $('log'); const rows = [];
  if (tab !== 'sys') for (const n of notes) rows.push({ at: n.at, html: `<p><b class="${n.from}">${esc(WHO[n.from] ? WHO[n.from].name : '?')}</b> : ${esc(n.text)}<span class="t">${hhmm(n.at)}</span></p>` });
  if (tab !== 'note') for (const s of SYS) rows.push({ at: s.at, html: `<p class="sys">${esc(s.text)}</p>` });
  rows.sort((a, b) => a.at - b.at);
  const stick = el.scrollTop + el.clientHeight >= el.scrollHeight - 8;
  el.innerHTML = rows.map(r => r.html).join('') || '<p class="sys">채팅창에 쓰면 말풍선과 쪽지로 남아요.</p>';
  if (stick) el.scrollTop = el.scrollHeight;
}
function markRead() { lastRead = now(); ls.set('ro_read', lastRead); paintUnread(); }
function paintUnread() { const n = notes.filter(x => x.from === other() && x.at > lastRead).length; const u = $('unread'); u.hidden = !n; u.textContent = n; }
async function send(text) {
  text = text.trim().slice(0, 80); if (!text) return;
  me.msg = { text, at: now() };
  const n = { id: who + now().toString(36) + Math.random().toString(36).slice(2, 6), from: who, text, at: now() };
  if (dbOK) {
    try { await db.doc('notes/' + n.id).set(n); myRef.update({ msg: me.msg, seen: now() }).catch(() => {}); }
    catch (e) { toast('쪽지를 저장하지 못했어요'); }
  } else { notes.push(n); ls.set('ro_notes', notes.slice(-60)); paintLog(); }
  markRead();
}
$('form').addEventListener('submit', e => { e.preventDefault(); const i = $('msg'); send(i.value); i.value = ''; i.blur(); });
function emote(k) { me.emo = { k, at: now() }; fxEmo(me, k); if (dbOK) myRef.update({ emo: me.emo, seen: now() }).catch(() => {}); }
function buildEmo() {
  const box = $('emo');
  for (const [k, n] of EMOS) {
    const b = document.createElement('button'); b.type = 'button'; b.title = n; b.setAttribute('aria-label', n);
    const c = document.createElement('canvas'); c.width = 22; c.height = 22; const x = c.getContext('2d'); emoIcon(x, k, 11, 11, 1.6);
    b.appendChild(c); b.onclick = () => emote(k); box.appendChild(b);
  }
}


/* ---------- 캐릭터 고르기 (처음 한 번) ---------- */
function openPick() {
  dlgKind = 'pick';
  openDlg(WHO[who].name + ' 님, 캐릭터를 골라 주세요', `<p class="note" style="margin-bottom:6px">고른 모습이 ${esc(WHO[other()].name)} 님 기기에도 보여요. 다음 화면 꾸미기에서 머리·표정·의상·배색·장식을 더 바꿀 수 있어요.</p><div class="chg">${PRESET.map((_, i) => chCard(i, false)).join('')}</div>`, b => {
    b.querySelectorAll('[data-pv]').forEach(el => el.replaceWith(lookCanvas(Object.assign({ hat: 'none' }, PRESET[+el.dataset.pv][1]), 0, 76, 104, .34)));
    b.querySelectorAll('[data-pick]').forEach(x => x.onclick = () => { Object.assign(P.look, PRESET[+x.dataset.pick][1]); P.picked = true; saveProg(); paintInfo(); fxEmo(me, 'spark'); sys(chName(P.look) + '(으)로 시작해요! 꾸미기에서 머리·표정·의상·배색을 더 바꿀 수 있어요.'); lookTab = 'hair'; openLook(); });
  });
}
/* ---------- 벚꽃잎: 거리·정원에서 떨어지고, 가까이 가면 줍는다 ---------- */
const PET = [];
function stepPetals(dt) {
  if (cur.id === 'gate') return;
  const cam = [camX, camY, VW / Z, VH / Z];
  if (PET.length < 26 && Math.random() < dt * 3) PET.push({ x: cam[0] + Math.random() * cam[2], y: cam[1] - 20, z: 120 + Math.random() * 260, vx: 20 + Math.random() * 20, t: Math.random() * 6, land: false, born: now() });
  for (let i = PET.length - 1; i >= 0; i--) {
    const q = PET[i]; q.t += dt;
    if (!q.land) { q.y += 46 * dt; q.x += Math.sin(q.t * 2) * 18 * dt + q.vx * dt * .3; q.z -= 46 * dt; if (q.z <= 0) { q.land = true; q.lt = now(); } }
    else if (now() - q.lt > 25000) { PET.splice(i, 1); continue; }
    if (q.land && Math.hypot(q.x - me.x, q.y - me.y) < 70) { PET.splice(i, 1); P.inv.petal = (P.inv.petal || 0) + 1; fxText(q.x, q.y + 40, '+꽃잎', '#ffd0dc'); if (P.inv.petal % 10 === 0) sys('벚꽃잎 ' + P.inv.petal + '장 모았어요. 안내원 루미에게 코인으로 바꿀 수 있어요.'); saveProgSoft(); }
  }
}
let softT = 0; function saveProgSoft() { clearTimeout(softT); softT = setTimeout(saveProg, 1500); }
function drawPetals(sec, air) {
  if (cur.id === 'gate') return;
  for (const q of PET) {
    if (air === q.land) continue;
    const x = q.x, y = q.land ? q.y : q.y - q.z, r = q.t * 3;
    ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = '#f6b7c8'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffe3ea'; ctx.fillRect(-2, -1, 3, 2); ctx.restore();
  }
}
/* ---------- 벚꽃 데이트: 벚꽃나무 아래에 둘이 같이 있으면 하루 한 번 ---------- */
function checkDate() {
  if (!partner || partner.map !== cur.id || !cur.date || !cur.date.length || P.dateDay === today()) return;
  const near = cur.date.some(([x, y]) => Math.hypot(me.x - x, me.y - y) < 220);
  if (!near || Math.hypot(me.x - partner.sx, me.y - partner.sy) > 200) return;
  P.dateDay = today(); fxEmo(me, 'heart'); if (partner) fxEmo(partner, 'heart');
  for (let k = 0; k < 6; k++) setTimeout(() => fxText(me.x + (Math.random() * 80 - 40), me.y - 40, '♥', '#ff8fb0'), k * 160);
  P.coin += 30; gainExp(60);
  sys('벚꽃 데이트! ' + WHO[other()].name + ' 님과 벚꽃나무 아래에서 만났어요. 경험치 +60, 코인 +30' + (partner.sample ? ' (예시 상대)' : ''));
}
/* ---------- 우리 화단: 둘이 같은 날 물을 주면 자란다 ---------- */
function saveG() { ls.set('ro_garden', G); if (dbOK && gRef) gRef.set(G).catch(() => {}); }
function gardenLine() { if (!G) return ''; const t = today(), mine = G.water[who] === t, his = G.water[other()] === t; return G.stage >= 5 ? '활짝 피었어요! 눌러서 받기' : mine && his ? '오늘 둘 다 물 줬어요 ♥' : mine ? WHO[other()].name + ' 님 물 기다리는 중' : his ? WHO[other()].name + ' 님이 물 줬어요!' : '오늘 물 주기 ' + G.stage + '/5'; }
function paintGarden() { if (dlgKind === 'garden') openGarden(); }
function drawPlanter(n, sec) {
  const st = G ? Math.max(0, Math.min(5, G.stage | 0)) : 0, im = Spr.IMG['p_planter' + st] || Spr.IMG.p_planter, s = 1.05, w = im.width * s, h = im.height * s, x = n.x - w / 2, y = n.y - h;
  const wilt = (SUM.fence ?? 1) < .7;
  ctx.fillStyle = 'rgba(40,30,30,.2)'; ctx.beginPath(); ctx.ellipse(n.x, n.y - 4, w * .45, 12, 0, 0, Math.PI * 2); ctx.fill();
  // 단계마다 꽃송이가 하나씩 더 피어난 그림 (0단계는 잎만)
  ctx.save(); if (wilt) ctx.filter = 'saturate(.55) brightness(.94)'; ctx.drawImage(im, x, y, w, h); ctx.restore();
  if (st >= 5) for (let k = 0; k < 4; k++) { const a = sec * 2 + k * 1.6; ctx.fillStyle = 'rgba(255,240,180,.9)'; ctx.fillRect(n.x + Math.cos(a) * w * .4, y + 10 + Math.sin(a * 1.3) * 16, 3, 3); }
  if (G && G.water && G.water[who] === today()) { ctx.fillStyle = 'rgba(110,170,230,.55)'; for (let k = 0; k < 3; k++) ctx.fillRect(x + 40 + k * 50, y + h * .5 + Math.sin(sec * 3 + k) * 2, 5, 3); }
}
function openGarden() {
  dlgKind = 'garden'; if (!G) G = freshG();
  const t = today(), mine = G.water[who] === t, his = G.water[other()] === t, wilt = (SUM.fence ?? 1) < .7;
  const dots = [0, 1, 2, 3, 4].map(k => `<i style="flex:1;height:10px;border-radius:2px;background:${k < G.stage ? '#e88aa8' : '#e8ecf2'};border:1px solid #c4cfdd"></i>`).join('');
  openDlg('우리 화단', `<p class="note">둘이 <b>같은 날</b> 물을 주면 한 단계 자라요. 다섯 단계면 활짝 펴요.${dbOK ? '' : ' (지금은 같이 하기가 연결되지 않아 이 기기에만 저장돼요.)'}</p>
   <div style="display:flex;gap:4px;margin:8px 0">${dots}</div>
   <div class="grid2"><div class="li"><div class="nm">${esc(WHO[who].name)}<small>${mine ? '오늘 물 줬어요' : '아직이에요'}</small></div></div><div class="li"><div class="nm">${esc(WHO[other()].name)}<small>${his ? '오늘 물 줬어요' : '아직이에요'}</small></div></div></div>
   ${wilt ? '<p class="note" style="color:#b0603a;margin-top:6px">이번 달 예산이 빠듯해서(울타리 70% 아래) 꽃이 조금 시들해 보여요. 자라는 건 똑같아요.</p>' : ''}
   <div class="row" style="margin-top:8px"><span class="sp"></span>${G.stage >= 5 ? '<button class="btn pr" id="gharv">활짝 핀 꽃 받기</button>' : `<button class="btn pr" id="gwater" ${mine ? 'disabled' : ''}>${mine ? '물 줬어요' : '물 주기'}</button>`}</div>`, b => {
    const w = b.querySelector('#gwater'); if (w) w.onclick = water;
    const h = b.querySelector('#gharv'); if (h) h.onclick = harvest;
  });
}
function water() {
  const t = today(); if (G.water[who] === t) return;
  G.water[who] = t; gainExp(10); P.coin += 5;
  if (G.water[other()] === t && G.grew !== t && G.stage < 5) { G.stage++; G.grew = t; fxEmo(me, 'heart'); sys('둘이 함께 물을 줘서 화단이 자랐어요! (' + G.stage + '/5)'); }
  else sys('화단에 물을 줬어요. ' + WHO[other()].name + ' 님도 오늘 물을 주면 자라요.');
  saveG(); saveProg(); paintInfo(); openGarden();
}
function harvest() {
  if (G.stage < 5) return;
  const key = 'h' + (G.bloom || 0);
  if ((P.harv || '') === key) { toast('이번 꽃은 이미 받았어요'); return; }
  P.harv = key; P.coin += 150; P.inv.star = (P.inv.star || 0) + 1; if (!P.hats.includes('petal')) P.hats.push('petal');
  G.claim = G.claim || {}; G.claim[who] = key;
  if (G.claim[other()] === key || partner && partner.sample) { G.stage = 0; G.bloom = (G.bloom || 0) + 1; G.claim = {}; }
  fxPillar(me); sys('활짝 핀 꽃을 받았어요! 코인 +150, 별 조각 +1, 벚꽃 브로치');
  saveG(); saveProg(); paintInfo(); openGarden();
}
/* ---------- 우리집 깃발: 이번 달 예산 상태 ---------- */
function flagState() { const L = SUM.live || {}, f = SUM.fence ?? 1; if (L.left < 0) return ['#d9534f', '초과', '예산을 넘었어요']; if (f < .7) return ['#e0a12e', '조심', '쓰는 속도가 빨라요']; return ['#5aa05a', '여유', '예산을 잘 지키는 중']; }
function flagLine() { const [, k] = flagState(), L = SUM.live || {}; return '이번 달 ' + k + ' · 남은 ' + man(L.left); }
function drawFlag(n, sec) {
  const [col] = flagState(), x = n.x + 46, y = n.y - 250 + Math.sin(sec * 2) * 3;
  ctx.fillStyle = '#6b4a35'; ctx.fillRect(x - 2, y, 4, 54);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + 40 + Math.sin(sec * 4) * 3, y + 12); ctx.lineTo(x + 2, y + 24); ctx.fill();
  ctx.strokeStyle = 'rgba(30,20,20,.7)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function openFlag() {
  dlgKind = 'flag'; const [col, k, d] = flagState(), L = SUM.live || {};
  openDlg('우리집 깃발', `<div class="li"><span style="width:28px;height:20px;background:${col};clip-path:polygon(0 0,100% 50%,0 100%)"></span><div class="nm"><b>${k}</b><small>${d}</small></div></div>
  <p style="margin-top:8px">남은 예산 <b>${won(L.left)}원</b> · 오늘 쓸 수 있는 돈 <b>${won(L.perDay)}원</b></p>${barHTML('hp', L.budget > 0 ? L.left / L.budget : 0)}
  <p class="note" style="margin-top:6px">깃발 색은 가계부의 울타리(쓰는 속도)를 따라가요. 초록이면 출석 코인이 2배예요.</p>${exNote()}`);
}

/* ---------- 기본정보 ---------- */
function paintInfo() {
  if (!P) return;
  const L = SUM.live || {};
  $('iname').textContent = WHO[who].name; $('ijob').textContent = chName(P.look); { const k = JSON.stringify([P.look.hair, P.look.hc, P.look.expr, P.look.hat]); if ($('iface').dataset.k !== k) { $('iface').dataset.k = k; $('iface').src = Spr.face(P.look, 64).toDataURL(); } }
  const hp = L.budget > 0 ? L.left / L.budget : 0;
  $('ihp').style.width = clamp(hp, 0, 1) * 100 + '%'; $('ihpt').textContent = man(L.left);
  const pd = L.perDay || 0, avg = L.budget > 0 && L.dAll ? L.budget / L.dAll : 0;
  $('isp').style.width = (avg ? clamp(pd / avg, 0, 1) : 0) * 100 + '%'; $('ispt').textContent = won(pd);
  $('iex').style.width = clamp(P.exp / needExp(P.lv), 0, 1) * 100 + '%'; $('iext').textContent = P.lv;
  $('ijb').style.width = '0%'; $('ijbt').textContent = P.jlv;
  const used = L.budget > 0 ? L.spent / L.budget : 0;
  $('iwt').textContent = Math.round(used * 100) + '%' + (used >= .9 ? ' 초과!' : used >= .5 ? ' 무거움' : '');
  $('iwt').style.color = used >= .9 ? '#c4524c' : used >= .5 ? '#b0603a' : '';
  $('icoin').textContent = P.coin.toLocaleString('ko-KR');
  $('ex').textContent = SUM.sample ? 'HP·SP·무게는 예시 가계부 숫자예요' : '';
}
function paintParty() { if (dlgKind === 'party') openParty(); }
function paintAll() { paintInfo(); paintLog(); paintUnread(); }

/* ---------- 시작 ---------- */
function start() {
  P = ls.get('ro_prog_' + who, null) || freshProg(who);
  P.look = Object.assign({}, P.look && (P.look.hair || P.look.ch) ? P.look : WHO[who].look); P.look = Object.assign(P.look, Spr.norm(P.look)); if (!Spr.HATS.some(h => h.id === P.look.hat)) P.look.hat = 'none';
  P.inv.petal = P.inv.petal || 0; P.hats = (P.hats || ['none']).filter(h => Spr.HATS.some(x => x.id === h)); if (!P.hats.includes('none')) P.hats.unshift('none');
  MAPS = World2.build();
  cur = MAPS.gate; setupNPC(); G = ls.get('ro_garden', null) || freshG();
  me.x = cur.spawn[0]; me.y = cur.spawn[1];
  // 같이 하기가 안 될 때 보이는 예시 상대
  const sampleNotes = ls.get('ro_notes', null);
  if (sampleNotes) notes = sampleNotes;
  partner = { sample: true, name: WHO[other()].name, look: WHO[other()].look, x: 360, y: 690, sx: 360, sy: 690, map: 'avenue', seen: now() - 3 * 3600000, lv: 3, jlv: 2, msg: { text: '예시) 퇴근하고 들어와서 말풍선 봐줘!', at: now() - 3 * 3600000 } };
  size(); buildEmo(); paintAll();
  sys('꽃돌 광장 성문 앞에 오신 것을 환영합니다! 바닥을 눌러 걸어 보세요.');
  if (P.att.last !== today()) sys('오늘 출석을 아직 안 했어요. 광장 가운데 안내원 루미에게 말을 걸어 보세요.');
  sys('예시) ' + WHO[other()].name + ' 님 캐릭터가 벚꽃 거리 벚꽃나무 아래에 앉아 있어요. 옆에 가면 벚꽃 데이트!');
  if (!P.picked) openPick();
  const ld = $('load'); if (ld) ld.remove();
  requestAnimationFrame(frame);
  initDB().then(() => { if (dbOK && partner && partner.sample) partner = null; paintGarden(); });
}
document.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { who = b.dataset.who; ls.set('ro_who', who); $('who').hidden = true; start(); });
const boot = async () => { const ok = await Spr.init(f => { const l = $('load'); if (l) l.textContent = '마을을 그리는 중… ' + Math.round(f * 100) + '%'; }); if (!ok) { $('load').textContent = '그림을 불러오지 못했어요. 새로고침해 주세요.'; return; } if (who === 'w' || who === 'h') start(); else { const ld = $('load'); if (ld) ld.remove(); $('who').hidden = false; } };
(document.fonts && document.fonts.load ? Promise.race([document.fonts.load('11px G'), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(boot);
// 디버그·시험용
window.__ro = { get cam() { return [camX, camY, Z]; }, get me() { return me; }, get P() { return P; }, get partner() { return partner; }, get G() { return G; }, get cur() { return cur; }, warp, MOBS, PET, emote, send, water, harvest, get dbOK() { return dbOK; }, npc: id => openNPC(NPC.find(n => n.id === id) || NPC.find(n => n.vend)) };
})();
