// お題:家ごとに2つ。果たして帰ると上乗せがもらえる
const has = (kind) => (G) => G.info.acts.some((a) => a.kind === kind);
const did = (id) => (G) => G.did.has(id);
const SPICE = ['shoyu', 'mirin', 'abura', 'su', 'salts', 'miso', 'curry'], count = (list, ids) => list.filter((q) => ids.includes(q.id)).length, inBag = (G, ids) => count(G.bag.map((q) => q.src || q), ids), prop = (G, id) => G.world.props.some((q) => q.id === id);
// end: 帰るときに決まるもの
const TASKS = [
  { id: 'pudding', text: 'プリンを食べる', bonus: 8000, need: has('pudding'), ok: did('pudding') }, { id: 'pray', text: '仏壇に手を合わせる', bonus: 6000, need: has('pray'), ok: did('pray') },
  { id: 'shoesTidy', text: '玄関の靴をそろえる', bonus: 7000, need: has('shoesTidy'), ok: did('shoesTidy') }, { id: 'note', text: '書き置きを残す', bonus: 9000, need: has('note'), ok: did('note') },
  { id: 'catfood', text: 'ねこにおやつをあげる', bonus: 10000, need: (G) => G.hasCat, ok: did('catfood') }, { id: 'tea', text: '麦茶を飲む', bonus: 6000, need: has('tea'), ok: did('tea') },
  { id: 'fence', text: '塀に登る', bonus: 6000, need: () => true, ok: did('fence') }, { id: 'toss', text: '物を投げて、だれかの気をそらす', bonus: 12000, need: (G) => G.people().length > 0, ok: (G) => G.did.has('toss') && G.lured },
  { id: 'big', text: '大物を担いで帰る', bonus: 15000, need: (G) => G.world.movers.some((m) => m.loot), ok: did('bigLoot'), end: true }, { id: 'calm', text: '一度も怪しまれずに帰る', bonus: 20000, need: (G) => G.people().length > 0, ok: (G) => G.investigations === 0, end: true },
  { id: 'fast', text: '3分以内に帰る', bonus: 12000, need: () => true, ok: (G) => G.time < 180, end: true, lost: (G) => G.time >= 180 }, { id: 'ten', text: '10点以上持ち帰る', bonus: 10000, need: () => true, ok: (G) => G.bag.length >= 10, end: true },
  { id: 'clean', text: '痕跡を残さずに帰る', bonus: 15000, need: () => true, ok: (G) => !G.traces().length, end: true }, { id: 'barefoot', text: '靴を脱いで上がり、はいて帰る', bonus: 9000, need: () => true, ok: (G) => G.did.has('shoesOff') && !G.shoes && !G.prints.n, end: true },
];
TASKS.push(
  { id: 'spice', text: '台所の調味料を3つ盗る', bonus: 6000, need: (G) => count(G.world.props, SPICE) > 2, ok: (G) => inBag(G, SPICE) > 2 }, { id: 'tvs', text: 'テレビを盗って帰る', bonus: 18000, need: (G) => prop(G, 'tv'), ok: (G) => inBag(G, ['tv']) > 0, end: true },
  { id: 'comics', text: 'まんがを全巻盗る', bonus: 7000, need: (G) => prop(G, 'comics'), ok: (G) => inBag(G, ['comics']) > 0 }, { id: 'brush', text: '家族の歯ブラシを持ち帰る', bonus: 8000, need: (G) => prop(G, 'brushes'), ok: (G) => inBag(G, ['brushes']) > 0, end: true },
  { id: 'zero', text: '0円の物だけを3つ以上持ち帰る', bonus: 20000, need: (G) => G.world.props.filter((q) => !q.value).length > 3, ok: (G) => G.bag.length > 2 && !G.loot, end: true }, { id: 'nest', text: '屋根の上でカラスの宝物を探す', bonus: 15000, need: (G) => prop(G, 'nest'), ok: (G) => inBag(G, ['nest']) > 0 },
);
const key = (G, id) => G.world.props.some((q) => q.id.startsWith(id) && !q.away);
TASKS.push(
  { id: 'drive', text: '車に乗って帰る', bonus: 25000, need: (G) => !G.carAway && key(G, 'carkey'), ok: did('drive'), end: true }, { id: 'safe', text: '金庫を開ける', bonus: 15000, need: (G) => !!G.info.safe && G.info.safe.hints > 1, ok: did('safe') },
  { id: 'dig', text: '「たからのちず」の宝を掘り出す', bonus: 12000, need: (G) => !!G.info.dig, ok: did('dig') }, { id: 'heso', text: 'へそくりを見つける', bonus: 10000, need: (G) => G.info.secrets?.length > 0, ok: did('heso') },
  { id: 'rode', text: '自転車をこいで帰る', bonus: 12000, need: (G) => key(G, 'bikekey') && G.world.movers.some((m) => m.kind === 'bike'), ok: did('rode'), end: true },
);
// 持ち帰った小物でもらえる称号
export const haul = (G) => [['tvs', inBag(G, ['tv']) > 0], ['zero', G.bag.length > 2 && !G.loot], ['spice', inBag(G, SPICE) > 2], ['brush', inBag(G, ['brushes']) > 0], ['crow', inBag(G, ['nest']) > 0], ['mover', G.bag.length > 14]].filter((q) => q[1]).map((q) => q[0]);
export function pickTasks(G, rng) {
  const list = rng.shuffle(TASKS.filter((t) => t.need(G))), a = list.find((t) => !t.end), b = list.find((t) => t.end);
  return [a, b].filter(Boolean).map((t) => ({ ...t, done: false }));
}
// 果たしたら知らせる。ok(帰った)のときは、果たしたお題を返す
export function updateTasks(G, ok) {
  if (ok === false || G.busted) return [];
  for (const t of G.tasks) {
    if (t.done) continue;
    if (!t.end ? t.ok(G) : ok && G.wasInside && t.ok(G)) { t.done = true; if (!ok) { G.sound.play('rin', { gain: 0.35, pan: 0, muffle: false }); G.ui.toast(`お題を果たした。帰れば +${t.bonus.toLocaleString('ja-JP')}円`, 'big'); } } else if (t.lost?.(G)) t.gone = true;
  }
  return ok ? G.tasks.filter((t) => t.done && G.wasInside) : [];
}
