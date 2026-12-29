// 会議室：会社訪問（set-office.js）の部屋を うら返しにして使い（入口が手前、窓が右）、人（社長・一課長・先輩）とビルの外も使い回す。
// 足す物は、長い机・いす・映写の幕・シュレッダー・特大の針の箱・見本の巨大ボトル・付せんの壁・大きなハンコ、判田部長と横井係長
// set-office.js は、作った物を O という1つの入れ物に入れる。会社訪問とまざらないよう、会議で遊ぶ間だけ中身を入れかえる（set-ramen.js と同じやり方）
import { THREE, G, part, group, flat, toon, bake, canvasTex } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { flash, say, hush } from './ui.js';
import { C, full, jump, pop, land, puff, debris, flyStar, only, hop } from './stage.js';
import * as F from './set-office.js';
import { O, stand, sitDown } from './set-office.js';

/** 会議だけの物 */
export const E = {};
let mine = null, other = null;
export const swapIn = () => { if (mine && O.rm !== mine.rm) { other = { ...O }; Object.assign(O, mine); } };
export const swapOut = () => { if (other) Object.assign(O, other); };
export const world = k => k === 'ext' ? mine.ext.g : E.g;
const PI = Math.PI, V3 = THREE.Vector3, INK = '#1a1410', PAPER = 0xfffdf5, STEEL = 0xb9c2cc, DARK = 0x3a3f4a, RED = 0xd8202f, TEA = 0xa9bf3f, WOOD = 0xb8794a;
/** 机の上の高さ */
export const TOP = 0.65;
export const HOME = { kaigi: [[0.05, 1.86, 2.3], [0, 1.0, -1.35]], ext: [[0.1, 1.5, 6.3], [0, 1.45, 1]] };
/** 席：[x, z, 向き]。左がお客さま、右がうちの会社 */
export const SEAT = { bu: [0, -2.42, 0], sha: [-0.75, -1.4, PI / 2 - 0.5], ka: [-0.75, -0.45, PI / 2 - 0.35], yoko: [0.75, -1.4, 0.5 - PI / 2], sen: [0.75, -0.45, 0.35 - PI / 2] };
const EMPTY = [[-0.75, 0.5, PI / 2], [0.75, 0.5, -PI / 2]];

// ================================================================ 字の板
/** 文字の板。t の \n で行がふえる。back:1 で うらにも同じ字 */
export function board(t, w, h, o = {}) {
  const g = group(null), k = 520 / Math.max(w, h), L = t.split('\n'), tex = canvasTex(w * k | 0, h * k | 0, (c, W, H) => {
    c.fillStyle = o.bg ?? '#fffdf5'; c.fillRect(0, 0, W, H); if (o.edge !== 0) { c.strokeStyle = INK; c.lineWidth = 9; c.strokeRect(0, 0, W, H); } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o.fg ?? INK; const row = H / (L.length + 0.3);
    L.forEach((s, i) => { const f = px => { c.font = `900 ${px}px Dela, "Hiragino Sans", "Yu Gothic", sans-serif`; }, px = row * 0.74; f(px); const m = c.measureText(s).width; if (m > W * 0.88) f(px * W * 0.88 / m); c.fillText(s, W / 2, row * (i + 0.66)); });
  }), mat = flat(0xffffff, { map: tex });
  part(g, G.box(w, h, 0.03), PAPER, { line: 1 }); part(g, new THREE.PlaneGeometry(w * 0.99, h * 0.99), mat, { p: [0, 0, 0.018], line: 0 }); if (o.back) part(g, new THREE.PlaneGeometry(w * 0.99, h * 0.99), mat, { p: [0, 0, -0.018], r: [0, PI, 0], line: 0 }); return g;
}
const inside = (t, w, h, o, p, r, parent) => { const b = board(t, w, h, o); b.position.set(...p); if (r) b.rotation.set(...r); parent.add(b); return b; };

// ================================================================ 人
const lapel = (d, c) => { for (const s of [-1, 1]) part(d.body, G.box(0.075, 0.27, 0.022), c, { p: [s * 0.115, 0.4, 0.19], r: [-0.15, s * 0.3, s * -0.32], line: 0.6 }); part(d.body, G.box(0.16, 0.2, 0.02), 0xffffff, { p: [0, 0.46, 0.17], r: [-0.32, 0, 0], line: 0.4 }); };
function people(root) {
  // 判田部長：銀色のおかっぱ、ワイン色の服、むねに小さなハンコ
  const B = E.bu = P.doll({ top: 0x9c2748, bottom: 0x4a1f33, skin: 0xf2c6a0, hair: P.hair.bob, hairColor: 0xb4b6c4, browColor: 0x6d6f80, brow: 1.4, glasses: 0x2a2c34, shoes: 0x2a1c24, scale: 1.02, extra: d => { lapel(d, 0x7d1c39); part(d.body, G.cyl(0.03, 0.03, 0.05, 12), 0xfff0d8, { p: [0.13, 0.36, 0.23], r: [PI / 2 - 0.1, 0, 0], line: 0.6 }); part(d.body, G.cyl(0.031, 0.031, 0.012, 12), RED, { p: [0.13, 0.36, 0.262], r: [PI / 2 - 0.1, 0, 0], line: 0.3 }); for (const s of [-1, 1]) part(d.head, G.sphere(0.035, 10), RED, { p: [s * 0.285, -0.11, 0.02], line: 0.6 }); } });
  // 横井係長：大きく前へ ながれる髪、緑の服、金の うで時計
  const Y = E.yoko = P.doll({ top: 0x1f8a70, bottom: 0x17604e, skin: 0xe9b98c, hairColor: 0x2a2230, brow: 1.8, shoes: 0x1a1a22, scale: 1.0, hair: (h, c) => { part(h, G.dome(0.293, 22, 0.52), c, { p: [0, 0.04, -0.035], r: [-0.4, 0, 0] }); part(h, G.sphere(0.17, 16), c, { p: [0.06, 0.27, 0.13], s: [1.55, 0.75, 1.15], r: [0.2, 0, -0.18] }); part(h, G.sphere(0.12, 14), c, { p: [0.27, 0.27, 0.16], s: [1.1, 0.8, 1], r: [0, 0, 0.5] }); for (const s of [-1, 1]) part(h, G.sphere(0.07), c, { p: [s * 0.255, 0.02, 0.02], s: [0.5, 1.3, 0.8] }); }, extra: d => { lapel(d, 0x18705b); part(d.body, G.cone(0.055, 0.3, 4), 0xf2c230, { p: [0, 0.35, 0.225], r: [-0.1, 0, 0], s: [1, 1, 0.35], line: 0.6 }); part(d.arms[0].el, G.torus(0.075, 0.02), 0xf2c230, { p: [0, -0.2, 0], r: [PI / 2, 0, 0], line: 0.6 }); } });
  for (const d of [B, Y]) { addDoll(d, root); d.root.visible = false; }
}

// ================================================================ 部品
export function chair(c = 0x3b6fb5) {
  const g = group(null); for (let i = 0; i < 5; i++) { const a = i * PI * 0.4; part(g, G.cap(0.03, 0.24, 8), DARK, { p: [Math.sin(a) * 0.15, 0.08, Math.cos(a) * 0.15], r: [PI / 2, 0, -a] }); part(g, G.sphere(0.045, 10), 0x22252c, { p: [Math.sin(a) * 0.3, 0.045, Math.cos(a) * 0.3] }); }
  part(g, G.cyl(0.035, 0.035, 0.26), STEEL, { p: [0, 0.21, 0] }); part(g, G.round(0.52, 0.52, 0.1, 0.12), c, { p: [0, 0.36, 0], r: [PI / 2, 0, 0] }); part(g, G.round(0.48, 0.54, 0.09, 0.12), c, { p: [0, 0.76, -0.27], r: [-0.1, 0, 0] }); part(g, G.box(0.08, 0.3, 0.04), DARK, { p: [0, 0.5, -0.31] }); return bake(g);
}
/** ペットボトルのお茶。首の下が高さ0.19 */
export function bottle(face) {
  const g = group(null); part(g, G.lathe([[0, 0], [0.042, 0], [0.046, 0.02], [0.046, 0.15], [0.02, 0.2], [0.02, 0.225], [0, 0.225]], 14), TEA, { line: 0.7 }); part(g, G.cyl(0.0475, 0.0475, 0.085, 14), 0x2f8a4a, { p: [0, 0.085, 0], line: 0.5 }); part(g, G.cyl(0.024, 0.024, 0.03, 12), 0xffffff, { p: [0, 0.235, 0], line: 0.6 }); part(g, G.box(0.045, 0.055, 0.006), PAPER, { p: [0, 0.085, 0.047], line: 0.3 });
  if (face) { for (const s of [-1, 1]) { part(g, G.sphere(0.014, 8), 0xffffff, { p: [s * 0.017, 0.155, 0.04], line: 0.4 }); part(g, G.sphere(0.006, 6), 0x120d0a, { p: [s * 0.017, 0.155, 0.053], line: 0 }); part(g, G.cap(0.007, 0.05, 6), 0x2f8a4a, { p: [s * 0.022, -0.03, 0], line: 0.5 }); part(g, G.sphere(0.014, 8), 0xffffff, { p: [s * 0.022, -0.06, 0.008], s: [1, 0.6, 1.5], line: 0.5 }); part(g, G.cap(0.006, 0.05, 6), 0x2f8a4a, { p: [s * 0.065, 0.13, 0], r: [0, 0, s * -0.9], line: 0.5 }); } part(g, G.sphere(0.011, 8), 0x5a1216, { p: [0, 0.13, 0.046], s: [1.3, 0.8, 0.5], line: 0 }); } return bake(g);
}
export const cupW = () => { const g = group(null); part(g, G.cyl(0.036, 0.026, 0.075, 14), 0xffffff, { p: [0, 0.038, 0], line: 0.7 }); part(g, G.cyl(0.037, 0.037, 0.008, 14), 0x7fc4e8, { p: [0, 0.06, 0], line: 0 }); return bake(g); };
/** 紙の山 n枚ぶん。高さは n*0.016 */
export function pile(n, s = 1) { const g = group(null), c = [PAPER, 0xfff0d8, 0xe9f2fa, PAPER, 0xe8f6e4]; for (let i = 0; i < n; i++) part(g, G.box(0.3 * s, 0.014, 0.4 * s), c[i % 5], { p: [Math.sin(i * 2.7) * 0.025, 0.008 + i * 0.016, Math.cos(i * 1.9) * 0.02], r: [0, Math.sin(i * 1.3) * 0.16, 0], line: 0.5 }); return bake(g); }
/** 大きなハンコ。面は下（-y）で「却下」 */
function hanko() { const g = group(null); part(g, G.lathe([[0, 0], [0.42, 0], [0.42, 0.18], [0.3, 0.26], [0.17, 0.36], [0.15, 0.7], [0.24, 0.86], [0.2, 1.02], [0, 1.08]], 22), 0x8a4a2a, { line: 1.1 }); part(g, G.cyl(0.425, 0.425, 0.08, 24), RED, { p: [0, 0, 0] }); bake(g); const t = canvasTex(300, 300, (c, w) => { c.fillStyle = '#d8202f'; c.fillRect(0, 0, w, w); c.fillStyle = '#fffdf5'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 132px Dela, "Hiragino Sans", "Yu Gothic", sans-serif'; c.fillText('却下', w / 2, w / 2 + 8); }); part(g, new THREE.CircleGeometry(0.4, 26), flat(0xffffff, { map: t }), { p: [0, -0.043, 0], r: [PI / 2, 0, 0], line: 0 }); return g; }
/** 講師の絵（シュレッダー用） */
const portrait = () => canvasTex(300, 600, (c, w, h) => {
  c.fillStyle = '#fffdf5'; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = 8; c.lineJoin = c.lineCap = 'round'; const ball = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); };
  c.fillStyle = '#34343d'; for (const s of [-1, 1]) c.fillRect(150 + s * 34 - 20, 420, 40, 150); c.fillStyle = '#43434d'; c.beginPath(); c.moveTo(72, 450); c.quadraticCurveTo(76, 262, 150, 252); c.quadraticCurveTo(224, 262, 228, 450); c.closePath(); c.fill(); c.stroke();
  ball(150, 44, 32, '#1d1a20'); ball(150, 150, 92, '#1d1a20'); ball(150, 168, 82, '#f3c49b'); for (const s of [-1, 1]) { ball(150 + s * 32, 156, 22, '#fff'); ball(150 + s * 32, 156, 4, INK); c.beginPath(); c.moveTo(150 + s * 10, 134); c.lineTo(150 + s * 58, 112); c.stroke(); } c.fillStyle = '#5a1216'; c.beginPath(); c.ellipse(150, 218, 30, 14, 0, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#b87a48'; c.lineWidth = 12; c.beginPath(); c.moveTo(244, 440); c.lineTo(286, 130); c.stroke();
});
const NOTE = [0xffe14a, 0xff9ac0, 0x8fe07a, 0x7fd0f0, 0xffb45a];
const notes = (parent, list, s = 0.24, from = 0) => { list.forEach(([y, z, x = 0], n) => { const i = n + from; part(parent, G.box(0.012, s, s), NOTE[(i * 7) % 5], { p: [x, y, z], r: [Math.sin(i * 3.1) * 0.1, 0, Math.sin(i * 1.7) * 0.05], line: 0.7 }); part(parent, G.box(0.014, 0.012, s * 0.62), 0x3a3f4a, { p: [x + 0.002, y + 0.04, z], line: 0 }); part(parent, G.box(0.014, 0.012, s * 0.45), 0x3a3f4a, { p: [x + 0.002, y - 0.02, z + 0.02], line: 0 }); }); return bake(parent); };

function room() {
  const g = E.g = group(null), st = group(g), r = O.rm; g.add(r.g); r.g.rotation.y = PI; for (const o of [r.table, r.sofa, r.swv, r.gon, ...r.chairs]) o.visible = false;
  // おくの壁と幕
  const Z = -3.25; part(st, G.box(7, 3, 0.1), 0xe7ecdf, { p: [0, 1.5, Z] }); part(st, G.box(7, 0.9, 0.12), 0x9fb9c4, { p: [0, 0.45, Z + 0.01] }); part(st, G.box(7, 0.05, 0.15), 0x6d8796, { p: [0, 0.92, Z + 0.01] }); part(st, G.cyl(0.06, 0.06, 2.3, 12), DARK, { p: [0, 2.72, Z + 0.12], r: [0, 0, PI / 2] }); part(st, G.cap(0.03, 2.05, 8), DARK, { p: [0, 1.32, Z + 0.1], r: [0, 0, PI / 2] });
  let sc; const tx = canvasTex(640, 420, c => { sc = c; }); E.screen = part(g, new THREE.PlaneGeometry(2.06, 1.36), flat(0xffffff, { map: tx }), { p: [0, 2.02, Z + 0.1], line: 1.2 });
  /** 幕の字を かえる */
  E.slide = (...L) => { sc.fillStyle = '#ffffff'; sc.fillRect(0, 0, 640, 420); if (L.length) { sc.fillStyle = '#1f4f9e'; sc.fillRect(0, 0, 640, 26); sc.fillStyle = '#f2c230'; sc.fillRect(0, 394, 640, 26); } sc.fillStyle = INK; sc.textAlign = 'center'; sc.textBaseline = 'middle'; const row = 350 / Math.max(1, L.length); L.forEach((s, i) => { const f = p => { sc.font = `900 ${p}px Dela, "Hiragino Sans", "Yu Gothic", sans-serif`; }, px = Math.min(104, row * 0.76); f(px); const m = sc.measureText(s).width; if (m > 570) f(px * 570 / m); sc.fillText(s, 320, 38 + row * (i + 0.5)); }); tx.needsUpdate = true; };
  E.torn = group(g, [0, 1.95, Z + 0.13]); for (let i = 0; i < 11; i++) part(E.torn, G.cone(0.2, 0.78, 3), 0x17110e, { p: [Math.sin(i * 0.571) * 0.24, Math.cos(i * 0.571) * 0.3, 0], r: [0, 0, -i * 0.571], s: [1, 1, 0.05], line: 0 }); part(E.torn, G.cyl(0.4, 0.4, 0.02, 12), 0x17110e, { r: [PI / 2, 0, 0], line: 0 }); bake(E.torn);
  // 映写機と光
  const pj = group(g, [0, 2.72, 0.1]); part(pj, G.round(0.42, 0.17, 0.42, 0.04), 0xf0f1ee, {}); part(pj, G.cyl(0.07, 0.07, 0.08, 14), 0x7fd0f0, { p: [0.08, -0.01, -0.23], r: [PI / 2, 0, 0] }); part(pj, G.cyl(0.03, 0.03, 0.24), DARK, { p: [0, 0.18, 0] }); bake(pj);
  const bg = new THREE.CylinderGeometry(0.05, 1.05, 3.1, 4, 1, true); bg.rotateY(PI / 4); bg.rotateX(PI / 2 - 0.2); E.beam = part(g, bg, new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }), { p: [0.02, 2.36, -1.62], line: 0 });
  // 影：キツネの手と、講師
  const blk = (o, geo, p, r, s) => part(o, geo, 0x17151a, { p, r, s, flat: true, line: 0 }); E.fox = group(g, [0, 1.95, Z + 0.12]); blk(E.fox, G.sphere(0.13, 12), [0, 0, 0], [0, 0, 0], [1.5, 0.8, 0.04]); for (const s of [0, 1]) blk(E.fox, G.cone(0.05, 0.22, 4), [0.08 + s * 0.09, 0.15, 0], [0, 0, -0.1], [1, 1, 0.1]); blk(E.fox, G.cone(0.06, 0.24, 4), [-0.26, -0.02, 0], [0, 0, PI / 2], [1, 1, 0.1]); blk(E.fox, G.box(0.14, 0.4, 0.01), [0.1, -0.25, 0]);
  E.kage = group(g, [0, 1.4, Z + 0.12]); blk(E.kage, G.sphere(0.2, 18), [0, 0.86, 0], [0, 0, 0], [1, 1, 0.03]); blk(E.kage, G.sphere(0.1, 14), [0, 1.12, 0], [0, 0, 0], [1.1, 0.9, 0.05]); blk(E.kage, G.lathe([[0, 0], [0.25, 0], [0.24, 0.35], [0.1, 0.68], [0, 0.7]]), [0, 0, 0], [0, 0, 0], [1, 1, 0.03]); blk(E.kage, G.cap(0.05, 0.4, 8), [0.32, 0.55, 0], [0, 0, -0.9], [1, 1, 0.1]); blk(E.kage, G.cyl(0.018, 0.018, 0.8, 6), [0.56, 0.9, 0], [0, 0, -0.35]);
  // 長い机（まん中が z=-0.5）
  const tb = E.table = group(g, [0, 0, -0.52]); part(tb, G.round(0.86, 3.0, 0.07, 0.16), WOOD, { p: [0, TOP - 0.035, 0], r: [-PI / 2, 0, 0], line: 1.2 }); part(tb, G.box(0.4, 0.012, 2.4), 0x9a5f36, { p: [0, TOP, 0], line: 0 }); for (const z of [-1.05, 1.05]) { part(tb, G.box(0.14, TOP - 0.08, 0.14), 0x8a5530, { p: [0, (TOP - 0.08) / 2, z] }); part(tb, G.box(0.7, 0.06, 0.2), 0x8a5530, { p: [0, 0.04, z] }); } bake(tb);
  E.docs = group(g); for (const [x, z, a] of [[0, -1.72, 0], [-0.25, -1.3, 1.2], [-0.25, -0.42, 1.4], [0.25, -1.3, -1.2], [0.25, -0.42, -1.4]]) { part(E.docs, G.box(0.21, 0.012, 0.29), PAPER, { p: [x, TOP + 0.008, z], r: [0, a, 0], line: 0.6 }); for (let i = 0; i < 4; i++) part(E.docs, G.box(0.14 - (i % 2) * 0.04, 0.004, 0.012), 0x6d7885, { p: [x + Math.sin(a) * (0.08 - i * 0.05), TOP + 0.016, z + Math.cos(a) * (0.08 - i * 0.05) * -1], r: [0, a, 0], line: 0 }); } bake(E.docs);
  // いす：部長、左3、右3
  E.chairs = [...Object.values(SEAT), ...EMPTY].map(([x, z, a], i) => { const c = chair(i ? x < 0 ? 0x3b6fb5 : 0x5f8f6a : 0xb5232f); g.add(c); c.seat = [x, z, a]; return c; });
  // ホワイトボードは会社訪問の物。左おくへ
  r.wb.position.set(2.35, 0, 2.2);
  // シュレッダー
  const sh = E.shred = group(g, [2.05, 0, -2.3], [0, -0.55, 0]); part(sh, G.round(0.86, 0.7, 0.52, 0.05), 0x55606e, { p: [0, 0.36, 0] }); part(sh, G.box(0.6, 0.42, 0.02), 0xcfe3ea, { p: [0, 0.34, 0.265], line: 0.7 }); for (let i = 0; i < 14; i++) part(sh, G.box(0.03, 0.2 + (i % 3) * 0.05, 0.02), i % 3 ? PAPER : 0xe9f2fa, { p: [-0.26 + i * 0.04, 0.26, 0.274 + (i % 3) * 0.006], r: [0, 0, Math.sin(i * 2) * 0.4], line: 0 }); part(sh, G.round(0.92, 0.26, 0.58, 0.05), 0xe2e6ea, { p: [0, 0.84, 0] }); part(sh, G.box(0.74, 0.012, 0.06), 0x17110e, { p: [0, 0.975, 0], line: 0.4 }); part(sh, G.sphere(0.03, 8), 0x5fd06a, { p: [0.36, 0.88, 0.3], line: 0.5 }); bake(sh); inside('シュレッダー', 0.5, 0.11, { bg: '#ffd21f' }, [-0.1, 0.86, 0.3], null, sh);
  const pt = portrait(), sm = new THREE.MeshBasicMaterial({ map: pt, side: THREE.DoubleSide }), N = 9; E.pic = group(g, [2.05, 0.98, -2.3], [0, -0.55, 0]); E.strips = Array.from({ length: N }, (_, i) => { const q = new THREE.PlaneGeometry(0.8 / N, 1.6), u = q.attributes.uv; for (let j = 0; j < 4; j++) u.setX(j, (i + u.getX(j)) / N); return part(E.pic, q, sm, { p: [(i - (N - 1) / 2) * 0.8 / N, 0.8, i * 0.004], line: 0 }); });
  // 特大の針の箱（外の箱と、中の引き出し）
  const hb = E.hari = group(g, [2.55, 0, -0.75], [0, -0.85, 0]), sl = group(hb), B = 0x2f6fb0; for (const s of [-1, 1]) part(sl, G.box(1.08, 2.06, 0.04), B, { p: [0, 1.04, s * 0.36] }); part(sl, G.box(1.08, 0.04, 0.72), B, { p: [0, 2.06, 0] }); part(sl, G.box(1.08, 0.04, 0.72), B, { p: [0, 0.03, 0] }); bake(sl); inside('ホチキスの針\n特 大\n１人 入り', 0.9, 1.1, { bg: '#ffd21f', fg: '#d8202f' }, [0, 1.2, 0.39], null, sl);
  E.tray = group(hb); part(E.tray, G.box(1.0, 1.94, 0.03), PAPER, { p: [0, 1.03, -0.31] }); for (const s of [-1, 1]) part(E.tray, G.box(0.03, 1.94, 0.62), PAPER, { p: [s * 0.5, 1.03, 0] }); part(E.tray, G.box(1.0, 0.03, 0.62), PAPER, { p: [0, 0.07, 0] }); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { part(E.tray, G.cap(0.025, 1.3, 8), STEEL, { p: [s * 0.4, 1.05, -0.24 + i * 0.09] }); } for (let i = 0; i < 3; i++) part(E.tray, G.cap(0.025, 0.78, 8), STEEL, { p: [0, 1.72, -0.24 + i * 0.09], r: [0, 0, PI / 2] }); bake(E.tray);
  // 見本の巨大ボトル
  const bt = E.big = group(g, [-2.6, 0, -0.7], [0, 0.75, 0]); part(bt, G.lathe([[0, 0], [0.5, 0], [0.54, 0.08], [0.54, 1.25], [0.22, 1.72], [0.22, 1.86], [0, 1.86]], 26), TEA, { line: 1.1 }); part(bt, G.cyl(0.552, 0.552, 0.72, 26), 0x2f8a4a, { p: [0, 0.72, 0] }); part(bt, G.torus(0.235, 0.03), TEA, { p: [0, 1.7, 0], r: [PI / 2, 0, 0] }); bake(bt); inside('ごくろう茶\n見本', 0.62, 0.5, {}, [0, 0.72, 0.565], null, bt); E.cap = part(g, G.cyl(0.26, 0.26, 0.2, 18), 0xffffff, { p: [-2.6, 1.93, -0.7] });
  E.tea = part(g, G.cyl(0.12, 0.2, 1, 14), TEA, { p: [-2.6, 2.2, -0.7] });
  // 付せんの壁（左）。cover は、講師をかくす分
  const WX = -3.44; const nl = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) nl.push([0.35 + i * 0.27, -0.25 + j * 0.27]); E.wall = notes(group(g, [WX, 0, 0]), nl.filter(([, z]) => z < 0.42 || z > 1.02)); E.cover = Array.from({ length: 27 }, (_, i) => { const h = group(g), y = 0.18 + (i / 3 | 0) * 0.235, z = 0.48 + (i % 3) * 0.235; notes(h, [[0, 0]], 0.25, i); h.home = [WX + 0.72, y, z]; return h; });
  const s = C.sen; E.memo = [group(s.body), group(s.head)]; for (const [x, y, z, c, r] of [[-0.12, 0.4, 0.24, 0, 0.2], [0.13, 0.25, 0.26, 1, -0.2], [-0.05, 0.12, 0.27, 2, 0.1]]) part(E.memo[0], G.box(0.13, 0.13, 0.01), NOTE[c], { p: [x, y, z], r: [-0.1, x, r], line: 0.5 }); inside('急ぎ', 0.15, 0.13, { bg: '#ffe14a', fg: '#d8202f' }, [0.0, 0.2, 0.25], [-0.45, 0, 0.12], E.memo[1]);
  // 大きなハンコ、壁の穴
  E.hanko = hanko(); g.add(E.hanko); E.mark = board('却下', 0.3, 0.17, { fg: '#d8202f', edge: 0 }); E.hole = group(g, [0, 0, Z + 0.17]); const HC = 0x7fd0f0; for (const q of [part(E.hole, G.sphere(0.36, 18), HC, { p: [0, 2.25, 0], s: [1, 1, 0.02] }), part(E.hole, G.round(0.85, 0.95, 0.02, 0.2), HC, { p: [0, 1.62, 0] }), part(E.hole, G.round(0.95, 0.4, 0.02, 0.1), HC, { p: [0, 1.15, 0] }), ...[-1, 1].flatMap(k => [part(E.hole, G.cap(0.1, 0.55, 8), HC, { p: [k * 0.55, 2.15, 0], r: [0, 0, k * -0.7], s: [1, 1, 0.1] }), part(E.hole, G.cone(0.14, 0.5, 3), HC, { p: [k * 0.5, 1.5, 0], r: [0, 0, -k * 1.7], s: [1, 1, 0.05] })])]) q.material = flat(HC);
  bake(st);
}

// ================================================================ 作る・もどす
export function build(root) {
  const keep = { ...O }; F.build(root); room(); root.add(E.g); O.lob.g.visible = false; people(root); mine = { ...O }; if (keep.rm) other = keep;
}
/** 会議に出る人 */
export const cast = () => ({ bu: E.bu, sha: O.sha, ka: O.ka, yoko: E.yoko, sen: O.sen });
export const all = () => Object.values(cast());
const SITP = { lk: -1.22, rk: -1.22, bow: 0, lx: -0.75, rx: -0.75, le: -0.6, re: -0.6, lz: -0.05, rz: 0.05, nod: 0, tilt: 0, turn: 0, lean: 0, twist: 0, hop: 0 };
export function sitAt(d, x, z, a, y = 0) { d.root.rotation.order = 'XYZ'; sitDown(d, [x, y - 0.02, z], a); d.set(SITP, true); d.snappy = 11; d.update(0.001); return d; }
export function standAt(d, x, z, a = 0, y = 0) { d.root.rotation.order = 'XYZ'; stand(d, [x, y, z], a); d.set({ nod: 0, tilt: 0, turn: 0, lean: 0, twist: 0 }, true); d.snappy = 11; d.update(0.001); return d; }
/** みんなを、いつもの席へ。who を書くと、その人だけ */
export function seat(who) { const c = cast(); for (const k in c) { const d = c[k]; if (who && !who.includes(k)) { d.root.visible = false; continue; } d.root.scale.setScalar(d.o.scale ?? 1); sitAt(d, ...SEAT[k]); d.look = null; d.mood = 'calm'; } chairs(); }
export function chairs() { E.chairs.forEach(c => { const [x, z, a] = c.seat; c.visible = true; c.position.set(x, 0, z); c.rotation.set(0, a, 0); c.scale.setScalar(1); }); }
export function tidyRoom() {
  E.slide('本日の会議', '次の会議の', '日を決める'); for (const k of ['torn', 'fox', 'kage', 'pic', 'tea', 'hanko', 'hole']) E[k].visible = false; E.hanko.scale.setScalar(1); E.hanko.rotation.set(0, 0, 0); E.g.add(E.hanko); E.mark.removeFromParent(); E.memo.forEach(m => { m.visible = false; }); E.table.visible = E.docs.visible = E.big.visible = E.hari.visible = E.shred.visible = E.wall.visible = E.screen.visible = E.beam.visible = true; E.table.scale.setScalar(1); E.table.position.set(0, 0, -0.52); E.table.rotation.set(0, 0, 0);
  E.tray.position.set(0, 0, 0); E.cap.visible = true; E.cap.position.set(-2.6, 1.93, -0.7); E.cap.rotation.set(0, 0, 0); E.big.rotation.set(0, 0.75, 0); E.cover.forEach(h => { h.visible = false; h.position.set(...h.home); h.rotation.set(0, 0, 0); }); O.rm.wb.position.set(2.35, 0, 2.2); O.rm.wb.rotation.y = WB - PI; O.rm.panel.visible = true;
}
const WB = 0.75;
export function reset() { F.reset(); O.lob.g.visible = false; for (const o of [O.rm.table, O.rm.sofa, O.rm.swv, O.rm.gon, ...O.rm.chairs]) o.visible = false; tidyRoom(); for (const d of [E.bu, E.yoko]) { d.root.scale.setScalar(d.o.scale); d.mood = 'calm'; d.look = null; d.rest(); } chairs(); all().forEach(d => { d.root.visible = false; }); }

// ================================================================ 講師の登場
const S = () => C.sen, DOWN = { lx: 0.02, rx: 0.02, le: 0, re: 0, lz: -0.04, rz: 0.04, lk: 0, rk: 0, hide: 1 };
const knock = async (f, n = 2) => { for (let i = 0; i < n; i++) { audio.play('step'); shake(0.4); await tween(0.13, k => f(Math.sin(k * PI))); } };
const duck = on => { E.bu.set({ bow: on ? 1.0 : 0 }); };
export const SPOTS = {
  // 幕にうつった影（キツネの手）が、大きな講師の影になり、幕をやぶって机の上へ
  映写の影: { place: 'kaigi', async in() {
    E.slide(); const d = full([0, 0.9, -3.05], 0.9, [0, 0, 0], { ...DOWN, lx: -1.4, rx: -1.4 }); d.root.visible = false; await hop([0, 1.75, 1.25], [0, 1.62, -3]); E.fox.visible = true; E.fox.scale.setScalar(0.9); audio.play('tap'); await tween(0.36, k => { E.fox.position.x = Math.sin(k * 9) * 0.2; E.fox.rotation.z = Math.sin(k * 14) * 0.15; }, ease.lin); E.fox.visible = false; E.kage.visible = true; audio.play('launch', { volume: 0.5 }); await tween(0.42, k => { E.kage.scale.setScalar(0.25 + k * 0.85); }, ease.in); duck(true); audio.play('crash'); audio.play('envelope'); shake(1.1); E.kage.visible = false; E.torn.visible = true; pop(d); d.root.visible = true; debris([0, 1.9, -3], 12, 4, [PAPER, 0xe9f2fa], 0.5);
    await jump(d.root, [0, TOP, -1.35], 0.34, 0.12); d.rest(); land(); return d; }, async out() { audio.play('whoosh'); await jump(S().root, [0, 0.9, -3.05], 0.28, 0.15); S().root.visible = false; E.torn.visible = false; E.kage.visible = true; await tween(0.28, k => { E.kage.scale.setScalar(1.1 * (1 - k) + 0.01); }, ease.in); E.kage.visible = false; duck(false); E.slide('本日の会議', '次の会議の', '日を決める'); } },
  // シュレッダーが逆に回り、細切れの紙が のぼって、講師の絵に組み上がる
  逆回しシュレッダー: { place: 'kaigi', async in() {
    const T = E.strips, p = [2.05, 0.98, -2.3], X = T.map(m => m.position.x); await hop([1.12, 1.8, 0.1], [2.0, 1.55, -2.3]); E.pic.visible = true; E.pic.rotation.y = -0.55; T.forEach(m => { m.visible = true; m.position.y = -0.85; }); audio.play('fridge'); audio.play('slide'); let n = 0; await tween(0.85, k => { E.shred.position.x = 2.05 + Math.sin(k * 70) * 0.012; T.forEach((m, i) => { const u = Math.max(0, Math.min(1, k * 2 - ((i * 4) % 9) * 0.11)); m.position.y = -0.85 + 1.65 * u; m.position.x = X[i] + Math.sin(u * PI) * Math.sin(i * 5) * 0.25; m.rotation.z = Math.sin(u * PI) * Math.sin(i * 3) * 0.5; }); if (k * 6 > n) { n++; audio.play('chopsticks', { volume: 0.5 }); } }, ease.lin); audio.play('clap'); await wait(0.12); audio.play('whoosh'); await tween(0.3, k => { E.pic.rotation.y = -0.55 + k * PI * 4; }, ease.in); E.pic.visible = false;
    const d = full(p, 0.84, [0, -0.45, 0], DOWN); pop(d); audio.play('boing'); shake(0.9); puff([p[0], 1.7, p[2] + 0.3], 8, 0.9); debris([p[0], 1.8, p[2] + 0.2], 12, 4, [PAPER, 0xe9f2fa, 0x43434d], 0.35); d.rest(); return d; }, async out() { S().root.visible = false; E.pic.visible = true; E.pic.rotation.y = -0.55; E.strips.forEach(m => { m.position.y = 0.8; m.rotation.z = 0; }); audio.play('slide'); await tween(0.4, k => E.strips.forEach((m, i) => { m.position.y = 0.8 - 1.65 * Math.min(1, k * (1 + (i % 3) * 0.25)); }), ease.in); E.pic.visible = false; } },
  // 特大ホチキスの箱が すべって開き、針といっしょに、針の形で入っている
  針の箱: { place: 'kaigi', async in() {
    const h = E.hari, a = -0.85, w = x => [2.55 + Math.cos(a) * x + Math.sin(a) * 0.06, 0.1, -0.75 - Math.sin(a) * x + Math.cos(a) * 0.06]; const d = full(w(0), 0.88, [0, a, 0], DOWN); E.chairs[6].visible = false; await hop([0.55, 1.65, 1.35], [2.25, 1.2, -0.75]); await knock(k => { h.rotation.z = k * 0.05; }); audio.play('slide'); await tween(0.3, k => { E.tray.position.x = -1.02 * k; d.root.position.set(...w(-1.02 * k)); }, ease.back); audio.play('chopsticks'); shake(0.6); d.set({ lx: -1.5, rx: -1.5 }); await wait(0.28); audio.play('boing'); pop(d); debris([1.7, 1.4, -0.9], 9, 4, [STEEL, 0xe2e8ee], 0.3); d.rest(); await jump(d.root, [1.45, 0, -0.45], 0.3, 0.3, [0, -0.5, 0]); land(); return d; }, async out() { const h = [2.55 - Math.cos(-0.85) * 1.02, 0.1, -0.75 + Math.sin(-0.85) * 1.02]; audio.play('whoosh'); S().set(DOWN); await jump(S().root, h, 0.24, 0.3); const p = S().root.position.clone(); await tween(0.22, k => { E.tray.position.x = -1.02 * (1 - k); S().root.position.lerpVectors(p, new V3(2.55, 0.1, -0.75), k); }, ease.in); audio.play('fusumaBang', { volume: 0.6 }); E.chairs[6].visible = true; } },
  // 壁の付せんが、いっせいに はがれる。その下に、ずっと立っていた
  付せんの壁: { place: 'kaigi', async in() {
    const N = E.cover, d = full([-3.18, 0, 0.72], 0.98, [0, PI / 2, 0], DOWN); E.memo.forEach(m => { m.visible = true; }); N.forEach(h => { h.visible = true; h.position.set(...h.home); h.rotation.set(0, 0, 0); }); await hop([-0.85, 1.6, 1.75], [-3.1, 1.18, 0.68]); audio.play('envelope'); await tween(0.4, k => N.forEach((h, i) => { h.rotation.z = Math.max(0, Math.sin(k * 20 + i)) * 0.25; }), ease.lin); audio.play('whoosh'); audio.play('bag'); shake(0.6); pop(d); d.set({ lz: -1.1, rz: 1.1 }); await tween(0.42, k => N.forEach((h, i) => { const u = Math.max(0, k * 1.5 - (i % 9) * 0.05), [x, y, z] = h.home; h.position.set(x + u * (1.0 + (i % 4) * 0.4), y + Math.sin(u * 2) * 0.5 + ((i * 7) % 5 - 2) * 0.15 * u, z + ((i % 3) - 1) * u * 1.5); h.rotation.set(u * 5 + i, u * 6, u * 3); }), ease.lin); N.forEach(h => { h.visible = false; }); d.rest(); await move(d.root, { p: [-2.72, 0, 0.78], r: [0, 1.15, 0] }, 0.16, ease.back); land(); return d; }, async out() { const d = S(); audio.play('step'); await move(d.root, { p: [-3.18, 0, 0.72], r: [0, PI / 2, 0] }, 0.18); audio.play('envelope'); E.cover.forEach((h, i) => { h.visible = true; h.rotation.set(0, 0, 0); h.position.set(h.home[0] + 0.8, h.home[1], h.home[2]); move(h, { p: h.home }, 0.1 + (i % 5) * 0.03, ease.in).catch(() => {}); }); await wait(0.26); d.root.visible = false; E.cover.forEach(h => { h.visible = false; }); E.memo.forEach(m => { m.visible = false; }); } },
  // 見本の巨大ボトルのふたが飛び、お茶といっしょに 細長くなって噴き出す
  巨大ボトル: { place: 'kaigi', async in() {
    const X = -2.6, Z = -0.7, b = E.big, d = full([X, 0.2, Z], 0.9, [0, 0.6, 0], DOWN); d.root.visible = false; await hop([-1.05, 1.8, 1.35], [-2.35, 1.45, -0.6]); await knock(k => { b.rotation.z = k * 0.07; E.cap.position.y = 1.93 + k * 0.05; E.cap.position.x = X - k * 0.12; }, 3); b.rotation.z = 0; audio.play('clap'); audio.play('launch'); shake(1); jump(E.cap, [-0.4, 0.15, 1.0], 0.6, 0.9, [7, 2, 9]).then(() => { E.cap.visible = false; }, () => {}); E.tea.visible = true; d.root.visible = true; pop(d);
    await tween(0.3, k => { E.tea.scale.set(1, 0.1 + k * 0.9, 1); E.tea.position.y = 1.8 + k * 0.45; d.root.position.y = 0.2 + k * 1.2; d.root.scale.set(0.22 + k * 0.1, 1.05, 0.22 + k * 0.1); }, ease.out); debris([X, 2.2, Z + 0.1], 12, 3, [TEA, 0xc4d66a], 0.35); d.rest(); const o = d.root.position.clone(); audio.play('boing'); await tween(0.32, k => { d.root.position.set(o.x + 0.42 * k, o.y * (1 - k) + Math.sin(k * PI) * 0.4, o.z + 0.65 * k); d.root.scale.set(0.32 + 0.62 * k, 1.05 - 0.09 * k, 0.32 + 0.62 * k); E.tea.scale.set(1 - k * 0.7, 1 - k * 0.9, 1 - k * 0.7); E.tea.position.y = 2.25 - k * 0.4; }, ease.lin); E.tea.visible = false; d.root.scale.setScalar(0.96); land(); return d; }, async out() { const d = S(), o = d.root.position.clone(); audio.play('whoosh'); await tween(0.34, k => { d.root.position.set(o.x - 0.42 * Math.min(1, k * 1.6), k < 0.62 ? 1.9 * k / 0.62 : 1.9 - (k - 0.62) * 4.4, o.z - 0.65 * Math.min(1, k * 1.6)); const s = Math.max(0.22, 0.96 - k * 1.2); d.root.scale.set(s, 0.96, s); }, ease.lin); d.root.visible = false; audio.play('gulp'); E.cap.visible = true; E.cap.rotation.set(0, 0, 0); E.cap.position.set(-2.6, 2.7, -0.7); await move(E.cap, { p: [-2.6, 1.93, -0.7] }, 0.15, ease.in); audio.play('step'); } },
  // ホワイトボードが、こまのように回り、うらにつかまっていた
  回るホワイトボード: { place: 'kaigi', async in() {
    const w = O.rm.wb, X = -2.35, Z = -2.2, d = full([X, -9, Z], 0.98, [0, 0, 0], { ...DOWN, lz: -1.2, rz: 1.2 }), at = a => { w.rotation.y = a - PI; d.root.position.set(X - Math.sin(a) * 0.3, 0.1, Z - Math.cos(a) * 0.3); d.root.rotation.y = a + PI; }; at(WB); await hop([-1.25, 1.68, -0.2], [-2.3, 1.22, -2.2]); audio.play('chopsticks'); await wait(0.18); audio.play('slide'); audio.play('whoosh', { delay: 0.25 }); await tween(0.75, k => { at(WB + PI * 7 * k); }, ease.out); audio.play('fusumaBang', { volume: 0.7 }); shake(0.8); pop(d); d.rest(); await move(d.root, { p: [-2.04, 0, -1.85], r: [0, WB - 0.1, 0] }, 0.15, ease.out); d.root.rotation.y = WB - 0.1; land(); return d; }, async out() { const w = O.rm.wb, d = S(); audio.play('slide'); await tween(0.4, k => { const a = WB + PI + PI * 3 * k; w.rotation.y = a - PI; d.root.position.set(-2.35 - Math.sin(a) * 0.3, 0.1, -2.2 - Math.cos(a) * 0.3); d.root.rotation.y = a + PI; }, ease.io); w.rotation.y = WB - PI; } },
};
for (const k in SPOTS) SPOTS[k].stop = () => { E.memo.forEach(m => { m.visible = false; }); };

// ================================================================ ぶっ飛ぶ
const start = () => { swapIn(); hush(); tidyRoom(); F.reset(); O.lob.g.visible = false; for (const o of [O.rm.table, O.rm.sofa, O.rm.swv, O.rm.gon, ...O.rm.chairs]) o.visible = false; tidyRoom(); only('kaigi'); seat(); flash('#fff', 1); const d = C.self; d.root.rotation.order = 'XYZ'; d.root.rotation.set(0, 0, 0); d.root.scale.setScalar(1); d.rest(); d.set({ lk: 0, rk: 0, bow: 0, nod: 0, tilt: 0, lean: 0, twist: 0 }, true); d.root.visible = true; d.mood = 'shock'; d.look = null; d.snappy = 30; return d; };
export const BLASTS = {
  // 巨大ハンコを おでこに おされ、もう一発で、窓の外へ「却下」
  async 却下ハンコ() {
    const d = start(), B = E.bu, H = E.hanko; d.root.position.set(1.95, 0, 0.45); d.look = view.pos; standAt(B, 1.1, 0.35, PI / 2 - 0.35); B.mood = 'glare'; cut([1.35, 1.7, 2.75], [1.6, 1.15, 0.3]); H.visible = true; H.scale.setScalar(0.85); H.position.set(1.95, 2.75, 0.62); H.rotation.set(-0.35, 0, 0); B.set({ lx: -2.6, rx: -2.6, le: 0, re: 0 }); say(B, 'この人は……'); audio.play('launch', { volume: 0.5 }); await wait(0.75); hush();
    await tween(0.16, k => { H.position.y = 2.75 - k * 1.05; }, ease.in); audio.play('crash'); audio.play('step'); shake(1.4); d.root.scale.set(1.35, 0.45, 1.35); puff([1.95, 0.9, 0.8], 8, 1); await wait(0.2); await tween(0.2, k => { H.position.y = 1.7 + k * 1.0; d.root.scale.set(1.35 - k * 0.35, 0.45 + k * 0.55, 1.35 - k * 0.35); }, ease.out); d.head.add(E.mark); E.mark.position.set(0, 0.17, 0.262); E.mark.rotation.set(-0.35, 0, -0.1); audio.play('boing'); await wait(0.45); C.pic?.(0.42); say(B, '却下！！'); audio.bgm('doom');
    H.position.set(0.9, 1.25, 0.95); H.rotation.set(0, 0, 0.2); await move(H, { p: [0.35, 1.45, 1.1], r: [0, 0, 1.2] }, 0.4); audio.play('whoosh'); await move(H, { p: [1.6, 1.0, 0.6], r: [0, 0, PI / 2] }, 0.12, ease.in); audio.play('crash'); shake(1.6); flash('#fff', 0.8); hush(); d.set({ lx: -2.6, rx: -2.6, lz: -0.9, rz: 0.9, lk: -0.7, rk: 0.7 }); glide([1.0, 1.7, 2.6], [3.2, 1.6, 0.1], 0.25).catch(() => {}); await tween(0.3, k => { d.root.position.set(1.95 + 2.4 * k, k * 0.9, 0.45 - k * 0.3); d.root.rotation.set(k * 6, 0, -k * 5); H.position.x = 1.6 + k * 0.5; }, ease.lin); audio.play('crash'); shake(1.4); flash('#fff', 0.9);
    only('ext'); all().forEach(q => { q.root.visible = false; }); H.visible = false; O.ext.vend.visible = O.ext.box.visible = true; cut([6, 9, 25], [0, 13.5, 0]); debris([0, 13.5, 1.5], 12, 5, [0x8fc9e0, 0xd8f1f5, 0xffffff], 2.2); puff([0, 13.5, 1.2], 10, 3); await flyStar([0, 13.5, 1.5], [12, 32, 3], { arc: 2, big: 4.2 }); E.mark.removeFromParent();
  },
  // 長い机が 滑走路。消火器の いきおいで、いすごと離陸
  async 机から離陸() {
    const d = start(), c = E.chairs[6]; E.docs.visible = false; E.slide('まもなく', '離陸します'); const tk = part(E.g, G.cyl(0.1, 0.1, 0.42, 14), RED, {}), off = []; const at = (z, y = TOP) => { c.position.set(0, y, z); d.root.position.set(0, y - 0.18, z); tk.position.set(0, y + 0.72, z + 0.42); }; try {
      c.rotation.set(0, PI, 0); d.root.rotation.set(0, PI, 0); d.set({ lk: -1.5, rk: -1.5, lx: -1.5, rx: -1.5, le: 0, re: 0, lz: -0.3, rz: 0.3 }, true); at(0.55); cut([0.75, 2.35, 2.55], [-0.05, 1.05, -1.2]); all().forEach((q, i) => { q.look = d.head; q.mood = 'happy'; let t = i; off.push(onFrame(dt => { t += dt; if (q !== E.bu) q.set({ lx: -2.6 + Math.sin(t * 9) * 0.35, rx: -2.6 + Math.sin(t * 9) * 0.35, le: 0, re: 0 }); })); }); audio.play('chime'); say(E.bu, '次の会議まで、さようなら'); await wait(1.0); hush(); audio.play('launch'); let n = 0; await tween(0.7, k => { at(0.55 + k * 0.12); shake(k * 0.7); c.rotation.y = d.root.rotation.y = PI + Math.sin(k * 40) * 0.05; if (k * 5 > n) { n++; puff([0, TOP + 0.6, 1.25], 4, 0.7); audio.play('whoosh', { volume: 0.5 }); } }, ease.lin); C.pic?.(0.42); audio.bgm('doom'); duck(true); glide([0.2, 2.0, 2.2], [0, 1.6, -3.2], 0.5).catch(() => {}); n = 0;
      await tween(0.55, k => { at(0.67 - 3.7 * k, TOP + k * k * 0.75); if (k * 5 > n) { n++; puff([0, TOP + 0.5, 1.1 - 3.6 * k], 5, 0.7); } }, ease.in); audio.play('crash'); shake(1.7); flash('#fff', 0.9); c.visible = d.root.visible = tk.visible = false; E.hole.visible = true; E.screen.visible = E.beam.visible = false; debris([0, 1.8, -2.9], 12, 5, [0xe7ecdf, 0xffffff, 0x9fb9c4], 0.8); puff([0, 1.7, -2.9], 10, 1.4); await wait(0.75); duck(false); audio.play('twinkle'); const s = C.star; s.visible = true; s.position.set(0.12, 2.25, -3.02); await tween(0.8, k => { s.scale.setScalar(Math.sin(k * PI) * 0.42 + 0.001); s.rotation.z = k * 2.5; }, ease.lin); s.visible = false; all().forEach(q => { q.look = view.pos; }); say(E.bu, 'では、議題2へ'); await wait(1.1); hush();
    } finally { off.forEach(f => f()); tk.removeFromParent(); }
  },
};
