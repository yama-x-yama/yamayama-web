// ONSEN の世界：脱衣所・洗い場・雪の露天風呂・休けい所。人形、講師の登場、ぶっ飛び
// 決まり：はだかの体は描かない。人形は、浴衣・胸からひざまでのタオル・にごり湯に肩まで、のどれか
import { THREE, G, part, group, flat, toon, bake, canvasTex } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame, hands } from './core.js';
import { audio } from './audio.js';
import { flash } from './ui.js';
import { C, common, full, jump, pop, land, STAND, run, puff, debris, flyStar, splat, only } from './stage.js';
export * from './stage.js';

export const O = {};                 // このステージの物
export const WY = 0.16;              // 湯の高さ
export const soak = (s = 1) => WY - 1.12 * s; // 肩までつかる時の、足もとの高さ
const WOOD = 0xa8683a, DARK = 0x5f3820, PALE = 0xdcae74, SNOW = 0xf7fbff, WATER = 0xd3f0ec, ROCK = [0x7d828e, 0x6a6f7c, 0x8f949e], YEL = 0xffd02b, SKIN = 0xf3c49a, FUR = 0xb39c80, NAVY = 0x3f6fae;
const PI = Math.PI;

// ================================================================ 水の音（audio.js に水の音がないので、ここで合成する）
let ac = null, out = null, buf = null;
function sound() {
  if (audio.muted || document.hidden) return null;
  try {
    if (!ac) {
      ac = new (globalThis.AudioContext || globalThis.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.42; out.connect(ac.destination);
      buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {}); return ac.state === 'running' ? ac : null;
  } catch { return null; }
}
addEventListener('pointerdown', () => { if (O.root?.visible) sound(); }, true);
function hiss(f0, f1, len, vol, t = 0, type = 'bandpass') {
  const a = sound(); if (!a) return; const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), n = a.currentTime + t;
  s.buffer = buf; s.loop = true; f.type = type; f.Q.value = 0.7; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + len);
  g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(vol, n + 0.015); g.gain.exponentialRampToValueAtTime(0.001, n + len); s.connect(f).connect(g).connect(out); s.start(n, Math.random()); s.stop(n + len + 0.05);
}
function blip(f0, f1, len, vol, t = 0) {
  const a = sound(); if (!a) return; const s = a.createOscillator(), g = a.createGain(), n = a.currentTime + t; s.frequency.setValueAtTime(f0, n); s.frequency.exponentialRampToValueAtTime(f1, n + len);
  g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.001, n + len); s.connect(g).connect(out); s.start(n); s.stop(n + len + 0.05);
}
export const wet = {
  splash(k = 1) { hiss(2600, 420, 0.35 + 0.35 * k, 0.5 * Math.min(1.5, 0.5 + k * 0.5)); blip(190, 55, 0.2 + 0.15 * k, 0.5 * Math.min(1.4, k)); for (let i = 0; i < 4; i++) blip(500 + i * 130, 1100 + i * 160, 0.06, 0.12, 0.2 + i * 0.07); },
  bubble(n = 5) { for (let i = 0; i < n; i++) blip(240 + Math.random() * 260, 700 + Math.random() * 500, 0.07, 0.28, i * 0.08); },
  drip() { blip(900, 1900, 0.06, 0.35); },
  spray(len = 1) { hiss(3200, 1500, len, 0.4, 0, 'highpass'); },
};

// ================================================================ しぶき・湯気・雪
let dn = 0;
const nextDrop = col => { const m = O.drops[dn++ % O.drops.length]; m.material = toon(col); return m; }, gone = m => () => { m.visible = false; };
/** しぶき。p:場所, n:数, k:大きさ */
export function splash(p, n = 12, k = 1, col = 0xe6fbfb) {
  wet.splash(k);
  for (let i = 0; i < n; i++) {
    const m = nextDrop(col), a = Math.random() * 6.28, r = (0.6 + Math.random() * 1.3) * k, up = (2.2 + Math.random() * 2.4) * k ** 0.6; m.visible = true; m.scale.setScalar(k ** 0.5 * (0.6 + Math.random() * 0.9));
    tween(0.75, t => { const s = t * 0.75; m.position.set(p[0] + Math.cos(a) * r * s, p[1] + up * s - 5.6 * s * s, p[2] + Math.sin(a) * r * s); }, ease.lin).then(gone(m), gone(m));
  }
}
/** 上から下へ落ちる水（桶の湯） */
export function pour(p, n = 10, col = 0xbfeef2) {
  wet.splash(0.7);
  for (let i = 0; i < n; i++) {
    const m = nextDrop(col), x = p[0] + (Math.random() - 0.5) * 0.4, z = p[2] + (Math.random() - 0.5) * 0.3, d = i * 0.02; m.scale.setScalar(1.1 + Math.random());
    tween(0.45 + d, t => { const s = Math.max(0, t * (0.45 + d) - d); m.visible = s > 0; m.position.set(x + (x - p[0]) * s * 3, p[1] - 5.5 * s * s - s, z); }, ease.lin).then(gone(m), gone(m));
  }
}
let steamMat = null;
function steam(g, list) {
  steamMat ||= new THREE.SpriteMaterial({ map: canvasTex(64, 64, (c, w) => { const q = c.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(0.55, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, opacity: 0.55 });
  const S = list.map(([x, y, z, s]) => { const m = new THREE.Sprite(steamMat); m.position.set(x, y, z); m.scale.set(s * 1.5, s, 1); g.add(m); return [m, x, y, s, Math.random() * 6]; }); let t = 0;
  onFrame(dt => { if (!g.visible) return; t += dt; for (const [m, x, y, s, a] of S) { m.position.x = x + Math.sin(t * 0.4 + a) * 0.25; m.position.y = y + Math.sin(t * 0.55 + a * 2) * 0.14; m.scale.y = s * (1 + Math.sin(t * 0.7 + a) * 0.12); } });
}
function snowfall(g, [X, Y, Z]) {
  const n = 130, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - 0.5) * X; a[i * 3 + 1] = Math.random() * Y; a[i * 3 + 2] = 1 - Z * Math.random(); }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(a, 3)); const m = new THREE.Points(ge, new THREE.PointsMaterial({ map: canvasTex(32, 32, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(16, 16, 15, 0, 7); c.fill(); }), alphaTest: 0.4, size: 0.06 })); m.frustumCulled = false; g.add(m); let t = 0;
  onFrame(dt => { if (!g.visible) return; t += dt; for (let i = 0; i < n; i++) { a[i * 3 + 1] -= dt * (0.45 + (i % 5) * 0.09); a[i * 3] += Math.sin(t + i) * dt * 0.12; if (a[i * 3 + 1] < 0) a[i * 3 + 1] = Y; } ge.attributes.position.needsUpdate = true; });
}

// ================================================================ 人形
const sheet = (d, c, low, hi = 0.42) => part(d.body, G.lathe([[0.27, low], [0.325, low], [0.315, 0], [0.305, 0.14], [0.285, 0.33], [0.262, hi], [0.2, hi + 0.01]]), c, { s: [1, 1, 0.86] });
const towelWrap = d => { sheet(d, 0xffffff, -0.36); part(d.body, G.box(0.05, 0.5, 0.02), 0xdfe8ec, { p: [0.12, 0.05, 0.258], r: [-0.03, 0, 0.06], line: 0.4 }); };
/** 浴衣。d.fold(1)=左が上（正しい）、d.fold(-1)=右が上 */
function yukataOn(d, c, obi = 0xd8432f, seated) {
  if (!seated) sheet(d, c, -0.56, 0.4); part(d.body, G.cyl(0.305, 0.312, 0.13, 20), obi, { p: [0, 0.13, 0], s: [1, 1, 0.86] });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = seated ? 0.3 : -0.42 + (i % 5) * 0.17; if (Math.abs(y - 0.13) > 0.1) part(d.body, G.sphere(0.034, 8), 0xffffff, { p: [Math.sin(a) * 0.29, y, Math.cos(a) * 0.255], s: [1, 1, 0.5], line: 0 }); }
  const V = [1, -1].map(s => { const g = group(d.body); g.userData.live = true; part(g, G.box(0.075, 0.46, 0.03), 0xffffff, { p: [s * 0.045, 0.37, 0.232], r: [-0.3, 0, s * -0.42], line: 0.8 }); part(g, G.box(0.06, 0.26, 0.026), 0xe8ebf2, { p: [s * -0.09, 0.45, 0.2], r: [-0.3, 0, s * 0.42], line: 0.6 }); return g; });
  d.fold = s => { V[0].visible = s > 0; V[1].visible = s < 0; }; d.fold(1);
}
/** 頭の上の、たたんだタオル */
export const headTowel = d => { const g = d.headTowel = group(d.head, [0, 0.29, 0.01]); g.userData.live = true; part(g, G.round(0.34, 0.24, 0.075, 0.04), 0xffffff, { r: [-PI / 2, 0, 0] }); part(g, G.box(0.05, 0.08, 0.245), 0x3f86c4, { p: [0.1, 0, 0], line: 0.2 }); bake(g); return g; };
const foamHat = h => { const g = group(h, [0, 0.2, -0.02]); g.userData.live = true; for (const [x, y, z, r] of [[0, 0.1, 0, 0.17], [-0.15, 0, 0.05, 0.13], [0.15, 0.01, 0.05, 0.13], [0, 0.0, 0.14, 0.12], [0.03, 0.24, 0, 0.1], [0, 0, -0.16, 0.15]]) part(g, G.sphere(r, 12), 0xffffff, { p: [x, y, z] }); bake(g); return g; };
const GRAY = 0xeceae6, OLD = [
  { hairColor: GRAY, browColor: GRAY, brow: 2, skin: 0xf0bd92, hair: (h, c) => { for (const s of [-1, 1]) { part(h, G.sphere(0.11), c, { p: [s * 0.235, 0.0, -0.06], s: [0.7, 1.2, 1.2] }); part(h, G.sphere(0.055), c, { p: [s * 0.055, -0.088, 0.255], s: [1.5, 0.6, 0.6], r: [0, 0, s * -0.3], line: 0.6 }); } part(h, G.sphere(0.2), c, { p: [0, -0.04, -0.13], s: [1.15, 0.8, 0.8] }); } },
  { hairColor: 0xf7f5f0, browColor: 0xf7f5f0, brow: 1.7, skin: 0xe9b489, hair: (h, c) => { part(h, G.cone(0.15, 0.46, 12), c, { p: [0, -0.34, 0.14], r: [PI, 0, 0] }); for (const s of [-1, 1]) { part(h, G.sphere(0.1), c, { p: [s * 0.17, -0.18, 0.13], s: [1, 1.2, 0.9] }); part(h, G.cap(0.03, 0.1, 8), c, { p: [s * 0.075, -0.09, 0.26], r: [0, 0, s * -1.2], line: 0.6 }); } part(h, G.sphere(0.23), c, { p: [0, 0.0, -0.11], s: [1.15, 1, 0.8] }); } },
  { hairColor: 0x8b8b90, browColor: 0x55555c, brow: 1.6, skin: 0xdca27a, hair: (h, c) => { part(h, G.dome(0.292, 22, 0.42), c, { p: [0, 0.045, -0.03], r: [-0.3, 0, 0] }); part(h, G.round(0.42, 0.3, 0.12, 0.05), c, { p: [0, 0.245, -0.02], r: [-PI / 2 + 0.05, 0, 0] }); } },
];
/** おじいさん。k:0〜2、dress:'soak'（湯の中）'stool'（洗い場で腰かけ）'floor'（浴衣ですわる） */
function gramps(k, dress) {
  const yk = [NAVY, 0x4d7a5c, 0x6a5a8e][k], sk = OLD[k].skin, sit = dress !== 'soak', robe = dress === 'floor';
  const d = P.doll({ ...OLD[k], sit, top: robe ? yk : sk, bottom: robe ? yk : dress === 'stool' ? 0xffffff : sk, shoes: sk, extra: d => {
    if (robe) yukataOn(d, yk, [0xe8c23a, 0x2a3558, 0xd8432f][k], true); else towelWrap(d);
    if (dress === 'soak') headTowel(d);
    if (dress === 'stool') { for (const s of [-1, 1]) { part(d.root, G.cap(0.085, 0.14), sk, { p: [s * 0.15, 0.0, 0.4] }); part(d.root, G.sphere(0.1), sk, { p: [s * 0.15, -0.16, 0.47], s: [0.9, 0.6, 1.4] }); } d.foam = foamHat(d.head); }
  } });
  if (dress === 'soak') d.legs.forEach(l => { l.visible = false; }); return d;
}
export function monkey(o = {}) {
  const d = P.doll({ skin: 0xe8806c, top: FUR, bottom: FUR, shoes: 0x8a7560, glove: 0x8a7560, scale: 0.62, browColor: 0x7a644e, brow: 1.3, ...o, hair: h => {
    part(h, G.sphere(0.32, 22), FUR, { p: [0, 0.035, -0.11], s: [1.06, 1.05, 0.9] }); part(h, G.sphere(0.12, 12), FUR, { p: [0, 0.25, 0.1], s: [1.5, 0.6, 0.8] });
    for (const s of [-1, 1]) { part(h, G.sphere(0.12, 12), FUR, { p: [s * 0.25, -0.09, 0.03], s: [0.75, 1.3, 0.9] }); part(h, G.sphere(0.07, 10), 0xe8806c, { p: [s * 0.33, 0.06, -0.02], s: [0.6, 1, 0.8] }); }
  }, extra: d => { if (o.towel) headTowel(d); } });
  d.legs.forEach(bake); return d;
}
/** 服を変える：coat / towel / yukata / swim */
export function wear(k) {
  for (const f in O.fit) O.fit[f].root.visible = false; C.self = O.fit[k]; O.wearing = k;
  const c = toon(k === 'towel' || k === 'swim' ? SKIN : k === 'yukata' ? NAVY : P.COAT); for (const h of [hands.L, hands.R]) h.root.children[0].children.slice(0, 2).forEach(m => { m.material = c; }); return C.self;
}
/** 顔を赤くする（0〜1） */
export function redden(d, k) { d.head.traverse(m => { if (m.isMesh && m.material.vertexColors) m.material.color.setRGB(1, 1 - k * 0.62, 1 - k * 0.72); }); }

// ================================================================ 小物
const tile = (x, y, a, b, n = 8) => canvasTex(256, 256, (c, W) => { c.fillStyle = b; c.fillRect(0, 0, W, W); const s = W / n; c.fillStyle = a; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3); }, [x, y]);
export const label = (parent, text, w, h, o = {}) => part(parent, new THREE.PlaneGeometry(w, h), flat(0xffffff, { map: canvasTex(384, Math.round(384 * h / w), (c, W, H) => {
  c.fillStyle = o.bg ?? '#fff8e6'; c.fillRect(0, 0, W, H); c.strokeStyle = '#1a1410'; c.lineWidth = 10; c.strokeRect(0, 0, W, H); c.fillStyle = o.fg ?? '#1a1410'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const L = text.split('\n'), z = H / L.length * 0.7; c.font = `900 ${z}px Zen, "Arial Black", sans-serif`; L.forEach((s, i) => c.fillText(s, W / 2, H * (i + 0.5) / L.length + z * 0.05, W * 0.9));
}) }), { p: o.p, r: o.r, line: 0 });
/** 黄色い桶。raw:1 は、あとで親ごと bake する時 */
export const bucket = (parent, p, o = {}) => { const g = group(parent, p, o.r); part(g, G.lathe([[0, 0], [0.13, 0], [0.165, 0.16], [0.18, 0.16], [0.175, 0.13], [0.14, 0.02], [0, 0.02]], 20), YEL); part(g, G.torus(0.155, 0.012), 0xf0a81a, { p: [0, 0.09, 0], r: [PI / 2, 0, 0], line: 0.4 }); if (!o.raw) bake(g); return g; };
export function milk(parent, p, c = 0xffffff) { const g = group(parent, p); part(g, G.lathe([[0, 0], [0.045, 0], [0.048, 0.12], [0.028, 0.17], [0.032, 0.21], [0, 0.21]], 12), c, { line: 0.7 }); part(g, G.cyl(0.034, 0.034, 0.025, 12), 0x3f86c4, { p: [0, 0.215, 0], line: 0.4 }); return g; }
function rock(st, x, y, z, r, i, snow = 1) { part(st, G.sphere(r, 9), ROCK[i % 3], { p: [x, y, z], s: [1.2, 0.8, 1], r: [0, i * 1.7, 0] }); if (snow) part(st, G.dome(r * 0.86, 12, 0.5), SNOW, { p: [x, y + r * 0.42, z], s: [1.15, 0.55, 0.98], r: [0, i, 0], line: 0.7 }); }
function pine(st, x, z, k = 1) { part(st, G.cyl(0.12 * k, 0.16 * k, 1.2 * k, 8), 0x6d4a33, { p: [x, 0.6 * k, z] }); for (let i = 0; i < 3; i++) { part(st, G.cone((1.0 - i * 0.24) * k, 1.1 * k, 10), 0x3d7a58, { p: [x, (1.4 + i * 0.68) * k, z] }); part(st, G.cone((0.72 - i * 0.18) * k, 0.62 * k, 10), SNOW, { p: [x, (1.68 + i * 0.68) * k, z], line: 0.5 }); } }
function mountains(st, z) { for (const [x, h, r, c] of [[-6, 7, 6, 0x6f8fb5], [1, 9, 7, 0x7d9cc2], [8, 7.5, 6, 0x6786ab]]) { part(st, G.cone(r, h, 7), c, { p: [x, h / 2 - 1, z] }); part(st, G.cone(r * 0.46, h * 0.45, 7), SNOW, { p: [x, h - 1 - h * 0.222, z + 0.05], line: 0.6 }); } }

// ================================================================ 場所
/** 脱衣所 */
function dressing() {
  const g = group(null), r = { g, doors: {} }, st = group(g);
  const wood = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#d9a566'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a5a30'; c.lineWidth = 3; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * w / 8, 0); c.lineTo(i * w / 8, h); c.stroke(); } c.globalAlpha = 0.25; for (let i = 0; i < 20; i++) { c.beginPath(); c.moveTo(i * 13 + 4, 0); c.lineTo(i * 13 + 6, h); c.stroke(); } }, [2, 1]);
  part(g, new THREE.PlaneGeometry(6.4, 7), toon(0xffffff, { map: wood }), { p: [0, 0, 0.4], r: [-PI / 2, 0, 0], line: 0 });
  part(st, G.box(6.6, 1.3, 0.1), 0xf0e2bd, { p: [0, 2.85, -3.2] }); for (const s of [-1, 1]) part(st, G.box(0.1, 3.5, 7), 0xead9ae, { p: [s * 3.0, 1.75, 0.2] }); part(st, G.box(6.6, 0.1, 7), 0xcdb98a, { p: [0, 3.5, 0.2], line: 0 });
  // ロッカー（まん中に講師が入っている）
  part(st, G.box(5.9, 0.1, 0.8), DARK, { p: [0, 0.05, -2.8] }); part(st, G.box(5.9, 0.08, 0.85), DARK, { p: [0, 2.2, -2.8] }); part(st, G.box(5.9, 2.2, 0.06), 0x4a2c1a, { p: [0, 1.1, -3.16] });
  [-1.9, -0.95, 0, 0.95, 1.9].forEach((x, i) => {
    part(st, G.box(0.07, 2.1, 0.78), WOOD, { p: [x - 0.475, 1.12, -2.8] }); const live = i === 2 || i === 3, h = group(live ? g : st, [x - 0.43, 1.12, -2.4]);
    part(h, G.box(0.86, 2.02, 0.05), [0xc98a52, 0xd49a60][i % 2], { p: [0.43, 0, 0] }); part(h, G.sphere(0.035), 0xf2c230, { p: [0.76, 0, 0.05] }); for (let k = 0; k < 4; k++) part(h, G.box(0.4, 0.025, 0.02), DARK, { p: [0.43, 0.62 + k * 0.07, 0.03], line: 0.3 });
    if (live) { bake(h); r.doors[i === 2 ? 'mid' : 'right'] = h; } label(h, String(i + 6), 0.2, 0.16, { p: [0.43, 0.42, 0.032], bg: '#fff' });
  });
  part(st, G.box(0.07, 2.1, 0.78), WOOD, { p: [2.375, 1.12, -2.8] }); for (const [x, n] of [[-1.7, 3], [1.5, 2], [2.1, 3]]) for (let i = 0; i < n; i++) bucket(st, [x, 2.24 + i * 0.1, -2.7], { raw: 1 });
  label(st, 'HOT SPRING', 1.7, 0.42, { p: [0, 2.72, -3.13], bg: '#1d4f8f', fg: '#fff' });
  // せんぷうき
  const fan = group(st, [2.05, 0, -1.7], [0, -0.5, 0]); part(fan, G.cyl(0.2, 0.24, 0.06), 0xf2f4f0, { p: [0, 0.03, 0] }); part(fan, G.cyl(0.03, 0.03, 0.9), 0xf2f4f0, { p: [0, 0.5, 0] }); part(fan, G.torus(0.32, 0.018), 0x5fb0c9, { p: [0, 1.1, 0.06] }); for (let i = 0; i < 3; i++) part(fan, G.sphere(0.12, 10), 0x7fd0e4, { p: [Math.cos(i * 2.1) * 0.14, 1.1 + Math.sin(i * 2.1) * 0.14, 0.05], s: [1, 1, 0.25] });
  // タオルのワゴン
  const cart = r.cart = group(g, [-1.02, 0, -1.15]), cs = group(cart); part(cs, G.box(1.05, 0.62, 0.72), 0x3f86c4, { p: [0, 0.5, 0] }); part(cs, G.box(1.12, 0.07, 0.8), 0xdfe5ea, { p: [0, 0.83, 0] }); for (const x of [-1, 1]) for (const z of [-1, 1]) part(cs, G.sphere(0.07, 10), 0x2a2a30, { p: [x * 0.42, 0.09, z * 0.28] }); bake(cs); label(cart, 'CLEAN TOWELS', 0.8, 0.2, { p: [0, 0.52, 0.365], bg: '#fff', fg: '#1d4f8f' });
  const heap = r.heap = group(cart); for (const [x, y, z, a] of [[-0.3, 0.92, 0.05, 0.2], [0.28, 0.93, 0, -0.3], [0, 1.02, 0.08, 0.1], [-0.12, 1.12, -0.05, -0.2], [0.14, 1.16, 0.06, 0.4], [0.02, 1.26, 0, 0]]) part(heap, G.round(0.5, 0.36, 0.13, 0.05), 0xffffff, { p: [x, y, z], r: [-PI / 2, 0, a] }); bake(heap); bake(st);
  // おかみさん（着物）
  const KM = 0xc94f6d; O.okami = P.doll({ top: KM, bottom: KM, hair: P.hair.bun, hairColor: 0x2a2028, shoes: 0xffffff, scale: 0.97, extra: d => {
    sheet(d, KM, -0.56, 0.4); part(d.body, G.cyl(0.31, 0.318, 0.24, 20), 0xf2c230, { p: [0, 0.17, 0], s: [1, 1, 0.86] }); part(d.body, G.cyl(0.316, 0.322, 0.04, 20), 0x2f7f6a, { p: [0, 0.17, 0], s: [1, 1, 0.86], line: 0.4 });
    part(d.body, G.box(0.07, 0.4, 0.03), 0xffffff, { p: [0.045, 0.4, 0.225], r: [-0.3, 0, -0.42], line: 0.7 }); part(d.body, G.box(0.06, 0.24, 0.026), 0xffffff, { p: [-0.09, 0.46, 0.195], r: [-0.3, 0, 0.42], line: 0.6 });
  } }); O.okami.legs.forEach(bake); addDoll(O.okami, g); return r;
}

/** 洗い場。すわる人は +z（鏡のほう）を向く。カメラは鏡の側から見る */
function washing() {
  const g = group(null), r = { g }, st = group(g), B = -3.0;
  part(g, new THREE.PlaneGeometry(6.4, 7), toon(0xffffff, { map: tile(3, 3.2, '#8fb7bf', '#5f8790') }), { p: [0, 0, 0.4], r: [-PI / 2, 0, 0], line: 0 });
  // うしろの壁：左にサウナの戸、まん中が露天風呂への出口
  for (const [w, h, x, y] of [[0.95, 3.5, -2.62, 1.75], [0.6, 2.2, -0.99, 1.1], [1.9, 3.5, 2.2, 1.75], [2.52, 1.3, -0.01, 2.85], [0.875, 1.35, -1.7075, 2.8]]) part(g, G.box(w, h, 0.1), toon(0xffffff, { map: tile(w / 1.3, h / 1.3, '#e9f7f7', '#a9ced2', 6) }), { p: [x, y, B], line: 0.6 });
  for (const s of [-1, 1]) part(st, G.box(0.1, 3.5, 7), 0xbfe3e6, { p: [s * 3.05, 1.75, 0.2] }); part(st, G.box(6.6, 0.1, 7), 0xcfeaea, { p: [0, 3.5, 0.2], line: 0 });
  for (const x of [-0.7, 1.26]) part(st, G.box(0.1, 2.25, 0.16), DARK, { p: [x, 1.12, B] }); part(st, G.box(2.05, 0.1, 0.16), DARK, { p: [0.28, 2.22, B] }); label(g, 'TO THE BATH', 1.2, 0.26, { p: [0.28, 2.46, B + 0.07], bg: '#1d4f8f', fg: '#fff' });
  // 外のけしき
  part(st, G.box(14, 0.1, 9), SNOW, { p: [0.3, -0.06, B - 4.6], line: 0 }); part(st, G.cyl(1, 1, 0.05, 30), WATER, { p: [0.4, 0.06, B - 3], s: [1.7, 1, 1.1] }); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28; rock(st, 0.4 + Math.cos(a) * 1.9, 0.08, B - 3 + Math.sin(a) * 1.25, 0.26, i); } pine(st, -1.5, B - 5.4, 0.9); pine(st, 2.6, B - 5.8, 1.1); mountains(st, B - 14);
  // サウナ
  const sx = -1.72; for (const s of [-1, 1]) part(st, G.box(0.06, 2.2, 1.6), 0x8a4d26, { p: [sx + s * 0.46, 1.1, B - 0.85] }); part(st, G.box(1, 2.2, 0.06), 0x9c5a2e, { p: [sx, 1.1, B - 1.6] }); for (const y of [0, 2.15]) part(st, G.box(1, 0.05, 1.6), 0x7a4322, { p: [sx, y, B - 0.85] });
  const door = r.sauna = group(g, [sx - 0.44, 1.06, B + 0.06]); part(door, G.box(0.9, 2.1, 0.07), 0xb8703a, { p: [0.45, 0, 0] }); part(door, G.round(0.36, 0.5, 0.05, 0.05), 0xff9a3a, { p: [0.45, 0.25, 0.025] }); part(door, G.cap(0.025, 0.3, 8), PALE, { p: [0.8, -0.1, 0.07] }); bake(door); label(door, 'SAUNA', 0.6, 0.22, { p: [0.45, 0.76, 0.04], bg: '#d8432f', fg: '#fff' });
  // 大きな木のたる
  const br = group(g, [1.62, 0, -1.75]); part(br, G.lathe([[0.5, 0], [0.6, 0.5], [0.54, 1.1], [0.47, 1.1], [0.47, 1.0]], 20), 0xb87845); for (const [y, q] of [[0.22, 0.555], [0.85, 0.585]]) part(br, G.torus(q, 0.025), 0x6a6f7c, { p: [0, y, 0], r: [PI / 2, 0, 0] }); part(br, G.cyl(0.47, 0.47, 0.02, 20), 0x2a1a12, { p: [0, 1.02, 0], line: 0 }); bake(br); label(br, 'HERBAL', 0.5, 0.2, { p: [-0.12, 0.55, 0.61], r: [0, -0.2, 0], fg: '#2f7a4a' });
  const lid = r.lid = group(g); part(lid, G.cyl(0.56, 0.56, 0.06, 20), 0xd49a60); part(lid, G.box(0.9, 0.06, 0.1), 0x9a5b32, { p: [0, 0.05, 0] }); bake(lid);
  // 桶の山と、飛びちる桶
  const pile = r.pile = group(g, [-2.3, 0, -0.95], [0, 1.4, 0]); for (let k = 0; k < 5; k++) for (let i = 0; i < 5 - k; i++) for (const z of k < 3 ? [0, -0.36] : [0]) bucket(pile, [(i - (4 - k) / 2) * 0.37, 0.175 + k * 0.205, z], { raw: 1, r: [PI, 0, 0] }); bake(pile); r.fly = Array.from({ length: 9 }, () => bucket(g, [0, 0, 0]));
  // いす
  for (const x of [-0.95, 0, 0.95]) { part(st, G.cyl(0.19, 0.21, 0.05, 20), YEL, { p: [x, 0.23, 0] }); part(st, G.cyl(0.17, 0.2, 0.2, 20), 0xf0b81f, { p: [x, 0.1, 0] }); } bake(st);
  steam(g, [[0.2, 0.8, B - 2.2, 1.3], [1.0, 1.3, B - 2.6, 1.4], [-0.6, 1.5, -2.2, 1.2]]);
  r.men = [gramps(0, 'stool'), gramps(2, 'stool')]; r.men.forEach(d => addDoll(d, g)); r.held = bucket(g, [0, 2.2, 0.1]); r.held.scale.setScalar(1.35); return r;
}

/** 雪の露天風呂。湯のまん中は (0, -0.5)。手前(+z)にカメラ */
function outdoor() {
  const g = group(null), r = { g }, st = group(g);
  part(g, G.cyl(26, 26, 0.1, 40), SNOW, { p: [0, -0.05, -6], line: 0 });
  r.water = part(g, G.cyl(1, 1, 0.04, 56), O.waterMat = new THREE.MeshBasicMaterial({ color: WATER }), { p: [0, WY - 0.02, -0.5], s: [2.75, 1, 2.1] }); part(st, G.cyl(1, 1, 0.06, 56), 0x565b68, { p: [0, 0.0, -0.5], s: [2.95, 1, 2.3] });
  r.rings = [0, 1, 2].map(i => part(g, G.torus(1, 0.012, PI * 2, 40), 0xffffff, { r: [PI / 2, 0, 0], flat: true, line: 0 })); let t = 0;
  onFrame(dt => { if (!g.visible) return; t += dt; r.rings.forEach((m, i) => { const k = (t * 0.16 + i / 3) % 1; m.position.set([-0.9, 0.8, 0.1][i], r.water.position.y + 0.03, [-1.2, -0.9, 0.3][i]); m.scale.setScalar(0.15 + k * 0.75); m.scale.z = 1 - k; }); });
  for (let i = 0; i < 25; i++) { const a = i / 25 * 6.283, f = Math.sin(a) > 0.35; rock(st, Math.cos(a) * 3.0, f ? 0.02 : 0.14 + (i % 3) * 0.05, -0.5 + Math.sin(a) * 2.35, f ? 0.26 : 0.36 + (i * 7 % 4) * 0.05, i, i % 4 !== 1); }
  rock(st, 1.75, 0.35, -2.95, 0.85, 4); rock(st, -2.6, 0.3, -2.6, 0.7, 2); // 右の大きな岩は、玉座にもなる
  // 竹の塀
  for (let i = -19; i <= 19; i++) part(st, G.cyl(0.085, 0.085, 1.75 + (i & 1) * 0.06, 8), [0x9fb85a, 0xb3c86c][i & 1], { p: [i * 0.175, 0.87, -3.75], line: 0.8 }); for (const y of [0.4, 1.35]) part(st, G.cap(0.05, 6.7, 8), 0x7f9a45, { p: [0, y, -3.63], r: [0, 0, PI / 2] }); part(st, G.box(6.9, 0.09, 0.26), SNOW, { p: [0, 1.81, -3.75], line: 0.6 });
  // 雪見灯ろう
  const l = group(st, [-2.1, 0.45, -2.75]); for (const a of [0, 2.1, 4.2]) part(l, G.cap(0.06, 0.32, 8), 0x9a9ea8, { p: [Math.cos(a) * 0.22, 0.2, Math.sin(a) * 0.22], r: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35] });
  part(l, G.cyl(0.3, 0.26, 0.09, 6), 0x9a9ea8, { p: [0, 0.44, 0] }); part(l, G.cyl(0.19, 0.19, 0.26, 6), 0x8a8e98, { p: [0, 0.6, 0] }); part(l, G.cone(0.52, 0.22, 6), 0x9a9ea8, { p: [0, 0.82, 0] }); part(l, G.cone(0.48, 0.17, 6), SNOW, { p: [0, 0.9, 0], line: 0.6 }); part(g, G.box(0.17, 0.17, 0.02), 0xffd96a, { p: [-2.1, 1.05, -2.56], flat: true, line: 0.6 });
  pine(st, -3.2, -5.4, 1.2); pine(st, 2.9, -5.6, 1.4); pine(st, -5.4, -4.4, 1.1); pine(st, 5.2, -4.2, 1.2); mountains(st, -19); bake(st);
  // 雪だるま（中に講師）と、くずれたあと
  const sm = r.snowman = group(g, [-1.2, 0.1, -2.75]); for (const [y, q] of [[0.5, 0.72], [1.25, 0.56], [1.88, 0.46]]) part(sm, G.sphere(q, 20), SNOW, { p: [0, y, 0] });
  for (const s of [-1, 1]) { part(sm, G.sphere(0.055, 10), 0x1a1410, { p: [s * 0.15, 1.98, 0.42], line: 0.3 }); part(sm, G.cap(0.025, 0.6, 6), 0x6d4a33, { p: [s * 0.75, 1.45, 0], r: [0, 0, s * -1.0] }); } for (let i = -2; i <= 2; i++) part(sm, G.sphere(0.028, 8), 0x1a1410, { p: [i * 0.075, 1.74 + i * i * 0.016, 0.44], line: 0.2 });
  part(sm, G.cone(0.06, 0.36, 10), 0xff8a2a, { p: [0, 1.87, 0.6], r: [PI / 2, 0, 0] }); bucket(sm, [0, 2.46, 0], { raw: 1, r: [PI, 0, 0.12] }); bake(sm);
  r.pileSnow = group(g, [-1.2, 0.1, -2.75]); for (const [x, z, q] of [[-0.45, 0.2, 0.36], [0.42, 0.25, 0.4], [0, 0.42, 0.33], [-0.1, -0.3, 0.42]]) part(r.pileSnow, G.sphere(q, 12), SNOW, { p: [x, 0.08, z], s: [1.2, 0.7, 1] }); bake(r.pileSnow);
  steam(g, [[-1.2, 0.75, -1.3, 1.3], [1.1, 0.85, -1.5, 1.5], [0, 1.0, -2.2, 1.7], [-2.1, 0.9, -0.4, 1.2], [2.1, 0.9, -0.2, 1.2]]); snowfall(g, [9, 5, 8]);
  // 湯につかる人と、さる
  O.g1 = gramps(1, 'soak'); O.g2 = gramps(0, 'soak'); O.mk = [monkey({ towel: 1 }), monkey({ scale: 0.55 }), monkey({ scale: 0.4 })]; [O.g1, O.g2, ...O.mk].forEach(d => addDoll(d, g));
  // 腕が湯の中にある間は、描かない（描画を減らす）
  onFrame(() => { if (g.visible) for (const d of [O.g1, O.g2, ...O.mk]) { const c = d.cur, on = Math.abs(c.lx - 0.25) + Math.abs(c.rx - 0.25) + Math.abs(c.lz + 0.22) > 0.08; for (const a of d.arms) a.sh.visible = on; } });
  // 泳ぐ人（しま模様の水着と、水泳帽）
  O.swimmer = P.doll({ skin: 0xefb98c, top: 0x2c5fa8, bottom: 0x2c5fa8, shoes: 0xefb98c, hairColor: 0x4a3020, brow: 1.2, hair: h => {
    part(h, G.dome(0.292, 22, 0.55), 0xe8352c, { p: [0, 0.03, -0.03], r: [-0.35, 0, 0] }); part(h, G.torus(0.285, 0.018), 0xffffff, { p: [0, 0.06, -0.03], r: [PI / 2 - 0.35, 0, 0], line: 0.3 }); for (const s of [-1, 1]) part(h, G.torus(0.082, 0.02), 0x1fb3c9, { p: [s * 0.105, 0.055, 0.268], r: [0, s * 0.3, 0], line: 0.5 });
  }, extra: stripes }); O.swimmer.legs.forEach(bake); addDoll(O.swimmer, g);
  // 間欠泉の水柱
  const gs = r.geyser = group(g, [0, 0, -0.5]); part(gs, G.lathe([[0.62, 0], [0.42, 0.25], [0.36, 0.8], [0.4, 1], [0, 1]], 18), 0xe9fcfb); part(gs, G.lathe([[0.4, 0.02], [0.26, 0.3], [0.24, 0.9], [0.2, 1.01]], 14), 0xa9e2ea, { p: [0, 0, 0.14], line: 0 });
  r.crown = group(g); for (let i = 0; i < 7; i++) part(r.crown, G.sphere(0.36, 10), 0xffffff, { p: [Math.cos(i * 0.9) * 0.45, (i % 2) * 0.12, Math.sin(i * 0.9) * 0.45] }); part(r.crown, G.sphere(0.45, 12), 0xffffff, { p: [0, 0.15, 0] }); bake(r.crown);
  return r;
}
const stripes = d => { for (const y of [0.1, 0.24, 0.38]) part(d.body, G.torus(0.283 - Math.max(0, y - 0.3) * 0.55, 0.026), 0xffffff, { p: [0, y, 0], r: [PI / 2, 0, 0], s: [1, 0.83, 1], line: 0.3 }); };

/** 休けい所 */
function lounge() {
  const g = group(null), r = { g }, st = group(g), B = -3.0, WL = 0xe6d2a0;
  const tm = toon(0xffffff, { map: canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#c3cb86'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) { c.fillStyle = y % 8 ? '#b8c17a' : '#ccd392'; c.fillRect(0, y, w, 2); } c.fillStyle = '#2f5a44'; c.fillRect(0, 0, 12, h); c.fillRect(w - 12, 0, 12, h); c.strokeStyle = '#1a1410'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); }) });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) part(g, new THREE.PlaneGeometry(1.1, 2.2), tm, { p: [-2.75 + i * 1.1, 0, -1.9 + j * 2.2], r: [-PI / 2, 0, 0], line: 0 });
  for (const [w, h, x, y] of [[6.6, 0.9, 0, 0.45], [6.6, 1.1, 0, 2.95], [1.9, 1.6, 2.35, 1.65], [1.3, 1.6, -2.65, 1.65]]) part(st, G.box(w, h, 0.1), WL, { p: [x, y, B] });
  for (const s of [-1, 1]) part(st, G.box(0.1, 3.5, 7), WL, { p: [s * 3.05, 1.75, 0.2] }); part(st, G.box(6.6, 0.1, 7), 0xb98350, { p: [0, 3.5, 0.2], line: 0 }); for (const x of [-2.0, -0.3, 1.4]) part(st, G.box(0.1, 3.4, 0.14), DARK, { p: [x, 1.7, B + 0.02] }); for (const y of [0.9, 2.42]) part(st, G.box(6.5, 0.1, 0.16), DARK, { p: [0, y, B + 0.02] }); part(st, G.box(3.4, 0.04, 0.12), DARK, { p: [-0.3, 1.65, B + 0.02], line: 0.4 });
  part(st, G.box(14, 0.1, 8), SNOW, { p: [0, 0.5, B - 4.5], line: 0 }); pine(st, -1.6, B - 3.6, 0.8); pine(st, 1.0, B - 4.2, 0.9); mountains(st, B - 13);
  // 牛乳の冷蔵庫
  const f = r.fridge = group(g, [-1.75, 0, -2.45]); part(f, G.box(1.0, 1.95, 0.62), 0xe8f1f4, { p: [0, 0.975, 0] }); part(f, G.box(0.84, 1.2, 0.03), 0x5a7f94, { p: [0, 0.95, 0.31] }); part(f, G.box(1.02, 0.34, 0.66), 0x2f86d0, { p: [0, 1.82, 0] });
  for (let j = 0; j < 3; j++) { part(f, G.box(0.82, 0.03, 0.1), 0xf7f7f2, { p: [0, 0.42 + j * 0.38, 0.33], line: 0.4 }); for (let i = 0; i < 5; i++) milk(f, [-0.3 + i * 0.15, 0.435 + j * 0.38, 0.35], [0xffffff, 0xc98a52, 0xffc06a][j]); } bake(f); label(f, 'MILK', 0.86, 0.26, { p: [0, 1.82, 0.335], bg: '#2f86d0', fg: '#fff' });
  r.shots = Array.from({ length: 7 }, (_, i) => bake(milk(g, [0, 0, 0], [0xffffff, 0xc98a52, 0xffc06a][i % 3])));
  // マッサージいす
  const c = r.chair = group(g), cs = group(c), LE = 0x7a3b2c; part(cs, G.round(0.95, 0.7, 0.42, 0.12), LE, { p: [0, 0.24, 0], r: [-PI / 2, 0, 0] }); part(cs, G.round(0.8, 1.35, 0.26, 0.14), 0x8f4836, { p: [0, 1.0, -0.36], r: [-0.22, 0, 0] }); part(cs, G.round(0.56, 0.26, 0.16, 0.08), 0xa85a44, { p: [0, 1.46, -0.3], r: [-0.22, 0, 0] });
  for (const s of [-1, 1]) { part(cs, G.round(0.2, 0.86, 0.5, 0.08), LE, { p: [s * 0.52, 0.42, 0.0], r: [-PI / 2, 0, 0] }); part(cs, G.round(0.2, 0.44, 0.22, 0.07), 0x8f4836, { p: [s * 0.15, 0.22, 0.52] }); } bake(cs);
  r.cuffs = group(c); for (const [y, z] of [[1.02, 0.1], [0.78, 0.18]]) part(r.cuffs, G.torus(0.36, 0.055, PI, 18), 0xc9ccd6, { p: [0, y, z - 0.12], r: [PI / 2, 0, 0], s: [1, 1, 1] }); bake(r.cuffs);
  const bl = r.blanket = group(g); part(bl, G.sphere(0.5, 18), 0x4d9a7a, { p: [0, 1.1, -0.1], s: [0.95, 1.45, 0.75] }); part(bl, G.sphere(0.55, 18), 0x4d9a7a, { p: [0, 0.62, 0.22], s: [1.05, 0.7, 1.05] }); for (const [x, y, z] of [[-0.2, 1.3, 0.24], [0.22, 1.05, 0.28], [0, 1.6, 0.14], [-0.25, 0.75, 0.7], [0.25, 0.72, 0.72]]) part(bl, G.sphere(0.055, 8), 0xffffff, { p: [x, y, z], s: [1, 1, 0.5], line: 0.3 }); bake(bl);
  // す巻きのふとん
  r.roll = group(g); part(r.roll, G.cyl(0.45, 0.45, 1.9, 22), 0xf3a6b4, { r: [PI / 2, 0, 0] }); for (const q of [0.34, 0.22, 0.11]) part(r.roll, G.torus(q, 0.022), 0xffffff, { p: [0, 0, 0.955], line: 0.5 }); bake(r.roll); r.strip = part(g, G.box(1, 0.07, 1.9), 0xf3a6b4); bake(st);
  O.r1 = gramps(1, 'floor'); O.r2 = gramps(0, 'floor'); O.rm = monkey({ towel: 1, scale: 0.55 }); [O.r1, O.r2, O.rm].forEach(d => addDoll(d, g)); return r;
}

/** 雪の坂（ぶっ飛び専用）。奥(-z)へ下る */
function slope() {
  const g = group(null), r = { g, a: 0.42 }, t = group(g, [0, 0, 0], [-r.a, 0, 0]), st = group(t);
  part(t, G.box(26, 0.2, 60), SNOW, { p: [0, -0.1, -26], line: 0 }); for (let i = 0; i < 14; i++) pine(group(st, [(i % 2 ? 1 : -1) * (2.6 + (i * 37 % 10) * 0.42), 0, -3 - i * 2.6], [r.a, 0, 0]), 0, 0, 0.8 + (i % 3) * 0.2);
  for (let i = 0; i < 9; i++) rock(st, (i % 2 ? 1 : -1) * (1.7 + i % 3), 0.05, -2 - i * 4, 0.3, i); bake(st);
  const m = group(g); mountains(m, -60); m.scale.set(2.4, 2.2, 1); m.position.y = -26;
  r.track = part(t, G.box(1, 0.02, 1), 0xd3e4f2, { p: [0, 0.005, 0], line: 0 }); r.ball = group(g); part(r.ball, G.sphere(1, 22), SNOW, { line: 1.4 }); for (let i = 0; i < 9; i++) part(r.ball, G.sphere(0.16, 8), 0xdfeaf5, { p: [Math.cos(i * 2.4) * 0.88, Math.sin(i * 1.7) * 0.4, Math.sin(i * 2.4) * 0.88], line: 0 }); bake(r.ball); return r;
}

export const HOME = { dress: [[0, 1.5, 2.3], [0, 1.0, -1.6]], wash: [[0, 1.5, 2.9], [0, 0.95, -1.5]], bath: [[0, 1.35, 3.0], [0, 0.55, -1.2]], rest: [[0, 1.45, 2.5], [0, 0.85, -1.4]] };

export function build(root) {
  O.root = root; O.dress = dressing(); O.wash = washing(); O.bath = outdoor(); O.rest = lounge(); O.slope = slope(); for (const k of ['dress', 'wash', 'bath', 'rest', 'slope']) root.add(O[k].g);
  O.drops = Array.from({ length: 24 }, () => part(root, G.sphere(0.06, 8), 0xe6fbfb, { line: 0.8 }));
  // 自分の服
  const bare = { hair: P.hair.short, hairColor: 0x2b211c, bottom: SKIN, shoes: SKIN }; O.fit = { coat: C.self };
  O.fit.towel = P.doll({ ...bare, top: SKIN, extra: d => { towelWrap(d); headTowel(d).position.y = 0.325; } });
  O.fit.yukata = P.doll({ ...bare, top: NAVY, extra: d => {
    yukataOn(d, NAVY); const h = d.band = group(d.head, [0, 0.17, 0.0]); h.userData.live = true; part(h, G.torus(0.268, 0.028), 0xd8432f, { r: [PI / 2 - 0.12, 0, 0] }); for (const s of [-1, 1]) part(h, G.box(0.07, 0.34, 0.02), 0xd8432f, { p: [0.1 * s, -0.12, -0.31], r: [0.35, 0, s * 0.3] }); bake(h);
    const t = d.tri = group(d.head, [0, 0.2, 0.235]); t.userData.live = true; part(t, G.cone(0.12, 0.2, 3), 0xffffff, { p: [0, 0.03, 0.03], s: [1, 1, 0.18], r: [-0.35, 0, 0] }); part(t, G.torus(0.272, 0.014), 0xffffff, { p: [0, -0.07, -0.235], r: [PI / 2, 0, 0], line: 0.5 }); bake(t);
  } });
  O.fit.swim = P.doll({ ...bare, top: 0xe8453c, bottom: 0xe8453c, shoes: 0x2fb85a, extra: d => {
    stripes(d); for (const s of [-1, 1]) part(d.head, G.torus(0.085, 0.022), 0x1fb3c9, { p: [s * 0.105, 0.055, 0.268], r: [0, s * 0.3, 0], line: 0.6 }); part(d.head, G.cap(0.022, 0.42, 8), 0xffd21f, { p: [-0.33, 0.14, 0.12] });
    const q = d.duck = group(d.body, [0, 0.02, 0]); q.userData.live = true; part(q, G.torus(0.42, 0.13), 0xffd21f, { r: [PI / 2, 0, 0] }); part(q, G.sphere(0.15), 0xffd21f, { p: [0, 0.26, 0.48] }); part(q, G.sphere(0.075, 10), 0xff7a2a, { p: [0, 0.24, 0.63], s: [1.3, 0.5, 1.1] }); for (const s of [-1, 1]) part(q, G.sphere(0.022, 8), 0x120d0a, { p: [s * 0.065, 0.31, 0.6], line: 0 }); bake(q);
    for (const l of d.legs) part(l, G.round(0.24, 0.44, 0.05, 0.08), 0x2fb85a, { p: [0, -0.62, 0.22], r: [-PI / 2, 0, 0] });
  } });
  for (const k of ['towel', 'yukata', 'swim']) { O.fit[k].legs.forEach(bake); addDoll(O.fit[k], common); }
  // 体じゅうのあわ（3かたまり。湯をかけるたびに1つへる）
  O.suds = [0, 1, 2].map(k => { const s = group(O.fit.towel.root); for (let i = 0; i < 9; i++) { const a = i * 2.4 + k; part(s, G.sphere(0.14 + (i % 3) * 0.035, 10), 0xffffff, { p: [Math.cos(a) * 0.33, 0.62 + ((i * 3 + k) % 7) * 0.1, Math.sin(a) * 0.3] }); } if (k === 2) foamHat(s).position.set(0, 1.78, 0.02); if (k === 1) for (const x of [-0.12, 0, 0.12]) part(s, G.sphere(0.1, 10), 0xffffff, { p: [x, 1.3 + Math.abs(x) * 0.4, 0.27] }); bake(s); return s; });
  // 石像と札
  const ST = 0xa7aab0; O.statue = P.doll({ skin: ST, top: ST, bottom: ST, shoes: ST, hairColor: 0x8f939b, browColor: 0x7d8189, hair: P.hair.short, extra: d => { part(d.head, G.round(0.34, 0.24, 0.075, 0.04), 0xb9bcc2, { p: [0, 0.29, 0.01], r: [-PI / 2, 0, 0] }); for (const [x, y, z, q] of [[0.15, 0.26, 0.1, 0.09], [-0.2, 0.05, 0.16, 0.07], [0.22, -0.12, 0.1, 0.06]]) part(d.head, G.sphere(q, 10), 0x6fa04a, { p: [x, y, z], s: [1, 0.6, 1], line: 0.5 }); } });
  O.statue.legs.forEach(l => { l.visible = false; }); addDoll(O.statue, O.bath.g); O.statue.head.traverse(m => { if (m.isMesh && m.material.isMeshBasicMaterial && m.material.color.getHex() === 0xffffff) m.material = flat(0xc4c7cc); });
  O.sign = group(O.bath.g, [0.62, WY, -0.05], [0, -0.2, 0]); part(O.sign, G.cyl(0.03, 0.03, 0.7, 8), DARK, { p: [0, 0.1, -0.02] }); part(O.sign, G.box(0.66, 0.42, 0.04), PALE, { p: [0, 0.55, 0] }); label(O.sign, 'BATH MAN\nSINCE 2026', 0.6, 0.36, { p: [0, 0.55, 0.024] });
  // 講師の小物：シュノーケル、さるの着ぐるみ、桶のぼうし、頭のタオル
  const h = C.sen.head; O.mask = group(h); part(O.mask, G.round(0.42, 0.22, 0.1, 0.08), 0x1fb3c9, { p: [0, 0.055, 0.3] }); part(O.mask, G.round(0.34, 0.15, 0.03, 0.06), 0xcdf3f7, { p: [0, 0.055, 0.355], line: 0.3 }); part(O.mask, G.cap(0.032, 0.62, 8), 0xffd21f, { p: [-0.34, 0.2, 0.08] }); part(O.mask, G.cyl(0.045, 0.045, 0.09, 10), 0xff5a2a, { p: [-0.34, 0.56, 0.08] });
  O.peri = group(O.bath.g); part(O.peri, G.cap(0.035, 0.5, 8), 0xffd21f); part(O.peri, G.cyl(0.05, 0.05, 0.1, 10), 0xff5a2a, { p: [0, 0.3, 0] });
  O.apeBody = group(C.sen.body); part(O.apeBody, G.sphere(0.42, 18), FUR, { p: [0, 0.2, 0], s: [1, 1.15, 0.85] }); part(O.apeBody, G.sphere(0.27, 14), 0xe9dcc4, { p: [0, 0.18, 0.2], s: [1, 1.2, 0.6], line: 0.6 }); bake(O.apeBody);
  const a = O.apeHead = group(h); part(a, G.sphere(0.5, 22), FUR, { p: [0, 0.16, -0.06], s: [1, 1.18, 0.95] }); part(a, G.sphere(0.36, 18), 0xe8806c, { p: [0, 0.03, 0.22], s: [1, 0.95, 0.62] }); for (const s of [-1, 1]) { part(a, G.sphere(0.1, 14), 0xffffff, { p: [s * 0.14, 0.14, 0.42], s: [1, 1, 0.5] }); part(a, G.sphere(0.04, 10), 0x120d0a, { p: [s * 0.12, 0.13, 0.47], line: 0 }); part(a, G.sphere(0.12, 12), 0xe8806c, { p: [s * 0.5, 0.2, 0], s: [0.5, 1, 0.8] }); } part(a, G.torus(0.13, 0.014, PI, 14), 0x1a1410, { p: [0, -0.03, 0.44], r: [0, 0, PI], line: 0 }); bake(a);
  O.hat = group(h, [0, 0.62, -0.08], [PI, 0, 0.15]); bucket(O.hat, [0, 0, 0]); O.hat.scale.setScalar(1.35); O.carrot = part(h, G.cone(0.05, 0.3, 10), 0xff8a2a, { p: [0, -0.03, 0.42], r: [PI / 2, 0, 0] });
  O.drape = group(h, [0, 0.33, 0]); part(O.drape, G.round(0.5, 0.42, 0.07, 0.06), 0xffffff, { p: [0.05, 0.02, 0.0], r: [-PI / 2 + 0.15, 0.2, 0.2] }); part(O.drape, G.round(0.3, 0.42, 0.05, 0.05), 0xffffff, { p: [0.32, -0.16, 0.02], r: [0, 0.3, -0.25] });
  O.gear = [O.mask, O.apeBody, O.apeHead, O.hat, O.carrot, O.drape];
}

// ================================================================ もとにもどす
const put = (d, x, y, z, ry = 0) => { d.root.visible = true; d.root.position.set(x, y, z); d.root.rotation.set(0, ry, 0); d.rest(); d.set({ tilt: 0, bow: 0, lk: 0, rk: 0, lean: 0 }, true); d.mood = 'calm'; d.look = null; d.snappy = 11; };
/** 露天風呂の人と、さるを、いつもの場所に */
export function seatBath() {
  for (const [d, x, z, ry] of [[O.g1, -0.98, -1.25, 0.3], [O.g2, 1.0, -1.3, -0.3], [O.mk[0], -0.42, -2.0, 0.1], [O.mk[1], 0.32, -2.1, -0.1], [O.mk[2], 0.02, -1.75, 0]]) { const s = d.o.scale ?? 1; put(d, x, soak(s), z, ry); d.root.scale.setScalar(s); redden(d, 0); }
  O.bath.water.position.y = WY - 0.02; O.bath.water.scale.set(2.75, 1, 2.1); for (const o of [O.swimmer.root, O.statue.root, O.sign, O.peri, O.bath.geyser, O.bath.crown]) o.visible = false;
}
export function seatRest() { put(O.r1, -1.15, 0, -1.35, 0.35); put(O.r2, 0.42, 0, -2.35); put(O.rm, -0.45, 0, -2.4, 0.1); O.rest.g.add(O.okami.root); put(O.okami, 1.0, 0, -0.95, -0.35); }
export const seatDress = () => { O.dress.g.add(O.okami.root); put(O.okami, 0.92, 0, -1.35, -0.2); };
export function reset() {
  const { dress: d, wash: w, bath: b, rest: r } = O; wear('coat');
  for (const k in O.fit) { const f = O.fit[k]; put(f, 0, 0, 0); f.root.visible = false; f.root.scale.setScalar(1); f.body.scale.setScalar(1); } redden(O.fit.towel, 0); O.fit.yukata.fold(1); O.fit.yukata.band.visible = O.fit.yukata.tri.visible = O.fit.towel.headTowel.visible = false;
  for (const o of [...O.gear, ...O.drops, ...O.suds, ...w.fly, ...r.shots, w.held, r.blanket, r.roll, r.strip, r.cuffs, b.pileSnow]) o.visible = false;
  d.doors.mid.rotation.y = d.doors.right.rotation.y = 0; d.heap.visible = true; d.cart.position.set(-1.02, 0, -1.15); d.cart.rotation.set(0, 0, 0);
  w.sauna.rotation.y = 0; w.lid.position.set(1.62, 1.12, -1.75); w.lid.rotation.set(0, 0, 0); w.pile.visible = b.snowman.visible = true; w.pile.position.set(-2.3, 0, -0.95); w.pile.rotation.y = 1.4; w.men.forEach((m, i) => { put(m, i ? 0.95 : -0.95, 0.24, 0); m.foam.visible = true; });
  r.chair.position.set(1.15, 0, -1.75); r.chair.rotation.set(0, -0.32, 0); r.blanket.position.set(1.15, 0, -1.75); r.blanket.rotation.set(0, -0.32, 0); r.fridge.position.set(-1.75, 0, -2.45); r.fridge.rotation.set(0, 0.18, 0); seatBath(); seatRest(); seatDress();
}

// ================================================================ 講師の出てくる所（いつも体ごと。どこから・どうやって来たかが見てわかる）
const sen = () => C.sen, gear = (...a) => { for (const o of O.gear) o.visible = a.includes(o); };
const KNEEL = { lk: 1.5, rk: 1.5, bow: 0.05, lx: -0.35, rx: -0.35, le: -0.5, re: -0.5 };
export const SPOTS = {
  // まん中のロッカーから、服の山といっしょに
  locker: { place: 'dress', async in() {
    const D = O.dress.doors.mid, d = full([0, 0.1, -2.78], 0.9, [0, 0, 0], { lx: -0.4, rx: -0.4, le: -1.9, re: -1.9, hide: 1 }); glide([0, 1.5, 1.7], [0, 1.2, -2.4], 0.3); await wait(0.15);
    for (let i = 0; i < 2; i++) { audio.play('step'); shake(0.4); await tween(0.12, k => { D.rotation.y = -0.12 * Math.sin(k * PI); }); }
    audio.play('fusumaBang'); shake(0.9); pop(d); move(D, { r: [0, -2.2, 0] }, 0.18, ease.out).catch(() => {}); debris([0, 1.2, -2.2], 8, 3, [0xf0662b, 0xffffff, NAVY], 0.7); await wait(0.1); d.rest(); await jump(d.root, [0, 0, -1.15], 0.3, 0.45); land(); return d;
  }, async out() { audio.play('whoosh'); await jump(sen().root, [0, 0.1, -2.78], 0.26, 0.35); await move(O.dress.doors.mid, { r: [0, 0, 0] }, 0.15, ease.in); audio.play('step'); shake(0.4); } },
  // 洗いたてのタオルのワゴンに、もぐっていた
  cart: { place: 'dress', async in() {
    const c = O.dress.cart, d = full([-1.02, -2.2, -1.15], 1.02, [0, 0.3, 0], { lx: -2.6, rx: -2.6, le: -0.3, re: -0.3, hide: 1 }); O.dress.heap.visible = true; glide([-0.65, 1.55, 1.9], [-1.0, 1.15, -1.15], 0.3); await wait(0.15);
    await tween(0.35, k => { c.rotation.z = Math.sin(k * 28) * 0.04; c.position.x = -1.02 + Math.sin(k * 34) * 0.03; }); audio.play('boing'); shake(0.8); pop(d); gear(O.drape); O.dress.heap.visible = false; debris([-1.02, 1.1, -1.0], 12, 5, [0xffffff, 0xf3f7fb], 0.95);
    await move(d.root, { p: [-1.02, 0.02, -1.15] }, 0.26, ease.back); d.rest(); return d;
  }, async out() { await move(sen().root, { p: [-1.02, -2.2, -1.15] }, 0.2, ease.in); gear(); O.dress.heap.visible = true; audio.play('bag'); } },
  // サウナの戸をけやぶって、湯気といっしょに
  sauna: { place: 'wash', async in() {
    const d = full([-1.72, 0.02, -4.1], 1.05); glide([-0.35, 1.55, -0.5], [-1.68, 1.2, -2.6], 0.32); await wait(0.22); audio.play('fusumaBang'); wet.spray(0.8); shake(1);
    move(O.wash.sauna, { r: [0, -2.1, 0] }, 0.16, ease.out).catch(() => {}); puff([-1.72, 1.1, -2.6], 10, 1.9); await move(d.root, { p: [-1.72, 0, -2.1] }, 0.3, ease.out); land(); return d;
  }, async out() { await move(sen().root, { p: [-1.72, 0.02, -4.1] }, 0.25, ease.in); await move(O.wash.sauna, { r: [0, 0, 0] }, 0.16, ease.in); audio.play('step'); shake(0.5); } },
  // 薬湯のたるのふたを、頭ではね上げる
  barrel: { place: 'wash', async in() {
    const { lid } = O.wash, d = full([1.62, -1.75, -1.75], 1.05, [0, -0.35, 0], { lx: -2.7, rx: -2.7, le: -0.2, re: -0.2, hide: 1 }); glide([0.15, 1.55, -0.05], [1.58, 1.2, -1.75], 0.3); await wait(0.15);
    for (let i = 0; i < 2; i++) { audio.play('cup'); audio.play('step'); shake(0.35); await tween(0.12, k => { lid.position.y = 1.12 + Math.sin(k * PI) * 0.12; lid.rotation.z = Math.sin(k * 6) * 0.08; }); }
    audio.play('boing'); splash([1.62, 1.15, -1.6], 16, 1.1, 0x8fd08a); pop(d); shake(0.9); jump(lid, [2.6, 0.1, -0.6], 0.6, 1.2, [5, 2, 7]).catch(() => {}); await move(d.root, { p: [1.62, 0.22, -1.75] }, 0.25, ease.back); d.rest(); return d;
  }, async out() { const { lid } = O.wash; await move(sen().root, { p: [1.62, -1.75, -1.75] }, 0.2, ease.in); splash([1.62, 1.1, -1.6], 6, 0.6, 0x8fd08a); lid.position.set(1.62, 1.12, -1.75); lid.rotation.set(0, 0, 0); audio.play('cup'); } },
  // 桶の山の中から
  buckets: { place: 'wash', async in() {
    const w = O.wash, d = full([-2.3, -2.35, -1.0], 1.05, [0, 1.35, 0], { lx: -2.7, rx: -2.7, lz: -0.5, rz: 0.5, hide: 1 }); w.pile.visible = true; glide([-0.05, 1.5, -0.8], [-2.2, 0.98, -1.0], 0.3); await wait(0.18); await tween(0.25, k => { w.pile.position.z = -0.95 + Math.sin(k * 40) * 0.025; });
    audio.play('crash'); for (let i = 0; i < 4; i++) audio.play(i % 2 ? 'chopsticks' : 'cup', { delay: i * 0.1 }); shake(1.1); pop(d); gear(O.hat); w.pile.visible = false;
    w.fly.forEach((b, i) => { b.visible = true; b.rotation.set(0, 0, 0); b.position.set(-2.1, 0.3 + (i / 3 | 0) * 0.3, -1.0 + (i % 3 - 1) * 0.35); jump(b, [-1.9 + (i % 4) * 0.3, 0.02, -2.2 + (i * 1.7 % 2.4)], 0.6 + (i % 3) * 0.1, 0.9 + (i % 4) * 0.4, [PI * 2, i, PI * 2]).catch(() => {}); });
    await move(d.root, { p: [-2.2, 0, -1.0] }, 0.26, ease.back); d.rest(); return d;
  }, async out() { const w = O.wash; await move(sen().root, { p: [-2.2, -2.35, -1.0] }, 0.2, ease.in); gear(); w.fly.forEach(b => { b.visible = false; }); w.pile.visible = true; audio.play('cup'); } },
  // ぬれた床を、正座のまま、すべってくる
  slide: { place: 'wash', async in() {
    const d = full([0.3, -0.56, -5.2], 1.1, [0, 0, 0], KNEEL), r = d.root; glide([0.05, 1.5, 2.6], [0.1, 0.85, -1.6], 0.3); await wait(0.2); audio.play('slide'); audio.play('slide', { delay: 0.35 }); wet.spray(0.9); let n = 0;
    await tween(0.95, k => { r.position.z = -5.2 + 4.1 * k; r.position.x = 0.3 - 0.3 * k; r.rotation.y = k * PI * 4; if (k > n * 0.2) { n++; splash([r.position.x, 0.05, r.position.z], 3, 0.45); } }, ease.out); r.rotation.y = 0; audio.play('step'); shake(0.6); return d;
  }, async out() { const r = sen().root; audio.play('slide'); await tween(0.5, k => { r.position.z = -1.1 - 4.1 * k; r.position.x = 0.3 * k; r.rotation.y = -k * PI * 2; }, ease.in); } },
  // シュノーケルでもぐっていて、にごり湯の中から立つ
  snorkel: { place: 'bath', async in() {
    const d = full([0, -2.7, -0.75], 1.08, [0, 0, 0], { hide: 1, lx: -0.2, rx: -0.2 }), p = O.peri; gear(O.mask); p.visible = true; glide([0, 1.4, 2.05], [0, 0.9, -1], 0.35); wet.bubble(8);
    await tween(0.75, k => { p.position.set(-1.7 + 1.55 * k, WY + 0.12 + Math.sin(k * 9) * 0.03, -0.2 - 0.55 * k); }); p.visible = false; splash([0, WY, -0.6], 24, 1.7); audio.play('launch', { volume: 0.5 }); shake(1); pop(d); await move(d.root, { p: [0, -0.62, -0.75] }, 0.26, ease.back); d.rest(); return d;
  }, async out() { await move(sen().root, { p: [0, -2.7, -0.75] }, 0.3, ease.in); splash([0, WY, -0.7], 10, 0.8); wet.bubble(5); gear(); } },
  // さるの着ぐるみを着て、つかっていた
  monkeySuit: { place: 'bath', async in() {
    const d = full([-0.05, soak(1.05) - 0.05, -0.95], 1.05, [0, 0, 0], { hide: 1 }); gear(O.apeBody, O.apeHead); O.apeHead.position.set(0, 0, 0); O.apeHead.rotation.set(0, 0, 0); flash('#1a1410', 0.9); O.mk.forEach(m => { m.look = d.head; }); cut([0, 1.2, 2.3], [0, 0.6, -1]); glide([0, 1.25, 1.9], [0, 0.75, -1], 0.6); await wait(0.5);
    splash([0, WY, -0.7], 12, 1); await move(d.root, { p: [-0.05, -0.55, -0.95] }, 0.2, ease.back); await wait(0.12); audio.play('boing'); pop(d); shake(0.8); d.set({ lx: -2.6, rx: -2.6 }); await jump(O.apeHead, [0.7, 1.7, -0.6], 0.28, 0.4, [-0.6, 1, -2]); O.apeHead.visible = false; d.rest(); O.mk.forEach(m => { m.mood = 'shock'; }); return d;
  }, async out() { await move(sen().root, { p: [-0.05, -2.5, -0.95] }, 0.25, ease.in); splash([0, WY, -0.8], 8, 0.7); gear(); } },
  // 竹の塀を、のりこえる
  fence: { place: 'bath', async in() {
    const d = full([0.15, -0.85, -4.35], 1.1, [0, 0, 0], { lx: -2.9, rx: -2.9, hide: 1 }); glide([0.1, 1.45, 0.75], [0.15, 1.4, -3.6], 0.35); await wait(0.15); for (let i = 0; i < 2; i++) { audio.play('chopsticks'); audio.play('step', { volume: 0.6 }); await move(d.root, { p: [0.15, -0.45 + i * 0.6, -4.3] }, 0.16, ease.out); await wait(0.06); }
    audio.play('whoosh'); await jump(d.root, [0.15, 1.85, -3.72], 0.2, 0.2); pop(d); d.set({ lk: -0.5, rk: 0.5 }); await jump(d.root, [0.15, 0.32, -2.75], 0.3, 0.5); d.set(STAND); d.rest(); land(); puff([0.15, 0.5, -2.6], 6, 1); return d;
  }, async out() { audio.play('whoosh'); await jump(sen().root, [0.15, 1.7, -3.8], 0.22, 0.5); await jump(sen().root, [0.15, -1, -4.4], 0.2, 0.1); } },
  // 雪だるまの中から
  snowman: { place: 'bath', async in() {
    const b = O.bath, d = full([-1.2, 0.08, -2.75], 1.02, [0, 0.35, 0], { hide: 1, lx: 0, rx: 0, le: 0, re: 0, lz: 0, rz: 0 }); d.root.visible = false; b.snowman.visible = true; b.pileSnow.visible = false; flash('#1a1410', 0.8); O.g1.root.position.set(-2.1, soak(), -0.8); cut([-0.45, 1.5, 0.9], [-1.15, 1.3, -2.7]); glide([-0.5, 1.5, 0.45], [-1.17, 1.3, -2.7], 0.5); await wait(0.25);
    await tween(0.45, k => { b.snowman.rotation.z = Math.sin(k * 40) * 0.03 * (1 + k * 2); }); b.snowman.rotation.z = 0; audio.play('crash'); shake(1.1); b.snowman.visible = false; b.pileSnow.visible = true; d.root.visible = true; pop(d); gear(O.hat, O.carrot); debris([-1.2, 1.2, -2.5], 12, 5, [SNOW, 0xe3eef8], 0.6); puff([-1.2, 1.2, -2.3], 10, 1.8);
    d.set({ lx: -2.6, rx: -2.6, lz: -0.7, rz: 0.7 }, true); await wait(0.25); d.rest(); land(); return d;
  }, async out() { const d = sen(); audio.play('whoosh'); await jump(d.root, [-1.4, 1.6, -3.9], 0.25, 0.5); await jump(d.root, [-1.4, -1.5, -4.6], 0.2, 0.1); gear(); } },
  // マッサージいすの、毛布の下から
  chair: { place: 'rest', async in() {
    const b = O.rest.blanket, d = full([1.02, 0.02, -1.5], 1.0, [0, -0.32, 0], { lk: -1.4, rk: -1.4, hide: 1 }); d.root.visible = false; b.visible = true; flash('#1a1410', 0.8); O.okami.root.visible = false; cut([0.75, 1.45, 1.3], [1.12, 1.0, -1.7]); glide([0.8, 1.45, 0.95], [1.12, 1.0, -1.7], 0.6); for (let i = 0; i < 5; i++) audio.play('tickFast', { delay: i * 0.09 });
    await tween(0.55, k => { b.position.x = 1.15 + Math.sin(k * 60) * 0.018; }); d.root.visible = true; audio.play('whoosh'); audio.play('boing'); shake(0.8); pop(d); jump(b, [3.0, 0.3, -1.7], 0.4, 1.0, [1.5, 2, 2]).then(() => { b.visible = false; }, () => {}); await wait(0.14); await jump(d.root, [0.88, 0, -0.95], 0.28, 0.4, [0, -0.25, 0]); d.set(STAND); d.rest(); land(); return d;
  }, async out() { const b = O.rest.blanket; audio.play('whoosh'); await jump(sen().root, [1.02, 0.02, -1.5], 0.25, 0.4, [0, -0.32, 0]); b.position.set(1.15, 0, -1.75); b.rotation.set(0, -0.32, 0); b.visible = true; await wait(0.12); b.visible = false; } },
  // す巻きのふとんで、ころがってくる
  futon: { place: 'rest', async in() {
    const { roll, strip } = O.rest, d = full([0.12, 0.3, 0.55], 1.0, [-PI / 2, 0, 0], { lx: 0, rx: 0, le: 0, re: 0, lz: 0, rz: 0, hide: 1 }); d.root.visible = false; roll.visible = strip.visible = true; C.self.root.visible = false; glide([0, 1.55, 2.6], [0, 0.7, -0.7], 0.3); audio.play('slide'); let n = 0;
    await tween(0.85, k => { const x = -3.0 + 3.1 * k, q = 1 - k * 0.42; roll.position.set(x, 0.45 * q, -0.4); roll.scale.set(q, q, 1); roll.rotation.z = -x * 3.2; strip.scale.x = Math.max(0.01, x + 3.0); strip.position.set((x - 3.0) / 2, 0.04, -0.4); if (k > n * 0.2) { n++; audio.play('tatami', { volume: 0.8 }); } }, ease.lin);
    roll.visible = false; d.root.visible = true; pop(d); audio.play('boing'); shake(0.7); await tween(0.3, k => { d.root.rotation.x = -PI / 2 * (1 - k); d.root.position.set(0.12, 0.3 * (1 - k) + 0.05, 0.55 - 1.1 * k); }, ease.back); d.rest(); land(); return d;
  }, async out() { const d = sen(), stop = run(d); audio.play('whoosh'); d.root.rotation.y = -PI / 2; try { await move(d.root, { p: [-3.2, 0.05, -0.55] }, 0.4, ease.in); } finally { stop(); } O.rest.strip.visible = false; } },
};
for (const k in SPOTS) SPOTS[k].stop = () => gear();

// ================================================================ ぶっ飛ぶ
/** 湯の柱をのばす（h=高さ） */
export function spout(h) { const { geyser: g, crown: c } = O.bath, t = performance.now(); g.visible = c.visible = h > 0.05; g.scale.set(1 + Math.sin(t / 40) * 0.06, Math.max(0.01, h), 1); c.position.set(g.position.x, h, g.position.z); c.rotation.y = t / 90; }
export const BLAST = {
  // 間欠泉：湯の底からふき上げられて、星になる
  async geyser() {
    only('bath'); seatBath(); flash('#fff', 1); const d = C.self, all = [O.g1, O.g2, ...O.mk]; O.fit.towel.headTowel.visible = true; d.root.visible = true; d.root.position.set(0, soak(), -0.5); d.root.rotation.set(0, 0, 0); d.mood = 'happy'; d.look = view.pos; O.bath.geyser.position.set(0, 0, -0.5); all.forEach(x => { x.look = d.head; });
    cut([0, 1.7, 5.2], [0, 1.1, -0.6]); wet.bubble(10); audio.play('fart', { size: 0.7 }); await wait(0.35); d.mood = 'shock'; audio.play('fart', { size: 1.6 }); wet.bubble(10); shake(0.8); splash([0, WY, -0.4], 8, 0.6); await wait(0.5);
    audio.play('crash'); audio.play('launch'); audio.bgm('doom'); wet.spray(3); shake(1.5); splash([0, WY, -0.4], 30, 2.2); all.forEach(x => { x.mood = 'shock'; });
    glide([0, 1.6, 6.6], [0, 3.2, -0.6], 0.7).catch(() => {}); d.set({ lx: -2.8, rx: -2.8, lz: -0.6, rz: 0.6 }); await tween(0.85, k => { spout(0.2 + k * 4.4); d.root.position.y = soak() + 0.2 + k * 4.4; d.root.rotation.set(0, k * 14, Math.sin(k * 20) * 0.2); shake(0.4); }, ease.out);
    const off = onFrame(() => spout(4.6 + Math.sin(performance.now() / 60) * 0.25)); try { await flyStar([0, 4.4, -0.5], [2.8, 19, -18]); } finally { off(); }
  },
  // ぬれた床をすべって、雪の坂を下り、雪玉になって遠くへ
  async downhill() {
    only('wash'); flash('#fff', 1); const d = C.self, r = d.root; O.wash.men.forEach(m => { m.look = d.head; m.mood = 'shock'; }); r.visible = true; r.rotation.set(0, 0, 0); r.position.set(0.1, -0.5, 1.2); d.look = view.pos; d.mood = 'shock'; d.set({ lk: -1.5, rk: -1.5, lx: -2.6, rx: -2.6, lz: -0.6, rz: 0.6 }, true);
    cut([0, 1.7, 3.6], [0.1, 0.6, -1]); audio.play('slide'); audio.play('boing'); audio.bgm('doom'); wet.spray(1.4); let n = 0; await tween(1.0, k => { r.position.set(0.1 + 0.2 * k, -0.5, 1.2 - 6.6 * k); r.rotation.y = k * 15; if (k > n * 0.14) { n++; splash([r.position.x, 0.05, r.position.z], 4, 0.6); } }, ease.in);
    const s = O.slope, B = s.ball, sa = Math.sin(s.a), ca = Math.cos(s.a), at = (l, h) => [0, -sa * l + ca * h, -ca * l - sa * h]; B.scale.setScalar(0.35); B.position.set(...at(1, 0.32)); s.track.scale.set(0.4, 1, 1); s.track.position.z = -0.5; r.position.set(0, 0.2, -1); only('slope'); flash('#fff', 1); audio.play('launch'); audio.play('slide'); cut([0, 2.6, 4.5], at(4, 0)); d.look = null; d.set({ lk: -0.6, rk: 0.6, lx: -1.4, rx: -1.4, lz: -1.4, rz: 1.4 }, true);
    await tween(2.1, k => { // 転がる雪玉から、体が出たり入ったりする
      const l = 1 + 30 * k, q = 0.35 + k * 1.75, p = at(l, q * 0.92), sp = -l / (q * 1.1), z = 0.9 + k * 1.1, o = -0.95 * z; B.position.set(...p); B.scale.setScalar(q); B.rotation.x = sp;
      r.scale.setScalar(z); r.rotation.set(sp, 0, 0); r.position.set(0, p[1] + Math.cos(sp) * (o + q * 0.55), p[2] + Math.sin(sp) * (o + q * 0.55)); s.track.scale.set(q * 1.2, 1, l); s.track.position.z = -l / 2;
      view.pos.set(0, 2.6 - sa * l * 0.8, 4.5 - ca * l * 0.8); view.look.set(0, p[1], p[2]); shake(0.25 + k * 0.35);
    }, ease.in);
    audio.play('crash'); audio.play('boing'); shake(1.4); puff(B.position.clone(), 10, 3); const a = B.position.toArray(); B.position.y = -99; await flyStar([a[0], a[1] + 1, a[2]], [5, a[1] + 26, a[2] - 34], { big: 3, arc: 6, sec: 1.9 });
  },
  // 風呂の大波に流されて、くもったガラスにべちゃ
  async wave() {
    only('wash'); flash('#fff', 1); O.wash.men.forEach((m, i) => { m.mood = 'shock'; m.root.position.x = i ? 1.35 : -1.35; }); cut([0, 1.45, 3.3], [0, 1.2, -1.5]); for (let i = 0; i < 3; i++) { shake(0.6); audio.play('step'); splash([0.3, 0.1, -3.4], 7, 1); await wait(0.17); }
    audio.play('crash'); audio.play('launch'); audio.bgm('doom'); wet.spray(1.5); shake(1.4); splash([0.3, 0.3, -2.6], 34, 2.6); await splat([0.3, 0.3, -3.2]);
  },
};
