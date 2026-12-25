// 共通の小道具(乱数・数学・当たり判定)
export function makeRng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * r());
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.chance = (p) => r() < p;
  r.shuffle = (arr) => {
    const a2 = arr.slice();
    for (let i = a2.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a2[i], a2[j]] = [a2[j], a2[i]];
    }
    return a2;
  };
  return r;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const yen = (n) => Math.round(n).toLocaleString('ja-JP') + '円';
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// 線分と軸平行の箱が交わるか(スラブ法)
export function segBox(ax, ay, az, bx, by, bz, c) {
  let t0 = 0, t1 = 1;
  const d = [bx - ax, by - ay, bz - az];
  const o = [ax, ay, az];
  const lo = [c.x0, c.y0, c.z0];
  const hi = [c.x1, c.y1, c.z1];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-8) {
      if (o[i] < lo[i] || o[i] > hi[i]) return false;
    } else {
      let n = (lo[i] - o[i]) / d[i];
      let f = (hi[i] - o[i]) / d[i];
      if (n > f) [n, f] = [f, n];
      if (n > t0) t0 = n;
      if (f < t1) t1 = f;
      if (t0 > t1) return false;
    }
  }
  return true;
}

export const F1 = 0.4;   // 1階の床の高さ
export const F2 = 3.2;   // 2階の床の高さ
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const floorOf = (y) => (y > 2.3 ? 1 : 0);
