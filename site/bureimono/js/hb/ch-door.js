// 場面：夜の道 → 店のドア → 受付 → 食堂を歩く → 席につく（要所 d.* と s.pull s.first s.side s.bag s.phone）
// 案内はしない。まわりの人が自然に動くだけ。約束は docs/hb-api.md、判定の変更は docs/hb-brief/chapters.md の「14:59 の知らせ」
import { GAG, act as play1 } from './gags.js';
import { THREE, G, part, group, bake } from '../toon.js';
import { onFrame, view } from '../core.js';
import { front } from './guide.js';
import { audio } from '../audio.js';

const PI = Math.PI;
const RESERVE = 19 * 60, TRIP = 30, OPEN = RESERVE - 20, GRACE = 3; // 予約、家から店まで、早すぎない一番早い時刻、遅刻と見なさない幅（分）
const DESK = [-1.7, 1.35], CLOAK = [2.3, 2.2], CLERK = [2.92, 2.2], EYE = [0, -5.27]; // EYE：すわった時の目の場所（dine.js と同じ）
const pick = a => a[Math.random() * a.length | 0];
const xz = d => [d.root.position.x, d.root.position.z];
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ================================================================ 小物
function makePhone(parent) {
  const g = group(parent);
  part(g, G.round(0.078, 0.158, 0.012, 0.014), 0x23262e, { line: 0.5 });
  part(g, G.box(0.066, 0.138, 0.002), 0x7fb4d8, { p: [0, 0, 0.0075], line: 0 });
  part(g, G.cyl(0.008, 0.008, 0.004, 10), 0x4a4f5c, { p: [0.022, 0.058, -0.008], r: [PI / 2, 0, 0], line: 0 });
  return bake(g);
}
function makeBag(parent, big, color = big ? 0x39654f : 0x7a2f3f, dark = big ? 0x2f5341 : 0x64222f) {
  const g = group(parent);
  if (big) {
    part(g, G.round(0.34, 0.44, 0.2, 0.09), color, { p: [0, 0.22, 0] });
    part(g, G.round(0.25, 0.18, 0.07, 0.04), dark, { p: [0, 0.14, 0.12], line: 0.7 });
    part(g, G.torus(0.05, 0.012, PI), 0x2b2320, { p: [0, 0.44, 0], line: 0.5 });
    part(g, G.sphere(0.028, 10), 0xf2c14b, { p: [0.09, 0.15, 0.165], line: 0.5 });
  } else {
    part(g, G.round(0.23, 0.145, 0.06, 0.03), color, { p: [0, 0.075, 0], line: 0.8 });
    part(g, G.round(0.235, 0.075, 0.066, 0.025), dark, { p: [0, 0.115, 0.002], line: 0.6 });
    part(g, G.sphere(0.012, 10), 0xe3bd5c, { p: [0, 0.08, 0.036], line: 0.4 });
    part(g, G.torus(0.075, 0.007, PI), dark, { p: [0, 0.145, 0], line: 0.4 });
  }
  return bake(g);
}
/** 着ているコートの前（下を見ると見える）。背広の上に、ひとまわり大きくかぶさる */
function makeCoatFront(parent, color) {
  const g = group(parent);
  part(g, G.lathe([[0, 0.5], [0.24, 0.5], [0.225, 0.8], [0.2, 1.0], [0.13, 1.13], [0, 1.16]], 22), color, { p: [0, 0, 0.07], s: [1.1, 1, 0.92] });
  part(g, G.box(0.012, 0.5, 0.02), 0x6d5638, { p: [0.02, 0.82, -0.142], r: [0.12, 0, 0], line: 0.4 });
  for (const s of [-1, 1]) part(g, G.round(0.085, 0.13, 0.024, 0.03), 0x6d5638, { p: [s * 0.075, 1.075, -0.085], r: [-0.95, 0, s * 0.6], line: 0.7 });
  for (const y of [0.76, 0.88, 0.99]) part(g, G.sphere(0.017, 10), 0x3b2c1e, { p: [0.05, y, -0.155 + (y - 0.76) * 0.12], s: [1, 1, 0.6], line: 0.4 });
  return bake(g);
}
/** たたんで腕にかけたコート */
function makeCoatFold(parent, color, collar = 0x6d5638) {
  const g = group(parent);
  part(g, G.round(0.34, 0.2, 0.09, 0.05), color, { r: [-1.2, 0, 0.05], line: 0.8 });
  part(g, G.round(0.3, 0.17, 0.05, 0.04), color, { p: [0.01, 0.05, 0.01], r: [-1.2, 0.05, -0.04], line: 0.7 });
  part(g, G.round(0.18, 0.05, 0.03, 0.015), collar, { p: [-0.02, 0.085, 0.03], r: [-1.1, 0, 0.1], line: 0.5 });
  return bake(g);
}
/** 棒にかかったコート。原点は、かぎの所 */
function makeCoatHung(color, collar = 0x6d5638) {
  const g = group(null);
  part(g, G.round(0.38, 0.62, 0.1, 0.08), color, { p: [0, -0.34, 0] });
  for (const s of [-1, 1]) part(g, G.cap(0.055, 0.36, 8), color, { p: [s * 0.2, -0.32, 0.01], r: [0, 0, s * 0.12] });
  part(g, G.round(0.12, 0.2, 0.04, 0.03), collar, { p: [0, -0.13, 0.05], line: 0.6 });
  part(g, G.torus(0.024, 0.006, PI * 1.4), 0xc9a24a, { p: [0, -0.01, 0], line: 0.3 });
  return bake(g);
}
function makeTicket(parent) {
  const g = group(parent);
  part(g, G.cyl(0.03, 0.03, 0.006, 20), 0xd9b04c, { line: 0.6 });
  part(g, G.cyl(0.021, 0.021, 0.008, 20), 0xf1d98c, { line: 0.3 });
  part(g, G.torus(0.013, 0.003), 0xb08a2e, { p: [0, 0, -0.04], r: [PI / 2, 0, 0], line: 0.3 });
  return bake(g);
}
/** 下を見ると見える、自分の体 */
function makeSelf(parent) {
  const g = group(parent), up = group(g), st = group(g), si = group(g);
  part(up, G.lathe([[0, 0.62], [0.18, 0.62], [0.19, 0.8], [0.17, 1.0], [0.11, 1.1], [0, 1.13]], 22), 0x2b3148, { p: [0, 0, 0.07], s: [1.05, 1, 0.85] });
  part(up, G.sphere(0.1, 16), 0xf4efe4, { p: [0, 1.03, -0.02], s: [0.62, 0.7, 0.7], line: 0.6 }); part(up, G.round(0.034, 0.13, 0.014, 0.012), 0x8a2740, { p: [0, 1.03, -0.094], r: [-0.5, 0, 0], line: 0.5 });
  for (const s of [-1, 1]) part(up, G.round(0.06, 0.2, 0.022, 0.024), 0x232840, { p: [s * 0.075, 1.01, -0.105], r: [-0.6, 0, s * 0.34], line: 0.7 });
  for (const s of [-1, 1]) {
    part(st, G.cap(0.085, 0.5), 0x23273a, { p: [s * 0.1, 0.38, -0.02] }); part(st, G.sphere(0.1), 0x2a1c16, { p: [s * 0.1, 0.06, -0.12], s: [0.85, 0.55, 1.6] });
    part(si, G.cap(0.088, 0.3), 0x23273a, { p: [s * 0.105, 0.52, -0.2], r: [PI / 2, 0, 0] });
  }
  for (const q of [up, st, si]) bake(q); si.visible = false; return { g, up, st, si };
}

// ================================================================ 場面
let s = null; // 今回の遊びの状態（関数には S として渡す）

/** お題と、その場のボタン（guide.js） */
function guide(X) { const g = task(X); if (g && s && !s.over) { g.ask = asks(X); g.touch = /^(?!phone$|bag$|coat)/; } return g; }
/** いすの、その側から すわる */
const from = (S, side) => async () => { const { E } = S.X; E.mode('still'); const b = [side * 0.85, -4.25]; if (Math.sign(E.me.x || side) !== side && E.me.z < -4.2) await E.goTo([E.me.x < 0 ? -0.9 : 0.9, -3.95], 0.4); await E.goTo(b, Math.max(0.3, E.dist(...b) / 2)); await sit(S, side); };
/** クロークへ行って、コートと大きな荷物を預ける */
async function deposit(S) { const { E } = S.X; if (E.dist(...CLOAK) > 1.5) await led(S, [[1.15, 2.3]], 2); E.bg(E.face([CLOAK[0], 1.05, CLOAK[1]], 0.3)); if (S.coat === 'on') await coatOff(S); if (S.coat === 'hand') { await E.wait(0.2); await give(S, 'coat'); } if (S.bag === 'big' && S.bagAt === 'body') await give(S, 'bag'); }
/** 案内の人のうしろを、ついて行く */
async function follow(S) { const { E, cast } = S.X; if (S.follow) return; S.follow = true; if (E.me.z > 0.9) await led(S, [[0, 1.0]], 1.6); E.mode('still'); E.bg(E.turn(0, -0.02, 0.4)); while (!S.leadDone && !S.over) { await E.wait(0.08); const z = Math.max(-3.4, xz(cast.guest)[1] + 1.3); if (z < E.me.z - 0.04) await E.goTo([0, z], (E.me.z - z) / 1.7); } if (!S.over) { await E.goTo([-0.35, -3.5], 0.5); E.mode('walk'); E.bg(E.face([0, 1.0, -6], 0.4)); } }
/** マナーの分かれ道（guide.js の ask） */
function asks(X) {
  const S = s, { E, cast, mem } = X, G = X.guide, A = id => G?.asked(id), z = E.me.z; if (!G || S.tres || S.giving) return null; const near = m => cast.guest.root.visible && gap([E.me.x, z], xz(cast.guest)) < m;
  if (S.seated) {
    if (mem.me !== 'f' && S.opt.has('button') && !A('button')) return { id: 'button', pt: 's.button', q: 'いすに、すわった。\n上着のボタンは、どうする？', moves: [
      { id: 'open', label: '外す', ok: true, max: 6, run: () => play(S, 'cloth') }, { id: 'keep', label: 'きちんと、全部とめておく', soft: true, max: 14, run: async () => { play(S, 'cloth'); audio.play('pluck'); X.UI?.pop?.('ぴちっ……ポーン！'); await E.wait(0.5); X.snd?.play?.('glassClink', { volume: 0.8 }); await say(S, 'guest', '……今、ボタンが、グラスに当たりました'); }, did: '上着のボタンを、全部とめたまますわった' }, { id: 'belt', label: 'ついでに、ベルトもゆるめる', soft: true, max: 12, run: async () => { play(S, 'zipper'); await say(S, 'guest', '……まだ、何も、食べていませんよ'); }, did: 'すわったとたん、ベルトをゆるめた', ex: '食べすぎる気が、顔に出ている。外すのは、上着のボタンだけ。' }] };
    if (S.bagObj && S.bagAt === 'lap' && !A('bag')) return { id: 'bag', pt: 's.bag', q: '席についた。小さなバッグは、\nどこに置く？', moves: [
      { id: 'back', label: '背中と、いすの間', ok: true, run: () => tuck(S) }, { id: 'table', label: '机の上', run: async () => { E.doDrag('bag', { p: [-0.3, 0.745, -5.72] }); await E.wait(0.7); S.touched++; }, did: 'バッグを、机の上に置いた', fix: () => tuck(S) },
      { id: 'feet', label: '足もとの、通路がわ', soft: true, run: () => feet(S, [-0.62, 0, -5.0]), did: 'バッグを、通路がわの足もとに置いた', ex: '料理を運ぶ人が、つまずくことがある。床に置くなら、じゃまにならない右がわの、すぐ足もと。', fix: () => tuck(S) }] };
    if (!A('phone') && (A('bag') || !S.bagObj)) return { id: 'phone', pt: 's.phone', q: 'ポケットのスマホ。\n食事の間、どうする？', moves: [
      { id: 'in', label: 'ポケットに、しまったまま', ok: true, run: () => {} }, { id: 'table', label: '写真用に、机の上に出しておく', run: async () => { E.doDrag('phone', { p: [0.3, 0.745, -5.75] }); await E.wait(0.7); S.touched++; }, did: 'スマホを、机の上に出した', fix: () => { S.pocket(); play(S, 'cloth'); } },
      { id: 'lap', label: 'ひざの上で、そっと見る', max: 18, run: () => GAG.underTable(X), did: '机の下で、スマホを見た', ex: 'かくしているつもりでも、顔が下を向くのでわかる。目の前の人より、スマホが大事に見えてしまう。' }] };
    return null;
  }
  if (z > 5 && !S.inside) {
    if (!mem.silent && !A('silent') && near(3.4) && S.greet) return { id: 'silent', pt: 'd.silent', q: '店の前に着いた。スマホの着信音は「大」。\nどうする？', moves: [
      { id: 'off', label: '今ここで、音を切る', ok: true, run: () => { mem.silent = true; play(S, 'phoneVibe', { volume: 0.5 }); } }, { id: 'later', label: '鳴ったら、その時に切る', max: 14, run: () => play1(X, ['in', '（……フラグ、という言葉が、頭をよぎった）']), did: '音を切らずに、店へ入ることにした' }, { id: 'small', label: '音量を、半分にする', max: 14, run: () => play1(X, { sfx: 'phoneRing', v: 0.5, wait: 0.7 }, ['in', '（……半分でも、店の中なら、救急車くらい）']), did: 'スマホの音を、半分だけ小さくした', ex: '静かな店では、小さな音も、ひびく。食事の間は、音もふるえも切っておくと安心。' }] };
    if (S.doorOpen && !S.invited && !S.guestIn && !A('first')) return { id: 'first', pt: 'd.guest', q: 'ドアが、開いた。\nミナトさんと、どう入る？', moves: [
      { id: 'dozo', label: '「お先にどうぞ」と、ゆずる', ok: true, talk: 'dozo' }, { id: 'me', label: '先に、自分が入る', max: 7, run: () => led(S, [[0, 6.2], [0, 3.4]], 2), did: 'ミナトさんより先に、店へ入った' }, { id: 'both', label: '「せーの」で、いっしょに入る', soft: true, max: 14, run: async () => { await GAG.squeeze(X); S.invited = true; }, did: '2人ならんで、入ろうとした', ex: '入口で、ぶつかる。どちらかが、ゆずればよい。招いた日は、相手に先に入ってもらう。' }] };
    return null;
  }
  if (!S.led) {
    if (!S.named && !A('name') && z < 4.2) return { id: 'name', pt: 'd.name', look: cast.maitre, q: '受付に、案内の人がいる。\nどうする？', moves: [
      { id: 'name', label: '「予約した者です」と言って待つ', ok: true, talk: 'name' }, { id: 'go', label: 'あいている席を、さがしに行く', pt: 'd.wait', max: 20, run: async () => { await led(S, [[0, 1.3], [0, -0.7]], 2.4); await E.wait(0.6); }, did: '案内を待たずに、食堂へ入っていった', fix: () => E.doTalk('name') }, { id: 'mute', label: 'だまって、気づかれるのを待つ', max: 14, run: () => play1(X, { wait: 0.6 }, ['m', '……お客様。……置き物かと、思いました'], { hit: 'gag' }), did: '受付で、だまって立っていた', fix: () => E.doTalk('name') }] };
    if (S.named && S.guestReady && (S.coat === 'on' || S.coat === 'hand' || S.bag === 'big' && S.bagAt === 'body') && !A('coat')) return { id: 'coat', pt: 'd.coat', q: S.bag === 'big' ? 'コートに、大きなリュック。\nどうする？' : '着てきたコート。\nどうする？', moves: [
      { id: 'give', label: '入口のクロークに、預ける', ok: true, max: 30, run: () => deposit(S) }, { id: 'wear', label: '着たまま、席へ行く', max: 14, run: () => play1(X, { sfx: 'cloth' }, ['クローク', '……お外へ、お帰りですか？'], ['in', '（暑い。……もう、汗が）']), did: 'コートを着たまま、席へ行こうとした', fix: () => deposit(S) }, { id: 'chair', label: '席まで持っていき、背もたれに', max: 14, run: () => play1(X, { sfx: 'cloth', wait: 0.4 }, { sfx: 'plateClear', hit: 'crash', shake: 0.6, pop: 'ずるっ……ガシャン' }, ['m', '……すそを、ふまれた方が、いらっしゃいます']), did: 'コートを、席まで持っていこうとした', ex: 'いすの背にかけると、すそが床について、料理を運ぶ人のじゃまになる。入口で預ける。', fix: () => deposit(S) }] };
    return null;
  }
  if (!S.leadDone) return !A('follow') && z > 0 ? { id: 'follow', pt: 'd.follow', q: '「お席へ、ご案内いたします」。\nどの順で、歩く？', moves: [
    { id: 'last', label: '案内の人、ミナトさん、自分', ok: true, later: true, run: () => {}, ex: '案内の人のすぐうしろを、ミナトさんに歩いてもらう。招いたあなたは、いちばんうしろ。' }, { id: 'top', label: '自分が、先頭', soft: true, max: 18, run: () => GAG.usher(X), did: '案内の人より、前を歩こうとした', ex: 'どの席かを知っているのは、案内の人だけ。' }, { id: 'side', label: 'ミナトさんと、うでを組んで', soft: true, max: 18, run: () => GAG.jam(X), did: 'せまい通路を、横にならんで歩こうとした', ex: '通路は、料理も通る。1列で歩けば、だれのじゃまにもならない。' }] } : null;
  if (S.sitting || E.dist(0, -5.4) > 2.7) return null;
  if (!S.guestSitting && !A('order')) return { id: 'order', pt: 's.first', q: '席に着いた。\nどちらが、先にすわる？', moves: [
    { id: 'guest', label: '「どうぞ」と、奥の席をすすめる', ok: true, talk: 'dozo' }, { id: 'me', label: '招いたのだから、自分から', max: 14, run: () => play1(X, { sfx: 'chairPull', v: 1 }, { react: 'surprise', hush: 1.2 }, ['m', '……そちらは、奥の、いちばん、よいお席で……'], ['g', '……わたし、立って、いただきますね']), did: '席をすすめずに、先にすわろうとした', fix: () => { S.offered = true; } }, { id: 'race', label: 'じゃんけんで、決める', max: 18, run: () => GAG.janken(X), did: '高級レストランで、じゃんけんを始めた', fix: () => { S.offered = true; } }] };
  if (S.guestSitting && S.pulled < 0.5 && !S.pulling && !A('pull')) return { id: 'pull', pt: 's.pull', q: '次は、あなたの番。\nいすは、だれが引く？', moves: [
    { id: 'staff', label: '店の人が引くのを、待つ', ok: true, later: true, run: () => {} }, { id: 'me', label: '自分で、ガタンと引く', max: 5, run: () => useChair(S), did: '店の人を待たずに、自分でいすを引いた' }, { id: 'over', label: '背もたれを、またぐ', soft: true, max: 18, run: () => GAG.vault(X), did: 'いすの背もたれを、またごうとした' }] };
  if (S.pulled > 0.5 && !S.pulling && !A('side')) return { id: 'side', pt: 's.side', q: 'いすが、引かれている。\nどちらがわから、すわる？', moves: [
    { id: 'left', label: 'いすの、左がわから', ok: true, max: 14, run: from(S, -1) }, { id: 'right', label: 'いすの、右がわから', max: 14, run: from(S, 1), did: 'いすの右側から入った' }, { id: 'jump', label: 'うしろから、とびのる', max: 18, soft: true, run: async () => { S.leap = true; await sit(S, -1); }, did: 'うしろから、いすにとびのった', ex: 'いすも、机の上も、ふっとぶ。いすの左に立って、まっすぐ、しずかに腰をおろす。' }] };
  return null;
}
function task(X) {
  const S = s; if (!S || S.over || S.phoneOpen) return null; const { E, cast } = X, g = cast.guest, z = E.me.z, A = id => X.guide?.asked(id), near = (d, m) => d.root.visible && gap([E.me.x, z], xz(d)) < m, go = (label, path, sp = 2) => ({ id: 'go', label, run: () => led(S, path, sp) });
  if (S.seated) return { id: 'keep', goal: '荷物を、かたづけろ！', moves: S.asking ? [{ id: 'ask', label: 'お願いします', talk: 'onegai' }] : [] };
  if (z > 5 && !S.inside) return { id: 'street', goal: 'ミナトさんと、店に入れ！', sub: '今夜は、はじめてのデート', moves: [...front({ door: () => !S.doorOpen && !S.doorBusy && S.greet && 'ドアを開ける' }), S.guestHere && !S.greet && !near(g, 3) && go('ミナトさんの所へ', [[0.5, 8.7]]), S.greet && !S.doorOpen && E.dist(0, 6.4) > 0.9 && go('ドアの前へ', [[-0.5, 6.5]]), S.doorOpen && S.guestIn && go('店に入る', [[0, 6.2], [0, 3.6]])] };
  if (!S.led) return { id: 'foyer', goal: '受付を、すませろ！', moves: [!S.named && A('name') && { id: 'name', label: '「予約した者です」', talk: 'name' }, S.coat !== 'gone' && S.coat !== 'none' && A('coat') && !S.giving && { id: 'co', label: 'コートを預ける', run: () => deposit(S) }] };
  if (!S.leadDone || E.dist(0, -5.4) > 2.6) return { id: 'lead', goal: '席まで、かっこよく歩け！', moves: S.follow || !A('follow') ? [] : S.leadDone ? [go('席へ行く', [[-0.35, -3.5]])] : [{ id: 'fol', label: 'うしろを、ついて行く', lock: 0.5, run: () => { E.bg(follow(S)); } }] };
  return { id: 'sit', goal: '正しく、席につけ！', moves: !S.sitting && S.pulled > 0.5 && !S.pulling && A('side') ? [{ id: 'l', label: 'いすの左から、すわる', run: from(S, -1) }] : [] };
}

export default {
  guide, id: 'door', name: '入口から席まで', place: 'シェ・ドキドキ', clock: RESERVE - 5,

  async start(X) {
    const { E, D, UI, rest, cast, mem } = X, o = rest.o ?? {};
    mem.leftAt ??= RESERVE - TRIP - 5; mem.sprays ??= 1; mem.coat ??= true; mem.bag ??= 'small'; mem.silent ??= false; mem.sawMsg ??= true; mem.allergyTold ??= false;
    const S = s = {
      X, offs: [], ids: [], props: [], solids: [], arr: mem.leftAt + TRIP, zone: null, doorOpen: 0, pulled: 0, touched: 0, t: 1,
      coat: mem.coat ? 'on' : 'none', bag: mem.bag === 'big' ? 'big' : mem.bag === 'small' ? 'small' : null, bagAt: 'body', phoneAt: 'pocket',
    };
    S.opt = new Set(Math.random() < 0.6 ? ['button'] : []); S.late = S.arr > RESERVE + GRACE; S.lateMin = Math.round(S.arr - RESERVE); S.guestHere = S.arr >= OPEN;
    E.clock = S.arr; E.rate = 0.03; E.place('rest', { yaw: 0, pitch: -0.02 }); E.mode('walk');
    UI?.setAct?.('stand', { label: 'すわる', icon: 'sit' });

    // --- 人
    cast.reset?.(); const put = (d, x, z, ry, on = true) => { if (!d) return; d.root.position.set(x, 0, z); d.root.rotation.set(0, ry, 0); d.root.visible = on; d.look = null; };
    put(cast.guest, 0.95, 7.2, 0.2, S.guestHere); put(cast.maitre, ...DESK, 0.1); put(cast.cloak, ...CLERK, -PI / 2); put(cast.waiter, -6.7, -7, PI / 2, false);

    // --- 店
    for (const k of ['myBag', 'myCoat', 'guestCoat']) { o[k]?.removeFromParent?.(); o[k] = null; }
    for (const [k, v] of [['door', 0], ['curtain', 0.55], ['chairMe', 0], ['chairGuest', 0], ['kitchen', 0]]) rest.set?.(k, v);
    // 自分たちの席：食器とナプキンを並べておく。すわるまでは、さわれない。見えない部屋の物と人は、描かない
    const had = new Set(rest.g.children), was = new Set(E.things.keys()); D?.begin?.(X); D?.lay?.(mem.menu ?? 'A'); S.table = D?.root ?? rest.g.children.find(c => !had.has(c)); S.tableThings = () => [...E.things.keys()].filter(k => !was.has(k) && !S.ids.includes(k)); S.tableThings().forEach(k => { E.get(k).on = false; });
    // 人をすりぬけない。ただし、人の方から近づいて重なった時は、出られるように通す
    S.people = [cast.guest, cast.maitre, cast.somm].filter(Boolean).map(d => { const c = { d, x: 0, z: 0, r: 0.17, on: false }; rest.solid?.push(c); S.solids.push(c); return c; });

    // --- 自分の体（コート・スマホ・かばんは、体についている物をじかにさわる）
    const tan = 0x9c7b4f; S.body = group(rest.g); S.self = makeSelf(S.body);
    S.phone = makePhone(S.body); S.pocket = () => { S.body.add(S.phone); S.phoneAt = 'pocket'; S.phone.position.set(...(S.seated ? [0.19, 0.64, -0.17] : S.coat === 'on' ? [0.19, 0.98, -0.3] : [0.18, 0.98, -0.24])); S.phone.rotation.set(-0.5, 0.15, -0.12); }; S.pocket();
    if (S.coat === 'on') { S.coatFront = makeCoatFront(S.body, tan); S.coatFold = makeCoatFold(S.body, tan); S.coatFold.position.set(-0.08, 1.15, -0.46); S.coatFold.visible = false; S.coatHung = makeCoatHung(tan); }
    if (S.bag) { S.bagObj = makeBag(S.body, S.bag === 'big'); S.bagObj.rotation.y = S.bag === 'big' ? 0 : 1.2; S.bagObj.position.set(...(S.bag === 'big' ? [-0.22, 0.72, -0.26] : [-0.25, 0.86, -0.2])); }
    S.offs.push(onFrame(dt => { S.t += S.X.E.busy || S.X.E.paused || S.X.E.hold ? 0 : dt; frame(S); })); things(S);
    E.arm('d.silent'); E.arm('d.early'); E.arm('d.guest');
    E.onTalk = id => talk(S, id); E.onAct = id => act(S, id);
  },

  async run() { const S = s, { E } = S.X; S.offs.push(E.every(0.1, () => watch(S))); await street(S); await foyer(S); await lead(S); await seat(S); await settle(S); },

  end(X) {
    const S = s; if (!S) return; const { E, rest, cast, UI } = X, o = rest.o ?? {}; S.over = true; s = null;
    S.offs.forEach(f => f()); S.ids.forEach(id => E.get(id)?.remove()); cull(S, true); S.tableThings?.().forEach(k => { E.get(k).on = true; });
    for (const c of S.solids) { const i = rest.solid?.indexOf(c) ?? -1; if (i >= 0) rest.solid.splice(i, 1); }
    // 席に置いたかばんと、預けたコートは、店に残す（rest.o.myBag / myCoat / guestCoat）。ほかの小物は片づける
    if (['back', 'feet', 'cloak'].includes(S.bagAt)) o.myBag = S.bagObj; else S.bagObj?.removeFromParent();
    S.phone.removeFromParent(); S.body.removeFromParent(); S.props.forEach(p => p.removeFromParent()); if (cast.waiter) cast.waiter.root.visible = !S.waiterIn;
    UI?.setAct?.('stand', { label: '立つ', icon: 'stand' }); E.onTalk = E.onAct = null; E.rate = 0;
  },

  bot,
};

// ================================================================ 毎フレーム・見はり
function frame(S) {
  if (S.over) return; const { E } = S.X, b = S.body; cull(S); S.self.up.visible = S.coat !== 'on'; b.visible = !E.busy && !E.dead && E.where === 'rest';
  b.position.set(E.me.x, 0, E.me.z); b.rotation.y = S.seated || S.sitting ? 0 : E.me.yaw;
  for (const c of S.people) { c.x = c.d.root.position.x; c.z = c.d.root.position.z; c.on = c.d.root.visible && c.d.root.position.y < 0.2 && Math.hypot(E.me.x - c.x, E.me.z - c.z) > 0.38; }
}
/** 見えない部屋にいる人と、机の上の物を、描かない（部屋そのものは set-rest.js が消す） */
function cull(S, all) {
  const { rest, cast } = S.X, A = rest.o?.areas ?? {}, hall = all || A.dining?.visible !== false, foyer = all || A.hall?.visible !== false; if (S.table) S.table.visible = hall;
  for (const d of [...cast.others ?? [], cast.somm]) if (d && d.on !== false) d.root.visible = hall;
  if (cast.cloak) cast.cloak.root.visible = foyer; if (cast.maitre) cast.maitre.root.visible = foyer || hall;
}
function watch(S) {
  const { E, mem, snd, cast } = S.X, z = E.me.z, zone = z > 5 ? 'street' : z > 0 ? 'foyer' : 'hall', g = xz(cast.guest);
  if (zone !== S.zone) { S.zone = zone; snd?.ambience?.(zone); snd?.piano?.(zone !== 'street', zone === 'hall' ? 1 : 0.5); if (zone !== 'street') snd?.chatter?.(0.6); }
  if (!S.inside && z < 4.7) { // 店に入った
    S.inside = true; E.arm('d.name'); E.arm('d.wait'); if (S.coat !== 'none' || S.bag === 'big') E.arm('d.coat');
    if (mem.silent) { S.quietIn = true; E.good('d.silent'); }
    if (g[1] > 5 && !S.yielded && !E.has('d.guest')) E.bg(E.miss('d.guest', { did: 'ミナトさんより先に、店へ入った' }));
  }
  if (S.inside && !S.greeted && !S.led && E.dist(...CLOAK) < 1.5) { S.greeted = true; if (!S.clerk) E.bg(async () => { doing(S, cast.cloak, 'bow', 0.3); await E.say(cast.cloak, 'クローク', 'いらっしゃいませ'); }); }
  // コートのまま、大きな荷物のままなら、クロークの人が、だまって両手を少し出して待つ
  if (S.inside && !S.led && !S.clerk && !S.giving && S.guestReady && (S.coat === 'on' || S.coat === 'hand' || S.bag === 'big' && S.bagAt === 'body') && S.t > (S.offer ?? 0)) { S.offer = S.t + 6; doing(S, cast.cloak, 'gesture', 'here', [E.me.x, 1.1, z], 1.8); }
  if (!S.led && z < -0.3) { E.bg(trespass(S)); return; } // 案内の前に、食堂へ入った
  if (S.leadDone && !S.nearT && E.dist(0, -5.4) < 2.6) S.nearT = S.t; // 机に着いてから、待った時間を数える
  if (S.led && !S.leadDone && z < -0.4 && z > -4.3) { // 食堂で追いこした
    if (!E.has('d.guest') && z < g[1] - 0.45) E.bg(E.miss('d.guest', { did: '食堂で、ミナトさんを追いこした' }));
    if (z < xz(cast.maitre)[1] - 0.35) S.passed = true;
  }
}
async function trespass(S) {
  if (S.tres || S.X.E.busy) return; S.tres = true; const { E, cast } = S.X;
  try {
    if (S.noticed) { // もう声をかけられたあと。案内されたと思っただけ。止めるだけにする
      doing(S, cast.maitre, 'gesture', 'wait'); E.bg(say(S, 'maitre', pick(['ただいま、ご案内いたします', '少々、お待ちくださいませ']))); if (!S.phoneOpen) await led(S, [[0, 1.3]], 1.4, true); await E.until(() => S.led || E.me.z > 0.2, 5); return;
    }
    await E.miss('d.wait', { did: '案内を待たずに、食堂へ入っていった', back: { x: 0, z: 1.7, yaw: 0, pitch: -0.05 } });
    if (E.dead || S.over) return; if (E.me.z < 0.4) E.warp(0, 1.7, 0);
    S.called = true; E.bg(E.say(cast.maitre, '案内の人', pick(['……お客様。お席は、逃げません', '……お客様。こちらで、お待ちくださいませ', '……そちらは、よその方のスープでございます'])));
  } finally { S.tres = false; }
}

// ================================================================ 道具
/** 人の動きを裏で。無ければ何もしない */
const doing = (S, d, fn, ...a) => S.X.E.bg(async () => { await d?.[fn]?.(...a); });
/** 歩く。講師が出ている間は立ち止まる。hold() が真の間も待つ。こちらが道をふさいでいる時は、止まって、ひとこと言って通る */
async function walk(S, d, path, sp = 1.1, hold) {
  const { E } = S.X; let since = 0, asked = false;
  const block = () => {
    const [x, z] = xz(d), dx = E.me.x - x, dz = E.me.z - z, l = Math.hypot(dx, dz), ry = d.root.rotation.y; if (S.sitting || l > 0.64 || (dx * Math.sin(ry) + dz * Math.cos(ry)) / l < 0.3) { since = 0; return false; }
    since ||= S.t; if (S.t - since > 1.4 && !asked) { asked = true; E.bg(aside(S, d)); } return S.t - since < 3.4;
  };
  await d.walk(path, sp, { hold: () => E.busy || !!hold?.() || block() }); if (S.over) return;
  const e = path.at(-1); if (gap(xz(d), e) > 0.06 && gap(xz(d), e) < 0.6) d.root.position.set(e[0], 0, e[1]);
}
async function aside(S, d) {
  const { E, cast } = S.X, k = d === cast.guest ? 'guest' : d === cast.waiter ? 'waiter' : 'maitre', ry = d.root.rotation.y; await say(S, k, k === 'guest' ? pick(['すみません、前を……', 'あ、ちょっと失礼']) : '失礼いたします', { sec: 1.1 });
  if (S.sitting || E.me.mode !== 'walk' || E.dist(...xz(d)) > 0.66) return; const side = [1, -1].map(q => [E.me.x + Math.cos(ry) * 0.55 * q, E.me.z - Math.sin(ry) * 0.55 * q]).filter(p => E.can(...p)).sort((a, b) => gap(b, xz(d)) - gap(a, xz(d)))[0]; if (side) await E.goTo(side, 0.45);
}
const faceMe = (S, d) => d.face(S.X.E.me.x, S.X.E.me.z);
const play = (S, n, o) => S.X.snd?.play?.(n, o);
const slide = (S, k, a, b, sec) => S.X.E.tween(sec, t => S.X.rest.set?.(k, a + (b - a) * t));
const say = (S, k, text, o) => S.X.E.say(S.X.cast[k], { guest: 'ミナトさん', maitre: '案内の人', cloak: 'クローク', waiter: '給仕の人' }[k], text, o);
/** プレイヤーを待つ。長く動きがない時だけ、人が自然に声をかける。それでもだめなら last（世界の方が進む） */
async function until(S, cond, nudge = [], last, quiet = 45) {
  const { E } = S.X; let sum = 0, n = 0;
  for (;;) {
    if (await E.until(cond, 2)) return true; sum += 2;
    if (E.idle < quiet && !(sum > quiet * 2.5 && E.idle > 6)) continue;
    sum = 0; E.idle = 0; if (n < nudge.length) { await nudge[n++](); continue; }
    await last?.(); return !!cond();
  }
}
/** 何秒かだけ、こちらの足が勝手に動く（だれかに、うながされた時だけ） */
async function led(S, path, sp = 1, back = false) { const { E } = S.X; E.mode('still'); for (const p of path) { const d = E.dist(...p); if (d < 0.1) continue; E.bg(back ? E.turn(0, -0.02, 0.6) : E.face([p[0], E.me.h - 0.1, p[1]], 0.6)); await E.goTo(p, d / sp); } E.mode('walk'); }

// ================================================================ さわる物
function things(S) {
  const { E, rest, cast } = S.X, o = rest.o ?? {}, add = (id, obj, h) => { if (!obj) return null; S.ids.push(id); return E.thing(id, obj, h); };
  add('phone', S.phone, { first: 40, pad: 0.035, tap: () => usePhone(S), drag: true, start: () => S.seated ? undefined : (E.bg(usePhone(S)), false), drop: i => dropPhone(S, i) });
  if (S.coat === 'on') {
    add('coat', S.coatFront, { pad: 0.01, tap: () => coatOff(S) });
    add('coatfold', S.coatFold, { side: 'L', drag: true, lazy: true, tap: () => coatOn(S), drop: i => atCounter(S, i) ? (E.bg(give(S, 'coat')), true) : false }).on = false;
  }
  if (S.bagObj) add('bag', S.bagObj, { first: 20, side: 'L', drag: true, lazy: true, tap: () => tapBag(S), drop: i => dropBag(S, i) });
  add('cloak', o.cloak, { reach: 2.4, first: -30, at: () => [CLOAK[0], 1.0, CLOAK[1]], r: 0.4, tap: () => counter(S) });
  add('door', o.door, { reach: 1.9, tap: () => E.bg(openDoor(S)) });
  add('signboard', o.signboard, { reach: 2.4, tap: () => E.inner(pick(['（今夜のメニュー。……3行に1行、読めない）', '（「鴨、秋のゆううつを添えて」……添えるのか）', '（字がきれいすぎて、読めない）'])) });
  add('bench', o.bench, { reach: 2, first: -10, tap: () => bench(S) });
  add('desk', o.desk, { reach: 2.2, first: -10, tap: () => E.inner(S.noticed ? '（小さな鈴がある。……押したら負けな気がする）' : '（帳面がひらいている。字が、とてもきれいだ）') });
  add('maitre', cast.maitre?.root, { reach: 2.4, first: -25, tap: () => { S.called = true; if (S.noticed && !S.led) doing(S, cast.maitre, 'nod', 1); } });
  add('guest', cast.guest?.root, { reach: 2.4, first: -25, tap: () => { if (!S.guestSitting && !cast.guest.load?.length) doing(S, cast.guest, 'react', 'glad'); } });
  add('chairMe', o.chairMe, { reach: 1.9, tap: () => useChair(S), swipe: () => useChair(S) });
  add('chairGuest', o.chairGuest, { reach: 1.7, first: -10, tap: () => S.guestSitting ? null : E.inner('（奥の席。店じゅうが、よく見える）') });
}
const bench = S => S.X.E.inner('（すわったら、二度と立てなさそうな長いすだ）');

// ---------------- スマホ：ポケットから出ている端をさわると、手に取る
async function usePhone(S) {
  const { E, UI, mem } = S.X; if (S.phoneOpen || S.over) return; S.phoneOpen = true; const was = mem.silent, sat = S.seated; play(S, 'cloth', { volume: 0.4 });
  if (S.seated) doing(S, S.X.cast.guest, 'react', 'glance');
  const back = [{ id: 'top', label: 'もどる', kind: 'sub' }], row = (id, a, b) => `<button data-id="${id}"><b>${a}</b><br>${b}</button>`;
  try {
    for (let page = 'top'; page && page !== 'close';) {
      const snd = mem.silent ? 'マナーモード' : '着信音：大';
      page = page === 'book' ? await UI.phone({ title: '予約', html: '<p><b>シェ・ドキドキ</b></p><p>今夜 19:00　2名さま</p><p>店に合う服装で、お越しください。</p>', buttons: back })
        : page === 'mail' ? await UI.phone({ title: 'ミナトさん', html: '<p>「今夜、たのしみにしています。くるみだけ苦手ですが、あとは何でも！」</p>', buttons: back })
        : page === 'sound' ? await UI.phone({ title: '音の設定', html: row('ringer', '着信音：大', mem.silent ? '' : 'いまは、これ') + row('manner', 'マナーモード', mem.silent ? 'いまは、これ' : ''), buttons: back })
        : await UI.phone({ title: 'スマホ', html: row('mail', 'ミナトさん', '「今夜、たのしみに…」') + row('book', 'メール：シェ・ドキドキ', 'ご予約の確認') + row('sound', '設定', snd), buttons: [{ id: 'close', label: 'しまう' }] });
      if (page === 'mail') mem.sawMsg = true;
      if (page === 'ringer' || page === 'manner') { mem.silent = page === 'manner'; if (mem.silent) play(S, 'phoneVibe', { volume: 0.5 }); page = 'sound'; }
    }
  } finally { S.phoneOpen = false; E.idle = 0; }
  if (sat && !S.over && mem.silent === was) { S.looks = (S.looks ?? 0) + 1; if (S.looks === 2) await E.miss('s.phone', { did: '席で、スマホを何度も見た' }); } // 1回だけ、または音を切るためなら、よし
}
function dropPhone(S, i) {
  const { E, cast } = S.X; if (!S.seated) return false; const n = ++S.touched;
  if (i.self || i.up || !onTable(i.p)) { S.pocket(); play(S, 'cloth', { volume: 0.4 }); return true; }
  S.X.rest.g.attach(S.phone); S.phone.position.set(i.p[0], 0.752, i.p[2]); S.phone.rotation.set(-PI / 2, 0, 0.1); S.phoneAt = 'table'; play(S, 'clothPut');
  E.bg(async () => { await E.wait(3.5); if (S.over || S.phoneAt !== 'table' || S.touched !== n || E.drag) return; doing(S, cast.guest, 'react', 'glance', { at: S.phone }); await E.miss('s.phone', { did: 'スマホを、机の上に出した' }); });
  return true;
}
const onTable = p => Math.abs(p[0]) < 0.6 && p[2] < -5.45 && p[2] > -6.55;

// ---------------- コートと荷物
async function coatOff(S) {
  const { E } = S.X; if (S.coat !== 'on' || S.sitting) return; S.coat = 'hand'; play(S, 'cloth');
  S.pocket(); S.coatFront.visible = false; S.coatFold.visible = true; E.get('coat').on = false; E.get('coatfold').on = true; if (E.me.z > 5) await E.inner('（……さむっ）');
}
function coatOn(S) { const { E } = S.X; if (S.coat !== 'hand' || S.sitting) return; S.coat = 'on'; S.pocket(); play(S, 'cloth'); S.coatFront.visible = true; S.coatFold.visible = false; E.get('coat').on = true; E.get('coatfold').on = false; }
const atCounter = (S, i) => S.inside && !i.self && (i.over === 'cloak' || S.X.E.dist(...CLOAK) < 1.7 && S.X.E.looking([CLOAK[0], 1.0, CLOAK[1]], 40));
async function counter(S) {
  if (S.giving || !S.inside || S.X.E.me.z < 0) return;
  if (S.coat === 'hand') return give(S, 'coat'); if (S.bag === 'big' && S.bagAt === 'body') return give(S, 'bag');
  return say(S, 'cloak', S.coat === 'on' ? 'コート、お預かりいたします' : pick(['たしかに、お預かりしております', '大切に、お預かりしております。話しかけたりは、いたしません']));
}
const hangCoat = (S, slot) => { S.X.mem.coatAt = 'cloak'; if (slot) { slot.add(S.coatHung); S.coatHung.position.set(0, 0, 0); S.coatHung.rotation.set(0, 0, 0); } if (S.X.rest.o) S.X.rest.o.myCoat = S.coatHung; };
const storeBag = (S, slot) => { S.bagAt = S.X.mem.bagAt = 'cloak'; if (slot) { slot.add(S.bagObj); S.bagObj.position.set(-0.35, -1.84, 0); S.bagObj.rotation.set(0, -PI / 2, 0); } else S.bagObj.removeFromParent(); };
async function give(S, what) {
  const { E, rest, cast } = S.X, slot = rest.o?.cloak?.slot, c = cast.cloak; if (S.giving) return; S.giving = true;
  try {
    play(S, 'cloth');
    if (what === 'coat') { S.coat = 'gone'; S.coatFold.removeFromParent(); for (const id of ['coat', 'coatfold']) E.get(id)?.remove(); }
    else { E.get('bag')?.remove(); rest.g.attach(S.bagObj); S.bagObj.position.set(CLOAK[0], 1.02, CLOAK[1] + 0.15); S.bagObj.rotation.set(0, -PI / 2, 0); S.bagAt = 'counter'; }
    E.bg(say(S, 'cloak', what === 'coat' ? 'お預かりいたします' : pick(['お預かりいたします。……ずっしり、と', 'お預かりいたします。……今夜は、お泊まりで？'])));
    await E.until(() => !S.clerk, 8); S.clerk = true; // 店の人の手は、ひとり分
    if (what === 'coat') { const t = c.takeCoat(S.coatHung, slot); E.bg(t); await Promise.race([t, E.wait(2.2)]); hangCoat(S, slot); } else { doing(S, c, 'bow', 0.5); await E.wait(0.9); storeBag(S, slot); }
    if (S.coat !== 'on' && S.coat !== 'hand' && !(S.bag === 'big' && S.bagAt !== 'cloak')) { if (!S.seated) E.good('d.coat'); await ticket(S); }
  } finally { S.giving = S.clerk = false; }
}
async function ticket(S) {
  const { E, rest, mem } = S.X; if (mem.ticket) return; const [n, t] = pick([[29, '肉の番号だ'], [48, '……4と8。覚えたつもり'], [7, '運がいい。かもしれない'], [33, '33人も、コートを着てきたのか']]); mem.ticket = n;
  const g = makeTicket(rest.g); g.position.set(CLOAK[0] - 0.14, 1.03, CLOAK[1] + 0.12); g.scale.setScalar(1.3); S.props.push(g); let got = false;
  const take = () => { if (got) return true; got = true; play(S, 'forkPut', { volume: 0.4 }); g.visible = false; E.get('ticket')?.remove(); E.bg(E.inner(`（番号札。${n}番。${t}）`)); return true; };
  S.ids.push('ticket'); E.thing('ticket', g, { first: 50, pad: 0.05, drag: true, tap: take, drop: i => i.self ? take() : false });
  await say(S, 'cloak', 'お帰りの時に、こちらを'); E.bg(async () => { if (!await E.until(() => got, 7)) take(); });
}
/** かばんをさわる。立っている間は、持ち直すだけ */
async function tapBag(S) {
  if (S.seated) return S.bagAt === 'lap' ? tuck(S) : lap(S);
  play(S, 'cloth', { volume: 0.4 }); if (S.bag === 'big') await S.X.E.inner(pick(['（何を、こんなに入れたんだっけ）', '（肩ひもが、ぎゅうと鳴った）']));
}
function tuck(S) { S.touched++; if (S.bag === 'big') return feet(S, [-0.55, 0, -5.1]); play(S, 'cloth'); S.X.rest.g.attach(S.bagObj); S.bagObj.position.set(0, 0.5, -4.99); S.bagObj.rotation.set(0.1, 0, 0); S.bagAt = 'back'; }
function feet(S, p) { S.touched++; S.X.rest.g.attach(S.bagObj); play(S, 'clothPut'); const x = p[0] < 0 ? Math.max(-0.75, Math.min(-0.42, p[0])) : Math.min(0.75, Math.max(0.42, p[0])); S.bagObj.position.set(x, 0, Math.max(-5.5, Math.min(-4.8, p[2]))); S.bagObj.rotation.set(0, 0.3, 0); S.bagAt = 'feet'; }
function lap(S) { S.touched++; play(S, 'cloth', { volume: 0.4 }); S.body.add(S.bagObj); S.bagObj.position.set(-0.04, 0.59, -0.185); S.bagObj.rotation.set(-0.3, 0, 0); S.bagAt = 'lap'; }
function dropBag(S, i) {
  const { E, cast } = S.X;
  if (!S.seated) { if (!atCounter(S, i)) return false; if (S.bag === 'big') { E.bg(give(S, 'bag')); return true; } E.bg(say(S, 'cloak', '小さなお荷物は、お席へどうぞ')); return false; }
  if (i.self) { S.bagAt === 'lap' ? tuck(S) : lap(S); return true; }
  if (i.over === 'chairMe') { tuck(S); return true; }
  if (i.up) return false; if (!onTable(i.p)) { feet(S, i.p); return true; }
  S.X.rest.g.attach(S.bagObj); S.bagObj.position.set(i.p[0], 0.745, i.p[2]); S.bagObj.rotation.set(0, 0.1, 0); S.bagAt = 'table'; play(S, 'clothPut'); const n = ++S.touched;
  E.bg(async () => { await E.wait(3.5); if (S.over || S.bagAt !== 'table' || S.touched !== n || E.drag) return; doing(S, cast.guest, 'react', 'glance', { at: S.bagObj }); await E.miss('s.bag', { did: S.bag === 'big' ? '大きなリュックを、机の上に置いた' : 'バッグを、机の上に置いた' }); });
  return true;
}

// ================================================================ 話す・体
async function talk(S, id) {
  const { E, cast } = S.X, g = cast.guest, m = cast.maitre, z = E.me.z, near = S.guestHere && gap([E.me.x, z], xz(g)) < 3.2, G1 = t => say(S, 'guest', t);
  if (id === 'dozo' && near) { if (S.guestSitting) return G1('ありがとう。もう、すわっています'); S.invited = true; if (S.led) S.offered = true; doing(S, g, 'nod', 1); return G1(pick(['ありがとうございます', 'では、お言葉にあまえて', '……なんだか、照れますね'])); }
  if (id === 'fufu' && z > 5) return E.inner('（息が、白い）');
  if (z > 4.9) {
    if (!near) return false;
    if (id === 'sumimasen') { doing(S, g, 'nod', 1); if (S.late && !S.sorry) { S.sorry = true; return G1('いえいえ。何ごともなくて、よかったです'); } return G1('はい、なんでしょう？'); }
    const r = { arigato: 'こちらこそ、おまねき、ありがとうございます', name: 'はい。……わたしは、お店の人ではないです', oishii: '……まだ、道です', kanpai: '気が、早いですね', kaikei: 'まだ、何も食べていません', nani: 'ドア、ですね', nigate: 'わたしも、くるみだけは……。あとは、何でも' }[id]; if (id === 'nigate') S.X.mem.sawMsg = true; return r ? G1(r) : false;
  }
  if (!S.led) { // 受付
    const was = S.noticed; if (id === 'dozo') return false; S.called = true;
    if (id === 'name') { if (S.named) return say(S, 'maitre', 'はい。たしかに、うかがいました'); S.named = true; E.good('d.name'); return true; }
    if (id === 'sumimasen' || id === 'onegai') { if (E.dist(...CLOAK) < 1.6 && (S.coat === 'on' || S.coat === 'hand')) { if (S.coat === 'on') await coatOff(S); return give(S, 'coat'); } return was && !S.named ? say(S, 'maitre', 'はい。うけたまわります') : true; }
    const r = { kaikei: '……まだ、いただく理由がございません', nani: '受付、でございます', oishii: '……空気が、でしょうか。おそれいります', arigato: 'とんでもないことでございます' }[id]; if (id === 'nigate') return allergy(S); return r ? say(S, 'maitre', r) : false;
  }
  if (S.asking && ['onegai', 'arigato', 'dozo'].includes(id)) { S.asking = 'yes'; return true; }
  if (id === 'arigato') { doing(S, m, 'nod', 1); return S.staffNear ? say(S, 'maitre', 'とんでもないことでございます') : near ? G1('こちらこそ') : true; }
  if (id === 'nigate') return S.waiterIn || E.dist(...xz(m)) < 4 ? allergy(S) : near ? G1('わたしも、くるみだけは……') : false;
  const r = near && { oishii: 'ええ、空気が、もうおいしいです', nani: '……わたしも、わかりません', kanpai: 'まだ、グラスがありません', sekihazusu: 'もう、ですか？' }[id]; return r ? G1(r) : false;
}
/** 「苦手な物があります」を店の人に言えた。早いほどよい。もう注文を待たなくてよい（mem.allergyTold） */
async function allergy(S) {
  const { E, mem } = S.X, k = S.waiterIn ? 'waiter' : 'maitre'; if (S.telling) return true; S.telling = true;
  try {
    if (!S.led) await E.until(() => S.noticed, 12);
    if (mem.allergyTold) return await say(S, k, 'くるみの事、たしかに、うけたまわっております');
    if (mem.sawMsg || !S.guestHere) await E.say(null, 'あなた', '連れが、くるみを食べられません'); else { mem.sawMsg = true; await say(S, 'guest', 'わたしが、くるみだけ、だめなんです'); }
    mem.allergyTold = true; E.good('o.allergy', S.led ? '席につく時に、くるみの事を伝えた' : '受付で、くるみの事を伝えた'); doing(S, S.X.cast[k], 'nod', 1); await say(S, k, 'くるみ、でございますね。厨房に、すぐ申し伝えます');
  } finally { S.telling = false; }
}
/** 机のそばでの手ぶり・おじぎは、席をすすめた事にする */
const offer = S => S.led && !S.guestSitting && S.X.E.dist(0, -5.6) < 3 && gap([S.X.E.me.x, S.X.E.me.z], xz(S.X.cast.guest)) < 3.4 && (S.offered = true);
async function act(S, id) {
  const { E, cast } = S.X;
  if (id === 'stand') { // いすのそばなら「すわる」
    if (S.sitting) return S.seated ? E.inner('（いま立つと、ただ立っただけの人になる）') : null;
    if (S.led && E.dist(0, -4.8) < 1.7) return useChair(S); if (E.me.z < 5 && E.near([-2.4, 0, 4.0], 1.6)) return bench(S);
    return E.inner(E.me.z > 5 ? '（ここは道だ）' : '（すわる所が、ない）');
  }
  if (id === 'hand') { if (S.inside && !S.led) S.called = true; else if (S.asking) S.asking = 'yes'; else if (offer(S)) doing(S, cast.guest, 'nod', 1); else if (E.me.z > 5 && S.guestHere) doing(S, cast.guest, 'gesture', 'here'); return; }
  if (id === 'bow') {
    if (S.asking) { S.asking = 'yes'; return; } offer(S);
    const d = [cast.guest, cast.maitre, cast.cloak].filter(d => d.root.visible && gap([E.me.x, E.me.z], xz(d)) < 3.2 && E.looking(d, 40)).sort((a, b) => E.dist(...xz(a)) - E.dist(...xz(b)))[0];
    if (d === cast.maitre) S.called = true; if (d) { await E.wait(0.4); doing(S, d, 'bow', 0.35); }
  }
}

// ================================================================ 1. 夜の道
async function street(S) {
  const { E, cast, mem } = S.X, g = cast.guest;
  if (S.late) E.bg(E.miss('d.early', { did: `予約の時刻に、${S.lateMin}分おくれて着いた` }));
  if (!S.guestHere) { // 早すぎた。まだだれもいない。時計が早めに進む
    E.rate = Math.max(0.3, (OPEN - S.arr) / 28); E.bg(E.inner(pick(['（……まだ、だれもいない）', '（早く着いてしまった。看板の字を、2回読んだ）'])));
    if (!await E.until(() => E.clock >= OPEN, 60)) E.clock = OPEN;
    const from = [[-3, 11.8], [3, 11.8], [0.4, 12.8]].sort((a, b) => E.looking([a[0], 1, a[1]], 50) - E.looking([b[0], 1, b[1]], 50))[0];
    g.root.position.set(from[0], 0, from[1]); g.root.visible = S.guestHere = true; E.rate = 0.1; await walk(S, g, [[from[0] * 0.6, 9.5], [0.95, 7.2]], 1.3);
  }
  await until(S, () => S.inside || E.dist(...xz(g)) < 3, [async () => { doing(S, g, 'gesture', 'here'); await say(S, 'guest', 'こんばんは。こちらです'); }], async () => { await walk(S, g, [[E.me.x + 0.5, Math.max(6.8, E.me.z - 1.7)]]); });
  E.bg(guestEnters(S));
  if (!S.inside) {
    await faceMe(S, g); doing(S, g, 'bow', 0.3);
    await say(S, 'guest', S.late ? (mem.calledLate ? 'こんばんは。お店の方から、聞きましたよ' : 'ああ、よかった。何かあったのかと……') : pick(['こんばんは。今夜は、おまねきありがとうございます', 'こんばんは。きのうから、おなかをすかせています', 'こんばんは。……くつ下を、3回はきかえました'])); S.greet = true;
    if (mem.sprays >= 3) { await E.wait(0.4); doing(S, g, 'react', 'sniff'); await E.wait(1.4); }
    E.bg(async () => { // ミナトさんは、自分のスマホの音を切って、しまう。だまって
      await E.wait(1.2); if (S.inside || S.guestIn) return; const p = makePhone(null); S.props.push(p); p.position.set(-0.2, 0.8, 0.2); g.root.add(p); doing(S, g, 'carry', p, 'right', { sec: 0.4 }); g.look = p;
      await E.wait(1.3); play(S, 'phoneVibe', { volume: 0.3 }); await E.wait(1.1); g.drop?.(p); p.removeFromParent(); g.look = null; });
  }
  await until(S, () => S.inside, [
    () => say(S, 'guest', S.doorOpen ? '中、あたたかそうですね' : pick(['すてきなドアですね。……重そうで', '中から、いいにおいがしますね'])),
    async () => { if (S.doorOpen) return say(S, 'guest', '行きましょうか'); E.bg(say(S, 'maitre', 'お待ちしておりました')); await openDoor(S, true); },
  ], async () => { S.invited = true; await E.until(() => S.guestIn && xz(g)[1] < 4.4, 14); await led(S, [[0, 6.2], [0, 3.4]]); }, 40);
}
async function openDoor(S, byStaff) {
  const { E } = S.X; if (S.doorBusy || S.doorOpen || !byStaff && E.me.z < 5) return; S.doorBusy = true;
  try {
    play(S, 'doorHeavy');
    if (E.clock < OPEN && !byStaff) { // まだ準備中
      const n = Math.round(RESERVE - E.clock); await slide(S, 'door', 0, 0.16, 0.5); E.bg(E.miss('d.early', { did: `予約の${n}分も前に、店のドアをあけた` }));
      await say(S, 'maitre', pick(['申しわけございません。ただいま、ろうそくに火をつけております', '申しわけございません。……まだ、パンが焼けておりません']), { look: false }); await slide(S, 'door', 0.16, 0, 0.6); return;
    }
    await slide(S, 'door', 0, 1, 1.1); S.doorOpen = 1; play(S, 'doorBell', { volume: 0.5 }); if (!S.late) E.good('d.early');
  } finally { S.doorBusy = false; }
}
/** ドアがあいたら：すすめられるか、こちらが待っていれば、先に入る。先に行かれたら、あとから入る */
async function guestEnters(S) {
  const { E, cast } = S.X, g = cast.guest; let still = 0, last = [0, 0], block = 0; await E.until(() => S.doorOpen);
  for (;;) {
    await E.wait(0.25); const me = [E.me.x, E.me.z]; still = gap(me, last) < 0.05 ? still + 0.25 : 0; last = me;
    if (S.inside) { await E.until(() => E.me.z < 3.9 || Math.abs(E.me.x) > 0.7, 6); break; }
    if (!S.invited && still < 2.4) continue;
    if (me[1] < 6.5 && Math.abs(me[0]) < 0.6) { // 入口のまん中に、ふさがって立っている
      block += 0.25; if (block === 3) { S.yielded = !S.invited; doing(S, g, 'gesture', 'please'); E.bg(say(S, 'guest', pick(['あ、いえいえ、どうぞどうぞ', 'いえ、そちらこそ、どうぞ']))); }
      if (block < 9) continue; S.yielded = false; await say(S, 'guest', 'では、失礼して……'); if (S.inside) continue;
      const x = [E.me.x < 0 ? -0.95 : 0.95, E.me.x < 0 ? 0.95 : -0.95].find(x => E.can(x, 6.6)); if (x) await E.goTo([x, 6.6], 0.9); if (S.inside) continue;
    }
    break;
  }
  S.guestIn = true; if (!S.inside) S.yielded = false; await walk(S, g, [[0.45, 6.2], [0.08, 5.3], [0.15, 4.2], [0.85, 3.3]], 1.6); S.guestInside = true;
}

// ================================================================ 2. 受付
async function foyer(S) {
  const { E, cast, mem } = S.X, m = cast.maitre; E.rate = 0.03;
  // 案内の人は、帳面を見ている。すぐには来ない
  m.look = new THREE.Vector3(-1.7, 1.0, 2.0); m.set({ bow: 0.1 }); E.bg(async () => { for (let i = 0; i < 4 && !S.noticed; i++) { play(S, i % 2 ? 'pen' : 'pageTurn', { volume: 0.5 }); await E.wait(2.4); } }); E.bg(guestCoat(S));
  await E.until(() => S.called || S.named, S.X.guide ? 14 : 7 + Math.random() * 4); await E.wait(0.3);
  S.noticed = true; m.set({ bow: 0 }); m.look = null; await faceMe(S, m); doing(S, m, 'bow', 0.35);
  if (!S.named) {
    await say(S, 'maitre', 'いらっしゃいませ'); const ask = ['……ご予約で、いらっしゃいますか', '……お名前を、うかがえますでしょうか'];
    for (let i = 0; i < 3 && !S.named; i++) if (!await E.until(() => S.named, 13) && ask[i]) await say(S, 'maitre', ask[i]);
    if (!S.named) { S.named = 'guest'; await say(S, 'guest', 'あの、7時に予約を、していただいているはずで……'); }
  } else await say(S, 'maitre', 'いらっしゃいませ');
  play(S, 'pageTurn'); await E.wait(0.6); await say(S, 'maitre', S.late && mem.calledLate ? 'お電話、ありがとうございました。2名さまですね' : '7時に、2名さま。お待ちしておりました');
  if (mem.sprays >= 3) { doing(S, m, 'react', mem.sprays >= 5 ? 'cough' : 'sniff'); await E.wait(1.6); }
  // 身じたくを待つ。急がせない
  const ready = () => (S.coat === 'gone' || S.coat === 'none') && !(S.bag === 'big' && S.bagAt === 'body') && !S.giving, busy = () => S.giving || S.coat === 'hand' || E.drag || S.phoneOpen || E.dist(...CLOAK) < 1.7;
  await E.until(() => ready() && S.guestReady, 18); for (let t = 0; !ready() && t < 30 && (busy() || t < 6 && E.idle < 2); t += 0.5) await E.wait(0.5);
  await E.until(() => S.guestReady, 15); await E.until(() => !S.tres && !S.phoneOpen, 25);
}
/** ミナトさんは、入ってすぐコートを脱ぎ、カウンターに預ける */
async function guestCoat(S) {
  const { E, cast, rest } = S.X, g = cast.guest, c = cast.cloak, slot = rest.o?.cloak?.slot; await E.until(() => S.guestInside, 30); await E.wait(0.2);
  const f = makeCoatFold(null, 0x4d6b8a, 0x35506b), h = makeCoatHung(0x4d6b8a, 0x35506b); S.props.push(f); f.position.set(0, 0.95, 0.3); g.root.add(f); play(S, 'cloth', { volume: 0.5 }); doing(S, g, 'carry', f, 'both', { r: 0.15 }); await E.wait(0.6);
  await walk(S, g, [[1.62, 2.75]], 1.5); await g.face(...CLERK); await E.until(() => !S.clerk, 10); S.clerk = true; E.bg(say(S, 'guest', 'お願いします', { look: false })); await E.wait(0.5); g.drop?.(f); f.removeFromParent();
  const t = c.takeCoat(h, slot); E.bg(t); await Promise.race([t, E.wait(2.2)]); if (slot) { slot.add(h); h.position.set(0, 0, 0.2); h.rotation.set(0, 0, 0); if (rest.o) rest.o.guestCoat = h; } S.clerk = false;
  await walk(S, g, [[0.95, 1.65]], 1.5); await faceMe(S, g); S.guestReady = true;
}

// ================================================================ 3. 食堂を歩く
async function lead(S) {
  const { E, cast } = S.X, m = cast.maitre, g = cast.guest; E.arm('d.follow');
  await faceMe(S, m); S.led = true; E.good('d.wait'); E.bg(say(S, 'maitre', pick(['お席へ、ご案内いたします', 'どうぞ、こちらへ']))); doing(S, m, 'gesture', 'please', [0, 1, -1]); await E.wait(0.4); play(S, 'curtain'); E.bg(slide(S, 'curtain', 0.55, 1, 0.9)); await E.wait(0.5);
  // ついて来ない時は、ふり返って待つ
  const lost = (d, far) => { const z = xz(d)[1]; return z > -3.7 ? E.me.z > z + far : E.dist(0, -5.4) > 4; }, holdM = () => lost(m, 3.5), holdG = () => lost(g, 3.2); let w = 0;
  S.offs.push(E.every(0.5, async () => {
    if (S.leadDone) return; if (!holdM()) { w = 0; return; } w += 0.5; if (w === 1.5) { m.look = null; await faceMe(S, m); doing(S, m, 'gesture', 'here'); if (holdG()) doing(S, g, 'face', E.me.x, E.me.z); }
    if (w === 12) await say(S, 'maitre', 'こちらでございます'); if (w === 24) await say(S, 'guest', 'あっち、みたいですよ');
    if (w >= 36) { if (E.me.z > 0.9) await led(S, [[0, 1.0]]); E.mode('still'); while (!S.leadDone) { await E.wait(0.1); const z = Math.max(-3.4, xz(g)[1] + 1.5); if (z < E.me.z - 0.05) await E.goTo([0, z], (E.me.z - z) / 1.1); } E.mode('walk'); }
  }));
  const A = walk(S, m, [[-1.0, 1.05], [-0.1, 0.55], [0, -1.0], [0.1, -3.4], [1.2, -4.35], [1.3, -5.6], [1.25, -7.4], [0.5, -7.95]], 1.45, holdM);
  const B = (async () => {
    await E.wait(1.6); E.bg(async () => { await E.wait(3.5); if (Math.random() < 0.75) await say(S, 'guest', pick(['（小声）……じゅうたんが、ふかふかです', '（小声）……天井が、遠いですね', '（小声）……おなかが鳴ったら、せきでごまかします', '（小声）……肖像画と、目が合いました']), { look: false }); });
    await walk(S, g, [[0.15, 0.55], [0, -1.0], [0.1, -3.2], [1.0, -4.4], [1.15, -5.8], [0.92, -6.7]], 1.45, holdG);
  })(); E.bg(A); E.bg(B); await Promise.all([A, B]); S.leadDone = true;
  E.good('d.guest'); if (!S.passed) E.good('d.follow'); // 追いこした時は、何も言わない（加点だけの要所）
}

// ================================================================ 4. 席につく
async function seat(S) {
  const { E, cast, rest } = S.X, m = cast.maitre, g = cast.guest;
  await until(S, () => S.sitting || E.dist(0, -5.4) < 2.6, [async () => { doing(S, m, 'gesture', 'here'); await say(S, 'maitre', 'こちらのお席でございます'); }, () => say(S, 'guest', 'ここですよ。早く早く')], () => led(S, [[0, -3.4]]), 18);
  for (const id of ['s.pull', 's.first', 's.side']) E.arm(id);
  // ミナトさんのいす
  const guestChair = k => rest.set?.('chairGuest', k);
  await m.pullChair('guest', guestChair); await E.until(() => !E.busy, 30); S.guestSitting = true; const down = g.sit(); E.bg(down); E.bg(async () => { await E.wait(1.0); await m.pushChair('guest', guestChair); }); await down; guestChair(0); E.bg(guestBag(S));
  await E.wait(0.4);
  if (!S.sitting) { // 次は、自分のいす
    await E.wait(0.6); const q = E.me.x < 0 || E.me.z > -3.9 ? 1 : -1; await walk(S, m, [[0.7 * q, -7.9], [1.3 * q, -7.2], [1.32 * q, -4.9], [0.7 * q, -4.1], [0.05, -4.05]], 1.9); S.staffNear = true; // こちらのいない側から回る
    if (!S.sitting && S.pulled < 0.5 && !S.pulling) {
      S.pulling = true; if (E.dist(0, -4.1) < 0.6) E.bg(E.goTo([E.me.x < 0 ? -0.85 : 0.85, -4.2], 0.8)); await m.pullChair('me', k => { rest.set?.('chairMe', k); S.pulled = k; }); S.pulled = 1; S.pulling = false; E.good('s.pull');
    }
    if (!S.sitting) {
      doing(S, m, 'gesture', 'please', [-0.9, 1, -4.8]); E.bg(say(S, 'maitre', 'どうぞ', { look: false }));
      await until(S, () => S.sitting, [() => say(S, 'guest', pick(['いすが、待っていますよ', 'どうぞ、どうぞ'])), () => say(S, 'maitre', 'どうぞ、おかけくださいませ')], async () => { if (S.sitting) return; await led(S, [[-0.9, -4.2], [-0.8, -4.8]]); await sit(S, -1); }, 25);
    }
  }
  await E.until(() => S.seated, 15);
}
/** いすをさわった：引く → すわる */
async function useChair(S) {
  const { E, cast, rest } = S.X, x = E.me.x, z = E.me.z; if (S.sitting || S.pulling || !S.led) return;
  if (z < -5.75) return E.inner('（ここからでは、手がとどくだけだ）');
  if (S.pulled < 0.5) {
    S.pulling = true; try { play(S, 'chairPull'); E.arm('s.pull'); E.bg(E.miss('s.pull', { did: '店の人を待たずに、自分でいすを引いた' })); await slide(S, 'chairMe', 0, 1, 0.55); S.pulled = 1; } finally { S.pulling = false; }
    doing(S, cast.maitre, 'react', 'glance', { at: [x, 1.4, z] }); return;
  }
  if (Math.abs(x) < 0.3 && z > -4.4) return E.inner('（背もたれが、目の前にある。……またぐ？　いや）');
  await sit(S, x < 0 ? -1 : 1);
}
async function sit(S, side) {
  const { E, cast, UI, rest } = S.X, g = cast.guest, m = cast.maitre, me = E.me; if (S.sitting) return; S.sitting = true; E.mode('still');
  // すわる順は国で逆。席をすすめず、待ちもせずに、先にすわった時だけミス
  if (S.guestSitting) E.good('s.first'); else if (S.offered || S.nearT && S.t - S.nearT >= 4) E.good('s.first', '席をすすめてから、すわった'); else { E.bg(E.miss('s.first', { did: '席をすすめずに、先にすわった' })); doing(S, g, 'react', 'surprise'); }
  if (S.leap) await GAG.leap(S.X); else if (side < 0) E.good('s.side'); else E.bg(E.miss('s.side', { did: 'いすの右側から入った' }));
  if (!S.leap) { await Promise.all([E.goTo([side * 0.52, -4.98], 0.55), E.turn(0, -0.25, 0.55)]); await E.goTo([0, -5.0], 0.4); } play(S, 'cloth');
  S.self.st.visible = false; S.self.si.visible = true; S.self.up.position.set(0, -0.36, 0.03); if (S.coatFront) S.coatFront.position.set(0, -0.36, 0.03); if (S.coatFold) S.coatFold.position.set(-0.05, 0.64, -0.2); for (const id of ['coat', 'coatfold']) { const t = E.get(id); if (t) t.on = false; }
  E.mode('sit'); const push = k => { rest.set?.('chairMe', k); me.z = EYE[1] + k * 0.24; };
  if (S.staffNear) { const t = m.pushChair('me', push); E.bg(t); await Promise.race([t, E.wait(4)]); } else { play(S, 'chairPull', { volume: 0.6 }); await E.tween(0.7, k => push(1 - k)); }
  push(0); Object.assign(me, { x: EYE[0], z: EYE[1] }); S.pulled = 0; S.seated = true; S.tableThings?.().forEach(k => { E.get(k).on = true; }); UI?.setAct?.('stand', { label: '立つ', icon: 'stand' });
  const c = E.get('chairMe'); if (c) c.tap = c.swipe = null; S.pocket(); if (S.bagObj && S.bagAt === 'body') { lap(S); E.arm('s.bag'); } E.arm('s.phone'); await E.turn(0, -0.52, 0.8);
}

// ================================================================ 5. 荷物を落ち着ける
/** ミナトさんは、小さなかばんを背中のうしろに入れる */
async function guestBag(S) {
  const { E, rest } = S.X; if (!await E.until(() => S.seated, 120)) return; await E.wait(1.8); if (S.over) return;
  const b = makeBag(rest.g, false, 0x4a5f8a, 0x384a70), P = [[0.3, 0.62, -6.62], [0.36, 0.88, -6.62], [0.4, 0.82, -6.95], [0.14, 0.62, -7.1]]; S.props.push(b); b.rotation.y = PI; play(S, 'cloth', { volume: 0.4 });
  for (let i = 1; i < P.length; i++) await E.tween(0.55, k => b.position.set(...P[i].map((v, n) => P[i - 1][n] + (v - P[i - 1][n]) * k)));
}
async function settle(S) {
  const { E, cast, mem } = S.X, m = cast.maitre, g = cast.guest, held = () => E.drag || S.phoneOpen;
  if (!S.staffNear) { await m.go(1.05, -4.7, 1.2); await faceMe(S, m); S.staffNear = true; }
  if (S.coat === 'on' || S.coat === 'hand' || S.bag === 'big' && S.bagAt !== 'cloak') await takeAtTable(S);
  doing(S, m, 'bow', 0.3); await say(S, 'maitre', 'どうぞ、ごゆっくり'); S.staffNear = false; E.bg(async () => { await m.go(0.1, -3.2, 1.1); await walk(S, m, [[0, -0.9], [-0.15, 0.7], [-1.0, 1.05], DESK], 1.1); });
  // 自由な時間。かばんもスマホも、好きな所へ
  for (let t = 0; t < 45; t += 0.5) { await E.wait(0.5); if (held()) continue; if (S.X.guide?.asked('phone') && S.X.guide.idle() || (S.bagAt === 'lap' ? t > 20 && E.idle > 6 : t > 12 && E.idle > 3.5)) break; }
  await E.until(() => !held(), 30);
  if (S.bagAt === 'lap') { // ひざの上のまま。店の人が、さりげなく
    await waiterCome(S); S.asking = 'ask'; await say(S, 'waiter', 'お荷物、おそばに置きましょうか'); await E.until(() => S.asking === 'yes' || S.bagAt !== 'lap', 7); await E.until(() => !held(), 15); if (S.bagAt === 'lap') feet(S, [-0.5, 0, -5.05]); S.asking = null;
  }
  await E.wait(S.bagAt === 'table' || S.phoneAt === 'table' ? 3.7 : 0.5); await E.until(() => !held() && !E.busy, 30);
  if (S.bagAt === 'table' || S.phoneAt === 'table') { // これでは、お皿が置けない
    await waiterCome(S); await say(S, 'waiter', S.bagAt === 'table' ? (S.bag === 'big' ? '失礼いたします。こちらのお客様は……お足もとへ、ご案内しますね' : 'お料理のために、場所をあけますね') : 'お皿がまいります。少し、失礼いたします'); await E.until(() => !held(), 15);
    if (S.bagAt === 'table') feet(S, [-0.5, 0, -5.05]); if (S.phoneAt === 'table') { S.pocket(); play(S, 'cloth'); }
  }
  if (mem.silent) E.good('d.silent', S.quietIn ? undefined : '席につくまでに、スマホの音を切った'); // いつ切るかは、人でちがう。鳴る前なら、よし
  if (E.armed.has('s.bag')) E.good('s.bag'); E.good('s.phone', null, { quiet: true }); mem.bagAt = S.bagObj ? S.bagAt : null; mem.phoneAt = S.phoneAt; mem.seated = true;
  if (S.waiterIn) E.bg(waiterGo(S)); await say(S, 'guest', pick(['……いいお店ですね。いすが、わたしより上品です', 'ここ、お店の中が、よく見えます。……みんな、おいしそうです', 'フォークが、いっぱい。……2人で、がんばりましょう']));
  await E.until(() => !S.waiterIn, 8); await E.wait(0.5);
}
/** コートや大きな荷物を席まで持ってきた時。店の人が、机のそばで預かる */
async function takeAtTable(S) {
  const { E, cast, mem, rest } = S.X, m = cast.maitre, coat = S.coat === 'on' || S.coat === 'hand', bag = S.bag === 'big' && S.bagAt !== 'cloak', slot = rest.o?.cloak?.slot;
  if (E.armed.has('d.coat') && !E.has('d.coat')) await E.miss('d.coat', { did: coat && bag ? 'コートと大きな荷物を、席まで持ちこんだ' : coat ? 'コートを、席まで持ちこんだ' : '大きな荷物を、席まで持ちこんだ' });
  doing(S, m, 'react', 'glance'); await E.wait(0.8); await say(S, 'maitre', coat && bag ? '……コートと、そちらの大きなお荷物も、お預かりいたしますね' : coat ? '……コート、お預かりいたしますね' : '……そちらの大きなお荷物、お預かりいたしますね'); await E.until(() => !E.drag, 15); play(S, 'cloth');
  if (coat) { S.coat = 'gone'; S.coatFront.visible = S.coatFold.visible = false; hangCoat(S, slot); } if (bag) { E.get('bag')?.remove(); storeBag(S, slot); }
  mem.ticket ??= 29; await E.inner(`（番号札をもらった。${mem.ticket}番）`);
}
async function waiterCome(S) {
  const { E, cast, rest } = S.X, w = cast.waiter; if (S.waiterIn) return; S.waiterIn = true; w.root.position.set(-6.7, 0, -7); w.root.visible = true; E.bg(slide(S, 'kitchen', 0, 1, 0.4));
  await walk(S, w, [[-5.3, -7], [-1.9, -6.85], [-1.1, -6.1], [-0.93, -5.6]], 1.4); rest.set?.('kitchen', 0); await faceMe(S, w);
}
async function waiterGo(S) { const w = S.X.cast.waiter; await walk(S, w, [[-1.1, -6.2], [-1.9, -6.85], [-5.3, -7]], 1.5); await slide(S, 'kitchen', 0, 1, 0.3); await walk(S, w, [[-6.7, -7]], 1.5); w.root.visible = false; S.X.rest.set?.('kitchen', 0); S.waiterIn = false; }

// ================================================================ 試験
async function bot(X, mode) {
  const { E, cast } = X, S = s; if (!S || mode === 'idle') return; // idle：まわりの人が進めてくれるはず
  const at = async (path, sp = 1.5) => { for (const p of path) { if (E.dead || S.over) return; await E.until(() => !E.busy); await E.goTo(p, Math.max(0.05, E.dist(...p) / sp)); } }, press = async id => { await E.wait(0.6); document.querySelector(`#hb-phone [data-id="${id}"]`)?.click(); };
  if (mode === 'ok') {
    E.doTap('phone'); for (const id of ['sound', 'manner', 'top', 'close']) await press(id);
    await at([[0.3, 9]]); await E.until(() => S.guestHere && E.clock >= OPEN, 90); await E.face(cast.guest, 0.5); await E.wait(5); await at([[-0.8, 6.9]]); await E.face(cast.guest, 0.5); await E.wait(2); await E.turn(-0.35, -0.05); E.doTap('door'); await E.until(() => S.doorOpen, 6); E.doTalk('dozo'); await E.until(() => S.guestInside, 25);
    await at([[0, 6.2], [0, 3.2]]); E.doTalk('name'); await E.wait(2); await at([[1.2, 2.0]]); await E.face([CLOAK[0], 1, CLOAK[1]], 0.4);
    if (S.coat === 'on') { E.doTap('coat'); await E.wait(1); await E.doDrag('coatfold', { over: 'cloak' }); } if (S.bag === 'big') { await E.until(() => !S.giving, 20); await E.doDrag('bag', { over: 'cloak' }); }
    await E.wait(2); await at([[0.2, 2.4]]); await E.face(cast.maitre, 0.5); await E.until(() => S.led, 90); await E.wait(1.5); await E.turn(0, -0.05); await E.until(() => xz(cast.guest)[1] < -0.9, 30);
    while (!S.leadDone && !S.over) { await E.wait(0.2); const z = Math.max(-3.4, xz(cast.guest)[1] + 1.4); if (z < E.me.z - 0.1) await E.goTo([0, z], 0.3); }
    await at([[-0.5, -3.7], [-0.9, -4.2]]); await E.face([0, 1.1, -6.6], 0.6); await E.until(() => S.staffNear && S.pulled > 0.9 && !S.pulling, 60); await at([[-0.8, -4.8]]); await E.face([0, 0.9, -4.4], 0.4); await E.wait(1); E.doTap('chairMe'); await E.until(() => S.seated, 10); await E.wait(3); if (S.bagAt === 'lap') await E.doDrag('bag', { self: 1 }); return;
  }
  // わざと全部まちがえる
  await at([[0, 6.2]]); await E.wait(1); for (let i = 0; i < 40 && !S.doorOpen; i++) { E.doTap('door'); await E.wait(2); } await at([[0, 4.0], [0, 0.4]], 2.2); E.warp(0, -0.6); await E.wait(0.5); await E.until(() => !E.busy && !S.tres, 60);
  await E.until(() => S.led, 150); await at([[0, 0], [0, -3.6], [0.85, -4.3]], 2.6); await E.until(() => E.armed.has('s.first') || S.leadDone, 60); await at([[0.8, -4.6]]);
  for (let i = 0; i < 20 && !S.sitting; i++) { E.doTap('chairMe'); await E.wait(0.9); } await E.until(() => S.seated, 15); await E.wait(0.6);
  if (S.bagObj && S.bagAt === 'lap') await E.doDrag('bag', { p: [-0.2, 0.74, -5.8] }); await E.wait(4.5); await E.doDrag('phone', { p: [0.25, 0.74, -5.75] });
}
