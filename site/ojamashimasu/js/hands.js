// 一人称の両腕:手を物にかける、つかむ、投げる、走る。腕は2本の骨と指でできていて、手の位置から曲げ方を決める
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp } from './util.js';
import { paint, paintMat } from './finish.js';
import { patch, detail } from './world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, NEAR = 0.5; // NEAR: カメラのすぐ前に縮めて描き、壁にめり込んで見えないようにする
const UP = 0.3, FORE = 0.265, WRIST = UP + FORE, SIDE = 0.19;
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// 指:付け根の横の位置、奥行き、長さ、太さ
const FINGERS = [[-0.0315, 0.086, 0.072, 0.0094], [-0.0105, 0.09, 0.081, 0.0098], [0.0105, 0.088, 0.074, 0.0094], [0.0305, 0.08, 0.057, 0.0082]];

// 輪をつないだ筒。ring: [中心, 横半径, 縦半径, 骨a, 骨b, bの重み]
function skin(rings, n, squash) {
  const pos = [], idx = [], si = [], sw = [], push = (p, r) => { pos.push(p.x, p.y, p.z); si.push(r[3], r[4] ?? r[3], 0, 0); const w = r[5] ?? 0; sw.push(1 - w, w, 0, 0); };
  rings.forEach((r) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, c = Math.cos(a), s = Math.sin(a), q = squash ? 1 / (Math.abs(c) ** squash + Math.abs(s) ** squash) ** (1 / squash) : 1; push(V(r[0][0] + c * r[1] * q, r[0][1] + s * r[2] * q, r[0][2]), r); } });
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
  const e = pos.length / 3, L = rings[rings.length - 1]; push(V(L[0][0], L[0][1], L[0][2] - Math.min(L[1], L[2]) * 0.7), L); for (let i = 0; i < n; i++) idx.push((rings.length - 1) * n + i, e, (rings.length - 1) * n + (i + 1) % n);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); return g;
}
const JOINTS = 17; // 上腕、前腕、手、指4本×3、親指×2
function arm(side, base, M, parts, bind) {
  const m = side, fine = detail.k >= 1, N = fine ? 16 : 10, F = fine ? 10 : 7, W = M.world, b = (i) => base + i, put = (g, mat) => parts.push(paint(g, mat)), hz = -WRIST;
  bind.push(V(0, 0, 0), V(0, 0, -UP), V(0, 0, hz));
  // そで:布のたるみ。ひじで曲がる
  const s = []; for (let i = 0; i <= 26; i++) { const t = i / 26, z = -t * (WRIST - 0.022), k = clamp((-z - UP + 0.05) / 0.1, 0, 1), fold = 1 + 0.035 * Math.sin(i * 2.1 + side) + 0.03 * Math.sin(i * 0.9) + 0.09 * Math.exp(-(((z + UP) / 0.05) ** 2)), r = (0.058 - t * 0.02) * fold; s.push([[Math.sin(i * 1.7) * 0.0015, Math.cos(i * 1.3) * 0.0015, z], r * 1.04, r * 0.96, b(0), b(1), k]); }
  put(skin(s, N), W.mat(0x2b3442, { kind: 'weave', gloss: 0.06 }));
  put(skin([[[0, 0, hz + 0.052], 0.034, 0.0315, b(1)], [[0, 0, hz + 0.05], 0.0375, 0.0345, b(1)], [[0, 0, hz + 0.036], 0.0385, 0.0355, b(1)], [[0, 0, hz + 0.02], 0.037, 0.034, b(1)], [[0, 0, hz + 0.017], 0.033, 0.03, b(1)]], N), W.mat(0x1f2632, { kind: 'weave', gloss: 0.05 }));
  // 手のひら
  const H = W.mat(0xdfb092, { kind: 'skin', gloss: 0.2 });
  put(skin([[[0, 0, hz + 0.05], 0.0265, 0.0205, b(1)], [[0, 0, hz + 0.018], 0.0265, 0.0195, b(1), b(2), 0.35], [[0, 0, hz - 0.004], 0.0275, 0.019, b(2)], [[m * -0.002, 0.001, hz - 0.024], 0.0355, 0.0195, b(2)], [[m * -0.003, 0.001, hz - 0.045], 0.0415, 0.0185, b(2)], [[0, 0.002, hz - 0.068], 0.043, 0.0165, b(2)], [[0, 0.003, hz - 0.085], 0.0425, 0.014, b(2)], [[0, 0.002, hz - 0.096], 0.038, 0.0105, b(2)]], N, 2.5), H);
  // 指の付け根の骨の出っぱり
  FINGERS.forEach(([x, z, len, r], f) => {
    const X = m * x, k = b(3 + f * 3), a = len * 0.44, c = len * 0.31; bind.push(V(X, 0.002, hz - z), V(X, 0.002, hz - z - a), V(X, 0.002, hz - z - a - c));
    const at = (d, w, i, j, q, up = 0) => [[X, 0.002 + up, hz - z - d], r * w, r * w * 0.94, i, j, q];
    put(skin([at(-0.02, 0.95, b(2)), at(-0.006, 1.12, b(2), k, 0.5, 0.0012), at(0.006, 1.06, k), at(a * 0.55, 0.98, k), at(a - 0.006, 1.02, k, k + 1, 0.15), at(a, 1.05, k, k + 1, 0.5), at(a + 0.006, 1.0, k, k + 1, 0.88), at(a + c * 0.5, 0.93, k + 1), at(a + c - 0.004, 0.95, k + 1, k + 2, 0.2), at(a + c + 0.004, 0.94, k + 1, k + 2, 0.85), at(len - 0.012, 0.88, k + 2), at(len - 0.0045, 0.72, k + 2), at(len - 0.001, 0.42, k + 2)], F), H);
    const nail = new THREE.SphereGeometry(1, fine ? 10 : 6, fine ? 6 : 4).scale(r * 0.66, r * 0.2, r * 0.86).translate(X, 0.002 + r * 0.74, hz - z - len + 0.0085), n = nail.attributes.position.count; nail.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(n).fill([k + 2, 0, 0, 0]).flat(), 4)); nail.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Array(n).fill([1, 0, 0, 0]).flat(), 4)); put(nail, W.mat(0xf0cdbb, { gloss: 0.62 }));
  });
  // 親指:内側へ斜めに出る
  { const o = V(m * -0.03, -0.006, hz - 0.022), d = V(m * -0.62, -0.18, -0.76).normalize(), k = b(15), q = (t, w, i, j, h) => { const p = o.clone().addScaledVector(d, t); return [[p.x, p.y, p.z], 0.0108 * w, 0.0102 * w, i, j, h]; }; bind.push(o.clone(), o.clone().addScaledVector(d, 0.036)); put(skin([q(-0.012, 1.25, b(2)), q(0.004, 1.35, b(2), k, 0.6), q(0.018, 1.12, k), q(0.031, 1.02, k, k + 1, 0.2), q(0.036, 1.05, k, k + 1, 0.5), q(0.042, 1.02, k, k + 1, 0.85), q(0.053, 0.98, k + 1), q(0.061, 0.8, k + 1), q(0.065, 0.45, k + 1)], F), H); }
}

export class Hands {
  constructor(G) {
    this.G = G; const parts = [], bind = [], M = { world: G.world }; arm(1, 0, M, parts, bind); arm(-1, JOINTS, M, parts, bind);
    const g = mergeGeometries(parts, false), mat = paintMat('solid', patch, '-骨'); this.bones = bind.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }); this.bind = bind;
    this.mesh = new THREE.SkinnedMesh(g, mat); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false; this.mesh.bind(new THREE.Skeleton(this.bones, bind.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z))), new THREE.Matrix4());
    const s = new THREE.Sphere(V(0, 0, 0), 60); g.boundingSphere = s; this.mesh.boundingSphere = s; this.mesh.visible = false; G.scene.add(this.mesh);
    this.skin = g.attributes.color.array.slice(); this.arms = [1, -1].map((side) => ({ side, pos: V(side * 0.26, -0.7, -0.1), rot: new THREE.Quaternion(), curl: 0.5, thumb: 0.3, w: 0, at: V(0, 0, 0), wrot: new THREE.Quaternion() })); this.act = null;
  }
  // 軍手をはめる
  glove() {
    const c = this.mesh.geometry.attributes.color, f = this.mesh.geometry.attributes.fin, a = new THREE.Color(0xe9e6dc), k = this.skin; for (let i = 0; i < c.count; i++) if (k[i * 3] > 0.45) { c.setXYZ(i, a.r, a.g, a.b); f.array[i * 4] = 10; f.array[i * 4 + 2] = 8; } c.needsUpdate = f.needsUpdate = true; this.gloved = true;
  }
  play(name, o = {}) { this.act = { name, t: 0, ...o }; }

  // 今の動きに合わせて、手の行き先を決める。l=カメラから見た位置、w=世界の中の位置(plant は 0〜1)
  goal(a, G, dt) {
    const p = G.player, s = a.side, right = s > 0, t = this.time, bob = Math.sin((p.bob || 0) + (right ? 0 : PI));
    const g = { l: V(s * 0.27, -0.62, -0.12), r: [0.2, 0, 0], curl: 0.5, thumb: 0.3, plant: 0, at: null, wr: null, rate: 11 }, c = p.climbing?.pose, A = this.act;
    if (c) { const h = right ? c.R : c.L; if (h) { g.at = h.at; g.wr = h.rot; g.plant = h.w ?? 1; g.curl = h.curl; g.thumb = h.thumb ?? 0.35; g.rate = 20; } g.l.set(s * 0.25, -0.34, -0.34); g.r = [0.5, 0, 0]; return g; }
    if (G.grips) { g.at = G.grips[right ? 0 : 1].clone(); g.wr = this.frame(p.driving ? G.driving.h + PI : p.yaw, p.driving ? 0.5 : 0.1, s * (p.driving ? 0.1 : -0.12), s * (p.driving ? 0.75 : 0.12)); g.plant = 1; g.curl = 1.15; g.thumb = 0.9; g.rate = 40; g.l.set(s * 0.24, -0.4, -0.4); return g; }
    if (A?.name === 'throw' && right) { // 振りかぶって、振り抜く
      const q = A.t / 0.5, wind = ease(q / 0.24), go = ease((q - 0.24) / 0.2), back = ease((q - 0.55) / 0.45); g.l.set(0.3 - go * 0.24 + back * 0.2, -0.1 + wind * 0.2 - go * 0.34 - back * 0.4, -0.2 + wind * 0.12 - go * 0.46 + back * 0.3); g.r = [1.2 * wind - go * 2.0, 0.3 * go, -0.2]; g.curl = q < 0.3 ? 1.15 : 0.25; g.rate = 34; return g;
    }
    if (A?.name === 'throw') { const q = A.t / 0.5; g.l.set(-0.24, -0.26 - ease((q - 0.5) * 2) * 0.35, -0.38); g.r = [0.5, 0.2, 0.4]; g.curl = 0.3; return g; }
    if (A?.name === 'land') { const q = A.t / A.dur, k = Math.sin(Math.min(1, q * 1.15) * PI); g.l.set(s * 0.2, -0.62 + k * 0.28, -0.3 - k * 0.1); g.r = [-0.9 * k, s * -0.2, 0]; g.curl = 0.12; g.thumb = 0; g.rate = 22; g.body = true; return g; }
    if (A?.name === 'take' && right) { const q = A.t / A.dur, k = Math.sin(clamp(q, 0, 1) * PI); g.at = A.at; g.plant = ease(k * 1.4) * 0.96; g.curl = q > 0.45 ? 1.0 : 0.25; g.thumb = q > 0.45 ? 0.8 : 0.1; g.l.set(0.18, -0.4, -0.3); g.rate = 22; return g; }
    if (p.held) {
      const b = p.held, big = b.mass > 6, q = b.body.translation(), w = (b.box.max.x - b.box.min.x + b.box.max.z - b.box.min.z) / 4, h = b.box.max.y - b.box.min.y, cs = Math.cos(p.yaw), sn = Math.sin(p.yaw); if (!big && !right && w < 0.12) return g;
      // 小さい物は下から、大きい物は両わきから抱える
      if (big || w >= 0.12) { const d = Math.min(0.28, w * 0.94 + 0.012); g.at = V(q.x + cs * s * d + sn * 0.05, q.y - h * (big ? 0.12 : 0.22), q.z - sn * s * d + cs * 0.05); g.wr = this.frame(p.yaw, 0.25, s * 0.55, s * 1.25); g.curl = 0.42; g.thumb = 0; } else { g.at = V(q.x + cs * 0.012 + sn * 0.07, q.y - h * 0.5 - 0.012, q.z - sn * 0.012 + cs * 0.07); g.wr = this.frame(p.yaw, 0.35, 0.15, PI * 0.96); g.curl = 0.62; g.thumb = 0.5; }
      g.plant = 1; g.rate = 30; return g;
    }
    if (G.act && right && G.act.t) { // 引き出しや戸に手をかける
      const e = G.act.t, d = e.door; let at = null; if (d) at = d.panel.localToWorld(V(d.kind === 'swing' ? d.w / 2 - 0.1 : d.dir > 0 ? -d.w / 2 + 0.09 : d.w / 2 - 0.09, d.h * 0.48, 0)); else if (e.pos) { at = V(e.pos.x, e.pos.y, e.pos.z); if (e.type === 'search') { at.y += Math.sin(t * 9) * 0.02; at.x += Math.sin(t * 7.3) * 0.03; } }
      if (at) { g.at = at; g.plant = 0.97; g.curl = d ? 0.75 : 0.45 + Math.sin(t * 11) * 0.25; g.thumb = 0.5; g.l.set(0.2, -0.32, -0.36); g.rate = 14; return g; }
    }
    if (G.duck) { const k = Math.sin(clamp(G.duck.t * 1.1, 0, 1) * PI); g.l.set(s * 0.19, -0.62 + k * 0.3, -0.3 - k * 0.14 - (right ? 0.05 : -0.03) * Math.sin(G.duck.t * 9)); g.r = [-0.15, s * 0.15, s * 0.1]; g.curl = 0.2; g.thumb = 0; g.rate = 18; g.body = true; return g; }
    if (p.hidden) { return g; }
    if (p.air) { g.l.set(s * 0.33, -0.3 + clamp(-p.vy * 0.02, -0.04, 0.1), -0.36); g.r = [0.4, s * -0.2, s * 0.3]; g.curl = 0.22; g.thumb = 0; return g; }
    if (p.run && p.moving) { g.l.set(s * (0.2 - bob * 0.035), -0.325 + bob * 0.065, -0.33 - bob * 0.12); g.r = [1.05 + bob * 0.25, s * 0.35, s * -1.2]; g.curl = 1.25; g.thumb = 0.9; g.rate = 20; return g; }
    if (p.crouch && p.moving) { g.l.set(s * 0.21, -0.335 + bob * 0.014, -0.4 - bob * 0.05); g.r = [0.55, s * 0.12, s * 0.25]; g.curl = 0.28 + bob * 0.06; g.thumb = 0.1; g.rate = 8; return g; }
    return g;
  }
  // 手の向き:yaw の方へ指先を向け、pitch で上げ、roll で手のひらを返す
  frame(yaw, pitch = 0, turn = 0, roll = 0) { return new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw + turn, roll, 'YXZ')); }

  update(dt) {
    const G = this.G, p = G.player, cam = G.camera; this.time = (this.time || 0) + dt; if (p.gloves && !this.gloved) this.glove();
    if (this.act && (this.act.t += dt) > (this.act.dur || 0.5)) this.act = null;
    cam.updateMatrixWorld(); const C = cam.position, Q = cam.quaternion, yaw = new THREE.Quaternion().setFromEuler(new THREE.Euler(cam.rotation.x * (cam.rotation.x < 0 ? 0.85 : 0.35), cam.rotation.y, 0, 'YXZ')), flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, cam.rotation.y, 0, 'YXZ')); let show = false;
    this.arms.forEach((a, i) => {
      const g = this.goal(a, G, dt), k = 1 - Math.exp(-dt * g.rate); a.pos.lerp(g.l, k); const e = new THREE.Quaternion().setFromEuler(new THREE.Euler(...g.r, 'YXZ')); a.rot.slerp(e, k); a.curl += (g.curl - a.curl) * k; a.thumb += (g.thumb - a.thumb) * k;
      a.b = (a.b || 0) + ((g.body ? 1 : 0) - (a.b || 0)) * k; const F = a.b > 0.01 ? Q.clone().slerp(flat, a.b) : Q, lw = a.pos.clone().applyQuaternion(F).add(C), lr = F.clone().multiply(a.rot); if (g.at) { g.at = this.reach(g.at, V(a.side * SIDE, -0.27, 0.07).applyQuaternion(yaw).add(C), C); if (a.w < 0.02) { a.at.copy(lw); a.wrot.copy(lr); } a.at.lerp(g.at, k); a.wrot.slerp(g.wr || this.aimRot(a.at, C, p), k); } a.w += (g.plant - a.w) * (1 - Math.exp(-dt * Math.min(g.rate, 16)));
      const hand = lw.lerp(a.at, a.w), rot = lr.slerp(a.wrot, a.w), sh = V(a.side * SIDE, -0.27, 0.07).applyQuaternion(yaw).add(C); if (a.pos.y > -0.56 || a.w > 0.05) show = true;
      this.solve(i * JOINTS, a, sh, hand, rot, yaw, C);
    });
    this.mesh.visible = show && !G.over && !p.box; if (this.mesh.visible) this.mesh.skeleton.update();
  }
  // 腕の長さより遠い物へは、目から物へ向かう線の上で、届く所まで伸ばす
  reach(at, sh, C) { const n = at.distanceTo(C); if (n < 0.3) at = C.clone().addScaledVector(at.clone().sub(C).add(V(0, -0.02, 0)).normalize(), 0.3); const max = (WRIST + 0.045) * 0.97; if (at.distanceTo(sh) <= max) return at; let lo = 0.1, hi = 1; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (C.clone().lerp(at, m).distanceTo(sh) > max) hi = m; else lo = m; } return C.clone().lerp(at, lo); }
  // 物へ伸ばした手:カメラから物の向きに指を向ける
  aimRot(at, C, p) { const d = at.clone().sub(C); return this.frame(Math.atan2(-d.x, -d.z), Math.atan2(d.y + 0.25, Math.hypot(d.x, d.z)) * 0.8, 0, 0.25); }

  // 肩と手首の位置から、ひじの曲げ方を決める
  solve(base, a, sh, hand, rot, yaw, C) {
    const back = V(0, 0, 0.05).applyQuaternion(rot), wrist = hand.clone().add(back), d = wrist.clone().sub(sh); let L = d.length(); const max = (UP + FORE) * 0.985; if (L > max) { wrist.copy(sh).addScaledVector(d, max / L); L = max; } L = Math.max(L, 0.12);
    const n = wrist.clone().sub(sh).normalize(), pole = V(a.side * 0.75, -1, 0.35).applyQuaternion(yaw); pole.addScaledVector(n, -pole.dot(n)).normalize();
    const x = clamp((UP * UP + L * L - FORE * FORE) / (2 * L), -UP, UP), elbow = sh.clone().addScaledVector(n, x).addScaledVector(pole, Math.sqrt(Math.max(0, UP * UP - x * x)));
    const q1 = this.along(elbow.clone().sub(sh), pole), up = V(0, 1, 0).applyQuaternion(rot), q2 = this.along(wrist.clone().sub(elbow), up.clone().negate());
    const S = new THREE.Matrix4().makeTranslation(C.x * (1 - NEAR), C.y * (1 - NEAR), C.z * (1 - NEAR)).multiply(new THREE.Matrix4().makeScale(NEAR, NEAR, NEAR)), one = V(1, 1, 1), B = this.bones, set = (i, pos, q) => { const m = new THREE.Matrix4().compose(pos, q, one); B[base + i].matrixWorld.multiplyMatrices(S, m); return m; };
    set(0, sh, q1); set(1, elbow, q2); const mh = set(2, wrist, rot), root = this.bind[base + 2];
    const chain = (i, parent, from, e) => { const o = this.bind[base + i], m = parent.clone().multiply(new THREE.Matrix4().compose(o.clone().sub(from), new THREE.Quaternion().setFromEuler(e), one)); B[base + i].matrixWorld.multiplyMatrices(S, m); return m; };
    for (let f = 0; f < 4; f++) { const c = a.curl * (1 + (f - 1.5) * 0.07), sp = (f - 1.5) * -0.07 * a.side * (1.1 - Math.min(1, a.curl)), i = 3 + f * 3, m1 = chain(i, mh, root, new THREE.Euler(-c * 0.85, sp, 0)), m2 = chain(i + 1, m1, this.bind[base + i], new THREE.Euler(-c * 1.05 - 0.1, 0, 0)); chain(i + 2, m2, this.bind[base + i + 1], new THREE.Euler(-c * 0.7 - 0.06, 0, 0)); }
    const t1 = chain(15, mh, root, new THREE.Euler(-a.thumb * 0.35, -a.side * a.thumb * 0.75, 0)); chain(16, t1, this.bind[base + 15], new THREE.Euler(-a.thumb * 0.2, -a.side * a.thumb * 0.7, 0));
  }
  // -z を dir に向ける。y は pole の反対側
  along(dir, pole) { const z = dir.clone().normalize().negate(), y = pole.clone().negate(); y.addScaledVector(z, -y.dot(z)); if (y.lengthSq() < 1e-6) y.set(0, 1, 0); y.normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); }
  dispose() { this.mesh.geometry.dispose(); }
}
