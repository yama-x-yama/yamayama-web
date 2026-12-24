// 体の動き:ジャンプ、よじ登り、着地、物を持つ・投げる・起こす。Game に混ぜて使う
import { clamp, segBox, F1, F2 } from './util.js';

const WORDS = { bike: ['ガシャーン！', 'ガチャッ'], metal: ['ガシャン！', 'カチャッ'], wood: ['ガタンッ！', 'ガタッ'], plastic: ['ゴロゴロッ！', 'コロン'], can: ['カラカラッ！', 'カラン'], paper: ['ドサッ！', 'トサッ'], pot: ['ゴトンッ！', 'ゴトッ'], glass: ['ゴトンッ！', 'コトッ'], stone: ['ドスンッ！', 'ゴトッ'], toy: ['ピヨッ！', 'ピヨ'], bag: ['ガサガサッ！', 'ガサッ'], stuff: ['ガタンッ！', 'コトッ'], soft: ['ボフッ', 'ポフ'] };
export const body = {
  // 頭上の高さ。階段の吹き抜けは空いている
  headroom(p) {
    const st = this.info.stairs, fl = p.y > 2.3, up = this.inside(p) && !(st && Math.abs(p.x - st.x) < st.w / 2 + 0.1 && p.z > st.z1 - 0.1 && p.z < st.z0 + 0.1) ? (fl ? F2 + 2.4 : F1 + 2.4) : 99;
    return Math.min(up, this.world.headroom(p.x, p.z, p.y));
  },
  jump() {
    const p = this.player;
    if (this.over || p.hidden || p.climbing || p.air || p.box || p.stun > 0) return;
    const l = !(p.held?.mass > 6) && this.ledge();
    if (l) { this.mantle(l); return; }
    if (p.held?.mass > 6) { this.ui.toast('重くて跳べない', 'noise'); return; }
    p.crouch = false; p.air = true; p.from = p.y; p.vy = 3.75 * (1 - 0.38 * this.load()); this.count('jump'); this.noise(1.3, null, 'jump');
  },
  // 目の前にある、手をかけて上がれる高さの物
  ledge() {
    const p = this.player, W = this.world, sx = -Math.sin(p.yaw), sz = -Math.cos(p.yaw); let best = null;
    for (const d of [0.32, 0.45, 0.6, 0.74]) {
      const x = p.x + sx * d, z = p.z + sz * d;
      for (const c of W.colliders) {
        if (c.door || c.pane || c.dyn || (c.wall && !c.fence)) continue;
        const top = c.top ?? c.y1, up = top - p.y; if (up < 0.47 || up > 1.5 || x < c.x0 - 0.02 || x > c.x1 + 0.02 || z < c.z0 - 0.02 || z > c.z1 + 0.02) continue;
        const tx = clamp(x + sx * 0.16, c.x0 + Math.min(0.1, (c.x1 - c.x0) / 2), c.x1 - Math.min(0.1, (c.x1 - c.x0) / 2)), tz = clamp(z + sz * 0.16, c.z0 + Math.min(0.1, (c.z1 - c.z0) / 2), c.z1 - Math.min(0.1, (c.z1 - c.z0) / 2));
        const q = { x: tx, z: tz, y: top }, a = { x: p.x, y: top + 0.25, z: p.z }, e = { x: tx, y: top + 0.25, z: tz };
        if (this.headroom(q) - top < 0.85 || W.blocked(tx, tz, top, 0.8, 0.13, 0.04, true)) continue;
        if (W.colliders.some((k) => k !== c && !k.dyn && !(k.door && k.door.open > 0.72) && segBox(a.x, a.y, a.z, e.x, e.y, e.z, k))) continue;
        if (!best || top > best.top) best = { top, x: tx, z: tz, c };
      }
      if (best) return best;
    }
    return null;
  },
  mantle(l) {
    const p = this.player, up = l.top - p.y, k = 1 + this.load() * 0.8;
    p.crouch = false; p.climbing = { t: 0, dur: (0.42 + up * 0.36) * k, path: [[p.x, p.y, p.z], [p.x + (l.x - p.x) * 0.25, l.top - 0.22, p.z + (l.z - p.z) * 0.25], [l.x, l.top, l.z]], mantle: true, on: l.c };
    this.count('mantle'); this.noise(1.8 + up * 1.3 + this.load() * 2, null, 'mantle');
  },
  // 空中
  fall(dt, roof) {
    const p = this.player, W = this.world;
    if (!p.air) return;
    p.vy -= 11.5 * dt; let y = p.y + p.vy * dt;
    if (p.vy > 0 && y + p.height > roof - 0.03) { y = Math.max(p.y, roof - 0.03 - p.height); p.vy = 0; this.noise(4.5, null, 'thud'); this.ui.toast('ゴツン！', 'noise'); }
    const g = W.stand(p.x, p.z, p.y, 0.12, !!this.phys);
    if (p.vy <= 0 && y <= g.h) { p.y = g.h; p.air = false; const v = -p.vy; p.vy = 0; p.surface = g.kind; this.landed(g.on, v); return; }
    p.y = y;
  },
  landed(on, v) {
    const p = this.player, k = { tatami: 0.7, carpet: 0.6, grass: 0.7, gravel: 1.7, stairs: 1.3, furniture: 1.05 }[p.surface] || 1, hard = v > 5.4;
    p.dip = Math.min(0.32, v * 0.035); p.stride = 0; if (on?.fence) { p.surface = 'wall'; this.count('fence'); } else if (on) p.surface = 'furniture';
    this.noise(Math.min(11, v * 0.95 * k * (p.shoes ? 1 : 0.75) * (1 + this.load() * 0.6)), null, hard ? 'thud' : 'land', p.surface);
    if (hard) { p.stun = Math.min(1.6, (v - 4.4) * 0.38); this.ui.toast(v > 7 ? 'ドスンッ！　足がしびれた' : 'ドスン！', 'noise'); if (v > 7) this.count('dive'); }
  },

  // ---------- 持つ・置く・投げる ----------
  grab(b) {
    const p = this.player; if (p.held || !this.phys) return;
    this.potKey(b); this.phys.grab(b); p.held = b; this.sound.play('take'); this.noise(b.rec.loot ? 2 : 0.8, null, 'quiet');
    if (b.rec.loot) this.ui.toast(`${b.name}を担いだ。道路まで運べば${b.rec.loot.value.toLocaleString('ja-JP')}円`, 'big');
  },
  putDown() {
    const p = this.player, b = p.held; if (!b) return; const s = Math.sin(p.yaw), c = Math.cos(p.yaw), W = this.world, h = b.box.max.y - b.box.min.y;
    // 目の前の台か床に、そっと置く
    let x = p.x - s * 0.55, z = p.z - c * 0.55; if (!W.los({ x: p.x, y: p.y + 0.9, z: p.z }, { x, y: p.y + 0.9, z })) { x = p.x - s * 0.2; z = p.z - c * 0.2; }
    const g = W.stand(x, z, p.y + 0.9, 0.25, false), off = b.body.translation().y - b.box.min.y; this.phys.release(null); p.held = null;
    b.body.setTranslation({ x, y: Math.min(g.h, p.y + 1.1) + off + 0.012, z }, true); b.by = 'player'; b.cool = 0.4; this.noise(b.kind === 'soft' ? 0.6 : 1 + Math.min(3, b.mass * 0.25), null, 'quiet');
  },
  throwHeld() {
    const p = this.player, b = p.held; if (!b || this.over || p.hidden) return;
    const k = clamp(7.4 - b.mass * 0.55, 1.6, 7.4), cp = Math.cos(p.pitch), s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    this.phys.release({ x: -s * cp * k, y: Math.sin(p.pitch) * k + 1.5, z: -c * cp * k }, 5); b.by = 'player'; p.held = null; this.threw = { x: p.x, y: p.y, z: p.z }; this.count('toss'); this.sound.play('throw'); this.noise(0.8);
  },
  raise(b) { const B = b.body, t = B.translation(), h = b.home.y; B.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); B.setTranslation({ x: t.x, y: h, z: t.z }, true); B.setLinvel({ x: 0, y: 0, z: 0 }, true); B.setAngvel({ x: 0, y: 0, z: 0 }, true); B.sleep(); b.v = [0, 0, 0]; b.wv = 0; b.cool = 0.5; b.dirty = true; b.awake = true; this.noise(2.4, null, 'k_metal'); this.done('raise', `${b.name}を起こした`); },

  // ---------- 物理からの知らせ ----------
  knocked(b, r) {
    if (b.kind === 'bike' && r > 4) { b.fell = true; this.count('bike'); if (this.phys.bodies.filter((q) => q.fell).length > 1) this.count('domino'); }
    if (r > 2.4 && this.time - (this.knockT || -9) > 0.55) { this.knockT = this.time; const w = WORDS[b.kind] || WORDS.stuff; this.ui.toast(w[r > 5 ? 0 : 1], 'noise'); }
  },
  smashed(b, t) {
    this.potKey(b); if (b.item) { b.item.taken = true; this.scene.remove(b.item.mesh); }
    this.count('smash'); this.ui.toast('ガシャーン！！', 'noise'); this.ui.toast(b.item ? `${b.name}が割れた。${b.item.value.toLocaleString('ja-JP')}円が粉々に……` : `${b.name}が割れた！`, 'warn');
  },
  // 鉢の下に合鍵があれば出てくる
  potKey(b) {
    if (b.kind !== 'pot') return; const a = this.info.acts.find((q) => q.kind === 'pot' && !q.empty && Math.hypot(q.pos.x - b.home.x, q.pos.z - b.home.z) < 0.4); if (!a) return; a.empty = true;
    const k = this.info.key; if (k.at === a && !k.found) { k.found = true; this.sound.play('keys'); this.ui.toast('鉢の下から合鍵が出てきた！', 'big'); this.count('potKey'); }
  },
  // 投げた物が人に当たった
  bonk(r, b) {
    if (r.type === 'cat') { r.say?.(''); this.emit('meow', r); return; }
    this.count('bonk'); this.say(r, b.kind === 'soft' ? 'わっ、なに！？' : 'いたっ！'); r.doze = 0; if (r.state === 'sleep') { if (b.kind === 'soft') return; r.wake(); }
    const f = this.threw || this.player; r.alert = 1; r.investigate(f.x, f.y > 2.3 ? 1 : 0, f.z); this.investigations++;
  },
};
