// 手元で起動したWorkerを確かめる。起動のしかたは README.md の「いいね」を参照。
//   node likes/test.mjs [http://localhost:8787]
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const base = process.argv[2] || 'http://localhost:8787';
const origin = 'http://localhost:8123';
const read = async () => (await fetch(base + '/likes', { headers: { origin } })).json();
const post = (body, from = origin) => fetch(base + '/likes', {
  method: 'POST', headers: { origin: from }, body: typeof body === 'string' ? body : JSON.stringify(body)
});
const like = async (game, visitor, on) => {
  const response = await post({ game, visitor, on });
  assert.equal(response.status, 200);
  return response.json();
};

const [a, b] = [randomUUID(), randomUUID()];
const before = await read();
const start = before.games.makura || 0;

assert.deepEqual(await like('makura', a, true), { total: before.total + 1, count: start + 1 }, 'いいねで1増える');
assert.deepEqual(await like('makura', a, true), { total: before.total + 1, count: start + 1 }, '同じ人の2回目は増えない');
assert.equal((await like('makura', b, true)).count, start + 2, '別の人なら増える');
assert.equal((await like('makura', a, false)).count, start + 1, '取り消すと減る');
assert.equal((await like('makura', a, false)).count, start + 1, '2回取り消しても減りすぎない');
assert.equal((await like('utsure', a, true)).total, before.total + 2, '合計は全ゲームの和');
await Promise.all(Array.from({ length: 6 }, () => like('makura', a, true)));
assert.equal((await read()).games.makura, start + 2, '同時に送っても1回分');
for (const [game, visitor] of [['makura', a], ['makura', b], ['utsure', a]]) await like(game, visitor, false);
assert.equal((await read()).total, before.total, '元に戻る');

assert.equal((await post({ game: 'no-such-game', visitor: a, on: true })).status, 404, '一覧にないゲーム');
assert.equal((await post({ game: '../x', visitor: a, on: true })).status, 400, 'IDの形');
assert.equal((await post({ game: 'makura', visitor: 'me', on: true })).status, 400, '番号の形');
assert.equal((await post({ game: 'makura', visitor: a, on: 1 })).status, 400, 'onの型');
assert.equal((await post('{')).status, 400, '壊れたJSON');
assert.equal((await post('null')).status, 400, 'null');
assert.equal((await post({ game: 'makura', visitor: a, on: true }, 'https://example.com')).status, 403, 'ほかのサイトから');
assert.equal((await fetch(base + '/likes', { headers: { origin: 'https://example.com' } })).headers.get('access-control-allow-origin'), null, 'ほかのサイトには読ませない');
assert.equal((await fetch(base + '/')).status, 404);
console.log('いいね: 全部OK');
