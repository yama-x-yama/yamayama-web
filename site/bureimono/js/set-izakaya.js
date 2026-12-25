// 居酒屋（日本語）の世界：英語の IZAKAYA（set-izakaya-en.js）と飲み会（set-nomikai.js）の店・登場・ぶっ飛びを使い回し、
// 人を「友だち3人＋知らない客2人」に入れかえる。足す物は、特大ビールサーバー・特大ねぎま・特大の枝豆
// 作った物は M（飲み会の入れ物）と E（英語版の入れ物）に入れる。ほかのステージとまざらないよう、
// このステージで遊ぶ間だけ M と E の中身を入れかえ（swapIn）、終わったらもどす（swapOut）
import { THREE, G, part, group, toon, bake } from './toon.js';
import * as P from './people.js';
import { cut, glide, move, tween, wait, ease, shake, addDoll, onFrame, dolls, view } from './core.js';
import { audio } from './audio.js';
import { flash, say, hush } from './ui.js';
import { C, full, jump, pop, land, puff, debris, flyStar, only } from './stage.js';
import * as J from './set-nomikai.js';
import { M, HOME, TOP, textTex, board, mug, base } from './set-nomikai.js';
import * as N from './set-izakaya-en.js';
import { E } from './set-izakaya-en.js';

let mineM = null, mineE = null, oldM = null, oldE = null;
export const swapIn = () => { if (mineM && M.za !== mineM.za) { oldM = { tidy: undefined, ...M }; Object.assign(M, mineM); } if (mineE && E.door !== mineE.door) { oldE = { ...E }; Object.assign(E, mineE); } };
export const swapOut = () => { if (oldM) Object.assign(M, oldM); if (oldE) Object.assign(E, oldE); };
export const PL = { zashiki: 'za', genkan: 'gen', mae: 'mae' };
export const world = k => mineM[PL[k]].g;
const PI = Math.PI, WOOD = 0x9a6238, DARK = 0x4a2f20, BEER = 0xffb92e, STEEL = 0xb9c2ca, RED = 0xd8343a, WHITE = 0xfffdf5, GREEN = 0x7fbf4a, BEAN = 0xb6e27a, MEAT = 0xa35f20;

/** 字の札。大きさは m、px は 400px=1m の時の字の大きさ */
export const card = (par, t, w, h, bg, fg, px, p, r = [0, 0, 0], o = {}) => board(par, w, h, textTex(t, w * 400, h * 400, bg, fg, px, o), p, r, o.back ?? 0x1a1410);

// ================================================================ 人物
const N5 = ['bucho', 'kacho', 'senpai', 'kanji', 'doryo'];
const kinds = {
  // 「通さん」：相席の、知らない おじさん。自分で考えた決まりを、教えたがる
  bucho: sit => P.doll({ sit, skin: 0xe9b48c, top: 0x2f5a4a, bottom: 0x24463a, shoes: 0x2a2422, hairColor: 0x8a8580, brow: 2.2, scale: 1.03,
    hair: (h, c) => { for (const s of [-1, 1]) part(h, G.sphere(0.13, 12), c, { p: [s * 0.2, 0.03, -0.09], s: [0.75, 1.1, 1.2] }); part(h, G.sphere(0.2, 14), c, { p: [0, 0, -0.14] }); part(h, G.dome(0.315, 22, 0.5), 0x6a4a8a, { p: [0, 0.1, -0.03], s: [1, 0.72, 1.05] }); part(h, G.round(0.36, 0.2, 0.05, 0.05), 0x6a4a8a, { p: [0, 0.13, 0.27], r: [-1.35, 0, 0] }); part(h, G.sphere(0.035, 8), 0x6a4a8a, { p: [0, 0.33, -0.03] }); for (const s of [-1, 1]) part(h, G.cap(0.03, 0.09, 8), c, { p: [s * 0.075, -0.09, 0.265], r: [0, 0, PI / 2 + s * 0.5], line: 0.7 }); },
    extra: d => { for (const s of [-1, 1]) part(d.body, G.box(0.055, 0.34, 0.02), WHITE, { p: [s * 0.055, 0.42, 0.2], r: [-0.18, s * 0.15, s * -0.32], line: 0.5 }); const f = group(d.arms[1].hand, [0, -0.1, 0.06], [-1.2, 0, 0]); for (let i = -3; i <= 3; i++) part(f, G.box(0.075, 0.24, 0.008), i % 2 ? 0xffe14a : 0xfff3c0, { p: [Math.sin(i * 0.24) * 0.17, Math.cos(i * 0.24) * 0.17, i * 0.002], r: [0, 0, -i * 0.24], line: 0.5 }); part(f, new THREE.PlaneGeometry(0.17, 0.17), toon(0xffffff, { map: textTex('通', 100, 100, null, '#d8202f', 92), transparent: true }), { p: [0, 0.18, 0.02], line: 0 }); bake(f); } }),
  // タケ：友だち
  kacho: sit => P.doll({ sit, skin: 0xf0be94, top: 0x3f7fd0, bottom: 0x3a4052, shoes: 0xffffff, hairColor: 0x2b211c, brow: 1.8, scale: 1.02, hair: P.hair.short,
    extra: d => { part(d.body, G.torus(0.262, 0.03, 6.3, 20), 0xffffff, { p: [0, 0.3, 0], r: [PI / 2, 0, 0], s: [1.03, 0.86, 1], line: 0.4 }); part(d.body, G.torus(0.275, 0.03, 6.3, 20), 0xffffff, { p: [0, 0.17, 0], r: [PI / 2, 0, 0], s: [1.03, 0.86, 1], line: 0.4 }); } }),
  // ユミ：友だち
  senpai: sit => P.doll({ sit, top: 0x2fa9a4, bottom: 0x4a4668, shoes: 0xffd21f, hair: P.hair.bob, hairColor: 0x54382b, glasses: 0xd8202f, scale: 0.96, extra: d => { part(d.body, G.torus(0.13, 0.04), 0xffffff, { p: [0, 0.55, 0.01], r: [PI / 2 - 0.1, 0, 0] }); } }),
  // ミキ：友だち
  kanji: sit => P.doll({ sit, skin: 0xd9a070, top: 0xb8202c, bottom: 0x2f3a5a, shoes: 0xffffff, hairColor: 0x1d1a20, scale: 0.95,
    hair: (h, c) => { part(h, G.dome(0.292, 22, 0.56), c, { p: [0, 0.03, -0.035], r: [-0.5, 0, 0] }); part(h, G.cap(0.085, 0.34, 10), c, { p: [0, 0.18, -0.37], r: [-0.35, 0, 0] }); part(h, G.torus(0.075, 0.03), 0xffe14a, { p: [0, 0.29, -0.27], r: [0.7, 0, 0] }); for (const s of [-1, 1]) part(h, G.sphere(0.09), c, { p: [s * 0.13, 0.19, 0.15], s: [1.1, 0.7, 0.6], r: [0, 0, s * -0.5], line: 0.7 }); },
    extra: d => { part(d.body, G.sphere(0.07, 12), WHITE, { p: [0, 0.34, 0.225], s: [1, 1, 0.3], line: 0.5 }); } }),
  // となりの席の、知らない おばちゃん
  doryo: sit => P.doll({ sit, skin: 0xf0be94, top: 0xf2c230, bottom: 0x6a3a6a, shoes: 0xb8202c, hair: P.hair.perm, hairColor: 0xa98bd0, browColor: 0x5a4a6a, scale: 0.94, extra: d => { for (let i = 0; i < 9; i++) part(d.body, G.sphere(0.03, 8), 0x7a3a1a, { p: [Math.sin(i * 0.75 - 3) * 0.27, 0.14 + (i % 3) * 0.13, Math.cos(i * 0.75 - 3) * 0.225], s: [1, 1, 0.6], line: 0 }); part(d.body, G.torus(0.13, 0.022), WHITE, { p: [0, 0.53, 0.05], r: [PI / 2 - 0.4, 0, 0] }); } }),
};

// ================================================================ 英語版と同じ仕かけ（回るお品書き・配ぜんロボット）を、日本語で
function menuDoor() {
  part(M.za.g, new THREE.PlaneGeometry(1.3, 2.36), 0x15100d, { p: [2.25, 1.2, 1.15], r: [0, -PI / 2, 0], flat: true, line: 0 });
  const d = E.door = group(M.za.g, [2.22, 1.2, 1.15], [0, -PI / 2, 0]), s = group(d); part(s, G.box(1.24, 2.3, 0.07), DARK); part(s, G.box(1.1, 2.16, 0.02), 0xf7e6bd, { p: [0, 0, -0.045], line: 0.5 }); part(s, G.box(0.8, 0.06, 0.4), WOOD, { p: [0, -1.1, -0.22] }); bake(s);
  board(d, 1.12, 2.18, textTex('お品書き\n\nねぎま\n鶏かわ\nほっけ\n枝豆\n本日：あなた', 440, 860, '#fffdf4', '#1a1410', 60, { gap: 112, draw: c => { c.fillStyle = '#ffd21f'; c.fillRect(0, 0, 440, 170); c.strokeStyle = '#d8202f'; c.lineWidth = 14; c.strokeRect(7, 7, 426, 846); } }), [0, 0, 0.045], [0, 0, 0], null);
}
function robot() {
  const r = E.bot = group(M.za.g), s = group(r); part(s, G.cyl(0.4, 0.44, 0.16, 22), 0x2f3a5a, { p: [0, 0.1, 0] }); for (const q of [-1, 1]) part(s, G.box(0.06, 0.6, 0.5), 0xf4f6f8, { p: [q * 0.38, 0.42, 0] }); part(s, G.box(0.76, 0.05, 0.56), 0x7fd0f5, { p: [0, 0.34, 0] }); part(s, G.round(0.62, 0.34, 0.08, 0.08), 0x22242c, { p: [0, 0.54, 0.3] }); for (const q of [-1, 1]) part(s, G.cap(0.03, 0.06, 8), 0x7dff9a, { p: [q * 0.14, 0.57, 0.35], line: 0 }); part(s, G.torus(0.06, 0.014, PI, 12), 0x7dff9a, { p: [0, 0.5, 0.35], r: [0, 0, PI], line: 0 }); part(s, G.cyl(0.56, 0.5, 0.06, 26), 0xf4f6f8, { p: [0, 0.75, 0] }); bake(s);
  const l = E.lid = group(r, [0, 0.78, -0.54]); part(l, G.dome(0.54, 24, 0.5), 0xc9d3dc, { p: [0, 0, 0.54], s: [1, 1.25, 1] }); part(l, G.sphere(0.07, 12), 0xf2c230, { p: [0, 0.72, 0.54] }); part(l, G.sphere(0.12, 10), 0xffffff, { p: [-0.24, 0.42, 0.82], s: [0.5, 1, 0.4], line: 0 }); bake(l); r.visible = false;
}

// ================================================================ このステージだけの、大きな物
/** 特大のビールサーバー（座敷の左の奥）。レバーをたおすと、太い口から あわが出る */
function server() {
  const v = M.sv = { g: group(M.za.g, [-1.66, 0, -2.32], [0, 0.35, 0]) }, s = group(v.g);
  part(s, G.box(1.1, 0.14, 1.0), DARK, { p: [0, 0.07, 0.1] }); part(s, G.box(0.7, 1.9, 0.16), STEEL, { p: [0, 1.05, -0.4] }); part(s, G.cyl(0.47, 0.47, 0.66, 26), BEER, { p: [0, 2.24, -0.02], line: 1.2 }); for (const y of [1.89, 2.59]) part(s, G.cyl(0.5, 0.5, 0.08, 26), STEEL, { p: [0, y, -0.02] }); part(s, G.dome(0.4, 20, 0.5), 0xffffff, { p: [0, 2.62, -0.02], s: [1, 0.4, 1] }); for (let i = 0; i < 6; i++) part(s, G.sphere(0.04, 8), 0xffe9a0, { p: [Math.sin(i * 1.3 - 1) * 0.45, 2.02 + (i * 0.17) % 0.5, Math.cos(i * 1.3 - 1) * 0.45], line: 0 });
  part(s, G.cyl(0.2, 0.2, 0.5, 18), STEEL, { p: [0, 1.96, 0.5], r: [PI / 2, 0, 0] }); part(s, G.cyl(0.24, 0.3, 0.34, 20), STEEL, { p: [0, 1.78, 0.62] }); part(s, G.torus(0.3, 0.035, 6.3, 22), 0x8a949c, { p: [0, 1.62, 0.62], r: [PI / 2, 0, 0] });
  // 受けるジョッキ
  part(s, G.cyl(0.44, 0.4, 0.5, 24), BEER, { p: [0, 0.4, 0.62], line: 1.2 }); part(s, G.torus(0.44, 0.045, 6.3, 24), 0xe6f3f6, { p: [0, 0.65, 0.62], r: [PI / 2, 0, 0] }); part(s, G.torus(0.42, 0.045, 6.3, 24), 0xe6f3f6, { p: [0, 0.18, 0.62], r: [PI / 2, 0, 0] }); part(s, G.torus(0.17, 0.055, 6.3, 16), 0xe6f3f6, { p: [0.52, 0.42, 0.62], s: [0.8, 1, 1] }); bake(s);
  card(v.g, '特大\n生', 0.5, 0.44, '#fffdf4', '#d8202f', 78, [0, 2.24, 0.5]); v.lever = group(v.g, [0, 2.04, 0.74], [-0.5, 0, 0]); part(v.lever, G.cyl(0.03, 0.04, 0.36, 10), 0x2a2c34, { p: [0, 0.18, 0] }); part(v.lever, G.sphere(0.09, 12), RED, { p: [0, 0.4, 0] }); bake(v.lever);
  v.foam = group(v.g, [0, 0.66, 0.62]); for (let i = 0; i < 15; i++) { const a = i * 2.4, q = Math.sqrt(i / 15) * 0.4; part(v.foam, G.sphere(0.14, 10), 0xffffff, { p: [Math.cos(a) * q, 0.04 + (1 - q) * 0.12, Math.sin(a) * q] }); } bake(v.foam);
  v.flow = group(v.g, [0, 1.62, 0.62]); for (let i = 0; i < 16; i++) part(v.flow, G.sphere(0.13, 9), i % 3 ? 0xffffff : 0xffe9a0, { p: [Math.cos(i * 2.4) * 0.1, -i * 0.062, Math.sin(i * 2.4) * 0.1], line: 0.8 }); bake(v.flow); v.flow.visible = false;
}
/** 特大ねぎま。棒は x 向き、まん中の1こぶんは空き（講師が入る） */
function negima() {
  const g = M.negi = group(E.root), s = group(g); part(s, G.cyl(0.045, 0.045, 5.4, 10), 0xe0b878, { r: [0, 0, PI / 2] }); part(s, G.cone(0.045, 0.3, 10), 0xe0b878, { p: [2.85, 0, 0], r: [0, 0, -PI / 2] });
  for (const q of [-1, 1]) { part(s, G.round(0.4, 0.6, 0.5, 0.12), MEAT, { p: [q * 0.66, 0, 0], r: [0.1, 0, 0] }); for (let i = 0; i < 3; i++) part(s, G.box(0.05, 0.4, 0.02), 0x4a2410, { p: [q * 0.66 - 0.1 + i * 0.1, 0.02, 0.262], r: [0, 0, 0.3], line: 0 }); part(s, G.cyl(0.24, 0.24, 0.34, 18), 0x9fcf6a, { p: [q * 1.06, 0, 0], r: [0, 0, PI / 2] }); part(s, G.cyl(0.13, 0.13, 0.345, 14), 0xe8f5c8, { p: [q * 1.06, 0, 0], r: [0, 0, PI / 2], line: 0 }); part(s, G.round(0.4, 0.58, 0.5, 0.12), MEAT, { p: [q * 1.46, 0, 0], r: [-0.1, 0, 0] }); }
  bake(s); g.visible = false;
}
/** 特大の枝豆。右の口から、中みが出る */
function edamame() {
  const g = M.pod = group(E.root), s = group(g); part(s, G.cap(0.27, 1.05, 18), GREEN, { p: [-0.05, 0, 0], r: [0, 0, PI / 2], line: 1.2 }); for (const x of [-0.6, 0, 0.55]) part(s, G.sphere(0.37, 22), GREEN, { p: [x, 0, 0], s: [1, 1, 0.95], line: 1.2 }); part(s, G.cap(0.035, 0.3, 8), 0x5f9a3a, { p: [-1.1, -0.02, 0], r: [0, 0, PI / 2 + 0.3] }); part(s, G.cone(0.13, 0.26, 12), GREEN, { p: [-0.95, 0, 0], r: [0, 0, PI / 2] });
  for (let i = 0; i < 16; i++) part(s, G.cap(0.007, 0.05, 5), 0xd9efb0, { p: [-0.7 + (i * 0.37) % 1.35, 0.2 - (i % 5) * 0.09, 0.355 - Math.abs(0.2 - (i % 5) * 0.09) * 0.35], r: [0, 0, 0.6], line: 0 }); part(s, G.torus(0.27, 0.045, 6.3, 20), 0x5f9a3a, { p: [0.82, 0, 0], r: [0, PI / 2, 0] }); bake(s); g.visible = false;
  M.beans = [0, 1].map(() => { const b = part(E.root, G.sphere(0.24, 18), BEAN, { s: [1.15, 0.9, 0.95] }); b.visible = false; return b; });
}
/** 看板を、この店の名前に */
function signs() {
  const re = (o, t, w, h, bg, fg, px, x = {}) => { o.material = toon(0xffffff, { map: textTex(t, w, h, bg, fg, px, x), side: o.material.side }); };
  M.mae.g.traverse(o => { if (o.isMesh && o.material?.map && o.geometry.type === 'PlaneGeometry') { const { width: w } = o.geometry.parameters; if (w === 2.6) re(o, '居酒屋 ぼちぼち', 780, 216, '#f3d9a4', '#1a1410', 92, { draw: c => { c.strokeStyle = '#2f7d4a'; c.lineWidth = 12; c.strokeRect(12, 12, 756, 192); } }); } });
  M.mae.noren.forEach((n, i) => { const o = n.children[0]; re(o, 'ぼちぼち'[i], 160, 210, '#2f7d4a', '#fff', 112, { draw: c => { c.fillStyle = '#1f5a34'; c.fillRect(0, 0, 160, 16); c.strokeStyle = '#1a1410'; c.lineWidth = 5; c.strokeRect(0, 0, 160, 210); } }); });
  M.za.g.traverse(o => { if (o.isMesh && o.material?.map && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 0.86) re(o, 'お水は無料\nえんりょなく', 344, 248, '#fffdf4', '#2f6fd0', 50, { gap: 84, draw: c => { c.strokeStyle = '#2f6fd0'; c.lineWidth = 10; c.strokeRect(10, 10, 324, 228); } }); });
}

// ================================================================ 組み立て
export const seat = p => J.seat(p);
export function build(root, tidy) {
  const kM = { ...M }, kE = { ...E }; J.build(root); E.root = root;
  M.all.forEach(d => { if (d !== M.tenin) { d.root.removeFromParent(); dolls.delete(d); } }); M.sit = N5.map(k => kinds[k](true)); M.std = N5.map(k => kinds[k](false)); [...M.sit, ...M.std].forEach(d => { addDoll(d, root); d.root.visible = false; d.legs?.forEach(l => bake(l)); }); M.all = [...M.sit, ...M.std, M.tenin]; N5.forEach((k, i) => { M[k] = M.sit[i]; });
  M.za.prize.removeFromParent(); signs(); menuDoor(); robot(); server(); negima(); edamame(); E.crew = [0, 1, 2, 3].map(i => { const w = N.waiter(i); root.add(w); w.visible = false; return w; });
  M.tidy = tidy; mineM = { ...M }; mineE = { ...E }; oldM = { tidy: undefined, ...kM }; oldE = kE; swapOut();
}
export function reset() {
  N.reset(); const v = M.sv; v.flow.visible = false; v.foam.scale.setScalar(1); v.lever.rotation.x = -0.5; M.negi.visible = M.pod.visible = false; M.beans.forEach(b => { b.visible = false; }); gone.clear();
}

// ================================================================ 講師の出てくる所
const TALK = { 'Beep. Your scolding is ready.': 'ピピッ。ご注文の「説教」です', 'KAAAN...': 'かん…………', 'PAAAI!!!': 'ぱーーーい！！！', 'Cheers!': 'おつかれさまで〜す！' };
/** その間だけ、ふきだしの英語を日本語にする */
async function dub(f) {
  const p = document.querySelector('#bubble p') ?? document.querySelector('#bubble'), fix = () => { const t = TALK[p.textContent]; if (t) p.textContent = t; }, ob = globalThis.MutationObserver ? new MutationObserver(fix) : null, off = onFrame(fix); ob?.observe(p, { childList: true, characterData: true, subtree: true });
  try { return await f(); } finally { ob?.disconnect(); off(); }
}
const gone = new Set(), hide = (...ds) => ds.forEach(d => { if (d.root.visible) { d.root.visible = false; gone.add(d); } }), unhide = () => { gone.forEach(d => { d.root.visible = true; }); gone.clear(); };
const { となりの宴会: a1, カラオケ: a2, 厨房の小窓: a3, 掘りごたつ: a4, くつ箱: a5, 酒だる: a6 } = J.SPOTS;
export const SPOTS = {
  となりの宴会: a1, カラオケ: a2, 厨房の小窓: a3, 掘りごたつ: a4, くつ箱: a5, 酒だる: a6, 回るお品書き: N.SPOTS.Menu, 配ぜんロボット: { ...N.SPOTS.Robot, in: () => dub(N.SPOTS.Robot.in) },
  // 特大ビールサーバーの太い口から、あわといっしょに しぼり出される。下のジョッキに落ちて、ふつうの大きさに ふくらむ
  ビールサーバー: { place: 'zashiki', async in() {
    const v = M.sv, w = (x, y, z) => v.g.localToWorld(new THREE.Vector3(x, y, z)).toArray(), d = full(w(0, 1.6, 0.62), 0.2, [0, 0.35, 0], { lx: 0, rx: 0, lz: -0.02, rz: 0.02, le: 0, re: 0, hide: 1 }); d.root.visible = false; hide(M.kacho, M.kanji); M.bucho.look = v.g; glide([-0.25, 1.68, 0.8], [-1.42, 1.32, -1.9], 0.35).catch(() => {}); await wait(0.2);
    audio.play('chopsticks'); move(v.lever, { r: [0.9, 0, 0] }, 0.14, ease.out).catch(() => {}); await wait(0.1); audio.play('gulp', { count: 3 }); v.flow.visible = true; await tween(0.22, k => { v.flow.scale.set(1, Math.max(0.05, k), 1); v.foam.scale.set(1 + k * 0.15, 1 + k * 0.8, 1 + k * 0.15); shake(0.3); }, ease.lin);
    d.root.visible = true; J.wear('foam'); d.mood = 'shock'; audio.play('slide'); await tween(0.32, k => { d.root.position.set(...w(0, 1.6 - 1.25 * k, 0.62)); d.root.scale.set(0.24 + 0.2 * k, 0.1 + 0.5 * k, 0.24 + 0.2 * k); shake(0.4); }, ease.in); v.flow.visible = false; audio.play('boing'); audio.play('fusumaBang'); shake(1); debris(w(0, 0.9, 0.9), 12, 4, [0xffffff, 0xffe9a0, 0xffffff], 0.4); move(v.lever, { r: [-0.5, 0, 0] }, 0.2).catch(() => {});
    const s = d.root.scale.clone(), p = d.root.position.clone(), q = w(0, 0, 1.12); d.mood = 'glare'; d.set({ lx: -2.6, rx: -2.6, lz: -0.5, rz: 0.5 }); await tween(0.3, k => { d.root.position.set(p.x + (q[0] - p.x) * k, p.y * (1 - k) + Math.sin(k * PI) * 0.35, p.z + (q[2] - p.z) * k); d.root.scale.set(s.x + (0.98 - s.x) * k, s.y + (0.98 - s.y) * k, s.z + (0.98 - s.z) * k); }, ease.back); d.root.scale.setScalar(0.98); d.rest(); pop(d); land(); return d;
  }, async out() { const v = M.sv, d = C.sen, w = (x, y, z) => v.g.localToWorld(new THREE.Vector3(x, y, z)).toArray(); d.stick.visible = false; audio.play('gulp'); await jump(d.root, w(0, 0.4, 0.62), 0.18, 0.5, [0, 0.35, 0]); await tween(0.2, k => { d.root.scale.set(0.98 - 0.6 * k, 0.98 - 0.85 * k, 0.98 - 0.6 * k); }, ease.in); v.foam.scale.setScalar(1); J.wear('foam', false); unhide(); d.root.scale.setScalar(1); flash('#1a1410', 1); cut(...HOME.zashiki); } },
  // 店員が かついで通る 特大ねぎま。肉と ねぎの間に、講師が しがみついている
  特大ねぎま: { place: 'zashiki', async in() {
    const g = M.negi, d = full([-4.6, 0.28, 1.5], 1, [0, 0, 0], { lx: -1.45, rx: -1.45, le: -0.35, re: -0.35, lz: -0.25, rz: 0.25, hide: 1 }), a = M.tenin, b = E.crew[0]; M.za.myZabu.visible = false; hide(M.kanji, M.doryo); base(a); a.root.visible = b.visible = g.visible = true; a.mood = 'happy'; a.set({ lx: -1.6, rx: -1.6, le: -0.9, re: -0.9 }, true); flash('#1a1410', 1); cut([0, 1.62, 4.9], [0, 1.2, 1.5]); audio.play('bell');
    const at = x => { const y = Math.abs(Math.sin(x * 5)) * 0.05; g.position.set(x, 1.5 + y, 1.84); d.root.position.set(x, 0.28 + y, 1.5); a.root.position.set(x + 2.2, y, 1.5); a.root.rotation.y = PI / 2; b.position.set(x - 2.2, y, 1.5); b.rotation.y = PI / 2; a.set({ lk: Math.sin(x * 9) * 0.7, rk: -Math.sin(x * 9) * 0.7 }); d.set({ lk: Math.sin(x * 7) * 0.35, rk: Math.sin(x * 7) * 0.35 }); };
    at(-4.6); for (let i = 0; i < 6; i++) audio.play('step', { delay: i * 0.14 }); say(a, '特大ねぎま、通りま〜す'); await tween(1.0, k => at(-4.6 + 4.6 * k), ease.out); hush(); audio.play('step'); shake(0.5); await wait(0.14); d.mood = 'angry'; audio.play('boing'); d.set({ lx: -2.8, rx: -2.8, lk: 0, rk: 0 }); a.set({ lk: 0.9, rk: -0.9 }); audio.play('whoosh');
    await Promise.all([jump(d.root, [0, 0, 1.62], 0.28, 0.4), tween(0.3, k => { g.position.x = 5.6 * k; g.position.y = 1.5 + 0.7 * k; a.root.position.x = 2.2 + 5.6 * k; b.position.x = -2.2 + 7.8 * k; b.position.z = 1.5 - 0.6 * k; }, ease.in)]); g.visible = a.root.visible = b.visible = false; d.rest(); d.set({ lk: 0, rk: 0 }); d.mood = 'glare'; pop(d); land(); return d;
  }, async out() { const d = C.sen; d.stick.visible = false; d.set({ lk: 0.6, rk: -0.6 }); audio.play('whoosh'); await jump(d.root, [3.4, 0, 1.6], 0.3, 0.5, [0, 1.4, 0]); d.set({ lk: 0, rk: 0 }); unhide(); M.za.myZabu.visible = true; flash('#1a1410', 1); cut(...HOME.zashiki); } },
};

// ================================================================ ぶっ飛ぶ
export const BLASTS = {
  // 特大の枝豆の、3つぶめの豆になって、押し出される
  async 枝豆() {
    swapIn(); reset(); only('zashiki'); J.seat('mae'); M.za.food.visible = M.za.beer.visible = false; flash('#1a1410', 1); const g = M.pod, d = C.self, A = 0.62, ax = [Math.cos(A), Math.sin(A)], O = [-0.22, 1.0], Z = 1.7, pos = s => [O[0] + ax[0] * s, O[1] + ax[1] * s, Z];
    g.visible = true; g.position.set(...pos(0)); g.rotation.set(0, 0, A); g.scale.setScalar(1); const [t, k1, k2, k3, k4] = M.std; M.za.myZabu.visible = false; [t, k1, k2].forEach((q, i) => { base(q); q.snappy = 26; q.root.position.set([-0.2, -0.95, 1.32][i], 0, [0.85, 1.05, 0.2][i]); q.root.rotation.y = [0.1, 0.6, -0.5][i]; q.look = g; q.mood = 'happy'; q.set({ lx: -1.5, rx: -1.5, le: -0.2, re: -0.2 }, true); q.update(0.001); }); k3.root.visible = k4.root.visible = false;
    d.root.visible = true; d.mood = 'shock'; d.look = null; d.snappy = 30; d.set({ lx: 0, rx: 0, lz: 0, rz: 0, le: 0, re: 0, lk: 0, rk: 0, bow: 0 }, true); d.root.scale.setScalar(0.8); d.root.rotation.set(0, 0, -(PI / 2 - A)); const me = s => d.root.position.set(...pos(s)); me(-0.72); d.update(0.001);
    cut([0.1, 1.7, 4.45], [0.12, 1.4, 1.4]); audio.setTempo(1.3); audio.bgm('cancan'); say(t, '枝豆は、こうして 押すんだ'); await wait(0.75); hush();
    const squeeze = async f => { [t, k1, k2].forEach(q => q.set({ bow: 0.4, lx: -1.2, rx: -1.2 })); audio.play('gulp'); await tween(0.12, k => { g.scale.set(1 + 0.08 * k, 1 - 0.28 * k, 1 + 0.12 * k); f?.(k); }, ease.out); [t, k1, k2].forEach(q => q.set({ bow: 0, lx: -1.5, rx: -1.5 })); tween(0.16, k => g.scale.set(1.08 - 0.08 * k, 0.72 + 0.28 * k, 1.12 - 0.12 * k), ease.back).catch(() => {}); };
    for (let i = 0; i < 2; i++) { const b = M.beans[i]; await squeeze(); b.visible = true; b.rotation.set(0, 0, A); b.position.set(...pos(0.85)); audio.play('boing'); shake(0.5); tween(0.5, k => { b.position.set(O[0] + ax[0] * (0.85 + 2.6 * k), O[1] + ax[1] * (0.85 + 2.6 * k), Z + k * 0.6); b.rotation.z = A + k * 9; }, ease.lin).then(() => { b.visible = false; }, () => {}); await wait(0.24); }
    await squeeze(k => me(-0.72 + 0.6 * k)); audio.play('chopsticks'); d.look = view.pos; await wait(0.15); say(d, 'あの、豆じゃ ないです……'); [t, k1, k2].forEach(q => { q.look = d.head; q.mood = 'shock'; }); await wait(0.95); t.mood = k1.mood = k2.mood = 'happy'; say(t, '大つぶだ！'); await wait(0.55); hush(); audio.bgm('doom'); audio.setTempo(1); await squeeze(k => me(-0.12 - 0.12 * k)); audio.play('launch'); audio.play('boing'); shake(1.3); d.set({ lx: -2.9, rx: -2.9 }); await tween(0.24, k => me(-0.24 + 3.4 * k), ease.in);
    audio.play('crash'); flash('#fff', 1); M.all.forEach(q => { q.root.visible = false; }); g.visible = false; d.root.rotation.set(0, 0, 0); only('mae'); cut([1.2, 1.9, 11], [0.3, 4.4, 0]); debris([0.9, 5.6, 0.2], 12, 6, [0x6a2f2a, 0x84403a, GREEN], 1.1); puff([0.9, 5.6, 0.5], 10, 2.4); await flyStar([0.6, 5.2, 0.2], [2.4, 17, -15]);
  },
  特大の乾杯: () => { swapIn(); return dub(N.BLAST.Kanpai); },
  あわの大波: () => { swapIn(); return J.BLAST.あわの大波(); },
  床が抜ける: () => { swapIn(); return J.BLAST.床が抜ける(); },
};
export { M, E, HOME, TOP, J, mug, base, textTex, board, N5 };
