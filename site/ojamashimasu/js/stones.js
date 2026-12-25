// 石を投げる、窓ガラスが割れる、近所の通報。Game に混ぜて使う
// 割れた窓からは入れない(現実の手口にならないよう、音と通報の仕掛けとしてだけ使う)
import * as THREE from 'three';
import { clamp, makeRng } from './util.js';

const HARD = { pebble: 1, stone: 1, metal: 0.8, bike: 0.7, pot: 0.8, glass: 0.6, wood: 0.5, can: 0.3, toy: 0.25, plastic: 0.22 };
const BREAK = 12, CRACK = 13, GIVE = 30, POCKET = 5;

// 石の形:丸い塊を、でこぼこに削る
function rock(r, detail, rng, flat = 0.72) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, seen = new Map(), cut = Array.from({ length: 5 }, () => new THREE.Vector3(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)).normalize()), v = new THREE.Vector3(), sx = rng.range(0.88, 1.22), sz = rng.range(0.82, 1.1);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const k = [v.x, v.y, v.z].map((q) => q.toFixed(3)).join(); if (!seen.has(k)) seen.set(k, rng.range(0.94, 1.05));
    v.multiplyScalar(seen.get(k)); for (const c of cut) { const d = v.dot(c); if (d > 0.8) v.addScaledVector(c, 0.8 - d); }
    p.setXYZ(i, v.x * r * sx, v.y * r * flat, v.z * r * sz);
  }
  g.computeVertexNormals(); return g;
}

// 庭の石:ポケットに入る小石5つ、こぶし大の石2つ、両手で持つ大きな石1つ
export function placeStones(W, M, info, seed) {
  const rng = makeRng((seed || 1) ^ 0x2f5a17), at = info.stone, tone = [0x8d8a82, 0x7c7a75, 0x9a948a, 0x6f706e, 0xa09a8c];
  const speck = (x, y, z) => { const n = Math.sin(x * 311 + z * 173) * Math.sin(y * 271 + x * 97); return n > 0.55 ? [0xc9c5ba, 0.5] : n < -0.6 ? [0x4c4b49, 0.45] : null; };
  const put = (name, kind, r, mass, x, z, o = {}) => W.movable({ name, kind, mass, hold: true, ...o }, () => { const flat = rng.range(0.62, 0.8), g = rock(r, r > 0.08 ? 2 : 1, rng, flat); g.computeBoundingBox(); W.geo(g, x, -g.boundingBox.min.y, z, M(rng.pick(tone), { kind: 'rough', shine: 12 }), { ry: rng.range(0, 6.28), tint: speck }); W.contact(x, 0, z, r * 2.6, r * 2.6, 0.03); });
  const free = (x, z, r) => !W.blocked(x, z, -0.4, 1.0, r + 0.03) && W.ground(x, z, 0.2).h < 0.02 && W.movers.every((m) => m.box.min.y > 0.6 || Math.hypot(Math.max(m.box.min.x - x, 0, x - m.box.max.x), Math.max(m.box.min.z - z, 0, z - m.box.max.z)) > r + 0.02);
  const near = (r, d0, d1) => { for (let i = 0; i < 60; i++) { const a = rng.range(0, 6.28), d = rng.range(d0, d1), x = at.x + Math.cos(a) * d, z = at.z + Math.sin(a) * d; if (x > info.plot[0] + 0.3 && x < info.plot[1] - 0.3 && z < 8.9 && free(x, z, r)) return [x, z]; } return null; };
  for (let i = 0; i < 5; i++) { const r = rng.range(0.024, 0.034), q = near(r, 0.17, 0.42); if (q) put('小石', 'pebble', r, 0.09, ...q); }
  for (let i = 0; i < 2; i++) { const r = rng.range(0.058, 0.07), q = near(r, 0.35, 0.85); if (q) put('こぶし大の石', 'stone', r, 1.2, ...q); }
  { const q = near(0.13, 0.5, 1.3); if (q) put('大きな石', 'stone', 0.125, 4.6, ...q); }
}

// 窓ガラスの一覧(はめ殺しの窓と、ガラス戸)
export function collectPanes(W, info) {
  info.panes = W.panes.map((r) => ({ ...r.pane, rec: r, hurt: 0 }));
  for (const d of W.doors) if (d.glass) info.panes.push({ door: d, axis: d.axis, x: d.pos.x, z: d.pos.z, y: d.y0 + 0.05, w: d.w - 0.08, h: d.h - 0.08, out: Math.sign((d.axis === 'x' ? d.pos.z - (info.fp[2] + info.fp[3]) / 2 : d.pos.x - (info.fp[0] + info.fp[1]) / 2)) || 1, hurt: 0, inner: !d.exterior });
}

export const stones = {
  pocketed() { return this.pocket?.length || 0; },
  // 足元の小石をポケットへ
  pickPebble(b) {
    const p = this.player; if (this.pocketed() >= POCKET) { this.ui.toast('ポケットがいっぱいだ'); return false; }
    (this.pocket ||= []).push(b); this.phys.remove(b); p.stones = this.pocket.length; this.sound.play('take'); return true;
  },
  // 庭の石の下を調べる:近くの小石もまとめて拾う
  gather(pos) {
    const p = this.player; if (!this.phys) { p.stones = 3; return 3; }
    let n = 0; for (const b of this.phys.bodies) if (b.kind === 'pebble' && !b.gone && !b.stuck && this.pocketed() < POCKET) { const t = b.body.translation(); if (Math.hypot(t.x - pos.x, t.z - pos.z) < 1.3 && t.y < pos.y + 0.8 && this.pickPebble(b)) n++; }
    p.stones = this.pocketed(); return n;
  },
  // 投げる向き:右手から放しても、狙った所(画面の中心)へ飛ぶ
  aimFrom(speed, lift = 0.7) {
    const p = this.player, cp = Math.cos(p.pitch), dir = new THREE.Vector3(-Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp), eye = new THREE.Vector3(p.x, p.y + p.eye, p.z), right = new THREE.Vector3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
    const hand = eye.clone().addScaledVector(dir, 0.34).addScaledVector(right, 0.2); hand.y -= 0.06; const at = this.world.los(eye, hand) && !this.world.blocked(hand.x, hand.z, hand.y - 0.05, 0.1, 0.05, 0) ? hand : eye.clone().addScaledVector(dir, 0.1);
    const v = eye.clone().addScaledVector(dir, 9).sub(at).normalize().multiplyScalar(speed); v.y += lift; return { at, v };
  },
  throwStone() {
    const p = this.player; if (this.over || p.hidden || p.climbing || p.driving || p.box || p.stones < 1 || (this.throwT || 0) > this.time) return;
    this.throwT = this.time + 0.5; this.done('stone'); this.hands?.play('throw'); this.threw = { x: p.x, y: p.y, z: p.z };
    const b = this.pocket?.pop(); p.stones = b ? this.pocket.length : p.stones - 1;
    if (!b || !this.phys) { this.sound.play('throw'); const d = { x: p.x - Math.sin(p.yaw) * 5, y: p.y + 0.3, z: p.z - Math.cos(p.yaw) * 5 }; this.later(0.5, () => { this.emit('stone', d); this.noise(7.2, d); }); return; }
    this.later(0.15, () => { const { at, v } = this.aimFrom(12.5); this.sound.play('throw'); this.phys?.launch(b, at, v, 16); }); // 振り抜いたところで手を離れる
  },

  // 物が勢いよく当たった所に、ガラスがあるか
  paneAt(t, r) {
    const e = r + 0.1; return this.info.panes.find((q) => { if (q.broken) return false; const [x, z] = q.door ? [q.door.panel.getWorldPosition(P).x, P.z] : [q.x, q.z], u = q.axis === 'x' ? t.x - x : t.z - z, n = q.axis === 'x' ? t.z - z : t.x - x; return Math.abs(u) < q.w / 2 + r * 0.5 && Math.abs(n) < e + 0.05 && t.y > q.y - r && t.y < q.y + q.h + r; });
  },
  // 割れたら true。小さい石は音がするだけ。何度も当てるとヒビが入る
  strike(b, t, speed) {
    const r = Math.min(0.2, Math.max(0.03, (b.box.max.y - b.box.min.y) / 2)), q = this.paneAt(t, r); if (!q) return false;
    const e = 0.5 * b.mass * speed * speed * (HARD[b.kind] ?? 0.1); if (e < 0.5) return false;
    if (e > (q.cracked ? BREAK * 0.55 : BREAK) || q.hurt + e > GIVE) { this.breakPane(q, t, b); return true; }
    q.hurt += e; if (!q.cracked && q.hurt > CRACK) { q.cracked = true; this.crack(q, t); this.sound.play('k_pot', this.spatial(t)); this.ui.toast('ピシッ……窓にヒビが入った', 'noise'); this.count('crack'); } else if (b.kind === 'pebble') this.ui.toast('コツン！', 'noise');
    return false;
  },
  // ガラスの面に貼る物の親と、面の中での位置
  paneSpot(q, t) {
    if (q.door) { const l = q.door.panel.worldToLocal(new THREE.Vector3(t.x, t.y, t.z)); return { parent: q.door.panel, u: clamp(l.x, -q.w / 2, q.w / 2), v: clamp(l.y - 0.05, 0, q.h), place: (o) => o.position.set(0, 0.05, 0) }; }
    return { parent: this.scene, u: clamp(q.axis === 'x' ? t.x - q.x : q.z - t.z, -q.w / 2, q.w / 2), v: clamp(t.y - q.y, 0, q.h), place: (o) => { o.position.set(q.x, q.y, q.z); if (q.axis !== 'x') o.rotation.y = Math.PI / 2; } };
  },
  crack(q, t) {
    const s = this.paneSpot(q, t), pts = [], put = (u, v) => pts.push(clamp(u, -q.w / 2, q.w / 2), clamp(v, 0, q.h), 0), rays = [];
    for (let i = 0; i < 11; i++) { let a = i * 0.571 + Math.random() * 0.3, u = s.u, v = s.v; const ray = [[u, v]]; for (let k = 0; k < 4; k++) { a += (Math.random() - 0.5) * 0.7; const l = 0.05 + Math.random() * 0.1; u += Math.cos(a) * l; v += Math.sin(a) * l; ray.push([u, v]); } rays.push(ray); for (let k = 1; k < ray.length; k++) { put(...ray[k - 1]); put(...ray[k]); } }
    for (const k of [1, 2]) rays.forEach((r, i) => { const n = rays[(i + 1) % rays.length]; if (Math.random() < 0.75) { put(...r[k]); put(...n[k]); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xf2fafc, transparent: true, opacity: 0.8 })); s.place(m); s.parent.add(m); q.lines = m;
  },
  breakPane(q, t, b) {
    q.broken = true; const s = this.paneSpot(q, t), W = this.world; if (q.lines) q.lines.visible = false;
    if (q.door) { q.door.broken = true; q.door.panel.children.forEach((m) => { if (m.material?.transparent) m.visible = false; }); } else W.showProp(q.rec, false);
    // 枠に残った、とがった破片
    const pos = [], tri = (a, c, d) => pos.push(a[0], a[1], 0, c[0], c[1], 0, d[0], d[1], 0), edge = (len, at) => { for (let x = 0; x < len;) { const w = Math.min(len - x, 0.07 + Math.random() * 0.14), deep = Math.random() < 0.18 ? 0.02 : 0.04 + Math.random() * Math.min(0.2, Math.min(q.w, q.h) * 0.24); tri(at(x, 0), at(x + w, 0), at(x + w * (0.2 + Math.random() * 0.6), deep)); x += w; } };
    edge(q.w, (x, d) => [x - q.w / 2, d]); edge(q.w, (x, d) => [x - q.w / 2, q.h - d]); edge(q.h, (y, d) => [-q.w / 2 + d, y]); edge(q.h, (y, d) => [q.w / 2 - d, y]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, this.jagged || (this.jagged = new THREE.MeshBasicMaterial({ color: 0xd9eef2, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }))); s.place(m); s.parent.add(m);
    this.phys.openPane(q, t, b);
    const at = { x: t.x, y: t.y, z: t.z }, inn = q.axis === 'x' ? { x: t.x, z: t.z - q.out * 0.8 } : { x: t.x - q.out * 0.8, z: t.z }, fl = q.y > 2.8 ? 1 : 0;
    this.sound.play('crash', { ...this.spatial(at), gain: 1 }); this.sound.play('crash', { ...this.spatial(at), gain: 0.7 }); this.markers.push({ x: t.x, z: t.z, type: 'crash', df: 0, str: 1, t: 1.6 });
    this.noise(13, at, null, null, 'toss'); this.count('window'); this.ui.toast('ガシャーーン！！ 窓が割れた', 'warn'); this.later(1.6, () => this.ui.toast('とがったガラスが残っている。ここからは入れない'));
    const who = this.people().filter((r) => !r.gone).sort((a, c) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(c.x - at.x, c.z - at.z)); for (const r of who) { r.doze = 0; if (r.state === 'sleep') r.wake(); } if (who[0]) { this.say(who[0], 'ガラスが割れた！？'); who[0].alert = 1; who[0].investigate(inn.x, fl, inn.z); this.lured = true; }
    if (!q.inner && !this.force.quiet) this.neighbors();
  },
  // 近所の人が通報する。警察が来るまでに道路へ出て帰る
  neighbors() {
    if (this.alarm > 0) { this.alarm = Math.max(12, this.alarm - 20); this.ui.toast('また割れた。警察が急いでいる！', 'warn'); return; }
    this.alarm = 75; this.later(3, () => { if (this.over) return; this.ui.toast('となりの家の電気がついた。通報されたようだ', 'warn'); this.ui.subtitle('となりの人「もしもし、ガラスの割れる音が……」', 3.5); });
  },
  updateAlarm(dt) {
    if (!(this.alarm > 0)) return; const was = this.alarm; this.alarm -= dt;
    if (this.alarm < 28 && Math.floor(this.alarm / 4.6) !== Math.floor(was / 4.6)) this.sound.play('siren', { gain: clamp(1 - this.alarm / 32, 0.08, 0.9), pan: Math.sin(this.alarm) * 0.6, muffle: this.inside(this.player) });
    if (was > 28 && this.alarm <= 28) this.ui.toast('サイレンが近づいてくる。急げ！', 'warn');
    if (this.alarm <= 0) { this.alarm = 0; this.caught('police', { name: '警察官', type: 'father', x: this.info.gate, y: 0, z: 10.4 }); }
  },
};
const P = new THREE.Vector3();
