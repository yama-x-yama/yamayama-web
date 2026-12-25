// ニックネームと、みんなの番付(全体、家ごと)。サーバーの中身は server/worker.mjs
// 送るのは、ブラウザごとの無作為な番号、ニックネーム、家の番号、金額、秒数だけ。名前を決めるまでは何も送らない
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const API = LOCAL ? 'http://127.0.0.1:8787/ranking' : 'https://ojamashimasu-ranking.bottled-cosmos.workers.dev/ranking';
const ME = 'ojama-namae-1', WAIT = 'ojama-okuri-1';
const read = (k, none) => { try { return JSON.parse(localStorage.getItem(k)) ?? none; } catch { return none; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 保存できない端末では、その場かぎり */ } };
const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const h = [...b].map((q) => q.toString(16).padStart(2, '0')).join(''); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };

let who = read(ME, null); if (!who || typeof who.id !== 'string') who = { id: uuid(), name: '' };
export const NAME_MAX = 10;
export const myName = () => who.name;
export const trim = (s) => [...String(s).normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/gu, ' ').trim()].slice(0, NAME_MAX).join('').trim();

async function ask(body) {
  const r = await fetch(API, { method: 'POST', body: JSON.stringify({ id: who.id, ...body }), signal: AbortSignal.timeout?.(7000) });
  if (!r.ok) throw new Error(`番付 ${r.status}`); return r.json();
}
// 名前を決める。よくない言葉などでサーバーが直したときは、直った名前を使う
export async function setName(raw) {
  const name = trim(raw); if (!name) return false; who.name = name; write(ME, who);
  try { const r = await ask({ op: 'name', name }); if (r.name) { who.name = r.name; write(ME, who); } return true; } catch { return true; }
}
export const board = (seed) => ask({ op: 'board', ...(seed !== undefined && { ie: seed.toString(36) }) });
// 1回分をのせる。つながらなかった分は取っておき、次に送れたときにいっしょに送る
export async function submit(run) {
  const list = read(WAIT, []).filter((q) => q && Number.isInteger(q.y)), at = list.findIndex((q) => q.ie === run.ie); if (at < 0) list.push(run); else if (list[at].y < run.y) list[at] = run; write(WAIT, list.slice(-20));
  let last = null; const order = [...list.filter((q) => q.ie !== run.ie), run]; // 今回の分を最後に送って、その順位を受け取る
  for (const q of order) { last = await ask({ op: 'score', name: who.name, ie: q.ie, y: q.y, t: q.t }); write(WAIT, read(WAIT, []).filter((k) => k.ie !== q.ie)); }
  if (last?.name && last.name !== who.name) { who.name = last.name; write(ME, who); } return last;
}
export const runOf = (r) => ({ ie: r.seed.toString(36), y: Math.round(r.total), t: Math.min(14400, Math.max(15, Math.floor(r.time))) });
// 自分の記録を番付から全部消し、名前も忘れる
export async function forget() { await ask({ op: 'forget' }); who = { id: uuid(), name: '' }; write(ME, who); write(WAIT, []); }
