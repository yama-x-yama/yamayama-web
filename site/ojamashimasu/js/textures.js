// すべての模様はその場でキャンバスに描く(外部画像なし)。scale は1枚が何mぶんか
import * as THREE from 'three';

function canvas(w, h, draw, scale = 0) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (scale) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.userData = { scale };
  return t;
}

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a, b) => a + (b - a) * rnd();
function noise(g, w, h, n, alpha, size = 2) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${alpha * rnd()})` : `rgba(255,255,255,${alpha * rnd()})`;
    g.fillRect(rnd() * w, rnd() * h, size, size);
  }
}
// 画素ごとの細かいざらつき
function speckle(g, w, h, amp) {
  const im = g.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * amp; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0);
}
// ゆるやかな色むら(端がつながる)
function clouds(g, w, h, n, alpha, r0) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = r0 * rr(0.6, 1.4), c = rnd() < 0.5 ? '0,0,0' : '255,255,255', a = alpha * rnd();
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue;
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
}
const fill = (g, w, h, c) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };

let cache = null;
export function makeTextures() {
  if (cache) return cache;
  seed = 7;
  const T = {};
  // 床板:長さのそろわない板。木目は横向き
  const planks = (base, dark, rows, tone) => canvas(512, 512, (g, w, h) => {
    fill(g, w, h, base);
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd() * 200;
      const cuts = [];
      while (x < w) { cuts.push(x); x += rr(150, 330); }
      cuts.forEach((x0, i) => {
        const x1 = cuts[i + 1] ?? w, y = r * rh;
        g.save(); g.beginPath(); g.rect(x0, y, x1 - x0, rh); g.clip();
        g.fillStyle = `rgba(${rnd() < 0.5 ? '30,15,5' : '255,225,180'},${rnd() * tone})`; g.fillRect(x0, y, x1 - x0, rh);
        for (let k = 0; k < 9; k++) {
          const yy = y + rnd() * rh, a = rr(0.05, 0.2), b = rr(-4, 4);
          g.strokeStyle = `rgba(${dark},${a})`; g.lineWidth = rr(0.5, 1.8);
          g.beginPath(); g.moveTo(x0, yy); g.bezierCurveTo(x0 + (x1 - x0) * 0.3, yy + b, x0 + (x1 - x0) * 0.6, yy - b, x1, yy + b * 0.4); g.stroke();
        }
        g.restore();
        g.fillStyle = `rgba(${dark},.5)`; g.fillRect(x0, y, 1.2, rh);
      });
      g.fillStyle = `rgba(${dark},.55)`; g.fillRect(0, r * rh, w, 1.3);
      g.fillStyle = 'rgba(255,240,215,.14)'; g.fillRect(0, r * rh + 1.3, w, 1);
    }
    speckle(g, w, h, 9);
  }, 1.82);
  const roll = (t, rows) => { const c = t.image, w = c.width, H = c.height, g = c.getContext('2d'), copy = document.createElement('canvas'); copy.width = w; copy.height = H; copy.getContext('2d').drawImage(c, 0, 0); for (let i = 0; i < rows; i++) { const a = Math.round(i * H / rows), h = Math.round((i + 1) * H / rows) - a, o = Math.round((i * 0.382 % 1) * w); if (!o) continue; g.drawImage(copy, 0, a, w, h, o, a, w, h); g.drawImage(copy, 0, a, w, h, o - w, a, w, h); } return t; };
  T.floor = roll(planks('#a87b50', '58,32,14', 12, 0.16), 12);
  T.floorLight = roll(planks('#c8a67c', '95,65,35', 12, 0.12), 12);
  T.floorDark = roll(planks('#66452e', '22,11,5', 10, 0.18), 10);
  T.engawa = roll(planks('#94683f', '45,24,10', 5, 0.14), 5);

  // 家具の木目。縦(v方向)に流れる
  const grain = (base, dark, k = 1) => canvas(256, 512, (g, w, h) => {
    fill(g, w, h, base); clouds(g, w, h, 14, 0.09, 90);
    for (let i = 0; i < 95; i++) {
      const x = rnd() * w, A = rr(1, 7), ph = rnd() * 6.28, a = rr(0.04, 0.2) * k, lw = rr(0.5, 2.2);
      g.strokeStyle = `rgba(${dark},${a})`; g.lineWidth = lw;
      for (const ox of [-w, 0, w]) {
        g.beginPath();
        for (let y = 0; y <= h; y += 32) { const xx = x + ox + A * Math.sin(6.283 * y / h + ph) + A * 0.4 * Math.sin(12.566 * y / h + ph * 2); if (y) g.lineTo(xx, y); else g.moveTo(xx, y); }
        g.stroke();
      }
    }
    speckle(g, w, h, 10);
  }, 1.0);
  T.walnut = grain('#6a4830', '25,12,5'); T.oak = grain('#a67c52', '70,42,20'); T.maple = grain('#d0b088', '120,85,50', 0.7);
  T.darkwood = grain('#4a3122', '15,7,3'); T.whitewood = grain('#e4dccd', '150,130,105', 0.45);
  T.cherry = grain('#8a4a2c', '50,18,8');
  for (const k of ['walnut', 'oak', 'maple', 'darkwood', 'whitewood', 'cherry']) T[k].userData.grain = true;

  // 畳:短い方向にい草、長い方向に目と縁
  T.tatami = canvas(256, 512, (g, w, h) => {
    fill(g, w, h, '#b9b07b'); clouds(g, w, h, 12, 0.07, 110);
    for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(${rnd() < 0.5 ? '92,88,42' : '238,230,178'},${rr(0.06, 0.22)})`; g.fillRect(0, y, w, 1.2); }
    for (let x = 0; x < w; x += 4.3) { g.fillStyle = 'rgba(70,66,30,.16)'; g.fillRect(x, 0, 1.2, h); }
    for (const x of [0, w - 9]) {
      g.fillStyle = '#2c3a33'; g.fillRect(x, 0, 9, h);
      g.fillStyle = 'rgba(190,168,105,.6)'; for (let y = 4; y < h; y += 16) { g.fillRect(x + 3, y, 3, 7); g.fillRect(x + 1.5, y + 2, 6, 2.5); }
    }
    g.fillStyle = 'rgba(40,36,12,.55)'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2);
    speckle(g, w, h, 10);
  });

  // 壁紙(ビニールクロス):細かい織り目
  const cloth = (base, amp = 7) => canvas(256, 256, (g, w, h) => {
    fill(g, w, h, base); clouds(g, w, h, 8, 0.018, 90);
    for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(0,0,0,${rr(0.004, 0.03)})`; g.fillRect(0, y, w, 1); }
    for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(255,255,255,${rr(0.01, 0.07)})`; g.fillRect(x, 0, 1, h); }
    speckle(g, w, h, amp);
  }, 0.9);
  T.wall = cloth('#ebe6da'); T.wallWarm = cloth('#e6dcc6'); T.wallGreen = cloth('#ccd3c2'); T.wallBlue = cloth('#c4d2dc'); T.wallGray = cloth('#cfcbc3');
  T.wallKid = canvas(256, 256, (g, w, h) => {
    fill(g, w, h, '#d3e2ea');
    g.fillStyle = 'rgba(255,255,255,.85)';
    [[40, 50], [160, 170]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 12, 0, 7); g.arc(x + 15, y - 5, 14, 0, 7); g.arc(x + 30, y, 11, 0, 7); g.fill(); });
    g.fillStyle = 'rgba(240,205,110,.7)'; [[150, 60], [50, 190]].forEach(([x, y]) => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 9, a = i * 0.628; g.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); } g.fill(); });
    speckle(g, w, h, 6);
  }, 0.9);
  // じゅらく壁(砂壁)
  T.juraku = canvas(256, 256, (g, w, h) => { fill(g, w, h, '#b59f7b'); clouds(g, w, h, 14, 0.08, 60); noise(g, w, h, 5000, 0.16, 1); speckle(g, w, h, 24); }, 1.2);
  T.jurakuGreen = canvas(256, 256, (g, w, h) => { fill(g, w, h, '#8f9678'); clouds(g, w, h, 14, 0.08, 60); noise(g, w, h, 5000, 0.16, 1); speckle(g, w, h, 24); }, 1.2);
  T.shikkui = canvas(256, 256, (g, w, h) => { fill(g, w, h, '#e9e4d8'); clouds(g, w, h, 22, 0.05, 50); speckle(g, w, h, 8); }, 1.6);
  T.ceiling = canvas(256, 256, (g, w, h) => { fill(g, w, h, '#f1eee6'); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,80,60,${rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, rr(1, 4), 1); } speckle(g, w, h, 6); }, 0.9);
  // 和室の天井板:幅広の板と細いすき間
  T.woodceil = canvas(512, 256, (g, w, h) => {
    fill(g, w, h, '#b99a6c');
    for (let i = 0; i < 4; i++) {
      const x = i * 128;
      g.save(); g.beginPath(); g.rect(x, 0, 128, h); g.clip();
      g.fillStyle = `rgba(80,50,20,${rnd() * 0.12})`; g.fillRect(x, 0, 128, h);
      for (let k = 0; k < 16; k++) { const xx = x + rnd() * 128; g.strokeStyle = `rgba(90,55,25,${rr(0.06, 0.25)})`; g.lineWidth = rr(0.6, 2); g.beginPath(); g.moveTo(xx, 0); g.bezierCurveTo(xx + 5, h * 0.3, xx - 5, h * 0.7, xx, h); g.stroke(); }
      g.restore(); g.fillStyle = '#3a2614'; g.fillRect(x, 0, 3, h);
    }
    speckle(g, w, h, 8);
  }, 1.8);

  const plain = (base, n, a, scale) => canvas(256, 256, (g, w, h) => { fill(g, w, h, base); clouds(g, w, h, 14, a * 0.35, 60); noise(g, w, h, n, a, 1); speckle(g, w, h, 14); }, scale);
  T.concrete = plain('#96948e', 3000, 0.16, 1.6); T.asphalt = plain('#3b3d41', 9000, 0.35, 2); T.plaster = plain('#ddd6c6', 1500, 0.08, 1.8); T.plasterGray = plain('#b9b6ae', 1500, 0.08, 1.8);
  T.fabric = canvas(128, 128, (g, w, h) => { fill(g, w, h, '#f6f6f6'); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(0,0,0,${((x + y) / 2) % 2 ? 0.07 : 0.0})`; g.fillRect(x, y, 2, 2); } speckle(g, w, h, 16); }, 0.4);
  T.carpet = canvas(256, 256, (g, w, h) => { fill(g, w, h, '#a89a8c'); clouds(g, w, h, 20, 0.05, 40); speckle(g, w, h, 44); }, 0.8);
  // こたつ布団の格子柄
  T.kotatsu = canvas(256, 256, (g, w, h) => {
    fill(g, w, h, '#8e3a3e');
    for (let i = 0; i < 4; i++) { const p = i * 64; g.fillStyle = 'rgba(40,14,20,.5)'; g.fillRect(p, 0, 22, h); g.fillRect(0, p, w, 22); g.fillStyle = 'rgba(236,205,150,.55)'; g.fillRect(p + 40, 0, 3, h); g.fillRect(0, p + 40, w, 3); }
    speckle(g, w, h, 18);
  }, 0.55);
  const flowers = (bg, cols) => canvas(256, 256, (g, w, h) => {
    fill(g, w, h, bg);
    for (let i = 0; i < 9; i++) {
      const x = 40 + (i % 3) * 86 + rr(-14, 14), y = 40 + Math.floor(i / 3) * 86 + rr(-14, 14), c = cols[i % cols.length];
      g.fillStyle = 'rgba(80,110,70,.7)'; g.beginPath(); g.ellipse(x + 22, y + 12, 11, 5, 0.6, 0, 7); g.ellipse(x - 20, y + 14, 11, 5, 2.4, 0, 7); g.fill();
      g.fillStyle = c; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 11, y + Math.sin(k * 1.257) * 11, 9, 0, 7); g.fill(); }
      g.fillStyle = '#f0d070'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
    }
    speckle(g, w, h, 12);
  }, 0.6);
  T.futonPink = flowers('#ecd5d3', ['#cf7f8a', '#e7aeb0', '#b56a86']); T.futonBlue = flowers('#cfd9e3', ['#6f8db5', '#93abc9', '#51709a']); T.zabuton = flowers('#5c3a58', ['#a884a0', '#c9a0a8', '#8a6a92']);
  T.stripe = canvas(128, 128, (g, w, h) => { fill(g, w, h, '#dfe3e6'); g.fillStyle = '#6e87a6'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 12, h); speckle(g, w, h, 12); }, 0.35);
  T.rug = canvas(256, 256, (g, w, h) => { fill(g, w, h, '#b7a994'); g.strokeStyle = 'rgba(90,70,55,.45)'; g.lineWidth = 5; for (let i = -256; i < 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); } speckle(g, w, h, 34); }, 0.8);

  const tiles = (base, line, n, scale, lw = 2) => canvas(256, 256, (g, w, h) => {
    fill(g, w, h, base); const s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * 0.05})`; g.fillRect(i * s, j * s, s, s); }
    g.fillStyle = line; for (let i = 0; i < n; i++) { g.fillRect(i * s, 0, lw, h); g.fillRect(0, i * s, w, lw); }
    speckle(g, w, h, 6);
  }, scale);
  T.tile = tiles('#c3cbcc', '#858d8f', 8, 0.8); T.walltile = tiles('#eef0ee', '#c3c8c6', 8, 0.8); T.bathwall = tiles('#e8ecec', '#c8cfcf', 2, 1.0); T.oldtile = tiles('#a9c3c0', '#e6e4da', 10, 0.5, 3);
  T.genkan = tiles('#77726b', '#4e4a45', 4, 1.2); T.cushion = tiles('#ddd8cc', '#c2bba9', 4, 0.9);
  T.siding = canvas(256, 256, (g, w, h) => {
    fill(g, w, h, '#d8cfbd'); clouds(g, w, h, 12, 0.03, 60);
    for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(40,30,20,.32)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(0, y + 2, w, 2); }
    speckle(g, w, h, 14);
  }, 1.6);
  T.sidingBrick = canvas(256, 256, (g, w, h) => {
    fill(g, w, h, '#8d7768');
    for (let r = 0; r < 16; r++) for (let i = -1; i < 5; i++) { const x = i * 64 + (r % 2) * 32, y = r * 16; g.fillStyle = `rgba(${rnd() < 0.5 ? '60,40,30' : '190,160,140'},${rnd() * 0.3})`; g.fillRect(x + 1, y + 1, 62, 14); g.fillStyle = 'rgba(45,35,30,.55)'; g.fillRect(x, y, 2, 16); g.fillRect(x, y, 64, 1.5); }
    speckle(g, w, h, 18);
  }, 1.0);
  T.itakabe = canvas(256, 256, (g, w, h) => { // 古い家の板壁
    fill(g, w, h, '#54402f');
    for (let i = 0; i < 8; i++) { const x = i * 32; g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '180,140,100'},${rnd() * 0.16})`; g.fillRect(x, 0, 32, h); for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(15,8,4,${rnd() * 0.35})`; g.fillRect(x + rnd() * 30, 0, 1, h); } g.fillStyle = 'rgba(10,6,3,.75)'; g.fillRect(x, 0, 2, h); }
    speckle(g, w, h, 16);
  }, 1.4);
  const roof = (a, b, c) => canvas(128, 128, (g, w, h) => {
    fill(g, w, h, a);
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, a); gr.addColorStop(0.5, b); gr.addColorStop(1, c); g.fillStyle = gr; g.fillRect(x, y, 16, 30); }
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, y + 29, w, 3);
    }
  }, 1.5);
  T.roof = roof('#28313c', '#5b6978', '#2d3743'); T.roofBrown = roof('#3b2a23', '#7a5c4c', '#42302a');
  T.block = canvas(256, 128, (g, w, h) => {
    fill(g, w, h, '#a5a39b'); noise(g, w, h, 2500, 0.16, 1); speckle(g, w, h, 16);
    for (let row = 0; row < 4; row++) { const y = row * 32; g.fillStyle = '#75736c'; g.fillRect(0, y, w, 2); for (let x = (row % 2) * 32; x <= w; x += 64) g.fillRect(x, y, 2, 32); }
  }, 1.6);
  T.gravel = canvas(512, 512, (g, w, h) => { fill(g, w, h, '#77736b'); fill(g, w, h, '#4c4943'); const tone = [[158, 152, 142], [132, 128, 122], [176, 168, 154], [118, 116, 114], [150, 138, 122], [186, 182, 174]]; for (let i = 0; i < 2600; i++) { const x = rnd() * w, y = rnd() * h, a = rr(3.4, 7.6), b = a * rr(0.6, 0.92), t = rnd() * 3, c = tone[Math.floor(rnd() * 6)], k = rr(0.82, 1.08), rgb = (q) => `rgb(${c.map((v) => Math.min(255, Math.round(v * q))).join()})`; for (const ox of x < 8 ? [0, w] : x > w - 8 ? [0, -w] : [0]) for (const oy of y < 8 ? [0, h] : y > h - 8 ? [0, -h] : [0]) { g.fillStyle = 'rgba(30,28,24,.6)'; g.beginPath(); g.ellipse(x + ox + 0.8, y + oy + 1.3, a, b, t, 0, 7); g.fill(); g.fillStyle = rgb(k); g.beginPath(); g.ellipse(x + ox, y + oy, a, b, t, 0, 7); g.fill(); g.fillStyle = rgb(k * 1.14); g.beginPath(); g.ellipse(x + ox - a * 0.2, y + oy - b * 0.28, a * 0.5, b * 0.42, t, 0, 7); g.fill(); } } }, 1.5);
  T.grass = canvas(256, 256, (g, w, h) => {
    fill(g, w, h, '#6d7746'); clouds(g, w, h, 16, 0.08, 50);
    for (let i = 0; i < 4200; i++) { g.strokeStyle = rnd() < 0.3 ? '#a39a63' : rnd() < 0.5 ? '#55652f' : '#7f8f4c'; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-3, 3), y - rr(3, 8)); g.stroke(); }
  }, 1.6);
  T.leaf = canvas(128, 128, (g, w, h) => { fill(g, w, h, '#3c5a2e'); for (let i = 0; i < 520; i++) { const v = rr(0.6, 1.5); g.fillStyle = `rgb(${62 * v},${92 * v},${44 * v})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rr(3, 7), rr(2, 4), rnd() * 6, 0, 7); g.fill(); } }, 0.5);
  T.cardboard = canvas(128, 128, (g, w, h) => { fill(g, w, h, '#b48c5c'); for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgba(80,50,20,.07)'; g.fillRect(x, 0, 2, h); } speckle(g, w, h, 12); }, 0.4);

  // ここから下は1枚で1つの物(くり返さない)
  T.fusuma = canvas(256, 512, (g, w, h) => {
    fill(g, w, h, '#e4dcc6'); clouds(g, w, h, 10, 0.03, 90);
    g.fillStyle = 'rgba(150,140,105,.28)';
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-20, h); g.quadraticCurveTo(20 + i * 60, h - 120 - rnd() * 90, 110 + i * 60, h); g.fill(); }
    g.strokeStyle = '#241a14'; g.lineWidth = 12; g.strokeRect(0, 0, w, h);
    for (const x of [30, w - 30]) { g.fillStyle = '#1b130e'; g.beginPath(); g.arc(x, h * 0.54, 12, 0, 7); g.fill(); g.fillStyle = '#8a7440'; g.beginPath(); g.arc(x, h * 0.54, 7, 0, 7); g.fill(); }
    speckle(g, w, h, 6);
  });
  T.shoji = canvas(256, 512, (g, w, h) => {
    fill(g, w, h, '#fbf7ea'); clouds(g, w, h, 6, 0.03, 80);
    g.fillStyle = '#9a774c'; for (let x = 0; x <= w; x += 60.5) g.fillRect(x - 2, 0, 5, h); for (let y = 0; y < h - 60; y += 62) g.fillRect(0, y - 2, w, 5);
    g.fillRect(0, 0, 10, h); g.fillRect(w - 10, 0, 10, h); g.fillRect(0, 0, w, 10); g.fillRect(0, h - 70, w, 70);
    g.strokeStyle = 'rgba(60,35,15,.4)'; g.lineWidth = 2; g.strokeRect(12, h - 62, w - 24, 50);
  });
  const door = (base, dark, glass) => canvas(256, 512, (g, w, h) => {
    fill(g, w, h, base);
    for (let i = 0; i < 80; i++) { g.strokeStyle = `rgba(${dark},${rr(0.04, 0.16)})`; g.lineWidth = rr(0.6, 2); const x = rnd() * w, A = rr(2, 8); g.beginPath(); for (let y = 0; y <= h; y += 32) g.lineTo(x + A * Math.sin(y / 90 + i), y); g.stroke(); }
    if (glass) { g.fillStyle = '#c9d6d6'; g.fillRect(w * 0.36, 50, w * 0.28, h - 110); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(w * 0.4, 60, 10, h - 130); g.strokeStyle = `rgba(${dark},.7)`; g.lineWidth = 4; g.strokeRect(w * 0.36, 50, w * 0.28, h - 110); }
    else { g.strokeStyle = `rgba(${dark},.35)`; g.lineWidth = 3; g.strokeRect(34, 40, w - 68, 180); g.strokeRect(34, 260, w - 68, h - 300); }
    g.strokeStyle = `rgba(${dark},.4)`; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); speckle(g, w, h, 8);
  });
  T.door = door('#b58c60', '70,42,20', false); T.doorGlass = door('#a87e54', '70,42,20', true); T.doorWhite = door('#e6e1d6', '140,125,100', false); T.doorWhiteGlass = door('#e6e1d6', '140,125,100', true); T.itado = door('#6e4c31', '30,15,6', false);
  T.frontdoor = canvas(256, 512, (g, w, h) => {
    fill(g, w, h, '#4a3226');
    for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.28})`; g.fillRect(x, 0, 2, h); }
    g.fillStyle = 'rgba(0,0,0,.5)'; for (let x = 0; x < w; x += 51) g.fillRect(x, 0, 2, h);
    g.fillStyle = '#a9bcc4'; g.fillRect(44, 60, 26, 380); g.strokeStyle = '#8b8f93'; g.lineWidth = 4; g.strokeRect(44, 60, 26, 380);
  });
  T.koshido = canvas(256, 512, (g, w, h) => { // 古い家の格子の引き戸
    fill(g, w, h, '#b9c4c0'); g.fillStyle = '#4b3422'; for (let x = 0; x <= w; x += 25.6) g.fillRect(x - 4, 0, 8, h); for (const y of [0, 150, 300, h - 110]) g.fillRect(0, y, w, 12); g.fillRect(0, h - 100, w, 100); speckle(g, w, h, 10);
  });
  // 角と物の下の影
  T.edge = canvas(4, 64, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) im.data[(y * w + x) * 4 + 3] = 255 * Math.pow(1 - y / (h - 1), 2.2); g.putImageData(im, 0, 0); });
  T.contact = canvas(64, 64, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = (v) => Math.min(1, Math.max(0, (1 - Math.abs(v / 31.5 - 1)) / 0.32)); const a = f(x) * f(y); im.data[(y * w + x) * 4 + 3] = 255 * a * a * (3 - 2 * a); }
    g.putImageData(im, 0, 0);
  });
  for (const t of Object.values(T)) t.userData.keep = true;
  cache = T;
  return T;
}

// 空:時間帯ごとの色と雲。球の向きから雲の層を計算して1枚に焼く(sun は日の向き)
const skies = {};
export function skyTexture(tod, sun) {
  if (skies[tod]) return skies[tod];
  const P = { day: { top: [58, 122, 200], mid: [138, 190, 232], low: [226, 236, 240], lit: [255, 255, 255], dim: [176, 194, 214], glow: [255, 246, 220], cut: 0.5, k: 0.92 }, evening: { top: [66, 74, 128], mid: [206, 122, 104], low: [255, 198, 132], lit: [255, 186, 138], dim: [118, 84, 112], glow: [255, 208, 120], cut: 0.46, k: 0.9 }, night: { top: [5, 9, 26], mid: [14, 22, 50], low: [40, 48, 78], lit: [58, 68, 104], dim: [18, 24, 48], glow: [60, 70, 110], cut: 0.55, k: 0.65 } }[tod];
  const W = 1024, H = 512, N = 64, tab = new Float32Array(N * N); seed = 23; for (let q = 0; q < N * N; q++) tab[q] = rnd();
  const n2 = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), r = v * v * (3 - 2 * v), g = (p, q) => tab[((q & 63) << 6) + (p & 63)]; return (g(a, b) * (1 - s) + g(a + 1, b) * s) * (1 - r) + (g(a, b + 1) * (1 - s) + g(a + 1, b + 1) * s) * r; };
  const fbm = (x, y) => n2(x, y) * 0.5 + n2(x * 2.1 + 7, y * 2.1 + 3) * 0.26 + n2(x * 4.3 + 1, y * 4.3 + 9) * 0.14 + n2(x * 9 + 5, y * 9 + 2) * 0.1, l = Math.hypot(sun.x, sun.y, sun.z), S = [sun.x / l, sun.y / l, sun.z / l], step = (a, b, v) => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  for (let y = 0; y < H; y++) {
    const th = (y + 0.5) / H * Math.PI, dy = Math.cos(th), st = Math.sin(th);
    for (let x = 0; x < W; x++) {
      const ph = (x + 0.5) / W * 6.28318, dx = -Math.cos(ph) * st, dz = Math.sin(ph) * st, o = (y * W + x) * 4, up = Math.max(0, dy), k1 = step(0, 0.22, up), k2 = step(0.12, 0.85, up); let r = P.low[0] + (P.mid[0] - P.low[0]) * k1, G = P.low[1] + (P.mid[1] - P.low[1]) * k1, b = P.low[2] + (P.mid[2] - P.low[2]) * k1; r += (P.top[0] - r) * k2; G += (P.top[1] - G) * k2; b += (P.top[2] - b) * k2;
      const s = Math.max(0, dx * S[0] + dy * S[1] + dz * S[2]), gl = tod === 'night' ? s ** 40 * 0.35 : s ** 7 * 0.4 + s ** 300; r += (P.glow[0] - r) * Math.min(1, gl); G += (P.glow[1] - G) * Math.min(1, gl); b += (P.glow[2] - b) * Math.min(1, gl);
      if (dy > 0.005) {
        const f = 1.5 / (dy + 0.16), u = dx * f * 1.25 + 11.3, v = dz * f * 1.25 + 4.1, den = fbm(u, v), a = step(P.cut, P.cut + 0.2, den) * P.k * step(0.01, 0.14, dy);
        if (a > 0.004) { const sh = step(-0.09, 0.11, den - fbm(u + S[0] * 0.24, v + S[2] * 0.24) + 0.02), m = 0.25 + 0.75 * sh, cr = P.dim[0] + (P.lit[0] - P.dim[0]) * m, cg = P.dim[1] + (P.lit[1] - P.dim[1]) * m, cb = P.dim[2] + (P.lit[2] - P.dim[2]) * m; r += (cr - r) * a; G += (cg - G) * a; b += (cb - b) * a; }
      }
      d[o] = r; d[o + 1] = G; d[o + 2] = b; d[o + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  if (tod === 'night') {
    for (let q = 0; q < 420; q++) { const s = rr(0.5, 1.5); g.fillStyle = `rgba(${rr(200, 255)},${rr(215, 255)},255,${rr(0.15, 0.95) ** 1.5})`; g.fillRect(rnd() * W, rnd() * H * 0.46, s, s); }
    const mx = 760, my = 128; g.fillStyle = '#f6f1da'; g.beginPath(); g.arc(mx, my, 11, 0, 7); g.fill(); g.fillStyle = 'rgba(190,182,150,.5)'; for (const [a, b, r] of [[-3, -2, 3], [4, 3, 2.2], [1, 6, 1.6]]) { g.beginPath(); g.arc(mx + a, my + b, r, 0, 7); g.fill(); }
    const h = g.createRadialGradient(mx, my, 9, mx, my, 70); h.addColorStop(0, 'rgba(214,222,255,.4)'); h.addColorStop(1, 'rgba(214,222,255,0)'); g.fillStyle = h; g.fillRect(mx - 70, my - 70, 140, 140);
  }
  const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; q.userData = { keep: true }; return (skies[tod] = q);
}

// 文字入りの板(表札・ポスター・画面など)
export function textTexture(lines, { w = 256, h = 128, bg = '#fff', fg = '#222', size = 40, font = 'serif', border = null, draw = null } = {}) {
  return canvas(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (draw) draw(g, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `bold ${size}px ${font}`;
    lines.forEach((s, i) => g.fillText(s, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.2));
  });
}
