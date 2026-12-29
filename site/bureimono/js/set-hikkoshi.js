// 引っ越しの場所：前の家とトラック、3階建てアパートの断面図、ご近所のドアの前、道。人物、講師の登場、ぶっ飛び
import { THREE, G, part, group, bake, flat, canvasTex } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { C, full, jump, land, debris, puff, flyStar, only, pop, run, STAND, lights } from './stage.js';
import { flash, hush, say } from './ui.js';

export const M = {};
const PI = Math.PI, V3 = THREE.Vector3;
export const COL = { WHITE: 0xfffdf6, WOOD: 0xd9a066, DARK: 0x2b3244, SKY: 0x9fdcf5, RED: 0xe0343a, YEL: 0xffd21f, PINK: 0xf7a8bf, LEAF: 0x4fa04a, NAVY: 0x34507a, SILVER: 0xdde2e8, STEEL: 0x9fb0c0, ORANGE: 0xf08a2a, MINT: 0x9fd8c4, CARD: 0xcf9f62, TAPE: 0xf0dcae };
const { WHITE, WOOD, DARK, SKY, RED, YEL, PINK, LEAF, NAVY, SILVER, STEEL, ORANGE, MINT, CARD, TAPE } = COL;
const plane = (w, h) => new THREE.PlaneGeometry(w, h);
export const text = (s, w, h, bg, fg, px) => canvasTex(w, h, c => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${px}px "Dela","Zen",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; s.split('\n').forEach((t, i, L) => c.fillText(t, w / 2, h / 2 + (i - (L.length - 1) / 2) * px * 1.2)); });
export const card = (parent, w, h, t, p, r) => part(parent, plane(w, h), flat(0xffffff, { map: t }), { p, r, line: 0 });
export function board(parent, w, h, t, p, r, back = DARK) { const g = group(parent, p, r); part(g, G.box(w + 0.05, h + 0.05, 0.03), back, { p: [0, 0, -0.02] }); card(g, w, h, t, [0, 0, 0.002]); return g; }
/** 荷物の箱（底が y=0） */
export function hako(parent, w = 0.46, h = 0.36, d = 0.4, p = [0, 0, 0], r) { const g = group(parent, p, r); part(g, G.box(w, h, d), CARD, { p: [0, h / 2, 0] }); part(g, G.box(0.08, h + 0.012, d + 0.012), TAPE, { p: [0, h / 2, 0], line: 0 }); part(g, G.box(w * 0.3, h * 0.3, 0.01), WHITE, { p: [w * 0.26, h * 0.35, d / 2 + 0.006], line: 0 }); return g; }

// ---------------------------------------------------------------- 寸法
export const FX = [-2.5, 0, 2.5], FY = [0, 2.5, 5], TOP = 7.5;
export const DWIDE = [[0, 4.6, 15], [0, 3.7, 0]], DROOM = [[0, 3.95, 5.4], [0, 3.7, 0]], DTWO = [[0, 3.3, 8.6], [0, 2.75, 0]];
export const MHOME = [[0, 1.6, 3.7], [0, 1.25, -1]], RHOME = [[0.08, 1.5, 3.0], [0.08, 1.25, -0.2]];
const TZ = -2.7; // トラックのうしろの面

// ---------------------------------------------------------------- 人物
const spiky = (h, c) => { part(h, G.dome(0.285, 20, 0.5), c, { p: [0, 0.04, -0.04], r: [-0.4, 0, 0] }); for (let i = 0; i < 9; i++) { const a = i / 8 * PI; part(h, G.cone(0.07, 0.15, 7), c, { p: [Math.cos(a) * 0.26, 0.1 + Math.sin(a) * 0.22, -0.04], r: [0, 0, a - PI / 2] }); } };
const afro = (h, c) => { part(h, G.sphere(0.42, 20), c, { p: [0, 0.2, -0.12] }); for (let i = 0; i < 9; i++) { const a = -0.2 + i / 8 * (PI + 0.4); part(h, G.sphere(0.13, 10), c, { p: [Math.cos(a) * 0.4, 0.2 + Math.sin(a) * 0.36, -0.06] }); } part(h, G.torus(0.285, 0.035), YEL, { p: [0, 0.1, 0.0], r: [PI / 2 - 0.2, 0, 0], line: 0.6 }); };
const cap = c0 => (h, c) => { part(h, G.dome(0.29, 20, 0.5), c, { p: [0, 0.0, -0.04], r: [-0.5, 0, 0] }); part(h, G.dome(0.3, 20, 0.5), c0, { p: [0, 0.08, -0.01], r: [-0.12, 0, 0] }); part(h, G.cyl(0.2, 0.2, 0.03, 18), c0, { p: [0, 0.12, 0.24], s: [1, 1, 0.8] }); };
const mus = (d, c) => { for (const s of [-1, 1]) part(d.head, G.cap(0.03, 0.09, 8), c, { p: [s * 0.06, -0.085, 0.262], r: [0, 0, PI / 2 + s * 0.3], line: 0.4 }); };
const apron = (d, c, m) => { part(d.body, G.round(0.34, 0.42, 0.03, 0.08), c, { p: [0, 0.2, 0.225], r: [-0.08, 0, 0] }); for (const s of [-1, 1]) part(d.body, G.sphere(0.05, 10), m, { p: [s * 0.035, 0.25, 0.25], s: [1, 1, 0.4], line: 0.5 }); part(d.body, G.cone(0.075, 0.11, 10), m, { p: [0, 0.18, 0.25], r: [PI, 0, 0], s: [1, 1, 0.4], line: 0.5 }); };
export const LOOKS = {
  big: { square: true, scale: 1.22, skin: 0xd9a07a, top: 0x4a5a6a, bottom: DARK, hairColor: 0x2a2422, brow: 2.4, hair: spiky, extra: d => { apron(d, PINK, RED); part(d.head, G.cap(0.008, 0.12, 6), 0x9a5a4a, { p: [0.15, -0.02, 0.24], r: [0, 0, 0.5], line: 0 }); } },
  gran: { scale: 0.86, top: 0x8a6ab8, bottom: 0x5a4a7a, hairColor: 0xf0eeea, browColor: 0xd0ccc6, hair: P.hair.bun, extra: d => { for (const s of [-1, 1]) part(d.body, G.round(0.12, 0.42, 0.04, 0.03), 0xc8a8e8, { p: [s * 0.1, 0.24, 0.215], r: [-0.1, s * 0.3, 0] }); } },
  odo: { top: 0x2fd0b0, bottom: 0xf0509a, hairColor: 0x5a2a1c, hair: afro, shoes: YEL, extra: d => { part(d.body, G.torus(0.27, 0.035), YEL, { p: [0, 0.08, 0], r: [PI / 2, 0, 0], s: [1, 0.85, 1], line: 0.6 }); for (const a of d.arms) part(a.el, G.torus(0.08, 0.03), YEL, { p: [0, -0.18, 0], r: [PI / 2, 0, 0], line: 0.5 }); } },
  kiki: { top: 0xc8a870, bottom: 0x6a5038, hairColor: 0x3a3030, hair: (h, c) => { part(h, G.dome(0.287, 20, 0.5), c, { p: [0, -0.02, -0.05], r: [-0.6, 0, 0] }); part(h, G.cyl(0.4, 0.42, 0.03, 24), 0x8a6a3a, { p: [0, 0.14, 0] }); part(h, G.dome(0.27, 18, 0.5), 0x8a6a3a, { p: [0, 0.14, 0] }); part(h, G.cyl(0.275, 0.28, 0.06, 20), DARK, { p: [0, 0.18, 0], line: 0 }); }, extra: d => { mus(d, 0x3a3030); for (const s of [-1, 1]) part(d.body, G.round(0.13, 0.24, 0.04, 0.03), 0xb08a50, { p: [s * 0.1, 0.44, 0.17], r: [-0.2, s * 0.5, s * -0.3] }); part(d.body, G.box(0.5, 0.06, 0.44), 0x8a6a3a, { p: [0, 0.14, 0], line: 0.6 }); } },
  kanri: { top: 0x6a8a5a, bottom: 0x4a5a40, hairColor: 0xd8d4ce, browColor: 0xb8b4ae, hair: cap(0x4a6a3a), extra: d => { part(d.head, G.sphere(0.12, 12), 0xf0eeea, { p: [0, -0.2, 0.17], s: [1.2, 0.9, 0.7] }); part(d.body, G.round(0.14, 0.08, 0.02, 0.01), YEL, { p: [0.1, 0.4, 0.2], r: [-0.14, 0, 0], line: 0.5 }); } },
  haku: { square: true, scale: 1.05, skin: 0xe0a47a, top: 0x2a6ad0, bottom: 0x1f4a9a, hairColor: 0x2a2422, brow: 2.0, hair: (h, c) => { part(h, G.round(0.54, 0.16, 0.5, 0.06), c, { p: [0, 0.14, -0.05] }); part(h, G.round(0.6, 0.2, 0.56, 0.09), RED, { p: [0, 0.27, -0.01] }); part(h, G.round(0.5, 0.05, 0.3, 0.02), RED, { p: [0, 0.2, 0.36] }); part(h, G.sphere(0.07, 10), WHITE, { p: [0, 0.29, 0.27], s: [1, 1, 0.4], line: 0.5 }); }, extra: d => { part(d.body, G.torus(0.13, 0.05), WHITE, { p: [0, 0.6, 0.02], r: [PI / 2, 0, 0], line: 0.7 }); for (const a of d.arms) part(a.sh, G.sphere(0.115, 12), 0xe0a47a, { p: [0, -0.14, 0.01] }); } },
  oku: { top: 0x3f8f86, bottom: 0x7a5a8a, hairColor: 0x7a4a32, hair: P.hair.perm, extra: d => apron(d, WHITE, ORANGE) },
};
const NAMES = Object.keys(LOOKS);
function people(root) {
  M.ppl = group(root); for (const k of NAMES) { M[k] = addDoll(P.doll(LOOKS[k]), M.ppl); M[k].root.visible = false; M[k].s0 = LOOKS[k].scale ?? 1; }
  // よく聞こえる耳（大きくなる）
  M.ears = [-1, 1].map(s => { const e = group(M.gran.head, [s * 0.25, 0.0, 0.02], [0, s * 0.3, 0]); part(e, G.sphere(0.13, 16), 0xf3c4a0, { p: [s * 0.09, 0.03, 0], s: [0.8, 1.15, 0.35] }); part(e, G.sphere(0.075, 12), 0xe09a78, { p: [s * 0.09, 0.03, 0.035], s: [0.75, 1.1, 0.25], line: 0 }); return bake(e); });
  // 虫めがね
  M.mush = group(M.kiki.arms[1].hand, [0, -0.1, 0.05]); part(M.mush, G.cap(0.02, 0.14, 6), 0x7a4326, { p: [0, -0.06, 0] }); part(M.mush, G.torus(0.11, 0.022), YEL, { p: [0, -0.26, 0] }); part(M.mush, G.cyl(0.1, 0.1, 0.012, 18), 0xd8f4ff, { p: [0, -0.26, 0], r: [PI / 2, 0, 0], line: 0 }); bake(M.mush);
}
export const ears = k => M.ears.forEach(e => e.scale.setScalar(k));
/** 動かない人（むれ用）。1つの形にまとめる */
export function stub(o, pose = {}, m = 'happy') { const d = P.doll({ ...o, keep: true }), out = []; d.rest(); d.set(pose, true); d.mood = m; for (let i = 0; i < 12; i++) d.update(0.1); d.root.traverse(q => { q.userData = { ...q.userData, live: false }; if (!q.visible) out.push(q); }); out.forEach(q => q.removeFromParent()); return bake(d.root); }
/** 人を置く */
export const put = (d, p, ry = 0, m = 'calm', pose = {}, s = 1) => { d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(0, ry, 0); d.root.scale.setScalar(s * (d.s0 ?? 1)); d.mood = m; d.look = null; d.snappy = 11; d.rest(); d.set({ bow: 0, tilt: 0, nod: 0, twist: 0, lean: 0, turn: 0, lk: 0, rk: 0, ...pose }, true); d.update(0.001); return d; };
const SIT = { lk: -1.5, rk: -1.5, lx: -0.8, rx: -0.8, le: -0.9, re: -0.9 };
export function seat(place) {
  M.at = place; for (const k of NAMES) { M[k].root.visible = false; } ears(1);
  if (place === 'mae') { put(M.haku, [-0.62, 0, -0.5], 0.2, 'happy'); put(M.oku, [1.05, 0, -1.5], -0.5, 'happy'); }
  if (place === 'dan') { put(M.big, [-2.5, 2.5, 0.1], 0.2, 'calm', { lx: -0.9, rx: -0.9, le: -1.1, re: -1.1 }); put(M.gran, [-0.45, -0.5, 0.2], 0.25, 'calm', SIT); put(M.odo, [0, 5, 0.1], 0, 'happy'); put(M.kiki, [2.5, 2.5, 0.1], -0.3, 'calm', { rx: -1.3, re: -0.6 }); put(M.kanri, [-2.35, 0, 0.1], 0.2, 'happy'); }
}
/** 上の階の人は、いつもおどっている */
let dt0 = 0; const dance = dt => { if (M.at !== 'dan' || M.still || !M.odo.root.visible) return; dt0 += dt; const a = Math.sin(dt0 * 7); M.odo.set({ lx: -1.6 + a * 1.1, rx: -1.6 - a * 1.1, lz: -0.6, rz: 0.6, lk: a * 0.5, rk: -a * 0.5, tilt: a * 0.2 }); M.odo.root.position.y = 5 + Math.abs(Math.sin(dt0 * 7)) * 0.12; };

// ---------------------------------------------------------------- トラック
function truck(g, o = {}) {
  const W = 2.2, H = 2.35, L = 3.6, B = 0.72; // うしろの面が z=0、前が -z
  part(g, G.box(W, 0.12, L), STEEL, { p: [0, B - 0.06, -L / 2] }); for (const s of [-1, 1]) part(g, G.box(0.08, H, L), 0xf6f2e4, { p: [s * (W / 2 - 0.04), B + H / 2, -L / 2] }); part(g, G.box(W, 0.08, L), 0xf6f2e4, { p: [0, B + H, -L / 2] }); part(g, G.box(W, H, 0.08), 0x8a7a5a, { p: [0, B + H / 2, -L + 0.04] });
  for (const s of [-1, 1]) { part(g, G.box(0.02, 0.4, L * 0.96), RED, { p: [s * (W / 2 + 0.005), B + 0.55, -L / 2], line: 0 }); part(g, G.box(0.02, 0.14, L * 0.96), YEL, { p: [s * (W / 2 + 0.005), B + 0.95, -L / 2], line: 0 }); for (const z of [-0.8, -3.0, -4.35]) { part(g, G.cyl(0.38, 0.38, 0.26, 20), DARK, { p: [s * 0.86, 0.38, z], r: [0, 0, PI / 2] }); part(g, G.cyl(0.18, 0.18, 0.28, 12), SILVER, { p: [s * 0.86, 0.38, z], r: [0, 0, PI / 2], line: 0.5 }); } part(g, G.box(0.24, 0.1, 0.04), 0xff5a3a, { p: [s * 0.88, B - 0.14, 0.02] }); }
  part(g, G.round(2.05, 1.7, 1.25, 0.2), RED, { p: [0, 1.28, -4.45] }); part(g, G.box(1.8, 0.62, 0.05), 0xbfeaff, { p: [0, 1.62, -5.09] }); for (const s of [-1, 1]) { part(g, G.box(0.04, 0.55, 0.62), 0xbfeaff, { p: [s * 1.03, 1.6, -4.5] }); part(g, G.sphere(0.12, 12), YEL, { p: [s * 0.75, 0.75, -5.08], s: [1, 1, 0.5] }); }
  if (!o.empty) { let n = 0; for (const [x, y, z, w, h] of [[-0.72, 0, -1.9, 0.7, 0.6], [0.02, 0, -2.0, 0.72, 0.7], [0.74, 0, -1.9, 0.66, 0.55], [-0.68, 0.6, -2.0, 0.66, 0.55], [0.05, 0.7, -2.1, 0.62, 0.5], [0.74, 0.55, -2.0, 0.62, 0.6], [-0.66, 1.15, -2.1, 0.6, 0.5], [0.1, 1.2, -2.2, 0.6, 0.55]]) hako(g, w, h, 0.6, [x, B + y, z], [0, (n++ % 3 - 1) * 0.06, 0]); }
}
const signA = () => text('ひっこし', 400, 110, '#e0343a', '#fff6d8', 84);

// ---------------------------------------------------------------- 前の家（とトラック）
function buildMae(root) {
  const g = M.mae = group(root), st = group(g);
  part(st, G.box(26, 0.1, 9), 0xb4bac4, { p: [0, -0.05, 0.6], line: 0 }); part(st, G.box(40, 0.1, 26), 0x9fd08a, { p: [0, -0.06, -16.5], line: 0 }); for (let i = 0; i < 5; i++) part(st, G.box(0.9, 0.012, 0.12), WHITE, { p: [-4 + i * 2, 0.006, 1.7], line: 0 });
  // 前の家と、おとなりの家
  for (const [x, c, rf, w] of [[-3.1, 0xffe3b0, 0xc8663a, 3], [3.6, 0xcfe6d8, 0x5a7a9a, 3]]) { part(st, G.box(w, 2.5, 2.6), c, { p: [x, 1.25, -5.4] }); part(st, G.cone(2.4, 1.3, 4), rf, { p: [x, 3.15, -5.4], r: [0, PI / 4, 0] }); part(st, G.box(0.7, 0.7, 0.06), 0x9fdcf5, { p: [x + (x < 0 ? 0.8 : -0.8), 1.5, -4.08] }); part(st, G.box(0.66, 1.6, 0.06), 0x9a5b32, { p: [x + (x < 0 ? -0.5 : 0.5), 0.8, -4.08] }); }
  for (let i = 0; i < 6; i++) part(st, G.sphere(0.42, 12), LEAF, { p: [i < 3 ? -4.3 + i * 0.75 : 2.6 + (i - 3) * 0.75, 0.3, -3.8], s: [1, 0.9, 0.8] }); for (let i = 0; i < 8; i++) { const x = -9 + i * 2.6; part(st, G.sphere(1.5, 12), 0x7ac06a, { p: [x, 0.7, -13 - (i % 2) * 2], s: [1.2, 1.3, 0.7] }); } for (let i = 0; i < 4; i++) part(st, G.sphere(0.8, 12), 0xffffff, { p: [-5 + i * 3.4, 6.6 + (i % 2) * 0.8, -20], s: [1.7, 0.7, 0.4], line: 0.6 });
  const t = group(st, [0.3, 0, TZ]); truck(t); bake(st);
  card(g, 1.6, 0.36, signA(), [0.3, 3.27, TZ + 0.02]);
  // 荷台の幕（上から下がる）と、上げ下げする台
  M.maku = group(g, [0.3, 3.03, TZ + 0.03]); { const q = group(M.maku); for (let i = 0; i < 7; i++) part(q, G.box(0.3, 2.28, 0.05), i % 2 ? 0xf6f2e4 : 0x2a6ad0, { p: [-0.9 + i * 0.3, -1.14, 0], line: 0.7 }); bake(q); } M.gate = group(g, [0.3, 0.68, TZ + 0.5]); part(M.gate, G.box(2.1, 0.07, 0.95), STEEL, {}); part(M.gate, G.box(2.1, 0.09, 0.08), YEL, { p: [0, 0, 0.45] }); bake(M.gate);
  // 電柱（切れる）
  M.pole = [0, 1].map(i => { const q = group(g, [-1.42, 0, -1.9]); if (i) { part(q, G.cyl(0.11, 0.12, 2.9, 12), 0xb0a698, { p: [0, 2.75, 0] }); part(q, G.box(1.0, 0.09, 0.1), 0x6a5a4a, { p: [0, 3.8, 0] }); part(q, G.cyl(0.18, 0.18, 0.44, 12), STEEL, { p: [0.24, 3.3, 0.05] }); } else part(q, G.cyl(0.12, 0.14, 1.3, 12), 0xb0a698, { p: [0, 0.65, 0] }); return bake(q); });
  // 冷蔵庫（中は、棚を外してある）
  const f = M.fridge = group(g, [0.15, 0, 0]), fs = group(f); part(fs, G.box(1.06, 2.16, 0.08), 0xcfe8e0, { p: [0, 1.12, -0.42] }); for (const s of [-1, 1]) part(fs, G.box(0.08, 2.16, 0.86), MINT, { p: [s * 0.53, 1.12, 0] }); part(fs, G.box(1.14, 0.08, 0.86), MINT, { p: [0, 2.2, 0] }); part(fs, G.box(1.14, 0.12, 0.86), MINT, { p: [0, 0.06, 0] }); part(fs, G.box(0.96, 2.0, 0.02), 0xf4fcff, { p: [0, 1.12, -0.36], line: 0 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) part(fs, G.box(0.03, 0.03, 0.6), STEEL, { p: [s * 0.47, 0.5 + i * 0.4, 0], line: 0 }); part(fs, G.box(0.05, 1.3, 0.5), 0xbfe0f0, { p: [-0.6, 1.0, 0] }); for (let i = 0; i < 3; i++) part(fs, G.box(0.055, 1.32, 0.04), STEEL, { p: [-0.605, 1.0, -0.15 + i * 0.15], line: 0 }); bake(fs);
  M.fdoor = group(f, [0.57, 0, 0.44]); part(M.fdoor, G.round(1.12, 2.14, 0.09, 0.05), MINT, { p: [-0.56, 1.13, 0.03] }); part(M.fdoor, G.cap(0.025, 0.6, 8), SILVER, { p: [-0.98, 1.3, 0.12] }); part(M.fdoor, G.box(1.0, 0.03, 0.1), DARK, { p: [-0.56, 1.62, 0.03], line: 0 }); bake(M.fdoor); f.visible = false;
}

// ---------------------------------------------------------------- 断面図のアパート
const slab = (g, x, y, w = 2.5) => { part(g, G.box(w, 0.16, 2.5), 0xf2e6cc, { p: [x, y - 0.08, -0.1] }); part(g, G.box(w, 0.06, 0.02), 0xb88a5a, { p: [x, y - 0.03, 1.16], line: 0 }); };
const jag = (g, y) => { for (const s of [-1, 1]) { part(g, G.box(0.42, 0.16, 2.5), 0xf2e6cc, { p: [s * 1.04, y - 0.08, -0.1] }); for (let i = 0; i < 4; i++) part(g, G.box(0.2, 0.1, 0.3), [0xf2e6cc, 0xb88a5a][i % 2], { p: [s * (0.78 - (i % 2) * 0.05), y - 0.1, -0.9 + i * 0.55], r: [0.2, i, s * (0.4 + i * 0.1)] }); } };
function buildDan(root) {
  const g = M.dan = group(root), st = group(g), WALL = [[0xc8e0b8, 0xf6d8a8, 0xd8c8ec], [0xb8d4ee, 0xfff0c0, 0xf4c8b8], [0xf4d8e8, 0xb8ecdc, 0xd4e8a8]];
  part(st, G.box(60, 0.3, 24), 0x9fd08a, { p: [0, -0.32, -10.8], line: 0 }); part(st, G.box(60, 14, 0.3), 0xa8764a, { p: [0, -7.2, 1.3], line: 0 }); part(st, G.box(60, 0.16, 0.32), 0x7ac06a, { p: [0, -0.2, 1.31], line: 0 });
  for (let i = 0; i < 26; i++) part(st, G.sphere(0.12, 8), [0xd8b88a, 0x8a5a36][i % 2], { p: [-4.2 + (i * 1.37) % 8.4, -0.8 - (i * 0.71) % 5.2, 1.46], s: [1.6, 1, 0.3], line: 0.5 });
  FY.forEach((y, r) => FX.forEach((x, c) => {
    part(st, G.box(2.5, 2.5, 0.1), WALL[r][c], { p: [x, y + 1.25, -1.35], line: 0 }); part(st, G.box(2.4, 0.09, 0.03), WHITE, { p: [x, y + 0.045, -1.28], line: 0 });
    if (!(c === 1 && r)) slab(st, x, y); // まん中の 2階・3階の床は、こわれる
    part(st, G.box(0.62, 1.7, 0.05), [0x9a5b32, 0x7a8a9a, 0xb8804a][(r + c) % 3], { p: [x + 0.72, y + 0.85, -1.28] }); part(st, G.sphere(0.035, 8), YEL, { p: [x + 0.5, y + 0.82, -1.22], line: 0.5 });
    part(st, G.cyl(0.01, 0.01, 0.2, 6), DARK, { p: [x, y + 2.24, 0], line: 0 }); part(st, G.cone(0.2, 0.16, 14), [WHITE, YEL, PINK][(r * 2 + c) % 3], { p: [x, y + 2.1, 0] });
  }));
  for (const x of [-3.75, 3.75]) part(st, G.box(0.16, 7.66, 2.5), 0xe8925a, { p: [x, 3.75, -0.1] }); for (const r of [0, 2]) for (const x of [-1.25, 1.25]) part(st, G.box(0.12, 2.34, 2.5), 0xf2e6cc, { p: [x, FY[r] + 1.17, -0.1] });
  for (const x of [-2.5, 2.5]) slab(st, x, TOP);
  // 屋上：貯水タンク・手すり・アンテナ
  part(st, G.cyl(0.5, 0.5, 0.8, 18), 0xbfe0f0, { p: [-2.4, TOP + 0.62, -0.3] }); part(st, G.cone(0.54, 0.25, 18), STEEL, { p: [-2.4, TOP + 1.14, -0.3] }); for (const s of [-1, 1]) part(st, G.cyl(0.04, 0.04, 0.24, 6), DARK, { p: [-2.4 + s * 0.3, TOP + 0.1, 0] }); part(st, G.cyl(0.025, 0.025, 1.3, 6), DARK, { p: [2.7, TOP + 0.65, -0.3] }); for (let i = 0; i < 4; i++) part(st, G.cyl(0.015, 0.015, 0.7 - i * 0.12, 6), STEEL, { p: [2.7, TOP + 0.75 + i * 0.16, -0.3], r: [0, 0, PI / 2], line: 0.5 }); for (let i = 0; i < 9; i++) part(st, G.cyl(0.02, 0.02, 0.42, 6), WHITE, { p: [-3.7 + i * 0.925, TOP + 0.21, -1.2], line: 0.5 }); part(st, G.cyl(0.025, 0.025, 7.4, 6), WHITE, { p: [0, TOP + 0.42, -1.2], r: [0, 0, PI / 2], line: 0.5 });
  for (const [x, s] of [[-5.6, 1.3], [5.5, 1.1], [-7.6, 1], [7.6, 1.4]]) { part(st, G.cyl(0.16, 0.2, 1.6, 8), 0x9a5b32, { p: [x, 0.6, -2] }); for (const [a, b, r] of [[0, 2.0, 0.9], [-0.6, 1.5, 0.65], [0.6, 1.6, 0.7]]) part(st, G.sphere(r * s, 14), LEAF, { p: [x + a, b, -2] }); }
  // 3階左：本の人、3階右：サボテンとねこ、1階右：赤ちゃんの部屋、2階左：大男（ぬいぐるみ）、2階右：聞きこみの人
  const a = stub({ top: YEL, bottom: NAVY, hair: P.hair.bob, hairColor: 0x3a2a4a, glasses: DARK }, SIT, 'calm'); a.position.set(-2.7, 4.5, 0.2); g.add(a); for (let i = 0; i < 7; i++) part(st, G.box(0.36, 0.06, 0.28), [RED, SKY, LEAF, ORANGE][i % 4], { p: [-3.35 + (i % 2) * 0.03, 5.03 + i * 0.065, 0.3], r: [0, i * 0.2, 0], line: 0.6 }); part(st, G.box(0.42, 0.03, 0.3), WHITE, { p: [-2.7, 5.62, 0.62], r: [0.5, 0, 0], line: 0.7 });
  for (const [x, h] of [[1.8, 0.7], [2.3, 1.05], [2.75, 0.5]]) { part(st, G.cyl(0.17, 0.13, 0.24, 12), 0xc8663a, { p: [x, 5.12, 0.1] }); part(st, G.cap(0.12, h - 0.2, 12), LEAF, { p: [x, 5.22 + h / 2, 0.1] }); part(st, G.cap(0.06, 0.14, 8), LEAF, { p: [x + 0.17, 5.3 + h / 2, 0.1] }); part(st, G.sphere(0.05, 8), PINK, { p: [x, 5.3 + h, 0.1], line: 0.6 }); } part(st, G.sphere(0.2, 14), WHITE, { p: [3.25, 5.16, 0.3], s: [1.2, 0.8, 0.9] }); part(st, G.sphere(0.13, 14), WHITE, { p: [3.1, 5.36, 0.42] }); for (const s of [-1, 1]) { part(st, G.cone(0.05, 0.1, 6), ORANGE, { p: [3.1 + s * 0.08, 5.49, 0.42] }); part(st, G.sphere(0.018, 6), DARK, { p: [3.1 + s * 0.045, 5.38, 0.545], line: 0 }); }
  const b = stub({ top: MINT, bottom: 0x7a5a8a, hair: P.hair.perm, hairColor: 0x7a4a32 }, { lx: -1.1, rx: -1.1, le: -0.9, re: -0.9 }, 'happy'); b.position.set(2.3, 0, 0.1); g.add(b); part(st, G.cap(0.12, 0.2, 10), WHITE, { p: [2.3, 1.02, 0.52], r: [0, 0, PI / 2 - 0.2] }); part(st, G.sphere(0.1, 12), 0xffd3b0, { p: [2.13, 1.08, 0.56] }); part(st, G.box(0.7, 0.4, 0.4), WHITE, { p: [3.25, 0.4, -0.2] }); for (let i = 0; i < 5; i++) part(st, G.cyl(0.015, 0.015, 0.4, 6), SKY, { p: [2.98 + i * 0.135, 0.44, 0.02], line: 0.5 });
  for (const [x, c] of [[-3.35, 0xc89a6a], [-2.98, PINK]]) { part(st, G.sphere(0.16, 12), c, { p: [x, 2.65, -0.5] }); part(st, G.sphere(0.14, 12), c, { p: [x, 2.88, -0.48] }); for (const s of [-1, 1]) part(st, G.sphere(0.05, 8), c, { p: [x + s * 0.1, 3.0, -0.48] }); } part(st, G.box(0.7, 0.42, 0.5), 0x9a5b32, { p: [-1.75, 2.71, -0.7] });
  part(st, G.box(0.8, 1.0, 0.04), 0xe8c88a, { p: [1.95, 3.7, -1.26] }); for (let i = 0; i < 6; i++) part(st, G.box(0.17, 0.2, 0.01), [WHITE, YEL, PINK][i % 3], { p: [1.7 + (i % 3) * 0.24, 3.5 + (i / 3 | 0) * 0.36, -1.23], r: [0, 0, (i % 3 - 1) * 0.12], line: 0.5 }); part(st, G.box(0.5, 0.012, 0.012), RED, { p: [1.95, 3.7, -1.2], r: [0, 0, 0.5], line: 0 });
  // 1階左：管理人室
  part(st, G.box(0.9, 0.07, 0.5), WOOD, { p: [-3.1, 0.72, -0.5] }); part(st, G.box(0.8, 0.7, 0.05), 0xb8804a, { p: [-3.1, 0.36, -0.3] }); for (let i = 0; i < 6; i++) { part(st, G.torus(0.035, 0.01), YEL, { p: [-3.4 + (i % 3) * 0.2, 1.75 - (i / 3 | 0) * 0.25, -1.24], line: 0.4 }); part(st, G.box(0.02, 0.09, 0.01), YEL, { p: [-3.4 + (i % 3) * 0.2, 1.67 - (i / 3 | 0) * 0.25, -1.24], line: 0.4 }); }
  // 自分の部屋：窓と、まだ開けていない箱
  part(st, G.box(0.9, 0.9, 0.04), 0xaee6ff, { p: [-0.55, 3.9, -1.28] }); for (const [w, h, p] of [[0.98, 0.07, [-0.55, 3.45, -1.25]], [0.98, 0.07, [-0.55, 4.35, -1.25]], [0.07, 0.9, [-0.55, 3.9, -1.25]]]) part(st, G.box(w, h, 0.06), WHITE, { p }); hako(st, 0.5, 0.42, 0.4, [-0.85, 2.5, -0.85]); hako(st, 0.44, 0.36, 0.4, [-0.86, 2.92, -0.85], [0, 0.15, 0]); hako(st, 0.46, 0.38, 0.4, [-0.33, 2.5, -0.95], [0, -0.1, 0]);
  // 上の階：ミラーボール
  part(st, G.sphere(0.2, 12), SILVER, { p: [-0.7, 6.85, -0.2] }); part(st, G.cyl(0.01, 0.01, 0.3, 6), DARK, { p: [-0.7, 7.15, -0.2], line: 0 }); for (const s of [-1]) part(st, G.box(0.34, 0.7, 0.3), DARK, { p: [s * 0.95, 5.35, -0.8] }), part(st, G.cyl(0.11, 0.11, 0.03, 14), STEEL, { p: [s * 0.95, 5.5, -0.64], r: [PI / 2, 0, 0] }); bake(st);
  card(g, 0.8, 0.26, text('管理人室', 400, 130, '#ffe48a', '#2b3244', 84), [-3.1, 2.02, -1.2]);
  // こわれる床とかべ
  M.slab = [2.5, 5, TOP].map(y => { const q = group(g); slab(q, 0, y); return bake(q); }); M.jag = [2.5, 5, TOP].map(y => { const q = group(g); jag(q, y); q.visible = false; return bake(q); });
  M.wall = [-1.25, 1.25].map(x => { const q = group(g, [x, 2.5, 0]); part(q, G.box(0.12, 2.34, 2.5), 0xf2e6cc, { p: [0, 1.17, -0.1] }); return bake(q); }); M.wjag = group(g, [1.25, 2.5, 0]); for (const [y, h] of [[2.2, 0.3], [0.08, 0.16]]) part(M.wjag, G.box(0.12, h, 2.5), 0xf2e6cc, { p: [0, y, -0.1] }); for (let i = 0; i < 5; i++) part(M.wjag, G.box(0.13, 0.22, 0.3), 0xe0a070, { p: [0, 2.02, -1.1 + i * 0.52], r: [i, 0, 0.2] }); part(M.wjag, G.box(0.12, 2.3, 0.3), 0xf2e6cc, { p: [0, 1.17, -1.2] }); bake(M.wjag); M.wjag.visible = false;
  // 下の階の家具（はねる）
  const F = (p, f) => { const q = group(g, p); f(q); bake(q); q.p0 = p; return q; };
  M.furn = [F([0.3, 0, 0.35], q => { part(q, G.cyl(0.42, 0.42, 0.06, 22), 0x9a5b32, { p: [0, 0.36, 0] }); for (const s of [-1, 1]) part(q, G.box(0.06, 0.34, 0.3), 0x7a4326, { p: [s * 0.24, 0.17, 0] }); part(q, G.cyl(0.055, 0.045, 0.1, 12), LEAF, { p: [-0.14, 0.44, 0.1] }); part(q, G.sphere(0.07, 10), ORANGE, { p: [0.12, 0.45, 0.05] }); part(q, G.sphere(0.07, 10), ORANGE, { p: [0.22, 0.45, 0.12] }); }), F([-0.9, 0, -0.85], q => { part(q, G.box(0.6, 1.0, 0.45), 0x8a5a3a, { p: [0, 0.5, 0] }); for (let i = 0; i < 3; i++) { part(q, G.box(0.52, 0.27, 0.02), 0xa8744a, { p: [0, 0.2 + i * 0.31, 0.23] }); part(q, G.sphere(0.025, 6), YEL, { p: [0, 0.2 + i * 0.31, 0.26], line: 0.4 }); } part(q, G.sphere(0.1, 12), RED, { p: [0.1, 1.09, 0.05] }); part(q, G.sphere(0.055, 10), WHITE, { p: [0.1, 1.1, 0.12], line: 0 }); }), F([0.92, 0, -0.55], q => { part(q, G.box(0.42, 0.36, 0.3), 0xb8804a, { p: [0, 0.18, 0] }); part(q, G.round(0.5, 0.4, 0.3, 0.06), DARK, { p: [0, 0.58, 0] }); part(q, G.round(0.38, 0.28, 0.02, 0.05), 0x9fe0f0, { p: [0, 0.58, 0.16], line: 0 }); for (const s of [-1, 1]) part(q, G.cyl(0.008, 0.008, 0.3, 6), DARK, { p: [s * 0.07, 0.9, 0], r: [0, 0, -s * 0.4], line: 0.5 }); })];
  // 選んだ部屋の光る わく
  M.waku = [0, 1, 2].flatMap(r => [0, 1, 2].map(c => { const m = new THREE.Mesh(plane(2.36, 2.32), new THREE.MeshBasicMaterial({ color: YEL, transparent: true, opacity: 0.5, depthWrite: false })); m.position.set(FX[c], FY[r] + 1.18, 1.22); m.visible = false; g.add(m); return m; }));
  M.rope = part(g, G.cyl(0.03, 0.03, 1, 8), 0xd8b060, { line: 0.7 }); M.rope.visible = false;
  // 洗濯機（ふたは上）
  M.sen = group(g, [0, 2.5, 0]); { const q = group(M.sen); part(q, G.round(1.2, 0.95, 1.0, 0.12), WHITE, { p: [0, 0.5, 0] }); part(q, G.cyl(0.33, 0.33, 0.05, 24), STEEL, { p: [0, 0.48, 0.51], r: [PI / 2, 0, 0] }); part(q, G.cyl(0.26, 0.26, 0.06, 24), 0x7ad0f5, { p: [0, 0.48, 0.52], r: [PI / 2, 0, 0], line: 0 }); part(q, G.torus(0.42, 0.06), STEEL, { p: [0, 1.0, 0], r: [PI / 2, 0, 0] }); for (let i = 0; i < 3; i++) part(q, G.sphere(0.04, 8), [RED, YEL, LEAF][i], { p: [0.3 + i * 0.1, 0.86, 0.5], line: 0.5 }); bake(q); } M.sen.visible = false;
}

// ---------------------------------------------------------------- ご近所のドアの前
function buildRouka(root) {
  const g = M.rouka = group(root), st = group(g), W0 = 0xf0dcb8;
  part(st, G.box(9, 0.1, 6), 0xb8c0c8, { p: [0, -0.05, 2.5], line: 0 }); for (let i = 0; i < 6; i++) part(st, G.box(0.02, 0.012, 6), 0x98a4b0, { p: [-3 + i * 1.2, 0.004, 2.5], line: 0 });
  part(st, G.box(3.4, 4.3, 0.14), W0, { p: [-2.26, 2.15, -0.27], line: 0 }); part(st, G.box(0.34, 4.3, 0.14), W0, { p: [0.73, 2.15, -0.27], line: 0 }); part(st, G.box(2.4, 4.3, 0.14), W0, { p: [3.55, 2.15, -0.27], line: 0 }); part(st, G.box(1.12, 2.14, 0.14), W0, { p: [0, 3.23, -0.27], line: 0 }); part(st, G.box(1.46, 2.18, 0.14), W0, { p: [1.62, 3.21, -0.27], line: 0 });
  for (const [x, w] of [[-2.26, 3.4], [0.73, 0.34], [3.55, 2.4]]) part(st, G.box(w, 0.7, 0.02), 0xc8806a, { p: [x, 0.35, -0.19], line: 0 }); part(st, G.box(9, 0.12, 2.6), 0xe0ccaa, { p: [0, 4.34, 1.0], line: 0 }); part(st, G.box(9, 0.12, 0.06), 0xc8806a, { p: [0, 2.98, -0.18], line: 0.6 }); part(st, G.round(0.3, 0.2, 0.16, 0.06), 0xfff2b0, { p: [0, 2.6, -0.12] });
  for (const s of [-1, 1]) part(st, G.box(0.08, 2.2, 0.2), STEEL, { p: [s * 0.56, 1.1, -0.24] }); part(st, G.box(1.2, 0.08, 0.2), STEEL, { p: [0, 2.19, -0.24] });
  // 部屋の中（くつと、のれん）
  part(st, G.box(1.8, 2.6, 0.1), 0xffd890, { p: [0, 1.3, -1.9], line: 0 }); for (const s of [-1, 1]) part(st, G.box(0.1, 2.6, 1.6), 0xf0c070, { p: [s * 0.9, 1.3, -1.1], line: 0 }); part(st, G.box(1.8, 0.1, 1.6), 0xb88a5a, { p: [0, -0.04, -1.1], line: 0 }); part(st, G.box(1.8, 0.1, 1.6), 0xf0c070, { p: [0, 2.5, -1.1], line: 0 }); part(st, G.box(0.5, 0.5, 0.03), SKY, { p: [0.5, 1.6, -1.83] }); for (const s of [-1, 1]) part(st, G.sphere(0.07, 8), RED, { p: [0.42 + s * 0.07, 0.05, -0.6], s: [0.8, 0.6, 1.6] });
  // 表札・ピンポン・マット・うえ木ばち・となりのドア
  part(st, G.round(0.2, 0.3, 0.05, 0.03), SILVER, { p: [0.74, 1.36, -0.18] }); part(st, G.sphere(0.045, 12), RED, { p: [0.74, 1.3, -0.14], s: [1, 1, 0.5] }); part(st, G.box(0.86, 0.02, 0.5), 0x7a9a5a, { p: [0, 0.012, 0.18] }); part(st, G.box(1.0, 2.1, 0.06), 0x6a9ab0, { p: [-1.95, 1.05, -0.17] }); part(st, G.sphere(0.04, 8), YEL, { p: [-1.6, 1.0, -0.1] }); part(st, G.cyl(0.17, 0.13, 0.26, 12), 0xc8663a, { p: [-0.92, 0.13, 0.05] }); for (let i = 0; i < 5; i++) part(st, G.cap(0.045, 0.3, 8), LEAF, { p: [-0.92 + (i - 2) * 0.06, 0.44, 0.05], r: [0, 0, -(i - 2) * 0.3] });
  // 郵便受けのうしろの、くぼみ
  part(st, G.box(1.5, 2.2, 0.06), 0x4a3a34, { p: [1.62, 1.1, -1.15], line: 0 }); for (const s of [-1, 1]) part(st, G.box(0.06, 2.2, 0.9), 0x6a5448, { p: [1.62 + s * 0.74, 1.1, -0.7], line: 0 }); part(st, G.box(1.5, 0.06, 0.9), 0x6a5448, { p: [1.62, 0.0, -0.7], line: 0 }); part(st, G.box(1.5, 0.06, 0.9), 0x6a5448, { p: [1.62, 2.14, -0.7], line: 0 }); bake(st);
  M.hyo = board(g, 0.32, 0.15, text('201', 200, 94, '#fffdf6', '#2b3244', 70), [0.74, 1.66, -0.17]);
  // ドア（外へ開く。ちょうつがいは左）
  M.door = group(g, [-0.5, 0, -0.2]); part(M.door, G.box(1.0, 2.12, 0.07), 0x3f8f8a, { p: [0.5, 1.07, 0] }); part(M.door, G.box(0.74, 0.7, 0.02), 0x57aaa4, { p: [0.5, 1.6, 0.04], line: 0.7 }); part(M.door, G.box(0.74, 0.7, 0.02), 0x57aaa4, { p: [0.5, 0.55, 0.04], line: 0.7 }); part(M.door, G.cap(0.025, 0.12, 8), YEL, { p: [0.86, 1.04, 0.1], r: [0, 0, PI / 2] }); part(M.door, G.sphere(0.022, 8), DARK, { p: [0.5, 1.6, 0.06], line: 0.5 }); bake(M.door);
  // 郵便受け（板ごと倒れる。口が9つ）
  M.post = group(g, [1.62, 0, -0.18]); { const q = group(M.post); part(q, G.box(1.44, 2.1, 0.1), STEEL, { p: [0, 1.06, 0] }); part(q, G.box(1.3, 0.2, 0.02), YEL, { p: [0, 1.96, 0.06], line: 0.6 }); for (let i = 0; i < 9; i++) part(q, G.box(0.38, 0.1, 0.01), 0x120d0a, { p: [-0.44 + (i % 3) * 0.44, 0.62 + (i / 3 | 0) * 0.5, 0.056], line: 0 }); bake(q); } card(M.post, 0.8, 0.18, text('郵便受け', 400, 90, '#ffd21f', '#2b3244', 66), [0, 1.96, 0.075]);
  M.flap = [...Array(9)].map((_, i) => { const q = group(M.post, [-0.44 + (i % 3) * 0.44, 0.7 + (i / 3 | 0) * 0.5, 0.065]); part(q, G.box(0.4, 0.4, 0.025), [0xe86a5a, 0x5aa0d8, 0x7ac06a][(i + (i / 3 | 0)) % 3], { p: [0, -0.17, 0] }); return bake(q); });
  // ソファ
  M.sofa = group(g); part(M.sofa, G.round(1.3, 0.34, 0.75, 0.1), 0xd84a5a, { p: [0, 0.32, 0] }); part(M.sofa, G.round(1.3, 0.75, 0.24, 0.1), 0xc03a4a, { p: [0, 0.68, -0.32] }); for (const s of [-1, 1]) { part(M.sofa, G.round(0.22, 0.5, 0.75, 0.09), 0xc03a4a, { p: [s * 0.62, 0.46, 0.02] }); for (const z of [-0.28, 0.28]) part(M.sofa, G.cyl(0.04, 0.03, 0.16, 8), 0x7a4326, { p: [s * 0.55, 0.08, z] }); } bake(M.sofa); M.sofa.visible = false;
}

// ---------------------------------------------------------------- 道（配達される）
function buildMichi(root) {
  const g = M.michi = group(root), st = group(g); part(st, G.box(120, 0.2, 5), 0x8a94a4, { p: [0, -0.1, 0], line: 0 }); part(st, G.box(120, 0.2, 40), 0x9fd08a, { p: [0, -0.12, -22], line: 0 }); part(st, G.box(120, 6, 0.4), 0xa8c87a, { p: [0, -3.1, 2.6], line: 0 });
  for (let i = 0; i < 24; i++) part(st, G.box(1.4, 0.012, 0.16), WHITE, { p: [-34 + i * 3, 0.01, 0.9], line: 0 }); for (let i = 0; i < 9; i++) part(st, G.sphere(4, 16), i % 2 ? 0x7ac06a : 0x8ad07a, { p: [-34 + i * 8.5, -1, -14 - (i % 2) * 4], s: [1.5, 1, 0.5] }); for (let i = 0; i < 16; i++) { const x = -34 + i * 4.4, h = 1.4 + (i * 7 % 4) * 0.4; part(st, G.box(1.8, h, 1.6), [0xffe3b0, 0xcfe6d8, 0xf5c8c0, 0xd8d0f0][i % 4], { p: [x, h / 2, -5.5] }); part(st, G.cone(1.5, 0.9, 4), [0xc8663a, 0x5a7a9a, 0x6a8a4a][i % 3], { p: [x, h + 0.45, -5.5], r: [0, PI / 4, 0] }); } bake(st);
  [['となり町', -4], ['その となり', 6], ['もっと 遠く', 16]].forEach(([s, x]) => { const q = board(g, 2.4, 0.8, text(s, 480, 160, '#2f8a5a', '#ffffff', 88), [x, 2.6, -2.6]); part(q, G.cyl(0.06, 0.06, 2.6, 8), STEEL, { p: [0, -1.5, -0.08] }); });
  const t = M.tr = group(g); const b = group(t, [-2.6, 0, 0], [0, -PI / 2, 0]); truck(b, { empty: 1 }); bake(b); card(t, 1.9, 0.52, signA(), [-0.75, 2.35, 1.13]); // 右へ走る。荷台のうしろは x=-2.6
}

export function build(root) { buildMae(root); buildDan(root); buildRouka(root); buildMichi(root); people(root); onFrame(dance); reset(null); }
/** 場所の物を、もとの形にもどす */
export function reset(place = M.at) {
  M.still = 0; M.maku.scale.y = 1; M.gate.position.y = 0.68; M.pole[1].position.set(-1.42, 0, -1.9); M.pole[1].rotation.z = 0; M.fridge.visible = false; M.fridge.position.set(0.15, 0, 0); M.fdoor.rotation.y = 0;
  M.slab.forEach(q => { q.visible = true; q.position.set(0, 0, 0); }); M.jag.forEach(q => { q.visible = false; }); M.wall.forEach((q, i) => { q.visible = true; q.position.x = i ? 1.25 : -1.25; }); M.wjag.visible = false; M.furn.forEach(q => { q.position.set(...q.p0); q.rotation.set(0, 0, 0); q.visible = true; }); M.waku.forEach(m => { m.visible = false; }); M.rope.visible = false; M.sen.visible = false; M.sen.position.set(0, 2.5, 0); M.sen.rotation.set(0, 0, 0); M.dan.rotation.z = 0; M.dan.scale.set(1, 1, 1);
  M.door.rotation.y = 0; M.post.rotation.x = 0; M.flap.forEach(f => { f.rotation.x = 0; }); M.sofa.visible = false; M.tr.position.set(-9, 0, -0.4); seat(place);
}
/** 床（0＝2階、1＝3階、2＝屋上）に穴 */
export const smash = i => { M.slab[i].visible = false; M.jag[i].visible = true; audio.play('crash'); shake(1.1); debris([0, [2.5, 5, TOP][i], 0.6], 7, 5, [0xf2e6cc, 0xb88a5a, WOOD], 0.7); };
export const openDoor = (sec = 0.18, a = -1.75) => { audio.play('doorSlide'); return tween(sec, k => { M.door.rotation.y = a * k; }, ease.out); };
export const closeDoor = (sec = 0.18) => { const a = M.door.rotation.y; return tween(sec, k => { M.door.rotation.y = a * (1 - k); }, ease.in).then(() => { audio.play('step'); shake(0.4); }); };
/** 上の音で、下の家具がはねる */
export function hane(h = 0.5) { audio.play('step'); audio.play('crash', { volume: 0.25 }); shake(0.8); return Promise.all([...M.furn.map((q, i) => tween(0.3, k => { q.position.y = q.p0[1] + Math.sin(k * PI) * h * (1 - i * 0.12); q.rotation.z = Math.sin(k * PI) * (i % 2 ? 0.2 : -0.2); }, ease.lin)), tween(0.3, k => { M.gran.root.position.y = -0.5 + Math.sin(k * PI) * h * 1.1; }, ease.lin)]); }

// ================================================================ 講師の登場
const sen = () => C.sen;
const settle = (d, s = 1.05) => { d.root.scale.setScalar(s); d.rest(); d.set(STAND); pop(d); land(); return d; };
export const SPOTS = {
  // トラックの荷台の幕が上がり、上げ下げする台に乗って、おごそかに下りてくる
  荷台: { place: 'mae', async in() {
    M.haku.root.visible = false; glide([0.3, 1.8, 2.7], [0.3, 1.6, -3], 0.35).catch(() => {}); for (let i = 0; i < 2; i++) { audio.play('tatami'); await tween(0.12, k => { M.maku.scale.x = 1 + Math.sin(k * PI) * 0.05; }); }
    const d = full([0.3, 0.75, TZ - 0.5], 1.0, [0, 0, 0], { lx: -0.5, rx: -0.5, le: -1.7, re: -1.7, hide: 1 }); audio.play('fate', { volume: 0.4 }); await tween(0.3, k => { M.maku.scale.y = 1 - k * 0.93; }, ease.out); puff([0.3, 1.0, TZ + 0.1], 8, 1.3); await tween(0.16, k => { d.root.position.z = TZ - 0.5 + k * 1.0; }); audio.play('fridge'); await tween(0.42, k => { M.gate.position.y = 0.68 - k * 0.62; d.root.position.y = 0.75 - k * 0.65; }, ease.lin); glide([0, 1.65, 3.6], [0, 1.25, 0], 0.3).catch(() => {}); await jump(d.root, [0.05, 0, 0.85], 0.28, 0.35); return settle(d);
  }, async out() { const d = sen(); d.stick.visible = false; audio.play('whoosh'); await jump(d.root, [0.3, 0.1, TZ + 0.5], 0.25, 0.4); await tween(0.25, k => { M.gate.position.y = 0.06 + k * 0.62; d.root.position.y = 0.1 + k * 0.65; }, ease.lin); d.root.position.z = TZ - 0.4; await tween(0.14, k => { M.maku.scale.y = 0.07 + k * 0.93; }, ease.in); audio.play('step'); d.root.visible = false; } },
  // 引っ越し屋さんが運んできた冷蔵庫の中から（棚は外してある）
  冷蔵庫: { place: 'mae', async in() {
    const h = put(M.haku, [1.75, 0, 0], -PI / 2, 'happy', { lx: -1.4, rx: -1.4, bow: 0.12 }), f = M.fridge; f.visible = true; f.position.set(2.9, 0, 0); M.oku.root.visible = false; const d = full([2.9, 0.14, 0.02], 0.92, [0, 0, 0], { lx: -0.5, rx: -0.5, le: -2.0, re: -2.0, hide: 1 }); h.root.rotation.y = PI / 2; const go = run(h), off = onFrame(() => { h.set({ lx: -1.4, rx: -1.4 }); }); glide([0, 1.65, 4.0], [0, 1.2, 0], 0.3).catch(() => {});
    await tween(0.55, k => { const x = 2.9 - k * 2.6; f.position.x = d.root.position.x = x; h.root.position.x = x - 0.95; f.rotation.z = Math.sin(k * 20) * 0.03; }, ease.out); off(); go(); h.set({ lx: -1.4, rx: -1.4 }); audio.play('step'); shake(0.6); for (let i = 0; i < 2; i++) { audio.play('bag'); await tween(0.12, k => { f.rotation.z = Math.sin(k * PI) * (i ? -0.06 : 0.06); }); } h.look = d.head; h.mood = 'shock';
    audio.play('fridge'); flash('#d8f4ff', 0.6); await tween(0.2, k => { M.fdoor.rotation.y = k * 1.95; }, ease.back); puff([0.3, 0.6, 0.6], 8, 1.1); let t = 0; await tween(0.25, () => { t += 0.4; d.root.position.x = 0.3 + Math.sin(t * 3) * 0.02; }); d.set({ lx: 0, rx: 0 }); await jump(d.root, [0.12, 0, 1.0], 0.26, 0.25); return settle(d);
  }, async out() { const d = sen(), f = M.fridge; d.stick.visible = false; d.set({ lx: -0.5, rx: -0.5, le: -2, re: -2 }); audio.play('whoosh'); d.root.scale.setScalar(0.92); await jump(d.root, [0.3, 0.14, 0.02], 0.26, 0.2); await tween(0.14, k => { M.fdoor.rotation.y = 1.95 * (1 - k); }); audio.play('step'); shake(0.4); const go = run(M.haku); await tween(0.4, k => { const x = 0.3 + k * 2.8; f.position.x = d.root.position.x = x; M.haku.root.position.x = x - 0.95; }, ease.in); go(); f.visible = d.root.visible = false; } },
  // となりの部屋のドアから走ってきて、かべをぶち破る（断面図なので、来る所がぜんぶ見える）
  壁: { place: 'dan', async in() {
    glide([1.75, 4.0, 8.4], [1.6, 3.6, 0], 0.35).catch(() => {}); await wait(0.25); const d = full([3.22, 2.5, -1.0], 1.0, [0, 0, 0], { hide: 1 }); audio.play('doorSlide'); M.kiki.mood = 'shock'; M.kiki.look = d.head; d.set({ lx: -1.5, rx: -1.5 }); await jump(d.root, [3.2, 2.5, 0.75], 0.2, 0.1, [0, -PI / 2, 0]); const go = run(d); await tween(0.34, k => { d.root.position.x = 3.2 - k * 1.6; }, ease.in); M.wall[1].visible = false; M.wjag.visible = true; audio.play('crash'); shake(1.5); flash('#fff', 0.5); debris([1.2, 3.6, 0.6], 12, 4, [0xf2e6cc, 0xe0a070, WOOD], 0.7); puff([1.2, 3.6, 0.7], 8, 1); glide([0.15, 4.05, 5.0], [0.05, 3.6, 0], 0.35).catch(() => {}); await tween(0.26, k => { d.root.position.x = 1.6 - k * 1.55; }, ease.out); go(); d.root.rotation.y = 0; return settle(d, 1.0);
  }, async out() { const d = sen(); d.stick.visible = false; d.root.rotation.y = PI / 2; const go = run(d); glide([1.2, 4.0, 7.4], [1.1, 3.6, 0], 0.3).catch(() => {}); await tween(0.4, k => { d.root.position.x = 0.05 + k * 3.15; }, ease.in); await tween(0.1, k => { d.root.position.z = 0.75 - k * 1.7; }); go(); d.root.visible = false; audio.play('step'); M.wall[1].visible = true; M.wjag.visible = false; } },
  // 屋上からロープで、窓そうじのように下りてくる
  ロープ: { place: 'dan', async in() {
    glide([0, 8.9, 7.6], [0, 8.3, 0], 0.35).catch(() => {}); const d = full([0, TOP, -0.4], 1.0, [0, 0, 0], { lx: -2.9, rx: -2.9, le: 0, re: 0, hide: 1 }), R = M.rope, z = 1.75, tie = () => { const h = d.root.position.y + 1.95, l = Math.max(0.1, 8.9 - h); R.position.set(d.root.position.x, h + l / 2, d.root.position.z - 0.02); R.scale.y = l; }; await wait(0.3); R.visible = true; tie(); audio.play('launch', { volume: 0.4 }); await tween(0.22, k => { d.root.position.set(0, TOP + Math.sin(k * PI) * 0.4, -0.4 + k * (z + 0.4)); tie(); }, ease.lin);
    audio.play('slide'); glide([0, 4.15, 6.6], [0, 3.85, 1.7], 0.5).catch(() => {}); await tween(0.5, k => { d.root.position.y = TOP - k * 4.9; d.root.rotation.z = Math.sin(k * 14) * 0.12; tie(); }, ease.lin); audio.play('boing'); shake(0.7); await tween(0.26, k => { d.root.position.y = 2.6 + Math.sin(k * PI) * 0.35 + k * 0.05; tie(); }, ease.lin); d.root.rotation.z = 0; d.rest(); d.set({ lx: -2.9, le: 0, lk: 0.15, rk: -0.15 }); pop(d); return d;
  }, async out() { const d = sen(); d.stick.visible = false; d.set({ lx: -2.9, rx: -2.9, le: 0, re: 0 }); audio.play('whoosh'); await tween(0.4, k => { d.root.position.y = 2.65 + k * 8; const h = d.root.position.y + 1.95, l = Math.max(0.1, 8.9 - h); M.rope.scale.y = l; M.rope.position.y = h + l / 2; }, ease.in); d.root.visible = false; M.rope.visible = false; } },
  // 郵便受けの口が ぜんぶ開いて手紙をはき出し、板ごと倒れる。うしろのくぼみに立っている
  郵便受け: { place: 'rouka', async in() {
    const c = M.twist ? 0.1 : 0, w = M.twist ? 1 : 0; glide([1.45, 1.6, 3.1], [1.55, 1.2, -0.3], 0.35).catch(() => {}); const d = full([1.62, 0.04, -0.72], 0.98, [0, 0, 0], { hide: 1, lx: 0, rx: 0, lz: 0, rz: 0 }); await wait(0.25); audio.play('chopsticks'); M.flap.forEach((f, i) => { wait(i * 0.03).then(() => { audio.play('tap'); return tween(0.12, k => { f.rotation.x = -k * 2.0; }, ease.back); }).catch(() => {}); }); await wait(0.3); audio.play('envelope'); debris([1.6, 1.3, 0.2], 12, 5, [WHITE, SKY, PINK], 0.6); await wait(0.2); audio.play('launch', { volume: 0.5 }); d.set({ rx: -1.5, re: 0 });
    await tween(0.3, k => { M.post.rotation.x = k * PI / 2 * 0.98; }, ease.in); audio.play('crash'); shake(1.3); puff([1.6, 0.2, 1.4], 8, 1.3); d.set({ rx: 0 }); glide([0.75 - w * 0.15, 1.65, 3.7 + w * 0.7], [0.75 - w * 0.15, 1.2, 0], 0.3).catch(() => {}); await jump(d.root, [0.95 + c, 0.1, 0.85], 0.3, 0.35); return settle(d, 1.0);
  }, async out() { const d = sen(); d.stick.visible = false; audio.play('whoosh'); await jump(d.root, [1.62, 0.04, -0.72], 0.28, 0.4); await tween(0.2, k => { M.post.rotation.x = (1 - k) * PI / 2 * 0.98; }, ease.in); audio.play('step'); shake(0.5); M.flap.forEach(f => { f.rotation.x = 0; }); d.root.visible = false; } },
  // 引っ越し屋さんが頭の上で運ぶソファに、最初からすわっている
  ソファ: { place: 'rouka', async in() {
    const h = put(M.haku, [-3.0, 0, 0.75], PI / 2, 'happy', { lx: -2.9, rx: -2.9, le: 0, re: 0 }), s = M.sofa; s.visible = true; s.rotation.y = 0; const d = full([0, 0, 0], 0.95, [0, 0, 0], { lk: -1.45, rk: -1.2, lx: -0.6, rx: -0.6, le: -1.8, re: -1.8, hide: 1 }); const at = (x, y) => { s.position.set(x, y, 0.75); d.root.position.set(x, y + 0.02, 0.85); }; at(-3.0, 1.95); const go = run(h), off = onFrame(() => { h.set({ lx: -2.9, rx: -2.9, le: 0, re: 0 }); }); glide([0.0, 2.1, 5.2], [0.0, 1.95, 0], 0.35).catch(() => {});
    await tween(0.7, k => { const x = -3.0 + k * 3.05; h.root.position.x = x; at(x, 1.95 + Math.abs(Math.sin(k * 18)) * 0.07); }, ease.out); off(); go(); h.set({ lx: -2.9, rx: -2.9, le: 0, re: 0 }); await wait(0.2); audio.play('step'); h.mood = 'shock'; await Promise.all([tween(0.22, k => { at(0.05, 1.95 * (1 - k)); }, ease.in), move(h.root, { p: [-0.95, 0, 0.3] }, 0.2)]); h.set({ lx: 0, rx: 0 }); shake(0.9); puff([0.05, 0.1, 1.2], 6, 0.9); glide([0.05, 1.65, 3.75], [0.05, 1.2, 0], 0.25).catch(() => {}); d.set({ lx: 0, rx: 0, lk: 0, rk: 0 }); await jump(d.root, [0.08, 0, 1.3], 0.24, 0.2); return settle(d, 1.0);
  }, async out() { const d = sen(), s = M.sofa, h = M.haku; d.stick.visible = false; d.set({ lk: -1.45, rk: -1.2 }); await jump(d.root, [0.05, 0.02, 0.85], 0.2, 0.25); h.root.position.set(0.05, 0, 0.7); h.root.rotation.y = -PI / 2; h.set({ lx: -2.9, rx: -2.9, le: 0, re: 0 }); audio.play('whoosh'); await tween(0.14, k => { s.position.y = d.root.position.y = k * 1.95; }); const go = run(h), off = onFrame(() => { h.set({ lx: -2.9, rx: -2.9, le: 0, re: 0 }); }); await tween(0.42, k => { const x = 0.05 - k * 3.2; h.root.position.x = s.position.x = d.root.position.x = x; }, ease.in); off(); go(); s.visible = h.root.visible = d.root.visible = false; } },
};

// ================================================================ ぶっ飛び
const meAt = (p, ry, pose, m = 'shock') => { const d = C.self; d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(0, ry, 0); d.root.scale.setScalar(1); d.mood = m; d.look = null; d.snappy = 25; d.rest(); d.set({ lk: 0, rk: 0, bow: 0, ...pose }, true); d.update(0.001); return d; };
const ROLL = { lx: 0, rx: 0, lz: 0, rz: 0, le: 0, re: 0, lk: 0, rk: 0 };
/** 送り状とテープで、荷物にされた姿 */
function wrap(d) { if (!M.tag) { M.tag = group(null); for (const y of [0.1, 0.42]) part(M.tag, G.torus(0.31, 0.04), TAPE, { p: [0, y, 0], r: [PI / 2, 0, 0], s: [1.05, 0.9, 1.6] }); bake(M.tag); card(M.tag, 0.34, 0.26, text('ワレモノ', 340, 260, '#ffffff', '#e0343a', 78), [0, 0.27, 0.285], [-0.08, 0, 0]); } d.body.add(M.tag); M.tag.visible = true; }
const unwrap = () => { M.tag?.removeFromParent(); };
export const BLASTS = {
  // まちがえて荷物として積まれ、次の町まで配達される
  async 配達() {
    only('mae'); reset('mae'); hush(); M.oku.root.visible = false; cut([0, 1.75, 3.9], [0, 1.4, -1]); const d = meAt([-0.35, 1.95, -0.15], 0, ROLL), h = put(M.haku, [0.2, 0, -0.15], 0, 'happy', { lx: -2.9, rx: -2.9, le: 0, re: 0 }); wrap(d); d.root.rotation.set(0, 0, -PI / 2); d.root.position.set(-0.75, 2.12, -0.1); M.maku.scale.y = 0.07; say(h, 'これで 最後の 荷物だ！'); audio.play('bag'); await tween(0.7, k => { d.root.position.y = 2.12 + Math.abs(Math.sin(k * 9)) * 0.08; }, ease.lin); hush(); h.root.rotation.y = PI; audio.play('whoosh'); await tween(0.35, k => { d.root.position.set(-0.75 + k * 0.15, 2.12 + Math.sin(k * PI) * 0.5 - k * 0.9, -0.1 - k * 3.6); d.root.scale.setScalar(1 - k * 0.1); }, ease.lin); audio.play('step'); shake(0.7); await tween(0.15, k => { M.maku.scale.y = 0.07 + k * 0.93; }); audio.play('step'); await wait(0.15);
    flash('#1a1410', 1); only('michi'); reset('michi'); d.root.visible = true; unwrap(); wrap(d); const T = M.tr, V = (x) => [[x + 1.0, 2.9, 13], [x + 1.0, 1.9, 0]]; cut(...V(-9)); audio.play('launch'); audio.setTempo(1.6); audio.bgm('cancan'); let n = 0; await tween(1.9, k => { const x = -9 + k * 27; T.position.set(x, Math.abs(Math.sin(k * 26)) * 0.14, -0.4); T.rotation.z = Math.sin(k * 26) * 0.02; d.root.position.set(x - 2.6, 1.0 + T.position.y * 2, 0.3); d.root.rotation.set(0, PI / 2 * 0, PI / 2 + Math.sin(k * 30) * 0.15); const [p, l] = V(x); view.pos.set(...p); view.look.set(...l); if (k > n * 0.14) { n++; puff([x - 3, 0.4, 0.4], 3, 0.9); audio.play('step', { volume: 0.5 }); } }, ease.lin);
    flash('#1a1410', 1); only('rouka'); reset('rouka'); M.door.rotation.y = -1.75; cut([0.08, 1.6, 3.7], [0.08, 1.2, 0]); unwrap(); wrap(d); d.root.rotation.set(0, 0, 0); d.root.position.set(0.5, 0, 0.9); d.look = view.pos; const o = put(M.oku, [-0.12, 0, -0.35], 0.3, 'glare', { lx: -1.2, le: -1.0 }); audio.play('chime'); audio.setTempo(1); await wait(0.25); say(o, '人は、たのんで いません'); await wait(0.9); hush(); audio.play('boing'); audio.play('launch'); unwrap(); lights('day'); await tween(0.16, k => { o.root.position.z = -0.35 + k * 0.6; o.set({ rk: -1.3 }); }); shake(1.2); flash('#fff', 0.7); puff([0.4, 1, 1], 8, 1.2); M.rouka.visible = false; o.root.visible = false; M.michi.visible = true; cut([18, 2.6, 13], [18, 3.4, 0]); await flyStar([18.5, 0.5, 4], [15, 15, -26], { arc: 2, big: 2.4, sec: 1.8 });
  },
  // 洗濯機の脱水で回り、上の階も屋上もつきぬけて発射
  async 洗濯機() {
    only('dan'); reset('dan'); hush(); lights('day'); M.sen.visible = true; const d = meAt([0, 5.05, 0], 0, { lx: -2.8, rx: -2.8, lz: -0.5, rz: 0.5, le: 0, re: 0 }); d.root.position.set(0, 2.75, 0); cut([0, 4.1, 6.4], [0, 3.75, 0]); say(d, 'せまい〜！'); audio.play('gulp', { count: 1 }); await wait(0.45); hush(); audio.play('fridge'); [M.big, M.kiki, M.gran, M.odo].forEach(o => { o.mood = 'shock'; }); audio.setTempo(2.2); audio.bgm('cancan'); const wide = glide([0, 5.0, 15.5], [0, 4.6, 0], 1.3); wide.catch(() => {}); let n = 0;
    await tween(1.5, k => { const a = k * k * 46; d.root.rotation.y = a; d.set({ lz: -0.5 - k * 1.1, rz: 0.5 + k * 1.1 }); M.sen.position.x = d.root.position.x = Math.sin(k * 60) * 0.12 * k; M.sen.position.y = 2.5 + Math.abs(Math.sin(k * 40)) * 0.18 * k; d.root.position.y = M.sen.position.y + 0.25; M.dan.rotation.z = Math.sin(k * 46) * 0.018 * k; shake(0.2 + k * 0.4); if (k > n * 0.12) { n++; audio.play('tickFast'); M.furn.forEach((q, i) => { q.position.y = (n % 2) * 0.22 * (1 + i * 0.3); }); M.gran.root.position.y = -0.5 + (n % 2) * 0.25; } }, ease.lin);
    M.dan.rotation.z = 0; audio.play('launch'); flash('#fff', 0.7); M.still = 1; smash(1); await tween(0.16, k => { d.root.position.y = 2.75 + k * 2.4; d.root.rotation.y += 1; }, ease.lin); jump(M.odo.root, [-0.7, 5, 0.3], 0.3, 0.6).catch(() => {}); smash(2); await tween(0.2, k => { d.root.position.y = 5.15 + k * 3; d.root.rotation.y += 1; }, ease.lin); await flyStar([0, 8.2, 0], [4, 19, -26], { arc: 2, big: 1.9, sec: 1.9 });
  },
};
void SPOTS; void SKY;
