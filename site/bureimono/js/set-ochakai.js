// お茶会（日本語）の世界：英語の TEA（set-tea-en.js）の庭・茶室・亭主・客・ねこ・登場・ぶっ飛びを使い回す。
// 足す物：さそってくれた同僚・正客・茶わんの精、床下の泡と茶せん、特大のひしゃく、茶うす
// set-tea-en.js は、作った物を M という1つの入れ物に入れる。日本語版で遊ぶ間だけ M の中身を入れかえ（swapIn）、終わったらもどす（swapOut）。set-ramen.js と同じやり方
import { THREE, G, part, group, flat, toon, bake } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, dolls } from './core.js';
import { audio } from './audio.js';
import { flash, say, hush } from './ui.js';
import { C, full, jump, pop, land, STAND, puff, debris, flyStar, only, lights } from './stage.js';
import * as J from './set-tea-en.js';
import { M, TALK, dress, put, BZ } from './set-tea-en.js';

/** 日本語版だけの物 */
export const E = {};
let mine = null, other = null;
export const swapIn = () => { if (mine && M.cha !== mine.cha) { other = { ...M }; Object.assign(M, mine); } };
export const swapOut = () => { if (other) Object.assign(M, other); };
export const world = k => mine[k].g;
const PI = Math.PI, WHITE = 0xfffdf5, GREEN = 0x8fc43c, FOAM = 0xc6e27a, DARK = 0x4a3226, WOOD = 0xe0b878, STONE = 0xa3a398, NAVY = 0x26365a, MAT = 0xc9cd86;

/** 人形を1色にぬる（石像・抹茶の粉）。もどす時は unpaint */
const painted = new Map();
export function paint(d, col, keepEyes = 1) { const m = toon(col), eyes = new Set(); if (keepEyes) for (const e of d.eyes) e.g.traverse(o => eyes.add(o)); d.root.traverse(o => { if (!o.isMesh || o.userData.ink || eyes.has(o) || o.material.isShaderMaterial) return; if (!painted.has(o)) painted.set(o, o.material); o.material = m; }); }
export function unpaint() { painted.forEach((m, o) => { o.material = m; }); painted.clear(); }

// ================================================================ 人物
/** さそってくれた同僚：ボブの髪、青緑のカーディガン */
const makeTomo = () => P.doll({ sit: true, top: 0x1f9a94, bottom: 0x3a3f66, hair: P.hair.bob, hairColor: 0x5a3020, scale: 0.97, extra: d => { for (const s of [-1, 1]) part(d.body, G.box(0.075, 0.42, 0.02), WHITE, { p: [s * 0.03, 0.27, 0.232], r: [-0.2, 0, 0], line: 0 }); for (const y of [0.14, 0.24, 0.34]) part(d.body, G.sphere(0.016, 8), 0xf2c230, { p: [0.09, y, 0.245 - (y - 0.14) * 0.16], line: 0.4 }); part(d.head, G.sphere(0.05, 10), 0xff6f8a, { p: [-0.22, 0.2, 0.12], s: [1.3, 0.8, 0.6] }); } });
/** 正客：お茶歴50年のおじいさん */
const makeSho = () => P.doll({ sit: true, top: 0x3a4a86, bottom: 0x6a7078, hair: P.hair.father, hairColor: 0xf0f0ee, browColor: 0xf0f0ee, brow: 2.6, scale: 0.98, extra: d => { dress(d, 0x3a4a86, 0x1f2430, WHITE, 0x6a7078); part(d.head, G.cone(0.075, 0.24, 10), 0xf0f0ee, { p: [0, -0.3, 0.17], r: [PI - 0.35, 0, 0] }); for (const s of [-1, 1]) part(d.body, G.sphere(0.035, 8), WHITE, { p: [s * 0.15, 0.4, 0.2], s: [1, 1, 0.4], line: 0.5 }); } });
/** 茶わんの精：緑のけむりの体、茶せんの まげ */
const makeSei = () => { const d = P.doll({ top: 0x5f9e3a, bottom: 0x5f9e3a, skin: 0xb4dc6a, hairColor: 0x2f5a2a, brow: 2.2, hair: (h, c) => { part(h, G.cyl(0.05, 0.075, 0.12, 12), c, { p: [0, 0.3, -0.03] }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; part(h, G.cap(0.013, 0.16, 5), WHITE, { p: [Math.sin(a) * 0.055, 0.44, -0.03 + Math.cos(a) * 0.055], r: [Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35], line: 0.6 }); } for (const s of [-1, 1]) part(h, G.torus(0.06, 0.018), 0xf2c230, { p: [s * 0.29, -0.12, 0], line: 0.6 }); }, extra: d => { part(d.body, G.torus(0.27, 0.05), 0xf2c230, { p: [0, 0.1, 0], r: [PI / 2, 0, 0], s: [1, 0.85, 1] }); for (const a of d.arms) part(a.el, G.torus(0.075, 0.022), 0xf2c230, { p: [0, -0.18, 0], r: [PI / 2, 0, 0], line: 0.6 }); } }); d.legs.forEach(l => { l.visible = false; }); const t = d.tail = group(d.root); for (let i = 0; i < 7; i++) part(t, G.sphere(0.25 - i * 0.03, 12), i % 2 ? 0x8fc43c : 0x79b04a, { p: [Math.sin(i * 1.1) * 0.09, 0.62 - i * 0.13, 0], line: 0.9 }); bake(t); return d; };

// ================================================================ 小物
/** 床下の穴と、泡と、ひっくり返る畳 */
function foamPit() {
  const g = group(null), h = g.hole = group(g); part(h, G.cyl(0.52, 0.52, 0.012, 30), flat(0x1d1512), { p: [0, 0.004, 0], line: 0 }); part(h, G.torus(0.52, 0.02, 6.3, 30), DARK, { p: [0, 0.012, 0], r: [PI / 2, 0, 0], line: 0.5 });
  const f = g.foam = group(g); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = i < 10 ? 0.42 : 0.2; part(f, G.sphere(0.17 + (i % 3) * 0.035, 12), i % 3 ? FOAM : 0xe0f2a8, { p: [Math.sin(a) * r, i < 10 ? 0.02 : 0.12, Math.cos(a) * r], line: 0.7 }); } bake(f);
  const m = g.mat = group(g, [0, 0, -0.55]); part(m, G.box(1.08, 0.05, 1.1), MAT, { p: [0, 0.03, 0.55] }); for (const s of [0, 1]) part(m, G.box(1.09, 0.054, 0.09), NAVY, { p: [0, 0.03, 0.045 + s * 1.01], line: 0 }); bake(m); g.visible = false; return g;
}
/** 頭とあごにつく泡 */
const foamHat = () => { const g = group(null); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i < 6 ? 0.2 : 0.08; part(g, G.sphere(0.11 + (i % 3) * 0.025, 10), i % 2 ? FOAM : 0xe6f6b8, { p: [Math.sin(a) * r, i < 6 ? 0.26 : 0.38, Math.cos(a) * r - 0.04], line: 0.7 }); } for (let i = 0; i < 5; i++) part(g, G.sphere(0.07, 10), i % 2 ? FOAM : 0xe6f6b8, { p: [(i - 2) * 0.075, -0.24 - (2 - Math.abs(i - 2)) * 0.03, 0.17], line: 0.6 }); return bake(g); };
/** 人が入れる ひしゃく。柄は +x */
function bigLadle() {
  const g = group(null), b = group(g); part(b, G.lathe([[0, -0.3], [0.46, -0.3], [0.5, 0.3], [0.44, 0.3], [0.41, -0.22], [0, -0.22]], 26), WOOD, { line: 1.2 }); for (const y of [-0.18, 0.18]) part(b, G.torus(0.485 + y * 0.03, 0.016, 6.3, 26), 0xa8763c, { p: [0, y, 0], r: [PI / 2, 0, 0], line: 0.4 }); part(b, G.cyl(0.05, 0.06, 3.4, 10), WOOD, { p: [2.1, 0.12, 0], r: [0, 0, PI / 2 + 0.08] }); bake(b);
  g.water = part(g, G.cyl(0.44, 0.44, 0.02, 24), 0x9fe0f5, { p: [0, 0.2, 0], line: 0 }); g.visible = false; return g;
}
const towel = () => { const g = group(null); part(g, G.round(0.3, 0.2, 0.07, 0.03), WHITE, { p: [0, 0.31, 0.02], r: [-PI / 2 + 0.1, 0, 0.15] }); part(g, G.box(0.05, 0.075, 0.2), 0x3f7fc0, { p: [0.08, 0.315, 0.02], r: [0.1, 0.15, 0], line: 0 }); return bake(g); };
/** 茶うす。g.top が回る上の石 */
function mill() {
  const g = group(null), b = group(g); part(b, G.cyl(1.08, 1.0, 0.16, 28), 0x8a8a82, { p: [0, 0.08, 0], line: 1.2 }); part(b, G.cyl(0.98, 0.98, 0.02, 28), GREEN, { p: [0, 0.17, 0], line: 0 }); part(b, G.cyl(0.7, 0.74, 0.36, 24), STONE, { p: [0, 0.34, 0], line: 1.1 }); bake(b);
  const t = g.top = group(g, [0, 0.54, 0]); part(t, G.cyl(0.7, 0.7, 0.4, 24), 0xb2b2a8, { p: [0, 0.2, 0], line: 1.2 }); part(t, G.torus(0.62, 0.05, 6.3, 28), STONE, { p: [0, 0.4, 0], r: [PI / 2, 0, 0], line: 0.7 }); part(t, G.cyl(0.36, 0.36, 0.02, 20), 0x1d1512, { p: [0, 0.405, 0], line: 0 }); for (let i = 0; i < 8; i++) part(t, G.box(0.03, 0.3, 0.02), 0x8a8a82, { p: [Math.sin(i * 0.785) * 0.7, 0.2, Math.cos(i * 0.785) * 0.7], r: [0, i * 0.785, 0], line: 0 }); for (const s of [-1, 1]) { part(t, G.cyl(0.05, 0.05, 0.7, 10), 0x8a5a3a, { p: [s * 0.95, 0.24, 0], r: [0, 0, PI / 2] }); part(t, G.cyl(0.045, 0.045, 0.34, 10), 0x8a5a3a, { p: [s * 1.24, 0.4, 0] }); } bake(t); g.visible = false; return g;
}
/** 茶しゃく（特大）。先は +x、柄は -x */
const scoop = () => { const g = group(null); part(g, G.round(1.7, 0.1, 0.05, 0.04), 0xd9a866, { p: [-0.95, 0, 0], r: [-PI / 2, 0, 0] }); part(g, G.round(0.5, 0.26, 0.05, 0.12), 0xd9a866, { p: [0.05, 0.05, 0], r: [-PI / 2, 0.35, 0] }); return bake(g); };

// ================================================================ 組み立て
export function build(root) {
  const keep = { ...M }; J.build(root); const o = M.tomo; o.root.removeFromParent(); dolls.delete(o); M.tomo = makeTomo(); E.sho = makeSho(); E.sei = makeSei(); M.all = M.all.map(d => d === o ? M.tomo : d); for (const d of [M.tomo, E.sho, E.sei]) { addDoll(d, root); d.root.visible = false; } E.sei.legs = undefined; M.all.push(E.sho, E.sei);
  E.pit = foamPit(); E.ladle = bigLadle(); M.cha.g.add(E.pit, E.ladle); E.hat = foamHat(); E.towel = towel(); E.mill = mill(); M.niwa.g.add(E.mill); E.scoop = scoop();
  mine = { ...M }; if (keep.cha) other = keep;
}
export function reset() {
  unpaint(); J.reset(); E.hat.removeFromParent(); E.towel.removeFromParent(); E.scoop.removeFromParent(); E.pit.visible = E.ladle.visible = E.mill.visible = false; C.star.visible = false; M.cha.wsk.rotation.set(0, 0, 0);
}
export const seat = k => J.seat(k);

// ================================================================ 講師の登場
const sen = () => C.sen, S = J.SPOTS, TUCK = { lx: 0.05, rx: 0.05, le: 0, re: 0, lz: 0, rz: 0, hide: 1 };
const LA = 0.957, IN = [0.0, 0.5, -0.55], OUT = [1.75, 0.5, -3.4]; // ひしゃくの向き・着く所・となりの部屋
const shut = () => { const r = M.cha; r.kama.visible = r.tools.visible = r.ro.visible = true; };
export const SPOTS = {
  石どうろう: S.Lantern, ししおどし: S.Shishi, にじり口: S.BackFirst, 掛け軸: S.Scroll, 大釜: S.Kettle, 天まどの茶せん: S.Whisk,
  // 畳がはね上がり、床下から、特大の茶せんで泡立てられて出てくる
  床下の泡: { place: 'cha', async in() {
    const p = E.pit, w = M.cha.wsk, X = -0.12, Z = -0.4, d = full([X, -1.9, Z], 0.98, [0, 0, 0], { ...TUCK, lx: -2.8, rx: -2.8, lz: -0.35, rz: 0.35 }); d.root.visible = false; M.cha.kama.visible = M.cha.tools.visible = false; M.oba.root.position.x = -0.85; p.visible = true; p.position.set(X, 0, Z); p.hole.visible = p.foam.visible = false; p.mat.rotation.x = 0; glide([0, 1.6, 3.1], [0, 0.95, -0.4], 0.22).catch(() => {});
    for (let i = 0; i < 2; i++) { audio.play('tatami'); shake(0.4); await tween(0.1, k => { p.mat.rotation.x = -0.14 * Math.sin(k * PI); }); } audio.play('fusumaBang'); shake(0.9); p.hole.visible = p.foam.visible = true; p.foam.scale.setScalar(0.4); await tween(0.13, k => { p.mat.rotation.x = -1.78 * k; }, ease.out);
    w.visible = d.root.visible = true; audio.play('whoosh'); audio.play('gulp'); let n = 0; await tween(0.62, k => { const y = -0.35 + Math.min(1, k * 1.5) * 1.05, a = k * 26; w.position.set(X, y, Z); w.rotation.set(PI, a, 0); d.root.position.set(X, y - 0.2, Z); d.root.rotation.y = -a; p.foam.scale.set(0.6 + k * 0.5, 0.6 + k * 1.1, 0.6 + k * 0.5); p.foam.rotation.y = a * 0.5; shake(0.25); if (k > n) { n += 0.16; debris([X, 0.6, Z + 0.3], 5, 4, [FOAM, GREEN, 0xe6f6b8], 0.28); } }, ease.lin);
    d.head.add(E.hat); audio.play('boing'); audio.play('crash', { volume: 0.4 }); d.set(STAND); move(w, { p: [X, -1.1, Z] }, 0.24, ease.in).then(() => { w.visible = false; }, () => {}); await jump(d.root, [0, 0, 0.45], 0.26, 0.55, [0, -PI * 10, 0]); d.root.rotation.set(0, 0, 0); d.rest(); pop(d); land(); puff([0, 0.3, 0.8], 6, 0.9); return d;
  }, async out() { const d = sen(), p = E.pit; d.stick.visible = false; audio.play('whoosh'); await jump(d.root, [-0.12, 0.1, -0.4], 0.2, 0.6); audio.play('gulp'); await move(d.root, { p: [-0.12, -1.9, -0.4] }, 0.16, ease.in); d.root.visible = false; await tween(0.12, k => { p.mat.rotation.x = -1.78 * (1 - k); p.foam.scale.y = 1.7 * (1 - k * 0.95); }, ease.in); audio.play('step'); shake(0.4); E.hat.removeFromParent(); p.visible = false; shut(); }, stop() { E.hat.removeFromParent(); E.pit.visible = false; M.cha.wsk.visible = false; M.cha.wsk.rotation.set(0, 0, 0); shut(); } },
  // 特大のひしゃくに、つかったまま運ばれて、ザバーッ
  特大のひしゃく: { place: 'cha', async in() {
    const l = E.ladle, r = M.cha, d = full([OUT[0], 0.28, OUT[2]], 1, [0, 0.2, 0], { ...TUCK, lx: -1.5, rx: -1.5, lz: -0.55, rz: 0.55, le: -0.3, re: -0.3, lk: 1.5, rk: 1.5 }); d.mood = 'calm'; d.look = null; r.kama.visible = r.tools.visible = false; M.host.root.position.set(1.75, 0, -1.0); l.visible = l.water.visible = true; l.rotation.order = 'YXZ'; l.rotation.set(0, LA, 0); d.head.add(E.towel); glide([0, 1.65, 3.1], [0.05, 0.95, -0.6], 0.25).catch(() => {});
    const at = (p, y = 0) => { l.position.set(p[0], p[1] + y, p[2]); d.root.position.set(p[0], p[1] + y - 0.55, p[2]); }; at(OUT); audio.play('fusumaBang'); await move(r.fus, { p: [2.5, 0, BZ - 0.08] }, 0.1); audio.play('slide'); await tween(0.5, k => { at(OUT.map((v, i) => v + (IN[i] - v) * k), Math.sin(k * 14) * 0.03); }, ease.out); audio.play('gulp', { volume: 0.5 }); d.look = view.pos; await wait(0.3); d.mood = 'glare';
    audio.play('whoosh'); d.snappy = 26; d.set({ lk: 0, rk: 0, lx: -2.7, rx: -2.7 }); let w = 0; await tween(0.3, k => { l.rotation.x = 1.5 * k; if (k > 0.4 && !w) { w = 1; l.water.visible = false; audio.play('crash', { volume: 0.5 }); debris([0.15, 0.8, 0.1], 12, 4, [0x9fe0f5, 0xd8f4ff, 0x6fc4e8], 0.5); jump(d.root, [0.05, 0, 0.45], 0.28, 0.45, [0, 0, 0]).catch(() => {}); } }, ease.in); await wait(0.24); d.root.rotation.set(0, 0, 0); d.snappy = 11; d.rest(); d.set(STAND); pop(d); land(); puff([0, 0.2, 0.8], 8, 1.1); move(l, { p: OUT, r: [0, LA, 0] }, 0.35, ease.in).then(() => { l.visible = false; }, () => {}); return d;
  }, async out() { const d = sen(), l = E.ladle, r = M.cha; d.stick.visible = false; l.visible = l.water.visible = true; l.rotation.set(0, LA, 0); audio.play('slide'); await tween(0.18, k => { l.position.set(...OUT.map((v, i) => v + (IN[i] - v) * k)); }, ease.out); await jump(d.root, [IN[0], -0.05, IN[2]], 0.2, 0.7); audio.play('gulp'); debris([0, 0.8, -0.2], 6, 3, [0x9fe0f5, 0xd8f4ff], 0.35); d.set({ lk: 1.5, rk: 1.5 }); await tween(0.26, k => { const p = IN.map((v, i) => v + (OUT[i] - v) * k); l.position.set(...p); d.root.position.set(p[0], p[1] - 0.55, p[2]); }, ease.in); d.root.visible = l.visible = false; E.towel.removeFromParent(); await move(r.fus, { p: [1.41, 0, BZ] }, 0.1); shut(); }, stop() { E.towel.removeFromParent(); E.ladle.visible = false; M.cha.fus.position.set(1.41, 0, BZ); shut(); } },
};

// ================================================================ ぶっ飛ぶ
const JP = { turn1: '1回……', turn2: '2回……', more: 'もっと 回す！', quiet: 'いい庭だなあ……' };
/** 英語版のぶっ飛びを、日本語のせりふで */
const jp = f => async () => { swapIn(); reset(); const keep = { ...TALK }, put = o => { for (const k in TALK) delete TALK[k]; Object.assign(TALK, o); }; put(JP); try { await f(); } finally { put(keep); } };
export const BLASTS = {
  特大の茶わん: jp(J.BLAST['Bowl top']),
  ししおどし: jp(J.BLAST.Kakon),
  // 茶うすで ひかれて 抹茶になり、茶しゃくで ポイ
  async 茶うす() {
    swapIn(); reset(); only('niwa'); lights('day'); flash('#fff', 1); const u = E.mill, n = M.niwa, d = C.self, Z = 0.7; n.lan.visible = n.shi.visible = false; u.visible = true; u.position.set(0, 0, Z); u.top.rotation.y = 0; d.root.visible = true; d.root.scale.setScalar(1); d.root.rotation.order = 'XYZ'; d.root.rotation.set(0, 0, 0); d.root.position.set(0, 0.42, Z); d.mood = 'shock'; d.look = view.pos; d.snappy = 26; d.rest(); d.set({ lk: 0, rk: 0, bow: 0, lx: -2.6, rx: -2.6, lz: -0.6, rz: 0.6 }, true);
    const h = put(M.hostUp, -1.24, 0, Z, 0), s = full([1.24, 0, Z], 1.0, [0, PI, 0], { hide: 1 }); s.mood = 'angry'; h.snappy = s.snappy = 30; cut([0, 2.35, 5.3], [0, 0.95, 0.5]); say(d, 'あの、これ 茶うす ですよね？'); await wait(0.95); say(h, 'いい 粉に なりそうです'); await wait(0.85); hush(); audio.bgm('doom');
    let a = 0, q = 0; const put2 = () => { u.top.rotation.y = -a; for (const [p, o] of [[h, PI], [s, 0]]) { const b = a + o; p.root.position.set(Math.cos(b) * 1.24, 0, Z + Math.sin(b) * 1.24); p.root.rotation.y = -b; const f = Math.sin(a * 7); p.set({ lx: -1.4, rx: -1.4, le: 0, re: 0, bow: 0.3, lk: f * 0.9, rk: -f * 0.9 }); } d.root.rotation.y = -a; };
    await tween(2.5, k => { a = k * k * 24; put2(); d.root.position.y = 0.42 - Math.max(0, k - 0.35) * 2.4; d.set({ lx: -2.6 + Math.sin(k * 50) * 0.4, rx: -2.6 - Math.sin(k * 50) * 0.4 }); shake(0.15 + k * 0.5); if (k > q) { q += 0.09; audio.play('slide', { volume: 0.4 }); const b = Math.random() * 6.28; debris([Math.sin(b) * 0.8, 0.35, Z + Math.cos(b) * 0.8], 5, 1.6, [GREEN, 0x6fa83a, FOAM], 0.25); } }, ease.lin);
    d.root.visible = false; audio.play('step'); audio.bgm(null, { fade: 0.1 }); s.set({ lk: 0, rk: 0, bow: 0 }); h.set({ lk: 0, rk: 0, bow: 0 }); put(h, -0.95, 0, Z - 1.0, 0.5); s.root.position.set(0.95, 0, Z - 1.0); s.root.rotation.y = -0.5; await wait(0.35); audio.play('boing'); paint(d, 0x86bc3c); d.root.visible = true; d.root.scale.setScalar(0.62); d.root.rotation.set(0, 0, 0); d.look = view.pos; d.mood = 'sleepy'; d.rest(); d.set({ lk: 0, rk: 0 }, true); await jump(d.root, [0, 0.18, Z + 0.88], 0.3, 0.5); puff([0, 0.4, Z + 1.0], 7, 0.8); h.look = s.look = d.head; say(d, '……ひきたて です'); await wait(1.0); hush();
    n.g.add(E.scoop); E.scoop.position.set(-1.9, 0.22, Z + 1.0); E.scoop.rotation.set(0, 0, 0); audio.play('slide'); await move(E.scoop, { p: [-0.05, 0.2, Z + 0.95] }, 0.25, ease.out); d.root.position.set(0, 0.26, Z + 0.95); d.mood = 'shock'; s.set({ lx: -2.6 }); say(s, '茶わんに 入れろ！'); await wait(0.6); hush(); audio.play('launch'); audio.play('boing'); shake(1.4); flash('#c6e27a', 0.7); puff([0, 0.5, Z + 1.1], 9, 1.4); debris([0, 0.6, Z + 0.9], 12, 6, [GREEN, FOAM], 0.35); move(E.scoop, { r: [0, 0, 1.1] }, 0.12, ease.out).catch(() => {}); await flyStar([0, 0.5, Z + 0.9], [1.8, 14, -25], { arc: 4.5, sec: 2.0, big: 1.4 }); unpaint(); s.root.visible = false; u.visible = false;
  },
};
export { M };
