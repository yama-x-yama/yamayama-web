// 義実家。居間・玄関・外観の3つの場所を作る。動かない物は bake で1つにまとめる
import { THREE, G, part, group, flat, toon, bake, canvasTex } from './toon.js';

const WOOD = 0x9a5b32, DARK = 0x5f3820, WALL = 0xe2cf9b, LIGHTWOOD = 0xc98a52;

function tatamiTex() {
  return canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#b9c27a'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { c.fillStyle = y % 8 ? '#aeb86e' : '#c2ca86'; c.fillRect(0, y, w, 2); }
    c.fillStyle = '#2f5a44'; c.fillRect(0, 0, 13, h); c.fillRect(w - 13, 0, 13, h);
    c.fillStyle = '#d3b354'; for (let y = 10; y < h; y += 26) { c.fillRect(4, y, 5, 9); c.fillRect(w - 9, y, 5, 9); }
    c.strokeStyle = '#1a1410'; c.lineWidth = 3; c.strokeRect(0, 0, w, h);
  });
}
function woodTex(base, line, planks = 4) {
  return canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    c.strokeStyle = line; c.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const y = i * h / 26 + 4; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x * 0.02 + i * 2.1) * 3); c.globalAlpha = 0.35; c.stroke(); }
    c.globalAlpha = 1; c.strokeStyle = '#1a1410'; c.lineWidth = 3;
    for (let i = 1; i < planks; i++) { c.beginPath(); c.moveTo(0, i * h / planks); c.lineTo(w, i * h / planks); c.stroke(); }
  });
}
const fujiTex = () => canvasTex(256, 512, (c, w, h) => {
  c.fillStyle = '#f7f1df'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#e8573d'; c.beginPath(); c.arc(178, 130, 34, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = '#1a1410'; c.stroke();
  c.fillStyle = '#4f7fae'; c.beginPath(); c.moveTo(10, 360); c.lineTo(106, 190); c.lineTo(146, 190); c.lineTo(246, 360); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(106, 190); c.lineTo(146, 190); c.lineTo(172, 236); c.lineTo(146, 224); c.lineTo(128, 244); c.lineTo(106, 224); c.lineTo(80, 236); c.fill(); c.stroke();
  c.fillStyle = '#3f7d56'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(30 + i * 40, 380, 30, 0, 7); c.fill(); }
});

// 障子1枚。r.shoji[0]＝ふつう、r.shoji[1]＝人の形に破れたあと
function shojiPanel(g, r, z) {
  const tex = torn => canvasTex(260, 300, (c, w, h) => {
    c.fillStyle = '#fff6df'; c.fillRect(0, 0, w, h); c.fillStyle = '#5f3820'; c.strokeStyle = '#1a1410'; c.lineWidth = 2;
    for (let k = -2; k <= 2; k++) for (const q of [[w / 2 + k * 60 - 4, 0, 8, h], [0, h / 2 + k * 66 - 4, w, 8]]) { c.fillRect(...q); c.strokeRect(...q); }
    if (!torn) return;
    const man = () => { c.beginPath(); for (const [x, y, a, b] of [[130, 40, 25, 24], [130, 92, 48, 46], [130, 184, 60, 74], [60, 124, 46, 22], [200, 118, 46, 22], [100, 262, 26, 46], [160, 262, 26, 46]]) { c.moveTo(x + a, y); for (let i = 1; i <= 18; i++) { const t = i / 18 * 6.283, j = 1 + (i % 2 ? 0.09 : -0.05); c.lineTo(x + Math.cos(t) * a * j, y + Math.sin(t) * b * j); } } };
    c.lineJoin = 'round'; c.lineWidth = 7; man(); c.stroke(); c.globalCompositeOperation = 'destination-out'; man(); c.fill();
  });
  r.shoji = [0, 1].map(i => part(g, new THREE.PlaneGeometry(1.3, 1.5), new THREE.MeshBasicMaterial({ map: tex(i), transparent: !!i, side: THREE.DoubleSide }), { p: [-3.565, 1.45, z], r: [0, Math.PI / 2, 0], line: 0 })); r.shoji[1].visible = false;
}
/** ぽっかりあいた穴（ギザギザのふち） */
function hole(parent, rad, p, rot, color = 0x15100d, rim = 0xe9d9ae) {
  const h = group(parent, p, rot), shape = k => { const s = new THREE.Shape(); for (let i = 0; i <= 22; i++) { const a = i / 22 * 6.283, q = rad * k * (i % 2 ? 1.08 : 0.9); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ShapeGeometry(s); };
  part(h, shape(1.2), flat(0x1a1410), { line: 0 }); part(h, shape(1.14), flat(rim), { p: [0, 0, 0.003], line: 0 }); part(h, shape(1), flat(color), { p: [0, 0, 0.006], line: 0 }); h.visible = false; return h;
}

export function zabuton(color = 0x6a3f8f) {
  const g = group(null);
  part(g, G.round(0.78, 0.78, 0.11, 0.12), color, { p: [0, 0.055, 0], r: [-Math.PI / 2, 0, 0] });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(g, G.sphere(0.035, 8), 0xf2c230, { p: [x * 0.36, 0.06, z * 0.36], line: 0.6 });
  part(g, G.sphere(0.03, 8), 0xf2c230, { p: [0, 0.115, 0], s: [1, 0.5, 1], line: 0.6 });
  return bake(g); // 描画の回数をへらす
}

/** 居間。食卓の中心が原点。床は y=0、家族は奥(-z)に座り、プレイヤーは手前(+z) */
export function living() {
  const g = group(null), r = { g }, st = group(g); // st:動かない物
  // 床（畳は2列×4。ほんとうの並べ方の代わりに縦横をまぜる）
  const tt = tatamiTex();
  const tm = toon(0xffffff, { map: tt });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    const m = part(g, new THREE.PlaneGeometry(1.2, 2.4), tm, { p: [-3 + i * 1.2, 0, -2 + j * 2.4], r: [-Math.PI / 2, 0, 0], line: 0 }); m.receiveShadow = true;
  }
  // 壁・柱・長押
  const back = -2.75;
  part(st, G.box(7.4, 1.0, 0.1), WALL, { p: [0, 2.62, back - 0.06] });
  for (const x of [-3.6, -1.28, 0.62, 3.6]) part(st, G.box(0.13, 3.1, 0.13), DARK, { p: [x, 1.55, back] });
  part(st, G.box(7.3, 0.12, 0.14), DARK, { p: [0, 2.1, back] });
  part(st, G.box(7.3, 0.05, 0.16), DARK, { p: [0, 0.02, back] });
  // 床の間（左）
  part(st, G.box(2.2, 2.2, 0.1), 0xb9a877, { p: [-2.42, 1.1, back - 0.85] });
  part(st, G.box(2.25, 0.16, 0.95), DARK, { p: [-2.42, 0.08, back - 0.38] });
  part(st, G.box(0.1, 2.2, 0.9), WALL, { p: [-3.55, 1.1, back - 0.4] }); part(st, G.box(0.1, 2.2, 0.9), WALL, { p: [-1.28, 1.1, back - 0.45] });
  const scroll = r.scroll = group(g, [-2.45, 1.3, back - 0.76]);
  part(scroll, G.box(0.62, 1.35, 0.02), 0x8a4a3a); part(scroll, new THREE.PlaneGeometry(0.46, 1.0), flat(0xffffff, { map: fujiTex() }), { p: [0, 0.04, 0.015], line: 0 });
  part(scroll, G.cyl(0.03, 0.03, 0.74, 10), 0x3a2418, { p: [0, -0.68, 0], r: [0, 0, Math.PI / 2] });
  // 鏡餅
  const mochi = r.mochi = group(g, [-1.75, 0.16, back - 0.3]);
  part(mochi, G.box(0.34, 0.1, 0.34), LIGHTWOOD, { p: [0, 0.05, 0] });
  part(mochi, G.sphere(0.17), 0xfffdf5, { p: [0, 0.18, 0], s: [1, 0.55, 1] }); part(mochi, G.sphere(0.12), 0xfffdf5, { p: [0, 0.31, 0], s: [1, 0.55, 1] });
  r.mikan = part(mochi, G.sphere(0.065), 0xff9a1f, { p: [0, 0.41, 0], s: [1, 0.85, 1] });
  part(mochi, G.sphere(0.02, 8), 0x3b8f3e, { p: [0.0, 0.465, 0], s: [1.6, 0.6, 1], line: 0.5 });
  part(st, G.box(2.3, 0.06, 0.95), DARK, { p: [-2.42, 2.2, back - 0.42] });
  r.wall = hole(g, 0.43, [-2.45, 1.32, back - 0.79]); // 掛け軸のうらの穴
  // 花びん
  part(st, G.lathe([[0, 0], [0.08, 0], [0.13, 0.12], [0.07, 0.27], [0.055, 0.3], [0.075, 0.34]]), 0x4d8f8b, { p: [-3.05, 0.16, back - 0.35] });
  for (const a of [-0.35, 0, 0.35]) { part(st, G.cap(0.01, 0.4, 6), 0x4b7a3a, { p: [-3.05 + a * 0.35, 0.72, back - 0.35], r: [0, 0, -a], line: 0.5 }); part(st, G.sphere(0.055, 10), 0xe8453c, { p: [-3.05 + a * 0.72, 0.95 - Math.abs(a) * 0.15, back - 0.35] }); }
  // ふすま（中央・2枚。開けると奥の部屋）
  part(st, G.box(1.9, 2.1, 0.06), 0x2b2320, { p: [-0.33, 1.05, back - 1.5] });
  part(st, G.box(2.2, 0.04, 1.5), 0x8a9a58, { p: [-0.33, -0.03, back - 0.8] });
  for (const x of [-1.29, 0.66]) part(st, G.box(0.06, 2.3, 1.6), 0x3a2c26, { p: [x, 1.1, back - 0.86] }); part(st, G.box(2.1, 0.06, 1.6), 0x2b2320, { p: [-0.33, 2.2, back - 0.86] });
  r.fusuma = [-0.8, 0.14].map((x, i) => {
    const f = group(g, [x, 1.04, back - 0.02 - i * 0.05]);
    part(f, G.box(0.94, 2.04, 0.045), 0xf3ead2); part(f, G.cyl(0.055, 0.055, 0.02, 16), 0x2a2422, { p: [i ? -0.34 : 0.34, 0, 0.03], r: [Math.PI / 2, 0, 0], line: 0.6 });
    for (const y of [-1, 1]) part(f, G.box(0.95, 0.05, 0.055), 0x2a2422, { p: [0, y * 1.0, 0], line: 0.4 });
    // 松の絵
    for (let k = 0; k < 3; k++) part(f, G.sphere(0.13, 12), 0x7fa06a, { p: [(i ? -1 : 1) * (0.08 + k * 0.12), -0.42 + k * 0.17, 0.024], s: [1.5, 0.62, 0.08], line: 0.6 });
    return f;
  });
  // 仏壇（右）
  part(st, G.box(1.42, 2.2, 0.06), 0xb9a877, { p: [1.33, 1.05, back - 0.2] });
  const alt = r.altar = group(g, [1.35, 0, back + 0.12]);
  part(alt, G.box(0.86, 0.6, 0.46), 0x3a2018, { p: [0, 0.3, 0] }); part(alt, G.box(0.86, 0.95, 0.4), 0x3a2018, { p: [0, 1.08, -0.03] });
  part(alt, G.box(0.68, 0.76, 0.02), 0xe0aa35, { p: [0, 1.08, 0.18], line: 0.6 });
  for (const s of [-1, 1]) part(alt, G.box(0.36, 0.86, 0.03), 0x4a2a1e, { p: [s * 0.6, 1.08, 0.24], r: [0, s * -0.75, 0] });
  part(alt, G.box(0.16, 0.26, 0.03), 0x2a1712, { p: [0, 1.08, 0.2] });
  r.bell = part(alt, G.dome(0.075, 16, 0.5), 0xf2c230, { p: [0.24, 0.68, 0.14], r: [Math.PI, 0, 0] });
  r.incense = group(alt, [-0.2, 0.62, 0.14]); part(r.incense, G.cyl(0.055, 0.045, 0.08), 0x4d8f8b, { p: [0, 0.03, 0] }); part(r.incense, G.cap(0.006, 0.14, 6), 0x4b7a3a, { p: [0, 0.13, 0], line: 0.4 }); part(r.incense, G.sphere(0.01, 8), 0xff5a2a, { p: [0, 0.21, 0], flat: true, line: 0 });
  // 冷蔵庫と台所の入口（右）
  part(st, G.box(0.08, 2.1, 0.06), DARK, { p: [2.02, 1.05, back] });
  part(st, G.box(1.7, 2.3, 0.06), 0xbfd6cf, { p: [2.82, 1.15, back - 0.85] }); part(st, G.box(0.06, 2.3, 0.9), 0xa9c4bc, { p: [2.02, 1.15, back - 0.45] }); part(st, G.box(1.7, 0.06, 0.9), 0xa9c4bc, { p: [2.82, 2.25, back - 0.45] }); part(st, G.box(0.06, 2.3, 1.3), 0xa9c4bc, { p: [3.62, 1.15, back - 0.3] }); part(st, G.box(1.6, 0.04, 0.9), 0xc7a274, { p: [2.8, 0, back - 0.45] });
  const fr = r.fridge = group(g, [2.55, 0, back - 0.4]);
  part(fr, G.box(0.8, 2.0, 0.05), 0xdfeef0, { p: [0, 1.0, -0.3] }); for (const s of [-1, 1]) part(fr, G.box(0.05, 2.0, 0.6), 0x8fc3c9, { p: [s * 0.38, 1.0, 0] });
  part(fr, G.box(0.76, 0.05, 0.6), 0x8fc3c9, { p: [0, 2.0, 0] }); part(fr, G.box(0.76, 0.05, 0.6), 0x8fc3c9, { p: [0, 0.03, 0] });
  const door = r.fridgeDoor = group(fr, [-0.38, 1.02, 0.31]);
  part(door, G.round(0.78, 1.96, 0.08, 0.06), 0x9ed3d8, { p: [0.38, 0, 0] }); part(door, G.cap(0.02, 0.34, 8), 0xf7f7f2, { p: [0.68, 0.1, 0.07] });
  part(door, G.box(0.12, 0.12, 0.01), 0xffd94a, { p: [0.3, 0.4, 0.05], r: [0, 0, 0.1], line: 0.5 }); part(door, G.box(0.1, 0.14, 0.01), 0xf59ab0, { p: [0.44, 0.33, 0.05], r: [0, 0, -0.12], line: 0.5 });
  // 左の壁：障子と窓
  const L = group(st, [-3.62, 0, 0]);
  part(L, G.box(0.1, 0.7, 6), WALL, { p: [0, 0.35, 0.6] }); part(L, G.box(0.1, 0.9, 6), WALL, { p: [0, 2.65, 0.6] });
  for (let i = 0; i < 4; i++) {
    const z = -1.9 + i * 1.35;
    if (i === 1) { shojiPanel(g, r, z); part(L, G.box(0.1, 1.6, 0.07), DARK, { p: [0.04, 1.45, z - 0.66] }); continue; }
    if (i !== 2) part(g, new THREE.PlaneGeometry(1.3, 1.5), r.paper = r.paper || new THREE.MeshBasicMaterial({ color: 0xfff6df }), { p: [-3.58, 1.45, z], r: [0, Math.PI / 2, 0], line: 0 });
    if (i !== 2) { for (let k = -2; k <= 2; k++) part(L, G.box(0.03, 1.5, 0.028), DARK, { p: [0.06, 1.45, z + k * 0.3], line: 0.3 }); for (let k = -2; k <= 2; k++) part(L, G.box(0.03, 0.028, 1.3), DARK, { p: [0.06, 1.45 + k * 0.33, z], line: 0.3 }); }
    part(L, G.box(0.1, 1.6, 0.07), DARK, { p: [0.04, 1.45, z - 0.66] });
  }
  r.window = new THREE.Vector3(-4.4, 1.3, 0.8); // 講師が外を走る窓
  // 庭
  const gd = r.garden = group(g, [-6.2, 0, 0.8]);
  part(gd, new THREE.PlaneGeometry(9, 6), flat(0x9fdcf2), { p: [-2.4, 2, 0], r: [0, Math.PI / 2, 0], line: 0 }); part(gd, G.box(5, 0.1, 9), 0x8fb65a, { p: [0, 0.2, 0] });
  for (const [z, y, k] of [[-1.2, 1.1, 0.6], [-0.6, 1.5, 0.5], [1.4, 0.9, 0.7]]) part(gd, G.sphere(k, 14), 0x3f7d4a, { p: [-0.4, y, z], s: [1, 0.65, 1.1] });
  // 右の壁
  part(st, G.box(0.1, 3.1, 6), WALL, { p: [3.64, 1.55, 0.6] });
  const cl = group(st, [3.56, 2.0, -0.6], [0, -Math.PI / 2, 0]); part(cl, G.cyl(0.24, 0.24, 0.07, 24), WOOD, { r: [Math.PI / 2, 0, 0] }); part(cl, G.cyl(0.19, 0.19, 0.08, 24), 0xfffdf2, { r: [Math.PI / 2, 0, 0], line: 0.4 });
  // 天井（1枚だけ動く）
  const ct = woodTex('#b98350', '#7d4f2b', 5);
  const cm = toon(0xffffff, { map: ct, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const m = part(g, new THREE.PlaneGeometry(1.5, 1.5), cm, { p: [-3 + i * 1.5, 3.0, -2.1 + j * 1.5], r: [Math.PI / 2, 0, 0], line: 0 });
    if (i === 2 && j === 1) r.ceil = m;
  }
  // 天井裏
  part(g, G.box(1.7, 0.05, 1.7), 0x2a1f1a, { p: [0, 5.4, -0.6], line: 0 }); for (const s of [-1, 1]) { part(g, G.box(0.05, 2.4, 1.7), 0x33261f, { p: [s * 0.8, 4.22, -0.6], line: 0 }); part(g, G.box(1.7, 2.4, 0.05), 0x3b2c24, { p: [0, 4.22, -0.6 + s * 0.8], line: 0 }); }
  // 電灯
  const lamp = r.lamp = group(g, [0.2, 3.0, 0.1]);
  part(lamp, G.cap(0.008, 0.36, 6), 0x2a2422, { p: [0, -0.2, 0], line: 0.4 }); part(lamp, G.cyl(0.14, 0.4, 0.16, 20), 0xf7f0dc, { p: [0, -0.46, 0] }); part(lamp, G.torus(0.22, 0.035), 0xfffbe0, { p: [0, -0.55, 0], r: [Math.PI / 2, 0, 0], flat: true, line: 0.5 });
  // 座卓
  const tb = r.table = group(g);
  const top = part(tb, G.round(2.5, 1.15, 0.08, 0.1), 0xb56a38, { p: [0, 0.44, 0], r: [-Math.PI / 2, 0, 0], line: 1.2 }); top.castShadow = true;
  part(tb, G.box(2.2, 0.09, 0.9), WOOD, { p: [0, 0.36, 0] });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(tb, G.box(0.1, 0.36, 0.1), WOOD, { p: [x * 1.02, 0.18, z * 0.42] });
  r.TABLE_Y = 0.485;
  bake(st);
  return r;
}

export function teacup(parent, p) {
  const g = group(parent, p);
  part(g, G.lathe([[0, 0], [0.032, 0], [0.045, 0.03], [0.047, 0.085], [0.04, 0.085], [0.038, 0.03], [0, 0.02]], 14), 0x4f86a8, { line: 0.8 });
  part(g, G.cyl(0.04, 0.04, 0.004, 14), 0x9fb23f, { p: [0, 0.07, 0], line: 0, flat: true });
  return g;
}
export function giftBag() {
  const g = group(null), r = { g };
  r.bag = group(g);
  part(r.bag, G.box(0.24, 0.26, 0.11), 0xe9dcc0, { p: [0, 0, 0] }); part(r.bag, G.box(0.1, 0.1, 0.004), 0xc93a55, { p: [0, 0.01, 0.057], r: [0, 0, 0.78], line: 0.5 });
  for (const s of [-1, 1]) part(r.bag, G.torus(0.05, 0.006, Math.PI, 12), 0x8a5a34, { p: [0, 0.13, s * 0.05], line: 0.4 });
  r.box = group(g); part(r.box, G.box(0.22, 0.085, 0.16), 0xc93a55); part(r.box, G.box(0.225, 0.088, 0.03), 0xf2c230, { line: 0.3 }); part(r.box, G.box(0.03, 0.09, 0.165), 0xf2c230, { line: 0.3 });
  for (const s of [-1, 1]) part(r.box, G.torus(0.022, 0.008, Math.PI * 2, 10), 0xf2c230, { p: [s * 0.024, 0.055, 0], r: [0.5, 0, 0], s: [1.2, 0.7, 1], line: 0.4 });
  r.box.visible = false;
  return r;
}

/** 玄関（内側）。上がり框が z=0、家族は -z 側に立つ */
export function entrance() {
  const g = group(null), r = { g }, st = group(g);
  part(g, new THREE.PlaneGeometry(4, 3), toon(0x9b9a92), { p: [0, 0, 1.5], r: [-Math.PI / 2, 0, 0], line: 0 });
  for (let i = -3; i <= 3; i++) part(st, G.box(0.012, 0.004, 3), 0x5d5c57, { p: [i * 0.5, 0.003, 1.5], line: 0 });
  for (let i = 0; i < 6; i++) part(st, G.box(4, 0.004, 0.012), 0x5d5c57, { p: [0, 0.003, i * 0.5], line: 0 });
  part(st, G.box(4, 0.25, 0.12), DARK, { p: [0, 0.125, 0] }); /* 床の板（高さ0.24）と同じ高さにしない（チラつく） */
  part(g, new THREE.PlaneGeometry(4, 4), toon(0xffffff, { map: woodTex('#c98a52', '#8a5530', 6) }), { p: [0, 0.24, -2], r: [-Math.PI / 2, 0, 0], line: 0 });
  part(st, G.box(4, 3.2, 0.1), WALL, { p: [0, 1.6, -3.4] });
  part(st, G.box(0.1, 3.2, 7), WALL, { p: [1.95, 1.6, 0] });
  // 左の壁には、トイレの戸
  part(st, G.box(0.1, 3.2, 1.35), WALL, { p: [-1.95, 1.6, -2.82] }); part(st, G.box(0.1, 3.2, 4.65), WALL, { p: [-1.95, 1.6, 1.18] }); part(st, G.box(0.1, 0.9, 1.0), WALL, { p: [-1.95, 2.75, -1.65] });
  const wc = r.wc = group(g, [-2.7, 0.24, -1.65]); part(wc, G.box(1.5, 0.03, 1.06), 0x8fc3c9, { p: [0, -0.01, 0] }); part(wc, G.box(0.05, 2.2, 1.06), 0xd6eef0, { p: [-0.75, 1.1, 0] }); for (const s of [-1, 1]) part(wc, G.box(1.5, 2.2, 0.05), 0xd6eef0, { p: [0, 1.1, s * 0.53] });
  part(wc, G.lathe([[0, 0], [0.13, 0], [0.12, 0.2], [0.23, 0.36], [0.23, 0.42], [0, 0.42]]), 0xffffff, { p: [-0.32, 0, 0], s: [1.15, 1, 0.95] }); part(wc, G.round(0.2, 0.42, 0.46, 0.05), 0xffffff, { p: [-0.62, 0.6, 0] }); bake(wc);
  const wd = r.wcDoor = group(g, [-1.89, 1.29, -2.13]); part(wd, G.box(0.05, 2.1, 0.96), 0xc98a52, { p: [0, 0, 0.48] }); part(wd, G.sphere(0.045), 0xf2c230, { p: [0.05, -0.05, 0.84] }); part(wd, new THREE.PlaneGeometry(0.42, 0.16), flat(0xffffff, { map: canvasTex(210, 80, (c, w, h) => { c.fillStyle = '#1d2f5e'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 50px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('トイレ', w / 2, h / 2 + 3); }) }), { p: [0.03, 0.62, 0.48], r: [0, Math.PI / 2, 0], line: 0 });
  for (const s of [-1, 1]) { part(st, G.box(0.12, 3.2, 0.12), DARK, { p: [s * 1.85, 1.6, 0] }); }
  part(st, G.box(0.9, 2.1, 0.06), 0xf3ead2, { p: [-0.7, 1.29, -3.33] }); part(st, G.box(0.9, 2.1, 0.06), 0xf3ead2, { p: [0.25, 1.29, -3.31] });
  part(st, G.box(4, 0.1, 0.14), DARK, { p: [0, 2.4, -3.32] });
  // げた箱
  part(st, G.box(0.74, 0.88, 1.3), LIGHTWOOD, { p: [1.5, 0.44, 0.75] }); for (let k = 0; k < 2; k++) { part(st, G.box(0.02, 0.76, 0.58), 0xb87845, { p: [1.125, 0.44, 0.44 + k * 0.62], line: 0.7 }); part(st, G.sphere(0.03), 0xf2c230, { p: [1.1, 0.5, 0.66 + k * 0.18] }); }
  part(g, G.box(0.66, 0.012, 1.2), 0x15100d, { p: [1.5, 0.885, 0.75], line: 0, flat: true }); const lid = r.lid = group(g, [1.86, 0.9, 0.75]); part(lid, G.box(0.78, 0.05, 1.36), 0xb87845, { p: [-0.37, 0.02, 0] });
  r.vase = part(g, G.lathe([[0, 0], [0.07, 0], [0.11, 0.1], [0.05, 0.22], [0.07, 0.26]]), 0xc9503f, { p: [1.62, 0.945, 0.4] });
  const bear = r.bear = group(g, [1.55, 0.945, 1.1], [0, -1.3, 0]); part(bear, G.sphere(0.14), 0x5b3723, { p: [0, 0.13, 0], s: [0.9, 0.9, 1.4] }); part(bear, G.sphere(0.09), 0x5b3723, { p: [0, 0.24, 0.17] }); part(bear, G.cap(0.02, 0.18, 8), 0xe86f5a, { p: [0, 0.2, 0.26], r: [0, 0, Math.PI / 2] });
  part(st, G.box(4, 0.1, 7), 0xcdb98a, { p: [0, 3.2, 0], line: 0 });
  // 天井の穴と、床下の入口
  r.ceil = group(g, [0.1, 3.14, 0.1]); part(r.ceil, G.box(1.0, 0.012, 0.9), 0x15100d, { line: 0, flat: true }); for (const s of [-1, 1]) { part(r.ceil, G.box(0.07, 0.07, 0.98), DARK, { p: [s * 0.52, -0.01, 0] }); part(r.ceil, G.box(1.1, 0.07, 0.07), DARK, { p: [0, -0.01, s * 0.47] }); } r.flap = group(r.ceil, [-0.48, -0.02, 0]); part(r.flap, G.box(0.96, 0.04, 0.88), 0xdcc99a, { p: [0.48, 0, 0] });
  r.under = group(g, [0, 0.25, -0.62]); part(r.under, G.box(0.92, 0.008, 0.7), 0x15100d, { line: 0.6, flat: true }); r.hatch = group(r.under, [0, 0.01, -0.35]); part(r.hatch, G.box(0.94, 0.05, 0.72), 0xc98a52, { p: [0, 0.02, 0.36] }); part(r.hatch, G.box(0.2, 0.03, 0.05), 0xd9dbe2, { p: [0, 0.05, 0.62] });
  // 家族のくつ
  for (const [x, c] of [[-1.3, 0x3a2a22], [-0.95, 0x7b3148]]) for (const s of [-1, 1]) part(st, G.sphere(0.075), c, { p: [x + s * 0.07, 0.04, 0.35], s: [0.8, 0.6, 1.7] });
  r.shoes = [-1, 1].map(s => { const sh = group(g, [s * 0.08, 0, 0.6]); part(sh, G.sphere(0.08), 0xffffff, { p: [0, 0.045, 0], s: [0.85, 0.62, 1.75] }); part(sh, G.box(0.05, 0.02, 0.09), COATSTR, { p: [0, 0.095, 0.01], line: 0.4 }); return sh; });
  // 玄関の引き戸（内側）
  part(st, G.box(4, 3.2, 0.06), 0x7a5638, { p: [0, 1.6, 3.06] }); for (const x of [-0.75, 0.75]) { part(st, G.box(1.4, 2.2, 0.05), 0xf6eccb, { p: [x, 1.12, 3.0] }); for (let k = -4; k <= 4; k++) part(st, G.box(0.035, 2.1, 0.04), DARK, { p: [x + k * 0.15, 1.12, 2.96], line: 0.3 }); }
  bake(st);
  return r;
}
const COATSTR = 0xf0662b;

/** 外観。家の正面は +z */
export function exterior() {
  const g = group(null), r = { g }, st = group(g);
  part(g, G.cyl(30, 30, 0.1, 40), 0x9cc46a, { p: [0, -0.05, 0], line: 0 });
  part(g, G.box(2.2, 0.02, 9), 0xcfc9b8, { p: [0, 0.01, 5.6], line: 0 }); part(g, G.box(40, 0.03, 3), 0x85898f, { p: [0, 0.015, 9.5], line: 0 });
  // 家
  part(st, G.box(7, 2.8, 5), 0xf0e2bd, { p: [0, 1.4, 0] }); part(st, G.box(7.04, 0.5, 5.04), 0x7a5638, { p: [0, 0.25, 0] });
  for (const x of [-3.45, -1.05, 1.05, 3.45]) part(st, G.box(0.16, 2.8, 0.1), DARK, { p: [x, 1.4, 2.52] });
  const roof = r.roof = group(g, [0, 2.8, 0]);
  for (const s of [-1, 1]) { const p = part(roof, G.box(8.2, 0.2, 3.5), 0x4a5d78, { p: [0, 0.78, s * 1.45], r: [s * 0.5, 0, 0] }); for (let i = -9; i <= 9; i++) part(p, G.cap(0.055, 3.3, 6), 0x5c7290, { p: [i * 0.44, 0.11, 0], r: [Math.PI / 2, 0, 0], line: 0.4 }); }
  part(roof, G.cap(0.16, 8.1, 8), 0x3b4b62, { p: [0, 1.62, 0], r: [0, 0, Math.PI / 2] });
  r.hole = part(roof, G.sphere(0.62, 9), 0x17110e, { p: [0.9, 0.95, 1.35], s: [1, 0.12, 1], r: [0.5, 0, 0], flat: true }); r.hole.visible = false;
  // 玄関まわり
  part(st, G.box(2.6, 0.14, 1.2), 0x4a5d78, { p: [0, 2.35, 3.0], r: [0.16, 0, 0] }); for (const s of [-1, 1]) part(st, G.box(0.12, 2.3, 0.12), DARK, { p: [s * 1.1, 1.15, 3.4] });
  part(st, G.box(2.1, 2.2, 0.06), 0x241a16, { p: [0, 1.1, 2.5] });
  r.doors = [-0.5, 0.5].map((x, i) => { const d = group(g, [x, 1.08, 2.62 - i * 0.05]); part(d, G.box(1.02, 2.1, 0.05), 0xb87845); for (let k = -3; k <= 3; k++) part(d, G.box(0.03, 1.9, 0.03), DARK, { p: [k * 0.13, 0, 0.035], line: 0.3 }); part(d, G.box(0.86, 1.86, 0.01), 0xf6eccb, { p: [0, 0, 0.022], line: 0 }); return d; });
  // インターホン・表札・しめ飾り
  const ic = r.intercom = group(g, [1.42, 1.3, 2.6]); part(ic, G.round(0.17, 0.26, 0.05, 0.03), 0xe9e7e0); r.button = part(ic, G.cyl(0.042, 0.042, 0.03, 16), 0xf2c230, { p: [0, -0.05, 0.035], r: [Math.PI / 2, 0, 0], line: 0.7 }); part(ic, G.cyl(0.03, 0.03, 0.01, 14), 0x2a2422, { p: [0, 0.07, 0.027], r: [Math.PI / 2, 0, 0], line: 0.3 });
  const sm = group(st, [0, 2.12, 3.52]); part(sm, G.torus(0.2, 0.05), 0xd9b45a); part(sm, G.sphere(0.07), 0xff9a1f, { p: [0, 0.17, 0.05] }); for (const s of [-1, 1]) part(sm, G.box(0.07, 0.2, 0.01), 0xffffff, { p: [s * 0.08, -0.25, 0], r: [0, 0, s * 0.15], line: 0.5 });
  for (const s of [-1, 1]) { const w = group(st, [s * 2.25, 1.55, 2.52]); part(w, G.box(1.5, 1.1, 0.06), DARK); part(w, G.box(1.36, 0.96, 0.02), 0xbfe6ee, { p: [0, 0, 0.035], line: 0.3 }); part(w, G.box(0.05, 1, 0.03), DARK, { p: [0, 0, 0.05], line: 0.3 }); }
  // 門松
  for (const s of [-1, 1]) { const k = group(st, [s * 1.65, 0, 4.0]); part(k, G.cyl(0.22, 0.2, 0.42), 0xd9b45a, { p: [0, 0.21, 0] }); for (const [x, h] of [[-0.1, 0.75], [0, 0.95], [0.1, 0.65]]) part(k, G.cyl(0.055, 0.055, h, 10), 0x7fae4a, { p: [x, 0.4 + h / 2, 0] }); for (const a of [-1, 1]) part(k, G.sphere(0.14, 10), 0x3f7d4a, { p: [a * 0.17, 0.5, 0.05] }); }
  // マンホールと、植えこみ
  r.man = group(g, [0.35, 0.025, 4.75]); part(r.man, G.cyl(0.52, 0.52, 0.02, 26), 0x6a6a70); part(r.man, G.cyl(0.45, 0.45, 0.012, 26), 0x15100d, { p: [0, 0.008, 0], flat: true, line: 0 }); r.cover = group(g, [0.35, 0.05, 4.75]); part(r.cover, G.cyl(0.46, 0.46, 0.05, 26), 0x8d9098); for (const k of [0.34, 0.2]) part(r.cover, G.torus(k, 0.018), 0x5d6068, { p: [0, 0.03, 0], r: [Math.PI / 2, 0, 0], line: 0.3 });
  r.bush = group(g, [2.5, 0, 5.1]); for (const [x, y, z, k] of [[0, 0.42, 0, 0.62], [-0.5, 0.34, 0.1, 0.46], [0.52, 0.36, 0.05, 0.5], [0.05, 0.3, 0.42, 0.46]]) part(r.bush, G.sphere(k, 14), 0x3f8a4a, { p: [x, y, z], s: [1, 0.85, 1] }); for (const [x, y, z] of [[-0.3, 0.7, 0.42], [0.4, 0.62, 0.5], [0.05, 0.86, 0.38]]) part(r.bush, G.sphere(0.06, 8), 0xe8453c, { p: [x, y, z] });
  // 塀・木・となりの家・山
  for (const s of [-1, 1]) part(st, G.box(5.2, 1.1, 0.2), 0xd8d2c2, { p: [s * 4.2, 0.55, 7.2] });
  part(st, G.cyl(0.14, 0.2, 2.2, 10), 0x6d4a33, { p: [-3.4, 1.1, 5.2] }); for (const [x, y, k] of [[-3.9, 2.2, 0.7], [-3.0, 2.6, 0.8], [-3.5, 3.2, 0.6]]) part(st, G.sphere(k, 14), 0x3f7d4a, { p: [x, y, 5.2], s: [1.2, 0.6, 1] });
  for (const [x, z, c, rc] of [[-12, -3, 0xf4d7c4, 0xb5543f], [12, -4, 0xcfe0ea, 0x55708f], [-16, 6, 0xf7efd6, 0x66794f], [15, 5, 0xf2dcae, 0x9b5a3c]]) { part(st, G.box(5, 2.6, 4), c, { p: [x, 1.3, z] }); part(st, G.cone(4.2, 1.8, 4), rc, { p: [x, 3.5, z], r: [0, Math.PI / 4, 0] }); }
  part(g, G.cone(11, 9, 28), 0x7ba3cf, { p: [-9, 3.4, -28], line: 0 }); part(g, G.cone(3.4, 2.8, 28), 0xffffff, { p: [-9, 6.6, -27.9], line: 0 });
  for (const [x, y, z, k] of [[-7, 9, -20, 1.2], [6, 11, -22, 1.6], [13, 8, -18, 1]]) { const c = group(g, [x, y, z]); for (const [a, b, q] of [[-1, 0, 0.8], [0, 0.25, 1.1], [1.1, 0, 0.7]]) part(c, G.sphere(q * k, 12), 0xffffff, { p: [a * k, b * k, 0], s: [1.2, 0.7, 0.6], line: 0, flat: true }); (r.clouds ||= []).push(c); }
  bake(st);
  return r;
}
