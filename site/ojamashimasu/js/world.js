// 3D世界の部品:箱・丸い物・布、壁と部屋の仕上げ、戸、当たり判定、床面、部屋から漏れない照明
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { segBox, makeRng } from './util.js';
import { foliage, plantMats } from './nature.js';

// ---------- 照明:点光源ごとに「照らしてよい部屋」の箱を持たせ、壁の向こうへ漏らさない ----------
export const LIGHTS = 9; // 室内6 + 目の慣れ + 街灯 + センサーライト
const v3 = (n, x) => Array.from({ length: n }, () => new THREE.Vector3(x, x, x));
export const LIT = { roomMin: { value: v3(LIGHTS, -99) }, roomMax: { value: v3(LIGHTS, 99) }, inMin: { value: v3(2, 0) }, inMax: { value: v3(2, 0) }, indoor: { value: new THREE.Vector3(1, 1, 1) }, wind: { value: 0 } };
export function patch(shader) {
  Object.assign(shader.uniforms, LIT);
  const begin = THREE.ShaderChunk.lights_fragment_begin
    .replace('vec3 geometryNormal = normal;', 'vec3 geometryNormal = normal;\nvec3 wPos = geometryPosition * mat3( viewMatrix ) + cameraPosition;')
    .replace('getPointLightInfo( pointLight, geometryPosition, directLight );', 'getPointLightInfo( pointLight, geometryPosition, directLight );\ndirectLight.color *= inBox( wPos, roomMin[ i ], roomMax[ i ] );');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
#if NUM_POINT_LIGHTS > 0
uniform vec3 roomMin[ NUM_POINT_LIGHTS ]; uniform vec3 roomMax[ NUM_POINT_LIGHTS ];
#endif
uniform vec3 inMin[ 2 ]; uniform vec3 inMax[ 2 ]; uniform vec3 indoor;
float inBox( vec3 p, vec3 a, vec3 b ) {
  // 壁の厚みの分だけ広げる(戸や窓枠にも灯りを当てる。隣の部屋を向いた面は、灯りに背を向けているので照らされない)
  const vec3 w = vec3( 0.07, 0.0, 0.07 ); vec3 s = smoothstep( a - w - 0.02, a - w + 0.02, p ), e = 1.0 - smoothstep( b + w - 0.02, b + w + 0.02, p );
  // 階段でつながる1階と2階の廊下は、境目をぼかす
  if ( a.y > 1.0 && a.y < 2.5 ) s.y = smoothstep( a.y, 3.2, p.y );
  if ( b.y > 3.5 && b.y < 5.0 ) e.y = 1.0 - smoothstep( 2.9, b.y, p.y );
  s *= e; return s.x * s.y * s.z;
}`)
    .replace('#include <lights_fragment_begin>', `${begin}
#if defined( RE_IndirectDiffuse )
irradiance *= mix( vec3( 1.0 ), indoor, max( inBox( wPos, inMin[ 0 ], inMax[ 0 ] ), inBox( wPos, inMin[ 1 ], inMax[ 1 ] ) ) );
#ifdef PHONG
// つやのある面は、浅い角度で見るほどまわりの明るさを映す
{ float fr = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 4.0 ); reflectedLight.indirectSpecular += irradiance * RECIPROCAL_PI * fr * 0.55 * specularStrength; }
#endif
#endif`);
}
export function lit(m) { m.onBeforeCompile = patch; return m; }
export const lambert = (o) => lit(new THREE.MeshLambertMaterial(o));

export function mergeBy(list) { // [[geometry, material], ...] → 材質ごとに1つのメッシュ
  const by = new Map();
  for (const [g, m] of list) { if (!by.has(m)) by.set(m, []); by.get(m).push(g.index ? g.toNonIndexed() : g); }
  return [...by].map(([m, gs]) => new THREE.Mesh(mergeGeometries(gs, false), m));
}

const RELIEF = { floor: 1.2, floorLight: 1.2, floorDark: 1.2, engawa: 1.4, siding: 1.5, sidingBrick: 3, itakabe: 3, block: 2, roof: 5, roofBrown: 5, tatami: 1.6, gravel: 7, grass: 5, asphalt: 2, concrete: 1, plaster: 0.6, plasterGray: 0.6, juraku: 1.8, jurakuGreen: 1.8, shikkui: 1, wall: 0.5, wallWarm: 0.5, wallGreen: 0.5, wallBlue: 0.5, wallGray: 0.5, carpet: 2.6, rug: 2.2, tile: 1.4, walltile: 1.2, oldtile: 2, genkan: 2, cushion: 1.2 };
const GLOSS = { floor: [38, 0x33302a], floorLight: [38, 0x33302a], floorDark: [46, 0x3c362e], engawa: [52, 0x40382e], tile: [60, 0x3a3e40], walltile: [80, 0x44484a], bathwall: [80, 0x44484a], oldtile: [70, 0x40484a], genkan: [26, 0x26241f], walnut: [34, 0x2a241e], oak: [30, 0x26221c], cherry: [48, 0x382a22], darkwood: [36, 0x2a2620], frontdoor: [40, 0x302a26] };

let salt = 1;
const jitter = () => { salt = (salt * 16807) % 2147483647; return salt / 2147483647; };

export class World {
  constructor(scene, tex) {
    this.scene = scene; this.tex = tex;
    this.colliders = []; this.surfaces = []; this.doors = []; this.hides = []; this.walls = [];
    this.buckets = new Map(); this.mats = new Map(); this.movers = []; this.cap = null; this.plain = new Map();
    salt = 1; this.leaves = plantMats(); this.leafRng = makeRng(3);
    this.ao = new THREE.MeshBasicMaterial({ map: tex.edge, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    this.under = new THREE.MeshBasicMaterial({ map: tex.contact, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }

  // 色または模様のマテリアル(同じ指定は使い回す)。shine を付けるとつやが出る
  mat(key, opts = {}) {
    const id = key + JSON.stringify(opts);
    if (!this.mats.has(id)) {
      const { shine, ...o } = opts;
      if (typeof key === 'number') o.color = key;
      else if (this.tex[key]) o.map = this.tex[key];
      else throw new Error(`模様がない: ${key}`);
      // 床板やタイルはつや、壁や地面はでこぼこを付ける
      const relief = typeof key === 'string' ? RELIEF[key] : 0; if (relief) { o.bumpMap = o.map; o.bumpScale = relief; }
      const gloss = typeof key === 'string' ? GLOSS[key] : 0;
      const m = lit(gloss ? new THREE.MeshPhongMaterial({ ...o, shininess: gloss[0], specular: gloss[1] }) : shine ? new THREE.MeshPhongMaterial({ ...o, shininess: shine, specular: 0x3a3a3a }) : new THREE.MeshLambertMaterial(o));
      m.userData.scale = o.map?.userData.scale || 0; m.userData.grain = !!o.map?.userData.grain;
      this.mats.set(id, m);
    }
    return this.mats.get(id);
  }

  // 模様を実寸に合わせる。木目は長い辺に沿わせる
  fitUV(g, w, h, d, mat, scale) {
    const s = scale || mat?.userData.scale;
    if (!s) return g;
    const uv = g.attributes.uv, n = uv.count / 6, grain = mat?.userData.grain, ou = grain ? jitter() : 0, ov = grain ? jitter() : 0;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) {
      const [a, b] = dims[f], swap = grain && a > b;
      for (let v = 0; v < n; v++) { const i = f * n + v, x = uv.getX(i) * a / s, y = uv.getY(i) * b / s; uv.setXY(i, (swap ? y : x) + ou, (swap ? x : y) + ov); }
    }
    return g;
  }

  // 動く物。build の中で置いた部品と当たり判定を、1つのまとまりとして覚える(動かすのは js/physics.js)
  // o: name, kind(音と割れ方), mass(kg), hold(持てる), split(部品をこの番号で分けて、へこんだ形にする), foot(倒れにくくする足 [幅, 奥行])
  movable(o, build) {
    const cap = this.cap = { parts: [], cols: [], blob: null }; build(); this.cap = null;
    if (o.at) { const [x, y, z, ry] = o.at; for (const [g] of cap.parts) { g.rotateY(ry || 0); g.translate(x, y, z); } }
    const box = new THREE.Box3(); for (const [g] of cap.parts) { g.computeBoundingBox(); box.union(g.boundingBox); }
    const rec = { mass: 1, kind: 'plastic', hold: false, ...o, id: this.movers.length, parts: cap.parts, cols: cap.cols, blob: cap.blob, box, home: box.getCenter(new THREE.Vector3()), matrix: new THREE.Matrix4(), gone: false };
    for (const c of cap.cols) { c.dyn = rec; c.rest = [c.x0, c.x1, c.y0, c.y1, c.z0, c.z1]; }
    this.movers.push(rec); return rec;
  }

  addStatic(geo, mat) { if (this.cap) { this.cap.parts.push([geo, mat]); return; } if (!this.buckets.has(mat)) this.buckets.set(mat, []); this.buckets.get(mat).push(geo); }

  // どんな形でも置ける。回転は rx → rz → ry の順
  geo(g, x, y, z, mat, o = {}) {
    if (o.rx) g.rotateX(o.rx);
    if (o.rz) g.rotateZ(o.rz);
    if (o.ry) g.rotateY(o.ry);
    g.translate(x, y, z);
    if (o.into) o.into.push([g, mat]); else this.addStatic(g, mat);
    return g;
  }

  // (x, y, z) は中心。opts: solid=通れない, see=視線を通す, uv=模様の大きさ, r=角の丸み, ry/rx/rz=回転, into=動く物の部品置き場
  box(x, y, z, w, h, d, mat, opts = {}) {
    if (mat) this.geo(this.fitUV(opts.r ? new RoundedBoxGeometry(w, h, d, opts.seg || 1, opts.r) : new THREE.BoxGeometry(w, h, d), w, h, d, mat, opts.uv), x, y, z, mat, opts);
    if (opts.solid) {
      let hw = w / 2, hd = d / 2;
      if (opts.ry && Math.abs(Math.sin(opts.ry)) > 0.7) [hw, hd] = [hd, hw];
      if (!opts.noShadow) this.contact(x, y - h / 2, z, hw * 2, hd * 2);
      return this.addCollider(x - hw, x + hw, y - h / 2, y + h / 2, z - hd, z + hd, !opts.see);
    }
    return null;
  }

  // 床からの高さで置きたいとき用(y は底面)
  on(x, y, z, w, h, d, mat, opts = {}) { return this.box(x, y + h / 2, z, w, h, d, mat, opts); }

  // 物の下のやわらかい影
  contact(x, y, z, w, d, grow = 0.16) {
    if (this.cap) { this.cap.blob = [w + grow, d + grow]; return; }
    const g = new THREE.PlaneGeometry(w + grow * 2, d + grow * 2);
    this.geo(g, x, y + 0.004, z, this.under, { rx: -Math.PI / 2 });
  }

  cyl(x, y, z, r, h, mat, o = {}) {
    const g = new THREE.CylinderGeometry(o.rt ?? r, r, h, o.seg || 12, 1, !!o.open);
    this.geo(g, x, y + h / 2, z, mat, o);
    if (o.solid) this.addCollider(x - r, x + r, y, y + h, z - r, z + r, false);
  }

  ball(x, y, z, r, mat, sy = 1, o = {}) {
    const g = new THREE.SphereGeometry(r, o.seg || 12, o.seg2 || 8);
    g.scale(o.sx || 1, sy, o.sz || 1);
    this.geo(g, x, y, z, mat, o);
  }

  // 回して作る形(器・壺・電球のかさ)。pts は [半径, 高さ]
  lathe(x, y, z, pts, mat, o = {}) { this.geo(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), o.seg || 14), x, y, z, mat, o); }

  // 茂み:でこぼこの球に、葉の束を散らす(葉の材質は js/nature.js)
  bush(x, y, z, r, mat, sy = 0.85) {
    if (this.leaves) { const m = mat === this.leafDry ? this.leaves.leafDry : this.leaves.leaf; foliage(this, x, y, z, r, m, sy, this.leafRng); r *= 0.8; }
    const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 1 + 0.13 * Math.sin(a * 23 / r * 0.4 + 1) * Math.sin(b * 19 / r * 0.4) + 0.1 * Math.sin(c * 31 / r * 0.4 + a * 9); p.setXYZ(i, a * k, b * k * sy, c * k); const l = Math.hypot(a, b, c) || 1; g.attributes.normal.setXYZ(i, a / l, b / l, c / l); }
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8 * r, uv.getY(i) * 4 * r);
    this.geo(g, x, y, z, mat);
  }

  // 綿の入った物(座布団・枕・布団)。y は底面
  soft(x, y, z, w, h, d, mat, o = {}) {
    const n = o.seg || 8, g = new THREE.BoxGeometry(w, h, d, n, 2, n), p = g.attributes.position, k = o.puff ?? 0.7, wave = o.wave || 0;
    this.fitUV(g, w, h, d, mat);
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), u = 2 * X / w, v = 2 * Z / d, t = (1 - k * u ** 4) * (1 - k * v ** 4);
      const q = Math.sin(X * 13 + Z * 7) * Math.sin(Z * 11 - X * 5);
      p.setXYZ(i, X * (1 - 0.05 * v * v), Y * t + (Y > 0 ? wave * q * t : 0), Z * (1 - 0.05 * u * u));
    }
    g.computeVertexNormals();
    this.geo(g, x, y + h / 2, z, mat, o);
  }

  // くしゃっとした布。y は床
  cloth(x, y, z, w, d, amp, mat, o = {}) {
    const g = new THREE.PlaneGeometry(w, d, 9, 9), p = g.attributes.position, a = jitter() * 9, b = jitter() * 9;
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i), Y = p.getY(i), e = Math.max(Math.abs(X) / w, Math.abs(Y) / d) * 2;
      const n = Math.sin(X * 25 + a) * Math.sin(Y * 21 + b) + 0.6 * Math.sin(X * 43 + Y * 37 + a);
      p.setXYZ(i, X * (1 - 0.18 * Math.sin(Y * 14 + a) ** 2), Y * (1 - 0.18 * Math.sin(X * 12 + b) ** 2), 0.008 + amp * (0.5 + 0.35 * n) * (1.05 - e * 0.8));
    }
    g.computeVertexNormals();
    this.geo(g, x, y, z, mat, { ...o, rx: -Math.PI / 2 });
  }

  // ひだのある布(カーテン・のれん)。上端が y、横は x 方向
  drape(x, y, z, w, h, mat, o = {}) {
    const folds = o.folds || Math.max(3, Math.round(w / 0.11)), g = new THREE.PlaneGeometry(w, h, folds * 4, 2), p = g.attributes.position, amp = o.amp ?? 0.035;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i); p.setZ(i, amp * Math.sin((X / w + 0.5) * folds * 6.283) * (0.75 - p.getY(i) / h * 0.5)); }
    g.computeVertexNormals();
    this.geo(g, x, y - h / 2, z, mat, o);
  }

  plane(x, y, z, w, h, mat, ry = 0, rx = 0, o = {}) {
    const g = new THREE.PlaneGeometry(w, h);
    if (o.uv) { const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w / o.uv, uv.getY(i) * h / o.uv); }
    this.geo(g, x, y, z, mat, { rx, ry });
  }

  addCollider(x0, x1, y0, y1, z0, z1, opaque = true) {
    const c = { x0, x1, y0, y1, z0, z1, opaque, door: null, wall: false, dyn: null, top: null };
    this.colliders.push(c); if (this.cap) this.cap.cols.push(c);
    return c;
  }

  surface(x0, x1, z0, z1, h, kind) { this.surfaces.push({ x0, x1, z0, z1, h, kind }); }

  // 軸に沿った壁。openings: {c:中心, w:幅, b:下端, t:上端}(高さは y0 からの差)
  wall(axis, fixed, from, to, y0, y1, mat, openings = [], thick = 0.1, collide = true) {
    const ops = openings.slice().sort((p, q) => p.c - q.c);
    this.pieces(from, to, y0, y1, ops, (a, b, lo, hi) => {
      const len = b - a, mid = (a + b) / 2;
      const [x, z, w, d] = axis === 'x' ? [mid, fixed, len, thick] : [fixed, mid, thick, len];
      const c = this.box(x, (lo + hi) / 2, z, w, hi - lo, d, mat, { solid: collide, noShadow: true });
      if (c) c.wall = true;
    });
    if (collide) this.walls.push({ axis, fixed, from, to, y0, y1, ops, thick });
  }
  pieces(from, to, y0, y1, ops, put) {
    const piece = (a, b, lo, hi) => { if (b - a > 0.01 && hi - lo > 0.01) put(a, b, lo, hi); };
    let cur = from;
    for (const o of ops) {
      const a = o.c - o.w / 2, b = o.c + o.w / 2;
      if (b < from || a > to) continue;
      piece(cur, a, y0, y1); piece(a, b, y0, y0 + (o.b || 0)); piece(a, b, y0 + (o.t || y1 - y0), y1);
      cur = b;
    }
    piece(cur, to, y0, y1);
  }

  // 部屋の内側の仕上げ:壁紙、幅木、天井の縁、戸や窓の枠、和室の柱と長押、角の影。まわりの壁から自動で決める
  finish(x0, x1, z0, z1, y0, y1, o = {}) {
    const M = (m) => (typeof m === 'string' || typeof m === 'number' ? this.mat(m) : m);
    const wallM = M(o.wall || 'wall'), trim = M(o.trim || 'maple'), base = M(o.base || o.trim || 'maple');
    const sides = [['x', z0, 1, x0, x1], ['x', z1, -1, x0, x1], ['z', x0, 1, z0, z1], ['z', x1, -1, z0, z1]];
    const bar = (axis, at, a, b, lo, hi, thick, m) => { const len = b - a, mid = (a + b) / 2; this.box(axis === 'x' ? mid : at, (lo + hi) / 2, axis === 'x' ? at : mid, axis === 'x' ? len : thick, hi - lo, axis === 'x' ? thick : len, m); };
    const quad = (axis, at, s, a, b, lo, hi, m, scale) => {
      const g = new THREE.PlaneGeometry(b - a, hi - lo), uv = g.attributes.uv;
      if (scale) for (let i = 0; i < 4; i++) uv.setXY(i, (a + uv.getX(i) * (b - a)) / scale, (lo + uv.getY(i) * (hi - lo)) / scale);
      if (axis === 'x') this.geo(g, (a + b) / 2, (lo + hi) / 2, at, m, { ry: s > 0 ? 0 : Math.PI }); else this.geo(g, at, (lo + hi) / 2, (a + b) / 2, m, { ry: s > 0 ? Math.PI / 2 : -Math.PI / 2 });
    };
    // 影の帯。4つ角を直接指定し、v=1 が濃い側
    const shade = (p) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(18).fill(0), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
      this.addStatic(g, this.ao);
    };
    for (const [axis, fixed, s, from, to] of sides) {
      const runs = this.walls.filter((w) => w.axis === axis && Math.abs(w.fixed - fixed) < 0.02 && w.y0 < y1 - 0.5 && w.y1 > y0 + 0.5 && w.to > from + 0.05 && w.from < to - 0.05);
      for (const w of runs) {
        const a = Math.max(from, w.from), b = Math.min(to, w.to), face = fixed + s * (w.thick / 2 + 0.004), at = (d) => face + s * d;
        const P = (t, y, d) => (axis === 'x' ? [t, y, at(d)] : [at(d), y, t]);
        const ops = w.ops.map((q) => ({ ...q, b: Math.max(0, w.y0 + (q.b || 0) - y0), t: w.y0 + (q.t || w.y1 - w.y0) - y0 })).filter((q) => q.c + q.w / 2 > a && q.c - q.w / 2 < b);
        const dado = o.dado;
        this.pieces(a, b, y0, y1, ops, (p, q, lo, hi) => {
          if (dado && lo < y0 + dado.h) { quad(axis, at(0.001), s, p, q, lo, Math.min(hi, y0 + dado.h), M(dado.mat), M(dado.mat).userData.scale); if (hi > y0 + dado.h) quad(axis, face, s, p, q, y0 + dado.h, hi, wallM, wallM.userData.scale); } else quad(axis, face, s, p, q, lo, hi, wallM, wallM.userData.scale);
          if (lo <= y0 + 0.001) { if (base !== null && o.base !== false) bar(axis, at(0.005), p, q, y0, y0 + (o.baseH || 0.06), 0.012, base); shade([P(p, y0 + 0.32, 0.003), P(q, y0 + 0.32, 0.003), P(q, y0, 0.003), P(p, y0, 0.003)]); }
          if (hi >= y1 - 0.001) shade([P(p, y1 - 0.3, 0.003), P(q, y1 - 0.3, 0.003), P(q, y1, 0.003), P(p, y1, 0.003)]);
        });
        shade([P(a, y0 + 0.005, 0.45), P(b, y0 + 0.005, 0.45), P(b, y0 + 0.005, 0), P(a, y0 + 0.005, 0)]);
        shade([P(a, y1 - 0.005, 0.4), P(b, y1 - 0.005, 0.4), P(b, y1 - 0.005, 0), P(a, y1 - 0.005, 0)]);
        if (o.crown !== false) bar(axis, at(0.01), a, b, y1 - 0.035, y1, 0.022, trim);
        if (o.nageshi) this.pieces(a, b, y0 + 2.02, y0 + 2.12, ops.filter((q) => q.t > 2.1), (p, q) => bar(axis, at(0.008), p, q, y0 + 2.03, y0 + 2.12, 0.018, trim));
        if (o.posts) for (const t of [a + 0.05, b - 0.05]) bar(axis, at(0.004), t - 0.05, t + 0.05, y0, y1, 0.014, trim);
        // 戸と窓の枠
        for (const q of ops) {
          if (q.bare) continue;
          const l = q.c - q.w / 2, r = q.c + q.w / 2, lo = y0 + q.b, hi = y0 + q.t, mid = (fixed + at(0.014)) / 2, dep = Math.abs(at(0.014) - fixed), f = 0.042;
          bar(axis, mid, l - f, l + 0.004, lo - (q.b ? f : 0), hi + f, dep, trim); bar(axis, mid, r - 0.004, r + f, lo - (q.b ? f : 0), hi + f, dep, trim); bar(axis, mid, l, r, hi - 0.004, hi + f, dep, trim);
          if (q.b) bar(axis, (fixed + at(0.03)) / 2, l - f, r + f, lo - 0.03, lo + 0.004, Math.abs(at(0.03) - fixed), trim);
        }
      }
    }
    if (o.ceil) { const m = M(o.ceil), g = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = g.attributes.uv, k = m.userData.scale || 1; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / k, uv.getY(i) * (z1 - z0) / k); this.geo(g, (x0 + x1) / 2, y1 - 0.002, (z0 + z1) / 2, m, { rx: Math.PI / 2 }); }
  }

  // 開け閉めできる戸。kind: 'slide' | 'swing'
  door({ kind = 'slide', axis, fixed, c, w, y0, h, mat, glass = false, locked = false, name = '戸', exterior = false, dir = 1, offset = 0, swing = 1, id = null, frame = 0x9aa0a6, handle = true }) {
    const root = new THREE.Group(), panel = new THREE.Group(), t = 0.04, parts = [];
    const add = (px, py, pz, pw, ph, pd, m, r) => this.box(px, py, pz, pw, ph, pd, m, { into: parts, r });
    const metal = this.mat(0xb9bdc0, { shine: 60 });
    if (glass) {
      const fm = this.mat(frame, { shine: 40 }), pane = this.mat(0xbfe0ee, { transparent: true, opacity: 0.2, depthWrite: false, shine: 90 });
      add(0, h / 2, 0, w - 0.08, h - 0.08, 0.01, pane);
      add(0, 0.045, 0, w, 0.09, t, fm); add(0, h - 0.025, 0, w, 0.05, t, fm); add(-w / 2 + 0.022, h / 2, 0, 0.044, h, t, fm); add(w / 2 - 0.022, h / 2, 0, 0.044, h, t, fm); add(0, h * 0.42, 0, w, 0.03, t * 0.8, fm);
      add(dir > 0 ? -w / 2 + 0.022 : w / 2 - 0.022, h * 0.5, 0, 0.026, 0.2, t + 0.02, this.mat(0x2b2b2d));
    } else {
      add(0, h / 2, 0, w, h, t, mat);
      if (handle) for (const s of [-1, 1]) {
        if (kind === 'swing') { add(w / 2 - 0.07, h * 0.47, s * 0.028, 0.05, 0.2, 0.012, metal); add(w / 2 - 0.11, h * 0.48, s * 0.055, 0.13, 0.022, 0.022, metal, 0.008); if (exterior) add(w / 2 - 0.07, h * 0.6, s * 0.03, 0.045, 0.045, 0.02, metal, 0.01); } else { add(dir > 0 ? -w / 2 + 0.07 : w / 2 - 0.07, h * 0.48, s * 0.026, 0.03, 0.22, 0.012, metal, 0.005); }
      }
    }
    for (const m of mergeBy(parts)) { m.receiveShadow = true; m.castShadow = exterior && !glass; panel.add(m); }
    root.add(panel);
    const px = axis === 'x' ? c : fixed + offset, pz = axis === 'x' ? fixed + offset : c;
    root.position.set(px, y0, pz);
    if (axis === 'z') root.rotation.y = -Math.PI / 2;
    this.scene.add(root);
    const hw = axis === 'x' ? w / 2 : 0.06, hd = axis === 'x' ? 0.06 : w / 2;
    const col = this.addCollider(px - hw, px + hw, y0, y0 + h, pz - hd, pz + hd, !glass);
    const door = { kind, axis, c, w, y0, h, locked, name, exterior, dir, swing, open: 0, root, panel, col, pos: new THREE.Vector3(px, y0 + 1.05, pz), id: id || `${name}-${this.doors.length}`, glass, noticed: false, leftOpen: false };
    col.door = door;
    this.doors.push(door);
    return door;
  }

  setDoor(door, v) {
    door.open = Math.max(0, Math.min(1, v));
    if (door.kind === 'slide') door.panel.position.x = door.dir * door.open * door.w * 0.93;
    else { // 開き戸は端を軸に回す
      const hinge = -door.w / 2, a = door.swing * door.open * Math.PI * 0.52;
      door.panel.rotation.y = a; door.panel.position.x = hinge - hinge * Math.cos(a); door.panel.position.z = hinge * Math.sin(a);
    }
  }

  // 模様も光りもしない材質は、色を頂点に焼いて1つの材質にまとめる(描画の回数を減らす)
  bake(mat) {
    if (mat.map || mat.transparent || mat.vertexColors || mat.side !== THREE.FrontSide || mat.emissive?.getHex() || !(mat.isMeshLambertMaterial || mat.isMeshPhongMaterial)) return null;
    const id = mat.isMeshPhongMaterial ? (mat.shininess > 95 ? 115 : mat.shininess > 55 ? 75 : 40) : 0;
    if (!this.plain.has(id)) this.plain.set(id, lit(id ? new THREE.MeshPhongMaterial({ vertexColors: true, shininess: id, specular: 0x3a3a3a }) : new THREE.MeshLambertMaterial({ vertexColors: true })));
    return this.plain.get(id);
  }
  paint(g, color) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = color.r; a[i * 3 + 1] = color.g; a[i * 3 + 2] = color.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }

  // 動く物をまとめて描く。物1つ = 骨1本
  buildMovers() {
    const by = new Map(), flat = (g) => (g.index ? g.toNonIndexed() : g), n = this.movers.length;
    if (!n) return;
    for (const r of this.movers) {
      for (const [g0, m] of r.parts) {
        const g = flat(g0), p = this.bake(m), key = p || m; if (p) this.paint(g, m.color);
        const c = g.attributes.position.count, idx = new Uint16Array(c * 4), w = new Float32Array(c * 4); for (let i = 0; i < c; i++) { idx[i * 4] = r.id; w[i * 4] = 1; }
        g.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
        if (!by.has(key)) by.set(key, []); by.get(key).push(g);
      }
    }
    const bones = this.movers.map((r) => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; b.matrixWorld = r.matrix.makeTranslation(r.home); return b; });
    this.skeleton = new THREE.Skeleton(bones, this.movers.map((r) => new THREE.Matrix4().makeTranslation(-r.home.x, -r.home.y, -r.home.z)));
    const sphere = new THREE.Sphere(new THREE.Vector3(), 60);
    for (const [m, gs] of by) {
      const own = m.clone(); if (m.userData.wind) { own.onBeforeCompile = m.onBeforeCompile; const k = m.customProgramCacheKey(); own.customProgramCacheKey = () => k; } else lit(own); const mesh = new THREE.SkinnedMesh(mergeGeometries(gs, false), own); // 骨の有無で描き方が変わるので、材質は分ける
      mesh.geometry.boundingSphere = sphere; mesh.boundingSphere = sphere; mesh.frustumCulled = false; mesh.castShadow = !m.transparent; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      mesh.bind(this.skeleton, new THREE.Matrix4()); this.scene.add(mesh);
    }
    // 足元の影
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.blobs = new THREE.InstancedMesh(g, this.under, n); this.blobs.frustumCulled = false; this.blobs.renderOrder = -1; this.scene.add(this.blobs);
    for (const r of this.movers) this.blob(r, r.home.x, r.box.min.y + 0.004, r.home.z, r.blob ? r.blob[0] : 0, r.blob ? r.blob[1] : 0);
  }
  shardMat() { return this._shard || (this._shard = lit(new THREE.MeshPhongMaterial({ color: 0xffffff, flatShading: true, shininess: 60, specular: 0x3a3a3a }))); }
  blob(r, x, y, z, w, d) { const e = this.blobs.instanceMatrix.array, i = r.id * 16; e.fill(0, i, i + 16); e[i] = w; e[i + 5] = 1; e[i + 10] = d; e[i + 12] = x; e[i + 13] = y; e[i + 14] = z; e[i + 15] = 1; this.blobs.instanceMatrix.needsUpdate = true; }

  finalize() {
    this.buildMovers();
    const plain = new Map();
    for (const [mat, geos] of this.buckets) { const p = this.bake(mat); if (!p) continue; if (!plain.has(p)) plain.set(p, []); for (const g of geos) plain.get(p).push(this.paint(g.index ? g.toNonIndexed() : g, mat.color)); this.buckets.delete(mat); }
    for (const [p, geos] of plain) this.buckets.set(p, geos);
    for (const [mat, geos] of this.buckets) {
      const merged = mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)), false);
      if (!merged) throw new Error('結合できない形がある');
      const flat = mat === this.ao || mat === this.under, mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = !mat.transparent; mesh.receiveShadow = !flat;
      mesh.matrixAutoUpdate = false;
      if (flat) mesh.renderOrder = -1;
      this.scene.add(mesh);
    }
    this.buckets.clear();
  }

  // 足元の床の高さと種類
  ground(x, z, y) {
    let best = null;
    for (const s of this.surfaces) {
      if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
      const h = typeof s.h === 'function' ? s.h(x, z) : s.h;
      // 後から登録した面を優先(同じ高さなら上書き)
      if (h <= y + 0.5 && (!best || h >= best.h - 0.001)) best = { h, kind: s.kind };
    }
    return best || { h: 0, kind: 'grass' };
  }

  // プレイヤーが立てる高さ。床のほか、家具や塀の上にも乗れる。step = 足で上がれる段の高さ
  stand(x, z, y, step, loose) {
    let best = { h: -9, kind: 'grass' };
    for (const s of this.surfaces) { if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue; const h = typeof s.h === 'function' ? s.h(x, z) : s.h; if (h <= y + step + 0.04 && h >= best.h - 0.001) best = { h, kind: s.kind }; }
    if (best.h < -1) best = { h: 0, kind: 'grass' };
    for (const c of this.colliders) {
      if (c.door || c.pane || (c.dyn && !(loose && c.dyn.mass > 3))) continue;
      const h = c.top ?? c.y1; if (h <= best.h + 0.02 || h > y + step || c.y0 > h - 0.02) continue;
      if (x < c.x0 - 0.09 || x > c.x1 + 0.09 || z < c.z0 - 0.09 || z > c.z1 + 0.09) continue;
      best = { h, kind: c.wall && h > 2.5 && c.y1 - c.y0 < 0.5 ? best.kind : c.fence ? 'wall' : 'furniture', on: c };
    }
    return best;
  }
  // 頭の上の空き。天井や棚の下面までの高さ
  headroom(x, z, y) { let h = 99; for (const c of this.colliders) if (c.y0 > y + 0.7 && c.y0 < h && !c.dyn && x > c.x0 - 0.12 && x < c.x1 + 0.12 && z > c.z0 - 0.12 && z < c.z1 + 0.12) h = c.y0; return h; }

  // 丸い体(半径r)が入れる位置かどうか。step より低い物はまたげる。loose = 動く物は物理で押すので無視する
  blocked(x, z, feet, height, r, step = 0.46, loose = false) {
    const lo = feet + step, hi = feet + height;
    for (const c of this.colliders) {
      if ((loose && c.dyn) || (c.door && c.door.open > 0.72)) continue;
      if ((c.top ?? c.y1) <= lo || c.y0 >= hi) continue;
      const cx = x < c.x0 ? c.x0 : x > c.x1 ? c.x1 : x;
      const cz = z < c.z0 ? c.z0 : z > c.z1 ? c.z1 : z;
      if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return c;
    }
    return null;
  }

  // 視線が通るか
  los(a, b, skip = null, wallsOnly = false) {
    for (const c of this.colliders) {
      if (!c.opaque) continue;
      if (c.door) { if (c.door === skip || c.door.open > 0.5) continue; } else if (wallsOnly && !c.wall) continue;
      if (segBox(a.x, a.y, a.z, b.x, b.y, b.z, c)) return false;
    }
    return true;
  }

  wallsBetween(a, b) {
    let n = 0;
    for (const c of this.colliders) {
      if (!(c.wall || (c.door && c.door.open < 0.5 && c.opaque))) continue;
      if (segBox(a.x, a.y, a.z, b.x, b.y, b.z, c)) n++;
    }
    return n;
  }
}
