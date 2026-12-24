// Gamesページの「いいね」を数えるCloudflare Worker。
//   GET  /likes  → { total, games: { id: 数 } }
//   POST /likes  ← { game, visitor, on }  → { total, count }
// 保存するのは、ゲームのIDと、ブラウザごとに作った番号と、日時だけ。
import { DurableObject } from 'cloudflare:workers';

const GAME = /^[a-z0-9][a-z0-9-]{0,31}$/;
const VISITOR = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export class Likes extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = (query, ...args) => ctx.storage.sql.exec(query, ...args).toArray();
    this.sql('CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0)');
    this.sql('CREATE TABLE IF NOT EXISTS likes (game TEXT NOT NULL, visitor TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (game, visitor)) WITHOUT ROWID');
  }
  all() {
    const games = Object.fromEntries(this.sql('SELECT id, count FROM games').map(row => [row.id, row.count]));
    return { total: Object.values(games).reduce((sum, n) => sum + n, 0), games };
  }
  has(game) {
    return this.sql('SELECT 1 FROM games WHERE id = ?', game).length > 0;
  }
  add(game) {
    this.sql('INSERT OR IGNORE INTO games (id) VALUES (?)', game);
  }
  // 同じ番号からの2回目の「いいね」や、付けていない「いいね」の取り消しでは数を変えない。
  set(game, visitor, on) {
    this.ctx.storage.transactionSync(() => {
      const liked = this.sql('SELECT 1 FROM likes WHERE game = ? AND visitor = ?', game, visitor).length > 0;
      if (on === liked) return;
      if (on) this.sql('INSERT INTO likes (game, visitor, at) VALUES (?, ?, ?)', game, visitor, Date.now());
      else this.sql('DELETE FROM likes WHERE game = ? AND visitor = ?', game, visitor);
      this.sql('UPDATE games SET count = count + ? WHERE id = ?', on ? 1 : -1, game);
    });
    const { total, games } = this.all();
    return { total, count: games[game] };
  }
}

// 一覧に載っているゲームだけを数える。作品を足すたびにこのWorkerを直さなくて済む。
async function isListed(game, env) {
  const page = await fetch(env.GAMES_PAGE, { cf: { cacheTtl: 60 } });
  return page.ok && (await page.text()).includes(`class="entry" id="${game}"`);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin');
    const allowed = env.ALLOWED_ORIGIN === origin;
    const reply = (body, status = 200) => Response.json(body, {
      status,
      headers: {
        'cache-control': 'no-store',
        vary: 'origin',
        ...(allowed && { 'access-control-allow-origin': origin })
      }
    });
    const { pathname } = new URL(request.url);
    if (pathname !== '/likes') return reply({ error: 'not found' }, 404);

    const network = request.headers.get('cf-connecting-ip') || 'local';
    const likes = env.LIKES.get(env.LIKES.idFromName('games'));
    if (request.method === 'GET') {
      if (!(await env.READS.limit({ key: network })).success) return reply({ error: 'busy' }, 429);
      return reply(await likes.all());
    }
    if (request.method !== 'POST') return reply({ error: 'method' }, 405);
    if (!allowed) return reply({ error: 'origin' }, 403);
    if (!(await env.WRITES.limit({ key: network })).success) return reply({ error: 'busy' }, 429);

    const text = await request.text();
    let input;
    try { input = text.length < 300 && JSON.parse(text); } catch { /* 下で断る */ }
    const { game, visitor, on } = input || {};
    if (!GAME.test(game) || !VISITOR.test(visitor) || typeof on !== 'boolean') return reply({ error: 'input' }, 400);
    if (!(await likes.has(game))) {
      if (!(await isListed(game, env))) return reply({ error: 'unknown game' }, 404);
      await likes.add(game);
    }
    return reply(await likes.set(game, visitor, on));
  }
};
