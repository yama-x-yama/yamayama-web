// 本番モードの人たち：ミナトさん（招いた相手）、店の人、となりの客。人の様子だけがヒントなので、動きはすべて正しい作法で作る
import { THREE, G, part, group, toon } from '../toon.js';
import { slim, fuseGeo, bakeDoll } from './set-home.js'; // 軽く作る道具
import * as P from '../people.js';
import { tween, wait, ease, addDoll, onFrame, view } from '../core.js';
import { tool, bottle } from '../set-restaurant.js';

import * as T from './table.js';
let Dn = null; const dine = () => { if (Dn === null) { Dn = false; import('./dine.js').then(m => { Dn = m.D ?? m; }, () => {}); } return Dn || null; }; // 机の上のミナトさんのグラスを借りる
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, PI = Math.PI, GOLD = 0xe6b23c, WHITE = 0xfffdf6, INK = 0x1a1410;
const v3 = a => a?.isVector3 ? a.clone() : a?.isObject3D ? a.getWorldPosition(new V3()) : new V3(...a);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const quiet = p => { p?.catch?.(() => {}); };
const TY = 0.74;
let clock = 0, stage = null, emit = () => {};

// ================================================================ 1体を3回で描く
// ふつうの人形は1体37回の描画になる。部品を骨つきの1つの形にまとめて、色・平らな色・線の3回にする。
// 絵を自分で描く確認用の道具（tools/film.mjs のしくみ）は骨が分からないので、そこでは元の人形のまま出す
export const RIG = { skin: !globalThis.FAKER };
let skinInk = null;
const inkSkin = () => skinInk ??= new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { w: { value: 0.0042 }, c: { value: new THREE.Color(INK) } },
  vertexShader: `uniform float w; attribute vec3 sn;
    #include <skinning_pars_vertex>
    void main(){
      vec4 q = vec4(position,1.), m = vec4(sn,0.);
      #ifdef USE_SKINNING
        mat4 b = getBoneMatrix(skinIndex.x);
        q = bindMatrixInverse * (b * (bindMatrix * q)); m = bindMatrixInverse * (b * (bindMatrix * m));
      #endif
      vec4 p = modelViewMatrix * q; vec3 n = (modelViewMatrix * vec4(m.xyz,0.)).xyz;
      float d = clamp(-p.z, .35, 7.);
      p.xyz += n * w * (0.55 + d * 0.9);
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `uniform vec3 c; void main(){ gl_FragColor = vec4(c,1.);
    #include <colorspace_fragment>
  }`,
});
let matT = null, matF = null;
/** near＝その人を、いちばん近くで見る時の距離（m）。遠い人ほど、丸みの分け方を減らす */
function skin(d, bones, near) {
  const root = d.root; root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), at = new Map(bones.map((b, i) => [b, i])), L = { toon: [], flat: [], ink: [] }, kill = [], e = 0.0018 * near;
  root.traverse(o => {
    if (!o.isMesh) return;
    let q = o; while (!at.has(q)) q = q.parent;
    const w = o.matrixWorld.elements, line = o.userData.ink, g = slim(o.geometry, Math.hypot(w[0], w[1], w[2]), Math.hypot(w[4], w[5], w[6]), Math.hypot(w[8], w[9], w[10]), e, line), m = new M4().multiplyMatrices(inv, o.matrixWorld), i = at.get(q);
    if (line) { L.ink.push([g, m, o.material.userData.width, i]); kill.push(o); }
    else { L[o.material.isMeshBasicMaterial ? 'flat' : 'toon'].push([g, m, o.material.color, i]); if (at.has(o)) o.layers.mask = 0; else kill.push(o); }
  });
  const sk = new THREE.Skeleton(bones), ball = new THREE.Sphere(new V3(0, 0.85, 0), 1.35); d.skins = [];
  matT ??= new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon(0xffffff).gradientMap }); matF ??= new THREE.MeshBasicMaterial({ vertexColors: true });
  kill.forEach(o => o.removeFromParent());
  for (const k in L) if (L[k].length) { const mesh = new THREE.SkinnedMesh(fuseGeo(L[k], k === 'ink' ? 'l' : 'c', true), k === 'ink' ? inkSkin() : k === 'flat' ? matF : matT); mesh.boundingSphere = ball; mesh.bind(sk, root.matrixWorld.clone()); mesh.userData.skin = true; d.skins.push(mesh); root.add(mesh); }
}

// ================================================================ 人形に、のばす手をつける
const aimQ = (dir, up = [0, 1, 0]) => { const z = v3(dir).normalize().negate(), x = v3(up).cross(z).normalize(); return new Q4().setFromRotationMatrix(new M4().makeBasis(x, z.clone().cross(x), z)); };
const L1 = 0.27, L2 = 0.27, I4 = new Q4(), X = new V3(1, 0, 0);
function person(o) {
  const d = P.doll({ ...o, keep: true, extra: e => {
    // ひらいた手（案内する時だけ出す）
    e.palm = e.arms.map(a => { const g = group(a.hand); part(g, G.round(0.12, 0.17, 0.05, 0.045), o.glove ?? o.skin ?? 0xf3c49a, { p: [0, 0, -0.095], r: [PI / 2, 0, 0], line: 0.8 }); part(g, G.cap(0.022, 0.05, 8), o.glove ?? o.skin ?? 0xf3c49a, { p: [a.side * 0.07, 0.015, -0.045], r: [PI / 2, 0, a.side * 0.7], line: 0.7 }); g.userData.live = true; return g; });
    if (o.lap) { e.lap = group(e.root); part(e.lap, G.sphere(0.3), o.bottom, { p: [0, 0.14, 0.14], s: [1.15, 0.55, 1.15] }); }
    o.dress?.(e);
  } });
  const hide = [...d.arms.map(a => a.finger), ...d.palm, ...d.eyes.flatMap(e => [e.white, e.pupil, e.lid]), d.mOpen, d.tongue, d.mLine], S0 = hide.map(b => b.scale.clone());
  d.palm.forEach(p => { p.visible = false; });
  if (RIG.skin) skin(d, [d.root, d.body, ...d.arms.flatMap(a => [a.sh, a.el, a.hand]), d.neck, d.head, ...d.eyes.map(e => e.brow), d.mouth, ...(d.legs ?? []), ...(d.lap ? [d.lap] : []), ...hide], o.near ?? 1.4); else bakeDoll(d, o.near ?? 1.4);
  if (d.lap) d.lap.scale.setScalar(1e-4);
  const { root, body, head } = d, base = d.update, hip = body.position.y;
  d.hip = hip; d.dip = 0; d.gape = 0; d.chew = 0; d.act = 0; d.load = []; d.things = {};
  d.h = d.arms.map((a, i) => ({ a, i, s: a.side, on: 0, k: 1, arc: 0, tok: 0, from: new V3(), p: new V3(), q: new Q4(), q0: new Q4(), q1: new Q4(), to: null, pole: null, tool: null, tip: 0 }));
  d.update = dt => {
    hide.forEach((b, i) => b.scale.copy(S0[i]));
    busy = true; try { base(dt); } finally { busy = false; }
    body.position.y = d.hipY ?? hip; body.position.y -= d.dip - (d.bob ?? 0); if (d.legs) for (const l of d.legs) l.position.y = hip - d.dip;
    if (d.mood === 'happy' && d.talk <= 0 && d.gape <= 0.06) { d.mOpen.visible = d.tongue.visible = false; d.mLine.visible = true; d.mLine.scale.set(1.12, 0.78, 1); }
    if (d.gape > 0.06) { d.mOpen.visible = true; d.mLine.visible = false; d.mOpen.scale.set(0.62, d.gape * 0.9, 0.35); }
    if (d.chew > 0) { d.chew -= dt; const c = Math.sin(d.t * 11); if (!d.mOpen.visible) d.mLine.scale.set(0.6 + c * 0.16, 0.3, 1); d.mouth.position.x = c * 0.006; head.scale.set(1 + c * 0.006, 1 - c * 0.008, 1); } else { d.mouth.position.x = 0; head.scale.setScalar(1); }
    if (d.closed) for (const e of d.eyes) { e.white.visible = e.pupil.visible = false; e.lid.visible = true; }
    for (const h of d.h) if (h.on > 0) solve(d, h);
    if (RIG.skin) hide.forEach(b => { if (!b.visible) b.scale.setScalar(1e-4); });
  };
  // look は、目標を入れても（d.look = 物）、呼んでも（d.look([x,y,z])）よい
  let busy = false; d.eye = null; delete d.look;
  Object.defineProperty(d, 'look', { get: () => { if (busy) return d.eye; const f = p => { d.eye = p == null ? null : p === 'plate' && d.at ? root.localToWorld(new V3(...d.at.plate)) : p === 'me' ? d.partner ?? new V3(0, 1.22, -5.15) : p.isObject3D || p.isVector3 ? p : p.root ? p.head : v3(p); }; f.aim = d.eye; return f; }, set: f => { d.eye = typeof f === 'function' ? f.aim ?? null : Array.isArray(f) ? v3(f) : f ?? null; } });
  common(d);
  return d;
}
const _s = new V3(), _w = new V3(), _e = new V3(), _u = new V3(), _f = new V3(), _z = new V3(), _x = new V3(), _y = new V3(), _m = new M4(), _qa = new Q4(), _qb = new Q4(), _qr = new Q4(), _qe = new Q4();
/** 手の先を目標に合わせて、肩とひじの角度を決める（目標は人形の中の座標） */
function solve(d, h) {
  const { root, body } = d, { sh, el, hand } = h.a; body.updateWorldMatrix(true, false);
  h.p.lerpVectors(h.from, h.to(), h.k); h.p.y += Math.sin(h.k * PI) * h.arc; h.q.slerpQuaternions(h.q0, h.q1, h.k);
  const k = root.scale.x, a = L1 * k, b = L2 * k;
  _s.copy(sh.position); body.localToWorld(_s); root.localToWorld(_w.copy(h.p)); root.getWorldQuaternion(_qr);
  _u.subVectors(_w, _s); const D = clamp(_u.length(), 0.08 * k, (a + b) * 0.998); _u.normalize();
  _e.set(...(h.pole ?? [h.s * 0.75, -0.7, -0.3])).applyQuaternion(_qr); _e.addScaledVector(_u, -_e.dot(_u)).normalize();
  const c = clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1); _w.copy(_s).addScaledVector(_u, D);
  _e.multiplyScalar(a * Math.sqrt(1 - c * c)).addScaledVector(_u, a * c).add(_s);
  _u.subVectors(_e, _s).normalize(); _f.subVectors(_w, _e).normalize(); const cs = clamp(_f.dot(_u), -1, 1);
  _z.copy(_f).addScaledVector(_u, -cs); if (_z.lengthSq() < 1e-6) _z.set(0, 0, 1).applyQuaternion(_qr).addScaledVector(_u, -_z.dot(_u)); _z.normalize();
  _y.copy(_u).negate(); _x.crossVectors(_y, _z); _qa.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); body.getWorldQuaternion(_qb).invert();
  sh.quaternion.slerp(_qb.multiply(_qa), h.on); const th = -Math.acos(cs); el.rotation.x = lerp(el.rotation.x, th, h.on);
  _qe.copy(_qa).multiply(_qb.setFromAxisAngle(X, th)).invert().multiply(_qr).multiply(h.q); hand.quaternion.slerpQuaternions(I4, _qe, h.on);
}
/** 手を動かす。to = 人形の中の座標か、それを返す関数 */
function reach(d, i, to, o = {}) {
  const h = d.h[i], my = ++h.tok;
  if (h.on < 0.02) { d.root.updateWorldMatrix(true, true); h.p.copy(d.root.worldToLocal(h.a.hand.getWorldPosition(new V3()))); h.q.copy(d.root.getWorldQuaternion(new Q4()).invert().multiply(h.a.hand.getWorldQuaternion(new Q4()))); }
  h.from.copy(h.p); h.q0.copy(h.q); if (o.q) h.q1.copy(o.q); else if (o.dir) h.q1.copy(aimQ(o.dir, o.up)); else h.q1.copy(h.q);
  const f = typeof to === 'function' ? to : (() => { const p = v3(to); return () => p; })(); h.to = f; h.k = 0; h.arc = o.arc ?? 0; if (o.pole !== undefined) h.pole = o.pole;
  const on = h.on; h.on = Math.max(on, 0.01);
  return tween(o.sec ?? 0.4, k => { if (h.tok !== my) return; h.k = k; h.on = Math.max(on, Math.min(1, k * 2.5)); if (k >= 1) h.on = 1; }, o.ease ?? ease.io);
}
function release(d, i, sec = 0.35) { const h = d.h[i], my = ++h.tok, a = h.on; d.palm[i].visible = false; if (!a) return Promise.resolve(); return tween(sec, k => { if (h.tok === my) h.on = a * (1 - k); }); }
/** 手を、いつもの所へもどす（席の人は机のふち、立っている人は体の横） */
const home = (d, i, sec = 0.4) => { d.palm[i].visible = false; return d.o.sit && d.edge ? reach(d, i, d.edge(i), { sec, dir: [-d.h[i].s * 0.6, -0.1, 0.8], pole: null }) : release(d, i, sec); };
const free = (d, sec) => Promise.all([release(d, 0, sec), release(d, 1, sec)]);
/** 世界の場所 → 人形の中の座標 */
const W = (d, p, off) => { const q = p?.isObject3D ? null : v3(p); return () => { const v = d.root.worldToLocal(q ? q.clone() : p.getWorldPosition(new V3())); return off ? v.add(off) : v; }; };
const mouth = (d, x = 0, y = 0, z = 0) => () => { d.head.updateWorldMatrix(true, false); const v = d.root.worldToLocal(d.head.localToWorld(new V3(0, -0.125, 0.262))); v.x += x; v.y += y; v.z += z; return v; };
/** 道具の先が to に来るような、手の場所 */
const tip = (d, i, to, dir) => { const n = v3(dir).normalize(); return () => to().addScaledVector(n, -d.h[i].tip); };
/** 毎コマ f(dt) をくり返す。f が真を返したら終わり */
async function loop(f) { let t = clock, end = false; while (!end) await tween(0.04, () => { if (end) return; const n = clock, dt = n - t; t = n; if (dt > 0) end = !!f(dt); }); }
const angle = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };

// ================================================================ 道
/** 通れない四角（机といすのまわり、かべ、台）。x0,x1,z0,z1 */
const BLOCK = [[-0.76, 0.76, -7.45, -4.55], [-4.5, -2.3, -5.3, -3.1], [2.4, 4.6, -5.1, -2.9], [-4.3, -2.1, -10.4, -8.2], [2.3, 4.5, -10.3, -8.1], [-6.3, -0.72, -0.2, 0.2], [0.72, 6.3, -0.2, 0.2], [-2.3, -1.25, 1.65, 2.35], [1.95, 2.65, 1.1, 3.3], [2.0, 2.9, -8.2, -7.2], [-5.4, -3.1, -2.7, 0.1], [-5.55, -4.75, -9.2, -7.9]];
const inside = (p, r) => p[0] > r[0] + 1e-3 && p[0] < r[1] - 1e-3 && p[1] > r[2] + 1e-3 && p[1] < r[3] - 1e-3;
function crosses(a, b, r) { let t0 = 0, t1 = 1; for (const [p, q, lo, hi] of [[a[0], b[0], r[0] + 1e-3, r[1] - 1e-3], [a[1], b[1], r[2] + 1e-3, r[3] - 1e-3]]) { const e = q - p; if (Math.abs(e) < 1e-9) { if (p <= lo || p >= hi) return false; } else { let u = (lo - p) / e, w = (hi - p) / e; if (u > w) [u, w] = [w, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, w); } } return t1 - t0 > 1e-3; }
/** 物にぶつからない道をさがす */
export function route(a, b, block = BLOCK) {
  const R = block.filter(r => !inside(a, r) && !inside(b, r)), g = 0.12, N = [a, b];
  for (const r of R) for (const x of [r[0] - g, r[1] + g]) for (const z of [r[2] - g, r[3] + g]) { const p = [x, z]; if (!R.some(q => inside(p, q)) && Math.abs(x) < 5.8) N.push(p); }
  const far = N.map(() => 1e9), from = [], seen = []; far[0] = 0;
  for (;;) { let i = -1; far.forEach((v, j) => { if (!seen[j] && v < 1e9 && (i < 0 || v < far[i])) i = j; }); if (i < 0 || i === 1) break; seen[i] = 1; N.forEach((q, j) => { if (seen[j] || R.some(r => crosses(N[i], q, r))) return; const v = far[i] + Math.hypot(q[0] - N[i][0], q[1] - N[i][1]) + 0.05; if (v < far[j]) { far[j] = v; from[j] = i; } }); }
  if (from[1] === undefined) return [b]; const out = []; for (let i = 1; i; i = from[i]) out.unshift(N[i]); return out;
}
/** 席の横に立つ場所。right/left は、座っている人から見た向き */
export const SPOT = { me: { right: [1.0, -5.6], left: [-1.0, -5.6], behind: [0, -4.28] }, guest: { right: [-0.92, -6.7], left: [0.92, -6.7], behind: [0, -7.72] } };
export const PATHS = {
  deskToTable: [[-1.0, 1.35], [-0.15, 0.7], [0, -0.9], [0.1, -3.4], [1.05, -4.35]],
  tableToDesk: [[1.05, -4.35], [0.1, -3.4], [0, -0.9], [-0.15, 0.7], [-1.0, 1.35]],
  kitchenToTable: [[-5.3, -7.0], [-1.9, -6.85], [-1.15, -6.1], [-1.0, -5.62]],
  kitchenToGuest: [[-5.3, -7.0], [-2.0, -6.9], [-0.95, -6.6]],
  tableToKitchen: [[-1.2, -6.5], [-1.9, -6.85], [-5.3, -7.0], [-6.7, -7.0]],
  sommToTable: [[-5.3, -7.0], [-1.9, -6.7], [-1.15, -4.25], [0.6, -4.15], [0.92, -5.3]],
  guestToSeat: [[0.1, 0.8], [0, -0.9], [0.3, -3.6], [1.1, -4.5], [1.15, -6.9], [0.66, -7.3]],
  guestToDoor: [[0.66, -7.3], [1.15, -6.9], [1.1, -4.4], [0.1, -3.0], [0, -0.9], [0, 1.6], [0, 4.0]],
  streetToHall: [[0.75, 9.5], [0.2, 6.6], [0.1, 4.2], [0.75, 2.6]],
  hallToStreet: [[0, 3.6], [0, 6.0], [0.6, 9.5]],
};

// ================================================================ みんなの動き
function common(d) {
  const { root } = d, FREE = { lx: 0.12, rx: 0.12, lz: -0.16, rz: 0.16, le: -0.3, re: -0.3 };
  const r0 = d.rest; d.relax = () => { r0(); if (!d.o.sit) d.set(FREE); }; d.relax(); Object.assign(d.cur, d.pose);
  const put = (p, snap = true) => d.set(p, snap);
  /** 足を動かして歩く。o.hold() が真の間は立ち止まる（後ろの人を待つ時など） */
  d.walk = async (path, speed = 1.15, o = {}) => {
    const my = d.step = (d.step ?? 0) + 1, P0 = [[root.position.x, root.position.z], ...path.map(p => p.isVector3 ? [p.x, p.z] : p)], S = [0]; for (let i = 1; i < P0.length; i++) S.push(S[i - 1] + Math.hypot(P0[i][0] - P0[i - 1][0], P0[i][1] - P0[i - 1][1]));
    const len = S[S.length - 1]; if (len < 0.03) return; let s = 0, v = 0, ph = 0, foot = 1, i = 1;
    const at = u => { u = clamp(u, 0, len); let j = 1; while (j < S.length - 1 && S[j] < u) j++; const k = S[j] - S[j - 1] > 1e-6 ? (u - S[j - 1]) / (S[j] - S[j - 1]) : 1; return [lerp(P0[j - 1][0], P0[j][0], k), lerp(P0[j - 1][1], P0[j][1], k)]; };
    try {
      await loop(dt => {
        if (d.step !== my) return true;
        const stop = o.hold?.(), want = stop ? 0 : Math.min(speed, Math.sqrt(2 * 1.9 * Math.max(0, len - s)) + 0.05); v += clamp(want - v, -3.2 * dt, 2.6 * dt); s = Math.min(len, s + v * dt);
        // 角は、少し先と少し前の平均を通って丸く曲がる
        const c = Math.min(0.3, s, len - s), A = at(s - c), B = at(s + c), M = at(s); root.position.x = (A[0] + B[0] + 2 * M[0]) / 4; root.position.z = (A[1] + B[1] + 2 * M[1]) / 4;
        const F = at(s + 0.2), E = at(s - 0.12); if (v > 0.03 && len - s > 0.02) root.rotation.y += angle(Math.atan2(F[0] - E[0], F[1] - E[1]) - root.rotation.y) * (1 - Math.exp(-dt * 9));
        const stride = lerp(0.3, 0.6, clamp(v / 1.2, 0, 1.25)) * root.scale.x; ph += v * dt / stride * PI; const a = Math.sin(ph), g = clamp(v / 1.1, 0, 1.15); const w = g * Math.max(1, Math.min(1.12, v / 1.2)); put({ lk: a * 0.44 * w, rk: -a * 0.44 * w }); d.bob = -Math.abs(a) * 0.022 * g; root.rotation.z = Math.cos(ph) * 0.012 * g;
        const arm = d.load.length ? 0 : 0.34 * g; if (arm) put({ lx: 0.12 - a * arm, rx: 0.12 + a * arm, le: -0.35 - Math.max(0, -a) * 0.2, re: -0.35 - Math.max(0, a) * 0.2 });
        if (Math.sign(a) !== foot && v > 0.2) { foot = Math.sign(a); emit('step', d, { v }); } return len - s < 0.004;
      });
    } finally { if (d.step === my) { d.set({ lk: 0, rk: 0 }); d.bob = 0; root.rotation.z = 0; d.relax(); } }
  };
  /** そこまで、ぶつからない道で歩く */
  d.go = async (x, z, speed = 1.2, o) => { await d.walk(route([root.position.x, root.position.z], [x, z]), speed, o); };
  d.turn = async (ry, sec) => { const a = root.rotation.y, e = angle(ry - a); if (Math.abs(e) < 0.02) return; const n = Math.max(1, Math.round(Math.abs(e) / 0.8)); await tween(sec ?? 0.22 + Math.abs(e) * 0.24, k => { root.rotation.y = a + e * k; const s = Math.sin(k * PI * n) * 0.16; if (!d.o.sit) put({ lk: s, rk: -s }); }); if (!d.o.sit) d.set({ lk: 0, rk: 0 }); };
  d.face = async (x, z) => { if (d.o.sit) { d.eye = v3(typeof x === 'number' ? [x, 1.3, z] : x); return wait(0.3); } const p = v3(typeof x === 'number' ? [x, 0, z] : x); return d.turn(Math.atan2(p.x - root.position.x, p.z - root.position.z)); };
  d.put = (x, z, ry = 0, y = 0) => { root.visible = true; root.position.set(x, y, z); root.rotation.set(0, ry, 0); return d; };
  const still = () => { const l = d.eye, h = d.head.rotation; d.set({ turn: h.y, nod: h.x }, true); d.eye = null; return () => { d.eye ??= l; d.set({ turn: 0, nod: 0 }); }; };
  d.bow = async (k = 1) => { const b = still(), b0 = d.o.sit ? d.pose.bow : 0; const hands = !d.load.length && !d.o.sit; if (hands) { quiet(reach(d, 0, [-0.07, 0.62, 0.27], { sec: 0.35, dir: [0.4, -1, 0.2] })); quiet(reach(d, 1, [0.07, 0.6, 0.3], { sec: 0.35, dir: [-0.4, -1, 0.2] })); } d.set({ bow: b0 + 0.5 * k, nod: 0.18, turn: 0 }); d.closed = k > 0.7; try { await wait(0.45 + 0.35 * k); d.closed = false; d.set({ bow: b0, nod: 0 }); await wait(0.4); } finally { d.closed = false; b(); } if (hands) quiet(free(d, 0.3)); };
  d.nod = async (n = 1) => { const b = still(), a = d.pose.nod; try { for (let i = 0; i < n; i++) { d.set({ nod: a + 0.34 }); await wait(0.19); d.set({ nod: a - 0.03 }); await wait(0.19); } } finally { b(); } };
  /** please＝どうぞ（to の方へ手をひらく） wait＝少々お待ちを here＝こちらです */
  d.gesture = async (kind = 'please', to, hold = 0.9) => {
    let i = 0, D; if (to) { const l = root.worldToLocal(v3(to)); i = l.x < 0 ? 0 : 1; D = new V3(l.x, 0, l.z).normalize(); } else D = new V3(kind === 'wait' ? -0.1 : -0.75, 0, kind === 'wait' ? 1 : 0.65).normalize();
    if (d.load.length) return d.nod(1); const s = d.h[i].s, sy = d.o.sit ? 0.62 : 1.08; d.palm[i].visible = true; d.mood = d.mood === 'calm' ? 'happy' : d.mood; const mood = d.mood;
    if (kind === 'wait') { await reach(d, i, [s * 0.2, sy + 0.06, 0.4], { sec: 0.35, dir: [0, 1, 0.12], up: [0, 0, -1] }); quiet(d.nod(1)); }
    else { const at = new V3(s * 0.2, sy - 0.1, 0.05).addScaledVector(D, kind === 'here' ? 0.3 : 0.42); quiet(reach(d, 1 - i, [-s * 0.08, sy - 0.32, 0.27], { sec: 0.35, dir: [s * 0.7, -0.4, 0.3] })); await reach(d, i, at, { sec: 0.45, dir: [D.x, kind === 'here' ? -0.25 : 0.05, D.z], up: [-s * 0.5, 0.8, 0] }); d.set({ bow: 0.14, twist: clamp(D.x * 0.3, -0.3, 0.3) }); }
    await wait(hold); d.set({ bow: 0, twist: 0 }); if (d.mood === mood) d.mood = 'calm'; await Promise.all([home(d, 0), home(d, 1)]);
  };
  /** 顔と体の小さな反応。o.at＝見る物 */
  d.react = async (kind, o = {}) => {
    const m0 = d.mood, l0 = d.eye, b0 = d.pose.bow, at = o.at; const back = () => { d.mood = m0; d.eye = l0; d.closed = false; d.set({ bow: b0, tilt: 0, lean: 0, twist: 0, turn: 0, nod: 0 }); };
    try {
      if (kind === 'glad') { d.mood = 'happy'; d.set({ tilt: 0.12 }); await wait(0.35); await d.nod(1); await wait(0.6); }
      else if (kind === 'wince') { d.mood = 'sad'; d.closed = true; d.set({ bow: b0 - 0.09, tilt: 0.14, lz: d.pose.lz - 0.12, rz: d.pose.rz + 0.12 }); await wait(0.45); d.closed = false; if (at) d.eye = v3(at); await wait(0.55); d.set({ lz: d.pose.lz + 0.12, rz: d.pose.rz - 0.12 }); }
      else if (kind === 'surprise') { d.mood = 'shock'; if (at) d.eye = v3(at); d.set({ bow: b0 - 0.12 }); await wait(0.9); }
      else if (kind === 'sniff') { const b = still(); d.set({ nod: -0.24, turn: 0.12 }); for (let i = 0; i < 3; i++) { d.set({ bow: b0 - 0.05 }); await wait(0.13); d.set({ bow: b0 }); await wait(0.13); } d.eye = l0; await wait(0.3); d.mood = 'sad'; const i = 1; if (!d.load.length && !d.h[i].tool) { await reach(d, i, mouth(d, 0.03, 0.05, 0.12), { sec: 0.35 }); await wait(0.6); quiet(home(d, i)); } b(); }
      else if (kind === 'cough') { const b = still(), i = 1; d.set({ turn: 0.6, nod: 0.15 }); if (!d.load.length && !d.h[i].tool) quiet(reach(d, i, mouth(d, 0.02, 0, 0.11), { sec: 0.22 })); await wait(0.25); d.closed = true; for (let n = 0; n < 2; n++) { emit('cough', d); d.set({ bow: b0 + 0.16, nod: 0.3 }); await wait(0.14); d.set({ bow: b0, nod: 0.1 }); await wait(0.2); } d.closed = false; if (!d.h[i].tool) quiet(home(d, i)); b(); await wait(0.2); }
      else if (kind === 'glance') { const p = at ? v3(at) : new V3(0, 1.0, -5.15), away = new V3(p.x + (root.position.x > p.x ? 2 : -2), 0.9, root.position.z + (p.z - root.position.z) * 0.4); d.eye = p; await wait(0.6); d.eye = away; d.set({ tilt: 0.05 }); await wait(0.6); }
    } finally { back(); }
  };
  d.lookAt = p => d.look(p);
  d.idle = async () => { const s = pick([-1, 1]), l = d.eye; if (d.o.sit) { d.set({ lean: s * 0.03, tilt: s * 0.06 }); await wait(rnd(0.9, 1.6)); } else { d.set({ lean: s * 0.025, tilt: -s * 0.04 }); if (!l) d.set({ turn: s * rnd(0.15, 0.5) }); await wait(rnd(1.2, 2.2)); } d.set({ lean: 0, tilt: 0, turn: 0 }); await wait(rnd(0.5, 1.2)); };
  // ---- 運ぶ：物が主で、手がそれについていく
  const HOW = { both: [[0, 1.0, 0.44], [0, 1]], right: [[-0.31, 1.04, 0.36], [0]], left: [[0.31, 1.04, 0.36], [1]], tray: [[0.3, 1.12, 0.3], [1]], arm: [[0.16, 0.86, 0.3], [1]] };
  const follow = (e, i, sec = 0.35) => { const r = e.r, off = e.hands.length > 1 ? new V3(d.h[i].s * r, -0.015, -0.02) : e.how === 'tray' ? new V3(0, -0.075, 0) : new V3(d.h[i].s * r * 0.55, -0.045, -r * 0.6); return reach(d, i, W(d, e.obj, off), { sec, dir: e.hands.length > 1 ? [-d.h[i].s * 0.8, 0, 0.6] : [0, 0, 1], pole: [d.h[i].s * 0.5, -0.8, -0.3] }); };
  d.carry = (obj, how = 'both', o = {}) => {
    if (!obj) return Promise.resolve(null); if (!obj.parent) o = { ...o, sec: 0 }; d.last = null;
    const [p, hands] = HOW[how], e = { obj, how, hands, r: o.r ?? 0.14 }; d.load.push(e); root.updateWorldMatrix(true, false); root.attach(obj); const a = obj.position.clone(), q = obj.quaternion.clone(), z = o.p ? v3(o.p) : new V3(...p), sec = o.sec ?? 0.35; if (d.o.sit) z.y -= 0.42;
    for (const i of hands) quiet(follow(e, i, Math.max(0.01, sec))); const f = k => { if (e.gone) return; obj.position.lerpVectors(a, z, k); obj.quaternion.slerpQuaternions(q, o.q ?? I4, k); }; if (sec <= 0) { f(1); return Promise.resolve(obj); } return tween(sec, f).then(() => obj);
  };
  // drop() だけなら、持っていた物は消える（すぐ後に serve(null, 場所) と続けば、それを置く）。drop(obj) なら、その場に残る
  d.drop = (obj, parent = stage) => { if (!obj) { const L = d.load.map(e => e.obj); L.forEach(o => { d.drop(o); if (o !== d.bot) o.visible = false; }); d.last = L.length ? { o: L[0], t: clock } : null; if (d.bot) { d.bot.removeFromParent(); d.bot = null; } const l = d.last; if (l) quiet(wait(0.6).then(() => { if (d.last === l) { L.forEach(o => { o.visible = true; o.removeFromParent(); }); d.last = null; } })); return L[0] ?? null; } const j = d.load.findIndex(e => e.obj === obj); if (j < 0) return null; const e = d.load.splice(j, 1)[0]; e.gone = true; parent.updateWorldMatrix(true, false); parent.attach(e.obj); for (const i of e.hands) if (!d.load.some(x => x.hands.includes(i))) quiet(release(d, i)); return e.obj; };
  /** すべてやめて、ふつうの姿勢にもどす */
  d.calm = () => { d.act++; d.step = (d.step ?? 0) + 1; d.mood = 'calm'; d.eye = null; d.closed = false; d.gape = d.chew = d.dip = d.bob = 0; for (const h of d.h) { h.tok++; h.on = 0; d.palm[h.i].visible = false; } while (d.load.length) d.drop(d.load[0].obj).removeFromParent(); d.relax(); d.set({ bow: 0, turn: 0, nod: 0, tilt: 0, lean: 0, twist: 0, lk: 0, rk: 0 }, true); Object.assign(d.cur, d.pose); root.rotation.z = 0; };
}

// ================================================================ 食べる人（ミナトさん・となりの客）
const box = o => { const u = o.parent; u?.remove(o); const k = o.scale.clone(), p = o.position.clone(), r = o.rotation.clone(); o.scale.setScalar(1); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); o.scale.copy(k); o.position.copy(p); o.rotation.copy(r); u?.add(o); return b; };
const HANDOF = k => k.includes('knife') ? 0 : k === 'fork' || k === 'fishfork' ? 1 : 0; // 右手は arms[0]、左手は arms[1]
const makeTool = k => { try { return T?.cutlery?.(k) ?? tool(k); } catch { return tool(k); } };
function ownGlass(kind) { try { const g = T?.glass?.(kind); if (g) { g.setLevel?.(0.45, 0); return g; } } catch { /* 下で作る */ } const g = group(null); part(g, G.cyl(0.036, 0.04, 0.006, 16), 0xeaf4f8, { p: [0, 0.003, 0], line: 0.6 }); part(g, G.cyl(0.006, 0.008, 0.085, 8), 0xeaf4f8, { p: [0, 0.047, 0], line: 0.6 }); part(g, G.lathe([[0, 0], [0.034, 0.014], [0.046, 0.05], [0.037, 0.1], [0.033, 0.1], [0.041, 0.05], [0, 0.02]], 16), 0xdcecf3, { p: [0, 0.088, 0], line: 0.7 }); part(g, G.sphere(0.036, 14), kind === 'water' ? 0xbfe4f5 : kind === 'champagne' ? 0xf3d98a : 0xa3203c, { p: [0, 0.128, 0], s: [1, 0.7, 1], line: 0 }); return g; }
const FOODC = { soup: 0xf0a04a, meat: 0x8a4a30, beef: 0x8a4a30, duck: 0x9a5038, fish: 0xf6e3c4, meunier: 0xf6e3c4, terrine: 0xe0927a, shrimp: 0xff9a78, bread: 0xf6d79a, cake: 0xf3d6a0, sorbet: 0xf7b6c2, salad: 0x7fb85a };
/** 料理ごとの食べ方：使う道具、ナイフを引く回数 */
const WAY = { soup: { t: ['soupspoon'] }, bread: { t: [] }, shrimp: { t: [] }, fish: { t: ['fishfork', 'fishknife'], saw: 1 }, meunier: { t: ['fishfork', 'fishknife'], saw: 1 }, terrine: { t: ['fork', 'knife'], saw: 1 }, salad: { t: ['fork', 'knife'], saw: 1 }, meat: { t: ['fork', 'knife'], saw: 3 }, beef: { t: ['fork', 'knife'], saw: 3 }, duck: { t: ['fork', 'knife'], saw: 3 }, cake: { t: ['dessertfork'] }, sorbet: { t: ['dessertspoon'] } };
function diner(d) {
  const { root } = d, R = 0, Lf = 1, sc = root.scale.x;
  const seg = d.seg = () => { const n = ++d.act; return () => d.act === n; };
  // 机の上の場所（人形の中の座標）。x+ がこの人の左
  d.at = { plate: [0, 0.48, 0.6], bread: [0.36, 0.48, 0.55], water: [-0.28, 0.48, 0.74], wine: [-0.38, 0.48, 0.66], champagne: [-0.38, 0.48, 0.66], bowl: [0.2, 0.48, 0.74] };
  const spot = (k, x = 0, y = 0, z = 0) => () => new V3(d.at[k][0] + x, d.at[k][1] + y, d.at[k][2] + z);
  const edge = d.edge = i => [d.h[i].s * 0.2, d.at.plate[1] + 0.09, 0.42];
  d.food = part(null, G.sphere(0.02, 10), 0xffffff, { line: 0.6 }); d.food.visible = false; const foodMat = d.food.material.clone(); d.food.material = foodMat;
  const bitOn = (i, kind, k = 1) => { const f = d.food; d.h[i].a.hand.add(f); f.position.set(0, kind === 'soup' ? 0.008 : 0, -d.h[i].tip + 0.012); f.scale.set(k, kind === 'soup' ? 0.35 * k : 0.75 * k, k); foodMat.color.set(FOODC[kind] ?? 0xffffff); f.visible = true; };
  /** 手を、机のふちに軽くそえる */
  d.hands = (sec = 0.4) => Promise.all([0, 1].map(i => reach(d, i, edge(i), { sec, dir: [-d.h[i].s * 0.6, -0.1, 0.8], pole: null })));
  const unhold = i => { const h = d.h[i], o = h.tool; if (!o) return null; h.tool = null; h.kind = null; h.tip = 0; if (d.food.parent === h.a.hand) d.food.visible = false; return o; };
  const hold = (i, o, kind) => { unhold(i)?.removeFromParent(); const h = d.h[i], b = o.userData.span ??= box(o), k = 1.45; o.userData.home ??= { parent: o.parent, p: o.position.clone(), r: o.rotation.clone(), s: o.scale.x }; h.a.hand.add(o); o.visible = true; o.scale.setScalar(k); o.rotation.set(0, 0, 0); o.position.set(0, -(b.min.y + b.max.y) / 2 * k, 0.055 - b.max.z * k); h.tip = -(o.position.z + b.min.z * k); h.tool = o; h.kind = kind; };
  /** 机に置く。at＝人形の中の座標、dir＝先の向き */
  const lay = async (i, at, dir, sec = 0.4) => { const h = d.h[i], o = h.tool; if (!o) return; const n = new V3(dir[0], -0.35, dir[1]); await reach(d, i, tip(d, i, () => new V3(at[0], at[1] + 0.03, at[2]).addScaledVector(new V3(dir[0], 0, dir[1]).normalize(), 0.09), n), { sec, dir: n }); if (h.tool !== o) return; unhold(i); root.updateWorldMatrix(true, true); stage.attach(o); const p = root.localToWorld(new V3(...at)), k = o.userData.home?.s ?? 1, s0 = o.scale.x, p0 = o.position.clone(), q0 = o.quaternion.clone(), w = v3([dir[0], 0, dir[1]]).applyQuaternion(root.quaternion), q1 = new Q4().setFromEuler(new THREE.Euler(0, Math.atan2(-w.x, -w.z), 0)); emit('put', d, { kind: o.userData.kind }); await tween(0.12, e => { o.position.lerpVectors(p0, p, e); o.quaternion.slerpQuaternions(q0, q1, e); o.scale.setScalar(lerp(s0, k, e)); }); d.laid.push(o); };
  d.laid = [];
  /** 道具を手に取る（外側から）。use() だけなら手ぶら */
  d.use = async (...k) => {
    k = k.flat().filter(Boolean); const jobs = [];
    for (const i of [R, Lf]) { const want = k.find(x => HANDOF(x) === i), h = d.h[i]; if (h.kind === want && (want || !h.tool)) continue; const old = unhold(i); if (old) { old.removeFromParent(); }
      if (!want) { if (h.on) jobs.push(reach(d, i, edge(i), { sec: 0.3, dir: [-h.s * 0.6, -0.1, 0.8] })); continue; }
      jobs.push((async () => { const on = d.laid.find(o => o.userData.kind === want), o = on ?? d.things[want] ?? makeTool(want); const from = on || o.parent ? W(d, o, new V3(0, 0.07, 0)) : spot('plate', h.s * 0.27, 0.08, -0.06); await reach(d, i, from, { sec: 0.4, arc: 0.04, dir: [-h.s * 0.1, -0.25, 1] }); if (on) d.laid.splice(d.laid.indexOf(on), 1); hold(i, o, want); emit('take', d, { kind: want }); })()); }
    await Promise.all(jobs);
  };
  const back = o => { o.removeFromParent(); const h = o.userData.home; if (h?.parent) { h.parent.add(o); o.position.copy(h.p); o.rotation.copy(h.r); o.scale.setScalar(h.s); } };
  /** 皿や道具を下げてもらった後、置いた道具を消す */
  d.clearTools = () => { d.laid.splice(0).forEach(o => o.removeFromParent()); [R, Lf].forEach(i => unhold(i)?.removeFromParent()); };
  /** 途中：八の字 */
  d.rest8 = async () => { const p = d.at.plate; await Promise.all([lay(R, [p[0] - 0.075, p[1] + 0.022, p[2] - 0.055], [0.62, 0.78]), lay(Lf, [p[0] + 0.075, p[1] + 0.022, p[2] - 0.055], [-0.62, 0.78])]); await d.hands(0.3); };
  /** 終わり：そろえて、自分から見て4時の向き */
  d.finish = async () => { seg(); const p = d.at.plate; d.eye = root.localToWorld(new V3(...p)); await lay(Lf, [p[0] - 0.035, p[1] + 0.022, p[2] - 0.03], [0.55, 0.83]); await lay(R, [p[0] - 0.075, p[1] + 0.022, p[2] - 0.022], [0.55, 0.83]); await d.hands(0.35); d.eye = null; d.mood = 'happy'; await wait(0.5); d.mood = 'calm'; };
  const chew = (s = 1.5) => { d.gape = 0; d.chew = s; };
  const plateW = () => root.localToWorld(new V3(...d.at.plate));
  // 口もとへ運ぶ向き
  const UP = i => [-d.h[i].s * 0.5, 0.22, -0.84];
  const spoonOnce = async (kind, i, k = 1) => {
    const dn = [-d.h[i].s * 0.35, -0.5, 0.75], soup = kind === 'soup', S = k => 0.75 / k;
    d.eye = plateW(); d.set({ bow: 0.12 });
    await reach(d, i, tip(d, i, spot('plate', 0, 0.03, soup ? -0.07 : 0), dn), { sec: 0.42 * k, dir: dn }); // 手前から
    await reach(d, i, tip(d, i, spot('plate', 0, soup ? 0.015 : 0.02, soup ? 0.07 : 0.03), dn), { sec: 0.42 * k, dir: dn }); // 向こうへすくう
    bitOn(i, kind, soup ? 1.05 : 0.9); emit('scoop', d, { kind }); const lv = [-d.h[i].s * 0.4, -0.12, 0.7];
    await reach(d, i, tip(d, i, spot('plate', 0, 0.09, 0.05), lv), { sec: 0.3 * k, dir: lv }); await wait(0.16 * k); // しずくが切れるのを待つ
    d.set({ bow: 0.17 }); d.eye = null; d.set({ nod: 0.12 }); d.gape = 0.32;
    await reach(d, i, tip(d, i, mouth(d, 0, 0, 0.012), UP(i)), { sec: 0.55 * k, dir: UP(i), arc: 0.03 }); d.food.visible = false; emit('bite', d, { kind }); d.gape = 0.12; await wait(0.18); chew(soup ? 0.35 : 1.1);
    d.set({ nod: 0, bow: 0.05 }); await reach(d, i, tip(d, i, spot('plate', -0.0, 0.07, -0.02), dn), { sec: 0.45 * k, dir: dn });
  };
  /** 左から、ひと口ずつ切って食べる。u: 1（左のはし）→ −1（右のはし） */
  const cutOnce = async (kind, u, saw) => {
    const x = u * 0.075, fd = [-0.5, -0.6, 0.64], kd = [0.42, -0.5, 0.78], K = (z, y = 0.02) => tip(d, R, spot('plate', x - 0.03, y, z), kd);
    d.eye = plateW(); d.set({ bow: 0.13 });
    await Promise.all([reach(d, Lf, tip(d, Lf, spot('plate', x + 0.005, 0.03, 0), fd), { sec: 0.4, dir: fd }), reach(d, R, K(0.05, 0.035), { sec: 0.4, dir: kd })]);
    for (let i = 0; i < saw; i++) { await reach(d, R, K(-0.02), { sec: 0.2, ease: ease.lin }); await reach(d, R, K(0.05), { sec: 0.2, ease: ease.lin }); } emit('cut', d, { kind, u });
    await reach(d, R, K(0.02, 0.05), { sec: 0.18 }); bitOn(Lf, kind, 1.0); d.eye = null; d.set({ nod: 0.08, bow: 0.1 }); d.gape = 0.42;
    await reach(d, Lf, tip(d, Lf, mouth(d), UP(Lf)), { sec: 0.55, dir: UP(Lf), arc: 0.03 }); d.food.visible = false; emit('bite', d, { kind, u }); d.gape = 0.1; await wait(0.16); chew(1.7); d.set({ nod: 0, bow: 0.04 });
    await reach(d, Lf, tip(d, Lf, spot('plate', 0.07, 0.07, -0.03), fd), { sec: 0.45, dir: fd });
  };
  const breadOnce = async () => {
    d.bun ??= (() => { const g = group(null); part(g, G.sphere(0.05, 14), 0xd98f3e, { s: [1, 0.72, 1.1], line: 0.8 }); part(g, G.sphere(0.03, 10), 0xfff1cf, { p: [-0.03, 0.004, 0], s: [0.8, 0.8, 1], line: 0 }); return g; })();
    const L = d.h[Lf].a.hand, real = d.things.bread; d.eye = root.localToWorld(new V3(...d.at.bread)); d.set({ bow: far('bread') });
    await reach(d, Lf, spot('bread', 0, 0.1, -0.02), { sec: 0.45, dir: [0, -0.7, 0.7] }); if (real) real.visible = false; L.add(d.bun); d.bun.position.set(0, -0.02, -0.075); d.bun.visible = true; d.eye = plateW(); d.set({ bow: 0.1 });
    await Promise.all([reach(d, Lf, spot('plate', 0.1, 0.2, -0.06), { sec: 0.45, dir: [-0.8, 0, 0.55] }), reach(d, R, spot('plate', -0.085, 0.2, -0.06), { sec: 0.45, dir: [0.8, 0, 0.55] })]);
    for (let i = 0; i < 2; i++) { d.set({ twist: 0.03 }); await wait(0.08); d.set({ twist: -0.03 }); await wait(0.08); } d.set({ twist: 0 }); d.h[R].tip = 0.085; bitOn(R, 'bread', 1.5); emit('tear', d); // ちぎる
    await Promise.all([reach(d, Lf, spot('plate', 0.17, 0.17, -0.05), { sec: 0.2, dir: [-0.6, 0, 0.7] }), reach(d, R, spot('plate', -0.15, 0.21, -0.06), { sec: 0.2, dir: [0.6, 0, 0.7] })]); await wait(0.2);
    quiet(reach(d, Lf, spot('bread', 0, 0.1, -0.02), { sec: 0.5, dir: [0, -0.7, 0.7] }).then(() => { d.bun.visible = false; if (real) real.visible = true; })); d.eye = null; d.set({ nod: 0.05 }); d.gape = 0.38;
    await reach(d, R, tip(d, R, mouth(d), UP(R)), { sec: 0.5, dir: UP(R) }); d.food.visible = false; d.h[R].tip = 0; emit('bite', d, { kind: 'bread' }); chew(1.6); d.set({ nod: 0, bow: 0.03 }); await d.hands(0.45);
  };
  const shrimpOnce = async () => { d.eye = plateW(); d.set({ bow: 0.13 }); await Promise.all([reach(d, R, spot('plate', -0.07, 0.11, -0.02), { sec: 0.4, dir: [0.5, -0.6, 0.6] }), reach(d, Lf, spot('plate', 0.07, 0.11, -0.02), { sec: 0.4, dir: [-0.5, -0.6, 0.6] })]); d.h[R].tip = 0.085; bitOn(R, 'shrimp', 1.3); for (let i = 0; i < 3; i++) { await reach(d, Lf, spot('plate', 0.1, 0.14, 0), { sec: 0.16 }); await reach(d, Lf, spot('plate', 0.065, 0.11, -0.02), { sec: 0.16 }); } d.eye = null; d.gape = 0.42; await reach(d, R, tip(d, R, mouth(d), UP(R)), { sec: 0.5, dir: UP(R) }); d.food.visible = false; d.h[R].tip = 0; emit('bite', d, { kind: 'shrimp' }); chew(1.6); await d.hands(0.45); };
  /** sec 秒くらい、きれいに食べ続ける。ひと口ごとに 'bite' を知らせる */
  d.eat = async (kind = 'soup', sec = 6) => {
    if (kind === 'finger' || kind === 'fingers') return d.fingers(); const my = seg(), w = WAY[kind] ?? WAY.meat, t0 = clock; let n = 0; d.u = d.eatKind === kind ? d.u : 1; d.eatKind = kind; if (d.cup) await d.putGlass(); await d.use(...w.t); if (!w.t.length) await d.hands(0.3);
    while (my() && (n === 0 || clock - t0 < sec - 1.5)) {
      if (kind === 'bread') await breadOnce(); else if (kind === 'shrimp') await shrimpOnce(); else if (w.saw) { await cutOnce(kind, d.u, w.saw); d.u = d.u < -0.9 ? 0.6 : d.u - 0.3; } else await spoonOnce(kind, w.t.length && HANDOF(w.t[0]) === Lf ? Lf : R);
      if (!my()) return; n++; if (!w.t.includes('soupspoon')) await wait(rnd(0.6, 1.1)); // 飲みこむまで話さない
      if (n % 2 === 0) { d.eye = d.partner ?? null; d.mood = 'happy'; await wait(0.7); if (my()) d.mood = 'calm'; }
    }
    if (my()) { d.eye = d.partner ?? null; d.set({ bow: 0 }); }
  };
  // ---- ナプキン
  const cloth = () => d.cloth ??= (() => { const g = group(null); g.hang = part(g, G.round(0.42, 0.34, 0.012, 0.01), WHITE, { p: [0, -0.17, 0], line: 0.8 }); part(g.hang, G.box(0.38, 0.006, 0.014), GOLD, { p: [0, -0.145, 0], line: 0 }); g.fold = part(g, G.round(0.13, 0.12, 0.035, 0.02), WHITE, { line: 0.8 }); part(g.fold, G.box(0.11, 0.005, 0.037), GOLD, { p: [0, -0.04, 0], line: 0 }); return g; })();
  const lapP = [0.02, 0.36, 0.2];
  /** lap＝広げて二つ折りにして、ひざへ。wipe＝内側で口をおさえる。seat＝いすの上。table＝軽くたたんで机へ。none＝消す */
  d.napkin = (state = 'lap') => d.nq = (d.nq ?? Promise.resolve()).catch(() => {}).then(() => napkin(state));
  const napkin = async state => {
    if (['fan', 'flat', 'none'].includes(state)) { d.cloth?.removeFromParent(); d.lapped = d.held = false; if (d.things.napkin) d.things.napkin.visible = true; return; }
    if (state === 'loose' || state === 'neat') state = 'table'; if (state === 'lap' && d.lapped) return; seg(); const c = cloth(), L = d.h[Lf], real = d.things.napkin; 
    if (d.cup) await d.putGlass(); if (d.h[0].tool || d.h[1].tool) await d.rest8();
    const follow = () => onFrame(() => { const a = d.h[0].p, b = d.h[1].p; c.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 - 0.02, (a.z + b.z) / 2 + 0.06); c.scale.set(Math.max(0.25, Math.abs(a.x - b.x) / 0.42), 1 - (d.fold ?? 0) * 0.5, 1); });
    if (state === 'lap' || state === 'half') {
      if (!d.held) {
      d.eye = plateW(); await Promise.all([reach(d, R, spot('plate', -0.06, 0.12, -0.02), { sec: 0.45, dir: [0.4, -0.4, 0.8] }), reach(d, Lf, spot('plate', 0.06, 0.12, -0.02), { sec: 0.45, dir: [-0.4, -0.4, 0.8] })]); if (real) real.visible = false; emit('take', d, { kind: 'napkin' });
      root.add(c); c.hang.visible = true; c.fold.visible = false; c.rotation.set(0, 0, 0); const off = follow(); d.fold = 0;
      try {
        await Promise.all([reach(d, R, spot('plate', -0.21, 0.38, -0.14), { sec: 0.5 }), reach(d, Lf, spot('plate', 0.21, 0.38, -0.14), { sec: 0.5 })]); await wait(0.15); // 広げる
        await tween(0.45, k => { d.fold = k; }); await wait(0.15); // 二つ折り
      } finally { off(); } d.held = true; }
      if (state === 'half') return; d.held = false; const off = follow();
      try { await Promise.all([reach(d, R, [-0.17, 0.4, 0.24], { sec: 0.55 }), reach(d, Lf, [0.17, 0.4, 0.24], { sec: 0.55 })]); } finally { off(); } c.scale.set(0.9, 0.5, 1); c.rotation.x = -1.35; c.position.set(0, 0.33, 0.12); d.lapped = true; d.eye = d.partner ?? null; await d.hands(0.45);
    } else if (state === 'wipe') {
      await reach(d, Lf, lapP, { sec: 0.35 }); c.hang.visible = false; c.fold.visible = true; c.scale.setScalar(1); c.rotation.set(-PI / 2, 0, 0); c.position.set(0, 0.01, -0.09); L.a.hand.add(c); d.set({ nod: 0.1 }); d.eye = null;
      await reach(d, Lf, mouth(d, 0.03, -0.015, 0.125), { sec: 0.45, dir: [-0.2, 0.3, -1], up: [0, 1, 0.2] }); for (let i = 0; i < 2; i++) { await reach(d, Lf, mouth(d, 0.03 - i * 0.05, -0.015, 0.105), { sec: 0.16 }); await reach(d, Lf, mouth(d, 0.0 - i * 0.03, -0.015, 0.13), { sec: 0.16 }); } emit('wipe', d);
      d.set({ nod: 0 }); await reach(d, Lf, lapP, { sec: 0.4 }); root.add(c); c.fold.visible = false; c.hang.visible = true; c.scale.set(0.9, 0.5, 1); c.rotation.x = -1.35; c.position.set(0, 0.33, 0.12); d.eye = d.partner ?? null; await reach(d, Lf, edge(Lf), { sec: 0.35, dir: [-0.6, -0.1, 0.8] });
    } else {
      await reach(d, Lf, lapP, { sec: 0.35 }); c.hang.visible = false; c.fold.visible = true; c.scale.setScalar(1.25); c.rotation.set(-PI / 2, 0, 0.15); c.position.set(0, 0, -0.08); L.a.hand.add(c); d.lapped = false;
      const to = state === 'seat' ? [0.32, 0.3, 0.06] : [d.at.plate[0] + 0.3, d.at.plate[1] + 0.09, d.at.plate[2] - 0.1]; d.eye = root.localToWorld(new V3(...to)); if (state === 'table') await reach(d, Lf, [0.2, 0.75, 0.45], { sec: 0.4 }); await reach(d, Lf, to, { sec: 0.4, dir: [0, -0.2, 1] }); root.updateWorldMatrix(true, true); stage.attach(c); const p = c.position, y = state === 'seat' ? 0.5 : TY + 0.02; await tween(0.12, k => { p.y = lerp(p.y, y, k); }); d.eye = d.partner ?? null; await d.hands(0.35);
    }
  };
  // ---- 飲む
  const RIM = () => new V3(0, (d.cup?.userData.top ?? 0.16) - 0.095, -0.028), LEVEL = aimQ([0.25, 0, 1]);
  d.takeGlass = async (kind = 'wine') => { if (d.cup) return; const own = d.things[kind] ?? (d.o.lap ? dine()?.gglass?.[kind] : null), o = own?.parent ? own : ownGlass(kind); d.eye = root.localToWorld(new V3(...d.at[kind])); d.set({ bow: far(kind) }); await reach(d, R, own?.parent ? W(d, o, new V3(0, 0.1, -0.075)) : spot(kind, 0.0, 0.1, -0.075), { sec: 0.5, q: LEVEL, arc: 0.03 }); o.userData.home ??= { parent: o.parent, p: o.position.clone(), r: o.rotation.clone(), s: o.scale.x }; o.userData.top ??= Math.min(0.24, box(o).max.y); d.cup = o; d.cupKind = kind; if (o.parent) d.h[R].a.hand.attach(o); else { d.h[R].a.hand.add(o); o.scale.setScalar(1); o.position.set(0, -0.095, -0.062); } const a = o.position.clone(), z = o.quaternion.clone(), k0 = o.scale.x; d.set({ bow: 0.04 }); emit('take', d, { kind }); await tween(0.16, k => { o.position.lerpVectors(a, new V3(0, -0.095, -0.062), k); o.quaternion.slerpQuaternions(z, I4, k); o.scale.setScalar(lerp(k0, 1.05, k)); }); };
  const far = k => d.at[k][2] > 0.75 ? 0.42 : 0.08;
  d.putGlass = async () => { const o = d.cup; if (!o) return; d.set({ bow: far(d.cupKind) }); await reach(d, R, spot(d.cupKind, 0, 0.1, -0.075), { sec: 0.5, q: LEVEL }); d.set({ bow: 0 }); if (d.cup !== o) return; d.cup = null; root.updateWorldMatrix(true, true); if (o.userData.home?.parent) back(o); else o.removeFromParent(); emit('put', d, { kind: 'glass' }); await reach(d, R, edge(R), { sec: 0.35, dir: [0.6, -0.1, 0.8] }); };
  /** 口をふいてから、静かに飲む */
  d.drink = async (kind = 'wine', o = {}) => {
    const my = seg(); if (!d.cup && o.wipe !== false && d.lapped) { await d.napkin('wipe'); } else if (d.h[R].tool || d.h[Lf].tool) await d.rest8(); await d.takeGlass(kind); d.eye = null;
    const gone = () => { if (d.cup) return false; d.gape = 0; d.closed = false; d.set({ nod: 0, bow: 0 }); quiet(home(d, R)); return true; }; if (gone()) return false; // 飲む前や途中に、グラスが片づけられた
    const tilt = f => new Q4().setFromAxisAngle(X, -f).multiply(aimQ([0.12, 0, 1])), at = q => { const r = RIM().applyQuaternion(q); return () => mouth(d, 0, 0.01, 0.012)().sub(r); }; let q = tilt(0.25);
    await reach(d, R, at(q), { sec: 0.6, q }); if (gone()) return false; d.gape = 0.14; q = tilt(0.72); d.set({ nod: -0.12 }); await reach(d, R, at(q), { sec: 0.4, q }); if (gone()) return false; d.closed = true; emit('sip', d, { kind }); await wait(0.55); if (gone()) return false; d.closed = false; d.gape = 0; q = tilt(0.1); d.set({ nod: 0 }); await reach(d, R, at(q), { sec: 0.3, q }); d.eye = d.partner ?? null; d.mood = 'happy'; await d.putGlass(); if (d.mood === 'happy') d.mood = 'calm'; return my();
  };
  /** 乾杯：目の高さに上げて、目を合わせるだけ（当てない）。グラスは持ったまま。続けて drink() */
  d.toast = async (kind = 'champagne') => { seg(); if (d.h[R].tool || d.h[Lf].tool) await d.rest8(); await d.takeGlass(kind); d.eye = d.partner ?? null; d.mood = 'happy'; await reach(d, R, [-0.19, 0.93, 0.36], { sec: 0.6, q: aimQ([0.1, 0, 1]) }); emit('toast', d); await d.nod(1); await wait(0.7); await reach(d, R, [-0.17, 0.72, 0.38], { sec: 0.4 }); d.mood = 'calm'; };
  /** フィンガーボウル：片手ずつ、指先だけ。ナプキンでふく */
  d.fingers = async () => { seg(); await d.use(); for (const i of [R, Lf]) { d.eye = root.localToWorld(new V3(...d.at.bowl)); await reach(d, i, spot('bowl', 0, 0.16, -0.04), { sec: 0.45, dir: [0, -1, 0.3], arc: 0.03 }); for (let n = 0; n < 2; n++) { await reach(d, i, spot('bowl', 0, 0.12, -0.03), { sec: 0.18 }); await reach(d, i, spot('bowl', 0, 0.15, -0.04), { sec: 0.18 }); } emit('dip', d); await reach(d, i, [d.h[i].s * 0.1, 0.38, 0.22], { sec: 0.4 }); await wait(0.35); await reach(d, i, edge(i), { sec: 0.35, dir: [-d.h[i].s * 0.6, -0.1, 0.8] }); } d.eye = d.partner ?? null; };
}

// ================================================================ ミナトさん
export const SEAT = { guest: [0, 0.3, -6.85, 0], me: [0, 0.3, -5.15, PI] };
/** 女性のミナトさん：肩までの髪と、えりの開いたワンピース */
const ROSE = 0xa63d5a, LADY = { top: ROSE, bottom: ROSE, shoes: 0x5a1f30, hairColor: 0x4a2f26, scale: 0.89, lap: true, near: 1,
  hair: (h, c) => {
    part(h, G.dome(0.3, 24, 0.56), c, { p: [0, 0.04, -0.036], r: [-0.46, 0, 0] }); part(h, G.sphere(0.25, 18), c, { p: [0, -0.02, -0.105], s: [1.1, 1.16, 0.8] }); part(h, G.cap(0.15, 0.2, 14), c, { p: [0, -0.2, -0.15], s: [1.45, 1, 0.72] });
    for (const s of [-1, 1]) { part(h, G.cap(0.068, 0.25, 12), c, { p: [s * 0.243, -0.115, -0.01], r: [0.08, 0, s * -0.06], s: [0.8, 1, 1.15] }); part(h, G.sphere(0.07, 12), c, { p: [s * 0.236, -0.285, 0.035], s: [0.85, 0.8, 1.1] }); }
    part(h, G.sphere(0.17, 16), c, { p: [-0.085, 0.215, 0.118], s: [1.2, 0.42, 0.66], r: [0.12, 0, 0.36] }); part(h, G.sphere(0.1, 14), c, { p: [0.15, 0.2, 0.115], s: [1.05, 0.46, 0.7], r: [0.1, 0, -0.56] }); part(h, G.sphere(0.03, 10), GOLD, { p: [0.215, 0.115, 0.135], s: [1.3, 0.55, 0.6], r: [0, 0, -0.6], line: 0.6 });
  },
  dress: e => { const b = e.body;
    part(b, G.torus(0.115, 0.034, PI * 2, 18), 0xfaf3e3, { p: [0, 0.56, 0.012], r: [PI / 2, 0, 0], line: 0.7 }); for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; part(b, G.sphere(0.024, 10), 0xfffbf2, { p: [Math.sin(a) * 0.155, 0.505 - Math.cos(a) * 0.085, 0.135 + Math.cos(a) * 0.085], line: 0.6 }); }
    for (const s of [-1, 1]) for (const [x, y, r] of [[0.188, 0.112, 0.95], [0.203, 0.082, 1.25]]) part(e.head, G.cap(0.0085, 0.032, 6), 0x2a1a16, { p: [s * x, y, 0.2], r: [0, s * 0.5, s * -r], line: 0 });
    part(b, G.cyl(0.235, 0.24, 0.05, 20), 0x7d2740, { p: [0, 0.165, 0.008], s: [1, 1, 0.86], line: 0.6 }); part(b, G.cyl(0.235, 0.37, 0.36, 22), ROSE, { p: [0, -0.04, 0.0], s: [1, 1, 0.9], line: 0.9 });
    for (const s of [-1, 1]) { part(e.head, G.sphere(0.036, 10), 0xf08f86, { p: [s * 0.165, -0.06, 0.2], s: [1, 0.55, 0.4], line: 0 }); part(e.head, G.sphere(0.02, 10), GOLD, { p: [s * 0.262, -0.075, 0.035], line: 0.5 }); part(e.arms[(s + 1) / 2].el, G.torus(0.058, 0.009, PI * 2, 14), GOLD, { p: [0, -0.2, 0], r: [PI / 2, 0, 0], line: 0.4 }); } } };
/** who＝'m' 男性 | 'f' 女性 */
function makeGuest(who = 'm') {
  const NAVY = 0x3d5a80, d = person(who === 'f' ? LADY : { top: NAVY, bottom: 0x2c3850, shoes: 0x3b2a22, hairColor: 0x4a3a34, scale: 0.92, lap: true, near: 1,
    hair: (h, c) => { part(h, G.dome(0.297, 24, 0.56), c, { p: [0, 0.04, -0.036], r: [-0.44, 0, 0] }); part(h, G.sphere(0.245, 18), c, { p: [0, 0.0, -0.1], s: [1.08, 1.02, 0.78] }); for (const s of [-1, 1]) part(h, G.sphere(0.1, 14), c, { p: [s * 0.238, 0.03, -0.035], s: [0.62, 1.35, 1.15] }); part(h, G.sphere(0.16, 16), c, { p: [0.075, 0.225, 0.115], s: [1.25, 0.46, 0.72], r: [0.1, 0, -0.32] }); part(h, G.sphere(0.1, 14), c, { p: [-0.135, 0.215, 0.115], s: [1.0, 0.5, 0.75], r: [0.1, 0, 0.5] }); },
    dress: e => { const b = e.body; part(b, G.round(0.17, 0.36, 0.05, 0.05), 0xfaf3e3, { p: [0, 0.35, 0.213], r: [-0.13, 0, 0], line: 0.6 }); part(b, G.torus(0.1, 0.036, PI * 2, 18), 0xfaf3e3, { p: [0, 0.575, 0.012], r: [PI / 2, 0, 0], line: 0.7 }); for (const s of [-1, 1]) { part(b, G.box(0.085, 0.34, 0.026), 0x33496a, { p: [s * 0.118, 0.36, 0.188], r: [-0.14, s * 0.32, s * -0.22], line: 0.7 }); part(e.head, G.sphere(0.034, 10), 0xf2a48c, { p: [s * 0.165, -0.06, 0.2], s: [1, 0.55, 0.4], line: 0 }); part(e.arms[(s + 1) / 2].el, G.torus(0.062, 0.016, PI * 2, 14), 0xfaf3e3, { p: [0, -0.215, 0], r: [PI / 2, 0, 0], line: 0.6 }); } part(b, G.sphere(0.022, 10), GOLD, { p: [0.135, 0.44, 0.205], line: 0.6 }); part(b, G.torus(0.03, 0.006, PI * 2, 14), GOLD, { p: [0.135, 0.44, 0.198], line: 0.4 }); } });
  diner(d); d.at = { plate: [0, 0.485, 0.7], bread: [0.326, 0.485, 0.79], water: [-0.185, 0.48, 0.87], wine: [-0.266, 0.48, 0.837], champagne: [-0.342, 0.48, 0.783], bowl: [0.2, 0.48, 0.8] }; dine(); // dine.js の並べ方に合わせる
  const standHip = d.hip, sitHip = 0.2;
  const shape = k => { d.hipY = lerp(standHip, sitHip, k); d.o.sit = k > 0.5; const a = clamp(k * 1.6, 0, 1); for (const l of d.legs) l.scale.setScalar(Math.max(1e-4, 1 - clamp((k - 0.35) / 0.5, 0, 1))); d.lap.scale.setScalar(Math.max(1e-4, clamp((k - 0.3) / 0.5, 0, 1))); d.set({ lk: -a * 1.35, rk: -a * 1.35 }, true); };
  d.seated = false;
  /** いすに座る（いすは店の人が引いて、押してくれる） */
  d.sit = async (snap = false, at = SEAT.guest) => {
    const r = d.root, [x, y, z, ry] = at, there = Math.hypot(r.position.x - x, r.position.z - z) < 0.06; if (d.seated && there) return; d.seated = true; if (snap === true || there && r.position.y > 0.2) { shape(1); d.put(x, z, ry, y); d.relax(); d.set({ lk: 0, rk: 0, bow: 0 }, true); Object.assign(d.cur, d.pose); quiet(d.hands(0.01)); return; }
    await d.turn(ry); const f = v3([Math.sin(ry), 0, Math.cos(ry)]), pre = [x - f.x * 0.42, z - f.z * 0.42], p0 = r.position.clone(); const off = Math.hypot(pre[0] - p0.x, pre[1] - p0.z); if (off > 0.05) await tween(0.25 + off * 0.7, k => { r.position.set(lerp(p0.x, pre[0], k), 0, lerp(p0.z, pre[1], k)); const s = Math.sin(k * PI * 2) * 0.22; d.set({ lk: s, rk: -s }, true); });
    d.eye = null; d.set({ bow: 0.34, nod: 0.1 }); await tween(0.75, k => { shape(k); r.position.set(lerp(pre[0], x, k), y * k, lerp(pre[1], z, k)); if (k > 0.55) d.set({ bow: 0, nod: 0 }); }); d.set({ lk: 0, rk: 0 }, true); d.relax(); emit('sit', d); await d.hands(0.5);
  };
  /** いすの左から立つ */
  d.stand = async (step = true) => {
    const r = d.root, ry = r.rotation.y, p = r.position.clone(), f = v3([Math.sin(ry), 0, Math.cos(ry)]), l = v3([Math.cos(ry), 0, -Math.sin(ry)]), y = p.y; d.seg(); if (d.cup) await d.putGlass(); quiet(free(d, 0.4)); d.set({ bow: 0.36 }); await wait(0.2); emit('stand', d);
    await tween(0.8, k => { shape(1 - k); r.position.set(p.x - f.x * 0.42 * k, y * (1 - k), p.z - f.z * 0.42 * k); if (k > 0.5) d.set({ bow: 0 }); }); d.seated = false; d.set({ lk: 0, rk: 0 }, true); d.relax(); if (step) { const q = r.position.clone(); await tween(0.7, k => { r.position.set(q.x + l.x * 0.66 * k, 0, q.z + l.z * 0.66 * k); const s = Math.sin(k * PI * 2) * 0.14; d.set({ lk: s, rk: -s }, true); }); d.set({ lk: 0, rk: 0 }); }
  };
  const walk0 = d.walk; d.walk = async (...a) => { if (d.seated) await d.stand(); return walk0(...a); };
  d.rest = d.rest8; // 食器を八の字に置く（姿勢をもどすのは relax）
  return d;
}

// ================================================================ 店の人
const slick = (h, c) => { part(h, G.dome(0.29, 24, 0.55), c, { p: [0, 0.035, -0.035], r: [-0.55, 0, 0] }); part(h, G.sphere(0.245, 18), c, { p: [0, 0.0, -0.1], s: [1.05, 1, 0.8] }); };
const tie = (b, c, k = 1) => { for (const s of [-1, 1]) part(b, G.cone(0.05 * k, 0.09 * k, 4), c, { p: [s * 0.05 * k, 0.535, 0.2], r: [0, 0, s * PI / 2], s: [1, 1, 0.6], line: 0.7 }); part(b, G.sphere(0.023 * k, 10), c, { p: [0, 0.535, 0.215], line: 0.6 }); };
const front = (b, c, w = 0.17) => { part(b, G.round(w, 0.38, 0.03, 0.04), 0xffffff, { p: [0, 0.32, 0.205], r: [-0.13, 0, 0], line: 0.6 }); for (const s of [-1, 1]) part(b, G.box(0.075, 0.31, 0.025), c, { p: [s * 0.107, 0.36, 0.19], r: [-0.14, s * 0.3, s * -0.25], line: 0.6 }); };
const cuffs = (e, c = 0xffffff) => { for (const a of e.arms) part(a.el, G.torus(0.063, 0.017, PI * 2, 14), c, { p: [0, -0.21, 0], r: [PI / 2, 0, 0], line: 0.6 }); };
const apron = (e, c, len = 0.5) => { part(e.body, G.cyl(0.303, 0.315, len, 22), c, { p: [0, 0.16 - len / 2, 0.006], s: [1, 1, 0.86], line: 0.8 }); part(e.body, G.torus(0.297, 0.016, PI * 2, 22), c, { p: [0, 0.165, 0.004], r: [PI / 2, 0, 0], s: [1, 0.85, 1], line: 0.6 }); };
function crew(d) {
  const { root } = d;
  const spotOf = (seat, side) => SPOT[seat][side] ?? SPOT[seat].right, seatOf = p => p.z > -6 ? 'me' : 'guest';
  const PLATES = [[0, 0.76, -5.7], [0, 0.76, -6.3]], near = L => { const p = root.position; return L.map(q => v3(q)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; };
  /** 店の人は、遠く（1.8m より先）へは 1.3 倍の早足で行く。歩はばものびる（足の速さは walk が v に合わせる）。o.slow＝いつもの速さ */
  d.go = async (x, z, speed = 1.2, o) => { const p = route([root.position.x, root.position.z], [x, z]); let l = 0, a = [root.position.x, root.position.z]; for (const q of p) { l += Math.hypot(q[0] - a[0], q[1] - a[1]); a = q; } await d.walk(p, l > 1.8 && !o?.slow ? speed * 1.75 : speed * 1.15, o); };
  /** 席の横へ行く */
  d.goSeat = async (seat = 'me', side = 'right', speed = 1.2, to) => { const s = spotOf(seat, side); await d.go(...s, speed); await d.face(...(to ? [to.x, to.z] : [0, SPOT[seat].right[1]])); };
  /** 皿を、席の横から静かに置く。obj を持っていなければ、その場で手に持つ */
  d.serve = async (obj, toPos, side = 'right', o = {}) => {
    if (side === 'me' || side === 'guest') { o = { seat: side, ...o }; side = 'right'; }
    const to = v3(toPos ?? near(PLATES));
    if (!obj) { // もう横に来ている時：その場で、かがんで置く
      const l = d.last?.o; d.last = null; d.eye = to; await d.turn(Math.atan2(to.x - root.position.x, to.z - root.position.z), 0.2); d.mood = 'happy'; d.set({ bow: 0.34 });
      if (l) { l.visible = true; const par = l.parent ?? stage; if (!l.parent) par.add(l); const a = l.position.clone(), e = par.worldToLocal(to.clone()); for (const i of [0, 1]) quiet(reach(d, i, W(d, l, new V3(d.h[i].s * 0.13, 0, -0.03)), { sec: 0.15, dir: [-d.h[i].s * 0.8, 0, 0.6] })); await tween(0.8, k => { l.position.lerpVectors(a, e, k); l.position.y += Math.sin(k * PI) * 0.06; }); l.removeFromParent(); }
      else await reach(d, root.worldToLocal(to.clone()).x < 0 ? 0 : 1, W(d, to, new V3(0, 0.08, -0.12)), { sec: 0.6, dir: [0, -0.3, 1] });
      emit('plate', d); d.set({ bow: 0 }); d.eye = null; d.mood = 'calm'; quiet(free(d, 0.4)); await wait(0.3); return null;
    } if (!d.load.some(e => e.obj === obj)) await d.carry(obj, o.how ?? 'both', { r: o.r, sec: 0.01 }); await d.goSeat(o.seat ?? seatOf(to), side, o.speed ?? 1.15, to); d.eye = to;
    const e = d.load.find(x => x.obj === obj); if (!e) return obj; e.gone = true; root.updateWorldMatrix(true, true); (o.parent ?? stage).attach(obj); const par = obj.parent, end = par.worldToLocal(to.clone()), a = obj.position.clone(), q = obj.quaternion.clone(), z = o.q ?? new Q4().setFromEuler(new THREE.Euler(0, o.ry ?? 0, 0));
    d.set({ bow: 0.36 }); d.mood = 'happy'; await tween(0.85, k => { obj.position.lerpVectors(a, end, k); obj.position.y += Math.sin(k * PI) * 0.07; obj.quaternion.slerpQuaternions(q, z, k); }); emit('plate', d, { obj }); d.load.splice(d.load.indexOf(e), 1); d.set({ bow: 0.1 }); await Promise.all(e.hands.filter(i => !d.load.some(x => x.hands.includes(i))).map(i => release(d, i, 0.4))); d.set({ bow: 0 }); d.eye = null; d.mood = 'calm'; return obj;
  };
  /** 皿を下げる。何枚でも（はじめの2枚は左右の手、あとは重ねる） */
  d.clear = async (objs = [], side = 'right', o = {}) => {
    objs = [objs].flat().filter(Boolean); const seat = o.seat ?? (objs[0] ? seatOf(v3(objs[0])) : 'me'); if (!objs.length) { // その場で、2人分をさっと下げる
      const to = near(PLATES); d.eye = to; await d.turn(Math.atan2(to.x - root.position.x, to.z - root.position.z), 0.2); d.set({ bow: 0.36 }); await Promise.all([0, 1].map(i => reach(d, i, W(d, to, new V3(d.h[i].s * 0.13, 0.05, -0.08)), { sec: 0.5, dir: [-d.h[i].s * 0.5, -0.3, 1] }))); emit('plate', d); crew.guest?.clearTools?.(); await wait(0.1); d.set({ bow: 0 }); d.eye = null; await Promise.all([0, 1].map(i => reach(d, i, [d.h[i].s * 0.17, 1.0, 0.42], { sec: 0.45 }))); quiet(wait(0.4).then(() => d.load.length ? 0 : free(d, 0.4))); return [];
    }
    await d.goSeat(seat, side, o.speed ?? 1.15);
    const guests = objs.some(o => v3(o).z < -6); // ミナトさんの皿なら、置いた食器もいっしょに
    for (const [n, obj] of objs.entries()) { const p = v3(obj), i = n % 2; d.eye = p; d.set({ bow: 0.5 }); await reach(d, i, W(d, obj, new V3(d.h[i].s * 0.08, 0.05, -0.1)), { sec: 0.5, dir: [0, -0.3, 1] }); emit('plate', d, { obj }); d.set({ bow: 0.05 }); await d.carry(obj, i ? 'left' : 'right', { sec: 0.55, p: n > 1 ? [i ? 0.31 : -0.31, 1.04 + 0.03 * (n >> 1), 0.36] : undefined }); } if (guests) crew.guest?.clearTools?.(); d.eye = null; d.set({ bow: 0 }); return objs;
  };
  /** びんを持つ */
  d.takeBottle = (b, kind = 'wine') => { if (!b) try { b = T?.wineBottle?.(kind); } catch { /* 古い版 */ } b ??= bottle(null, null, kind); d.bot = b; b.scale.setScalar(1); root.add(b); b.position.set(-0.24, 0.92, 0.34); b.rotation.set(0, 0, 0); d.load.push({ obj: b, how: 'right', hands: [0], r: 0.05 }); quiet(reach(d, 0, W(d, b, new V3(-0.045, 0.07, -0.05)), { sec: 0.35, dir: [0.3, 0, 1] })); quiet(reach(d, 1, W(d, b, new V3(0.05, 0.0, -0.03)), { sec: 0.35, dir: [-0.5, 0, 1] })); return b; };
  /** グラスに注ぐ。glass＝Object3D か場所。o: {level, side, seat, bottle, sec, onPour(k)} */
  d.pour = async (glass, o = {}) => {
    const g = v3(glass ?? near([[0.32, TY, -5.86], [-0.3, TY, -6.12]])); if (!d.bot) { d.takeBottle(o.bottle, o.kind); await wait(0.15); } if (glass || o.seat) await d.goSeat(o.seat ?? seatOf(g), o.side ?? 'right', 1.15, g); else await d.face(g.x, g.z); const b = d.bot, e = d.load.find(x => x.obj === b); d.eye = g; d.set({ bow: 0.32 }); quiet(release(d, 1, 0.3));
    root.updateWorldMatrix(true, true); const top = b.pourAt ? b.worldToLocal(b.pourAt.getWorldPosition(new V3())) : new V3(0, 0.365, 0), m = root.worldToLocal(g.clone().add(new V3(0, 0.245, 0))), hz = new V3(m.x - b.position.x, 0, m.z - b.position.z).normalize(), up = f => hz.clone().multiplyScalar(Math.sin(f)).add(new V3(0, Math.cos(f), 0)), Qf = f => new Q4().setFromUnitVectors(new V3(0, 1, 0), up(f)), Pf = q => m.clone().addScaledVector(hz, -0.012).sub(top.clone().applyQuaternion(q)), p0 = b.position.clone();
    quiet(reach(d, 0, () => b.position.clone().add(new V3(0, 0.1, 0).applyQuaternion(b.quaternion)).add(new V3(0, -0.05, -0.03)), { sec: 0.4, dir: [0.2, -0.1, 1] })); let q1 = Qf(1.25); await tween(0.7, k => { b.quaternion.slerpQuaternions(I4, q1, k); b.position.lerpVectors(p0, Pf(q1), k); });
    const q2 = Qf(1.86), fl = part(stage, G.cyl(0.0045, 0.003, 1, 8), o.color ?? (o.kind === 'water' ? 0xbfe4f5 : o.kind === 'champagne' ? 0xf3d98a : 0xa3203c), { line: 0 }); fl.visible = false; const sec = o.sec ?? 1.5;
    try { await tween(0.4, k => { b.quaternion.slerpQuaternions(q1, q2, k); b.position.copy(Pf(b.quaternion)); }); emit('pour', d, { sec }); glass?.setLevel?.(o.level ?? 0.4, sec); fl.visible = true; const hi = g.y + 0.235; await tween(sec, k => { const lo = g.y + 0.1 + 0.03 * k; fl.scale.set(1, hi - lo, 1); fl.position.set(g.x, (hi + lo) / 2, g.z); o.onPour?.(k); }, ease.lin); fl.visible = false; await tween(0.35, k => { b.quaternion.slerpQuaternions(q2, q1, k).multiply(new Q4().setFromAxisAngle(new V3(0, 1, 0), k * 1.2)); b.position.copy(Pf(b.quaternion)); }); } finally { fl.removeFromParent(); }
    const q3 = b.quaternion.clone(), p3 = b.position.clone(); d.set({ bow: 0 }); await tween(0.55, k => { b.quaternion.slerpQuaternions(q3, I4, k); b.position.lerpVectors(p3, p0, k); }); quiet(reach(d, 0, W(d, b, new V3(-0.045, 0.07, -0.05)), { sec: 0.3, dir: [0.3, 0, 1] })); quiet(reach(d, 1, W(d, b, new V3(0.05, 0.0, -0.03)), { sec: 0.3, dir: [-0.5, 0, 1] })); d.eye = null; void e; return b;
  };
  d.dropBottle = () => { const b = d.bot; if (!b) return null; if (d.load.some(x => x.obj === b)) d.drop(b); quiet(free(d)); d.bot = null; b.removeFromParent(); return b; };
  /** いすを引く。who: me / guest。move(k)＝いすを動かす関数（buildRest の set('chairMe', k)） */
  const chairWork = async (who, move, a, b) => { const s = who === 'guest' ? -1 : 1, z0 = who === 'guest' ? -6.85 : -5.15, X0 = 0, zz = k => z0 + s * (0.62 + 0.5 * k); await d.go(X0, zz(a) + s * 0.12, 1.1); await d.turn(s > 0 ? PI : 0); const hold = k => [0, 1].map(i => () => d.root.worldToLocal(new V3((s > 0 ? -1 : 1) * d.h[i].s * 0.19, 1.0, z0 + s * (0.27 + 0.5 * k)))); let K = a; d.set({ bow: 0.18 }); d.root.position.z = zz(a); await Promise.all([0, 1].map(i => reach(d, i, () => hold(K)[i](), { sec: 0.4, dir: [0, -0.3, 1] }))); emit('chair', d, { who }); await tween(0.95, k => { K = lerp(a, b, k); root.position.z = zz(K); move?.(K); const w = Math.sin(k * PI * 2) * 0.2; d.set({ lk: w, rk: -w }, true); }); d.set({ lk: 0, rk: 0, bow: 0.08 }); };
  d.pullChair = async (who = 'me', move) => { await chairWork(who, move, 0, 1); d.mood = 'happy'; await wait(0.2); };
  /** 座る人に合わせて、いすを押す。pull のあとに */
  d.pushChair = async (who = 'me', move) => { await chairWork(who, move, 1, 0); d.set({ bow: 0 }); await free(d, 0.35); d.mood = 'calm'; };
  /** 落ちた物を拾い、新しい物を机へ。from＝落ちた物（か場所）、fresh＝新しい物、to＝置く場所 */
  d.pickUp = async (from, fresh, to, o = {}) => {
    const p = v3(from ?? [0.6, 0, -4.9]), a = Math.atan2(root.position.x - p.x, root.position.z - p.z), sx = p.x >= 0 ? 1 : -1; await d.go(p.x + sx * 0.5, p.z + 0.12, 1.3); await d.face(p.x, p.z); d.eye = p;
    await tween(0.5, k => { d.dip = 0.26 * k; d.set({ bow: 0.95 * k, lk: -0.92 * k, rk: 0.92 * k }, true); }); await reach(d, 0, W(d, p, new V3(-0.04, 0.09, -0.04)), { sec: 0.3, dir: [0.2, -1, 0.4] }); emit('take', d, { kind: 'dropped' }); const ob = from?.isObject3D ? from : null; if (ob) d.h[0].a.hand.attach(ob); quiet(reach(d, 0, [-0.26, 0.85, 0.3], { sec: 0.6, dir: [0, 0, 1] }));
    await tween(0.5, k => { d.dip = 0.26 * (1 - k); d.set({ bow: 0.95 * (1 - k), lk: -0.92 * (1 - k), rk: 0.92 * (1 - k) }, true); }); d.eye = null; d.mood = 'happy'; await d.nod(1); if (o.keep) return ob; ob?.removeFromParent();
    if (fresh) { await reach(d, 0, [-0.14, 0.75, 0.2], { sec: 0.25 }); await release(d, 0, 0.2); await d.carry(fresh, 'right', { sec: 0.01, r: 0.03 }); await wait(0.15); await d.serve(fresh, to ?? [0.3, TY + 0.005, -5.45], o.side ?? 'right', { ry: o.ry }); } else await release(d, 0); d.mood = 'calm'; return ob;
  };
  // ---- コート
  const coatShape = (c = 0xc9a15e) => { const g = group(null); part(g, G.round(0.4, 0.56, 0.1, 0.09), c, { p: [0, -0.24, 0] }); for (const s of [-1, 1]) part(g, G.cap(0.06, 0.36, 8), c, { p: [s * 0.21, -0.23, 0.01], r: [0, 0, s * 0.12] }); part(g, G.torus(0.09, 0.028, PI, 12), 0x8a6a38, { p: [0, 0.03, 0.02], r: [0.3, 0, PI], line: 0.7 }); for (let i = 0; i < 3; i++) part(g, G.sphere(0.014, 8), INK, { p: [0.02, -0.12 - i * 0.12, 0.055], line: 0 }); return g; };
  /** コートをあずかって、奥にかける。coat＝コート（なければ作る）、slot＝かける場所 */
  d.takeCoat = async (coat, slot) => { const c = coat ?? coatShape(); d.mood = 'happy'; d.set({ bow: 0.2 }); quiet(reach(d, 0, [-0.17, 1.02, 0.45], { sec: 0.4, dir: [0.2, 0, 1] })); await reach(d, 1, [0.17, 1.02, 0.45], { sec: 0.4, dir: [-0.2, 0, 1] }); if (!c.parent) { root.add(c); c.position.set(0, 1.05, 0.85); } emit('coat', d); await d.carry(c, 'both', { r: 0.17, sec: 0.5, p: [0, 1.06, 0.42] }); d.set({ bow: 0 }); await d.nod(1); const ry = root.rotation.y; await d.turn(ry + PI); if (slot) { root.updateWorldMatrix(true, true); d.drop(c, slot); await tween(0.4, (a => k => c.position.lerpVectors(a, new V3(), k))(c.position.clone())); c.rotation.set(0, 0, 0); } else { d.drop(c); c.removeFromParent(); } await wait(0.3); await d.turn(ry); d.mood = 'calm'; d.coat = c; return c; };
  /** コートを取ってきて、広げて差し出す。そのまま持って待つ。受け取られたら drop(coat) */
  d.giveCoat = async (coat) => { const c = coat ?? d.coat ?? coatShape(), ry = root.rotation.y; await d.turn(ry + PI); await wait(0.3); if (!c.parent) { root.add(c); c.position.set(0, 1.1, 0.5); } emit('coat', d); await d.carry(c, 'both', { r: 0.2, sec: 0.4, p: [0, 1.08, 0.4] }); await d.turn(ry); d.mood = 'happy'; d.set({ bow: 0.15 }); const a = c.position.clone(); await tween(0.4, k => { c.position.set(a.x, a.y + 0.05 * k, a.z + 0.12 * k); }); return c; };
  return d;
}
const makeMaitre = () => crew(person({ top: 0x23232e, bottom: 0x23232e, shoes: 0x111116, glove: 0xffffff, hairColor: 0x3a2a24, scale: 1.04, brow: 1.1, hair: (h, c) => { slick(h, c); part(h, G.sphere(0.13, 14), c, { p: [0.05, 0.245, 0.09], s: [1.35, 0.42, 1.0], r: [0.2, 0, -0.18] }); }, dress: e => { front(e.body, 0x15151d, 0.19); tie(e.body, 0xffffff, 1.1); cuffs(e); for (const s of [-1, 1]) part(e.body, G.cone(0.11, 0.44, 4), 0x23232e, { p: [s * 0.1, -0.08, -0.17], r: [PI + 0.12, 0, 0], s: [1, 1, 0.4] }); part(e.body, G.round(0.055, 0.02, 0.012, 0.006), GOLD, { p: [0.155, 0.4, 0.2], r: [-0.1, 0.35, 0], line: 0.5 }); for (const y of [0.36, 0.26]) part(e.body, G.sphere(0.011, 8), GOLD, { p: [0, y, 0.228], line: 0 }); } }));
const makeSomm = () => crew(person({ top: 0x5c1a34, bottom: 0x25202c, shoes: 0x111116, hairColor: 0x8e8798, browColor: 0x6f687c, scale: 1.0, hair: (h, c) => { slick(h, c); for (const [x, y, z, k] of [[0.02, 0.3, 0.08, 0.12], [0.13, 0.31, 0.05, 0.1], [-0.11, 0.28, 0.07, 0.1]]) part(h, G.sphere(k, 14), c, { p: [x, y - 0.03, z], s: [1.2, 0.7, 1] }); }, dress: e => { front(e.body, 0x441026); tie(e.body, 0x1d1420); cuffs(e); apron(e, 0x2a2430, 0.52); part(e.body, G.torus(0.125, 0.01, PI, 16), 0xc6ced6, { p: [0, 0.42, 0.2], r: [-0.2, 0, PI], line: 0.5 }); part(e.body, G.cyl(0.042, 0.034, 0.018, 14), 0xdde3ea, { p: [0, 0.28, 0.243], r: [PI / 2 - 0.1, 0, 0], line: 0.7 }); for (const [x, y] of [[0, 0], [-0.018, 0.017], [0.018, 0.017], [0, 0.028]]) part(e.body, G.sphere(0.013, 8), GOLD, { p: [0.13 + x, 0.42 + y, 0.21], line: 0.4 }); } }));
const makeWaiter = () => crew(person({ top: 0xfffdf6, bottom: 0x2a2a34, shoes: 0x111116, glove: 0xffffff, hairColor: 0x7a4a2c, scale: 0.99, hair: (h, c) => { part(h, G.dome(0.294, 24, 0.54), c, { p: [0, 0.042, -0.036], r: [-0.46, 0, 0] }); part(h, G.sphere(0.24, 16), c, { p: [0, 0.02, -0.1], s: [1.07, 0.95, 0.8] }); part(h, G.sphere(0.13, 14), c, { p: [-0.06, 0.235, 0.12], s: [1.35, 0.5, 0.8], r: [0, 0, 0.25] }); }, dress: e => { const VEST = 0x24404a; part(e.body, G.lathe([[0.302, 0.12], [0.296, 0.2], [0.279, 0.34], [0.226, 0.5]], 18), VEST, { s: [1, 1, 0.83], line: 0.8 }); part(e.body, G.cone(0.1, 0.24, 3), 0xffffff, { p: [0, 0.455, 0.215], r: [PI - 0.32, 0, 0], s: [1, 1, 0.3], line: 0.5 }); tie(e.body, 0x17151c); apron(e, 0xfffdf6, 0.52); for (const y of [0.3, 0.22]) part(e.body, G.sphere(0.012, 8), GOLD, { p: [0, y, 0.243], line: 0 }); } }));
const makeCloak = () => crew(person({ top: 0x2f5a4a, bottom: 0x24382f, shoes: 0x1a1410, glove: 0xffffff, hairColor: 0x2b211c, scale: 0.97, hair: (h, c) => { P.hair.bob(h, c); part(h, G.cyl(0.15, 0.155, 0.085, 20), 0x2f5a4a, { p: [0.05, 0.325, 0.0], r: [0.05, 0, -0.16] }); part(h, G.torus(0.154, 0.012, PI * 2, 20), GOLD, { p: [0.045, 0.29, 0.0], r: [PI / 2 + 0.05, 0.16, 0], line: 0.5 }); }, dress: e => { cuffs(e, GOLD); part(e.body, G.torus(0.1, 0.03, PI * 2, 16), 0x24463a, { p: [0, 0.565, 0.01], r: [PI / 2, 0, 0], line: 0.7 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) part(e.body, G.sphere(0.017, 8), GOLD, { p: [s * 0.075, 0.44 - i * 0.1, 0.19 + i * 0.022], line: 0.5 }); } }));

// ================================================================ となりの客
const LOOKS = [
  { top: 0x2b4068, bottom: 0x232c44, hairColor: 0xe9e6df, browColor: 0xd5d1c6, scale: 0.92, hair: (h, c) => slick(h, c), dress: e => { front(e.body, 0x1f3050); tie(e.body, 0x8a2740); } },
  { top: 0x7c57a8, bottom: 0x4d3480, hairColor: 0xc9b9a0, browColor: 0xa99a84, scale: 0.88, hair: P.hair.perm, dress: e => { for (let i = 0; i < 9; i++) { const a = -1.1 + i * 0.275; part(e.body, G.sphere(0.022, 8), 0xffffff, { p: [Math.sin(a) * 0.15, 0.5 - Math.cos(a) * 0.07, 0.14 + Math.cos(a) * 0.075], line: 0.6 }); } } },
  { top: 0x2f7a72, bottom: 0x2c4a48, hairColor: 0x2b211c, scale: 0.9, hair: P.hair.bob, dress: e => { part(e.body, G.torus(0.11, 0.04, PI * 2, 16), 0xf0c9b0, { p: [0, 0.55, 0.02], r: [PI / 2 - 0.2, 0, 0], line: 0.8 }); part(e.body, G.sphere(0.05, 10), 0xf0c9b0, { p: [0.08, 0.5, 0.17], s: [1.3, 0.8, 0.6], line: 0.7 }); } },
  { top: 0x4a4a55, bottom: 0x33333d, hairColor: 0x6b4632, scale: 0.94, glasses: 0x3a2a22, hair: P.hair.short, dress: e => { front(e.body, 0x3a3a45); tie(e.body, 0x3a62c4); } },
  // マナーがあやしい人：ナプキンを首にかけ、スープをすする。まねすると損をする
  { bad: true, top: 0xe0c48a, bottom: 0xa88a54, hairColor: 0xb5521f, scale: 0.95, brow: 1.6, hair: (h, c) => { slick(h, c); for (let i = 0; i < 5; i++) part(h, G.sphere(0.09, 14), c, { p: [-0.17 + i * 0.085, 0.25 + Math.sin(i / 4 * PI) * 0.06, 0.1], s: [0.75, 0.75, 1.4], r: [0.35, 0, 0], line: 0.8 }); }, dress: e => { front(e.body, 0xcbae74); const b = part(e.body, G.round(0.3, 0.36, 0.02, 0.03), 0xffffff, { p: [0, 0.32, 0.25], r: [-0.1, 0, 0.05] }); part(b, G.sphere(0.03, 10), 0xf0a04a, { p: [0.06, -0.05, 0.012], s: [1.2, 0.9, 0.2], line: 0 }); part(b, G.sphere(0.018, 8), 0xf0a04a, { p: [-0.05, 0.03, 0.012], s: [1, 1.2, 0.2], line: 0 }); } },
  { top: 0xc98a9a, bottom: 0x8a4a5e, hairColor: 0x8a4a2a, scale: 0.88, hair: (h, c) => { slick(h, c); part(h, G.sphere(0.11, 14), c, { p: [0, 0.3, -0.12] }); part(h, G.sphere(0.035, 10), 0xfffbf2, { p: [0.09, 0.27, -0.03], line: 0.6 }); }, dress: e => { part(e.body, G.torus(0.13, 0.011, PI, 16), GOLD, { p: [0, 0.5, 0.17], r: [-0.4, 0, PI], line: 0.5 }); } },
  { top: 0x9a3a4a, bottom: 0x5c2430, hairColor: 0x3a2a24, scale: 0.89, hair: P.hair.bob, dress: e => { part(e.body, G.round(0.14, 0.34, 0.03, 0.05), 0xfaf3e3, { p: [0, 0.35, 0.2], r: [-0.13, 0, 0], line: 0.6 }); } },
  { top: 0x3a3f5a, bottom: 0x2a2e44, hairColor: 0x1d1a20, scale: 0.93, hair: P.hair.short, dress: e => { front(e.body, 0x2c3048); part(e.body, G.cone(0.05, 0.22, 4), 0xc9962c, { p: [0, 0.4, 0.225], r: [-0.12, 0.78, 0], line: 0.6 }); } },
];
const makeOther = o => { const d = person({ sit: true, near: 2.6, ...o }); d.bad = !!o.bad; diner(d); return d; };
/** ひとつの動き：食べる・話す・飲む・笑う。だれかが話せば、相手はうなずく */
async function chat(d) {
  const p = d.mate, r = Math.random();
  if (d.bad && (d.n = (d.n ?? 0) + 1) % 2 === 1) { // 器に顔を近づけて、ずずっ
    await d.use('soupspoon'); d.eye = d.root.localToWorld(new V3(...d.at.plate)); const dn = [0.35, -0.5, 0.75]; await reach(d, 0, tip(d, 0, () => new V3(...d.at.plate).add(new V3(0, 0.03, 0)), dn), { sec: 0.35, dir: dn }); d.set({ bow: 0.55 }); d.eye = null; d.set({ nod: 0.2 }); await reach(d, 0, tip(d, 0, mouth(d, 0, 0, 0.03), [0.5, 0.2, -0.84]), { sec: 0.4, dir: [0.5, 0.2, -0.84] });
    d.gape = 0.3; emit('slurp', d); for (let i = 0; i < 5; i++) { d.set({ bow: i % 2 ? 0.48 : 0.57 }); await wait(0.12); } d.gape = 0; d.mood = 'happy'; d.set({ bow: 0.05, nod: 0 }); await reach(d, 0, [-0.2, 0.75, 0.42], { sec: 0.4 }); if (p) { quiet(p.react('glance', { at: d.head })); } await wait(1); d.mood = 'calm';
  } else if (r < 0.45) await d.eat(d.dish ?? 'meat', 3);
  else if (r < 0.58) await d.drink('wine');
  else if (r < 0.9) { if (p) { d.eye = p.head; if (!p.busy || !p.eye) p.eye = d.head; } d.talk = rnd(1.2, 2.4); d.set({ bow: 0.08 }); if (d.h[1].tool) await wait(1.2); else { await reach(d, 1, [0.27, 0.66, 0.42], { sec: 0.4, dir: [0.2, 0.3, 1] }); await wait(0.7); await reach(d, 1, [0.2, 0.57, 0.42], { sec: 0.4 }); } if (p && !p.busy) quiet(p.nod(2)); d.set({ bow: 0 }); await wait(0.6); }
  else { for (const q of [d, p]) if (q) { q.mood = 'happy'; } emit('laugh', d); for (let i = 0; i < 4; i++) { d.set({ bow: i % 2 ? 0 : 0.1 }); await wait(0.14); } await wait(0.8); for (const q of [d, p]) if (q) q.mood = 'calm'; d.eye = null; }
}

// ================================================================ まとめ
/**
 * 全員を作って root に入れる。cast.on = (名前, 人, 情報) => {} で音などを受け取る：
 * step take put scoop cut bite tear wipe sip toast dip plate pour chair coat sit stand cough slurp laugh
 */
export function buildCast(root) {
  stage = group(root); const cast = { root: stage, on: null, pause: false }; emit = (n, d, o) => { try { cast.on?.(n, d, o ?? {}); } catch (e) { console.error(e); } };
  const add = (k, d, x, z, ry, vis = true) => { d.id = k; cast[k] = d; addDoll(d, stage, [x, 0, z], ry); d.root.visible = vis; d.home = [x, z, ry]; return d; };
  add('guest', makeGuest('m'), 0.75, 9.5, PI, true); add('maitre', makeMaitre(), -1.75, 1.35, 0.35); add('somm', makeSomm(), -5.0, -7.9, PI / 2); add('waiter', makeWaiter(), -5.0, -6.2, PI / 2); add('cloak', makeCloak(), 2.82, 2.2, -PI / 2);
  crew.guest = cast.guest; cast.staff = [cast.maitre, cast.somm, cast.waiter, cast.cloak]; cast.others = LOOKS.map((o, i) => { const d = makeOther(o); d.id = 'other' + i; addDoll(d, stage, [0, 0, 0], 0); d.root.visible = false; return d; }); cast.bad = cast.others.find(d => d.bad);
  const guests = { m: cast.guest }, tidy = g => { g.partner = new V3(0, 1.22, -5.15); /* 自分の顔のあたり */ g.stand0 = () => { g.seated = false; g.o.sit = false; g.hipY = g.hip; g.legs.forEach(l => l.scale.setScalar(1)); g.lap.scale.setScalar(1e-4); g.relax(); }; }; tidy(cast.guest);
  /** ミナトさんの姿を選ぶ。'm' 男性 | 'f' 女性（はじめての時に作る） */
  cast.who = k => { const old = cast.guest; let g = guests[k]; if (g === old) return; if (!g) { g = guests[k] = add('guest', makeGuest(k), 0.75, 9.5, PI, true); tidy(g); } old.root.visible = false; if (old.root.parent) old.root.removeFromParent(); if (!g.root.parent) stage.add(g.root); g.root.visible = true; cast.guest = crew.guest = g; const i = all.indexOf(old); if (i >= 0) all[i] = g; };
  /** となりの客を、いすに座らせる */
  cast.seatOthers = (seats = []) => { cast.others.forEach((d, i) => { const s = seats[i]; d.on = !!s; d.root.visible = d.on; if (!s) return; d.put(s.p[0], s.p[2], s.ry ?? 0, 0.3); d.wait = rnd(0.3, 4); d.dish = pick(['meat', 'fish', 'soup', 'cake']); quiet(d.hands(0.01)); }); const L = cast.others.filter(d => d.on); for (const d of L) { d.mate = null; let m = 1.9; for (const q of L) if (q !== d) { const r = q.root.position.distanceTo(d.root.position); if (r < m) { m = r; d.mate = q; } } d.partner = d.mate?.head ?? null; } };
  /** 店じゅうの人が、こちらを見る（大声を出した時など） */
  cast.stare = async (at = [0, 1.2, -5.15], sec = 1.4) => { const L = [cast.guest, ...cast.staff, ...cast.others].filter(d => d.root.visible), o = L.map(d => [d.eye, d.mood]); L.forEach(d => { d.eye = v3(at); d.mood = 'shock'; }); await wait(sec).finally(() => L.forEach((d, i) => { [d.eye, d.mood] = o[i]; })); };
  cast.reset = () => { for (const d of [cast.guest, ...cast.staff]) { d.clearTools?.(); if (d.cup) { d.cup.removeFromParent(); d.cup = null; } d.bot = null; d.calm(); d.cloth?.removeFromParent(); d.lapped = false; if (d.seated) { d.stand0(); } d.put(...d.home); } };
  /** 見えない部屋にいる人は、かかない（動きは続ける）。部屋の出し入れは set-rest.js */
  /** となりの部屋の人は、壁の口（z＝Z、はば 2w）ごしに見える時だけ */
  const thru = (x, z, Z, w) => { const e = view.pos, a = e.z - Z, b = z - Z; return a * b >= 0 || Math.abs(a) < 0.5 || Math.abs(b) < 0.8 || Math.abs(e.x + (x - e.x) * a / (a - b)) < w + 0.5; };
  const all = [cast.guest, ...cast.staff, ...cast.others], cull = () => { const R = root.userData.rooms; if (!R) return; const S = R.street.visible, H = R.hall.visible, D = R.dining.visible, K = R.kitchen.visible; for (const d of all) if (d.skins && d.root.visible) { const { x, z } = d.root.position, on = (z > 4.5 && S || z > -0.6 && z < 5.6 && H || z < 0.6 && (x > -6.2 ? D : K)) && thru(x, z, 0, 0.95) && thru(x, z, 5, 0.75); if (on !== d.seen) { d.seen = on; for (const m of d.skins) m.visible = on; } } };
  cast.update = dt => { cull(); if (cast.pause) return; for (const d of cast.others) if (d.on && !d.busy) { d.wait -= dt; if (d.wait > 0) continue; if (cast.others.filter(q => q.busy).length >= 4) { d.wait = 0.5; continue; } d.busy = true; chat(d).catch(() => {}).finally(() => { d.busy = false; d.wait = rnd(0.8, 4); }); } };
  onFrame(dt => { clock += dt; });
  return cast;
}
