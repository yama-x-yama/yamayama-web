// 家を1軒組み立てる:間取り(layouts.js)を選び、お宝・散らかり・鍵・合鍵の場所を決める
import * as THREE from 'three';
import { F1, F2, makeRng } from './util.js';
import { makeKit, V } from './kit.js';
import { makeShell } from './shell.js';
import { LAYOUTS, LAYOUT_IDS } from './layouts.js';
import { mergeBy } from './world.js';
import { placeLife } from './life.js';
import { makeItems } from './items.js';
import { placeStones, collectPanes } from './stones.js';

const SURNAMES = ['佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤', '吉田', '山田', '佐々木', '松本', '井上', '木村', '清水', '斎藤', '森', '橋本'];

// 正面をこちらに向けたまとまり
const turned = (g, ry = 0) => { const q = new THREE.Group(); g.position.set(0, 0, 0); g.rotation.y = -ry; q.add(g); return q; };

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
    for (const q of pairs) { const x = neat ? q.nx : q.x, z = neat ? q.nz : q.z, ry = neat ? Math.PI : q.ry, s = Math.sin(ry), c = Math.cos(ry); for (const kx of [-0.055, 0.055]) K.shoe(x + kx * c, 0.1, z - kx * s, ry + kx * 0.6, q.m, { into: parts }); }
    const g = new THREE.Group(); mergeBy(parts).forEach((m) => { m.receiveShadow = true; g.add(m); }); g.visible = !neat; W.scene.add(g); return g;
  };
  K.act('shoesTidy', '玄関の靴', [tcx, 0.16, tz0 + 0.36], { messy: shoeGroup(false), neat: shoeGroup(true) });
  for (let i = 0; i < 2; i++) K.slippers(tcx - 0.28 + i * 0.3, F1, tz0 - 0.2, Math.PI + rng.range(-0.2, 0.2), i ? C.teal : C.pink);

  // ---------- 冷蔵庫はプリンと麦茶に分ける ----------
  for (const a of info.acts.filter((q) => q.kind === 'fridge')) { info.fridge = a.pos.clone(); a.kind = 'pudding'; a.pos.y += 0.16; info.acts.push({ ...a, kind: 'tea', pos: a.pos.clone().setY(a.pos.y - 0.46) }); }

  // ---------- 置いてあるお宝 ----------
  const { shapes, make } = makeItems(K); info.makeItem = (shape) => (typeof shape === 'object' ? (shape.isObject3D ? turned(shape.clone(), 0) : shape.parts ? W.copyMover(shape) : turned(W.lift(shape).clone(), shape.ry)) : make(shapes[shape] || shapes.pouch)); // 小物や動く物は、そのままの形を写す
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
    ['服', null, (x, y, z, ry) => W.wear(x, y, z, rng.range(0.4, 0.62), rng.range(0.34, 0.5), 0.085, rng.pick(K.cloths), { ry }), ['脱ぎっぱなしの服', 300, 0.4]],
    ['雑誌', null, (x, y, z, ry) => { const i = K.colors.indexOf(rng.pick(K.colors)); W.on(x, y, z, 0.21, 0.008, 0.28, C.paper, { ry }); W.label(x, y + 0.0085, z, 0.21, 0.28, `mag${i % 3}`, { lay: 1, ry, gloss: 0.5 }); }, ['読みかけの雑誌', 180, 0.3]],
    ['靴下', null, (x, y, z, ry) => { const m = rng.pick(K.colors); W.wear(x, y, z, 0.44, 0.44, 0.05, m, { ry, kind: 'sock' }); W.wear(x + Math.sin(ry + 1) * 0.1, y, z + Math.cos(ry + 1) * 0.1, 0.42, 0.42, 0.06, m, { ry: ry + 2.2, kind: 'sock' }); }, ['丸まった靴下', 0, 0.1]],
    ['チラシ', null, (x, y, z, ry) => { const i = [C.paper, C.cream, C.yellow].indexOf(rng.pick([C.paper, C.cream, C.yellow])); W.label(x, y + 0.003, z, 0.21, 0.28, ['notice', 'bill', 'chirashi'][i], { lay: 1, ry }); }, ['床のチラシ', 0, 0]],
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
      const [label, noise, put, good] = litter[t], up = info.rugs.some((q) => !r.floor && x > q[0] && x < q[1] && z > q[2] && z < q[3]) ? 0.031 : 0.002;
      if (noise && stood.some((s) => s.floor === r.floor && Math.hypot(s.x - x, s.z - z) < 0.3)) continue;
      let rec = null; if (noise && noise !== 'block') rec = W.movable({ name: label, kind: noise === 'can' ? (label === '空き缶' ? 'can' : 'plastic') : noise, mass: noise === 'bag' ? 0.15 : noise === 'toy' ? 0.1 : 0.05, hold: true }, () => put(x, y + up, z, ry)); else if (good) W.prop({ id: label, name: good[0], value: good[1], weight: good[2] }, () => put(x, y + up, z, ry)); else put(x, y + up, z, ry);
      if (noise) info.noisy.push({ x, z, y, floor: r.floor, kind: noise, label, rec });
    }
  }
  // 子供部屋のピアニカ
  { const r = info.rooms.find((q) => q.key === 'kid'), y = r.floor ? F2 : F1; for (let i = 0; i < 60; i++) { const x = rng.range(r.x0 + 0.5, r.x1 - 0.5), z = rng.range(r.z0 + 0.4, r.z1 - 0.4); if (W.blocked(x, z, y - 0.4, 1.2, 0.27)) continue; W.on(x, y, z, 0.44, 0.045, 0.13, M(0x6fb0c9, { shine: 50 }), { r: 0.012 }); W.on(x, y + 0.045, z + 0.018, 0.4, 0.008, 0.085, C.white, {}); for (let q = 0; q < 13; q++) if (![2, 6, 9, 13].includes(q)) W.on(x - 0.185 + q * 0.0305, y + 0.052, z - 0.004, 0.014, 0.008, 0.045, C.black); info.noisy.push({ x, z, y, floor: r.floor, kind: 'pianica', label: 'ピアニカ' }); info.pianica = V(x, y, z); break; } }

  // ---------- 鳴る床、鍵、合鍵 ----------
  info.creaks = rng.shuffle(info.creakSpots).slice(0, 7).map(([x, z, floor]) => ({ x, z, floor }));
  W.on(info.stone.x, 0, info.stone.z, 0.22, 0.07, 0.18, M('concrete'), { r: 0.03 }); for (let i = 0; i < 21; i++) rng(); // 家の並びを変えないため、前と同じ数だけ引く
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
  // ---------- 大物と、棚の熊(家の並びを変えないよう、別の乱数で選ぶ) ----------
  const r2 = makeRng((force.seed || 1) ^ 0x51ed27), big = [['信楽焼のたぬき', [18000, 90000], 12, 'tanuki', 'stone'], ['ゴルフバッグ', [25000, 160000], 9, 'golf', 'metal'], ['ギターアンプ', [30000, 120000], 10, 'amp', 'wood'], ['新米10kg', [5000, 9000], 10, 'rice', 'soft']], own = (e = {}) => ({ ...e });
  info.big = []; const put = ([name, range, mass, shape, kind], x, y, z, ry) => { const value = Math.round(r2.range(...range) / 100) * 100; const rec = W.movable({ name, kind, mass, hold: true, at: [x, y, z, ry], loot: { name, value, shape } }, () => { shapes[shape](own); W.contact(0, 0, 0, 0.3, 0.3); }); info.big.push(rec); };
  const clearOf = (x, z, y, r) => !W.blocked(x, z, y - 0.4, 1.4, r) && W.movers.every((m) => m.box.min.y > y + 1 || m.box.max.y < y - 0.2 || Math.hypot(Math.max(m.box.min.x - x, 0, x - m.box.max.x), Math.max(m.box.min.z - z, 0, z - m.box.max.z)) > r) && W.doors.every((d) => Math.abs(d.y0 - y) > 1 || Math.hypot(d.pos.x - x, d.pos.z - z) > d.w * 0.5 + 0.42) && stood.every((s) => (s.floor ? F2 : F1) !== y || (Math.hypot(s.x - x, s.z - z) > 0.62 && !(s.seat && Math.hypot(s.seat[0] - x, s.seat[1] - z) < 0.55))) && W.hides.every((h) => Math.abs((h.floor ? F2 : F1) - y) > 1 || Math.hypot(h.stand.x - x, h.stand.z - z) > 0.6);
  { const f = info.front, at2 = [[-1.75, 0.75], [1.85, 0.7], [-1.95, 1.2], [2.0, 1.3], [-2.3, 0.8], [2.4, 0.8], [-1.5, 2.0], [1.6, 2.1]].map(([a, b]) => [f.x + a, f.z + b]).find(([x, z]) => x > info.plot[0] + 0.5 && x < info.plot[1] - 0.5 && clearOf(x, z, 0, 0.27) && W.ground(x, z, 0.2).h < 0.02 && info.climbs.every((c) => !c.up || Math.hypot(c.path[0][0] - x, c.path[0][2] - z) > 0.7)); if (at2 && r2.chance(0.75)) put(big[0], at2[0], 0, at2[1], r2.range(-0.25, 0.25)); }
  const rooms = r2.shuffle(info.rooms.filter((r) => ['ldk', 'washitsu', 'study', 'bedroom', 'kid', 'granny', 'hall', 'zashiki', 'living', 'storage'].includes(r.key) && (r.x1 - r.x0) * (r.z1 - r.z0) > 5)), pick2 = r2.shuffle(big.slice(1));
  for (const kind of pick2.slice(0, r2.chance(0.45) ? 2 : 1)) for (const r of rooms) {
    if (r.used) continue; const y = r.floor ? F2 : F1; let ok = null;
    for (let i = 0; i < 70 && !ok; i++) { const side = r2.int(0, 3), t = r2(), m = 0.3, x = side < 2 ? r.x0 + 0.4 + t * (r.x1 - r.x0 - 0.8) : side === 2 ? r.x0 + m : r.x1 - m, z = side < 2 ? (side ? r.z1 - m : r.z0 + m) : r.z0 + 0.4 + t * (r.z1 - r.z0 - 0.8); if (clearOf(x, z, y, 0.27) && Math.abs(W.ground(x, z, y + 0.1).h - y) < 0.01 && !(info.stairs && Math.abs(x - info.stairs.x) < 0.9 && z > info.stairs.z1 - 0.8 && z < info.stairs.z0 + 0.8)) ok = [x, z, side]; }
    if (ok) { r.used = true; put(kind, ok[0], y, ok[1], [0, Math.PI, Math.PI / 2, -Math.PI / 2][ok[2]]); break; }
  }
  { const q = r2.shuffle(['shelf', 'cabinet', 'getabako', 'tvtop'].flatMap((k) => info.spots[k] || []).filter((p) => !used.has(p)))[0]; if (q && r2.chance(0.7)) { used.add(q); place('木彫りの熊', Math.round(r2.range(2000, 48000) / 100) * 100, 3.4, q, 'bear'); } }
  // ---------- 家ごとの小さなお宝と、屋根の上のごほうび(これも別の乱数) ----------
  { const r3 = makeRng((force.seed || 1) ^ 0x2b992d), old = layout === 'engawa' || layout === 'hiraya', L = [['だるま(片目)', [800, 9000], 0.6, 'daruma', 1], ['こけし', [1500, 24000], 0.3, 'kokeshi', 1], ['古いラジオ', [2000, 30000], 1.3, 'radio', 1], ['将棋の駒', [1500, 60000], 0.4, 'shogi', 1], ['レコード「BEST HITS」', [500, 18000], 0.3, 'record', 0], ['お父さんのコロン', [2000, 9000], 0.2, 'cologne', 0], ['町内ゴルフのトロフィー', [0, 1500], 1.1, 'trophy', 0], ['万年筆', [5000, 80000], 0.1, 'pen', 2], ['運動会の金メダル', [0, 0], 0.1, 'medal', 0]];
    const free = r3.shuffle(['shelf', 'cabinet', 'getabako', 'tvtop', 'granny', 'counter', 'cupboard', 'rack', 'dresser', 'pcdesk', 'desk'].flatMap((k) => (info.spots[k] || []).map((p) => [k, p])).filter(([, p]) => !used.has(p))), pool = r3.shuffle(L.filter((q) => q[4] === 2 || q[4] === (old ? 1 : 0) || r3.chance(0.3)));
    for (const [, p] of free.slice(0, r3.int(3, 5))) { const q = pool.pop(); if (!q) break; used.add(p); const g = make(shapes[q[3]]); g.position.set(...p); g.rotation.y = r3.range(-0.4, 0.4) + (p[3] || 0); W.scene.add(g); info.items.push({ name: q[0], value: Math.round(r3.range(...q[1]) / 100) * 100, weight: q[2], shape: q[3], pos: V(p[0], p[1] + g.userData.h / 2, p[2]), floor: p[1] > 2.8 ? 1 : 0, mesh: g, taken: false }); }
    const roofs = W.surfaces.filter((s) => s.kind === 'roof' && s.x1 - s.x0 > 3 && s.z1 - s.z0 > 1.5), up = (id, o) => { const s = r3.pick(roofs), x = r3.range(s.x0 + 0.9, s.x1 - 0.9), z = r3.range(s.z0 + 0.6, s.z1 - 0.6), h = (a, b) => (typeof s.h === 'function' ? s.h(a, b) : s.h); if (roofs.some((q) => q !== s && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && (typeof q.h === 'function' ? q.h(x, z) : q.h) > h(x, z))) return; K.good(id, x, h(x, z) - 0.012, z, r3.range(0, 6), o); };
    if (roofs.length) { up('nest', { value: Math.round(r3.range(9000, 90000) / 100) * 100 }); if (r3.chance(0.6)) up('ball', {}); } }
  placeStones(W, M, info, force.seed, force.pouch); placeLife(K, force.seed, used); collectPanes(W, info);
  info.usable = usable;
  return info;
}
