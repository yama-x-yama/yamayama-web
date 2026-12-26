// 食事の選択肢（guide.js の ask）。マナーが試される瞬間に、時間を止めて出す。1つの q は「何の場面か。どうする？」。まちがいを選ぶと、本当にその動きをする
import { E } from './engine.js';
import { D } from './dine.js';
import { H, holding } from './hands.js';

const M = 'ミナトさん', wait = s => E.wait(s);
/** 毎回は出さない物。1回の遊びで4つ。ほかは、いつも出る */
export const OPTION = ['hands', 'blade', 'tilt', 'wipe', 'sauce', 'pace', 'butter'];
const midway = st => st.c && st.first && !st.empty && !st.clearing;

/** 今、出す選択肢。なければ null */
export function quiz(X, st) {
  const G = X.guide, A = id => G?.asked(id), { sp, c } = st, on = id => st.opt.has(id) && !A(id), two = sp?.tools.length > 1, held = holding(); if (!G || st.hold) return null;
  if (E.get('fingerbowl')) return A('finger') ? null : { id: 'finger', pt: 'm.finger', q: 'えびを、手で食べた。小さなうつわの水が来た。\nどうする？', moves: [
    { id: 'one', label: '片手ずつ、指先だけ洗う', ok: true, max: 9, later: true, run: async () => { E.doTap('fingerbowl'); await wait(1.2); E.doTap('fingerbowl'); await wait(0.8); }, ex: '片手ずつなら、しずかに洗える。ぬれた指は、ひざのナプキンでふく。レモンは、においを取るため。' },
    { id: 'both', label: '両手いっぺんに、つける', run: async () => { E.doTap('fingerbowl'); await wait(0.12); E.doTap('fingerbowl'); await wait(0.8); }, did: 'フィンガーボウルに、両手をつっこんだ' },
    { id: 'gulp', label: 'レモン水だ。飲む', run: () => E.puppet('fingerbowl', [{ p: [0, 0.78, -5.79] }, { self: 1, sec: 0.6 }], { self: true }), did: 'フィンガーボウルの水を、飲んだ', ex: 'レモン水に見えるけれど、指を洗うための水。' }] };
  if (st.ask) {
    if (!A('mouth') && D.chewing) return { id: 'mouth', pt: 'm.mouth', now: true, q: '口に入れたところで、話しかけられた！\nどうする？', moves: [
      { id: 'gulp', label: 'うなずいて、飲みこんでから答える', ok: true, run: async () => { E.bg(E.nod()); await E.until(() => !D.chewing, 2); st.answer = 'bow'; } },
      { id: 'mogu', label: '待たせないよう、すぐ答える', talk: 'oishii', did: '口に物が入ったまま、話した' },
      { id: 'point', label: 'フォークで「あなたは？」とさす', pt: 'm.point', did: 'フォークで、ミナトさんをさした', run: async () => { st.answer = 'bow'; }, ex: 'さされた人は、こわい。飲みこむまでは、目で「聞いてます」と伝えれば、じゅうぶん。' }] };
    if (midway(st) && two && D.rest() === 'held') {
      if (!A('rest')) return { id: 'rest', pt: 'm.rest', q: '話が、長くなりそうだ。\nナイフとフォークは、どうする？', moves: [
        { id: 'hachi', label: '皿の上に、八の字に置く', ok: true, run: async () => { await H.put('hachi'); st.answer = 'bow'; } },
        { id: 'end', label: '2本そろえて、皿に置く', run: async () => { await H.put('end'); st.answer = 'bow'; }, did: 'まだ食べるのに、2本そろえて置いた', ex: 'そろえるのは「食べ終わりました」の合図。まだ食べるのに、皿をさげられてしまう。' },
        { id: 'cloth', label: '机の上に、置く', run: async () => { await H.put('cloth'); st.answer = 'bow'; }, did: '使ったナイフとフォークを、クロスの上に置いた', ex: 'クロスに、ソースがつく。一度使ったら、皿の上へ。' }] };
      if (!A('point')) return { id: 'point', pt: 'm.point', q: 'ミナトさんの話が、もりあがってきた。\n手には、ナイフとフォーク。どうする？', moves: [
        { id: 'still', label: '皿に置いて、顔を見て聞く', ok: true, run: async () => { await H.put('hachi'); E.bg(E.turn(0, -0.14, 0.3)); st.answer = 'bow'; } },
        { id: 'fork', label: 'フォークを向けて「それで？」', run: async () => { await E.puppet('tool:' + (D.held.L ?? D.held.R), [{ p: [0, 0.8, -5.75] }, { p: () => E.seen(-0.04, -0.05, 0.55), up: true, sec: 0.35 }, { p: () => E.seen(-0.02, -0.03, 0.6), up: true, sec: 0.7, dy: 0 }], { up: true }); st.answer = 'nani'; }, did: 'フォークを、ミナトさんに向けた' },
        { id: 'baton', label: 'ナイフをふって、あいづち', run: async () => { await E.puppet('tool:' + (D.held.R ?? D.held.L), [{ p: [0, 0.8, -5.75] }, { p: () => E.seen(0.1, -0.05, 0.5), up: true, sec: 0.35 }, { p: () => E.seen(-0.08, -0.03, 0.5), up: true, sec: 0.4 }, { p: () => E.seen(0.1, -0.03, 0.5), up: true, sec: 0.4 }], { up: true }); st.answer = 'nani'; }, did: 'ナイフを、指揮のぼうのように、ふり回した' }] };
    } return null;
  }
  if (st.staffHere || D.chewing) return null;
  if (A('rest') && midway(st) && D.rest() === 'hachi' && on('blade')) return { id: 'blade', pt: 'm.blade', q: '八の字に置いた、ナイフ。\n刃は、どっちに向ける？', moves: [
    { id: 'me', label: '自分のほうへ', ok: true, run: () => {} }, { id: 'you', label: 'ミナトさんのほうへ', run: () => {}, did: 'ナイフの刃を、ミナトさんに向けて置いた' }, { id: 'up', label: '刃を、天井に向けて立てる', run: () => {}, did: 'ナイフの刃を、上に向けて立てた', ex: 'すべって落ちるし、あぶない。ねかせて、刃は自分のほうへ。' }] };
  if (!sp || !st.mine || !c || st.clearing) {
    if (st.talking) return null; if (st.i === 0 && !st.clearing && on('hands')) return { id: 'hands', pt: 'm.elbow', q: '料理が来るまで、少し時間がある。\n手は、どこに置く？', moves: [
      { id: 'edge', label: '手首を、机のふちに軽くそえる', ok: true, run: () => E.doTap('edge'), ex: 'フランスでは、手を机の上に見せておく。ひざの上に置く国もある。どちらでも、ひじはつかない。' },
      { id: 'elbow', label: 'ひじをついて、あごを乗せる', run: async () => { await E.height(1.1, 0.3); await wait(0.5); await E.height(1.2, 0.3); }, did: '机に、ひじをついた' }, { id: 'arms', label: 'うでを組んで、待つ', run: () => {}, did: 'うでを組んで、料理を待った', title: '手は、軽く机のふちに', ex: 'うでを組むと、おこっているように見える。手首を机のふちにそえるだけで、感じがよい。' }] };
    return st.i > 0 || st.clearing ? between(st, A, on) : null;
  }
  if (!st.hers && !st.first) return A('wait') ? null : { id: 'wait', pt: 'm.wait', q: st.urged ? 'ミナトさんの皿は、まだ来ない。\n「お先にどうぞ」と言われた。どうする？' : 'あなたの皿だけ、先に来た。\nどうする？', moves: [
    { id: 'wait', label: '2人の皿が、そろうまで待つ', ok: true, run: async () => { await E.turn(0, -0.16, 0.3); } },
    st.urged ? { id: 'eat', label: 'お礼を言って、先に食べる', ok: true, title: '「お先に」と言われたら、食べてよい', ex: 'さめないうちに、という相手の気づかい。待っても、食べても、どちらも感じがよい。', run: () => {} } : { id: 'eat', label: 'さめる前に、食べ始める', max: 14, run: async () => { await H.take(...sp.tools); if (sp.hand) await H.shrimp(); else await (c.soup ? H.spoon() : H.bite()); }, did: 'ミナトさんの料理が来る前に、食べ始めた' },
    { id: 'push', label: 'ミナトさんの前へ、皿を押す', pt: 'm.plate', run: async () => { await H.lift(); }, did: '自分の皿を、ミナトさんの前へ押しやった', ex: '皿は、置かれた場所から動かさない。2人の分がそろうまで、いっしょに待てばよい。' }] };
  if (!st.hers && !st.urged && !st.first) return null;
  if (st.i > 0 && !st.first && !st.talking) { const b = between(st, A, on); if (b) return b; }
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
      { id: 'edge', label: '少し待って、ふちの方をすくう', ok: true, max: 9, run: async () => { await wait(0.5); await H.spoon(); }, ex: '皿のふちと表面は、まん中より先にさめる。ふかずに、ふちから少しずつ。' }, { id: 'blow', label: 'ふうふう、さます', talk: 'fufu', did: 'スープに、ふうふう息をふきかけた' }, { id: 'water', label: 'グラスの水を、少したす', run: () => {}, did: 'スープに、水をたした', title: 'スープは、待って、さます', ex: 'シェフが、厨房で泣く。ふかず、足さず、少し待つ。' }] };
    if (c.first && !A('sip')) return { id: 'sip', pt: 'm.sip', q: 'スプーンを、口もとへ。\nどうやって、飲む？', moves: [
      { id: 'side', label: 'はしに口を当てて、流しこむ', ok: true, max: 9, run: () => H.spoon() }, { id: 'whole', label: 'スプーンごと、ぱくっ', max: 9, run: () => H.spoon(), did: 'スプーンを、丸ごと口に入れた' }, { id: 'zu', label: 'ズズッと、いっきに', pt: 'm.soup', max: 9, run: () => { st.slips['m.soup'] = 1; return H.spoon(true); }, did: 'スープを、ズズーッとすすった' }] };
    if (c.left < 0.4 && on('tilt')) return { id: 'tilt', pt: 'm.tilt', q: 'スープは、あと少し。\nうまく、すくえない。どうする？', moves: [
      { id: 'tilt', label: '皿の手前を、少し持ち上げる', ok: true, max: 9, run: () => H.tilt() }, { id: 'drink', label: '皿を持って、飲みほす', pt: 'm.plate', max: 9, run: async () => { await H.put('end'); await H.lift(); await H.take('soupspoon'); }, did: 'スープの皿を、持ち上げて飲んだ' }, { id: 'kan', label: 'カンカンと、かき集める', run: async () => { for (let i = 0; i < 3; i++) { X.snd?.play?.('plateScreech', { volume: 0.4 }); await wait(0.25); } }, did: 'スプーンで、皿をカンカン鳴らした' }] };
    return null;
  }
  const s = c.spot?.();
  if (s?.bone && !A('bone')) return { id: 'bone', pt: 'm.fish', q: '上の身を、食べ終えた。下の身は、骨の向こう。\nどうする？', moves: [
    { id: 'off', label: '骨を外して、皿の奥へ', ok: true, max: 95, run: () => H.boneSelf() }, { id: 'flip', label: '魚を、くるんと裏返す', run: () => H.bone('flip'), did: '魚を、くるんと裏返した' }, { id: 'gap', label: '骨のすきまから、ほじくる', run: () => {}, did: '骨のすきまから、身をほじくった', ex: '身がくずれて、ソースもはねる。骨を外して奥に置けば、下の身がきれいに出てくる。' }] };
  if (sp.when === 'meat' && held.length > 1 && !c.first && !A('cut')) return { id: 'cut', pt: 'm.cut', q: 'お肉だ。右手にナイフ、左手にフォーク。\nどこから、切る？', moves: [
    { id: 'left', label: '左のはしから、ひと口ぶん', ok: true, max: 95, run: () => H.cutSelf() }, { id: 'mid', label: 'まん中から、大きく', max: 9, run: () => H.bite(0.5), did: 'まん中から、大きく切った', ex: '大きいひと口は、口に入りきらない。フォークでおさえた左のはしから、食べる分だけ切る。' },
    { id: 'all', label: '先に、全部切っておく', max: 12, run: async () => { for (let i = 0; i < 3; i++) { await H.cut(); await wait(0.1); if (c.spot?.()?.small) c.loose = null; } }, did: '食べる前に、先に何切れも切り分けた' }] };
  if (sp.when === 'meat' && c.first && c.cuts > 1 && on('sauce')) return { id: 'sauce', pt: 'm.knife', q: 'ナイフに、おいしそうなソースがついている。\nどうする？', moves: [
    { id: 'leave', label: '気にせず、そのまま使う', ok: true, run: () => {}, ex: 'ナイフは、口に入れない。ソースは、切った肉につけて食べればよい。' }, { id: 'lick', label: 'もったいない。なめる', max: 9, run: () => { st.slips['m.knife'] = 1; return H.lick(); }, did: 'ナイフを、口に運んだ' }, { id: 'wipe', label: '机のクロスで、ふく', run: () => {}, did: 'ナイフのソースを、クロスでふいた', title: 'ナイフは、皿の上だけで使う', ex: 'クロスに、しみがのこる。よごれたままで、だいじょうぶ。' }] };
  if (st.first && st.guestOn && !st.talking && c.left > 0.12 && c.left < 0.6 && 1 - c.left - (D.guest.progress ?? 0) > 0.28 && on('pace')) return { id: 'pace', pt: 'm.pace', look: [0, 0.8, -6.3], q: 'ミナトさんの皿は、まだ、たくさん残っている。\nどうする？', moves: [
    { id: 'slow', label: '手を休めて、ペースを合わせる', ok: true, max: 9, run: async () => { if (two) await H.put('hachi'); st.fast = 1; D.guest.go(); await wait(2.2); } }, { id: 'rush', label: '先に食べて、待っていてあげる', max: 4, run: () => {}, did: 'ミナトさんを置いて、先へ先へと食べた' }, { id: 'help', label: '「手伝いましょうか？」と手をのばす', run: () => {}, did: 'ミナトさんの皿に、手をのばした' }] };
  return null;
}

/** 料理と料理の間 */
function between(st, A, on) {
  if (D.bread?.visible && !A('bread')) return { id: 'bread', pt: 'm.bread', look: [-0.3, 0.74, -5.95], q: 'パンがある。\nどうやって、食べる？', moves: [
    { id: 'tear', label: 'ひと口ぶん、手でちぎる', ok: true, run: () => H.tear() }, { id: 'slice', label: 'ナイフで、きれいに切る', run: () => H.slice(), did: 'パンを、ナイフで切った' }, { id: 'gnaw', label: 'そのまま、かぶりつく', run: () => { st.slips['m.bread'] = 1; return H.gnaw(); }, did: 'パンに、がぶりとかぶりついた' }] };
  if (D.piece?.parent && on('butter')) return { id: 'butter', pt: 'm.butter', q: 'ちぎったパン。\nバターは、どこにぬる？', moves: [
    { id: 'one', label: 'ちぎった、ひと口ぶんだけ', ok: true, run: async () => { await H.butter(); await H.crumb(); } }, { id: 'all', label: '残りのパンにも、全部ぬる', run: async () => { D.bread.hbAll = 1; await H.butter(true); await H.crumb(); }, did: 'パン丸ごとに、バターをぬりたくった' }, { id: 'none', label: 'バターは、つけない', ok: true, title: 'つけなくても、よい', ex: 'つけるかどうかは、好みでよい。つける時は、ちぎったひと口ぶんだけに。', run: () => H.crumb() }] };
  if (st.ate && !D.wiped && !D.chewing && D.glasses.water.lv > 0.05 && on('wipe')) return { id: 'wipe', pt: 'm.wipe', q: '水を、ひと口飲みたい。\nその前に、どうする？', moves: [
    { id: 'nap', label: 'ナプキンで、口をおさえる', ok: true, max: 9, run: async () => { await H.wipe(); await H.glass('water'); } }, { id: 'go', label: 'そのまま、飲む', max: 9, run: () => H.glass('water'), did: '口をふかずに、グラスに口をつけた' }, { id: 'hand', label: '手のこうで、ぐいっとふく', max: 9, run: () => {}, did: '手のこうで、口をぬぐった', ex: '口をふくのは、ひざのナプキン。内側でふけば、よごれも見えない。' }] };
  return null;
}
void M;
