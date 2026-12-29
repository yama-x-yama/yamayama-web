// 結果の画像（1080×1350）。テレビ番組の1シーンを切り取ったような絵
const W = 1080, H = 1350, BAND = 948;
const INK = '#1a1410', RED = '#e3122d', YEL = '#ffd800', WHITE = '#fff';
const LOOK = {
  dead: { tag: '衝撃の結末', label: '死因', band: '#1457d6', stripe: '#0f49b8', edge: RED, last: WHITE, labelBg: YEL, labelInk: INK, rays: INK, back: ['#1457d6', '#0c3a96'] },
  gag: { tag: 'まさかの珍エンド', label: '珍エンド', band: '#d6187f', stripe: '#b90f6a', edge: '#6a1fb0', last: '#ffef5a', labelBg: '#5ff0d0', labelInk: INK, rays: YEL, back: ['#6a1fb0', '#d6187f'] },
  clear: { tag: '奇跡の全問正解', label: '結末', band: '#e9a800', stripe: '#d69500', edge: '#b3121f', last: '#ffe75a', labelBg: '#b3121f', labelInk: WHITE, rays: WHITE, back: ['#ffd23c', '#f0a500'] },
};
const LOOK_EN = { dead: { tag: 'THE SHOCKING TRUTH', label: 'CAUSE' }, gag: { tag: 'WAIT, WHAT?', label: 'WEIRD ENDING' }, clear: { tag: 'A MIRACLE', label: 'ENDING' } };
let en = false; // 英語のステージか
export const CLEAR_CAUSE = '気に入られすぎて、来月も呼ばれた';

const dela = n => `400 ${n}px "Dela", "Hiragino Sans", "Yu Gothic", sans-serif`;
const zen = n => `900 ${n}px "Zen", "Hiragino Sans", "Yu Gothic", sans-serif`;

const perfect = d => d.type === 'clear' && !d.misses?.length;
const lookOf = d => ({ ...(LOOK[d.type] || LOOK.dead), ...(d.type === 'clear' && !perfect(d) && { tag: '奇跡の生還' }), ...(d.quiet && { tag: { dead: 'まさかのやらかし', clear: perfect(d) ? '全問正解' : '無事に終了' }[d.type] ?? LOOK.gag.tag, label: { dead: 'やらかし' }[d.type] ?? LOOK[d.type].label }), ...(d.lang === 'en' && LOOK_EN[d.type]) });
export const causeOf = d => d.cause || (d.type === 'clear' ? CLEAR_CAUSE : 'なぞの力');
/** 「義実家で47分生き残りました」。画像にも投稿にも使う */
export function lived(d) {
  if (d.lang === 'en') { const t = `${d.minutes} min ${d.where ?? `in ${d.stage}`}`; return d.type === 'gag' ? `${t}, then this happened` : perfect(d) ? `${t}, zero mistakes` : `Survived ${t}`; }
  if (d.span && d.type !== 'clear') return d.type === 'gag' ? `${d.stage}は、まさかの結末でした` : `${d.stage}の途中まで、生き残りました`; // span：何週間もの話のステージ（お正月）は、分で言わない
  const at = d.span ?? `${d.stage}で${d.minutes}分`;
  if (d.quiet) return d.type === 'gag' ? `${at}、まさかの結末でした` : perfect(d) ? `${at}、落ち着いて参列しました` : d.type === 'clear' ? `${at}、無事に終わりました` : `${at}がんばりました`;
  return d.type === 'gag' ? `${at}、まさかの結末でした` : perfect(d) ? `${at}、無傷で生き残りました` : d.type === 'clear' ? `${at}、最後まで生き残りました` : `${at}生き残りました`;
}
/** 文字の形がそろうのを待つ（長くても1.5秒）。card の前に呼ぶ */
export function fontsReady(d) {
  if (!document.fonts?.load) return Promise.resolve();
  const s = Object.values(d).filter(v => typeof v === 'string').join('') + '義実家で分生き残りました無礼者';
  return Promise.race([Promise.allSettled([document.fonts.load(dela(40), s), document.fonts.load(zen(40), s)]), new Promise(r => setTimeout(r, 1500))]);
}

// ---------------------------------------------------------------- 折り返し
const STAY = /^(まま|こと|もの|ため|とき|ところ|して|した|する|しまった|しない|しなかった|いた|いる|ある|ない|なった|なって|なかった|くれた|もらった|あげた|みた|から|まで|より|ので|のに|って|です|ます|ました|ません|だけ|など|ほど|さん|ちゃん|さま)/;
const word = globalThis.Intl?.Segmenter ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
/** 「手みやげを／紙袋の／まま渡した」のように、切ってよい所で分ける */
export function phrases(s) {
  if (en) return s.match(/[^ ]* ?/g).filter(Boolean);
  if (!word) return s.match(/.+?(?:[、。！？!?」』…]+|[をにがはで](?=[^ぁ-んー、。！？])|$)/g) || [s];
  const out = [];
  let prev = '';
  for (const { segment: w } of word.segment(s)) {
    const p = prev.at(-1) || '';
    const starts = /^[^ぁ-んー、。！？!?」』）…・％]/.test(w) && !/^[中上下前後内外側]$/.test(w) && /[ぁ-ん、。！？!?」』）…]/.test(p) && !/^([おごま]|[こそあど]の)$/.test(prev) && !/[「『（]/.test(p);
    const kana = /^[ぁ-ん]/.test(w) && w.length > 1 && /^[をにでは]$/.test(prev) && !STAY.test(w);
    const stop = /[、。！？!?]$/.test(p) && !/^[、。！？!?」』）…]/.test(w);
    if (!out.length || starts || kana || stop) out.push(w); else out[out.length - 1] += w;
    prev = w;
  }
  return out;
}
/** 死因を、画像と同じ所で折り返した行にする（確かめる用） */
export const wrap = s => fit(document.createElement('canvas').getContext('2d'), s, 960, 390, 164, dela);
/** 決まった広さの中で、いちばん大きく入る折り返しをさがす */
function fit(c, s, w, h, max, font, rows = 4) {
  const size100 = t => { c.font = font(100); return c.measureText(t).width; };
  const search = list => {
    let best = null;
    const N = list.length;
    for (let bits = 0; bits < 1 << (N - 1); bits++) {
      const lines = [list[0]];
      for (let i = 1; i < N; i++) if (bits >> (i - 1) & 1) lines.push(list[i]); else lines[lines.length - 1] += list[i];
      if (lines.length > rows) continue;
      const ws = lines.map(size100), wide = Math.max(...ws), size = Math.min(max, w / wide * 100, h / lines.length / 1.17);
      // 大きさのほかに、読みやすさも見る：「、」で切れているか、行の途中に「、」が残らないか、短すぎる行がないか
      const comma = lines.slice(0, -1).filter(l => /[、。！？]$/.test(l)).length, mid = lines.filter(l => /[、。！？](?=.)/.test(l)).length;
      const score = Math.min(size, 124) + size * 0.12 + comma * 5 - mid * 13 - (wide - Math.min(...ws)) / wide * 12 - lines.length * 2 - (lines.length > 3 ? 12 : 0);
      if (!best || score > best.score) best = { lines: lines.map(l => l.trim()), size, score }; // 行の頭と終わりの空白は、かかない
    }
    return best;
  };
  let list = phrases(s);
  while (list.length > 11) { let k = 0; for (let i = 1; i < list.length - 1; i++) if ((list[i] + list[i + 1]).length < (list[k] + list[k + 1]).length) k = i; list.splice(k, 2, list[k] + list[k + 1]); }
  let r = search(list);
  if (r.size < 62 && rows > 1) { // ことばが長すぎる時だけ、途中で切る
    const cut = list.flatMap(p => p.length > 8 ? [p.slice(0, Math.ceil(p.length / 2)), p.slice(Math.ceil(p.length / 2))] : [p]);
    if (cut.length < 12) { const q = search(cut); if (q.size > r.size * 1.15) r = q; }
  }
  return r;
}

// ---------------------------------------------------------------- 部品
/** ふちを何重にもつけた字。edges は外側から [太さ, 色] */
function telop(c, s, x, y, size, fill, edges, font = dela) {
  c.font = font(size); c.lineJoin = 'round'; c.miterLimit = 2; c.textBaseline = 'alphabetic';
  for (const [n, color] of edges) { c.lineWidth = n; c.strokeStyle = color; c.strokeText(s, x, y); }
  c.fillStyle = fill; c.fillText(s, x, y);
}
/** 斜めの札。白い細い線が内側に入る */
function plate(c, x, y, w, h, skew, bg, line = WHITE, o = 7) {
  const path = d => { c.beginPath(); c.moveTo(x + skew - d, y - d); c.lineTo(x + w + skew + d, y - d); c.lineTo(x + w + d, y + h + d); c.lineTo(x - d, y + h + d); c.closePath(); };
  path(o + 6); c.fillStyle = INK; c.fill();
  path(o); c.fillStyle = line; c.fill();
  path(0); c.fillStyle = bg; c.fill();
}
/** まん中をあけて、外から集まる線 */
function rays(c, cx, cy, rx, ry, n, color, wide, seed = 7) {
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = color; c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i + rnd() * 0.8) / n * Math.PI * 2, d = wide * (0.4 + rnd()), k = 1 + rnd() * 0.35;
    c.moveTo(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k);
    c.lineTo(cx + Math.cos(a - d) * 1500, cy + Math.sin(a - d) * 1500); c.lineTo(cx + Math.cos(a + d) * 1500, cy + Math.sin(a + d) * 1500);
  }
  c.fill();
}
/** 見せたい顔が、写真のどの高さにあるかを書きこむ。y は画面の中の高さ（core の toScreen の y）、sw と sh は画面の大きさ。切り取り方は core の snapshot と同じ */
export function faceAt(shot, y, sw, sh) {
  const h = shot.height / Math.max(shot.width / sw, shot.height / sh);
  shot.faceY = Math.max(0.05, Math.min(0.95, (y - Math.max(0, (sh - h) * 0.32)) / h));
  return shot;
}
/** 写真をしく。focus（shot.faceY。顔の高さ。0が上、1が下）が、テロップより上の at に来るように、ずらして少し大きくする */
function photo(c, s, focus, at) {
  const base = Math.max(W / s.width, (BAND + 50) / s.height), low = BAND + 50;
  let k = base, y;
  for (;; k += base * 0.02) { const h = s.height * k; y = Math.min(0, Math.max(low - h, at - h * focus)); if (k >= base * 1.3 || y + h * focus <= at + 4) break; }
  c.drawImage(s, (W - s.width * k) / 2, y, s.width * k, s.height * k);
}
/** 写真がない時：放射の背景に、講師の顔 */
function standIn(c, L, type) {
  c.fillStyle = L.back[0]; c.fillRect(0, 0, W, BAND + 60);
  c.fillStyle = L.back[1]; c.beginPath();
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; c.moveTo(540, 400); c.lineTo(540 + Math.cos(a) * 1500, 400 + Math.sin(a) * 1500); c.lineTo(540 + Math.cos(a + 0.131) * 1500, 400 + Math.sin(a + 0.131) * 1500); }
  c.fill();
  c.save(); c.translate(540, 330); c.scale(0.84, 0.84); c.translate(-540, -440);
  const shape = (fill, w, draw) => { c.beginPath(); draw(); c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); if (fill) { c.fillStyle = fill; c.fill(); } };
  const oval = (x, y, a, b) => c.ellipse(x, y, a, b, 0, 0, 7);
  shape('#2a2220', 16, () => oval(540, 128, 96, 84)); shape('#2a2220', 16, () => oval(540, 330, 262, 232));
  shape('#f7c79c', 16, () => oval(540, 420, 226, 262));
  shape('#2a2220', 0.1, () => { c.moveTo(318, 372); c.quadraticCurveTo(350, 200, 540, 196); c.quadraticCurveTo(730, 200, 762, 372); c.quadraticCurveTo(640, 250, 540, 246); c.quadraticCurveTo(440, 250, 318, 372); });
  for (const s of [-1, 1]) {
    const x = v => 540 + v * s;
    shape(RED, 14, () => { c.moveTo(x(16), 384); c.lineTo(x(262), 268); c.lineTo(x(222), 430); c.quadraticCurveTo(x(150), 520, x(60), 478); c.closePath(); });
    shape(WHITE, 12, () => oval(x(124), 402, 74, 70)); shape(INK, 1, () => oval(x(type === 'clear' ? 116 : 104), 406, 17, 19));
  }
  shape('#eeb184', 12, () => oval(540, 478, 26, 32));
  if (type === 'clear') { shape('#8c1020', 14, () => { c.moveTo(430, 540); c.quadraticCurveTo(540, 566, 650, 540); c.quadraticCurveTo(620, 650, 540, 650); c.quadraticCurveTo(460, 650, 430, 540); }); } else shape('#8c1020', 16, () => oval(540, 586, 74, 66));
  c.restore();
}

// ---------------------------------------------------------------- 画像
/** 見やすい版（stage の calm: true）：上に写真をそのまま大きく、下は白い紙に黒い字。色は、見出しの朱（生還は緑）だけ */
function calmCard(d) {
  en = d.lang === 'en'; const L = lookOf(d), cv = document.createElement('canvas'), c = cv.getContext('2d'), P = 812, X = 70, ink = '#1a1410', sub = '#5a4f46', key = d.type === 'clear' ? '#17794a' : d.type === 'gag' ? '#b90f6a' : '#cf2f36'; cv.width = W; cv.height = H;
  c.fillStyle = '#fff3d6'; c.fillRect(0, 0, W, H); c.save(); c.beginPath(); c.rect(0, 0, W, P); c.clip(); if (d.shot) { const s = d.shot, k = Math.max(W / s.width, P / s.height), h = s.height * k; c.drawImage(s, (W - s.width * k) / 2, Math.min(0, Math.max(P - h, P * 0.46 - h * (s.faceY ?? 0.5))), s.width * k, h); } else standIn(c, L, d.type); c.restore();
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.font = zen(36); const at = d.stage, w = c.measureText(at).width + 56; c.fillStyle = '#20242ccc'; c.beginPath(); c.roundRect(34, 34, w, 66, 33); c.fill(); c.fillStyle = '#fff'; c.fillText(at, 62, 80);
  c.fillStyle = ink; c.fillRect(0, P - 6, W, 12); c.font = dela(46); { const lw = c.measureText(L.label).width + 60; c.save(); c.translate(X - 14, P - 44); c.rotate(-0.03); c.fillStyle = ink; c.beginPath(); c.roundRect(-8, -8, lw + 16, 98, 22); c.fill(); c.fillStyle = key; c.beginPath(); c.roundRect(0, 0, lw, 82, 16); c.fill(); c.fillStyle = '#fff'; c.fillText(L.label, 30, 58); c.restore(); } const f = fit(c, causeOf(d), W - X * 2, 172, 78, zen, 2), lh = f.size * 1.3; c.font = zen(f.size); c.fillStyle = ink; f.lines.forEach((s, i) => c.fillText(s, X, P + 86 + lh * (i + 0.85)));
  const y = P + 300; c.fillStyle = '#ffc93c'; c.fillRect(0, y + 14, W, H - y - 14); c.fillStyle = ink; c.fillRect(0, y + 8, W, 10); c.fillStyle = sub; c.font = zen(34); c.fillText(en ? 'I am' : '呼び名', X, y + 62); const n = fit(c, d.name, W - X * 2, 110, 104, dela, 1); c.font = dela(n.size); c.fillStyle = ink; c.fillText(d.name, X - 4, y + 72 + n.size * 0.95);
  c.font = zen(28); c.fillStyle = sub; c.fillText(lived(d), X, H - 30); c.textAlign = 'right'; c.fillText(en ? 'RUDE!! JAPAN MANNERS' : '無礼者！マナーサバイバル', W - X, H - 30); return cv;
}
export function card(data) {
  if (data.calm) return calmCard(data);
  en = data.lang === 'en'; const L = lookOf(data), cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.width = W; cv.height = H;
  c.fillStyle = INK; c.fillRect(0, 0, W, H);

  const f = fit(c, causeOf(data), 960, 390, 164, dela), lh = f.size * 1.17, top = BAND - 62 - lh * f.lines.length;
  if (data.shot) photo(c, data.shot, data.shot.faceY ?? 0.5, Math.max(320, Math.min(430, top - 235))); else standIn(c, L, data.type);
  rays(c, 540, 430, 560, 450, 72, L.rays, 0.02);
  if (data.type === 'clear' && !data.quiet) { rays(c, 540, 440, 640, 540, 40, YEL, 0.02, 99); confetti(c); }

  // 下の帯
  c.beginPath(); c.moveTo(0, BAND + 26); c.lineTo(W, BAND - 26); c.lineTo(W, H); c.lineTo(0, H); c.closePath();
  c.save(); c.lineWidth = 34; c.strokeStyle = INK; c.stroke(); c.lineWidth = 18; c.strokeStyle = WHITE; c.stroke(); c.fillStyle = L.band; c.fill(); c.clip();
  c.fillStyle = L.stripe; for (let x = -500; x < W + 200; x += 84) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + 460, BAND - 40); c.lineTo(x + 502, BAND - 40); c.lineTo(x + 42, H); c.fill(); }
  c.restore();

  // 死因のテロップ
  c.save(); c.translate(W / 2, BAND - 40); c.rotate(-0.035); c.translate(-W / 2, -(BAND - 40));
  c.textAlign = 'center';
  const e = Math.min(1, f.size / 120), y = i => top + lh * (i + 0.86);
  // となりの行のふちが字にかぶらないように、ふちを全部かいてから字をかく
  for (const [n, color, dy] of [[58 * e, INK, 9], [58 * e, INK, 0], [44 * e, WHITE, 0], [27 * e, L.edge === RED ? INK : L.edge, 0]]) f.lines.forEach((s, i) => { c.font = dela(f.size); c.lineJoin = 'round'; c.lineWidth = n; c.strokeStyle = color; c.strokeText(s, W / 2, y(i) + dy); });
  f.lines.forEach((s, i) => { c.fillStyle = i === f.lines.length - 1 && f.lines.length > 1 && data.type !== 'dead' ? L.last : WHITE; c.fillText(s, W / 2, y(i)); });
  c.font = dela(58); const lw = c.measureText(L.label).width + 54, ly = top - 92;
  plate(c, 62, ly, lw, 78, 16, L.labelBg, L.labelBg === YEL ? INK : WHITE, 0);
  c.textAlign = 'left'; c.fillStyle = L.labelInk; c.fillText(L.label, 62 + 34, ly + 60);
  c.restore();

  // 左上：場面の札
  c.textAlign = 'left'; let sz = 66; c.font = dela(sz);
  while (c.measureText(data.stage).width > 560) c.font = dela(sz -= 4);
  const sw = c.measureText(data.stage).width + 96;
  c.font = zen(38); const tw = c.measureText(L.tag).width + 82;
  plate(c, -30, 136, tw, 62, 14, WHITE, WHITE, 0); c.fillStyle = INK; c.fillText(L.tag, 30, 183);
  plate(c, -30, 30, sw, 96, 24, RED); c.font = dela(sz); c.fillStyle = WHITE; c.fillText(data.stage, 34, 78 + sz * 0.36);

  // 右上：放送中ふうの札
  c.fillStyle = INK; c.fillRect(864, 30, 186, 68); c.strokeStyle = WHITE; c.lineWidth = 4; c.strokeRect(871, 37, 172, 54);
  c.fillStyle = '#ff2b3f'; c.beginPath(); c.arc(898, 64, 12, 0, 7); c.fill(); c.fillStyle = WHITE; c.font = dela(33); c.fillText('LIVE', 919, 76);

  // 呼び名
  const bx = 40, by = 1002, bw = 1000, bh = 196, lab = 118;
  c.fillStyle = INK; c.fillRect(bx, by + 8, bw, bh); c.fillRect(bx, by, bw, bh);
  c.fillStyle = YEL; c.fillRect(bx + 9, by + 9, lab, bh - 18); c.fillStyle = WHITE; c.fillRect(bx + lab + 18, by + 9, bw - lab - 27, bh - 18);
  c.fillStyle = INK; c.textAlign = 'center'; if (en) { c.save(); c.translate(bx + 9 + lab / 2, by + bh / 2); c.rotate(-Math.PI / 2); c.font = dela(37); c.fillText('YOU', 0, -10); c.fillText('ARE', 0, 34); c.restore(); } else { c.font = dela(50); ['呼', 'び', '名'].forEach((s, i) => c.fillText(s, bx + 9 + lab / 2, by + 61 + i * 54)); }
  const nw = bw - lab - 27, n = fit(c, data.name, nw - 50, 172, 174, dela, 1);
  c.font = dela(n.size); c.fillStyle = data.type === 'dead' ? INK : L.edge; c.fillText(data.name, bx + lab + 18 + nw / 2, by + bh / 2 + n.size * 0.36);

  // 生き残った時間と題名
  let ls = 52; const live = lived(data); c.font = zen(ls); while (c.measureText(live).width > 980) c.font = zen(--ls);
  telop(c, live, W / 2, 1268, ls, WHITE, [[14, INK]], zen);
  c.fillStyle = INK; c.fillRect(0, 1292, W, 58); c.fillStyle = WHITE; c.font = dela(38); c.textAlign = 'right'; c.fillText(en ? 'RUDE!!  JAPAN MANNERS' : '無礼者！マナーサバイバル', W - 30, 1335);
  return cv;
}
function confetti(c) {
  let s = 31; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, col = [RED, '#1457d6', '#0c9a43', WHITE, YEL];
  for (let i = 0; i < 70; i++) { c.save(); c.translate(rnd() * W, rnd() * 620); c.rotate(rnd() * 6); c.fillStyle = INK; c.fillRect(-15, -10, 30, 20); c.fillStyle = col[i % 5]; c.fillRect(-11, -6, 22, 12); c.restore(); }
}
