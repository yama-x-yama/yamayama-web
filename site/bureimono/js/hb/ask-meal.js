// 食事の選択肢（guide.js の ask）。マナーが試される瞬間に、時間を止めて出す。1つの q は「何の場面か。どうする？」。まちがいを選ぶと、本当にその動きをする
import { GAG, act as play1 } from './gags.js';
import { E, TY } from './engine.js';
import { D } from './dine.js';
import { H, holding } from './hands.js';
import { fly } from './gags.js';
import { part, group, G } from '../toon.js';

const M = 'ミナトさん', pick = a => a[Math.random() * a.length | 0], wait = s => E.wait(s);
/** 毎回は出さない物。1回の遊びで8つ、まだ見ていない物から出す（guide.js の fewest）。ほかは、いつも出る */
export const OPTION = ['hands', 'blade', 'tilt', 'sauce', 'pace', 'butter', 'food', 'pit', 'peas', 'photo', 'share', 'refill', 'sneeze', 'nfall'], EACH = 8;
const midway = st => st.c && st.first && !st.empty && !st.clearing;

/** 今、出す選択肢。なければ null */
export function quiz(X, st) {
  const gd = X.guide, A = id => gd?.asked(id), { sp, c } = st, on = id => st.opt.has(id) && !A(id), two = sp?.tools.length > 1, held = holding(); if (!gd || st.hold) return null;
  if (E.get('fingerbowl')) return A('finger') ? null : { id: 'finger', pt: 'm.finger', q: 'えびを、手で食べた。小さなうつわの水が来た。\nどうする？', moves: [
    { id: 'one', label: '片手ずつ、指先だけ洗う', ok: true, max: 9, later: true, run: async () => { E.doTap('fingerbowl'); await wait(1.2); E.doTap('fingerbowl'); await wait(0.8); }, ex: '片手ずつなら、しずかに洗える。ぬれた指は、ひざのナプキンでふく。レモンは、においを取るため。' },
    { id: 'both', label: '両手いっぺんに、つける', run: async () => { E.doTap('fingerbowl'); await wait(0.12); E.doTap('fingerbowl'); await wait(0.8); }, did: 'フィンガーボウルに、両手をつっこんだ' },
    { id: 'gulp', label: 'レモン水だ。飲む', run: () => E.puppet('fingerbowl', [{ p: [0, 0.78, -5.79] }, { self: 1, sec: 0.6 }], { self: true }), did: 'フィンガーボウルの水を、飲んだ', ex: 'レモン水に見えるけれど、指を洗うための水。' }] };
  if (st.ask) {
    if (!A('mouth') && D.chewing) return { id: 'mouth', pt: 'm.mouth', now: true, q: '口に入れたところで、話しかけられた！\nどうする？', moves: [
      { id: 'gulp', label: 'うなずいて、飲みこんでから答える', ok: true, run: async () => { E.bg(E.nod()); await E.until(() => !D.chewing, 2); st.answer = 'bow'; } },
      { id: 'mogu', label: '待たせないよう、すぐ答える', talk: 'oishii', did: '口に物が入ったまま、話した' },
      { id: 'point', label: 'フォークで「あなたは？」とさす', pt: 'm.point', did: 'フォークで、ミナトさんをさした', max: 14, run: async () => { await GAG.poke(X); st.answer = 'bow'; }, ex: 'さされた人は、こわい。飲みこむまでは、目で「聞いてます」と伝えれば、じゅうぶん。' }] };
    if (midway(st) && two && D.rest() === 'held') {
      if (!A('rest')) return { id: 'rest', pt: 'm.rest', q: '話が、長くなりそうだ。\nナイフとフォークは、どうする？', moves: [
        { id: 'hachi', label: '皿の上に、八の字に置く', ok: true, run: async () => { await H.put('hachi'); st.answer = 'bow'; } },
        { id: 'end', label: '2本そろえて、皿に置く', run: async () => { await H.put('end'); st.answer = 'bow'; }, did: 'まだ食べるのに、2本そろえて置いた', ex: 'そろえるのは「食べ終わりました」の合図。まだ食べるのに、皿をさげられてしまう。' },
        { id: 'cloth', label: '机の上に、置く', run: async () => { await H.put('cloth'); st.answer = 'bow'; }, did: '使ったナイフとフォークを、クロスの上に置いた', ex: 'クロスに、ソースがつく。一度使ったら、皿の上へ。' }] };
      if (!A('point')) return { id: 'point', pt: 'm.point', q: 'ミナトさんの話が、もりあがってきた。\n手には、ナイフとフォーク。どうする？', moves: [
        { id: 'still', label: '皿に置いて、顔を見て聞く', ok: true, run: async () => { await H.put('hachi'); E.bg(E.turn(0, -0.14, 0.3)); st.answer = 'bow'; } },
        { id: 'fork', label: 'フォークを向けて「それで？」', run: async () => { await E.puppet('tool:' + (D.held.L ?? D.held.R), [{ p: [0, 0.8, -5.75] }, { p: () => E.seen(-0.04, -0.05, 0.55), up: true, sec: 0.35 }, { p: () => E.seen(-0.02, -0.03, 0.6), up: true, sec: 0.7, dy: 0 }], { up: true }); st.answer = 'nani'; }, did: 'フォークを、ミナトさんに向けた' },
        { id: 'baton', label: 'ナイフをふって、あいづち', run: async () => { await E.puppet('tool:' + (D.held.R ?? D.held.L), [{ p: [0, 0.8, -5.75] }, { p: () => E.seen(0.1, -0.05, 0.5), up: true, sec: 0.35 }, { p: () => E.seen(-0.08, -0.03, 0.5), up: true, sec: 0.4 }, { p: () => E.seen(0.1, -0.03, 0.5), up: true, sec: 0.4 }], { up: true }); await GAG.conduct(X); st.answer = 'nani'; }, max: 14, did: 'ナイフを、指揮のぼうのように、ふり回した' }] };
    } return null;
  }
  if (st.staffHere || D.chewing) return null;
  if (A('rest') && midway(st) && D.rest() === 'hachi' && on('blade')) return { id: 'blade', pt: 'm.blade', q: '八の字に置いた、ナイフ。\n刃は、どっちに向ける？', moves: [
    { id: 'me', label: '自分のほうへ', ok: true, run: () => {} }, { id: 'you', label: 'ミナトさんのほうへ', max: 18, run: () => GAG.glare(X), did: 'ナイフの刃を、ミナトさんに向けて置いた' }, { id: 'up', label: '刃を、天井に向けて立てる', max: 18, run: () => GAG.topple(X), did: 'ナイフの刃を、上に向けて立てた', ex: 'すべって落ちるし、あぶない。ねかせて、刃は自分のほうへ。' }] };
  if (!sp || !st.mine || !c || st.clearing) {
    if (st.talking) return null; if (st.i === 0 && !st.clearing && on('hands')) return { id: 'hands', pt: 'm.elbow', q: '料理が来るまで、少し時間がある。\n手は、どこに置く？', moves: [
      { id: 'edge', label: '手首を、机のふちに軽くそえる', ok: true, run: () => E.doTap('edge'), ex: 'フランスでは、手を机の上に見せておく。ひざの上に置く国もある。どちらでも、ひじはつかない。' },
      { id: 'elbow', label: 'ひじをついて、あごを乗せる', run: async () => { await E.height(1.1, 0.3); await wait(0.5); await E.height(1.2, 0.3); }, did: '机に、ひじをついた' }, { id: 'arms', label: 'うでを組んで、待つ', max: 18, run: () => GAG.armfold(X), did: 'うでを組んで、料理を待った', title: '手は、軽く机のふちに', ex: 'うでを組むと、おこっているように見える。手首を机のふちにそえるだけで、感じがよい。' }] };
    return st.i > 0 || st.clearing ? between(X, st, A, on) : null;
  }
  if (!st.hers && !st.first) return A('wait') ? null : { id: 'wait', pt: 'm.wait', q: st.urged ? 'ミナトさんの皿は、まだ来ない。\n「お先にどうぞ」と言われた。どうする？' : 'あなたの皿だけ、先に来た。\nどうする？', moves: [
    { id: 'wait', label: '2人の皿が、そろうまで待つ', ok: true, run: async () => { await E.turn(0, -0.16, 0.3); } },
    st.urged ? { id: 'eat', label: 'お礼を言って、先に食べる', ok: true, title: '「お先に」と言われたら、食べてよい', ex: 'さめないうちに、という相手の気づかい。待っても、食べても、どちらも感じがよい。', run: () => {} } : { id: 'eat', label: 'さめる前に、食べ始める', max: 14, run: async () => { await H.take(...sp.tools); if (sp.hand) await H.shrimp(); else await (c.soup ? H.spoon() : H.bite()); }, did: 'ミナトさんの料理が来る前に、食べ始めた' },
    { id: 'push', label: 'ミナトさんの前へ、皿を押す', pt: 'm.plate', max: 14, run: () => GAG.shove(X), did: '自分の皿を、ミナトさんの前へ押しやった', ex: '皿は、置かれた場所から動かさない。2人の分がそろうまで、いっしょに待てばよい。' }] };
  if (!st.hers && !st.urged && !st.first) return null;
  if (st.i > 0 && !st.first && !st.talking) { const b = between(X, st, A, on); if (b) return b; }
  if (st.empty) {
    if (sp.hand || !held.length) return null;
    if (c.soup && !A('endS')) return { id: 'endS', pt: 'm.finish', q: 'スープを、飲み終えた。\nスプーンは、どこに置く？', moves: [
      { id: 'in', label: '皿の中に、そのまま置く', ok: true, title: '終わったら、スプーンは皿の中へ', ex: '「さげてください」の合図になる。受け皿がある時は、受け皿の奥に置く。', run: () => H.put('end') },
      { id: 'cloth', label: '机の上に、もどす', run: () => H.put('cloth'), did: '使ったスプーンを、クロスの上に置いた', title: '終わったら、スプーンは皿の中へ', ex: 'クロスに、スープのしみがつく。皿の中に置けば、「終わりました」の合図にもなる。' }, { id: 'say', label: '持ったまま「ごちそうさま！」', run: () => H.put('end'), did: 'スプーンを持ったまま、大声で終わりを告げた', title: '終わったら、スプーンは皿の中へ', ex: '声は、いらない。皿の中に置くだけで、店の人には伝わる。' }] };
    if (two && !A('end')) return { id: 'end', pt: 'm.finish', q: '食べ終わった。\nナイフとフォークは、どう置く？', moves: [
      { id: 'end', label: '2本そろえて、右ななめに', ok: true, run: () => H.put('end') }, { id: 'hachi', label: 'さっきと同じ、八の字に', run: () => H.put('hachi'), did: '食べ終わったのに、八の字に置いた', ex: '八の字は「まだ食べています」。店の人は、いつまでも、さげに来られない。' }, { id: 'cloth', label: '皿の外に、きれいにならべる', run: () => H.put('cloth'), did: '使ったナイフとフォークを、クロスの上に置いた' }] };
    return null;
  }
  if (two && held.length < 2 && !c.first && !A('tool') && D.tool('fishfork') && D.tool('fork')) return { id: 'tool', pt: 'm.outside', look: [0, 0.74, -5.77], q: '魚料理が来た。ナイフとフォークが、何本もある。\nどれを使う？', moves: [
    { id: 'out', label: 'いちばん外側の、2本', ok: true, run: () => H.take('fishfork', 'fishknife') }, { id: 'inn', label: '内側の、大きな2本', run: () => H.take('fork', 'knife'), did: '順番とちがう、内側のナイフとフォークを取った' },
    { id: 'top', label: '皿の向こうの、小さい2本', run: async () => { await H.take('dessertfork', 'dessertspoon'); await wait(0.4); }, did: 'デザート用の、小さなフォークとスプーンを取った', ex: '皿の向こうの小さい物は、デザート用。料理は、外側の1組から順に使う。' }] };
  if (c.soup) {
    if (!A('scoop')) return { id: 'scoop', pt: 'm.scoop', q: 'にんじんのスープ。\nスプーンを、どう動かして、すくう？', moves: [
      { id: 'far', label: '手前から、向こうへ', ok: true, max: 95, run: () => H.spoonSelf('far'), ex: 'これは、イギリス式。向こうから手前へすくうのは、フランス式。どちらも正しい。' }, { id: 'near', label: '向こうから、手前へ', ok: true, max: 95, run: () => H.spoonSelf('near'), ex: 'これは、フランス式。手前から向こうへすくうのは、イギリス式。どちらも正しい。' },
      { id: 'stir', label: 'ぐるぐる、よくまぜてから', max: 12, run: async () => { await H.take('soupspoon'); await E.puppet('dish', [{ p: [0, 0.77, -5.79] }, { p: [0.02, 0.77, -5.79], sec: 1.1, wig: 4, amp: 26, dy: 0, dx: 20 }], { self: false }); }, did: 'スープを、ぐるぐるかきまぜた' }] };
    if (c.first && !A('hot')) return { id: 'hot', pt: 'm.blow', q: '……あつい！\nスープが、まだ熱い。どうする？', moves: [
      { id: 'edge', label: '少し待って、ふちの方をすくう', ok: true, max: 9, run: async () => { await wait(0.5); await H.spoon(); }, ex: '皿のふちと表面は、まん中より先にさめる。ふかずに、ふちから少しずつ。' }, { id: 'blow', label: 'ふうふう、さます', talk: 'fufu', did: 'スープに、ふうふう息をふきかけた' }, { id: 'water', label: 'グラスの水を、少したす', max: 18, run: () => GAG.dilute(X), did: 'スープに、水をたした', title: 'スープは、待って、さます', ex: 'シェフが、厨房で泣く。ふかず、足さず、少し待つ。' }] };
    if (c.first && !A('sip')) return { id: 'sip', pt: 'm.sip', q: 'スプーンを、口もとへ。\nどうやって、飲む？', moves: [
      { id: 'side', label: 'はしに口を当てて、流しこむ', ok: true, max: 9, run: () => H.spoon() }, { id: 'whole', label: 'スプーンごと、ぱくっ', max: 9, run: () => H.spoon(), did: 'スプーンを、丸ごと口に入れた' }, { id: 'zu', label: 'ズズッと、いっきに', pt: 'm.soup', max: 9, run: () => { st.slips['m.soup'] = 1; return H.spoon(true); }, did: 'スープを、ズズーッとすすった' }] };
    if (c.left < 0.4 && on('tilt')) return { id: 'tilt', pt: 'm.tilt', q: 'スープは、あと少し。\nうまく、すくえない。どうする？', moves: [
      { id: 'tilt', label: '皿の手前を、少し持ち上げる', ok: true, max: 9, run: () => H.tilt() }, { id: 'drink', label: '皿を持って、飲みほす', pt: 'm.plate', max: 9, run: async () => { await H.put('end'); await H.lift(); await H.take('soupspoon'); }, did: 'スープの皿を、持ち上げて飲んだ' }, { id: 'kan', label: 'カンカンと、かき集める', max: 14, run: () => GAG.drum(X), did: 'スプーンで、皿をカンカン鳴らした' }] };
    return null;
  }
  { const e = extra(X, st, A, on); if (e) return e; }
  const s = c.spot?.();
  if (s?.bone && !A('bone')) return { id: 'bone', pt: 'm.fish', q: '上の身を、食べ終えた。下の身は、骨の向こう。\nどうする？', moves: [
    { id: 'off', label: '骨を外して、皿の奥へ', ok: true, max: 95, run: () => H.boneSelf() }, { id: 'flip', label: '魚を、くるんと裏返す', run: () => H.bone('flip'), did: '魚を、くるんと裏返した' }, { id: 'gap', label: '骨のすきまから、ほじくる', max: 18, run: () => GAG.dig(X), did: '骨のすきまから、身をほじくった', ex: '身がくずれて、ソースもはねる。骨を外して奥に置けば、下の身がきれいに出てくる。' }] };
  if (sp.when === 'meat' && held.length > 1 && !c.first && !A('cut')) return { id: 'cut', pt: 'm.cut', q: 'お肉だ。右手にナイフ、左手にフォーク。\nどこから、切る？', moves: [
    { id: 'left', label: '左のはしから、ひと口ぶん', ok: true, max: 95, run: () => H.cutSelf() }, { id: 'mid', label: 'まん中から、大きく', max: 9, run: () => H.bite(0.5), did: 'まん中から、大きく切った', ex: '大きいひと口は、口に入りきらない。フォークでおさえた左のはしから、食べる分だけ切る。' },
    { id: 'all', label: '先に、全部切っておく', max: 12, run: async () => { for (let i = 0; i < 3; i++) { await H.cut(); await wait(0.1); if (c.spot?.()?.small) c.loose = null; } }, did: '食べる前に、先に何切れも切り分けた' }] };
  if (sp.when === 'meat' && c.first && c.cuts > 1 && on('sauce')) return { id: 'sauce', pt: 'm.knife', q: 'ナイフに、おいしそうなソースがついている。\nどうする？', moves: [
    { id: 'leave', label: '気にせず、そのまま使う', ok: true, run: () => {}, ex: 'ナイフは、口に入れない。ソースは、切った肉につけて食べればよい。' }, { id: 'lick', label: 'もったいない。なめる', max: 9, run: () => { st.slips['m.knife'] = 1; return H.lick(); }, did: 'ナイフを、口に運んだ' }, { id: 'wipe', label: '机のクロスで、ふく', max: 18, run: () => GAG.smear(X), did: 'ナイフのソースを、クロスでふいた', title: 'ナイフは、皿の上だけで使う', ex: 'クロスに、しみがのこる。よごれたままで、だいじょうぶ。' }] };
  if (st.first && st.guestOn && !st.talking && c.left > 0.12 && c.left < 0.6 && 1 - c.left - (D.guest.progress ?? 0) > 0.28 && on('pace')) return { id: 'pace', pt: 'm.pace', look: [0, 0.8, -6.3], q: 'ミナトさんの皿は、まだ、たくさん残っている。\nどうする？', moves: [
    { id: 'slow', label: '手を休めて、ペースを合わせる', ok: true, max: 9, run: async () => { if (two) await H.put('hachi'); st.fast = 1; D.guest.go(); await wait(2.2); } }, { id: 'rush', label: '先に食べて、待っていてあげる', max: 4, run: () => play1(X, { sfx: 'chew', wait: 0.3 }, { sfx: 'chew', wait: 0.3 }, { sfx: 'chew', pop: 'もぐもぐもぐ' }, { react: 'surprise' }, ['g', '……わたしの時計、おくれてます？']), did: 'ミナトさんを置いて、先へ先へと食べた' }, { id: 'help', label: '「手伝いましょうか？」と手をのばす', max: 18, run: () => GAG.steal(X), did: 'ミナトさんの皿に、手をのばした' }] };
  return null;
}

/** 料理と料理の間 */
function between(X, st, A, on) {
  if (D.bread?.visible && !A('bread')) return { id: 'bread', pt: 'm.bread', look: [-0.3, 0.74, -5.95], q: 'パンがある。\nどうやって、食べる？', moves: [
    { id: 'tear', label: 'ひと口ぶん、手でちぎる', ok: true, run: () => H.tear() }, { id: 'slice', label: 'ナイフで、きれいに切る', run: () => H.slice(), did: 'パンを、ナイフで切った' }, { id: 'gnaw', label: 'そのまま、かぶりつく', run: () => { st.slips['m.bread'] = 1; return H.gnaw(); }, did: 'パンに、がぶりとかぶりついた' }] };
  if (D.piece?.parent && on('butter')) return { id: 'butter', pt: 'm.butter', q: 'ちぎったパン。\nバターは、どこにぬる？', moves: [
    { id: 'one', label: 'ちぎった、ひと口ぶんだけ', ok: true, run: async () => { await H.butter(); await H.crumb(); } }, { id: 'all', label: '残りのパンにも、全部ぬる', run: async () => { D.bread.hbAll = 1; await H.butter(true); await H.crumb(); }, did: 'パン丸ごとに、バターをぬりたくった' }, { id: 'none', label: 'バターは、つけない', ok: true, title: 'つけなくても、よい', ex: 'つけるかどうかは、好みでよい。つける時は、ちぎったひと口ぶんだけに。', run: () => H.crumb() }] };
  if (st.ate && !D.chewing && D.glasses.water.lv > 0.05 && !A('wipe')) return { id: 'wipe', pt: 'm.wipe', q: '水を、ひと口飲みたい。\nその前に、どうする？', moves: [
    { id: 'nap', label: '口を、ふく', ok: true, later: true, run: () => {} }, { id: 'go', label: 'そのまま、飲む', max: 14, run: async () => { D.wiped = false; await H.glass('water'); X.UI?.pop?.('ぺたっ'); await E.say(X.cast.guest, M, pick(['……グラスに、くちびるが、2つ', '……グラスと、キスを、しましたね'])); }, did: '口をふかずに、グラスに口をつけた' }, { id: 'hand', label: '手のこうで、ぐいっとふいて飲む', max: 16, run: () => GAG.sleeve(X), did: '手のこうで、口をぬぐった', ex: '口をふくのは、ひざのナプキン。手やそでに、ソースがうつってしまう。' }] };
  if (A('wipe') && !A('nwipe')) return { id: 'nwipe', pt: 'm.nap', look: [0, 0.5, -5.45], q: 'ひざのナプキンを、手に取った。\nどこで、どうふく？', moves: [
    { id: 'in', label: '二つ折りの内側で、軽くおさえる', ok: true, max: 12, run: async () => { await H.wipe(); await H.glass('water'); } }, { id: 'out', label: '外側で、ごしごし、しっかり', max: 14, run: async () => { await H.wipe(); D.napkin.g.stain?.(3); await E.say(X.cast.guest, M, '……ひざに、ソースの、地図が'); }, did: 'ナプキンの外側で、ごしごしふいた' }, { id: 'face', label: 'ついでに、顔と首もふく', max: 16, run: async () => { await H.wipe(); X.UI?.pop?.('ぷはーっ'); X.cast.guest?.react?.('surprise'); await E.say(X.cast.guest, M, '……おふろあがり、ですか？'); }, did: 'ナプキンで、顔と首をふいた', ex: 'おしぼりではない。ふくのは、口もとと、指先だけ。' }] };
  if (on('nfall') && st.i > 0) return { id: 'nfall', pt: 't.nfall', show: async () => { await D.setNapkin('floor', 0.3); }, q: 'するっ。ナプキンが、床に落ちた！\nどうする？', moves: [
    { id: 'call', label: '店の人に、軽く合図する', ok: true, max: 16, run: async () => { E.raise = 1.4; await wait(0.7); await E.say(X.cast.waiter, '給仕', '新しい物を、お持ちしました。……床のほうは、おまかせを'); await D.setNapkin('lap', 0.3); } }, { id: 'pat', label: '拾って、ぱんぱんとはたく', max: 16, run: async () => { await GAG.slapdash(X); await D.setNapkin('lap', 0.2); }, did: '床のナプキンを拾って、はたいて使った' }, { id: 'foot', label: 'くつで、そっと引きよせる', max: 16, run: async () => { await GAG.fishing(X); await D.setNapkin('lap', 0.2); }, did: '足で、ナプキンを引きよせようとした', ex: 'つくえの下の動きは、意外と見えている。拾うのは、店の人の仕事。軽く手をあげればよい。' }] };
  if (on('sneeze')) return { id: 'sneeze', pt: 't.sneeze', now: true, q: 'は……は……。\nくしゃみが、出そう！ どうする？', moves: [
    { id: 'side', label: X.mem.hanky ? '横を向いて、ハンカチでおさえる' : '横を向いて、うでの内側でおさえる', ok: true, max: 12, run: async () => { await E.turn(1.1, -0.2, 0.25); X.UI?.pop?.('くしゅん', 'nice'); X.snd?.play?.('blow', { volume: 0.4 }); await wait(0.5); await E.say(null, 'あなた', '……失礼しました', { sec: 0.9 }); await E.turn(0, -0.2, 0.3); } }, { id: 'nose', label: 'ナプキンで、ちーんと鼻をかむ', max: 18, run: () => GAG.honk(X), did: 'ナプキンで、鼻をかんだ' }, { id: 'front', label: 'がまんできない。前へ、どーん', max: 20, run: () => GAG.sneeze(X), did: 'ミナトさんに向かって、くしゃみをした' }] };
  return null;
}

/** 食べている途中の、意外と知らない事。1つの料理で、間をあけて */
function extra(X, st, A, on) {
  const { sp, c } = st, meat = sp.when === 'meat', left = c.left; if (st.talking || !st.hers) return null; const n = ['food', 'pit', 'peas', 'share', 'refill'].filter(A).length; if (n !== (st.exN ?? 0)) { st.exN = n; st.exAt = left; } // 1つ答えたら、少し食べてから、つぎ
  const ask = q => { for (const m of q.moves) m.max ??= 18; return q; }, gap = () => c.first && (st.exAt === undefined || st.exAt < left || st.exAt - left > 0.12) && left > 0.1;
  if (!c.first && !c.soup && st.i === 1 && on('photo')) return ask({ id: 'photo', pt: 'm.photo', look: [0, 0.76, -5.79], q: 'わあ、きれいな料理。\n写真をとりたい。どうする？', moves: [
    { id: 'may', label: '「1枚、いいですか？」と聞く', ok: true, run: async () => { await E.say(null, 'あなた', '1枚だけ、とっても、いいですか？'); await E.say(X.cast.guest, M, 'もちろん。……わたしの分は、目で、とりました'); X.UI?.pop?.('……パシャ', 'nice'); } }, { id: 'flash', label: '光をつけて、4枚つづけてとる', run: () => GAG.flash(X), did: '光と音をつけて、料理を何枚もとった' }, { id: 'tower', label: '立ち上がって、真上からとる', run: () => GAG.tower(X), did: '立ち上がって、真上から写真をとった' }] });
  if (!gap()) return null;
  if (!c.soup && on('food')) return ask({ id: 'food', pt: 'm.food', show: async () => { st.bit?.removeFromParent(); const o = st.bit = part(group(D.root, [-0.13, 0.013, -5.65]), G.sphere(0.015, 10), 0xe88a3a, { s: [1.3, 0.8, 1], line: 0.7 }); st.offs?.push(() => o.removeFromParent()); X.snd?.play?.('forkPut', { volume: 0.3 }); await E.turn(E.me.base, -0.5, 0.25); }, q: 'ころん。にんじんが、白いクロスの上に落ちた。\nどうする？', moves: [
    { id: 'edge', label: 'そっと拾って、皿のはしへ置く', ok: true, run: async () => { await fly(X, st.bit, [0.09, TY + 0.02, -5.74], 0.05, 0.6, 0); X.snd?.play?.('forkPut', { volume: 0.3 }); } }, { id: 'eat', label: '3秒以内だ。食べる', run: async () => { st.bit?.removeFromParent(); await GAG.floorFood(X); }, did: 'クロスに落ちた物を、食べた' }, { id: 'flick', label: '指で、ピンとはじく', run: async () => { st.bit?.removeFromParent(); await GAG.flick(X); }, did: '落ちた物を、指ではじき飛ばした' }] });
  if (st.i === 1 && !c.soup && on('pit')) return ask({ id: 'pit', pt: 'm.pit', q: '……ん？ 口の中に、小さな骨がある。\nどうやって、出す？', moves: [
    { id: 'fork', label: '口もとをかくし、フォークに受ける', ok: true, run: async () => { await H.wipe(); X.UI?.pop?.('そっ……', 'nice'); X.snd?.play?.('forkPut', { volume: 0.3 }); } }, { id: 'spit', label: '皿にむかって、ぺっ', run: () => GAG.spit(X), did: '口の骨を、ぺっとはき出した' }, { id: 'dig', label: '指を入れて、さがす', run: () => GAG.dredge(X), did: '口に指を入れて、骨をさがした' }] });
  if (!c.soup && on('peas')) return ask({ id: 'peas', pt: 'm.peas', show: () => { st.peas?.removeFromParent(); const o = st.peas = group(c.dish); for (let i = 0; i < 9; i++) part(o, G.sphere(0.0085, 10), 0x6fbf4a, { p: [0.052 + Math.sin(i * 2.4) * 0.006 * Math.sqrt(i), 0.018, 0.045 + Math.cos(i * 2.4) * 0.007 * Math.sqrt(i)], line: 0.5 }); return E.turn(E.me.base, -0.5, 0.2); }, q: 'つけあわせの、小さな豆。ころころ、にげる。\nフォークで、どう食べる？', moves: [
    { id: 'scoop', label: '上向きにして、すくう', ok: true, run: async () => { await wait(0.3); X.UI?.pop?.('ころん……ぱくっ', 'nice'); D.eat(1); } }, { id: 'back', label: '背中がわに、のせて運ぶ', soft: true, run: () => GAG.peas(X), did: '豆を、フォークの背にのせて運んだ' }, { id: 'one', label: '1つずつ、つきさす', soft: true, run: async () => { for (let i = 0; i < 4; i++) { X.snd?.play?.('forkPut', { volume: 0.5 }); await wait(0.25); } await E.say(X.cast.guest, M, '……のこり、46個ですね'); }, did: '豆を、1つずつ追いかけて、つきさした', ex: '日がくれてしまう。フォークを上向きにして、ナイフでよせれば、まとめてすくえる。' }] });
  if (meat && on('share')) return ask({ id: 'share', pt: 'm.share', look: [0, 0.8, -6.3], q: 'ミナトさんのソース、わたしのと、ちがう。\nひと口、食べてみたい。どうする？', moves: [
    { id: 'plate', label: '店の人に、取り皿をたのむ', ok: true, run: async () => { E.raise = 1.2; await wait(0.6); await E.say(X.cast.waiter, '給仕', 'はい。小さなお皿に、お分けしますね'); await E.say(X.cast.guest, M, '……はんぶんこ、ですね'); } }, { id: 'aah', label: '「はい、あーん」をねだる', run: () => GAG.aah(X), did: '高級レストランで、「あーん」をした', ex: '気持ちは、わかる。静かな店では、まわりも、はずかしい。取り皿なら、しずかに分けられる。' }, { id: 'swap', label: '皿ごと、とりかえる', run: () => GAG.swap(X), did: '机の上で、皿を交換した' }] });
  if (meat && on('refill')) return ask({ id: 'refill', pt: 'o.refill', look: [0.24, 0.84, -5.95], show: async () => { D.glasses.wine.lv = 0.02; D.glasses.wine.setLevel?.(0.02); await wait(0.1); }, q: 'グラスが、空になった。\nびんは、少しはなれた台の上。どうする？', moves: [
    { id: 'wait', label: '店の人が来るのを、待つ', ok: true, run: async () => { await E.say(X.cast.somm, 'ソムリエ', 'おつぎいたしますか？'); await D.pourInto('wine', 1.2, 0.5); } }, { id: 'self', label: '自分で取って、つぐ', run: () => GAG.selfPour(X), did: '店の人を待たずに、自分でワインをついだ' }, { id: 'oshaku', label: 'ミナトさんと、つぎ合う', run: async () => { await GAG.oshaku(X); await D.pourInto('wine', 1, 0.5); }, did: '2人で、お酌をし合った', ex: '日本の宴会のやり方。レストランでは、店の人が、量も温度も見ながら、ついでくれる。' }] });
  return null;
}
