// 家具と小物の部品集。どの間取りからも使う。正面は face:'s'(+z) 'n' 'e'(+x) 'w'
import * as THREE from 'three';
import { F1, F2 } from './util.js';
import { rollLoot } from './loot.js';
import { textTexture } from './textures.js';
import { lambert, mergeBy } from './world.js';
import { makeGoods } from './goods.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const ANG = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };
const PI = Math.PI;

export function makeKit(W, rng, info) {
  const M = (k, o) => W.mat(k, o);
  const C = {
    frame: M(0x8d9298, { shine: 40 }), white: M(0xf3f1ea), gloss: M(0xf4f4f0, { shine: 70 }), black: M(0x1e1e21), blackGloss: M(0x141416, { shine: 90 }), metal: M(0xc6cacd, { shine: 80, metal: 0.85, kind: 'brushed' }), chrome: M(0xdde1e4, { shine: 110, metal: 1 }), rubber: M(0x1b1b1d, { kind: 'rough' }), screen: M(0x10141a, { shine: 118 }), dark: M(0x3a3c40),
    walnut: M('walnut'), oak: M('oak'), maple: M('maple'), dwood: M('darkwood'), wwood: M('whitewood'), cherry: M('cherry'),
    red: M(0xb5392f), blue: M(0x35608f), green: M(0x4e7a4a), yellow: M(0xd9b13b), pink: M(0xd89aa6), pinkfur: M(0xd89aa6, { kind: 'fur' }), gray: M(0x7f8286), navy: M(0x2c3550), brown: M(0x6a4a34), orange: M(0xe08a2e), beige: M(0xcbb99a), cream: M(0xe9e0c8), teal: M(0x4f8a86),
    paper: M(0xefebe0, { kind: 'paper' }), leaf: M('leaf'), leafDry: (W.leafDry = M('leaf', { color: 0xd8b878 })), cardboard: M('cardboard'), bag: M(0xdfe6ea, { transparent: true, opacity: 0.72, shine: 40 }), pet: M(0xcfe6ee, { transparent: true, opacity: 0.45, shine: 90 }), tea: M(0x7a4a1c, { transparent: true, opacity: 0.8 }),
    glass: M(0xbfe0ee, { transparent: true, opacity: 0.2, depthWrite: false, shine: 90 }), terracotta: M(0xa4603f, { kind: 'rough' }), gold: M(0xe0ac3e, { shine: 85, metal: 0.9 }), brass: M(0xc79a48, { shine: 70, metal: 0.8, kind: 'brushed' }), hide: M(0x7a4628, { shine: 38, kind: 'leather' }), glaze: M(0xf2efe6, { shine: 90, kind: 'glaze' }), china: M(0xf6f4ee, { shine: 98 }), ware: M(0x3f648a, { shine: 92, kind: 'glaze' }), mirror: M(0xb7ccd6, { emissive: 0x1a2226, shine: 100 }),
  };
  const colors = [C.red, C.blue, C.green, C.yellow, C.pink, C.gray, C.navy, C.white, C.beige, C.orange, C.teal];
  const cloths = [M('fabric', { color: 0x7f8fa8 }), M('fabric', { color: 0xb86f6a }), M('fabric', { color: 0xe6e1d4 }), M('fabric', { color: 0x4d5a52 }), M('fabric', { color: 0x3b4258 }), M('fabric', { color: 0xc9a66a }), M('stripe')];
  const fab = (c) => M('fabric', { color: c });
  const floorNo = (y) => (y > 2.8 ? 1 : 0);

  // 向きを持った置き場所
  function at(x, y, z, face = 's') {
    const a = ANG[face], c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a));
    const P = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c], R = (o) => ({ ...o, ry: (o.ry || 0) + a });
    const f = {
      x, y, z, a, face,
      p: (dx, dy, dz) => { const q = P(dx, dz); return [q[0], y + dy, q[1]]; },
      b: (dx, dy, dz, w, h, d, m, o = {}) => { const q = P(dx, dz); return W.on(q[0], y + dy, q[1], w, h, d, m, R(o)); },
      r: (dx, dy, dz, w, h, d, m, r = 0.02, o = {}) => { const q = P(dx, dz); return W.on(q[0], y + dy, q[1], w, h, d, m, R({ ...o, r })); },
      cyl: (dx, dy, dz, r, h, m, o = {}) => { const q = P(dx, dz); W.cyl(q[0], y + dy, q[1], r, h, m, R(o)); },
      // 横向きの筒(中心で指定)
      bar: (dx, dy, dz, r, len, m, dir = 'x') => { const q = P(dx, dz); W.geo(new THREE.CylinderGeometry(r, r, len, 8), q[0], y + dy, q[1], m, dir === 'x' ? { rz: PI / 2, ry: a } : { rx: PI / 2, ry: a }); },
      ball: (dx, dy, dz, r, m, sy = 1, o = {}) => { const q = P(dx, dz); W.ball(q[0], y + dy, q[1], r, m, sy, R(o)); },
      lathe: (dx, dy, dz, pts, m, o = {}) => { const q = P(dx, dz); W.lathe(q[0], y + dy, q[1], pts, m, R(o)); },
      soft: (dx, dy, dz, w, h, d, m, o = {}) => { const q = P(dx, dz); W.soft(q[0], y + dy, q[1], w, h, d, m, R(o)); },
      geo: (g, dx, dy, dz, m, o = {}) => { const q = P(dx, dz); W.geo(g, q[0], y + dy, q[1], m, R(o)); },
      plane: (dx, dy, dz, w, h, m, o = {}) => { const q = P(dx, dz); W.plane(q[0], y + dy, q[1], w, h, m, a + (o.ry || 0), o.rx || 0, o); },
      torus: (dx, dy, dz, r, t, m, o = {}) => { const q = P(dx, dz); W.geo(new THREE.TorusGeometry(r, t, 6, o.seg || 14, o.arc || PI * 2), q[0], y + dy, q[1], m, R(o)); },
      // 当たり判定と床の影
      col: (dx, dy, dz, w, h, d, opaque = true) => { const q = P(dx, dz), sw = s !== 0; const hw = (sw ? d : w) / 2, hd = (sw ? w : d) / 2; if (dy < 0.3) W.contact(q[0], y, q[1], hw * 2, hd * 2); return W.addCollider(q[0] - hw, q[0] + hw, y + dy, y + dy + h, q[1] - hd, q[1] + hd, opaque); },
      label: (dx, dy, dz, w, h, n, o = {}) => { const q = P(dx, dz); W.label(q[0], y + dy, q[1], w, h, n, R(o)); },
      wrap: (dx, dy, dz, r, h, arc, n, o = {}) => { const q = P(dx, dz); W.wrap(q[0], y + dy, q[1], r, h, arc, n, R(o)); },
      loft: (dx, dy, dz, rings, m, o = {}) => { const q = P(dx, dz); W.loft(q[0], y + dy, q[1], rings, m, R(o)); },
      tube: (dx, dy, dz, pts, r, m, o = {}) => { const q = P(dx, dz); W.tube(q[0], y + dy, q[1], pts, r, m, R(o)); },
      slab: (dx, dy, dz, pts, d, m, o = {}) => { const q = P(dx, dz); W.slab(q[0], y + dy, q[1], pts, d, m, R(o)); },
      good: (id, dx, dy, dz, ry = 0, o = {}) => { const q = P(dx, dz); return K.good(id, q[0], y + dy, q[1], a + ry, o); },
      shade: (dx, dz, w, d) => { const q = P(dx, dz), sw = s !== 0; W.contact(q[0], y, q[1], sw ? d : w, sw ? w : d); },
    };
    return f;
  }

  const K = { W, M, C, V, rng, info, colors, cloths, fab, at, F1, F2 };
  // 置いてあるお宝の候補地、触れる物、隠れ場所、引き出し
  info.spots = info.spots || {};
  makeGoods(K); const burn = (n) => { for (let i = 0; i < n; i++) rng(); }; // 家の並びを変えないため、前と同じ数だけ引く
  const DS = THREE.DoubleSide, SPINE = [0x7a2a26, 0x26466a, 0xe4dcc6, 0x2f5a42, 0xd9a62a, 0x4a3a5e, 0xc8cdd2, 0xb8543a].map((c) => M(c, { kind: 'paper' }));
  // 本1冊(背表紙つき)。i で表紙が決まる
  const book = (f, x, y, z, w, h, d, i, lean = 0) => { f.b(x, y, z, w, h, d, SPINE[i % 8], { rz: -lean }); if (w > 0.02) f.label(x, y + h / 2, z + d / 2 + 0.0008, w - 0.001, h - 0.002, `sp${i % 8}`, { rz: -lean, gloss: 0.3 }); };
  // 段ボール箱。ガムテープと送り状つき
  const carton = (f, x, y, z, w, h, d, name, o = {}) => { f.b(x, y, z, w, h, d, C.cardboard, o); f.b(x, y + h, z, 0.05, 0.0012, d + 0.002, C.beige, o); for (const s of [-1, 1]) f.b(x, y + h * 0.78, z + s * (d / 2 + 0.0006), 0.05, h * 0.22, 0.0012, C.beige, o); if (name) f.label(x + (name === 'mikanbako' ? 0 : w * 0.24), y + h * (name === 'mikanbako' ? 0.42 : 0.5), z + d / 2 + 0.002, ...(name === 'mikanbako' ? [w * 0.86, w * 0.86 * 0.61] : name === 'waremono' ? [0.07, 0.09] : [0.12, 0.08]), name, o); };
  K.spot = (key, p) => { (info.spots[key] = info.spots[key] || []).push(p); };
  K.act = (kind, name, p, o = {}) => { const a = { kind, name, pos: V(...p), floor: floorNo(p[1]), ...o }; info.acts.push(a); return a; };
  K.hide = (name, x, y, z, yaw, stand, check, o = {}) => W.hides.push({ name, floor: floorNo(y + 0.3), pos: V(x, y, z), yaw, stand: V(...stand), check: V(...(check || stand)), ...o });
  K.box = (name, p, face, table) => {
    const off = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[face], parts = [], q = off[0] !== 0;
    W.box(0, 0, 0, q ? 0.24 : 0.42, 0.13, q ? 0.42 : 0.24, C.maple, { into: parts });
    W.box(0, 0.058, 0, q ? 0.2 : 0.38, 0.02, q ? 0.38 : 0.2, C.black, { into: parts });
    const drawer = new THREE.Group(); mergeBy(parts).forEach((m) => drawer.add(m));
    drawer.position.set(p[0] + off[0] * 0.07, p[1], p[2] + off[1] * 0.07); drawer.visible = false;
    W.scene.add(drawer);
    const c = { name, floor: floorNo(p[1]), pos: V(p[0] + off[0] * 0.04, p[1], p[2] + off[1] * 0.04), loot: rollLoot(rng, table), opened: false, noticed: false, mesh: drawer };
    info.containers.push(c);
    return c;
  };
  // 動く・消える物(1つのまとまり)
  K.prop = (x, y, z, build, ry = 0) => {
    const parts = [], g = new THREE.Group();
    build((px, py, pz, w, h, d, m, o = {}) => W.on(px, py, pz, w, h, d, m, { ...o, into: parts }), parts);
    mergeBy(parts).forEach((m) => { m.receiveShadow = true; g.add(m); });
    g.position.set(x, y, z); g.rotation.y = ry; W.scene.add(g);
    return g;
  };

  // ---------- 壁の小物 ----------
  const poster = (x, y, z, w, h, lines, opts, face) => { W.plane(x, y, z, w, h, lambert({ map: textTexture(lines, opts) }), ANG[face]); };
  K.poster = (x, y, z, w, h, lines, opts, face, o = {}) => K.good('poster', x, y, z, ANG[face], { ...o, name: o.name || `「${lines.join('')}」のポスター`, build: () => poster(x, y, z, w, h, lines, opts, face) });
  K.frame = (x, y, z, w, h, lines, opts, face) => K.good('frame', x, y, z, ANG[face], { name: `「${lines.join('')}」の額`, build: () => { const f = at(x, y, z, face); for (const s of [-1, 1]) { f.r(0, s * (h / 2 + 0.012) - 0.0175, 0.004, w + 0.07, 0.035, 0.026, C.dwood, 0.006); f.r(s * (w / 2 + 0.018), -h / 2, 0.004, 0.035, h, 0.026, C.dwood, 0.006); } f.b(0, -h / 2, -0.004, w, h, 0.012, C.cream); poster(...f.p(0, 0, 0.006), w, h, lines, opts, face); } });
  K.calendar = (x, y, z, face) => K.good('calendar', x, y, z, ANG[face], { build: () => {
    const f = at(x, y, z, face); f.b(0, 0.26, 0.006, 0.38, 0.02, 0.014, C.metal);
    const p = f.p(0, 0, 0.012);
    poster(p[0], p[1], p[2], 0.38, 0.54, [], { w: 260, h: 370, draw: (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 150); gr.addColorStop(0, '#8fb3d0'); gr.addColorStop(1, '#e8eef0'); g.fillStyle = gr; g.fillRect(0, 0, 260, 150);
      g.fillStyle = '#5a6f86'; g.beginPath(); g.moveTo(40, 150); g.lineTo(130, 45); g.lineTo(220, 150); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(105, 74); g.lineTo(130, 45); g.lineTo(155, 74); g.lineTo(140, 84); g.lineTo(130, 72); g.lineTo(118, 84); g.fill();
      g.fillStyle = '#b8463c'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText('12月', 130, 182); g.font = '16px sans-serif';
      for (let d = 1; d <= 31; d++) { const c = (d + 1) % 7; g.fillStyle = c === 0 ? '#c0392b' : c === 6 ? '#2f6fa8' : '#333'; g.fillText(d, 28 + c * 34, 214 + Math.floor((d + 1) / 7) * 29); }
      g.strokeStyle = '#d33'; g.lineWidth = 3; g.beginPath(); g.arc(28 + 5 * 34, 208 + 3 * 29, 14, 0, 7); g.stroke();
    } }, face);
  } });
  K.clock = (x, y, z, face) => K.good('clock', x, y, z, ANG[face]);
  // スイッチ(部屋の明かりを操作できる)
  K.sw = (x, y, z, face, room) => { const f = at(x, y + 1.15, z, face); f.r(0, -0.06, 0.005, 0.075, 0.12, 0.012, C.gloss, 0.004); f.b(0, -0.03, 0.013, 0.036, 0.06, 0.006, C.paper); f.b(0, 0.018, 0.017, 0.006, 0.004, 0.002, C.green); if (room) K.act('light', '明かり', f.p(0, 0, 0.03), { room }); };
  K.outlet = (x, y, z, face, cord) => { const f = at(x, y + 0.25, z, face); f.r(0, -0.06, 0.005, 0.07, 0.12, 0.01, C.gloss, 0.004); for (const dy of [-0.025, 0.025]) for (const dx of [-0.008, 0.008]) f.b(dx, dy - 0.006, 0.011, 0.003, 0.012, 0.002, C.dark); if (cord) { f.b(0, 0.012, 0.025, 0.03, 0.03, 0.03, C.white); f.bar(cord / 2, -0.24, 0.05, 0.006, Math.abs(cord), C.white); f.cyl(0, -0.24, 0.04, 0.006, 0.26, C.white, { seg: 5 }); } };
  K.aircon = (x, y, z, face) => { const f = at(x, y, z, face); f.r(0, 0, 0.11, 0.8, 0.27, 0.21, C.gloss, 0.05, { seg: 2 }); f.b(0, 0.02, 0.19, 0.7, 0.03, 0.05, C.dark); f.b(0, 0.055, 0.217, 0.74, 0.004, 0.004, C.gray); f.cyl(0.44, 0.0, 0.05, 0.035, 0.22, C.white); };
  K.interphone = (x, y, z, face) => { const f = at(x, y, z, face); f.r(0, 0, 0.015, 0.15, 0.2, 0.03, C.gloss, 0.012); f.b(0, 0.09, 0.032, 0.1, 0.075, 0.004, C.blackGloss); f.cyl(0.03, 0.03, 0.032, 0.012, 0.004, C.green, { rx: PI / 2 }); };
  K.panel = (x, y, z, face) => { const f = at(x, y, z, face); f.r(0, 0, 0.012, 0.13, 0.13, 0.024, C.gloss, 0.008); f.b(0, 0.065, 0.026, 0.08, 0.04, 0.003, M(0x20382c, { emissive: 0x1c4a30 })); f.b(0, 0.02, 0.026, 0.05, 0.02, 0.005, C.orange); };
  K.lamp = (x, y, z, room, o = {}) => {
    const color = o.color || 0xffe3b8, m = lambert({ color: 0xfff8e8, emissive: color, emissiveIntensity: 0 });
    const f = at(x, y, z), type = o.type || 'round';
    if (type === 'round') { f.cyl(0, -0.03, 0, 0.27, 0.03, C.wwood, { seg: 24 }); f.lathe(0, -0.11, 0, [[0.001, 0], [0.14, 0.006], [0.22, 0.03], [0.25, 0.08]], m, { seg: 24 }); }
    else if (type === 'washi') { f.cyl(0, -0.38, 0, 0.008, 0.38, C.black, { seg: 5 }); f.b(0, -0.6, 0, 0.44, 0.2, 0.44, m); for (const s of [-1, 1]) for (const dy of [-0.61, -0.41]) { f.b(s * 0.22, dy, 0, 0.02, 0.02, 0.46, C.dwood); f.b(0, dy, s * 0.22, 0.46, 0.02, 0.02, C.dwood); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.b(sx * 0.22, -0.61, sz * 0.22, 0.02, 0.22, 0.02, C.dwood); f.cyl(0, -0.95, 0, 0.003, 0.35, C.white, { seg: 4 }); f.ball(0, -0.96, 0, 0.012, C.white, 1.4); }
    else if (type === 'pendant') { f.cyl(0, -0.62, 0, 0.006, 0.62, C.black, { seg: 5 }); f.lathe(0, -0.86, 0, [[0.2, 0], [0.17, 0.09], [0.07, 0.2], [0.03, 0.25]], M(0x3c5a55, { side: THREE.DoubleSide })); f.ball(0, -0.8, 0, 0.06, m); }
    else if (type === 'bulb') { f.cyl(0, -0.3, 0, 0.005, 0.3, C.black, { seg: 5 }); f.lathe(0, -0.38, 0, [[0.18, 0], [0.12, 0.05], [0.03, 0.09]], M(0xe8e4d8, { side: THREE.DoubleSide })); f.ball(0, -0.37, 0, 0.045, m); }
    else { f.cyl(0, -0.012, 0, 0.09, 0.012, C.gloss, { seg: 18 }); f.cyl(0, -0.016, 0, 0.065, 0.006, m, { seg: 18 }); }
    info.lights.push({ pos: V(x, y - (type === 'washi' ? 0.75 : type === 'pendant' ? 0.95 : 0.4), z), room, color, power: o.power || 7, mat: m });
  };
  K.curtain = (c, y, z, face, m, o = {}) => { // 左右に束ねたカーテンとレース
    const f = at(c[0], y, c[1], face), w = o.w || 1.8, h = o.h || 2.05, cw = o.cw || 0.34, dm = M(m, { side: THREE.DoubleSide }), lace = M(0xffffff, { transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
    f.bar(0, h + 0.03, 0.06, 0.012, w + 0.3, C.wwood);
    const put = (dx, ww, mt, dz) => { const q = f.p(dx, h, dz); W.drape(q[0], q[1], q[2], ww, h - 0.02, mt, { ry: f.a, folds: Math.round(ww / 0.075), amp: 0.032 }); };
    put(-w / 2 - 0.02 + cw / 2 - 0.1, cw, dm, 0.08); put(w / 2 + 0.02 - cw / 2 + 0.1, cw, dm, 0.08);
    if (o.lace) put(o.lace > 0 ? w / 4 : -w / 4, w / 2, lace, 0.045);
    if (o.hide) { const s = o.hide; const q = f.p(s * (w / 2 + 0.08), 1.35, 0.12), st = f.p(s * (w / 2 - 0.15), 0, 0.62); K.hide(o.name || 'カーテンの裏', ...q, f.a + PI, st, st, { curtain: true }); }
  };
  K.shojiPair = (c, y, z, face, w = 1.8, h = 2.0) => { const f = at(c[0], y, c[1], face), m = M('shoji', { emissive: 0x2c2a22 }); for (const s of [-1, 1]) f.b(s * (w / 2 - 0.2), 0, 0.05 + (s > 0 ? 0.03 : 0), w * 0.27, h, 0.025, m); };

  // ---------- 椅子とテーブル ----------
  K.chair = (x, y, z, ry, m = C.oak, seat = fab(0x8a7a66)) => W.movable({ name: '椅子', kind: 'wood', mass: 4.2, split: 6, hold: true }, () => {
    const c = Math.cos(ry), s = Math.sin(ry), p = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c], o = { ry };
    let q = p(0, 0); W.on(q[0], y + 0.41, q[1], 0.42, 0.03, 0.41, m, { ...o, r: 0.012 }); W.soft(q[0], y + 0.435, q[1], 0.4, 0.05, 0.39, seat, { ...o, seg: 5, puff: 0.5 });
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { q = p(sx * 0.175, sz * 0.17); W.cyl(q[0], y, q[1], 0.014, 0.42, m, { rt: 0.02, seg: 7 }); }
    for (const sx of [-1, 1]) { q = p(sx * 0.18, -0.19); W.on(q[0], y + 0.42, q[1], 0.032, 0.44, 0.028, m, o); }
    for (const [dy, h] of [[0.55, 0.05], [0.67, 0.05], [0.78, 0.09]]) { q = p(0, -0.195); W.on(q[0], y + dy, q[1], 0.35, h, 0.018, m, { ...o, r: 0.006 }); }
    W.contact(x, y, z, 0.38, 0.38);
  });
  K.table = (x, y, z, w, d, h, m = C.oak, o = {}) => {
    W.on(x, y + h - 0.035, z, w, 0.035, d, m, { r: 0.012 });
    W.on(x, y + h - 0.1, z, w - 0.16, 0.065, d - 0.16, m);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) W.cyl(x + sx * (w / 2 - 0.07), y, z + sz * (d / 2 - 0.07), 0.022, h - 0.035, m, { rt: 0.032, seg: 8 });
    W.contact(x, y, z, w, d, 0.05);
    W.addCollider(x - w / 2, x + w / 2, y + h - 0.08, y + h, z - d / 2, z + d / 2, h > 0.5);
    if (o.spot) K.spot(o.spot, [x + w * 0.24, y + h + 0.003, z + d * 0.18]);
  };
  K.zabuton = (x, y, z, m = M('zabuton'), ry = 0) => W.movable({ name: '座布団', kind: 'soft', mass: 0.9, hold: true }, () => { W.soft(x, y, z, 0.56, 0.085, 0.56, m, { ry, puff: 0.6 }); W.contact(x, y, z, 0.52, 0.52, 0.08); });

  // ---------- 収納 ----------
  // 引き出しの段。rows 段 × cols 列
  function drawers(f, w, h, d, rows, cols, m, y0 = 0.06, handle = C.gold) {
    const rh = (h - y0 - 0.05) / rows, cw = (w - 0.04) / cols;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const dx = -w / 2 + 0.02 + cw * (c + 0.5), dy = y0 + r * rh;
      f.r(dx, dy + 0.006, d / 2 + 0.006, cw - 0.012, rh - 0.012, 0.022, m, 0.006);
      if (handle === C.gold) { f.torus(dx, dy + rh * 0.5, d / 2 + 0.024, 0.028, 0.0045, handle, { arc: PI, rz: PI, seg: 7 }); f.b(dx, dy + rh * 0.5, d / 2 + 0.019, 0.075, 0.012, 0.006, handle); } else f.r(dx, dy + rh - 0.055, d / 2 + 0.026, Math.min(0.16, cw * 0.5), 0.014, 0.02, handle, 0.006);
    }
  }
  K.tansu = (x, y, z, w, h, d, face, m = C.walnut, o = {}) => {
    const f = at(x, y, z, face); f.b(0, 0, 0, w - 0.03, 0.05, d - 0.03, C.dwood); f.b(0, 0.05, 0, w, h - 0.075, d, m); f.r(0, h - 0.028, 0.008, w + 0.025, 0.028, d + 0.025, m, 0.01);
    drawers(f, w, h, d, o.rows || 4, o.cols || 1, m, 0.06, o.handle || C.gold); f.col(0, 0, 0, w, h, d);
    if (o.spot) K.spot(o.spot, f.p(w * 0.2, h + 0.003, 0));
    if (o.box) K.box(o.box[0], f.p(0, h * 0.62, d / 2 + 0.02), face, o.box[1]);
    return f;
  };
  // 開き戸の棚(食器棚・サイドボード・下駄箱・洋服ダンス)
  K.cupboard = (x, y, z, w, h, d, face, m = C.oak, o = {}) => {
    const f = at(x, y, z, face), n = o.doors || 2, dw = (w - 0.03) / n, split = o.glass ? h * 0.48 : 0;
    f.b(0, 0, 0, w - 0.04, 0.06, d - 0.04, C.dwood); if (split) { f.b(0, 0.06, 0, w, split - 0.04, d, m); f.b(0, split + 0.02, -d / 2 + 0.01, w, h - split - 0.02, 0.02, m); for (const s of [-1, 1]) f.b(s * (w / 2 - 0.01), split + 0.02, 0, 0.02, h - split - 0.02, d, m); f.b(0, h - 0.03, 0, w, 0.03, d, m); f.b(0, split + (h - split) * 0.5, -0.01, w - 0.04, 0.012, d - 0.05, C.glass); } else f.b(0, 0.06, 0, w, h - 0.06, d, m); f.r(0, h - 0.004, 0.006, w + 0.02, 0.024, d + 0.02, m, 0.009);
    for (let i = 0; i < n; i++) {
      const dx = -w / 2 + 0.015 + dw * (i + 0.5), kx = dx + (i < n / 2 ? 1 : -1) * (dw / 2 - 0.045);
      const panel = (lo, hi, gl) => { f.r(dx, lo, d / 2 + 0.008, dw - 0.008, hi - lo, 0.02, gl ? C.glass : m, 0.005); if (gl) for (const [bx, by, bw, bh] of [[0, 0, dw - 0.01, 0.045], [0, hi - lo - 0.045, dw - 0.01, 0.045]]) f.b(dx + bx, lo + by, d / 2 + 0.016, bw, bh, 0.018, m); if (gl) for (const s of [-1, 1]) f.b(dx + s * (dw / 2 - 0.028), lo, d / 2 + 0.016, 0.045, hi - lo, 0.018, m); f.cyl(kx, lo + (hi - lo) * (gl ? 0.35 : 0.55), d / 2 + 0.03, 0.009, 0.1, C.metal, { seg: 7 }); };
      if (split) {
        panel(0.07, split, false); const lo = split + 0.021, hi = split + (h - split) * 0.5 + 0.013;
        for (let k = 0; k < 5; k++) { const px = dx - dw * 0.36 + k * dw * 0.18; for (const sy of [lo, hi]) if (k % 2) { f.lathe(px, sy, 0.03, [[0.001, 0.003], [0.018, 0.002], [0.02, 0], [0.034, 0.03], [0.036, 0.062], [0.033, 0.062], [0.018, 0.008]], sy === lo ? C.china : C.glaze, { seg: 10 }); f.lathe(px, sy, -0.07, [[0.001, 0.003], [0.026, 0.002], [0.026, 0], [0.006, 0.006], [0.005, 0.05], [0.028, 0.072], [0.03, 0.12], [0.028, 0.12]], C.glass, { seg: 10 }); } else { const c = rng.pick([C.glaze, C.ware, C.china]); f.lathe(px, sy, 0.0, sy === lo ? [[0.001, 0.002], [0.034, 0.002], [0.036, 0], [0.066, 0.012], [0.067, 0.014], [0.04, 0.012], [0.066, 0.022], [0.067, 0.024], [0.04, 0.022], [0.066, 0.032], [0.067, 0.034], [0.04, 0.032], [0.066, 0.042], [0.067, 0.044], [0.03, 0.036], [0.001, 0.035]] : [[0.001, 0.003], [0.024, 0.002], [0.026, 0], [0.05, 0.03], [0.058, 0.055], [0.055, 0.055], [0.04, 0.022], [0.05, 0.05], [0.058, 0.075], [0.055, 0.075], [0.001, 0.04]], c, { seg: 14 }); } }
        panel(split + 0.02, h - 0.02, true);
      } else panel(0.07, h - 0.02, false);
    }
    f.col(0, 0, 0, w, h, d);
    if (o.spot) K.spot(o.spot, f.p(w * 0.18, h + 0.022, 0));
    if (o.box) K.box(o.box[0], f.p(0, Math.min(h * 0.6, 1.15), d / 2 + 0.02), face, o.box[1]);
    return f;
  };
  K.bookshelf = (x, y, z, w, h, face, m = C.walnut, o = {}) => {
    const f = at(x, y, z, face), d = 0.28, n = Math.max(2, Math.round(h / 0.34)), sh = (h - 0.06) / n; const cm = n > 2 ? 1 : 0, dx0 = -w / 2 + 0.04, zone = [];
    { const by = 0.04 + cm * sh; f.good('comics', dx0 + 0.104, by, 0.03, 0, { b: x > 0 }); zone[cm] = [dx0 - 0.02, dx0 + 0.208]; if (n > 2 && w > 0.8) { const r2 = n > 3 ? n - 2 : 0; f.good('books', w / 2 - 0.12, 0.04 + r2 * sh, 0.02); zone[r2] = [w / 2 - 0.205, w]; } }
    for (const s of [-1, 1]) f.b(s * (w / 2 - 0.012), 0, 0, 0.024, h, d, m); f.b(0, 0, -d / 2 + 0.008, w, h, 0.012, m); f.r(0, h - 0.024, 0, w + 0.01, 0.024, d + 0.01, m, 0.006);
    for (let i = 0; i < n; i++) {
      const by = 0.04 + i * sh; f.b(0, by - 0.022, 0, w - 0.03, 0.022, d - 0.01, m);
      let bx = -w / 2 + 0.035;
      while (bx < w / 2 - 0.07) {
        if (rng.chance(0.07)) { bx += 0.09; continue; }
        const bw = rng.range(0.018, 0.045), bh = Math.min(sh - 0.04, rng.range(0.17, 0.27)), lean = rng.chance(0.08) ? 0.16 : 0;
        { const dd = rng.range(0.15, 0.2), k = colors.indexOf(rng.pick(colors)), q = zone[i]; if (!q || bx + bw < q[0] || bx > q[1]) book(f, bx + bw / 2 + lean * 0.1, by, 0.01, bw - 0.002, bh, dd, k, lean); } bx += bw + lean * 0.16;
      }
    }
    f.col(0, 0, 0, w, h, d + 0.02);
    if (o.spot) K.spot(o.spot, f.p(w * 0.2, h + 0.003, 0));
  };

  // ---------- 居間 ----------
  K.sofa = (x, y, z, w, face, col = 0x8b8f8a, o = {}) => {
    const f = at(x, y, z, face), m = fab(col), n = w > 1.3 ? 2 : 1, cw = (w - 0.3) / n;
    f.r(0, 0.07, -0.02, w, 0.22, 0.74, m, 0.05, { seg: 2 }); for (const s of [-1, 1]) { f.r(s * (w / 2 - 0.08), 0.1, 0, 0.17, 0.46, 0.76, m, 0.07, { seg: 2 }); for (const q of [-0.3, 0.3]) f.cyl(s * (w / 2 - 0.1), 0, q, 0.018, 0.08, C.dwood, { rt: 0.024, seg: 7 }); }
    f.r(0, 0.2, -0.3, w - 0.2, 0.58, 0.2, m, 0.08, { seg: 2, rx: -0.12 });
    for (let i = 0; i < n; i++) { const dx = -w / 2 + 0.15 + cw * (i + 0.5); f.soft(dx, 0.27, 0.06, cw - 0.01, 0.17, 0.6, m, { puff: 0.35 }); f.soft(dx, 0.42, -0.17, cw - 0.03, 0.36, 0.17, m, { puff: 0.4, rx: -0.16 }); }
    { const q = f.p(-w / 2 + 0.34, 0.57, -0.02); K.good('cushion', q[0], q[1], q[2], f.a + 0.2, { build: () => f.soft(-w / 2 + 0.33, 0.42, 0.0, 0.38, 0.13, 0.38, fab(0xc79a3c), { rx: -1.15, rz: 0.2, seg: 10, puff: 0.75 }) }); }
    { const q = f.p(w / 2 - 0.35, 0.43, 0.1); K.good('blanket', ...q, 0, { build: () => W.cloth(q[0], q[1], q[2], 0.62, 0.5, 0.05, cloths[4], { ry: 0.4 }) }); }
    f.col(0, 0, 0, w, 0.5, 0.78, false); f.col(0, 0.44, -0.3, w, 0.34, 0.2, false);
    if (o.spot !== false) K.spot('sofa', f.p(w * 0.12, 0.452, 0.12));
  };
  K.kotatsu = (x, y, z, w = 1.1, d = 0.95, o = {}) => {
    const f = at(x, y, z, 's'), m = M(o.cloth || 'kotatsu', { side: THREE.DoubleSide });
    W.soft(x, y, z, w + 0.95, 0.03, d + 0.95, M('rug'), { puff: 0.1, seg: 4 }); info.rugs.push([x - w / 2 - 0.5, x + w / 2 + 0.5, z - d / 2 - 0.5, z + d / 2 + 0.5]);
    // 布団:天板から床へ広がる裾
    const rows = 5, cols = 72, pos = [], uv = [], idx = [];
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
      const a = c / cols * PI * 2, t = r / rows, ca = Math.cos(a), sa = Math.sin(a), k = 1 / Math.max(Math.abs(ca), Math.abs(sa)) * 0.86 + 0.14, spread = 0.32 * t ** 0.8 * (1 + 0.13 * Math.sin(a * 11 + 1) * t + 0.08 * Math.sin(a * 23) * t);
      const px = ca * k * (w / 2 - 0.02) + ca * spread, pz = sa * k * (d / 2 - 0.02) + sa * spread, py = 0.36 * (1 - t ** 1.5) + 0.035 + 0.02 * Math.sin(a * 11) * t * (1 - t);
      pos.push(px, py, pz); uv.push(px / 0.55, (pz + t * 0.36) / 0.55);
      if (r < rows && c < cols) { const i = r * (cols + 1) + c, j = i + cols + 1; idx.push(i, i + 1, j, i + 1, j + 1, j); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('normal', g.attributes.normal);
    W.geo(g, x, y, z, m); W.contact(x, y + 0.028, z, w + 0.6, d + 0.6, 0.1);
    f.r(0, 0.385, 0, w, 0.035, d, C.walnut, 0.014); f.b(0, 0.37, 0, w - 0.03, 0.015, d - 0.03, m);
    f.col(0, 0, 0, w, 0.5, d, false).top = y + 0.42;
    // みかんのかご、湯のみ、リモコン、ティッシュ
    f.good('fruits', -0.12, 0.4205, -0.05, 0.4);
    f.good('yunomi', 0.28, 0.4205, -0.22, 0, { m: C.glaze }); K.remote(...f.p(0.26, 0.4205, 0.16), 0.5); K.tissue(...f.p(-0.36, 0.4205, 0.22), 0.3);
    for (let i = 0; i < 5; i++) W.slab(x + 0.02 + Math.sin(i * 1.257) * 0.03, y + 0.4225, z + 0.24 + Math.cos(i * 1.257) * 0.03, [[-0.012, -0.018], [0.012, -0.018], [0.015, 0.006], [0, 0.03], [-0.015, 0.006]], 0.003, C.orange, { lay: 1, ry: i * 1.257 + PI }); W.ball(x + 0.02, y + 0.436, z + 0.24, 0.026, M(0xf0a040, { shine: 40 }), 0.62, { seg: 12, seg2: 8 }); // むきかけのみかん
    K.spot('kotatsu', [x + w * 0.3, y + 0.423, z - d * 0.05]);
    K.hide('こたつの中', x, y + 0.2, z, PI / 2, o.stand || [x, y, z - d / 2 - 0.45], o.check || o.stand || [x, y, z - d / 2 - 0.5], { kotatsu: true });
  };
  K.tv = (x, y, z, face, w = 1.4, o = {}) => {
    const f = at(x, y, z, face), m = o.m || C.walnut;
    f.r(0, 0.06, 0, w, 0.36, 0.4, m, 0.01); for (const s of [-1, 1]) f.b(s * (w / 2 - 0.1), 0, 0, 0.06, 0.06, 0.3, C.black);
    f.b(0, 0.24, 0.195, w * 0.42, 0.14, 0.02, C.black); f.r(0, 0.25, 0.2, w * 0.36, 0.055, 0.02, C.dark, 0.004); f.label(-0.05, 0.278, 0.2106, 0.07, 0.024, 'led715', { glow: 0.7 }); f.cyl(w * 0.14, 0.277, 0.212, 0.011, 0.004, C.metal, { rx: PI / 2, seg: 12 }); f.b(0, 0.3055, 0.2, w * 0.36, 0.001, 0.02, C.metal);
    for (const s of [-1, 1]) { f.r(s * w * 0.355, 0.09, 0.202, w * 0.27, 0.3, 0.016, m, 0.005); f.cyl(s * w * 0.25, 0.2, 0.215, 0.008, 0.08, C.metal, { seg: 6 }); }

    const sw = Math.min(1.15, w - 0.15), sh = sw * 0.58;
    const screen = lambert({ color: 0x0c0d10, emissive: 0x7fa4e0, emissiveIntensity: 0 }), q = f.p(0, 0.48 + sh / 2, -0.0125), mesh = new THREE.Mesh(new THREE.PlaneGeometry(sw - 0.024, sh - 0.03), screen); mesh.position.set(...q); mesh.rotation.y = f.a; W.scene.add(mesh); const watch = K.act('tv', 'テレビ', f.p(0, 0.8, 0.02), {});
    K.good('tv', x, y, z, f.a, { act: watch, build: () => { for (const s of [-1, 1]) { f.tube(s * sw * 0.13, 0.42, -0.04, [[0, 0.075, 0], [s * 0.012, 0.03, 0.05], [s * 0.02, 0.006, 0.1]], 0.007, C.black, { seg: 5 }); f.tube(s * sw * 0.13, 0.42, -0.04, [[0, 0.075, 0], [s * 0.012, 0.03, -0.05], [s * 0.02, 0.006, -0.1]], 0.007, C.black, { seg: 5 }); } f.r(0, 0.48, -0.035, sw, sh, 0.035, C.blackGloss, 0.006); f.r(0, 0.52, -0.062, sw * 0.72, sh * 0.6, 0.04, C.black, 0.012); f.b(0, 0.482, -0.0165, sw - 0.004, 0.004, 0.002, C.metal); f.b(sw * 0.44, 0.486, -0.0165, 0.012, 0.0024, 0.002, M(0xff4030, { emissive: 0xc02010 })); f.col(0, 0.42, -0.04, sw, sh + 0.06, 0.08, true); }, hooks: { on: (v) => { mesh.visible = v; info.tv.gone = !v; } } });

    f.good('router', w / 2 - 0.075, 0.42, -0.06, -0.1); f.good('photo', -w / 2 + 0.1, 0.42, 0.05, 0.25);
    f.col(0, 0, 0, w, 0.5, 0.42, false);
    info.tv = { mat: screen, pos: V(...f.p(0, 0.75, 0.1)), room: o.room || 'ldk' };

    K.spot('tvtop', f.p(w / 2 - 0.3, 0.423, 0.1)); K.act('game', 'ゲーム機', f.p(-w / 2 + 0.28, 0.46, 0.12), {}); { const gx = -w / 2 + 0.29; f.r(gx, 0.42, 0.07, 0.17, 0.05, 0.2, C.blackGloss, 0.008); f.b(gx, 0.444, 0.1702, 0.17, 0.003, 0.0015, M(0x4a9adf, { emissive: 0x1c5a9a })); f.r(gx - 0.045, 0.4305, 0.17, 0.05, 0.012, 0.002, C.dark, 0.001); f.loft(gx + 0.03, 0.42, 0.185, [[0, 0.05, 0.018, 0, 0, 3], [0.018, 0.062, 0.026, 0, 0, 3], [0.03, 0.05, 0.02, 0, 0, 3]], C.gray, { seg: 16 }); for (const s of [-1, 1]) { f.ball(gx + 0.03 + s * 0.055, 0.434, 0.2, 0.019, C.gray, 0.8, { sz: 1.5, seg: 10, seg2: 7 }); f.cyl(gx + 0.03 + s * 0.026, 0.448, 0.192, 0.0085, 0.01, C.black, { seg: 9 }); } for (let i = 0; i < 4; i++) f.cyl(gx + 0.082 + Math.cos(i * PI / 2) * 0.008, 0.447, 0.18 + Math.sin(i * PI / 2) * 0.008, 0.0036, 0.004, [C.red, C.blue, C.yellow, C.green][i], { seg: 7 }); }
    if (o.box) K.box(o.box[0], f.p(w * 0.355, 0.24, 0.21), face, o.box[1]);
    if (o.outlet !== false) K.outlet(...f.p(w / 2 + 0.12, 0, -0.19), face, -0.3);
  };
  K.remote = (x, y, z, ry = 0) => K.good('remote', x, y, z, ry);
  K.tissue = (x, y, z, ry = 0) => { burn(1); K.good('tissue', x, y, z, ry); };
  K.pet = (x, y, z, full = false) => W.movable({ name: 'ペットボトル', kind: 'plastic', mass: full ? 0.5 : 0.06, hold: true }, () => { W.cyl(x, y, z, 0.032, 0.15, full ? C.tea : C.pet, { seg: 10 }); W.cyl(x, y + 0.15, z, 0.032, 0.05, C.pet, { rt: 0.013, seg: 10 }); W.cyl(x, y + 0.2, z, 0.015, 0.018, C.white, { seg: 8 }); W.cyl(x, y + 0.05, z, 0.033, 0.06, rng.pick([C.green, C.blue, C.red]), { seg: 10 }); });
  K.papers = (x, y, z, n = 6, ry = 0) => { burn(n * 3); K.good('news', x, y, z, ry, { n, weight: Math.round(n * 5.5) / 10, build: undefined }); W.contact(x, y, z, 0.27, 0.38, 0.06); };
  K.mags = (x, y, z, n = 4) => { burn(n * 2); K.good('mags', x, y, z, 0, { n, s: Math.round(Math.abs(x * 7 + z * 3)) % 3, weight: Math.round(n * 2.7) / 10 }); };
  K.plant = (x, y, z, s = 1, kind = 'round', m = C.leaf) => W.movable({ name: '植木鉢', kind: 'pot', mass: 2.6 * s, hold: true, tall: kind !== 'round' }, () => {
    W.lathe(x, y, z, [[0.075 * s, 0], [0.1 * s, 0.02 * s], [0.125 * s, 0.19 * s], [0.14 * s, 0.19 * s], [0.14 * s, 0.22 * s], [0.115 * s, 0.22 * s]], C.terracotta, { seg: 14 }); W.cyl(x, y + 0.18 * s, z, 0.115 * s, 0.02, C.brown);
    if (kind === 'round') { W.bush(x, y + 0.33 * s, z, 0.15 * s, m); return; }
    for (let i = 0; i < 11; i++) { const a = i * 2.4, t = 0.35 + (i % 4) * 0.22, g = new THREE.SphereGeometry(0.17 * s, 6, 5); g.scale(0.32, 1, 0.07); g.translate(0, 0.17 * s, 0); W.geo(g, x, y + 0.2 * s, z, m, { rx: t, ry: a }); }
  });
  K.phone = (x, y, z, face) => { info.phone = { pos: V(x, y, z) }; const act = K.act('phone', '固定電話', [x, y + 0.06, z], {}); K.good('phone', x, y, z, ANG[face], { act, hooks: { on: (v) => { info.phone.gone = !v; } } }); };
  K.robot = (x, y, z) => { const g = K.prop(x, y, z, (px, py, pz, w, h, d, m, o) => 0, 0); const parts = []; W.cyl(0, 0.012, 0, 0.165, 0.07, C.blackGloss, { seg: 24, into: parts }); W.cyl(0, 0.082, 0, 0.05, 0.004, C.metal, { seg: 16, into: parts }); W.on(0, 0.03, 0.15, 0.2, 0.03, 0.04, C.gray, { into: parts, r: 0.01 }); mergeBy(parts).forEach((m) => g.add(m)); W.on(x, y, z - 0.19, 0.16, 0.1, 0.04, C.black, { r: 0.01 }); info.robot = { mesh: g, x, z, y, floor: floorNo(y) }; K.act('robot', 'お掃除ロボット', [x, y + 0.08, z], {}); };

  // ---------- 台所 ----------
  K.kitchen = (x, y, z, w, face, o = {}) => {
    const f = at(x, y, z, face), m = o.m || C.wwood, d = 0.62, n = Math.round(w / 0.45), cw = w / n, H = 0.85;
    const sx = -w * 0.2, gx = w * 0.27, bw = 0.29, z0 = -0.13, z1 = 0.21; // 流しの穴
    f.b(0, 0, -0.03, w - 0.02, 0.08, d - 0.1, C.black); f.b(0, 0.08, 0, w, H - 0.28, d - 0.04, m); { const l = sx - bw + w / 2, r = w / 2 - sx - bw; f.b(-w / 2 + l / 2, H - 0.2, 0, l, 0.2, d - 0.04, m); f.b(w / 2 - r / 2, H - 0.2, 0, r, 0.2, d - 0.04, m); }
    for (let i = 0; i < n; i++) { const dx = -w / 2 + cw * (i + 0.5), dr = i % 3 === 1; if (dr) for (let k = 0; k < 3; k++) { f.r(dx, 0.1 + k * 0.245, d / 2 - 0.012, cw - 0.012, 0.235, 0.02, m, 0.005); f.bar(dx, 0.1 + k * 0.245 + 0.19, d / 2 + 0.018, 0.006, cw * 0.55, C.metal); } else { f.r(dx, 0.1, d / 2 - 0.012, cw - 0.012, H - 0.12, 0.02, m, 0.005); f.bar(dx, H - 0.09, d / 2 + 0.018, 0.006, cw * 0.55, C.metal); } }
    { const l = sx - bw + w / 2 + 0.01, r = w / 2 - sx - bw + 0.01, zb = d / 2 - 0.005; f.r(-w / 2 - 0.01 + l / 2, H, 0.005, l, 0.04, d + 0.02, C.metal, 0.008); f.r(w / 2 + 0.01 - r / 2, H, 0.005, r, 0.04, d + 0.02, C.metal, 0.008); f.b(sx, H, (z0 - zb) / 2, bw * 2, 0.04, z0 + zb, C.metal); f.b(sx, H, (z1 + d / 2 + 0.015) / 2, bw * 2, 0.04, d / 2 + 0.015 - z1, C.metal); f.b(0, H + 0.04, -d / 2 + 0.012, w, 0.09, 0.02, C.metal);
      f.b(sx, H - 0.17, (z0 + z1) / 2, bw * 2, 0.006, z1 - z0, C.metal); for (const s of [-1, 1]) f.b(sx + s * bw, H - 0.17, (z0 + z1) / 2, 0.006, 0.206, z1 - z0, C.metal); f.b(sx, H - 0.17, z0, bw * 2, 0.206, 0.006, C.metal); f.b(sx, H - 0.17, z1, bw * 2, 0.206, 0.006, C.metal); f.cyl(sx, H - 0.164, -0.02, 0.045, 0.004, C.dark, { seg: 18 }); f.torus(sx, H - 0.16, -0.02, 0.046, 0.004, C.chrome, { rx: PI / 2, seg: 18 }); }
    // 流し
    f.cyl(sx, H + 0.04, -0.2, 0.026, 0.012, C.chrome, { seg: 18 }); f.tube(sx, H + 0.04, -0.2, [[0, 0, 0], [0, 0.14, 0], [0, 0.24, 0.02], [0, 0.27, 0.08], [0, 0.23, 0.14], [0, 0.19, 0.15]], 0.0115, C.chrome, { seg: 14, seg2: 9 }); f.cyl(sx, H + 0.1, -0.2, 0.019, 0.045, C.chrome, { seg: 14 }); f.tube(sx, H + 0.125, -0.2, [[0.015, 0, 0], [0.05, 0.008, 0], [0.095, 0.022, 0]], 0.0065, C.chrome, { seg: 5 });
    f.good('sponge', sx - 0.15, H + 0.0405, -0.225, 0.1); f.good('dish', sx + 0.2, H + 0.0405, -0.22, -0.2);
    // 水切りかごと皿
    const rx = -w * 0.2 - 0.5; if (rx > -w / 2 + 0.15) { burn(5); f.r(rx, H + 0.04, 0, 0.33, 0.014, 0.42, C.white, 0.006); for (const s of [-1, 1]) { f.tube(rx, H + 0.05, 0, [[s * 0.155, 0.075, -0.2], [s * 0.155, 0.075, 0.2]], 0.003, C.chrome, { seg: 2, seg2: 5 }); f.tube(rx, H + 0.05, 0, [[-0.155, 0.075, s * 0.2], [0.155, 0.075, s * 0.2]], 0.003, C.chrome, { seg: 2, seg2: 5 }); for (let i = 0; i < 7; i++) f.cyl(rx + s * 0.155, H + 0.05, -0.19 + i * 0.063, 0.0018, 0.076, C.chrome, { seg: 4 }); } f.good('plates', rx, H + 0.054, -0.03); f.good('yunomi', rx + 0.08, H + 0.054, 0.155, 0, { m: C.teal, empty: 1 }); f.good('mug', rx - 0.06, H + 0.054, 0.15, -0.5); }
    // コンロ
    f.r(gx, H + 0.04, 0.01, 0.6, 0.018, 0.48, C.blackGloss, 0.006); for (const [dx, dz] of [[-0.15, 0.06], [0.15, 0.06], [0, -0.14]]) { f.cyl(gx + dx, H + 0.057, dz, 0.042, 0.012, C.metal, { seg: 16, rt: 0.036 }); f.torus(gx + dx, H + 0.066, dz, 0.086, 0.0045, C.dark, { rx: PI / 2, seg: 22 }); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; f.b(gx + dx + Math.sin(a) * 0.07, H + 0.06, dz + Math.cos(a) * 0.07, 0.007, 0.017, 0.05, C.dark, { ry: a }); } } for (let i = 0; i < 3; i++) { f.geo(new THREE.CylinderGeometry(0.02, 0.022, 0.022, 14), gx - 0.14 + i * 0.14, H - 0.03, d / 2 + 0.016, C.black, { rx: PI / 2 }); f.b(gx - 0.14 + i * 0.14, H - 0.04, d / 2 + 0.027, 0.005, 0.018, 0.004, C.white); }
    f.good('nabe', gx - 0.15, H + 0.0775, 0.06); f.good('frypan', gx + 0.15, H + 0.0775, 0.06, -1.0);
    f.good('yakan', gx, H + 0.0775, -0.14, 0.35);
    // 調味料
    burn(12); { const left = sx + bw + 0.03; let bx = gx - 0.32; for (const [id, bwid] of [['shoyu', 0.08], ['mirin', 0.08], ['abura', 0.092], ['su', 0.066], ['kettle', 0.24]]) { if (bx - bwid < left) break; bx -= bwid; f.good(id, bx + bwid / 2, H + 0.0405, id === 'kettle' ? -0.17 : -0.235, id === 'kettle' ? -0.6 : 0.12 * Math.sin(bx * 40)); } bx = gx - 0.32; for (const [id, bwid] of [['ladle', 0.12], ['salts', 0.19]]) { if (bx - bwid < left) break; bx -= bwid; f.good(id, bx + bwid / 2, H + 0.0405, -0.115); } f.good('manaita', -w / 2 + 0.19, H + 0.0405, -0.262); }
    if (o.tile !== false) f.b(0, H + 0.13, -d / 2 + 0.006, w, 0.55, 0.008, M(o.tile || 'walltile'));
    // 換気扇と吊り戸棚
    if (o.hood !== false) { f.r(gx, 1.62, -0.06, 0.62, 0.1, 0.46, C.metal, 0.02); f.b(gx, 1.72, -0.14, 0.58, 0.6, 0.3, C.metal); f.b(gx, 1.615, -0.06, 0.5, 0.008, 0.36, C.dark); }
    if (o.upper) { const [ux, uw] = o.upper; f.b(ux, 1.72, -0.13, uw, 0.62, 0.34, m); const un = Math.max(1, Math.round(uw / 0.42)); for (let i = 0; i < un; i++) { f.r(ux - uw / 2 + uw / un * (i + 0.5), 1.725, 0.047, uw / un - 0.01, 0.61, 0.018, m, 0.005); f.bar(ux - uw / 2 + uw / un * (i + 0.5), 1.76, 0.064, 0.005, 0.1, C.metal); } }
    f.col(0, 0, 0, w, H + 0.02, d); if (o.upper) f.col(o.upper[0], 1.72, -0.13, o.upper[1], 0.6, 0.34); f.bar(-w * 0.32, H - 0.13, d / 2 + 0.035, 0.007, 0.4, C.metal); f.b(-w * 0.32, H - 0.45, d / 2 + 0.045, 0.32, 0.33, 0.012, rng.pick(cloths));
    if (o.box) K.box(o.box[0], f.p(-w / 2 + cw * 1.5, 0.66, d / 2), face, o.box[1]);
  };
  K.fridge = (x, y, z, face, o = {}) => {
    const f = at(x, y, z, face), m = M(o.color || 0xe9e7e0, { shine: 40 });
    f.r(0, 0.03, 0, 0.66, 1.75, 0.62, m, 0.025); f.b(0, 0, 0, 0.6, 0.04, 0.55, C.black);
    for (const [lo, hi] of [[0.05, 0.5], [0.51, 0.93], [0.94, 1.77]]) { f.r(0, lo, 0.322, 0.645, hi - lo, 0.045, m, 0.015, { seg: 2 }); f.b(0, hi - 0.002, 0.318, 0.63, 0.012, 0.04, C.dark); } for (const dy of [0.44, 0.87]) { f.b(0, dy, 0.3455, 0.52, 0.026, 0.002, C.dark); f.r(0, dy + 0.016, 0.35, 0.52, 0.014, 0.016, C.metal, 0.004); } for (const s of [0, 1]) f.cyl(-0.28, 1.05 + s * 0.3, 0.345, 0.006, 0.02, C.metal, { rx: PI / 2, seg: 8 }); f.r(-0.28, 1.0, 0.366, 0.022, 0.42, 0.018, C.metal, 0.007); f.label(0.2, 1.71, 0.3452, 0.09, 0.034, 'led42', { glow: 0.6 });
    f.plane(0.1, 1.42, 0.3465, 0.21, 0.29, lambert({ map: textTexture(['ごみの日', '月 もえる', '水 プラ', '金 もえる'], { w: 160, h: 220, size: 25, font: 'sans-serif', bg: '#fbf6da' }) })); f.label(-0.1, 1.21, 0.3462, 0.15, 0.2, 'notice', { rz: 0.04 }); f.label(0.2, 1.12, 0.3462, 0.12, 0.16, 'bill', { rz: -0.05 });
    for (const [dx, dy] of [[0.1, 1.57], [-0.1, 1.3], [0.24, 1.2], [0.2, 1.05], [-0.02, 1.68]]) f.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 10), dx, dy, 0.352, rng.pick([C.red, C.yellow, C.blue, C.green]), { rx: PI / 2 });
    f.good('beers', -0.12, 1.7805, 0.05, 0.15); f.good('chips', 0.16, 1.7805, 0.04, 0.4); f.col(0, 0, 0, 0.68, 1.78, 0.68);
    if (o.box !== false) K.box('冷凍庫', f.p(0, 0.62, 0.34), face, 'freezer');
    K.act('fridge', '冷蔵庫', f.p(0.0, 1.38, 0.36), { eaten: false });
  };
  K.rangeRack = (x, y, z, face, o = {}) => { // レンジ・炊飯器・ポットの台
    const f = at(x, y, z, face), w = 0.85, d = 0.45; f.b(0, 0.03, 0, w, 0.41, d, C.maple); for (const s of [-1, 1]) f.b(s * (w / 2 - 0.01), 0.44, 0, 0.02, 0.35, d, C.maple); f.b(0, 0.44, -d / 2 + 0.01, w, 0.35, 0.02, C.maple); f.b(0, 0, 0, w - 0.05, 0.03, d - 0.05, C.black); drawers(f, w, 0.42, d, 2, 1, C.maple, 0.04, C.metal); f.r(0, 0.785, 0, w + 0.02, 0.025, d + 0.03, C.maple, 0.008);
    const act = K.act('rice', '電子レンジ', f.p(-0.17, 0.95, 0.2), {}); f.good('range', -0.18, 0.8105, -0.01, 0, { act });
    f.good('suihan', 0.275, 0.8105, -0.03);
    f.good('bread', -0.32, 1.0935, 0, 0.2); f.good('banana', -0.1, 1.0935, 0.02, 0.5); f.good('cup', -0.32, 0.4405, 0.1, 0.3); f.good('cup', -0.2, 0.4405, 0.12, -0.4); f.good('curry', -0.07, 0.4405, 0.12, 0.1); f.good('miso', 0.08, 0.4405, 0.1); f.good('chazutsu', 0.22, 0.4405, 0.1); f.good('canned', 0.33, 0.4405, 0.09, 0.5);
    f.col(0, 0, 0, w, 0.82, d); K.spot('rack', f.p(0.05, 0.813, 0.17));
    if (o.box) K.box(o.box[0], f.p(0, 0.3, d / 2 + 0.02), face, o.box[1]);
  };
  K.trashBags = (x, y, z) => { for (const [dx, dz, r, m] of [[0, 0, 0.21, C.bag], [0.36, 0.05, 0.18, M(0x9fb6c2, { transparent: true, opacity: 0.75 })]]) W.movable({ name: 'ゴミ袋', kind: 'bag', mass: 2.2, hold: true }, () => { W.lathe(x + dx, y, z + dz, [[0.001, 0], [r * 0.85, 0.01], [r * 1.05, r * 0.6], [r * 0.85, r * 1.3], [r * 0.25, r * 1.75], [r * 0.12, r * 1.85], [r * 0.32, r * 2.15]], m, { seg: 11 }); W.contact(x + dx, y, z + dz, r * 1.8, r * 1.8, 0.08); }); };
  K.bin = (x, y, z, m = C.gray) => W.movable({ name: 'ゴミ箱', kind: 'plastic', mass: 0.7, hold: true }, () => { W.cyl(x, y, z, 0.11, 0.28, m, { rt: 0.14, seg: 16, open: true }); W.cyl(x, y, z, 0.105, 0.2, C.dark, { seg: 14 }); W.contact(x, y, z, 0.24, 0.24, 0.06); for (let i = 0; i < 3; i++) W.ball(x + rng.range(-0.05, 0.05), y + 0.22, z + rng.range(-0.05, 0.05), 0.04, C.paper, 0.8, { seg: 6, seg2: 5 }); });

  // ---------- 水まわり ----------
  K.toilet = (x, y, z, face, o = {}) => {
    const f = at(x, y, z, face); // 背中が壁
    f.loft(0, 0, 0, [[0, 0.115, 0.19, 0, -0.03, 2.6], [0.05, 0.105, 0.18, 0, -0.03, 2.6], [0.16, 0.115, 0.19, 0, -0.02, 2.5], [0.28, 0.165, 0.235, 0, 0.01, 2.4], [0.37, 0.19, 0.265, 0, 0.02, 2.3], [0.392, 0.19, 0.265, 0, 0.02, 2.3]], C.gloss, { seg: 26 }); f.r(0, 0.02, -0.2, 0.24, 0.37, 0.2, C.gloss, 0.03); f.loft(0, 0.392, 0, [[0, 0.188, 0.24, 0, 0.045, 2.3], [0.018, 0.188, 0.24, 0, 0.045, 2.3]], C.white, { seg: 26, sub: 1 }); f.r(0.215, 0.36, -0.02, 0.05, 0.07, 0.26, C.gloss, 0.014); for (let i = 0; i < 3; i++) f.cyl(0.215, 0.429, -0.09 + i * 0.05, 0.011, 0.005, [C.orange, C.teal, C.gray][i], { seg: 10 });
    f.loft(0, 0.41, 0, [[0, 0.19, 0.24, 0, 0.045, 2.3], [0.024, 0.192, 0.242, 0, 0.045, 2.3], [0.036, 0.175, 0.225, 0, 0.045, 2.3], [0.039, 0.1, 0.14, 0, 0.045, 2.2]], C.pinkfur, { seg: 26 }); f.r(0, 0.405, -0.185, 0.36, 0.05, 0.07, C.gloss, 0.016);
    f.r(0, 0.4, -0.25, 0.42, 0.35, 0.17, C.gloss, 0.03, { seg: 2 }); f.r(0, 0.748, -0.25, 0.44, 0.03, 0.19, C.gloss, 0.012); f.loft(0, 0.7785, -0.25, [[0.001, 0.13, 0.055, 0, 0, 3], [0.0012, 0.1, 0.04, 0, 0, 3]], C.gray, { seg: 18, sub: 1 }); f.tube(0, 0.778, -0.32, [[0, 0, 0], [0, 0.07, 0], [0, 0.1, 0.03], [0, 0.085, 0.06]], 0.008, C.chrome, { seg: 10 }); f.tube(0.21, 0.68, -0.2, [[0, 0, 0], [0.03, 0, 0], [0.035, -0.005, 0.05]], 0.007, C.chrome, { seg: 6 });
    const s = o.side || 1; f.r(s * 0.445, 0.66, 0.08, 0.02, 0.05, 0.16, C.chrome, 0.006); f.bar(s * 0.4, 0.66, 0.08, 0.05, 0.11, C.paper, 'z'); f.geo(new THREE.CylinderGeometry(0.057, 0.057, 0.13, 14, 1, true, s > 0 ? PI * 0.95 : -PI * 0.05, PI * 0.9), s * 0.4, 0.665, 0.08, M(0xb9bec2, { shine: 88, metal: 0.8, side: DS }), { rx: PI / 2 }); f.b(s * 0.349, 0.57, 0.08, 0.0012, 0.09, 0.11, C.paper); f.good('wcbrush', -s * 0.3, 0, -0.24);
    f.soft(0, 0, 0.42, 0.56, 0.022, 0.42, M(0xc98f9a, { kind: 'fur' }), { puff: 0.1, seg: 6 }); for (let i = 0; i < 3; i++) f.good('tp', -0.03 + i * 0.12, 1.8905, -0.225); f.good('fragrance', -0.2, 1.8905, -0.215); f.r(0, 1.87, -0.225, 0.62, 0.02, 0.17, C.maple, 0.005); for (const s of [-1, 1]) f.b(s * 0.24, 1.78, -0.29, 0.02, 0.09, 0.02, C.maple); f.good('slippers', 0.02, 0.022, 0.44, PI, { m: C.teal, name: 'トイレのスリッパ', value: 380 });
    f.col(0, 0, -0.03, 0.42, 0.5, 0.6, false); f.col(0, 0.42, -0.24, 0.44, 0.38, 0.18, false);
    K.act('flush', 'トイレ', f.p(0.18, 0.74, -0.16), {});
  };
  K.washstand = (x, y, z, face, o = {}) => {
    const f = at(x, y, z, face), w = 0.75, d = 0.5; f.b(0, 0.06, 0, w, 0.5, d - 0.04, C.wwood); for (const s of [-1, 1]) f.b(s * (w / 2 - 0.01), 0.56, 0, 0.02, 0.18, d - 0.04, C.wwood); f.b(0, 0.56, -d / 2 + 0.03, w, 0.18, 0.02, C.wwood); f.b(0, 0, -0.02, w - 0.04, 0.06, d - 0.1, C.black); for (const s of [-1, 1]) { f.r(s * w / 4, 0.08, d / 2 - 0.015, w / 2 - 0.01, 0.62, 0.018, C.wwood, 0.005); f.cyl(s * 0.05, 0.52, d / 2 + 0.01, 0.007, 0.12, C.metal, { seg: 6 }); }
    { const hw = w / 2 + 0.01, hd = d / 2; f.slab(0, 0.775, 0, [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]], 0.07, C.gloss, { lay: 1, bevel: 0.012, holes: [[0, -0.03, 0.2, 0.17]], seg: 14 }); f.loft(0, 0.62, 0.03, [[0, 0.03, 0.03], [0.004, 0.09, 0.075], [0.04, 0.155, 0.13], [0.1, 0.19, 0.16], [0.186, 0.2, 0.17]], M(0xeef2f1, { side: DS, shine: 100 }), { seg: 28, open: true }); } f.cyl(0, 0.8, -0.19, 0.016, 0.13, C.metal); f.bar(0, 0.92, -0.13, 0.011, 0.13, C.metal, 'z'); f.b(0, 0.81, -0.235, w, 0.95, 0.03, C.wwood); f.b(0, 0.98, -0.215, w - 0.06, 0.62, 0.012, C.mirror); f.b(0, 1.62, -0.19, w, 0.08, 0.1, C.gloss);
    f.b(0, 0.955, -0.17, w - 0.04, 0.014, 0.09, C.gloss); f.good('brushes', -0.28, 0.9695, -0.17); f.good('soap', 0.29, 0.8105, -0.13, -0.3);
    burn(8); f.good('lotion', 0.02, 0.9695, -0.17); f.good('cream', 0.1, 0.9695, -0.165); f.good('lipstick', 0.175, 0.9695, -0.17); f.good('perfume', 0.265, 0.9695, -0.17, -0.15); f.r(0.3, 1.63, -0.137, 0.05, 0.05, 0.004, C.dark, 0.002); f.cyl(0, 0.622, 0.03, 0.024, 0.005, C.chrome, { seg: 14 });
    f.col(0, 0, 0, w, 0.8, d); if (o.box !== false) K.box('洗面台の引き出し', f.p(0, 0.58, d / 2), face, 'wash');
  };
  K.washer = (x, y, z, face) => {
    const f = at(x, y, z, face); burn(8); f.r(0, 0.05, 0, 0.6, 0.88, 0.58, C.gloss, 0.03, { seg: 2 }); f.r(0, 0, 0, 0.66, 0.05, 0.64, C.white, 0.012); f.loft(0, 0.93, 0.06, [[0, 0.255, 0.205, 0, 0, 5], [0.012, 0.25, 0.2, 0, 0, 5], [0.022, 0.235, 0.185, 0, 0, 4.5]], M(0x55626c, { shine: 105 }), { seg: 28, sub: 1 }); f.r(0, 0.945, 0.225, 0.2, 0.016, 0.03, C.gloss, 0.006); f.r(0, 0.92, -0.215, 0.58, 0.085, 0.13, C.gloss, 0.018, { seg: 2, rx: 0.12 }); f.label(0, 1.0085, -0.212, 0.5, 0.104, 'wash', { lay: 1, rx: 0.12, gloss: 0.5 }); for (const s of [-1, 1]) f.r(s * 0.24, 0.12, 0.2905, 0.06, 0.012, 0.004, C.gray, 0.002);
    f.r(0, 1.5, -0.2, 0.68, 0.02, 0.24, C.maple, 0.005); for (const s of [-1, 1]) f.b(s * 0.3, 1.38, -0.3, 0.02, 0.12, 0.02, C.metal); f.good('detergent', -0.25, 1.5205, -0.2, 0.1); f.good('softener', -0.11, 1.5205, -0.2, -0.1); f.good('bleach', 0.0, 1.5205, -0.2, 0.15); f.good('towels', 0.19, 1.5205, -0.2); f.tube(-0.26, 0.94, -0.27, [[0, 0, 0], [0, 0.12, -0.02], [-0.02, 0.2, -0.03]], 0.011, C.gray, { seg: 8 }); f.cyl(-0.28, 1.14, -0.3, 0.018, 0.05, C.chrome, { seg: 12 }); f.col(0, 0, 0, 0.64, 0.96, 0.62);
  };
  K.basket = (x, y, z) => { W.cyl(x, y, z, 0.18, 0.36, M(0xc9b48c, { side: DS, kind: 'weave' }), { rt: 0.23, seg: 20, open: true }); for (const [h, r] of [[0.012, 0.183], [0.355, 0.231]]) W.geo(new THREE.TorusGeometry(r, 0.009, 6, 24), x, y + h, z, M(0xa88a5a, { kind: 'weave' }), { rx: PI / 2 }); W.cyl(x, y + 0.02, z, 0.18, 0.28, cloths[1], { rt: 0.2, seg: 12 }); W.cloth(x, y + 0.31, z, 0.42, 0.42, 0.11, cloths[0]); W.cloth(x + 0.08, y + 0.33, z + 0.1, 0.36, 0.3, 0.1, cloths[6]); W.contact(x, y, z, 0.4, 0.4, 0.08); };
  K.bathtub = (x, y, z, w, d, face, o = {}) => { // w=長い方
    const f = at(x, y, z, face), t = 0.075, H = 0.55, m = o.m || C.gloss;
    for (const [dx, dz, ww, dd] of [[0, -d / 2 + t / 2, w, t], [0, d / 2 - t / 2, w, t], [-w / 2 + t / 2, 0, t, d], [w / 2 - t / 2, 0, t, d]]) f.r(dx, 0, dz, ww, H, dd, m, 0.03, { seg: 2 });
    f.b(0, 0.4, 0, w - 0.1, 0.01, d - 0.1, M(0x9fc3c8, { transparent: true, opacity: 0.75, shine: 100 })); f.b(0, 0.02, 0, w - 0.1, 0.05, d - 0.1, m);
    for (let i = 0; i < 9; i++) f.r(-w / 2 + 0.1 + i * 0.075, H, 0, 0.068, 0.022, d - 0.02, C.cream, 0.008); f.cyl(-w / 2 + 0.83, H, 0, 0.001, 0.001, C.cream);
    f.geo(new THREE.CylinderGeometry(0.05, 0.05, d - 0.04, 12), -w / 2 + 0.82, H + 0.05, 0, C.cream, { rx: PI / 2 }); f.col(0, 0, 0, w, H + 0.03, d, false); info.bathtub = V(x, y, z);
  };
  K.shower = (x, y, z, face) => {
    const f = at(x, y, z, face), hose = M(0xc9ced2, { shine: 90, metal: 0.6 }); f.b(0, 0.95, 0.015, 0.3, 0.75, 0.01, C.mirror); f.r(0, 0.86, 0.07, 0.6, 0.025, 0.15, C.gloss, 0.008); f.good('shampoo', -0.22, 0.8855, 0.07); f.good('rinse', -0.13, 0.8855, 0.07, 0.15); f.good('soap', -0.04, 0.8855, 0.07, -0.1); f.good('duck', 0.13, 0.8855, 0.08, -0.4);
    f.bar(0, 0.62, 0.055, 0.021, 0.26, C.chrome); for (const s of [-1, 1]) { f.bar(s * 0.15, 0.62, 0.055, 0.027, 0.05, [C.chrome, C.white][(s + 1) / 2]); f.cyl(s * 0.1, 0.6, 0.02, 0.02, 0.04, C.chrome, { rx: PI / 2, seg: 12 }); } f.tube(0.03, 0.6, 0.06, [[0, 0, 0], [0, -0.03, 0.02], [0, -0.05, 0.07]], 0.01, C.chrome, { seg: 6 });
    f.cyl(0.36, 1.2, 0.05, 0.01, 0.65, C.chrome, { seg: 8 }); f.r(0.36, 1.68, 0.06, 0.04, 0.05, 0.05, C.white, 0.01); f.tube(0.36, 1.72, 0.08, [[0, -0.12, -0.01], [0, -0.03, 0.01], [0, 0.03, 0.05]], 0.012, C.white, { seg: 6 }); f.geo(new THREE.CylinderGeometry(0.046, 0.03, 0.035, 18), 0.36, 1.755, 0.145, C.white, { rx: 2.1 }); f.tube(0, 0, 0.05, [[0.06, 0.6, 0.02], [0.12, 0.4, 0.05], [0.26, 0.45, 0.05], [0.33, 0.9, 0.04], [0.36, 1.35, 0.045], [0.36, 1.6, 0.03]], 0.0085, hose, { seg: 26, seg2: 6 });
    f.good('isu', 0.02, 0, 0.55); f.good('oke', -0.33, 0, 0.5);
  };

  // ---------- 寝室 ----------
  K.pillow = (x, y, z, ry = 0, m = C.paper) => K.good('pillow', x, y, z, ry, { build: () => W.soft(x, y, z, 0.55, 0.12, 0.34, m, { ry, puff: 0.7 }) });
  K.bed = (x, y, z, w, face, cover = 'futonBlue', o = {}) => { // 頭が奥(-z 側)
    const f = at(x, y, z, face), L = 2.0, m = o.m || C.oak;
    f.r(0, 0.06, 0, w, 0.2, L, m, 0.015); for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.b(sx * (w / 2 - 0.05), 0, sz * (L / 2 - 0.06), 0.06, 0.08, 0.06, m); f.r(0, 0, -L / 2 - 0.02, w + 0.02, 0.85, 0.05, m, 0.02);
    f.r(0, 0.25, 0.01, w - 0.04, 0.19, L - 0.06, C.white, 0.05, { seg: 2 }); f.soft(0, 0.4, 0.25, w + 0.1, 0.15, 1.42, M(cover), { puff: 0.45, wave: 0.028, seg: 14 }); f.good('pillow', 0, 0.43, -L / 2 + 0.27, 0, { w: Math.min(0.6, w * 0.65), d: 0.36 }); f.soft(0, 0.46, -0.42, w + 0.04, 0.07, 0.26, C.white, { puff: 0.3, seg: 10, wave: 0.01 });
    f.col(0, 0, 0, w, 0.5, L, false); return f;
  };
  K.futon = (x, y, z, face, cover = 'futonPink') => { const f = at(x, y, z, face); f.soft(0, 0, 0, 1.0, 0.09, 2.0, C.white, { puff: 0.3 }); f.soft(0, 0.06, 0.24, 1.14, 0.15, 1.5, M(cover), { puff: 0.5, wave: 0.03, seg: 14 }); f.good('pillow', 0, 0.08, -0.78, 0, { w: 0.5, h: 0.11, d: 0.32 }); f.shade(0, 0, 1.05, 2.0); return f; };
  // 納戸のスチール棚:箱、工具箱、缶、トイレットペーパー
  K.rack = (x, y, z, w, face) => {
    const f = at(x, y, z, face), d = 0.42, h = 1.75; for (const s of [-1, 1]) for (const t of [-1, 1]) f.b(s * (w / 2 - 0.015), 0, t * (d / 2 - 0.015), 0.03, h, 0.03, C.metal);
    for (const v of [0.12, 0.6, 1.1, 1.6]) f.b(0, v, 0, w, 0.025, d, C.metal);
    carton(f, -w * 0.22, 0.147, 0, w * 0.44, 0.3, 0.34, 'mikanbako'); f.good('toolbox', w * 0.27, 0.1455, 0.02);
    f.good('tp12', -w / 2 + 0.24, 0.6255, 0); for (const [i, m] of [C.blue, C.green, C.orange].entries()) f.good('paint', w * 0.1 + i * 0.13, 0.6255, i % 2 * 0.08 - 0.03, i * 1.3, { m });
    carton(f, -w * 0.2, 1.127, 0, w * 0.5, 0.26, 0.36, 'waremono'); f.good('aid', w * 0.29, 1.1255, 0.03, 0.1); carton(f, -w * 0.08, 1.627, 0, w * 0.6, 0.2, 0.34, 'okuri'); f.good('katori', w * 0.36, 1.6255, 0.02, -0.2);
    f.col(0, 0, 0, w, h, d); f.shade(0, 0, w, d); return f;
  };
  K.wardrobe = (x, y, z, w, face, m = C.wwood, h = 2.0) => { const f = K.cupboard(x, y, z, w, h, 0.6, face, m, { doors: w > 1.2 ? 4 : 2 }); return f; };
  K.dresser = (x, y, z, face) => { const f = at(x, y, z, face); f.r(0, 0.68, 0, 0.9, 0.03, 0.42, C.cherry, 0.01); for (const s of [-1, 1]) { f.b(s * 0.31, 0.05, 0, 0.26, 0.63, 0.4, C.cherry); for (let i = 0; i < 3; i++) { f.r(s * 0.31, 0.07 + i * 0.2, 0.205, 0.245, 0.19, 0.016, C.cherry, 0.005); f.ball(s * 0.31, 0.165 + i * 0.2, 0.222, 0.012, C.gold); } } const g = new THREE.CylinderGeometry(0.27, 0.27, 0.02, 28); g.scale(1, 1, 1.35); f.geo(g, 0, 1.12, -0.17, C.cherry, { rx: PI / 2 }); const g2 = new THREE.CylinderGeometry(0.245, 0.245, 0.022, 28); g2.scale(1, 1, 1.36); f.geo(g2, 0, 1.12, -0.165, C.mirror, { rx: PI / 2 }); burn(24); f.good('perfume', 0.13, 0.7105, -0.1, -0.1); f.good('lotion', 0.05, 0.7105, -0.09, 0.2); f.good('cream', 0.22, 0.7105, -0.09); f.good('lipstick', 0.3, 0.7105, -0.1); f.good('dryer', 0.32, 0.7105, 0.05, PI - 0.1); f.r(0, 0.36, 0.5, 0.38, 0.06, 0.32, fab(0xb58f93), 0.02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.cyl(sx * 0.15, 0, 0.5 + sz * 0.12, 0.014, 0.36, C.cherry, { seg: 6 }); f.col(0, 0, 0, 0.9, 0.7, 0.42); K.box('鏡台の引き出し', f.p(0.31, 0.56, 0.22), face, 'dresser'); K.spot('dresser', f.p(-0.2, 0.713, 0.1)); };
  K.desk = (x, y, z, face, o = {}) => { // 学習机
    const f = at(x, y, z, face), w = 1.05; f.r(0, 0.7, 0, w, 0.03, 0.6, C.maple, 0.01); for (const s of [-1, 1]) f.b(s * (w / 2 - 0.02), 0, 0, 0.03, 0.7, 0.56, C.maple); f.b(0.32, 0.08, 0, 0.36, 0.6, 0.54, C.maple); for (let i = 0; i < 3; i++) { f.r(0.32, 0.1 + i * 0.195, 0.278, 0.345, 0.185, 0.016, C.maple, 0.005); f.bar(0.32, 0.24 + i * 0.195, 0.3, 0.006, 0.12, C.metal); }
    f.b(0, 0.73, -0.24, w, 0.4, 0.02, C.maple); for (const s of [-1, 0.1, 1]) f.b(s * (w / 2 - 0.012), 0.73, -0.15, 0.02, 0.42, 0.18, C.maple); f.b(0, 1.13, -0.15, w, 0.02, 0.2, C.maple); let bx = -w / 2 + 0.05; while (bx < 0.02) { const bw = rng.range(0.015, 0.035); { const bh = rng.range(0.18, 0.3); book(f, bx + bw / 2, 0.73, -0.15, bw - 0.002, bh, 0.15, colors.indexOf(rng.pick(colors)) + 3); } bx += bw; } f.good('globe', -0.33, 1.1505, -0.15); f.good('piggy', 0.28, 1.1505, -0.14, -0.35);
    f.good('lamp', 0.4, 0.7305, -0.13);
    f.good('drill', -0.06, 0.7305, 0.1, 0.1); f.geo(new THREE.CylinderGeometry(0.0038, 0.0038, 0.15, 6), 0.09, 0.7345, 0.13, C.yellow, { rx: PI / 2, ry: 0.7 }); f.good('pens', 0.15, 0.7305, -0.03);
    f.col(0, 0.62, 0, w, 0.12, 0.6); f.col(0, 0.73, -0.2, w, 0.42, 0.1); f.shade(0, 0, w, 0.56); K.spot('desk', f.p(-0.32, 0.733, 0.12)); if (o.box !== false) K.box('学習机の引き出し', f.p(0.32, 0.58, 0.29), face, 'desk');
  };
  K.randoseru = (x, y, z, ry = 0, m) => { K.good('randoseru', x, y, z, ry, { m }); W.contact(x, y, z, 0.24, 0.2, 0.06); };
  K.pcDesk = (x, y, z, face, o = {}) => {
    const f = at(x, y, z, face), w = 1.45; f.r(0, 0.7, 0, w, 0.03, 0.7, C.walnut, 0.01); for (const s of [-1, 1]) { f.b(s * (w / 2 - 0.05), 0, 0, 0.05, 0.7, 0.05, C.black); f.b(s * (w / 2 - 0.05), 0, 0, 0.05, 0.03, 0.62, C.black); }
    f.good('monitor', -0.08, 0.7305, -0.18, 0, { build: (g, o) => { K.GOODS.monitor[3](g, o); f.col(-0.08, 0.73, -0.18, 0.62, 0.5, 0.08, false); } }); f.good('keyboard', -0.08, 0.7305, 0.1); f.good('deskpad', 0.27, 0.7305, 0.12); f.good('mouse', 0.25, 0.7338, 0.12, 0.1);
    f.good('mug', 0.47, 0.7305, -0.1, 0.4, { m: C.glaze, full: 1 }); K.mags(...f.p(-0.55, 0.7305, 0.05), 5); f.good('pc', 0.52, 0, -0.12); f.tube(0, 0, 0, [[0.52, 0.2, -0.33], [0.4, 0.12, -0.36], [0.05, 0.3, -0.36], [-0.08, 0.7, -0.345]], 0.005, C.black, { seg: 14, seg2: 5 });
    f.col(0, 0.6, 0, w, 0.13, 0.7); f.shade(0, 0, w, 0.66); K.spot('pcdesk', f.p(0.45, 0.733, 0.17)); if (o.box !== false) { f.b(-0.5, 0.36, 0, 0.36, 0.32, 0.55, C.walnut); f.r(-0.5, 0.38, 0.28, 0.345, 0.27, 0.016, C.walnut, 0.005); f.bar(-0.5, 0.6, 0.3, 0.006, 0.12, C.metal); K.box('書斎の机', f.p(-0.5, 0.56, 0.29), face, 'cash'); }
  };
  K.officeChair = (x, y, z, ry = 0) => W.movable({ name: '椅子', kind: 'plastic', mass: 7, slip: 0.16, split: 12 }, () => { const m = fab(0x3a3d44); W.cyl(x, y + 0.08, z, 0.025, 0.34, C.black); for (let i = 0; i < 5; i++) { const a = i * 1.257; W.on(x + Math.sin(a) * 0.14, y + 0.055, z + Math.cos(a) * 0.14, 0.035, 0.025, 0.28, C.black, { ry: a }); W.ball(x + Math.sin(a) * 0.27, y + 0.028, z + Math.cos(a) * 0.27, 0.028, C.black, 1, { seg: 8, seg2: 6 }); } W.soft(x, y + 0.41, z, 0.48, 0.09, 0.47, m, { ry, puff: 0.35 }); const s = Math.sin(ry), c = Math.cos(ry); W.on(x - s * 0.24, y + 0.45, z - c * 0.24, 0.05, 0.2, 0.03, C.black, { ry }); W.on(x - s * 0.25, y + 0.58, z - c * 0.25, 0.44, 0.48, 0.06, m, { ry, r: 0.028, seg: 2 }); W.contact(x, y, z, 0.45, 0.45); });
  K.plush = (x, y, z, m) => W.movable({ name: 'ぬいぐるみ', kind: 'soft', mass: 0.4, hold: true }, () => { W.ball(x, y + 0.13, z, 0.13, m, 1.05); W.ball(x, y + 0.31, z, 0.1, m); for (const s of [-1, 1]) { W.ball(x + s * 0.075, y + 0.39, z, 0.035, m); W.ball(x + s * 0.12, y + 0.17, z + 0.05, 0.045, m, 1.4); W.ball(x + s * 0.07, y + 0.05, z + 0.11, 0.055, m); W.ball(x + s * 0.035, y + 0.33, z + 0.09, 0.011, C.black, 1, { seg: 6, seg2: 5 }); } W.ball(x, y + 0.29, z + 0.09, 0.035, C.cream, 0.8); W.contact(x, y, z, 0.25, 0.25, 0.06); });

  // ---------- 和室 ----------
  K.butsudan = (x, y, z, face) => {
    const f = at(x, y, z, face), m = M(0x2a1a14, { shine: 60 }), g = M(0xb8913f, { emissive: 0x2a1c06, shine: 60 });
    f.b(0, 0, 0, 0.72, 0.62, 0.45, m); drawers(f, 0.72, 0.62, 0.45, 2, 1, m, 0.04); f.r(0, 0.62, 0.01, 0.76, 0.03, 0.48, m, 0.008); f.b(0, 0.65, -0.2, 0.72, 0.85, 0.05, m); for (const s of [-1, 1]) { f.b(s * 0.34, 0.65, 0, 0.04, 0.85, 0.45, m); f.b(s * 0.47, 0.67, 0.29, 0.02, 0.8, 0.3, m, { ry: s * 0.6 }); f.b(s * 0.455, 0.72, 0.285, 0.012, 0.7, 0.24, g, { ry: s * 0.6 }); } f.b(0, 1.5, 0, 0.76, 0.06, 0.48, m); f.b(0, 0.66, -0.17, 0.64, 0.82, 0.012, g);
    f.b(0, 0.65, -0.08, 0.6, 0.12, 0.16, m); f.b(0, 0.77, -0.11, 0.4, 0.1, 0.09, m); f.b(0, 0.87, -0.12, 0.09, 0.2, 0.03, M(0x15100c)); f.b(0, 0.9, -0.103, 0.05, 0.14, 0.003, g); for (const s of [-1, 1]) { f.lathe(s * 0.22, 0.77, -0.06, [[0.025, 0], [0.012, 0.02], [0.012, 0.07], [0.025, 0.09]], g, { seg: 10 }); f.cyl(s * 0.22, 0.86, -0.06, 0.008, 0.06, C.white, { seg: 8 }); }
    f.good('rin', 0.17, 0.65, 0.12); f.lathe(-0.02, 0.65, 0.1, [[0.03, 0], [0.04, 0.015], [0.042, 0.05]], C.teal, { seg: 12 }); for (let i = 0; i < 3; i++) f.cyl(-0.03 + i * 0.01, 0.69, 0.1, 0.0015, 0.09, C.green, { seg: 4 }); f.lathe(-0.2, 0.65, 0.11, [[0.02, 0], [0.032, 0.015], [0.032, 0.05]], C.gloss, { seg: 10 }); f.ball(-0.2, 0.71, 0.11, 0.03, C.white, 0.7);
    f.col(0, 0, 0, 0.76, 1.55, 0.5); K.box('仏壇の引き出し', f.p(0, 0.47, 0.24), face, 'butsudan'); K.act('pray', '仏壇', f.p(0, 1.0, 0.18), {}); f.b(0, 1.95, -0.21, 0.28, 0.34, 0.02, C.black); const q = f.p(0, 2.12, -0.198); poster(q[0], q[1], q[2], 0.23, 0.29, [], { w: 92, h: 116, bg: '#cfc8b8', draw: (c) => { c.fillStyle = '#8a8378'; c.beginPath(); c.arc(46, 46, 20, 0, 7); c.fill(); c.fillRect(16, 72, 60, 50); } }, face);
    K.zabuton(...f.p(0, 0, 0.78), M('zabuton'), 0);
  };
  K.tokonoma = (x, y, z, w, d, face, wall = 'juraku') => { const f = at(x, y, z, face); f.r(0, 0, 0, w, 0.12, d, C.dwood, 0.01); f.cyl(-w / 2 - 0.02, 0, d / 2 - 0.05, 0.055, 2.4, C.cherry, { seg: 10 }); f.b(0, 2.05, d / 2 - 0.03, w, 0.35, 0.04, M(wall)); f.b(0, 2.02, d / 2 - 0.03, w, 0.05, 0.06, C.dwood); const q = f.p(0.1, 1.28, -d / 2 + 0.03); K.good('scroll', ...q, f.a, { build: () => { f.b(0.1, 0.62, -d / 2 + 0.016, 0.42, 1.36, 0.01, M('fabric', { color: 0x6d6a50 })); f.b(0.1, 0.76, -d / 2 + 0.0215, 0.35, 1.04, 0.002, M('fabric', { color: 0xa8985a })); f.bar(0.1, 1.985, -d / 2 + 0.022, 0.009, 0.43, C.dwood); f.tube(0.1, 1.985, -d / 2 + 0.022, [[-0.1, 0, 0], [0, 0.07, -0.004], [0.1, 0, 0]], 0.002, C.brown, { seg: 6, seg2: 4 }); poster(q[0], q[1], q[2], 0.32, 1.0, ['一', '期', '一', '会'], { w: 120, h: 380, bg: '#f0e9d4', size: 64 }, face); f.bar(0.1, 0.62, -d / 2 + 0.03, 0.014, 0.48, C.dwood); for (const s of [-1, 1]) f.bar(0.1 + s * 0.25, 0.62, -d / 2 + 0.03, 0.017, 0.02, C.cream); } }); f.col(0, 0, 0, w, 0.12, d, false); K.spot('tokonoma', f.p(-w / 2 + 0.3, 0.123, 0.02)); f.good('vase', w / 2 - 0.22, 0.1205, 0); };
  K.oshiire = (x, y, z, w, face, o = {}) => { // 半分あいた押入れ(中に布団)
    const f = at(x, y, z, face), d = o.d || 0.6; f.b(0, 0.86, -0.02, w - 0.06, 0.03, d - 0.08, C.maple); f.b(0, 0, -d / 2 + 0.02, w - 0.04, 2.0, 0.02, C.maple); for (const s of [-1, 1]) f.b(s * (w / 2 - 0.02), 0, 0, 0.05, 2.02, d, C.dwood); f.b(0, 2.0, 0, w, 0.06, d, C.dwood); f.b(0, 2.06, d / 2 - 0.02, w, 0.36, 0.03, M('fusuma')); f.b(-w / 4 + 0.01, 0.01, d / 2 - 0.015, w / 2, 1.99, 0.026, M('fusuma')); f.b(0, 0, d / 2 - 0.02, w, 0.012, 0.06, C.dwood);
    for (let i = 0; i < 3; i++) f.soft(w / 4 - 0.03, 0.89 + i * 0.13, -0.02, w / 2 - 0.08, 0.15, d - 0.12, M(['futonBlue', 'futonPink', 'stripe'][i]), { puff: 0.35, seg: 5 }); f.r(w / 4 - 0.03, 0.01, -0.02, w / 2 - 0.14, 0.3, d - 0.16, C.cardboard, 0.006); f.r(w / 4 - 0.03, 0.32, -0.02, w / 2 - 0.2, 0.24, d - 0.2, C.beige, 0.02);
    f.col(0, 0, 0, w, 2.05, d); const st = f.p(0, 0, d / 2 + 0.5); K.hide('押入れ', ...f.p(w / 4, 0.62, 0.02), f.a + PI, st, st); K.box('押入れの天袋', f.p(w / 4, 1.55, d / 2 + 0.02), face, 'oshiire');
  };
  K.zataku = (x, y, z, w, d) => { W.on(x, y + 0.3, z, w, 0.04, d, C.cherry, { r: 0.015 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) W.on(x + sx * (w / 2 - 0.09), y, z + sz * (d / 2 - 0.09), 0.07, 0.3, 0.07, C.cherry, { r: 0.015 }); W.contact(x, y, z, w, d, 0.05); W.addCollider(x - w / 2, x + w / 2, y, y + 0.48, z - d / 2, z + d / 2, false).top = y + 0.34; burn(4); K.good('kyusu', x - 0.18, y + 0.3405, z - 0.05, -0.5); K.good('yunomi', x + 0.08, y + 0.3405, z + 0.12); K.good('manju', x + 0.24, y + 0.3405, z - 0.08); K.spot('zataku', [x - w * 0.3, y + 0.343, z + d * 0.25]); };

  // ---------- 玄関 ----------
  // 靴の片方。底、甲、はき口、ひも
  K.shoe = (x, y, z, ry, m, o = {}) => {
    const sneaker = m === C.white || m === C.red, s = Math.sin(ry), c = Math.cos(ry), P = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c], u = sneaker ? m : M(m.color.getHex(), { shine: 62, kind: 'leather' }), e = { ry, into: o.into };
    W.loft(x, y, z, [[0, 0.036, 0.128, 0, 0, 2.5], [0.006, 0.041, 0.134, 0, 0, 2.5], [sneaker ? 0.024 : 0.014, 0.041, 0.133, 0, 0, 2.5]], sneaker ? C.gloss : C.dark, { ...e, seg: 16, sub: 1 });
    W.loft(x, y + (sneaker ? 0.022 : 0.013), z, [[0, 0.0385, 0.129, 0, 0, 2.4], [0.022, 0.039, 0.124, 0, -0.003, 2.3], [0.042, 0.035, 0.092, 0, -0.03, 2.2], [0.06, 0.031, 0.062, 0, -0.058, 2.2], [0.078, 0.03, 0.054, 0, -0.068, 2.2], [0.079, 0.025, 0.048, 0, -0.068, 2.2], [0.05, 0.024, 0.046, 0, -0.066, 2.2]], u, { ...e, seg: 16, sub: 1, cap: false }); { const q = P(0, -0.066); W.on(q[0], y + 0.05, q[1], 0.046, 0.004, 0.09, C.cream, e); }
    for (let i = 0; i < 3; i++) { const q = P(0, 0.012 + i * 0.022); W.box(q[0], y + (sneaker ? 0.079 : 0.07) - i * 0.0085, q[1], 0.042 - i * 0.003, 0.004, 0.005, sneaker ? (m === C.white ? C.navy : C.white) : C.black, e); }
  };
  K.shoes = (x, y, z, ry = 0, m = C.black) => { const s = Math.sin(ry), c = Math.cos(ry); for (const k of [-0.06, 0.06]) K.shoe(x + k * c, y, z - k * s, ry + k, m); };
  K.slippers = (x, y, z, ry, m) => K.good('slippers', x, y, z, ry, { m });
  K.umbrellas = (x, y, z) => W.movable({ name: '傘立て', kind: 'metal', mass: 2.4, hold: true, split: 2 }, () => { W.cyl(x, y, z, 0.11, 0.42, M(0x5b6266, { side: THREE.DoubleSide, shine: 50 }), { seg: 16, open: true, rt: 0.12 }); W.cyl(x, y, z, 0.11, 0.02, C.dark, { seg: 14 }); for (let i = 0; i < 4; i++) { const a = i * 1.7, t = 0.12, dx = Math.cos(a) * 0.05, dz = Math.sin(a) * 0.05, m = rng.pick([C.navy, C.red, C.bag, C.green, C.black]); W.geo(new THREE.CylinderGeometry(0.032, 0.012, 0.55, 8), x + dx, y + 0.34, z + dz, m, { rz: -t * Math.cos(a), rx: t * Math.sin(a) }); W.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 5), x + dx * 1.8, y + 0.68, z + dz * 1.8, C.black, { rz: -t * Math.cos(a), rx: t * Math.sin(a) }); W.geo(new THREE.TorusGeometry(0.028, 0.008, 5, 8, PI), x + dx * 2 + 0.028, y + 0.78, z + dz * 2, C.brown); } });
  K.getabako = (x, y, z, w, face, o = {}) => { const f = K.cupboard(x, y, z, w, 0.95, 0.38, face, o.m || C.wwood, { doors: w > 1 ? 4 : 2 }); K.box('下駄箱', f.p(0, 0.62, 0.2), face, 'shoebox'); K.plant(...f.p(-w * 0.32, 0.975, 0), 0.75, 'leafy'); f.r(0, 0.975, 0.02, 0.2, 0.02, 0.14, C.walnut, 0.008); f.torus(0.02, 1.0, 0.02, 0.018, 0.004, C.gold, { rx: PI / 2 }); f.b(0.045, 0.996, 0.02, 0.04, 0.004, 0.01, C.gold); K.spot('getabako', f.p(w * 0.32, 0.978, 0.03)); return f; };

  // ---------- 洗濯物と散らかり ----------
  const cloths2 = [0x7f8fa8, 0xb86f6a, 0xe6e1d4, 0x4d5a52, 0x3b4258, 0xc9a66a].map((c) => M('fabric', { color: c, side: DS })).concat(M('stripe', { side: DS }));
  const teeGeo = (s, ph) => { const nx = 14, ys = [0, 0.03, 0.07, 0.12, 0.17, 0.215, 0.235, 0.3, 0.4, 0.5, 0.6, 0.63], hw = [0.115, 0.17, 0.235, 0.285, 0.275, 0.262, 0.178, 0.172, 0.174, 0.178, 0.182, 0.184], P = [], U = [], I = []; ys.forEach((y, r) => { for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, x = u * hw[r], neck = r === 0 ? 0.05 * Math.max(0, 1 - (u / 0.5) ** 2) : r === 1 ? 0.028 * Math.max(0, 1 - (u / 0.34) ** 2) : 0; P.push(x * s, -(y + neck) * s, (Math.sin(x * 26 + ph) * 0.02 + Math.sin(x * 9 + y * 5 + ph * 2) * 0.025) * (0.25 + y * 1.6)); U.push(x / 0.5, y / 0.5); if (r && i) { const k = r * (nx + 1) + i; I.push(k, k - nx - 2, k - 1, k, k - nx - 1, k - nx - 2); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  K.laundry = (x, y, z, ry, into) => { // 1枚ぶん。y は竿の高さ
    const kind = rng.int(0, 3), ci = cloths.indexOf(rng.pick(cloths)), m = cloths2[ci], o = { ry, into };
    if (kind <= 1) { const s = rng.range(0.7, 1.0); W.geo(teeGeo(s, x * 7), x, y - 0.05, z, m, o); W.tube(x, y, z, [[0, 0.03, 0], [0.016, 0.018, 0], [0.008, 0.0, 0], [0, -0.02, 0]], 0.0022, C.metal, { ...o, seg: 8, seg2: 4 }); W.tube(x, y, z, [[-0.15 * s, -0.062, 0], [0, -0.022, 0], [0.15 * s, -0.062, 0]], 0.0045, C.white, { ...o, seg: 8, seg2: 5 }); } else if (kind === 2) W.drape(x, y + 0.01, z, 0.36, 0.72, rng.pick([M(0xe9dcc6, { side: DS, kind: 'fur' }), M(0x8fb0c4, { side: DS, kind: 'fur' }), M(0xd9a0a8, { side: DS, kind: 'fur' })]), { ...o, folds: 2, amp: 0.012 });
    else { W.box(x, y - 0.09, z, 0.4, 0.012, 0.26, C.teal, { ...o, r: 0.005 }); W.tube(x, y, z, [[-0.16, -0.08, 0], [0, 0.03, 0], [0.16, -0.08, 0]], 0.0025, C.metal, { ...o, seg: 8, seg2: 4 }); const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < 6; i++) { const dx = -0.15 + (i % 3) * 0.15, dz = -0.08 + Math.floor(i / 3) * 0.16; W.drape(x + dx * c + dz * s, y - 0.1, z - dx * s + dz * c, 0.08, 0.19, cloths2[cloths.indexOf(rng.pick(cloths))], { ...o, folds: 1, amp: 0.008 }); } }
  };
  K.pileOfClothes = (x, y, z) => { for (let i = 0; i < 4; i++) W.wear(x + rng.range(-0.12, 0.12), y + i * 0.02, z + rng.range(-0.12, 0.12), rng.range(0.4, 0.6), rng.range(0.35, 0.5), 0.09, rng.pick(cloths), { ry: rng.range(0, 6) }); W.contact(x, y, z, 0.6, 0.55, 0.05); };
  K.foldedClothes = (x, y, z, n = 5) => K.good('towels', x, y, z, 0, { name: 'たたんだ洗濯物', value: 1200, weight: 1.1, build: () => { for (let i = 0; i < n; i++) W.soft(x + rng.range(-0.01, 0.01), y + i * 0.035, z, 0.28, 0.04, 0.24, rng.pick(cloths), { puff: 0.3, seg: 6, ry: rng.range(-0.05, 0.05) }); } });
  K.boxes = (x0, x1, z0, z1, y, n = 7) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (let i = 0; i < n; i++) { const s = rng.range(0.36, 0.5), col = i % 3, row = Math.floor(i / 3), px = x0 + 0.25 + col * (x1 - x0 - 0.5) / 2, py = y + row * 0.36, ry = rng.range(-0.12, 0.12); if (row > 1) break; const w = Math.min(s, (x1 - x0 - 0.5) / 2 - 0.03, 0.46), pz = cz + rng.range(-0.08, 0.08); W.movable({ name: '段ボール箱', kind: 'paper', mass: 2 + (i % 3) * 1.2, hold: true }, () => { const q = at(px, py, pz); carton(q, 0, 0, 0, w, 0.355, s * 0.8, ['okuri', 'mikanbako', 'waremono', 'okuri', 'okuri', 'mikanbako'][i % 6], { ry }); W.contact(px, py, pz, w, s * 0.8, 0.05); W.addCollider(px - w / 2, px + w / 2, py, py + 0.355, pz - s * 0.4, pz + s * 0.4, false); }); } };
  K.vacuum = (x, y, z) => { K.good('vacuum', x, y, z + 0.02); W.contact(x, y, z, 0.25, 0.14, 0.05); };
  K.fan = (x, y, z) => W.movable({ name: 'ファンヒーター', kind: 'metal', mass: 8 }, () => { W.on(x, y + 0.02, z, 0.38, 0.4, 0.17, C.gloss, { r: 0.024, seg: 2 }); W.on(x, y, z, 0.4, 0.022, 0.2, C.dark, { r: 0.006 }); W.on(x, y + 0.075, z + 0.0845, 0.31, 0.15, 0.004, C.black); for (let i = 0; i < 6; i++) W.box(x, y + 0.09 + i * 0.024, z + 0.0895, 0.31, 0.004, 0.012, C.gray, { rx: 0.5 }); W.label(x - 0.06, y + 0.345, z + 0.0862, 0.1, 0.042, 'led0', { glow: 0.6 }); for (let i = 0; i < 3; i++) W.on(x + 0.03 + i * 0.045, y + 0.335, z + 0.0845, 0.032, 0.018, 0.004, i ? C.gray : C.orange, { r: 0.0015 }); W.on(x + 0.09, y + 0.418, z, 0.14, 0.006, 0.12, C.gray, { r: 0.002 }); W.contact(x, y, z, 0.38, 0.2, 0.08); W.addCollider(x - 0.2, x + 0.2, y, y + 0.43, z - 0.1, z + 0.1, false); });
  K.alarm = (x, y, z, face) => { const act = K.act('alarm', '目覚まし時計', [x, y + 0.06, z], {}); K.good('alarm', x, y, z, ANG[face], { act }); };
  K.panelBreaker = (x, y, z, face) => { const f = at(x, y, z, face); f.r(0, 0, 0.045, 0.42, 0.26, 0.09, C.gloss, 0.012); f.b(0, 0.05, 0.092, 0.36, 0.15, 0.004, C.gray); for (let i = 0; i < 7; i++) f.b(-0.14 + i * 0.047, 0.1, 0.097, 0.026, 0.05, 0.012, i ? C.black : C.red); K.act('breaker', '分電盤', f.p(0, 0.1, 0.1), {}); info.breakerPos = V(...f.p(0, 0.1, 0.1)); };
  // 布団をかぶって家族のふり(暗いときだけ通じる)
  K.pretend = (name, x, y, z, yaw, stand) => K.hide(name, x, y, z, PI, stand, stand, { pretend: true });
  // 片づけられる散らかりの山
  K.mess = (x, y, z) => {
    const parts = [], g = new THREE.Group(), o = (e = {}) => ({ ...e, into: parts });
    for (let i = 0; i < 3; i++) W.wear(rng.range(-0.15, 0.15), 0.012 * i, rng.range(-0.15, 0.15), rng.range(0.32, 0.5), rng.range(0.28, 0.42), 0.07, rng.pick(cloths), o({ ry: rng.range(0, 6) }));
    for (let i = 0; i < 3; i++) W.on(rng.range(-0.28, 0.28), 0.004 + i * 0.012, rng.range(-0.28, 0.28), 0.21, 0.012, 0.28, rng.pick(colors), o({ ry: rng.range(0, 6) }));
    mergeBy(parts).forEach((m) => { m.receiveShadow = true; g.add(m); }); g.position.set(x, y, z); W.scene.add(g); K.act('tidy', '散らかった山', [x, y + 0.08, z], { mesh: g });
  };
  return K;
}
