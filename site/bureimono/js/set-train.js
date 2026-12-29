// TRAIN：駅・ホーム・通勤電車・新幹線の3Dと人物、講師の登場、ぶっ飛び
// 向き：電車は -z へ走る。車内の通路は z 方向、座席は左右の壁ぎわ。駅名・広告・会社はすべて架空
import { THREE, G, part, group, flat, toon, bake, canvasTex, smoothNormals } from './toon.js';
import * as P from './people.js';
import { view, cut, glide, move, tween, wait, ease, shake, addDoll, onFrame } from './core.js';
import { audio } from './audio.js';
import { flash } from './ui.js';
import { C, full, jump, HID, pop, land, STAND, run, puff, debris, flyStar, only } from './stage.js';

export const T = {}; // このステージの物
const PI = Math.PI, H = PI / 2;

// ================================================================ 絵（看板・広告・画面）は1枚にまとめる
const CELL = {};
function atlas() {
  const S = 1024, INK = '#1a1410';
  return canvasTex(S, S, c => {
    const txt = (s, x, y, size, col = INK, o = {}) => { c.font = `${size}px ${o.f ?? 'Dela'}`; c.textAlign = o.al ?? 'center'; c.textBaseline = 'middle'; if (o.w) while (c.measureText(s).width > o.w) { size -= 1; c.font = `${size}px ${o.f ?? 'Dela'}`; } if (o.st) { c.lineWidth = o.sw ?? 8; c.lineJoin = 'round'; c.strokeStyle = o.st; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); };
    const cell = (n, x, y, w, h, bg, f, edge = 6) => { CELL[n] = [x / S, 1 - (y + h) / S, w / S, h / S]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); c.fillStyle = bg; c.fillRect(0, 0, w, h); f?.(w, h); if (edge) { c.strokeStyle = INK; c.lineWidth = edge; c.strokeRect(edge / 2, edge / 2, w - edge, h - edge); } c.restore(); };
    const face = (x, y, r, col, open) => { c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.lineWidth = 6; for (const s of [-1, 1]) { c.beginPath(); if (open) { c.fillStyle = '#fff'; c.arc(x + s * r * 0.38, y - r * 0.15, r * 0.25, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(x + s * r * 0.38, y - r * 0.15, r * 0.07, 0, 7); c.fill(); } else { c.moveTo(x + s * r * 0.6, y - r * 0.1); c.lineTo(x + s * r * 0.18, y - r * 0.1); c.stroke(); } } };
    // 縦の広告（中づり・壁）
    cell('nap', 0, 0, 200, 270, '#2f5fd0', (w, h) => { txt('NAP', w / 2, 42, 58, '#ffe14a'); txt('SCHOOL', w / 2, 88, 40, '#fff'); face(w / 2, 155, 40, '#f3c49a'); txt('Z', 160, 118, 38, '#fff'); txt('Z', 178, 92, 24, '#fff'); txt('Sleep standing up', w / 2, 220, 20, '#fff', { w: 176 }); txt('in only 3 days!', w / 2, 244, 20, '#ffe14a', { w: 176 }); });
    cell('sorry', 200, 0, 200, 270, '#fff6df', (w, h) => { txt('SORRY', w / 2, 40, 50, '#e3122d', { w: 180 }); txt('INC.', w / 2, 82, 36, '#e3122d'); c.fillStyle = '#2f3b55'; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(60, 200); c.lineTo(60, 150); c.quadraticCurveTo(66, 120, 130, 140); c.lineTo(134, 160); c.lineTo(92, 164); c.lineTo(92, 200); c.fill(); c.stroke(); face(150, 164, 22, '#f3c49a'); txt('We apologize', w / 2, 222, 22, INK, { w: 180 }); txt('so you don\'t have to', w / 2, 246, 20, INK, { w: 180 }); });
    cell('chips', 400, 0, 200, 270, '#ffb300', (w, h) => { txt('SILENT', w / 2, 38, 46, '#fff', { st: INK, w: 184 }); txt('CHIPS', w / 2, 84, 50, '#e3122d', { st: '#fff' }); c.fillStyle = '#0c9a43'; c.strokeStyle = INK; c.lineWidth = 5; c.fillRect(56, 116, 88, 98); c.strokeRect(56, 116, 88, 98); txt('shh', 100, 165, 34, '#fff'); txt('Now with 0% crunch', w / 2, 242, 20, INK, { w: 180 }); });
    cell('bow', 600, 0, 200, 270, '#e8f4d8', (w, h) => { txt('BOW GYM', w / 2, 36, 40, '#0c9a43', { w: 180 }); c.strokeStyle = INK; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(70, 196); c.lineTo(70, 130); c.lineTo(134, 130); c.stroke(); face(152, 134, 20, '#f3c49a'); c.lineWidth = 4; c.beginPath(); c.arc(70, 130, 40, -H, 0); c.stroke(); txt('90', 118, 88, 30, '#e3122d'); txt('Reach 90 degrees', w / 2, 222, 20, INK, { w: 180 }); txt('by summer', w / 2, 246, 22, '#e3122d'); });
    cell('face', 800, 0, 224, 270, '#d8202f', (w, h) => { txt('WANTED', w / 2, 38, 44, '#ffe14a', { w: 200 }); face(w / 2, 128, 56, '#f3c49a', true); txt('Man who ate', w / 2, 214, 26, '#fff', { w: 200 }); txt('tuna on Track 2', w / 2, 242, 26, '#fff', { w: 200 }); });
    // 横の広告（窓の上）
    cell('umb', 0, 270, 340, 120, '#2fa9a4', (w, h) => { txt('LOST UMBRELLA?', w / 2, 36, 32, '#fff', { w: 310 }); txt('We have 4,000,000', w / 2, 82, 28, '#ffe14a', { w: 310 }); });
    cell('quiet', 340, 270, 340, 120, '#1a1410', (w, h) => { txt('QUIET PHONE', w / 2, 38, 38, '#fff', { w: 310 }); txt('It cannot make calls', w / 2, 84, 26, '#7de8ff', { w: 310 }); });
    cell('sock', 680, 270, 344, 120, '#ff7fa8', (w, h) => { txt('NICE SOCKS', w / 2, 38, 40, '#fff', { st: INK, w: 310 }); txt('You never know when', w / 2, 86, 26, INK, { w: 310 }); });
    // 駅名・案内
    cell('station', 0, 390, 512, 150, '#ffffff', (w, h) => { txt('HUSH', w / 2, 52, 66, INK); c.fillStyle = '#0c9a43'; c.fillRect(0, 96, w, 22); c.fillStyle = '#e3122d'; c.fillRect(w / 2 - 16, 90, 32, 32); txt('< SNEEZE', 90, 132, 22, INK, { f: 'Zen' }); txt('BOW >', w - 70, 132, 22, INK, { f: 'Zen' }); });
    cell('gates', 512, 390, 512, 100, '#1d2f5e', (w, h) => { txt('HUSH STATION', w / 2, 32, 40, '#fff', { w: 480 }); txt('Trains ^      Toilets ->      Regret v', w / 2, 74, 24, '#ffe14a', { f: 'Zen', w: 480 }); });
    cell('prio', 512, 490, 512, 70, '#ff8a00', (w, h) => { txt('PRIORITY SEATS', w / 2, 36, 40, '#fff', { st: INK, w: 480 }); });
    cell('ticket', 0, 540, 256, 230, '#dfe7ee', (w, h) => { c.fillStyle = '#1457d6'; c.fillRect(0, 0, w, 44); txt('TICKETS', w / 2, 24, 32, '#fff'); c.fillStyle = '#123'; c.fillRect(22, 58, 132, 96); txt('WHERE TO?', 88, 80, 18, '#7de8ff', { w: 120 }); for (let i = 0; i < 6; i++) { c.fillStyle = ['#ffe14a', '#7dff9a', '#ff9ab8'][i % 3]; c.fillRect(32 + (i % 3) * 40, 96 + (i > 2) * 26, 32, 20); } c.fillStyle = '#1a1410'; c.fillRect(172, 62, 62, 10); c.fillRect(172, 96, 62, 26); c.fillStyle = '#e3122d'; c.beginPath(); c.arc(203, 144, 13, 0, 7); c.fill(); c.fillStyle = '#9aa7b2'; c.fillRect(60, 174, 136, 40); c.fillStyle = '#333'; c.fillRect(70, 184, 116, 24); });
    cell('no', 256, 540, 128, 100, '#e3122d', (w, h) => { txt('NO', w / 2, 40, 54, '#fff'); txt('1 = 1', w / 2, 82, 28, '#ffe14a'); });
    cell('ok', 384, 540, 128, 100, '#0c9a43', (w, h) => { txt('OK', w / 2, 40, 54, '#fff'); txt('THANK YOU', w / 2, 82, 18, '#fff'); });
    cell('touch', 256, 640, 256, 130, '#1457d6', (w, h) => { txt('IC', w / 2, 46, 58, '#fff'); txt('TOUCH', w / 2, 100, 34, '#7de8ff'); });
    cell('line', 512, 560, 256, 130, '#0c9a43', (w, h) => { txt('LINE UP', w / 2, 36, 40, '#fff', { w: 240 }); for (const x of [70, 186]) { c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 18, 90, 12, 25, 0, 0, 7); c.fill(); } } }, 0);
    cell('off', 768, 560, 256, 130, '#ff8a00', (w, h) => { txt('EXIT', w / 2, 42, 50, '#fff'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(128, 122); c.lineTo(80, 78); c.lineTo(176, 78); c.fill(); }, 0);
    cell('board', 512, 690, 512, 100, '#141414', (w, h) => { txt('Track 2', 90, 32, 24, '#7dff6a', { f: 'Zen' }); txt('7:38  LOCAL', 300, 32, 28, '#ffb300', { f: 'Zen' }); txt('Please be on time. We are.', w / 2, 74, 26, '#ff6a4a', { f: 'Zen', w: 480 }); });
    cell('map', 0, 770, 512, 80, '#ffffff', (w, h) => { c.fillStyle = '#0c9a43'; c.fillRect(20, 30, 472, 10); ['HUSH', 'SHHH', 'BOW', 'QUEUE', 'NAP', 'SORRY'].forEach((s, i) => { const x = 40 + i * 86; c.fillStyle = i ? '#fff' : '#e3122d'; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(x, 35, 10, 0, 7); c.fill(); c.stroke(); txt(s, x, 62, 17, INK, { f: 'Zen', w: 80 }); }); });
    cell('hand', 512, 790, 128, 128, '#ffffff', () => { c.fillStyle = '#e3122d'; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 42, 0, 7); c.fill(); face(64, 64, 26, '#ffe14a', true); c.strokeStyle = '#e3122d'; c.lineWidth = 11; c.beginPath(); c.moveTo(28, 28); c.lineTo(100, 100); c.stroke(); });
    cell('tag', 512, 918, 106, 106, '#ff9ac0', () => { c.fillStyle = '#fff'; c.beginPath(); c.arc(53, 53, 44, 0, 7); c.fill(); c.fillStyle = '#ffd9bf'; c.strokeStyle = '#8a3a5a'; c.lineWidth = 4; c.beginPath(); c.arc(53, 56, 27, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(53, 30); c.quadraticCurveTo(66, 16, 54, 14); c.stroke(); c.fillStyle = '#5a2a3a'; for (const s of [-1, 1]) { c.beginPath(); c.arc(53 + s * 11, 53, 3.6, 0, 7); c.fill(); } c.beginPath(); c.arc(53, 60, 9, 0.35, PI - 0.35); c.stroke(); c.fillStyle = '#ff8fb0'; for (const s of [-1, 1]) { c.beginPath(); c.arc(53 + s * 19, 63, 5, 0, 7); c.fill(); } c.fillStyle = '#ff5a90'; for (const [x, y] of [[20, 28], [86, 28]]) { c.beginPath(); c.moveTo(x, y + 9); c.bezierCurveTo(x - 14, y - 1, x - 6, y - 11, x, y - 4); c.bezierCurveTo(x + 6, y - 11, x + 14, y - 1, x, y + 9); c.fill(); } }, 0);
    cell('paper', 640, 790, 384, 234, '#f1eee2', (w, h) => { txt('THE DAILY SORRY', w / 2, 30, 34, INK, { w: 350 }); c.fillStyle = INK; c.fillRect(14, 52, w - 28, 4); txt('TRAIN 8 SECONDS LATE', w / 2, 80, 28, INK, { w: 350 }); txt('Nation weeps', w / 2, 106, 18, INK, { f: 'Zen' }); c.globalAlpha = 0.55; for (let i = 0; i < 9; i++) { c.fillRect(16, 126 + i * 11, 110, 4); c.fillRect(258, 126 + i * 11, 110, 4); } c.globalAlpha = 1; face(192, 170, 44, '#d8d2c2', true); });
    cell('next', 0, 850, 512, 70, '#141414', (w, h) => { txt('NEXT STOP: NAP.   Bento is OK here.', w / 2, 36, 28, '#ffb300', { f: 'Zen', w: 490 }); });
    cell('track', 0, 920, 128, 100, '#1457d6', () => { txt('2', 64, 54, 76, '#fff'); });
    cell('exit', 128, 920, 384, 100, '#ffd800', (w, h) => { txt('MIND YOUR MANNERS', w / 2, 34, 30, INK, { w: 350 }); txt('(and the gap)', w / 2, 74, 26, INK, { f: 'Zen' }); });
  });
}
let ART;
/** 絵を何枚でも1回の描画でならべる。list: [名前, [x,y,z], [rx,ry,rz], 幅, 高さ] */
export function decals(parent, list) {
  const pos = [], uv = [], idx = [], m = new THREE.Matrix4(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (const [n, p, r, w, h] of list) {
    const [u, t, du, dt] = CELL[n], b = pos.length / 3; m.compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(e.set(...r)), one);
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { v.set((x - 0.5) * w, (y - 0.5) * h, 0).applyMatrix4(m); pos.push(v.x, v.y, v.z); uv.push(u + x * du, t + y * dt); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const o = new THREE.Mesh(g, ART); parent.add(o); return o;
}
const plane = (parent, w, h, mat, p, r) => part(parent, new THREE.PlaneGeometry(w, h), mat, { p, r, line: 0 });

// ---------------------------------------------------------------- 窓の外の景色（横に流れる）
function farTex() {
  return canvasTex(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6cc7ee'); g.addColorStop(0.62, '#d8f1f7'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff'; for (const [x, y, k] of [[120, 90, 1], [420, 60, 1.3], [760, 110, 1.1], [940, 50, 0.7]]) for (const [a, b, r] of [[-34, 4, 22], [0, -8, 32], [36, 4, 24]]) { c.beginPath(); c.arc(x + a * k, y + b * k, r * k, 0, 7); c.fill(); }
    c.lineWidth = 5; c.strokeStyle = '#1a1410'; c.fillStyle = '#7ba3cf'; c.beginPath(); c.moveTo(500, 330); c.lineTo(630, 150); c.lineTo(690, 150); c.lineTo(830, 330); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(630, 150); c.lineTo(690, 150); c.lineTo(728, 200); c.lineTo(696, 190); c.lineTo(668, 212); c.lineTo(636, 192); c.lineTo(596, 198); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#6fa86a'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 16) c.lineTo(x, 318 + Math.sin(x / 1024 * 6.283 * 3) * 18); c.lineTo(w, h); c.fill(); c.stroke();
    c.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = i * 40, bh = 40 + (i * 37 % 60); c.fillStyle = ['#e8dcc4', '#cfd9e2', '#f0c9b0', '#d6e3c2'][i % 4]; c.fillRect(x, 400 - bh, 36, 200); c.strokeRect(x, 400 - bh, 36, 200); c.fillStyle = '#5a7a94'; for (let k = 0; k < bh / 16; k++) for (const a of [6, 21]) c.fillRect(x + a, 406 - bh + k * 16, 9, 8); }
  }, [1, 1]);
}
function nearTex() {
  return canvasTex(2048, 384, (c, w, h) => {
    c.lineWidth = 6; c.strokeStyle = '#1a1410'; c.lineJoin = 'round'; const base = 330;
    const house = (x, bw, bh, col, roof) => { c.fillStyle = col; c.fillRect(x, base - bh, bw, bh); c.strokeRect(x, base - bh, bw, bh); c.fillStyle = roof; c.beginPath(); c.moveTo(x - 16, base - bh); c.lineTo(x + bw / 2, base - bh - 54); c.lineTo(x + bw + 16, base - bh); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#bfe6ee'; c.fillRect(x + 18, base - bh + 22, 44, 40); c.strokeRect(x + 18, base - bh + 22, 44, 40); c.fillRect(x + bw - 62, base - bh + 22, 44, 40); c.strokeRect(x + bw - 62, base - bh + 22, 44, 40); };
    const board = (x, bw, a, b, bg, fg) => { c.fillStyle = '#6b6f78'; for (const k of [30, bw - 42]) { c.fillRect(x + k, 150, 12, 180); c.strokeRect(x + k, 150, 12, 180); } c.fillStyle = bg; c.fillRect(x, 50, bw, 120); c.strokeRect(x, 50, bw, 120); c.fillStyle = fg; c.font = '44px Dela'; c.textAlign = 'center'; c.fillText(a, x + bw / 2, 104); c.font = '28px Dela'; c.fillText(b, x + bw / 2, 146); };
    house(60, 190, 120, '#f4d7c4', '#b5543f'); house(330, 170, 100, '#f7efd6', '#4a5d78'); board(580, 300, 'BIG RADISH', 'So big. Come see.', '#fff', '#0c9a43');
    house(960, 200, 130, '#cfe0ea', '#66794f'); for (let i = 0; i < 5; i++) { c.fillStyle = ['#fff', '#ff7fa8', '#ffe14a', '#7de8ff', '#fff'][i]; c.fillRect(1230 + i * 40, 210, 32, 44); c.strokeRect(1230 + i * 40, 210, 32, 44); } c.beginPath(); c.moveTo(1216, 208); c.lineTo(1440, 208); c.stroke();
    house(1500, 180, 110, '#f2dcae', '#9b5a3c'); board(1740, 270, 'NO HONKING', '(even geese)', '#ffd800', '#1a1410');
    c.fillStyle = '#5a9a54'; c.fillRect(-9, base, w + 20, 80); c.strokeRect(-9, base, w + 20, 90); c.fillStyle = '#8d9098'; for (let x = 0; x < w; x += 64) { c.fillRect(x, 292, 10, 40); } c.fillRect(0, 300, w, 8);
  }, [1, 1]);
}
let FAR, NEAR;
/** 左右の窓の外。返り値の move(dt, はやさ) で流す */
function scenery(parent, o = {}) {
  const r = { speed: o.speed ?? 1, sides: [] };
  for (const s of [-1, 1]) {
    const f = FAR.clone(), n = NEAR.clone(); f.repeat.set(0.9, 1); n.repeat.set(1, 1);
    const fm = new THREE.MeshBasicMaterial({ map: f }), nm = new THREE.MeshBasicMaterial({ map: n, alphaTest: 0.5 });
    plane(parent, 26, 13, fm, [s * 7.5, 2.2, -1], [0, -s * H, 0]); plane(parent, 22, 4.1, nm, [s * 3.3, 0.95, -1], [0, -s * H, 0]); r.sides.push([s, f, n, fm, nm]);
  }
  r.move = (dt, v) => r.sides.forEach(([s, f, n]) => { f.offset.x -= s * dt * v * 0.02; n.offset.x -= s * dt * v * 0.22; });
  r.tint = k => r.sides.forEach(a => { a[3].color.set(k); a[4].color.set(k); });
  return r;
}

// ================================================================ 人
const has = (d, f) => { f(d); return d; };
export const hair = {
  buzz: (h, c) => { part(h, G.dome(0.282, 22, 0.5), c, { p: [0, 0.03, -0.03], r: [-0.45, 0, 0] }); },
  side: (h, c) => { part(h, G.dome(0.294, 22, 0.54), c, { p: [0, 0.04, -0.04], r: [-0.5, 0, 0] }); part(h, G.sphere(0.15), c, { p: [-0.08, 0.235, 0.12], s: [1.5, 0.5, 0.8], r: [0, 0, 0.22] }); part(h, G.sphere(0.08), c, { p: [0.17, 0.2, 0.14], s: [1, 0.7, 0.7] }); },
  long: (h, c) => { part(h, G.dome(0.3, 22, 0.58), c, { p: [0, 0.035, -0.035], r: [-0.42, 0, 0] }); part(h, G.round(0.52, 0.62, 0.2, 0.09), c, { p: [0, -0.16, -0.18] }); for (const s of [-1, 1]) part(h, G.sphere(0.1), c, { p: [s * 0.25, -0.1, 0.02], s: [0.6, 2.2, 0.9] }); },
  puff: (h, c) => { part(h, G.sphere(0.36), c, { p: [0, 0.13, -0.09] }); for (let i = 0; i < 7; i++) { const a = -0.2 + i / 6 * (PI + 0.4); part(h, G.sphere(0.11, 12), c, { p: [Math.cos(a) * 0.3, 0.14 + Math.sin(a) * 0.22, 0.08] }); } },
  boss: (h, c) => { for (const s of [-1, 1]) { part(h, G.sphere(0.12), c, { p: [s * 0.225, 0.06, -0.05], s: [0.62, 1.15, 1.35] }); part(h, G.cap(0.034, 0.1, 8), c, { p: [s * 0.058, -0.082, 0.262], r: [0, 0, H + s * 0.22], line: 0.7 }); } part(h, G.sphere(0.2), c, { p: [0, 0.03, -0.14], s: [1.15, 1, 0.75] }); for (let i = 0; i < 6; i++) part(h, G.cap(0.012, 0.3, 6), c, { p: [-0.1 + i * 0.045, 0.262 - Math.abs(i - 2.5) * 0.012, 0.0], r: [1.2, 0, 1.15], line: 0.4 }); },
  hat: (h, c) => { part(h, G.dome(0.29, 22, 0.55), 0x5a3a22, { p: [0, 0.02, -0.04], r: [-0.4, 0, 0] }); part(h, G.cyl(0.25, 0.31, 0.2, 20), c, { p: [0, 0.27, -0.02] }); part(h, G.cyl(0.31, 0.46, 0.09, 22), c, { p: [0, 0.16, -0.01] }); },
};
/** 動く人形。足を1つにまとめて軽くする */
const cast = o => { const d = P.doll(o); d.legs?.forEach(bake); return d; };
// 人ごみは数が多いので、丸い形の細かさを落として軽くする
const LOW = new Map();
function low(g) {
  const q = g.parameters, k = g.uuid; if (!q || !/^(Sphere|Capsule)/.test(g.type)) return g; if (LOW.has(k)) return LOW.get(k);
  const small = q.radius < 0.12, n = g.type[0] === 'S' ? new THREE.SphereGeometry(q.radius, Math.min(q.widthSegments, small ? 10 : 18), Math.min(q.heightSegments, small ? 6 : 11), q.phiStart, q.phiLength, q.thetaStart, q.thetaLength) : new THREE.CapsuleGeometry(q.radius, q.height ?? q.length, 3, small ? 7 : 10);
  LOW.set(k, smoothNormals(n)); return n;
}
/** 動かない人（人ごみ用）。姿勢を決めて、まるごと1つにまとめる */
export function statue(o, pose = {}, mood = 'calm', bakeIt = true) {
  const d = P.doll({ ...o, keep: true }); d.set(pose, true); d.mood = mood; d.blink = 99; d.t = 0; for (let i = 0; i < 40; i++) d.update(0.04);
  const prune = m => { [...m.children].forEach(prune); m.userData.live = false; if (!m.visible) { m.parent.remove(m); return; } if (m.isMesh) { m.geometry = low(m.geometry); if (m.material.isMeshBasicMaterial) m.material = toon(m.material.color.getHex()); } };
  prune(d.root); const g = group(null); g.add(d.root); g.userData.head = 1.53 * (o.scale ?? 1); return bakeIt ? bake(g) : g;
}
const SK = [0xf3c49a, 0xe8b488, 0xc98f63, 0x8f5f3f, 0xf7d3b0], TOPS = [0x35507a, 0x8a4a63, 0x4f7a5c, 0xd9a441, 0x5b5b66, 0xb5543f, 0x6a7fb0, 0xe8e2d2], BOT = [0x2a2f45, 0x4a4038, 0x35384a, 0x6b5a48], HC = [0x2b211c, 0x54382b, 0x1d1a20, 0x7a5236], HF = ['bob', 'side', 'short', 'long', 'perm', 'buzz', 'bun', 'father'];
const anyone = i => ({ skin: SK[i * 3 % 5], top: TOPS[i % 8], bottom: BOT[i % 4], hair: hair[HF[i % 8]] ?? P.hair[HF[i % 8]], hairColor: HC[i * 5 % 4], scale: 0.94 + (i * 7 % 5) * 0.03, glasses: i % 4 === 2 ? 0x2a2422 : undefined });
const PHONE = { rx: -0.9, re: -1.25, rz: -0.12, lx: 0.1, le: -0.2, nod: 0.45 }, STRAP = { rx: -2.75, re: -0.15, rz: 0.05, nod: 0.1 }, STANDING = { lx: 0.1, rx: 0.1, le: -0.2, re: -0.2, nod: 0.1 };
/** 人ごみ。list: [種類の番号, x, z, 向き, 姿勢] を1つにまとめる */
function crowd(parent, list) {
  const g = group(null); for (const [i, x, z, ry, p = STANDING] of list) { const s = statue(anyone(i), p, 'calm', false); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); if (p === PHONE) part(s, G.round(0.09, 0.17, 0.02, 0.02), 0x22242c, { p: [0.16, 1.12, 0.42], r: [-0.8, 0, 0] }); }
  bake(g); parent?.add(g); return g;
}
function people() {
  const t = T;
  // 立ったまま寝る会社員
  t.sal = has(cast({ top: 0x2f3b55, bottom: 0x2a3148, hair: hair.side, shoes: 0x2a1c18, scale: 1.02, extra: d => {
    part(d.body, G.box(0.13, 0.34, 0.02), 0xffffff, { p: [0, 0.36, 0.205], r: [-0.14, 0, 0], line: 0.5 }); part(d.body, G.box(0.05, 0.3, 0.02), 0xd8202f, { p: [0, 0.34, 0.222], r: [-0.14, 0, 0], line: 0.5 });
  } }), d => { d.squint = true; d.bub = part(d.head, G.sphere(0.13, 16), new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.72 }), { p: [0.12, -0.06, 0.38], line: 0 }); d.case = group(d.arms[0].hand, [0, -0.12, 0]); part(d.case, G.round(0.1, 0.3, 0.42, 0.03), 0x5a3a22, { p: [0, -0.2, 0] }); part(d.case, G.torus(0.06, 0.015), 0x3a2418, { r: [0, H, 0] }); bake(d.case); });
  // 大きなランドセルの小学生
  t.kid = has(cast({ scale: 0.7, top: 0x4aa3df, bottom: 0x35507a, hair: hair.buzz, extra: d => { part(d.head, G.dome(0.3, 20, 0.44), 0xffd21f, { p: [0, 0.08, -0.05], r: [-0.42, 0, 0] }); part(d.head, G.cyl(0.19, 0.21, 0.02, 18), 0xffd21f, { p: [0, 0.225, 0.17], r: [-0.12, 0, 0] }); } }), d => {
    const b = d.bag = group(d.body, [0, 0.34, -0.36]); part(b, G.round(0.72, 0.86, 0.36, 0.1), 0x8a4fc0); part(b, G.round(0.74, 0.56, 0.1, 0.08), 0x9d63d2, { p: [0, 0.14, -0.2] }); part(b, G.box(0.1, 0.1, 0.04), 0xf2c230, { p: [0, -0.16, -0.24] }); part(b, G.cyl(0.022, 0.022, 0.5, 8), 0xffffff, { p: [0.4, 0.2, 0], r: [0, 0, 0.1] }); bake(b); });
  // 上品なおばあさん
  t.gran = has(cast({ scale: 0.86, top: 0x7a5fa8, bottom: 0x4a3a6a, hair: P.hair.bun, hairColor: 0xf0eeea, browColor: 0xc8c4be, shoes: 0x3a2a4a, extra: d => { for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; part(d.body, G.sphere(0.022, 8), 0xfffbea, { p: [Math.sin(a) * 0.14, 0.5 - Math.cos(a) * 0.05, 0.14 + Math.cos(a) * 0.05], line: 0.5 }); } part(d.body, G.sphere(0.05, 10), 0xf2c230, { p: [-0.13, 0.36, 0.2], s: [1, 1, 0.5] }); } }), d => { d.squint = true; });
  // 部活帰りの高校生
  t.hs = has(cast({ top: 0x1f8a5a, bottom: 0x1f8a5a, hair: P.hair.short, skin: 0xe8b488, extra: d => { for (const s of [-1, 1]) part(d.body, G.box(0.03, 0.42, 0.02), 0xffffff, { p: [s * 0.12, 0.3, 0.215], r: [-0.12, 0, 0], line: 0 }); } }), d => { const b = d.bag = group(d.body, [0.32, 0.02, -0.12], [0, 0, 0.1]); part(b, G.cap(0.2, 0.5, 14), 0xe8453c, { r: [H, 0, 0] }); part(b, G.box(0.03, 0.12, 0.8), 0xffffff, { p: [0.19, 0, 0], line: 0 }); bake(b); });
  // いっしょに来た旅行仲間（地図はいつも逆さま）
  t.pal = has(cast({ top: 0xf29a2e, bottom: 0xcdb98a, skin: 0xb9784f, hair: hair.hat, hairColor: 0x3f9a8c, shoes: 0xe8453c, brow: 1.2, extra: d => { part(d.body, G.round(0.2, 0.14, 0.1, 0.03), 0x2a2422, { p: [0, 0.22, 0.27] }); part(d.body, G.cyl(0.05, 0.05, 0.06, 14), 0x8fb7c9, { p: [0, 0.22, 0.34], r: [H, 0, 0] }); for (const [x, y] of [[-0.14, 0.36], [0.15, 0.3], [-0.1, 0.12], [0.12, 0.1]]) part(d.body, G.sphere(0.04, 8), 0xfff3d0, { p: [x, y, 0.21], s: [1, 1, 0.4], line: 0.5 }); } }), d => {
    d.map = group(d.body, [0, 0.38, 0.52], [-0.5, 0, 0]); part(d.map, G.box(0.62, 0.42, 0.01), 0xf7f0dc); const m = part(d.map, new THREE.PlaneGeometry(0.58, 0.38), flat(0xffffff, { map: canvasTex(256, 168, (c, w, h) => { c.translate(w, h); c.rotate(PI); c.fillStyle = '#fff7e0'; c.fillRect(0, 0, w, h); c.fillStyle = '#7ec8e8'; c.fillRect(0, 118, w, 50); c.strokeStyle = '#1a1410'; c.lineWidth = 4; c.strokeRect(4, 4, w - 8, h - 8); c.strokeStyle = '#0c9a43'; c.lineWidth = 10; c.beginPath(); c.moveTo(20, 140); c.quadraticCurveTo(120, 20, 236, 90); c.stroke(); c.strokeStyle = '#1457d6'; c.beginPath(); c.moveTo(30, 40); c.lineTo(220, 140); c.stroke(); c.fillStyle = '#e3122d'; c.beginPath(); c.arc(206, 52, 13, 0, 7); c.fill(); c.font = '46px Dela'; c.fillText('JAPAN', 26, 60); }) }), { p: [0, 0, 0.009], line: 0 }); m.userData.live = true; });
  t.MAPPOSE = { lx: -1.1, rx: -1.1, le: -0.75, re: -0.75, lz: 0.05, rz: -0.05 };
  // 大声で電話する人
  t.boss = has(cast({ top: 0x7d7468, bottom: 0x6a6258, hair: hair.boss, hairColor: 0x2b2320, brow: 2.0, scale: 1.08, shoes: 0x2a1c18, extra: d => { part(d.body, G.box(0.13, 0.34, 0.02), 0xbfe0f5, { p: [0, 0.36, 0.205], r: [-0.14, 0, 0], line: 0.5 }); part(d.body, G.box(0.07, 0.36, 0.02), 0xf2c230, { p: [0, 0.32, 0.222], r: [-0.14, 0, 0], line: 0.5 }); } }), d => { d.phone = part(d.arms[1].hand, G.round(0.1, 0.2, 0.03, 0.02), 0xe3122d, { p: [-0.07, -0.02, 0.02], r: [0.2, 0, 0] }); });
  t.CALL = { rx: -2.05, rz: 0.62, re: -2.1, lx: -0.6, lz: -0.5, le: -1.0 };
  // 駅員さん
  t.master = has(cast({ top: 0x26345f, bottom: 0x1e2a4d, glove: 0xffffff, hair: hair.side, hairColor: 0x8a8a8e, shoes: 0x17151a, scale: 1.03, extra: d => { cap(d.head); for (const y of [0.42, 0.3, 0.18]) for (const s of [-1, 1]) part(d.body, G.sphere(0.024, 8), 0xf2c230, { p: [s * 0.08, y, 0.23 - (y - 0.18) * 0.12], line: 0.5 }); } }), d => {});
  // バッジをつけた人
  t.mum = has(cast({ top: 0xe8d3b8, bottom: 0x4a5a7a, hair: hair.long, hairColor: 0x54382b, shoes: 0xffffff, scale: 0.98 }), d => { const b = d.bag = group(d.body, [0.17, 0.1, 0.36], [0, 0.1, 0]); part(b, G.round(0.4, 0.34, 0.14, 0.05), 0x3f7f8f); for (const s of [-1, 1]) part(b, G.cap(0.014, 0.42, 6), 0x2a5a66, { p: [s * 0.1, 0.34, 0], r: [0, 0, s * -0.12] }); bake(b); d.tag = group(b, [0.02, -0.04, 0.1]); part(d.tag, G.cyl(0.13, 0.13, 0.02, 24), 0xff5a90, { r: [H, 0, 0] }); decals(d.tag, [['tag', [0, 0, 0.012], [0, 0, 0], 0.19, 0.19]]); part(d.tag, G.torus(0.03, 0.008), 0xc9ccd2, { p: [0, 0.14, 0], line: 0.5 }); });
  // ベビーカーの親
  t.dad = has(cast({ top: 0x6f9a5a, bottom: 0x4a4038, hair: hair.buzz, hairColor: 0x3a2a20, skin: 0xe8b488, shoes: 0xe8e2d2, scale: 1.0, extra: d => { for (const y of [0.42, 0.3, 0.18]) part(d.body, G.sphere(0.02, 8), 0xffffff, { p: [0, y, 0.24 - (y - 0.18) * 0.13], line: 0.5 }); } }), d => {});
  t.cast = [t.sal, t.kid, t.gran, t.hs, t.pal, t.boss, t.master, t.mum, t.dad]; t.cast.forEach(d => { addDoll(d, t.root); d.root.visible = false; });
}
/** 駅員の帽子 */
export function cap(h, s = 1) { const g = group(h, [0, 0.25, -0.01]); g.scale.setScalar(s); part(g, G.cyl(0.27, 0.285, 0.12, 22), 0x26345f, { p: [0, 0, -0.01] }); part(g, G.cyl(0.35, 0.28, 0.1, 22), 0x26345f, { p: [0, 0.1, -0.01] }); part(g, G.cyl(0.288, 0.292, 0.05, 22), 0xe3122d, { p: [0, -0.02, -0.01], line: 0.5 }); part(g, G.sphere(0.05, 10), 0xf2c230, { p: [0, 0.08, 0.3], s: [1, 1.1, 0.5] }); part(g, G.cyl(0.22, 0.24, 0.025, 20), 0x15151c, { p: [0, -0.06, 0.2], r: [0.35, 0, 0] }); return g; }
/** 人形を置く。parent は場所の group */
export function put(d, parent, p, ry = 0, pose = {}, mood = 'calm') { parent.add(d.root); d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(0, ry, 0); d.root.scale.setScalar(d.o.scale ?? 1); d.rest(); d.set({ bow: 0, nod: 0, tilt: 0, turn: 0, twist: 0, lean: 0, lk: 0, rk: 0, ...pose }, true); d.mood = mood; d.look = null; d.snappy = 11; d.update(0.001); return d; }
/** 座席にすわらせる（腰から曲げる） */
export const SIT = { lk: -1.45, rk: -1.45, lx: -0.6, rx: -0.6, le: -0.7, re: -0.7, lz: -0.05, rz: 0.05 };
export const hideCast = () => T.cast.forEach(d => { d.root.visible = false; d._mid = 0; d._x = undefined; });

// ================================================================ 駅（改札とエスカレーター）
const SLOPE = Math.atan(0.5);
function station() {
  const g = group(null), r = { g }, st = group(g), dec = [];
  const tile = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#ded8ca'; c.fillRect(0, 0, w, h); c.fillStyle = '#d2cbbb'; c.fillRect(0, 0, 64, 64); c.fillRect(64, 64, 64, 64); c.strokeStyle = '#b0a896'; c.lineWidth = 2; c.strokeRect(0, 0, 64, 64); c.strokeRect(64, 64, 64, 64); }, [7, 14]); plane(g, 7.2, 14.4, toon(0xffffff, { map: tile }), [0, 0, 2.8], [-H, 0, 0]);
  T.dots = canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#ffce1f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const x = 8 + (i % 4) * 16, y = 8 + (i >> 2) * 16; c.fillStyle = '#c98f00'; c.beginPath(); c.arc(x + 1, y + 2, 6, 0, 7); c.fill(); c.fillStyle = '#ffe272'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } }, [1, 24]); plane(g, 0.3, 7.2, toon(0xffffff, { map: T.dots }), [0, 0.012, 4.6], [-H, 0, 0]);
  for (const s of [-1, 1]) { part(st, G.box(0.1, 9, 22), s < 0 ? 0xe9e2d0 : 0xe3dccb, { p: [s * 3.55, 4.5, -3] }); part(st, G.box(0.14, 0.9, 12), 0x3f8f86, { p: [s * 3.5, 0.45, 3.6] }); for (const z of [-3.4, 3.4]) part(st, G.cyl(0.2, 0.2, 3.8, 14), 0xf4f0e4, { p: [s * 2.95, 1.9, z] }); }
  part(st, G.box(7.2, 0.14, 12), 0xf2ede0, { p: [0, 3.75, 2.2] }); for (const z of [-2, 0.4, 2.8]) plane(g, 3.4, 0.22, flat(0xffffff), [0, 3.67, z], [H, 0, 0]);
  // 改札機
  const cab = (x, on) => { part(st, G.round(0.27, 0.98, 1.75, 0.05), 0xeaf0f3, { p: [x, 0.49, 0] }); part(st, G.box(0.29, 0.05, 1.8), 0x3a4654, { p: [x, 1.0, 0], line: 0.6 }); part(st, G.box(0.3, 0.1, 1.5), on ? 0x2fc46a : 0xff6a8a, { p: [x, 0.62, 0], line: 0.5 }); dec.push(['touch', [x, 1.035, 0.62], [-H, 0, 0], 0.24, 0.17]); for (const s of [-1, 1]) dec.push(['hand', [x + s * 0.137, 0.32, 0.45], [0, s * H, 0], 0.2, 0.2]); };
  [-1.38, -0.46, 0.46, 1.38].forEach((x, i) => cab(x, i % 2)); part(st, G.box(1.4, 1.05, 0.1), 0xcfd6da, { p: [2.3, 0.52, 0] }); part(st, G.box(1.4, 1.05, 0.1), 0xcfd6da, { p: [-2.3, 0.52, 0] });
  r.flaps = [-0.92, 0, 0.92].flatMap(cx => [-1, 1].map(s => { const f = group(g, [cx + s * 0.32, 0.72, -0.1]); part(f, G.round(0.3, 0.4, 0.06, 0.05), 0xff6a2a, { p: [-s * 0.16, 0, 0] }); part(f, G.box(0.16, 0.06, 0.07), 0xffffff, { p: [-s * 0.16, 0, 0], line: 0.4 }); bake(f); f.userData.s = s; return f; }));
  r.flap = (open, i = 1) => Promise.all([0, 1].map(k => r.flaps[i * 2 + k]).map(f => move(f, { r: [0, open ? f.userData.s * -H : 0, 0] }, 0.12, ease.out))); for (const i of [0, 2]) for (const k of [0, 1]) { const f = r.flaps[i * 2 + k]; f.rotation.y = f.userData.s * -H; }
  r.screen = group(g, [0.46, 1.2, -0.35], [-0.35, 0, 0]); part(r.screen, G.box(0.27, 0.22, 0.05), 0x3a4654); r.no = decals(r.screen, [['no', [0, 0, 0.03], [0, 0, 0], 0.23, 0.18]]); r.ok = decals(r.screen, [['ok', [0, 0, 0.03], [0, 0, 0], 0.23, 0.18]]); r.ok.visible = false;
  dec.push(['gates', [0, 3.05, -0.9], [0, 0, 0], 3.3, 0.64], ['exit', [-3.47, 2.0, -1.2], [0, H, 0], 2.2, 0.57], ['nap', [-3.47, 1.85, 1.2], [0, H, 0], 1.0, 1.35], ['sorry', [-3.47, 1.85, 2.4], [0, H, 0], 1.0, 1.35], ['face', [3.47, 1.9, -2.2], [0, -H, 0], 1.1, 1.3]); part(st, G.box(3.4, 0.72, 0.08), 0x1d2f5e, { p: [0, 3.05, -0.95] });
  // 券売機。手前の1台は、前の板があく
  for (const z of [-1.0, 2.35]) { part(st, G.box(0.8, 2.0, 0.95), 0xdfe7ee, { p: [3.1, 1.0, z] }); dec.push(['ticket', [2.69, 1.25, z], [0, -H, 0], 0.86, 1.1]); }
  part(st, G.box(0.06, 2.1, 1.1), 0x2a2422, { p: [3.48, 1.05, 0.68] }); part(st, G.box(0.8, 0.14, 1.1), 0xdfe7ee, { p: [3.1, 2.07, 0.68] }); for (const s of [-1, 1]) part(st, G.box(0.8, 2.0, 0.08), 0xdfe7ee, { p: [3.1, 1.0, 0.68 + s * 0.53] });
  part(st, G.box(0.9, 0.3, 4.6), 0x1457d6, { p: [3.1, 2.36, 0.68] });
  r.panel = group(g, [2.69, 0, 0.16]); const pn = group(r.panel, [0, 0, 0.52]); part(pn, G.box(0.06, 1.98, 0.98), 0xdfe7ee, { p: [0, 1.0, 0] }); bake(pn); decals(pn, [['ticket', [-0.035, 1.25, 0], [0, -H, 0], 0.86, 1.1]]);
  decals(g, dec);
  // エスカレーター（左がのぼり、右がくだり）
  r.esc = [[-0.0, 1], [1.72, -1]].map(([x, dir]) => {
    const e = group(g, [x, 0, -4.4]), steps = group(e), L = 10.4 / Math.cos(SLOPE);
    for (let i = -1; i < 26; i++) { part(steps, G.box(1.04, 0.2, 0.42), 0x59616c, { p: [0, i * 0.2 + 0.1, -i * 0.4], line: 0.6 }); part(steps, G.box(1.04, 0.03, 0.05), 0xffd21f, { p: [0, i * 0.2 + 0.2, -i * 0.4 + 0.19], line: 0 }); } bake(steps);
    for (const s of [-1, 1]) { part(st, G.box(0.1, 0.95, L), 0xbcc8d0, { p: [x + s * 0.6, 2.6 + 0.4, -4.4 - 5.2], r: [SLOPE, 0, 0] }); part(st, G.cap(0.07, L, 8), 0x24262e, { p: [x + s * 0.6, 2.6 + 0.92, -4.4 - 5.2], r: [SLOPE - H, 0, 0] }); part(st, G.box(0.12, 0.88, 0.9), 0xbcc8d0, { p: [x + s * 0.6, 0.44, -4.0] }); part(st, G.cap(0.07, 0.8, 8), 0x24262e, { p: [x + s * 0.6, 0.92, -4.0], r: [H, 0, 0] }); }
    part(st, G.box(1.1, 0.04, 0.9), 0x9aa7b2, { p: [x, 0.0, -3.9] }); return { steps, dir, x };
  });
  part(st, G.box(0.52, 0.5, 11.7), 0xd9d2c0, { p: [0.86, 2.95, -9.6], r: [SLOPE, 0, 0] }); part(st, G.box(0.52, 0.7, 0.3), 0xd9d2c0, { p: [0.86, 0.35, -4.35] }); for (const [x, w] of [[-2.1, 2.9], [2.95, 1.2]]) part(st, G.box(w, 0.3, 11.7), 0xe3dccb, { p: [x, 2.95, -9.6], r: [SLOPE, 0, 0] });
  part(st, G.box(2.95, 7, 0.1), 0xe9e2d0, { p: [-2.12, 3.5, -4.3] }); part(st, G.box(1.25, 7, 0.1), 0xe9e2d0, { p: [3.0, 3.5, -4.3] }); plane(g, 9, 9, flat(0xfff3cf), [0, 7.5, -16.4]); part(st, G.box(7.2, 0.14, 13.5), 0xf2ede0, { p: [0, 7.0, -10], r: [SLOPE, 0, 0] });
  decals(g, [['station', [0, 6.5, -14.8], [0, 0, 0], 3.2, 0.94]]);
  // エスカレーターに乗っている人（左に1列）
  r.riders = [0, 1, 2, 3, 4].map(i => { const s = statue(anyone(i + 1), [STANDING, PHONE][i % 2]); g.add(s); s.rotation.y = PI; s.userData.s0 = 1.7 + i * 0.95; return s; }); r.rx = -0.24;
  r.ride = 0; r.fall = 0; r.speed = 0.3;
  r.place = () => r.riders.forEach((s, i) => { const d = s.userData.s0 + r.ride; s.position.set(r.rx, 0.24 + d * 0.5, -4.4 - d); s.rotation.set(0, PI, 0); });
  for (const s of [-1, 1]) part(st, G.box(1.7, 3.8, 0.12), 0xe9e2d0, { p: [s * 2.75, 1.9, 9.0] }); part(st, G.box(7.0, 0.86, 0.16), 0x1457d6, { p: [0, 3.3, 8.86] }); part(st, G.box(9, 0.1, 5), 0xb9b2a2, { p: [0, -0.06, 11.4] }); const fr = FAR.clone(); fr.repeat.set(0.4, 0.75); fr.offset.set(0.45, 0.12); plane(g, 14, 9, flat(0xffffff, { map: fr }), [0, 3.0, 13.5], [0, PI, 0]); decals(g, [['exit', [0, 3.3, 8.76], [0, PI, 0], 2.6, 0.68], ['bow', [2.75, 1.7, 8.93], [0, PI, 0], 1.0, 1.35], ['chips', [-2.75, 1.7, 8.93], [0, PI, 0], 1.0, 1.35]]);
  // うしろの列（改札で待つ人）
  r.queue = [crowd(g, [[0, -0.25, 3.6, PI], [2, -0.35, 4.5, PI, PHONE], [5, -0.2, 5.4, PI]]), crowd(g, [[3, 0.3, 3.9, PI, PHONE], [6, 0.3, 4.9, PI], [1, 0.2, 5.8, PI, PHONE]])]; r.queue.forEach(q => { q.visible = false; });
  bake(st); return r;
}

// ================================================================ ホーム
function platform() {
  const g = group(null), r = { g }, st = group(g), dec = [];
  part(st, G.box(40, 0.3, 7), 0xcac5b8, { p: [0, -0.15, 2.12], line: 0.6 }); part(st, G.box(40, 1.2, 0.2), 0x8d9098, { p: [0, -0.75, -1.4] }); part(st, G.box(40, 0.02, 0.14), 0xffffff, { p: [0, 0.01, -1.28], line: 0 });
  const dt = T.dots.clone(); dt.repeat.set(80, 1); plane(g, 26, 0.32, toon(0xffffff, { map: dt }), [0, 0.012, -0.72], [-H, 0, 0]);
  dec.push(['line', [-1.12, 0.014, 0.0], [-H, 0, 0], 0.9, 0.46], ['line', [1.12, 0.014, 0.0], [-H, 0, 0], 0.9, 0.46], ['off', [0, 0.014, 0.0], [-H, 0, 0], 0.9, 0.46]);
  for (const x of [-4.2, 4.2]) { part(st, G.box(0.3, 3.8, 0.3), 0x3f8f86, { p: [x, 1.9, 1.4] }); dec.push(['track', [x, 2.3, 1.56], [0, 0, 0], 0.36, 0.28], [x < 0 ? 'chips' : 'bow', [x, 1.45, 1.57], [0, 0, 0], 0.62, 0.84]); }
  part(st, G.box(40, 0.16, 5.6), 0xe9e2d0, { p: [0, 3.8, 1.7] }); for (let x = -8; x <= 8; x += 2) part(st, G.box(0.12, 0.16, 5.4), 0x3f8f86, { p: [x, 3.66, 1.7], line: 0.6 });
  // 線路と、むこうのホーム
  part(st, G.box(40, 0.1, 9), 0x8f877a, { p: [0, -1.3, -5.6], line: 0 }); for (const z of [-2.4, -3.8, -6.0, -7.2]) part(st, G.box(40, 0.12, 0.08), 0x6a6e78, { p: [0, -1.18, z], line: 0.5 }); for (let x = -14; x <= 14; x += 0.7) part(st, G.box(0.2, 0.08, 2.1), 0x6b4a33, { p: [x, -1.26, -3.1], line: 0 });
  part(st, G.box(40, 1.6, 0.3), 0xb9b2a2, { p: [0, -0.5, -8.6] }); for (let x = -12; x <= 12; x += 0.8) part(st, G.box(0.06, 1.0, 0.06), 0xf4f0e4, { p: [x, 0.8, -8.6], line: 0.5 }); part(st, G.box(40, 0.07, 0.08), 0xf4f0e4, { p: [0, 1.25, -8.6], line: 0.5 });
  for (const [x, n] of [[-3.4, 'umb'], [0.1, 'sock'], [3.6, 'quiet']]) dec.push([n, [x, 0.72, -8.4], [0, 0, 0], 2.6, 0.92]);
  r.back = new THREE.MeshBasicMaterial({ map: FAR.clone() }); r.back.map.repeat.set(1, 1); plane(g, 34, 17, r.back, [0, 2.6, -14]);
  // つりさげ看板（うら返すと…）と、発車案内
  r.sign = group(g, [0, 3.42, 0.9]); part(r.sign, G.box(2.3, 0.7, 0.07), 0xffffff, { p: [0, -0.4, 0] }); for (const s of [-1, 1]) part(r.sign, G.cyl(0.025, 0.025, 0.3, 8), 0x3a4654, { p: [s * 0.8, 0.05, 0] }); bake(r.sign); decals(r.sign, [['station', [0, -0.4, 0.037], [0, 0, 0], 2.26, 0.66]]);
  part(st, G.box(1.9, 0.44, 0.12), 0x141414, { p: [-2.7, 3.1, 1.2] }); dec.push(['board', [-2.7, 3.1, 1.27], [0, 0, 0], 1.84, 0.38]);
  // 自動販売機・ベンチ
  part(st, G.box(1.0, 1.95, 0.7), 0xe3122d, { p: [3.0, 0.97, 3.4], r: [0, -0.5, 0] }); part(st, G.box(0.8, 0.7, 0.04), 0xbfe9ff, { p: [2.83, 1.4, 3.7], r: [0, -0.5, 0] }); for (let i = 0; i < 5; i++) part(st, G.cyl(0.05, 0.05, 0.2, 10), [0xffd21f, 0x0c9a43, 0x1457d6, 0xff7fa8, 0xffffff][i], { p: [2.54 + i * 0.145, 1.42, 3.6 + i * 0.079], line: 0.6 });
  for (let i = 0; i < 3; i++) { part(st, G.round(0.5, 0.08, 0.46, 0.03), 0x2f7fd0, { p: [-3.2 + i * 0.56, 0.44, 2.9] }); part(st, G.round(0.5, 0.5, 0.07, 0.05), 0x2f7fd0, { p: [-3.2 + i * 0.56, 0.76, 3.12] }); } part(st, G.box(1.7, 0.4, 0.1), 0x6a6e78, { p: [-2.64, 0.2, 2.9] });
  decals(g, dec);
  // 電車（外）。ドアは x=0
  const tr = r.train = group(g), b = group(tr), GRN = 0x1f9d63, SIL = 0xe3e8ec, Z = -1.72;
  const wall = (x, y, w, h, c = SIL, o) => part(b, G.box(w, h, 0.1), c, { p: [x, y, Z], ...o });
  for (const s of [-1, 1]) { wall(s * 0.92, 0.95, 0.46, 2.1); wall(s * 2.3, 0.3, 2.3, 0.95); wall(s * 2.3, 0.65, 2.3, 0.16, GRN, { p: [s * 2.3, 0.62, Z + 0.03], line: 0.5 }); for (const a of [1.32, 3.28]) wall(s * a, 1.3, 0.36, 1.2); wall(s * 5.6, 0.95, 4.3, 2.1); wall(s * 5.6, 0.62, 4.3, 0.16, GRN, { p: [s * 5.6, 0.62, Z + 0.02], line: 0.5 }); for (const a of [4.1, 4.75]) wall(s * a, 1.0, 0.6, 1.98, 0xc3ccd3, { p: [s * a, 1.0, Z + 0.03] }); wall(s * 6.6, 1.35, 1.7, 0.9, 0x6f93a8, { p: [s * 6.6, 1.35, Z + 0.03] }); }
  wall(0, 2.35, 15.6, 0.78, SIL, { p: [0, 2.35, Z - 0.004] }); wall(0, 2.16, 15.6, 0.1, 0xff8a00, { p: [0, 2.2, Z + 0.03], line: 0.4 }); wall(0, -0.55, 15.6, 0.9, 0x5a626c, { p: [0, -0.55, Z - 0.02] }); part(b, G.box(15.6, 0.16, 2.9), 0xa9b3bb, { p: [0, 2.8, -3.1] }); part(b, G.cap(0.12, 15.4, 8), 0xa9b3bb, { p: [0, 2.78, Z], r: [0, 0, H] });
  part(b, G.box(7.4, 0.1, 2.7), 0xb9bec6, { p: [0, -0.05, -3.1] }); part(b, G.box(7.4, 0.9, 0.1), 0xf0ead8, { p: [0, 0.4, -4.4] }); part(b, G.box(7.4, 0.8, 0.1), 0xf0ead8, { p: [0, 2.35, -4.4] }); for (const x of [-3.6, -1.2, 1.2, 3.6]) part(b, G.box(0.3, 2.8, 0.12), 0xf0ead8, { p: [x, 1.35, -4.4] }); part(b, G.box(7, 0.4, 0.5), 0x2f8f6a, { p: [0, 0.3, -4.05] }); for (const s of [-1, 1]) part(b, G.box(0.06, 2.8, 2.6), 0xe3dccb, { p: [s * 3.7, 1.35, -3.1] });
  bake(b); r.doors = [-1, 1].map(s => { const d = group(tr, [s * 0.345, 0, Z - 0.05]); part(d, G.box(0.68, 2.0, 0.05), 0xd3dbe1, { p: [0, 1.0, 0] }); part(d, G.box(0.44, 0.9, 0.06), 0x8fc3d6, { p: [0, 1.4, 0] }); part(d, G.box(0.04, 2.0, 0.07), 0xffd21f, { p: [-s * 0.326, 1.0, 0], line: 0 }); bake(d); return d; }); r.leaf = k => r.doors.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (0.345 + 0.64 * k); }); r.dk = 0;
  r.slideDoors = (k, sec = 0.4) => { const a = r.dk; r.dk = k; audio.play('doorSlide', { volume: 0.8 }); return tween(sec, t => r.leaf(a + (k - a) * t)); };
  r.inside = crowd(tr, [[1, -2.7, -2.5, 0, PHONE], [4, -2.0, -2.8, 0.4], [6, -1.5, -2.3, -0.3, PHONE], [3, 1.6, -2.5, 0.2, PHONE], [5, 2.2, -2.9, -0.4], [2, 2.8, -2.4, 0.1]]);
  r.jam = [crowd(tr, [[0, -0.36, -2.15, 0.15], [5, -0.5, -2.75, 0.3], [2, -0.22, -3.3, 0]]), crowd(tr, [[3, 0.36, -2.2, -0.2, PHONE], [7, 0.5, -2.8, -0.2], [1, 0.2, -3.5, 0.1]])];
  // ホームの列
  r.lineA = crowd(g, [[4, -1.28, 0.1, PI, PHONE], [1, -1.34, 0.9, PI]]); r.lineB = crowd(g, [[6, 1.28, 0.15, PI], [2, 1.34, 0.95, PI, PHONE]]);
  // 特大のスーツケース（2つに割れる）
  const sc = r.case = group(g, [1.35, 0, 1.0]); const half = (s, c) => { const h = group(sc, [-0.5, 0, 0]); part(h, G.round(1.0, 1.4, 0.3, 0.12), c, { p: [0.5, 0.85, s * 0.155] }); for (const x of [0.2, 0.5, 0.8]) part(h, G.box(0.05, 1.25, 0.03), 0xc93a7a, { p: [x, 0.85, s * 0.31], line: 0.4 }); for (const x of [0.15, 0.85]) part(h, G.cyl(0.07, 0.07, 0.06, 10), 0x24262e, { p: [x, 0.07, s * 0.16], r: [0, 0, H] }); bake(h); return h; }; r.halves = [half(-1, 0xe85a9a), half(1, 0xe85a9a)]; const hd = group(sc); part(hd, G.torus(0.2, 0.03), 0x24262e, { p: [0, 1.6, -0.1], s: [1, 0.8, 1] }); bake(hd); sc.visible = false;
  bake(st); return r;
}

// ================================================================ 通勤電車の中
export const SEAT = 0.42; // 座面の高さ
function carriage() {
  const g = group(null), r = { g }, st = group(g), dec = [];
  const W = 1.5, WALL = 0xf0ead8, LINE = 0x2f8f6a;
  part(st, G.box(3.0, 0.1, 11), 0xaeb6bf, { p: [0, -0.05, 0] }); part(st, G.box(0.9, 0.012, 11), 0x96a0aa, { p: [0, 0.004, 0], line: 0 });
  part(st, G.box(3.1, 0.1, 11), 0xf7f3e6, { p: [0, 2.82, 0] }); for (const s of [-1, 1]) plane(g, 0.2, 10, flat(0xffffff), [s * 0.42, 2.765, 0], [H, 0, 0]); part(st, G.box(0.3, 0.05, 10.6), 0xd9d2c0, { p: [0, 2.75, 0], line: 0.5 });
  for (const s of [-1, 1]) {
    const x = s * W, box = (z, y, d, h, c = WALL, o) => part(st, G.box(0.1, h, d), c, { p: [x, y, z], ...o });
    // 窓の下・上・柱
    for (const [z, d] of [[0, 3.0], [-4.05, 2.1], [4.3, 2.4]]) { box(z, 0.42, d, 0.84); box(z, 2.42, d, 0.74); } for (const z of [-1.5, 1.5, -2.98, 2.98, -5.0]) box(z, 1.4, 0.2, 2.8, WALL); part(st, G.box(0.14, 0.05, 2.9), 0xc3ccd3, { p: [x - s * 0.03, 0.86, 0], line: 0.6 }); part(st, G.box(0.14, 0.05, 2.9), 0xc3ccd3, { p: [x - s * 0.03, 2.03, 0], line: 0.6 });
    // ドア（しまったまま。窓つき）
    for (const dz of [-2.24, 2.24]) { for (const k of [-1, 1]) { const z = dz + k * 0.33; box(z, 0.46, 0.64, 0.92, 0xd3dbe1); box(z, 2.1, 0.64, 0.3, 0xd3dbe1); for (const q of [-1, 1]) box(z + q * 0.27, 1.44, 0.1, 1.04, 0xd3dbe1, { line: 0.6 }); } box(dz, 1.1, 0.05, 2.2, 0xffd21f, { p: [x - s * 0.03, 1.1, dz], line: 0 }); box(dz, 2.525, 1.3, 0.54); dec.push(['map', [x - s * 0.06, 2.42, dz], [0, -s * H, 0], 1.2, 0.2], ['hand', [x - s * 0.055, 1.2, dz + 0.33], [0, -s * H, 0], 0.13, 0.13]); }
    // 長い座席
    part(st, G.round(0.52, 2.72, 0.14, 0.05), LINE, { p: [s * 1.2, SEAT - 0.05, 0], r: [-H, 0, 0] }); part(st, G.box(0.12, 0.44, 2.72), LINE, { p: [s * 1.41, 0.68, 0] }); for (const z of [-0.9, -0.45, 0, 0.45, 0.9]) part(st, G.box(0.5, 0.012, 0.02), 0x1f6a4c, { p: [s * 1.2, SEAT + 0.025, z], line: 0 }); part(st, G.box(0.08, 0.32, 2.7), 0x8d9098, { p: [s * 1.38, 0.16, 0] });
    for (const z of [-1.44, 1.44]) { part(st, G.cyl(0.022, 0.022, 2.4, 10), 0xe9eef2, { p: [s * 0.95, 1.58, z] }); part(st, G.box(0.46, 0.5, 0.05), 0xe3dccb, { p: [s * 1.2, 0.72, z] }); }
    // 網だなとつり革の棒
    for (const k of [1.0, 1.14, 1.28, 1.42]) part(st, G.cyl(0.014, 0.014, 2.9, 8), 0xe9eef2, { p: [s * k, 2.18, 0], r: [H, 0, 0], line: 0.6 }); for (const z of [-1.42, 0, 1.42]) part(st, G.box(0.5, 0.05, 0.03), 0xc3ccd3, { p: [s * 1.25, 2.16, z], line: 0.6 }); part(st, G.cyl(0.02, 0.02, 10, 8), 0xe9eef2, { p: [s * 0.55, 2.3, 0], r: [H, 0, 0] }); for (const z of [-3, -1, 1, 3]) part(st, G.cyl(0.015, 0.015, 0.5, 8), 0xe9eef2, { p: [s * 0.55, 2.55, z], line: 0.6 });
    for (const [i, n] of ['umb', 'quiet', 'sock'].entries()) dec.push([n, [x - s * 0.06, 2.52, -0.95 + i * 0.95], [0, -s * H, 0], 0.88, 0.31]);
  }
  part(st, G.round(0.5, 0.24, 0.3, 0.05), 0x4a6a9a, { p: [1.22, 2.34, 0.4], r: [0, H, 0] }); part(st, G.round(0.42, 0.26, 0.26, 0.04), 0xb5702a, { p: [1.22, 2.34, -0.5], r: [0, H, 0] });
  // 優先席（奥の左）
  part(st, G.round(0.52, 1.5, 0.14, 0.05), 0xff8a4a, { p: [-1.2, SEAT - 0.05, -4.05], r: [-H, 0, 0] }); part(st, G.box(0.12, 0.44, 1.5), 0xff8a4a, { p: [-1.41, 0.68, -4.05] }); part(st, G.box(0.08, 0.32, 1.5), 0x8d9098, { p: [-1.38, 0.16, -4.05] }); dec.push(['prio', [-1.44, 2.35, -4.05], [0, H, 0], 1.5, 0.2]);
  // となりの車両との戸
  for (const s of [-1, 1]) part(st, G.box(1.05, 2.8, 0.1), WALL, { p: [s * 0.98, 1.4, -5.05] }); part(st, G.box(0.95, 0.66, 0.1), WALL, { p: [0, 2.48, -5.05] }); part(st, G.box(1.1, 0.06, 1.6), 0x59616c, { p: [0, -0.02, -5.9] }); for (const s of [-1, 1]) part(st, G.box(0.1, 2.4, 1.6), 0x3a4654, { p: [s * 0.55, 1.2, -5.9] }); part(st, G.box(1.1, 0.1, 1.6), 0x3a4654, { p: [0, 2.3, -5.9] }); part(st, G.box(1.1, 2.4, 0.1), 0x59616c, { p: [0, 1.2, -6.75] });
  r.end = group(g, [0, 0, -5.02]); part(r.end, G.box(0.9, 0.95, 0.06), 0xd3dbe1, { p: [0, 0.48, 0] }); part(r.end, G.box(0.9, 0.25, 0.06), 0xd3dbe1, { p: [0, 2.05, 0] }); for (const s of [-1, 1]) part(r.end, G.box(0.16, 1.2, 0.06), 0xd3dbe1, { p: [s * 0.37, 1.4, 0] }); part(r.end, G.box(0.05, 0.3, 0.1), 0x24262e, { p: [0.33, 1.1, 0.03] }); bake(r.end);
  dec.push(['nap', [0.98, 1.5, -4.98], [0, 0, 0], 0.62, 0.84], ['bow', [-0.98, 1.5, -4.98], [0, 0, 0], 0.62, 0.84], ['next', [0, 2.52, -4.98], [0, 0, 0], 1.3, 0.18]);
  decals(g, dec);
  // つり革と、中づり広告（ゆれる）
  r.straps = [-1, 1].map(s => { const h = group(g, [s * 0.55, 2.3, 0]); for (let i = 0; i < 17; i++) { const z = -3.6 + i * 0.4; part(h, G.box(0.022, 0.26, 0.03), 0xd8d2c2, { p: [0, -0.14, z], line: 0.5 }); part(h, G.torus(0.075, 0.016, PI * 2, 14), 0xffffff, { p: [0, -0.34, z], r: [0, H, 0], line: 0.7 }); } bake(h); return h; });
  r.ads = group(g, [0, 2.7, 0]); decals(r.ads, [[-3.0, 'chips', 'sorry'], [-1.2, 'sorry', 'face'], [0.9, 'nap', 'bow']].flatMap(([z, a, b]) => [[a, [-0.27, -0.33, z + 0.006], [0, 0, 0], 0.44, 0.58], [b, [0.27, -0.33, z + 0.006], [0, 0, 0], 0.44, 0.58], [b, [0, -0.33, z - 0.006], [0, PI, 0], 0.44, 0.58]]));
  r.view = scenery(g); r.speed = 1; r.jolt = 0;
  // 混んだ客（ドアの前。左右に分かれる）
  r.crowd = [crowd(g, [[0, -0.32, -1.75, 0.15, STRAP], [5, -0.62, -2.3, 0.4, PHONE], [2, -0.2, -2.6, 0, PHONE], [7, -0.8, -2.9, 0.2]]), crowd(g, [[3, 0.4, -1.85, -0.2, STRAP], [1, 0.72, -2.4, -0.3, PHONE], [6, 0.32, -2.85, 0.1, STRAP], [4, 0.95, -2.95, -0.2]])]; r.crowd.forEach(q => { q.visible = false; });
  const seated = (list, s) => { const q = group(null); for (const [i, z] of list) { const o = statue(anyone(i), { ...SIT, nod: 0.35, rx: -0.9, re: -1.2, rz: -0.1 }, 'calm', false); o.position.set(s * 1.12, SEAT - 0.6, z); o.rotation.y = -s * H; q.add(o); } bake(q); g.add(q); return q; };
  r.right = seated([[4, -0.95], [7, -0.35], [2, 0.3], [5, 0.95]], 1); r.left = seated([[6, -1.05], [3, 1.05]], -1);
  bake(st); return r;
}

// ================================================================ 新幹線の中（座席は -z を向く。自分は左の通路側）
function bullet() {
  const g = group(null), r = { g }, st = group(g), dec = [], CR = 0xf4efe2;
  part(st, G.box(3.3, 0.1, 10), 0x7a86a0, { p: [0, -0.05, -1.5] }); part(st, G.box(0.5, 0.012, 10), 0x9aa6c0, { p: [0, 0.004, -1.5], line: 0 }); part(st, G.box(3.4, 0.1, 10), 0xffffff, { p: [0, 2.6, -1.5] }); plane(g, 0.5, 9, flat(0xffffff), [0, 2.54, -1.5], [H, 0, 0]);
  for (const s of [-1, 1]) {
    const x = s * 1.65; part(st, G.box(0.1, 0.95, 10), CR, { p: [x, 0.47, -1.5] }); part(st, G.box(0.1, 0.8, 10), CR, { p: [x, 2.25, -1.5] }); for (let i = 0; i < 6; i++) part(st, G.box(0.1, 1.0, 0.34), CR, { p: [x, 1.4, 2.6 - i * 1.6] });
    part(st, G.box(0.6, 0.05, 9.6), 0xe3e8ec, { p: [s * 1.32, 2.02, -1.5] }); part(st, G.box(0.05, 0.12, 9.6), 0xc3ccd3, { p: [s * 1.02, 2.06, -1.5] }); part(st, G.round(0.6, 0.3, 0.32, 0.05), [0, 0xc93a4a, 0x3f7fbf][s + 1] || 0x3f7fbf, { p: [s * 1.32, 2.2, -1.6 + s * 0.8], r: [0, H, 0] });
  }
  for (const s of [-1, 1]) part(st, G.box(1.25, 2.6, 0.1), CR, { p: [s * 1.07, 1.3, -5.2] }); part(st, G.box(0.9, 0.5, 0.1), CR, { p: [0, 2.35, -5.2] }); part(st, G.box(0.95, 0.06, 1.8), 0x7a86a0, { p: [0, -0.02, -6.1] }); for (const s of [-1, 1]) part(st, G.box(0.1, 2.3, 1.8), 0xd9c9a0, { p: [s * 0.5, 1.15, -6.1] }); part(st, G.box(1, 0.1, 1.8), 0xd9c9a0, { p: [0, 2.2, -6.1] }); part(st, G.box(1.1, 2.4, 0.1), 0xc4b388, { p: [0, 1.2, -7.0] });
  part(st, G.box(3.4, 2.7, 0.1), 0xf4efe2, { p: [0, 1.3, 3.2] });
  r.door = group(g, [0, 0, -5.14]); part(r.door, G.box(0.9, 2.1, 0.05), 0xb9c4d8, { p: [0, 1.05, 0] }); part(r.door, G.box(0.4, 0.8, 0.06), 0x8fc3d6, { p: [0, 1.4, 0] }); bake(r.door); dec.push(['next', [0, 2.32, -5.14], [0, 0, 0], 1.35, 0.19]);
  // 座席
  const seat = (parent, x, z, dyn) => {
    const s = group(parent, [x, 0, z]), low = group(s), up = group(s, [0, 0.42, 0.2]); part(low, G.round(0.5, 0.5, 0.15, 0.06), 0x3f6fb0, { p: [0, 0.4, -0.04], r: [-H, 0, 0] }); part(low, G.box(0.4, 0.34, 0.36), 0x59616c, { p: [0, 0.17, 0] }); for (const k of [-1, 1]) part(low, G.round(0.06, 0.2, 0.42, 0.02), 0x24262e, { p: [k * 0.27, 0.56, 0] });
    part(up, G.round(0.5, 0.86, 0.13, 0.07), 0x3f6fb0, { p: [0, 0.42, 0.04], r: [0.1, 0, 0] }); part(up, G.round(0.36, 0.26, 0.05, 0.05), 0xffffff, { p: [0, 0.68, -0.02], r: [0.1, 0, 0] }); part(up, G.round(0.42, 0.3, 0.03, 0.03), 0xd9dde4, { p: [0, 0.38, 0.13], r: [0.1, 0, 0] });
    if (dyn) { bake(low); bake(up); } s.userData.up = up; return s;
  };
  for (let i = 0; i < 5; i++) for (const x of [-1.24, -0.68, 0.68, 1.24]) if (!(x === -0.68 && (i === 1 || i === 2 || i === 0))) seat(st, x, 1.06 - i * 1.06);
  r.front = seat(g, -0.68, -1.06, 1); r.mine = seat(g, -0.68, 0, 1); r.rear = seat(g, -0.68, 1.06, 1);
  // テーブル：前の席の背から出る（自分の分と、うしろの人の分）
  const tray = z => { const q = group(g, [-0.68, 0.72, z]); part(q, G.round(0.42, 0.34, 0.025, 0.03), 0xe3e8ec, { r: [-H, 0, 0] }); part(q, G.box(0.03, 0.2, 0.03), 0xb0b8c0, { p: [0, -0.08, -0.15] }); bake(q); return q; }; r.tray = tray(-0.62); r.tray2 = tray(0.5);
  r.bento = bento(); g.add(r.bento); r.bento2 = bento(); g.add(r.bento2);
  // ワゴン
  const t = r.cart = group(g, [0, 0, -6]), cb = group(t); part(cb, G.box(0.56, 0.06, 0.86), 0xc3ccd3, { p: [0, 0.98, 0] }); for (const s of [-1, 1]) { part(cb, G.box(0.05, 0.9, 0.84), 0xe85a9a, { p: [s * 0.27, 0.54, 0] }); for (const z of [-0.34, 0.34]) part(cb, G.cyl(0.08, 0.08, 0.05, 12), 0x24262e, { p: [s * 0.22, 0.08, z], r: [0, 0, H] }); } part(cb, G.box(0.5, 0.9, 0.05), 0xe85a9a, { p: [0, 0.54, -0.4] }); part(cb, G.box(0.5, 0.9, 0.05), 0xe85a9a, { p: [0, 0.54, 0.4] }); part(cb, G.cyl(0.02, 0.02, 0.56, 8), 0x24262e, { p: [0, 1.15, -0.44], r: [0, 0, H] }); bake(cb); decals(t, [['chips', [0, 0.56, 0.43], [0, 0, 0], 0.36, 0.48]]);
  r.top = group(t, [0, 1.02, 0]); part(r.top, G.round(0.56, 0.86, 0.05, 0.04), 0xe9eef2, { r: [-H, 0, 0] }); for (let i = 0; i < 6; i++) part(r.top, G.cyl(0.05, 0.05, 0.18, 10), [0x0c9a43, 0xffb300, 0xe3122d][i % 3], { p: [-0.16 + (i % 3) * 0.16, 0.12, -0.2 + (i > 2) * 0.16] }); part(r.top, G.round(0.4, 0.26, 0.1, 0.03), 0xb5342a, { p: [0, 0.09, 0.24], r: [-H, 0, 0] }); bake(r.top);
  decals(g, dec); r.view = scenery(g); r.speed = 2.6;
  // ほかの客
  const q = group(null); for (const [i, x, z] of [[2, 0.68, -1.06], [5, 1.24, -1.06], [6, 0.68, -3.18], [1, 1.24, 0], [4, -1.24, -2.12], [3, 1.24, -2.12]]) { const o = statue(anyone(i), { ...SIT, nod: 0.2 }, 'calm', false); o.position.set(x, SEAT + 0.05 - 0.62, z + 0.02); o.rotation.y = PI; q.add(o); } bake(q); g.add(q); r.folks = q;
  bake(st); return r;
}
/** 駅弁 */
function bento() {
  const g = group(null, [-0.68, 0.735, -0.62]), b = group(g); part(b, G.round(0.36, 0.25, 0.05, 0.02), 0xb5342a, { p: [0, 0.025, 0], r: [-H, 0, 0] }); part(b, G.box(0.33, 0.012, 0.22), 0x2a1712, { p: [0, 0.05, 0], line: 0.4 });
  part(b, G.round(0.15, 0.19, 0.03, 0.02), 0xffffff, { p: [-0.08, 0.06, 0], r: [-H, 0, 0], line: 0.6 }); part(b, G.sphere(0.02, 10), 0xe3122d, { p: [-0.08, 0.082, 0], line: 0.6 }); part(b, G.box(0.008, 0.02, 0.2), 0x2a1712, { p: [0.005, 0.06, 0], line: 0.3 });
  part(b, G.round(0.11, 0.05, 0.025, 0.02), 0xff8a5a, { p: [0.08, 0.065, 0.06], r: [-H, 0, 0.2], line: 0.6 }); for (const k of [0, 1]) part(b, G.round(0.05, 0.05, 0.03, 0.01), 0xffd84a, { p: [0.05 + k * 0.055, 0.065, -0.005], r: [-H, 0, 0], line: 0.6 }); part(b, G.torus(0.03, 0.013, 4.2, 12), 0xff6a4a, { p: [0.06, 0.07, -0.065], r: [-H, 0, 0], line: 0.6 }); for (const k of [0, 1, 2]) part(b, G.sphere(0.016, 8), 0x3f9a4a, { p: [0.11 + k * 0.016, 0.066, -0.06 + (k % 2) * 0.02], line: 0.5 });
  bake(b); return g;
}
// ================================================================ 線路ぞい（ぶっ飛び「先頭」だけ）
function rail() {
  const g = group(null), r = { g }, st = group(g); part(g, G.cyl(60, 60, 0.1, 30), 0x8cc06a, { p: [0, -0.05, -10], line: 0 }); part(st, G.box(3.4, 0.3, 90), 0xb9b2a2, { p: [0, 0.1, -30] }); for (const s of [-1, 1]) part(st, G.box(0.1, 0.14, 90), 0x6a6e78, { p: [s * 0.7, 0.32, -30], line: 0.5 }); for (const [x, z, k] of [[-6, -8, 1], [-9, -16, 1.4], [7, -12, 1.2], [10, -22, 1.6], [-5, -26, 1]]) { part(st, G.cyl(0.14 * k, 0.2 * k, 1.6 * k, 8), 0x6d4a33, { p: [x, 0.8 * k, z] }); part(st, G.sphere(1.0 * k, 12), 0x3f8a4a, { p: [x, 2.1 * k, z] }); } bake(st);
  part(g, G.cone(13, 11, 26), 0x7ba3cf, { p: [-7, 4.2, -52], line: 0 }); part(g, G.cone(4.2, 3.55, 26), 0xffffff, { p: [-7, 8.0, -51.9], line: 0 });
  const t = r.train = group(g, [0, 0.4, 0]), b = group(t); // 先頭は +z 向き
  const nose = (z, s) => { part(b, G.sphere(1.45, 30), 0xfdfdfb, { p: [0, 0.86, z], s: [1.0, 0.6, 3.3] }); part(b, G.sphere(1.2, 26), 0xfdfdfb, { p: [0, 1.45, z - s * 0.6], s: [1.0, 0.92, 2.2] }); part(b, G.sphere(0.95, 22), 0x24324a, { p: [0, 1.86, z + s * 0.35], s: [0.86, 0.62, 1.5], r: [s * 0.2, 0, 0] }); part(b, G.sphere(1.46, 30), 0x1457d6, { p: [0, 0.8, z], s: [1.004, 0.1, 3.31], line: 0 }); for (const k of [-1, 1]) part(b, G.sphere(0.2, 12), s > 0 ? 0xffe98a : 0xe3122d, { p: [k * 0.72, 1.12, z + s * 3.05], s: [1.3, 0.55, 1.4], r: [s * 0.25, 0, 0] }); };
  nose(0, 1); nose(-24.8, -1); part(b, G.box(2.9, 2.35, 24), 0xfdfdfb, { p: [0, 1.3, -12.4] }); part(b, G.box(2.7, 0.2, 24), 0xdfe4ea, { p: [0, 2.55, -12.4] }); for (const s of [-1, 1]) { part(b, G.box(0.05, 0.3, 24.4), 0x1457d6, { p: [s * 1.46, 0.86, -12.4], line: 0 }); for (let i = 0; i < 14; i++) part(b, G.round(0.9, 0.5, 0.06, 0.12), 0x24324a, { p: [s * 1.46, 1.65, -2.6 - i * 1.6], r: [0, H, 0], line: 0.6 }); } part(b, G.box(2.4, 0.4, 28), 0x3a4654, { p: [0, 0.05, -12.4] }); bake(b); return r;
}

// ================================================================ 組みたて
export function build(root) {
  T.root = root; ART = null; const map = atlas(); ART = new THREE.MeshBasicMaterial({ map }); FAR = farTex(); NEAR = nearTex();
  T.sta = station(); T.plat = platform(); T.car = carriage(); T.shin = bullet(); T.rail = rail(); for (const k of ['sta', 'plat', 'car', 'shin', 'rail']) root.add(T[k].g);
  people();
  // 講師の変装：駅員の服と帽子、新聞
  const b = C.sen.body, d = T.coat = group(b); part(d, G.lathe([[0, -0.02], [0.27, -0.02], [0.305, 0.12], [0.285, 0.34], [0.215, 0.53], [0.11, 0.6]]), 0x26345f, { s: [1, 1, 0.9] }); for (const y of [0.44, 0.32, 0.2]) for (const s of [-1, 1]) part(d, G.sphere(0.026, 8), 0xf2c230, { p: [s * 0.09, y, 0.262 - (y - 0.2) * 0.1], line: 0.5 }); bake(d); T.scap = cap(C.sen.head, 1.12); T.scap.position.y = 0.24; T.fcap = cap(C.sen.root.parent, 1.12); T.fcoat = group(C.sen.root.parent); part(T.fcoat, G.round(0.62, 0.6, 0.05, 0.1), 0x26345f); for (const s of [-1, 1]) part(T.fcoat, G.cap(0.08, 0.4, 8), 0x26345f, { p: [s * 0.42, 0.05, 0], r: [0, 0, s * 0.9] }); bake(T.fcoat);
  T.news = [-1, 1].map(s => { const n = group(root); part(n, G.box(0.6, 1.0, 0.01), 0xf1eee2, { p: [s * 0.3, 0, 0] }); return n; }); T.newsArt = group(T.news[0], [0.0, 0, 0.012]); decals(T.newsArt, [['paper', [0, 0, 0], [0, 0, 0], 1.16, 0.94]]);
  onFrame((dt, now) => {
    if (!root.visible) return;
    for (const c of [T.car, T.shin]) if (c.g.visible) {
      const k = Math.min(1, c.speed), fast = c === T.shin ? 0.35 : 1; c.view.move(dt, c.speed); c.jolt = (c.jolt ?? 0) * Math.exp(-dt * 3);
      const b = (now % 1.15) / 1.15, bump = (b < 0.07 ? Math.sin(b / 0.07 * PI) : b > 0.14 && b < 0.21 ? Math.sin((b - 0.14) / 0.07 * PI) : 0) * 0.012 * k * fast;
      c.g.rotation.z = (Math.sin(now * 1.9) * 0.007 * fast) * k + c.jolt * 0.05; c.g.position.y = bump;
      if (c.straps) { const a = Math.sin(now * 1.9 - 0.7) * 0.13 * k + c.jolt * 1.2; c.straps.forEach((s, i) => { s.rotation.z = a * (i ? 1 : 0.9); }); c.ads.rotation.x = Math.sin(now * 1.6) * 0.06 * k; }
      const n = Math.floor(now / 1.15); if (n !== c.n) { c.n = n; if (k > 0.3) { audio.play('step', { volume: 0.16 * fast + 0.04 }); audio.play('step', { volume: 0.13 * fast + 0.03, delay: 0.15 }); } }
    }
    if (T.sta.g.visible) { const s = T.sta; s.t = (s.t ?? 0) + dt * s.speed; for (const e of s.esc) { const p = (s.t / 0.4) % 1, q = e.dir > 0 ? p : 1 - p; e.steps.position.set(0, q * 0.2, -q * 0.4); } if (!s.fall) { s.ride += dt * s.speed; s.place(); } }
    if (T.sal.root.visible && T.sal.squint) { const s = 0.55 + Math.sin(now * 1.8) * 0.45; T.sal.bub.scale.setScalar(s); T.sal.bub.visible = T.sal.mood !== 'shock'; } else T.sal.bub.visible = false;
  });
}
/** 混雑をもとの場所へ */
const crowdHome = () => { T.car.crowd.forEach(q => { q.position.set(0, 0, 0); q.rotation.set(0, 0, 0); }); T.plat.jam.forEach(q => { q.position.set(0, 0, 0); }); T.sta.queue.forEach(q => q.position.set(0, 0, 0)); };
export function reset() {
  const s = T.sta, p = T.plat, c = T.car, h = T.shin; hideCast(); crowdHome();
  s.flaps.slice(2, 4).forEach(f => { f.rotation.y = 0; }); s.no.visible = true; s.ok.visible = false; s.panel.rotation.set(0, 0, 0); s.ride = 0; s.fall = 0; s.speed = 0.3; s.place(); s.riders.forEach(q => { q.visible = true; }); s.queue.forEach(q => { q.visible = false; });
  p.train.position.x = 0; p.train.visible = true; p.leaf(0); p.dk = 0; p.jam.forEach(q => { q.visible = false; }); p.inside.visible = true; p.sign.rotation.set(0, 0, 0); p.case.visible = false; p.case.position.set(1.35, 0, 1.0); p.case.rotation.set(0, 0, 0); p.halves.forEach(q => { q.visible = true; q.rotation.set(0, 0, 0); q.position.set(-0.5, 0, 0); }); p.lineA.visible = p.lineB.visible = true;
  c.crowd.forEach(q => { q.visible = false; }); c.left.visible = c.right.visible = false; c.end.position.x = 0; c.speed = 1; c.jolt = 0;
  h.front.rotation.y = 0; h.front.visible = h.mine.visible = h.rear.visible = true; h.mine.userData.up.rotation.x = 0; h.front.userData.up.rotation.x = 0; h.door.position.x = 0; h.cart.position.set(0, 0, -6); h.cart.visible = false; h.top.rotation.set(0, 0, 0); h.top.position.set(0, 1.02, 0); h.bento.visible = true; h.bento2.visible = false; h.bento.position.set(-0.68, 0.735, -0.62); h.bento2.position.set(-0.68, 0.735, 0.5); h.tray.visible = true; h.tray2.visible = true; h.speed = 2.6; h.folks.visible = true;
  T.coat.visible = T.scap.visible = T.fcap.visible = T.fcoat.visible = false; C.sen.bun.visible = true; T.news.forEach(n => { n.visible = false; }); T.cast.forEach(d => { d.squint = d === T.sal || d === T.gran; }); T.sal.case.visible = true;
}
/** 電車の色あい（夕方など） */
export function tint(k) { const c = { day: 0xffffff, dusk: 0xffc890, night: 0x6a78b8 }[k]; T.plat.back.color.set(c); T.car.view.tint(c); T.shin.view.tint(c); }

export const HOME = {
  sta: [[0, 1.55, 3.0], [0, 1.05, -1.2]], plat: [[0, 1.6, 4.1], [0, 1.1, -2]],
  car: [[0.85, 1.5, 1.9], [-0.75, 1.0, -1.1]], aisle: [[0, 1.55, 3.4], [0, 1.15, -3]], shin: [[-0.1, 1.6, 1.5], [-0.8, 1.0, -1.3]], rail: [[2, 1.5, 6], [0, 1.2, 0]],
};

// ================================================================ 講師の登場
// 決まり：いつも体ごと。どこから・どうやって来たのかが、見てわかること
const sen = () => C.sen, FOLD = { lx: 0.05, rx: 0.05, le: -0.1, re: -0.1, lz: -0.05, rz: 0.05 }, CROSS = { lx: -0.75, rx: -0.75, le: -1.75, re: -1.75, lz: 0.42, rz: -0.42 };
/** 通路に立っている人を、少しの間かくす（講師の前をあける） */
const mid = on => { for (const d of T.cast) { if (on && d.root.visible && d.root.parent === T.car.g && Math.abs(d.root.position.x) < 0.9 && d !== T.spare) { d.root.visible = false; d._mid = 1; } else if (!on && d._mid) { d._mid = 0; d.root.visible = true; } } };
const duck = on => { mid(on); for (const d of T.cast) if (d.root.visible && d.root.parent === T.car.g && d !== T.spare) d.set({ bow: on ? 1.05 : 0 }); };
async function train(x = 0) { const p = T.plat; if (p.train.visible && Math.abs(p.train.position.x - x) < 0.1) return; if (!p.train.visible) { p.train.visible = true; p.train.position.x = 16; } audio.play('slide'); await move(p.train, { p: [x, 0, 0] }, 0.6, ease.out); }
export const SPOTS = {
  // 券売機の前の板をバンとあけて出てくる
  'ticket machine': { place: 'sta', async in() {
    const s = T.sta, d = full([3.12, 0.03, 0.68], 0.93, [0, -H, 0], { ...HID, ...FOLD }); glide([0.35, 1.55, 2.3], [2.7, 1.25, 0.75], 0.32); await wait(0.25); for (let i = 0; i < 2; i++) { audio.play('step'); shake(0.4); await tween(0.12, k => { s.panel.rotation.y = 0.14 * Math.sin(k * PI); }); }
    audio.play('fusumaBang'); shake(0.9); move(s.panel, { r: [0, 1.9, 0] }, 0.16, ease.out).catch(() => {}); debris([2.6, 1.0, 0.7], 12, 4, [0xf2c230, 0xffffff, 0xd9a441], 0.28); pop(d); d.rest(); await jump(d.root, [2.05, 0, 0.95], 0.3, 0.3, [0, -0.75, 0]); land(); return d;
  }, async out() { audio.play('whoosh'); await jump(sen().root, [3.12, 0.03, 0.68], 0.26, 0.2, [0, -H, 0]); await move(T.sta.panel, { r: [0, 0, 0] }, 0.14, ease.in); audio.play('step'); shake(0.4); } },
  // くだりのエスカレーターに、うでを組んで仁王立ち。すごい速さでおりてくる
  'escalator': { place: 'sta', async in() {
    const s = T.sta, d = full([1.72, 3.1, -10.2], 1.12, [0, 0, 0], { ...HID, ...CROSS }); s.riders.forEach(q => { q.visible = false; }); flash('#1a1410', 0.9); cut([0.9, 1.5, -0.7], [1.6, 2.6, -8]); glide([1.35, 1.5, -1.0], [1.72, 1.35, -4], 0.85); audio.play('slide'); s.speed = 5; try { await tween(0.8, k => { const z = -10.2 + 6.0 * k; d.root.position.set(1.72, Math.max(0.05, (-4.4 - z) * 0.5 + 0.2), z); }, ease.in); } finally { s.speed = 0.3; }
    await jump(d.root, [1.72, 0, -3.45], 0.14, 0.12); land(); pop(d); d.rest(); return d;
  }, async out() { const s = T.sta, d = sen(); d.stick.visible = false; d.set(CROSS); s.speed = 5; try { await tween(0.4, k => { const z = -3.6 - 6.5 * k; d.root.position.set(1.72, Math.max(0, (-4.4 - z) * 0.5 + 0.2), z); }, ease.in); } finally { s.speed = 0.3; } s.riders.forEach(q => { q.visible = true; }); } },
  // 駅員だと思ったら、服をぬいで講師
  'staff': { place: 'sta', async in() { return disguise(T.sta, [-1.0, 0, 0.9 - 0.2], [[-0.35, 1.5, 3.1], [-0.95, 1.25, 0.6]]); }, async out() { audio.play('whoosh'); const d = sen(), stop = run(d); d.root.rotation.y = -H; try { await move(d.root, { p: [-3.9, 0, 0.7] }, 0.4, ease.in); } finally { stop(); } } },
  // うしろの列が左右に分かれて、まん中を歩いてくる
  'queue': { place: 'sta', async in() {
    const q = T.sta.queue; hideCast(); const d = full([0, 0, 6.6], 1.15, [0, PI, 0], CROSS); d.stick.visible = false; flash('#1a1410', 0.9); q.forEach(o => { o.visible = true; }); cut([0, 1.55, 0.3], [0, 1.25, 5]); await wait(0.35); audio.play('whoosh'); shake(0.4); await Promise.all(q.map((o, i) => move(o, { p: [(i ? 1 : -1) * 1.1, 0, 0] }, 0.2, ease.out))); d.rest(); pop(d); const stop = run(d); try { await move(d.root, { p: [0, 0, 3.0] }, 0.42, ease.lin); } finally { stop(); } land(); return d;
  }, async out() { const d = sen(); audio.play('whoosh'); const stop = run(d); d.root.rotation.y = 0; try { await move(d.root, { p: [0, 0, 7.5] }, 0.35, ease.in); } finally { stop(); } T.sta.queue.forEach(o => { o.visible = false; o.position.x = 0; }); } },

  // 電車の窓から身をのり出したまま、電車ごとすべりこんでくる
  'train window': { place: 'plat', async in() {
    const p = T.plat, tr = p.train; if (!tr.visible || p.dk > 0.1) { p.leaf(0); p.dk = 0; } p.jam.forEach(q => { q.visible = false; }); const d = full([9, 0.05, -2.15], 1.12, [0, 0, 0], { bow: 0.5, lx: -1.0, rx: -1.0, hide: 1 }); tr.visible = true; tr.position.x = 9 - 2.3; p.inside.visible = false; hideCast(); p.lineA.visible = p.lineB.visible = false;
    flash('#1a1410', 0.9); cut([0.0, 1.55, 2.4], [2.6, 1.4, -1.9]); glide([0.0, 1.55, 1.25], [0, 1.42, -2], 0.75); audio.play('slide'); audio.play('launch', { volume: 0.4 }); await tween(0.75, k => { const x = 9 * (1 - k); d.root.position.x = x; tr.position.x = x - 2.3; }, ease.out); pop(d); audio.play('step'); shake(0.8); puff([0, 0.2, -1.2], 6, 0.9); return d;
  }, async out() { const d = sen(), tr = T.plat.train; audio.play('slide'); await tween(0.5, k => { d.root.position.x = -11 * k; tr.position.x = -2.3 - 11 * k; }, ease.in); T.plat.inside.visible = true; tr.position.x = T.gone ? 16 : 0; tr.visible = T.plat.lineA.visible = T.plat.lineB.visible = !T.gone; } },
  // 特大のスーツケースがぱかっとあいて、中で体を折っていた講師が起きる
  'suitcase': { place: 'plat', async in() {
    const p = T.plat, k0 = p.case; k0.visible = true; k0.position.set(0.3, 0, 0.6); hideCast(); const d = full([0.3, 0.02, 0.6], 0.6, [0, 0, 0], { ...HID, bow: 1.5, lx: -1.4, rx: -1.4 }); d.root.visible = false; glide([0.1, 1.5, 3.6], [0.3, 1.0, 0.4], 0.32); await wait(0.25); for (let i = 0; i < 3; i++) { audio.play('step', { volume: 0.7 }); shake(0.35); await tween(0.11, k => { k0.rotation.z = Math.sin(k * PI) * (i % 2 ? 0.14 : -0.14); }); }
    audio.play('fusumaBang'); audio.play('boing'); shake(1); d.root.visible = true; move(p.halves[1], { r: [0, -2.3, 0] }, 0.2, ease.out).catch(() => {}); debris([0.3, 1.0, 0.9], 9, 5, [0xff7fa8, 0xffe14a, 0x7de8ff], 0.55); pop(d); d.rest(); d.set({ bow: 0, lx: -2.7, rx: -2.7 }); await tween(0.3, k => { d.root.scale.setScalar(0.6 + 0.52 * k); d.root.position.set(0.3, Math.sin(k * PI) * 0.5, 0.6 + 0.6 * k); }, ease.out); d.rest(); land(); return d;
  }, async out() { const p = T.plat, d = sen(); audio.play('whoosh'); d.set({ bow: 1.5 }); await tween(0.22, k => { d.root.scale.setScalar(1.12 - 0.55 * k); d.root.position.set(0.3, 0, 1.2 - 0.6 * k); }); await move(p.halves[1], { r: [0, 0, 0] }, 0.12, ease.in); d.root.visible = false; audio.play('step'); await move(p.case, { p: [9, 0, 0.6] }, 0.35, ease.in); p.case.visible = false; } },
  // ドアがあき、ぎゅうぎゅうの客が左右に分かれると立っている
  'train doors': { place: 'plat', async in() {
    const p = T.plat; hideCast(); p.leaf(0); p.dk = 0; const d = full([0, 0.02, -3.3], 1.1, [0, 0, 0], CROSS); d.stick.visible = false; p.jam.forEach(q => { q.visible = true; q.position.set(0, 0, 0); }); glide([0, 1.55, 2.6], [0, 1.25, -2], 0.3); await train(0); await p.slideDoors(1, 0.22); await wait(0.22); audio.play('whoosh'); shake(0.5); await Promise.all(p.jam.map((q, i) => move(q, { p: [(i ? 1 : -1) * 0.95, 0, -0.3] }, 0.18, ease.out))); d.rest(); pop(d); const stop = run(d); try { await move(d.root, { p: [0, 0, -0.35] }, 0.42, ease.lin); } finally { stop(); } land(); return d;
  }, async out() { const p = T.plat, d = sen(), stop = run(d); d.root.rotation.y = PI; try { await move(d.root, { p: [0, 0, -3.3] }, 0.35, ease.in); } finally { stop(); } p.jam.forEach(q => { q.visible = false; q.position.set(0, 0, 0); }); await p.slideDoors(0, 0.15); if (T.gone) p.train.visible = false; } },
  // 駅名の看板のうらに、はりついていた
  'station sign': { place: 'plat', async in() {
    const p = T.plat, d = full([0, 4.6, 0.75], 1.05, [0, 0, 0], { ...HID, lx: -2.9, rx: -2.9, le: 0, re: 0 }); hideCast(); d.root.visible = false; glide([0, 1.35, 3.9], [0, 2.3, 0.6], 0.35); await wait(0.3); audio.play('fusumaBang'); shake(0.6); d.root.visible = true;
    await tween(0.34, k => { p.sign.rotation.x = -PI * k; const a = PI * k; d.root.rotation.x = PI - a + 0; d.root.position.set(0, 3.5 - 0.0 - Math.cos(a) * -1.2 - 1.2 - 0.55 * k, 0.75 - Math.sin(a) * 0.9); }, ease.out); audio.play('boing'); await jump(d.root, [0, 0, 1.25], 0.34, 0.15, [0, 0, 0]); d.rest(); pop(d); land(); p.sign.rotation.x = 0; glide([0, 1.5, 4.1], [0, 1.3, 1.0], 0.12); return d;
  }, async out() { const p = T.plat; audio.play('whoosh'); await jump(sen().root, [0, 3.95, 0.5], 0.3, 0.4); p.sign.rotation.x = 0; } },

  // 窓の外を、走る電車と全力で並んで走る
  'running outside': { place: 'car', async in() {
    const d = full([-2.02, -0.07, 6.5], 1.1, [0, PI, 0], HID), stop = run(d); d.root.rotation.y = PI; this.stop = stop; duck(true); if (T.spare) glide([1.2, 1.5, 1.05], [-1.35, 1.35, -0.2], 0.4); else glide([0.5, 1.46, 0.45], [-1.9, 1.42, 0.12], 0.4); await wait(0.15); audio.play('whoosh'); await move(d.root, { p: [-2.02, -0.07, -0.55] }, 0.62, ease.out); T.car.speed = 1.5; await move(d.root, { p: [-2.02, -0.07, 0.2] }, 0.3); let t = 0; const o1 = stop, off = onFrame(dt => { t += dt; const a = Math.sin(t * 24); d.set({ lk: a * 1.1, rk: -a * 1.1, bow: 0.12 }); d.root.position.y = -0.07 + Math.abs(a) * 0.09; if (Math.floor(t * 4) !== d._s) { d._s = Math.floor(t * 4); audio.play('step', { volume: 0.4 }); } }); o1(); d.root.rotation.y = PI * 0.78; pop(d); this.stop = () => { off(); d.set(STAND); }; return d;
  }, async out() { const d = sen(); d.root.rotation.y = PI; audio.play('whoosh'); await move(d.root, { p: [-2.02, -0.07, -7] }, 0.45, ease.in); this.stop(); T.car.speed = 1; duck(false); } },
  // 網だなの上で寝ころんでいて、ごろんと落ちて着地
  'luggage rack': { place: 'car', async in() {
    const d = full([-1.22, 2.26, 0.75], 1.0, [-H, 0, 0], { ...HID, lx: 0, rx: 0, le: -0.3, re: -0.3 }); mid(true); d.mood = 'sleepy'; flash('#1a1410', 0.9); cut([0.6, 1.35, 2.3], [-1.0, 2.0, -0.2]); glide([0.5, 1.3, 2.0], [-0.95, 1.95, -0.1], 0.5); await wait(0.5); audio.play('slide', { volume: 0.6 }); await tween(0.2, k => { d.root.rotation.z = -0.5 * k; d.root.position.x = -1.22 + 0.25 * k; });
    glide([0.5, 1.5, 2.7], [-0.3, 1.15, -0.4], 0.3); audio.play('whoosh'); const a = d.root.position.clone(); await tween(0.36, k => { d.root.position.set(a.x + (-0.25 - a.x) * k, a.y * (1 - k * k), a.z - 0.9 * k); d.root.rotation.set(-H * (1 - k), 0, -0.5 - 5.78 * k); }, ease.lin); d.root.rotation.set(0, 0.2, 0); d.mood = 'glare'; d.set({ bow: 0.7, lk: -0.7, rk: 0.4 }, true); land(); shake(1); await wait(0.1); d.set(STAND); d.rest(); pop(d); return d;
  }, async out() { const d = sen(); audio.play('whoosh'); await jump(d.root, [-1.22, 2.26, 0.75], 0.32, 0.3, [-H, 0, 0]); mid(false); } },
  // となりの車両の戸を、ガラッとあけて走ってくる
  'next car': { place: 'car', async in() { const c = T.car, d = full([0, 0, -6.3], 1.0); aisle(); await glide([0.1, 1.5, 0.9], [0, 1.25, -5], 0.3); audio.play('fusumaBang'); shake(0.8); move(c.end, { p: [-0.92, 0, -5.0] }, 0.14, ease.out).catch(() => {}); await wait(0.12); const stop = run(d); try { await move(d.root, { p: [0, 0, -1.7] }, 0.55, ease.lin); } finally { stop(); } audio.play('slide', { volume: 0.5 }); land(); return d; }, async out() { const d = sen(), stop = run(d); d.root.rotation.y = PI; try { await move(d.root, { p: [0, 0, -6.3] }, 0.4, ease.in); } finally { stop(); } await move(T.car.end, { p: [0, 0, -5.02] }, 0.14, ease.in); audio.play('step'); aisle(false); } },
  // 屋根の上を歩いてきて、窓からさかさまにのぞく
  'from the roof': { place: 'car', async in() {
    const d = full([-1.95, 5.2, 0], 1.12, [0, 0, PI], { ...HID, lx: -0.7, rx: -0.7, lz: -0.9, rz: 0.9, le: -1.1, re: -1.1 }); d.root.rotation.set(0, H * 0.9, PI); duck(true); flash('#1a1410', 0.5); cut([0.75, 1.4, 0.8], [-0.6, 2.5, -0.1]); for (let i = 0; i < 4; i++) { audio.play('step'); shake(0.45); await wait(0.13); } glide([0.35, 1.45, 0.4], [-1.8, 1.46, 0.02], 0.22); audio.play('boing'); await move(d.root, { p: [-1.95, 3.18, 0] }, 0.28, ease.back); for (let i = 0; i < 2; i++) { audio.play('cup'); await move(d.root, { p: [-1.86, 3.18, 0] }, 0.05); await move(d.root, { p: [-1.95, 3.18, 0] }, 0.05); } return d;
  }, async out() { audio.play('whoosh'); await move(sen().root, { p: [-1.95, 5.2, 0] }, 0.2, ease.in); for (let i = 0; i < 3; i++) audio.play('step', { delay: i * 0.1, volume: 0.6 }); duck(false); } },
  // 新聞を読んでいた人が、新聞をやぶると講師
  'newspaper': { place: 'car', async in() {
    const d = full([0, 0, -1.35], 1.02, [0, 0, 0], { ...HID, lx: -1.25, rx: -1.25, le: -0.35, re: -0.35, lz: -0.3, rz: 0.3 }), n = T.news; aisle(); n.forEach((q, i) => { q.visible = true; q.position.set(0, 1.6, -0.72); q.rotation.set(0, 0, 0); }); T.newsArt.visible = true; flash('#1a1410', 0.9); cut([0.15, 1.5, 1.6], [0, 1.45, -1.3]); await glide([0.1, 1.5, 1.05], [0, 1.45, -1.3], 0.55); audio.play('envelope'); audio.play('bag'); shake(0.5); d.set({ lz: -1.2, rz: 1.2 }); T.newsArt.visible = false; await Promise.all(n.map((q, i) => { const s = i ? 1 : -1; return move(q, { p: [s * 1.1, 1.5, -1.0], r: [0.2, s * -0.5, s * -1.2] }, 0.24, ease.out); })); audio.play('fusumaBang', { volume: 0.6 }); n.forEach(q => { q.visible = false; }); debris([0, 1.6, -1.4], 10, 3, [0xf1eee2], 0.26); d.rest(); pop(d); await jump(d.root, [0, 0, -1.0], 0.16, 0.15); land(); return d;
  }, async out() { const d = sen(), stop = run(d); d.root.rotation.y = PI; try { await move(d.root, { p: [0, 0, -5.6] }, 0.4, ease.in); } finally { stop(); } aisle(false); } },
  // 混んだ客が、いっせいに左右に分かれると立っている
  'crowd': { place: 'car', async in() { const c = T.car, d = full([0, 0, -3.6], 1.06, [0, 0, 0], CROSS); d.stick.visible = false; aisle(); c.crowd.forEach(q => { q.visible = true; q.position.set(0, 0, 0); }); await glide([0, 1.52, 1.15], [0, 1.25, -2.4], 0.35); await wait(0.12); audio.play('whoosh'); shake(0.6); await Promise.all(c.crowd.map((q, i) => move(q, { p: [(i ? 1 : -1) * 0.62, 0, -0.2] }, 0.2, ease.out))); await wait(0.1); d.rest(); pop(d); const stop = run(d); try { await move(d.root, { p: [0, 0, -1.35] }, 0.36, ease.lin); } finally { stop(); } land(); return d; }, async out() { const d = sen(), stop = run(d); d.root.rotation.y = PI; try { await move(d.root, { p: [0, 0, -3.6] }, 0.3, ease.in); } finally { stop(); } T.car.crowd.forEach(q => { q.visible = T.packed; q.position.set(0, 0, 0); }); aisle(false); } },

  // 車内販売のワゴンの、上のふたをあけて出る
  'snack cart': { place: 'shin', async in() {
    const s = T.shin, k = s.cart, d = full([0, -1.5, 0], 0.95, [0, 0, 0], { ...HID, ...FOLD }); d.root.visible = false; k.visible = true; k.position.set(0, 0, -4.8); s.top.rotation.set(0, 0, 0); s.top.position.set(0, 1.02, 0); audio.play('doorSlide'); s.door.position.x = -0.85; glide([0, 1.6, 1.25], [0, 1.2, -1.7], 0.4); audio.play('slide', { volume: 0.6 }); await move(k, { p: [0, 0, -1.45] }, 0.55, ease.out); audio.play('step'); audio.play('fusumaBang', { delay: 0.05 }); shake(0.9); d.root.visible = true; pop(d); jump(s.top, [0.9, 1.0, -3.4], 0.5, 1.2, [4, 2, 3]).then(() => { s.top.position.y = -2; }, () => {}); debris([0, 1.3, -1.3], 12, 5, [0x0c9a43, 0xffb300, 0xe3122d], 0.4); await tween(0.26, t => { d.root.position.set(0, -1.5 + 1.62 * t, -1.45); }, ease.back); d.rest(); d.set({ lx: -2.2 }); return d;
  }, async out() { const s = T.shin, d = sen(); await move(d.root, { p: [0, -1.5, -1.45] }, 0.18, ease.in); d.root.visible = false; s.top.rotation.set(0, 0, 0); s.top.position.set(0, 1.02, 0); audio.play('step'); audio.play('slide', { volume: 0.5 }); await move(s.cart, { p: [0, 0, -6.2] }, 0.35, ease.in); s.cart.visible = false; await move(s.door, { p: [0, 0, -5.14] }, 0.12); } },
  // 前の席が、くるっと半回転して向かいあう（新幹線の座席はまわせる）
  'spinning seat': { place: 'shin', async in() {
    const s = T.shin, f = s.front, d = full([-0.68, 0.0, -1.06], 0.98, [0, PI, 0], { ...HID, ...SIT }); s.tray.visible = s.bento.visible = s.mine.visible = false; glide([-0.5, 1.5, 0.7], [-0.68, 1.1, -1.1], 0.35); await wait(0.25); audio.play('slide'); audio.play('whoosh', { delay: 0.1 });
    await tween(0.42, k => { f.rotation.y = PI * k; const a = PI + PI * k; d.root.rotation.y = a; d.root.position.set(-0.68 - Math.sin(a) * 0.05, -0.12, -1.06 - Math.cos(a) * 0.05); }, ease.back); audio.play('step'); shake(0.8); pop(d); await wait(0.1); audio.play('boing'); d.set({ ...STAND }); d.rest(); await jump(d.root, [-0.55, 0, -0.62], 0.22, 0.2, [0, PI * 2 + 0.1, 0]); d.root.rotation.y = 0.1; land(); return d;
  }, async out() { const s = T.shin, d = sen(); d.set(SIT); d.root.position.set(-0.68, -0.12, -1.0); audio.play('slide'); await tween(0.35, k => { s.front.rotation.y = PI * (1 - k); d.root.rotation.y = PI * k; }); s.tray.visible = s.mine.visible = true; s.bento.visible = T.eating !== false; } },
  // 自動ドアから、通路を全力で走ってくる
  'automatic door': { place: 'shin', async in() { const s = T.shin, d = full([0, 0, -6.6], 1.0); glide([0.02, 1.55, 1.3], [0, 1.25, -4], 0.3); await wait(0.25); audio.play('doorSlide'); await move(s.door, { p: [-0.85, 0, -5.14] }, 0.16, ease.out); const stop = run(d); try { await move(d.root, { p: [0, 0, -1.1] }, 0.6, ease.lin); } finally { stop(); } audio.play('slide', { volume: 0.5 }); land(); return d; }, async out() { const s = T.shin, d = sen(), stop = run(d); d.root.rotation.y = PI; try { await move(d.root, { p: [0, 0, -6.6] }, 0.4, ease.in); } finally { stop(); } await move(s.door, { p: [0, 0, -5.14] }, 0.14); } },
};
/** 通路を見通す時：立っている人をどける */
function aisle(on = true) { T.car.right.visible = on; for (const d of T.cast) if (d.root.visible && d.root.parent === T.car.g && Math.abs(d.root.position.x) < 0.85) { if (on) { d._x ??= d.root.position.x; d.root.position.x = d._x < 0 ? -1.05 : 1.05; } } if (!on) for (const d of T.cast) if (d._x !== undefined) { d.root.position.x = d._x; d._x = undefined; } }
async function disguise(s, p, view3) {
  const d = full(p, 1.05, [0, PI, 0], { ...HID, lx: 0.1, rx: 0.1, le: -0.1, re: -0.1 }), b = C.sen.bun; T.coat.visible = T.scap.visible = true; b.visible = false; flash('#1a1410', 0.9); hideCast(); cut([view3[0][0] + 0.3, view3[0][1], view3[0][2] + 0.4], view3[1]); await glide(...view3, 0.45); audio.play('whoosh'); await move(d.root, { r: [0, PI * 2, 0] }, 0.26, ease.out); d.root.rotation.y = 0; await wait(0.12); audio.play('bag'); audio.play('fusumaBang', { delay: 0.05 }); shake(0.8); T.coat.visible = T.scap.visible = false; b.visible = true; T.fcap.visible = T.fcoat.visible = true; T.fcap.position.set(p[0], 1.95, p[2]); T.fcoat.position.set(p[0], 1.1, p[2] + 0.3); d.set({ lx: -2.6, rx: -2.6, lz: -0.6, rz: 0.6 }); jump(T.fcap, [p[0] + 1.6, 0.1, p[2] + 1.2], 0.6, 1.4, [5, 3, 4]).then(() => { T.fcap.visible = false; }, () => {}); jump(T.fcoat, [p[0] - 1.7, 0.2, p[2] + 1.6], 0.5, 1.0, [2, 3, 5]).then(() => { T.fcoat.visible = false; }, () => {}); await wait(0.22); d.rest(); pop(d); land(); return d;
}

// ================================================================ ぶっ飛び
const spread = d => d.set({ lx: 0, rx: 0, lz: -2.3, rz: 2.3, le: 0, re: 0, lk: 0, rk: 0, bow: 0, lean: 0 }, true);
export const BLAST = {
  // 発車の風で吹きとばされ、走る電車の窓に、外からべちゃっとはりつく
  async 'splat on the window'() {
    only('plat'); hideCast(); const p = T.plat, d = C.self; p.jam.forEach(q => { q.visible = false; }); p.inside.visible = true; p.leaf(0); p.train.visible = true; p.train.position.x = 0; flash('#fff', 1); cut([-1.2, 1.6, 3.6], [0.2, 1.15, -1]); d.root.visible = true; d.root.position.set(0.2, 0, -0.35); d.root.rotation.set(0, PI, 0); d.root.scale.setScalar(1); d.mood = 'shock'; d.look = null; audio.bgm('doom'); audio.play('chime'); await wait(0.5); audio.play('launch'); audio.play('slide'); let n = 0;
    await tween(1.1, k => { p.train.position.x = -k * k * 17; const f = Math.max(0, k - 0.3) / 0.7; d.root.rotation.set(f * f * 14, PI + f * 5, f * 7); d.root.position.set(0.2 - f * f * 3.4, Math.sin(Math.min(1, f) * H) * 1.7, -0.35); d.set({ lx: -2.5, rx: -2.5, lz: -1, rz: 1 }); if (k * 6 > n) { n++; puff([1 - n * 0.5, 0.6 + (n % 3) * 0.5, -0.8], 3, 1); shake(0.4); } }, ease.lin);
    only('car'); hideCast(); const c = T.car; c.left.visible = false; c.speed = 1.6; flash('#1a1410', 1); put(T.gran, c.g, [-1.1, SEAT - 0.52, 0.95], H, SIT); put(T.kid, c.g, [-1.1, SEAT - 0.42, -0.95], H, SIT); T.kid.bag.visible = false; cut([0.95, 1.45, 0.2], [-1.6, 1.38, 0.0]); d.root.visible = false; await wait(0.55);
    d.root.visible = true; spread(d); d.look = null; d.mood = 'shock'; audio.play('crash'); audio.play('boing', { delay: 0.05 }); shake(1.6); flash('#fff', 0.8); d.root.rotation.set(0, H, 0); d.root.position.set(-1.72, 0.02, 0); d.root.scale.set(1.12, 1.0, 0.18); T.gran.squint = false; T.gran.mood = T.kid.mood = 'shock'; T.gran.look = T.kid.look = d.head; await wait(0.7); T.gran.mood = T.kid.mood = 'calm'; T.gran.squint = true; T.gran.look = T.kid.look = null; audio.play('slide');
    await tween(1.7, k => { d.root.position.y = 0.02 - k * 0.42 + Math.sin(k * 30) * 0.015; d.root.rotation.z = Math.sin(k * 11) * 0.1; d.root.position.z = k * 0.35; }, ease.lin); audio.play('whoosh'); await tween(0.35, k => { d.root.position.z = 0.35 + k * 5; d.root.rotation.z = k * 6; }, ease.in); d.root.visible = false; T.kid.bag.visible = true; await wait(0.2);
  },
  // 特大のスーツケースに乗って、ホームのはしからはしまで発射
  async 'suitcase rocket'() {
    only('plat'); hideCast(); const p = T.plat, d = C.self, k0 = p.case; p.train.visible = false; p.lineA.visible = p.lineB.visible = false; flash('#fff', 1); cut([-6.0, 1.45, 3.2], [-6.5, 1.0, 0.5]); k0.visible = true; k0.position.set(-6.3, 0.12, 0.5); k0.rotation.set(0, 0, H); k0.position.set(-5.6, 0.5, 0.5); d.root.visible = true; d.root.scale.setScalar(1); d.root.rotation.set(0, H, 0); d.mood = 'shock'; const s = C.sen; s.root.visible = true; s.root.scale.setScalar(1.1); s.root.position.set(-7.6, 0, 0.5); s.root.rotation.set(0, H, 0); s.mood = 'angry'; s.look = null; s.rest(); s.set({ lk: 0.9, rk: 0 }, true);
    d.set({ ...SIT, lx: -1.3, rx: -1.3 }, true); const ride = x => { k0.position.x = x + 0.7; d.root.position.set(x, 0.6, 0.5); }; ride(-6.3); audio.bgm('doom'); await wait(0.4); audio.play('fusumaBang'); s.set({ lk: -1.5 }); await tween(0.15, k => { s.root.position.x = -7.6 + 0.4 * k; }); audio.play('launch'); audio.play('slide'); shake(1.3); puff([-6.6, 0.4, 0.8], 8, 1.4); d.set({ lx: -2.7, rx: -2.7, le: 0, re: 0 });
    await tween(1.5, k => { const x = -6.3 + 13.3 * k; ride(x); view.pos.set(x + 0.7, 1.45, 3.35); view.look.set(x + 0.4, 1.12, 0.5); k0.rotation.y = Math.sin(k * 40) * 0.03; if (Math.random() < 0.25) { puff([x - 0.7, 0.2, 0.7], 2, 0.7); shake(0.25); } }, ease.in);
    s.root.visible = false; audio.play('crash'); audio.play('boing'); shake(1.4); flash('#fff', 0.7); k0.visible = false; only('rail'); T.rail.train.visible = false; flash('#fff', 0.8); cut([1.5, 1.7, 6], [0, 2.2, 0]); audio.play('launch', { volume: 0.6 }); await flyStar([0.6, 0.6, 2.6], [-7, 15, -46], { arc: 3, big: 1.7 }); T.rail.train.visible = true;
  },
  // 新幹線の先頭にはりついたまま、富士山のほうへ走り去る
  async 'bullet train nose'() {
    only('rail'); hideCast(); const t = T.rail.train, d = C.self; flash('#fff', 1); t.rotation.y = 0; t.position.set(0, 0.4, -46); d.root.visible = true; spread(d); d.mood = 'shock'; d.look = null; d.root.scale.set(1.15, 1.15, 0.55); const hold = () => { d.root.position.set(t.position.x, 0.72, t.position.z + 4.62); }; d.root.rotation.set(-0.32, 0, 0); hold(); audio.bgm('doom'); audio.play('launch'); cut([2.3, 1.2, 8.5], [0, 1.6, -20]); let n = 0;
    await tween(1.35, k => { t.position.z = -46 + 42.5 * k; hold(); shake(0.1 + k * 0.4); view.look.set(0, 1.6, -20 + 16 * k); }, ease.in); audio.play('whoosh'); cut([2.2, 2.3, 4.9], [-0.1, 1.45, 0]); const z0 = t.position.z; // 顔のアップ
    await tween(1.5, k => { shake(0.42); d.head.rotation.z = Math.sin(k * 60) * 0.05; view.pos.set(2.2 - k * 1.9, 2.3 - k * 0.35, 4.9 - k * 0.3); if (k * 7 > n) { n++; puff([(n % 2 ? 1 : -1) * 1.2, 1.2 + (n % 3) * 0.6, z0 + 3.2], 2, 0.6); } }, ease.lin);
    flash('#1a1410', 1); t.rotation.y = PI; t.position.set(0, 0.4, 3); d.root.rotation.set(-0.2, PI, 0); d.root.visible = false; cut([2.6, 2.4, 9], [0, 1.6, -20]); audio.play('launch'); await tween(1.2, k => { t.position.z = 3 - 95 * k; view.look.set(0, 1.6 + k, -20); }, ease.in); C.star.position.set(-0.4, 2.2, -40); C.star.visible = true; audio.play('twinkle'); await tween(0.8, k => { C.star.scale.setScalar(Math.sin(k * PI) * 2.4); C.star.rotation.z = k * 2.5; }, ease.lin); C.star.visible = false; t.rotation.y = 0; await wait(0.25);
  },
};
export { crowdHome, duck, aisle, spread, anyone, H, PI, CROSS };
