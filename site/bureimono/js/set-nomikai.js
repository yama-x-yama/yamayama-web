// 飲み会「居酒屋 ほどほど」の世界：店の前・座敷・お会計の3つの場所、人物、講師の登場、ぶっ飛び
import { THREE, G, part, group, flat, toon, bake, canvasTex } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { flash } from './ui.js';
import { C, full, jump, HID, pop, land, DIVE, STAND, puff, debris, flyStar, splat, fall, only } from './stage.js';

/** このステージだけの物 */
export const M = {};
const DARK = 0x4a2f20, WOOD = 0x9a6238, LIGHT = 0xd9a866, WALL = 0xe2c48c, RED = 0xd8343a, NAVY = 0x23407c, BEER = 0xffb92e, GOLD = 0xf2c230, CRAB = 0xe8452c;
const plane = (w, h) => new THREE.PlaneGeometry(w, h);
const font = px => `900 ${px}px "Dela","Zen",sans-serif`;
/** 字を書いた板。vert:1 でたて書き */
export function textTex(text, w, h, bg, fg, px, o = {}) {
  return canvasTex(w, h, c => {
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); } o.draw?.(c); c.fillStyle = fg; c.font = font(px); c.textAlign = 'center'; c.textBaseline = 'middle';
    const L = o.vert ? [...text] : text.split('\n'), g = o.gap ?? px * 1.08; L.forEach((s, i) => { const y = h / 2 + (i - (L.length - 1) / 2) * g; if (o.edge) { c.lineWidth = px * 0.16; c.strokeStyle = o.edge; c.lineJoin = 'round'; c.strokeText(s, w / 2, y); } c.fillText(s, w / 2, y); });
  });
}
export const board = (parent, w, h, tex, p, r, back = 0x1a1410, lit) => { const g = group(parent, p, r); if (back !== null) part(g, G.box(w + 0.05, h + 0.05, 0.03), back, { p: [0, 0, -0.018] }); part(g, plane(w, h), lit ? flat(0xffffff, { map: tex }) : toon(0xffffff, { map: tex }), { line: 0 }); return g; };

// ================================================================ 小物
export const TOP = 0.52; // つくえの上
/** 中ジョッキ。k:色, n:のこり 0〜1 */
export function mug(parent, p, k = BEER, n = 1, foam = true, s = 1, raw) {
  const g = group(parent, p); part(g, G.cyl(0.052, 0.047, 0.13, 14), 0xe6f3f6, { p: [0, 0.065, 0], line: 0.8 }); if (n > 0) part(g, G.cyl(0.0535, 0.049, 0.105 * n, 14), k, { p: [0, 0.012 + 0.0525 * n, 0], line: 0 });
  part(g, G.torus(0.036, 0.011, 6.3, 12), 0xe6f3f6, { p: [0.062, 0.065, 0], s: [0.8, 1, 1], line: 0.6 }); if (foam) { part(g, G.cyl(0.056, 0.054, 0.03, 14), 0xffffff, { p: [0, 0.125, 0], line: 0.6 }); for (let i = 0; i < 4; i++) part(g, G.sphere(0.026, 8), 0xffffff, { p: [Math.cos(i * 1.57) * 0.026, 0.142, Math.sin(i * 1.57) * 0.026], line: 0.4 }); }
  else part(g, G.cyl(0.049, 0.049, 0.004, 14), 0xffffff, { p: [0, 0.1295, 0], line: 0 }); if (!raw) bake(g); g.scale.setScalar(s); return g;
}
/** ビールびん。ラベルは +z */
export function bottle(parent, p, s = 1, raw) {
  const g = group(parent, p); part(g, G.lathe([[0, 0], [0.042, 0], [0.044, 0.02], [0.044, 0.17], [0.018, 0.235], [0.016, 0.3], [0, 0.3]], 14), 0x6b3a1a, { line: 0.8 }); part(g, G.cyl(0.02, 0.02, 0.02, 10), GOLD, { p: [0, 0.3, 0], line: 0.5 }); part(g, G.cyl(0.0455, 0.0455, 0.085, 14), 0xf7f1df, { p: [0, 0.095, 0], line: 0.3 }); part(g, G.sphere(0.024, 10), RED, { p: [0, 0.095, 0.036], s: [1, 1, 0.5], line: 0 }); if (!raw) bake(g); g.scale.setScalar(s); return g;
}
export function tokkuri(parent, p, s = 1) {
  const g = group(parent, p); part(g, G.lathe([[0, 0], [0.034, 0], [0.047, 0.03], [0.046, 0.075], [0.02, 0.125], [0.019, 0.14], [0.03, 0.165], [0.024, 0.165], [0, 0.15]], 16), 0xf4f1e6, { line: 0.8 }); for (const y of [0.055, 0.08]) part(g, G.torus(0.046, 0.004, 6.3, 16), NAVY, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], line: 0 }); part(g, G.cone(0.013, 0.03, 6), 0xf4f1e6, { p: [0, 0.163, 0.031], r: [1.25, 0, 0], line: 0.5 }); bake(g); g.scale.setScalar(s); return g;
}
export function ochoko(parent, p, s = 1) { const g = group(parent, p); part(g, G.lathe([[0, 0], [0.018, 0], [0.033, 0.035], [0.029, 0.035], [0, 0.012]], 14), 0xf4f1e6, { line: 0.7 }); part(g, G.cyl(0.027, 0.027, 0.003, 12), 0xd6ecf5, { p: [0, 0.029, 0], line: 0 }); bake(g); g.scale.setScalar(s); return g; }
/** 巨大なかに（正面 +z。はば約1.5）。suit:1 は着ぐるみ（胴につける） */
function makeCrab(suit, raw) {
  const g = group(null); if (!suit) { part(g, G.sphere(0.46, 24), CRAB, { p: [0, 0.5, 0], s: [1.25, 0.78, 0.7], line: 1.2 }); part(g, G.sphere(0.42, 20), 0xffd9b8, { p: [0, 0.42, 0.06], s: [1.15, 0.62, 0.7], line: 0 }); } else { part(g, G.sphere(0.46, 24), CRAB, { p: [0, 0.3, -0.18], s: [1.3, 1.0, 0.62], line: 1.2 }); part(g, G.sphere(0.3, 20), 0xffd9b8, { p: [0, 0.2, 0.06], s: [1.0, 0.95, 0.75], line: 0.6 }); }
  const y0 = suit ? 0.28 : 0.45; for (let i = 0; i < 5; i++) part(g, G.cone(0.035, 0.07, 6), 0xb52f1c, { p: [-0.32 + i * 0.16, y0 + (suit ? 0.45 : 0.36) - Math.abs(i - 2) * 0.05, suit ? -0.2 : 0.1], line: 0.5 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = 0.25 - i * 0.42; part(g, G.cap(0.045, 0.3, 8), CRAB, { p: [s * 0.68, y0 - 0.02 - i * 0.12, -0.06], r: [0, 0, s * (Math.PI / 2 + a)] }); part(g, G.cone(0.042, 0.3, 8), 0xb52f1c, { p: [s * (0.92 - i * 0.03), y0 - 0.2 - i * 0.1, -0.06], r: [Math.PI, 0, s * 0.25] }); }
  if (!suit) { for (const s of [-1, 1]) { part(g, G.cap(0.025, 0.12, 6), CRAB, { p: [s * 0.16, 0.9, 0.12] }); part(g, G.sphere(0.085, 14), 0xffffff, { p: [s * 0.16, 1.02, 0.13] }); part(g, G.sphere(0.036, 10), 0x120d0a, { p: [s * 0.15, 1.02, 0.2], line: 0 }); } part(g, G.torus(0.09, 0.012, Math.PI, 12), 0x1a1410, { p: [0, 0.5, 0.36], r: [0, 0, Math.PI], line: 0 }); }
  return raw ? g : bake(g);
}
/** はさみ。上向き */
function claw(parent, p, r, s = 1, raw) { const g = group(parent, p, r); part(g, G.sphere(0.13, 14), CRAB, { p: [0, 0.1, 0], s: [1, 1.15, 0.7] }); for (const q of [-1, 1]) part(g, G.cone(0.075, 0.26, 10), CRAB, { p: [q * 0.075, 0.3, 0], r: [0, 0, q * 0.28], s: [1, 1, 0.7] }); part(g, G.sphere(0.07, 8), 0xffd9b8, { p: [0, 0.09, 0.06], line: 0 }); if (!raw) bake(g); g.scale.setScalar(s); return g; }
function crate(col = 0xffc72e) { const g = group(null); part(g, G.box(0.52, 0.34, 0.4), col); part(g, G.box(0.44, 0.02, 0.32), 0x5a3a1a, { p: [0, 0.17, 0], line: 0 }); for (let i = 0; i < 6; i++) part(g, G.cyl(0.032, 0.05, 0.16, 8), 0x6b3a1a, { p: [-0.16 + (i % 3) * 0.16, 0.22, i > 2 ? 0.09 : -0.09], line: 0.6 }); for (const s of [-1, 1]) part(g, G.box(0.2, 0.07, 0.01), 0x2a2422, { p: [0, 0.06, s * 0.202], line: 0 }); part(g, G.box(0.4, 0.09, 0.01), 0xffffff, { p: [0, -0.07, 0.203], line: 0 }); return bake(g); }

// ================================================================ 人物
/** 5人を、すわった形（sit）と立った形で作る */
const kinds = {
  // 部長：ネクタイを頭に巻く
  bucho: sit => P.doll({ sit, square: true, skin: 0xf0b48a, top: 0xffffff, bottom: 0x474c5c, shoes: 0x2a2422, hairColor: 0x3a3230, brow: 2.1, scale: 1.06,
    hair: (h, c) => { part(h, G.round(0.51, 0.13, 0.46, 0.06), c, { p: [0, 0.285, -0.03] }); part(h, G.box(0.48, 0.34, 0.1), c, { p: [0, 0.1, -0.2] }); part(h, G.round(0.545, 0.075, 0.51, 0.03), 0x2f6fd0, { p: [0, 0.215, 0] }); part(h, G.sphere(0.06, 10), 0x2f6fd0, { p: [0.28, 0.21, 0.12] }); part(h, G.box(0.1, 0.36, 0.025), 0x2f6fd0, { p: [0.335, 0.02, 0.12], r: [0, 0, 0.12] }); for (let i = 0; i < 3; i++) part(h, G.box(0.105, 0.03, 0.03), GOLD, { p: [0.325 + i * 0.012, 0.1 - i * 0.1, 0.12], r: [0, 0, 0.5], line: 0 }); for (const s of [-1, 1]) { part(h, G.sphere(0.062), c, { p: [s * 0.062, -0.075, 0.24], s: [1.35, 0.6, 0.6], r: [0, 0, s * 0.25], line: 0.5 }); part(h, G.sphere(0.05, 10), 0xff8a78, { p: [s * 0.18, -0.05, 0.215], s: [1.2, 0.75, 0.4], line: 0 }); } },
    extra: d => { for (const s of [-1, 1]) part(d.body, G.box(0.11, 0.1, 0.02), 0xf2f2ee, { p: [s * 0.075, 0.52, 0.17], r: [-0.3, s * 0.2, s * -0.5], line: 0.5 }); for (let i = 0; i < 3; i++) part(d.body, G.sphere(0.014, 8), 0x9aa3ad, { p: [0, 0.38 - i * 0.1, 0.232 + i * 0.008], line: 0 }); } }),
  // 課長：ずっと小声
  kacho: sit => P.doll({ sit, skin: 0xf3d0ae, top: 0x66708a, bottom: 0x3a4052, shoes: 0x2a2422, hairColor: 0x4a4440, glasses: 0x2a2c34, scale: 0.94,
    hair: (h, c) => { part(h, G.dome(0.288, 22, 0.54), c, { p: [0, 0.035, -0.04], r: [-0.45, 0, 0] }); part(h, G.sphere(0.17), c, { p: [0.09, 0.22, 0.1], s: [1.25, 0.42, 0.85], r: [0, 0, -0.28] }); part(h, G.sphere(0.1), c, { p: [-0.16, 0.2, 0.12], s: [1, 0.45, 0.8], r: [0, 0, 0.5] }); },
    extra: d => { part(d.body, G.box(0.12, 0.3, 0.02), 0xffffff, { p: [0, 0.4, 0.205], r: [-0.18, 0, 0], line: 0.4 }); part(d.body, G.box(0.05, 0.28, 0.025), 0x8a3a4a, { p: [0, 0.38, 0.215], r: [-0.17, 0, 0], line: 0.4 }); for (const s of [-1, 1]) part(d.body, G.box(0.07, 0.3, 0.02), 0x586178, { p: [s * 0.09, 0.42, 0.195], r: [-0.18, s * 0.2, s * -0.3], line: 0.5 }); } }),
  // 先輩：すぐ泣く
  senpai: sit => P.doll({ sit, top: 0x6fc7a8, bottom: 0x4a5a72, shoes: 0xffffff, hairColor: 0x5a3626, scale: 0.98,
    hair: (h, c) => { part(h, G.dome(0.292, 22, 0.56), c, { p: [0, 0.03, -0.035], r: [-0.5, 0, 0] }); part(h, G.sphere(0.13), c, { p: [0, 0.24, -0.24] }); part(h, G.cap(0.075, 0.26, 10), c, { p: [0, 0.02, -0.34], r: [-0.25, 0, 0] }); part(h, G.torus(0.07, 0.025), 0xff8fb0, { p: [0, 0.2, -0.29], r: [0.9, 0, 0] }); for (const s of [-1, 1]) part(h, G.sphere(0.09), c, { p: [s * 0.13, 0.19, 0.15], s: [1.1, 0.7, 0.6], r: [0, 0, s * -0.5], line: 0.7 }); },
    extra: d => { part(d.body, G.torus(0.13, 0.035), 0xffffff, { p: [0, 0.55, 0.01], r: [Math.PI / 2 - 0.1, 0, 0] }); part(d.arms[1].hand, G.box(0.16, 0.16, 0.015), 0xffffff, { p: [-0.02, -0.08, 0.05], r: [0.3, 0.2, 0.4], line: 0.7 }); } }),
  // 幹事：いつも電卓、たすき
  kanji: sit => { const d = P.doll({ sit, top: 0x3f7fd0, bottom: 0x8a7350, shoes: 0xffffff, hairColor: 0x2b211c, skin: 0xe9b98c,
    hair: (h, c) => { part(h, G.dome(0.294, 22, 0.5), c, { p: [0, 0.05, -0.04], r: [-0.35, 0, 0] }); for (let i = 0; i < 7; i++) part(h, G.cone(0.06, 0.16, 8), c, { p: [-0.18 + i * 0.06, 0.28 - Math.abs(i - 3) * 0.02, 0.02 + (i % 2) * 0.08], r: [0.2, 0, 0.5 - i * 0.17] }); },
    extra: d => { const b = d.sash = group(d.body, [0, 0.3, 0.242], [-0.1, 0, -0.62]); part(b, G.box(0.56, 0.115, 0.012), 0xffffff, { line: 0.6 }); part(b, plane(0.52, 0.1), toon(0xffffff, { map: textTex('本日の幹事', 330, 64, '#fff', '#d8202f', 50) }), { p: [0, 0, 0.008], line: 0 }); } });
    const k = d.calc = group(d.arms[1].hand, [0, -0.1, 0.05], [-1.3, 0, 0]); part(k, G.round(0.17, 0.25, 0.035, 0.02), 0x2a2c34); part(k, G.box(0.13, 0.055, 0.01), 0xb9e0a0, { p: [0, 0.08, 0.02], line: 0.4 }); for (let i = 0; i < 9; i++) part(k, G.box(0.032, 0.024, 0.01), i % 3 === 2 ? 0xf2a23c : 0xf4f1e6, { p: [-0.043 + (i % 3) * 0.043, 0.02 - (i / 3 | 0) * 0.04, 0.02], line: 0.2 }); bake(k); return d; },
  // 同僚：お酒を飲まない。いつもメロンソーダ
  doryo: sit => { const d = P.doll({ sit, skin: 0xc98a5e, top: 0xe86fae, bottom: 0x2f3a5a, shoes: 0xffd21f, hairColor: 0x2a1c18, scale: 0.97,
    hair: (h, c) => { part(h, G.sphere(0.3), c, { p: [0, 0.1, -0.09], s: [1.05, 0.98, 0.9] }); for (let i = 0; i < 9; i++) { const a = -0.25 + i / 8 * (Math.PI + 0.5); part(h, G.sphere(0.095, 12), c, { p: [Math.cos(a) * 0.29, 0.1 + Math.sin(a) * 0.22, 0.03 + Math.sin(a) * 0.05] }); } for (let i = 0; i < 4; i++) part(h, G.sphere(0.075, 10), c, { p: [-0.13 + i * 0.087, 0.24, 0.15] }); },
    extra: d => { part(d.body, G.torus(0.13, 0.05), 0xc94f90, { p: [0, 0.54, -0.03], r: [Math.PI / 2 - 0.2, 0, 0] }); part(d.body, G.box(0.2, 0.12, 0.03), 0xc94f90, { p: [0, 0.16, 0.235], line: 0.6 }); for (const s of [-1, 1]) part(d.body, G.cap(0.008, 0.12, 6), 0xffffff, { p: [s * 0.05, 0.42, 0.21], line: 0.3 }); } });
    const m = group(d.arms[0].hand, [0, -0.09, 0.05], [-1.2, 0, 0]); part(m, G.cyl(0.055, 0.045, 0.17, 14), 0x5fd06a); part(m, G.sphere(0.055, 12), 0xfffbea, { p: [0, 0.1, 0] }); part(m, G.sphere(0.022, 8), RED, { p: [0.02, 0.16, 0] }); part(m, G.cyl(0.007, 0.007, 0.16, 6), 0xffffff, { p: [-0.035, 0.15, 0], r: [0, 0, 0.2], line: 0.4 }); bake(m); return d; },
};
const makeTenin = () => P.doll({ top: 0x2b3f78, bottom: 0x2a2c34, shoes: 0xffffff, hairColor: 0x3a2a22, scale: 0.97,
  hair: (h, c) => { part(h, G.dome(0.29, 22, 0.52), c, { p: [0, 0.035, -0.035], r: [-0.4, 0, 0] }); for (const s of [-1, 1]) part(h, G.sphere(0.1), c, { p: [s * 0.24, -0.02, -0.06], s: [0.6, 1.3, 1.1] }); part(h, G.torus(0.274, 0.03, 6.3, 22), 0xffffff, { p: [0, 0.13, -0.01], r: [Math.PI / 2 - 0.12, 0, 0] }); },
  extra: d => { for (const s of [-1, 1]) part(d.body, G.box(0.06, 0.42, 0.02), RED, { p: [s * 0.07, 0.34, 0.215], r: [-0.13, s * 0.15, s * -0.14], line: 0.5 }); part(d.body, G.torus(0.285, 0.02, 6.3, 20), RED, { p: [0, 0.1, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.84, 1], line: 0.4 }); } });
/** なみだ。d.cry(true) で流れる */
function tears(d) { const g = group(d.head); g.visible = false; const T = [-1, 1].flatMap(s => [0, 1, 2].map(i => { const m = part(g, G.sphere(0.034, 8), 0x7fd0f5, { s: [0.8, 1.2, 0.6], line: 0 }); m.o = [s, i / 3]; return m; })); d.cry = on => { g.visible = on; }; onFrame((dt, now) => { if (g.visible) T.forEach(m => { const t = (now * 1.6 + m.o[1]) % 1; m.position.set(m.o[0] * (0.165 + t * 0.1), -0.02 + t * 0.08 - t * t * 0.42, 0.25 - t * 0.05); }); }); }
/** となりの宴会の人（動かない置き物） */
function guest(col, hair) { const g = group(null); part(g, G.lathe([[0, 0], [0.3, 0.02], [0.28, 0.35], [0.2, 0.62], [0, 0.66]]), col); part(g, G.sphere(0.27, 18), 0xf3c49a, { p: [0, 0.92, 0] }); part(g, G.dome(0.29, 18, 0.5), hair, { p: [0, 0.96, -0.03], r: [-0.4, 0, 0] }); for (const s of [-1, 1]) { part(g, G.cap(0.07, 0.3, 8), col, { p: [s * 0.36, 0.78, 0.05], r: [0, 0, s * -0.7] }); part(g, G.sphere(0.08, 8), 0xf3c49a, { p: [s * 0.5, 0.98, 0.05] }); part(g, G.sphere(0.03, 8), 0x120d0a, { p: [s * 0.09, 0.95, 0.25], s: [1, 1.3, 0.5], line: 0 }); } part(g, G.sphere(0.06, 10), 0x5a1216, { p: [0, 0.83, 0.24], s: [1.2, 1, 0.4], line: 0 }); return g; }

// ================================================================ 座敷
// 手前（+z）が入口側＝自分の席。いちばん奥が部長
const MENU = ['からあげ', 'やきとり', 'もつなべ', 'えだまめ', 'おでん', 'さしみ', 'たこわさ', 'ポテサラ'];
/** 赤ちょうちん（上のひもが原点） */
function lantern(l, k = 0.2, col = 0xe8352c, raw) { part(l, G.cap(0.008, 0.12, 6), 0x1a1410, { p: [0, -0.06, 0], line: 0.3 }); const y = -0.12 - k * 1.25; part(l, G.sphere(k, 18), col, { p: [0, y, 0], s: [0.9, 1.25, 0.9], flat: true }); for (const s of [-1, 1]) part(l, G.cyl(k * 0.45, k * 0.45, k * 0.22, 14), 0x1a1410, { p: [0, y + s * k * 1.2, 0] }); for (let i = -2; i <= 2; i++) part(l, G.torus(k * (0.9 - Math.abs(i) * 0.055), 0.004, 6.3, 18), 0x9a1a1a, { p: [0, y + i * k * 0.36, 0], r: [Math.PI / 2, 0, 0], line: 0 }); if (!raw) bake(l); return y; }
function zashiki() {
  const g = group(null), r = { g }, st = group(g), Z = -3.0;
  part(g, plane(4.8, 9), toon(0xffffff, { map: canvasTex(480, 480, c => { c.fillStyle = '#c3c67e'; c.fillRect(0, 0, 480, 480); c.strokeStyle = 'rgba(120,125,60,.35)'; c.lineWidth = 2; for (let i = 0; i < 60; i++) { c.beginPath(); c.moveTo(0, i * 8); c.lineTo(480, i * 8); c.stroke(); } c.fillStyle = '#3f5a3a'; for (const x of [0, 236, 472]) c.fillRect(x, 0, 9, 480); c.fillRect(0, 0, 480, 8); }, [1, 4]) }), { p: [0, 0, 1.4], r: [-Math.PI / 2, 0, 0], line: 0 });
  // 奥の壁とふすま（まん中2枚が動く）
  for (const s of [-1, 1]) part(st, G.box(1.5, 3.0, 0.1), WALL, { p: [s * 1.65, 1.5, Z] }); part(st, G.box(4.8, 0.85, 0.1), WALL, { p: [0, 2.58, Z] }); part(st, G.box(4.8, 0.1, 0.14), DARK, { p: [0, 2.12, Z + 0.02] }); for (const x of [-0.94, 0.94, -2.3, 2.3]) part(st, G.box(0.1, 2.2, 0.17), DARK, { p: [x, 1.08, Z + 0.02] });
  const ft = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#f3e3bd'; c.fillRect(0, 0, w, h); c.fillStyle = '#e2a53a'; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc((i * 83) % w, (i * 137) % h, 6 + i % 9, 0, 7); c.fill(); } c.strokeStyle = '#1a1410'; c.lineWidth = 6; c.fillStyle = '#fffdf5'; c.beginPath(); c.ellipse(128, 330, 74, 40, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(188, 316); c.quadraticCurveTo(214, 220, 190, 180); c.lineWidth = 15; c.stroke(); c.strokeStyle = '#fffdf5'; c.lineWidth = 7; c.stroke(); c.fillStyle = '#d8343a'; c.beginPath(); c.arc(188, 176, 11, 0, 7); c.fill(); });
  r.fusuma = [-0.45, 0.45].map((x, i) => { const f = group(g, [x, 1.04, Z + 0.02 + i * 0.05]); part(f, G.box(0.92, 2.06, 0.035), 0x3a241a); part(f, plane(0.84, 1.98), toon(0xffffff, { map: ft }), { p: [0, 0, 0.02], line: 0 }); part(f, G.cyl(0.045, 0.045, 0.02, 14), GOLD, { p: [i ? -0.33 : 0.33, 0, 0.025], r: [Math.PI / 2, 0, 0], line: 0.5 }); return bake(f); });
  // となりの宴会場
  const nx = r.next = group(g), ns = group(nx); part(ns, G.box(4, 0.04, 3.4), 0xc3c67e, { p: [0, -0.02, Z - 1.75], line: 0 }); part(ns, G.box(4, 3, 0.08), 0xf0b45a, { p: [0, 1.5, Z - 3.4] }); for (let i = 0; i < 7; i++) part(ns, G.box(0.5, 1.6, 0.04), i % 2 ? RED : 0xffffff, { p: [-1.5 + i * 0.5, 1.6, Z - 3.33] }); part(ns, G.box(2.6, 0.08, 0.6), WOOD, { p: [0, 0.42, Z - 2.3] }); for (let i = 0; i < 4; i++) mug(ns, [-0.8 + i * 0.5, 0.46, Z - 2.2], BEER, 1, true, 1, 1);
  [[0xe8752c, 0x2b211c, -1.0, -2.75, 0.2], [0x5f8f4e, 0x8a4a2a, 0.98, -2.7, -0.2], [0xa98bd0, 0x1d1a20, -0.42, -2.95, 0.05], [0x2fa9a4, 0x54382b, 0.4, -2.95, -0.05]].forEach(([c, h, x, z, ry]) => { const q = guest(c, h); q.position.set(x, 0.05, Z + z + 0.05); q.rotation.y = ry; ns.add(q); }); bake(ns); nx.visible = false;
  // 短冊のメニュー
  for (const s of [-1, 1]) part(g, plane(1.06, 0.86), toon(0xffffff, { alphaTest: 0.5, map: canvasTex(424, 344, c => { c.font = font(58); c.textAlign = 'center'; c.textBaseline = 'middle'; MENU.slice(s < 0 ? 0 : 4, s < 0 ? 4 : 8).forEach((m, i) => { const x = 53 + i * 106; c.fillStyle = '#1a1410'; c.fillRect(x - 50, 0, 100, 344); c.fillStyle = i % 2 ? '#ffe98a' : '#fff'; c.fillRect(x - 45, 5, 90, 334); c.fillStyle = i % 3 ? '#1a1410' : '#d8202f'; [...m].forEach((q, j) => c.fillText(q, x, 172 + (j - (m.length - 1) / 2) * 74)); }); }) }), { p: [s * 1.62, 2.62, Z + 0.06], line: 0 });
  // 左の壁：厨房への小窓
  part(st, G.box(0.1, 3, 1.35), WALL, { p: [-2.35, 1.5, -2.33] }); part(st, G.box(0.1, 3, 6), WALL, { p: [-2.35, 1.5, 2.45] }); part(st, G.box(0.1, 0.78, 1.1), WALL, { p: [-2.35, 0.39, -1.12] }); part(st, G.box(0.1, 1.2, 1.1), WALL, { p: [-2.35, 2.4, -1.12] }); part(st, G.box(0.42, 0.06, 1.24), WOOD, { p: [-2.25, 0.8, -1.12] }); for (const z of [-1.7, -0.54]) part(st, G.box(0.14, 1.1, 0.07), DARK, { p: [-2.33, 1.3, z] }); part(st, G.box(0.14, 0.08, 1.24), DARK, { p: [-2.33, 1.84, -1.12] }); part(g, G.box(0.05, 2.4, 6), 0xfff0c0, { p: [-3.3, 1.3, -2.4], flat: true, line: 0 }); part(g, G.box(1.2, 2.4, 0.05), 0xf3d9a0, { p: [-2.9, 1.3, -3.6], flat: true, line: 0 });
  r.shutter = group(g, [-2.31, 1.32, -1.12]); part(r.shutter, G.box(0.04, 1.0, 1.08), LIGHT); for (let i = 0; i < 6; i++) part(r.shutter, G.box(0.05, 0.025, 1.06), DARK, { p: [0.01, -0.42 + i * 0.17, 0], line: 0.3 }); bake(r.shutter);
  // 右のおく：カラオケのぶたい
  const kr = r.kara = group(g, [1.72, 0, -2.15], [0, -0.5, 0]), ks = group(kr); part(ks, G.box(1.24, 0.2, 1.0), DARK, { p: [0, 0.1, -0.1] }); part(ks, G.box(1.26, 0.03, 1.02), LIGHT, { p: [0, 0.21, -0.1] }); part(ks, G.box(1.3, 0.24, 0.08), GOLD, { p: [0, 2.22, 0.36] }); for (const s of [-1, 1]) part(ks, G.cyl(0.035, 0.035, 2.1, 8), GOLD, { p: [s * 0.62, 1.25, 0.36] }); part(ks, G.box(1.24, 2.0, 0.04), 0x2b2150, { p: [0, 1.2, -0.58] }); for (let i = 0; i < 8; i++) part(ks, G.sphere(0.05, 8), [0xff4d9a, 0x4dd2ff, 0xfff04d, 0x7dff6a][i % 4], { p: [-0.52 + (i % 4) * 0.35, 0.8 + (i >> 2) * 0.8, -0.54], line: 0 }); bake(ks);
  board(kr, 1.1, 0.2, textTex('カラオケ', 440, 80, '#d8202f', '#fff', 62), [0, 2.22, 0.41], [0, 0, 0], null); r.curtain = [-1, 1].map(s => { const c = group(kr, [s * 0.31, 1.2, 0.34]); for (let i = 0; i < 5; i++) part(c, G.cyl(0.075, 0.085, 1.94, 8), i % 2 ? 0xb8202c : RED, { p: [-0.25 + i * 0.125, 0, 0], s: [1, 1, 0.6], line: 0.6 }); return bake(c); });
  // 左のおく：くじ引きの景品（巨大なかに）
  r.prize = group(g, [-1.62, 0, -2.2], [0, 0.35, 0]); const pb = group(r.prize); part(pb, G.box(1.15, 0.3, 0.7), RED, { p: [0, 0.15, 0] }); for (const s of [-1, 1]) part(pb, G.box(0.1, 0.302, 0.72), 0xffffff, { p: [s * 0.42, 0.15, 0], line: 0 }); bake(pb); r.crab = group(r.prize, [0, 0.24, 0]); { const c = group(r.crab); c.add(makeCrab(0, 1)); for (const s of [-1, 1]) claw(c, [s * 0.62, 0.62, 0.16], [0, 0, s * -0.25], 1, 1); bake(c); } r.crab.scale.setScalar(0.86); board(r.prize, 0.6, 0.26, textTex('特賞', 200, 86, '#ffd21f', '#d8202f', 70), [0, 0.13, 0.38], [0, 0, 0], 0xffffff);
  // つくえと、掘りごたつの穴
  part(st, G.box(0.9, 0.06, 2.55), WOOD, { p: [0, TOP - 0.03, -0.32], line: 1.2 }); part(st, G.box(0.82, 0.05, 2.45), DARK, { p: [0, TOP - 0.09, -0.32] }); for (const z of [-1.45, 0.8]) for (const s of [-1, 1]) part(st, G.box(0.08, 0.42, 0.08), DARK, { p: [s * 0.36, 0.21, z] }); part(st, G.box(0.94, 0.004, 0.5), 0x15100d, { p: [0, 0.003, 1.2], line: 0.8 });
  const zs = group(g), zb = (x, z, c, on = zs) => { const q = group(on, [x, 0, z]); part(q, G.round(0.62, 0.62, 0.09, 0.12), c, { p: [0, 0.05, 0], r: [-Math.PI / 2, 0, 0] }); return q; };
  SIT.forEach(([p], i) => zb(p[0], p[2], [0x7a3fa0, 0x2a7f8f, 0xb8443a, 0x2a7f8f, 0xb8443a][i])); bake(zs); r.myZabu = bake(zb(0, 1.62, 0x3f8f5a, g));
  // 料理
  const Y = TOP, f = r.food = group(g), fs = group(f), dish = (x, z, q, c) => part(fs, G.cyl(q, q * 0.7, 0.03, 20), c, { p: [x, Y + 0.015, z] });
  dish(-0.26, 0.22, 0.11, 0x3b2a6b); for (let i = 0; i < 9; i++) part(fs, G.cap(0.016, 0.05, 6), 0x7fbf4a, { p: [-0.32 + (i % 3) * 0.055, Y + 0.05 + (i > 5 ? 0.02 : 0), 0.17 + (i / 3 | 0) * 0.045], r: [0, i, 1.4], line: 0.5 });
  dish(0.24, -0.98, 0.15, 0xf7f7f2); for (let i = 0; i < 6; i++) { part(fs, G.cyl(0.006, 0.006, 0.2, 5), LIGHT, { p: [0.17 + i * 0.03, Y + 0.05, -0.98], r: [Math.PI / 2, 0, 0], line: 0.3 }); part(fs, G.round(0.026, 0.03, 0.12, 0.01), 0x9a5228, { p: [0.17 + i * 0.03, Y + 0.05, -1.0], line: 0.4 }); }
  dish(-0.24, -1.0, 0.15, 0x2f5a8a); for (let i = 0; i < 6; i++) part(fs, G.round(0.07, 0.02, 0.05, 0.01), [RED, 0xffa07a, 0xfff3ea][i % 3], { p: [-0.31 + (i % 3) * 0.07, Y + 0.045, -1.04 + (i > 2 ? 0.08 : 0)], r: [0.3, 0, 0], line: 0.5 });
  for (const [x, z] of [[-0.18, -1.4], [0.16, -1.18], [-0.12, 0.5], [0.2, 0.5]]) part(fs, G.cyl(0.06, 0.042, 0.03, 16), 0xf4f1e6, { p: [x, Y + 0.015, z] }); bottle(fs, [0.34, Y, 0.0], 1, 1); bottle(fs, [-0.37, Y, -0.7], 1, 1); mug(fs, [-0.31, Y, -1.28], BEER, 1, true, 1, 1); mug(fs, [0.3, Y, -1.3], BEER, 0.4, false, 1, 1); mug(fs, [-0.33, Y, -0.12], 0x9a4a20, 0.8, false, 1, 1); bake(fs);
  // なべ（湯気つき）
  const nb = r.nabe = group(f, [0, Y, -0.38]); const np = group(nb); part(np, G.cyl(0.13, 0.15, 0.06, 18), 0x3a3634, { p: [0, 0.03, 0] }); part(np, G.lathe([[0, 0], [0.13, 0], [0.19, 0.06], [0.195, 0.12], [0.175, 0.12], [0, 0.07]], 22), 0x7a4a34, { p: [0, 0.06, 0] }); for (const s of [-1, 1]) part(np, G.cap(0.02, 0.05, 6), 0x7a4a34, { p: [s * 0.21, 0.16, 0], r: [Math.PI / 2, 0, 0] }); part(np, G.cyl(0.17, 0.17, 0.01, 20), 0xe9b45a, { p: [0, 0.16, 0], line: 0 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = Math.sqrt(i / 9) * 0.13; part(np, G.sphere(0.035, 8), [0x5fa84a, 0xfffdf5, 0xff9a5a, 0xd9c79a][i % 4], { p: [Math.cos(a) * q, 0.17, Math.sin(a) * q], s: [1.2, 0.7, 1], r: [0, a, 0], line: 0.6 }); } bake(np);
  r.steam = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(G.sphere(0.05, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); m.o = i / 4; nb.add(m); return m; });
  // からあげの大皿
  const kg = r.kara2 = group(f, [0.02, Y, 0.16]), kp = group(kg); part(kp, G.cyl(0.17, 0.12, 0.03, 22), 0xf7f7f2, { p: [0, 0.015, 0] }); for (let i = 0; i < 8; i++) part(kp, G.sphere(0.047, 8), i % 2 ? 0xb5702a : 0xa35f20, { p: [Math.cos(i * 0.95) * (i < 6 ? 0.085 : 0.02), 0.058 + (i > 5 ? 0.05 : 0), Math.sin(i * 0.95) * (i < 6 ? 0.085 : 0.02)], s: [1.15, 0.85, 1] }); part(kp, G.sphere(0.05, 8), 0x5fa84a, { p: [-0.1, 0.035, -0.08], s: [1.3, 0.4, 1] }); bake(kp); r.lemon = group(kg, [0.12, 0.05, 0.09]); part(r.lemon, G.sphere(0.036, 10), 0xffe14a, { s: [1.25, 0.7, 0.8] }); r.beer = mug(g, [0.06, Y, -1.42]);
  // 天井・ちょうちん・手前の壁
  part(g, plane(4.8, 9), toon(0x9a7048), { p: [0, 2.98, 1.4], r: [Math.PI / 2, 0, 0], line: 0 }); for (let i = 0; i < 6; i++) part(st, G.box(4.7, 0.09, 0.09), DARK, { p: [0, 2.94, -2.4 + i * 1.3] }); part(st, G.box(0.1, 3, 9), WALL, { p: [2.35, 1.5, 1.4] }); part(st, G.box(4.8, 3, 0.1), WALL, { p: [0, 1.5, 5.6] }); for (let i = 0; i < 4; i++) part(st, G.box(0.85, 2, 0.05), 0xfffbea, { p: [-1.3 + i * 0.87, 1.03, 5.52] }); part(st, G.box(0.05, 0.8, 8.6), WOOD, { p: [2.28, 0.4, 1.4], line: 0.6 }); part(st, G.box(0.05, 0.8, 5.9), WOOD, { p: [-2.28, 0.4, 2.5], line: 0.6 });
  const lp = group(g); for (const x of [-1.05, -0.35, 0.35, 1.05]) lantern(group(lp, [x, 2.86, -1.55]), 0.13, undefined, 1); bake(lp);
  board(g, 0.86, 0.62, textTex('忘年会\n飲みすぎ注意', 344, 248, '#fffdf4', '#d8202f', 52, { gap: 84, draw: c => { c.strokeStyle = '#d8202f'; c.lineWidth = 10; c.strokeRect(10, 10, 324, 228); } }), [-2.28, 1.75, 0.35], [0, Math.PI / 2, 0], DARK);
  // 天井の穴（ぶっ飛んだあと）
  r.hole = group(g, [0, 2.93, 1.75]); part(r.hole, G.cyl(0.55, 0.55, 0.02, 9), 0x15100d, { line: 0 }); for (let i = 0; i < 9; i++) part(r.hole, G.box(0.3, 0.03, 0.1), 0x9a7048, { p: [Math.cos(i * 0.7) * 0.56, -0.06, Math.sin(i * 0.7) * 0.56], r: [0.4, -i * 0.7, -0.6] }); bake(r.hole); r.hole.visible = false;
  bake(st); return r;
}

// ================================================================ 店の前（夜）
function outside() {
  const g = group(null), r = { g }, st = group(g);
  part(g, plane(40, 26), toon(0x4d5270), { p: [0, 0, 7], r: [-Math.PI / 2, 0, 0], line: 0 }); for (let i = 0; i < 30; i++) part(st, G.box(0.9, 0.012, 0.42), i % 3 ? 0x5d6384 : 0x6a7094, { p: [-3.3 + (i % 6) * 1.2 + ((i / 6 | 0) % 2) * 0.6, 0.004, 0.75 + (i / 6 | 0) * 0.55], line: 0.5 });
  for (const s of [-1, 1]) { part(st, G.box(1.9, 2.5, 0.22), 0xb5764a, { p: [s * 1.87, 1.25, 0] }); for (let i = 0; i < 9; i++) part(st, G.box(0.03, 2.4, 0.03), 0x7a4a2c, { p: [s * (1.02 + i * 0.21), 1.25, 0.12], line: 0.3 }); part(st, G.box(0.14, 2.5, 0.3), DARK, { p: [s * 0.95, 1.25, 0.02] }); part(st, G.box(0.14, 2.5, 0.3), DARK, { p: [s * 2.8, 1.25, 0.02] }); const w = group(st, [s * 1.87, 1.5, 0.13]); part(w, G.box(1.15, 0.8, 0.04), 0xffdf90, { line: 0.6 }); for (let i = -3; i <= 3; i++) part(w, G.box(0.035, 0.84, 0.05), DARK, { p: [i * 0.17, 0, 0.02], line: 0.4 }); for (const y of [-0.42, 0.42]) part(w, G.box(1.25, 0.06, 0.08), DARK, { p: [0, y, 0.02] }); }
  part(st, G.box(2.0, 0.42, 0.24), DARK, { p: [0, 2.32, 0] }); const rf = group(st, [0, 2.62, 0.35], [0.38, 0, 0]); part(rf, G.box(6.2, 0.12, 1.2), 0x6a2f2a); for (let i = -13; i <= 13; i++) part(rf, G.cap(0.05, 1.1, 6), 0x84403a, { p: [i * 0.23, 0.07, 0], r: [Math.PI / 2, 0, 0], line: 0.4 });
  part(st, G.box(5.8, 2.4, 2.6), 0x5a3f30, { p: [0, 4.0, -1.3] }); for (const x of [-2.1, 2.1]) { part(st, G.box(0.9, 0.9, 0.06), 0xffd98a, { p: [x, 4.0, 0.03] }); for (let i = -1; i <= 1; i++) part(st, G.box(0.04, 0.9, 0.05), DARK, { p: [x + i * 0.22, 4.0, 0.07], line: 0.4 }); } part(st, G.box(6.4, 0.2, 3.4), 0x6a2f2a, { p: [0, 5.3, -1.1] });
  board(g, 2.6, 0.72, textTex('居酒屋 ほどほど', 780, 216, '#f3d9a4', '#1a1410', 92, { draw: c => { c.strokeStyle = '#d8202f'; c.lineWidth = 12; c.strokeRect(12, 12, 756, 192); } }), [0, 3.72, 0.12], [0, 0, 0], DARK);
  // 中のあかり
  part(st, G.box(3.4, 0.04, 2.6), 0x8a6a48, { p: [0, 0.03, -1.3] }); part(g, G.box(3.4, 2.6, 0.05), 0xffdc96, { p: [0, 1.3, -2.5], flat: true }); for (const s of [-1, 1]) part(g, G.box(0.05, 2.6, 2.4), 0xf0c47a, { p: [s * 1.6, 1.3, -1.3], flat: true, line: 0 });
  r.doors = [-0.45, 0.45].map((x, i) => { const d = group(g, [x, 1.05, -0.1 - i * 0.05]); part(d, G.box(0.92, 2.06, 0.04), 0xa86f40); part(d, G.box(0.8, 1.9, 0.01), 0xffe9b8, { p: [0, 0, 0.022], line: 0 }); for (let k = -3; k <= 3; k++) part(d, G.box(0.03, 1.9, 0.03), DARK, { p: [k * 0.12, 0, 0.03], line: 0.3 }); part(d, G.box(0.8, 0.5, 0.03), DARK, { p: [0, -0.7, 0.03], line: 0.3 }); return bake(d); });
  part(g, G.cyl(0.025, 0.025, 2.1, 10), LIGHT, { p: [0, 2.13, 0.32], r: [0, 0, Math.PI / 2] });
  r.noren = ['ほ', 'ど', 'ほ', 'ど'].map((s, i) => { const n = group(g, [-0.66 + i * 0.44, 2.12, 0.32]); part(n, plane(0.42, 0.56), toon(0xffffff, { map: textTex(s, 160, 210, '#c4242c', '#fff', 112, { draw: c => { c.fillStyle = '#8f161d'; c.fillRect(0, 0, 160, 16); c.strokeStyle = '#1a1410'; c.lineWidth = 5; c.strokeRect(0, 0, 160, 210); } }), side: THREE.DoubleSide }), { p: [0, -0.29, 0], line: 0 }); return n; });
  // 赤ちょうちんの列
  const sake = flat(0xffffff, { map: textTex('酒', 100, 170, null, '#1a1410', 88), transparent: true }); const ln = group(g); for (const x of [-2.35, -1.4, 1.4, 2.35]) { const l = group(ln, [x, 2.36, 0.75]), y = lantern(l, 0.19, undefined, 1); part(l, plane(0.2, 0.34), sake, { p: [0, y, 0.175], line: 0 }); } bake(ln);
  // 特大ジョッキのかんばん（中は空。講師が入れる大きさ）
  const m = r.jug = group(g, [1.72, 0, 1.25]), js = group(m); part(js, G.box(1.3, 0.16, 1.2), DARK, { p: [0, 0.08, 0] }); part(js, G.cyl(0.56, 0.52, 1.35, 26), BEER, { p: [0, 0.83, 0], line: 1.3 }); for (let i = 0; i < 10; i++) part(js, G.cyl(0.05, 0.05, 1.1, 8), 0xffd36a, { p: [Math.cos(i * 0.628) * 0.53, 0.82, Math.sin(i * 0.628) * 0.53], line: 0 }); part(js, G.torus(0.33, 0.085, 6.3, 20), 0xe6f3f6, { p: [0.66, 0.85, 0], s: [0.75, 1, 1] }); part(js, G.torus(0.56, 0.05, 6.3, 26), 0xe6f3f6, { p: [0, 0.2, 0], r: [Math.PI / 2, 0, 0] }); part(js, G.torus(0.57, 0.045, 6.3, 26), 0xe6f3f6, { p: [0, 1.49, 0], r: [Math.PI / 2, 0, 0] }); bake(js);
  r.foam = group(m, [0, 1.5, 0]); for (let i = 0; i < 17; i++) { const a = i * 2.4, q = Math.sqrt(i / 17) * 0.5; part(r.foam, G.sphere(0.17, 10), 0xffffff, { p: [Math.cos(a) * q, 0.06 + (1 - q) * 0.14, Math.sin(a) * q] }); } bake(r.foam); part(m, plane(0.62, 0.42), flat(0xffffff, { map: textTex('冷えて\nます', 186, 126, null, '#d8202f', 54, { edge: '#fff' }), transparent: true }), { p: [0, 0.78, 0.6], line: 0 });
  // ビールケースの山
  r.crates = [[-0.56, 0.17, 0.02], [0, 0.17, 0], [0.56, 0.17, 0.03], [-0.3, 0.51, 0], [0.28, 0.51, 0.02], [-0.3, 0.85, 0], [0.3, 0.85, -0.02], [0, 1.19, 0.01]].map(([x, y, z], i) => { const c = crate([0xffc72e, 0xe8452c, 0x3f7fd0][i % 3]); c.home = [-1.75 + x * 0.98, y, 1.1 + z]; c.position.set(...c.home); g.add(c); return c; });
  // まわりの家と、月・星
  for (const [x, z, w, h, c] of [[-6.2, -1.5, 4.6, 4.6, 0x3d4468], [6.4, -1.6, 5.6, 5.6, 0x463d62], [-11.5, 1, 5, 6, 0x353c5e], [2.5, -10, 8, 8, 0x2b3154], [-7, -10, 7, 9.5, 0x30365a]]) { part(st, G.box(w, h, 4), c, { p: [x, h / 2, z - 1] }); for (let i = 0; i < 6; i++) if ((i * 7 + (x | 0)) % 3) part(st, G.box(0.6, 0.6, 0.04), i % 2 ? 0xffd98a : 0x59608a, { p: [x - w * 0.3 + (i % 3) * w * 0.3, h * 0.42 + (i / 3 | 0) * 1.3, z + 1.02], line: 0.6 }); }
  const sky = group(g); part(sky, G.sphere(1.4, 20), 0xfff3c0, { p: [-5.5, 12.5, -26] }); for (let i = 0; i < 24; i++) part(sky, G.sphere(0.07 + (i % 3) * 0.03, 6), 0xffffff, { p: [-16 + (i * 7.3) % 34, 8 + (i * 3.7) % 14, -27], line: 0 }); bake(sky);
  bake(st); return r;
}

// ================================================================ お会計（店の出口。奥の戸から外へ出る）
function genkan() {
  const g = group(null), r = { g }, st = group(g), Z = -2.1;
  part(g, plane(5, 8), toon(0x7a716a), { p: [0, 0, 1.4], r: [-Math.PI / 2, 0, 0], line: 0 }); for (let i = -4; i <= 4; i++) part(st, G.box(0.012, 0.004, 7), 0x55504a, { p: [i * 0.55, 0.002, 1.4], line: 0 }); for (let i = -3; i <= 8; i++) part(st, G.box(4.8, 0.004, 0.012), 0x55504a, { p: [0, 0.002, i * 0.55], line: 0 });
  for (const s of [-1, 1]) { part(st, G.box(1.4, 3, 0.1), WALL, { p: [s * 1.7 + 0.1, 1.5, Z] }); part(st, G.box(0.1, 3, 8), WALL, { p: [s * 2.35, 1.5, 1.4] }); } part(st, G.box(2.1, 0.8, 0.1), WALL, { p: [0.1, 2.6, Z] }); part(st, G.box(2.1, 0.12, 0.16), DARK, { p: [0.1, 2.16, Z + 0.02] }); for (const x of [-0.94, 1.14]) part(st, G.box(0.12, 2.2, 0.16), DARK, { p: [x, 1.08, Z + 0.02] });
  part(g, plane(4.8, 8), toon(0x9a7048), { p: [0, 2.98, 1.4], r: [Math.PI / 2, 0, 0], line: 0 }); for (let i = 0; i < 5; i++) part(st, G.box(4.7, 0.09, 0.09), DARK, { p: [0, 2.94, -1.6 + i * 1.3] });
  // 出口の戸と、夜の外
  part(g, G.box(3.6, 2.6, 0.04), 0x1f2550, { p: [0.1, 1.2, Z - 1.6], flat: true, line: 0 }); part(st, G.box(2.4, 0.04, 1.6), 0x4d5270, { p: [0.1, -0.01, Z - 0.8], line: 0 }); const sk = group(g); for (let i = 0; i < 8; i++) part(sk, G.sphere(0.02, 6), 0xffffff, { p: [-0.8 + (i * 0.47) % 1.9, 1.35 + (i * 0.31) % 0.75, Z - 1.55], line: 0 }); bake(sk);
  r.doors = [-0.41, 0.61].map((x, i) => { const d = group(g, [x, 1.05, Z + i * 0.05]); part(d, G.box(1.02, 2.06, 0.04), 0xa86f40); part(d, G.box(0.88, 1.2, 0.01), 0x39407a, { p: [0, 0.3, 0.022], line: 0 }); for (let k = -3; k <= 3; k++) part(d, G.box(0.03, 1.9, 0.03), DARK, { p: [k * 0.14, 0, 0.03], line: 0.3 }); part(d, G.box(0.9, 0.5, 0.03), DARK, { p: [0, -0.68, 0.03], line: 0.3 }); return bake(d); });
  // レジ台（左）
  part(st, G.box(0.55, 0.86, 1.35), WOOD, { p: [-1.32, 0.43, -0.75] }); part(st, G.box(0.68, 0.07, 1.48), LIGHT, { p: [-1.32, 0.9, -0.75] }); part(st, G.round(0.34, 0.26, 0.42, 0.05), 0x8a9098, { p: [-1.38, 1.06, -1.1] }); part(st, G.box(0.05, 0.16, 0.36), 0x2a2c34, { p: [-1.45, 1.26, -1.1], r: [0, 0, 0.3] });
  const tn = group(st, [-1.25, 0.93, -0.3]); part(tn, G.sphere(0.1, 14), 0xffffff, { p: [0, 0.08, 0] }); part(tn, G.sphere(0.085, 14), 0xffffff, { p: [0, 0.22, 0.01] }); for (const s of [-1, 1]) { part(tn, G.cone(0.03, 0.06, 6), 0xffffff, { p: [s * 0.05, 0.31, 0] }); part(tn, G.sphere(0.01, 8), 0x1a1410, { p: [s * 0.03, 0.23, 0.085], line: 0 }); } part(tn, G.cap(0.026, 0.1, 8), 0xffffff, { p: [0.09, 0.27, 0.02] }); part(tn, G.torus(0.062, 0.012), RED, { p: [0, 0.155, 0.01], r: [Math.PI / 2, 0, 0], line: 0.4 });
  board(g, 0.92, 0.4, textTex('お会計', 276, 120, '#d8202f', '#fff', 80), [-1.62, 2.1, Z + 0.09], [0, 0, 0], DARK);
  // くつ箱（右の奥）。前の面ぜんぶが、戸になっている
  const k = r.kutsu = group(g, [1.66, 0, -1.2], [0, -0.62, 0]), ks = group(k); part(ks, G.box(1.24, 2.12, 0.04), DARK, { p: [0, 1.06, -0.72] }); for (const s of [-1, 1]) part(ks, G.box(0.05, 2.12, 0.72), WOOD, { p: [s * 0.62, 1.06, -0.36] }); part(ks, G.box(1.29, 0.06, 0.76), WOOD, { p: [0, 2.13, -0.36] }); part(ks, G.box(1.2, 0.03, 0.7), 0x2a1a14, { p: [0, 0.015, -0.36] }); bake(ks);
  r.kdoor = group(k, [0.62, 1.06, 0.02]); part(r.kdoor, G.box(1.22, 2.08, 0.05), DARK, { p: [-0.62, 0, 0] }); for (let i = 0; i < 20; i++) { const x = -1.09 + (i % 4) * 0.313, y = 0.82 - (i / 4 | 0) * 0.41; part(r.kdoor, G.box(0.285, 0.375, 0.03), i % 2 ? 0xb9824c : 0xc99358, { p: [x, y, 0.035], line: 0.8 }); part(r.kdoor, G.box(0.07, 0.13, 0.03), 0xf3d9a4, { p: [x + 0.08, y + 0.02, 0.06], line: 0.5 }); part(r.kdoor, G.box(0.03, 0.05, 0.02), 0x1a1410, { p: [x + 0.08, y + 0.03, 0.076], line: 0 }); } bake(r.kdoor);
  // 酒だる
  r.taru = group(g); const tr = group(r.taru); part(tr, G.lathe([[0, -0.62], [0.5, -0.62], [0.58, -0.3], [0.6, 0], [0.58, 0.3], [0.5, 0.62], [0, 0.62]], 24), 0xf0e0b0, { line: 1.3 }); for (const y of [-0.5, -0.36, 0.36, 0.5]) part(tr, G.torus(0.565, 0.025, 6.3, 24), 0xc9a45a, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], line: 0.5 }); bake(tr); const iw = toon(0xffffff, { map: textTex('祝', 180, 180, '#fffdf4', '#d8202f', 130) }); for (const q of [0, 2.1, 4.2]) part(r.taru, new THREE.CylinderGeometry(0.612, 0.612, 0.5, 8, 1, true, q - 0.42, 0.84), iw, { line: 0 }); r.taru.visible = false;
  for (const y of [0.42, 1.24]) { part(st, G.cyl(0.36, 0.34, 0.8, 20), 0xf0e0b0, { p: [1.95, y, 1.0] }); for (const q of [-0.3, 0.3]) part(st, G.torus(0.355, 0.02, 6.3, 20), 0xc9a45a, { p: [1.95, y + q, 1.0], r: [Math.PI / 2, 0, 0], line: 0.4 }); }
  const l = group(g, [0.1, 2.9, -1.0]); lantern(l, 0.17, 0xfff0c0); bake(st); return r;
}

// ================================================================ 講師の変装道具
function disguises() {
  const s = C.sen, b = s.body, h = s.head, D = M.dis = {}, on = (k, ...a) => { D[k] = a; a.forEach(o => { bake(o); o.visible = false; }); };
  // あわのぼうしと、あわのひげ
  const fo = group(h); for (let i = 0; i < 11; i++) { const a = i * 2.4, q = Math.sqrt(i / 11) * 0.24; part(fo, G.sphere(0.11, 10), 0xffffff, { p: [Math.cos(a) * q, 0.33 - q * 0.45, Math.sin(a) * q - 0.02] }); } for (let i = -3; i <= 3; i++) if (i) part(fo, G.sphere(0.05, 8), 0xffffff, { p: [i * 0.055, -0.075, 0.262 - Math.abs(i) * 0.014] }); on('foam', fo);
  // はっぴと、ねじりはちまき（となりの宴会の司会）
  const hp = group(b); part(hp, G.lathe([[0, -0.005], [0.275, -0.005], [0.31, 0.12], [0.29, 0.34], [0.225, 0.5], [0.13, 0.57]]), 0x2f6fd0, { s: [1, 1, 0.86] }); for (const q of [-1, 1]) part(hp, G.box(0.055, 0.5, 0.03), 0xffffff, { p: [q * 0.075, 0.27, 0.25], r: [-0.12, 0, q * -0.1], line: 0.5 }); const hc = group(h); part(hc, G.torus(0.268, 0.034, 6.3, 24), RED, { p: [0, 0.15, -0.01], r: [Math.PI / 2 - 0.15, 0, 0] }); for (const q of [-1, 1]) part(hc, G.cone(0.05, 0.16, 8), RED, { p: [0.1 + q * 0.05, 0.24, 0.25], r: [0, 0, q * -0.75] }); const aw = s.arms.map(a => { const q = group(a.sh); part(q, G.cap(0.086, 0.24), 0x2f6fd0, { p: [0, -0.13, 0] }); return q; }); on('happi', hp, hc, ...aw);
  // マイク（右手）と、大きなちょうネクタイ、とんがりぼうし
  const mk = group(s.arms[1].hand, [0, -0.09, 0.04], [-0.7, 0, 0]); part(mk, G.cyl(0.03, 0.022, 0.2, 10), 0x22242c, { p: [0, -0.05, 0] }); part(mk, G.sphere(0.055, 12), 0xc9d0d8, { p: [0, 0.08, 0] }); const bw = group(b, [0, 0.54, 0.24]); for (const q of [-1, 1]) part(bw, G.cone(0.12, 0.2, 4), 0xff4d9a, { p: [q * 0.12, 0, 0], r: [0, 0, q * Math.PI / 2], s: [1, 1, 0.5] }); part(bw, G.sphere(0.05, 10), GOLD); const kz = group(h, [0, 0.12, 0]); part(kz, G.cone(0.13, 0.34, 14), GOLD, { p: [-0.15, 0.27, 0.05], r: [0, 0, 0.45] }); part(kz, G.sphere(0.045, 8), 0xff4d9a, { p: [-0.225, 0.42, 0.05] }); on('star', mk, bw, kz);
  // かに
  const cg = group(b); makeCrab(1).children.slice().forEach(o => cg.add(o)); const eye = group(h); for (const q of [-1, 1]) { part(eye, G.cap(0.022, 0.16, 6), CRAB, { p: [q * 0.13, 0.36, 0.02] }); part(eye, G.sphere(0.075, 12), 0xffffff, { p: [q * 0.13, 0.49, 0.03] }); part(eye, G.sphere(0.032, 8), 0x120d0a, { p: [q * 0.13, 0.49, 0.095], line: 0 }); } part(eye, G.dome(0.31, 20, 0.5), CRAB, { p: [0, 0.03, -0.045], r: [-0.55, 0, 0] }); bake(eye); D.crab = [cg, eye, ...s.arms.map(a => claw(a.hand, [0, 0.06, 0], [Math.PI, 0, 0], 0.95))]; D.crab.forEach(o => { o.visible = false; });
  // コック帽と前かけ
  const ck = group(h); part(ck, G.cyl(0.25, 0.23, 0.16, 20), 0xffffff, { p: [0, 0.3, -0.03], r: [-0.12, 0, 0] }); for (let i = 0; i < 6; i++) part(ck, G.sphere(0.14, 12), 0xffffff, { p: [Math.cos(i * 1.05) * 0.13, 0.46, Math.sin(i * 1.05) * 0.13 - 0.05] }); const ap = group(b); part(ap, G.lathe([[0, 0], [0.262, 0], [0.305, 0.12], [0.294, 0.3], [0.2, 0.305]]), 0xffffff, { s: [1, 1, 0.86] }); on('cook', ck, ap);
  // 頭に座布団／くつ／たるのふた／ビールケース
  const zz = group(h, [0, 0.36, 0]); part(zz, G.round(0.62, 0.62, 0.1, 0.12), 0x7a3fa0, { r: [Math.PI / 2, 0.06, 0] }); on('zabu', zz);
  const sh = group(h, [0.02, 0.35, 0], [0, 0.5, 0.1]); part(sh, G.sphere(0.11, 12), 0x6b4a33, { p: [0, 0, 0.06], s: [0.9, 0.75, 1.9] }); part(sh, G.cyl(0.075, 0.085, 0.09, 12), 0x6b4a33, { p: [0, 0.06, -0.06] }); part(sh, G.cyl(0.055, 0.055, 0.02, 12), 0x1a1410, { p: [0, 0.105, -0.06], line: 0 }); on('shoe', sh);
  const td = group(h, [0, 0.33, 0]); part(td, G.cyl(0.42, 0.42, 0.06, 22), 0xc99358, { r: [0.06, 0, 0.08] }); part(td, G.box(0.1, 0.05, 0.7), 0x9a6238, { p: [0, 0.05, 0], r: [0.06, 0, 0.08] }); on('lid', td);
  const cr = group(h, [0, 0.4, 0]); part(cr, G.box(0.56, 0.3, 0.42), 0xffc72e, { p: [0, 0.06, 0], r: [0, 0.2, 0.08] }); part(cr, G.box(0.4, 0.09, 0.01), 0xffffff, { p: [0.045, 0.04, 0.215], r: [0, 0.2, 0.08], line: 0 }); on('case', cr);
}
export const wear = (k, on = true) => M.dis[k].forEach(o => { o.visible = on; });
const bare = () => { for (const k in M.dis) wear(k, false); };

// ================================================================ 組み立て
export const HOME = { zashiki: [[0, 1.5, 2.6], [0, 0.98, -1.2]], mae: [[0.1, 1.5, 5.0], [0, 1.4, 0]], genkan: [[0.05, 1.5, 2.7], [0, 1.15, -1.3]] };
const N5 = ['bucho', 'kacho', 'senpai', 'kanji', 'doryo'];
/** すわる所と向き */
export const SIT = [[[0, 0.09, -1.98], 0], [[-0.84, 0.09, -1.2], 0.95], [[0.84, 0.09, -1.2], -0.95], [[-0.86, 0.09, -0.12], 1.1], [[0.86, 0.09, -0.12], -1.1]];
const STANDS = { mae: [[-0.4, 0, 1.3, 0.05], [-1.0, 0, 0.95, 0.2], [0.98, 0, 0.95, -0.2], [0.4, 0, 1.3, -0.05], [0, 0, 0.65, 0]], genkan: [[-0.62, 0, -0.72, -1.2], [-0.4, 0, -1.6, 0.2], [0.82, 0, -1.5, -0.3], [0.2, 0, -1.6, 0], [0.62, 0, -1.0, -0.3]] };
export const base = d => { d.look = null; d.mood = 'calm'; d.snappy = 11; d.squint = false; d.root.scale.setScalar(d.o.scale ?? 1); d.root.rotation.order = 'XYZ'; d.neck.visible = true; d.rest(); d.set({ bow: 0, tilt: 0, nod: 0, lean: 0, twist: 0, turn: 0, ...(d.legs ? { lk: 0, rk: 0 } : {}) }); d.cry?.(false); };
/** 人をその場所の席にもどす。who(place) の後は M.bucho などが、その場所の人になる */
export function seat(place) {
  M.all.forEach(d => { d.root.visible = false; }); const sit = place === 'zashiki', L = sit ? M.sit : M.std;
  L.forEach((d, i) => { base(d); d.root.visible = true; if (sit) { d.root.position.set(...SIT[i][0]); d.root.rotation.set(0, SIT[i][1], 0); } else { const q = STANDS[place][i]; d.root.position.set(q[0], q[1], q[2]); d.root.rotation.set(0, q[3], 0); } });
  if (place === 'genkan') { const t = M.tenin; base(t); t.root.visible = true; t.root.position.set(-1.95, 0, -0.85); t.root.rotation.set(0, 1.25, 0); }
  N5.forEach((k, i) => { M[k] = L[i]; });
}
export function build(root) {
  M.za = zashiki(); M.mae = outside(); M.gen = genkan(); for (const k of ['za', 'mae', 'gen']) root.add(M[k].g);
  M.sit = N5.map(k => kinds[k](true)); M.std = N5.map(k => kinds[k](false)); M.tenin = makeTenin(); M.all = [...M.sit, ...M.std, M.tenin]; M.all.forEach(d => { addDoll(d, root); d.root.visible = false; d.legs?.forEach(l => bake(l)); }); tears(M.sit[2]); tears(M.std[2]); tears(M.sit[0]); tears(M.std[0]);
  N5.forEach((k, i) => { M[k] = M.sit[i]; });
  // あわの大波
  M.wave = group(root); for (let i = 0; i < 90; i++) { const a = i * 2.4, q = Math.sqrt(i / 90) * 2.1; part(M.wave, G.sphere(0.42, 9), 0xffffff, { p: [Math.cos(a) * q, Math.max(0, 1 - q / 2.3) * 1.15 + (i % 3) * 0.07, Math.sin(a) * q * 0.6], line: 1.1 }); } bake(M.wave);
  // 地球（珍エンド用。ずっと遠くに置く）
  const gl = M.globe = group(root, [0, 0, -60]), e = M.earth = group(gl); part(e, G.sphere(1.5, 30), 0x3f8fe0, { line: 1.3 }); for (const [x, y, z, k] of [[0.5, 0.9, 1.05, 0.55], [-0.75, 0.5, 1.1, 0.5], [0.3, -0.5, 1.3, 0.55], [-0.6, -0.9, 0.95, 0.45], [1.15, -0.1, 0.8, 0.45]]) part(e, G.sphere(k, 12), 0x5fae4a, { p: [x * 0.86, y * 0.86, z * 0.86], s: [1, 0.8, 0.5], line: 0.6 }); for (const s of [1, -1]) part(e, G.sphere(0.5, 14), 0xffffff, { p: [0, s * 1.27, 0], s: [1.2, 0.5, 1.2], line: 0.5 }); bake(e); part(gl, plane(40, 40), flat(0x141a40), { p: [0, 0, -6], line: 0 }); const q = group(gl); for (let i = 0; i < 40; i++) part(q, G.sphere(0.03 + (i % 3) * 0.015, 6), 0xffffff, { p: [-5 + (i * 3.71) % 10, -6 + (i * 2.93) % 12, -4], line: 0 }); bake(q);
  M.temp = [M.wave, M.globe]; M.temp.forEach(o => { o.visible = false; }); disguises();
  // 自分につける、来年の幹事のたすき
  const sa = M.sash = group(C.self.body, [0, 0.3, 0.244], [-0.1, 0, -0.62]); part(sa, G.box(0.6, 0.13, 0.014), 0xffffff, { line: 0.6 }); part(sa, plane(0.56, 0.115), toon(0xffffff, { map: textTex('来年の幹事', 330, 68, '#fff', '#d8202f', 52) }), { p: [0, 0, 0.009], line: 0 }); sa.visible = false;
  onFrame((dt, now) => { if (!M.za.g.visible || !M.za.food.visible) return; M.za.steam.forEach(m => { const t = (now * 0.35 + m.o) % 1; m.position.set(Math.sin(t * 7 + m.o * 9) * 0.05, 0.2 + t * 0.4, 0); m.scale.setScalar(0.5 + t * 1.6); m.material.opacity = 0.5 * (1 - t); }); });
}
export function reset() {
  M.tidy?.(); away.clear(); const z = M.za, e = M.mae, r = M.gen; bare(); [...M.temp, M.sash, z.next, z.hole, r.taru].forEach(o => { o.visible = false; });
  M.all.forEach(d => { d.root.visible = false; d.root.rotation.set(0, 0, 0); base(d); Object.assign(d.cur, d.pose); }); N5.forEach((k, i) => { M[k] = M.sit[i]; });
  z.fusuma.forEach((f, i) => { f.position.set(i ? 0.45 : -0.45, 1.04, -2.98 + i * 0.05); f.rotation.set(0, 0, 0); }); z.curtain.forEach((c, i) => { c.position.x = (i ? 1 : -1) * 0.31; c.scale.x = 1; }); z.shutter.position.y = 1.32; [z.food, z.nabe, z.kara2, z.lemon, z.beer, z.crab, z.prize, z.myZabu].forEach(o => { o.visible = true; }); if (z.crab.parent !== z.prize) z.prize.add(z.crab); z.crab.position.set(0, 0.24, 0); z.crab.rotation.set(0, 0, 0); z.crab.scale.setScalar(0.86); z.beer.position.set(0.06, TOP, -1.42);
  e.doors[0].position.set(-0.45, 1.05, -0.1); e.doors[1].position.set(0.45, 1.05, -0.15); e.doors.forEach(d => { d.rotation.set(0, 0, 0); }); e.noren.forEach(n => n.rotation.set(0, 0, 0)); e.crates.forEach(c => { c.position.set(...c.home); c.rotation.set(0, 0, 0); }); e.foam.scale.setScalar(1); e.jug.rotation.set(0, 0, 0);
  r.kdoor.rotation.y = 0; r.doors[0].position.x = -0.41; r.doors[1].position.x = 0.61; C.self.root.scale.setScalar(1); C.self.root.rotation.order = 'XYZ'; C.self.mood = 'calm';
}
export const openDoor = async (d = 0.3) => { audio.play('doorSlide'); await Promise.all([move(M.mae.doors[0], { p: [-1.32, 1.05, -0.1] }, d), move(M.mae.doors[1], { p: [1.32, 1.05, -0.15] }, d)]); };

// ================================================================ 講師の出てくる所
const sen = () => C.sen, ARMS = { lx: -0.75, rx: -0.75, le: -1.55, re: -1.55, lz: 0.42, rz: -0.42 };
const knock = async (f, n = 2) => { for (let i = 0; i < n; i++) { audio.play('step'); shake(0.35); await tween(0.13, k => f(Math.sin(k * Math.PI) * (i % 2 ? -1 : 1))); } };
/** 目の前が一瞬くらくなって、いつもの席の目線にもどる */
const back = () => { flash('#1a1410', 1); cut(...HOME.zashiki); };
/** 画面の外やかげにいる人を、描かない（軽くするため）。もともと出ていない人は、そのまま */
const away = new Set(), side = (on, ...k) => k.forEach(n => { const d = M[n]; if (!on) { if (d.root.visible) { d.root.visible = false; away.add(d); } } else if (away.delete(d)) d.root.visible = true; });
export const SPOTS = {
  // ふすまのむこうで、別の宴会を仕切っていた
  となりの宴会: { place: 'zashiki', async in() {
    const z = M.za, d = full([0.1, 0, -4.3], 1.24, [0, Math.PI, 0], { lx: -2.8, rx: -2.8, le: -0.1, re: -0.1, lz: -0.4, rz: 0.4, hide: 1 }); wear('happi'); d.root.visible = false; M.bucho.set({ bow: 0.9 }); glide([0.05, 1.62, 1.15], [0.02, 1.32, -3.0], 0.35); await wait(0.15); audio.play('fusumaBang'); side(false, 'kanji', 'doryo'); z.next.visible = d.root.visible = true; await Promise.all([move(z.fusuma[0], { p: [-1.36, 1.04, -2.98] }, 0.16, ease.out), move(z.fusuma[1], { p: [1.36, 1.04, -2.93] }, 0.16, ease.out)]); shake(0.8);
    for (let i = 0; i < 3; i++) { audio.play('clap'); d.set({ lz: i % 2 ? -0.5 : 0.1, rz: i % 2 ? 0.5 : -0.1 }); await wait(0.13); } audio.play('boing'); await tween(0.22, k => { d.root.rotation.y = Math.PI * (1 - k); d.root.position.y = Math.sin(k * Math.PI) * 0.22; }, ease.out); d.rest(); pop(d); await move(d.root, { p: [0.1, 0, -2.75] }, 0.2, ease.out); land(); return d;
  }, async out() { const z = M.za, d = sen(); d.stick.visible = false; await move(d.root, { p: [0.1, 0, -4.3] }, 0.22, ease.in); await Promise.all([move(z.fusuma[0], { p: [-0.45, 1.04, -2.98] }, 0.2), move(z.fusuma[1], { p: [0.45, 1.04, -2.93] }, 0.2)]); audio.play('doorSlide', { volume: 0.5 }); z.next.visible = false; wear('happi', false); side(true, 'kanji', 'doryo'); M.bucho.set({ bow: 0 }); } },
  // カラオケの幕がひらくと、マイクを持って立っている
  カラオケ: { place: 'zashiki', async in() {
    const z = M.za, d = full([1.76, 0.22, -2.3], 0.98, [0, -0.5, 0], { rx: -1.9, re: -1.6, rz: -0.35, lx: 0.1, lz: -0.6, hide: 1 }); wear('star'); d.root.visible = false; d.mood = 'happy'; M.senpai.set({ bow: 1.0 }); M.doryo.set({ bow: 0.7 }); glide([0.35, 1.62, 0.15], [1.66, 1.3, -2.2], 0.4); await wait(0.2); side(false, 'kacho', 'kanji'); d.root.visible = true; audio.play('twinkle'); audio.play('fusumaBang', { delay: 0.1 }); await Promise.all(z.curtain.map((c, i) => move(c, { p: [(i ? 1 : -1) * 0.54, 1.2, 0.34], s: [0.28, 1, 1] }, 0.3, ease.out))); shake(0.6);
    for (let i = 0; i < 2; i++) { d.set({ tilt: i % 2 ? 0.25 : -0.25, lx: -2.6, lz: -0.5 }); await wait(0.16); } audio.play('boing'); d.set({ tilt: 0 }); d.rest(); pop(d); await jump(d.root, [1.6, 0.22, -1.98], 0.18, 0.2, [0, -0.5, 0]); land(); return d;
  }, async out() { const z = M.za, d = sen(); d.stick.visible = false; d.set({ rx: -1.9, re: -1.6, rz: -0.35 }); await move(d.root, { p: [1.76, 0.22, -2.3] }, 0.15); await Promise.all(z.curtain.map((c, i) => move(c, { p: [(i ? 1 : -1) * 0.31, 1.2, 0.34], s: [1, 1, 1] }, 0.2, ease.in))); wear('star', false); side(true, 'kacho', 'kanji'); back(); } },
  // 景品の巨大なかにの中にいた
  巨大なかに: { place: 'zashiki', async in() {
    const z = M.za, d = full([-1.62, 0.28, -2.12], 1.0, [0, 0.35, 0], { lx: -2.5, rx: -2.5, le: -0.5, re: -0.5, lz: -0.75, rz: 0.75, hide: 1 }); d.root.visible = false; M.kacho.set({ bow: 1.0 }); M.kanji.set({ bow: 0.6 }); glide([-0.4, 1.62, 0.25], [-1.55, 1.18, -2.1], 0.4); await wait(0.25); for (let i = 0; i < 2; i++) { audio.play('chopsticks'); await tween(0.15, k => { z.crab.rotation.z = Math.sin(k * Math.PI * 2) * 0.12; z.crab.position.y = 0.24 + Math.sin(k * Math.PI) * 0.06; }); }
    audio.play('boing'); audio.play('fusumaBang'); shake(0.9); puff([-1.55, 0.9, -1.8], 9, 1.2); z.crab.visible = false; d.root.visible = true; wear('crab'); d.root.position.y = -0.35; await move(d.root, { p: [-1.62, 0.3, -2.12] }, 0.24, ease.back); for (let i = 0; i < 2; i++) { audio.play('chopsticks'); d.set({ lz: i % 2 ? -0.75 : -0.35, rz: i % 2 ? 0.75 : 0.35 }); await wait(0.1); } return d;
  }, async out() { const z = M.za, d = sen(); audio.play('whoosh'); await move(d.root, { p: [-1.62, -0.35, -2.12] }, 0.18, ease.in); wear('crab', false); z.crab.visible = true; z.crab.rotation.set(0, 0, 0); z.crab.position.y = 0.24; audio.play('step'); back(); } },
  // 厨房への小窓から、頭から飛びこむ
  厨房の小窓: { place: 'zashiki', async in() {
    const z = M.za, d = full([-3.9, 0.3, -1.12], 1.0, [0, Math.PI / 2, 0], { ...DIVE, ...HID }); wear('cook'); M.kacho.set({ bow: 0.9 }); glide([-0.55, 1.6, 1.75], [-2.0, 1.2, -1.05], 0.35); await wait(0.2); audio.play('doorSlide', { volume: 0.6 }); await move(z.shutter, { p: [-2.31, 2.3, -1.12] }, 0.14, ease.out); audio.play('whoosh'); await jump(d.root, [-2.6, 0.62, -1.12], 0.16, 0.1, [0, Math.PI / 2, 0]); audio.play('crash', { volume: 0.4 }); debris([-2.1, 1.1, -1.0], 10, 4, [0xffffff, 0x5fa84a, 0xff9a5a], 0.4); await jump(d.root, [-1.62, 0, -0.62], 0.26, 0.35, [0, 0.75, 0]); d.set(STAND); d.rest(); pop(d); land(); return d;
  }, async out() { const z = M.za, d = sen(); d.stick.visible = false; d.set(DIVE); d.root.rotation.y = -Math.PI / 2; audio.play('whoosh'); await jump(d.root, [-3.9, 0.3, -1.12], 0.34, 0.6, [0, -Math.PI / 2, 0]); await move(z.shutter, { p: [-2.31, 1.32, -1.12] }, 0.12, ease.in); audio.play('step'); wear('cook', false); back(); } },
  // 掘りごたつの足もとでねていて、起き上がる
  掘りごたつ: { place: 'zashiki', async in() {
    const z = M.za, d = full([0, -2.15, 1.22], 1.0, [0, 0, 0], { lx: -2.7, rx: -2.7, le: -0.2, re: -0.2, hide: 1 }); d.mood = 'sleepy'; wear('zabu'); z.myZabu.visible = false; side(false, 'kacho', 'senpai'); flash('#1a1410', 1); cut([0, 1.72, 3.95], [0, 0.95, 0.9]); glide([0, 1.72, 3.65], [0, 0.95, 0.9], 0.32); await wait(0.2); await knock(() => {}); audio.play('boing'); audio.play('tatami'); await move(d.root, { p: [0, -0.95, 1.22] }, 0.24, ease.back); await wait(0.14); d.mood = 'glare'; audio.play('whoosh'); d.set({ lx: -0.6, rx: -0.6, le: -0.4, re: -0.4 }); await jump(d.root, [0, 0, 1.3], 0.24, 0.3); d.rest(); pop(d); land(); return d;
  }, async out() { const d = sen(); d.stick.visible = false; d.set({ lx: -2.7, rx: -2.7 }); audio.play('whoosh'); await move(d.root, { p: [0, -2.15, 1.22] }, 0.24, ease.in); wear('zabu', false); M.za.myZabu.visible = true; side(true, 'kacho', 'senpai'); back(); } },

  // 特大ジョッキの、あわの中から
  特大ジョッキ: { place: 'mae', async in() {
    const e = M.mae, d = full([1.72, -0.75, 1.25], 1.0, [0, -0.25, 0], { lx: -2.6, rx: -2.6, le: -0.3, re: -0.3, hide: 1 }); M.std.forEach(q => { if (q.root.visible && q.root.position.x > 0.3) move(q.root, { p: [q.root.position.x - 0.75, 0, q.root.position.z - 0.3] }, 0.2).catch(() => {}); }); glide([0.55, 1.65, 4.45], [1.6, 1.72, 1.2], 0.35); await wait(0.15); audio.play('gulp', { count: 3 }); await tween(0.34, k => { e.foam.scale.set(1 + Math.sin(k * 16) * 0.06, 1 + k * 0.7, 1 + Math.sin(k * 16) * 0.06); }); audio.play('boing'); audio.play('slide'); shake(0.8); wear('foam'); debris([1.72, 1.8, 1.4], 12, 4.5, [0xffffff, 0xffe9a0, 0xffffff], 0.4); e.foam.scale.setScalar(1.05); await move(d.root, { p: [1.72, 0.74, 1.25] }, 0.28, ease.back); d.rest(); pop(d); return d;
  }, async out() { const e = M.mae; audio.play('gulp'); await move(sen().root, { p: [1.72, -0.75, 1.25] }, 0.2, ease.in); e.foam.scale.setScalar(1); wear('foam', false); } },
  // ビールケースの山を崩して
  ビールケース: { place: 'mae', async in() {
    const e = M.mae, d = full([-1.75, 0, 0.62], 1.04, [0, 0.2, 0], { bow: 0.5, lx: -1.2, rx: -1.2, le: -1.7, re: -1.7, hide: 1 }); d.root.scale.y = 0.6; M.std.forEach(q => { if (q.root.visible && q.root.position.x < 0.2) move(q.root, { p: [q.root.position.x + 0.95, 0, q.root.position.z - 0.4] }, 0.2).catch(() => {}); }); glide([-0.55, 1.6, 4.5], [-1.62, 1.22, 1.0], 0.35); await wait(0.15); await knock(k => { e.crates.forEach((c, i) => { c.rotation.z = k * 0.03 * (i > 2 ? 2 : 0.4); }); });
    audio.play('crash'); audio.play('glass'); shake(1.2); e.crates.forEach((c, i) => { const s = c.home[0] < -1.75 ? -1 : 1, o = i % 3; jump(c, [c.home[0] + s * (0.75 + o * 0.42), 0.17, 1.9 + o * 0.5 - (i > 5 ? 0.6 : 0)], 0.5 + o * 0.06, 0.7 + (i > 2 ? 0.6 : 0), [i > 2 ? 6.283 : 0, s * (0.4 + o * 0.5), 0]).catch(() => {}); }); wear('case'); d.set({ bow: 0, lx: -2.7, rx: -2.7, lz: -0.5, rz: 0.5, le: -0.1, re: -0.1 }); await tween(0.24, k => { d.root.scale.y = 0.6 + 0.44 * k; }, ease.back); await wait(0.1); audio.play('step'); await jump(d.root, [-1.6, 0, 1.25], 0.22, 0.25, [0, 0.2, 0]); d.rest(); pop(d); land(); return d;
  }, async out() { const e = M.mae, d = sen(); d.stick.visible = false; audio.play('whoosh'); flash('#1a1410', 0.9); d.root.visible = false; wear('case', false); e.crates.forEach(c => { c.position.set(...c.home); c.rotation.set(0, 0, 0); }); audio.play('step'); await wait(0.1); } },

  // くつ箱の前の面が、ぜんぶ戸だった
  くつ箱: { place: 'genkan', async in() {
    const r = M.gen, d = full([1.86, 0.03, -1.5], 0.98, [0, -0.62, 0], { ...ARMS, hide: 1 }); wear('shoe'); [M.senpai, M.doryo].forEach((q, i) => { if (q.root.visible) move(q.root, { p: [0.15 - i * 0.35, 0, -1.65 + i * 0.1] }, 0.25).catch(() => {}); }); glide([0.35, 1.55, 1.55], [1.5, 1.2, -1.1], 0.4); await wait(0.2); await knock(k => { r.kdoor.rotation.y = Math.abs(k) * 0.12; }); audio.play('fusumaBang'); shake(1); move(r.kdoor, { r: [0, 2.0, 0] }, 0.16, ease.out).catch(() => {}); debris([1.45, 1.2, -0.7], 12, 4, [0x2a2422, 0x6b4a33, 0xffd21f], 0.5); puff([1.4, 0.9, -0.7], 6, 0.9); await move(d.root, { p: [1.38, 0, -0.78] }, 0.3, ease.out); d.rest(); pop(d); land(); return d;
  }, async out() { const r = M.gen; sen().stick.visible = false; await move(sen().root, { p: [1.86, 0.03, -1.5] }, 0.22, ease.in); await move(r.kdoor, { r: [0, 0, 0] }, 0.14, ease.in); audio.play('step'); shake(0.4); wear('shoe', false); } },
  // 酒だるに入ったまま、ころがってくる
  酒だる: { place: 'genkan', async in() {
    const r = M.gen, t = r.taru, d = full([0.35, -0.55, 0.35], 1.0, [0, -0.1, 0], HID); d.root.visible = false; t.visible = true; const put = (x, a) => { t.position.set(x, 0.6, 0.35); t.rotation.set(Math.PI / 2, a, 0); }; put(3.2, 0); flash('#1a1410', 1); side(false, 'kacho', 'senpai'); M.std.forEach(q => { if (q.root.visible) { q.mood = 'shock'; q.look = t; } }); cut([0.1, 1.6, 3.8], [0.1, 1.05, 0.2]); glide([0.1, 1.6, 3.5], [0.1, 1.05, 0.2], 0.3); for (let i = 0; i < 5; i++) audio.play('step', { delay: i * 0.12 }); await tween(0.62, k => { put(3.2 - 2.85 * k, k * 6); shake(0.3); }, ease.lin); audio.play('crash'); shake(1.3); flash('#fff', 0.4); t.visible = false; debris([0.35, 0.8, 0.7], 12, 5, [0xf0e0b0, 0xc9a45a, 0xffffff], 0.95); puff([0.35, 0.7, 0.7], 8, 1.2); d.root.visible = true; wear('lid'); d.set({ bow: 0.7, lx: -1.2, rx: -1.2 }, true); let q = 0; const off = onFrame(dt => { q += dt; d.set({ tilt: Math.sin(q * 18) * 0.3 }); }); try { await move(d.root, { p: [0.35, 0, 0.35] }, 0.24, ease.back); d.set({ bow: 0 }); await wait(0.24); } finally { off(); } d.set({ tilt: 0 }); d.rest(); pop(d); land(); return d;
  }, async out() { const d = sen(); audio.play('whoosh'); d.stick.visible = false; d.set({ lk: 0.6, rk: -0.6 }); d.root.rotation.y = 1.4; await jump(d.root, [3.6, 0, 0.9], 0.4, 0.5, [0, 1.4, 0]); wear('lid', false); side(true, 'kacho', 'senpai'); } },
};

// ================================================================ ぶっ飛ぶ
export const BLAST = {
  // 飲み会ならでは：胴上げで、天井をつきやぶる
  async 胴上げ() {
    reset(); only('zashiki'); seat('mae'); M.za.food.visible = M.za.beer.visible = false; const P5 = [[-0.5, 1.15, 0.75], [0.5, 1.15, -0.75], [-0.88, 1.8, 2.0], [0.88, 1.8, -2.0], [0, 0.85, 0]], d = C.self; M.std.forEach((q, i) => { q.root.position.set(P5[i][0], 0, P5[i][1]); q.root.rotation.y = P5[i][2]; q.mood = 'glare'; q.look = d.head; q.snappy = 24; q.set({ lx: -2.6, rx: -2.6, le: -0.3, re: -0.3 }, true); });
    d.root.visible = true; d.mood = 'shock'; d.snappy = 26; d.look = null; d.root.rotation.order = 'YXZ'; d.set({ lx: 0, rx: 0, lz: -1.5, rz: 1.5, le: 0, re: 0, lk: 0.15, rk: -0.15 }, true); const lay = y => { d.root.position.set(0.85, y, 1.62); d.root.rotation.set(-Math.PI / 2, Math.PI / 2, 0); }; lay(1.45); cut([0.1, 1.45, 4.9], [0, 1.65, 1.5]); audio.setTempo(1.3); audio.bgm('cancan'); await wait(0.25); const arms = u => M.std.forEach(q => q.set({ lx: u ? -2.95 : -2.1, rx: u ? -2.95 : -2.1, le: u ? 0 : -0.8, re: u ? 0 : -0.8 }));
    for (const [h, s] of [[0.45, 0.42], [0.85, 0.5]]) { arms(0); await tween(0.12, k => lay(1.45 - 0.18 * k)); arms(1); audio.play('whoosh'); audio.play('clap'); await tween(s, k => lay(1.27 + 0.18 * k + Math.sin(k * Math.PI) * h), ease.lin); audio.play('step'); shake(0.4); } M.std.forEach(q => { q.mood = 'angry'; }); arms(0); await tween(0.2, k => lay(1.45 - 0.35 * k)); arms(1); audio.play('launch'); audio.bgm('doom'); await tween(0.26, k => lay(1.1 + 2.0 * k), ease.lin); audio.play('crash'); shake(1.5); flash('#fff', 0.8); d.root.visible = false; M.za.hole.visible = true; debris([0, 2.7, 1.7], 12, 1, [0x9a7048, DARK, WALL], 0.8); M.std.forEach(q => { q.mood = 'shock'; }); await wait(0.45);
    M.all.forEach(q => { q.root.visible = false; }); only('mae'); flash('#fff', 1); d.root.rotation.order = 'XYZ'; cut([1.2, 1.9, 11], [0.3, 4.4, 0]); audio.setTempo(1); debris([0, 5.6, 0.2], 12, 6, [0x6a2f2a, 0x84403a, DARK], 1.1); puff([0, 5.6, 0.5], 10, 2.4); await flyStar([0, 5.2, 0.2], [2.4, 17, -15]);
  },
  // 特大ジョッキのあわで、押し流される
  async あわの大波() {
    reset(); only('mae'); const e = M.mae, w = M.wave, d = C.self; cut([0.6, 1.55, 6.2], [0.75, 1.5, 0.8]); audio.play('gulp', { count: 6 }); for (let i = 0; i < 3; i++) { shake(0.5 + i * 0.2); audio.play('step'); e.jug.rotation.z = (i % 2 ? 1 : -1) * 0.05; e.foam.scale.setScalar(1.1 + i * 0.35); await wait(0.2); }
    audio.play('fusumaBang'); audio.play('launch'); audio.bgm('doom'); shake(1.4); e.doors.forEach((m, i) => move(m, { p: [(i ? 1 : -1) * 5, 3.5, 6], r: [4, (i ? 1 : -1) * 6, 3] }, 0.7, ease.out).catch(() => {})); w.visible = true; w.scale.setScalar(0.35); w.position.set(0, -0.15, -1); d.root.visible = true; d.mood = 'shock'; d.snappy = 30; d.look = view.pos; d.set({ lx: -0.4, rx: -0.4, lz: -1.4, rz: 1.4, le: 0, re: 0, lk: -0.35, rk: 0.35, bow: 0.15 }, true); e.noren.forEach(n => { n.rotation.x = -1.8; }); glide([0, 1.7, 7.0], [0, 1.4, 1], 0.6).catch(() => {}); let n = 0;
    await tween(1.35, k => { const s = 0.35 + k * 0.95; w.scale.set(s, s * (1 + Math.sin(k * 20) * 0.04), s); w.position.set(0, -0.15, -1 + k * 4.0); w.rotation.y = Math.sin(k * 9) * 0.1; d.root.position.set(Math.sin(k * 9) * 0.35, 0.05 + s * 1.05 + Math.sin(k * 14) * 0.08, -0.9 + k * 4.2); d.root.rotation.set(0, Math.sin(k * 8) * 0.5, Math.sin(k * 11) * 0.22); shake(0.45); if (k > n * 0.16) { n++; audio.play('slide', { volume: 0.5 }); puff([d.root.position.x, 0.5, d.root.position.z + 1], 5, 1.2); } }, ease.io);
    await splat([0, 0.9, 3.5]); w.visible = false;
  },
  async 床が抜ける() { reset(); only('zashiki'); seat('zashiki'); M.za.myZabu.visible = false; M.kanji.root.visible = false; await fall([0, 0, 2.3], [M.kacho, M.senpai, M.doryo, M.bucho], 0xc3c67e); },
};
