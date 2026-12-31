/* 맵: 받은 배경 그림 두 장(성문 광장·벚꽃 거리)과, 소품 그림으로 엮은 벚꽃 정원 */
const World2 = (() => {
  const WS = 1; // 배경 그림 → 월드 배율 (캐릭터와 배경 비율을 받은 그림에 맞춤)
  const I = () => Spr.IMG;
  const sc = a => a.map(v => Math.round(v * WS));
  function fromImage(id, name, key, d) {
    const img = I()[key], W = Math.round(img.width * WS), H = Math.round(img.height * WS);
    const bg = document.createElement('canvas'); bg.width = W; bg.height = H;
    const c = bg.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, W, H);
    return {
      id, name, W, H, bg, props: (d.props || []).map(([k, x, y, s]) => ({ k, img: I()['p_' + k], x: x * WS, y: y * WS, s })),
      solid: d.solid.map(sc).concat((d.props || []).map(([, x, y, s]) => [x - 80 * s, y - 50 * s, 160 * s, 50 * s])).concat([[0, 0, W, 24], [0, 0, 16, H], [W - 16, 0, 16, H], [0, H - 12, W, 12]]),
      portals: d.portals.map(p => ({ x: p.x * WS, y: p.y * WS, to: p.to, label: p.label, sp: p.sp.map(v => v * WS) })),
      spawn: d.spawn.map(v => v * WS),
      spot: Object.fromEntries(Object.entries(d.spot || {}).map(([k, v]) => [k, v.map(q => q * WS)])),
      vend: (d.vend || []).map(v => v.map(q => q * WS)),
      date: (d.date || []).map(v => v.map(q => q * WS))
    };
  }
  const GATE = {
    solid: [[0, 0, 440, 525], [440, 0, 135, 120], [565, 0, 240, 245], [1185, 250, 118, 140], [282, 840, 122, 130], [1395, 0, 141, 265], [0, 815, 140, 209]],
    portals: [{ x: 500, y: 285, to: 'garden', label: '벚꽃 정원 (성 밖)', sp: [560, 370] }, { x: 1470, y: 985, to: 'avenue', label: '벚꽃 거리 →', sp: [1380, 920] }],
    spawn: [760, 580],
    spot: { guide: [820, 470], board: [960, 610], bank: [560, 700], hat: [200, 690], smith: [930, 170], book: [1420, 470], flag: [1245, 400], garden: [1060, 330] }
  };
  const AVENUE = {
    solid: [[0, 0, 150, 215], [170, 150, 125, 140], [1240, 150, 125, 140], [1358, 0, 178, 600], [0, 415, 108, 130], [0, 700, 310, 324], [1240, 610, 296, 414]],
    portals: [{ x: 770, y: 40, to: 'gate', label: '← 성문 광장', sp: [770, 150] }, { x: 770, y: 1000, to: 'garden', label: '벚꽃 정원 ↓', sp: [770, 895] }],
    spawn: [770, 150],
    vend: [[430, 300], [1110, 300], [430, 500], [1110, 500], [430, 930], [1110, 930]],
    date: [[340, 690], [1210, 640]],
    props: [['planter', 84, 548, .66]]  // 가장자리에서 잘려 있던 화단 대신 온전한 화단
  };
  const TREES = [[180, 960, 1.15], [1520, 960, 1.15], [300, 600, 1.15], [1400, 600, 1.15], [340, 1350, 1.2], [1360, 1350, 1.2]];
  function garden() {
    const W = 1700, H = 1480, bg = document.createElement('canvas'); bg.width = W; bg.height = H;
    const c = bg.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    // 바닥: 회색 벽돌을 깔고, 가운데에 꽃무늬 길
    const b = I().t_brick;
    for (let y = 0; y < H; y += b.height) for (let x = 0; x < W; x += b.width) c.drawImage(b, x, y);
    const p = I().t_path, ps = .78, pw = p.width * ps, ph = p.height * ps, px = Math.round((W - pw) / 2);
    for (let y = 0; y < H; y += ph) c.drawImage(p, px, y, pw, ph);
    const g1 = c.createLinearGradient(0, 0, 0, 200); g1.addColorStop(0, 'rgba(60,40,40,.12)'); g1.addColorStop(1, 'rgba(60,40,40,0)'); c.fillStyle = g1; c.fillRect(0, 0, W, 200);
    const pav = I().p_paving;
    for (const [x, y] of [[300, 640], [1400, 640], [300, 1100], [1400, 1100]]) c.drawImage(pav, x - pav.width * .65, y - pav.height * .65, pav.width * 1.3, pav.height * 1.3);
    const props = [], solid = [[0, 0, W, 24], [0, 0, 16, H], [W - 16, 0, 16, H], [0, H - 12, W, 12]];
    const put = (k, x, y, s, foot) => { const im = I()['p_' + k]; props.push({ k, img: im, x, y, s }); if (foot) solid.push([x - foot[0] / 2, y - foot[1], foot[0], foot[1]]); };
    put('townhouse', 210, 320, 1.4, [260, 170]); put('townhouse', 1490, 320, 1.4, [260, 170]);
    // 벚꽃나무: 깃발·화단·집과 겹치지 않게 띄워 둔다
    for (const [x, y, s] of TREES) put('cherry', x, y, s, [80, 50]);
    for (const [x, y] of [[490, 760], [1210, 760]]) put('planter', x, y, 1.0, [170, 70]);
    for (const [x, y] of [[525, 300], [1175, 300], [525, 1040], [1175, 1040]]) put('banner', x, y, 1.35, [120, 60]);
    return { id: 'garden', name: '벚꽃 정원', W, H, bg, props, solid,
      portals: [{ x: 850, y: 50, to: 'avenue', label: '↑ 벚꽃 거리', sp: [850, 150] }], spawn: [850, 150], spot: {}, vend: [],
      date: TREES.map(([x, y]) => [x, y + 30]), mobs: true };
  }
  function build() {
    return { gate: fromImage('gate', '성문 광장', 'gate', GATE), avenue: fromImage('avenue', '벚꽃 거리', 'avenue', AVENUE), garden: garden() };
  }
  return { build, WS };
})();
