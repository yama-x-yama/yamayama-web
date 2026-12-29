// 初詣ステージの世界：元日の朝の神社（架空の「礼儀神社」）、人の列、講師の登場、ぶっ飛び
// 向き：参道は -z へのびる。鳥居 z=3 → こま犬 → 人の列 → 拝殿 z=-13。左に手水舎、右に授与所。カメラはいつも -z を見る
import { THREE, G, part, group, flat, toon, bake, canvasTex } from './toon.js';
import * as P from './people.js';
import { S, hemi, sun, view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame, hands } from './core.js';
import { audio } from './audio.js';
import { flash, say, hush } from './ui.js';
import { C, full, jump, HID, pop, land, STAND, run, puff, debris, flyStar, splat, fall, only, hop } from './stage.js';

/** このステージの物は全部ここ */
export const H = {};
const PI = Math.PI, RED = 0xd8392b, DARK = 0x5f3820, WOOD = 0xb87845, STONE = 0xb9b4a6, STONE2 = 0x9b978b, GOLD = 0xf2c230, WHITE = 0xfffdf5, GREEN = 0x3f7d4a;
const FONT = '"Dela","Zen","Hiragino Sans","Yu Gothic",sans-serif';
/** 字の書いてある板。v:たて書き */
function sign(parent, w, h, text, o = {}) {
  const k = 256 / Math.max(w, h), t = canvasTex(w * k | 0, h * k | 0, (c, W, Hh) => {
    c.fillStyle = o.bg ?? '#fffdf5'; c.fillRect(0, 0, W, Hh); c.fillStyle = o.fg ?? '#1a1410'; c.textAlign = 'center'; c.textBaseline = 'middle'; const n = [...text];
    if (o.v) { const s = Math.min(W * 0.8, Hh * 0.94 / n.length); c.font = `${s * 0.92}px ${FONT}`; n.forEach((ch, i) => c.fillText(ch, W / 2, Hh / 2 + (i - (n.length - 1) / 2) * s)); }
    else { const s = Math.min(Hh * 0.8, W * 0.92 / n.length); c.font = `${s}px ${FONT}`; c.fillText(text, W / 2, Hh * 0.53); }
  });
  return part(parent, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }), { p: o.p, r: o.r, line: 0 });
}
/** ぎざぎざの白い紙（紙垂） */
const shide = (parent, p, s = 1) => { const g = group(parent, p); g.scale.setScalar(s); for (let i = 0; i < 4; i++) part(g, G.box(0.13, 0.12, 0.012), WHITE, { p: [i % 2 ? 0.05 : -0.03, -0.06 - i * 0.1, 0], line: 0.6 }); return g; };
/** 切り妻屋根。w:幅 d:奥行き h:高さ */
function gable(parent, w, d, h, col, rib, p) {
  const g = group(parent, p), a = Math.atan2(h, d / 2), l = Math.hypot(h, d / 2) + 0.12;
  for (const s of [-1, 1]) { const r = part(g, G.box(w, 0.14, l), col, { p: [0, h / 2, s * d / 4], r: [s * a, 0, 0] }), n = Math.round(w / 0.44); for (let i = 0; i <= n; i++) part(r, G.cap(0.045, l - 0.12, 6), rib, { p: [(i / n - 0.5) * (w - 0.12), 0.08, 0], r: [PI / 2, 0, 0], line: 0.4 }); }
  part(g, G.cap(0.12, w, 8), rib, { p: [0, h + 0.08, 0], r: [0, 0, PI / 2] }); return g;
}

// ================================================================ 人
/** 着物の人。o は people.js の doll と同じ＋ {obi, skirt, sleeve} */
function kimono(o) {
  return P.doll({ shoes: 0xf5f1e6, ...o, extra: d => {
    part(d.root, G.lathe([[0.19, 0.06], [0.25, 0.07], [0.29, 0.34], [0.275, 0.68], [0, 0.72]]), o.skirt ?? o.top, { s: [1, 1, 0.86] });
    if (o.obi) { part(d.body, G.cyl(0.284, 0.29, 0.17, 18), o.obi, { p: [0, 0.2, 0], s: [1, 1, 0.84] }); part(d.body, G.box(0.34, 0.26, 0.1), o.obi, { p: [0, 0.24, -0.27] }); }
    for (const s of [-1, 1]) part(d.body, G.box(0.055, 0.3, 0.02), o.collar ?? WHITE, { p: [s * 0.055, 0.43, 0.185], r: [-0.3, 0, s * -0.42], line: 0.5 });
    if (o.sleeve) for (const a of d.arms) part(a.el, G.box(0.06, o.sleeve, 0.3), o.top, { p: [0, -0.12, -0.13 - o.sleeve * 0.1] });
    o.more?.(d);
  } });
}
const longHair = (h, c) => { part(h, G.dome(0.293, 22, 0.56), c, { p: [0, 0.035, -0.035], r: [-0.42, 0, 0] }); part(h, G.sphere(0.24), c, { p: [0, -0.02, -0.1], s: [1.1, 1.1, 0.8] }); part(h, G.cap(0.11, 0.55, 10), c, { p: [0, -0.42, -0.2], s: [1.1, 1, 0.6] }); part(h, G.box(0.26, 0.05, 0.12), WHITE, { p: [0, -0.3, -0.2], line: 0.6 }); for (const s of [-1, 1]) part(h, G.cap(0.05, 0.22, 8), c, { p: [s * 0.25, -0.06, 0.05] }); };
const upHair = (h, c) => {
  part(h, G.dome(0.292, 22, 0.56), c, { p: [0, 0.03, -0.03], r: [-0.45, 0, 0] }); part(h, G.sphere(0.24), c, { p: [0, 0.02, -0.1], s: [1.05, 1.05, 0.85] }); part(h, G.sphere(0.15), c, { p: [0.05, 0.28, -0.14], s: [1.2, 0.9, 1] });
  for (const [x, y, z, k] of [[0.24, 0.17, 0.08, 1], [0.29, 0.06, 0.0, 0.75]]) { for (let i = 0; i < 5; i++) part(h, G.sphere(0.045 * k, 8), 0xff5b6e, { p: [x + Math.cos(i * 1.256) * 0.05 * k, y + Math.sin(i * 1.256) * 0.05 * k, z + 0.04], line: 0.5 }); part(h, G.sphere(0.03 * k, 8), GOLD, { p: [x, y, z + 0.075], line: 0.4 }); }
};
const makeFriend = () => kimono({ top: 0xf27fa6, obi: GOLD, sleeve: 0.52, hair: upHair, hairColor: 0x4a2d22, scale: 0.97, more: d => {
  part(d.body, G.torus(0.13, 0.062, PI * 2, 18), WHITE, { p: [0, 0.56, 0], r: [PI / 2, 0, 0], s: [1.15, 1, 1] });
  for (const [x, y, z, c] of [[-0.12, 0.2, 0.235, 0xffffff], [0.12, 0.36, 0.235, 0xffd94a], [0.02, 0.5, 0.235, 0xffffff], [-0.15, 0.52, 0.2, 0x6fd0c8], [0.17, 0.14, 0.215, 0x6fd0c8]]) for (let i = 0; i < 5; i++) part(d.root, G.sphere(0.026, 8), c, { p: [x + Math.cos(i * 1.256) * 0.035, y + Math.sin(i * 1.256) * 0.035, z], s: [1, 1, 0.4], line: 0 });
} });
// もの知りのおじさん：ハンチング、口ひげ、フードつきの上着
const makeKnow = () => P.doll({ top: 0x7a8450, bottom: 0x4a4038, hair: P.hair.father, hairColor: 0x8d8a86, glasses: 0x2a2422, brow: 1.2, scale: 1.02, shoes: 0x3a2a22, extra: d => {
  part(d.head, G.dome(0.305, 20, 0.5), 0x8a5a34, { p: [0, 0.1, -0.02], s: [1.04, 0.72, 1.06] }); part(d.head, G.sphere(0.2, 16), 0x8a5a34, { p: [0, 0.13, 0.2], s: [1.15, 0.24, 0.95], r: [0.15, 0, 0] });
  for (const s of [-1, 1]) part(d.head, G.sphere(0.06), 0x8d8a86, { p: [s * 0.055, -0.08, 0.262], s: [1.35, 0.55, 0.6], r: [0, 0, s * -0.25], line: 0.5 });
  H.hood = group(d.body, [0, 0.5, -0.24]); H.hood.userData.live = true; part(H.hood, G.dome(0.2, 16, 0.5), 0x6b7446, { r: [PI, 0, 0], s: [1.15, 0.85, 0.8] }); part(H.hood, G.torus(0.2, 0.035), 0x5a6239, { r: [PI / 2, 0, 0], s: [1.15, 0.8, 1] });
  part(d.body, G.box(0.03, 0.44, 0.02), 0xe9d9ae, { p: [0, 0.28, 0.225], r: [-0.13, 0, 0], line: 0.4 });
} });
const makeMiko = () => { const d = kimono({ top: WHITE, skirt: 0xe0382c, sleeve: 0.36, collar: 0xe0382c, hair: longHair, hairColor: 0x1d1a20, scale: 0.96, more: q => part(q.body, G.cyl(0.29, 0.292, 0.11, 18), 0xe0382c, { p: [0, 0.07, 0], s: [1, 1, 0.84] }) }); return d; };
const makePriest = () => { const d = kimono({ top: 0xcfe9ee, skirt: 0x8a6fb0, sleeve: 0.42, hair: P.hair.short, hairColor: 0x3a3532, square: false, brow: 1.3, scale: 1.04, more: q => {
  const e = H.eboshi = group(q.head, [0, 0.2, -0.05]); e.userData.live = true; part(e, G.cyl(0.13, 0.2, 0.36, 16), 0x17151a, { p: [0, 0.16, 0], s: [0.8, 1, 1.15] }); part(e, G.sphere(0.13, 14), 0x17151a, { p: [0, 0.34, 0], s: [0.8, 0.6, 1.15] });
  part(q.arms[1].hand, G.box(0.07, 0.46, 0.015), WOOD, { p: [-0.05, 0.1, 0.09] });
} }); return d; };
/** 列にならぶ人（表情は変わらないが、軽い）。お:{coat|kimono, hair, hat} */
function mob(o) {
  const g = group(null), b = group(g), c = o.c;
  if (o.kimono) { part(b, G.lathe([[0.19, 0.02], [0.25, 0.04], [0.29, 0.34], [0.275, 0.68], [0, 0.7]]), c, { s: [1, 1, 0.86] }); part(b, G.cyl(0.284, 0.29, 0.17, 16), o.obi ?? GOLD, { p: [0, 0.86, 0], s: [1, 1, 0.84] }); part(b, G.box(0.36, 0.3, 0.1), o.obi ?? GOLD, { p: [0, 0.9, -0.27] }); part(b, G.torus(0.13, 0.055), WHITE, { p: [0, 1.22, 0], r: [PI / 2, 0, 0] }); }
  else { for (const s of [-1, 1]) { part(b, G.cap(0.095, 0.42), o.pants ?? 0x3a3f55, { p: [s * 0.13, 0.36, 0] }); part(b, G.sphere(0.12), 0x4a3a2e, { p: [s * 0.13, 0.06, 0.06], s: [0.9, 0.55, 1.45] }); } part(b, G.torus(0.13, 0.05), o.scarf ?? 0xe8453c, { p: [0, 1.23, 0], r: [PI / 2, 0, 0] }); }
  part(b, G.lathe([[0, 0], [0.25, 0.0], [0.285, 0.12], [0.265, 0.34], [0.2, 0.52], [0.1, 0.6], [0, 0.61]]), c, { p: [0, 0.66, 0], s: [1, 1, 0.82] });
  for (const s of [-1, 1]) { part(b, G.cap(0.075, 0.36), c, { p: [s * 0.27, 0.97, 0.06], r: [-0.35, 0, s * 0.16] }); if (o.kimono) part(b, G.box(0.06, 0.4, 0.28), c, { p: [s * 0.3, 0.78, -0.02] }); part(b, G.sphere(0.08, 12), 0xf3c49a, { p: [s * 0.26, 0.74, 0.18] }); }
  part(b, G.sphere(0.27, 18), 0xf3c49a, { p: [0, 1.53, 0] }); part(b, G.sphere(0.042, 8), 0xf3c49a, { p: [0, 1.5, 0.27] });
  for (const s of [-1, 1]) { part(b, G.sphere(0.066, 12), 0xffffff, { p: [s * 0.1, 1.585, 0.225], s: [1, 1, 0.5], line: 0.7 }); part(b, G.sphere(0.028, 8), 0x120d0a, { p: [s * 0.1, 1.585, 0.258], s: [1, 1, 0.5], line: 0 }); } part(b, G.box(0.09, 0.016, 0.02), 0x1a1410, { p: [0, 1.4, 0.246], line: 0 });
  const h = group(b, [0, 1.53, 0]);
  if (o.hat) { part(h, G.dome(0.29, 18, 0.5), o.hat, { p: [0, 0.06, -0.01] }); part(h, G.torus(0.275, 0.045), WHITE, { p: [0, 0.08, 0], r: [PI / 2, 0, 0] }); part(h, G.sphere(0.075, 10), WHITE, { p: [0, 0.37, 0] }); } else (o.hair ?? P.hair.short)(h, o.hc ?? 0x2b211c);
  g.scale.setScalar(o.k ?? 1); bake(b); return g;
}
function pigeon(wings) {
  const g = group(null), b = group(g), c = 0x8d98ad;
  part(b, G.sphere(0.1, 14), c, { p: [0, 0.13, 0], s: [0.85, 0.85, 1.4] }); part(b, G.sphere(0.055, 12), 0x5c8f7c, { p: [0, 0.23, 0.1], s: [1, 1.2, 1] }); part(b, G.sphere(0.055, 12), 0x707c94, { p: [0, 0.29, 0.13] }); part(b, G.cone(0.018, 0.05, 6), 0xf2b230, { p: [0, 0.285, 0.195], r: [PI / 2, 0, 0], line: 0.4 }); part(b, G.box(0.09, 0.02, 0.16), 0x5a657c, { p: [0, 0.13, -0.18], r: [0.15, 0, 0], line: 0.6 });
  for (const s of [-1, 1]) { part(b, G.sphere(0.017, 8), 0xffffff, { p: [s * 0.04, 0.305, 0.16], line: 0.4 }); part(b, G.sphere(0.009, 6), 0x120d0a, { p: [s * 0.046, 0.305, 0.174], line: 0 }); part(b, G.cap(0.009, 0.06, 5), 0xe86a4a, { p: [s * 0.04, 0.03, 0.02], line: 0.3 }); }
  if (wings) g.w = [-1, 1].map(s => { const w = group(g, [s * 0.07, 0.17, 0]); part(w, G.sphere(0.11, 12), 0x707c94, { p: [s * 0.11, 0, -0.02], s: [1.25, 0.16, 0.8] }); return w; }); else for (const s of [-1, 1]) part(b, G.sphere(0.085, 10), 0x707c94, { p: [s * 0.065, 0.14, -0.03], s: [0.35, 0.7, 1.35] });
  bake(b); return g;
}

// ================================================================ 場所
export function build(root) {
  const st = group(root), g = H.root = group(root); H.at = {}; // st:動かない物
  for (const k of ['torii', 'sando', 'temizu', 'haiden', 'juyo']) H.at[k] = group(root);
  // 地面・参道
  part(g, new THREE.CircleGeometry(70, 48), 0xe3d6b8, { p: [0, -0.01, 0], r: [-PI / 2, 0, 0], line: 0 }); for (const s of [-1, 1]) part(g, G.box(30, 0.02, 60), 0x9dba6a, { p: [s * (s < 0 ? 26.5 : 29.5), 0, -8], line: 0 });
  const slab = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#cfc8b6'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 3; x++) { c.fillStyle = ['#d8d1bf', '#c9c2b0', '#d2cab6'][(x * 2 + y * 5) % 3]; const o = x === 1 ? 0 : h / 16; c.fillRect(x * w / 3 + 2, (y * h / 8 + o) % h + 2, w / 3 - 4, h / 8 - 4); } c.strokeStyle = '#8f8876'; c.lineWidth = 3; for (const x of [1.5, w / 3, w * 2 / 3, w - 1.5]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } }, [1, 5]);
  part(g, new THREE.PlaneGeometry(2.5, 26), toon(0xffffff, { map: slab }), { p: [0, 0.012, 1.6], r: [-PI / 2, 0, 0], line: 0 }); // 下からは見えない（床が抜ける時に、穴から空が見える）
  // 初日の出・山・雲
  const sn = H.sun = group(g, [-17, 31, -78]); for (const [r, c] of [[10.5, 0xffd08a], [8.6, 0xffe0a0], [6.6, 0xfff6d8]]) part(sn, new THREE.CircleGeometry(r, 40), flat(c), { p: [0, 0, -r * 0.05], line: 0 });
  for (const [x, z, r, h, c] of [[-34, -70, 19, 13, 0x8d86b4], [-8, -74, 22, 11, 0xa292bb], [24, -70, 24, 17, 0x7f7dae], [48, -60, 20, 12, 0x9a8fb8], [-54, -50, 20, 14, 0x9a8fb8], [-14, 66, 24, 15, 0x8d86b4], [20, 70, 26, 12, 0xa292bb]]) part(g, G.cone(r, h, 24), flat(c), { p: [x, h / 2 - 0.5, z], line: 0 });
  H.clouds = [[-10, 21, -60, 1.5], [14, 24, -62, 2], [30, 18, -58, 1.6], [-36, 24, -60, 1.7]].map(([x, y, z, k]) => { const c = group(g, [x, y, z]); for (const [a, b, q] of [[-1.3, 0, 0.8], [0, 0.25, 1.1], [1.4, 0, 0.7]]) part(c, G.sphere(q * k, 12), 0xffeedd, { p: [a * k, b * k, 0], s: [1.6, 0.5, 0.4], line: 0, flat: true }); return c; });
  // 杉の木
  for (const [x, z, k] of [[-12, -14, 1.2], [-14.5, -9, 1], [-10.5, -19, 1.35], [-7.5, -23, 1.3], [-14, -2, 1.1], [-17, -17, 1.5], [8, -23, 1.35], [11.5, -19, 1.25], [14.5, -14, 1.3], [16, -8, 1.1], [18, -18, 1.5], [16.5, 0, 1.1], [-3, -26, 1.4], [3.5, -26, 1.5], [-16, 6, 1.2], [15, 8, 1.2], [-7, 17, 1.2], [-3.2, 24, 1.5], [3.4, 21, 1.3], [7.5, 27, 1.6], [0.6, 33, 1.7], [-10, 28, 1.6], [11, 17, 1.2]]) { part(st, G.cyl(0.18 * k, 0.26 * k, 2.6 * k, 8), 0x6d4a33, { p: [x, 1.3 * k, z] }); for (let i = 0; i < 4; i++) part(st, G.cone((1.7 - i * 0.33) * k, 2 * k, 9), [0x35704a, GREEN][i % 2], { p: [x, (2.7 + i * 1.05) * k, z] }); }
  buildTorii(st, g); buildSando(st, g); buildTemizu(st, g); buildHaiden(st, g); buildJuyo(st, g); buildStall(st, g); bake(st);
  // 人
  const D = { tomo: makeFriend(), know: makeKnow(), kan: makePriest(), miko: makeMiko() }; Object.assign(H, D); H.cast = Object.values(D); H.cast.forEach(d => { addDoll(d, root); d.base = d.root.scale.x; });
  const bun = P.hair.bun, bob = P.hair.bob, twin = P.hair.twin, K = [{ c: 0x3f8fd0, kimono: 1, obi: 0xffc93a, hair: upHair, hc: 0x2b211c }, { c: 0x46566e, hat: 0x2f7f6a, scarf: 0xf2b230 }, { c: 0xe8a23a, hair: twin, hc: 0x3a2620, k: 0.72, scarf: 0x3f8fd0 }, { c: 0xc7454f, hair: bob, hc: 0x54382b, scarf: WHITE }, { c: 0x6a4f9a, kimono: 1, obi: 0xe9e4d6, hair: bun, hc: 0xd8d4ce, k: 0.88 }, { c: 0x5c7a52, hair: P.hair.father, hc: 0x9a9792 }, { c: 0x2fa9a4, kimono: 1, obi: 0xff7a5a, hair: upHair, hc: 0x4a2d22 }, { c: 0xd9b48a, hat: 0xc7454f, scarf: 0x6a4f9a }, { c: 0x3a4a7a, hair: P.hair.short, hc: 0x6b4632 }, { c: 0xf0a0b8, hair: bob, hc: 0x2b211c, k: 0.8, scarf: 0xffd94a }];
  H.mobs = K.map(k => { const m = mob(k); m.k = k.k ?? 1; root.add(m); return m; });
  H.birds = Array.from({ length: 4 }, () => { const b = pigeon(); root.add(b); return b; }); H.hero = pigeon(true); root.add(H.hero);
  // 火・人の列は、いつも少し動く（見えている時だけ）
  let t = 0; onFrame(dt => { if (!H.shown?.()) return; t += dt; H.fire.children.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 13 + i * 2) * 0.22; f.rotation.z = Math.sin(t * 9 + i) * 0.12; }); H.clouds.forEach((c, i) => { c.position.x += dt * 0.12 * (i % 2 ? 1 : 0.6); }); if (H.lively) H.mobs.forEach((m, i) => { m.position.y = Math.abs(Math.sin(t * 9 + i * 1.3)) * 0.16 * H.lively; }); H.birds.forEach((b, i) => { b.rotation.x = Math.max(0, Math.sin(t * 5 + i * 2.1)) * 0.5; }); });
  costumes();
}

function buildTorii(st) {
  const t = group(st, [0, 0, 3]); for (const s of [-1, 1]) { part(t, G.cyl(0.2, 0.25, 4.7, 18), RED, { p: [s * 2.05, 2.35, 0], r: [0, 0, s * 0.02] }); part(t, G.cyl(0.32, 0.35, 0.4, 18), 0x2a2422, { p: [s * 2.1, 0.2, 0] }); }
  part(t, G.box(5.4, 0.26, 0.26), RED, { p: [0, 3.75, 0] }); part(t, G.box(6.1, 0.24, 0.42), RED, { p: [0, 4.62, 0] }); part(t, G.box(6.5, 0.2, 0.56), 0x2a2422, { p: [0, 4.84, 0] }); for (const s of [-1, 1]) part(t, G.box(0.75, 0.2, 0.56), 0x2a2422, { p: [s * 3.5, 4.93, 0], r: [0, 0, s * 0.24] });
  part(t, G.box(0.74, 0.94, 0.12), 0x2a2422, { p: [0, 4.18, 0.2] }); sign(H.root, 0.6, 0.8, '礼儀', { v: 1, bg: '#2a2422', fg: '#f2c230', p: [0, 4.18, 3.27] });
  // しめ縄
  rope(t, 3.5, 0.1, [0, 3.42, 0.06]); for (const x of [-1.2, -0.4, 0.4, 1.2]) shide(t, [x, 3.36, 0.14]);
  for (const s of [-1, 1]) { const k = group(st, [s * 2.8, 0, 3.7]); part(k, G.cyl(0.24, 0.22, 0.42), 0xd9b45a, { p: [0, 0.21, 0] }); for (const [x, h] of [[-0.1, 0.75], [0, 0.98], [0.1, 0.62]]) part(k, G.cyl(0.058, 0.058, h, 10), 0x7fae4a, { p: [x, 0.4 + h / 2, 0] }); for (const a of [-1, 1]) part(k, G.sphere(0.15, 10), GREEN, { p: [a * 0.18, 0.5, 0.05] }); part(k, G.sphere(0.05, 8), 0xe8453c, { p: [0.12, 0.6, 0.18] }); }
  // 石の柵とのぼり
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) part(st, G.box(0.24, 1.0, 0.24), STONE, { p: [s * (4.6 + i * 0.62), 0.5, 3] }); part(st, G.box(5.6, 0.14, 0.14), STONE2, { p: [s * 7, 0.72, 3] }); }
  for (const [x, z, a, b] of [[-2.7, 0.8, '#e3122d', '#fff'], [2.7, 0.8, '#fffdf5', '#e3122d'], [-2.7, -1.4, '#fffdf5', '#e3122d'], [2.7, -1.4, '#e3122d', '#fff']]) { part(st, G.cyl(0.03, 0.03, 3.4, 8), WHITE, { p: [x - 0.32, 1.7, z] }); part(st, G.cyl(0.02, 0.02, 0.7, 8), WHITE, { p: [x, 3.3, z], r: [0, 0, PI / 2] }); sign(H.root, 0.58, 2.3, '初詣', { v: 1, bg: a, fg: b, p: [x + 0.02, 2.1, z] }); }
}
/** ねじった縄 */
function rope(parent, w, r, p, col = 0xe2c77e) { const g = group(parent, p), n = Math.round(w / (r * 1.5)); for (let i = 0; i <= n; i++) { const x = i / n * 2 - 1; part(g, G.sphere(r, 10), col, { p: [x * w / 2, x * x * r * 1.4, 0], s: [1.15, 1.15 - x * x * 0.35, 1.15 - x * x * 0.35], r: [0, 0, 0.75], line: 0.8 }); } return g; }

function buildSando(st, g) {
  for (const s of [-1, 1]) {
    // こま犬の台（左は空き）、灯ろう
    const b = group(st, [s * 1.75, 0, -3.6]); part(b, G.box(1.0, 0.22, 1.0), STONE2, { p: [0, 0.11, 0] }); part(b, G.box(0.78, 0.74, 0.78), STONE, { p: [0, 0.55, 0] }); part(b, G.box(0.94, 0.14, 0.94), STONE2, { p: [0, 0.98, 0] });
    for (const z of [-6.2]) { const l = group(st, [s * 1.85, 0, z]); part(l, G.cyl(0.34, 0.4, 0.2, 6), STONE2, { p: [0, 0.1, 0] }); part(l, G.cyl(0.13, 0.16, 0.85, 12), STONE, { p: [0, 0.6, 0] }); part(l, G.cyl(0.32, 0.2, 0.14, 6), STONE2, { p: [0, 1.08, 0] }); part(l, G.box(0.36, 0.34, 0.36), 0xffe08a, { p: [0, 1.32, 0] }); for (const [x, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(l, G.box(0.08, 0.36, 0.08), STONE, { p: [x * 0.17, 1.32, q * 0.17] }); part(l, G.cone(0.52, 0.3, 6), STONE2, { p: [0, 1.64, 0] }); part(l, G.sphere(0.09, 10), STONE, { p: [0, 1.84, 0] }); }
    // 提灯の列
    for (let i = 0; i < 4; i++) { const z = -0.6 - i * 2.05; part(st, G.cyl(0.045, 0.05, 3.1, 8), DARK, { p: [s * 3.3, 1.55, z] }); } part(st, G.cyl(0.02, 0.02, 6.4, 6), DARK, { p: [s * 3.3, 3.0, -3.7], r: [PI / 2, 0, 0], line: 0.4 }); for (let i = 0; i < 7; i++) { const z = -0.7 - i * 1.0; part(st, G.sphere(0.21, 14), i % 2 ? 0xfff3dc : 0xe8392b, { p: [s * 3.3, 2.7, z], s: [0.9, 1.1, 0.9] }); for (const y of [0.22, -0.22]) part(st, G.cyl(0.1, 0.1, 0.05, 12), 0x2a2422, { p: [s * 3.3, 2.7 + y, z], line: 0.6 }); }
  }
  sign(g, 0.6, 0.24, 'ただいま休み中', { p: [-1.75, 0.6, -3.2] });
  H.koma = lion(group(g, [1.75, 1.05, -3.6])); H.koma.rotation.y = -0.25; bake(H.koma);
}
/** こま犬。すわった石の犬 */
function lion(o, c = 0x9aa79c, d = 0x7f8d83) {
  part(o, G.sphere(0.3), c, { p: [0, 0.27, -0.12], s: [1.05, 0.9, 1.1] }); part(o, G.sphere(0.26), c, { p: [0, 0.48, 0.02], s: [0.95, 1.25, 0.9] }); for (const s of [-1, 1]) { part(o, G.cap(0.08, 0.34), c, { p: [s * 0.15, 0.24, 0.2] }); part(o, G.sphere(0.1), c, { p: [s * 0.15, 0.06, 0.26], s: [1, 0.7, 1.3] }); part(o, G.sphere(0.12), c, { p: [s * 0.25, 0.08, 0.02], s: [0.9, 0.7, 1.4] }); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; part(o, G.sphere(0.115, 10), d, { p: [Math.cos(a) * 0.27, 0.9 + Math.sin(a) * 0.27, 0.0] }); } part(o, G.sphere(0.29), c, { p: [0, 0.9, 0.09], s: [1, 0.95, 0.95] }); part(o, G.sphere(0.15), c, { p: [0, 0.82, 0.32], s: [1.2, 0.8, 0.8] }); part(o, G.sphere(0.055, 10), 0x4c564f, { p: [0, 0.89, 0.44], s: [1.3, 0.8, 0.8] });
  for (const s of [-1, 1]) { part(o, G.sphere(0.07, 12), WHITE, { p: [s * 0.12, 0.99, 0.32] }); part(o, G.sphere(0.03, 8), 0x1a1410, { p: [s * 0.12, 0.99, 0.385], line: 0 }); part(o, G.cone(0.08, 0.16, 8), d, { p: [s * 0.2, 1.18, 0.05], r: [0, 0, s * -0.4] }); } part(o, G.box(0.2, 0.03, 0.03), 0x4c564f, { p: [0, 0.74, 0.42], line: 0.4 });
  part(o, G.sphere(0.2), d, { p: [0, 0.55, -0.42], s: [0.7, 1.35, 0.6] }); part(o, G.box(0.36, 0.26, 0.03), 0xe3122d, { p: [0, 0.56, 0.27], r: [-0.15, 0, 0] }); return o;
}

const TX = -6.2;
function buildTemizu(st, g) {
  const t = group(st, [TX, 0, -5]); part(t, G.box(3.8, 0.1, 3.0), STONE2, { p: [0, 0.05, 0] }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(t, G.cyl(0.09, 0.1, 2.7, 12), RED, { p: [x * 1.55, 1.35, z * 1.15] });
  for (const z of [-1, 1]) part(t, G.box(3.6, 0.16, 0.12), RED, { p: [0, 2.62, z * 1.15] }); gable(t, 4.3, 3.3, 0.9, 0x5f8f7a, 0x77a892, [0, 2.7, 0]);
  sign(H.root, 1.0, 0.34, '手水舎', { bg: '#5f3820', fg: '#fffdf5', p: [TX, 2.62, -3.77] });
  // 水盤（中は空）。水面は 0.78
  for (const s of [-1, 1]) { part(t, G.box(2.4, 0.86, 0.14), STONE, { p: [0, 0.48, s * 0.44] }); part(t, G.box(0.14, 0.86, 1.02), STONE, { p: [s * 1.2, 0.48, 0] }); } sign(H.root, 0.7, 0.34, '洗心', { bg: '#b9b4a6', fg: '#4a463c', p: [TX, 0.45, -4.485] });
  H.water = part(g, G.box(2.3, 0.02, 0.8), 0x8fdcee, { p: [TX, 0.78, -5], line: 0, flat: true }); H.temi = group(g); H.rip = [0, 1].map(i => { const r = part(H.temi, new THREE.RingGeometry(0.14, 0.17, 24), flat(0xffffff), { p: [TX + 0.35, 0.795 + i * 0.002, -5.05], r: [-PI / 2, 0, 0], line: 0 }); return r; });
  // 竹のくち
  part(t, G.cyl(0.06, 0.06, 0.9, 12), 0x8fb65a, { p: [0.62, 1.12, -0.42], r: [0.1, 0, 1.15] }); part(t, G.cyl(0.05, 0.05, 0.62, 12), 0x7fa44c, { p: [1.02, 1.1, -0.42] }); part(g, G.cyl(0.025, 0.03, 0.36, 8), flat(0xc9f0f8), { p: [TX + 0.24, 0.94, -5.42], line: 0.5 });
  for (const z of [-0.12, 0.2]) part(t, G.cyl(0.025, 0.025, 2.3, 8), 0x8fb65a, { p: [-0.05, 0.95, z + 0.1], r: [0, 0, PI / 2] });
  H.ladles = [-0.75, -0.42, 0.62].map((x, i) => { const l = ladle(); l.position.set(TX + x, 1.0, -4.98); l.rotation.set(PI / 2 + 0.05, 0, PI); H.temi.add(bake(l)); return l; });
  // 酒だる
  const lab = [['福', '#e3122d'], ['寿', '#1457d6'], ['笑', '#0c9a43'], ['鶴', '#1a1410'], ['亀', '#8a4a1e'], ['大漁', '#1457d6']]; let n = 0;
  for (const [x, y] of [[-3.75, 0], [-2.95, 0], [-3.75, 0.8], [-2.95, 0.8], [-3.35, 1.6]]) { const b = group(st, [x, y, -7.0]); part(b, G.cyl(0.38, 0.35, 0.78, 18), 0xf7f1df, { p: [0, 0.39, 0] }); for (const q of [0.12, 0.66]) part(b, G.torus(0.37, 0.03), 0xd9b45a, { p: [0, q, 0], r: [PI / 2, 0, 0], line: 0.6 }); const [s, c] = lab[n++]; sign(H.root, 0.42, 0.42, s, { fg: c, p: [x, y + 0.39, -6.61] }); }
  const k = group(st, [-4.35, 0, -5.55]); part(k, G.cyl(0.62, 0.55, 1.1, 20), WOOD, { p: [0, 0.55, 0] }); for (const q of [0.2, 0.85]) part(k, G.torus(0.6 - (q < 0.5 ? 0.03 : 0), 0.035), 0x8fb65a, { p: [0, q, 0], r: [PI / 2, 0, 0] }); part(g, G.cyl(0.55, 0.55, 0.012, 20), flat(0x2a1a14), { p: [-4.35, 1.105, -5.55], line: 0 }); sign(H.root, 0.6, 0.5, '祝', { bg: '#b87845', fg: '#c1121f', p: [-4.35, 0.54, -4.96] });
  H.lid = [-1, 1].map(s => { const p = group(g, [-4.35, 1.13, -5.55]), m = part(p, new THREE.CylinderGeometry(0.58, 0.58, 0.05, 14, 1, false, s < 0 ? PI : 0, PI), 0xe0b27a, {}); return p; });
}
export function ladle() { const l = group(null); part(l, G.cyl(0.075, 0.068, 0.1, 14), 0xd9b074, { p: [0, 0.4, 0.0], r: [PI / 2, 0, 0] }); part(l, G.cyl(0.062, 0.062, 0.004, 14), 0x8fdcee, { p: [0, 0.4, 0.052], r: [PI / 2, 0, 0], line: 0, flat: true }); part(l, G.cyl(0.013, 0.013, 0.62, 8), 0xc79a5c, { p: [0, 0.03, 0.02], line: 0.7 }); return l; }

function buildHaiden(st, g) {
  const Z = -13;
  part(st, G.box(9.4, 0.62, 6.6), STONE, { p: [0, 0.31, Z - 3.0] }); part(st, G.box(9.6, 0.12, 6.8), DARK, { p: [0, 0.66, Z - 3.0] }); for (let i = 0; i < 3; i++) part(st, G.box(3.4, 0.2 + i * 0.2, 0.32), STONE2, { p: [0, 0.1 + i * 0.1, Z + 1.15 - i * 0.3] });
  for (const x of [-4.2, -1.75, 1.75, 4.2]) { part(st, G.cyl(0.15, 0.15, 3.3, 14), RED, { p: [x, 2.35, Z] }); part(st, G.box(0.42, 0.18, 0.42), GOLD, { p: [x, 0.8, Z] }); part(st, G.box(0.5, 0.2, 0.5), RED, { p: [x, 3.95, Z] }); }
  part(st, G.box(9.2, 0.26, 0.24), RED, { p: [0, 3.72, Z] }); part(st, G.box(9.2, 0.18, 0.2), RED, { p: [0, 3.3, Z - 0.05] });
  // まわりの壁と、奥
  for (const s of [-1, 1]) { part(st, G.box(2.3, 2.4, 0.08), WHITE, { p: [s * 2.98, 1.95, Z - 0.1] }); part(st, G.box(1.5, 1.1, 0.1), GREEN, { p: [s * 2.98, 2.2, Z - 0.06] }); for (let i = -3; i <= 3; i++) part(st, G.box(0.06, 1.1, 0.12), 0x2c5c38, { p: [s * 2.98 + i * 0.2, 2.2, Z - 0.05], line: 0.4 }); part(st, G.box(0.1, 3.0, 5.8), WHITE, { p: [s * 4.3, 2.2, Z - 3] }); }
  part(st, G.box(8.6, 3.2, 0.1), 0x7a2a22, { p: [0, 2.2, Z - 2.6] }); part(st, G.box(3.6, 0.02, 2.6), 0xb9c27a, { p: [0, 0.73, Z - 1.3], line: 0 });
  // 奥のかがみ、もち
  part(st, G.box(1.5, 0.5, 0.6), WOOD, { p: [0, 0.98, Z - 2.0] }); part(st, G.cyl(0.36, 0.36, 0.06, 28), GOLD, { p: [0, 1.78, Z - 2.1], r: [PI / 2, 0, 0] }); part(st, G.cyl(0.29, 0.29, 0.07, 28), 0xdff4f8, { p: [0, 1.78, Z - 2.08], r: [PI / 2, 0, 0], line: 0.5 }); part(st, G.box(0.5, 0.2, 0.12), DARK, { p: [0, 1.36, Z - 2.1] });
  for (const s of [-1, 1]) { part(st, G.cyl(0.02, 0.02, 0.9, 8), WOOD, { p: [s * 0.55, 1.68, Z - 2.0] }); shide(st, [s * 0.55 - 0.05, 2.1, Z - 1.96], 1.1); part(st, G.box(0.3, 0.08, 0.3), WHITE, { p: [s * 0.98, 1.27, Z - 1.9] }); part(st, G.sphere(0.15), WHITE, { p: [s * 0.98, 1.38, Z - 1.9], s: [1, 0.55, 1] }); part(st, G.sphere(0.1), WHITE, { p: [s * 0.98, 1.49, Z - 1.9], s: [1, 0.55, 1] }); part(st, G.sphere(0.055), 0xff9a1f, { p: [s * 0.98, 1.58, Z - 1.9] }); }
  part(st, G.box(3.3, 0.46, 0.04), 0x6a3f9a, { p: [0, 3.02, Z - 0.02] }); for (const x of [-1.1, 0, 1.1]) { part(st, G.cyl(0.15, 0.15, 0.02, 20), WHITE, { p: [x, 3.02, Z + 0.01], r: [PI / 2, 0, 0], line: 0.4 }); part(st, G.cyl(0.06, 0.06, 0.024, 14), 0x6a3f9a, { p: [x, 3.02, Z + 0.012], r: [PI / 2, 0, 0], line: 0 }); }
  // 大きなしめ縄
  rope(st, 3.4, 0.21, [0, 2.72, Z + 0.24]); for (const x of [-0.95, 0, 0.95]) part(st, G.cone(0.15, 0.42, 10), 0xe2c77e, { p: [x, 2.36, Z + 0.26] }); for (const x of [-0.5, 0.45]) shide(st, [x, 2.55, Z + 0.4], 1.1);
  // 屋根
  gable(st, 11, 9.0, 2.9, 0x5f8f7a, 0x77a892, [0, 3.95, Z - 2.2]); for (let i = -2; i <= 2; i++) part(st, G.cyl(0.17, 0.17, 1.3, 12), WOOD, { p: [i * 1.7, 7.15, Z - 2.2], r: [PI / 2, 0, 0] }); for (const s of [-1, 1]) for (const a of [-1, 1]) part(st, G.box(0.16, 2.4, 0.2), WOOD, { p: [s * 5.1, 7.5, Z - 2.2], r: [a * 0.6, 0, 0] });
  for (const s of [-1, 1]) part(st, G.cone(3.1, 2.6, 3), WHITE, { p: [s * 4.35, 5.0, Z - 2.2], r: [0, s * PI / 2, 0], s: [1.1, 0.9, 0.1] });
  // さい銭箱（z=-11.2）
  const b = group(st, [0, 0, -11.2]), w = 1.8; for (const s of [-1, 1]) { part(b, G.box(w, 0.56, 0.07), 0x8a4a26, { p: [0, 0.4, s * 0.38] }); part(b, G.box(0.07, 0.56, 0.8), 0x8a4a26, { p: [s * (w / 2 - 0.03), 0.4, 0] }); part(b, G.box(0.14, 0.24, 0.9), DARK, { p: [s * 0.72, 0.1, 0] }); } part(g, G.box(w - 0.1, 0.02, 0.74), flat(0x1f120c), { p: [0, 0.6, -11.2], line: 0 }); sign(H.root, 0.9, 0.36, '奉納', { bg: '#8a4a26', fg: '#f7e6c4', p: [0, 0.4, -10.78] });
  H.box = group(g, [0, 0.7, -11.6]); for (const s of [-1, 1]) { part(H.box, G.box(w + 0.1, 0.08, 0.1), DARK, { p: [0, 0.01, 0.4 + s * 0.4] }); part(H.box, G.box(0.1, 0.08, 0.86), DARK, { p: [s * w / 2, 0.01, 0.4] }); } for (let i = -4; i <= 4; i++) part(H.box, G.box(0.075, 0.07, 0.8), WOOD, { p: [i * 0.19, 0, 0.4], line: 0.7 }); bake(H.box);
  // 鈴とひも
  H.suzu = group(g, [0, 3.3, -11.75]); part(H.suzu, G.sphere(0.3), GOLD, {}); part(H.suzu, G.torus(0.3, 0.035), 0xd19a1a, { r: [PI / 2, 0, 0] }); part(H.suzu, G.box(0.36, 0.05, 0.3), 0x3a2418, { p: [0, -0.2, 0.12], line: 0.4 }); part(H.suzu, G.cyl(0.03, 0.03, 0.6, 8), DARK, { p: [0, 0.5, 0] }); bake(H.suzu);
  H.rope = group(g, [0, 3.0, -11.72]); for (let i = 0; i < 13; i++) part(H.rope, G.cyl(0.055, 0.055, 0.143, 10), [0xe3122d, WHITE, 0xe3122d, GOLD][i % 4], { p: [0, -0.1 - i * 0.145, 0], line: 0.8 }); part(H.rope, G.cone(0.12, 0.3, 10), 0xe3122d, { p: [0, -2.05, 0] }); bake(H.rope);
  // おみこし（右前）
  const m = group(st, [2.75, 0, -10.7]); for (const s of [-1, 1]) part(m, G.box(1.2, 0.5, 0.12), WOOD, { p: [0, 0.25, s * 0.42] }); for (const s of [-1, 1]) part(m, G.cyl(0.055, 0.055, 3.4, 10), 0x2a2422, { p: [s * 0.42, 0.56, 0], r: [PI / 2, 0, 0] }); part(m, G.box(1.15, 0.16, 1.15), 0x2a2422, { p: [0, 0.68, 0] }); part(m, G.box(1.18, 0.05, 1.18), GOLD, { p: [0, 0.76, 0] });
  for (const s of [-1, 1]) { part(m, G.box(0.86, 0.72, 0.06), RED, { p: [0, 1.14, s * 0.4] }); part(m, G.box(0.06, 0.72, 0.86), RED, { p: [s * 0.4, 1.14, 0] }); part(m, G.box(0.3, 0.44, 0.02), GOLD, { p: [0, 1.12, s * 0.44], line: 0.6 }); for (const q of [-1, 1]) part(m, G.cyl(0.05, 0.05, 0.76, 10), GOLD, { p: [s * 0.45, 1.14, q * 0.45] }); } part(g, G.box(0.8, 0.02, 0.8), flat(0x2a1a14), { p: [2.75, 1.45, -10.7], line: 0 });
  H.miko2 = group(g, [2.75, 1.52, -10.7]); const mr = H.miko2; part(mr, G.box(1.3, 0.1, 1.3), GOLD, { p: [0, 0.03, 0] }); part(mr, G.cone(1.0, 0.55, 4), 0x2a2422, { p: [0, 0.36, 0], r: [0, PI / 4, 0] }); part(mr, G.sphere(0.12), GOLD, { p: [0, 0.68, 0] }); part(mr, G.cone(0.1, 0.26, 8), GOLD, { p: [0, 0.86, 0.05], r: [0.4, 0, 0] }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { part(mr, G.sphere(0.075, 10), GOLD, { p: [x * 0.68, 0.12, z * 0.68] }); part(mr, G.cap(0.03, 0.3, 6), RED, { p: [x * 0.66, -0.16, z * 0.66] }); } bake(mr);
}

const JX = 6.9;
function buildJuyo(st, g) {
  const t = group(st, [JX, 0, -8]); part(t, G.box(3.3, 0.16, 2.6), STONE2, { p: [0, 0.08, 0] }); part(t, G.box(3.2, 2.7, 0.08), 0xf2e6c8, { p: [0, 1.4, -1.2] }); for (const s of [-1, 1]) { part(t, G.box(0.08, 2.7, 2.3), 0xf2e6c8, { p: [s * 1.6, 1.4, -0.1] }); part(t, G.box(0.14, 2.8, 0.14), RED, { p: [s * 1.6, 1.4, 1.0] }); } gable(t, 3.9, 3.4, 0.9, 0x5f8f7a, 0x77a892, [0, 2.8, 0]);
  part(t, G.box(3.1, 0.86, 0.1), WOOD, { p: [0, 0.45, 0.86] }); part(t, G.box(3.24, 0.08, 0.66), 0xe0b27a, { p: [0, 0.92, 0.66] }); part(t, G.box(3.2, 0.42, 0.06), DARK, { p: [0, 2.56, 1.06] }); sign(H.root, 2.7, 0.34, 'おみくじ・お守り', { bg: '#5f3820', fg: '#fffdf5', p: [JX, 2.56, -6.9] });
  // お守り
  const C2 = [0xe3122d, 0x1457d6, 0xf2c230, 0x0c9a43, 0xf27fa6, 0x6a3f9a, WHITE]; for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) { const x = 0.12 + i * 0.2, z = 0.5 + j * 0.24; part(t, G.box(0.12, 0.03, 0.17), C2[(i + j * 3) % 7], { p: [x, 0.98, z], line: 0.7 }); part(t, G.box(0.05, 0.034, 0.1), WHITE, { p: [x, 0.982, z], line: 0.3 }); }
  for (let i = 0; i < 12; i++) part(t, G.box(0.17, 0.3, 0.03), [WHITE, 0xf7e6c4][i % 2], { p: [-1.3 + (i % 6) * 0.52, 1.6 + (i > 5 ? 0.42 : 0), -1.14], line: 0.6 }), part(t, G.box(0.05, 0.22, 0.034), [0xe3122d, 0x1a1410][i % 2], { p: [-1.3 + (i % 6) * 0.52, 1.6 + (i > 5 ? 0.42 : 0), -1.14], line: 0 });
  part(t, G.cyl(0.12, 0.12, 0.36, 6), RED, { p: [-0.95, 1.14, 0.62] }); part(t, G.cyl(0.02, 0.02, 0.01, 8), 0x1a1410, { p: [-0.95, 1.325, 0.62], line: 0 });
  // 古いお守りを納める箱
  const o = group(st, [JX + 1.15, 0, -6.35]); for (const s of [-1, 1]) { part(o, G.box(0.86, 0.9, 0.06), 0xc98a52, { p: [0, 0.45, s * 0.3] }); part(o, G.box(0.06, 0.9, 0.62), 0xc98a52, { p: [s * 0.4, 0.45, 0] }); } part(g, G.box(0.78, 0.02, 0.56), flat(0x2a1a14), { p: [JX + 1.15, 0.8, -6.35], line: 0 }); sign(H.root, 0.76, 0.26, '古いお守り', { p: [JX + 1.15, 0.55, -6.015] }); part(o, G.cyl(0.02, 0.02, 1.5, 8), DARK, { p: [0, 0.75, -0.3] }); for (const [x, c, r] of [[-0.18, 0xe3122d, 0.3], [0.12, 0x1457d6, -0.4], [0.0, 0xf2c230, 0.9]]) part(o, G.box(0.12, 0.17, 0.03), c, { p: [x, 0.83, 0.04], r: [0.9, 0, r], line: 0.7 });
  // 巨大なおみくじの筒（たおれる）
  H.tube = group(g, [4.45, 0, -6.4]); const u = group(H.tube, [0, 0, -0.62]); part(u, G.cyl(0.62, 0.62, 2.5, 6), RED, { p: [0, 1.25, 0], r: [0, PI / 6, 0] }); for (const y of [0.1, 2.4]) part(u, G.cyl(0.66, 0.66, 0.16, 6), GOLD, { p: [0, y, 0], r: [0, PI / 6, 0] }); bake(u); part(u, G.cyl(0.46, 0.46, 0.02, 20), flat(0x2a1a14), { p: [0, 2.5, 0], line: 0.6 }); sign(u, 0.46, 1.6, 'おみくじ', { v: 1, p: [0, 1.28, 0.57] });
  // 結び所
  const k = group(st, [9.35, 0, -6.9]); for (const s of [-1, 1]) part(k, G.cyl(0.05, 0.05, 1.7, 8), WOOD, { p: [s * 0.8, 0.85, 0] }); for (let j = 0; j < 4; j++) { const y = 0.55 + j * 0.34; part(k, G.cyl(0.012, 0.012, 1.6, 6), DARK, { p: [0, y, 0], r: [0, 0, PI / 2], line: 0.4 }); for (let i = 0; i < 9; i++) if ((i * 7 + j * 3) % 8 !== 4) part(k, G.box(0.055, 0.2, 0.03), WHITE, { p: [-0.68 + i * 0.17, y - 0.05, 0.02], r: [0, 0, ((i * 5 + j) % 5 - 2) * 0.12], line: 0.6 }); }
  // 絵馬掛け（左右に分かれる）
  const e = group(st, [11.6, 0, -7.3]); for (const s of [-1, 1]) part(e, G.box(0.12, 2.3, 0.12), RED, { p: [s * 1.25, 1.15, 0] }); gable(e, 3.0, 1.0, 0.35, 0x5f8f7a, 0x77a892, [0, 2.3, 0]);
  H.ema = [-1, 1].map(s => { const m = group(g, [11.6 + s * 0.6, 2.05, -7.22]); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const q = group(m, [(i - 1.5) * 0.3, -0.16 - j * 0.32, (i + j) % 2 * 0.03], [0, 0, ((i * 3 + j * 5) % 5 - 2) * 0.05]); part(q, G.box(0.29, 0.2, 0.025), 0xe8c48e); part(q, G.cone(0.2, 0.1, 4), 0xe8c48e, { p: [0, 0.14, 0], r: [0, PI / 4, 0], s: [1, 1, 0.1] }); part(q, G.sphere(0.055, 8), [0xe3122d, 0x1457d6, 0x0c9a43, 0xf27fa6][(i + j * 3) % 4], { p: [-0.06, 0.0, 0.014], s: [1, 1, 0.2], line: 0.4 }); for (let l = 0; l < 2; l++) part(q, G.box(0.1, 0.014, 0.004), 0x4a3a2e, { p: [0.07, 0.03 - l * 0.05, 0.014], line: 0 }); } return bake(m); });
}
function buildStall(st, g) {
  // 焼きそばの屋台（右）と、たき火（左）
  const t = group(st, [3.0, 0, 4.4]); part(t, G.box(2.0, 0.86, 0.1), 0xe3122d, { p: [0, 0.43, 0.42] }); for (const s of [-1, 1]) { part(t, G.box(0.1, 0.86, 0.9), 0xe3122d, { p: [s * 0.95, 0.43, 0] }); for (const z of [-1, 1]) part(t, G.cyl(0.035, 0.035, 2.4, 8), 0xd9dbe2, { p: [s * 0.95, 1.2, z * 0.42] }); } part(t, G.box(2.1, 0.07, 0.34), 0xd9dbe2, { p: [0, 0.89, 0.34] });
  part(t, G.box(1.2, 0.06, 0.32), 0x3a3a40, { p: [0.1, 0.95, 0.34] }); for (let i = 0; i < 16; i++) part(t, G.torus(0.07, 0.014, 5, 10), [0xb5702a, 0xc98a3a][i % 2], { p: [-0.25 + (i % 6) * 0.12, 1.0 + (i % 3) * 0.02, 0.3 + (i % 4) * 0.03], r: [PI / 2 + (i % 3) * 0.3, i, 0], line: 0.5 }); for (let i = 0; i < 5; i++) part(t, G.sphere(0.03, 8), [0x6fae4a, 0xe3122d][i % 2], { p: [-0.2 + i * 0.13, 1.05, 0.36], line: 0.4 });
  const aw = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fffdf5' : '#e3122d'; c.fillRect(i * w / 8, 0, w / 8, h); } }); part(g, G.box(2.3, 0.05, 1.3), toon(0xffffff, { map: aw }), { p: [3.0, 2.42, 4.4], r: [0.16, 0, 0] }); sign(g, 1.9, 0.42, '焼きそば', { bg: '#ffd800', fg: '#e3122d', p: [3.0, 2.06, 4.96] });
  const f = group(st, [-3.0, 0, 4.6]); part(f, G.cyl(0.36, 0.33, 0.8, 16), 0x7a6f66, { p: [0, 0.4, 0] }); for (const y of [0.2, 0.55]) part(f, G.torus(0.355, 0.025), 0x5a504a, { p: [0, y, 0], r: [PI / 2, 0, 0], line: 0.5 }); for (let i = 0; i < 4; i++) part(f, G.cyl(0.05, 0.05, 0.6, 8), DARK, { p: [Math.cos(i * 1.6) * 0.12, 0.82, Math.sin(i * 1.6) * 0.12], r: [0.5 * Math.sin(i * 1.6), 0, -0.5 * Math.cos(i * 1.6)] });
  H.fire = group(g, [-3.0, 0.82, 4.6]); for (const [x, z, r, h, c] of [[0, 0, 0.24, 0.8, 0xff7a1f], [-0.13, 0.1, 0.16, 0.55, 0xff9a2a], [0.14, 0.08, 0.15, 0.5, 0xff9a2a], [0, 0.14, 0.12, 0.42, 0xffe04a]]) { const q = group(H.fire, [x, 0, z]); part(q, G.cone(r, h, 9), c, { p: [0, h / 2 - 0.05, 0], flat: true, line: c === 0xffe04a ? 0 : 0.8 }); }
}

// ================================================================ 講師の衣装
function costumes() {
  const s = C.sen, K = H.wear = {};
  // こま犬の着ぐるみ
  K.koma = [group(s.body), group(s.head)]; part(K.koma[0], G.sphere(0.4, 20), 0x9aa79c, { p: [0, 0.2, 0], s: [1.05, 1.15, 0.95] }); part(K.koma[0], G.box(0.42, 0.26, 0.03), 0xe3122d, { p: [0, 0.38, 0.38], r: [-0.3, 0, 0] }); part(K.koma[0], G.sphere(0.2), 0x7f8d83, { p: [0, 0.2, -0.46], s: [0.7, 1.35, 0.6] }); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; part(K.koma[1], G.sphere(0.12, 10), 0x7f8d83, { p: [Math.cos(a) * 0.31, Math.sin(a) * 0.31, -0.06] }); } for (const q of [-1, 1]) part(K.koma[1], G.cone(0.1, 0.2, 8), 0x7f8d83, { p: [q * 0.24, 0.33, 0.06], r: [0, 0, q * -0.4] });
  // はちまきと、コテ
  K.stall = [group(s.head, [0, 0.13, 0]), group(s.arms[1].hand)]; part(K.stall[0], G.torus(0.285, 0.035), WHITE, { r: [PI / 2 - 0.15, 0, 0] }); for (const q of [-1, 1]) part(K.stall[0], G.sphere(0.06, 8), 0x1457d6, { p: [0.05 * q, 0.02, 0.29], s: [1.1, 0.7, 0.5] }); part(K.stall[1], G.box(0.15, 0.16, 0.015), 0xd9dbe2, { p: [0, -0.32, 0] }); part(K.stall[1], G.cyl(0.018, 0.018, 0.26, 8), DARK, { p: [0, -0.13, 0] });
  // 水の中で息をする竹（忍者の水遁）
  K.pipe = [group(s.head, [0.02, -0.12, 0.3])]; part(K.pipe[0], G.cyl(0.03, 0.03, 0.75, 10), 0x8fb65a, { p: [0.12, 0.3, 0.03], r: [0, 0, -0.35] }); for (const y of [0.1, 0.36]) part(K.pipe[0], G.torus(0.032, 0.01), 0x6d8f42, { p: [0.12 + (y - 0.3) * 0.35, y, 0.03], r: [PI / 2, 0, 0], line: 0.4 });
  // 大きな破魔矢
  K.arrow = [group(s.body, [0, 0.5, -0.32], [0, 0, 0.32])]; part(K.arrow[0], G.cyl(0.05, 0.05, 2.7, 10), WHITE); for (const q of [-1, 1]) part(K.arrow[0], G.box(0.2, 0.62, 0.04), 0xe3122d, { p: [q * 0.13, 0.95, 0], r: [0, 0, q * -0.12] }); part(K.arrow[0], G.cone(0.11, 0.28, 10), GOLD, { p: [0, -1.45, 0], r: [PI, 0, 0] }); part(K.arrow[0], G.sphere(0.09), GOLD, { p: [0.08, 0.5, 0.06] }); part(K.arrow[0], G.box(0.16, 0.44, 0.03), 0xe8c48e, { p: [-0.12, 0.3, 0.08], r: [0, 0, 0.15] });
  // 絵馬が1枚、頭にのっている
  K.ema = [group(s.head, [0.04, 0.3, 0.12], [-0.5, 0, 0.3])]; part(K.ema[0], G.box(0.3, 0.2, 0.025), 0xe8c48e); part(K.ema[0], G.sphere(0.055, 8), 0xe3122d, { p: [-0.06, 0, 0.014], s: [1, 1, 0.2], line: 0.4 });
  // 酒だるのふたの、かけら（頭の上）
  K.none = []; wear(); H.halo = part(C.self.head, G.torus(0.42, 0.03), 0xffd21f, { p: [0, 0.05, -0.12], flat: true }); H.halo.visible = false;
  H.crown = group(C.self.head, [0, 0.27, 0]); part(H.crown, G.cyl(0.2, 0.18, 0.12, 16), GOLD); for (let i = 0; i < 6; i++) { part(H.crown, G.cone(0.06, 0.16, 6), GOLD, { p: [Math.cos(i * 1.047) * 0.17, 0.12, Math.sin(i * 1.047) * 0.17] }); part(H.crown, G.sphere(0.03, 8), 0xe3122d, { p: [Math.cos(i * 1.047) * 0.17, 0.22, Math.sin(i * 1.047) * 0.17], line: 0.5 }); } H.crown.visible = false;
  H.butt = group(C.self.body, [0, 0.02, -0.12]); for (const q of [-1, 1]) part(H.butt, G.sphere(0.19), 0x35507a, { p: [q * 0.115, -0.02, -0.03] }); H.butt.visible = false;
}
export const wear = k => { for (const n in H.wear) H.wear[n].forEach(g => { g.visible = n === k; }); };

// ================================================================ もとにもどす・人をならべる
export const LINE = i => [(i % 2 ? 0.42 : -0.42) + (i % 3 - 1) * 0.05, 0, -4.9 - (i >> 1) * 0.72];
const put = (d, x, y, z, ry = 0, m = 'calm') => { d.root.visible = true; d.root.position.set(x, y, z); d.root.rotation.set(0, ry, 0); d.root.scale.setScalar(d.base); d.rest(); d.set({ bow: 0, lk: 0, rk: 0, tilt: 0, nod: 0, turn: 0 }, true); d.mood = m; d.look = null; d.squint = false; };
export { put };
/** 列の人をならべ直す */
export function lineUp(z = 0) { H.lively = 0; H.mobs.forEach((m, i) => { const [a, b, c] = LINE(i); m.visible = true; m.position.set(a, b, c + z); m.rotation.set(0, PI, 0); m.scale.setScalar(m.k); }); }
export function cast(place) {
  const { tomo, know, kan, miko } = H; H.cast.forEach(d => { d.root.visible = false; }); lineUp(); H.temi.visible = place === 'temizu'; H.birds.forEach((b, i) => { b.visible = i < 2 || place !== 'torii'; });
  if (place === 'torii') { for (const i of [6, 7, 9]) H.mobs[i].visible = false; put(tomo, 1.3, 0, 5.0, -0.1, 'happy'); put(know, -1.3, 0, 4.9, 0.2); H.mobs[8].position.set(-2.3, 0, 5.0); H.mobs[8].rotation.y = -1.4; H.mobs[2].position.set(-3.6, 0, 5.3); H.mobs[2].rotation.y = 2.4; }
  if (place === 'sando') { put(tomo, -0.95, 0, -1.5, 0.3, 'happy'); put(know, 0.42, 0, -4.9, PI); H.mobs[1].position.set(0.95, 0, -8.2); }
  if (place === 'temizu') { put(know, TX - 0.9, 0, -6.05, 0.15); put(tomo, TX + 0.85, 0, -5.95, -0.2, 'happy'); }
  if (place === 'haiden') { lineUp(1.9); put(kan, 1.0, 0.72, -12.75, -0.15); put(tomo, -1.4, 0, -11.0, 2.75); put(know, 1.5, 0, -10.7, -2.6); }
  if (place === 'juyo') { put(miko, JX + 0.2, 0.2, -7.95, 0, 'sleepy'); miko.squint = true; miko.set({ nod: 0.5, tilt: 0.25 }); put(know, JX - 0.95, 0, -6.3, 0.35); put(tomo, JX - 2.0, 0, -5.4, 0.8, 'happy'); }
}
export function reset() {
  cast('torii'); H.cast.forEach(d => { d.root.visible = false; }); wear(); H.halo.visible = H.crown.visible = H.butt.visible = false; stone(false); H.koma.visible = true; H.box.rotation.set(0, 0, 0); H.box.position.set(0, 0.7, -11.6); H.box.visible = true; H.miko2.position.set(2.75, 1.52, -10.7); H.miko2.rotation.set(0, 0, 0); H.miko2.visible = true; H.rope.rotation.set(0, 0, 0); H.rope.visible = true; H.suzu.rotation.set(0, 0, 0); H.tube.rotation.set(0, 0, 0); H.tube.scale.setScalar(1); H.ema.forEach((m, i) => { m.position.set(11.6 + (i ? 0.6 : -0.6), 2.05, -7.22); m.rotation.set(0, 0, 0); }); H.lid.forEach(l => { l.position.set(-4.35, 1.13, -5.55); l.rotation.set(0, 0, 0); });
  H.eboshi.position.set(0, 0.2, -0.05); H.eboshi.rotation.set(0, 0, 0); H.ladles.forEach(l => { l.visible = true; }); H.birds.forEach((b, i) => { b.visible = true; b.position.set([-0.75, 0.55, -1.45, 1.6][i], 0, [1.6, 0.6, -0.4, -1.2][i]); b.rotation.set(0, i * 1.7, 0); b.scale.setScalar(1.15); }); H.hero.visible = false; H.hero.scale.setScalar(1.2); H.hero.rotation.set(0, 0, 0); H.fire.scale.setScalar(1); H.water.position.y = 0.78; H.rip.forEach(r => r.scale.setScalar(1)); H.lively = 0; C.self.root.visible = false;
  H.junk?.forEach(o => o.removeFromParent()); H.junk = [];
}
/** 使い終わったら消える物を足す */
export const junk = o => { H.root.add(o); (H.junk ??= []).push(o); return o; };
/** 自分が石になる（こま犬の二代目） */
let saved = null;
export function stone(on) {
  if (on && !saved) { saved = []; C.self.root.traverse(o => { if (o.isMesh && o.material.isMeshToonMaterial) { saved.push([o, o.material]); o.material = toon(0x9aa79c); } }); }
  else if (!on && saved) { saved.forEach(([o, m]) => { o.material = m; }); saved = null; }
}
// 朝やけの空
let sky; export function onLight(k) {
  H.sun.visible = k !== 'night'; if (k !== 'day') return; sky ??= canvasTex(8, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); [[0, '#6fb4e6'], [0.24, '#a9d3ea'], [0.42, '#ffe3b0'], [0.56, '#ffb877'], [0.7, '#ff9c6a'], [1, '#ff9c6a']].forEach(a => g.addColorStop(...a)); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  S.background = sky; hemi.color.set(0xfff4e4); hemi.groundColor.set(0xd9b294); hemi.intensity = 1.6; sun.color.set(0xffe6bd); sun.intensity = 2.1;
}

export const HOME = { torii: [[0, 1.5, 9.6], [0, 2.05, 3]], sando: [[0, 1.6, 1.6], [0, 1.15, -5]], temizu: [[TX, 2.1, -2.5], [TX, 0.86, -5.1]], haiden: [[0, 1.6, -8.3], [0, 1.42, -12]], juyo: [[JX, 1.5, -4.3], [JX, 1.2, -7.8]] };
/** 遠ければ画面を切りかえて、近ければすべって行く */
const to = (p, l, d = 0.35) => view.pos.distanceTo(new THREE.Vector3(...p)) > 4 ? hop(p, l, d) : glide(p, l, d);

// ================================================================ 講師の出てくる所（体ごと。どこから来たかが見てわかること）
const sen = () => C.sen, POP = { lx: -2.6, rx: -2.6, le: -0.3, re: -0.3, hide: 1 };
export const SPOTS = {
  // 鳥居の上に立っていて、綱ですべりおりる
  鳥居の上: { place: 'torii', async in() {
    const d = full([0.75, 4.94, 3], 1.15, [0, 0, 0], { lx: -0.2, rx: -0.2, lz: -1.2, rz: 1.2 }), r = junk(group(null, [0.95, 4.9, 3.42])); part(r, G.cyl(0.035, 0.035, 4.9, 8), 0xe2c77e, { p: [0, -2.45, 0] }); H.line = r; r.visible = false;
    flash('#1a1410', 0.9); cut([0.2, 1.3, 9.2], [0.4, 3.9, 3]); await glide([0.2, 1.5, 9.0], [0.5, 4.9, 3], 0.35); await wait(0.15); r.visible = true; audio.play('whoosh'); d.set({ lx: -2.7, rx: -2.7, lz: 0.2, rz: -0.2, le: -0.2, re: -0.2, lk: -0.9, rk: -0.5 }); await jump(d.root, [0.95, 4.1, 3.55], 0.16, 0.35);
    audio.play('slide'); glide([0.35, 1.5, 8.2], [0.6, 1.55, 3.4], 0.42); await move(d.root, { p: [0.95, 0.35, 3.6] }, 0.38, ease.in); await jump(d.root, [0.45, 0, 4.7], 0.16, 0.2); d.set(STAND); d.rest(); land(); puff([0.45, 0.2, 4.9], 6, 0.9); return d;
  }, async out() { const d = sen(); audio.play('whoosh'); d.set({ lx: -2.7, rx: -2.7 }); await jump(d.root, [0.95, 1.0, 3.6], 0.18, 0.3); await move(d.root, { p: [0.95, 6.6, 3.6] }, 0.3, ease.in); H.line?.removeFromParent(); } },
  // 焼きそばの屋台の下から、はちまきで
  焼きそば: { place: 'torii', async in() {
    const d = full([3.0, -1.35, 4.35], 1.1, [0, -0.1, 0], POP); wear('stall'); await to([2.55, 1.55, 7.9], [2.95, 1.35, 4.4], 0.35); audio.play('crunch'); await wait(0.25); for (let i = 0; i < 2; i++) { audio.play('chopsticks'); shake(0.3); await wait(0.12); }
    audio.play('boing'); pop(d); debris([3.0, 1.1, 4.8], 9, 3, [0xb5702a, 0xc98a3a, 0x6fae4a], 0.35); await move(d.root, { p: [3.0, 0, 4.35] }, 0.24, ease.back); d.rest(); land(); return d;
  }, async out() { audio.play('whoosh'); await move(sen().root, { p: [3.0, -1.35, 4.35] }, 0.2, ease.in); wear(); } },
  // 大きな破魔矢をせおって、走ってくる
  破魔矢: { place: 'sando', async in() {
    const d = full([4.6, 0, -2.4], 1.12, [0, -PI / 2, 0]); wear('arrow'); await to([0.2, 1.6, 2.4], [0.4, 1.35, -2.0], 0.3); const stop = run(d); try { await move(d.root, { p: [0.55, 0, -1.7] }, 0.6, ease.lin); } finally { stop(); } audio.play('slide', { volume: 0.7 }); puff([0.9, 0.2, -1.5], 6, 0.9); await move(d.root, { p: [0.15, 0, -1.6], r: [0, 0.05, 0] }, 0.16, ease.out); land(); return d;
  }, async out() { const d = sen(), stop = run(d); d.root.rotation.y = -PI / 2; try { await move(d.root, { p: [-5, 0, -2.4] }, 0.5, ease.in); } finally { stop(); } wear(); } },
  // こま犬の着ぐるみで、台の上にいた
  こま犬: { place: 'sando', async in() {
    H.koma.visible = false; wear('koma'); const d = full([1.75, 0.98, -3.6], 0.9, [0, PI, 0], { lx: -0.4, rx: -0.4, le: -0.9, re: -0.9, hide: 1 }); d.mood = 'calm'; flash('#1a1410', 0.9); cut([0.75, 1.65, -0.1], [1.6, 1.85, -3.6]); glide([0.85, 1.7, -0.7], [1.65, 1.95, -3.6], 0.6); await wait(0.6);
    audio.play('boing'); pop(d); await tween(0.26, k => { d.root.rotation.y = PI * (1 - k) - 0.25 * k; d.root.position.y = 0.98 + Math.sin(k * PI) * 0.3; }, ease.out); land(); return d;
  }, async out() { const d = sen(); audio.play('tatami'); await tween(0.35, k => { d.root.rotation.y = -0.25 + (PI + 0.25) * k; }); wear(); H.koma.visible = true; } },
  // 列の人がいっせいにしゃがむと、立っている
  人の列: { place: 'sando', async in() {
    H.know.root.visible = false; lineUp(); const d = full([0, -1.5, -5.6], 1.15, [0, 0, 0], HID); await to([0, 1.55, -1.9], [0, 1.35, -5.4], 0.3); await wait(0.15); audio.play('tatami'); H.mobs.forEach(m => { m.rotation.y = PI; }); H.know.root.visible = false; await Promise.all(H.mobs.map((m, i) => tween(0.22, k => { m.scale.y = m.k * (1 - 0.5 * k); m.position.y = 0; m.position.x = LINE(i)[0] * (1 + k * 0.5); d.root.position.y = -1.5 * (1 - k); }))); pop(d); audio.play('boing'); shake(0.4); return d;
  }, async out() { const d = sen(); audio.play('tatami'); move(d.root, { p: [0, -2.4, -5.6] }, 0.01).catch(() => {}); await Promise.all(H.mobs.map((m, i) => tween(0.2, k => { m.scale.y = m.k * (0.5 + 0.5 * k); m.position.x = LINE(i)[0] * (1.5 - k * 0.5); }))); } },
  // 手水舎の水の中に、もぐっていた（竹で息をしていた）
  水の中: { place: 'temizu', async in() {
    wear('pipe'); const d = full([TX - 0.1, -1.3, -5.0], 1.05, [0, 0, 0], POP); H.know.root.position.x = TX - 1.05; await to([TX, 2.0, -2.15], [TX - 0.05, 1.12, -5], 0.3); audio.play('gulp', { count: 2 }); await tween(0.4, k => { d.root.position.y = -1.3 + Math.sin(k * PI * 2) * 0.06; H.rip.forEach((r, i) => { r.position.x = TX - 0.1; r.scale.setScalar(1 + ((k * 2 + i * 0.5) % 1) * 3); }); });
    audio.play('crash', { volume: 0.5 }); audio.play('whoosh'); shake(1); pop(d); debris([TX - 0.1, 1.0, -4.7], 12, 6, [0x8fdcee, 0xc9f0f8, 0xffffff], 0.45); puff([TX - 0.1, 1.0, -4.6], 8, 1.1); await move(d.root, { p: [TX - 0.1, 0.12, -5.0] }, 0.26, ease.back); d.rest(); H.rip.forEach(r => r.scale.setScalar(1)); return d;
  }, async out() { audio.play('gulp'); await move(sen().root, { p: [TX - 0.1, -1.45, -5.0] }, 0.2, ease.in); puff([TX - 0.1, 0.9, -4.7], 5, 0.7); wear(); } },
  // 大きな酒だるの、ふたを割って
  酒だる: { place: 'temizu', async in() {
    const d = full([-4.35, -1.15, -5.55], 1.0, [0, -0.1, 0], POP); await to([-3.55, 1.65, -2.2], [-4.2, 1.35, -5.5], 0.35); await wait(0.12); for (let i = 0; i < 2; i++) { audio.play('step'); shake(0.4); await tween(0.12, k => { H.lid.forEach(l => { l.position.y = 1.13 + Math.sin(k * PI) * 0.06; }); }); }
    audio.play('fusumaBang'); shake(0.9); pop(d); debris([-4.35, 1.3, -5.3], 10, 5, [0x8fdcee, 0xe0b27a, 0xffffff], 0.4); H.lid.forEach((l, i) => jump(l, [-4.35 + (i ? 1.2 : -1.2), 0.05, -4.6], 0.5, 1.2, [3, 0, i ? -4 : 4]).catch(() => {})); await move(d.root, { p: [-4.35, 0.14, -5.55] }, 0.25, ease.back); d.rest(); return d;
  }, async out() { audio.play('whoosh'); await move(sen().root, { p: [-4.35, -1.3, -5.55] }, 0.2, ease.in); H.lid.forEach(l => { l.position.set(-4.35, 1.13, -5.55); l.rotation.set(0, 0, 0); }); audio.play('cup'); } },
  // さい銭箱のふたをあけて、立つ
  さい銭箱: { place: 'haiden', async in() {
    const d = full([0, -1.55, -11.2], 1.08, [0, 0, 0], POP); await to([0, 1.55, -8.1], [0, 1.3, -11.2], 0.3); H.rope.rotation.z = 0.5; for (let i = 0; i < 2; i++) { audio.play('glass', { volume: 0.6 }); audio.play('step'); shake(0.4); await tween(0.13, k => { H.box.rotation.x = -0.2 * Math.sin(k * PI); }); }
    audio.play('fusumaBang'); shake(0.9); pop(d); debris([0, 1.0, -10.9], 12, 5, [0xf2c230, 0xc9ccd2, 0xb5702a], 0.3); if (C.self.root.visible) { audio.play('launch', { volume: 0.6 }); jump(C.self.root, [-2.6, 5.5, -9.5], 0.5, 1.5, [-9, PI, 4]).then(() => { C.self.root.visible = false; }, () => {}); } move(H.box, { r: [-1.75, 0, 0] }, 0.18, ease.out).catch(() => {}); await move(d.root, { p: [0, 0.08, -11.2] }, 0.26, ease.back); d.rest(); return d;
  }, async out() { await move(sen().root, { p: [0, -1.55, -11.2] }, 0.2, ease.in); await move(H.box, { r: [0, 0, 0] }, 0.14, ease.in); H.rope.rotation.z = 0; audio.play('step'); audio.play('glass', { volume: 0.5 }); shake(0.4); } },
  // おみこしの屋根を、頭で持ち上げて
  おみこし: { place: 'haiden', async in() {
    const d = full([2.75, -0.95, -10.7], 0.95, [0, -0.35, 0], { lx: -2.9, rx: -2.9, le: -0.2, re: -0.2, lz: -0.25, rz: 0.25, hide: 1 }), r = H.miko2; await to([3.25, 1.7, -7.3], [2.75, 1.55, -10.7], 0.35); await wait(0.12); for (let i = 0; i < 2; i++) { audio.play('glass', { volume: 0.6 }); audio.play('step'); shake(0.35); await tween(0.13, k => { r.position.y = 1.52 + Math.sin(k * PI) * 0.1; r.rotation.z = Math.sin(k * 6) * 0.05; }); }
    audio.play('boing'); shake(0.7); pop(d); await tween(0.28, k => { d.root.position.y = -0.95 + 1.45 * k; r.position.y = Math.max(1.52, d.root.position.y + 1.86); }, ease.back); H.hold = onFrame(() => { r.position.y = d.root.position.y + 1.86; r.rotation.z = Math.sin(performance.now() / 45) * 0.04; }); this.stop = () => { H.hold?.(); H.hold = null; }; return d;
  }, async out() { audio.play('whoosh'); await move(sen().root, { p: [2.75, -0.95, -10.7] }, 0.2, ease.in); this.stop(); H.miko2.position.y = 1.52; H.miko2.rotation.set(0, 0, 0); audio.play('cup'); shake(0.4); }, stop() {} },
  // 巨大なおみくじの筒がたおれて、中からすべり出る
  おみくじの筒: { place: 'juyo', async in() {
    H.tomo.root.visible = false; await to([4.45, 1.6, -0.9], [4.45, 1.3, -5], 0.3); const d = full([4.45, 0.42, -5.2], 0.85, [PI / 2, 0, 0], { lx: -3.0, rx: -3.0, le: 0, re: 0, hide: 1 }); d.root.visible = false; for (let i = 0; i < 2; i++) { audio.play('chopsticks'); audio.play('step'); shake(0.35); await tween(0.13, k => { H.tube.rotation.z = Math.sin(k * 6.28) * 0.07; }); }
    audio.play('whoosh'); await move(H.tube, { r: [1.42, 0, 0] }, 0.3, ease.in); audio.play('crash', { volume: 0.7 }); shake(1); puff([4.45, 0.3, -4.2], 8, 1.1); d.root.visible = true; audio.play('slide'); await move(d.root, { p: [4.45, 0.36, -3.55] }, 0.24, ease.out); audio.play('boing'); pop(d); await tween(0.26, k => { d.root.rotation.x = PI / 2 * (1 - k); d.root.position.set(4.45, 0.36 * (1 - k), -3.55 + 0.15 * k); }, ease.back); d.rest(); land(); return d;
  }, async out() { const d = sen(); audio.play('slide'); await tween(0.2, k => { d.root.rotation.x = PI / 2 * k; d.root.position.y = 0.36 * k; }); await move(d.root, { p: [4.45, 0.4, -5.6] }, 0.2, ease.in); d.root.visible = false; await move(H.tube, { r: [0, 0, 0] }, 0.25, ease.back); audio.play('step'); } },
  // 絵馬の掛け所のうらから、絵馬をかき分けて
  絵馬: { place: 'juyo', async in() {
    wear('ema'); const d = full([11.6, -2.5, -7.75], 1.1, [0, 0, 0], { lx: -1.5, rx: -1.5, le: -0.2, re: -0.2, lz: 0.2, rz: -0.2, hide: 1 }); await to([11.3, 1.55, -4.2], [11.55, 1.4, -7.3], 0.3); await wait(0.1); audio.play('chopsticks'); audio.play('bag'); await tween(0.35, k => { H.ema.forEach((m, i) => { m.rotation.z = Math.sin(k * 26 + i) * 0.05; }); });
    d.root.position.y = 0; audio.play('fusumaBang'); pop(d); shake(0.7); debris([11.6, 1.4, -7], 10, 3, [0xe8c48e, 0xe3122d, 0xe8c48e], 0.45); H.ema.forEach((m, i) => move(m, { p: [11.6 + (i ? 1.12 : -1.12), 2.05, -7.1], r: [0, 0, i ? 0.42 : -0.42], s: 1 }, 0.16, ease.out).catch(() => {})); d.set({ lz: -1.2, rz: 1.2 }); await move(d.root, { p: [11.6, 0, -7.0] }, 0.24, ease.back); d.rest(); land(); return d;
  }, async out() { const d = sen(); await move(d.root, { p: [11.6, 0, -7.8] }, 0.15, ease.in); H.ema.forEach((m, i) => move(m, { p: [11.6 + (i ? 0.6 : -0.6), 2.05, -7.22], r: [0, 0, 0] }, 0.16).catch(() => {})); await wait(0.17); await move(d.root, { p: [11.6, -2.4, -7.8] }, 0.12); audio.play('chopsticks'); wear(); } },
};

// ================================================================ ぶっ飛ぶ
const SELF = (p, r = [0, 0, 0], m = 'shock') => { const d = C.self; d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(...r); d.root.scale.setScalar(1); d.mood = m; d.rest(); d.set({ bow: 0, lk: 0, rk: 0 }, true); d.look = null; return d; };
export const BLAST = {
  // 鈴のひもにからまって、ふり回され、初日の出へ
  async 鈴のひも() {
    only('haiden'); cast('haiden'); H.know.root.visible = H.tomo.root.visible = false; H.mobs.forEach(m => { m.visible = false; }); flash('#fff', 1); cut([0.9, 1.9, -6.6], [0, 2.3, -11.4]); H.kan.mood = 'shock'; H.kan.look = C.self.head; const d = SELF([0, 0, -11.0]); d.snappy = 30; H.rope.rotation.set(0, 0, 0); H.suzu.rotation.set(0, 0, 0);
    // ひもにぐるぐる巻き
    const coil = group(d.root); for (let i = 0; i < 4; i++) part(coil, G.torus(0.33, 0.05), [0xe3122d, WHITE][i % 2], { p: [0, 0.72 + i * 0.13, 0], r: [PI / 2 + 0.12, 0, 0] }); d.set({ lx: 0, rx: 0, lz: -0.05, rz: 0.05, le: 0, re: 0 }, true); audio.bgm('doom');
    try {
      for (let i = 0; i < 3; i++) { audio.play('bell', { volume: 0.6 }); audio.play('glass'); shake(0.4); await tween(0.2, k => { const a = Math.sin(k * PI) * (i % 2 ? -1 : 1) * 0.25; H.rope.rotation.z = a; H.suzu.rotation.z = a; d.root.position.set(a * 2.2, 0.1, -11.0); d.root.rotation.z = a; }); }
      audio.play('whoosh'); let n = 0; await tween(1.7, k => { const a = k * k * 30, r = 0.4 + k * 1.75, y = 0.3 + k * 1.15; d.root.position.set(Math.sin(a) * r, y, -10.7 + Math.cos(a) * r * 0.55); d.root.rotation.set(0, a, Math.min(1.2, k * 1.6)); H.rope.rotation.set(-Math.cos(a) * 0.5 * k, 0, Math.sin(a) * 0.9 * k); H.suzu.rotation.set(0, a, Math.sin(a) * 0.4); if (a > n * PI) { n++; audio.play('whoosh', { volume: 0.4 + k * 0.6 }); audio.play('glass', { volume: 0.7 }); shake(0.3 + k * 0.5); } }, ease.lin);
    } finally { coil.removeFromParent(); H.rope.rotation.set(0, 0, 0); H.suzu.rotation.set(0, 0, 0); }
    // 初日の出へ
    audio.play('launch'); flash('#fff', 0.9); shake(1.4); cut([1.5, 2.2, 1.5], [-3, 4.5, -14]); puff([0.4, 2.6, -5], 8, 1.6); H.kan.mood = 'happy'; await flyStar([0.6, 2.2, -4], [-16.6, 30.5, -76], { sec: 2.3, arc: 5, big: 2.2 });
  },
  // うすの中に落ちて、もちつきの、きねで打ち上げられる
  async もちつき() {
    only('torii'); cast('torii'); H.know.root.visible = H.tomo.root.visible = false; H.mobs.forEach((m, i) => { m.position.set([-2.1, -1.65, 1.75, 2.2, -2.5][i % 5], 0, i < 5 ? 3.1 : 2.2); m.rotation.y = i % 5 < 2 ? 0.5 : -0.5; }); H.lively = 1; flash('#fff', 1); cut([0.3, 1.8, 9.3], [0, 1.35, 5]);
    const u = junk(group(null, [0, 0, 5])); part(u, G.lathe([[0, 0], [0.42, 0], [0.36, 0.2], [0.4, 0.42], [0.56, 0.62], [0.56, 0.68], [0.46, 0.68], [0.36, 0.5], [0, 0.46]]), WOOD); const mo = part(u, G.sphere(0.42, 16), WHITE, { p: [0, 0.56, 0], s: [1, 0.42, 1] });
    const s = full([1.45, 0, 4.9], 1.12, [0, -1.05, 0], HID); s.mood = 'angry'; s.snappy = 30; const kine = junk(group(null)); part(kine, G.cyl(0.05, 0.05, 1.5, 10), 0xe0b27a, { p: [0, 0, 0], r: [0, 0, PI / 2] }); const head = part(kine, G.cyl(0.2, 0.2, 0.85, 16), WOOD, { p: [-0.75, 0, 0] });
    const swing = a => { kine.position.set(1.0, 1.35 + Math.sin(a) * 0.35, 5.15); kine.rotation.z = -a; s.set({ lx: -1.3 - a, rx: -1.3 - a, le: -0.2, re: -0.2, lz: 0.3, rz: -0.3, bow: 0.35 - a * 0.4 }, true); }; swing(1.1);
    const d = SELF([0, 3.2, 5], [0, 0, 0]); d.snappy = 30; d.look = view.pos; d.set({ lx: -2.8, rx: -2.8, lz: -0.5, rz: 0.5 }, true); audio.bgm('doom'); audio.play('whoosh'); await move(d.root, { p: [0, 0.42, 5] }, 0.35, ease.in); audio.play('boing'); shake(0.7); await wait(0.25); say(s, 'よいしょ！');
    for (let i = 0; i < 2; i++) { await tween(0.22, k => swing(1.1 - k * 1.55), ease.in); hush(); audio.play('step'); audio.play('fart', { size: 0.3 }); shake(1); mo.scale.set(1.15, 0.3, 1.15); d.root.scale.set(1.35 + i * 0.25, 0.42 - i * 0.18, 1.35 + i * 0.25); puff([0, 0.9, 5.4], 7, 1); await wait(0.14); await tween(0.3, k => swing(-0.45 + k * 1.55)); tween(0.2, k => { d.root.scale.y = 0.42 - i * 0.18 + k * 0.12; }).catch(() => {}); if (!i) say(s, 'もう いっちょ！'); }
    audio.play('launch'); await tween(0.35, k => swing(1.1 + k * 0.5)); hush(); await tween(0.16, k => swing(1.6 - k * 2.1), ease.in); audio.play('crash'); audio.play('boing'); shake(1.5); flash('#fff', 0.9); s.root.visible = false; kine.visible = false; d.root.scale.setScalar(1); await splat([0, 0.6, 5]);
  },
  // 参道の石がわれて落ちる
  async 参道が抜ける() { only('sando'); cast('sando'); H.mobs.forEach(m => { m.visible = false; }); [H.know, H.kan, H.miko, H.tomo].forEach((d, i) => { const a = -2.6 + i * 0.72; put(d, Math.cos(a) * 1.8, 0, -0.6 + Math.sin(a) * 1.8, -a - PI / 2, i === 3 ? 'happy' : 'shock'); d.look = view.pos; d.set({ bow: 0.92, lx: -0.2, rx: -0.2 }, true); }); await fall([0, 0.02, -0.6], [], 0xcfc8b6); H.cast.forEach(d => { d.root.visible = false; }); },
};
