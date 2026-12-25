// 同じ位置で重なった面どうしは、描くたびに手前と奥が入れ替わってちらつく。
// 家を組み立てるときに見つけて、小さいほうの面をほんの少し手前へ出す(出した分は、となりの面も一緒に伸びるので、すき間はできない)
const GAP_IN = 0.0005, GAP_OUT = 0.0016, NEAR = 0.006; // 部屋の中と外で空けるすき間。外は遠くから見るので広く取る

// list: [[geometry, material, 外か], ...]
export function settle(list) {
  const by = new Map();
  list.forEach(([g, m, out], id) => {
    if (!m?.isMaterial || m.polygonOffset || m.userData.wind) return;
    const P = g.attributes.position.array, ix = g.index?.array, n = ix ? ix.length : P.length / 3, own = new Map();
    for (let i = 0; i < n; i += 3) {
      const a = (ix ? ix[i] : i) * 3, b = (ix ? ix[i + 1] : i + 1) * 3, c = (ix ? ix[i + 2] : i + 2) * 3;
      const ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], bx = P[c] - P[a], by1 = P[c + 1] - P[a + 1], bz = P[c + 2] - P[a + 2];
      let x = ay * bz - az * by1, y = az * bx - ax * bz, z = ax * by1 - ay * bx; const l = Math.sqrt(x * x + y * y + z * z); if (l < 3e-4) continue; // 1.5cm2より小さい三角は見ない
      x /= l; y /= l; z /= l; const d = x * P[a] + y * P[a + 1] + z * P[a + 2], dir = (Math.round(x * 100) + 200) * 1e6 + (Math.round(y * 100) + 200) * 1e3 + Math.round(z * 100) + 200, k = dir * 1e6 + Math.round(d / 2e-4);
      let f = own.get(k); if (!f) { f = { id, m, out, dir, x, y, z, d, s: 0, u0: 1e9, u1: -1e9, v0: 1e9, v1: -1e9 }; own.set(k, f); let L = by.get(dir); if (!L) by.set(dir, (L = [])); L.push(f); }
      // 面の上の2方向に落として、広がりを四角で覚える
      f.s += l; const flat = Math.abs(f.y) > 0.9, tx = flat ? 1 : f.z, tz = flat ? 0 : -f.x, tl = flat ? 1 : Math.hypot(tx, tz) || 1;
      for (const q of [a, b, c]) { const u = (P[q] * tx + P[q + 2] * tz) / tl, w = flat ? P[q + 2] : P[q + 1]; if (u < f.u0) f.u0 = u; if (u > f.u1) f.u1 = u; if (w < f.v0) f.v0 = w; if (w > f.v1) f.v1 = w; }
    }
  });
  const moves = [];
  for (const L of by.values()) {
    if (L.length < 2) continue; for (const f of L) { f.k = Math.round(f.d / 2e-5); f.to = f.d; }
    L.sort((a, b) => a.k - b.k || b.s - a.s || a.id - b.id); // 奥から手前へ。同じ位置なら、大きい面を土台にする
    for (let i = 1; i < L.length; i++) {
      const f = L[i];
      for (let j = i - 1; j >= 0 && f.d - L[j].d < NEAR; j--) {
        const g = L[j]; if (g.to + GAP_OUT <= f.to || g.u0 > f.u1 - 0.002 || g.u1 < f.u0 + 0.002 || g.v0 > f.v1 - 0.002 || g.v1 < f.v0 + 0.002 || g.id === f.id || (g.m === f.m && !f.m.map) || (g.m.transparent && f.m.transparent)) continue;
        const need = g.to + (f.out || g.out ? GAP_OUT : GAP_IN); if (need > f.to) f.to = need;
      }
      if (f.to > f.d + 1e-6) moves.push(f);
    }
  }
  // 動かす頂点は、全部の面について先に決めておく(角は2方向へ動く)
  for (const f of moves) { const P = list[f.id][0].attributes.position.array; f.v = []; for (let i = 0; i < P.length; i += 3) if (Math.abs(f.x * P[i] + f.y * P[i + 1] + f.z * P[i + 2] - f.d) < 5e-5) f.v.push(i); }
  for (const f of moves) { const P = list[f.id][0].attributes.position.array, k = f.to - f.d; for (const i of f.v) { P[i] += f.x * k; P[i + 1] += f.y * k; P[i + 2] += f.z * k; } }
  return moves.length;
}
