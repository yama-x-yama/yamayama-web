// 体の動き:ジャンプ、よじ登り、着地、物を持つ・投げる・起こす。Game に混ぜて使う
import { clamp, segBox, F1, F2 } from './util.js';

const WORDS = { bike: ['ガシャーン！', 'ガチャッ'], metal: ['ガシャン！', 'カチャッ'], wood: ['ガタンッ！', 'ガタッ'], plastic: ['ゴロゴロッ！', 'コロン'], can: ['カラカラッ！', 'カラン'], paper: ['ドサッ！', 'トサッ'], pot: ['ゴトンッ！', 'ゴトッ'], glass: ['ゴトンッ！', 'コトッ'], stone: ['ドスンッ！', 'ゴトッ'], pebble: ['コツン！', 'コツ'], toy: ['ピヨッ！', 'ピヨ'], bag: ['ガサガサッ！', 'ガサッ'], stuff: ['ガタンッ！', 'コトッ'], soft: ['ボフッ', 'ポフ'] };
export const body = {
  // 頭上の高さ。階段の吹き抜けは空いている
  headroom(p) {
    const st = this.info.stairs, fl = p.y > 2.3 && this.info.roofY > 4, up = this.inside(p) && !(st && Math.abs(p.x - st.x) < st.w / 2 + 0.1 && p.z > st.z1 - 0.1 && p.z < st.z0 + 0.1) ? (fl ? F2 + 2.4 : F1 + 2.4) : 99;
    return Math.min(up, this.world.headroom(p.x, p.z, p.y));
  },
  // その位置へ体を動かしてよいか。もう触れている物からは、離れる向きにだけ動ける(中へは入れない)
  fits(x, z) {
    const p = this.player, W = this.world, low = p.crouch || p.low, bh = low ? Math.min(0.95, p.height) : 1.6, sh = p.air ? 0.1 : 0.46;
    if (Math.abs(x) > 13 || z > 12 || z < -8) return false;
    for (const { c, d } of W.bites(x, z, p.y, bh, 0.22, sh, !!this.phys)) if (d > Math.max(0, W.bite(c, p.x, p.z, 0.22)) + 1e-5) return false;
    const h = this.headroom({ x, y: p.y, z }) - p.y; return h > 0.62 || h >= this.headroom(p) - p.y;
  },
  // 触れてしまった物から押し出す。すき間に落ちかけたら、縁の上へ戻す
  unstick(dt) {
    const p = this.player, W = this.world, low = p.crouch || p.low, bh = low ? Math.min(0.95, p.height) : 1.6, sh = p.air ? 0.1 : 0.46, loose = !!this.phys;
    for (let n = 0; n < 4; n++) {
      const hit = W.bites(p.x, p.z, p.y, bh, 0.22, sh, loose).sort((a, b) => b.d - a.d)[0]; if (!hit) return;
      const { c, d } = hit, deep = d > 0.22, k = deep ? d : Math.min(d, Math.max(0.012, dt * 2.6)), cx = clamp(p.x, c.x0, c.x1), cz = clamp(p.z, c.z0, c.z1);
      const ways = deep ? [[c.x0 - p.x - 0.221, 0], [c.x1 - p.x + 0.221, 0], [0, c.z0 - p.z - 0.221], [0, c.z1 - p.z + 0.221]].sort((a, b) => Math.hypot(...a) - Math.hypot(...b)) : [[(p.x - cx) / Math.hypot(p.x - cx, p.z - cz) * k, (p.z - cz) / Math.hypot(p.x - cx, p.z - cz) * k]];
      const go = ways.find(([x, z]) => W.bites(p.x + x, p.z + z, p.y, bh, 0.22, sh, loose).every((q) => q.c === c ? q.d < d : q.d <= Math.max(0, W.bite(q.c, p.x, p.z, 0.22)) + 1e-4) && (!deep || W.los({ x: p.x, y: p.y + 0.9, z: p.z }, { x: p.x + x, y: p.y + 0.9, z: p.z + z }, null, true)));
      if (go) { p.x += go[0]; p.z += go[1]; if (!deep) return; continue; }
      const top = c.top ?? c.y1; if (c.wall && !c.fence || c.door || c.pane) return;
      if (top - p.y < 0.75 && this.headroom({ x: p.x, y: top, z: p.z }) - top > 0.62) { p.x = clamp(p.x, c.x0 + 0.03, Math.max(c.x0 + 0.03, c.x1 - 0.03)); p.z = clamp(p.z, c.z0 + 0.03, Math.max(c.z0 + 0.03, c.z1 - 0.03)); p.y = top; if (p.air) { p.air = false; p.vy = 0; } }
      return;
    }
  },
  onRoof() { this.count('roof'); if (!this.roofed) { this.roofed = true; this.ui.toast('屋根の上に出た', 'get'); } },
  jump() {
    const p = this.player;
    if (this.over || p.hidden || p.climbing || p.air || p.box || p.stun > 0 || p.riding || p.driving) return;
    const l = !(p.held?.mass > 6) && this.ledge();
    if (l) { this.mantle(l, this.input); return; }
    if (p.held?.mass > 6) { this.ui.toast('重くて跳べない', 'noise'); return; }
    p.crouch = false; p.air = true; p.from = p.y; p.vy = 3.75 * (1 - 0.38 * this.load()); this.count('jump'); this.noise(1.3, null, 'jump');
  },
  // 目の前にある、手をかけて上がれる高さの物
  ledge() {
    const p = this.player, W = this.world, sx = -Math.sin(p.yaw), sz = -Math.cos(p.yaw); let best = this.eave(sx, sz); if (best) return best;
    for (const d of [0.32, 0.45, 0.6, 0.74]) {
      const x = p.x + sx * d, z = p.z + sz * d;
      for (const c of W.colliders) {
        if (c.door || c.pane || c.dyn || (c.wall && !c.fence)) continue;
        const top = c.top ?? c.y1, up = top - p.y; if (up < 0.47 || up > 1.55 || x < c.x0 - 0.02 || x > c.x1 + 0.02 || z < c.z0 - 0.02 || z > c.z1 + 0.02) continue;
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
  // 屋根の軒先。ひさしの下にいるときは、外へ体を出してから上がる
  eave(sx, sz) {
    const p = this.player, W = this.world;
    for (const r of W.roofs) {
      const under = p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1; if (under && p.y > r.h(p.x, p.z) - 0.3) continue;
      const side = [[r.x0, 0, -1], [r.x1, 0, 1], [r.z0, 1, -1], [r.z1, 1, 1]].map(([v, ax, s]) => ({ v, ax, s, d: ((ax ? p.z : p.x) - v) * s })).filter((e) => (under ? e.d > -0.95 : e.d >= 0 && e.d < 0.75 && (e.ax ? sz : sx) * -e.s > 0.45)).sort((a, b) => Math.abs(a.d) - Math.abs(b.d));
      for (const e of side) {
        const x = e.ax ? clamp(p.x, r.x0 + 0.2, r.x1 - 0.2) : r.x0 === e.v ? e.v + 0.3 : e.v - 0.3, z = e.ax ? e.v - e.s * 0.3 : clamp(p.z, r.z0 + 0.2, r.z1 - 0.2), top = r.h(x, z), up = top - p.y; if (up < 0.3 || up > 1.62 || Math.abs(e.ax ? x - p.x : z - p.z) > 0.3) continue;
        const out = e.ax ? [x, e.v + e.s * 0.3] : [e.v + e.s * 0.3, z]; if (W.blocked(out[0], out[1], p.y, 1.7, 0.13, 0.5, true) || W.blocked(x, z, top, 1.2, 0.13, 0.1, true)) continue;
        return { top, x, z, c: { roof: true }, edge: e.ax ? [x, e.v] : [e.v, z], out };
      }
    }
    return null;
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
    p.dip = Math.min(0.32, v * 0.035); p.stride = 0; if (on?.roof) { p.surface = 'roof'; this.onRoof(); } else if (on?.fence) { p.surface = 'wall'; this.count('fence'); } else if (on) p.surface = 'furniture';
    this.noise(Math.min(11, v * 0.95 * k * (p.shoes ? 1 : 0.75) * (1 + this.load() * 0.6)), null, hard ? 'thud' : 'land', p.surface);
    if (v > 4.4) this.hands?.play('land', { dur: 0.45 + Math.min(0.4, v * 0.04) });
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
    const p = this.player, b = p.held; if (!b && p.stones > 0) { this.throwStone(); return; } if (!b || this.over || p.hidden) return;
    const k = clamp(8.2 - b.mass * 0.6, 1.6, 8), cp = Math.cos(p.pitch), s = Math.sin(p.yaw), c = Math.cos(p.yaw); this.hands?.play('throw', { t: 0.1 });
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
