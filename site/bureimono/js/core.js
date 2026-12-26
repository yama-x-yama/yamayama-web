// ゲームの土台：描画、時間、カメラ、手
import { THREE } from './toon.js';
import { hand } from './people.js';

export const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
export const S = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(60, 1, 0.05, 120);
S.add(cam);
export const hemi = new THREE.HemisphereLight(0xffffff, 0xc9b08a, 1.55);
export const sun = new THREE.DirectionalLight(0xfff2d8, 2.1);
sun.position.set(-3, 5, 4); S.add(hemi, sun, sun.target);

// ---------------------------------------------------------------- 時間
// 画面を切りかえたら、前の画面の動きはすべて CANCEL で止まる
export const CANCEL = Symbol('cancel');
let jobs = [];
export function cancelAll() { const old = jobs; jobs = []; old.forEach(j => j.rej(CANCEL)); }
const job = (dur, step) => new Promise((res, rej) => jobs.push({ t: 0, dur, step, res, rej }));
export const wait = s => job(s, null);
export const ease = {
  out: t => 1 - (1 - t) ** 3, in: t => t * t * t, io: t => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, lin: t => t,
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  bounce: t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + 0.75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + 0.9375 : n * (t -= 2.625 / d) * t + 0.984; },
};
export const tween = (dur, fn, e = ease.io) => job(dur, k => fn(e(k)));
const V = a => a.isVector3 ? a : new THREE.Vector3(...a);
/** 物を動かす。to: {p, r, s} */
export function move(o, to, dur = 0.4, e = ease.io) {
  const p0 = o.position.clone(), r0 = [o.rotation.x, o.rotation.y, o.rotation.z], s0 = o.scale.clone();
  const p1 = to.p && V(to.p), s1 = to.s !== undefined && (typeof to.s === 'number' ? new THREE.Vector3(to.s, to.s, to.s) : V(to.s));
  return tween(dur, k => {
    if (p1) o.position.lerpVectors(p0, p1, k);
    if (to.r) o.rotation.set(...to.r.map((v, i) => r0[i] + (v - r0[i]) * k));
    if (s1) o.scale.lerpVectors(s0, s1, k);
  }, e);
}

// ---------------------------------------------------------------- カメラ
export const view = { pos: new THREE.Vector3(0, 1.2, 2), look: new THREE.Vector3(0, 1, 0), roll: 0, shake: 0, shift: 0, _shift: 0, zoom: 1, sway: 1, W: 1, H: 1 };
export function cut(pos, look, o = {}) { view.pos.copy(V(pos)); view.look.copy(V(look)); view.roll = o.roll ?? 0; view.zoom = o.zoom ?? 1; }
export function glide(pos, look, dur = 0.6, o = {}) {
  const a = view.pos.clone(), b = view.look.clone(), r = view.roll, z = view.zoom, p = V(pos), l = V(look);
  return tween(dur, k => { view.pos.lerpVectors(a, p, k); view.look.lerpVectors(b, l, k); view.roll = r + ((o.roll ?? 0) - r) * k; view.zoom = z + ((o.zoom ?? 1) - z) * k; }, o.ease ?? ease.io);
}
export const shake = v => { view.shake = Math.max(view.shake, v); };
export function resize() {
  view.W = innerWidth; view.H = innerHeight;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(view.W, view.H);
  const a = cam.aspect = view.W / view.H;
  view.fov = THREE.MathUtils.clamp(2 * Math.atan(Math.tan(0.38) / a) * 180 / Math.PI, 46, 76);
}
/** 3Dの場所が、画面のどこに見えるか（CSSの座標） */
export function toScreen(p) { const v = V(p).clone().project(cam); return { x: (v.x + 1) / 2 * view.W, y: (1 - v.y) / 2 * view.H, front: v.z < 1 }; }

// ---------------------------------------------------------------- 手
export const HIDE = { p: [0, -1.1, -0.6], r: [-0.6, 0, 0] };
export const hands = { L: hand(-1), R: hand(1) };
for (const h of [hands.L, hands.R]) { cam.add(h.root); h.root.scale.setScalar(0.72); h.root.position.set(h.side * 0.3, -1.1, -0.7); h.root.visible = false; }
/** 手を動かす。x は体の外側がプラス（左右同じ数字で対称になる） */
export function pose(h, o, dur = 0.28, e = ease.out) {
  h.root.visible = true;
  for (const k of ['curl', 'thumb', 'point']) if (o[k] !== undefined) h[k] = o[k];
  const p = o.p && [o.p[0] * h.side, o.p[1], o.p[2]], r = o.r && [o.r[0], o.r[1] * h.side, o.r[2] * h.side];
  return move(h.root, { p, r }, dur, e);
}
export async function dropHands(dur = 0.22) {
  await Promise.all([hands.L, hands.R].filter(h => h.root.visible).map(h => move(h.root, { p: [h.side * 0.3, -1.15, -0.7] }, dur, ease.in).then(() => { h.root.visible = false; h.item.clear(); h.curl = 0.25; h.point = 0; h.thumb = 0.3; })));
}

// ---------------------------------------------------------------- 動かし続けるもの
const live = new Set();
export const onFrame = f => { live.add(f); return () => live.delete(f); };
export const dolls = new Set();
export const addDoll = (d, parent, p, ry = 0) => { if (p) d.root.position.set(...p); d.root.rotation.y = ry; parent.add(d.root); dolls.add(d); return d; };
export const setMood = (ds, m) => ds.forEach(d => { d.mood = m; });

let last = 0, slow = 1;
export const setSlow = v => { slow = v; };
let before = null;
export const onBefore = f => { before = f; };
const visible = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
export function step(dt, now) { dt *= view.rate ?? 1; // rate＝早送り（本番モードの、待つだけの時間）
  const now0 = jobs; 
  for (const j of now0) {
    j.t += dt;
    const k = j.dur > 0 ? Math.min(1, j.t / j.dur) : 1;
    j.step?.(k);
    if (k >= 1) j.done = true;
  }
  const done = now0.filter(j => j.done); if (done.length) { jobs = jobs.filter(j => !j.done); done.forEach(j => j.res()); }
  live.forEach(f => f(dt, now));
  dolls.forEach(d => { if (visible(d.root)) d.update(dt); });
  hands.L.update(dt); hands.R.update(dt);
  view.shake = Math.max(0, view.shake - dt * 2.2);
  const s = view.shake ** 2, n = i => Math.sin(now * (31 + i * 7)) * s;
  view._shift += (view.shift - view._shift) * (1 - Math.exp(-dt * 9));
  cam.position.copy(view.pos); cam.position.x += Math.sin(now * 0.7) * 0.012 * view.sway + n(0) * 0.09; cam.position.y += Math.sin(now * 1.1) * 0.009 * view.sway + n(1) * 0.09;
  cam.up.set(0, 1, 0); cam.lookAt(view.look); cam.rotateZ(view.roll + n(2) * 0.05);
  cam.fov = 2 * Math.atan(Math.tan(view.fov * Math.PI / 360) / view.zoom) * 180 / Math.PI;
  if (Math.abs(view._shift) > 0.5) cam.setViewOffset(view.W, view.H, 0, view._shift, view.W, view.H); else cam.clearViewOffset();
  cam.updateProjectionMatrix();
}
export const draw = () => { before?.(); R.render(S, cam); };
export function start() {
  document.getElementById('gl')?.append(R.domElement); resize(); addEventListener('resize', resize);
  const f = t => { requestAnimationFrame(f); const dt = Math.min(0.05, (t - last) / 1000 || 0.016) * slow; last = t; step(dt, t / 1000); draw(); };
  requestAnimationFrame(f);
}
/** いまの画面を写真にする */
export function snapshot(w = 1080, h = 1080) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw();
  const g = R.domElement, k = Math.max(w / g.width, h / g.height), sw = w / k, sh = h / k;
  c.getContext('2d').drawImage(g, (g.width - sw) / 2, Math.max(0, (g.height - sh) * 0.32), sw, sh, 0, 0, w, h);
  return c;
}
