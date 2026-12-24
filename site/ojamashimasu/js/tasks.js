// お題:家ごとに2つ。果たして帰ると上乗せがもらえる
const has = (kind) => (G) => G.info.acts.some((a) => a.kind === kind);
const did = (id) => (G) => G.did.has(id);
// end: 帰るときに決まるもの
const TASKS = [
  { id: 'pudding', text: 'プリンを食べる', bonus: 8000, need: has('pudding'), ok: did('pudding') }, { id: 'pray', text: '仏壇に手を合わせる', bonus: 6000, need: has('pray'), ok: did('pray') },
  { id: 'shoesTidy', text: '玄関の靴をそろえる', bonus: 7000, need: has('shoesTidy'), ok: did('shoesTidy') }, { id: 'note', text: '書き置きを残す', bonus: 9000, need: has('note'), ok: did('note') },
  { id: 'catfood', text: 'ねこにおやつをあげる', bonus: 10000, need: (G) => G.hasCat, ok: did('catfood') }, { id: 'tea', text: '麦茶を飲む', bonus: 6000, need: has('tea'), ok: did('tea') },
  { id: 'fence', text: '塀に登る', bonus: 6000, need: () => true, ok: did('fence') }, { id: 'toss', text: '物を投げて、だれかの気をそらす', bonus: 12000, need: (G) => G.people().length > 0, ok: (G) => G.did.has('toss') && G.lured },
  { id: 'big', text: '大物を担いで帰る', bonus: 15000, need: (G) => G.world.movers.some((m) => m.loot), ok: did('bigLoot'), end: true }, { id: 'calm', text: '一度も怪しまれずに帰る', bonus: 20000, need: (G) => G.people().length > 0, ok: (G) => G.investigations === 0, end: true },
  { id: 'fast', text: '3分以内に帰る', bonus: 12000, need: () => true, ok: (G) => G.time < 180, end: true, lost: (G) => G.time >= 180 }, { id: 'five', text: '5点以上持ち帰る', bonus: 10000, need: () => true, ok: (G) => G.bag.length >= 5, end: true },
  { id: 'clean', text: '痕跡を残さずに帰る', bonus: 15000, need: () => true, ok: (G) => !G.traces().length, end: true }, { id: 'barefoot', text: '靴を脱いで上がり、はいて帰る', bonus: 9000, need: () => true, ok: (G) => G.did.has('shoesOff') && !G.shoes && !G.prints.n, end: true },
];
export function pickTasks(G, rng) {
  const list = rng.shuffle(TASKS.filter((t) => t.need(G))), a = list.find((t) => !t.end), b = list.find((t) => t.end);
  return [a, b].filter(Boolean).map((t) => ({ ...t, done: false }));
}
// 果たしたら知らせる。ok(帰った)のときは、果たしたお題を返す
export function updateTasks(G, ok) {
  if (ok === false) return [];
  for (const t of G.tasks) {
    if (t.done) continue;
    if (!t.end ? t.ok(G) : ok && G.wasInside && t.ok(G)) { t.done = true; if (!ok) { G.sound.play('rin', { gain: 0.35, pan: 0, muffle: false }); G.ui.toast(`お題を果たした。帰れば +${t.bonus.toLocaleString('ja-JP')}円`, 'big'); } } else if (t.lost?.(G)) t.gone = true;
  }
  return ok ? G.tasks.filter((t) => t.done && G.wasInside) : [];
}
