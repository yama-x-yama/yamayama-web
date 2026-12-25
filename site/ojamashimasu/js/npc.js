// 住人・犬・通行人:見た目、道順、見る・聞く・探す
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { F1, F2, floorOf, clamp, angleDiff } from './util.js';
import { lambert, detail } from './world.js';

const CELL = 0.2;

export class NavGrid {
  constructor(W, info) {
    const [x0, x1, z0, z1] = info.fp, st = info.stairs;
    this.st = st; this.floors = info.floors;
    this.X0 = x0 + 0.1; this.Z0 = z0 + 0.1; this.NX = Math.ceil((x1 - x0 - 0.1) / CELL); this.NZ = Math.ceil((z1 + 1.2 - z0) / CELL);
    const { NX, NZ } = this;
    this.free = [new Uint8Array(NX * NZ), new Uint8Array(NX * NZ)];
    for (let f = 0; f < info.floors; f++) {
      const fy = f ? F2 : F1, lo = fy + 0.46, hi = fy + 1.6;
      const cols = W.colliders.filter((c) => !c.door && c.y1 > lo && c.y0 < hi);
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
        const x = this.X0 + i * CELL, z = this.Z0 + j * CELL;
        if (x > x1 - 0.05 || z > (f ? z1 + 1.1 : z1 - 0.1)) continue;
        if (st && x > st.x - st.w / 2 - 0.15 && x < st.x + st.w / 2 + 0.1 && z > st.z1 - 0.15 && z < st.z0 + 0.05) continue; // 階段まわり
        if (!cols.some((c) => { const cx = clamp(x, c.x0, c.x1), cz = clamp(z, c.z0, c.z1); return (x - cx) ** 2 + (z - cz) ** 2 < 0.04; })) this.free[f][j * NX + i] = 1;
      }
    }
    if (st) { this.stairLo = this.nearest(0, st.x, st.z0 + 0.3); this.stairHi = this.nearest(1, st.x, st.z1 - 0.4); }
  }

  xz(id) { const N = this.NX * this.NZ, k = id % N; return [this.X0 + (k % this.NX) * CELL, this.Z0 + Math.floor(k / this.NX) * CELL, id >= N ? 1 : 0]; }

  nearest(f, x, z) {
    const { NX, NZ } = this, ci = Math.round((x - this.X0) / CELL), cj = Math.round((z - this.Z0) / CELL);
    for (let r = 0; r < 14; r++) {
      let best = -1, bd = 1e9;
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= NX || j >= NZ || !this.free[f][j * NX + i]) continue;
        const d = (this.X0 + i * CELL - x) ** 2 + (this.Z0 + j * CELL - z) ** 2;
        if (d < bd) { bd = d; best = j * NX + i; }
      }
      if (best >= 0) return best + f * NX * NZ;
    }
    return -1;
  }

  clear(f, ax, az, bx, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.1);
    for (let k = 1; k < n; k++) {
      const i = Math.round((ax + (bx - ax) * k / n - this.X0) / CELL), j = Math.round((az + (bz - az) * k / n - this.Z0) / CELL);
      if (i < 0 || j < 0 || i >= this.NX || j >= this.NZ || !this.free[f][j * this.NX + i]) return false;
    }
    return true;
  }

  // A*。戻り値は [x, z] の経由点
  path(f0, x0, z0, f1, x1, z1) {
    const { NX, NZ, st } = this, start = this.nearest(f0, x0, z0), goal = this.nearest(f1, x1, z1);
    if (start < 0 || goal < 0) return [];
    const N = NX * NZ, g = new Float32Array(N * 2).fill(1e9), from = new Int32Array(N * 2).fill(-1), done = new Uint8Array(N * 2);
    const [gx, gz, gf] = this.xz(goal);
    const h = (id) => { const [x, z, f] = this.xz(id); return Math.hypot(x - gx, z - gz) / CELL * (f !== gf ? 0 : 1); };
    const heap = [];
    const push = (id, pr) => { heap.push([pr, id]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }
      return top[1];
    };
    g[start] = 0; push(start, h(start));
    while (heap.length) {
      const cur = pop();
      if (cur === goal) break;
      if (done[cur]) continue;
      done[cur] = 1;
      const f = cur >= N ? 1 : 0, k = cur - f * N, i = k % NX, j = (k - i) / NX;
      const relax = (nid, cost) => { const ng = g[cur] + cost; if (ng < g[nid]) { g[nid] = ng; from[nid] = cur; push(nid, ng + h(nid)); } };
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ || !this.free[f][nj * NX + ni]) continue;
        if (di && dj && (!this.free[f][j * NX + ni] || !this.free[f][nj * NX + i])) continue;
        relax(nj * NX + ni + f * N, di && dj ? 1.41 : 1);
      }
      if (st) { if (cur === this.stairLo) relax(this.stairHi, 24); if (cur === this.stairHi) relax(this.stairLo, 24); }
    }
    if (from[goal] < 0 && goal !== start) return [];
    const ids = [];
    for (let c = goal; c >= 0; c = from[c]) { ids.push(c); if (c === start) break; }
    ids.reverse();
    // まっすぐ行ける所は間の点を省く
    const out = [];
    let a = 0;
    while (a < ids.length - 1) {
      const [ax, az, af] = this.xz(ids[a]);
      let b = a + 1;
      while (b + 1 < ids.length) { const [bx, bz, bf] = this.xz(ids[b + 1]); if (bf !== af || !this.clear(af, ax, az, bx, bz)) break; b++; }
      const [bx, bz, bf] = this.xz(ids[b]);
      if (bf !== af) { const lo = [st.x, st.z0 + 0.15], hi = [st.x, st.z1 - 0.15]; if (bf === 1) out.push(lo, hi); else out.push(hi, lo); }
      out.push([bx, bz]);
      a = b;
    }
    if (!out.length) out.push([gx, gz]);
    return out;
  }
}

// 難しさの数字は js/level.js(game.ease)

// ---------- 見た目 ----------
const LOOK = {
  father: { name: 'お父さん', shirt: 0x46607e, pants: 0x2d2f36, hair: 0x17130f, s: 1.0, pj: 0x5a6f8f }, mother: { name: 'お母さん', shirt: 0xb4666f, pants: 0x4d5a6a, hair: 0x2a1a10, s: 0.94, pj: 0xc9929a, long: true, apron: true }, child: { name: '子ども', shirt: 0xe0a32e, pants: 0x3a5c8c, hair: 0x140f0c, s: 0.74, pj: 0x7fb08a, big: 1.22 },
  gran: { name: 'おばあちゃん', shirt: 0x7a6a8f, pants: 0x5a5348, hair: 0xc4c1ba, s: 0.86, pj: 0x9a8fa8, bun: true, glasses: true, stoop: 0.16 }, cat: { name: 'ねこ', s: 1 }, passer: { name: '通りがかりのご近所さん', shirt: 0x55504a, pants: 0x3a3a3e, hair: 0x222222, s: 0.98, pj: 0x1f2a44, cap: true }, neighbor: { name: 'お隣さん', shirt: 0x8a9a6a, pants: 0x5a4a44, hair: 0x4a3a30, s: 0.93, pj: 0x8a9a6a, long: true, board: true },
};
export const nameOf = (t) => LOOK[t].name;

// 色つきの部品を1つのメッシュにまとめる(描画回数を減らす)
const tinted = (mat, list) => {
  const c = new THREE.Color();
  const mesh = new THREE.Mesh(mergeGeometries(list.map(([g, col]) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3); c.set(col); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); return q; })), mat);
  return mesh;
};
export { detail }; // 軽い設定(スマホ)では、面の数を減らす
const ell = (rx, ry, rz, x = 0, y = 0, z = 0, n = 14) => new THREE.SphereGeometry(1, Math.max(6, Math.round(n * 0.75 * detail.k)), Math.max(4, Math.round(n * 0.5 * detail.k))).scale(rx, ry, rz).translate(x, y, z);
const cap = (r, len, x = 0, y = 0, z = 0, sx = 1, sz = 1) => new THREE.CapsuleGeometry(r, len, 4, 10).scale(sx, 1, sz).translate(x, y, z);
const lat = (pts, sx = 1, sz = 1, n = 16) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), Math.max(8, Math.round(n * (1 + detail.k) / 2))).scale(sx, 1, sz);

// a から b へ太さの変わる棒(両端は丸い)。脚、指、毛の束に使う
const UP = new THREE.Vector3(0, 1, 0);
const rod = (a, b, r0, r1, n = 8, m = 2) => {
  n = Math.max(5, Math.round(n * detail.k));
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), pts = [];
  for (let i = 0; i <= 2; i++) { const t = i / 2 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.0001, Math.sin(t) * r0), -Math.cos(t) * r0)); }
  for (let i = 1; i < m; i++) pts.push(new THREE.Vector2(r0 + (r1 - r0) * i / m, l * i / m));
  for (let i = 0; i <= 2; i++) { const t = i / 2 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.0001, Math.cos(t) * r1), l + Math.sin(t) * r1)); }
  return new THREE.LatheGeometry(pts, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(l || 1))).translate(...a);
};
// 点をなめらかにつなぐ管。[x, y, z, 太さ] の並び。袖と脚に使う
const tube = (list, n = 12, m = 12, fold = 0) => {
  n = Math.max(4, Math.round(n * 0.75 * detail.k)); m = Math.max(2, Math.round(m * 0.7 * detail.k));
  const c = new THREE.CatmullRomCurve3(list.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), rs = new THREE.SplineCurve(list.map((q, i) => new THREE.Vector2(i, q[3]))), P = [], I = [], X = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= m; i++) {
    const t = i / m, o = c.getPoint(t), d = c.getTangent(t), u = X.clone().addScaledVector(d, -d.x).normalize(), v = new THREE.Vector3().crossVectors(d, u), r = rs.getPoint(t).y;
    for (let k = 0; k <= n; k++) { const a = k / n * 6.28318, w = r * (1 + fold * Math.sin(a * 3 + t * 21) * Math.sin(t * 37) * Math.min(1, (1 - t) * 6)); P.push(o.x + (u.x * Math.cos(a) + v.x * Math.sin(a)) * w, o.y + (u.y * Math.cos(a) + v.y * Math.sin(a)) * w, o.z + (u.z * Math.cos(a) + v.z * Math.sin(a)) * w); }
    if (i) for (let k = 0; k < n; k++) { const a = (i - 1) * (n + 1) + k, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
};

export function buildBody(type, night, color) {
  const L = LOOK[type], mat = lambert({ vertexColors: true, side: THREE.DoubleSide }), root = new THREE.Group(), body = new THREE.Group(), rig = { legs: [], shins: [], arms: [], head: new THREE.Group() };
  root.add(body); body.add(rig.head);
  const limb = (x, y, z, list, parent = body) => { const g = new THREE.Group(); g.position.set(x, y, z); g.add(tinted(mat, list)); parent.add(g); return g; };
  if (type === 'cat' || type === 'dog') {
    const m = color ?? 0xd8953f, w = 0xf4efe4, k = 0x222222, d = type === 'dog', s = d ? 1.75 : 1;
    body.add(tinted(mat, [[ell(0.075, 0.08, 0.17, 0, 0.2, 0), m], [ell(0.055, 0.06, 0.1, 0, 0.175, 0.07), w], [ell(0.045, 0.06, 0.05, 0, 0.26, 0.15), m]]));
    rig.head.position.set(0, 0.32, 0.2);
    rig.head.add(tinted(mat, [[ell(0.062, 0.056, 0.058), m], [ell(0.03, 0.022, d ? 0.055 : 0.028, 0, -0.018, d ? 0.06 : 0.045), w], [ell(0.008, 0.006, 0.006, 0, -0.004, d ? 0.115 : 0.073, 6), k], ...[-1, 1].flatMap((q) => [[(d ? ell(0.018, 0.04, 0.012, q * 0.055, 0.025, -0.005, 8) : new THREE.ConeGeometry(0.022, 0.045, 5).translate(q * 0.034, 0.062, 0)), m], [ell(0.0075, 0.0095, 0.005, q * 0.025, 0.012, 0.053, 8), k]])]));
    rig.tail = limb(0, 0.25, -0.15, [[cap(d ? 0.016 : 0.012, d ? 0.1 : 0.2, 0, d ? 0.06 : 0.11, 0), m]]); rig.tail.rotation.x = d ? -0.7 : -0.5;
    for (const [x, z] of [[-0.042, 0.1], [0.042, 0.1], [-0.042, -0.1], [0.042, -0.1]]) rig.legs.push(limb(x, 0.15, z, [[cap(0.018, 0.1, 0, -0.065, 0), m], [ell(0.02, 0.013, 0.028, 0, -0.137, 0.008, 8), w]]));
    if (d) body.add(tinted(mat, [[new THREE.TorusGeometry(0.05, 0.008, 6, 14).rotateX(1.2).translate(0, 0.27, 0.165), 0xb5392f]]));
    root.scale.setScalar(s); return { root, body, rig };
  }
  const shirt = night ? L.pj : L.shirt, pants = night ? L.pj : L.pants, skin = L.skin || 0xeec09c, hair = L.hair, hs = L.big || 1, out = type === 'passer' || type === 'neighbor', foot = out ? 0x2a2622 : night ? 0xd9cfc0 : L.foot || 0xe4dfd2;
  const skirt = type === 'mother' && !night, sh = new THREE.Color(shirt), rib = sh.clone().multiplyScalar(0.8).getHex(), pale = new THREE.Color(skin).lerp(new THREE.Color(0xe58a74), 0.45).getHex(), hair2 = new THREE.Color(hair).lerp(new THREE.Color(0xffffff), 0.025).getHex();
  // 布のしわ(前の真ん中と、すその近くは平らにする)
  const crease = (g, k = 0.014, f = 5) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), an = Math.atan2(x, z), w = 1 + k * Math.min(1, Math.max(0, Math.abs(an) - 0.25) * 2) * Math.min(1, Math.max(0, y - 0.87) * 8) * (Math.sin(an * f + y * 17) * Math.sin(y * 31) + 0.4 * Math.sin(y * 52 + an * 3)); p.setX(i, x * w); p.setZ(i, z * w); } g.computeVertexNormals(); return g; };
  const front = (pts, from, len, sx, sz) => new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), 12, from, len).scale(sx, 1, sz);
  // 胴。すそはズボンより少し広く
  const smooth = new THREE.SplineCurve([[0.176, 0.835], [0.178, 0.86], [0.164, 0.95], [0.152, 1.05], [0.158, 1.14], [0.17, 1.25], [0.172, 1.33], [0.155, 1.395], [0.108, 1.442], [0.06, 1.468]].map((q) => new THREE.Vector2(...q))).getPoints(14).map((q) => [q.x, q.y]);
  const torso = [[crease(lat([[0.15, 0.832], ...smooth], 1.1, 0.74, 20)), shirt], [lat([[0.052, 1.42], [0.046, 1.48], [0.047, 1.56]], 1, 1, 12), skin]];
  if (type === 'father' || (night && !out)) torso.push([front([[0.05, 1.49], [0.066, 1.478], [0.084, 1.44], [0.08, 1.434]], 0.32, 5.64, 1.05, 0.95), night ? rib : 0xeeeae0]); else torso.push([lat([[0.054, 1.488], [0.066, 1.482], [0.072, 1.462], [0.068, 1.45]], 1.05, 0.95, 16), rib]);
  if (!skirt) torso.push([lat([[0.001, 0.76], [0.1, 0.77], [0.156, 0.8], [0.164, 0.86]], 1.08, 0.74, 18), pants]);
  if (skirt) { const g = lat([[0.158, 0.95], [0.176, 0.86], [0.2, 0.72], [0.222, 0.58], [0.235, 0.47], [0.228, 0.466]], 1.05, 0.86, 44), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + 0.055 * Math.sin(Math.atan2(x, z) * 13) * (0.95 - y) * 2; p.setX(i, x * w); p.setZ(i, z * w); } g.computeVertexNormals(); torso.push([g, pants]); }
  if (L.apron && !night) {
    const c = 0xf2ead6, e = 0xd9806a; torso.push([front([[0.262, 0.5], [0.232, 0.62], [0.206, 0.78], [0.182, 0.92], [0.164, 1.03]], -0.95, 1.9, 1.05, 0.88), c], [front([[0.163, 1.03], [0.168, 1.12], [0.181, 1.24], [0.182, 1.3]], -0.5, 1.0, 1.1, 0.745), c], [front([[0.268, 0.5], [0.267, 0.515]], -0.95, 1.9, 1.05, 0.885), e], [front([[0.222, 0.7], [0.205, 0.82]], -0.42, 0.84, 1.06, 0.9), e], [lat([[0.166, 1.0], [0.169, 1.015], [0.166, 1.03]], 1.09, 0.76, 24), c]);
    for (const q of [-1, 1]) torso.push([rod([q * 0.082, 1.295, 0.122], [q * 0.06, 1.452, 0.045], 0.011, 0.011), c]);
  }
  const plk = [[0.183, 0.838], [0.182, 0.87], [0.169, 0.95], [0.158, 1.05], [0.164, 1.14], [0.176, 1.25], [0.178, 1.33], [0.161, 1.395], [0.116, 1.44]], at = (y) => { let i = 0; while (i < plk.length - 2 && plk[i + 1][1] < y) i++; const [a, b] = [plk[i], plk[i + 1]]; return (a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) * 0.74; };
  const buttons = (list, c) => { for (const y of list) torso.push([ell(0.0075, 0.0075, 0.004, 0, y, at(y) + 0.001, 8), c]); };
  if (type === 'father' && !night) { torso.push([front(plk, -0.09, 0.18, 1.1, 0.74), rib]); buttons([0.94, 1.05, 1.16, 1.27, 1.37], 0xe8e2d2); }
  if (type === 'child' && !night) torso.push([front([[0.167, 1.12], [0.177, 1.24]], -0.66, 1.32, 1.1, 0.75), 0xf4efe2]);
  if (type === 'gran' && !night) { torso.push([front(plk, -0.1, 0.2, 1.1, 0.74), 0x9a8aae]); buttons([0.94, 1.06, 1.18, 1.3], 0xefe7d8); }
  if (night && !out) { torso.push([front(plk, -0.07, 0.14, 1.1, 0.74), rib]); buttons([0.95, 1.07, 1.19, 1.31], 0xffffff); }
  if (out && night) { buttons([0.98, 1.1, 1.22, 1.34], 0xd9b13b); torso.push([lat([[0.166, 0.94], [0.17, 0.95], [0.166, 0.98]], 1.1, 0.745, 22), 0x14161c]); }
  rig.torso = tinted(mat, torso); rig.body = body; rig.stoop = (L.stoop || 0) * 0.6; body.add(rig.torso);
  if (L.board) body.add(tinted(mat, [[new THREE.BoxGeometry(0.24, 0.32, 0.02).rotateX(-0.4).translate(0.02, 1.08, 0.24), 0x3f7a5a], [new THREE.BoxGeometry(0.2, 0.26, 0.024).rotateX(-0.4).translate(0.02, 1.08, 0.243), 0xf4f0e2]]));
  const cuff = new THREE.Color(pants).multiplyScalar(0.72).getHex(), sole = out ? 0x15120f : new THREE.Color(foot).multiplyScalar(0.78).getHex();
  for (const x of [-0.085, 0.085]) {
    const leg = limb(x, 0.86, 0, [[skirt ? tube([[0, 0.05, 0, 0.07], [0, -0.2, 0, 0.068], [0, -0.43, 0, 0.049]], 12, 6) : tube([[0, 0.05, 0, 0.078], [0, -0.1, 0.004, 0.081], [0, -0.28, 0, 0.07], [0, -0.45, 0, 0.061]], 12, 9, 0.03), skirt ? skin : pants]]);
    rig.shins.push(limb(0, -0.42, 0, [[ell(skirt ? 0.049 : 0.061, 0.05, skirt ? 0.049 : 0.061, 0, 0, 0, 12), skirt ? skin : pants], [skirt ? tube([[0, 0.01, 0, 0.048], [0, -0.13, -0.012, 0.049], [0, -0.37, -0.004, 0.031]], 12, 7) : tube([[0, 0.01, 0, 0.061], [0, -0.16, -0.004, 0.058], [0, -0.375, -0.002, 0.052]], 12, 8, 0.03), skirt ? skin : pants], ...(skirt ? [] : [[lat([[0.054, -0.352], [0.056, -0.356], [0.056, -0.374], [0.048, -0.377]], 1, 1, 12), cuff]]), [tube([[0, -0.35, -0.004, 0.032], [0, -0.41, 0.0, 0.036]], 10, 2), foot], [ell(0.041, 0.033, 0.092, 0, -0.407, 0.042, 12), foot], [ell(0.043, 0.028, 0.048, 0, -0.411, 0.1, 10), foot], [ell(0.045, 0.009, 0.108, 0, -0.432, 0.046, 12), sole]], leg)); rig.legs.push(leg);
  }
  for (const x of [-1, 1]) {
    const wr = [x * -0.006, -0.5, 0.058], P = [[tube([[x * -0.06, 0.02, 0, 0.046], [x * -0.012, 0.012, 0, 0.058], [x * 0.006, -0.05, 0, 0.056], [x * 0.012, -0.17, -0.008, 0.049], [x * 0.012, -0.275, -0.012, 0.047], [x * 0.004, -0.39, 0.022, 0.042], [wr[0], wr[1], wr[2], 0.036]], 12, 18, 0.035), shirt], [tube([[wr[0], wr[1] + 0.026, wr[2] - 0.009, 0.0385], [wr[0], wr[1] - 0.004, wr[2] + 0.001, 0.0385], [wr[0], wr[1] - 0.006, wr[2] + 0.002, 0.026]], 12, 4), rib], [rod([wr[0], wr[1] + 0.01, wr[2] - 0.004], [wr[0], wr[1] - 0.045, wr[2] + 0.012], 0.022, 0.024), skin], [ell(0.02, 0.037, 0.031, wr[0], wr[1] - 0.066, wr[2] + 0.017, 10), skin]];
    for (let f = 0; f < 4; f++) P.push([rod([wr[0], wr[1] - 0.09, wr[2] + 0.041 - f * 0.0155], [wr[0] - x * 0.012, wr[1] - 0.138 + Math.abs(f - 1.4) * 0.008, wr[2] + 0.046 - f * 0.0155], 0.0088, 0.007, 6, 1), skin]); P.push([rod([wr[0] - x * 0.008, wr[1] - 0.05, wr[2] + 0.042], [wr[0] - x * 0.022, wr[1] - 0.094, wr[2] + 0.06], 0.0105, 0.008, 6, 1), skin]);
    const q = limb(x * 0.196, 1.375, 0, P); q.rotation.z = x * 0.085; rig.arms.push(q);
  }
  // 頭:あごを細く、ほおをふっくら。顔は点のような目と小さな鼻で、あっさりと
  const skull = new THREE.SphereGeometry(1, 22, 16); { const p = skull.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const d = Math.max(0, -y); x *= 1 - 0.27 * d ** 1.9 + 0.055 * Math.exp(-((y + 0.32) ** 2) * 14) * (z > 0 ? 1 : 0); z *= z > 0 ? 1 - 0.13 * d ** 2 : 1 - 0.32 * d ** 1.2; if (z > 0.55) z = 0.55 + (z - 0.55) * 0.84; p.setXYZ(i, x * 0.099, y * 0.122, z * 0.111); } skull.computeVertexNormals(); }
  const old = type === 'gran', eye = old ? 0x3a2c24 : 0x1c1310, blush = new THREE.Color(skin).lerp(new THREE.Color(0xf07868), type === 'child' || L.long ? 0.3 : 0.16).getHex(), lash = old ? 0x6a5a50 : 0x1c1310;
  // 顔の表面の z(部品を浮かせないため)
  const fz = (x, y) => { const Y = y / 0.122, d = Math.max(0, -Y), w = 1 - 0.27 * d ** 1.9 + 0.055 * Math.exp(-((Y + 0.32) ** 2) * 14), X = x / 0.099 / w, z = Math.sqrt(Math.max(0, 1 - X * X - Y * Y)) * (1 - 0.13 * d * d); return (z > 0.55 ? 0.55 + (z - 0.55) * 0.84 : z) * 0.111; };
  const H = [[skull, skin], [ell(0.0115, 0.0105, 0.0115, 0, -0.016, fz(0, -0.016) + 0.002, 10), skin], [tube([[-0.0165, -0.0525, fz(0.0165, -0.0525), 0.0019], [0, -0.0565, fz(0, -0.0565) + 0.0005, 0.0026], [0.0165, -0.0525, fz(0.0165, -0.0525), 0.0019]], 6, 8), 0xa04a40]];
  for (const q of [-1, 1]) {
    const ex = q * 0.037, ey = 0.006, ez = fz(ex, ey), big = type === 'child' ? 1.15 : L.long ? 1.08 : old ? 0.8 : 0.92, by = 0.036 + (type === 'father' ? -0.002 : 0);
    H.push([ell(0.013, 0.025, 0.017, q * 0.098, -0.006, -0.004, 10), skin], [ell(0.0098 * big, 0.0142 * big, 0.0055, ex, ey, ez - 0.0005, 12), eye], [ell(0.0032, 0.0036, 0.0018, ex + 0.0028, ey + 0.0055, ez + 0.0046, 6), 0xffffff], [tube([[ex - q * 0.0125, ey + 0.0095 * big, fz(ex - q * 0.0125, ey + 0.0095) + 0.001, 0.0011], [ex, ey + 0.0165 * big, fz(ex, ey + 0.0165) + 0.0022, 0.0022], [ex + q * 0.0145, ey + 0.009 * big, fz(ex + q * 0.0145, ey + 0.009) + 0.001, 0.0015]], 6, 7), lash]);
    H.push([tube([[q * 0.021, by, fz(0.021, by) + 0.001, 0.0021], [q * 0.038, by + 0.0055, fz(0.038, by + 0.0055) + 0.0015, type === 'father' || type === 'passer' ? 0.0042 : 0.0029], [q * 0.056, by - 0.0005, fz(0.056, by) + 0.001, 0.0013]], 6, 7), old ? 0xa8a298 : hair], [ell(0.0165, 0.0095, 0.004, q * 0.053, -0.027, fz(0.053, -0.027) - 0.0012, 10), blush]);
    if (old) H.push([tube([[q * 0.021, -0.022, fz(0.021, -0.022), 0.0009], [q * 0.03, -0.04, fz(0.03, -0.04) + 0.0003, 0.0012], [q * 0.03, -0.054, fz(0.03, -0.054), 0.0007]], 4, 5), 0xc99a78]);
  }
  // 髪:地肌をおおう面(生え際より下は切り取る)と、毛の束
  const line = (x, z) => (z > -0.12 ? 0.52 - 0.95 * Math.max(0, Math.abs(x) - 0.62) - Math.max(0, 0.35 - z) * 0.9 : -0.66), shell = new THREE.SphereGeometry(1, 24, 16).toNonIndexed(); { const p = shell.attributes.position, keep = []; for (let i = 0; i < p.count; i += 3) { let ok = false; for (let k = 0; k < 3; k++) if (p.getY(i + k) > line(p.getX(i + k), p.getZ(i + k))) ok = true; if (ok) for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k), d = Math.max(0, -y), w = 1 + 0.014 * Math.sin(Math.atan2(x, z + 0.3) * 24); keep.push(x * 0.1075 * w * (1 - 0.2 * d * d), y * 0.133 + 0.002, (z * 0.121 - 0.003) * w * (1 - 0.22 * d)); } } shell.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); for (const k of ['normal', 'uv']) shell.deleteAttribute(k); const q = mergeVertices(shell, 1e-4); q.computeVertexNormals(); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(q.attributes.position.count * 2).fill(0), 2)); H.push([q, hair]); }
  // 毛の束は頭の丸みに沿わせる
  const lock = (x0, y0, z0, x1, y1, z1, r, c = hair, flat = 1) => H.push([tube([[x0, y0, z0, r * 0.7], [(x0 + x1) / 2 + (x0 + x1) * 0.1, (y0 + y1) / 2 + 0.006, (z0 + z1) / 2 + (z1 > 0 ? 0.013 : -0.006) * flat, r], [x1, y1, z1, r * 0.22]], 6, 7), c]);
  const bangs = (cnt, y, wide, r, part = 0, jag = 0.006) => { for (let i = 0; i < cnt; i++) { const u = i / (cnt - 1) * 2 - 1, x = u * wide, yy = y - Math.abs(u) ** 2.4 * 0.034 + (i % 2 ? jag : 0); lock(part + x * 0.35, 0.122, 0.036, x, yy, Math.max(0.03, 0.111 - u * u * 0.055), r, i % 3 ? hair : hair2); } };
  if (type === 'father') bangs(8, 0.07, 0.084, 0.017, -0.045); else if (type === 'passer') bangs(7, 0.066, 0.084, 0.017, 0.03);
  else if (type === 'child') { bangs(9, 0.046, 0.09, 0.0175, 0.01, 0.01); for (let i = 0; i < 4; i++) lock(-0.02 + i * 0.012, 0.12, -0.03, -0.04 + i * 0.026, 0.152 - (i % 2) * 0.01, -0.06 + (i % 2) * 0.02, 0.011, hair, 0); }
  else if (L.long) { bangs(9, 0.05, 0.088, 0.0175, 0.018, 0.004); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) lock(q * 0.094, 0.05, 0.03 - i * 0.034, q * (0.094 - i * 0.006), -0.112 - (i % 2) * 0.012, 0.034 - i * 0.036, 0.024, i % 2 ? hair2 : hair, 0.3); for (let i = 0; i < 6; i++) { const u = i / 5 * 2 - 1; lock(u * 0.072, 0.02, -0.103 + u * u * 0.03, u * 0.07, -0.125 + Math.abs(u) * 0.012, -0.076 + u * u * 0.03, 0.029, i % 2 ? hair2 : hair); } }
  else if (old) { for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; lock(u * 0.03, 0.13, -0.03, u * 0.1, 0.075 - Math.abs(u) * 0.055, 0.088 - Math.abs(u) ** 1.6 * 0.07, 0.019, i % 2 ? hair : hair2); } }
  if (L.bun) { H.push([ell(0.046, 0.042, 0.042, 0, 0.1, -0.105, 16), hair], [new THREE.TorusGeometry(0.036, 0.009, 8, 18).rotateX(0.75).translate(0, 0.09, -0.092), hair2], [rod([-0.06, 0.112, -0.1], [0.062, 0.1, -0.106], 0.003, 0.003, 6, 2), 0xa8452e]); }
  if (L.glasses) { for (const q of [-1, 1]) H.push([new THREE.TorusGeometry(0.0235, 0.0021, 6, 22).scale(1.08, 0.92, 1).translate(q * 0.037, 0.005, 0.108), 0x5a4030], [rod([q * 0.061, 0.01, 0.105], [q * 0.104, 0.008, 0.0], 0.0019, 0.0019, 6, 2), 0x5a4030]); H.push([rod([-0.012, 0.009, 0.111], [0.012, 0.009, 0.111], 0.0019, 0.0019, 6, 2), 0x5a4030]); }
  if (L.cap) H.push([new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(0.121, 0.112, 0.13).translate(0, 0.044, -0.002), night ? 0x14213d : 0x6a5a45], [ell(0.088, 0.007, 0.07, 0, 0.05, 0.135, 18), night ? 0x0c1426 : 0x584a38]);
  if (L.cap && night) H.push([ell(0.016, 0.02, 0.006, 0, 0.095, 0.118, 8), 0xd9b13b]);
  // 閉じたまぶた(寝ているときだけ)
  rig.lids = tinted(mat, [-1, 1].flatMap((q) => [[ell(0.0165, 0.019, 0.0085, q * 0.037, 0.008, fz(0.037, 0.008) - 0.001, 12), skin], [tube([[q * 0.024, 0.004, fz(0.024, 0.004) + 0.0066, 0.0012], [q * 0.037, -0.002, fz(0.037, -0.002) + 0.0076, 0.0019], [q * 0.051, 0.003, fz(0.051, 0.003) + 0.0056, 0.0012]], 6, 7), lash]])); rig.lids.visible = false; rig.head.add(rig.lids);
  rig.head.position.set(0, 1.62, L.stoop ? 0.05 : 0); rig.head.scale.setScalar(hs); rig.head.add(tinted(mat, H));
  if (L.stoop) body.rotation.x = L.stoop * 0.6;
  // 寝ているときの掛け布団のふくらみ
  // 体の形にふんわり盛り上がって、端は布団になじむ
  const quilt = (y0, y1, m, lift) => {
    const N = 16, P = [], I = [], bump = (x, y) => { const s = (c, w, k) => k * Math.exp(-(((y - c) / w) ** 2)), top = s(1.12, 0.32, 0.2) + s(0.78, 0.26, 0.14) + s(0.36, 0.34, 0.1) + s(0.02, 0.12, 0.13), wide = 0.23 + 0.06 * Math.exp(-(((y - 1.1) / 0.35) ** 2)), q = Math.exp(-((Math.abs(x) / wide) ** 2.6)); return top * q + (0.007 * Math.sin(x * 34 + y * 7) * Math.sin(y * 13 + x * 5) + 0.006 * Math.sin((x + y) * 29)) * (0.35 + q) + 0.018 * (1 - ((x / 0.47) ** 4)); };
    for (let j = 0; j <= m; j++) for (let i = 0; i <= N; i++) { const x = (i / N * 2 - 1) * 0.47, y = y0 + (y1 - y0) * j / m, e = Math.max(0, Math.abs(x) - 0.42) / 0.05; P.push(x, y, -0.085 + bump(x, y) * (1 - e * 0.7) - e * 0.05 + lift); }
    for (let j = 0; j < m; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i; I.push(k, k + 1, k + N + 2, k, k + N + 2, k + N + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const cloth = { father: 0x6f8bb0, mother: 0xd79aa2, child: 0x86b4d4, gran: 0xc79ab2 }[type] || 0x999999;
  rig.cover = tinted(mat, [[quilt(-0.12, 1.24, 20, 0), cloth], [quilt(1.2, 1.4, 4, 0.012), 0xf6f1e6]]); rig.cover.visible = false; root.add(rig.cover);
  root.scale.setScalar(L.s);
  return { root, body, rig };
}

export class Resident {
  constructor(game, type, station, opts = {}) {
    this.game = game; this.type = type; this.name = LOOK[type].name; this.s = LOOK[type].s;
    const b = buildBody(type, game.tod === 'night', opts.color);
    this.mesh = b.root; this.rig = b.rig; this.mesh.rotation.order = 'YXZ';
    game.scene.add(this.mesh);
    this.x = 0; this.y = F1; this.z = 0; this.h = 0; this.path = []; this.state = 'idle'; this.timer = 0; this.alert = 0; this.seen = 0; this.stride = 0;
    this.home = station; this.station = station; this.checks = 0; this.speed = type === 'child' ? 1.2 : type === 'gran' ? 0.65 : 1.0;
    this.opened = []; this.gone = false; this.doze = 0;
    this.place(station); if (this.state !== 'sleep') this.pose(false);
  }

  place(key) {
    const st = this.game.info.stations[key];
    this.station = key; this.x = st.x; this.z = st.z; this.y = st.floor ? F2 : F1; this.path = [];
    if (key.startsWith('bed_')) this.lieDown(st);
    else { this.state = 'idle'; this.faceTo(st.face[0], st.face[1]); this.h = this.targetH; this.timer = this.game.rng.range(6, 18); this.sit(st); }
  }

  // こたつや椅子では座る
  sit(st) {
    if (!st.seat || this.type === 'cat') return;
    this.standAt = [this.x, this.z]; [this.x, this.z] = st.seat;
    const f = st.faceSeat || st.face; this.faceTo(f[0], f[1]); this.h = this.targetH; this.sitting = st.drop;
  }
  stand() { this.doze = 0; if (!this.sitting) return; [this.x, this.z] = this.standAt; this.sitting = 0; }

  lieDown(st) {
    this.state = 'sleep'; this.alert = 0; this.seen = 0;
    this.mesh.position.set(st.lie[0], st.lie[1] - 0.02, st.lie[2] - 0.75 + 1.62 * this.s); this.mesh.rotation.set(-Math.PI / 2, 0, 0);
    this.tuck(true);
    this.x = st.x; this.z = st.z;
  }
  wake() { this.mesh.rotation.set(0, this.h, 0); this.tuck(false); this.state = 'idle'; this.timer = 1.5; }

  // 布団に入ると、出ているのは頭だけ
  tuck(on) { if (!this.rig.cover) return; this.rig.cover.visible = on; this.rig.lids.visible = on; this.rig.body.rotation.x = on ? 0 : this.rig.stoop; for (const q of [this.rig.torso, ...this.rig.arms, ...this.rig.legs]) q.visible = !on; }

  get floor() { return floorOf(this.y); }
  get person() { return this.type !== 'cat'; }
  get awake() { return this.state !== 'sleep' && !this.gone; }
  get free() { return this.awake && !this.hunting && !this.scared && (this.state === 'idle' || this.state === 'walk') && !this.errandOn; }
  head() { return new THREE.Vector3(this.x, this.y + 1.55 * this.s - (this.sitting || 0) * this.s, this.z); }
  faceTo(x, z) { this.targetH = Math.atan2(x - this.x, z - this.z); }

  goto(floor, x, z, then, speed) {
    if (this.state === 'sleep') this.wake();
    this.stand();
    this.path = this.game.nav.path(this.floor, this.x, this.z, floor, x, z);
    this.state = 'walk'; this.then = then; this.walkSpeed = speed || this.speed; this.errandOn = false;
    if (!this.path.length) this.arrive();
  }

  gotoStation(key, speed) {
    const st = this.game.info.stations[key], rng = this.game.rng;
    this.station = key;
    this.goto(st.floor, st.x, st.z, () => {
      if (key.startsWith('bed_')) { this.lieDown(st); return; }
      this.state = 'idle'; this.faceTo(st.face[0], st.face[1]); this.timer = rng.range(8, 22); this.sit(st);
      if (key.startsWith('wc')) { this.timer = 7; this.flush = true; }
      if (key === 'bath') { this.timer = 30; this.game.say(this, 'ふぅ〜……', 1.5); }
      if (key === 'kitchen') this.timer += 8;
      if (this.person && (key === 'kotatsu' || key === 'sofa') && rng.chance(0.28)) { this.doze = rng.range(20, 38); this.timer = this.doze + 4; }
    }, speed);
  }

  // 用事:指定の場所へ行って何かする
  errand(where, { say, speed = 1.1, stay = 5, at } = {}) {
    const st = typeof where === 'string' ? this.game.info.stations[where] : where;
    if (!st) return;
    if (say) this.say(say);
    this.goto(st.floor, st.x, st.z, () => { this.errandOn = false; this.state = 'idle'; this.timer = stay; if (st.face) this.faceTo(st.face[0], st.face[1]); at?.(); }, this.speed * speed);
    if (this.state === 'walk') this.errandOn = true;
    this.station = typeof where === 'string' ? where : 'errand';
  }

  arrive() { this.path = []; const t = this.then; this.then = null; this.state = 'idle'; this.timer = 4; if (t) t(); }
  say(text) { this.game.say(this, text); }

  hear(noise) {
    if (this.gone || !this.person || this.game.over || this.game.busted) return;
    const g = this.game, W = g.world, nf = floorOf(noise.y - 0.2);
    let d = Math.hypot(noise.x - this.x, noise.z - this.z);
    if (nf !== this.floor) d += 1.9; else d += W.wallsBetween(this.head(), new THREE.Vector3(noise.x, noise.y, noise.z)) * 0.9;
    let sens = g.wary ? 1.15 : 1;
    if (this.state === 'sleep') sens = 0.6; else if (this.doze > 0) sens = 0.62; else if (this.station === 'sofa' || this.station === 'kotatsu') sens *= 0.72; else if (this.station === 'bath') sens *= 0.55;
    if (this.type === 'gran') sens *= 0.75;
    const reach = noise.r * sens;
    if (d >= reach) return;
    // 深夜のトイレの音は家族だと思う
    if (noise.kind === 'flush' && g.people().length > 1) { if (this.awake) this.say('誰かトイレかな'); return; }
    this.alert += (0.25 + 0.75 * (1 - d / reach)) * (noise.r / 6) * (noise.kind === 'toss' ? 1 : g.ease.hear); // 投げた物の音は、気をそらす技なので鈍らせない
    if (this.state === 'sleep') {
      if (this.alert > 1.25) { this.wake(); this.say(g.rng.pick(['ん……今の音、なに？', 'んん……誰？', '……物音がした？'])); this.investigate(noise.x, nf, noise.z); }
      return;
    }
    if (this.doze > 0) { if (this.alert > 0.7) { this.doze = 0; this.say('はっ……寝てた。今の音は？'); this.investigate(noise.x, nf, noise.z); } return; }
    if (noise.kind === 'toss') this.alert = Math.max(1, this.alert); // 何かが飛んできた音は、必ず見に行く
    if (this.alert >= 1 && this.state !== 'investigate' && this.state !== 'check') {
      this.say(g.rng.pick(['……誰かいるの？', '今、音したよね？', 'なんの音だろう', 'ん？ だれ？'])); this.investigate(noise.x, nf, noise.z);
    } else if (this.alert > 0.45 && this.state === 'idle') { this.faceTo(noise.x, noise.z); if (!this.hmm) { this.say('ん？'); this.hmm = 6; } } else if (this.state === 'investigate' && this.alert > 1.3) { this.alert = 1; this.investigate(noise.x, nf, noise.z); }
  }

  investigate(x, floor, z) {
    if (this.game.threw && Math.hypot(this.game.threw.x - x, this.game.threw.z - z) > 2) this.game.lured = true;
    this.invests = (this.invests || 0) + 1; this.alert = 0.6;
    this.goto(floor, x, z, () => { this.state = 'investigate'; this.timer = 3.6; this.scanH = this.h; }, this.speed * 0.85);
    if (this.state === 'walk') this.hunting = true;
  }

  // 泥棒を見た:電話をかけながら、遠くの部屋へ逃げる。追いかけてはこない
  panic(first) {
    if (this.state === 'sleep') this.wake(); this.stand(); this.seen = 0; this.alert = 0; this.hunting = false; this.errandOn = false; this.path = []; this.scared = true; this.calling = first; this.state = 'panic'; this.timer = first ? 1.7 : 1.1; this.faceTo(this.game.player.x, this.game.player.z);
    if (!first) this.game.later(0.9, () => this.say(this.game.rng.pick(['えっ、なに！？ 泥棒！？', '泥棒だって！？', 'だれか来て！'])));
  }
  // 逃げるとき、泥棒の体を通り抜けずに横をすり抜ける(見た目だけ、壁のない側へよける)
  dodge() {
    const g = this.game, p = g.player, R = 0.62, dx = this.x - p.x, dz = this.z - p.z; if (Math.abs(this.y - p.y) > 1.2 || Math.hypot(dx, dz) >= R) { this.side = 0; return; }
    const sx = Math.cos(this.h), sz = -Math.sin(this.h), a = dx * sx + dz * sz, along = Math.sqrt(Math.max(0, dx * dx + dz * dz - a * a)), wide = Math.sqrt(R * R - along * along);
    if (!this.side) { const clear = (s) => !g.world.blocked(p.x + sx * wide * s, p.z + sz * wide * s, this.y, 1.6, 0.15); this.side = Math.sign(a) || 1; if (!clear(this.side) && clear(-this.side)) this.side *= -1; }
    const k = wide * this.side - a; this.mesh.position.x += sx * k; this.mesh.position.z += sz * k;
  }
  hideAway() {
    const g = this.game, p = g.player, S = Object.values(g.info.stations).filter((s) => s.floor === this.floor).sort((a, b) => Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z)), s = S[Math.min(S.length - 1, g.people().indexOf(this) % 3)];
    if (!s || Math.hypot(s.x - p.x, s.z - p.z) < Math.hypot(this.x - p.x, this.z - p.z) + 1) { this.timer = 5; return; }
    this.goto(s.floor, s.x, s.z, () => { this.state = 'panic'; this.timer = 1e9; this.faceTo(p.x, p.z); }, this.speed * 1.9);
  }

  // 近くの隠れ場所を開けに行く
  checkHide(hide, sure) {
    this.goto(hide.floor, hide.stand.x, hide.stand.z, () => { this.state = 'check'; this.timer = sure ? 0.9 : 1.7; this.hide = hide; this.sure = sure; this.faceTo(hide.pos.x, hide.pos.z); this.say(sure ? 'そこにいるんでしょ！' : 'まさか、ここに……？'); }, this.speed * (sure ? 1.3 : 0.75));
    this.hunting = true;
  }

  backHome() {
    this.hunting = false; this.alert = 0.2;
    if (this.game.tod === 'night' && this.home.startsWith('bed_')) this.gotoStation(this.home); else this.gotoStation(this.game.nextStation(this));
  }

  canSee(p, range, fov) {
    const eye = this.head(); if (p.y > this.game.info.roofY && this.game.inside(this)) return 0; // 天井の上は見えない
    for (const py of [p.height - 0.12, p.height * 0.55]) {
      const dx = p.x - eye.x, dz = p.z - eye.z, ty = p.y + py, d = Math.hypot(dx, dz);
      if (d > range || Math.abs(ty - eye.y) > 2.2) continue;
      if (Math.abs(angleDiff(Math.atan2(dx, dz), this.h)) > (d < 1.0 ? fov * 1.8 : fov)) continue;
      if (this.game.world.los(eye, { x: p.x, y: ty, z: p.z })) return d;
    }
    return 0;
  }

  look(dt) {
    const g = this.game, p = g.player, E = g.ease;
    if (this.state === 'sleep' || this.gone || !this.person || this.doze > 0 || g.busted) return;
    let d = 0;
    const still = p.box && !p.moving;
    if (!p.hidden && p.z < 9.2) { // 道路にいる分にはただの通行人
      const lit = g.isLit(p.x, p.z, p.y) || p.torch;
      d = this.canSee(p, (lit ? E.lit : E.dark * (g.kit.has('tenugui') ? 0.8 : 1)) * (p.crouch ? E.low : 1), 0.96);
      if (d && still && d > 1.1) { if (!this.boxed) { this.boxed = true; this.say('こんな所に段ボール、置いたっけ……'); } d = 0; }
      if (d) {
        let k = clamp(2.0 - d * 0.25, 0.38, 1.8) * E.see * (lit ? 1 : 0.65) * (p.crouch ? 0.6 : 1) * (p.moving ? 1 : 0.7) * (g.wary ? 1.25 : 1) * (g.slips ? 1 : E.first);
        if (!g.wasInside && !g.bag.length && !g.inside(p)) k *= 0.4; // まだ何もしていない来客に見える
        this.seen += dt * k; this.lastSeen = { x: p.x, z: p.z, floor: floorOf(p.y) };
        if (this.seen > 0.2) { this.spotted = true; this.faceTo(p.x, p.z); if (this.state !== 'notice') { this.stand(); this.state = 'notice'; this.path = []; this.errandOn = false; this.say(p.box ? '箱が……動いた！？' : g.wasInside || g.bag.length ? '……え？' : 'どちらさま……？'); } this.timer = 1.2; }
        if (this.seen >= 1) g.caught('seen', this);
      }
    }
    if (!d && this.seen > 0) {
      this.seen = Math.max(0, this.seen - dt * 0.5); if (!this.seen && this.spotted) { this.spotted = false; g.slips++; }
    }
    // 見失ったら見に行く。seen が先に0へ戻ることもあるので、上の if の中には入れない(入れると固まったままになる)
    if (!d && this.state === 'notice' && this.timer <= 0) { const l = this.lastSeen; if (l) { this.say('今、誰かいた……？'); this.investigate(l.x, l.floor, l.z); } else this.state = 'idle'; }
  }

  // 開けっぱなしの戸や引き出し、足跡、知らない靴に気づく
  notice() {
    const g = this.game, p = g.player;
    if (!this.awake || !this.person || this.doze > 0 || g.busted || this.state === 'notice' || this.state === 'check') return;
    const test = (pos, floor, far = 4.2) => {
      if (floor !== this.floor) return false;
      const dx = pos.x - this.x, dz = pos.z - this.z;
      if (Math.hypot(dx, dz) > far || Math.abs(angleDiff(Math.atan2(dx, dz), this.h)) > 0.9) return false;
      return g.world.los(this.head(), { x: pos.x - dx * 0.08, y: pos.y, z: pos.z - dz * 0.08 }, null, true);
    };
    const react = (add, text, pos) => { this.alert += add; this.say(text); if (this.alert >= 1) this.investigate(pos.x, this.floor, pos.z); };
    for (const d of g.world.doors) if (d.leftOpen && !d.noticed && d.open >= 0.25 && test(d.pos, floorOf(d.y0))) { d.noticed = true; react(d.exterior ? 1.1 : 0.55, d.exterior ? `えっ、${d.name}が開いてる……！` : `あれ？ ${d.name}、閉めたはず……`, d.pos); return; }
    for (const c of g.info.containers) if (c.opened && !c.noticed && test(c.pos, c.floor)) { c.noticed = true; react(0.8, `${c.name}が開けっぱなし……？`, c.pos); return; }
    for (const b of g.returns) if (b.big && b.it.taken && !b.neko && !b.noticed && test(b.pos, b.it.fl)) { b.noticed = true; react(0.95, g.rng.pick([`えっ……${b.it.name}がない！？`, `ちょっと！ ${b.it.name}どこいったの！？`]), b.pos); return; }
    if (g.phys) for (const b of g.phys.bodies) if (b.rec && b.moved && !b.seen && !b.gone && !b.awake && b.mass > 1.5 && b !== p.held) { const t = b.body.translation(), lying = g.phys.tilt(b) < 0.7; if ((lying || Math.hypot(t.x - b.home.x, t.z - b.home.z) > 0.9) && test(t, floorOf(t.y - 0.2), 3.6)) { b.seen = true; react(lying ? 0.6 : 0.4, lying ? `あれ、${b.name}が倒れてる……` : `${b.name}、ここに置いたっけ？`, t); return; } }
    const s = g.shoes; if (s && !s.noticed && test(s, floorOf(s.y))) { s.noticed = true; react(1.2, '……この靴、誰の？', s); return; }
    if (g.prints.n && !g.prints.noticed) for (const q of g.prints.at) if (test(q, floorOf(q.y), 2.6)) { g.prints.noticed = true; react(1.0, 'え……土足の足跡！？', q); return; }
    if (this.station === 'kitchen' && this.state === 'idle' && g.did.has('pudding') && !g.puddingNoticed) { g.puddingNoticed = true; react(0.7, g.rng.pick(['プリンがない！！ 名前書いといたのに！', '誰よ、プリン食べたの……']), p.hidden ? this : p); }
  }

  openDoors() {
    const g = this.game;
    for (const d of g.world.doors) {
      if (floorOf(d.y0) !== this.floor) continue;
      if (Math.hypot(d.pos.x - this.x, d.pos.z - this.z) < 0.75 && d.open < 0.9 && this.state === 'walk' && !this.opened.includes(d) && !(d.exterior && this.path.length < 2)) { this.opened.push(d); g.emit('door', d.pos, this); d.anim = { to: 1, speed: 2.2 }; }
    }
    for (let i = this.opened.length - 1; i >= 0; i--) {
      const d = this.opened[i], p = g.player;
      if (Math.hypot(d.pos.x - this.x, d.pos.z - this.z) > 1.3) { this.opened.splice(i, 1); if (Math.hypot(d.pos.x - p.x, d.pos.z - p.z) > 0.6) { d.anim = { to: 0, speed: 2 }; d.leftOpen = false; d.noticed = false; } }
    }
  }

  update(dt) {
    if (this.gone) return;
    const g = this.game, rng = g.rng;
    if (this.hmm > 0) this.hmm -= dt;
    if (this.doze > 0) { this.doze -= dt; if (this.doze <= 0) this.say('……おっと、寝てた'); }
    this.alert = Math.max(0, this.alert - dt * 0.075);
    this.look(dt);
    if (g.over) return;
    if (this.stun > 0) { this.stun -= dt; this.pose(false); return; }
    if (this.person && this.state === 'walk' && !this.ouch) for (const n of g.info.noisy) if (n.kind === 'block' && n.floor === this.floor && Math.hypot(n.x - this.x, n.z - this.z) < 0.2) { this.ouch = true; this.stun = 2.6; this.say('いったぁ！！ ブロック踏んだ……'); g.sound.play('block', g.spatial(this)); break; }
    let moving = false;
    if (this.state === 'walk') {
      const next = this.path[0];
      if (!next) this.arrive();
      else {
        const dx = next[0] - this.x, dz = next[1] - this.z, d = Math.hypot(dx, dz), step = this.walkSpeed * dt;
        this.faceTo(next[0], next[1]);
        const wait = this.opened.some((q) => q.open < 0.6 && Math.hypot(q.pos.x - this.x, q.pos.z - this.z) < 0.55); // 目の前の戸が開くのを待つ
        if (!wait) {
          if (d <= step) { this.x = next[0]; this.z = next[1]; this.path.shift(); } else { this.x += dx / d * step; this.z += dz / d * step; }
          if (d > 0.001) g.phys?.brush(this, dx / d, dz / d);
          moving = true; this.y = g.world.ground(this.x, this.z, this.y).h; this.stride += step;
          if (this.stride > (this.type === 'cat' ? 0.35 : 0.62)) { this.stride = 0; g.emit(this.type === 'cat' ? 'paw' : 'step', { x: this.x, y: this.y, z: this.z }, this); }
        }
      }
    } else if (this.state === 'idle') {
      this.timer -= dt;
      if (this.timer <= 0) {
        if (this.flush) { this.flush = false; g.emit('flush', { x: this.x, y: this.y, z: this.z }, this); }
        if (g.tod === 'night' && this.person && this.home.startsWith('bed_')) this.gotoStation(this.home); else this.gotoStation(g.nextStation(this));
      }
    } else if (this.state === 'investigate') {
      this.timer -= dt; this.targetH = this.scanH + Math.sin((3.6 - this.timer) * 1.9) * 1.5;
      if (this.timer <= 0) {
        const p = g.player, near = g.world.hides.filter((q) => q.floor === this.floor && q !== this.lastHide && Math.hypot(q.stand.x - this.x, q.stand.z - this.z) < 3.0), chance = clamp(0.12 + 0.15 * ((this.invests || 1) - 1), 0, 0.5);
        if (near.length && this.checks < 2 && rng.chance(chance)) { this.checks++; const h = p.hidden && near.includes(p.hidden) && rng.chance(0.35) ? p.hidden : rng.pick(near); this.lastHide = h; this.checkHide(h, false); } else { this.checks = 0; this.say(rng.pick(['……気のせいか', g.hasCat ? 'ねこかな……' : '家鳴りかな……', '気にしすぎか', 'なんだ、なにもないか'])); this.backHome(); }
      }
    } else if (this.state === 'check') {
      this.timer -= dt;
      if (this.timer <= 0) {
        const h = this.hide; g.emit('door', h.pos, this);
        if (g.player.hidden === h) { if (h.pretend && !g.isLit(h.pos.x, h.pos.z, h.pos.y) && rng.chance(0.85)) { this.say('なんだ、もう寝てるのか……'); g.fooled = true; this.checks = 0; this.backHome(); } else g.caught('found', this); } else { this.say('……いない'); this.checks = 0; this.backHome(); }
      }
    } else if (this.state === 'notice') this.timer -= dt; else if (this.state === 'panic') { this.timer -= dt; if (this.timer <= 0) this.hideAway(); }
    this.openDoors();
    if (this.state === 'sleep') return;
    if (this.targetH !== undefined) this.h += clamp(angleDiff(this.targetH, this.h), -dt * 5, dt * 5);
    this.pose(moving);
  }

  pose(moving) {
    const g = this.game, r = this.rig, sit = this.sitting || 0, cat = this.type === 'cat', sw = moving ? Math.sin(g.time * (cat ? 14 : 7) * (this.walkSpeed || 1) ** 0.5) * (cat ? 0.6 : 0.48) : 0;
    this.mesh.position.set(this.x, this.y - sit * this.s, this.z); this.mesh.rotation.set(0, this.h, 0); if (this.scared) this.dodge();
    if (cat) { r.legs.forEach((l, i) => { l.rotation.x = sw * (i === 0 || i === 3 ? 1 : -1); }); r.tail.rotation.z = Math.sin(g.time * 1.7) * 0.4; return; }
    r.legs.forEach((l, i) => { const q = sw * (i ? -1 : 1); l.rotation.x = sit ? -1.5 : q; r.shins[i].rotation.x = sit ? (sit > 0.5 ? 0.1 : 1.45) : Math.max(0, -q) * 1.3; });
    r.arms.forEach((a, i) => { a.rotation.x = this.scared ? (this.calling && i ? -2.35 : moving ? -sw * (i ? -1 : 1) * 1.2 : -1.0) : sit ? -0.75 : this.state === 'idle' && this.station === 'kitchen' ? -0.9 + Math.sin(g.time * 5 + i) * 0.12 : -sw * (i ? -1 : 1) * 0.9; });
    r.head.rotation.x = this.doze > 0 ? 0.55 : this.state === 'idle' && sit ? 0.08 : 0; r.head.rotation.y = this.state === 'investigate' ? Math.sin(g.time * 2.3) * 0.5 : 0;
  }
}

// ---------- 番犬 ----------
export class Dog {
  constructor(game, x, z) {
    this.game = game; this.name = game.info.dogName; this.type = 'dog'; this.x = x; this.z = z; this.y = 0; this.fed = false; this.cool = 0; this.seen = 0;
    const b = buildBody('dog', false, game.rng.pick([0xc98a45, 0x8a6a4a, 0xe8dcc4, 0x4a4038])); this.mesh = b.root; this.rig = b.rig; this.mesh.position.set(x, 0, z); game.scene.add(this.mesh);
  }
  update(dt) {
    const g = this.game, p = g.player, d = Math.hypot(p.x - this.x, p.z - this.z), t = g.time;
    this.cool -= dt; this.rig.tail.rotation.z = Math.sin(t * (this.fed ? 16 : 5)) * (this.fed ? 0.8 : 0.25);
    if (d < 6 && p.z < 9.2) { this.mesh.rotation.y += clamp(angleDiff(Math.atan2(p.x - this.x, p.z - this.z), this.mesh.rotation.y), -dt * 4, dt * 4); }
    if (this.fed || p.hidden || g.inside(p) || p.z > 9.2 || p.y > 2) return;
    const range = (g.tod === 'night' ? 2.6 : 3.8) * (p.crouch ? 0.6 : 1) * (p.moving ? 1 : 0.6);
    if (d < range && this.cool <= 0) { this.cool = 5.5; this.barks = (this.barks || 0) + 1; g.count('dogBark'); g.emit('bark', { x: this.x, y: 0, z: this.z }); g.ui.toast(`${this.name}がほえた！`, 'noise'); g.noise(8.5, { x: this.x, y: 0.3, z: this.z }); }
    this.rig.head.rotation.x = this.cool > 4.6 ? Math.sin(t * 22) * 0.25 : 0;
  }
}

// ---------- 家の前を通る人(夜は見回りの警察官)と、訪ねてくる人 ----------
export class Passer {
  constructor(game, type = 'passer') {
    this.game = game; this.type = type;
    const b = buildBody(type, game.tod === 'night'); this.mesh = b.root; this.rig = b.rig; this.mesh.visible = false; game.scene.add(this.mesh);
    this.name = type === 'passer' ? (game.tod === 'night' ? '見回りの警察官' : LOOK.passer.name) : LOOK[type].name;
    this.wait = game.rng.range(25, 55); this.active = false; this.seen = 0; this.stride = 0; this.x = 0; this.y = 0; this.z = 11; this.h = 0;
  }
  head() { return new THREE.Vector3(this.x, 1.5, this.z); }

  // 通報のあと:見つけた本人は電話をかけ、ほかの人は立ち止まって見ている
  stareAt(dt) { const p = this.game.player; this.seen = 0; if (!this.active) return; this.h += clamp(angleDiff(Math.atan2(p.x - this.x, p.z - this.z), this.h), -dt * 5, dt * 5); this.mesh.rotation.y = this.h; this.rig.legs.forEach((l, i) => { l.rotation.x = 0; this.rig.shins[i].rotation.x = 0; }); this.rig.arms.forEach((a, i) => { a.rotation.x = this.game.busted.who === this && i ? -2.35 : -0.1; }); }

  // 家まで来て呼び鈴を押し、帰る
  visit(done) { const f = this.game.info.front, gx = this.game.info.gate; this.active = true; this.mesh.visible = true; this.x = 14; this.z = 11; this.done = done; this.route = [[gx, 10.6], [gx, 8.6], [f.x + 0.25, f.z + 1.35, 'ring'], [gx, 8.6], [gx, 10.6], [-15, 11]]; }

  update(dt) {
    const g = this.game;
    if (g.busted) { this.stareAt(dt); return; }
    if (!this.active) { if (this.type !== 'passer') return; this.wait -= dt; this.seen = Math.max(0, this.seen - dt); if (this.wait <= 0) { this.active = true; this.dir = g.rng.chance(0.5) ? 1 : -1; this.x = -15 * this.dir; this.z = 11; this.mesh.visible = true; } return; }
    let moving = true;
    if (this.route) {
      if (this.pause > 0) { this.pause -= dt; moving = false; } else {
        const n = this.route[0], dx = n[0] - this.x, dz = n[1] - this.z, d = Math.hypot(dx, dz); this.h = Math.atan2(dx, dz);
        if (d < 0.06) { this.route.shift(); if (n[2] === 'ring') { this.pause = 9; this.h = Math.PI; this.done?.(); } if (!this.route.length) { this.active = false; this.mesh.visible = false; this.route = null; return; } } else { const s = Math.min(d, 1.25 * dt); this.x += dx / d * s; this.z += dz / d * s; }
      }
    } else { this.x += this.dir * 1.05 * dt; this.h = this.dir > 0 ? Math.PI / 2 : -Math.PI / 2; if (Math.abs(this.x) > 15) { this.active = false; this.mesh.visible = false; this.wait = g.rng.range(35, 70); } }
    if (moving) { this.stride += dt; if (this.stride > 0.55) { this.stride = 0; g.emit('step', { x: this.x, y: 0, z: this.z }, this); } }
    this.mesh.position.set(this.x, 0, this.z); this.mesh.rotation.y = this.h;
    const sw = moving ? Math.sin(g.time * 7) * 0.45 : 0; this.rig.legs.forEach((l, i) => { const q = sw * (i ? -1 : 1); l.rotation.x = q; this.rig.shins[i].rotation.x = Math.max(0, -q) * 1.3; }); this.rig.arms.forEach((a, i) => { a.rotation.x = this.type === 'neighbor' ? -0.9 : -sw * (i ? -1 : 1); });
    // 庭・ベランダ・窓ぎわにいる姿を見られると通報される
    const p = g.player, out = !g.inside(p) || p.climbing, odd = p.climbing || p.y > 0.9 || p.crouch || !!p.held || p.box || g.bagValue() > 0 || g.peekT > 0;
    let see = false;
    if (out && !p.hidden && p.z < 9.3 && odd && !(p.box && !p.moving)) {
      const range = (g.tod === 'night' ? 7 : 9) + (g.sensorOn ? 3 : 0), t = { x: p.x, y: p.y + p.height - 0.15, z: p.z };
      if (Math.hypot(p.x - this.x, p.z - this.z) < range && g.world.los(this.head(), t)) see = true;
    }
    if (see) { this.seen += dt * (p.climbing || p.y > 0.9 ? 0.5 : 0.28) * (g.tod === 'night' ? 0.8 : 1) * (g.peekT > 0 ? 1.5 : 1); if (this.seen >= 1) g.caught('passer', this); } else this.seen = Math.max(0, this.seen - dt * 0.4);
  }
}
