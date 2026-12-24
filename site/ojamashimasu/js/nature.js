// 庭の草木と、空気:葉、草、窓から差す光の筋、ほこり
import * as THREE from 'three';
import { LIT, lit, patch } from './world.js';
import { makeRng } from './util.js';

const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.keep = true; return t; };
let T = null;
function textures() {
  if (T) return T; const r = makeRng(77);
  // 葉の束。まわりの透明な所にも葉の色を敷いて、ふちが白くならないようにする
  const leaf = tex(256, 256, (g, w) => {
    g.fillStyle = 'rgba(58,86,42,.01)'; g.fillRect(0, 0, w, w); g.strokeStyle = '#4a3c26'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; g.beginPath(); g.moveTo(128, 128); g.quadraticCurveTo(128 + Math.cos(a) * 45, 128 + Math.sin(a) * 45 - 8, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.stroke(); }
    for (let i = 0; i < 62; i++) { const a = r() * 6.28, d = 14 + 84 * Math.sqrt(r()), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, s = r.range(15, 25), v = r.range(0.66, 1.42), q = a + r.range(-0.8, 0.8); g.save(); g.translate(x, y); g.rotate(q); g.fillStyle = `rgb(${66 * v},${98 * v},${44 * v})`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(-s * 0.1, -s * 0.62, s, 0); g.quadraticCurveTo(-s * 0.1, s * 0.62, -s, 0); g.fill(); g.strokeStyle = `rgba(${120 * v},${150 * v},${84 * v},.8)`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s * 0.8, 0); g.stroke(); g.restore(); }
  });
  const blade = tex(128, 128, (g, w, h) => { for (let i = 0; i < 26; i++) { const x = r.range(8, w - 8), top = r.range(8, 74), lean = r.range(-20, 20), v = r.range(0.7, 1.35), b = r.range(3, 6); g.fillStyle = r() < 0.16 ? `rgb(${158 * v},${146 * v},${88 * v})` : `rgb(${98 * v},${116 * v},${56 * v})`; g.beginPath(); g.moveTo(x - b, h); g.quadraticCurveTo(x - b * 0.4 + lean * 0.3, (h + top) / 2, x + lean, top); g.quadraticCurveTo(x + b * 0.6 + lean * 0.3, (h + top) / 2, x + b, h); g.fill(); } });
  const ray = tex(64, 128, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / (w - 1), v = 1 - y / (h - 1), a = Math.min(1, Math.min(u, 1 - u) * 5) * (1 - v) ** 1.5 * Math.min(1, v * 14); const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * a; } g.putImageData(im, 0, 0); });
  return (T = { leaf, blade, ray });
}

// 風でゆれる。裏返しの面でも明るさが変わらないようにする
function windy(amp, tall) {
  const f = (s) => {
    patch(s); s.uniforms.wind = LIT.wind;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float k = ${tall ? 'uv.y' : '1.0'} * ${amp.toFixed(3)}, f = wind * 1.6 + position.x * 1.3 + position.z * 1.7; transformed.x += ( sin( f ) + 0.5 * sin( f * 2.7 + position.y * 5.0 ) ) * k; transformed.z += cos( f * 1.3 + 1.0 ) * k * 0.6; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;');
  };
  return f;
}
export function plantMats() {
  const t = textures(), mk = (map, o, amp, tall) => { const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, ...o }); m.onBeforeCompile = windy(amp, tall); m.customProgramCacheKey = () => `wind${amp}${tall}`; m.userData.wind = true; return m; };
  return { leaf: mk(t.leaf, {}, 0.012, false), leafDry: mk(t.leaf, { color: 0xe4c48c }, 0.012, false), blade: mk(t.blade, { vertexColors: true }, 0.03, true) };
}

// 葉の束を球の表面に散らした茂み
export function foliage(W, x, y, z, r, mat, sy, rng) {
  const n = Math.round(Math.max(16, Math.min(150, 330 * r * r + 18))), P = [], N = [], U = [], s0 = Math.min(0.34, 0.12 + r * 0.42), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const yy = 1 - (i + 0.5) / n * 1.86, q = Math.sqrt(Math.max(0, 1 - yy * yy)), t = i * 2.39996 + rng() * 0.6; v.set(Math.cos(t) * q, yy, Math.sin(t) * q);
    const d = r * rng.range(0.72, 1.06), s = s0 * rng.range(0.75, 1.25) / 1; a.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).cross(v).normalize(); b.copy(v).multiplyScalar(0.55).add(new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5)).normalize().cross(a).normalize();
    const c = [v.x * d, v.y * d * sy, v.z * d], pt = (i1, j1) => [x + c[0] + (a.x * i1 + b.x * j1) * s * 0.5, y + c[1] + (a.y * i1 + b.y * j1) * s * 0.5, z + c[2] + (a.z * i1 + b.z * j1) * s * 0.5];
    for (const [i1, j1] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(...pt(i1, j1)); N.push(v.x, v.y * 0.9 + 0.2, v.z); U.push((i1 + 1) / 2, (j1 + 1) / 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); W.addStatic(g, mat);
}

// 庭の草。地面が草の所にだけ生やす。壁ぎわと塀ぎわは濃く
export function lawn(W, info, mat, n = 1500) {
  const r = makeRng(31), P = [], N = [], U = [], C = [], [x0, x1] = info.plot, fp = info.fp, walls = W.colliders.filter((c) => c.y0 < 0.3 && !c.dyn); let made = 0;
  for (let i = 0; i < n * 5 && made < n; i++) {
    const x = r.range(x0, x1), z = r.range(-6.6, 9.0); if (x > fp[0] - 0.05 && x < fp[1] + 0.05 && z > fp[2] - 0.05 && z < fp[3] + 0.05) continue; if (W.ground(x, z, 0.1).kind !== 'grass') continue;
    let d = 9; for (const c of walls) d = Math.min(d, Math.hypot(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1))); if (d < 0.03 || W.movers.some((m) => m.box.min.y < 0.3 && x > m.box.min.x - 0.02 && x < m.box.max.x + 0.02 && z > m.box.min.z - 0.02 && z < m.box.max.z + 0.02)) continue;
    const edge = d < 0.3; if (!edge && r() < 0.35) continue; made++;
    const h = r.range(0.055, 0.11) * (edge ? 1.75 : 1), w = r.range(0.13, 0.22), a = r() * 3.14, k = r.range(0.72, 1.12);
    for (const t of [a, a + 1.57]) { const dx = Math.cos(t) * w / 2, dz = Math.sin(t) * w / 2; for (const [s, u] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { P.push(x + dx * s, u * h, z + dz * s); N.push(0, 1, 0); U.push((s + 1) / 2, u); const q = k * (u ? 1.08 : 0.72); C.push(q, q, q * 0.95); } }
  }
  if (!made) return null; const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
}

// 窓から差す光の筋(昼と夕方)。日の向きに沿った薄い膜を重ねる
export function shafts(info, sun, tod) {
  if (tod === 'night') return null; const P = [], U = [], dir = sun.clone().normalize().negate(), col = tod === 'day' ? 0xfff3da : 0xffa765;
  for (const w of info.windows) {
    if (!w.room || w.area < 0.5) continue; const inx = w.pos.x - w.out.x, inz = w.pos.z - w.out.z, len = Math.hypot(inx, inz), nx = inx / len, nz = inz / len; if (dir.x * nx + dir.z * nz < 0.18) continue; // 日の当たる向きの窓だけ
    const ax = Math.abs(nx) > 0.5 ? [0, 1] : [1, 0], h = Math.min(1.9, Math.sqrt(w.area * 1.15)), wd = w.area / h, L = Math.min(3.4, (w.pos.y + h / 2 - (w.floor ? 3.2 : 0.4)) / Math.max(0.2, -dir.y)), n = 9, bx = w.out.x + nx * 0.2, bz = w.out.z + nz * 0.2;
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * wd * 0.94, x = bx + ax[0] * t, z = bz + ax[1] * t, lo = w.pos.y - h / 2, hi = w.pos.y + h / 2, q = (y, e) => [x + dir.x * L * e, y + dir.y * L * e, z + dir.z * L * e]; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { P.push(...q(u ? hi : lo, v)); U.push(u, v); } }
  }
  if (!P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: textures().ray, color: col, transparent: true, opacity: tod === 'day' ? 0.05 : 0.075, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.renderOrder = 5; m.matrixAutoUpdate = false; return m;
}

// ただようほこり。家の中の昼夕と、懐中電灯の光の中で見える
export class Dust {
  constructor(scene) {
    const n = 220, r = makeRng(9), p = new Float32Array(n * 3).map(() => r()); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.u = { c: { value: new THREE.Vector3() }, t: { value: 0 }, day: { value: 0 }, dir: { value: new THREE.Vector3() }, torch: { value: 0 }, px: { value: 1 } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `
      uniform vec3 c, dir; uniform float t, day, torch, px; varying float a;
      void main() { vec3 q = position * 3.2 + vec3( sin( t * 0.13 + position.y * 40.0 ) * 0.25, -t * 0.018, cos( t * 0.11 + position.x * 40.0 ) * 0.25 ); vec3 w = c + mod( q - c, 3.2 ) - 1.6, v = w - c; float d = length( v ); vec4 m = viewMatrix * vec4( w, 1.0 ); gl_Position = projectionMatrix * m;
        float near = smoothstep( 0.25, 0.7, d ) * smoothstep( 1.6, 1.1, d ); a = near * ( day * ( 0.35 + 0.65 * sin( t * 0.7 + position.z * 60.0 ) ) + torch * smoothstep( 0.86, 0.95, dot( v / d, dir ) ) ); gl_PointSize = clamp( px * 0.0048 / -m.z, 1.0, 5.0 ); }`, fragmentShader: 'varying float a; void main() { vec2 q = gl_PointCoord - 0.5; gl_FragColor = vec4( vec3( 1.0, 0.95, 0.85 ), max( 0.0, a ) * smoothstep( 0.5, 0.1, length( q ) ) * 0.5 ); }' }));
    this.m.frustumCulled = false; this.m.renderOrder = 6; scene.add(this.m);
  }
  update(cam, t, day, torch, h) { const u = this.u; u.c.value.copy(cam.position); u.t.value = t; u.day.value += (day - u.day.value) * 0.08; u.torch.value = torch; cam.getWorldDirection(u.dir.value); u.px.value = h; this.m.visible = u.day.value > 0.02 || torch > 0; }
}
