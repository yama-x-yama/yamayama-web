// 結果の画像(1080×1350)。成功は風呂敷を広げた図、通報は町内の貼り紙
import { rankOf } from './loot.js';

const W = 1080, H = 1350, KUSA = '#1f6148', FUKA = '#12402f', SUMI = '#17201b', KAMI = '#fbfaf5', AKARI = '#ffc845', SHU = '#d63a26';
const fmt = (n) => n.toLocaleString('ja-JP');
const mmss = (t) => `${Math.floor(t / 60)}分${String(Math.floor(t % 60)).padStart(2, '0')}秒`;
const kanban = (s) => `${s}px Dela, Zen, sans-serif`, moji = (s, w = 700) => `${w} ${s}px Zen, "Hiragino Sans", Meiryo, sans-serif`;
const cloth = new Image(); cloth.src = new URL('../images/karakusa.svg', import.meta.url).href;

function karakusa(g, x, y, w, h, scale = 1) {
  g.fillStyle = KUSA; g.fillRect(x, y, w, h);
  if (!cloth.complete || !cloth.naturalWidth) return;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const s = 220 * scale; for (let a = x; a < x + w; a += s) for (let b = y; b < y + h; b += s) g.drawImage(cloth, a, b, s + 0.6, s + 0.6);
  g.restore();
}
// 縁取りのある看板文字
function sign(g, text, x, y, size, fill, line = FUKA, k = 0.22, max) { g.font = kanban(size); g.lineJoin = 'round'; g.strokeStyle = line; g.lineWidth = size * k; g.strokeText(text, x, y, max); g.fillStyle = fill; g.fillText(text, x, y, max); }
// 幅に入るように切る
function cut(g, text, max) { if (g.measureText(text).width <= max) return text; let t = text; while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; }

function foot(g, note) {
  g.fillStyle = FUKA; g.fillRect(0, 1236, W, 114); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = kanban(50); g.fillText('おじゃまします', 60, 1312);
  g.textAlign = 'right'; g.font = moji(26); g.fillText(note, 1020, 1284); g.fillText('yamaxyama.com/ojamashimasu/', 1020, 1320);
}

export function drawCard(r, photo, thumb) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.textBaseline = 'alphabetic';
  if (r.ok) success(g, r, thumb); else caught(g, r, photo);
  return c;
}

function success(g, r, thumb) {
  karakusa(g, 0, 0, W, H, 0.95);
  g.textAlign = 'center'; sign(g, r.fled ? '逃げ切った！' : 'おじゃましました', W / 2, 150, 118, '#fff');
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(56, 214, W - 104, 664); g.fillStyle = KAMI; g.fillRect(50, 204, W - 100, 664);
  const items = r.items.slice().sort((a, b) => b.value - a.value), n = items.length, cols = n <= 4 ? 2 : n <= 9 ? 3 : 4, rows = Math.min(3, Math.ceil(n / cols)), cw = 940 / cols, ch = Math.min(rows === 1 ? 400 : rows === 2 ? 312 : 214, 644 / Math.max(1, rows)), show = items.slice(0, cols * 3), y0 = 204 + (664 - rows * ch) / 2;
  show.forEach((it, i) => {
    const rest = n - cols * 3, x = 70 + (i % cols) * cw, y = y0 + Math.floor(i / cols) * ch, last = rest > 0 && i === show.length - 1, tw = Math.min(cw - 24, (ch - 76) * 4 / 3), th = tw * 0.75;
    g.textAlign = 'center'; g.fillStyle = SUMI;
    if (last) { g.font = kanban(34); g.fillText(`ほか${rest + 1}点`, x + cw / 2, y + ch / 2 + 10); return; }
    const im = it.shape && thumb(it.shape); if (im) { g.fillStyle = '#dfe8de'; g.fillRect(x + (cw - tw) / 2, y + 4, tw, th); g.drawImage(im, x + (cw - tw) / 2, y + 4, tw, th); }
    g.fillStyle = SUMI; g.font = moji(23); g.fillText(cut(g, it.name, cw - 16), x + cw / 2, y + th + 33); g.font = kanban(27); g.fillText(`${fmt(it.value)}円`, x + cw / 2, y + th + 64);
  });
  if (!n) { g.fillStyle = SUMI; g.font = kanban(46); g.fillText('何も盗らずに帰った', W / 2, 566); }
  g.fillStyle = FUKA; g.fillRect(0, 912, W, 324); g.textAlign = 'center'; g.fillStyle = AKARI; g.font = kanban(136); g.fillText(`${fmt(r.total)}円`, W / 2, 1062, 980); g.fillStyle = '#fff';
  const t = `「${rankOf(r.total)}」${r.deeds[0] ? `「${r.deeds[0].title}」` : ''}`; g.font = kanban(44); g.fillText(t, W / 2, 1136, 980);
  g.font = moji(32); g.fillText(`${r.surname}さん家（${r.layoutName}）　${r.tod}　${mmss(r.time)}`, W / 2, 1192, 980);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(60, 1226, W - 120, 2); foot(g, 'これはゲームの画像です');
}

function caught(g, r, photo) {
  g.fillStyle = KAMI; g.fillRect(0, 0, W, H);
  g.fillStyle = SHU; g.fillRect(0, 0, W, 232); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = kanban(148); g.fillText('不審者情報', W / 2, 172);
  // 見つかった瞬間
  const x = 60, y = 262, w = 960, h = 556; g.fillStyle = SUMI; g.fillRect(x, y, w, h);
  if (photo) { g.drawImage(photo, x + 7, y + 7, w - 14, h - 14); } else { g.fillStyle = '#3b463f'; g.fillRect(x + 7, y + 7, w - 14, h - 14); }
  g.textAlign = 'left'; g.font = moji(28); const cap = `${r.tod}ごろ　${r.surname}さん家`; const cw = g.measureText(cap).width + 36; g.fillStyle = SUMI; g.fillRect(x, y + h - 52, cw, 52); g.fillStyle = '#fff'; g.fillText(cap, x + 18, y + h - 17);
  const d = r.deeds[0], n = r.items.length, best = r.best?.value ? `${r.best.name}${n > 1 ? `など${n}点` : ''}` : 'なし';
  const rows = [['入った所', r.entry || 'まだ入っていなかった'], ['特徴', d ? `${d.title}（${d.text}）` : 'とくになし'], ['持っていた物', best], ['うろついた時間', mmss(r.time)]];
  rows.forEach(([k, v], i) => { const yy = 880 + i * 54; g.fillStyle = SHU; g.font = moji(30); g.fillText(k, 64, yy); g.fillStyle = SUMI; g.font = moji(33); g.fillText(cut(g, v, 700), 316, yy); g.fillStyle = 'rgba(23,32,27,.2)'; g.fillRect(60, yy + 15, 960, 2); });
  g.textAlign = 'center'; g.fillStyle = SUMI; g.font = kanban(74); const t = r.total ? `${fmt(r.total)}円分は没収` : '未遂に終わりました'; g.fillText(t, W / 2, 1182, 960);
  foot(g, 'これはゲームの画像です');
}
