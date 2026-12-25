// 還暦の場所：贈り物売り場（お中元の set-gift.js の uri を使い回し）と、金びょうぶの祝いの座敷（自作）。人物、お祝いの小物、講師の登場、ぶっ飛び
// set-gift.js は作った物を M という1つの入れ物に入れる。まざらないよう、還暦で遊ぶ間だけ M の中身を入れかえ（swapIn）、終わったらもどす（swapOut）。set-ramen.js と同じやり方
import { THREE, G, part, group, bake, flat } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { C, full, jump, land, debris, puff, flyStar, splat, only, pop, STAND, lights } from './stage.js';
import { flash, hush, say } from './ui.js';
import * as J from './set-gift.js';
import { M, COL as C0, UHOME, SHOME, text, card, board, mk, put, cast, tint, gone, hako, kami, meAt } from './set-gift.js';
export { M, UHOME, SHOME, text, card, board, mk, put, cast, tint, gone, hako, kami, meAt };

export const K = {};
const PI = Math.PI, V3 = THREE.Vector3;
export const COL = { ...C0, AKA: 0xd8242c, KIN: 0xe8b830, TATAMI: 0xcdd49c };
const { WHITE, DARK, RED, YEL, PINK, SILVER, BROWN, GOLD, BLUE, AKA, KIN, WOOD } = COL;
export const KHOME = [[0.05, 1.65, 3.95], [0.05, 1.3, -1]];
let mine = null, other = null;
export const swapIn = () => { if (mine && M.uri !== mine.uri) { other = { ...M }; Object.assign(M, mine); } };
export const swapOut = () => { if (other) Object.assign(M, other); };
export const world = k => k === 'kai' ? K.kai : mine[k];

// ---------------------------------------------------------------- 小物
const dbl = c => new THREE.MeshToonMaterial({ color: c, side: THREE.DoubleSide });
/** 赤い ちゃんちゃんこ。人形の d.body に足す。k は大きさ */
export const vest = (c = AKA, k = 1.12) => mk(g => { part(g, G.lathe([[0.25, -0.06], [0.3, 0.1], [0.275, 0.34], [0.215, 0.5], [0.13, 0.57]]), c, { s: [k, 1, 0.92 * k] }); part(g, G.box(0.07, 0.56, 0.03), GOLD, { p: [0, 0.23, 0.262 * k], r: [-0.08, 0, 0], line: 0.5 }); for (const s of [-1, 1]) part(g, G.sphere(0.12, 12), c, { p: [s * 0.225 * k, 0.45, 0], s: [0.9, 1, 1] }); });
/** 赤い ずきん。d.head に足す */
export const zukin = (c = AKA) => mk(g => { part(g, G.dome(0.33, 20, 0.5), c, { p: [0, 0.08, -0.03], r: [-0.12, 0, 0], s: [1.08, 0.85, 1.08] }); part(g, G.torus(0.335, 0.035, 6.3, 26), GOLD, { p: [0, 0.09, -0.03], r: [PI / 2 - 0.12, 0, 0], line: 0.6 }); });
export const eyes = (g, y, z, w = 0.13, r = 0.07) => { for (const s of [-1, 1]) { part(g, G.sphere(r, 12), WHITE, { p: [s * w, y, z], s: [1, 1.2, 0.5], line: 0.7 }); part(g, G.sphere(r * 0.45, 8), DARK, { p: [s * w * 0.95, y - r * 0.15, z + r * 0.5], line: 0 }); } };
/** 火のついた ろうそく60本の ケーキ。原点は底。fl に 10本ずつの火が6つ */
export function cake(s = 1) {
  const g = group(null), P0 = []; g.b = mk(q => { part(q, G.cyl(0.74, 0.7, 0.05, 30), SILVER, { p: [0, 0.02, 0] }); [[0.62, 0], [0.45, 0.3], [0.28, 0.6]].forEach(([r, y], t) => { part(q, G.cyl(r, r, 0.3, 30), t % 2 ? PINK : 0xfffdf6, { p: [0, y + 0.19, 0] }); for (let i = 0, n = 16 - t * 4; i < n; i++) part(q, G.sphere(0.055, 8), t % 2 ? 0xfffdf6 : PINK, { p: [Math.cos(i / n * 6.283) * r, y + 0.33, Math.sin(i / n * 6.283) * r], s: [1.2, 0.7, 1.2], line: 0.4 }); const n = [28, 20, 12][t]; for (let i = 0; i < n; i++) { const a = i / n * 6.283, R = r - (t < 2 ? 0.085 : 0.07); P0.push([Math.cos(a) * R, y + 0.34, Math.sin(a) * R]); } }); P0.forEach((p, i) => part(q, G.cyl(0.013, 0.013, 0.13, 6), [RED, 0x3f8fd0, YEL][i % 3], { p: [p[0], p[1] + 0.065, p[2]], line: 0.3 })); });
  g.add(g.b); g.fl = [0, 1, 2, 3, 4, 5].map(k => { const f = mk(q => P0.forEach((p, i) => { if (i % 6 === k) { part(q, G.cone(0.026, 0.09, 6), 0xff8a1f, { p: [p[0], p[1] + 0.18, p[2]], line: 0 }); part(q, G.sphere(0.021, 6), 0xffe14a, { p: [p[0], p[1] + 0.15, p[2] + 0.008], line: 0 }); } })); g.add(f); return f; }); g.scale.setScalar(s); return g;
}
/** くす玉。原点は てっぺん。h[0/1].rotation.z = ∓ひらき */
export function kusu(r = 0.8) {
  const g = group(null), m = dbl(KIN), n = dbl(AKA); g.h = [-1, 1].map(s => { const q = group(g); part(q, G.dome(r, 24, 0.5), m, { p: [0, -r, 0], r: [0, 0, -s * PI / 2] }); const d = new THREE.Mesh(G.torus(r * 0.985, 0.045, 6.3, 30), n); d.position.set(s * 0.02, -r, 0); d.rotation.y = PI / 2; q.add(d); q.add(mk(w => { for (const [a, b] of [[0.55, 0.5], [0.55, -0.5], [1.0, 0]]) part(w, G.sphere(r * 0.17, 12), AKA, { p: [s * Math.sin(a) * Math.cos(b) * r, -r + Math.sin(b) * r * 0.9, Math.cos(a) * Math.cos(b) * r], s: [1, 1, 0.35], r: [0, s * a, 0], line: 0.5 }); })); return q; });
  g.add(mk(q => { part(q, G.cap(0.018, 3, 6), WHITE, { p: [0, 1.55, 0], line: 0.5 }); part(q, G.sphere(0.07, 10), AKA); })); g.open = k => g.h.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * k; }); return g;
}
/** 大きな だるま。中は空。原点は底 */
export const daruma = (s = 1) => { const g = mk(q => { part(q, G.sphere(0.72, 26), AKA, { p: [0, 0.78, 0], s: [1, 1.05, 0.95] }); part(q, G.sphere(0.5, 22), 0xfff0dc, { p: [0, 0.98, 0.29], s: [0.98, 0.72, 0.85], line: 0.6 }); for (const k of [-1, 1]) { part(q, G.cap(0.05, 0.22, 8), DARK, { p: [k * 0.2, 1.22, 0.62], r: [0.5, 0, PI / 2 + k * 0.35], line: 0 }); part(q, G.sphere(0.115, 14), WHITE, { p: [k * 0.19, 1.02, 0.65], s: [1, 1, 0.5], line: 0.8 }); part(q, G.cap(0.028, 0.2, 8), DARK, { p: [k * 0.17, 0.8, 0.68], r: [0, 0, PI / 2 - k * 0.4], line: 0 }); part(q, G.torus(0.16, 0.022, 4.4, 18), GOLD, { p: [k * 0.36, 0.42, 0.57], r: [0.35, k * 0.5, k], line: 0 }); } part(q, G.sphere(0.055, 10), DARK, { p: [-0.18, 1.02, 0.7], s: [1, 1, 0.5], line: 0 }); part(q, G.box(0.09, 0.5, 0.03), GOLD, { p: [0, 0.4, 0.62], r: [0.42, 0, 0], line: 0 }); }); g.scale.setScalar(s); return g; };
/** 大きな 折りづる。+x へ飛ぶ。羽は w[] */
export function tsuru(c = AKA) { const g = group(null); g.add(mk(q => { part(q, G.cone(0.42, 0.9, 4), c, { p: [0, 0.05, 0], r: [0, PI / 4, 0], s: [1.35, 0.7, 0.6] }); part(q, G.cone(0.13, 1.3, 4), c, { p: [0.85, 0.42, 0], r: [0, 0, -0.75], s: [1, 1, 0.5] }); part(q, G.cone(0.09, 0.4, 4), c, { p: [1.42, 0.8, 0], r: [0, 0, -2.1], s: [1, 1, 0.5] }); part(q, G.cone(0.13, 1.3, 4), c, { p: [-0.85, 0.42, 0], r: [0, 0, 0.75], s: [1, 1, 0.5] }); })); g.w = [-1, 1].map(s => { const w = group(g, [0, 0.1, s * 0.12]); w.add(mk(q => { part(q, G.cone(0.52, 1.35, 4), s > 0 ? 0xf0525a : c, { p: [0, 0.1, s * 0.62], r: [s * (PI / 2 - 0.12), 0, 0], s: [1, 1, 0.09] }); })); return w; }); return g; }
/** 母のバイク。+x が前 */
export const bike = () => mk(g => { for (const x of [-0.62, 0.62]) { part(g, G.torus(0.3, 0.085, 6.3, 26), DARK, { p: [x, 0.36, 0] }); part(g, G.cyl(0.12, 0.12, 0.1, 14), SILVER, { p: [x, 0.36, 0], r: [PI / 2, 0, 0], line: 0.6 }); } part(g, G.cap(0.17, 0.55, 14), AKA, { p: [0.12, 0.78, 0], r: [0, 0, PI / 2 + 0.15] }); part(g, G.round(0.62, 0.13, 0.28, 0.05), DARK, { p: [-0.42, 0.8, 0] }); part(g, G.round(0.42, 0.32, 0.26, 0.06), SILVER, { p: [0, 0.44, 0] }); part(g, G.cap(0.05, 0.75, 8), SILVER, { p: [-0.5, 0.3, 0.17], r: [0, 0, PI / 2] }); part(g, G.cap(0.03, 0.72, 8), SILVER, { p: [0.55, 0.72, 0], r: [0, 0, 0.35] }); part(g, G.cap(0.026, 0.6, 8), DARK, { p: [0.4, 1.1, 0], r: [PI / 2, 0, 0] }); part(g, G.sphere(0.12, 14), YEL, { p: [0.62, 0.95, 0] }); });
/** ざぶとん */
export const zabu = (c = 0x7a4fb0) => mk(g => { part(g, G.round(0.62, 0.62, 0.1, 0.08), c, { p: [0, 0.05, 0], r: [PI / 2, 0, 0] }); part(g, G.sphere(0.03, 8), WHITE, { p: [0, 0.105, 0], s: [1, 0.5, 1], line: 0.4 }); });

// ---------------------------------------------------------------- 人物
const LOOKS = {
  // 主役の母：バイク乗り。銀の短い髪、赤いスカーフ、紺の革ジャン
  haha: { top: 0x24345e, bottom: 0x2b3244, hairColor: 0xc9cedc, browColor: 0x7a7f92, brow: 1.3, shoes: 0x1f1f28, scale: 1.04, hair: (h, c) => { part(h, G.dome(0.3, 22, 0.54), c, { p: [0, 0.04, -0.045], r: [-0.45, 0, 0] }); for (let i = 0; i < 5; i++) part(h, G.cap(0.05, 0.2, 8), c, { p: [-0.1 + i * 0.06, 0.25 - i * 0.018, 0.13], r: [0.9, 0, -0.7 - i * 0.12] }); for (const s of [-1, 1]) part(h, G.sphere(0.035, 8), GOLD, { p: [s * 0.27, -0.09, 0.02], line: 0.5 }); }, extra: d => { part(d.body, G.torus(0.13, 0.055), AKA, { p: [0, 0.55, 0.02], r: [PI / 2, 0, 0] }); part(d.body, G.round(0.1, 0.3, 0.04, 0.03), AKA, { p: [0.1, 0.41, 0.22], r: [-0.2, 0, 0.2] }); part(d.body, G.box(0.02, 0.4, 0.02), GOLD, { p: [-0.03, 0.2, 0.24], r: [-0.05, 0, 0], line: 0 }); } },
  ani: { top: 0x3f9a62, bottom: 0x35507a, hairColor: 0x2b211c, glasses: 0x2a2422, hair: P.hair.short, scale: 1.05, extra: d => { for (const y of [0.16, 0.3]) part(d.body, G.torus(0.285 - Math.abs(y - 0.14) * 0.15, 0.016), WHITE, { p: [0, y, 0], r: [PI / 2, 0, 0], s: [1, 0.82, 1], line: 0 }); } },
  // 決めつける おじ：むらさきの羽織と、はねたひげ
  oji: { square: true, top: 0x5a3f9a, bottom: 0x3a3a48, hairColor: 0x2a2422, brow: 2.4, scale: 1.02, hair: (h, c) => { part(h, G.round(0.54, 0.2, 0.5, 0.08), c, { p: [0, 0.26, -0.03] }); for (const s of [-1, 1]) part(h, G.cap(0.028, 0.15, 8), c, { p: [s * 0.1, -0.095, 0.26], r: [0, 0, s * 1.15], line: 0.6 }); }, extra: d => { part(d.body, G.box(0.05, 0.5, 0.02), WHITE, { p: [-0.05, 0.3, 0.235], r: [-0.12, 0, -0.18], line: 0.4 }); part(d.body, G.box(0.05, 0.5, 0.02), WHITE, { p: [0.05, 0.3, 0.235], r: [-0.12, 0, 0.18], line: 0.4 }); part(d.body, G.sphere(0.07, 12), WHITE, { p: [0, 0.2, 0.26], s: [1, 1, 0.5] }); } },
  // 母の友人：ダンス仲間
  tomo: { top: 0xe85a9a, bottom: 0x4a4668, hairColor: 0x7a3f2a, scale: 0.98, hair: P.hair.bob, extra: d => { for (let i = 0; i < 9; i++) part(d.body, G.sphere(0.032, 8), WHITE, { p: [Math.cos(i * 0.7) * 0.15, 0.52 - Math.max(0, Math.sin(i * 0.7)) * 0.07, Math.sin(i * 0.7) * 0.14 + 0.03], line: 0.4 }); part(d.head, G.sphere(0.07, 10), YEL, { p: [0.2, 0.2, 0.14], s: [1, 1, 0.5] }); } },
  // 88さいの大おじ：黄色い着物、まっすぐな背すじ
  dai: { top: 0xf0c02a, bottom: 0x7a5a1a, hairColor: 0xf4f4f2, browColor: 0xf4f4f2, brow: 2.2, scale: 1.0, hair: (h, c) => { P.hair.father(h, c); part(h, G.cone(0.13, 0.36, 12), c, { p: [0, -0.32, 0.17], r: [PI + 0.2, 0, 0] }); }, extra: d => part(d.body, G.torus(0.28, 0.05), 0x9a5b32, { p: [0, 0.13, 0], r: [PI / 2, 0, 0], s: [1, 0.82, 1] }) },
};
function people(root) { const g = group(root); K.names = Object.keys(LOOKS); K.names.forEach(k => { K[k] = addDoll(P.doll(LOOKS[k]), g); K[k].root.visible = false; K[k].s0 = LOOKS[k].scale ?? 1; }); K.all = K.names.map(k => K[k]); }
export const away = () => gone(...K.all, ...M.all);

// ---------------------------------------------------------------- 祝いの座敷
function buildKai(root) {
  const g = K.kai = group(root), st = group(g);
  part(st, G.box(9, 0.1, 9), COL.TATAMI, { p: [0, -0.05, 0], line: 0 }); for (let i = 0; i < 5; i++) part(st, G.box(9, 0.006, 0.05), 0x5f8a4a, { p: [0, 0.003, -1.7 + i * 1.1], line: 0 }); for (let i = 0; i < 4; i++) part(st, G.box(0.05, 0.006, 1.1), 0x5f8a4a, { p: [(i % 2 ? 0.9 : -0.55), 0.003, -1.15 + i * 1.1], line: 0 });
  part(st, G.box(9, 9, 0.1), 0xf7e3bd, { p: [0, 4.5, -2.7], line: 0 }); part(st, G.box(9, 0.14, 0.1), BROWN, { p: [0, 2.42, -2.62], line: 0.6 });
  for (let i = 0; i < 18; i++) part(st, G.box(0.26, 2.3, 0.04), i % 2 ? AKA : WHITE, { p: [-2.21 + i * 0.26, 1.25, -2.6], line: 0 });
  K.byo = [0, 1, 2, 3].map(i => { const q = group(g, [-0.93 + i * 0.62, 0, -2.12]); q.add(mk(w => { part(w, G.box(0.64, 1.9, 0.04), DARK, { p: [0, 0.96, 0] }); part(w, G.box(0.58, 1.8, 0.045), KIN, { p: [0, 0.96, 0.004], line: 0 }); if (i === 2) part(w, G.cyl(0.2, 0.2, 0.01, 26), AKA, { p: [0, 1.5, 0.026], r: [PI / 2, 0, 0], line: 0 }); part(w, G.cap(0.05, 0.6, 8), BROWN, { p: [(i % 2 - 0.5) * 0.2, 0.4, 0.02], r: [0, 0, (i % 2 - 0.5) * 0.9], s: [1, 1, 0.3], line: 0 }); for (let k = 0; k < 3; k++) part(w, G.sphere(0.16, 12), 0x4f9a50, { p: [-0.12 + k * 0.12, 0.7 + (k + i) % 2 * 0.16, 0.022], s: [1.25, 0.55, 0.1], line: 0 }); })); q.rotation.y = (i % 2 ? -1 : 1) * 0.2; return q; });
  bake(st); K.maku = board(g, 1.7, 0.42, text('祝 還暦', 850, 210, '#d8242c', '#fff4d8', 150), [0, 2.78, -2.5], null, GOLD);
  K.kusu = kusu(); g.add(K.kusu); K.cake = cake(1.3); g.add(K.cake); K.daru = daruma(1.18); g.add(K.daru); K.tsuru = tsuru(); g.add(K.tsuru); K.kire = mk(q => { for (let i = 0; i < 10; i++) part(q, G.box(0.05, 0.9 + (i % 3) * 0.2, 0.01), [RED, YEL, BLUE, PINK, 0x4fa04a][i % 5], { p: [-0.5 + i * 0.11, -0.45 - (i % 3) * 0.1, (i % 2) * 0.1], r: [0, 0, (i - 4.5) * 0.03], line: 0.4 }); }); g.add(K.kire);
  K.tare = card(g, 0.44, 1.32, text('祝\n無\n礼\n者', 220, 660, '#fffdf6', '#d8242c', 130), [0, 0, 0]); K.tare.material.side = THREE.DoubleSide;
}
export function build(root) {
  const keep = { ...M }; J.build(root); mine = { ...M }; if (keep.uri) other = keep;
  // set-gift の build は雪の動きを1つ足す。2つになると、お中元の雪が2倍の速さになるので、1つぶん もどす
  onFrame(dt => { if (mine && M.uri !== mine.uri && M.at === 'hey' && M.yuki?.visible) M.yuki.children.forEach(m => { m.position.y += dt * 0.7; }); });
  mine.hey.visible = false; /* 部屋は使わない */ const u = mine.uri; K.ban = board(u, 2.5, 0.46, text('お祝いの 贈り物', 1000, 184, '#d8242c', '#fff4d8', 116), [0, 2.72, -2.36], null, GOLD); buildKai(root); people(root);
}
export function seat(p) {
  away(); if (p === 'uri') { J.seat('uri'); return; }
  if (p === 'kai') { M.at = 'kai'; cast([[K.haha, 0.02, 0, -1.25, 0, 'happy'], [K.ani, -0.82, 0, -1.1, 0.3, 'calm'], [K.oji, 0.84, 0, -1.1, -0.3, 'calm']]); }
}
export function reset(p = M.at) {
  J.reset(p === 'uri' ? 'uri' : p === 'sora' ? 'sora' : null); mine.natsu.visible = mine.fuyu.visible = mine.yuki.visible = false; K.all.forEach(d => { tint(d); d.squint = false; d.root.rotation.set(0, 0, 0); });
  K.kusu.visible = K.cake.visible = K.daru.visible = K.tsuru.visible = K.kire.visible = K.tare.visible = false; K.kusu.open(0); K.kusu.rotation.set(0, 0, 0); K.kusu.scale.setScalar(1); K.cake.rotation.set(0, 0, 0); K.cake.scale.setScalar(1.3); K.cake.fl.forEach(f => { f.visible = true; }); K.daru.rotation.set(0, 0, 0); K.tsuru.rotation.set(0, 0, 0); K.byo.forEach((q, i) => { q.visible = true; q.position.set(-0.93 + i * 0.62, 0, -2.12); q.rotation.set(0, (i % 2 ? -1 : 1) * 0.2, 0); }); K.maku.visible = true;
  M.at = p; seat(p);
}

// ================================================================ 講師の登場
const sen = () => C.sen, HIDDEN = { hide: 1, lx: 0, rx: 0, lz: 0, rz: 0, le: 0, re: 0 }, settle = d => { d.root.scale.setScalar(1); d.root.rotation.set(0, 0, 0); d.rest(); d.set(STAND); pop(d); land(); return d; };
const LAND = [0, 0, 0.75], see = (p, l, s = 0.3) => { glide(p, l, s).catch(() => {}); }, back = () => see([0, 1.65, 3.95], [0, 1.25, 0]), KIRA = [RED, YEL, BLUE, PINK, 0xffffff];
const oh = o => K.all.forEach(d => { d.mood = 'shock'; d.look = o; });
const S = J.SPOTS;
export const SPOTS = {
  びっくり箱: S.びっくり箱, エスカレーター: S.エスカレーター, 包装紙: S.包装紙,
  // 天井から くす玉が 下りて、ぱかっと割れ、紙ふぶきと いっしょに 講師が 落ちてくる
  くす玉: { place: 'kai', async in() {
    const q = K.kusu, X = 0, Z = -0.1; q.visible = true; q.scale.setScalar(1.15); q.open(0); const d = full([X, 1.4, Z], 0.62, [0, 0, 0], { ...HIDDEN, lk: -1.4, rk: -1.4, bow: 0.4 }); d.root.visible = false; see([0, 2.0, 4.6], [0, 1.75, -0.4]); oh(q); audio.play('drum', { volume: 0.6 }); audio.play('slide', { volume: 0.4 }); await tween(0.4, k => { q.position.set(X, 5.2 - k * 1.9, Z); }, ease.out); await tween(0.24, k => { q.rotation.z = Math.sin(k * PI * 2) * 0.1; }, ease.lin); d.root.visible = K.kire.visible = K.tare.visible = true; K.kire.position.set(0, 3.1, Z - 0.35); K.tare.position.set(0, 2.5, Z - 0.3);
    audio.play('fusumaBang'); audio.play('twinkle'); shake(0.8); debris([X, 2.6, Z + 0.5], 12, 4, KIRA, 0.35); tween(0.28, k => q.open(k * 1.35), ease.back).catch(() => {}); await wait(0.12); d.snappy = 30; d.set({ lk: 0, rk: 0, bow: 0, lx: -2.7, rx: -2.7, lz: -0.5, rz: 0.5 }); tween(0.4, k => d.root.scale.setScalar(0.62 + k * 0.38)).catch(() => {}); await jump(d.root, LAND, 0.42, 0.5, [0, PI * 2, 0]); d.snappy = 11; back(); return settle(d);
  }, async out() { const d = sen(), q = K.kusu; d.stick.visible = false; audio.play('whoosh'); tween(0.26, k => d.root.scale.setScalar(1 - k * 0.38)).catch(() => {}); await jump(d.root, [0, 1.4, -0.1], 0.28, 0.9); K.tare.visible = K.kire.visible = false; audio.play('clap'); await tween(0.12, k => q.open(1.35 * (1 - k))); d.root.visible = false; await tween(0.3, k => { q.position.y = 3.3 + k * 2.2; }, ease.in); q.visible = false; }, stop() { K.kusu.visible = K.kire.visible = K.tare.visible = false; } },
  // 特大ケーキが すべってきて、てっぺんから 講師が つきやぶる
  特大ケーキ: { place: 'kai', async in() {
    const c = K.cake, Z = -0.15; c.visible = true; c.scale.setScalar(1.45); c.position.set(-3.2, 0, Z); const d = full([0, 0, Z], 0.6, [0, 0, 0], { ...HIDDEN, lx: -3, rx: -3 }); d.root.visible = false; see([0, 1.85, 4.5], [0, 1.4, -0.4]); oh(c); audio.play('slide'); await tween(0.5, k => { c.position.x = -3.2 * (1 - k); }, ease.out); for (let i = 0; i < 2; i++) { audio.play('hit', { volume: 0.4 }); await tween(0.12, k => { c.scale.set(1.45 * (1 + Math.sin(k * PI) * 0.07), 1.45 * (1 - Math.sin(k * PI) * 0.1), 1.45); }); }
    d.root.visible = true; d.root.position.y = 0.15; audio.play('boing'); audio.play('fate', { volume: 0.5 }); shake(1); c.fl.forEach(f => { f.visible = false; }); debris([0, 1.7, 0.2], 12, 5, [0xfffdf6, PINK, RED], 0.4); puff([0, 1.6, 0.5], 8, 0.9); d.snappy = 30; d.set({ lx: -2.6, rx: -2.6, lz: -0.6, rz: 0.6 }); await tween(0.26, k => { d.root.position.y = 0.15 + k * 1.75; d.root.scale.setScalar(0.6 + k * 0.4); }, ease.out); await wait(0.08); back(); await jump(d.root, [0, 0, 1.15], 0.34, 0.5, [PI * 2, 0, 0]); d.snappy = 11; return settle(d);
  }, async out() { const d = sen(), c = K.cake; d.stick.visible = false; audio.play('whoosh'); d.set({ lx: -3, rx: -3 }); await jump(d.root, [0, 1.6, -0.15], 0.26, 0.9); await tween(0.14, k => { d.root.position.y = 1.6 - k * 1.45; d.root.scale.setScalar(1 - k * 0.42); }, ease.in); d.root.visible = false; audio.play('gulp', { count: 1 }); await tween(0.35, k => { c.position.x = k * 3.4; }, ease.in); c.visible = false; }, stop() { K.cake.visible = false; } },
  // だるまが 足をはやして とびはねて来る。すぽっと ぬいで、放り投げる
  大だるま: { place: 'kai', async in() {
    const r = K.daru, d = full([2.6, 0.12, 0.3], 0.86, [0, 0, 0], HIDDEN), at = (x, y, a) => { d.root.position.set(x, y + 0.1, 0.3); r.position.set(x, y + 0.24, 0.3); r.rotation.z = a; d.root.rotation.z = a; }; r.visible = true; r.scale.set(1.28, 1.34, 1.28); at(2.6, 0, 0); see([0, 1.75, 4.4], [0, 1.25, -0.2]); oh(r); for (let i = 0; i < 4; i++) { audio.play('boing', { volume: 0.5 }); await tween(0.19, k => { at(2.6 - (i + k) * 0.65, Math.sin(k * PI) * 0.4, (i % 2 ? 1 : -1) * Math.sin(k * PI) * 0.18); d.set({ lk: Math.sin(k * PI) * 0.7, rk: -Math.sin(k * PI) * 0.7 }); }, ease.lin); audio.play('step'); shake(0.35); } d.set({ lk: 0, rk: 0, lx: -2.95, rx: -2.95 });
    await wait(0.1); audio.play('pluck'); audio.play('fate', { volume: 0.5 }); await tween(0.3, k => { r.position.y = 0.24 + k * 1.75; }, ease.back); await wait(0.08); audio.play('whoosh'); jump(r, [3.4, 2.4, -1.2], 0.5, 1.4, [0, 2, -7]).then(() => { r.visible = false; audio.play('crash', { volume: 0.4 }); }).catch(() => {}); back(); await jump(d.root, LAND, 0.24, 0.35); return settle(d);
  }, async out() { const d = sen(), r = K.daru; d.stick.visible = false; r.visible = true; r.rotation.set(0, 0, 0); d.set({ ...HIDDEN, lk: 0, rk: 0 }); d.root.scale.setScalar(0.86); audio.play('slide'); await tween(0.22, k => { r.position.set(0, 4.5 - k * 4.26, 0.75); }, ease.in); shake(0.5); audio.play('step'); await tween(0.5, k => { const h = Math.abs(Math.sin(k * PI * 3)) * 0.3; r.position.set(-k * 3.2, 0.24 + h, 0.75); d.root.position.set(-k * 3.2, 0.1 + h, 0.75); }, ease.lin); d.root.visible = r.visible = false; }, stop() { K.daru.visible = false; } },
  // 金びょうぶの1枚が 講師の持っていた にせの板。ばたんと たおれる（かくれみの術）
  金びょうぶ: { place: 'kai', async in() {
    const b = K.byo[1], d = full([-0.31, 0, -1.72], 0.95, [0, 0, 0], HIDDEN); d.root.visible = false; K.haha.root.position.x = 0.5; K.oji.root.position.x = 1.15; await tween(0.01, () => {}); b.position.set(-0.31, 0, -1.4); b.rotation.set(0, 0, 0); see([-0.1, 1.65, 4.1], [-0.15, 1.2, -0.8]); audio.play('chopsticks'); for (let i = 0; i < 2; i++) await tween(0.13, k => { b.position.x = -0.31 + Math.sin(k * PI) * 0.09 * (i ? -1 : 1); }); oh(b); audio.play('step'); await tween(0.34, k => { b.position.z = -1.4 + k * 0.6; d.root.position.z = -1.72 + k * 0.6; b.position.y = Math.abs(Math.sin(k * 9)) * 0.05; }, ease.lin);
    d.root.visible = true; d.set({ lx: -1.5, rx: -1.5, le: -1.4, re: -1.4 }); audio.play('whoosh'); await tween(0.2, k => { b.rotation.x = k * PI / 2; }, ease.in); audio.play('fusumaBang'); audio.play('fate', { volume: 0.5 }); shake(1); puff([-0.31, 0.2, 0.6], 9, 1.2); debris([-0.3, 0.3, 0.3], 8, 4, [KIN, 0xffe9a0], 0.3); await wait(0.1); back(); await jump(d.root, [0, 0.03, 0.8], 0.32, 0.7, [0, PI * 2, 0]); return settle(d);
  }, async out() { const d = sen(), b = K.byo[1]; d.stick.visible = false; d.set(HIDDEN); audio.play('whoosh'); await jump(d.root, [-0.31, 0, -1.0], 0.24, 0.5); d.root.scale.setScalar(1.25); audio.play('slide'); await tween(0.18, k => { b.rotation.x = PI / 2 * (1 - k); }); d.root.visible = false; audio.play('step'); await tween(0.26, k => { b.position.z = -0.8 - k * 1.32; b.rotation.y = -0.2 * k; }); K.haha.root.position.x = 0.02; K.oji.root.position.x = 0.84; } },
  // 大きな 折りづるに のって、羽ばたいて来る
  折りづる: { place: 'kai', async in() {
    const t = K.tsuru; t.visible = true; t.scale.setScalar(1.25); const d = full([-3, 2.6, -0.4], 0.85, [0, PI / 2, 0], { ...HIDDEN, lk: -1.3, rk: -1.3, lx: -1.2, rx: -1.2 }); see([0, 2.05, 4.7], [0, 1.65, -0.4]); oh(t); audio.play('koto'); audio.play('whoosh'); const at = (x, y, a, f) => { t.position.set(x, y + 0.05, -0.25); t.rotation.z = a; t.w.forEach((w, i) => { w.rotation.x = (i ? -1 : 1) * Math.sin(f) * 0.55; }); d.root.position.set(x - 0.05, y - 0.05, -0.25); d.root.rotation.set(0, PI / 2, 0); }; at(-3, 2.8, 0, 0); await tween(0.85, k => at(-3 + k * 3, 2.8 - Math.sin(k * PI * 0.5) * 1.35 + Math.sin(k * 14) * 0.08, -0.35 * (1 - k), k * 26), ease.out);
    audio.play('fate', { volume: 0.5 }); audio.play('boing'); tween(0.7, k => at2(t, k)).catch(() => {}); d.set({ lk: 0, rk: 0, lx: -2.7, rx: -2.7 }); back(); await jump(d.root, LAND, 0.4, 0.8, [0, PI * 2, 0]); return settle(d);
  }, async out() { const d = sen(), t = K.tsuru; d.stick.visible = false; t.visible = true; t.rotation.set(0, 0, 0); t.position.set(-3, 1.3, -0.4); audio.play('whoosh'); await tween(0.26, k => { t.position.x = -3 * (1 - k); }, ease.out); await jump(d.root, [-0.05, 1.2, -0.4], 0.2, 0.6, [0, PI / 2, 0]); d.set({ lk: -1.3, rk: -1.3 }); await tween(0.45, k => { t.position.set(k * 3.6, 1.3 + k * 1.5, -0.4); d.root.position.set(k * 3.6 - 0.05, 1.18 + k * 1.5, -0.4); t.w.forEach((w, i) => { w.rotation.x = (i ? -1 : 1) * Math.sin(k * 16) * 0.5; }); }, ease.in); d.root.visible = t.visible = false; }, stop() { K.tsuru.visible = false; } },
};
const at2 = (t, k) => { t.position.set(k * 3.6, 1.45 + k * 1.8, -0.4); t.w.forEach((w, i) => { w.rotation.x = (i ? -1 : 1) * Math.sin(k * 24) * 0.55; }); if (k >= 1) t.visible = false; };

// ================================================================ ぶっ飛び
const UPP = { lx: -2.8, rx: -2.8, lz: -0.5, rz: 0.5 };
const kaiOn = () => { swapIn(); only('kai'); reset('kai'); hush(); lights('day'); };
export const BLASTS = {
  // くす玉に 入れられ、ひもを引かれて 割られる。勢いあまって 画面へ
  async くす玉割り() {
    kaiOn(); const q = K.kusu, d = meAt([0, 0, 0.1], 0, {}, 'shock'); d.look = view.pos; cast([[K.haha, -1.02, 0, 0.1, 0.6, 'happy'], [K.oji, 1.05, 0, -0.9, -0.5, 'happy'], [K.ani, -0.75, 0, -1.3, 0.3, 'happy']]); cut([0, 1.9, 4.7], [0, 1.6, -0.2]); q.visible = true; q.scale.setScalar(1.3); q.position.set(0, 4.6, 0); q.open(1.2); audio.bgm('doom'); say(K.haha, 'あなた、いい 中身に なりそう'); await wait(0.9); audio.play('slide'); await tween(0.35, k => { q.position.y = 4.6 - k * 2.55; }, ease.in); audio.play('fusumaBang'); shake(0.9); d.set({ lk: -1.3, rk: -1.3, bow: 0.6, lx: -0.9, rx: -0.9 }, true); d.root.scale.setScalar(0.72); d.root.position.y = 0.35; await tween(0.12, k => q.open(1.2 * (1 - k))); d.root.visible = false; hush();
    audio.play('drum', { volume: 0.6 }); await tween(0.6, k => { q.position.y = 2.05 + k * 1.35; q.rotation.z = Math.sin(k * 14) * 0.07; }, ease.io); say(() => new V3(0, 2.2, 0.8), 'せまい！ 暗い！ 紙くさい！'); await wait(0.9); hush(); K.haha.set({ rx: -2.7 }); say(K.haha, 'では、せーの！'); await wait(0.7); hush(); K.haha.set({ rx: -0.3 }); audio.play('pluck'); audio.play('fusumaBang', { delay: 0.05 }); shake(1.4); flash('#fff', 0.7); K.kire.visible = K.tare.visible = true; K.kire.position.set(0, 3.2, -0.35); K.tare.position.set(0, 2.6, -0.3); debris([0, 2.5, 0.6], 12, 6, KIRA, 0.45); tween(0.25, k => q.open(1.4 * k), ease.back).catch(() => {}); d.root.visible = true; d.root.scale.setScalar(1); K.all.forEach(e => e.set({ lx: -2.6, rx: -2.6 })); for (let i = 0; i < 6; i++) audio.play('clap', { delay: i * 0.12 }); d.set({ ...UPP, lk: 0, rk: 0, bow: 0 }, true); await tween(0.3, k => { d.root.position.set(0, 1.5 - k * 0.2, 0.2); d.root.rotation.z = k * 0.6; }); await splat([0, 1.4, 0.3]); d.root.visible = false; q.visible = K.kire.visible = K.tare.visible = false;
  },
  // 60本の ろうそくを 母が ひと息で 消す。その風で とぶ
  async ろうそくの風() {
    kaiOn(); const c = K.cake, d = meAt([0.62, 0, -0.6], -0.6, {}, 'shock'), h = K.haha; cast([[h, -1.0, 0, 0.55, PI * 0.72, 'happy'], [K.oji, -1.25, 0, -0.9, 0.7, 'happy'], [K.ani, -0.55, 0, -1.5, 0.4, 'happy']]); c.visible = true; c.position.set(-0.1, 0, 0.0); c.scale.setScalar(1.05); cut([0.1, 1.9, 4.5], [0, 1.25, -0.4]); d.look = c; audio.bgm('doom'); say(h, 'ろうそく60本、ひと息で 消すわ'); h.look = c; await wait(1.1); hush(); audio.play('whoosh', { length: 0.9 }); h.set({ bow: -0.35, lz: -0.7, rz: 0.7 }); await tween(0.8, k => { h.body.children[0].scale.set(1 + k * 0.55, 1 + k * 0.1, 0.82 + k * 0.6); h.root.scale.setScalar(1.04 + k * 0.12); shake(0.1 + k * 0.3); }, ease.io); say(d, 'そこ、わたしの 正面で……'); await wait(0.7); hush();
    h.set({ bow: 0.45, lz: 0, rz: 0 }); h.mood = 'shock'; audio.play('launch'); audio.play('crash', { volume: 0.5 }); shake(1.7); flash('#fff', 0.8); c.fl.forEach((f, i) => { wait(i * 0.04).then(() => { f.visible = false; }).catch(() => {}); }); debris([0.1, 1.2, 0.1], 12, 6, [0xfffdf6, PINK, RED], 0.45); puff([0.2, 1.3, 0.4], 10, 1.6); K.byo.forEach((b, i) => { jump(b, [b.position.x + 0.8 + i * 0.7, 4 + i, -7], 0.9, 1.2, [i * 2, 4, 3]).catch(() => {}); }); tween(0.35, k => { h.body.children[0].scale.set(1.55 - k * 0.55, 1.1 - k * 0.1, 1.42 - k * 0.6); h.root.scale.setScalar(1.16 - k * 0.12); }).catch(() => {}); tween(0.5, k => { c.rotation.z = -Math.sin(k * PI) * 0.35; }).catch(() => {}); d.set(UPP); d.snappy = 30; await tween(0.5, k => { d.root.position.set(0.62 + k * 0.5, k * 3.6, -0.6 - k * 0.8); d.root.rotation.set(k * 7, 0, k * 5); }, ease.lin); h.body.children[0].scale.set(1, 1, 0.82); h.root.scale.setScalar(1.04); flash('#fff', 0.8); only('sora'); reset('sora'); cut([0, 1.6, 7.2], [0, 1.7, 0]); await flyStar([0, 1.4, 0.4], [1.0, 5.4, -6.5], { arc: 1.6, sec: 1.9, big: 1.5 }); await wait(0.2);
  },
};
void flat; void bike; void kami; void BROWN; void WOOD; void board;
