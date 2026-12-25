// ラーメン（日本語）の世界：英語の RAMEN（set-ramen-en.js）の路地・店・店主・常連・友だち・登場・ぶっ飛びを使い回し、
// 看板だけ日本語にはりかえる。足す物は、ラーメン評論家・つるしチャーシュー・めんの竿・大きなレンゲ・割れたスープの道・うずのどんぶり
// set-ramen-en.js は、作った物を M という1つの入れ物に入れる。2つのステージでまざらないよう、
// 日本語版で遊ぶ間だけ M の中身を入れかえ（swapIn）、終わったらもどす（swapOut）。set-izakaya-en.js と同じやり方
import { THREE, G, part, group, flat, bake } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { flash, say, hush } from './ui.js';
import { C, full, jump, pop, land, STAND, puff, debris, flyStar, only, lights } from './stage.js';
import * as J from './set-ramen-en.js';
import { M, sign, put, boss, bowl, HOME } from './set-ramen-en.js';

/** 日本語版だけの物 */
export const E = {};
let mine = null, other = null;
export const swapIn = () => { if (mine && M.shop !== mine.shop) { other = { ...M }; Object.assign(M, mine); } };
export const swapOut = () => { if (other) Object.assign(M, other); };
export const world = k => mine[k].g;
const PI = Math.PI, NOOD = 0xffe08a, NOOD2 = 0xf6cf70, WHITE = 0xfffdf5, PINK = 0xff6f9a, SOUP = 0xe0a050, MEAT = 0xa8583c, FAT = 0xf4d0b8, STEEL = 0xb9c2ca, DARK = 0x3a2620, RED = 0xd8343a;
export const COL = { NOOD, NOOD2, WHITE, PINK, SOUP, MEAT, FAT, STEEL, DARK, RED };

// ================================================================ 英語の看板を、日本語にはりかえる（大きさで見分ける）
const JP = {
  '1.7x0.5': [['ラーメン', '#d8202f', '#fff3d6', 150]], '0.36x1.35': [['ね\nこ', '#ff8ab0', '#1a1410', 120], ['地\n酒', '#d8202f', '#fffdf5', 120], ['銭\n湯', '#2f7fc0', '#fffdf5', 120]], '0.8x0.17': [['食 券', '#d8202f', '#fffdf5', 54]],
  '2x0.27': [['だまって、うまい。', '#2a1c16', '#ffd21f', 72]], '0.62x0.6': [['味玉\nのり\n味玉', '#fff3d6', '#d8202f', 62]], '0.95x0.42': [['食券が\n先です', '#fffdf5', '#d8202f', 62]], '0.5x0.36': [['冷蔵庫', '#8fd3e8', '#1a1410', 54]],
  '0.44x0.2': [['出前', '#fffdf5', '#d8202f', 62]], '1x2.5': [['無礼者 一丁' + '\n'.repeat(18) + '返金 できません', '#fff3d6', '#d8202f', 44]], '0.3x0.2': [['すする\n会', '#ffd21f', '#1a1410', 32]], '1.3x0.62': [['北海道\n830 km', '#2f7d4a', '#fffdf5', 84]],
};
function japanese(root) {
  const n = {}; root.traverse(o => {
    if (!o.isMesh || !o.material?.map || o.geometry.type !== 'PlaneGeometry') return; const { width: w, height: h } = o.geometry.parameters, k = `${w}x${h}`, L = JP[k]; if (!L) return;
    const i = n[k] = (n[k] ?? -1) + 1, [t, bg, fg, px] = L[i % L.length]; o.material = sign(null, t, w, h, bg, fg, px).material;
  });
}
/** ぶっ飛びの中の、英語のせりふ */
const TALK = { 'I am NOT noodles!': 'めんじゃ ないです〜！', 'My soup! I was not done!': 'スープが、まだ 残って…！', '...': '……' };
/** その間だけ、ふきだしの英語を日本語にする */
async function dub(f) {
  const p = document.querySelector('#bubble p') ?? document.querySelector('#bubble'), fix = () => { const t = TALK[p.textContent]; if (t) p.textContent = t; }, ob = globalThis.MutationObserver ? new MutationObserver(fix) : null, off = onFrame(fix); ob?.observe(p, { childList: true, characterData: true, subtree: true });
  try { await f(); } finally { ob?.disconnect(); off(); }
}

// ================================================================ 人物：ラーメン評論家（を名のる客）
const makeCritic = () => P.doll({
  top: 0x5a2a4a, bottom: 0x2a2430, skin: 0xf0be94, shoes: 0x1a1410, hairColor: 0x4a3a34, brow: 2.4, glasses: 0xf2b91d, scale: 1.04,
  hair: (h, c) => { part(h, G.sphere(0.27, 16), c, { p: [0, 0.03, -0.07], s: [1.06, 0.98, 0.9] }); part(h, G.sphere(0.3, 18), 0x8a1f3a, { p: [0.07, 0.25, -0.03], s: [1.15, 0.42, 1.1], r: [0, 0, -0.22] }); part(h, G.cap(0.018, 0.05, 6), 0x8a1f3a, { p: [0.1, 0.4, -0.03] }); for (const s of [-1, 1]) { part(h, G.sphere(0.05, 10), c, { p: [s * 0.06, -0.085, 0.265], s: [1.4, 0.55, 0.6], r: [0, 0, s * 0.25], line: 0.6 }); part(h, G.torus(0.035, 0.012, 4.2, 12), c, { p: [s * 0.15, -0.06, 0.25], r: [0, s > 0 ? 0 : PI, 3.6], line: 0.4 }); } },
  extra: d => { for (const s of [-1, 1]) part(d.body, G.cone(0.07, 0.12, 4), 0xf2b91d, { p: [s * 0.065, 0.53, 0.2], r: [0, 0, s * PI / 2] }); part(d.body, G.sphere(0.035), 0xf2b91d, { p: [0, 0.53, 0.22] }); sign(d.body, '自称 評論家', 0.62, 0.13, '#fffdf5', '#d8202f', 38, { p: [0, 0.28, 0.262], r: [-0.12, 0, -0.55] }); },
});

// ================================================================ 小物
/** めんの束のかつら（講師の頭にかぶせる） */
function wig() {
  const g = group(null); part(g, G.dome(0.33, 20, 0.52), NOOD, { p: [0, 0.07, -0.03], r: [-0.3, 0, 0] }); for (let i = 0; i < 9; i++) part(g, G.torus(0.32 - Math.abs(i - 4) * 0.018, 0.022, PI, 14), i % 2 ? NOOD2 : NOOD, { p: [0, 0.06, -0.24 + i * 0.05], line: 0.6 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) part(g, G.cap(0.028, 0.75, 6), i % 2 ? NOOD2 : NOOD, { p: [s * (0.33 + (i % 2) * 0.03), -0.32, 0.08 - i * 0.075], r: [0, 0, s * 0.08], line: 0.7 }); for (let i = 0; i < 7; i++) part(g, G.cap(0.03, 0.85, 6), i % 2 ? NOOD : NOOD2, { p: [-0.24 + i * 0.08, -0.32, -0.29], line: 0.7 });
  part(g, G.cyl(0.11, 0.11, 0.035, 10), WHITE, { p: [0.24, 0.27, 0.16], r: [1.2, 0, -0.6] }); part(g, G.torus(0.055, 0.016, 5, 12), PINK, { p: [0.255, 0.285, 0.18], r: [-0.35, 0.45, 0], line: 0 }); return bake(g);
}
/** 半分のチャーシュー。s=1 が右。切り口は、うずまき */
function halfPork(s) {
  const g = group(null), geo = new THREE.CylinderGeometry(0.46, 0.46, 2.0, 16, 1, false, s > 0 ? 0 : PI, PI); part(g, geo, MEAT, { p: [0, 0, 0], line: 1.1 }); for (let i = 0; i < 9; i++) { const a = (s > 0 ? 0.25 : PI + 0.25) + (i * 1.13) % 2.6; part(g, G.sphere(0.12, 8), i % 2 ? 0x8a4028 : 0xc4704c, { p: [Math.sin(a) * 0.42, -0.85 + i * 0.21, Math.cos(a) * 0.42], s: [1, 1.3, 1], line: 0 }); }
  part(g, G.box(0.02, 1.96, 0.88), 0xd88a6a, { p: [-s * 0.005, 0, 0], line: 0.6 }); for (const [y, h, z, d] of [[0, 1.7, 0.3, 0.07], [0, 1.7, -0.3, 0.07], [0.82, 0.07, 0, 0.66], [-0.82, 0.07, 0, 0.66], [0.1, 1.1, 0.0, 0.08], [0.6, 0.07, -0.06, 0.2]]) part(g, G.box(0.03, h, d), FAT, { p: [-s * 0.012, y, z], line: 0 });
  part(g, G.torus(0.25, 0.04, PI, 12), FAT, { p: [0, 1.0, 0], r: [-PI / 2, 0, s > 0 ? -PI / 2 : PI / 2], line: 0 }); return bake(g);
}
/** めんを干す竿。左右の めんの のれんが開く */
function rack() {
  const g = group(null), b = group(g); part(b, G.cap(0.03, 1.75, 8), 0xb87a42, { p: [0, 2.32, 0], r: [0, 0, PI / 2] }); for (const s of [-1, 1]) { part(b, G.cyl(0.03, 0.03, 2.3, 8), 0xb87a42, { p: [s * 0.86, 1.18, 0] }); part(b, G.cap(0.03, 0.5, 8), 0xb87a42, { p: [s * 0.86, 0.1, 0], r: [PI / 2, 0, 0] }); for (const z of [-0.25, 0.25]) part(b, G.cyl(0.06, 0.06, 0.04, 12), DARK, { p: [s * 0.86, 0.05, z], r: [0, 0, PI / 2] }); } bake(b);
  g.c = [-1, 1].map(s => { const c = group(g, [s * 0.82, 2.3, 0]); for (let i = 0; i < 15; i++) part(c, G.cap(0.034, 1.85 - (i % 3) * 0.08, 6), i % 2 ? NOOD : NOOD2, { p: [-s * (0.03 + i * 0.056), -0.95, (i % 2) * 0.03], line: 0.7 }); return bake(c); }); return g;
}
/** 人が乗る大きなレンゲ。柄は -x、すくう所が原点 */
function bigSpoon() {
  const g = group(null); part(g, G.lathe([[0, -0.32], [0.3, -0.3], [0.56, -0.16], [0.66, 0.06], [0.62, 0.06], [0.5, -0.12], [0, -0.22]], 26), WHITE, { s: [1.25, 1, 1], line: 1.2 }); part(g, G.torus(0.64, 0.022, 6.3, 28), 0x2f6fb0, { p: [0, 0.07, 0], r: [PI / 2, 0, 0], s: [1.25, 1, 1], line: 0 }); part(g, G.cyl(0.6, 0.55, 0.02, 24), SOUP, { p: [0, -0.02, 0], s: [1.25, 1, 1], line: 0 }); part(g, G.round(1.5, 0.12, 0.34, 0.05), WHITE, { p: [-1.45, 0.3, 0], r: [0, 0, -0.32] }); part(g, G.cyl(0.05, 0.05, 0.13, 12), 0x2f6fb0, { p: [-1.95, 0.47, 0], r: [0, 0, -0.32], line: 0 });
  for (let i = 0; i < 9; i++) part(g, G.torus(0.2 + (i % 3) * 0.06, 0.035, 5, 14), i % 2 ? NOOD : NOOD2, { p: [Math.cos(i * 2.2) * 0.3, 0.02 + (i % 3) * 0.02, Math.sin(i * 2.2) * 0.22], r: [PI / 2 + 0.2, 0, i], line: 0.6 }); return bake(g);
}
/** スープが左右に割れた道。w[0] 左、w[1] 右 */
function sea() {
  const g = group(null, [-80, 0, 0]), st = group(g); part(st, G.box(9, 0.1, 16), 0xfffdf5, { p: [0, -0.05, -2], line: 0 }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) part(st, G.box(0.24, 0.012, 0.07), 0x2f6fb0, { p: [s * 0.92, 0.006, 3 - i * 1.1], line: 0 }); part(st, G.torus(0.45, 0.05, 5, 24), 0xd8343a, { p: [0, 0.0, 0.2], r: [PI / 2, 0, 0], line: 0 });
  for (const s of [-1, 1]) part(st, G.box(0.12, 2.4, 0.16), DARK, { p: [s * 0.62, 1.2, -6.5] }); part(st, G.box(1.5, 0.14, 0.18), DARK, { p: [0, 2.4, -6.5] }); part(st, G.box(1.2, 2.3, 0.05), 0xfff0b0, { p: [0, 1.15, -6.6], line: 0 }); bake(st); sign(g, '出口', 0.9, 0.4, '#2f7d4a', '#fffdf5', 110, { p: [0, 2.72, -6.4] });
  g.w = [-1, 1].map(s => { const w = group(g, [s * 1.0, 0, 0]); part(w, G.box(4, 2.5, 11), SOUP, { p: [s * 2.02, 1.25, -1.6], line: 1.1 }); part(w, G.cap(0.24, 10.6, 10), 0xeebb70, { p: [s * 0.12, 2.5, -1.6], r: [PI / 2, 0, 0] }); for (let i = 0; i < 12; i++) part(w, G.sphere(0.2, 9), 0xfff0c8, { p: [s * (0.0 + (i % 2) * 0.1), 2.62 + (i % 3) * 0.05, 3.2 - i * 0.85], line: 0.7 });
    for (let i = 0; i < 10; i++) { const y = 0.45 + (i * 0.73) % 1.7, z = 2.9 - i * 0.9, k = (i + (s > 0 ? 1 : 0)) % 4; if (k === 0) { part(w, G.cyl(0.3, 0.3, 0.1, 12), WHITE, { p: [0, y, z], r: [0, 0, PI / 2] }); part(w, G.torus(0.15, 0.035, 5, 14), PINK, { p: [-s * 0.06, y, z], r: [0, PI / 2, 0], line: 0 }); } else if (k === 1) { part(w, G.cyl(0.34, 0.34, 0.09, 14), MEAT, { p: [0, y, z], r: [0, 0, PI / 2] }); part(w, G.torus(0.2, 0.045, 5, 14), FAT, { p: [-s * 0.055, y, z], r: [0, PI / 2, 0], line: 0 }); } else if (k === 2) for (let j = 0; j < 4; j++) part(w, G.torus(0.22 + j * 0.05, 0.03, 4.4, 14), j % 2 ? NOOD : NOOD2, { p: [-s * 0.02, y, z], r: [0, PI / 2, j], line: 0.6 }); else for (let j = 0; j < 5; j++) part(w, G.torus(0.07, 0.028, 6.3, 12), 0x7fd05a, { p: [-s * 0.02, y + Math.sin(j * 2.3) * 0.25, z + Math.cos(j * 2.3) * 0.25], r: [0, PI / 2, 0], line: 0.5 }); } return bake(w); });
  g.visible = false; return g;
}
/** 大きなはし（ぶっ飛びで、かき回す） */
const bigStick = () => { const g = group(null); for (const s of [-1, 1]) part(g, G.cyl(0.035, 0.02, 2.0, 8), 0xc8302a, { p: [s * 0.06, -0.7, 0] }); return bake(g); };

// ================================================================ 組み立て
export function build(root) {
  C.self.fold?.removeFromParent(); const keep = { ...M }; J.build(root); japanese(root); japanese(M.slip); japanese(M.tomo.root);
  E.critic = makeCritic(); addDoll(E.critic, root); E.critic.root.visible = false; E.critic.legs.forEach(l => bake(l)); M.all.push(E.critic);
  E.wig = wig(); E.sea = sea(); root.add(E.sea); E.spoon = bigSpoon();
  const p = E.pork = group(M.shop.g); p.h = [-1, 1].map(s => { const h = halfPork(s); p.add(h); return h; }); p.r = Array.from({ length: 6 }, (_, i) => { const r = group(p, [0, -0.8 + i * 0.32, 0]); part(r, G.torus(0.475, 0.026, 6.3, 22), 0xfff0c8, { r: [PI / 2, 0, 0], line: 0.7 }); return bake(r); }); p.hook = group(p); part(p.hook, G.cyl(0.02, 0.02, 0.62, 6), 0xfff0c8, { p: [0, 1.3, 0] }); part(p.hook, G.torus(0.07, 0.02, 5, 12), STEEL, { p: [0, 1.62, 0] }); bake(p.hook); p.visible = false;
  E.rack = rack(); M.shop.g.add(E.rack); E.rack.visible = false;
  E.uzu = bowl(2.9); M.street.g.add(E.uzu); E.uzu.visible = false; E.foam = group(E.uzu, [0, 0.182, 0]); for (let i = 0; i < 5; i++) part(E.foam, G.torus(0.05 + i * 0.043, 0.008, 4.2, 16), i % 2 ? PINK : 0xfff3d6, { r: [PI / 2, 0, i * 1.2], line: 0 }); bake(E.foam);
  E.hashi = [bigStick(), bigStick()]; mine = { ...M }; if (keep.shop) { other = keep; }
}
export function reset() {
  J.reset(); C.self.arms.forEach(a => { a.sh.visible = true; }); if (C.self.fold) C.self.fold.visible = false; E.wig.removeFromParent(); E.spoon.removeFromParent(); E.hashi.forEach(h => h.removeFromParent()); E.sea.visible = E.rack.visible = E.pork.visible = E.uzu.visible = false; closePork();
  M.shop.g.position.set(0, 0, 0); C.star.visible = false;
}
const closePork = () => { const p = E.pork; p.h.forEach(h => { h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); h.visible = true; }); p.r.forEach(r => { r.visible = true; }); p.hook.visible = true; p.rotation.set(0, 0, 0); };
/** 場所の人を、いつもの所へ */
export function seat(k) { J.seat(k); }

// ================================================================ 講師の登場
const sen = () => C.sen, FLAT = { lx: 0.05, rx: 0.05, le: 0, re: 0, lz: -0.05, rz: 0.05, lk: 0, rk: 0, bow: 0, hide: 1 };
const S = J.SPOTS;
export const SPOTS = {
  券売機の食券: S.Ticket, 看板のどんぶり: S.Signboard, 製めん機: S.Mill, 換気ダクト: S.Duct, 冷蔵庫: S.Fridge, 出前の自転車: S.Bike,
  // 天井のレールを、つるしチャーシューがすべってくる。ひもがほどけて、まっぷたつ。中から講師
  つるしチャーシュー: { place: 'shop', async in() {
    const p = E.pork, X = -0.1, Z = -1.4, Y = 1.42, d = full([X, 0.3, Z], 1, [0, 0, 0], FLAT); d.root.visible = false; closePork(); p.visible = true; p.position.set(2.6, Y, Z); M.chef.root.position.set(-0.95, 0.16, -1.7); M.chef.look = view.pos; glide([0, 1.78, 2.1], [0, 1.45, -1.3], 0.3).catch(() => {});
    audio.play('slide'); await tween(0.5, k => { p.position.x = 2.6 + (X - 2.6) * k; p.rotation.z = 0.3 * Math.sin(k * PI * 0.9); }, ease.out); audio.play('step'); shake(0.6); await tween(0.2, k => { p.rotation.z = -0.22 * Math.sin(k * PI); });
    let n = 5; audio.play('whoosh', { length: 0.5 }); await tween(0.5, k => { p.rotation.y = k * k * 25.13; const q = 5 - Math.floor(k * 6.01); while (n > q && n >= 0) { p.r[n].visible = false; audio.play('tick'); debris([X, Y - 0.8 + n * 0.32, Z + 0.4], 4, 2, [0xfff0c8], 0.3); n--; } }, ease.lin);
    p.rotation.y = 0; p.hook.visible = false; audio.play('boing'); audio.play('crash', { volume: 0.5 }); shake(1.1); flash('#ffe0c8', 0.6); d.root.visible = true; d.set({ lz: -1.5, rz: 1.5 }); puff([X, 1.6, Z + 0.5], 8, 0.9);
    await tween(0.24, k => { p.h.forEach((h, i) => { const s = i ? 1 : -1; h.position.set(s * 0.78 * k, 0, -0.1 * k); h.rotation.set(0, -s * 0.75 * k, -s * 0.16 * k); }); d.root.rotation.y = 6.283 * (1 - k); d.root.scale.setScalar(1 + 0.1 * k); }, ease.out); M.chef.root.position.x = -1.25; d.root.rotation.y = 0; d.rest(); d.set(STAND); pop(d); land(); return d;
  }, async out() {
    const p = E.pork, d = sen(); d.stick.visible = false; d.set(FLAT); audio.play('whoosh'); await tween(0.16, k => p.h.forEach((h, i) => { const s = i ? 1 : -1; h.position.set(s * 0.78 * (1 - k), 0, -0.1 * (1 - k)); h.rotation.set(0, -s * 0.75 * (1 - k), -s * 0.16 * (1 - k)); }), ease.in); audio.play('clap'); d.root.visible = false; p.r.forEach(r => { r.visible = true; }); p.hook.visible = true; audio.play('slide'); await tween(0.32, k => { p.position.x = -0.1 + 2.7 * k; p.rotation.z = -0.25 * k; }, ease.in); p.visible = false; M.chef.root.position.set(0, 0.16, -1.62);
  }, stop() { E.pork.visible = false; } },
  // めんを干す竿が、ごろごろ来る。めんの のれんを かき分け、めんの束を頭にかぶって
  めんの竿: { place: 'shop', async in() {
    const r = E.rack, X = -0.15, d = full([X, 0.26, -2.02], 1.02, [0, 0, 0], { ...FLAT, lx: -1.5, rx: -1.5, lz: 0.35, rz: -0.35 }); d.root.visible = false; r.visible = true; r.position.set(-2.9, 0.1, -1.72); r.c.forEach(c => { c.scale.set(1, 1, 1); c.rotation.set(0, 0, 0); }); M.chef.root.position.set(0.98, 0.16, -1.45); if (M.judge) M.chef.root.position.x = -1.05; glide([0, 1.78, 2.1], [0, 1.45, -1.3], 0.3).catch(() => {});
    audio.play('slide'); for (let i = 0; i < 6; i++) audio.play('tick', { delay: i * 0.08 }); await tween(0.5, k => { r.position.x = -2.9 + (X + 2.9) * k; r.c.forEach(c => { c.rotation.z = -0.25 * Math.sin(k * PI); }); }, ease.out); audio.play('step'); shake(0.5); await tween(0.2, k => r.c.forEach((c, i) => { c.rotation.x = Math.sin(k * PI * 2) * (i ? 0.14 : -0.14); })); await wait(0.12);
    d.root.visible = true; audio.play('fusumaBang', { volume: 0.7 }); d.set({ lz: -1.3, rz: 1.3 }); await tween(0.2, k => r.c.forEach(c => { c.scale.x = 1 - 0.74 * k; }), ease.back); d.head.add(E.wig); E.wig.position.set(0, 0.03, 0); E.wig.scale.setScalar(1); audio.play('boing', { volume: 0.6 }); d.set({ bow: 0.5 }); audio.play('whoosh');
    await jump(d.root, [X, 0.3, -1.28], 0.26, 0.05); d.set({ bow: -0.12 }); debris([X, 1.9, -1.0], 8, 3, [NOOD, NOOD2], 0.35); await tween(0.2, k => { E.wig.rotation.z = Math.sin(k * PI * 2) * 0.16; }); E.wig.rotation.z = 0; d.rest(); d.set(STAND); d.root.scale.setScalar(1.08); pop(d); land(); return d;
  }, async out() {
    const r = E.rack, d = sen(); d.stick.visible = false; d.set({ ...FLAT, bow: 0.5 }); audio.play('whoosh'); await jump(d.root, [-0.15, 0.26, -2.02], 0.2, 0.05); await tween(0.1, k => r.c.forEach(c => { c.scale.x = 0.26 + 0.74 * k; })); d.root.visible = false; E.wig.removeFromParent(); audio.play('slide'); await tween(0.3, k => { r.position.x = -0.15 - 2.75 * k; }, ease.in); r.visible = false; M.chef.root.position.set(0, 0.16, -1.62);
  }, stop() { E.rack.visible = false; E.wig.removeFromParent(); } },
};

// ================================================================ ぶっ飛ぶ
export const BLASTS = {
  湯切り: () => { swapIn(); return dub(J.BLAST.Strainer); },
  えんとつ: () => { swapIn(); return dub(J.BLAST.Chimney); },
  // 看板のどんぶりが落ちてきて、店主と講師が、巨大なはしでかき回す。うずになって、なるとのように発射
  async どんぶりのうず() {
    swapIn(); reset(); only('street'); lights('dusk'); seat('street'); flash('#fff', 1); M.tomo.root.visible = false; M.street.q.forEach((e, i) => { e.visible = i < 4; e.position.set((i % 2 ? 1 : -1) * (1.5 + (i >> 1) * 0.1), 0, -0.1 - (i >> 1) * 0.35); e.rotation.set(0, (i % 2 ? -1 : 1) * 0.6, 0); }); M.street.big.visible = false;
    const u = E.uzu, d = C.self, X = 0.1, Z = 1.0; d.root.visible = true; d.root.scale.setScalar(1); d.root.rotation.set(0, 0, 0); d.root.position.set(X, 0, Z); d.mood = 'shock'; d.snappy = 28; d.look = null; d.rest(); d.set({ bow: 0, lk: 0, rk: 0 }, true); const c = put(M.chef, X - 1.35, 0, Z - 0.25, 1.25), s = full([X + 1.35, 0, Z - 0.25], 1.05, [0, -1.25, 0], { hide: 1 }); s.mood = 'angry'; cut([0.1, 2.35, 4.9], [0.1, 1.25, 0.6]); audio.bgm('doom');
    u.visible = true; u.scale.setScalar(2.9); u.rotation.set(0, 0, 0); u.top.rotation.y = 0; E.foam.visible = false; u.position.set(0.95, 3.4, -0.4); d.look = u; await wait(0.25); audio.play('step'); await jump(u, [X, 0, Z], 0.38, 0.9); audio.play('crash'); shake(1.5); puff([X, 0.4, Z + 0.7], 9, 1.4); debris([X, 0.9, Z + 0.3], 10, 5, [SOUP, NOOD, WHITE], 0.4); d.look = null; d.root.scale.setScalar(0.92); d.root.position.y = 0.28; u.top.visible = true; await wait(0.2); say(d, '……お湯かげんは、いいです'); await wait(0.9); hush();
    const H = E.hashi; [[c, 1], [s, 0]].forEach(([q, a], i) => { q.arms[a].hand.add(H[i]); H[i].position.set(0, 0, 0); H[i].rotation.set(0.95, 0, 0); H[i].scale.setScalar(0.85); q.snappy = 30; q.look = d.head; }); say(M.chef, 'よく まぜて お召し上がり ください'); E.foam.visible = true; let a = 0, w = 1.5, step = 0;
    const off = onFrame(dt => { a += w * dt; w = Math.min(26, w + dt * 11); u.top.rotation.y = -a; E.foam.rotation.y = -a * 1.3; const r = 0.3 + Math.min(0.12, w * 0.005); d.root.position.set(X + Math.cos(a) * r, 0.28 + w * 0.012, Z + Math.sin(a) * r); d.root.rotation.set(0, -a * 1.6, Math.min(0.5, w * 0.02) * Math.cos(a)); for (const [q, k] of [[c, 1], [s, 0]]) q.set({ [k ? 'rx' : 'lx']: -1.45 + Math.sin(a + k) * 0.22, [k ? 'rz' : 'lz']: Math.cos(a + k) * 0.25, [k ? 're' : 'le']: 0 }); if (a > step) { step += 3.14; audio.play('whoosh', { length: 0.25, volume: 0.4 }); if (w > 12) debris([X, 0.8, Z + 0.2], 5, 3.5, [SOUP, NOOD, PINK], 0.28); } if (w > 9) shake(0.3); });
    d.set({ lx: -1.6, rx: -1.6, lz: -1.4, rz: 1.4, le: 0, re: 0 }); try { await wait(1.1); hush(); await wait(0.8); say(d, '目が、なるとに〜〜！'); await wait(0.75); } finally { off(); }
    hush(); audio.play('launch'); audio.play('boing'); shake(1.6); flash('#fff', 0.8); debris([X, 1.0, Z], 12, 8, [SOUP, NOOD, PINK, WHITE], 0.6); puff([X, 0.9, Z + 0.4], 10, 1.8); u.top.visible = false; for (const q of [c, s]) q.look = d.head; await flyStar([X, 0.8, Z - 0.1], [-1.4, 13, -25], { arc: 3.4, sec: 2.1, big: 1.5 }); H.forEach(h => h.removeFromParent()); s.root.visible = false;
  },
};
export { M, HOME, boss };
