// マップの夜空。いいね1つにつき星が1つ。n個目の星の位置は、誰が見ても同じ。
// 山や建物に重ならないよう、空の下の端を画像ごとに [横%, 縦%] でなぞってある。
const SKYLINES = {
  wide: [[0,50],[14,50],[23,48],[33,46],[37,39],[41,34],[45,27],[50,17],[55,12],[58,3],[63,3],[66,7],[75,7],[78,2],[83,2],[87,13],[91,16],[100,17]],
  tall: [[0,38],[34,38],[44,31],[50,25],[55,20],[62,17],[80,15],[92,15],[100,14]]
};
// 見出しと案内の文字。裏に星が隠れないように空けておく。[左, 上, 右, 下]（%）
const WORDS = {
  wide: [[3, 11, 36, 37], [3, 37, 25, 48]],
  tall: [[4, 5, 60, 21], [4, 21, 58, 29]]
};
const LIMIT = 420;
const LIGHT = '#ffd98a';

function edge(line, x) {
  const i = line.findIndex(([right]) => right >= x);
  if (i < 1) return line[0][1];
  const [[x0, y0], [x1, y1]] = [line[i - 1], line[i]];
  return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
}

// 月、雲、鳥、気球を避けるため、画像のその場所が暗いことも確かめる。
function findSpots(image, line, words) {
  const width = 600, height = Math.round(width * image.naturalHeight / image.naturalWidth);
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  const dark = (x, y) => {
    for (let dy = -3; dy <= 3; dy += 3) for (let dx = -3; dx <= 3; dx += 3) {
      const i = 4 * ((y + dy) * width + x + dx);
      if (!(data[i] + data[i + 1] + data[i + 2] < 84)) return false;
    }
    return true;
  };
  let seed = 88;
  const random = () => {
    seed = seed + 0x6d2b79f5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const spots = [];
  // 数が少ないうちは間隔を広く、増えたら詰めて置く。
  for (let gap = 42; spots.length < LIMIT && gap > 5; gap *= .8) {
    for (let i = 0; i < 900 && spots.length < LIMIT; i++) {
      const x = Math.round(6 + random() * (width - 12));
      const y = Math.round(6 + random() * height * .5);
      const size = random();
      const left = x / width * 100, top = y / height * 100;
      if (top > edge(line, left) || !dark(x, y)) continue;
      if (words.some(w => left > w[0] && top > w[1] && left < w[2] && top < w[3])) continue;
      if (spots.some(s => Math.hypot(s.px - x, s.py - y) < gap)) continue;
      spots.push({ px: x, py: y, x: x / width, y: y / height, size });
    }
  }
  return spots;
}

export function createSky(world) {
  const image = world.querySelector('img');
  const layers = ['stars', 'stars twinkle'].map(className => {
    const canvas = Object.assign(document.createElement('canvas'), { className });
    canvas.setAttribute('aria-hidden', 'true');
    world.querySelector('picture').after(canvas);
    return canvas;
  });
  const cache = new Map();
  let state = { total: 0, mine: [] };

  function spots() {
    const key = image.currentSrc.includes('mobile') ? 'tall' : 'wide';
    if (!cache.has(key)) cache.set(key, findSpots(image, SKYLINES[key], WORDS[key]));
    return cache.get(key);
  }
  function draw() {
    if (!image.complete || !image.naturalWidth) return;
    const { width, height } = image.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2);
    const contexts = layers.map(canvas => {
      canvas.width = width * scale;
      canvas.height = height * scale;
      return canvas.getContext('2d');
    });
    const places = spots();
    const pixel = Math.max(1, Math.round(Math.max(1.5, width / 700) * scale));
    const star = (n, own) => {
      const { x, y, size } = places[(n - 1) % places.length];
      const context = contexts[n % 5 ? 0 : 1];
      const left = Math.round(x * width * scale), top = Math.round(y * height * scale);
      const box = (dx, dy) => context.fillRect(left + dx * pixel, top + dy * pixel, pixel, pixel);
      context.fillStyle = own ? LIGHT : size > .55 ? '#e9eef8' : '#9aa6bd';
      box(0, 0);
      if (!own && size < .84) return;
      context.globalAlpha = own ? .8 : .45;
      box(-1, 0); box(1, 0); box(0, -1); box(0, 1);
      context.globalAlpha = 1;
    };
    const mine = new Set(state.mine);
    for (let n = 1; n <= Math.min(state.total, places.length); n++) if (!mine.has(n)) star(n, false);
    mine.forEach(n => star(n, true));
  }
  image.addEventListener('load', draw);
  new ResizeObserver(draw).observe(image);

  return {
    show(next) { state = next; draw(); },
    // 星の場所を輪で示す。
    point(n) {
      const places = spots(), { x, y } = places[(n - 1) % places.length];
      const ring = Object.assign(document.createElement('span'), { className: 'star-ring' });
      ring.style.cssText = `left:${x * 100}%;top:${y * 100}%`;
      ring.addEventListener('animationend', () => ring.remove());
      world.append(ring);
    }
  };
}
