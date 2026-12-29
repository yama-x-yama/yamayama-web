// 義実家ステージ：23の場面（途中のゲームは3つ：乾杯・正座・角の会釈〈リズム〉）。マナーの出典は docs/manners-sources.md
import { THREE, G, part, group, flat, canvasTex } from './toon.js';
import * as H from './house.js';
import { cam, view, cut, glide, move, tween, wait, ease, shake, hands, pose, dropHands, onFrame, hemi } from './core.js';
import { audio } from './audio.js';
import { W, HOME, SPOTS, BLAST, build, reset, hop, homeCam, stare, puff, scold, lights, everyone, only, jump, debris } from './world.js';
import { HOME2, SPOTS2, buildMore, resetMore, seats } from './set-giri.js';
import { rhythm, tapBeat, land } from './rhythm.js';
import { free, setQ, say, hush, flash } from './ui.js';

const { L, R } = hands, V3 = THREE.Vector3;
const near = o => { cam.add(o); return o; }, drop = o => o.removeFromParent();
let phone, bag, box, glass, sticks, pochi, money, coat, senko, flame;
function props() {
  W.drop = () => { drop(bag.g); drop(coat); }; bag = H.giftBag(); box = H.giftBag(); box.bag.visible = false; box.box.visible = true;
  // 手みやげの「御年賀」の紙（正面がどちらか、わかるように）
  const noshi = canvasTex(160, 100, (c, w, h) => { c.fillStyle = '#fffdf5'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1a1410'; c.lineWidth = 5; c.strokeRect(0, 0, w, h); c.fillStyle = '#1a1410'; c.font = '46px "Dela", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('御年賀', w / 2, h / 2 + 3); });
  for (const b of [bag, box]) part(b.box, new THREE.PlaneGeometry(0.16, 0.1), flat(0xffffff, { map: noshi }), { p: [0, 0.072, 0], r: [-Math.PI / 2, 0, 0], line: 0 });
  phone = group(null); part(phone, G.round(0.13, 0.25, 0.022, 0.025), 0x22242c); part(phone, G.box(0.108, 0.21, 0.004), 0xbfe9ff, { p: [0, 0, 0.013], flat: true, line: 0 }); for (let i = 0; i < 3; i++) part(phone, G.box(0.06, 0.03, 0.004), i % 2 ? 0x7fd08a : 0xffffff, { p: [i % 2 ? 0.018 : -0.018, 0.06 - i * 0.05, 0.016], flat: true, line: 0 });
  coat = group(null); part(coat, G.round(0.34, 0.5, 0.09, 0.05), 0x7a5a3a, { p: [0, -0.12, 0] }); part(coat, G.round(0.36, 0.12, 0.12, 0.05), 0x6a4c30, { p: [0, 0.12, 0] }); for (const x of [-1, 1]) part(coat, G.cap(0.055, 0.3), 0x7a5a3a, { p: [x * 0.15, -0.2, 0.06], r: [0, 0, x * 0.12] }); for (let i = 0; i < 3; i++) part(coat, G.sphere(0.018, 8), 0xf2c230, { p: [0, 0.0 - i * 0.12, 0.055] });
  senko = group(null); part(senko, G.cyl(0.006, 0.006, 0.3, 8), 0x3f6a3a, { p: [0, 0.1, 0], line: 0.6 }); flame = group(senko, [0, 0.27, 0]); part(flame, G.sphere(0.028, 10), 0xff8a1f, { s: [0.8, 1.7, 0.8], flat: true }); part(flame, G.sphere(0.014, 8), 0xffe86a, { p: [0, -0.005, 0.02], s: [0.8, 1.6, 0.5], flat: true, line: 0 });
  glass = group(null); part(glass, G.cyl(0.045, 0.036, 0.14, 16), 0xffc13a); part(glass, G.cyl(0.047, 0.045, 0.035, 16), 0xffffff, { p: [0, 0.085, 0] });
  sticks = group(null); for (const s of [-1, 1]) part(sticks, G.cyl(0.008, 0.004, 0.36, 8), 0xb5342a, { p: [s * 0.013, 0.14, 0.02], r: [0.15, 0, s * -0.03] });
  pochi = group(null); part(pochi, G.box(0.11, 0.17, 0.008), 0xffffff); part(pochi, G.sphere(0.025, 10), 0xe3122d, { p: [0, 0.02, 0.006], s: [1, 1, 0.3], line: 0.5 }); part(pochi, G.box(0.112, 0.03, 0.01), 0xf2c230, { p: [0, -0.045, 0], line: 0.3 });
  money = group(null); part(money, G.box(0.19, 0.09, 0.004), 0xbfd0b0); part(money, G.cyl(0.024, 0.024, 0.006, 16), 0xe9e4c8, { p: [0, 0, 0.004], r: [Math.PI / 2, 0, 0], line: 0.4 }); part(money, G.box(0.07, 0.42, 0.003), 0xffffff, { p: [0.05, -0.22, 0.004] });
  for (let i = 0; i < 7; i++) part(money, G.box(0.045, 0.006, 0.004), 0x8a8a8a, { p: [0.05, -0.06 - i * 0.05, 0.006], line: 0 });
}

// ---------------------------------------------------------------- 動きの部品
const selfAt = (p, ry = 0, m = 'calm') => { const d = W.self; d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(0, ry, 0); d.root.scale.setScalar(1); d.mood = m; d.rest(); d.set({ lk: 0, rk: 0, bow: 0 }, true); d.look = null; return d; };
async function walk(d, p, sec) {
  let t = 0; const off = onFrame(dt => { t += dt; const a = Math.sin(t * 16); d.set({ lk: a * 0.8, rk: -a * 0.8, lx: -a * 0.7, rx: a * 0.7 }); });
  for (let i = 0; i < sec * 4; i++) audio.play('tatami', { delay: i * 0.25, volume: 0.7 });
  try { await move(d.root, { p }, sec, ease.lin); } finally { off(); d.rest(); d.set({ lk: 0, rk: 0 }); }
}
const sit = d => d.set({ lk: -1.5, rk: -1.5 });
const happy = () => stare('happy');
const POINT = { p: [0.13, -0.16, -0.74], r: [-0.95, 0.1, 0.35], point: 1, curl: 0.85 };
async function press(n = 1) {
  const b = W.ext.button.position, t = n > 1 ? 0.035 : 0.12;
  for (let i = 0; i < n; i++) { await pose(R, { p: [0.12, -0.12, -0.92] }, t); b.z = 0.022; await pose(R, { p: [0.13, -0.16, -0.74] }, t); b.z = 0.035; }
}
async function opendoor(d = 0.35, w = 1.42) { audio.play('doorSlide'); await Promise.all([move(W.ext.doors[0], { p: [-w, 1.08, 2.62] }, d), move(W.ext.doors[1], { p: [w, 1.08, 2.44] }, d)]); }
const shut = () => { W.stand.forEach(d => { d.root.visible = false; }); W.ext.doors[0].position.set(-0.5, 1.08, 2.62); W.ext.doors[1].position.set(0.5, 1.08, 2.57); };
const atDoor = (list, m) => list.forEach(([d, x]) => { d.root.visible = true; d.root.position.set(x, 0, 2.82); d.root.rotation.set(0, 0, 0); d.look = view.pos; d.mood = m; d.rest(); });
// 雲が流れて、時間がたつ
function timePass() { const c = W.ext.clouds, x = c.map(o => o.position.x); return tween(0.8, k => { c.forEach((o, i) => { o.position.x = x[i] + Math.sin(k * Math.PI) * 9; }); hemi.intensity = 1.55 - Math.sin(k * Math.PI) * 0.4; }); }

/** その場面だけの小物：場面が終わったら消す */
const bin = [], tmp = (...a) => { bin.push(...a); }, sweep = () => bin.splice(0).forEach(drop);
/** 暗くなって、別の絵に切りかわる（引きの絵） */
const scene = (p, l) => { flash('#1a1410', 1); W.partner.root.visible = false; cut(p, l); };
/** コートを着た体 */
const coated = d => { const c = part(d.body, G.sphere(0.4, 20), 0x7a5a3a, { p: [0, 0.18, 0], s: [1.02, 1.0, 0.95] }); for (let i = 0; i < 3; i++) part(c, G.sphere(0.03, 8), 0xf2c230, { p: [0, 0.16 - i * 0.14, 0.385 - Math.abs(i - 1) * 0.02] }); part(c, G.torus(0.2, 0.06), 0x6a4c30, { p: [0, 0.33, 0], r: [PI / 2, 0, 0] }); tmp(c); };
const PI = Math.PI, HOLD = { p: [0.15, -0.25, -0.78], r: [-0.7, 0, 0.35], curl: 0.75 };
const both = (o, d) => { pose(L, o, d); return pose(R, o, d); };
/** よその絵から、自分の部屋へもどる（講師は部屋に出るので、怒られる前に必ずもどす） */
const backHome = () => { hush(); W.self.root.visible = false; W.stand.forEach(d => { d.root.visible = false; }); W.fam.forEach(d => { d.root.visible = true; }); only('home', true); lights('night'); flash('#1a1410', 1); cut(...HOME2.home); };
/** おじさんと、座布団の上の自分を、横から見る */
function meet() { const d = selfAt([0, -0.39, 1.35], PI / 2, 'calm'), u = W.uncle; d.set({ lk: 1.5, rk: 1.5, lx: -0.5, rx: -0.5, le: -0.5, re: -0.5 }, true); W.myZabuton.position.set(0, 0, 1.35); u.root.visible = true; u.root.position.set(1.65, 0, 1.35); u.root.rotation.set(0, -PI / 2, 0); u.rest(); u.set({ bow: 0, tilt: 0, lk: 0, rk: 0 }, true); u.mood = 'happy'; u.look = d.head; d.look = u.head; return d; }

/*  q: 質問, h: 記録用の見出し, min: 着いてからの分, opts: [{t, ok|ng|gag, act}]
    ng: {cause 死因, name 呼び名, teach 正しいやり方, note 補足, pt 怒りの量, spot 講師の出る所} */
const GIRI = [
  { id: 'kaubasho', min: 0, time: '10:36', place: 'ext', h: '手みやげを買う場所', q: '手みやげは、\nどこで買って行く？',
    async setup() { shut(); await homeCam('ext', 0.3); },
    opts: [
      { t: '出かける前に、自分の地元で', ok: 1, async act() { near(bag.g); bag.g.visible = bag.bag.visible = true; bag.box.visible = false; bag.g.rotation.set(0, 0, 0); bag.g.position.set(0, -0.95, -0.8); audio.play('bag'); both(HOLD, 0.35); await move(bag.g, { p: [0, -0.27, -0.8] }, 0.35, ease.back); audio.play('twinkle'); say(() => new V3(0.4, 1.35, 4.2), '地元の、じまんの味！'); await wait(0.9); } },
      { t: '義実家の、駅前の名店で', ng: { cause: '手みやげの店が、お義母さんのパート先だった', name: '駅前の人', teach: '相手の近所で買うと、間に合わせに見える。\n先に用意しておく', note: '「あの店のが食べたい」と、たのまれた時は別', pt: 22 }, async act() {
        const c = group(W.sm.head, [0, 0.27, -0.03]); part(c, G.cyl(0.25, 0.23, 0.13, 20), 0xffffff); part(c, G.dome(0.27, 20, 0.5), 0xffffff, { p: [0, 0.05, 0], s: [1, 0.55, 1] }); part(c, G.box(0.16, 0.08, 0.02), 0xc93a55, { p: [0, 0.01, 0.24], line: 0.4 }); tmp(c);
        near(bag.g); bag.g.visible = bag.bag.visible = true; bag.box.visible = false; bag.g.rotation.set(0, 0, 0); bag.g.position.set(0.02, -0.33, -0.95); both({ ...HOLD, p: [0.15, -0.31, -0.93] }, 0.2);
        const mine = H.giftBag(); W.ext.g.add(mine.g); mine.g.scale.setScalar(1.5); mine.g.position.set(0.34, 0.98, 3.35); tmp(mine.g);
        audio.play('chime'); atDoor([[W.sm, 0.34], [W.sf, -0.42]], 'happy'); W.sm.set({ lx: -1.15, rx: -1.15, le: -0.4, re: -0.4 }); glide([0.12, 1.5, 6.0], [0.05, 1.3, 2.4], 0.3); await opendoor(0.25); say(W.sm, 'それ、けさ わたしが包んだの'); W.sf.look = mine.g; W.sf.mood = 'shock'; await wait(0.7); W.pic(0.38); await wait(0.6);
      } },
      { t: '途中の、コンビニで', ng: { cause: '手みやげを、レンジであたためてもらっていた', name: 'あたため済みの人', teach: '相手の近所や途中ですませず、\n先に用意しておく', note: 'その場で間に合わせた、と見えてしまう', pt: 24 }, async act() {
        near(bag.g); bag.g.visible = bag.bag.visible = true; bag.box.visible = false; bag.g.rotation.set(0, 0, 0); bag.g.position.set(0, -0.3, -0.85); both({ ...HOLD, p: [0.15, -0.28, -0.83] }, 0.2);
        audio.play('chime'); atDoor([[W.sf, -0.42], [W.sn, 0.4]], 'happy'); glide([0.12, 1.45, 5.7], [0.05, 1.15, 2.4], 0.3); await opendoor(0.25); audio.play('bell'); for (let i = 0; i < 3; i++) { puff([(i - 1) * 0.12, 1.25, 4.9], 5, 0.45); W.sf.mood = 'shock'; if (i === 1) say(W.sn, 'おはし、何ぜん ですか？'); await wait(0.42); } await wait(0.4);
      } },
      { t: '庭の花を、つんで', odd: 1, ng: { cause: 'お義父さんが育てた花を、お義父さんにおくった', name: '花どろぼうの人', teach: '手みやげは、出かける前に\n用意しておく', pt: 36, spot: '植えこみ' }, async act() {
        const F = group(null); for (const [x, y] of [[-0.07, 0], [0.07, 0.03], [0, 0.1]]) { part(F, G.sphere(0.055, 10), 0xe8453c, { p: [x, y, 0] }); part(F, G.cap(0.008, 0.2, 6), 0x3f7d4a, { p: [x * 0.4, y - 0.14, 0], line: 0.4 }); } tmp(F);
        await glide([1.6, 1.4, 7.2], [2.4, 0.8, 5.2], 0.3); audio.play('bag'); await tween(0.3, k => { W.ext.bush.rotation.z = Math.sin(k * 30) * 0.05; }); W.ext.bush.rotation.z = 0; R.item.add(F); F.position.set(0, 0.17, 0.02); await pose(R, { p: [0.1, -0.2, -0.8], r: [-0.5, 0, 0.15], curl: 0.8 }, 0.25);
        audio.play('chime'); atDoor([[W.sf, 0]], 'happy'); glide([0.1, 1.5, 5.6], [0, 1.35, 2.3], 0.35); await opendoor(0.25); W.sf.look = F; await wait(0.3); W.sf.mood = 'shock'; say(W.sf, 'わしが 3年かけた花……'); await wait(1.1);
      } },
    ], late: { cause: '手みやげを買いそびれて、道の石をつつんだ', name: '石の人', teach: '手みやげは、出かける前に\n用意しておく', pt: 24 }, clean() { drop(bag.g); } },

  { id: 'coat', min: 1, time: '10:38', place: 'ext', h: 'コートをぬぐ時', q: '門の前まで来た。\nコートは、いつぬぐ？',
    async setup() { shut(); await homeCam('ext', 0.3); },
    opts: [
      { t: 'チャイムを押す前', ok: 1, async act() { near(coat); coat.position.set(0.05, -0.95, -0.7); coat.rotation.set(-0.3, 0, 0.1); audio.play('bag'); pose(L, { p: [0.2, -0.36, -0.68], r: [-0.9, 0, -0.9], curl: 0.7 }); await move(coat, { p: [-0.02, -0.3, -0.75] }, 0.35, ease.back); await wait(0.45); } },
      { t: '玄関に、入ってから', ng: { cause: '玄関でぬいだコートが、お義父さんにかぶさった', name: 'コートの人', teach: 'コートは、\nチャイムを押す前にぬぐ', note: '表を内がわにたたんで、うでにかける', pt: 22 }, async act() {
        audio.play('chime'); atDoor([[W.sf, 0]], 'happy'); await opendoor(0.25); W.ext.g.add(coat); coat.position.set(0.2, 1.1, 5.6); coat.rotation.set(0, 0, 0); audio.play('whoosh');
        await tween(0.45, k => { coat.position.set(0.2 - 0.2 * k, 1.1 + 0.85 * k + Math.sin(k * Math.PI) * 0.5, 5.6 - 2.55 * k); coat.rotation.set(k * 6.283, 0, k * 6.283); }, ease.lin); audio.play('bag'); W.sf.set({ lx: -0.9, rx: -0.9 }); say(W.sf, '前が、見えん！'); await wait(0.6); W.pic(0.4); await wait(0.4);
      } },
      { t: '部屋に、通されてから', ng: { cause: 'コートのまま上がり、もう帰る人だと思われた', name: 'すぐ帰る人', teach: 'コートは、\nチャイムを押す前にぬぐ', note: '洋式の家では、「お預かりします」と言われてから、という作法も', pt: 26 }, async act() { audio.play('chime'); atDoor([[W.sf, -0.42], [W.sm, 0.36]], 'happy'); await opendoor(0.25); say(W.sm, 'もう、お帰りですか？'); await wait(0.5); W.sf.mood = W.sm.mood = 'shock'; await wait(0.7); } },
      { t: '寒いので、ぬがない', odd: 1, ng: { cause: '寒くて3枚着こみ、玄関の戸につっかえた', name: '着ぶくれの人', teach: 'コートは、\nチャイムを押す前にぬぐ', pt: 34 }, async act() { audio.play('chime'); atDoor([[W.sf, 0]], 'happy'); await opendoor(0.25); flash('#1a1410', 1); W.sf.root.visible = false; cut([0.1, 1.35, 6.2], [0, 1.0, 3.4]); const d = selfAt([0, 0, 3.6], 0, 'happy'); d.look = view.pos; const m = [1, 1.25, 1.5].map((k, i) => part(d.body, G.sphere(0.4 * k, 20), [0x7a5a3a, 0x4f6fa8, 0xb8443a][i], { p: [0, 0.22, 0], s: [1.05, 0.85, 0.95] })); m.forEach(o => { o.visible = false; }); setTimeout(() => m.forEach(drop), 6000); for (const o of m) { o.visible = true; audio.play('boing'); shake(0.3); await wait(0.22); } W.pic(0.45); await wait(0.4); } },
    ], late: { cause: '門の前でコートとたたかい、近所の人が集まった', name: 'たたかう人', teach: 'コートは、\nチャイムを押す前にぬぐ', pt: 22 }, clean() { drop(coat); } },

  { id: 'chime', min: 2, time: '10:40', place: 'ext', h: 'チャイムを押す時間', q: '約束は11時。\nいつ押すのが正解？',
    async setup() { shut(); await glide([0.95, 1.45, 4.7], [1.18, 1.3, 2.6], 0.4); },
    opts: [
      { t: '11時を、2〜3分すぎてから', ok: 1, async act() {
        for (const d of [0, 0.14, 0.28, 0.42]) audio.play('tick', { delay: d });
        await timePass(); await pose(R, POINT); audio.play('chime'); await press(); await dropHands();
        atDoor([[W.sf, -0.35], [W.sm, 0.4]], 'happy'); glide(...HOME.ext, 0.35); await opendoor();
      } },
      { t: '5分前の、10時55分', ng: { cause: '5分前に押して、お義父さんのパジャマを見た', name: '5分前の人', teach: '家は、約束の時間ちょうどか、\n2〜3分あとに', note: '早いと、支度のじゃまに。会社なら、5分前でよい', pt: 20 }, async act() {
        for (const d of [0, 0.14, 0.28]) audio.play('tick', { delay: d }); await timePass(); await pose(R, POINT); audio.play('chime'); await press(); await dropHands(); atDoor([[W.sf, 0]], 'shock'); W.sf.set({ lx: -1.9, le: -1.9, rx: -1.9, re: -1.9 }, true);
        glide([0.1, 1.5, 5.6], [0, 1.35, 2.3], 0.3); await opendoor(0.2); say(W.sf, 'まだ、パジャマなのに！'); await wait(1.0);
      } },
      { t: '着いたので、いますぐ', ng: { cause: '20分前に押して、大そうじを手伝わされた', name: '早い人', teach: '家は、約束の時間ちょうどか、\n2〜3分あとに', note: '早く着いたら、近くで待つ', pt: 28 }, async act() { await pose(R, POINT); audio.play('chime'); await press(); await dropHands(); atDoor([[W.sm, 0]], 'glare'); glide([0.1, 1.5, 5.6], [0, 1.35, 2.3], 0.3); await opendoor(0.2); say(W.sm, 'まだ、そうじ中……！'); puff([0, 0.8, 3.2], 8, 1.5); await wait(1.0); } },
      { t: '出るまで、連打する', odd: 1, ng: { cause: 'チャイムを16連打した', name: '連打の人', teach: '1回押して、待つ', note: '家は、2〜3分あとに着くのが目安', pt: 38, spot: '屋根' }, async act() {
        await pose(R, POINT); audio.play('chimeSpam', { count: 12 }); await press(12); await dropHands(); atDoor([[W.sm, 0]], 'glare');
        glide([0.1, 1.5, 5.6], [0, 1.35, 2.3], 0.25); await opendoor(0.15); await wait(0.5);
      } },
    ], late: { cause: '門の前を20分うろついて、通報された', name: 'あやしい人', teach: '早く着いたら、近くで待つ', pt: 26 } },

  { id: 'shoes', min: 3, place: 'ent', h: 'くつをぬぐ', q: 'くつをぬいで、上がる',
    async setup() { W.ent.shoes.forEach((s, i) => { s.visible = true; W.ent.g.add(s); s.position.set((i ? 1 : -1) * 0.08, 0, 0.6); s.rotation.set(0, 0, 0); }); say(W.sm, 'いらっしゃい！'); await wait(0.7); },
    opts: [
      { t: '前向きにぬぎ、あとでそろえる', ok: 1, async act() {
        await glide([0, 1.5, -0.45], [0, 0.15, 0.62], 0.55); await pose(R, { p: [0.14, -0.3, -0.75], r: [-1.2, 0, 0.3], curl: 0.5 });
        await Promise.all(W.ent.shoes.map((s, i) => move(s, { p: [(i ? -1 : 1) * 0.08, 0, 0.3], r: [0, Math.PI, 0] }, 0.4))); audio.play('cup'); await dropHands(); await homeCam('ent', 0.3);
      } },
      { t: 'うしろ向きにぬぎ、そろえておく', ng: { cause: '家族全員におしりを向けて、くつをぬいだ', name: 'おしりの人', teach: '前を向いて上がり、\nあとで、しゃがんでそろえる', note: '先にそろえると、家の人におしりを向けてしまう', pt: 34 }, async act() {
        W.ent.shoes.forEach(s => { s.visible = false; }); flash('#1a1410', 1); W.stand.forEach(d => { d.root.visible = false; });
        const d = selfAt([0, 0.02, 0.75], 0); W.butt.visible = true; d.set({ bow: 1.25, lx: -1.2, rx: -1.2 }, true); cut([0, 1.15, -1.3], [0, 0.72, 0.7]); audio.play('boing');
        glide([0, 0.98, -0.45], [0, 0.72, 0.7], 0.9); await wait(0.5); audio.play('fart', { size: 0.5 }); shake(0.4); W.pic(0.42);
        await tween(0.5, k => { W.butt.scale.setScalar(1 + Math.sin(k * 25) * 0.09 * (1 - k)); }); await wait(0.3);
        flash('#1a1410', 1); W.butt.visible = false; d.root.visible = false; [W.sf, W.sm, W.sn].forEach(x => { x.root.visible = true; }); cut(...HOME.ent);
      } },
      { t: 'いきおいよく、ぬぎすてる', odd: 1, ng: { cause: 'ぬいだくつが、お義父さんの頭にのった', name: 'くつを飛ばす人', teach: 'ぬいだら、向きをかえて、\nはしにそろえる', pt: 30 }, async act() {
        audio.play('whoosh'); const [a, b] = W.ent.shoes; move(b, { p: [1.5, 1.2, -0.2], r: [5, 3, 2] }, 0.4, ease.out);
        await tween(0.5, k => { a.position.set(-0.08 - 0.42 * k, 2.12 * k + Math.sin(k * Math.PI) * 0.8, 0.6 - 1.8 * k); a.rotation.set(k * 12.566, 1.2 * k, 0); }, ease.lin); audio.play('step'); W.sf.mood = 'shock'; await wait(0.35); W.pic(0.3); await wait(0.35);
      } },
      { t: 'はいたまま上がる', odd: 1, ng: { cause: 'くつのまま、ろうかを歩いた', name: '土足の人', teach: '日本の家は、\nくつをぬいで上がる', pt: 48 }, async act() {
        const s = W.ent.shoes; for (let i = 0; i < 4; i++) { s.forEach((o, j) => { o.position.set((j ? 1 : -1) * 0.1, i > 1 ? 0.24 : 0, 1.0 - i * 0.42 - ((i + j) % 2) * 0.2); o.rotation.set(0, Math.PI, 0); }); audio.play('step'); shake(0.35); await glide([0.05 * (i % 2 ? 1 : -1), 1.6, 2.1 - i * 0.36], [0, 0.55, -0.6], 0.17); }
        W.stand.forEach(d => { d.look = s[0]; d.mood = 'shock'; }); await wait(0.35);
      } },
    ], late: { cause: '玄関で、くつひもと3分たたかった', name: 'くつひもの人', teach: '前を向いてぬいで、あとでそろえる', pt: 24 } },

  { id: 'namamono', min: 5, place: 'ent', h: '冷蔵の手みやげ', q: 'プリンも、ある。要冷蔵。\nいつ、わたす？',
    async setup() { W.ent.shoes.forEach((o, i) => { o.visible = true; o.position.set((i ? -1 : 1) * 0.08, 0, 0.3); o.rotation.set(0, PI, 0); }); await homeCam('ent', 0.25); const b = W.pudding; near(b); b.visible = true; b.scale.setScalar(1); b.rotation.set(0, 0, 0); b.position.set(0, -0.9, -0.8); audio.play('bag'); both(HOLD, 0.3); await move(b, { p: [0, -0.26, -0.8] }, 0.3, ease.back); },
    opts: [
      { t: '玄関で、「冷蔵です」と言う', ok: 1, async act() { both({ p: [0.15, -0.2, -1.05] }, 0.3); await move(W.pudding, { p: [0, -0.21, -1.08] }, 0.3); audio.play('cup'); happy(); say(W.sm, 'まあ、すぐ冷やすわね'); await wait(1.0); } },
      { t: '部屋で、あいさつのあとに', ng: { cause: 'あたたまったプリンを、茶わんむしとして出された', name: '茶わんむしの人', teach: '冷やす物は、玄関で\nひと言そえて、わたす', note: '「冷蔵の物です」と言えば、すぐ冷やしてもらえる', pt: 22 }, async act() {
        drop(W.pudding); await dropHands(0.1); for (let i = 0; i < 4; i++) { audio.play('tick'); lights(i % 2 ? 'day' : 'dusk'); await wait(0.13); } const p = W.purin(2.3); W.ent.g.add(p); tmp(p); p.position.set(0.05, 0.24, -0.45); cut([0.1, 1.35, 1.75], [0.05, 0.85, -0.9]); W.sm.root.position.x = 0.45; W.sf.root.position.x = -0.42; W.sn.root.visible = false; audio.play('boing'); puff([0.05, 0.9, -0.4], 8, 0.9); W.sf.mood = W.sm.mood = 'shock'; W.sf.look = W.sm.look = p;
        say(W.sm, 'あら。茶わんむし？'); await tween(1.2, k => { const a = Math.sin(k * 34) * 0.12 * (1 - k); p.scale.set(2.3 * (1 + a), 2.3 * (1 - a), 2.3 * (1 + a)); }, ease.lin); W.pic(0.42); await wait(0.2);
      } },
      { t: 'だまって、玄関に置く', ng: { cause: '玄関に置いたプリンを、木ぼりのくまに食べられた', name: 'くまにあげた人', teach: '冷やす物は、玄関で\nひと言そえて、わたす', note: 'だまって置くと、だれも冷やしてくれない', pt: 24 }, async act() {
        drop(W.pudding); await dropHands(0.1); W.stand.forEach(d => { d.root.visible = false; }); const p = W.purin(1.2), b = W.ent.bear; W.ent.g.add(p); tmp(p); p.position.set(0.45, 0, 0.8); glide([0.1, 1.05, 2.75], [0.62, 0.45, 0.8], 0.35); await wait(0.45); audio.play('step'); await tween(0.2, k => { b.rotation.z = Math.sin(k * 25) * 0.15; }); audio.play('boing'); await jump(b, [0.98, 0, 0.85], 0.35, 0.5, [0, -PI / 2, 0]); audio.play('step'); shake(0.4);
        for (let i = 0; i < 4; i++) { audio.play('crunch'); p.scale.setScalar(1.2 - (i + 1) * 0.3 + 0.001); b.scale.setScalar(1 + (i + 1) * 0.35); b.position.z = 0.85 + (i % 2) * 0.05; if (i === 3) p.visible = false; await wait(0.22); } audio.play('fart', { size: 0.4 }); const h = part(b, G.cyl(0.075, 0.08, 0.03, 16), 0x7a3b12, { p: [0, 0.34, 0.17] }); tmp(h); W.pic(0.5); await wait(0.45);
      } },
      { t: 'その場で、ぜんぶ食べる', odd: 1, ng: { cause: '玄関でプリンを3つ食べて、手ぶらになった', name: '味見の人', teach: '冷やす物は、玄関で\nひと言そえて、わたす', pt: 36 }, async act() {
        drop(W.pudding); const p = W.purin(0.8); near(p); for (let i = 0; i < 3; i++) { p.visible = true; p.position.set(0, -0.3, -0.7); p.rotation.set(0.25, 0, 0); audio.play('whoosh', { volume: 0.5 }); await move(p, { p: [0, -0.12, -0.22] }, 0.2, ease.in); audio.play('gulp'); p.visible = false; W.stand.forEach(d => { d.mood = i ? 'shock' : 'calm'; }); await wait(0.1); } drop(p); W.sn.mood = 'sad'; say(W.sn, 'わたしの、プリン……'); await wait(0.9);
      } },
    ], late: { cause: 'プリンをかかえて、玄関でひとり冷えていた', name: 'プリンの人', teach: '冷やす物は、玄関で\nひと言そえて、わたす', pt: 20 },
    clean() { drop(W.pudding); const b = W.ent.bear; b.scale.setScalar(1); b.position.set(1.55, 0.945, 1.1); b.rotation.set(0, -1.3, 0); W.roka.visible = true; } },

  { id: 'slipper', min: 6, place: 'liv', h: '和室の前のスリッパ', q: '和室の前まで来た。\nこのスリッパ、どうする？',
    async setup() { W.roka.visible = true; W.slip.forEach((o, i) => { o.visible = true; W.roka.add(o); o.position.set(0.3 + (i ? 0.09 : -0.09), 0.026, 4.25); o.rotation.set(0, 0, 0); }); W.partner.root.visible = false; await glide([0.35, 1.55, 5.45], [0.3, 0.3, 3.5], 0.35); },
    opts: [
      { t: '脱いで、入口のわきにそろえる', ok: 1, async act() { audio.play('tatami'); await Promise.all(W.slip.map((o, i) => move(o, { p: [0.86 + (i ? -0.09 : 0.09), 0.026, 4.0], r: [0, PI, 0] }, 0.45))); audio.play('cup'); await wait(0.2); await glide([0.3, 1.45, 3.4], [0, 0.75, -1], 0.5); happy(); await wait(0.3); } },
      { t: '出された物なので、はいたまま', ng: { cause: '畳に足あとを残し、めいっ子探偵に追いつめられた', name: '足あとの人', teach: '畳の部屋では、スリッパをはかない。\n入口で脱ぐ', note: '入ったら、ふり返って向きを直し、入口のわきへ寄せる', pt: 26 }, async act() {
        for (let i = 0; i < 3; i++) { W.slip.forEach((o, j) => { o.position.z = 4.0 - i * 0.4 - ((i + j) % 2) * 0.2; }); audio.play('step'); shake(0.25); await wait(0.16); } W.slip.forEach(o => { o.visible = false; });
        scene([0.45, 1.75, 3.35], [0.35, 0.25, 0.9]); W.roka.visible = W.niece.root.visible = false; const n = W.sn; n.root.visible = true; n.root.position.set(0.42, 0, 0.98); n.root.rotation.set(0, 0, 0); n.rest(); n.mood = 'calm'; n.look = W.prints[7]; const z = group(n.arms[1].hand, [0, -0.13, 0.04], [0.2, 0, 0]); part(z, G.torus(0.13, 0.022), 0xd9a441, {}); part(z, G.cyl(0.12, 0.12, 0.008, 20), 0xbfe9ff, { r: [PI / 2, 0, 0], line: 0, flat: true }); tmp(z); n.set({ rx: -1.3, re: -0.5, bow: 0.3 });
        for (const o of W.prints) { o.visible = true; audio.play('step', { volume: 0.5 }); await wait(0.09); } n.look = view.pos; n.mood = 'glare'; n.set({ bow: 0, rx: -1.55, re: -0.15 }); say(n, '犯人は、スリッパの人だ！'); audio.play('fate', { volume: 0.5 }); await wait(0.7); W.pic(0.42); await wait(0.5); n.root.visible = false;
      } },
      { t: '脱いで、手に持って入る', ng: { cause: 'スリッパを手に入り、ツッコミの人だと思われた', name: 'ツッコミの人', teach: '脱いだら、入口のわきに\nそろえておく', note: '持って入らなくてよい。畳では、はかないだけ', pt: 22 }, async act() {
        W.slip[0].visible = false; const o = W.slip[1]; R.item.add(o); o.position.set(0, 0.17, 0.02); o.rotation.set(1.4, 0, 0); audio.play('bag'); await pose(R, { p: [0.17, -0.2, -0.75], r: [-0.3, 0, 0.1], curl: 0.8 }, 0.25); W.roka.visible = false; await hop([-0.5, 1.25, 0.95], [-0.8, 0.85, -1]); W.father.look = view.pos; W.father.mood = 'happy'; say(W.father, 'みかんが、みっかんない！'); await wait(1.05);
        await pose(R, { p: [0.22, 0.12, -0.7], r: [0.5, 0, -0.2] }, 0.14); await pose(R, { p: [0.12, 0.2, -1.3], r: [-0.75, 0, 0.8] }, 0.09, ease.in); audio.play('clap'); audio.play('hit'); shake(0.8); flash('#fff', 0.6); W.father.mood = 'shock'; W.father.set({ bow: 0.45 }); say(() => new V3(-0.5, 0.75, 0), 'なんで やねん！'); await wait(0.35); W.father.set({ bow: 0 }); W.father.mood = 'happy'; W.pic(0.38); await wait(0.6);
      } },
      { t: '四つんばいで、入る', odd: 1, ng: { cause: '四つんばいで入り、めいっ子の馬になった', name: 'お馬の人', teach: '入口でスリッパを脱いで、\n歩いて入る', pt: 34 }, async act() {
        scene([0.1, 1.35, 4.4], [0.1, 0.72, 1.9]); W.roka.visible = false; W.myZabuton.visible = false; const d = selfAt([1.25, -0.06, 1.9], -PI / 2, 'happy'), n = W.niece; d.set({ bow: 1.42, lx: -1.4, rx: -1.4, le: 0, re: 0, lz: 0, rz: 0 }, true); d.look = null; n.root.visible = true; n.root.rotation.set(0, -PI / 2, 0); n.mood = 'happy'; n.look = null; n.set({ lx: -1.3, rx: -2.7, le: 0, re: 0 }); say(n, 'はいよー！'); audio.setTempo(1.3); audio.bgm('cancan');
        await tween(1.5, k => { const h = Math.abs(Math.sin(k * 16)) * 0.12, x = 1.25 - 0.95 * k; d.root.position.set(x, -0.06 + h, 1.9); d.set({ lk: Math.sin(k * 32) * 0.5, rk: -Math.sin(k * 32) * 0.5, lx: -1.4 - Math.sin(k * 32) * 0.4, rx: -1.4 + Math.sin(k * 32) * 0.4 }); n.root.position.set(x - 0.2, 0.73 + h, 1.9); if (k > 0.5 && !W.shot) W.pic(0.42); }, ease.lin); seats(); W.myZabuton.visible = true;
      } },
    ], late: { cause: '敷居の前で、30分なやんだ', name: '敷居が高い人', teach: '畳の部屋では、スリッパをはかない。\n入口で脱ぐ', pt: 22 },
    clean() { W.roka.visible = false; W.prints.forEach(o => { o.visible = false; }); W.slip.forEach(o => W.roka.add(o)); W.sn.root.visible = false; W.sn.set({ bow: 0 }); W.myZabuton.visible = true; seats(); } },

  { id: 'seat', min: 7, place: 'liv', h: 'すわる場所', q: 'どこにすわる？', kind: 'spot',
    async setup() { W.myZabuton.visible = false; await glide(...(view.W > view.H && view.H <= 520 ? [[0.05, 2.3, 4.5], [-0.15, 0.75, -0.6]] : [[0.05, 2.35, 3.6], [-0.15, 0.05, -0.6]]), 0.5); },
    spots: [
      { t: '入口のそば', at: [0.95, 0.35, 1.35], ok: 1, async act() { const d = selfAt([2.4, 0, 2.2], -1.6); await walk(d, [0.95, 0, 1.25], 0.6); sit(d); await move(d.root, { p: [0.95, -0.5, 1.35], r: [0, Math.PI, 0] }, 0.25); happy(); await wait(0.35); } },
      { t: '広くあいた、床の間の前', at: [-2.2, 0.2, -2.2], ng: { cause: '床の間の前に、どっかりすわった', name: '床の間の人', teach: 'すすめられるまで、\n入口の近くで待つ', note: '床の間の前は、いちばん大事な人の席（上座）', pt: 30, spot: '掛け軸' }, async act() { const d = selfAt([0.4, 0, 1.8], -2.6); await walk(d, [-1.75, 0, -1.5], 0.75); sit(d); await move(d.root, { p: [-1.75, -0.5, -2.1], r: [0, 0.3, 0] }, 0.2); audio.play('step'); d.mood = 'happy'; await wait(0.5); } },
      { t: 'つくえの上', at: [0.25, 0.55, 0.3], odd: 1, ng: { cause: 'つくえの上に、すわった', name: 'おきものの人', teach: 'つくえは、すわる所ではない', pt: 42 }, async act() { const d = selfAt([0.4, 0, 2.2], Math.PI); await walk(d, [0.1, 0, 1.0], 0.4); audio.play('boing'); sit(d); await tween(0.35, k => { d.root.position.set(0.05, -0.04 * k + Math.sin(k * Math.PI) * 0.7, 1.0 - k); d.root.rotation.y = Math.PI * (1 - k); }); audio.play('cup'); d.mood = 'happy'; await wait(0.3); W.pic(0.42); await wait(0.2); } },
      { t: 'お義父さんのひざ', at: [-0.95, 1.62, -0.95], odd: 1, gag: { cause: 'お義父さんのひざで、すっかり落ちついた', name: 'ひざの上の人' }, async act() {
        const d = selfAt([0.3, 0, 2.0], Math.PI); await walk(d, [-0.6, 0, 1.0], 0.45); audio.play('boing'); sit(d);
        await tween(0.5, k => { d.root.position.set(-0.6 - 0.35 * k, -0.08 * k + Math.sin(k * Math.PI) * 1.2, 1.0 - k * 1.7); d.root.rotation.y = Math.PI * (1 - k); d.root.scale.setScalar(1 - k * 0.42); });
        W.father.mood = 'shock'; audio.play('gag'); d.mood = 'happy'; d.look = view.pos; await glide([-0.75, 1.35, 1.5], [-0.95, 0.95, -1], 0.5); W.father.mood = 'happy'; say(W.father, '……大きくなったなあ'); await wait(1.5); hush();
      } },
    ], late: { cause: 'すわる所が決まらず、ずっと立っていた', name: '柱の人', teach: 'すすめられるまで、\n入口の近くで待つ', pt: 24 },
    clean() { W.self.root.visible = false; W.myZabuton.visible = true; } },

  { id: 'zabuton', min: 9, place: 'liv', h: '座布団をすすめられた', q: '「どうぞ、座布団へ」',
    async setup() { W.myZabuton.position.set(0, 0, 0.98); await glide([0, 1.5, 2.6], [0, 0.35, 0.4], 0.4); say(W.mother, 'どうぞ、おらくに'); },
    opts: [
      { t: 'ひざから、しずかにのる', ok: 1, async act() { audio.play('tatami'); await glide([0, 1.12, 1.9], [0, 0.6, -0.4], 0.5); await homeCam('liv', 0.25); } },
      { t: '上に立ってから、すわる', ng: { cause: '座布団をふんで、登場した', name: '座布団の人', teach: '座布団は、足でふまない。\nひざから、にじって乗る', note: '座布団は、おもてなしの心といわれます', pt: 28 }, async act() { await glide([0, 1.75, 1.5], [0, 0.5, -0.6], 0.25); audio.play('step'); audio.play('fart', { size: 0.4, delay: 0.1 }); await tween(0.3, k => { W.myZabuton.scale.y = 1 - 0.55 * Math.sin(k * Math.PI); }); W.myZabuton.scale.y = 1; await wait(0.3); } },
      { t: '座布団で、サーフィン', odd: 1, ng: { cause: '座布団に乗って、しょうじにつっこんだ', name: '波に乗る人', teach: '座布団は、乗り物ではない', pt: 46, spot: '障子' }, async act() {
        flash('#1a1410', 1); cut([0, 1.7, 4.4], [0, 0.7, 1]); const d = selfAt([3.0, 0.1, 1.2], -Math.PI / 2, 'happy'); d.set({ lx: -0.4, rx: -0.4, lz: -1.4, rz: 1.4, le: 0, re: 0, lk: -0.35, rk: 0.35, bow: 0.25 }, true); audio.play('slide'); audio.play('whoosh');
        await tween(0.85, k => { const x = 3.0 - 6.3 * k, z = 1.2 - 1.75 * Math.max(0, (k - 0.6) / 0.4); d.root.position.set(x, 0.1, z); W.myZabuton.position.set(x, 0, z); d.root.rotation.z = Math.sin(k * 20) * 0.1; }, ease.in);
        audio.play('crash'); shake(1.2); flash('#fff', 0.6); d.root.visible = false; W.liv.shoji[0].visible = false; W.liv.shoji[1].visible = true; puff([-3.1, 0.9, -0.5], 9, 1.4); await wait(0.5); W.myZabuton.position.set(0, 0, 0.98);
      } },
      { t: '座布団ごと、うかぶ', odd: 1, gag: { cause: '座布団ごとうかんで、さとりをひらいた', name: 'さとりの人' }, async act() {
        const d = selfAt([0, -0.45, 1.0], 0, 'sleepy'); sit(d); d.set({ lx: -1.1, rx: -1.1, le: -1.3, re: -1.3, lz: 0.4, rz: -0.4 }); audio.play('bell'); stare('shock'); everyone().forEach(x => { x.look = d.head; }); glide([0, 1.5, 3.9], [0, 1.35, 0.4], 1.2); hemi.color.set(0xffe9a0);
        const halo = part(d.head, G.torus(0.42, 0.03), 0xffd21f, { p: [0, 0.05, -0.12], flat: true }); audio.play('gag', { delay: 0.7 }); audio.play('bell', { delay: 0.9 });
        try { await tween(2.0, k => { d.root.position.y = -0.45 + k * 1.1; W.myZabuton.position.y = k * 1.1; W.myZabuton.rotation.y = k * 3; }); everyone().forEach(x => x.set({ lx: -1.1, rx: -1.1, le: -1.4, re: -1.4, lz: 0.35, rz: -0.35, bow: 0.25 })); await wait(0.9); } finally { setTimeout(() => drop(halo), 200); }
      } },
    ], late: { cause: '「いえいえ」と言いながら、座布団とにらみ合った', name: 'いえいえの人', teach: 'すすめられたら、\nお礼を言ってすわる', pt: 22 } },

  { id: 'gift', min: 12, place: 'liv', h: '手みやげをわたす', q: '手みやげの、\nわたし方は？',
    async setup() { await homeCam('liv', 0.25); near(bag.g); bag.g.visible = true; bag.g.position.set(0, -0.36, -0.8); bag.g.rotation.set(0, 0, 0); bag.bag.visible = true; bag.box.visible = false; audio.play('bag'); const o = { p: [0.14, -0.29, -0.76], r: [-0.7, 0, 0.35], curl: 0.75 }; pose(L, o); await pose(R, o); },
    opts: [
      { t: '袋から出し、正面を相手に向ける', ok: 1, async act() {
        bag.box.rotation.y = 0; audio.play('bag'); bag.box.visible = true; bag.box.position.y = 0; await move(bag.box, { p: [0, 0.26, 0] }, 0.25); bag.bag.visible = false; bag.box.position.y = 0; const o = { p: [0.13, -0.27, -1.08], r: [-1.1, 0, 0.3], curl: 0.4 };
        await tween(0.35, k => { bag.g.rotation.x = 0.75 * k; bag.box.rotation.y = Math.PI * k; }); await Promise.all([move(bag.g, { p: [0, -0.24, -1.15] }, 0.35), pose(L, o, 0.35), pose(R, o, 0.35)]); audio.play('cup'); happy(); say(W.mother, 'まあ、ごていねいに'); await wait(1.0);
      } },
      { t: '紙袋のまま、両手でていねいに', ng: { cause: '手みやげを、紙袋のままわたした', name: '紙袋の人', teach: '紙袋から出して、\n両手でわたす', note: '紙袋は、ほこりよけ。外でわたす時は、そのままでもよい', pt: 26 }, async act() {
        audio.play('bag'); const o = { p: [0.13, -0.17, -1.05], r: [-0.9, 0, 0.35], curl: 0.75 }; pose(L, o, 0.3); pose(R, o, 0.3); await move(bag.g, { p: [0, -0.24, -1.1] }, 0.3, ease.out); W.mother.mood = 'shock'; W.mother.look = bag.g; say(W.mother, 'まあ、袋……を？'); for (let i = 0; i < 2; i++) { audio.play('bag'); await move(bag.g, { r: [0, 0, i % 2 ? 0.08 : -0.08] }, 0.14); } await wait(0.6);
      } },
      { t: '袋から出し、字が自分に読める向き', ng: { cause: '「御年賀」の字を、自分に向けてわたした', name: '自分向きの人', teach: '相手から字が読めるように、\n正面を回してからわたす', note: '自分の側で正面を確かめてから、90度ずつ2回まわす', pt: 20 }, async act() {
        bag.box.rotation.y = 0; audio.play('bag'); bag.box.visible = true; bag.box.position.y = 0; await move(bag.box, { p: [0, 0.26, 0] }, 0.25); bag.bag.visible = false; bag.box.position.y = 0; const o = { p: [0.13, -0.27, -1.08], r: [-1.1, 0, 0.3], curl: 0.4 };
        await Promise.all([move(bag.g, { p: [0, -0.24, -1.1], r: [0.75, 0, 0] }, 0.35), pose(L, o, 0.35), pose(R, o, 0.35)]); audio.play('cup'); W.fam.forEach(d => { d.look = bag.g; d.set({ tilt: 0.9 }); }); say(W.father, '字が、さかさまじゃ……'); await wait(1.0); W.fam.forEach(d => d.set({ tilt: 0 }));
      } },
      { t: 'つくえの上を、すべらせる', odd: 1, ng: { cause: '手みやげを、カーリングのようにすべらせた', name: 'カーリングの人', teach: '両手で持って、\n正面を相手に向けてわたす', pt: 36 }, async act() {
        W.liv.g.add(box.g); box.g.visible = true; box.g.position.set(0.1, 0.54, 0.45); box.g.rotation.set(0, 0, 0); bag.g.visible = false; dropHands(0.15); audio.play('slide');
        await tween(0.55, k => { box.g.position.set(0.1 - 0.95 * k, 0.54, 0.45 - 1.05 * k); box.g.rotation.y = k * 9; }, ease.lin); audio.play('step'); W.father.mood = 'shock'; W.father.set({ bow: -0.35 }); shake(0.5);
        await tween(0.4, k => { box.g.position.y = 0.54 + Math.sin(k * 3.1) * 0.5; box.g.position.z = -0.6 - k * 0.1; box.g.rotation.x = k * 6; }); await wait(0.3); W.father.set({ bow: 0 });
      } },
      { t: 'お義父さんに、パス！', odd: 1, gag: { cause: '手みやげのパスが止まらず、義実家ラグビー部に入部した', name: '背番号10の人' }, async act() {
        W.liv.g.add(box.g); box.g.visible = true; bag.g.visible = false; dropHands(0.12); const P = [new V3(0.1, 0.9, 1.6), ...W.fam.map(d => d.head.getWorldPosition(new V3()).add(new V3(0, -0.22, 0.35))), new V3(0, 1.12, 1.6)];
        W.fam.forEach(d => { d.look = box.g; d.mood = 'happy'; d.set({ lx: -1.5, rx: -1.5, le: -0.7, re: -0.7 }); }); audio.setTempo(1.3); audio.bgm('cancan'); const ord = [0, 1, 3, 2, 4, 1, 3, 2, 5];
        for (let i = 1; i < ord.length; i++) {
          const a = P[ord[i - 1]], b = P[ord[i]]; audio.play('whoosh'); await tween(0.3 - i * 0.012, k => { box.g.position.lerpVectors(a, b, k); box.g.position.y += Math.sin(k * Math.PI) * 0.45; box.g.rotation.set(k * 8, k * 5, 0); }, ease.lin); audio.play('clap');
          const d = i < 8 && W.fam[ord[i] - 1]; if (d) { d.mood = 'shock'; const x = d.root.position.x; tween(0.24, k => { d.root.position.set(x, 0.11 + Math.sin(k * Math.PI) * 0.3, -1); }).catch(() => {}); }
        }
        audio.play('gag'); flash('#fff', 0.7); shake(1); W.fam.forEach(d => { d.mood = 'happy'; d.look = view.pos; d.set({ lx: -2.8, rx: -2.8, le: 0, re: 0 }); }); box.g.position.set(0, 0.75, 0.9); say(W.father, 'ナイスパス！'); await wait(1.3); hush();
      } },
    ], late: { cause: '手みやげを、自分のもののように抱えていた', name: '抱える人', teach: '部屋に通されて、\nあいさつのあとにわたす', pt: 24 },
    clean() { drop(bag.g); drop(box.g); } },

  { id: 'altar', min: 21, place: 'liv', h: '線香の火', q: 'お線香に、火がついた。\nこの炎、どうする？',
    async setup() { W.niece.root.visible = false; await hop([1.33, 1.3, -0.72], [1.35, 0.92, -2.7]); R.item.add(senko); senko.position.set(0, 0.05, 0.02); senko.rotation.set(0.5, 0, 0); flame.visible = true; flame.scale.setScalar(1); audio.play('whoosh', { volume: 0.4 }); await pose(R, { p: [0.1, -0.2, -0.72], r: [-0.7, 0, 0.1], curl: 0.75, thumb: 0.9 }); },
    opts: [
      { t: '手であおいで消す', ok: 1, async act() { await pose(L, { p: [0.12, -0.12, -0.66], r: [-0.3, 1.2, 0], curl: 0.05, thumb: 0.1 }); for (let i = 0; i < 2; i++) { audio.play('whoosh', { volume: 0.5 }); await pose(L, { p: [0.0, -0.12, -0.66] }, 0.1); await pose(L, { p: [0.12, -0.12, -0.66] }, 0.1); } flame.visible = false; await wait(0.35); } },
      { t: 'フッと、息をかけて消す', ng: { cause: '線香を、誕生日のケーキのように吹き消した', name: 'お誕生日の人', teach: '息で消さず、手であおぐか、\nすっと引いて消す', note: '線香の本数や立て方は、宗派でちがいます', pt: 26 }, async act() {
        audio.play('whoosh'); flame.visible = false; puff([1.35, 0.95, -2.2], 10, 1.6); shake(0.4); await wait(0.35); await dropHands(0.1); await hop([0.3, 1.3, 1.5], [0, 0.85, -1]); W.niece.root.visible = true; W.fam.forEach(d => { d.mood = 'happy'; d.look = view.pos; }); for (let i = 0; i < 4; i++) { audio.play('clap'); W.fam.forEach(d => d.set({ lx: -1.4, rx: -1.4, lz: i % 2 ? 0.15 : 0.5, rz: i % 2 ? -0.15 : -0.5 })); if (i === 1) say(W.niece, 'おたんじょうび？'); await wait(0.2); } W.pic(0.4); await wait(0.5); W.fam.forEach(d => d.rest());
      } },
      { t: '炎のまま、立てる', ng: { cause: '線香を炎のまま立てて、たいまつにした', name: 'たいまつの人', teach: '炎は、手であおいで消し、\nけむりだけにして立てる', pt: 28 }, async act() { await pose(R, { p: [0.03, -0.2, -1.0] }, 0.25); audio.play('launch', { volume: 0.4 }); await tween(0.7, k => { flame.scale.setScalar(1 + k * 6 + Math.sin(k * 40) * 0.5); }); shake(0.6); await wait(0.35); flame.scale.setScalar(1); } },
      { t: 'パンパン！と、たたいて消す', odd: 1, ng: { cause: '仏壇に、神社のいきおいで手をたたいた', name: 'かしわ手の人', teach: '仏壇では、音を立てずに\n手を合わせることが多い', note: '手を打つ地域もあります', pt: 34 }, async act() {
        R.item.clear(); const o = { r: [-0.5, 1.35, 0.1], curl: 0.02, thumb: 0.1 }; for (let i = 0; i < 2; i++) { pose(L, { p: [0.17, -0.2, -0.72], ...o }, 0.12); await pose(R, { p: [0.17, -0.2, -0.72], ...o }, 0.12); pose(L, { p: [0.03, -0.2, -0.72] }, 0.06); await pose(R, { p: [0.03, -0.2, -0.72] }, 0.06); audio.play('clap'); shake(0.55); flash('#fff', 0.35); await wait(0.08); } await wait(0.4);
      } },
      { t: 'おりんで、リズムをとる', odd: 1, ng: { cause: 'おりんで8ビートをきざみ、居間がクラブになった', name: 'DJ仏壇の人', teach: 'おりんは、楽器ではない', note: '手を合わせるだけなら、鳴らさなくてもよい（宗派による）', pt: 44, spot: 'おばあちゃん' }, async act() {
        audio.setTempo(1.4); audio.bgm('cancan'); const C = [0xff4d9a, 0x4dd2ff, 0xfff04d, 0x7dff6a]; R.item.clear(); pose(R, { p: [0.05, -0.22, -0.9], r: [-1.0, 0, 0.4], curl: 0.9 }); W.fam.forEach(d => { d.mood = 'happy'; });
        try { for (let i = 0; i < 12; i++) { audio.play('bell', { volume: 0.7 }); if (i === 4) { R.root.visible = false; W.niece.root.visible = true; hop([0.15, 1.35, 1.9], [0, 0.85, -1], 0.4); } hemi.color.set(C[i % 4]); W.fam.forEach((d, j) => d.set({ lx: (i + j) % 2 ? -2.7 : -0.6, rx: (i + j) % 2 ? -0.6 : -2.7, le: -0.3, re: -0.3, tilt: (i % 2 ? 1 : -1) * 0.22 })); if (i < 4) R.root.position.y = i % 2 ? -0.2 : -0.3; shake(0.4); await wait(0.17); } }
        finally { hemi.color.set(0xffffff); W.fam.forEach(d => { d.rest(); d.set({ tilt: 0 }); }); }
      } },
    ], late: { cause: '仏壇の前で、金色に見とれていた', name: '見とれる人', teach: '炎は、手であおいで消す', pt: 22 }, clean() { W.niece.root.visible = true; } },

  { id: 'aisatsu', min: 30, place: 'liv', h: 'あとから来た人に、あいさつ', q: 'おじさんが、来た。\nあいさつは？',
    async setup() { scene([0.72, 1.35, 5.0], [0.72, 0.72, 1.3]); W.food.visible = W.niece.root.visible = W.granny.root.visible = false; const d = meet(); W.uncle.root.position.x = 2.6; say(W.uncle, 'やあ、はじめまして'); await walk(W.uncle, [1.65, 0, 1.35], 0.6); W.uncle.look = d.head; },
    opts: [
      { t: '座布団から、おりてする', ok: 1, async act() { const d = W.self, u = W.uncle; audio.play('tatami'); await tween(0.35, k => { d.root.position.y = -0.39 - 0.11 * k; W.myZabuton.position.x = -0.8 * k; }); d.look = null; d.set({ bow: 0.95, nod: 0.3 }); await wait(0.25); say(d, 'はじめまして！'); u.look = null; u.set({ bow: 0.6 }); happy(); await wait(1.0); } },
      { t: '座布団の上で、深くおじぎ', ng: { cause: '座布団ごとすべって、おじさんに頭つきした', name: '頭つきの人', teach: '正座のあいさつは、\n座布団からおりてする', note: '深さより先に、まず、おりる', pt: 24 }, async act() {
        const d = W.self, u = W.uncle; d.look = null; d.set({ bow: 1.25, lx: -1.6, rx: -1.6 }); await wait(0.3); audio.play('slide'); await tween(0.3, k => { d.root.position.x = 0.65 * k; W.myZabuton.position.x = 0.65 * k; }, ease.in); audio.play('hit'); audio.play('boing'); shake(1); flash('#fff', 0.6); u.mood = 'shock'; debris([1.3, 0.8, 1.6], 5, 3, [0xffe14a, 0xffffff], 0.3); u.set({ lx: -2.6, rx: -2.6, lk: -1.4, rk: -1.7, bow: -0.35 });
        await tween(0.35, k => { u.root.position.set(1.65 + 0.1 * k, -0.5 * k + Math.sin(k * PI) * 0.35, 1.35); }, ease.lin); audio.play('step'); W.pic(0.42); await wait(0.6);
      } },
      { t: '座布団の上に、立ち上がる', ng: { cause: '座布団が表彰台に見えて、金メダルをもらった', name: '金メダルの人', teach: '正座のあいさつは、\n座布団からおりてする', note: '立つのも、座ったままも、座布団の上ではしない', pt: 26 }, async act() {
        const d = W.self, u = W.uncle; d.set({ lk: 0, rk: 0 }); audio.play('boing'); await tween(0.25, k => { d.root.position.y = -0.39 + 0.5 * k; }); await wait(0.15); const m = group(d.body, [0, 0.3, 0.26]); part(m, G.cyl(0.085, 0.085, 0.025, 20), 0xf2c230, { r: [PI / 2, 0, 0] }); for (const x of [-1, 1]) part(m, G.box(0.035, 0.26, 0.012), 0xe3122d, { p: [x * 0.055, 0.17, -0.03], r: [-0.25, 0, x * 0.35], line: 0.4 }); tmp(m);
        audio.play('clear', { volume: 0.5 }); d.root.rotation.y = 0.5; d.look = view.pos; d.mood = 'happy'; d.set({ lx: -2.8, rx: -2.8, le: 0, re: 0 }); say(u, '優勝、おめでとう！'); for (let i = 0; i < 4; i++) { u.set({ lx: -1.4, rx: -1.4, lz: i % 2 ? 0.15 : 0.45, rz: i % 2 ? -0.15 : -0.45 }); audio.play('clap'); await wait(0.2); } W.pic(0.42); await wait(0.4);
      } },
      { t: 'うまいことを、言う', odd: 1, ng: { cause: 'うまいことを言って、座布団を10まい もらった', name: '10まいの人', teach: '正座のあいさつは、\n座布団からおりてする', pt: 32 }, async act() {
        const d = W.self, u = W.uncle, Z = []; say(d, '正座だけに、せいざい（精一杯）'); await wait(0.9); say(u, '1まい、あげて！'); d.mood = 'happy'; for (let i = 0; i < 9; i++) { const z = H.zabuton([0xf2c230, 0x8a4ab0, 0xe8623c][i % 3]); W.liv.g.add(z); z.position.set(0, 0.11 * (i + 1), 1.35); Z.push(z); d.root.position.y = -0.39 + 0.11 * (i + 1); audio.play(i % 2 ? 'boing' : 'tatami'); if (i === 4) glide([0.72, 1.6, 5.2], [0.62, 1.1, 1.3], 0.4).catch(() => {}); await wait(0.11); } tmp(...Z); d.look = view.pos; u.mood = 'shock'; await wait(0.4); W.pic(0.35); await wait(0.4);
      } },
    ], late: { cause: 'おじさんと、目だけのあいさつを続けた', name: '目だけの人', teach: '正座のあいさつは、\n座布団からおりてする', pt: 22 },
    clean() { W.uncle.root.visible = false; W.niece.root.visible = W.granny.root.visible = true; W.myZabuton.position.set(0, 0, 1.05); W.self.set({ nod: 0, lk: 0, rk: 0 }); } },

  { id: 'omotase', min: 44, place: 'liv', h: '「おもたせ」の意味', q: '「おもたせで失礼」\nどういう意味？',
    async setup() { W.food.visible = false; W.manju.visible = true; await glide([0, 1.25, 1.95], [0, 0.68, -0.8], 0.4); audio.play('cup'); say(W.mother, 'おもたせで、失礼ですが'); },
    opts: [
      { t: 'いただいた物を、出しますね', ok: 1, async act() { audio.play('chopsticks'); const b = W.buns[3]; W.niece.set({ rx: -1.5, re: -0.4 }); await tween(0.35, k => { b.position.set(0.8 * k, 0.15 + Math.sin(k * 3.1) * 0.35 + 0.35 * k, 0.02 - 0.75 * k); }); audio.play('crunch'); b.visible = false; happy(); say(W.niece, 'おいしい！'); await wait(0.9); } },
      { t: 'お持ち帰り用に、包みました', ng: { cause: '「おもたせ」を持ち帰りと聞いて、皿ごとしまった', name: 'お持ち帰りの人', teach: 'お客の手みやげを、\nその場で出す時の言葉', note: '家の人が、もらった品をていねいに呼んで「おもたせ」', pt: 20 }, async act() {
        near(bag.g); bag.g.visible = bag.bag.visible = true; bag.box.visible = false; bag.g.rotation.set(0, 0, 0); bag.g.position.set(0, -0.33, -0.72); pose(L, HOLD, 0.2); await pose(R, HOLD, 0.2); const l = [W.manju, ...W.cups], P = l.map(o => o.position.clone()), to = new V3(0, 0.95, 1.35); W.fam.forEach(d => { d.mood = 'shock'; });
        for (const [i, o] of l.entries()) { audio.play('whoosh', { volume: 0.6 }); const a = P[i]; await tween(0.19, k => { o.position.lerpVectors(a, to, k); o.position.y += Math.sin(k * PI) * 0.35; o.rotation.x = k * 5; o.scale.setScalar(1 - k * 0.6); }, ease.lin); o.visible = false; audio.play('bag'); shake(0.2); if (i === 2) say(W.father, 'わしの、湯のみまで！'); }
        W.pic(0.4); await wait(0.7); l.forEach((o, i) => { o.position.copy(P[i]); o.rotation.x = 0; o.scale.setScalar(1); o.visible = i > 0; });
      } },
      { t: '安いお菓子で、すみません', ng: { cause: '「高かったんですよ」と、手みやげの値札を出した', name: '値札の人', teach: 'お客の手みやげを、\nその場で出す時の言葉', note: '安いという意味ではない。出ているのは、自分が持ってきた品', pt: 24 }, async act() {
        const t = W.tag; t.visible = true; t.scale.setScalar(0.85); t.position.set(0, -0.3, 0.75); t.rotation.set(0, 0, 0); audio.play('boing'); W.fam.forEach(d => { d.look = t; }); await move(t, { p: [0, 0.74, 0.62], r: [-0.25, 0, 0.05] }, 0.3, ease.back); audio.play('glass'); say(W.mother, '……3,240円？'); W.fam.forEach(d => { d.mood = 'shock'; }); W.mother.set({ bow: -0.2 }); shake(0.5); await wait(0.75); W.pic(0.36); await wait(0.5); W.mother.set({ bow: 0 });
      } },
      { t: '重たいので、気をつけて', odd: 1, ng: { cause: '「重たい」と聞いて、皿を頭の上まで持ち上げた', name: '重量あげの人', teach: 'お客の手みやげを、\nその場で出す時の言葉', pt: 34 }, async act() {
        W.myZabuton.visible = false; const d = selfAt([0.25, 0, 0.95], PI, 'glare'); scene([-0.75, 1.5, 3.7], [0.1, 1.1, -0.2]); d.root.rotation.y = PI + 0.5; d.set({ lx: -1.1, rx: -1.1, le: -0.2, re: -0.2, bow: 0.35 }, true); const m = W.manju; say(d, 'ふんっ……！'); audio.play('drum'); await wait(0.45); d.set({ lx: -2.9, rx: -2.9, le: 0, re: 0, bow: -0.1 }); audio.play('whoosh'); await move(m, { p: [0.25, 1.92, 0.9] }, 0.16, ease.out); shake(0.8);
        const to = [[-0.95, 1.52], [-0.29, 1.48], [0.36, 1.36], [0.92, 1.16]], F = W.buns.map(b => b.position.clone()); audio.play('launch', { volume: 0.5 }); W.fam.forEach(x => { x.mood = 'shock'; });
        await tween(0.75, k => W.buns.forEach((b, i) => { b.position.set(F[i].x + (to[i][0] - 0.25 - F[i].x) * k, F[i].y + (to[i][1] - 1.92 - F[i].y) * k + Math.sin(k * PI) * 0.75, F[i].z + (-1.85 - F[i].z) * k); }), ease.lin); audio.play('step'); audio.play('cup'); await wait(0.25); W.pic(0.38); await wait(0.6);
      } },
    ], late: { cause: '「おもたせ」を、おもちの仲間だと思って待った', name: 'おもち待ちの人', teach: 'お客の手みやげを、\nその場で出す時の言葉', pt: 18 },
    clean() { drop(bag.g); W.manju.visible = W.tag.visible = false; W.manju.position.set(0, W.liv.TABLE_Y, 0.2); W.myZabuton.visible = true; W.cups.forEach(c => { c.visible = true; }); W.buns.forEach((b, i) => { b.visible = true; b.position.set(...[[-0.11, 0.075, 0.05], [0.1, 0.075, 0.07], [0, 0.075, -0.09], [0, 0.15, 0.02]][i]); }); W.fam.forEach(d => d.rest()); } },

  { id: 'kanpai', min: 64, place: 'liv', h: '乾杯', kind: 'mini', bgm: 'cancan', teach: '全員の乾杯がすむまで、\n口をつけない', note: 'のどがかわいて水をひと口、くらいは大丈夫',
    tests: { ok: c => c.say.includes('かんぱーい') && c.big.click(), early: c => c.say.includes('足もと') && c.big.click(), fake: c => /かんぱち|かんぱ……|カンパン/.test(c.say) && c.big.click(), late: c => c.say.includes('かんぱーい') },
    async setup() { await homeCam('liv', 0.3); W.food.visible = true; R.item.add(glass); glass.position.set(0, 0, 0.02); glass.rotation.set(0.9, 0, 0); await pose(R, { p: [0.13, -0.3, -0.78], r: [-0.9, 0, 0.12], curl: 0.75, thumb: 0.8 }); },
    async play() {
      const fakes = ['かんぱち、うまいな', 'かんぱ……なんだっけ', 'カンパンも、あるぞ'], lines = ['えー、本日は…', '足もとの悪い中…', fakes[Math.random() * 3 | 0], ...(Math.random() < 0.6 ? ['では、みなさん'] : []), 'かんぱーい！'];
      let now = '', real = false, over = false;
      const r = await free('「乾杯！」まで\n飲むな！', '<button class="big">飲む！</button>', 0, (el, end) => {
        el.onclick = () => end(real ? 'ok' : fakes.includes(now) ? 'fake' : 'early');
        (async () => { await wait(0.5); for (const l of lines) { if (over) return; now = l; real = l === lines.at(-1); say(W.father, l); if (real) { W.fam.forEach(d => { d.set({ rx: -2.5, re: -0.3 }); d.mood = 'happy'; }); audio.play('glass'); } await wait(real ? 1.25 : 0.8 + Math.random() * 0.6); } end('late'); })().catch(() => {});
      });
      const drink = async () => { audio.play('gulp'); await pose(R, { p: [0.02, -0.12, -0.42], r: [0.1, 0, 0.2] }, 0.22); await tween(0.5, k => { view.look.y = 0.72 + Math.sin(k * Math.PI) * 0.9; }); };
      if (r === 'ok') { await drink(); return { ok: 1 }; }
      if (r === 'late') return { ng: { cause: '乾杯に乗りおくれて、ひとりでグラスをかかげた', name: '自由の女神の人', teach: '「乾杯！」に合わせて、\nひと口飲む', pt: 22 }, async act() { W.fam.forEach(d => d.rest()); await pose(R, { p: [0.02, 0.12, -0.75], r: [-0.5, 0, 0] }, 0.25); await wait(0.6); } };
      over = true; hush(); await drink(); hush();
      return { ng: r === 'fake' ? { cause: '「かんぱち」を「乾杯」と聞きまちがえて飲んだ', name: 'かんぱちの人', teach: '全員の乾杯がすむまで、\n口をつけない', pt: 28 } : { cause: 'お義父さんのあいさつ中に、飲みほした', name: '先に飲む人', teach: '全員の乾杯がすむまで、\n口をつけない', note: 'のどがかわいて水をひと口、くらいは大丈夫', pt: 32 } };
    }, clean() { W.fam.forEach(d => d.rest()); } },

  { id: 'karaage', min: 88, place: 'liv', h: '大皿の取り分け', teach: '取り箸がなければ、\nひと声かけて、出してもらう', note: '箸を逆さにすると、手でにぎった所が料理にふれる', q: '唐揚げを取りたい。\n取り箸が、ない！',
    async setup() { W.food.visible = true; W.karaage.visible = true; R.item.add(sticks); sticks.position.set(0, 0.06, 0.02); W.niece.look = W.karaage; await Promise.all([glide([0, 1.25, 1.35], [0, 0.55, 0], 0.4), pose(R, { p: [0.17, -0.22, -0.62], r: [-1.1, 0, 0.35], curl: 0.55, thumb: 0.6 })]); },
    opts: [
      { t: '「取り箸、ありますか」', ok: 1, async act() { await homeCam('liv', 0.25); say(W.mother, 'あら、ごめんなさいね'); happy(); audio.play('chopsticks'); await wait(0.9); } },
      { t: '自分の箸を、逆さにして取る', ng: { cause: '気をきかせて、箸を逆さにして取り分けた', name: '逆さの人', teach: '手でにぎった所が、料理にふれる。\n取り箸をたのむ', note: '「逆さ箸」という、きらい箸の1つ', pt: 24 }, async act() {
        audio.play('chopsticks'); await tween(0.3, k => { sticks.rotation.z = Math.PI * k; sticks.position.y = 0.06 + 0.16 * k; }); await pose(R, { p: [0.08, -0.14, -1.0], r: [-1.5, 0, 0.2] }, 0.22); audio.play('chopsticks'); W.karaage.visible = false; await pose(R, { p: [0.05, -0.1, -0.62], r: [-0.6, 0, 0.2] }, 0.2); W.mother.mood = 'shock'; W.mother.look = view.pos; await homeCam('liv', 0.25); say(W.mother, 'そこ、にぎってた所……'); await wait(0.9); sticks.rotation.z = 0; sticks.position.y = 0.06;
      } },
      { t: '自分の箸で、そのまま取る', ng: { cause: 'めいっ子がねらっていた唐揚げを、直箸で取った', name: '直箸の人', teach: '大皿は、取り箸で。\nなければ、ひと声かける', note: '「直箸でどうぞ」という家もあります', pt: 16 }, async act() {
        await pose(R, { p: [0.08, -0.14, -1.0], r: [-1.5, 0, 0.2] }, 0.2); audio.play('chopsticks'); W.karaage.visible = false; await pose(R, { p: [0.02, -0.1, -0.4], r: [-0.4, 0, 0.3] }, 0.2); audio.play('crunch'); W.niece.mood = 'shock'; W.niece.look = view.pos; await homeCam('liv', 0.25); W.niece.mood = 'sad'; say(W.niece, 'わたしの……'); await wait(0.8);
      } },
      { t: '箸でさして、かかげる', odd: 1, ng: { cause: '唐揚げを、箸でさしてかかげた', name: 'やりの人', teach: '料理に、はしをささない\n（刺し箸）', pt: 30 }, async act() {
        await pose(R, { p: [0.08, -0.12, -1.0], r: [-1.9, 0, 0.2] }, 0.14); audio.play('chopsticks'); audio.play('step'); W.karaage.visible = false; const k = part(sticks, G.sphere(0.055, 9), 0xb5702a, { p: [0, 0.3, 0.05], s: [1.2, 0.8, 1] });
        await pose(R, { p: [0.02, 0.02, -0.75], r: [-0.3, 0, 0.05] }, 0.2); homeCam('liv', 0.3); audio.play('gag', { volume: 0.5 }); setTimeout(() => drop(k), 1600); await wait(0.5); W.pic(0.35); await wait(0.3);
      } },
      { t: '顔から、いく', odd: 1, ng: { cause: '大皿の唐揚げに、顔からいった', name: '顔からいく人', teach: 'はしで、取り皿へ。\nまわりにひと声かける', pt: 44, spot: '机の下' }, async act() {
        await dropHands(0.12); audio.play('whoosh'); await glide([0, 0.68, 0.3], [0, 0.5, -0.1], 0.3, { ease: ease.in }); shake(1); flash('#b5702a', 0.8); W.karaage.visible = false;
        for (let i = 0; i < 3; i++) { audio.play('crunch'); await tween(0.15, k => { view.pos.y = 0.68 - Math.sin(k * Math.PI) * 0.06; }); } await homeCam('liv', 0.3);
      } },
    ], late: { cause: '唐揚げが、みんなに見守られて冷めた', name: '見守る人', teach: '取り箸がない時は、\n「ありますか」と聞く', pt: 18 } },

  { id: 'fridge', min: 112, place: 'liv', h: 'お茶がほしい', q: 'のどが、かわいた', teach: '自分で取りに行かず、\nひと声かけて、いただく', note: '台所や冷蔵庫は、家の人の場所。「自由に」という家もあります',
    async setup() { await hop([1.95, 1.35, 0.1], [2.5, 0.95, -3]); },
    opts: [
      { t: '「お水を、いただけますか」', ok: 1, async act() { await hop(...HOME.liv); say(W.mother, 'どうぞ、どうぞ'); happy(); const Y = W.liv.TABLE_Y, c = H.teacup(W.liv.g, [0, Y, -0.35]); setTimeout(() => drop(c), 3000); await move(c, { p: [0, Y, 0.4] }, 0.35); audio.play('cup'); await wait(0.6); } },
      { t: '「いれてきます」と、台所へ行く', ng: { cause: '気をきかせて、台所に入りこんだ', name: '台所の人', teach: 'まず「手伝いましょうか」\nと、声をかける', note: '勝手に入られるのを、いやがる家もあります', pt: 20 }, async act() { for (let i = 0; i < 4; i++) audio.play('tatami', { delay: i * 0.16 }); await glide([2.3, 1.45, -1.6], [2.75, 1.1, -3.4], 0.7); audio.play('cup'); await wait(0.25); await hop(...HOME.liv); W.father.mood = 'glare'; W.father.look = view.pos; say(W.father, '台所は、わしの城じゃ'); await wait(1.1); } },
      { t: '冷蔵庫を、あける', ng: { cause: '義実家の冷蔵庫を、ことわりなくあけた', name: '冷蔵庫の人', teach: '人の家の冷蔵庫は、\nひと声かけてから', note: '「自由にあけて」という家もあります', pt: 28, spot: '冷蔵庫' }, async act() { await pose(R, { p: [0.12, -0.08, -0.9], r: [-1.0, 0.2, 0.4], curl: 0.6 }); await wait(0.12); } },
      { t: 'お義父さんのお茶を飲む', odd: 1, ng: { cause: 'お義父さんの湯のみで、お茶を飲んだ', name: '人の湯のみの人', teach: 'お茶は、ひと声かけて、\nいただく', pt: 34 }, async act() {
        await hop([-0.5, 1.15, 0.75], [-0.85, 0.6, -0.5]); const c = W.cups[0]; W.father.look = c; await pose(R, { p: [0.02, -0.16, -0.95], r: [-1.3, 0, 0.2], curl: 0.6 }, 0.2); c.visible = false; audio.play('gulp'); await pose(R, { p: [0.02, -0.1, -0.4], r: [-0.3, 0, 0.3] }, 0.2); W.father.mood = 'shock'; W.father.look = view.pos; await wait(0.7); audio.play('cup'); c.visible = true;
      } },
    ], late: { cause: 'のどがかわきすぎて、干物になった', name: 'ひものの人', teach: 'えんりょしすぎず、\nひと声かける', pt: 20 } },

  { id: 'otoshi', min: 135, place: 'liv', h: 'お年玉', q: 'お年玉のお札、\nどう入れる？',
    async setup() { await hop([0.82, 1.05, 0.45], [0.92, 0.74, -1]); const n = W.niece; n.mood = 'happy'; n.look = view.pos; n.set({ lx: -1.4, rx: -1.4, le: -0.3, re: -0.3 }); say(n, 'あけまして おめでとう！'); },
    opts: [
      { t: '三つに折って、ポチ袋へ', ok: 1, async act() { R.item.add(pochi); pochi.position.set(0, 0.07, 0.03); pochi.rotation.set(0.3, 0, 0); audio.play('envelope'); await pose(R, { p: [0.03, -0.16, -0.95], r: [-0.8, 0, 0.1], curl: 0.6, thumb: 0.9 }); say(W.niece, 'やったー！'); await wait(0.8); } },
      { t: '四つに折って、ポチ袋へ', ng: { cause: 'お年玉のお札を、小さく四つに折って入れた', name: '四つ折りの人', teach: '三つ折りが基本。\n顔を内がわにして、左から折る', note: '入れるお札は、新札が一般的', pt: 20 }, async act() { R.item.add(pochi); pochi.position.set(0, 0.07, 0.03); pochi.rotation.set(0.3, 0, 0); audio.play('envelope'); await pose(R, { p: [0.03, -0.16, -0.95], r: [-0.8, 0, 0.1], curl: 0.6, thumb: 0.9 }); await wait(0.25); const n = W.niece; n.mood = 'shock'; say(n, 'いち、に、さん……し！'); W.granny.mood = 'shock'; W.granny.look = pochi; await wait(1.1); } },
      { t: 'さいふから、そのまま', ng: { cause: 'お年玉に、レシートがついていた', name: 'レシートの人', teach: 'お金は、はだかでわたさない。\nポチ袋か、白い紙に包む', pt: 28 }, async act() { R.item.add(money); money.position.set(0, 0.1, 0.03); money.rotation.set(0.3, 0, 0); audio.play('bag'); await pose(R, { p: [0.02, -0.06, -0.85], r: [-0.8, 0, 0.1], curl: 0.6, thumb: 0.9 }); W.niece.mood = 'glare'; say(W.niece, 'ねぎ 198円……？'); await wait(1.2); hush(); } },
      { t: '小銭で、2,027円', odd: 1, ng: { cause: 'お年玉を、小銭で2,027円わたした', name: '小銭の人', teach: 'お年玉は、お札を\nポチ袋に入れて', note: '新札で、4や9をさける人も多い', pt: 30 }, async act() {
        audio.play('glass'); const c = Array.from({ length: 22 }, (_, i) => part(W.liv.g, G.cyl(0.035, 0.035, 0.01, 12), [0xd9a441, 0xc9ccd2, 0xb5702a][i % 3], { line: 0.7 })); setTimeout(() => c.forEach(drop), 5000); for (let i = 0; i < 6; i++) audio.play('chopsticks', { delay: i * 0.09 });
        await tween(0.9, k => c.forEach((m, i) => { const t = Math.max(0, Math.min(1, k * 1.8 - i * 0.035)); m.visible = t > 0; m.position.set(0.8 + ((i * 7) % 9 - 4) * 0.045 * t, 1.25 - 0.72 * t * t, 0.1 - 0.42 * t); m.rotation.set(t * 9 + i, t * 5, 0); }), ease.lin); W.niece.mood = 'shock'; await wait(0.6);
      } },
    ], late: { cause: 'お年玉をさがすふりを、20秒つづけた', name: 'さがす人', teach: 'ポチ袋を、先に用意しておく', pt: 22 }, clean() { W.niece.rest(); } },

  { id: 'kodomo', min: 171, place: 'liv', h: '「子どもはまだ？」と聞かれた', q: '「子どもは、まだ？」', twist: 1,
    async setup() { W.father.look = view.pos; W.father.mood = 'happy'; await glide([-0.35, 1.2, 1.5], [-0.7, 0.85, -1], 0.4); say(W.father, 'ところで、子どもは まだ？'); },
    opts: [
      { t: '「お茶、いれますね」', ok: 1 }, { t: '「そちらこそ、どうですか」', ok: 1 }, { t: '「コウノトリ待ちです」', ok: 1 },
      { t: '「わたしが、子どもです」', odd: 1, gag: { cause: '「わたしが子どもです」と言って、いちばん下の子になった', name: '末っ子の人' }, async act() {
        hush(); audio.play('gag'); W.niece.root.visible = false; flash('#fff', 1); const d = selfAt([0.92, -0.5, -0.75], 0, 'happy'); sit(d); d.root.scale.setScalar(0.92); d.look = view.pos; const c = group(d.head, [0, 0.22, 0]); part(c, G.dome(0.31, 20, 0.5), 0xffd21f, { p: [0, 0, -0.02] }); part(c, G.cyl(0.4, 0.4, 0.025, 24), 0xffd21f); setTimeout(() => drop(c), 5500);
        await glide([0.6, 1.1, 1.3], [0.7, 0.75, -1], 0.4); say(d, 'おとうさん、おかわり！'); stare('shock'); await wait(1.0); W.father.mood = 'happy'; W.mother.mood = 'happy'; say(W.father, 'たくさん食べなさい'); await wait(1.1); hush();
      } },
    ],
    // どう答えても正解。怒られるのは、聞いた人
    async after() {
      W.spare = W.father; setTimeout(() => { W.spare = null; }, 9000);
      await scold({ spot: 'ふすま', target: W.father, teach: '聞くほうが、無礼者！', note: 'つらい思いをする人がいます。こちらからは聞かない', hold: 2.6 }); await homeCam('liv', 0.25);
      const f = W.father, p = f.root.position.clone(); f.mood = 'shock'; f.look = view.pos; audio.play('launch'); shake(1); puff([p.x, 0.5, p.z], 8, 1.2);
      await tween(0.7, k => { f.root.position.y = p.y + k * 5; f.root.rotation.set(k * 9, 0, k * 6); }, ease.in); audio.play('twinkle'); await wait(0.35); audio.play('whoosh');
      f.root.rotation.set(0, 0, 0); await tween(0.4, k => { f.root.position.y = p.y + 5 * (1 - k); }, ease.in); f.root.position.copy(p); audio.play('step'); shake(0.7); puff([p.x, 0.3, p.z + 0.3], 6, 0.8); f.mood = 'sad'; say(f, 'すみませんでした……'); await wait(1.1); hush();
    },
    late: { cause: '「子どもはまだ？」の沈黙で、時計の音だけがひびいた', name: '沈黙の人', teach: '', pt: 0 } },

  { id: 'seiza', min: 214, place: 'liv', h: '正座', kind: 'mini', bgm: 'cancan', teach: '「おらくに」と言われてから、\nくずす', note: '「失礼して、足をくずさせていただきます」と、ひと言そえて',
    tests: { ok: c => { c.down(c.big); return c.say.includes('くずして') && c.up(); }, early: c => { c.down(c.big); return c.say && !c.say.includes('くずして') && c.up(); }, late: c => { c.down(c.big); return c.say.includes('くずして'); }, none: () => true },
    async setup() { W.food.visible = false; await homeCam('liv', 0.3); },
    async play() {
      const fakes = ['足、長いねえ', 'あしたは、晴れるかな', '足……りないな、みかん'].sort(() => Math.random() - 0.5).slice(0, 2), out = '足、くずしてね'; let real = false, st = 'idle', t0 = 0;
      const r = await free('正座をたもて！', '<button class="big">押しつづけて、正座</button>', 0, (el, end) => {
        const b = el.querySelector('button'), off = onFrame(dt => { if (st !== 'hold') return; t0 += dt; view.roll = Math.sin(t0 * 13) * 0.012 * Math.min(4, t0); shake(Math.min(0.5, t0 * 0.09)); });
        const down = e => { e.preventDefault(); if (st !== 'idle') return; st = 'hold'; b.classList.add('on'); b.textContent = 'はなすな！'; setQ('「くずしてね」で\nはなせ！'); (async () => { await wait(0.7); for (const l of [...fakes, out]) { if (st !== 'hold') return; real = l === out; say(W.father, l); await wait(real ? 1.35 : 1.0 + Math.random() * 0.5); } end('late'); })().catch(() => {}); };
        const up = () => { if (st === 'hold') { st = 'up'; end(real ? 'ok' : 'early'); } };
        b.addEventListener('pointerdown', down); b.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('pointerup', up); addEventListener('pointercancel', up);
        (async () => { await wait(5); if (st === 'idle') end('none'); })().catch(() => {});
        return () => { off(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); view.roll = 0; };
      });
      hush(); if (r === 'ok') { audio.play('tatami'); say(W.mother, 'どうぞ、おらくに'); await wait(0.7); return { ok: 1 }; }
      if (r === 'late') return { ng: { cause: '足がしびれて、立ったしゅんかん、ふすまにささった', name: 'ふすまの人', teach: '「くずして」と言われたら、\nひと言そえて、くずしてよい', note: '「失礼して、足をくずさせていただきます」', pt: 30, spot: '天井' }, async act() {
        audio.play('boing'); await glide([0, 1.75, 1.9], [0, 1.0, -1.4], 0.25); audio.play('launch'); await glide([-0.3, 1.3, -1.9], [-0.33, 1.05, -2.8], 0.4, { ease: ease.in, roll: 1.2 }); audio.play('fusumaBang'); shake(1.4); flash('#fff', 0.8); await wait(0.35); await homeCam('liv', 0.3);
      } };
      return { ng: r === 'none' ? { cause: 'すわらずに、ずっと中腰だった', name: '中腰の人', teach: 'あいさつは、\n正座でするのが基本', pt: 24 } : { cause: `正座を、${Math.max(1, Math.round(t0))}秒でくずした`, name: '足の人', teach: '「おらくに」と言われてから、\nくずす', note: 'つらい時は、ひと言おわびしてから。足が悪い人は例外', pt: 26 }, async act() { audio.play('fart', { size: 0.6 }); await glide([0.2, 0.85, 2.3], [0, 1.0, -1], 0.25, { roll: 0.35 }); await wait(0.45); } };
    } },

  { id: 'leave', min: 268, place: 'liv', light: 'dusk', h: '帰りを切り出す', q: 'お茶のおかわりを\nすすめられた。どうする？',
    async setup() { await homeCam('liv', 0.3); say(W.mother, 'お茶、もう1ぱい いかが？'); },
    opts: [
      { t: '「そろそろ失礼します」と言う', ok: 1, async act() { happy(); say(W.father, 'また、いつでもおいで'); await wait(1.0); } },
      { t: '「お帰りですか」を、待つ', ng: { cause: '相手が言うのを待っていたら、夜の9時になった', name: '長居の人', teach: 'お客のほうから切り出す。\nおかわりをすすめられた時が、合図', note: '家の人からは「帰って」と言いにくい', pt: 26 }, async act() { for (const k of ['dusk', 'night', 'night']) { lights(k); audio.play('tick'); audio.play('cup', { delay: 0.1 }); W.fam.forEach(d => { d.mood = k === 'night' ? 'sleepy' : 'calm'; }); await wait(0.42); } W.fam.forEach((d, i) => d.set({ nod: 0.5, tilt: i % 2 ? 0.35 : -0.35 })); say(W.father, 'ぐう……'); await wait(0.9); W.pic(0.4); W.fam.forEach(d => d.set({ nod: 0, tilt: 0 })); } },
      { t: '時計を、チラチラ見る', ng: { cause: '1分間に6回、時計を見た', name: '時計の人', teach: 'お客のほうから、\n話の区切りで切り出す', pt: 26 }, async act() {
        for (let i = 0; i < 3; i++) { audio.play('whoosh', { volume: 0.6 }); await glide([0.6, 1.4, 1.5], [3.5, 1.95, -0.6], 0.13); audio.play('tick'); await wait(0.18); await glide(...HOME.liv, 0.13); await wait(0.12); } W.fam.forEach(d => { d.look = new V3(3.5, 2, -0.6); }); await wait(0.55);
      } },
      { t: 'だまって、消える', odd: 1, ng: { cause: '何も言わずに消えて、家族そうだいで探された', name: '消えた人', teach: '帰る前に、\nお礼とあいさつをする', pt: 36, spot: '天井' }, async act() {
        flash('#1a1410', 1); cut([0.2, 1.6, 4.3], [0, 0.8, 0]); const d = selfAt([0.3, 0, 1.4], Math.PI / 2, 'glare'); d.set({ bow: 0.7, lx: -1.5, rx: -1.5, le: -0.9, re: -0.9 }); for (let i = 0; i < 4; i++) audio.play('tatami', { volume: 0.5, delay: i * 0.18 });
        let t = 0; const off = onFrame(dt => { t += dt; d.set({ lk: Math.sin(t * 18) * 0.7, rk: -Math.sin(t * 18) * 0.7 }); }); try { await move(d.root, { p: [3.6, 0, 1.6] }, 0.9, ease.in); } finally { off(); }
        d.root.visible = false; W.fam.forEach((x, i) => { x.look = new V3(i % 2 ? 4 : -4, 1, 1); x.mood = 'shock'; }); say(W.father, 'あれ？ どこだ？'); await wait(0.9); hush(); await homeCam('liv', 0.2);
      } },
      { t: '帰らない', odd: 1, gag: { cause: '帰らないまま50年たち、この家の当主になった', name: '当主の人' }, async act() {
        audio.play('gag'); const B = []; setTimeout(() => B.forEach(drop), 8000); const beard = (d, s = 1) => B.push(part(d.head, G.cone(0.15 * s, 0.42 * s, 10), 0xf4f2ee, { p: [0, -0.32 * s, 0.16], r: [Math.PI, 0, 0] }));
        for (let i = 0; i < 12; i++) { lights(['day', 'dusk', 'night'][i % 3]); audio.play(i % 2 ? 'tick' : 'tickFast'); if (i === 7) W.fam.forEach(d => beard(d)); await wait(0.14); } lights('day');
        const d = selfAt([-1.75, -0.5, -2.1], 0.3, 'happy'); sit(d); d.look = view.pos; beard(d, 1.25); W.fam.forEach(x => { x.look = d.head; x.mood = 'happy'; x.set({ bow: 0.3 }); }); await glide([-1.35, 1.35, 0.9], [-1.7, 0.75, -2.1], 0.6); say(d, 'よく来たな。座りなさい'); await wait(1.7); hush();
      } },
    ], late: { cause: 'お茶を9はい飲んで、帰れなくなった', name: 'お茶の人', teach: '話の区切りで、\nお客から切り出す', pt: 22 }, clean() { W.fam.forEach(d => d.rest()); } },

  { id: 'coat2', min: 276, place: 'ent', light: 'dusk', h: '帰りのコート', q: '帰る時、コートは\nいつ着る？',
    async setup() { W.ent.shoes.forEach((o, i) => { o.visible = true; o.position.set((i ? 1 : -1) * 0.08, 0, 0.55); o.rotation.set(0, 0, 0); }); near(coat); coat.position.set(0.05, -0.95, -0.7); coat.rotation.set(-0.3, 0, 0.1); say(W.sm, '気をつけてね'); pose(L, { p: [0.2, -0.36, -0.68], r: [-0.9, 0, -0.9], curl: 0.7 }); await move(coat, { p: [-0.02, -0.3, -0.75] }, 0.35, ease.back); },
    opts: [
      { t: '玄関を出て、外で', ok: 1, async act() { audio.play('step'); W.stand.forEach(d => d.set({ rx: -2.7, re: -0.3 })); happy(); say(W.sf, 'また、おいで'); await wait(1.0); } },
      { t: '玄関で、くつをはく前に', ng: { cause: '玄関でコートをふり回し、花びんとくまを落とした', name: '大そでの人', teach: 'コートは、\n外に出てから着る', note: '「中でどうぞ」と言われたら、着てよい', pt: 20 }, async act() {
        drop(coat); await dropHands(0.1); const e = W.ent; e.g.add(coat); coat.scale.setScalar(1.7); coat.rotation.set(0, 0, 0); glide([0.0, 1.5, 2.75], [0.65, 0.95, 0.4], 0.25); audio.play('whoosh'); await tween(0.4, k => { const a = -2.2 + k * 3.0; coat.position.set(0.55 + Math.sin(a) * 0.8, 1.45, 0.8 + Math.cos(a) * 0.35); coat.rotation.set(0, a, 1.2 * Math.sin(a)); }, ease.lin); audio.play('hit'); shake(0.6); move(coat, { p: [1.42, 0.98, 0.75], r: [-1.45, 0, 0.4] }, 0.3).catch(() => {});
        jump(e.bear, [0.45, 0.05, 1.5], 0.5, 0.8, [3, 2, 5]).catch(() => {}); jump(e.vase, [-0.1, 0.05, 1.1], 0.5, 1.0, [4, 0, 6]).catch(() => {}); W.stand.forEach(d => { d.mood = 'shock'; d.look = e.vase; }); await wait(0.5); audio.play('crash', { volume: 0.7 }); debris([-0.1, 0.1, 1.1], 7, 2.5, [0xc9503f], 0.3); await wait(0.25); W.pic(0.45); say(W.sf, '家宝の、くまが……'); await wait(0.8);
      } },
      { t: '居間で、立ってすぐ', ng: { cause: 'コートを着てからの立ち話が長くて、汗の池ができた', name: '汗だくの人', teach: 'コートは、\n外に出てから着る', note: '「中でどうぞ」と言われたら、着てよい', pt: 22 }, async act() {
        drop(coat); await dropHands(0.1); scene([0.1, 1.55, -1.75], [0, 1.0, 1.4]); W.stand.forEach(d => { d.root.visible = false; }); const d = selfAt([0, 0, 1.3], PI, 'calm'); d.look = view.pos; coated(d); const pond = part(W.ent.g, G.cyl(1, 1, 0.01, 28), 0x7fd0f5, { p: [0, 0.012, 1.25], s: [0.05, 1, 0.05], line: 0.5 }), S = Array.from({ length: 10 }, (_, i) => part(d.head, G.sphere(0.035, 8), 0x7fd0f5, { s: [0.8, 1.3, 0.8], line: 0.5 })); tmp(pond, ...S);
        W.ent.shoes.forEach(o => { o.visible = false; }); say(() => new V3(0, 0.45, -0.2), 'そうそう、それでね、あのね'); await tween(1.7, k => { pond.scale.set(0.05 + k * 0.85, 1, 0.05 + k * 0.6); S.forEach((o, i) => { const t = (k * 4 + i * 0.37) % 1, a = i * 0.63 + 0.0; o.position.set(Math.cos(a) * (0.27 + t * 0.12), 0.18 - t * 0.7, Math.sin(a) * (0.27 + t * 0.1)); }); if (k > 0.4) d.mood = 'sad'; }, ease.lin); W.pic(0.42); await wait(0.3);
      } },
      { t: 'お義父さんに、着せてもらう', odd: 1, ng: { cause: 'お義父さんと二人羽織になり、そのまま駅へ向かった', name: '二人羽織の人', teach: 'コートは、\n外に出てから着る', pt: 32 }, async act() {
        drop(coat); await dropHands(0.1); W.stand.forEach(d => { d.root.visible = d === W.sm; }); W.sm.root.position.set(-0.62, 0.24, -1.1); W.sm.mood = 'shock'; const d = selfAt([0.1, 0, 1.0], 0, 'happy'), f = W.sf; d.look = view.pos; d.set({ lx: 0, rx: 0, lz: 0, rz: 0 }); f.root.visible = true; f.root.position.set(0.24, 0.42, 0.66); f.mood = 'happy'; f.look = view.pos; coated(d); f.set({ lx: -1.1, rx: -1.1, le: -0.15, re: -0.15, tilt: -0.35 }, true);
        glide([0.25, 1.45, 2.75], [0.05, 1.1, 0.6], 0.3); audio.play('boing'); say(f, 'さあ、しゅっぱつ！'); for (let i = 0; i < 5; i++) { audio.play('step'); const u = i % 2 ? 1 : -1; f.set({ lx: -1.1 - u * 0.4, rx: -1.1 + u * 0.4 }); d.set({ lk: u * 0.5, rk: -u * 0.5 }); d.root.rotation.z = f.root.rotation.z = u * 0.06; if (i === 3) W.pic(0.42); await wait(0.24); } d.root.rotation.z = f.root.rotation.z = 0; [[f, -0.5], [W.sm, 0.12], [W.sn, 0.62]].forEach(([q, x]) => { q.root.visible = true; q.root.position.set(x, 0.24, -1.2); q.rest(); q.set({ tilt: 0 }); });
      } },
    ], late: { cause: 'コートのそでに、頭を入れて出られなくなった', name: 'そで口の人', teach: 'コートは、\n外に出てから着る', pt: 20 },
    clean() { drop(coat); coat.scale.setScalar(1); W.ent.vase.position.set(1.62, 0.945, 0.4); W.ent.vase.rotation.set(0, 0, 0); W.ent.bear.position.set(1.55, 0.945, 1.1); W.ent.bear.rotation.set(0, -1.3, 0); W.stand.forEach(d => { d.rest(); d.set({ tilt: 0 }); }); } },

  { id: 'door', min: 281, place: 'ext', light: 'dusk', h: '家を出た直後', q: 'お見送りされて、外へ。\n帰り方は？',
    async setup() { W.stand.forEach(d => { d.root.visible = false; }); W.ext.doors[0].position.x = -0.5; W.ext.doors[1].position.x = 0.5; audio.play('doorSlide'); await glide([0.2, 1.5, 7.6], [0.1, 1.35, 2.5], 0.6); },
    opts: [
      { t: '少し歩いて、ふり返って会釈', ok: 1, async act() { for (let i = 0; i < 3; i++) audio.play('step', { delay: i * 0.22, volume: 0.6 }); const f = [W.sf, W.sm, W.sn]; atDoor([[f[0], -0.55], [f[1], 0], [f[2], 0.5]], 'happy'); opendoor(0.3); f.forEach(d => d.set({ rx: -2.8, re: -0.2 })); await glide([0.4, 1.6, 10.5], [0.1, 1.3, 2.5], 0.9); await wait(0.3); } },
      { t: 'ふり返らず、まっすぐ帰る', ng: { cause: '手をふる家族に気づかず、まっすぐ帰った', name: 'ふり返らない人', teach: '少し歩いたら、\n一度ふり返って会釈', note: '家の人が、まだ見送っているかもしれない', pt: 26 }, async act() { flash('#1a1410', 1); const f = [W.sf, W.sm, W.sn]; atDoor([[f[0], -0.55], [f[1], 0], [f[2], 0.5]], 'happy'); W.ext.doors[0].position.x = -1.42; W.ext.doors[1].position.x = 1.42; cut([0.9, 1.7, 9.8], [0.1, 1.1, 3]); const d = selfAt([0.25, 0, 5.2], 0, 'happy'); f.forEach(q => { q.look = d.head; q.set({ rx: -2.8, re: -0.2 }); }); walk(d, [0.3, 0, 8.1], 1.3).catch(() => {}); await wait(0.9); f.forEach(q => { q.mood = 'sad'; q.set({ rx: -1.6, re: -0.6 }); }); await wait(0.55); W.pic(0.42); f.forEach(q => { q.rest(); q.look = view.pos; }); } },
      { t: '「つかれたーー！」とさけぶ', odd: 1, ng: { cause: 'ドアがしまったとたん「つかれた」とさけんだ', name: '聞こえてた人', teach: '家が見えなくなるまでが、\n訪問', note: '見送りの人がいたら、ふり返って会釈を', pt: 60, spot: '屋根' }, async act() {
        audio.play('launch', { volume: 0.6 }); shake(0.8); say(() => new V3(0.1, 1.0, 5.6), 'つかれたーーー！！'); await wait(0.9); hush(); atDoor([[W.sf, -0.45], [W.sm, 0], [W.sn, 0.42]], 'glare'); glide([0.1, 1.45, 5.6], [0, 1.25, 2.4], 0.9); await opendoor(0.9, 1.1); await wait(0.5);
      } },
      { t: 'ガッツポーズ', odd: 1, ng: { cause: '玄関の前で、勝利のおたけびをあげた', name: '優勝した人', teach: 'よろこぶのは、\n角をまがってから', pt: 48, spot: 'マンホール' }, async act() {
        const o = { r: [-0.2, 0, -0.1], curl: 1, thumb: 1 }, both = (y, d) => { pose(L, { p: [0.31, y - 0.05, -0.85], ...o }, d); return pose(R, { p: [0.31, y - 0.05, -0.85], ...o }, d); }; audio.play('clear', { volume: 0.5 }); await both(0.02, 0.15); for (let i = 0; i < 3; i++) { shake(0.5); await both(-0.12, 0.07); await both(0.05, 0.1); } atDoor([[W.sf, -0.45], [W.sm, 0.05]], 'glare'); await opendoor(0.6); await wait(0.4);
      } },
    ], late: { cause: '門の前で、しばらく放心していた', name: '放心の人', teach: '見送りの人に会釈して、\nしずかに帰る', pt: 22 } },

  { id: 'kado', min: 283, place: 'ext', light: 'dusk', h: '曲がり角の会釈', kind: 'mini', teach: '角を曲がる前に、もう一度ふり返って会釈', note: 'ふり返る回数に、きびしい決まりはない', tests: { ok: tapBeat, late() {} },
    async setup() { await glide([-0.6, 1.75, 10.5], [0.12, 0.95, 4.4], 0.4); },
    async play() {
      const d = selfAt([0.3, 0, 4.7], 0, 'happy'), f = [W.sf, W.sm, W.sn], Z = 0.78; let n = -1; d.snappy = 22; atDoor([[f[0], -1.0], [f[1], -0.45], [f[2], 0.02]], 'happy'); f.forEach(q => { q.root.position.z = 3.75; q.look = d.head; }); W.ext.doors[0].position.x = -1.42; W.ext.doors[1].position.x = 1.42;
      const r = await rhythm({ cmd: '角の手前で、会釈！', hint: '3歩 あるいたら', best: 'ぺこり', rest() { n = -1; d.root.position.set(0.3, 0, 4.7); d.root.rotation.set(0, 0, 0); d.rest(); d.set({ bow: 0, lk: 0, rk: 0 }, true); d.mood = 'happy'; d.look = null; f.forEach(q => { q.mood = 'happy'; q.set({ bow: 0 }); }); },
        frame(p, h) { const q = h ? Math.min(h.p, 3) : Math.min(p, 4), b = Math.floor(p + 0.02); d.root.position.z = 4.7 + (land(Math.max(-0.5, q)) + 0.5) * Z; if (b !== n) { n = b; f.forEach((x, i) => x.set({ rx: -2.6, re: -0.3, rz: (b + i) % 2 ? 0.55 : -0.05 })); } if (!h) { const a = Math.sin(land(q) * PI) * 0.7 * ((b & 1) ? 1 : -1); d.set({ lk: a, rk: -a, lx: -a * 0.8, rx: a * 0.8 }); } else { const k = Math.min(1, (p - h.p) * 3.2); if (h.good) d.root.rotation.y = PI * k; else d.root.rotation.y = h.q === 'early' ? PI * 2 * k : 0; } },
        hit(good, q) { d.set({ lk: 0, rk: 0, lx: 0.1, rx: 0.1, bow: good ? 0.75 : 0 }); d.mood = good ? 'happy' : 'shock'; if (good) { audio.play('whoosh', { volume: 0.4 }); f.forEach(x => x.set({ bow: 0.45, rx: 0.1 })); } else f.forEach(x => { x.mood = 'shock'; }); } });
      if (r.good >= 2) { f.forEach(q => { q.set({ bow: 0, rx: -2.6 }); q.mood = 'happy'; }); return { ok: 1 }; } const T = '角を曲がる前に、\nもう一度ふり返って会釈';
      if (r.last === 'late') return { ng: { cause: '角を曲がりすぎて、電柱にていねいに会釈した', name: '電柱の人', teach: T, note: '曲がったあとでは、見送りの人から見えない', pt: 24 }, async act() {
        W.pole.visible = true; f.forEach(q => { q.root.visible = false; }); d.look = null; d.mood = 'happy'; d.rest(); d.set({ bow: 0, lk: 0, rk: 0 }, true); d.root.position.set(0.55, 0, 8.6); d.root.rotation.set(0, PI / 2, 0); scene([0.35, 1.5, 11.4], [0.85, 0.95, 8.6]); await wait(0.35); d.set({ bow: 0.95 }); await wait(0.14); audio.play('hit'); audio.play('bell'); shake(1); flash('#fff', 0.6); debris([1.1, 1.0, 9.0], 6, 3, [0xffe14a, 0xffffff], 0.3); d.mood = 'shock';
        await tween(0.5, k => { W.pole.rotation.z = Math.sin(k * 40) * 0.05 * (1 - k); d.root.position.x = 0.55 - 0.22 * k; }); d.set({ bow: 0.2, lx: -2.2, rx: -2.2, le: -1.5, re: -1.5 }); say(d, 'こ、これは どうも'); await wait(0.5); W.pic(0.42); await wait(0.4);
      } };
      return { ng: { cause: 'ふり返るのが早すぎて、お茶に連れもどされた', name: '連れもどされた人', teach: T, note: '1回目は少し歩いたら。2回目は、角の手前で', pt: 22 }, async act() {
        const m = W.sm, c = H.teacup(m.arms[1].hand, [0, -0.1, 0.06]); tmp(c); d.root.position.set(0.45, 0, 5.6); d.root.rotation.set(0, PI, 0); d.rest(); d.mood = 'shock'; d.look = m.head; m.look = d.head; m.mood = 'happy'; m.set({ rx: -1.4, re: -0.3 }); glide([-0.2, 1.6, 8.6], [0.1, 1.0, 4.6], 0.3); await walk(m, [-0.1, 0, 5.0], 0.45); m.set({ rx: -1.4, re: -0.3 }); say(m, 'やっぱり、もう1ぱい？'); await wait(0.75); audio.play('slide'); d.root.rotation.y = 0; d.look = view.pos; d.set({ lx: -1.5, rx: -1.5, bow: -0.2 }); m.root.rotation.y = PI; await tween(0.7, k => { m.root.position.z = 5.0 - 1.2 * k; d.root.position.set(0.45 - 0.05 * k, 0, 5.6 - 1.1 * k); }, ease.in); W.pic(0.42);
      } };
    }, clean() { W.pole.visible = false; W.pole.rotation.z = 0; W.self.snappy = 11; W.stand.forEach(d => { d.root.rotation.set(0, 0, 0); d.rest(); d.set({ bow: 0, lk: 0, rk: 0 }); }); } },

  { id: 'orei', min: 398, place: 'home', light: 'night', h: 'お礼の連絡', q: '家に着いた。\nお礼の連絡は、いつ？',
    async setup() { W.home.mate.look = null; R.item.add(phone); phone.visible = true; phone.position.set(0, 0.1, 0.03); phone.rotation.set(0.2, 0, 0); await pose(R, { p: [0.12, -0.24, -0.72], r: [-0.45, 0, 0.12], curl: 0.7, thumb: 0.8 }); },
    opts: [
      { t: '今日のうちに、ひと言', ok: 1, async act() { await pose(R, { p: [0.03, -0.13, -0.6], r: [-0.25, 0, 0.03] }, 0.25); for (let i = 0; i < 3; i++) { audio.play('tap'); await wait(0.1); } say(() => new V3(0, 1.12, 1.3), '無事に着きました。ごちそうさまでした'); await wait(0.9); audio.play('bell'); W.home.mate.mood = 'happy'; W.home.mate.look = view.pos; await wait(0.4); } },
      { t: '手紙だけを、じっくり書く', ng: { cause: '巻物のようなお礼を書くうちに、桜がさいた', name: '巻物の人', teach: 'その日のうちに、\n無事に着いたことと、お礼を伝える', note: '夜おそければ、次の日に。手紙は、そのあとでも', pt: 22 }, async act() {
        await dropHands(0.12); const p = group(W.home.g, [0.18, 0.02, -0.1]), a = part(p, G.box(0.42, 0.008, 1), 0xfffbea, {}), ro = part(p, G.cyl(0.07, 0.07, 0.46, 16), 0xfffbea, { r: [0, 0, PI / 2] }), ink = Array.from({ length: 17 }, (_, i) => { const m = part(p, G.box(0.026, 0.004, 0.11), 0x1a1410, { p: [((i * 5) % 7 - 3) * 0.05, 0.007, 0.12 + i * 0.11], line: 0 }); m.visible = false; return m; }); tmp(p); glide([0, 1.75, 2.75], [0.05, 0.75, -0.6], 0.4);
        await tween(1.5, k => { a.scale.z = 0.01 + 1.95 * k; a.position.z = 0.975 * k; ro.position.set(0, 0.05, 1.95 * k); ro.rotation.x = k * 20; ink.forEach((m, i) => { m.visible = k > (0.18 + i * 0.11) / 1.95; }); const n = Math.floor(k * 8); if (n !== p.n) { p.n = n; lights(['night', 'day'][n % 2]); audio.play('tick'); } }, ease.lin); lights('day'); W.home.win[0].visible = false; W.home.win[1].visible = true; W.petals.forEach(o => { o.visible = true; }); W.home.mate.mood = 'shock'; W.home.mate.look = p;
        audio.play('twinkle'); await tween(1.1, k => W.petals.forEach((o, i) => { o.position.set(-0.9 + (i * 0.37) % 1.8 + Math.sin(k * 6 + i) * 0.1, 1.9 - ((k * 0.9 + i * 0.13) % 1) * 1.6, -0.6 + (i % 5) * 0.3); o.rotation.set(k * 5 + i, i, 0); }), ease.lin); W.pic(0.45);
      } },
      { t: '次に会った時に、まとめて', ng: { cause: '電話を待つお義父さんの頭に、鳥が巣を作った', name: '待たせる人', teach: 'その日のうちに、\n無事に着いたことと、お礼を伝える', note: '夜おそければ、次の日に。電話か文字かは、家でちがう', pt: 26 }, async act() {
        await dropHands(0.12); only('liv', true); const f = W.father, t = group(W.liv.g, [-0.95, W.liv.TABLE_Y, -0.28]); part(t, G.round(0.3, 0.2, 0.12, 0.05), 0x1f1d22, { p: [0, 0.07, 0], r: [-PI / 2, 0, 0] }); part(t, G.cyl(0.08, 0.08, 0.03, 18), 0xf4f0e4, { p: [0, 0.14, 0.02], r: [0.2, 0, 0] }); part(t, G.cap(0.035, 0.24, 10), 0x1f1d22, { p: [0, 0.18, -0.06], r: [0, 0, PI / 2] });
        const ne = group(f.head, [0, 0.26, 0]); part(ne, G.torus(0.16, 0.06), 0x8a5a34, { r: [PI / 2, 0, 0] }); part(ne, G.cyl(0.15, 0.1, 0.06, 14), 0x6d4527, {}); const bd = [-1, 0, 1].map(i => { const b = group(ne, [i * 0.09, 0.08, i ? 0 : 0.05]); part(b, G.sphere(0.055, 12), 0xffe14a); part(b, G.cone(0.02, 0.05, 6), 0xff8a1f, { p: [0, 0, 0.06], r: [PI / 2, 0, 0], line: 0.5 }); for (const x of [-1, 1]) part(b, G.sphere(0.009, 6), 0x1a1410, { p: [x * 0.022, 0.02, 0.048], line: 0 }); return b; }); ne.visible = false; tmp(ne, t);
        seats(); W.fam.forEach(d => { d.root.visible = d === f; }); f.look = t; f.mood = 'calm'; flash('#1a1410', 1); cut([-0.75, 1.2, 1.35], [-0.92, 0.95, -1]); for (let i = 0; i < 6; i++) { lights(['day', 'dusk', 'night'][i % 3]); audio.play('tick'); if (i === 4) { ne.visible = true; audio.play('boing'); } await wait(0.2); } lights('day'); f.look = view.pos; f.mood = 'sad'; say(f, '……まだ かのう'); audio.play('twinkle'); await tween(1.1, k => bd.forEach((b, i) => { b.position.y = 0.08 + Math.abs(Math.sin(k * 14 + i)) * 0.05; }), ease.lin); W.pic(0.38); await wait(0.2); backHome();
      } },
      { t: 'いますぐ、お礼にもどる', odd: 1, ng: { cause: 'お礼を言いに、その足で義実家へもどった', name: 'Uターンの人', teach: 'お礼は、\n電話かメッセージで', note: 'その日のうちに。夜おそければ、次の日に', pt: 32 }, async act() {
        await dropHands(0.12); only('ext', true); shut(); scene([0.4, 1.6, 9.2], [0.1, 1.15, 3]); const d = selfAt([0.55, 0, 8.4], PI, 'happy'); audio.play('whoosh'); await walk(d, [1.0, 0, 5.1], 0.8); audio.play('chimeSpam', { count: 5 }); atDoor([[W.sf, -0.4], [W.sm, 0.25]], 'sleepy'); W.sf.look = W.sm.look = d.head; await opendoor(0.3); W.sf.mood = W.sm.mood = 'shock'; say(W.sf, 'もう、来月か？'); d.set({ bow: 0.9 }); await wait(0.8); W.pic(0.42); await wait(0.4); shut(); backHome();
      } },
    ], late: { cause: 'お礼の文を考えすぎて、朝まで寝落ちした', name: '寝落ちの人', teach: 'その日のうちに、\n無事に着いたことと、お礼を伝える', pt: 20 },
    clean() { lights('night'); only('home', true); shut(); W.fam.forEach(d => { d.root.visible = true; }); W.petals.forEach(o => { o.visible = false; }); W.home.win[0].visible = true; W.home.win[1].visible = false; } },
];

/** ステージの形は docs/stage-guide.md */
export default {
  id: 'giri', name: '義実家', lang: 'jp', calm: true, mild: 0.5, at: 660, scenes: GIRI, spots: { ...SPOTS, ...SPOTS2 }, blasts: BLAST,
  reset() { sweep(); reset(); resetMore(); },
  build(root) { build(root); root.add(buildMore()); props(); },
  places: {
    liv: { get g() { return W.liv.g; }, get home() { return W.roka.visible ? HOME2.roka : HOME.liv; } }, home: { get g() { return W.home.g; }, home: HOME2.home }, ext: { get g() { return W.ext.g; }, home: HOME.ext, amb: 'outside' },
    ent: { get g() { return W.ent.g; }, home: HOME.ent, back: 0, enter() { [[W.sf, -0.5], [W.sm, 0.12], [W.sn, 0.62]].forEach(([d, x]) => { d.root.visible = true; d.root.position.set(x, 0.24, -1.2); d.root.rotation.set(0, 0, 0); d.mood = 'happy'; d.look = view.pos; d.rest(); }); } },
  },
  people: p => p === 'liv' ? [...W.fam, W.partner, W.uncle] : p === 'home' ? [W.home.mate] : W.stand,
  onLeave() { W.stand.forEach(d => { d.root.visible = false; }); },
  onHop() { W.partner.root.visible = false; },
  after() { sweep(); W.partner.root.visible = true; },
  beforeScold() { W.fam.forEach(d => { d.root.visible = true; }); W.drop(); },
  afterLast() { W.ext.cover.position.set(0.35, 0.05, 4.75); W.ext.cover.rotation.set(0, 0, 0); W.suit.visible = false; },
  onLight(k, t) { W.liv.paper.color.set(t[6]); W.liv.shoji.forEach(m => m.material.color.set(k === 'day' ? 0xffffff : t[6])); W.liv.garden.children[0].material.color.set(k === 'day' ? 0x9fdcf2 : t[0]); },
  // 全部終わった：気に入られすぎる（家まで、むかえに来る）
  clear: [{ name: 'また来る人', cause: '生還したけれど、来月も呼ばれた' }, { name: '実の子より実の子の人', cause: '気に入られすぎて、来月も呼ばれた' }],
  async finale() {
    only('home', true); lights('night'); W.self.root.visible = false; await glide([0, 1.5, 2.9], [0.25, 1.05, -1.4], 0.3); audio.play('fusumaBang'); shake(0.7); await move(W.home.door, { r: [0, 1.6, 0] }, 0.15, ease.out); W.home.mate.mood = 'shock';
    W.stand.forEach((d, i) => { d.root.visible = i < 3; d.root.position.set(1.36, 0, -2.95); d.root.rotation.set(0, 0, 0); d.rest(); d.set({ bow: 0, lk: 0, rk: 0 }); d.mood = 'happy'; d.look = view.pos; });
    await Promise.all([W.sf, W.sm, W.sn].map(async (d, i) => { await wait(i * 0.16); await walk(d, [[0.0, 0, 0.35], [0.72, 0, -0.1], [0.55, 0, 0.75]][i], 0.5); d.set({ lx: -2.8, rx: -2.8, le: 0, re: 0 }); })); say(W.sm, '来月も、来てね！'); await wait(0.9);
  },
  // ミニゲームの中だけに出る呼び名（図鑑用）
  extra: [['かんぱちの人', '「かんぱち」を「乾杯」と聞きまちがえて飲んだ'], ['先に飲む人', 'お義父さんのあいさつ中に、飲みほした'], ['自由の女神の人', '乾杯に乗りおくれて、ひとりでグラスをかかげた'], ['ふすまの人', '足がしびれて、立ったしゅんかん、ふすまにささった'], ['足の人', '正座を、すぐにくずした'], ['中腰の人', 'すわらずに、ずっと中腰だった'], ['電柱の人', '角を曲がりすぎて、電柱にていねいに会釈した'], ['連れもどされた人', 'ふり返るのが早すぎて、お茶に連れもどされた']].map(([name, cause]) => ({ name, cause })),
};
