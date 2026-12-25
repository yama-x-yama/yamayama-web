// 家の番地。みんなが同じ家で競えるよう、「ちがう家を探す」は1〜100番地の家から選ぶ。「今日の家」は日付で決まる
export const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const dayKey = (back = 0) => new Date(Date.now() + 9 * 3600e3 - back * 86400e3).toISOString().slice(0, 10);
export const today = () => hash('ojama-' + dayKey());
export const TOWN = 100;
export const townSeed = (n) => hash('ojama-ie-' + n);
const NO = new Map(Array.from({ length: TOWN }, (_, i) => [townSeed(i + 1), i + 1])), OLD = new Map();
export const houseNo = (seed) => NO.get(seed) || 0;
export function placeName(seed) {
  if (seed === today()) return '今日の家'; if (NO.has(seed)) return `${NO.get(seed)}番地`;
  if (!OLD.size) for (let i = 1; i < 400; i++) { const k = dayKey(i); OLD.set(hash('ojama-' + k), `${Number(k.slice(5, 7))}月${Number(k.slice(8))}日の家`); }
  return OLD.get(seed) || '番外地';
}
// まだ入っていない家から選ぶ。全部入ったら、今の家のほかから
export function pickHouse(visited, now) {
  const all = [...NO.keys()], fresh = all.filter((s) => s !== now && !visited(s)), list = fresh.length ? fresh : all.filter((s) => s !== now);
  return list[Math.floor(Math.random() * list.length)];
}
