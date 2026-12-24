// 家を1軒組み立てる:間取り(layouts.js)を選び、お宝・散らかり・鍵・合鍵の場所を決める
import * as THREE from 'three';
import { F1, F2 } from './util.js';
import { makeKit, V } from './kit.js';
import { makeShell } from './shell.js';
import { LAYOUTS, LAYOUT_IDS } from './layouts.js';
import { mergeBy } from './world.js';

const SURNAMES = ['佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤', '吉田', '山田', '佐々木', '松本', '井上', '木村', '清水', '斎藤', '森', '橋本'];

export function buildHouse(W, rng, force = {}) {
  const pick = rng.pick(LAYOUT_IDS), layout = LAYOUTS[force.layout] ? force.layout : pick;
  const info = { layout, layoutName: LAYOUTS[layout].name, surname: rng.pick(SURNAMES), lights: [], windows: [], acts: [], spots: {}, containers: [], items: [], noisy: [], creaks: [], small: [], sensors: [], rooms: [], entries: [], climbs: [], rugs: [], acs: [], stations: {}, stairs: null };
  const K = makeKit(W, rng, info), S = makeShell(K), { C, M, at } = K;
  LAYOUTS[layout].build(K, S, info);
  const dog = rng.chance(0.34);
  info.hasDog = force.dog ?? dog;
  if (info.hasDog) S.kennel(...info.dogAt);

  // ---------- 玄関の靴(ばらばら → そろえられる) ----------
  const [tx0, tx1, tz0, tz1] = info.tataki, tcx = info.front.x, shoeCol = [C.black, C.brown, C.white, C.navy, C.red, C.pink];
  const pairs = Array.from({ length: 4 }, (_, i) => ({ m: shoeCol[(i + rng.int(0, 5)) % 6], x: tcx + (i - 1.5) * 0.24 + rng.range(-0.05, 0.05), z: tz0 + 0.38 + rng.range(-0.08, 0.28), ry: rng.range(-1.3, 1.3), nx: tcx + (i - 1.5) * 0.25, nz: tz0 + 0.3 }));
  const shoeGroup = (neat) => {
    const parts = [];
    for (const q of pairs) { const x = neat ? q.nx : q.x, z = neat ? q.nz : q.z, ry = neat ? 0 : q.ry, s = Math.sin(ry), c = Math.cos(ry); for (const kx of [-0.055, 0.055]) { const px = x + kx * c, pz = z - kx * s; W.on(px, 0.1, pz, 0.085, 0.022, 0.25, q.m === C.white ? C.gray : C.dark, { ry, r: 0.01, into: parts }); W.ball(px + s * 0.05, 0.135, pz + c * 0.05, 0.044, q.m, 0.85, { sz: 1.9, ry, seg: 9, seg2: 6, into: parts }); W.on(px - s * 0.055, 0.115, pz - c * 0.055, 0.076, 0.07, 0.115, q.m, { ry, r: 0.024, into: parts }); W.on(px - s * 0.055, 0.176, pz - c * 0.055, 0.05, 0.012, 0.08, C.cream, { ry, into: parts }); } }
    const g = new THREE.Group(); mergeBy(parts).forEach((m) => { m.receiveShadow = true; g.add(m); }); g.visible = !neat; W.scene.add(g); return g;
  };
  K.act('shoesTidy', '玄関の靴', [tcx, 0.16, tz0 + 0.36], { messy: shoeGroup(false), neat: shoeGroup(true) });
  for (let i = 0; i < 2; i++) K.slippers(tcx - 0.28 + i * 0.3, F1, tz0 - 0.2, Math.PI + rng.range(-0.2, 0.2), i ? C.teal : C.pink);

  // ---------- 冷蔵庫はプリンと麦茶に分ける ----------
  for (const a of info.acts.filter((q) => q.kind === 'fridge')) { info.fridge = a.pos.clone(); a.kind = 'pudding'; a.pos.y += 0.16; info.acts.push({ ...a, kind: 'tea', pos: a.pos.clone().setY(a.pos.y - 0.46) }); }

  // ---------- 置いてあるお宝 ----------
  const make = (build) => { const parts = [], o = (e = {}) => ({ ...e, into: parts }); build(o); const g = new THREE.Group(); mergeBy(parts).forEach((m) => { m.receiveShadow = true; g.add(m); }); g.userData.h = new THREE.Box3().setFromObject(g).max.y; return g; };
  const shapes = {
    wallet: (o) => { W.on(0, 0, 0, 0.2, 0.028, 0.1, C.brown, o({ r: 0.01 })); W.on(0, 0.027, 0.02, 0.2, 0.004, 0.06, M(0x54382a), o()); W.on(0.07, 0.03, 0.045, 0.02, 0.005, 0.02, C.gold, o()); },
    handheld: (o) => { W.on(0, 0, 0, 0.17, 0.016, 0.1, C.blackGloss, o({ r: 0.004 })); W.on(0, 0.0155, 0, 0.14, 0.002, 0.08, M(0x2a3a4a, { shine: 100 }), o()); for (const s of [-1, 1]) { W.on(s * 0.105, 0, 0, 0.04, 0.017, 0.1, s > 0 ? C.red : C.blue, o({ r: 0.008 })); W.cyl(s * 0.105, 0.016, -0.02, 0.009, 0.008, C.black, o({ seg: 8 })); } },
    laptop: (o) => { W.on(0, 0, 0, 0.34, 0.012, 0.24, C.metal, o({ r: 0.005 })); W.on(0, 0.012, 0, 0.34, 0.008, 0.24, C.metal, o({ r: 0.003 })); W.cyl(0, 0.02, 0, 0.018, 0.001, C.white, o()); },
    tablet: (o) => { W.on(0, 0, 0, 0.25, 0.01, 0.18, C.dark, o({ r: 0.004 })); W.on(0, 0.0095, 0, 0.23, 0.002, 0.16, C.blackGloss, o()); },
    watch: (o) => { W.geo(new THREE.TorusGeometry(0.034, 0.008, 6, 20), 0, 0.036, 0, C.metal, o({ ry: 0.4 })); W.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 18), 0, 0.075, 0, C.gold, o()); W.cyl(0, 0.081, 0, 0.016, 0.001, C.white, o()); },
    camera: (o) => { W.on(0, 0, 0, 0.14, 0.09, 0.055, C.black, o({ r: 0.012 })); W.on(0, 0.088, 0, 0.05, 0.028, 0.045, C.black, o({ r: 0.008 })); W.geo(new THREE.CylinderGeometry(0.034, 0.036, 0.075, 18), 0, 0.045, 0.06, C.dark, o({ rx: Math.PI / 2 })); W.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.002, 18), 0, 0.045, 0.099, M(0x31405a, { shine: 120 }), o({ rx: Math.PI / 2 })); W.cyl(0.05, 0.09, 0, 0.01, 0.008, C.red, o({ seg: 10 })); },
    console: (o) => { W.on(0, 0, 0, 0.28, 0.07, 0.24, C.gloss, o({ r: 0.02 })); W.on(0, 0.03, 0.121, 0.24, 0.006, 0.003, C.blue, o()); },
    cards: (o) => { W.on(0, 0, 0, 0.24, 0.045, 0.3, C.navy, o({ r: 0.006 })); W.on(0.115, 0.006, 0, 0.012, 0.033, 0.28, C.white, o()); W.on(-0.02, 0.0455, 0, 0.12, 0.001, 0.09, C.yellow, o()); },
    neko: (o) => { const w = C.gloss; W.ball(0, 0.075, 0, 0.075, w, 1.05, o()); W.ball(0, 0.18, 0.01, 0.06, w, 0.92, o()); for (const s of [-1, 1]) { W.geo(new THREE.ConeGeometry(0.02, 0.035, 6), s * 0.034, 0.24, 0.01, w, o({ rz: -s * 0.25 })); W.ball(s * 0.022, 0.187, 0.066, 0.006, C.black, 1, o({ seg: 6, seg2: 5 })); W.ball(s * 0.035, 0.018, 0.055, 0.025, w, 0.7, o({ seg: 8, seg2: 6 })); } W.geo(new THREE.CapsuleGeometry(0.018, 0.085, 3, 8), 0.07, 0.205, 0.015, w, o({ rz: 0.12 })); W.geo(new THREE.TorusGeometry(0.047, 0.008, 6, 16), 0, 0.132, 0.008, C.red, o({ rx: Math.PI / 2 })); W.ball(0, 0.122, 0.06, 0.012, C.gold, 1, o({ seg: 8, seg2: 6 })); W.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 14), 0, 0.075, 0.08, C.gold, o({ rx: Math.PI / 2, })); },
    whisky: (o) => { W.on(0, 0, 0, 0.08, 0.17, 0.06, M(0x8a5316, { transparent: true, opacity: 0.88, shine: 110 }), o({ r: 0.014 })); W.cyl(0, 0.168, 0, 0.026, 0.03, M(0x8a5316, { shine: 110 }), o({ rt: 0.015 })); W.cyl(0, 0.195, 0, 0.017, 0.045, C.black, o()); W.on(0, 0.04, 0.0305, 0.06, 0.08, 0.001, C.cream, o()); },
    vase: (o) => { W.lathe(0, 0, 0, [[0.055, 0], [0.09, 0.04], [0.125, 0.13], [0.12, 0.2], [0.07, 0.27], [0.05, 0.3], [0.06, 0.34], [0.05, 0.34]], M(0x3d6d8f, { shine: 70, side: THREE.DoubleSide }), o({ seg: 20 })); W.lathe(0, 0.12, 0, [[0.1245, 0], [0.127, 0.02], [0.1255, 0.04]], C.white, o({ seg: 20 })); },
    pouch: (o) => { W.lathe(0, 0, 0, [[0.001, 0], [0.055, 0.004], [0.065, 0.04], [0.045, 0.08], [0.02, 0.09], [0.045, 0.115]], M('fabric', { color: 0xc9708a, side: THREE.DoubleSide }), o({ seg: 12 })); W.geo(new THREE.TorusGeometry(0.022, 0.004, 5, 12), 0, 0.09, 0, C.gold, o({ rx: Math.PI / 2 })); },
    paper: (o) => { for (let i = 0; i < 3; i++) W.on(i * 0.008, i * 0.002, 0, 0.17, 0.0018, 0.08, i % 2 ? C.pink : C.cream, o({ ry: i * 0.08 })); W.on(0.015, 0.0062, 0, 0.09, 0.001, 0.045, C.gold, o({ ry: 0.16 })); },
    mikan: (o) => { W.ball(0, 0.034, 0, 0.042, C.orange, 0.82, o({ seg: 14 })); W.cyl(0, 0.066, 0, 0.006, 0.004, C.green, o({ seg: 6 })); },
    bag: (o) => { W.on(0, 0, 0, 0.28, 0.2, 0.12, M(0x8a4a2c, { shine: 40 }), o({ r: 0.03, seg: 2 })); W.on(0, 0.12, 0.058, 0.27, 0.075, 0.012, M(0x74391f, { shine: 40 }), o({ r: 0.005 })); W.on(0, 0.115, 0.067, 0.03, 0.03, 0.008, C.gold, o()); W.geo(new THREE.TorusGeometry(0.08, 0.008, 6, 16, Math.PI), 0, 0.19, 0, M(0x74391f), o()); },
    sake: (o) => { W.cyl(0, 0, 0, 0.052, 0.26, M(0x2c4a34, { shine: 100 }), o({ seg: 16 })); W.cyl(0, 0.26, 0, 0.052, 0.07, M(0x2c4a34, { shine: 100 }), o({ rt: 0.018, seg: 16 })); W.cyl(0, 0.33, 0, 0.018, 0.07, C.gold, o()); W.cyl(0, 0.07, 0, 0.0528, 0.14, C.paper, o({ seg: 16, open: true })); },
    figure: (o) => { W.cyl(0, 0, 0, 0.05, 0.012, C.black, o({ seg: 18 })); for (const s of [-1, 1]) { W.geo(new THREE.CapsuleGeometry(0.01, 0.06, 3, 6), s * 0.016, 0.05, 0, C.navy, o()); W.geo(new THREE.CapsuleGeometry(0.007, 0.05, 3, 6), s * 0.036, 0.125, 0, C.red, o({ rz: s * 0.7 })); } W.ball(0, 0.115, 0, 0.026, C.red, 1.25, o({ seg: 10 })); W.ball(0, 0.17, 0, 0.028, C.cream, 1, o({ seg: 12 })); W.ball(0, 0.18, -0.006, 0.031, C.yellow, 0.95, o({ seg: 10 })); },
    dict: (o) => { W.on(0, 0, 0, 0.14, 0.055, 0.2, C.red, o({ r: 0.006 })); W.on(0.006, 0.005, 0, 0.134, 0.045, 0.19, C.paper, o()); W.on(0.05, 0.03, 0.06, 0.06, 0.002, 0.11, C.cream, o({ ry: 0.2 })); },
  };
  // [名前, 金額の幅, 重さkg, 置き場所の候補, 形, 出る確率]
  const catalog = [
    ['お父さんの財布', [8000, 42000], 0.2, ['dining', 'rack', 'getabako', 'pcdesk'], 'wallet', 0.8], ['携帯ゲーム機', [15000, 38000], 0.4, ['kotatsu', 'kidbed', 'sofa'], 'handheld', 0.75], ['ノートパソコン', [25000, 90000], 1.6, ['pcdesk', 'dining'], 'laptop', 0.65], ['タブレット', [12000, 60000], 0.5, ['sofa', 'kidbed', 'counter', 'cupboard'], 'tablet', 0.45],
    ['高級腕時計', [80000, 420000], 0.2, ['dresser', 'pcdesk', 'getabako', 'cabinet'], 'watch', 0.45], ['一眼カメラ', [30000, 110000], 0.9, ['shelf', 'cabinet'], 'camera', 0.55], ['ゲーム機本体', [20000, 55000], 3.2, ['tvtop'], 'console', 0.6], ['レアカードのファイル', [2000, 260000], 0.7, ['desk', 'shelf'], 'cards', 0.5],
    ['招き猫の貯金箱', [3000, 32000], 2.0, ['getabako', 'cabinet', 'counter', 'granny'], 'neko', 0.7], ['お父さんの秘蔵ウイスキー', [6000, 70000], 1.4, ['shelf', 'cupboard', 'counter'], 'whisky', 0.55], ['床の間の壺(鑑定前)', [500, 350000], 5.5, ['tokonoma', 'granny', 'shelf'], 'vase', 0.85], ['おばあちゃんの巾着', [10000, 80000], 0.3, ['zataku', 'granny'], 'pouch', 0.7],
    ['商品券', [1000, 20000], 0, ['zataku', 'dining', 'rack'], 'paper', 0.5], ['ブランドのハンドバッグ', [12000, 180000], 0.8, ['dresser', 'cabinet', 'sofa'], 'bag', 0.45], ['もらい物の大吟醸', [4000, 18000], 1.6, ['counter', 'cupboard', 'granny'], 'sake', 0.4], ['限定フィギュア', [3000, 90000], 0.3, ['desk', 'shelf', 'pcdesk'], 'figure', 0.45], ['へそくり入りの辞書', [10000, 120000], 1.1, ['shelf', 'desk'], 'dict', 0.35],
  ];
  const used = new Set();
  const place = (name, value, weight, p, shape) => { const g = make(shapes[shape]); g.position.set(...p); g.rotation.y = rng.range(-0.5, 0.5); W.scene.add(g); info.items.push({ name, value, weight, shape, pos: V(p[0], p[1] + g.userData.h / 2, p[2]), floor: p[1] > 2.8 ? 1 : 0, mesh: g, taken: false }); };
  for (const [name, range, weight, keys, shape, p] of catalog) {
    const list = keys.flatMap((k) => info.spots[k] || []).filter((q) => !used.has(q)), hit = rng.chance(p), q = list.length ? rng.pick(list) : null, value = Math.round(rng.range(...range) / 100) * 100;
    if (!hit || !q) continue;
    used.add(q); place(name, value, weight, q, shape);
  }
  { const k = info.spots.kotatsu[0]; place('みかん', 40, 0.1, [k[0] - 0.12, k[1], k[2] + 0.3], 'mikan'); }

  // ---------- 散らかり ----------
  const litter = [
    ['服', null, (x, y, z, ry) => W.cloth(x, y, z, rng.range(0.4, 0.62), rng.range(0.34, 0.5), 0.085, rng.pick(K.cloths), { ry })],
    ['雑誌', null, (x, y, z, ry) => { W.on(x, y, z, 0.21, 0.009, 0.28, rng.pick(K.colors), { ry }); W.on(x, y + 0.009, z, 0.17, 0.0015, 0.1, C.white, { ry }); }],
    ['靴下', null, (x, y, z, ry) => { const m = rng.pick(K.colors); W.soft(x, y, z, 0.075, 0.028, 0.17, m, { ry, seg: 4 }); W.soft(x + Math.sin(ry + 1) * 0.09, y, z + Math.cos(ry + 1) * 0.09, 0.07, 0.026, 0.12, m, { ry: ry + 1, seg: 4 }); }],
    ['チラシ', null, (x, y, z, ry) => { W.on(x, y, z, 0.21, 0.002, 0.297, rng.pick([C.paper, C.cream, C.yellow]), { ry }); W.on(x, y + 0.002, z, 0.17, 0.001, 0.05, C.red, { ry }); }],
    ['ペットボトル', 'can', (x, y, z, ry) => { W.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 10), x, y + 0.032, z, C.pet, { rx: Math.PI / 2, ry }); W.geo(new THREE.CylinderGeometry(0.033, 0.033, 0.06, 10), x, y + 0.033, z, C.green, { rx: Math.PI / 2, ry }); W.geo(new THREE.CylinderGeometry(0.013, 0.03, 0.05, 10), x + Math.sin(ry) * 0.105, y + 0.032, z + Math.cos(ry) * 0.105, C.pet, { rx: Math.PI / 2, ry }); }],
    ['レジ袋', 'bag', (x, y, z, ry) => { W.cloth(x, y, z, 0.32, 0.28, 0.13, C.bag, { ry }); for (const s of [-1, 1]) W.geo(new THREE.TorusGeometry(0.04, 0.008, 4, 8, Math.PI), x + s * 0.07, y + 0.05, z, C.bag, { ry }); }],
    ['空き缶', 'can', (x, y, z, ry) => { const m = rng.pick([C.metal, C.red, C.green]); W.cyl(x, y, z, 0.032, 0.115, m, { seg: 12 }); W.cyl(x, y + 0.115, z, 0.032, 0.006, C.metal, { rt: 0.027, seg: 12 }); }],
    ['ぴよぴよ玩具', 'toy', (x, y, z, ry) => { W.ball(x, y + 0.05, z, 0.055, C.yellow, 0.9); W.ball(x + Math.sin(ry) * 0.03, y + 0.115, z + Math.cos(ry) * 0.03, 0.036, C.yellow); W.geo(new THREE.ConeGeometry(0.014, 0.03, 6), x + Math.sin(ry) * 0.072, y + 0.112, z + Math.cos(ry) * 0.072, C.orange, { rx: Math.PI / 2, ry }); }],
    ['ブロック', 'block', (x, y, z, ry) => { for (let i = 0; i < 4; i++) { const bx = x + Math.sin(ry + i * 1.7) * 0.07, bz = z + Math.cos(ry + i * 1.7) * 0.07, m = rng.pick(K.colors); W.on(bx, y, bz, 0.05, 0.026, 0.026, m, { ry: ry + i }); W.cyl(bx, y + 0.026, bz, 0.008, 0.006, m, { seg: 7 }); } }],
  ];
  const stood = Object.values(info.stations);
  for (const r of info.rooms) {
    const y = r.floor ? F2 : F1, kid = r.key === 'kid';
    for (let i = 0; i < r.litter; i++) {
      const x = rng.range(r.x0 + 0.35, r.x1 - 0.35), z = rng.range(r.z0 + 0.35, r.z1 - 0.35), t = rng.int(0, kid ? 8 : 6), ry = rng.range(0, 6.28);
      if (W.blocked(x, z, y - 0.4, 1.2, 0.17) || (info.stairs && Math.abs(x - info.stairs.x) < 0.65 && z > info.stairs.z1 - 0.1 && z < info.stairs.z0 + 0.1)) continue;
      const [label, noise, put] = litter[t], up = info.rugs.some((q) => !r.floor && x > q[0] && x < q[1] && z > q[2] && z < q[3]) ? 0.031 : 0.002;
      if (noise && stood.some((s) => s.floor === r.floor && Math.hypot(s.x - x, s.z - z) < 0.3)) continue;
      put(x, y + up, z, ry);
      if (noise) info.noisy.push({ x, z, floor: r.floor, kind: noise, label });
    }
  }
  // 子供部屋のピアニカ
  { const r = info.rooms.find((q) => q.key === 'kid'), y = r.floor ? F2 : F1; for (let i = 0; i < 60; i++) { const x = rng.range(r.x0 + 0.5, r.x1 - 0.5), z = rng.range(r.z0 + 0.4, r.z1 - 0.4); if (W.blocked(x, z, y - 0.4, 1.2, 0.27)) continue; W.on(x, y, z, 0.44, 0.045, 0.13, M(0x6fb0c9, { shine: 50 }), { r: 0.012 }); W.on(x, y + 0.045, z + 0.018, 0.4, 0.008, 0.085, C.white, {}); for (let q = 0; q < 13; q++) if (![2, 6, 9, 13].includes(q)) W.on(x - 0.185 + q * 0.0305, y + 0.052, z - 0.004, 0.014, 0.008, 0.045, C.black); info.noisy.push({ x, z, floor: r.floor, kind: 'pianica', label: 'ピアニカ' }); info.pianica = V(x, y, z); break; } }

  // ---------- 鳴る床、鍵、合鍵 ----------
  info.creaks = rng.shuffle(info.creakSpots).slice(0, 7).map(([x, z, floor]) => ({ x, z, floor }));
  W.on(info.stone.x, 0, info.stone.z, 0.22, 0.07, 0.18, M('concrete'), { r: 0.03 }); for (let i = 0; i < 7; i++) W.ball(info.stone.x + rng.range(-0.2, 0.2), 0.02, info.stone.z + rng.range(-0.2, 0.2), rng.range(0.022, 0.035), C.gray, 0.7, { seg: 7, seg2: 5 });
  const hide = [
    ...info.pots.map((p) => K.act('pot', '植木鉢', [p.x, p.y, p.z], { reach: 2.0 })), K.act('mat', '玄関マット', [info.mat.x, info.mat.y, info.mat.z], { reach: 2.0 }), K.act('post', '郵便受け', [info.postPos.x, info.postPos.y, info.postPos.z], { reach: 2.0 }),
    K.act('pebble', '庭の小石', [info.stone.x, info.stone.y, info.stone.z], { reach: 2.1 }), K.act('acback', '室外機の裏', info.acs[0].toArray(), { reach: 2.0 }), info.acts.find((a) => a.kind === 'shed'), info.acts.find((a) => a.kind === 'bell'),
  ];
  const E = info.entries;
  for (const e of E) e.open = rng.chance(e.p);
  const hasKey = rng.chance(0.5), at_ = rng.pick(hide);
  info.key = { at: hasKey ? at_ : null, spots: hide, found: false };
  // 地上の入口は、合鍵で開く玄関も入れて必ず2つ以上使える
  const usable = () => E.filter((e) => !e.floor && (e.open || (e.id === 'front' && info.key.at))).length;
  for (const e of rng.shuffle(E.filter((q) => !q.floor && q.id !== 'front'))) { if (usable() >= 2) break; e.open = true; }
  for (const e of E) if (e.door) { e.door.locked = !e.open; e.door.entry = e; }
  S.finishSmall();
  info.usable = usable;
  return info;
}
