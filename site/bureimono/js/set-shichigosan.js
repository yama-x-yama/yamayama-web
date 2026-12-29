// 七五三の場所：家・写真館・拝殿の中（自作）と、秋の神社（初詣の set-hatsumode.js を使い回し）。人物、小物、講師の登場、ぶっ飛び
// set-hatsumode.js は作った物を H という1つの入れ物に入れる。まざらないよう、七五三で遊ぶ間だけ H の中身を入れかえ（swapIn）、終わったらもどす（swapOut）
// どの場所も、まん中が (0,0,0)、カメラは +z から見る。神社は、入れ物ごと動かして合わせる（NUDGE）
import { THREE, G, part, group, bake, flat, canvasTex, ink } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, tween, wait, ease, shake, addDoll } from './core.js';
import { audio } from './audio.js';
import { C, full, jump, land, debris, puff, flyStar, splat, only, pop, STAND, placeName, lights } from './stage.js';
import { flash, hush, say } from './ui.js';
import * as J from './set-hatsumode.js';
import { H } from './set-hatsumode.js';
import { card, board, mk, text } from './set-shinchiku.js'; // 形を作る関数だけ
export { H, card, board, mk, text };

export const M = { all: [] };
const PI = Math.PI, V3 = THREE.Vector3;
export const COL = { AKA: 0xe0322c, WHITE: 0xfffdf6, KIN: 0xf0b92a, KON: 0x27407f, WOOD: 0xb87845, DARK: 0x4a3324, INK: 0x1a1410, PINK: 0xff9fb8, MIDORI: 0x3f8f5a, MIZU: 0x7fd0e8 };
const { AKA, WHITE, KIN, KON, WOOD, DARK, INK, PINK, MIDORI, MIZU } = COL;
const HOME0 = [[0, 1.7, 4.4], [0, 1.2, -0.3]];
export const HOME = { ie: HOME0, kan: HOME0, den: HOME0, torii: [[0, 1.65, 4.6], [0, 1.45, -0.3]], sando: [[0, 1.65, 4.5], [0, 1.2, -0.3]] };
const NUDGE = { torii: [0, 0, -5.2], sando: [0, 0, 1.6] }, OUT = ['torii', 'sando'];

let mine = null, other = null;
export const swapIn = () => { if (mine && H.root !== mine.root) { other = { ...H }; Object.assign(H, mine); } };
export const swapOut = () => { if (other) Object.assign(H, other); };

// ================================================================ 小物
/** 大きくした物の ふちの線を、ふつうの太さにもどす（まとめた物は、線も いっしょに太るので） */
export const thinInk = (g, k) => { g.traverse(o => { if (o.isMesh && o.material.isShaderMaterial) o.material = ink(1 / k, o.material.userData.color, true); }); return g; };
/** 紅白の 千歳あめ（たて）。原点は まん中 */
export const ame = (l = 1, r = 0.04) => mk(g => { part(g, G.cap(r, l, 10), WHITE); const n = Math.max(3, Math.round(l / (r * 3.4))); for (let i = 0; i < n; i++) part(g, G.torus(r * 1.0, r * 0.2, 6.3, 16), AKA, { p: [0, (i / (n - 1) - 0.5) * l * 0.96, 0], r: [PI / 2 + 0.55, 0, 0], line: 0 }); });
const bagTex = () => M.bagT ??= canvasTex(200, 520, (c, w, h) => {
  c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0322c'; c.fillRect(0, 0, w, 62); c.fillRect(0, h - 34, w, 34); c.beginPath(); c.arc(100, 158, 58, 0, 7); c.fill(); c.fillStyle = '#fffdf6'; c.font = '900 62px "Dela",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('寿', 100, 160);
  c.fillStyle = '#1a1410'; c.font = '900 60px "Dela",sans-serif'; [...'千歳あめ'].forEach((s, i) => c.fillText(s, 100, 258 + i * 60)); c.fillStyle = '#f0b92a'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(i % 2 ? 176 : 24, 100 + i * 66, 11, 0, 7); c.fill(); }
});
/** 千歳あめの袋。上が あいている。原点は底。w=0.36 h=0.94 */
export const fukuro = (s = 1, sticks = true) => { const g = group(null); g.add(mk(q => { for (const k of [-1, 1]) { part(q, G.box(0.36, 0.94, 0.012), WHITE, { p: [0, 0.47, k * 0.075] }); part(q, G.box(0.012, 0.94, 0.15), WHITE, { p: [k * 0.18, 0.47, 0] }); part(q, G.torus(0.085, 0.011, PI, 14), AKA, { p: [0, 0.94, k * 0.07], line: 0.5 }); } part(q, G.box(0.36, 0.02, 0.15), WHITE, { p: [0, 0.01, 0] }); if (sticks) for (const x of [-0.09, 0.02, 0.1]) { part(q, G.cap(0.026, 0.8, 8), WHITE, { p: [x, 0.58, 0], line: 0.7 }); for (let i = 0; i < 3; i++) part(q, G.torus(0.027, 0.006, 6.3, 12), AKA, { p: [x, 0.92 + i * 0.035, 0], r: [PI / 2 + 0.5, 0, 0], line: 0 }); } })); card(g, 0.345, 0.9, bagTex(), [0, 0.47, 0.084]); g.scale.setScalar(s); return g; };
/** ぞうり1つ。つま先が +z。原点は底 */
export const zouri = (s = 1, c = 0xe9c46a) => { const g = mk(q => { part(q, G.cap(0.055, 0.12, 14), c, { p: [0, 0.022, 0], r: [PI / 2, 0, 0], s: [1.15, 1, 0.4] }); part(q, G.cap(0.055, 0.12, 14), AKA, { p: [0, 0.008, 0], r: [PI / 2, 0, 0], s: [1.2, 1.02, 0.18] }); for (const k of [-1, 1]) part(q, G.cap(0.011, 0.1, 8), WHITE, { p: [k * 0.03, 0.06, 0.02], r: [PI / 2 - 0.35, 0, k * 0.55], line: 0.6 }); part(q, G.sphere(0.014, 8), AKA, { p: [0, 0.055, 0.068], line: 0.5 }); }); g.scale.setScalar(s); return g; };
/** せんす */
export const sensu = (s = 1) => { const g = mk(q => { for (let i = 0; i < 7; i++) part(q, G.box(0.05, 0.2, 0.008), i % 2 ? WHITE : KIN, { p: [Math.sin((i - 3) * 0.26) * 0.13, Math.cos((i - 3) * 0.26) * 0.13, i * 0.001], r: [0, 0, -(i - 3) * 0.26], line: 0.5 }); part(q, G.sphere(0.02, 8), DARK); }); g.scale.setScalar(s); return g; };
/** お守り */
export const omamori = (s = 1, c = 0x3a78d0) => { const g = mk(q => { part(q, G.round(0.13, 0.18, 0.035, 0.025), c); part(q, G.box(0.05, 0.11, 0.04), WHITE, { line: 0 }); part(q, G.torus(0.035, 0.009, 6.3, 12), WHITE, { p: [0, 0.12, 0], line: 0.5 }); }); g.scale.setScalar(s); return g; };
/** のし袋。k: cho（ちょう結び）/ kiri（結び切り） */
export const noshi = (k, top, name, s = 1) => { const g = group(null); g.add(mk(q => { part(q, G.box(0.34, 0.6, 0.02), WHITE); for (const y of [-0.018, 0, 0.018]) part(q, G.box(0.35, 0.011, 0.024), y > 0 ? WHITE : AKA, { p: [0, y - 0.02, 0.003], line: 0.4 }); if (k === 'cho') for (const a of [-1, 1]) { part(q, G.torus(0.05, 0.01, 6.3, 16), a > 0 ? AKA : WHITE, { p: [a * 0.062, 0.0, 0.025], s: [1.3, 0.75, 1], r: [0, 0, a * 0.25], line: 0.6 }); part(q, G.cap(0.008, 0.1, 6), a > 0 ? AKA : WHITE, { p: [a * 0.045, -0.07, 0.025], r: [0, 0, a * 0.6], line: 0.5 }); } else for (const a of [-1, 1]) { part(q, G.cap(0.01, 0.15, 6), a > 0 ? AKA : WHITE, { p: [a * 0.06, 0.055, 0.025], r: [0, 0, -a * 0.75], line: 0.6 }); part(q, G.torus(0.026, 0.01, 6.3, 12), a > 0 ? AKA : WHITE, { p: [a * 0.016, -0.015, 0.027], line: 0.6 }); } })); card(g, 0.13, 0.24, text([...top].join('\n'), 130, 240, '#fffdf6', '#1a1410', 64), [0, 0.165, 0.0115]); card(g, 0.13, 0.23, text([...name].join('\n'), 130, 230, '#fffdf6', '#1a1410', 56), [0, -0.175, 0.0115]); g.scale.setScalar(s); return g; };
export const glint = (g, y, z, w = 0.13, r = 0.07) => { for (const s of [-1, 1]) { part(g, G.sphere(r, 12), 0xffffff, { p: [s * w, y, z], s: [1, 1.15, 0.5], line: 0.7 }); part(g, G.sphere(r * 0.45, 8), INK, { p: [s * w * 0.95, y - r * 0.1, z + r * 0.5], line: 0 }); } };
/** 絵馬の板。馬の絵。w=1.9 h=1.5 */
const emaTex = () => M.emaT ??= canvasTex(480, 380, (c, w, h) => { c.fillStyle = '#e6bd82'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c99a5c'; c.lineWidth = 5; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, 40 + i * 62); c.bezierCurveTo(150, 20 + i * 62, 300, 70 + i * 62, w, 36 + i * 62); c.stroke(); } c.fillStyle = '#fffdf6'; c.strokeStyle = '#1a1410'; c.lineWidth = 9; c.beginPath(); c.ellipse(230, 210, 104, 58, 0, 0, 7); c.fill(); c.stroke(); for (const x of [160, 200, 262, 300]) { c.fillRect(x - 13, 244, 26, 84); c.strokeRect(x - 13, 244, 26, 84); } c.beginPath(); c.moveTo(300, 190); c.lineTo(352, 84); c.lineTo(424, 116); c.lineTo(414, 150); c.lineTo(372, 150); c.lineTo(334, 236); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#e0322c'; c.fillRect(190, 150, 84, 70); c.fillStyle = '#1a1410'; c.beginPath(); c.arc(376, 116, 8, 0, 7); c.fill(); c.font = '900 54px "Dela",sans-serif'; c.fillText('七五三', 24, 66); });
export const emaBig = (s = 1) => { const g = group(null); g.add(mk(q => { part(q, G.box(1.9, 1.5, 0.08), 0xe6bd82, { p: [0, 0, 0] }); for (const k of [-1, 1]) part(q, G.box(1.18, 0.14, 0.16), AKA, { p: [k * 0.5, 0.93, 0], r: [0, 0, -k * 0.36] }); part(q, G.cone(0.95, 0.42, 3), 0xe6bd82, { p: [0, 0.86, 0], s: [1.05, 0.7, 0.05], r: [0, 0, 0], line: 0 }); part(q, G.box(1.5, 0.08, 0.34), WOOD, { p: [0, -0.72, -0.16] }); })); card(g, 1.8, 1.42, emaTex(), [0, 0, 0.045]); g.scale.setScalar(s); return g; };
/** 大だいこ（上むき）。原点は底。高さ 0.8、半径 0.9 */
export const taiko = () => mk(g => { part(g, G.lathe([[0.82, 0], [0.98, 0.2], [1.02, 0.4], [0.98, 0.6], [0.86, 0.8]], 30), 0xa03a22); part(g, G.cyl(0.88, 0.88, 0.04, 30), 0xfff4dc, { p: [0, 0.8, 0] }); for (let i = 0; i < 18; i++) for (const y of [0.1, 0.7]) part(g, G.sphere(0.03, 7), KIN, { p: [Math.cos(i * 0.349) * 0.92, y, Math.sin(i * 0.349) * 0.92], line: 0.3 }); for (let i = 0; i < 3; i++) part(g, G.sphere(0.2, 12), AKA, { p: [Math.cos(i * 2.094 + 0.5) * 0.3, 0.822, Math.sin(i * 2.094 + 0.5) * 0.3], s: [1, 0.03, 1], line: 0 }); });
/** ハト（使い回し） */
export const hato = (s = 1) => { const g = mine.birds[0].clone(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.visible = true; const w = group(null); w.add(g); g.scale.setScalar(1); w.scale.setScalar(s); return s > 1.3 ? thinInk(w, s) : w; };
/** 三きゃくつきの カメラ。レンズは +z */
export const kamera = () => mk(g => { for (let i = 0; i < 3; i++) part(g, G.cyl(0.018, 0.018, 1.2, 6), DARK, { p: [Math.cos(i * 2.1 + 0.5) * 0.17, 0.57, Math.sin(i * 2.1 + 0.5) * 0.17], r: [Math.sin(i * 2.1 + 0.5) * -0.28, 0, Math.cos(i * 2.1 + 0.5) * 0.28] }); part(g, G.round(0.34, 0.24, 0.2, 0.03), 0x2f3340, { p: [0, 1.24, 0] }); part(g, G.cyl(0.085, 0.085, 0.16, 16), INK, { p: [0, 1.23, 0.16], r: [PI / 2, 0, 0] }); part(g, G.cyl(0.06, 0.06, 0.02, 16), MIZU, { p: [0, 1.23, 0.24], r: [PI / 2, 0, 0], line: 0 }); part(g, G.box(0.1, 0.06, 0.08), 0x2f3340, { p: [0, 1.38, 0] }); part(g, G.sphere(0.02, 8), AKA, { p: [0.12, 1.32, 0.09], line: 0 }); });

// ================================================================ 人物
/** 着物。o は doll と同じ＋ {skirt, obi, collar, sleeve, more} */
const kimono = o => ({ shoes: 0xf5f1e6, ...o, extra: d => {
  part(d.root, G.lathe([[0.19, 0.06], [0.25, 0.07], [0.29, 0.34], [0.275, 0.68], [0, 0.72]]), o.skirt ?? o.top, { s: [1, 1, 0.86] });
  if (o.obi) { part(d.body, G.cyl(0.284, 0.29, 0.17, 18), o.obi, { p: [0, 0.2, 0], s: [1, 1, 0.84] }); part(d.body, G.box(0.34, 0.26, 0.1), o.obi, { p: [0, 0.24, -0.27] }); }
  for (const s of [-1, 1]) { part(d.body, G.box(0.055, 0.3, 0.02), o.collar ?? WHITE, { p: [s * 0.055, 0.43, 0.185], r: [-0.3, 0, s * -0.42], line: 0.5 }); part(d.arms[(s + 1) / 2].el, G.box(0.06, o.sleeve ?? 0.36, 0.28), o.top, { p: [0, -0.12, -0.13] }); } o.more?.(d);
} });
/** 主役のハル。紺のはおりに、しまの はかま */
const boy = (haori, hak = 0xd8dce6, line = 0x5a6a94) => kimono({ top: haori, skirt: hak, hairColor: 0x2b211c, sleeve: 0.3, hair: (h, c) => { P.hair.short(h, c); part(h, G.cap(0.03, 0.13, 8), c, { p: [0.03, 0.35, -0.06], r: [0.3, 0, -0.5] }); }, more: d => {
  for (let i = 0; i < 9; i++) { const a = -1.25 + i * 0.3125; part(d.root, G.box(0.022, 0.56, 0.01), line, { p: [Math.sin(a) * 0.285, 0.37, Math.cos(a) * 0.25], r: [0, a, 0], line: 0 }); }
  for (const s of [-1, 1]) { part(d.body, G.sphere(0.034, 10), WHITE, { p: [s * 0.16, 0.4, 0.17], s: [1, 1, 0.4], line: 0.3 }); part(d.head, G.sphere(0.04, 10), 0xff9f9a, { p: [s * 0.18, -0.055, 0.205], s: [1.1, 0.7, 0.3], line: 0 }); } part(d.body, G.sphere(0.05, 12), WHITE, { p: [0, 0.24, 0.235], line: 0.6 }); part(d.body, G.cap(0.012, 0.13, 6), WHITE, { p: [0, 0.15, 0.245], line: 0.4 });
} });
const LOOKS = {
  haru: boy(KON), haru2: boy(MIDORI), haru3: boy(0xc8452c),
  // 姉：うす緑の着物に、金の帯
  ane: kimono({ top: 0x7cc7b4, obi: KIN, sleeve: 0.44, hairColor: 0x4a2d22, scale: 0.97, hair: (h, c) => { part(h, G.dome(0.292, 22, 0.56), c, { p: [0, 0.03, -0.03], r: [-0.45, 0, 0] }); part(h, G.sphere(0.24), c, { p: [0, 0.02, -0.1], s: [1.05, 1.05, 0.85] }); part(h, G.sphere(0.16), c, { p: [-0.05, 0.26, -0.17], s: [1.2, 0.9, 1] }); for (let i = 0; i < 5; i++) part(h, G.sphere(0.045, 8), WHITE, { p: [-0.24 + Math.cos(i * 1.256) * 0.05, 0.14 + Math.sin(i * 1.256) * 0.05, 0.12], line: 0.5 }); part(h, G.sphere(0.03, 8), KIN, { p: [-0.24, 0.14, 0.155], line: 0.4 }); }, more: d => { for (const [x, y] of [[-0.14, 0.24], [0.1, 0.36], [0.16, 0.16], [-0.04, 0.5]]) part(d.root, G.sphere(0.032, 8), WHITE, { p: [x, y, 0.235], s: [1, 1, 0.4], line: 0 }); } }),
  // 7さいの 女の子ナツ：赤い着物に、金の 帯
  natsu: kimono({ top: 0xe8485c, obi: KIN, sleeve: 0.42, hairColor: 0x3a2620, hair: (h, c) => { P.hair.bob(h, c); for (let i = 0; i < 5; i++) part(h, G.sphere(0.05, 8), WHITE, { p: [0.22 + Math.cos(i * 1.256) * 0.055, 0.2 + Math.sin(i * 1.256) * 0.055, 0.12], line: 0.5 }); part(h, G.sphere(0.035, 8), KIN, { p: [0.22, 0.2, 0.16], line: 0.4 }); }, more: d => { for (const [x, y] of [[-0.13, 0.22], [0.1, 0.34], [0.15, 0.14], [-0.05, 0.48]]) part(d.root, G.sphere(0.034, 8), WHITE, { p: [x, y, 0.235], s: [1, 1, 0.4], line: 0 }); } }),
  // 義兄：紺のスーツ。いつも あわてている
  gikei: { top: 0x46608f, bottom: 0x35486e, hair: P.hair.short, hairColor: 0x3a2a20, glasses: 0x2a2422, shoes: 0x3a2a22, scale: 1.05, extra: d => { part(d.body, G.box(0.13, 0.34, 0.02), 0xffffff, { p: [0, 0.36, 0.205], r: [-0.15, 0, 0], line: 0.5 }); part(d.body, G.box(0.055, 0.32, 0.02), KIN, { p: [0, 0.35, 0.222], r: [-0.15, 0, 0], line: 0.5 }); } },
  // ばあば：むらさきの着物。まめちしきが多い
  baba: kimono({ top: 0x9a7cc4, obi: 0xf4e6b8, hair: P.hair.bun, hairColor: 0xeceae6, browColor: 0xb8b4ac, scale: 0.9 }),
  // 親せきのタカさん：からし色のスーツ、大きな まえがみ、金のネックレス
  taka: { top: 0xd89a1e, bottom: 0x5a3f7a, hairColor: 0x2a2422, brow: 2, scale: 1.05, shoes: 0x3a2a22, hair: (h, c) => { part(h, G.dome(0.296, 22, 0.52), c, { p: [0, 0.045, -0.04], r: [-0.42, 0, 0] }); part(h, G.cap(0.12, 0.26, 12), c, { p: [0, 0.27, 0.13], r: [0, 0, PI / 2] }); part(h, G.sphere(0.13), c, { p: [0, 0.3, 0.2], s: [1.5, 0.8, 1] }); }, extra: d => { for (let i = 0; i < 9; i++) part(d.body, G.sphere(0.028, 8), KIN, { p: [Math.cos(i * 0.7) * 0.15, 0.51 - Math.max(0, Math.sin(i * 0.7)) * 0.1, Math.sin(i * 0.7) * 0.15 + 0.03], line: 0.4 }); part(d.body, G.box(0.1, 0.28, 0.02), 0x7a2f5a, { p: [0, 0.3, 0.228], r: [-0.1, 0, 0], line: 0.4 }); } },
  // 写真館の人：ベレー帽、水玉のシャツ
  shashin: { top: 0x3aa89a, bottom: 0x3a3f55, hairColor: 0x6b4632, hair: (h, c) => { P.hair.bob(h, c); part(h, G.sphere(0.27, 18), 0xe8623c, { p: [0.05, 0.24, -0.03], s: [1.15, 0.42, 1.1], r: [0, 0, -0.22] }); part(h, G.cap(0.018, 0.05, 6), 0xe8623c, { p: [0.08, 0.38, -0.03] }); }, extra: d => { for (let i = 0; i < 8; i++) part(d.body, G.sphere(0.026, 8), WHITE, { p: [((i % 4) - 1.5) * 0.1, 0.12 + (i / 4 | 0) * 0.17, 0.228 - (i / 4 | 0) * 0.02], s: [1, 1, 0.3], line: 0 }); } },
  // となりのお寺の お坊さん
  bouzu: kimono({ top: 0x35313d, scale: 1.0, brow: 1.4, more: d => { part(d.body, G.box(0.13, 0.62, 0.03), 0xd1902e, { p: [0.02, 0.3, 0.225], r: [-0.13, 0, 0.55] }); } }),
  // 忍者
  ninja: { top: 0x3a3f78, bottom: 0x3a3f78, shoes: 0x23264a, scale: 1.0, hairColor: 0x3a3f78, brow: 1.6, browColor: 0x1a1410, hair: (h, c) => { part(h, G.sphere(0.292, 22), c, { p: [0, 0.02, -0.045], s: [1.04, 1.06, 1] }); part(h, G.sphere(0.25, 18), c, { p: [0, -0.13, 0.055], s: [1.02, 0.6, 1.02] }); part(h, G.torus(0.29, 0.035, 6.3, 24), AKA, { p: [0, 0.18, -0.02], r: [PI / 2 - 0.1, 0, 0], line: 0.6 }); } },
};
const SCALE = { haru: 0.68, haru2: 0.62, haru3: 0.56, natsu: 0.76 };
export const put = (d, x, y, z, ry = 0, m = 'calm', pose = {}, s = 1) => { d.root.visible = true; d.root.position.set(x, y, z); d.root.rotation.set(0, ry, 0); d.root.scale.setScalar(s * (d.s0 ?? 1)); d.mood = m; d.look = null; d.snappy = 11; d.squint = false; d.rest(); d.set({ bow: 0, tilt: 0, nod: 0, twist: 0, lean: 0, turn: 0, lk: 0, rk: 0, ...pose }, true); d.update(0.001); return d; };
export const cast = l => l.forEach(a => put(...a));
export const gone = (...l) => l.forEach(d => { d.root.visible = false; });
/** 人形を1色にぬる（目と口は のこす）。もどすのは unpaint() */
let painted = [];
export const paint = (d, m) => d.root.traverse(o => { if (o.isMesh && o.material.isMeshToonMaterial) { painted.push([o, o.material]); o.material = m; } });
/** 上着の色だけ かえる */
export const suit = (d, m) => [d.body, ...d.arms.flatMap(a => [a.sh, a.el])].forEach(g => g.children.forEach(o => { if (o.isMesh && o.material.isMeshToonMaterial) { painted.push([o, o.material]); o.material = m; } }));
export const unpaint = () => { painted.reverse().forEach(([o, m]) => { o.material = m; }); painted = []; };

// ================================================================ 場所を作る
/** 部屋の箱 */
function room(root, floor, wall, base) { const g = group(root), st = group(g); part(st, G.box(9, 0.1, 9), floor, { p: [0, -0.05, 0.5], line: 0 }); part(st, G.box(9, 14, 0.1), wall, { p: [0, 7, -2.7], line: 0 }); for (const s of [-1, 1]) part(st, G.box(0.1, 14, 9), wall, { p: [s * 3.6, 7, 0.5], line: 0 }); part(st, G.box(9, 0.16, 0.08), base, { p: [0, 0.08, -2.62], line: 0.6 }); g.st = st; return g; }
function buildIe(root) {
  const g = M.ie = room(root, 0xcdd49c, 0xf6e6c4, 0x9a6b42), st = g.st; for (let i = 0; i < 4; i++) part(st, G.box(9, 0.006, 0.05), 0x5f8a4a, { p: [0, 0.003, -1.4 + i * 1.2], line: 0 });
  // しょうじ
  for (const s of [-1, 1]) { part(st, G.box(0.86, 1.95, 0.05), WHITE, { p: [s * 0.43 + 0.95, 1.05, -2.6] }); for (let i = 0; i < 4; i++) part(st, G.box(0.86, 0.03, 0.06), WOOD, { p: [s * 0.43 + 0.95, 0.5 + i * 0.42, -2.59], line: 0 }); for (let i = -1; i <= 1; i++) part(st, G.box(0.03, 1.95, 0.06), WOOD, { p: [s * 0.43 + 0.95 + i * 0.26, 1.05, -2.59], line: 0 }); }
  part(st, G.box(9, 0.14, 0.1), 0x9a6b42, { p: [0, 2.14, -2.6], line: 0.6 });
  // 着物かけ（ハルの はおり）
  for (const s of [-1, 1]) part(st, G.cyl(0.03, 0.03, 1.75, 8), DARK, { p: [s * 0.62 - 1.0, 0.88, -2.1] }); part(st, G.cyl(0.03, 0.03, 1.5, 8), DARK, { p: [-1.0, 1.72, -2.1], r: [0, 0, PI / 2] }); part(st, G.round(0.62, 0.86, 0.07, 0.04), KON, { p: [-1.0, 1.24, -2.06] }); for (const s of [-1, 1]) { part(st, G.round(0.36, 0.42, 0.07, 0.03), KON, { p: [s * 0.46 - 1.0, 1.46, -2.06] }); part(st, G.sphere(0.045, 10), WHITE, { p: [s * 0.17 - 1.0, 1.5, -2.01], s: [1, 1, 0.3], line: 0 }); } part(st, G.box(0.05, 0.86, 0.075), WHITE, { p: [-1.0, 1.24, -2.055], line: 0.5 });
  part(st, G.box(9, 0.12, 0.1), 0x9a6b42, { p: [0, 3.02, -2.6], line: 0.6 }); for (let i = -9; i <= 9; i++) if (Math.abs(i) > 1) part(st, G.box(0.05, 0.76, 0.05), WOOD, { p: [i * 0.27, 2.58, -2.6], line: 0.5 }); for (const x of [-1.35, 1.35]) part(st, G.cyl(0.26, 0.26, 0.04, 24), KIN, { p: [x, 2.58, -2.58], r: [PI / 2, 0, 0] });
  part(st, G.cyl(0.012, 0.012, 3, 6), DARK, { p: [0, 5.0, -1.2], line: 0.4 }); part(st, G.lathe([[0.02, 0.34], [0.2, 0.3], [0.44, 0.06], [0.46, 0], [0, 0.02]], 24), 0xfff1c4, { p: [0, 3.35, -1.2] }); part(st, G.cyl(0.47, 0.47, 0.04, 24), DARK, { p: [0, 3.36, -1.2] });
  bake(st); M.cal = board(g, 0.72, 0.72, canvasTex(360, 360, (c, w, h) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0322c'; c.fillRect(0, 0, w, 86); c.fillStyle = '#fff'; c.font = '900 58px "Dela",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('11月', w / 2, 46); c.font = '900 30px "Zen",sans-serif'; for (let i = 0; i < 30; i++) { const x = 34 + (i % 7) * 48, y = 118 + (i / 7 | 0) * 52; if (i === 14) { c.fillStyle = '#e0322c'; c.beginPath(); c.arc(x, y - 1, 24, 0, 7); c.fill(); c.fillStyle = '#fff'; } else c.fillStyle = i % 7 ? '#1a1410' : '#e0322c'; c.fillText(i + 1, x, y); } }), [0.0, 2.58, -2.5], null, WOOD);
}
/** 写真館の背景紙。hole:やぶれた形 */
const paperTex = () => M.papT ??= canvasTex(300, 340, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fd4ee'); g.addColorStop(1, '#f6f4d8'); c.fillStyle = '#a9ddec'; c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#e0322c'; c.beginPath(); c.arc(216, 74, 36, 0, 7); c.fill(); c.fillStyle = '#5b86c4'; c.beginPath(); c.moveTo(10, 250); c.lineTo(110, 100); c.lineTo(150, 100); c.lineTo(290, 250); c.fill(); c.fillStyle = '#fffdf6'; c.beginPath(); c.moveTo(84, 140); c.lineTo(110, 100); c.lineTo(150, 100); c.lineTo(188, 140); c.lineTo(160, 130); c.lineTo(136, 150); c.lineTo(112, 130); c.fill(); c.fillStyle = '#4f9a50'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(20 + i * 54, 262 + (i % 2) * 12, 46, 20, 0, 0, 7); c.fill(); } });
export function haikei(w = 2.5, h = 2.7) {
  const g = group(null); g.whole = card(g, w, h, paperTex(), [0, h / 2, 0]); g.torn = group(g); const m = flat(0xffffff, { map: paperTex(), side: THREE.DoubleSide });
  // 穴の形：外わくだけの紙 ＋ めくれた ぎざぎざ
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); const q = new THREE.Path(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = i % 2 ? 1 : 0.74; q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.62 * r, 1.05 + Math.sin(a) * 1.02 * r); } s.holes.push(q); const geo = new THREE.ShapeGeometry(s), uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h); g.torn.add(new THREE.Mesh(geo, m));
  g.torn.add(mk(o => { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; part(o, G.cone(0.13, 0.34, 3), WHITE, { p: [Math.cos(a) * 0.66, 1.05 + Math.sin(a) * 1.05, 0.13], r: [0.9 * Math.sin(a), -0.9 * Math.cos(a), a - PI / 2], s: [1, 1, 0.12], line: 0.7 }); } })); g.add(mk(o => part(o, G.cyl(0.06, 0.06, w + 0.3, 12), 0x8a8f9c, { p: [0, h + 0.03, 0], r: [0, 0, PI / 2] }))); g.tear = b => { g.whole.visible = !b; g.torn.visible = b; }; g.tear(false); return g;
}
function buildKan(root) {
  const g = M.kan = room(root, 0xb9a58c, 0xe9dcf0, 0x8a7a9a), st = g.st; part(st, G.box(2.5, 0.012, 3.2), 0xd8e8d0, { p: [0, 0.006, -0.1], line: 0 });
  for (const s of [-1, 1]) { part(st, G.cyl(0.025, 0.025, 2.2, 8), INK, { p: [s * 1.62, 1.1, -0.9] }); part(st, G.dome(0.42, 20, 0.5), WHITE, { p: [s * 1.6, 2.2, -0.9], r: [1.2, 0, s * 0.5], s: [1, 0.55, 1] }); part(st, G.sphere(0.09, 10), KIN, { p: [s * 1.5, 2.18, -0.68] }); }
  part(st, G.round(0.5, 0.4, 0.5, 0.06), 0xe86a6a, { p: [2.2, 0.2, -1.6] }); bake(st); board(g, 1.5, 0.3, text('写真館 はい、ポーズ', 750, 150, '#5a3f7a', '#fff4d8', 66), [0, 2.98, -2.58], null, KIN);
  M.back = haikei(); M.back.position.set(0, 0, -1.7); g.add(M.back);
}
function buildDen(root) {
  const g = M.den = room(root, 0xb8824c, 0xf4ead2, 0x7a4a2a), st = g.st; for (let i = 0; i < 9; i++) part(st, G.box(0.02, 0.006, 9), 0x8f6034, { p: [-2.4 + i * 0.6, 0.003, 0.5], line: 0 });
  part(st, G.box(4.6, 0.62, 0.05), 0x6a3f9a, { p: [0, 2.72, -2.3] }); for (const x of [-1.5, -0.5, 0.5, 1.5]) part(st, G.cyl(0.17, 0.17, 0.03, 20), WHITE, { p: [x, 2.7, -2.27], r: [PI / 2, 0, 0], line: 0.4 }); for (const s of [-1, 1]) part(st, G.cyl(0.1, 0.1, 5, 14), AKA, { p: [s * 1.85, 2.5, -2.2] });
  part(st, G.box(2.2, 0.62, 0.6), 0xd8a468, { p: [0, 0.31, -2.3] }); part(st, G.box(1.2, 0.3, 0.4), 0xd8a468, { p: [0, 0.77, -2.36] }); part(st, G.cyl(0.3, 0.3, 0.05, 28), KIN, { p: [0, 1.36, -2.4], r: [PI / 2, 0, 0] }); part(st, G.cyl(0.24, 0.24, 0.06, 28), 0xdff4f8, { p: [0, 1.36, -2.385], r: [PI / 2, 0, 0], line: 0.5 });
  for (const s of [-1, 1]) { part(st, G.cyl(0.07, 0.05, 0.22, 12), WHITE, { p: [s * 0.8, 0.73, -2.2] }); for (let i = 0; i < 5; i++) part(st, G.sphere(0.12, 9), i % 2 ? 0x3f7d4a : 0x5a9a58, { p: [s * 0.8 + (i % 3 - 1) * 0.1, 0.98 + i * 0.1, -2.2], s: [1.2, 0.7, 0.7], line: 0.7 }); }
  part(st, G.box(2.9, 0.012, 2.2), 0xc8393a, { p: [0, 0.006, 0.3], line: 0 }); bake(st);
}
function people(root) { M.names = Object.keys(LOOKS); M.names.forEach(k => { M[k] = addDoll(P.doll(LOOKS[k]), root); M[k].root.visible = false; M[k].s0 = SCALE[k] ?? LOOKS[k].scale ?? 1; if (SCALE[k]) M[k].neck.scale.setScalar(1.24); }); M.kan0 = mine.kan; M.kan0.s0 = M.kan0.base; root.add(M.kan0.root); M.all = [...M.names.map(k => M[k]), M.kan0]; }
/** 神社の入れ物の出し入れ。どちらの場所にいるかで、位置を合わせる */
M.toggle = (k, v) => { M.flag[k] = v; const n = OUT.find(q => M.flag[q]); M.yard.visible = !!n; if (n) M.yard.position.set(...NUDGE[n]); };
export function build(root) {
  const keep = { ...H }; M.flag = {}; M.yard = group(root); J.build(M.yard); mine = { ...H }; mine.shown = () => false; Object.assign(H, mine); if (keep.root) other = keep;
  H.sun.visible = H.fire.visible = false; H.cast.forEach(d => { d.root.visible = false; }); H.root.children.forEach(o => { if (o.material?.map && Math.abs(Math.abs(o.position.x) - 2.7) < 0.05 && Math.abs(o.position.y - 2.1) < 0.01) o.visible = false; }); // 日の出と「初詣」の のぼりは、使わない
  const y = M.yard; for (const [x, z, a, b] of [[-2.7, 0.8, '#27407f', '#fffdf6'], [2.7, 0.8, '#fffdf6', '#e0322c'], [-2.7, -1.4, '#fffdf6', '#e0322c'], [2.7, -1.4, '#27407f', '#fffdf6']]) card(y, 0.58, 2.3, text('七\n五\n三', 145, 575, a, b, 120), [x + 0.02, 2.1, z + 0.012]).material.side = THREE.DoubleSide;
  y.add(mk(g => { for (const s of [-1, 1]) { part(g, G.cyl(0.4, 0.4, 1.66, 24), WHITE, { p: [s * 2.8, 0.83, 3.7] }); for (let i = 0; i < 5; i++) part(g, G.torus(0.4, 0.05, 6.3, 26), AKA, { p: [s * 2.8, 0.18 + i * 0.32, 3.7], r: [PI / 2 + 0.3, 0, 0], line: 0 }); part(g, G.dome(0.4, 24, 0.5), WHITE, { p: [s * 2.8, 1.66, 3.7], s: [1, 0.5, 1] }); } for (const [x, z, c] of [[-4.2, 0.8, 0xe8642c], [4.4, -0.4, 0xf0a52c], [-4.6, -4.2, 0xf0a52c], [4.7, -5.4, 0xe8642c]]) { part(g, G.cyl(0.13, 0.2, 2, 8), 0x7a5236, { p: [x, 1, z] }); for (let i = 0; i < 6; i++) part(g, G.sphere(0.75, 12), i % 2 ? c : 0xd8452c, { p: [x + Math.cos(i * 1.05) * 0.6, 2.5 + (i % 3) * 0.5, z + Math.sin(i * 1.05) * 0.5] }); } })); // 門松の所は 大きな千歳あめに。もみじ
  buildIe(root); buildKan(root); buildDen(root); people(root); [...H.mobs, ...H.birds, H.hero].forEach(o => { o.visible = false; });
  // 講師の登場に使う 大きな物
  M.fx = group(root); const F = M.F = {}, f = (k, o) => { F[k] = o; o.visible = false; M.fx.add(o); return o; };
  f('bag', thinInk(fukuro(2.55), 2.2)); f('pap', haikei(2.4, 2.6)); f('koma', group(null)).add(H.koma.clone()); F.koma.children[0].position.set(0, 0, 0); F.koma.children[0].rotation.set(0, 0, 0); F.koma.scale.setScalar(1.15); f('ema', emaBig(1)); F.ema.add(mk(g => { for (const s of [-1, 1]) part(g, G.cyl(0.03, 0.03, 3, 8), AKA, { p: [s * 0.5, 2.3, 0] }); })); f('zou', thinInk(zouri(9.5), 7)); f('dai', taiko());
  F.hato = Array.from({ length: 12 }, () => { const b = hato(1); b.visible = false; M.fx.add(b); return b; });
}

// ================================================================ もとにもどす・人をならべる
export const away = () => { gone(...M.all); mine.mobs.forEach(m => { m.visible = false; }); mine.birds.forEach(b => { b.visible = false; }); };
/** いつもの立ち位置 */
export function seat(p) {
  away(); mine.clouds.forEach(c => { c.visible = true; }); const { haru, ane, gikei, baba } = M;
  if (p === 'ie') cast([[ane, -0.95, 0, -0.7, 0.4, 'calm'], [baba, 0.98, 0, -0.7, -0.4, 'calm'], [haru, 0.02, 0, -0.45, 0, 'happy']]);
  if (p === 'kan') cast([[ane, -0.72, 0, -1.0, 0.15], [gikei, 0.74, 0, -1.0, -0.15, 'happy'], [haru, 0, 0, -0.75, 0, 'happy']]);
  if (p === 'den') cast([[M.kan0, 0.0, 0, -1.55, 0], [haru, -0.02, 0, -0.35, 0, 'happy'], [ane, -1.05, 0, -0.65, 0.5], [gikei, 1.08, 0, -0.65, -0.5]]);
  if (OUT.includes(p)) { cast([[haru, 0.0, 0, -0.2, 0, 'happy'], [ane, -1.0, 0, -0.75, 0.35], [p === 'torii' ? gikei : baba, 1.02, 0, -0.75, -0.35]]); mine.mobs.forEach((m, i) => { const a = [[-1.9, -5.2, 2.7], [1.5, -6.4, 3.3], [-1.45, -5.0, 2.9], [0.75, -7.4, PI], [2.4, -5.6, 3.4]][i]; m.visible = !!a; m.scale.setScalar(m.k); if (a) { m.position.set(a[0], 0, a[1]); m.rotation.set(0, a[2], 0); } }); mine.birds.forEach((b, i) => { b.visible = i < 3; b.position.set([-1.5, 1.6, 1.95][i] ?? 0, 0, [0.7, 0.5, 0.1][i] ?? 0); b.rotation.set(0, i * 2 + 0.6, 0); b.scale.setScalar(1.1); }); placeBirds(p); }
}
/** 参列の人とハトは 神社の入れ物の中にいるので、ずれを もどす */
const placeBirds = p => { const n = NUDGE[p]; [...mine.mobs, ...mine.birds].forEach(o => { o.position.z -= n[2]; }); };
/** 参拝の人 i を (x,z) に。場所のずれは ここで直す */
export const mob = (i, x, z, ry = 0, y = 0, s = 1) => { const m = mine.mobs[i]; m.visible = true; m.position.set(x, y, z - (NUDGE[OUT.find(q => M.flag[q])]?.[2] ?? 0)); m.rotation.set(0, ry, 0); m.scale.setScalar(m.k * s); return m; };
export function reset(p) {
  unpaint(); const F = M.F; for (const k in F) if (k !== 'hato') { F[k].visible = false; F[k].rotation.set(0, 0, 0); F[k].position.set(0, 0, 0); } F.hato.forEach(b => { b.visible = false; b.rotation.set(0, 0, 0); b.scale.setScalar(1.55); }); F.pap.scale.set(1, 1, 1); F.pap.tear(false); F.bag.scale.setScalar(2.55); M.back.tear(false); M.back.visible = M.cal.visible = true; M.all.forEach(d => { d.root.rotation.set(0, 0, 0); d.neck.position.y = 0.6; }); H.koma.visible = true; seat(p);
}

// ================================================================ 講師の登場（どの場所のまん中も (0,0,0) なので、いくつかの場所で使える）
const sen = () => C.sen, HIDDEN = { hide: 1, lx: 0, rx: 0, lz: 0, rz: 0, le: 0, re: 0 }, LAND = [0, 0, 0.75], see = (p, l, s = 0.3) => { glide(p, l, s).catch(() => {}); }, back = () => see([0, 1.7, 4.4], [0, 1.25, -0.2], 0.3);
const settle = d => { d.root.scale.setScalar(1); d.root.rotation.set(0, 0, 0); d.rest(); d.set(STAND); d.snappy = 11; pop(d); land(); return d; };
const oh = o => M.all.forEach(d => { if (d.root.visible) { d.look = o; d.mood = 'shock'; } });
/** まん中を あける */
/** 描画をへらす：遠くの人・ハト・雲をかくす（seat でもどる） */
export const thin = () => [...mine.mobs, ...mine.birds, ...mine.clouds].forEach(o => { o.visible = false; });
const part2 = (w = 1.15) => { thin(); M.all.forEach(d => { if (d.root.visible) { const x = d.root.position.x, s = x < -0.01 ? -1 : 1; if (Math.abs(x) < w) d.root.position.x = s * (d === M.haru ? w * 0.86 : w); if (d === M.haru) d.root.position.z = Math.max(d.root.position.z, -0.1); } }); };
// 講師は、子どもには やさしい。帰る前に ひと言
const KIND = ['ハルくんは、満点です', 'ハルくん、すてきな おはかまね', '5さいのほうが、しっかり してます', 'ハルくん、おめでとう', 'ハルくん、水分も とってね']; let kn = 0;
async function kind() { const h = M.haru, d = sen(); if (!h.root.visible) return; const s = h.root.position.x < 0 ? -1 : 1; d.mood = 'happy'; d.point?.(false); d.rest(); d.look = h.head; h.look = d.head; h.mood = 'happy'; jump(h.root, [s * 0.82, 0, 1.15], 0.24, 0.3, [0, -s * 0.6, 0]).catch(() => {}); d.set({ bow: 0.22 }); d.root.rotation.y = s * 0.55; audio.play('twinkle', { volume: 0.5 }); say(d, KIND[kn++ % KIND.length]); await wait(0.95); hush(); d.set({ bow: 0 }); d.root.rotation.y = 0; h.look = null; }
const spot = (at, o) => ({ get place() { const p = placeName(); return at.includes(p) ? p : at[0]; }, in: o.in, out: async () => { await kind(); await o.out(); }, stop: o.stop ?? (() => {}) });
export const SPOTS = {
  // 特大の 千歳あめの袋が 落ちてきて、中から とび出す
  あめの袋: spot(['ie', 'kan', 'den', 'torii', 'sando'], { async in() {
    const b = M.F.bag, d = full([0, 0.05, -0.35], 0.62, [0, 0, 0], HIDDEN); d.root.visible = false; part2(); b.visible = true; b.position.set(0, 5, -0.35); see([0, 1.9, 4.9], [0, 1.65, -0.4]); oh(b); audio.play('slide', { volume: 0.5 }); await tween(0.32, k => { b.position.y = 5 * (1 - k); }, ease.in); audio.play('crash', { volume: 0.5 }); shake(0.9); puff([0, 0.2, 0.3], 8, 1.2); await tween(0.3, k => { b.rotation.z = Math.sin(k * PI * 3) * 0.09 * (1 - k * 0.4); }, ease.lin);
    b.rotation.z = 0; d.root.visible = true; d.set({ lx: -3, rx: -3 }, true); audio.play('boing'); audio.play('fate', { volume: 0.4 }); await tween(0.26, k => { d.root.position.y = 0.05 + k * 2.3; }, ease.out); debris([0, 2.5, 0], 10, 4, [AKA, WHITE, KIN], 0.4); d.snappy = 30; d.set({ lx: -2.6, rx: -2.6, lz: -0.6, rz: 0.6 }); tween(0.4, k => d.root.scale.setScalar(0.62 + k * 0.38)).catch(() => {}); back(); await jump(d.root, LAND, 0.42, 0.5, [PI * 2, 0, 0]); return settle(d);
  }, async out() { const d = sen(), b = M.F.bag; d.stick.visible = false; audio.play('whoosh'); d.set({ ...HIDDEN, lx: -3, rx: -3 }); tween(0.28, k => d.root.scale.setScalar(1 - k * 0.38)).catch(() => {}); await jump(d.root, [0, 2.2, -0.35], 0.28, 0.8); await tween(0.14, k => { d.root.position.y = 2.2 - k * 2.15; }, ease.in); d.root.visible = false; audio.play('bag'); await tween(0.32, k => { b.position.y = k * 5; }, ease.in); b.visible = false; } }),
  // 記念写真の 背景の紙が するすると 下りてきて、そこを つきやぶる
  背景の紙: spot(['kan', 'ie', 'den'], { async in() {
    const own = placeName() === 'kan', b = own ? M.back : M.F.pap, z = own ? -1.7 : -0.9, d = full([0, 0, z - 0.45], 0.98, [0, 0, 0], HIDDEN); d.root.visible = false; part2(1.2); b.visible = true; b.tear(false); if (!own) { b.position.set(0, 0, z); audio.play('slide'); await tween(0.36, k => { b.scale.set(1, 0.03 + 0.97 * k, 1); b.position.y = 2.6 * (1 - k) + 0.02; }, ease.out); } see([0, 1.75, 4.4], [0, 1.35, -0.6]); oh(b); for (let i = 0; i < 3; i++) { audio.play('envelope', { volume: 0.6 }); await tween(0.13, k => { b.position.z = z + Math.sin(k * PI) * 0.07; b.rotation.x = Math.sin(k * PI) * 0.03; }); }
    b.position.z = z; b.rotation.x = 0; d.root.visible = true; d.set({ lx: -1.6, rx: -1.6, lz: -0.3, rz: 0.3, lk: -0.9, rk: 0.5 }, true); b.tear(true); audio.play('fusumaBang'); audio.play('envelope'); audio.play('fate', { volume: 0.4 }); shake(1.1); flash('#fff', 0.5); debris([0, 1.3, z + 0.3], 12, 4, [WHITE, MIZU, 0x5b86c4], 0.5); back(); await jump(d.root, LAND, 0.36, 0.45); return settle(d);
  }, async out() { const d = sen(), own = placeName() === 'kan', b = own ? M.back : M.F.pap, z = own ? -1.7 : -0.9; d.stick.visible = false; d.set(HIDDEN); audio.play('whoosh'); await jump(d.root, [0, 0, z - 0.4], 0.3, 0.4, [0, PI, 0]); d.root.visible = false; b.tear(false); audio.play('envelope'); if (!own) { audio.play('slide'); await tween(0.25, k => { b.scale.set(1, 1 - 0.97 * k, 1); b.position.y = 2.6 * k + 0.02; }); b.visible = false; } }, stop() { M.F.pap.visible = false; } }),
  // こま犬の 背中にのって、とびはねて来る
  こま犬: spot(OUT, { async in() {
    const k0 = M.F.koma, d = full([3, 0.9, -0.2], 0.85, [0, -PI / 2, 0], { ...HIDDEN, lk: -1.3, rk: -1.3, lx: -1.3, rx: -1.3 }), at = (x, y, a) => { k0.position.set(x, y, 0.4); k0.rotation.set(0, -PI / 2 + 0.35, 0); k0.children[0].rotation.x = a; d.root.position.set(x + 0.28, y + 0.12, 0.28); d.root.rotation.set(0, -PI / 2 + 0.35, 0); }; part2(1.25); if (placeName() === 'sando') H.koma.visible = false; k0.visible = true; at(3, 0, 0); see([0, 1.8, 4.8], [0, 1.4, -0.2]); oh(d.head); for (let i = 0; i < 4; i++) { audio.play('boing', { volume: 0.5 }); await tween(0.2, k => at(3 - (i + k) * 0.75, Math.sin(k * PI) * 0.5, Math.cos(k * PI) * -0.22), ease.lin); audio.play('step'); shake(0.5); puff([3 - (i + 1) * 0.75, 0.1, 0.3], 4, 0.6); }
    audio.play('fate', { volume: 0.4 }); d.set({ lk: 0, rk: 0, lx: -2.7, rx: -2.7 }); tween(0.35, k => { k0.position.z = 0.4 - k * 1.15; }).catch(() => {}); back(); await jump(d.root, LAND, 0.36, 0.7, [0, PI * 2, 0]); return settle(d);
  }, async out() { const d = sen(), k0 = M.F.koma; d.stick.visible = false; audio.play('whoosh'); d.set({ ...HIDDEN, lk: -1.3, rk: -1.3, lx: -1.3, rx: -1.3 }); await jump(d.root, [0.1, 0.12, -0.85], 0.26, 1.0, [0, PI / 2, 0]); k0.rotation.y = PI / 2; await tween(0.55, k => { const y = Math.abs(Math.sin(k * PI * 3)) * 0.4; k0.position.set(k * 3.6, y, -0.75); d.root.position.set(k * 3.6 - 0.2, y + 0.12, -0.8); }, ease.lin); d.root.visible = k0.visible = false; H.koma.visible = true; }, stop() { M.F.koma.visible = false; H.koma.visible = true; } }),
  // 大きな 絵馬が 下りてきて、くるりと 回ると、うらに はりついている
  絵馬: spot(['den', 'torii', 'sando', 'ie'], { async in() {
    const e = M.F.ema, Z = -0.2, d = full([0, 0, 0], 0.86, [0, 0, 0], { ...HIDDEN, lz: -1.25, rz: 1.25, le: -0.1, re: -0.1 }); d.root.visible = false; part2(1.3); e.visible = true; e.rotation.set(0, 0, 0); see([0, 1.8, 4.7], [0, 1.45, -0.3]); oh(e); audio.play('slide', { volume: 0.6 }); await tween(0.36, k => { e.position.set(0, 4.4 - k * 3.2, Z); }, ease.out); audio.play('chopsticks'); await wait(0.12); d.root.visible = true; const stick = a => { e.rotation.y = a; const s = Math.sin(a), c = Math.cos(a); d.root.position.set(-s * 0.24, e.position.y - 0.68, Z - c * 0.24); d.root.rotation.set(0, a + PI, 0); };
    audio.play('whoosh', { length: 0.5 }); await tween(0.55, k => stick(k * PI * 3), ease.out); audio.play('step'); audio.play('fate', { volume: 0.4 }); shake(0.6); d.look = view.pos; d.mood = 'glare'; await wait(0.18); audio.play('boing'); back(); await jump(d.root, LAND, 0.3, 0.45, [0, PI * 4, 0]); return settle(d);
  }, async out() { const d = sen(), e = M.F.ema; d.stick.visible = false; d.set({ ...HIDDEN, lz: -1.25, rz: 1.25 }); audio.play('whoosh'); await jump(d.root, [0, 0.52, 0.04], 0.24, 0.5); d.root.scale.setScalar(0.86); await tween(0.4, k => { const a = PI * 3 + k * PI; e.rotation.y = a; d.root.position.set(-Math.sin(a) * 0.24, e.position.y - 0.68, -0.2 - Math.cos(a) * 0.24); d.root.rotation.y = a + PI; e.position.y = 1.2 + k * k * 3.4; }, ease.lin); d.root.visible = e.visible = false; }, stop() { M.F.ema.visible = false; } }),
  // 全身 ハトまみれの人が 歩いて来て、いっせいに 飛び立つと、講師
  ハトの群れ: spot(OUT, { async in() {
    const B = M.F.hato, d = full([-2.6, 0, 0.1], 1, [0, PI / 2 - 0.5, 0], { ...HIDDEN, lz: -0.9, rz: 0.9, lx: 0, rx: 0 }); d.mood = 'calm'; part2(1.2); gone(M.gikei, M.baba); const S = B.map((_, i) => { const a = i * 2.4, y = 0.3 + (i % 7) * 0.24, r = y > 1.35 ? 0.24 : 0.31; return [Math.cos(a) * r, y, Math.sin(a) * r, a]; }); S[10] = [-0.6, 0.98, 0.1, 0]; S[11] = [0.6, 0.98, 0.1, 0]; S[9] = [0, 1.74, 0, 0]; S[8] = [0.02, 1.02, 0.34, PI / 2]; S[7] = [-0.02, 0.5, 0.34, PI / 2]; let t = 0; const put2 = () => B.forEach((b, i) => { const [x, y, z, a] = S[i], p = d.root.position, r = d.root.rotation.y; b.visible = true; b.position.set(p.x + x * Math.cos(r) + z * Math.sin(r), p.y + y + Math.sin(t * 14 + i) * 0.015, p.z - x * Math.sin(r) + z * Math.cos(r)); b.rotation.set(0, PI / 2 - a + r + Math.sin(t * 9 + i) * 0.3, 0); }); put2(); see([0, 1.75, 4.6], [0, 1.25, 0]); oh(d.head); for (let i = 0; i < 4; i++) audio.play('step', { delay: i * 0.19 }); await tween(0.78, k => { t = k; d.root.position.x = -2.6 + k * 2.6; d.root.position.y = Math.abs(Math.sin(k * PI * 4)) * 0.07; d.set({ lk: Math.sin(k * 12.6) * 0.5, rk: -Math.sin(k * 12.6) * 0.5 }); put2(); }, ease.lin); d.root.rotation.y = 0; put2(); await wait(0.15);
    audio.play('fusumaBang', { volume: 0.7 }); audio.play('whoosh'); audio.play('fate', { volume: 0.4 }); shake(1); puff([0, 1, 0.4], 5, 1.2); const P0 = B.map(b => b.position.clone()); tween(0.75, k => B.forEach((b, i) => { const a = i * 2.4; b.position.set(P0[i].x + Math.cos(a) * k * 3.4, P0[i].y + k * (2.2 + i % 4), P0[i].z - k * 2.5 + Math.sin(a) * k); b.rotation.set(-0.6, -a + PI / 2, Math.sin(k * 40 + i) * 0.7); }), ease.in).then(() => B.forEach(b => { b.visible = false; }), () => {}); back(); d.snappy = 30; await jump(d.root, LAND, 0.24, 0.3, [0, 0, 0]); return settle(d);
  }, async out() { const d = sen(), B = M.F.hato; d.stick.visible = false; d.set({ lx: -2.9, rx: -2.9, lk: 0.3, rk: -0.2 }); audio.play('whoosh'); audio.play('fusumaBang', { volume: 0.4 }); const at = y => B.forEach((b, i) => { b.visible = true; const a = i * 0.785; b.position.set(Math.cos(a) * (0.35 + (i % 2) * 0.22), y + 1.75 + (i % 3) * 0.13, 0.75 + Math.sin(a) * 0.35); b.rotation.set(0, a, Math.sin(y * 20 + i) * 0.7); }); await tween(0.2, k => at(1.6 - k * 1.6)); await tween(0.5, k => { d.root.position.y = k * 4.2; at(k * 4.2); }, ease.in); d.root.visible = false; B.forEach(b => { b.visible = false; }); }, stop() { M.F.hato.forEach(b => { b.visible = false; }); } }),
  // 特大の ぞうりに のって、すべって来る
  特大ぞうり: spot(['torii', 'ie', 'kan', 'den', 'sando'], { async in() {
    const z = M.F.zou, d = full([-3.2, 0.62, -0.5], 0.92, [0, PI / 2, 0], { ...HIDDEN, lz: -1.3, rz: 1.3, lk: -0.4, rk: 0.4 }); part2(1.25); z.visible = true; const at = (x, y, a) => { z.position.set(x, y, 0.0); z.rotation.set(0, PI / 2, 0); z.rotation.order = 'YXZ'; z.rotation.x = -a; d.root.position.set(x - 0.1, y + 0.55, 0.0); }; at(-3.4, 0, 0); see([0, 1.8, 4.8], [0, 1.4, -0.2]); oh(d.head); audio.play('slide'); audio.play('whoosh'); await tween(0.6, k => { at(-3.4 + k * 3.4, Math.sin(k * PI) * 0.4, Math.cos(k * PI) * 0.22); d.root.rotation.z = Math.sin(k * 14) * 0.12; }, ease.out); audio.play('step'); shake(0.9); puff([0.9, 0.2, 0.2], 9, 1.1); d.root.rotation.z = 0;
    await tween(0.12, k => { z.rotation.x = Math.sin(k * PI) * 0.12; }); audio.play('fate', { volume: 0.4 }); d.set({ lk: 0, rk: 0, lx: -2.7, rx: -2.7 }); back(); jump(z, [0, 0, -1.0], 0.3, 0.1, [0, PI / 2, 0]).catch(() => {}); await jump(d.root, LAND, 0.34, 0.7, [0, PI * 2, 0]); return settle(d);
  }, async out() { const d = sen(), z = M.F.zou; d.stick.visible = false; d.set({ ...HIDDEN, lz: -1.3, rz: 1.3 }); audio.play('whoosh'); await jump(d.root, [-0.1, 0.55, -1.0], 0.26, 0.6, [0, PI / 2, 0]); audio.play('slide'); await tween(0.42, k => { z.position.x = k * 4.2; d.root.position.x = k * 4.2 - 0.1; }, ease.in); d.root.visible = z.visible = false; }, stop() { M.F.zou.visible = false; } }),
};

// ================================================================ ぶっ飛び
const selfAt = (p, ry = 0, m = 'shock', pose = {}) => { const d = C.self; d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(0, ry, 0); d.root.scale.setScalar(1); d.mood = m; d.look = null; d.rest(); d.set({ bow: 0, lk: 0, rk: 0, tilt: 0, nod: 0, twist: 0, lean: 0, turn: 0, ...pose }, true); d.update(0.001); return d; }, UPP = { lx: -2.8, rx: -2.8, lz: -0.5, rz: 0.5 };
const begin = p => { swapIn(); only(p); reset(p); hush(); lights('day'); };
export const BLASTS = {
  // 特大の 千歳あめを のばした パチンコで、空へ
  async あめパチンコ() {
    begin('torii'); away(); const s = C.sen, h = M.haru, fx = group(M.fx), poles = [-1, 1].map(k => { const a = ame(2.3, 0.11); a.position.set(k * 1.25, 1.15, -0.6); fx.add(a); return a; }), band = [-1, 1].map(() => { const b = part(fx, G.cyl(0.075, 0.075, 1, 10), WHITE); const r = part(b, G.cyl(0.078, 0.078, 0.22, 10), AKA, { line: 0 }); r.position.y = 0.2; return b; }); void poles;
    const A = new V3(), B = new V3(), up = new V3(0, 1, 0), d = selfAt([0, 0.25, -0.5], 0, 'shock', { lx: 0, rx: 0, lz: -1.2, rz: 1.2 }); d.look = view.pos; const tie = () => band.forEach((b, i) => { const k = i ? 1 : -1; A.set(k * 1.25, 1.75, -0.6); B.set(d.root.position.x + k * 0.22, d.root.position.y + 0.95, d.root.position.z); b.position.copy(A).add(B).multiplyScalar(0.5); const l = A.distanceTo(B); b.scale.set(Math.max(0.35, 1.2 - l * 0.22), l, Math.max(0.35, 1.2 - l * 0.22)); b.quaternion.setFromUnitVectors(up, A.sub(B).normalize()); }); tie();
    full([0.8, 0, 0.0], 1, [0, -1.0, 0], { ...HIDDEN, lx: -1.4, rx: -1.4, le: -0.1, re: -0.1 }); s.mood = 'angry'; s.look = d.head; put(h, -1.05, 0, 0.9, 0.9, 'happy', { lx: -2.6, rx: -2.6 }); h.look = d.head; cut([0, 1.9, 5.6], [0, 1.45, -0.6]); audio.bgm('doom'); say(h, 'あめって、のびるんだよね！'); await wait(1.0); hush();
    try {
      const Z = [0.35, 1.1, 1.9]; for (let i = 0; i < 3; i++) { audio.play('slide', { volume: 0.5 + i * 0.2 }); const z0 = d.root.position.z; await tween(0.38, k => { d.root.position.z = z0 + (Z[i] - z0) * k; d.root.position.y = 0.25 + Math.sin(k * PI) * 0.05; s.root.position.set(0.8, 0, d.root.position.z * 0.75 + 0.35); d.root.scale.set(1 - (i + k) * 0.05, 1 + (i + k) * 0.09, 1); tie(); shake(0.1 + i * 0.15); }); if (i === 0) say(d, 'のびすぎ、のびすぎ！'); if (i === 1) say(s, 'せいちょうを、いのります！'); await wait(i === 2 ? 0.2 : 0.42); }
      hush(); audio.play('launch'); audio.play('boing'); shake(1.6); flash('#fff', 0.8); s.set({ lx: -2.6, rx: -2.6 }); await tween(0.16, k => { d.root.position.set(0, 0.25 + k * 0.9, 1.9 - k * 3.4); d.root.scale.set(1, 1.27 - k * 0.27, 1); tie(); }, ease.in); band.forEach(b => { b.visible = false; }); h.set(UPP); puff([0, 1.4, -1.2], 9, 1.6); await flyStar([0, 1.6, -1.6], [2.4, 13.5, -14], { arc: 2.5, sec: 2.2, big: 2.0 });
    } finally { fx.removeFromParent(); s.root.visible = false; away(); }
  },
  // 大だいこの 上で、ドン・ドン・カッ と打ち上げられる
  async 大だいこ() {
    begin('den'); away(); const t = M.F.dai, s = C.sen, h = M.haru, fx = group(M.fx), bachi = group(fx); part(bachi, G.cyl(0.07, 0.07, 1.5, 12), 0xe0b27a, { p: [0, 0.75, 0] }); part(bachi, G.sphere(0.13, 14), AKA, { p: [0, 1.5, 0] }); t.visible = true; t.position.set(0, 0, -0.3); const d = selfAt([0, 0.82, -0.3], 0, 'shock', UPP); d.look = view.pos; full([1.35, 0, 0.0], 1, [0, -1.1, 0], HIDDEN); s.mood = 'angry'; s.snappy = 30; put(h, -1.32, 0, 0.15, 0.9, 'happy'); h.look = d.head; put(M.kan0, -0.75, 0, -1.75, 0.3, 'shock'); M.kan0.look = d.head; cut([0, 2.0, 4.9], [0, 1.6, -0.4]);
    const swing = a => { bachi.position.set(1.12, 0.98, 0.12); bachi.rotation.set(0, 0, 0.35 + a); s.set({ lx: -1.2 - (1 - a) * 0.9, rx: -1.2 - (1 - a) * 0.9, le: -0.3, re: -0.3, bow: a * 0.25 }, true); }; swing(0); audio.bgm('doom'); say(h, 'たいこ、たたいて いいって！'); await wait(1.0); hush();
    try {
      const Y = [1.0, 1.7]; for (let i = 0; i < 2; i++) { await tween(0.16, k => swing(k * 1.22), ease.in); audio.play('step'); audio.play('crash', { volume: 0.4 }); audio.play('boing'); shake(0.9 + i * 0.3); puff([0, 0.95, 0.4], 7, 1); say(s, i ? 'ドドン！' : 'ドン！'); t.scale.set(1.06, 0.9, 1.06); tween(0.25, k => t.scale.set(1.06 - k * 0.06, 0.9 + k * 0.1, 1.06 - k * 0.06), ease.back).catch(() => {}); await tween(0.62 + i * 0.12, k => { d.root.position.y = 0.82 + Math.sin(k * PI) * Y[i]; d.root.rotation.set(k * PI * 2 * (i + 1), 0, 0); swing(Math.max(0, 1.22 - k * 3)); }, ease.lin); d.root.scale.set(1.15, 0.7, 1.15); await wait(0.1); d.root.scale.setScalar(1); if (!i) say(h, 'もう いっかい！'); }
      hush(); await tween(0.4, k => { swing(-k * 0.5); s.root.scale.setScalar(1 + k * 0.12); }); say(s, 'せーのっ！'); await wait(0.45); hush(); await tween(0.12, k => swing(-0.5 + k * 1.72), ease.in); audio.play('crash'); audio.play('launch'); shake(1.7); flash('#fff', 0.9); await tween(0.3, k => { d.root.position.y = 0.82 + k * 3.8; d.root.rotation.x = k * 9; }, ease.out); await wait(0.25); h.set(UPP); await splat([0, 3.8, -0.3]);
    } finally { fx.removeFromParent(); t.visible = false; t.scale.setScalar(1); s.root.visible = false; away(); }
  },
};
