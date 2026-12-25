// 見つかってから逃げ切るまで。Game に混ぜて使う
// 姿を見られる、隠れ場所を開けられる、外から見られる、窓が割れる → 通報され、this.alarm(秒)が減り始める。0になる前に道路へ出て帰れば成功
import { clamp } from './util.js';
import { buildBody } from './npc.js';

const WHY = { found: '隠れているところを見つかった！', passer: '外から見られていた！', seen: '姿を見られた！' };

export const flee = {
  // reason: seen / found / passer / police
  caught(reason, who) {
    if (this.over) return;
    if (reason === 'police' || (who.type === 'passer' && this.tod === 'night')) this.arrest(who); else if (!this.busted) this.report(reason, who);
  },
  // 通報される:一瞬、見つけた人と目が合う。そのあとは動ける
  report(reason, who) {
    const p = this.player, text = reason === 'seen' && p.box ? '段ボールごと見つかった！' : WHY[reason], late = this.kit.has('omamori') ? 20 : 0;
    this.act = null; this.hold = null; if (this.pad) this.closePad(); if (p.hidden) this.unhide();
    this.busted = { reason, who, text, t: this.time }; this.alarm = Math.min(this.alarm > 0 ? this.alarm : 1e9, this.ease.police + late); this.count('busted');
    this.sound.play('scream', { gain: 0.9, pan: this.spatial({ x: who.x, y: who.y || 0, z: who.z }).pan, muffle: false });
    for (const t of this.tasks) t.gone = true; // 通報されたら、お題の上乗せはなし
    this.ui.wipe(); this.ui.toast(text, 'warn'); this.ui.flash(true); this.ui.subtitle(`${who.name}「きゃあっ！ 泥棒！！」`, 2.2);
    this.lookAt = { x: who.x, y: (who.y || 0) + 1.35, z: who.z }; this.stare = 0.75;
    this.later(0.6, () => { if (this.shoot) this.photo = this.shoot(); }); // 貼り紙に載せる1枚
    this.later(1.5, () => { this.ui.flash(false); this.ui.subtitle(`${who.name}「もしもし、警察ですか！？」`, 2.6); this.ui.toast('警察が来る前に、道路へ逃げて「帰る」！', 'big'); });
    for (const r of this.residents) if (r.person && !r.gone) r.panic(r === who);
  },
  // 警察に捕まる:ここで終わり
  arrest(who) {
    this.over = true; this.act = null; if (this.pad) this.closePad(); if (this.player.held) this.putDown();
    const p = this.player, text = this.busted ? '警察が来てしまった！' : who.type === 'passer' ? '見回りの警察官に見つかった！' : '窓を割った音で通報された！', cop = who.type === 'passer' ? who : this.officer(who);
    if (p.hidden) p.back = null;
    this.sound.play('siren', { gain: 0.9, pan: 0, muffle: false }); this.ui.subtitle('警察官「そこまでだ！ 動くな！」', 3); this.ui.wipe(); this.ui.toast(text, 'warn'); this.ui.flash(true);
    this.lookAt = { x: cop.x, y: (cop.y || 0) + 1.4, z: cop.z };
    setTimeout(() => { if (!this.disposed && this.shoot && !this.photo) this.photo = this.shoot(); }, 620);
    setTimeout(() => { if (!this.disposed) this.ui.subtitle(`警察官「${this.busted ? '風呂敷の中を見せなさい' : who.type === 'passer' ? 'そこで何をしている' : '窓を割ったのはきみだな'}」`, 3); }, 1200);
    setTimeout(() => { if (!this.disposed) this.finish(false, text); }, 3400);
  },
  // 警察官を、目の前の空いた所に立たせる。空いていなければ門の前
  officer(at) {
    const p = this.player, out = { x: at.x, y: at.y || 0, z: at.z }, eye = { x: p.x, y: p.y + p.eye, z: p.z };
    if (!p.climbing && !p.air) for (const d of [1.7, 1.35]) for (const a of [0, 0.4, -0.4, 0.9, -0.9, 1.6, -1.6, 2.4, -2.4, 3.1]) {
      const x = p.x - Math.sin(p.yaw + a) * d, z = p.z - Math.cos(p.yaw + a) * d, y = this.world.ground(x, z, p.y).h;
      if (Math.abs(y - p.y) > 0.2 || this.world.blocked(x, z, y, 1.6, 0.24) || !this.world.los(eye, { x, y: y + 1.4, z })) continue;
      Object.assign(out, { x, y, z }); const b = buildBody('passer', true); b.root.position.set(x, y, z); b.root.rotation.y = Math.atan2(p.x - x, p.z - z); b.rig.arms[1].rotation.x = -1.45; this.scene.add(b.root); this.cop = b; return out;
    }
    return out;
  },
  // 目が合っているあいだは、向きも体も動かせない
  stareStep(dt, input) {
    if (!(this.stare > 0)) return input; this.stare -= dt; if (this.stare <= 0) this.lookAt = null;
    return { ...input, move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, run: false, breath: false };
  },
  updateAlarm(dt) {
    if (!(this.alarm > 0)) return; const was = this.alarm; this.alarm -= dt;
    if (this.alarm < 28 && Math.floor(this.alarm / 4.6) !== Math.floor(was / 4.6)) this.sound.play('siren', { gain: clamp(1 - this.alarm / 32, 0.08, 0.9), pan: Math.sin(this.alarm) * 0.6, muffle: this.inside(this.player) });
    if (was > 28 && this.alarm <= 28) this.ui.toast('サイレンが近づいてくる。急げ！', 'warn');
    if (this.alarm <= 0) { this.alarm = 0; this.caught('police', { name: '警察官', type: 'police', x: this.info.gate, y: 0, z: 10.4 }); }
  },
};
