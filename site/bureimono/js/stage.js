// どのステージでも使う土台：自分、講師、カメラの切りかえ、怒鳴る、ぶっ飛ぶ
// 1つのステージは js/stage-〇〇.js の export default（形は docs/stage-guide.md）
import { THREE, G, part, group, flat, toon } from './toon.js';
import * as P from './people.js';
import { S, hemi, sun, view, cut, glide, move, tween, wait, ease, shake, addDoll, setMood, onFrame, snapshot, toScreen, hands, dropHands } from './core.js';
import { audio } from './audio.js';
import { faceAt } from './card.js';
import { shout, caption, flash, show, hush, tapOr } from './ui.js';

/** 共通の物：C.self 自分の人形、C.sen 講師、C.star 星、C.pic(y) 写真を撮る */
export const C = {};
export const common = group(S);
let cur = null, place = null;
export const stage = () => cur;
export const placeName = () => place;
const WORDS = { jp: { rude: '無礼者!!', tap: '画面をタップで次へ' }, en: { rude: 'RUDE!!', tap: 'Tap to continue' } };
export const lang = () => cur?.lang ?? 'jp';

export function buildCommon() {
  const w = C, root = common;
  w.self = P.makeSelf(); addDoll(w.self, root); w.self.root.visible = false;
  w.sen = P.makeSensei({ keep: true }); addDoll(w.sen, root); w.sen.root.visible = false; w.sen.look = view.pos;
  // ししおどしの間に出る、星・けむり・かけら
  w.star = group(root); for (let i = 0; i < 4; i++) part(w.star, G.cone(0.16, 1.2, 4), 0xffffff, { p: [Math.cos(i * Math.PI / 2) * 0.5, Math.sin(i * Math.PI / 2) * 0.5, 0], r: [0, 0, i * Math.PI / 2 - Math.PI / 2], flat: true, line: 0.8 }); w.star.visible = false;
  w.bits = Array.from({ length: 12 }, (_, i) => { const m = part(root, G.box(0.42, 0.08, 0.3), [0x4a5d78, 0x9a5b32, 0x5c7290][i % 3]); m.visible = false; return m; });
  w.puffs = Array.from({ length: 10 }, () => { const m = part(root, G.sphere(0.22, 10), 0xffffff, { flat: true, line: 0.8 }); m.visible = false; return m; });
}
/** ステージを切りかえる（はじめての時だけ作る） */
export function use(s) {
  if (cur && cur !== s) { cur.reset(); cur.root.visible = false; } cur = s; place = null;
  if (!s.root) { s.root = group(S); s.build(s.root); for (const k in s.places) s.places[k].g.visible = false; }
  s.root.visible = true; common.visible = true; reset();
}
export function off() { if (cur) { reset(); cur.root.visible = false; } common.visible = false; place = null; }
export function reset() {
  for (const o of [C.self.root, C.sen.root, C.star, ...C.bits, ...C.puffs]) o.visible = false; if (C.shaft) C.shaft.visible = false;
  const d = C.self; d.root.scale.setScalar(1); d.root.rotation.set(0, 0, 0); d.rest(); d.set({ lk: 0, rk: 0, bow: 0 }, true); d.look = null; d.snappy = 11; d.mood = 'calm';
  C.sen.root.rotation.set(0, 0, 0); for (const h of [hands.L, hands.R]) { h.root.visible = false; h.item.clear(); } view.roll = 0; used = []; place = null; cur.reset(); lights(cur.light ?? 'day');
}

const TIME = { day: [0xa7def0, 0xffffff, 0xc9b08a, 1.55, 0xfff2d8, 2.1, 0xfff6df], dusk: [0xf9b878, 0xfff1e0, 0xc9a088, 1.5, 0xffcfa0, 1.9, 0xffd9a0], night: [0x1b2150, 0xdfe2ff, 0x6a5f7a, 1.25, 0xfff0d0, 1.5, 0x5a628f] };
export function lights(k) { const t = TIME[k]; S.background = new THREE.Color(t[0]); hemi.color.set(t[1]); hemi.groundColor.set(t[2]); hemi.intensity = t[3]; sun.color.set(t[4]); sun.intensity = t[5]; sun.position.set(-3, 5, 4); cur?.onLight?.(k, t); }

/** 場所へ行く。暗転して、いつもの位置に立つ */
export async function go(name, o = {}) {
  if (place === name && !o.force) return; place = name; flash(o.color ?? '#1a1410', 1); hush(); only(name, true); C.self.root.visible = false;
  cur.onLeave?.(); const s = cur.places[name], [p, l] = s.home; cut([p[0], p[1], p[2] + (s.back ?? 0.6)], l); audio.ambience(s.amb ?? 'house'); s.enter?.(); await glide(p, l, 0.45);
}
/** その場所だけを見せる（ぶっ飛びで場所を変える時など） */
export function only(name, keep) { for (const k in cur.places) cur.places[k].g.visible = k === name; if (!keep) place = null; }
/** 目の前が一瞬くらくなって、別の所を見る（人の体を通りぬけないように） */
export async function hop(p, l, d = 0.35) { flash('#1a1410', 1); cur.onHop?.(); cut([p[0], p[1] + 0.03, p[2] + 0.25], l); await glide(p, l, d, { ease: ease.out }); }
export const forget = () => { place = null; };
export const homeCam = (name = place, d = 0.4) => glide(...cur.places[name].home, d);
export const everyone = () => cur.people(place).filter(d => d.root.visible);
/** 全員がこちらを見る */
export function stare(m = 'glare') { everyone().forEach(d => { d.look = view.pos; }); setMood(everyone(), m); }
export function relax() { everyone().forEach(d => { d.mood = 'calm'; d.look = null; }); }

export function puff(p, n = 6, k = 1) { const c = new THREE.Vector3(...(p.isVector3 ? p.toArray() : p)); C.puffs.slice(0, n).forEach((m, i) => { const a = i / n * 6.28, r = 0.5 * k; m.visible = true; m.position.copy(c); tween(0.5, t => { m.position.set(c.x + Math.cos(a) * r * t, c.y + Math.sin(a) * r * t + t * 0.15, c.z + 0.1); m.scale.setScalar(k * (0.4 + t) * (1 - t * 0.98)); }, ease.out).then(() => { m.visible = false; }, () => { m.visible = false; }); }); }

/** かけらが飛びちる。p:場所, n:数, up:いきおい, col:色, size:大きさ */
export function debris(p, n = 12, up = 7, col = [0x4a5d78, 0x9a5b32, 0x5c7290], size = 1) { C.bits.slice(0, n).forEach((m, i) => { m.scale.setScalar(size); m.material = toon(col[i % col.length]); const v = [(Math.random() - 0.5) * 7, up * (0.5 + Math.random() * 0.7), 2 + Math.random() * 4]; m.visible = true; tween(1.5, k => { const t = k * 1.5; m.position.set(p[0] + v[0] * t, p[1] + v[1] * t - 6.5 * t * t, p[2] + v[2] * t); m.rotation.set(t * 7 + i, t * 5, i); }, ease.lin).then(() => { m.visible = false; }, () => { m.visible = false; }); }); }

// ================================================================ 講師の登場に使う部品
const sen = () => C.sen;
/** 講師を置く。pose に hide:1 を入れると、指し棒をかくす（pop で出す） */
export function full(p, s = 1.15, r = [0, 0, 0], pose) { const d = sen(); d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(...r); d.root.scale.setScalar(s); d.mood = 'glare'; d.rest(); d.set({ bow: 0, lk: 0, rk: 0, ...pose }, true); d.stick.visible = !pose?.hide; return d; }
/** 山なりにとぶ */
export const jump = (o, to, d, h, r = [0, 0, 0]) => { const a = o.position.clone(), b = new THREE.Vector3(...to), q = [o.rotation.x, o.rotation.y, o.rotation.z]; return tween(d, k => { o.position.lerpVectors(a, b, k); o.position.y += Math.sin(k * Math.PI) * h; o.rotation.set(...r.map((v, i) => q[i] + (v - q[i]) * k)); }, ease.lin); };
export const HID = { hide: 1 }, pop = d => { d.stick.visible = true; };
/** 着地 */
export const land = () => { audio.play('step'); shake(0.7); }, DIVE = { bow: 0.55, lx: -2.7, rx: -2.7, le: -0.1, re: -0.1, lk: 0.5, rk: 0.8 }, STAND = { bow: 0, lk: 0, rk: 0 };
/** その場で走る動き。返り値を呼ぶと止まる */
export function run(d, on = true) { let t = 0; const off = onFrame(dt => { t += dt; const a = Math.sin(t * 24); d.set({ lk: a * 1.1, rk: -a * 1.1, lx: a * 1.3, rx: -a * 1.3, le: -1.3, re: -1.3, bow: 0.2 }); }); for (let i = 0; i < 5; i++) audio.play('step', { delay: i * 0.12, volume: 0.7 }); return () => { off(); d.rest(); d.set(STAND); }; }
let used = [];
function pickSpot(want) {
  const P = cur.spots; if (P[want]) return want;
  const ok = Object.keys(P).filter(k => P[k].place === place && !P[k].only); let l = ok.filter(k => !used.includes(k)); if (!l.length) { used = []; l = ok; }
  const k = l[Math.random() * l.length | 0]; used.push(k); return k;
}

/** 講師が出てきて怒鳴る。o: {teach, note, spot, word, target} 返り値はその瞬間の写真 */
export async function scold(o) {
  hush(); audio.bgm(null, { fade: 0.05 }); if (!o.target) audio.play('awkward'); cur.beforeScold?.(o); stare('glare');
  if (o.target) { const h = o.target.head; everyone().forEach(d => { if (d.head !== h) d.look = h; }); if (o.target.root) o.target.mood = 'shock'; } // 怒られるのは別の人：気まずい音は出さず、みんなでその人を見る
  await Promise.all([dropHands(), wait(0.62)]);
  if (!o.spot) C.self.root.visible = false; const s = cur.spots[pickSpot(o.spot)]; audio.play('fate', { delay: 0.05 }); const d = await s.in(); await wait(0.08);
  if (o.target) { d.look = o.target.head; } else d.look = view.pos;
  d.mood = 'angry'; d.point?.(true); d.set({ lx: -1.5 - (d.pose.bow ?? 0) }); audio.play('shout', { volume: 0.75 }); shake(1.1); flash('#ff2a3a', 0.55);
  const at = d.head.getWorldPosition(new THREE.Vector3()), low = at.y > view.look.y + 0.05; at.y += (low ? -0.62 : -0.6) * d.root.scale.y; shout(o.word ?? WORDS[lang()].rude, at);
  await wait(0.5); if (o.photo) o.shot = faceAt((o.snap ?? snapshot)(), toScreen(d.head.getWorldPosition(new THREE.Vector3())).y, view.W, view.H); 
  caption(o.teach, o.note || WORDS[lang()].tap, { tap: WORDS[lang()].tap, other: !!o.target }); await tapOr(cur.calm ? Infinity : o.hold ?? 3.2); // calm：読み終わるまで待つ。勝手に進めない
  if (o.last) { await boil(d); s.stop?.(); d.root.visible = false; cur.afterLast?.(); return; }
  show('#shout', false); caption(null); d.point?.(false); await s.out(); d.root.visible = false; d.root.rotation.set(0, 0, 0); d.look = view.pos;
}


// ================================================================ ぶっ飛ぶ（部品）
/** 自分が a から b へ飛んで、星になる */
export async function flyStar(a, b, o = {}) {
  const d = C.self, A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), from = view.look.clone(); let n = 0; d.mood = 'shock'; d.snappy = 30; d.root.visible = true; d.set({ lx: -2.8, rx: -2.8, lz: -0.6, rz: 0.6, le: 0, re: 0, lk: -0.7, rk: 0.7 }, true);
  await tween(o.sec ?? 2.4, k => { d.root.position.lerpVectors(A, B, k); d.root.position.y += Math.sin(k * Math.PI) * (o.arc ?? 3); d.root.rotation.set(k * 17, k * 4, k * 9); d.root.scale.setScalar((o.big ?? 2.1) - k * 1.45); view.look.lerpVectors(from, B, Math.min(1, k * 1.12)); if (k > n * 0.12 && n < 6) { n++; puff(d.root.position.clone(), 4, 1.2); } }, t => 1 - (1 - t) ** 1.7);
  d.root.visible = false; C.star.position.copy(B); C.star.visible = true; audio.play('twinkle'); await tween(0.8, k => { C.star.scale.setScalar(Math.sin(k * Math.PI) * 2.6); C.star.rotation.z = k * 2.5; }, ease.lin); C.star.visible = false; await wait(0.3);
}
/** 自分が a から飛んできて、画面（カメラは +z 側から正面を見ていること）にべちゃっとつく */
export async function splat(a) {
  const d = C.self, A = new THREE.Vector3(...a), B = view.pos.clone(); B.y -= 1.2; B.z -= 1.2; d.mood = 'shock'; d.look = view.pos; d.snappy = 30; d.root.visible = true; d.set({ lx: -1.6, rx: -1.6, lz: -1.3, rz: 1.3, le: 0, re: 0, lk: -0.5, rk: -0.5 }, true);
  await tween(0.75, k => { d.root.position.lerpVectors(A, B, k); d.root.position.y += Math.sin(k * Math.PI) * 1.1; d.root.rotation.set(k * Math.PI * 4, 0, k * 6.283); }, ease.in);
  audio.play('crash'); audio.play('boing', { delay: 0.05 }); shake(1.6); flash('#fff', 0.8); d.root.rotation.set(0, 0, 0.12); d.root.scale.set(1.12, 1.0, 0.16); d.set({ lx: 0, rx: 0, lz: -2.5, rz: 2.5, lk: 0, rk: 0 }, true); await wait(0.75); audio.play('slide'); await tween(1.4, k => { d.root.position.y = B.y - k * 1.8; d.root.rotation.z = 0.12 + Math.sin(k * 9) * 0.08; }, ease.in); await wait(0.25);
}
/** 床に穴があいて落ちる（一人称）。c:穴の中心の床, who:ふちからのぞく人形, rim:ふちの色 */
export async function fall(c, who = [], rim = 0xb9c27a) {
  const w = C, [X, Y, Z] = c; if (!w.shaft) { w.shaft = group(common); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 40, 28, 40, true), new THREE.MeshBasicMaterial({ color: 0x2a1a14, side: THREE.BackSide })); m.position.y = -20; w.shaft.add(m); for (let i = 0; i < 26; i++) part(w.shaft, G.torus(0.84, 0.02), 0x6b4a33, { p: [0, -0.4 - i * 1.5, 0], r: [Math.PI / 2, 0, 0], line: 0 }); w.rim = part(w.shaft, G.torus(0.88, 0.05), rim, { p: [0, 0.01, 0], r: [Math.PI / 2, 0, 0] }); }
  w.rim.material = toon(rim); w.shaft.visible = true; w.shaft.position.set(X, Y, Z); cut([X, Y + 1.2, Z], [X, Y + 0.3, Z - 1.2]); audio.play('crash'); shake(1.4); await wait(0.3); audio.play('launch'); audio.bgm('doom');
  who.forEach((d, i) => { const a = -2.5 + i * 0.62; d.root.visible = true; d.root.position.set(X + Math.cos(a) * 1.02, Y - 0.34, Z + Math.sin(a) * 1.02); d.root.rotation.set(0, -a + Math.PI / 2 + Math.PI, 0); d.mood = i === who.length - 1 ? 'happy' : 'shock'; d.look = view.pos; d.set({ bow: 0.75 }, true); });
  await tween(2.3, k => { view.pos.set(X, Y + 1.2 - k * k * 26, Z); view.look.set(X + 0.02, Y + 5 - k * 3, Z - 0.02); view.roll = k * 2.6; }, ease.lin); flash('#000', 1); audio.play('step'); shake(1); audio.play('fart', { size: 0.6, delay: 0.35 }); await wait(0.5); view.roll = 0;
}
let lastBlast = '';
export async function blast(name) { const B = cur.blasts, l = Object.keys(B).filter(k => k !== lastBlast), k = B[name] ? name : l[Math.random() * l.length | 0]; lastBlast = k; C.self.root.visible = false; await B[k](); C.self.snappy = 11; }
/** 怒りが満タン：出てきた講師にぐっと寄り、おだんごが飛ぶ */
async function boil(d) {
  show('#shout', false); caption(null); const h = d.head.getWorldPosition(new THREE.Vector3()), f = view.pos.clone().sub(h).normalize(), b = d.bun, p = b.position.clone(), s = d.root.scale.x;
  audio.play('launch'); glide(h.clone().addScaledVector(f, 1.05 * s), h, 0.35, { ease: ease.out }); await tween(0.6, k => { shake(0.35 + k * 0.4); }); flash('#ff2a3a', 0.6); audio.play('boing'); audio.play('twinkle', { delay: 0.3 }); shake(1);
  puff(b.getWorldPosition(new THREE.Vector3()), 8, 0.6); await tween(0.7, k => { b.position.y = p.y + k * 2.4; b.rotation.set(k * 14, 0, k * 9); }, ease.out); await wait(0.15); b.position.copy(p); b.rotation.set(0, 0, 0);
}
