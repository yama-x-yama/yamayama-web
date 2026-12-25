// 道具と貯金。無事に持ち帰った金額が貯まり、道具と取りかえられる(この端末に残る)
// どれもゲームの中だけの効き目にする。現実の侵入に使う道具は入れない
import { earned } from './record.js';

export const DOGU = [
  { id: 'niboshi', name: '煮干しの袋', yen: 50000, text: '犬とねこにあげるおやつが、2つから5つに増える' },
  { id: 'koishi', name: '小石の巾着', yen: 80000, text: '小石を3つ持って始める。投げて気をそらせる' },
  { id: 'ame', name: 'のど飴', yen: 120000, text: '隠れているとき、息が1.4倍長く続く' },
  { id: 'tabi', name: '忍び足の足袋', yen: 250000, text: '足音が2割小さくなる' },
  { id: 'tenugui', name: '黒い手ぬぐい', yen: 400000, text: '暗い所で、今より2割近づくまで見つからない' },
  { id: 'ofuroshiki', name: '大きい風呂敷', yen: 600000, text: '持てる重さが12kgから16kgに増える' },
  { id: 'mitorizu', name: '間取りの覚え書き', yen: 800000, text: '間取り図に、最初から全部の部屋が出る' },
  { id: 'omamori', name: '逃げ足のお守り', yen: 1000000, text: '見つかっても、警察が来るのが20秒遅くなる' },
];
const KEY = 'ojama-dogu-1', ids = new Set(DOGU.map((d) => d.id));
let box = null;
function open() {
  if (box) return box; let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch { /* 読めないときは新しく作る */ }
  const ok = d && Number.isFinite(d.yen) && d.yen >= 0 && Array.isArray(d.own);
  // 道具ができる前に持ち帰っていた分も、貯金に入れる
  box = ok ? { yen: Math.floor(d.yen), own: d.own.filter((q) => ids.has(q)) } : { yen: earned(), own: [] }; return box;
}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(box)); } catch { /* 保存できない端末では、その場かぎり */ } };
export const savings = () => open().yen;
export const owned = () => open().own.slice();
export function bank(yen) { const b = open(); if (yen > 0) { b.yen += Math.round(yen); keep(); } return b.yen; }
export function buy(id) { const b = open(), d = DOGU.find((q) => q.id === id); if (!d || b.own.includes(id) || b.yen < d.yen) return false; b.yen -= d.yen; b.own.push(id); keep(); return true; }
// いま買える物があるか
export const canBuy = () => { const b = open(); return DOGU.some((d) => !b.own.includes(d.id) && d.yen <= b.yen); };
