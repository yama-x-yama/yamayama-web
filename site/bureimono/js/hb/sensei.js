// 本番モードのマナー講師：どこかにかくれて、ずっと見ている。大きなミスで出てくる。怒りが満タンで、ぶっ飛ばす
//   buildSensei(root) → init({home, rest}) → lurk(怒り0〜4, 場所) / await scold({teach, note, place}) / await blast(場所)
//   場所：'home' 家 ／ 'street' 店の前の道 ／ 'foyer' 入口ホール ／ 'hall' 食堂
import { THREE, G, part, group, flat, toon, bake, canvasTex } from '../toon.js';
import * as P from '../people.js';
import { view, cut, glide, move, tween, wait, ease, shake, onFrame, dolls } from '../core.js';
import { audio } from '../audio.js';
import { shout, caption, flash, show, hush, tapOr } from '../ui.js';
import { C, common, buildCommon, full, jump, pop, land, run, puff, debris, flyStar, splat, STAND } from '../stage.js';

const PI = Math.PI, H = PI / 2, V3 = THREE.Vector3;
const GOLD = 0xe2b23c, SILVER = 0xdfe4ea, WHITE = 0xfffdf6, WINE = 0x8c2436, NAVY = 0x23283c, DARK = 0x1a1410;
const EYE = [0, 1.22, -5.15]; // 席にすわった自分の目
let M = null, home = null, rest = null, busy = 0;
const sen = () => C.sen, no = () => {};
const arr = v => v.isVector3 ? v.toArray() : v;
const sfx = (n, o) => audio.play(n, o);
/** 店や家の物。なければ設計書の座標 */
const O = n => rest?.o?.[n], Q = n => home?.o?.[n];
const at = (o, p) => o?.isObject3D ? arr(o.getWorldPosition(new V3())) : p;

// ================================================================ 道具（出る時だけ見える）
export function buildSensei(root) {
  if (M) return M; if (!C.sen) buildCommon();
  const g = group(root ?? common); M = { g, props: [], now: {} }; common.visible = true;
  const prop = (n, f) => { const q = group(g); f(q); q.visible = false; M[n] = q; M.props.push(q); return q; };
  // 銀のふたのワゴン。中は空どう
  prop('cart', q => {
    part(q, G.round(0.96, 0.7, 0.72, 0.04), WHITE, { p: [0, 0.46, 0] }); part(q, G.box(1.02, 0.05, 0.78), WHITE, { p: [0, 0.82, 0] });
    for (let i = 0; i < 6; i++) part(q, G.cap(0.035, 0.5, 8), 0xf1ead8, { p: [-0.4 + i * 0.16, 0.46, 0.365], s: [1, 1, 0.4], line: 0.5 });
    part(q, G.box(0.99, 0.03, 0.75), GOLD, { p: [0, 0.17, 0] }); part(q, G.cap(0.022, 0.8, 8), GOLD, { p: [0.62, 0.98, 0], r: [H, 0, 0] }); for (const z of [-1, 1]) part(q, G.cap(0.018, 0.2, 8), GOLD, { p: [0.55, 0.92, z * 0.34], r: [0, 0, -0.7] });
    for (const x of [-1, 1]) for (const z of [-1, 1]) part(q, G.cyl(0.075, 0.075, 0.04, 14), DARK, { p: [x * 0.4, 0.075, z * 0.28], r: [H, 0, 0] });
    part(q, G.lathe([[0, 0], [0.36, 0], [0.43, 0.035], [0.41, 0.045], [0.34, 0.02], [0, 0.02]], 30), SILVER, { p: [0, 0.85, 0] });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.2; part(q, G.sphere(0.055, 8), i % 3 ? 0x4f9a45 : 0xffdf4a, { p: [Math.cos(a) * 0.33, 0.9, Math.sin(a) * 0.33], s: [1.2, 0.7, 1] }); }
    bake(q);
  });
  prop('lid', q => { part(q, G.lathe([[0.37, 0], [0.39, 0.02], [0.36, 0.05], [0.36, 0.42], [0.31, 0.68], [0.18, 0.83], [0, 0.87]], 30), SILVER); part(q, G.torus(0.365, 0.016), GOLD, { p: [0, 0.06, 0], r: [H, 0, 0] }); part(q, G.cyl(0.02, 0.03, 0.07, 10), GOLD, { p: [0, 0.89, 0] }); part(q, G.sphere(0.05, 12), GOLD, { p: [0, 0.96, 0] }); part(q, G.cap(0.03, 0.4, 8), 0xffffff, { p: [-0.2, 0.4, 0.31], r: [0, -0.5, 0], s: [1, 1, 0.3], line: 0, flat: true }); bake(q); });
  // 皿の山（1枚ずつゆれる）
  prop('plates', q => { M.plate = Array.from({ length: 18 }, (_, i) => { const m = part(q, G.lathe([[0, 0], [0.1, 0], [0.19, 0.04], [0.185, 0.052], [0.09, 0.016], [0, 0.016]], 22), i % 4 === 3 ? 0xf3d9dc : WHITE); return m; }); });
  // 巨大なシャンパン
  prop('bottle', q => {
    part(q, G.lathe([[0, 0], [0.42, 0], [0.44, 0.06], [0.44, 0.8], [0.36, 1.05], [0.19, 1.26], [0.165, 1.5], [0.19, 1.51], [0.19, 1.56], [0.15, 1.57], [0, 1.57]], 28), 0x1f4a35);
    part(q, G.lathe([[0.372, 1.03], [0.2, 1.26], [0.176, 1.5]], 28), GOLD); part(q, G.torus(0.2, 0.022), GOLD, { p: [0, 1.53, 0], r: [H, 0, 0] }); part(q, G.cap(0.035, 0.4, 8), 0x9fd0b0, { p: [-0.27, 0.45, 0.35], s: [1, 1, 0.3], flat: true, line: 0 }); bake(q);
    const t = canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#fff6df'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b98a22'; c.lineWidth = 14; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = '#8c2436'; c.textAlign = 'center'; c.font = '900 78px serif'; c.fillText('ドキドキ', w / 2, 128); c.fillStyle = '#1a1410'; c.font = '700 38px serif'; c.fillText('特大・激おこ辛口', w / 2, 200); c.font = '700 26px serif'; c.fillText('よくふらないでください', w / 2, 256); });
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.447, 0.447, 0.48, 24, 1, true, -0.95, 1.9), flat(0xffffff, { map: t })); l.position.y = 0.48; q.add(l);
  });
  prop('cork', q => { part(q, G.torus(0.1, 0.034), 0x1d1a20, { p: [0, 0.02, 0], r: [H, 0, 0] }); part(q, G.sphere(0.17, 16), 0x1d1a20, { p: [0, 0.13, 0], s: [1.1, 0.92, 1.05] }); bake(q); });
  // ナプキンの落下傘と、かぶったところ
  prop('chute', q => { part(q, G.lathe([[0, 0.62], [0.35, 0.57], [0.7, 0.4], [0.98, 0.06], [1.0, 0], [0.94, 0.05], [0.66, 0.35], [0.33, 0.5], [0, 0.55]], 26), WHITE); part(q, G.torus(0.985, 0.022), WINE, { p: [0, 0.03, 0], r: [H, 0, 0] }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const a = new V3(x * 0.68, 0.03, z * 0.68), b = new V3(x * 0.26, -0.8, 0.05), d = b.clone().sub(a); const m = part(q, G.cyl(0.008, 0.008, 1, 6), 0xf1ead8, { p: arr(a.clone().add(b).multiplyScalar(0.5)), s: [1, d.length(), 1], line: 0.5 }); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); } bake(q); });
  prop('ghost', q => { part(q, G.lathe([[0, 0.72], [0.17, 0.68], [0.33, 0.46], [0.38, 0.1], [0.5, -0.45], [0.62, -0.98], [0.58, -0.97], [0, -0.9]], 14), WHITE); part(q, G.torus(0.6, 0.022, PI * 2, 14), WINE, { p: [0, -0.93, 0], r: [H, 0, 0] }); bake(q); });
  // シャンデリア（くさりごと、天じょうがわの1点でゆれる）
  prop('chand', q => { part(q, G.cyl(0.014, 0.014, 2.0, 6), GOLD, { p: [0, -1.0, 0] }); part(q, G.sphere(0.13, 14), GOLD, { p: [0, -1.95, 0] }); part(q, G.torus(0.62, 0.032, PI * 2, 30), GOLD, { p: [0, -2.05, 0], r: [H, 0, 0] }); for (let i = 0; i < 4; i++) part(q, G.cap(0.018, 1.2, 6), GOLD, { p: [0, -2.05, 0], r: [H, 0, i * PI / 4] }); for (let i = 0; i < 8; i++) { const a = i * PI / 4, x = Math.cos(a) * 0.62, z = Math.sin(a) * 0.62; part(q, G.cyl(0.05, 0.03, 0.05, 10), GOLD, { p: [x, -2.0, z] }); part(q, G.cyl(0.028, 0.028, 0.13, 10), WHITE, { p: [x, -1.92, z] }); part(q, G.sphere(0.035, 8), 0xffd86a, { p: [x, -1.82, z], s: [1, 1.7, 1], line: 0.6 }); part(q, G.sphere(0.035, 8), 0xcfeaf5, { p: [x, -2.15, z], s: [1, 1.5, 1], line: 0.6 }); } bake(q); });
  // 預かったコートを全部着た玉
  const coats = (q) => { const col = [0x6a5fae, 0x2f6f78, 0xc77b3b, 0x8c2436, 0x55603a]; part(q, G.sphere(0.6, 26), col[0], { s: [1, 0.94, 0.92] }); for (let i = 0; i < 4; i++) part(q, G.torus(0.585 - Math.abs(i - 1.5) * 0.05, 0.055, PI * 2, 26), col[i + 1], { p: [0, -0.3 + i * 0.2, 0], r: [H, (i - 1.5) * 0.12, 0], s: [1, 0.93, 1.6] }); for (const s of [-1, 1]) { part(q, G.cap(0.1, 0.34), col[(s + 3) % 5], { p: [s * 0.62, -0.02, 0.08], r: [0.2, 0, s * 0.5] }); part(q, G.cap(0.09, 0.3), col[(s + 2) % 5], { p: [s * 0.5, 0.28, 0.2], r: [-0.4, 0, s * 1.0] }); } for (let i = 0; i < 4; i++) part(q, G.sphere(0.04, 10), GOLD, { p: [0.02, 0.3 - i * 0.2, 0.585 - Math.abs(i - 1.5) * 0.045] }); bake(q); };
  prop('ball', coats); const sb = C.sen.body; M.suit = group(sb, [0, 0.16, 0]); coats(M.suit); M.suit.visible = false;
  // 受付のベル
  prop('bell', q => { part(q, G.cyl(0.12, 0.13, 0.03, 20), DARK); part(q, G.dome(0.11, 20, 0.5), GOLD, { p: [0, 0.02, 0] }); part(q, G.cyl(0.02, 0.02, 0.05, 10), GOLD, { p: [0, 0.145, 0] }); bake(q); });
  // 赤いじゅうたん：のびる帯と、まいた筒
  prop('strip', q => { const b = group(q); part(b, G.box(1.3, 0.02, 1), 0xb8283c, { p: [0, 0.04, 0.5], line: 0 }); for (const s of [-1, 1]) part(b, G.box(0.06, 0.022, 1), GOLD, { p: [s * 0.56, 0.0415, 0.5], line: 0 }); });
  prop('roll', q => { part(q, G.cyl(0.42, 0.42, 1.3, 26), 0xb8283c, { r: [0, 0, H] }); for (const s of [-1, 1]) { part(q, G.cyl(0.425, 0.425, 0.06, 26), GOLD, { p: [s * 0.56, 0, 0], r: [0, 0, H], line: 0 }); part(q, G.torus(0.33, 0.02, 5, 22), 0x7c1a2a, { p: [s * 0.655, 0, 0], r: [0, H, 0], line: 0.5 }); } part(q, G.box(1.31, 0.05, 0.1), 0x7c1a2a, { p: [0, 0.41, 0], line: 0.6 }); bake(q); });
  // 長すぎるリムジン。後ろ（−x）がトランク
  prop('limo', q => {
    const L = 9, B = 0x20222e; part(q, G.round(L, 0.55, 1.5, 0.12), B, { p: [L / 2 - 0.9, 0.58, 0] }); part(q, G.round(L - 3.1, 0.55, 1.3, 0.16), B, { p: [L / 2 + 0.1, 1.06, 0] });
    for (let i = 0; i < 6; i++) part(q, G.round(0.8, 0.32, 0.04, 0.05), i === 5 ? 0x9fd6e8 : 0xffe2a0, { p: [2.05 + i * 0.97, 1.08, 0.66], line: 0.7 }); part(q, G.box(L - 0.4, 0.04, 0.04), SILVER, { p: [L / 2 - 0.9, 0.55, 0.76], line: 0.5 });
    for (const x of [0.0, 1.0, 6.2, 7.2]) { part(q, G.cyl(0.3, 0.3, 0.16, 20), DARK, { p: [x + 0.2, 0.3, 0.7], r: [H, 0, 0] }); part(q, G.cyl(0.15, 0.15, 0.18, 14), SILVER, { p: [x + 0.2, 0.3, 0.71], r: [H, 0, 0] }); }
    part(q, G.sphere(0.09, 12), 0xffe9a0, { p: [8.08, 0.62, 0.55] }); part(q, G.box(0.05, 0.14, 0.24), 0xe8303a, { p: [-0.92, 0.66, 0.5] }); bake(q);
    M.trunk = group(q, [0.55, 0.86, 0]); part(M.trunk, G.round(1.4, 0.07, 1.4, 0.03), B, { p: [-0.7, 0.02, 0] }); part(M.trunk, G.round(0.3, 0.05, 0.05, 0.02), SILVER, { p: [-1.2, 0.02, 0.7], line: 0.5 });
  });
  // ベッドの引き出し
  prop('drawer', q => { part(q, G.box(0.8, 0.05, 2.0), 0xb98a58, { p: [0, 0.03, 0] }); for (const s of [-1, 1]) { part(q, G.box(0.05, 0.24, 2.0), 0xc99a66, { p: [s * 0.4, 0.13, 0] }); part(q, G.box(0.8, 0.24, 0.05), 0xc99a66, { p: [0, 0.13, s * 1.0] }); } part(q, G.box(0.7, 0.06, 1.8), 0xf3e9d6, { p: [0, 0.08, 0], line: 0.6 }); part(q, G.sphere(0.05, 10), GOLD, { p: [0.45, 0.16, 0.45] }); part(q, G.sphere(0.05, 10), GOLD, { p: [0.45, 0.16, -0.45] }); bake(q); });
  // 洋服だんすのハンガーと、かぶったTシャツ
  prop('hanger', q => { part(q, G.torus(0.06, 0.014, 4.3, 14), SILVER, { p: [0, 0.2, 0], r: [0, 0, -0.6] }); part(q, G.cyl(0.02, 0.02, 0.8, 8), 0xa8703c, { p: [0, 0.08, 0], r: [0, 0, H] }); bake(q); });
  // 窓ふきのゴンドラ
  prop('gondola', q => { part(q, G.box(1.5, 0.08, 0.6), 0x9aa3ad); for (const y of [0.35, 0.75]) part(q, G.cap(0.025, 1.45, 8), 0xf2b91d, { p: [0, y, 0.28], r: [0, 0, H] }); for (const s of [-1, 1]) { part(q, G.cap(0.025, 0.75, 8), 0xf2b91d, { p: [s * 0.74, 0.4, 0.28] }); part(q, G.cyl(0.012, 0.012, 4, 6), 0x3a3f4a, { p: [s * 0.74, 2.3, 0] }); } part(q, G.cyl(0.13, 0.1, 0.24, 14), 0x4aa3d8, { p: [0.52, 0.17, 0.1] }); bake(q); });
  // 食堂のクロス（胴上げ用）と、星つきの給仕たち
  prop('sheet', q => { M.cloth = part(q, new THREE.PlaneGeometry(1.9, 1.7, 10, 10), toon(WHITE, { side: THREE.DoubleSide, name: 'sheet' }), { line: 0 }); });
  // 入口のベルベットのロープ
  prop('poles', q => { for (const s of [-1, 1]) { part(q, G.cyl(0.2, 0.22, 0.05, 20), GOLD, { p: [s * 0.95, 0.025, 0] }); part(q, G.cyl(0.035, 0.04, 1.0, 12), GOLD, { p: [s * 0.95, 0.52, 0] }); part(q, G.sphere(0.075, 14), GOLD, { p: [s * 0.95, 1.08, 0] }); } bake(q); });
  prop('ropes', q => { M.rope = [-1, 1].map(() => part(q, G.cyl(0.045, 0.045, 1, 10), 0xa8203a)); });
  // ---- 食堂の新しい出方の道具
  const label = (q, w, h, y, z, r, lines, o = {}) => { const t = canvasTex(512, 512 * h / w | 0, (c, W, H) => { c.fillStyle = o.bg ?? '#fff6df'; c.fillRect(0, 0, W, H); c.strokeStyle = o.rim ?? '#b98a22'; c.lineWidth = 12; c.strokeRect(12, 12, W - 24, H - 24); c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [s, y1, px, col] of lines) { c.fillStyle = col ?? '#1a1410'; c.font = `900 ${px}px serif`; c.fillText(s, W / 2, H * y1); } }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(0xffffff, { map: t })); m.position.set(0, y, z); if (r) m.rotation.set(...r); m.userData.live = true; q.add(m); return m; };
  // 台車の上の、大きすぎる寸胴なべ。中身は空どう（スープは水面だけ）
  prop('pot', q => {
    part(q, G.round(1.15, 0.07, 0.95, 0.03), 0x7a4a2a, { p: [0, 0.17, 0] }); for (const x of [-1, 1]) for (const z of [-1, 1]) part(q, G.cyl(0.075, 0.075, 0.05, 14), DARK, { p: [x * 0.45, 0.075, z * 0.36], r: [H, 0, 0] });
    part(q, G.lathe([[0, 0.2], [0.44, 0.2], [0.46, 0.24], [0.46, 0.96], [0.495, 0.98], [0.495, 1.01], [0.44, 1.01], [0.44, 0.8]], 32), SILVER); part(q, G.torus(0.462, 0.014, PI * 2, 30), GOLD, { p: [0, 0.86, 0], r: [H, 0, 0], line: 0.5 }); for (const s of [-1, 1]) part(q, G.torus(0.1, 0.022, PI, 12), SILVER, { p: [s * 0.47, 0.72, 0], r: [H, 0, -s * H] });
    part(q, G.cap(0.03, 0.42, 8), 0xffffff, { p: [-0.32, 0.56, 0.335], s: [1, 1, 0.3], flat: true, line: 0 }); part(q, G.cyl(0.44, 0.44, 0.02, 30), 0xe88a34, { p: [0, 0.95, 0], line: 0 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.36 - (i % 2) * 0.05; part(q, G.box(0.055, 0.04, 0.055), i % 3 ? 0xd9a35a : 0x4f9a45, { p: [Math.cos(a) * r, 0.972, Math.sin(a) * r], r: [0.2, a, 0.2], line: 0.5 }); } bake(q);
    label(q, 0.46, 0.27, 0.5, 0.468, null, [['本日のスープ', 0.36, 74, '#8c2436'], ['底は見ないでください', 0.72, 40]]);
  });
  // 三角メガネをかけた潜望鏡。原点は筒の下
  prop('scope', q => { part(q, G.cyl(0.05, 0.055, 0.62, 14), 0x596273, { p: [0, 0.31, 0] }); part(q, G.torus(0.055, 0.012, PI * 2, 14), GOLD, { p: [0, 0.5, 0], r: [H, 0, 0], line: 0.5 }); part(q, G.sphere(0.075, 14), 0x596273, { p: [0, 0.64, 0] }); part(q, G.cyl(0.078, 0.07, 0.17, 16), 0x596273, { p: [0, 0.65, 0.08], r: [H, 0, 0] }); part(q, G.sphere(0.068, 14), 0xffffff, { p: [0, 0.65, 0.16], s: [1, 1, 0.4], line: 0 }); part(q, G.sphere(0.028, 12), 0x120d0a, { p: [0, 0.65, 0.188], s: [1, 1, 0.4], line: 0 }); part(q, G.torus(0.082, 0.015, PI * 2, 20), 0xd8202f, { p: [0, 0.65, 0.17], line: 0.5 }); for (const s of [-1, 1]) part(q, G.cone(0.034, 0.12, 10), 0xd8202f, { p: [s * 0.095, 0.715, 0.165], r: [0, 0, -s * 0.95], s: [1, 1, 0.5], line: 0.6 }); bake(q); });
  // 講師の顔の気球（窓の外）。原点はかごの底
  prop('balloon', q => {
    const e = M.env = group(q, [0, 3.45, 0]), SK = 0xf3c49b, RED = 0xd8202f; e.userData.live = true; part(e, G.lathe([[0.2, -1.5], [0.32, -1.36], [0.8, -0.95], [1.16, -0.35], [1.25, 0.15], [1.1, 0.68], [0.68, 1.08], [0, 1.24]], 28), SK, { line: 2 }); part(e, G.sphere(1, 24), 0x1d1a20, { p: [0, 0.42, -0.16], s: [1.24, 0.95, 1.2], line: 2 }); part(e, G.sphere(0.5, 18), 0x1d1a20, { p: [0, 1.52, 0], s: [1, 0.85, 1], line: 2 });
    for (const s of [-1, 1]) { part(e, G.sphere(0.27, 18), 0xffffff, { p: [s * 0.42, 0.1, 1.06], r: [0, s * 0.36, 0], s: [1, 1, 0.45] }); part(e, G.sphere(0.085, 12), 0x120d0a, { p: [s * 0.4, 0.08, 1.185], s: [1, 1, 0.4], line: 0 }); part(e, G.torus(0.33, 0.055, PI * 2, 24), RED, { p: [s * 0.44, 0.1, 1.1], r: [0, s * 0.36, s * 0.16], s: [1.1, 0.86, 1] }); part(e, G.cone(0.13, 0.4, 10), RED, { p: [s * 0.83, 0.38, 0.95], r: [0, 0, -s * 0.95], s: [1, 1, 0.5] }); part(e, G.cap(0.045, 0.3, 8), 0x1d1a20, { p: [s * 0.42, 0.52, 1.07], r: [0, 0, H + s * 0.4] }); }
    part(e, G.cap(0.04, 0.1, 8), RED, { p: [0, 0.12, 1.24], r: [0, 0, H] }); part(e, G.sphere(0.13, 14), SK, { p: [0, -0.14, 1.23] }); part(e, G.torus(0.2, 0.05, PI * 2, 18), 0xc91d3c, { p: [0, -0.52, 1.03], r: [0.35, 0, 0], s: [1.2, 0.5, 1] }); bake(e);
    part(q, G.round(1.15, 0.62, 0.85, 0.08), 0xb07a3e, { p: [0, 0.3, 0] }); part(q, G.torus(0.5, 0.045, PI * 2, 24), 0x8a5a2c, { p: [0, 0.63, 0], r: [H, 0, 0], s: [1.18, 0.86, 1] }); for (let i = 0; i < 5; i++) part(q, G.box(0.03, 0.56, 0.02), 0x8a5a2c, { p: [-0.44 + i * 0.22, 0.3, 0.43], line: 0 }); part(q, G.box(1.1, 0.03, 0.02), 0x8a5a2c, { p: [0, 0.3, 0.435], line: 0 }); for (const x of [-1, 1]) for (const z of [-1, 1]) part(q, G.cap(0.014, 1.45, 5), 0xf1ead8, { p: [x * 0.4, 1.32, z * 0.28], r: [z * 0.1, 0, x * 0.2], line: 0.7 }); bake(q);
  });
  // 立って歩く、特大のメニュー。左が表紙のちょうつがい、中は飛び出す絵本
  prop('book', q => {
    const w = 1.0, h = 1.8, b = group(q); part(b, G.round(w + 0.06, h + 0.04, 0.05, 0.02), 0x7c2038, { p: [0, h / 2 + 0.03, -0.03] }); part(b, G.box(w, h - 0.04, 0.03), 0xfff6df, { p: [0, h / 2 + 0.03, 0.0], line: 0.5 }); bake(b);
    const c = M.cover = group(q, [-w / 2 - 0.02, 0, 0.03]), cb = group(c); part(cb, G.round(w + 0.06, h + 0.04, 0.045, 0.02), 0x7c2038, { p: [w / 2 + 0.02, h / 2 + 0.03, 0.025] }); part(cb, G.box(w - 0.03, h - 0.05, 0.02), 0xfff6df, { p: [w / 2 + 0.02, h / 2 + 0.03, -0.004], line: 0 }); part(cb, G.round(0.86, 1.6, 0.01, 0.03), GOLD, { p: [w / 2 + 0.02, h / 2 + 0.03, 0.05], line: 0 }); part(cb, G.round(0.8, 1.54, 0.012, 0.03), 0x7c2038, { p: [w / 2 + 0.02, h / 2 + 0.03, 0.052], line: 0 }); bake(cb);
    const f = label(c, 0.66, 0.42, 1.2, 0.062, null, [['Menu', 0.4, 170, '#fff0c0'], ['ひらくな、とは言っていない', 0.78, 36, '#fff0c0']], { bg: '#7c2038', rim: '#e2b23c' }); f.position.x = w / 2 + 0.02; const n = label(c, 0.8, 1.1, 1.0, -0.018, [0, PI, 0], [['本日のおすすめ', 0.14, 58, '#8c2436'], ['前菜　　無礼のマリネ', 0.34, 38], ['魚　　　無礼のムニエル', 0.5, 38], ['肉　　　無礼の丸焼き', 0.66, 38], ['お代　　無礼者のおごり', 0.84, 38]]); n.position.x = w / 2 + 0.02;
    const star = (n1, r0, r1, d) => { const s = new THREE.Shape(); for (let i = 0; i < n1 * 2; i++) { const a = i / n1 * PI, r = i % 2 ? r0 : r1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); };
    M.pops = [group(q, [0, 1.0, 0.03]), group(q, [0, 0.03, 0.03])]; part(M.pops[0], star(14, 0.46, 0.72, 0.015), 0xe8303a); part(M.pops[0], star(14, 0.36, 0.58, 0.015), 0xffdf4a, { p: [0, 0, 0.02], line: 0.6 }); bake(M.pops[0]); for (let i = 0; i < 5; i++) { const x = -0.44 + i * 0.22; part(M.pops[1], G.round(0.06, 0.34, 0.012, 0.02), i % 2 ? SILVER : GOLD, { p: [x, 0.2, 0] }); if (i % 2) for (const s of [-1, 0, 1]) part(M.pops[1], G.round(0.018, 0.14, 0.012, 0.006), SILVER, { p: [x + s * 0.032, 0.42, 0], line: 0.6 }); else part(M.pops[1], G.round(0.07, 0.2, 0.012, 0.03), GOLD, { p: [x, 0.42, 0], line: 0.6 }); } part(M.pops[1], G.round(1.1, 0.12, 0.012, 0.03), 0x2f7a45, { p: [0, 0.06, 0.012] }); bake(M.pops[1]);
  });
  // 「予約席」の小さな丸い机。原点は床。中に人が入っている
  prop('yoyaku', q => { part(q, G.lathe([[0.6, -0.72], [0.56, -0.3], [0.54, -0.02], [0.52, 0], [0, 0]], 30), WHITE); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; part(q, G.cap(0.028, 0.56, 6), 0xf1ead8, { p: [Math.cos(a) * 0.575, -0.38, Math.sin(a) * 0.575], r: [-Math.sin(a) * 0.08, 0, Math.cos(a) * 0.08], line: 0.4 }); } part(q, G.torus(0.598, 0.014, PI * 2, 30), GOLD, { p: [0, -0.7, 0], r: [H, 0, 0], line: 0.5 }); for (const s of [-1, 1]) { part(q, G.lathe([[0, 0], [0.07, 0], [0.12, 0.014], [0.12, 0.02], [0.07, 0.006], [0, 0.006]], 20), WHITE, { p: [s * 0.36, 0.004, 0.06], line: 0.7 }); part(q, G.sphere(0.045, 10), 0x8a4a2a, { p: [s * 0.36, 0.03, 0.06], s: [1.2, 0.5, 1], line: 0.6 }); } bake(q); label(q, 0.42, 0.21, -0.24, 0.612, [-0.09, 0, 0], [['予約席', 0.4, 120, '#8c2436'], ['（人は入っていません）', 0.78, 40]]); });
  prop('vase', q => { part(q, G.lathe([[0, 0], [0.06, 0], [0.075, 0.05], [0.04, 0.12], [0.055, 0.15], [0, 0.15]], 14), GOLD); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.028 * Math.sqrt(i); part(q, G.sphere(0.042, 9), [0xd9455f, 0xffffff, 0xf4a6b8][i % 3], { p: [Math.cos(a) * r * 1.4, 0.22 - r * 0.6, Math.sin(a) * r * 1.4], line: 0.6 }); part(q, G.cap(0.008, 0.08, 5), 0x3f8a45, { p: [Math.cos(a) * r, 0.17, Math.sin(a) * r], line: 0 }); } bake(q); });
  // 観葉植物になりきるための葉っぱ（両手と頭）
  prop('leaves', q => { M.leaf = [0, 1, 2].map(i => { const b = group(q); part(b, G.cap(0.014, 0.3, 6), 0x3a7040, { p: [0, 0.12, 0], line: 0.5 }); for (let k = 0; k < 5; k++) { const s = k % 2 ? 1 : -1; part(b, G.sphere(1, 10), [0x2f7a45, 0x3f9455, 0x27683a][k % 3], { p: [s * 0.13 * (k < 4), 0.12 + k * 0.075, 0.02], r: [0, 0, -s * 0.9 * (k < 4)], s: [0.055, 0.17, 0.02], line: 0.7 }); } bake(b); return b; }); });
  // ---- 短い版の道具
  prop('plane', q => { const tri = (a, col) => { const g1 = new THREE.BufferGeometry(); g1.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a.flat()), 3)); g1.computeVertexNormals(); part(q, g1, toon(col, { side: THREE.DoubleSide, name: 'paper' + col }), { line: 0 }); }; for (const s of [-1, 1]) { tri([[0, 0, 0.34], [s * 0.22, 0.05, -0.26], [s * 0.02, 0, -0.26]], 0xffffff); tri([[0, 0, 0.34], [s * 0.02, 0, -0.26], [0, -0.11, -0.26]], 0xd8d2c4); } });
  prop('letter', q => { M.letters = [['さっきも', '言いました'], ['またですか', '（三角メガネより）'], ['お元気ですか', 'わたしは激おこです']].map(([a, b]) => { const m = label(q, 0.5, 0.36, 0, 0, null, [[a, 0.36, 92, '#d8202f'], [b, 0.72, b.length > 7 ? 46 : 84]], { bg: '#fffdf6', rim: '#d8202f' }); m.visible = false; return m; }); });
  prop('fan', q => { part(q, G.cyl(0.03, 0.03, 0.24, 10), 0xd8202f, { p: [0, 0.1, 0] }); part(q, G.sphere(0.075, 14), 0xf3c49b, { p: [0, 0.03, 0] }); part(q, G.cap(0.075, 0.7, 12), 0x43434d, { p: [0, -0.42, 0] }); part(q, G.cyl(0.085, 0.085, 0.05, 14), 0xffffff, { p: [0, -0.05, 0] }); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.09; part(q, G.box(0.075, 0.78, 0.014), i % 2 ? 0xf1ead8 : WHITE, { p: [Math.sin(a) * 0.6, 0.18 + Math.cos(a) * 0.43, (i % 2) * 0.02], r: [0, 0, -a], line: 0.6 }); } bake(q); });
  M.gawk = [];
  return M;
}
/** 給仕3人（ぶっ飛びの時だけ、はじめて作る） */
function crew() {
  if (M.crew) return M.crew; const hs = [P.hair.short, P.hair.bob, P.hair.swirl], cs = [0x2b211c, 0x54382b, 0x8d8a94];
  return M.crew = hs.map((h, i) => { const d = P.doll({ top: 0xfffdf6, bottom: DARK, hair: h, hairColor: cs[i], shoes: DARK, glove: 0xffffff, extra: q => { part(q.body, G.lathe([[0.292, 0.02], [0.293, 0.12], [0.273, 0.34], [0.2, 0.5]], 18), WINE, { s: [1, 1, 0.84] }); for (const s of [-1, 1]) part(q.body, G.cone(0.05, 0.1, 4), DARK, { p: [s * 0.05, 0.53, 0.2], r: [0, 0, s * H] }); } }); M.g.add(d.root); dolls.add(d); d.root.visible = false; if (i) { d.mouth.visible = false; d.eyes.forEach(e => { e.g.visible = e.brow.visible = false; }); } /* 手前の2人は、うしろ姿だけ */ return d; });
}
export function init(o = {}) { home = o.home ?? home; rest = o.rest ?? rest; if (!M) buildSensei(); lurk(0); }

// ---------------------------------------------------------------- さわった物を、もとにもどす
let undo = [];
/** 物の今の形をおぼえる */
function keep(o) { if (!o?.isObject3D) return o; const l = []; o.traverse(q => l.push([q, q.position.clone(), q.quaternion.clone(), q.scale.clone(), q.visible])); undo.push(() => l.forEach(([q, p, r, s, v]) => { q.position.copy(p); q.quaternion.copy(r); q.scale.copy(s); q.visible = v; })); return o; }
/** 店や家の set() で動かす。はじめの値は get()（なければ0）で、終わりに必ずもどす */
const val = (w, n) => { const v = w?.get?.(n); return typeof v === 'number' ? v : 0; };
function turn(w, name, b, d, e = ease.out) { if (!w?.set) return wait(d); const a = M.now[name] ?? val(w, name); if (!(name in M.now)) undo.push(() => w.set(name, a)); M.now[name] = b; return tween(d, k => w.set(name, a + (b - a) * k), e); }
function restore() {
  const l = undo; undo = []; M.now = {}; l.reverse().forEach(f => f()); M.props.forEach(p => { p.visible = false; p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.scale.setScalar(1); }); M.suit.visible = false; M.trunk.rotation.set(0, 0, 0);
  for (const d of [C.sen, C.self]) { d.root.visible = false; d.root.position.set(0, 0, 0); d.root.rotation.set(0, 0, 0); d.root.scale.setScalar(d.o.scale ?? 1); d.neck.visible = true; d.legs.forEach(q => { q.visible = true; }); d.snappy = 11; d.look = null; d.mood = 'calm'; d.rest(); d.set({ ...STAND, nod: 0, tilt: 0, turn: 0, lean: 0, twist: 0 }, true); }
  C.sen.stick.visible = true; C.sen.look = view.pos; M.crew?.forEach(d => { d.root.visible = false; }); C.star.visible = false; [...C.puffs, ...C.bits].forEach(m => { m.visible = false; }); view.roll = 0;
}
const seen = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
/** まわりの人が、いっせいにこちらを見る。じゃまな所に立つ人は、よける（見えなくする） */
function gawk(target, place) { const l = [...dolls].filter(d => d !== C.sen && d !== C.self && !M.crew?.includes(d) && seen(d.root)).map(d => [d, d.look, d.mood, d.root.visible, d.eye]); l.forEach(([d]) => { if ('eye' in d) d.eye = target; else d.look = target; d.mood = 'glare'; }); M.people = l.map(q => q[0]); if (place !== 'home') { const v = new V3(), room = z => z > 5 ? 'street' : z > 0 ? 'foyer' : 'hall'; M.people.forEach(d => { if (room(d.root.getWorldPosition(v).z) !== place) d.root.visible = false; }); } undo.push(() => l.forEach(([d, k, m, v, e]) => { if ('eye' in d) d.eye = e; else d.look = k; d.mood = m; d.root.visible = v; })); }
function clear(p, r = 0.75, all) { const v = new V3(); M.people?.forEach(d => { d.root.getWorldPosition(v); if ((all || !d.o.sit) && Math.hypot(v.x - p[0], v.z - p[2]) < r) d.root.visible = false; }); }
/** ぶっ飛びの間は、連れ（席のま向かい）のほかの人を描かない（軽くする） */
function crowd() { const v = new V3(); M.people?.forEach(d => { d.root.getWorldPosition(v); if (!(d.o.sit && Math.abs(v.x) < 0.5 && v.z < -6 && v.z > -8)) d.root.visible = false; }); }
/** カメラを向ける。遠い所へは、まばたき1回でとぶ（壁や人を通りぬけない） */
function aim(p, l, d = 0.38, o) { if (view.pos.distanceTo(new V3(...p)) > 1.3) { flash('#1a1410', 1); cut([p[0], p[1] + 0.03, p[2] + 0.12], l); } const g = glide(p, l, d, { ease: ease.out, ...o }); g.catch(no); return g; } // 待たない時も、とちゅうでやめた時に怒られないように
const face = (p, q = view.pos) => Math.atan2(q.x - p[0], q.z - p[2]);
const headAt = (d, y = 0) => { d.root.updateWorldMatrix(true, true); const v = d.head.getWorldPosition(new V3()); v.y += y; return v; };
/** 人の上にのせた物を、その人の動きに合わせる */
function ride(o, f) { const off = onFrame(f); undo.push(off); f(0); return off; }
const steps = (n, gap = 0.12, v = 0.7) => { for (let i = 0; i < n; i++) sfx('step', { delay: i * gap, volume: v }); };
/** 足だけ動かして進む */
async function trot(d, to, sec, ry, speed = 20) { let t = 0; const off = onFrame(dt => { t += dt; const a = Math.sin(t * speed); d.set({ lk: a * 0.9, rk: -a * 0.9 }); }); steps(Math.max(2, sec / 0.13 | 0), 0.13); try { await move(d.root, { p: to, ...(ry === undefined ? {} : { r: [0, ry, 0] }) }, sec, ease.lin); } finally { off(); d.set(STAND); } }

// ================================================================ 出方
const seatEye = [0.08, 1.3, -5.12];
export const SPOTS = {
  // ---------------------------------------------------------------- 食堂
  /** 銀のふたの料理が来た。ふたを取ると、講師 */
  銀のふた: { place: 'hall', async in() {
    const T = [-1.12, 0, -6.35], r = face(T, new V3(...seatEye)), d = full([T[0], -0.66, T[2]], 1.1, [0, r, 0], { lx: 0, rx: 0, le: -0.2, re: -0.2, lz: -0.05, rz: 0.05, hide: 1 }), c = M.cart, l = M.lid; clear(T); d.root.visible = false; c.visible = l.visible = true; d.mood = 'calm'; let up = 0, tilt = 0;
    aim(seatEye, [-1.0, 1.05, -6.3], 0.45); sfx('slide'); steps(4, 0.16, 0.4);
    const cart = (x, z) => { c.position.set(x, 0, z); c.rotation.y = r; d.root.position.x = x; d.root.position.z = z; l.position.set(x, 0.88 + up, z); l.rotation.set(0, r, tilt); }; cart(-3.6, -7.0);
    await tween(0.75, k => cart(-3.6 + (T[0] + 3.6) * k, -7.0 + (T[2] + 7) * k), ease.out); sfx('cup'); c.rotation.y = r; await wait(0.35);
    for (let i = 0; i < 2; i++) { sfx('cup'); shake(0.3); await tween(0.16, k => { up = Math.sin(k * PI) * 0.06; tilt = Math.sin(k * 6.283) * 0.08; cart(T[0], T[2]); }); } await wait(0.18);
    sfx('gag'); sfx('whoosh'); puff([T[0], 1.25, T[2] + 0.2], 8, 1); await tween(0.26, k => { d.root.visible = k > 0.3; up = k * 0.95; tilt = k * 0.5; cart(T[0], T[2]); }, ease.out); d.mood = 'glare'; d.look = view.pos; await wait(0.42);
    sfx('boing'); pop(d); d.rest(); await tween(0.26, k => { d.root.position.y = -0.66 + 0.6 * k; const y = headAt(d).y + 0.18; up = Math.max(y - 0.88, 0.95 - k * 0.1); tilt = 0.5 - k * 0.36; cart(T[0], T[2]); }, ease.back); sfx('cup'); shake(0.7);
    ride(l, () => { const h = headAt(d); l.position.set(h.x, h.y + 0.17, h.z); l.rotation.set(-0.1, r, 0.14 + (d.mood === 'angry' ? Math.sin(d.t * 50) * 0.03 : 0)); }); return d;
  }, async out() { const d = sen(), c = M.cart; d.set({ lx: 0, rx: 0, lz: -0.05, rz: 0.05 }); d.stick.visible = false; sfx('whoosh'); await move(d.root, { p: [d.root.position.x, -0.66, d.root.position.z] }, 0.2, ease.in); sfx('cup'); sfx('slide'); const a = c.position.clone(); await tween(0.5, k => { c.position.set(a.x - 3 * k, 0, a.z - 0.65 * k); d.root.position.x = c.position.x; d.root.position.z = c.position.z; }, ease.in); } },
  /** 厨房の戸をけって、皿の山と走ってくる */
  皿の山: { place: 'hall', pose: { rx: 0.3, rz: 0.7, re: -1.5 }, async in() {
    const T = [-1.45, 0, -6.9], K = at(O('kitchenDoor'), [-6, 0, -7]), d = full([K[0] + 0.1, 0, K[2]], 1.1, [0, H, 0], { hide: 1, rx: 0.3, rz: 0.7, re: -1.5 }), s = M.plates; clear(T); clear([-2.6, 0, -6.9]); d.root.visible = false; let lean = 0, hop = 0; s.visible = true;
    ride(s, () => { const t = d.t; d.root.updateWorldMatrix(true, false); s.position.copy(d.root.position); s.rotation.y = d.root.rotation.y; s.visible = d.root.visible; M.plate.forEach((m, i) => { const k = i / 17; m.position.set(0.56 + Math.sin(t * 9 - i * 0.28) * 0.05 * k * 1.4, 1.02 + i * (0.056 + hop * 0.03 * k), 0.36 + lean * k * k + Math.cos(t * 7 - i * 0.3) * 0.03 * k); m.rotation.set(lean * k * 0.7, 0, Math.sin(t * 9 - i * 0.28) * 0.08 * k); }); });
    await aim(seatEye, [-3.6, 1.25, -6.6], 0.4); sfx('step'); shake(0.4); await wait(0.22); sfx('fusumaBang'); shake(1); turn(rest, 'kitchen', 1, 0.16).catch(no); d.root.visible = true; d.mood = 'glare';
    glide(seatEye, [-1.28, 1.42, -7.04], 0.85, { ease: ease.io }).catch(no); sfx('glass', { volume: 0.4 }); d.set({ lx: -2.6, lz: -0.6 }); await trot(d, T, 0.95, H, 24); d.root.rotation.y = face(T); sfx('slide'); d.rest(); d.set({ rx: 0.3, rz: 0.7, re: -1.5 });
    await tween(0.34, k => { lean = 0.75 * k; d.set({ bow: 0.25 * k }); }, ease.out); sfx('glass'); d.mood = 'shock'; await wait(0.3); await tween(0.2, k => { lean = 0.75 - 0.85 * k; hop = Math.sin(k * PI); }, ease.io); sfx('cup'); lean = 0; hop = 0; d.set(STAND); d.mood = 'glare'; pop(d); land(); await wait(0.12); return d;
  }, async out() { const d = sen(), K = at(O('kitchenDoor'), [-6, 0, -7]); d.set({ rx: 0.3, rz: 0.7, re: -1.5 }); d.root.rotation.y = -H; glide(seatEye, [-3.4, 1.2, -6.7], 0.5).catch(no); await trot(d, [K[0] - 0.4, 0, K[2]], 0.5, undefined, 26); d.root.visible = false; M.plates.visible = false; await turn(rest, 'kitchen', 0, 0.14); sfx('crash', { volume: 0.7 }); sfx('glass'); sfx('glass', { delay: 0.15 }); shake(0.8); await wait(0.28); } },
  /** 巨大シャンパンの、せんのふりをしていた */
  シャンパンのせん: { place: 'hall', async in() {
    const T = [1.2, 0, -6.4], b = M.bottle, c = M.cork, d = full(T, 1.1, [0, -0.7, 0], { hide: 1 }), r = face(T, new V3(...seatEye)); d.root.visible = false; clear(T); b.visible = c.visible = true; let y = 0, tilt = 0; const put = (x, z) => { b.position.set(x, 0, z); b.rotation.set(0, r, tilt); c.position.set(x - Math.sin(tilt) * 1.5, 1.5 * Math.cos(tilt) + y, z); c.rotation.z = tilt; }; put(4.4, -7.1);
    aim(seatEye, [1.1, 1.2, -6.35], 0.45); sfx('slide'); await tween(0.75, k => { tilt = Math.sin(k * 26) * 0.07 * (1 - k * 0.4); put(4.4 - 3.2 * k, -7.1 + 0.7 * k); }, ease.out); tilt = 0; put(T[0], T[2]); sfx('cup'); await wait(0.3);
    for (let i = 0; i < 3; i++) { sfx('gulp'); shake(0.25 + i * 0.2); await tween(0.17, k => { tilt = Math.sin(k * 6.283) * 0.07 * (i + 1); y = 0.05 * (i + Math.sin(k * PI)); put(T[0], T[2]); }); }
    tilt = 0; await wait(0.24); c.visible = false; sfx('launch'); sfx('boing'); shake(1.2); flash('#fff6c0', 0.7); debris([T[0], 1.6, T[2]], 12, 5, [0xffffff, 0xfff3c0], 0.32); puff([T[0], 1.8, T[2] + 0.1], 9, 1.3); d.root.position.y = 1.0; d.root.scale.set(0.35, 1.6, 0.35); d.root.visible = true; d.set({ lx: -2.9, rx: -2.9, le: 0, re: 0 }, true); d.mood = 'shock';
    glide(seatEye, [1.0, 2.0, -6.35], 0.22).catch(no); await tween(0.34, k => { d.root.position.set(T[0], 1.0 + 1.6 * k, T[2]); d.root.scale.set(0.35 + 0.75 * k, 1.6 - 0.5 * k, 0.35 + 0.75 * k); d.root.rotation.y = r + (1 - k) * 9; }, ease.out); pop(d); d.rest(); d.mood = 'glare'; const L = [1.0, 0, -6.3]; b.rotation.z = 0; move(b, { p: [1.75, 0, -7.0] }, 0.3).catch(no);
    glide(seatEye, [1.0, 1.42, -6.3], 0.3).catch(no); await jump(d.root, L, 0.3, 0.2, [0, face(L), 0]); land(); return d;
  }, async out() { const d = sen(), b = M.bottle; sfx('whoosh'); d.stick.visible = false; const a = d.root.position.clone(), q = b.position.clone(); await tween(0.36, k => { d.root.position.lerpVectors(a, q, k); d.root.position.y = Math.sin(k * PI * 0.72) * 2.3; const s = 1.1 - 0.75 * k * k; d.root.scale.set(s, 1.1, s); d.root.rotation.y = k * 7; }, ease.lin); d.root.visible = false; M.cork.visible = true; M.cork.position.set(q.x, 1.5, q.z); sfx('cup'); sfx('slide'); await tween(0.45, k => { b.position.x = q.x + 3.2 * k; M.cork.position.x = b.position.x; }, ease.in); } },
  /** 大きなナプキンの落下傘でおりてきて、自分がかぶる */
  ナプキンの落下傘: { place: 'hall', async in() {
    const T = [0.98, 0, -6.55], d = full([T[0], 3.6, T[2]], 1.08, [0, -0.6, 0], { lx: -2.85, rx: -2.85, le: 0, re: 0, lz: 0.05, rz: -0.05, hide: 1 }), c = M.chute, h = M.ghost; clear(T); d.mood = 'calm'; c.visible = true; let on = 1, open = 0.12;
    ride(c, () => { if (!on) return; c.scale.set(open, 0.6 + 0.4 * open, open); c.position.set(d.root.position.x, d.root.position.y + 1.82 + 0.8 * c.scale.y, d.root.position.z); c.rotation.set(0, d.root.rotation.y, d.root.rotation.z); });
    aim(seatEye, [0.85, 2.7, -6.5], 0.5); sfx('whoosh'); let pf = 0; await tween(1.4, k => { if (k > 0.28 && !pf) { pf = 1; sfx('envelope'); shake(0.5); tween(0.25, q => { open = 0.12 + 0.88 * q; }, ease.back).catch(no); } d.root.position.set(T[0] + Math.sin(k * 7) * 0.1, 2.9 * (1 - k), T[2]); d.root.rotation.z = Math.sin(k * 7 + 1) * 0.1 * (1 - k); d.set({ lk: Math.sin(k * 14) * 0.3, rk: -Math.sin(k * 14) * 0.3 }); view.look.y = Math.min(view.look.y, 2.7 - 1.3 * Math.max(0, k * 1.35 - 0.35)); }, ease.lin);
    d.root.position.set(...T); d.root.rotation.set(0, face(T), 0); d.set(STAND); sfx('step'); await wait(0.12); on = 0; sfx('envelope'); await move(c, { p: [T[0], 1.55, T[2]], s: [0.62, 1.05, 0.62] }, 0.22, ease.in); c.visible = false; h.visible = true; h.position.set(T[0], 1.62, T[2]); d.root.visible = false; sfx('bag'); await wait(0.45);
    for (let i = 0; i < 2; i++) { sfx('bag'); await tween(0.16, k => { h.rotation.y = Math.sin(k * 6.283) * 0.3; h.rotation.z = Math.sin(k * 6.283) * 0.08; }); } sfx('whoosh'); sfx('boing'); d.root.visible = true; pop(d); d.rest(); d.mood = 'glare'; move(h, { p: [T[0] + 1.6, 2.5, T[2] - 0.6], r: [1, 2, -2], s: 0.4 }, 0.34, ease.out).then(() => { h.visible = false; }, no); land(); await wait(0.1); return d;
  }, async out() { const d = sen(); d.set({ bow: 0.3, lk: -0.6, rk: -0.6 }); await wait(0.1); sfx('launch', { volume: 0.5 }); d.set({ ...STAND, lx: -2.9, rx: -2.9, le: 0 }); await move(d.root, { p: [d.root.position.x, 4.2, d.root.position.z] }, 0.3, ease.in); } },
  /** シャンデリアにぶら下がって、ふりこで */
  シャンデリア: { place: 'hall', async in() {
    const Z = -7.75, Y = 4.95, L = 4.1, c = M.chand, d = full([0, 0.6, Z], 1.08, [0, 0, 0], { lx: -2.95, rx: -3.0, le: 0, re: 0, lz: 0.1, rz: -0.1, hide: 1 }); c.visible = true; clear([0, 0, Z], 1.2); let a = -1.3, t = 0;
    const put = () => { d.root.position.set(Math.sin(a) * L, Y - Math.cos(a) * L, Z); d.root.rotation.z = a; c.position.set(0, Y, Z); c.rotation.z = a; }; put(); aim(seatEye, [0, 2.2, -7.6], 0.4); sfx('twinkle'); await wait(0.25); sfx('whoosh');
    await tween(0.55, k => { a = -1.3 + 2.0 * k; put(); d.set({ lk: -0.8, rk: -0.5 }); }, ease.io); sfx('glass'); await wait(0.05); sfx('whoosh'); await tween(0.5, k => { a = 0.7 - 0.9 * k; put(); }, ease.io); pop(d); shake(0.5);
    M.swing = ride(c, dt => { t += dt; a = -0.2 * Math.cos(t * 3.2) * Math.exp(-t * 0.4); put(); d.set({ rx: -3.0, rz: -0.1, re: 0, lk: Math.sin(t * 5) * 0.35, rk: -Math.sin(t * 5) * 0.35 }); }); return d;
  }, async out() { M.swing?.(); const d = sen(), c = M.chand, a0 = c.rotation.z; sfx('whoosh'); d.set({ lk: -0.9, rk: -0.5 }); await tween(0.42, k => { const a = a0 + (1.35 - a0) * k * k; d.root.position.set(Math.sin(a) * 4.1, 4.95 - Math.cos(a) * 4.1, -7.75); d.root.rotation.z = a; c.rotation.z = a; }, ease.lin); d.root.visible = false; } },
  /** 寸胴なべのスープから、潜望鏡。目が合ったら、浮上 */
  寸胴の潜望鏡: { place: 'hall', async in() {
    const T = [0.98, 0, -6.95], r = face(T, new V3(...seatEye)), b = M.pot, s = M.scope, d = full([T[0], -1.35, T[2]], 1.08, [0, r, 0], { lx: 0, rx: 0, le: -0.2, re: -0.2, lz: -0.05, rz: 0.05, hide: 1 }); clear(T, 1); d.root.visible = false; b.visible = true; const E = [0.1, 1.5, -5.1]; let x = 3.6, up = -0.8, a = 0; const put = () => { b.position.set(x, 0, T[2]); b.rotation.y = r; s.position.set(x, 0.95 + up, T[2]); s.rotation.y = r + a; }; put();
    aim(E, [0.84, 1.12, -6.95], 0.4); sfx('slide'); await tween(0.5, k => { x = 3.6 - (3.6 - T[0]) * k; put(); b.rotation.z = Math.sin(k * 20) * 0.03 * (1 - k); }, ease.out); sfx('gulp'); s.visible = true; await tween(0.28, k => { up = -0.8 + 0.76 * k; put(); }, ease.out);
    sfx('bell', { volume: 0.5 }); await tween(0.3, k => { a = -1.5 * Math.sin(k * PI / 2); put(); }); await tween(0.3, k => { a = -1.5 + 2.7 * k; put(); }); await wait(0.08); await tween(0.12, k => { a = 1.2 * (1 - k); put(); }, ease.out); sfx('awkward'); await wait(0.42); sfx('gulp'); await tween(0.13, k => { up = -0.04 - 0.8 * k; put(); }, ease.in); puff([T[0], 0.98, T[2]], 5, 0.35); await wait(0.22);
    sfx('launch'); sfx('boing'); shake(1); d.root.visible = true; debris([T[0], 1.0, T[2]], 12, 4, [0xe88a34, 0xf2a860, 0xd9a35a], 0.22); puff([T[0], 1.3, T[2] + 0.2], 8, 1); pop(d); ride(s, () => { const h = headAt(d); s.scale.setScalar(0.8); s.position.set(h.x, h.y + 0.42, h.z); s.rotation.set(0, d.root.rotation.y + d.head.rotation.y + Math.sin(d.t * 5) * 0.5, 0.05); }); glide(E, [0.86, 1.42, -6.95], 0.25).catch(no); await tween(0.28, k => { d.root.position.y = -1.35 + 1.42 * k; }, ease.back); d.rest(); land(); return d;
  }, async out() { const d = sen(), b = M.pot; d.stick.visible = false; d.set({ lx: 0, rx: 0, lz: -0.05, rz: 0.05 }); sfx('gulp'); await tween(0.34, k => { d.root.position.y = 0.07 - 1.9 * k; d.root.rotation.y += 0.25; }, ease.in); puff([d.root.position.x, 1.0, d.root.position.z], 4, 0.3); sfx('slide'); const x = b.position.x; await tween(0.34, k => { b.position.x = x + 3 * k; d.root.position.x = b.position.x; }, ease.in); } },
  /** 窓の夜景に、講師の顔の気球がのぼってくる。指し棒で自分の気球をわる */
  夜景の気球: { place: 'hall', async in() {
    const X = 0.95, Z = -13.55, b = M.balloon, E = [0.62, 1.62, -5.3], L = [0.86, 1.95, -12], d = full([X, -9, Z], 1.05, [0, 0, 0], { hide: 1, lx: -0.5, rx: -0.5 }); clear([1, 0, -9], 1.2); let y = -5.4; const put = v => { y = v; const x = X + 0.8 * Math.max(0, Math.min(1, (v + 1.65) / 2.45)); b.position.set(x, y, Z); d.root.position.set(x, y + 0.05, Z); b.rotation.z = Math.sin(d.t * 2) * 0.02; }; put(y); b.visible = true;
    aim(E, L, 0.45, { zoom: 1.5 }); sfx('fridge', { volume: 0.5 }); await tween(0.75, k => put(-5.4 + 3.75 * k), ease.out); sfx('awkward'); await wait(0.45); sfx('fridge', { volume: 0.7 }); glide(E, [1.52, 1.95, -12], 0.75, { zoom: 2.8 }).catch(no); await tween(0.8, k => put(-1.65 + 2.45 * k), ease.io);
    pop(d); sfx('boing'); let t = 0; M.swing = ride(b, dt => { t += dt; put(0.8 + Math.sin(t * 3) * 0.03); }); await wait(0.12); return d;
  }, async out() { M.swing?.(); const d = sen(), b = M.balloon, y0 = b.position.y, X = b.position.x, Z = b.position.z; d.look = M.env; d.set({ lx: -2.9, lz: 0, le: 0 }); await wait(0.2); sfx('crash', { volume: 0.5 }); sfx('launch'); d.mood = 'shock'; d.look = view.pos; glide(arr(view.pos), [1.0, 2.0, -12], 0.4, { zoom: 1.35 }).catch(no); keep(M.env); await tween(0.95, k => { const x = X + Math.sin(k * 15) * 1.1 * k, y = y0 + 3.2 * k * k + Math.sin(k * 21) * 0.4 * k, z = Z - 2.4 * k, s = 1 - 0.75 * k; b.position.set(x, y, z); b.rotation.z = Math.sin(k * 15) * 1.3 + k * 6; b.scale.setScalar(s); M.env.scale.set(1 - 0.72 * k, 1 - 0.5 * k, 1 - 0.72 * k); d.root.scale.setScalar(1.05 * s); d.root.rotation.z = b.rotation.z; d.root.position.set(x, y, z); }, ease.lin); d.root.visible = b.visible = false; sfx('twinkle'); await wait(0.12); } },
  /** 特大のメニューが歩いてきて、開くと講師の飛び出す絵本。紙なので、横を向くと線 */
  飛び出すメニュー: { place: 'hall', async in() {
    const T = [0.95, 0, -7.25], r = face(T, new V3(...seatEye)), b = M.book, c = M.cover, q = M.pops, E = [0.08, 1.42, -5.1], f = [Math.sin(r), Math.cos(r)], d = full([T[0] + f[0] * 0.2, 0.05, T[2] + f[1] * 0.2], 0.98, [0, r, 0], { hide: 1, lx: 0, rx: 0, lz: -1.1, rz: 1.1, le: 0, re: 0 }); d.look = null; clear(T, 1); d.root.visible = false; q.forEach(p => { p.visible = false; }); undo.push(() => { c.rotation.y = 0; q.forEach(p => { p.visible = false; p.scale.setScalar(1); }); }); b.visible = true; b.position.set(3.4, 0, T[2]); b.rotation.y = r;
    aim(E, [0.8, 1.05, -7.2], 0.4); await wait(0.1); for (let i = 0; i < 3; i++) { const x0 = b.position.x, x1 = [2.4, 1.6, T[0]][i]; sfx('step'); await tween(0.17, k => { b.position.set(x0 + (x1 - x0) * k, Math.sin(k * PI) * 0.12, T[2]); b.rotation.z = Math.sin(k * PI) * (i % 2 ? 0.1 : -0.1); }, ease.lin); } sfx('slide'); await wait(0.22);
    sfx('envelope'); await tween(0.26, k => { c.rotation.y = -2.55 * k; }, ease.out); q.forEach(p => { p.visible = true; p.scale.set(1, 0.01, 1); }); d.root.visible = true; d.mood = 'calm'; sfx('boing'); sfx('gag'); await tween(0.26, k => { q[0].scale.set(0.2 + 0.8 * k, 0.2 + 0.8 * k, 1); q[1].scale.y = Math.max(0.01, k); d.root.scale.set(0.98, 0.98 * Math.max(0.02, k), 0.04); }, ease.back); await wait(0.42);
    sfx('slide', { volume: 0.5 }); await tween(0.42, k => { d.root.rotation.y = r + Math.sin(k * PI) * H * 0.98; }, ease.io); d.mood = 'glare'; await wait(0.14); d.look = view.pos; sfx('gulp'); sfx('boing'); shake(0.8); pop(d); await tween(0.24, k => { d.root.scale.z = 0.04 + 0.94 * k; d.root.position.x = T[0] + f[0] * (0.2 + 0.3 * k); d.root.position.z = T[2] + f[1] * (0.2 + 0.3 * k); }, ease.back); d.rest(); land(); return d;
  }, async out() { const d = sen(), b = M.book, q = M.pops; d.stick.visible = false; const p = d.root.position.clone(); sfx('envelope'); await tween(0.16, k => { d.root.scale.z = 0.98 - 0.94 * k; d.root.position.x = p.x + (b.position.x - p.x) * 0.8 * k; d.root.position.z = p.z + (b.position.z - p.z) * 0.8 * k; }, ease.in); await tween(0.2, k => { M.cover.rotation.y = -2.55 * (1 - k); if (k > 0.55) { d.root.visible = false; q.forEach(o => { o.visible = false; }); } }, ease.in); sfx('step'); shake(0.4); for (let i = 0; i < 2; i++) { const x0 = b.position.x; sfx('step'); await tween(0.15, k => { b.position.x = x0 + 1.1 * k; b.position.y = Math.sin(k * PI) * 0.14; b.rotation.z = -Math.sin(k * PI) * 0.12; }, ease.lin); } } },
  /** となりに「予約席」の机が、いつのまにか近づいてくる。花びんの下に、頭があった */
  予約席: { place: 'hall', async in() {
    const T = [0.98, 0, -6.95], r = face(T, new V3(...seatEye)), E = [0.08, 1.45, -5.1], d = full([3, -1.62, -7.6], 1.1, [0, r, 0], { hide: 1, lx: 0, rx: 0, le: -0.2, re: -0.2 }); clear(T, 1); d.root.visible = false; let ty = 0.74; const put = (x, z, y = d.root.position.y) => { d.root.position.set(x, y, z); desk(x, z, r, ty); }; put(2.5, -7.9);
    aim(E, [0.95, 1.0, -7.0], 0.4); await wait(0.42); for (const [x, z] of [[1.75, -7.5], [T[0], T[2]]]) { const p = d.root.position.clone(); sfx('slide', { volume: 0.6 }); steps(3, 0.06, 0.4); await tween(0.2, k => put(p.x + (x - p.x) * k, p.z + (z - p.z) * k), ease.lin); sfx('cup', { volume: 0.5 }); await wait(0.3); }
    sfx('gag'); sfx('cup'); d.root.visible = true; d.mood = 'glare'; await tween(0.22, k => put(T[0], T[2], -1.62 + 0.98 * k), ease.back); await wait(0.42); sfx('fridge'); sfx('boing'); shake(0.7); glide(E, [0.88, 1.5, -6.95], 0.3).catch(no); await tween(0.32, k => { ty = 0.74 + 0.64 * k; put(T[0], T[2], -0.64 + 0.64 * k); }, ease.back); sfx('glass', { volume: 0.5 }); pop(d); d.rest(); land(); ty = 1.38; M.swing = ride(M.vase, () => { put(T[0], T[2]); M.yoyaku.rotation.z = d.mood === 'angry' ? Math.sin(d.t * 45) * 0.012 : 0; }); return d;
  }, async out() { M.swing?.(); const d = sen(), p = d.root.position.clone(); d.stick.visible = false; d.set({ lx: 0, rx: 0, lz: 0, rz: 0, re: -0.2 }); sfx('whoosh'); await tween(0.2, k => { d.root.position.y = -0.64 * k; desk(p.x, p.z, d.root.rotation.y, 1.38 - 0.64 * k); }, ease.in); sfx('cup'); await tween(0.12, k => { d.root.position.y = -0.64 - 0.98 * k; desk(p.x, p.z, d.root.rotation.y, 0.74); }); d.root.visible = false; steps(5, 0.07, 0.5); sfx('slide'); await tween(0.4, k => desk(p.x + 2.4 * k, p.z - 0.6 * k, d.root.rotation.y, 0.74), ease.in); } },
  /** 連れの人の手が、4本。うしろで二人羽織をしていた */
  二人羽織: { place: 'hall', pose: { lx: -1.3, lz: -0.6 }, async in() {
    const T = [0, 0, -7.5], E = [0.02, 1.44, -4.95], d = full([0, -0.5, T[2]], 1.18, [0, 0, 0], { hide: 1, lx: 0, rx: 0, le: 0, re: 0, lz: -0.2, rz: 0.2 }); clear([0, 0, -7.7], 1.1); d.neck.visible = false; aim(E, [0, 1.25, -6.9], 0.35); await wait(0.42);
    d.snappy = 18; sfx('whoosh'); d.set({ lz: -1.45, rz: 1.45 }); await wait(0.3); for (let i = 0; i < 2; i++) { sfx('slide', { volume: 0.4 }); d.set({ lz: -2.2, rz: 0.95 }); await wait(0.17); d.set({ lz: -0.95, rz: 2.2 }); await wait(0.17); } sfx('gag'); d.set({ lz: -2.5, rz: 2.5, le: -0.5, re: -0.5 }); await wait(0.42);
    d.neck.visible = true; d.mood = 'glare'; sfx('fridge'); glide(E, [0, 1.5, -6.9], 0.4).catch(no); await tween(0.42, k => { d.root.position.y = -0.98 + 1.0 * k; }, ease.out); sfx('boing'); pop(d); d.snappy = 11; await wait(0.1); return d;
  }, async out() { const d = sen(); d.stick.visible = false; sfx('whoosh'); d.set({ lx: 0, rx: 0, lz: -2.4, rz: 2.4, le: 0, re: 0 }); await wait(0.12); await tween(0.26, k => { d.root.position.y = 0.02 - 2.4 * k; }, ease.in); sfx('step'); } },

  // ---------------------------------------------------------------- 入口
  /** 預かったコートを全部着て、玉になってころがってくる */
  コートの玉: { place: 'foyer', async in() {
    const T = [0.85, 0, 1.9], b = M.ball, E = [-0.5, 1.55, 3.9], d = full(T, 1.1, [0, 0, 0], { hide: 1 }), R = 0.66; d.root.visible = false; clear(T); b.scale.setScalar(1.1); b.position.set(2.75, 1.5, 2.2); keep(O('cloak')); aim(E, [2.0, 1.35, 2.2], 0.42); await wait(0.2); sfx('bag'); const cl = O('cloak'), x0 = cl?.position?.x ?? 0; await tween(0.3, k => { if (cl) cl.position.x = x0 + Math.sin(k * 34) * 0.012; }); sfx('bag'); await wait(0.2);
    b.visible = true; sfx('boing'); shake(0.7); glide(E, [0.95, 1.05, 2.0], 0.6).catch(no); await tween(0.36, k => { b.position.set(2.75 - 1.05 * k, 1.5 + Math.sin(k * PI) * 0.6 - (1.5 - R) * k, 2.2); b.rotation.z = k * 3; }, ease.lin); sfx('drum'); sfx('step'); shake(1); await tween(0.42, k => { b.position.set(1.7 - 0.85 * k, R + Math.abs(Math.sin(k * PI * 2)) * 0.12 * (1 - k), 2.2 - 0.3 * k); b.rotation.z = 3 + k * 3.283; }, ease.out); b.rotation.set(0, 0, 0); await tween(0.14, k => { b.rotation.y = face(T) * k; });
    await wait(0.4); b.visible = false; M.suit.visible = true; d.root.visible = true; d.neck.visible = false; d.root.rotation.y = face(T); d.root.position.y = -0.3; d.legs.forEach(q => { q.visible = true; }); d.set({ lz: -1.3, rz: 1.3, lx: 0, rx: 0, le: 0, re: 0 }, true); sfx('gulp'); move(d.root, { p: T }, 0.2, ease.back).catch(no); await wait(0.24); sfx('boing'); sfx('gag'); d.neck.visible = true; d.neck.scale.setScalar(0.3); undo.push(() => d.neck.scale.setScalar(1)); pop(d); glide(E, [0.85, 1.35, 1.95], 0.25).catch(no); await tween(0.24, k => { d.neck.scale.setScalar(0.3 + 0.7 * k); }, ease.back); land(); return d;
  }, async out() { const d = sen(), b = M.ball; d.root.visible = false; M.suit.visible = false; b.visible = true; b.position.set(0.85, 0.66, 1.9); sfx('gulp'); await wait(0.1); await tween(0.3, k => { b.position.set(0.85 + 0.75 * k, 0.66, 1.9 + 0.3 * k); b.rotation.z = -k * 3; }, ease.in); sfx('boing'); await tween(0.32, k => { b.position.set(1.6 + 1.2 * k, 0.66 + 0.8 * k + Math.sin(k * PI) * 0.6, 2.2); b.rotation.z = -3 - k * 3; }, ease.lin); b.visible = false; sfx('bag'); await wait(0.15); } },
  /** 受付のベルは、おだんごの上にのっていた */
  受付のベル: { place: 'foyer', async in() {
    const D = at(O('desk'), [-1.7, 0, 2.0]), top = M.deskTop ?? 1.08, T = [D[0], 0, D[2] - 0.62], E = [D[0] + 0.75, 1.55, D[2] + 1.95], b = M.bell, d = full([T[0], top - 2.32, T[2]], 1.1, [0, face(T, new V3(...E)), 0], { hide: 1, lx: 0, rx: 0 }); clear(T, 0.9); b.visible = true; b.position.set(T[0], top + 0.02, T[2]); d.mood = 'glare'; d.root.visible = false;
    await aim(E, [D[0], top + 0.12, D[2] - 0.2], 0.42); for (let i = 0; i < 3; i++) { sfx('bell'); await tween(0.17, k => { b.position.y = top + 0.02 - Math.sin(k * PI) * 0.03; }); if (i === 1) await wait(0.25); } await wait(0.25);
    d.root.visible = true; const off = ride(b, () => { const h = headAt(d), s = d.root.scale.y; b.position.set(h.x, h.y + 0.57 * s, h.z - 0.02); b.rotation.set(d.head.rotation.x, 0, d.root.rotation.z); }); d.look = view.pos; sfx('fridge'); await move(d.root, { p: [T[0], top - 1.66, T[2]] }, 0.6, ease.lin); await wait(0.42); sfx('boing'); sfx('bell'); pop(d); d.rest(); glide(E, [D[0], 1.42, D[2] - 0.3], 0.25).catch(no); await move(d.root, { p: [T[0], 0.02, T[2]] }, 0.24, ease.back); land(); sfx('bell', { delay: 0.1 }); return d;
  }, async out() { const d = sen(), p = d.root.position; d.stick.visible = false; await move(d.root, { p: [p.x, -1.35, p.z] }, 0.24, ease.in); sfx('bell'); await wait(0.1); } },
  /** 長いすだと思っていたら、講師が持ち上げていた */
  長いす: { place: 'foyer', async in() {
    const o = keep(O('bench')), B = at(o, [-2.4, 0, 4.0]), E = [0.3, 1.55, B[2] - 0.75], d = full([B[0] + 0.08, 0, B[2]], 1.08, [0, H, 0], { lx: -2.7, rx: -2.7, le: -0.3, re: -0.3, hide: 1 }); clear([-1.6, 0, 3.7], 0.9, 1); d.root.visible = false; let q = 0.15; const put = v => { q = v; d.root.scale.y = v; if (o) o.position.y = Math.max(0, 2.13 * v - 0.32); }; await aim(E, [B[0], 0.7, B[2]], 0.42); await wait(0.15);
    for (let i = 0; i < 2; i++) { sfx('step'); shake(0.35); await tween(0.16, k => { if (o) o.position.y = Math.sin(k * PI) * 0.07; }); } await wait(0.25); d.root.visible = true; d.look = view.pos; sfx('fridge'); await tween(0.5, k => put(0.15 + 0.2 * k), ease.out); await wait(0.5); sfx('boing'); shake(0.8); glide(E, [B[0] + 0.35, 1.5, B[2]], 0.3).catch(no);
    await tween(0.3, k => put(0.35 + 0.73 * k), ease.back); d.root.scale.setScalar(1.08); d.root.rotation.y = face(B); pop(d); land(); let t = 0; M.swing = ride(o, dt => { t += dt; d.set({ rx: -2.9, re: -0.1, rz: 0.1 }); if (o) o.rotation.z = Math.sin(t * 6) * 0.03; }); M.put = put; return d;
  }, async out() { M.swing?.(); const o = O('bench'); if (o) o.rotation.z = 0; await tween(0.26, k => M.put(1.08 - 0.93 * k), ease.in); sen().root.visible = false; if (o) o.position.y = 0; sfx('step'); shake(0.6); await wait(0.1); } },

  // ---------------------------------------------------------------- 店の前の道
  /** 赤いじゅうたんに、まかれていた */
  赤いじゅうたん: { place: 'street', async in() {
    const E = [0.35, 1.6, 12.0], z0 = 5.7, z1 = 9.1, r = M.roll, s = M.strip, d = full([-0.95, 0.42, z0], 1.08, [0, 0, -H], { hide: 1, lz: 0.05, rz: -0.05, lx: 0, rx: 0, le: 0, re: 0 }); clear([0, 0, 8], 1.4, 1); d.mood = 'shock'; r.visible = s.visible = true; const strip = s.children[0]; let q = 0;
    const put = k => { const z = z0 + (z1 - z0) * k, R = 1 - 0.4 * k; q = k * 15; r.position.set(0, 0.42 * R, z); r.rotation.x = q; r.scale.set(1, R, R); strip.position.z = z0; strip.scale.z = Math.max(0.01, z - z0); d.root.position.set(-0.95, 0.42 * R, z); d.root.rotation.set(q, 0, -H); }; put(0);
    aim(E, [0, 0.95, 6.2], 0.4); turn(rest, 'door', 1, 0.3).catch(no); sfx('fusumaBang'); await wait(0.42); sfx('slide'); glide(E, [0.05, 0.7, 9.0], 1.0).catch(no); await tween(1.05, k => { put(k); if (k > 0.97) d.mood = 'glare'; }, ease.out); r.visible = false; d.root.rotation.set(-H * 0 + 0, 0, -H); d.root.position.set(-0.95, 0.24, z1 + 0.25); debris([0, 0.3, z1], 6, 2.5, [0xb8283c, GOLD], 0.25); sfx('step'); await wait(0.3);
    sfx('boing'); pop(d); d.rest(); glide(E, [0.05, 1.3, 9.3], 0.3).catch(no); await jump(d.root, [0, 0, z1 + 0.35], 0.3, 0.5, [0, 0, 0]); land(); d.mood = 'sleepy'; let t = 0; await tween(0.45, k => { t = k * 9; d.root.rotation.z = Math.sin(t) * 0.16 * (1 - k); d.root.rotation.x = Math.cos(t) * 0.1 * (1 - k); }, ease.lin); d.root.rotation.set(0, face([0, 0, z1]), 0); return d;
  }, async out() { const d = sen(), s = M.strip.children[0], r = M.roll; sfx('whoosh'); d.stick.visible = false; d.set({ lz: 0.05, rz: -0.05, lx: 0, le: 0, re: 0, rx: 0 }); await jump(d.root, [-0.95, 0.3, 9.1], 0.22, 0.4, [0, 0, -H]); r.visible = true; sfx('slide'); await tween(0.7, k => { const z = 9.1 - 3.6 * k, R = 0.6 + 0.4 * k; r.position.set(0, 0.42 * R, z); r.scale.set(1, R, R); r.rotation.x = -k * 15; d.root.position.set(-0.95, 0.42 * R, z); d.root.rotation.set(-k * 15, 0, -H); s.scale.z = Math.max(0.01, z - 5.7); }, ease.in); d.root.visible = false; r.visible = false; await turn(rest, 'door', 0, 0.16); sfx('fusumaBang'); } },
  /** 長すぎるリムジン。最後のトランクから */
  長すぎるリムジン: { place: 'street', async in() {
    const E = [0.1, 1.6, 12.0], Z = 8.2, l = M.limo, d = full([0, -0.75, Z], 1.08, [0, 0, 0], { hide: 1 }); d.root.visible = false; clear([0, 0, Z], 1.5, 1); l.visible = true; l.position.set(-15, 0, Z); aim(E, [0, 1.05, Z], 0.4); sfx('launch', { volume: 0.3 }); await tween(0.5, k => { l.position.x = -15 + 8 * k; }, ease.lin); await tween(1.4, k => { l.position.x = -7 + 7.1 * k; l.position.y = Math.abs(Math.sin(k * 30)) * 0.01; }, t => 1 - (1 - t) ** 1.6); sfx('slide'); sfx('gag'); await wait(0.42);
    d.root.position.set(0.0, 0.42, Z); d.root.scale.y = 0.14; d.root.visible = true; d.mood = 'glare'; d.set({ bow: 0.5 }, true); sfx('boing'); sfx('cup'); shake(0.8); await move(M.trunk, { r: [0, 0, -1.75] }, 0.16, ease.out); d.set({ bow: 0 }); pop(d); d.rest(); glide(E, [0, 1.35, Z], 0.25).catch(no); await move(d.root, { p: [0, 0.12, Z], s: 1.08 }, 0.24, ease.back); land(); return d;
  }, async out() { const d = sen(), l = M.limo; d.stick.visible = false; await move(d.root, { p: [0, 0.42, 8.2], s: [1.08, 0.14, 1.08] }, 0.18, ease.in); d.root.visible = false; await move(M.trunk, { r: [0, 0, 0] }, 0.14, ease.in); sfx('step'); shake(0.4); sfx('whoosh'); await tween(0.5, k => { l.position.x = 0.1 + 11 * k; }, ease.in); } },
  /** 看板が、歩いてくる */
  歩く看板: { place: 'street', pose: { rx: 0, rz: 1.05, re: -0.3 }, async in() {
    const o = keep(O('signboard')), B = at(o, [-1.75, 0, 7.35]), E = [0.1, 1.6, 12.0], T = [-0.2, 0, 9.6], d = full([B[0], 0, B[2] - 0.3], 1.08, [0, 0, 0], { hide: 1, lx: -0.6, rx: -0.6, le: -0.9, re: -0.9 }); d.root.visible = false; clear(T, 1, 1); clear([-1, 0, 8.4], 0.9, 1); d.neck.visible = false; await aim(E, [B[0], 1.15, B[2]], 0.42); await wait(0.1); for (let i = 0; i < 2; i++) { sfx('step'); await tween(0.15, k => { if (o) o.position.y = Math.sin(k * PI) * 0.09; }); } await wait(0.25); d.root.visible = true; M.signAt = B;
    M.off = [0, 0.32]; M.walk = 1; M.swing = ride(o, () => { if (!o) return; o.position.set(d.root.position.x + M.off[0], 0.1 + Math.abs(Math.sin(d.t * 13)) * 0.06 * M.walk, d.root.position.z + M.off[1]); o.rotation.y = 0; }); sfx('gag'); glide(E, [T[0], 1.2, T[2]], 0.9).catch(no); await trot(d, T, 1.0, 0, 26); M.walk = 0; sfx('slide'); await wait(0.4); d.neck.visible = true; d.mood = 'glare'; sfx('whoosh'); sfx('boing'); pop(d); d.rest(); glide(E, [T[0] + 0.12, 1.38, T[2]], 0.25).catch(no); tween(0.22, k => { M.off = [0.74 * k, 0.32 - 0.27 * k]; }, ease.out).catch(no); d.set({ rx: 0, rz: 1.05, re: -0.3 }); await wait(0.24); land(); return d;
  }, async out() { const d = sen(), B = M.signAt; d.stick.visible = false; sfx('whoosh'); await tween(0.16, k => { M.off = [0.74 * (1 - k), 0.05 + 0.27 * k]; }); d.neck.visible = false; M.walk = 1; await trot(d, [B[0], 0, B[2] - 0.3], 0.55, undefined, 30); M.swing?.(); M.walk = 0; d.root.visible = false; sfx('step'); } },

  // ---------------------------------------------------------------- 家
  /** 服といっしょに、ハンガーにかかっていた */
  クローゼット: { place: 'home', async in() {
    const X = 2.24, Z = -1.78, E = [-0.12, 1.5, -1.62], d = full([X, 0.02, Z], 0.9, [0, -H, 0], { hide: 1, lz: -1.42, rz: 1.42, lx: 0, rx: 0, le: 0, re: 0 }), h = M.hanger; d.root.visible = false; d.mood = 'calm'; d.squint = true; undo.push(() => { d.squint = false; }); for (const [n, dz] of [['tee', 0.12], ['jeans', 0.2], ['jacket', -0.2], ['shorts', -0.12]]) { const o = keep(Q(n)); if (o) o.position.z += dz; }
    await aim(E, [1.95, 1.25, Z], 0.42); for (let i = 0; i < 2; i++) { sfx('step'); shake(0.3); await wait(0.2); } d.root.visible = h.visible = true; ride(h, () => { const p = headAt(d); h.position.set(p.x + 0.14, p.y - 0.3, p.z); h.scale.set(1, 1.9, 1); h.rotation.set(0, d.root.rotation.y, d.root.rotation.z); }); sfx('fusumaBang'); await turn(home, 'closet', 1, 0.24); let t = 0; const sw = onFrame(dt => { t += dt; d.root.rotation.x = Math.sin(t * 4) * 0.07; }); undo.push(sw); await wait(0.7); d.squint = false; d.mood = 'glare'; d.look = view.pos; sfx('awkward'); await wait(0.45); sw(); sfx('boing'); pop(d); d.rest(); h.visible = false; const T = [1.45, 0, -1.7]; glide(E, [1.45, 1.35, -1.7], 0.3).catch(no); d.root.rotation.x = 0; await jump(d.root, T, 0.28, 0.25, [0, face(T), 0]); land(); return d;
  }, async out() { const d = sen(); d.stick.visible = false; sfx('whoosh'); await jump(d.root, [2.24, 0.02, -1.78], 0.26, 0.25, [0, -H, 0]); await turn(home, 'closet', 0, 0.16, ease.in); d.root.visible = false; sfx('step'); shake(0.4); } },
  /** ベッドの下の引き出しに、ねていた */
  ベッドの引き出し: { place: 'home', async in() {
    const X0 = -2.0, X1 = -0.98, Z = -1.72, E = [0.1, 1.75, 0.35], q = M.drawer, d = full([X0, 0.2, Z], 0.88, [0, 0, 0], { hide: 1, lx: -0.5, rx: -0.5, le: -1.7, re: -1.7, lz: 0.35, rz: -0.35 }); d.mood = 'sleepy'; d.look = null; d.root.visible = false;
    const put = x => { q.position.set(x, 0.02, Z); q.scale.set(0.94, 0.94, 0.84); d.root.position.set(x, 0.2, Z + 0.8); d.root.rotation.set(-H, 0, 0); }; put(X0); aim(E, [-1.05, 0.4, -1.6], 0.42); await wait(0.35); sfx('step'); shake(0.3); await wait(0.3); q.visible = d.root.visible = true; sfx('slide'); await tween(0.5, k => put(X0 + (X1 - X0) * k), ease.out); sfx('step'); await wait(0.6); d.mood = 'glare'; sfx('awkward'); await wait(0.35); sfx('boing'); pop(d); d.look = view.pos;
    glide(E, [X1, 1.2, Z + 0.55], 0.3).catch(no); await tween(0.34, k => { d.root.rotation.x = -H * (1 - k); d.root.position.y = 0.2 - 0.08 * k; }, ease.back); d.rest(); await move(d.root, { p: [X1, 0.1, Z + 0.52], r: [0, face([X1, 0, Z + 0.52]), 0] }, 0.14); land(); return d;
  }, async out() { const d = sen(), q = M.drawer; d.stick.visible = false; d.look = null; d.root.rotation.set(0, 0, 0); await tween(0.2, k => { d.root.rotation.x = -H * k; d.root.position.z = -1.2 + 0.28 * k; d.root.position.y = 0.12 + 0.08 * k; }, ease.in); sfx('slide'); await tween(0.24, k => { q.position.x = d.root.position.x = -0.98 - 1.02 * k; }, ease.in); sfx('step'); shake(0.4); } },
  /** 窓ふきのゴンドラで、上からおりてくる */
  窓ふき: { place: 'home', async in() {
    const Z = -3.42, X = 0.7, E = [0.55, 1.55, -0.1], q = M.gondola, d = full([X, 1.9, Z], 0.85, [0, 0, 0], { hide: 1, lx: -1.6, le: -0.5 }); q.visible = true; const put = y => { d.root.position.set(X - 0.38, y, Z + 0.02); q.position.set(X, y - 0.08, Z - 0.02); }; put(2.2); aim(E, [0.6, 1.5, -3], 0.4); sfx('fridge'); await tween(0.95, k => { put(2.2 - 1.95 * k); d.set({ lx: -1.7, lz: Math.sin(k * 26) * 0.35, le: -0.3 }); }, ease.out); sfx('step'); for (let i = 0; i < 4; i++) { sfx('slide', { volume: 0.35 }); d.set({ lz: i % 2 ? 0.45 : -0.35, lx: -1.7, le: -0.3 }); await wait(0.15); } d.mood = 'glare'; d.look = view.pos; sfx('awkward'); await wait(0.5);
    sfx('glass'); sfx('boing'); pop(d); d.set({ lx: -2.5, rx: -2.5, lk: -1.2, rk: -1.2, bow: 0.5 }); const T = [0.75, 0, -1.72]; glide(E, [0.75, 1.3, -1.8], 0.45).catch(no); shake(0.6); await jump(d.root, [0.45, 0.72, -2.6], 0.22, 0.12); d.root.scale.setScalar(0.92); d.set(STAND); d.rest(); sfx('step'); await jump(d.root, T, 0.26, 0.3, [0, face(T), 0]); land(); return d;
  }, async out() { const d = sen(), q = M.gondola; d.stick.visible = false; sfx('whoosh'); await jump(d.root, [0.45, 0.72, -2.6], 0.2, 0.3, [0, PI, 0]); d.set({ bow: 0.5, lk: -1.2, rk: -1.2 }); d.root.scale.setScalar(0.85); await jump(d.root, [0.32, 0.25, -3.4], 0.2, 0.12, [0, PI, 0]); d.set(STAND); d.root.rotation.y = 0; sfx('fridge'); await tween(0.45, k => { d.root.position.y = 0.25 + 2.1 * k; q.position.y = 0.17 + 2.1 * k; }, ease.in); } },
};
let used = [];
function pick(place, want) { if (SPOTS[want]) return want; const all = Object.keys(SPOTS).filter(k => SPOTS[k].place === place); let l = all.filter(k => !used.includes(k)); if (!l.length) { const last = used.filter(k => all.includes(k)).pop(); used = used.filter(k => !all.includes(k)); l = all.filter(k => k !== last); } const k = l[Math.random() * l.length | 0]; used.push(k); return k; }
const here = () => { if (home?.g?.visible && !rest?.g?.visible) return 'home'; const z = view.pos.z; return z > 5 ? 'street' : z > 0 ? 'foyer' : 'hall'; };

// ================================================================ 短い版：同じミスをくり返した時。視点はそのまま、2秒以内
/** 今の視点の前の場所（右 x、上 y、前 z）と、こちらを向く向き */
function front(x, y, z) { const f = v1.copy(view.look).sub(view.pos).normalize().clone(), r = new V3().crossVectors(f, new V3(0, 1, 0)).normalize(), u = new V3().crossVectors(r, f); return view.pos.clone().addScaledVector(r, x).addScaledVector(u, y).addScaledVector(f, z); }
const facing = o => { const m = new THREE.Matrix4().lookAt(view.pos, view.look, new V3(0, 1, 0)); o.quaternion.setFromRotationMatrix(m); return o; };
export const QUICK = {
  /** 遠くから紙飛行機。開くと手紙 */
  async 紙飛行機(say) {
    const p = M.plane, l = M.letter; p.visible = true; sfx('whoosh'); let q = null; await tween(0.46, k => { const a = front(1.15 - 1.12 * k + Math.sin(k * 6) * 0.12, 0.85 - 0.8 * k + Math.sin(k * 9) * 0.07, 3.0 - 2.3 * k); p.position.copy(a); p.scale.setScalar(0.62); if (q) p.lookAt(a.clone().multiplyScalar(2).sub(q)); q = a; }, ease.lin);
    p.visible = false; M.letters.forEach((m, i) => { m.visible = i === M.nth % 3; }); l.visible = true; facing(l); l.position.copy(front(0, -0.03, 0.78)); l.scale.set(1, 0.05, 1); sfx('envelope'); sfx('gag'); say(0.2); await tween(0.14, k => { l.scale.y = 0.05 + 0.95 * k; }, ease.back); await wait(0.85); sfx('whoosh', { volume: 0.5 }); const a = l.position.clone(), b = front(0.5, -0.9, 0.7); await tween(0.2, k => { l.position.lerpVectors(a, b, k); l.rotation.z += 0.08; }, ease.in);
  },
  /** 画面のはしから、ぬっと横向きの顔 */
  async 横から(say) {
    const d = full([0, 0, 0], 0.44, [0, 0, 0], { hide: 1, lx: 0, rx: 0 }), s = M.nth % 2 ? 1 : -1, up = new V3(); facing(d.root); d.root.rotateZ(s * 1.15); const q = d.root.quaternion.clone(); const put = k => { const h = front(s * (0.62 - 0.5 * k), 0.02, 0.86); up.set(0, 1.5 * 0.44, 0).applyQuaternion(q); d.root.position.copy(h).sub(up); }; put(0); sfx('slide'); await tween(0.2, put, ease.back); await wait(0.24); d.mood = 'angry'; say(0.3); await wait(0.82); d.mood = 'glare'; sfx('whoosh', { volume: 0.5 }); await tween(0.18, k => put(1 - k), ease.in);
  },
  /** 天から、特大のハリセン（目の前の空気をたたく。風だけくる） */
  async ハリセン(say) {
    const f = M.fan; f.visible = true; facing(f); f.rotateZ(PI); const q = f.quaternion.clone(), X = new V3(1, 0, 0), t = new THREE.Quaternion(); const put = (a, y) => { f.position.copy(front(0.02, y, 0.86)); f.quaternion.copy(q).multiply(t.setFromAxisAngle(X, a)); }; f.scale.setScalar(0.72); put(0.3, 1.5); sfx('whoosh'); const l0 = view.look.clone(); await tween(0.24, k => put(0.3 + 0.35 * k, 1.5 - 0.7 * k), ease.out); await tween(0.08, k => put(0.65 - 0.7 * k, 0.8 - 0.3 * k), ease.in);
    sfx('hit'); sfx('clap'); shake(1.1); puff(front(0, -0.2, 0.95), 8, 0.35); say(0.5); await tween(0.2, k => { view.look.y = l0.y - Math.sin(k * PI) * 0.12; }); view.look.copy(l0); for (let i = 0; i < 2; i++) { sfx('clap', { volume: 0.5 }); await tween(0.17, k => put(-0.05 + Math.sin(k * PI) * 0.7, 0.5 + Math.sin(k * PI) * 0.05), ease.lin); } await wait(0.36); await tween(0.18, k => put(-0.05 + 0.4 * k, 0.5 + 1.2 * k), ease.in);
  },
};
let lastQuick = ''; const met = new Set();
async function quick(o, place) {
  const p0 = arr(view.pos), l0 = arr(view.look), r0 = view.roll, z0 = view.zoom, lv = L.level, lw = L.where; busy++; setLurk(0); L.k = 0; hide(); M.nth = (M.nth ?? 0) + 1;
  try { hush(); C.self.root.visible = false; gawk(view.pos, place); const l = Object.keys(QUICK), f = l.filter(k => k !== lastQuick), k = QUICK[o.spot] ? o.spot : f[Math.random() * f.length | 0]; lastQuick = k; await QUICK[k](v => { sfx('shout', { volume: 0.6 }); shake(v); flash('#ff2a3a', 0.3); shout(o.word ?? '無礼者!!', front(0, -0.42, 1)); if (o.teach) caption(o.teach); }); }
  finally { show('#shout', false); caption(null); restore(); busy--; if (!busy) setLurk(lv, lw); }
  if (typeof o.back === 'function') { cut(p0, l0, { roll: r0, zoom: z0 }); await o.back(); } else cut(o.back?.[0] ? arr(o.back[0]) : p0, o.back?.[1] ? arr(o.back[1]) : l0, { roll: r0, zoom: z0 });
}

/** 大きなミス：講師が出てきて怒鳴る。終わると視点も物も元のまま。o: {teach, note, place, back:[目の位置, 見る所], spot, word, hold, last, id, quick}
 *  quick：短い版（2秒以内、視点はそのまま）。書かなければ、同じ id の2回目からひとりでに短い版になる */
export async function scold(o = {}) {
  common.visible = true; const place = o.place ?? here(), again = o.quick ?? met.has(o.id); if (o.id) met.add(o.id); if (again && !o.last) return quick(o, place);
  const p0 = arr(view.pos), l0 = arr(view.look), r0 = view.roll, z0 = view.zoom, lv = L.level, lw = L.where; busy++; setLurk(0); L.k = 0; hide();
  try {
    hush(); sfx('awkward'); gawk(view.pos, place); await wait(0.55); const s = SPOTS[pick(place, o.spot)]; sfx('fate', { delay: 0.05 }); C.self.root.visible = false; const d = await s.in(); await wait(0.08);
    d.look = view.pos; d.mood = 'angry'; d.point(true); d.set({ lx: -1.5 - (d.pose.bow ?? 0) }); if (s.pose) d.set(s.pose); sfx('shout', { volume: 0.75 }); shake(1.1); flash('#ff2a3a', 0.55);
    const h = headAt(d); h.y -= 0.62 * d.root.scale.y; shout(o.word ?? '無礼者!!', h); await wait(0.5); caption(o.teach ?? '', o.note || '画面をタップで次へ'); await tapOr(o.hold ?? 3.2);
    if (o.last) { await boil(d); M.swing?.(); return; }
    show('#shout', false); caption(null); d.point(false); d.mood = 'glare'; await s.out(); d.root.visible = false;
    const b = typeof o.back === 'function' ? null : o.back, P1 = b?.[0] ? arr(b[0]) : p0, L1 = b?.[1] ? arr(b[1]) : l0; if (view.pos.distanceTo(new V3(...P1)) > 1.3) { flash('#1a1410', 1); cut(P1, L1); await wait(0.15); } else await glide(P1, L1, 0.32); cut(P1, L1, { roll: r0, zoom: z0 });
  } finally { show('#shout', false); caption(null); restore(); busy--; if (!busy && !o.last) setLurk(lv, lw); }
  if (typeof o.back === 'function') await o.back();
}

// ================================================================ ぶっ飛ぶ
/** 怒りが満タン：ぐっと寄る。おだんごが、ゆげをふいて飛ぶ */
async function boil(d) {
  show('#shout', false); caption(null); const h = headAt(d), f = view.pos.clone().sub(h).normalize(), b = d.bun, p = b.position.clone(), s = d.root.scale.x; undo.push(() => { b.position.copy(p); b.rotation.set(0, 0, 0); });
  sfx('launch'); glide(h.clone().addScaledVector(f, 1.1 * s), h, 0.35, { ease: ease.out }).catch(no); await tween(0.6, k => shake(0.35 + k * 0.4)); flash('#ff2a3a', 0.6); sfx('boing'); sfx('twinkle', { delay: 0.3 }); shake(1); puff(b.getWorldPosition(new V3()), 8, 0.6); await tween(0.7, k => { b.position.y = p.y + k * 2.4; b.rotation.set(k * 14, 0, k * 9); }, ease.out); await wait(0.15);
}
const me = (p, r = [0, 0, 0], pose = {}) => { const d = C.self; d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(...r); d.root.scale.setScalar(1); d.rest(); d.set({ ...STAND, ...pose }, true); d.mood = 'shock'; d.look = null; return d; };
function rope(i, a, b) { const m = M.rope[i], A = new V3(...a), B = new V3(...b), v = B.clone().sub(A); m.position.copy(A).addScaledVector(v, 0.5); m.scale.set(1, v.length(), 1); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), v.normalize()); }
export const BLASTS = {
  hall: {
    /** 店の人みんなで、テーブルクロスの胴上げ。3回目で天じょうをぬける */
    async クロスの胴上げ() {
      flash('#fff', 1); const X = 0, Z = -3.2, Y = 1.05, w = crew(), s = full([-1.2, 0, Z + 0.62], 1.1, [0, 0, 0], { hide: 1, lx: -1.3, rx: -1.3, le: -0.1, re: -0.1 }), four = [s, ...w], pos = [[-0.9, -0.85], [0.9, -0.85], [-1.02, 0.4], [1.02, 0.4]]; clear([X, 0, Z], 2.2, 1);
      four.forEach((d, i) => { d.root.visible = true; d.root.position.set(X + pos[i][0], 0, Z + pos[i][1]); d.root.rotation.set(0, Math.atan2(-pos[i][0], -pos[i][1] - 0.1), 0); d.rest(); d.mood = i ? 'happy' : 'glare'; d.look = C.self.head; d.set({ lx: -1.3, rx: -1.3, le: -0.1, re: -0.1, lz: 0.05, rz: -0.05 }); }); const c = M.cloth, G0 = c.geometry.attributes.position; M.sheet.visible = true; M.sheet.position.set(X, Y, Z - 0.1); c.rotation.x = -H;
      const sag = v => { for (let i = 0; i < G0.count; i++) { const x = G0.getX(i) / 0.95, y = G0.getY(i) / 0.85; G0.setZ(i, v * (1 - x * x) * (1 - y * y)); } G0.needsUpdate = true; c.geometry.computeVertexNormals(); }; sag(-0.4); const d = me([X, Y - 0.35, Z - 0.1], [-H * 0.85, 0, 0], { lz: -1.3, rz: 1.3, lk: -0.4, rk: 0.4 });
      cut([0.1, 2.05, -0.2], [0, 1.3, Z]); audio.bgm('doom'); await wait(0.5); const arms = u => four.forEach(q => q.set({ lx: u ? -2.3 : -0.95, rx: u ? -2.3 : -0.95, bow: u ? -0.1 : 0.25 }));
      for (let i = 0; i < 3; i++) { const top = [0.9, 1.9, 0][i]; arms(0); await tween(0.26, k => { sag(-0.4 - 0.15 * Math.sin(k * PI)); d.root.position.y = Y - 0.35 - 0.15 * Math.sin(k * PI); }); sfx('drum'); sfx('whoosh'); arms(1); shake(0.4 + i * 0.3); if (i === 2) break; sfx('clap'); const y0 = Y - 0.3; await tween(0.62 + i * 0.12, k => { sag(0.12 - 0.5 * k); d.root.position.y = y0 + 4 * top * k * (1 - k); d.root.rotation.set(-H * 0.85 - k * 6.283, 0, 0); view.look.y = 1.35 + 4 * top * k * (1 - k) * 0.4; }, ease.lin); d.root.rotation.set(-H * 0.85, 0, 0); sfx('step'); }
      sfx('launch'); four.forEach(q => { q.mood = 'happy'; }); await tween(0.34, k => { sag(0.12); d.root.position.y = Y - 0.3 + 3.6 * k; d.root.rotation.x = -H * 0.85 - k * 9; view.look.y = 1.35 + 1.9 * k; }, ease.in); sfx('crash'); sfx('glass'); shake(1.7); flash('#fff', 0.9); debris([X, 3.9, Z], 12, 1, [0xcfeaf5, 0xffffff, GOLD], 0.5); d.root.visible = false; await wait(0.55);
      flash('#1a1410', 1); M.sheet.visible = false; four.forEach(q => { q.root.visible = false; }); cut([0.4, 1.7, 12.9], [0.2, 8.4, 4.6]); await wait(0.25); sfx('crash'); sfx('launch'); puff([0, 9.2, 3.6], 10, 2.2); debris([0, 9.0, 4], 12, 7, [0xcfeaf5, 0xffffff, 0x39406f], 0.6); shake(1.2); await flyStar([0, 8.8, 3.4], [-2.2, 27, -5], { arc: 2 });
    },
    /** 配膳ワゴンにのせられて、食堂から入口、ドアの外まで止まらない */
    async ワゴン特急() {
      flash('#fff', 1); const c = M.cart, d = me([0, 0.85, -4.0], [0, 0, 0], { lk: -1.5, rk: -1.5, lx: -1.2, rx: -1.2, le: -0.3, re: -0.3 }), s = full([0, 0, -4.75], 1.1, [0, 0, 0], { hide: 1, lx: -1.25, rx: -1.25, le: -0.1, re: -0.1, bow: 0.3, lean: 0.22 }); c.visible = true; c.rotation.y = -H; clear([0, 0, -2], 1.3); clear([0, 0, 2], 1.3, 1); clear([0, 0, 6], 1.5, 1); s.mood = 'happy'; s.look = null; d.look = view.pos; let t = 0;
      const put = z => { c.position.set(0, 0, z); d.root.position.set(Math.sin(t * 17) * 0.02, 0.27 + Math.abs(Math.sin(t * 19)) * 0.05, z + 0.02); s.root.position.set(-0.3, 0, z - 0.98); view.pos.set(0.42, 1.95, z + 2.5); view.look.set(0, 1.1, z); }; put(-4.0);  await wait(0.55); sfx('gag'); s.mood = 'angry'; await wait(0.25); sfx('slide'); audio.bgm('doom'); steps(16, 0.11, 0.6);
      const off = onFrame(dt => { t += dt; s.set({ lk: Math.sin(t * 26) * 1.1, rk: -Math.sin(t * 26) * 1.1 }); c.rotation.z = Math.sin(t * 21) * 0.02; }); undo.push(off); let a = 0, b = 0, w = 0;
      await tween(2.1, k => { const z = -4.0 + 12.4 * k; put(z); if (z > -2.2 && !a) { a = 1; sfx('whoosh'); turn(rest, 'curtain', 1, 0.2).catch(no); } if (z > 2.4 && !b) { b = 1; M.people?.forEach(q => { q.root.visible = false; }); sfx('fusumaBang'); shake(1); turn(rest, 'door', 1, 0.16).catch(no); } if ((k * 9 | 0) > w) { w = k * 9 | 0; shake(0.35); } }, ease.in);
      off(); c.rotation.z = 0; s.set({ ...STAND, bow: -0.2, lean: 0 }); s.mood = 'happy'; sfx('slide'); sfx('step'); shake(1.3); puff([0, 0.2, 9.0], 8, 1.2); tween(0.2, k => { c.rotation.x = Math.sin(k * PI) * 0.12; }).catch(no); sfx('launch'); await splat([0, 0.9, 8.6]);
    },
  },
  foyer: {
    /** 入口のベルベットのロープで、パチンコ */
    async ロープのパチンコ() {
      flash('#fff', 1); const Z = 2.6, p = M.poles, H1 = 1.0; p.visible = M.ropes.visible = true; p.position.set(0, 0, Z); clear([0, 0, 1.5], 1.7, 1); const d = me([0, 0, Z - 0.35], [0, 0, 0], { lx: -0.6, rx: -0.6 }), s = full([0, 0, Z - 1.25], 1.1, [0, 0, 0], { hide: 1, lx: -1.35, rx: -1.35, le: -0.1, re: -0.1 }); d.look = view.pos; s.look = d.head; const put = z => { d.root.position.z = z; for (const i of [0, 1]) rope(i, [(i ? 1 : -1) * 0.95, H1, Z], [(i ? 1 : -1) * 0.2, 0.95, z - 0.2]); }; put(Z - 0.25); s.root.position.z = Z - 1.1;
      cut([0.55, 1.65, 4.75], [0, 1.15, 1.6]); turn(rest, 'door', 1, 0.2).catch(no); await wait(0.55); let z = Z - 0.25; for (let i = 0; i < 3; i++) { sfx('fridge'); sfx(i === 2 ? 'tickFast' : 'tick'); const a = z; steps(2, 0.12, 0.5); await tween(0.34, k => { z = a - 0.42 * k; put(z); s.root.position.z = z - 0.86; d.root.rotation.x = -0.09 * (i + k); s.set({ bow: -0.12 * (i + k), lk: Math.sin(k * 9) * 0.4, rk: -Math.sin(k * 9) * 0.4 }); shake(0.12 * (i + 1)); }, ease.out); await wait(0.1); }
      s.mood = 'happy'; s.look = view.pos; await wait(0.5); audio.bgm('doom'); s.set({ ...STAND, lx: -2.6, rx: -2.6 }); sfx('boing'); sfx('launch'); shake(1.4); const a = z; d.set({ lx: -2.8, rx: -2.8, lk: 0.2, rk: 0.4 }); await tween(0.2, k => { const q = a + (Z + 0.3 - a) * k; put(q); d.root.position.y = 0.5 * k; d.root.rotation.x = 1.1 * k; }, ease.in); tween(0.4, k => { for (const i of [0, 1]) rope(i, [(i ? 1 : -1) * 0.95, H1, Z], [0, 0.95, Z + 0.35 * Math.cos(k * 20) * (1 - k)]); }, ease.lin).catch(no); await move(d.root, { p: [0.1, 1.1, 4.6] }, 0.13, ease.lin); d.root.visible = false;
      flash('#fff', 0.8); cut([0.55, 1.6, 6.0], [0.1, 2.0, 14]); shake(1); puff([0.1, 1.6, 7.6], 6, 0.8); await flyStar([0.1, 0.9, 7.4], [-2.2, 37, 33], { arc: 3 });
    },
  },
  home: {
    /** ベッドのばねで、窓の外の星になる */
    async ベッドのばね() {
      flash('#fff', 1); const Y = 0.62, d = me([-1.95, Y - 0.45, -1.3], [0, 0.5, 0], { lk: -1.5, rk: -1.5, lx: -0.5, rx: -0.5 }), s = full([-2.0, 3.2, -2.2], 1.0, [0, 0.6, 0], { hide: 1, lx: -2.7, rx: -2.7, lk: -1.3, rk: -1.3 }); d.look = view.pos; s.look = d.head; s.root.visible = false; cut([0.45, 1.65, 0.75], [-1.75, 1.0, -1.7]); await wait(0.6); d.look = s.head; s.root.visible = true; sfx('whoosh');
      await tween(0.3, k => { s.root.position.y = 3.2 + (Y - 0.3 - 3.2) * k; }, ease.in); sfx('boing'); sfx('launch'); audio.bgm('doom'); shake(1.5); s.mood = 'happy'; puff([-1.95, Y + 0.1, -1.5], 9, 1.2); debris([-1.95, Y, -1.5], 10, 4, [0xffffff, 0xfff0d8], 0.25); tween(0.5, k => { s.root.position.y = Y - 0.3 + Math.sin(k * PI * 2) * 0.12 * (1 - k); }).catch(no); d.set({ lx: -2.8, rx: -2.8, lk: 0.4, rk: -0.4 });
      await tween(0.42, k => { d.root.position.y = Y - 0.45 + 0.85 * k; d.root.rotation.x = -k * 5; }, ease.out); glide([0.6, 1.6, -0.2], [0.7, 1.5, -3], 0.4).catch(no); s.look = d.head; const a = d.root.position.clone(), b = new V3(0.3, 1.15, -2.95); d.root.scale.setScalar(1); await tween(0.42, k => { d.root.position.lerpVectors(a, b, k); d.root.scale.setScalar(1 - 0.55 * k); d.root.rotation.set(-5 - k * 8, k * 3, k * 5); }, ease.lin);
      sfx('crash'); sfx('glass'); flash('#fff', 0.9); shake(1.6); debris([0.35, 1.5, -2.8], 12, 2, [0xcfeaf5, 0xffffff], 0.3); const f = [0.35, 1.4, -3.3], t = [1.02, 1.83, -3.68]; let n = 0; glide([0.68, 1.6, -1.35], [0.7, 1.55, -3.4], 1.2).catch(no);
      await tween(1.6, k => { d.root.position.set(f[0] + (t[0] - f[0]) * k, f[1] - 0.1 + (t[1] - f[1]) * k + Math.sin(k * PI) * 0.16, f[2] + (t[2] - f[2]) * k); d.root.scale.setScalar(0.3 * (1 - k) + 0.02); d.root.rotation.set(k * 19, k * 5, k * 11); if (k > n * 0.2) { n++; puff(d.root.position.clone(), 3, 0.18 * (1.2 - k)); } }, x => 1 - (1 - x) ** 1.7);
      d.root.visible = false; C.star.position.set(...t); C.star.visible = true; sfx('twinkle'); await tween(0.8, k => { C.star.scale.setScalar(Math.sin(k * PI) * 0.17 + 0.001); C.star.rotation.z = k * 2.5; }, ease.lin); C.star.visible = false; await wait(0.3);
    },
  },
};
let lastBlast = '';
/** 怒りが満タン。終わったら物は元にもどる（視点はそのまま） */
export async function blast(place = here(), name) {
  const B = BLASTS[place === 'street' ? 'foyer' : place] ?? BLASTS.hall, l = Object.keys(B), f = l.filter(k => k !== lastBlast), k = B[name] ? name : (f.length ? f : l)[Math.random() * (f.length || l.length) | 0]; lastBlast = k; busy++; common.visible = true; setLurk(0); L.k = 0; hide();
  try { hush(); gawk(C.self.head, place === 'street' ? 'foyer' : place); crowd(); await B[k](); } finally { restore(); busy--; }
}

// ================================================================ かくれて見ている（怒りの大きさ 0〜4）
const MIRROR = 2.65; // 鏡の面（set-home.js の MX）。鏡の中だけに立つ
const L = { level: 0, where: 'hall', k: 0, goal: 0, gaze: 0, rest: 0, linger: 0, step: 0, s: null };
/** 「予約席」の机を置く。花びんは、机の上か、中の人の頭の上 */
function desk(x, z, ry, y = 0.74) { const t = M.yoyaku, v = M.vase, d = sen(); t.visible = v.visible = true; t.position.set(x, y, z); t.rotation.y = ry; let h = y + 0.005; if (d.root.visible) h = Math.max(h, headAt(d).y + 0.5 * d.root.scale.y); v.position.set(x, h, z); }
/** 近くを人が通ると、机のほうがよける */
function dodge(x, z) { const p = L.off ??= new V3(), v = new V3(); let ax = 0, az = 0; dolls.forEach(d => { if (d === C.sen || d === C.self || d.o.sit || !seen(d.root)) return; d.root.getWorldPosition(v); const dx = x - v.x, dz = z - v.z, l = Math.hypot(dx, dz); if (l < 1.05) { const k = (1.05 - l) / (l || 1); ax += (l ? dx : 1) * k; az += dz * k; } }); p.x += (ax - p.x) * 0.12; p.z += (az - p.z) * 0.12; return [x + p.x, z + p.z]; }
/** a：かくれた所、b：のぞく所（足もとの位置と向き）。floor より下は見えない。
 *  half・linger：見つめられた時、中とはんぱな所で止まって、ごまかす（秒） ／ sham：その間の顔 ／ path：とちゅうの通り道 */
export const LURK = {
  hall: [null,
    { eyes: 1, linger: 1.6, head: () => at(O('portrait'), [-4, 2.08, -11.9]) }, // 目が合うと、そっぽを向く
    { a: () => [2.95, 0, -8.15, -0.75], d: [-0.62, 0, -0.32], pose: { lx: -2.5, rx: -2.5, lz: -0.55, rz: 0.55, le: -0.2, re: -0.2 }, leaf: 1, half: 1, linger: 1.5, sham: 1 }, // 見つかると、目をとじて植物のふり
    { desk: [[2.05, -9.0], [1.72, -8.35], [1.36, -7.8], [1.14, -7.35]], linger: 0 }, // 見るたびに、近い
    { a: () => [0.46, -1.7, -7.7, -0.1], d: [0, 1.7, 0], half: 0.52, linger: 1.3, path: k => { const u = Math.min(1, k / 0.6), w = Math.max(0, (k - 0.6) / 0.4); return [-0.46 * (1 - w), 1.7 * u, 0]; } }], // 頭かくして、おだんごかくさず
  foyer: [null,
    { a: () => [0.02, 0, -0.75, 0], d: [0, 0, 0.4], pose: { bow: 0.3 }, if: () => val(rest, 'curtain') < 0.05 },
    { a: () => [4.05, -1.7, 2.26, -H], d: [0, 1.52, 0], half: 0.62, linger: 1.1, sham: 1 },
    { a: () => [-1.92, -1.95, 4.0, H], d: [0, 0.42, 0] },
    { a: () => [-2.24, -1.8, 0.98, 0.4], d: [0, 1.8, 0], half: 0.62, linger: 1.1 }],
  street: [null,
    { a: () => [3.72, 0, 8.05, -0.3], d: [-0.42, 0, 0], pose: { lean: 0.15 }, half: 0.55, linger: 0.9 },
    { a: () => [1.62, 0, 5.95, 0], d: [-0.5, 0, 0], pose: { lean: 0.2 }, half: 0.55, linger: 0.9 },
    { a: () => [-2.0, 0, 6.95, 0.3], d: [-0.42, 0, 0], pose: { lean: 0.2 }, half: 0.6, linger: 0.9, sham: 1 },
    { a: () => [0.98, -1.7, 6.0, -0.1], d: [0, 1.7, 0] }],
  home: [null,
    { a: () => [0.3, -1.4, -3.36, 0], d: [0, 0.98], half: 0.45, linger: 1.2 },
    { a: () => [2.3, -1.7, -1.78, -H], d: [0, 1.65], closet: 0.3, half: 1, linger: 0.8, sham: 1, path: k => [(1 - k) * 0.22, 1.65, 0] },
    { a: () => [-1.28, -1.95, -1.35, H * 0.8], d: [0, 0.42] },
    { a: () => { const p = view.pos, x = MIRROR - p.x, z = -0.5 - p.z, l = Math.hypot(x, z) || 1, D = Math.min(2.6, x + 0.45), X = MIRROR + x / l * D, Z = Math.max(-2.7, Math.min(2.7, -0.5 + z / l * D)); return [X, -1.9, Z, Math.atan2(p.x - X, p.z - Z)]; }, d: [0, 1.9], half: 0.6, linger: 1.1, path: k => [0, 1.9, (1 - k) * 1.5] }],
};
/** 怒りの大きさを変える。見ていない間に場所をうつり、見つめられると、ごまかしてから、かくれる */
export function lurk(level = 0, where) { if (!level) met.clear(); setLurk(level, where); }
function setLurk(level = 0, where) { level = Math.max(0, Math.min(4, Math.round(level))); where = LURK[where] ? where : where ? 'hall' : L.where; if (level === L.level && where === L.where && (L.s || !level)) return; L.level = level; L.where = where; L.goal = 0; L.next = level ? LURK[where][level] : null; L.rest = 0.6; if (level) common.visible = true; if (!L.on && M) L.on = onFrame(watch); }
export const lurking = () => ({ level: L.level, where: L.where, out: L.k > 0.5 });
const v1 = new V3(), v2 = new V3();
/** 見ている向きとの角度（0 = まん中） */
const angle = p => { v1.copy(view.look).sub(view.pos).normalize(); v2.copy(p).sub(view.pos).normalize(); return v1.angleTo(v2); };
function hide() { if (L.s?.eyes) rest?.set?.('eyes', [0, 0]); if (L.ajar) { if (val(home, 'closet') <= 0.33) home.set('closet', 0); L.ajar = 0; } if (L.table) { M.yoyaku.visible = M.vase.visible = false; L.table = 0; } if (L.shown) { sen().root.visible = M.leaves.visible = false; sen().squint = false; L.shown = 0; } }
const target = s => { if (s.eyes) return v2.set(...arr(s.head())).clone(); if (s.desk) { const [x, z] = s.desk[Math.min(L.step, s.desk.length - 1)]; return new V3(x, 0.9, z); } const [x, y, z] = s.a(); return new V3(x + s.d[0], y + s.d[1] + 1.68, z + (s.d[2] ?? 0)); };
/** 見つめられた。とちゅうで止まって、ごまかす */
const caught = s => { L.goal = s.linger ? s.half ?? 1 : 0; L.linger = s.linger ?? 0; L.gaze = 0; L.sham = 1; L.rest = 3 + Math.random() * 4 + L.linger; };
function watch(dt) {
  if (busy) return; const d = sen(); if (L.level) { const w = here(); if (w !== L.where) setLurk(L.level, w); } if (L.s !== L.next) { L.goal = 0; L.linger = 0; const away = !L.table || angle(target(L.s)) > 0.55; if (L.k < 0.02 && away) { hide(); L.s = L.next; L.gaze = 0; L.step = 0; L.sham = 0; } }
  const s = L.s; if (!s) { hide(); return; } const T = target(s), an = angle(T); L.rest -= dt;
  if (L.s === L.next) {
    if (L.sham) { L.linger -= dt; if (L.linger <= 0) { L.goal = 0; if (L.k < 0.02) L.sham = 0; } }
    else if (L.goal) { L.gaze = an < 0.2 ? L.gaze + dt : Math.max(0, L.gaze - dt * 0.5); if (L.gaze > 0.85) caught(s); }
    else if (L.rest < 0 && an > 0.5) { L.goal = 1; if (s.desk) { L.step = L.seenDesk ? Math.min(L.step + 1, s.desk.length - 1) : L.step; L.seenDesk = 0; } }
    if (s.if && !s.if()) { L.goal = 0; L.rest = 1; }
  }
  L.k += (L.goal - L.k) * (1 - Math.exp(-dt * (L.goal && !L.sham ? 3 : 7))); if (!L.goal && L.k < 0.01) L.k = 0;
  if (s.eyes) { if (L.sham && L.linger > 0) rest?.set?.('eyes', [view.pos.x > T.x ? -1 : 1, 1]); else if (L.k > 0.3) { const p = view.pos; rest?.set?.('eyes', [THREE.MathUtils.clamp((p.x - T.x) / 5, -1, 1), THREE.MathUtils.clamp((p.y - T.y) / 3, -1, 1)]); } else rest?.set?.('eyes', [0, 0]); return; }
  if (s.desk) { // 机はずっとある。頭だけが、出たり、引っこんだり
    if (!L.table) { if (!L.goal) return; L.table = 1; } if (an < 0.35) L.seenDesk = 1; const [x, z] = dodge(T.x, T.z), ry = face([x, 0, z]); if (L.k > 0) { if (!L.shown) appear(d, { lx: 0, rx: 0, le: -0.2, re: -0.2 }); d.root.position.set(x, -1.62 + 0.62 * L.k, z); d.root.rotation.set(0, ry, 0); } else if (L.shown) { d.root.visible = false; L.shown = 0; } desk(x, z, ry); return;
  }
  if (!L.k) { hide(); return; }
  if (s.closet) { if (!L.ajar && val(home, 'closet') < 0.01) L.ajar = 1; if (L.ajar) { const v = val(home, 'closet'); if (v > s.closet + 0.02) L.ajar = 0; else home.set('closet', s.closet * L.k); } } // すきまだけあける。自分で開けたら、さわらない
  const [x, y, z, ry] = s.a(), r = d.root, k = L.k, q = s.path?.(k) ?? [s.d[0] * k, s.d[1] * k, (s.d[2] ?? 0) * k]; if (!L.shown) appear(d, s.pose);
  const f = !!(L.sham && s.sham); if (f !== !!d.squint) { d.squint = f; d.mood = f ? 'calm' : 'glare'; d.look = f ? null : view.pos; }
  r.position.set(x + q[0], y + q[1], z + q[2]); r.rotation.set(0, ry, s.leaf && f ? Math.sin(d.t * 3) * 0.035 : 0);
  if (s.leaf) { M.leaves.visible = true; M.leaf.forEach((b, i) => { if (i < 2) { d.arms[i].hand.getWorldPosition(b.position); b.position.y -= 0.02; } else b.position.copy(headAt(d, 0.42)); b.rotation.set(0, ry, (i < 2 ? (i ? -0.3 : 0.3) : 0) + r.rotation.z); }); }
}
function appear(d, pose) { L.shown = 1; const r = d.root; r.visible = true; r.scale.setScalar(1.1); d.stick.visible = false; d.squint = false; d.mood = 'glare'; d.look = view.pos; d.rest(); d.set({ ...STAND, lean: 0, lx: 0, rx: 0, ...pose }, true); }
