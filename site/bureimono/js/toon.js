// 太いふちどりのアニメ風3Dを作る道具。形はすべてここの基本図形から組み立てる。
import * as THREE from '../vendor/three.module.min.js';
export { THREE };

const INK = 0x1a1410;
const ramp = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 222, 222, 222, 255, 255, 255, 255, 255]), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;

const mats = new Map();
export function toon(color, opt = {}) {
  const key = opt.map ? '' : color + JSON.stringify(opt);
  if (!opt.map && mats.has(key)) return mats.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...opt });
  if (!opt.map) mats.set(key, m);
  return m;
}
export function flat(color, opt = {}) {
  const key = opt.map ? '' : 'f' + color + JSON.stringify(opt);
  if (!opt.map && mats.has(key)) return mats.get(key);
  const m = new THREE.MeshBasicMaterial({ color, ...opt });
  if (!opt.map) mats.set(key, m);
  return m;
}

// ふちどり：裏面を法線方向に押し出す。遠くでも線が消えすぎず、近くでも太すぎないように距離で調整する。
const inkMats = new Map();
export function ink(width = 1, color = INK, baked = false) {
  const key = width + ':' + color + baked;
  if (inkMats.has(key)) return inkMats.get(key);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { w: { value: width * 0.0042 }, c: { value: new THREE.Color(color) } },
    vertexShader: `uniform float w; attribute vec3 sn;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        vec3 n = (modelViewMatrix * vec4(sn,0.)).xyz; ${baked ? '' : 'n = normalize(n);'}
        float d = clamp(-p.z, .35, 7.);
        p.xyz += n * w * (0.55 + d * 0.9);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `uniform vec3 c; void main(){ gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  });
  m.userData = { width, color };
  inkMats.set(key, m);
  return m;
}

// 角ばった形でもふちどりが割れないように、同じ位置の法線を平均する
export function smoothNormals(geo) {
  if (geo.attributes.sn) return geo;
  const p = geo.attributes.position, n = geo.attributes.normal, map = new Map();
  const k = i => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
  for (let i = 0; i < p.count; i++) {
    const key = k(i), v = map.get(key) || [0, 0, 0];
    v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i);
    map.set(key, v);
  }
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = map.get(k(i)), l = Math.hypot(...v) || 1;
    out[i * 3] = v[0] / l; out[i * 3 + 1] = v[1] / l; out[i * 3 + 2] = v[2] / l;
  }
  geo.setAttribute('sn', new THREE.BufferAttribute(out, 3));
  return geo;
}

const geos = new Map();
const cached = (key, make) => { if (!geos.has(key)) geos.set(key, smoothNormals(make())); return geos.get(key); };
export const G = {
  box: (w, h, d) => cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  sphere: (r = 1, s = 20) => cached(`s${r},${s}`, () => new THREE.SphereGeometry(r, s, Math.round(s * 0.7))),
  dome: (r = 1, s = 20, a = 0.5) => cached(`d${r},${s},${a}`, () => new THREE.SphereGeometry(r, s, 10, 0, Math.PI * 2, 0, Math.PI * a)),
  cyl: (a, b, h, s = 16) => cached(`c${a},${b},${h},${s}`, () => new THREE.CylinderGeometry(a, b, h, s)),
  cap: (r, l, s = 12) => cached(`p${r},${l},${s}`, () => new THREE.CapsuleGeometry(r, l, 5, s)),
  torus: (r, t, a = Math.PI * 2, s = 20) => cached(`t${r},${t},${a},${s}`, () => new THREE.TorusGeometry(r, t, 8, s, a)),
  cone: (r, h, s = 12) => cached(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s)),
  lathe: (pts, s = 18) => cached('l' + pts.flat(), () => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), s)),
  round: (w, h, d, r = 0.05) => cached(`r${w},${h},${d},${r}`, () => {
    const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI);
    s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
    const b = Math.min(r, d / 2) * 0.6;
    const g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelSize: b * 0.6, bevelThickness: b, bevelSegments: 2, curveSegments: 5 });
    g.translate(0, 0, -(d - b * 2) / 2);
    return g;
  }),
};

/** 図形を1つ作る。o: {p:[x,y,z], r:[x,y,z], s:数 or [x,y,z], line:線の太さ(0で線なし), flat:影なし} */
export function part(parent, geo, color, o = {}) {
  const m = new THREE.Mesh(geo, color?.isMaterial ? color : o.flat ? flat(color) : toon(color));
  if (o.p) m.position.set(...o.p);
  if (o.r) m.rotation.set(...o.r);
  if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s);
  const line = o.line ?? 1;
  if (line) {
    smoothNormals(geo);
    const l = new THREE.Mesh(geo, ink(line, o.ink));
    l.userData.ink = true;
    m.add(l);
  }
  parent?.add(m);
  return m;
}
export function group(parent, p, r) {
  const g = new THREE.Group();
  if (p) g.position.set(...p);
  if (r) g.rotation.set(...r);
  parent?.add(g);
  return g;
}

/** 動かない物をまとめて描画回数を減らす（色は頂点に焼きこむ） */
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), solid = [], lines = new Map(), kill = [];
  root.traverse(o => {
    if (!o.isMesh) return;
    let q = o; while (q && q !== root) { if (q.userData.live) return; q = q.parent; }
    if (o.material.map || o.material.transparent) return;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    if (o.userData.ink) { const u = o.material.userData, a = lines.get(u.color) || []; a.push([o.geometry, m, u.width]); lines.set(u.color, a); }
    else if (o.material.isMeshToonMaterial) solid.push([o.geometry, m, o.material.color]);
    else return;
    kill.push(o);
  });
  const merge = (list, withColor) => {
    let n = 0, ni = 0;
    for (const [g] of list) { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = withColor && new Float32Array(n * 3), idx = new Uint32Array(ni);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0, oi = 0;
    for (const [g, m, c] of list) {
      const P = g.attributes.position, N = withColor ? g.attributes.normal : g.attributes.sn;
      nm.getNormalMatrix(m);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(pos, (o + i) * 3);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().multiplyScalar(withColor ? 1 : c).toArray(nor, (o + i) * 3);
        if (col) c.toArray(col, (o + i) * 3);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[oi++] = g.index.getX(i) + o;
      else for (let i = 0; i < P.count; i++) idx[oi++] = i + o;
      o += P.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute(withColor ? 'normal' : 'sn', new THREE.BufferAttribute(nor, 3));
    if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    return out;
  };
  for (const o of kill) {
    if (o.userData.ink) o.parent?.remove(o);
    else { const keep = o.children.filter(c => !c.userData.ink); if (keep.length) { o.geometry = new THREE.BufferGeometry(); } else o.parent?.remove(o); }
  }
  if (solid.length) root.add(new THREE.Mesh(merge(solid, true), new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp })));
  for (const [color, list] of lines) root.add(new THREE.Mesh(merge(list, false), ink(1, color, true)));
  return root;
}

/** 手描きの柄を貼る */
export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
