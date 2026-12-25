// site/tactics-board/fields.js を作る。中身はアプリ（yama-x-yama/tacticsboard）が
// 書き出したもので、手で直さない。
//
//   （tacticsboard で）npx tsx tools/preview/export-fields.ts fields.json
//   （ここで）        node tools/tactics-fields.mjs <fields.json>
import { readFileSync, writeFileSync } from 'node:fs';

const source = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const round = (n) => Math.round(n * 1000) / 1000;
const piece = (p) => {
  const row = [p.id, p.kind, p.team ?? '', p.label ?? '', round(p.x), round(p.y)];
  if (p.attachedTo) row.push(p.attachedTo);
  return row;
};
const path = (d) => d.replace(/-?\d+\.\d{3,}(e-?\d+)?/g, (n) => String(round(Number(n))));

const out = {};
for (const [id, sport] of Object.entries(source)) {
  // 始めの配置は、もう片方のフィールドの一覧に同じ名前があれば、その仲間に入れる。
  const groups = Object.fromEntries(Object.values(sport.fields).flatMap((f) => f.presets.map((p) => [p.id, p.group])));
  out[id] = {
    names: sport.names,
    fields: Object.fromEntries(Object.entries(sport.fields).map(([type, f]) => [type, {
      view: f.view,
      players: f.players,
      scale: f.drawScale,
      grow: f.playerGrowth,
      stroke: Object.fromEntries(Object.entries(f.strokeWidths).map(([k, v]) => [k, round(v)])),
      palette: f.palette,
      ball: { ...f.ball, body: path(f.ball.body), seam: path(f.ball.seam) },
      teams: f.teamColors,
      layers: f.layers.map((l) => (l.mode === 'fill' ? [path(l.d), l.paint] : [path(l.d), l.paint, l.weight ?? 'normal'])),
      startId: f.startId,
      startGroup: groups[f.startId] ?? 'setPiece',
      start: f.start.map(piece),
      presets: f.presets.map((p) => [p.id, p.group, p.pieces.map(piece)]),
    }])),
  };
}
writeFileSync(new URL('../site/tactics-board/fields.js', import.meta.url),
  '/* Tactics Board fields, exported from the app by tools/preview/export-fields.ts and packed by tools/tactics-fields.mjs. Do not edit. Metres: x across, y down. */\n' +
  `window.TACTICS_FIELDS=${JSON.stringify(out)};\n`);
