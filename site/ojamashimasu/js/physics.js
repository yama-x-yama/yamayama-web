// 物理:倒れる・転がる・割れる・持つ・投げる。計算は Rapier(Apache-2.0)。読み込めないときは物が固定のまま遊べる
import * as THREE from 'three';
import { floorOf, clamp } from './util.js';

let R = null;
export const physicsReady = import('https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.14.0/rapier.es.js')
  .then(async (m) => { const r = m.default?.init ? m.default : m; await r.init(); R = r; return true; }).catch((e) => { console.warn('物理は使えません', e?.message); return false; });

const STEP = 1 / 60, SHARDS = 110, ALL = 0xffff, G_FIX = 1, G_DYN = 2, G_BODY = 4, G_HELD = 8;
const group = (me, hit) => (me << 16) | hit;
// 音、うるささ、滑りにくさ、はね返り、割れる速さ(m/s)
const KIND = {
  wood: ['k_wood', 1.0, 0.45, 0.06], metal: ['k_metal', 1.35, 0.4, 0.12], bike: ['k_bike', 1.25, 0.55, 0.05], plastic: ['k_plastic', 0.75, 0.4, 0.22], can: ['can', 1.5, 0.35, 0.3], paper: ['k_box', 0.6, 0.6, 0.02], soft: ['k_soft', 0.22, 0.8, 0.02], bag: ['bag', 0.8, 0.7, 0.01],
  toy: ['toy', 1.6, 0.6, 0.4], pebble: ['stone', 1.0, 0.55, 0.42], pot: ['k_pot', 1.1, 0.6, 0.05, 3.1], glass: ['k_pot', 1.0, 0.4, 0.05, 2.9], stone: ['k_pot', 1.3, 0.7, 0.03], stuff: ['k_plastic', 0.7, 0.5, 0.1],
};
const ITEM = { vase: 'glass', whisky: 'glass', sake: 'glass', neko: 'glass', pouch: 'soft', bag: 'soft', paper: 'soft', tanuki: 'stone', bear: 'wood', golf: 'metal', rice: 'soft', cards: 'paper', dict: 'paper', mikan: 'soft' };
// 形の代表点:いろいろな向きで、いちばん出っぱった点だけを残す
const TINT = new THREE.Color(), DIRS = []; for (let i = 0; i < 46; i++) { const y = 1 - (i + 0.5) / 46 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; DIRS.push([Math.cos(a) * r, y, Math.sin(a) * r]); } for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) DIRS.push([a, b * 0.98, c * 1.01]); for (const s of [-1, 1]) DIRS.push([0, s, 0], [s, 0, 0], [0, 0, s]);
function hull(geos, cx, cy, cz, m) {
  const best = DIRS.map(() => -1e9), pick = DIRS.map(() => null), v = new THREE.Vector3();
  for (const g of geos) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); const x = v.x - cx, y = v.y - cy, z = v.z - cz; for (let k = 0; k < DIRS.length; k++) { const d = DIRS[k], q = x * d[0] + y * d[1] + z * d[2]; if (q > best[k]) { best[k] = q; pick[k] = [x, y, z]; } } } }
  const seen = new Set(), out = []; for (const q of pick) { const id = q.map((n) => Math.round(n * 500)).join(); if (!seen.has(id)) { seen.add(id); out.push(...q); } }
  return new Float32Array(out);
}

export class Physics {
  static get on() { return !!R; }
  constructor(G) {
    this.G = G; const W = G.world, w = this.w = new R.World({ x: 0, y: -9.81, z: 0 }); w.timestep = STEP;
    this.acc = 0; this.bodies = []; this.doors = []; this.held = null; this.quiet = 0; this.pushing = 0; this.stats = { fixed: [] };
    const base = this.base = w.createRigidBody(R.RigidBodyDesc.fixed()), fix = group(G_FIX, G_DYN);
    const box = (x0, x1, y0, y1, z0, z1, fr = 0.6) => w.createCollider(R.ColliderDesc.cuboid((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2).setTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).setFriction(fr).setCollisionGroups(fix), base);
    // 床と階段
    box(-45, 45, -1, 0, -45, 45, 0.8);
    for (const r of W.roofs) for (const s of [-1, 1]) { const y = r.h(0, r.zc + s * r.half / 2) - 0.063; w.createCollider(R.ColliderDesc.cuboid((r.x1 - r.x0) / 2, 0.06, r.half / 2 / Math.cos(r.pitch)).setTranslation((r.x0 + r.x1) / 2, y, r.zc + s * r.half / 2).setRotation({ x: Math.sin(s * r.pitch / 2), y: 0, z: 0, w: Math.cos(r.pitch / 2) }).setFriction(0.5).setCollisionGroups(fix), base); }
    for (const s of W.surfaces) { if (s.kind === 'roof') continue; if (typeof s.h === 'function') { const n = 14, d = (s.z1 - s.z0) / n; for (let i = 0; i < n; i++) { const z = s.z1 - (i + 0.5) * d, h = s.h((s.x0 + s.x1) / 2, z - d * 0.5); box(s.x0, s.x1, h - 0.2, h, z - d / 2, z + d / 2); } } else if (s.h > 0.01) box(s.x0, s.x1, s.h - (s.h > 2.5 ? 0.18 : Math.min(0.25, s.h)), s.h, s.z0, s.z1, 0.6); }
    // 壁、家具、戸
    this.solid = []; this.glass = new Map();
    for (const c of W.colliders) { if (c.dyn) continue; const top = c.top ?? c.y1, q = box(c.x0, c.x1, Math.min(c.y0, top - 0.01), top, c.z0, c.z1, c.wall ? 0.3 : 0.5); if (c.door) this.doors.push([c.door, q, true]); else if (G.info.carCols.includes(c)) (this.car ||= []).push(q); else if (c.pane) this.glass.set(c, q); if (!c.door) this.solid.push(c); }
    if (G.carAway) for (const q of this.car) q.setEnabled(false);
    // 動く物
    for (const r of W.movers) {
      const c = r.home, cut = r.split ? [r.parts.slice(0, r.split), r.parts.slice(r.split)] : [r.parts];
      const shapes = cut.map((p) => hull(p.map((q) => q[0]), c.x, c.y, c.z));
      if (r.foot) { const y = r.box.min.y - c.y, [fw, fd] = r.foot; shapes[0] = new Float32Array([...shapes[0], ...[[-fw, -fd], [fw, -fd], [-fw, fd], [fw, fd]].flatMap(([a, b]) => [a, y, b])]); }
      if (r.kind === 'toy') shapes[0] = this.flat(shapes[0], 0.45);
      this.add({ rec: r, name: r.name, kind: r.kind, mass: r.mass, hold: r.hold, loud: r.loud, slip: r.slip, shapes, box: r.box }, c);
    }
    // 置いてあるお宝
    for (const it of G.info.items) this.addItem(it);
    for (const b of this.bodies) if (!this.steady(b)) { b.stuck = true; b.body.setEnabled(false); this.stats.fixed.push(`${b.name} (${b.home.x.toFixed(2)}, ${b.home.y.toFixed(2)}, ${b.home.z.toFixed(2)}) ${b.why}`); }
    // 自分
    this.me = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(G.player.x, G.player.y + 0.85, G.player.z)); this.tall = 1.65;
    this.cap = w.createCollider(R.ColliderDesc.capsule(0.6, 0.21).setFriction(0.1).setCollisionGroups(group(G_BODY, G_DYN)), this.me);
    this.byCollider = new Map(); for (const b of this.bodies) for (let i = 0; i < b.body.numColliders(); i++) this.byCollider.set(b.body.collider(i).handle, b);
    this.setupShards();
  }

  flat(s, k = 0.36) { let lo = 9, w = 0, d = 0; for (let i = 0; i < s.length; i += 3) { lo = Math.min(lo, s[i + 1]); w = Math.max(w, Math.abs(s[i])); d = Math.max(d, Math.abs(s[i + 2])); } return new Float32Array([...s, ...[[-w, -d], [w, -d], [-w, d], [w, d]].flatMap(([a, b]) => [a * k * 1.6, lo, b * k * 1.6])]); }
  add(o, at, rot) {
    const w = this.w, [, , fr, re] = KIND[o.kind], body = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(at.x, at.y, at.z).setLinearDamping(0.12).setAngularDamping(0.5).setCcdEnabled(o.mass < 1.5));
    if (rot) body.setRotation(rot, false);
    const pts = o.shapes, own = group(G_DYN, G_FIX | G_DYN | G_BODY);
    for (const p of pts) { const d = R.ColliderDesc.convexHull(p) || R.ColliderDesc.ball(0.05); w.createCollider(d.setMass(o.mass / pts.length).setFriction(o.slip ?? fr).setRestitution(re).setCollisionGroups(own), body); }
    const b = { ...o, body, home: new THREE.Vector3(at.x, at.y, at.z), v: [0, 0, 0], wv: 0, by: null, awake: false, cool: 0, moved: false, gone: false };
    body.sleep(); this.bodies.push(b); return b;
  }
  addItem(it) {
    const o = it.mesh; o.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(o.matrixWorld).invert(), geos = []; o.traverse((q) => { if (q.isMesh) geos.push(q.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, q.matrixWorld))); });
    const bb = new THREE.Box3().setFromObject(o), c = o.userData.mid || (o.userData.mid = (() => { const l = new THREE.Box3(); geos.forEach((g) => { g.computeBoundingBox(); l.union(g.boundingBox); }); return l.getCenter(new THREE.Vector3()); })());
    const at = c.clone().applyMatrix4(o.matrixWorld), b = this.add({ item: it, name: it.name, kind: ITEM[it.shape] || 'stuff', mass: Math.max(0.12, it.weight), hold: false, shapes: [this.flat(hull(geos, c.x, c.y, c.z))], box: bb, mid: c }, at, o.quaternion); it.phys = b; return b;
  }
  // 最初の置き場所が、ほかの物にめり込んでいないか、下に支えがあるか。だめなら動かさない
  steady(b) {
    const q = b.box, e = 0.025, W = this.G.world, h = b.home;
    if (!b.item) for (const s of b.shapes) { // へこんだ形は部分ごとに見る
      const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < s.length; i++) { const k = i % 3; lo[k] = Math.min(lo[k], s[i]); hi[k] = Math.max(hi[k], s[i]); }
      for (const c of this.solid) { const top = c.top ?? c.y1; if (Math.min(h.x + hi[0], c.x1) - Math.max(h.x + lo[0], c.x0) > e && Math.min(h.z + hi[2], c.z1) - Math.max(h.z + lo[2], c.z0) > e && Math.min(h.y + hi[1], top) - Math.max(h.y + lo[1], c.y0) > e) { b.why = `重なり y${c.y0.toFixed(2)}-${top.toFixed(2)}`; return false; } }
    } else for (const c of this.solid) { const top = c.top ?? c.y1; if (Math.min(q.max.x, c.x1) - Math.max(q.min.x, c.x0) > e && Math.min(q.max.z, c.z1) - Math.max(q.min.z, c.z0) > e && Math.min(q.max.y, top) - Math.max(q.min.y, c.y0) > e) { b.why = `重なり y${c.y0.toFixed(2)}-${top.toFixed(2)}`; return false; } }
    const x = (q.min.x + q.max.x) / 2, z = (q.min.z + q.max.z) / 2, y = q.min.y; let gap = 9;
    for (const s of W.surfaces) if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) { const h = typeof s.h === 'function' ? s.h(x, z) : s.h; if (h < y + 0.04) gap = Math.min(gap, y - h); }
    for (const c of this.solid) { const top = c.top ?? c.y1; if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && top < y + 0.04) gap = Math.min(gap, y - top); }
    for (const o of this.bodies) if (o !== b && x > o.box.min.x && x < o.box.max.x && z > o.box.min.z && z < o.box.max.z && o.box.max.y < y + 0.04) gap = Math.min(gap, y - o.box.max.y);
    if (gap > 0.06) { b.why = `支えなし ${gap.toFixed(2)}`; return false; }
    return true;
  }

  // ---------- 破片 ----------
  setupShards() {
    const g = new THREE.TetrahedronGeometry(0.03, 0); g.scale(1, 0.35, 1.2); this.shards = new THREE.InstancedMesh(g, this.G.world.shardMat(), SHARDS); this.shards.count = 0; this.shards.frustumCulled = false; this.shards.setColorAt(0, new THREE.Color(1, 1, 1)); this.G.scene.add(this.shards); this.bits = [];
  }
  // 破片を1つ飛ばす
  bit(x, y, z, vx, vy, vz, s, color) {
    const k = this.bits.length < SHARDS ? this.bits.length : (this.next = ((this.next ?? -1) + 1) % SHARDS), r = () => Math.random() * 14 - 7; if (this.bits[k]) this.w.removeRigidBody(this.bits[k].body);
    const body = this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinvel(vx, vy, vz).setAngvel({ x: r(), y: r(), z: r() }).setAngularDamping(1.5));
    this.w.createCollider(R.ColliderDesc.cuboid(0.02 * s, 0.007 * s, 0.024 * s).setMass(0.02).setFriction(0.8).setCollisionGroups(group(G_DYN, G_FIX)), body);
    this.bits[k] = { body, s, still: false }; this.shards.setColorAt(k, TINT.set(color)); this.shards.count = Math.max(this.shards.count, k + 1);
  }
  shatter(b, color) {
    const t = b.body.translation(), v = b.body.linvel();
    for (let i = 0; i < 11; i++) { const a = Math.random() * 6.28, q = 0.5 + Math.random() * 1.4; this.bit(t.x + Math.cos(a) * 0.05, t.y + Math.random() * 0.06, t.z + Math.sin(a) * 0.05, v.x * 0.3 + Math.cos(a) * q, 0.6 + Math.random() * 1.3, v.z * 0.3 + Math.sin(a) * q, 0.7 + Math.random() * 0.9, color); }
    this.shards.instanceColor.needsUpdate = true;
  }

  // ---------- 持つ・投げる ----------
  grab(b) { this.held = b; b.by = 'player'; b.moved = true; b.body.setEnabled(true); b.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true); this.groups(b, group(G_HELD, 0)); }
  groups(b, g) { for (let i = 0; i < b.body.numColliders(); i++) b.body.collider(i).setCollisionGroups(g); }
  // 手を放す。vel があれば投げる
  release(vel, spin = 0) {
    const b = this.held; if (!b) return; this.held = null; b.body.setBodyType(R.RigidBodyType.Dynamic, true); this.groups(b, group(G_DYN, G_FIX | G_DYN | G_BODY));
    b.thrown = vel ? 1 : 0; b.body.setLinvel(vel || { x: 0, y: 0, z: 0 }, true); b.body.setAngvel({ x: (Math.random() - 0.5) * spin, y: (Math.random() - 0.5) * spin, z: (Math.random() - 0.5) * spin }, true); b.v = vel ? [vel.x, vel.y, vel.z] : [0, 0, 0]; b.awake = true; b.cool = 0;
  }
  at(b) { return b.body.translation(); }
  // ポケットから出して投げる
  launch(b, at, v, spin) {
    const B = b.body, r = () => (Math.random() - 0.5) * spin; b.gone = false; b.stuck = false; if (b.rec) b.rec.gone = false; B.setEnabled(true); B.setBodyType(R.RigidBodyType.Dynamic, true); this.groups(b, group(G_DYN, G_FIX | G_DYN | G_BODY));
    B.setTranslation(at, true); B.setLinvel(v, true); B.setAngvel({ x: r(), y: r(), z: r() }, true); b.v = [v.x, v.y, v.z]; b.wv = 0; b.thrown = 1; b.by = 'player'; b.moved = b.awake = b.dirty = true; b.cool = 0;
  }
  // 割れた窓は、物が通り抜ける
  openPane(q, t, b) {
    if (q.door) { const d = this.doors.find((e) => e[0] === q.door); d?.[1].setEnabled(false); } else for (const [c, k] of this.glass) if (Math.abs((c.x0 + c.x1) / 2 - q.x) < 0.12 && Math.abs((c.z0 + c.z1) / 2 - q.z) < 0.12 && Math.abs(c.y0 - q.y) < 0.12) k.setEnabled(false);
    const s = b.pv || [0, 0, 0], ax = q.axis === 'x'; for (let i = 0; i < 34; i++) { const near = i < 20 ? 0.32 : 1, u = (ax ? t.x - q.x : t.z - q.z) * (1 - near) + (Math.random() - 0.5) * q.w * near, y = (t.y - q.y) * (1 - near) + Math.random() * q.h * near, k = 0.1 + Math.random() * 0.3; this.bit(ax ? q.x + u : q.x, Math.max(q.y, q.y + y), ax ? q.z : q.z + u, s[0] * k + (Math.random() - 0.5) * 1.4, s[1] * k + Math.random() * 0.8, s[2] * k + (Math.random() - 0.5) * 1.4, 0.8 + Math.random() * 1.7, 0xd4ecf0); }
    this.shards.instanceColor.needsUpdate = true;
  }
  // 盗った・置いた
  remove(b) { b.gone = true; b.body.setEnabled(false); if (b.rec) { b.rec.gone = true; b.rec.matrix.makeScale(0, 0, 0); this.G.world.blob(b.rec, 0, 0, 0, 0, 0); for (const c of b.rec.cols) c.y0 = c.y1 = -9; } }
  restore(b, mesh) { const c = b.mid.clone().applyQuaternion(mesh.quaternion).add(mesh.position); b.gone = false; b.stuck = false; b.body.setEnabled(true); b.body.setTranslation(c, false); b.body.setRotation(mesh.quaternion, false); b.body.setLinvel({ x: 0, y: 0, z: 0 }, false); b.body.setAngvel({ x: 0, y: 0, z: 0 }, false); b.v = [0, 0, 0]; b.body.sleep(); b.awake = false; }

  // ---------- 1コマ ----------
  step(dt) {
    const G = this.G, p = G.player; this.acc = Math.min(0.1, this.acc + dt); this.quiet -= dt;
    for (const d of this.doors) { const shut = d[0].open < 0.25 && !d[0].broken; if (shut !== d[2]) { d[2] = shut; d[1].setEnabled(shut); } }
    const on = !p.hidden && !p.climbing && !G.over; if (on !== this.capOn) { this.capOn = on; this.cap.setEnabled(on); if (on) this.me.setTranslation({ x: p.x, y: p.y + p.height / 2, z: p.z }, false); }
    let n = 0; this.pushing *= Math.exp(-dt * 8);
    while (this.acc >= STEP && n < 6) { this.acc -= STEP; n++; this.tick(p, on); }
    if (n) this.draw();
  }

  tick(p, on) {
    const w = this.w, G = this.G;
    if (on) {
      if (Math.abs(p.height - this.tall) > 0.02) { this.tall = p.height; this.cap.setHalfHeight(Math.max(0.06, p.height / 2 - 0.23)); }
      const m = this.me.translation(), far = Math.hypot(p.x - m.x, p.z - m.z) > 0.4, to = { x: p.x, y: p.y + this.tall / 2 + 0.01, z: p.z }; if (far) this.me.setTranslation(to, false); this.me.setNextKinematicTranslation(to);
      if (p.moving || p.air) for (const b of this.bodies) if (!b.awake && !b.stuck && !b.gone && b !== this.held) { const t = b.body.translation(); if ((t.x - p.x) ** 2 + (t.z - p.z) ** 2 < 0.9 && Math.abs(t.y - p.y - 0.8) < 1.3) { const q = b.box, dx = Math.max(q.min.x - p.x, 0, p.x - q.max.x), dz = Math.max(q.min.z - p.z, 0, p.z - q.max.z); if (dx * dx + dz * dz < 0.075 && q.max.y > p.y + 0.02 && q.min.y < p.y + p.height) b.body.wakeUp(); } }
    }
    if (this.held) this.carry(p);
    w.step();
    if (on) this.shove(p);
    for (const b of this.bodies) {
      if (b.gone || b.stuck || b === this.held) continue;
      const B = b.body, sleep = B.isSleeping(); if (sleep) { if (b.awake) { b.awake = false; this.rest(b); } continue; }
      const v = B.linvel(), a = B.angvel(), av = Math.hypot(a.x, a.y, a.z), dv = Math.hypot(v.x - b.v[0], v.y - b.v[1] + 9.81 * STEP, v.z - b.v[2]), sp = Math.hypot(v.x, v.y, v.z), before = Math.hypot(...b.v);
      if (sp > 9) { const k = 9 / sp; B.setLinvel({ x: v.x * k, y: v.y * k, z: v.z * k }, true); }
      if (b.thrown && sp > 1.5) { const t = B.translation(); for (const r of G.residents) if (!r.gone && Math.hypot(r.mesh.position.x - t.x, r.mesh.position.z - t.z) < 0.34 && t.y > r.y && t.y < r.y + 1.7 * r.s) { b.thrown = 0; B.setLinvel({ x: -v.x * 0.2, y: 0.4, z: -v.z * 0.2 }, true); G.bonk(r, b); break; } }
      b.awake = true; b.cool -= STEP; b.pv = b.v; b.v = [v.x, v.y, v.z];
      const tip = Math.abs(b.wv - av) * Math.min(0.55, (b.box.max.y - b.box.min.y) * 0.5); b.wv = av;
      const hit = Math.max(dv, tip); if (hit > 0.55 && before + b.wv > 0.25) { if (b.by === 'player' && before > 2 && G.strike(b, B.translation(), before)) { const [x, y, z] = b.pv; B.setLinvel({ x: x * 0.55, y: y * 0.55, z: z * 0.55 }, true); b.v = [x * 0.55, y * 0.55, z * 0.55]; b.thrown = 0; } else this.hit(b, hit, before); }
      if (B.translation().y < -2) { B.setTranslation(b.home, true); B.setLinvel({ x: 0, y: 0, z: 0 }, true); }
    }
  }

  // 自分の体が物に食い込んだら押し戻される。重い物を押しているほど足が遅くなる
  shove(p) {
    const w = this.w, W = this.G.world; let mx = 0, mz = 0, push = 0;
    w.contactPairsWith(this.cap, (other) => {
      const b = this.byCollider.get(other.handle); if (!b || b.gone) return;
      w.contactPair(this.cap, other, (m, flip) => { for (let i = 0; i < m.numContacts(); i++) { const d = m.contactDist(i); if (d > 0.005) continue; const n = m.normal(), s = flip ? 1 : -1, nx = n.x * s, nz = n.z * s; if (b.by !== 'player') b.by = 'player'; b.moved = true; if (Math.hypot(nx, nz) > 0.35) { push = Math.max(push, b.mass); if (d < -0.035) { const k = (-d - 0.03) * 0.7; if (Math.abs(nx * k) > Math.abs(mx)) mx = nx * k; if (Math.abs(nz * k) > Math.abs(mz)) mz = nz * k; } } } });
    });
    this.pushing = Math.max(this.pushing, push); mx = clamp(mx, -0.05, 0.05); mz = clamp(mz, -0.05, 0.05);
    if (mx && !W.blocked(p.x + mx, p.z, p.y, p.height, 0.22, 0.46, true)) p.x += mx; if (mz && !W.blocked(p.x, p.z + mz, p.y, p.height, 0.22, 0.46, true)) p.z += mz;
  }

  hit(b, dv, speed) {
    const G = this.G, k = KIND[b.kind], t = b.body.translation(), mine = b.by === 'player';
    // 当たった相手にも「自分のせい」を伝える(将棋倒し)
    if (mine) for (const o of this.bodies) if (o !== b && !o.gone && o.by !== 'player' && (o.awake || !o.body.isSleeping())) { const q = o.body.translation(); if (Math.hypot(q.x - t.x, q.y - t.y, q.z - t.z) < 1.3) { o.by = 'player'; o.moved = true; G.dominoes = (G.dominoes || 0) + 1; } }
    if (k[4] && dv > k[4]) { this.smash(b, t); return; }
    if (b.cool > 0) return; b.cool = 0.16;
    // 投げた物が最初に当たった音は、転がり方の運にかかわらず、ちゃんと聞こえる大きさにする
    const toss = mine && b.thrown && speed > 2 && b.kind !== 'soft', size = Math.sqrt(Math.min(16, b.mass) + 0.12), r = Math.max(toss ? (b.kind === 'pebble' ? 7.2 : 5.5) : 0, k[1] * (b.loud || 1) * dv * (1.1 + size * 0.95) * (b.thrown ? 1.15 : 1)), sp = G.spatial(t), loud = clamp(r / 9, 0.06, 1); if (r < 0.5) return;
    G.sound.play(k[0], { ...sp, gain: loud * (0.35 + 0.65 * sp.gain) }, loud);
    if (b.thrown && speed > 2) { G.thrownHit?.(b, t); b.thrown = 0; }
    if (mine && r > 1.1) { G.noise(Math.min(11, r), { x: t.x, y: t.y, z: t.z }, null, null, toss ? 'toss' : undefined); G.knocked?.(b, r); if (r > 3) G.markers.push({ x: t.x, z: t.z, type: 'crash', df: sp.df, str: Math.min(1, r / 9), t: 0.7 }); }
    else if (r > 3) G.markers.push({ x: t.x, z: t.z, type: 'crash', df: sp.df, str: Math.min(1, r / 10), t: 0.8 });
  }

  smash(b, t) {
    const G = this.G, color = b.item ? { vase: 0x4a7fa8, whisky: 0xa8662a, sake: 0x3f6f52, neko: 0xf4f0e6 }[b.item.shape] || 0xffffff : 0xa4603f; this.shatter(b, color); this.remove(b);
    G.sound.play('crash', { ...G.spatial(t), gain: 1 }); if (b.by === 'player') G.noise(10.5, { x: t.x, y: t.y, z: t.z }, null, null, b.thrown ? 'toss' : undefined); G.markers.push({ x: t.x, z: t.z, type: 'crash', df: 0, str: 1, t: 1.4 }); G.smashed?.(b, t);
  }

  // 止まったとき:当たり判定と影を今の姿勢に合わせる
  rest(b) { b.thrown = 0; if (b.by !== 'npc') this.G.shadowSoon = 0.05; b.by = null; }

  carry(p) {
    const b = this.held, big = b.mass > 6, cp = Math.cos(clamp(p.pitch, -0.7, 0.8)), s = Math.sin(p.yaw), c = Math.cos(p.yaw), d = big ? 0.52 : 0.5, side = big ? 0 : 0.2, W = this.G.world;
    let x = p.x - s * d * cp + c * side, z = p.z - c * d * cp - s * side; const y = p.y + p.eye - (big ? 0.54 : 0.29) + Math.sin(clamp(p.pitch, -0.7, 0.8)) * 0.4 + Math.sin(p.bob || 0) * 0.012;
    if (!W.los({ x: p.x, y, z: p.z }, { x, y, z }, null)) { x = p.x - s * 0.24; z = p.z - c * 0.24; }
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw + (b.turn || 0)); b.body.setNextKinematicTranslation({ x, y, z }); b.body.setNextKinematicRotation(q);
  }

  // 倒れたままの大きな物
  fallen() { return this.bodies.find((b) => b.rec && b.moved && !b.gone && !b.stuck && b !== this.held && ['wood', 'bike', 'pot', 'metal'].includes(b.kind) && b.mass > 2 && this.tilt(b) < 0.7); }
  tilt(b) { const r = b.body.rotation(); return 1 - 2 * (r.x * r.x + r.z * r.z); }

  // 住人が歩いて、動かされた物をどける
  brush(r, dx, dz) {
    for (const b of this.bodies) { if (!b.moved || b.gone || b.stuck || b === this.held) continue; const t = b.body.translation(), x = t.x - r.x, z = t.z - r.z, d = Math.hypot(x, z); if (d > 0.42 || Math.abs(t.y - r.y - 0.4) > 0.8 || x * dx + z * dz < 0) continue; const side = x * dz - z * dx > 0 ? 1 : -1; b.by = 'npc'; b.body.setLinvel({ x: (dx * 0.7 + side * dz * 0.9) * 1.1, y: 0.1, z: (dz * 0.7 - side * dx * 0.9) * 1.1 }, true); }
  }

  // ---------- 描く位置 ----------
  draw() {
    const W = this.G.world, m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1); let any = false;
    for (const b of this.bodies) {
      if (b.gone || (!b.awake && b !== this.held && !b.dirty)) continue;
      const B = b.body, t = B.translation(), r = B.rotation(); any = true; b.dirty = b.awake; q.set(r.x, r.y, r.z, r.w); v.set(t.x, t.y, t.z);
      // 今の姿勢での外側の箱
      let x0 = 9e9, y0 = 9e9, z0 = 9e9, x1 = -9e9, y1 = -9e9, z1 = -9e9; const u = new THREE.Vector3();
      for (const s of b.shapes) for (let i = 0; i < s.length; i += 3) { u.set(s[i], s[i + 1], s[i + 2]).applyQuaternion(q); if (u.x < x0) x0 = u.x; if (u.x > x1) x1 = u.x; if (u.y < y0) y0 = u.y; if (u.y > y1) y1 = u.y; if (u.z < z0) z0 = u.z; if (u.z > z1) z1 = u.z; }
      b.box.min.set(t.x + x0, t.y + y0, t.z + z0); b.box.max.set(t.x + x1, t.y + y1, t.z + z1);
      if (b.item) { const o = b.item.mesh; o.quaternion.copy(q); u.copy(b.mid).applyQuaternion(q); o.position.set(t.x - u.x, t.y - u.y, t.z - u.z); b.item.pos.set(t.x, t.y, t.z); b.item.floor = floorOf(t.y - 0.2); continue; }
      const rec = b.rec; rec.matrix.compose(v, q, one); if (b === this.held) { W.blob(rec, 0, 0, 0, 0, 0); for (const c of rec.cols) c.y0 = c.y1 = -9; continue; }
      if (rec.blob) { const fast = Math.abs(b.v[1]) > 0.8; W.blob(rec, t.x, t.y + y0 + 0.004, t.z, fast ? 0 : x1 - x0 + 0.1, fast ? 0 : z1 - z0 + 0.1); }
      // 道順と視線に使う当たり判定も動かす
      const e = 0.04; for (const c of rec.cols) { c.x0 = t.x + x0 + e; c.x1 = t.x + x1 - e; c.y0 = t.y + y0; c.y1 = t.y + y1 - 0.02; c.z0 = t.z + z0 + e; c.z1 = t.z + z1 - e; }
    }
    if (this.bits.length) { let on = false; this.bits.forEach((s, i) => { if (s.still) return; const t = s.body.translation(), r = s.body.rotation(); m.compose(v.set(t.x, t.y, t.z), q.set(r.x, r.y, r.z, r.w), u3.setScalar(s.s)); this.shards.setMatrixAt(i, m); on = true; if (s.body.isSleeping()) s.still = true; }); if (on) this.shards.instanceMatrix.needsUpdate = true; }
    this.any = any;
  }

  dispose() { try { this.w.free(); } catch { /* 片づけ済み */ } }
}
const u3 = new THREE.Vector3();
