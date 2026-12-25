// 探すと得をする仕掛け:車のカギ、自転車のカギ、金庫の番号、へそくり、宝の地図。Game に混ぜて使う
// どれも「家の中で見つけた物を使う」遊び。鍵をこじ開ける、エンジンを直結するといった現実の手口は作らない
import * as THREE from 'three';
import { clamp } from './util.js';
import { ACTS } from './actions.js';

const PI = Math.PI, yen = (n) => `${n.toLocaleString('ja-JP')}円`, SEAT = { wagon: [-0.33, 1.24, -0.02], truck: [-0.33, 1.24, 0.72] }, TRUNK = { wagon: 60, truck: 120 };
// 動く物の id は番号なので、文字にしてから比べる
const isKey = (q, id) => String(q.src?.id ?? '').startsWith(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

Object.assign(ACTS, {
  hint: { short: '見る', label: (G, a) => `${a.name}をよく見る`, can: (G, a) => !a.read, run: (G, a) => G.readHint(a) },
  map: { short: '見る', label: () => '「たからのちず」を見る', can: (G) => !!G.info.dig && !G.info.dig.known, run: (G) => G.readMap() },
  dig: { short: 'ほる', hold: 1.7, label: () => '地図の×印の場所をほる', can: (G, a) => a.known && !a.done, run: (G, a) => G.digUp(a) },
  safe: { short: '番号', label: () => '金庫の番号を押す', sub: (G) => { const m = G.safeMask(); return /\d/.test(m) ? `わかっている番号：${m}` : '4けた。家のどこかに手がかりがある'; }, can: (G, a) => !a.done, run: (G, a) => G.openPad(a) },
  car: { short: 'のぞく', hold: 1.0, label: (G) => `${G.info.carKind === 'truck' ? '軽トラ' : '車'}の中をのぞく`, sub: () => 'カギがあれば乗れる', can: (G, a) => !a.done && !G.carAway && !G.keyFor('carkey') && !G.driving, run: (G, a) => { a.done = true; G.done('car'); if (G.rng.chance(0.75)) G.take('車の小銭', G.rng.int(3, 48) * 10, 0); else G.ui.toast('交通安全のお守りがあった。そっとしておこう', 'get'); } },
});

export const tricks = {
  // ---------- 用意 ----------
  setTricks() {
    this.memo = []; this.trunk = []; this.beepT = 0; if (this.carAway) for (const q of this.world.props) if (q.id.startsWith('carkey')) this.hideKey(q, true);
  },
  hideKey(q, gone) { q.away = gone; this.world.showProp(q, !gone); },
  // お父さんが車で帰ってくると、カギも家に戻る
  keyBack() { for (const q of this.world.props) if (q.id.startsWith('carkey') && q.away && !q.taken) this.hideKey(q, false); },
  keyFor(id) { return this.bag.some((q) => isKey(q, id)); },
  note(id, text) { const m = this.memo.find((q) => q.id === id); if (m) m.text = text; else this.memo.push({ id, text }); },

  // ---------- 金庫 ----------
  safeMask() { const s = this.info.safe; if (!s) return ''; return [...s.code].map((c, i) => (this.info.acts.some((a) => a.kind === 'hint' && a.read && a.mask[i] !== '*') ? c : '＊')).join(''); },
  readHint(a) {
    if (a.read) return; a.read = true; this.done('hint', a.text, 'big'); this.sound.play('paper', { gain: 0.5, pan: 0, muffle: false });
    const m = this.safeMask(); this.note('safe', `金庫の番号 ${m}`); if (!m.includes('＊')) this.later(1.6, () => this.ui.toast(`金庫の番号がわかった：${m}`, 'big'));
  },
  openPad(a) { if (this.time < (a.lock || 0)) { this.sound.play('locked'); this.ui.toast(`ロック中。あと${Math.ceil(a.lock - this.time)}秒`, 'noise'); return; } this.pad = { a, digits: '' }; this.ui.pad?.(this); },
  closePad() { this.pad = null; this.ui.pad?.(this); },
  padPress(k) {
    const P = this.pad; if (!P || this.over) return; if (k === 'back') P.digits = P.digits.slice(0, -1); else if (P.digits.length < 4) P.digits += k; else return;
    this.sound.play('pip', { gain: 0.35, pan: 0, muffle: false }, 900 + Number(k) * 60 || 700); this.noise(1.1); if (P.digits.length === 4) this.tryPad(P); this.ui.pad?.(this);
  },
  tryPad(P) {
    const a = P.a; if (P.digits === a.code) { this.pad = null; this.sound.play('unlock'); this.noise(3, null, 'take'); this.openSafe(a); return; }
    a.miss = (a.miss || 0) + 1; P.digits = ''; P.bad = this.time;
    if (a.miss % 3 === 0) { a.lock = this.time + 20; this.pad = null; this.emit('buzz', a.pos); this.noise(13, a.pos); this.ui.toast('ブーッ！！ 3回まちがえた。20秒ロック', 'warn'); this.count('buzz'); } else { this.sound.play('locked'); this.ui.toast(`番号がちがう（あと${3 - (a.miss % 3)}回）`, 'noise'); }
  },
  openSafe(a) { if (a.swing) a.swing.visible = true; const [name, value, w, shape] = a.loot; a.done = true; this.done('safe'); this.note('safe', '金庫を開けた'); if (!this.take(name, value, w, null, shape)) this.spill(name, value, w, shape, a.pos); },
  // 重くて持てなかったときは、あとで拾えるよう残しておく
  spill(name, value, weight, shape, pos) { this.info.acts.push({ kind: 'left', name, value, weight, shape, pos: V(pos.x, pos.y, pos.z), floor: pos.y > 2.8 ? 1 : 0 }); },

  // ---------- へそくり、宝の地図 ----------
  secretOf(it) { const s = it.secret; if (!s) return; it.secret = null; this.done('heso', `${s.where}から、へそくりが出てきた！`, 'big'); this.sound.play('paper', { gain: 0.5, pan: 0, muffle: false }); if (!this.take(s.name, s.value, s.weight, null, s.shape)) it.secret = s; },
  readMap() { const d = this.info.dig; if (d.known) return; d.known = true; this.done('map', '庭の、土が盛り上がった所に×印がある……！', 'big'); this.sound.play('paper', { gain: 0.5, pan: 0, muffle: false }); this.note('dig', '地図の×印：庭の盛り上がった土'); },
  digUp(a) { a.done = true; a.hole.visible = true; this.shadow(); this.noise(3.5, a.pos, 'step', 'gravel'); const [name, value, w, shape] = a.loot; this.done('dig', '土の中から缶が出てきた！', 'big'); this.note('dig', '×印の宝を掘り出した'); if (!this.take(name, value, w, null, shape)) this.spill(name, value, w, shape, a.pos); },

  // ---------- 車 ----------
  carName() { return this.info.carKind === 'truck' ? '軽トラ' : '車'; },
  trunkValue() { return this.trunk.reduce((s, q) => s + q.value, 0); },
  carTargets(out) {
    const p = this.player, i = this.info, truck = i.carKind === 'truck';
    if (!this.carAway && !this.driving && !p.riding && this.keyFor('carkey') && Math.abs(i.carPos.x - p.x) < 4 && Math.abs(i.carPos.z - p.z) < 4) {
      const n = this.bag.filter((q) => !isKey(q, 'carkey')).length + (p.held?.rec?.loot ? 1 : 0), dz = clamp(p.z - i.carPos.z, -1.2, 1.2), s = Math.sign(p.x - i.carPos.x) || 1;
      out.push({ type: 'car', pos: { x: i.carPos.x + s * 0.8, y: 1.0, z: i.carPos.z + dz }, steal: true, label: `${this.carName()}に乗って逃げる`, sub: n ? `長押し：荷物を${truck ? '荷台' : '車'}に積む（${n}点）` : this.trunk.length ? `${this.trunk.length}点 ${yen(this.trunkValue())} 積んである` : 'エンジンの音は家じゅうに聞こえる', short: '乗る', reach: 1.9 });
    }
    if (p.riding || p.held) return; if (this.phys && this.keyFor('bikekey')) for (const b of this.phys.bodies) {
      if (b.gone || b.kind !== 'bike') continue; const t = b.body.translation(); if (Math.hypot(t.x - p.x, t.z - p.z) > 2 || Math.abs(t.y - p.y) > 1.4) continue;
      if (b.box.max.y - b.box.min.y > 0.72) out.push({ type: 'ride', b, pos: { x: t.x, y: t.y + 0.35, z: t.z }, label: '自転車に乗る', sub: '前でこぐ、左右で曲がる', short: '乗る', reach: 1.9 });
    }
  },
  load2car() {
    const p = this.player, keep = this.bag.filter((q) => isKey(q, 'carkey')), go = this.bag.filter((q) => !keep.includes(q)), max = TRUNK[this.info.carKind], w = () => this.trunk.reduce((s, q) => s + (q.weight || 0), 0); let n = 0;
    for (const q of go) if (w() + (q.weight || 0) <= max) { this.trunk.push(q); this.bag.splice(this.bag.indexOf(q), 1); this.loot -= q.value; n++; }
    const h = p.held, l = h?.rec?.loot; if (l && w() + h.mass <= max) { this.phys.release(); p.held = null; this.phys.remove(h); this.trunk.push({ name: l.name, value: l.value, weight: h.mass, shape: l.shape, src: null }); this.count('bigLoot'); n++; }
    if (!n) { this.ui.toast(go.length || l ? 'もう積めない' : '積む物がない'); return; } this.returns = this.returns.filter((q) => this.bag.some((b) => b.src === q.it)); this.heavy = 0; this.bundle(); this.noise(3, null, 'take'); this.done('trunk', `${n}点を積んだ（合計${yen(this.trunkValue())}）。乗って帰れば自分の物`); this.note('car', `${this.carName()}に${this.trunk.length}点 ${yen(this.trunkValue())}`);
  },
  // 積んだ荷物が、窓や荷台から見える
  bundle() {
    const g = this.info.car, truck = this.info.carKind === 'truck', n = Math.min(3, Math.ceil(this.trunk.length / 4)); this.packs ||= [];
    while (this.packs.length < n) { const i = this.packs.length, q = new THREE.Group(), solo = new THREE.MeshLambertMaterial({ color: 0x1f6148 }), s = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), solo), k = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.022, 6, 12), solo); s.scale.set(1, 0.72, 0.9); s.position.y = 0.17; k.position.y = 0.36; q.add(s, k); q.position.set([-0.3, 0.28, 0][i], truck ? 0.68 : 0.62, truck ? [-1.2, -1.3, -0.9][i] : [-1.25, -1.3, -1.1][i]); g.add(q); this.packs.push(q); }
  },
  beep() {
    const c = this.info.carPos, L = this.info.carLamps; if (this.time < this.beepT) return; this.beepT = this.time + 5; this.done('beep'); this.emit('pip', c); this.noise(9, c); this.ui.toast('ピピッ', 'noise'); L.visible = true; for (const [t, v] of [[0.22, false], [0.4, true], [0.62, false]]) this.later(t, () => { L.visible = v; });
  },
  startCar() {
    const p = this.player, i = this.info; if (this.driving || this.carAway) return; if (p.held?.rec?.loot) this.load2car(); if (p.held) this.putDown(); p.crouch = false; p.box = false; p.air = false; p.vy = 0;
    this.driving = { t: 0, v: 0, h: 0, x: i.carPos.x, z: i.carPos.z, side: i.carPos.x < 0 ? -1 : 1, look: 0, was: p.y }; p.moving = p.run = false; p.driving = true; p.yaw = PI; p.pitch = -0.04; for (const c of i.carCols) [c.y0, c.y1] = [-10, -9]; for (const q of this.phys?.car || []) q.setEnabled(false);
    i.car.traverse((o) => { o.castShadow = false; }); this.shadow(); this.wasInside = this.wasInside || this.trunk.length + this.bag.length > 0; this.done('drive'); this.emit('engine', i.carPos); this.noise(26, i.carPos, null, null, 'car'); this.ui.toast('キュルル……ブオン！', 'noise');
    const who = this.people().filter((r) => r.awake)[0]; if (who) this.later(0.9, () => { if (!this.over) who.say('えっ、うちの車！？ ちょっと！'); }); this.driveStep(0);
  },
  driveStep(dt) {
    const D = this.driving, p = this.player, i = this.info, S = SEAT[i.carKind] || SEAT.wagon; D.t += dt; const go = D.t - 1.5;
    if (go > 0) {
      D.v = Math.min(D.h ? 6.5 : 4.2, D.v + dt * 3.2); const turn = D.z > 7.9 && Math.abs(D.h) < PI / 2 ? D.v / 3.4 * dt : 0; D.h += D.side * Math.min(turn, PI / 2 - Math.abs(D.h)); D.x += Math.sin(D.h) * D.v * dt; D.z += Math.cos(D.h) * D.v * dt; if (Math.abs(D.h) > 1.5) D.z += (11.4 - D.z) * Math.min(1, dt * 1.5);
      if (i.carWheel) i.carWheel.rotation.z = (i.carWheel.userData.z ??= i.carWheel.rotation.z) - D.side * (turn ? 1.5 : 0) * Math.min(1, go);
    }
    const shake = (go > 0 ? 0.0025 : 0.005) * Math.sin(D.t * 61); i.car.position.set(D.x, shake, D.z); i.car.rotation.y = D.h; const s = Math.sin(D.h), c = Math.cos(D.h); p.x = D.x + S[0] * c + S[2] * s; p.z = D.z - S[0] * s + S[2] * c; p.y = 0; p.height = S[1] + 0.1; p.eye = S[1] + shake; p.surface = 'road'; p.bob = 0;
    if (dt) { const turned = D.h - (D.hw || 0); p.yaw += turned; } D.hw = D.h; const base = D.h + PI, off = Math.atan2(Math.sin(p.yaw - base), Math.cos(p.yaw - base)); p.yaw = base + clamp(off, -1.5, 1.5);
    if (D.t > 1.5 && (D.hum = (D.hum || 0) - dt) <= 0) { D.hum = 0.9; this.sound.play('motor', { gain: 0.5, pan: 0, muffle: false }, D.v); }
    if (i.carWheel) { i.car.updateMatrixWorld(); this.grips = [1, -1].map((k) => { const a = i.carWheel.rotation.z - (i.carWheel.userData.z || 0), q = 0.25; i.carWheel.updateMatrixWorld(); return i.carWheel.localToWorld(V(-k * 0.178 * Math.cos(q), 0.178 * Math.sin(q), -0.015).applyAxisAngle(V(0, 0, 1), -a * 0.75)); }); }
    if (go > 0 && Math.abs(D.x - i.carPos.x) > 9) this.driveHome();
  },
  driveHome() {
    if (this.over) return; const v = this.info.carValue || 250000, name = this.info.carKind === 'truck' ? '軽トラック' : '乗用車'; for (const q of this.trunk) { this.bag.push(q); this.loot += q.value; } this.trunk = []; this.bag.push({ name, value: v, weight: 0, shape: this.info.car, src: null }); this.loot += v; this.wasInside = true; this.over = true; this.sound.play('take'); this.finish(true, `${this.carName()}で脱出成功`);
  },

  // ---------- 自転車 ----------
  ride(b) {
    const p = this.player; if (p.held || p.box || p.riding) return; const q = b.body.rotation(), yaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x)); const t = b.body.translation();
    if (!b.copy) { b.copy = this.world.copyMover(b.rec); this.scene.add(b.copy); } b.copy.visible = true; this.phys.remove(b); p.riding = b; p.crouch = false; p.x = t.x; p.z = t.z; p.y = 0; p.yaw = yaw + PI; b.speed = 0; this.done('ride', '自転車に乗った。道路に出れば、そのまま帰れる'); this.noise(4, null, 'keys'); this.rideView(0);
  },
  // 乗っているあいだの動き。前へこぐほど速く、曲がるときは少し傾く
  rideStep(dt, input) {
    const p = this.player, b = p.riding, W = this.world, k = 1 - 0.4 * this.load(), want = input.move.y > 0.05 ? (input.run ? 5.6 : 4.2) * k * input.move.y : input.move.y < -0.05 ? -0.9 : 0; b.speed += clamp(want - b.speed, -dt * 5, dt * 3); p.yaw -= input.move.x * dt * 1.7;
    p.moving = Math.abs(b.speed) > 0.1; p.run = false; p.eye += (1.52 - p.eye) * Math.min(1, dt * 8); p.height = 1.65; const dx = -Math.sin(p.yaw) * b.speed * dt, dz = -Math.cos(p.yaw) * b.speed * dt, ok = (x, z) => this.fits(x, z) && !this.inside({ x, z, y: 0.1 }) && W.ground(x, z, 0.2).h < 0.2, nose = Math.sign(b.speed || 1) * 0.55, clear = (x, z) => ok(x, z) && !W.blocked(x - Math.sin(p.yaw) * nose, z - Math.cos(p.yaw) * nose, 0.12, 0.8, 0.16);
    const ox = p.x, oz = p.z; if (clear(p.x + dx, p.z)) p.x += dx; if (clear(p.x, p.z + dz)) p.z += dz; const moved = Math.hypot(p.x - ox, p.z - oz); if (moved < Math.abs(b.speed) * dt * 0.4 && Math.abs(b.speed) > 1.6) { this.noise(6, null, 'clang'); b.speed = 0; } else if (moved < Math.abs(b.speed) * dt * 0.4) b.speed *= 0.5;
    p.y = Math.max(0, W.ground(p.x, p.z, 0.2).h); p.surface = W.ground(p.x, p.z, 0.2).kind || 'road'; p.stride += moved; p.bob = 0; if (p.stride > 1.3) { p.stride = 0; this.noise(p.surface === 'gravel' ? 6.5 : 2.6, null, 'chain'); } b.lean = (b.lean || 0) + (clamp(-input.move.x * b.speed * 0.04, -0.16, 0.16) - (b.lean || 0)) * Math.min(1, dt * 5); this.rideView(dt);
  },
  rideView() { const p = this.player, b = p.riding; if (!b) return; const f = 0.5, c = b.copy; c.position.set(p.x - Math.sin(p.yaw) * f, p.y + 0.002, p.z - Math.cos(p.yaw) * f); c.rotation.set(0, p.yaw + PI, b.lean || 0, 'YXZ'); c.updateMatrixWorld(); const mid = b.rec.box.getCenter(V(0, 0, 0)); const g = (s) => c.localToWorld(V(s * 0.266, 1.035, 0.06 - (mid.z - this.bikeZ(b)))); this.grips = [g(1), g(-1)]; },
  // 組み立てたときの原点(前後の輪のまん中)
  bikeZ(b) { return b.rec.box.min.z + 0.88; },
  getOff() {
    const p = this.player, b = p.riding; if (!b) return; p.riding = null; this.grips = null; b.copy.visible = false; const h = (b.rec.box.max.y - b.rec.box.min.y) / 2; this.phys.launch(b, { x: b.copy.position.x, y: p.y + h + 0.01, z: b.copy.position.z }, { x: 0, y: 0, z: 0 }, 0); b.body.setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.yaw + PI, 0)), true); b.thrown = 0; b.cool = 0.4;  const s = [1, -1].map((k) => [p.x + Math.cos(p.yaw) * 0.55 * k, p.z - Math.sin(p.yaw) * 0.55 * k]).find(([x, z]) => !this.world.blocked(x, z, p.y, 1.6, 0.23)); if (s) [p.x, p.z] = s; this.ui.toast('自転車をおりた');
  },
  // 帰るときに、乗っている自転車も数える
  rideHome() { const b = this.player.riding; if (!b) return; this.bag.push({ name: b.name, value: 12000, weight: 0, shape: b.rec, src: null }); this.loot += 12000; this.count('rode'); },

  trickTarget() {
    const p = this.player; if (p.driving) return { type: 'none' }; if (p.riding) return p.z > 9.35 && (this.wasInside || this.bag.length) ? { type: 'escape', label: '自転車で帰る（脱出）', short: '帰る', sub: '' } : { type: 'getoff', label: '自転車をおりる', short: 'おりる', sub: '前でこぐ、左右で曲がる' }; return null;
  },
};
ACTS.left = { short: '拾う', label: (G, a) => `${a.name}を盗る`, sub: (G, a) => `${yen(a.value)}、${a.weight}kg`, run: (G, a) => { if (G.take(a.name, a.value, a.weight, null, a.shape)) a.gone = true; } };
