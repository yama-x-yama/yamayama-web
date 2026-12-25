// できることの一覧(ACTIONS.md)。G.did に「やったこと」を残し、結果画面と投稿文で使う
import * as THREE from 'three';
import { clamp, floorOf, F1, F2 } from './util.js';
import { nameOf } from './npc.js';

// やったことの称号と一言。前にあるものほど優先して表示する
export const DEEDS = [
  ['fled', '逃げ足の速い泥棒', '通報されてから、警察が来る前に逃げ切った'], ['drive', 'ドライブ泥棒', '家の車に乗って帰った'], ['dig', 'トレジャーハンター', '「たからのちず」の宝を掘り出した'], ['safe', '金庫やぶらない人', '番号を見つけて金庫を開けた'], ['rode', 'ちゃりんこ泥棒', '自転車をこいで帰った'], ['heso', 'へそくり発見器', '隠してあったへそくりを見つけた'],
  ['tvs', 'テレビ泥棒', 'テレビを盗って帰った'], ['zero', 'がらくた収集家', '0円の物ばかり持ち帰った'], ['crow', 'カラスの好敵手', '屋根の上でカラスの宝物を見つけた'], ['mover', '引っ越し業者', '15点以上持ち帰った'], ['brush', '歯ブラシ泥棒', '家族の歯ブラシを持ち帰った'], ['bigLoot', '大物泥棒', '大物を担いで道路まで運んだ'], ['spice', '台所荒らし', '調味料を3つ以上盗った'], ['domino', '将棋倒し', '自転車をまとめて倒した'], ['smash', '器物損壊', '割れ物を割った'], ['dive', '飛び降り名人', '2階から飛び降りた'], ['bonk', 'ノーコン', '投げた物を住人に当てた'],
  ['putbackAll', '返却泥棒', '盗った物を全部もどして帰った'], ['forgotShoes', '裸足の逃亡者', '靴を置き忘れて帰った'], ['pudding', 'プリン泥棒', '名前入りのプリンを食べた'], ['pianica', '夜の音楽会', 'ピアニカを踏んだ'], ['tidy3', '家事代行', 'なぜか部屋を片づけた'],
  ['fooled', '家族の一員', '布団で寝ているふりが通じた'], ['pray', '信心深い泥棒', '仏壇に手を合わせた'], ['note', '礼儀正しい泥棒', '「おじゃましました」と書き置きした'], ['neko', '身代わりの術', '招き猫を身代わりに置いた'], ['box', '段ボールの人', '段ボールをかぶった'], ['catOk', 'ねこ語話者', 'ねこの鳴きまねでごまかした'], ['catNg', 'ニセねこ', 'ねこのいない家で鳴きまねをした'],
  ['wary', 'ピンポン連打魔', 'ピンポンを連打して怒られた'], ['dash', 'ピンポンダッシャー', 'ピンポンダッシュを決めた'], ['noTrace', '足跡なき訪問者', '痕跡を1つも残さなかった'], ['game', '遊びに来ただけ', '人の家でゲームをした'], ['shoesTidy', '靴をそろえる泥棒', '玄関の靴をそろえた'], ['breaker', '停電の犯人', 'ブレーカーを落とした'], ['bath', '風呂焚き係', 'お風呂を沸かした'],
  ['robot', 'ロボ使い', 'お掃除ロボットを走らせた'], ['phone', '無言電話', '固定電話を鳴らした'], ['alarm', '時限の男', '目覚ましをかけた'], ['stone', '小石の投手', '小石で気をそらした'], ['dogfood', '犬の友だち', '番犬におやつをあげた'], ['catfood', 'ねこの友だち', 'ねこにおやつをあげた'], ['tea', '麦茶どろぼう', '麦茶をいただいた'], ['kotatsu', 'こたつむり', 'こたつに潜った'], ['curtain', '足が見えてる人', 'カーテンの裏に立った'],
  ['tv', 'テレビっ子', '勝手にテレビをつけた'], ['flush', '音を立てる人', 'トイレを流した'], ['hose', '水やり係', '庭の水を出した'], ['dirty', '土足の侵入者', '土足で上がった'], ['potKey', '鉢の下の法則', '鉢の下から合鍵を見つけた'], ['fence', '塀の上の散歩', '塀の上に乗った'], ['roof', '屋根の上の散歩者', '屋根の上を歩いた'], ['window', 'ガラス代は払えない', '窓ガラスを割った'], ['crack', 'ピシッ', '窓にヒビを入れた'], ['toss', '物を投げる人', '家の物を投げた'], ['bike', '自転車とケンカ', '自転車を倒した'], ['raise', '律儀な泥棒', '倒れた自転車を起こした'], ['chime', 'お客さん', 'ピンポンを押した'],
];

const key = (G, a, none) => { const k = G.info.key; if (k.at === a && !k.found) { k.found = true; a.empty = true; G.sound.play('keys'); G.ui.toast('合鍵を見つけた！ 玄関が開けられる', 'big'); return true; } a.empty = true; if (none) G.ui.toast(none); return false; };
const family = (G) => G.family.filter((t) => t !== 'cat');

// 呼び鈴。家にいる人の様子で反応が変わる
export function ring(G, gate) {
  const f = G.info.front, rng = G.rng;
  G.done('chime'); G.emit('chime', { x: f.x, y: 1.6, z: f.z - 0.3 });
  if (gate && !G.onCam) { G.onCam = true; G.ui.toast('ピンポーン　（カメラに映ったかも……）', 'warn'); } else G.ui.toast('ピンポーン');
  G.rings = (G.rings || []).filter((t) => G.time - t < 18); G.rings.push(G.time);
  const n = G.rings.length, home = G.people(), up = home.filter((r) => r.awake);
  if (!home.length) { G.reaction = 'absent'; G.later(2, () => G.ui.toast(n > 2 ? '何度押しても出ない。留守だ' : '……反応がない。留守かもしれない')); return; }
  if (n >= 4) { // 連打すると怒って出てくる
    if (G.reaction === 'wary') return;
    G.reaction = 'wary'; G.wary = true; G.done('wary'); const who = up[0] || home[0]; G.passer.wait = Math.min(G.passer.wait, 8);
    G.later(0.8, () => { for (const r of home) if (r.awake) r.alert = Math.max(r.alert, 0.7); who.errand('genkan', { say: 'さっきから何なの！ 警察呼ぶわよ！', speed: 1.5, stay: 8, at: () => openFront(G, who) }); G.ui.toast('家の人が警戒しはじめた', 'warn'); });
    return;
  }
  if (!up.length) {
    G.reaction = 'asleep'; let woke = false;
    for (const r of home) { r.alert += 0.5; if (!woke && r.alert > 1.25) { woke = true; G.later(1, () => r.errand('genkan', { say: 'こんな時間に誰……？', speed: 0.8, stay: 7, at: () => openFront(G, r) })); } }
    if (!woke) G.later(2, () => G.ui.toast('……寝ているのか、出てこない'));
    return;
  }
  if (up.some((r) => r.answering)) return;
  const who = up.filter((r) => r.free)[0]; if (!who) { G.reaction = 'busy'; return; }
  who.answering = true; G.reaction = 'answer';
  G.later(1.1, () => who.errand('genkan', { say: rng.pick(['はーい！', 'はいはーい', 'はーい、今出まーす']), speed: 1.2, stay: 7, at: () => openFront(G, who) }));
}
// 玄関を開けて外を見る。誰もいなければピンポンダッシュ成立
export function openFront(G, who, visitor) {
  const d = G.info.front.door, p = G.player; who.faceTo(G.info.front.x, G.info.front.z + 2); d.anim = { to: 1, speed: 1.8 }; d.leftOpen = false; G.emit('door', d.pos, who);
  G.later(visitor ? 1.2 : 2.6, () => { if (G.over || who.state === 'notice') return; if (visitor) { who.say(visitor); return; } who.say(G.did.has('dash') ? 'またイタズラ……？' : '……あれ？ 誰もいない'); if (!G.inside(p) || p.hidden || G.did.has('chime')) G.done('dash', 'ピンポンダッシュ成功'); });
  G.later(5.6, () => { who.answering = false; if (G.over) return; if (Math.hypot(d.pos.x - p.x, d.pos.z - p.z) > 0.7) d.anim = { to: 0, speed: 1.8 }; d.leftOpen = false; d.locked = !G.rng.chance(0.4); d.entry.open = !d.locked; });
}
export function callPhone(G) {
  if (G.info.phone.gone) return; const st = G.info.phone.pos, pos = { x: st.x, y: st.y, z: st.z }; let n = 0; G.phoneOn = true;
  const bell = () => { if (!G.phoneOn || G.over) return; G.emit('ring', pos); if (n === 1 || n === 4) G.noise(6, pos, null, null, 'ring'); if (++n < 7) G.later(1.9, bell); else G.phoneOn = false; };
  bell();
  G.later(1.6, () => { const who = G.helper('phone'); if (!who || !G.phoneOn) return; who.errand('phone', { say: 'はいはい、電話ね', speed: 1.25, stay: 9, at: () => { G.phoneOn = false; who.say('もしもし？ ……もしもーし？'); } }); });
}
export function setTv(G, on) { G.tvOn = on; G.sound.play('click'); }

const say = (G, t, k) => G.ui.toast(t, k);
export const ACTS = {
  // ---------- 玄関・外 ----------
  chime: { short: '押す', label: (G, a) => (a.gate ? 'インターホンを押す' : 'ピンポンを押す'), sub: () => '連打は怒られる', run: (G, a) => ring(G, a.gate) },
  nameplate: { short: '見る', label: () => '表札を見る', run: (G) => { G.done('nameplate'); const n = family(G).length; say(G, `表札「${G.info.surname}」。${n}人家族らしい${G.hasCat ? '。ねこのシールも貼ってある' : ''}`); } },
  post: { short: 'のぞく', hold: 0.8, label: () => 'ポストをのぞく', can: (G, a) => !a.empty || G.circular, run: (G, a) => {
    G.done('post'); if (G.circular) { G.circular = false; say(G, '回覧板「最近、空き巣が増えています。戸締まりを」'); a.empty = true; return; }
    if (!key(G, a)) say(G, G.people().length ? '今日の夕刊だけ。家に誰かいそうだ' : 'チラシがたまっている。留守のようだ'); } },
  pot: { short: '持ち上げる', hold: 0.8, label: () => '植木鉢を持ち上げる', can: (G, a) => !a.empty, run: (G, a) => { G.done('pot'); key(G, a, G.rng.pick(['ダンゴムシがいた。丸くなった', '土だけだった', 'なめくじ……見なかったことにしよう'])); } },
  mat: { short: 'めくる', hold: 0.8, label: () => '玄関マットをめくる', can: (G, a) => !a.empty, run: (G, a) => { G.done('pot'); key(G, a, '砂ぼこりだけだった'); } },
  acback: { short: 'のぞく', hold: 0.8, label: () => '室外機の裏を見る', can: (G, a) => !a.empty, run: (G, a) => { key(G, a, '落ち葉がたまっていた'); } },
  pebble: { short: '拾う', label: () => '石の下を見る（小石も拾う）', can: (G, a) => !a.empty || (G.player.stones < 3 && !G.phys), run: (G, a) => { if (!a.empty) key(G, a); a.empty = true; const n = G.gather(a.pos); G.sound.play('take'); say(G, n ? `小石を${n}つ拾った（何もない所で押すか、Qで投げる）` : '石の下を見た'); } },
  laundry: { short: '見る', label: () => '洗濯物を見る', can: (G) => !G.laundryIn, run: (G) => { G.done('laundry'); const w = { father: '大きなワイシャツ', mother: 'エプロン', child: '体操服', gran: '割烹着' }; say(G, `${family(G).map((t) => w[t]).filter(Boolean).join('、')}が干してある`); } },
  bell: { short: '鳴らす', label: () => '自転車のベルを鳴らす', run: (G, a) => { G.done('bell'); if (!a.empty) key(G, a); G.sound.play('bell'); G.noise(8, a.pos); G.passer.wait = Math.min(G.passer.wait, 12); say(G, 'チリンチリン！', 'noise'); } },
  shed: { short: '開ける', hold: 1.1, label: () => '物置を開ける', can: (G, a) => !a.done, run: (G, a) => { a.done = true; G.done('shed'); const p = G.player; key(G, a); G.noise(3, a.pos, 'door'); const [k, t] = G.rng.pick([['gloves', '軍手があった（引き出しを探る音が小さくなる）'], ['ladder', '脚立があった（よじ登るのが速く静かになる）'], ['boots', '長靴があった（砂利の音が小さくなる）']]); p[k] = true; say(G, t, 'get'); } },
  car: { short: 'のぞく', hold: 1.0, label: () => '車の中をのぞく', can: (G, a) => !a.done && !G.carAway, run: (G, a) => { a.done = true; G.done('car'); if (G.rng.chance(0.75)) G.take('車の小銭', G.rng.int(3, 48) * 10, 0); else say(G, '交通安全のお守りがあった。そっとしておこう'); } },
  hose: { short: 'ひねる', label: (G) => (G.hose > 0 ? '水を止める' : '水を出す'), sub: (G) => (G.hose > 0 ? '' : '水音で足音がまぎれる'), run: (G, a) => { G.done('hose'); G.hosePos = a.pos; if (G.hose > 0) { G.hose = 0; return; } G.hose = 45; G.later(22, () => { const w = G.hose > 0 && G.helper('genkan'); if (w) w.errand('genkan', { say: '外の水、出しっぱなしじゃない？', stay: 5, at: () => { openFront(G, w, 'もう、誰よ……'); G.hose = 0; } }); }); } },
  // ---------- 靴と痕跡 ----------
  shoes: { short: '脱ぐ', label: (G) => (G.player.shoes ? '靴を脱ぐ' : '靴をはく'), sub: (G) => (G.player.shoes ? '足音が静かになる。置き忘れに注意' : ''), run: (G) => G.toggleShoes() },
  shoesTidy: { short: 'そろえる', hold: 1.8, label: () => '家族の靴をそろえる', can: (G, a) => !a.done, run: (G, a) => { a.done = true; a.messy.visible = false; a.neat.visible = true; G.done('shoesTidy', '靴がきれいにそろった'); } },
  note: { short: '書く', hold: 1.6, label: () => '「おじゃましました」と書き置きする', can: (G, a) => !a.done, run: (G, a) => { a.done = true; G.done('note', '書き置きを残した'); } },
  // ---------- 家電と音 ----------
  light: { short: '押す', label: (G, a) => (G.lightsOn.has(a.room) ? '明かりを消す' : '明かりをつける'), run: (G, a) => {
    G.done('light'); const on = !G.lightsOn.has(a.room); G.sound.play('click'); G.noise(0.8); if (!G.power) { say(G, 'つかない。停電している'); return; } G.sw.set(a.room, on);
    const who = G.people().find((r) => r.awake && G.roomKey(r) === a.room); if (who && !on) { who.alert += 0.8; who.say('えっ、電気が消えた！？'); G.later(2.4, () => { G.sw.delete(a.room); if (!G.over && who.alert > 0.7) who.investigate(a.pos.x, who.floor, a.pos.z); }); } } },
  tv: { short: '押す', label: (G) => (G.tvOn ? 'テレビを消す' : 'テレビをつける'), sub: (G) => (G.tvOn ? '' : '足音がまぎれるが、人が来るかも'), run: (G) => {
    G.done('tv'); if (!G.power) { say(G, 'つかない。停電している'); return; } setTv(G, !G.tvOn); if (!G.tvOn) return;
    G.later(17, () => { const w = G.tvOn && G.helper('sofa'); if (w) { const s = G.info.stations.sofa; w.errand({ ...s }, { say: 'テレビ、つけっぱなしじゃない', stay: 5, at: () => setTv(G, false) }); } }); } },
  phone: { short: '鳴らす', hold: 0.6, label: () => '固定電話を鳴らす', sub: () => '誰かが出に来る', can: (G) => !G.phoneOn, run: (G) => { G.done('phone'); say(G, '呼び出しテストを始めた。鳴る前に離れよう', 'warn'); G.later(4, () => callPhone(G)); } },
  bath: { short: '押す', label: () => 'お風呂を沸かす', sub: () => '沸くと誰かが来る', can: (G) => !G.bathOn, run: (G, a) => { G.bathOn = true; G.done('bath'); G.sound.play('click'); say(G, '「お湯はりをします」'); G.later(20, () => { G.bathOn = false; if (!G.power) return; G.emit('melody', a.pos); say(G, '♪「お風呂が沸きました」', 'warn'); const w = G.helper('bath'); if (w) G.later(3, () => { w.say('あら、もう沸いたの？'); w.gotoStation('bath'); }); }); } },
  flush: { short: '流す', label: () => 'トイレを流す', sub: (G) => (G.tod === 'night' ? '深夜は家族だと思われる' : '大きな音がする'), run: (G, a) => { G.done('flush'); G.sound.play('flush'); G.noise(7, a.pos, null, null, 'flush'); } },
  alarm: { short: 'かける', hold: 0.9, label: () => '目覚ましをかける', sub: () => '25秒後に鳴る', can: (G) => !G.alarmOn, run: (G, a) => { G.alarmOn = true; G.done('alarm', '25秒後にセットした'); let n = 0; const go = () => { if (G.over) return; G.emit('alarm', a.pos); G.noise(8.5, a.pos, null, null, 'alarm'); if (++n < 4) G.later(2, go); else G.alarmOn = false; }; G.later(25, go); } },
  rice: { short: '押す', label: () => 'レンジを回す', sub: () => '12秒後に鳴る', can: (G) => !G.riceOn, run: (G, a) => { G.riceOn = true; G.done('rice'); G.emit('hum', a.pos); G.later(12, () => { G.riceOn = false; if (!G.power) return; G.emit('ding', a.pos); G.noise(6, a.pos); say(G, 'チーン！', 'noise'); }); } },
  robot: { short: '押す', label: () => 'お掃除ロボットを動かす', can: (G) => !G.robotOn, pos: (G) => { const m = G.info.robot.mesh.position; return { x: m.x, y: m.y + 0.1, z: m.z }; }, run: (G) => { G.robotOn = 40; G.done('robot', '「お掃除を始めます」'); G.later(9, () => { const m = G.info.robot, w = G.robotOn > 0 && G.helper('genkan'); if (w) { w.say('あれ、お掃除ロボが動いてる'); w.errand({ floor: m.floor, x: m.mesh.position.x, z: m.mesh.position.z }, { stay: 4 }); } }); } },
  breaker: { short: '落とす', hold: 0.6, label: (G) => (G.power ? 'ブレーカーを落とす' : 'ブレーカーを上げる'), sub: (G) => (G.power ? '真っ暗になる。誰かが見に来る' : ''), run: (G) => {
    G.done('breaker'); G.sound.play('breaker'); G.noise(3); G.power = !G.power; if (G.power) return; G.tvOn = false; say(G, '家じゅうの電気が消えた', 'warn');
    G.later(2.5, () => { const w = !G.power && G.helper('breaker'); if (w) w.errand('breaker', { say: 'えっ、停電！？', speed: 0.8, stay: 4, at: () => { if (!G.power) { G.power = true; G.emit('breaker', G.info.breakerPos); w.say('ブレーカーが落ちてただけか'); } } }); }); } },
  // ---------- 動物 ----------
  catfood: { short: 'あげる', label: (G) => `ねこにおやつをあげる（残り${G.player.snack}）`, run: (G, a) => { G.player.snack--; a.res.fed = true; G.done('catfood', 'ねこは満足そうだ。もう鳴かない'); G.emit('purr', a.res); } },
  dogfood: { short: 'あげる', label: (G) => `${G.info.dogName}におやつをあげる（残り${G.player.snack}）`, run: (G) => { G.player.snack--; G.dog.fed = true; G.done('dogfood', `${G.info.dogName}がしっぽを振っている`); } },
  // ---------- 寄り道 ----------
  pudding: { short: '食べる', hold: 2.0, label: (G) => `プリンを食べる（「${nameOf(G.family.find((t) => t === 'child') || G.family[0] || 'mother')}の！」と書いてある）`, can: (G, a) => !a.done, run: (G, a) => { a.done = true; G.sound.play('eat'); G.done('pudding', 'とろける……。食べてしまった', 'big'); } },
  tea: { short: '飲む', hold: 1.3, label: () => '麦茶を飲む', sub: () => '息が長く続くようになる', can: (G, a) => !a.done, run: (G, a) => { a.done = true; G.player.lung *= 1.7; G.sound.play('drink'); G.done('tea', 'ごくごく……息が長く続きそうだ', 'get'); } },
  pray: { short: '拝む', hold: 3.5, label: () => '仏壇に手を合わせる', can: (G, a) => !a.done, run: (G, a) => { a.done = true; G.emit('rin', a.pos); G.noise(2.5, a.pos); for (const r of G.people()) r.alert = 0; G.done('pray', '……すみません、と心の中で言った'); } },
  tidy: { short: '片づける', hold: 2.6, label: () => '散らかりを片づける', can: (G, a) => !a.done, run: (G, a) => { a.done = true; a.mesh.visible = false; G.done('tidy', 'すっきりした（何しに来たんだろう）'); if (G.did.get('tidy') === 3) G.done('tidy3'); } },
  game: { short: '遊ぶ', hold: 3.0, label: () => 'ゲームで少し遊ぶ', sub: () => '時間を忘れる', can: (G) => G.power, run: (G) => { G.done('game', 'つい夢中に……40秒たっていた', 'warn'); G.time += 40; G.sound.play('toy'); G.noise(3); } },
  box: { short: 'かぶる', label: () => '段ボールをかぶる', sub: () => '動かなければ気づかれにくい', can: (G) => !G.player.box, run: (G) => { G.player.box = true; G.player.crouch = true; G.done('box', '段ボールをかぶった（何もない所で押すと脱ぐ）'); } },
};

// その場でできることを候補に加える
export function actTargets(G, out) {
  const p = G.player, fl = floorOf(p.y);
  for (const a of G.info.acts) {
    const d = ACTS[a.kind]; if (!d || a.gone || (d.can && !d.can(G, a))) continue;
    const pos = d.pos ? d.pos(G) : a.pos; if (Math.abs(pos.x - p.x) > 3 || Math.abs(pos.z - p.z) > 3) continue;
    const s = a.prop && !a.prop.taken ? a.prop : null;
    out.push({ type: 'act', a, d, pos, steal: !!s, label: d.label(G, a), sub: s ? `長押し：${s.name}を盗る（${s.value.toLocaleString('ja-JP')}円${s.weight >= 1 ? `、${s.weight}kg` : ''}）` : d.sub?.(G, a) || (d.hold ? '長押し' : ''), short: d.short, hold: s ? 0 : d.hold, reach: a.reach || 1.9 });
  }
  if (p.snack > 0) for (const r of G.residents) if (r.type === 'cat' && !r.fed && r.floor === fl) out.push({ type: 'act', a: { res: r }, d: ACTS.catfood, pos: { x: r.x, y: r.y + 0.3, z: r.z }, label: ACTS.catfood.label(G), short: 'あげる', reach: 1.9 });
  if (p.snack > 0 && G.dog && !G.dog.fed) out.push({ type: 'act', a: {}, d: ACTS.dogfood, pos: { x: G.dog.x, y: 0.5, z: G.dog.z }, label: ACTS.dogfood.label(G), short: 'あげる', reach: 2.4 });
  if (G.shoes) out.push({ type: 'act', a: {}, d: ACTS.shoes, pos: { x: G.shoes.x, y: G.shoes.y + 0.1, z: G.shoes.z }, label: '靴をはく', short: 'はく', reach: 1.9 });
  // 窓からのぞく(外にいるときだけ)
  if (!G.inside(p)) for (const w of G.info.windows) if (w.floor === fl && Math.abs(w.out.x - p.x) < 2.2 && Math.abs(w.out.z - p.z) < 2.2) out.push({ type: 'peek', w, pos: { x: w.out.x, y: clamp(w.out.y, p.y + 1.1, p.y + 1.7), z: w.out.z }, label: '窓から中をのぞく', sub: '長押し。長くのぞくと怪しまれる', short: 'のぞく', hold: 1.1, reach: 1.8 });
}

// 目の前に何もないときの行動
export function idleTarget(G) {
  const p = G.player;
  if (p.box) return { type: 'unbox', label: '段ボールを脱ぐ', short: '脱ぐ' };
  const near = G.info.entries.some((e) => (e.floor || 0) === floorOf(p.y) && Math.hypot(e.pos[0] - p.x, e.pos[1] - p.z) < 1.7);
  if (p.shoes && near) return { type: 'act', a: {}, d: ACTS.shoes, label: '靴を脱ぐ', sub: ACTS.shoes.sub(G), short: '脱ぐ' };
  if (G.residents.some((r) => r.hunting && r.person && Math.hypot(r.x - p.x, r.z - p.z) < 8)) return { type: 'meow', label: 'ねこの鳴きまねをする', sub: G.hasCat ? '' : 'この家にねこはいるだろうか……', short: '鳴く' };
  if (G.keyFor('carkey') && !G.carAway && G.time >= G.beepT && Math.hypot(G.info.carPos.x - p.x, G.info.carPos.z - p.z) < 15) return { type: 'beep', label: '車のカギのボタンを押す', sub: '車が鳴って光る。気をそらせる', short: 'ピッ' };
  if (p.stones > 0) return { type: 'throw', label: `小石を投げる（残り${p.stones}）`, sub: '音のした場所に気を引く', short: '投げる' };
  return null;
}

export function meow(G) {
  const p = G.player; if (G.time - (G.meowT ?? -9) < 4) return;
  G.meowT = G.time; G.meows = (G.meows || 0) + 1; G.done('catcall'); G.sound.play('meow'); G.ui.toast('にゃ〜ん', 'noise');
  const near = G.people().filter((r) => r.awake && !r.doze && r.floor === floorOf(p.y) && Math.hypot(r.x - p.x, r.z - p.z) < 9);
  if (G.hasCat && G.meows <= 3) { for (const r of near) { r.alert = 0; if (r.hunting) { r.checks = 0; r.backHome(); } } if (near.length) { near[0].say('なんだ、ねこか'); G.done('catOk'); } } else if (near.length) { const r = near[0]; r.say(G.hasCat ? 'うちの子、そんな声だっけ……？' : 'うち、ねこ飼ってないけど……'); G.done('catNg'); r.investigate(p.x, r.floor, p.z); }
}

// 窓ごし・戸ごしにわかること
export function describe(G, room, floor, ear) {
  if (!room) return ear ? 'しんとしている' : 'よく見えない';
  const here = G.people().filter((r) => r.floor === floor && G.roomKey(r) === room.key), tv = (G.tvOn || G.watching) && G.info.tv.room === room.key, lit = G.tod === 'day' || G.lightsOn.has(room.key);
  if (here.length) { const r = here[0], who = here.map((q) => q.name).join('と'); if (r.state === 'sleep' || r.doze > 0) return ear ? '寝息が聞こえる' : `${who}が寝ている`; if (ear) return tv ? 'テレビの音と、人の気配がする' : `${r.path.length ? '足音' : '人の気配'}がする`; return `${who}がいる`; }
  if (ear) return tv ? 'テレビの音がする' : 'しんとしている';
  return lit ? '明るいが、誰もいない' : '暗い。誰もいないようだ';
}
export { F1, F2 };
