// 手ほどき:留守の平屋で、入る、しのび足、盗る、隠れる、帰る、を1回ずつ体験する。記録、番付、貯金には数えない
import { floorOf } from './util.js';

export const LESSON = { seed: 16, force: { tod: 'day', layout: 'hiraya', residents: [], dog: false, cat: false, quiet: true } };
const KEY = 'ojama-tehodoki-1';
export const lessonDone = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const markDone = () => { try { localStorage.setItem(KEY, '1'); } catch { /* 保存できない端末では、その場かぎり */ } };

// 案内は1つずつ。at は印を出す場所、ok になったら次へ進む
const STEPS = [
  { id: 'gate', say: (t) => (t ? '左側をなぞって歩き、右側をなぞって見回す。門を通って庭へ入ろう' : 'Wキーで歩き、マウスで見回す。門を通って庭へ入ろう'), at: (G) => ({ x: G.info.gate, y: 1.1, z: 8.3 }), ok: (G) => G.player.z < 8.6 },
  { id: 'enter', say: (t) => `鍵の開いている入口がある。印の所へ行き、${t ? '右下の大きいボタン' : 'Eキー'}を長押しして、そっと開けて入ろう`, at: (G) => G.lesson.door, ok: (G) => G.wasInside },
  { id: 'crouch', say: (t) => `${t ? '「しゃがむ」を押す' : 'Cキーを押す'}と、しのび足。遅くなるが、足音がぐっと小さくなる`, ok: (G) => G.player.crouch },
  { id: 'loot', say: (t, G) => `お宝に近づいて${t ? '大きいボタン' : 'Eキー'}で盗ろう。あと${3 - G.bag.length}つ`, at: (G) => nearest(G, G.info.items.filter((q) => !q.taken && q.value > 0).map((q) => q.pos)), ok: (G) => G.bag.length >= 3 },
  { id: 'hide', say: () => '家の人が来たら、隠れてやりすごす。印の所に隠れてみよう', at: (G) => nearest(G, G.world.hides.filter((h) => !h.pretend).map((h) => ({ x: h.stand.x, y: h.pos.y, z: h.stand.z, floor: h.floor }))), ok: (G) => !!G.player.hidden },
  { id: 'out', say: (t) => `よし。${t ? '「出る」を押して' : 'Eキーで出て'}、来た道を戻り、門の外の道路へ出よう`, at: (G) => (G.player.hidden ? null : G.inside(G.player) ? G.lesson.door : { x: G.info.gate, y: 1.1, z: 10 }), ok: (G) => G.player.z > 9.35 },
  { id: 'home', say: (t) => `道路まで来たら安全。${t ? '大きいボタン' : 'Eキー'}で「帰る」`, ok: () => false },
];
function nearest(G, list) {
  const p = G.player, fl = floorOf(p.y), here = G.roomAt(p.x, p.z, fl);
  const far = (q) => Math.hypot(q.x - p.x, q.z - p.z) + (G.roomAt(q.x, q.z, fl) === here ? 0 : 3) + Math.abs(q.y - p.y - 1) * 0.5;
  return list.slice().sort((a, b) => far(a) - far(b))[0] || null;
}
// 道路からまっすぐ見える、開いている戸を選ぶ
export function beginLesson(G) {
  const e = G.info.entries.filter((q) => q.door && q.open && !q.floor).sort((a, b) => b.pos[1] - a.pos[1])[0];
  G.passer.wait = 1e9; G.tasks = []; G.lesson = { n: 0, of: STEPS.length, at: null, t: 0, door: e ? { x: e.pos[0], y: 1.5, z: e.pos[1] } : null };
}
export function updateLesson(G, dt, touch) {
  const L = G.lesson, s = STEPS[L.n]; L.t -= dt; L.text = s.say(touch, G); L.id = s.id;
  if (L.t <= 0) { L.t = 0.4; const q = s.at?.(G); L.at = q ? { x: q.x, y: q.y, z: q.z } : null; } // 近い物を選びなおすのは、ときどきでよい
  if (s.ok(G) && L.n < STEPS.length - 1) { L.n++; L.t = 0; L.at = null; G.sound.play('rin', { gain: 0.3, pan: 0, muffle: false }); }
}
export const endLesson = () => markDone();
