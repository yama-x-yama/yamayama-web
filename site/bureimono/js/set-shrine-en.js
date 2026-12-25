// SHRINE（英語）の世界：日本語の初詣（set-hatsumode.js）をそのまま使い、となりのお寺・筋トレの人・花嫁花婿・ドローンなどを足す
// set-hatsumode.js は、作った物を H という1つの入れ物に入れる。2つのステージでまざらないよう、
// 英語版で遊ぶ間だけ H の中身を英語版の物に入れかえ（swapIn）、終わったら日本語版の物にもどす（swapOut）。set-sushi-en.js と同じやり方
import { THREE, G, part, group, flat, bake, canvasTex } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { flash, say, hush } from './ui.js';
import { C, full, jump, pop, land, STAND, puff, debris, splat, only } from './stage.js';
import * as J from './set-hatsumode.js';
import { H, put, junk } from './set-hatsumode.js';

/** 英語版だけの物 */
export const E = { cast: [] };
let mine = null, jp = null;
const isIn = () => !!mine && H.root === mine.root;
export const swapIn = () => { if (mine && !isIn()) { jp = { ...H }; Object.assign(H, mine); } };
export const swapOut = () => { if (jp) Object.assign(H, jp); };
/** 英語版の物に入れかえて f をして、もとにもどす */
export const within = f => { const out = !isIn(); swapIn(); try { f(); } finally { if (out) swapOut(); } };
export const spotOf = k => mine.at[k];

const PI = Math.PI, WHITE = 0xfffdf5, RED = 0xd8392b, WOOD = 0xb87845, DARK = 0x4a3324, GOLD = 0xf2c230, SKIN = 0xf3c49a;
/** お寺は、神社からはなれた所に作る。t(x,y,z) は、お寺の中の場所 */
export const T0 = [-36, 0, -8], t = (x, y, z) => [T0[0] + x, y, T0[2] + z];
export const HOME = { ...J.HOME, temple: [t(0, 1.6, -0.2), t(0, 1.35, -5)] }, BELLCAM = [t(4.9, 1.7, 1.5), t(4.85, 1.5, -4)];
const BX = 5.85, LX = 4.1, LL = 1.8; // かねの x、丸太の x、丸太をつるす長さ

// ================================================================ 字
export const board = (parent, text, w, h, bg, fg, px, o = {}) => part(parent, new THREE.PlaneGeometry(w, h), flat(0xffffff, { side: THREE.DoubleSide, map: canvasTex(Math.round(w * 500), Math.round(h * 500), (c, W, Hh) => { c.fillStyle = bg; c.fillRect(0, 0, W, Hh); c.fillStyle = fg; c.font = `900 ${px}px "Dela","Hiragino Sans","Yu Gothic",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; text.split('\n').forEach((s, i, a) => c.fillText(s, W / 2, Hh / 2 + (i - (a.length - 1) / 2) * px * 1.12)); }) }), { line: 0, ...o });
/** おみくじ「凶」。英語も小さく書く */
export const badSlip = (w = 0.17, h = 0.36) => part(null, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(180, 380, (c, W, Hh) => { c.fillStyle = '#fffdf5'; c.fillRect(0, 0, W, Hh); c.strokeStyle = '#2a2430'; c.lineWidth = 8; c.strokeRect(6, 6, W - 12, Hh - 12); c.fillStyle = '#2a2430'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '118px "Dela","Yu Gothic",sans-serif'; c.fillText('凶', W / 2, 92); c.fillStyle = '#e3122d'; c.font = '900 40px "Dela",sans-serif'; c.fillText('BAD', W / 2, 190); c.fillText('LUCK', W / 2, 232); c.fillStyle = '#8a8478'; for (let i = 0; i < 5; i++) c.fillRect(24, 270 + i * 18, W * (0.5 + (i * 7 % 5) * 0.055), 6); }) }), { line: 0 });

// ================================================================ 人
/** 着物・法衣の人 */
const robe = o => P.doll({ shoes: 0xf5f1e6, ...o, extra: d => {
  part(d.root, G.lathe([[0.19, 0.06], [0.25, 0.07], [0.29, 0.34], [0.275, 0.68], [0, 0.72]]), o.skirt ?? o.top, { s: [1, 1, 0.86] });
  for (const s of [-1, 1]) { part(d.body, G.box(0.055, 0.3, 0.02), o.collar ?? WHITE, { p: [s * 0.055, 0.43, 0.185], r: [-0.3, 0, s * -0.42], line: 0.5 }); part(d.arms[(s + 1) / 2].el, G.box(0.06, o.sleeve ?? 0.36, 0.3), o.top, { p: [0, -0.12, -0.17] }); } o.more?.(d);
} });
const makeBride = () => robe({ top: 0xffffff, sleeve: 0.5, hair: P.hair.bob, hairColor: 0x2b211c, scale: 0.96, more: d => {
  part(d.head, G.dome(0.4, 24, 0.6), 0xffffff, { p: [0, 0.03, -0.07], r: [-0.42, 0, 0], s: [1, 1.05, 1.1] }); part(d.body, G.cyl(0.285, 0.29, 0.17, 18), 0xf6efe0, { p: [0, 0.2, 0], s: [1, 1, 0.84] }); part(d.body, G.box(0.06, 0.2, 0.03), RED, { p: [0.1, 0.33, 0.22], r: [-0.12, 0, 0.1], line: 0.6 });
} });
const makeGroom = () => robe({ top: 0x25222b, skirt: 0x9a97a3, hair: P.hair.short, scale: 1.03, more: d => { for (const s of [-1, 1]) part(d.body, G.sphere(0.03, 10), WHITE, { p: [s * 0.16, 0.42, 0.17], line: 0.4 }); part(d.body, G.sphere(0.05, 12), WHITE, { p: [0, 0.26, 0.24] }); part(d.body, G.cap(0.012, 0.12, 6), WHITE, { p: [0, 0.16, 0.25], line: 0.4 }); } });
/** 筋トレの人。はちまき、口ひげ、もりもりの腕（どこの国の人でもない） */
function makeGym() {
  const S = 0xe9b286, Y = 0xffd21f; return P.doll({ skin: S, top: S, bottom: 0x3b2f7a, shoes: 0x35e06a, scale: 1.12, brow: 1.4, hairColor: 0x5a3420,
    hair: (h, c) => { part(h, G.cyl(0.24, 0.27, 0.17, 18), c, { p: [0, 0.23, -0.03] }); part(h, G.sphere(0.24), c, { p: [0, 0.05, -0.08], s: [1.08, 1, 0.85] }); part(h, G.torus(0.272, 0.034), 0xff3f7a, { p: [0, 0.13, 0], r: [PI / 2 - 0.12, 0, 0] }); for (const s of [-1, 1]) part(h, G.sphere(0.06), c, { p: [s * 0.06, -0.078, 0.262], s: [1.45, 0.6, 0.6], r: [0, 0, s * 0.3], line: 0.5 }); },
    extra: d => {
      part(d.body, G.lathe([[0, -0.01], [0.262, 0], [0.297, 0.12], [0.3, 0.32], [0.24, 0.46], [0.15, 0.5]]), Y, { s: [1.02, 1, 0.85] }); for (const s of [-1, 1]) { part(d.body, G.sphere(0.15), Y, { p: [s * 0.115, 0.36, 0.13], s: [1, 0.8, 0.75] }); part(d.body, G.sphere(0.12), S, { p: [s * 0.24, 0.48, 0], s: [1.1, 0.9, 1] }); }
      for (const a of d.arms) { part(a.sh, G.sphere(0.128), S, { p: [0, -0.15, 0.01], s: [1, 1.15, 1] }); part(a.el, G.sphere(0.1), S, { p: [0, -0.07, 0], s: [1, 1.2, 1] }); part(a.el, G.cyl(0.082, 0.082, 0.07, 14), 0xff3f7a, { p: [0, -0.17, 0] }); }
      board(d.body, 'NO\nREST', 0.24, 0.17, '#ffd21f', '#1a1410', 38, { p: [0, 0.18, 0.252], r: [-0.03, 0, 0] });
    } });
}
/** お寺の人。木魚をたたく */
const makeMonk = () => P.doll({ sit: true, top: 0x35313d, bottom: 0x2b2832, extra: d => { part(d.body, G.box(0.13, 0.62, 0.03), 0xd1902e, { p: [0.02, 0.3, 0.225], r: [-0.13, 0, 0.55] }); part(d.root, G.cyl(0.42, 0.44, 0.1, 24), 0x7a3f9a, { p: [0, 0.0, 0.08] }); part(d.arms[1].hand, G.cyl(0.013, 0.013, 0.3, 8), WOOD, { p: [0, -0.1, 0.05], r: [0.5, 0, 0], line: 0.6 }); part(d.arms[1].hand, G.sphere(0.045, 12), 0xe8d3a0, { p: [0, -0.24, -0.02] }); } });
/** 深いかさのお坊さん。講師が化ける時も、同じ衣装を着せる */
const strawHat = h => { part(h, G.dome(0.44, 24, 0.5), 0xe0bf72, { p: [0, -0.13, 0] }); for (const [r, y] of [[0.43, -0.1], [0.4, 0.06], [0.3, 0.2]]) part(h, G.torus(r, 0.014), 0xb98f45, { p: [0, y, 0], r: [PI / 2, 0, 0], line: 0.4 }); };
const cloak = b => { part(b, G.lathe([[0.36, -0.52], [0.35, -0.1], [0.32, 0.3], [0.3, 0.5], [0.12, 0.62]]), 0x2f3a4a, { s: [1, 1, 0.9] }); part(b, G.box(0.13, 0.5, 0.03), 0xd1902e, { p: [0.02, 0.24, 0.3], r: [-0.1, 0, 0.5] }); };
const makeHat = () => P.doll({ top: 0x43434d, bottom: 0x34343d, shoes: 0x17151a, scale: 1.1, extra: d => { cloak(d.body); strawHat(d.head); part(d.head, G.sphere(0.15), 0x1d1a20, { p: [0, 0.4, -0.13], s: [1.12, 0.92, 1.05] }); } });
const makeDad = () => P.doll({ sit: true, top: 0x5b8fc0, bottom: 0x6b5a48, hair: P.hair.father, hairColor: 0xb9b6b0, glasses: 0x2a2422, extra: d => { for (const s of [-1, 1]) part(d.head, G.sphere(0.05), 0xb9b6b0, { p: [s * 0.05, -0.08, 0.262], s: [1.3, 0.6, 0.6], line: 0.5 }); } });

// ================================================================ となりのお寺
function buildTemple(g) {
  const o = group(g, T0), st = group(o), R = 0x545a66, R2 = 0x6b7280, S = 0xb9b4a6, S2 = 0x9b978b, W = 0x6e4a30;
  part(st, G.box(2.3, 0.03, 9), 0xcfc8b6, { p: [0, 0.01, -1.2] }); part(st, G.box(5.4, 0.12, 5), S2, { p: [5.2, 0.06, -4.2] });
  // 本堂
  part(st, G.box(9, 0.6, 4.4), S, { p: [0, 0.3, -8.4] }); for (let i = 0; i < 3; i++) part(st, G.box(3, 0.2 + i * 0.2, 0.34), S2, { p: [0, 0.1 + i * 0.1, -5.3 - i * 0.3] }); part(st, G.box(8.2, 2.9, 0.12), 0xf2ead6, { p: [0, 2.0, -7.4] });
  for (const x of [-3.9, -1.5, 1.5, 3.9]) part(st, G.cyl(0.14, 0.14, 2.9, 12), W, { p: [x, 2.0, -7.0] }); part(st, G.box(8.4, 0.26, 0.24), W, { p: [0, 3.35, -7.0] });
  for (let i = 0; i < 4; i++) { const x = -1.08 + i * 0.72; part(st, G.box(0.68, 2.2, 0.1), DARK, { p: [x, 1.72, -7.3] }); for (let a = 0; a < 3; a++) for (let b = 0; b < 5; b++) part(st, G.box(0.15, 0.24, 0.02), 0xf4e6c0, { p: [x - 0.2 + a * 0.2, 0.98 + b * 0.36, -7.24], line: 0 }); }
  const roof = (w, d, h, p) => { const r = group(st, p), a = Math.atan2(h, d / 2), l = Math.hypot(h, d / 2) + 0.12; for (const s of [-1, 1]) { const q = part(r, G.box(w, 0.16, l), R, { p: [0, h / 2, s * d / 4], r: [s * a, 0, 0] }), n = Math.round(w / 0.5); for (let i = 0; i <= n; i++) part(q, G.cap(0.05, l - 0.12, 6), R2, { p: [(i / n - 0.5) * (w - 0.12), 0.09, 0], r: [PI / 2, 0, 0], line: 0.4 }); } part(r, G.cap(0.14, w, 8), R2, { p: [0, h + 0.1, 0], r: [0, 0, PI / 2] }); };
  roof(10.4, 6.4, 2.3, [0, 3.5, -8.2]);
  // お香を立てる大きな入れ物
  const k = group(st, [1.05, 0, -2.9]); for (let i = 0; i < 3; i++) part(k, G.cyl(0.05, 0.07, 0.4, 8), 0x4d6a5c, { p: [Math.cos(i * 2.1) * 0.26, 0.2, Math.sin(i * 2.1) * 0.26] }); part(k, G.lathe([[0, 0.3], [0.3, 0.32], [0.42, 0.52], [0.4, 0.74], [0.45, 0.8], [0.36, 0.8], [0.34, 0.72], [0, 0.7]]), 0x5c7f6e); for (let i = 0; i < 6; i++) part(k, G.cyl(0.012, 0.012, 0.26, 6), 0xc0572f, { p: [Math.cos(i) * 0.15, 0.82, Math.sin(i * 1.7) * 0.13], line: 0.5 });
  E.smoke = [0, 1, 2].map(() => part(o, G.sphere(0.13, 10), 0xffffff, { flat: true, line: 0.6 }));
  // 木魚
  const m = E.fish = group(o, [-0.42, 0, -3.65]); part(m, G.cyl(0.24, 0.26, 0.1, 18), RED, { p: [0, 0.05, 0] }); part(m, G.sphere(0.2), 0xc27a35, { p: [0, 0.26, 0], s: [1.15, 0.9, 1] }); part(m, G.box(0.36, 0.025, 0.1), 0x3a2418, { p: [0, 0.2, 0.15], line: 0 }); bake(m);
  // かねつき堂
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(st, G.cyl(0.11, 0.13, 3.3, 12), W, { p: [5.2 + x * 2.0, 1.75, -4.2 + z * 1.5] }); for (const z of [-1.5, 0, 1.5]) part(st, G.box(4.5, 0.2, 0.18), W, { p: [5.2, 3.3, -4.2 + z] }); roof(5.6, 4.6, 1.3, [5.2, 3.45, -4.2]);
  const b = E.bell = group(o, [BX, 3.2, -4.2]); part(b, G.torus(0.13, 0.05), 0x5c7f6e, { p: [0, -0.3, 0] }); part(b, G.lathe([[0, -0.6], [0.5, -1.7], [0.6, -2.42], [0.7, -2.42], [0.63, -2.2], [0.58, -1.7], [0.54, -0.95], [0.47, -0.62], [0.3, -0.47], [0, -0.44]], 28), 0x5c7f6e); for (const y of [-1.0, -1.75, -2.2]) part(b, G.torus(0.555 + (-y - 1) * 0.055, 0.022, PI * 2, 28), 0x476455, { p: [0, y, 0], r: [PI / 2, 0, 0], line: 0.5 }); for (let i = 0; i < 20; i++) part(b, G.sphere(0.04, 8), 0x7fa08d, { p: [Math.cos(i * 0.314) * 0.545, -0.82 - (i % 2) * 0.1, Math.sin(i * 0.314) * 0.545], line: 0.5 }); part(b, G.sphere(0.13, 14), 0x7fa08d, { p: [-0.58, -1.88, 0], s: [0.4, 1, 1] }); bake(b);
  const w = E.swing = group(o, [LX, 3.15, -4.2]); for (const x of [-0.5, 0.5]) part(w, G.cyl(0.02, 0.02, LL, 6), 0xe2c77e, { p: [x, -LL / 2, 0] }); part(w, G.cyl(0.15, 0.15, 1.5, 16), 0xc98a52, { p: [0, -LL, 0], r: [0, 0, PI / 2] }); for (const x of [-0.72, 0.72]) part(w, G.torus(0.155, 0.022), 0x3a3a40, { p: [x, -LL, 0], r: [0, PI / 2, 0], line: 0.5 }); bake(w);
  for (const [x, z, q] of [[-4.6, -4.5, 1], [-3.4, -10.6, 1.2], [3.2, -11.4, 1.3], [9, -8, 1.2], [8.6, -1.5, 0.9]]) { part(st, G.cyl(0.18 * q, 0.26 * q, 2 * q, 8), 0x6d4a33, { p: [x, q, z] }); for (let i = 0; i < 4; i++) part(st, G.sphere((1.15 - i * 0.2) * q, 12), [0x35704a, 0x3f7d4a][i % 2], { p: [x + (i % 2 ? 0.45 : -0.4) * q, (2.1 + i * 0.6) * q, z], s: [1.3, 0.55, 1.2] }); }
  bake(st);
}
/** 丸太のふれ。かねに当たるのは a = HIT の時 */
export const HIT = 0.16;
export const bong = (v = 1) => { audio.play('bell', { volume: v }); audio.play('crash', { volume: 0.4 * v }); shake(1.1 * v); tween(1.2, k => { E.bell.rotation.z = Math.sin(k * 24) * 0.07 * (1 - k); }).then(() => { E.bell.rotation.z = 0; }, () => { E.bell.rotation.z = 0; }); };

// ================================================================ 小物
export const canopyY = 2.5;
function props(root) {
  const g = H.root;
  // 大きな赤い和がさ（開いた時と、とじた時）
  const u = E.umb = group(g); E.open = group(u); part(E.open, G.cone(1.05, 0.42, 16), 0xe0263a, { p: [0, 2.62, 0] }); part(E.open, G.torus(1.04, 0.025, PI * 2, 30), 0xffffff, { p: [0, 2.42, 0], r: [PI / 2, 0, 0] }); part(E.open, G.torus(0.6, 0.015, PI * 2, 24), GOLD, { p: [0, 2.6, 0], r: [PI / 2, 0, 0], line: 0.4 }); part(E.open, G.cyl(0.032, 0.032, 2.75, 8), DARK, { p: [0, 1.45, 0] }); part(E.open, G.sphere(0.07, 10), GOLD, { p: [0, 2.86, 0] }); bake(E.open);
  E.shut = group(u); part(E.shut, G.lathe([[0.3, 0], [0.38, 0.12], [0.36, 0.7], [0.27, 1.35], [0.1, 1.72], [0, 1.76]]), 0xe0263a); for (let i = 0; i < 10; i++) part(E.shut, G.cap(0.012, 0.75, 6), 0xa81426, { p: [Math.cos(i * 0.628) * 0.362, 0.52, Math.sin(i * 0.628) * 0.362], line: 0 }); part(E.shut, G.torus(0.37, 0.022, PI * 2, 24), 0xffffff, { p: [0, 0.1, 0], r: [PI / 2, 0, 0] }); part(E.shut, G.sphere(0.07, 10), GOLD, { p: [0, 1.8, 0] }); bake(E.shut);
  // 懸垂を助ける、のびるゴムのバンド
  E.band = [-1, 1].map(() => part(g, G.box(0.05, 1, 0.02), 0xff7a1f, {}));
  // 落ち葉の山と、ほうき
  const l = E.leaves = group(g, [0.15, 0, -2.7]); part(l, G.sphere(0.75, 16), 0xd9772b, { s: [1.15, 0.42, 0.85] }); for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 0.2 + (i % 7) * 0.11; part(l, G.box(0.13, 0.02, 0.1), [0xe8a02b, 0xd1502a, 0xb5672b][i % 3], { p: [Math.cos(a) * r * 1.1, Math.max(0.03, 0.33 - r * 0.28), Math.sin(a) * r * 0.85], r: [i, a, i * 0.7], line: 0.6 }); } bake(l);
  const b = E.broom = group(null); part(b, G.cyl(0.016, 0.016, 1.15, 8), 0x8fb65a); part(b, G.cone(0.15, 0.46, 12), 0xb98a45, { p: [0, -0.72, 0] }); part(b, G.torus(0.05, 0.02), RED, { p: [0, -0.54, 0], r: [PI / 2, 0, 0] }); bake(b);
  // プロテインのシェイカー
  const s = E.shaker = group(null); part(s, G.cyl(0.06, 0.05, 0.2, 14), 0x35e06a); part(s, G.cyl(0.064, 0.064, 0.05, 14), 0x22242c, { p: [0, 0.12, 0] }); part(s, G.cap(0.018, 0.02, 8), 0x22242c, { p: [0.03, 0.16, 0] }); bake(s);
  // 口にすいつく、ひしゃく
  const q = E.sucker = group(null); part(q, G.cyl(0.1, 0.085, 0.13, 16), 0xd9b074, { p: [0, 0, 0.05], r: [PI / 2, 0, 0] }); part(q, G.cyl(0.018, 0.018, 0.85, 8), 0xc79a5c, { p: [0, 0, 0.52], r: [PI / 2, 0, 0], line: 0.8 }); bake(q);
  E.drops = Array.from({ length: 11 }, () => { const m = part(g, G.sphere(0.055, 10), 0x8fdcee, { flat: true, line: 0.7 }); m.visible = false; return m; });
  // せんたく物
  const w = E.laundry = group(g, [J.HOME.temizu[0][0], 2.3, -3.72]); part(w, G.cyl(0.014, 0.014, 3.1, 6), WHITE, { r: [0, 0, PI / 2], line: 0.6 }); const hang = [];
  for (const [x, f] of [[-0.98, h => { part(h, G.box(0.13, 0.36, 0.05), 0x35b5e0, { p: [0, -0.2, 0] }); part(h, G.box(0.24, 0.12, 0.05), 0x35b5e0, { p: [0.06, -0.4, 0] }); }], [-0.62, h => { part(h, G.box(0.13, 0.36, 0.05), 0xffd21f, { p: [0, -0.2, 0] }); part(h, G.box(0.24, 0.12, 0.05), 0xffd21f, { p: [0.06, -0.4, 0] }); }], [0.12, h => { part(h, G.box(0.72, 0.3, 0.05), 0xffffff, { p: [0, -0.18, 0] }); for (const a of [-1, 1]) part(h, G.box(0.33, 0.3, 0.05), 0xffffff, { p: [a * 0.2, -0.42, 0], r: [0, 0, a * 0.08] }); for (const [a, b2] of [[-0.24, -0.16], [0.02, -0.2], [0.26, -0.14], [-0.2, -0.44], [0.22, -0.42]]) { for (const c of [-1, 1]) part(h, G.sphere(0.034, 10), 0xe3122d, { p: [a + c * 0.024, b2, 0.03], s: [1, 1, 0.3], line: 0 }); part(h, G.cone(0.05, 0.07, 8), 0xe3122d, { p: [a, b2 - 0.04, 0.03], r: [PI, 0, 0], s: [1, 1, 0.3], line: 0 }); } }], [0.92, h => { part(h, G.box(0.46, 0.5, 0.05), 0xff7ab0, { p: [0, -0.28, 0] }); for (const a of [-1, 1]) part(h, G.box(0.2, 0.18, 0.05), 0xff7ab0, { p: [a * 0.3, -0.14, 0], r: [0, 0, a * 0.5] }); }]]) { const h = group(w, [x, 0, 0]); f(h); for (const a of [-0.05, 0.05]) part(h, G.box(0.03, 0.09, 0.07), GOLD, { p: [a, -0.01, 0], line: 0.4 }); hang.push(bake(h)); } E.hang = hang;
  // スマホ（列の人の分も）
  const ph = () => { const p = group(null); part(p, G.round(0.13, 0.24, 0.022, 0.025), 0x22242c); part(p, G.box(0.11, 0.2, 0.004), 0xbfe9ff, { p: [0, 0, 0.013] }); part(p, G.sphere(0.018, 10), 0x5fb0ff, { p: [0.035, 0.085, -0.014], line: 0.5 }); return bake(p); };
  E.phone = ph(); E.phones = H.mobs.map(m => { const p = ph(); m.add(p); p.position.set(0.02, 1.45, 0.48); p.rotation.set(-0.1, PI, 0); p.scale.setScalar(1.5); p.lamp = part(p, G.sphere(0.07, 10), 0xffffff, { p: [0.03, 0.08, -0.05], flat: true, line: 0 }); return p; });
  // ドローン
  const d = E.drone = group(g); const db = group(d); part(db, G.round(0.42, 0.42, 0.14, 0.12), 0xffffff, { r: [PI / 2, 0, 0] }); part(db, G.sphere(0.075, 12), 0x22242c, { p: [0, -0.07, 0.17] }); part(db, G.sphere(0.03, 8), RED, { p: [0, 0.08, -0.12] }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { part(db, G.cyl(0.02, 0.02, 0.4, 6), 0x22242c, { p: [x * 0.24, 0.02, z * 0.24], r: [PI / 2, 0, x * z * -PI / 4] }); part(db, G.cyl(0.035, 0.035, 0.1, 8), 0x22242c, { p: [x * 0.36, 0.05, z * 0.36] }); } part(db, G.torus(0.07, 0.018, 4.4, 12), 0x22242c, { p: [0, -0.18, 0], r: [0, 0, 2.4] }); bake(db); E.rotor = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(d, G.box(0.42, 0.012, 0.05), 0x9aa3ad, { p: [x * 0.36, 0.11, z * 0.36], line: 0.5 }));
  E.pad = group(null); part(E.pad, G.round(0.34, 0.2, 0.06, 0.05), 0x22242c); for (const a of [-1, 1]) part(E.pad, G.cyl(0.03, 0.03, 0.05, 10), RED, { p: [a * 0.09, 0.02, 0.04], r: [PI / 2, 0, 0] }); bake(E.pad);
  // 梅の木（枝がしなる）
  const tr = E.tree = group(spot('juyo'), [13.9, 0, -5.6]), tb = group(tr); part(tb, G.cyl(0.13, 0.2, 1.9, 10), 0x6b4a3a, { p: [0, 0.95, 0], r: [0, 0, -0.05] }); for (const [a, y, L, r] of [[0.9, 1.6, 1.0, -0.75], [0.0, 1.9, 1.0, -0.1], [-0.6, 1.75, 0.9, 0.35]]) { const v = group(tb, [0.05, y, 0], [a * 0.4, 0, r]); part(v, G.cyl(0.05, 0.08, L, 8), 0x6b4a3a, { p: [0, L / 2, 0] }); for (let i = 0; i < 9; i++) part(v, G.sphere(0.13 - (i % 3) * 0.02, 10), [0xff9fc0, 0xffffff, 0xff7aa8][i % 3], { p: [Math.cos(i * 2.4) * 0.26, L * 0.55 + (i % 5) * 0.14, Math.sin(i * 2.4) * 0.24], line: 0.7 }); } bake(tb);
  E.branch = group(tr, [-0.05, 1.62, 0.1]); part(E.branch, G.cyl(0.03, 0.07, 1.5, 8), 0x6b4a3a, { p: [-0.75, 0, 0], r: [0, 0, PI / 2] }); for (let i = 0; i < 10; i++) part(E.branch, G.sphere(0.1 - (i % 3) * 0.015, 10), [0xff9fc0, 0xffffff, 0xff7aa8][i % 3], { p: [-0.5 - i * 0.1, 0.08 + (i % 2) * 0.07, Math.sin(i * 2) * 0.12], line: 0.7 }); bake(E.branch);
  // おみくじの紙の山
  const pi = E.pile = group(spot('juyo'), [6.6, 0, -4.9]); part(pi, G.cone(1.1, 1.0, 18), 0xf4efe0, { p: [0, 0.5, 0] }); for (let i = 0; i < 60; i++) { const y = (i % 12) / 12, r = 1.1 * (1 - y) + 0.02, a = i * 2.4; part(pi, G.box(0.16, 0.012, 0.3), i % 4 ? 0xffffff : 0xffe0e4, { p: [Math.cos(a) * r, y * 1.0 + 0.04, Math.sin(a) * r], r: [0.7 * Math.sin(a), a, 0.7 * -Math.cos(a)], line: 0.7 }); } bake(pi);
  // お父さんの居間
  const rm = group(spot('juyo'), [40, 0, -4]), rb = group(rm); part(rb, G.box(7, 5, 0.1), 0xf6d79a, { p: [0, 2.3, -1.3] }); part(rb, G.box(7, 0.1, 6), 0xc98f58, { p: [0, 0.0, 1.0] }); part(rb, G.round(2.0, 0.5, 0.8, 0.1), 0x3f9a86, { p: [0, 0.3, -0.45] }); part(rb, G.round(2.0, 0.9, 0.25, 0.1), 0x49ab95, { p: [0, 0.8, -0.85] }); for (const a of [-1, 1]) part(rb, G.round(0.26, 0.74, 0.86, 0.1), 0x37897a, { p: [a * 1.05, 0.4, -0.45] }); part(rb, G.box(0.8, 0.6, 0.05), 0xffffff, { p: [0.55, 2.1, -1.22] }); part(rb, G.cone(0.24, 0.3, 4), 0x7f9ad8, { p: [0.55, 2.0, -1.2], s: [1, 1, 0.1], r: [0, PI / 4, 0] }); part(rb, G.cyl(0.02, 0.02, 1.7, 8), DARK, { p: [-1.35, 0.85, -0.8] }); part(rb, G.cone(0.3, 0.4, 14), 0xffe08a, { p: [-1.35, 1.8, -0.8] }); bake(rb);
  E.belly = part(rm, G.sphere(0.3, 20), 0x5b8fc0, { p: [0, 0.92, -0.05] });
  // 巨大おみくじの筒（ころがる）
  const rl = E.roll = group(g), ri = E.rollIn = group(rl), cu = H.tube.children[0].clone(true); ri.add(cu); cu.position.set(1.25, 0, 0); cu.rotation.set(0, 0, PI / 2);
}
const spot = k => H.at[k];

// ================================================================ 作る・もどす・人を置く
const EXTRA = () => [E.umb, ...E.band, E.leaves, E.laundry, ...E.drops, E.drone, E.tree && E.pile, E.roll, E.belly];
export function build(root) {
  const keep = H.root ? { ...H } : null; J.build(root); H.shown = () => root.visible; H.junk = []; H.at.temple = group(root);
  buildTemple(H.at.temple); props(root);
  for (const [k, f] of [['gym', makeGym], ['bride', makeBride], ['groom', makeGroom], ['monk', makeMonk], ['hat', makeHat], ['dad', makeDad]]) { const d = E[k] = f(); addDoll(d, root); d.base = d.root.scale.x; E.cast.push(d); }
  // 講師が化ける、かさと衣
  E.robe = group(C.sen.body); cloak(E.robe); E.kasa = group(C.sen.head); strawHat(E.kasa); E.robe.visible = E.kasa.visible = false;
  mine = { ...H }; jp = keep;
  let s = 0; onFrame(dt => { if (!mine.at.temple.visible || !root.visible) return; s += dt; E.smoke.forEach((m, i) => { const k = (s * 0.45 + i / 3) % 1; m.position.set(1.05 + Math.sin(s * 2 + i * 2) * 0.08, 0.95 + k * 1.1, -2.9); m.scale.setScalar((0.35 + k) * (1 - k * 0.8)); }); });
}
export function tidy() {
  E.stop?.(); E.stop = null; for (const o of EXTRA()) o.visible = false; for (const p of E.phones) p.visible = false; for (const o of [E.phone, E.shaker, E.broom, E.sucker, E.pad]) o.removeFromParent();
  E.robe.visible = E.kasa.visible = false; E.robe.scale.setScalar(1); E.robe.position.set(0, 0, 0); E.branch.rotation.set(0, 0, 0); E.swing.rotation.z = E.bell.rotation.z = 0; E.fish.scale.setScalar(1); C.sen.snappy = 11; H.mobs.forEach(m => { m.rotation.set(0, PI, 0); }); H.birds.forEach(b => { b.rotation.x = 0; });
}
export function reset() { swapIn(); J.reset(); tidy(); E.cast.forEach(d => { d.root.visible = false; }); swapOut(); }
export function seat(place) {
  J.cast(place); E.cast.forEach(d => { d.root.visible = false; d.snappy = 11; }); H.mobs.forEach(m => { m.rotation.set(0, PI, 0); }); if (place !== 'temple') return;
  put(E.monk, ...t(-0.95, 0.06, -3.95), 0.25); E.monk.set({ lx: -0.9, le: -1.0, lz: 0.2, rx: -0.9, re: -0.7, rz: -0.35 }, true); put(E.hat, ...t(1.1, 0, -4.7), -0.15); E.hat.set({ lx: -0.9, rx: -0.9, le: -1.3, re: -1.3, lz: 0.3, rz: -0.3 }, true); H.mobs.forEach(m => { m.visible = false; });
}
/** 花嫁行列。z:花嫁と花婿のいる所 */
export function parade(z, bob = 0) {
  const b = Math.abs(Math.sin(bob)) * 0.035; H.kan.root.position.set(0.98, b, z + 0.55); E.bride.root.position.set(-0.36, b, z); E.groom.root.position.set(0.36, b, z); H.miko.root.position.set(0.02, b, z - 0.85); E.umb.position.set(0.02, b, z - 0.42);
}
export function wedding(z) {
  H.know.root.visible = H.tomo.root.visible = false; for (const [d, m] of [[H.kan, 'calm'], [E.bride, 'happy'], [E.groom, 'calm'], [H.miko, 'calm']]) put(d, 0, 0, 0, 0, m); H.miko.set({ lx: -1.35, rx: -1.35, le: -0.3, re: -0.3, lz: 0.25, rz: -0.25 }, true); for (const d of [E.bride, E.groom]) d.set({ lx: -0.5, rx: -0.5, le: -1.2, re: -1.2, lz: 0.35, rz: -0.35 }, true);
  E.umb.visible = E.open.visible = true; E.shut.visible = false; E.umb.rotation.set(0, 0, 0); parade(z); H.mobs.forEach((m, i) => { m.visible = i < 4; m.position.set(i % 2 ? 1.5 : -1.5, 0, -4.7 - (i >> 1) * 0.75 - (i > 3 ? 1 : 0)); m.rotation.set(0, i % 2 ? -PI / 2 : PI / 2, 0); });
}
/** ゴムのバンド。y:足の高さ */
export const band = (x, y) => E.band.forEach((m, i) => { m.visible = true; const h = 3.72 - y; m.scale.y = h; m.position.set(x + (i ? 0.13 : -0.13), y + h / 2, 3.24); });

// ================================================================ 講師の登場（日本語版の11か所 ＋ 新しい3つ）
const sen = () => C.sen, UMB = { rx: -2.9, re: -0.1, rz: 0.12, lx: 0.1, lz: -0.6, le: -0.2 };
export const SPOTS = {
  ...J.SPOTS,
  // 赤い大きな和がさにつかまって、空からふわふわおりてくる
  Umbrella: { place: 'sando', async in() {
    const d = full([0.4, 6.2, -1.7], 1.1, [0, 0, 0], { ...UMB, lk: 0.25, rk: -0.15 }), u = E.umb; E.open.visible = u.visible = true; E.shut.visible = false; const at = (y, s) => { d.root.position.set(0.1 + s * 0.45, y, -1.7); d.root.rotation.z = s * 0.16; u.position.set(0.32 + s * 0.45, y + 0.1, -1.72); u.rotation.z = s * 0.1; };
    H.mobs.forEach(m => { if (m.visible && Math.abs(m.position.x) < 1 && m.position.z > -3) m.visible = false; }); for (const q of [H.tomo, H.know, H.kan, H.miko, E.bride, E.groom]) if (q.root.visible && q.root.position.z > -3) q.root.visible = false;
    at(5.4, 0); flash('#1a1410', 0.9); cut([0.1, 1.2, 2.5], [0.1, 3.9, -1.7]); audio.play('whoosh'); await tween(0.95, k => { const y = 5.4 * (1 - k); at(y, Math.sin(k * 9) * (1 - k)); view.look.y = Math.max(1.35, y + 0.6); view.pos.y = 1.2 + k * 0.35; }, ease.lin); land(); d.set(STAND); puff([0.1, 0.15, -1.4], 5, 0.8);
    audio.play('bag'); E.open.visible = false; E.shut.visible = true; d.set({ rx: -0.6, re: -0.8, rz: 0.4 }); u.position.set(0.78, 0, -1.8); u.rotation.z = -0.06; d.snappy = 24; return d;
  }, async out() { const d = sen(), u = E.umb; E.shut.visible = false; E.open.visible = true; u.rotation.z = 0; audio.play('bag'); d.set(UMB, true); await wait(0.1); audio.play('launch', { volume: 0.5 }); await tween(0.45, k => { d.root.position.y = 6.5 * k; u.position.set(d.root.position.x + 0.22, 6.5 * k + 0.1, -1.72); }, ease.in); u.visible = false; } },
  // 大きなかねの中にいた。足だけ見えていて、頭をぶつけて、くぐって出てくる
  Bell: { place: 'temple', async in() {
    const [x, y, z] = t(BX, 0.12, -4.2), d = full([x, y, z], 1.02, [0, 0, 0], { lx: 0, rx: 0, lz: 0.05, rz: -0.05, le: 0, re: 0, hide: 1 }); flash('#1a1410', 0.9); cut(...BELLCAM); glide(t(5.5, 1.5, 0.6), t(5.7, 1.35, -4), 0.55).catch(() => {}); await wait(0.15); for (let i = 0; i < 4; i++) { audio.play('step'); d.set({ lk: i % 2 ? 0.35 : -0.35, rk: i % 2 ? -0.35 : 0.35 }); await wait(0.09); }
    bong(0.8); await tween(0.12, k => { d.root.position.y = y + Math.sin(k * PI) * 0.1; }); await wait(0.22); d.set({ lk: 0, rk: 0, bow: 1.5 }, true); await move(d.root, { p: [x, y - 0.08, z + 1.1] }, 0.2, ease.out); audio.play('boing'); d.rest(); d.set(STAND); d.root.position.y = 0.12; await tween(0.35, k => { d.root.rotation.z = Math.sin(k * 40) * 0.09 * (1 - k); }); pop(d); land(); return d;
  }, async out() { const [x, y, z] = t(BX, 0.12, -4.2), d = sen(); d.stick.visible = false; d.set({ bow: 1.5, lx: 0, rx: 0, lz: 0.05, rz: -0.05 }); await wait(0.1); await move(d.root, { p: [x, y - 0.08, z] }, 0.16, ease.in); bong(0.6); await wait(0.1); } },
  // かさを深くかぶったお坊さんが、講師だった
  'Straw hat': { place: 'temple', async in() {
    const h = E.hat, [x, y, z] = t(1.1, 0, -4.7), P2 = { lx: -0.9, rx: -0.9, le: -1.3, re: -1.3, lz: 0.3, rz: -0.3, hide: 1 }; h.root.visible = false; E.robe.visible = E.kasa.visible = true; E.kasa.position.set(0, 0, 0); E.kasa.rotation.set(0, 0, 0); const d = full([x, y, z], 1.1, [0, -0.15, 0], P2); d.look = null; await glide(t(0.45, 1.6, -1.9), t(1.0, 1.5, -4.7), 0.35); const stop = async (to, s) => { audio.play('step'); await move(d.root, { p: t(...to) }, s); };
    await stop([0.95, 0, -4.3], 0.16); await wait(0.15); audio.play('whoosh'); d.set({ rx: -2.9, re: -0.4, rz: 0.2 }); await wait(0.1); audio.play('boing'); jump(E.kasa, [1.6, 1.6, 0.4], 0.5, 0.6, [0, 0, -5]).then(() => { E.kasa.visible = false; }, () => {}); d.look = view.pos; await tween(0.16, k => { E.robe.scale.set(1 + k * 0.5, 1 + k * 0.1, 1 + k * 0.5); }); E.robe.visible = false; puff(t(0.95, 0.9, -3.9), 8, 1.1); d.rest(); pop(d); land(); return d;
  }, async out() { const d = sen(); d.stick.visible = false; audio.play('bag'); E.robe.scale.setScalar(1); E.robe.visible = E.kasa.visible = true; E.kasa.position.set(0, 0, 0); E.kasa.rotation.set(0, 0, 0); await wait(0.15); await move(d.root, { p: t(1.1, 0, -4.7) }, 0.25); E.robe.visible = E.kasa.visible = false; E.hat.root.visible = true; } },
};

// ================================================================ ぶっ飛ぶ
const SELF = (p, r = [0, 0, 0], m = 'shock') => { const d = C.self; d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(...r); d.root.scale.setScalar(1); d.mood = m; d.rest(); d.set({ bow: 0, lk: 0, rk: 0, nod: 0, tilt: 0 }, true); d.look = null; d.snappy = 30; return d; };
const start = p => { swapIn(); hush(); only(p); seat(p); tidy(); };
export const BLAST = {
  // かねをつく丸太で、かねにめりこみ、はねかえって星になる
  async 'Bell log'() {
    start('temple'); flash('#fff', 1); E.monk.root.visible = E.hat.root.visible = false; const w = E.swing, d = SELF(t(4.75, 0.12, -4.0), [0, 0, 0]), s = full(t(2.6, 0.12, -3.6), 1.12, [0, PI / 2, 0], { lx: -1.4, rx: -1.4, le: -0.1, re: -0.1, lz: 0.2, rz: -0.2, hide: 1 }); s.mood = 'angry'; d.look = view.pos; d.set({ lx: -0.2, rx: -0.2, lz: -0.3, rz: 0.3 }); cut(t(4.0, 1.7, 1.6), t(4.05, 1.4, -4)); audio.bgm('doom');
    for (const a of [-0.3, -0.62, -0.95]) { const b = w.rotation.z, x = s.root.position.x; audio.play('slide'); s.set({ bow: -0.25 }); await tween(0.28, k => { w.rotation.z = b + (a - b) * k; s.root.position.x = x - 0.16 * k; shake(0.2); }, ease.out); await wait(0.1); } say(s, 'Happy New Year!'); d.set({ lx: -2.6, rx: -2.6 }); await wait(0.6); hush();
    audio.play('whoosh'); s.set({ bow: 0.4 }); let hit = 0; await tween(0.3, k => { w.rotation.z = -0.95 + 1.06 * k; const tip = T0[0] + LX + Math.sin(w.rotation.z) * LL + 0.75; if (tip > d.root.position.x - 0.25) { if (!hit) { hit = 1; audio.play('boing'); shake(0.8); } d.root.position.x = Math.min(T0[0] + BX - 0.72, tip + 0.2); } }, ease.in);
    bong(1.4); flash('#fff', 0.8); shake(1.6); d.root.position.x = T0[0] + BX - 0.72; d.root.rotation.y = PI / 2; d.root.scale.set(1.35, 1.1, 0.22); d.set({ lx: -1.5, rx: -1.5, lz: -1.4, rz: 1.4, le: 0, re: 0 }, true); await tween(0.75, k => { const a = Math.sin(k * 90) * 0.05 * (1 - k * 0.5); d.root.position.y = 0.12 + a; d.root.rotation.z = a * 1.5; w.rotation.z = 0.11 - k * 0.35; });
    audio.play('launch'); shake(1.2); s.mood = 'happy'; d.root.scale.setScalar(1); await splat(t(4.9, 0.5, -3.6)); s.root.visible = false;
  },
  // 巨大なおみくじの筒の上を走って、すべって、ぺちゃんこの紙になる
  async 'Fortune roll'() {
    start('sando'); flash('#fff', 1); H.cast.forEach(d => { d.root.visible = false; }); H.mobs.forEach((m, i) => { m.visible = i < 6; m.position.set(i % 2 ? 1.75 : -1.75, 0, -1.2 - (i >> 1) * 0.75 - (i > 1 ? 1.7 : 0)); m.rotation.set(0, i % 2 ? -0.7 : 0.7, 0); }); H.lively = 0.7; H.birds.forEach(b => { b.visible = false; }); const r = E.roll, R0 = 0.64, d = SELF([0, R0 * 2, -9], [0, 0, 0]), s = full([0.0, 0, -10.3], 1.1, [0, 0, 0], { lx: -1.5, rx: -1.5, le: -0.1, re: -0.1, hide: 1 }); s.mood = 'angry'; r.visible = true; r.scale.setScalar(1); cut([0.35, 1.9, 3.6], [0, 1.1, -5]); audio.bgm('cancan'); audio.setTempo(1.4); d.look = view.pos;
    const roll = z => { r.position.set(0, R0, z); E.rollIn.rotation.x = z / R0; }; roll(-9); let n = 0, tt = 0; const off = onFrame(dt => { tt += dt; const a = Math.sin(tt * 34); if (d.root.scale.y > 0.5) d.set({ lk: a * 1.2, rk: -a * 1.2, lx: -a * 1.5, rx: a * 1.5, le: -1.2, re: -1.2, lz: -0.5, rz: 0.5 }); });
    try {
      await tween(1.7, k => { const z = -9 + 7.4 * k; roll(z); d.root.position.set(Math.sin(k * 20) * 0.06, R0 * 2 + Math.abs(Math.sin(k * 40)) * 0.05, z); d.root.rotation.z = Math.sin(k * 20) * 0.12; if (k > n * 0.12) { n++; audio.play('step'); shake(0.3 + k * 0.4); } if (k > 0.2) s.root.visible = false; }, t2 => t2 * t2 * 0.6 + t2 * 0.4);
      audio.play('boing'); await tween(0.3, k => { roll(-1.6 + 0.35 * k); d.root.position.set(0, R0 * 2 * (1 - k * k) + Math.sin(k * PI) * 0.4, -1.6 + 1.5 * k); d.root.rotation.x = 1.4 * k; }, ease.lin);
    } finally { off(); }
    d.root.rotation.set(0, 0, 0); d.root.position.set(0, 0.03, -0.1); d.root.rotation.x = -PI / 2; d.set({ lx: 0, rx: 0, lz: -1.6, rz: 1.6, le: 0, re: 0, lk: 0, rk: 0 }, true); audio.play('crash'); shake(1.5); await tween(0.42, k => { const z = -1.25 + 4.6 * k; roll(z); if (z > -0.7) d.root.scale.z = 0.05; }, ease.in); flash('#1a1410', 1); r.visible = false; audio.play('fart', { size: 0.5 }); cut([0.1, 2.3, 2.6], [0, 0.55, -0.5]); H.lively = 0; d.look = null; await wait(0.55); 
    // 紙になって、風にまう
    audio.bgm(null); audio.play('bag'); await tween(0.3, k => { d.root.rotation.x = -PI / 2 * (1 - k); d.root.position.y = 0.03 + k * 0.25; }, ease.back); d.look = view.pos; say(d, 'I am... bad luck.'); await wait(0.85); hush(); audio.play('whoosh'); await tween(1.4, k => { d.root.position.set(Math.sin(k * 9) * 1.0 * k, 0.28 + k * 4.6, -0.1 - k * 1.5); d.root.rotation.set(Math.sin(k * 11) * 0.7, k * 9, Math.sin(k * 8) * 0.6); view.look.y = 0.55 + k * 2.8; }, ease.in); audio.play('twinkle'); await wait(0.35); d.root.scale.setScalar(1);
  },
  'Bell rope': async () => { start('haiden'); await J.BLAST.鈴のひも(); },
  'Trap path': async () => { start('sando'); await J.BLAST.参道が抜ける(); },
};
