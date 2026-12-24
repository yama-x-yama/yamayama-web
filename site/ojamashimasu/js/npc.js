// 住人・犬・通行人:見た目、道順、見る・聞く・探す
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { F1, F2, floorOf, clamp, angleDiff } from './util.js';
import { lambert } from './world.js';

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
const ell = (rx, ry, rz, x = 0, y = 0, z = 0, n = 14) => new THREE.SphereGeometry(1, n, Math.round(n * 0.75)).scale(rx, ry, rz).translate(x, y, z);
const cap = (r, len, x = 0, y = 0, z = 0, sx = 1, sz = 1) => new THREE.CapsuleGeometry(r, len, 4, 10).scale(sx, 1, sz).translate(x, y, z);
const lat = (pts, sx = 1, sz = 1, n = 16) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n).scale(sx, 1, sz);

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
  const shirt = night ? L.pj : L.shirt, pants = night ? L.pj : L.pants, skin = 0xeec3a0, hair = L.hair, sock = night ? 0x8a7a6a : 0xe4dfd2, hs = L.big || 1, out = type === 'passer' || type === 'neighbor';
  const skirt = type === 'mother' && !night;
  // 胴
  const torso = [[lat([[0.001, 0.8], [0.15, 0.82], [0.165, 0.9], [0.142, 1.05], [0.168, 1.25], [0.172, 1.36], [0.12, 1.445], [0.055, 1.475]], 1.08, 0.74), shirt], [lat([[0.052, 1.44], [0.05, 1.54]], 1, 1, 10), skin], [lat([[0.075, 1.435], [0.062, 1.47]], 1.05, 0.9, 14), night ? 0xffffff : 0xf0ece0], [lat([[0.168, 0.93], [0.17, 0.88], [0.155, 0.8], [0.001, 0.78]], 1.08, 0.77), pants]];
  if (skirt) torso.push([lat([[0.16, 0.93], [0.19, 0.75], [0.235, 0.46]], 1.05, 0.85), pants]);
  if (L.apron && !night) torso.push([ell(0.15, 0.3, 0.03, 0, 0.78, 0.135, 12), 0xf0e6cf], [ell(0.085, 0.12, 0.02, 0, 1.17, 0.125, 10), 0xf0e6cf], [new THREE.BoxGeometry(0.34, 0.025, 0.262).translate(0, 0.985, 0), 0xe4d8bc]);
  if (type === 'father' && !night) torso.push([new THREE.BoxGeometry(0.035, 0.28, 0.012).translate(0, 1.25, 0.128), 0x8a2f2f]);
  if (night) for (let i = 0; i < 4; i++) torso.push([ell(0.009, 0.009, 0.006, 0, 1.02 + i * 0.1, 0.12 + (i > 1 ? 0.008 : 0), 6), 0xffffff]);
  rig.torso = tinted(mat, torso); rig.body = body; rig.stoop = (L.stoop || 0) * 0.6; body.add(rig.torso);
  if (L.board) body.add(tinted(mat, [[new THREE.BoxGeometry(0.24, 0.32, 0.02).rotateX(-0.4).translate(0.02, 1.08, 0.24), 0x3f7a5a], [new THREE.BoxGeometry(0.2, 0.26, 0.024).rotateX(-0.4).translate(0.02, 1.08, 0.243), 0xf4f0e2]]));
  for (const x of [-0.085, 0.085]) {
    const leg = limb(x, 0.86, 0, [[cap(0.072, 0.3, 0, -0.2, 0), skirt ? skin : pants]]);
    rig.shins.push(limb(0, -0.42, 0, [[cap(0.053, 0.28, 0, -0.18, 0), skirt ? skin : pants], [ell(0.043, 0.036, 0.115, 0, -0.4, 0.045, 10), out ? 0x2a2622 : sock]], leg)); rig.legs.push(leg);
  }
  for (const x of [-1, 1]) { const a = limb(x * 0.205, 1.385, 0, [[cap(0.05, 0.42, 0, -0.23, 0), shirt], [ell(0.036, 0.055, 0.026, 0, -0.53, 0.005, 8), skin]]); a.rotation.z = x * 0.09; rig.arms.push(a); }
  // 頭
  const H = [[ell(0.098, 0.122, 0.108), skin], [ell(0.012, 0.016, 0.016, 0, -0.012, 0.108, 6), skin]];
  for (const q of [-1, 1]) H.push([ell(0.014, 0.022, 0.01, q * 0.098, -0.005, 0, 8), skin], [ell(0.0165, 0.012, 0.008, q * 0.037, 0.018, 0.094, 8), 0xffffff], [ell(0.0085, 0.0105, 0.006, q * 0.037, 0.018, 0.1, 8), 0x1a120e], [new THREE.BoxGeometry(0.036, 0.006, 0.006).rotateZ(-q * 0.1).translate(q * 0.037, 0.048, 0.099), hair]);
  H.push([new THREE.BoxGeometry(0.036, 0.007, 0.006).translate(0, -0.056, 0.098), 0xb0605a]);
  H.push([new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(0.11, 0.135, 0.12).rotateX(-0.42).translate(0, 0.012, -0.006), hair], [ell(0.1, 0.09, 0.07, 0, 0.0, -0.05), hair]);
  if (L.long) H.push([ell(0.105, 0.15, 0.06, 0, -0.07, -0.06), hair], [ell(0.028, 0.1, 0.045, -0.092, -0.02, 0.012, 8), hair], [ell(0.028, 0.1, 0.045, 0.092, -0.02, 0.012, 8), hair]);
  if (L.bun) H.push([ell(0.048, 0.045, 0.045, 0, 0.1, -0.09, 10), hair]);
  if (L.glasses) for (const q of [-1, 1]) H.push([new THREE.TorusGeometry(0.024, 0.0028, 5, 14).translate(q * 0.037, 0.016, 0.11), 0x4a3a2a]);
  if (L.cap) H.push([new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(0.12, 0.11, 0.125).translate(0, 0.045, 0), night ? 0x14213d : 0x6a5a45], [ell(0.09, 0.008, 0.07, 0, 0.05, 0.13, 12), night ? 0x0c1426 : 0x584a38]);
  if (L.cap && night) H.push([ell(0.016, 0.02, 0.006, 0, 0.095, 0.112, 8), 0xd9b13b]);
  // 閉じたまぶた(寝ているときだけ)
  rig.lids = tinted(mat, [-1, 1].flatMap((q) => [[ell(0.0195, 0.0145, 0.0115, q * 0.037, 0.018, 0.0945, 8), skin], [new THREE.BoxGeometry(0.032, 0.0035, 0.004).translate(q * 0.037, 0.01, 0.106), hair]])); rig.lids.visible = false; rig.head.add(rig.lids);
  rig.head.position.set(0, 1.62, L.stoop ? 0.05 : 0); rig.head.scale.setScalar(hs); rig.head.add(tinted(mat, H));
  if (L.stoop) body.rotation.x = L.stoop * 0.6;
  // 寝ているときの掛け布団のふくらみ
  rig.cover = tinted(mat, [[lat([[0.001, -0.05], [0.12, -0.05], [0.21, 0.02], [0.24, 0.14], [0.225, 0.4], [0.25, 0.8], [0.29, 1.15], [0.285, 1.34], [0.2, 1.46], [0.09, 1.51], [0.001, 1.52]], 1.3, 0.58, 22), { father: 0x5a7396, mother: 0xc48a92, child: 0x6f9ec0, gran: 0xb58aa0 }[type] || 0x888888]]); rig.cover.visible = false; root.add(rig.cover);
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
  get free() { return this.awake && !this.hunting && (this.state === 'idle' || this.state === 'walk') && !this.errandOn; }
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
    if (this.gone || !this.person || this.game.over) return;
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
    this.alert += (0.25 + 0.75 * (1 - d / reach)) * (noise.r / 6);
    if (this.state === 'sleep') {
      if (this.alert > 1.25) { this.wake(); this.say(g.rng.pick(['ん……今の音、なに？', 'んん……誰？', '……物音がした？'])); this.investigate(noise.x, nf, noise.z); }
      return;
    }
    if (this.doze > 0) { if (this.alert > 0.7) { this.doze = 0; this.say('はっ……寝てた。今の音は？'); this.investigate(noise.x, nf, noise.z); } return; }
    if (this.alert >= 1 && this.state !== 'investigate' && this.state !== 'check') {
      this.say(g.rng.pick(['……誰かいるの？', '今、音したよね？', 'なんの音だろう', 'ん？ だれ？'])); this.investigate(noise.x, nf, noise.z);
    } else if (this.alert > 0.45 && this.state === 'idle') { this.faceTo(noise.x, noise.z); if (!this.hmm) { this.say('ん？'); this.hmm = 6; } } else if (this.state === 'investigate' && this.alert > 1.3) { this.alert = 1; this.investigate(noise.x, nf, noise.z); }
  }

  investigate(x, floor, z) {
    this.invests = (this.invests || 0) + 1; this.alert = 0.6;
    this.goto(floor, x, z, () => { this.state = 'investigate'; this.timer = 3.6; this.scanH = this.h; }, this.speed * 0.85);
    if (this.state === 'walk') this.hunting = true;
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
    const eye = this.head();
    for (const py of [p.height - 0.12, p.height * 0.55]) {
      const dx = p.x - eye.x, dz = p.z - eye.z, ty = p.y + py, d = Math.hypot(dx, dz);
      if (d > range || Math.abs(ty - eye.y) > 2.2) continue;
      if (Math.abs(angleDiff(Math.atan2(dx, dz), this.h)) > (d < 1.0 ? fov * 1.8 : fov)) continue;
      if (this.game.world.los(eye, { x: p.x, y: ty, z: p.z })) return d;
    }
    return 0;
  }

  look(dt) {
    const g = this.game, p = g.player;
    if (this.state === 'sleep' || this.gone || !this.person || this.doze > 0) return;
    let d = 0;
    const still = p.box && !p.moving;
    if (!p.hidden && p.z < 9.2) { // 道路にいる分にはただの通行人
      const lit = g.isLit(p.x, p.z, p.y) || p.torch;
      d = this.canSee(p, lit ? 7.5 : 3.6, 0.96);
      if (d && still && d > 1.1) { if (!this.boxed) { this.boxed = true; this.say('こんな所に段ボール、置いたっけ……'); } d = 0; }
      if (d) {
        let k = clamp(2.0 - d * 0.25, 0.38, 1.8) * (lit ? 1 : 0.65) * (p.crouch ? 0.72 : 1) * (p.moving ? 1 : 0.8) * (g.wary ? 1.25 : 1);
        if (!g.wasInside && !g.bag.length && !g.inside(p)) k *= 0.4; // まだ何もしていない来客に見える
        this.seen += dt * k; this.lastSeen = { x: p.x, z: p.z, floor: floorOf(p.y) };
        if (this.seen > 0.2) { this.faceTo(p.x, p.z); if (this.state !== 'notice') { this.stand(); this.state = 'notice'; this.path = []; this.errandOn = false; this.say(p.box ? '箱が……動いた！？' : g.wasInside || g.bag.length ? '……え？' : 'どちらさま……？'); } this.timer = 1.2; }
        if (this.seen >= 1) g.caught('seen', this);
      }
    }
    if (!d && this.seen > 0) {
      this.seen = Math.max(0, this.seen - dt * 0.35);
      if (this.state === 'notice' && this.timer <= 0) { this.say('今、誰かいた……？'); const l = this.lastSeen; this.investigate(l.x, l.floor, l.z); }
    }
  }

  // 開けっぱなしの戸や引き出し、足跡、知らない靴に気づく
  notice() {
    const g = this.game, p = g.player;
    if (!this.awake || !this.person || this.doze > 0 || this.state === 'notice' || this.state === 'check') return;
    const test = (pos, floor, far = 4.2) => {
      if (floor !== this.floor) return false;
      const dx = pos.x - this.x, dz = pos.z - this.z;
      if (Math.hypot(dx, dz) > far || Math.abs(angleDiff(Math.atan2(dx, dz), this.h)) > 0.9) return false;
      return g.world.los(this.head(), { x: pos.x - dx * 0.08, y: pos.y, z: pos.z - dz * 0.08 }, null, true);
    };
    const react = (add, text, pos) => { this.alert += add; this.say(text); if (this.alert >= 1) this.investigate(pos.x, this.floor, pos.z); };
    for (const d of g.world.doors) if (d.leftOpen && !d.noticed && d.open >= 0.25 && test(d.pos, floorOf(d.y0))) { d.noticed = true; react(d.exterior ? 1.1 : 0.55, d.exterior ? `えっ、${d.name}が開いてる……！` : `あれ？ ${d.name}、閉めたはず……`, d.pos); return; }
    for (const c of g.info.containers) if (c.opened && !c.noticed && test(c.pos, c.floor)) { c.noticed = true; react(0.8, `${c.name}が開けっぱなし……？`, c.pos); return; }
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
    this.alert = Math.max(0, this.alert - dt * 0.055);
    this.look(dt);
    if (g.over) return;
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
        const p = g.player, near = g.world.hides.filter((q) => q.floor === this.floor && q !== this.lastHide && Math.hypot(q.stand.x - this.x, q.stand.z - this.z) < 3.0), chance = clamp(0.18 + 0.22 * ((this.invests || 1) - 1), 0, 0.7);
        if (near.length && this.checks < 2 && rng.chance(chance)) { this.checks++; const h = p.hidden && near.includes(p.hidden) && rng.chance(0.45) ? p.hidden : rng.pick(near); this.lastHide = h; this.checkHide(h, false); } else { this.checks = 0; this.say(rng.pick(['……気のせいか', g.hasCat ? 'ねこかな……' : '家鳴りかな……', '気にしすぎか', 'なんだ、なにもないか'])); this.backHome(); }
      }
    } else if (this.state === 'check') {
      this.timer -= dt;
      if (this.timer <= 0) {
        const h = this.hide; g.emit('door', h.pos, this);
        if (g.player.hidden === h) { if (h.pretend && !g.isLit(h.pos.x, h.pos.z, h.pos.y) && rng.chance(0.85)) { this.say('なんだ、もう寝てるのか……'); g.fooled = true; this.checks = 0; this.backHome(); } else g.caught('found', this); } else { this.say('……いない'); this.checks = 0; this.backHome(); }
      }
    } else if (this.state === 'notice') this.timer -= dt;
    this.openDoors();
    if (this.state === 'sleep') return;
    if (this.targetH !== undefined) this.h += clamp(angleDiff(this.targetH, this.h), -dt * 5, dt * 5);
    this.pose(moving);
  }

  pose(moving) {
    const g = this.game, r = this.rig, sit = this.sitting || 0, cat = this.type === 'cat', sw = moving ? Math.sin(g.time * (cat ? 14 : 7) * (this.walkSpeed || 1) ** 0.5) * (cat ? 0.6 : 0.48) : 0;
    this.mesh.position.set(this.x, this.y - sit * this.s, this.z); this.mesh.rotation.set(0, this.h, 0);
    if (cat) { r.legs.forEach((l, i) => { l.rotation.x = sw * (i === 0 || i === 3 ? 1 : -1); }); r.tail.rotation.z = Math.sin(g.time * 1.7) * 0.4; return; }
    r.legs.forEach((l, i) => { const q = sw * (i ? -1 : 1); l.rotation.x = sit ? -1.5 : q; r.shins[i].rotation.x = sit ? (sit > 0.5 ? 0.1 : 1.45) : Math.max(0, -q) * 1.3; });
    r.arms.forEach((a, i) => { a.rotation.x = sit ? -0.75 : this.state === 'idle' && this.station === 'kitchen' ? -0.9 + Math.sin(g.time * 5 + i) * 0.12 : -sw * (i ? -1 : 1) * 0.9; });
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

  // 家まで来て呼び鈴を押し、帰る
  visit(done) { const f = this.game.info.front, gx = this.game.info.gate; this.active = true; this.mesh.visible = true; this.x = 14; this.z = 11; this.done = done; this.route = [[gx, 10.6], [gx, 8.6], [f.x + 0.25, f.z + 1.35, 'ring'], [gx, 8.6], [gx, 10.6], [-15, 11]]; }

  update(dt) {
    const g = this.game;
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
    const p = g.player, out = !g.inside(p) || p.climbing, odd = p.climbing || p.y > 2 || p.crouch || p.box || g.bagValue() > 0 || g.peekT > 0;
    let see = false;
    if (out && !p.hidden && p.z < 9.3 && odd && !(p.box && !p.moving)) {
      const range = (g.tod === 'night' ? 8 : 10) + (g.sensorOn ? 3 : 0), t = { x: p.x, y: p.y + p.height - 0.15, z: p.z };
      if (Math.hypot(p.x - this.x, p.z - this.z) < range && g.world.los(this.head(), t)) see = true;
    }
    if (see) { this.seen += dt * (p.climbing || p.y > 2 ? 0.75 : 0.4) * (g.tod === 'night' ? 0.8 : 1) * (g.peekT > 0 ? 1.5 : 1); if (this.seen >= 1) g.caught('passer', this); } else this.seen = Math.max(0, this.seen - dt * 0.4);
  }
}
