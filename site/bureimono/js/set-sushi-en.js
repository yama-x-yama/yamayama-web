// SUSHI（英語）の世界：日本語のすし屋（set-sushi.js）をそのまま使い、回るベルト・配信者・スーツケースなどを足す
// set-sushi.js は、作った物を M という1つの入れ物に入れる。2つのステージでまざらないよう、
// 英語版で遊ぶ間だけ M の中身を英語版の物に入れかえ（swapIn）、終わったら日本語版の物にもどす（swapOut）
import { THREE, G, part, group, flat, bake, canvasTex } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { flash } from './ui.js';
import { C, full, jump, pop, land, STAND, puff, debris, only, lights } from './stage.js';
import * as J from './set-sushi.js';
import { M, TOP, sushi, wear } from './set-sushi.js';

/** 英語版だけの物 */
export const E = { on: false, ride: false, speed: 0, off: 0 };
let mine = null, jp = null;
export const swapIn = () => { if (mine && M.ct !== mine.ct) { jp = { ...M }; Object.assign(M, mine); } };
export const swapOut = () => { if (jp) Object.assign(M, jp); };
export const world = k => mine[k].g;

const PI = Math.PI, plane = (w, h) => new THREE.PlaneGeometry(w, h);
/** 字の板 */
export const sign = (parent, text, w, h, bg, fg, px, o = {}) => part(parent, plane(w, h), flat(0xffffff, { side: THREE.DoubleSide, map: canvasTex(Math.round(w * 600), Math.round(h * 600), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = '#1a1410'; c.lineWidth = 9; c.strokeRect(0, 0, W, H); c.fillStyle = fg; c.font = `900 ${px}px "Dela",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; text.split('\n').forEach((s, i, a) => c.fillText(s, W / 2, H / 2 + (i - (a.length - 1) / 2) * px * 1.1)); }) }), { line: 0, ...o });

// ================================================================ 配信者（どこの国の人でもない、とにかく声の大きい人）
function makeStreamer() {
  const d = P.doll({
    sit: true, top: 0x2fd07a, bottom: 0x2a2c44, hairColor: 0x7a3fe0, scale: 1.0,
    hair: (h, c) => { part(h, G.dome(0.29, 22, 0.55), c, { p: [0, 0.03, -0.03], r: [-0.45, 0, 0] }); for (let i = 0; i < 6; i++) part(h, G.cone(0.075, 0.2, 8), c, { p: [-0.2 + i * 0.08, 0.26 + (i % 2) * 0.04, 0.08], r: [0.5, 0, 0.5 - i * 0.2] }); part(h, G.torus(0.3, 0.028, PI, 20), 0x22242c, { p: [0, 0.02, 0] }); for (const s of [-1, 1]) part(h, G.cyl(0.1, 0.1, 0.08, 18), 0xff3f7a, { p: [s * 0.3, 0, 0], r: [0, 0, PI / 2] }); part(h, G.cap(0.01, 0.2, 6), 0x22242c, { p: [0.21, -0.15, 0.2], r: [1.2, 0, 0.6], line: 0.4 }); part(h, G.sphere(0.03, 8), 0x22242c, { p: [0.12, -0.2, 0.28] }); },
    extra: d => { part(d.body, G.torus(0.14, 0.055), 0x22b063, { p: [0, 0.54, -0.03], r: [PI / 2 - 0.2, 0, 0] }); part(d.body, G.sphere(0.075, 12), 0xffd21f, { p: [0, 0.32, 0.235], s: [1, 1, 0.3] }); },
  });
  const l = group(d.head, [0, 0.47, 0]); part(l, G.box(0.36, 0.15, 0.03), 0x22242c); sign(l, 'LIVE', 0.34, 0.135, '#e8202f', '#fff', 62, { p: [0, 0, 0.018] });
  // 自撮り棒：先にスマホと、丸いライト
  const s = d.stick = group(d.arms[1].hand); part(s, G.cyl(0.014, 0.018, 0.5, 8), 0x22242c, { p: [0, -0.26, 0] }); part(s, G.round(0.13, 0.25, 0.022, 0.025), 0x22242c, { p: [0, -0.54, 0], r: [-PI / 2, 0, 0] }); d.phone = part(s, G.torus(0.17, 0.022, 6.3, 24), 0xffffff, { p: [0, -0.53, 0], r: [PI / 2, 0, 0], flat: true });
  d.calm = () => { s.visible = false; d.rest(); d.set({ rz: 0.08 }); };
  d.film = () => { s.visible = true; d.look = d.phone; d.mood = 'happy'; d.set({ rx: -1.75, re: -0.15, rz: 0.35, lx: -2.3, le: -0.9, lz: -0.5 }); };
  return d;
}

// ================================================================ 回るベルト
const LINE = [['maguro'], ['tamago'], ['maguro', 1], ['ebi'], ['maguro'], ['ika'], ['ikura', 1], ['maguro'], ['aji'], ['man']];
const GAP = 0.62, LEN = LINE.length * GAP, BY = 0.115;
function makeBelt() {
  const b = E.belt = group(M.ct.g, [0, TOP, 0.5]), st = group(b); part(st, G.box(5.7, 0.11, 0.62), 0x4a505c, { p: [0.1, 0.055, 0] }); for (const s of [-1, 1]) part(st, G.box(5.7, 0.045, 0.035), 0xe3e7ec, { p: [0.1, 0.125, s * 0.315] }); part(st, G.box(5.7, 0.05, 0.02), 0xd8343a, { p: [0.1, 0.055, 0.315] }); bake(st);
  E.slats = group(b); for (let i = 0; i < 38; i++) part(E.slats, G.box(0.02, 0.004, 0.56), 0x2c3038, { p: [-2.9 + i * 0.155, 0.113, 0], line: 0 }); bake(E.slats);
  const COL = [0xe8453c, 0x2f7fc0, 0xffd21f, 0x3f9a5a];
  // kind:ネタ flag:ほかの人の注文
  E.plates = LINE.map(([kind, flag], i) => { const g = group(b), q = group(g); part(q, G.cyl(0.19, 0.12, 0.035, 20), COL[i % 4], { p: [0, 0.018, 0] }); part(q, G.cyl(0.145, 0.145, 0.006, 20), 0xffffff, { p: [0, 0.037, 0], line: 0 }); bake(q); g.kind = kind; g.flag = !!flag; g.i = i; g.food = group(g); if (kind !== 'man') sushi(kind, g.food, [0, 0.038, 0], 1.2); else q.scale.setScalar(1.6); if (flag) { const f = group(g, [0.12, 0.03, -0.08]); part(f, G.cyl(0.008, 0.008, 0.34, 6), 0x5a3a26, { p: [0, 0.17, 0], line: 0.6 }); sign(f, 'ORDER', 0.22, 0.12, '#e8202f', '#fff', 34, { p: [0.1, 0.29, 0] }); } return g; });
  // お茶用の、熱いお湯の出る口
  const t = E.tap = group(b, [-0.1, 0, -0.4]); part(t, G.box(0.09, 0.2, 0.07), 0xc9d0d8, { p: [0, 0.1, 0] }); part(t, G.round(0.2, 0.2, 0.12, 0.04), 0xe9edf0, { p: [0, 0.28, 0] }); part(t, G.cyl(0.05, 0.05, 0.05, 16), 0x15161b, { p: [0, 0.3, 0.075], r: [PI / 2, 0, 0] }); part(t, G.cap(0.016, 0.07, 8), 0x9aa3ad, { p: [0, 0.18, 0.1], r: [0.5, 0, 0] }); part(t, G.sphere(0.018, 10), 0xe8202f, { p: [0.07, 0.35, 0.06], line: 0.4 }); bake(t);
  b.visible = false;
}
/** ベルトの上の x（右から左へ流れる） */
const beltX = g => { let x = (g.i * GAP - E.off) % LEN; if (x < -LEN / 2) x += LEN; if (x > LEN / 2) x -= LEN; return x; };
export function flow(dt) {
  if (!E.on || !E.belt.visible) return; E.off += dt * E.speed; E.slats.position.x = -(E.off % 0.155);
  for (const g of E.plates) {
    if (g.held) continue; const x = beltX(g); if (g.gone && x > 2.6) g.gone = 0; g.position.set(x, BY, 0); g.visible = !g.gone && Math.abs(x - (E.hole ?? 99)) > 0.6;
    if (g.kind === 'man') { const d = E.streamer; g.visible &&= E.ride; if (E.ride) { d.root.visible = g.visible; d.root.position.set(x, TOP + BY + 0.03, 0.5); d.root.rotation.set(0, Math.sin(E.off * 1.4) * 0.35, 0); d.root.scale.setScalar(0.7); } }
  }
}
/** 左のおくの席の人をかえる */
const guest = d => { E.streamer.root.visible = E.grandpa.root.visible = false; M.joren = mine.joren = d; };
/** ベルトを出す（配信者も回っている） */
export function beltOn(speed = 0.55) { E.on = E.ride = true; E.speed = speed; E.hole = undefined; E.belt.visible = true; E.belt.position.y = TOP; E.tap.visible = true; guest(E.grandpa); const j = E.grandpa; j.root.visible = true; j.root.position.set(-0.98, 0.52, -0.62); j.root.rotation.set(0, 0.95, 0); j.root.scale.setScalar(1); j.rest(); j.set({ rx: -0.9, re: -1.5, rz: 0.1, bow: 0 }); M.ct.geta.visible = M.ct.tea.visible = false; E.streamer.film(); E.plates.forEach(g => { g.held = 0; g.rotation.set(0, 0, 0); }); flow(0); }
export function beltOff() { E.on = E.ride = false; E.speed = 0; E.hole = undefined; E.belt.visible = false; guest(E.streamer); M.ct.tea.visible = true; E.plates.forEach(g => { g.gone = g.held = 0; g.rotation.set(0, 0, 0); }); }

/** 席にもどす（日本語版の seat ＋ 英語版の人） */
export function seat(place) {
  J.seat(place); M.tsure.camera.visible = false; if (place !== 'counter') return;
  M.tsure.root.rotation.y = -0.75; M.tsure.root.position.set(0.72, 0.52, 1.0); E.streamer.film(); if (E.on) { M.ct.geta.visible = M.ct.tea.visible = false; flow(0); }
}

// ================================================================ 小物
function props() {
  // スーツケース（レジの横においた、自分の荷物）。ふたは手前に開く
  const c = E.case = group(M.reji.g), k = group(c), B = 0xf2a81d; part(k, G.box(0.86, 1.16, 0.04), B, { p: [0, 0.68, -0.24] }); for (const s of [-1, 1]) part(k, G.box(0.05, 1.16, 0.46), B, { p: [s * 0.42, 0.68, 0] }); for (const y of [0.12, 1.24]) part(k, G.box(0.86, 0.05, 0.46), B, { p: [0, y, 0] }); part(k, G.box(0.76, 1.06, 0.02), 0x3a2418, { p: [0, 0.68, -0.2], line: 0 }); for (const [x, z] of [[-0.34, 0.16], [0.34, 0.16], [-0.34, -0.16], [0.34, -0.16]]) part(k, G.sphere(0.055, 10), 0x22242c, { p: [x, 0.055, z] }); for (const s of [-1, 1]) part(k, G.cap(0.014, 0.3, 6), 0x9aa3ad, { p: [s * 0.14, 1.42, -0.18] }); part(k, G.cap(0.026, 0.26, 8), 0x22242c, { p: [0, 1.58, -0.18], r: [0, 0, PI / 2] }); bake(k);
  const l = E.lid = group(c, [-0.43, 0.68, 0.25]); part(l, G.round(0.88, 1.18, 0.07, 0.07), B, { p: [0.43, 0, 0] }); for (const y of [-0.3, 0, 0.3]) part(l, G.box(0.7, 0.03, 0.02), 0xd98f10, { p: [0.43, y, 0.04], line: 0.4 }); for (const y of [-0.38, 0.38]) part(l, G.box(0.05, 0.12, 0.04), 0xe9edf0, { p: [0.84, y, 0.03] }); part(l, G.sphere(0.09, 14), 0x2f7fc0, { p: [0.64, -0.17, 0.05], s: [1, 1, 0.2] }); part(l, G.sphere(0.07, 14), 0xff6fa0, { p: [0.24, -0.2, 0.05], s: [1.3, 0.8, 0.2] }); bake(l); sign(l, 'I LOVE\nFISH', 0.3, 0.2, '#fff', '#e8202f', 44, { p: [0.32, 0.16, 0.062], r: [0, 0, 0.12] });
  // 皿にかぶせる、すきとおったふた
  const d = E.dome = group(M.ct.g); part(d, G.dome(0.62, 26, 0.5), new THREE.MeshBasicMaterial({ color: 0xd6f2ff, transparent: true, opacity: 0.34, depthWrite: false }), { s: [1, 2.05, 0.8], line: 0 }); part(d, G.torus(0.62, 0.022, 6.3, 30), 0xffffff, { r: [PI / 2, 0, 0], s: [1, 0.8, 1] }); part(d, G.sphere(0.06, 12), 0xe8202f, { p: [0, 1.32, 0] }); d.visible = false;
  // のれんの布で作る、パチンコ
  const s = E.sling = group(M.ext.g); E.bands = [-1, 1].map(() => part(s, G.box(1, 0.46, 0.03), 0x2f5fae)); E.pad = part(s, G.box(0.62, 0.52, 0.05), 0x1f3f7a); for (const q of [-1, 1]) part(s, G.torus(0.09, 0.03), 0xd9b45a, { p: [q * 0.93, 1.2, 0.3], r: [PI / 2, 0, 0] }); s.visible = false;
}
function sling(z, y = 1.2) { const a = 0.93, b = 0.28; E.pad.position.set(0, y, z); E.bands.forEach((m, i) => { const s = i ? 1 : -1, dx = a - b, dz = 0.32 - z; m.scale.x = Math.hypot(dx, dz); m.position.set(s * (a + b) / 2, y, (z + 0.32) / 2); m.rotation.y = -s * Math.atan2(dz, dx); }); }

export function build(root) {
  const keep = M.ct ? { ...M } : null; J.build(root); E.grandpa = M.joren; E.streamer = makeStreamer(); addDoll(E.streamer, root); M.all.push(E.streamer); mine = { ...M }; jp = keep;
  makeBelt(); props(); onFrame(dt => { if (M.ct === mine.ct && M.ct.g.visible) flow(dt); });
}
export function reset() { J.reset(); beltOff(); E.dome.visible = E.sling.visible = false; E.lid.rotation.y = 0; E.case.visible = true; E.case.rotation.set(0, -0.22, 0); E.case.position.set(0.72, 0, 0.35); }

// ================================================================ 講師の登場（日本語版の12か所 ＋ 新しい3つ）
const sen = () => C.sen;
const SEIZA = { lx: -0.75, rx: -0.75, le: -1.55, re: -1.55, lz: 0.42, rz: -0.42, lk: -1.5, rk: -1.5, hide: 1 };
export const SPOTS = {
  ...J.SPOTS,
  // スーツケースが前にあると講師がかくれるので、どけておく
  米ぶくろ: { ...J.SPOTS.米ぶくろ, async in() { E.case.visible = false; return J.SPOTS.米ぶくろ.in(); }, async out() { await J.SPOTS.米ぶくろ.out(); E.case.visible = true; } },
  // ベルトで、皿にのって回ってくる。ふたが飛ぶ
  Belt: { place: 'counter', only: 1, async in() {
    if (!E.on) beltOn(0); const o = E.dome, k = 0.86, d = full([2.6, 0, 0.5], k, [0, 0, 0], SEIZA), pl = M.plate, put = x => { d.root.position.set(x, TOP + BY + 0.07 - 0.55 * k, 0.5); o.position.set(x, TOP + BY + 0.08, 0.5); pl.position.set(x, TOP + BY, 0.5); E.hole = x; };
    E.was = E.speed; pl.visible = o.visible = true; pl.scale.setScalar(1.05); pl.rotation.set(0, 0, 0); o.rotation.set(0, 0, 0); put(2.6); M.taisho.look = d.head; glide([0.0, 1.72, 2.75], [0.0, 1.38, 0.3], 0.35).catch(() => {}); audio.play('slide'); let n = 0;
    await tween(0.85, q => { put(2.6 - 2.55 * q); E.speed = 3.2 * (1 - q); if (q > n * 0.25) { n++; audio.play('cup', { volume: 0.6 }); } }, ease.out); E.speed = 0; shake(0.5); audio.play('boing'); jump(o, [0.9, 3.2, -0.4], 0.4, 0.5, [0, 0, -2.5]).then(() => { o.visible = false; }, () => { o.visible = false; }); debris([0.05, 1.9, 0.6], 6, 3, [0xffffff, 0xd6f2ff], 0.3); await wait(0.1); d.set({ lx: -0.3, rx: -0.3, le: -0.5, re: -0.5 }); pop(d); return d;
  }, async out() { const d = sen(), pl = M.plate, y = d.root.position.y; d.stick.visible = false; d.set(SEIZA); audio.play('slide'); await tween(0.4, q => { const x = 0.05 - 2.7 * q; d.root.position.set(x, y, 0.5); pl.position.x = E.hole = x; E.speed = 5 * q; }, ease.in); pl.visible = false; E.hole = undefined; E.speed = E.was; } },
  // 台の上の大きなまぐろが、立ち上がる。着ぐるみだった
  Tuna: { place: 'counter', async in() {
    const t = M.tuna; t.visible = true; t.scale.setScalar(1.55); t.position.set(-0.1, 1.28, -1.55); t.rotation.set(0, 0.12, 0); M.taisho.root.position.set(1.2, 0, -0.5); M.minarai.root.position.set(1.35, 0, -1.6); flash('#1a1410', 0.9); cut([-0.1, 1.62, 1.3], [-0.1, 1.35, -1.5]); glide([-0.1, 1.6, 1.0], [-0.1, 1.4, -1.5], 0.4).catch(() => {});
    audio.play('step'); await wait(0.22); for (let i = 0; i < 2; i++) { audio.play('slide', { volume: 0.5 }); await tween(0.15, k => { t.rotation.z = Math.sin(k * PI) * 0.2 * (i ? -1 : 1); }); } audio.play('boing'); await tween(0.28, k => { t.rotation.set(0, 0.12 * (1 - k), k * PI / 2); t.position.y = 1.28 + k * 0.12; }, ease.back); shake(0.6);
    const d = full([-0.1, 0, -1.5], 1.06, [0, 0, 0], { lx: 0.05, rx: 0.05, le: 0, re: 0, lz: 0, rz: 0, hide: 1 }); wear('fishhat'); await wait(0.12); audio.play('whoosh'); await move(t, { p: [-0.1, -1.6, -1.45] }, 0.26, ease.in); t.visible = false; audio.play('step'); shake(0.6); puff([-0.1, 1.0, -1.2], 7, 1); d.rest(); pop(d); return d;
  }, async out() { const t = M.tuna, d = sen(); d.stick.visible = false; d.set({ lx: 0.05, rx: 0.05, le: 0, re: 0, lz: 0, rz: 0 }); t.visible = true; t.rotation.set(0, 0, PI / 2); t.position.set(-0.1, -1.6, -1.5); audio.play('whoosh'); await move(t, { p: [-0.1, 1.4, -1.5] }, 0.2, ease.out); d.root.visible = false; wear('fishhat', false); await move(t, { p: [-0.1, -1.6, -1.5] }, 0.18, ease.in); t.visible = false; } },
  // 自分のスーツケースの中に、折りたたまれて入っていた
  Suitcase: { place: 'reji', async in() {
    const c = E.case, d = full([0.7, -0.62, 0.3], 1.0, [0, -0.15, 0], { bow: 1.2, lx: -1.2, rx: -1.2, le: -1.2, re: -1.2, lk: -1.4, rk: -1.4, hide: 1 }); d.root.visible = false; glide([0.12, 1.5, 3.35], [0.45, 1.05, 0.5], 0.35).catch(() => {}); await wait(0.15);
    for (let i = 0; i < 3; i++) { audio.play(i % 2 ? 'chopsticks' : 'step'); shake(0.3); await tween(0.12, k => { c.rotation.z = Math.sin(k * PI) * (i % 2 ? -0.13 : 0.13); }); } audio.play('glass', { volume: 0.6 }); audio.play('fusumaBang'); shake(0.9); d.root.visible = true; move(E.lid, { r: [0, -2.3, 0] }, 0.16, ease.out).catch(() => {}); puff([0.7, 0.7, 0.8], 7, 0.9); debris([0.7, 0.8, 0.7], 8, 4, [0xf2a81d, 0xef6f9a, 0xffffff], 0.4);
    await move(d.root, { p: [0.62, -0.45, 0.8] }, 0.18, ease.out); audio.play('boing'); d.set(STAND); d.rest(); await move(d.root, { p: [0.52, 0, 1.0] }, 0.2, ease.back); pop(d); land(); return d;
  }, async out() { const d = sen(); d.stick.visible = false; d.set({ bow: 1.2, lx: -1.2, rx: -1.2, lk: -1.4, rk: -1.4 }); await move(d.root, { p: [0.62, -0.5, 0.8] }, 0.14, ease.in); await move(d.root, { p: [0.7, -0.62, 0.3] }, 0.12, ease.in); await move(E.lid, { r: [0, 0, 0] }, 0.12, ease.in); d.root.visible = false; audio.play('step'); shake(0.4); } },
};

// ================================================================ ぶっ飛ぶ
const clean = () => { beltOff(); lights('night'); E.dome.visible = M.tuna.visible = M.plate.visible = false; M.ct.fdoor.rotation.y = 0; };
const from = f => async () => { clean(); await f(); };
export const BLAST = {
  // のれんを引っぱって、パチンコで月まで飛ばす
  async Slingshot() {
    clean(); only('ext'); flash('#fff', 1); const x = M.ext, d = C.self, T = [M.taisho, M.minarai]; M.all.forEach(q => { q.root.visible = false; }); x.doors[0].position.x = -1.32; x.doors[1].position.x = 1.32; x.noren.forEach(n => { n.visible = false; }); E.sling.visible = true;
    T.forEach((q, i) => { q.root.visible = true; q.root.rotation.set(0, i ? -0.35 : 0.35, 0); q.root.scale.setScalar(q.o.scale ?? 1); q.look = d.head; q.mood = 'happy'; q.rest(); q.set({ lx: -1.5, rx: -1.5, le: -0.2, re: -0.2, bow: -0.15, lk: 0, rk: 0 }, true); });
    d.root.visible = true; d.root.rotation.order = 'XYZ'; d.root.rotation.set(0, 0, 0); d.root.scale.setScalar(1); d.mood = 'shock'; d.look = view.pos; d.set({ lx: -0.6, rx: -0.6, lz: -1.1, rz: 1.1, le: 0, re: 0, lk: -1.1, rk: -1.1, bow: 0 }, true); const pull = z => { sling(z - 0.24); d.root.position.set(0, 0.34, z); T.forEach((q, i) => q.root.position.set(i ? 0.56 : -0.56, 0.05, z - 0.72)); }; let z = 0.45; pull(z); cut([0.4, 1.6, 3.7], [0, 1.18, -0.2]);
    for (const to of [-0.1, -0.55, -1.05]) { audio.play('slide'); const a = z; await tween(0.3, k => { pull(a + (to - a) * k); shake(0.25); }, ease.out); z = to; await wait(0.12); }
    T.forEach(q => { q.look = view.pos; }); audio.play('tick'); await wait(0.22); audio.play('tickFast'); await wait(0.3); audio.play('boing'); audio.play('launch'); audio.bgm('doom'); shake(1.4); d.look = null; d.set({ lx: -2.9, rx: -2.9, lz: -0.2, rz: 0.2, lk: 0.2, rk: 0.2 }, true); d.root.rotation.x = 1.2; T.forEach(q => q.set({ lx: -2.8, rx: -2.8 }));
    await tween(0.3, k => { d.root.position.set(0.1 * k, 0.6 + k * 1.2, -1.05 + k * 5.4); sling(-1.29 + Math.min(1, k * 2.4) * 2.1); }, ease.in);
    flash('#fff', 1); E.sling.visible = false; T.forEach(q => { q.root.visible = false; }); const A = [6.1, 9.8, -19.6], B = [6.45, 11.35, -24.35]; d.root.rotation.set(0, 0, 0); cut([6.1, 11.9, -20.4], [6.45, 12.25, -26]); audio.play('whoosh', { length: 0.9 });
    await tween(0.95, k => { d.root.position.set(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k + Math.sin(k * PI) * 1.5, A[2] + (B[2] - A[2]) * k); d.root.rotation.set(k * 18.85, PI * k, k * 12.57); }, ease.lin);
    audio.play('crash'); audio.play('boing', { delay: 0.05 }); shake(1.3); flash('#fff', 0.7); d.root.rotation.set(0, PI, 0.15); d.root.scale.set(1.15, 1.1, 0.25); d.set({ lx: 0, rx: 0, lz: -2.4, rz: 2.4, lk: -0.1, rk: -0.1 }, true); puff([6.4, 12.2, -24], 9, 2); await wait(0.6); audio.play('slide'); await tween(0.9, k => { d.root.position.y = B[1] - k * 0.75; d.root.rotation.z = 0.15 + Math.sin(k * 9) * 0.1; }, ease.in); audio.play('twinkle'); await wait(0.35); x.noren.forEach(n => { n.visible = true; });
  },
  'Belt launch': from(J.BLAST.回りだす), 'Tub rocket': from(J.BLAST.すし桶で発射), 'Trap door': from(J.BLAST.床が抜ける),
};
