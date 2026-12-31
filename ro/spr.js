/* 캐릭터·소품 그림: 혜린 님이 그린 시트를 잘라 만든 그림을 겹쳐 그린다 */
const Spr = (() => {
  // 예전 저장값(km/kf/lm/lf)도 읽을 수 있게 남겨 둔다
  const CH = { km: { name: '기사' }, kf: { name: '기사' }, lm: { name: '로드나이트' }, lf: { name: '로드나이트' } };
  const OUTF = [['light', '경갑'], ['heavy', '중갑'], ['tower', '타워 갑옷'], ['battle', '전투 갑옷'], ['leather', '가죽 튜닉'], ['robed', '로브'], ['scout', '정찰복'], ['coat', '롱코트']];
  const HAIRS = [['spiky', '뻗친 머리'], ['sidepart', '옆가르마'], ['swept', '넘긴 머리'], ['cropped', '짧은 머리'], ['bob', '단발'], ['long', '긴 생머리'], ['pony', '포니테일'], ['wavy', '웨이브']];
  const EXPR = [['neutral', '기본'], ['smile', '미소'], ['laugh', '웃음'], ['angry', '화남'], ['sad', '슬픔'], ['surprised', '놀람'], ['sleepy', '졸림'], ['determined', '결의']];
  /* 옷 배색: 밝은색 · 주색 · 어두운색 (혜린 님 시트 그대로) */
  const PALS = [['', '아이보리 · 브라운 (원래)', ['#faead5', '#ac8068', '#765347']], ['charcoal', '차콜', ['#aa9a93', '#625757', '#494341']], ['navy', '네이비', ['#bbb5b4', '#55596e', '#454857']],
    ['burgundy', '버건디', ['#e1b98c', '#8f4d51', '#5a363c']], ['forest', '포레스트', ['#e0b682', '#666b58', '#4a493b']], ['dusty', '더스티 블루', ['#d2cece', '#81899c', '#5e6376']],
    ['plum', '플럼', ['#cda88b', '#845a6c', '#573b48']], ['sand', '샌드', ['#f5e3c8', '#d1ac85', '#966b58']]];
  const OK = { o: new Set(OUTF.map(a => a[0])), h: new Set(HAIRS.map(a => a[0])), e: new Set(EXPR.map(a => a[0])), p: new Set(PALS.map(a => a[0])) };
  const FILES = [];
  for (const k of ['guide', 'bank', 'smith', 'hat', 'book', 'v0', 'v1', 'v2', 'v3', 'v4', 'v5']) FILES.push(['n_' + k, 'art/n_' + k + '.png']);
  for (const k of ['banner', 'cherry', 'gatehouse', 'paving', 'planter', 'townhouse', 'planter0', 'planter1', 'planter2', 'planter3', 'planter4']) FILES.push(['p_' + k, 'art/p_' + k + '.png']);
  for (const k of ['gate', 'avenue', 't_brick', 't_path']) FILES.push([k, 'art/' + k + '.webp']);
  for (const k of ['heads', 'heads_m', 'expr', 'hats']) FILES.push(['x_' + k, 'art/ch/' + k + '.webp']);
  let META = null, HMETA = null;
  const IMG = {}, BODY = {}, WAIT = {};
  const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  function need(o) { if (!OK.o.has(o)) o = 'light'; if (!WAIT[o]) WAIT[o] = load('art/ch/b_' + o + '.webp').then(i => { BODY[o] = i; return i; }); return WAIT[o]; }
  async function init(onStep) {
    let n = 0; const all = FILES.length + 1;
    const step = () => { n++; if (onStep) onStep(n / all); };
    try { [META, HMETA] = await Promise.all([fetch('art/ch/meta2.json').then(r => r.json()), fetch('art/ch/hats.json').then(r => r.json())]); } catch (e) { META = null; }
    await Promise.all([...FILES.map(async ([k, f]) => { IMG[k] = await load(f); step(); }), need('light').then(step)]);
    return !!META && FILES.every(([k]) => IMG[k]) && !!BODY.light;
  }
  const CS = .5;   // 예전 크기 기준 (말풍선 높이 계산용)
  const CHS = .74; // 캐릭터 그리는 배율
  const K = '#2a1c22';
  /* 머리장식: 도트 */
  const HATS = [
    { id: 'none', name: '없음', price: 0 },
    { id: 'ribbon', name: '빨간 리본', price: 0, at: 'side', c: { r: '#d8404a', R: '#a82634', w: '#ff8a90' }, px: [
      '.kk.....kk.', 'kwrk...krwk', 'krRrk.krRrk', 'krRRrkrRRrk', 'kRRRkkkRRRk', 'krRrkRkrRrk', 'kRRk.k.kRRk', '.kk.kRk.kk.', '....kRk....', '.....k.....'] },
    { id: 'bigribbon', name: '큰 분홍 리본', price: 80, at: 'top', c: { p: '#f08ab0', P: '#c85a88', w: '#ffd0e2' }, px: [
      '.kkk.......kkk.', 'kwppkk...kkppwk', 'kpwpppk.kpppwpk', 'kppPpppkpppPppk', 'kpPPppkkkppPPpk', 'kpPPpkPPPkpPPpk', 'kpPPppkkkppPPpk', 'kppPpppkpppPppk', 'kpppppk.kpppppk', '.kkkkk...kkkkk.'] },
    { id: 'flower', name: '꽃핀', price: 60, at: 'side', c: { p: '#f4a0bc', w: '#ffe4ee', y: '#f2c94c', g: '#6aa04a' }, px: [
      '...kkk...', '..kpwpk..', '.kkpwpkk.', 'kpwkyykwpk'.slice(0, 9), 'kpwkyykwk', '.kkpwpkk.', '..kpwpk..', '...kkk...'] },
    { id: 'sakura', name: '벚꽃 화관', price: 220, at: 'crown', c: { p: '#f6b4c8', w: '#fff0f4', y: '#f2c94c', g: '#5a9a4a', G: '#3a7a3a' }, px: [
      '..kk....kk....kk....kk..', '.kpwk..kpwk..kpwk..kpwk.', 'kpykpkkpykpkkpykpkkpykpk', '.kpwkGGkpwkGGkpwkGGkpwk.', 'GGkkgGGGkkgGGGkkgGGGkkGG', '.GGGGgGGGGGgGGGGgGGGGGG.'] },
    { id: 'cat', name: '고양이 귀', price: 120, at: 'ears', c: { b: '#3c3640', B: '#5a5260', p: '#f2a3b4' }, px: [
      'k........................k', 'kk......................kk', 'kBk....................kBk', 'kbpk..................kpbk', 'kbppk................kppbk', 'kbbpbk..............kbpbbk', 'kbbbbbk............kbbbbbk', '.kkkkkk............kkkkkk.'] },
    { id: 'bunny', name: '토끼 귀', price: 150, at: 'ears', up: 4, c: { w: '#f8f6f2', W: '#d8d4cc', p: '#f6b0c0' }, px: [
      '.kk................kk.', 'kwwk..............kwwk', 'kwpwk............kwpwk', 'kwpwk............kwpwk', 'kwppwk..........kwppwk', 'kwppwk..........kwppwk', 'kwppWk..........kWppwk', '.kwpWk..........kWpwk.', '.kwwWk..........kWwwk.', '..kwWk..........kWwk..', '..kkk............kkk..'] },
    { id: 'fox', name: '여우 귀', price: 150, at: 'ears', c: { o: '#e8843a', O: '#b85a22', w: '#fff4e6', d: '#3a2a26' }, px: [
      '.k......................k.', 'kdk....................kdk', 'kwok..................kowk', 'kwook................koowk', 'kwoook..............kooowk', 'kwoOook............kooOowk', 'kooOOOok..........koOOOook', '.kkkkkkk..........kkkkkkk.'] },
    { id: 'horns', name: '작은 뿔', price: 180, at: 'ears', c: { r: '#8a2a3a', R: '#c84a5a', w: '#ff9aa8' }, px: [
      '.k..................k.', 'kwk................kwk', 'kRrk..............krRk', '.kRrk............krRk.', '.kRRrk..........krRRk.', '..kRRrk........krRRk..', '..kkkkk........kkkkk..'] },
    { id: 'halo', name: '천사 고리', price: 240, at: 'float', c: { y: '#ffe27a', Y: '#e8b83a', w: '#fffbe0' }, px: [
      '....kkkkkkkkkk....', '..kkwwyyyyyywwkk..', '.kyYkk......kkYyk.', '.kyYkk......kkYyk.', '..kkYyyyyyyyYkk...', '....kkkkkkkkkk....'] },
    { id: 'crown', name: '작은 왕관', price: 300, at: 'top', c: { y: '#f2c94c', Y: '#c9902e', w: '#fff2b0', r: '#d8392f', b: '#3a7ad0' }, px: [
      '.k....k....k.', 'kyk..kwk..kyk', 'kyyk.kyk.kyyk', 'kywykyykykywk', 'kyyyyyyyyyyyk', 'kYrYYYbYYYrYk', 'kYYYYYYYYYYYk', '.kkkkkkkkkkk.'] },
    { id: 'tiara', name: '은 티아라', price: 260, at: 'top', c: { s: '#d8dce8', S: '#9aa4b8', w: '#ffffff', b: '#7ab0f0', B: '#3a6ad0' }, px: [
      '.......kk.......', '......kbBk......', '.k...kwbBBk...k.', 'ksk.kssbBssk.ksk', 'kssksSskkSsskssk', '.kSsSSk..kSSsSk.', '..kkkk....kkkk..'] },
    { id: 'beret', name: '베레모', price: 140, at: 'top', up: -4, c: { r: '#b83a4a', R: '#8a2634', w: '#e86a78' }, px: [
      '.........kk.......', '........kRRk......', '....kkkkkkkkkkk...', '..kkwwrrrrrrrrrkk.', '.kwwrrrrrrrrrrrrrk', 'krrrrrrrrrrrrrrRRk', 'kRrrrrrrrrrrrRRRRk', '.kkRRRRRRRRRRRRkk.', '...kkkkkkkkkkkk...'] },
    { id: 'tophat', name: '작은 신사 모자', price: 200, at: 'top', up: -2, c: { b: '#2c2a34', B: '#44424e', r: '#c83a4a', w: '#6a6878' }, px: [
      '...kkkkkkkk...', '..kwBbbbbbBk..', '..kwbbbbbbbk..', '..kBbbbbbbbk..', '..kBbbbbbbbk..', '..krrrrrrrrk..', 'kkkkkkkkkkkkkk', 'kBbbbbbbbbbbBk', '.kkkkkkkkkkkk.'] },
    { id: 'witch', name: '마녀 모자', price: 280, at: 'top', up: -6, c: { p: '#5a3a8a', P: '#3c2660', w: '#8a6ab8', y: '#f2c94c' }, px: [
      '.......kk.........', '......kpPk........', '......kpPk........', '.....kwpPk........', '.....kwppPk.......', '....kwpppPk.......', '....kwpppPPk......', '...kwppppPPk......', '...kyyyyyyyyk.....', '..kwppppppPPPk....', 'kkkkkkkkkkkkkkkkk.', 'kPpppppppppppPPPk.', '.kkkkkkkkkkkkkkk..'] },
    { id: 'apple', name: '사과', price: 90, at: 'top', c: { R: '#c8342c', r: '#f07a6a', d: '#8a1c1c', G: '#5c9a46', g: '#8cc46a', b: '#6b4a35' }, px: [
      '......kk.....', '.....kbkkk...', '.....kbkgGk..', '..kkkkkkGGk..', '.krrRRRRRkk..', 'krwrRRRRRRk..'.replace('w', 'r'), 'krRRRRRRRdk..', 'kRRRRRRRRdk..', '.kRRRRRRddk..', '..kkkkkkkk...'] },
    { id: 'sprout', name: '새싹', price: 50, at: 'top', c: { g: '#8cc46a', G: '#5c9a46', b: '#6b4a35' }, px: [
      '.kkk...kkk.', 'kgggk.kGGGk', 'kggGGkGGGgk', '.kkgGkGgkk.', '...kkbkk...', '.....bk....', '.....kk....'] },
    { id: 'star', name: '별 머리핀', price: 70, at: 'side', c: { y: '#f2d34c', Y: '#d8a02a', w: '#fffbd0' }, px: [
      '....k....', '...kyk...', 'kkkkwykkk', 'kyywyyyYk', '.kyyyyYk.', '.kyYkYYk.', 'kYYk.kYYk', 'kkk...kkk'] },
    { id: 'glasses', name: '동그란 안경', price: 100, at: 'face', c: { f: '#3a2a26', l: '#dceaf4', w: '#ffffff' }, px: [
      '.kkkk...kkkk.', 'kllwlk.kllwlk', 'kllllkkkllllk', 'kllllk.kllllk', '.kkkk...kkkk.'] },
    { id: 'goggles', name: '모험가 고글', price: 160, at: 'brow', c: { b: '#6b4a35', B: '#4a3226', g: '#7ad0e0', G: '#3a8aa0', w: '#e8fbff' }, px: [
      'kkkkkkkkkkkkkkkkkkkk', 'kbbkkkkkbbbbkkkkkbbk', 'kBkwgGGkBBBBkwgGGkBk', 'kBkggGGkBBBBkggGGkBk', 'kbbkkkkkbbbbkkkkkbbk', 'kkkkkkkkkkkkkkkkkkkk'] },
    { id: 'petal', name: '벚꽃 브로치', price: -1, at: 'side', c: { P: '#f3a9c0', p: '#ffd6e2', w: '#fff4f8', y: '#f2c94c' }, px: [
      '..kk.kk..', '.kpPkPpk.', 'kkPpkpPkk', 'kpPkykPpk', 'kkPpkpPkk', '.kpPkPpk.', '..kk.kk..'] }
  ];
  HATS.forEach(h => { if (h.c) h.c.k = K; });
  /* 도트 장식 그리기: x = 머리 가운데, y = 머리 꼭대기, hw = 머리 너비, hh = 머리 높이 */
  function hat(c, id, x, y, s, o = {}) {
    const h = HATS.find(q => q.id === id); if (!h || !h.px) return;
    const dir = o.dir || 0, flip = !!o.flip, hw = o.hw || 60, hh = o.hh || 60; s = s || 2.4;
    if (h.at === 'face' && dir === 1) return;
    const W = h.px[0].length, H = h.px.length;
    let cx = x, cy = y, sx = 1;
    if (h.at === 'top') cy = y + hh * .1 - (h.up || 0);
    else if (h.at === 'crown') cy = y + hh * .28;
    else if (h.at === 'ears') cy = y + hh * .22 - (h.up || 0);
    else if (h.at === 'float') cy = y - 2;
    else if (h.at === 'side') { cx = x + (dir === 2 ? -.12 : .3) * hw * (flip ? -1 : 1) * (dir === 1 ? -1 : 1); cy = y + hh * .3; }
    else if (h.at === 'face') { cy = y + hh * .72 + H * s / 2; if (dir === 2) cx = x + hw * .22 * (flip ? -1 : 1); }
    else if (h.at === 'brow') { cy = y + hh * .45 + H * s / 2; }
    if (h.at === 'ears' || h.at === 'crown' || h.at === 'brow') sx = Math.min(1.25, hw * (dir === 2 ? .9 : 1.02) / (W * s));
    const pw = s * sx, ox = cx - W * pw / 2, oy = cy - H * s;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = h.px[j][i]; if (k === '.' || !h.c[k]) continue; c.fillStyle = h.c[k]; c.fillRect(Math.round(ox + i * pw), Math.round(oy + j * s), Math.ceil(pw), Math.ceil(s)); }
  }
  /* 그림 장식 (혜린 님 시트): w = 머리 너비 대비, y = 붙는 자리 */
  const IHATS = [
    { id: 'helmet', name: '기사 투구', price: 300, img: 1, w: 1.22, y: 'chin', dy: .1, cover: 1 },
    { id: 'hood', name: '후드', price: 200, img: 1, w: 1.42, y: 'chin', dy: .22, clip: 1 },
    { id: 'gcrown', src: 'crown', name: '보석 왕관', price: 320, img: 1, w: .78, y: 'top', dy: .2 },
    { id: 'circlet', name: '서클릿', price: 120, img: 1, w: 1.05, y: 'brow', dy: .02 },
    { id: 'headband', name: '머리띠', price: 60, img: 1, w: 1.1, y: 'brow', dy: -.04 },
    { id: 'bow', src: 'ribbon', name: '나비 리본', price: 80, img: 1, w: .55, y: 'top', dy: .18, x: .34 },
    { id: 'feather', name: '깃털 핀', price: 90, img: 1, w: .4, y: 'top', dy: .42, x: .5 },
    { id: 'beret2', src: 'beret', name: '갈색 베레모', price: 140, img: 1, w: 1.08, y: 'top', dy: .3 }
  ];
  HATS.splice(1, 0, ...IHATS);
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const PAL = { hair: ['#2a2a32', '#5a3a2a', '#9a6a3a', '#e8c070', '#f0f0f4', '#b8bcc8', '#e88aa8', '#7a4ab0', '#3a6ad0', '#3a9a6a', '#c83a3a'] };
  function tintL(L, col) { const [R, G, B] = col, lum = (R * .3 + G * .59 + B * .11) / 255, up = .35 + .4 * lum; if (L < .55) { const k = Math.max(.18, L / .55); return [R * k, G * k, B * k]; } const k = (L - .55) / .45 * up; return [R + (255 - R) * k, G + (255 - G) * k, B + (255 - B) * k]; }
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const pix = img => { const c = cv(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, c.width, c.height); };

  /* ---------- 색 계산 (OpenCV 8비트 Lab과 같은 눈금) ---------- */
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const gam = v => { v = v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055; return Math.max(0, Math.min(255, Math.round(v * 255))); };
  const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) LIN[i] = lin(i);
  const fl = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, fi = t => t > .206893 ? t * t * t : (t - 16 / 116) / 7.787;
  function toLab(r, g, b) { const R = LIN[r], G = LIN[g], B = LIN[b]; const X = (R * .412453 + G * .35758 + B * .180423) / .950456, Y = R * .212671 + G * .71516 + B * .072169, Z = (R * .019334 + G * .119193 + B * .950227) / 1.088754; const fx = fl(X), fy = fl(Y), fz = fl(Z); return [(116 * fy - 16) * 2.55, 500 * (fx - fy) + 128, 200 * (fy - fz) + 128]; }
  function toRgb(L, a, b) { const fy = (L / 2.55 + 16) / 116, fx = fy + (a - 128) / 500, fz = fy - (b - 128) / 200; const X = fi(fx) * .950456, Y = fi(fy), Z = fi(fz) * 1.088754; return [gam(X * 3.240479 - Y * 1.53715 - Z * .498535), gam(-X * .969256 + Y * 1.875992 + Z * .041556), gam(X * .055648 - Y * .204043 + Z * 1.057311)]; }
  function hsv(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 30; if (h < 0) h += 180; } return [h, mx ? d / mx * 255 : 0, mx]; }
  /* 옷 다시 칠하기: 밝기에 따라 어두운색 → 주색 → 밝은색으로 잇고, 원래 채도만큼 색을 남긴다. 외곽선·금장·피부는 그대로 */
  const RCACHE = {};
  function recolor(o, pal) {
    const key = o + '|' + pal; if (RCACHE[key]) return RCACHE[key];
    const img = BODY[o], P = PALS.find(p => p[0] === pal); if (!img || !P || !pal) return img;
    const d = pix(img), px = d.data;
    const [li, ma, da] = P[2].map(h => toLab(...hex(h))), dd = [da[0] * .5, da[1], da[2]], ll = [li[0] * .55 + 255 * .45, li[1] * .55 + 128 * .45, li[2] * .55 + 128 * .45];
    const XS = [30, 75, 120, 185, 245], KS = [dd, da, ma, li, ll];
    const interp = (L, j) => { if (L <= XS[0]) return KS[0][j]; for (let i = 1; i < 5; i++) if (L <= XS[i]) { const t = (L - XS[i - 1]) / (XS[i] - XS[i - 1]); return KS[i - 1][j] + (KS[i][j] - KS[i - 1][j]) * t; } return KS[4][j]; };
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue; const r = px[i], g = px[i + 1], b = px[i + 2];
      const [H, S, V] = hsv(r, g, b); if (V < 55 || (H >= 14 && H <= 32 && S >= 105 && V >= 140)) continue;
      const [L, A, B] = toLab(r, g, b), a = A - 128, bb = B - 128;
      if (Math.hypot(L - 226, a - 9, bb - 20) < 16) continue; // 피부
      const C = Math.hypot(a, bb), f = Math.max(.35, Math.min(1.25, C / 14));
      const t = toRgb(interp(L, 0), 128 + (interp(L, 1) - 128) * f, 128 + (interp(L, 2) - 128) * f);
      px[i] = t[0]; px[i + 1] = t[1]; px[i + 2] = t[2];
    }
    const c = cv(img.width, img.height); c.getContext('2d').putImageData(d, 0, 0); return (RCACHE[key] = c);
  }
  /* 머리색: 머리칼 자리만 평균 밝기를 가운데로 맞춰 물들인다 */
  const HCACHE = {};
  function hairImg(hc) {
    if (!hc) return IMG.x_heads; if (HCACHE[hc]) return HCACHE[hc];
    const s = pix(IMG.x_heads), m = pix(IMG.x_heads_m), d = s.data, col = hex(hc);
    for (const k in META.head) { // 머리 하나씩 평균을 따로
      const [, , X, Y, w, h] = META.head[k]; let sum = 0, n = 0;
      for (let y = Y; y < Y + h; y++) for (let x = X; x < X + w; x++) { const i = (y * s.width + x) * 4; if (m.data[i + 3] > 40) { sum += (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; n++; } }
      const mean = n ? sum / n : .5;
      for (let y = Y; y < Y + h; y++) for (let x = X; x < X + w; x++) { const i = (y * s.width + x) * 4; if (m.data[i + 3] <= 40) continue; const L = Math.min(1, (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255 / Math.max(.15, mean) * .55), t = tintL(L, col); d[i] = t[0]; d[i + 1] = t[1]; d[i + 2] = t[2]; }
    }
    const c = cv(s.width, s.height); c.getContext('2d').putImageData(s, 0, 0); return (HCACHE[hc] = c);
  }
  /* 예전 모습 값 → 새 값 */
  const norm = L => {
    L = Object.assign({}, L || {});
    if (!OK.h.has(L.hair)) L.hair = { km: 'spiky', kf: 'bob', lm: 'spiky', lf: 'long' }[L.head] || { km: 'spiky', kf: 'bob', lm: 'spiky', lf: 'long' }[L.ch] || 'spiky';
    if (!OK.o.has(L.outfit)) L.outfit = { km: 'light', kf: 'light', lm: 'heavy', lf: 'tower' }[L.body] || { km: 'light', kf: 'light', lm: 'heavy', lf: 'tower' }[L.ch] || 'light';
    if (!OK.p.has(L.pal)) L.pal = ''; if (!OK.e.has(L.expr)) L.expr = 'neutral';
    if (L.hc && !/^#[0-9a-f]{6}$/i.test(L.hc)) L.hc = '';
    return L;
  };
  /* ---------- 머리 한 덩어리 (머리 캔버스 160 기준 + 여백) ---------- */
  const HM = 50, HW = 160 + HM * 2;
  const HEADC = {}; let headN = 0;
  function headBoxOf(hair, v) {
    const g = META.geo[hair + '_' + v], sk = META.geo['cropped_' + v], F = META.face;
    const hw = sk.x1 - sk.x0, cx = v === 'f' ? (F.x0 + F.x1) / 2 : (sk.x0 + sk.x1) / 2;
    return { cx, top: g.top, hw, hh: F.chin - g.top, brow: F.top, chin: F.chin, sktop: sk.top };
  }
  function imgHat(c, h, v, b, dir) {
    const r = HMETA[(h.src || h.id) + '_' + v]; if (!r) return;
    const [X, Y, w, hh] = r, W = b.hw * h.w * (v === 's' && !h.cover && !h.clip ? .8 : 1), H = hh * W / w;
    let cx = b.cx + (h.x || 0) * b.hw * (v === 'b' ? -1 : v === 's' ? -.35 : 1), cy;
    if (h.y === 'chin') cy = b.chin + b.hh * h.dy - H / 2;
    else if (h.y === 'brow') cy = b.brow + b.hh * h.dy;
    else cy = b.top + b.hh * h.dy;
    if (h.y === 'top' && !h.x) cy = Math.max(cy, b.sktop + H * .35); // 머리칼에 파묻히지 않게
    c.drawImage(IMG.x_hats, X, Y, w, hh, cx - W / 2, cy - H / 2, W, H);
    return { cx, cy, W, H };
  }
  function headComp(L, v, expr) {
    const key = [L.hair, L.hc, expr, L.hat, v].join('|'); if (HEADC[key]) return HEADC[key];
    if (++headN > 400) { for (const k in HEADC) delete HEADC[k]; headN = 0; }
    const c = cv(HW, HW), x = c.getContext('2d'); x.translate(HM, HM);
    const hm = META.head[L.hair + '_' + v], src = hairImg(L.hc), b = headBoxOf(L.hair, v), dir = { f: 0, b: 1, s: 2 }[v];
    const h = L.hat && L.hat !== 'none' ? HATS.find(q => q.id === L.hat) : null;
    if (!(h && h.cover)) {
      x.drawImage(src, hm[2], hm[3], hm[4], hm[5], hm[0], hm[1], hm[4], hm[5]);
      const em = v === 'f' && expr && expr !== 'neutral' ? META.expr[L.hair + '_' + expr] : null;
      if (em) x.drawImage(IMG.x_expr, em[2], em[3], em[4], em[5], em[0], em[1], em[4], em[5]);
    }
    if (h && h.clip) { // 후드: 머리를 후드 모양 안으로 자르고 후드를 씌운다
      const r = HMETA['hoodm_' + v], s = HMETA['hood_' + v]; if (r && s) { const W = b.hw * h.w, H = r[3] * W / r[2], cx = b.cx, cy = b.chin + b.hh * h.dy - H / 2;
        x.globalCompositeOperation = 'destination-in'; x.drawImage(IMG.x_hats, r[0], r[1], r[2], r[3], cx - W / 2, cy - H / 2, W, H); x.globalCompositeOperation = 'source-over';
        x.drawImage(IMG.x_hats, s[0], s[1], s[2], s[3], cx - W / 2, cy - H / 2, W, H); }
    } else if (h && h.img) imgHat(x, h, v, b, dir);
    else if (h && h.px) { const top = (b.top + b.sktop) / 2 + 2; hat(x, h.id, b.cx, top, 4.4, { dir, hw: b.hw * 1.08, hh: b.chin - top }); }
    return (HEADC[key] = c);
  }
  /* ---------- 그리기 ---------- */
  const ease = t => 1 - Math.pow(1 - t, 3);
  /* dir: 0 앞, 1 뒤, 2 옆(오른쪽) · flip이면 왼쪽. o.walk·o.ph 걷기, o.blade 칼 든 모습, o.atk 0~1 휘두르기, o.expr 잠깐 표정 */
  function draw(c, ch, dir, x, y, o = {}) {
    if (o.img || !o.look || !META) return drawImg(c, o.img || IMG.n_guide, x, y, o);
    const L = norm(o.look), v = ['f', 'b', 's'][dir || 0]; if (o.hat !== undefined) L.hat = o.hat;
    need(L.outfit); const out = BODY[L.outfit] ? L.outfit : 'light', atlas = recolor(out, L.pal), M = META.body[out];
    const ph = o.ph || 0, i = Math.floor(ph / (Math.PI / 2)) & 3, atk = o.atk != null && o.atk >= 0 && o.atk <= 1 ? o.atk : null;
    let k = 'idle', lunge = 0, lift = 0;
    if (atk != null) {
      if (M[v + '_a1']) k = atk < .3 ? 'a1' : atk < .72 ? 'a2' : 'a3';
      else { k = atk < .3 || atk >= .72 ? 'sidle' : 'sw1'; lift = atk < .3 ? -ease(atk / .3) * 4 : 0; }
      lunge = atk >= .3 && atk < .72 ? ease((atk - .3) / .42) * 8 : atk >= .72 ? (1 - (atk - .72) / .28) * 8 : 0;
    } else if (o.walk) k = (o.blade ? 'sw' : 'w') + (i + 1);
    else if (o.blade) k = 'sidle';
    const m = M[v + '_' + k] || M[v + '_idle'], [X, Y, w, h, hx, hy, ax] = m;
    const S = o.s ? o.s / .5 * CHS : CHS;
    c.fillStyle = 'rgba(40,30,30,.24)'; c.beginPath(); c.ellipse(x, y - 2, 30 * S, 9 * S / .74, 0, 0, Math.PI * 2); c.fill();
    c.save(); c.translate(x, y); if (o.alpha != null) c.globalAlpha = o.alpha; if (o.flip) c.scale(-1, 1);
    const lx = dir === 2 ? lunge : 0, ly = (dir === 0 ? lunge * .3 : dir === 1 ? -lunge * .3 : 0) + lift;
    const bob = o.idle ? Math.sin(ph * .5) * 1.2 : 0;
    if (o.sit) { c.beginPath(); c.rect(-200, -400, 400, 400 - 2); c.clip(); c.translate(0, h * S * .14); }
    c.translate(lx, ly - bob);
    c.drawImage(atlas, X, Y, w, h, -ax * S, -h * S, w * S, h * S);
    const hc = headComp(L, v, o.expr || L.expr);
    c.drawImage(hc, (hx - ax - HM) * S, (hy - h - HM) * S, HW * S, HW * S);
    if (atk != null && atk > .3 && atk < .92) { // 베는 빛
      const al = 1 - (atk - .3) / .62, hand = dir === 2 ? [w * .22 * S, -h * .45 * S] : dir === 1 ? [-w * .2 * S, -h * .42 * S] : [w * .2 * S, -h * .42 * S];
      const a0 = dir === 2 ? -1.9 : dir === 1 ? .9 : -2.4, a1 = a0 + 2.6 * ease((atk - .3) / .62), R = 62 * S / .74;
      c.translate(hand[0], hand[1]); c.lineCap = 'round';
      c.strokeStyle = `rgba(255,255,255,${.75 * al})`; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, R, a0, a1); c.stroke();
      c.strokeStyle = `rgba(170,210,255,${.6 * al})`; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R + 6, a0, a1); c.stroke();
    }
    c.restore();
    return h * S;
  }
  function drawImg(c, img, x, y, o) {
    if (!img) return 0; const s = o.s || CS, w = img.width * s, h = img.height * s, bob = o.idle ? Math.sin((o.ph || 0) * .5) * 1.2 : 0;
    c.fillStyle = 'rgba(40,30,30,.24)'; c.beginPath(); c.ellipse(x, y - 2, w * .36, 10, 0, 0, Math.PI * 2); c.fill();
    c.save(); c.translate(x, y); if (o.alpha != null) c.globalAlpha = o.alpha; if (o.flip) c.scale(-1, 1);
    if (o.sit) c.drawImage(img, 0, 0, img.width, img.height * .8, -w / 2, -h * .8 + h * .13, w, h * .8);
    else c.drawImage(img, -w / 2, -h - bob, w, h);
    c.restore(); return h;
  }
  /* 얼굴 그림 (정보창·파티) */
  function face(look, size = 64) {
    const L = norm(look), c = cv(size, size), x = c.getContext('2d'); if (!META) return c;
    const hc = headComp(L, 'f', L.expr), b = headBoxOf(L.hair, 'f'), side = b.hh * 1.3, k = size / side, cy = (b.top + b.chin) / 2 + 4;
    x.drawImage(hc, (b.cx + HM - side / 2), (cy + HM - side / 2), side, side, 0, 0, size, size);
    return c;
  }
  /* 장식 아이콘: 짧은 머리에 씌운 모습 */
  function hatIcon(id, w = 64, h = 48) {
    const c = cv(w, h), x = c.getContext('2d'); x.fillStyle = '#f3ede2'; x.fillRect(0, 0, w, h); if (!META) return c;
    if (id === 'none') { x.fillStyle = '#9a8f80'; x.font = '12px sans-serif'; x.textAlign = 'center'; x.fillText('없음', w / 2, h / 2 + 4); return c; }
    const hc = headComp(norm({ hair: 'cropped', hat: id }), 'f', 'neutral'), b = headBoxOf('cropped', 'f');
    const a = pix(hc).data; let y0 = HW, y1 = 0, x0 = HW, x1 = 0; for (let yy = 0; yy < HW; yy++) for (let xx = 0; xx < HW; xx++) if (a[(yy * HW + xx) * 4 + 3] > 30) { if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = Math.min((w - 6) / bw, (h - 4) / bh);
    x.drawImage(hc, x0, y0, bw, bh, (w - bw * k) / 2, (h - bh * k) / 2, bw * k, bh * k);
    return c;
  }
  const height = () => 160;
  return { headComp: (l, v) => headComp(norm(l), v, 'neutral'), CH, IMG, HATS, PAL, PALS, OUTF, HAIRS, EXPR, init, need, draw, hat, hatIcon, height, CS, CHS, norm, face, recolor };
})();
