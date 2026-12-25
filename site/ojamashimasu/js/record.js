// 家ごとの記録(この端末に残る)と、友達に送る挑戦状のURL
const KEY = 'ojama-kiroku-1', RUNS = 5, HOUSES = 60;
const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && typeof d.houses === 'object' && d.houses ? d : { houses: {} }; } catch { return { houses: {} }; } };
const write = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* 保存できない設定の端末では、その場かぎり */ } };
const top = (h) => h.runs[0]?.y || 0;

// 1回分を残す。帰れた回だけ金額の順位に入る
export function saveRun(r) {
  const d = read(), id = String(r.seed), h = d.houses[id] || (d.houses[id] = { runs: [], tries: 0, caught: 0 }), before = top(h), now = Date.now();
  Object.assign(h, { name: r.surname, kind: r.layoutName, tod: r.todKey, at: now }); h.tries++; if (!r.ok) h.caught++;
  let rank = 0; const run = { y: r.total, t: Math.floor(r.time), d: now, n: r.items.filter((i) => i.src !== undefined).length };
  if (r.ok && r.total > 0) { h.runs.push(run); h.runs.sort((a, b) => b.y - a.y || a.t - b.t); rank = h.runs.indexOf(run) + 1; h.runs.length = Math.min(RUNS, h.runs.length); }
  // 古い家から忘れる。金額の上位20軒は残す
  const ids = Object.keys(d.houses); if (ids.length > HOUSES) { const keep = new Set(ids.slice().sort((a, b) => top(d.houses[b]) - top(d.houses[a])).slice(0, 20)); ids.filter((q) => !keep.has(q) && q !== id).sort((a, b) => d.houses[a].at - d.houses[b].at).slice(0, ids.length - HOUSES).forEach((q) => delete d.houses[q]); }
  write(d); return { rank, before, tries: h.tries, runs: h.runs.map((q) => ({ ...q, now: q === run })), best: rank === 1 && before > 0 };
}
export const houseRecord = (seed) => { const h = read().houses[String(seed)]; return h ? { best: top(h), tries: h.tries, caught: h.caught } : null; };
// 金額の高い順
export const banzuke = () => Object.entries(read().houses).map(([seed, h]) => ({ seed: Number(seed), ...h, best: top(h), time: h.runs[0]?.t || 0 })).filter((h) => h.best > 0).sort((a, b) => b.best - a.best);
export const totals = () => { const l = Object.values(read().houses); return { houses: l.length, tries: l.reduce((s, h) => s + h.tries, 0), caught: l.reduce((s, h) => s + h.caught, 0) }; };

// これまでに持ち帰った金額の合計(残っている記録から)
export const earned = () => Object.values(read().houses).reduce((s, h) => s + h.runs.reduce((n, r) => n + (r.y || 0), 0), 0);

// 挑戦状:?ie=家の番号&y=金額。数字だけを受け取る
// 難しさが「ふつう」でないときだけ、&m=easy か &m=hard を付ける
export const duelUrl = (base, seed, yen, level = 'normal') => `${base}?ie=${seed.toString(36)}${yen > 0 ? `&y=${yen}` : ''}${level !== 'normal' ? `&m=${level}` : ''}`;
export function readDuel(search) {
  const q = new URLSearchParams(search), ie = q.get('ie') || '', y = q.get('y') || '';
  if (!/^[0-9a-z]{1,7}$/.test(ie)) return null; const seed = parseInt(ie, 36); if (!(seed >= 0 && seed < 4294967296)) return null;
  return { seed, y: /^\d{1,8}$/.test(y) ? Number(y) : 0, level: ['easy', 'hard'].includes(q.get('m')) ? q.get('m') : 'normal' };
}
// 番付の位
export const seat = (i) => ['横綱', '大関', '関脇', '小結'][i] || `前頭${i === 4 ? '筆頭' : `${i - 3}枚目`}`;
