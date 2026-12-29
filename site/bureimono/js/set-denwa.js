// 電話番の場所：会社の事務所（自分の机と、特大の電話機）。人物、講師の登場、ぶっ飛び
import { THREE, G, part, group, bake, flat, canvasTex } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { C, full, jump, land, debris, puff, flyStar, splat, only, HID, pop, STAND, DIVE } from './stage.js';
import { flash, hush } from './ui.js';

export const M = {};
const PI = Math.PI, V3 = THREE.Vector3;
export const COL = { WHITE: 0xfffdf6, WOOD: 0xd9a066, DARK: 0x2b3244, SKY: 0x9fdcf5, RED: 0xe0343a, YEL: 0xffd21f, PINK: 0xf7a8bf, LEAF: 0x4fa04a, NAVY: 0x34507a, SILVER: 0xdde2e8, STEEL: 0x9fb0c0, ORANGE: 0xf08a2a, MINT: 0x9fd8c4 };
const { WHITE, WOOD, DARK, SKY, RED, YEL, PINK, LEAF, NAVY, SILVER, STEEL, ORANGE, MINT } = COL;
const plane = (w, h) => new THREE.PlaneGeometry(w, h);
export const text = (s, w, h, bg, fg, px, f = '"Dela","Zen"') => canvasTex(w, h, c => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${px}px ${f},sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; s.split('\n').forEach((t, i, L) => c.fillText(t, w / 2, h / 2 + (i - (L.length - 1) / 2) * px * 1.2)); });
export const card = (parent, w, h, t, p, r) => part(parent, plane(w, h), flat(0xffffff, { map: t }), { p, r, line: 0 });
export function board(parent, w, h, t, p, r, back = DARK) { const g = group(parent, p, r); part(g, G.box(w + 0.05, h + 0.05, 0.03), back, { p: [0, 0, -0.02] }); card(g, w, h, t, [0, 0, 0.002]); return g; }

// ---------------------------------------------------------------- 寸法
export const DESK = 0.74, PH = [0.12, DESK, -0.28], EAR = [0, 0.34, 0.12];
export const HOME = [[0, 1.6, 1.6], [0, 1.24, -0.6]], WIDE = [[0, 1.75, 3.0], [0, 1.2, 0]];
const REST = [[0, 0.4, -0.12], [PI / 2, 0, -PI / 2]], UP = [[-0.56, 0.51, 0.14], [-0.1, 0.32, 0.05]];
/** 部屋から外の電柱までの線（道すじ） */
const inWire = new THREE.CatmullRomCurve3([[0.42, 0.82, -0.5], [0.62, 0.95, -1.3], [0.6, 0.98, -2.4], [0.95, 1.1, -3.6], [1.25, 1.55, -4.4], [1.9, 2.3, -6.6], [2.5, 3.2, -9]].map(a => new V3(...a)));
const outWire = new THREE.CatmullRomCurve3([[2.5, 3.2, -9], [4.6, 2.75, -10], [6.8, 2.75, -11], [9, 3.3, -12]].map(a => new V3(...a)));
export const wire = { in: inWire, out: outWire };

// ---------------------------------------------------------------- 電話機
function handset(parent) {
  const g = group(parent), c = 0xc4242c; part(g, G.round(0.17, 0.72, 0.13, 0.07), c, { p: [0, 0, -0.03] });
  for (const s of [-1, 1]) { part(g, G.cyl(0.175, 0.15, 0.13, 24), c, { p: [0, s * 0.34, 0.03], r: [PI / 2, 0, 0] }); part(g, G.torus(0.15, 0.018), 0x8f161e, { p: [0, s * 0.34, 0.098], line: 0.5 }); part(g, G.cyl(0.14, 0.14, 0.012, 22), 0x3a2028, { p: [0, s * 0.34, 0.096], r: [PI / 2, 0, 0], line: 0 }); for (let i = 0; i < 7; i++) { const a = i * 1.047, r = i ? 0.08 : 0; part(g, G.sphere(0.02, 8), 0x120d0a, { p: [Math.cos(a) * r, s * 0.34 + Math.sin(a) * r, 0.1], s: [1, 1, 0.4], line: 0 }); } }
  bake(g); return g;
}
function phone(parent) {
  const g = M.phone = group(parent, PH), b = M.pbody = group(g); part(b, G.round(0.84, 0.56, 0.16, 0.1), RED, { p: [0, 0.08, 0], r: [-PI / 2, 0, 0] }); part(b, G.round(0.76, 0.4, 0.1, 0.06), 0xf2545a, { p: [0, 0.19, 0.08], r: [-1.12, 0, 0] });
  for (const s of [-1, 1]) { part(b, G.round(0.13, 0.2, 0.2, 0.04), RED, { p: [s * 0.17, 0.26, -0.14] }); part(b, G.round(0.04, 0.1, 0.22, 0.015), 0x8f161e, { p: [s * 0.17, 0.36, -0.13], line: 0.5 }); }
  const F = group(b, [0, 0.235, 0.105], [0.45, 0, 0]); for (let i = 0; i < 12; i++) part(F, G.round(0.082, 0.056, 0.03, 0.012), WHITE, { p: [-0.21 + (i % 3) * 0.1, 0.013, -0.105 + (i / 3 | 0) * 0.07], r: [-PI / 2, 0, 0], line: 0.6 });
  part(F, G.round(0.2, 0.09, 0.03, 0.015), 0xb8f0b0, { p: [0.21, 0.013, -0.09], r: [-PI / 2, 0, 0], line: 0.6 }); part(F, G.round(0.2, 0.085, 0.035, 0.02), YEL, { p: [0.21, 0.015, 0.06], r: [-PI / 2, 0, 0], line: 0.7 }); bake(b);
  M.keys = card(g, 0.29, 0.27, canvasTex(290, 270, c => { c.fillStyle = '#2b3244'; c.font = '900 44px "Zen",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; '123456789*0#'.split('').forEach((k, i) => c.fillText(k, 46 + (i % 3) * 100, 32 + (i / 3 | 0) * 70)); }), [-0.11, 0.263, 0.112], [-PI / 2 + 0.45, 0, 0]); M.keys.material.transparent = true; card(g, 0.15, 0.06, text('保留', 150, 60, '#ffd21f', '#2b3244', 46), [0.21, 0.248, 0.178], [-PI / 2 + 0.45, 0, 0]);
  M.lamp = part(g, G.sphere(0.045, 12), flat(0xff5a3a), { p: [0.34, 0.3, -0.18] });
  M.legs = [-1, 1].map(s => { const l = group(g, [s * 0.22, 0.04, 0]); part(l, G.cap(0.035, 0.22, 8), 0xffd3a8, { p: [0, -0.14, 0] }); part(l, G.sphere(0.075, 12), YEL, { p: [0, -0.29, 0.03], s: [0.9, 0.6, 1.5] }); l.visible = false; return bake(l); });
  M.bolts = group(g, [0, 0.45, -0.05]); for (let i = 0; i < 7; i++) { const a = -0.25 + i / 6 * 3.64; part(M.bolts, G.cone(0.035, 0.18, 4), YEL, { p: [Math.cos(a) * 0.62, Math.sin(a) * 0.4, 0], r: [0, 0, a - PI / 2], flat: true, line: 0.7 }); } M.bolts.visible = false; { const m = M.bolts; m.children.forEach(q => { q.userData.k = 1; }); }
  M.hs = handset(g); const h = P.hand(-1); h.curl = 0.95; h.thumb = 0.9; h.update(1); M.grip = bake(h.root); g.add(M.grip); M.hs.add(M.grip); M.grip.position.set(-0.03, -0.06, 0.09); M.grip.rotation.set(-0.5, 0.2, 0.35); M.grip.scale.setScalar(1.25);
  const pts = []; for (let i = 0; i <= 150; i++) { const a = i / 150 * PI * 2 * 14; pts.push(new V3(Math.cos(a) * 0.036, i / 150, Math.sin(a) * 0.036)); } M.coil = part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 190, 0.011, 5), 0xc4242c, { line: 0.4 });
}
const up = new V3(0, 1, 0), va = new V3(), vb = new V3();
/** くるくるの線を、電話機から b（電話機の中の座標）までのばす */
export function coil(b, w = 1) { va.set(-0.4, 0.07, 0.12); vb.set(...b).sub(va); const l = vb.length(); M.coil.position.copy(va); M.coil.scale.set(w, l, w); M.coil.quaternion.setFromUnitVectors(up, vb.normalize()); }
const hsBottom = () => { M.hs.updateMatrix(); return new V3(0, -0.46, -0.02).applyMatrix4(M.hs.matrix).toArray(); };
export const down = () => { M.hs.position.set(...REST[0]); M.hs.rotation.set(...REST[1]); M.hs.scale.setScalar(1); M.gripOn = false; coil(hsBottom()); };
/** 受話器を立てる（話している時の形） */
export async function lift(sec = 0.3, grip = true) { audio.play('cup'); const p = M.hs.position.clone(), r = [M.hs.rotation.x, M.hs.rotation.y, M.hs.rotation.z]; M.gripOn = grip; await tween(sec, k => { M.hs.position.lerpVectors(p, va.set(...UP[0]).clone(), k); M.hs.position.y += Math.sin(k * PI) * 0.12; M.hs.rotation.set(...r.map((v, i) => v + (UP[1][i] - v) * k)); coil(hsBottom()); }, ease.out); }
/** 受話器を k（0〜1）だけ持ち上げた形にする（リズムの場面で使う） */
export const lifted = k => { M.gripOn = k > 0.3; M.hs.position.lerpVectors(va.set(...REST[0]).clone(), vb.set(...UP[0]).clone(), k); M.hs.position.y += Math.sin(k * PI) * 0.12; M.hs.rotation.set(...REST[1].map((v, i) => v + (UP[1][i] - v) * k)); coil(hsBottom()); };
export async function hang(sec = 0.3) { const p = M.hs.position.clone(), r = [M.hs.rotation.x, M.hs.rotation.y, M.hs.rotation.z]; await tween(sec, k => { M.hs.position.lerpVectors(p, new V3(...REST[0]), k); M.hs.position.y += Math.sin(k * PI) * 0.15; M.hs.rotation.set(...r.map((v, i) => v + (REST[1][i] - v) * k)); coil(hsBottom()); }, ease.in); down(); }
/** 受話器の穴の場所（部屋の座標） */
export const ear = (z = 0) => M.hs.localToWorld(new V3(EAR[0], EAR[1], EAR[2] + z));
export const voice = () => ear(0.05).add(new V3(0.02, 0.2, 0));
/** 電話の相手が、受話器の穴から 上半身を出す */
export async function emerge(d, o = {}) {
  const s = o.s ?? 0.55, r = [o.rx ?? 0.75, o.ry ?? 0.1, o.rz ?? -0.1]; M.hs.add(d.root); d.root.visible = true; d.legs?.forEach(l => { l.visible = false; }); d.root.rotation.set(...r); d.snappy = 20; const off = new V3(0, 0.62 * s, 0).applyEuler(d.root.rotation);
  const put = (k, w) => { d.root.scale.set(s * w, s * k, s * w); d.root.position.set(EAR[0], EAR[1], EAR[2] - 0.04).addScaledVector(off, -k); }; put(0.05, 0.2); d.set({ bow: -0.15, lx: -2.7, rx: -2.7, lz: 0.15, rz: -0.15, le: 0, re: 0 }, true); d.update(0.001); audio.play('whoosh'); audio.play('gulp', { count: 1 });
  await tween(o.sec ?? 0.36, k => put(0.05 + k * 0.95, 0.35 + k * 0.65), ease.back); audio.play('boing', { volume: 0.7 }); d.rest(); d.set({ bow: -0.15 }); return d;
}
export async function sink(d, sec = 0.25) { const s = d.root.scale.x, p = d.root.position.clone(), h = new V3(...EAR); audio.play('gulp', { count: 1 }); await tween(sec, k => { d.root.scale.setScalar(s * (1 - k * 0.95)); d.root.position.lerpVectors(p, h, k); }, ease.in); d.root.visible = false; }

let rs = null;
/** 電話が鳴る（机ごと はねる） */
export function ring(on, k = 1) {
  rs?.(); rs = null; if (!on) { M.desk.position.y = 0; M.phone.rotation.z = 0; M.bolts.visible = false; M.lamp.scale.setScalar(1); if (M.hs.rotation.x > 1) M.hs.position.y = REST[0][1]; return; }
  let t = 0, last = -1; rs = onFrame(dt => { t += dt; const u = t % 1, a = u < 0.62 ? 1 : 0, n = Math.floor(t); if (n !== last) { last = n; audio.play('bell'); audio.play('chimeSpam', { volume: 0.5 }); shake(0.35 * k); } M.desk.position.y = a * Math.abs(Math.sin(t * 30)) * 0.05 * k; M.phone.rotation.z = a * Math.sin(t * 48) * 0.06 * k; M.hs.position.y = REST[0][1] + a * Math.abs(Math.sin(t * 36)) * 0.07; M.bolts.visible = !!a; M.bolts.scale.setScalar(1 + Math.sin(t * 40) * 0.08); M.lamp.scale.setScalar(a ? 1.5 : 1); });
}

// ---------------------------------------------------------------- 人物
const tie = (d, c, w = 0xffffff) => { part(d.body, G.box(0.13, 0.32, 0.02), w, { p: [0, 0.38, 0.2], r: [-0.14, 0, 0], line: 0.4 }); if (c) part(d.body, G.box(0.055, 0.3, 0.02), c, { p: [0, 0.36, 0.218], r: [-0.14, 0, 0], line: 0.5 }); };
const lapel = (d, c) => { for (const s of [-1, 1]) part(d.body, G.box(0.08, 0.3, 0.025), c, { p: [s * 0.1, 0.38, 0.195], r: [-0.15, s * 0.3, s * -0.3], line: 0.6 }); };
const mus = (d, c) => { for (const s of [-1, 1]) part(d.head, G.cap(0.028, 0.08, 8), c, { p: [s * 0.055, -0.085, 0.262], r: [0, 0, PI / 2 + s * 0.3], line: 0.4 }); };
const spiky = (h, c) => { part(h, G.dome(0.285, 20, 0.5), c, { p: [0, 0.04, -0.04], r: [-0.4, 0, 0] }); for (let i = 0; i < 9; i++) { const a = i / 8 * PI; part(h, G.cone(0.075, 0.26, 7), c, { p: [Math.cos(a) * 0.26, 0.1 + Math.sin(a) * 0.24, -0.04], r: [0, 0, a - PI / 2] }); } };
const pony = (h, c) => { part(h, G.dome(0.292, 22, 0.55), c, { p: [0, 0.03, -0.035], r: [-0.5, 0, 0] }); part(h, G.sphere(0.13, 14), c, { p: [0.2, 0.25, -0.16], s: [0.9, 1, 0.9] }); part(h, G.cap(0.075, 0.24, 8), c, { p: [0.34, 0.08, -0.18], r: [0, 0, 0.35] }); part(h, G.torus(0.07, 0.025), PINK, { p: [0.16, 0.2, -0.13], r: [0.4, 0.8, 0], line: 0.5 }); };
export const LOOKS = {
  small: { square: true, skin: 0xe0a47a, top: 0x3a5a8a, bottom: DARK, hairColor: 0x2a2422, brow: 2.4, hair: (h, c) => { part(h, G.round(0.54, 0.12, 0.5, 0.05), c, { p: [0, 0.27, -0.01] }); part(h, G.round(0.55, 0.2, 0.12, 0.05), c, { p: [0, -0.2, 0.19] }); }, extra: d => tie(d, YEL) },
  fast: { top: 0xd84a8a, bottom: 0x8a2a5a, hairColor: 0x5a2a1c, hair: P.hair.bob, extra: d => { tie(d, 0); part(d.head, G.torus(0.3, 0.022, PI), DARK, { p: [0, 0.02, 0], line: 0.6 }); part(d.head, G.cap(0.013, 0.2, 6), DARK, { p: [0.2, -0.12, 0.2], r: [0.9, 0, 0.9], line: 0.4 }); part(d.head, G.sphere(0.035, 8), RED, { p: [0.1, -0.16, 0.29], line: 0.5 }); for (const s of [-1, 1]) part(d.head, G.cyl(0.085, 0.085, 0.06, 14), DARK, { p: [s * 0.29, -0.02, 0], r: [0, 0, PI / 2] }); } },
  nazo: { top: 0x3a3540, bottom: 0x2a2630, hairColor: 0x1a171e, glasses: 0x120d0a, hair: (h, c) => { part(h, G.cyl(0.42, 0.44, 0.03, 26), c, { p: [0, 0.16, 0] }); part(h, G.cyl(0.23, 0.29, 0.26, 20), c, { p: [0, 0.29, 0] }); part(h, G.cyl(0.292, 0.297, 0.06, 20), RED, { p: [0, 0.2, 0], line: 0 }); part(h, G.dome(0.285, 18, 0.5), 0x2b211c, { p: [0, 0.0, -0.04], r: [-0.5, 0, 0] }); }, extra: d => { for (const s of [-1, 1]) part(d.body, G.round(0.17, 0.3, 0.05, 0.04), 0x4a4452, { p: [s * 0.13, 0.5, 0.13], r: [-0.2, s * 0.5, s * -0.35] }); } },
  ika: { skin: 0xf0a080, top: ORANGE, bottom: 0x6a4a2a, hairColor: 0xb03a1c, brow: 2.2, hair: spiky, extra: d => { tie(d, 0x2a6a3a); mus(d, 0xb03a1c); } },
  okyaku: { top: 0x6a5aa8, bottom: 0x4a3f7a, hairColor: 0xe4e2ea, browColor: 0xb0adb8, hair: P.hair.bun, glasses: 0xe0a02a, extra: d => { for (const s of [-1, 1]) part(d.body, G.box(0.07, 0.34, 0.025), WHITE, { p: [s * 0.055, 0.42, 0.185], r: [-0.14, 0, s * -0.32], line: 0.5 }); part(d.body, G.box(0.42, 0.12, 0.03), YEL, { p: [0, 0.18, 0.225], line: 0.6 }); } },
};
function people() {
  const mk = o => addDoll(P.doll(o), M.room);
  M.A = mk({ sit: true, top: 0x5aa06a, bottom: DARK, hairColor: 0x8a5a2a, hair: P.hair.short, glasses: 0x2a2422, extra: d => tie(d, 0xd88a2a) });
  M.B = mk({ sit: true, top: MINT, bottom: 0x5a7a8a, hairColor: 0x3a2a4a, hair: pony, extra: d => tie(d, 0) });
  M.D = mk({ sit: true, square: true, skin: 0xf0b48c, top: 0xc8a8e0, bottom: 0x6a5a7a, hairColor: 0x3a3030, brow: 1.6, hair: (h, c) => { for (const s of [-1, 1]) part(h, G.round(0.08, 0.26, 0.4, 0.03), c, { p: [s * 0.24, 0.06, -0.05] }); part(h, G.cap(0.03, 0.1, 6), c, { p: [0.02, 0.32, 0.05], r: [0, 0, 0.5] }); }, extra: d => { tie(d, NAVY); mus(d, 0x3a3030); } });
  M.K = mk({ skin: 0xf3c49b, top: 0x8a6a4a, bottom: 0x6a5038, hairColor: 0x6a6a70, hair: P.hair.father, brow: 1.4, extra: d => { tie(d, RED); lapel(d, 0x6a5038); part(d.head, G.cap(0.05, 0.3, 10), 0x4a6ad0, { p: [0, 0.2, 0.19], r: [0.3, 0, PI / 2], s: [1, 1, 0.5] }); } });
  M.sen = [M.A, M.B, M.D]; M.all = [M.A, M.B, M.D];
  M.call = {}; for (const k in LOOKS) { const d = M.call[k] = mk(LOOKS[k]); d.root.visible = false; }
}
/** 動かない人（むれ用）。1つの形にまとめる */
export function stub(o, pose = {}, m = 'happy') { const d = P.doll({ ...o, keep: true }), out = []; d.rest(); d.set(pose, true); d.mood = m; for (let i = 0; i < 12; i++) d.update(0.1); d.root.traverse(q => { q.userData = { ...q.userData, live: false }; if (!q.visible) out.push(q); }); out.forEach(q => q.removeFromParent()); return bake(d.root); }

const SX = [-1.1, 0.06, 1.16], SZ = -2.2;
/** 先輩と課長を、いつもの場所へ。課長は 机の下で寝ている */
export function seat() {
  M.sen.forEach((d, i) => { M.room.add(d.root); d.root.visible = true; d.root.position.set(SX[i], 0.4, SZ); d.root.rotation.set(0, 0, 0); d.root.scale.setScalar(1); d.look = null; d.mood = 'calm'; d.snappy = 11; d.rest(); d.set({ bow: 0, nod: 0, tilt: 0, twist: 0, lean: 0, turn: 0, lx: -0.9, rx: -0.9 }, true); d.update(0.001); });
  const k = M.K; M.room.add(k.root); k.root.visible = true; k.root.scale.setScalar(0.95); k.root.position.set(-0.5, 0.2, -2.1); k.root.rotation.set(-PI / 2, 0, 0); k.look = null; k.mood = 'sleepy'; k.snappy = 11; k.rest(); k.set({ bow: 0, nod: 0, tilt: 0.2, lk: 0, rk: 0, lx: -0.6, rx: -0.6, le: -1.6, re: -1.6, lean: 0, twist: 0 }, true); k.legs.forEach(l => { l.visible = true; }); k.update(0.001);
  for (const n in M.call) { const d = M.call[n]; M.room.add(d.root); d.root.visible = false; d.mood = 'calm'; d.look = null; d.snappy = 11; d.rest(); d.set({ bow: 0, nod: 0, tilt: 0, twist: 0, lean: 0, turn: 0, lk: 0, rk: 0 }, true); d.root.rotation.set(0, 0, 0); d.root.scale.setScalar(1); d.legs.forEach(l => { l.visible = true; }); }
  M.kami.visible = false; M.zzz.visible = true;
}
/** 電話が鳴ると、全員が目をそらす */
export function avert() { const [a, b, c] = M.sen; M.kami.visible = true; M.kami.position.set(SX[0], 1.42, SZ + 0.38); a.set({ lx: -1.7, rx: -1.7, le: -0.6, re: -0.6 }); b.look = new V3(1.2, 3.4, -1); b.mood = 'happy'; b.set({ tilt: 0.25 }); c.mood = 'shock'; c.look = new V3(3, 0.6, -2); move(c.root, { p: [SX[2] + 0.1, 0.05, SZ] }, 0.25).catch(() => {}); }
export function back() { M.kami.visible = false; M.sen.forEach((d, i) => { d.look = null; d.mood = 'calm'; d.rest(); d.set({ tilt: 0, lx: -0.9, rx: -0.9 }); if (Math.abs(d.root.position.y - 0.4) > 0.01) move(d.root, { p: [SX[i], 0.4, SZ] }, 0.25).catch(() => {}); }); }

// ---------------------------------------------------------------- 事務所
function chair(st, x, z, c) { part(st, G.round(0.5, 0.46, 0.09, 0.06), c, { p: [x, 0.42, z], r: [-PI / 2, 0, 0] }); part(st, G.round(0.48, 0.5, 0.08, 0.1), c, { p: [x, 0.8, z - 0.28] }); part(st, G.cyl(0.035, 0.035, 0.36, 8), DARK, { p: [x, 0.2, z] }); part(st, G.cyl(0.24, 0.26, 0.05, 10), DARK, { p: [x, 0.04, z] }); }
export function build(root) {
  const g = M.room = group(root), st = group(g), B = -4.4, W2 = 2.7;
  // 床・かべ・天井
  part(st, G.box(5.6, 0.1, 9), 0xc8d4dc, { p: [0, -0.05, -0.2], line: 0 }); for (let i = 0; i < 24; i++) if ((i + (i / 4 | 0)) % 2) part(st, G.box(1.3, 0.012, 1.3), 0xb4c4d0, { p: [-1.95 + (i % 4) * 1.3, 0.004, 3.2 - (i / 4 | 0) * 1.3], line: 0 });
  for (const s of [-1, 1]) part(st, G.box(0.08, 3.05, 9), 0xe8dcc0, { p: [s * W2, 1.5, -0.2], line: 0 }); part(st, G.box(5.6, 0.08, 9), 0xf4f6f0, { p: [0, 3.04, -0.2], line: 0 }); for (const z of [-3.2, -1.2, 0.8]) part(st, G.box(1.5, 0.04, 0.22), 0xffffff, { p: [-0.7, 2.99, z], line: 0.6 });
  const wall = 0xf5e6c4, x0 = 0.35, x1 = 2.2, y0 = 1.05, y1 = 2.5; part(st, G.box(x0 + W2, 3.05, 0.08), wall, { p: [(x0 - W2) / 2, 1.5, B], line: 0 }); part(st, G.box(W2 - x1, 3.05, 0.08), wall, { p: [(x1 + W2) / 2, 1.5, B], line: 0 }); part(st, G.box(x1 - x0, y0, 0.08), wall, { p: [(x0 + x1) / 2, y0 / 2, B], line: 0 }); part(st, G.box(x1 - x0, 3.05 - y1, 0.08), wall, { p: [(x0 + x1) / 2, (3.05 + y1) / 2, B], line: 0 });
  for (const y of [y0, y1]) part(st, G.box(x1 - x0 + 0.12, 0.08, 0.16), WHITE, { p: [(x0 + x1) / 2, y, B + 0.03] }); for (const x of [x0, x1]) part(st, G.box(0.08, y1 - y0, 0.16), WHITE, { p: [x, (y0 + y1) / 2, B + 0.03] }); for (let i = 0; i < 4; i++) part(st, G.box(x1 - x0, 0.03, 0.05), 0xf2d58a, { p: [(x0 + x1) / 2, y1 - 0.06 - i * 0.07, B + 0.1], line: 0.5 });
  // 自分の机（電話が鳴ると、はねる）
  const dk = M.desk = group(g), ds = group(dk); part(ds, G.box(1.8, 0.06, 0.92), WOOD, { p: [0, DESK - 0.03, -0.2] }); part(ds, G.box(1.74, 0.5, 0.04), 0xb8804a, { p: [0, 0.45, -0.6] }); part(ds, G.box(0.05, 0.7, 0.86), STEEL, { p: [-0.84, 0.35, -0.2] }); for (const x of [0.22, 0.86]) part(ds, G.box(0.04, 0.7, 0.86), STEEL, { p: [x, 0.35, -0.2] }); part(ds, G.box(0.62, 0.16, 0.03), SILVER, { p: [0.54, 0.61, 0.24] }); part(ds, G.cap(0.014, 0.14, 6), DARK, { p: [0.54, 0.61, 0.27], r: [0, 0, PI / 2], line: 0.5 });
  part(ds, G.box(0.3, 0.012, 0.36), WHITE, { p: [-0.62, DESK + 0.008, 0.02], r: [0, 0.2, 0], line: 0.6 }); part(ds, G.cap(0.013, 0.2, 6), RED, { p: [-0.42, DESK + 0.02, 0.08], r: [PI / 2, 0, 0.5], line: 0.6 }); bake(ds);
  M.draw = group(dk, [0.54, 0, 0]); part(M.draw, G.box(0.62, 0.46, 0.03), SILVER, { p: [0, 0.28, 0.245] }); part(M.draw, G.cap(0.014, 0.16, 6), DARK, { p: [0, 0.4, 0.275], r: [0, 0, PI / 2], line: 0.5 }); for (const s of [-1, 1]) part(M.draw, G.box(0.02, 0.42, 0.72), STEEL, { p: [s * 0.29, 0.27, -0.12] }); part(M.draw, G.box(0.6, 0.42, 0.02), STEEL, { p: [0, 0.27, -0.48] }); part(M.draw, G.box(0.58, 0.012, 0.7), 0x120d0a, { p: [0, 0.3, -0.12], line: 0 }); bake(M.draw);
  phone(dk); M.book = group(dk, [0.74, DESK, -0.42]); part(M.book, G.box(0.24, 0.36, 0.13), YEL, { p: [0, 0.18, 0] }); part(M.book, G.box(0.2, 0.34, 0.1), WHITE, { p: [0.03, 0.18, 0], line: 0 }); card(M.book, 0.22, 0.32, text('特大\n電話帳', 220, 320, '#ffd21f', '#d8202f', 74), [0, 0.18, 0.067]); bake(M.book);
  // 先輩の机
  SX.forEach((x, i) => { part(st, G.box(1.0, 0.05, 0.56), 0xe8ecf0, { p: [x, DESK - 0.03, -1.72] }); part(st, G.box(0.96, 0.6, 0.03), [0x7ab0d8, 0xf2b8a0, 0xa8d08a][i], { p: [x, 0.4, -1.47] }); for (const s of [-1, 1]) part(st, G.box(0.03, 0.7, 0.5), STEEL, { p: [x + s * 0.48, 0.35, -1.72] }); part(st, G.box(0.36, 0.23, 0.02), DARK, { p: [x + (i - 1) * 0.2 + 0.16, DESK + 0.1, -1.62], r: [-0.25, 0, 0] }); for (let j = 0; j < 4 + i * 2; j++) part(st, G.box(0.24, 0.028, 0.3), [WHITE, SKY, PINK][(i + j) % 3], { p: [x - 0.3 + (j % 2) * 0.02, DESK + 0.012 + j * 0.03, -1.7], r: [0, j * 0.3, 0], line: 0.5 }); chair(st, x, SZ, [NAVY, 0xb86a5a, 0x4a7a4a][i]); });
  // 課長の机と、つり札
  part(st, G.box(1.25, 0.07, 0.7), 0x9a5b32, { p: [-0.5, DESK, -3.45] }); for (const s of [-1, 1]) part(st, G.box(0.07, 0.72, 0.66), 0x7a4326, { p: [-0.5 + s * 0.58, 0.36, -3.45] }); chair(st, -0.5, -4.0, 0x3a2a22); part(st, G.round(0.42, 0.5, 0.06, 0.08), 0x8a6a4a, { p: [-0.5, 0.94, -4.2] }); part(st, G.round(0.36, 0.09, 0.02, 0.04), 0x7a4326, { p: [-0.5, DESK + 0.08, -3.12] });
  for (const s of [-1, 1]) part(st, G.cyl(0.008, 0.008, 0.42, 6), DARK, { p: [-0.5 + s * 0.2, 2.8, -3.4], line: 0 }); board(st, 0.62, 0.26, text('課長', 310, 130, '#fffdf6', '#d8202f', 92), [-0.5, 2.46, -3.4]); card(st, 0.7, 0.42, text('電話は\n元気に！', 350, 210, '#ffe48a', '#2b3244', 72), [0.02, 2.0, B + 0.05]);
  M.zzz = card(g, 0.34, 0.26, canvasTex(170, 130, c => { c.fillStyle = '#4a6ad0'; c.strokeStyle = '#fff'; c.lineWidth = 10; c.lineJoin = 'round'; [[34, 96, 52], [82, 74, 66], [134, 46, 82]].forEach(([x, y, s]) => { c.font = `900 ${s}px "Dela","Zen",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('z', x, y); c.fillText('z', x, y); }); }), [-0.3, 0.86, -2.95]); M.zzz.material.transparent = true;
  // 紙（顔をかくす用）
  M.kami = board(g, 0.36, 0.42, text('忙しい', 260, 300, '#fffdf6', '#2b3244', 76), [0, 1, 0]);
  // はと時計
  const ck = group(st, [-1.75, 2.12, B + 0.12]); part(ck, G.round(0.56, 0.66, 0.2, 0.05), 0x9a5b32); part(ck, G.cone(0.52, 0.3, 4), 0x6b3a22, { p: [0, 0.46, 0], r: [0, PI / 4, 0], s: [1, 1, 0.5] }); part(ck, G.cyl(0.17, 0.17, 0.04, 24), WHITE, { p: [0, -0.12, 0.1], r: [PI / 2, 0, 0] }); part(ck, G.box(0.02, 0.12, 0.01), DARK, { p: [0, -0.07, 0.13], line: 0 }); part(ck, G.box(0.09, 0.02, 0.01), DARK, { p: [0.03, -0.12, 0.13], line: 0 }); part(ck, G.box(0.24, 0.24, 0.02), 0x120d0a, { p: [0, 0.17, 0.095], line: 0 });
  M.door = [-1, 1].map(s => { const q = group(g, [-1.75 + s * 0.12, 2.29, B + 0.24]); part(q, G.box(0.12, 0.24, 0.02), YEL, { p: [-s * 0.06, 0, 0] }); return bake(q); }); M.pend = group(g, [-1.75, 1.8, B + 0.14]); part(M.pend, G.cyl(0.012, 0.012, 0.34, 6), DARK, { p: [0, -0.17, 0] }); part(M.pend, G.sphere(0.07, 12), YEL, { p: [0, -0.36, 0], s: [1, 1, 0.4] }); bake(M.pend);
  // エアシューター（書類の管）
  const gl = new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }), tx = 1.3, tz = -1.05; M.tube = group(g); part(M.tube, G.cyl(0.26, 0.26, 0.72, 20), gl, { p: [tx, 2.42, tz], line: 0 }); part(M.tube, G.cyl(0.26, 0.26, 1.2, 20), gl, { p: [tx + 0.75, 2.76, tz], r: [0, 0, PI / 2], line: 0 }); for (const y of [2.06, 2.72]) part(st, G.torus(0.27, 0.035), STEEL, { p: [tx, y, tz], r: [PI / 2, 0, 0] }); part(st, G.torus(0.27, 0.035), STEEL, { p: [tx + 0.9, 2.76, tz], r: [0, PI / 2, 0] }); part(st, G.cyl(0.27, 0.36, 0.12, 20, true), YEL, { p: [tx, 1.98, tz] });
  M.caps = group(g, [tx, 2.36, tz]); part(M.caps, G.cap(0.12, 0.2, 12), RED); part(M.caps, G.torus(0.12, 0.022), YEL, { r: [PI / 2, 0, 0], line: 0.5 }); bake(M.caps);
  // 線
  part(st, new THREE.TubeGeometry(inWire, 70, 0.016, 6), DARK, { line: 0.5 }); bake(st);
  M.bulge = part(g, G.sphere(0.1, 14), 0xf0662b); M.bulge.visible = false; M.rope = part(g, G.cyl(0.018, 0.018, 1, 6), DARK, { line: 0.5 }); M.rope.visible = false;
  // 外の町と電柱
  const tw = M.town = group(root); part(tw, G.box(60, 0.2, 40), 0x9fd08a, { p: [4, -1.6, -24], line: 0 }); for (let i = 0; i < 12; i++) { const x = -8 + i * 2.5, h = 1.8 + (i * 7 % 5) * 0.55, z = -16 - (i % 3) * 2.2; part(tw, G.box(2.0, h, 1.8), [0xf5c8a0, 0xb8d8c8, 0xf0e0b8, 0xd8c0e0][i % 4], { p: [x, -1.5 + h / 2, z] }); part(tw, G.cone(1.6, 0.9, 4), [0xc8663a, 0x5a7a9a, 0x6a8a4a][i % 3], { p: [x, -1.5 + h + 0.45, z], r: [0, PI / 4, 0] }); for (let j = 0; j < 2; j++) part(tw, G.box(0.4, 0.4, 0.05), 0xffe48a, { p: [x - 0.45 + j * 0.9, -1.5 + h * 0.6, z + 0.92], line: 0.6 }); }
  for (const [x, z, h] of [[2.5, -9, 3.6], [9, -12, 3.7]]) { part(tw, G.cyl(0.11, 0.15, h + 1.5, 10), 0x9a8f86, { p: [x, (h - 1.5) / 2, z] }); for (const y of [0.35, 0.75]) { part(tw, G.box(1.3, 0.09, 0.1), 0x6a5a4a, { p: [x, h - y, z] }); for (const s of [-1, 0.1, 1]) part(tw, G.cyl(0.045, 0.06, 0.13, 8), WHITE, { p: [x + s * 0.55, h - y + 0.1, z], line: 0.6 }); } part(tw, G.cyl(0.2, 0.2, 0.5, 14), STEEL, { p: [x + 0.28, h - 1.2, z + 0.08] }); } part(tw, new THREE.TubeGeometry(outWire, 50, 0.022, 5), DARK, { line: 0.5 }); part(tw, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.9, 3.3, -9], [4.6, 2.98, -10], [8.4, 3.4, -12]].map(a => new V3(...a))), 40, 0.018, 5), DARK, { line: 0.5 }); for (let i = 0; i < 5; i++) part(tw, G.sphere(0.8, 12), 0xffffff, { p: [-1 + i * 0.7 + (i > 2 ? 6 : 0), 6.5 + (i % 2) * 0.4, -26], s: [1.3, 0.7, 0.4], line: 0.6 }); bake(tw);
  // 電話帳（床で開く、大きいほう）
  M.big = group(g); const bk = group(M.big); part(bk, G.box(1.15, 0.1, 0.8), WHITE, { p: [0, 0.07, 0.4] }); part(bk, G.box(1.22, 0.03, 0.86), YEL, { p: [0, 0.015, 0.4] }); for (let i = 0; i < 6; i++) part(bk, G.box(0.9, 0.006, 0.035), STEEL, { p: [0, 0.124, 0.14 + i * 0.1], line: 0 }); bake(bk); M.cover = group(M.big, [0, 0.12, 0]); part(M.cover, G.box(1.22, 0.03, 0.86), YEL, { p: [0, 0.015, 0.43] }); part(M.cover, G.box(0.8, 0.012, 0.3), RED, { p: [0, 0.036, 0.43], line: 0.4 }); bake(M.cover); M.big.visible = false;
  people(); onFrame(() => { M.grip.visible = !!M.gripOn && view.pos.z < 1.85 && view.pos.z > 0.4; }); // 引きの絵では、手を出さない
}
export function reset() {
  M.side = null; ring(false); M.big.visible = false; M.book.visible = true; M.book.position.set(0.74, DESK, -0.42); M.book.rotation.set(0, 0, 0); M.draw.position.z = 0; M.door.forEach(d => { d.rotation.y = 0; }); M.caps.visible = true; M.caps.position.y = 2.36; M.bulge.visible = M.rope.visible = false; M.desk.add(M.phone); M.phone.position.set(...PH); M.phone.rotation.set(0, 0, 0); M.phone.scale.setScalar(1); M.legs.forEach(l => { l.visible = false; l.rotation.set(0, 0, 0); }); M.phone.visible = true; down(); seat(); C.self.root.rotation.order = C.sen.root.rotation.order = 'XYZ'; M.room.visible = M.town.visible = true;
}
/** 線の中を、ふくらみが通る。dir 1＝外へ、-1＝こちらへ */
export const travel = (dir = 1, sec = 0.9, s = 1) => { M.bulge.visible = true; audio.play('slide'); return tween(sec, k => { const q = (dir > 0 ? k : 1 - k); inWire.getPoint(Math.min(1, Math.max(0, q * 0.72)), M.bulge.position); M.bulge.scale.set(s, s * (0.8 + Math.sin(k * 40) * 0.15), s * 1.5); }, ease.lin).finally(() => { M.bulge.visible = false; }); };

// ================================================================ 講師の登場
const sen = () => C.sen, mv = (d, p, s, sec, h, r) => { const a = d.root.scale.x; tween(sec, k => d.root.scale.setScalar(a + (s - a) * k), ease.lin).catch(() => {}); return jump(d.root, p, sec, h, r); };
const fl = () => [M.side ?? 0.05, 0, 0.72] /* 着地する所。怒られる人が横にいる時は、右へよける */, wide = (d = 0.35) => glide(...WIDE, d);
const settle = d => { d.root.scale.setScalar(1.05); d.rest(); d.set(STAND); pop(d); land(); return d; };
export const SPOTS = {
  // 特大の受話器の穴から、頭からすべり出る
  受話器: { place: 'jimu', async in() {
    glide([-0.1, 1.7, 2.0], [-0.25, 1.35, -0.2], 0.25); await lift(0.2, false); for (let i = 0; i < 2; i++) { audio.play('bag'); shake(0.4); await tween(0.12, k => { M.hs.scale.set(1 + Math.sin(k * PI) * 0.25, 1, 1 + Math.sin(k * PI) * 0.3); }); }
    const h = ear(-0.05), d = full([h.x, h.y, h.z], 0.12, [PI / 2, 0, 0], { ...DIVE, bow: 0, hide: 1 }); audio.play('launch', { volume: 0.5 }); audio.play('boing'); wide(0.4); await mv(d, [h.x + 0.1, h.y + 0.05, -0.05], 0.6, 0.24, 0.05, [PI / 2, 0, 0]); d.set({ lx: 0, rx: 0, lk: -1.2, rk: -1.2 }); await mv(d, fl(), 1.05, 0.34, 0.35, [PI * 2, 0, 0]); d.root.rotation.set(0, 0, 0); return settle(d);
  }, async out() { const d = sen(), h = ear(0); d.stick.visible = false; d.set(DIVE); audio.play('whoosh'); await mv(d, [h.x, h.y, h.z], 0.12, 0.3, 0.6, [-PI / 2, 0, 0]); d.root.visible = false; audio.play('gulp', { count: 1 }); await hang(0.2); shake(0.3); } },
  // 窓の外から、電話の線にぶら下がって
  ターザン: { place: 'jimu', async in() {
    glide([0.1, 1.7, 2.2], [0.55, 1.45, -3], 0.3); await wait(0.15); const d = full([1.4, 0.3, -7], 0.82, [-0.5, 0, 0], { lx: -2.9, rx: -2.9, le: 0, re: 0, lk: -0.9, rk: -0.5, hide: 1 }), q = [[1.4, 0.35, -7], [1.25, 0.62, -4.4], [0.62, 0.8, -2.0], [0.2, 1.0, -0.5], [0.05, 1.35, 0.6]].map(a => new V3(...a)), c = new THREE.CatmullRomCurve3(q), a = new V3(), b = new V3(), hook = new V3(0.5, 3.0, -1.7); M.rope.visible = true; audio.play('whoosh'); audio.play('launch', { volume: 0.4 }); wait(0.35).then(() => wide(0.4)).catch(() => {});
    M.sen.forEach(o => { o.look = d.head; o.mood = 'shock'; }); await tween(0.95, k => { c.getPoint(k, d.root.position); d.root.rotation.x = -0.75 + k * 1.1; d.root.scale.setScalar(0.82 + k * 0.23); d.root.updateMatrixWorld(true); d.arms[1].hand.getWorldPosition(b); a.copy(hook).sub(b); M.rope.position.copy(b).addScaledVector(a, 0.5); M.rope.scale.y = a.length(); M.rope.quaternion.setFromUnitVectors(up, a.normalize()); }, t => t * t * (3 - 2 * t)); M.rope.visible = false; d.set({ lx: 0, rx: 0 }); await jump(d.root, fl(), 0.24, 0.1, [0, 0, 0]); return settle(d);
  }, async out() { const d = sen(); d.stick.visible = false; d.set({ lx: -2.9, rx: -2.9, le: 0, re: 0 }); audio.play('whoosh'); await mv(d, [0.6, 1.0, -2.1], 0.85, 0.22, 0.3); await mv(d, [1.3, 0.8, -7], 0.8, 0.25, 0.1); d.root.visible = false; } },
  // 机のいちばん下の引き出しから、書類をまきちらして
  引き出し: { place: 'jimu', async in() {
    glide([0.35, 1.75, 2.3], [0.5, 0.75, 0], 0.3); for (let i = 0; i < 2; i++) { audio.play('step'); await tween(0.11, k => { M.draw.position.z = Math.sin(k * PI) * 0.12; }); } audio.play('doorSlide'); await move(M.draw, { p: [0.54, 0, 0.62] }, 0.2, ease.back);
    const d = full([0.54, -1.75, 0.5], 0.8, [0, 0, 0], { lx: -3.0, rx: -3.0, le: 0, re: 0, hide: 1 }); audio.play('launch', { volume: 0.5 }); debris([0.54, 0.6, 0.5], 9, 5, [WHITE, SKY, PINK], 0.5); wide(0.4); await tween(0.34, k => { d.root.position.y = -1.75 + k * 2.35; }, ease.out); await jump(d.root, [0.1, 0, 1.0], 0.26, 0.3); return settle(d);
  }, async out() { const d = sen(); d.stick.visible = false; d.set({ lx: -3, rx: -3 }); audio.play('whoosh'); await mv(d, [0.54, 0.5, 0.5], 0.8, 0.2, 0.7); await move(d.root, { p: [0.54, -1.8, 0.5] }, 0.18, ease.in); d.root.visible = false; audio.play('doorSlide'); await move(M.draw, { p: [0.54, 0, 0] }, 0.15); shake(0.4); } },
  // はと時計の戸が開いて、はとの代わりに
  はと時計: { place: 'jimu', async in() {
    glide([-0.8, 1.9, 0.2], [-1.6, 2.1, -4.2], 0.35); M.pend.rotation.z = 0.5; await wait(0.2); const d = full([-1.75, 2.18, -4.32], 0.12, [0, 0.2, 0], { lx: -0.3, rx: -0.3, lz: -1.5, rz: 1.5, le: 0, re: 0, hide: 1 }); audio.play('chime'); await tween(0.12, k => M.door.forEach((o, i) => { o.rotation.y = (i ? 1 : -1) * k * 2.0; }));
    for (let i = 0; i < 2; i++) { audio.play('boing', { volume: 0.7 }); await tween(0.2, k => { const z = i ? k : Math.sin(k * PI); d.root.position.z = -4.32 + z * 0.55; d.root.scale.setScalar(0.12 + z * 0.1); }); } wide(0.4); audio.play('launch', { volume: 0.5 }); d.set({ lz: -1.9, rz: 1.9 }); let t = 0; const off = onFrame(dt => { t += dt; d.set({ lz: -1.5 + Math.sin(t * 40) * 0.6, rz: 1.5 - Math.sin(t * 40) * 0.6 }); }); await mv(d, [-0.3, 1.5, -1.2], 0.6, 0.3, 0.3); await mv(d, fl(), 1.05, 0.26, 0.3, [0, 0, 0]); off(); return settle(d);
  }, async out() { const d = sen(); d.stick.visible = false; d.set({ lz: -1.6, rz: 1.6 }); audio.play('whoosh'); await mv(d, [-1.75, 2.18, -4.3], 0.12, 0.4, 0.6); d.root.visible = false; audio.play('step'); M.door.forEach(o => { o.rotation.y = 0; }); M.pend.rotation.z = 0; } },
  // 書類を送る管の中を、つつになって すべってくる
  エアシューター: { place: 'jimu', async in() {
    glide([0.75, 1.7, 1.7], [1.3, 2.05, -1.05], 0.3); audio.play('fridge'); M.caps.visible = false; const d = full([2.75, 2.76, -1.05], 0.46, [0, 0, PI / 2], { lx: 0, rx: 0, lz: 0, rz: 0, le: 0, re: 0, hide: 1 }); await wait(0.1); audio.play('whoosh'); await tween(0.24, k => { d.root.position.x = 2.75 - k * 1.35 + 0.35 * k; }, ease.lin); audio.play('step'); shake(0.4); d.root.rotation.z = PI; d.root.position.set(1.3, 3.0, -1.05);
    await tween(0.25, k => { d.root.position.y = 3.0 - k * 0.2 + Math.sin(k * 25) * 0.02; }); audio.play('gulp', { count: 1 }); await tween(0.18, k => { d.root.position.y = 2.8 - k * 0.7; }, ease.in); audio.play('boing'); puff([1.3, 1.95, -0.9], 6, 0.6); d.set({ lz: -0.8, rz: 0.8 }); wide(0.4); await mv(d, [0.7, 1.5, -0.1], 0.8, 0.2, 0.15, [0, 0, PI * 1.5]); await mv(d, fl(), 1.05, 0.22, 0.2, [0, 0, PI * 2]); d.root.rotation.set(0, 0, 0); return settle(d);
  }, async out() { const d = sen(); d.stick.visible = false; d.set({ lx: -3, rx: -3, le: 0, re: 0, lz: 0, rz: 0 }); audio.play('whoosh'); await mv(d, [1.3, 1.5, -1.05], 0.46, 0.25, 0.5); await move(d.root, { p: [1.3, 3.2, -1.05] }, 0.2, ease.in); d.root.visible = false; M.caps.visible = true; } },
  // 電話帳が 床に落ちて開き、飛び出す絵本のように立つ
  電話帳: { place: 'jimu', async in() {
    glide([0.3, 1.75, 2.5], [0.4, 0.85, 0], 0.3); audio.play('chopsticks'); await jump(M.book, [0.35, 1.25, 0.5], 0.2, 0.2, [0.6, 0, 0.4]); M.book.visible = false; M.big.visible = true; M.big.position.set(0.05, 0.9, 0.55); M.big.scale.setScalar(0.35); M.cover.rotation.x = 0; await Promise.all([move(M.big, { p: [0.05, 0, 0.55], s: 1.1 }, 0.2, ease.in)]); audio.play('step'); shake(0.8); puff([0.05, 0.2, 0.9], 6, 0.8); await wait(0.1);
    const d = full([0.05, 0.14, 0.66], 1.0, [PI / 2 - 0.02, 0, 0], { lx: -0.2, rx: -0.2, lz: -1.0, rz: 1.0, le: 0, re: 0, hide: 1 }), f = d.root.scale; f.set(1, 1, 0.03); wide(0.35); audio.play('envelope'); await tween(0.3, k => { M.cover.rotation.x = -k * 2.6; d.root.rotation.x = (PI / 2) * (1 - k); }, ease.back); d.root.rotation.x = 0; await tween(0.16, k => { d.root.rotation.z = Math.sin(k * 12) * 0.12 * (1 - k); }); audio.play('boing'); audio.play('gulp', { count: 1 }); await tween(0.2, k => { f.z = 0.03 + k * 0.97; }, ease.back); return settle(d);
  }, async out() { const d = sen(), f = d.root.scale; d.stick.visible = false; audio.play('slide'); await tween(0.12, k => { f.z = 1.05 - k * 1.02; }); await tween(0.2, k => { d.root.rotation.x = k * PI / 2; M.cover.rotation.x = -2.6 * (1 - k); }, ease.in); d.root.visible = false; audio.play('step'); shake(0.5); await move(M.big, { s: 0.01 }, 0.12); M.big.visible = false; M.book.visible = true; M.book.position.set(0.74, DESK, -0.42); M.book.rotation.set(0, 0, 0); } },
};

// ================================================================ ぶっ飛び
const meAt = (p, ry, pose) => { const d = C.self; d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(0, ry, 0); d.root.scale.setScalar(1); d.mood = 'shock'; d.look = null; d.snappy = 25; d.rest(); d.set({ lk: 0, rk: 0, bow: 0, ...pose }, true); d.update(0.001); return d; };
export const BLASTS = {
  // 受話器に吸われ、電線を走って、電柱の先から発射
  async 電線() {
    only('jimu'); reset(); hush(); cut([-0.1, 1.75, 2.6], [0.0, 1.2, 0]); const d = meAt([0.42, 0, 0.7], PI, { lx: -1.5, rx: -1.5 }); await lift(0.15, false); audio.play('fridge'); audio.play('launch'); const h = ear(0.02), a = d.root.position.clone(); shake(0.8); d.set({ lx: -2.9, rx: -2.9, lk: 0.4, rk: 0.7 });
    await tween(0.75, k => { d.root.position.lerpVectors(a, h, k); d.root.position.y += Math.sin(k * PI) * 0.5; d.root.rotation.set(-k * 1.4, PI, Math.sin(k * 20) * 0.25); const s = 1 - k * 0.93; d.root.scale.set(s, s * (1 + Math.sin(k * PI) * 0.6), s); }, ease.in); d.root.visible = false; audio.play('gulp', { count: 1 }); shake(0.6); await tween(0.15, k => { M.hs.scale.setScalar(1 + Math.sin(k * PI) * 0.35); });
    glide([0.2, 1.8, 0.6], [0.8, 1.2, -3.4], 0.4).catch(() => {}); M.sen.forEach(o => { o.look = M.bulge; o.mood = 'shock'; }); await travel(1, 0.75, 1.2); flash('#9fe8ff', 0.8);
    cut([4.6, 1.9, -4.6], [4.9, 2.9, -11]); M.bulge.visible = true; audio.play('whoosh'); let n = 0; const fr = view.look.clone(); await tween(1.15, k => { outWire.getPoint(k, M.bulge.position); M.bulge.scale.set(3.4, 2.4 + Math.sin(k * 60) * 0.5, 2.4); view.look.lerpVectors(fr, vb.set(7.6, 3.6, -12), k); view.pos.x = 4.6 + k * 1.8; if (k > n * 0.16) { n++; puff(M.bulge.position.clone(), 3, 0.8); audio.play('tickFast'); shake(0.35); } }, ease.lin);
    await tween(0.35, k => { M.bulge.scale.setScalar(2.6 + k * 2.6); shake(0.3); }); M.bulge.visible = false; audio.play('crash'); audio.play('launch'); flash('#fff', 0.9); puff([9, 3.4, -11.6], 8, 2); await flyStar([9, 3.4, -11.4], [4.5, 13, -26], { arc: 2, big: 2.6 });
  },
  // のびきった線の ばねで、はじき飛ばされる
  async ばね() {
    only('jimu'); reset(); hush(); cut([0.1, 1.75, 2.9], [0, 1.35, -1]); const d = meAt([0.0, 0.2, 0.5], 0, { lx: -1.2, rx: -1.2, bow: 0.2 }); const g0 = M.phone.position, end = p => [p.x - g0.x, p.y - g0.y + 0.75, p.z - g0.z]; const tie = () => coil(end(d.root.position), 2.6); await wait(0.25); audio.play('slide'); const a = d.root.position.clone(); d.set({ lx: -2.4, rx: -2.4, lz: -0.8, rz: 0.8, lk: -0.6, rk: -0.9 });
    M.sen.forEach(o => { o.look = d.head; o.mood = 'shock'; }); await tween(0.9, k => { d.root.position.set(k * 0.15, a.y + k * 1.15 + Math.sin(k * PI) * 0.3, a.z - k * 4.1); d.root.rotation.z = Math.sin(k * 14) * 0.15; tie(); }, ease.out); audio.play('chopsticks'); for (let i = 0; i < 8; i++) { shake(0.3); audio.play('tickFast'); await tween(0.07, k => { d.root.position.x = 0.15 + Math.sin(k * 6.28) * 0.05; tie(); }); }
    audio.play('boing'); audio.play('launch'); const p = d.root.position.clone(); tween(0.3, k => { coil([-0.5 + Math.sin(k * 30) * 0.2, 0.5 + (1 - k) * 0.8, (1 - k) * -2]); }).then(() => coil([-0.45, 0.35, -0.1])).catch(() => {}); await splat([p.x, p.y, p.z]);
  },
};
