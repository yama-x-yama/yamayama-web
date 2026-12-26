// 本番モード：デザートから、店を出て、ミナトさんを見送るまで。要所 e.napkin e.pay e.show e.stand e.coat e.thanks
// 流れ：くずを払う → デザートとコーヒー →（会計は、席でも、そっと席を外して受付でもよい）→ 立つ → 入口 → 夜の道
import { GAG, act as play1 } from './gags.js';
import { THREE, G, part, group, bake } from '../toon.js';
import { S, view, cam, shake } from '../core.js';
import { C, full } from '../stage.js';
import * as T from './table.js';
import { front } from './guide.js';
import { H, holding, touchEat, restMoves } from './hands.js';

const PI = Math.PI, TY = 0.74, SEAT = [0, -5.27], UP = [0, -5.19];
const WAIT = [-3.3, -6.7], SIDE = [-0.98, -6.1], KITCHEN = [-5.3, -7]; // 給仕の待つ所、机の横、厨房
const pick = l => l[Math.random() * l.length | 0], chance = p => Math.random() < p;
let X, E, D, UI, snd, rest, cast, mem, Z = {};

// ================================================================ 小さな道具
const ply = (n, o) => snd?.play?.(n, o);
const st = id => E.log?.get?.(id)?.state ?? null;
const pos = d => d.root.position;
const guest = t => E.say(cast.guest, 'ミナトさん', t);
const waiter = t => E.say(cast.waiter, '給仕の人', t);
const maitre = t => E.say(cast.maitre, '案内の人', t);
const clerk = t => E.say(cast.cloak, 'クロークの人', t);
const near = (d, m) => d.root.visible && E.dist(pos(d).x, pos(d).z) < m;
const seated = () => E.me.mode === 'sit';
/** 人の動き。失敗しても、終わらなくても、場面は止まらない */
const mv = (d, k, ...a) => E.bg(Promise.resolve(d[k]?.(...a)));
const lim = (p, sec) => Promise.race([p, E.wait(sec)]);
async function go(d, x, z, speed = 1.3) { const p = pos(d), len = Math.hypot(p.x - x, p.z - z); await lim(mv(d, d.go ? 'go' : 'walk', ...(d.go ? [x, z, speed] : [[[x, z]], speed])), len / speed * 1.6 + 3); if (Math.hypot(p.x - x, p.z - z) > 0.5) p.set(x, p.y, z); }
async function walk(d, path, speed = 1.25) { let len = 0, a = [pos(d).x, pos(d).z]; for (const q of path) { len += Math.hypot(q[0] - a[0], q[1] - a[1]); a = q; } await lim(mv(d, 'walk', path, speed), len / speed * 1.3 + 4); const p = pos(d); if (Math.hypot(p.x - a[0], p.z - a[1]) > 0.5) p.set(a[0], 0, a[1]); }
const face = (d, x, z) => mv(d, 'face', x, z), toMe = d => face(d, E.me.x, E.me.z);
/** cond になるまで待つ。45秒なにもしなければ、人がひとこと（2回目からは28秒）。それでも動かなければ false（場面のほうで、自然に進める） */
async function until(cond, ...nudge) { return within(Infinity, cond, ...nudge); }
/** さわり続けていても、max 秒ごとに次へ進む */
async function within(max, cond, ...nudge) {
  for (const [i, n] of [...nudge, null].entries()) { E.idle = 0; await E.until(() => cond() || E.idle > (i ? 28 : 45), max); if (cond()) return true; if (n) await n(); }
  return false;
}
async function hush(sec = 1.2) { snd?.chatter?.(0.08); await E.wait(sec); snd?.chatter?.(0.6); }
const napkin = () => D.napkin.state;
/** 目の前に物が置かれたら、しぜんに目が落ちる（自分で見回している時は、じゃましない） */
const glance = () => { if (seated() && !E.drag && E.idle > 0.8 && E.me.pitch > -0.4 && Math.abs(E.me.yaw - E.me.base) < 0.5) E.bg(E.turn(E.me.yaw, -0.46, 0.8)); };
/** コートをあずけてあるか */
const deposited = () => mem.coat !== false && !['keep', 'kept', 'worn', 'none', 'seat', 'self', 'chair', 'me'].includes(mem.coatAt ?? mem.coat);
/** 物をまとめて1つ置く（原点は底） */
const place = (o, p) => { Z.g.add(o); o.position.set(...p); return o; };
/** 人の手もとと机の間で動かす */
async function pass(d, o, to, sec = 0.6, back = false) { const h = [pos(d).x * 0.7 + to[0] * 0.3, to[1] + 0.22, pos(d).z * 0.7 + to[2] * 0.3]; o.visible = true; await E.tween(sec, k => { const q = back ? 1 - k : k; o.position.set(h[0] + (to[0] - h[0]) * q, h[1] + (to[1] - h[1]) * q, h[2] + (to[2] - h[2]) * q); }); if (back) o.visible = false; }

// ================================================================ 給仕を呼ぶ
/** 給仕の仕事は、1つずつ順番に */
function job(fn) { const p = (Z.queue ?? Promise.resolve()).catch(() => {}).then(async () => { Z.staff = 'busy'; try { return await fn(); } finally { Z.staff = 'away'; } }); Z.queue = p; return E.bg(p); }
async function leave() { cast.waiter.look = null; await go(cast.waiter, ...WAIT); face(cast.waiter, 0, -6); }
/** 手をあげた・目が合った → 席へ来て、用を聞く */
function called() {
  if (Z.staff !== 'away' || Z.billing || Z.asking) return; mv(cast.waiter, 'nod', 1);
  job(async () => {
    await go(cast.waiter, ...SIDE, 1.45); toMe(cast.waiter); if (Z.gone) return leave(); Z.ask = null; Z.asking = true; Z.near = true;
    await waiter(pick(['お呼びでしょうか', 'はい。いかがなさいましたか'])); await E.until(() => Z.ask, 7); Z.asking = false;
    if (!Z.ask && Z.ate && !Z.paid) { await waiter('……お会計で、よろしいでしょうか'); Z.ask = 'bill'; }
    if (Z.ask === 'bill' && !Z.paid && !Z.billing) { E.good('e.pay'); await waiter('かしこまりました'); Z.near = false; await bring(); return; }
    if (!Z.ask) await waiter('ごゆっくり、どうぞ'); Z.near = false; await leave();
  });
}
/** 会計を待つ間に、ひとつだけ考える */
const muse = () => { if (Z.mused) return; Z.mused = true; E.bg((async () => { await E.wait(1.2); if (!Z.laid) await E.inner(fresh(WAITING)); })()); };
/** 給仕が皿を下げている間なら、ソムリエが持ってくる */
const order = () => { if (!Z.clearing || Z.paid || Z.billing) return job(async () => { if (!Z.paid && !Z.billing) await bring(); }); Z.billing = true; muse(); return E.bg(pay(false, cast.somm).then(() => off(cast.somm))); };
const off = async d => { if (d === cast.waiter) return leave(); d.look = null; await go(d, -5.0, -7.9, 1.4); face(d, 0, -7); };
/** 会計の二つ折りを、席へ持ってくる */
async function bring() { Z.billing = true; muse(); await go(cast.waiter, ...WAIT, 1.6); await E.wait(0.2); await pay(false); await leave(); }

// ================================================================ 会計
const ZERO = ['（……思ったより、ゼロが多い）', '（……ゼロが、なかよく手をつないでいる）', '（……電話番号、かな？）', '（……まばたきをしたら、ゼロが減るかも。……減らない）', '（……今月は、もやしと仲よくしよう）', '（……ゼロが、スープ皿に見えてきた）', '（下から3けたずつ、深呼吸しよう。……深呼吸が、たりない）', '（読める。……読めるけど、読みたくない）'];
/** 待つ間の、心の声 */
const WAITING = ['（……来るまでに、金額を予想してみる。……やめておこう）', '（前菜から順に、心の中でたし算をした。……スープで、まいごになった）', '（ひざの上で、財布が、せすじをのばした）', '（なにげない顔をしよう。……なにげない顔って、どれだ）'], AWAY = ['（……カードが、旅に出た。いい子で、帰ってこい）', '（お店の人の背中が、何も教えてくれない）', '（この待ち時間は、合格発表に、にている）', '（通らなかったら、皿を洗おう。……いや、割る。ぜったい割る）', '（ミナトさんが、こちらを見て、ほほえんだ。……今は、見ないでほしい）'];
/** 金額が、外にもれた */
async function leak(did, line) {
  if (Z.leak) return; Z.leak = did; await E.miss('e.show', { did }); E.bg(hush(1.6));
  if (Z.desk) { await maitre('お、お客様。……お声が、ひびきます'); return; }
  mv(cast.guest, 'react', 'surprise'); await E.wait(0.5); await guest(line);
}
async function openBill() { if (Z.open || Z.took) return; Z.open = true; ply('pageTurn'); E.bg(Z.fold.open(0.4)); if (!Z.peek) { Z.peek = true; await E.wait(0.8); await E.inner(pick(ZERO)); } }
async function closeBill() { if (!Z.open) return; Z.open = false; ply('clothPut'); E.bg(Z.fold.close(0.3)); await E.wait(0.32); }
/** 二つ折りとカードが来てから、カードがもどってくるまで。desk＝受付台で払う */
async function pay(desk, by = cast.waiter) {
  Z.billing = true; Z.desk = desk; E.arm('e.show'); const who = desk ? cast.maitre : by, tell = desk ? maitre : by === cast.somm ? t => E.say(by, 'ソムリエ', t) : waiter, y = desk ? Z.deskY : TY + 0.002;
  const B = desk ? [-1.3, y, 1.9] : [0, y, -5.82], K = desk ? [-1.34, y, 1.71] : [0.2, y, -5.8], hand = desk ? { plane: y } : {}, turn = desk ? PI / 2 : 0;
  const f = Z.fold = T.billFolder(), c = Z.card = T.card(0x2f6f78); Z.open = Z.cardIn = Z.peek = Z.took = Z.back = Z.pocket = false; Z.leak = null; Z.seen = Z.touch = 0;
  if (desk) { place(f, B); f.rotation.y = turn; await pass(who, f, B); } else { if (by === cast.somm) { await go(who, -2.2, -6.7, 1.7); await E.until(() => !Z.clearing || Z.cleared, 8); } await lim(mv(who, 'serve', f, B, 'left', { speed: 1.6 }), 14); place(f, B); f.rotation.set(0, 0, 0); f.visible = true; }
  ply('clothPut'); if (!desk) glance(); await tell(desk ? 'こちらでございます' : pick(['お待たせいたしました', 'こちらでございます'])); Z.laid = true; if (!desk) E.bg(off(who));
  place(c, K); c.rotation.y = 0; ply('cloth', { volume: 0.5 });
  const t = E.thing('x.bill', f, { drag: true, reach: 2.4, ...hand,
    tap: async () => { if (Z.took) return; if (!Z.open) return openBill(); if (Z.cardIn || ++Z.seen > 2) return closeBill(); await E.inner(pick(['（……合っている。だまって、うなずく）', '（……何回見ても、同じ数字だ）', '（お水は、ただだった。やさしい）'])); },
    swipe: async () => { if (Z.took) return; if (!Z.open) return openBill(); await E.say(null, 'あなた', 'いち、じゅう、ひゃく、せん、まん……'); await leak('会計のゼロを指でなぞって、声に出して数えた', '……あの。わたし、デザート、返しましょうか'); },
    drop: async i => {
      if (i.self) { E.bg(openBill()); return; } // 胸もとで、そっと開く
      if (!desk && i.p[2] < -6.2 && Math.abs(i.p[0]) < 0.5) { if (Z.open) await leak('ミナトさんに、金額を見せてしまった', '……！　わたし、そんなに食べましたか'); else await guest('……わたしが開けたら、たぶん、気が遠くなります'); } else if (i.up) await E.inner('（……会計を、高くかかげてしまった。優勝カップではない）');
    } });
  if (!desk && !Z.offered) E.bg(offer());
  const pocket = Z.pocketFn = () => { if (!Z.back || Z.pocket) return; Z.pocket = true; k.remove(); c.visible = false; ply('cloth'); };
  const insert = () => { if (Z.cardIn) return; E.bg(openBill()); Z.cardIn = true; k.on = false; f.slot.add(c); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); ply('clothPut'); };
  const k = E.thing('x.card', c, { drag: true, first: 30, reach: 2.4, ...hand,
    tap: async () => { if (Z.back) return pocket(); if (Z.open && ++Z.touch > 2) return insert(); await E.inner(pick(['（カードは、ある。……三回たしかめた。三回とも、あった）', '（たのむぞ、カード。今日だけは、止まらないでくれ）'])); },
    drop: async i => {
      if (Z.back) { if (i.self || i.out) { pocket(); return true; } return; }
      if (i.over === 'x.bill' || !i.self && !i.up && Math.hypot(i.p[0] - f.position.x, i.p[2] - f.position.z) < 0.16) { insert(); return true; }
      if (i.up) { Z.sword = true; E.bg(hush(1)); await E.inner('（……カードを、天にかかげてしまった。伝説の剣みたいに）'); } else if (!desk && !i.self && i.p[2] < -6.2) await guest('わ、わたしに？　……いえ、いただけません');
    } });
  if (!await within(70, () => Z.cardIn, () => desk ? maitre('……お支払いは、カードで、よろしいでしょうか') : guest(pick(['……だいじょうぶ、ですか？　息、していますか', '……数字って、見つめても変わらないんですよね'])), () => tell('お手もとのカードを、こちらに、おはさみください'))) { await tell('……カードを、おあずかりいたしますね'); insert(); }
  await E.until(() => !Z.open, 6); await closeBill(); if (!desk) { await go(who, ...SIDE, 1.45); toMe(who); } await tell('おあずかりいたします');
  Z.took = true; t.on = false; if (!Z.leak) E.good('e.show'); if (desk) await pass(who, f, B, 0.6, true); else { await lim(mv(who, 'clear', [f], 'left'), 6); }
  if (Z.split) await tell('……では、お二つに、わけてまいります'); E.bg((async () => { await E.wait(desk ? 0.4 : 1.6); if (!Z.back) await E.inner(fresh(AWAY)); })()); if (!desk) { await go(who, ...WAIT, 1.7); mv(who, 'drop'); face(who, -6, -6.7); } await E.wait(0.3); // 厨房までは行かない。少しはなれて、背中を向けて、通す
  const f2 = T.billFolder(); Z.fold = f2; if (desk) { place(f2, B); f2.rotation.y = turn; await pass(who, f2, B); } else { await lim(mv(who, 'serve', f2, B, 'left', { speed: 1.6 }), 14); place(f2, B); f2.rotation.set(0, 0, 0); f2.visible = true; }
  place(c, [B[0], y + 0.016, B[2]]); c.rotation.y = turn; c.visible = true; Z.back = true; k.on = true; ply('clothPut'); await tell(pick(['ありがとうございました', 'たしかに、いただきました']));
  E.thing('x.bill', f2, { reach: 2.4, tap: async () => { pocket(); E.get('x.bill').remove(); f2.visible = false; ply('cloth'); await E.inner('（ひかえも、しまっておこう。……家で、もう一回おどろくために）'); } });
  Z.paid = true; Z.billing = false; Z.want = false; E.bg(E.inner(pick(['（……カードが通った。こっそり、息をはく）', '（よし。……ひざが、少しふるえている）', '（通った。……カードに、心の中で、メダルをかけた）'])));
}
/** ミナトさん「わたしも出します」 */
async function offer() {
  Z.offered = true; await E.wait(X.guide ? 0.6 : 3.4); if (Z.took) return; await guest(pick(['あの……わたしも、出します', '……わたしも、半分、出します'])); Z.offer = true; if (await E.until(() => !Z.offer, 12)) return; Z.offer = false; mem.offer = 'silent';
  await guest(Z.cardIn ? '……もう、払ったんですね。では、ごちそうになります' : '……顔が、「気持ちだけ」と言っていますね。では、ごちそうになります'); mv(cast.guest, 'react', 'glad');
}
async function answer(id) {
  const kind = async t => { Z.offer = false; mem.offer = 'kindly'; await guest(t); await mv(cast.guest, 'bow', 0.4); };
  switch (id) {
    case 'arigato': Z.offer = false; Z.treat = true; await E.wait(1); await E.say(null, 'あなた', '……でも、今日は、わたしに'); return kind('……はい。では、ごちそうになります');
    case 'sumimasen': return kind('あやまらないで。……では、ごちそうになります');
    case 'nigate': return kind('割り勘が、ですか？　……じつは、わたしもです。ごちそうになります');
    case 'oishii': return kind('ええ、とても。……いま、話をそらしましたね？　ごちそうになります');
    case 'bow': return kind('そんなに深く……。では、ごちそうになります');
    case 'hand': return kind('……止められました。では、ごちそうになります');
    case 'onegai': Z.offer = false; Z.split = mem.split = true; await guest('はい！　……えっ。あ、はい！'); await E.inner('（……お願いしてしまった。招いたのは、わたしなのに）'); return;
    case 'dozo': await guest('お先に……払うんですか？　わたしが？'); await E.inner('（ちがう。言葉が、ちがう）'); return;
    case 'kanpai': await guest('グラス、もう空です'); return;
    case 'kaikei': await guest('それは……お店の人に'); return;
    case 'nani': await guest('……お会計、だと思います'); return;
    default: return false;
  }
}

// ================================================================ デザートとコーヒー
const MENU = { cake: ['「森のためいき、いちごをそえて」でございます', '……いちごの、ケーキでございます', '（……森が、ためいきをつくわけだ）', '……いちごが、ずっとこちらを見ています'], sorbet: ['「三月の、窓のしずく」でございます', '……ようするに、シャーベットでございます', '（つめたい。……頭のうしろに、冬が来た）', '……とけると、飲み物になりますよ'] };
async function dessert() {
  const w = cast.waiter, kind = Z.kind = pick(['cake', 'sorbet']), say = MENU[kind];
  // パンくずを払う
  const cr = place(T.crumbs(16, 0.11), [0.02, TY + 0.002, -5.78]), cg = place(T.crumbs(2, 0.05), [0.03, TY + 0.002, -6.22]), ct = E.thing('x.crumbs', cr, { tap: () => E.inner('（……わたしの前だけ、パンくずの天の川だ）'), swipe: async () => { ct.remove(); ply('brush'); await E.tween(0.3, k => { cr.position.z = -5.78 + 0.3 * k; }); cr.visible = false; Z.swept = true; await E.inner('（手ではらったら、全部ひざに引っこした）'); } });
  await E.wait(1.2); await job(async () => {
    await go(w, ...SIDE, 1.4); face(w, 0, -5.9); await waiter('失礼いたします'); if (!Z.swept) E.bg(E.inner(pick(['（……わたしの前だけ、パンくずの天の川だ）', '（ミナトさんの前には、くずが2つ。わたしの前は、数えないでおこう）'])));
    for (let i = 0; i < 2; i++) { ply('brush'); mv(w, 'gesture', 'here', [0, TY, -5.9], 0.2); await E.tween(0.4, k => { for (const c of [cr, cg]) { c.position.x = 0.02 - 0.2 * (i + k); c.scale.setScalar(Math.max(0.01, 1 - 0.48 * (i + k))); } }); } ct.remove(); cr.visible = cg.visible = false;
    E.bg((async () => { await E.wait(1.2); await guest(pick(['デザートの前だけ、みんな、せすじがのびますね', '……あと一品、と思うと、少しさみしいですね', '甘い物を待つ時間って、甘いですね。……もう、始まっています'])); })()); await go(w, ...KITCHEN, 1.6);
    // 2人の皿を、2人で、いっしょに出す
    const dg = T.dish(kind), dm = T.dish(kind); const s2 = cast.somm; await Promise.all([lim(mv(s2, 'serve', dm, [0, TY + 0.004, -5.79], 'right', { speed: 1.5 }), 14), (async () => { await E.wait(1.1); await lim(mv(w, 'serve', dg, [0, TY + 0.004, -6.2], 'right', { speed: 1.3 }), 14); })()]); dm.rotation.set(0, 0, 0); E.bg((async () => { await go(s2, -5.0, -7.9, 1.3); face(s2, 0, -7); })());
    Z.course = D.course(dm, { tools: ['dessertfork', 'dessertspoon'], kind, soft: true }); Z.course.on('first', () => { if (chance(0.7)) E.bg(E.inner(say[2])); }); Z.course.on('empty', () => { Z.empty = true; }); Z.course.on('lift', () => E.inner('（皿ごと、いこうとしてしまった）'));
    ply('plateSet'); glance(); Z.near = true; await waiter(say[0]); Z.eating = E.bg(D.guest.course(dg, { tools: [kind === 'cake' ? 'dessertfork' : 'dessertspoon'], kind, sec: 17, n: 5 })); await E.until(() => Z.ask === 'nani', 0.8); Z.near = false; await go(w, ...KITCHEN, 1.5); E.bg(coffee()); await Z.cup; E.bg(nextTable()); await leave();
  });
  E.bg((async () => { await E.wait(4); if (!Z.empty) await guest(pick(['デザートは、べつの胃に入るそうです。……その胃、毎日ひまそうですね', 'はじめて会った日も、甘い物を半分くれましたね。……大きい方を', '昔、落ちこんでいた時、プリンをくれましたよね。……ふただけ、先に開けて'])); })());
  if (!await until(() => Z.empty, () => guest(say[3]), () => guest('……おなか、いっぱいですか？'))) await E.inner('（……もう、入らない）'); else { D.course && await E.until(() => Z.course.fin, 7); }
  D.guest.fast = true; if (D.guest.progress < 1) await E.until(() => D.guest.progress >= 1, 7); D.guest.fast = false; await E.until(() => seated() || Z.gone, 240); if (Z.gone) return;
  // しあわせな、ひと息
  await E.wait(1.2); mv(cast.guest, 'react', 'glad'); await guest('……はあ。'); await E.wait(0.6); Z.ate = true; if (!Z.paid && !st('e.pay')) E.arm('e.pay');
  await guest(pick(['しあわせに音があるなら、いまの、ためいきです', 'おいしいものを食べると、だれかに電話したくなりますね。……あ、目の前にいました', '……帰りたくないですね。このいす、やさしすぎて']));
  if (Z.want && !Z.paid && !Z.billing) await order(); else if (!Z.billing) job(async () => { Z.clearing = true; await lim(mv(cast.waiter, 'clear', [Z.course.dish], 'right', { speed: 1.6 }), 9); Z.course.clear(); Z.cleared = true; for (const t of [...D.tools]) D.removeTool(t); D.guest.clear(); mv(cast.guest, 'clearTools'); await go(cast.waiter, ...KITCHEN, 1.6); mv(cast.waiter, 'drop'); Z.clearing = false; await leave(); });
}
/** となりの机でも、店の人が二つ折りを出している（見ていた人だけが気づく） */
async function nextTable() { const d = cast.somm, f = T.billFolder(); await go(d, -2.15, -4.2, 1.2); face(d, -3.4, -4.2); await E.wait(0.4); place(f, [-2.98, TY + 0.006, -4.05]); f.rotation.y = -PI / 2; await pass(d, f, [-2.98, TY + 0.006, -4.05], 0.8); mv(d, 'bow', 0.5); await E.wait(1.4); await go(d, -5.0, -7.9, 1.2); face(d, 0, -7); }
async function coffee() {
  let ok; Z.cup = new Promise(r => { ok = r; }); const w = cast.waiter, a = T.coffee(), b = T.coffee(), at = [0.27, TY + 0.002, -5.95]; await E.wait(0.6); await lim(mv(w, 'serve', b, [-0.33, TY + 0.002, -6.26], 'right'), 14); b.rotation.set(0, PI, 0); await lim(mv(w, 'serve', a, at, 'right'), 14); place(a, at); a.rotation.set(0, 0, 0); place(b, [-0.33, TY + 0.002, -6.26]); ply('glassSet'); ok(); let n = 6, vy = 0, burnt = false; Z.hot = true; E.bg((async () => { await E.wait(28); Z.hot = false; })());
  const sip = async loud => {
    if (n <= 0) return E.inner('（……もう、カップの底と目が合っている）'); n--; E.bg(a.setLevel(n / 6, 0.3)); Z.sips = (Z.sips ?? 0) + 1;
    if (loud) { ply('slurp'); Z.slurp = (Z.slurp ?? 0) + 1; E.bg(hush(1.2)); mv(cast.guest, 'react', 'glance'); return E.inner(Z.slurp > 1 ? '（……ピアノの人が、こちらに合わせてくれた）' : '（……ずず、と鳴った。店のピアノより、よく通る）'); }
    ply('sipQuiet'); if (Z.hot && !burnt) { burnt = true; await E.inner('（あつっ。……顔には、出さない）'); } else if (chance(0.5)) await E.inner(pick(['（にがい。……大人の顔をしておこう）', '（ほっとする。肩が、5センチ下がった）']));
  };
  E.thing('x.coffee', a, { drag: true, reach: 1.7, mouth: [0, -0.19, -0.27], start: () => { vy = 0; }, move: i => { vy = Math.max(vy, i.vy ?? 0); }, tap: () => E.inner(Z.hot ? '（まだ、湯気が元気だ）' : '（ちょうどいい熱さだ）'), drop: async i => { if (i.self) E.bg(sip(vy > 30 || i.fast && vy < 1)); else if (i.up) { Z.cheers = true; E.bg(guest('コーヒーで、乾杯ですか？　……では、はい')); } } });
}

// ================================================================ 席を立つ・歩く
const forgot = () => [!Z.bag && 'bag', Z.phoneO && !Z.phone && 'phone', Z.back && !Z.pocket && 'card'].filter(Boolean);
/** 席まわりの持ち物 */
function belongings() {
  let g = rest.o.myBag; if (!mem.bag || mem.bagAt === 'cloak' || mem.seated && !g?.parent) { Z.bag = true; return phone(); } // 持っていない・クロークにある
  if (g?.parent) { if (mem.bagAt === 'back') rest.o.chairMe.attach(g); } else {
    g = place(group(null), [-0.46, 0, -4.98]); part(g, G.round(0.24, 0.17, 0.09, 0.04), 0x7a1735, { p: [0, 0.1, 0] }); part(g, G.torus(0.07, 0.009, PI, 14), 0xe2b23c, { p: [0, 0.18, 0], line: 0.5 }); part(g, G.sphere(0.014, 10), 0xe2b23c, { p: [0, 0.12, 0.05], line: 0.5 }); bake(g);
  } Z.bagO = g; g.visible = true;
  const get = () => { Z.bag = true; t.remove(); g.visible = false; ply('zipper'); if (seated()) E.bg(E.inner('（かばんを、ひざに）')); return true; }, t = E.thing('x.bag', g, { drag: true, plane: 0.1, tap: get, drop: i => i.self ? get() : false }); phone();
}
function phone() {
  if (!mem.phoneOut && !/table|desk/.test(mem.phoneAt ?? '')) return; const p = Z.phoneO = place(group(null), [-0.4, TY, -5.62]); part(p, G.round(0.075, 0.15, 0.009, 0.006), 0x23283c, { p: [0, 0.006, 0], r: [-PI / 2, 0, 0] }); part(p, G.box(0.064, 0.002, 0.13), 0x9fd6e8, { p: [0, 0.012, 0], flat: true, line: 0 });
  const f = () => { Z.phone = true; t.remove(); p.visible = false; ply('cloth'); return true; }, t = E.thing('x.phone', p, { drag: true, tap: f, drop: i => i.self ? f() : false });
}
/** 腰をうかせて、またすわる */
async function half(t) { if (Z.half) return; Z.half = true; E.bg(E.height(1.38, 0.35)); await E.inner(t); await E.height(1.2, 0.4); Z.half = false; }
async function rise() {
  Z.rising = true; Z.again = false; E.arm('e.stand'); E.bg(E.height(1.32, 0.4)); const w = Z.staff === 'away' ? cast.waiter : cast.maitre; let there = false; if (w === cast.waiter) Z.staff = 'busy'; const chair = k => rest.set('chairMe', k);
  E.bg((async () => { await go(w, 0, -3.95, 1.7); there = true; })()); await E.until(() => there || Z.again, 12);
  if (!there) { Z.selfPull = true; ply('chairPull', { volume: 1.6 }); await E.tween(0.35, chair); E.bg(hush(1.2)); await E.inner('（ぎぎぎ……。店でいちばん大きな音を、出してしまった）'); } else { ply('chairPull', { volume: 0.6 }); await lim(mv(w, 'pullChair', 'me', chair), 6); chair(1); E.bg(E.say(w, w === cast.waiter ? '給仕の人' : '案内の人', 'どうぞ')); }
  D.standing = true; E.bg(D.standNapkin()); for (const t of [...D.tools]) if (t.where === 'held') D.putDown(t.kind, 4); E.mode('walk'); await E.goTo(UP, 0.3); UI.setAct?.('stand', { label: 'すわる', icon: 'sit' }); Z.rising = false; Z.pullers = w;
  E.bg((async () => { await E.until(() => E.dist(...UP) > 0.75 || Z.gone, 30); if (w === cast.waiter) { await leave(); Z.staff = 'away'; } else await go(w, -1.0, 1.35, 1.4); })());
}
async function sit() {
  await D.seat(); D.standing = false; if (/seat|hand|floor/.test(napkin())) E.bg(D.setNapkin('lap')); ply('chairPull', { volume: 0.4 }); await E.tween(0.6, k => rest.set('chairMe', 1 - k)); UI.setAct?.('stand', { label: '立つ', icon: 'stand' }); Z.excused = Z.trip = false;
}
/** そっと払ってきた → ミナトさんが気づく */
async function magic() {
  if (Z.magic || !Z.paid || !Z.desk) return; Z.magic = mem.magic = true; await E.until(() => Z.ate, 60); await E.wait(1.5); await guest('あの、お会計は……'); mv(cast.waiter, 'bow', 0.3); await waiter('……すでに、いただいております'); mv(cast.guest, 'react', 'surprise'); await guest('い、いつの間に……。手品ですか？');
}
const NAP = { seat: 'ナプキンを、いすに置いて帰った（「また戻ります」の合図）', floor: 'ナプキンを、床に落としたまま帰った', hand: 'ナプキンを、手に持ったまま帰ろうとした' };
/** 机の上なら、軽くでも、きっちりでも、よし。ミスは、いす・床・持ち帰りだけ。何もしないで連れ出された時（Z.auto）は、ミスにしない */
function judgeNapkin() {
  if (Z.nap) return; Z.nap = napkin(); if (Z.nap === 'table' || Z.nap === 'neat') E.good('e.napkin'); else if (!NAP[Z.nap]) return; else if (Z.auto) { E.bg(D.setNapkin('table')); return; } else E.bg(E.miss('e.napkin', { did: NAP[Z.nap] }));
  E.bg((async () => { await E.wait(3); if (Z.nap === 'hand') { await waiter('お客様……そちらは、店の、ナプキンで……'); D.napkin.g.visible = false; await E.inner('（……ずっと、にぎっていた）'); } else if (Z.nap === 'seat') await waiter('（……まだ、お戻りになる。ずっと、待っていよう）'); else if (Z.nap === 'neat') await waiter('（……かどが、ぴったりだ。何か、ご不満が……？）'); })());
}
/** ミナトさんも立って、入口へ */
async function guestOut() {
  if (Z.gOut) return; Z.gOut = true; const g = cast.guest; D.guest.clear(); await lim(mv(g, 'napkin', 'table'), 4); ply('chairPull', { volume: 0.4 }); await E.tween(0.6, k => rest.set('chairGuest', k)); await lim(mv(g, 'stand'), 4); pos(g).y = 0;
  await walk(g, [[1.15, -6.9], [1.1, -4.4], [0.1, -3.0], [0, -0.9], [0.35, 1.0], [0.75, 1.75]], 1.3); face(g, -1.7, 1.4); Z.gHall = true;
}
/** 受付台で払う */
async function deskPay(late) {
  if (Z.paid || Z.billing) return; Z.billing = true; Z.toDesk = false; const m = cast.maitre; if (late) { await maitre('お、お客様。……お会計が、まだでございまして'); await E.inner('（……そうだった。あぶなく、伝説になる所だった）'); } else await maitre('かしこまりました。……お席をお立ちの間に、ですね');
  await go(m, -2.45, 2.0); face(m, 0, 2); if (E.dist(-1.42, 2.0) > 1.6) { await maitre('こちらへ、どうぞ'); await E.until(() => E.dist(-1.42, 2.0) < 1.6, 9); } if (E.dist(-1.42, 2.0) > 1.6) await E.goTo([-0.75, 2.45], 1.6); if (!E.looking([-1.42, Z.deskY, 2.0], 35)) await E.face([-1.42, Z.deskY, 2.0], 0.7);
  await pay(true); E.bg((async () => { await E.wait(2); await go(m, -1.0, 1.35); face(m, 0, 3); })());
}
/** 立ってから、入口に着くまで。もう一度すわったら 'back' */
async function roam() {
  let side = false, stuck = 0, asked = false, far = 0; Z.toDesk = Z.sitReq = false; const wcD = rest.o.wcDoor, me = E.me;
  const wc = E.thing('x.wc', wcD, { reach: 1.8, tap: async () => { if (Z.wc) return; Z.wc = true; far = 0; ply('doorHeavy', { volume: 0.4 }); await UI.fade(true, 0.4); ply('fingerWater'); await E.wait(1.4); UI.fade(false, 0.5); await E.inner('（手を洗った。鏡の自分に、うなずいた）'); Z.wc = false; } });
  const final = () => Z.paid && Z.ate && !Z.trip, off = () => E.dist(...UP);
  try {
    for (;;) {
      await E.until(() => (!side && Math.abs(me.x) > 0.42) || Z.sitReq || Z.toDesk || (off() > 1.3 && !Z.gone && (final() || !Z.trip && !Z.billing)) || (Z.trip && !Z.billing && !asked && !Z.paid && near(cast.maitre, 2.3)) || (Z.trip && !Z.billing && me.z > 3.1) || (Z.wander > 20 && !Z.lostWay && !Z.paid && !Z.billing) || (Z.trip && Z.paid && !Z.billing && off() < 1.5) || (Z.gone && me.z > 0.4) || (E.idle > 45 && !Z.billing));
      if (!side && Math.abs(me.x) > 0.42) { side = true; if (me.x < 0) E.good('e.stand'); continue; }
      if (Z.toDesk) { await deskPay(false); far = 0; continue; }
      if (Z.sitReq) { Z.sitReq = false; if (Z.gone) { await E.inner('（……もう一度すわると、前菜から始まりそうだ）'); continue; } if (off() < 1.4) { await sit(); E.bg(magic()); return 'back'; } continue; }
      if (Z.gone && me.z > 0.4) return 'gone';
      if (off() > 1.3 && !Z.gone && final()) { Z.gone = true; judgeNapkin(); Z.lost = forgot(); E.bg(guestOut()); E.bg(waiter('ありがとうございました')); continue; }
      if (off() > 1.3 && !Z.trip && !Z.gone && !Z.billing) { Z.trip = true; if (!Z.excused) E.bg(guest(Z.ate ? '……？　はい、ここにいますね' : '……？　（スプーンを持ったまま、見送る）')); continue; }
      if (Z.trip && Z.paid && !Z.billing && off() < 1.5) { Z.trip = false; await magic(); if (Z.ate) { await E.wait(0.8); if (off() < 1.5 && !Z.gone) await guest('……そろそろ、行きましょうか'); } continue; }
      if (Z.wander > 20 && !Z.lostWay && !Z.paid && !Z.billing) { Z.lostWay = true; await E.miss('e.pay', { did: 'レジをさがして、食堂の中を歩き回った' }); await waiter('お客様……。お会計でしたら、お席でも、うけたまわります'); continue; }
      if (Z.trip && !Z.paid && !Z.billing && me.z > 3.1) { mem.dash = true; await deskPay(true); continue; }
      if (Z.trip && Z.paid && !Z.billing && me.z > 3.1) { mem.left = true; await maitre('お客様。……お連れ様が、まだ、お席に'); await E.inner('（……いちばん大事な人を、忘れる所だった）'); await E.goTo([me.x * 0.5, 2.7], 0.5); continue; }
      if (Z.trip && !Z.billing && !asked && !Z.paid && near(cast.maitre, 2.3)) { asked = true; toMe(cast.maitre); await maitre('いかがなさいましたか'); continue; }
      if (E.idle > 45) { E.idle = 0; stuck++; if (stuck === 1) await (Z.trip ? waiter('……お席は、こちらでございます') : guest(pick(['行きましょうか。……足、しびれました？', '夜景、最後に見ていきますか？']))); else if (Z.trip || !final()) { await E.goTo([-0.85, Math.min(me.z, -4.2)], 2.4); await E.goTo(UP, 0.8); await sit(); E.bg(magic()); return 'back'; } else { Z.auto = true; E.bg(waiter('お出口は、こちらでございます')); if (me.z < -4.5) { await E.goTo([-0.75, -5.19], 0.8); await E.goTo([-0.8, -3.4], 1.3); } E.bg(E.turn(PI, 0, 0.8)); await E.goTo([0, -1.3]); await E.goTo([0, 0.8]); } }
    }
  } finally { wc.remove(); UI.setAct?.('stand', { label: '立つ', icon: 'stand' }); void far; }
}

// ================================================================ 入口ホール
/** 差し出された形のコート（えりが上。原点はえり） */
function coat(col, sensei) {
  const g = group(null); part(g, G.round(0.42, 0.6, 0.1, 0.09), col, { p: [0, -0.26, 0] }); for (const s of [-1, 1]) { part(g, G.cap(0.06, 0.38, 8), col, { p: [s * 0.22, -0.25, 0.01], r: [0, 0, s * 0.12] }); part(g, G.round(0.1, 0.16, 0.03, 0.02), col, { p: [s * 0.07, -0.02, 0.055], r: [0, 0, s * 0.5], line: 0.7 }); } for (let i = 0; i < 3; i++) part(g, G.sphere(0.015, 8), 0xe2b23c, { p: [0.02, -0.16 - i * 0.12, 0.056], line: 0.4 });
  if (sensei) { for (const s of [-1, 1]) part(g, G.torus(0.045, 0.009, PI * 2, 3), 0xe3122d, { p: [s * 0.055, -0.1, 0.075], r: [0, 0, PI / 2], line: 0.5 }); part(g, G.cyl(0.007, 0.01, 0.5, 8), 0xf0dba8, { p: [0.16, -0.22, 0.08], r: [0, 0, -0.1], line: 0.5 }); } bake(g); return g;
}
async function foyer() {
  const k = cast.cloak, o = rest.o, m = cast.maitre; let busy = false, state = deposited() ? 'wait' : mem.bagAt === 'cloak' ? 'bag' : 'none', mine = null; const big = mem.bagAt === 'cloak', bagOut = () => { if (o.myBag) o.myBag.visible = false; }; Z.hall = true; E.arm('e.thanks'); if (state === 'wait') E.arm('e.coat'); snd?.ambience?.('foyer');
  if (Z.lost.length) E.bg((async () => { const l = mem.lost = Z.lost, w = cast.waiter; await E.until(() => Z.staff === 'away', 12); await go(w, 0, -0.9, 2.7); await go(w, E.me.x * 0.6, Math.max(0.5, E.me.z - 0.9), 2.4); toMe(w); await waiter('お客様……！　お忘れ物で、ございます'); await E.inner(l.includes('bag') ? '（かばんだ。……今日、いちばん走らせてしまった）' : l.includes('card') ? '（カード……！　いちばん、忘れてはいけない物だ）' : '（スマホだ。……今日、いちばん静かだったのに）'); Z.bag = Z.phone = true; Z.pocketFn?.(); if (Z.bagO) Z.bagO.visible = false; if (Z.phoneO) Z.phoneO.visible = false; await leave(); })());
  /** 番号のふだを出す → コートが来る */
  const claim = async () => {
    if (state === 'none') { mv(k, 'bow', 0.4); await clerk('お気をつけて、お帰りくださいませ'); return; } if (busy || state !== 'wait' && state !== 'bag') return; busy = true; const t = place(group(null), [E.me.x, 1.15, E.me.z]), n = mem.ticket; part(t, G.cyl(0.032, 0.032, 0.007, 20), 0xe2b23c, { p: [0, 0.004, 0] }); ply('glassSet', { volume: 0.4 });
    await E.tween(0.45, q => { t.position.set(E.me.x + (2.12 - E.me.x) * q, 1.2 - 0.18 * q, E.me.z + (2.2 - E.me.z) * q); E.handAt('R', t, {}); }); await clerk(`${n}番の、お客様ですね`); t.visible = false; if (state === 'bag') { await E.wait(1); bagOut(); ply('zipper'); state = 'none'; busy = false; await clerk('大きなお荷物、お待たせいたしました'); await E.inner('（……ずいぶん、大事にされていた。前より、姿勢がいい）'); return; }
    if (chance(0.35)) { // 1着目は、だれかの
      const c = coat(0x8e1f3a, true); await lim(mv(k, 'giveCoat', c), 6); let r = false; const ct = E.thing('x.coat2', c, { tap: () => { r = true; }, drag: true, drop: () => { r = true; } }); await E.until(() => r, 6); ct.remove(); ply('cloth'); await E.inner(r ? '（ポケットに、指し棒が入っている。……まだ、あたたかい）' : '（……赤い三角のメガネが、ついている。わたしのではない）'); await clerk('し、失礼いたしました。そちらは、ずっと店内にいらっしゃる方の……'); mv(k, 'drop', c); c.removeFromParent(); }
    ply('hanger'); mine = o.myCoat ?? coat(0x35507a); mine.visible = true; await lim(mv(k, 'giveCoat', mine), 6); state = 'here'; if (big) bagOut(); await clerk(big ? 'お待たせいたしました。大きなお荷物も、ごいっしょに' : 'お待たせいたしました'); busy = false;
    const got = () => { if (state !== 'here') return true; state = 'got'; ct.remove(); mv(k, 'drop', mine); mine.removeFromParent(); ply('cloth'); E.good('e.coat'); E.bg(E.inner(pick(['（そでを通すと、夜の空気の準備ができた）', '（ポケットに、行きのレシート。ずいぶん昔のことみたいだ）']))); return true; }, ct = E.thing('x.coat', mine, { drag: true, reach: 2.8, first: 20, tap: got, drop: got }); Z.gotCoat = got;
  };
  Z.claim = () => claim(); E.thing('x.counter', o.cloak, { reach: 2.0, tap: claim });
  // ミナトさんは、店の人へお礼を言ってから、ドアの方へ
  E.bg((async () => { await E.until(() => Z.gHall, 30); await E.wait(0.8); const g = cast.guest; face(m, pos(g).x, pos(g).z); await mv(g, 'bow', 0.6); if (!Z.out && !Z.door) await guest('とても、おいしかったです'); mv(m, 'bow', 0.6); if (o.guestCoat) o.guestCoat.visible = false; await walk(g, [[1.0, 2.6], [1.35, 3.5]], 1.1); face(g, 0, 1); Z.gDoor = true; })());
  const open = async () => { if (Z.door) return; Z.door = true; ply('doorHeavy'); ply('doorBell'); await E.tween(0.9, q => rest.set('door', q)); snd?.ambience?.('street'); if (Z.gHall) E.bg(E.tween(0.8, q => rest.set('curtain', 1 - q))); mv(m, 'bow', 0.8); E.bg(maitre('またのお越しを、お待ちしております')); E.bg((async () => { await E.until(() => Z.gDoor, 14); await walk(cast.guest, [[0.15, 4.4], [0.15, 6.0], [0.7, 7.7]], 1.3); toMe(cast.guest); Z.gStreet = true; })()); };
  E.thing('x.door', o.door, { reach: 2.4, tap: open }); const out = () => E.me.z > 5.7;
  if (!await until(out, () => guest(pick(['夜風、気持ちよさそうですよ', '……このじゅうたん、なごりおしいですね'])), () => maitre('お足もとに、お気をつけて'))) { await open(); E.bg(E.turn(PI, 0, 0.8)); await E.goTo([0, 3.6]); await E.goTo([0, 6.5]); }
  Z.out = true; snd?.piano?.(false); if (!st('e.thanks')) { if (Z.bowed) E.good('e.thanks'); else await E.miss('e.thanks', { did: 'だまって、店を出た' }); }
  if (state !== 'got' && state !== 'none') { mem.coatRun = true; bagOut(); if (state !== 'bag') await E.miss('e.coat', { did: 'コートを、店に置いてきた' }); if (mine) { mv(k, 'drop', mine); mine.removeFromParent(); } await E.wait(1.5); await walk(k, [[1.7, 3.6], [0.1, 4.5], [0.1, Math.max(5.9, E.me.z - 1.2)]], 2.6); toMe(k); await clerk(state === 'bag' ? 'お客様……！　お荷物が、さびしがっております' : 'お客様……！　コートが、さびしがっております'); ply('cloth'); await E.inner(state === 'bag' ? '（……身軽だと思った）' : '（……寒いと思った）'); E.bg(walk(k, [[0.1, 4.6], [1.7, 3.6]], 1.6)); }
}
/** お礼のことば（店の人のそばで） */
async function thanks() {
  const l = [[cast.maitre, maitre], [cast.cloak, clerk], [cast.waiter, waiter]].filter(([d]) => near(d, 5)).sort((a, b) => E.dist(pos(a[0]).x, pos(a[0]).z) - E.dist(pos(b[0]).x, pos(b[0]).z)); if (!l.length) return false; const [d, f] = l[0], first = st('e.thanks') !== 'ok'; E.good('e.thanks'); await E.wait(0.8); if (Z.hall && !Z.said) { Z.said = true; await E.say(null, 'あなた', 'ごちそうさまでした。おいしかったです'); } toMe(d); mv(d, 'bow', 0.7);
  await f(first ? pick(['そのお言葉が、いちばんの、お代でございます', '厨房に、たしかに伝えます']) : 'こちらこそ、ありがとうございました'); if (first) { await E.wait(0.5); await E.say(null, '厨房の奥', pick(['（……よしっ！）', '（……シェフが泣いてるぞ！）', '（がしゃーん。……はく手）'])); }
}

// ================================================================ 夜の道
/** 今日のまとめ。miss＝やらかし、blind＝気づかないまま過ぎた事（加点だけの物は数えない）、whole＝家か食事から通して来た */
function today() {
  const bonus = id => !!X.P?.[id]?.bonus, rec = [...E.log.values()], miss = rec.filter(r => r.state === 'miss'), blind = rec.filter(r => r.state === 'blind' && !bonus(r.id)).length + [...E.armed.keys()].filter(id => !E.log.has(id) && !bonus(id)).length;
  return { miss, n: miss.length, blind, perfect: !miss.length && !blind, quiet: blind > miss.length, whole: rec.some(r => /^[hdom]\./.test(r.id)) };
}
const told = []; // 前に聞いた言葉は、しばらく出さない
const fresh = l => { const f = l.filter(t => !told.includes(t)), t = pick(f.length ? f : l); told.push(t); if (told.length > 40) told.shift(); return t; };
/** ミナトさんがおぼえている事。本当にあった事だけ。[話題, せりふ]。odd＝おかしかった所、warm＝うれしかった所 */
function memories() {
  const odd = [], warm = [], did = (id, re = /./) => { const r = E.log.get(id); return !!r && r.state !== 'ok' && re.test(r.did ?? ''); }, ok = id => st(id) === 'ok', a = (c, k, t) => { if (c) odd.push([k, t]); }, w = (c, k, t) => { if (c) warm.push([k, t]); }, heard = re => E.trail.some(t => (t.t === 'say' || t.t === 'inner') && re.test(t.a.at(-1)));
  const item = E.log.get('t.drop')?.did?.match(/落とした(.+?)を/)?.[1], wear = mem.wear ?? {};
  // 家を出る前の事は、ミナトさんは見ていない。のこっていた跡で気づく
  a(did('h.dress') && wear.top === 'jacket', 'wear', 'えりに、ハンガーのあとが。……出かける前に、着がえましたね？　そっちで、正解です');
  a(did('h.shoes', /半分/), 'shoes', 'くつ、半分だけ、ぴかぴかでしたね。……がんばった所が、よく見えました');
  a(did('h.shoes', /そのまま/), 'shoes', 'くつの泥、いい畑の色でした。……どの道から、来てくれたんですか');
  a(wear.shoes === 'sneaker', 'shoes', 'その運動ぐつ、いいですね。……いつでも、にげられますし');
  a(did('h.perfume'), 'smell', mem.sprays >= 3 ? `いい香りでした。……${mem.sprays}プッシュ、ですね？　となりの席の人とも、意見が合いました` : 'いい香りでしたよ。……たぶん、あさっても');
  a(did('h.time') && !did('d.early'), 'late', '走ってきてくれたの、わかっていました。……えりが、まだ走っています');
  a(did('d.early', /おくれて/), 'late', 'お待ちしている間に、お店の看板を暗記しました。……いい文章でした');
  a(did('d.early', /前に/), 'late', '開く前から、来てくれていたんですね。……お店の人より、店の人みたいです');
  a(did('d.wait'), 'enter', '案内の人を、案内していましたね。……ついていく所でした');
  a(did('d.guest', /先に、店/), 'enter', '入口、いちばん乗りでしたね。……そんなに、おなかがすいていたんですね');
  a(did('d.guest', /追いこした/), 'enter', '食堂で、わたしを追いこしましたね。……ゴールは、いすでしたか');
  a(did('d.coat', /コート/), 'coat', 'コート、席までいっしょでしたね。……3人で食事したみたいで、楽しかったです');
  a(did('d.coat', /^大きな/), 'coat', '大きなお荷物、席までいっしょでしたね。……中身が、最後まで気になりました');
  a(did('s.pull'), 'chair', 'いす、自分で引いていましたね。……お店の人の手が、しばらく、宙でまよっていました');
  a(did('s.first'), 'chair', '先に、すわっていましたね。……いすの安全を、たしかめてくれたんですよね？');
  a(did('s.bag'), 'bag', 'バッグが、机の上で、ずっと前菜を待っていましたね。……来なくて、残念でした');
  a(did('s.phone', /何度も/), 'phone', 'スマホ、何度も見ていましたね。……たまに、わたしも見てくれて、うれしかったです');
  a(did('s.phone', /机/), 'phone', '机の上のスマホ、いちばんいい席でしたね。……わたしも、充電しておけばよかった');
  a(did('s.napkin'), 'napkin', 'ナプキン、しばらく机で立っていましたね。……背すじは、わたしより、よかったです');
  a(did('o.call'), 'call', 'あの「すみませーん!!」。……山なら、三回は返ってきていました');
  a(did('o.pour'), 'pour', 'ついでもらう時、グラスが、むかえに行っていましたね。……グラスも、うれしかったんだと思います');
  a(did('o.taste', /飲みほした/), 'taste', '味見のワイン、飲みほしましたね。……味見という言葉を、家で調べてみます');
  a(did('o.taste', /回し/), 'taste', 'ワイン、ずっと回していましたね。……わたしのほうが、先に酔いました');
  a(did('o.toast'), 'toast', '乾杯の、あの「かちん」。まだ耳に残っています。……わたしは、好きでした');
  a(did('o.first'), 'toast', '乾杯の前に、ひと口、いっていましたね。……毒見、ありがとうございました');
  a(did('m.wait'), 'wait', 'わたしのお皿が来る前に、食べていましたね。……おいしそうで、先におなかが鳴りました');
  a(did('m.outside'), 'fork', 'フォークの順番、自由でしたね。……よばれなかったフォークが、ほっとしていました');
  a(did('m.soup'), 'soup', 'スープの音で、実家を思い出しました。……ほめています');
  a(did('m.blow'), 'soup', 'スープの湯気、わたしの所まで来ました。……あたたかい人だな、と思いました');
  a(did('m.bread', /がぶり/), 'bread', 'パンの食べっぷり、忘れません。……パンも、本望だと思います');
  a(did('m.bread', /ナイフ/), 'bread', 'パンを、ナイフで切っていましたね。……手術みたいで、つい、だまって見守りました');
  a(did('m.butter'), 'bread', 'パンに、バターを……いえ。バターに、パンをそえていましたね');
  a(did('m.cut', /先に/), 'meat', 'お肉、先にぜんぶ切っていましたね。……夏休みの宿題も、7月に終わる人ですか');
  a(did('m.cut', /まん中/), 'meat', 'お皿のまん中から、いきましたね。……ケーキのいちごも、最初に食べる人だ');
  a(did('m.fish'), 'fish', '魚、くるんと返りましたね。……最後に、ちがう景色が見られて、よかったと思います');
  a(did('m.point'), 'fork', 'フォークの先が、こちらを向いた時。……つぎは、わたしの番かと');
  a(did('m.knife'), 'fork', 'ナイフが、口に入った時。……あのひと口だけ、わたしの味が消えました');
  a(did('m.wipe'), 'glass', 'グラスに、ソースのあとが。……お店に、サインを残していく人だ');
  a(did('m.plate'), 'plate', 'お皿を持ち上げた時、優勝したのかと思いました');
  a(did('m.pace', /食べ終えた/), 'pace', '食べるの、速かったですね。……わたしが、ひとりで長い夢を見ていたみたいです');
  a(did('m.pace', /のこって/), 'pace', 'ゆっくり食べる人といると、夜が長くなりますね。……もうけました');
  a(did('m.mouth'), 'mouth', '口に入ったまま、何か言ってくれましたね。……ずっと考えています。「おいしい」で、合ってますか');
  a(did('m.elbow'), 'elbow', 'ひじを、ついた時。……むずかしい相談が始まるのかと、せすじをのばしました');
  a(did('m.rest'), 'rest', 'ナイフとフォークが、ときどき、ちがう合図を出していましたね。……給仕の人と、目が合いました');
  a(did('m.finish'), 'rest', '食べ終わったのかどうか、最後まで、なぞでしたね。……給仕の人と、目で会議をしました');
  a(did('m.finger', /飲んだ/), 'finger', 'あのレモンの水、飲みましたね。……じつは、わたしも昔。二はい');
  a(did('m.finger', /両手/), 'finger', '指を洗うボウルに、両手で。……温泉みたいで、うらやましかったです');
  a(did('t.drop'), 'drop', `${item ?? 'フォーク'}を拾いに、机の下へ行きましたね。……帰ってこなかったら、どうしようかと`);
  a(did('t.signal', /落とした/), 'drop', '落とした事、ふたりだけの、ひみつでしたね。……お店の人も、知っていましたけど');
  a(did('t.spill'), 'spill', '机、最後は、ぴかぴかでしたね。……ナプキンは、ぶどう色でしたけど');
  a(E.log.has('t.spill') && !did('t.spill'), 'spill', 'こぼれたワインの形、ちょっと、くじらに似ていましたね');
  a(did('t.leave', /だまって|なにも/), 'leave', 'だまって席を立った時。……わたし、何か言ったかなと、五回、思い出しました');
  a(did('t.leave', /のこって/), 'leave', '席を外している間、お皿を見はっていましたよ。……ひと口も、にげませんでした');
  a(did('t.seat', /手に/), 'leave', 'お手洗いから、ナプキンと、手をつないで帰ってきましたね');
  a(did('t.ring', /大きな声/), 'ring', '電話、聞こえてしまいました。……となりの席の人が、小さく返事をしていましたよ');
  a(did('t.ring', /鳴らし/), 'ring', '電話、ずっと鳴っていましたね。……あの曲、たぶん今夜、夢に出ます');
  a(E.log.has('t.ring') && !did('t.ring'), 'ring', '電話が鳴った時の、あの顔。しばらく、思い出して笑えそうです。ありがとう');
  a(heard(/ぼうしが、浮いて/), 'hat', 'スープの、小さなぼうし。……まだ、だれの物か、考えています');
  // デザートから、ここまで
  a(mem.split, 'pay', '割り勘、すっきりしましたね。……あれ。わたし、今日、招かれたんでしたっけ');
  a(Z.leak, 'pay', 'あの金額……。お返しまで、三年ください。それまで、元気でいてくださいね');
  a(Z.sword, 'pay', 'カードを、天にかかげていましたね。……どこかで、宝箱があいたと思います');
  a(mem.offer === 'silent', 'pay', '「わたしも出します」と言った時の、あの顔。……言葉より、ごちそうになりました');
  a(did('e.pay'), 'pay', 'レジをさがして、店を一周しましたね。……わたしの席から、ずっと、いい眺めでした');
  a(mem.lost?.includes('bag'), 'lost', 'かばん、間に合ってよかった。……お店の人、足が、速かったですね');
  a(mem.lost?.includes('card'), 'lost', 'カード、もう忘れないでくださいね。……わたしが、いい人でよかったです');
  a(mem.lost?.includes('phone'), 'lost', 'スマホ、置いていく所でしたね。……それだけ、楽しかった、ということに');
  a(mem.left, 'left', 'お席に、置いていかれるかと思いました。……いすと二人で、いい時間でした');
  a(mem.dash, 'pay', '入口のほうが、にぎやかでしたね。……お店の名前どおり、ドキドキしました');
  a(mem.coatRun && deposited(), 'coat', 'コート、追いかけてきましたね。……物に、好かれる人だ');
  a(Z.nap === 'neat', 'napkin', 'ナプキン、すごくきれいにたたんでいましたね。……今度、つるも見せてください');
  a(Z.nap === 'hand', 'napkin', 'ナプキン、連れて帰るのかと思いました。……すっかり、なついていましたし');
  a(Z.nap === 'seat', 'napkin', '給仕の人、まだ、あの席を見ていましたね。……戻ってくると、信じています');
  a(Z.nap === 'floor', 'napkin', 'ナプキン、床でねむっていましたね。……長い夜でしたから');
  a(Z.slurp, 'coffee', 'コーヒーの「ずずっ」。……ピアノの人が、うれしそうでしたよ');
  a(Z.cheers, 'coffee', 'コーヒーで乾杯、はじめてでした。……朝も、やってみます');
  a(Z.cup && !Z.sips, 'coffee', 'コーヒー、ひと口も飲んでいませんでしたね。……お話に夢中だった、ということで');
  a(Z.half0, 'chair', 'デザートのとちゅうで、腰がうきましたね。……おいしすぎて、とぶのかと');
  a(Z.empty && Z.kind === 'cake', 'sweet', 'あのケーキのいちご、最後まで、こちらを見ていましたね。……目を、そらせませんでした');
  a(Z.empty && Z.kind === 'sorbet', 'sweet', 'シャーベット、とける前に、まにあいましたね。……となりで、応援していました');
  a(did('e.thanks'), 'thanks', 'お店の人へのお礼、わたしが二回、言っておきました。……一回は、あなたの分です');
  // うれしかった所
  w(ok('o.allergy'), 'nuts', 'くるみのこと、おぼえていてくれて。……今日、いちばん、おいしかったです');
  w(mem.calledLate, 'late', 'おくれるって、お店に電話してくれましたよね。……心配しないで、待てました');
  w(ok('d.guest'), 'enter', '入口で、先にどうぞって。……あそこから、もう、いい夜でした');
  w(ok('s.first'), 'chair', 'わたしがすわるまで、待っていてくれましたね。……見ていましたよ');
  w(ok('d.silent') && !E.log.has('t.ring'), 'phone', '電話、一度も鳴りませんでしたね。……切って、くれていたんでしょう？');
  w(ok('h.shoes') && mem.shine > 0.95, 'shoes', 'くつ、ぴかぴかですね。……ほら。街灯が、うつっています');
  w(ok('o.toast'), 'toast', '乾杯の時、目が合いましたね。……ちょっと、照れました');
  w(['na', 'water'].includes(mem.drink), 'glass', 'お酒がなくても、こんなに楽しいんですね。……いい事を、知りました');
  w(ok('m.pace'), 'pace', '食べる速さ、合わせてくれていましたよね。……ちゃんと、気づいていましたよ');
  w(ok('m.mouth'), 'mouth', 'わたしの話、手を止めて、聞いてくれましたね。……それが、いちばんのごちそうです');
  w(ok('t.signal'), 'drop', 'こまった時、すぐ、お店の人をたよりましたね。……あれ、まねします');
  w(ok('t.leave'), 'leave', '席を立つ時、ひとこと言ってくれましたね。……待つ時間まで、いい時間でした');
  w(mem.magic, 'pay', 'お会計、いつの間に……。つぎは、わたしにも、手品をさせてください');
  w(Z.treat, 'pay', '「今日は、わたしに」って言った時。……かっこよかったです。ずるいです');
  w(ok('e.thanks'), 'thanks', 'お店の人へのお礼、聞こえました。……そういう人に招かれて、よかったです');
  return { odd, warm };
}
const PERFECT = ['今日は、かんぺきでした。……緊張で味をおぼえていないのは、わたしの方です', '今日の食べ方、こっそり、ぜんぶまねしました。……わたしまで、上手になった気がします', 'となりで見ていて、せすじが、勝手にのびました。……まだ、もどりません', 'なにも、こまらなかった夜って、はじめてです。……あ。だから、こんなに早かったんですね'];
const AFAR = ['……つぎは、わたしが、おさそいします！　もう、緊張しています', '……帰ったら、日記を書きます！　たぶん、2ページ', '……また、おなかを、すかせておきます！', '……おやすみなさい！　いい夢を。デザートの夢を'];
/** 目の前で言うひとこと（おかしかった事）と、ふり返って言うひとこと（うれしかった事）。同じ話題は2回言わない */
function lastWords() {
  const m = today(), { odd, warm } = memories(), only = (l, k) => l.filter(q => !k.includes(q[0])); let a, k = [];
  const take = l => { const t = fresh(l.map(q => q[1])); k.push(l.find(q => q[1] === t)[0]); return t; };
  if (m.perfect && m.whole) a = fresh(PERFECT); else { const early = odd.filter(q => /^(wear|shoes|smell|late|enter|call|taste|toast|wait|fork|soup|bread|meat|fish|glass|plate|pace|mouth|rest|finger|drop|spill|leave|ring|hat|phone|bag|pour|elbow)$/.test(q[0])); a = early.length && chance(0.75) ? take(early) : odd.length ? take(odd) : warm.length ? take(warm) : 'しずかな夜でしたね。……しずかな人といると、フォークの音まで、よく聞こえます'; }
  const l = only(warm, k), b = l.length ? take(l) : fresh(AFAR); return [a, b];
}
/** 遠くへ手をふる（reach を使わず、うで全体で） */
async function wave(d, sec = 1.5) { const m = d.mood; d.mood = 'happy'; try { await E.tween(sec, k => { const up = Math.min(1, k * 6, (1 - k) * 6); d.set({ rx: 0.12, rz: 0.16 + 2.2 * up + Math.sin(k * sec * 11) * 0.3 * up, re: -0.3 * up }); }, k => k); } finally { d.relax?.(); d.mood = m; } }
/** 自分も手をふる */
function myWave() { E.raise = 0; E.bg(E.tween(1.7, k => { const up = Math.min(1, k * 5, (1 - k) * 5); E.handAt('R', new THREE.Vector3(0.235 + Math.sin(k * 19) * 0.055, -0.62 + 0.6 * up, -0.5).applyMatrix4(cam.matrixWorld), { up: 1, curl: 0.05, thumb: 0.2, rz: Math.sin(k * 19) * 0.25 }); }, k => k)); }
const REPLY = { arigato: 'こちらこそ', oishii: '……はい。口の中が、まだ、お祝いしています', sumimasen: 'あやまらないで。……楽しかったんですから', nigate: '……お別れが、ですか？　わたしもです', onegai: 'はい。また、お願いします', name: '……知っています。今日、三回は聞きました', kaikei: 'もう、払いましたよ。……払いましたよね？', kanpai: '……そこの街灯で、しますか？', sekihazusu: '……もう、外です', dozo: 'では……お先に。……いえ、もう少しだけ', nani: '……夜道、ですね。たぶん', fufu: '……ふふ。息が、少し白いですね' };
/** 足音だけが、遠くなっていく */
const fading = async () => { for (const v of [0.16, 0.11, 0.07, 0.04, 0.02]) { ply('stepStone', { volume: v }); await E.wait(0.52); } };
/** 店の人が、ドアの前まで見送りに出てくる（ふり返った人だけが気づく） */
async function doorstep() {
  const m = cast.maitre, w = cast.waiter; await E.until(() => Z.clear, 20); cast.somm.root.visible = cast.cloak.root.visible = false; w.look = null; w.put(0.2, 1.4, 0);
  E.bg((async () => { await walk(m, [[-0.2, 3.4], [-0.25, 5.2], [-0.62, 6.1]], 1.35); await face(m, -0.4, 12); })()); await walk(w, [[0.25, 3.0], [0.25, 5.2], [0.62, 6.1]], 1.35); await face(w, 0.4, 12); Z.lined = true;
}
async function street() {
  const g = cast.guest; if (!await E.until(() => Z.gStreet, 14)) { g.put?.(0.7, 7.7); g.root.visible = true; } Z.bye = true;
  if (!await E.until(() => E.looking(g, 30), 4)) { await guest('……こっちです、こっち'); if (!await E.until(() => E.looking(g, 30), 3)) await E.face([pos(g).x, 1.35, pos(g).z], 0.9); } toMe(g); await guest('今日は、ごちそうさまでした'); await E.wait(0.4);
  const [near1, far1] = lastWords(); mem.lastWord = near1; mem.farWord = far1; await guest(near1); mv(g, 'nod', 1); await E.until(() => Z.reply, 3.2); await E.wait(0.4); await guest('では、わたしは、あちらなので'); await mv(g, 'bow', 0.6); g.look = null;
  // 少し歩いて、ふり返る。言いそびれた事を、ひとつ。手をふる。返すと、また返ってくる
  Z.watch = true; Z.bowNow = Z.waved = false; await walk(g, [[1.6, 9.8]], 1.2); await E.wait(0.25); toMe(g); await E.wait(0.6); let saw = E.looking(g, 34); if (!saw) { await guest('……あの！　もうひとつだけ'); saw = await E.until(() => E.looking(g, 34), 3); } mem.sendoff = saw;
  if (saw) { await guest(far1); await wave(g); await X.guide?.wait('bye', 6); } else { await mv(g, 'bow', 0.6); await guest('……もう、見ていない。……べつに、いいんですけど'); } let n = 0;
  for (; n < (X.guide ? 1 : 3); n++) { if (!Z.bowNow && !await E.until(() => Z.bowNow, n ? 2.8 : 2.2)) break; const hand = Z.waved; Z.bowNow = Z.waved = false; await E.wait(0.7); if (hand) await wave(g, 1.4 + n * 0.3); else await mv(g, 'bow', 0.6 + n * 0.2); }
  if (n >= 3) await guest('……きりがないので、帰ります！'); g.look = null; const last = n < 3 && saw; E.bg((async () => { await walk(g, [[2.3, 11.2]], n >= 3 ? 2.4 : 1.7); if (last) { await toMe(g); await wave(g, 1.3); } await walk(g, [[2.6, 12.9]], n >= 3 ? 2.6 : 1.8); g.root.visible = false; Z.gone2 = true; await fading(); })());
  await E.until(() => Z.gone2, 14); await E.wait(1.9); mem.sigh = fresh(['（……ふう。…………終わった）', '（……行ってしまった。……足が、いま、ふるえてきた）', '（……まがり角まで、手をふってしまった）']); await E.inner(mem.sigh); await E.wait(0.6); await teacher();
}
// 名言。やらかした事に、短くひとつ
const SAGE = { 'h.dress': '服は、だまっていても、しゃべる。……おしゃべりな服だった', 'h.shoes': '人は、足もとから覚えられる。……泥もだ', 'h.perfume': '香りは、思い出くらいで、ちょうどよい', 'h.time': '時間は、だれの分も、同じ長さだ', 'h.late': 'おくれる時は、足より先に、声を走らせろ', 'd.early': '約束の時刻は、店との、最初のひと皿だ', 'd.silent': '静けさも、店の料理だ', 'd.wait': 'いそぐな。席は、にげない', 'd.coat': '重い物は、入口に置いていけ。……心の荷物もだ', 's.first': '一秒待てる者は、一生、招かれる', 's.bag': '机は、皿の舞台だ。……かばんは、客席へ', 's.phone': '画面は、あとでも光る。……目の前の人は、今だけだ', 's.napkin': 'ひざに白い布を。……それが、開演の合図だ', 'o.call': '大きな声は、山で使え。……店では、目を使え', 'o.pour': 'つがれる時は、待て。……グラスは、にげない', 'o.taste': '味見は、テストではない。……うなずけば、それで満点だ', 'o.toast': 'グラスは、当てるな。……目を、合わせろ', 'o.first': 'ひと口目は、ふたりで飲め', 'm.wait': '待つ時間も、料理のうちだ', 'm.outside': 'まよったら、外側からだ。……人生は、知らん', 'm.soup': 'スープは、飲む物だ。……かなでる物ではない', 'm.blow': '熱い時は、待て。……スープも、人もだ', 'm.bread': 'パンは、にげない。……手で、ちぎれ', 'm.butter': 'バターは、ひと口ぶんずつ。……幸せも、そうだ', 'm.cut': 'ひと口ずつ切れ。……先のことは、先に切るな', 'm.fish': '魚は、もう、寝がえりをうたない', 'm.point': 'フォークは、人を指さない。……わたしの棒は、別だ', 'm.knife': 'ナイフの仕事は、皿の上で終わる', 'm.wipe': 'グラスにうつすのは、口ではない。……夜景だ', 'm.plate': '皿は、動かすな。……心だけ、動かせ', 'm.pace': '同じ速さで食べる。……それは、もう会話だ', 'm.mouth': '言葉は、にげない。……飲みこんでから、話せ', 'm.rest': 'フォークも、休む姿で、ものを言う', 'm.finish': 'そろえて終われ。……終わりのよい者は、また招かれる', 'm.finger': 'レモンの水は、指が飲む', 't.drop': '落とした物を、追うな。……店の人が、もう見ている', 't.signal': 'こまったら、手をあげろ。……ひとりで、がんばるな', 't.spill': 'こぼした物は、もどらない。……あわてなければ、しみは小さい', 't.leave': 'ひとこと言って立て。……それだけで、空いた席も、さみしくない', 't.seat': 'ナプキンは、席で待たせておけ', 't.ring': '電話は、切れる。……人とのえんは、切るな', 'e.napkin': 'ナプキンは、机に、軽く。……それが、「ごちそうさま」のしるしだ', 'e.pay': 'レジは、さがすな。……目で、呼べ', 'e.thanks': 'ごちそうさまは、いちばん安くて、いちばん高い言葉だ' };
const SAGE0 = ['マナーは、点数ではない。……となりの人の、気持ちだ', 'はじは、かいた数だけ、つぎの夜に、きく', '失敗した夜ほど、長く、おいしい'];
/** 看板のかげから、講師。全部できた人は、くやしそうにみとめて去る。やらかした人には、名言をひとつ */
async function teacher() {
  X.sensei?.lurk?.(0, 'street'); const d = C.sen, m = today(); if (!d) return; const a = [-1.95, 6.85], b = [-1.0, 7.85]; E.mode('still');
  E.bg(E.goTo([0.45, 9.55], Math.min(2, 0.5 + E.dist(0.45, 9.55) / 1.6))); await E.wait(0.6); // 見送った方へ、少しだけついていく。うしろで、足音
  await E.until(() => E.dist(0.45, 9.55) < 0.05, 3); Z.clear = true;
  const put = (p, y = 0) => d.root.position.set(p[0], y, p[1]), yaw = () => Math.atan2(E.me.x - d.root.position.x, E.me.z - d.root.position.z), s = t => E.say(d, '講師', t), nod = async (k, sec) => { d.set({ bow: k }); await E.wait(sec); d.set({ bow: 0 }); };
  const step = async (p, q, sec, n, back) => { await E.tween(sec, k => { put([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], Math.abs(Math.sin(k * PI * n)) * 0.03); d.root.rotation.y = back ? Math.atan2(q[0] - p[0], q[1] - p[1]) : yaw(); d.set({ lk: Math.sin(k * PI * n * 2) * 0.45, rk: -Math.sin(k * PI * n * 2) * 0.45 }); }, t => t); d.set({ lk: 0, rk: 0 }); };
  full([a[0], 0, a[1]], 1, [0, 0.42, 0], { lean: 0, tilt: 0, turn: 0, nod: 0 }); d.root.rotation.y = yaw(); d.stick.visible = false; d.look = view.pos; ply('stepStone'); await E.wait(0.45); ply('stepStone'); await E.face([b[0], 1.35, b[1]], 0.9); await step(a, b, 1.2, 3); d.stick.visible = true; await E.wait(0.35);
  if (m.perfect) {
    await s(m.whole ? '……家を出る前から、ずっと見ていた' : '……ずっと、見ていた'); await E.wait(0.5); d.mood = 'sad'; await s('出番が、なかった。……一度も、だ'); await E.wait(0.7); d.mood = 'glare';
    await s(fresh(['ぐぬぬ……。よく、できました', 'みとめよう。……今日だけだぞ', 'この指し棒は……今夜は、背中をかいて帰る', '手帳が、まっ白だ。……がくに入れて、かざる', '「無礼者」の発声練習を、三時間もしてきたのに。……みごとだ'])); await nod(0.5, 1);
  } else if (!m.n) { await s('……ずっと、見ていた。……しずかだったな'); await s('やらなかった事は、しかれない。……つぎは、わたしをこまらせろ'); }
  else {
    const top = m.miss.filter(r => SAGE[r.id]).sort((p, q) => (X.P?.[q.id]?.w ?? 2) * (q.n ?? 1) - (X.P?.[p.id]?.w ?? 2) * (p.n ?? 1)).slice(0, 4).map(r => SAGE[r.id]);
    await s(m.n < 4 ? (/終わった/.test(mem.sigh) ? '……と、思ったか' : '……おしい') : m.n < 9 ? pick(['楽しそうだったな。……わたしは、忙しかった', '手帳が、もう1ページもない']) : pick(['……手帳を、3冊使った', '……今夜だけで、のどが、3年ぶん古くなった'])); await E.wait(0.3); d.closed = true; await E.wait(0.5); d.closed = false; await s(fresh(top.length ? top : SAGE0)); await E.wait(0.7);
    if (m.n >= 9) { d.mood = 'calm'; await s('だが、最後まで、にげなかった。……そこは、みとめる'); }
  }
  // 去る。ドアの前には、見送りの人たち
  E.bg(doorstep()); await E.wait(0.3); d.look = null; d.mood = 'calm'; d.stick.visible = false; const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (m.perfect) { await step(b, c, 0.8, 2, true); await E.wait(0.9); await E.say(d, '講師', '……また、来い。……つぎこそ、見つける', { look: false }); await step(c, a, 0.7, 2, true); d.root.visible = false; }
  else if (chance(0.6)) { await step(b, c, 0.8, 2, true); await E.until(() => Z.lined, 7); E.bg(E.face([-1.1, 1.35, 6.75], 0.6)); await maitre('あの、お客様。……お客様だけ、お会計が、まだで'); d.mood = 'shock'; await E.wait(0.7); await E.say(d, '講師', '……見ていただけだ！', { look: false }); E.bg((async () => { for (let i = 0; i < 8; i++) { ply('stepStone', { volume: 0.6 - i * 0.06 }); await E.wait(0.14); } })()); await step(c, [-4.6, 7.9], 1.1, 5, true); d.root.visible = false; }
  else { await step(b, a, 1.1, 3, true); d.root.visible = false; }
  // 明かりのついた店と、深いおじぎ。ピアノが、遠くに
  snd?.piano?.(true, 0.3); E.bg(E.goTo([0, 10.7], 1.8)); await E.turn(0, 0.03, 1.4); await E.until(() => Z.lined, 6); mv(cast.maitre, 'bow', 1); await mv(cast.waiter, 'bow', 1); await E.wait(0.3);
  await E.inner(m.perfect ? '（……やりきった。……最後まで、ひとりで）' : m.quiet ? '（……終わっていた。……つぎは、もう少し、動いてみよう）' : m.n < 4 ? '（……やりきった。今夜は、胸をはって、ねむろう）' : m.n < 9 ? '（……いろいろあった。……でも、やりきった）' : '（……伝説を、作ってしまった。……でも、最後まで、いた）', 3); await E.wait(1.6);
}

// ================================================================ 言葉と体
async function talk(id) {
  if (Z.offer) { const r = await answer(id); if (r !== false) return; }
  if (Z.bye) { if (Z.watch) { Z.bowNow = Z.waved = true; return; } if (REPLY[id]) await guest(REPLY[id]); Z.reply = true; return; } // 遠くなったら、声のかわりに、手がかえってくる
  if (Z.asking) {
    if (id === 'kaikei' || id === 'onegai' && Z.ate) { Z.ask = 'bill'; if (Z.paid) { Z.ask = 'x'; await waiter('もう、いただいております'); await E.inner('（……二回、払うところだった）'); } else if (!Z.ate) { Z.ask = 'x'; Z.want = true; E.good('e.pay'); await waiter('お済みになりましたら、お持ちいたします'); } return; }
    if (id === 'arigato' || id === 'oishii') { Z.ask = 'x'; if (Z.ate) await thanks(); else await waiter('おそれいります。シェフに伝えます。……今夜、ねむれなくなると思います'); return; }
    const T0 = { onegai: '……と、申しますと？', nigate: '……お会計が、でございますか？', sekihazusu: 'はい。化粧室は、右奥でございます', name: '……はい。もう、おすわりでございます', kanpai: 'わたくしは、仕事中でございまして……' }[id]; if (T0) { Z.ask = 'x'; if (id === 'sekihazusu') Z.excused = true; await waiter(T0); return; }
  }
  const clerkHere = Z.hall && near(cast.cloak, 2.9);
  switch (id) {
    case 'kaikei':
      if (Z.paid) { await E.inner('（もう払った。……二回払うところだった）'); return; } if (Z.billing) { await E.inner('（もう、目の前に来ている）'); return; }
      if (!seated()) { if (near(cast.maitre, 4) || E.me.z > 0) { E.good('e.pay'); Z.toDesk = true; return; } await waiter('お席でも、受付でも、うけたまわります'); return; }
      E.good('e.pay'); mv(cast.waiter, 'nod', 1); if (!Z.ate) { Z.want = true; await guest('あ……いそいで食べますね'); return; } muse(); order(); return;
    case 'sumimasen': if (seated() && !Z.billing) { called(); return; } if (clerkHere) { E.bg(Z.claim()); return; } if (!seated() && near(cast.maitre, 3)) { await maitre('はい。いかがなさいましたか'); return; } return false;
    case 'onegai': if (clerkHere) { E.bg(Z.claim()); return; } if (!seated() && !Z.paid && !Z.billing && near(cast.maitre, 3)) { E.good('e.pay'); Z.toDesk = true; return; } return false;
    case 'name': if (clerkHere) { E.bg(Z.claim()); return; } await (Z.hall ? maitre('はい、存じております。……もう、お帰りですが') : guest('……もう、すわっていますよ')); return;
    case 'arigato': case 'oishii': if (seated() && (Z.ate || Z.billing) && (Z.near || near(cast.waiter, 2))) { await thanks(); return; } if (!seated() && (Z.gone || Z.hall)) return thanks(); if (Z.near) { mv(cast.waiter, 'bow', 0.3); await waiter('おそれいります'); return; } if (seated()) { mv(cast.guest, 'nod', 1); await guest(id === 'oishii' ? pick(['ほんとうに。……お皿まで、おいしそうです', 'ええ。おいしいと、だまってしまいますね']) : 'こちらこそ。……急に、どうしました？'); return; } return false;
    case 'sekihazusu': if (!seated()) return false; if (Z.billing) { await guest('え……お会計を、残して？'); return; } Z.excused = true; await guest('はい、ごゆっくり'); return;
    case 'nani': if (Z.fold && Z.open && !Z.took) { await (Z.desk ? maitre : guest)('……お会計、だと思います'); return; } if (Z.kind && Z.near && !Z.ate) { Z.ask = 'nani'; await waiter(MENU[Z.kind][1]); return; } if (seated() && Z.course && !Z.ate) { await guest('……名前より、おいしいです'); return; } return false;
    case 'nigate': if (Z.billing) { await E.inner('（……苦手な物。それは、いま、目の前にある）'); return; } if (seated()) { await guest('……？　もう、お皿は空ですよ'); return; } return false;
    case 'kanpai': if (seated() && Z.sips) { Z.cheers = true; await guest('コーヒーで？　……いいですね、乾杯'); return; } return false;
    case 'fufu': if (seated() && Z.hot) { ply('blow'); Z.hot = false; mv(cast.guest, 'react', 'glance'); await E.inner('（ふうふうしてしまった。……湯気が、先に帰った）'); return; } return false;
    case 'dozo': if (Z.hall) { await guest('あ、すみません。……では、お先に'); return; } return false;
  }
  return false;
}
async function act(id) {
  if (id === 'stand') {
    if (Z.bye || Z.hall) return; if (!seated()) { if (Z.rising) Z.again = true; else Z.sitReq = true; return; } if (Z.rising) { Z.again = true; return; }
    if (Z.billing) return half('（……会計が、まだ途中だ。これでは、にげる人だ）'); if (!Z.ate && !Z.excused) { Z.half0 = true; return half('（……まだ、デザートの途中だ）'); } Z.standReq = true; return;
  }
  if (id === 'bow') { Z.bowNow = Z.reply = true; if (Z.offer) { await answer('bow'); return; } if (Z.asking && Z.ate && !Z.paid) { Z.ask = 'bill'; return; } if (Z.bye) { if (!Z.watch) mv(cast.guest, 'bow', 0.4); return; } if (seated()) { mv(cast.guest, 'nod', 1); return; } const d = [cast.maitre, cast.cloak, cast.waiter].find(q => near(q, 3)); if (d) { if (Z.hall) Z.bowed = true; toMe(d); mv(d, 'bow', 0.6); } return; }
  if (id === 'hand') { if (Z.offer) { await answer('hand'); return; } if (Z.bye) { myWave(); if (Z.watch) Z.bowNow = Z.waved = true; else Z.reply = true; return; } if (seated()) { called(); return; } if (near(cast.maitre, 3)) await maitre('……はい、こちらに'); }
}
/** 給仕と目が合うと、来てくれる */
async function eyes() {
  let t = 0, c = 0, px = 0, pz = 0; for (;;) { await E.wait(0.15); if (Z.gone || Z.bye) return; if (Z.trip && !Z.paid && !Z.billing && !Z.excused && E.me.z < -0.6 && Math.hypot(E.me.x - px, E.me.z - pz) > 0.06) Z.wander += 0.15; px = E.me.x; pz = E.me.z; c += 0.15; const w = cast.waiter; if (Z.staff !== 'away') { t = 0; continue; } if (c > 8) c = 0; else if (c > 5.5) w.look = view.pos; else if (t < 0.5) w.look = null;
    if (seated() && Z.ate && !Z.billing && !Z.paid && E.looking(w.head, 9)) { t += 0.15; if (t > 0.6) w.look = view.pos; if (t > 1.5) { t = 0; called(); } } else t = 0; }
}

// ================================================================
/** お題と、その場のボタン（guide.js） */
const coatDone = () => !!st('e.coat') || !deposited();
/** 決まった道を、歩いて行く */
const stroll = async path => { E.mode('still'); for (const p of path) { E.bg(E.face([p[0], E.me.h - 0.1, p[1]], 0.35)); await E.goTo(p, Math.max(0.1, E.dist(...p) / 2)); } E.mode('walk'); };
const insertCard = async () => { if (!Z.open) { E.doTap('x.bill'); await E.wait(0.5); } if (!Z.cardIn) await E.doDrag('x.card', { over: 'x.bill' }); };
/** マナーの分かれ道（guide.js の ask） */
function asks() {
  const G = X.guide, A = id => G?.asked(id); if (!G) return null;
  if (Z.bye) return !Z.gone2 && Z.watch && !A('bye') ? { id: 'bye', q: '駅の前。ミナトさんが、ふり返った。\nどうする？', moves: [
    { id: 'again', label: '手をふって「また、さそっていいですか？」', ok: true, title: 'さいごは、相手の目を見て', ex: '「楽しかった」と「また」は、その場で言うのがいちばん。家に着いたら、短いお礼のメッセージも。', run: async () => { mem.again = true; E.doAct('hand'); await E.wait(0.8); await E.say(null, 'あなた', 'また、さそっていいですか？'); await guest('……はい！'); } }, { id: 'phone', label: 'もう、スマホを見ている', did: '別れぎわに、もうスマホを見ていた', title: 'さいごは、相手の目を見て', ex: 'ふり返った時に、だれもこちらを見ていないと、さみしい。見えなくなるまで、見送る。', max: 14, run: () => play1(X, ['g', '……おやすみなさい。……あの。……もしもーし'], { sfx: 'crow', pop: 'ひゅう〜〜' }, ['in', '（顔を上げたら、もう、だれもいなかった）']) }, { id: 'review', label: '「今日のわたし、何点でした？」', did: '別れぎわに、採点をせまった', title: 'さいごは、相手の目を見て', ex: '点数を聞くより、「楽しかった」と伝える。答えは、次も会えるかでわかる。', max: 14, run: () => play1(X, ['me', '今日のわたし、何点でした？'], ['g', '……今、62点になりました'], { hit: 'gag' }) }] } : null;
  if (Z.offer && !A('offer')) return { id: 'offer', now: true, q: 'さそったのは、あなた。\nミナトさんが「わたしも、半分出します」。どうする？', moves: [
    { id: 'mine', label: '「ありがとう。今日は、わたしに」', ok: true, talk: 'arigato', max: 12, title: '気持ちを受け取って、ひとこと', ex: 'だまって首をふるより、お礼を言ってからのほうが、相手も気持ちよくごちそうになれる。' }, { id: 'half', label: '「じゃあ、半分ずつにしましょう」', ok: true, talk: 'onegai', max: 12, title: '割り勘でも、よい', ex: 'だれが払うかに、決まりはない。2人が気持ちよければ、それでよい。お店には「別々に」と先に伝える。' }, { id: 'calc', label: '「あなたは、パンを2つ食べたので……」', max: 16, run: async () => { await GAG.bean(X); E.doAct('hand'); }, did: '食べた物を、こまかく計算し始めた', title: '机の上で、計算大会をしない', ex: 'こまかい計算は、店を出てから。席では「今日は、わたしに」か「半分ずつ」で、さらりと。' }] };
  if (Z.billing && Z.laid && !Z.open && !Z.cardIn && !Z.took && !Z.desk && !Z.offer && !A('show')) return { id: 'show', pt: 'e.show', q: '二つ折りの中に、金額の紙が入っている。\nどうする？', moves: [
    { id: 'quiet', label: 'そっと見て、カードをはさむ', ok: true, max: 12, later: true, run: () => insertCard() }, { id: 'count', label: '指をさして、ゼロを数える', max: 14, run: async () => { E.doTap('x.bill'); await E.wait(0.8); E.doSwipe('x.bill', 'right'); await E.wait(3); }, did: '会計のゼロを、声に出して数えた', fix: () => insertCard() }, { id: 'show', label: '「見て、この金額！」と見せる', max: 14, run: async () => { E.doTap('x.bill'); await E.wait(0.8); await E.doDrag('x.bill', { p: [0.1, TY, -6.3] }); await E.wait(1.5); }, did: 'ミナトさんに、金額を見せてしまった', fix: () => insertCard() }] };
  if (Z.hall) return !Z.said && !Z.thanksAsk && !A('thanks') && coatDone() && !Z.door ? { id: 'thanks', pt: 'e.thanks', q: 'お店の人が、見送ってくれる。\nどうする？', moves: [
    { id: 'thanks', label: '「おいしかったです」と言う', ok: true, talk: 'oishii', max: 9 }, { id: 'mute', label: 'だまって、ドアへ', soft: true, max: 14, run: () => play1(X, { sfx: 'stepWood', wait: 0.5 }, ['クローク', '（……お口に、合わなかったのかしら）'], ['厨房の奥', '（……しゅん）']), did: 'だまって、店を出ようとした' }, { id: 'score', label: '「まあまあでした」', soft: true, max: 18, run: () => GAG.soso(X), did: 'お店の人に、点をつけた', ex: '感想は、よかった所だけで、じゅうぶん。作った人にも、運んだ人にも、ひとことお礼を。' }] } : null;
  if (!seated()) return E.me.mode === 'walk' && !Z.rising && Z.paid && Z.ate && !Z.trip && !Z.gone && E.dist(...UP) < 0.4 && !A('stand') ? { id: 'stand', now: true, pt: 'e.stand', q: 'いすを、引いてもらった。\nどちらがわへ、出る？', moves: [
    { id: 'left', label: 'いすの、左がわへ', ok: true, max: 9, later: true, run: () => stroll([[-0.75, -5.15], [-0.82, -3.85]]) }, { id: 'right', label: 'いすの、右がわへ', soft: true, max: 9, run: () => stroll([[0.75, -5.15], [0.82, -3.85]]), did: 'いすの右がわへ、出た' }, { id: 'back', label: 'いすごと、うしろへ下がる', soft: true, max: 18, run: () => GAG.screech(X), did: 'いすごと、ずるずる下がろうとした' }] } : null;
  if (E.get('x.coffee') && (Z.sips || Z.empty) && !Z.billing && !Z.asking && !A('spoon')) return { id: 'spoon', pt: 'e.spoon', look: [0.27, 0.78, -5.95], q: 'コーヒーに砂糖を入れて、まぜた。\nスプーンは、どこに置く？', moves: [
    { id: 'back', label: '受け皿の、カップの向こう側', ok: true, max: 6, run: () => { ply('forkPut', { volume: 0.4 }); } }, { id: 'in', label: 'カップに、さしたまま飲む', soft: true, max: 14, run: async () => { ply('sipQuiet'); await E.wait(0.4); UI.pop?.('ぷすっ'); shake(0.4); ply('forkPut'); mv(cast.guest, 'react', 'wince'); await guest('……目、だいじょうぶですか？'); }, did: 'スプーンをさしたまま、コーヒーを飲んだ' }, { id: 'lick', label: 'なめて、きれいにして机の上', soft: true, max: 14, run: async () => { UI.pop?.('ぺろん'); await guest('……洗いものまで、手伝うんですね'); }, did: 'スプーンをなめて、机に置いた', ex: 'スプーンは、口に入れない。ぬれたまま、受け皿に置いてよい。' }] };
  if (Z.ate && !Z.paid && !Z.billing && !Z.asking && !A('pay')) return { id: 'pay', pt: 'e.pay', q: '料理は、全部終わった。会計をしたい。\nどうする？', moves: [
    { id: 'seat', label: '席で合図して、「お会計を」', ok: true, max: 9, talk: 'kaikei' }, { id: 'desk', label: '立って、レジをさがしに行く', max: 14, run: () => play1(X, { sfx: 'chairPull', v: 1, react: 'surprise' }, ['g', '……え。にげるんですか？'], ['w', '……お客様！ お会計が！'], { hush: 1.4, pop: 'ざわ…ざわ…' }), did: 'レジをさがしに、食堂へ出て行こうとした', fix: () => E.doTalk('kaikei') }, { id: 'cross', label: '指で「×」を作って見せる', soft: true, max: 18, run: () => GAG.cross(X), did: '両手の指で、「×」を作った', ex: '居酒屋では通じることもある。レストランでは、目を合わせて「お会計をお願いします」。', fix: () => E.doTalk('kaikei') }] };
  if (Z.paid && Z.ate && !Z.billing && /^lap/.test(napkin()) && Z.back && !A('napkin')) return { id: 'napkin', pt: 'e.napkin', q: '会計が、すんだ。店を出る。\nひざのナプキンは、どうする？', moves: [
    { id: 'loose', label: '軽くまとめて、机の上に', ok: true, later: true, run: () => D.setNapkin('table') }, { id: 'neat', label: 'きっちりたたんで、机の上に', ok: true, later: true, run: () => D.setNapkin('neat'), ex: '机の上なら、よい。ただ、きれいにたたみすぎると「おいしくなかった」の合図、という話もある。軽くまとめるくらいで、ちょうどよい。' }, { id: 'seat', label: 'いすの上に置く', run: () => D.setNapkin('seat'), did: 'ナプキンを、いすに置いて帰ろうとした', ex: 'いすの上は「まだ、もどってきます」の合図。帰る時は、机の上に。', fix: () => D.setNapkin('table') }] };
  return null;
}
function guide() { const g = task(); if (g) { g.ask = asks(); if (seated()) g.touch = /^x\.(?!card|bill)/; } return g; }
function task() {
  if (!E || !Z.g) return null; const A = id => X.guide?.asked(id), w = (id, label) => ({ id: 'w.' + id, label, talk: id }), a = (id, label) => ({ id: 'a.' + id, label, run: () => { E.doAct(id); } }), tap = (id, t, label) => E.get(t)?.on && ({ id, label, run: () => { E.doTap(t); } }), nap = napkin();
  if (Z.bye) return Z.gone2 ? null : { id: 'bye', goal: 'ミナトさんを、見送れ！', moves: Z.watch ? [A('bye') && a('hand', '手をふる')] : [a('bow', 'おじぎをする'), w('arigato', 'ありがとうございます')] };
  if (Z.offer) return { id: 'offer', side: true, goal: '「わたしも出します」に、こたえろ！', moves: [] };
  if (Z.billing) { if (!Z.laid || Z.took && !Z.back) return { id: 'pay', goal: '会計を、スマートにすませろ！', moves: [] }; return { id: 'pay', goal: '会計を、スマートにすませろ！', moves: Z.cardIn || Z.offer ? [] : [!Z.open && Z.desk && tap('open', 'x.bill', '金額を、そっと見る'), E.get('x.card') && { id: 'card', label: 'カードを、はさむ', run: () => E.doDrag('x.card', { over: 'x.bill' }) }] }; }
  if (Z.hall) return { id: 'leave', goal: 'わすれずに、店を出ろ！', moves: [tap('coat', 'x.coat', 'コートを受け取る') || tap('coat2', 'x.coat2', 'コートを受け取る'), !E.get('x.coat')?.on && !E.get('x.coat2')?.on && !coatDone() && (E.dist(2.3, 2.2) < 2 ? !Z.tix && { id: 'ct', label: '番号札を出す', run: () => { Z.tix = true; E.doTap('x.counter'); } } : { id: 'go', label: 'クロークへ', run: () => stroll([[1.2, 2.2]]).then(() => E.face([2.8, 1.2, 2.2], 0.3)) }), !Z.door && coatDone() && E.me.z < 3.2 && { id: 'go2', label: 'ドアの前へ', run: () => stroll([[0, 3.6]]).then(() => E.face([0, 1.4, 6], 0.3)) }, Z.door && E.me.z > 2 && E.me.z < 6 && { id: 'go3', label: '外へ出る', run: () => stroll([[0, 6.6]]) }, ...front({ 'x.door': () => !Z.door && 'ドアを開ける' })] };
  if (Z.standReq || Z.rising && seated()) return { id: Z.paid ? 'up' : 'pay', goal: Z.paid ? '席を、美しく立て！' : '会計を、スマートにすませろ！', moves: [] };
  if (!seated()) {
    if (Z.rising) return { id: 'up', goal: '席を、美しく立て！', moves: [] }; const goal = Z.paid && Z.ate && !Z.trip ? { id: 'up', goal: '席を、美しく立て！' } : { id: 'pay', goal: '会計を、スマートにすませろ！' }, off = E.dist(...UP), out = x => async () => { await E.goTo([x, -5.15], 0.6); await E.goTo([x * 1.1, -3.85], 0.8); };
    if (off < 0.4) return { ...goal, moves: [{ id: 'l', label: 'いすの左へ、出る', run: out(-0.75) }, goal.id === 'pay' && a('stand', 'すわり直す')] };
    if (Z.gone) return { id: 'walk', goal: '入口まで、歩け！', moves: E.me.z < 0.3 ? [{ id: 'go', label: '入口へ、歩く', run: () => stroll([...(E.me.z < -4 ? [[E.me.x < 0 ? -0.8 : 0.8, -3.6]] : []), [0, -1.3], [0, 0.9]]) }] : [] }; return { ...goal, moves: [!Z.paid && near(cast.maitre, 4) && w('kaikei', '「お会計を、お願いします」'), off < 1.4 && goal.id === 'pay' && a('stand', 'すわる')] };
  }
  const c = Z.course; if (c && !Z.empty && !Z.ate) {
    const h = holding(), full = D.chewing; return { id: 'sweet', goal: 'デザートを、味わえ！', touch: touchEat('cake'), moves: h.length ? [{ id: 'eat', label: full ? 'もぐもぐ……' : 'ひと口、食べる', off: full, run: () => h.some(k => /spoon/.test(k)) ? H.spoon() : H.bite(0.25) }, tap('cof', 'x.coffee', '') && { id: 'cof', label: 'コーヒーを飲む', end: true, run: () => E.doDrag('x.coffee', { self: 1, sec: 0.8 }) }] : [D.tool('dessertfork') && { id: 'fk', label: 'フォークとスプーンを持つ', run: () => H.take('dessertfork', 'dessertspoon') }, w('nani', '「これは何ですか？」')] };
  }
  if (Z.empty && !Z.ate) return { id: 'sweet', goal: 'デザートを、味わえ！', touch: touchEat('cake'), moves: [...(holding().length ? restMoves(holding().length > 1) : []), E.get('x.coffee') && { id: 'cof', label: 'コーヒーを飲む', end: true, run: () => E.doDrag('x.coffee', { self: 1, sec: 0.8 }) }] };
  if (!Z.ate) return { id: 'wait', side: true, goal: 'デザートを、待て！', moves: [E.get('x.crumbs')?.swipe && { id: 'sw', label: 'パンくずを、手ではらう', end: true, run: () => { E.doSwipe('x.crumbs', 'right'); } }] };
  if (Z.asking) return { id: 'pay', goal: '会計を、スマートにすませろ！', moves: [w('kaikei', '「お会計を、お願いします」'), w('arigato', '「ありがとうございます」')] };
  if (!Z.paid) return { id: 'pay', goal: '会計を、スマートにすませろ！', moves: A('pay') ? [w('kaikei', '「お会計を、お願いします」')] : [] };
  return { id: 'up', goal: '席を、美しく立て！', sub: 'わすれ物に、気をつけて', moves: [Z.back && !Z.pocket && tap('card', 'x.card', 'カードを、しまう'), tap('bag', 'x.bag', 'バッグを持つ'), tap('phone', 'x.phone', 'スマホを持つ'), (!/^lap/.test(nap) || A('napkin')) && a('stand', '席を立つ')] };
}

export default {
  guide, id: 'exit', name: '会計と見送り', clock: 20 * 60 + 35,
  async start(x) {
    X = x; ({ E, D, UI, snd, rest, cast, mem } = X); mem.coat ??= 'cloak'; mem.ticket ??= 3 + (Math.random() * 40 | 0); mem.bag ??= 'small'; for (const k of ['split', 'dash', 'magic', 'lost', 'left', 'coatRun', 'offer', 'sendoff', 'lastWord', 'farWord', 'sigh']) delete mem[k];
    Z = { g: group(S), staff: 'away', lost: [], deskY: 1.09, wander: 0 }; E.place('rest', { p: SEAT, yaw: 0, pitch: -0.2 }); E.mode('sit'); E.rate = 0.12; rest.set('chairMe', 0); rest.set('chairGuest', 0); rest.set('door', 0); rest.set('curtain', 1);
    D.begin(X); D.standing = false; D.current?.clear(); D.guest.clear(); D.setBread(false); for (const o of [D.breadPlate, D.show, D.glasses.wine, D.glasses.champagne, D.gglass.wine, D.gglass.champagne, D.gs.children[0]]) o.visible = false; if (!D.tools.length) D.lay('A'); for (const t of [...D.tools]) if (!/^dessert/.test(t.kind)) D.removeTool(t); for (const k of ['dessertfork', 'dessertspoon']) if (!D.tool(k)) D.addTool(k); D.guestTake(['fishfork', 'fork', 'knife', 'fishknife', 'soupspoon']); await D.setNapkin('lap', 0.01); E.arm('e.napkin');
    const g = cast.guest; g.root.visible = true; if (!g.seated) await lim(mv(g, 'sit', true), 1); mv(g, 'clearTools'); if (!g.lapped) mv(g, 'napkin', 'lap'); const w = cast.waiter, m = cast.maitre, k = cast.cloak; w.put(...WAIT, PI / 2); m.put(-1.0, 1.35, 0.3); k.put(2.82, 2.2, -PI / 2); cast.somm.put(-5.0, -7.9, PI / 2);
    snd?.ambience?.('hall'); snd?.piano?.(true); snd?.chatter?.(0.6); belongings();
    D.on('drop-tool', ({ kind }) => { if (!Z.empty && seated()) job(async () => { await E.wait(2); await go(cast.waiter, ...SIDE, 1.45); D.removeTool(kind); if (!Z.empty) D.addTool(kind); ply('forkPut'); await waiter('新しい物を、お持ちしました'); await leave(); }); });
    D.on('napkin', ({ state }) => { if (state === 'table' && Z.paid && !Z.gn) { Z.gn = true; mv(cast.guest, 'napkin', 'table'); } });
  },
  async run() {
    E.onTalk = talk; E.onAct = act; E.bg(dessert()); E.bg(eyes());
    for (;;) { // すわっている → 立つ → もどる か 入口へ。会計も、立つのも、自分から。長く止まったら、まわりが自然に動く
      let n = 0; Z.standReq = false;
      while (!Z.standReq) {
        E.idle = 0; await E.until(() => Z.standReq || E.idle > 45 && Z.ate && !Z.billing && Z.staff === 'away'); if (Z.standReq) break; n++;
        if (!Z.paid) { if (n === 1) await guest(pick(['……夜景、さっきより明るくなりましたね', '……となりの席の人たち、よく笑いますね'])); else { await job(async () => { await go(cast.waiter, ...SIDE); await waiter('おそれいります。そろそろ、閉店のお時間で……'); await bring(); }); n = 0; } }
        else if (n === 1) { mv(cast.guest, 'napkin', 'table'); await guest('……そろそろ、行きましょうか'); } else { await waiter('おいすを、お引きいたしましょうか'); Z.standReq = true; }
      }
      Z.standReq = false; await rise(); if (await roam() === 'gone') break;
    }
    await foyer(); await street();
  },
  end() {
    E.clear('x.'); Z.g?.removeFromParent(); Z.bye = true; if (C.sen) C.sen.root.visible = false; UI.setAct?.('stand', { label: '立つ', icon: 'stand' }); for (const k of ['door', 'chairMe', 'chairGuest']) rest.set(k, 0); D.standing = false; cast.reset?.(); E.rate = 0; E.onTalk = E.onAct = null;
  },
  bot,
};

// ================================================================ 画面なしの試し
async function bot(x, mode) {
  const e = x.E, w = s => e.wait(s), on = id => e.get(id)?.on, till = (f, s = 60) => e.until(f, s), ok = mode === 'ok', path = async (...p) => { for (const q of p) await e.goTo(q); }; if (mode === 'idle') return;
  await till(() => Z.course, 90); await w(2); if (!ok) { e.doAct('stand'); await w(3); } for (let i = 0; i < 12 && !Z.empty; i++) await Z.course.sim({}); x.D.hold('dessertfork'); x.D.putDown('dessertfork', 4); if (Z.course.used.has('dessertspoon')) x.D.putDown('dessertspoon', 4.3);
  await till(() => on('x.coffee'), 40); await e.doDrag('x.coffee', ok ? { self: 1 } : { self: 1, fast: 1 }); await w(2); await till(() => Z.ate, 120); await w(9);
  if (ok) {
    e.doTalk('kaikei'); await till(() => on('x.card'), 60); await w(1); e.doTap('x.bill'); await till(() => Z.offer, 12); e.doTalk('arigato'); await w(5); await e.doDrag('x.card', { over: 'x.bill' }); await w(1); e.doTap('x.bill'); await till(() => Z.paid, 90); await w(1); e.doTap('x.card'); e.doTap('x.bag'); await w(2); await e.doDrag('napkin', { p: [-0.3, 0.74, -5.65] }); await w(3); e.doAct('stand'); await till(() => e.me.mode === 'walk' && !Z.rising, 20); await w(1);
    await path([-0.75, -5.19], [-0.8, -3.4], [0, -1], [0, 0.8]); await till(() => Z.hall, 20); await path([1.2, 2.2]); await e.face([2.8, 1.3, 2.2]); e.doTap('x.counter'); await till(() => on('x.coat'), 60); await w(1); e.doTap('x.coat'); await w(2); e.doTalk('arigato'); await w(5);
  } else if (mode === 'away') { // 「席を外します」→ 受付でそっと払う → もどって、すわる → いっしょに帰る
    e.doTalk('sekihazusu'); await w(3); e.doAct('stand'); await till(() => e.me.mode === 'walk' && !Z.rising, 20); await path([-0.75, -5.19], [-0.8, -3.4], [0, -1], [-0.3, 1.0], [-0.75, 1.9]); e.doTalk('kaikei'); await till(() => on('x.card'), 60); await e.face([-1.3, 1.05, 1.8]); await w(3); e.doTap('x.bill'); await w(3); await e.doDrag('x.card', { over: 'x.bill' }); await till(() => Z.paid, 60); await w(2); e.doTap('x.card');
    await path([0, 0.8], [0, -1], [-0.8, -3.4], [-0.6, -5.19], UP); e.doAct('stand'); await till(seated, 20); await w(14); await e.doDrag('napkin', { p: [-0.3, 0.74, -5.65] }); e.doTap('x.bag'); await w(2); e.doAct('stand'); await till(() => e.me.mode === 'walk' && !Z.rising, 20); await path([-0.75, -5.19], [-0.8, -3.4], [0, -1], [0, 0.8]); await till(() => Z.hall, 20); e.doTalk('oishii'); await w(6); await path([1.2, 2.2]); e.doTalk('sumimasen'); await till(() => on('x.coat'), 60); await w(1); e.doTap('x.coat'); await w(2);
  } else if (mode === 'mess') { // でたらめに、さわりつづける
    const T1 = ['kaikei', 'onegai', 'arigato', 'sumimasen', 'nani', 'sekihazusu', 'dozo', 'nigate', 'kanpai', 'fufu', 'name', 'oishii'], W = [[0, -1], [0, 0.8], [0, 2], [0, 3.6], [-0.75, 1.9], [1.2, 2.2], [-0.8, -3.4], [0, -5.19], [-0.75, -5.19], [4, -7]];
    while (!Z.bye) { const q = Math.random(); if (q < 0.3) e.doTalk(pick(T1)); else if (q < 0.5) e.doAct(pick(['stand', 'bow', 'hand', 'stand'])); else if (q < 0.7) { const t = pick([...e.things.values()].filter(z => z.on && z.o)); if (t) { if (t.tap && chance(0.5)) e.doTap(t.id); else if (t.swipe) e.doSwipe(t.id, 'right'); else if (t.drag) await e.doDrag(t.id, pick([{ self: 1 }, { up: 1 }, { over: 'x.bill' }, { p: [0, 0.74, -6.3] }, { out: 1 }, { p: [-0.3, 0.74, -5.65] }])); } } else if (e.me.mode === 'walk' && !Z.rising && !Z.billing) { const p = pick(W); await e.goTo(p); if (e.me.z > 3.4 && on('x.door')) { e.doTap('x.door'); await w(1.2); await e.goTo([0, 6.6]); } } await w(0.4 + Math.random() * 3); }
  } else {
    await e.doDrag('napkin', { p: [-0.3, 0.74, -5.65] }); await w(1); await e.doDrag('napkin', { out: 1, p: [0.9, 0.74, -5.6] }); await w(1); e.doAct('stand'); await till(() => e.me.mode === 'walk' && !Z.rising, 20); await path([0.75, -5.19], [0.8, -3.4], [0, -1], ...[...Array(9)].flatMap(() => [[2, -2], [-1.5, -2]]), [0, -1], [0, 1.2], [0.2, 3.3]); await till(() => on('x.card'), 60); await path([-0.75, 2.45]); await e.face([-1.42, 1.05, 2]); await w(1); e.doTap('x.bill'); await w(3); e.doSwipe('x.bill', 'right'); await w(6); await e.doDrag('x.card', { over: 'x.bill' }); await till(() => Z.paid, 60); await w(3);
    await path([0, 0.8], [0, -1], [0.8, -3.4], [0.8, -4.6]); await w(14); await path([0.8, -3], [0, -1], [0, 0.8]); await till(() => Z.hall, 20); await w(6);
  }
  await path([0, 3.6]); await e.face([0, 1.5, 6]); e.doTap('x.door'); await till(() => Z.door, 10); await w(1.5); await path([0, 6.6]); await till(() => Z.bye, 60); await e.face([0.7, 1.4, 7.7]); await till(() => Z.watch, 60); if (ok) for (let i = 0; i < 6; i++) { await w(2.5); e.doAct(i % 2 ? 'bow' : 'hand'); }
}
