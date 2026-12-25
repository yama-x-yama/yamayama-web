// 素材の質感。模様の画像がない物(小物、家具の金具、お宝など)は、色と質感を頂点に焼いて1つの材質にまとめ、
// 布目・革・釉薬・木目などの細かいでこぼこと、まわりの映り込みを付ける。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRng } from './util.js';
import { labelTexture } from './labels.js';

// 質感の種類。mat(色, { kind: 'glaze' }) のように使う
export const KIND = { plain: 0, glaze: 1, weave: 2, leather: 3, brushed: 4, wood: 5, rough: 6, fur: 7, skin: 8, paper: 9, label: 10 };

// ---------- こまかい模様(4つの模様を1枚に) R:布目 G:革のしぼ B:細かいむら A:大きいむら ----------
let grainTex = null;
function grain() {
  if (grainTex) return grainTex;
  const n = 256, d = new Uint8Array(n * n * 4), r = makeRng(77);
  const lattice = (cells) => { const v = Array.from({ length: cells * cells }, () => r()); return (x, y) => { const X = x / n * cells, Y = y / n * cells, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g), at = (a, b) => v[(b % cells) * cells + (a % cells)]; return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t; }; };
  const fine = [32, 64, 128].map(lattice), wide = [4, 8, 16, 32].map(lattice);
  // 革のしぼ:つぶ同士のあいだがくぼむ
  const cells = 26, pts = Array.from({ length: cells * cells }, (_, i) => [(i % cells + 0.15 + r() * 0.7), (Math.floor(i / cells) + 0.15 + r() * 0.7)]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4;
    const a = Math.floor(x / 8), b = Math.floor(y / 8), over = (a + b) % 2, u = (x % 8 + 0.5) / 8 - 0.5, v = (y % 8 + 0.5) / 8 - 0.5, bump = (w) => Math.sqrt(Math.max(0, 1 - 3.6 * w * w));
    d[i] = 255 * Math.min(1, over ? bump(v) * (0.62 + 0.38 * bump(u)) : bump(u) * (0.5 + 0.38 * bump(v)));
    const cx = x / n * cells, cy = y / n * cells, ci = Math.floor(cx), cj = Math.floor(cy); let d1 = 9, d2 = 9;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const px = (ci + p + cells) % cells, py = (cj + q + cells) % cells, [sx, sy] = pts[py * cells + px], dx = sx - px + ci + p - cx, dy = sy - py + cj + q - cy, e = Math.hypot(dx, dy); if (e < d1) { d2 = d1; d1 = e; } else if (e < d2) d2 = e; }
    d[i + 1] = 255 * Math.min(1, (d2 - d1) * 2.2);
    d[i + 2] = 255 * (fine[0](x, y) * 0.45 + fine[1](x, y) * 0.33 + fine[2](x, y) * 0.22);
    d[i + 3] = 255 * (wide[0](x, y) * 0.42 + wide[1](x, y) * 0.3 + wide[2](x, y) * 0.18 + wide[3](x, y) * 0.1);
  }
  grainTex = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping; grainTex.magFilter = THREE.LinearFilter; grainTex.minFilter = THREE.LinearMipmapLinearFilter; grainTex.generateMipmaps = true; grainTex.anisotropy = 4; grainTex.needsUpdate = true;
  return grainTex;
}

// ---------- 映り込み用の、ぼんやりした部屋(窓、灯り、床) ----------
let roomTex = null;
function room() {
  if (roomTex) return roomTex;
  const n = 64, side = (k) => {
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
    if (k === 2) { g.fillStyle = '#a9a6a0'; g.fillRect(0, 0, n, n); const q = g.createRadialGradient(32, 32, 3, 32, 32, 22); q.addColorStop(0, '#ffffff'); q.addColorStop(0.45, '#fffdf6'); q.addColorStop(0.6, '#c9c4ba'); q.addColorStop(1, 'rgba(169,166,160,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); } else if (k === 3) { g.fillStyle = '#4a423a'; g.fillRect(0, 0, n, n); const q = g.createRadialGradient(32, 32, 6, 32, 32, 40); q.addColorStop(0, '#6a5e52'); q.addColorStop(1, '#3c352f'); g.fillStyle = q; g.fillRect(0, 0, n, n); } else {
      const q = g.createLinearGradient(0, 0, 0, n); q.addColorStop(0, '#a29e97'); q.addColorStop(0.46, '#8d877d'); q.addColorStop(0.54, '#5b5249'); q.addColorStop(1, '#40382f'); g.fillStyle = q; g.fillRect(0, 0, n, n);
      if (k === 4 || k === 0) { const x = k === 4 ? 12 : 20, w = k === 4 ? 36 : 22; g.fillStyle = '#ffffff'; g.fillRect(x, 11, w / 2 - 1.5, 27); g.fillRect(x + w / 2 + 1.5, 11, w / 2 - 1.5, 27); } else if (k === 1) { g.fillStyle = '#4e463e'; g.fillRect(16, 14, 15, 40); g.fillStyle = '#b9b4aa'; g.fillRect(38, 17, 12, 9); } else { g.fillStyle = '#6b625a'; g.fillRect(8, 26, 40, 22); }
    }
    return c;
  };
  roomTex = new THREE.CubeTexture([0, 1, 2, 3, 4, 5].map(side)); roomTex.generateMipmaps = true; roomTex.minFilter = THREE.LinearMipmapLinearFilter; roomTex.colorSpace = THREE.NoColorSpace; roomTex.needsUpdate = true;
  return roomTex;
}

export const FIN = { finTex: { value: null }, finEnv: { value: null }, finLabel: { value: null } };

// world.js の灯りの直しに続けて、質感を足す
export function finishShader(shader) {
  FIN.finTex.value ||= grain(); FIN.finEnv.value ||= room(); FIN.finLabel.value ||= labelTexture(); Object.assign(shader.uniforms, FIN);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 fin; varying vec4 vFin; varying vec3 vObj, vObjN;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFin = fin * 255.0; vObj = position; vObjN = normal;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
varying vec4 vFin; varying vec3 vObj, vObjN; uniform sampler2D finTex, finLabel; uniform samplerCube finEnv;
float finH = 0.0, finGloss = 0.0, finMetal = 0.0, finKind = 0.0, finFuzz = 0.0;
vec4 finSample( vec3 p, vec3 w ) { return texture2D( finTex, p.zy ) * w.x + texture2D( finTex, p.xz ) * w.y + texture2D( finTex, p.xy ) * w.z; }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
finGloss = vFin.x / 255.0; finMetal = vFin.y / 255.0; float finZ = floor( vFin.z + 0.5 ), finAx = mod( finZ, 4.0 ); finKind = floor( finZ / 4.0 );
if ( finKind > 9.5 ) { vec4 t = texture2D( finLabel, vColor.rg ); if ( t.a < 0.5 ) discard; diffuseColor.rgb = t.rgb; }
else if ( finKind > 0.5 ) {
  vec3 w = pow( abs( normalize( vObjN ) ), vec3( 6.0 ) ); w /= w.x + w.y + w.z;
  if ( finKind < 1.5 ) { // 釉薬:色のたまりと、鉄の小さな点
    vec4 a = finSample( vObj * 3.1, w ), b = finSample( vObj * 9.0 + 0.37, w ); float sp = smoothstep( 0.71, 0.79, b.b );
    diffuseColor.rgb *= ( 0.74 + 0.52 * a.a ) * ( 1.0 - 0.55 * sp ); finH = a.b * 0.0016 + b.a * 0.0011; finGloss *= 0.82 + 0.3 * a.a;
  } else if ( finKind < 2.5 ) { // 布
    vec4 a = finSample( vObj * 11.0, w ), b = finSample( vObj * 1.7, w ); diffuseColor.rgb *= ( 0.7 + 0.38 * a.r ) * ( 0.88 + 0.24 * b.a ); finH = a.r * 0.0011; finFuzz = 0.35;
  } else if ( finKind < 3.5 ) { // 革
    vec4 a = finSample( vObj * 7.0, w ), b = finSample( vObj * 2.3, w ); diffuseColor.rgb *= ( 0.8 + 0.24 * a.g ) * ( 0.8 + 0.4 * b.a ); finH = a.g * 0.0011; finGloss *= 0.6 + 0.5 * a.g;
  } else if ( finKind < 5.5 ) { // 金属の磨き目、木目:軸の向きに引きのばす
    vec3 st = finAx < 0.5 ? vec3( 0.06, 1.0, 1.0 ) : finAx < 1.5 ? vec3( 1.0, 0.06, 1.0 ) : vec3( 1.0, 1.0, 0.06 ); bool wd = finKind > 4.5;
    vec4 a = finSample( vObj * st * ( wd ? 5.0 : 9.0 ), w ), b = finSample( vObj * st * 1.4 + 0.2, w );
    if ( wd ) { float g = fract( b.a * 7.0 ); g = smoothstep( 0.0, 0.25, g ) * smoothstep( 1.0, 0.55, g ); diffuseColor.rgb *= ( 0.66 + 0.34 * a.b + 0.3 * g ); finH = a.b * 0.0007 + g * 0.0005; } else { diffuseColor.rgb *= 0.86 + 0.26 * a.b; finH = a.b * 0.00035; }
  } else if ( finKind < 6.5 ) { // 素焼き、石、鋳物
    vec4 a = finSample( vObj * 6.0, w ), b = finSample( vObj * 1.9, w ); diffuseColor.rgb *= ( 0.76 + 0.42 * a.b ) * ( 0.8 + 0.4 * b.a ); finH = a.b * 0.0022;
  } else if ( finKind < 7.5 ) { // 毛、起毛した布
    vec4 a = finSample( vObj * 14.0, w ), b = finSample( vObj * 4.0, w ); diffuseColor.rgb *= ( 0.68 + 0.5 * a.b ) * ( 0.86 + 0.28 * b.a ); finH = a.b * 0.0024 + a.g * 0.0008; finFuzz = 1.0;
  } else if ( finKind < 8.5 ) { vec4 a = finSample( vObj * 5.0, w ); diffuseColor.rgb *= 0.95 + 0.1 * a.a; finH = a.b * 0.0004; finFuzz = 0.25; // 肌
  } else { vec4 a = finSample( vObj * 4.0, w ); diffuseColor.rgb *= 0.92 + 0.14 * a.a; finH = a.b * 0.0004; } // 紙
}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if ( finH > 0.0 ) {
  vec3 sp = - vViewPosition, sx = dFdx( sp ), sy = dFdy( sp ); vec2 dh = vec2( dFdx( finH ), dFdy( finH ) ); dh = clamp( dh, -0.55 * vec2( length( sx ), length( sy ) ), 0.55 * vec2( length( sx ), length( sy ) ) );
  vec3 r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 ) * faceDirection; normal = normalize( abs( det ) * normal - sign( det ) * ( dh.x * r1 + dh.y * r2 ) );
}`)
    .replace('#include <lights_phong_fragment>', `#include <lights_phong_fragment>
material.specularShininess = mix( 6.0, 150.0, finGloss * finGloss ); material.specularStrength = finGloss * ( 0.35 + 1.4 * finGloss ); material.specularColor = mix( vec3( 0.16 ), diffuseColor.rgb * 1.5, finMetal );`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{
  float lum = dot( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3( 0.3333 ) ) / max( 0.02, dot( diffuseColor.rgb, vec3( 0.3333 ) ) );
  vec3 vd = normalize( vViewPosition ); float nv = saturate( dot( normal, vd ) ), fr = pow( 1.0 - nv, 5.0 );
  if ( finGloss > 0.04 ) {
    vec3 rd = ( vec4( reflect( - vd, normal ), 0.0 ) * viewMatrix ).xyz, e = textureCube( finEnv, rd, ( 1.0 - finGloss ) * 5.0 ).rgb; e = e * e * 3.4;
    vec3 f = mix( vec3( ( 0.045 + 0.75 * fr ) * finGloss ), diffuseColor.rgb * ( 1.0 - 0.3 * nv ) + fr * 0.4, finMetal ), s = e * f * lum;
    reflectedLight.directDiffuse *= 1.0 - 0.82 * finMetal; reflectedLight.indirectDiffuse *= 1.0 - 0.82 * finMetal; reflectedLight.indirectSpecular += s;
#ifdef FIN_GLASS
    diffuseColor.a = min( 1.0, diffuseColor.a + dot( s + reflectedLight.directSpecular, vec3( 0.4 ) ) + fr * 0.3 );
#endif
  }
  if ( finFuzz > 0.0 ) reflectedLight.indirectDiffuse += diffuseColor.rgb * lum * pow( 1.0 - nv, 3.0 ) * finFuzz * 0.7;
  totalEmissiveRadiance += diffuseColor.rgb * vFin.w / 255.0 * 1.6;
}`);
}

// ---------- 色と質感を頂点に焼く ----------
// 焼いてよい材質なら、まとめ先の種類を返す
export function bakeKind(mat) {
  const f = mat.userData.fin; if (!f || mat.userData.live) return null;
  return mat.transparent ? 'glass' : mat.side === THREE.DoubleSide ? 'both' : 'solid';
}
export function paint(g0, mat) {
  const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count, f = mat.userData.fin, glass = mat.transparent, uv = f.kind === KIND.label ? g.attributes.uv : null, tint = g.attributes.tint, k = glass ? 4 : 3, c = new Float32Array(n * k), q = new Uint8Array(n * 4), col = mat.color;
  // 木目と磨き目は、いちばん長い向きに沿わせる
  let ax = 0; if (f.kind === 5 || f.kind === 4) { g.computeBoundingBox(); const b = g.boundingBox, s = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]; ax = s.indexOf(Math.max(...s)); }
  for (let i = 0; i < n; i++) { if (uv) { c[i * k] = uv.getX(i); c[i * k + 1] = uv.getY(i); } else { const t = tint ? [tint.getX(i), tint.getY(i), tint.getZ(i)] : [col.r, col.g, col.b]; c[i * k] = t[0]; c[i * k + 1] = t[1]; c[i * k + 2] = t[2]; } if (glass) c[i * k + 3] = mat.opacity; q[i * 4] = f.gloss * 255; q[i * 4 + 1] = f.metal * 255; q[i * 4 + 2] = f.kind * 4 + ax; q[i * 4 + 3] = f.glow * 255; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', g.attributes.normal); o.setAttribute('color', new THREE.BufferAttribute(c, k)); o.setAttribute('fin', new THREE.BufferAttribute(q, 4, true));
  if (g.attributes.skinIndex) { o.setAttribute('skinIndex', g.attributes.skinIndex); o.setAttribute('skinWeight', g.attributes.skinWeight); }
  return o;
}

// 1つにまとめた材質(家を建て直しても使い回す)
const pool = new Map();
export function paintMat(kind, patch, copy = '') {
  const id = kind + copy; if (pool.has(id)) return pool.get(id);
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffffff, shininess: 30, ...(kind === 'glass' ? { transparent: true, depthWrite: false, side: THREE.DoubleSide } : kind === 'both' ? { side: THREE.DoubleSide } : {}) });
  m.defines = { FINISH: 1, ...(kind === 'glass' ? { FIN_GLASS: 1 } : {}) };
  m.onBeforeCompile = (s) => { patch(s); finishShader(s); }; m.customProgramCacheKey = () => 'fin-' + kind; m.userData.keep = true; m.userData.paint = kind; pool.set(id, m); return m;
}

// 部品 [[形, 材質], ...] を、できるだけ少ないメッシュにまとめる
export function fuse(list, patch) {
  const by = new Map(), out = [];
  for (const [g, m] of list) { const k = m.isMaterial && bakeKind(m), key = k ? paintMat(k, patch) : m; if (!by.has(key)) by.set(key, []); by.get(key).push(k ? paint(g, m) : g.index ? g.toNonIndexed() : g); }
  for (const [m, gs] of by) { const g = mergeGeometries(gs, false); if (!g) throw new Error('結合できない形がある'); out.push(new THREE.Mesh(g, m)); }
  return out;
}
