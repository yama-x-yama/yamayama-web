// 「いいね」。押した記録はこのブラウザに残し、数はサーバーで数える。
// サーバーにつながらないときも押せて、次に開いたときに送り直す。
// 公開中のサイトと、手元のWorkerを使うとき(localhost)だけつなぐ。
const API = {
  'yamaxyama.com': 'https://yamaxyama-games.bottled-cosmos.workers.dev/likes',
  localhost: 'http://localhost:8787/likes'
}[location.hostname];
const KEY = 'yx.games.likes';

const listeners = [];
const sending = new Set();
let counts = {};
let total = 0;
let online = false;
let saved = load();

function load() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY));
    if (value?.visitor && value.mine) return value;
  } catch { /* 初めてか、保存できない設定 */ }
  // mine[id] = { on, sent, star }。star は押したときに夜空の何個目だったか。
  return { visitor: newVisitor(), mine: {} };
}
function newVisitor() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = b[6] & 15 | 64;
  b[8] = b[8] & 63 | 128;
  const hex = [...b].map(n => n.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(saved)); }
  catch { /* このページを開いている間だけ覚える */ }
}
const changed = () => listeners.forEach(listener => listener());

async function call(body) {
  if (!API) throw new Error('offline');
  const response = await fetch(API, {
    signal: AbortSignal.timeout?.(8000),
    ...(body && { method: 'POST', body: JSON.stringify(body), keepalive: true })
  });
  if (!response.ok) throw new Error(response.status);
  return response.json();
}

async function send(id) {
  if (sending.has(id)) return;
  sending.add(id);
  try {
    // 送っている間に押し直されたら、最後の状態になるまで送る。
    while (saved.mine[id] && !saved.mine[id].sent) {
      const { on } = saved.mine[id];
      const result = await call({ game: id, visitor: saved.visitor, on });
      counts[id] = result.count;
      total = result.total;
      const mine = saved.mine[id];
      if (mine?.on === on) {
        if (on) Object.assign(mine, { sent: true, star: mine.star || total });
        else delete saved.mine[id];
      }
      save();
    }
  } finally {
    sending.delete(id);
    changed();
  }
}

export const isLiked = id => Boolean(saved.mine[id]?.on);
export const isOnline = () => online;
export const onChange = listener => listeners.push(listener);
// 押した直後から画面に出すため、まだ送っていない分を足し引きする。
function pending(id) {
  const mine = saved.mine[id];
  return !mine || mine.sent ? 0 : mine.on ? 1 : -1;
}
export const count = id => Math.max(0, (counts[id] || 0) + pending(id));
export const stars = () => ({
  total: Math.max(0, total + Object.keys(saved.mine).reduce((sum, id) => sum + pending(id), 0)),
  mine: Object.values(saved.mine).filter(like => like.on).map((like, i) => like.star || total + i + 1)
});

export async function toggle(id) {
  const on = !isLiked(id);
  const before = saved.mine[id];
  saved.mine[id] = { on, sent: false, star: on ? undefined : before?.star };
  save();
  changed();
  try { await send(id); }
  catch { /* 記録は残っているので、次に開いたときに送る */ }
  return { on: isLiked(id), star: saved.mine[id]?.sent ? saved.mine[id].star : 0 };
}

export async function connect() {
  try { ({ games: counts, total } = await call()); }
  catch { return; }
  online = true;
  changed();
  for (const id of Object.keys(saved.mine)) await send(id).catch(() => {});
}

window.addEventListener('storage', event => {
  if (event.key !== KEY) return;
  saved = load();
  changed();
});
