// ネット会議の場所：自分の部屋（つくえと、窓が6つの大きな画面）。人物、講師の登場、ぶっ飛び
import { THREE, G, part, group, bake, flat, toon, canvasTex } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { C, full, jump, land, debris, puff, only, flyStar, splat, HID, pop, STAND } from './stage.js';
import { flash, say, hush } from './ui.js';

export const M = {};
const PI = Math.PI, V3 = THREE.Vector3;
export const COL = { WHITE: 0xfffdf6, WOOD: 0xc98f5a, DARK: 0x2b3244, SKY: 0x9fdcf5, RED: 0xd8343a, YEL: 0xffd21f, PINK: 0xf7a8bf, LEAF: 0x4fa04a, NAVY: 0x34507a, SILVER: 0xdde2e8, PJ: 0x8fc8f0 };
const { WHITE, WOOD, DARK, SKY, RED, YEL, PINK, LEAF, NAVY, SILVER, PJ } = COL;
const plane = (w, h) => new THREE.PlaneGeometry(w, h);
export const text = (s, w, h, bg, fg, px, f = '"Dela","Zen"') => canvasTex(w, h, c => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${px}px ${f},sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; s.split('\n').forEach((t, i, L) => c.fillText(t, w / 2, h / 2 + (i - (L.length - 1) / 2) * px * 1.2)); });
export const card = (parent, w, h, t, p, r) => part(parent, plane(w, h), flat(0xffffff, { map: t }), { p, r, line: 0 });
export function board(parent, w, h, t, p, r, back = DARK) { const g = group(parent, p, r); part(g, G.box(w + 0.06, h + 0.06, 0.03), back, { p: [0, 0, -0.02] }); card(g, w, h, t, [0, 0, 0.002]); return g; }

// ---------------------------------------------------------------- 画面の寸法
export const TW = 0.5, TH = 0.42, MZ = -0.5, DESK = 0.74, TX = [-0.265, 0.265], TY = [2.0, 1.55, 1.1];
const PX = 0.585, S0 = 0.46, zc = r => -0.075 - (2 - r) * 0.14; // 上の段ほど おくにずらす（体の下が、下の窓に出ないように）
/** 窓 i（0〜5。左上から）の中心 */
export const tile = (i, z = 0) => [TX[i % 2], TY[i >> 1], MZ + z];
const names = {};
export function label(i, s) { const t = M.T[i]; t.lab?.removeFromParent(); t.lab = names[s + i] ??= card(null, s.length > 7 ? 0.48 : 0.29, 0.1, text(s, s.length > 7 ? 480 : 290, 100, '#1b2230', '#fff', s.length > 9 ? 50 : s.length > 4 ? 58 : 68, '"Zen"'), [s.length > 7 ? 0 : -0.1, -0.155, 0.012]); t.g.add(t.lab); }
/** 話している人の窓を、黄色でかこむ。mic は音が切れている印 */
export const ring = (i, on = true) => { M.T.forEach((t, k) => { t.ring.visible = on && k === i; }); };
export const mic = (i, off) => { M.T[i].mic.visible = off; };
/** 人を窓に入れる。画面なので、うすくしてある */
export function put(d, i, m = 'calm', s = S0) { const t = M.T[i]; t.g.add(d.root); d.root.visible = true; d.root.position.set(0, -0.47 * s / S0, zc(i >> 1)); d.root.rotation.set(0, 0, 0); d.root.scale.set(s, s, s * 0.35); d.mood = m; d.look = view.pos; d.snappy = 11; d.rest(); d.set({ bow: 0, nod: 0, tilt: 0, twist: 0, lean: 0 }, true); d.update(0.001); return d; }
export const gone = (...l) => l.forEach(d => { d.root.visible = false; d.look = null; });
/** 部長の顔が近い（鼻だけ）か、はなれたか */
export function near(on) { M.nose.visible = on; M.B.root.visible = !on; }

// ---------------------------------------------------------------- 人物
const tie = (d, c, w = 0xffffff) => { part(d.body, G.box(0.13, 0.32, 0.02), w, { p: [0, 0.38, 0.2], r: [-0.14, 0, 0], line: 0.4 }); if (c) part(d.body, G.box(0.055, 0.3, 0.02), c, { p: [0, 0.36, 0.218], r: [-0.14, 0, 0], line: 0.5 }); };
const lapel = (d, c) => { for (const s of [-1, 1]) part(d.body, G.box(0.08, 0.3, 0.025), c, { p: [s * 0.1, 0.38, 0.195], r: [-0.15, s * 0.3, s * -0.3], line: 0.6 }); };
const bossHair = (h, c) => { part(h, G.round(0.5, 0.2, 0.46, 0.09), c, { p: [0, 0.27, -0.03] }); part(h, G.round(0.5, 0.36, 0.12, 0.05), c, { p: [0, 0.08, -0.21] }); };
const SK = 0xf0b48c;
function people() {
  const mk = o => addDoll(P.doll(o), M.room);
  M.B = mk({ square: true, sit: true, skin: SK, top: NAVY, bottom: NAVY, hairColor: 0x33333c, brow: 2, hair: bossHair, extra: d => { tie(d, RED); lapel(d, 0x2a3f62); } });
  M.O = mk({ sit: true, top: 0x8a5ab0, bottom: 0x5a3a7a, hairColor: 0xd9d6de, browColor: 0x8a8690, hair: P.hair.bob, extra: d => { tie(d, 0); for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; part(d.body, G.sphere(0.022, 8), 0xffffff, { p: [Math.sin(a) * 0.15, 0.5 - Math.cos(a) * 0.08, 0.13 + Math.cos(a) * 0.09], line: 0.5 }); } } });
  const KO = { sit: true, top: LEAF, bottom: 0x3a5a3a, hairColor: 0x2b211c, glasses: 0x2a2422, hair: P.hair.short, extra: d => tie(d, 0x2a6a8a) }; M.K = P.doll(KO); M.KS = P.doll({ ...KO, keep: true }); M.room.add(M.K.root); // 止まっている人：わざと、動かす一覧に入れない
  M.N = mk({ sit: true, top: PINK, bottom: 0x8a5a6a, hairColor: 0xb5602a, hair: P.hair.perm });
  M.S = mk({ sit: true, top: 0x8a6a42, bottom: 0x5a4a32, hairColor: 0x1d1a20, brow: 1.5, hair: (h, c) => { part(h, G.dome(0.295, 22, 0.52), c, { p: [0, 0.04, -0.04], r: [-0.4, 0, 0] }); part(h, G.round(0.34, 0.09, 0.14, 0.04), c, { p: [0.05, 0.24, 0.13], r: [0.3, 0, -0.18] }); }, extra: d => { tie(d, 0); for (const s of [-1, 1]) { part(d.body, G.cone(0.06, 0.1, 10), RED, { p: [s * 0.055, 0.51, 0.19], r: [0, 0, s * PI / 2], s: [1, 1, 0.5], line: 0.6 }); part(d.head, G.cap(0.024, 0.08, 8), 0x1d1a20, { p: [s * 0.06, -0.085, 0.27], r: [0, 0, PI / 2 + s * 0.35], line: 0.4 }); } } });
  M.me = mk({ sit: true, top: P.COAT, bottom: P.COAT, hair: P.hair.short, hairColor: 0x2b211c, extra: d => { tie(d, NAVY); lapel(d, 0xd0521c); } });
  M.H = mk({ top: 0xa98bd0, bottom: 0x4a4668, hair: P.hair.perm, hairColor: 0x6b4632, extra: d => { part(d.body, G.round(0.36, 0.5, 0.03, 0.06), 0xfff0c8, { p: [0, 0.22, 0.235], r: [-0.1, 0, 0] }); } });
  M.tiles = [M.B, M.O, M.K, M.N, M.S, M.me]; M.all = [M.B, M.O, M.N, M.S, M.me]; // K は、にらまない（止まっているので）
  // 軽くする：窓の中では、見えない所（ひざ、おろしたうで、まゆの線）を描かない
  for (const d of M.all) { const u = d.update, knee = d.root.children.find(c => c.isMesh), inks = d.eyes.flatMap(e => e.brow.children), fine = [...d.eyes.flatMap(e => e.white.children), ...d.mOpen.children]; d.update = (dt, t) => { u(dt, t); const w = d.root.parent !== M.room; if (knee) knee.visible = !w; inks.forEach(i => { i.visible = !w; }); fine.forEach(i => { i.visible = !w || !C.sen.root.visible; }); d.arms.forEach((a, i) => { const up = !w || d.cur[i ? 'rx' : 'lx'] < -0.62; a.el.visible = up; a.sh.visible = up || !C.sen.root.visible; }); }; }
  // ねこ
  M.cat = group(M.room); const c = M.cat; part(c, G.sphere(0.13, 14), 0xffa94a, { s: [1.3, 0.9, 0.9] }); part(c, G.sphere(0.105, 14), 0xffa94a, { p: [0.1, 0.11, 0.05] }); for (const s of [-1, 1]) { part(c, G.cone(0.04, 0.08, 6), 0xffa94a, { p: [0.1 + s * 0.06, 0.21, 0.04] }); part(c, G.sphere(0.018, 8), 0x120d0a, { p: [0.1 + s * 0.04, 0.12, 0.145], line: 0 }); part(c, G.sphere(0.04, 8), 0xffffff, { p: [s * 0.09, -0.09, 0.1] }); } part(c, G.sphere(0.014, 6), PINK, { p: [0.1, 0.09, 0.16], line: 0 }); part(c, G.torus(0.1, 0.025, 3.4), 0xffa94a, { p: [-0.18, 0.06, 0], r: [0, 0, 1.2] }); bake(c);
  // 近すぎる部長の鼻
  const n = M.nose = group(M.T[0].g, [0, 0.035, zc(0)]); part(n, G.box(0.72, 0.6, 0.02), SK, { p: [0, 0.03, -0.045], line: 0 }); part(n, G.sphere(0.13, 22), SK, { p: [0, 0.03, 0.02], s: [0.9, 1.3, 0.5] }); for (const s of [-1, 1]) { part(n, G.sphere(0.075, 16), SK, { p: [s * 0.1, -0.03, 0.03], s: [1, 0.9, 0.7] }); part(n, G.sphere(0.036, 12), 0x3a1410, { p: [s * 0.062, -0.068, 0.082], s: [1, 0.8, 0.4], line: 0 }); part(n, G.cap(0.006, 0.05, 5), 0x120d0a, { p: [s * 0.066, -0.098, 0.09], r: [0, 0, s * 0.3], line: 0 }); part(n, G.sphere(0.05, 12), 0xf59a7a, { p: [s * 0.22, 0.0, -0.03], s: [1, 0.7, 0.2], line: 0 }); } part(n, G.torus(0.09, 0.012, PI), 0x7a3a2c, { p: [0, -0.2, 0.0], r: [0, 0, 0], line: 0 }); bake(n);
}

// ---------------------------------------------------------------- 画面とつくえ
function monitor(g) {
  const st = group(g), H0 = 0.86, H1 = 2.27, hm = (H0 + H1) / 2, h = H1 - H0; M.T = [];
  part(st, G.box(1.34, h + 0.04, 0.03), 0x1b2230, { p: [0, hm, MZ - 0.5] }); for (const s of [-1, 1]) part(st, G.box(0.03, h + 0.04, 0.5), DARK, { p: [s * 0.655, hm, MZ - 0.25] }); part(st, G.box(1.34, 0.03, 0.5), DARK, { p: [0, H1 + 0.02, MZ - 0.25] }); part(st, G.box(1.34, H0 - DESK, 0.5), DARK, { p: [0, (H0 + DESK) / 2, MZ - 0.25] });
  card(st, 0.44, 0.06, text('つながる会議', 440, 60, '#2b3244', '#9fdcf5', 46), [0, 0.8, MZ + 0.004]); part(st, G.sphere(0.016, 8), 0x5fe08a, { p: [0.5, 0.8, MZ + 0.004], line: 0 });
  part(st, G.cyl(0.035, 0.035, 0.05, 14), DARK, { p: [0, H1 + 0.06, MZ - 0.02], r: [PI / 2, 0, 0] }); part(st, G.sphere(0.02, 8), 0x7ac8f0, { p: [0, H1 + 0.06, MZ + 0.005], line: 0 }); bake(st); M.mon = st;
  M.glow = card(g, 1.26, h, canvasTex(126, 141, c => { const q = c.createRadialGradient(63, 70, 5, 63, 70, 90); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#49b7f0'); c.fillStyle = q; c.fillRect(0, 0, 126, 141); }), [0, hm, MZ - 0.47]);
  M.col = [-1, 1].map(s => group(g, [s * PX, 0, MZ]));
  const BG = [0x8a98b8, 0xf0e2c8, 0xb8dcc0, 0xffd9e4, 0xd8c8a8, 0xffe9b0], bars = M.col.map((c, i) => { const s = i * 2 - 1, q = group(c); part(q, G.box(0.09, h, 0.03), DARK, { p: [s * 0.012, hm, 0], line: 0.6 }); part(q, G.box(0.036, h, 0.03), DARK, { p: [-s * (PX - 0.016), hm, 0], line: 0.5 }); for (const y of [H0 + 0.015, 1.325, 1.775, H1 - 0.03]) part(q, G.box(0.58, y > 2 ? 0.07 : 0.034, 0.03), DARK, { p: [-s * 0.29, y + (y > 2 ? 0.0 : 0), 0], line: 0.5 }); return q; });
  for (let i = 0; i < 6; i++) {
    const r = i >> 1, s = i % 2 * 2 - 1, c = M.col[i % 2], t = { i, r, g: group(c, [TX[i % 2] - s * PX, TY[r], 0]) }; M.T.push(t); const top = r ? 0.03 : 0.12, bot = r > 1 ? 0.06 : 0.02;
    t.back = part(t.g, G.box(TW + 0.1, TH + top + bot, 0.01), BG[i], { p: [s * 0.035, (top - bot) / 2, zc(r) - 0.066], line: 0 });
    t.ring = group(t.g, [0, 0, 0.018]); for (const a of [-1, 1]) { part(t.ring, G.box(TW + 0.02, 0.022, 0.012), YEL, { p: [0, a * (TH / 2), 0], line: 0 }); part(t.ring, G.box(0.022, TH + 0.02, 0.012), YEL, { p: [a * (TW / 2), 0, 0], line: 0 }); } bake(t.ring); t.ring.visible = false;
    t.mic = group(t.g, [0.195, -0.15, 0.018]); part(t.mic, G.cyl(0.036, 0.036, 0.008, 18), RED, { r: [PI / 2, 0, 0], line: 0 }); part(t.mic, G.cap(0.011, 0.018, 8), 0xffffff, { p: [0, 0.006, 0.006], line: 0 }); part(t.mic, G.box(0.06, 0.009, 0.004), 0xffffff, { p: [0, 0, 0.02], r: [0, 0, 0.8], line: 0 }); bake(t.mic); t.mic.visible = false;
    t.off = group(t.g, [0, 0, -0.012]); part(t.off, G.box(TW + 0.03, TH + 0.03, 0.006), 0x39435a, { line: 0 }); part(t.off, G.cyl(0.1, 0.1, 0.008, 24), [0xe8823a, 0x8a5ab0, LEAF, PINK, 0x8a6a42, P.COAT][i], { r: [PI / 2, 0, 0], p: [0, 0.02, 0.006], line: 0 }); part(t.off, G.sphere(0.034, 12), 0xffffff, { p: [0, 0.045, 0.012], s: [1, 1, 0.2], line: 0 }); part(t.off, G.dome(0.06, 14, 0.5), 0xffffff, { p: [0, -0.04, 0.012], s: [1, 0.8, 0.2], line: 0 }); bake(t.off); t.off.visible = false;
  }
  bars.forEach(b => bake(b));
}
const books = (c, w, h) => { c.fillStyle = '#7a4a2c'; c.fillRect(0, 0, w, h); for (let r = 0; r < 5; r++) { c.fillStyle = '#3a2216'; c.fillRect(12, 12 + r * h / 5, w - 24, h / 5 - 20); let x = 16; for (let i = 0; x < w - 40; i++) { const b = 14 + (i * 7 + r * 5) % 17, t = 14 + (i * 13 + r * 9) % 26; c.fillStyle = ['#d8343a', '#34507a', '#e6b84a', '#4fa04a', '#f5f1e6', '#8a5ab0'][(i * 5 + r) % 6]; c.fillRect(x, 12 + r * h / 5 + t, b, h / 5 - 20 - t); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x + 3, 24 + r * h / 5 + t, b - 6, 5); x += b + 2; } } };
export function chair(parent) { const g = group(parent), q = group(g, [0, 0, 0]); part(q, G.round(0.56, 0.52, 0.1, 0.07), RED, { p: [0, 0.48, 0], r: [-PI / 2, 0, 0] }); part(q, G.round(0.54, 0.9, 0.1, 0.12), DARK, { p: [0, 0.98, -0.28] }); for (const s of [-1, 1]) { part(q, G.round(0.1, 0.8, 0.12, 0.04), RED, { p: [s * 0.24, 0.98, -0.27] }); part(q, G.round(0.08, 0.05, 0.34, 0.02), DARK, { p: [s * 0.33, 0.68, 0] }); } g.pole = part(g, G.cyl(0.035, 0.035, 0.4, 10), SILVER, { p: [0, 0.26, 0] }); const b = group(g); for (let i = 0; i < 5; i++) { const a = i * 1.257; part(b, G.cap(0.026, 0.24, 6), DARK, { p: [Math.cos(a) * 0.16, 0.09, Math.sin(a) * 0.16], r: [0, -a, PI / 2] }); part(b, G.sphere(0.045, 8), 0x120d0a, { p: [Math.cos(a) * 0.3, 0.045, Math.sin(a) * 0.3] }); } bake(q); bake(b); g.top = q; return g; }
const jacket = (g, p, c, k = 1) => { const q = group(g, p); part(q, G.lathe([[0, -0.36], [0.24, -0.36], [0.26, -0.1], [0.24, 0.14], [0.08, 0.25], [0, 0.26]]), c, { s: [k, 1.2, 0.5] }); for (const s of [-1, 1]) part(q, G.cap(0.06, 0.44, 8), c, { p: [s * 0.25, -0.08, 0], r: [0, 0, s * 0.12] }); part(q, G.box(0.09, 0.3, 0.02), WHITE, { p: [0, 0.12, 0.115], r: [-0.1, 0, 0], line: 0.4 }); part(q, G.torus(0.05, 0.012, 4.2), SILVER, { p: [0, 0.38, 0], r: [0, 0, -0.6], line: 0.5 }); return q; };
function cables(g, p) { const q = group(g, p); for (let i = 0; i < 11; i++) part(q, G.torus(0.13 + (i % 4) * 0.05, 0.02, 6.3, 18), [0x1d1a20, 0x5a6a7a, YEL, 0x3a6ad0, RED][i % 5], { p: [Math.cos(i * 2.4) * 0.1, 0.05 + i * 0.022, Math.sin(i * 2.4) * 0.09], r: [PI / 2 + Math.sin(i * 3) * 0.5, Math.cos(i * 2) * 0.5, 0], line: 0.6 }); return q; }

export function build(root) {
  const g = M.room = group(root), st = group(g), D = 3.3;
  // 床・かべ・天井
  part(st, G.box(6.4, 0.1, 5), 0xd9b48a, { p: [0, -0.05, 1.2], line: 0 }); part(st, G.round(2.6, 1.7, 0.03, 0.2), 0x7fb8a8, { p: [0, 0.01, 1.5], r: [-PI / 2, 0, 0], line: 0.5 }); part(st, G.box(6.4, 3.3, 0.08), 0xbfd8e6, { p: [0, 1.65, -1.14], line: 0 }); for (const s of [-1, 1]) part(st, G.box(0.08, 3.3, 5), 0xd0e4ee, { p: [s * 3.1, 1.65, 1.2], line: 0 }); part(st, G.box(6.4, 0.08, 5), 0xf4f8fa, { p: [0, 3.3, 1.2], line: 0 });
  // うしろのかべ（まどつき）
  for (const s of [-1, 1]) part(st, G.box(2.3, 3.3, 0.08), 0xffe6c8, { p: [s * 2.05, 1.65, D], line: 0 }); part(st, G.box(1.9, 0.95, 0.08), 0xffe6c8, { p: [0, 0.47, D], line: 0 }); part(st, G.box(1.9, 0.8, 0.08), 0xffe6c8, { p: [0, 2.9, D], line: 0 });
  for (const y of [0.95, 2.5]) part(st, G.box(1.96, 0.09, 0.14), WHITE, { p: [0, y, D - 0.03] }); for (const s of [-1, 1]) { part(st, G.box(0.09, 1.6, 0.14), WHITE, { p: [s * 0.94, 1.72, D - 0.03] }); for (let i = 0; i < 4; i++) part(st, G.cap(0.075, 1.7, 7), i % 2 ? YEL : 0xffe48a, { p: [s * (1.0 + i * 0.11), 1.68, D - 0.14], line: 0.7 }); } part(st, G.cyl(0.02, 0.02, 3, 8), WOOD, { p: [0, 2.62, D - 0.14], r: [0, 0, PI / 2] });
  // ベッドと、せんたく物の山
  part(st, G.round(1.1, 1.9, 0.3, 0.08), 0x6f9ad0, { p: [2.2, 0.36, 2.2], r: [-PI / 2, 0, 0] }); part(st, G.round(0.8, 0.4, 0.14, 0.07), WHITE, { p: [2.2, 0.6, 2.85], r: [-PI / 2, 0, 0] });
  for (let i = 0; i < 9; i++) part(st, G.sphere(0.17, 10), [RED, WHITE, SKY, PINK, YEL][i % 5], { p: [-1.5 + Math.cos(i * 2.4) * 0.24, 0.1 + i * 0.045, 2.6 + Math.sin(i * 2.4) * 0.2], s: [1.3, 0.55, 1], r: [0, i, 0.2] });
  // つくえ。右は引き出し、左の下は空いている
  part(st, G.box(2.1, 0.06, 0.88), WOOD, { p: [0, DESK - 0.03, -0.62] }); part(st, G.box(2.06, 0.14, 0.03), 0xa87040, { p: [0, 0.62, -0.22] }); part(st, G.box(0.46, 0.68, 0.78), 0xb87c48, { p: [0.8, 0.34, -0.64] }); for (let i = 0; i < 3; i++) { part(st, G.box(0.4, 0.18, 0.02), 0xdca870, { p: [0.8, 0.13 + i * 0.21, -0.245] }); part(st, G.sphere(0.02, 8), YEL, { p: [0.8, 0.13 + i * 0.21, -0.225], line: 0.5 }); } for (const z of [-0.98, -0.26]) part(st, G.cyl(0.03, 0.03, 0.7, 8), 0xa87040, { p: [-0.98, 0.35, z] });
  part(st, G.round(0.5, 0.17, 0.025, 0.03), WHITE, { p: [-0.05, DESK + 0.015, -0.34], r: [-PI / 2, 0, 0], line: 0.7 }); for (let i = 0; i < 3; i++) part(st, G.box(0.44, 0.012, 0.03), 0xb8c4d0, { p: [-0.05, DESK + 0.034, -0.385 + i * 0.045], line: 0 }); part(st, G.cyl(0.05, 0.045, 0.11, 14), RED, { p: [-0.42, DESK + 0.055, -0.33] }); part(st, G.torus(0.034, 0.01), RED, { p: [-0.48, DESK + 0.055, -0.33], line: 0.5 }); part(st, G.cyl(0.08, 0.06, 0.12, 12), 0xc8663a, { p: [-0.86, DESK + 0.06, -0.5] }); for (let i = 0; i < 6; i++) part(st, G.sphere(0.07, 8), LEAF, { p: [-0.86 + Math.cos(i) * 0.06, DESK + 0.2 + (i % 3) * 0.05, -0.5 + Math.sin(i) * 0.06], s: [0.6, 1.5, 0.6] });
  // プリンター
  part(st, G.round(0.4, 0.22, 0.36, 0.05), WHITE, { p: [0.86, DESK + 0.11, -0.54] }); part(st, G.box(0.3, 0.02, 0.05), 0x120d0a, { p: [0.86, DESK + 0.222, -0.56], line: 0 }); part(st, G.box(0.24, 0.05, 0.02), 0x3a4a6a, { p: [0.86, DESK + 0.13, -0.352], line: 0 }); part(st, G.sphere(0.015, 6), 0x5fe08a, { p: [0.98, DESK + 0.17, -0.35], line: 0 });
  // クローゼット
  const cx = 1.72; part(st, G.box(1.0, 2.2, 0.04), 0x6a4630, { p: [cx, 1.1, -1.06] }); for (const s of [-1, 1]) part(st, G.box(0.05, 2.2, 0.6), 0xe8d8c0, { p: [cx + s * 0.5, 1.1, -0.78] }); for (const y of [0.05, 2.2]) part(st, G.box(1.05, 0.08, 0.62), 0xe8d8c0, { p: [cx, y, -0.78] }); part(st, G.cyl(0.018, 0.018, 1, 8), SILVER, { p: [cx, 1.98, -0.78], r: [0, 0, PI / 2] }); jacket(st, [cx - 0.32, 1.55, -0.8], 0x6a7a94, 0.8); jacket(st, [cx + 0.32, 1.55, -0.8], 0x4a6a5a, 0.8);
  M.suit = jacket(g, [cx, 1.55, -0.66], 0x43434d, 0.9); bake(M.suit);
  bake(st);
  // 本だなの絵（ロールスクリーン）。うしろは散らかっている
  const px = -1.62, bg = M.shelf = group(g, [px, 0, -0.62]), fr = group(bg); for (const s of [-1, 1]) part(fr, G.cyl(0.02, 0.02, 2.2, 8), SILVER, { p: [s * 0.52, 1.1, -0.02] }); part(fr, G.cyl(0.05, 0.05, 1.12, 12), SILVER, { p: [0, 2.2, 0], r: [0, 0, PI / 2] }); for (let i = 0; i < 14; i++) part(fr, G.box(0.3, 0.2, 0.22), [0xc89858, RED, SKY, PINK, WHITE][i % 5], { p: [-0.36 + (i * 5 % 4) * 0.24, 0.1 + (i / 4 | 0) * 0.2, -0.3], r: [i, i * 0.7, 0] }); bake(fr);
  M.half = [-1, 1].map(s => { const q = group(bg, [s * 0.5, 1.12, 0]), t = canvasTex(250, 520, c => { c.save(); c.translate(s < 0 ? 0 : -250, 0); books(c, 500, 520); c.restore(); }); const m = card(q, 0.5, 2.1, t, [-s * 0.25, 0, 0]); m.material.side = THREE.DoubleSide; return q; });
  M.cable = cables(g, [-0.55, 0.0, -0.05]); bake(M.cable);
  monitor(g); people(); M.names = ['部長', 'お客さま', 'カタマリ', 'ねこ田', '席次係長', 'わたし'];
  M.chair = chair(g);
  // まどのガラスと、外の町
  M.glass = part(g, plane(1.84, 1.5), new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide }), { p: [0, 1.72, D], line: 0 });
  M.town = group(g); for (let i = 0; i < 9; i++) { part(M.town, G.box(2.6, 2 + (i * 7 % 5) * 0.5, 2), [0xf5c8a0, 0xb8d8c8, 0xf0e0b8][i % 3], { p: [-13 + i * 3.2, -2.4, 14 + (i % 2) * 3], line: 0.5 }); part(M.town, G.cone(2, 1.2, 4), [0xc8663a, 0x5a7a9a][i % 2], { p: [-13 + i * 3.2, -0.8 + (i * 7 % 5) * 0.25, 14 + (i % 2) * 3], r: [0, PI / 4, 0] }); } bake(M.town);
  // 自分の服：上はスーツ、下は クマのパジャマ
  const d = C.self; M.wear = [group(d.body), ...d.legs.map(l => group(l))]; const f = { body: M.wear[0] }; tie(f, NAVY); lapel(f, 0xd0521c); bake(M.wear[0]);
  for (const l of M.wear.slice(1)) { part(l, G.cap(0.108, 0.42), PJ, { p: [0, -0.3, 0] }); part(l, G.sphere(0.13, 14), PINK, { p: [0, -0.6, 0.06], s: [0.95, 0.6, 1.5] }); for (const y of [-0.2, -0.42]) { part(l, G.sphere(0.055, 12), 0xb87c48, { p: [0, y, 0.095], s: [1, 0.9, 0.4], line: 0.5 }); for (const s of [-1, 1]) { part(l, G.sphere(0.022, 8), 0xb87c48, { p: [s * 0.042, y + 0.046, 0.095], line: 0.4 }); part(l, G.sphere(0.008, 6), 0x120d0a, { p: [s * 0.02, y + 0.01, 0.122], line: 0 }); } part(l, G.sphere(0.02, 8), WHITE, { p: [0, y - 0.015, 0.117], s: [1, 0.8, 0.4], line: 0 }); } bake(l); }
  // 講師の小道具
  const s = C.sen; M.dis = { cable: cables(s.head, [0, 0.2, -0.03]), hang: group(s.body) }; M.dis.cable.scale.setScalar(1.35); bake(M.dis.cable); part(M.dis.hang, G.torus(0.07, 0.018, 4.4), SILVER, { p: [0, 1.34, -0.1], r: [0, 0, -0.6] }); part(M.dis.hang, G.cyl(0.016, 0.016, 0.7, 8), SILVER, { p: [0, 0.92, -0.32] }); part(M.dis.hang, G.cap(0.03, 0.62, 8), WOOD, { p: [0, 0.55, -0.2], r: [0, 0, PI / 2] }); bake(M.dis.hang);
  // 宇宙（珍エンド用）
  const u = M.sora = group(root); part(u, G.sphere(3, 40), 0x4aa8e8, { p: [0, -3.4, -4] }); for (let i = 0; i < 9; i++) part(u, G.sphere(0.7, 12), 0x5fc06a, { p: [Math.sin(i * 2.4) * (0.6 + i * 0.22), -3.4 + 2.62 - i * 0.24, -4 + 1.15 + i * 0.12], s: [1.25, 0.62, 0.6], line: 0.5 }); for (let i = 0; i < 60; i++) part(u, G.sphere(0.05, 6), i % 5 ? 0xffffff : YEL, { p: [Math.sin(i * 12.9) * 12, Math.cos(i * 7.3) * 9, -14], flat: true, line: 0 }); part(u, G.sphere(0.7, 24), 0xffe48a, { p: [1.8, 3.2, -9] }); bake(u); u.visible = false;
}
/** 止まっている人は、1つの形にまとめる（動く K は、最後の場面だけ） */
function freeze() { const k = M.KS, q = M.K0 = group(M.T[2].g), c = k.root, out = []; put(k, 2, 'shock'); k.look = null; k.set({ tilt: 0.28, lx: -2.3, le: -1.2, nod: -0.1 }, true); k.mood = 'shock'; for (let i = 0; i < 12; i++) k.update(0.1); q.add(c); c.traverse(o => { o.userData = { ...o.userData, live: false }; if (!o.visible) out.push(o); }); out.forEach(o => o.removeFromParent()); bake(q); }
/** いつもの顔ぶれにもどす */
export function seat() {
  M.tiles.forEach((d, i) => put(d, i, ['calm', 'happy', 'shock', 'happy', 'calm', 'calm'][i])); near(true); const k = M.K; k.look = null; k.set({ tilt: 0.28, lx: -2.3, le: -1.2, nod: -0.1 }, true); k.mood = 'shock'; for (let i = 0; i < 12; i++) k.update(0.1); if (!M.K0) freeze(); M.K0.visible = true; k.root.visible = false; gone(M.H);
  M.T.forEach((t, i) => { label(i, M.names[i]); t.off.visible = t.ring.visible = false; t.mic.visible = i === 5; t.g.position.set(TX[i % 2] - (i % 2 * 2 - 1) * PX, TY[i >> 1], 0); t.g.rotation.set(0, 0, 0); t.g.scale.setScalar(1); t.g.visible = true; });
  M.T[3].g.add(M.cat); M.cat.visible = true; M.cat.position.set(0.12, -0.13, zc(1) + 0.06); M.cat.rotation.set(0, 0, 0); M.cat.scale.set(0.95, 0.95, 0.4);
}
export const bare = () => { for (const k in M.dis) M.dis[k].visible = false; };
export const wearSuit = on => M.wear.forEach(w => { w.visible = on; });
export function reset() {
  bare(); wearSuit(false); seat(); M.col.forEach(c => c.rotation.set(0, 0, 0)); M.glow.visible = false; M.half.forEach(h => { h.rotation.set(0, 0, 0); h.scale.setScalar(1); h.visible = true; }); M.suit.visible = true; M.suit.rotation.set(0, 0, 0); M.cable.visible = true; M.cable.rotation.set(0, 0, 0); M.cable.scale.setScalar(1);
  M.chair.visible = false; M.chair.position.set(0, 0, 1.7); M.chair.rotation.set(0, PI, 0); M.chair.top.position.set(0, 0, 0); M.chair.pole.scale.set(1, 1, 1); M.glass.visible = true; M.town.visible = false; M.sora.visible = false; C.self.root.rotation.order = 'XYZ'; C.sen.root.rotation.order = 'XYZ'; C.self.legs.forEach(l => { l.visible = true; });
}
/** いつもの立ち位置と、部屋のほうを見る（画面のカメラからの）絵 */
export const HOME = [[0, 1.6, 1.55], [0, 1.54, MZ]], REV = [[0, 1.5, -0.35], [0, 1.12, 1.9]], WIDE = [[0, 1.95, 2.75], [0, 1.5, -0.4]];

// ================================================================ 講師の登場
const sen = () => C.sen, mv = (d, p, s, sec, h, r) => { const a = d.root.scale.x; tween(sec, k => d.root.scale.setScalar(a + (s - a) * k), ease.lin).catch(() => {}); return jump(d.root, p, sec, h, r); };
const lookAll = o => M.tiles.forEach(d => { if (d !== M.K) d.look = o; });
export const SPOTS = {
  // 6つの窓を、内がわから とびらのように押し開けて、つくえの上に立つ
  画面をこじ開ける: { place: 'heya', async in() {
    glide([0, 1.75, 2.2], [0, 1.55, MZ], 0.3); for (let i = 0; i < 2; i++) { audio.play('step'); shake(0.5); await tween(0.13, k => M.col.forEach((c, j) => { c.rotation.y = (j ? 1 : -1) * Math.sin(k * PI) * 0.12; })); }
    M.glow.visible = true; const d = full([0, 0.87, MZ - 0.3], 0.56, [0, 0, 0], { lx: -1.4, rx: -1.4, lz: -0.5, rz: 0.5, le: 0, re: 0, hide: 1 }); audio.play('fusumaBang'); audio.play('launch', { volume: 0.5 }); shake(1); flash('#bfeaff', 0.6); d.set({ lz: -1.4, rz: 1.4, lx: -0.6, rx: -0.6 }); glide(...WIDE, 0.4);
    await tween(0.28, k => M.col.forEach((c, j) => { c.rotation.y = (j ? 1 : -1) * k * 1.75; }), ease.back); await wait(0.12); audio.play('boing'); await mv(d, [0, DESK + 0.01, -0.3], 0.95, 0.3, 0.3); d.rest(); pop(d); land(); return d;
  }, async out() { const d = sen(); d.stick.visible = false; audio.play('whoosh'); await mv(d, [0, 0.87, MZ - 0.3], 0.5, 0.24, 0.3); audio.play('fusumaBang'); await tween(0.18, k => M.col.forEach((c, j) => { c.rotation.y = (j ? 1 : -1) * (1 - k) * 1.75; })); d.root.visible = false; M.glow.visible = false; shake(0.5); } },
  // 上の窓から出て、窓のふちを 階段のように おりてくる。近づくほど大きい
  窓の階段: { place: 'heya', async in() {
    const t = M.T[1], A = tile(1); M.O.root.visible = false; const d = full([A[0], A[1] - 0.2, MZ - 0.12], 0.24, [0, -0.3, 0], HID); audio.play('step'); lookAll(d.head); await wait(0.14); t.ring.visible = true; glide([0, 1.7, 2.3], [0, 1.45, MZ], 0.4);
    for (const [x, y, z, s] of [[-0.265, 1.345, MZ + 0.05, 0.32], [0.265, 0.9, MZ + 0.1, 0.42], [-0.1, DESK, -0.3, 0.6]]) { audio.play('boing', { volume: 0.5 }); await mv(d, [x, y, z], s, 0.17, 0.2, [0, x < 0 ? 0.4 : -0.4, 0]); audio.play('step'); shake(0.3); }
    glide([0, 1.7, 2.75], [0, 1.25, 0], 0.3); d.set({ lx: -2.6, rx: -2.6 }); audio.play('launch', { volume: 0.5 }); await mv(d, [0.05, 0, 0.4], 1.05, 0.3, 0.5, [0, 0, 0]); d.rest(); pop(d); land(); puff([0, 0.15, 0.5], 6, 0.7); return d;
  }, async out() { const d = sen(); d.stick.visible = false; audio.play('whoosh'); await mv(d, tile(4), 0.4, 0.2, 0.5); await mv(d, [tile(1)[0], tile(1)[1] - 0.2, MZ - 0.1], 0.22, 0.2, 0.3); d.root.visible = false; } },
  // うすい紙で印刷されて出て、床で ぷくっと ふくらむ
  プリンター: { place: 'heya', async in() {
    glide([0.75, 1.55, 1.75], [0.85, 1.2, -0.5], 0.3); const d = full([0.86, -0.2, -0.56], 0.62, [0, 0, 0], { lx: 0, rx: 0, lz: -0.06, rz: 0.06, le: 0, re: 0, hide: 1 }), f = d.root.scale; f.z = 0.012; for (let i = 0; i < 4; i++) { audio.play('chopsticks'); audio.play('bag', { volume: 0.5 }); await tween(0.13, k => { d.root.position.y = -0.2 + (i + k) * 0.285; }, ease.lin); }
    audio.play('whoosh'); glide([0.45, 1.7, 2.75], [0.45, 1.2, 0], 0.4); const a = d.root.position.clone(); await tween(0.36, k => { d.root.position.set(a.x - k * 0.36, a.y * (1 - k) + Math.sin(k * PI) * 0.25, a.z + k * 0.95); d.root.rotation.set(Math.sin(k * 6) * 0.3, 0, Math.sin(k * 9) * 0.3); const s = 0.62 + k * 0.43; f.set(s, s, 0.012); }, ease.lin); d.root.rotation.set(0, 0, 0); await wait(0.12); audio.play('boing'); audio.play('gulp', { count: 1 });
    await tween(0.22, k => { f.set(1.05 + Math.sin(k * PI) * 0.12, 1.05, 0.02 + k * 1.03); }, ease.back); f.setScalar(1.05); d.rest(); pop(d); land(); return d;
  }, async out() { const d = sen(), f = d.root.scale; d.stick.visible = false; audio.play('slide'); await tween(0.15, k => { f.z = 1.05 - k * 1.03; }); audio.play('whoosh'); await tween(0.25, k => { d.root.position.set(0.5 + k * 3, k * 1.4, 0.4 + k * 0.6); d.root.rotation.z = k * 4; }, ease.in); d.root.visible = false; } },
  // つくえの下の線の山から、線をかぶって すべり出る
  線の山: { place: 'heya', async in() {
    const c = M.cable; glide([-0.35, 1.5, 2.1], [-0.5, 0.85, -0.2], 0.3); for (let i = 0; i < 2; i++) { audio.play('bag'); shake(0.3); await tween(0.15, k => { c.rotation.z = Math.sin(k * 6.28) * 0.25; c.scale.setScalar(1 + Math.sin(k * PI) * 0.35); }); }
    c.visible = false; M.dis.cable.visible = true; const d = full([-0.5, 0.2, -1.75], 0.95, [PI / 2, 0, 0], { lx: -2.9, rx: -2.9, le: 0, re: 0, hide: 1 }); audio.play('slide'); audio.play('chopsticks'); debris([-0.5, 0.3, 0], 3, 4, [0x1d1a20, YEL, RED], 0.3); await move(d.root, { p: [-0.5, 0.2, -0.75] }, 0.28, ease.out); await wait(0.1); glide([-0.2, 1.7, 2.75], [-0.35, 1.2, 0], 0.3); audio.play('boing'); await jump(d.root, [-0.45, 0, 0.4], 0.32, 0.4, [0, 0.12, 0]); d.root.scale.setScalar(1.05); d.rest(); pop(d); land(); return d;
  }, async out() { const d = sen(); d.stick.visible = false; await tween(0.14, k => { d.root.rotation.x = k * PI / 2; d.root.position.y = 0.2 * k; }); audio.play('slide'); await move(d.root, { p: [-0.5, 0.2, -1.8] }, 0.24, ease.in); d.root.visible = false; bare(); M.cable.visible = true; } },
  // りっぱな本だなは、ただの絵。まん中から やぶって出る
  にせの本だな: { place: 'heya', async in() {
    glide([-1.1, 1.65, 1.9], [-1.55, 1.3, -0.6], 0.35); await wait(0.12); for (let i = 0; i < 2; i++) { audio.play('step'); shake(0.35); await tween(0.13, k => M.half.forEach((h, j) => { h.rotation.y = (j ? 1 : -1) * Math.sin(k * PI) * 0.16; })); }
    const d = full([-1.62, 0, -0.86], 0.98, [0, 0.2, 0], { lx: -1.5, rx: -1.5, le: 0, re: 0, hide: 1 }); audio.play('envelope'); audio.play('fusumaBang'); shake(1); flash('#fff', 0.4); debris([-1.62, 1.3, -0.4], 5, 5, [WHITE, 0x7a4a2c, RED], 0.5); d.set({ lz: -1.2, rz: 1.2 }); await tween(0.2, k => M.half.forEach((h, j) => { h.rotation.y = (j ? 1 : -1) * k * 1.9; h.rotation.z = (j ? 1 : -1) * k * 0.12; }), ease.back);
    glide([-0.85, 1.7, 2.75], [-1.25, 1.25, 0], 0.3); audio.play('boing'); await jump(d.root, [-1.3, 0, 0.25], 0.3, 0.35, [0, 0.15, 0]); d.root.scale.setScalar(1.05); d.rest(); pop(d); land(); return d;
  }, async out() { const d = sen(); d.stick.visible = false; audio.play('whoosh'); await jump(d.root, [-1.62, 0, -0.9], 0.26, 0.4); M.half.forEach(h => { h.rotation.set(0, 0, 0); h.scale.y = 0.02; }); audio.play('slide'); await tween(0.2, k => M.half.forEach(h => { h.scale.y = 0.02 + k * 0.98; h.position.y = 2.17 - k * 1.05; })); d.root.visible = false; } },
  // クローゼットに かけてあったスーツは、講師だった
  スーツの中: { place: 'heya', async in() {
    const c = M.suit; glide([1.15, 1.65, 1.9], [1.65, 1.35, -0.6], 0.35); await wait(0.1); audio.play('chopsticks'); await tween(0.3, k => { c.rotation.z = Math.sin(k * 12) * 0.16; }); c.visible = false; M.dis.hang.visible = true; const d = full([1.72, 0.12, -0.52], 0.95, [0, -0.2, 0], { lx: 0, rx: 0, lz: -0.2, rz: 0.2, le: 0, re: 0, hide: 1 }); d.look = null; flash('#fff', 0.35); audio.play('fusumaBang'); shake(0.6);
    await tween(0.3, k => { d.root.rotation.z = Math.sin(k * 9) * 0.1; }); glide([0.85, 1.7, 2.75], [1.25, 1.25, 0], 0.3); audio.play('boing'); d.set({ lx: -2.4, rx: -2.4 }); await jump(d.root, [1.3, 0, 0.25], 0.3, 0.45, [0, -0.15, 0]); d.root.scale.setScalar(1.05); d.rest(); pop(d); land(); return d;
  }, async out() { const d = sen(); d.stick.visible = false; audio.play('whoosh'); await jump(d.root, [1.72, 0.12, -0.55], 0.26, 0.4); d.root.visible = false; bare(); M.suit.visible = true; audio.play('chopsticks'); tween(0.4, k => { M.suit.rotation.z = Math.sin(k * 14) * 0.12 * (1 - k); }).catch(() => {}); } },
};

// ================================================================ ぶっ飛び
const mine = (p, m = 'shock', s = 1) => { const d = C.self; d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(0, 0, 0); d.root.scale.setScalar(s); d.mood = m; d.snappy = 28; d.look = null; d.rest(); d.set({ bow: 0, lk: 0, rk: 0, lean: 0, tilt: 0, twist: 0, nod: 0 }, true); d.update(0.001); wearSuit(true); return d; };
const start = () => { C.sen.root.visible = false; reset(); only('heya'); flash('#fff', 1); };
/** 「退出しました」の画面 */
export const bye = (s = 'あなたは\n退出しました', c = '#1b2230') => board(null, 1.12, 1.36, text(s, 560, 680, c, '#fff', 84), [0, 1.57, MZ + 0.05]);
export const BLASTS = {
  // 画面に吸いこまれて、全員の窓を つっ切り、部長の鼻に入って、くしゃみで飛ばされる
  async 強制退出() {
    start(); M.me.root.visible = false; const d = mine([0, 0, 0.5]); d.root.rotation.y = PI; cut([0, 1.7, 2.75], [0, 1.35, -0.4]); audio.bgm('doom'); M.T[5].ring.visible = true; lookAll(d.head); say(() => new V3(0, 1.0, 0.2), 'す、吸われる〜！'); audio.play('fridge'); await tween(0.55, k => { d.root.position.y = k * 0.2; d.root.rotation.z = Math.sin(k * 22) * 0.12; d.root.scale.set(1, 1 + k * 0.25, 1); d.set({ lx: -1.5 - k, rx: -1.5 - k, lk: k * 0.7, rk: k * 0.4 }); shake(0.3); });
    hush(); audio.play('whoosh'); const b = tile(5, -0.02), a = d.root.position.clone(), K = 0.2; await tween(0.4, k => { d.root.position.lerpVectors(a, new V3(b[0], b[1] - 0.12, b[2]), k); d.root.rotation.set(0, PI + k * 3.14, k * 9); d.root.scale.setScalar(1 + (K - 1) * k); }, ease.in); audio.play('gulp', { count: 1 }); shake(0.7); glide([0, 1.62, 1.95], [0, 1.56, MZ], 0.3); audio.bgm('cancan'); audio.setTempo(1.7); d.set({ lx: -2.8, rx: -2.8, lk: -0.6, rk: 0.6 });
    const go = [4, 2, 3, 1, 0]; for (const i of go) { const q = d.root.position.clone(), t = tile(i, 0.03), e = new V3(t[0], t[1] - 0.12 + (i ? 0 : 0.02), t[2]); audio.play('launch', { volume: 0.4 }); await tween(0.3, k => { d.root.position.lerpVectors(q, e, k); d.root.position.y += Math.sin(k * PI) * 0.12; d.root.rotation.z += 0.45; }, ease.lin); M.T.forEach((u, j) => { u.ring.visible = j === i; }); audio.play(i ? 'crash' : 'boing', { volume: 0.6 }); shake(0.6); const w = M.tiles[i], g = M.T[i].g; if (i && i !== 2) { w.mood = 'shock'; w.set({ lx: -2.8, rx: -2.8 }); } if (i === 3) M.cat.rotation.z = 3.1; if (i) tween(0.5, k => { g.rotation.z = Math.sin(k * 18) * 0.12 * (1 - k); }).catch(() => {}); }
    // 鼻に つまる
    M.nose.visible = true; const n = M.nose; audio.play('slide'); await tween(0.35, k => { d.root.scale.setScalar(K * (1 - k * 0.45)); d.root.position.set(tile(0)[0], tile(0)[1] - 0.12 - k * 0.03, MZ + 0.02 - k * 0.12); }); say(() => new V3(...tile(0, 0.1)), 'ふ、ふぁ……'); for (let i = 0; i < 2; i++) await tween(0.24, k => { n.scale.setScalar(1 + (i + k) * 0.13); }); await wait(0.1); say(() => new V3(...tile(0, 0.1)), 'ふぁっくしょん！！'); audio.play('launch'); audio.play('fart', { size: 0.4 }); shake(1.4); flash('#fff', 0.5); n.scale.setScalar(0.9); hush(); await splat([-0.2, 1.2, MZ + 0.1]); d.root.visible = false;
    const s = bye(); M.room.add(s); M.bye = s; audio.play('chime'); flash('#fff', 0.4); cut(...HOME); await wait(1.15); s.removeFromParent();
  },
  // いすの高さのレバーが こわれて、どんどん上がり、まどから飛ぶ
  async いす発射() {
    start(); M.town.visible = true; const c = M.chair; c.visible = true; c.position.set(0, 0, 1.9); const d = mine([0, -0.14, 1.88]); d.root.rotation.y = PI; d.set({ lk: -1.5, rk: -1.5, lx: -0.7, rx: -0.7 }, true); d.look = view.pos; cut([0, 1.75, -0.4], [0, 1.25, 1.9]); audio.bgm('doom'); await wait(0.35); say(d, 'いすの高さが、おかしい'); audio.play('chopsticks'); await wait(0.6);
    for (let i = 0; i < 4; i++) { audio.play('fridge', { volume: 0.5 }); audio.play('boing', { volume: 0.5 }); const u = i * 0.22; await tween(0.2, k => { const y = u + k * 0.22; c.top.position.y = y; c.pole.scale.y = 1 + y * 4; c.pole.position.y = 0.26 + y * 0.55; d.root.position.y = -0.14 + y; c.rotation.y = d.root.rotation.y = PI + (i + k) * (i + k) * 0.8; shake(0.2); }, ease.back); } hush(); await wait(0.1);
    audio.bgm('cancan'); audio.setTempo(1.8); let n = 0; const r0 = c.rotation.y; await tween(0.95, k => { c.rotation.y = d.root.rotation.y = r0 + k * k * 46; shake(0.2 + k * 0.5); if (k > n * 0.12) { n++; audio.play('whoosh', { volume: 0.4 }); } d.set({ lz: -1.5, rz: 1.5, lx: 0, rx: 0, le: 0, re: 0 }); }, ease.lin); audio.play('launch'); shake(1.4);
    await tween(0.22, k => { c.position.z = 1.9 + k * 1.4; d.root.position.z = 1.88 + k * 1.4; }, ease.in); M.glass.visible = false; c.visible = false; audio.play('glass'); audio.play('crash'); flash('#fff', 0.7); debris([0, 1.7, 3.1], 12, 5, [0xdff6ff, 0xffffff, 0xbfeaff], 0.45); d.root.visible = false; cut([0, 1.75, 2.5], [0, 2.1, 8]); await flyStar([0, 1.5, 4.6], [-2, 9, 26], { arc: 2, big: 1.8 }); M.town.visible = false;
  },
};
