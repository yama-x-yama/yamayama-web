// 途中で起きる出来事。計画は家のシードで決まる
import { callPhone, openFront } from './actions.js';
import { floorOf } from './util.js';
import { Passer } from './npc.js';

export const EVENTS = {
  // 宅配便
  delivery(G) { const f = G.info.front; G.emit('chime', { x: f.x, y: 1.6, z: f.z - 0.3 }); G.ui.toast('ピンポーン（宅配便だ）', 'warn'); const w = G.helper('genkan'); if (w) G.later(1.5, () => w.errand('genkan', { say: 'はーい！', speed: 1.2, stay: 6, at: () => openFront(G, w, 'ごくろうさまでーす') })); },
  // 回覧板:お隣さんが門から玄関まで歩いてくる
  circular(G) {
    G.ui.toast('お隣さんが回覧板を持って歩いてくる……', 'warn'); const v = G.visitor || (G.visitor = new Passer(G, 'neighbor'));
    v.visit(() => { const f = G.info.front; G.emit('chime', { x: f.x, y: 1.6, z: f.z - 0.3 }); G.say(v, '回覧板でーす'); const w = G.helper('genkan'); if (w) w.errand('genkan', { say: 'はーい', speed: 1.3, stay: 7, at: () => openFront(G, w, 'あら、いつもすみません') }); else G.later(5, () => { G.say(v, 'お留守ね。ポストに入れとこ'); G.circular = true; }); });
  },
  // 急な雨:音がまぎれる。洗濯物を取り込みに来て、窓の鍵を閉め忘れることがある
  rain(G) {
    G.rain = 75; G.ui.toast('急に雨が降ってきた（足音がまぎれる）', 'warn'); const w = G.helper('veranda');
    if (w && !G.laundryIn) G.later(3, () => w.errand('veranda', { say: 'たいへん、洗濯物！', speed: 1.4, stay: 8, at: () => { G.laundryIn = true; G.info.laundry.mesh.visible = false; G.shadow(); const e = G.info.entries.filter((q) => q.door && q.door.glass && (q.floor || 0) === G.info.laundry.floor && !q.door.locked === false).sort((a, b) => Math.hypot(a.pos[0] - w.x, a.pos[1] - w.z) - Math.hypot(b.pos[0] - w.x, b.pos[1] - w.z))[0]; if (e && G.rng.chance(0.7)) { e.door.locked = false; e.open = true; } } }));
  },
  // 外を通る大きな音
  cover(G) { const night = G.tod === 'night'; G.cover = 15; G.coverKind = night ? 'train' : 'imo'; G.ui.toast(night ? '遠くを貨物列車が通る（今なら音がまぎれる）' : '石焼き芋の車が来た（今なら音がまぎれる）', 'get'); },
  // 電話
  call(G) { if (G.info.phone.gone) return; callPhone(G); G.ui.toast('家の電話が鳴っている', 'warn'); },
  // 戸締まり:開いている入口を1つ閉めてしまう
  lockup(G) {
    const w = G.helper('genkan'), open = G.info.entries.filter((e) => e.door && !e.door.locked && !e.floor && e.door.open < 0.1); if (!w || open.length < 1 || G.info.entries.filter((e) => e.open && !e.floor).length < 2) return;
    const e = G.rng.pick(open), [x0, x1, z0, z1] = G.info.fp, x = Math.min(x1 - 0.6, Math.max(x0 + 0.6, e.pos[0])), z = Math.min(z1 - 0.6, Math.max(z0 + 0.6, e.pos[1]));
    w.errand({ floor: 0, x, z, face: e.pos }, { say: '戸締まり、戸締まり……', stay: 3, at: () => { if (e.door.open < 0.1) { e.door.locked = true; e.open = false; G.emit('unlock', e.door.pos); G.ui.toast('どこかの鍵を閉める音がした'); } } });
  },
  // 買い物に出かけて、しばらくして戻る
  outing(G) { const w = G.people().find((r) => r.free && r.type === 'mother'); if (!w) return; w.errand('genkan', { say: 'ちょっと買い物行ってくるね', stay: 3, at: () => { const d = G.info.front.door; d.anim = { to: 1, speed: 2 }; G.emit('door', d.pos); G.later(1.4, () => { if (G.over) return; G.remove(w); d.anim = { to: 0, speed: 2 }; d.leftOpen = false; d.locked = true; d.entry.open = false; G.ui.toast('誰かが出かけたようだ', 'get'); G.later(G.rng.range(60, 100), () => G.arrival('mother')); }); } }); },
  // 夜中に起きてくる
  wakeup(G) { const s = G.people().filter((q) => q.state === 'sleep'); if (!s.length) return; const w = G.rng.pick(s), wc = w.floor && G.info.stations.wc2 ? 'wc2' : 'wc'; w.wake(); const snack = G.rng.chance(0.4); w.say(snack ? 'お腹すいた……' : G.rng.pick(['……トイレ', '喉かわいた……'])); w.gotoStation(snack ? 'kitchen' : wc, w.speed * 0.8); },
};

export function plan(G, r) {
  const t = G.tod, add = (p, lo, hi, name) => { const go = r.chance(p), at = r.range(lo, hi); if (go) G.later(at, () => { if (!G.over && !G.busted) { G.fired.push(name); EVENTS[name](G); } }); };
  if (t === 'day') { add(0.4, 35, 110, 'delivery'); add(0.35, 45, 130, 'circular'); add(0.35, 30, 120, 'rain'); add(0.3, 50, 120, 'cover'); add(0.25, 40, 140, 'call'); add(0.3, 40, 90, 'outing'); } else if (t === 'evening') { add(0.3, 40, 120, 'circular'); add(0.35, 40, 130, 'rain'); add(0.4, 30, 110, 'cover'); add(0.3, 40, 120, 'call'); add(0.35, 60, 140, 'lockup'); } else { add(1, 30, 70, 'wakeup'); add(1, 120, 200, 'wakeup'); add(0.45, 40, 130, 'cover'); add(0.2, 40, 120, 'rain'); }
}
export { floorOf };
