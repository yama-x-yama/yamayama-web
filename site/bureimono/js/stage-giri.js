// 義実家ステージ：14の場面。マナーの出典は docs/manners-sources.md
import { THREE, G, part, group, flat, canvasTex } from './toon.js';
import * as H from './house.js';
import { cam, view, cut, glide, move, tween, wait, ease, shake, hands, pose, dropHands, onFrame, hemi } from './core.js';
import { audio } from './audio.js';
import { W, HOME, SPOTS, BLAST, build, reset, hop, homeCam, stare, puff, scold, lights, everyone } from './world.js';
import { free, setQ, say, hush, flash } from './ui.js';

const { L, R } = hands, V3 = THREE.Vector3;
const near = o => { cam.add(o); return o; }, drop = o => o.removeFromParent();
let bag, box, glass, sticks, pochi, money, coat, senko, flame;
function props() {
  W.drop = () => { drop(bag.g); drop(coat); }; bag = H.giftBag(); box = H.giftBag(); box.bag.visible = false; box.box.visible = true;
  // 手みやげの「御年賀」の紙（正面がどちらか、わかるように）
  const noshi = canvasTex(160, 100, (c, w, h) => { c.fillStyle = '#fffdf5'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1a1410'; c.lineWidth = 5; c.strokeRect(0, 0, w, h); c.fillStyle = '#1a1410'; c.font = '46px "Dela", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('御年賀', w / 2, h / 2 + 3); });
  for (const b of [bag, box]) part(b.box, new THREE.PlaneGeometry(0.16, 0.1), flat(0xffffff, { map: noshi }), { p: [0, 0.072, 0], r: [-Math.PI / 2, 0, 0], line: 0 });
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

/*  q: 質問, h: 記録用の見出し, min: 着いてからの分, opts: [{t, ok|ng|gag, act}]
    ng: {cause 死因, name 呼び名, teach 正しいやり方, note 補足, pt 怒りの量, spot 講師の出る所} */
const GIRI = [
  { id: 'coat', min: 0, time: '10:38', place: 'ext', h: 'コートをぬぐ時', q: '義実家に着いた。\nコートは、いつぬぐ？',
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

  { id: 'chime', min: 1, time: '10:40', place: 'ext', h: 'チャイムを押す時間', q: '約束は11時。\nいつ押すのが正解？',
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

  { id: 'seat', min: 7, place: 'liv', h: 'すわる場所', q: 'どこにすわる？', kind: 'spot',
    async setup() { W.myZabuton.visible = false; await glide([0.05, 2.35, 3.6], [-0.15, 0.05, -0.6], 0.5); },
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

  { id: 'kanpai', min: 64, place: 'liv', h: '乾杯', kind: 'mini', bgm: 'cancan',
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

  { id: 'karaage', min: 88, place: 'liv', h: '大皿の取り分け', q: '唐揚げを取りたい。\n取り箸が、ない！',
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

  { id: 'fridge', min: 112, place: 'liv', h: 'お茶がほしい', q: 'のどが、かわいた',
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

  { id: 'seiza', min: 214, place: 'liv', h: '正座', kind: 'mini', bgm: 'cancan',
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
      { t: '「お帰りですか」と言われるまで待つ', ng: { cause: '相手が言うのを待っていたら、夜の9時になった', name: '長居の人', teach: 'お客のほうから切り出す。\nおかわりをすすめられた時が、合図', note: '家の人からは「帰って」と言いにくい', pt: 26 }, async act() { for (const k of ['dusk', 'night', 'night']) { lights(k); audio.play('tick'); audio.play('cup', { delay: 0.1 }); W.fam.forEach(d => { d.mood = k === 'night' ? 'sleepy' : 'calm'; }); await wait(0.42); } W.fam.forEach((d, i) => d.set({ nod: 0.5, tilt: i % 2 ? 0.35 : -0.35 })); say(W.father, 'ぐう……'); await wait(0.9); W.pic(0.4); W.fam.forEach(d => d.set({ nod: 0, tilt: 0 })); } },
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

  { id: 'door', min: 281, place: 'ext', light: 'dusk', h: '家を出た直後', q: 'お見送りされて、外へ。\n帰り方は？',
    async setup() { W.stand.forEach(d => { d.root.visible = false; }); W.ext.doors[0].position.x = -0.5; W.ext.doors[1].position.x = 0.5; audio.play('doorSlide'); await glide([0.2, 1.5, 7.6], [0.1, 1.35, 2.5], 0.6); },
    opts: [
      { t: '少し歩いて、ふり返って会釈', ok: 1, async act() { for (let i = 0; i < 3; i++) audio.play('step', { delay: i * 0.22, volume: 0.6 }); const f = [W.sf, W.sm, W.sn]; atDoor([[f[0], -0.55], [f[1], 0], [f[2], 0.5]], 'happy'); opendoor(0.3); f.forEach(d => d.set({ rx: -2.8, re: -0.2 })); await glide([0.4, 1.6, 10.5], [0.1, 1.3, 2.5], 0.9); await wait(0.3); } },
      { t: 'ふり返らず、まっすぐ帰る', ng: { cause: '手をふる家族に気づかず、まっすぐ帰った', name: 'ふり返らない人', teach: '少し歩いたら、ふり返って会釈。\n角をまがる前に、もう一度', note: '家の人が、まだ見送っているかもしれない', pt: 26 }, async act() { flash('#1a1410', 1); const f = [W.sf, W.sm, W.sn]; atDoor([[f[0], -0.55], [f[1], 0], [f[2], 0.5]], 'happy'); W.ext.doors[0].position.x = -1.42; W.ext.doors[1].position.x = 1.42; cut([0.9, 1.7, 9.8], [0.1, 1.1, 3]); const d = selfAt([0.25, 0, 5.2], 0, 'happy'); f.forEach(q => { q.look = d.head; q.set({ rx: -2.8, re: -0.2 }); }); walk(d, [0.3, 0, 8.1], 1.3).catch(() => {}); await wait(0.9); f.forEach(q => { q.mood = 'sad'; q.set({ rx: -1.6, re: -0.6 }); }); await wait(0.55); W.pic(0.42); f.forEach(q => { q.rest(); q.look = view.pos; }); } },
      { t: '「つかれたーー！」とさけぶ', odd: 1, ng: { cause: 'ドアがしまったとたん「つかれた」とさけんだ', name: '聞こえてた人', teach: '家が見えなくなるまでが、\n訪問', note: '見送りの人がいたら、ふり返って会釈を', pt: 60, spot: '屋根' }, async act() {
        audio.play('launch', { volume: 0.6 }); shake(0.8); say(() => new V3(0.1, 1.0, 5.6), 'つかれたーーー！！'); await wait(0.9); hush(); atDoor([[W.sf, -0.45], [W.sm, 0], [W.sn, 0.42]], 'glare'); glide([0.1, 1.45, 5.6], [0, 1.25, 2.4], 0.9); await opendoor(0.9, 1.1); await wait(0.5);
      } },
      { t: 'ガッツポーズ', odd: 1, ng: { cause: '玄関の前で、勝利のおたけびをあげた', name: '優勝した人', teach: 'よろこぶのは、\n角をまがってから', pt: 48, spot: 'マンホール' }, async act() {
        const o = { r: [-0.2, 0, -0.1], curl: 1, thumb: 1 }, both = (y, d) => { pose(L, { p: [0.31, y - 0.05, -0.85], ...o }, d); return pose(R, { p: [0.31, y - 0.05, -0.85], ...o }, d); }; audio.play('clear', { volume: 0.5 }); await both(0.02, 0.15); for (let i = 0; i < 3; i++) { shake(0.5); await both(-0.12, 0.07); await both(0.05, 0.1); } atDoor([[W.sf, -0.45], [W.sm, 0.05]], 'glare'); await opendoor(0.6); await wait(0.4);
      } },
    ], late: { cause: '門の前で、しばらく放心していた', name: '放心の人', teach: '見送りの人に会釈して、\nしずかに帰る', pt: 22 } },
];

/** ステージの形は docs/stage-guide.md */
export default {
  id: 'giri', name: '義実家', lang: 'jp', calm: true, at: 660, scenes: GIRI, spots: SPOTS, blasts: BLAST, reset,
  build(root) { build(root); props(); },
  places: {
    liv: { get g() { return W.liv.g; }, home: HOME.liv }, ext: { get g() { return W.ext.g; }, home: HOME.ext, amb: 'outside' },
    ent: { get g() { return W.ent.g; }, home: HOME.ent, back: 0, enter() { [[W.sf, -0.5], [W.sm, 0.12], [W.sn, 0.62]].forEach(([d, x]) => { d.root.visible = true; d.root.position.set(x, 0.24, -1.2); d.root.rotation.set(0, 0, 0); d.mood = 'happy'; d.look = view.pos; d.rest(); }); } },
  },
  people: p => p === 'liv' ? [...W.fam, W.partner] : W.stand,
  onLeave() { W.stand.forEach(d => { d.root.visible = false; }); },
  onHop() { W.partner.root.visible = false; },
  after() { W.partner.root.visible = true; },
  beforeScold() { W.fam.forEach(d => { d.root.visible = true; }); W.drop(); },
  afterLast() { W.ext.cover.position.set(0.35, 0.05, 4.75); W.ext.cover.rotation.set(0, 0, 0); W.suit.visible = false; },
  onLight(k, t) { W.liv.paper.color.set(t[6]); W.liv.shoji.forEach(m => m.material.color.set(k === 'day' ? 0xffffff : t[6])); W.liv.garden.children[0].material.color.set(k === 'day' ? 0x9fdcf2 : t[0]); },
  // 全部終わった：気に入られすぎる
  clear: [{ name: 'また来る人', cause: '生還したけれど、来月も呼ばれた' }, { name: '実の子より実の子の人', cause: '気に入られすぎて、来月も呼ばれた' }],
  async finale() {
    W.stand.forEach((d, i) => { d.root.visible = true; d.root.position.set(-0.9 + i * 0.6, 0, 3.4); d.root.rotation.set(0, 0, 0); d.mood = 'happy'; d.look = view.pos; d.set({ lx: -2.8, rx: -2.8, le: 0, re: 0 }); });
    await glide([0.2, 1.5, 6.6], [0, 1.2, 3.2], 0.6); say(W.sm, '来月も、来てね！'); await wait(0.9);
  },
  // ミニゲームの中だけに出る呼び名（図鑑用）
  extra: [['かんぱちの人', '「かんぱち」を「乾杯」と聞きまちがえて飲んだ'], ['先に飲む人', 'お義父さんのあいさつ中に、飲みほした'], ['自由の女神の人', '乾杯に乗りおくれて、ひとりでグラスをかかげた'], ['ふすまの人', '足がしびれて、立ったしゅんかん、ふすまにささった'], ['足の人', '正座を、すぐにくずした'], ['中腰の人', 'すわらずに、ずっと中腰だった']].map(([name, cause]) => ({ name, cause })),
};
