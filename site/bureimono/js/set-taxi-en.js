// TAXI（英語）の世界：日本語のタクシー（set-taxi.js）の車・街・運転手をそのまま使い、旅の友だち3人・緑の札の車・特大スーツケース・手ぶくろ箱を足す
// set-taxi.js は、作った物を M という1つの入れ物に入れる。2つのステージでまざらないよう、
// 英語版で遊ぶ間だけ M の中身を英語版の物に入れかえ（swapIn）、終わったら日本語版の物にもどす（swapOut）。set-izakaya-en.js と同じやり方
import { THREE, G, part, group, bake } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { flash, say, hush } from './ui.js';
import { C, common, full, jump, pop, land, STAND, puff, debris, flyStar, splat, only } from './stage.js';
import * as J from './set-taxi.js';
import { M, COL, card, board, text, sit, cast, gone, park } from './set-taxi.js';

/** 英語版だけの物 */
export const E = {};
let mine = null, jp = null;
export const swapIn = () => { if (mine && M.taxi !== mine.taxi) { jp = { ...M }; Object.assign(M, mine); } };
export const swapOut = () => { if (jp) Object.assign(M, jp); };
export const world = k => mine[k].g;
export const rain = on => { if (mine) mine.rain.visible = on; };
const PI = Math.PI;

// ================================================================ 人物：いっしょに旅する3人
const badge = (d, c) => { for (let i = 0; i < 9; i++) { const a = -1.1 + i * 0.28; part(d.body, G.sphere(0.035, 8), [0xffe14a, 0xffffff, 0xff8a5a][i % 3], { p: [Math.sin(a) * 0.275, 0.12 + (i * 5 % 4) * 0.085, Math.cos(a) * 0.225], s: [1, 1, 0.5], line: 0.5 }); } if (c) { part(d.body, G.round(0.17, 0.12, 0.08, 0.03), COL.DARK, { p: [0, 0.2, 0.28] }); part(d.body, G.cyl(0.04, 0.04, 0.05, 14), COL.SILVER, { p: [0, 0.2, 0.33], r: [PI / 2, 0, 0], line: 0.6 }); } };
/** 地図の人：道にぜんぶ口を出す */
const makeGus = () => P.doll({ top: 0x2fb5a0, bottom: 0xd8b070, shoes: 0xffffff, hairColor: 0xc85a2a, brow: 1.8, skin: 0xf3b890, scale: 1.02, hair: (h, c) => { part(h, G.sphere(0.27, 16), c, { p: [0, 0.03, -0.07], s: [1.05, 0.95, 0.9] }); part(h, G.cyl(0.22, 0.29, 0.2, 20), 0xf2e2b0, { p: [0, 0.27, 0] }); part(h, G.cyl(0.3, 0.42, 0.07, 22), 0xf2e2b0, { p: [0, 0.18, 0.02] }); part(h, G.cyl(0.293, 0.293, 0.05, 20), COL.RED, { p: [0, 0.21, 0], line: 0.5 }); }, extra: d => badge(d, 1) });
const makeMia = () => P.doll({ top: 0xff7a9a, bottom: 0x3a5a9a, shoes: 0xffe14a, skin: 0xa86b42, hairColor: 0x2a1c18, brow: 1.1, scale: 0.97, hair: P.hair.perm, extra: d => { part(d.body, G.round(0.36, 0.42, 0.2, 0.08), 0xffc21f, { p: [0, 0.3, -0.28] }); for (const s of [-1, 1]) part(d.body, G.box(0.05, 0.36, 0.02), 0xffc21f, { p: [s * 0.13, 0.36, 0.215], r: [-0.14, 0, 0], line: 0.5 }); } });
const makeBo = () => P.doll({ top: 0x5a6ad0, bottom: 0x4a4a52, shoes: 0x8a5a34, skin: 0xe8b088, hairColor: 0x5a3a22, brow: 2.1, scale: 1.05, hair: (h, c) => { part(h, G.sphere(0.27, 16), c, { p: [0, 0.03, -0.07], s: [1.05, 0.95, 0.9] }); part(h, G.dome(0.285, 20, 0.5), COL.RED, { p: [0, 0.08, -0.01] }); part(h, G.torus(0.28, 0.04, 6.3, 22), COL.WHITE, { p: [0, 0.1, -0.01], r: [PI / 2, 0, 0] }); part(h, G.sphere(0.07, 10), COL.WHITE, { p: [0, 0.38, -0.01] }); for (let i = -3; i < 4; i++) part(h, G.sphere(0.075, 10), c, { p: [i * 0.065, -0.2 + Math.abs(i) * 0.035, 0.18 - i * i * 0.013], line: 0.7 }); } });

// ================================================================ 小物
/** スーツケース。床がまん中・高さ1.0 */
export function suitcase(c, tag = 0xffe14a) {
  const g = group(null); part(g, G.round(0.7, 0.92, 0.36, 0.09), c, { p: [0, 0.54, 0] }); for (let i = -2; i < 3; i++) part(g, G.box(0.03, 0.78, 0.03), 0xffffff, { p: [i * 0.12, 0.54, 0.185], line: 0 }); for (const s of [-1, 1]) { part(g, G.sphere(0.06, 10), COL.DARK, { p: [s * 0.26, 0.05, 0], line: 0.7 }); part(g, G.cyl(0.016, 0.016, 0.3, 6), COL.SILVER, { p: [s * 0.13, 1.12, -0.1], line: 0.6 }); } part(g, G.box(0.32, 0.05, 0.05), COL.DARK, { p: [0, 1.28, -0.1] }); part(g, G.round(0.2, 0.14, 0.02, 0.02), tag, { p: [0.16, 0.76, 0.2], r: [0, 0, 0.3] }); return bake(g);
}
/** 講師の入った特大スーツケース。前のふたが、左で開く */
function bigCase() {
  const g = E.box = group(E.root), s = group(g), c = 0x7a3fa0; part(s, G.box(1.02, 1.5, 0.07), c, { p: [0, 0.87, -0.26] }); for (const q of [-1, 1]) { part(s, G.box(0.07, 1.5, 0.5), c, { p: [q * 0.5, 0.87, 0] }); part(s, G.box(1.02, 0.07, 0.5), c, { p: [0, 0.87 + q * 0.74, 0] }); for (const z of [-0.18, 0.18]) part(s, G.sphere(0.08, 10), COL.DARK, { p: [q * 0.38, 0.07, z] }); part(s, G.cyl(0.025, 0.025, 0.4, 8), COL.SILVER, { p: [q * 0.2, 1.8, -0.16] }); } part(s, G.box(0.94, 1.42, 0.02), 0xffd6e4, { p: [0, 0.87, -0.21], line: 0 }); part(s, G.box(0.48, 0.07, 0.07), COL.DARK, { p: [0, 2.0, -0.16] }); bake(s);
  const l = E.lid = group(g, [-0.52, 0.87, 0.27]), q = group(l); part(q, G.round(1.04, 1.52, 0.12, 0.12), c, { p: [0.52, 0, 0] }); for (let i = -2; i < 3; i++) part(q, G.box(0.04, 1.3, 0.04), 0xb88ae0, { p: [0.52 + i * 0.18, 0, 0.07], line: 0 }); bake(q); card(l, 0.62, 0.3, text('HEAVY', 310, 150, '#ffe14a', '#d8202f', 68), [0.6, 0.3, 0.1], [0, 0, 0.14]); g.visible = false;
}
/** 手ぶくろ箱（GLOVE BOX）と、ばねつきの大きな白い手ぶくろ */
function gloveBox() {
  const b = E.gb = group(E.root, [0.46, 1.2, 0.9]), s = group(b); part(s, G.box(0.66, 0.24, 0.34), COL.DARK); bake(s); card(b, 0.62, 0.17, text('GLOVE BOX', 372, 102, '#fffdf6', '#1a1410', 45), [0, 0, 0.176]); const l = E.gl = group(b, [0, 0.13, -0.17]), q = group(l); part(q, G.box(0.68, 0.04, 0.36), 0x5a6474, { p: [0, 0, 0.17] }); bake(q); b.visible = false;
  const g = E.glove = group(E.root), h = group(g), W = 0xffffff; part(h, G.round(0.95, 0.85, 0.24, 0.12), W, { r: [-PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) part(h, G.cap(0.105, 0.34, 10), W, { p: [-0.35 + i * 0.235, 0.05, 0.62 - Math.abs(i - 1.5) * 0.05], r: [PI / 2 - 0.35, 0, 0] }); part(h, G.cap(0.11, 0.26, 10), W, { p: [0.62, 0.05, 0.1], r: [0.3, 0, -1.0] }); part(h, G.cyl(0.36, 0.42, 0.22, 20), W, { p: [0, 0, -0.52], r: [PI / 2, 0, 0] }); for (const x of [-0.18, 0, 0.18]) part(h, G.cap(0.018, 0.3, 6), 0xb8c0ca, { p: [x, -0.13, 0.05], r: [PI / 2, 0, 0], line: 0 }); bake(h); g.visible = false;
  E.coil = Array.from({ length: 9 }, () => { const r = part(E.root, G.torus(0.13, 0.028, 6.3, 16), COL.SILVER); r.visible = false; return r; });
}
const A = new THREE.Vector3(0.46, 1.24, 0.9), REST = new THREE.Vector3(1.0, 1.2, 1.35);
/** 手ぶくろを p へ。ばねは箱から手ぶくろまで */
const reach = (p, s, rx = 0) => { const g = E.glove; g.visible = true; g.position.copy(p); g.scale.setScalar(s); g.rotation.set(rx, 0, 0); E.coil.forEach((c, i) => { const k = i / 8; c.visible = true; c.position.lerpVectors(A, p, k); c.position.y += Math.sin(k * PI) * 0.18; c.lookAt(p); c.scale.setScalar(0.7 + 0.4 * k); }); };

// ================================================================ 組み立て
export function build(root) {
  const keep = { ...M }; J.build(root); Object.assign(M, { yet: 0, jika: 0, okuri: 0, pick: 0 }); E.root = root; M.rain.visible = false;
  E.two = M.taxi.g.clone(); root.add(E.two); E.two.visible = false; // 2台目のタクシー
  E.gus = makeGus(); E.mia = makeMia(); E.bo = makeBo(); for (const d of [E.gus, E.mia, E.bo]) { addDoll(d, root); d.root.visible = false; M.all.push(d); }
  bigCase(); gloveBox(); E.wing = M.taxi.door.clone(); root.add(E.wing); E.wing.visible = false; // 飛んでいくドア
  mine = { ...M }; jp = keep;
}
export function reset() { J.reset(); M.rain.visible = M.ryotei.oke.visible = false; E.two.visible = E.box.visible = E.gb.visible = E.glove.visible = E.wing.visible = false; E.coil.forEach(c => { c.visible = false; }); E.lid.rotation.y = 0; E.gl.rotation.x = 0; E.box.rotation.set(0, 0, 0); M.taxi.g.rotation.order = 'XYZ'; for (const k of ['michi', 'naka', 'ryotei']) M[k].g.position.set(0, 0, 0); }
/** いつもの立ち位置 */
export function seat(name) {
  gone(...M.all); reset(); park(name); sit(M.driver, 'dr', 'happy');
  if (name === 'michi') cast([[E.mia, 0.95, 0.05, -1.0, -0.2, 'happy'], [E.bo, 1.6, 0.05, -1.7, -0.3, 'calm']]);
  else if (name === 'naka') { sit(E.gus, 'fl', 'calm'); sit(E.mia, 'rl', 'calm'); sit(E.bo, 'rr', 'sleepy'); M.speed = 7; }
  else cast([[E.mia, -1.0, 0.05, -1.5, 0.35, 'happy'], [E.bo, -1.75, 0.05, -1.3, 0.4, 'calm']]);
}

// ================================================================ 講師の出てくる所
const knock = async f => { for (let i = 0; i < 2; i++) { audio.play('step'); shake(0.4); await tween(0.13, k => f(Math.sin(k * PI) * (i ? -1 : 1))); } };
const S = J.SPOTS, FOLD = { bow: 1.0, lx: -1.0, rx: -1.0, le: -1.9, re: -1.9, lk: -1.3, rk: -1.3, hide: 1 };
export const SPOTS = {
  Puddle: S.水たまり, Hood: S.ボンネット, Airbag: S.エアバッグ, Rickshaw: S.人力車, Bucket: { ...S.打ち水のおけ, in() { M.ryotei.oke.visible = true; return S.打ち水のおけ.in(); } }, RoofLight: S.屋根の灯り,
  // GLOVE BOX から、ばねつきの大きな白い手ぶくろ。その手のひらに、講師
  Glove: { place: 'naka', async in() {
    M.speed = 0; E.gb.visible = true; E.gl.rotation.x = 0; flash('#1a1410', 1); cut([0.42, 1.75, 2.9], [0.4, 1.25, 0.8]); await wait(0.22); await knock(k => { E.gb.rotation.z = k * 0.12; E.gl.rotation.x = -Math.abs(k) * 0.25; }); E.gb.rotation.z = 0; glide([0.12, 2.35, 5.7], [0.12, 1.5, 0.6], 0.25).catch(() => {}); const d = full([0.46, 1.1, 0.9], 0.2, [0, 0, 0], { ...FOLD }), p = new THREE.Vector3(); audio.play('fusumaBang'); audio.play('boing'); audio.play('launch', { volume: 0.6 }); shake(1); puff([0.46, 1.3, 1.0], 6, 0.6);
    await tween(0.55, k => { const s = 0.12 + 0.78 * Math.min(1, k); E.gl.rotation.x = -2.2 * Math.min(1, k * 4); p.set(0.46 - 0.36 * k, 1.1 + 0.35 * k, 0.9 + 1.15 * k); reach(p, s, -0.1); d.root.position.set(p.x, p.y + 0.1 * s, p.z + 0.05); d.root.scale.setScalar(0.95 * s / 0.9); if (k > 0.45) d.set({ bow: 0.35, lk: 0, rk: 0, lx: -0.2, rx: -0.2, lz: -1.2, rz: 1.2, le: -0.2, re: -0.2 }); }, ease.back);
    for (let i = 0; i < 2; i++) await tween(0.14, k => { const y = Math.sin(k * PI) * 0.14 * (i ? 0.5 : 1); reach(new THREE.Vector3(p.x, p.y - y, p.z), 0.9, -0.1); d.root.position.y = p.y - y + 0.09; }, ease.lin); audio.play('boing'); d.set({ ...STAND }); await jump(d.root, [-0.32, 0, 2.7], 0.3, 0.5); d.rest(); d.set(STAND); pop(d); land(); tween(0.25, k => reach(new THREE.Vector3().lerpVectors(p, REST, k), 0.9 - 0.45 * k, -0.1)).catch(() => {}); glide([0.1, 2.0, 5.4], [0.1, 1.2, 0.6], 0.3).catch(() => {}); return d;
  }, async out() { const d = C.sen, p = new THREE.Vector3(0.3, 1.3, 1.9); d.stick.visible = false; audio.play('whoosh'); tween(0.16, k => reach(new THREE.Vector3().lerpVectors(REST, p, k), 0.45 + 0.45 * k, -0.1)).catch(() => {}); await jump(d.root, [p.x, p.y + 0.09, p.z], 0.24, 0.7); d.set({ ...FOLD }); audio.play('slide'); await tween(0.28, k => { const q = new THREE.Vector3().lerpVectors(p, A, k), s = 0.9 - 0.78 * k; reach(q, s, -0.1); d.root.position.set(q.x, q.y + 0.1 * s, q.z); d.root.scale.setScalar(0.95 * s / 0.9); }, ease.in); d.root.visible = false; E.glove.visible = false; E.coil.forEach(c => { c.visible = false; }); E.gl.rotation.x = 0; audio.play('fusumaBang', { volume: 0.7 }); shake(0.5); await wait(0.12); E.gb.visible = false; } },
  // だれも引いていない特大スーツケースが、ころがってくる。中に、たたまれた講師
  Suitcase: { place: 'ryotei', async in() {
    const b = E.box, d = full([-0.7, 0.1, 0.72], 0.95, [0, 0, 0], { ...FOLD }); d.root.visible = false; for (const q of [E.mia, E.bo]) q.root.visible = false; b.visible = true; E.lid.rotation.y = 0; glide([-0.55, 1.75, 4.0], [-0.55, 1.1, 0], 0.35); audio.play('slide'); await tween(0.55, k => { b.position.set(2.6 - 3.3 * k, 0.05 + Math.abs(Math.sin(k * 24)) * 0.03, 0.7); b.rotation.set(0, 0, -0.35 * (1 - k)); }, ease.out); b.rotation.z = 0; audio.play('step'); shake(0.5); await wait(0.1); await knock(k => { b.rotation.z = k * 0.1; b.scale.x = 1 + Math.abs(k) * 0.12; }); b.rotation.z = 0; b.scale.x = 1; audio.play('tick'); audio.play('tick', { delay: 0.07 }); await wait(0.14); audio.play('fusumaBang'); audio.play('boing'); shake(1); d.root.visible = true; const s = d.root.scale; await tween(0.18, k => { E.lid.rotation.y = -2.3 * k; s.set(0.95, 0.62, 0.95); }, ease.out); await wait(0.22); d.set({ bow: 0, lk: 0, rk: 0, lx: -2.7, rx: -2.7, le: 0, re: 0 }); audio.play('launch', { volume: 0.7 });
    puff([-0.7, 1.4, 1.0], 6, 0.7); await tween(0.34, k => { s.y = 0.62 + 0.33 * k; d.root.position.set(-0.7 + 0.15 * k, 0.1 + Math.sin(k * PI) * 0.55 - 0.05 * k, 0.72 + 0.85 * k); }, ease.back); s.setScalar(0.95); d.rest(); d.set(STAND); pop(d); land(); return d;
  }, async out() { const b = E.box, d = C.sen; d.stick.visible = false; audio.play('whoosh'); await jump(d.root, [-0.7, 0.1, 0.72], 0.18, 0.4); d.set({ ...FOLD }); await tween(0.16, k => { d.root.scale.y = 0.95 - 0.33 * k; E.lid.rotation.y = -2.3 * (1 - k); }, ease.in); d.root.visible = false; audio.play('fusumaBang', { volume: 0.8 }); shake(0.6); audio.play('slide'); await tween(0.35, k => { b.position.x = -0.7 + 4 * k; b.rotation.z = -0.35 * k; }, ease.in); b.visible = false; for (const q of [E.mia, E.bo]) q.root.visible = true; } },
};

// ================================================================ ぶっ飛ぶ
const putAway = () => { swapIn(); gone(...M.all); reset(); C.sen.root.visible = false; };
const me = (p, ry = 0, m = 'shock') => { const d = C.self; J.home2self(); d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(0, ry, 0); d.mood = m; d.snappy = 28; d.look = null; d.rest(); d.set({ bow: 0, lk: 0, rk: 0, lean: 0, tilt: 0, twist: 0, nod: 0 }, true); d.update(0.001); return d; };
export const BLASTS = {
  // ドアの閉め合い：しめる・あける・しめる…… ドアがもげて、ドアごと夜空へ
  async Door() {
    putAway(); only('michi'); flash('#fff', 1); const t = park('michi'), d = me([0.78, 0.05, -1.35], -1.9, 'angry'), D = t.door; t.g.position.z = -1.5; sit(M.driver, 'dr', 'happy'); cast([[E.mia, 1.75, 0.05, -2.6, -0.8, 'shock'], [E.bo, 1.65, 0.05, -3.6, -0.8, 'shock']]); D.rotation.y = -1.2; cut([1.0, 1.9, 2.7], [0.25, 1.2, -1.6]); audio.bgm('doom'); say(d, 'I will close it!'); await wait(0.7);
    for (let i = 0; i < 6; i++) { const s = 0.2 * 0.78 ** i; d.set({ lx: -1.7, rx: -1.7, bow: 0.25 }); audio.play('fusumaBang'); shake(0.7 + i * 0.12); await tween(s, k => { D.rotation.y = -1.2 * (1 - k); }, ease.in); if (i === 0) say(M.driver, 'No, no. Allow me!'); if (i === 3) say(d, 'I INSIST!'); if (i === 0) await wait(0.35); await wait(0.12 * 0.8 ** i); d.set({ lx: -0.9, rx: -0.9, bow: -0.15 }); audio.play('boing', { volume: 0.7 }); await tween(s, k => { D.rotation.y = -1.2 * k; }, ease.out); await wait(0.1 * 0.8 ** i); }
    hush(); d.mood = 'shock'; audio.play('crash'); audio.play('launch'); audio.play('boing'); shake(1.6); flash('#fff', 0.7); debris([0.3, 1.0, -1.4], 10, 5, [COL.YEL, COL.SILVER], 0.4); D.visible = false; const w = E.wing; w.visible = true; w.rotation.order = 'XYZ'; common.add(w); const off = onFrame(() => { const r = d.root; w.scale.copy(r.scale); w.rotation.set(r.rotation.x, r.rotation.y, r.rotation.z); w.position.set(0.1, -0.1, 0.75).multiply(r.scale).applyEuler(r.rotation).add(r.position); w.visible = r.visible; }); M.driver.mood = 'shock';
    try { d.set({ lx: -1.6, rx: -1.6, le: 0, re: 0 }); wait(0.7).then(() => say(M.driver, 'Sir! My door!'), () => {}); await flyStar([0.6, 0.6, -1.2], [3.2, 13, -27], { arc: 2.2, big: 2.35 }); } finally { off(); hush(); w.visible = false; E.root.add(w); }
  },
  // 空港いき特急シート：座席のばねで、画面へ
  async Seat() {
    putAway(); only('naka'); flash('#fff', 1); const t = park('naka'), r = M.seatRocket, D = M.driver; sit(D, 'dr', 'happy'); sit(E.gus, 'fl', 'calm'); sit(E.mia, 'rl', 'happy'); sit(E.bo, 'rr', 'sleepy'); M.speed = 9; const d = me([0, 0, 0]); sit(d, 'rm', 'calm'); d.look = view.pos; cut([0, 2.5, 2.9], [0, 1.35, -0.4]); audio.bgm('doom'); say(d, 'Can we go faster?'); await wait(0.8); say(D, 'The car? No. You? Yes.'); await wait(0.95); hush(); D.set({ rx: -2.4 }); audio.play('tap'); d.mood = 'shock'; await wait(0.15); audio.play('chopsticks'); shake(0.5); await tween(0.3, k => { t.roof.position.set(-k * 1.6, k * 0.5, 0); t.roof.rotation.z = k * 0.7; t.lamp.visible = false; });
    for (let i = 3; i > 0; i--) { say(D, `${i}...`); audio.play('tick'); await tween(0.16, k => { d.root.position.y = 0.22 - Math.sin(k * PI) * 0.07; shake(0.3); }, ease.lin); await wait(0.08); } hush(); audio.play('launch'); audio.play('boing'); shake(1.6); flash('#fff', 0.7); r.visible = true; common.add(d.root); d.set({ lx: -2.8, rx: -2.8, lz: -0.5, rz: 0.5 }); for (const q of [E.gus, E.mia, E.bo]) { q.mood = 'shock'; q.look = d.head; } puff([0, 1.2, -0.7], 9, 1.2); glide([0, 2.6, 4.6], [0, 3.4, -0.6], 0.5).catch(() => {}); await tween(0.95, k => { const y = k * 6.5; d.root.position.set(0, 0.22 + y, -0.75); r.position.set(0, 0.88 + y, -0.75); }, ease.out); r.visible = false; d.root.visible = false; await wait(0.3); audio.play('whoosh'); await splat([0, 6.2, -6]);
  },
};
