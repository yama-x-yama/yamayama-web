// 義実家の世界：場所、家族、講師、共通の動き
import { THREE, G, part, group, flat, toon } from './toon.js';
import * as H from './house.js';
import * as P from './people.js';
import { S, view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { flash } from './ui.js';
import { C, full, jump, HID, pop, land, DIVE, STAND, run, puff, debris, flyStar, splat, fall, only } from './stage.js';
export * from './stage.js';

export const W = C; // 義実家の物も、共通の物と同じ所に入れる
export function build(root) {
  const w = W;
  w.liv = H.living(); w.ent = H.entrance(); w.ext = H.exterior();
  for (const k of ['liv', 'ent', 'ext']) { root.add(w[k].g); w[k].g.visible = false; }
  // 居間：家族と座布団、食べ物
  const g = w.liv.g, xs = w.xs = [-0.95, -0.29, 0.36, 0.92];
  w.father = P.makeFather(); w.mother = P.makeMother(); w.granny = P.makeGranny(); w.niece = P.makeNiece(); w.partner = P.makePartner();
  w.fam = [w.father, w.mother, w.granny, w.niece];
  w.fam.forEach((d, i) => { const z = H.zabuton(); z.position.set(xs[i], 0, -1.0); g.add(z); addDoll(d, g, [xs[i], 0.11, -1.0]); });
  const pz = H.zabuton(0xb8443a); pz.position.set(1.42, 0, -0.1); g.add(pz); addDoll(w.partner, g, [1.42, 0.11, -0.1], -1.0);
  w.myZabuton = H.zabuton(0x2a7f8f); w.myZabuton.position.set(0, 0, 1.05); g.add(w.myZabuton);
  const Y = w.liv.TABLE_Y; w.cups = [-0.85, -0.3, 0.34, 0.8].map(x => H.teacup(g, [x, Y, -0.3]));
  // ごちそう（食事の場面だけ）
  const f = w.food = group(g); f.visible = false;
  const dish = (x, z, r, c) => part(f, G.cyl(r, r * 0.7, 0.035, 22), c, { p: [x, Y + 0.018, z] });
  dish(0, 0.12, 0.24, 0xf7f7f2); w.karaage = part(f, G.sphere(0.068, 9), 0xb5702a, { p: [0, Y + 0.075, 0.12], s: [1.2, 0.8, 1] }); part(f, G.cone(0.05, 0.03, 8), 0xffe14a, { p: [0.14, Y + 0.05, 0.16] }); for (const a of [0, 1.3, 2.4]) part(f, G.sphere(0.05, 8), 0x5fa84a, { p: [Math.cos(a + 2) * 0.16, Y + 0.05, 0.12 + Math.sin(a + 2) * 0.12], s: [1.3, 0.5, 1] });
  dish(-0.62, 0.05, 0.2, 0x3b2a6b); for (let i = 0; i < 6; i++) part(f, G.sphere(0.045, 9), [0xff7a5a, 0xfff3ea][i % 2], { p: [-0.72 + (i % 3) * 0.1, Y + 0.06, 0.0 + (i >> 1) * 0.05], s: [1.3, 0.6, 0.9] });
  dish(0.66, 0.06, 0.2, 0xd8432f); for (let i = 0; i < 5; i++) part(f, G.cyl(0.05, 0.05, 0.05, 12), 0xfffdf5, { p: [0.56 + (i % 3) * 0.1, Y + 0.06, 0.0 + (i > 2 ? 0.11 : 0)] });
  // 玄関と外に立つ家族
  w.sf = P.makeFather({ sit: false }); w.sm = P.makeMother({ sit: false }); w.sn = P.makeNiece({ sit: false }); w.sg = P.makeGranny({ sit: false });
  w.stand = [w.sf, w.sm, w.sn, w.sg]; w.stand.forEach(d => { addDoll(d, root); d.root.visible = false; });
  // 自分・講師（全身と、顔だけ）
  const butt = w.butt = group(w.self.body, [0, 0.02, -0.12]); for (const s of [-1, 1]) part(butt, G.sphere(0.19), 0x35507a, { p: [s * 0.115, -0.02, -0.03] }); butt.visible = false;
  // 鏡もちの着ぐるみ（頭にみかん）と、トイレットペーパー
  const suit = w.suit = group(w.sen.body); part(suit, G.sphere(0.56, 24), 0xfffdf5, { p: [0, -0.08, 0], s: [1.05, 0.68, 0.95], line: 1.2 }); part(suit, G.sphere(0.42, 24), 0xfffdf5, { p: [0, 0.36, 0], s: [1.02, 0.66, 0.95], line: 1.2 }); const mk = group(w.sen.bun, [0, 0.1, -0.03]); part(mk, G.sphere(0.22, 20), 0xff9a1f, { s: [1.08, 0.9, 1.08], line: 1.2 }); part(mk, G.sphere(0.07, 8), 0x3b8f3e, { p: [0.03, 0.2, 0], s: [1.8, 0.4, 1] }); suit.visible = false; w.mikan = mk; mk.visible = false;
  w.paper = group(w.sen.root); for (let i = 0; i < 7; i++) part(w.paper, G.box(0.13, 0.006, 0.26), 0xffffff, { p: [0.14 + Math.sin(i * 1.1) * 0.05, 0.02 + (i ? 0 : 0.03), -0.12 - i * 0.24], r: [Math.sin(i * 1.7) * 0.12, Math.sin(i) * 0.2, 0], line: 0.6 }); w.paper.visible = false;
  w.leaf = group(w.sen.head, [0, 0.27, 0.1]); for (const a of [-0.7, 0.2, 1]) part(w.leaf, G.sphere(0.075, 8), 0x3f8a4a, { p: [a * 0.17, 0.03, 0.02], s: [1.4, 0.45, 0.8], r: [0, a, a * 0.5] }); w.leaf.visible = false;
}
export const reset = () => {
  const w = W, l = w.liv; w.food.visible = false; w.myZabuton.position.set(0, 0, 1.05); w.myZabuton.rotation.set(0, 0, 0); w.karaage.visible = true;
  w.fam.forEach((d, i) => { d.root.visible = true; d.root.position.set(w.xs[i], 0.11, -1.0); d.root.rotation.set(0, 0, 0); d.root.scale.setScalar(d.o.scale ?? 1); d.neck.visible = true; d.look = null; d.mood = 'calm'; d.rest(); });
  w.partner.root.visible = true; w.partner.mood = 'calm'; w.partner.look = null;
  l.fusuma[0].position.x = -0.8; l.fusuma[1].position.x = 0.14; l.fusuma.forEach(f => f.rotation.set(0, 0, 0)); l.scroll.scale.y = 1; l.scroll.position.y = 1.3; l.fridgeDoor.rotation.y = 0; l.ceil.position.x = 0; l.mikan.visible = true; l.lamp.rotation.set(0, 0, 0); w.ent.bear.visible = true; w.ext.hole.visible = false; w.ext.doors[0].position.set(-0.5, 1.08, 2.62); w.ext.doors[1].position.set(0.5, 1.08, 2.57); w.ext.doors.forEach(d => d.rotation.set(0, 0, 0));
  for (const o of w.stand.map(d => d.root)) o.visible = false;
  l.shoji[0].visible = true; l.shoji[1].visible = l.wall.visible = false; const e = w.ent; e.flap.rotation.z = e.hatch.rotation.x = e.lid.rotation.z = e.wcDoor.rotation.y = 0; e.vase.position.set(1.62, 0.945, 0.4); e.bear.position.set(1.55, 0.945, 1.1); w.ext.cover.position.set(0.35, 0.05, 4.75); w.ext.cover.rotation.set(0, 0, 0); w.suit.visible = w.mikan.visible = w.paper.visible = w.leaf.visible = false;
  w.butt.visible = false; w.spare = null;
};

export const HOME = { liv: [[0, 1.2, 2.15], [0, 0.72, -1]], ent: [[0, 1.55, 2.35], [0, 0.9, -1.2]], ext: [[0.55, 1.5, 6.4], [0.35, 1.35, 2.5]] };
// ================================================================ 講師の出てくる所
// 決まり：いつも体ごと出る。どこから・どうやって来たのかが、見てわかること
const L = () => W.liv, E = () => W.ent, X = () => W.ext, sen = () => W.sen;
const lean = (m, on) => { W.fam.forEach(d => { if (d !== W.spare) d.set({ bow: on ? m : 0 }); }); W.partner.set({ bow: on ? 0.7 : 0 }); };
export const SPOTS = {
  // ふすまをバーンとあけて立っている
  ふすま: { place: 'liv', async in() { full([-0.33, 0, -3.35], 1.28); audio.play('fusumaBang'); lean(1.0, true); glide([-0.2, 1.62, 0.75], [-0.33, 1.3, -3], 0.3); await Promise.all([move(L().fusuma[0], { p: [-1.68, 1.04, -2.77] }, 0.16, ease.out), move(L().fusuma[1], { p: [1.02, 1.04, -2.82] }, 0.16, ease.out)]); shake(0.8); await move(sen().root, { p: [-0.33, 0, -2.7] }, 0.2, ease.out); land(); return sen(); }, async out() { lean(1, false); await Promise.all([move(L().fusuma[0], { p: [-0.8, 1.04, -2.77] }, 0.25), move(L().fusuma[1], { p: [0.14, 1.04, -2.82] }, 0.25)]); audio.play('doorSlide', { volume: 0.5 }); } },
  // 庭から、障子を突き破って飛びこむ。人の形の穴が残る
  障子: { place: 'liv', async in() { const d = full([-5.6, 0.2, -0.55], 1.1, [0, Math.PI / 2, 0], { ...DIVE, ...HID }); glide([0.15, 1.5, 1.4], [-3.0, 1.12, -0.5], 0.3); await wait(0.28); audio.play('whoosh'); await jump(d.root, [-3.75, 0.5, -0.55], 0.2, 0.25, [0, Math.PI / 2, 0]); audio.play('fusumaBang'); audio.play('crash', { volume: 0.7 }); shake(1.2); flash('#fff', 0.7); L().shoji[0].visible = false; L().shoji[1].visible = true; pop(d); debris([-3.2, 1.4, -0.5], 12, 4, [0xfff6df, 0x5f3820, 0xfff6df], 0.7); await jump(d.root, [-2.25, 0, -0.1], 0.28, 0.3, [0, 0.95, 0]); d.set(STAND); d.rest(); land(); return d; }, async out() { const d = sen(); d.set(DIVE); d.root.rotation.y = -Math.PI / 2; audio.play('whoosh'); await jump(d.root, [-5.6, 0.2, -0.55], 0.4, 0.55, [0, -Math.PI / 2, 0]); } },
  // 天井の板をずらして、さかさまにぶら下がる
  天井: { place: 'liv', async in() { full([0, 5.8, -0.35], 1.1, [0, 0, Math.PI]); move(L().lamp, { r: [0, 0, 1.25] }, 0.3); glide([0, 1.05, 1.75], [0, 2.1, -0.4], 0.35); audio.play('doorSlide'); await move(L().ceil, { p: [1.45, 2.98, -0.6] }, 0.28); audio.play('boing'); await move(sen().root, { p: [0, 3.85, -0.35] }, 0.32, ease.back); return sen(); }, async out() { audio.play('whoosh'); await move(sen().root, { p: [0, 5.8, -0.35] }, 0.2, ease.in); move(L().ceil, { p: [0, 3, -0.6] }, 0.25); move(L().lamp, { r: [0, 0, 0] }, 0.6, ease.bounce); } },
  // 冷蔵庫の中で待っていて、飛び出す
  冷蔵庫: { place: 'liv', only: 1, async in() { const d = full([2.55, 0.06, -3.14], 0.92, [0, 0, 0], { lx: -0.9, rx: -0.9, le: -1.9, re: -1.9, lz: 0.3, rz: -0.3 }); audio.play('fridge'); glide([2.2, 1.35, 0.6], [2.35, 1.1, -2.6], 0.35); await move(L().fridgeDoor, { r: [0, -2.05, 0] }, 0.28, ease.out); puff([2.55, 0.9, -2.75], 9, 1.1); await wait(0.3); audio.play('boing'); d.rest(); await jump(d.root, [2.2, 0, -1.55], 0.3, 0.4, [0, -0.2, 0]); land(); puff([2.2, 0.2, -1.4], 6, 0.8); return d; }, async out() { audio.play('whoosh'); await jump(sen().root, [2.55, 0.06, -3.14], 0.28, 0.3); await move(L().fridgeDoor, { r: [0, 0, 0] }, 0.18, ease.in); audio.play('step'); shake(0.4); } },
  // 掛け軸のうらに穴をあけてあった
  掛け軸: { place: 'liv', async in() { const d = full([-2.45, 0.32, -4.9], 1.1, [0, 0, 0], { bow: 0.95, lx: -1.9, rx: -1.9, le: -0.5, re: -0.5 }); flash('#1a1410', 0.9); cut([-1.95, 1.5, -0.35], [-2.45, 1.3, -3.4]); glide([-2.05, 1.45, -0.85], [-2.45, 1.32, -3.3], 0.4); await wait(0.25); audio.play('whoosh'); await move(L().scroll, { p: [-2.45, 1.98, -3.51], s: [1, 0.12, 1] }, 0.18, ease.out); L().wall.visible = true; audio.play('crash', { volume: 0.7 }); shake(0.9); debris([-2.45, 1.3, -3.2], 9, 3, [0xb9a877, 0xe9d9ae], 0.45); await move(d.root, { p: [-2.45, 0.32, -3.98] }, 0.22, ease.back); return d; }, async out() { await move(sen().root, { p: [-2.45, 0.32, -4.9] }, 0.18, ease.in); await move(L().scroll, { p: [-2.45, 1.3, -3.51], s: 1 }, 0.2, ease.bounce); L().wall.visible = false; } },
  // 机の下にもぐっていて、車の整備の人のようにすべり出て、起き上がる
  机の下: { place: 'liv', async in() { const d = full([0, 0.02, 0.35], 0.92, [-Math.PI / 2, 0, 0], { lx: 0, rx: 0, le: -0.2, re: -0.2, lz: -0.12, rz: 0.12 }); W.myZabuton.visible = false; glide([0, 1.75, 3.1], [0, 0.75, 0.6], 0.3); await wait(0.25); audio.play('slide'); await move(d.root, { p: [0, 0.2, 2.1] }, 0.38, ease.out); await wait(0.12); audio.play('boing'); await tween(0.26, k => { d.root.rotation.x = -Math.PI / 2 * (1 - k); d.root.position.set(0, 0.2 * (1 - k), 2.1 - 1.2 * k); }, ease.back); land(); return d; }, async out() { const d = sen(); await tween(0.2, k => { d.root.rotation.x = -Math.PI / 2 * k; d.root.position.set(0, 0.2 * k, 0.9 + 1.2 * k); }); audio.play('slide'); await move(d.root, { p: [0, 0.02, 0.35] }, 0.25, ease.in); W.myZabuton.visible = true; } },
  // 庭を全力で走ってきて、窓の前で急に止まる
  窓の外: { place: 'liv', async in() { const d = full([-4.75, 0.2, -3.6], 1.1), stop = run(d); glide([-2.0, 1.42, 1.0], [-4.6, 1.42, 0.8], 0.35); try { await move(d.root, { p: [-4.6, 0.2, 0.95] }, 0.6, ease.lin); } finally { stop(); } audio.play('slide', { volume: 0.7 }); puff([-4.6, 0.6, 0.5], 6, 0.9); await move(d.root, { p: [-4.6, 0.2, 0.8], r: [0, 1.25, 0] }, 0.15, ease.out); return d; }, async out() { const d = sen(), stop = run(d); d.root.rotation.y = 0; try { await move(d.root, { p: [-4.75, 0.2, 5.2] }, 0.45, ease.in); } finally { stop(); } } },
  // 鏡もちの着ぐるみを着て、床の間に立っていた
  鏡もち: { place: 'liv', async in() { L().mochi.visible = false; W.suit.visible = W.mikan.visible = true; const d = full([-1.85, 0, -2.2], 0.98, [0, Math.PI, 0], { lx: 0, rx: 0, le: 0, re: 0, lz: -0.5, rz: 0.5 }); d.mood = 'calm'; flash('#1a1410', 0.9); cut([-1.5, 1.25, 0.75], [-1.85, 0.92, -2.2]); glide([-1.55, 1.25, 0.2], [-1.85, 0.95, -2.2], 0.6); await wait(0.6); audio.play('boing'); await tween(0.26, k => { d.root.rotation.y = Math.PI * (1 - k) + 0.12 * k; d.root.position.y = Math.sin(k * Math.PI) * 0.25; }, ease.out); land(); return d; }, async out() { const d = sen(); audio.play('tatami'); await tween(0.35, k => { d.root.rotation.y = 0.12 + (Math.PI - 0.12) * k; }); W.suit.visible = W.mikan.visible = false; L().mochi.visible = true; } },
  // おばあちゃんのうしろに、しゃがんでかくれていた
  おばあちゃん: { place: 'liv', async in() { const d = full([0.36, -1.15, -1.72], 1.12, [0, 0, 0], { lx: -0.6, rx: -0.6, hide: 1 }); glide([0.28, 1.3, 1.25], [0.36, 1.1, -1.2], 0.35); W.granny.mood = 'calm'; await wait(0.4); audio.play('boing'); pop(d); await move(d.root, { p: [0.36, 0, -1.72] }, 0.24, ease.back); land(); W.granny.mood = 'shock'; return d; }, async out() { audio.play('whoosh'); await move(sen().root, { p: [0.36, -1.1, -1.72] }, 0.18, ease.in); } },

  // 天井の板がぱかっとあいて、ぶら下がる
  玄関の天井: { place: 'ent', async in() { full([0.1, 5.4, 0.1], 1.1, [0, 0, Math.PI]); glide([0, 1.35, 2.35], [0.1, 1.95, 0], 0.3); await wait(0.2); audio.play('fusumaBang'); move(E().flap, { r: [0, 0, -1.72] }, 0.14, ease.out).catch(() => {}); shake(0.6); puff([0.1, 2.9, 0.3], 6, 0.9); await move(sen().root, { p: [0.1, 3.78, 0.1] }, 0.28, ease.back); return sen(); }, async out() { audio.play('whoosh'); await move(sen().root, { p: [0.1, 5.4, 0.1] }, 0.2, ease.in); await move(E().flap, { r: [0, 0, 0] }, 0.15, ease.in); audio.play('step'); } },
  // げた箱の中から、ふたをはね上げて立つ
  げた箱: { place: 'ent', async in() { const e = E(), d = full([1.5, -1.25, 0.75], 1.0, [0, -0.75, 0], { lx: -2.4, rx: -2.4, le: -0.4, re: -0.4, hide: 1 }); glide([0.05, 1.45, 2.75], [1.4, 1.3, 0.75], 0.3); await wait(0.2); for (let i = 0; i < 2; i++) { audio.play('step'); shake(0.4); await tween(0.12, k => { e.lid.rotation.z = -0.18 * Math.sin(k * Math.PI); }); } audio.play('fusumaBang'); shake(0.9); pop(d); move(e.lid, { r: [0, 0, -1.75] }, 0.2, ease.out).catch(() => {}); jump(e.bear, [0.7, 0.05, 1.7], 0.5, 0.9, [3, 2, 5]).catch(() => {}); jump(e.vase, [0.2, 0.05, 0.9], 0.5, 1.1, [4, 0, 6]).catch(() => {}); await move(d.root, { p: [1.5, 0.16, 0.75] }, 0.24, ease.back); d.rest(); return d; }, async out() { const e = E(); await move(sen().root, { p: [1.5, -1.25, 0.75] }, 0.18, ease.in); await move(e.lid, { r: [0, 0, 0] }, 0.15, ease.in); audio.play('step'); } },
  // 床下から、板をはね上げて出る
  床下: { place: 'ent', async in() { const e = E(), d = full([0, -2.3, -0.62], 1.1, [0, 0, 0], { lx: -2.6, rx: -2.6, le: -0.3, re: -0.3, hide: 1 }); e.hatch.rotation.x = 0; W.stand.forEach(q => { if (q.root.visible) move(q.root, { p: [q.root.position.x * 1.5, 0.24, -1.9] }, 0.25).catch(() => {}); }); glide([0, 1.6, 2.2], [0, 0.95, -0.6], 0.3); await wait(0.15); for (let i = 0; i < 2; i++) { audio.play('step'); shake(0.4); await tween(0.12, k => { e.hatch.rotation.x = -0.2 * Math.sin(k * Math.PI); }); } audio.play('fusumaBang'); shake(0.9); pop(d); move(e.hatch, { r: [-1.8, 0, 0] }, 0.18, ease.out).catch(() => {}); puff([0, 0.5, -0.3], 7, 1); await move(d.root, { p: [0, -0.42, -0.62] }, 0.24, ease.back); d.rest(); return d; }, async out() { const e = E(); await move(sen().root, { p: [0, -2.3, -0.62] }, 0.18, ease.in); await move(e.hatch, { r: [0, 0, 0] }, 0.14, ease.in); audio.play('step'); } },
  // トイレから、紙をひきずって飛び出す
  トイレ: { place: 'ent', async in() { const e = E(), d = full([-2.75, 0.24, -1.65], 1.1, [0, Math.PI / 2, 0]); W.paper.visible = true; glide([0.75, 1.5, 1.9], [-1.45, 1.2, -1.2], 0.35); await wait(0.25); audio.play('gulp'); audio.play('fusumaBang', { delay: 0.12 }); await wait(0.1); await move(e.wcDoor, { r: [0, 1.75, 0] }, 0.16, ease.out); shake(0.8); const stop = run(d); try { await move(d.root, { p: [-1.2, 0.24, -1.05] }, 0.28, ease.lin); } finally { stop(); } await move(d.root, { r: [0, 0.6, 0] }, 0.1); land(); return d; }, async out() { const d = sen(), stop = run(d); d.root.rotation.y = -Math.PI / 2; try { await move(d.root, { p: [-2.75, 0.24, -1.65] }, 0.3, ease.lin); } finally { stop(); } W.paper.visible = false; await move(E().wcDoor, { r: [0, 0, 0] }, 0.15, ease.in); audio.play('step'); } },

  // 屋根のむこうから、瓦をすべりおりる
  屋根: { place: 'ext', async in() { const d = full([0, 3.4, -2.2], 1.3); glide([0.3, 1.5, 7.6], [0, 3.1, 2.6], 0.35); await wait(0.2); audio.play('whoosh'); await jump(d.root, [0, 4.5, 0.1], 0.25, 0.5); audio.play('slide'); d.set({ bow: 0.35, lx: -0.3, rx: -0.3, lz: -1.3, rz: 1.3, lk: -0.5, rk: 0.3 }); await move(d.root, { p: [0, 2.95, 2.75] }, 0.4, ease.in); await jump(d.root, [0, 2.44, 3.25], 0.14, 0.25); d.set(STAND); d.rest(); land(); return d; }, async out() { audio.play('whoosh'); await jump(sen().root, [0, 4.4, 0.2], 0.28, 0.7); await jump(sen().root, [0, 2.6, -3], 0.25, 0.5); } },
  // マンホールのふたを、頭にのせて出る
  マンホール: { place: 'ext', async in() { const c = X().cover, d = full([0.35, -2.2, 4.75], 1.05, [0, 0, 0], HID); W.stand.forEach(q => { if (q.root.visible) q.mood = 'shock'; }); glide([0.3, 1.55, 7.6], [0.35, 0.95, 4.7], 0.3); await wait(0.2); for (let i = 0; i < 2; i++) { audio.play('cup'); audio.play('step'); shake(0.35); await tween(0.13, k => { c.position.y = 0.05 + Math.sin(k * Math.PI) * 0.12; c.rotation.z = Math.sin(k * 6) * 0.08; }); } audio.play('boing'); shake(0.7); pop(d); await tween(0.3, k => { d.root.position.y = -2.2 + 1.5 * k; c.position.y = Math.max(0.05, d.root.position.y + 2.12); c.rotation.z = Math.sin(k * 8) * 0.1; }, ease.back); d.lid = onFrame(() => { c.position.set(0.35, d.root.position.y + 2.12, 4.75); c.rotation.z = Math.sin(performance.now() / 40) * 0.05; }); this.stop = () => { d.lid?.(); d.lid = null; }; return d; }, async out() { const c = X().cover; audio.play('whoosh'); await move(sen().root, { p: [0.35, -2.2, 4.75] }, 0.22, ease.in); this.stop(); c.position.set(0.35, 0.05, 4.75); c.rotation.set(0, 0, 0); audio.play('cup'); shake(0.4); } },
  // 庭の植えこみに、しゃがんでかくれていた
  植えこみ: { place: 'ext', async in() { const d = full([2.5, -1.15, 5.1], 1.1, [0, -0.35, 0], { lx: -2.5, rx: -2.5, le: -0.3, re: -0.3, hide: 1 }), b = X().bush; W.leaf.visible = true; glide([1.75, 1.5, 8.0], [2.4, 1.05, 5.1], 0.35); await wait(0.15); audio.play('bag'); await tween(0.3, k => { b.rotation.z = Math.sin(k * 30) * 0.05; b.scale.setScalar(1 + Math.sin(k * 25) * 0.03); }); audio.play('bag'); audio.play('boing'); pop(d); debris([2.5, 0.9, 5.3], 12, 4, [0x3f8a4a, 0x5fa84a], 0.35); await move(d.root, { p: [2.5, 0, 5.1] }, 0.24, ease.back); d.rest(); land(); return d; }, async out() { audio.play('bag'); await move(sen().root, { p: [2.5, -1.15, 5.1] }, 0.2, ease.in); W.leaf.visible = false; } },
};
// ================================================================ ぶっ飛ぶ
export const BLAST = {
  async 屋根() {
    only('ext'); flash('#fff', 1); W.stand.forEach(d => { d.root.visible = false; }); cut([2.0, 2.0, 11.5], [0.5, 2.7, 0]);
    for (let i = 0; i < 3; i++) { shake(0.7); audio.play('step'); await wait(0.16); }
    audio.play('crash'); audio.play('launch'); audio.bgm('doom'); shake(1.4); flash('#fff', 0.9); W.ext.hole.visible = true; debris([0.9, 3.6, 1.3]); puff([0.9, 3.8, 1.8], 10, 2.4); await flyStar([0.9, 3.2, 1.6], [2.6, 17, -15]);
  },
  async 画面にべちゃ() {
    only('ext'); flash('#fff', 1); W.stand.forEach(d => { d.root.visible = false; }); cut([0.1, 1.5, 9.5], [0, 1.4, 2]);
    for (let i = 0; i < 3; i++) { W.ext.doors.forEach(m => { m.rotation.z = (i % 2 ? 1 : -1) * 0.03; m.position.z = 2.62 + 0.05 * (i % 2); }); shake(0.6); audio.play('step'); await wait(0.16); }
    audio.play('fusumaBang'); audio.play('launch'); audio.bgm('doom'); shake(1.3); W.ext.doors.forEach((m, i) => move(m, { p: [(i ? 1 : -1) * 5, 3.5, 7], r: [4, (i ? 1 : -1) * 6, 3] }, 0.7, ease.out).catch(() => {})); puff([0, 1.2, 3.2], 10, 2); await splat([0, 0.3, 2.4]);
  },
  async 床が抜ける() { only('liv'); W.stand.forEach(d => { d.root.visible = false; }); W.partner.root.visible = false; await fall([0, 0, 1.6], W.fam); W.partner.root.visible = true; },
};
