// 家の外側:敷地、道路、近所、外壁、窓、階段、屋根、庭の物。間取り(layouts.js)から呼ぶ
import * as THREE from 'three';
import { F1, F2 } from './util.js';
import { textTexture } from './textures.js';
import { lambert, mergeBy } from './world.js';
import { V, ANG } from './kit.js';

const PI = Math.PI;
export function makeShell(K) {
  const { W, C, M, rng, info, at } = K, S = {};
  const b = (x, y, z, w, h, d, m, o) => W.on(x, y, z, w, h, d, m, o);

  // ---------- 敷地・道路・塀・門・近所 ----------
  S.site = ({ plot: [px0, px1], fp: [x0, x1, z0, z1], gate = 0, gap = [5.3, px1], stones, gravel = [] }) => {
    b(0, -0.12, 0, 90, 0.1, 90, M('grass')); b(0, -0.03, 12, 90, 0.03, 5.4, M('asphalt')); b(0, 0.001, 9.55, 90, 0.012, 0.14, C.white);
    W.surface(-45, 45, -45, 45, 0, 'grass'); W.surface(-45, 45, 9.3, 15, 0, 'road');
    for (const [a, c, d, e] of gravel) { b((a + c) / 2, -0.015, (d + e) / 2, c - a, 0.03, e - d, M('gravel')); W.surface(a, c, d, e, 0, 'gravel'); }
    for (const [x, z] of stones) { b(x + rng.range(-0.05, 0.05), -0.01, z, 0.78, 0.045, 0.5, M('concrete'), { r: 0.03, ry: rng.range(-0.06, 0.06) }); W.surface(x - 0.5, x + 0.5, z - 0.4, z + 0.4, 0, 'stone'); }
    b((gap[0] + px1) / 2, -0.015, 6.2, px1 - gap[0], 0.03, 6.0, M('concrete')); W.surface(gap[0], px1, 3.3, 9.3, 0, 'stone');
    const fence = (axis, fixed, from, to) => { const l = to - from, mid = (from + to) / 2, [x, z, w, d] = axis === 'x' ? [mid, fixed, l, 0.15] : [fixed, mid, 0.15, l], fc = W.on(x, 0, z, w, 1.2, d, M('block'), { solid: true, noShadow: true }); fc.fence = true; fc.top = 1.26; b(x, 1.2, z, w + 0.03, 0.06, d + 0.05, M('concrete')); };
    fence('x', -6.5, px0, px1); fence('z', px0, -6.5, 9.2); fence('z', px1, -6.5, 9.2); fence('x', 9.2, px0, gate - 0.8); if (gap[0] > gate + 0.9) fence('x', 9.2, gate + 0.8, gap[0]);
    for (const s of [-1, 1]) { W.on(gate + s * 0.95, 0, 9.2, 0.34, 1.45, 0.32, M('plaster'), { solid: true, noShadow: true }); b(gate + s * 0.95, 1.45, 9.2, 0.42, 0.05, 0.4, M('concrete')); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b(gate + s * 0.72, 0.06, 9.1 - i * 0.12, 0.02, 0.95, 0.02, C.black);
    for (const s of [-1, 1]) for (const y of [0.12, 0.95]) b(gate + s * 0.72, y, 8.8, 0.025, 0.03, 0.72, C.black);
    // 表札・インターホン・郵便受け
    const gx = gate - 0.95; K.poster(gx, 1.2, 9.366, 0.2, 0.3, [info.surname[0], info.surname.slice(1)], { w: 110, h: 160, bg: '#e9e2cf', size: 56, border: '#5a4632' }, 's'); K.act('nameplate', '表札', [gx, 1.2, 9.4], { reach: 2.4 });
    const ix = gate + 0.95; b(ix, 1.02, 9.375, 0.1, 0.17, 0.03, C.metal, { r: 0.008 }); W.cyl(ix, 1.13, 9.385, 0.014, 0.012, C.blackGloss, { rx: PI / 2 }); W.cyl(ix, 1.055, 9.39, 0.016, 0.01, C.white, { rx: PI / 2 });
    K.act('chime', 'インターホン', [ix, 1.1, 9.4], { gate: true, reach: 1.9 });
    b(ix, 0.45, 9.4, 0.3, 0.32, 0.12, C.red, { r: 0.02 }); b(ix, 0.68, 9.462, 0.22, 0.02, 0.006, C.black); info.postPos = V(ix, 0.62, 9.47);
    // 電柱・電線・街灯・カーブミラー
    W.cyl(-7, 0, 9.55, 0.14, 8.5, M('concrete'), { solid: true }); W.cyl(9.6, 0, 9.55, 0.14, 8.5, M('concrete'));
    for (const y of [8.2, 7.8, 7.0]) W.cyl(1.3, y - 8.3, 9.55 + (y - 7.8) * 0.3, 0.012, 16.6, C.black, { rz: PI / 2, seg: 4 }), b(1.3, y, 9.55, 0.001, 0.001, 0.001, C.black);
    for (const x of [-7, 9.6]) { b(x, 7.7, 9.55, 0.1, 0.1, 1.2, C.metal); W.cyl(x + 0.22, 6.6, 9.6, 0.17, 0.6, C.gray); }
    b(-7, 5.6, 9.85, 0.08, 0.08, 0.7, C.gray); b(-7, 5.55, 10.2, 0.3, 0.09, 0.2, M(0xfff2cc, { emissive: 0x554422 }), { r: 0.03 }); info.streetLamp = V(-7, 5.3, 10.2);
    W.cyl(8.9, 0, 9.6, 0.035, 2.5, C.orange); W.geo(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 20), 8.9, 2.6, 9.6, C.orange, { rx: PI / 2 - 0.15 }); W.geo(new THREE.CylinderGeometry(0.26, 0.26, 0.055, 20), 8.9, 2.6, 9.605, C.mirror, { rx: PI / 2 - 0.15 });
    b(-3.4, 0, 9.45, 0.4, 0.02, 0.3, C.gray); W.cyl(4.2, -0.005, 11.4, 0.32, 0.012, C.gray, { seg: 20 });
    // 近所の家
    const lit = M(0xffd99a, { emissive: 0x7a5a20 }), dark = M(0x2b3844, { shine: 90 }), frame = C.metal;
    const house = (x, z, w, d, h, wall, roof, face) => {
      if (z < 12) W.addCollider(x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2, true).wall = true;
      b(x, 0, z, w, h, d, M(wall)); for (const s of [-1, 1]) W.box(x, h + d * 0.115, z + s * d / 4, w + 0.7, 0.12, d / 2 + 0.55, M(roof), { rx: s * 0.42 }); S.gable(x - w / 2, x + w / 2, z, d, h, d * 0.223, wall);
      for (const i of [-1, 1]) for (const k of [0, 1]) { if (h < 4 && k) continue; const y = 0.95 + k * 2.4, on = rng.chance(0.25) ? lit : dark; const [wx, wz, ww, wd] = face === 'x+' || face === 'x-' ? [x + (face === 'x+' ? 1 : -1) * (w / 2 + 0.02), z + i * d / 4, 0.05, 1.3] : [x + i * w / 4, z + (face === 'z+' ? 1 : -1) * (d / 2 + 0.02), 1.4, 0.05]; b(wx, y, wz, ww, 1.0, wd, on); const t = 0.05; b(wx, y - t, wz, ww + (ww > 0.5 ? 0.1 : 0.03), t, wd + (wd > 0.5 ? 0.1 : 0.03), frame); b(wx, y + 1.0, wz, ww + (ww > 0.5 ? 0.1 : 0.03), t, wd + (wd > 0.5 ? 0.1 : 0.03), frame); b(wx, y, wz, ww > 0.5 ? 0.05 : ww + 0.03, 1.0, wd > 0.5 ? 0.05 : wd + 0.03, frame); }
    };
    house(px0 - 6, -1, 8, 8, 5, 'siding', 'roof', 'x+'); house(px1 + 6.4, 0, 8, 8.5, 5.1, 'plasterGray', 'roofBrown', 'x-'); house(-7, -12.6, 9, 7.5, 5, 'plaster', 'roof', 'z+'); house(5.5, -12.8, 8.5, 7.5, 2.9, 'siding', 'roofBrown', 'z+');
    house(-12.5, 19, 9, 7.5, 5, 'plaster', 'roofBrown', 'z-'); house(-0.5, 19.5, 9, 7.5, 5.3, 'sidingBrick', 'roof', 'z-'); house(11.5, 19, 9, 7.5, 5, 'plasterGray', 'roof', 'z-');
    info.fp = [x0, x1, z0, z1]; info.plot = [px0, px1]; info.gate = gate;
  };
  // 三角の妻壁
  S.gable = (x0, x1, z, d, y, rise, mat) => { for (const [x, s] of [[x0, -1], [x1, 1]]) { const g = new THREE.BufferGeometry(), p = [[x, y, z - d / 2], [x, y, z + d / 2], [x, y + rise, z]], q = s > 0 ? [1, 0, 2] : [0, 1, 2]; g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((i) => p[i]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([s, 0, 0, s, 0, 0, s, 0, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.flatMap((i) => [p[i][2] / 1.6, p[i][1] / 1.6]), 2)); W.addStatic(g, M(mat)); } };
  S.roof = ([x0, x1, z0, z1], y, mat, wall, o = {}) => {
    const d = z1 - z0, zc = (z0 + z1) / 2, xc = (x0 + x1) / 2, pitch = o.pitch || 0.3, over = o.over || 0.65, half = d / 2 + over, len = half / Math.cos(pitch), rise = half * Math.tan(pitch), oy = y - over * Math.tan(pitch);
    for (const s of [-1, 1]) { W.box(xc, oy + rise / 2 + 0.06, zc + s * half / 2, x1 - x0 + 1.0, 0.12, len, M(mat), { rx: s * pitch }); b(xc, oy - 0.06, zc + s * half, x1 - x0 + 1.0, 0.14, 0.05, C.wwood); W.geo(new THREE.CylinderGeometry(0.055, 0.055, x1 - x0 + 1.0, 8), xc, oy - 0.02, zc + s * (half + 0.07), C.brown, { rz: PI / 2 }); }
    W.geo(new THREE.CylinderGeometry(0.11, 0.11, x1 - x0 + 1.06, 10), xc, oy + rise + 0.1, zc, M(mat), { rz: PI / 2 }); S.gable(x0 - 0.12, x1 + 0.12, zc, d + 0.2, y, (d / 2 + 0.1) * Math.tan(pitch), wall);
    for (const [x, z] of [[x1 + 0.17, z1 + 0.14], [x0 - 0.17, z0 - 0.14]]) W.cyl(x, 0, z, 0.04, oy, C.brown, { seg: 8 });
    // アンテナ
    if (o.antenna !== false) { W.cyl(xc + 2, oy + rise, zc, 0.018, 1.3, C.metal, { seg: 6 }); for (let i = 0; i < 6; i++) b(xc + 2 - 0.35 + i * 0.14, oy + rise + 1.2, zc, 0.012, 0.012, 0.6 - i * 0.05, C.metal); b(xc + 2, oy + rise + 1.2, zc, 0.8, 0.014, 0.014, C.metal); }
  };

  // ---------- 外壁と窓 ----------
  S.outer = (axis, fixed, out, from, to, y0, y1, ops, mat = 'siding', skirt = 0) => {
    W.wall(axis, fixed, from, to, y0, y1, M('wall'), ops);
    W.wall(axis, fixed + out * 0.085, from - 0.1, to + 0.1, y0 - skirt, y1 + 0.02, M(mat), ops.map((o) => ({ ...o, b: (o.b || 0) + skirt, t: o.t + skirt })), 0.06, false);
    // 基礎
    if (y0 < 1) { const [x, z, w, d] = axis === 'x' ? [(from + to) / 2, fixed + out * 0.06, to - from + 0.2, 0.12] : [fixed + out * 0.06, (from + to) / 2, 0.12, to - from + 0.2]; b(x, 0, z, w, Math.max(0.05, y0 - skirt - 0.02), d, M('concrete')); }
    for (const o of ops) if (o.closed) S.pane(axis, fixed, out, y0, o);
  };
  const winInfo = (axis, fixed, out, y0, o) => { if (o.room) info.windows.push({ room: o.room, area: o.w * (o.t - (o.b || 0)), pos: axis === 'x' ? V(o.c, y0 + ((o.b || 0) + o.t) / 2, fixed - out * 0.55) : V(fixed - out * 0.55, y0 + ((o.b || 0) + o.t) / 2, o.c), out: axis === 'x' ? V(o.c, y0 + ((o.b || 0) + o.t) / 2, fixed + out * 0.12) : V(fixed + out * 0.12, y0 + ((o.b || 0) + o.t) / 2, o.c), floor: y0 > 2.8 ? 1 : 0 }); };
  // 閉まったままの窓(引き違い)
  S.pane = (axis, fixed, out, y0, o) => {
    const h = o.t - o.b, y = y0 + o.b, f = at(axis === 'x' ? o.c : fixed, y, axis === 'x' ? fixed : o.c, axis === 'x' ? (out > 0 ? 's' : 'n') : out > 0 ? 'e' : 'w');
    const fr = o.frame ? M(o.frame) : C.frame; f.b(0, 0, 0, o.w, h, 0.01, o.frost ? M(0xe4eeee, { transparent: true, opacity: 0.75 }) : C.glass);
    for (const dy of [0, h - 0.04]) f.b(0, dy, 0.02, o.w + 0.06, 0.045, 0.1, fr); for (const s of [-1, 1]) f.b(s * o.w / 2, 0, 0.02, 0.045, h, 0.1, fr); f.b(0, 0, 0.005, 0.045, h, 0.04, fr); f.b(o.w * 0.02, h * 0.5, -0.03, 0.025, 0.07, 0.03, C.metal);
    f.b(0, -0.035, 0.12, o.w + 0.14, 0.03, 0.1, fr); if (o.eave) f.b(0, h + 0.1, 0.24, o.w + 0.4, 0.05, 0.4, C.frame, { rx: 0.12 });
    const q = f.p(0, 0, 0), hw = axis === 'x' ? o.w / 2 : 0.05, hd = axis === 'x' ? 0.05 : o.w / 2; W.addCollider(q[0] - hw, q[0] + hw, y, y + h, q[2] - hd, q[2] + hd, false).pane = true; winInfo(axis, fixed, out, y0, o);
  };
  S.win = (c, w, bt = 1.0, t = 1.9, room, o = {}) => ({ c, w, b: bt, t, closed: true, room, ...o });
  S.gap = (c, w = 1.8, room) => ({ c, w, b: 0, t: 2.0, room });
  // 掃き出し窓:2枚のうち片方だけが動く
  S.sliding = (axis, fixed, out, c, y0, name, room, o = {}) => {
    const face = axis === 'x' ? (out > 0 ? 's' : 'n') : out > 0 ? 'e' : 'w', f = at(axis === 'x' ? c : fixed, y0, axis === 'x' ? fixed : c, face), frame = o.frame || 0x9aa0a6, fm = M(frame, { shine: 40 }), k = axis === 'x' ? 1 : -1;
    f.b(-0.45, 0.05, -0.03, 0.86, 1.92, 0.01, C.glass); for (const dx of [-0.43, 0.43]) f.b(-0.45 + dx, 0, -0.03, 0.045, 2.0, 0.04, fm); f.b(-0.45, 0, -0.03, 0.9, 0.09, 0.04, fm); f.b(-0.45, 1.95, -0.03, 0.9, 0.05, 0.04, fm); f.b(-0.45, 0.84, -0.03, 0.9, 0.03, 0.035, fm);
    f.b(0, -0.02, 0, 1.84, 0.025, 0.14, fm); f.b(0, 1.985, 0.02, 1.86, 0.03, 0.14, fm); for (const s of [-1, 1]) f.b(s * 0.915, 0, 0.02, 0.035, 2.0, 0.14, fm);
    if (o.shutter !== false) { f.b(0, 2.03, 0.19, 1.95, 0.26, 0.2, M(0xcfcabd), { r: 0.02 }); for (const s of [-1, 1]) f.b(s * 0.96, 0, 0.16, 0.05, 2.05, 0.06, M(0xcfcabd)); }
    const q = f.p(-0.45, 0, 0), hw = axis === 'x' ? 0.45 : 0.05, hd = axis === 'x' ? 0.05 : 0.45; W.addCollider(q[0] - hw, q[0] + hw, y0, y0 + 2, q[2] - hd, q[2] + hd, false).pane = true;
    winInfo(axis, fixed, out, y0, { c: axis === 'x' ? q[0] : q[2], w: 1.8, b: 0.6, t: 2.0, room });
    const p = f.p(0.45, 0, 0), sgn = axis === 'x' ? (out > 0 ? -1 : 1) : out > 0 ? 1 : -1;
    return W.door({ axis, fixed, c: axis === 'x' ? p[0] : p[2], w: 0.9, y0, h: 2.0, glass: true, name, exterior: true, dir: sgn, offset: out * 0.04, frame });
  };
  // 人が通れる小窓(ゲーム上の表現:選ぶとよじ登る)
  S.smallWin = (id, name, axis, fixed, out, c, w, inPos, o = {}) => {
    info.small.push({ id, name, axis, fixed, out, c, w, in: inPos, bt: o.b ?? 1.0, t: o.t ?? 1.65, frost: o.frost !== false }); return { c, w, b: o.b ?? 1.0, t: o.t ?? 1.65 };
  };
  S.finishSmall = () => { for (const s of info.small) {
    const e = info.entries.find((q) => q.id === s.id), h = s.t - s.bt, f = at(s.axis === 'x' ? s.c : s.fixed, F1 + s.bt, s.axis === 'x' ? s.fixed : s.c, s.axis === 'x' ? (s.out > 0 ? 's' : 'n') : s.out > 0 ? 'e' : 'w');
    f.b(e.open ? s.w * 0.27 : 0, 0.02, 0.05, e.open ? s.w * 0.46 : s.w, h - 0.04, 0.02, s.frost ? M(0xdbe8ea, { transparent: true, opacity: 0.7 }) : C.glass); for (const dy of [-0.02, h - 0.02]) f.b(0, dy, 0.05, s.w + 0.08, 0.045, 0.12, C.frame); for (const k of [-1, 1]) f.b(k * s.w / 2, 0, 0.05, 0.04, h, 0.12, C.frame); for (let i = 1; i < 4 && !e.open; i++) f.b(-s.w / 2 + i * s.w / 4, 0, 0.14, 0.014, h, 0.014, C.metal);
    const q = f.p(0, 0, 0), hw = s.axis === 'x' ? s.w / 2 : 0.05, hd = s.axis === 'x' ? 0.05 : s.w / 2; W.addCollider(q[0] - hw, q[0] + hw, F1 + s.bt, F1 + s.t, q[2] - hd, q[2] + hd, !e.open);
  } };

  // ---------- 床・階段・手すり ----------
  S.floor = (x0, x1, z0, z1, y, mat, kind) => { b((x0 + x1) / 2, y - 0.06, (z0 + z1) / 2, x1 - x0, 0.06, z1 - z0, M(mat)); W.surface(x0, x1, z0, z1, y, kind); };
  // 畳敷き:部屋の大きさに合わせて並べる
  S.tatami = (x0, x1, z0, z1, y, green) => {
    const w = x1 - x0, d = z1 - z0, m = M('tatami', green ? { color: 0xdfe8c8 } : {}), put = (x, z, a, c, turn) => { const g = new THREE.BoxGeometry(turn ? c : a, 0.03, turn ? a : c); if (turn) g.rotateY(PI / 2); W.geo(g, x, y - 0.015, z, m); };
    b((x0 + x1) / 2, y - 0.08, (z0 + z1) / 2, w, 0.05, d, M('floorDark'));
    const nx = Math.max(2, Math.round(w / 0.92)), cw = w / nx, half = d / 2; // 縦向きの列。両端は横向きで変化をつける
    for (let i = 0; i < nx; i++) { const x = x0 + cw * (i + 0.5), sh = i % 2 ? d * 0.5 : d * 0.5; if (d > 2.6 && i % 2) { const q = d / 4; put(x, z0 + q / 2, cw, q, false); put(x, z0 + q + d / 4, cw, half, false); put(x, z1 - q / 2, cw, q, false); } else { put(x, z0 + sh / 2, cw, sh, false); put(x, z0 + sh + (d - sh) / 2, cw, d - sh, false); } }
    W.surface(x0, x1, z0, z1, y, 'tatami');
  };
  S.slab = (x0, x1, z0, z1, mat, kind) => { b((x0 + x1) / 2, 2.8, (z0 + z1) / 2, x1 - x0, 0.05, z1 - z0, M('ceiling')); b((x0 + x1) / 2, F2 - 0.06, (z0 + z1) / 2, x1 - x0, 0.06, z1 - z0, M(mat)); W.addCollider(x0, x1, 2.82, F2 - 0.01, z0, z1, true).wall = true; W.surface(x0, x1, z0, z1, F2, kind); };
  // 北(-z)へのぼる階段。x 中心、z0 が下の口
  S.stairs = (x, z0, w = 1.0) => {
    const run = 3.6;
    for (let i = 0; i < 14; i++) { const z = z0 - (i + 0.5) * (run / 14), top = F1 + (i + 1) * (2.8 / 14); b(x, Math.max(F1, top - 0.42), z, w, Math.min(0.42, top - F1) - 0.03, run / 14, C.wwood); b(x, top - 0.032, z + 0.015, w, 0.032, run / 14 + 0.03, C.oak, { r: 0.01 }); b(x, top - 0.001, z + run / 28 + 0.005, w - 0.1, 0.004, 0.025, C.dark); }
    W.surface(x - w / 2, x + w / 2, z0 - run, z0, (px, pz) => F1 + ((z0 - pz) / run) * 2.8, 'stairs');
    W.geo(new THREE.CylinderGeometry(0.02, 0.02, Math.hypot(run, 2.8), 8), x + w / 2 - 0.09, F1 + 1.4 + 0.85, z0 - run / 2, C.oak, { rx: -Math.atan2(run, 2.8) });
    info.stairs = { x, z0, z1: z0 - run, w };
  };
  S.rail = (axis, fixed, from, to, y) => { const len = to - from, mid = (from + to) / 2, [x, z, w, d] = axis === 'x' ? [mid, fixed, len, 0.06] : [fixed, mid, 0.06, len]; b(x, y + 0.92, z, w, 0.045, d, C.oak, { r: 0.015 }); b(x, y, z, w, 0.05, d, C.oak); for (let p = from + 0.1; p < to; p += 0.13) W.cyl(axis === 'x' ? p : fixed, y, axis === 'x' ? fixed : p, 0.013, 0.93, C.oak, { seg: 6 }); W.addCollider(x - w / 2, x + w / 2, y, y + 1.0, z - d / 2, z + d / 2, false); };
  S.tataki = (x0, x1, z0, z1) => { b((x0 + x1) / 2, 0.02, (z0 + z1) / 2, x1 - x0, 0.08, z1 - z0, M('genkan')); W.surface(x0, x1, z0, z1 + 0.1, 0.1, 'stone'); b((x0 + x1) / 2, 0.1, z0 + 0.03, x1 - x0, 0.3, 0.07, C.oak); b((x0 + x1) / 2, F1 - 0.03, z0 + 0.02, x1 - x0, 0.035, 0.14, C.oak, { r: 0.012 }); b((x0 + x1) / 2, 0.101, z1 - 0.28, 0.75, 0.014, 0.42, M('carpet', { color: 0x7d6a55 })); info.tataki = [x0, x1, z0, z1]; };
  // 部屋の登録と仕上げ
  S.room = (name, floor, r, key, fin, o = {}) => { const room = { name, floor, x0: r[0], x1: r[1], z0: r[2], z1: r[3], key, litter: o.litter ?? 0 }; info.rooms.push(room); if (fin) W.finish(...r, floor ? F2 : F1, floor ? (o.top || 5.6) : 2.8, fin); return room; };
  S.idoor = (axis, fixed, c, w, y, mat, name, dir = 1, off = 0.075) => W.door({ axis, fixed, c, w: w + 0.04, y0: y, h: 2.0, mat: typeof mat === 'string' ? M(mat) : mat, name, dir, offset: off, handle: !/fusuma|shoji/.test(mat) });
  S.engawa = (x, z, w = 2.1) => { for (let i = 0; i < 5; i++) b(x, 0.2, z + 0.13 + i * 0.105, w, 0.05, 0.098, C.oak, { r: 0.008 }); for (const s of [-1, 1]) for (const dz of [0.15, 0.52]) b(x + s * (w / 2 - 0.12), 0, z + dz, 0.07, 0.2, 0.07, C.oak); W.contact(x, 0, z + 0.33, w, 0.6, 0.08); W.surface(x - w / 2, x + w / 2, z + 0.08, z + 0.7, 0.25, 'wood'); b(x, 0, z + 0.95, 0.75, 0.14, 0.4, M('concrete'), { r: 0.05 }); };

  // ベランダ
  S.veranda = (x0, x1, z0, z1, mat = 'siding') => {
    b((x0 + x1) / 2, F2 - 0.18, (z0 + z1) / 2, x1 - x0 + 0.2, 0.18, z1 - z0 + 0.1, M('plasterGray')); W.surface(x0, x1, z0, z1, F2, 'stone');
    for (const [axis, fixed, from, to] of [['x', z1 - 0.02, x0, x1], ['z', x0, z0 + 0.05, z1], ['z', x1, z0 + 0.05, z1]]) { const len = to - from, mid = (from + to) / 2, [x, z, w, d] = axis === 'x' ? [mid, fixed, len + 0.1, 0.1] : [fixed, mid, 0.1, len]; b(x, F2 - 0.18, z, w, 0.95, d, M(mat)); b(x, F2 + 0.77, z, w + 0.03, 0.03, d + 0.03, C.frame); b(x, F2 + 0.98, z, w, 0.05, 0.05 + (d > 0.5 ? d - 0.05 : 0), C.frame, { r: 0.012 }); for (let p = from + 0.3; p < to; p += 0.9) b(axis === 'x' ? p : fixed, F2 + 0.78, axis === 'x' ? fixed : p, 0.035, 0.2, 0.035, C.frame); W.addCollider(x - w / 2, x + w / 2, F2, F2 + 1.0, z - d / 2, z + d / 2, false); }
  };
  // 物干し。取り込める洗濯物は1つのまとまり
  S.dryer = (x0, x1, y, z, base, n = 6) => {
    const mid = (x0 + x1) / 2; W.geo(new THREE.CylinderGeometry(0.014, 0.014, x1 - x0, 8), mid, y, z, C.metal, { rz: PI / 2 }); for (const x of [x0 + 0.15, x1 - 0.15]) { W.cyl(x, base, z, 0.018, y - base + 0.05, C.metal, { seg: 7 }); W.cyl(x, base, z, 0.14, 0.07, C.gray, { seg: 12 }); }
    const parts = [], g = new THREE.Group(); for (let i = 0; i < n; i++) K.laundry(x0 + 0.45 + i * (x1 - x0 - 0.9) / Math.max(1, n - 1), y, z, rng.range(-0.25, 0.25), parts); mergeBy(parts).forEach((m) => { m.castShadow = true; g.add(m); }); W.scene.add(g);
    info.laundry = { mesh: g, floor: base > 2 ? 1 : 0, pos: V(mid, y - 0.4, z) }; K.act('laundry', '洗濯物', [mid, y - 0.45, z], { reach: 2.6 });
  };

  // ---------- 庭の物 ----------
  S.shed = (x, z) => { const m = M(0x93a08e); W.on(x, 0.06, z, 1.3, 1.78, 1.5, m, { solid: true }); for (let i = 0; i < 9; i++) b(x + 0.655, 0.12, z - 0.65 + i * 0.163, 0.012, 1.66, 0.02, M(0x84917f)); b(x + 0.67, 0.8, z + 0.08, 0.02, 0.22, 0.03, C.black); b(x, 1.84, z, 1.46, 0.07, 1.66, C.gray, { rz: -0.03 }); b(x, 0, z, 1.2, 0.08, 1.4, M('concrete')); K.act('shed', '物置', [x + 0.7, 1.0, z], {}); };
  S.ac = (x, y, z, face) => { const f = at(x, y, z, face); f.r(0, 0.05, 0, 0.78, 0.55, 0.28, C.gloss, 0.015); for (const s of [-1, 1]) f.b(s * 0.28, 0, 0, 0.1, 0.06, 0.32, C.dark); f.geo(new THREE.CylinderGeometry(0.21, 0.21, 0.012, 20), -0.12, 0.33, 0.143, C.dark, { rx: PI / 2 }); for (let i = 1; i < 5; i++) f.torus(-0.12, 0.33, 0.152, 0.045 * i, 0.005, C.white, { seg: 16 }); for (const a of [0, PI / 2]) f.b(-0.12, 0.325, 0.152, a ? 0.01 : 0.42, a ? 0.42 : 0.01, 0.006, C.white); f.cyl(0.44, 0.15, -0.08, 0.028, 1.6, C.cream, { seg: 8 }); f.col(0, 0, 0, 0.8, 0.6, 0.32); info.acs.push(V(...f.p(0.42, 0.45, 0.12))); };
  S.heater = (x, z, face) => { const f = at(x, 0, z, face); f.r(0, 0.95, 0.09, 0.47, 0.62, 0.2, C.gloss, 0.015); f.b(0, 1.38, 0.195, 0.2, 0.08, 0.02, C.dark); f.b(0, 1.0, 0.195, 0.1, 0.02, 0.005, C.gray); for (const dx of [-0.14, -0.04, 0.08, 0.16]) f.cyl(dx, 0, 0.07, 0.013, 0.95, C.metal, { seg: 6 }); };
  S.trashcans = (x, z) => { for (const [dx, m] of [[0, C.blue], [0.46, C.green]]) W.movable({ name: 'ポリバケツ', kind: 'plastic', mass: 3.4, loud: 1.5 }, () => { W.cyl(x + dx, 0, z, 0.17, 0.55, m, { rt: 0.2, seg: 14, solid: true }); W.cyl(x + dx, 0.55, z, 0.215, 0.05, C.gray, { seg: 14 }); W.contact(x + dx, 0, z, 0.36, 0.36, 0.08); }); };
  S.bike = (x, z, ry = 0, m = C.red) => { W.movable({ name: '自転車', kind: 'bike', mass: 15, foot: [0.13, 0.2] }, () => {
    const f = at(x, 0, z, 's'), c = (a, d, r = 0.014, mm = m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...d), len = A.distanceTo(B), g = new THREE.CylinderGeometry(r, r, len, 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); const o = A.add(B).multiplyScalar(0.5); W.geo(g, x + o.x, o.y, z + o.z, mm); };
    for (const dz of [-0.5, 0.5]) { f.torus(0, 0.32, dz, 0.3, 0.018, C.black, { ry: PI / 2, seg: 22 }); f.torus(0, 0.32, dz, 0.275, 0.008, C.metal, { ry: PI / 2, seg: 22 }); for (let i = 0; i < 5; i++) { const a = i * PI / 5; c([0, 0.32 + Math.sin(a) * 0.27, dz + Math.cos(a) * 0.27], [0, 0.32 - Math.sin(a) * 0.27, dz - Math.cos(a) * 0.27], 0.0025, C.metal); } f.torus(0, 0.32, dz, 0.33, 0.012, m, { ry: PI / 2, arc: PI * 0.8, seg: 12 }); }
    c([0, 0.32, -0.5], [0, 0.3, -0.08]); c([0, 0.3, -0.08], [0, 0.72, -0.22]); c([0, 0.3, -0.08], [0, 0.62, 0.36]); c([0, 0.62, -0.18], [0, 0.72, 0.34]); c([0, 0.32, 0.5], [0, 0.95, 0.32]); c([0, 0.95, 0.32], [-0.26, 0.98, 0.2], 0.011, C.metal); c([0, 0.95, 0.32], [0.26, 0.98, 0.2], 0.011, C.metal); c([0, 0.72, -0.22], [0, 0.86, -0.27], 0.012, C.metal); f.soft(0, 0.85, -0.28, 0.17, 0.07, 0.25, C.black, { seg: 4 }); c([-0.1, 0.3, -0.08], [0.1, 0.3, -0.08], 0.012, C.black);
    c([0.02, 0.32, -0.46], [0.13, 0.01, -0.56], 0.008, C.metal); f.r(0, 0.68, 0.62, 0.32, 0.22, 0.26, M(0x9aa0a4, { transparent: true, opacity: 0.75 }), 0.02); W.contact(x, 0, z, 0.3, 1.5, 0.05); W.addCollider(x - 0.15, x + 0.15, 0, 0.9, z - 0.75, z + 0.75, false); }); info.bikePos = info.bikePos || V(x, 1.0, z + 0.25); if (!info.bikeAct) { info.bikeAct = true; K.act('bell', '自転車', [x, 0.98, z + 0.25], {}); }
  };
  S.car = (x, z, plate = ['品川 500', 'あ 12-34']) => {
    const g = new THREE.Group(), parts = [], body = M(rng.pick([0xf0f0ec, 0x2a2e36, 0x8fb4c9, 0xb0443c, 0x9aa0a6, 0xd9cfae]), { shine: 80 }), glass = M(0x1d2a36, { shine: 110 });
    const ex = (pts, depth, m, bevel) => { const s = new THREE.Shape(); pts.forEach(([a, c], i) => (i ? s.lineTo(a, c) : s.moveTo(a, c))); const q = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); q.translate(0, 0, -depth / 2 + bevel); q.rotateY(-PI / 2); parts.push([q, m]); };
    ex([[-1.6, 0.32], [-1.62, 0.9], [-1.5, 1.46], [-1.2, 1.56], [0.42, 1.56], [0.62, 1.48], [1.0, 1.02], [1.5, 0.92], [1.62, 0.76], [1.62, 0.32]], 1.5, body, 0.06); ex([[-1.4, 1.0], [-1.32, 1.42], [0.4, 1.46], [0.84, 1.03]], 1.52, glass, 0); W.box(0, 1.24, 0.86, 1.24, 0.5, 0.02, glass, { into: parts, rx: -0.72 }); W.box(0, 1.2, -1.635, 1.2, 0.4, 0.03, glass, { into: parts, rx: 0.16 });
    for (const s of [-1, 1]) { W.box(s * 0.763, 1.22, -0.42, 0.012, 0.46, 0.07, body, { into: parts }); W.box(s * 0.6, 0.76, 1.63, 0.26, 0.14, 0.06, M(0xf6f3dc, { emissive: 0x222014, shine: 100 }), { into: parts, r: 0.03 }); W.box(s * 0.66, 0.8, -1.65, 0.12, 0.34, 0.04, M(0xa32222, { shine: 90 }), { into: parts, r: 0.02 }); W.box(s * 0.86, 1.02, 0.66, 0.16, 0.13, 0.08, body, { into: parts, r: 0.03 }); W.box(s * 0.764, 0.86, 0.02, 0.014, 0.03, 0.14, C.metal, { into: parts }); W.box(s * 0.764, 0.86, -0.85, 0.014, 0.03, 0.14, C.metal, { into: parts }); for (const q of [-1.05, 1.05]) { W.geo(new THREE.CylinderGeometry(0.29, 0.29, 0.18, 20), s * 0.7, 0.29, q, C.black, { rz: PI / 2, into: parts }); W.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.19, 14), s * 0.705, 0.29, q, C.metal, { rz: PI / 2, into: parts }); } }
    W.box(0, 0.48, 1.65, 1.3, 0.16, 0.06, C.dark, { into: parts, r: 0.02 }); parts.push([new THREE.PlaneGeometry(0.33, 0.165).translate(0, 0.5, 1.685), lambert({ map: textTexture(plate, { w: 180, h: 90, size: 30, fg: '#1d5b35', font: 'sans-serif' }) })]);
    mergeBy(parts).forEach((m) => { m.castShadow = true; m.receiveShadow = true; g.add(m); }); const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.8).rotateX(-PI / 2), W.under); sh.position.y = 0.02; g.add(sh);
    g.position.set(x, 0, z); W.scene.add(g); info.car = g; info.carPos = V(x, 0.8, z); info.carCollider = W.addCollider(x - 0.8, x + 0.8, 0, 1.55, z - 1.65, z + 1.65, true); K.act('car', '車', [x - 0.8, 1.15, z + 0.1], { reach: 2.0 });
  };
  S.tree = (x, z, h = 1.5) => { W.cyl(x, 0, z, 0.11, h, C.brown, { rt: 0.07, seg: 9, solid: true }); for (const [dx, dy, dz, r] of [[0, 0.4, 0, 0.62], [-0.42, 0.15, 0.2, 0.42], [0.4, 0.25, -0.15, 0.45], [0.1, 0.8, 0.1, 0.42]]) W.bush(x + dx, h + dy, z + dz, r, C.leaf); W.contact(x, 0, z, 0.8, 0.8, 0.4); };
  S.hedge = (list) => { for (const [x, z, r] of list) { W.bush(x, r * 0.55, z, r, rng.chance(0.75) ? C.leaf : C.leafDry, 0.85); W.contact(x, 0, z, r * 1.6, r * 1.6, 0.15); } };
  S.hose = (x, z, face) => { const f = at(x, 0, z, face); f.cyl(0, 0, 0.12, 0.04, 0.65, C.cream, { seg: 10 }); f.bar(0, 0.55, 0.17, 0.012, 0.12, C.metal, 'z'); f.b(0, 0.6, 0.17, 0.06, 0.012, 0.012, C.metal); f.torus(0.35, 0.3, 0.12, 0.15, 0.022, M(0x3f8f6a), { seg: 18 }); f.torus(0.35, 0.3, 0.155, 0.13, 0.022, M(0x3f8f6a), { seg: 18 }); f.r(0.2, 0, 0.18, 0.5, 0.06, 0.36, M('concrete'), 0.02); K.act('hose', '庭の水道', f.p(0, 0.6, 0.18), {}); };
  S.kennel = (x, z) => { const m = M(0xa2543a); b(x, 0, z, 0.75, 0.5, 0.85, C.maple, { solid: true }); for (const s of [-1, 1]) W.box(x + s * 0.22, 0.62, z, 0.56, 0.04, 1.0, m, { rz: -s * 0.55 }); b(x, 0.03, z + 0.427, 0.34, 0.36, 0.01, C.black); W.geo(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 16, 1, false, 0, PI), x, 0.385, z + 0.427, C.black, { rx: PI / 2, rz: 0 }); K.poster(x, 0.62, z + 0.436, 0.24, 0.09, [info.dogName], { w: 128, h: 48, size: 28, bg: '#f2e8cf' }, 's'); W.lathe(x + 0.55, 0, z + 0.5, [[0.09, 0], [0.12, 0.05]], M(0x4a7fa8, { side: THREE.DoubleSide }), { seg: 14 }); };
  S.meter = (x, z, face) => { const f = at(x, 0, z, face); f.r(0, 1.35, 0.06, 0.2, 0.3, 0.12, C.gloss, 0.02); f.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 16), 0, 1.52, 0.125, C.glass, { rx: PI / 2 }); f.b(0, 1.44, 0.122, 0.12, 0.02, 0.004, C.black); f.r(0, 0.72, 0.05, 0.24, 0.3, 0.1, C.gray, 0.01); };
  S.sensor = (x, y, z, face, o) => { const f = at(x, y, z, face); f.r(0, 0, 0.05, 0.1, 0.1, 0.08, C.white, 0.02); for (const s of [-1, 1]) f.geo(new THREE.CylinderGeometry(0.055, 0.03, 0.09, 12), s * 0.09, 0.03, 0.12, M(0xfdf6dc, { emissive: 0x332c18 }), { rx: PI / 2 - 0.5 }); f.ball(0, -0.02, 0.09, 0.024, C.dark); info.sensors.push({ pos: V(...f.p(0, 0, 0.35)), zone: o.zone, room: o.room, t: 0 }); };
  // 玄関まわり:鉢植え、マット、玄関灯、呼び鈴
  S.porch = (x, z, o = {}) => {
    b(x, 0, z + 0.62, 1.7, 0.08, 1.1, M('concrete'), { r: 0.02 }); W.surface(x - 0.85, x + 0.85, z + 0.05, z + 1.17, 0.08, 'stone'); b(x, 0.08, z + 0.42, 0.7, 0.016, 0.42, C.brown, { r: 0.006 }); b(x, 0.094, z + 0.42, 0.55, 0.003, 0.28, C.beige); if (o.roof !== false) { b(x, 2.55, z + 0.6, 2.2, 0.1, 1.25, C.wwood); b(x, 2.65, z + 0.6, 2.3, 0.04, 1.35, C.dark); }
    b(x + 0.78, 1.85, z + 0.17, 0.12, 0.22, 0.12, M(0xfff2d8, { emissive: 0x6a5226 }), { r: 0.03 }); K.plant(x - 0.75, 0, z + 1.4, 1, 'round', C.leaf); K.plant(x - 1.12, 0, z + 1.3, 0.85, 'round', C.leafDry); K.plant(x + 1.15, 0, z + 0.9, 1.05, 'leafy'); K.plant(x + 1.45, 0, z + 1.2, 0.8, 'round');
    b(x + 0.72, 1.18, z + 0.13, 0.09, 0.15, 0.03, C.metal, { r: 0.008 }); W.cyl(x + 0.72, 1.205, z + 0.145, 0.014, 0.01, C.white, { rx: PI / 2 }); K.act('chime', '呼び鈴', [x + 0.72, 1.25, z + 0.16], {});
    info.pots = [V(x - 0.75, 0.14, z + 1.4), V(x + 1.45, 0.12, z + 1.2)]; info.mat = V(x, 0.12, z + 0.42);
  };
  S.dish = (x, y, z) => { W.cyl(x, y, z, 0.05, 0.12, C.white); };
  return S;
}
