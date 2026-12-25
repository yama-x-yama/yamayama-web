// 出産祝いの場所：赤ちゃん用品の店、友だちの家の玄関、居間（社長のような赤ちゃん）、道。人物、講師の登場、ぶっ飛び
// 決まり：赤ちゃんは、いつも さくの中の いすにいて、動かない・飛ばない・泣かない
import { THREE, G, part, group, bake, flat, canvasTex } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { C, full, jump, land, debris, puff, flyStar, only, pop, STAND, lights } from './stage.js';
import { flash, hush, say } from './ui.js';

export const M = {};
const PI = Math.PI, V3 = THREE.Vector3;
export const COL = { WHITE: 0xfffdf6, WOOD: 0xd9a066, DARK: 0x2b3244, SKY: 0x9fdcf5, RED: 0xe0343a, YEL: 0xffd21f, PINK: 0xf7a8bf, LEAF: 0x4fa04a, MINT: 0x9fd8c4, SILVER: 0xdde2e8, ORANGE: 0xf08a2a, LILA: 0xc8a8e8, BROWN: 0x9a5b32, GOLD: 0xe8b830 };
const { WHITE, WOOD, DARK, SKY, RED, YEL, PINK, LEAF, MINT, SILVER, ORANGE, LILA, BROWN, GOLD } = COL, PASTEL = [PINK, MINT, YEL, SKY, LILA];
const plane = (w, h) => new THREE.PlaneGeometry(w, h);
export const text = (s, w, h, bg, fg, px) => canvasTex(w, h, c => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${px}px "Dela","Zen",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; s.split('\n').forEach((t, i, L) => c.fillText(t, w / 2, h / 2 + (i - (L.length - 1) / 2) * px * 1.2)); });
export const card = (parent, w, h, t, p, r) => part(parent, plane(w, h), flat(0xffffff, { map: t }), { p, r, line: 0 });
export function board(parent, w, h, t, p, r, back = DARK) { const g = group(parent, p, r); part(g, G.box(w + 0.05, h + 0.05, 0.03), back, { p: [0, 0, -0.02] }); card(g, w, h, t, [0, 0, 0.002]); return g; }
export const mk = f => { const g = group(null); f(g); return bake(g); };

// ---------------------------------------------------------------- カメラ
export const SHOME = [[0, 1.6, 3.7], [0, 1.25, -1]], GHOME = [[0.35, 1.55, 3.6], [0.35, 1.25, -0.2]], IHOME = [[0.1, 1.7, 3.9], [0.1, 1.25, -0.5]];
const BX = -0.52, BZ = -0.55; // 赤ちゃんの いす

// ---------------------------------------------------------------- 人物
const kuma = d => { for (const s of [-1, 1]) part(d.head, G.cap(0.02, 0.06, 6), 0xb08ac0, { p: [s * 0.105, -0.03, 0.25], r: [0, 0, PI / 2 - s * 0.25], line: 0 }); };
const nege = (h, c) => { for (const [x, y, r] of [[0.12, 0.3, -0.5], [-0.05, 0.33, 0.1], [-0.18, 0.26, 0.7]]) part(h, G.cone(0.05, 0.2, 7), c, { p: [x, y, -0.05], r: [0, 0, r] }); };
const spiky = (h, c) => { part(h, G.dome(0.285, 20, 0.5), c, { p: [0, 0.04, -0.04], r: [-0.4, 0, 0] }); for (let i = 0; i < 9; i++) { const a = i / 8 * PI; part(h, G.cone(0.07, 0.15, 7), c, { p: [Math.cos(a) * 0.26, 0.1 + Math.sin(a) * 0.22, -0.04], r: [0, 0, a - PI / 2] }); } };
const apron = (d, c, m) => { part(d.body, G.round(0.34, 0.42, 0.03, 0.08), c, { p: [0, 0.2, 0.225], r: [-0.08, 0, 0] }); part(d.body, G.round(0.09, 0.13, 0.03, 0.03), m, { p: [0, 0.18, 0.25], line: 0.5 }); part(d.body, G.sphere(0.03, 8), YEL, { p: [0, 0.27, 0.25], line: 0.5 }); };
export const LOOKS = {
  pa: { top: 0x6fa8c8, bottom: 0x7a7f9a, hairColor: 0x4a3226, glasses: DARK, hair: (h, c, d) => { P.hair.short(h, c, d); nege(h, c); }, extra: d => { kuma(d); part(d.body, G.round(0.2, 0.26, 0.03, 0.04), WHITE, { p: [-0.17, 0.5, 0.1], r: [-0.5, 0, 0.3] }); } },
  ma: { top: 0xb89ad8, bottom: 0x5a6a8a, hairColor: 0x6a3a28, hair: (h, c, d) => { P.hair.bob(h, c, d); nege(h, c); }, scale: 0.96, extra: d => { kuma(d); for (const y of [0.14, 0.26, 0.38]) part(d.body, G.sphere(0.018, 6), WHITE, { p: [0, y, 0.24], line: 0.4 }); } },
  oji: { top: 0xe8a020, bottom: 0x5a4a3a, hairColor: 0x8a8680, hair: P.hair.father, scale: 1.04, extra: d => { for (const s of [-1, 1]) part(d.head, G.cap(0.03, 0.09, 8), 0x8a8680, { p: [s * 0.06, -0.085, 0.262], r: [0, 0, PI / 2 + s * 0.3], line: 0.4 }); for (let i = 0; i < 6; i++) part(d.body, G.sphere(0.04, 8), i % 2 ? RED : LEAF, { p: [-0.13 + (i % 3) * 0.13, 0.16 + (i / 3 | 0) * 0.17, 0.225], s: [1, 1, 0.3], line: 0 }); } },
  oba: { top: 0xd84a7a, bottom: 0x4a3a5a, hairColor: 0x7a4a7a, glasses: 0xe0343a, hair: P.hair.perm, extra: d => { for (let i = 0; i < 7; i++) { const a = 0.5 + i * 0.36; part(d.body, G.sphere(0.035, 8), WHITE, { p: [Math.cos(a) * 0.15, 0.5 - Math.sin(a) * 0.1, 0.15 + Math.sin(a) * 0.05], line: 0.5 }); } } },
  ten: { top: 0xffffff, bottom: 0x3f8f86, hairColor: 0xb06a3a, hair: P.hair.bun, extra: d => apron(d, PINK, WHITE) },
  haru: { square: true, scale: 1.22, skin: 0xd9a07a, top: 0x3a4a5a, bottom: DARK, hairColor: 0x2a2422, brow: 2.4, hair: spiky },
};
const NAMES = Object.keys(LOOKS);
function people(root) {
  M.ppl = group(root); for (const k of NAMES) { M[k] = addDoll(P.doll(LOOKS[k]), M.ppl); M[k].root.visible = false; M[k].s0 = LOOKS[k].scale ?? 1; }
  // 左右ちがう くつ下
  [0x9fdcf5, 0xe0343a].forEach((c, i) => part(M.oji.legs[i], G.cyl(0.11, 0.11, 0.14, 14), c, { p: [0, -0.48, 0] }));
  // 鼻ちょうちん（ねている親）
  M.bub = [M.pa, M.ma].map(d => { const m = new THREE.Mesh(G.sphere(0.1, 14), new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.75 })); m.position.set(0.05, -0.08, 0.34); m.visible = false; d.head.add(m); return m; });
}
/** 動かない人（列用） */
export function stub(o, pose = {}, m = 'happy') { const d = P.doll({ ...o, keep: true }), out = []; d.rest(); d.set(pose, true); d.mood = m; for (let i = 0; i < 12; i++) d.update(0.1); d.root.traverse(q => { q.userData = { ...q.userData, live: false }; if (!q.visible) out.push(q); }); out.forEach(q => q.removeFromParent()); return bake(d.root); }
export const put = (d, p, ry = 0, m = 'calm', pose = {}, s = 1) => { d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(0, ry, 0); d.root.scale.setScalar(s * (d.s0 ?? 1)); d.mood = m; d.look = null; d.snappy = 11; d.rest(); d.set({ bow: 0, tilt: 0, nod: 0, twist: 0, lean: 0, turn: 0, lk: 0, rk: 0, ...pose }, true); d.update(0.001); return d; };
export function seat(place) {
  M.at = place; for (const k of NAMES) M[k].root.visible = false;
  if (place === 'mise') put(M.ten, [0.42, 0, -1.0], 0, 'happy');
  if (place === 'ima') { put(M.pa, [0.24, 0, -0.75], 0, 'sleepy'); put(M.ma, [0.88, 0, -0.6], -0.15, 'sleepy'); }
}
/** 親は、立ったまま寝ている */
let dz = 0; const doze = dt => { dz += dt; M.bub.forEach((b, i) => { const d = i ? M.ma : M.pa, on = d.root.visible && d.mood === 'sleepy'; b.visible = on; if (!on) return; b.scale.setScalar(0.5 + Math.abs(Math.sin(dz * 1.6 + i * 1.3)) * 0.9); if (!M.still) d.set({ nod: 0.25 + Math.sin(dz * 1.6 + i) * 0.12, lean: Math.sin(dz * 0.9 + i * 2) * 0.12, bow: 0.08 }); }); };

// ---------------------------------------------------------------- 赤ちゃん（社長）
function makeBaby() {
  const g = group(null), S = 0xf7c9a4, b = group(g);
  part(b, G.sphere(0.2, 20), MINT, { p: [0, 0.16, 0], s: [1.05, 1, 0.9] }); for (const s of [-1, 1]) { part(b, G.cap(0.07, 0.1, 10), MINT, { p: [s * 0.12, 0.06, 0.17], r: [PI / 2, 0, -s * 0.35] }); part(b, G.sphere(0.066, 10), WHITE, { p: [s * 0.16, 0.07, 0.28] }); }
  for (const s of [-1, 1]) { part(b, G.cap(0.052, 0.13, 10), MINT, { p: [s * 0.13, 0.19, 0.15], r: [0.2, 0, s * 1.15] }); part(b, G.sphere(0.05, 10), S, { p: [-s * 0.03, 0.17 + s * 0.022, 0.215] }); } // うで組み
  part(b, G.sphere(0.135, 16), WHITE, { p: [0, 0.3, 0.08], s: [1.05, 0.55, 0.95] }); part(b, G.cone(0.03, 0.045, 4), RED, { p: [0, 0.285, 0.205], r: [PI, 0, 0], line: 0.5 }); part(b, G.cone(0.036, 0.11, 4), RED, { p: [0, 0.235, 0.213], line: 0.5 }); bake(b);
  const h = g.h = group(g, [0, 0.35, 0.02]), k = group(h); part(k, G.sphere(0.235, 24), S, { p: [0, 0.18, 0], s: [1.08, 0.96, 0.98] }); for (const s of [-1, 1]) { part(k, G.sphere(0.05, 10), S, { p: [s * 0.25, 0.15, 0], s: [0.6, 1, 0.8] }); part(k, G.sphere(0.05, 12), 0xf59a9a, { p: [s * 0.14, 0.105, 0.185], s: [1.1, 0.75, 0.4], line: 0 }); part(k, G.cap(0.017, 0.065, 8), 0x3a2620, { p: [s * 0.095, 0.275, 0.2], r: [0, 0, PI / 2 + s * 0.28], line: 0.4 }); }
  part(k, G.sphere(0.028, 8), S, { p: [0, 0.14, 0.232], line: 0.6 }); part(k, G.torus(0.035, 0.009, PI), 0x3a1a14, { p: [0, 0.068, 0.216], r: [-0.3, 0, 0], line: 0 }); part(k, G.torus(0.05, 0.02, PI * 1.5), 0x3a2620, { p: [0.0, 0.44, 0.03], r: [0, 0, 0.4], line: 0.7 }); bake(k);
  g.open = group(h); for (const s of [-1, 1]) { part(g.open, G.sphere(0.045, 14), 0xffffff, { p: [s * 0.093, 0.19, 0.2], s: [1, 0.72, 0.5], flat: true, line: 0.8 }); part(g.open, G.sphere(0.026, 10), 0x120d0a, { p: [s * 0.093, 0.187, 0.222], s: [1, 1, 0.4], flat: true, line: 0 }); part(g.open, G.cap(0.012, 0.08, 6), 0x3a2620, { p: [s * 0.093, 0.222, 0.215], r: [0, 0, PI / 2], line: 0 }); } bake(g.open);
  g.shut = group(h); for (const s of [-1, 1]) part(g.shut, G.torus(0.035, 0.009, PI), 0x3a2620, { p: [s * 0.093, 0.2, 0.218], r: [0, 0, PI], line: 0 }); bake(g.shut); g.shut.visible = false; return g;
}
export const nemuri = on => { M.bb.open.visible = !on; M.bb.shut.visible = on; M.zz = on; };
export const babyHead = () => M.bb.h.getWorldPosition(new V3()).add(new V3(0, 0.44, 0));
/** 「うむ」と うなずいて「ばぶ」 */
export async function babu(s = 'ばぶ') { say(babyHead, s); await tween(0.34, k => { M.bb.h.rotation.x = Math.sin(k * PI) * 0.32; }, ease.lin); }
/** 窓の中などに置く、うごかない赤ちゃん（いすつき） */
export function babyCopy() { const g = group(null), b = M.bb.clone(true); b.position.set(0, 0, 0); g.add(b); return g; }
/** さくのついた、社長のいす（おむつケーキ） */
function throne(g) {
  part(g, G.box(1.02, 0.1, 0.74), WHITE, { p: [0, 0.4, 0] }); part(g, G.box(0.94, 0.08, 0.66), PINK, { p: [0, 0.48, 0], line: 0.6 });
  for (const x of [-0.5, 0.5]) for (const z of [-0.36, 0.36]) { part(g, G.cyl(0.035, 0.035, 0.98, 10), WOOD, { p: [x, 0.49, z] }); part(g, G.sphere(0.055, 10), GOLD, { p: [x, 1.01, z] }); }
  for (const z of [-0.36, 0.36]) { part(g, G.box(1.0, 0.05, 0.05), WOOD, { p: [0, 0.86, z] }); for (let i = 0; i < 6; i++) part(g, G.cyl(0.014, 0.014, 0.42, 6), WOOD, { p: [-0.36 + i * 0.144, 0.64, z], line: 0.5 }); } for (const x of [-0.5, 0.5]) part(g, G.box(0.05, 0.05, 0.7), WOOD, { p: [x, 0.86, 0] });
  // おむつケーキ（低く、広い）と、大きな背もたれ
  for (const [r, y, n] of [[0.31, 0.6, 14], [0.27, 0.74, 12]]) { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; part(g, G.cyl(0.062, 0.062, 0.15, 10), WHITE, { p: [Math.cos(a) * (r - 0.05), y, Math.sin(a) * (r - 0.05)], line: 0.6 }); } part(g, G.cyl(r + 0.022, r + 0.022, 0.05, 24), y < 0.7 ? SKY : YEL, { p: [0, y, 0], line: 0.5 }); part(g, G.cyl(r - 0.03, r - 0.03, 0.15, 20), WHITE, { p: [0, y, 0], line: 0 }); }
  part(g, G.round(0.74, 0.86, 0.12, 0.2), 0x34507a, { p: [0, 1.13, -0.29] }); part(g, G.torus(0.1, 0.03), GOLD, { p: [0, 1.62, -0.29], line: 0.7 }); for (const s of [-1, 0, 1]) part(g, G.cone(0.05, 0.13, 6), GOLD, { p: [s * 0.1, 1.68 - Math.abs(s) * 0.02, -0.29], line: 0.6 });
}

// ---------------------------------------------------------------- 小物
/** ベビー服（肩が y=0）。long＝もこもこの冬服 */
export function fuku(parent, c = MINT, o = {}, p, r) {
  const g = group(parent, p, r), w = o.fluffy ? 1.25 : 1; part(g, G.round(0.3 * w, 0.36, 0.12 * w, 0.07), c, { p: [0, -0.18, 0] }); for (const s of [-1, 1]) { part(g, G.cap(0.055 * w, o.fluffy ? 0.18 : 0.05, 8), c, { p: [s * 0.18 * w, o.fluffy ? -0.13 : -0.07, 0], r: [0, 0, s * (o.fluffy ? 0.5 : 1.0)] }); part(g, G.cap(0.065 * w, o.fluffy ? 0.14 : 0.02, 8), c, { p: [s * 0.08 * w, -0.4, 0] }); }
  if (o.fluffy) { part(g, G.sphere(0.15, 14), c, { p: [0, 0.06, -0.02] }); for (const s of [-1, 1]) part(g, G.sphere(0.055, 10), c, { p: [s * 0.1, 0.19, -0.02] }); for (let i = 0; i < 5; i++) part(g, G.sphere(0.06, 8), WHITE, { p: [-0.14 + i * 0.07, -0.36, 0.07], line: 0.5 }); } else { part(g, G.torus(0.06, 0.014, PI), WHITE, { p: [0, -0.005, 0.05], r: [0, 0, PI], line: 0.4 }); part(g, G.sphere(0.05, 8), o.dot ?? YEL, { p: [0, -0.18, 0.066], s: [1, 1, 0.3], line: 0.5 }); }
  return g;
}
const hanger = (g, y = 0) => { part(g, G.cap(0.011, 0.24, 6), WOOD, { p: [0, y, 0], r: [0, 0, PI / 2], line: 0.5 }); part(g, G.cyl(0.007, 0.007, 0.12, 6), DARK, { p: [0, y + 0.06, 0], line: 0.4 }); };
export function bear(g, c = 0xc89a6a, big) { part(g, G.sphere(0.24, 18), c, { p: [0, 0.24, 0], s: [1, 1.05, 0.9] }); part(g, G.sphere(0.17, 14), 0xf4e0b8, { p: [0, 0.24, 0.09], s: [1, 1.1, 0.8], line: 0 }); part(g, G.sphere(0.21, 18), c, { p: [0, 0.58, 0.02] }); part(g, G.sphere(0.09, 12), 0xf4e0b8, { p: [0, 0.53, 0.19], s: [1.1, 0.85, 0.7] }); part(g, G.sphere(0.03, 8), DARK, { p: [0, 0.56, 0.255], line: 0 }); for (const s of [-1, 1]) { part(g, G.sphere(0.075, 10), c, { p: [s * 0.15, 0.76, 0] }); part(g, G.sphere(0.022, 8), DARK, { p: [s * 0.08, 0.62, 0.205], line: 0 }); part(g, G.cap(0.07, 0.12, 8), c, { p: [s * 0.24, 0.32, 0.06], r: [0, 0, s * 0.8] }); part(g, G.cap(0.08, 0.1, 8), c, { p: [s * 0.14, 0.07, 0.18], r: [PI / 2, 0, -s * 0.3] }); } void big; }
const usagi = (g, c) => { part(g, G.sphere(0.2, 16), c, { p: [0, 0.2, 0], s: [1, 1.1, 0.9] }); part(g, G.sphere(0.18, 16), c, { p: [0, 0.5, 0.02] }); for (const s of [-1, 1]) { part(g, G.cap(0.045, 0.22, 8), c, { p: [s * 0.08, 0.76, 0], r: [0, 0, -s * 0.15] }); part(g, G.sphere(0.02, 8), DARK, { p: [s * 0.07, 0.53, 0.18], line: 0 }); part(g, G.cap(0.06, 0.08, 8), c, { p: [s * 0.12, 0.05, 0.16], r: [PI / 2, 0, 0] }); } part(g, G.sphere(0.02, 6), RED, { p: [0, 0.48, 0.2], line: 0 }); };
const zou = (g, c) => { part(g, G.sphere(0.22, 16), c, { p: [0, 0.22, 0] }); part(g, G.sphere(0.19, 16), c, { p: [0, 0.52, 0.04] }); for (const s of [-1, 1]) { part(g, G.sphere(0.13, 12), c, { p: [s * 0.22, 0.55, 0], s: [0.9, 1.1, 0.3] }); part(g, G.sphere(0.02, 8), DARK, { p: [s * 0.07, 0.56, 0.21], line: 0 }); part(g, G.cap(0.07, 0.06, 8), c, { p: [s * 0.12, 0.05, 0.16], r: [PI / 2, 0, 0] }); } for (let i = 0; i < 4; i++) part(g, G.sphere(0.055 - i * 0.006, 8), c, { p: [0, 0.46 - i * 0.06, 0.23 + i * 0.03] }); };
/** 大きなガラガラ（にぎりの下が原点、上へのびる） */
export const gara = g => { part(g, G.cyl(0.05, 0.05, 1.3, 12), WHITE, { p: [0, 0.65, 0] }); part(g, G.torus(0.13, 0.045), YEL, { p: [0, -0.1, 0] }); part(g, G.sphere(0.48, 24), PINK, { p: [0, 1.7, 0] }); part(g, G.cyl(0.49, 0.49, 0.14, 28), YEL, { p: [0, 1.7, 0] }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; part(g, G.sphere(0.07, 10), [SKY, RED, LEAF][i % 3], { p: [Math.cos(a) * 0.36, 1.98, Math.sin(a) * 0.36], line: 0.6 }); } };

// ---------------------------------------------------------------- 店
function buildMise(root) {
  const g = M.mise = group(root), st = group(g);
  part(st, G.box(9, 0.1, 9), 0xf6e4c8, { p: [0, -0.05, 0], line: 0 }); for (let i = 0; i < 24; i++) part(st, G.box(0.5, 0.01, 0.5), 0xfff6e4, { p: [-2.75 + (i % 6) * 1.1 + ((i / 6 | 0) % 2) * 0.55, 0.004, -2 + (i / 6 | 0) * 0.55 * 2], line: 0 });
  part(st, G.box(9, 4.6, 0.1), 0xbfe6dc, { p: [0, 2.3, -2.4], line: 0 }); for (let i = 0; i < 9; i++) part(st, G.box(0.42, 4.6, 0.02), 0xd4f0e8, { p: [-3.6 + i * 0.9, 2.3, -2.34], line: 0 }); part(st, G.box(9, 0.16, 0.06), WHITE, { p: [0, 0.08, -2.32], line: 0.6 });
  // たなと、ならんだ商品
  for (const y of [1.0, 1.62]) part(st, G.box(2.9, 0.06, 0.4), WOOD, { p: [0.15, y, -2.1] }); for (let i = 0; i < 9; i++) { const x = -1.1 + i * 0.31; part(st, G.round(0.24, 0.16 + (i % 3) * 0.05, 0.24, 0.05), PASTEL[i % 5], { p: [x, 1.14 + (i % 3) * 0.02, -2.08] }); if (i % 2) { part(st, G.cap(0.055, 0.12, 8), WHITE, { p: [x, 1.76, -2.08] }); part(st, G.sphere(0.045, 8), ORANGE, { p: [x, 1.9, -2.08] }); } else part(st, G.sphere(0.12, 12), PASTEL[(i + 2) % 5], { p: [x, 1.77, -2.08] }); }
  // レジの台
  part(st, G.round(1.0, 0.85, 0.5, 0.08), WHITE, { p: [0.42, 0.43, -0.6] }); part(st, G.box(1.08, 0.06, 0.58), WOOD, { p: [0.42, 0.88, -0.6] }); for (let i = 0; i < 4; i++) part(st, G.sphere(0.07, 10), PASTEL[i], { p: [0.06 + i * 0.24, 0.45, -0.33], s: [1, 1, 0.4], line: 0.6 }); part(st, G.round(0.3, 0.2, 0.24, 0.04), DARK, { p: [0.75, 1.0, -0.65] });
  // かざりの旗
  for (let i = 0; i < 11; i++) part(st, G.cone(0.13, 0.24, 3), PASTEL[i % 5], { p: [-1.75 + i * 0.35, 2.82 - Math.sin(i / 10 * PI) * 0.22, -1.6], r: [PI, 0, 0], s: [1, 1, 0.2] }); bake(st);
  card(g, 1.9, 0.42, text('赤ちゃんの お店', 760, 168, '#f7a8bf', '#ffffff', 88), [0.1, 2.28, -2.32]);
  // 特大のおむつケーキ（段ごとに ぬげる）
  M.dan = [[0.6, 0.32], [0.5, 0.95], [0.42, 1.55]].map(([r, y], i) => { const q = group(g, [-0.78, y, -0.85]), n = Math.round(r * 32); q.y0 = y; for (let j = 0; j < n; j++) { const a = j / n * PI * 2; part(q, G.cyl(0.1, 0.1, 0.62, 10), WHITE, { p: [Math.cos(a) * (r - 0.09), 0, Math.sin(a) * (r - 0.09)], line: 0.7 }); } part(q, G.cyl(r + 0.03, r + 0.03, 0.15, 28), [SKY, PINK, YEL][i], { p: [0, 0, 0] }); for (const s of [-1, 1]) part(q, G.cone(0.11, 0.2, 10), RED, { p: [s * 0.11, 0, r + 0.06], r: [0, 0, s * PI / 2] }); part(q, G.sphere(0.055, 8), RED, { p: [0, 0, r + 0.09] }); if (i === 2) { part(q, G.cyl(r - 0.03, r - 0.03, 0.04, 24), WHITE, { p: [0, 0.29, 0], line: 0 }); part(q, G.sphere(0.15, 14), YEL, { p: [0, 0.46, 0], s: [1, 1, 0.5] }); part(q, G.sphere(0.08, 10), YEL, { p: [0, 0.67, 0], s: [1, 1, 0.6] }); } return bake(q); });
  // おくるみの輪（回ると、すそが広がる）
  const w = M.wa = group(g, [1.72, 0, -0.85]); const wp = group(w); part(wp, G.cyl(0.035, 0.035, 2.05, 10), SILVER, { p: [0, 1.02, 0] }); part(wp, G.torus(0.46, 0.03, PI * 2, 26), SILVER, { p: [0, 2.0, 0], r: [PI / 2, 0, 0] }); part(wp, G.cyl(0.02, 0.02, 0.92, 6), SILVER, { p: [0, 2.0, 0], r: [0, 0, PI / 2], line: 0.5 }); part(wp, G.cyl(0.34, 0.38, 0.06, 20), SILVER, { p: [0, 0.03, 0] }); bake(wp);
  M.nuno = [...Array(9)].map((_, i) => { const a = i / 9 * PI * 2, q = group(w, [Math.sin(a) * 0.46, 1.98, Math.cos(a) * 0.46], [0, a, 0]), h = group(q); part(h, G.round(0.36, 1.82, 0.04, 0.03), PASTEL[i % 5], { p: [0, -0.92, 0] }); part(h, G.box(0.35, 0.1, 0.05), WHITE, { p: [0, -1.7, 0], line: 0 }); part(h, G.sphere(0.07, 8), WHITE, { p: [0, -0.8, 0.02], s: [1, 1, 0.4], line: 0.4 }); bake(h); return h; });
  // 服をえらぶ輪（ミニゲーム）
  const r = M.rin = group(g, [0, 0, -0.35]); part(r, G.cyl(0.03, 0.03, 2.35, 10), SILVER, { p: [0, 1.17, 0] }); part(r, G.torus(0.72, 0.028, PI * 2, 30), SILVER, { p: [0, 2.2, 0], r: [PI / 2, 0, 0] }); bake(r); M.mawa = group(r); M.fuku = [];
  [['50', '半そで', PINK, 0.8, 0], ['70', 'もこもこ', WHITE, 1.05, 1], ['120', '半そで', ORANGE, 1.75, 0], ['50', 'もこもこ', LILA, 0.8, 1], ['70', '半そで', SKY, 1.1, 0]].forEach(([n, k, c, s, fl], i) => { const a = i / 5 * PI * 2, q = group(M.mawa, [Math.sin(a) * 0.72, 2.12, Math.cos(a) * 0.72], [0, a, 0]), b = group(q); hanger(b, 0); const f = fuku(b, c, { fluffy: fl }); f.scale.setScalar(s); f.position.y = -0.01; bake(b); board(q, 0.34, 0.27, text(`${n}\n${k}`, 340, 270, '#fffdf6', fl ? '#2a6ad0' : '#e0343a', 78), [0, 0.3, 0.1]); M.fuku.push({ n, k, q, a }); });
  M.ya = mk(q => { part(q, G.cone(0.13, 0.24, 12), RED, { r: [PI, 0, 0] }); }); M.ya.position.set(0, 2.82, 0.55); g.add(M.ya); r.visible = M.ya.visible = false;
}

// ---------------------------------------------------------------- 玄関（ドアの外）
function buildSoto(root) {
  const g = M.soto = group(root), st = group(g), W0 = 0xffeccb;
  part(st, G.box(14, 0.1, 8), 0x9fd08a, { p: [0, -0.06, 3], line: 0 }); part(st, G.box(1.7, 0.1, 6), 0xd8d0c0, { p: [0, -0.045, 2.8], line: 0.5 });
  for (const [x, y, w, h] of [[-2.75, 2.1, 4.3, 4.2], [0.67, 2.1, 0.24, 4.2], [0, 3.2, 1.2, 2.0], [1.27, 0.5, 0.96, 1.0], [1.27, 3.1, 0.96, 2.2], [3.6, 2.1, 3.7, 4.2]]) part(st, G.box(w, h, 0.14), W0, { p: [x, y, -0.27], line: 0 });
  for (const [x, w] of [[-2.75, 4.3], [0.67, 0.24], [1.27, 0.96], [3.6, 3.7]]) part(st, G.box(w, 0.5, 0.02), 0xc8866a, { p: [x, 0.25, -0.19], line: 0 }); for (const s of [-1, 1]) part(st, G.box(0.09, 2.2, 0.2), WHITE, { p: [s * 0.57, 1.1, -0.24] }); part(st, G.box(1.23, 0.09, 0.2), WHITE, { p: [0, 2.22, -0.24] }); part(st, G.box(1.7, 0.1, 0.8), 0xe0705a, { p: [0, 2.5, 0.08], r: [0.18, 0, 0] });
  // 窓（右）と、その中の部屋
  for (const s of [-1, 1]) part(st, G.box(0.07, 1.06, 0.18), WHITE, { p: [1.27 + s * 0.48, 1.5, -0.24] }); for (const y of [1.0, 2.02]) part(st, G.box(1.08, 0.08, 0.2), WHITE, { p: [1.27, y, -0.22] }); part(st, G.box(1.3, 1.6, 0.05), 0xffd890, { p: [1.27, 1.5, -1.5], line: 0 }); part(st, G.box(1.3, 0.05, 1.2), WOOD, { p: [1.27, 0.75, -0.9], line: 0 });
  // 家の中（ドアのうしろ）
  part(st, G.box(1.8, 2.6, 0.1), 0xffd890, { p: [-0.2, 1.3, -1.9], line: 0 }); part(st, G.box(1.8, 0.1, 1.6), 0xb88a5a, { p: [0, -0.04, -1.1], line: 0 }); for (const s of [-1, 1]) part(st, G.box(0.08, 2.6, 1.6), 0xf0c070, { p: [s * 0.72, 1.3, -1.1], line: 0 }); part(st, G.box(1.8, 0.1, 1.6), 0xf0c070, { p: [0, 2.5, -1.1], line: 0 });
  // ピンポン、かさ立て、花、ベビーカー、鳥（ピンクの かざり）
  part(st, G.round(0.13, 0.2, 0.05, 0.03), SILVER, { p: [0.68, 1.3, -0.18] }); part(st, G.sphere(0.035, 12), RED, { p: [0.68, 1.27, -0.15], s: [1, 1, 0.5] }); part(st, G.box(0.86, 0.02, 0.5), 0x7a9a5a, { p: [0, 0.012, 0.18] }); for (let i = 0; i < 5; i++) { const x = -1.75 + i * 0.28; part(st, G.cap(0.02, 0.24, 6), LEAF, { p: [x, 0.14, 0.05 + (i % 2) * 0.12] }); part(st, G.sphere(0.09, 10), PASTEL[i], { p: [x, 0.36, 0.05 + (i % 2) * 0.12] }); part(st, G.sphere(0.04, 8), WHITE, { p: [x, 0.36, 0.13 + (i % 2) * 0.12], line: 0.4 }); }
  for (let i = 0; i < 5; i++) part(st, G.sphere(0.36, 12), LEAF, { p: [1.2 + i * 0.6, 0.22, 0.12], s: [1, 0.9, 0.7] }); bake(st);
  M.fuda = board(g, 0.3, 0.14, text('友だち', 300, 140, '#fffdf6', '#2b3244', 84), [0.7, 1.58, -0.17]); M.fuda2 = board(g, 0.3, 0.14, text('ごうだ', 300, 140, '#fffdf6', '#2b3244', 84), [0.7, 1.58, -0.168]); M.fuda2.visible = false;
  M.door = group(g, [-0.52, 0, -0.2]); part(M.door, G.box(1.04, 2.16, 0.07), 0x5a8ac0, { p: [0.52, 1.08, 0] }); part(M.door, G.round(0.6, 0.7, 0.02, 0.1), 0x8ab4e0, { p: [0.52, 1.55, 0.04], line: 0.7 }); part(M.door, G.cap(0.025, 0.14, 8), YEL, { p: [0.92, 1.04, 0.1] }); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; part(M.door, G.sphere(0.055, 8), i % 2 ? LEAF : 0x7ac06a, { p: [0.52 + Math.cos(a) * 0.17, 1.55 + Math.sin(a) * 0.17, 0.08], line: 0.6 }); } bake(M.door);
  // びっくり箱（届いた荷物）
  M.hako = group(g, [-0.98, 0, 0.55]); const hb = group(M.hako); for (const [p, s] of [[[0, 0.5, 0.44], [0.92, 1.0, 0.05]], [[0, 0.5, -0.44], [0.92, 1.0, 0.05]], [[0.44, 0.5, 0], [0.05, 1.0, 0.86]], [[-0.44, 0.5, 0], [0.05, 1.0, 0.86]]]) part(hb, G.box(...s), PINK, { p }); part(hb, G.box(0.16, 1.01, 0.02), YEL, { p: [0, 0.5, 0.475], line: 0.6 }); for (const s of [-1, 1]) part(hb, G.box(0.02, 1.01, 0.16), YEL, { p: [s * 0.475, 0.5, 0], line: 0.6 }); bake(hb);
  M.futa = group(M.hako, [0, 1.02, -0.46]); part(M.futa, G.box(1.0, 0.12, 0.98), 0xf07a9a, { p: [0, 0.04, 0.46] }); part(M.futa, G.box(0.17, 0.13, 0.99), YEL, { p: [0, 0.045, 0.46], line: 0 }); for (const s of [-1, 1]) part(M.futa, G.sphere(0.13, 12), YEL, { p: [s * 0.13, 0.18, 0.46], s: [1.2, 0.7, 0.5] }); bake(M.futa);
  M.bane = group(M.hako, [0, 0.05, 0]); for (let i = 0; i < 9; i++) part(M.bane, G.torus(0.24, 0.03, PI * 2, 18), SILVER, { p: [0, i * 0.115, 0], r: [PI / 2 + 0.12 * (i % 2 ? 1 : -1), 0, 0], line: 0.7 }); bake(M.bane); M.bane.visible = false;
}
/** こうのとり（くちばしは -x 向き。くちばしの先が、布の つりひもの上） */
function tori(root) {
  const t = M.tori = group(root), b = group(t); part(b, G.sphere(0.36, 20), WHITE, { p: [0.95, 0.12, 0], s: [1.35, 0.85, 0.85] }); for (let i = -1; i < 2; i++) part(b, G.cone(0.1, 0.4, 8), DARK, { p: [1.5, 0.12, i * 0.1], r: [0, 0, -PI / 2], s: [1, 1, 0.5] }); part(b, G.cap(0.1, 0.42, 10), WHITE, { p: [0.5, 0.36, 0], r: [0, 0, 0.75] }); part(b, G.sphere(0.2, 18), WHITE, { p: [0.3, 0.56, 0] }); part(b, G.cone(0.075, 0.55, 10), ORANGE, { p: [0.0, 0.44, 0], r: [0, 0, PI / 2 + 0.35] });
  for (const s of [-1, 1]) { part(b, G.sphere(0.035, 8), DARK, { p: [0.22, 0.62, s * 0.165], line: 0 }); part(b, G.cap(0.022, 0.5, 6), ORANGE, { p: [1.55, -0.1, s * 0.1], r: [0, 0, PI / 2 - 0.25] }); } part(b, G.round(0.3, 0.09, 0.32, 0.03), 0x2a6ad0, { p: [0.32, 0.76, 0] }); part(b, G.round(0.16, 0.03, 0.28, 0.01), 0x2a6ad0, { p: [0.14, 0.72, 0] }); bake(b);
  M.wing = [-1, 1].map(s => { const w = group(t, [0.95, 0.3, s * 0.2]); part(w, G.round(0.62, 0.95, 0.06, 0.25), WHITE, { p: [0, 0, s * 0.46], r: [PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) part(w, G.cap(0.07, 0.24, 8), DARK, { p: [-0.21 + i * 0.14, 0, s * 0.95], r: [PI / 2, 0, 0] }); return bake(w); }); t.visible = false;
  // 布（底が原点。上に首が出る）。ひもの先は y=2.15
  const f = M.nn = group(root); M.nnb = mk(q => { part(q, G.lathe([[0, 0], [0.36, 0.02], [0.52, 0.22], [0.54, 0.5], [0.42, 0.86], [0.27, 1.12], [0.3, 1.2], [0, 1.2]]), WHITE, { s: [1, 1, 0.95] }); for (let i = 0; i < 5; i++) part(q, G.sphere(0.06, 8), PASTEL[i], { p: [-0.32 + i * 0.16, 0.42 + (i % 2) * 0.22, 0.45 - Math.abs(i - 2) * 0.05], s: [1, 1, 0.4], line: 0 }); }); f.add(M.nnb);
  M.himo = mk(q => { for (const s of [-1, 1]) part(q, G.cap(0.05, 0.95, 8), WHITE, { p: [s * 0.18, 1.62, 0], r: [0, 0, s * 0.32], s: [1, 1, 0.6] }); part(q, G.sphere(0.1, 12), WHITE, { p: [0, 2.15, 0] }); }); f.add(M.himo); f.visible = false;
}
let ft = 0; const flap = dt => { if (!M.tori.visible) return; ft += dt; M.wing.forEach((w, i) => { w.rotation.x = (i ? -1 : 1) * Math.sin(ft * 15) * 0.7; }); };
/** とりと布を、いっしょに置く（布の底の位置） */
export const hang = (x, y, z) => { M.nn.position.set(x, y, z); M.tori.position.set(x + 0.22, y + 1.85, z); };

// ---------------------------------------------------------------- 居間
function buildIma(root) {
  const g = M.ima = group(root), st = group(g);
  part(st, G.box(9, 0.1, 9), 0xd8a870, { p: [0, -0.05, 0.4], line: 0 }); for (let i = 0; i < 9; i++) part(st, G.box(9, 0.006, 0.02), 0xb88a5a, { p: [0, 0.004, -2 + i * 0.6], line: 0 }); part(st, G.box(9, 5, 0.1), 0xcfe4f2, { p: [0, 2.5, -2.3], line: 0 }); for (let i = 0; i < 22; i++) part(st, G.sphere(0.055, 8), WHITE, { p: [-2.4 + (i * 0.83) % 5, 1.3 + (i * 0.57) % 2.2, -2.24], s: [1, 1, 0.2], line: 0 }); part(st, G.box(9, 0.14, 0.06), WHITE, { p: [0, 0.07, -2.22], line: 0.6 });
  part(st, G.cyl(1.35, 1.35, 0.02, 34), 0xf9b8a0, { p: [0, 0.01, 0.15], line: 0.6 }); part(st, G.cyl(1.1, 1.1, 0.022, 34), 0xfff2d8, { p: [0, 0.012, 0.15], line: 0 });
  // 窓とカーテン
  part(st, G.box(1.1, 1.0, 0.04), 0xaee6ff, { p: [0.95, 1.85, -2.23] }); part(st, G.box(1.2, 0.08, 0.08), WHITE, { p: [0.95, 1.32, -2.2] }); part(st, G.box(0.06, 1.0, 0.06), WHITE, { p: [0.95, 1.85, -2.2] }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) part(st, G.cap(0.08, 1.1, 8), YEL, { p: [0.95 + s * (0.52 + i * 0.11), 1.85, -2.14] });
  // 干した肌着
  part(st, G.cyl(0.01, 0.01, 5, 6), DARK, { p: [0, 2.62, -1.5], r: [0, 0, PI / 2], line: 0.4 }); [[-1.3, WHITE], [-0.72, PINK], [-0.12, YEL], [0.46, WHITE], [1.02, LILA], [1.55, MINT]].forEach(([x, c], i) => { fuku(st, c, { dot: PASTEL[(i + 2) % 5] }, [x, 2.55, -1.5], [0, 0, (i % 2 - 0.5) * 0.1]); for (const s of [-1, 1]) part(st, G.box(0.03, 0.08, 0.04), ORANGE, { p: [x + s * 0.1, 2.61, -1.48], line: 0.4 }); });
  // 洗たく物の山と、ほ乳びん
  for (let i = 0; i < 7; i++) part(st, G.sphere(0.2, 10), [WHITE, MINT, PINK, YEL][i % 4], { p: [1.4 + (i % 3) * 0.2, 0.12 + (i / 3 | 0) * 0.17, -1.6 + (i % 2) * 0.14], s: [1.3, 0.6, 1] }); part(st, G.box(0.7, 0.06, 0.4), WOOD, { p: [-1.5, 0.5, -1.5] }); for (const s of [-1, 1]) part(st, G.box(0.05, 0.48, 0.36), WOOD, { p: [-1.5 + s * 0.3, 0.24, -1.5] }); for (let i = 0; i < 4; i++) { part(st, G.cap(0.05, 0.12, 8), i % 2 ? SKY : WHITE, { p: [-1.72 + i * 0.15, 0.64, -1.45] }); part(st, G.sphere(0.035, 8), ORANGE, { p: [-1.72 + i * 0.15, 0.77, -1.45] }); } bake(st);
  // 赤ちゃんの いす
  const t = M.isu = group(g, [BX, 0, BZ]), tb = group(t); throne(tb); bake(tb); board(t, 0.62, 0.17, text('はると（1か月）', 620, 170, '#e8b830', '#2b1a10', 76), [0, 0.68, 0.41], null, BROWN); M.bb = makeBaby(); M.bb.position.set(0, 0.82, 0); t.add(M.bb);
  // ぬいぐるみの列（ソファの上）。右から2つめは、布をかぶっている
  const s = M.sofa = group(g, [2.25, 0, -0.95], [0, -0.25, 0]), sb = group(s); part(sb, G.round(2.3, 0.34, 0.75, 0.1), 0x6a9ad0, { p: [0, 0.3, 0] }); part(sb, G.round(2.3, 0.7, 0.22, 0.1), 0x5080b8, { p: [0, 0.7, -0.34] }); for (const k of [-1, 1]) part(sb, G.round(0.22, 0.52, 0.75, 0.09), 0x5080b8, { p: [k * 1.12, 0.44, 0.02] }); bake(sb);
  M.nui = [[-0.82, q => bear(q)], [-0.3, q => usagi(q, WHITE)], [0.84, q => zou(q, 0x9ab0cc)]].map(([x, f]) => { const q = group(s, [x, 0.47, 0.08]); f(q); q.y0 = 0.47; return bake(q); });
  M.kabu = group(s, [0.26, 0.47, 0.06]); part(M.kabu, G.lathe([[0, 0], [0.4, 0], [0.36, 0.3], [0.31, 0.62], [0.29, 0.95], [0.18, 1.12], [0, 1.15]]), PINK, {}); for (const k of [-1, 1]) { part(M.kabu, G.sphere(0.12, 12), 0xc89a6a, { p: [k * 0.22, 1.1, 0] }); part(M.kabu, G.sphere(0.07, 10), 0xf4e0b8, { p: [k * 0.22, 1.1, 0.08], s: [1, 1, 0.5], line: 0 }); } for (let i = 0; i < 5; i++) part(M.kabu, G.sphere(0.05, 8), WHITE, { p: [-0.2 + i * 0.1, 0.4 + (i % 2) * 0.24, 0.3], s: [1, 1, 0.4], line: 0 }); bake(M.kabu);
  // 特大モビール（上から下りてくる）
  M.mobi = group(g, [0.5, 6, 0.55]); const mb = group(M.mobi); part(mb, G.cyl(0.014, 0.014, 5, 6), DARK, { p: [0, 2.5, 0], line: 0.5 }); part(mb, G.torus(0.62, 0.035, PI * 2, 26), WOOD, { p: [0, 0, 0], r: [PI / 2, 0, 0] }); part(mb, G.cyl(0.03, 0.03, 1.24, 8), WOOD, { r: [0, 0, PI / 2] }); part(mb, G.cyl(0.03, 0.03, 1.24, 8), WOOD, { r: [PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + 0.78, x = Math.cos(a) * 0.62, z = Math.sin(a) * 0.62; part(mb, G.cyl(0.008, 0.008, 0.34, 6), DARK, { p: [x, -0.17, z], line: 0.3 }); if (i % 2) part(mb, G.sphere(0.14, 12), [0, YEL, 0, PINK][i], { p: [x, -0.42, z] }); else for (const k of [-1, 0, 1]) part(mb, G.sphere(0.1, 10), WHITE, { p: [x + k * 0.1, -0.42 + (k ? 0 : 0.05), z] }); } bake(mb); M.mobi.visible = false;
}

// ---------------------------------------------------------------- 道と、友だちの家
function buildMichi(root) {
  const g = M.michi = group(root), st = group(g); part(st, G.box(120, 0.2, 5), 0x8a94a4, { p: [0, -0.1, 3.6], line: 0 }); part(st, G.box(120, 0.2, 40), 0x9fd08a, { p: [0, -0.12, -18.9], line: 0 }); for (let i = 0; i < 20; i++) part(st, G.box(1.4, 0.012, 0.16), WHITE, { p: [-28 + i * 3, 0.01, 3.8], line: 0 });
  for (let i = 0; i < 9; i++) part(st, G.sphere(4, 16), i % 2 ? 0x7ac06a : 0x8ad07a, { p: [-34 + i * 8.5, -1, -16 - (i % 2) * 4], s: [1.5, 1, 0.5] }); for (let i = 0; i < 14; i++) { const x = -29 + i * 4.4 + (i > 6 ? 0.9 : 0), h = 1.6 + (i * 7 % 4) * 0.4; if (Math.abs(x) < 3) continue; part(st, G.box(2.2, h, 1.8), [0xffe3b0, 0xcfe6d8, 0xd8e8f8, 0xd8d0f0][i % 4], { p: [x, h / 2, -3.5] }); part(st, G.cone(1.9, 1.0, 4), [0xc8663a, 0x5a7a9a, 0x6a8a4a][i % 3], { p: [x, h + 0.5, -3.5], r: [0, PI / 4, 0] }); part(st, G.box(0.5, 0.5, 0.05), 0xfff2b0, { p: [x + 0.5, h * 0.55, -2.58] }); part(st, G.box(0.5, 0.95, 0.05), BROWN, { p: [x - 0.5, 0.47, -2.58] }); } bake(st);
  // 友だちの家：かべ・屋根は べつ
  M.ie = group(g, [0, 0, -1.6]); const a = group(M.ie); part(a, G.box(3.0, 2.3, 2.0), 0xffeccb, { p: [0, 1.15, 0] }); part(a, G.box(0.8, 1.5, 0.06), 0x5a8ac0, { p: [0, 0.75, 1.02] }); part(a, G.sphere(0.05, 8), YEL, { p: [0.28, 0.75, 1.07] }); for (const s of [-1, 1]) { part(a, G.box(0.6, 0.6, 0.06), 0xaee6ff, { p: [s * 1.0, 1.35, 1.02] }); part(a, G.box(0.7, 0.07, 0.1), WHITE, { p: [s * 1.0, 1.02, 1.04] }); } bake(a);
  M.yane = group(M.ie, [0, 2.3, 0]); part(M.yane, G.cone(2.5, 1.3, 4), 0xe0705a, { p: [0, 0.62, 0], r: [0, PI / 4, 0] }); part(M.yane, G.box(0.3, 0.6, 0.3), 0xc8866a, { p: [0.8, 0.8, 0.1] }); bake(M.yane);
}

export function build(root) { buildMise(root); buildSoto(root); buildIma(root); buildMichi(root); tori(root); people(root); onFrame(doze); onFrame(flap); M.gara = mk(gara); root.add(M.gara); M.gara.visible = false; reset(null); }
/** 場所の物を、もとの形にもどす */
export function reset(place = M.at) {
  M.still = 0; M.dan.forEach(q => { q.visible = true; q.position.set(-0.78, q.y0, -0.85); q.rotation.set(0, 0, 0); q.scale.setScalar(1); }); M.wa.position.set(1.72, 0, -0.85); M.wa.rotation.y = 0; M.nuno.forEach(h => { h.rotation.x = 0; }); M.rin.visible = M.ya.visible = false; M.mawa.rotation.y = 0;
  M.door.rotation.y = 0; M.fuda.visible = true; M.fuda2.visible = false; M.hako.visible = true; M.hako.position.set(-1.45, 0, 0.35); M.futa.rotation.x = 0; M.bane.visible = false; M.tori.visible = M.nn.visible = false; M.nnb.scale.set(1, 1, 1); M.himo.visible = true; M.nn.rotation.set(0, 0, 0); M.tori.rotation.set(0, 0, 0); M.nn.scale.setScalar(1); M.tori.scale.setScalar(1);
  M.isu.visible = true; M.ima.add(M.isu); M.isu.position.set(BX, 0, BZ); M.isu.rotation.set(0, 0, 0); M.isu.scale.setScalar(1); M.bb.h.rotation.set(0, 0, 0); nemuri(false); M.sofa.position.set(2.25, 0, -0.95); M.nui.forEach(q => { q.position.y = q.y0; q.rotation.z = 0; }); M.kabu.position.set(0.26, 0.47, 0.06); M.kabu.scale.set(1, 1, 1); M.kabu.visible = true; M.mobi.visible = false; M.mobi.position.set(0.5, 6, 0.55); M.mobi.rotation.y = 0; M.yane.position.set(0, 2.3, 0); M.yane.rotation.set(0, 0, 0); M.yane.scale.setScalar(1); M.gara.visible = false; M.gara.rotation.set(0, 0, 0); seat(place);
}
export const openDoor = (sec = 0.18, a = -1.9) => { audio.play('doorSlide'); return tween(sec, k => { M.door.rotation.y = a * k; }, ease.out); };
export const closeDoor = (sec = 0.18) => { const a = M.door.rotation.y; return tween(sec, k => { M.door.rotation.y = a * (1 - k); }, ease.in).then(() => { audio.play('step'); shake(0.4); }); };

// ================================================================ 講師の登場
const sen = () => C.sen, settle = (d, s = 1.0) => { d.root.scale.setScalar(s); d.rest(); d.set(STAND); pop(d); land(); return d; }, HIDDEN = { hide: 1, lx: 0, rx: 0, lz: 0, rz: 0, le: 0, re: 0 };
export const SPOTS = {
  // 特大のおむつケーキが、上の段から順に ぬげる
  おむつケーキ: { place: 'mise', async in() {
    M.ten.look = M.dan[2]; glide([-0.35, 1.65, 3.3], [-0.45, 1.3, -0.6], 0.3).catch(() => {}); await wait(0.15); const d = full([-0.78, 0, -0.85], 0.98, [0, 0, 0], HIDDEN); for (let i = 0; i < 2; i++) { audio.play('tatami'); await tween(0.1, k => { M.dan.forEach((q, j) => { q.rotation.z = Math.sin(k * PI) * 0.04 * (j + 1); }); }); }
    for (const [i, to] of [[2, [0.55, 0.32, -0.15]], [1, [-1.35, 0.32, 0.35]]]) { audio.play('launch', { volume: 0.4 }); M.ten.mood = 'shock'; jump(M.dan[i], to, 0.42, 1.3, [0, 3, 0]).then(() => { audio.play('step'); shake(0.4); }).catch(() => {}); await wait(0.2); } d.set({ lx: -2.7, rx: -2.7 }); await wait(0.12); audio.play('boing'); glide([-0.1, 1.65, 3.7], [-0.1, 1.2, 0], 0.3).catch(() => {}); await jump(d.root, [-0.2, 0, 0.6], 0.32, 0.75); return settle(d);
  }, async out() { const d = sen(); d.stick.visible = false; audio.play('whoosh'); await jump(d.root, [-0.78, 0, -0.85], 0.3, 0.8); d.set(HIDDEN); await Promise.all([jump(M.dan[1], [-0.78, 0.95, -0.85], 0.25, 0.9), wait(0.1).then(() => jump(M.dan[2], [-0.78, 1.55, -0.85], 0.25, 1.0))]); audio.play('step'); shake(0.4); d.root.visible = false; } },
  // 布の輪が はやく回って、すそが かさのように広がる。まん中に立っている
  おくるみの輪: { place: 'mise', async in() {
    const w = M.wa; M.ten.root.visible = false; audio.play('slide'); const d = full([1.72, 0.06, -0.85], 0.98, [0, 0, 0], { ...HIDDEN }); glide([0.35, 1.7, 3.7], [0.35, 1.25, -0.3], 0.35).catch(() => {}); await tween(0.35, k => { w.position.x = d.root.position.x = 1.72 - k * 1.2; w.position.z = d.root.position.z = -0.85 + k * 0.9; w.rotation.y = k * 1.5; }, ease.out);
    audio.play('whoosh'); await tween(0.75, k => { w.rotation.y = 1.5 + k * k * 26; const a = -Math.min(1, k * 1.5) * 1.62; M.nuno.forEach(h => { h.rotation.x = a; }); d.root.rotation.y = w.rotation.y * 0.5; if (k > 0.5) d.set({ lx: -1.5, rx: -1.5 }); }, ease.lin); audio.play('launch', { volume: 0.4 }); shake(0.8); d.root.rotation.y = 0; M.nuno.forEach(h => { h.rotation.x = -1.75; }); await jump(d.root, [0.3, 0, 0.95], 0.26, 0.2); tween(0.4, k => { M.nuno.forEach(h => { h.rotation.x = -1.75 * (1 - k); }); }, ease.in).catch(() => {}); return settle(d);
  }, async out() { const d = sen(), w = M.wa; d.stick.visible = false; audio.play('whoosh'); M.nuno.forEach(h => { h.rotation.x = -1.62; }); await jump(d.root, [0.52, 0.06, 0.05], 0.25, 0.2); d.set(HIDDEN); await tween(0.2, k => { M.nuno.forEach(h => { h.rotation.x = -1.62 * (1 - k); }); w.rotation.y += 0.3; }); await tween(0.3, k => { w.position.x = d.root.position.x = 0.52 + k * 2; }, ease.in); d.root.visible = false; } },
  // こうのとりが、布に包んで配達してくる（布の上から 顔が出ている）
  こうのとり: { place: 'soto', async in() {
    const d = full([2.4, 2.6, 0.75], 0.95, [0, 0, 0], HIDDEN); M.tori.visible = M.nn.visible = true; M.nnb.scale.set(1, 1, 1); M.himo.visible = true; glide([0.15, 2.1, 4.6], [0.15, 1.85, 0], 0.35).catch(() => {}); audio.play('whoosh'); await tween(0.75, k => { const x = 2.4 - k * 2.3, y = 2.6 - k * 2.35 - Math.sin(k * PI) * 0.15; hang(x, y, 0.75); d.root.position.set(x, y + 0.12, 0.75); d.root.rotation.z = M.nn.rotation.z = Math.sin(k * 9) * 0.1; }, ease.out); d.root.rotation.z = M.nn.rotation.z = 0; audio.play('chime', { volume: 0.5 });
    await tween(0.14, k => { hang(0.1, 0.25 * (1 - k), 0.75); d.root.position.y = 0.37 * (1 - k); }, ease.in); shake(0.6); M.himo.visible = false; tween(0.6, k => { M.tori.position.set(0.32 + k * 2.4, 1.85 + k * 2.6, 0.75); }, ease.in).then(() => { M.tori.visible = false; }).catch(() => {}); audio.play('envelope'); puff([0.1, 0.6, 1.1], 8, 1.1); await tween(0.22, k => { M.nnb.scale.set(1 + k * 0.7, 1 - k * 0.97, 1 + k * 0.7); }, ease.out); glide([0.08, 1.6, 3.7], [0.08, 1.2, 0], 0.25).catch(() => {}); return settle(d);
  }, async out() { const d = sen(); d.stick.visible = false; d.set(HIDDEN); audio.play('envelope'); await tween(0.2, k => { M.nnb.scale.set(1.7 - k * 0.7, 0.03 + k * 0.97, 1.7 - k * 0.7); }); M.himo.visible = M.tori.visible = true; await tween(0.2, k => { M.tori.position.set(0.32 + (1 - k) * 1.5, 1.85 + (1 - k) * 1.5, 0.75); }); audio.play('whoosh'); await tween(0.4, k => { const x = 0.1 - k * 2.8, y = k * 3; hang(x, y, 0.75); d.root.position.set(x, y + 0.1, 0.75); }, ease.in); d.root.visible = M.tori.visible = M.nn.visible = false; } },
  // 届いたプレゼントの箱が開いて、ばねで とび出す
  びっくり箱: { place: 'soto', async in() {
    const h = M.hako, d = full([-1.45, 0.08, 0.35], 0.92, [0, 0, 0], HIDDEN); d.root.scale.set(0.92, 0.48, 0.92); glide([-0.15, 1.75, 4.1], [-0.15, 1.45, 0], 0.3).catch(() => {}); for (let i = 0; i < 3; i++) { audio.play('step'); shake(0.25); const x = -1.45 + i * 0.28; await tween(0.13, k => { h.position.x = d.root.position.x = x + k * 0.28; h.position.y = Math.sin(k * PI) * 0.14; d.root.position.y = h.position.y + 0.08; }, ease.lin); } h.position.y = 0;
    const X = h.position.x; audio.play('fate', { volume: 0.5 }); await wait(0.12); audio.play('boing'); audio.play('launch', { volume: 0.4 }); M.bane.visible = true; await tween(0.26, k => { M.futa.rotation.x = -k * 1.95; const y = 0.1 + k * 1.15; M.bane.scale.y = Math.max(0.05, k * 1.25); d.root.position.set(X, y, 0.35); d.root.scale.set(0.92, 0.48 + k * 0.52, 0.92); }, ease.out); debris([X, 1.2, 0.5], 10, 5, PASTEL, 0.4); shake(0.8); await tween(0.42, k => { const a = Math.sin(k * 14) * 0.25 * (1 - k); d.root.rotation.z = a; d.root.position.x = X - a * 0.9; M.bane.rotation.z = a; M.bane.scale.y = 1.25 + Math.sin(k * 20) * 0.12 * (1 - k); d.root.position.y = M.bane.scale.y; }, ease.lin); d.root.rotation.z = M.bane.rotation.z = 0; glide([0.05, 1.6, 3.7], [0.05, 1.2, 0], 0.25).catch(() => {}); await jump(d.root, [0.12, 0, 0.95], 0.28, 0.3); return settle(d);
  }, async out() { const d = sen(), h = M.hako, X = h.position.x; d.stick.visible = false; audio.play('whoosh'); await jump(d.root, [X, 1.2, 0.35], 0.24, 0.5); await tween(0.16, k => { d.root.position.y = 1.2 - k * 1.1; d.root.scale.set(0.92, 1 - k * 0.52, 0.92); M.bane.scale.y = 1.2 - k * 1.15; M.futa.rotation.x = -1.95 * (1 - k); }, ease.in); audio.play('step'); shake(0.4); d.root.visible = M.bane.visible = false; } },
  // 特大のモビールにつかまって、回りながら下りてくる
  モビール: { place: 'ima', async in() {
    const m = M.mobi, d = full([0.5, 4.2, 0.7], 0.98, [0, 0, 0], { hide: 1, lx: -3.0, rx: -3.0, le: 0, re: 0, lz: -0.12, rz: 0.12 }); m.visible = true; audio.play('twinkle'); audio.play('bell', { volume: 0.4 }); glide([0.25, 1.95, 4.5], [0.25, 1.85, -0.2], 0.35).catch(() => {}); const at = (y, a) => { m.position.set(0.5, y + 2.06, 0.7); d.root.position.set(0.5, y, 0.7); m.rotation.y = d.root.rotation.y = a; }; await tween(1.0, k => at(4.2 - k * 4.0, (1 - k) * -12.57), ease.lin); d.root.rotation.y = 0; glide([0.2, 1.7, 3.9], [0.2, 1.25, 0], 0.25).catch(() => {}); d.set({ lk: 0.3, rk: -0.2 }); await tween(0.1, k => { d.root.position.y = 0.2 * (1 - k); }); settle(d); tween(0.4, k => { m.position.y = 2.26 + k * 0.75; m.rotation.y = k * 3; }).catch(() => {}); return d;
  }, async out() { const d = sen(), m = M.mobi; d.stick.visible = false; d.set({ lx: -3.0, rx: -3.0, le: 0, re: 0 }); await tween(0.14, k => { m.position.y = 3.01 - k * 0.95; d.root.position.x += (0.5 - d.root.position.x) * k; }); audio.play('whoosh'); await tween(0.5, k => { m.position.y = 2.06 + k * 4.5; d.root.position.y = k * 4.5; m.rotation.y = d.root.rotation.y = k * 9; }, ease.in); d.root.visible = m.visible = false; } },
  // ソファに ならんだ ぬいぐるみの、布をかぶった1つが 講師
  ぬいぐるみの列: { place: 'ima', async in() {
    const s = M.sofa; M.ma.root.visible = false; audio.play('slide'); glide([0.45, 1.55, 3.7], [0.5, 1.15, -0.2], 0.35).catch(() => {}); const d = full([0, 0, 0], 0.82, [0, -0.25, 0], { ...HIDDEN, lk: -1.5, rk: -1.5 }); const tie = () => { s.updateMatrixWorld(true); const v = s.localToWorld(new V3(0.26, 0.05, 0.06)); d.root.position.copy(v); }; d.root.visible = false; await tween(0.35, k => { s.position.x = 2.25 - k * 1.45; s.position.z = -0.95 + k * 0.75; tie(); }, ease.out); M.pa.root.visible = false;
    for (const q of [M.nui[0], M.nui[1], M.nui[2]]) { audio.play('boing', { volume: 0.4 }); await tween(0.13, k => { q.position.y = q.y0 + Math.sin(k * PI) * 0.28; }, ease.lin); } audio.play('fate', { volume: 0.5 }); await tween(0.14, k => { M.kabu.position.y = 0.47 + Math.sin(k * PI) * 0.12; }); d.root.visible = true; tie(); audio.play('envelope'); await tween(0.24, k => { M.kabu.position.y = 0.47 + k * 1.1; M.kabu.position.z = 0.06 - k * 0.5; M.kabu.scale.set(1, 1 - k * 0.7, 1); }, ease.out); M.kabu.visible = false; puff([0.95, 1.2, 0.3], 6, 0.8); await wait(0.1); d.set({ lk: 0, rk: 0 }); await jump(d.root, [0.35, 0, 1.05], 0.28, 0.4, [0, 0, 0]); return settle(d);
  }, async out() { const d = sen(), s = M.sofa; d.stick.visible = false; audio.play('whoosh'); d.root.scale.setScalar(0.82); d.set({ ...HIDDEN, lk: -1.5, rk: -1.5 }); const v = s.localToWorld(new V3(0.26, 0.05, 0.06)); await jump(d.root, v.toArray(), 0.26, 0.5, [0, -0.25, 0]); M.kabu.visible = true; await tween(0.16, k => { M.kabu.position.set(0.26, 1.57 - k * 1.1, 0.06); M.kabu.scale.y = 0.3 + k * 0.7; }); d.root.visible = false; await tween(0.3, k => { s.position.x = 0.8 + k * 1.9; }, ease.in); } },
};

// ================================================================ ぶっ飛び（どちらも、飛ぶのは大人の自分だけ）
const meAt = (p, ry, pose, m = 'shock') => { const d = C.self; d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(0, ry, 0); d.root.scale.setScalar(1); d.mood = m; d.look = null; d.snappy = 25; d.rest(); d.set({ lk: 0, rk: 0, bow: 0, ...pose }, true); d.update(0.001); return d; };
/** 窓の中で見ている赤ちゃん（さくのついた いすごと） */
export function windowBaby(on = true) { if (!on) { M.isu.removeFromParent(); M.ima.add(M.isu); return; } M.soto.add(M.isu); M.isu.visible = true; M.isu.scale.setScalar(0.72); M.isu.position.set(1.17, 0.62, -0.62); }
export const BLASTS = {
  // こうのとりに、まちがえて包まれて、知らない家へ 配達される
  async 配達() {
    only('soto'); reset('soto'); hush(); lights('day'); windowBaby(); cut([0.35, 1.95, 4.6], [0.35, 1.65, 0]); const d = meAt([0.1, 0, 0.75], 0, { lx: 0, rx: 0, lz: 0, rz: 0, le: 0, re: 0 }); d.look = M.tori; M.tori.visible = true; audio.play('whoosh'); say(d, 'え？ え？'); await tween(0.5, k => { M.tori.position.set(2.6 - k * 2.28, 3.4 - k * 1.55, 0.75); }, ease.out); hush(); M.nn.visible = true; M.himo.visible = false; M.nn.position.set(0.1, 0, 0.75); audio.play('envelope'); await tween(0.25, k => { M.nnb.scale.set(1.7 - k * 0.7, 0.03 + k * 0.97, 1.7 - k * 0.7); }); M.himo.visible = true; audio.play('bag'); shake(0.4); say(() => M.tori.position.clone().add(new V3(0.6, 0.95, 0)), 'お届け物で〜す'); await wait(0.6); babu().catch(() => {}); await wait(0.5); hush();
    audio.play('launch'); await tween(0.45, k => { const y = k * k * 4; hang(0.1 - k * 0.8, y, 0.75); d.root.position.set(0.1 - k * 0.8, y + 0.1, 0.75); }, ease.lin); flash('#fff', 0.6); windowBaby(false); only('michi'); reset('michi'); d.root.visible = M.tori.visible = M.nn.visible = true; d.set({ lx: 0, rx: 0, lz: 0, rz: 0, le: 0, re: 0, lk: 0, rk: 0 }, true); audio.setTempo(1.5); audio.bgm('cancan'); let n = 0; await tween(1.9, k => { const x = 11 - k * 22, y = 3.3 + Math.sin(k * 17) * 0.45; hang(x, y, 0.6); d.root.position.set(x, y + 0.1, 0.6); d.root.rotation.z = M.nn.rotation.z = Math.sin(k * 14) * 0.22; view.pos.set(x + 0.5, 4.3, 9.5); view.look.set(x + 0.4, 3.7, 0); if (k > n * 0.2) { n++; audio.play('whoosh', { volume: 0.3 }); } }, ease.lin);
    flash('#1a1410', 1); only('soto'); reset('soto'); M.fuda.visible = false; M.fuda2.visible = true; M.hako.visible = false; cut([0.05, 1.7, 4.0], [0.05, 1.35, 0]); d.root.visible = M.nn.visible = true; M.himo.visible = false; d.root.rotation.z = M.nn.rotation.z = 0; M.nn.position.set(0.35, 0, 1.0); d.root.position.set(0.35, 0.1, 1.0); M.nnb.scale.set(1, 1, 1); audio.setTempo(1); audio.play('chime'); d.look = view.pos; await wait(0.35); const h = put(M.haru, [-0.05, 0, -0.75], 0, 'glare'); await openDoor(); await move(h.root, { p: [-0.4, 0, 0.25] }, 0.25); h.look = d.head; say(h, '……大きく なったなあ'); await wait(1.0); hush(); audio.play('twinkle'); h.mood = 'happy'; h.set({ lx: -1.4, rx: -1.4, lz: 0.4, rz: -0.4 }); audio.bgm('polite'); glide([0.05, 1.75, 4.7], [0.05, 1.3, 0], 0.35).catch(() => {}); await tween(0.35, k => { h.root.position.x = -0.4 + k * 0.5; const x = 0.35 + k * 0.45, y = k * 0.7, z = 1.0 - k * 0.1; M.nn.position.set(x, y, z); d.root.position.set(x - 0.1 * k, y + 0.1 * (1 - k), z); M.nn.rotation.z = d.root.rotation.z = k * 1.25; }); d.look = view.pos; await wait(0.3); say(h, 'ねんねん、ころり〜'); await tween(1.9, k => { const a = 1.25 + Math.sin(k * 12) * 0.1; M.nn.rotation.z = d.root.rotation.z = a; h.set({ lean: Math.sin(k * 12) * 0.12 }); }, ease.lin); hush(); M.nn.visible = M.tori.visible = false; M.nn.rotation.z = 0;
  },
  // 親せき2人の、特大ガラガラで 打たれる
  async ガラガラ() {
    only('soto'); reset('soto'); hush(); lights('day'); windowBaby(); M.hako.visible = false; cut([0.25, 2.0, 5.4], [0.2, 1.6, 0]); const d = meAt([0.45, 0, 1.0], 0, {}), a = put(M.oji, [-0.75, 0, 0.75], 0.7, 'happy', { lx: -1.4, rx: -1.4 }), b = put(M.oba, [-1.25, 0, 0.55], 0.7, 'happy', { lx: -1.4, rx: -1.4 }), r = M.gara; d.look = view.pos; r.visible = true; r.position.set(-0.72, 0.95, 1.2); r.rotation.set(0, 0, 0.55); say(a, 'ほ〜ら、いい音だぞ！'); audio.play('bell'); for (let i = 0; i < 4; i++) { audio.play('chopsticks'); await tween(0.15, k => { r.rotation.z = 0.55 + Math.sin(k * PI * 2) * 0.22; a.set({ lean: Math.sin(k * PI * 2) * 0.1 }); }); } hush(); say(b, 'せ〜の！'); d.look = r; await tween(0.4, k => { r.rotation.z = 0.55 + k * 1.1; a.set({ twist: k * 0.7 }); b.set({ twist: k * 0.7 }); }, ease.out); await wait(0.15); hush(); audio.play('whoosh'); await tween(0.13, k => { r.rotation.z = 1.65 - k * 2.6; a.set({ twist: 0.7 - k * 1.4 }); b.set({ twist: 0.7 - k * 1.4 }); }, ease.in); audio.play('crash'); audio.play('bell'); shake(1.5); flash('#fff', 0.8); a.mood = b.mood = 'shock'; const w = r.rotation.z; tween(0.5, k => { r.rotation.z = w - Math.sin(k * 9) * 0.12 * (1 - k); }).catch(() => {}); babu().catch(() => {}); a.look = b.look = d.root;
    await flyStar([0.6, 0.6, 1.0], [5, 15, -24], { arc: 2, big: 1.6, sec: 2.0 }); hush(); r.visible = a.root.visible = b.root.visible = false; flash('#1a1410', 0.8); M.bb.h.rotation.set(0, 0, 0); cut([1.17, 1.75, 2.0], [1.17, 1.4, -0.6]); await wait(0.3); await babu(); await wait(0.5); hush(); windowBaby(false); M.gara.visible = false;
  },
};
void LEAF; void debris;
