// 本番モード：注文と乾杯。席についた所から、料理が来る直前まで（要所 s.napkin s.fold o.*）
// 流れは run()。プレイヤーの動きは onTalk / onAct / さわる物 / dine.js の出来事が受けて、S に書く。run はそれを待つ。
// 待っている間は life() が、店の小さな動きと、ひとことを出す（何も起きない時間は、長くて6秒）。
import { fewest } from './guide.js';
import { GAG, act as play1 } from './gags.js';
import { group } from '../toon.js';
import { shake, onFrame } from '../core.js';
import { sign } from '../set-restaurant.js';
import { note } from './engine.js';
import { H } from './hands.js';
import * as T from './table.js';

const TY = 0.74, STBY = [-1.75, -8.35], TALK = [-0.82, -7.2], SOMM_TALK = [0.82, -7.1], CELLAR = [2.0, -8.0];
const any = a => a[Math.random() * a.length | 0], kindOf = a => typeof a === 'string' ? a : a?.kind ?? a?.t ?? null;
/** まだ無い動きを呼んでも止まらない */
const call = (o, f, ...a) => { try { return o?.[f]?.(...a); } catch (e) { console.error(f, e); } };

// ---------------------------------------------------------------- メニューの中身
// ノワ＝くるみ。日本語では書いていない（聞くか、知っているかしないと、気づかない）。tell は本当の意味だけを言う
const D1 = {
  veloute: { name: 'ヴルーテ・クレシー', sub: 'なめらかに、しあげました', guess: ['（ヴルーテ・クレシー……人の名前だな。貴族の）', '（ヴルーテさんと、クレシーさん……共作か？）'], tell: ['ヴルーテは「ビロードのような」。クレシーは、にんじんで名高い、土地の名です', 'つまり、にんじんの、なめらかなスープ。……貴族では、ございません'] },
  sole: { name: '舌びらめのムニエル ブール・ノワゼット', sub: '骨つきで、まるごと1ぴき', guess: ['（ブール……プール？ 魚だけに？）', '（ノワゼット……3人組の、歌手にいそうだ）'], tell: ['ムニエルは「粉屋さん風」。粉をはたいて、バターで焼きます。骨つきでございます', 'ノワゼットは、バターをこがした色の名。木の実は、入っておりません', 'こげる一歩手前で、毎晩、シェフが「今だ」と叫びます'] },
  meat: { name: '本日のお肉のロティ ソース・ノワ', sub: '牛か、かも。その日の、よいほうを', guess: ['（ソース・ノワ……何の、わ？）', '（ソースのわ……輪になって、かかっている？）'], tell: ['ロティは、かたまりのまま、じっくり焼くこと。半分は、待つ仕事でございます', '「ノワ」は、くるみ。くるみのソースを、おかけします'], noix: 1 },
  shrimp: { name: 'クルヴェットのグリエ シトロンの香り', sub: '手で、おめしあがりください', guess: ['（クルヴェット……車か？ 手で……？）', '（手で……？ この店で……？）'], tell: ['クルヴェットは、えび。グリエは、あみ焼き。シトロンは、レモンでございます', '続けて言いますと「えびのあみ焼き、レモンの香り」。……急に、海の家でございます', '殻つきですので、指を洗う水も、お持ちします'] },
  bar: { name: 'すずきのポワレ ソース・ヴァンブラン', sub: '皮は、ぱりっと', guess: ['（ヴァンブラン……必殺技だ。まちがいない）', '（すずきのポワレ……知り合いにいそうだ）'], tell: ['ポワレは、フライパンで、かりっと焼くこと。主役は、皮でございます', 'ヴァン・ブランは、白ワイン。……必殺技では、ございません'] },
  dessert: { name: '本日のデセール', sub: 'その時の、お楽しみ', guess: ['（デセール……出せる？ 何を？）', '（デザートの、字がたおれたのか？）'], tell: ['デザートのことでございます。もとは「食卓を片づける」という言葉から', '片づけたあとに、いちばんよい物が出る。……よく、できております'] },
};
const COURSE = { A: { name: '月のコース', sub: '全4皿。月のように、静かに', course: 'A' }, B: { name: '星のコース', sub: '全4皿。星のように、にぎやかに', course: 'B' } };
const LEADS = ['今夜は、ようこそ。\nどうぞ、いつもどおりに。\n（それが、いちばんむずかしい）', '今夜は、ようこそ。\nわからない言葉は、料理人の\n照れかくしです。', '今夜は、ようこそ。\nこの本に、値段はありません。\n（それが、いちばんこわい）'];
const pages = () => [
  { title: 'シェ・ドキドキ', lead: S.lead, items: [] },
  { title: 'こよいのコース　一', items: [COURSE.A, D1.veloute, D1.sole, D1.meat, D1.dessert] },
  { title: 'こよいのコース　二', items: [COURSE.B, D1.shrimp, D1.bar, D1.meat, D1.dessert] },
];
const DISHES = { A: ['meat', 'veloute', 'sole', 'dessert'], B: ['meat', 'shrimp', 'bar', 'dessert'] };

let S = null;
const fresh = () => ({ step: 'start', staff: null, visits: 0, coming: false, moving: 0, opened: 0, picked: null, point: null, asked: new Set(), whispered: false, told: false, called: null, shouts: 0, shoutAt: -99, t: 0, ordered: null, more: null, drink: null, raised: false, kanpai: false, clinked: false, touch: 0, touchAt: -99, speed: 0, toasted: false, poured: 0, lifted: false, nap: 'fan', sips: 0, swirl: 0, gone: 0, ok: 0, speech: null, books: [], off: [], hush: 0, last: null, used: new Set(), cue: new Set(), boom: null, yell: false, wait4: null, heard: false, bye: null, take: null, lead: any(LEADS), quiet: false, end: false, rnd: { guest: any(['A', 'B']), drink: any(['champagne', 'na']) } });

// ---------------------------------------------------------------- 人の動き
/** 歩く。人の担当の動きがなければ、すべって行く */
async function go(X, d, to, sp = 1.25) {
  if (!d?.root) return; if (!d.root.visible) call(d, 'put', -5.2, -7, Math.PI / 2);
  if (d.go) await safe(X, call(d, 'go', to[0], to[1], sp), 14); else d.root.position.set(to[0], 0, to[1]);
}
/** 人の動きを待つ。止まっても、先へ進む */
async function safe(X, p, max) { let done = false; X.E.bg(Promise.resolve(p).then(() => { done = true; }, () => { done = true; })); await X.E.until(() => done, max); }
const faceMe = (X, d) => X.E.bg(Promise.resolve(call(d, 'face', X.E.me.x, X.E.me.z)));
/** 席へ来る。over＝もう1人が歩いて帰っている間に、入れちがいで来る */
async function come(X, who, to, over) { const { E, cast } = X; await E.until(() => !S.staff && (over || !S.moving), 25); S.moving++; S.coming = true; S.visits++; const d = cast?.[who]; try { await go(X, d, to); } finally { S.moving--; S.coming = false; } S.staff = who; if (d) d.look = null; faceMe(X, d); await E.wait(0.25); return d; }
async function leave(X, who, to) { const d = X.cast?.[who]; S.staff = null; S.moving++; if (d) d.look = null; try { await go(X, d, to); } finally { S.moving--; } if (who === 'waiter') faceMe(X, d); }
const waiterSay = (X, t) => X.E.say(X.cast?.waiter, '給仕の人', t), sommSay = (X, t) => X.E.say(X.cast?.somm, 'ソムリエ', t), guestSay = (X, t) => X.E.say(X.cast?.guest, 'ミナトさん', t);
const staffSay = (X, t) => S.staff === 'somm' ? sommSay(X, t) : S.staff === 'waiter' ? waiterSay(X, t) : X.E.inner(t);
const react = (X, d, k, o) => X.E.bg(Promise.resolve(call(d, 'react', k, o)));
const everyone = (X, sec = 1.4) => X.E.bg(Promise.resolve(call(X.cast, 'stare', undefined, sec)));
/** 店じゅうが、しんとする／もとにもどる */
const still = X => { X.snd?.chatter?.(0); X.snd?.piano?.(false); }, stir = X => { X.snd?.chatter?.(0.6); X.snd?.piano?.(true); };
/** やらかしのあとの、ひとさわぎ。終わるまで、ほかの小さな動きは出ない */
const uproar = (X, f) => { const p = f().finally(() => { if (S.boom === p) S.boom = null; }); S.boom = p; X.E.bg(p); return p; };

// ---------------------------------------------------------------- 待っている間の、店の小さな動き（正解は言わない。見れば、わかる物はある）
const others = X => (X.cast?.others ?? []).filter(d => d.on && !d.busy && !d.bad && d.mate && !d.mate.bad), far = d => d.root.position.z < -8;
/** 目のはしに見えた事。画面の外で起きた事も、気づけるように */
const see = (X, t) => X.E.bg(X.E.inner(any([t].flat())));
const backTo = g => { if (g) g.look = g.partner ?? null; };
/** 奥の席の人が、給仕の人と目を合わせて、軽く手をあげる。給仕の人が、うなずく */
async function nearCall(X) {
  const { E, cast } = X, w = cast?.waiter, L = others(X).filter(far), d = L.find(q => q.root.position.x < 0) ?? L[0]; if (!d || !w?.root.visible || S.staff || S.moving) return false;
  S.moving++; d.busy = true; try { w.look = d.head; d.look = w.head; see(X, ['（奥の席の人と、給仕の人の、目が合った）', '（奥の席の人の手が、少しだけ上がった）']); E.bg(E.wait(0.7).then(() => { if (cast.guest && !S.staff) { cast.guest.look = d.head; return E.wait(1.3).then(() => backTo(cast.guest)); } })); await safe(X, call(d, 'gesture', 'wait', undefined, 0.7), 4); await safe(X, call(w, 'nod', 1), 1.5); } finally { S.moving--; d.busy = false; d.look = null; w.look = null; }
}
const pair = X => others(X).find(q => !q.mate.busy);
/** となりの2人の乾杯：目の高さに上げて、目を合わせる。音はしない */
async function nearToast(X) {
  const { E, cast } = X, d = pair(X), m = d?.mate; if (!d) return false; note('life', 'nearToast'); E.bg(E.wait(1.4).then(() => S.raised ? 0 : see(X, ['（となりの席の2人が、グラスを、目の高さに上げた）', '（となりの席の2人が、だまって、目を合わせている）']))); const g = cast?.guest;
  d.busy = m.busy = true; try { E.bg(E.wait(1).then(async () => { if (g && !S.raised && !S.kanpai) { g.look = d.head; await E.wait(1.5); backTo(g); } })); await safe(X, Promise.all([call(d, 'toast', 'wine'), call(m, 'toast', 'wine')]), 7); E.bg(Promise.all([call(d, 'putGlass'), call(m, 'putGlass')])); await E.wait(1); } finally { d.busy = m.busy = false; }
}
async function turnBook(X) {
  const { E, cast } = X, b = S.books[1]; if (!b || S.staff) return false; call(cast?.guest, 'lookAt', b); const r = b.rotation.y; await E.tween(0.5, k => { b.rotation.y = r + 0.9 * k; });
  await E.inner(any(['（ミナトさんが、メニューを、ななめから見ている）', '（横にしても、フランス語だった。……という顔だ）'])); await E.wait(0.6); await E.tween(0.5, k => { b.rotation.y = r + 0.9 * (1 - k); }); backTo(cast?.guest);
}
async function penReady(X) { const w = X.cast?.waiter; if (S.staff !== 'waiter') return false; X.snd?.play?.('pen', { volume: 0.4 }); see(X, ['（給仕の人のペンが、紙の上で、待っている）', '（ペンの先が、もう、紙にふれている）']); await safe(X, call(w, 'nod', 1), 1.5); faceMe(X, w); }
/** ソムリエの目が、3本のびんを順に見る */
async function eyeBottles(X) { const { E, cast, snd } = X, s = cast?.somm; if (S.staff !== 'somm' || !S.bottles) return false; see(X, '（ソムリエの目が、3本のびんを、順に見ていく）'); for (const k of ['champagne', 'na', 'water']) { const b = E.get('btl-' + k)?.o; if (!b || S.drink) break; s.look = b; await E.wait(0.55); } snd?.play?.('glassSet', { volume: 0.25 }); s.look = null; }
/** ソムリエの目：グラス → こちら。びんは、もう、つぐ形 */
async function eyeGlass(X) { const { E, D, cast } = X, s = cast?.somm; if (S.staff !== 'somm') return false; see(X, S.used.has(eyeGlassAgain) ? '（……ソムリエが、もう一度、グラスとこちらを見た）' : '（ソムリエが、グラスを見て、それから、こちらを見た）'); s.look = D.glasses.wine; if (cast.guest) cast.guest.look = D.glasses.wine; await E.wait(1.1); s.look = cast.guest?.partner ?? null; backTo(cast.guest); await E.wait(0.6); await safe(X, call(s, 'nod', 1), 1.2); }
// 目のはしの出来事と、心の声。どれも1回だけ
const MIND = {
  laugh: ['（となりの席が、静かに笑った。……わたしの事では、ない。たぶん）', '（笑い方まで、上品だ。……声が、しない）'],
  breeze: ['（ろうそくの火が、ゆれた。……わたしも、ゆれた）', '（ろうそくの火が、一度、消えかけて、もどった。えらい）'],
  think: ['（背すじを、のばしておこう。……のびすぎた）', '（くつの中の指まで、緊張している）', '（フォークが、全部、こちらを向いている）', '（ピアノの人と、目が合った。……合っていなかった）', '（まばたきの回数が、わからなくなってきた）'],
};
const mind = (X, k) => { const t = MIND[k].filter(q => !S.used.has(q))[0]; if (t) { S.used.add(t); see(X, t); } return !!t; };
const laugh = async X => { const d = others(X)[0]; if (!d || !mind(X, 'laugh')) return false; d.busy = true; try { d.look = d.mate.head; await safe(X, call(d, 'react', 'glad'), 2.5); } finally { d.busy = false; d.look = null; } };
const breeze = async X => { const { E, rest } = X; if (!mind(X, 'breeze')) return false; for (let i = 0; i < 3; i++) { call(rest, 'set', 'candle', 0); await E.wait(0.07); call(rest, 'set', 'candle', 1); await E.wait(0.13); } };
const think = async X => mind(X, 'think');
const shuffle = async X => { const g = X.cast?.guest; if (!g) return false; await safe(X, call(g, ...(S.step === 'toast' || S.take ? ['nod', 1] : ['idle'])), 3); };
const wet = () => S.drink === 'water', bub = () => S.drink !== 'water';
/** 場面の段ごとの小さな動き。関数＝動き、[だれ, せりふ, 条件]＝ひとこと。どれも1回だけ */
const LIVE = {
  menu: [nearCall, turnBook, ['g', 'この「・」は、よごれでしょうか'], ['g', '名前を見ているだけで、おなかがすきますね'], ['g', 'どれも、おいしそうで。……たぶん'], ['g', '月か、星か。……夜空みたいな、なやみですね'], ['g', '「本日の」だけは、読めました'], ['g', 'この紙、いい手ざわりです。……そこは、わかります']],
  order: [penReady, ['w', '迷う時間も、コースに入っております。……無料でございます'], ['w', '月は、スープと、骨つきのお魚。星は、手で食べるえびが、まいります'], ['g', '給仕の方の字、お上手ですね。……さかさまでも、わかります'], ['w', '料理の名は、わたくしも、3日かけて覚えました']],
  between: [['g', 'ナイフが、こんなに。……1人1本では、ないんですね'], ['g', '注文、できましたね。……もう、半分終わった気持ちです'], ['g', 'フォークの数だけ、いい事があると、聞きました。今、わたしから']],
  bottle: [eyeBottles, ['s', 'どれも、同じくらい、よく冷えております'], ['s', 'わたくしは、見ているだけで、しあわせでございます'], ['g', '3本とも、いい顔をしていますね'], ['g', 'いちばん小さい字まで読むと、くわしい人に、見えるそうです']],
  aperitif: [['g', '……つぐのが、おじょうずですね。わたしは、いつも半分こぼします'], ['g', 'いい音ですね。もう、おいしいです'], ['g', '泡が、みんな、上へ行きますね。見習いたいです', bub], ['g', 'しゅわしゅわ、言っています。……返事を、したくなりますね', bub], ['g', '……すきとおっていますね。わたしの予定表みたいです', wet], ['g', '今、息を、止めていました']],
  toast: [['g', '……のどが、鳴りました？ わたしです', () => !S.toasted], ['g', 'こういう時、何と言うか、昨日、10個考えました。……全部、わすれました', () => !S.toasted]],
  chat: [['g', '花まで、背すじが、のびていますね'], ['g', 'いすが、よすぎて、少し、えらくなってしまいました']],
  taste: [eyeGlass, ['s', 'いたんでいないか、見ていただくだけでございます'], ['g', '……見ているほうが、緊張します'], ['s', 'わたくしの鼻には、よい状態に思えます。……鼻には、自信がございます'], eyeGlassAgain],
  fill: [['g', 'グラスが多いと、えらくなった気がします'], ['g', '今の、かっこよかったです。……確かめる所が', () => S.ok >= 1 && !S.speech && !S.decline], ['g', 'ああいうの、わたしなら、つい「合格」と言ってしまいます', () => S.ok >= 1 && !S.speech && !S.decline], ['g', 'びんを、片手で。……わたしは、牛乳でも、両手です'], ['g', '音だけで、何杯でも、いけますね'], ['g', '一てきも、こぼれませんね。……わたしの、しょうゆと、ちがいます']],
  last: [['g', '厨房から、いい音がします'], ['g', '……さっきから、フォークが、こちらを見ています']],
};
async function eyeGlassAgain(X) { return eyeGlass(X); }
const SPARE = [think, laugh, shuffle, breeze], SAY = { g: guestSay, w: waiterSay, s: sommSay }, HERE = { g: () => true, w: () => S.staff === 'waiter', s: () => S.staff === 'somm' };
const HEARD = new Set(['say', 'inner', 'D', 'tap', 'swipe', 'act', 'talk', 'drag', 'life']);
/** 何も起きていない時間を数える。せりふの間は、数えない */
function hushed(X, dt) {
  const { E } = X, L = E.trail; for (let i = L.length - 1; i >= 0 && L[i] !== S.last; i--) { const e = L[i]; if (!HEARD.has(e.t)) continue; S.hush = e.t === 'say' ? -Math.min(4.6, Math.max(1.3, 0.7 + String(e.a[1] ?? '').length * 0.095)) : e.t === 'inner' ? -1.5 : 0; break; }
  S.last = L.at(-1) ?? null; if (E.drag || S.reading || E.talking) S.hush = 0; S.hush += dt;
}
async function life(X) {
  const { E } = X; let n = 0, was = ''; while (!S.end) {
    if (!await E.until(() => S.end || S.hush > 3.5 && LIVE[S.step] && !S.boom && !S.wait4 && !E.talking, 600)) continue; if (S.end) return;
    const open = LIVE[S.step].filter(a => !S.used.has(a) && (typeof a === 'function' || HERE[a[0]]() && (!a[2] || a[2]()))), acts = open.filter(a => typeof a === 'function'), says = open.filter(a => typeof a !== 'function');
    const a = (was === 'act' || !acts.length) && says.length && was !== 'say2' ? any(says) : acts[0] ?? SPARE[n++ % SPARE.length], act = typeof a === 'function'; S.hush = 0; if (!SPARE.includes(a)) S.used.add(a);
    if (!act) { was = was === 'say' ? 'say2' : 'say'; await SAY[a[0]](X, a[1]); continue; }
    const p = a(X); note('life', a.name); if (await p === false) { S.hush = 5; if (SPARE.includes(a) && n % SPARE.length === 0) await E.wait(0.3); } else { was = 'act'; S.hush = Math.min(S.hush, 0.5); }
  }
}
/** 手がかり：グラスの動きを見て、ミナトさんとソムリエの目や体が、先に動く。1回つかむごとに1回 */
function watch(X) {
  const { E, D, cast } = X, d = E.drag, id = d?.t.id; if (d) S.speed = Math.max(S.speed * 0.86, Math.hypot(d.sx, d.sy)); /* 直前の、指の速さ（px/秒） */ if (!d) { if (S.cue.size) S.cue.clear(); return; } if (!/^glass:(champagne|wine)$/.test(id)) return;
  const g = cast?.guest, s = cast?.somm, once = (k, f) => { if (S.cue.has(k)) return; S.cue.add(k); note('life', k); E.bg(f()); };
  if (id === 'glass:champagne' && S.step === 'toast' && S.poured && !S.toasted && g) {
    if (!S.sipped && !S.raised && !S.kanpai && d.self > 0.2 && D.glasses.champagne.lv > 0) once('early', async () => { g.look = d.t.o; g.set?.({ tilt: 0.12 }); await E.wait(1); g.set?.({ tilt: 0 }); backTo(g); }); // 「あれ？」と、グラスを目で追う
    const p = D.gglass.champagne, q = p?.getWorldPosition(d.w.clone()); if (!S.clinked && q && q.distanceTo(d.w) < 0.27) once('close', async () => { g.look = p; if (s) s.look = p; await E.wait(0.8); backTo(g); await E.wait(0.7); if (s && !S.staff) s.look = null; }); // 自分のグラスを見て、それから、目を見る
  }
  if (id === 'glass:wine' && S.step === 'taste' && s && d.self > 0.7 && D.glasses.wine.lv < 0.15 && D.glasses.wine.lv > 0) once('deep', async () => { s.look = D.glasses.wine; see(X, ['（ソムリエの体が、少し、前に出た）', '（ソムリエの目が、グラスの底を見ている）']); s.set?.({ bow: 0.12, tilt: 0.1 }); react(X, g, 'glance', { at: D.glasses.wine }); await E.wait(1); s.set?.({ bow: 0, tilt: 0 }); s.look = null; }); // びんを持ったまま、身を乗り出す
}

// ---------------------------------------------------------------- メニュー
function putBooks(X) {
  const { E, rest } = X, top = rest?.o?.table?.top;
  for (const [p, r] of [[[-0.165, 0.05, 0.36], 0.08], [[0.2, 0.05, -0.36], Math.PI + 0.1]]) { const b = T.menuBook([]); b.position.set(...p); b.rotation.set(0.26, r, 0, 'YXZ'); if (top) top.add(b); else { b.position.y += TY; b.position.z -= 6; rest?.g?.add(b); } S.books.push(b); }
  E.thing('menu', S.books[0], { tap: () => openMenu(X), reach: 1.6, first: 30 });
}
async function openMenu(X) {
  const { E, UI, snd, mem } = X; if (S.reading || S.end) return; S.reading = true; S.opened++; snd?.play?.('pageTurn'); let last = null;
  const onPick = it => { E.idle = 0; if (it.course) { S.picked = it.course; if (S.staff === 'waiter' && S.step === 'order') return 'close'; } else S.point = last = it; };
  try {
    if (S.auto) { await E.wait(1.5); if (S.auto !== 'idle') { onPick(any([D1.meat, D1.meat, D1.veloute, D1.dessert])); onPick(COURSE[mem.wantMenu ?? 'A']); } } else await UI.menuView(pages(), { onPick });
  } finally { S.reading = false; S.closedAt = S.t; E.idle = 0; }
  snd?.play?.('clothPut', { volume: 0.4 });
  if (S.staff === 'waiter' && S.step === 'order' && S.picked) { S.go = true; return; }
  if (S.opened === 1) await E.inner(last ? any(last.guess) : any(['（……半分くらい、読めなかった）', '（……カタカナなのに、読めない）', '（……日本語が、なつかしい）'])); else if (last && last !== S.lastPick) await E.inner(any(last.guess)); S.lastPick = last ?? S.lastPick;
}
/** ミナトさんが、小さな声で言う（家のメッセージと同じ中身） */
const whisper = X => S.whispering ??= S.whispered ? Promise.resolve() : murmur(X);
async function murmur(X) {
  S.whispered = true; const { E, cast, snd, mem } = X; snd?.play?.('whisper', { volume: 0.5 });
  if (S.told) return guestSay(X, any(['（小さな声で）……くるみの事、もう言ってくださったんですね', '（小さな声で）……くるみ、伝えてくださって、ありがとうございます']));
  if (cast?.guest) { cast.guest.set?.({ bow: 0.16 }); react(X, cast.guest, 'glance'); }
  await guestSay(X, any(['（小さな声で）……くるみだけ、苦手でして', '（小さな声で）……じつは、くるみが、だめなんです'])); await guestSay(X, mem.sawInfo ? any(['書きましたよね。言うほどの事でも、ないんですが', 'メッセージにも書いたのに、また言ってしまいました']) : any(['いえ、言うほどの事でも、ないんですが', 'あ、お気になさらず']));
  cast?.guest?.set?.({ bow: 0 }); if (cast?.guest && cast?.waiter && !S.staff) { cast.guest.look = cast.waiter.head; await E.wait(1.1); backTo(cast.guest); } // ちらっと、給仕の人の方を見る
}

// ---------------------------------------------------------------- 毎回変わる、短い昔話。q のあと、答えても、だまって聞いてもよい（by＝その言葉で答えた時だけ、a＝どちらでも合う続き）
const TALES = [
  { q: ['ゆうべ、メニューの予習を、したんです', '読めるようになったのは「本日の」だけでした'], a: ['2回も、出てきました。……むだに、なりませんでした'], by: { nani: 'フランス語の本です。……2ページ目で、朝でした' } },
  { q: ['家で、グラスを持つ練習を、してきました', '……麦茶で。とても、よい年の麦茶でした'], a: ['香りは、夏休みでした'], by: { oishii: 'ええ。冷蔵庫で、2日ねかせた物です' } },
  { q: ['今日のために、くつを、新しくしたんです', '中に、まだ、紙が入っています。……右だけ'], a: ['ぬぐ時を、ずっと、さがしているんですが'], by: { dozo: '……ここで、ですか？ がまんします' } },
  { q: ['席が、となりだったころ、楽しかったですね', 'あなたの引き出しから、いつも、おせんべいの音がして'], a: ['あの音で、3時が、わかりました'], by: { oishii: 'やっぱり。……音まで、おいしかったです' } },
  { q: ['このお店、前を通るたびに、中を見ていたんです', '今日は、中から、外を見ています'], a: ['……勝ちました'], by: { arigato: 'こちらこそ。……勝たせてもらいました' } },
  { q: ['予約の電話、緊張しませんでしたか', 'わたしは昔「お世話になっております」から始めて、', '店の人と、15分、お世話になりあいました'], a: ['予約は、できていませんでした'], by: { name: 'そう、それを、言いわすれたんです' } },
  { q: ['あなたの、はじめての企画、覚えていますか', '「雨の日に、ほめてくれる傘」'], a: ['……あれ、わたし、今でも、ほしいんです'], by: { arigato: 'いえ、本気です。雨の日は、だれも、ほめてくれません' } },
  { q: ['会議で「わかりません」と、言ってくれた日のこと', 'じつは、あの時、全員、わかっていなかったんです'], a: ['あの日から、みんな、聞けるようになりました'], by: { arigato: 'お礼を言うのは、こちらです。12人分' } },
  { q: ['エレベーターで、2人で、ずっと話しこんだ日', 'だれも、ボタンを、押していなくて'], a: ['10分、ずっと1階でしたね。……いい話でした'], by: { onegai: 'そう。その一言を、だれも、言わなかったんです' } },
  { q: ['忘年会で、あなたにもらった、けん玉', '毎晩、続けています'], a: ['じつは、今日も、持ってこようか、玄関で、3分まよいました'], by: { nani: 'けん玉です。……皿に、玉をのせる、上品な遊びです' } },
  { q: ['わたしの机の花に、毎朝、水をくれていましたね', '……あれ、造花なんです'], a: ['おかげで、社内で、いちばん元気でした'], by: { arigato: 'お礼は、花が言う所です' } },
  { q: ['まっ白なクロスを見ると、', 'つい、しょうゆの事を、考えてしまいます'], a: ['だいじょうぶ。今日は、来ない人です'], by: { nani: 'しょうゆです。……今日は、よばれていません' } },
  { q: ['いつか「すぐ読みます」と言って借りた本', '……まだ、12ページです'], a: ['いい所なんです。登場人物が、全員、起きた所で'], by: { dozo: 'では、あと30年ほど、お借りします' } },
  { q: ['今日、店の前を、2回、通りすぎたんです', '3回目に、あなたが見えて、ほっとしました'], a: ['散歩の人の顔を、していました'], by: { arigato: 'いえいえ。いい運動でした' } },
];
const REPLY = { onegai: ['はい。……何を、でしょう', 'おまかせください。何かは、あとで聞きます'], arigato: ['いえいえ、こちらこそ', '……照れますね'], dozo: ['では、続きを', 'おそれいります。では、続きを'], nani: ['……今のは、思い出話です', '思い出です。日替わりの'], oishii: ['まだ、話しか、出ていませんよ', '話が、ですか？ ……うれしいです'], name: ['ええ、存じています。長いつきあいです', 'はい。わたしは、よばれた者です'], kanpai: ['思い出に。……グラスは、そのままで', 'はい、昔のわたしたちに'], fufu: ['……今の話、熱かったですか', '……だれも、やけどしていませんよ'], kaikei: ['……この話は、ただです'], bow: ['……伝わりました', 'ふふ。首で聞くんですね'] };
/** 昔話を1つ。その言葉で答えたら、その言葉に返す */
async function tale(X) {
  const { E } = X, t = any(TALES); for (const [i, q] of t.q.entries()) { if (i === t.q.length - 1) { S.wait4 = t; S.heard = false; } await guestSay(X, q); }
  await E.until(() => !S.wait4, 2.6); if (!S.wait4) await E.until(() => S.heard, 7); S.wait4 = null; for (const a of t.a) await guestSay(X, a);
}
/** 話の返事。true＝話の返事になった */
async function answer(X, id) { const t = S.wait4; if (!t || !(t.by?.[id] || REPLY[id])) return false; S.wait4 = null; try { react(X, X.cast?.guest, 'glad'); await guestSay(X, t.by?.[id] ?? any(REPLY[id])); } finally { S.heard = true; } return true; }

// ---------------------------------------------------------------- 話す
async function onTalk(X, id) {
  const { E, cast } = X; if (await answer(X, id)) return true;
  switch (id) {
    case 'sumimasen': return shout(X);
    case 'nigate': return tell(X);
    case 'nani': return ask(X);
    case 'kanpai': if (!['toast', 'aperitif'].includes(S.step) || !S.poured) return false; if (S.toasted) { react(X, cast?.guest, 'glad'); return guestSay(X, any(['はい、乾杯。何回でも', '2回目も、いいものですね'])); } S.kanpai = true; return true;
    case 'onegai': case 'arigato':
      if (S.step === 'taste' && S.staff === 'somm') { S.ok++; return true; }
      if (S.step === 'bottle' && S.staff === 'somm') { if (id === 'onegai') S.drink ??= S.rnd.drink; else await sommSay(X, any(['おそれいります', 'とんでもございません'])); return true; }
      if (S.step === 'order' && S.staff === 'waiter' && !S.ordered) { if (id === 'arigato') { await waiterSay(X, 'おそれいります'); return true; } if (S.picked ?? S.suggest) { S.picked ??= S.suggest; S.go = true; } else { await waiterSay(X, any(['かしこまりました。……どちらを、でしょうか', '月のコースと、星のコースがございます'])); } return true; }
      if (S.step === 'more') { S.more = 'no'; return true; }
      if (S.staff) { await staffSay(X, any(['おそれいります', 'とんでもございません', 'ごゆっくり、どうぞ'])); return true; }
      if (id === 'arigato') { await guestSay(X, any(['いえいえ。こちらこそ', '？ ……どういたしまして'])); return true; } return false;
    case 'oishii':
      if (S.step === 'taste' && S.staff === 'somm') { if (S.sips) { await sommSay(X, 'おそれいります。……では、こちらで？'); S.ok += 0.5; } else await sommSay(X, '……まだ、おめしあがりでは'); return true; }
      if (S.toasted) { await guestSay(X, any(['ええ、すっきりしますね', 'ええ。乾杯のあとの一口は、特別です'])); return true; }
      await guestSay(X, any(['まだ、何も来ていませんよ', '……空気が、ですか？'])); react(X, cast?.guest, 'glad'); return true;
    case 'dozo': await guestSay(X, any(['では、いっしょに', 'いえいえ、そちらこそ'])); return true;
    case 'name': if (S.staff) { await staffSay(X, any(['はい。もう、おすわりでございます', '存じております。お席も、ここでございます'])); return true; } await guestSay(X, 'ええ、もう席ですよ'); return true;
    case 'kaikei': if (S.staff) { await staffSay(X, '……まだ、何もお出ししておりませんが'); react(X, cast?.guest, 'surprise'); return true; } await guestSay(X, 'もう、帰るんですか？'); return true;
    case 'sekihazusu': return leaveSeat(X);
    default: return false;
  }
}
/** 食事の前に、すませておく。いちばんよい時。歩く所は、暗転で短く */
async function leaveSeat(X) {
  const { E, UI } = X; if (S.staff || S.moving) { await staffSay(X, 'どうぞ、ごゆっくり'); }
  await guestSay(X, any(['はい、どうぞ。料理の前ですし', 'ええ、ごゆっくり'])); if (S.went || S.pouring || E.drag) { await E.inner('（……さっき、すませてきた）'); return true; }
  S.went = true; const m = E.me.mode; E.me.mode = 'still'; try { E.bg(UI.fade(true, 0.5)); await E.wait(1.6); E.good('t.leave'); } finally { E.bg(UI.fade(false, 0.6)); E.me.mode = m; } await E.wait(0.7); await guestSay(X, any(['おかえりなさい', 'おかえりなさい。まだ、何も来ていませんよ'])); await E.inner('（これで、最後まで落ちついて食べられる）'); return true;
}
/** すみません：1回は小さい声（来てくれる）。せかすほど、声が大きくなる */
async function shout(X) {
  const { E, UI, snd, cast, rest } = X; if (S.yell) return true;
  if (S.staff) { await staffSay(X, any(['はい。うかがいます', 'はい、こちらに'])); return true; }
  if (S.step === 'start') return true;
  if (S.called || S.coming) { await E.inner('（給仕の人が、うなずいた。もう、こちらへ来る）'); return true; }
  if (S.t - S.shoutAt > 16) S.shouts = 0; S.shoutAt = S.t; if (S.shouts === 2 && S.t - S.second < 2) return true; S.shouts++; // 店じゅうに見られたあとで、まだ呼ぶ人だけが、大声になる
  if (S.shouts === 1) { const n = S.t, vis = S.visits; E.bg(E.until(() => S.t - n > 5.5 || S.visits > vis, 9).then(() => { if (S.visits === vis && !S.yell) S.called ??= 'word'; })); if (cast?.waiter) { cast.waiter.look = cast.guest?.partner ?? null; E.bg(Promise.resolve(call(cast.waiter, 'gesture', 'wait', undefined, 0.7))); } await E.wait(0.8); await E.inner('（給仕の人が、うなずいた。……となりの席の、長い話を聞いている）'); return true; }
  if (S.shouts === 2) { UI?.line?.('あなた', 'すみませーん', 1.4); await E.wait(0.5); everyone(X, 0.7); await E.wait(0.8); S.second = S.t; return true; }
  // 大声：店じゅうが返事をする
  S.yell = true; const back = () => { call(rest, 'set', 'kitchen', 0); call(rest, 'set', 'lid', 0.4); call(rest, 'set', 'candle', 1); };
  const reply = any([['となりの席', '……わたし、ですか？'], ['奥の席', 'は、はいっ'], ['受付', 'はーい、ただいまー……'], ['店の外', '……はい？']]);
  await uproar(X, async () => {
    try {
      UI?.line?.('あなた', 'すみませーーーん!!', 1.3); still(X); shake?.(1); everyone(X, 3.4); call(rest, 'set', 'candle', 0); await E.wait(0.5); snd?.play?.('forkDrop', { volume: 0.7 });
      await E.wait(0.4); call(rest, 'set', 'lid', 0); snd?.play?.('doorHeavy', { volume: 0.5 }); shake?.(0.3); await E.wait(0.4); // ピアノのふたが、落ちる
      E.bg(E.tween(0.16, k => call(rest, 'set', 'kitchen', k))); UI?.line?.('厨房', 'はーーーい!!', 1.1); await E.wait(1.1); UI?.line?.(...reply, 1.2); await E.wait(1.1);
      await E.miss('o.call', { did: '「すみませーん!!」と、店中にひびかせた', undo() { S.shouts = 0; S.called ??= 'word'; back(); } });
    } finally { back(); S.yell = false; if (!E.dead) stir(X); }
  });
  return true;
}
async function tell(X) {
  const { E, cast, mem } = X;
  if (S.staff === 'somm' && S.told && S.step === 'bottle') { S.drink = 'na'; return true; }
  if (S.staff === 'somm' && S.told && S.step === 'taste') { S.decline = true; return true; }
  if (!S.staff) { if (S.whispered) { await guestSay(X, any(['……ええ、そうなんです', 'はい。昔から、くるみだけは'])); } else await guestSay(X, 'おや、何が苦手なんですか？'); return true; }
  if (S.told) { await staffSay(X, 'はい。くるみの事、たしかに、うけたまわっております'); return true; }
  S.told = true; mem.allergyTold = true;
  await staffSay(X, 'さようでございますか。どのような物が');
  if (S.whispered || mem.sawInfo) await E.say(null, 'あなた', 'つれが、くるみを苦手でして'); else { S.whispered = true; await guestSay(X, 'あ……わたしです。くるみが、少し'); }
  E.good('o.allergy'); await staffSay(X, S.staff === 'waiter' ? 'かしこまりました。お肉の「ノワ」が、くるみでございます。別の物に、おかえします' : 'かしこまりました。厨房に、すぐ伝えます。くるみは、入れません');
  react(X, cast?.guest, 'glad'); await guestSay(X, any(['……ありがとうございます。助かりました', '言ってくださって、ほっとしました'])); return true;
}
async function ask(X) {
  const { E, cast } = X;
  if (!S.staff) { if (S.opened && ['menu', 'order'].includes(S.step)) { await guestSay(X, any(['……わたしも、読めません', '名前は、きれいですよね。名前は', '「お肉」は、読めました。……お肉です', '聞かれると、思っていました。……わかりません'])); return true; } return false; }
  if (S.staff === 'waiter') {
    const k = S.point ? null : DISHES[S.picked ?? S.ordered ?? S.rnd.guest].find(q => !S.asked.has(D1[q])), d = S.point ?? D1[k ?? 'meat']; E.good('o.menu'); if (!S.point) await waiterSay(X, `「${d.name.split(' ').pop()}」の所で、ございますね`); S.asked.add(d); for (const t of d.tell) await waiterSay(X, t);
    if (d.noix && !S.told) { react(X, cast?.guest, 'wince'); await E.wait(0.4); } else if (S.asked.size === 3) await waiterSay(X, any(['……明日から、厨房で、はたらけます', '……わたくしの、次の試験も、お願いしたいくらいです'])); else react(X, cast?.guest, 'glad'); S.point = null; return true;
  }
  if (S.step === 'bottle') { await sommSay(X, '左から、シャンパン、お酒の入っていないぶどうの泡、山の水でございます'); await sommSay(X, 'どれも、同じグラスで。乾杯の気分は、変わりません'); return true; }
  await sommSay(X, any(['日あたりのよい丘の、ぶどうでございます。丘は、わたくしが登りました', 'ぶどうを、長くねかせた物でございます。わたくしより、よく寝ております', '白は、よく冷やして。赤は、少し冷たいくらいで。……わたくしは、ふつうの部屋で'])); return true;
}

// ---------------------------------------------------------------- 体の動き・机の上の出来事
async function onAct(X, id) {
  const { E, cast } = X; if (id === 'bow' && await answer(X, 'bow')) return;
  if (id === 'hand') { if (S.step === 'fill' && S.staff === 'somm' && !S.pouring && !S.stop) { S.stop = true; await sommSay(X, 'かしこまりました。お客様の分は、ひかえておきます'); return; } if (S.staff) { await staffSay(X, any(['はい', 'はい、うかがいます'])); return; } if (S.step === 'start') return; S.called = 'hand'; return; }
  if (id === 'bow') {
    if (S.step === 'taste' && S.staff === 'somm') S.ok++;
    else if (S.step === 'order' && S.staff === 'waiter' && !S.ordered) { S.picked ??= S.suggest; if (S.picked) S.go = true; }
    else if (S.step === 'more') S.more = 'no';
    else { await E.wait(0.5); call(cast?.guest, 'nod', 1); }
    return;
  }
  if (id === 'stand') { react(X, cast?.guest, 'surprise'); await guestSay(X, any(['どうしました？ まだ、始まったばかりですよ', '……お帰りですか？'])); }
}
const onLap = s => typeof s === 'string' && s.startsWith('lap');
/** 早く広げても、ミスではない。ミスは、料理が来ても広げない時だけ（ch-meal が決める） */
function onNapkin(X, st) { S.nap = st; if (!onLap(st)) return; X.E.good('s.napkin'); X.E.arm('s.fold'); if (!S.ordered) react(X, X.cast?.guest, 'glance'); }
function listenTable(X) {
  const { E, D, cast, snd } = X, on = (n, f) => { const o = call(D, 'on', n, f); if (typeof o === 'function') S.off.push(o); };
  on('napkin', a => onNapkin(X, typeof a === 'string' ? a : a?.state ?? D.napkin?.state));
  const lift = () => { if (!S.pouring || S.lifted) return; S.lifted = true; react(X, cast?.somm, 'surprise'); everyone(X, 1.1); E.bg(E.miss('o.pour', { did: 'ついでもらう時に、グラスを持ち上げた', undo() {} })); E.bg(sommSay(X, any(['……グラスが、にげていきます', '……びんで、追いかけますね', '……動く的は、ひさしぶりでございます']))); E.bg(guestSay(X, any(['……がんばれ、びん', '……おにごっこ、ですか']))); };
  on('lift-glass', lift);
  on('hold-glass', a => { const q = cast?.somm?.root?.position; if (S.pouring === kindOf(a) && q && Math.hypot(q.x - 0.92, q.z + 5.3) < 0.4) lift(); });
  on('drained', a => { if (kindOf(a) === 'wine' && S.step === 'taste') S.gone++; }); const s = cast?.somm;
  on('drink', a => { const k = kindOf(a); if (k === 'water') return; if (k === 'wine') { if (S.sips++ === 0 && S.step === 'taste' && s) E.bg((async () => { await E.wait(1.5); if (S.step !== 'taste' || S.gone) return; s.look = cast.guest?.partner ?? null; see(X, ['（ソムリエと、目が合った。小さく、うなずいている）', '（ソムリエの首が、少しだけ、下がった）']); s.set?.({ tilt: 0.1 }); await safe(X, call(s, 'nod', 1), 1.2); s.set?.({ tilt: 0 }); note('life', 'nodBack'); })()); return; } // 飲んだあと、目を合わせて、先に小さくうなずく
    if (S.toasted || S.kanpai || S.raised) { S.drank = true; return; } if (!S.poured || S.sipped) return; S.sipped = true; react(X, cast?.guest, 'surprise'); E.bg(E.miss('o.first', { did: 'ミナトさんを待たずに、先に飲んだ', undo() {} })); E.bg(guestSay(X, any(['……あ、もう始まっていましたか', '……のど、かわいていたんですね']))); });
  on('toast', a => { if (S.poured && kindOf(a) !== 'water') S.raised = true; });
  // 軽くふれただけなら、ミスにしない（店や国で、ちがう）。いきおいよく当てた時と、続けて2回目からだけ
  on('clink', () => {
    if (!S.poured || S.clinked) return; const hard = S.speed > 1100 * innerHeight / 780; S.touch = S.t - S.touchAt < 15 ? S.touch + 1 : 1; S.touchAt = S.t; S.raised = true;
    if (!hard && S.touch < 2) { react(X, cast?.guest, 'glad'); E.bg(E.until(() => S.clinked || S.hush > 0.1 && !E.talking, 5).then(ok => { if (ok && !S.clinked) return guestSay(X, any(['……ちりん。小さい音ですね', '……グラスどうしが、あいさつしました'])); })); return; }
    S.clinked = true; E.bg(E.miss('o.toast', { did: hard ? 'グラスを、いきおいよく、カチーンと当てた' : 'グラスを、カチン、カチンと、何度も当てた', undo() {} })); uproar(X, () => ringing(X));
  });
  on('swirl', () => { S.swirl++; if (S.step !== 'taste' || !s || S.swirl > 2) return; E.bg((async () => { s.look = D.glasses.wine; if (S.swirl === 2) { see(X, '（ソムリエの頭が、グラスといっしょに、回りはじめた）'); react(X, cast.guest, 'glance', { at: D.glasses.wine }); s.set?.({ tilt: 0.16 }); } await E.wait(1.6); s.set?.({ tilt: 0 }); s.look = null; })()); });
}
/** カチーン。店がしんとなって、音だけが、店を1周して帰ってくる */
async function ringing(X) {
  const { E, snd } = X, ring = (v, d) => snd?.play?.('glassClink', { volume: v, delay: d }); still(X); shake?.(0.6); everyone(X, 3.6);
  await E.wait(0.7); ring(0.5); await E.wait(0.7); ring(0.25); E.bg(E.inner(any(['（……まだ、鳴っている）', '（……店の奥まで行って、帰ってきた）']))); await E.wait(0.7); ring(0.1); await E.wait(0.5); snd?.play?.('forkDrop', { volume: 0.5 }); await E.wait(0.7); // だれかが、フォークを落とした
  await guestSay(X, any(['……今のは、ラの音、でしたね', '……お寺でしたっけ、ここ', '……1時間目が、始まりそうです'])); if (!S.staff) await sommSay(X, any(['おけがは。……あ、グラスに、申しております', '……よく鳴る、よいグラスでございます'])); stir(X);
}
/** 味見を、飲みほした：しんとしてから、となりの席の人が、グラスをかかげる */
async function bravo(X) {
  const { E, cast, snd } = X, s = cast?.somm; still(X); snd?.play?.('gulp'); everyone(X, 1.8); if (s) s.look = X.D.glasses.wine; await E.wait(1.9); const d = others(X).sort((a, b) => a.root.position.distanceTo(cast.guest.root.position) - b.root.position.distanceTo(cast.guest.root.position))[0];
  if (d) { const p = d.partner; d.busy = true; d.partner = cast.guest?.partner ?? p; E.bg(safe(X, call(d, 'toast', 'wine'), 5).then(() => safe(X, call(d, 'putGlass'), 2)).finally(() => { d.partner = p; d.busy = false; })); } E.bg(E.inner(any(['（……となりの人が、グラスをかかげてくれた。仲間だと思われた）', '（……となりの人が、力強く、うなずいた）'])));
  await guestSay(X, any(['……いい飲みっぷりです', '……のどが、確かめたんですね', '……消えましたね、今'])); stir(X); await sommSay(X, any(['……なくなりましたね。もう一度、少しだけ', '……手品でしょうか。もう一度、お確かめに']));
}
/** 回しすぎ：ソムリエとミナトさんの頭も、いっしょに回る */
async function dizzy(X) { const { E, cast } = X, L = [cast?.somm, cast?.guest].filter(d => d?.set); try { await E.tween(2.6, k => { const a = k * Math.PI * 6, m = Math.sin(k * Math.PI); L.forEach((d, i) => d.set({ turn: Math.sin(a + i) * 0.32 * m, tilt: Math.cos(a + i) * 0.24 * m }, true)); }, k => k); } finally { L.forEach(d => d.set({ turn: 0, tilt: 0 })); } }

// ---------------------------------------------------------------- 流れ
async function menuPart(X) {
  const { E, cast, snd, mem } = X;
  E.bg(guestSay(X, any(['……いすが、よすぎて、落ちつきません', 'いいお席ですね。……月まで、見えます', '……ナプキンが、立っていますね。わたしより、姿勢がいいです', '静かですね。……おなかの音が、聞こえそうです'])));
  await come(X, 'waiter', TALK); await waiterSay(X, any(['ようこそ、お越しくださいました。メニューでございます', 'こんばんは。こちらが、今夜のメニューでございます']));
  putBooks(X); snd?.play?.('clothPut'); backTo(cast?.guest); S.step = 'menu'; S.menuAt = S.t; for (const i of ['o.menu', 'o.allergy', 'o.call']) E.arm(i);
  E.bg(waiterSay(X, any(['お決まりのころに、うかがいます', 'どうぞ、ごゆっくり']))); await E.wait(1.2); S.called = null; await leave(X, 'waiter', STBY);
  call(cast?.guest, 'lookAt', S.books[1]);
  // ミナトさんのひとこと：メニューを1回とじたあと。開かない人には、少し待ってから
  const t0 = S.t; let seen = 0;
  E.bg(E.until(() => !S.reading && !S.boom && (S.opened && S.t - S.closedAt > 0.3 || S.t - t0 > 5 || S.staff), 90).then(() => whisper(X)));
  await E.until(() => {
    if (S.called) return true; if (S.reading) return false;
    if (!X.guide && S.opened && S.whispered && S.t - S.closedAt > 4.5) { S.called = 'close'; return true; }                       // とじた本が、合図
    const w = cast?.waiter; seen = w && !S.moving && S.t - t0 > 5 && E.looking(w, 9) ? seen + S.dt : 0; if (seen > 0.9 && !X.guide) { S.called = 'eye'; call(w, 'nod', 1); return true; }
    return S.t - t0 > 55 && E.idle > 16;
  }, 400);
  if (['hand', 'eye', 'close', 'word'].includes(S.called)) E.good('o.call'); S.called = null;
}
async function orderPart(X) {
  const { E, D, cast, mem, snd } = X; if (S.reading) await E.until(() => !S.reading, 60);
  await come(X, 'waiter', TALK); S.step = 'order'; await whisper(X); await waiterSay(X, any(['お決まりで、いらっしゃいますか', 'お待たせいたしました。ご注文を、うかがいます']));
  if (S.pre) { E.good('o.allergy'); await waiterSay(X, 'くるみの事は、うけたまわっております。お肉のソースを、別の物にいたします'); } else if (mem.allergyHint && !S.told) { await waiterSay(X, '苦手な物がおありと、受付から聞いております'); await tell(X); } // 受付で言ってあれば、店の人の方から聞く
  const t0 = S.t; let hint = 0;
  await E.until(() => {
    if (S.go && S.picked) return true; if (S.reading) return false; const t = S.t - t0;
    if (!hint && t > 13 && E.idle > 9 && S.hush > 1) { hint = 1; S.suggest = S.picked ?? S.rnd.guest; E.bg(guestSay(X, `わたしは、${COURSE[S.suggest].name}が、気になります`)); }
    if (hint === 1 && t > 27 && E.idle > 9 && S.hush > 1) { hint = 2; E.bg(waiterSay(X, `では、${COURSE[S.suggest].name}を、おふたつで？`)); }
    return hint === 2 && t > 38 && E.idle > 8;
  }, 240);
  const m = S.ordered = mem.menu = S.picked ?? S.suggest ?? S.rnd.guest; snd?.play?.('pen');
  await waiterSay(X, `${COURSE[m].name}でございますね。お連れさまも、ごいっしょで？`); await guestSay(X, any(['はい。同じ物を', 'はい。わたしも、それが気になっていました', '同じ物を。……読めない所も、いっしょです'])); await waiterSay(X, 'おふたつ。かしこまりました'); S.step = 'more'; if (!S.told) react(X, cast?.guest, 'glance');
  await waiterSay(X, any(['ほかに、何かございますか', 'ほかに、うかがっておく事は、ございますか'])); E.bg((async () => { const g = cast?.guest; await E.wait(3.2); if (S.more || S.told || S.step !== 'more') return; if (g) { g.look = cast.waiter?.head ?? null; note('life', 'guestLooks'); await E.wait(1.2); backTo(g); } await E.wait(2.4); if (!S.more && !S.told && S.step === 'more') await waiterSay(X, any(['……どんな事でも、うけたまわります', '……お急ぎでは、ございませんので'])); })());
  await E.until(() => S.more || S.told, 12);
  if (S.told) await E.wait(0.5); await until(X, () => !E.talking, 16);
  E.get('menu')?.remove(); S.books.forEach(b => b.removeFromParent()); S.books = []; snd?.play?.('clothPut');
  S.step = 'between'; S.called = null; if (m === 'B') E.bg(waiterSay(X, 'では、ナイフとフォークを、コースに合わせて、おかえします')); else E.bg(waiterSay(X, any(['では、厨房へ、伝えてまいります', 'では、ごゆっくり、どうぞ']))); snd?.play?.('forkPut'); await call(D, 'lay', m); await E.wait(0.9); E.bg(leave(X, 'waiter', STBY));
  E.bg(E.wait(2.5).then(async () => { await call(cast?.guest, 'napkin', 'lap'); })); // ひざへ。よく見ると、折り目がおなか側
}
const until = (X, f, m = 8) => X.E.until(f, m);

/** つぐ。ミナトさんが先、自分があと */
async function pour(X, kind, o = {}) {
  const { E, D, cast } = X, s = cast?.somm, color = o.color, to = o.level ?? 0.5; S.lifted = false;
  // つがれる時の、ミナトさん：手は机のふち。グラスは、置いたまま見ている
  const g = cast?.guest, mine = () => E.drag?.t.id === 'glass:' + kind; if (o.guest !== false) { if (g) { g.look = D.gglass[kind]; if (!g.cup) E.bg(Promise.resolve(call(g, 'hands', 0.4))); } S.hush = Math.max(S.hush, 1.5); await safe(X, call(s, 'pour', D?.gglass?.[kind], { kind, color, level: to, seat: 'guest', side: 'right' }) ?? E.wait(2), 14); backTo(g); }
  if (!S.stop && mine()) { if (s) s.look = D.glasses[kind]; note('life', 'waitGlass'); await E.until(() => !mine(), 5); } // 手に持っている間は、つがずに待つ
  if (S.stop) return; E.arm('o.pour'); S.pouring = kind; let filled = null; const fill = () => { filled ??= E.bg(D.pourInto(kind, 1.6, to)); }, at = D.glasses[kind].at;
  try { await safe(X, call(s, 'pour', [at[0], TY, at[1]], { kind, color, sec: 1.6, seat: 'me', side: 'right', onPour: fill }) ?? E.wait(1.6), 14); fill(); await filled; } finally { S.pouring = false; } S.poured++;
}
async function toastPart(X) {
  const { E, D, cast, mem, snd, rest } = X;
  await come(X, 'somm', SOMM_TALK, true);
  const g = S.bottles = group(rest?.g ?? null, [0, 1.0, 0]), mk = (x, t, bg, d) => { const b = group(g, [x, 0.012, 0]); b.add(T.wineBottle(d === 'champagne' ? 'champagne' : 'white')); sign(b, 0.092, 0.07, t, { p: [0, 0.112, 0.046], bg, rim: '#b98a2e' }); E.thing('btl-' + d, b, { reach: 2, tap() { if (S.step === 'bottle') { S.drink = d; snd?.play?.('glassSet'); } } }); return b; };
  g.add(T.tray(0.16)); mk(-0.098, 'シャン\nパン', '#fff6dc', 'champagne'); mk(0, 'お酒\nなし', '#ffdfe6', 'na'); mk(0.098, '水', '#dff1fa', 'water'); if (cast?.somm?.carry) { g.position.copy(cast.somm.root.position).setY(1); E.bg(cast.somm.carry(g, 'both', { r: 0.16, sec: 0.01 })); } S.step = 'bottle'; snd?.play?.('glassSet', { volume: 0.5 });
  await sommSay(X, any(['乾杯は、どれになさいますか。シャンパン、お酒なしの泡、お水もございます', '乾杯の一杯を。シャンパンか、お酒なしのぶどうの泡か、お水か'])); let n = 0; const t0 = S.t;
  await E.until(() => { if (S.drink) return true; if (!n && S.t - t0 > 13 && E.idle > 8) { n = 1; E.bg(guestSay(X, S.rnd.drink === 'na' ? 'わたしは、お酒なしの方を' : 'わたしは、シャンパンを。……お好きな方で、いいですよ')); } return n && S.t - t0 > 26 && E.idle > 9; }, 160);
  S.drink ??= S.rnd.drink; mem.drink = S.drink; E.clear('btl-'); S.step = 'aperitif';
  E.bg(sommSay(X, { na: any(['お酒なしの方を。わたくしも、これが好きでございます', 'お酒なしの方を。帰り道まで、おいしい一杯です']), water: any(['お水を。乾杯は、気持ちでございます', 'お水を。山から、歩いてまいりました。……水が']), champagne: any(['シャンパンを。よく冷えております', 'シャンパンを。泡は、数えないのが、こつでございます']) }[S.drink])); await E.wait(1); if (cast?.somm?.load?.length) cast.somm.drop(g); g.removeFromParent(); call(cast?.somm, 'takeBottle', null, S.drink === 'champagne' ? 'champagne' : 'white'); if (S.drink !== 'water') snd?.play?.('cork');
  const color = { na: 0xf0b9a8, water: 0xcfeaf5, champagne: 0xf3d98a }[S.drink]; for (const q of [D.glasses.champagne, D.gglass.champagne]) call(q, 'color', color); await pour(X, 'champagne', { level: 0.75, color }); E.arm('o.first'); E.arm('o.toast'); S.step = 'toast';
  E.bg(sommSay(X, 'ごゆっくり、どうぞ')); S.bye = E.bg(leave(X, 'somm', CELLAR).then(() => { call(cast?.somm, 'dropBottle'); }));
  // 乾杯：招いた自分が始める。ミナトさんは、まだ飲まない。奥の席の乾杯を見て、グラスに手をそえて、こちらを待つ
  if (!S.raised && !S.kanpai) E.bg(guestSay(X, any(['今日は、お招きありがとうございます', 'こんなすてきな店、はじめてです', '……よんでくださって、うれしいです'])));
  const g1 = cast?.guest, t1 = S.t, on = () => S.raised || S.kanpai; let k = 0, near = false;
  await E.until(() => {
    if (on()) return true; const t = S.t - t1; if (S.boom) return false;
    if (!near && t > 4 && t < 11 && !S.sipped && pair(X)) { near = true; E.bg(nearToast(X).then(ok => { if (ok !== false && !on() && !S.sipped) return guestSay(X, any(['あちらも、乾杯ですね', '……いいですね、あの2人'])); })); }
    if (!k && t > (S.sipped ? 5 : 12)) { k = 1; if (!S.clinked) S.take = E.bg(Promise.resolve(call(g1, 'takeGlass', 'champagne'))); E.bg(guestSay(X, any(['きれいですね。ずっと見ていられます', '……グラスが、はやく、と言っています', '……何か、ひとこと、お願いできますか']))); }
    if (k === 1 && t > (S.sipped ? 9 : 24) && E.idle > 6) { k = 2; S.take = E.bg(Promise.resolve(S.take).then(() => on() ? null : call(g1, 'toast'))); E.bg(guestSay(X, '……では、乾杯、しますか')); }
    return k === 2 && t > (S.sipped ? 20 : 36) && E.idle > 8;
  }, 150);
  const led = on(), up = S.clinked || k === 2 ? Promise.resolve(S.take) : Promise.resolve(S.take).then(() => call(g1, 'toast')).catch(() => {}); if (!S.raised && led) await E.until(() => S.raised || S.drank, 9);
  // 目が合うまで、ミナトさんは少し待つ。合わなければ、顔をのぞきこむ
  E.bg(E.wait(1.3).then(async () => { if (S.toasted || S.clinked || !g1) return; note('life', 'peek'); g1.set?.({ tilt: 0.16, bow: 0.1 }); await E.until(() => S.toasted, 4); g1.set?.({ tilt: 0, bow: 0 }); }));
  const met = !g1 || await E.until(() => E.looking(g1, 13), 4); S.toasted = true;
  if (!S.sipped) E.good('o.first'); if (!S.clinked && led) E.good('o.toast');
  if (S.clinked) await S.boom; else if (led) { await guestSay(X, any(['乾杯', '乾杯。今日は、よろしくお願いします', '乾杯。……目が合うと、照れますね'])); if (!met) E.bg(E.inner('（……目を合わせそびれた。グラスを見ていた）')); }
  E.bg(up.then(() => call(g1, 'drink', 'champagne')).then(() => S.step === 'toast' || S.step === 'chat' ? react(X, g1, 'glad') : 0)); await E.until(() => S.drank, 5); await E.wait(0.3);
}
async function winePart(X) {
  const { E, D, cast, mem } = X, s = cast?.somm; S.step = 'chat'; if (X.guide && mem.drink === 'water') mem.drink = 'na'; /* 乾杯がお水でも、料理には、お酒なしの白ぶどう。味見は、みんなに来る */ const na = mem.drink === 'na';
  // ミナトさんの昔話の間に、ソムリエが、びんを持って来て、話の終わりを待つ
  const talk = E.bg(tale(X)), here = E.bg((async () => { await S.bye; await E.wait(0.3); await E.until(() => !S.called && !S.staff && !S.moving, 20); call(s, 'takeBottle', null, 'white'); await come(X, 'somm', SOMM_TALK); })()); await talk; await here;
  if (S.called) { S.called = null; await sommSay(X, 'お呼びでしょうか。わたくしでも、うけたまわります'); const told = S.told; await E.until(() => S.told !== told, 5); await until(X, () => !E.talking); }
  if (mem.drink === 'water') { S.step = 'fill'; E.bg(sommSay(X, any(['お料理にも、お水をどうぞ。山の水でございます', 'お水のおかわりを。山は、まだ、ございます']))); await E.wait(1.2); await pour(X, 'water', { level: 0.6, color: 0xcfeaf5 }); if (!E.has('o.pour')) E.good('o.pour'); S.stop = false; E.bg(sommSay(X, 'ごゆっくり、おめしあがりください')); S.bye = E.bg(leave(X, 'somm', CELLAR).then(() => { call(s, 'dropBottle'); })); return; } S.sips = S.swirl = S.ok = S.gone = 0; S.speech = null;
  const G = X.guide; if (S.wopt.has('wpick') && !na) { await sommSay(X, 'お料理に、ワインは、いかがいたしましょう。リストは、こちらでございます'); S.step = 'list'; await G.wait('wpick', 30); }
  await sommSay(X, na ? 'お料理には、お酒なしの白を。こちらも、ぶどうから、ていねいに作っております' : any(['はじめのお料理に合わせて、白をお持ちしました', 'はじめのお料理に、こちらの白を。ラベルは、読めなくても、おいしゅうございます'])); let color = na ? 0xf6eec4 : 0xf0d98a; S.wcol = color; if (S.wopt.has('wlabel')) { S.step = 'label'; await G.wait('wlabel', 30); } S.corked = !na && Math.random() < 0.34; for (const q of [D.glasses.wine, D.gglass.wine]) call(q, 'color', color); await pour(X, 'wine', { guest: false, level: 0.26, color }); E.arm('o.taste'); S.step = 'taste'; S.ok = 0; await sommSay(X, 'お確かめください'); faceMe(X, s);
  const t0 = S.t; let n = 0, begged = false, again = false;
  await E.until(() => {
    if (S.speech || S.decline) return true; if (again) return false;
    if (S.gone >= 2) { S.speech = '味見のワインを、2回も飲みほした'; S.gulp = true; return true; }
    if (S.gone === 1 && !S.refill && S.ok < 1) { S.refill = again = true; E.bg((async () => { try { await E.until(() => !E.drag, 5); await uproar(X, () => bravo(X)); await pour(X, 'wine', { guest: false, level: 0.26, color }); faceMe(X, s); } finally { again = false; } })()); return false; }
    if (S.swirl >= 3) { S.speech = 'グラスを、いつまでも回しつづけた'; S.spun = true; return true; }
    if (S.ok >= 1) { if (S.sips || begged) return true; begged = true; S.ok = 0; E.bg(sommSay(X, any(['かおりだけでも、よろしければ', '……飲まれなくても、よろしいので？']))); return false; }
    if (!n && S.t - t0 > 26 && E.idle > 8) { n = 2; E.bg(sommSay(X, 'おつぎして、よろしいでしょうか')); } return n === 2 && S.t - t0 > 38 && E.idle > 8;
  }, 170);
  if (S.decline) { E.good('o.taste'); await sommSay(X, 'かしこまりました。では、わたくしが確かめます'); await sommSay(X, na ? 'お水を、おつぎいたしますね' : 'お酒なしの白ぶどうに、おかえいたしますね'); D.setGlass('wine', 0); mem.drink = na ? 'water' : 'na'; color = 0xf6eec4; }
  else if (S.speech) {
    await E.miss('o.taste', { did: S.speech, undo() {} });
    if (S.gulp) await uproar(X, async () => { still(X); everyone(X, 2.4); await E.wait(1); await sommSay(X, any(['……確かめる分が、なくなりました。びんまで、軽うございます', '……では次は、どんぶりで。いえ、失礼いたしました'])); await guestSay(X, any(['……たぶん、合格、という意味です', '……念入りですね'])); stir(X); });
    else await uproar(X, async () => { E.bg(sommSay(X, any(['……ワインが、目を、回しております', '……どちらが上か、わからなくなりました']))); await dizzy(X); await guestSay(X, any(['……わたしも、少々', '……遊園地みたいです'])); });
  } else if (S.ok >= 1 || S.sips) { E.good('o.taste'); E.bg(call(s, 'nod', 1)); E.bg(sommSay(X, any(['ありがとうございます', 'かしこまりました。おつぎいたします']))); await E.wait(0.8); }
  S.step = 'fill'; await E.until(() => !E.drag, 6); const k = mem.drink === 'water' ? 'water' : 'wine'; await pour(X, k, { level: 0.5, color: k === 'water' ? 0xcfeaf5 : color }); if (!E.has('o.pour')) E.good('o.pour'); S.stop = false; E.bg(sommSay(X, any(['では、よい夜を', 'ごゆっくり、おめしあがりください', 'では、あとは、お料理に、まかせます']))); await E.wait(0.8); S.bye = E.bg(leave(X, 'somm', CELLAR).then(() => { call(s, 'dropBottle'); }));
}
/** 料理が来る前：ナプキンがまだ皿の上なら、ミナトさんがちらっと見る。広げなかったかどうかは、料理が来てから（ch-meal）決める */
async function endPart(X) {
  const { E, D, cast, rest, snd } = X, g = cast?.guest; S.step = 'last'; const state = () => D?.napkin?.state ?? S.nap; let swung = false;
  const swing = async () => { swung = true; snd?.play?.('doorHeavy', { volume: 0.15 }); await E.tween(0.35, k => call(rest, 'set', 'kitchen', 0.5 * k)); await E.wait(0.5); await E.tween(0.5, k => call(rest, 'set', 'kitchen', 0.5 * (1 - k))); }; // 厨房の戸が、少しだけ動く
  if (!onLap(state())) { react(X, g, 'glance'); E.bg((async () => { await E.wait(2.5); if (onLap(state())) return; if (g) g.look = D.napkin.g; await swing(); backTo(g); })()); await E.until(() => onLap(state()), 10); }
  if (state() === 'lap') E.good('s.fold');
  X.mem.napkin = state(); if (!swung) E.bg(swing());
  await guestSay(X, any(['……いいにおいが、してきました', '……おなかが、鳴りました。聞こえました？', '……来ますね。においで、わかります', '……足音が、おいしそうです']));
}

/** お題と、その場のボタン（guide.js） */
const TOUCH = { aperitif: /^(napkin|glass:champagne)$/, toast: /^(napkin|glass:champagne|guestglass)$/, taste: /^(napkin|glass:wine)$/, fill: /^(napkin|glass:.*)$/, chat: /^(napkin|glass:.*)$/ };
function guide(X) { const g = task(X); if (g) { g.touch = /^(menu$|btl-)/; g.ask = asks(X); } return g; }
/** いたんだワイン：ソムリエがたしかめて、新しいびんをあける */
async function reopen(X) {
  const { E, D, cast, snd } = X, s = cast?.somm; s?.set?.({ bow: 0.22 }); await sommSay(X, '……失礼いたします'); await E.wait(0.5); E.bg(s?.react?.('wince')); s?.set?.({ bow: 0 }); await sommSay(X, any(['……おっしゃるとおりです。よく、お気づきに。すぐ、新しいびんを', '……これは、いけません。すぐに、おとりかえいたします'])); X.UI?.pop?.('お見事！', 'nice'); react(X, cast?.guest, 'glad');
  D.glasses.wine.lv = 0; D.glasses.wine.setLevel?.(0); snd?.play?.('cork'); await pour(X, 'wine', { guest: false, level: 0.26, color: S.wcol }); S.corked = false; S.sips = 0; faceMe(X, s); await sommSay(X, 'こちらは、わたくしも、たしかめました'); await E.inner('（……こんどは、花のにおいだ）', 1.2);
}
/** マナーの分かれ道（guide.js の ask） */
function asks(X) {
  const { E, D, cast } = X, G = X.guide, A = id => G?.asked(id); if (!G || S.wait4 || S.boom || S.yell) return null; const w = S.staff === 'waiter', s = S.staff === 'somm';
  if (S.step === 'menu' && !A('call') && !S.called && S.whispered && (S.opened || S.t - S.menuAt > 14)) return { id: 'call', pt: 'o.call', look: cast.waiter?.root.visible ? cast.waiter : null, q: '料理が、決まった。店の人は、少しはなれた所。\nどうやって、呼ぶ？', moves: [
    { id: 'hand', label: '目を合わせて、軽く手をあげる', ok: true, run: () => E.doAct('hand') }, { id: 'loud', label: '「すみませーん!!」', max: 14, run: () => { S.shouts = 2; S.shoutAt = S.t; S.second = -9; return E.doTalk('sumimasen'); }, did: '「すみませーん!!」と、店中にひびかせた' }, { id: 'snap', label: '指を、パチンと鳴らす', max: 14, run: () => GAG.snap(X), did: '指をパチンと鳴らして、店の人を呼んだ', ex: 'えらそうに見えて、店の人にも、ミナトさんにも失礼。目を合わせて、軽く手をあげれば気づいてくれる。', fix: () => E.doAct('hand') }] };
  if (S.step === 'order' && w && !S.ordered) {
    if (!A('menu')) return { id: 'menu', pt: 'o.menu', q: '「ソース・ノワ」って、何だろう。\n読んでも、わからない。どうする？', moves: [
      { id: 'ask', label: '「これは何ですか？」と聞く', ok: true, max: 14, talk: 'nani' }, { id: 'nod', label: 'わかった顔で、うなずく', run: () => E.bg(E.nod()), did: 'わからないのに、わかった顔でうなずいた' }, { id: 'phone', label: '机の下で、スマホで調べる', max: 18, run: () => GAG.peekPhone(X), did: '机の下で、スマホで料理を調べた', ex: '下を向いてスマホを見ていると、感じがわるい。聞けば、店の人はよろこんで教えてくれる。' }] };
    if (!S.told && !S.pre && !A('allergy')) return { id: 'allergy', pt: 'o.allergy', q: 'ミナトさんは、くるみが苦手だ。\nいつ、店の人に伝える？', moves: [
      { id: 'now', label: '今、注文する時に', ok: true, max: 16, talk: 'nigate' }, { id: 'later', label: '料理に入っていたら、その時に', max: 14, run: () => play1(X, ['g', '……（くるみの事、いつ言おう。……いつ……）'], { react: 'glance' }), did: 'くるみのことを、料理が来るまで言わないつもりだった', fix: () => E.doTalk('nigate') }, { id: 'eat', label: '言わずに、がんばって食べてもらう', max: 14, run: () => play1(X, { react: 'surprise', hush: 1.2 }, ['g', '……あの。がんばると、救急車が、来ます']), did: 'ミナトさんに、がまんして食べてもらおうとした', ex: '体に合わない物は、命にかかわることもある。好ききらいと決めつけず、注文の時に必ず伝える。', fix: () => E.doTalk('nigate') }] };
  }
  if (['between', 'bottle', 'chat', 'fill', 'last'].includes(S.step) && !S.pouring && !onLap(D.napkin.state) && !A('napkin')) return { id: 'napkin', pt: 's.napkin', look: [0, 0.76, -5.79], q: '注文が、すんだ。皿の上に、ナプキンが立っている。\nどうする？', moves: [
    { id: 'lap', label: '今のうちに、ひざに広げる', ok: true, run: () => H.spread() }, { id: 'later', label: '料理が来てから、広げる', max: 14, run: () => play1(X, { sfx: 'plateSet', wait: 0.3 }, ['w', '……お皿を、置く所が、ございません。……お皿を持ったまま、待ちますね'], { hit: 'gag' }), did: 'ナプキンを、料理が来るまで、そのままにした', fix: () => H.spread() }, { id: 'neck', label: 'えりに、はさむ', max: 14, run: () => GAG.bib(X), did: 'ナプキンを、えりにはさんだ', ex: '小さな子どもは、えりでよい。大人は、ひざの上。口や指をふく布で、前かけではない。', fix: () => H.spread() }] };
  if (D.napkin.state === 'lapflat' && A('napkin') && !A('fold')) return { id: 'fold', pt: 's.fold', look: [0, 0.5, -5.45], q: 'ひざに、ナプキンを広げた。\n二つ折りの「折り目」は、どっち？', moves: [
    { id: 'near', label: '折り目を、おなかの側に', ok: true, run: () => H.fold('near') }, { id: 'far', label: '折り目を、ひざの先に', run: () => H.fold('far'), did: '折り目を、ひざの先に向けた', fix: () => H.fold('near') }, { id: 'ball', label: 'まるめて、ひざに置く', max: 14, run: () => play1(X, { sfx: 'cloth' }, ['in', '（……ひざに、白い、おにぎりがある）']), did: 'ナプキンを、まるめて置いた', fix: () => H.fold('near') }] };
  if (S.pouring && !A('pour')) return { id: 'pour', pt: 'o.pour', now: true, look: [0.3, 0.86, -5.95], q: 'ソムリエが、ついでくれている。\nあなたのグラスは、どうする？', moves: [
    { id: 'leave', label: '机に、置いたまま', ok: true, run: () => {} }, { id: 'hold', label: '持ち上げて、受ける', run: () => H.glass(S.pouring || 'champagne', 'hold'), did: 'ついでもらう時に、グラスを持ち上げた', ex: '持ち上げると、ねらいがずれて、こぼれやすい。お酒を受ける日本の作法とは、ちがう。' }, { id: 'both', label: '両手をそえて、おじぎする', max: 14, run: () => GAG.headbutt(X), did: 'グラスに両手をそえて、深くおじぎした', ex: '日本のお酌では、ていねいな形。レストランでは、手をそえずに置いておくほうが、つぎやすい。' }] };
  if (S.step === 'toast' && S.poured && !S.toasted && !S.raised && !S.kanpai && !S.sipped && !A('toast')) return { id: 'toast', pt: 'o.toast', q: '乾杯は、招いたあなたから。\nグラスを、どうする？', moves: [
    { id: 'up', label: '目の高さに上げて、目を合わせる', ok: true, max: 95, run: async () => { await H.raiseSelf('champagne'); E.bg(E.face(cast.guest, 0.3)); } }, { id: 'clink', label: 'グラスを、カチーンと当てる', max: 12, run: () => { S.touch = 1; S.touchAt = S.t; return H.glass('champagne', 'clink'); }, did: 'グラスを、いきおいよく当てた' }, { id: 'sip', label: '待ちきれない。まず、ひと口', pt: 'o.first', max: 9, run: () => H.glass('champagne'), did: 'ミナトさんを待たずに、先に飲んだ' }] };
  if (S.step === 'list' && s && !A('wpick')) return { id: 'wpick', pt: 'o.budget', q: 'ワインリスト。0が、いっぱいだ。ミナトさんには、\n値段を聞かれたくない。どう、たのむ？', moves: [
    { id: 'point', label: '値段を指さして「このあたりで」', ok: true, max: 14, run: async () => { await H.point?.(); await sommSay(X, any(['……かしこまりました。ちょうど、よい物が、ございます', '……承知いたしました。その「あたり」で、とびきりを'])); } }, { id: 'cheap', label: '「いちばん安いの、ください！」', max: 18, run: () => GAG.cheap(X), did: '店じゅうに聞こえる声で、いちばん安いワインをたのんだ' },
    { id: 'any', label: '「おまかせします」だけ言う', soft: true, max: 12, run: () => sommSay(X, '……おまかせ、で。……（いくらまで、だろう……）'), did: '予算を言わずに、「おまかせします」とだけ言った', ex: '高い物が来ても、文句は言えない。値段を1つ指さすだけで、ソムリエは、とても助かる。' }] };
  if (S.step === 'label' && s && !A('wlabel')) return { id: 'wlabel', pt: 'o.label', q: 'ソムリエが、びんのラベルを見せて、待っている。\n何を、すればいい？', moves: [
    { id: 'name', label: '名前と年が、合っているか見る', ok: true, max: 9, run: async () => { await E.inner('（名前は、同じ。年も、同じ。……読めないけど、形が同じ）', 1.4); E.bg(E.nod()); } }, { id: 'art', label: '「かわいい絵ですね」とほめる', soft: true, max: 12, run: () => sommSay(X, '……ありがとうございます。……絵では、なく、こちらの数字を'), did: 'ラベルの絵だけを、ほめた' }, { id: 'take', label: '受け取って、かかえる', soft: true, max: 14, run: async () => { await sommSay(X, '……あ、あの。まだ、わたくしの、仕事が'); await guestSay(X, '……赤ちゃん、みたいに、持ちますね'); }, did: 'びんを、受け取ってしまった', ex: '見せているだけ。あけるのも、つぐのも、ソムリエの仕事。' }] };
  // 味見：何のためか → 持つ → 見る → かぐ → （においが変なら、言う）→ ふくむ → 返事
  if (S.step === 'taste' && s && !S.pouring && !S.gone && !S.speech && !S.decline) {
    const water = (id, label, o) => ({ id, label, max: 22, ...o });
    if (!A('taste')) return { id: 'taste', pt: 'o.taste', look: [0.16, 0.86, -6], q: 'グラスに、少しだけワイン。「お確かめください」。\n何のための、味見？', moves: [
      { id: 'ok', label: 'ワインが、いたんでいないか見る', ok: true, later: true, run: () => {} }, { id: 'like', label: '好みの味か、決める', max: 14, run: () => play1(X, ['me', 'もうちょっと、あまいのが……'], ['s', '……では、ぶどうジュースを、お持ちしましょうか']), did: '好みで、ワインを選びなおそうとした', ex: '好みとちがう、という理由では、ふつう替えてもらえない。いたんでいないかを、たしかめるだけ。' }, water('gulp', 'サービスのひと口。飲みほす', { run: async () => { await H.glass('wine', 'gulp'); S.speech = '味見のワインを、いっきに飲みほした'; S.gulp = true; await E.wait(0.5); }, did: '味見のワインを、いっきに飲みほした' })] };
    if (S.wopt.has('whold') && !A('whold')) return { id: 'whold', pt: 'o.stem', look: [0.24, 0.84, -5.95], q: 'では、グラスを持とう。\nどこを、持つ？', moves: [
      { id: 'stem', label: '細い、脚のところ', ok: true, max: 9, run: () => D.lift('wine', 0.5) }, water('bowl', '丸い所を、両手でつつむ', { soft: true, run: () => GAG.cuddle(X), did: 'グラスの丸い所を、両手であたためた' }), water('rim', 'ふちを、2本の指でつまむ', { soft: true, run: () => GAG.pinch(X), did: 'グラスのふちを、つまんで持った', ex: '口をつける所に、指のあとがつく。落としやすくて、ソムリエが、ひやひやする。' })] };
    if (!A('wlook')) return { id: 'wlook', pt: 'o.look', look: [0.16, 0.86, -6], q: 'ワインを、たしかめる。\nまず、どうする？', moves: [
      { id: 'cloth', label: 'かたむけて、白いクロスの上で色を見る', ok: true, max: 14, run: async () => { E.bg(E.turn(E.me.base, -0.42, 0.3)); await D.lift('wine', 1, { tilt: 0.75, y: -0.17 }); await E.inner(any(['（すきとおった、うすい金色。にごりは、ない）', '（向こうの、フォークまで見える。きれいだ）']), 1.4); } },
      water('fire', 'ろうそくの火に、かざす', { run: () => GAG.candleLook(X), did: 'ワインを、ろうそくであたためた' }), { id: 'skip', label: '見なくていい。すぐ飲む', max: 6, run: () => play1(X, ['s', '……あ。……目が、おいてけぼりで、ございます']), did: '色を見ないで、飲もうとした' }] };
    if (!A('wsmell')) return { id: 'wsmell', pt: 'o.smell', look: [0.16, 0.86, -6], q: '色は、だいじょうぶ。\nつぎは、香り。どうやって、かぐ？', moves: [
      { id: 'swirl', label: '軽く回して、鼻を近づける', ok: true, max: 18, run: async () => { await H.glass('wine', 'swirl'); await D.lift('wine', 0.9, { y: -0.11, z: 0.32 }); await E.inner(S.corked ? '（……ん？ ぬれた段ボールの、においがする）' : any(['（ぶどうと、花のにおい。へんなにおいは、しない）', '（いいにおい。……カビっぽさは、ない）']), 1.8); } },
      water('fan', '手で、ぱたぱたあおぐ', { run: () => GAG.fan(X), did: 'ワインを、手であおいでかいだ' }), water('nose', '鼻を、中まで入れて深呼吸', { run: () => GAG.noseIn(X), did: 'グラスに、鼻をつっこんだ' })] };
    if (S.corked && !A('wbad')) return { id: 'wbad', pt: 'o.corked', q: 'ぬれた段ボールみたいな、においがする。\nソムリエに、何と言う？', moves: [
      { id: 'ask', label: '「こういう香りの、ワインですか？」', ok: true, max: 40, run: async () => { await E.say(null, 'あなた', 'このワインは、もともと、こういう香りですか？'); await reopen(X); } }, water('bear', '言いにくい。だまって、飲む', { run: async () => { await H.glass('wine'); await E.inner('（……段ボールを、かんでいる味がする）', 1.4); }, did: 'いたんだワインを、だまってがまんした', fix: () => reopen(X) }), water('stink', '「くっさ!!」と、叫ぶ', { run: () => GAG.stink(X), did: '「くっさ!!」と、店じゅうに聞こえる声で言った', fix: () => reopen(X) })] };
    if (!A('wsip')) return { id: 'wsip', pt: 'o.sip', q: '香りも、だいじょうぶ。\nさいごに、口へ。どう飲む？', moves: [
      { id: 'sip', label: 'ほんのひと口、ふくんで飲む', ok: true, max: 12, run: () => H.glass('wine') }, water('gargle', '口の中で、ガラガラ、うがい', { run: async () => { await GAG.gargle(X); S.sips ||= 1; }, did: 'ワインで、うがいをした' }), water('all', 'ぐいっと、飲みほす', { run: async () => { await H.glass('wine', 'gulp'); S.speech = '味見のワインを、いっきに飲みほした'; S.gulp = true; await E.wait(0.5); }, pt: 'o.taste', did: '味見のワインを、いっきに飲みほした' })] };
    if (!A('wsay')) return { id: 'wsay', pt: 'o.say', q: 'おかしな味は、しない。ソムリエが、返事を待っている。\n何と言う？', moves: [
      { id: 'please', label: 'うなずいて「お願いします」', ok: true, max: 9, talk: 'onegai' }, water('score', '「80点ですね」', { run: () => GAG.score(X), did: 'ワインに、点数をつけた', fix: () => E.doTalk('onegai') }), water('poem', '香りの感想を、5分かたる', { run: () => GAG.speech(X), did: 'ワインの感想を、長々とかたった', fix: () => E.doTalk('onegai') })] };
  }
  return null;
}
function task(X) {
  if (!S?.live || S.end || S.reading) return null; const { E, D, cast } = X, A = id => X.guide?.asked(id), w = (id, label) => ({ id: 'w.' + id, label, talk: id }), a = (id, label) => ({ id: 'a.' + id, label, run: () => { E.doAct(id); } }), nap = [], menu = { id: 'menu', label: 'メニューを開く', run: () => { openMenu(X); } };
  if (S.wait4) return { id: 'talk', side: true, goal: 'ミナトさんの話に、こたえろ！', moves: [a('bow', 'うなずく'), w('arigato', 'ありがとうございます'), w(Object.keys(S.wait4.by ?? {})[0] ?? 'nani', { nani: 'これは何ですか？', oishii: 'おいしいですね', dozo: 'お先にどうぞ', arigato: 'お礼を言う', name: '予約した者です', onegai: 'お願いします' }[Object.keys(S.wait4.by ?? {})[0] ?? 'nani'])] };
  switch (S.step) {
    case 'menu': return { id: 'call', goal: '料理を決めて、店の人を呼べ！', moves: S.called ? [] : [menu] };
    case 'order': case 'more': if (S.staff !== 'waiter') return { id: 'order', goal: '注文を、伝えろ！', moves: [] }; return { id: 'order', goal: '注文を、伝えろ！', moves: S.step === 'more' ? [w('nigate', '苦手な物があります'), w('arigato', '「ありません。ありがとう」')] : [menu, ...['A', 'B'].filter(k => !(S.picked ?? S.suggest) || k === (S.picked ?? S.suggest)).map(k => ({ id: 'c' + k, label: `${COURSE[k].name}を、お願いします`, talk: 'onegai', run: () => { S.picked = k; } })), w('nani', 'これは何ですか？'), w('nigate', '苦手な物があります')] };
    case 'between': return { id: 'wait', goal: '席で、落ち着いて待て！', moves: nap };
    case 'bottle': return { id: 'drink', goal: '乾杯の飲み物を、えらべ！', moves: S.drink ? [] : [['champagne', 'シャンパン'], ['na', 'お酒なしの泡'], ['water', '水']].map(([k, label]) => ({ id: k, label, run: () => E.doTap('btl-' + k) })) };
    case 'aperitif': case 'fill': { const k = S.pouring || (S.step === 'aperitif' ? 'champagne' : 'wine'); return { id: S.step, goal: 'グラスに、ついでもらえ！', moves: [S.pouring && A('pour') && w('arigato', '「ありがとうございます」')] }; }
    case 'toast': if (!S.poured) return null; return S.toasted ? { id: 'toast', goal: '乾杯しろ！', moves: S.drank || S.clinked ? [] : [{ id: 'sip', label: 'ひと口、飲む', run: () => H.glass('champagne') }] } : { id: 'toast', goal: '乾杯しろ！', sub: '始めるのは、招いたあなたから', moves: S.raised ? [{ id: 'look', label: 'ミナトさんの目を見る', run: () => E.face(cast.guest, 0.4) }, { id: 'look2', label: 'グラスを見つめる', run: () => {} }] : A('toast') ? [{ id: 'up', label: 'グラスを、目の高さに', run: () => H.glass('champagne', 'up') }, !S.kanpai && w('kanpai', '「乾杯」と言う')] : [] };
    case 'chat': return { id: 'wait2', goal: '席で、会話を楽しめ！', moves: nap };
    case 'taste': return { id: 'taste', goal: 'ワインの味見に、こたえろ！', moves: S.pouring || S.staff !== 'somm' || !A('wsay') || S.speech || S.ok >= 1 ? [] : [{ id: 'yes', label: 'うなずいて、「お願いします」', talk: 'onegai' }] };
    case 'list': return { id: 'list', goal: 'ワインを、たのめ！', moves: [] }; case 'label': return { id: 'list', goal: 'ワインを、たのめ！', moves: [] };
    case 'last': return { id: 'last', goal: '料理を、むかえる準備をしろ！', moves: nap };
  } return null;
}

export default {
  guide, id: 'order', name: '注文と乾杯', clock: 19 * 60 + 8,
  async start(X) {
    const { E, D, rest, cast, snd, mem } = X; S = fresh(); X.order = S; S.wopt = new Set(fewest(['wpick', 'wlabel', 'whold'], 2));
    mem.silent ??= true; mem.allergyTold ??= false; S.told = S.pre = mem.allergyTold; mem.sawInfo ??= true;
    if (E.where !== 'rest' || E.me.z > 0 || E.me.mode !== 'sit') { E.place('rest', { p: [0, -5.27], yaw: 0, pitch: -0.3 }); E.me.h = 1.2; } E.rate = Math.max(E.rate, 0.04);
    for (const k of ['chairMe', 'chairGuest']) call(rest, 'set', k, 0); call(rest, 'set', 'curtain', 1); if (cast?.others && !cast.others.some(o => o.on)) call(cast, 'seatOthers', rest?.o?.seats ?? []);
    D.begin(X); D.lay('A'); S.last = E.trail.at(-1) ?? null; E.bg(D.seat()); S.nap = D.napkin.state;
    const g = cast?.guest; if (g) { if (!g.seated) call(g, 'sit', true); g.look = g.partner ?? null; Object.assign(g.things ??= {}, D.gglass); if (!g.lapped) { const n = S.gnap = T.napkin(); n.set?.('fan'); D.gs.add(n); n.position.set(0, 0.004, -6.2); n.rotation.y = Math.PI; g.things.napkin = n; } }
    for (const [d, x, z] of [[cast?.waiter, -3.6, -7], [cast?.somm, ...CELLAR]]) if (d && (!d.root.visible || d.root.position.z > 0 || d.root.position.x < -4.8)) call(d, 'put', x, z, d === cast.somm ? 0 : Math.PI / 2);
    snd?.ambience?.('hall'); snd?.piano?.(true); snd?.chatter?.(0.6);
    S.dt = 0; { const me = S; S.off.push(onFrame(dt => { me.dt = E.busy || E.paused || E.hold ? 0 : dt; me.t += me.dt; if (me === S && me.dt && me.live) { hushed(X, me.dt); watch(X); } })); }
    S.off.push(E.every(5, async () => { const w = cast?.waiter; if (!w || S.staff || S.moving) return; w.look = null; w.set?.({ turn: any([-0.7, -0.3, 0.4]) }); await E.wait(2.2); w.set?.({ turn: 0 }); if (!S.staff && !S.moving) w.look = cast.guest?.head ?? null; })); // 給仕の人は、いつも席を見ている
    listenTable(X);
  },
  async run(X) {
    const { E } = X; S.live = true; if (onLap(S.nap)) onNapkin(X, S.nap);
    E.onTalk = async id => { E.talking = true; try { return await onTalk(X, id); } finally { E.talking = false; } }; E.onAct = id => onAct(X, id);
    await E.wait(0.4); E.bg(life(X)); await menuPart(X); await orderPart(X); E.bg(visits(X)); await toastPart(X); await winePart(X); await endPart(X); await S.bye; S.end = true; await E.wait(0.4);
  },
  end(X) { S.end = true; for (const [k, v] of [['kitchen', 0], ['lid', 0.4], ['candle', 1]]) call(X.rest, 'set', k, v); S.off.forEach(f => f()); S.off = []; S.books.forEach(b => b.removeFromParent()); S.bottles?.removeFromParent(); S.gnap?.removeFromParent(); if (S.gnap && X.cast?.guest?.things?.napkin === S.gnap) delete X.cast.guest.things.napkin; X.E.clear('btl-'); X.E.get('menu')?.remove(); X.E.onTalk = X.E.onAct = null; },
  bot,
};
/** 試験用の手 */
async function bot(X, mode) {
  const { E, D, mem, cast } = X; while (!S?.live) await E.wait(0.2); S.auto = mode; mem.wantMenu = any(['A', 'B']); if (mode === 'idle') return;
  const bad = mode === 'bad', at = (...k) => E.until(() => S.end || k.includes(S.step), 300), quiet = () => E.until(() => S.end || !E.talking && !E.busy, 30);
  await at('menu'); await E.wait(3);
  if (bad) for (let i = 0; i < 3; i++) { E.doTalk('sumimasen'); await E.wait(i ? 3.5 : 0.8); }
  else { E.doTap('menu'); await E.until(() => S.opened && !S.reading, 30); await E.until(() => S.whispered, 30); await E.wait(3); E.doAct('hand'); }
  await at('order'); await E.until(() => S.staff === 'waiter', 20); await E.face(cast.waiter); await E.wait(3.4);
  if (!bad) { E.doTalk('nani'); await E.wait(1); await quiet(); E.doTalk('nigate'); await E.wait(1); await quiet(); } else { E.doTap('menu'); await E.wait(4); }
  if (!S.ordered) { S.picked ??= 'A'; E.doTalk('onegai'); }
  await at('more', 'between', 'bottle'); if (bad) { await E.wait(5); E.doTalk('arigato'); } await at('bottle'); await E.wait(1);
  if (!bad) { E.doDrag('napkin', { self: 1 }); await E.wait(1.5); E.doSwipe('napkin', 'up'); } await E.wait(1); if (S.bottles) await E.face(S.bottles); await E.wait(2.5); E.doTap(any(['btl-champagne', 'btl-na', ...(bad ? [] : ['btl-water'])]));
  if (bad) { await E.until(() => S.end || D.pouring, 60); E.doDrag('glass:champagne', { up: 1, sec: 0.6 }); }
  await at('toast'); await E.turn(0, -0.25); await E.wait(3);
  if (bad) { E.doDrag('glass:champagne', { self: 1, sec: 0.8 }); await E.wait(3); for (let i = 0; i < 2; i++) { E.doDrag('glass:champagne', { over: 'guestglass' }); await E.wait(1.5); } } else { await E.face(cast.guest); E.doDrag('glass:champagne', { up: 1, sec: 1 }); }
  await E.until(() => S.toasted, 40); await E.wait(1); E.doDrag('glass:champagne', { self: 1, sec: 0.8 }); await at('taste'); await E.turn(-0.2, -0.45); await E.wait(1.5);
  if (bad) for (let i = 0; i < 2; i++) { E.doDrag('glass:wine', { self: 1, sec: 2.2 }); await E.wait(2.8); await E.until(() => S.step !== 'taste' || D.glasses.wine.lv > 0.2 && !S.pouring, 25); await E.wait(1); } else { E.doDrag('glass:wine', { self: 1, sec: 0.7 }); await E.wait(1.5); E.doTalk('onegai'); }
}
/** 注文のあとも、呼べば来る（苦手な物を言い忘れた人の、もう1回） */
async function visits(X) {
  const { E } = X; while (!S.end) {
    if (!await E.until(() => S.end || S.called && !S.staff && !S.moving && ['chat', 'toast'].includes(S.step), 600) || S.end) return;
    S.called = null; await come(X, 'waiter', TALK); await waiterSay(X, any(['お呼びでしょうか', 'はい。何か、ございましたか'])); const told = S.told; await E.until(() => S.told !== told || S.end, 8); await until(X, () => !E.talking); await waiterSay(X, 'ごゆっくり、どうぞ'); S.called = null; await leave(X, 'waiter', STBY);
  }
}

