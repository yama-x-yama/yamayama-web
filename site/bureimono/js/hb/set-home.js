// 本番モード：出かける前の自分の家。部屋 x −2.6〜2.6、z −3〜3、玄関のドアは +z 側。
// 動かない物は1つに焼き、絵と字は1枚の大きな絵（atlas）にまとめて、描画回数をおさえる。
// 鏡は、焼いた部屋を左右ひっくり返して壁の穴の向こうに置き、同じ場所に自分の人形を立たせている。
import { THREE, group, flat, toon, ink, canvasTex } from '../toon.js';
import { doll, hair } from '../people.js';
import { cam } from '../core.js';

const PI = Math.PI, SKIN = 0xf3c49a, INK = 0x1a1410;
const WALL = 0xf0dcb4, WAIN = 0xd9a877, WOOD = 0xb87443, DARK = 0x6e4128, LIGHT = 0xe2b277, WHITE = 0xfffaf0, GOLD = 0xe6b23c;
const NAVY = 0x24365f, NAVY2 = 0x31467a, TEE = 0xf7c931, KHAKI = 0xf08a4b, CHAR = 0x4a4f5e, JEAN = 0x5b8ac0, LEATHER = 0x6b3a22;
const MX = 2.65; // 鏡の面
const live = o => { o.userData.live = true; return o; };
const mix = (a, b, t) => a + (b - a) * t;
const plane = (w, h) => new THREE.PlaneGeometry(w, h);
const font = px => `900 ${px}px "Dela","Zen","Yu Gothic",sans-serif`;

// ================================================================ 軽く作る道具（店の set-rest.js と、人の cast.js も使う）
// toon.js と同じ書き方のまま、まとめる時に「見る近さ」に合わせて丸みの分け方を減らす。near＝いちばん近くで見る時の距離（m）
const raws = new Map(), raw = (k, f) => { let g = raws.get(k); if (!g) raws.set(k, g = f()); return g; };
export const G = {
  box: (w, h, d) => raw(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  sphere: (r = 1, s = 20) => raw(`s${r},${s}`, () => new THREE.SphereGeometry(r, s, Math.round(s * 0.7))),
  dome: (r = 1, s = 20, a = 0.5) => raw(`d${r},${s},${a}`, () => new THREE.SphereGeometry(r, s, 10, 0, Math.PI * 2, 0, Math.PI * a)),
  cyl: (a, b, h, s = 16) => raw(`c${a},${b},${h},${s}`, () => new THREE.CylinderGeometry(a, b, h, s)),
  cap: (r, l, s = 12) => raw(`p${r},${l},${s}`, () => new THREE.CapsuleGeometry(r, l, 5, s)),
  torus: (r, t, a = Math.PI * 2, s = 20) => raw(`t${r},${t},${a},${s}`, () => new THREE.TorusGeometry(r, t, 8, s, a)),
  cone: (r, h, s = 12) => raw(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s)),
  lathe: (pts, s = 18) => raw('l' + s + pts.flat(), () => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), s)),
  round: (w, h, d, r = 0.05) => raw(`r${w},${h},${d},${r}`, () => roundGeo(w, h, d, r, 2, 1)),
};
/** toon.js の G.round で作った形なら、もとの数を取り出す */
const roundOf = g => { const p = g.parameters, q = p?.options; if (g.type !== 'ExtrudeGeometry' || q.bevelSegments !== 2 || q.curveSegments !== 5) return null; const a = (Array.isArray(p.shapes) ? p.shapes[0] : p.shapes).curves[0], r = a?.xRadius; return r ? [2 * (a.aX + r), 2 * (a.aY + r), q.depth + 2 * q.bevelThickness, r, 5, 2] : null; };
/** 角の丸い板。c＝角の分け方（1つ増えると2本）、v＝ふちの面とりの段 */
function roundGeo(w, h, d, r, c, v) {
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r, P = Math.PI, b = Math.min(r, d / 2) * 0.6;
  s.absarc(x, y, r, 0, P / 2); s.absarc(-x, y, r, P / 2, P); s.absarc(-x, -y, r, P, P * 1.5); s.absarc(x, -y, r, P * 1.5, P * 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelSize: b * 0.6, bevelThickness: b, bevelSegments: v, curveSegments: c }); g.translate(0, 0, -(d - b * 2) / 2); g.userData.round = [w, h, d, r, c, v]; return g;
}
/** 線のための、ならした法線（toon.js の smoothNormals と同じ。数だけで調べるので速い） */
function soft(g) {
  if (g.attributes.sn) return g; const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, at = new Map(), id = new Int32Array(n), S = [], out = new Float32Array(n * 3); let m = 0;
  if (g.type === 'SphereGeometry' || g.type === 'TorusGeometry' || g.type === 'CapsuleGeometry') { g.setAttribute('sn', g.attributes.normal); return g; }
  for (let i = 0; i < n; i++) { const a = i * 3, k = (Math.round(P[a] * 2e3) + 65536) * 17179869184 + (Math.round(P[a + 1] * 2e3) + 65536) * 131072 + Math.round(P[a + 2] * 2e3) + 65536; let j = at.get(k); if (j === undefined) { at.set(k, j = m++); S.push(0, 0, 0); } id[i] = j; j *= 3; S[j] += N[a]; S[j + 1] += N[a + 1]; S[j + 2] += N[a + 2]; }
  for (let i = 0; i < n; i++) { const j = id[i] * 3, x = S[j], y = S[j + 1], z = S[j + 2], l = Math.sqrt(x * x + y * y + z * z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l; }
  g.setAttribute('sn', new THREE.BufferAttribute(out, 3)); return g;
}
const many = (r, e, lo, hi) => { if (hi <= lo) return hi; const k = r <= e * 1.2 ? lo : Math.ceil(Math.PI / Math.acos(1 - e / r)); return k < lo ? lo : k > hi ? hi : k; };
/** その大きさ・近さで見て分からない所まで、丸みの分け方を減らした形。e＝ずれてよい長さ */
export function slim(g, sx, sy, sz, e, line) {
  const p = g.parameters, R = g.userData.round ??= roundOf(g); let k = null, f = null; const q = Math.max(sx, sz), s = Math.max(q, sy), T = Math.PI * 2;
  if (R) { const a = R[3] * s; let c = Math.max(1, Math.ceil(many(a, e, 4, 40) / 8)); c = Math.min(c, 5); const v = Math.min(a, R[2] * s / 2) * 0.6 > e * 14 ? 2 : 1; if (c !== R[4] || v !== R[5]) { k = `${c},${v}`; f = () => roundGeo(R[0], R[1], R[2], R[3], c, v); } }
  else if (!p) return g;
  else if (g.type === 'SphereGeometry') { const w = many(p.radius * q, e, 6, p.widthSegments), h = Math.min(p.heightSegments, Math.max(3, Math.ceil(many(p.radius * s, e, 7, 60) * p.thetaLength / T))); k = `${w},${h}`; f = () => new THREE.SphereGeometry(p.radius, w, h, p.phiStart, p.phiLength, p.thetaStart, p.thetaLength); }
  else if (g.type === 'CylinderGeometry' || g.type === 'ConeGeometry') { const c = g.type[1] === 'o', r = c ? p.radius : Math.max(p.radiusTop, p.radiusBottom), w = many(r * q, e, 6, p.radialSegments); if (w < p.radialSegments) { k = w; f = () => c ? new THREE.ConeGeometry(r, p.height, w, p.heightSegments, p.openEnded, p.thetaStart, p.thetaLength) : new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, w, p.heightSegments, p.openEnded, p.thetaStart, p.thetaLength); } }
  else if (g.type === 'CapsuleGeometry') { const w = many(p.radius * q, e, 5, p.radialSegments), c = Math.min(p.capSegments, Math.max(2, Math.ceil(many(p.radius * s, e, 6, 20) / 4))); k = `${w},${c}`; f = () => new THREE.CapsuleGeometry(p.radius, p.length, c, w); }
  else if (g.type === 'TorusGeometry') { const a = p.arc / T, w = Math.min(p.tubularSegments, Math.max(Math.ceil(6 * a) + 1, Math.ceil(many((p.radius + p.tube) * s, e, 6, 60) * a))), c = many(p.tube * s, e, 4, p.radialSegments); k = `${w},${c}`; f = () => new THREE.TorusGeometry(p.radius, p.tube, c, w, p.arc); }
  else if (g.type === 'LatheGeometry') { let r = 0; for (const v of p.points) r = Math.max(r, v.x); const w = many(r * q, e, 6, p.segments); if (w < p.segments) { k = w; f = () => new THREE.LatheGeometry(p.points, w); } }
  else if (g.type === 'BoxGeometry' && line && p.widthSegments * p.heightSegments * p.depthSegments > 1) { k = 'b'; f = () => new THREE.BoxGeometry(p.width, p.height, p.depth); }
  if (!k) return g; const M = g.userData.lite ??= new Map(); let o = M.get(k); if (!o) M.set(k, o = f()); return o;
}
/** toon.js の part と同じ。線は、まとめる時につける（まとめない物は、最後に outline をかける） */
export function part(parent, geo, color, o = {}) {
  const m = new THREE.Mesh(geo, color?.isMaterial ? color : o.flat ? flat(color) : toon(color)), l = o.line ?? 1; if (o.p) m.position.set(...o.p); if (o.r) m.rotation.set(...o.r); if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s);
  if (l) m.userData.line = [l, o.ink ?? INK]; parent?.add(m); return m;
}
export const outline = root => { const L = []; root.traverse(o => { if (o.isMesh && o.userData.line) L.push(o); }); for (const o of L) { const [w, c] = o.userData.line; o.userData.line = null; const l = new THREE.Mesh(soft(o.geometry), ink(w, c)); l.userData.ink = true; o.add(l); } return root; };
const mT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon(0xffffff).gradientMap }), mF = new THREE.MeshBasicMaterial({ vertexColors: true }), nmat = new THREE.Matrix3();
/** 集めた形を1つに。list: [形, 行列, 色か線の太さ, 骨の番号]。kind: 'c'＝色つき、'l'＝線 */
export function fuseGeo(list, kind, bones) {
  const line = kind === 'l'; let n = 0, ni = 0; for (const [g] of list) { const c = g.attributes.position.count; n += c; ni += g.index ? g.index.count : c; if (line) soft(g); }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = line ? null : new Float32Array(n * 3), I = n < 65536 ? new Uint16Array(ni) : new Uint32Array(ni), si = bones && new Uint8Array(n * 4), sw = bones && new Uint8Array(n * 4); let o = 0, q = 0;
  for (const [g, m, c, b] of list) {
    const e = m.elements, a = g.attributes.position.array, u = (line ? g.attributes.sn : g.attributes.normal).array, k = a.length, t = nmat.getNormalMatrix(m).elements, w = line ? c : 1, O = o * 3, r = c.r, gg = c.g, bb = c.b;
    for (let i = 0; i < k; i += 3) { const x = a[i], y = a[i + 1], z = a[i + 2], nx = u[i], ny = u[i + 1], nz = u[i + 2], j = O + i; P[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; const X = t[0] * nx + t[3] * ny + t[6] * nz, Y = t[1] * nx + t[4] * ny + t[7] * nz, Z = t[2] * nx + t[5] * ny + t[8] * nz, l = w / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); N[j] = X * l; N[j + 1] = Y * l; N[j + 2] = Z * l; if (C) { C[j] = r; C[j + 1] = gg; C[j + 2] = bb; } }
    const v = k / 3; if (bones) for (let i = o * 4, z = (o + v) * 4; i < z; i += 4) { si[i] = b; sw[i] = 255; } if (g.index) { const x = g.index.array, z = x.length; for (let i = 0; i < z; i++) I[q++] = x[i] + o; } else for (let i = 0; i < v; i++) I[q++] = i + o; o += v;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute(line ? 'sn' : 'normal', new THREE.BufferAttribute(N, 3)); if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (bones) { g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); } g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
const EPS = 0.0018; // 1m 先で、ずれてよい長さ（m）
/** 動かない物をまとめる（色・線、flat なら光る物も）。twin: {to, near, min} ＝同じ物の粗い版を、もう1つ作る。min＝これより小さい物は作らない。
 *  cell(x, y, z) ＝場所ごとの組の名前（向いていない方の組は、画面に送らずにすむ） */
export function bake(root, near = 1, o = {}) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), got = [], kill = new Set();
  (function go(x) {
    if (x !== root && x.userData.live) return; const m = x.isMesh && x.material;
    if (m && !m.map && !m.transparent && !m.vertexColors) {
      if (x.userData.ink) { got.push([x, 'l', m.userData.width, m.userData.color]); kill.add(x); }
      else { if (m.isMeshToonMaterial || o.flat && m.isMeshBasicMaterial) { got.push([x, m.isMeshToonMaterial ? 'c' : 'f', m.color]); kill.add(x); } if (x.userData.line) { got.push([x, 'l', ...x.userData.line]); x.userData.line = null; } }
    }
    for (const c of x.children) go(c);
  })(root);
  const make = (to, near, min) => {
    const sets = new Map(), e = EPS * near;
    for (const [x, k, c, col] of got) {
      const w = x.matrixWorld.elements, sx = Math.hypot(w[0], w[1], w[2]), sy = Math.hypot(w[4], w[5], w[6]), sz = Math.hypot(w[8], w[9], w[10]); let g = x.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere(); const R = g.boundingSphere.radius * Math.max(sx, sy, sz); if (R < min) continue;
      const y = w[13], up = (y > 1.55 ? y - 1.55 : 1.2 - y) - R; // 目の高さから上下にはなれた物は、その分だけ遠い
      g = slim(g, sx, sy, sz, up > near ? EPS * up : e, k === 'l'); const m = new THREE.Matrix4().multiplyMatrices(inv, x.matrixWorld), cn = o.cell ? o.cell(w[12], w[13], w[14]) : 0; let L = sets.get(cn); if (!L) sets.set(cn, L = { c: [], f: [], inks: new Map() }); const { inks } = L; if (k === 'l') { let a = inks.get(col); if (!a) inks.set(col, a = []); a.push([g, m, c]); } else L[k].push([g, m, c]);
    }
    for (const L of sets.values()) { if (L.c.length) to.add(new THREE.Mesh(fuseGeo(L.c, 'c'), mT)); if (L.f.length) { const m = new THREE.Mesh(fuseGeo(L.f, 'c'), mF); m.userData.lamp = true; to.add(m); } for (const [c, l] of L.inks) to.add(new THREE.Mesh(fuseGeo(l, 'l'), ink(1, c, true))); }
  };
  const out = []; make({ add: m => out.push(m) }, near, o.min ?? 0); if (o.twin) make(o.twin.to, o.twin.near, o.twin.min);
  for (const x of kill) { if (!x.userData.ink && x.children.some(c => !kill.has(c))) { x.geometry = NONE; x.material = mT; } else x.parent?.remove(x); }
  for (const m of out) root.add(m); return root;
}
const NONE = new THREE.BufferGeometry();
/** 人形（keep: true で作った物）を、動く所ごとにまとめる */
export function bakeDoll(d, near = 1) { d.arms.forEach(a => { a.el.userData.live = a.hand.userData.live = true; }); for (const x of [d.head, d.body, ...d.arms.flatMap(a => [a.sh, a.el])]) bake(x, near); outline(d.root); return d; }

// ================================================================ 形
const shapes = new Map();
/** 点をつないだ形に厚みをつける */
function slab(pts, d = 0.03, holes = []) {
  const key = JSON.stringify([pts, d, holes]); if (shapes.has(key)) return shapes.get(key);
  const s = new THREE.Shape(pts.map(q => new THREE.Vector2(...q)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(q => new THREE.Vector2(...q))));
  const b = Math.min(d * 0.35, 0.012), g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelSize: b * 0.6, bevelThickness: b, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -(d - b * 2) / 2); shapes.set(key, g); return g;
}
const sym = pts => [...pts, ...pts.slice().reverse().filter(p => p[0] !== 0).map(([x, y]) => [-x, y])];

// ================================================================ 絵と字（1枚にまとめる）
const AW = 2048, AH = 1024;
const RECT = {
  town: [0, 0, 1024, 512], takuan: [0, 512, 256, 384], sheep: [256, 512, 256, 384], ato: [512, 512, 160, 512], memo: [672, 512, 176, 200], cal: [848, 512, 176, 200], board: [672, 712, 352, 312],
  rug: [1024, 0, 512, 512], egg: [1536, 0, 256, 128], game: [1536, 128, 320, 200], books: [1024, 512, 512, 200], cup: [1792, 0, 256, 128], zu: [1024, 712, 200, 200], letters: [1536, 328, 320, 184], fish: [1536, 512, 384, 256],
  snack: [1224, 712, 200, 260], mat: [1424, 768, 400, 200], sky: [4, 40, 40, 200], zen: [4, 4, 8, 8], plug: [1856, 128, 160, 200],
};
function drawAtlas(c) {
  const box = (n, f) => { const [x, y, w, h] = RECT[n]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; f(w, h); c.restore(); };
  const fill = (col, ...r) => { c.fillStyle = col; c.fillRect(...r); };
  const text = (s, x, y, px, col = '#1a1410', max) => { c.fillStyle = col; c.font = font(px); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, max); };
  const blob = (x, y, rx, ry, col, lw = 5) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = col; c.fill(); if (lw) { c.strokeStyle = '#1a1410'; c.lineWidth = lw; c.stroke(); } };
  const line = (pts, col = '#1a1410', lw = 5) => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); };
  fill('#fffaf0', 0, 0, AW, AH);
  // 夕方の町
  box('town', (w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a5aa8'); g.addColorStop(0.35, '#e0718a'); g.addColorStop(0.62, '#ffb056'); g.addColorStop(1, '#ffe08a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    blob(690, 262, 58, 58, '#fff1b0', 0); blob(690, 262, 46, 46, '#ff7a4a', 0);
    for (const [x, y, s] of [[150, 110, 1], [470, 70, 0.8], [880, 130, 1.1]]) for (const [a, b, r] of [[-50, 8, 26], [0, 0, 36], [52, 10, 24]]) blob(x + a * s, y + b * s, r * s * 1.4, r * s * 0.7, '#ffc9b4', 0);
    c.fillStyle = '#7a5b94'; c.beginPath(); c.moveTo(0, 330); c.lineTo(150, 250); c.lineTo(260, 310); c.lineTo(400, 235); c.lineTo(560, 325); c.lineTo(800, 260); c.lineTo(1024, 330); c.lineTo(1024, 512); c.lineTo(0, 512); c.fill();
    const B = [[0, 330, 90, '#54467a'], [84, 290, 70, '#4a4070'], [160, 345, 110, '#5d4a80'], [280, 270, 64, '#43396a'], [350, 325, 96, '#54467a'], [452, 300, 74, '#4a4070'], [534, 350, 120, '#5d4a80'], [664, 312, 60, '#43396a'], [730, 340, 100, '#54467a'], [836, 280, 70, '#4a4070'], [910, 335, 114, '#5d4a80']];
    B.forEach(([x, y, bw, col], i) => { fill(col, x, y, bw, h - y); c.strokeStyle = '#1a1410'; c.lineWidth = 4; c.strokeRect(x, y, bw, h); for (let r = 0; r < 6; r++) for (let k = 0; k < bw / 24 - 1; k++) if ((i * 7 + r * 3 + k * 5) % 4) fill((r + k + i) % 3 ? '#ffd86a' : '#fff3c0', x + 11 + k * 24, y + 16 + r * 26, 12, 14); });
    for (const [x, y, col] of [[40, 440, '#c2543f'], [210, 452, '#3f7a72'], [400, 436, '#c98a3a'], [610, 450, '#a8456a'], [800, 440, '#4a6aa8'], [980, 452, '#c2543f']]) { c.beginPath(); c.moveTo(x - 92, y); c.lineTo(x, y - 52); c.lineTo(x + 92, y); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = '#1a1410'; c.lineWidth = 5; c.stroke(); fill('#f0d6a8', x - 76, y, 152, 90); c.strokeRect(x - 76, y, 152, 90); fill('#ffe27a', x - 40, y + 18, 34, 30); fill('#ffe27a', x + 10, y + 18, 34, 30); }
    line([[330, 512], [330, 200]], '#2b2338', 9); line([[290, 222], [370, 222]], '#2b2338', 7); line([[0, 190], [290, 224], [330, 226], [700, 262], [1024, 214]], '#2b2338', 3); line([[0, 214], [330, 246], [1024, 236]], '#2b2338', 3);
    for (const x of [430, 462, 500, 516]) { const y = 232 + (x - 430) * 0.13; blob(x, y - 9, 8, 10, '#2b2338', 0); blob(x + 5, y - 18, 5, 5, '#2b2338', 0); }
  });
  // ポスター：世界たくあん博
  box('takuan', (w, h) => {
    fill('#2f9c95', 0, 0, w, h); for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(w / 2, 190); c.arc(w / 2, 190, 400, i * PI / 8, i * PI / 8 + PI / 16); c.fillStyle = '#58b8a8'; c.fill(); }
    blob(w / 2, 196, 84, 84, '#ffd52e', 8); blob(w / 2, 196, 66, 66, '#ffe46a', 0); blob(100, 184, 13, 16, '#fff'); blob(156, 184, 13, 16, '#fff'); blob(103, 188, 5, 6, '#1a1410', 0); blob(153, 188, 5, 6, '#1a1410', 0); line([[108, 226], [128, 236], [148, 226]]);
    line([[46, 214], [12, 170]], '#1a1410', 9); line([[210, 214], [244, 170]], '#1a1410', 9); text('世界たくあん博', w / 2, 46, 32, '#fffaf0', w - 16); text('ポリポリ', w / 2, 324, 48, '#ffe46a', w - 20); text('だれも いそがない 7日間', w / 2, 362, 18, '#fffaf0', w - 16); c.strokeStyle = '#1a1410'; c.lineWidth = 12; c.strokeRect(0, 0, w, h);
  });
  // ポスター：ひつじ
  box('sheep', (w, h) => {
    fill('#f59ab0', 0, 0, w, h); fill('#d8566f', 0, 270, w, 120); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; blob(130 + Math.cos(a) * 62, 180 + Math.sin(a) * 46, 27, 25, '#fffaf0', 5); } blob(130, 180, 66, 50, '#fffaf0', 0);
    blob(130, 172, 34, 42, '#3a3040', 5); blob(118, 162, 9, 9, '#fff', 0); blob(142, 162, 9, 9, '#fff', 0); blob(119, 164, 4, 4, '#1a1410', 0); blob(141, 164, 4, 4, '#1a1410', 0); for (const x of [96, 118, 146, 166]) line([[x, 228], [x, 278]], '#1a1410', 9);
    line([[60, 292], [204, 292]], '#1a1410', 7); blob(48, 292, 15, 25, '#6a7a8a'); blob(216, 292, 15, 25, '#6a7a8a'); text('毛も筋肉のうち', w / 2, 48, 30, '#fffaf0', w - 20); text('ひつじジム', w / 2, 346, 42, '#ffe46a', w - 20); c.strokeStyle = '#1a1410'; c.lineWidth = 12; c.strokeRect(0, 0, w, h);
  });
  box('ato', (w, h) => { fill('#e8c78a', 0, 0, w, h); fill('#fffaf0', 14, 46, w - 28, h - 92); 'あとでね'.split('').forEach((s, i) => text(s, w / 2 + [4, -5, 5, -2][i], 106 + i * 98, 92)); fill('#d8443a', w - 46, h - 86, 24, 24); });
  box('memo', (w, h) => { fill('#ffe46a', 0, 0, w, h); fill('#f2cf3c', 0, 0, w, 34); text('ミナトさんと', w / 2, 66, 26); text('ごはん！', w / 2, 104, 36, '#d8443a'); text('ごちそうする', w / 2, 146, 22); text('のは わたし', w / 2, 174, 22); });
  box('cal', (w, h) => { fill('#fffaf0', 0, 0, w, h); fill('#d8443a', 0, 0, w, 44); text('こんげつ', w / 2, 23, 26, '#fffaf0'); for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++) { const n = r * 7 + k - 1; if (n > 0 && n < 31) text(String(n), 18 + k * 23.5, 64 + r * 30, 15, k ? '#1a1410' : '#d8443a'); } c.beginPath(); c.arc(135, 124, 15, 0, 7); c.strokeStyle = '#d8443a'; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#1a1410'; c.lineWidth = 5; c.strokeRect(0, 0, w, h); });
  box('board', (w, h) => {
    fill('#c98a52', 0, 0, w, h); for (let i = 0; i < 90; i++) fill(i % 2 ? '#b87a44' : '#d99c62', (i * 73) % w, (i * 41) % h, 6, 4);
    const card = (x, y, cw, ch, r, col, f) => { c.save(); c.translate(x, y); c.rotate(r); fill('#00000033', -cw / 2 + 4, -ch / 2 + 5, cw, ch); fill(col, -cw / 2, -ch / 2, cw, ch); f(cw, ch); c.restore(); blob(x, y - ch / 2 + 8, 7, 7, '#d8443a', 3); };
    card(86, 82, 130, 112, -0.08, '#fffaf0', () => { fill('#8fd0e8', -56, -46, 112, 72); blob(-22, 2, 16, 18, SK, 3); blob(20, -2, 16, 18, SK, 3); line([[-28, 8], [-22, 12], [-16, 8]], '#1a1410', 3); line([[14, 6], [20, 10], [26, 6]], '#1a1410', 3); text('なかよし', 0, 40, 18); });
    card(252, 74, 150, 96, 0.06, '#d8f0c0', () => { text('買うもの', 0, -24, 20); text('たまご  たまご', 0, 4, 18); text('あと たまご', 0, 30, 18); });
    card(92, 224, 130, 130, 0.05, '#ffc9d6', () => { text('目標', 0, -34, 24); text('朝 おきる', 0, 4, 24); text('(できれば)', 0, 38, 17); });
    card(248, 216, 156, 128, -0.05, '#fffaf0', () => { line([[-60, 40], [-30, 10], [0, 30], [30, -30], [60, 44]], '#d8443a', 6); text('やる気グラフ', 0, -46, 19); });
    c.strokeStyle = '#6e4128'; c.lineWidth = 22; c.strokeRect(0, 0, w, h);
  });
  box('rug', (w, h) => { const C = ['#c94f4a', '#fffaf0', '#3f9a94', '#f7c931', '#fffaf0', '#c94f4a']; fill('#c94f4a', 0, 0, w, h); C.forEach((k, i) => { const m = i * 34 + 10; fill(k, m, m, w - m * 2, h - m * 2); }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; blob(256 + Math.cos(a) * 34, 256 + Math.sin(a) * 34, 12, 12, '#fffaf0', 0); } blob(256, 256, 22, 22, '#f7c931', 0); c.strokeStyle = '#00000018'; c.lineWidth = 2; for (let y = 0; y < h; y += 7) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } });
  box('egg', (w, h) => { fill('#fffaf0', 0, 0, w, h); c.strokeStyle = '#d8443a'; c.lineWidth = 9; c.strokeRect(0, 0, w, h); text('きょうは', w / 2, 34, 34, '#d8443a'); text('うごかない', w / 2, 86, 44, '#1a1410', w - 30); });
  box('game', (w, h) => { fill('#1b2150', 0, 0, w, h); for (let i = 0; i < 40; i++) fill('#fff', (i * 97) % w, (i * 53) % h, 3, 3); text('GAME OVER', w / 2, 62, 40, '#ff5a6a', w - 20); text('つづける？', w / 2, 118, 28, '#ffe46a'); text('はい   はい', w / 2, 160, 26, '#fffaf0'); });
  box('books', (w, h) => { let x = 0; ['ねぐせの科学|#d8443a|#fff', '一人なべ全集|#3f7d6a|#ffe46a', 'まだ間に合う|#f7c931|#1a1410', '洗たく物の声|#4a6aa8|#fff', 'たまご入門|#fffaf0|#d8443a', '石の気持ち|#7a7a86|#fff', '続・石の気持ち|#5a5a66|#fff', 'かくれんぼ術|#8a5aa8|#fff', '夜の冷ぞう庫|#1b2150|#9fe0ff', '床で寝る技術|#c98a52|#1a1410'].forEach((s, i) => { const [t, bg, fg] = s.split('|'), bw = 51.2; fill(bg, x, 0, bw, h); fill('#00000022', x + bw - 7, 0, 7, h); fill(fg, x + 6, 10, bw - 14, 3); fill(fg, x + 6, h - 13, bw - 14, 3); t.split('').forEach((k, j) => text(k, x + bw / 2 - 2, 32 + j * 156 / t.length, 21, fg)); c.strokeStyle = '#1a1410'; c.lineWidth = 3; c.strokeRect(x, 0, bw, h); x += bw; }); });
  box('cup', (w, h) => { fill('#fffaf0', 0, 0, w, h); fill('#d8443a', 0, 0, w, 26); fill('#d8443a', 0, h - 22, w, 22); text('ずるずる亭', w / 2, 52, 36, '#d8443a', w - 8); text('ねぎ ひとつ', w / 2, 88, 21, '#3f7d56'); });
  box('zu', (w, h) => { fill('#fffaf0', 0, 0, w, h); blob(100, 96, 66, 60, '#ff9a3c', 6); c.beginPath(); c.moveTo(46, 62); c.lineTo(42, 12); c.lineTo(84, 40); c.closePath(); c.fillStyle = '#ff9a3c'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(154, 62); c.lineTo(158, 12); c.lineTo(116, 40); c.closePath(); c.fill(); c.stroke(); blob(76, 90, 8, 11, '#1a1410', 0); blob(124, 90, 8, 11, '#1a1410', 0); line([[84, 116], [100, 124], [116, 116]]); text('いぬ', 100, 178, 24); });
  box('letters', (w, h) => { fill('#fffaf0', 0, 0, w, h); text('チラシ おことわり', w / 2, 36, 26, '#d8443a'); fill('#f59ab0', 16, 64, 132, 108); text('ピザ', 82, 104, 40, '#fff'); text('半額かも', 82, 146, 22, '#fff'); fill('#8fd0e8', 164, 64, 140, 108); text('水もれ', 234, 104, 36); text('110番じゃない', 234, 146, 18); });
  box('fish', (w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bff0ff'); g.addColorStop(1, '#4aa8d8'); c.fillStyle = g; c.fillRect(0, 0, w, h); fill('#e8c78a', 0, h - 40, w, 40); for (const x of [50, 90, 320]) for (let i = 0; i < 6; i++) line([[x + (i % 2) * 12, h - 34 - i * 22], [x + ((i + 1) % 2) * 12, h - 56 - i * 22]], '#3f7d56', 10); for (const [x, y] of [[200, 60], [214, 96], [204, 130]]) blob(x, y, 8, 8, '#ffffffaa', 2); });
  box('snack', (w, h) => { fill('#ff9a3c', 0, 0, w, h); fill('#fffaf0', 0, 0, w, 14); text('ポテチン', w / 2, 60, 42, '#fffaf0', w - 16); blob(100, 140, 62, 42, '#ffe46a', 6); text('空気味', w / 2, 142, 36, '#1a1410'); text('9割 空気', w / 2, 220, 26, '#fffaf0'); });
  box('mat', (w, h) => { fill('#5a7a4a', 0, 0, w, h); c.strokeStyle = '#3f5a34'; c.lineWidth = 18; c.strokeRect(0, 0, w, h); text('いってらっしゃい', w / 2, 74, 44, '#fffaf0', w - 50); text('はやく かえってきて', w / 2, 136, 28, '#ffe46a', w - 60); });
  box('plug', (w, h) => { fill('#fffaf0', 0, 0, w, h); text('ごみの日', w / 2, 34, 28, '#d8443a'); text('もえる 月', w / 2, 82, 24); text('もえない 火', w / 2, 118, 24); text('もえつきた 水', w / 2, 154, 22, '#1a1410', w - 10); });
}
const SK = '#f3c49a';

// ================================================================ 服（原点はハンガーの首。前は +z）
function hanger(g, clip) {
  part(g, G.torus(0.032, 0.006, 4.2, 14), 0xc8ccd4, { p: [0, 0.0, 0], r: [0, 0, -0.9], line: 0.5 }); part(g, G.cap(0.006, 0.03, 6), 0xc8ccd4, { p: [0, -0.045, 0], line: 0.4 });
  if (clip) { part(g, G.cap(0.008, 0.28, 6), WOOD, { p: [0, -0.07, 0], r: [0, 0, PI / 2], line: 0.5 }); for (const s of [-1, 1]) part(g, G.box(0.03, 0.05, 0.03), 0xc8ccd4, { p: [s * 0.1, -0.09, 0.012], line: 0.5 }); }
  else for (const s of [-1, 1]) part(g, G.cap(0.013, 0.17, 8), WOOD, { p: [s * 0.085, -0.092, 0], r: [0, 0, s * (PI / 2 - 0.32)], line: 0.6 });
}
/** Tシャツの絵：やる気のない目玉やき */
function eggFace(g, p, k = 1) {
  const e = group(g, p); e.scale.setScalar(k);
  for (const [x, y, r] of [[0, 0, 0.075], [0.055, 0.02, 0.05], [-0.055, -0.015, 0.052], [0.015, -0.05, 0.05], [-0.02, 0.05, 0.048]]) part(e, G.sphere(r, 14), WHITE, { p: [x, y, 0], s: [1, 1, 0.09], line: 0.5 });
  part(e, G.sphere(0.045, 14), 0xffa41f, { p: [0, 0, 0.008], s: [1, 1, 0.32], line: 0.5 });
  for (const s of [-1, 1]) { part(e, G.box(0.02, 0.005, 0.006), INK, { p: [s * 0.017, 0.006, 0.022], r: [0, 0, s * -0.15], line: 0 }); part(e, G.cap(0.005, 0.05, 6), INK, { p: [s * 0.03, -0.115, 0], r: [0, 0, s * 0.15], line: 0 }); part(e, G.cap(0.005, 0.045, 6), INK, { p: [s * 0.125, -0.02, 0], r: [0, 0, s * 0.7], line: 0 }); }
  part(e, G.torus(0.009, 0.0025, PI, 10), INK, { p: [0, -0.018, 0.022], line: 0 });
  return e;
}
function teeOn(g) {
  hanger(g);
  const P = sym([[0, -0.1], [0.05, -0.085], [0.1, -0.07], [0.215, -0.135], [0.265, -0.26], [0.18, -0.295], [0.155, -0.255], [0.16, -0.58], [0, -0.59]]);
  part(g, slab(P, 0.055), TEE); for (const s of [-1, 1]) part(g, G.box(0.095, 0.014, 0.06), 0xd8443a, { p: [s * 0.222, -0.268, 0], r: [0, 0, s * 0.4], line: 0.3 });
  part(g, G.torus(0.052, 0.009, PI, 14), 0xd8443a, { p: [0, -0.077, 0.027], r: [0, 0, PI], line: 0.4 }); eggFace(g, [0, -0.29, 0.03], 0.92);
  part(g, G.sphere(0.02, 10), 0xc98a2a, { p: [0.095, -0.5, 0.026], s: [1.1, 0.8, 0.16], line: 0 }); // しみ
}
function jacketOn(g) {
  hanger(g);
  const P = sym([[0, -0.075], [0.06, -0.06], [0.11, -0.075], [0.215, -0.125], [0.245, -0.2], [0.26, -0.62], [0.185, -0.63], [0.175, -0.3], [0.185, -0.68], [0, -0.69]]);
  part(g, slab(P, 0.085), NAVY); part(g, slab([[-0.062, -0.06], [0.062, -0.06], [0.012, -0.35], [-0.012, -0.35]], 0.02), WHITE, { p: [0, 0, 0.042], line: 0.5 });
  for (const s of [-1, 1]) {
    part(g, slab([[s * 0.02, -0.055], [s * 0.075, -0.05], [s * 0.066, -0.115]], 0.016), WHITE, { p: [0, 0, 0.062], line: 1 }); // シャツのえり
    part(g, slab([[s * 0.068, -0.058], [s * 0.125, -0.17], [s * 0.098, -0.185], [s * 0.112, -0.21], [s * 0.012, -0.37]], 0.014), NAVY2, { p: [0, 0, 0.05], line: 0.6 }); // 上着のえり
    part(g, G.box(0.085, 0.02, 0.012), NAVY2, { p: [s * 0.12, -0.5, 0.045], line: 0.5 }); for (const y of [-0.555, -0.58, -0.605]) part(g, G.sphere(0.008, 8), GOLD, { p: [s * 0.222, y, 0.045], line: 0.3 }); part(g, G.box(0.06, 0.02, 0.05), WHITE, { p: [s * 0.222, -0.637, 0], line: 0.4 });
  }
  for (const y of [-0.12, -0.18, -0.24, -0.3]) part(g, G.sphere(0.006, 8), 0xd8dce2, { p: [0, y, 0.056], line: 0.3 }); for (const y of [-0.42, -0.52]) part(g, G.sphere(0.014, 10), 0x141d38, { p: [0.012, y, 0.045], s: [1, 1, 0.5], line: 0.4 });
  part(g, G.box(0.055, 0.012, 0.01), NAVY2, { p: [0.12, -0.25, 0.046], r: [0, 0, 0.08], line: 0.4 }); part(g, G.box(0.004, 0.31, 0.008), 0x141d38, { p: [0, -0.53, 0.044], line: 0 });
}
function pants(g, col, len, w, opt = {}) {
  hanger(g, true); const y0 = -0.1, L = y0 - len, cr = y0 - Math.min(0.24, len * 0.55);
  part(g, slab(sym([[0, y0], [w, y0], [w * (opt.flare ?? 1.12), cr], [w * (opt.hem ?? 1.02), L], [0.02, L], [0.008, cr], [0, cr + 0.005]]), 0.055), col);
  part(g, G.box(w * 2 + 0.008, 0.032, 0.062), opt.band ?? col, { p: [0, y0 - 0.014, 0], line: 0.6 }); part(g, G.box(0.004, 0.11, 0.008), INK, { p: [0, y0 - 0.09, 0.028], line: 0 });
  return { y0, L, cr };
}
function shortsOn(g) {
  const { y0 } = pants(g, KHAKI, 0.33, 0.165, { flare: 1.18, hem: 1.3, band: 0xfffaf0 }); for (const s of [-1, 1]) part(g, G.cap(0.005, 0.07, 6), WHITE, { p: [s * 0.02, y0 - 0.07, 0.034], r: [0, 0, s * 0.25], line: 0.3 });
  for (const [x, y, r] of [[-0.1, -0.2, 0.3], [0.09, -0.17, -0.4], [0.14, -0.32, 0.2], [-0.13, -0.35, -0.3], [0.06, -0.38, 0.5]]) { const f = group(g, [x, y, 0.03], [0, 0, r]); part(f, G.sphere(0.026, 10), 0xffd93a, { s: [0.85, 1.2, 0.2], line: 0.4 }); for (const a of [-0.5, 0, 0.5]) part(f, G.cone(0.008, 0.03, 5), 0x3f8f4e, { p: [a * 0.026, 0.042, 0], r: [0, 0, -a], line: 0.2 }); }
}
function slacksOn(g) {
  const { y0, L } = pants(g, CHAR, 0.86, 0.135, { hem: 0.94 }); for (const s of [-1, 1]) { part(g, G.box(0.004, 0.7, 0.006), 0x6a7082, { p: [s * 0.072, (y0 + L) / 2 - 0.05, 0.028], line: 0 }); part(g, G.box(0.05, 0.005, 0.006), 0x2f3340, { p: [s * 0.1, y0 - 0.075, 0.028], r: [0, 0, s * -0.9], line: 0 }); part(g, G.box(0.118, 0.02, 0.06), 0x3c404d, { p: [s * 0.073, L + 0.012, 0], line: 0.4 }); }
  part(g, G.sphere(0.008, 8), 0x2f3340, { p: [0, y0 - 0.014, 0.034], line: 0.3 });
}
function jeansOn(g) {
  const { y0, L } = pants(g, JEAN, 0.86, 0.14, { hem: 1.08, band: 0x4a76aa });
  for (const s of [-1, 1]) {
    part(g, G.sphere(0.052, 14), 0xf3d9b8, { p: [s * 0.078, -0.56 - s * 0.03, 0.022], s: [1, 0.72, 0.2], line: 0.7 }); for (const i of [-1, 0, 1]) part(g, G.box(0.094 - Math.abs(i) * 0.02, 0.005, 0.006), WHITE, { p: [s * 0.078, -0.56 - s * 0.03 + i * 0.018, 0.033], r: [0, 0, i * 0.12], line: 0 });
    part(g, G.sphere(0.05, 12), 0x86b0de, { p: [s * 0.078, -0.33, 0.02], s: [0.9, 1.9, 0.2], line: 0 }); part(g, G.box(0.125, 0.035, 0.062), 0x8fb8e4, { p: [s * 0.079, L + 0.02, 0], line: 0.5 }); part(g, G.box(0.055, 0.005, 0.006), GOLD, { p: [s * 0.095, y0 - 0.06, 0.028], r: [0, 0, s * -0.5], line: 0 });
  }
  part(g, G.sphere(0.01, 8), GOLD, { p: [0, y0 - 0.014, 0.034], line: 0.3 }); part(g, G.box(0.034, 0.034, 0.008), 0xd8443a, { p: [0.09, -0.75, 0.028], r: [0, 0, 0.2], line: 0.4 });
}

// ================================================================ くつ（1足。原点は底のまん中、つま先は +z）
function shoePair(g, kind) {
  for (const s of [-1, 1]) {
    const q = group(g, [s * 0.075, 0, s * 0.012], [0, s * 0.09, 0]);
    if (kind === 'sandal') {
      part(q, G.round(0.1, 0.27, 0.026, 0.048), 0x3f9a94, { p: [0, 0.016, 0], r: [-PI / 2, 0, 0], line: 0.8 }); part(q, G.round(0.082, 0.24, 0.01, 0.04), 0xffe46a, { p: [0, 0.031, 0], r: [-PI / 2, 0, 0], line: 0 });
      for (const k of [-1, 1]) part(q, G.cap(0.009, 0.075, 8), 0xf0566a, { p: [k * 0.024, 0.052, 0.044], r: [1.1, k * -0.5, 0], line: 0.6 }); part(q, G.cap(0.007, 0.03, 6), 0xf0566a, { p: [0, 0.045, 0.082], line: 0.5 }); part(q, G.sphere(0.02, 10), 0xffa41f, { p: [0, 0.07, 0.076], s: [1, 0.6, 1], line: 0.5 });
    } else if (kind === 'sneaker') {
      part(q, G.round(0.104, 0.29, 0.034, 0.05), WHITE, { p: [0, 0.018, 0], r: [-PI / 2, 0, 0], line: 0.8 }); part(q, G.sphere(0.06, 22), 0xe8504a, { p: [0, 0.045, 0.07], s: [0.82, 0.72, 1.15], line: 0.8 }); part(q, G.sphere(0.06, 22), 0xe8504a, { p: [0, 0.062, -0.055], s: [0.8, 1.15, 1.3], line: 0.8 }); part(q, G.cyl(0.036, 0.036, 0.006, 18), 0x3a1620, { p: [0, 0.1305, -0.062], s: [1, 1, 1.3], line: 0 }); part(q, G.torus(0.037, 0.008, PI * 2, 22), 0xf58078, { p: [0, 0.131, -0.062], r: [PI / 2, 0, 0], s: [1, 1.3, 1], line: 0.6 });
      part(q, G.sphere(0.045, 12), WHITE, { p: [0, 0.036, 0.105], s: [0.95, 0.55, 0.85], line: 0.5 }); for (const z of [0.0, 0.026, 0.052]) part(q, G.cap(0.006, 0.05, 6), WHITE, { p: [0, 0.106 - z * 0.62, z], r: [0, 0.25 * s, PI / 2], line: 0.4 }); part(q, G.sphere(0.018, 8), 0xffd93a, { p: [s * 0.05, 0.066, -0.05], s: [0.3, 1, 1], line: 0.4 }); part(q, G.cap(0.004, 0.08, 6), WHITE, { p: [s * 0.045, 0.05, 0.04], r: [0.9, 0, s * 0.5], line: 0.3 });
    } else {
      part(q, G.round(0.09, 0.28, 0.016, 0.042), 0x2a1712, { p: [0, 0.01, 0.005], r: [-PI / 2, 0, 0], line: 0.8 }); part(q, G.box(0.07, 0.022, 0.07), 0x2a1712, { p: [0, 0.012, -0.095], line: 0.7 });
      part(q, G.sphere(0.056, 24), LEATHER, { p: [0, 0.042, 0.078], s: [0.76, 0.66, 1.3], line: 0.8 }); part(q, G.sphere(0.056, 24), LEATHER, { p: [0, 0.058, -0.055], s: [0.76, 1.05, 1.42], line: 0.8 }); part(q, G.cyl(0.031, 0.031, 0.006, 18), 0x1a0f0b, { p: [0, 0.1165, -0.062], s: [1, 1, 1.35], line: 0 }); part(q, G.torus(0.032, 0.0065, PI * 2, 22), 0x8a5232, { p: [0, 0.1185, -0.062], r: [PI / 2, 0, 0], s: [1, 1.35, 1], line: 0.6 });
      part(q, G.torus(0.036, 0.0035, PI, 14), 0x4a2414, { p: [0, 0.052, 0.098], r: [-0.5, 0, 0], line: 0 }); for (const z of [0.0, 0.02, 0.04]) part(q, G.cap(0.0045, 0.04, 6), 0x2a1712, { p: [0, 0.098 - z * 0.75, z], r: [0, 0.2 * s, PI / 2], line: 0.3 }); for (const k of [-1, 1]) part(q, G.torus(0.012, 0.003, PI * 2, 10), 0x2a1712, { p: [k * 0.014, 0.104, 0.0], r: [1.2, 0, 0], line: 0.2 });
    }
  }
}

/** 鏡の中の人形。top ごとに1体、ズボンとくつは足に全部つけて出し入れする */
function mirrorDoll(top) {
  const nice = top === 'jacket';
  const d = doll({ keep: true, top: nice ? NAVY : TEE, bottom: CHAR, hair: hair.short, hairColor: 0x2b211c, extra: d => {
    if (nice) {
      part(d.body, slab([[-0.075, 0.15], [0.075, 0.15], [0.012, -0.12], [-0.012, -0.12]], 0.03), WHITE, { p: [0, 0.395, 0.205], r: [-0.22, 0, 0], line: 0.4 });
      for (const s of [-1, 1]) { part(d.body, slab([[s * 0.07, 0.15], [s * 0.135, 0.06], [s * 0.1, 0.04], [s * 0.115, 0.01], [s * 0.008, -0.14]], 0.02), NAVY2, { p: [0, 0.395, 0.223], r: [-0.22, 0, 0], line: 0.6 }); part(d.body, slab([[s * 0.012, 0.02], [s * 0.075, 0.035], [s * 0.066, -0.035]], 0.02), WHITE, { p: [0, 0.54, 0.185], r: [-0.3, 0, 0], line: 0.5 }); part(d.arms[(s + 1) / 2].el, G.cyl(0.072, 0.072, 0.025, 14), WHITE, { p: [0, -0.2, 0], line: 0.5 }); }
      for (const y of [0.2, 0.12]) part(d.body, G.sphere(0.015, 10), 0x141d38, { p: [0.01, y, 0.232], line: 0.4 });
    } else {
      for (const a of d.arms) { a.el.children[0].material = toon(SKIN); part(a.sh, G.cyl(0.092, 0.1, 0.13, 14), TEE, { p: [0, -0.11, 0] }); }
      eggFace(d.body, [0, 0.27, 0.232], 1.05).rotation.x = -0.12;
    }
  } });
  bakeDoll(d, 1.4); const wear = { shorts: [], jeans: [], slacks: [], sandal: [], sneaker: [], leather: [] };
  d.legs.forEach((g, i) => {
    g.clear(); const s = i ? 1 : -1, one = (k, f) => { const q = group(g); f(q); bake(q, 1.4); wear[k].push(q); };
    one('shorts', q => { part(q, G.cap(0.075, 0.44), SKIN, { p: [0, -0.31, 0] }); part(q, G.cyl(0.115, 0.135, 0.3, 16), KHAKI, { p: [0, -0.13, 0] }); for (const [a, y] of [[-0.6, -0.08], [0.5, -0.17]]) part(q, G.sphere(0.024, 8), 0xffd93a, { p: [Math.sin(a) * 0.12, y, Math.cos(a) * 0.12], s: [1, 1.25, 0.5], line: 0.4 }); });
    one('jeans', q => { part(q, G.cap(0.097, 0.42), JEAN, { p: [0, -0.3, 0] }); part(q, G.sphere(0.055, 12), SKIN, { p: [0, -0.3 - s * 0.02, 0.075], s: [1, 0.75, 0.5], line: 0.7 }); for (const k of [-1, 1]) part(q, G.box(0.09, 0.006, 0.01), WHITE, { p: [0, -0.3 + k * 0.014, 0.103], line: 0 }); part(q, G.cyl(0.1, 0.1, 0.05, 14), 0x8fb8e4, { p: [0, -0.52, 0], line: 0.6 }); });
    one('slacks', q => { part(q, G.cap(0.094, 0.43), CHAR, { p: [0, -0.3, 0] }); part(q, G.box(0.006, 0.42, 0.01), 0x6a7082, { p: [0, -0.3, 0.093], line: 0 }); });
    one('sandal', q => { part(q, G.sphere(0.1, 14), SKIN, { p: [0, -0.605, 0.06], s: [0.85, 0.45, 1.45] }); part(q, G.box(0.17, 0.03, 0.31), 0x3f9a94, { p: [0, -0.645, 0.06] }); for (const k of [-1, 1]) part(q, G.cap(0.014, 0.09, 6), 0xf0566a, { p: [k * 0.035, -0.57, 0.12], r: [1, k * -0.6, 0], line: 0.5 }); });
    one('sneaker', q => { part(q, G.sphere(0.12), 0xe8504a, { p: [0, -0.59, 0.06], s: [0.88, 0.6, 1.4] }); part(q, G.box(0.19, 0.04, 0.33), WHITE, { p: [0, -0.64, 0.06], line: 0.7 }); part(q, G.sphere(0.07, 12), WHITE, { p: [0, -0.605, 0.185], s: [1, 0.6, 0.7], line: 0.6 }); });
    one('leather', q => { part(q, G.sphere(0.12), LEATHER, { p: [0, -0.6, 0.065], s: [0.82, 0.52, 1.5] }); part(q, G.box(0.17, 0.025, 0.33), 0x2a1712, { p: [0, -0.648, 0.06], line: 0.7 }); part(q, G.cap(0.007, 0.07, 6), 0x2a1712, { p: [0, -0.55, 0.12], r: [0, 0, PI / 2], line: 0.3 }); });
  });
  d.put = w => { for (const k in wear) for (const q of wear[k]) q.visible = k === w.bottom || k === w.shoes; };
  return d;
}

// ================================================================ 家
export function buildHome() {
  const g = group(null); g.name = 'home';
  const o = {}, ticks = [], st = group(g), dec = [];     // st: 動かない物、dec: 絵
  const atlas = canvasTex(AW, AH, drawAtlas), art = new THREE.MeshBasicMaterial({ map: atlas });
  const uvPlane = (n, w, h) => { const q = plane(w, h), [x, y, a, b] = RECT[n], uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (a - 2)) / AW, 1 - (y + 1 + (1 - uv.getY(i)) * (b - 2)) / AH); return q; };
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
  /** 動かない絵。out: 鏡にうつさない（外の景色） */
  const pic = (n, w, h, p, r = [0, 0, 0], out) => { const q = uvPlane(n, w, h); q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...r)), ONE)); dec.push([q, out]); };
  /** 動く物につける絵 */
  const stick = (parent, n, w, h, p, r) => part(parent, uvPlane(n, w, h), art, { p, r, line: 0 });
  const thing = (name, p, r, make, parent = g) => { const q = o[name] = group(parent, p, r); q.name = name; make(q); bake(q, 0.5); return q; };
  const N = { line: 0 };

  // ---------------------------------------------------------------- 部屋の箱
  const wallX = (x0, x1, y0, y1, z0, z1, col = WALL) => part(st, G.box(x1 - x0, y1 - y0, z1 - z0), col, { p: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], line: 0 });
  const H = 2.6;
  wallX(-2.75, -2.6, 0, H, -3.1, 3.1);                                                         // 左
  wallX(2.6, MX, 0, H, -3.1, -0.72); wallX(2.6, MX, 0, H, -0.08, 3.1); wallX(2.6, MX, 0, 0.18, -0.72, -0.08); wallX(2.6, MX, 1.98, H, -0.72, -0.08); // 右（鏡の穴）
  wallX(-2.6, -0.12, 0, H, -3.1, -3); wallX(1.52, 2.6, 0, H, -3.1, -3); wallX(-0.12, 1.52, 0, 0.95, -3.1, -3); wallX(-0.12, 1.52, 2.05, H, -3.1, -3); // 奥（窓の穴）
  wallX(-2.6, -0.5, 0, H, 3, 3.1); wallX(0.5, 2.6, 0, H, 3, 3.1); wallX(-0.5, 0.5, 2.1, H, 3, 3.1); // 玄関
  part(st, G.box(5.2, 0.06, 6.2), 0xfff3da, { p: [0, H + 0.03, 0], line: 0 });
  // 腰板とまわりぶち
  for (const [w, x, z, ry] of [[6, -2.585, 0, 1], [2.27, 2.59, -1.87, 1], [3.06, 2.59, 1.47, 1], [5.2, 0, -2.985, 0], [2.1, -1.55, 2.985, 0], [2.1, 1.55, 2.985, 0]]) {
    const b = (h, d, y, c, l) => part(st, ry ? G.box(d, h, w) : G.box(w, h, d), c, { p: [x, y, z], line: l });
    b(0.8, 0.02, 0.4, WAIN, 0); b(0.045, 0.05, 0.82, DARK, 0.7); b(0.09, 0.05, 0.045, DARK, 0.7);
    for (let i = 1; i < w / 0.3; i++) { const q = -w / 2 + i * 0.3; part(st, ry ? G.box(0.026, 0.7, 0.014) : G.box(0.014, 0.7, 0.026), 0xb98a5c, { p: ry ? [x, 0.44, z + q] : [x + q, 0.44, z], line: 0 }); }
  }
  for (const [w, x, z, ry] of [[6, -2.57, 0, 1], [6, 2.57, 0, 1], [5.2, 0, -2.97, 0], [5.2, 0, 2.97, 0]]) part(st, ry ? G.box(0.07, 0.08, w) : G.box(w, 0.08, 0.07), DARK, { p: [x, H - 0.04, z], line: 0.7 });
  part(st, G.box(0.02, 0.18, 0.64), WAIN, { p: [2.59, 0.09, -0.4], line: 0 }); part(st, G.box(0.05, 0.09, 0.64), DARK, { p: [2.59, 0.045, -0.4], line: 0.7 });
  // 床
  const wood = canvasTex(512, 512, (c, w, h) => {
    const K = ['#d99a5e', '#cf8d50', '#e0a468', '#c98648']; for (let i = 0; i < 8; i++) { const y = i * 64, off = (i * 197) % 512; for (let k = -2; k < 2; k++) { c.fillStyle = K[(i * 3 + k + 4) % 4]; c.fillRect(off + k * 384, y, 384, 64); c.fillStyle = '#4a2a18'; c.fillRect(off + k * 384, y, 4, 64); } c.fillStyle = '#4a2a18'; c.fillRect(0, y, w, 4); c.strokeStyle = '#a8683a'; c.lineWidth = 2; for (let n = 0; n < 3; n++) { c.beginPath(); c.moveTo((i * 90 + n * 150) % 480, y + 18 + n * 14); c.lineTo((i * 90 + n * 150) % 480 + 90, y + 20 + n * 14); c.stroke(); } }
  }, [2.6, 2.4]);
  const tile = canvasTex(256, 256, (c, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#8fa8a4' : '#e4ddc8'; c.fillRect(i * 64, j * 64, 64, 64); c.strokeStyle = '#5a6a68'; c.lineWidth = 4; c.strokeRect(i * 64, j * 64, 64, 64); } }, [5.2, 1.15]);
  const F1 = part(g, plane(5.2, 4.85), new THREE.MeshBasicMaterial({ map: wood }), { p: [0, 0, -0.575], r: [-PI / 2, 0, 0], line: 0 });
  const F2 = part(g, plane(5.2, 1.15), new THREE.MeshBasicMaterial({ map: tile }), { p: [0, 0, 2.425], r: [-PI / 2, 0, 0], line: 0 });
  part(st, G.box(5.2, 0.022, 0.13), DARK, { p: [0, 0.008, 1.85], line: 0.8 });
  // 玄関と部屋のさかい
  for (const s of [-1, 1]) part(st, G.box(0.12, H, 0.12), DARK, { p: [s * 2.54, H / 2, 1.85] }); part(st, G.box(5.2, 0.14, 0.12), DARK, { p: [0, 2.34, 1.85] });
  for (let i = 0; i < 7; i++) part(st, G.box(0.025, 0.14, 0.03), LIGHT, { p: [-2.1 + i * 0.7, 2.5, 1.85], line: 0.5 });

  // ---------------------------------------------------------------- 窓と夕方の町
  pic('town', 3.9, 1.95, [0.68, 1.5, -3.75], [0, 0, 0], 1); pic('sky', 0.66, 2, [-1.24, 1.5, -3.42], [0, PI / 2, 0], 1); pic('sky', 0.66, 2, [2.6, 1.5, -3.42], [0, -PI / 2, 0], 1);
  part(st, G.box(3.9, 0.05, 0.7), 0xc9a06a, { p: [0.68, 0.62, -3.42], line: 0 }); part(st, G.box(3.9, 0.05, 0.7), 0x8a5a7a, { p: [0.68, 2.42, -3.42], line: 0 });
  for (const x of [-0.12, 0.7, 1.52]) part(st, G.box(0.06, 1.14, 0.1), WHITE, { p: [x, 1.5, -3], line: 0.8 }); for (const y of [0.95, 2.05]) part(st, G.box(1.7, 0.06, 0.12), WHITE, { p: [0.7, y, -3], line: 0.8 }); part(st, G.box(1.64, 0.035, 0.06), WHITE, { p: [0.7, 1.72, -3], line: 0.6 }); part(st, G.box(1.84, 0.04, 0.2), WHITE, { p: [0.7, 0.92, -2.92] });
  part(st, G.cap(0.016, 2.1, 8), GOLD, { p: [0.7, 2.2, -2.88], r: [0, 0, PI / 2], line: 0.7 });
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) part(st, G.cap(0.045, 1.14, 8), i % 2 ? 0x3f9a94 : 0x4fb0a8, { p: [0.7 + s * (0.84 + i * 0.062), 1.56, -2.89 + (i % 2) * 0.03], r: [0, 0, s * 0.02], line: 0.7 }); part(st, G.torus(0.15, 0.018, PI * 2, 16), GOLD, { p: [0.7 + s * 0.97, 1.35, -2.87], r: [PI / 2, 0, 0], s: [1, 0.45, 1], line: 0.6 }); part(st, G.sphere(0.035, 10), GOLD, { p: [0.7 + s * 1.78 - s * 0.68, 2.2, -2.88], line: 0.7 }); }
  // 窓のさんのサボテン
  { const q = group(st, [1.28, 0.94, -2.9]); part(q, G.cyl(0.045, 0.034, 0.07, 14), 0xc2543f, { p: [0, 0.035, 0], line: 0.7 }); part(q, G.cap(0.03, 0.08, 10), 0x4f9a54, { p: [0, 0.13, 0], line: 0.7 }); for (const s of [-1, 1]) { part(q, G.cap(0.014, 0.03, 8), 0x4f9a54, { p: [s * 0.05, 0.13 + s * 0.015, 0], line: 0.5 }); part(q, G.sphere(0.006, 8), INK, { p: [s * 0.011, 0.155, 0.029], line: 0 }); } part(q, G.sphere(0.014, 8), 0xf0566a, { p: [0, 0.205, 0], line: 0.5 }); }

  // ---------------------------------------------------------------- 机（スマホ・メモ・ノートパソコン）
  { const q = group(st, [0.55, 0, -2.62]);
    part(q, G.round(1.4, 0.62, 0.045, 0.04), LIGHT, { p: [0, 0.72, 0], r: [-PI / 2, 0, 0] }); part(q, G.box(0.4, 0.66, 0.54), WOOD, { p: [0.46, 0.35, 0] }); for (const y of [0.17, 0.39, 0.59]) { part(q, G.box(0.35, 0.17, 0.02), LIGHT, { p: [0.46, y, 0.275], line: 0.7 }); part(q, G.sphere(0.018, 10), GOLD, { p: [0.46, y, 0.3], line: 0.6 }); } for (const z of [-1, 1]) part(q, G.box(0.05, 0.7, 0.05), WOOD, { p: [-0.63, 0.35, z * 0.24] }); part(q, G.box(1.0, 0.1, 0.03), WOOD, { p: [-0.18, 0.64, -0.24], line: 0.7 });
    // パソコン
    part(q, G.round(0.36, 0.24, 0.018, 0.02), 0xd8dce2, { p: [0.36, 0.752, -0.05], r: [-PI / 2, 0, -0.16], line: 0.7 }); part(q, G.round(0.36, 0.24, 0.014, 0.02), 0xd8dce2, { p: [0.334, 0.866, -0.2], r: [-0.25, 0.16, 0], line: 0.7 }); part(q, G.box(0.29, 0.11, 0.004), 0x4a4f5e, { p: [0.354, 0.762, -0.075], r: [0, 0.16, 0], line: 0 });
    // 電気スタンド
    part(q, G.cyl(0.07, 0.08, 0.02, 16), 0xd8443a, { p: [-0.55, 0.752, -0.17], line: 0.7 }); part(q, G.cap(0.01, 0.26, 8), 0xd8443a, { p: [-0.59, 0.88, -0.17], r: [0, 0, 0.25], line: 0.6 }); part(q, G.cap(0.01, 0.2, 8), 0xd8443a, { p: [-0.55, 1.07, -0.13], r: [0.4, 0, -0.75], line: 0.6 }); part(q, G.cone(0.08, 0.12, 16), 0xd8443a, { p: [-0.45, 1.11, -0.08], r: [0.3, 0, 0.5], line: 0.8 }); part(q, G.sphere(0.035, 10), 0xfff3b0, { p: [-0.425, 1.055, -0.065], line: 0.5 });
    // えんぴつ立て（ねぎがまざっている）・マグ
    part(q, G.cyl(0.042, 0.038, 0.1, 14), 0x3f9a94, { p: [0.02, 0.795, -0.22], line: 0.7 }); [[0xf7c931, -0.12, 0.02], [0xd8443a, 0.1, -0.02], [0x4a6aa8, 0.22, 0.01]].forEach(([c, a, x]) => part(q, G.cap(0.007, 0.13, 6), c, { p: [0.02 + x, 0.87, -0.22], r: [0.1, 0, a], line: 0.4 })); part(q, G.cap(0.011, 0.17, 8), WHITE, { p: [0.0, 0.89, -0.235], r: [0, 0, 0.3], line: 0.5 }); part(q, G.cap(0.012, 0.09, 8), 0x4f9a54, { p: [-0.045, 1.02, -0.235], r: [0, 0, 0.35], line: 0.5 });
    part(q, G.lathe([[0, 0], [0.036, 0], [0.04, 0.01], [0.04, 0.09], [0.034, 0.09], [0.033, 0.015], [0, 0.012]], 16), WHITE, { p: [-0.36, 0.742, -0.18], line: 0.7 }); part(q, G.torus(0.024, 0.007), WHITE, { p: [-0.31, 0.79, -0.18], line: 0.6 }); part(q, G.cyl(0.033, 0.033, 0.004, 14), 0x5a3020, { p: [-0.36, 0.815, -0.18], line: 0 });
    // 消しゴムのかす、紙
    part(q, G.box(0.2, 0.006, 0.26), WHITE, { p: [-0.2, 0.745, -0.02], r: [0, 0.3, 0], line: 0.5 }); part(q, G.sphere(0.03, 8), WHITE, { p: [0.12, 0.765, 0.18], s: [1, 0.8, 1.1], line: 0.6 }); part(q, G.sphere(0.034, 7), WHITE, { p: [-0.78, 0.03, 0.12], line: 0.6 }); part(q, G.sphere(0.03, 7), WHITE, { p: [-0.72, 0.03, 0.3], line: 0.6 });
  }
  pic('game', 0.32, 0.2, [0.8865, 0.868, -2.811], [-0.25, 0.16, 0]);
  pic('memo', 0.13, 0.148, [-0.02, 0.99, -2.955], [0, 0, 0.06]); pic('zu', 0.19, 0.25, [0.352, 0.7493, -2.64], [-PI / 2, 0, 0.3]);
  // いす（横にずらしてある）
  { const q = group(st, [-0.42, 0, -2.02], [0, 0.75, 0]); part(q, G.round(0.4, 0.4, 0.05, 0.06), 0x3f9a94, { p: [0, 0.44, 0], r: [-PI / 2, 0, 0] }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(q, G.cap(0.018, 0.4, 8), WOOD, { p: [x * 0.15, 0.21, z * 0.15], r: [z * 0.08, 0, -x * 0.08], line: 0.7 }); for (const s of [-1, 1]) part(q, G.cap(0.018, 0.4, 8), WOOD, { p: [s * 0.15, 0.66, 0.18], r: [0.12, 0, 0], line: 0.7 }); part(q, G.round(0.38, 0.16, 0.03, 0.05), WOOD, { p: [0, 0.82, 0.205], r: [0.12, 0, 0] }); part(q, slab(sym([[0, 0.02], [0.14, 0.01], [0.17, -0.3], [0.1, -0.34], [0, -0.31]]), 0.03), 0xa98bd0, { p: [0.02, 0.92, 0.245], r: [0.1, 0, 0.05] }); }

  thing('phone', [0.16, 0.7585, -2.44], [-PI / 2, 0, 0.18], q => {
    part(q, G.round(0.078, 0.158, 0.012, 0.012), 0x22242c, { line: 0.7 }); part(q, G.round(0.082, 0.162, 0.008, 0.013), 0xf0566a, { p: [0, 0, -0.004], line: 0.7 });
    for (const s of [-1, 1]) part(q, G.cone(0.014, 0.024, 8), 0xf0566a, { p: [s * 0.026, 0.088, -0.003], line: 0.5 }); // 耳のついたケース
  });
  { // スマホの画面：screen('文字\n文字') か screen((c, w, h) => {...})。じゅうにじ、つうち等は場面の担当が描く
    const W = 288, Hh = 600, tex = canvasTex(W, Hh, () => {}), ctx = tex.image.getContext('2d');
    part(o.phone, plane(0.07, 0.146), new THREE.MeshBasicMaterial({ map: tex }), { p: [0, 0, 0.0071], line: 0 }); o.phone.tex = tex;
    o.phone.screen = a => {
      const c = ctx; c.save(); c.clearRect(0, 0, W, Hh);
      if (typeof a === 'function') a(c, W, Hh);
      else { c.fillStyle = '#1b2150'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#31467a'; c.fillRect(0, 0, W, 44); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fffaf0'; const L = String(a ?? '').split('\n'); L.forEach((s, i) => { let px = i ? 34 : 46; c.font = font(px); const m = c.measureText(s).width; if (m > W * 0.88) { px *= W * 0.88 / m; c.font = font(px); } c.fillText(s, W / 2, Hh / 2 + (i - (L.length - 1) / 2) * 58); }); }
      c.restore(); tex.needsUpdate = true;
    };
    o.phone.screen((c, w, h) => { // 待ち受け：ねているたくあん
      c.fillStyle = '#3f9a94'; c.fillRect(0, 0, w, h); c.fillStyle = '#58b8a8'; for (let i = 0; i < 9; i++) c.fillRect(0, i * 72, w, 30);
      c.fillStyle = '#ffd52e'; c.strokeStyle = '#1a1410'; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, 360, 88, 0, 7); c.fill(); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.arc(w / 2 + s * 34, 350, 14, 0.2, PI - 0.2); c.stroke(); } c.beginPath(); c.arc(w / 2, 388, 12, 0, 7); c.stroke();
      c.fillStyle = '#fffaf0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font(40); c.fillText('zzz', w / 2 + 88, 250);
    });
  }

  // ---------------------------------------------------------------- ベッド（左の奥）
  { const q = group(st, [-2.02, 0, -1.92]);
    part(q, G.box(1.08, 0.22, 2.08), WOOD, { p: [0, 0.2, 0] }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(q, G.box(0.08, 0.12, 0.08), DARK, { p: [x * 0.48, 0.05, z * 0.98], line: 0.7 });
    part(q, G.round(1.12, 0.85, 0.07, 0.12), WOOD, { p: [0, 0.62, -1.03] }); part(q, G.round(0.9, 0.5, 0.02, 0.1), LIGHT, { p: [0, 0.72, -0.99], line: 0.6 }); part(q, G.round(1.02, 2.0, 0.2, 0.08), WHITE, { p: [0, 0.4, 0.0], r: [-PI / 2, 0, 0] });
    part(q, G.round(0.62, 0.34, 0.16, 0.1), 0xbfe0f0, { p: [-0.08, 0.575, -0.76], r: [-1.35, 0, 0.12] });
    // ぐちゃっとしたふとん
    part(q, G.round(1.12, 1.26, 0.15, 0.12), 0xe8776a, { p: [0.02, 0.545, 0.36], r: [-PI / 2, 0, 0.04] }); part(q, G.cap(0.1, 0.86, 10), 0xfff0d8, { p: [0.02, 0.6, -0.27], r: [0, 0.05, PI / 2] }); part(q, G.sphere(0.24, 14), 0xe8776a, { p: [0.16, 0.6, 0.1], s: [1.2, 0.42, 0.9] }); part(q, G.sphere(0.2, 14), 0xe8776a, { p: [-0.2, 0.6, 0.55], s: [1.1, 0.4, 1.3] }); part(q, G.round(0.5, 0.7, 0.05, 0.08), 0xe8776a, { p: [0.56, 0.36, 0.62], r: [0, PI / 2, 0.08] });
    for (const [x, z] of [[-0.35, 0.2], [0.35, 0.45], [0.05, 0.78], [-0.3, 0.85], [0.4, 0.85]]) part(q, G.sphere(0.055, 10), 0xffe46a, { p: [x, 0.622, z], s: [1, 0.12, 1], line: 0 });
    // だきまくらの大きなエビフライ
    const e = group(q, [0.24, 0.72, -0.42], [0, 0.5, 0.12]); part(e, G.cap(0.1, 0.42, 12), 0xe0a040, { r: [0, 0, PI / 2] }); for (let i = 0; i < 14; i++) part(e, G.sphere(0.032, 6), i % 2 ? 0xf0b858 : 0xd08c30, { p: [-0.26 + i * 0.04, Math.sin(i * 2.4) * 0.085, Math.cos(i * 2.4) * 0.085], line: 0.4 }); for (const s of [-1, 0, 1]) part(e, G.sphere(0.07, 10), 0xf0564a, { p: [-0.4, s * 0.05, 0], s: [1.2, 0.5, 0.4], r: [0, 0, s * -0.5], line: 0.7 }); for (const s of [-1, 1]) { part(e, G.sphere(0.03, 10), WHITE, { p: [0.27, 0.05, s * 0.055], line: 0.5 }); part(e, G.sphere(0.013, 8), INK, { p: [0.292, 0.06, s * 0.064], line: 0 }); }
    // 下からはみ出た物
    part(q, G.sphere(0.09, 12), 0x4a6aa8, { p: [0.62, 0.05, 0.86], s: [1.2, 0.5, 0.8] }); // くつした
  }
  pic('takuan', 0.52, 0.78, [-2.05, 1.72, -2.965], [0, 0, -0.03]); for (const s of [-1, 1]) part(st, G.box(0.09, 0.03, 0.005), 0xf0d88a, { p: [-2.05 + s * 0.24, 2.1, -2.955], r: [0, 0, s * -0.6], line: 0 });

  // ---------------------------------------------------------------- 時計（ねこ。目としっぽが動く）
  const hour = live(group(null)), minute = live(group(null)), tail = live(group(null, [0, -0.2, -0.015])), eyes = live(group(null, [0, 0.235, 0.05]));
  thing('clock', [-1.02, 1.92, -2.955], null, q => {
    part(q, G.cyl(0.205, 0.205, 0.05, 28), 0x35313c, { r: [PI / 2, 0, 0] }); part(q, G.sphere(0.13, 18), 0x35313c, { p: [0, 0.235, 0], s: [1.15, 0.85, 0.36] }); for (const s of [-1, 1]) { part(q, G.cone(0.05, 0.1, 4), 0x35313c, { p: [s * 0.1, 0.345, 0], r: [0, 0, s * -0.3], s: [1, 1, 0.5] }); part(q, G.sphere(0.036, 14), WHITE, { p: [s * 0.055, 0.245, 0.036], s: [1, 1.1, 0.4], line: 0.5 }); for (const k of [-1, 1]) part(q, G.cap(0.003, 0.08, 6), WHITE, { p: [s * 0.125, 0.2 + k * 0.012, 0.045], r: [0, 0, PI / 2 + s * k * 0.15], line: 0 }); }
    part(q, G.sphere(0.014, 8), 0xf59ab0, { p: [0, 0.2, 0.055], s: [1.3, 0.8, 0.6], line: 0.4 });
    q.add(hour, minute, tail, eyes);
    part(hour, G.box(0.018, 0.095, 0.006), INK, { p: [0, 0.04, 0.036], line: 0 }); part(minute, G.box(0.011, 0.148, 0.006), 0xd8443a, { p: [0, 0.062, 0.043], line: 0 }); part(minute, G.sphere(0.013, 10), 0xd8443a, { p: [0, 0, 0.044], s: [1, 1, 0.5], line: 0 });
    part(tail, G.cap(0.016, 0.15, 8), 0x35313c, { p: [0, -0.09, 0], line: 0.8 }); part(tail, G.sphere(0.034, 12), 0x35313c, { p: [0, -0.19, 0], line: 0.8 }); bake(tail, 0.6); for (const s of [-1, 1]) part(eyes, G.sphere(0.016, 10), INK, { p: [s * 0.055, 0.01, 0], s: [0.7, 1.2, 0.4], line: 0 }); bake(eyes, 0.6);
  });
  part(o.clock, new THREE.CircleGeometry(0.183, 32), new THREE.MeshBasicMaterial({ map: canvasTex(320, 320, (c, w) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, w); c.fillStyle = '#1a1410'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i <= 60; i++) { const a = i / 60 * 2 * PI, h = i % 5 === 0; c.save(); c.translate(160 + Math.sin(a) * 147, 160 - Math.cos(a) * 147); c.rotate(a); c.fillRect(h ? -3.5 : -1.5, -5, h ? 7 : 3, h ? 14 : 8); c.restore(); if (h) { c.font = font(34); c.fillText(String(i / 5), 160 + Math.sin(a) * 112, 162 - Math.cos(a) * 112); } } }) }), { p: [0, 0, 0.027], line: 0 });
  let T = 0; ticks.push(dt => { T += dt; const s = Math.sin(T * PI); tail.rotation.z = s * 0.4; eyes.position.x = s * 0.014; });

  // ---------------------------------------------------------------- クローゼット（右の奥。−x 向き）
  const CZ = -1.95, CW = 1.96;
  { const q = group(st, [2.3, 0, CZ]);
    part(q, G.box(0.03, 2.2, CW), 0x8a5a3a, { p: [0.245, 1.12, 0], line: 0 }); for (const s of [-1, 1]) part(q, G.box(0.6, 2.24, 0.045), WOOD, { p: [0, 1.12, s * (CW / 2)] }); part(q, G.box(0.64, 0.06, CW + 0.1), WOOD, { p: [0, 2.25, 0] }); part(q, G.box(0.58, 0.1, CW), WOOD, { p: [0, 0.05, 0] }); part(q, G.box(0.54, 0.035, CW), LIGHT, { p: [0.02, 2.02, 0], line: 0.6 });
    part(q, G.cap(0.016, CW - 0.06, 8), 0xc8ccd4, { p: [0, 1.86, 0], r: [PI / 2, 0, 0], line: 0.7 });
    // 下の引き出しと、つめこんだ物
    for (const s of [-1, 1]) { part(q, G.box(0.46, 0.42, 0.88), LIGHT, { p: [0.03, 0.31, s * 0.47], line: 0.8 }); for (const y of [0.2, 0.41]) { part(q, G.box(0.02, 0.17, 0.8), 0xf0c890, { p: [-0.21, y, s * 0.47], line: 0.6 }); part(q, G.cap(0.01, 0.12, 6), DARK, { p: [-0.235, y, s * 0.47], r: [PI / 2, 0, 0], line: 0.5 }); } }
    part(q, G.sphere(0.07, 10), 0xf59ab0, { p: [-0.19, 0.51, 0.3], s: [0.8, 0.35, 1.8], line: 0.7 }); // はみ出たそで
    part(q, G.sphere(0.15, 14), 0x4a8f5a, { p: [0.05, 0.6, 0.72], s: [1, 0.7, 1] }); part(q, G.torus(0.13, 0.02), 0xfffaf0, { p: [0.05, 0.6, 0.72], r: [0.3, 0.6, 0], line: 0.4 }); // すいかのボール
    for (const [z, c, k] of [[-0.68, 0xd8443a, 0], [-0.62, 0x4a6aa8, 1], [-0.66, 0xf7c931, 2]]) part(q, G.round(0.3, 0.3, 0.06, 0.03), c, { p: [0.02, 0.56 + k * 0.062, z], r: [-PI / 2, 0, k * 0.1], line: 0.7 });
    part(q, G.box(0.4, 0.17, 0.5), 0xe8b878, { p: [0.03, 2.13, -0.55], line: 0.7 }); part(q, G.sphere(0.13, 12), 0xc8b088, { p: [0.0, 2.08, 0.35], s: [1.3, 0.35, 1.5] }); part(q, G.dome(0.09, 14), 0xc8b088, { p: [0.0, 2.09, 0.35] }); // むぎわらぼうし
  }
  const clothes = [['tee', teeOn, -1.2], ['jeans', jeansOn, -1.58], ['jacket', jacketOn, -1.98], ['shorts', shortsOn, -2.36], ['slacks', slacksOn, -2.7]];
  for (const [n, f, z] of clothes) thing(n, [2.28, 1.875, z], [0, -PI / 2 + (z > -1.9 ? 0.16 : -0.16), 0], f);
  stick(o.tee, 'egg', 0.17, 0.075, [0, -0.475, 0.0285]);
  // 戸：折れ戸が2組
  const leaves = [];
  thing('closet', [1.985, 1.1, CZ], null, () => {});
  for (const s of [-1, 1]) {
    const a = group(o.closet, [0, 0, s * (CW / 2)]), w = CW / 4, leaf = (par, knob) => { const q = group(par); part(q, G.box(0.03, 2.08, w - 0.008), 0xf4e4c4, { p: [0, 0.02, -s * w / 2] }); for (const y of [-0.5, 0.52]) part(q, G.box(0.012, 0.86, w - 0.14), 0xe2c998, { p: [-0.018, y, -s * w / 2], line: 0.6 }); if (knob) { part(q, G.sphere(0.028, 12), GOLD, { p: [-0.045, 0, -s * (w - 0.07)], line: 0.7 }); } return bake(q, 0.7); };
    leaf(a); const b = group(a, [0, 0, -s * w]); leaf(b, true); leaves.push([a, b, s]);
  }

  // ---------------------------------------------------------------- たんす（左）：香水・ハンカチ
  const DY = 0.86;
  { const q = group(st, [-2.32, 0, 0.35]);
    part(q, G.box(0.5, 0.8, 1.3), 0xa8623a, { p: [0, 0.43, 0] }); part(q, G.round(0.56, 1.38, 0.05, 0.03), LIGHT, { p: [0, DY - 0.025, 0], r: [-PI / 2, 0, 0] });
    for (const z of [-1, 1]) for (const y of [0.2, 0.43, 0.66]) { const open = z > 0 && y === 0.43 ? 0.07 : 0; part(q, G.box(0.04 + open, 0.19, 0.58), 0xc07a48, { p: [0.255 + open / 2, y, z * 0.31], line: 0.7 }); part(q, G.sphere(0.02, 10), GOLD, { p: [0.29 + open, y, z * 0.31], line: 0.6 }); } part(q, G.cap(0.035, 0.2, 8), 0x8fd0e8, { p: [0.3, 0.53, 0.3], r: [PI / 2, 0, 0.3], line: 0.7 });
    // まるい置き鏡・くし・ひげ茶わんの小物
    part(q, G.torus(0.13, 0.018, PI * 2, 24), GOLD, { p: [-0.12, DY + 0.22, -0.42], r: [0, PI / 2, 0], line: 0.8 }); part(q, G.cyl(0.125, 0.125, 0.012, 24), 0xcfe8ee, { p: [-0.12, DY + 0.22, -0.42], r: [0, 0, PI / 2], line: 0 }); part(q, G.cap(0.012, 0.06, 8), GOLD, { p: [-0.12, DY + 0.05, -0.42], line: 0.6 }); part(q, G.cyl(0.07, 0.08, 0.016, 16), GOLD, { p: [-0.12, DY + 0.008, -0.42], line: 0.6 }); for (const [y, z, l] of [[0.03, 0.03, 0.09], [-0.01, 0.01, 0.13]]) part(q, G.box(0.004, 0.012, l), WHITE, { p: [-0.11, DY + 0.23 + y, -0.42 + z], r: [0.8, 0, 0], line: 0 });
    part(q, G.box(0.035, 0.012, 0.16), 0x3f9a94, { p: [0.12, DY + 0.007, -0.38], r: [0, 0.4, 0], line: 0.5 }); for (let i = 0; i < 8; i++) part(q, G.box(0.03, 0.008, 0.006), 0x3f9a94, { p: [0.16 - i * 0.004, DY + 0.007, -0.33 - i * 0.016], r: [0, 0.4, 0], line: 0 });
    // 木ぼりのクマ（くわえているのは大きなえびす…ではなく大根）
    const b = group(q, [-0.1, DY, 0.45], [0, PI / 2 - 0.2, 0]); part(b, G.sphere(0.1, 14), 0x4a2a1c, { p: [0, 0.1, -0.04], s: [0.85, 0.75, 1.3] }); part(b, G.sphere(0.068, 14), 0x4a2a1c, { p: [0, 0.165, 0.09] }); part(b, G.sphere(0.036, 10), 0x7a4a2c, { p: [0, 0.148, 0.148], line: 0.7 }); for (const s of [-1, 1]) { part(b, G.sphere(0.024, 10), 0x4a2a1c, { p: [s * 0.05, 0.22, 0.08], line: 0.7 }); part(b, G.sphere(0.012, 8), WHITE, { p: [s * 0.028, 0.185, 0.147], line: 0.3 }); part(b, G.sphere(0.006, 8), INK, { p: [s * 0.028, 0.185, 0.158], line: 0 }); for (const z of [-0.12, 0.05]) part(b, G.cap(0.026, 0.04, 8), 0x4a2a1c, { p: [s * 0.055, 0.04, z], line: 0.7 }); } part(b, G.cone(0.034, 0.24, 12), WHITE, { p: [-0.02, 0.135, 0.17], r: [0, 0, PI / 2 - 0.1], line: 0.7 }); for (const a of [-0.4, 0, 0.4]) part(b, G.cap(0.008, 0.07, 6), 0x4f9a54, { p: [0.14, 0.15 + a * 0.05, 0.17], r: [0, 0, PI / 2 + a], line: 0.4 });
  }
  const pump = live(group(null, [0, 0.112, 0]));
  thing('perfume', [-2.14, DY, 0.02], [0, PI / 2 - 0.15, 0], q => {
    part(q, G.round(0.094, 0.086, 0.052, 0.022), 0xc89ae0, { p: [0, 0.046, 0], line: 0.8 }); part(q, G.round(0.074, 0.05, 0.056, 0.016), 0xa56acb, { p: [0, 0.036, 0], line: 0 }); part(q, G.box(0.05, 0.03, 0.006), 0xfff3da, { p: [0, 0.044, 0.028], line: 0.4 }); part(q, G.sphere(0.008, 8), 0xf0566a, { p: [-0.0045, 0.047, 0.031], line: 0 }); part(q, G.sphere(0.008, 8), 0xf0566a, { p: [0.0045, 0.047, 0.031], line: 0 }); part(q, G.cone(0.0115, 0.014, 8), 0xf0566a, { p: [0, 0.038, 0.031], r: [PI, 0, 0], s: [1, 1, 0.4], line: 0 }); part(q, G.cyl(0.017, 0.021, 0.018, 14), GOLD, { p: [0, 0.096, 0], line: 0.6 });
    q.add(pump); part(pump, G.cyl(0.007, 0.007, 0.022, 8), 0xf4e0a0, { p: [0, 0.0, 0], line: 0.4 }); part(pump, G.cyl(0.016, 0.017, 0.024, 14), GOLD, { p: [0, 0.018, 0], line: 0.7 }); part(pump, G.cap(0.004, 0.008, 6), INK, { p: [0, 0.02, 0.017], r: [PI / 2, 0, 0], line: 0 }); bake(pump, 0.6);
  });
  o.perfume.pump = pump;
  thing('hanky', [-2.16, DY, 0.24], [0, 0.25, 0], q => {
    for (const [i, k] of [[0, 1], [1, 0.985], [2, 0.97]]) part(q, G.round(0.13 * k, 0.13 * k, 0.008, 0.008), i === 1 ? 0xe4ecf4 : 0xf7fbff, { p: [0, 0.005 + i * 0.0075, 0], r: [-PI / 2, 0, i * 0.02], line: 0.6 });
    for (const s of [-1, 1]) { part(q, G.box(0.104, 0.0015, 0.005), 0x4a6aa8, { p: [0, 0.0245, s * 0.05], line: 0 }); part(q, G.box(0.005, 0.0015, 0.104), 0x4a6aa8, { p: [s * 0.05, 0.0245, 0], line: 0 }); } part(q, G.sphere(0.012, 10), 0xff9a3c, { p: [0.026, 0.0245, 0.026], s: [1.3, 0.15, 0.8], line: 0 }); part(q, slab([[0.004, 0], [-0.013, 0.009], [-0.013, -0.009]], 0.003), 0xff9a3c, { p: [0.012, 0.0245, 0.026], r: [-PI / 2, 0, 0], line: 0 }); part(q, G.sphere(0.0022, 6), INK, { p: [0.034, 0.0262, 0.024], line: 0 });
  });
  pic('ato', 0.3, 0.96, [-2.59, 1.64, 0.35], [0, PI / 2, 0]); for (const y of [1.15, 2.13]) part(st, G.cap(0.018, 0.36, 8), DARK, { p: [-2.57, y, 0.35], r: [PI / 2, 0, 0], line: 0.7 });
  pic('cal', 0.3, 0.34, [-2.59, 1.6, -0.28], [0, PI / 2, 0]);

  // ---------------------------------------------------------------- 本だなと水そう（左、たんすの手前がわ）
  { const q = group(st, [-2.38, 0, 1.4]);
    for (const s of [-1, 1]) part(q, G.box(0.36, 1.1, 0.035), WOOD, { p: [0, 0.55, s * 0.31] }); for (const y of [0.04, 0.4, 0.76, 1.09]) part(q, G.box(0.37, 0.035, 0.64), WOOD, { p: [0, y, 0], line: 0.8 }); part(q, G.box(0.02, 1.08, 0.62), 0x8a5a3a, { p: [-0.17, 0.55, 0], line: 0 });
    part(q, G.box(0.2, 0.27, 0.56), 0xf0e4cc, { p: [-0.02, 0.555, 0], line: 0.6 }); part(q, G.box(0.2, 0.24, 0.34), 0xf0e4cc, { p: [-0.02, 0.9, -0.1], line: 0.6 }); part(q, G.box(0.03, 0.24, 0.2), 0xd8443a, { p: [0.05, 0.9, 0.16], r: [0.35, 0, 0], line: 0.6 });
    // 山もりのカップめん
    for (const [z, y] of [[-0.18, 0.06], [0, 0.06], [0.18, 0.06], [-0.09, 0.18], [0.09, 0.18]]) { part(q, G.cyl(0.075, 0.056, 0.11, 16), WHITE, { p: [0.02, y + 0.055, z], line: 0.7 }); part(q, G.cyl(0.077, 0.077, 0.012, 16), 0xd8443a, { p: [0.02, y + 0.115, z], line: 0.5 }); }
    // 水そう
    part(q, G.box(0.28, 0.03, 0.54), 0x35313c, { p: [0, 1.125, 0], line: 0.8 }); part(q, G.box(0.28, 0.03, 0.54), 0x35313c, { p: [0, 1.48, 0], line: 0.8 }); for (const x of [-1, 1]) for (const z of [-1, 1]) part(q, G.box(0.02, 0.34, 0.02), 0x35313c, { p: [x * 0.13, 1.3, z * 0.26], line: 0.6 }); part(q, G.box(0.26, 0.04, 0.52), 0xe8c78a, { p: [0, 1.15, 0], line: 0 });
    part(q, G.cone(0.045, 0.09, 4), 0xf59ab0, { p: [0.02, 1.21, 0.14], line: 0.6 }); part(q, G.cap(0.012, 0.12, 6), 0x3f7d56, { p: [0.0, 1.24, -0.16], r: [0.15, 0, 0], line: 0.5 }); part(q, G.cap(0.012, 0.16, 6), 0x4f9a54, { p: [0.03, 1.26, -0.2], r: [-0.12, 0, 0], line: 0.5 });
  }
  pic('books', 0.54, 0.26, [-2.255 - 0.02, 0.555, 1.4], [0, PI / 2, 0]); pic('books', 0.33, 0.23, [-2.275, 0.9, 1.3], [0, PI / 2, 0]); for (const [z, y] of [[-0.18, 0.115], [0, 0.115], [0.18, 0.115], [-0.09, 0.235], [0.09, 0.235]]) pic('cup', 0.082, 0.07, [-2.288, y, 1.4 + z], [0, PI / 2, 0]);
  pic('fish', 0.5, 0.33, [-2.505, 1.3, 1.4], [0, PI / 2, 0]);
  const fish = group(g, [-2.36, 1.32, 1.4]); { part(fish, G.sphere(0.036, 14), 0xff7a2e, { s: [0.6, 0.85, 1.25], line: 0.7 }); part(fish, G.cone(0.03, 0.045, 4), 0xffa85a, { p: [0, 0, -0.055], r: [PI / 2, 0, 0], s: [0.3, 1, 1.2], line: 0.6 }); for (const s of [-1, 1]) { part(fish, G.sphere(0.012, 8), WHITE, { p: [s * 0.017, 0.01, 0.03], line: 0.4 }); part(fish, G.sphere(0.006, 8), INK, { p: [s * 0.025, 0.01, 0.034], line: 0 }); } bake(fish, 0.6); }
  ticks.push(() => { const a = T * 0.7; fish.position.z = 1.4 + Math.sin(a) * 0.17; fish.position.y = 1.32 + Math.sin(T * 1.7) * 0.03; const w = Math.cos(a) >= 0 ? 0 : PI; fish.rotation.y += (w - fish.rotation.y) * 0.08; });

  // ---------------------------------------------------------------- 鏡（右。+x がわの壁の穴の向こうに、ひっくり返した部屋）
  const mw = group(g, [MX * 2, 0, 0]); mw.scale.x = -1;
  thing('mirror', [2.585, 1.08, -0.4], null, q => {
    for (const s of [-1, 1]) { part(q, G.box(0.07, 1.92, 0.07), GOLD, { p: [0, 0, s * 0.345] }); part(q, G.sphere(0.05, 12), GOLD, { p: [-0.01, 0.95, s * 0.345], line: 0.8 }); }
    for (const y of [-0.93, 0.93]) part(q, G.box(0.07, 0.07, 0.7), GOLD, { p: [0, y, 0] }); part(q, G.dome(0.17, 18, 0.5), GOLD, { p: [0, 0.96, 0], s: [0.25, 0.9, 1] }); part(q, G.sphere(0.04, 12), 0xd8443a, { p: [-0.045, 1.02, 0], line: 0.7 }); for (const s of [-1, 1]) part(q, G.torus(0.06, 0.016, 4.4, 14), GOLD, { p: [-0.01, 1.0, s * 0.21], r: [s > 0 ? 0 : PI, PI / 2, 0], line: 0.7 });
  });
  { const m = new THREE.Mesh(slab([[-0.02, -0.5], [0.05, -0.5], [0.33, 0.5], [0.26, 0.5]], 0.002), flat(0xffffff, { transparent: true, opacity: 0.16, depthWrite: false })); m.position.set(0.03, 0.1, 0); m.rotation.y = -PI / 2; o.mirror.add(m); }
  const dolls = { tee: mirrorDoll('tee'), jacket: mirrorDoll('jacket') }, wear = { top: 'tee', bottom: 'shorts', shoes: 'sandal' };
  for (const k in dolls) { const d = dolls[k]; mw.add(d.root); d.root.position.set(1.35, 0, -0.4); d.root.rotation.y = PI / 2; d.update(1); }
  const dress = () => { for (const k in dolls) { dolls[k].root.visible = k === wear.top; dolls[k].put(wear); } o.mirror.doll = dolls[wear.top]; }; dress();
  // 人形は、カメラ（自分の目）がいる所に立ち、同じ向きを向く
  const cp = new THREE.Vector3(), cd = new THREE.Vector3(), me = { x: 1.35, z: -0.4, yaw: -PI / 2, auto: true };
  const fr = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1.25);
  ticks.push(dt => {
    const d = o.mirror.doll;
    // 鏡が目に入らない時は、鏡の中を描かない
    cam.updateWorldMatrix(true, false); pv.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix); g.localToWorld(ball.center.set(2.6, 1.08, -0.4)); mw.visible = fr.setFromProjectionMatrix(pv).intersectsSphere(ball); if (!mw.visible) return;
    if (me.auto) { cam.getWorldPosition(cp); g.worldToLocal(cp); cam.getWorldDirection(cd); if (Math.abs(cp.x) < 2.6 && Math.abs(cp.z) < 3.2 && cp.y > 0.8 && cp.y < 2.3) { const l = Math.hypot(cd.x, cd.z) || 1; me.yaw = Math.atan2(-cd.x / l, -cd.z / l); me.x = cp.x; me.z = cp.z; d.set({ nod: THREE.MathUtils.clamp(-Math.asin(THREE.MathUtils.clamp(cd.y, -1, 1)), -0.6, 0.6) }); } }
    const r = d.root, v = Math.hypot(me.x - r.position.x, me.z - r.position.z) / Math.max(dt, 0.001), w = Math.min(1, v * 0.8);
    r.position.set(Math.min(me.x, 2.3), 0, me.z); r.rotation.y = me.yaw + PI; d.set({ lk: Math.sin(T * 9) * 0.5 * w, rk: -Math.sin(T * 9) * 0.5 * w }); d.update(dt);
  });

  // ---------------------------------------------------------------- かべかけ（右の手前）：コート・小さいバッグ・大きなリュック
  part(st, G.box(0.04, 0.12, 1.5), WOOD, { p: [2.57, 1.72, 0.95] }); for (const z of [0.4, 0.95, 1.5]) { part(st, G.cap(0.012, 0.06, 8), GOLD, { p: [2.52, 1.72, z], r: [0, 0, PI / 2 - 0.3], line: 0.6 }); part(st, G.sphere(0.018, 10), GOLD, { p: [2.485, 1.733, z], line: 0.6 }); }
  thing('coat', [2.49, 1.725, 0.4], [0, -PI / 2, 0], q => {
    const C = 0xc49a62, C2 = 0xa87e48; part(q, slab(sym([[0, 0.0], [0.08, -0.01], [0.2, -0.09], [0.255, -0.66], [0.165, -0.68], [0.15, -0.35], [0.2, -1.02], [0, -1.04]]), 0.1), C); for (const s of [-1, 1]) { part(q, slab([[s * 0.01, -0.02], [s * 0.1, 0.0], [s * 0.14, -0.13], [s * 0.095, -0.15], [s * 0.1, -0.18], [s * 0.01, -0.36]], 0.02), C2, { p: [0, 0, 0.055], line: 0.7 }); part(q, G.box(0.09, 0.03, 0.016), C2, { p: [s * 0.1, -0.68, 0.053], r: [0, 0, s * 0.25], line: 0.6 }); for (const y of [-0.42, -0.54, -0.66]) part(q, G.sphere(0.014, 10), DARK, { p: [s * 0.03, y, 0.052], s: [1, 1, 0.5], line: 0.4 }); }
    part(q, G.box(0.36, 0.04, 0.108), C2, { p: [0, -0.48, 0], line: 0.6 }); part(q, G.box(0.005, 0.66, 0.008), DARK, { p: [0, -0.7, 0.05], line: 0 }); part(q, G.torus(0.02, 0.004), DARK, { p: [0, 0.01, -0.01], line: 0.3 });
  });
  thing('bagSmall', [2.49, 1.725, 0.95], [0, -PI / 2, 0], q => {
    part(q, G.torus(0.09, 0.009, PI, 18), 0x5c1730, { p: [0, -0.1, 0.01], s: [1, 1.2, 1], line: 0.6 }); part(q, G.round(0.25, 0.17, 0.075, 0.035), 0x8a2740, { p: [0, -0.19, 0.01] }); part(q, slab(sym([[0, 0.085], [0.118, 0.08], [0.115, 0.02], [0.04, -0.035], [0, -0.04]]), 0.016), 0xa33350, { p: [0, -0.185, 0.053], line: 0.7 }); part(q, G.sphere(0.015, 12), GOLD, { p: [0, -0.212, 0.066], line: 0.6 }); for (const s of [-1, 1]) part(q, G.torus(0.013, 0.004), GOLD, { p: [s * 0.09, -0.108, 0.01], line: 0.4 });
  });
  thing('bagBig', [2.46, 1.725, 1.5], [0, -PI / 2, 0], q => {
    const C = 0x4a8f5a, C2 = 0x357045; part(q, G.torus(0.04, 0.011), C2, { p: [0, -0.02, 0], line: 0.6 }); part(q, G.round(0.42, 0.56, 0.24, 0.12), C, { p: [0, -0.37, 0.06] }); part(q, G.round(0.32, 0.24, 0.1, 0.05), C2, { p: [0, -0.48, 0.2] }); part(q, G.cap(0.007, 0.2, 6), GOLD, { p: [0, -0.4, 0.252], r: [0, 0, PI / 2], line: 0.4 }); part(q, G.dome(0.21, 18, 0.5), C2, { p: [0, -0.2, 0.07], s: [1, 0.62, 0.72] }); for (const s of [-1, 1]) { part(q, G.round(0.09, 0.2, 0.12, 0.03), C2, { p: [s * 0.235, -0.47, 0.06], line: 0.8 }); part(q, G.box(0.03, 0.2, 0.014), 0xf7c931, { p: [s * 0.1, -0.25, 0.19], r: [0.25, 0, 0], line: 0.5 }); }
    // つめすぎ：フライパン、ねぎ、ねぶくろ、まねきねこ
    part(q, G.cyl(0.11, 0.09, 0.03, 18), 0x35313c, { p: [0.27, -0.24, 0.1], r: [PI / 2, 0, 0.3] }); part(q, G.cap(0.014, 0.16, 8), 0x35313c, { p: [0.3, -0.05, 0.1], r: [0, 0, -0.15], line: 0.7 }); part(q, G.cap(0.02, 0.24, 8), WHITE, { p: [-0.24, -0.24, 0.07], r: [0, 0, 0.12], line: 0.7 }); for (const a of [-0.25, 0.05, 0.3]) part(q, G.cap(0.013, 0.16, 6), 0x4f9a54, { p: [-0.275 - a * 0.13, -0.01, 0.07], r: [0, 0, 0.12 + a], line: 0.5 }); part(q, G.cap(0.085, 0.3, 12), 0x4a6aa8, { p: [0, -0.7, 0.08], r: [0, 0, PI / 2] }); for (const s of [-1, 1]) part(q, G.torus(0.09, 0.012), 0xf7c931, { p: [s * 0.12, -0.7, 0.08], r: [0, PI / 2, 0], line: 0.5 });
    const n = group(q, [0.09, -0.42, 0.285]); part(n, G.sphere(0.034, 12), WHITE, { s: [1, 0.9, 0.8], line: 0.6 }); for (const s of [-1, 1]) { part(n, G.cone(0.012, 0.02, 4), 0xf0566a, { p: [s * 0.02, 0.032, 0], line: 0.4 }); part(n, G.sphere(0.005, 6), INK, { p: [s * 0.012, 0.004, 0.026], line: 0 }); }
  });
  pic('sheep', 0.46, 0.69, [2.592, 1.36 + 0.9 - 0.02, 0.95].map((v, i) => i === 1 ? 2.15 : v), [0, -PI / 2, 0]);

  // ---------------------------------------------------------------- まん中：じゅうたん、ローテーブル
  pic('rug', 1.9, 1.5, [-0.15, 0.004, -0.55], [-PI / 2, 0, 0]);
  { const q = group(st, [-1.62, 0, 0.0]); part(q, G.sphere(0.3, 18), 0xf0a83c, { p: [0.1, 0.12, -0.42], s: [1.1, 0.45, 1.1] }); part(q, G.sphere(0.03, 8), 0xd08c30, { p: [0.1, 0.255, -0.42], s: [1, 0.4, 1], line: 0.5 }); // クッション
    part(q, G.round(0.24, 0.05, 0.16, 0.02), 0x35313c, { p: [0.3, 0.028, 0.02], r: [0, 0.4, 0], line: 0.7 }); for (const s of [-1, 1]) part(q, G.sphere(0.02, 10), s > 0 ? 0xf0566a : 0x8fd0e8, { p: [0.3 + s * 0.06, 0.058, 0.02 - s * 0.03], line: 0.5 }); }
  { const q = group(st, [-1.28, 0, -0.38], [0, 0.4, 0]); part(q, G.round(0.16, 0.22, 0.07, 0.02), 0xff9a3c, { p: [0, 0.036, 0], r: [-PI / 2, 0, 0], line: 0.7 }); for (const [x, z] of [[0.12, 0.13], [0.16, 0.08], [0.09, 0.17]]) part(q, G.sphere(0.024, 8), 0xffe46a, { p: [x, 0.008, z], s: [1, 0.25, 0.8], line: 0.5 }); }
  pic('snack', 0.15, 0.2, [-1.28, 0.0725, -0.38], [-PI / 2, 0, 0.4]);
  // ほこりをかぶったダンベル（ふせんつき）と、ギター代わりのほうき
  { const q = group(st, [2.28, 0, 0.28], [0, 0.5, 0]); part(q, G.cap(0.018, 0.16, 8), 0xc8ccd4, { p: [0, 0.075, 0], r: [0, 0, PI / 2], line: 0.7 }); for (const s of [-1, 1]) part(q, G.cyl(0.075, 0.075, 0.07, 16), 0x5a6a8a, { p: [s * 0.13, 0.075, 0], r: [0, 0, PI / 2] }); part(q, G.sphere(0.02, 8), 0x35313c, { p: [0.05, 0.11, 0], line: 0.5 }); }
  // 植木（人の顔くらいの葉）
  { const q = group(st, [-0.98, 0, -2.72]); part(q, G.lathe([[0, 0], [0.11, 0], [0.15, 0.22], [0.17, 0.23], [0.17, 0.27], [0, 0.26]], 18), 0xc2543f); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.42 + (i % 3) * 0.16; part(q, G.cap(0.01, l, 6), 0x3f7d56, { p: [Math.cos(a) * 0.09, 0.26 + l / 2, Math.sin(a) * 0.07], r: [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3], line: 0.5 }); part(q, G.sphere(0.1, 12), i % 2 ? 0x4f9a54 : 0x63b060, { p: [Math.cos(a) * 0.2, 0.3 + l, Math.sin(a) * 0.12], s: [1, 0.35, 0.72], r: [0.2, -a, 0.5], line: 0.8 }); } }
  // 天井の電灯
  part(st, G.cap(0.01, 0.2, 6), DARK, { p: [0, 2.5, -0.55], line: 0.5 }); part(st, G.cyl(0.13, 0.3, 0.16, 22), 0xfff3da, { p: [0, 2.36, -0.55] }); part(st, G.cyl(0.24, 0.24, 0.02, 22), 0xfffbd8, { p: [0, 2.28, -0.55], line: 0 }); part(st, G.cap(0.004, 0.24, 6), DARK, { p: [0.1, 2.14, -0.55], line: 0 }); part(st, G.sphere(0.018, 8), 0xf0566a, { p: [0.1, 2.01, -0.55], line: 0.5 });

  // ---------------------------------------------------------------- 玄関
  { const q = group(st, [-2.36, 0, 2.45]); part(q, G.box(0.42, 0.86, 0.92), 0xf0e0c0, { p: [0, 0.45, 0] }); part(q, G.box(0.46, 0.04, 0.96), WOOD, { p: [0, 0.89, 0] }); for (const s of [-1, 1]) { part(q, G.box(0.02, 0.74, 0.42), 0xfff3da, { p: [0.215, 0.45, s * 0.225], line: 0.7 }); part(q, G.cap(0.008, 0.08, 6), GOLD, { p: [0.235, 0.52, s * 0.05], line: 0.5 }); }
    // だるま（目が半開き）
    part(q, G.sphere(0.12, 18), 0xd8352f, { p: [-0.06, 1.02, -0.27], s: [1, 1, 1] }); part(q, G.sphere(0.075, 14), 0xffe8cc, { p: [0.03, 1.045, -0.27], s: [0.55, 0.8, 1], line: 0.6 }); for (const s of [-1, 1]) { part(q, G.sphere(0.022, 10), WHITE, { p: [0.066, 1.055, -0.27 + s * 0.028], s: [0.5, s > 0 ? 1 : 0.5, 1], line: 0.4 }); part(q, G.cap(0.006, 0.03, 6), INK, { p: [0.062, 1.09, -0.27 + s * 0.032], r: [PI / 2 + s * 0.3, 0, 0], line: 0 }); } part(q, G.sphere(0.01, 8), INK, { p: [0.076, 1.055, -0.242], line: 0 });
    // かぎ皿
    part(q, G.lathe([[0, 0], [0.05, 0], [0.075, 0.02], [0.07, 0.024], [0.046, 0.006], [0, 0.006]], 18), 0x3f9a94, { p: [0.06, 0.91, 0.36], line: 0.7 }); part(q, G.torus(0.018, 0.004), GOLD, { p: [0.05, 0.92, 0.36], r: [PI / 2, 0, 0], line: 0.4 }); part(q, G.box(0.01, 0.004, 0.05), GOLD, { p: [0.07, 0.922, 0.375], r: [0, 0.6, 0], line: 0.4 }); }
  thing('brush', [-2.24, 0.91, 2.42], [0, 0.35, 0], q => { part(q, G.round(0.062, 0.19, 0.026, 0.028), 0xa8623a, { p: [0, 0.045, 0], r: [-PI / 2, 0, 0], line: 0.8 }); for (let i = 0; i < 7; i++) for (const s of [-1, 0, 1]) part(q, G.cyl(0.0085, 0.01, 0.034, 6), i % 2 ? 0x35281f : 0x4a382b, { p: [s * 0.018, 0.017, -0.072 + i * 0.024], line: 0.3 }); part(q, G.sphere(0.006, 8), GOLD, { p: [0, 0.06, 0.075], line: 0.3 }); });
  thing('sandal', [-1.02, 0, 2.3], [0, PI + 0.12, 0], q => shoePair(q, 'sandal'));
  thing('sneaker', [-1.42, 0, 2.34], [0, PI - 0.25, 0], q => shoePair(q, 'sneaker'));
  const mud = live(group(null)), gloss = live(group(null));
  thing('shoesLeather', [-1.8, 0, 2.28], [0, PI + 0.06, 0], q => {
    shoePair(q, 'leather'); q.add(mud, gloss);
    for (const s of [-1, 1]) { const a = group(mud, [s * 0.075, 0, s * 0.012], [0, s * 0.09, 0]), b = group(gloss, [s * 0.075, 0, s * 0.012], [0, s * 0.09, 0]);
      for (const [x, y, z, r] of [[0.028, 0.045, 0.12, 0.022], [-0.034, 0.04, 0.07, 0.026], [0.005, 0.066, 0.1, 0.016], [-0.01, 0.035, 0.145, 0.02], [0.038, 0.05, 0.02, 0.018], [0.036, 0.045, -0.06, 0.028], [-0.036, 0.058, -0.05, 0.022], [0.0, 0.055, -0.128, 0.024], [-0.03, 0.03, 0.115, 0.018]]) part(a, G.sphere(r, 9), (x * 1000 | 0) % 2 ? 0xb58a58 : 0x9a7040, { p: [x, y, z], s: [1, 0.75, 1.1], line: 0.4 }); part(a, G.round(0.1, 0.29, 0.012, 0.045), 0x9a7040, { p: [0, 0.01, 0.005], r: [-PI / 2, 0, 0], line: 0.4 }); part(a, G.sphere(0.018, 8), 0x4f9a54, { p: [0.02, 0.082, 0.085], s: [1.2, 0.2, 0.7], r: [0.5, 0.6, 0], line: 0.4 }); // 葉っぱ
      part(b, G.sphere(0.02, 12), 0xfff0dc, { p: [-0.013, 0.0705, 0.106], s: [0.5, 0.2, 1.3], r: [0.42, 0.2, 0], line: 0 }); part(b, G.sphere(0.012, 10), 0xfff0dc, { p: [0.016, 0.0715, 0.1], s: [0.5, 0.25, 0.9], r: [0.4, 0, 0], line: 0 }); part(b, G.sphere(0.018, 10), 0xe0a27a, { p: [s * 0.0405, 0.07, -0.05], s: [0.16, 0.5, 1.6], line: 0 }); part(b, G.sphere(0.016, 10), 0xfff0dc, { p: [0, 0.075, -0.1325], s: [0.5, 1, 0.2], line: 0 }); }
    bake(mud, 0.5); bake(gloss, 0.5);
  });
  const leatherMesh = o.shoesLeather.children.find(m => m.isMesh && m.material.isMeshToonMaterial); leatherMesh.material = leatherMesh.material.clone(); // 色を変えるので、別に持つ
  // かさ立て（ねぎのかさ、つりざお）・長ぐつ
  { const q = group(st, [2.28, 0, 2.66]); part(q, G.cyl(0.14, 0.12, 0.46, 18), 0x4a6aa8, { p: [0, 0.23, 0] }); part(q, G.torus(0.14, 0.014), 0xf7c931, { p: [0, 0.46, 0], r: [PI / 2, 0, 0], line: 0.6 }); for (const [x, z, a, c] of [[-0.05, 0.02, 0.1, 0xd8443a], [0.05, -0.03, -0.12, 0x35313c], [0.0, 0.05, 0.02, 0xf59ab0]]) { part(q, G.cone(0.045, 0.5, 10), c, { p: [x, 0.42, z], r: [PI, 0, a], line: 0.7 }); part(q, G.cap(0.009, 0.12, 6), DARK, { p: [x - a * 0.35, 0.74, z], r: [0, 0, a], line: 0.5 }); part(q, G.torus(0.03, 0.009, PI, 12), DARK, { p: [x - a * 0.35 + 0.03, 0.81, z], line: 0.5 }); } }
  for (const s of [-1, 1]) { const q = group(st, [1.86 + s * 0.08, 0, 2.7], [0, PI + s * 0.1, 0]); part(q, G.cyl(0.06, 0.052, 0.26, 14), 0xf7c931, { p: [0, 0.18, 0] }); part(q, G.sphere(0.07, 12), 0xf7c931, { p: [0, 0.05, 0.05], s: [0.85, 0.7, 1.4] }); part(q, G.cyl(0.05, 0.05, 0.01, 14), 0x7a5a18, { p: [0, 0.312, 0], line: 0.4 }); }
  part(st, G.round(0.78, 0.5, 0.012, 0.03), 0x3f5a34, { p: [0, 0.007, 2.62], r: [-PI / 2, 0, 0], line: 0.6 }); pic('mat', 0.74, 0.44, [0, 0.0142, 2.62], [-PI / 2, 0, PI]);
  pic('board', 0.86, 0.76, [1.28, 1.52, 2.985], [0, PI, 0]); pic('plug', 0.24, 0.3, [-0.92, 1.62, 2.985], [0, PI, 0.05]); pic('letters', 0.4, 0.23, [2.0, 0.018, 2.35], [-PI / 2, 0, 2.6]);
  // 外（アパートのろうか）
  { const q = group(st, [0, 0, 0]); part(q, G.box(3.6, 0.1, 1.35), 0xa8a49c, { p: [0, -0.06, 3.75], line: 0 }); part(q, G.box(3.6, 0.1, 1.4), 0xe4d8c0, { p: [0, 2.5, 3.8], line: 0 }); for (const s of [-1, 1]) part(q, G.box(0.1, 2.6, 2.6), 0xe4d0a8, { p: [s * 1.8, 1.2, 4.4], line: 0 }); part(q, G.box(3.6, 0.08, 0.1), 0x4a6aa8, { p: [0, 1.05, 4.38] }); part(q, G.box(3.6, 0.06, 0.06), 0x4a6aa8, { p: [0, 0.12, 4.38], line: 0.7 }); for (let i = 0; i < 19; i++) part(q, G.box(0.03, 0.92, 0.03), 0x6a8ac8, { p: [-1.62 + i * 0.18, 0.58, 4.38], line: 0.6 }); }
  pic('town', 3.7, 2.7, [0, 1.6, 5.6], [0, PI, 0], 1); pic('zen', 3.7, 1.5, [0, 2.93, 4.95], [PI / 2, 0, 0], 1); part(st, G.box(3.6, 3, 0.1), 0x7a5a78, { p: [0, -1.2, 5.6], line: 0 });
  // ドア：ちょうつがいは x=0.48。o.door の原点はドアノブ
  for (const x of [-0.5, 0.5]) part(st, G.box(0.07, 2.14, 0.16), DARK, { p: [x, 1.07, 3.03] }); part(st, G.box(1.07, 0.07, 0.16), DARK, { p: [0, 2.12, 3.03] });
  const hinge = group(g, [0.46, 0, 3.04]); { const KX = -0.8, KY = 1.0, KZ = -0.05;
    thing('door', [KX, KY, KZ], null, q => {
      part(q, G.box(0.92, 2.07, 0.05), 0x3f7d72, { p: [-0.46 - KX, 1.045 - KY, -KZ] }); for (const [y, h] of [[0.42, 0.52], [1.55, 0.7]]) for (const z of [-1, 1]) part(q, G.round(0.62, h, 0.02, 0.03), 0x57988c, { p: [-0.46 - KX, y - KY, -KZ + z * 0.027], line: 0.7 });
      part(q, G.cyl(0.022, 0.022, 0.012, 14), GOLD, { p: [-0.46 - KX, 0.58, -KZ - 0.042], r: [PI / 2, 0, 0], line: 0.6 }); for (const z of [-1, 1]) { part(q, G.cyl(0.036, 0.036, 0.014, 16), GOLD, { p: [0, 0, -KZ + z * 0.032], r: [PI / 2, 0, 0], line: 0.7 }); part(q, G.cap(0.013, 0.1, 8), GOLD, { p: [0.045, 0, -KZ + z * 0.07], r: [0, 0, PI / 2], line: 0.7 }); part(q, G.cap(0.011, 0.02, 8), GOLD, { p: [0, 0, -KZ + z * 0.052], r: [PI / 2, 0, 0], line: 0.5 }); } part(q, G.box(0.05, 0.03, 0.02), GOLD, { p: [0, 0.13, -0.0], line: 0.6 }); part(q, G.box(0.2, 0.045, 0.012), GOLD, { p: [-0.46 - KX, 0.02, -KZ - 0.04], line: 0.6 });
    }, hinge); }

  // ---------------------------------------------------------------- 焼く。鏡の中は同じ形を使いまわす
  bake(st, 0.8, { twin: { to: mw, near: 2.6, min: 0.012 } }); outline(g);
  const joint = (list, parent) => { const P = [], U = [], I = []; list.forEach(([q], i) => { P.push(...q.attributes.position.array); U.push(...q.attributes.uv.array); I.push(...Array.from(q.index.array, k => k + i * 4)); }); const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); m.setIndex(I); const x = new THREE.Mesh(m, art); parent.add(x); return x; };
  const inPic = joint(dec.filter(d => !d[1]), g); joint(dec.filter(d => d[1]), g);
  for (const m of [inPic, F1, F2]) mw.add(m.clone());

  // ---------------------------------------------------------------- 歩ける所
  const floor = [{ x0: -2.6, x1: 2.6, z0: -3, z1: 2.95 }, { x0: -0.42, x1: 0.42, z0: 2.9, z1: 4.2 }];
  const doorBar = { x0: -0.6, x1: 0.6, z0: 2.95, z1: 3.12 };
  const solid = [
    { x0: -2.6, x1: -1.42, z0: -3, z1: -0.82 },      // ベッド
    { x0: -1.2, x1: -0.78, z0: -3, z1: -2.5 },       // 植木
    { x0: -0.17, x1: 1.27, z0: -3, z1: -2.29 },      // 机
    { x0: -0.68, x1: -0.16, z0: -2.28, z1: -1.76 },  // いす
    { x0: 1.98, x1: 2.6, z0: -2.96, z1: -0.94 },     // クローゼット
    { x0: -2.6, x1: -2.03, z0: -0.35, z1: 1.05 },    // たんす
    { x0: -2.6, x1: -2.18, z0: 1.05, z1: 1.74 },     // 本だな
    { x0: 2.3, x1: 2.6, z0: 0.1, z1: 1.8 },          // コートかけ
    { x0: -2.6, x1: -2.12, z0: 1.96, z1: 2.95 },     // くつ箱
    { x0: 1.7, x1: 2.6, z0: 2.5, z1: 2.95 },         // かさ立て
    doorBar,
  ];

  const val = { clock: 1020, closet: 0, door: 0, shine: 0, pump: 0, wear };
  const col = new THREE.Color();
  const act = {
    clock: v => { minute.rotation.z = -(v % 60) / 60 * 2 * PI; hour.rotation.z = -(v % 720) / 720 * 2 * PI; },
    closet: v => { for (const [a, b, s] of leaves) { a.rotation.y = s * v * 1.5; b.rotation.y = -s * v * 3.0; } },
    door: v => { hinge.rotation.y = v * 1.75; doorBar.x0 = v > 0.6 ? 99 : -0.6; doorBar.x1 = v > 0.6 ? 99 : 0.6; },
    shine: v => { mud.visible = v < 0.99; for (const m of mud.children) if (m.isMesh) m.geometry.setDrawRange(0, Math.ceil(m.geometry.index.count / 3 * (1 - v)) * 3); gloss.visible = v > 0.15; gloss.scale.set(1, mix(0.94, 1, v), 1); leatherMesh.material.color.copy(col.setScalar(mix(0.62, 1.25, v))); },
    pump: v => { pump.position.y = 0.112 - v * 0.012; },
    wear: v => { Object.assign(wear, v); dress(); },
    me: v => { if (!v) { me.auto = true; return; } Object.assign(me, v, { auto: false }); },
  };
  const set = (n, v) => { if (!act[n]) return; if (n !== 'wear' && n !== 'me') val[n] = v = typeof v === 'number' ? v : +v || 0; act[n](v); };
  for (const n of ['clock', 'closet', 'door', 'shine', 'pump']) set(n, val[n]);
  return { g, spawn: { p: [0, 0], yaw: 0 }, floor, solid, o, set, get: n => val[n], update: dt => { for (const f of ticks) f(dt); } };
}
