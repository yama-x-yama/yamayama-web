// 義実家に足した物（2026-12-29）：和室の前のろうか、自分の部屋、おじさん、小物。もとの場所は js/house.js、家族と講師は js/world.js
import { THREE, G, part, group, flat, toon, bake, canvasTex } from './toon.js';
import * as P from './people.js';
import { addDoll, glide, move, tween, wait, ease, shake } from './core.js';
import { audio } from './audio.js';
import { W, full, jump, pop, land, puff, DIVE, STAND } from './world.js';

const WOOD = 0x9a5b32, DARK = 0x5f3820, WALL = 0xe2cf9b;
const text = (s, w, h, px, bg, fg, edge = '#1a1410') => canvasTex(w, h, (c, a, b) => { c.fillStyle = bg; c.fillRect(0, 0, a, b); c.strokeStyle = edge; c.lineWidth = 8; c.strokeRect(0, 0, a, b); c.fillStyle = fg; c.font = `${px}px "Dela", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; s.split('\n').forEach((l, i, L) => c.fillText(l, a / 2, b / 2 + (i - (L.length - 1) / 2) * px * 1.15 + 3)); });
export const HOME2 = { roka: [[0.35, 1.62, 5.75], [0.3, 0.42, 3.4]], home: [[0, 1.3, 2.5], [0, 0.78, -0.9]] };

/** スリッパ1つ（つま先が -z） */
function slipper(parent) { const g = group(parent); part(g, G.round(0.13, 0.32, 0.03, 0.06), 0xf2e2c4, { p: [0, 0.016, 0], r: [-Math.PI / 2, 0, 0] }); part(g, G.dome(0.08, 16, 0.5), 0xd8486a, { p: [0, 0.02, -0.07], s: [0.92, 0.85, 1.15] }); return g; }

export function buildMore() {
  // ---- 和室の前の、ろうか（居間の手前。スリッパの問題の時だけ出す）
  const k = W.roka = group(W.liv.g), st = group(k); k.visible = false;
  part(st, G.box(7.2, 0.05, 2.9), 0xc98a52, { p: [0, 0, 5.1] }); for (let i = 0; i < 8; i++) part(st, G.box(7.2, 0.006, 0.014), 0x7a4c2a, { p: [0, 0.028, 3.95 + i * 0.32], line: 0 });
  part(st, G.box(7.2, 0.075, 0.13), DARK, { p: [0, 0, 3.62] }); part(st, G.box(7.2, 0.9, 0.09), WALL, { p: [0, 2.6, 3.62] }); part(st, G.box(7.2, 0.1, 0.13), DARK, { p: [0, 2.12, 3.62] });
  for (const x of [-0.75, 1.4]) part(st, G.box(0.12, 2.1, 0.13), DARK, { p: [x, 1.06, 3.625] });
  for (const x of [-1.8, 2.45]) { part(st, G.box(1.98, 2.05, 0.03), 0xfff6df, { p: [x, 1.06, 3.6] }); for (let i = -3; i <= 3; i++) part(st, G.box(0.028, 2.04, 0.03), DARK, { p: [x + i * 0.28, 1.06, 3.63], line: 0.3 }); for (let i = -3; i <= 3; i++) part(st, G.box(1.96, 0.028, 0.026), DARK, { p: [x, 1.06 + i * 0.29, 3.632], line: 0.3 }); }
  bake(st); W.slip = [-1, 1].map(() => slipper(k));
  // 畳に付く足あと
  W.prints = Array.from({ length: 8 }, (_, i) => { const m = part(W.liv.g, G.sphere(0.075, 10), 0x4a3a30, { p: [0.42 + (i % 2 ? 0.1 : -0.1), 0.012, 3.1 - i * 0.24], s: [0.72, 0.05, 1.5], flat: true, line: 0 }); m.visible = false; return m; });
  // ---- 年始のあいさつに来た、おじさん
  W.uncle = P.doll({ top: 0x35618f, bottom: 0x4b4038, hair: P.hair.short, hairColor: 0x5a4a40, extra: d => { for (const s of [-1, 1]) part(d.head, G.sphere(0.055), 0x5a4a40, { p: [s * 0.05, -0.085, 0.262], s: [1.3, 0.5, 0.5], r: [0, 0, s * -0.25], line: 0.5 }); part(d.body, G.box(0.09, 0.3, 0.02), 0xe8b52e, { p: [0, 0.35, 0.215], r: [-0.12, 0, 0], line: 0.5 }); } });
  addDoll(W.uncle, W.liv.g); W.uncle.root.visible = false;
  // ---- 冷蔵のプリンの箱と、プリン
  const pu = W.pudding = group(null); part(pu, G.box(0.26, 0.2, 0.16), 0xbfe6f5); part(pu, new THREE.PlaneGeometry(0.2, 0.12), flat(0xffffff, { map: text('要冷蔵', 200, 120, 56, '#2f6fd0', '#ffffff') }), { p: [0, 0, 0.082], line: 0 }); part(pu, G.torus(0.05, 0.008, Math.PI, 12), 0x2f6fd0, { p: [0, 0.1, 0], line: 0.4 });
  W.purin = (s = 1) => { const g = group(null); g.scale.setScalar(s); part(g, G.cyl(0.1, 0.14, 0.16, 20), 0xffd25a, { p: [0, 0.08, 0] }); part(g, G.cyl(0.103, 0.108, 0.03, 20), 0x7a3b12, { p: [0, 0.165, 0], line: 0.6 }); return g; };
  // ---- 手みやげのおまんじゅう
  const m = W.manju = group(W.liv.g, [0, W.liv.TABLE_Y, 0.2]); part(m, G.cyl(0.25, 0.17, 0.035, 24), 0x3b2a6b, { p: [0, 0.018, 0] }); W.buns = [[-0.11, 0.05], [0.1, 0.07], [0, -0.09], [0, 0.02]].map(([x, z], i) => part(m, G.sphere(0.075, 14), i % 2 ? 0xf6a8bd : 0xfffdf5, { p: [x, i === 3 ? 0.15 : 0.075, z], s: [1.1, 0.75, 1.1] })); m.visible = false;
  W.tag = part(W.liv.g, new THREE.PlaneGeometry(1.0, 0.5), flat(0xffffff, { map: text('3,240円', 400, 200, 68, '#ffe14a', '#e3122d') }), { line: 0 }); part(W.tag, G.box(1.06, 0.56, 0.03), 0xe3122d, { p: [0, 0, -0.02] }); W.tag.visible = false;
  // ---- 角の電柱（帰り道の時だけ）
  const pole = W.pole = group(W.ext.g, [1.25, 0, 8.6]); part(pole, G.cyl(0.13, 0.15, 5, 16), 0x9a9a98, { p: [0, 2.5, 0] }); for (let i = 0; i < 5; i++) part(pole, G.cyl(0.157, 0.157, 0.1, 16), i % 2 ? 0x2a2422 : 0xf2c230, { p: [0, 0.55 + i * 0.1, 0], line: 0.3 }); pole.visible = false;
  // ---- 自分の部屋
  const g = group(null), r = W.home = { g }, s = group(g);
  part(g, new THREE.PlaneGeometry(6, 6), toon(0xd9a066), { p: [0, 0, 0.4], r: [-Math.PI / 2, 0, 0], line: 0 }); for (let i = 0; i < 12; i++) part(s, G.box(6, 0.004, 0.012), 0xa87542, { p: [0, 0.004, -2.4 + i * 0.5], line: 0 });
  part(g, new THREE.PlaneGeometry(6, 6), toon(0xf3ead8), { p: [0, 2.75, 0.4], r: [Math.PI / 2, 0, 0], line: 0 });
  // 奥の壁（押し入れ・窓・ドアの所をあける）
  const B = -2.5, wall = 0xcfe0da; for (const [x, y, w, h] of [[0, 2.42, 6, 0.7], [-2.5, 1.03, 1.1, 2.08], [-0.35, 1.03, 0.3, 2.08], [0.2, 0.45, 0.8, 0.92], [0.75, 1.03, 0.3, 2.08], [2.42, 1.03, 1.2, 2.08]]) part(s, G.box(w, h, 0.1), wall, { p: [x, y, B], line: 0 });
  for (const x of [-3, 3]) part(s, G.box(0.1, 2.8, 6), wall, { p: [x, 1.4, 0.4] }); part(s, G.box(6, 0.1, 0.04), 0xffffff, { p: [0, 0.05, B + 0.07], line: 0.4 });
  // 押し入れ
  for (const x of [-1.98, -0.47]) part(s, G.box(0.08, 2.1, 0.16), WOOD, { p: [x, 1.05, B + 0.02] }); part(s, G.box(1.6, 0.08, 0.16), WOOD, { p: [-1.22, 2.1, B + 0.02] });
  part(s, G.box(1.5, 2.1, 0.05), 0x5b4636, { p: [-1.22, 1.05, B - 0.95] }); for (const x of [-1.98, -0.47]) part(s, G.box(0.05, 2.1, 0.9), 0x6b5341, { p: [x, 1.05, B - 0.5] }); part(s, G.box(1.5, 0.06, 0.8), 0x8a6a4e, { p: [-1.22, 0.85, B - 0.52] }); part(s, G.box(1.5, 0.05, 0.9), 0x5b4636, { p: [-1.22, 0, B - 0.5] });
  for (let i = 0; i < 2; i++) part(s, G.round(1.2, 0.6, 0.22, 0.1), [0x7fb0d8, 0xf6b8c4][i], { p: [-1.22, 0.15 + i * 0.24, B - 0.5], r: [-Math.PI / 2, 0, 0] });
  r.fus = [-1.58, -0.86].map((x, i) => { const f = group(g, [x, 1.05, B + 0.03 + i * 0.05]); part(f, G.box(0.76, 2.02, 0.035), 0xf6efdc); part(f, G.cyl(0.045, 0.045, 0.02, 14), 0x2a2422, { p: [i ? -0.28 : 0.28, 0, 0.02], r: [Math.PI / 2, 0, 0], line: 0.5 }); return f; });
  // 窓：夜の町と、春
  const city = canvasTex(320, 400, (c, w, h) => { c.fillStyle = '#1b2150'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(230, 80, 30, 0, 7); c.fill(); for (let i = 0; i < 5; i++) { const y = 170 + (i * 53) % 90; c.fillStyle = i % 2 ? '#2c3568' : '#38427c'; c.fillRect(i * 66 - 6, y, 72, h); c.fillStyle = '#ffd76a'; for (let j = 0; j < 8; j++) if ((i + j * 3) % 4) c.fillRect(i * 66 + 6 + (j % 2) * 28, y + 16 + (j >> 1) * 40, 16, 20); } });
  const haru = canvasTex(320, 400, (c, w, h) => { c.fillStyle = '#a7def0'; c.fillRect(0, 0, w, h); c.fillStyle = '#6d4a33'; c.fillRect(140, 180, 34, 220); c.fillStyle = '#f9b6cd'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(60 + (i % 3) * 100, 80 + (i / 3 | 0) * 70, 66, 0, 7); c.fill(); } });
  r.win = [city, haru].map((t, i) => part(g, new THREE.PlaneGeometry(0.82, 1.16), flat(0xffffff, { map: t }), { p: [0.2, 1.49, B - 0.03], line: 0 }));
  for (const [x, y, w, h] of [[0.2, 0.91, 0.94, 0.07], [0.2, 2.07, 0.94, 0.07], [-0.23, 1.49, 0.07, 1.2], [0.63, 1.49, 0.07, 1.2], [0.2, 1.49, 0.05, 1.16]]) part(s, G.box(w, h, 0.09), 0xffffff, { p: [x, y, B + 0.04], line: 0.5 });
  // ドア（むこうは、げんかん）
  part(s, G.box(1.1, 2.1, 0.05), 0x3b3430, { p: [1.36, 1.05, B - 0.6] }); for (const x of [0.88, 1.84]) part(s, G.box(0.08, 2.1, 0.14), 0xffffff, { p: [x, 1.05, B + 0.02] }); part(s, G.box(1.04, 0.08, 0.14), 0xffffff, { p: [1.36, 2.1, B + 0.02] });
  r.door = group(g, [0.93, 1.03, B + 0.03]); part(r.door, G.box(0.86, 2.02, 0.05), 0xb87845, { p: [0.43, 0, 0] }); part(r.door, G.sphere(0.04), 0xf2c230, { p: [0.76, -0.05, 0.05] });
  // こたつ
  const kt = r.kotatsu = group(g, [0, 0, -0.95]); const kb = group(kt, [0, 0, 0.5]); part(kb, G.round(1.45, 1.15, 0.3, 0.2), 0xd8564a, { p: [0, 0.16, 0], r: [-Math.PI / 2, 0, 0] }); part(kb, G.round(1.12, 0.86, 0.06, 0.06), 0x9a5b32, { p: [0, 0.36, 0], r: [-Math.PI / 2, 0, 0] }); part(kb, G.lathe([[0, 0], [0.06, 0], [0.15, 0.08], [0.14, 0.08], [0, 0.03]]), 0x8a5a34, { p: [-0.22, 0.39, 0] }); for (const [x, y, z] of [[-0.28, 0.46, 0.03], [-0.17, 0.46, 0.03], [-0.22, 0.46, -0.06], [-0.22, 0.54, 0]]) part(kb, G.sphere(0.06, 12), 0xff9a1f, { p: [x, y, z], s: [1, 0.85, 1] }); bake(kb);
  bake(s); r.mate = P.makePartner(); addDoll(r.mate, g, [-0.86, 0, -0.75], 0.75);
  W.petals = Array.from({ length: 16 }, () => { const q = part(g, G.sphere(0.035, 8), 0xf9a8c4, { s: [1.3, 0.3, 0.9], line: 0.4 }); q.visible = false; return q; });
  resetMore(); return g;
}
export function resetMore() {
  const w = W, r = w.home; w.roka.visible = w.uncle.root.visible = w.manju.visible = w.tag.visible = w.pole.visible = false; for (const o of [...w.prints, ...w.petals]) o.visible = false;
  w.slip.forEach((o, i) => { o.visible = true; w.roka.add(o); o.position.set(0.3 + (i ? 0.09 : -0.09), 0.026, 4.25); o.rotation.set(0, 0, 0); });
  w.buns.forEach((b, i) => { b.visible = true; b.position.set(...[[-0.11, 0.075, 0.05], [0.1, 0.075, 0.07], [0, 0.075, -0.09], [0, 0.15, 0.02]][i]); });
  r.win[0].visible = true; r.win[1].visible = false; r.door.rotation.y = 0; r.kotatsu.rotation.x = 0; r.fus[0].position.x = -1.58; r.fus[1].position.x = -0.86;
  r.mate.mood = 'calm'; r.mate.look = null; r.mate.set({ bow: 0 });
}
/** 家族を、いつもの座布団へもどす */
export const seats = () => W.fam.forEach((d, i) => { d.root.visible = true; d.root.position.set(W.xs[i], 0.11, -1.0); d.root.rotation.set(0, 0, 0); d.rest(); d.set({ bow: 0, tilt: 0, nod: 0 }); });

// ================================================================ 自分の部屋での、講師の登場
export const SPOTS2 = {
  // こたつの中にいた。こたつごと、ふたのように持ち上げて立つ
  こたつ: { place: 'home', async in() { const K = W.home.kotatsu, d = full([0, -2.1, -0.5], 1.1, [0, 0, 0], { lx: -2.5, rx: -2.5, le: -0.3, re: -0.3, hide: 1 }); glide([0, 1.45, 2.6], [0, 1.0, -0.6], 0.3); await wait(0.2); for (let i = 0; i < 2; i++) { audio.play('step'); shake(0.4); await tween(0.12, k => { K.rotation.x = -0.14 * Math.sin(k * Math.PI); }); } audio.play('fusumaBang'); shake(0.9); pop(d); move(K, { r: [-1.35, 0, 0] }, 0.2, ease.out).catch(() => {}); puff([0, 0.5, 0], 7, 1); await move(d.root, { p: [0, 0, -0.35] }, 0.24, ease.back); d.rest(); land(); return d; }, async out() { const K = W.home.kotatsu; audio.play('whoosh'); await move(W.sen.root, { p: [0, -2.1, -0.5] }, 0.18, ease.in); await move(K, { r: [0, 0, 0] }, 0.15, ease.in); audio.play('step'); } },
  // 押し入れの上の段で寝ていて、戸をあけて飛びおりる
  押し入れ: { place: 'home', async in() { const F = W.home.fus, d = full([-1.2, 0.9, -3.05], 0.92, [0, 0, 0], { bow: 0.25, lx: -0.6, rx: -0.6, le: -0.8, re: -0.8, lk: -1.4, rk: -1.4 }); d.root.position.set(-1.2, 0.2, -3.15); glide([0.75, 1.5, 1.7], [-0.6, 1.2, -2.2], 0.35); await wait(0.25); audio.play('doorSlide'); await move(F[0], { p: [-0.86, 1.05, F[0].position.z] }, 0.2, ease.out); audio.play('fusumaBang'); shake(0.7); await wait(0.15); audio.play('boing'); d.set(DIVE); await jump(d.root, [-0.4, 0, -1.65], 0.32, 0.45, [0, 0.35, 0]); d.set(STAND); d.rest(); land(); puff([-0.4, 0.6, -1.4], 6, 0.8); return d; }, async out() { const F = W.home.fus, d = W.sen; audio.play('whoosh'); d.set({ bow: 0.25, lk: -1.4, rk: -1.4 }); await jump(d.root, [-1.2, 0.2, -3.15], 0.28, 0.3); await move(F[0], { p: [-1.58, 1.05, F[0].position.z] }, 0.2, ease.in); audio.play('step'); } },
};
