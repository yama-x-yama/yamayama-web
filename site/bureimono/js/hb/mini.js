// 本番モードのミニゲーム：選択肢でえらんだ動きを、自分の指でやる。光る線をなぞる（trace）と、行ったり来たり（saw）。
// 物は engine.js の grip で動かすので、判定も音も、いつもの机の動きと同じ道を通る。「まかせる」で、かわりにやってくれる
// 試験では E.auto（'ok' | 'bad'）で、勝手に進む
import { E } from './engine.js';
import { THREE } from '../toon.js';

const lerp = (a, b, k) => a + (b - a) * k, V = THREE.Vector3, v = new V(), DT = 0.016;
/** 画面の場所。線が、画面の外に出ないようにする */
const pt = p => { const q = E.px(v.set(...p)); return [Math.max(38, Math.min(innerWidth - 38, q[0])), Math.max(120, Math.min(innerHeight - 76, q[1]))]; };
const mouth = () => E.seen(0, -0.17, 0.3), T = s => `<span class="hb-t" data-t="${s}">${s}</span>`;
let open = 0;

/** 重ね絵と指。fn(state) を毎コマ呼ぶ。state = { x, y, down, auto } */
async function stage(html, o, fn) {
  const UI = E.X.UI, box = UI.miniLayer?.(); if (!box) return; const st = { x: 0, y: 0, down: false, auto: E.auto ?? null, idle: 0, t: 0 }, key = ++open; box.innerHTML = `${html}<div class="tp">${T(o.title)}<p>${o.hint}</p></div><button class="skip">まかせる</button>`; box.hidden = false; box.className = 'hb-mini'; UI.playing(true);
  const at = e => { st.x = e.clientX; st.y = e.clientY; };
  // さわっているのに進まない時（線からずれた所をなぞっている、指の上げ下げを取りこぼした、など）も、止まったままにしない：5秒で「ここから」、14秒で、かわりに進める
  let seen = -1; const stuck = dt => { if (st.at !== seen) { seen = st.at; st.idle = 0; } else st.idle += dt; box.classList.toggle('lost', st.idle > 5 && !st.auto); if (st.idle > 14) st.auto ??= 'ok'; };
  box.onpointerdown = e => { if (e.target.closest?.('.skip')) return; e.preventDefault?.(); at(e); st.down = true; try { box.setPointerCapture(e.pointerId); } catch { /* なくてもよい */ } }; box.onpointermove = e => { if (st.down) at(e); }; box.onpointerup = box.onpointercancel = () => { st.down = false; };
  box.querySelector('.skip').onclick = () => { st.auto = 'ok'; };
  try { let done = false, last = performance.now(); await E.until(() => { const n = performance.now(), dt = Math.min(0.06, Math.max(DT, (n - last) / 1000)); last = n; st.t += dt; stuck(dt); box.classList.toggle('idle', !st.down); done = fn(st, dt, box); return done; }, 90); } finally { if (key === open) { box.hidden = true; box.innerHTML = ''; UI.playing(false); } }
}

/**
 * 返り値 { ok, hot 速すぎた秒, rush 動かした時間のうち 速すぎた割合, off 線から外れた秒, at どこまで（0〜1）, goal 止める所 }。失敗した時に何が起きるかは、hands.js
 * 光る線をなぞる。o = { id 動かす物, keys:[{ p:[x,y,z], self:0〜1, up }], title, hint, hot(ふつうの速さの何倍で赤くなるか), end(finish に渡す物), hold(終わりで止める秒), limit(px/秒), onHot() }
 */
export async function trace(o) {
  const R = { ok: false, hot: 0, off: 0, at: 0, t: 0.01, get rush() { return this.hot / this.t; } }, K = o.keys, M = mouth(), N = 14, W = [];
  for (let i = 1; i < K.length; i++) for (let j = i === 1 ? 0 : 1; j <= N; j++) { const e = j / N, a = K[i - 1], b = K[i], s = lerp(a.self ?? 0, b.self ?? 0, e), p = a.p.map((q, n) => lerp(q, b.p[n], e)); if (b.arc) p[1] += Math.sin(e * Math.PI) * b.arc; W.push({ p, self: s, up: !!b.up, q: pt(p.map((q, n) => lerp(q, M[n], s))) }); }
  const L = [0]; for (let i = 1; i < W.length; i++) L.push(L[i - 1] + Math.max(0.5, Math.hypot(W[i].q[0] - W[i - 1].q[0], W[i].q[1] - W[i - 1].q[1]))); const all = L.at(-1);
  const goal = o.stop ? L[Math.min(L.length - 1, N * o.stop)] : all; /* stop＝何番目の key の所で止めるか。線は、その先まで続く */ const g = E.grip(o.id, K[0].p); if (!g) return R; const d = W.map((w, i) => `${i ? 'L' : 'M'}${w.q[0].toFixed(1)} ${w.q[1].toFixed(1)}`).join(''), Z = o.stop ? W[Math.min(W.length - 1, N * o.stop)].q : W.at(-1).q, limit = o.limit ?? 620; let k = 0, spd = 0, stay = 0;
  const where = k => { let i = 1; while (i < L.length - 1 && L[i] < k) i++; const e = (k - L[i - 1]) / (L[i] - L[i - 1]), a = W[i - 1], b = W[i]; return { p: a.p.map((q, n) => lerp(q, b.p[n], e)), self: lerp(a.self, b.self, e), up: b.up, q: [lerp(a.q[0], b.q[0], e), lerp(a.q[1], b.q[1], e)] }; };
  /** 指にいちばん近い所。少し先までしか見ない（とばせない） */
  const near = (x, y) => { let b = k, bd = 1e9; const lim = Math.min(all, k + 90); for (let s = k; ; s = Math.min(lim, s + 5)) { /* 5px おきと、いちばん先。先を入れないと、長さのはんぱで終わりに届かず、固まる */ const q = where(s).q, e = Math.hypot(q[0] - x, q[1] - y); if (e < bd - 0.01) { bd = e; b = s; } if (s >= lim) break; } return [b, bd]; };
  /** 進む向きの矢じり */
  const arrows = () => [0.2, 0.45, 0.68].map(f => { const a = where(all * f).q, b = where(all * f + 6).q, r = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; return `<path class="ar" transform="translate(${a[0].toFixed(1)} ${a[1].toFixed(1)}) rotate(${r.toFixed(0)})" d="M-6 -9L6 0L-6 9"/>`; }).join('');
  await stage(`<svg><path class="bk" d="${d}"/><path class="ln" d="${d}"/><path class="on" d="${d}" stroke-dasharray="0 ${all + 50}"/><path class="gd" d="${d}"/>${arrows()}<circle class="end" cx="${Z[0]}" cy="${Z[1]}" r="21"/><circle class="kn" r="19"/></svg>`, o, (st, dt, box) => {
    if (!g.on) return true; let to = k; if (st.auto) to = Math.min(st.auto === 'bad' ? all : goal, k + (st.auto === 'bad' ? limit * 2.1 : limit * 0.62) * dt); else if (st.down) { const [b, e] = near(st.x, st.y); if (e < 85) { to = b; st.lost = 0; } else if (k > all * 0.15) { st.lost = (st.lost ?? 0) + dt; if (st.lost > 0.12) R.off += dt; } }
    st.at = Math.round(to / 3); const s = Math.max(0, to - k) / dt; spd += (s - spd) * Math.min(1, dt * 14); const hot = spd > limit && k > all * (o.from ?? 0); if (s > 5) R.t += dt; if (hot) R.hot += dt; k = to; const w = where(k);
    g.set({ p: w.p, self: w.self, up: w.up, x: w.q[0], y: w.q[1] }); box.classList.toggle('hot', hot); const c = box.querySelector('.kn'), on = box.querySelector('.on'); c?.setAttribute('cx', w.q[0]); c?.setAttribute('cy', w.q[1]); on?.setAttribute('stroke-dasharray', `${k} ${all + 50}`);
    R.at = k / all; R.goal = goal / all; if (o.stop) { if ((!st.down && !st.auto || s < 30) && k > all * 0.2) stay += dt; else stay = 0; if (stay > (o.hold ?? 0.6)) { R.ok = true; return true; } return false; }
    if (k >= all - 4) { stay += dt; if (stay > (o.hold ?? 0.12)) { R.ok = true; return true; } } return false;
  });
  if (g.on) await g.end(o.end ?? {}); return R;
}

/** 行ったり来たりで切る。o = { id, a:[x,y,z], b:[x,y,z], n 往復の数, title, hint, done() 切れたか, after(g) 切れたあと, limit(px/秒) }。返り値 { hot } */
export async function saw(o) {
  const g = E.grip(o.id, o.a), R = { ok: false, hot: 0, t: 0.01, get rush() { return this.hot / this.t; } }; if (!g) return R; const A = pt(o.a), B = pt(o.b), limit = o.limit ?? 900, mid = [Math.min(innerWidth - 58, (A[0] + B[0]) / 2 + 128), (A[1] + B[1]) / 2], /* 切る所を、かくさない */ top = mid[1] - 78, bot = mid[1] + 78; let y0 = null, gy = mid[1], spd = 0;
  await stage(`<svg><path class="bk" d="M${mid[0]} ${top}V${bot}"/><path class="ln" d="M${mid[0]} ${top}V${bot}"/><path class="gd" d="M${mid[0]} ${top}V${bot}"/><path class="gd" d="M${mid[0] - 13} ${top + 13}L${mid[0]} ${top - 4}L${mid[0] + 13} ${top + 13}M${mid[0] - 13} ${bot - 13}L${mid[0]} ${bot + 4}L${mid[0] + 13} ${bot - 13}" style="stroke-dasharray:none;animation:none"/><circle class="kn" cx="${mid[0]}" r="21"/></svg><div class="bar"><i></i></div>`, o, (st, dt, box) => {
    if (!g.on) return true; let y = gy; if (st.auto) y = mid[1] + Math.sin(st.t * (st.auto === 'bad' ? 30 : 9)) * 60; else if (st.down) { y0 ??= st.y - gy; y = Math.max(top, Math.min(bot, st.y - y0)); } else y0 = null;
    spd += (Math.abs(y - gy) / dt - spd) * Math.min(1, dt * 12); const hot = spd > limit; st.at = Math.round(y / 4) + ':' + Math.round((o.amount?.() ?? 0) * 50); if (spd > 20) R.t += dt; if (hot) { R.hot += dt; if (R.hot > 0.25 && !R.told) { R.told = true; o.onHot?.(); } } gy = y; const k = (y - top) / (bot - top);
    g.set({ p: o.a.map((q, n) => lerp(q, o.b[n], k)), x: mid[0], y }); box.classList.toggle('hot', hot); box.querySelector('.kn')?.setAttribute('cy', y); const i = box.querySelector('.bar i'); if (i) i.style.width = `${Math.min(100, (o.amount?.() ?? 0) * 100)}%`;
    if (o.done()) { R.ok = true; return true; } return false;
  });
  if (g.on) { await o.after?.(g, R); if (g.on) await g.end({ self: false }); } return R;
}
