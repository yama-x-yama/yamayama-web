// 本番モード「家を出る前」。18:05 に目がさめてから、ドアを出るまで。要所は h.* だけ。約束は docs/hb-api.md
// 正解はどこにも書かない。わかるのは、スマホの中と、自分の心の声と、物の様子から。
import { GAG, act as play1 } from './gags.js';
import { THREE, G, part, group, bake, canvasTex } from '../toon.js';
import { shake } from '../core.js';
import { audio } from '../audio.js';
import { hhmm } from './ui.js';
import { front } from './guide.js';

const WAKE = 18 * 60 + 5, LIMIT = 18 * 60 + 30, LAST = 18 * 60 + 55, GRACE = 3, CALL = 5, RATE = 0.1; // 1秒で6秒ぶん。18:30 まで約4分。スマホを見るまで（長くて40秒）、時計は進まない
const NAME = { tee: 'Tシャツ', shorts: '短パン', jeans: 'ひざに穴のジーンズ', sandal: 'サンダル' }; // 運動ぐつは、店で答えが分かれるのでミスにしない
const SLOT = { jacket: 'top', tee: 'top', slacks: 'bottom', jeans: 'bottom', shorts: 'bottom', shoesLeather: 'shoes', sneaker: 'shoes', sandal: 'shoes' };
const VAL = id => id === 'shoesLeather' ? 'leather' : id;
const BASE = { top: 'tee', bottom: 'shorts', shoes: null };
const PRESS = 3; // 香水は、3回目からむせる
const pick = a => a[Math.random() * a.length | 0];

let st = null; // 今の1回ぶん

// ================================================================ 物の出し入れ
/** 手に取った物・着た物を、その場所から見えなくする（場所は残るので、もう一度さわると、もどせる） */
function gone(o, on) {
  if (!o || !!o.userData.hbGone === on) return;
  o.userData.hbGone = on;
  if (on) o.userData.hbVis = o.children.map(c => [c, c.visible]);
  for (const [c, v] of o.userData.hbVis ?? []) c.visible = on ? false : v;
}
const at = o => o.getWorldPosition(new THREE.Vector3());
const sfx = (n, o) => st.X.snd?.play?.(n, o);
const bg = p => st.X.E.bg(p);
/** 小さな粒が、ふわっと散る（香水の霧・くつの泥） */
function puff(p, color, n, { size = 0.02, spread = 0.2, up = 0.1, sec = 0.8, alpha = 0.6, dir = [0, 0, 0] } = {}) {
  const { E, home } = st.X, g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: alpha, depthWrite: false }), geo = new THREE.SphereGeometry(1, 8, 6);
  const L = Array.from({ length: n }, () => { const s = new THREE.Mesh(geo, m), r = () => (Math.random() - 0.5) * 2; s.scale.setScalar(size * (0.5 + Math.random())); g.add(s); return [s, [r() * spread + dir[0], up * (0.6 + Math.random() * 0.8) + dir[1], r() * spread + dir[2]], s.scale.x]; });
  home.g.worldToLocal(g.position.copy(p)); home.g.add(g);
  const kill = () => { g.removeFromParent(); m.dispose(); geo.dispose(); st?.puffs.delete(kill); }; st.puffs.add(kill);
  return bg(E.tween(sec, k => { for (const [s, d, z] of L) { s.position.set(d[0] * k, d[1] * k, d[2] * k); s.scale.setScalar(z * (1 + k * (up > 0 ? 1.6 : 0))); } m.opacity = alpha * (1 - k * k); }, k => 1 - (1 - k) ** 2).then(kill));
}

// ================================================================ スマホが、ふるえて光る
const SKY = [
  { id: 'cloud', app: ['夜は、くもり', '夜は、くもり。ときどき、よだれ。<br><small>（レストランの多い地区）</small>'], win: '雲が、夕やけを、ひとりじめしている。', door: ['夜の空気が、すうっと入ってきた。', 'どこかの家の、カレーのにおい。……つよい敵だ。'] },
  { id: 'wind', app: ['夜は、風', '夜は、風が強め。<br>洗たく物の旅立ちに、ご注意ください。'], win: '洗たく物が、となりのビルへ、引っこしていく。', door: ['びゅう、と風。前がみが、反対の人になった。', '風が、先に部屋へ入ってきた。'] },
  { id: 'clear', app: ['夜は、晴れ', '夜は、晴れ。星が見えます。<br><small>（上を見て歩くと、電柱も見えます）</small>'], win: '一番星だ。……いや、信号だ。', door: ['空気が、つめたくて、おいしい。……おなかが、すいた。', 'ろうかの先に、一番星。……いや、信号。'] },
];
let glowM = null;
function glow() {
  if (glowM) return glowM; const map = canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(190,226,255,0.95)'); g.addColorStop(0.35, 'rgba(150,200,255,0.4)'); g.addColorStop(1, 'rgba(120,180,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  glowM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glowM.visible = false; return glowM;
}
/** 画面：明るい時は、ねているたくあんと知らせ。消えている時は、まっくら */
function screen(on, from = '') {
  const s = st.X.home.o.phone; if (st.lit === (on ? from || 'x' : '')) return; st.lit = on ? from || 'x' : ''; const t = hhmm(st.X.E.clock);
  s?.screen?.((c, w, h) => {
    const F = (px, col, s, y) => { c.font = `900 ${px}px "Dela","Zen","Yu Gothic",sans-serif`; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, w / 2, y); }, ball = (x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); };
    if (!on) { c.fillStyle = '#14161f'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2e3d'; c.fillRect(w * 0.62, 0, 26, h); return; }
    c.fillStyle = '#4fc0b4'; c.fillRect(0, 0, w, h); F(78, '#fffaf0', t, 92); ball(w / 2, 440, 92, '#1a1410'); ball(w / 2, 440, 84, '#ffd52e'); c.fillStyle = '#1a1410'; for (const k of [-1, 1]) c.fillRect(w / 2 + k * 34 - 16, 430, 32, 7); ball(w / 2, 470, 10, '#1a1410');
    if (from) { c.fillStyle = '#1a1410'; c.fillRect(14, 178, w - 28, 132); c.fillStyle = '#fffaf0'; c.fillRect(20, 184, w - 40, 120); F(38, '#d8232f', from, 218); F(28, '#1a1410', 'あたらしい知らせ', 268); }
  });
}
/** ぶるぶる。step を入れると、ふるえながら机の上を少し歩く */
async function buzz(from, step = 0, sec = 1.1) {
  const { E, home } = st.X, o = home.o.phone; if (!o || st.buzzing) return; st.buzzing = true; const me = st, p = o.position, x = p.x, z = p.z, rz = o.rotation.z, g = glow(); home.g.add(g); g.visible = true;
  screen(true, from); const pan = Math.max(-0.8, Math.min(0.8, side(at(o)))); sfx('phoneVibe', { pan, volume: 1.1 });
  try {
    await E.tween(sec, k => { const w = Math.sin(k * 95) * (k < 0.44 || k > 0.56 ? 1 : 0); p.x = x + step * k + w * 0.0035; p.z = z + step * 0.25 * k; o.rotation.z = rz + w * 0.045 + step * k; g.position.set(p.x, p.y + 0.05, p.z + 0.02); g.lookAt(E.me.x, E.me.h, E.me.z); g.scale.setScalar(0.5 + 0.12 * Math.sin(k * 40)); g.material.opacity = 0.95 * Math.min(1, k * 8); }, k => k);
    await E.tween(0.9, k => { g.material.opacity = 0.95 * (1 - k); });
  } finally { g.visible = false; if (st === me) { st.buzzing = false; if (!st.phone) screen(false); } }
}
/** 右にあれば 1、左なら −1 */
const side = p => { const { me } = st.X.E, dx = p.x - me.x, dz = p.z - me.z, l = Math.hypot(dx, dz) || 1; return (dx * Math.cos(me.yaw) - dz * Math.sin(me.yaw)) / l; };
/** 手を、さわる所へ出す。遠い物へは、のばすだけ */
function poke(p, o = {}) {
  const { E } = st.X, a = new THREE.Vector3(E.me.x, E.me.h, E.me.z), d = p.clone().sub(a), l = Math.min(d.length(), o.max ?? 0.62); a.addScaledVector(d.normalize(), l);
  return bg(E.tween(o.sec ?? 0.42, () => E.handAt('R', a, { point: o.point ?? 1, curl: 0.5 })));
}

// ================================================================ 部屋の物（さわると、なにか起きる）
let fridge = null;
/** 小さな冷蔵庫（右のかべ、小さいバッグの下） */
function buildFridge() {
  if (fridge) return fridge; const g = group(null, [2.35, 0, 0.98]), C = 0xbfe0d8, body = group(g), W = 0xfffaf0, K = 0xe8b878;
  for (const s of [-1, 1]) part(body, G.box(0.42, 0.72, 0.03), C, { p: [0, 0.4, s * 0.225] }); part(body, G.box(0.42, 0.03, 0.48), C, { p: [0, 0.775, 0] }); part(body, G.box(0.42, 0.05, 0.48), C, { p: [0, 0.045, 0] }); part(body, G.box(0.03, 0.72, 0.44), 0xf4fbff, { p: [0.19, 0.4, 0], line: 0 });
  for (const y of [0.3, 0.53]) part(body, G.box(0.34, 0.014, 0.42), 0xdcecf2, { p: [0.01, y, 0], line: 0.5 });
  for (const [y, n] of [[0.075, 4], [0.31, 5]]) for (let i = 0; i < n; i++) part(body, G.sphere(0.033, 12), i % 3 ? W : 0xf0cfa8, { p: [-0.09 + (i % 2) * 0.05, y + 0.036, -0.16 + i * 0.08], s: [1, 1.25, 1], line: 0.6 });
  part(body, G.round(0.2, 0.09, 0.09, 0.03), 0xffd52e, { p: [-0.05, 0.585, -0.09], r: [0, PI2, 0], line: 0.7 }); part(body, G.sphere(0.033, 12), W, { p: [-0.07, 0.578, 0.1], s: [1, 1.25, 1], line: 0.6 }); part(body, G.box(0.26, 0.05, 0.16), K, { p: [0.02, 0.815, 0.1], line: 0.7 }); bake(body);
  const door = group(g, [-0.215, 0.4, 0.235]); part(door, G.box(0.035, 0.74, 0.47), 0xd3eee7, { p: [0, 0, -0.235] }); part(door, G.cap(0.011, 0.2, 8), 0xc8ccd4, { p: [-0.035, 0.12, -0.42], line: 0.6 }); part(door, G.box(0.008, 0.1, 0.1), 0xffe46a, { p: [-0.021, 0.18, -0.16], r: [0.12, 0, 0], line: 0.5 }); part(door, G.sphere(0.018, 10), 0xf0566a, { p: [-0.026, 0.225, -0.165], line: 0.5 }); for (const s of [-1, 1]) part(door, G.box(0.004, 0.012, 0.03), 0x1a1410, { p: [-0.027, 0.185, -0.16 + s * 0.022], line: 0 }); bake(door);
  for (const s of [-1, 1]) part(g, G.cyl(0.02, 0.02, 0.03, 8), 0x35313c, { p: [-0.12, 0.012, s * 0.18], line: 0.5 });
  g.userData.door = door; return fridge = g;
}
const PI2 = Math.PI / 2;
const BOOKS = ['『ねぐせの科学』。まえがきだけで、300ページある。', '『まだ間に合う』。……かりたのは、3年前だ。', '『石の気持ち』。1ページ目に「……」とある。', '『続・石の気持ち』。やはり「……」とある。', '『床で寝る技術』。さっき、実技をおえた所だ。', '『かくれんぼ術』。作者は、まだ見つかっていない。', '『夜の冷ぞう庫』。結末が、こわい。'];
/** [名前, 場所, 大きさ, 音, さわるたびの反応…]。最後の1つは、くり返しに耐える物に。関数なら、その動きをする */
const PROPS = [
  ['bed', [-1.95, 0.6, -1.5], 0.42, 'cloth', 'ふかふかだ。……すこしだけ、横になっても。', nap, 'もう、だまされない。', 'ふとんが、しずかに待っている。'],
  ['ebi', [-1.78, 0.74, -2.34], 0.2, 'clothPut', 'えびフライの、だきまくら。毎ばん、からっとしている。', '目が合った。', 'しっぽは、残す派だ。', 'えびは、なにも言わない。'],
  ['sock', [-1.4, 0.06, -1.06], 0.1, 'clothPut', 'くつ下の、かたほう。もうかたほうは、旅に出ている。', 'まだ、帰ってこない。'],
  ['takuan', [-2.05, 1.72, -2.96], 0.26, 'tapUi', '「世界たくあん博」。7日間、だれもいそがなかった。', 'ポリポリの、ポーズだ。', 'たくあんは、きょうも前向きだ。'],
  ['plant', [-0.98, 0.72, -2.72], 0.24, 'pageTurn', shakeLeaf, '話しかけると育つ、と聞いた。……「こんばんは」。', '1まい、のびた気がする。気のせいだ。'],
  ['window', [0.7, 1.52, -3], 0.42, 'tapUi', () => st.sky.win, 'カラスが4わ。1わは、よそ見をしている。', '町じゅうの窓に、夕ごはんが、うつっている。', '日は、こちらを待たない。'],
  ['cactus', [1.28, 1.06, -2.9], 0.09, 'tapUi', async () => { sfx('forkPick', { volume: 0.4 }); shake(0.1); await st.X.E.inner('いたっ。'); }, 'いたっ。……知っていた。', 'サボテンのほうが、すこし引いた。', '見つめ合う。むこうは、まばたきをしない。'],
  ['game', [0.885, 0.868, -2.8], 0.15, 'tapUi', '「つづける？」「はい」「はい」。……にげ道がない。', async () => { sfx('tapUi'); await st.X.E.wait(0.4); await st.X.E.inner('「はい」をえらんだ。3秒で、GAME OVER。'); }, 'もう1回だけ。……と言って、朝になった事がある。', 'GAME OVER。画面が、先に寝た。'],
  ['memo', [-0.02, 0.99, -2.95], 0.08, 'pageTurn', '「ミナトさんと ごはん！ ごちそうするのは わたし」。……わたしの字だ。', '「わたし」の所だけ、力がこもっている。'],
  ['lamp', [0.1, 1.08, -2.7], 0.11, 'tapUi', () => blink('つけた。……もう、ついていた。'), 'スタンドが、おじぎをしている。こちらこそ。'],
  ['mug', [0.19, 0.8, -2.8], 0.06, 'glassSet', async () => { sfx('sipQuiet'); await st.X.E.wait(0.4); await st.X.E.inner('朝のコーヒーだ。……つめたい。性格まで、変わっている。'); }, 'もう1口。……まだ、おこっている。', 'コーヒーとは、しばらく距離をおく。'],
  ['pens', [0.57, 0.88, -2.84], 0.09, 'pen', 'えんぴつ、えんぴつ、ねぎ。', 'ねぎで書くと、あとで泣ける。', '1本だけ、芽が出ている。'],
  ['dog', [0.352, 0.755, -2.64], 0.1, 'pageTurn', 'めいがかいた絵だ。どう見ても、ねこ。題は「いぬ」。', '……いぬだ。きょうは、いぬに見える。', 'いぬ、という事になっている。'],
  ['chair', [-0.42, 0.55, -2.02], 0.2, 'chairPull', 'ぎいっ。いすも、起きたばかりらしい。', 'ぎいっ。……機げんが、わるい。'],
  ['paper', [-0.2, 0.04, -2.42], 0.06, 'pageTurn', '丸めた紙。ひらくと、「夏の計画」。……丸めた。', '夏の計画は、丸いままだ。'],
  ['bear', [-2.42, 0.98, 0.8], 0.13, 'clothPut', '木ぼりのクマ。くわえているのは、大根だ。', 'ゆずってくれそうにない。', 'クマの夕ごはんは、もう決まっている。'],
  ['ato', [-2.59, 1.64, 0.35], 0.24, 'pageTurn', 'かけじく「あとでね」。去年、かざろうと思って、今年かざった。', 'うらにも、何か書いてある。「また こんど」。', '「あとでね」。……そう言って、いつも、いまだ。'],
  ['cal', [-2.59, 1.6, -0.28], 0.16, 'pen', '赤い丸は、きょうだ。となりのます目に、小さく「ねるな」とある。', '……寝た。', '赤い丸が、こちらを見ている。'],
  ['hand', [-2.44, 1.08, -0.07], 0.11, 'tapUi', '小さな鏡に、小さなわたし。……むこうも、いそがしそうだ。', 'はの間に、のりが。……鏡のよごれだった。', '小さなわたしが、うなずいた。'],
  ['drawer', [-2.02, 0.53, 0.65], 0.1, 'clothPut', 'くつ下が、にげようとしている。おし戻した。', 'また出てきた。いきおいが、ある。', '自由にさせておく。'],
  ['fish', [-2.36, 1.31, 1.4], 0.19, 'fingerWater', fishTalk, '金魚が、口をぱくぱくさせた。「に」「く」。……見まちがいだ。', 'ガラスごしに、きょうの予定を話した。3秒で忘れてくれる。', '金魚は、8時に寝る。'],
  ['books', [-2.26, 0.6, 1.4], 0.2, 'pageTurn', () => BOOKS[(st.book = (st.book ?? (Math.random() * 7 | 0)) + 1) % 7]],
  ['noodle', [-2.3, 0.14, 1.4], 0.12, 'clothPut', 'カップめんの、ピラミッド。王は、まだ決まっていない。', '1つぬくと、全部くずれる。人生と同じだ。', '今夜は、出番がない。……すこし、さみしそうだ。'],
  ['snack', [-1.26, 0.06, -0.38], 0.1, 'chew', snack, snack, snack, 'ふくろの中は、もう、10割 空気だ。'],
  ['pad', [-1.32, 0.05, 0.02], 0.1, 'tapUi', 'ボタンが、ポテチンの味をしている。……なめてはいない。', 'かちかち。何も起きない。人生にも、このボタンがほしい。'],
  ['cushion', [-1.57, 0.14, -0.42], 0.17, 'cloth', 'さっきまで、頭がのっていた。形が、そのまま残っている。', 'へこみが、もどらない。よほど、いい夢だった。'],
  ['cord', [0.1, 2.05, -0.55], 0.12, 'tapUi', dark, () => blink('ぱちっ、ぱちっ。……電灯に、いやな顔をされた。')],
  ['dumbbell', [2.28, 0.08, 0.28], 0.13, 'forkPut', 'ふん！　……床に、くっついている。はずだ。', 'ふんっ！　……ほこりだけが、もち上がった。', '見るだけでも、すこし、うでに来る。'],
  ['sheep', [2.59, 2.12, 0.95], 0.24, 'tapUi', '「ひつじジム」。毛も筋肉のうち。……入会して、まだ行っていない。', 'ひつじは、もう3セット目だ。'],
  ['fridge', [2.13, 0.46, 0.98], 0.22, 'cloche', openFridge],
  ['cap', [2.2, 0.6, -1.23], 0.14, 'clothPut', 'すいかのボール。夏が、まだここにいる。', 'ぽん、と、いい音。あまいやつだ。'],
  ['daruma', [-2.36, 1.02, 2.18], 0.1, 'clothPut', 'だるまの目が、半分しか開いていない。……起きぬけ仲間だ。', 'ねがい事は、「だるまの目を、最後までかく」。', 'こてん。……ころばなかった。えらい。'],
  ['keys', [-2.3, 0.92, 2.81], 0.09, 'forkPick', 'かぎは、ここ。……合いかぎは、なぜか3本ある。', 'ちゃりん。家が、返事をした。'],
  ['umbrella', [2.28, 0.55, 2.66], 0.2, 'hanger', () => ({ cloud: 'かさは3本。くもりの日は、3本とも、そわそわする。', wind: '風の日に開くと、かさは花になる。', clear: 'かさは3本。今夜は、休みだ。' })[st.sky.id], 'かさの1本は、ねぎに見える。……ねぎは、部屋のほうだ。'],
  ['boots', [1.86, 0.16, 2.7], 0.13, 'clothPut', '長ぐつ。中に、去年の雨が、すこし。', '黄色い。どこにいても、見つかる。'],
  ['board', [1.28, 1.52, 2.98], 0.32, 'pageTurn', '買うもの：たまご、たまご、あと、たまご。', '目標：「朝 おきる（できれば）」。きょうは、夕方におきた。', 'やる気グラフの、さいごの線は、天井へつづいている。', '写真の2人は、いつ見ても、なかよしだ。'],
  ['trash', [-0.92, 1.62, 2.98], 0.13, 'pageTurn', 'もえる 月、もえない 火、もえつきた 水。', 'きょうは……もう、出しおわった。たぶん。'],
  ['letters', [2.0, 0.03, 2.3], 0.15, 'pageTurn', '「ピザ 半額かも」。かも、の所が、いちばん大きい。', '「チラシ おことわり」という、チラシだ。'],
  ['mat', [0, 0.02, 2.5], 0.14, 'clothPut', 'マットに「いってらっしゃい」。うらは「おかえり」。よくできている。', '「はやく かえってきて」。……まだ、出てもいない。'],
];
async function touch(p) {
  const [id, xyz, , snd, ...L] = p, { E } = st.X, n = st.hit[id] = (st.hit[id] ?? 0) + 1; const f = L[Math.min(n, L.length) - 1]; poke(new THREE.Vector3(...xyz));
  if (typeof f === 'string') { sfx(snd, { volume: 0.7 }); return E.inner(f); } const r = await f(n); if (typeof r === 'string' && st) { sfx(snd, { volume: 0.7 }); return E.inner(r); }
}
async function nap() { const { E, UI } = st.X; if (st.nap) return; st.nap = true; sfx('cloth'); bg(UI.fade?.(true, 0.7)); await E.wait(1.3); if (!st) return; if (!st.out && !st.forced) { if (E.clock + 3 < LAST) E.clock += 3; bg(UI.fade?.(false, 0.3)); } st.nap = false; await E.inner(`……はっ。${hhmm(E.clock)}。時計が、かってに進んでいる。`); }
async function shakeLeaf() { sfx('pageTurn'); puff(new THREE.Vector3(-0.95, 0.85, -2.6), 0x63b060, 5, { size: 0.018, spread: 0.2, up: -0.4, sec: 1.1, alpha: 1 }); await st.X.E.inner('葉が、ぱさぱさ。水やりは、きのう、した。……おととしの、きのう。'); }
async function blink(t) { const { E, UI } = st.X; sfx('tapUi'); bg(UI.fade?.(true, 0.04)); await E.wait(0.14); if (!st?.out && !st?.forced) bg(UI.fade?.(false, 0.05)); await E.wait(0.1); await E.inner(t); }
async function dark() { const { E, UI } = st.X; sfx('tapUi'); bg(UI.fade?.(true, 0.04)); await E.wait(0.5); sfx('chew', { volume: 0.6 }); await E.inner('まっくらだ。……足のうらに、ポテチン。', 1.6); if (!st?.out && !st?.forced) bg(UI.fade?.(false, 0.06)); sfx('tapUi'); }
async function fishTalk() { sfx('fingerWater'); puff(new THREE.Vector3(-2.2, 1.3, 1.4), 0xe8f8ff, 7, { size: 0.012, spread: 0.08, up: 0.16, sec: 0.9, alpha: 0.9 }); await st.X.E.inner('金魚の「よるごはん」。……名前を、まちがえた気がする。'); }
async function snack(n) { sfx('chew'); puff(new THREE.Vector3(-1.28, 0.1, -0.38), 0xffe46a, 5, { size: 0.01, spread: 0.12, up: 0.08, sec: 0.5, alpha: 1 }); await st.X.E.inner(['ポテチン「空気味」。……1まいだけ。夕ごはん前だし。', '……2まいも、1まいのうち。', '3まい目で、ふくろの底が見えた。'][n - 1]); }
async function openFridge() {
  const { E } = st.X, d = fridge.userData.door, a = d.rotation.y, on = !st.cold; if (st.fr) return; st.fr = true; st.cold = on; sfx(on ? 'cork' : 'clothPut', { volume: 0.4 }); if (on) puff(new THREE.Vector3(2.1, 0.3, 0.98), 0xeaf8ff, 7, { size: 0.03, spread: 0.12, up: -0.12, sec: 1, alpha: 0.35, dir: [-0.15, 0, 0] });
  try { await E.tween(0.35, k => { d.rotation.y = a + ((on ? 1.75 : 0) - a) * k; }); } finally { if (st) st.fr = false; }
  const n = st.cool = (st.cool ?? 0) + (on ? 1 : 0); await E.inner(on ? ['たまご。たまご。たくあん。あと、たまご。', 'さっきと、同じ顔ぶれだ。', '開けるたびに、何かふえていて、ほしい。', 'たまごたちが、まぶしそうにしている。'][Math.min(n, 4) - 1] : pick(['おやすみ、たまご。', 'ぱたん。中の明かりは、消えただろうか。']));
}

// ================================================================ 着る・ぬぐ
function dressed() {
  const { home, mem } = st.X, o = home.o, w = mem.wear;
  home.set?.('wear', { top: w.top, bottom: w.bottom, shoes: w.shoes });
  for (const id in SLOT) gone(o[id], w[SLOT[id]] === VAL(id));
  if (w.shoes !== 'leather') home.set?.('shine', st.shine); // 泥の見え方を、今のよごれに合わせなおす
}
async function wear(id) {
  const { E, home, mem } = st.X, slot = SLOT[id], v = VAL(id), w = mem.wear;
  if (w[slot] === v) { // もう一度さわると、ぬぐ
    if (BASE[slot] === v) return E.inner(v === 'tee' ? 'これは、もう着ている。……寝る前から。' : 'これをぬいだら、いよいよ何もない。');
    w[slot] = BASE[slot]; sfx(slot === 'shoes' ? 'clothPut' : 'hanger'); dressed(); return;
  }
  if (home.o[id]) poke(at(home.o[id]), { point: 0 }); w[slot] = v; sfx(slot === 'shoes' ? 'clothPut' : 'hanger'); sfx('cloth', { delay: 0.12 }); dressed();
  if (id === 'shoesLeather') { if (st.shine < 0.7) { st.sawDirt = true; await E.inner('ん？　足もとが、じゃりっとした。'); } else await E.inner('こつ、こつ。いい音がする。'); } else if (!st.said.has(id)) {
    st.said.add(id);
    await E.inner({ jacket: 'えりが、しゃんとしている。こっちまで、しゃんとする。', tee: '着なれた、変な絵。落ちつく。', slacks: 'まっすぐな折り目だ。', jeans: 'ひざが、すうすうする。', shorts: '足が、自由だ。', sneaker: '走れそうだ。どこまでも。', sandal: '指が、全部見えている。' }[id]);
  }
}
/** くつのまま部屋にもどったら、ぬぐ */
function indoors() {
  const { E, home, mem } = st.X, g = home.o.shoesLeather ?? home.o.door; if (!g || !mem.wear.shoes || st.leaving) return; const p = at(g);
  if (E.dist(p.x, p.z) < 2.6) return; mem.wear.shoes = null; sfx('clothPut'); dressed(); bg(E.inner('おっと、くつのままだ。ぬいで、部屋へ。'));
}

// ================================================================ くつみがき
function scrub(k, side = 1) {
  const { E, home } = st.X, o = home.o.shoesLeather; if (!o) return; const was = st.shine;
  st.shine = Math.min(1, st.shine + k); st.X.mem.shine = st.shine; st.sawDirt = true; home.set?.('shine', st.shine);
  if (was < 1) puff(at(o).add(new THREE.Vector3(0, 0.08, 0)), 0x8a6238, 5, { size: 0.009, spread: 0.12, up: 0.05, sec: 0.5, alpha: 1, dir: [side * 0.12, 0, 0] });
  if (was < 0.5 && st.shine >= 0.5) bg(E.inner('いつの泥だ。……どこの畑だ。'));
  if (was < 1 && st.shine >= 1) bg(E.inner('つま先に、天井がうつった。'));
}
/** ブラシを、くつの上へ持ってくる */
async function brushTo(on) {
  const { E, home } = st.X, b = home.o.brush, s = home.o.shoesLeather; if (!b || !s || st.brush === on) return; st.brush = on; sfx('clothPut');
  if (on && st.X.mem.wear.shoes === 'leather') { st.X.mem.wear.shoes = null; st.reshoe = true; dressed(); }
  const a = b.position.clone(), to = on ? b.parent.worldToLocal(at(s).add(new THREE.Vector3(0.04, 0.17, 0.02))) : st.brushHome;
  await E.tween(0.3, k => { b.position.lerpVectors(a, to, k); b.position.y += Math.sin(k * Math.PI) * 0.12; });
  if (!on && st.reshoe) { st.reshoe = false; if (!st.X.mem.wear.shoes) { st.X.mem.wear.shoes = 'leather'; dressed(); } }
}
async function rub(dir) {
  const { E, home, mem } = st.X, b = home.o.brush; if (st.rubbing) return;
  if (!st.brush) { sfx('cloth'); if (mem.wear.shoes === 'leather') return; if (st.shine < 1) { st.sawDirt = true; await E.inner('手でこすったら、手がよごれた。くつは、そのまま。'); } return; }
  st.rubbing = true; const s = dir === 'left' || dir === 'up' ? -1 : 1, x = b.position.x; sfx('brush'); scrub(0.17, s);
  try { await E.tween(0.22, k => { b.position.x = x + Math.sin(k * Math.PI * 2) * 0.06 * s; E.handAt('R', at(b)); }); b.position.x = x; } finally { if (st) st.rubbing = false; }
}

// ================================================================ 香水
const COUGH = { 3: 'げほっ。', 4: 'げほっ、げほっ。……花畑で、ころんだみたいだ。', 5: 'もう、鼻がなにも言わない。', 6: 'サボテンが、顔をそむけた。', 7: '窓の外で、カラスがむきを変えた。', 8: '金魚が、水そうの底へ引っこしていく。', 9: 'かけじくの「あとでね」が、「もう やめて」に見えてきた。', 10: 'びんが、軽くなってきた。部屋は、重くなってきた。', 13: '遠くで、だれかが、くしゃみをした。', 16: 'もう、出ない。……と思ったら、出た。' };
async function spray() {
  const { E, home, mem } = st.X, o = home.o.perfume, pump = o.pump; mem.sprays = ++st.sprays; const n = st.sprays; sfx('spray');
  const y = st.pumpY ??= pump?.position.y; if (pump) bg(E.tween(0.2, k => { pump.position.y = y - Math.sin(k * Math.PI) * 0.012; }));
  const face = new THREE.Vector3(E.me.x, E.me.h - 0.25, E.me.z).sub(at(o)).multiplyScalar(0.7);
  puff(at(o).add(new THREE.Vector3(0, 0.12, 0)), n < PRESS ? 0xe9dcff : 0xd3b4ff, Math.min(26, 8 + n * 3), { size: 0.022 + Math.min(n, 8) * 0.004, spread: 0.13 + Math.min(n, 8) * 0.03, up: 0.1, sec: 0.9 + Math.min(n, 8) * 0.15, alpha: 0.5, dir: face.toArray() });
  poke(at(o).add(new THREE.Vector3(0, 0.1, 0)), { sec: 0.3 }); if (n < PRESS) { await E.inner(n === 1 ? 'しゅっ。……よそゆきの、においだ。' : 'しゅっ。……さっきの1回は、どこへ行ったんだろう。'); return; }
  shake(0.22); st.X.UI.vignette?.(Math.min(0.5, 0.12 * (n - 1))); bg(E.wait(1.2).then(() => st?.X.UI.vignette?.(0)));
  if (n === PRESS) bg(E.miss('h.perfume', { did: '出かける前に、香水を何度もふきかけた' }));
  await E.inner(COUGH[n] ?? pick(['げほっ。', 'へっ……くしょん！', 'ごほっ、ごほっ。', 'びんの底が、見えてきた。']));
}

// ================================================================ 鏡
const LOOK = { // 上|下 → 見るたびに、次のひとこと
  'tee|shorts': ['うん。どこから見ても、家にいる人だ。', 'ほっぺに、じゅうたんのあと。……地図みたいだ。', 'むねの目玉やきと、目が合った。むこうのほうが、起きている。', '何回見ても、家にいる人だ。'],
  'tee|slacks': ['下だけ、本気だ。', '机のむこうに立てば、わからない……ような、気もする。上が見えなければ。', '上と下が、口をきいていない。'],
  'tee|jeans': ['目玉やきと、ひざの穴。目が、3つある。', 'ひざの穴から、部屋の空気が出入りしている。', '3つの目が、こちらを見ている。'],
  'jacket|shorts': ['上は晩さん会、下は夏休み。', 'ニュースの人が、机の下で、こうなっているらしい。', 'パイナップルが、晩さん会に来ている。'],
  'jacket|jeans': ['えりは立派だ。ひざは、笑っている。', 'ひざだけ、先に帰りたそうだ。', 'えりと、ひざが、たがいに目をそらした。'],
  'jacket|slacks': ['……だれだ、このちゃんとした人は。', '鏡の中の人に、敬語を使いそうになった。', '「はじめまして」と言ったら、むこうも言った。'],
};
const BARE = { shorts: 'まどから風。すねが、いちばん先に気づいた。', slacks: '折り目が、まっすぐ。……背すじも、つられた。' };
function mirror() {
  const { E, mem } = st.X, w = mem.wear, k = `${w.top}|${w.bottom}`, n = st.looks[k] = (st.looks[k] ?? 0) + 1, once = (id, s) => { if (st.said.has('m.' + id)) return false; st.said.add('m.' + id); return E.inner(s); };
  if (mem.coat && !(w.top === 'jacket' && w.bottom === 'slacks')) return E.inner(['コートで、中身が見えない。……ぬぐまでは。', 'コートの下は、ひみつだ。鏡だけが、知っている。'][n % 2]);
  if (st.sprays >= PRESS && (once('fog', '鏡が、うっすら、むらさき色にくもっている。') || st.sprays >= 6 && once('fog2', '鏡の中の人が、鼻をつまんだ。……わたしか。'))) return;
  if (n > 1) { if (st.has.has('bagBig') && once('big', 'せなかの荷物で、どこかの山へ行く人に見える。')) return; if (mem.coat && once('coat', 'コートで、すこし、たんていに見える。')) return; if (w.shoes === 'sandal' && once('sandal', '足もとに、海が来ている。')) return; if (BARE[w.bottom] && n > 2 && once(w.bottom, BARE[w.bottom])) return; }
  const L = LOOK[k] ?? ['自分だ。']; return E.inner(L[Math.min(n, L.length) - 1]);
}

// ================================================================ スマホ
const row = (id, a, b, dot) => `<button data-id="${id}"><b>${a}</b>${dot ? ' <span style="color:#d8232f">●</span>' : ''}<br><small>${b}</small></button>`;
const talk = (m) => `<div style="margin:0 ${m.me ? 0 : 34}px 10px ${m.me ? 34 : 0}px;padding:8px 12px;border:3px solid #1a1410;border-radius:14px;background:${m.me ? '#cfeeda' : '#fff'}">${m.text}<br><small>${hhmm(m.t)}</small></div>`;
const PAGE = {
  top: () => { const m = st.msgs[st.msgs.length - 1]; return { title: 'スマホ', html: row('msg', 'ミナトさん', m.text.replace(/<br>/g, ' ').slice(0, 16) + '…', st.unread) + row('book', 'メール：シェ・ドキドキ', 'ご予約の確認') + row('map', '地図', '行き先：シェ・ドキドキ') + row('ad', st.ad[0], val(st.ad[1])) + (st.extra ? row('extra', st.extra[0], st.extra[1], st.extraNew) : '') + row('sound', '音の設定', st.X.mem.silent ? 'マナーモード' : '着信音：大'), buttons: [{ id: 'close', label: 'しまう', kind: 'sub' }] }; },
  msg: () => ({ title: 'ミナトさん', html: st.msgs.map(talk).join(''), buttons: [...(st.replied ? [] : [{ id: 'reply', label: '返事をする', kind: 'main' }]), { id: 'top', label: 'もどる', kind: 'sub' }] }),
  book: () => ({ title: 'ご予約の確認', html: `<h3>シェ・ドキドキ</h3><dl><dt>日時</dt><dd>今夜 19:00</dd><dt>人数</dt><dd>2名さま</dd><dt>お料理</dt><dd>コース（当日、お席でお選びください）</dd><dt>お召し物</dt><dd style="font-size:15px">ジャケットなど、えりのある服でお越しください。</dd><dt>お電話</dt><dd>00-0000-1900</dd></dl><p><small>お時間が変わる時や、ご心配な事は、お電話でどうぞ。</small></p>`, buttons: [{ id: 'call', label: 'この番号に電話する', kind: 'sub' }, { id: 'top', label: 'もどる', kind: 'sub' }] }),
  map: () => ({ title: '地図', html: `<svg viewBox="0 0 240 170" width="100%" aria-hidden="true"><rect width="240" height="170" rx="10" fill="#dfe8d2"/><path d="M0 120H240M70 0V170M170 0V170M0 45H240" stroke="#fff" stroke-width="13"/><path d="M40 146V120H70V45H170V24" fill="none" stroke="#2f6fd0" stroke-width="7" stroke-linejoin="round"/><circle cx="40" cy="146" r="9" fill="#2f6fd0" stroke="#1a1410" stroke-width="3"/><path d="M170 32c-12-14-12-26 0-28 12 2 12 14 0 28z" fill="#d8232f" stroke="#1a1410" stroke-width="3"/></svg><dl><dt>いまの場所から</dt><dd>30分（電車と歩き）</dd><dt>いま出ると</dt><dd>${hhmm(st.X.E.clock + 30)} に着く</dd></dl>`, buttons: [{ id: 'top', label: 'もどる', kind: 'sub' }] }),
  ad: () => ({ title: st.ad[0], html: `<p>${val(st.ad[2])}</p>`, buttons: [{ id: 'top', label: 'もどる', kind: 'sub' }] }),
  extra: () => ({ title: st.extra[0], html: `<p>${st.extra[2]}</p>`, buttons: [{ id: 'top', label: 'もどる', kind: 'sub' }] }),
  sound: () => ({ title: '音の設定', html: row('ringer', '着信音：大', st.X.mem.silent ? '' : 'いまは、これ') + row('manner', 'マナーモード', st.X.mem.silent ? 'いまは、これ' : ''), buttons: [{ id: 'top', label: 'もどる', kind: 'sub' }] }),
};
const val = x => typeof x === 'function' ? x() : x, steps = () => 11 + Math.round(st.walk / 0.68);
const ADS = [
  () => ['くじ引きアプリ', 'あと1回で当たるかも', 'あと1回で当たるかも、と、もう4年言われている。'],
  () => ['天気', ...st.sky.app],
  () => ['歩数計', () => `今日：${steps()}歩`, () => `今日の歩数は、${steps()}歩。<br>${steps() < 40 ? 'ふとんから机まで、の記録です。' : '部屋の中だけで、よく歩きました。'}`],
  () => ['毎日の占い', '今日のあなたは……', '今日のあなたは、2位。<br>ラッキーな物：えり。<br>気をつける物：ふとん。<br><small>（1位は、金魚）</small>'],
];
/** とちゅうで届く、どうでもいい連絡 */
const EXTRA = [
  ['大家さん', '屋上の洗たく物', '屋上に、目玉やきの絵のシャツが、1まい残っています。どなたのですか。<br><br>……3年前から、あります。'],
  ['1か月前のわたし', '予約送信メッセージ', 'これを読んでいるわたしへ。<br>きょうこそは、よゆうを持って、したくをしていますか。<br><br>……してないな。'],
  ['ひつじジム', '今月も、お待ちしています', '入会から、8か月。<br>まだ、いちどもお会いしていません。<br>ひつじは、げんきです。'],
  ['お届け物サービス', 'お荷物のお知らせ', 'ご注文の「たまご 30こ」は、あした届きます。<br><br><small>（注文した、おぼえがない）</small>'],
];
/** 画面を出して、押された物を待つ。試験の時は、決めておいた順に押す */
async function press(spec) { if (!st.auto) return st.X.UI.phone(spec); await st.X.E.wait(1.2); return st.auto.shift() ?? 'close'; }

async function phone() {
  const { E, mem } = st.X; if (st.phone) return; const o = st.X.home.o.phone, first = !st.sawPhone; if (o && E.dist(at(o).x, at(o).z) > 1.75) { poke(at(o)); await E.inner(st.far = st.far ? 'のびても、とどかない。' : 'うーん。……ここからでは、手がとどかない。'); return; }
  st.phone = true; st.sawPhone = true; let page = st.page ?? (st.unread ? 'msg' : 'top'); st.page = null; if (o) { poke(at(o), { sec: 0.28 }); screen(true, st.unread ? 'ミナトさん' : ''); await E.wait(0.28); if (!st) return; gone(o, true); } sfx('tapUi');
  try {
    while (page && page !== 'close') {
      if (page === 'call') { await call(); break; }
      if (page === 'reply') { st.replied = mem.replied = true; st.msgs.push({ me: true, t: E.clock, text: pick(['承知しました！　こちらこそ、たのしみです。', '承知しました！　こちらも、したくは完ぺきです。', '承知しました！　いま、ちょうど出る所です。<br><small>（ねぐせのまま、打った）</small>']) }); page = 'msg'; }
      if (page === 'ringer' || page === 'manner') { mem.silent = page === 'manner'; if (mem.silent) sfx('phoneVibe', { volume: 0.5 }); page = 'sound'; }
      if (page === 'msg') { st.unread = false; mem.sawMsg = true; }
      if (page === 'book') { mem.sawInfo = true; E.good('h.phone', '予約の時刻と、服のきまりを、たしかめた'); }
      if (page === 'map') st.sawMap = true; if (page === 'extra') st.extraNew = false;
      page = await press((PAGE[page] ?? PAGE.top)());
    }
    if (!st.told && mem.sawInfo && E.clock < LIMIT && !st.leaving) { st.told = true; bg(E.inner(`19時から。店までは30分。……いま、${hhmm(E.clock)}。`)); }
  } finally { if (st) { st.phone = false; E.idle = 0; gone(o, false); if (o && st.phoneHome) { o.position.copy(st.phoneHome); o.rotation.z = st.phoneRot; } screen(false); } }
  if (first && st && !st.leaving) bg(after());
}
/** はじめてスマホを置いたあと：部屋のほうから、音がする */
async function after() {
  const { E, home, mem } = st.X; if (!mem.sawInfo) await E.inner('店は「シェ・ドキドキ」。……店からも、メールが来ていたはずだ。'); await E.wait(2.2); if (!st || st.open || st.sliding || st.leaving || st.phone) return;
  const p = Math.max(-0.8, Math.min(0.8, side(new THREE.Vector3(2, 1, -1.95)))); const me = st; st.rattle = true; sfx('hanger', { pan: p }); sfx('clothPut', { pan: p, delay: 0.25 });
  await E.tween(0.9, k => { if (me.rattle) home.set?.('closet', Math.sin(k * Math.PI) * 0.16); }); if (!st || !st.rattle) return; st.rattle = false; await E.inner(pick(['クローゼットが、内がわから、せきをした。', 'クローゼットの中で、何かが、負けた。', 'クローゼットの服が、ならぶ順番で、もめている。']));
}
/** 店へ電話。何を言うかは、今の時刻しだい */
async function call() {
  const { E, mem } = st.X, S = (w, t) => E.say(null, w, t); await E.wait(0.4); sfx('phoneVibe', { volume: 0.25 }); await E.wait(1.1);
  const late = E.clock + 1.5 - LIMIT, nuts = async () => { // ミナトさんの話を読んでいれば、ここで伝える
    if (!mem.sawMsg || mem.allergyTold) return; await S('あなた', 'それと、連れが、くるみを食べられません。小さなかけらでも、だめだそうです。'); mem.allergyTold = true; E.good('o.allergy', '出かける前に、店へ電話して、くるみの事を伝えた');
    await S('店の電話', 'くるみですね。うけたまわりました。厨房に、すぐ伝えます。');
  }; await S('店の電話', 'はい、シェ・ドキドキでございます。');
  if (late > -1.5) {
    const n = Math.max(5, Math.ceil((late + 1) / 5) * 5); await S('あなた', `19時に予約した者です。${n}分ほど、おくれそうです。`); mem.calledLate = true; mem.lateSaid = n; E.good('h.late', `店に電話をして、${n}分ほどおくれると伝えた`); await nuts();
    await S('店の電話', 'ご連絡ありがとうございます。お席は、そのままに。どうぞ、お気をつけて。');
  } else { mem.calledEarly = true; await S('あなた', '今夜19時に予約した者です。よろしくお願いします。'); await nuts(); await S('店の電話', pick(['お待ちしております。厨房が、もう歌っております。', 'お待ちしております。シェフが、そわそわしております。'])); }
}
/** メッセージがとどく */
function mail(text) { const { E } = st.X; st.msgs.push({ t: E.clock, text }); st.unread = true; st.quiet = 0; bg(buzz('ミナトさん', 0.012)); if (E.near(st.X.home.o.phone ?? [0, 1, 0], 3) && !st.phone && !E.looking(st.X.home.o.phone ?? [0, 1, 0], 25)) bg(E.inner(pick(['スマホが、机の上でふるえた。', '机が、ぶるっと鳴いた。']))); }
/** 1回の支度に1つだけ起きる、小さな出来事 */
const HAPPEN = [
  async () => { sfx('whisper', { pan: -0.7, volume: 0.8 }); await st.X.E.inner('かべのむこうで、だれかが歌の練習をしている。サビだけ、うまい。'); },
  async () => { st.extra = pick(EXTRA); st.extraNew = true; await buzz(st.extra[0], 0.012); },
  async () => { st.extra = pick(EXTRA); st.extraNew = true; await buzz(st.extra[0], 0.012); },
  () => blink('ぱちっ。……電気が、まばたきをした。'),
  async () => { sfx('clothPut', { pan: 0.7 }); shake(0.1); await st.X.E.inner('上の階で、だれかがころんだ。……「だいじょうぶ！」と聞こえた。'); },
  async () => { sfx('blow', { pan: 0.3 }); await st.X.E.inner(st.sky.id === 'wind' ? 'カーテンが、だれかのまねをして、ふくらんだ。' : '下の道を、自転車が通った。鼻歌つきだ。'); },
];

// ================================================================ ドア
const bad = w => [w.top !== 'jacket' && w.top, w.bottom !== 'slacks' && w.bottom, w.shoes === 'sandal' && w.shoes].filter(Boolean);
const AJAR = 0.62;
async function swing(v, sec = 0.5) { const { E, home } = st.X, a = st.dv; st.swing = true; try { await E.tween(sec, k => home.set?.('door', st.dv = a + (v - a) * k)); } finally { if (st) { st.swing = false; st.ajar = v > 0; } } }
/** 1回目はドアを開けて、外を見るだけ。開いているドアをもう一度さわるか、歩いて外へ出ると、出発 */
async function door() {
  const { E, home, mem } = st.X; if (st.leaving || st.swing) return;
  if (!st.ajar) { sfx('doorHeavy'); await swing(AJAR); if (st && !st.said.has('door')) { st.said.add('door'); await E.inner(pick(st.sky.door)); } return; }
  st.leaving = true; const inside = () => E.goTo([Math.max(-0.35, Math.min(0.35, E.me.x)), 2.5], 0.4);
  try {
    if (st.brush) await brushTo(false);
    if (!mem.wear.shoes) { if (E.me.z > 2.75) await inside(); await E.inner(st.sock = st.sock ? 'やはり、くつ下だ。……くつは、そこで待っている。' : '……くつ下のまま、出る所だった。'); st.leaving = false; return; }
    const b = bad(mem.wear);
    if (b.length) {
      const back = () => { if (!st) return; home.set?.('door', st.dv = 0); st.ajar = false; };
      await E.miss('h.dress', { did: `${b.map(k => NAME[k]).join('と')}で、店へ行こうとした`, undo: back, back: E.me.z > 2.75 ? { x: 0, z: 2.5 } : undefined }); back(); if (st && !E.dead) st.leaving = false; return;
    }
    const w = { ...mem.wear }; await leave(); mem.wear = w;
  } catch (e) { if (st && !st.out) st.leaving = false; throw e; }
}
/** 開けたまま部屋へもどると、ドアは自分でしまる。開いたドアから歩いて出たら、出発 */
function doorway() {
  const { E } = st.X; if (!st.ajar || st.swing || st.leaving || st.phone) return;
  if (E.me.z > 3.05) bg(door()); else if (E.dist(0, 3) > 2.6) { bg(swing(0, 0.7).then(() => sfx('doorHeavy', { volume: 0.4 }))); }
}
/** 出かける。ここで、家での事を全部しめる */
async function leave() {
  const { E, UI, home, mem } = st.X; st.out = true; E.rate = 0; const t = mem.leftAt = +E.clock.toFixed(2), late = t > LIMIT + GRACE, sneak = mem.wear.shoes === 'sneaker';
  E.mode('still'); Object.assign(mem, { shine: st.shine, sprays: st.sprays, hanky: st.has.has('hanky'), coat: st.has.has('coat'), bag: st.has.has('bagBig') ? 'big' : st.has.has('bagSmall') ? 'small' : 'none' });
  if (st.forced) E.armed.delete('h.dress'); else E.good('h.dress', sneak ? 'えりのある服で出かけた。くつは運動ぐつ。よい店と、ことわる店がある' : undefined);
  if (sneak) E.armed.delete('h.shoes'); // 泥のくつは、はいていない
  else if (st.shine >= 0.7) E.good('h.shoes'); else if (st.sawDirt) await E.miss('h.shoes', { did: st.shine > 0.1 ? 'くつの泥を、半分だけ落として出かけた' : 'くつの泥に気づいたのに、そのまま出かけた' });
  if (st.sprays < PRESS) E.good('h.perfume', st.sprays ? undefined : '香水は、つけなかった');
  if (mem.hanky) E.good('h.hanky');
  if (!mem.sawInfo && st.sawPhone) await E.miss('h.phone', { did: 'スマホは見たのに、予約の内容は見ずに出た' });
  if (late) { await E.miss('h.time', { did: `${hhmm(t)}に家を出た。予約は19:00、着くのは${hhmm(t + 30)}` }); if (!mem.calledLate && t >= LIMIT + CALL) await E.miss('h.late', { did: `${hhmm(t)}に家を出た。店へは、だまったまま` }); } else E.good('h.time', `${hhmm(t)}に家を出た`);
  if (!st.forced) { E.bg(E.goTo([0, Math.max(E.me.z, 2.45)], 0.6)); E.bg(E.face([0, 1.4, 5], 0.6)); await E.tween(0.7, k => home.set?.('door', AJAR + k * (1 - AJAR))); await E.wait(0.25); E.bg(UI.fade?.(true, 1.2)); await E.goTo([0, 3.6], 1.3); }
  if (st.forced) sfx('doorHeavy'); const forgot = !late && !st.forced && Math.random() < 0.4 && pick(FORGOT), n = late ? 7 : 4, walk = async n => { for (let i = 0; i < n; i++) { sfx('stepStone', { volume: 0.7 - i * 0.05, pan: i % 2 ? 0.2 : -0.2 }); await E.wait(late ? 0.22 : 0.4); } };
  await walk(n); if (forgot) { await E.inner(forgot[0]); await walk(2); sfx(forgot[1]); await E.wait(0.5); await walk(2); }
  await E.inner(late ? '電車の中でも、足ぶみをした。' : ride()); await E.wait(0.5);
  st.left = true;
}
const FORGOT = [['……あ。かぎ。', 'forkPick'], ['……あ。電気。', 'tapUi'], ['……あ。金魚に、「いってきます」を言っていない。', 'fingerWater'], ['……あ。リモコンを、持ってきていた。', 'clothPut']];
/** 電車の中のひとこと。家でした事が、ついてくる */
function ride() {
  const h = st.hit, L = [h.snack && 'ポケットから、ポテチンのかけらが1つ出てきた。……見なかった事にした。', h.bed > 1 && 'まだ、ふとんの声が聞こえる。', h.daruma && 'だるまのように、ころばずに行こう。', h.fridge && 'たまごの数を、思い出している。……9こ、いや、10こ。', h.cactus > 1 && '指の先が、まだ、ちくっとする。', h.game > 1 && '頭の中で、GAME OVER の曲が鳴っている。……えんぎでもない。', h.fish && '金魚は、もう、ぜんぶ忘れているだろう。', st.X.mem.bag === 'none' && '手ぶらだ。……さいふは、ある。ポケットに、じかに。', st.X.mem.bag === 'big' && 'せなかの荷物が、電車のドアに、2回あたった。'].filter(Boolean);
  return pick(L.length && Math.random() < 0.75 ? L : ['電車の窓に、夜の町が流れていく。', '電車の窓に、すこし緊張した顔がうつっている。', 'つり革が、みんな同じほうへ、おじぎをしている。']);
}
/** ずっと動かない時：手に当たった物を着て、とび出す（店に入れない服では出ない。くつの泥は、そのまま） */
async function rush() {
  const { E, UI, mem } = st.X; if (st.leaving) return; st.leaving = st.forced = true; E.mode('still'); screen(false); await E.inner('……18時55分!?');
  E.bg(UI.fade?.(true, 0.3)); await E.wait(0.4); for (const s of ['hanger', 'cloth', 'zipper', 'clothPut']) { sfx(s); await E.wait(0.3); }
  mem.wear = { top: 'jacket', bottom: 'slacks', shoes: 'leather' }; dressed(); if (!st.has.has('bagBig')) take('bagSmall', true); await E.inner('手に当たった服を着て、とび出した。'); await leave();
}

// ================================================================ 持ち物
function take(id, on = !st.has.has(id)) {
  const { E, home, mem } = st.X, o = home.o; const set = (k, v) => { v ? st.has.add(k) : st.has.delete(k); gone(o[k], v); };
  set(id, on); if (on && id === 'bagBig') set('bagSmall', false); if (on && id === 'bagSmall') set('bagBig', false); if (id === 'coat') mem.coat = on;
  sfx(id === 'coat' ? 'cloth' : id === 'hanky' ? 'clothPut' : 'zipper'); if (!on || st.forced || st.said.has(id)) return; st.said.add(id);
  return E.inner({ hanky: 'ハンカチを、ポケットへ。', coat: '外は、もう寒そうだ。', bagSmall: 'さいふと、スマホと、すこしのよゆう。', bagBig: 'なんでも入る。テントも、たぶん。' }[id]);
}

const DREAM = [
  ['……むにゃ。……そのお皿、いただきます……。', '無礼者!! それは、わたしの皿だ!!'],
  ['……むにゃ。……おかわりは、三回まで……。', '無礼者!! それは、五回目だ!!'],
  ['……むにゃ。……もう、食べられません……。', '無礼者!! まだ、前菜だ!!'],
];

/** お題と、目の前の物のボタン（guide.js） */
function guide(X) { const g = task(X); if (g) g.ask = asks(X); return g; }
/** 物の前まで歩いて、そちらを向く */
async function nav(id) {
  const { E, home } = st.X, p = at(home.o[id]); let b = null, best = 1e9; for (let r = 0.6; r < 2; r += 0.2) for (let a = 0; a < 16; a++) { const x = p.x + Math.sin(a * 0.3927) * r, z = p.z + Math.cos(a * 0.3927) * r, s = Math.abs(r - 0.9) * 2 + Math.hypot(x, z); if (z < 2.9 && s < best && E.can(x, z)) { best = s; b = [x, z]; } }
  const me = st; E.mode('still'); try { if (b) { E.bg(E.face([b[0], E.me.h - 0.2, b[1]], 0.25)); await E.goTo(b, Math.max(0.25, E.dist(...b) / 2.2)); } await E.face(home.o[id], 0.3); } finally { if (st === me && !st.leaving) E.mode('walk'); }
}
const smart = w => w.top === 'jacket' && w.bottom === 'slacks';
/** マナーの分かれ道（guide.js の ask） */
function asks(X) {
  if (!st?.ready || st.leaving || st.out || st.phone) return null; const { E, mem, home } = X, G = X.guide, A = id => G?.asked(id), w = mem.wear, c = E.clock; if (!G) return null;
  if (!A('start')) return { id: 'start', pt: 'h.phone', q: '今夜は、ミナトさんとの、はじめてのデート。\nまず、何をする？', moves: [
    { id: 'book', label: '予約の内容を、見直す', ok: true, max: 90, run: async () => { await nav('phone'); st.page = 'book'; await phone(); } }, { id: 'sleep', label: 'あと5分だけ、寝る', max: 8, run: () => nap(), did: '予約の内容を見ないで、二度寝した' }, { id: 'pose', label: '鏡の前で、決め顔の練習', max: 8, run: async () => { await nav('mirror'); await mirror(); }, did: '予約の内容を見ないで、決め顔の練習をした' }] };
  if (c >= LIMIT + CALL && !mem.calledLate && !A('late')) return { id: 'late', pt: 'h.late', q: `もう、${hhmm(c)}。予約は、19時。\n間に合わない。どうする？`, moves: [
    { id: 'call', label: 'すぐ店に電話して、伝える', ok: true, max: 40, run: () => call() }, { id: 'run', label: '全力で走れば、ばれない', max: 14, run: () => play1(X, { sfx: 'stepWood', wait: 0.2 }, { sfx: 'stepWood', wait: 0.2 }, { sfx: 'stepWood', shake: 0.4 }, ['in', '（部屋の中を、1周して、もう、息が切れた）']), did: 'おくれるのに、店へ連絡しないことにした' }, { id: 'lie', label: '着いてから「道が混んで」', max: 14, run: () => play1(X, ['me', '道が、混んで……。いや、電車だった'], ['in', '（鏡の中の人が、首を横にふった）']), did: 'おくれるのに、言いわけだけを考えた' }] };
  if (st.open && !st.sliding && !A('dress') && !smart(w)) return { id: 'dress', pt: 'h.dress', q: mem.sawInfo ? '予約には「えりのある服で」とあった。\nどれを着ていく？' : 'デートは、フランス料理の店。\nどれを着ていく？', moves: [
    { id: 'suit', label: 'ジャケットと、長ズボン', ok: true, max: 9, later: true, run: async () => { await wear('jacket'); if (w.bottom !== 'slacks') await wear('slacks'); } }, { id: 'tee', label: '目玉やきのTシャツと、ジーンズ', max: 9, run: async () => { if (w.top !== 'tee') await wear('tee'); await wear('jeans'); }, did: 'Tシャツと穴あきジーンズで、店へ行こうとした' }, { id: 'half', label: '上はジャケット、下は短パン', max: 9, run: async () => { await wear('jacket'); if (w.bottom !== 'shorts') await wear('shorts'); }, did: '机で見えないからと、短パンで行こうとした', ex: '入口で、全身を見られる。くつろぎ着だと、入店をことわられることもある。' }] };
  if (smart(w) && !A('perfume') && st.sprays < PRESS) return { id: 'perfume', pt: 'h.perfume', q: '着がえた。棚には、香水。\nどうする？', moves: [
    { id: 'none', label: 'つけない。料理の香りが主役', ok: true, later: true, run: () => {} }, { id: 'lots', label: 'デートだから、たっぷり', max: 14, run: async () => { await nav('perfume'); for (let i = 0; i < 4 && st; i++) { E.bg(spray()); await E.wait(0.5); } }, did: '出かける前に、香水を何度もふきかけた' }, { id: 'pocket', label: 'びんを持っていき、店でつける', max: 18, run: () => GAG.leaking(X), did: '店の中で、香水をつけることにした', ex: '食事の席でつけると、まわりの料理まで、香水の味になる。つけるなら、家で、ほんの少しだけ。' }] };
  if (smart(w) && A('perfume') && !w.shoes && !A('shoes') && E.dist(at(home.o.shoesLeather).x, at(home.o.shoesLeather).z) < 1.7) return { id: 'shoes', pt: 'h.shoes', q: '革ぐつに、泥がついている。\nどうする？', moves: [
    { id: 'brush', label: 'ブラシで、さっとみがく', ok: true, max: 14, later: true, run: async () => { await brushTo(true); for (let i = 0; i < 6 && st; i++) await rub(i % 2 ? 'left' : 'right'); await brushTo(false); await wear('shoesLeather'); } }, { id: 'on', label: '足もとは、だれも見ない', max: 9, run: async () => { st.sawDirt = true; await wear('shoesLeather'); }, did: '汚れたくつのまま、はいた' }, { id: 'sandal', label: 'きれいなサンダルにする', max: 9, pt: 'h.dress', run: () => wear('sandal'), did: 'ジャケットに、サンダルをはいた', ex: '足の指が見えるくつは、ことわる店もある。革ぐつなら、安心。' }] };
  if (smart(w) && w.shoes && A('shoes') && !A('bag')) return { id: 'bag', pt: 'h.hanky', q: '外は、寒そうだ。コートは着た。\nほかに、何を持っていく？', moves: [
    { id: 'small', label: 'ハンカチと、小さなかばん', ok: true, later: true, run: async () => { take('coat', true); take('bagSmall', true); await take('hanky', true); } }, { id: 'big', label: '大きなリュックに、何でも', soft: true, run: async () => { take('coat', true); await take('bagBig', true); }, did: 'デートに、大きなリュックを背負っていく', ex: '大きな荷物は、店の入口で預けることになる。さいふとハンカチが入る、小さなかばんで足りる。' }, { id: 'none', label: '手ぶらで、身軽に', soft: true, run: async () => { take('coat', true); }, did: 'ハンカチも持たずに、手ぶらで出かける' }] };
  return null;
}
function task(X) {
  if (!st?.ready || st.leaving || st.out || st.phone) return null; const { E, home, mem } = X, w = mem.wear, o = home.o, A = id => X.guide?.asked(id), far = (id, m = 1.75) => E.dist(at(o[id]).x, at(o[id]).z) > m, off = (id, m) => far(id, m) || E.ahead(E.get(id) ?? {}) === null, go = (id, label) => ({ id: 'go.' + id, label, run: () => nav(id) }), on = (id, a, b) => () => w[SLOT[id]] === VAL(id) ? BASE[SLOT[id]] === VAL(id) ? null : b : a;
  const rubs = async () => { for (const d of ['left', 'right', 'left', 'right', 'left', 'right']) { await rub(d); if (!st) return; } }, set = smart(w) && w.shoes && w.shoes !== 'sandal';
  const sub = !mem.sawInfo ? { id: 'q.book', goal: '予約を、たしかめろ！', moves: [off('phone') && go('phone', 'スマホの所へ')] } : !smart(w) ? { id: 'q.dress', goal: '店に合う服に、着がえろ！', moves: [off('closet', 2) && go('closet', 'クローゼットの前へ')] } : !w.shoes || w.shoes === 'sandal' ? { id: 'q.shoes', goal: 'くつを、用意しろ！', moves: [off('shoesLeather', 1.6) && go('shoesLeather', '玄関へ')] } : null;
  return { id: 'home', goal: '18時半までに、家を出ろ！', sub: 'フランス料理店を、19時に予約した。\n店までは、30分', also: sub, moves: [sub?.id === 'q.book' && !smart(w) && off('closet', 2) && go('closet', 'クローゼットの前へ'), set && off('door', 1.9) && go('door', 'ドアの前へ'), ...front({
    phone: () => !far('phone') && ['スマホを見る', () => { if (!mem.sawInfo) st.page = 'book'; E.doTap('phone'); }], closet: () => st.sliding || st.open ? null : 'クローゼットを開ける',
    ...(A('dress') && !smart(w) ? { jacket: on('jacket', 'ジャケットを着る'), slacks: on('slacks', '長ズボンをはく'), jeans: on('jeans', '穴あきジーンズをはく'), shorts: on('shorts', '短パンをはく') } : {}),
    ...(A('shoes') && (!w.shoes || w.shoes === 'sandal' || st.brush) ? { sneaker: on('sneaker', '運動ぐつをはく'), sandal: on('sandal', 'サンダルをはく'), shoesLeather: () => st.brush ? [st.shine < 1 ? 'ごしごし、みがく' : 'ブラシをもどす', () => st.shine < 1 ? rubs() : brushTo(false)] : on('shoesLeather', '革ぐつをはく')(), brush: () => st.brush || st.shine >= 1 ? null : ['ブラシを、革ぐつへ', () => brushTo(true)] } : {}),
    door: () => sub && sub.id !== 'q.book' ? null : st.ajar ? 'これで、出発する' : 'ドアを開ける',
  }, 3)] };
}

export default {
  guide, id: 'home', name: '家を出る前', clock: WAKE,

  async start(X) {
    const { E, UI, home, mem } = X, o = home.o;
    st = { X, said: new Set(), has: new Set(), stops: [], puffs: new Set(), things: [], shine: 0, sprays: 0, unread: true, sky: pick(SKY), hit: {}, looks: {}, anchors: {}, walk: 0, cv: 0, phoneHome: o.phone?.position.clone(), phoneRot: o.phone?.rotation.z, brushHome: o.brush?.position.clone(), auto: null, dv: 0 };
    st.ad = pick(ADS)();
    st.msgs = [{ t: 17 * 60 + 14, text: 'たのしみにしています。えびは大丈夫ですが、くるみだけ苦手で……。小さなかけらでも、だめなんです。' }, { t: WAKE, text: pick(['今日は、お招きありがとうございます。朝から、そわそわして、もう3回着がえました。', '今日は、よろしくお願いします。おひるを、すこしだけにしておきました。', '今日は、ありがとうございます。いま、鏡の前で、「こんばんは」の練習をしています。']) }];
    Object.assign(mem, { wear: { ...BASE }, shine: 0, sprays: 0, hanky: false, coat: false, bag: 'none', leftAt: null, calledLate: false, sawInfo: false, sawMsg: false, silent: false }); delete mem.lateSaid; delete mem.calledEarly; delete mem.replied; delete mem.allergyTold;
    E.clock = WAKE; E.rate = 0; E.place('home', { yaw: 0.2, pitch: 0.45 }); E.mode('still'); E.me.h = 0.75; home.set?.('door', 0); home.set?.('closet', 0); home.set?.('shine', 0); home.set?.('clock', WAKE); dressed(); X.snd?.ambience?.('home'); screen(false);
    const fg = buildFridge(); fg.userData.door.rotation.y = 0; if (fg.parent !== home.g) { home.g.add(fg); home.solid?.push({ x0: 2.13, x1: 2.6, z0: 0.72, z1: 1.24 }); }

    const add = (id, h, obj = o[id]) => { if (!obj) return null; for (const k of ['tap', 'swipe', 'start']) { const f = h[k]; if (f) h[k] = (...a) => st && !st.leaving && f(...a); } const t = E.thing(id, obj, h); st.things.push(t); return t; };
    add('phone', { reach: 6, tap: phone });
    add('clock', { reach: 7, tap: () => { const n = st.hit.clock = (st.hit.clock ?? 0) + 1; return E.inner(`${hhmm(E.clock)}。${['……ねこの目が、右、左。', '……しっぽが、せかしてくる。', '……ねこは、おくれた事がない。'][(n - 1) % 3]}`); } });
    add('mirror', { reach: 3, tap: mirror });
    const cl = ['jacket', 'tee', 'slacks', 'jeans', 'shorts'].map(id => add(id, { on: false, first: 40, tap: () => wear(id) })).filter(Boolean);
    for (const p of PROPS) { const [id, xyz, r] = p, a = st.anchors[id] = new THREE.Object3D(); a.position.set(...xyz); home.g.add(a); const t = add('p.' + id, { at: xyz, r, first: { chair: 55, cushion: -2 }[id] ?? -14, reach: 2.4, tap: () => touch(p) }, a); if (id === 'cap') { t.on = false; cl.push(t); } }
    add('closet', { async tap() { if (st.sliding) return; st.sliding = true; st.rattle = false; const a = st.open ? 1 : 0; st.open = !st.open; sfx('curtain', { volume: 0.6 }); if (!st.open) cl.forEach(t => { t.on = false; }); try { await E.tween(0.55, k => home.set?.('closet', a + (1 - 2 * a) * k)); } finally { if (st) st.sliding = false; } if (st.open) cl.forEach(t => { t.on = true; }); } });
    add('perfume', { tap: spray });
    for (const id of ['hanky', 'coat', 'bagSmall', 'bagBig']) add(id, { tap: () => take(id) });
    add('sneaker', { reach: 2.4, tap: () => wear('sneaker') }); add('sandal', { reach: 2.4, tap: () => wear('sandal') });
    add('shoesLeather', { reach: 2.4, tap: async () => { if (st.brush) await brushTo(false); await wear('shoesLeather'); }, swipe: rub });
    add('brush', {
      reach: 2.4, drag: true, hold: 1.2, tap: () => brushTo(!st.brush), start() { if (st.X.mem.wear.shoes === 'leather') { st.X.mem.wear.shoes = null; st.reshoe = true; dressed(); } },
      move(i) { if (i.over() !== 'shoesLeather') return; const v = Math.hypot(i.vx, i.vy); if (v < 1.5) return; st.rubT = (st.rubT ?? 0) + i.dt; if (st.rubT > 0.2) { st.rubT = 0; sfx('brush'); scrub(0.09, Math.sign(i.vx) || 1); } },
      drop(i) { if (i.over === 'shoesLeather') scrub(0.05); if (i.over === 'shoesLeather' || Math.hypot(i.p[0] - at(o.shoesLeather).x, i.p[2] - at(o.shoesLeather).z) < 0.35) { st.brush = false; bg(brushTo(true)); if (st.reshoe) { st.reshoe = false; st.X.mem.wear.shoes = 'leather'; dressed(); } return true; } st.brush = false; const b = o.brush, a = b.parent.worldToLocal(at(b)); bg(E.tween(0.25, k => b.position.lerpVectors(a, st.brushHome, k))); if (st.reshoe) { st.reshoe = false; st.X.mem.wear.shoes = 'leather'; dressed(); } return true; },
    });
    add('door', { reach: 1.9, tap: door });
    UI.fade?.(true, 0)?.catch?.(() => {});
  },

  async run(X) {
    const { E, UI, home, mem } = X, bgm = p => E.bg(p);
    // 夢の中で、だれかにどなられて、とび起きる（操作できるまで5秒ほど）→ 画面のはしで、スマホがふるえて光る
    const [zz, roar] = pick(DREAM); bgm(UI.fade?.(true, 0.01)); bgm(E.inner(zz, 1.2)); await E.wait(1.35);
    UI.line?.('夢の中の、だれか', roar, 1.4); audio.play('shout', { volume: 0.7 }); shake(0.9); await E.wait(1.4);
    bgm(UI.fade?.(false, 0.12)); shake(0.5); sfx('cloth'); await E.wait(0.3); bgm(UI.fade?.(true, 0.08)); await E.wait(0.14); bgm(UI.fade?.(false, 0.2)); await E.wait(0.1);
    bgm(E.inner(pick(['……はっ。夢か。……18時、5分!?', '……はっ。夢だ。……だれだ、いまの。', '……はっ。夢か。……まだ、耳が、じんじんする。']))); bgm(E.height(1.55, 0.9)); bgm(buzz('ミナトさん', 0.012)); await E.turn(0.2, -0.2, 0.9);
    for (const id of ['h.phone', 'h.dress', 'h.shoes', 'h.perfume', 'h.hanky', 'h.time']) E.arm(id);
    E.mode('walk'); E.idle = 0; st.ready = true;
    // 手に取るまで、ふるえるたびに、机の上を少しずつ歩いていく
    bgm((async () => { for (let n = 1; !st.sawPhone && !st.leaving; n++) { await E.until(() => st.sawPhone, n < 6 ? 2 : 8); if (st.sawPhone || st.leaving) break; await buzz('ミナトさん', n < 7 ? 0.02 : 0); if (st.sawPhone) break; if (n === 3) bgm(E.inner('スマホが、ふるえながら、机の上を歩いている。')); if (n === 7) bgm(E.inner('スマホが、机のはしで、ふみとどまっている。')); } })());
    bgm((async () => { await E.wait(1.3); if (!st.phone) await E.inner('今夜は……ミナトさんとの、はじめてのデートだ！'); })());
    bgm(E.until(() => st.sawPhone || st.ajar, 40).then(() => { if (!st.out) E.rate = RATE; }));

    // 鏡の前のおじぎ、だれもいない部屋でのひとりごと
    E.onAct = async id => { const m = home.o.mirror && E.near(home.o.mirror, 2) && E.looking(home.o.mirror, 40); if (id === 'bow') await E.inner(m ? '鏡の中の人も、ふかぶかと頭を下げた。' : pick(['床に、ポテチンのかけらが見えた。', '部屋に、頭を下げた。いつも、お世話になっています。'])); if (id === 'hand') await E.inner(m ? '鏡の中の人も、手をあげた。ハイタッチは、できない。' : pick(['手をあげた。だれも、あててくれない。', '手をあげた。タクシーは、来ない。部屋だから。'])); };
    E.onTalk = async id => { const t = { name: 'うん。声は、ちゃんと出る。', kanpai: 'まだ、早い。', onegai: '……だれに？', arigato: '部屋に、お礼を言った。', kaikei: 'ここは、無料だ。', oishii: st.hit.snack ? 'ポテチンの事だ。' : 'まだ、なにも食べていない。', dozo: '空気が、お先に通った。', nani: 'わたしの部屋だ。……たぶん、全部。', nigate: '早起きが、苦手だ。', sumimasen: '部屋に、あやまった。心あたりは、ある。', sekihazusu: '席も、わたししか、いない。', fufu: 'ほこりが、まった。' }[id]; if (!t) return false; await E.wait(0.7); await E.inner(t); };

    // 世界は、かってに進む
    const said = new Set(), once = (k, f) => { if (!said.has(k)) { said.add(k); return f(); } }, go = 18 * 60 + 15 + Math.random() * 3, ev = 18 * 60 + 8.5 + Math.random() * 4, happen = pick(HAPPEN); let lx = E.me.x, lz = E.me.z, hum = Math.random() * 5 | 0; st.quiet = 0;
    st.stops.push(E.every(0.5, () => {
      if (!st || st.out) return; home.set?.('clock', E.clock); indoors(); doorway(); const c = E.clock, d = E.dist(lx, lz); if (d < 3) st.walk += d; lx = E.me.x; lz = E.me.z;
      if (c >= LAST) { E.clock = LAST; E.rate = 0; } else if (E.rate) E.rate = c > LIMIT + CALL && E.idle > 30 && !st.phone && !UI.isOpen?.() ? RATE * 4 : RATE; // おくれが決まって、だれもさわっていない時は、早く流す
      if (c > ev && !st.phone && !st.buzzing && !st.nap && !st.leaving && !UI.isOpen?.()) once('ev', () => bg(happen()));
      if (c > go) once('go', () => mail(pick(['いま、家を出ました。たのしみで、早く着きそうです。', 'いま、駅です。かいだんを、2回まちがえました。', '電車に乗りました。おなかが、もう鳴っています。'])));
      if (c > LIMIT) once('late', () => { if (mem.sawInfo || st.sawMap) bg(E.inner('18時半を、すぎた。……店まで、30分。')); });
      if (c >= LIMIT + CALL) E.arm('h.late');
      if (c > 18 * 60 + 44) once('near', () => mail('もうすぐ、お店の前です。ゆっくりで、だいじょうぶですよ。'));
      if (st.leaving || UI.isOpen?.() || st.phone) { st.quiet = 0; return; }
      st.quiet = E.idle < 1 ? 0 : st.quiet + 0.5; if (c >= LAST && E.idle > 20) { bg(rush()); return; }
      if (st.quiet >= 45) { st.quiet = 0; if (!mem.sawMsg && st.msgs.length < 5) mail(pick(['19時に、お店の前で。', '今日のお店、はじめてです。どんな所でしょう。'])); else bg(E.inner(['となりの部屋から、ドライヤーの音がする。だれかも、出かけるらしい。', '窓の外が、すこし暗くなった。', '時計の音が、やけに大きい。', 'ねこの時計が、こちらを見て、目をそらした。', '金魚が、こちらを心配している。……ように見える。'][hum++ % 5])); }
    }));
    await E.until(() => st.left);
  },

  end(X) {
    if (!st) return; const o = X.home.o; st.stops.forEach(f => f()); [...st.puffs].forEach(f => f()); st.things.forEach(t => t.remove()); X.E.rate = 0; X.E.onAct = X.E.onTalk = null; X.UI.vignette?.(0);
    if (o.brush && st.brushHome) o.brush.position.copy(st.brushHome); if (o.perfume?.pump && st.pumpY !== undefined) o.perfume.pump.position.y = st.pumpY;
    for (const k of [...Object.keys(SLOT), 'hanky', 'coat', 'bagSmall', 'bagBig', 'phone']) gone(o[k], false); for (const a of Object.values(st.anchors)) a.removeFromParent(); if (glowM) { glowM.visible = false; glowM.removeFromParent(); }
    if (o.phone && st.phoneHome) { o.phone.position.copy(st.phoneHome); o.phone.rotation.z = st.phoneRot; } screen(true);
    X.home.set?.('door', 0); X.home.set?.('closet', 0); st = null;
  },

  /** 試験用。ok＝きちんと、bad＝全部まちがえる、idle＝なにもしない（世界がどう進むか）、late＝おくれて電話する */
  async bot(X, mode) {
    const { E, home } = X, o = home.o; await E.until(() => st?.ready, 60); if (!st || mode === 'idle') return; st.auto = [];
    const to = async id => { if (!o[id]) return; const p = at(o[id]); let b = null, best = 1e9; for (let r = 0.6; r < 2; r += 0.2) for (let a = 0; a < 16; a++) { const x = p.x + Math.sin(a * 0.3927) * r, z = p.z + Math.cos(a * 0.3927) * r, s = Math.abs(r - 0.9) * 2 + Math.hypot(x, z); if (z < 2.9 && s < best && E.can(x, z)) { best = s; b = [x, z]; } } if (b) { const d = E.dist(...b); await E.goTo(b, Math.max(0.3, d / 1.5)); } await E.face(o[id], 0.4); };
    const tap = async (id, sec = 1.2) => { await to(id); E.doTap(id); await E.wait(sec); };
    const look = async (...ids) => { st.auto = ids; await tap('phone', 1); await E.until(() => !st?.phone, 40); await E.wait(1); };
    if (mode === 'late') while (E.clock < LIMIT + 2) await E.wait(2);
    if (mode === 'ok' || mode === 'late') {
      await look('msg', 'reply', 'top', 'book', 'top', 'map', 'top', 'close'); await tap('closet'); await tap('jacket', 2); await tap('slacks', 2); await tap('mirror', 2);
      await tap('perfume', 2); await tap('hanky'); await tap('coat'); await tap('bagSmall'); await tap('brush'); await to('shoesLeather'); for (let i = 0; i < 7; i++) { E.doSwipe('shoesLeather', i % 2 ? 'left' : 'right'); await E.wait(0.5); }
      await tap('shoesLeather', 2); if (mode === 'late') { await look('book', 'call'); await tap('shoesLeather', 2); } await tap('door'); await tap('door');
    } else {
      await look('ad', 'top', 'close'); for (let i = 0; i < 3; i++) await tap('door', 2); await tap('sandal'); for (let i = 0; i < 2; i++) await tap('door', 1); await E.until(() => !st?.leaving, 30); await E.wait(0.5);
      await tap('closet'); await tap('jacket'); await tap('jeans'); await tap('mirror', 2); for (let i = 0; i < 6; i++) await tap('perfume', 0.8); await tap('bagBig'); await tap('sneaker', 1); await tap('door', 1); await tap('door', 1); await E.until(() => !st?.leaving, 30);
      await tap('slacks'); await tap('mirror', 1); for (const p of PROPS) for (let i = 0; i < 3; i++) { E.doTap('p.' + p[0]); await E.wait(0.5); } while (E.clock < LIMIT + 6) await E.wait(2); await tap('shoesLeather', 2); await tap('door'); await tap('door');
    }
  },
};
