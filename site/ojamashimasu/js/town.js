// 「今日の家」は日付(JST)で決まり、全員同じ。ほかの家は、番号から毎回ちがう家が建つ
export const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const dayKey = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
export const today = () => hash('ojama-' + dayKey());
