// よじ登る・塀を越える・つたって上がる・小窓をくぐる・もぐり込む:体と手と視線の動き。Game に混ぜて使う
// 動き1つは t(0〜1)から姿勢を返す関数。姿勢:足の位置、頭の高さ h、視線のゆれ pitch / roll、手をかける所 R / L
import * as THREE from 'three';
import { clamp, wrap } from './util.js';

const PI = Math.PI, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
// [[t, 値], ...] をなめらかにつなぐ
const track = (keys) => (t) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const [a, b] = [keys[i], keys[i + 1]]; return mix(a[1], b[1], ease((t - a[0]) / (b[0] - a[0]))); };
const rot = (yaw, pitch = 0, turn = 0, roll = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw + turn, roll, 'YXZ')), vec = (x, y, z) => new THREE.Vector3(x, y, z);
const win = (t, a, b, c, d) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));

export const climb = {
  // 動きを始める
  move_(o) { const p = this.player; p.crouch = false; p.box = false; p.climbing = { t: 0, ...o }; },
  // 1コマ進める
  climbStep(dt) {
    const p = this.player, c = p.climbing; c.t = Math.min(1, c.t + dt / c.dur); const q = c.pose = c.fn(c.t);
    p.x = q.x; p.y = q.y; p.z = q.z; p.height = q.h; p.eye = q.h - 0.1; p.air = false; p.vy = 0; p.moving = true; this.kick = { pitch: q.pitch || 0, roll: q.roll || 0 };
    const yw = q.yaw ?? (c.t < 0.45 ? c.yaw : undefined); if (yw !== undefined) p.yaw += wrap(yw - p.yaw) * Math.min(1, dt * 3.6);
    for (const [at, f] of c.cues || []) if (c.t >= at && !(c.done ||= new Set()).has(f)) { c.done.add(f); f(); }
    if (c.t >= 1) { p.climbing = null; c.end?.(); }
  },

  // 縁に手をかけて上がる。over なら、そのまま向こう側へ下りる
  mantle(l, input) {
    const p = this.player, W = this.world, up = l.top - p.y, slow = 1 + this.load() * 0.8, S = [p.x, p.y, p.z], h0 = p.height, c = l.c;
    let ex = l.edge ? l.edge[0] : clamp(p.x, c.x0, c.x1), ez = l.edge ? l.edge[1] : clamp(p.z, c.z0, c.z1), dx = l.x - ex, dz = l.z - ez, len = Math.hypot(dx, dz); if (len < 0.03) { dx = -Math.sin(p.yaw); dz = -Math.cos(p.yaw); len = 1; } dx /= len; dz /= len;
    if (c.fence) { const thinX = c.x1 - c.x0 < 0.4; dx = thinX ? Math.sign(l.x - p.x) || 1 : 0; dz = thinX ? 0 : Math.sign(l.z - p.z) || 1; ex = thinX ? (dx > 0 ? c.x0 : c.x1) : clamp(p.x, c.x0, c.x1); ez = thinX ? clamp(p.z, c.z0, c.z1) : dz > 0 ? c.z0 : c.z1; }
    const yaw = Math.atan2(-dx, -dz), rx = Math.cos(yaw), rz = -Math.sin(yaw), B = l.out ? l.out : [ex - dx * 0.27, ez - dz * 0.27], k = clamp(up / 1.2, 0.35, 1.1);
    const inset = c.fence ? 0.045 : clamp(1.35 - up, 0, 0.75) * 0.28 + 0.045, grip = (s, t, a, d, sway = 0) => { const w = win(t, a, a + 0.09, d, d + 0.12), r = clamp((t - 0.18) / 0.4, 0, 1); return { at: vec(ex + dx * inset + rx * s * 0.17, l.top + 0.021 + inset * (c.roof ? 0.3 : 0) + sway, ez + dz * inset + rz * s * 0.17), rot: rot(yaw, mix(0.85 * k, 0.02, r), s * mix(0.05, 0.28, r), 0), curl: mix(0.8, 0.16, r), thumb: 0.15, w }; };
    this.count('mantle'); this.noise(1.8 + up * 1.3 + this.load() * 2, null, 'mantle');
    // 塀を越える:前へ進みながらなら、止まらずに向こうへ
    const F = c.fence && input?.move?.y > 0.3 ? [ex + dx * (Math.min(c.x1 - c.x0, c.z1 - c.z0) + 0.5), ez + dz * (Math.min(c.x1 - c.x0, c.z1 - c.z0) + 0.5)] : null, g2 = F && W.ground(F[0], F[1], l.top).h;
    if (F && !W.blocked(F[0], F[1], g2, 1.6, 0.23, 0.3, true) && Math.abs(F[0]) < 13 && F[1] < 12 && F[1] > -8) {
      const T = [ex + dx * 0.075, ez + dz * 0.075], h = track([[0, h0], [0.1, 1.5], [0.45, 0.86], [0.6, 0.8], [0.86, 1.2], [1, 1.35]]);
      this.count('vault'); this.move_({ dur: (0.78 + up * 0.3) * slow, yaw, kind: 'vault', cues: [[0.42, () => this.noise(1.2, null, 'quiet')]], end: () => { this.player.crouch = false; this.count('fence'); this.landed(null, 3.6); }, fn: (t) => {
        const a = ease(t / 0.26), b = ease((t - 0.3) / 0.28), d = clamp((t - 0.56) / 0.44, 0, 1), y = t < 0.56 ? mix(S[1], l.top + 0.06, ease((t - 0.1) / 0.44)) : mix(l.top + 0.06, g2, d * d * 0.75 + d * 0.25);
        return { x: mix(mix(mix(S[0], B[0], a), T[0], b), F[0], ease(d)), z: mix(mix(mix(S[2], B[1], a), T[1], b), F[1], ease(d)), y, h: h(t), pitch: -0.42 * win(t, 0.16, 0.36, 0.56, 0.84) - 0.12 * win(t, 0.7, 0.85, 0.9, 1), roll: 0.17 * win(t, 0.28, 0.52, 0.6, 0.92), R: grip(1, t, 0.03, 0.66), L: { ...grip(-1, t, 0.08, 0.46) } };
      } }); return;
    }
    const roomy = Math.min(1.65, Math.max(0.6, this.headroom({ x: l.x, y: l.top, z: l.z }) - l.top - 0.06)), h = track([[0, h0], [0.1, Math.min(h0, 1.48)], [0.55, Math.min(0.95, roomy)], [0.72, Math.min(0.88, roomy)], [1, roomy]]);
    this.move_({ dur: (0.62 + up * 0.5) * slow * (p.ladder ? 0.8 : 1), yaw, kind: 'mantle', cues: up > 0.8 ? [[0.6, () => this.noise(1 + up * 0.5, null, 'quiet')]] : null, end: () => this.landed(c, 1.2), fn: (t) => {
      const a = ease(t / 0.24), b = ease((t - 0.5) / 0.36), r = clamp((t - 0.16) / 0.5, 0, 1), y = mix(S[1], l.top, clamp(ease(r) + 0.035 * Math.sin(r * PI * 3) * (1 - r), 0, 1)), low = up < 0.75 ? 0.5 : 1;
      return { x: mix(mix(S[0], B[0], a), l.x, b), z: mix(mix(S[2], B[1], a), l.z, b), y, h: h(t), pitch: (0.12 * win(t, 0.02, 0.12, 0.16, 0.32) ) * k - (0.3 + 0.2 * clamp(1.5 - up, 0, 1)) * win(t, 0.14, 0.4, 0.66, 0.96), roll: low * (0.05 * Math.sin(clamp((t - 0.18) / 0.3, 0, 1) * PI) - 0.065 * Math.sin(clamp((t - 0.52) / 0.36, 0, 1) * PI)), R: grip(1, t, 0.02, 0.72), L: grip(-1, t, 0.07, 0.64) };
    } });
  },

  // 決まった道すじをつたう。c: { path:[[x,y,z,頭の高さ]], pipe:[x,z](雨どい), grips:[[x,y,z]](つかむ縁) }
  route(c, dur, end) {
    const p = this.player, pts = [[p.x, p.y, p.z, p.height], ...c.path], curve = new THREE.CatmullRomCurve3(pts.map((q) => vec(q[0], q[1], q[2])), false, 'centripetal', 0.5), P = vec(0, 0, 0);
    // 点ごとの進み具合(長さで配る)
    const L = curve.getLengths((pts.length - 1) * 20), total = L[L.length - 1], at = pts.map((q, i) => L[i * 20] / total), h = track(pts.map((q, i) => [at[i], q[3] ?? 1.3])), pulls = Math.max(2, Math.round(total / 0.55)), last = pts[pts.length - 1], face = c.face ?? Math.atan2(-(last[0] - pts[1][0]), -(last[2] - pts[1][2]));
    const rx = Math.cos(face), rz = -Math.sin(face), step = 0.62; let turn = face, look = 0;
    const hand = (s, y, head) => { turn = face;
      const eye = y + head - 0.1;
      if (c.pipe && y > 0.15 && eye < c.pipe[2]) { const ph = s > 0 ? 0 : step / 2, gy = Math.floor((eye + 0.12 - ph) / step) * step + ph; return { at: vec(c.pipe[0], gy, c.pipe[1]), rot: rot(face, 0.25, -s * 0.45, s * 1.35), curl: 1.15, thumb: 0.9, w: 1 }; }
      const g = (c.grips || []).filter((q) => q[1] > y + 0.14 && q[1] < eye + 0.62 && Math.hypot(q[0] - P.x, q[2] - P.z) < 0.95).sort((a, b) => b[1] - a[1])[0]; if (!g) return null;
      const f = g[3] ?? face; turn = f; const r = clamp((eye - g[1]) / 0.8, 0, 1); return { at: vec(g[0] + Math.cos(f) * s * 0.17, g[1] + 0.02, g[2] - Math.sin(f) * s * 0.17), rot: rot(f, mix(0.95, 0.03, r), s * 0.15, 0), curl: mix(0.95, 0.2, r), thumb: 0.15, w: 1 };
    };
    this.move_({ dur, yaw: face, kind: 'route', end, fn: (t) => {
      const s = clamp(t + Math.sin(t * pulls * PI * 2 + PI) * 0.62 / (pulls * PI * 2), 0, 1); curve.getPointAt(s, P); const beat = Math.sin(t * pulls * PI), e = win(t, 0.04, 0.14, 0.86, 0.98), head = h(s), y = P.y;
      const R = hand(1, y, head), L = hand(-1, y, head); return { x: P.x, y, z: P.z, h: head, yaw: t < 0.9 ? turn : undefined, pitch: e * 0.04 * Math.cos(t * pulls * PI * 2) + (look += ((t > 0.9 ? 0 : R ? clamp((R.at.y - y - head + 0.1) * 0.55, -0.42, 0.5) : -0.12) - look) * 0.13), roll: e * 0.055 * beat, R, L };
    } });
  },

  // 窓の向こうで立てる所。便器やベッドがあれば、その横か上に下りる
  spot(w) {
    const W = this.world, sx = -w.dz, sz = w.dx, T = w.to; let best = null;
    for (let i = 0; i < 7; i++) for (let j = -3; j <= 3; j++) {
      const u = (i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) : 0) * 0.13, v = j * 0.13, x = T[0] + w.dx * u + sx * v, z = T[2] + w.dz * u + sz * v, d = (x - w.x) * w.dx + (z - w.z) * w.dz; if (d < 0.42 || d > 1.5) continue;
      const y = W.stand(x, z, T[1], 0.6, true).h, cost = Math.hypot(u, v) + Math.abs(y - T[1]); if ((!best || cost < best.cost) && !W.blocked(x, z, y, 1.55, 0.21, 0.1, true) && W.headroom(x, z, y) - y > 1.6) best = { cost, at: [x, y, z] };
    }
    return best ? best.at : T;
  },

  // 小窓をくぐる。w: { x, z(開いている側の真ん中), dx, dz(進む向き), sill, floor(向こうの床), to:[x,y,z] }
  crawl(w0, dur, end) {
    const p = this.player, w = { ...w0, to: this.spot(w0) }, S = [p.x, p.z], eye0 = p.y + p.eye, floor = w.to[1], yaw = Math.atan2(-w.dx, -w.dz), rx = Math.cos(yaw), rz = -Math.sin(yaw), dEnd = (w.to[0] - w.x) * w.dx + (w.to[2] - w.z) * w.dz;
    const d = track([[0, 0], [0.16, -0.44], [0.36, -0.24], [0.5, 0.0], [0.7, Math.min(0.42, dEnd)], [1, dEnd]]), y = track([[0, eye0], [0.13, Math.min(eye0, w.sill + 0.02)], [0.36, w.sill + 0.37], [0.52, w.sill + 0.31], [0.74, floor + 0.86], [0.84, floor + 0.84], [1, floor + 1.55]]), h = track([[0, p.height], [0.36, 0.95], [0.52, 0.6], [0.8, 0.75], [1, 1.65]]);
    this.move_({ dur, yaw, kind: 'crawl', cues: [[0.34, () => this.noise(1.4, null, 'quiet')], [0.78, () => this.noise(1.6, null, 'land')]], end, fn: (t) => {
      const u = d(t), a = ease(t / 0.18), b = ease((t - 0.62) / 0.38), ax = w.x + w.dx * u, az = w.z + w.dz * u, e = y(t), H = h(t), floorHands = t > 0.53;
      const hand = (s) => (floorHands ? { at: vec(w.x + w.dx * 0.5 + rx * s * 0.17, Math.max(floor + 0.03, w.sill - 0.62), w.z + w.dz * 0.5 + rz * s * 0.17), rot: rot(yaw, -0.25, -s * 0.25, 0), curl: 0.12, thumb: 0, w: win(t, 0.53, 0.62, 0.8, 0.9) } : { at: vec(w.x + w.dx * 0.0 + rx * s * 0.17, w.sill + 0.045, w.z + w.dz * 0.0 + rz * s * 0.17), rot: rot(yaw, mix(0.7, -0.1, clamp(t / 0.4, 0, 1)), -s * 0.1, 0), curl: 0.7 - t, thumb: 0.2, w: win(t, 0.05 + (s > 0 ? 0 : 0.05), 0.17 + (s > 0 ? 0 : 0.05), 0.5, 0.56) });
      const side = (w.to[0] - ax) * rx + (w.to[2] - az) * rz;
      return { x: t < 0.18 ? mix(S[0], w.x - w.dx * 0.44, a) : ax + rx * side * b, z: t < 0.18 ? mix(S[1], w.z - w.dz * 0.44, a) : az + rz * side * b, y: e - H + 0.1, h: H, pitch: 0.05 * win(t, 0.04, 0.14, 0.2, 0.3) - 0.62 * win(t, 0.36, 0.54, 0.7, 0.92), roll: 0.13 * win(t, 0.26, 0.42, 0.5, 0.64) - 0.07 * win(t, 0.6, 0.72, 0.78, 0.95), R: hand(1), L: hand(-1) };
    } });
  },

  // 隠れる・出る:体を沈めてから、もぐり込む
  duckTo(cam, out) { const p = this.player; this.duck = { t: 0, dur: out ? 0.55 : 0.62, from: cam.position.clone(), yaw: p.yaw, pitch: p.pitch, out, side: Math.random() < 0.5 ? -1 : 1 }; },
  duckCam(cam, dt) {
    const d = this.duck, p = this.player; if (!d) return null; d.t += dt / d.dur; if (d.t >= 1) { this.duck = null; return null; }
    const t = d.t, to = cam.position, low = Math.min(d.from.y, to.y), xz = d.out ? ease(t / 0.6) : ease((t - 0.3) / 0.7), yk = d.out ? ease((t - 0.45) / 0.55) : ease(t / 0.55), sag = Math.sin(t * PI) * (Math.abs(d.from.y - to.y) < 0.35 ? 0.16 : 0.03);
    cam.position.set(mix(d.from.x, to.x, xz), Math.max(low - 0.1, mix(d.from.y, to.y, yk) - sag), mix(d.from.z, to.z, xz)); const k = ease(t / 0.85); return { roll: Math.sin(t * PI) * 0.09 * d.side, yaw: d.yaw + wrap(p.yaw - d.yaw) * k, pitch: mix(d.pitch, p.pitch, k) };
  },
};
