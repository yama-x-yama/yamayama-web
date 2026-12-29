// 最初の画面：夜の縁日の道 → 屋台（射的）でステージを選ぶ
//   const r = await title({ skipIntro, start: 'jp', motion })  → { stall: 'jp', stage: 'giri' }
//   スマホやPCで「視差効果を減らす」を選んでいる人には、登場の動きを出さない（motion: true なら必ず出す）
import { THREE, G, part, group, flat, toon, bake, canvasTex } from './toon.js';
import * as P from './people.js';
import { R, S, cam, hemi, sun, view, cut, move, tween, wait, ease, onFrame, addDoll, dolls, hands, pose, shake, CANCEL } from './core.js';
import { $, T, icon, panel, flash, stamp, shout, say, hush, show } from './ui.js';
import { audio } from './audio.js';

// ================================================================ 言葉とステージ
// 1つのステージ：[名前, 絵の種類, 遊べるときの番号]
const JP = [
  ['家と\n親せき', [['初詣', 'hatsumode', 'hatsumode'], ['お正月', 'newyear', 'shogatsu'], ['引っ越し', 'move', 'hikkoshi'], ['お茶会', 'tea', 'ochakai'], ['義実家', 'giri', 'giri'], ['お見舞い', 'mimai', 'mimai'], ['花火', 'fireworks', 'fireworks'], ['スマホ', 'phone', 'sumaho'], ['同窓会', 'reunion', 'reunion']]],
  ['食べる', [['ラーメン', 'ramen', 'ramen'], ['居酒屋', 'izakaya', 'izakaya'], ['そば屋', 'soba', 'soba'], ['焼き肉', 'yakiniku', 'yakiniku'], ['すし屋', 'sushi', 'sushi'], ['なべ', 'nabe', 'nabe'], ['イタリアン', 'italian', 'italian'], ['レストラン', 'restaurant', 'restaurant'], ['バイキング', 'buffet', 'buffet']]],
  ['仕事', [['面接', 'interview', 'interview'], ['会議', 'meeting', 'meeting'], ['エレベーター', 'elevator', 'elevator'], ['タクシー', 'taxi', 'taxi'], ['会社訪問', 'meishi', 'office'], ['電話番', 'office', 'denwa'], ['ネット会議', 'webmeet', 'webmeet'], ['飲み会', 'nomikai', 'nomikai'], ['ゴルフ', 'golf', 'golf']]],
  ['お祝いと\nお悔やみ', [['出産祝い', 'baby', 'baby'], ['七五三', 'shichigosan', 'shichigosan'], ['卒業式', 'sotsugyo', 'sotsugyo'], ['お葬式', 'soshiki', 'soshiki'], ['結婚式', 'wedding', 'wedding'], ['法事', 'hoji', 'hoji'], ['還暦', 'kanreki', 'kanreki'], ['新築祝い', 'house', 'shinchiku'], ['お中元', 'gift', 'gift']]],
];
const EN = [['', [['ONSEN', 'onsen', 'onsen'], ['SUSHI', 'sushi', 'sushi-en'], ['SHRINE', 'hatsumode', 'shrine-en'], ['RAMEN', 'ramen', 'ramen-en'], ['TRAIN', 'train', 'train'], ['TAXI', 'taxi', 'taxi-en'], ['RYOKAN', 'ryokan', 'ryokan-en'], ['IZAKAYA', 'izakaya', 'izakaya-en'], ['TEA', 'tea', 'tea-en']]]];
const COL = ['#1457d6', '#5b3a8f', '#ff7a1a', '#0c9a43', '#e3122d', '#2793b8', '#241c5a', '#d83a7c', '#a8322a'];

const L = {
  jp: {
    back: 'もどる', fire: '撃つ！', soon: '準備中', open: 'はじめて！', tried: '挑戦中', clear: 'クリア！', now: 'はじめてのステージ', count: p => `呼び名 ${p.got}／${p.all}`, later: 'このステージは準備中', rude: '無礼者！！', bun: 'おだんご発射！',
    miss: ['びくともせず！', 'よけられた！', 'はね返された！'], talk: ['まだ準備中です。', '気が早い！', '1発100円です。', 'ものは大切に！'], angry: ['先生を撃たない！', 'メガネはやめて！', 'わたしの髪が！'], go: '行ってらっしゃい！',
  },
  en: {
    back: 'BACK', fire: 'SHOOT!', soon: 'SOON', open: 'NEW!', tried: 'TRY AGAIN', clear: 'CLEAR!', now: 'NEW STAGE', count: p => `TITLES ${p.got}/${p.all}`, later: 'COMING SOON', rude: 'RUDE!!', bun: 'BUN AWAY!',
    miss: ['NO EFFECT!', 'IT DODGED!', 'BOUNCED!'], talk: ['Not open yet.', 'Patience!', '100 yen a shot.', 'Be nice to it!'], angry: ['Not the teacher!', 'Not my glasses!', 'My hair!'], go: 'Good luck!',
  },
};
const D = {
  sub: '楽しくマナーを勉強', hint: '屋台を選んでね', hb: 'レストラン', hbNote: '食事のマナー、42問', zukan: '図鑑', who: '講師', how: '遊び方', jpSign: '日本の作法', jpTop: '上級者むけ', jpNote: '日本人も意外と知らない', noren: '日本作法', enSign: 'JAPAN MANNERS', enTop: 'For Travelers', enNoren: 'WELCOME', nobori: ['射的', '礼儀'],
  street: ['姿勢！', 'くつ、そろえた？', '見てますよ。', 'おじぎ、浅い！'],
  who1: 'きびしい先生', sel: '選択中', others: ['紳士', '着物の師範', '侍', '体育教師', '忍者', '雷さま', '元CA風', 'さわやか講師'], whoH: '講師を選ぶ',
  howT: ['屋台で、行きたい場所を撃つ。', 'マナーの問題に、時間内に答える。', 'まちがえると、講師がとんでもない所から来る。'],
  setH: '設定', setHE: 'SETTINGS', snd: '音', sndE: 'Sound', calm: '画面のゆれを減らす', calmE: 'Less screen shake', closeE: 'Close', made: '使っているもの', madeE: 'Credits',
  credit: ['3D：Three.js（MIT License）', '曲：ロッシーニ、ボッケリーニ、グリーグ、オッフェンバック、ヴェルディ、ヘンデル、ショパン、ベートーヴェン（録音は使わず、自作の演奏）', '人形、家、効果音：自作', '文字：Dela Gothic One（SIL OFL）'],
  creditE: ['3D: Three.js (MIT License)', 'Music: Rossini, Boccherini, Grieg, Offenbach, Verdi, Handel, Chopin, Beethoven (our own synth versions)', 'Dolls, houses, sounds: made by us', 'Font: Dela Gothic One (SIL OFL)'],
};
/** この画面で使う文字（フォントを作るときに読む） */
export const TEXT = ['無礼者！', 'マナーサバイバル', 'EN', 'とじる', ...[...JP, ...EN].flatMap(([c, l]) => [c, ...l.map(s => s[0])]), ...[L.jp, L.en, D].flatMap(o => Object.values(o).flat())];

// 画面のゆれを減らす設定（ゲーム全体に効く）
const CALM = 'bureimono.calm';
let calm = false; try { calm = localStorage.getItem(CALM) === '1'; } catch { /* 読めなくてもよい */ }
onFrame(() => { if (calm) { view.shake = 0; view.sway = 0; } });
const setCalm = v => { calm = v; view.sway = v ? 0 : 1; try { localStorage.setItem(CALM, v ? '1' : '0'); } catch { /* 保存できなくてもよい */ } };

// ================================================================ 道具
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0);
const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.random() * a.length | 0];
const STOP = Symbol('stop');
/** 待たずに動かす */
const bg = p => { p?.catch?.(e => { if (e !== CANCEL && e !== STOP) console.error(e); }); };
const FONT = '"Dela", "Hiragino Sans", sans-serif';
/** 太い字。max に入るまで小さくする */
function txt(c, t, x, y, size, max, fill) {
  let s = size; c.font = `${s}px ${FONT}`; while (c.measureText(t).width > max && s > 8) c.font = `${--s}px ${FONT}`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fill; c.fillText(t, x, y);
}
const sign = (w, h, draw, o = {}) => new THREE.MeshBasicMaterial({ map: canvasTex(w, h, draw), ...o });
const plane = (par, w, h, m, p, r) => part(par, new THREE.PlaneGeometry(w, h), m, { p, r, line: 0 });
/** 絵の一部（cols×rows の左上から i 番目）だけを貼る板 */
function tile(par, w, h, m, i, cols, rows, p) {
  const o = plane(par, w, h, m, p), uv = o.geometry.attributes.uv, x = i % cols, y = rows - 1 - (i / cols | 0);
  for (let k = 0; k < 4; k++) uv.setXY(k, (uv.getX(k) + x) / cols, (uv.getY(k) + y) / rows);
  return o;
}
const isLive = (o, root) => { while (o && o !== root) { if (o.userData.live) return true; o = o.parent; } return false; };
/** bake のあと、影のない色（flat）も1つにまとめる */
function pack(root) {
  bake(root); root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), list = [], pos = [], col = [], idx = [], v = V3(0, 0, 0);
  root.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial && !o.material.map && !o.material.transparent && !isLive(o, root)) list.push(o); });
  for (const o of list) {
    const P0 = o.geometry.attributes.position, m = inv.clone().multiply(o.matrixWorld), n = pos.length / 3, c = o.material.color, ix = o.geometry.index;
    for (let i = 0; i < P0.count; i++) { v.fromBufferAttribute(P0, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
    for (let i = 0; i < (ix ? ix.count : P0.count); i++) idx.push(n + (ix ? ix.getX(i) : i));
    o.parent.remove(o);
  }
  if (list.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    root.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })));
  }
  return root;
}
/** 人形の部品をまとめて軽くする。frozen：顔も固める（遠くを歩く客） */
function slim(d, frozen) {
  const live = o => { if (o) o.userData.live = true; };
  d.root.traverse(o => { if (o.isMesh && o.material.vertexColors) live(o); }); // もうまとめてある物は、色が消えないようにさわらない
  if (frozen) {
    for (let i = 0; i < 8; i++) d.update(0.05);
    const kill = []; d.root.traverse(o => { if (!o.visible) kill.push(o); }); kill.forEach(o => o.parent?.remove(o));
    d.root.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial) o.material = toon(o.material.color.getHex()); });
  } else { d.eyes.forEach(e => { live(e.g); live(e.brow); }); live(d.mouth); }
  live(d.bun); live(d.head); live(d.neck); live(d.body); d.legs?.forEach(live);
  if (d.bun) bake(d.bun);
  bake(d.head); bake(d.neck);
  for (const a of d.arms) { live(a.sh); if (!frozen) { live(a.el); live(a.hand); live(a.finger); bake(a.hand); bake(a.el); } bake(a.sh); }
  bake(d.body); d.legs?.forEach(l => bake(l)); bake(d.root);
  return d;
}
/** 自分たちで作った形と絵だけを捨てる（共通の図形は残す） */
function trash(root) {
  root.traverse(o => { if (!o.isMesh) return; const g = o.geometry, m = o.material; if (!g.attributes.uv || g.type === 'PlaneGeometry') g.dispose(); if (m.map && !m.map.isRenderTargetTexture) m.map.dispose(); if (m.map || m.vertexColors) m.dispose(); });
  root.parent?.remove(root);
}
const glowTex = () => canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#ffffff66'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
/** 光のすじ（dots：花火／なし：命中） */
const rays = (n, dots) => canvasTex(512, 512, c => {
  c.translate(256, 256); c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    c.save(); c.rotate(i / n * Math.PI * 2);
    if (dots) { c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = 11; c.beginPath(); c.moveTo(0, -70); c.lineTo(0, -150); c.stroke(); c.beginPath(); c.arc(0, -186, 13, 0, 7); c.fill(); if (i % 2) { c.beginPath(); c.arc(0, -232, 10, 0, 7); c.fill(); } }
    else { c.beginPath(); c.moveTo(-26, -95); c.lineTo(26, -95); c.lineTo(0, i % 2 ? -175 : -245); c.closePath(); c.fillStyle = i % 2 ? '#fff' : '#ffd800'; c.lineWidth = 11; c.strokeStyle = '#1a1410'; c.stroke(); c.fill(); }
    c.restore();
  }
});
const lantern = (par, p, s = 1, c = 0xff5a3a) => {
  const g = group(par, p); g.scale.setScalar(s);
  part(g, G.sphere(0.2, 14), c, { s: [1, 1.2, 1], flat: true }); part(g, G.sphere(0.13, 12), 0xffb04a, { p: [0, 0, 0.085], s: [1, 1.2, 1], flat: true, line: 0 });
  for (const y of [-0.22, 0.22]) part(g, G.cyl(0.11, 0.11, 0.05, 12), 0x1a1410, { p: [0, y, 0], line: 0 });
  return g;
};

// ================================================================ 小さなプレビュー（ステージの絵）
const H = P.hair, INK = 0x2b211c;
function scene3(kind, live) {
  const s = new THREE.Scene(), st = group(s), c = new THREE.PerspectiveCamera(42, 1.11, 0.1, 60), ds = [];
  s.add(new THREE.HemisphereLight(0xffffff, 0xc9b08a, 1.7)); const q = new THREE.DirectionalLight(0xfff2d8, 2); q.position.set(-3, 5, 4); s.add(q);
  let at = [0, 1.05, 0], act = null; c.position.set(0, 1.3, 2.7);
  const see = (p, a) => { c.position.set(...p); at = a; };
  const bk = (sky, floor) => { s.background = new THREE.Color(sky); plane(st, 40, 40, flat(floor), [0, 0, 0], [-Math.PI / 2, 0, 0]); };
  const put = (d, p, ry = 0, m = 'shock', set) => { d.root.position.set(...p); d.root.rotation.y = ry; s.add(d.root); d.mood = m; d.look = c.position; if (set) d.set(set, true); d.y0 = p[1]; ds.push(d); return d; };
  const man = (top, hr, hc, p, ry, m, set, o = {}) => put(P.doll({ keep: true, top, hair: H[hr], hairColor: hc, bottom: 0x35507a, ...o }), p, ry, m, set);
  const B = (w, h, d, col, p, r, o) => part(st, G.box(w, h, d), col, { p, r, ...o }), O = (r, col, p, sc, o) => part(st, G.sphere(r, 14), col, { p, s: sc, ...o }), Y = (a, b, h, col, p, r, o) => part(st, G.cyl(a, b, h, 18), col, { p, r, ...o });
  const FWD = { lx: -1.2, rx: -1.2, le: -0.5, re: -0.5 }, PRAY = { lx: -1.2, rx: -1.2, le: -1.2, re: -1.2, lz: 0.34, rz: -0.34 }, ARM = { rx: -2.3, re: -0.4, rz: 0.2 }, BOW = { bow: 0.5, lx: -1.0, rx: -1.0, le: -0.4, re: -0.4 };
  const hold = (d, geo, col, o) => part(d.arms[1].hand, geo, col, o), beer = d => { hold(d, G.cyl(0.085, 0.075, 0.22, 12), 0xffc13a, { p: [0, -0.1, 0.07], r: [2.3, 0, 0] }); hold(d, G.cyl(0.09, 0.09, 0.06, 12), 0xffffff, { p: [0, -0.19, -0.02], r: [2.3, 0, 0] }); };
  const torii = z => { for (const a of [-1, 1]) Y(0.14, 0.17, 3, 0xe0402c, [a * 1.1, 1.5, z]); B(3.4, 0.24, 0.3, 0xe0402c, [0, 2.75, z]); B(3.7, 0.1, 0.36, 0x2b2b33, [0, 2.92, z]); B(2.6, 0.18, 0.24, 0xe0402c, [0, 2.25, z]); };
  const table = (y = 0.72, w = 3, col = 0xb56a38, z = 0.35) => B(w, 0.1, 0.8, col, [0, y, z]), wall = (col, z = -1.2) => B(6, 4, 0.05, col, [0, 1.8, z], null, { line: 0 });
  const bowl = (x, y, z, k, out, soup) => { part(st, G.lathe([[0, 0], [0.12, 0], [0.14, 0.05], [0.28, 0.16], [0.33, 0.32], [0.29, 0.32], [0.2, 0.14], [0, 0.08]]), out, { p: [x, y, z], s: k }); Y(0.285, 0.285, 0.01, soup, [x, y + 0.27 * k, z], null, { line: 0 }).scale.set(k, 1, k); };
  const RX = [Math.PI / 2, 0, 0];
  ({
    giri() { // 義実家：ふすまのすき間から講師
      bk(0x2b2320, 0xb9c27a); for (const x of [-1.42, 1.42]) { B(1.7, 2.2, 0.06, 0xf3ead2, [x, 1.1, -1.7]); for (let k = 0; k < 3; k++) O(0.16, 0x7fa06a, [x + (k - 1) * 0.3, 0.75 + k * 0.2, -1.66], [1.5, 0.6, 0.1]); } B(5, 0.14, 0.12, 0x5f3820, [0, 2.24, -1.66]); B(5, 1, 0.06, 0xe2cf9b, [0, 2.8, -1.7]);
      put(P.makeFather({ keep: true }), [-0.66, 0.1, -0.5]); put(P.makeMother({ keep: true }), [0.02, 0.1, -0.5]); put(P.makeGranny({ keep: true }), [0.66, 0.1, -0.45]); part(st, G.round(2.5, 1.0, 0.09, 0.1), 0xb56a38, { p: [0, 0.46, 0.35], r: [-Math.PI / 2, 0, 0] }); for (const x of [-0.6, 0, 0.6]) Y(0.055, 0.045, 0.1, 0xf4efe2, [x, 0.56, 0.3]);
      const e = put(P.makeSensei({ keep: true }), [0, 0.1, -2.1], 0, 'angry'); e.root.scale.setScalar(1.15); e.point(); e.snappy = 11; act = t => { e.root.position.y = 0.08 + Math.max(0, Math.sin(t * 2.4)) * 0.24; };
      see([0, 1.3, 2.2], [0, 1.03, -0.5]);
    },
    hatsumode() { bk(0xa7def0, 0xcfc9b8); torii(-1.6); man(0x3a6fb5, 'short', INK, [-0.36, 0, 0], 0.2, 'shock', PRAY); man(0xe06a9a, 'bob', 0x54382b, [0.4, 0, -0.1], -0.2, 'glare'); },
    newyear() { bk(0xe8573d, 0xb9c27a); wall(0xe8573d); B(0.7, 0.24, 0.6, 0xc98a52, [-0.5, 0.5, 0.1]); O(0.33, 0xfffdf5, [-0.5, 0.75, 0.1], [1, 0.55, 1]); O(0.24, 0xfffdf5, [-0.5, 0.98, 0.1], [1, 0.55, 1]); O(0.12, 0xff9a1f, [-0.5, 1.17, 0.1]); const d = put(P.makeNiece({ sit: false, keep: true }), [0.5, 0.12, 0], -0.15, 'happy', FWD); d.root.scale.setScalar(1.05); hold(d, G.box(0.24, 0.34, 0.02), 0xffffff, { p: [-0.15, -0.1, 0.05], r: [-1.6, 0, 0] }); },
    move() { bk(0xf2dcae, 0xc98a52); for (const [x, y, z] of [[-0.85, 0.3, -0.5], [-0.8, 0.88, -0.5], [0.9, 0.3, -0.4]]) { B(0.62, 0.56, 0.56, 0xd2a063, [x, y, z]); B(0.63, 0.1, 0.57, 0xf0dfae, [x, y, z], null, { line: 0.3 }); } man(0x4aa36a, 'short', INK, [0.05, 0, -0.2], 0, 'shock', FWD); B(0.6, 0.44, 0.4, 0xd2a063, [0.05, 0.98, 0.36]); },
    tea() { bk(0x8a9a68, 0xb9c27a); man(0x2f6b4a, 'bun', INK, [0, 0, -0.5], 0, 'glare', null, { sit: true, bottom: 0x24523a }); bowl(0, 0.24, 0.5, 0.95, 0x2a2422, 0x7fb03f); Y(0.03, 0.03, 0.5, 0xf0dfae, [0.62, 0.5, 0.3], [0, 0, -0.3]); see([0, 1.2, 1.95], [0, 0.68, 0]); },
    mimai() { bk(0xd6eef0, 0xe8e4da); B(2, 0.5, 1.2, 0xffffff, [0, 0.45, -0.3]); B(2.05, 0.24, 0.9, 0x8fc3e0, [0, 0.72, 0]); put(P.makeGranny({ keep: true }), [-0.1, 0.62, -0.62]); for (const a of [-0.2, 0, 0.2]) O(0.14, a ? 0xffd83a : 0xe8453c, [0.74 + a, 1.55 - Math.abs(a), 0.35]); part(st, G.cone(0.18, 0.5), 0x7fae4a, { p: [0.74, 1.2, 0.35], r: [Math.PI, 0, 0] }); },
    fireworks() { bk(0x1b2150, 0x2b3560); for (const [x, y, k] of [[-0.75, 2.1, 0xffd83a], [0.8, 2.35, 0xff6a8a], [0.05, 2.75, 0x6adcff]]) for (let i = 0; i < 12; i++) part(st, G.cap(0.035, 0.28, 6), k, { p: [x + Math.cos(i * 0.5236) * 0.42, y + Math.sin(i * 0.5236) * 0.42, -2], r: [0, 0, i * 0.5236 - Math.PI / 2], flat: true, line: 0 }); man(0x4a5fc0, 'short', INK, [-0.4, 0, 0], 0.2); man(0xe8623c, 'twin', 0x3a2620, [0.4, 0, 0], -0.2); at = [0, 1.4, 0]; },
    phone() { bk(0xf3a7bd, 0xe58aa6); const d = man(0xffc72e, 'bob', 0x54382b, [0, 0, 0], 0.1, 'shock', { rx: -2.3, rz: 0.5, re: -1.7 }); hold(d, G.round(0.14, 0.3, 0.05, 0.03), 0x22242c, { r: [0.3, 0.4, 0] }); see([0, 1.35, 2.2], [0, 1.15, 0]); },
    reunion() { bk(0x7b3a2a, 0x5a2a1e); [[-0.66, 0x3a6fb5, 'short', INK], [0, 0x5f8f4e, 'father', 0xa9a7a2], [0.66, 0xa98bd0, 'perm', 0x6b4632]].forEach(([x, k, h, hc], i) => beer(man(k, h, hc, [x, 0, i === 1 ? -0.3 : 0], 0, 'happy', ARM))); at = [0, 1.25, 0]; },
    ramen() { bk(0xe8b53a, 0x8a3a2a); wall(0xe8b53a); man(0xffffff, 'short', INK, [0, 0.05, -0.35], 0, 'shock', FWD); table(0.75, 4, 0xd8432f); bowl(0, 0.8, 0.4, 1.35, 0xe3122d, 0xffc860); O(0.1, 0xffffff, [-0.12, 1.2, 0.4], [1, 0.4, 1]); O(0.05, 0xff9a1f, [-0.12, 1.24, 0.42], [1, 0.5, 1]); B(0.2, 0.26, 0.02, 0x1f3a2a, [0.2, 1.26, 0.3], [-0.2, 0, -0.1]); for (const x of [-0.04, 0.04]) Y(0.014, 0.014, 0.9, 0xb56a38, [0.45 + x, 1.45, 0.35], [0.2, 0, -0.5]); see([0, 1.65, 2.3], [0, 1.15, 0]); },
    izakaya() { bk(0x5a2a1e, 0x3a1c14); wall(0x7b3a2a); for (const x of [-0.95, 0.95]) lantern(st, [x, 1.95, -0.4], 1.5); beer(man(0x3b4b62, 'short', INK, [-0.36, 0.05, -0.1], 0.1, 'happy', ARM)); man(0xe06a9a, 'bob', 0x54382b, [0.4, 0.05, -0.1], -0.2, 'glare'); table(0.72, 4, 0x9a5b32, 0.5); Y(0.22, 0.18, 0.05, 0xf4efe2, [0.35, 0.8, 0.5]); for (let i = 0; i < 4; i++) O(0.06, 0x5fa84a, [0.25 + i * 0.07, 0.86, 0.5], [1.5, 0.7, 0.8]); at = [0, 1.2, 0]; },
    soba() { bk(0x2f5a6a, 0x3a2a22); wall(0x3f7a86); man(0x1d4f9a, 'father', 0x55504a, [0, 0, -0.35], 0, 'shock', ARM); table(0.72, 4, 0x8a5230); B(0.75, 0.1, 0.5, 0x5f3820, [-0.18, 0.83, 0.4]); for (let i = 0; i < 6; i++) part(st, G.torus(0.09, 0.03, 6.3, 12), 0xb8a68a, { p: [-0.4 + (i % 3) * 0.22, 0.92, 0.32 + (i > 2 ? 0.16 : 0)], r: RX, line: 0.6 }); Y(0.12, 0.09, 0.2, 0x1d2f5e, [0.48, 0.87, 0.45]); Y(0.1, 0.1, 0.01, 0x3a1c10, [0.48, 0.975, 0.45], null, { line: 0 }); see([0, 1.7, 2.3], [0, 1.1, 0]); },
    yakiniku() { bk(0x4a2a22, 0x2a1a16); man(0xff7a1a, 'short', INK, [-0.5, 0, -0.3], 0.2, 'shock', FWD); man(0x5f8f4e, 'father', 0xa9a7a2, [0.5, 0, -0.3], -0.2, 'glare'); table(0.72, 4, 0x5f3820); Y(0.5, 0.5, 0.08, 0x2b2b33, [0, 0.8, 0.4]); Y(0.42, 0.42, 0.03, 0xff6a2a, [0, 0.84, 0.4], null, { flat: true, line: 0 }); for (const [x, z, k] of [[-0.18, 0.3, 0xd8606a], [0.16, 0.28, 0xb0504a], [0, 0.52, 0xe0787a]]) part(st, G.round(0.26, 0.18, 0.04, 0.05), k, { p: [x, 0.88, z], r: [-1.5, 0, x * 3] }); see([0, 1.8, 2.2], [0, 1.05, 0]); },
    sushi() { bk(0xf2dcae, 0x8a5230); wall(0xf2dcae); B(4, 0.5, 0.05, 0x1d4f9a, [0, 2.3, -1.1]); const d = man(0xffffff, 'short', INK, [0, 0.05, -0.4], 0, 'glare', FWD); part(d.head, G.torus(0.272, 0.03, 6.3, 20), 0x1d4f9a, { p: [0, 0.12, 0], r: RX }); table(0.72, 4, 0xe9c890); for (const [x, k] of [[-0.55, 0xff6a5a], [0, 0xfff0e8], [0.55, 0xffb02a]]) { part(st, G.cap(0.1, 0.18, 8), 0xffffff, { p: [x, 0.88, 0.5], r: [0, 0, Math.PI / 2] }); part(st, G.round(0.42, 0.2, 0.09, 0.05), k, { p: [x, 1.0, 0.5], r: [-1.45, 0, 0] }); } see([0, 1.5, 2.4], [0, 1.12, 0]); },
    nabe() { bk(0xb8443a, 0xb9c27a); wall(0xc9584a); man(0x7a4fc0, 'perm', 0x6b4632, [-0.52, 0, -0.35], 0.2, 'happy', FWD); man(0x4aa36a, 'short', INK, [0.52, 0, -0.35], -0.2, 'shock', FWD); table(0.68, 4); part(st, G.lathe([[0, 0], [0.3, 0], [0.46, 0.16], [0.5, 0.3], [0.44, 0.3], [0, 0.2]]), 0x3a2a26, { p: [0, 0.74, 0.35] }); Y(0.42, 0.42, 0.01, 0xf2d8a0, [0, 1.0, 0.35], null, { line: 0 }); for (let i = 0; i < 7; i++) O(0.1, [0x7fae4a, 0xffffff, 0xff8a3a][i % 3], [Math.cos(i * 0.9) * 0.26, 1.03, 0.35 + Math.sin(i * 0.9) * 0.2], [1.2, 0.6, 1]); see([0, 1.75, 2.2], [0, 1.08, 0]); },
    italian() { bk(0xf7e3b0, 0xb5622e); wall(0x3f8f57); B(2, 4, 0.02, 0xfffdf5, [0, 1.8, -1.16], null, { line: 0 }); B(2, 4, 0.02, 0xd8402f, [2, 1.8, -1.15], null, { line: 0 }); man(0xffffff, 'short', INK, [0, 0, -0.4], 0, 'happy', FWD); table(0.72, 3, 0xd8402f); Y(0.42, 0.36, 0.05, 0xffffff, [0, 0.8, 0.4]); for (let i = 0; i < 9; i++) part(st, G.torus(0.1 + (i % 3) * 0.05, 0.026, 5.2, 14), 0xf5d06a, { p: [Math.cos(i * 2.1) * 0.11, 0.86 + (i % 4) * 0.045, 0.4 + Math.sin(i * 2.1) * 0.09], r: [1.57 + (i % 3) * 0.2, 0, i] }); O(0.15, 0xd8332a, [0, 1.06, 0.4], [1.2, 0.6, 1.1]); for (const x of [-0.07, 0.08]) O(0.055, 0x8a4a26, [x, 1.14, 0.46]); O(0.05, 0x3f9a4a, [0, 1.17, 0.36], [1.7, 0.4, 1]); see([0, 1.75, 2.3], [0, 1.1, 0]); },
    takoyaki() { bk(0x1b2150, 0x2b3560); B(3, 0.4, 0.5, 0xe3122d, [0, 2.2, -0.2]); for (let i = -3; i <= 3; i++) Y(0.21, 0.21, 0.05, i % 2 ? 0xffffff : 0xe3122d, [i * 0.42, 2.0, 0.08], RX); man(0xffd21f, 'short', INK, [0, 0, -0.35], 0, 'shock', FWD); table(0.72, 3, 0x5a5a66); for (let i = 0; i < 8; i++) { const x = -0.48 + (i % 4) * 0.32, z = i > 3 ? 0.3 : 0; O(0.125, 0xc9803a, [x, 0.88, 0.25 + z]); O(0.09, 0x5a2a14, [x, 0.95, 0.26 + z], [1, 0.5, 1], { line: 0 }); } see([0, 1.7, 2.3], [0, 1.2, 0]); },
    restaurant() { bk(0x7a2338, 0x4a1826); wall(0x8f2f46); const d = put(P.doll({ keep: true, top: 0x22222a, bottom: 0x22222a, hair: H.short, hairColor: INK, glove: 0xffffff }), [0.1, 0, -0.3], 0, 'glare', { ...FWD, rz: -0.2 }); part(d.body, G.box(0.16, 0.36, 0.02), 0xffffff, { p: [0, 0.33, 0.215], r: [-0.12, 0, 0] }); table(0.7, 4, 0xffffff); Y(0.38, 0.32, 0.05, 0xf4efe2, [0, 0.78, 0.4]); part(st, G.dome(0.32, 20, 0.5), 0xd8dce4, { p: [0, 0.8, 0.4] }); O(0.05, 0xf2c230, [0, 1.15, 0.4]); for (const x of [-0.65, -0.55, 0.55, 0.65]) B(0.035, 0.03, 0.4, 0xc8ccd4, [x, 0.77, 0.45]); see([0, 1.55, 2.4], [0, 1.1, 0]); },
    buffet() { bk(0xffd98a, 0xd8a45a); man(0x2fa9a4, 'twin', 0x3a2620, [0.1, 0, -0.35], 0, 'happy', FWD); Y(0.5, 0.42, 0.05, 0xffffff, [0.1, 0.92, 0.3]); [[0, 0, 0.17, 0xc9803a], [-0.24, 0, 0.14, 0xe8453c], [0.24, 0, 0.14, 0x7fae4a], [-0.12, 0.2, 0.14, 0xffd83a], [0.13, 0.2, 0.14, 0xff8a3a], [0, 0.37, 0.12, 0xf0808a]].forEach(([x, y, r, k]) => O(r, k, [0.1 + x, 1.05 + y, 0.32])); see([0, 1.7, 2.3], [0.05, 1.2, 0]); },
    interview() { bk(0xbfd6e6, 0x8f98a8); B(3.2, 1.4, 0.05, 0xe8f2f8, [0, 1.7, -1.4]); man(0x22222a, 'short', INK, [0, -0.1, 0.1], 0, 'shock', { lx: -0.7, rx: -0.7, le: -0.9, re: -0.9 }, { bottom: 0x22222a, extra: d => { part(d.body, G.box(0.12, 0.36, 0.02), 0xffffff, { p: [0, 0.33, 0.215], r: [-0.12, 0, 0], line: 0.4 }); part(d.body, G.box(0.05, 0.3, 0.02), 0xe3122d, { p: [0, 0.33, 0.232], r: [-0.12, 0, 0], line: 0.4 }); } }); for (const x of [-0.85, 0.85]) O(0.3, x < 0 ? 0x5a5148 : INK, [x, 0.72, 1.0]); see([0, 1.4, 2.6], [0, 1.0, 0]); },
    meeting() { bk(0xdfe6ea, 0x7a8494); B(2.2, 1.0, 0.06, 0xffffff, [0, 1.95, -1.3]); for (let i = 0; i < 4; i++) B(0.22, 0.2 + i * 0.16, 0.04, 0x1457d6, [-0.5 + i * 0.32, 1.6 + i * 0.08, -1.24]); [[-0.75, 0x3b4b62, 'father', 0xa9a7a2], [0, 0x22222a, 'short', INK], [0.75, 0x7a4fc0, 'bob', 0x54382b]].forEach(([x, k, h, hc], i) => man(k, h, hc, [x, 0, -0.3], -x * 0.2, i === 1 ? 'sleepy' : 'glare')); table(0.7, 3.4, 0xc98a52); see([0, 1.5, 2.7], [0, 1.1, 0]); },
    elevator() { bk(0x9aa4b2, 0x6a7280); for (const x of [-1.15, 1.15]) B(1.0, 2.5, 0.08, 0xd8dce4, [x, 1.25, 0.1]); B(3.4, 0.5, 0.1, 0x7a8494, [0, 2.6, 0.12]); wall(0x5a6472, -0.9); man(0x3b4b62, 'father', 0x55504a, [-0.34, 0, -0.4], 0, 'glare'); man(0xe06a9a, 'bob', 0x54382b, [0.32, 0, -0.45], 0, 'shock'); Y(0.1, 0.1, 0.03, 0xffd21f, [1.05, 1.3, 0.17], RX); at = [0, 1.15, 0]; },
    taxi() { bk(0xa7def0, 0x7a7f8a); part(st, G.round(2.3, 0.62, 0.9, 0.12), 0xffc21f, { p: [0, 0.6, -0.1] }); part(st, G.round(1.5, 0.62, 0.8, 0.14), 0xffc21f, { p: [0, 1.1, -0.1] }); for (const x of [-0.36, 0.36]) B(0.62, 0.42, 0.02, 0x2b3a52, [x, 1.12, 0.31]); for (const x of [-0.72, 0.72]) { Y(0.25, 0.25, 0.14, 0x22222a, [x, 0.28, 0.36], RX); Y(0.12, 0.12, 0.15, 0xd8dce4, [x, 0.28, 0.37], RX); } part(st, G.round(0.42, 0.2, 0.2, 0.05), 0xe3122d, { p: [0, 1.5, -0.1] }); man(0x4aa36a, 'short', INK, [0.98, 0, 0.45], -0.3, 'shock', ARM); see([0, 1.3, 3.0], [0.1, 0.95, 0]); },
    meishi() { bk(0xf2c230, 0xb98350); const a = man(0x22222a, 'short', INK, [-0.62, 0, 0], 1.1, 'shock', BOW), b = man(0x3b4b62, 'father', 0xa9a7a2, [0.62, 0, 0], -1.1, 'glare', BOW); for (const d of [a, b]) hold(d, G.box(0.26, 0.17, 0.015), 0xffffff, { p: [0.08, -0.12, 0.05], r: [-1.2, 0, 0] }); see([0, 1.35, 2.6], [0, 0.95, 0]); },
    office() { bk(0xb8d4e6, 0x7a8494); const d = man(0x3b4b62, 'bob', INK, [0, 0, -0.3], 0, 'shock', { rx: -2.3, rz: 0.5, re: -1.7 }); hold(d, G.cap(0.05, 0.2, 8), 0x22242c, { r: [0.3, 0.4, 0] }); table(0.7, 3.4, 0xd8dce4); part(st, G.round(0.5, 0.36, 0.16, 0.06), 0x22242c, { p: [0.4, 0.84, 0.45], r: [-1.1, 0, 0] }); B(0.4, 0.05, 0.3, 0xffffff, [-0.5, 0.78, 0.45]); see([0, 1.45, 2.4], [0, 1.1, 0]); },
    webmeet() { bk(0x7fb5c9, 0x8a5230); table(0.5, 4, 0xc98a52, 0.3); part(st, G.round(1.75, 1.25, 0.08, 0.08), 0x2b2b33, { p: [0, 1.22, 0.1] }); B(1.56, 1.06, 0.02, 0xbfe9ff, [0, 1.22, 0.15], null, { flat: true, line: 0 }); const d = man(0xffffff, 'short', INK, [0, 0.25, 0.12], 0, 'shock'); d.root.scale.set(0.82, 0.82, 0.5); B(1.6, 0.06, 0.6, 0x4a4a56, [0, 0.58, 0.5]); see([0, 1.35, 2.1], [0, 1.1, 0]); },
    nomikai() { bk(0x3a2a5a, 0x2a1e44); [[-0.7, 0xffffff, 'short', INK, 'happy'], [0, 0x3b4b62, 'father', 0xa9a7a2, 'angry'], [0.7, 0xe06a9a, 'bob', 0x54382b, 'glare']].forEach(([x, k, h, hc, m], i) => { const d = man(k, h, hc, [x, 0, i === 1 ? -0.2 : 0], 0, m, i === 2 ? null : ARM); if (i < 2) beer(d); if (i === 1) part(d.head, G.torus(0.272, 0.035, 6.3, 20), 0xe3122d, { p: [0, 0.13, 0], r: [1.4, 0, 0] }); }); at = [0, 1.25, 0]; },
    golf() { bk(0xa7def0, 0x7fc05a); O(1.6, 0x5fa84a, [-1.4, 0.0, -3], [1.6, 0.6, 0.6]); Y(0.02, 0.02, 1.9, 0xffffff, [0.85, 0.95, -0.4]); B(0.5, 0.32, 0.02, 0xe3122d, [1.1, 1.72, -0.4]); Y(0.18, 0.18, 0.01, 0x1a1410, [0.85, 0.01, -0.4], null, { line: 0 }); const d = man(0xff7a1a, 'father', 0xa9a7a2, [-0.25, 0, 0], 0.3, 'shock', ARM); hold(d, G.cyl(0.018, 0.018, 1.0, 8), 0xd8dce4, { p: [0, -0.4, 0], r: [0.2, 0, 0.2] }); O(0.09, 0xffffff, [0.45, 0.6, 0.7]); at = [0.1, 1.1, 0]; },
    baby() { bk(0xffe2ec, 0xf3c6d2); man(0x8fc3e0, 'bob', 0x54382b, [-0.42, 0, -0.1], 0.2, 'happy', FWD); part(st, G.round(0.8, 0.42, 0.55, 0.12), 0xf07fa8, { p: [0.5, 0.65, 0.2] }); O(0.24, 0xf3c49a, [0.5, 0.98, 0.25]); O(0.16, 0xffffff, [0.5, 0.88, 0.42], [1.3, 0.7, 0.6]); for (const s of [-1, 1]) { O(0.035, 0x1a1410, [0.5 + s * 0.08, 1.03, 0.47], 1, { line: 0 }); Y(0.13, 0.13, 0.08, 0x2b2b33, [0.5 + s * 0.28, 0.2, 0.4], RX); } see([0, 1.4, 2.4], [0.05, 0.98, 0]); },
    shichigosan() { bk(0xc8e6a8, 0xcfc9b8); torii(-1.8); const d = put(P.makeNiece({ sit: false, keep: true }), [0, 0, 0.1], 0, 'happy', FWD); d.root.scale.setScalar(1.05); B(0.24, 0.8, 0.05, 0xffffff, [0.52, 0.72, 0.5]); B(0.24, 0.16, 0.06, 0xe3122d, [0.52, 0.98, 0.5]); see([0, 1.25, 2.5], [0, 0.95, 0]); },
    sotsugyo() { bk(0xf7d4e0, 0xc9b8a0); for (let i = 0; i < 9; i++) O(0.34, i % 2 ? 0xf3a7bd : 0xffc4d4, [-1.6 + i * 0.4, 2.35 + Math.sin(i * 2) * 0.16, -1.2]); const d = man(0x22222a, 'short', INK, [0, 0, 0], 0, 'happy', ARM); for (let i = 0; i < 4; i++) part(d.body, G.sphere(0.022, 8), 0xf2c230, { p: [0, 0.16 + i * 0.1, 0.235 - i * 0.01], line: 0.4 }); hold(d, G.cyl(0.06, 0.06, 0.55, 12), 0x3a2018, { p: [0, -0.06, 0.03], r: [0, 0, 1.5] }); at = [0, 1.2, 0]; },
    soshiki() { bk(0x4a4658, 0x34303e); B(2.6, 1.0, 0.4, 0xffffff, [0, 0.5, -1.3]); B(1.0, 1.1, 0.06, 0x2b2b33, [0, 1.75, -1.2]); B(0.78, 0.88, 0.04, 0xbfc8d4, [0, 1.75, -1.16]); for (let i = 0; i < 8; i++) O(0.17, i % 2 ? 0xffffff : 0xf2e2a0, [-1.2 + i * 0.34, 1.12, -1.2]); man(0x1c1a20, 'bob', INK, [-0.4, 0, -0.1], 0.15, 'sad', PRAY, { bottom: 0x1c1a20 }); man(0x1c1a20, 'short', INK, [0.42, 0, -0.1], -0.15, 'glare', PRAY, { bottom: 0x1c1a20 }); at = [0, 1.15, 0]; },
    wedding() { bk(0xfff0c2, 0xe8c8d0); for (let i = 0; i < 9; i++) O(0.16, [0xf07fa8, 0xffffff, 0xffd83a][i % 3], [Math.cos(i * 0.39) * 1.25, 1.1 + Math.sin(i * 0.39) * 1.15, -0.9]); man(0xf4f4f6, 'short', INK, [-0.36, 0, 0], 0.15, 'happy', null, { bottom: 0xf4f4f6, extra: d => part(d.body, G.sphere(0.05), 0xe3122d, { p: [0.12, 0.42, 0.2] }) }); const b = man(0xffffff, 'bob', 0x54382b, [0.38, 0, 0], -0.15, 'shock', FWD, { bottom: 0xffffff, extra: d => { part(d.body, G.cone(0.46, 0.85, 18), 0xffffff, { p: [0, -0.2, 0] }); part(d.head, G.dome(0.34, 18, 0.5), 0xffffff, { p: [0, 0.03, -0.08], r: [-0.7, 0, 0] }); } }); hold(b, G.sphere(0.15), 0xf07fa8, { p: [-0.1, -0.1, 0] }); },
    hoji() { bk(0xd8c79a, 0x9aa862); B(1.5, 2.3, 0.4, 0x3a2018, [0, 1.4, -1.5]); B(1.2, 1.6, 0.05, 0xe0aa35, [0, 1.6, -1.28]); man(0x2b2b33, 'father', 0x2b2b33, [0, 0, -0.2], 0, 'glare', PRAY, { bottom: 0x2b2b33 }); part(st, G.lathe([[0, 0], [0.1, 0], [0.22, 0.12], [0.22, 0.26], [0, 0.2]]), 0xf2c230, { p: [0.75, 0.6, 0.2] }); B(0.4, 0.6, 0.4, 0x8a2f46, [0.75, 0.3, 0.2]); },
    kanreki() { bk(0xf2c230, 0xb9c27a); wall(0xf2c230); const d = put(P.makeGranny({ sit: false, keep: true }), [0, 0, 0], 0, 'happy', ARM); d.root.scale.setScalar(1.02); part(d.body, G.lathe([[0.3, 0.05], [0.33, 0.15], [0.29, 0.4], [0.2, 0.56]]), 0xe3122d, { s: [1, 1, 0.9] }); part(d.head, G.sphere(0.26), 0xe3122d, { p: [0, 0.2, -0.06], s: [1.15, 0.7, 1.1] }); hold(d, G.cone(0.2, 0.05, 5), 0xffffff, { p: [0, -0.15, 0.1] }); see([0, 1.35, 2.4], [0, 1.1, 0]); },
    house() { bk(0xa7def0, 0x8fc05a); B(1.9, 1.25, 0.8, 0xfff6e0, [0, 0.62, -0.9]); part(st, G.cone(1.6, 0.9, 4), 0xd8432f, { p: [0, 1.68, -0.9], r: [0, Math.PI / 4, 0], s: [1, 1, 0.7] }); B(0.42, 0.8, 0.04, 0x8a5230, [0.35, 0.4, -0.48]); B(0.5, 0.42, 0.04, 0x8fd0f0, [-0.45, 0.72, -0.48]); man(0x3a6fb5, 'short', INK, [-0.75, 0, 0.35], 0.2, 'happy', ARM); man(0xffc72e, 'twin', 0x3a2620, [0.85, 0, 0.35], -0.2, 'happy', ARM, { scale: 0.8 }); see([0, 1.4, 3.1], [0, 1.05, 0]); },
    gift() { bk(0x3aa6c9, 0x2f8aa8); for (const [x, y, w, k] of [[0.45, 0.22, 0.95, 0xfffdf5], [0.42, 0.62, 0.8, 0xf2c230], [0.48, 0.98, 0.62, 0xfffdf5]]) { B(w, 0.38, 0.6, k, [x, y, 0.1]); B(0.12, 0.39, 0.61, 0xe3122d, [x, y, 0.1], null, { line: 0.4 }); } man(0x7a4fc0, 'perm', 0x6b4632, [-0.48, 0, 0], 0.2, 'shock', FWD); for (const x of [0.4, 0.58]) part(st, G.torus(0.13, 0.04, 6.3, 14), 0xe3122d, { p: [x, 1.25, 0.1] }); },
    onsen() { bk(0x7fb5a0, 0x6a7280); O(1.8, 0x4f8a5a, [-1.2, 0.6, -3], [1.4, 0.8, 0.5]); O(1.6, 0x3f7a4a, [1.5, 0.5, -3], [1.4, 0.8, 0.5]); Y(1.7, 1.7, 0.3, 0x7ad0e0, [0, 0.42, -0.3], null, { line: 0 }); for (let i = 0; i < 14; i++) O(0.27, i % 2 ? 0x8a8f9a : 0x757a88, [Math.cos(i * 0.449) * 1.6, 0.5, -0.3 + Math.sin(i * 0.449) * 1.3], [1.2, 0.8, 1]); for (const [x, h, k] of [[-0.45, 'father', 0xa9a7a2], [0.45, 'short', 0xd8a03a]]) { const d = man(0xf3c49a, h, k, [x, -0.28, -0.3], 0, x < 0 ? 'happy' : 'shock', null, { bottom: 0xf3c49a }); part(d.head, G.round(0.34, 0.1, 0.24, 0.04), 0xffffff, { p: [0, 0.34, 0] }); } see([0, 1.55, 2.5], [0, 0.88, 0]); },
    train() { bk(0xd8e4d8, 0x9aa0a8); B(3.4, 0.2, 0.05, 0xd8dce4, [0, 2.05, -0.6]); for (const x of [-0.75, 0.75]) B(1.1, 0.8, 0.04, 0x9fdcf2, [x, 1.5, -0.95]); wall(0xf4efe2, -1.0); part(st, G.round(3.2, 0.5, 0.5, 0.1), 0x0c9a43, { p: [0, 0.4, -0.4] }); part(st, G.round(3.2, 0.6, 0.16, 0.08), 0x0c9a43, { p: [0, 0.85, -0.7] }); for (const [x, k, h, hc, m] of [[-0.7, 0x3b4b62, 'father', 0xa9a7a2, 'glare'], [0, 0xff7a1a, 'short', 0xd8a03a, 'shock'], [0.7, 0xa98bd0, 'perm', 0x6b4632, 'glare']]) man(k, h, hc, [x, 0.58, -0.3], 0, m, null, { sit: true }); hold(ds[1], G.round(0.13, 0.24, 0.03, 0.02), 0x22242c, { p: [0, -0.1, 0.06] }); for (const x of [-0.6, 0, 0.6]) part(st, G.torus(0.1, 0.022, 6.3, 14), 0xffffff, { p: [x, 2.05, 0.1] }); at = [0, 1.2, 0]; },
    ryokan() { bk(0xe2cf9b, 0xb9c27a); wall(0xe2cf9b); for (let i = -2; i <= 2; i++) B(0.04, 1.6, 0.04, 0x5f3820, [i * 0.4, 1.7, -1.14]); const obi = (h, c, y) => ({ extra: d => part(d.body, G.cyl(0.3, 0.3, h, 18), c, { p: [0, y, 0], s: [1, 1, 0.85] }) }); man(0x2a4f9a, 'short', 0xd8a03a, [-0.42, 0, 0], 0.15, 'happy', ARM, { bottom: 0x2a4f9a, ...obi(0.1, 0xe3122d, 0.14) }); man(0xd83a7c, 'bun', INK, [0.45, 0, 0], -0.15, 'glare', PRAY, { bottom: 0xd83a7c, ...obi(0.14, 0xf2c230, 0.16) }); at = [0, 1.1, 0]; },
  })[kind]();
  c.lookAt(...at); for (let i = 0; i < 30; i++) ds.forEach(d => d.update(0.05));
  if (live) { pack(st); ds.forEach(d => slim(d)); }
  let t = 0; const moods = ds.map(d => d.mood);
  return {
    s, c, kind,
    tick(dt) { // 選んでいる絵だけ動く：はねる、おどろく
      t += dt; ds.forEach((d, i) => { const k = (t * 1.5 + i * 0.28) % 2; if (!(act && i === ds.length - 1)) d.root.position.y = d.y0 + (k < 0.5 ? Math.sin(k * 2 * Math.PI) * 0.09 : 0); d.mood = (t + i * 0.5) % 3 > 2.1 ? 'shock' : moods[i]; d.update(dt); }); act?.(t);
    },
    free() { trash(st); ds.forEach(d => trash(d.root)); s.clear(); },
  };
}
/** 絵は1フレームに1枚だけ描いて、9枚を1つの大きな絵にためる */
function gallery() {
  const W = 432, HH = 389, w = 288, h = 259, rt = (a, b, n) => { const t = new THREE.WebGLRenderTarget(a, b, { samples: n, depthBuffer: !!n }); t.texture.colorSpace = THREE.SRGBColorSpace; return t; };
  const work = rt(W, HH, 4), live = rt(W, HH, 4), quad = new THREE.Scene(), qc = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 2), sheets = new Map(), todo = [], qm = new THREE.MeshBasicMaterial({ map: work.texture });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), qm); q.position.z = -1; quad.add(q);
  let now = null, odd = 0, acc = 0;
  const to = (t, s, c) => { R.setRenderTarget(t); R.render(s, c); R.setRenderTarget(null); };
  const g = {
    live: new THREE.MeshBasicMaterial({ map: live.texture }),
    /** 棚1つぶんの絵 */
    sheet(shelf) {
      if (sheets.has(shelf)) return sheets.get(shelf);
      const t = rt(w * 3, h * 3, 0), col = new THREE.Color(), a = R.getClearAlpha(); R.getClearColor(col); R.setClearColor(0xffe9b8, 1); R.setRenderTarget(t); R.clear(); R.setRenderTarget(null); R.setClearColor(col, a);
      t.scissorTest = true; const m = new THREE.MeshBasicMaterial({ map: t.texture }); m.userData.t = t; sheets.set(shelf, m);
      shelf[1].forEach((s, i) => todo.push([s[1], t, i])); return m;
    },
    first(shelf) { const m = g.sheet(shelf); todo.sort((a, b) => (b[1] === m.userData.t) - (a[1] === m.userData.t)); return m; },
    play(kind) { if (now?.kind === kind) return; now?.free(); now = scene3(kind, true); to(live, now.s, now.c); },
    tick(dt) {
      const j = todo.shift();
      if (j) { const o = scene3(j[0]); to(work, o.s, o.c); o.free(); const x = j[2] % 3 * w, y = (2 - (j[2] / 3 | 0)) * h; j[1].viewport.set(x, y, w, h); j[1].scissor.set(x, y, w, h); to(j[1], quad, qc); return; }
      acc += dt; if (now && (odd ^= 1)) { now.tick(acc); acc = 0; to(live, now.s, now.c); }
    },
    free() { now?.free(); todo.length = 0; for (const m of sheets.values()) { m.userData.t.dispose(); m.dispose(); } work.dispose(); live.dispose(); g.live.dispose(); qm.dispose(); q.geometry.dispose(); },
  };
  return g;
}

// ================================================================ 縁日の道
function stallFront(par, en) {
  const g = group(par), st = group(g), A = en ? 0x1457d6 : 0xe3122d, CR = 0xfff6e0;
  for (const x of [-1, 1]) for (const z of [0.45, -0.7]) part(st, G.cyl(0.05, 0.05, 2.7, 8), 0x8a5230, { p: [x, 1.35, z] });
  part(st, G.box(2.1, 0.9, 0.5), A, { p: [0, 0.45, 0.3] }); for (let i = -3; i <= 3; i++) part(st, G.box(0.15, 0.88, 0.02), CR, { p: [i * 0.3, 0.45, 0.56], line: 0 }); part(st, G.box(2.25, 0.08, 0.7), 0xe9c890, { p: [0, 0.94, 0.3] });
  // 明るい店の中と、ならんだ景品
  part(st, G.box(2, 2.8, 0.05), 0xffd37a, { p: [0, 1.95, -0.75], flat: true });
  for (const y of [1.15, 1.62]) { part(st, G.box(1.9, 0.05, 0.25), 0xb56a38, { p: [0, y, -0.5] }); for (let i = 0; i < 5; i++) part(st, G.box(0.26, 0.3, 0.12), new THREE.Color(COL[(i * 2 + (y > 1.2 ? 1 : 0) + (en ? 3 : 0)) % 9]).getHex(), { p: [-0.7 + i * 0.35, y + 0.18, -0.5] }); }
  // しま模様の屋根
  for (let i = 0; i < 8; i++) { const c = i % 2 ? CR : A, x = -1.12 + i * 0.32; part(st, G.box(0.32, 0.05, 1.7), c, { p: [x, 2.98, -0.1], r: [0.36, 0, 0], line: 0.8 }); part(st, G.cyl(0.16, 0.16, 0.05, 14), c, { p: [x, 2.66, 0.72], r: [Math.PI / 2, 0, 0], line: 0.8 }); }
  part(st, G.box(2.56, 0.1, 0.06), A, { p: [0, 2.7, 0.73] });
  // 看板
  part(st, G.box(2.3, 0.8, 0.12), 0x5f3820, { p: [0, 3.33, 0.42], line: 1.5 });
  for (const x of [-1.22, 1.22]) lantern(st, [x, 2.3, 0.74], 1.05, en ? 0x3a86ff : 0xff5a3a);
  if (en) { part(st, G.cap(0.17, 0.4, 10), 0xffffff, { p: [0, 3.92, 0.4], r: [0, 0, Math.PI / 2] }); part(st, G.round(0.82, 0.4, 0.17, 0.08), 0xff6a4a, { p: [0, 4.12, 0.42], r: [-1.45, 0, 0] }); part(st, G.box(0.16, 0.5, 0.44), 0x1f3a2a, { p: [0, 4.0, 0.41] }); }
  else {
    part(st, G.sphere(0.36, 18), 0xe3122d, { p: [0, 4.04, 0.4], s: [1.05, 1, 0.95] }); part(st, G.sphere(0.25, 16), 0xffe6c8, { p: [0, 4.09, 0.6], s: [1, 0.72, 0.6] }); part(st, G.cap(0.016, 0.07, 6), 0x1a1410, { p: [0, 3.99, 0.76], r: [0, 0, Math.PI / 2], line: 0 });
    for (const s of [-1, 1]) { part(st, G.sphere(0.075, 12), 0xffffff, { p: [s * 0.1, 4.12, 0.73], s: [1, 1, 0.5] }); part(st, G.sphere(0.028, 8), 0x1a1410, { p: [s * 0.09, 4.12, 0.77], line: 0 }); part(st, G.cap(0.02, 0.1, 6), 0x1a1410, { p: [s * 0.11, 4.22, 0.71], r: [0, 0, s * 1.2], line: 0 }); }
  }
  pack(st);
  plane(g, 2.2, 0.7, sign(1100, 350, (c, w, h) => { c.fillStyle = en ? '#1457d6' : '#fffdf5'; c.fillRect(0, 0, w, h); c.lineWidth = 16; c.strokeStyle = en ? '#ffd800' : '#e3122d'; c.strokeRect(14, 14, w - 28, h - 28); txt(c, en ? D.enSign : D.jpSign, w / 2, h * 0.4, en ? 150 : 190, w - 90, en ? '#fff' : '#e3122d'); c.fillStyle = en ? '#ffd800' : '#1a1410'; c.fillRect(w / 2 - 250, h * 0.7, 500, 80); txt(c, en ? D.enTop : D.jpTop, w / 2, h * 0.82, 62, 460, en ? '#1a1410' : '#ffd800'); }), [0, 3.33, 0.49]);
  // のれん（左右に分かれる）
  const nm = sign(1024, 440, (c, w, h) => { c.fillStyle = en ? '#0e3f9e' : '#1d2f5e'; c.fillRect(0, 0, w, h); if (en) txt(c, D.enNoren, w / 2, h * 0.55, 230, w - 60, '#fff'); else [...D.noren].forEach((t, i) => txt(c, t, w * (i + 0.5) / 4, h * 0.55, 215, 240, '#fff')); c.strokeStyle = '#1a1410'; c.lineWidth = 14; for (let i = 0; i < 4; i++) c.strokeRect(i * w / 4, 0, w / 4, h); }, { side: THREE.DoubleSide });
  const noren = [-1, 1].map(s => { const n = group(g, [s, 2.55, 0.66]); for (let i = 0; i < 2; i++) { const t = group(n, [-s * (i ? 0.75 : 0.25), 0, 0]); tile(t, 0.5, 0.86, nm, s < 0 ? i : 3 - i, 4, 1, [0, -0.43, 0]); } return n; });
  return {
    g, noren, en, box: new THREE.Box3(V3(-1.2, 0, -0.8), V3(1.2, 4.5, 0.6)),
    open(k) { noren.forEach((n, i) => { n.scale.x = 1 - 0.72 * k; n.rotation.y = (i ? 1 : -1) * -0.9 * k; }); },
    wave(t) { noren.forEach((n, i) => n.children.forEach((c, j) => { c.rotation.x = Math.sin(t * 1.7 + i * 2 + j) * 0.07; })); },
  };
}

/** レストランのステージへの近道：夜の道に一軒だけ、場ちがいな高級店のドア。赤いじゅうたんの階段の上に建つ */
function grandDoor(par, glow) {
  const g = group(par), st = group(g), F = 3.1, N = 8, IV = 0xf6ead0, GO = 0xf2c230, WI = 0x8a1836, RED = 0xd0142e, RX = [Math.PI / 2, 0, 0]; // F：階段の上の高さ
  part(st, G.box(3.5, F, 1.1), 0xcdbb9c, { p: [0, F / 2, -0.45] });
  for (let i = 0; i < N; i++) { const h = (i + 1) * F / N, zz = 0.25 + (N - 1 - i) * 0.3; part(st, G.box(2.3, h, 0.3), 0xe6d8bd, { p: [0, h / 2, zz], line: 0.6 }); part(st, G.box(1.25, h + 0.02, 0.32), RED, { p: [0, h / 2, zz], line: 0.5 }); }
  for (const s of [-1, 1]) { // 金の柱と赤いロープ、まるい植木
    for (const [y, zz] of [[F / N, 2.35], [F, 0.0]]) { part(st, G.cyl(0.045, 0.06, 0.8, 10), GO, { p: [s * 0.98, y + 0.4, zz], line: 0.8 }); part(st, G.sphere(0.09, 10), GO, { p: [s * 0.98, y + 0.84, zz], line: 0.8 }); }
    part(st, G.cyl(0.04, 0.04, 3.59, 8), WI, { p: [s * 0.98, F * 0.5625 + 0.62, 1.17], r: [-0.714, 0, 0], line: 0.6 });
    part(st, G.cyl(0.19, 0.14, 0.32, 12), GO, { p: [s * 1.5, F + 0.16, -0.08] }); for (const [y, r] of [[0.56, 0.3], [0.98, 0.21]]) part(st, G.sphere(r, 14), 0x2f7a4a, { p: [s * 1.5, F + y, -0.08] });
  }
  // 店の正面
  part(st, G.box(3.2, 3.5, 0.5), IV, { p: [0, F + 1.75, -0.55] }); part(st, G.cyl(0.62, 0.62, 0.3, 24), GO, { p: [0, F + 3.55, -0.62], r: RX }); part(st, G.cyl(0.47, 0.47, 0.05, 24), WI, { p: [0, F + 3.58, -0.46], r: RX, line: 0.6 }); part(st, G.sphere(0.13, 12), GO, { p: [0, F + 3.86, -0.42], line: 0.6 });
  for (const s of [-1, 1]) { part(st, G.box(0.3, 3.4, 0.16), 0xe3cf9f, { p: [s * 1.42, F + 1.7, -0.24] }); part(st, G.box(0.42, 0.14, 0.24), GO, { p: [s * 1.42, F + 2.62, -0.22] }); }
  part(st, G.box(3.6, 0.2, 0.8), GO, { p: [0, F + 3.55, -0.5] }); part(st, G.box(2.3, 0.76, 0.1), GO, { p: [0, F + 3.05, -0.26] }); part(st, G.box(1.78, 2.64, 0.1), GO, { p: [0, F + 1.32, -0.28] });
  for (const s of [-1, 1]) { const p = [s * 1.08, F + 1.75, -0.06]; part(st, G.box(0.05, 0.05, 0.3), GO, { p: [p[0], p[1] + 0.34, -0.15], line: 0.6 }); part(st, G.cyl(0.13, 0.09, 0.36, 8), 0xffeba0, { p, flat: true }); part(st, G.cone(0.18, 0.18, 8), GO, { p: [p[0], p[1] + 0.27, p[2]] }); part(st, G.sphere(0.05, 8), GO, { p: [p[0], p[1] - 0.22, p[2]] }); }
  pack(st);
  // ドアの中（あくと見える、明るい店）
  plane(g, 1.52, 2.5, sign(192, 316, (c, w, h) => {
    const k = c.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#ffe7a6'); k.addColorStop(0.62, '#fff8dc'); k.addColorStop(1, '#f7c26a'); c.fillStyle = k; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c8102e'; c.beginPath(); c.moveTo(w * 0.4, h * 0.68); c.lineTo(w * 0.6, h * 0.68); c.lineTo(w * 0.92, h); c.lineTo(w * 0.08, h); c.fill();
    c.strokeStyle = '#c98a1e'; c.lineWidth = 4; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, 46); c.moveTo(w * 0.24, 62); c.quadraticCurveTo(w / 2, 112, w * 0.76, 62); c.moveTo(w * 0.36, 58); c.quadraticCurveTo(w / 2, 92, w * 0.64, 58); c.stroke();
    c.fillStyle = '#fff'; for (const x of [0.24, 0.36, 0.5, 0.64, 0.76]) { c.beginPath(); c.arc(w * x, 54, 9, 0, 7); c.fill(); }
    for (const x of [0.2, 0.8]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(w * x, h * 0.64, 34, 9, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(w * x - 32, h * 0.64); c.lineTo(w * x + 32, h * 0.64); c.lineTo(w * x + 26, h * 0.8); c.lineTo(w * x - 26, h * 0.8); c.fill(); c.fillStyle = '#c8102e'; c.beginPath(); c.arc(w * x, h * 0.6, 7, 0, 7); c.fill(); }
  }), [0, F + 1.25, -0.22]);
  plane(g, 2.14, 0.62, sign(552, 160, (c, w, h) => { c.fillStyle = '#4a0f24'; c.fillRect(0, 0, w, h); c.lineWidth = 6; c.strokeStyle = '#f2c230'; c.strokeRect(12, 12, w - 24, h - 24); txt(c, 'フレンチ', w / 2, h / 2 + 4, 122, w - 60, '#ffd97a'); }), [0, F + 3.05, -0.2]);
  const leaf = [-1, 1].map(s => {
    const n = group(g, [s * 0.76, F, -0.17]), m = -s * 0.38; part(n, G.box(0.75, 2.48, 0.06), WI, { p: [m, 1.25, 0], line: 0.8 });
    for (const [y, h] of [[1.72, 1.1], [0.62, 0.78]]) part(n, G.box(0.52, h, 0.07), GO, { p: [m, y, 0], line: 0.4 }); part(n, G.box(0.42, 1.0, 0.08), 0xffdf8c, { p: [m, 1.72, 0], flat: true, line: 0.4 }); part(n, G.box(0.44, 0.7, 0.08), WI, { p: [m, 0.62, 0], line: 0.4 });
    part(n, G.cyl(0.025, 0.025, 0.46, 8), GO, { p: [-s * 0.69, 1.2, 0.08], line: 0.6 }); return pack(n);
  });
  // 光：ランプのにじみ、ドアからもれる光、階段に落ちる光
  const light = (w, h, m, p, r) => { const o = plane(g, w, h, new THREE.MeshBasicMaterial({ map: m, color: 0xffcf7a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), p, r); o.renderOrder = 2; return o.material; };
  const lamp = light(3.6, 1.6, canvasTex(288, 128, c => { for (const x of [57.6, 230.4]) { const q = c.createRadialGradient(x, 64, 3, x, 64, 56); q.addColorStop(0, '#fff'); q.addColorStop(0.4, '#ffffff55'); q.addColorStop(1, '#fff0'); c.fillStyle = q; c.fillRect(x - 57, 0, 115, 128); } }), [0, F + 1.75, 0.12]);
  const spill = light(3, 3.8, glow, [0, F + 1.25, 0.1]), steps = light(2.4, 4.6, glow, [0, F * 0.5625 + 0.12, 1.3], [-0.66, 0, 0]);
  const d = {
    g, F, box: new THREE.Box3(V3(-1.7, 0, -0.8), V3(1.7, F + 4.2, 2.6)), k: 0, go: false,
    open(k) { d.k = k; leaf.forEach((n, i) => { n.rotation.y = (i ? 1 : -1) * k * 1.7; }); const q = Math.min(1, k * 1.6); spill.opacity = 0.12 + q * 0.6 * (1 - 0.75 * k); steps.opacity = 0.1 + q * 0.55; },
    /** ふだん：ランプがまたたき、ときどきドアが少しあいて、光がもれる */
    wave(t) { lamp.opacity = 0.75 + Math.sin(t * 2.3) * 0.12 + Math.sin(t * 7.1) * 0.05; if (!d.go) { const u = (t % 5.2) / 5.2, q = u < 0.45 ? Math.sin(u / 0.45 * Math.PI) : 0; d.open(0.045 + q * q * 0.3); } },
  };
  d.open(0.045); return d;
}

function buildStreet(z) {
  const g = group(z.root), w = { g, base: { p: V3(0, 1.6, 5.5), l: V3(0, 1.8, 0) }, ph: 0 };
  // 石だたみ
  const ground = canvasTex(512, 512, (c, W) => { c.fillStyle = '#4a4270'; c.fillRect(0, 0, W, W); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { c.fillStyle = ['#7a6f9c', '#6f6492', '#857aa6', '#756a98'][((x + 4) % 4 * 3 + y * 5) % 4]; c.beginPath(); c.roundRect(x * 128 + (y % 2) * 64 + 4, y * 64 + 4, 120, 56, 12); c.fill(); } }, [7, 16]);
  plane(g, 16, 40, new THREE.MeshBasicMaterial({ map: ground }), [0, 0, -12], [-Math.PI / 2, 0, 0]);
  const glow = glowTex(), soft = (par, x, y, zz, sx, sy, c, o) => plane(par, sx, sy, new THREE.MeshBasicMaterial({ map: glow, color: c, transparent: true, opacity: o, depthWrite: false }), [x, y, zz], [-Math.PI / 2, 0, 0]), shade = d => soft(d.root, 0, 0.02, 0, 1.0, 0.75, 0x120c30, 0.85);
  w.pools = [soft(g, -1.4, 0.012, 1.2, 3.6, 4, 0xffc46a, 0.6), soft(g, 1.4, 0.013, 1.2, 3.6, 4, 0xffc46a, 0.6), soft(g, 0, 0.014, -6, 5, 9, 0xff9a5a, 0.45)];
  // 遠くの屋台・鳥居・山
  const far = w.far = group(g);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const f = group(far, [s * (2.5 + i * 0.45), 0, -4.2 - i * 3.6], [0, -s * 0.5, 0]), k = [0xffb02a, 0x0c9a43, 0xe3122d, 0x1457d6, 0xd83a7c, 0x7a4fc0][i * 2 + (s > 0 ? 1 : 0)];
    part(f, G.box(2, 0.9, 0.8), k, { p: [0, 0.45, 0] }); part(f, G.box(1.9, 1.4, 0.05), 0xffd37a, { p: [0, 1.6, -0.3], flat: true }); for (let j = 0; j < 6; j++) part(f, G.box(0.38, 0.06, 1.4), j % 2 ? 0xfff6e0 : k, { p: [-0.95 + j * 0.38, 2.5, 0], r: [0.36, 0, 0], line: 0.8 }); part(f, G.box(1.7, 0.5, 0.08), k, { p: [0, 3.0, 0.3] }); for (const x of [-1, 1]) part(f, G.cyl(0.05, 0.05, 2.4, 6), 0x8a5230, { p: [x, 1.2, 0.4] });
  }
  for (const s of [-1, 1]) { part(far, G.cyl(0.26, 0.32, 7, 14), 0xe0402c, { p: [s * 2.3, 3.5, -17] }); part(far, G.cyl(0.4, 0.42, 0.5, 14), 0x2b2b33, { p: [s * 2.3, 0.25, -17] }); }
  part(far, G.box(7, 0.55, 0.7), 0xe0402c, { p: [0, 7, -17] }); part(far, G.box(7.6, 0.25, 0.9), 0x2b2b33, { p: [0, 7.4, -17] }); part(far, G.box(5.6, 0.4, 0.5), 0xe0402c, { p: [0, 5.7, -17] }); part(far, G.box(0.8, 1.0, 0.4), 0x1457d6, { p: [0, 6.35, -16.8] });
  for (const [x, r, k] of [[-9, 8, 0x2c3468], [8, 9, 0x283060], [0, 7, 0x333c76]]) part(far, G.sphere(r, 20), k, { p: [x, -1.5, -27], s: [1.3, 0.8, 0.4], flat: true, line: 0.6 });
  pack(far);
  // 提灯の列
  const ropes = w.ropes = group(g), rope = (a, b, n, sag) => { let q = null; for (let i = 0; i <= n; i++) { const k = i / n, p = a.clone().lerp(b, k); p.y -= Math.sin(k * Math.PI) * sag; if (q) { const d = p.clone().sub(q), m = part(ropes, G.cyl(0.012, 0.012, 1, 5), 0x1a1410, { p: q.clone().add(p).multiplyScalar(0.5).toArray(), line: 0 }); m.scale.y = d.length(); m.quaternion.setFromUnitVectors(UP, d.normalize()); } if (i && i < n) lantern(ropes, [p.x, p.y - 0.28, p.z], 0.85, i % 3 ? 0xff5a3a : 0xffd21f); q = p; } };
  for (const s of [-1, 1]) rope(V3(s * 2.1, 5.3, 2.4), V3(s * 1.9, 5.2, -14), 13, 0.5);
  rope(V3(-3.2, 5.5, -0.6), V3(3.2, 5.5, -0.6), 9, 0.6); rope(V3(-3.8, 8.2, -5), V3(3.8, 8.2, -5), 10, 0.9); // 本番のドアの前をあける
  pack(ropes);
  // 高級店のドアと、そこへ続く赤いじゅうたん
  w.door = grandDoor(g, glow); w.rug = plane(g, 1, 1, sign(128, 16, (c, W, H2) => { c.fillStyle = '#b8122a'; c.fillRect(0, 0, W, H2); c.fillStyle = '#f2c230'; c.fillRect(7, 0, 7, H2); c.fillRect(W - 14, 0, 7, H2); }), [0, 0.006, 0], [-Math.PI / 2, 0, 0]);
  // 屋台とのぼり
  w.jp = stallFront(g, false); w.en = stallFront(g, true);
  w.flags = D.nobori.map((t, i) => {
    const f = group(g); part(f, G.cyl(0.03, 0.03, 3.4, 8), 0xf4efe2, { p: [0, 1.7, 0] }); part(f, G.cyl(0.02, 0.02, 0.7, 6), 0xf4efe2, { p: [0.3, 3.3, 0], r: [0, 0, Math.PI / 2] }); bake(f); const b = f.userData.b = group(f, [0.03, 3.25, 0]);
    plane(b, 0.6, 2.1, sign(240, 840, (c, W, H2) => { c.fillStyle = i ? '#ffd800' : '#e3122d'; c.fillRect(0, 0, W, H2); c.lineWidth = 12; c.strokeStyle = '#1a1410'; c.strokeRect(0, 0, W, H2); [...t].forEach((k, j) => txt(c, k, W / 2, 230 + j * 330, 210, 220, i ? '#1a1410' : '#fff')); }, { side: THREE.DoubleSide }), [0.3, -1.05, 0]); return f;
  });
  // 客
  const obi = c => ({ extra: d => part(d.body, G.cyl(0.3, 0.3, 0.13, 16), c, { p: [0, 0.14, 0], s: [1, 1, 0.86] }) }), folk = [
    P.doll({ keep: true, top: 0x2a4f9a, bottom: 0x2a4f9a, hair: H.short, hairColor: INK, ...obi(0xffffff) }), P.doll({ keep: true, top: 0xe06a9a, bottom: 0xe06a9a, hair: H.bun, hairColor: 0x3a2620, ...obi(0xffd21f) }),
    P.doll({ keep: true, top: 0xffc72e, bottom: 0xe8623c, hair: H.twin, hairColor: 0x3a2620, scale: 0.72 }), P.doll({ keep: true, top: 0x2fa9a4, bottom: 0x394b66, hair: H.perm, hairColor: 0xd8903a, scale: 1.05 })];
  const wata = folk[2].arms[1].hand; part(wata, G.cyl(0.012, 0.012, 0.4, 6), 0xf4efe2, { p: [0, 0, 0.1], r: [1.6, 0, 0] }); part(wata, G.sphere(0.2, 12), 0xffb8d8, { p: [0, 0.02, 0.36] }); folk[2].set({ rx: -1.3, re: -0.8 }, true);
  w.folk = folk.map((d, i) => { d.mood = i % 2 ? 'happy' : 'calm'; slim(d, true); addDoll(d, g, [[-0.75, 0.8, 0.35, -0.3][i], 0, -2.2 - i * 0.85]); z.dolls.push(d); shade(d); return { d, x: [-0.75, 0.8, 0.35, -0.3][i], wx: [-1.0, 1.6, -0.7, 1.45][i], v: [0.55, 0.45, 0.95, 0.5][i], dir: i % 2 ? 1 : -1, ph: i * 2 }; });
  // 講師
  const e = w.sen = slim(P.makeSensei({ keep: true })); addDoll(e, g, [0, 0, 0.3]); z.dolls.push(e); e.look = view.pos; e.mood = 'glare'; shade(e);
  // 花火
  const rt = rays(16, true); w.fire = [0, 1, 2].map(i => ({ m: plane(g, 1, 1, new THREE.MeshBasicMaterial({ map: rt, transparent: true, depthWrite: false }), [0, 9, -24]), dot: part(g, G.sphere(0.13, 8), 0xfff3c0, { flat: true, line: 0 }), t: -0.6 - i * 1.3 }));
  w.fire.forEach(f => { f.m.visible = f.dot.visible = false; });
  w.dust = Array.from({ length: 6 }, () => { const m = part(g, G.sphere(0.2, 10), 0xfff6e0, { flat: true, line: 0.8 }); m.visible = false; return m; });

  w.layout = () => {
    const tv = Math.tan(view.fov * Math.PI / 360), th = tv * view.W / view.H, wide = view.W > view.H, X = wide ? 3.0 : 1.6, d = wide ? Math.max(6.3, 4.3 / th) : (X + 0.78) / th;
    // 題名の下の端（画面の上から何px か。style.css の #title h1 と同じ計算）。題名が画面に占める割合が大きいほど、景色を下げ、ドアを小さくする
    const top = parseFloat(getComputedStyle($('#title h1')).top); if (top > 0) w.top = top; const lim = THREE.MathUtils.clamp, tb = (w.top ?? 70) + lim(view.W * 0.215, 64, 124) * 1.06 + lim(view.W * 0.092, 28, 56) * 1.14 + 45, low = wide ? 0 : lim((tb / view.H - 0.31) / 0.06, 0, 1), up = wide ? 0.2 : 0.13 + 0.1 * low;
    w.home = { p: V3(0, 1.6, d + 0.3), l: V3(0, 1.6 + d * tv * up, 0.3) };
    for (const [o, s] of [[w.jp, -1], [w.en, 1]]) { o.at = V3(s * X, 0, 0); o.ry = -s * (wide ? 0.42 : 0.5); o.g.scale.x = wide ? 1 : 0.76; o.g.position.copy(o.at); o.g.rotation.y = o.ry; }
    w.pools[0].position.x = -X; w.pools[1].position.x = X; w.flags[0].position.set(wide ? -2.6 : -1.5, 0, wide ? -3 : -1.6); w.flags[1].position.set(wide ? -1.3 : 0.92, 0, wide ? -4.5 : -2); w.senHome = V3(wide ? -0.95 : 0, 0, wide ? 0.9 : 0.75);
    // ドア：縦長では階段の上（講師の頭より上）、横長では題名の下・講師の右
    const D0 = w.door, k = wide ? 0.8 : 1 - 0.2 * low, dz = d + 8.3, y1 = 1.6 + dz * Math.tan(Math.atan((1 - 2 * (tb + 3) / view.H) * tv) + Math.atan(tv * up)), y0 = wide ? -1.53 : lim(y1 - (D0.F + 4.17) * k, -2.2 * k, 0.6), z0 = -8 + (2.5 + Math.min(0, y0) / k * 0.77) * k, z1 = wide ? 4 : 3.2; D0.s = k; D0.g.scale.setScalar(k); D0.g.position.set(wide ? 0.7 : 0, y0, -8); w.wide = wide; w.rug.position.set(D0.g.position.x, 0.006, (z0 + z1) / 2); w.rug.scale.set(1.25 * k, z1 - z0, 1);
    if (!w.away) { w.base.p.copy(w.home.p); w.base.l.copy(w.home.l); }
  };
  w.frame = (dt, t) => {
    if (w.W !== view.W || w.H !== view.H) { const first = !w.W; w.W = view.W; w.H = view.H; if (!first) { w.layout(); if (!w.busySen) w.sen.root.position.copy(w.senHome); } }
    // 歩くゆれ
    w.ph += dt * (w.walk ? 11 : 2.6); const a = calm ? 0 : w.walk ? 1 : 0.45, sx = Math.sin(w.ph) * a, sy = Math.abs(Math.cos(w.ph)) * a;
    view.pos.set(w.base.p.x + sx * 0.035, w.base.p.y + sy * 0.05, w.base.p.z); view.look.set(w.base.l.x + sx * 0.02, w.base.l.y + sy * 0.03, w.base.l.z);
    w.jp.wave(t); w.en.wave(t + 1); w.door.wave(t); w.flags.forEach((f, i) => { f.userData.b.rotation.y = Math.sin(t * 1.4 + i * 2) * 0.28; });
    for (const f of w.folk) {
      const r = f.d.root, s = Math.sin(t * 7 * f.v + f.ph); r.position.z += f.dir * f.v * dt; if (r.position.z > -1.9) f.dir = -1; if (r.position.z < -4.7) f.dir = 1; const cx = w.door.g.position.x, fx = w.wide ? f.wx : f.x; r.position.x += ((w.aside ? cx + (fx < cx ? -1.5 : 1.5) : fx) - r.position.x) * Math.min(1, dt * 6);
      r.rotation.y += ((f.dir > 0 ? 0 : Math.PI) - r.rotation.y) * Math.min(1, dt * 5); r.position.y = Math.abs(s) * 0.05; f.d.set({ lk: s * 0.55, rk: -s * 0.55, lx: -s * 0.5 }); if (f.d !== folk[2]) f.d.set({ rx: s * 0.5 });
    }
    for (const f of w.fire) {
      f.t += dt; if (f.t < 0) continue;
      if (!f.on) { f.on = true; f.x = (Math.random() < 0.5 ? -1 : 1) * (view.W > view.H ? rnd(2, 14) : rnd(3, 10)); f.y = view.W > view.H ? rnd(8, 12) : rnd(13, 21); f.m.material.color.set(any([0xffd83a, 0xff6a8a, 0x6adcff, 0x9cff7a, 0xffffff])); f.size = rnd(6, 9); }
      const u = f.t / 0.8, b = (f.t - 0.8) / 1.3;
      f.dot.visible = u < 1; f.dot.position.set(f.x, 2 + (f.y - 2) * ease.out(Math.min(1, u)), -24);
      f.m.visible = b > 0 && b < 1; if (f.m.visible) { f.m.position.set(f.x, f.y - b * b * 0.8, -24); f.m.scale.setScalar(f.size * (0.15 + 0.85 * ease.out(Math.min(1, b * 1.6)))); f.m.material.opacity = b < 0.55 ? 1 : 1 - (b - 0.55) / 0.45; }
      if (b >= 1) { f.on = false; f.t = -rnd(1.2, 4.5); f.m.visible = false; }
    }
  };
  w.layout();
  return w;
}
const puff = (w, p) => w.dust.forEach((m, i) => { const a = i / 6 * 6.28; m.visible = true; bg(tween(0.45, k => { m.position.set(p.x + Math.cos(a) * 0.7 * k, 0.12 + k * 0.15, p.z + Math.sin(a) * 0.35 * k + 0.1); m.scale.setScalar(Math.max(0.01, (0.5 + k) * (1 - k))); }, ease.out).then(() => { m.visible = false; })); });

/** ばらばらに飛んできて、ガチャガチャとはまる（1.6秒以内） */
async function intro(w, el) {
  const from = (o, d, p, r, dur = 0.55) => { const p1 = o.position.clone(), r1 = o.rotation.clone(), p0 = p1.clone().add(V3(...p)), f = k => { o.position.lerpVectors(p0, p1, k); o.rotation.set(r1.x + r[0] * (1 - k), r1.y + r[1] * (1 - k), r1.z + r[2] * (1 - k)); }; f(0); return wait(d).then(() => tween(dur, f, ease.back)); };
  const e = w.sen; w.busySen = true; e.root.position.set(w.senHome.x, 9, w.senHome.z); e.root.visible = false;
  ['tap', 'step', 'tap', 'cup', 'step', 'tap', 'step'].forEach((n, i) => audio.play(n, { delay: 0.3 + i * 0.11 })); audio.play('whoosh');
  bg(Promise.all([
    from(w.jp.g, 0.08, [-7, 1.5, 2], [0.4, -2.2, 0.9]), from(w.en.g, 0.24, [7, 2.5, 2], [-0.3, 2.4, -1.0]), from(w.far, 0, [0, -12, 0], [0, 0, 0.3], 0.5), from(w.ropes, 0.42, [0, 6, 0], [0.5, 0, 0.3], 0.5),
    from(w.door.g, 0.3, [0, -8, 0], [0, 0, 0], 0.6), from(w.flags[0], 0.5, [-3, 6, 1], [0, 0, 3], 0.45), from(w.flags[1], 0.6, [3, 6, 1], [0, 0, -3], 0.45),
    ...w.folk.map((f, i) => { const r = f.d.root; r.scale.setScalar(0.01); return wait(0.5 + i * 0.07).then(() => move(r, { s: f.d.o.scale ?? 1 }, 0.35, ease.back)); }),
  ]));
  await wait(1.12); e.root.visible = true; e.set({ lx: -2.6, rx: -2.6, le: -0.2, re: -0.2, lk: 0.5, rk: -0.5 }, true); e.mood = 'angry';
  await tween(0.24, k => { e.root.position.y = 9 * (1 - k); }, t => t * t);
  shake(0.75); audio.play('crash', { volume: 0.7 }); puff(w, w.senHome); e.root.scale.set(1.5, 0.66, 1.5); e.set({ lk: 0, rk: 0 }); e.rest(); bg(move(e.root, { s: 1.1 }, 0.4, ease.back)); el.classList.add('hit');
}
/** 縁日の道で、講師がときどきする変な動き */
async function antics(z, w, tok) {
  const e = w.sen, r = e.root, h = () => w.senHome, on = async p => { await p; if (tok !== z.tok) throw STOP; };
  let last = -1; await on(wait(0.6)); e.mood = 'glare'; w.busySen = false;
  for (;;) {
    await on(wait(rnd(2, 3.6))); let n; do n = Math.random() * 4 | 0; while (n === last); last = n; w.busySen = true;
    if (n === 0) { // そっぽを向いて、急にこちらを見る
      e.look = null; e.mood = 'calm'; await on(move(r, { r: [0, 1.5, 0] }, 0.35)); await on(wait(1)); audio.play('fusumaBang', { volume: 0.5 }); e.look = view.pos; e.mood = 'shock'; r.rotation.y = 0; shake(0.25);
      await on(move(r, { p: [h().x, 0, h().z + (w.home.p.z - h().z) * 0.42] }, 0.16, ease.out)); e.mood = 'glare'; await on(wait(0.9)); await on(move(r, { p: h().toArray() }, 0.5));
    } else if (n === 1) { // 屋台の屋根から顔を出す
      const s = Math.random() < 0.5 ? w.jp : w.en, b = V3(s.en ? -0.6 : 0.6, 0, -0.75).applyAxisAngle(UP, s.ry).add(s.at); audio.play('boing', { volume: 0.6 }); e.set({ lx: -2.8, rx: -2.8, le: 0, re: 0 }); await on(move(r, { p: [r.position.x, 9, r.position.z] }, 0.4, ease.in)); r.position.set(b.x, 0.9, b.z); e.rest(); await on(wait(0.7));
      await on(move(r, { p: [b.x, 2.42, b.z] }, 0.5, ease.back)); e.mood = 'glare'; await on(wait(1.2)); e.mood = 'angry'; await on(move(r, { r: [0, 0, s.en ? 0.35 : -0.35] }, 0.2)); await on(wait(0.6)); await on(move(r, { p: [b.x, 0.9, b.z], r: [0, 0, 0] }, 0.25, ease.in)); await on(wait(0.3));
      r.position.set(h().x, 8, h().z); await on(move(r, { p: h().toArray() }, 0.22, ease.in)); shake(0.45); audio.play('step'); puff(w, h()); e.mood = 'glare';
    } else if (n === 2) { // 指し棒でしかる
      e.point(); e.mood = 'angry'; audio.play('tick'); say(e, any(D.street)); await on(wait(1.5)); hush(); e.rest(); e.snappy = 11; e.mood = 'glare';
    } else { // くるくる回って決めポーズ
      e.set({ lx: -1.6, rx: -1.6, lz: -1.2, rz: 1.2, le: 0, re: 0 }); audio.play('whoosh', { volume: 0.5 }); await on(move(r, { r: [0, Math.PI * 6, 0] }, 1.0, ease.io)); r.rotation.y = 0; e.mood = 'happy'; e.set({ lx: -2.7, lz: 0.2, rx: 0.3, rz: 0.9, re: -1.6 }); audio.play('twinkle', { volume: 0.4 }); await on(wait(1)); e.rest(); e.mood = 'glare';
    }
    w.busySen = false;
  }
}

// ================================================================ 射的
const PX = 0.8, PY = 0.87;
function buildBooth(z, en) {
  const g = group(z.root), W = L[en ? 'en' : 'jp'], b = { g, en, cats: en ? EN : JP, cat: 0, sel: 4, kick: 0, prizes: [], shots: 0, aim: null, up: 0, side: -1 }, st = group(g), A = en ? 0x1457d6 : 0xe3122d, CR = 0xfff3d6, RX = [Math.PI / 2, 0, 0];
  for (let i = -17; i <= 17; i++) part(st, G.box(0.42, 6, 0.02), i % 2 ? CR : A, { p: [i * 0.42, 2.2, -2.95], line: 0 });
  for (let i = -13; i <= 13; i++) part(st, G.cyl(0.21, 0.21, 0.05, 16), i % 2 ? A : CR, { p: [i * 0.41, 3.72, -0.75], r: RX, line: 0.9 });
  part(st, G.box(9, 0.6, 0.06), CR, { p: [0, 4.02, -0.76] });
  part(st, G.box(9, 1.2, 0.5), A, { p: [0, -0.02, 0.15] }); for (let i = -8; i <= 8; i++) part(st, G.box(0.16, 1.1, 0.02), CR, { p: [i * 0.5, -0.05, 0.41], line: 0 }); part(st, G.box(9.2, 0.07, 0.7), 0xe9c890, { p: [0, 0.6, 0.15] });
  // 横長の画面で見える、両わきの景品（だるまと、まねき猫）
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) {
    part(st, G.box(1.6, 0.06, 0.4), 0xb56a38, { p: [s * 2.35, 0.47 + r * PY, -1.6] });
    for (const q of [0, 1]) {
      const x = s * (2.0 + q * 0.7), y = 0.5 + r * PY;
      if ((r + q) % 2) { part(st, G.sphere(0.26, 16), 0xe3122d, { p: [x, y + 0.25, -1.6] }); part(st, G.sphere(0.18, 14), 0xffe6c8, { p: [x, y + 0.29, -1.44], s: [1, 0.72, 0.6] }); for (const e of [-1, 1]) part(st, G.sphere(0.045, 8), 0x1a1410, { p: [x + e * 0.07, y + 0.31, -1.34], line: 0 }); }
      else { part(st, G.sphere(0.24, 16), 0xffffff, { p: [x, y + 0.2, -1.6], s: [1, 1.05, 0.9] }); part(st, G.sphere(0.2, 16), 0xffffff, { p: [x, y + 0.52, -1.56] }); for (const e of [-1, 1]) { part(st, G.cone(0.08, 0.14, 8), 0xff8a7a, { p: [x + e * 0.13, y + 0.7, -1.56], r: [0, 0, -e * 0.4] }); part(st, G.sphere(0.03, 8), 0x1a1410, { p: [x + e * 0.07, y + 0.55, -1.37], line: 0 }); } part(st, G.torus(0.17, 0.035, 6.3, 14), 0xe3122d, { p: [x, y + 0.37, -1.55], r: RX }); }
    }
  }
  pack(st);
  // 回る棚
  const rack = b.rack = group(g, [0, 0, -1.6]), rs = group(rack); part(rs, G.box(2.62, 2.95, 0.08), 0x7a4426, { p: [0, 1.82, -0.24] });
  for (let r = 0; r < 3; r++) { const y = 0.56 + (2 - r) * PY; part(rs, G.box(2.62, 0.06, 0.46), 0xc98a52, { p: [0, y - 0.03, 0.02] }); part(rs, G.box(2.64, 0.1, 0.04), r === 1 ? 0xffd21f : 0xfffdf5, { p: [0, y - 0.05, 0.26], line: 0.8 }); }
  for (const s of [-1, 1]) part(rs, G.box(0.07, 2.95, 0.5), 0x7a4426, { p: [s * 1.31, 1.82, 0] });
  pack(rs);
  // 景品の箱
  b.tag = [W.soon, W.open, W.tried, W.clear].map((t, i) => sign(256, 100, (c, w, h) => { c.fillStyle = ['#fffdf5', '#ffd800', '#fffdf5', '#e3122d'][i]; c.strokeStyle = '#1a1410'; c.lineWidth = 9; c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 12); c.fill(); c.stroke(); txt(c, t, w / 2, h / 2 + 4, 60, w - 40, ['#1a1410', '#e3122d', '#1457d6', '#fffdf5'][i]); }, { transparent: true }));
  const far = o => (o.s[2] && z.prog?.[o.s[2]]) || null, tagOf = o => { const p = far(o); return !o.s[2] ? 0 : p?.clear ? 3 : p?.got ? 2 : 1; }; // 札：準備中・はじめて・挑戦中・クリア
  for (let i = 0; i < 9; i++) {
    const p = group(rack, [(i % 3 - 1) * PX, 0.56 + (2 - (i / 3 | 0)) * PY, 0.06]), o = { g: p, i, home: p.position.clone() };
    part(p, G.round(0.72, 0.78, 0.2, 0.04), new THREE.Color(COL[i]).getHex(), { p: [0, 0.39, 0], line: 1.1 }); o.pic = tile(p, 0.64, 0.545, b.tag[0], i, 3, 3, [0, 0.475, 0.106]); o.name = tile(p, 0.66, 0.165, b.tag[0], i, 3, 3, [0, 0.105, 0.107]); o.tag = plane(p, 0.36, 0.14, b.tag[0], [0.2, 0.735, 0.118], [0, 0, -0.1]); b.prizes.push(o);
  }
  b.livePic = plane(rack, 0.64, 0.545, z.gal.live, [0, 0, 0]); b.box = new THREE.Box3(V3(-0.39, -0.03, -0.12), V3(0.39, 0.86, 0.16));
  b.frame = part(rack, G.round(0.84, 0.9, 0.12, 0.06), 0xffd800, { flat: true, line: 1.3 });
  // 講師（台の向こう。ふだんは目だけ出している）
  const e = b.sen = slim(P.makeSensei({ keep: true })); addDoll(e, g, [0, 0, 0]); z.dolls.push(e); e.look = view.pos; e.mood = 'glare';
  // 銃・コルク・命中の光
  const gun = b.gun = group(cam, [0.17, -0.9, -0.6]), gs = group(gun); part(gs, G.cyl(0.021, 0.025, 0.74, 12), 0x3a3a44, { p: [0, 0.045, -0.3], r: RX }); part(gs, G.round(0.075, 0.1, 0.55, 0.03), 0xb56a38, { p: [0, 0, 0.02] }); part(gs, G.box(0.02, 0.03, 0.02), 0xe3122d, { p: [0, 0.085, -0.63] }); part(gs, G.cyl(0.03, 0.03, 0.06, 12), 0xf2c230, { p: [0, 0.045, -0.64], r: RX, line: 0.7 }); part(gs, G.torus(0.035, 0.008, 6.3, 12), 0x3a3a44, { p: [0, -0.07, 0.06], r: [0, Math.PI / 2, 0], line: 0.5 }); pack(gs);
  b.corkIn = part(gun, G.cyl(0.018, 0.022, 0.05, 10), 0xe0b070, { p: [0, 0.045, -0.69], r: RX, line: 0.7 });
  b.cork = part(g, G.cyl(0.04, 0.052, 0.12, 12), 0xe0b070, {}); b.cork.visible = false;
  b.hit = plane(g, 1.1, 1.1, new THREE.MeshBasicMaterial({ map: rays(12), transparent: true, depthTest: false }), [0, 0, 0]); b.hit.visible = false; b.hit.renderOrder = 5;

  b.nameTex = new Map();
  const names = shelf => { if (!b.nameTex.has(shelf)) b.nameTex.set(shelf, sign(792, 198 * 3, c => shelf[1].forEach((s, i) => { const x = i % 3 * 264, y = (i / 3 | 0) * 198; c.fillStyle = COL[i]; c.fillRect(x, y, 264, 198); c.save(); c.translate(x + 132, y + 99); c.scale(1, 3); txt(c, s[0], 0, 2, 54, 244, '#fff'); c.restore(); }))); return b.nameTex.get(shelf); };
  /** 棚の中身を入れかえる */
  b.fill = n => { b.cat = n; const sh = b.cats[n], pic = z.gal.first(sh), nm = names(sh); b.prizes.forEach((o, i) => { o.s = sh[1][i]; o.pic.material = pic; o.name.material = nm; o.tag.material = b.tag[tagOf(o)]; o.g.position.copy(o.home); o.g.rotation.set(0, 0, 0); }); };
  b.pick = (i, quiet) => {
    b.sel = i; const o = b.prizes[i]; z.gal.play(o.s[1]); b.prizes.forEach(q => { q.pic.visible = q !== o; }); o.g.add(b.livePic, b.frame); b.livePic.position.set(0, 0.475, 0.106); b.frame.position.set(0, 0.39, -0.05); b.pop = 1; if (!quiet) audio.play('tap');
    b.name.innerHTML = `${T(o.s[0])}<p class="${o.s[2] ? 'ok' : ''}">${!o.s[2] ? W.later : far(o)?.got ? W.count(far(o)) : W.now}</p>`;
  };
  b.center = o => { o.g.updateWorldMatrix(true, false); return o.g.localToWorld(V3(0, 0.47, 0.12)); };
  b.senHead = () => { e.head.updateWorldMatrix(true, false); return e.head.localToWorld(V3(0, 0.06, 0.3)); };
  b.layout = () => {
    const tv = Math.tan(view.fov * Math.PI / 360), th = tv * view.W / view.H, wide = b.wide = view.W > view.H, d = wide ? 2.95 / (2 * tv * 0.8) : Math.max(1.3 / th, 2.75 / (2 * tv * 0.54));
    b.camP = V3(0, 1.75, -1.45 + d); b.gunHome = wide ? V3(0.2, -0.27, -0.62) : V3(0.13, -0.36, -0.72); b.senX = wide ? 1.55 : Math.min(0.9, th * (b.camP.z + 0.8) - 0.4);
    cut(b.camP, V3(0, wide ? 1.85 : 1.85 - 0.12 * tv * d, -1.45));
  };
  const tq = new THREE.Quaternion(), q0 = V3(0, 0, -1), v = V3(0, 0, 0);
  b.tick = (dt, t) => {
    if (b.W !== view.W || b.H !== view.H) { b.W = view.W; b.H = view.H; b.layout(); }
    b.pop = Math.max(0, (b.pop || 0) - dt * 4); const o = b.prizes[b.sel];
    if (!b.busy) b.prizes.forEach(q => { const on = q === o; q.g.scale.setScalar(on ? 1.05 + Math.sin(t * 5) * 0.018 + Math.sin(b.pop * 3.14) * 0.12 : 1); q.g.position.z += ((on ? 0.17 : 0.06) - q.g.position.z) * Math.min(1, dt * 14); });
    b.upNow += (b.up - b.upNow) * (1 - Math.exp(-dt * 13)); e.root.position.set(b.side * b.senX, -1.27 + b.upNow * 0.66, -0.8); // 講師の高さ
    // 銃の向き
    b.kick = Math.max(0, b.kick - dt * 5); cam.updateMatrixWorld(); v.copy(b.aim ?? b.center(o)); cam.worldToLocal(v); v.sub(gun.position).normalize(); tq.setFromUnitVectors(q0, v); gun.quaternion.slerp(tq, 1 - Math.exp(-dt * 16));
    gun.position.x += (b.gunHome.x + v.x * 0.12 - gun.position.x) * Math.min(1, dt * 14); gun.position.y += (b.gunHome.y - (b.gunUp ? 0 : 0.75) + Math.sin(t * 2.2) * 0.004 - gun.position.y) * Math.min(1, dt * 11); gun.position.z = b.gunHome.z + b.kick * 0.14;
    if (b.hit.visible) b.hit.quaternion.copy(cam.quaternion);
  };
  return b;
}

const tell = (t, s) => { const p = stamp(t, s); $('#stamp .t').style.setProperty('--sc', 'var(--ink)'); return p; };
/** コルクを撃つ。at：当たる場所 */
async function shoot(b, at) {
  b.corkIn.visible = false; b.kick = 1; b.gun.updateMatrixWorld(true); const a = b.gun.localToWorld(V3(0, 0.045, -0.7)), c = b.cork; audio.play('whoosh', { length: 0.18 }); audio.play('chopsticks', { volume: 1.3 }); shake(0.22);
  c.visible = true; await tween(0.15, k => { c.position.lerpVectors(a, at, k); c.rotation.set(k * 14, 0, k * 6); }, ease.lin);
  b.hit.position.copy(at); b.hit.visible = true; b.hit.material.opacity = 1; bg(tween(0.32, k => { b.hit.scale.setScalar(0.45 + k * 0.7); b.hit.material.opacity = k < 0.6 ? 1 : (1 - k) / 0.4; }, ease.out).then(() => { b.hit.visible = false; }));
}
/** コルクがはね返って落ちる */
const bounce = (b, to, h = 0.9, dur = 0.75) => { const c = b.cork, a = c.position.clone(); c.visible = true; return tween(dur, k => { c.position.lerpVectors(a, to, k); c.position.y += Math.sin(k * Math.PI) * h; c.rotation.x += 0.35; c.rotation.z += 0.21; }, ease.lin).then(() => { c.visible = false; }); };

/** 準備中を撃ったとき */
async function soon(b, o) {
  const w = L[b.en ? 'en' : 'jp'], n = b.miss = ((b.miss ?? -1) + 1) % 3, g = o.g, e = b.sen, eye = (x, y, z) => cam.localToWorld(V3(x, y, z));
  if (n === 1) bg(tween(0.62, k => { g.position.y = o.home.y + Math.sin(k * Math.PI) * 0.36; g.rotation.z = Math.sin(k * Math.PI * 2) * 0.3; }, ease.lin).then(() => { audio.play('step'); }));
  await shoot(b, b.center(o));
  if (n === 0) { // びくともしない。コルクだけがこちらへ
    audio.play('boing'); bg(tween(0.3, k => { g.rotation.z = Math.sin(k * 40) * 0.025 * (1 - k); }, ease.lin)); await Promise.all([tell(w.miss[0], 0.95), bounce(b, eye(0.02, 0.06, -0.3), 0.25, 0.42).then(() => { audio.play('tap'); shake(0.35); return bounce(b, eye(0.05, -0.5, -0.32), 0, 0.4); })]);
  } else if (n === 1) { audio.play('awkward', { volume: 0.7 }); await Promise.all([tell(w.miss[1], 0.95), bounce(b, V3(0.2, -0.3, -1), 0.1, 0.4)]); }
  else { // のけぞって、いきおいよく打ち返す
    b.cork.visible = false; audio.play('slide', { volume: 0.6 }); await move(g, { r: [-0.6, 0, 0] }, 0.28, ease.out); audio.play('boing'); bg(move(g, { r: [0, 0, 0] }, 0.5, ease.back)); b.up = 0.75;
    await Promise.all([tell(w.miss[2], 0.95), bounce(b, b.senHead(), 0.5, 0.45).then(() => { audio.play('cup'); e.mood = 'shock'; shake(0.2); })]);
  }
  // 講師がしゃがんで拾う
  b.up = -0.7; await wait(0.3); audio.play('tap'); b.up = 0.85; e.mood = 'glare'; b.talk = ((b.talk ?? -1) + 1) % 4; say(e, w.talk[b.talk]); await wait(1.05); hush(); b.up = 0.12; g.rotation.set(0, 0, 0);
}
/** 講師を撃ったとき。3回目はおだんごが飛ぶ */
async function rude(b) {
  const w = L[b.en ? 'en' : 'jp'], e = b.sen, n = b.shots++ % 3; b.up = Math.max(b.up, 0.45); await wait(0.12); b.aim = b.senHead(); await wait(0.14); await shoot(b, b.senHead());
  audio.play('cup'); audio.play('boing', { volume: 0.7 }); bg(bounce(b, V3(b.side * -0.9, -0.3, -0.2), 0.9)); e.mood = 'shock'; e.set({ bow: -0.25 }); await wait(0.22);
  if (n === 2) {
    b.bald = true; const u = e.bun, p = b.bunP ||= u.position.clone(); audio.play('launch', { volume: 0.7 }); b.up = 0.8;
    bg(tween(1.0, k => { u.position.set(p.x - b.side * k * 1.6, p.y + k * 3.4 - k * k * 0.6, p.z + k * 0.8); u.rotation.set(k * 14, k * 9, 0); u.scale.setScalar(1 + k * 0.5); }, ease.out).then(() => { u.visible = false; audio.play('twinkle'); }));
    await tell(w.bun, 0.9);
  }
  e.mood = 'angry'; e.point(); e.set({ bow: 0.15 }); b.up = 1.12 + n * 0.16; shake(0.8); flash('#ffd800', 0.7); shout(w.rude); audio.play('shout'); await wait(1.0); show('#shout', false); say(e, w.angry[n]); await wait(0.95); hush(); e.set({ bow: 0 }); e.rest(); e.snappy = 11; b.up = 0.12; e.mood = n ? 'angry' : 'glare'; b.aim = null;
  if (b.bald) bg(wait(2.5).then(() => { const u = e.bun, p = b.bunP; u.visible = true; u.rotation.set(0, 0, 0); u.scale.setScalar(1); b.up = 0.45; b.bald = false; return tween(0.45, k => { u.position.set(p.x, p.y + (1 - k) * 2.6, p.z); }, ease.bounce); }).then(() => audio.play('step')));
}
/** 当たり：手前に落ちてきて、絵の中へ */
async function win(b, o) {
  const g = o.g, e = b.sen; await shoot(b, b.center(o)); bg(bounce(b, V3(0.7, -0.3, -0.4), 0.7)); audio.play('step'); audio.play('slide', { delay: 0.1 }); shake(0.3); b.up = 0.8; e.mood = 'shock';
  await tween(0.6, k => { g.rotation.z = Math.sin(k * 19) * 0.16 * (0.4 + k); g.rotation.x = -0.28 * Math.sin(k * Math.PI); }, ease.lin); b.gunUp = false; say(e, L[b.en ? 'en' : 'jp'].go); e.mood = 'happy';
  await move(g, { r: [0.85, 0, 0.12], p: [g.position.x, g.position.y - 0.12, g.position.z + 0.42] }, 0.3, ease.in);
  o.tag.visible = false; b.frame.visible = false; b.g.attach(g); audio.play('launch', { volume: 0.7 }); audio.play('whoosh', { delay: 0.1 });
  const p0 = g.position.clone(), q0 = g.quaternion.clone(), q1 = new THREE.Quaternion(), sp = new THREE.Quaternion(), X = V3(1, 0, 0), p1 = V3(0, 0, 0), up = V3(0, 0, 0);
  const place = (k, d) => { cam.updateMatrixWorld(); q1.copy(cam.quaternion); up.set(0, 0.475, 0.1).applyQuaternion(q1); p1.set(0, 0, -d); cam.localToWorld(p1); p1.sub(up); g.position.lerpVectors(p0, p1, k); g.position.y += Math.sin(k * Math.PI) * 0.3; sp.setFromAxisAngle(X, (1 - k) * Math.PI * 2); g.quaternion.slerpQuaternions(q0, q1, k).multiply(sp); };
  g.scale.setScalar(1); await tween(0.62, k => place(k, 0.34), t => t * t); hush(); shake(0.5); audio.play('fusumaBang'); await tween(0.42, k => place(1, 0.34 - k * 0.22), ease.in);
}

// ================================================================ 本体
export async function title(o = {}) {
  // 読めたステージだけ遊べるようにする。o.progress = 進みぐあい（Promise）
  for (const [, l] of [...JP, ...EN]) for (const s of l) { s.id ??= s[2]; s[2] = s.id && (!o.ready || o.ready.includes(s.id)) ? s.id : undefined; }
  const z = { root: group(S), dolls: [], offs: [], q: [], tok: 0, gal: null }, el = $('#title'), h1 = $('h1', el), menu = $('.menu', el), hint = $('.hint', el), topBar = $('.top', el), topHTML = topBar.innerHTML, corner = $('[data-do="en"]', el), extra = [], HS = [hands.L, hands.R];
  o.progress?.then(p => { z.prog = p; for (const k in booths) booths[k].fill(booths[k].cat); }).catch(() => {}); // 屋台に着く前に届く
  const old = { bg: S.background, hc: hemi.color.clone(), hg: hemi.groundColor.clone(), hi: hemi.intensity, sc: sun.color.clone(), si: sun.intensity, sp: sun.position.clone(), hs: HS.map(h => h.root.scale.x) };
  const add = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; el.append(e); extra.push(e); return e; };
  const next = async () => { while (!z.q.length) await wait(0.02); const e = z.q.shift(); z.q.length = 0; return e; };
  let w = null, b = null, en = false; const booths = {}, noFly = o.skipIntro || o.start === 'jp' || (!o.motion && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------------- 画面の部品
  const mute = () => { const m = $('[data-do="mute"]', el); m.innerHTML = icon(audio.muted ? 'mute' : 'sound'); m.setAttribute('aria-label', en ? (audio.muted ? 'Sound off' : 'Sound on') : audio.muted ? '音なし' : '音あり'); const s = $('[data-do="set"]', el); s.innerHTML = icon('gear'); s.setAttribute('aria-label', en ? D.setHE : D.setH); };
  const settings = () => {
    const J = (a, c) => en ? c : a, p = panel(`<h2>${J(D.setH, D.setHE)}</h2><label>${J(D.snd, D.sndE)}<input type="checkbox" data-s="snd" ${audio.muted ? '' : 'checked'}></label><label>${J(D.calm, D.calmE)}<input type="checkbox" data-s="calm" ${calm ? 'checked' : ''}></label><h3>${J(D.made, D.madeE)}</h3>${J(D.credit, D.creditE).map(t => `<p class="cr">${t}</p>`).join('')}`);
    if (en) $('[data-close]', p).textContent = D.closeE;
    p.onchange = e => { const c = e.target; if (c.dataset.s === 'snd') { audio.setMuted(!c.checked); mute(); } if (c.dataset.s === 'calm') setCalm(c.checked); audio.play('tap'); };
  };
  const who = () => panel(`<h2>${D.whoH}</h2><ul><li class="sel">${D.who1}<br><small>${D.sel}</small></li>${D.others.map(t => `<li class="no">${t}<br><small>${L.jp.soon}</small></li>`).join('')}</ul>`);
  const how = () => panel(`<h2>${D.how}</h2><ol class="how">${D.howT.map(t => `<li>${t}</li>`).join('')}</ol>`);
  const click = e => {
    const t = e.target.closest('button'); if (!t || !el.contains(t)) return; audio.unlock(); const k = t.dataset.do;
    if (k === 'mute') { audio.setMuted(!audio.muted); mute(); audio.play('tap'); } else if (k === 'set') { audio.play('tap'); settings(); } else if (k === 'who') { audio.play('tap'); who(); } else if (k === 'how') { audio.play('tap'); how(); }
    else if (k === 'zukan') { audio.play('tap'); dispatchEvent(new CustomEvent('zukan')); } else if (k === 'en') z.q.push({ k: 'stall', v: 'en' }); else if (k) z.q.push({ k, v: t.dataset.v });
  };
  // 3Dの物をタップ
  const ray = new THREE.Raycaster(), inv = new THREE.Matrix4(), v = V3(0, 0, 0), over = (obj, box) => { obj.updateWorldMatrix(true, false); const h = ray.ray.clone().applyMatrix4(inv.copy(obj.matrixWorld).invert()).intersectBox(box, v); return h ? h.applyMatrix4(obj.matrixWorld).distanceTo(ray.ray.origin) : Infinity; };
  const headBox = new THREE.Box3(V3(-0.36, -0.3, -0.3), V3(0.36, 0.55, 0.36)); let down = null;
  const pd = e => { audio.unlock(); down = $('#panel')?.open || e.target !== R.domElement ? null : { x: e.clientX, y: e.clientY }; };
  const pu = e => {
    if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) { if (b) z.q.push({ k: 'swipe', v: dx < 0 ? 1 : -1 }); return; } if (Math.hypot(dx, dy) > 24) return;
    ray.setFromCamera(new THREE.Vector2(e.clientX / view.W * 2 - 1, 1 - e.clientY / view.H * 2), cam);
    if (b) { if (over(b.sen.head, headBox) < Infinity) { z.q.push({ k: 'sensei' }); return; } let best = Infinity, n = -1; b.prizes.forEach((p, i) => { const d = over(p.g, b.box); if (d < best) { best = d; n = i; } }); if (n >= 0) z.q.push({ k: 'prize', v: n }); }
    else if (w) { const a = over(w.jp.g, w.jp.box), c = over(w.en.g, w.en.box), h = over(w.door.g, w.door.box); if (h < Math.min(a, c)) z.q.push({ k: 'honban' }); else if (Math.min(a, c) < Infinity) z.q.push({ k: 'stall', v: a < c ? 'jp' : 'en' }); }
  };
  const kd = e => { if (!b || $('#panel')?.open || e.target.closest?.('button')) return; const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key]; if (m) z.q.push({ k: 'pick', v: (b.sel + m + 9) % 9 }); else if (e.key === 'Enter' || e.key === ' ') z.q.push({ k: 'fire' }); else if (e.key === 'Escape') z.q.push({ k: 'back' }); };

  const streetDom = first => {
    en = false; el.className = first ? 'street motion' : 'street'; el.lang = 'ja'; const C = first ? ' fly' : '', f = (x, y, r, s, d) => first ? ` style="--x:${x}vw;--y:${y}vh;--r:${r}deg;--s:${s};--d:${d}"` : '';
    corner.dataset.do = 'en'; corner.className = 'plate y'; corner.innerHTML = 'EN'; corner.setAttribute('aria-label', 'English');
    // 題名は3枚重ね（黒いふち・白いふち・赤い字）で、1文字ずつ飛んでくる
    const fl = [[-120, -40, -200], [40, -90, 160], [-30, 110, -140], [120, 30, 220]], tilt = [-7, 5, -4, 9], row = c => `<div class="${c}">${[...'無礼者！'].map((t, i) => `<span class="ch${C}"${f(...fl[i], 2.6, 60 + i * 95)}><i style="--t:${tilt[i]}deg">${t}</i></span>`).join('')}</div>`;
    h1.hidden = false; h1.innerHTML = `<div class="logo" aria-hidden="true">${row('k')}${row('w')}${row('r')}</div><div class="l2${C}"${f(-130, 20, -30, 1.6, 480)}>${T('マナーサバイバル')}</div><p class="${C}"${f(110, 60, 60, 1, 600)}>${D.sub}</p>`;
    menu.innerHTML = [['zukan', 'book', D.zukan], ['who', 'face', D.who], ['how', 'q', D.how]].map(([k, i, t], n) => `<button class="plate${C}" data-do="${k}"${f([-90, 0, 90][n], 60, [-90, 120, 90][n], 1.4, 560 + n * 90)}>${icon(i)}${t}</button>`).join(''); hint.textContent = D.hint; hint.hidden = false;
    extra.splice(0).forEach(e => e.remove());
    add('stalls', `<button class="stall l${C}" data-do="stall" data-v="jp"${f(-90, 20, -70, 1.3, 380)}><b>${D.jpSign}</b>${D.jpNote}</button><button class="stall r${C}" lang="en" data-do="stall" data-v="en"${f(90, 30, 70, 1.3, 470)}><b>${D.enSign}</b>${D.enTop}</button><button class="honban${C}" data-do="honban"${f(0, 80, 40, 1.5, 560)}><b>${D.hb}</b><span>${D.hbNote}</span></button>`); mute();
    if (first) topBar.querySelectorAll('button').forEach((m, i) => { m.classList.add('fly'); m.style.cssText = `--x:${[-60, 60, 90][i]}vw;--y:-40vh;--r:${i ? 200 : -200}deg;--s:1.5;--d:${620 + i * 70}`; });
  };
  const boothDom = () => {
    en = b.en; const W = L[en ? 'en' : 'jp']; el.className = 'booth'; el.lang = en ? 'en' : 'ja'; h1.hidden = hint.hidden = true; extra.splice(0).forEach(e => e.remove());
    corner.dataset.do = 'back'; corner.className = 'plate'; corner.innerHTML = icon('back') + W.back; corner.setAttribute('aria-label', W.back);
    b.catEl = en ? add('cats one', `<p>${T(D.enSign)}</p>`) : add('cats', b.cats.map((c, i) => `<button data-do="cat" data-v="${i}" aria-pressed="${i === b.cat}"><span>${c[0].replace('\n', '<br>')}</span></button>`).join(''));
    b.name = add('name', ''); b.name.setAttribute('aria-live', 'polite'); menu.innerHTML = `<button class="plate go" data-do="fire">${W.fire}</button>`; mute();
  };

  // ---------------- 手：銃に持たせる／もどす
  const seat = () => { HS.forEach(h => { b.gun.add(h.root); h.root.visible = true; h.root.scale.setScalar(0.66); h.point = 0; h.thumb = 0.8; }); hands.R.root.position.set(0.035, -0.11, 0.12); hands.R.root.rotation.set(-0.75, 0.15, 0.3); hands.R.curl = 0.8; hands.L.root.position.set(-0.055, -0.1, -0.2); hands.L.root.rotation.set(-0.6, 0.1, -0.45); hands.L.curl = 0.75; };
  const unseat = () => HS.forEach((h, i) => { if (h.root.parent !== cam) cam.add(h.root); h.root.scale.setScalar(old.hs[i]); h.root.position.set(h.side * 0.3, -1.1, -0.7); h.root.rotation.set(0, 0, 0); h.root.visible = false; h.item.clear(); h.curl = 0.25; h.point = 0; h.thumb = 0.3; });

  // ---------------- 道
  const walk = async (p, l, dur) => { const p0 = w.base.p.clone(), l0 = w.base.l.clone(); w.walk = true; for (let i = 0; i < dur / 0.29; i++) audio.play('step', { delay: i * 0.29, volume: 0.7 }); await tween(dur, k => { w.base.p.lerpVectors(p0, p, k); w.base.l.lerpVectors(l0, l, k); }); w.walk = false; };
  const spot = (s, x, y, d) => V3(x, y, d).applyAxisAngle(UP, s.ry).add(s.at);
  const street = async from => {
    b = null; w.g.visible = true; for (const k in booths) { booths[k].g.visible = booths[k].gun.visible = false; } w.jp.open(0); w.en.open(0); audio.bgm('title');
    const fly = !from && !noFly, e = w.sen; w.away = !!from; w.layout(); streetDom(fly); e.rest(); e.snappy = 11; e.mood = 'glare'; e.look = view.pos; e.root.visible = true; e.root.position.copy(w.senHome); e.root.rotation.set(0, 0, 0); e.root.scale.setScalar(1.1);
    if (from) { const s = from === 'en' ? w.en : w.jp; w.base.p.copy(spot(s, 0, 1.8, 2.2)); w.base.l.copy(spot(s, 0, 1.9, 0)); }
    if (fly) { await intro(w, el); bg(wait(0.35).then(() => { el.querySelectorAll('.fly').forEach(q => { q.classList.remove('fly'); q.removeAttribute('style'); }); })); }
    const tok = ++z.tok; bg(antics(z, w, tok)); z.gal.sheet(JP[0]); z.quiet = false;
    if (from) { await walk(w.home.p, w.home.l, 0.7); w.away = false; }
    let q; do q = await next(); while (q.k !== 'stall' && q.k !== 'honban'); if (q.k === 'honban') { await enter(); return 'door'; }
    const s = q.v === 'en' ? w.en : w.jp; z.tok++; hush(); w.away = true; audio.play('tap'); el.classList.add('gone');
    await walk(spot(s, 0, 1.95, 2.15), spot(s, 0, 2.05, 0), 1.0);
    // のれんを両手で分ける
    await Promise.all(HS.map(h => pose(h, { p: [0.07, -0.13, -0.6], r: [-0.35, 0, 0.12], curl: 0.35, thumb: 0.2 }, 0.26))); audio.play('envelope'); audio.play('bag'); e.root.visible = false;
    await Promise.all([...HS.map(h => pose(h, { p: [0.34, -0.1, -0.56], r: [-0.3, 0.5, -0.35], curl: 0.5 }, 0.42, ease.io)), tween(0.42, k => s.open(k)), wait(0.12).then(() => walk(spot(s, 0, 1.95, 1.2), spot(s, 0, 1.95, -1), 0.5))]);
    flash('#ffd37a', 1); return q.v;
  };

  // ---------------- 高級店のドアへ：じゅうたんを歩き、階段を上がると、ドアがひらく
  const enter = async () => {
    const d = w.door, g = d.g.position, s = d.s, e = w.sen, r = e.root, y = g.y + (d.F + 1.45) * s, at = zz => V3(g.x, y, g.z + zz * s), k0 = d.k;
    z.tok++; hush(); w.away = true; audio.play('tap'); audio.play('twinkle', { volume: 0.7 }); el.classList.add('gone'); d.go = w.aside = true;
    if (!calm) {
      if (w.busySen) { r.visible = false; puff(w, r.position); } // 変な動きのとちゅうなら、けむりになって消える
      else { const p0 = r.position.clone(), p1 = view.W > view.H ? p0 : V3(-0.8, 0, 1.5); w.busySen = true; e.mood = 'shock'; bg(tween(0.32, k => { r.position.lerpVectors(p0, p1, k); r.position.y = Math.sin(k * Math.PI) * 0.45; }, ease.lin).then(() => { e.mood = 'happy'; e.set({ bow: 0.55 }); audio.play('step'); })); }
      await wait(0.22); await walk(at(3.1), at(-1), 1.5);
    } else { w.base.p.copy(at(3.1)); w.base.l.copy(at(-1)); }
    audio.play('slide'); audio.play('launch', { volume: 0.5 }); await tween(0.6, k => d.open(k0 + (1 - k0) * k), ease.out);
    bg(walk(at(0.5), at(-3), 0.5)); await wait(0.3); flash('#fff1c9', 1);
  };

  // ---------------- 射的の台
  const range = async k => {
    b = booths[k] ||= buildBooth(z, k === 'en'); b.g.visible = b.gun.visible = b.gunUp = true; w.g.visible = false; audio.bgm('title'); boothDom(); b.W = 0; b.gun.position.y = -0.95; seat();
    b.up = 0.12; b.upNow = -0.8; if (!b.prizes[0].s) b.fill(0); b.pick(b.sel, true); b.tick(0.001, 0); audio.play('slide', { volume: 0.5 });
    await tween(0.55, q => { b.rack.rotation.y = (1 - q) * -1.5; }, ease.back); b.rack.rotation.y = 0;
    // 講師はときどき場所を変えてのぞく
    const tok = ++z.tok, B = b; bg((async () => { for (;;) { await wait(rnd(3, 5)); if (tok !== z.tok) return; if (B.busy || B.bald) continue; B.up = -0.8; await wait(0.35); if (tok !== z.tok) return; if (B.busy) continue; B.side = Math.random() < 0.7 ? -1 : 1; B.up = Math.random() < 0.5 ? 0.12 : 0.7; B.sen.mood = any(['glare', 'glare', 'calm', 'shock']); } })());
    for (;;) {
      const e = await next();
      if (e.k === 'back') { z.tok++; audio.play('tap'); b.gunUp = false; hush(); await wait(0.16); flash('#1b2150', 1); return null; }
      if ((e.k === 'cat' && +e.v !== b.cat) || (e.k === 'swipe' && b.cats.length > 1)) {
        const n = e.k === 'cat' ? +e.v : (b.cat + e.v + b.cats.length) % b.cats.length, d = e.k === 'cat' ? Math.sign(n - b.cat) : e.v; [...b.catEl.children].forEach((c, i) => c.setAttribute('aria-pressed', i === n)); audio.play('whoosh'); audio.play('tap'); b.up = -0.8;
        await tween(0.2, q => { b.rack.rotation.y = -d * q * Math.PI / 2; }, ease.in); b.fill(n); b.pick(4, true); await tween(0.36, q => { b.rack.rotation.y = d * (1 - q) * Math.PI / 2; }, ease.back); b.rack.rotation.y = 0; b.up = 0.12; continue;
      }
      if (e.k === 'pick' || (e.k === 'prize' && e.v !== b.sel)) { b.pick(e.v); continue; }
      if (!['fire', 'prize', 'sensei'].includes(e.k)) continue;
      const p = b.prizes[b.sel]; b.busy = true; el.classList.add('firing');
      if (e.k === 'sensei') await rude(b); else if (p.s[2]) { z.tok++; el.classList.add('gone'); await win(b, p); return { stall: k, stage: p.s[2] }; } else await soon(b, p);
      b.busy = false; b.corkIn.visible = true; el.classList.remove('firing'); z.q.length = 0;
    }
  };

  try {
    await Promise.race([document.fonts.load('40px "Dela"', TEXT.join('')), new Promise(r => setTimeout(r, 4000))]).catch(() => {});
    S.background = new THREE.Color(0x1b2150); hemi.color.set(0xfff1e0); hemi.groundColor.set(0x9a7a8a); hemi.intensity = 1.5; sun.color.set(0xfff0d0); sun.intensity = 1.7; sun.position.set(1.5, 4, 6);
    z.gal = gallery(); w = buildStreet(z); z.quiet = true; audio.ambience(null);
    z.offs.push(onFrame((dt, t) => { if (b) b.tick(dt, t); else w.frame(dt, t); if (b || !z.quiet) z.gal.tick(dt); }));
    addEventListener('pointerdown', pd); addEventListener('pointerup', pu); addEventListener('keydown', kd); el.addEventListener('click', click); el.hidden = false;
    let k = o.start, from = null;
    for (;;) {
      if (!k) k = await street(from); if (k === 'door') return { stall: 'jp', stage: 'restaurant' }; // 高級店のドア＝レストランのステージへの近道
      const r = await range(k); if (r) { flash('#fff', 1); return r; }
      unseat(); from = k; k = null;
    }
  } finally { // 後片づけ：足した物をすべて消す
    z.tok++; z.offs.forEach(f => f()); z.dolls.forEach(d => dolls.delete(d)); unseat();
    for (const q in booths) { const t = booths[q]; for (const m of [...t.tag, ...t.nameTex.values()]) { m.map.dispose(); m.dispose(); } trash(t.gun); } trash(z.root); z.gal?.free();
    removeEventListener('pointerdown', pd); removeEventListener('pointerup', pu); removeEventListener('keydown', kd); el.removeEventListener('click', click); extra.forEach(e => e.remove()); hush(); show('#shout', false); show('#stamp', false); if ($('#panel')?.open) $('#panel').close();
    el.hidden = true; el.className = ''; el.removeAttribute('lang'); h1.innerHTML = menu.innerHTML = hint.textContent = ''; h1.hidden = hint.hidden = false; topBar.innerHTML = topHTML;
    S.background = old.bg; hemi.color.copy(old.hc); hemi.groundColor.copy(old.hg); hemi.intensity = old.hi; sun.color.copy(old.sc); sun.intensity = old.si; sun.position.copy(old.sp); view.roll = 0; view.zoom = 1;
  }
}
