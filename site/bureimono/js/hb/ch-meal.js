// 本番モード：食事（要所 m.*）。料理3つを、ミナトさんと同じ速さで食べきるまで
// 流れ：配膳（どちらかが先に来る）→ 食べる（途中で話しかけられる・ハプニング）→ 食器をそろえる → 下がる、を3回
import * as K from '../core.js';
import { THREE } from '../toon.js';
import * as T from './table.js';
import { pickTalk, nextStory } from './talk.js';
import { guide as troubleGuide } from './ch-trouble.js';
import { H, holding, touchEat, WAITING, napkinMoves, drinkMoves, breadMoves, restMoves } from './hands.js';

const { CANCEL } = K, rnd = Math.random, pick = a => a[rnd() * a.length | 0];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const M = 'ミナトさん', W = '給仕';

// ================================================================ 料理
const SOUP = { when: 'soup', dish: 'soup', tools: ['soupspoon'], say: ['ヴルーテ・クレシー、でございます。にんじんの、なめらかなスープです。', 'にんじんのスープでございます。お皿も、あたためてございます。'], think: ['（にんじんが、こんなに、しずかに）', '（湯気まで、きちんとしている）', '（お皿のほうが、わたしより、あたたかい）'], what: 'にんじんを3日かけて、説得したスープでございます。', her: ['……にんじんに、あやまりたいことが、いくつかあります。', 'あたたかい。……名刺がわりの一皿ですね。', 'ああ、これは、背すじに効きますね。'] };
const SHRIMP = { when: 'soup', dish: 'shrimp', tools: [], hand: true, say: ['クルヴェットのグリエでございます。どうぞ、お手で。', 'えびのグリエでございます。お手で、どうぞ。'], think: ['（手で。……この店で、手で）', '（えびが、こっちを見ている）'], what: '今朝まで、海のことだけを考えていた、えびでございます。', her: ['手で食べると、急に、なかよしになりますね。', 'えびの、いちばんいいところですね。'] };
const MEUNIER = { when: 'fish', dish: 'meunier', tools: ['fishfork', 'fishknife'], say: ['舌びらめのムニエルでございます。骨つきで、お持ちしました。', 'ムニエルでございます。骨まで、姿勢のよい魚です。'], think: ['（骨がある。……地図をください）', '（魚が、まっすぐ寝ている）'], what: 'バターで、両面を、ほめながら焼いた魚でございます。', her: ['バターの、いい音がしそうな味です。', '骨のかたちが、きれいですね。'] };
const POELE = { when: 'fish', dish: 'fish', tools: ['fishfork', 'fishknife'], say: ['すずきのポワレでございます。皮目を、よく焼いてございます。', '白身魚のポワレ、「港のためいき」でございます。'], think: ['（皮が、パリッとしている。わたしも、しゃきっとしよう）', '（ためいきのほうが、出そうだ）'], what: '皮をパリッとさせることだけに、一生をかけた者が焼きました。', her: ['皮が、いい返事をしますね。', 'ソースが、海の夕方みたいです。'] };
const BEEF = { when: 'meat', dish: 'beef', tools: ['fork', 'knife'], say: ['本日のお肉のロティ、くるみのソースでございます。', 'お待たせいたしました。本日の、主役でございます。'], think: ['（主役だ。脇役の気持ちで食べよう）', '（ソースで、絵がかいてある）'], what: '牛のフィレ肉でございます。シェフの、いちばん静かな自信作です。', her: ['……しばらく、だまってもいいですか。', 'やわらかい。ナイフが、照れていますね。'] };
const DUCK = { when: 'meat', dish: 'duck', tools: ['fork', 'knife'], say: ['本日のお肉、かものロティでございます。くるみのソースで、どうぞ。', 'かものロティでございます。お肉は、ただいま、いちばんよい時間です。'], think: ['（いちばんよい時間。……急がず、急ごう）', '（かもと、目が合わなくて、よかった）'], what: 'かもの胸肉でございます。低い温度で、ゆっくり、話しかけながら焼きました。', her: ['かもが、いい仕事をしていますね。', 'これは……拍手の音が、口の中でします。'] };

// ================================================================ ミナトさんの小さな思い出話。料理の間と、昔話（talk.js の STORY）を全部聞いた人に
// q=話しかける、a=どんな返事でも合う続き、by=その言葉で答えた時だけの一言
const TALES = [
  { q: ['はじめて会った日、どしゃぶりでしたね。', '傘、お貸ししたの、覚えてますか？'], a: ['……じつは、あの傘、穴があいてたんです。', 'ずっと、言えなくて。', 'ふたりとも、きれいにぬれましたね。いい日でした。'], by: { arigato: 'お礼を言われると、よけいに言いにくいんですが。', sumimasen: 'いえ、あやまるのは、わたしのほうで。' } },
  { q: ['あの日、半分こした、おにぎり。', '中身、何だったか、覚えてますか？'], a: ['何も、入ってなかったんです。具を、入れ忘れて。', 'そうしたら「やさしい味ですね」って、言ってくれて。', '……あれで、わたしのほうが、元気になりました。'], by: { oishii: 'そう、あの時も、そう言ってくれました。', nani: '……その質問を、あの日、してほしかった。' } },
  { q: ['机にはった、わたしのメモ、', '「だいじょうぶ」って、まだ持ってますか？'], a: ['あれ、本当は「台車どける」って、書いたんです。', '字が、きたなくて。', 'でも、あなたが元気になったので……だいじょうぶ、で合ってます。'], by: { arigato: '……お礼を言われるような、メモじゃないんです。' } },
  { q: ['はじめての電話、覚えてますか？', 'あなた、わたしの名前を、名乗ったんですよ。'], a: ['あの日は、ミナトが2人いました。', '……心づよかったなあ。'], by: { name: 'はは。今日は、ちゃんと自分の名前で、予約できましたね。', sumimasen: 'いえいえ。わたしも、つられて、あなたの名前を名乗りました。' } },
  { q: ['2人で、道にまよったこと、ありましたね。', '同じ犬に、3回も会って。'], a: ['3回目には、しっぽを、ふってくれました。', 'あれから、まようのも、悪くないなと思ってるんです。'], by: { sekihazusu: '……今、席を外すと、また犬に会いますよ。' } },
  { q: ['くれたサボテン、まだ、元気ですよ。', '毎朝、あいさつしてるんです。'], a: ['そうしたら、となりの席の人が、', '自分に言われたと思って、毎朝、返事をくれて。', '……友だちが、1人ふえました。'], by: { arigato: 'サボテンにも、伝えておきます。' } },
  { q: ['はじめて「できました！」って、', '言いに来てくれた日のこと、覚えてますか？'], a: ['わたし、「そうですか」なんて、すまして言って。', 'そのあと、ろうかで、とびはねてたんです。', '……けいびの人に、見られました。'], by: { arigato: 'こちらこそ。……ろうかで、言うべきでした。' } },
  { q: ['きのうの夜、ちゃんと、ねむれました？', '……わたしは、だめでした。'], a: ['楽しみすぎて、えんぴつ2本で、', 'ナイフとフォークの、れんしゅうをして。', '消しゴムを、きれいに、ひと口ずつ切りました。'], by: { fufu: '消しゴムは、さめてましたよ。' } },
];
// 料理の途中や、次の皿を待つ間の、ひとこと（答えなくてよい）
const SMALL = ['あの肖像画、さっきから、目が合うんです。', 'ピアノ、いいですね。……わたし、発表会では、いつも、めくる係でした。', '月が、ちょうど、窓のまん中に来ましたね。', 'この花、本物です。……さっき、そっと、かぎました。', '給仕の方、足音が、しませんね。', '天井の明かり、数えてました。……とちゅうで、おなかがすいて、やめました。', '……今日のこと、日記に書きます。もう、題名は決めてあります。', 'おなかは、八分目です。のこりの二分は、甘いものの、予約席です。', '静かなのに、にぎやかですね。……お皿の上が。', '帰ったら、サボテンに、じまんします。', 'こういう時間、どこかに、しまっておけたらいいのに。', '……今、とてもいい顔で、食べてましたよ。'];
const WAIT = ['次は、何でしょうね。……あ、言わないでください。', '待つ時間も、コースのうち、ですね。', '厨房から、いい音がしました。……たぶん、わたしたちの音です。', 'お水まで、おいしい気がしてきました。'];
// 質問に、その言葉で答えたら（by が無い時）
const HMM = {
  onegai: '……はい、おまかせください。何をでしょう。', arigato: 'いえいえ、こちらこそ。', sumimasen: 'いえ、そんな。', name: '……はい。いっしょに来ました。', dozo: 'では、お先に。……話の続きを。',
  nigate: 'お話が、ですか？ あ、お料理が。', nani: 'わたしの、思い出です。', oishii: 'ええ。……お話も、おいしいと、いいんですが。', sekihazusu: 'え、今、いいところなのに。', kaikei: '……まだ、この話、ただですよ。', kanpai: '思い出に、乾杯。', fufu: '……熱い話では、ないんですけど。', bow: 'ふふ。飲みこんでからで、いいですよ。',
};
// 何でもない時に話しかけたら
const FREE = {
  onegai: ['はい。……えっと、何を？'], arigato: ['こちらこそ。さそってもらえて、うれしいです。', 'お礼は、わたしの番なのに。'], sumimasen: ['はい、どうしました？'], name: ['……知ってます。いっしょに入りましたから。'], dozo: ['では、えんりょなく。', 'ありがとうございます。お言葉にあまえて。'],
  nigate: ['あ、わたしのくるみのこと、気にしてくれてます？ だいじょうぶですよ。'], nani: ['……お料理、だと思います。', 'わたしも、名前を、もう忘れました。'], oishii: ['ほんとうに。だまって食べるのが、もったいないくらい。', 'ねえ。おなかが、拍手しています。'], sekihazusu: ['はい、どうぞ。……お皿は、見張っておきます。'], kaikei: ['え、もう？ ……まだ、続きがあるみたいですよ。'], kanpai: ['はい、乾杯。何回しても、いいものです。'], fufu: ['……ろうそく、消えましたよ。あ、ついた。'],
};
// 給仕の人が横にいる時
const STAFF = { arigato: ['おそれいります。'], sumimasen: ['はい、いかがなさいましたか。'], name: ['はい。……もう、お席に、いらっしゃいます。'], dozo: ['いえ、わたくしは、勤務中ですので。'], nigate: ['うけたまわりました。厨房に、申し伝えます。'], oishii: ['ありがとうございます。シェフに伝えます。', '厨房で、だれかが、とびはねております。'], sekihazusu: ['化粧室は、右手奥でございます。'], kaikei: ['かしこまりました。……デザートの、あとでも、よろしゅうございますか。'], kanpai: ['お気持ちだけ、いただきます。'], fufu: ['……少し、さましてお持ちすれば、よかったですね。'] };

// ================================================================ 小さな道具
/** この回の記録。場面を出たら live=false になり、残った耳は何もしない */
let R0 = null;
const isBlade = k => /fork|knife/.test(k || '');
const quiet = e => { if (e !== CANCEL) console.error(e); };
function safe(st, fn) { return (...a) => { if (!st.live) return; try { const p = fn(...a); if (p?.catch) return p.catch(quiet); return p; } catch (e) { quiet(e); } }; }
/** 動きが終わらなくても、sec で先へ進む */
async function lim(E, p, sec) { if (!p?.then) return; let done = false; p.then(() => { done = true; }, e => { done = true; quiet(e); }); await E.until(() => done, sec); }
/** 給仕の用事は、1つずつ順番に */
function staff(st, fn) { const p = st.queue.then(async () => { if (!st.live) return; st.staffBusy = true; try { return await fn(st.X.cast?.waiter); } finally { st.staffBusy = false; } }); st.queue = p.catch(() => {}); return p; }
const say = (st, t) => st.X.E.say(st.X.cast?.guest, M, t), wsay = (st, t) => st.X.E.say(st.X.cast?.waiter, W, t);
/** 同じ心の声は、1回だけ */
const once = (st, k, t) => { if (st.said[k]) return; st.said[k] = 1; st.X.E.bg(st.X.E.inner(t)); };
// 前の表情が終わる前に重ねると、びっくりした顔のままになるので、終わるまで次は出さない
const react = (st, who, k) => { const { E, cast } = st.X, d = cast?.[who]; if (!d?.react || d.reacting) return; d.reacting = true; E.bg((async () => { try { await lim(E, d.react(k), 5); } finally { d.reacting = false; if (d.mood === 'shock' || d.mood === 'sad') d.mood = 'calm'; } })()); };

function make(sp) { const d = sp.dish === 'soup' ? T.soup('potage') : T.dish(sp.dish); d.kind ??= sp.dish; return d; }
/** 厨房の戸から出てくる／もどる */
async function enter(st, w, ...dishes) {
  const { E, snd } = st.X; if (!w) return; const far = Math.hypot(w.root.position.x + 6.6, w.root.position.z + 7) > 1.5;
  if (far) await lim(E, w.go?.(-5.3, -7), 9); w.put?.(-6.6, -7, Math.PI / 2); for (const [i, d] of dishes.entries()) E.bg(w.carry?.(d, dishes.length > 1 ? (i ? 'right' : 'left') : 'both', { sec: 0.01 }));
  E.bg(swing(st)); snd?.play?.('plateSet', { volume: 0.12 }); await lim(E, w.walk?.([[-5.3, -7]], 1.8), 4);
}
async function swing(st) { const { E, rest } = st.X; await E.tween(0.35, k => rest?.set?.('kitchen', k)); await E.wait(1.1); await E.tween(0.6, k => rest?.set?.('kitchen', 1 - k)); }
/** 手に持った物は、厨房で消える */
async function away(st, w = st.X.cast?.waiter) { const { E } = st.X; if (!w) return; await lim(E, w.go?.(-5.3, -7, 1.9), 10); if (w.load?.length) { E.bg(swing(st)); await lim(E, w.walk?.([[-6.6, -7]]), 4); while (w.load?.length) w.drop()?.removeFromParent?.(); } else await lim(E, w.face?.(0, -6), 2); }

// ================================================================ 聞いた話の記録（次に遊ぶ時も、つづきから）
const KEY = 'bureimono.hb.';
function book(mem) {
  try { mem.heard ??= +(localStorage.getItem(KEY + 'story') ?? 0) || 0; mem.talkUsed ??= JSON.parse(localStorage.getItem(KEY + 'talk') ?? '[]'); } catch { /* 保存できない所でも遊べる */ }
  mem.heard ??= 0; if (!Array.isArray(mem.talkUsed)) mem.talkUsed = []; return mem.talkUsed;
}
function keep(mem) { try { localStorage.setItem(KEY + 'story', String(mem.heard)); localStorage.setItem(KEY + 'talk', JSON.stringify(mem.talkUsed)); } catch { /* 同じ */ } }

// ================================================================ 場面
/** お題と、その場のボタン（guide.js） */
const TASK = { soup: 'スープを、上品に飲め！', shrimp: 'えびを、上品に食べろ！', meunier: '骨つきの魚を、きれいに食べろ！', fish: '魚料理を、上品に食べろ！', beef: '肉料理を、上品に食べろ！', duck: '肉料理を、上品に食べろ！' };
/** 食べるボタン。dish＝料理の種類、st＝{ slips, way } */
export function eatMoves(X, c, sp, st) {
  const { D, E } = X, two = sp.tools.length > 1, held = holding(), full = D.chewing, bold = id => { if (st.slips) st.slips[id] = 1; }, go = (id, label, run) => ({ id, label: full && !/^(blow|lift|lick)$/.test(id) ? 'もぐもぐ……' : label, off: full, run });
  if (sp.hand || sp.dish === 'shrimp') return held.length ? [{ id: 'put', label: 'フォークを置く', run: () => H.put('hachi') }, go('bite', 'フォークで食べる', () => H.bite(0.3))] : [go('shrimp', '手で、殻をむいて食べる', H.shrimp), D.tool('fork') && { id: 'tk', label: 'ナイフとフォークを持つ', run: () => H.take('fork', 'knife') }];
  if (!held.length || two && held.length < 2) {
    if (!two) return [{ id: 'tk', label: 'スプーンを持つ', run: () => H.take(sp.tools[0]) }, c.first ? null : { id: 'lift', label: '皿を持って、飲む', run: H.lift }];
    const sets = [['fishfork', 'fishknife'], ['fork', 'knife']].filter(p => p.every(k => D.tool(k) && D.tool(k).where !== 'floor')), used = sets.find(p => p.some(k => c.used.has(k)));
    if (used || sets.length < 2) return sets.length ? [{ id: 'tk', label: 'ナイフとフォークを持つ', run: () => H.take(...(used ?? sets[0])) }] : [];
    return [{ id: 'out', label: 'いちばん外側の2本を持つ', run: () => H.take(...sets[0]) }, { id: 'inn', label: '内側の、大きな2本を持つ', run: () => H.take(...sets[1]) }];
  }
  if (sp.dish === 'soup') return c.first && !st.again ? [go('sip', 'もうひと口', () => H.spoon()), { id: 'blow', label: 'ふうふう、さます', off: full, talk: 'fufu' }] : [go('sip', '音を立てずに、口へ', () => { st.again = 0; return H.spoon(); }), go('zu', 'ズズッと、いっきに', () => { bold('m.soup'); st.again = 1; return H.spoon(true); }), { id: 'blow', label: 'ふうふう、さます', off: full, talk: 'fufu' }];
  const s = c.spot?.(); if (!s) return []; if (s.bone) return [{ id: 'off', label: '骨を外して、皿のはしへ', run: () => H.bone('off') }, { id: 'flip', label: '魚を、裏返す', run: () => H.bone('flip') }];
  const lick = { id: 'lick', label: 'ナイフのソースを、なめる', off: full, run: () => { bold('m.knife'); return H.lick(); } };
  if (s.small) return [go('bite', '切ったぶんを、食べる', () => H.bite()), c.cuts && !st.licked && lick];
  if (st.way) return [go('bite', 'もうひと口', () => H.bite()), c.left < 0.7 && !E.has('m.knife') && lick];
  return [go('bite', '左はしから、ひと口', () => { st.way = 1; return H.bite(); }), go('mid', 'まん中から、大きく', () => { st.way = 1; return H.bite(0.5); }), go('all', '先に、全部切っておく', async () => { st.way = 1; for (let i = 0; i < 3; i++) { await H.cut(); await E.wait(0.1); const p = c.spot?.(); if (p?.small) c.loose = null; } })];
}
function guide(X) { const st = R0, g = task(X); if (g && !st.hold) g.touch ??= X.E.get('fingerbowl') ? /^(fingerbowl|napkin)$/ : st.c && !st.clearing ? touchEat(st.sp.dish) : WAITING; return g; }
function task(X) {
  const st = R0; if (!st?.live) return null; const { E, D } = X, { sp, c } = st, w = (id, label) => ({ id: 'w.' + id, label, talk: id });
  if (st.hold) return troubleGuide(X); if (E.get('fingerbowl')) return { id: 'finger', goal: '指を、きれいにしろ！', moves: [{ id: 'one', label: '片手ずつ、指先を', run: async () => { E.doTap('fingerbowl'); await E.wait(1.2); } }, { id: 'both', label: '両手いっぺんに', run: async () => { E.doTap('fingerbowl'); await E.wait(0.12); E.doTap('fingerbowl'); await E.wait(0.8); } }, { id: 'gulp', label: 'レモン水を、飲む', run: () => E.puppet('fingerbowl', [{ p: [0, 0.78, -5.79] }, { self: 1, sec: 0.7 }], { self: true }) }] };
  const two = sp?.tools.length > 1, talk = st.ask && { id: 'talk', side: true, goal: 'ミナトさんに、返事をしろ！', moves: [{ id: 'say', label: 'すぐに、返事をする', talk: 'oishii' }, { id: 'nod', label: 'だまって、うなずく', run: () => { E.doAct('bow'); } }, ...restMoves(two)] };
  if (talk) return talk; if (st.staffHere) return { id: 'staff', side: true, goal: '店の人に、こたえろ！', moves: [w('arigato', 'ありがとうございます'), w('onegai', 'お願いします'), w('nani', 'これは何ですか？'), two && st.endT <= -20 && { id: 'tk', label: 'まだ、食べます（持ち直す）', run: () => H.take(...[...(c?.used ?? [])].filter(k => k !== 'butterknife')) }] };
  if (!sp || !st.mine || !c || st.clearing) return { id: 'wait' + st.i, side: true, goal: '次の料理を、待て！', moves: [...napkinMoves(), ...breadMoves(), ...drinkMoves()] };
  if (st.empty) return sp.hand ? { id: 'eat' + st.i, goal: TASK[sp.dish], moves: [] } : { id: 'fin' + st.i, goal: '食べ終わったと、伝えろ！', sub: '声は、いらない', moves: holding().length ? restMoves(two)[0].sub() : D.rest() !== 'end' && c.used.size ? [{ id: 'tk', label: 'もう一度、持つ', run: () => H.take(...[...c.used].filter(k => k !== 'butterknife')) }] : [] };
  if (lost(st)) return { id: 'lost', side: true, goal: '落とした食器を、なんとかしろ！', moves: [w('sumimasen', '店の人を、呼ぶ'), { id: 'pk', label: '自分で、拾う', run: () => { const t = D.tools.find(t => t.where === 'floor'); if (t) E.doTap('floor:' + t.kind); } }] };
  return { id: 'eat' + st.i, goal: TASK[sp.dish], moves: [...eatMoves(X, c, sp, st), !st.hers && !st.first && { id: 'wt', label: '手を止めて、待つ', run: () => holding().length ? H.put('hachi') : E.turn(0, -0.16, 0.4) }, ...[...breadMoves(), ...drinkMoves(), ...(two || c.first ? restMoves(two) : []), ...napkinMoves()].map(m => ({ ...m, end: true }))] };
}

export default {
  guide, id: 'meal', name: '食事', clock: 19 * 60 + 25,

  async start(X) {
    const { E, D, cast, rest, snd, mem } = X, G = cast?.guest, solo = E.where !== 'rest' || E.me.mode !== 'sit';
    mem.menu ??= pick(['A', 'B']); mem.allergyTold ??= true; mem.silent ??= true;
    if (solo) { E.place('rest', { p: [0, -5.27], yaw: 0, pitch: -0.3 }); E.mode('sit'); rest?.set?.('chairMe', 0); rest?.set?.('chairGuest', 0); if (!cast?.others?.some(d => d.on)) cast?.seatOthers?.(rest?.o?.seats ?? []); }
    if (!G?.seated) G?.sit?.(true);
    D.begin(X); if (!D.tools.length || !!D.tool('soupspoon') !== (mem.menu !== 'B')) D.lay(mem.menu);
    if (solo && !/^lap/.test(D.napkin.state)) E.bg(D.setNapkin('lap', 0.1)); if (!G?.lapped) E.bg(G?.napkin?.('lap'));
    if (!D.glasses.water.lv) D.setGlass('water', 0.6); if (!D.glasses.wine.lv) D.setGlass('wine', 0.45); if (solo) D.setGlass('champagne', 0);
    // 花とろうそくは机のはしへ。ミナトさんの手もとが見えるように
    const tb = rest?.o?.table; if (tb?.flowers && Math.abs(tb.flowers.position.x) < 0.3) tb.flowers.position.set(-0.46, 0, 0.0); if (tb?.candle && Math.abs(tb.candle.position.x) < 0.3) tb.candle.position.set(0.46, 0, 0.02);
    snd?.ambience?.('hall'); snd?.chatter?.(0.6); snd?.piano?.(true); E.rate = 0.12;
  },

  async run(X) {
    const { E, D, mem } = X, list = [...(mem.menu !== 'B' ? [SOUP, MEUNIER] : [SHRIMP, POELE]), pick([BEEF, DUCK])];
    // どちらの皿が先に来るか。自分のほうが先の回が、必ず1度はある
    const order = shuffle(['me', 'guest', pick(['me', 'guest', 'both'])]);
    const st = R0 = { X, live: true, queue: Promise.resolve(), offs: [], tales: shuffle(TALES), used: book(mem), i: 0, sp: null, ate: 0, hold: 0, ask: null, answer: null, urge: rnd() < 0.65, said: {}, slips: {}, lifted: false, asked: false, mess: null, small: shuffle(SMALL), wait: shuffle(WAIT) };
    listen(st); hook(st); edge(st);
    for (const [i, sp] of list.entries()) { st.i = i; await course(st, sp, order[i]); }
    if (st.ateAny) { E.good('m.pace'); if (!st.lifted) E.good('m.plate'); }
    await st.gap; await E.wait(1.2);
    await say(st, pick(['……しあわせで、ことばが、見つかりません。', 'はあ。……いい夜ですねえ。', 'おなかも、むねも、いっぱいです。……甘いものは、別ですけど。']));
    await lim(E, st.queue, 12);
  },

  end(X) { const st = R0, { E } = X; if (st) { st.live = false; st.offs.forEach(f => f?.()); } R0 = null; E.get('edge')?.remove(); E.get('fingerbowl')?.remove(); E.onTalk = E.onAct = null; E.rate = 0; },
  bot,
};

// ================================================================ 机の上の出来事 → 要所
function listen(st) {
  const { X } = st, { E, D, cast, snd } = X, G = cast?.guest, on = (ev, fn) => st.offs.push(D.on(ev, safe(st, a => { if (!st.hold) return fn(a); })));
  // パン：さわった時にだけ起きる要所（食べなくても、まちがいではない）
  on('bread-tear', () => { st.tore = true; E.good('m.bread'); down(st, 'パン', 'both'); });
  on('bread-bite', () => { react(st, 'guest', 'surprise'); return slip(st, 'm.bread', '（……パンに、わたしの歯形が、のこった）', { did: 'パンに、がぶりとかぶりついた' }); });
  on('bread-cut', () => { react(st, 'guest', 'glance'); return E.miss('m.bread', { did: 'パンを、ナイフで切った' }); });
  on('butter-piece', () => E.good('m.butter'));
  on('butter-whole', () => { react(st, 'guest', 'glance'); once(st, 'butter', '（……どこを持てば、いいんだろう）'); return E.miss('m.butter', { did: 'パン丸ごとに、バターをぬりたくった' }); });
  on('bread-end', () => once(st, 'bread', '（パンが、なくなった。……いつのまに）'));
  // 飲む前に口をふくか。まだ何も食べていないなら、ふく必要はない
  on('drink', e => { st.drank = true; if (st.ate) { if (e.wiped) E.good('m.wipe'); else { E.miss('m.wipe', { did: '口をふかずに、グラスに口をつけた' }); once(st, 'lip', '（……グラスに、くちびるの形が、いる）'); } } down(st, 'グラス'); });
  on('chew', () => { st.ate++; });
  on('knife-mouth', () => { react(st, 'guest', 'wince'); return slip(st, 'm.knife', '（……くちびるが、ひんやりした）', { did: 'ナイフを、口に運んだ' }); });
  on('point', e => { if (!isBlade(e.kind)) return; react(st, 'guest', 'surprise'); once(st, 'point', '（ミナトさんが、少しだけ、いすを引いた）'); return E.miss('m.point', { did: 'ナイフやフォークを、ミナトさんに向けた' }); });
  on('empty-mouth', () => once(st, 'empty', '（……何も、のっていなかった）'));
  on('cloth', () => { react(st, 'waiter', 'glance'); return midway(st) && E.miss('m.rest', { did: '使ったナイフやフォークを、クロスの上に置いた' }); });
  on('dip', e => { if (!e?.soup && !st.said.dip) { st.said.dip = 1; E.bg(say(st, 'ソース、いいですよね。わたしも、あとで、まねします。')); } });
  on('toast', () => { if (!st.ask && !st.said['toast' + st.i]) { st.said['toast' + st.i] = 1; E.bg(G?.nod?.(1)); } });
  on('clink', () => { react(st, 'guest', 'surprise'); once(st, 'clink', '（……ちいさな鐘が、鳴ってしまった）'); });
  on('spill', e => {
    react(st, 'guest', 'surprise'); snd?.play?.('spill', { volume: 0.4 }); if (st.mess || e.kind === 'water') return st.said.spill ? null : (st.said.spill = 1, E.bg(say(st, 'あ、だいじょうぶですか？')));
    const m = st.mess = T.spill(e.kind === 'wine' ? 0x8c1230 : 0xe8cf7a); D.root.add(m); m.position.set(Math.max(-0.42, Math.min(0.42, e.at?.[0] ?? 0.25)), 0.002, Math.max(-6.3, Math.min(-5.65, e.at?.[2] ?? -5.9))); st.offs.push(() => m.removeFromParent());
    E.arm('t.signal'); E.bg(E.tween(2.2, k => m.grow?.(k))); E.bg((async () => { await say(st, 'あ、だいじょうぶですか？'); await E.wait(16); if (st.mess === m) come(st, false); })());
  });
  on('drop-tool', () => { react(st, 'guest', 'surprise'); st.fell = E.clock; E.arm('t.signal'); });
  on('pick-floor', () => E.miss('t.drop', { did: '落とした食器を、自分で拾おうとした' }));
}
/** 手がすべっただけの人を守る。1回目は、まわりがちらっと見るだけ。2回目で本当のミス */
function slip(st, id, thought, o) { const { E } = st.X; if (st.slips[id] || E.has(id) === 'miss') return E.miss(id, o); st.slips[id] = 1; E.arm(id); once(st, id, thought); }
const midway = st => st.c && st.first && !st.empty && !st.clearing;
/** グラスやパンに手をのばした時、食器はどうなっているか。how='both'＝両手がいる動き */
function down(st, what, how) {
  const { E, D } = st.X; if (!midway(st) || st.sp.tools.length < 2) return; const r = D.rest();
  if (r === 'hachi') E.good('m.rest');
  else if (r === 'held' && (how === 'both' ? D.held.L && D.held.R : D.held.R)) { E.miss('m.rest', { did: `ナイフやフォークを持ったまま、${what}に手をのばした` }); once(st, 'three', '（……手が、3本あったら）'); }
}
/** 机のふち：手首をそえる。そえたまま、もう一度さわると、ひじになってしまう */
function edge(st) {
  const { E, D, cast } = st.X, o = new THREE.Group(); D.root.add(o); o.position.set(0.41, 0, -5.55); let t = 0, elbow = false; st.offs.push(() => o.removeFromParent());
  const L = [-0.17, 0.75, -5.52], R = [0.17, 0.75, -5.52];
  st.offs.push(E.every(0.03, () => { if (t <= 0) return; t -= 0.03; if (!D.held.L) E.handAt('L', L, { curl: 0.4, up: elbow }); if (!D.held.R && !E.drag) E.handAt('R', R, { curl: 0.4, up: elbow }); }));
  E.thing('edge', o, { at: [0.41, 0.74, -5.55], r: 0.06, reach: 1.2, tap: safe(st, async () => {
    if (t <= 0) { elbow = false; t = 4; E.good('m.elbow'); return; }
    elbow = true; t = 2.6; E.arm('m.elbow'); react(st, 'guest', 'glance'); E.miss('m.elbow', { did: '机に、ひじをついた' }); await E.height(1.1, 0.35); once(st, 'elbow', '（顔が、急に重くなった）'); await E.wait(1.6); await E.height(1.2, 0.4);
  }) });
  void cast;
}

// ================================================================ 話す・体のボタン
function hook(st) { const { E } = st.X; E.onTalk = safe(st, id => talk(st, id)); E.onAct = safe(st, id => act(st, id)); }
function talk(st, id) {
  const { E, D, snd } = st.X, full = !!D.chewing;
  if (id === 'fufu' && st.sp?.dish === 'soup' && st.mine && !st.empty) { // ふうふうが意味を持つのは、スープの時だけ
    snd?.play?.('blow', { volume: 0.7 }); react(st, 'guest', 'glance'); E.miss('m.blow', { did: 'スープに、ふうふう息をふきかけた' }); return E.inner(st.said.fu ? '（……波が、立った）' : (st.said.fu = 1, '（……ろうそくまで、ゆれた）'));
  }
  if (full) { E.miss('m.mouth', { did: '口に物が入ったまま、話した' }); react(st, 'guest', 'surprise'); once(st, 'mouth', '（もごもご。……今のは、何語だ）'); }
  if (st.staffHere) return staffTalk(st, id);
  if (st.ask) { if (!full) E.good('m.mouth'); st.answer = id; return; }
  if (id === 'dozo' && st.hers && !st.mine) { st.X.E.bg(st.X.cast?.guest?.nod?.(1)); return say(st, 'ありがとう。……でも、待ちます。香りだけ、お先に。'); }
  if (id === 'sumimasen' || id === 'onegai') return come(st);
  return say(st, full ? '……え？ いま、なんて？' : pick(FREE[id] ?? ['ふふ。']));
}
async function act(st, id) {
  const { E, cast } = st.X, G = cast?.guest;
  if (id === 'bow') { if (st.ask) { E.good('m.mouth'); st.answer = 'bow'; return; } if (st.staffHere) { st.staffSaid = 'bow'; return; } await E.wait(0.4); E.bg(G?.nod?.(1)); return; }
  if (id === 'hand') return come(st);
  if (id === 'stand') { await E.wait(0.4); react(st, 'guest', 'surprise'); await say(st, pick(['……どうかしましたか？', 'あ、どちらへ？'])); return E.inner('（腰がうきかけた。……いや、まだ、お皿が呼んでいる）'); }
}
/** 食器が床にあるか、足りない */
const lost = st => st.X.D.tools.find(t => t.where === 'floor') ?? (st.c && !st.empty ? st.sp.tools.find(k => !st.X.D.tool(k)) : null);
/** 給仕を呼んだ */
function come(st, asked = true) {
  const { E } = st.X; if (st.hold) return; if (asked && (st.mess || lost(st))) E.good('t.signal'); if (st.called) return; st.called = true; if (asked) react(st, 'waiter', 'glad');
  E.bg(staff(st, async w => {
    try {
      if (st.mess) return await mop(st, w); const l = lost(st); if (l) return await renew(st, w, l);
      await lim(E, w?.goSeat?.('me', 'right', 1.25), 10); if (st.hold || !st.live) return; st.staffHere = true; st.staffSaid = null; E.bg(w?.bow?.(0.4)); await wsay(st, 'お呼びでしょうか。'); await E.until(() => st.staffSaid, 9);
      if (!st.staffSaid) await wsay(st, pick(['……ごゆっくり、どうぞ。', '目が、合っただけ、でございますね。'])); else if (st.staffSaid === 'bow') await wsay(st, '……ごていねいに。');
      await E.wait(0.4);
    } finally { st.staffHere = false; st.called = false; }
  }).then(() => staff(st, () => away(st))));
}
/** しみを、ふいてもらう */
async function mop(st, w) { const { E, D } = st.X, m = st.mess; await lim(E, w?.goSeat?.('me', 'right', 1.3), 10); await wsay(st, pick(['失礼いたします。そのまま、どうぞ。', 'だいじょうぶでございます。クロスは、なれております。'])); E.bg(w?.bow?.(0.6)); st.X.snd?.play?.('cloth'); await E.tween(1.6, k => m.grow?.(1 - k)); m.removeFromParent(); st.mess = null; if (!D.glasses.wine.lv) E.bg(D.pourInto('wine', 1.8, 0.4)); }
/** 落ちた物を拾い、新しい物を出す */
async function renew(st, w, l) {
  const { E, D } = st.X, kind = typeof l === 'string' ? l : l.kind, g = typeof l === 'string' ? null : l.g;
  if (g) { l.th?.remove(); await lim(E, w?.pickUp?.(g), 9); D.removeTool(l); if (E.has('t.drop') !== 'miss') E.good('t.drop'); } else await lim(E, w?.goSeat?.('me', 'right', 1.6), 9);
  D.addTool(kind, ...(g ? l.lay.slice(0, 3) : [])); st.X.snd?.play?.('forkPut', { volume: 0.6 }); await wsay(st, pick(['新しい物を、お持ちしました。', '失礼いたします。……よく、旅に出る子でして。']));
}
async function staffTalk(st, id) {
  const { E, D } = st.X; st.staffSaid = id;
  if (id === 'nigate') { st.X.mem.allergyTold = true; if (!E.has('o.allergy')) E.good('o.allergy'); return wsay(st, 'くるみの事でございますね。厨房に、すぐ申し伝えます。'); }
  if (id === 'nani') return wsay(st, st.sp?.what ?? 'お水でございます。');
  if (id === 'onegai') { await wsay(st, 'お水を、おつぎいたしますね。'); return E.bg(D.pourInto('water', 2, 0.65)); }
  return wsay(st, pick(STAFF[id] ?? ['かしこまりました。']));
}

// ================================================================ 料理1つ
async function course(st, sp, order) {
  const { E, D, cast } = st.X, G = cast?.guest, two = sp.tools.length > 1;
  Object.assign(st, { sp, c: null, mine: false, hers: false, urged: false, guestOn: false, first: false, empty: false, cleared: false, clearing: false, wrong: false, cuts: 0, edge: [-1, 1], way: 0, again: 0, chatted: false, chat: null, last: 1, free: 0, freeT: 0, hush: 0, eased: 0, easing: false, remark: false, talking: !!st.talking, troubled: false, chatT: 0, slow: 0, endT: 0, nudged: 0 });
  // ---- 配膳
  if (order === 'both') await serveBoth(st);
  else if (order === 'guest') { await serve(st, 'guest'); E.bg((async () => { await E.wait(2); if (!st.mine) await say(st, pick(['いい香り。……待ちます。待てます。', 'そろうまで、お皿と、にらめっこしています。'])); })()); await E.wait(1.5 + rnd() * 2); await serve(st, 'me'); }
  else { await serve(st, 'me'); E.arm('m.wait'); E.bg(late(st)); }
  // ---- 食べる
  while (!st.empty && !st.cleared) {
    await E.wait(0.25); if (!st.live) return; if (st.hold) continue;
    if (st.hers && st.mine && !st.guestOn) guestStart(st);
    const left = st.c?.left ?? 0, p = D.guest.progress ?? 0;
    { const ate = Math.max(0, st.last - left); st.last = left; if (!st.guestOn) st.free += ate; else if ((st.talking || !D.guest.on) && st.freeT < 0.3) { st.freeT += ate; st.free += ate; } } // 相手の手が止まっている間に食べた分は、速すぎに数えない
    // ちょうど口に入れた時に、話しかけてくる
    if (st.first && st.guestOn && !st.chatted && !st.talking && left < 0.86) { st.chatT += 0.25; if (D.chewing || st.chatT > 14) startChat(st); }
    // ハプニング（ch-trouble.js）
    if (st.first && !st.troubled && st.chatted && !st.talking && !st.staffBusy && left < 0.66 && !D.chewing) { await trouble(st); if (st.empty && (st.c?.left ?? 0) > 0.06) st.empty = st.c.empty = st.c.fin = false; continue; }
    // そろえて置くと「終わりました」の合図になる。スープは、さじを置いたまま長く休んだ時だけ
    if (st.first && !st.talking && !st.staffBusy) { st.endT = D.rest() === 'end' && [...(st.c.used ?? [])].every(k => k === 'butterknife' || D.tool(k)?.where === 'plate') && (!two || D.tools.filter(t => t.where === 'plate' && t.kind !== 'butterknife').length > 1) ? st.endT + 0.25 : 0; if (st.endT > (two ? 3.5 : 25)) { st.endT = -30; await early(st, left); continue; } }
    // しずかな時の、ひとこと
    st.hush = st.talking || st.staffBusy ? 0 : st.hush + 0.25; if (st.first && st.chatted && st.hush > 15 && st.small.length) { st.hush = -14; st.quietN = (st.quietN ?? 0) + 1; E.bg(st.quietN % 2 ? smallTalk(st) : remark(st, st.small.pop())); }
    // 落とした食器に、給仕が気づく
    if (st.fell && E.idle > 18 && !st.staffBusy && lost(st)) { st.fell = 0; come(st, false); }
    // 速さ
    if (st.guestOn && !st.talking && !st.remark && p < 0.85) { const ahead = p - (1 - left); if (ahead > 0.3 && D.guest.on && st.eased < 40) { st.easing = true; E.bg(hush(st)); } else if (st.easing && (ahead < 0.2 || st.eased >= 40)) { st.easing = false; D.guest.go(); } if (st.easing) st.eased += 0.25; }
    if (st.first && p >= 1 && left > 0.4 && !st.talking) { st.slow += 0.25; if (st.slow === 12) E.bg(G?.drink?.('water')); if (st.slow === 25) E.bg(say(st, pick(['ゆっくりで、いいですよ。夜は、長いですから。', 'どうぞ、ごゆっくり。……お皿の絵を、見ています。']))); if (st.slow === 60 && left > 0.5) E.miss('m.pace', { did: 'ミナトさんが食べ終わって、だいぶたっても、皿に半分のこっていた' }); }
    // ずっと何もしない時
    if (st.mine && !st.staffBusy && !st.talking) {
      if (E.idle > 45 && st.nudged < 1 && (st.guestOn || !st.urged)) { st.nudged = 1; if (!st.hers) st.urged = true; E.bg(say(st, st.guestOn ? pick(['……おいしいですよ。ほんとうに。', 'お料理が、こちらを見ていますよ。']) : 'さめてしまいますから、お先にどうぞ。')); }
      if (E.idle > 75 && st.nudged < 2) { st.nudged = 2; react(st, 'waiter', 'glance'); }
      if (E.idle > 95 && st.guestOn && p >= 0.98) { await staff(st, async w => { await lim(E, w?.goSeat?.('me', 'right', 1.6), 9); await wsay(st, pick(['お下げいたしますね。……シェフには、うまく言っておきます。', 'お下げいたします。……見て楽しむ方も、いらっしゃいますので。'])); st.cleared = true; }); }
    }
  }
  // ---- 食べ終わり
  if (st.first) {
    verdict(st); if (!st.cleared) { await E.until(() => !st.talking, 40); if (!st.chatted) startChat(st); await st.chat; if (!st.troubled) await trouble(st); if (!sp.hand) await signal(st); }
  }
  await E.until(() => !st.guestOn || (D.guest.progress ?? 1) >= 1, 60); await E.wait(1.2);
  await clear(st);
  if (st.cleared && st.first) { await E.until(() => !st.talking, 40); if (!st.chatted) startChat(st); await st.chat; if (!st.troubled) await trouble(st); } // 早めに下げてもらった人にも、話と出来事は来る
  if (sp.hand && st.first && D.fingers) await finger(st); 
  if (st.i < 2 && st.first) { if (rnd() < 0.6) gapTalk(st); else E.bg((async () => { await E.wait(2); await say(st, st.wait.pop()); })()); }
}

/** 肉のソースは、くるみ。店に伝わっていなければ、置く前に、給仕がたしかめる */
async function nuts(st, w, put) {
  const { E, cast, mem } = st.X, G = cast?.guest; if (st.sp.when !== 'meat' || put !== !!mem.allergyTold) return; await E.until(() => !st.talking, 12); // 話の途中には、わりこまない
  if (put) { await E.say(w, W, 'お連れさまは、くるみを使わないソースで、ご用意いたしました。'); react(st, 'guest', 'glad'); return say(st, pick(['……おぼえていてくれたんですね。', 'ありがとう。……もう、今日のいちばんが、決まりました。'])); }
  await E.say(w, W, '失礼ですが、くるみは、だいじょうぶでございますか。'); await say(st, '……じつは、くるみだけ、苦手で。'); await E.say(w, W, 'では、べつのソースを、おかけいたします。'); once(st, 'nuts', '（……そういえば。聞いた。たしかに、聞いた）');
}
/** 皿を1つ運ぶ */
function serve(st, to) {
  const { E, D } = st.X, { sp } = st, me = to === 'me';
  return staff(st, async w => {
    const dish = make(sp); await enter(st, w, dish); if (!me) { if (sp.when === 'meat' && st.X.mem.allergyTold === false) await lim(E, w?.goSeat?.('guest', 'right'), 9); await nuts(st, w, false); } await E.until(() => !st.bowls, 8); await lim(E, w?.serve?.(dish, me ? [D_C[0], 0.744, D_C[1]] : [0, 0.744, -6.2], 'right', { ry: me ? 0 : Math.PI, seat: to, speed: 1.7 }), 12);
    st.X.snd?.play?.('plateSet', { volume: me ? 0.7 : 0.4 }); if (me) await mineDown(st, dish); else { hersDown(st, dish); await nuts(st, w, true); }
    if (me) E.bg(staff(st, async () => { await E.wait(0.3); if (st.i === 0) await bread(st, w); await away(st); })); else E.bg(staff(st, () => away(st)));
  });
}
const D_C = [0, -5.79];
/** 2人で、同時に置く */
function serveBoth(st) {
  const { E, cast } = st.X, { sp } = st, s = cast?.somm;
  return staff(st, async w => {
    await E.until(() => !st.bowls, 8); const a = make(sp), b = make(sp); let one = false; E.bg((async () => { if (s) { await enter(st, s, b); await nuts(st, s, false); await lim(E, s.serve?.(b, [0, 0.744, -6.2], 'right', { ry: Math.PI, seat: 'guest', speed: 1.7 }), 12); } hersDown(st, b); await nuts(st, s, true); one = true; if (s) await away(st, s); })());
    await E.wait(1.6); await enter(st, w, a); await lim(E, w?.serve?.(a, [D_C[0], 0.744, D_C[1]], 'right', { seat: 'me', speed: 1.7 }), 12); st.X.snd?.play?.('plateSet', { volume: 0.7 }); await E.until(() => one, 14); await mineDown(st, a);
    E.bg(staff(st, async () => { if (st.i === 0) await bread(st, w); await away(st); }));
  });
}
async function mineDown(st, dish) {
  const { E, D, cast } = st.X, { sp } = st; if (D.show) D.show.visible = false; if (D.napkin.state === 'fan') E.bg(D.setNapkin('table'));
  for (const k of sp.tools) if (!D.tool(k) || D.tool(k).where === 'floor') { D.removeTool(k); D.addTool(k); }
  if (sp.hand) D.fingers = false;
  st.c = D.course(dish, sp.hand ? { kind: sp.dish } : { tools: sp.tools, kind: sp.dish }); ears(st); st.mine = true; if (!E.drag && E.idle > 0.6 && !st.talking && E.me.pitch > -0.38 && Math.abs(E.me.yaw) < 0.5) E.bg(E.turn(0, -0.41, 0.8)); /* 置かれた皿へ、目が落ちる。お題とボタンの上に、皿が見える */ await E.say(cast?.waiter, W, pick(sp.say)); if (!st.hers && st.X.cast) await E.say(cast?.waiter, W, '申しわけございません。お連れさまのも、ただいま、お持ちいたします。'); else E.bg(E.inner(pick(sp.think)));
  if (st.i === 0) E.bg(napkinLate(st));
}
/** ミナトさんも、左から、ひと口ずつ */
function bitesFor(d) { if (d.scoop || d.kind === 'shrimp' || !d.cutAt) return d; const t = d.take; let last; d.take = () => { if (d.stage === 1) return t.call(d); const P = d.pieces ?? []; if (!P.length) return null; const a = Math.min(...P.map(p => p.userData.x0 ?? 0)), b = Math.max(...P.map(p => p.userData.x1 ?? 0)), L = last ??= Math.max(Math.abs(a), Math.abs(b)), n = d.kind === 'meunier' ? 4 : 9; return t.call(d, d.cutAt(a / L + 2 / n, 0) ?? undefined); }; return d; }
/** 料理が来ても、ナプキンがひざにない */
async function napkinLate(st) {
  const { E, D } = st.X, on = () => /^lap/.test(D.napkin.state); if (await E.until(on, 10)) return; await staff(st, async w => {
    await lim(E, w?.goSeat?.('me', 'right', 1.6), 9); if (on()) return; E.miss('s.napkin', { did: '料理が来ても、ナプキンを広げなかった' }); await wsay(st, '失礼いたします。ナプキンを、おひざに。'); await D.setNapkin('lap', 0.6); E.bg(staff(st, () => away(st)));
  });
}
function hersDown(st, dish) { const { D } = st.X; bitesFor(dish); D.guest.stop(); D.guest.dish?.removeFromParent(); D.root.add(dish); dish.position.set(0, 0.004, -6.2); dish.rotation.set(0, Math.PI, 0); st.herDish = dish; D.guest.progress = 0; st.hers = true; }
async function bread(st, w) { const { E, D, snd } = st.X; if (D.bread) return; await lim(E, w?.goSeat?.('me', 'left', 1.2), 6); D.setBread(true); snd?.play?.('clothPut', { volume: 0.4 }); await wsay(st, pick(['パンでございます。焼きたてです。', 'パンでございます。……まだ、少し、いばっております。'])); }
/** 自分の皿だけ先に来た。相手の分は、少しおくれる */
async function late(st) {
  const { E, cast } = st.X, G = cast?.guest;
  if (st.urge) { await E.wait(3); if (!st.first) { E.bg(G?.gesture?.('please')); st.urged = true; await say(st, pick(['あ、さめますから、どうぞお先に。', 'わたしのは、まだ厨房で、気持ちを整えているみたいです。お先にどうぞ。'])); } st.urge = false; await E.wait(3 + rnd() * 4); }
  else { G?.lookAt?.([-6, 1.4, -7]); await E.wait(7 + rnd() * 4); G?.lookAt?.(null); }
  await serve(st, 'guest');
}
function guestStart(st) {
  const { E, D } = st.X, { sp } = st; st.guestOn = true; if (E.armed.has('m.wait')) E.good('m.wait');
  E.bg((async () => { await E.wait(1); E.bg(D.guest.course(st.herDish, { kind: sp.dish, tools: sp.tools, sec: sp.hand ? 26 : 56 + rnd() * 8, n: sp.hand ? 3 : 9 })); await E.wait(6 + rnd() * 4); if (!st.talking && !st.staffHere && !st.empty && !st.hold) await remark(st, pick(sp.her)); })());
}

/** この料理だけの出来事 */
function ears(st) {
  const { X, sp, c } = st, { E, cast, snd } = X, on = (ev, fn) => c.on(ev, safe(st, a => { if (st.c === c) return fn(a); }));
  on('first', () => {
    st.first = true; st.ate++;
    if (!st.hers && !st.urged) { react(st, 'guest', 'glance'); E.miss('m.wait', { did: 'ミナトさんの料理が来る前に、食べ始めた' }); E.bg(say(st, pick(['……おいしそうですね。わたしのは、今、想像の中です。', '……どうです？ あ、いえ。見ているだけで、じゅうぶんです。']))); } else E.good('m.wait');
    for (const id of [...(sp.tools.length > 1 ? ['m.outside', 'm.cut', 'm.knife'] : []), ...(sp.dish === 'meunier' ? ['m.fish'] : []), ...(sp.dish === 'soup' ? ['m.soup', 'm.blow'] : [])]) E.arm(id);
  });
  on('empty', () => { st.empty = true; });
  on('wrongtool', () => { st.wrong = true; E.miss('m.outside', { did: '順番とちがうナイフやフォークを使った' }); react(st, 'waiter', 'glance'); once(st, 'tool', '（……フォークの数が、あとで合わなくなる気がする）'); });
  on('slurp', async () => { react(st, 'guest', 'surprise'); if (!st.slips['m.soup']) return slip(st, 'm.soup', '（……今、小さく「ず」と鳴った）'); snd?.chatter?.(0); await E.wait(0.7); await E.miss('m.soup', { did: 'スープを、ズズーッとすすった' }); snd?.chatter?.(0.6); });
  on('lift', () => { st.lifted = true; react(st, 'guest', 'surprise'); E.miss('m.plate', { did: '皿を、持ち上げて動かした' }); once(st, 'plate', '（思ったより重い。……どこへ持っていく気だ）'); });
  on('flip', () => { react(st, 'guest', 'surprise'); E.miss('m.fish', { did: '魚を、くるんと裏返した' }); once(st, 'flip', '（着地は、きれいだった）'); });
  on('tool', () => { if (sp.hand) once(st, 'fork', '（……フォークでも、いける。たぶん、いけている）'); });
  on('bones', () => once(st, 'bones', '（骨が、すうっと外れた。……医者に、なれるかもしれない）'));
  on('screech', () => { react(st, 'guest', 'wince'); once(st, 'screech', '（今のは、お皿の悲鳴だ）'); });
  on('tap', () => once(st, 'bare', '（……素手では、ない。たぶん）'));
  on('cut', u => cut(st, u)); on('bite', () => { st.cuts = 0; });
  void cast;
}
/** はしから、ひと口ずつ。左ききの人の「右から」もよい */
function cut(st, u) {
  const { E } = st.X, [a, b] = st.edge, l = u - a, r = b - u; st.cuts++; if (l <= r) st.edge[0] = Math.max(a, u); else st.edge[1] = Math.min(b, u);
  if (Math.min(l, r) > 0.62) { E.miss('m.cut', { did: 'まん中から、大きく切った' }); react(st, 'guest', 'glance'); once(st, 'cut', '（……ひと口、とは）'); }
  else if (st.cuts >= 3) { E.miss('m.cut', { did: '食べる前に、先に何切れも切り分けた' }); once(st, 'cut3', '（……お弁当みたいになった）'); }
}
/** 食べ終わった時に、うまくできていた事 */
function verdict(st) {
  const { sp } = st, { E, D } = st.X, p = D.guest.progress ?? 1, ok = id => { if (E.armed.has(id) && !st.slips[id]) E.good(id); };
  ok('m.soup'); ok('m.blow'); ok('m.fish'); if (sp.tools.length > 1) { ok('m.cut'); ok('m.knife'); if (!st.wrong) ok('m.outside'); }
  if (!st.cleared && st.guestOn && p < 0.4 - st.free) { E.miss('m.pace', { did: 'ミナトさんの皿が半分のこっているのに、食べ終えた' }); E.bg(say(st, pick(['え、もう？ ……手品ですか？', '……まばたき、しすぎましたかね、わたし。']))); }
  st.ateAny = true;
}

/** ミナトさんが話しかけてくる。飲みこむまで待ってくれるし、だまっていても、話は続く */
function startChat(st) {
  const { mem } = st.X, story = nextStory(mem.heard), t = story ?? tale(st); st.chatted = true;
  st.chat = converse(st, t, true).then(ok => { if (ok && story) { mem.heard++; keep(mem); } });
}
/** 次の皿を待つ間の話。料理が来ても、話は続く */
function gapTalk(st) { st.gap = E0(st).wait(1.5).then(() => converse(st, tale(st))).catch(quiet).finally(() => { st.gap = null; }); }
const E0 = st => st.X.E;
const tale = st => { const t = st.tales.pop() ?? pickTalk('silence', st.used); return t.a ? { q: t.q, by: t.by, more: t.a } : t; };
/** しずかな時の雑談。その時の物の話を1つ */
const KIND = { soup: 'soup', shrimp: 'shrimp', meunier: 'fish', fish: 'fish', beef: 'meat', duck: 'meat' };
function smallTalk(st) { const { E } = st.X, k = E.idle > 22 ? 'silence' : st.drank && rnd() < 0.3 ? 'wine' : st.tore && rnd() < 0.3 ? 'bread' : KIND[st.sp.dish], t = pickTalk(k, st.used); keep(st.X.mem); return t && converse(st, t); }
/** 話しかけられたら、顔が上がる（手を動かしている時は、そのまま） */
function faceUp(st) { const { E } = st.X; const side = Math.abs(E.me.yaw) > 0.45; if (!E.drag && E.me.mode === 'sit' && (E.me.pitch < -0.34 || side && E.idle > 1.5)) E.bg(E.turn(side ? 0 : E.me.yaw * 0.4, -0.24, 0.6)); }
/** 1つの会話。t＝{ q, wait, yes, no, more }。最後まで話せたら true */
async function converse(st, t, atBite) {
  const { E, D, cast } = st.X, G = cast?.guest; if (st.talking || !st.live) return false; st.talking = true;
  try {
    st.answer = null; const calm = hush(st); if (atBite && D.chewing) { D.eat(7); once(st, 'mogu', '（もぐ、もぐ……今、か）'); }
    await calm; st.ask = t; faceUp(st); for (const q of [t.q].flat()) await say(st, q);
    const waitFor = () => say(st, t.wait ?? (D.chewing || midway(st) ? pick(['あ、ごめんなさい。ゆっくり、どうぞ。', '……ちょうど、お口に入ったところでしたね。']) : 'あ、思い出さなくても、いいんですよ。わたしが、覚えてますから。'));
    if (!(await E.until(() => st.answer, D.chewing ? 3 : 8))) { E.bg(G?.gesture?.('wait')); await waitFor(); await E.until(() => st.answer, 9); }
    const a = st.answer; st.ask = null; await E.wait(0.5);
    if (midway(st) && st.sp.tools.length > 1) { if (D.rest() === 'hachi') E.good('m.rest'); E.good('m.point'); }
    if (a) react(st, 'guest', 'glad'); const re = a ? t.yes ?? t.by?.[a] ?? HMM[a] ?? 'ふふ。' : t.no; if (re) await say(st, re);
    for (const x of t.more ?? []) await say(st, x);
    await E.wait(0.4); return true;
  } catch (e) { quiet(e); return false; } finally { st.talking = false; st.ask = null; st.hush = 0; st.easing = false; if (st.live && !st.hold) D.guest.go(); }
}
/** ミナトさんが手を止める。グラスを持っていたら、置いてから、食器を八の字に */
async function hush(st) { const { E, D, cast } = st.X, G = cast?.guest; D.guest.on = false; await E.until(() => !G?.cup && !(G?.chew > 0) && !G?.food?.visible, 5); if (!D.guest.on && !G?.cup && st.guestOn) await lim(E, G?.rest?.(), 2.5); }
/** 食べる手を止めて、飲みこんでから、ひとこと */
async function remark(st, t) { const { D } = st.X; if (st.remark || st.talking) return; st.remark = true; try { await hush(st); if (!st.talking && !st.hold && !st.staffHere) await say(st, t); } finally { st.remark = false; st.easing = false; if (!st.talking && !st.hold) D.guest.go(); } }
async function trouble(st) {
  const { X, sp } = st, { E, D, mem } = X; st.troubled = true; if (typeof mem.trouble !== 'function') return;
  await st.chat; await lim(E, st.queue, 15); st.hold = 1; E.bg(hush(st));
  try { await mem.trouble(X, sp.when); } catch (e) { if (e === CANCEL) throw e; console.error(e); } finally { st.hold = 0; if (st.live) { st.endT = -12; hook(st); if (!E.drag && E.idle > 1 && E.me.mode === 'sit' && Math.abs(E.me.yaw) > 0.3) E.bg(E.turn(0, -0.3, 0.7)); E.idle = 0; D.guest.go(); } }
}

/** 話の途中なら、終わるまで待つ */
const hold2 = async st => { await st.chat; };
/** そろえて置いた → 下げに来る */
async function early(st, left) {
  await hold2(st);
  const { E, D } = st.X, what = { soup: 'スープ', fish: '魚', meat: 'お肉' }[st.sp.when];
  return staff(st, async w => {
    await lim(E, w?.goSeat?.('me', 'right', 1.6), 9);
    if (D.rest() === 'end' && !st.empty) {
      st.staffHere = true; st.staffSaid = null; await wsay(st, 'お済みでしょうか。'); const no = () => D.rest() !== 'end'; await E.until(() => st.staffSaid || no(), 7); if (!no()) await E.until(no, 0.8); st.staffHere = false;
      // そろえたまま（だまっていても）なら、「終わりました」。食器を取り直したら、まだ食べるところだった
      if (!no()) { E.good('m.finish'); if (left > 0.3) await wsay(st, 'かしこまりました。たっぷり、ございましたね。'); st.cleared = true; if ((D.guest.progress ?? 1) < 0.95) E.bg(staff(st, () => away(st))); return; }
      if (st.sp.tools.length > 1) E.miss('m.rest', { did: 'まだ食べるのに、ナイフとフォークをそろえて置いた' });
      await wsay(st, '失礼いたしました。'); once(st, 'early', `（あぶない。${what}との別れが、急に来た）`);
    }
    E.bg(staff(st, () => away(st)));
  });
}
/** 食べ終わり。そろえれば、だまって下げに来る。そろえないと、なかなか来ない */
async function signal(st) {
  const { E, D } = st.X, end = () => ['end', 'none'].includes(D.rest()); E.arm('m.finish');
  for (const s of [13, 9, 10]) { if (await E.until(end, s)) return E.good('m.finish'); react(st, 'waiter', 'glance'); }
  await staff(st, async w => {
    await lim(E, w?.goSeat?.('me', 'right', 1.6), 9); if (end()) return E.good('m.finish');
    E.miss('m.finish', { did: '食べ終わったのに、食器をそろえなかった' }); st.staffHere = true; st.staffSaid = null; await wsay(st, 'お済みでしょうか？'); await E.until(() => st.staffSaid || end(), 7); st.staffHere = false;
  });
}
/** 皿を下げる。2人の分を、2人で同時に */
/** 待つ間、となりの客の1人が、ふだんどおりに食べて、休んで、終わる。見ている人にだけわかる */
async function neighbor(st) {
  const { E, cast } = st.X, d = pick((cast?.others ?? []).filter(o => o.on && !o.bad && !o.busy)); if (!d?.rest8) return; d.busy = true;
  try { await lim(E, d.use('fork', 'knife'), 3); await lim(E, d.eat('meat', 3), 7); await lim(E, d.rest8(), 3); await E.wait(3); await lim(E, d.use('fork', 'knife'), 3); await lim(E, d.finish(), 3); await E.wait(3); d.clearTools(); } finally { d.busy = false; }
}
function clear(st) {
  const { E, D, cast, snd, rest } = st.X, G = cast?.guest, s = cast?.somm; st.clearing = true;
  return staff(st, async w => {
    const jobs = [];
    if (st.herDish) { const d = st.herDish; if (st.guestOn) { D.guest.stop(); D.guest.dish = null; } for (const o of G?.laid?.splice(0) ?? []) d.attach(o); jobs.push((async () => { await lim(E, (s ?? w)?.clear?.([d], 'right', { seat: 'guest' }), 11); if (s) E.bg(away(st, s)); else d.removeFromParent(); })()); }
    await E.wait(0.5); await lim(E, w?.goSeat?.('me', 'right', 1.6), 9);
    if (st.c) { const d = st.c.dish, L = D.tools.filter(t => t.kind !== 'butterknife' && ['plate', 'cloth', 'held'].includes(t.where)); const g = L.map(t => t.g); L.forEach(t => D.removeTool(t)); st.c.clear(); D.root.add(d); g.forEach(o => { if (o.position.distanceTo(d.position) < 0.3) { D.root.add(o); d.attach(o); } }); jobs.push(lim(E, w?.clear?.([d], 'right', { seat: 'me' }), 6)); if (!w) d.removeFromParent(); }
    snd?.play?.('plateClear', { volume: 0.5 }); await Promise.all(jobs); G?.clearTools?.(); void rest; E.bg(neighbor(st));
    st.c = null; st.herDish = null; st.guestOn = false; E.bg(staff(st, () => away(st)));
  });
}

// ================================================================ フィンガーボウル
/** 押すたびに、片手がちょんと入る。もう片方がまだ入っているうちに押すと、両手になる。口へ運べば、飲めてしまう */
async function finger(st) {
  const { E, D, cast, snd } = st.X, G = cast?.guest, bowl = T.fingerBowl(), hers = T.fingerBowl(); E.bg((async () => { await E.wait(1.5); await say(st, pick(['指が、まだ、海にいます。', 'いい香りの手に、なりました。……あくしゅは、あとにしましょう。'])); })()); const s = cast?.somm;
  await enter(st, s, hers, bowl); await lim(E, s?.serve?.(hers, [0, 0.744, -6.2], 'right', { seat: 'guest', speed: 1.7 }), 11); await lim(E, s?.serve?.(bowl, [0, 0.744, -5.79], 'left', { seat: 'me', speed: 1.7 }), 9);
  for (const [g, z] of [[bowl, -5.79], [hers, -6.2]]) { D.root.add(g); g.position.set(0, 0.004, z); g.rotation.set(0, 0, 0); } await E.say(s, 'ソムリエ', pick(['レモンの、お水でございます。', 'こちらを、どうぞ。レモンの香りでございます。'])); E.bg(away(st, s));
  let n = 0, both = false, drank = false, now = 0, side = 'L'; const at = { L: -9, R: -9 };
  const stop = E.every(0.03, () => { now += 0.03; for (const s of ['L', 'R']) if (now - at[s] < 1.1) E.handAt(s, bowl, { curl: 0.35, point: 0.4, dx: 0.03, dy: 0.05 }); });
  const t = E.thing('fingerbowl', bowl, { reach: 1.6, drag: true, lift: 0.06,
    tap: safe(st, () => { const o = side; side = side === 'L' ? 'R' : 'L'; at[side] = now; n++; bowl.ripple?.(); snd?.play?.('fingerWater', { volume: 0.6 }); if (now - at[o] < 0.3 && !both) { both = true; react(st, 'guest', 'surprise'); E.miss('m.finger', { did: 'フィンガーボウルに、両手をつっこんだ' }); return E.inner('（いいお湯……では、ない）'); } }),
    drop: i => { if (!i.self || drank) return; drank = true; snd?.play?.('gulp'); react(st, 'guest', 'surprise'); E.miss('m.finger', { did: 'フィンガーボウルの水を、飲んだ' }); E.bg(E.inner('（レモン風味。……えび風味。あれ？）')); },
  });
  E.bg((async () => { await E.wait(2.5); if (G?.at) G.at.bowl = [...G.at.plate]; await G?.fingers?.(); })()); // ミナトさんは、いつも片手ずつ
  if (!(await E.until(() => n >= 2 || drank, 22))) { if (!n) once(st, 'ebi', '（指が、まだ、えびだ）'); await E.until(() => n >= 2 || drank, 16); }
  await E.wait(2.2); if (n && !both && !drank) E.good('m.finger'); D.fingers = false; if (drank) E.bg(say(st, '……レモン、お好きなんですね。')); stop(); t.remove();
  st.bowls = true; E.bg((async () => { try { await lim(E, s?.clear?.([bowl], 'left', { seat: 'me', speed: 1.7 }), 8); D.root.attach?.(hers); await lim(E, s?.clear?.([hers], 'right', { seat: 'guest', speed: 1.7 }), 7); } finally { if (hers.parent === D.root) hers.removeFromParent(); if (bowl.parent === D.root) bowl.removeFromParent(); st.bowls = false; } snd?.play?.('plateClear', { volume: 0.35 }); await away(st, s); })());
}

// ================================================================ 画面なしの試し
async function bot(X, mode) {
  const { E, D } = X, good = mode === 'ok'; if (mode === 'idle') return; if (!good) { const off = E.every(0.5, async () => { if (R0?.ask) { D.eat(3); await E.doTalk('oishii'); } }); void off; } await E.until(() => R0?.c, 60); let bread = false, early2 = false;
  if (X.mem.trouble?.bot) E.bg((async () => { while (R0) { if (R0.hold) await X.mem.trouble.bot(X, mode); await E.wait(0.4); } })());
  while (R0) {
    const st = R0; if (!(await E.until(() => !R0 || st.c && !st.empty && !st.hold, 90)) || !R0) { if (!R0) return; continue; }
    const c = st.c, sp = st.sp, two = sp.tools.length > 1, use = good ? sp.tools : sp.when === 'fish' ? ['fork', 'knife'] : sp.tools, take = () => use.forEach(k => D.tool(k)?.where !== 'held' && D.hold(k)), rest = () => { if (sp.dish === 'soup') D.putDown('soupspoon', 4); else if (two) { D.putDown(use[0], 8); D.putDown(use[1], 4); } };
    if (good) { await E.until(() => st.guestOn || st.urged, 60); await E.wait(1.5); } else { c.emit('lift'); if (sp.dish === 'soup') await E.doTalk('fufu'); }
    take(); let drank = false, k = 0;
    while (R0 && st.c === c && !st.empty && k++ < 60) {
      if (st.hold) { k--; await E.wait(0.5); if (!st.hold) take(); continue; }
      if (good) {
        if (st.ask) { rest(); await E.until(() => !D.chewing, 9); await E.wait(0.3); if (sp.when === 'fish') await E.doAct('bow'); else await E.doTalk('oishii'); await E.until(() => !st.talking, 40); take(); }
        if (!drank && c.left < 0.6 && !st.talking) { drank = true; rest(); await E.until(() => !D.chewing, 6); await D.wipe(); await E.doDrag('glass:water', { self: 1, sec: 1 }); if (D.bread) { E.doTap('bread'); await E.wait(0.5); E.doTap('butter'); await E.wait(0.3); E.doTap('piece'); await E.wait(0.3); await E.doDrag('piece', { self: 1 }); } await E.wait(1); take(); }
        await E.until(() => 1 - c.left <= (D.guest.progress ?? 0) + 0.12 || !st.guestOn || st.ask || st.hold, 60); if (st.ask || st.hold || st.empty) continue;
        await c.sim({ u: st.edge[0] + 0.24, sec: 1.4 });
      } else {
        if (two && k === 1 && !early2) { early2 = true; await E.until(() => !st.talking, 60); await E.doDrag('tool:' + use[1], { self: 1 }); await E.wait(0.4); await E.doDrag('tool:' + use[1], { self: 1 }); await E.doDrag('tool:' + use[0], { up: 1, sec: 1 }); D.putDown(use[0], 5); D.putDown(use[1], 5); await E.until(() => st.empty || st.cleared || st.staffHere, 30); await E.wait(1); take(); }
        if (k === 3) await E.doDrag('glass:wine', { self: 1 }); if (D.bread && !bread) { bread = true; await E.doDrag('bread', { self: 1 }); await E.wait(0.6); await E.doDrag('bread', { self: 1 }); E.doTap('butter'); await E.doDrag('tool:butterknife', { over: 'bread' }); }
        await c.sim({ u: 0, slurp: k <= 3, flip: 1, sec: 0.3 });
      }
    }
    if (!R0) return; if (good) { await E.until(() => !D.chewing, 6); if (sp.dish === 'soup') D.putDown('soupspoon', 4); else if (two) { D.putDown(use[0], 4.3); D.putDown(use[1], 3.8); } }
    if (sp.hand) { await E.until(() => !R0 || E.get('fingerbowl'), 120); for (let i = 0; i < 2; i++) { E.doTap('fingerbowl'); await E.wait(good ? 1.8 : 0.1); } }
    if (good && st.i === 2) E.doTap('edge'); await E.until(() => !R0 || st.c !== c, 150);
  }
}
