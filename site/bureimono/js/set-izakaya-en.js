// IZAKAYA（英語）の世界：日本語の飲み会（set-nomikai.js）の居酒屋をそのまま使い、回るメニュー札・配ぜんロボット・よその店の店員などを足す
// set-nomikai.js は、作った物を M という1つの入れ物に入れる。2つのステージでまざらないよう、
// 英語版で遊ぶ間だけ M の中身を英語版の物に入れかえ（swapIn）、終わったら日本語版の物にもどす（swapOut）。set-sushi-en.js と同じやり方
import { THREE, G, part, group, flat, bake } from './toon.js';
import { cut, glide, move, tween, wait, ease, shake, addDoll } from './core.js';
import { audio } from './audio.js';
import { flash, say, hush } from './ui.js';
import { C, full, jump, pop, land, STAND, puff, debris, flyStar, only } from './stage.js';
import * as J from './set-nomikai.js';
import { M, HOME, textTex, board, mug, base } from './set-nomikai.js';

/** 英語版だけの物 */
export const E = {};
export const PL = { mae: 'mae', zashiki: 'za', genkan: 'gen' };
let mine = null, jp = null;
export const swapIn = () => { if (mine && (M.za !== mine.za || M.tidy !== mine.tidy)) { jp = { ...M }; Object.assign(M, mine); } };
export const swapOut = () => { if (jp) Object.assign(M, jp); };
export const world = k => mine[PL[k]].g;
const PI = Math.PI, WOOD = 0x9a6238, DARK = 0x4a2f20;

// ================================================================ 小物
/** よその店の店員（動かない置き物。手に中ジョッキ） */
export function waiter(i) {
  const g = group(null), col = [0x2b3f78, 0xb8202c, 0x3f8f5a, 0x7a3fa0, 0xe8752c][i % 5], skin = [0xf3c49a, 0xc98a5e, 0xf0b48a, 0x9a6238][i % 4], hr = [0x2b211c, 0x8a4a2a, 0x1d1a20][i % 3];
  for (const s of [-1, 1]) { part(g, G.cap(0.095, 0.42), 0x2a2c34, { p: [s * 0.13, 0.36, 0] }); part(g, G.sphere(0.12, 10), 0xffffff, { p: [s * 0.13, 0.06, 0.06], s: [0.9, 0.55, 1.45] }); }
  part(g, G.lathe([[0, 0.66], [0.25, 0.66], [0.285, 0.78], [0.265, 1.0], [0.2, 1.18], [0, 1.27]]), col); part(g, G.box(0.42, 0.34, 0.03), 0xfffdf5, { p: [0, 0.74, 0.26] }); part(g, G.sphere(0.27, 18), skin, { p: [0, 1.53, 0] }); part(g, G.dome(0.29, 18, 0.5), hr, { p: [0, 1.57, -0.03], r: [-0.4, 0, 0] }); part(g, G.torus(0.274, 0.03, 6.3, 20), 0xffffff, { p: [0, 1.66, -0.01], r: [PI / 2 - 0.12, 0, 0] });
  for (const s of [-1, 1]) { part(g, G.sphere(0.066, 12), 0xffffff, { p: [s * 0.1, 1.57, 0.225], s: [1, 1, 0.5], line: 0.7 }); part(g, G.sphere(0.026, 8), 0x120d0a, { p: [s * 0.1, 1.57, 0.258], line: 0 }); }
  part(g, G.sphere(0.085, 12), 0x5a1216, { p: [0, 1.39, 0.225], s: [1.2, 1, 0.4], line: 0.7 });
  const u = i % 2 ? 1 : -1; part(g, G.cap(0.075, 0.36, 8), col, { p: [u * 0.36, 1.3, 0.05], r: [0, 0, u * -0.6] }); part(g, G.sphere(0.085, 10), skin, { p: [u * 0.5, 1.54, 0.05] }); mug(g, [u * 0.5, 1.58, 0.08], 0xffb92e, 1, true, 1.5, 1); part(g, G.cap(0.07, 0.36, 8), col, { p: [u * -0.31, 0.98, 0.04], r: [0, 0, u * -0.3] });
  return bake(g);
}
/** 回るメニュー札（まん中のたての軸で回る、かくしとびら。うら側に、立てる台がある） */
function menuDoor() {
  part(M.za.g, new THREE.PlaneGeometry(1.3, 2.36), 0x15100d, { p: [2.25, 1.2, 1.15], r: [0, -PI / 2, 0], flat: true, line: 0 });
  const d = E.door = group(M.za.g, [2.22, 1.2, 1.15], [0, -PI / 2, 0]), s = group(d); part(s, G.box(1.24, 2.3, 0.07), DARK); part(s, G.box(1.1, 2.16, 0.02), 0xf7e6bd, { p: [0, 0, -0.045], line: 0.5 }); part(s, G.box(0.8, 0.06, 0.4), WOOD, { p: [0, -1.1, -0.22] }); bake(s);
  board(d, 1.12, 2.18, textTex('MENU\n\nCHICKEN\nMORE\nCHICKEN\nTINY FISH\nTODAY: YOU', 440, 860, '#fffdf4', '#1a1410', 48, { gap: 112, draw: c => { c.fillStyle = '#d8202f'; c.fillRect(0, 0, 440, 170); c.strokeStyle = '#d8202f'; c.lineWidth = 14; c.strokeRect(7, 7, 426, 846); } }), [0, 0, 0.045], [0, 0, 0], null);
}
/** 配ぜんロボット。上に、大きな銀のふた */
function robot() {
  const r = E.bot = group(M.za.g), s = group(r); part(s, G.cyl(0.4, 0.44, 0.16, 22), 0x2f3a5a, { p: [0, 0.1, 0] }); for (const q of [-1, 1]) part(s, G.box(0.06, 0.6, 0.5), 0xf4f6f8, { p: [q * 0.38, 0.42, 0] }); part(s, G.box(0.76, 0.05, 0.56), 0x7fd0f5, { p: [0, 0.34, 0] }); part(s, G.round(0.62, 0.34, 0.08, 0.08), 0x22242c, { p: [0, 0.54, 0.3] }); for (const q of [-1, 1]) part(s, G.cap(0.03, 0.06, 8), 0x7dff9a, { p: [q * 0.14, 0.57, 0.35], line: 0 }); part(s, G.torus(0.06, 0.014, PI, 12), 0x7dff9a, { p: [0, 0.5, 0.35], r: [0, 0, PI], line: 0 }); part(s, G.cyl(0.56, 0.5, 0.06, 26), 0xf4f6f8, { p: [0, 0.75, 0] }); bake(s);
  const l = E.lid = group(r, [0, 0.78, -0.54]); part(l, G.dome(0.54, 24, 0.5), 0xc9d3dc, { p: [0, 0, 0.54], s: [1, 1.25, 1] }); part(l, G.sphere(0.07, 12), 0xf2c230, { p: [0, 0.72, 0.54] }); part(l, G.sphere(0.12, 10), 0xffffff, { p: [-0.24, 0.42, 0.82], s: [0.5, 1, 0.4], line: 0 }); bake(l); r.visible = false;
}

export const seat = J.seat;
export function build(root, tidy) {
  const keep = { ...M }; J.build(root); E.root = root; menuDoor(); robot();
  E.crew = Array.from({ length: 9 }, (_, i) => { const w = waiter(i); root.add(w); w.visible = false; return w; });
  M.tidy = tidy; mine = { ...M }; jp = keep;
}
export function reset() {
  J.reset(); E.door.rotation.y = -PI / 2; E.bot.visible = false; E.lid.rotation.x = 0; E.crew.forEach(w => { w.visible = false; w.rotation.set(0, 0, 0); w.scale.setScalar(1); if (w.parent !== E.root) E.root.add(w); });
  M.all.forEach(d => { if (d.root.parent !== E.root) E.root.add(d.root); }); const z = M.za; z.food.position.set(0, 0, 0); z.nabe.scale.setScalar(1); z.kara2.scale.setScalar(1);
}

// ================================================================ 講師の出てくる所（英語版だけの2つ）
export const SPOTS = {
  ...J.SPOTS,
  // 壁の特大メニュー札が、くるくる回る。うらの台に、講師が乗っている（1回通りすぎて、2回目で止まる）
  Menu: { place: 'zashiki', async in() {
    const D = E.door, d = full([2.6, 0.12, 1.15], 1.02, [0, PI / 2, 0], { lx: 0.1, rx: 0.1, lz: -0.9, rz: 0.9, hide: 1 }); d.root.visible = false; for (const k of ['doryo', 'kanji']) M[k].root.visible = false; flash('#1a1410', 1); cut([-1.15, 1.62, 3.0], [1.95, 1.25, 1.1]); audio.play('step'); shake(0.4); await tween(0.2, k => { D.rotation.y = -PI / 2 + Math.sin(k * PI * 2) * 0.08; }); audio.play('whoosh', { length: 0.9 }); d.root.visible = true; let n = 0;
    await tween(0.85, k => { const a = -PI / 2 + k * PI * 3; D.rotation.y = a; d.root.position.set(2.22 - Math.sin(a) * 0.32, 0.12, 1.15 - Math.cos(a) * 0.32); d.root.rotation.y = a + PI; if (k * 3 > n + 0.5) { n++; audio.play('doorSlide', { volume: 0.5 }); shake(0.3); } }, ease.out);
    d.root.rotation.y = -PI / 2; audio.play('fusumaBang'); shake(0.9); for (const q of [0.4, -0.3]) { d.set({ tilt: q }); await wait(0.1); } d.set({ tilt: 0 }); d.rest(); pop(d); await jump(d.root, [1.45, 0, 1.3], 0.2, 0.25, [0, -1.0, 0]); land(); return d;
  }, async out() { const D = E.door, d = C.sen; d.stick.visible = false; await jump(d.root, [1.9, 0.12, 1.15], 0.16, 0.2, [0, -PI / 2, 0]); audio.play('whoosh'); await tween(0.25, k => { const a = PI / 2 + k * PI; D.rotation.y = a; d.root.position.set(2.22 - Math.sin(a) * 0.32, 0.12, 1.15 - Math.cos(a) * 0.32); d.root.rotation.y = a + PI; }); D.rotation.y = -PI / 2; for (const k of ['doryo', 'kanji']) M[k].root.visible = true; flash('#1a1410', 1); cut(...HOME.zashiki); } },
  // 配ぜんロボットが「ご注文の品」を運んでくる。銀のふたの中は、講師
  Robot: { place: 'zashiki', async in() {
    const b = E.bot, d = full([0.15, 0.78, 1.7], 0.95, [0, 0, 0], { lx: -0.5, rx: -0.5, le: -2.0, re: -2.0, hide: 1 }); d.root.visible = false; M.za.myZabu.visible = false; for (const k of ['kacho', 'senpai']) M[k].root.visible = false; b.visible = true; E.lid.rotation.x = 0; b.rotation.set(0, -0.9, 0); flash('#1a1410', 1); cut([0, 1.8, 4.35], [0, 1.2, 1.0]); audio.play('chime');
    await tween(0.55, k => { b.position.set(2.0 - 1.85 * k, 0, 2.9 - 1.2 * k); b.rotation.set(0, -0.9 * (1 - k), Math.sin(k * 26) * 0.02); }, ease.out); b.rotation.set(0, 0, 0); say(() => new THREE.Vector3(0.15, 1.75, 1.7), 'Beep. Your scolding is ready.'); await wait(0.75); hush(); audio.play('boing'); audio.play('fusumaBang'); move(E.lid, { r: [-2.0, 0, 0] }, 0.18, ease.out).catch(() => {}); shake(0.8); puff([0.15, 1.2, 1.9], 8, 1.1);
    d.root.visible = true; d.set({ lx: -2.8, rx: -2.8, le: 0, re: 0, lz: -0.4, rz: 0.4 }); await tween(0.22, k => { d.root.scale.y = 0.4 + 0.55 * k; }, ease.back); await wait(0.1); d.rest(); d.set(STAND); pop(d); land(); return d;
  }, async out() { const b = E.bot, d = C.sen; d.stick.visible = false; audio.play('whoosh'); await tween(0.14, k => { d.root.scale.y = 0.95 - 0.6 * k; }, ease.in); d.root.visible = false; await move(E.lid, { r: [0, 0, 0] }, 0.12, ease.in); audio.play('step'); await tween(0.3, k => { b.position.x = 0.15 - 2.6 * k; b.rotation.y = -1.3 * k; }, ease.in); b.visible = false; M.za.myZabu.visible = true; for (const k of ['kacho', 'senpai']) M[k].root.visible = true; flash('#1a1410', 1); cut(...HOME.zashiki); } },
};

// ================================================================ ぶっ飛ぶ
export const BLAST = {
  ...J.BLAST,
  // 特大ジョッキ5つの「KANPAI!」のまん中にはさまれ、しぼり出されて天井をつきやぶる
  async Kanpai() {
    J.reset(); only('zashiki'); J.seat('mae'); M.za.food.visible = M.za.beer.visible = false; const d = C.self, Z = 1.75, A = [[-0.98, 0.35], [0.98, 0.35], [-0.62, -0.62], [0.62, -0.62], [0, -0.95]], cups = group(M.za.g), K = A.map((a, i) => mug(cups, [0, 0, 0], [0xffb92e, 0x9a4a20, 0xffb92e, 0x5fd06a, 0xffb92e][i], 1, true, 4.2));
    try {
      M.std.forEach((q, i) => { const [x, z] = A[i]; base(q); q.snappy = 24; q.root.position.set(x * 1.3, 0, Z + z * 1.25); q.root.rotation.y = Math.atan2(-x, -z); q.mood = 'happy'; q.look = d.head; q.set({ lx: -1.7, rx: -1.7, le: -0.3, re: -0.3 }, true); q.update(0.001); }); const put = k => K.forEach((m, i) => { const [x, z] = A[i], r = 0.78 - 0.32 * k; m.position.set(x * r, 1.02, Z + z * r + 0.05); }); put(0);
      d.root.visible = true; d.root.position.set(0, 0, Z); d.root.rotation.set(0, 0, 0); d.mood = 'shock'; d.look = null; d.snappy = 28; d.set({ lx: 0, rx: 0, lz: -0.05, rz: 0.05, le: 0, re: 0, lk: 0, rk: 0, bow: 0 }, true); d.update(0.001); cut([0.1, 1.7, 5.0], [0, 1.6, 1.4]); audio.bgm('doom'); say(M.std[4], 'KAAAN...'); for (let i = 0; i < 2; i++) { await tween(0.24, k => put(-0.35 * Math.sin(k * PI))); audio.play('tick'); } await wait(0.12); say(M.std[4], 'PAAAI!!!'); await tween(0.12, k => put(k), ease.in);
      audio.play('glass'); audio.play('crash'); audio.play('clap'); shake(1.5); flash('#fff', 0.7); debris([0, 1.5, Z], 12, 6, [0xffb92e, 0xffffff, 0xffe9a0], 0.4); d.set({ lx: -2.95, rx: -2.95, lz: -0.1, rz: 0.1 }); await tween(0.3, k => { d.root.scale.set(1 - 0.45 * k, 1 + 0.3 * k, 1 - 0.45 * k); d.root.position.x = Math.sin(k * 40) * 0.02; }, ease.lin); await wait(0.15); audio.play('launch'); audio.play('boing'); await tween(0.22, k => { d.root.position.y = 1.7 * k; }, ease.in);
      hush(); audio.play('crash'); shake(1.5); flash('#fff', 0.8); d.root.visible = false; M.za.hole.visible = true; debris([0, 2.7, 1.7], 12, 1, [0x9a7048, DARK, 0xe2c48c], 0.8); M.std.forEach(q => { q.look = M.za.hole; q.mood = 'shock'; }); await wait(0.3); say(M.std[4], 'Cheers!'); M.std[4].mood = 'happy'; await wait(0.6); hush();
    } finally { cups.removeFromParent(); }
    M.all.forEach(q => { q.root.visible = false; }); only('mae'); flash('#fff', 1); cut([1.2, 1.9, 11], [0.3, 4.4, 0]); debris([0, 5.6, 0.2], 12, 6, [0x6a2f2a, 0x84403a, DARK], 1.1); puff([0, 5.6, 0.5], 10, 2.4); await flyStar([0, 5.2, 0.2], [2.4, 17, -15]);
  },
};
