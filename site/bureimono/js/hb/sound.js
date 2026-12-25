// 本番モードの音。音声ファイルは使わず、波形を JS で計算して AudioBuffer にし、それを鳴らす。
//   snd.unlock()                     最初のタップの中で呼ぶ（ここで初めて AudioContext を作る）
//   snd.play('forkPut', {volume: 1, pan: 0, delay: 0})  → { stop() } を返す（着信を途中で止める時など）
//   snd.stop('phoneRing')            その名前の音を全部止める
//   snd.ambience('home' | 'street' | 'foyer' | 'hall' | null)
//   snd.piano('on' | 'off', 0〜1)    true / false でもよい。音量を省くと 1
//   snd.chatter(0〜1)                0 で店がしんとなる（話し声と食器が止まり、ピアノも手が止まる。暖炉だけ残る）
//   snd.stopAll()                    全部止めて、はじめの状態に戻す
//   ambience / piano / chatter は unlock の前に呼んでもよい。消音は audio.muted に従う。
// 波形は、画面を止めないように小分け（CHUNK）で作る。まだできていない長い音を play すると、できしだい（0.45秒まで）鳴る。

import { audio } from '../audio.js';

const TAU = Math.PI * 2;
const CHUNK = 4096;       // 波形づくりの1きざみ（サンプル）。長い波形も、この単位で中断できる
const TICK = 80;          // ms。予約を進める間隔
const LOOKAHEAD = 0.6;    // 秒。3D の処理落ちに備えて先まで予約する
const MAX_VOICES = 14;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const num = (x, d) => (Number.isFinite(x) ? x : d);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// ================================================================ 波形をつくる道具（ブラウザなしで動く）

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h; };

// 0〜1 の u で、点の間を等比でつなぐ
function curve(f) {
  if (typeof f === 'function') return f;
  if (!Array.isArray(f)) return null;
  const n = f.length - 1;
  return (u) => { const p = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(p)); return f[i] * Math.pow(f[i + 1] / f[i], p - i); };
}
const hump = (u) => Math.sin(Math.PI * clamp(u, 0, 1));          // 山なり
const puff = (u) => Math.min(1, u * 5) * Math.pow(1 - u, 1.4);   // すっと出て、ゆっくり消える
const drop = (a, k) => (u) => Math.min(1, u * a) * Math.exp(-k * u) * (1 - u); // ぽん、と出てすぐ消える（最後は必ず 0）

// 部品（mode・nz・osc・voice）は、呼んだ時には予定を積むだけ。yield* k.flush() で、少しずつ計算する
function kit(sr, seconds, seed) {
  const N = Math.ceil(sr * seconds), x = new Float32Array(N), R = seeded(seed), plan = [];
  const put = (n, run) => { for (let i = 0; i < n; i += CHUNK) plan.push([run, i, Math.min(n, i + CHUNK)]); };
  function* flush() { for (const [run, a, b] of plan) { run(a, b); yield; } plan.length = 0; }
  const r = (a, b) => a + R() * (b - a);

  // 減っていくサイン波1本。物をたたいた音はこれを重ねて作る。d は 60dB 消えるまでの秒
  function mode(t, f, vol, d, a = 0.0007) {
    if (f > sr * 0.45) return;
    const i0 = Math.floor(t * sr), n = Math.min(N - i0, Math.floor(d * sr)), att = Math.max(1, a * sr);
    const w = TAU * f / sr, c = Math.cos(w), s = Math.sin(w), dec = Math.pow(0.001, 1 / (d * sr));
    let re0 = 1, im0 = 0, g0 = vol;
    put(n, (from, to) => {
      let re = re0, im = im0, g = g0;
      for (let i = from; i < to; i++) {
        x[i0 + i] += im * g * (i < att ? i / att : 1);
        const q = re * c - im * s; im = re * s + im * c; re = q; g *= dec;
      }
      re0 = re; im0 = im; g0 = g;
    });
  }
  // ratios = [[倍率, 強さ, 長さの倍率], ...]。少しずらした2本で、うなりを出す
  function strike(t, f, vol, d, ratios, { beat = 0, a } = {}) {
    for (const [m, v = 1, dd = 1] of ratios) {
      mode(t, f * m * r(0.997, 1.003), vol * v, d * dd, a);
      if (beat) mode(t, f * m * (1 + beat * r(0.6, 1.4)), vol * v * 0.7, d * dd * 0.9, a);
    }
  }
  // ろ過したざらざら音。amp を省くと a で立ち上がって消える
  function nz(t, dur, { f = 1000, q = 0.8, type = 'bp', vol = 1, a = 0.002, amp } = {}) {
    const i0 = Math.floor(t * sr), n = Math.min(N - i0, Math.floor(dur * sr)), fc = curve(f);
    const k = 1 / q, att = Math.max(1, a * sr);
    let lp = 0, bp = 0, a1 = 0, g = 0;
    put(n, (from, to) => {
      for (let i = from; i < to; i++) {
        const u = i / n;
        if (!(i & 15) && (fc || !i)) { g = Math.tan(Math.PI * Math.min(fc ? fc(u) : f, sr * 0.45) / sr); a1 = 1 / (1 + g * (g + k)); }
        const v0 = R() * 2 - 1, v3 = v0 - lp, v1 = a1 * bp + a1 * g * v3, v2 = lp + g * v1;
        bp = 2 * v1 - bp; lp = 2 * v2 - lp;
        const y = type === 'lp' ? v2 : type === 'hp' ? v0 - k * v1 - v2 : v1 * k;
        x[i0 + i] += y * vol * (amp ? amp(u) : (i < att ? i / att : Math.exp(-6.2 * (i - att) / n)));
      }
    });
  }
  function osc(t, dur, { f = 440, vol = 1, amp = puff, wave = 'sine', jit = 0 } = {}) {
    const i0 = Math.floor(t * sr), n = Math.min(N - i0, Math.floor(dur * sr)), fc = curve(f);
    let ph = 0, w = 1;
    put(n, (from, to) => {
      for (let i = from; i < to; i++) {
        const u = i / n;
        if (!(i & 63)) w = 1 + jit * (R() * 2 - 1);
        ph += (fc ? fc(u) : f) * w / sr; ph -= Math.floor(ph);
        const s = Math.sin(TAU * ph);
        const y = wave === 'sine' ? s : wave === 'saw' ? s + Math.sin(2 * TAU * ph) / 2 + Math.sin(3 * TAU * ph) / 3 + Math.sin(4 * TAU * ph) / 4 + Math.sin(5 * TAU * ph) / 5
          : Math.tanh(s * 3);
        x[i0 + i] += y * vol * amp(u);
      }
    });
  }
  // 泡ひとつ。音の高さが上がりながら消える
  const bubble = (t, f, vol, d = 0.05) => osc(t, d, { f: [f, f * 1.12, f * 1.7], vol, amp: drop(12, 3.8) });
  // こすれて、ひっかかっては、すべる音（いす・戸・ファスナー）
  function scrape(t, dur, { rate, res, vol = 1, amp = hump, jit = 0.25, d = 0.03 }) {
    const rc = curve(rate) || (() => rate);
    for (let p = 0; p < dur; p += (1 + r(-jit, jit)) / rc(p / dur)) {
      const g = vol * amp(p / dur) * r(0.6, 1);
      for (const [f, v] of res) mode(t + p, f * r(0.97, 1.03), g * v, d * r(0.7, 1.3), 0.0004);
    }
  }
  // 小さなパチパチ
  function crackle(t, dur, n, { f = [1500, 5000], vol = 1, amp = () => 1, d = 0.008 } = {}) {
    for (let i = 0; i < n; i++) {
      const u = R();
      const g = vol * amp(u) * Math.pow(R(), 2.2);
      mode(t + u * dur, r(f[0], f[1]), g, d * r(0.5, 2), 0.0002);
      nz(t + u * dur, 0.006, { f: r(f[0], f[1]), q: 1, vol: g * 1.5, a: 0.0003 });
    }
  }
  // 声。syl = [[長さ, 高さHz, 母音, 強さ], ...]。breath が 1 ならひそひそ声。はみ出した分は頭へ回す（くり返し用）
  function voice(t, syl, { vol = 1, breath = 0.08, size = 1, wrap = false } = {}) {
    let base = Math.floor(t * sr), ph = 0, pitch = syl[0][1], env = 0;
    const F = VOWELS[syl[0][2]].map((f) => f * size), st = [0, 0, 0, 0, 0, 0], co = [0, 0, 0, 0, 0, 0], Q = [5, 9, 10], W = [1, 0.55, 0.2];
    const slew = 1 - Math.exp(-64 / (sr * 0.022)), fast = 1 - Math.exp(-1 / (sr * 0.012));
    for (const [len, f0, v, g] of syl) {
      const n = Math.floor(len * sr), to = VOWELS[v], aim = f0 * r(0.98, 1.02), i0 = base; base += n;
      put(n, (from, end) => { for (let j = from; j < end; j++) {
        const i = i0 + j;
        if (!(j & 63)) {
          pitch += (aim - pitch) * slew * 0.7;
          for (let m = 0; m < 3; m++) {
            F[m] += (to[m] * size - F[m]) * slew;
            co[m * 2] = Math.tan(Math.PI * F[m] / sr); co[m * 2 + 1] = 1 / (1 + co[m * 2] * (co[m * 2] + 1 / Q[m]));
          }
        }
        const u = j / n;
        env += ((u < 0.16 || u > 0.93 ? 0.15 : 1) * g - env) * fast;
        ph += pitch / sr; if (ph > 1) ph -= 1;
        const src = (1 - breath) * (ph < 0.6 ? 3 * ph * ph / 0.36 - 2 * ph * ph * ph / 0.216 : Math.max(0, 1 - ((ph - 0.6) / 0.16) ** 2)) * 1.6 + breath * (R() * 2 - 1);
        let y = 0;
        for (let m = 0; m < 3; m++) {
          const G = co[m * 2], A = co[m * 2 + 1], v3 = src - st[m * 2 + 1], v1 = A * (st[m * 2] + G * v3), v2 = st[m * 2 + 1] + G * v1;
          st[m * 2] = 2 * v1 - st[m * 2]; st[m * 2 + 1] = 2 * v2 - st[m * 2 + 1];
          y += v1 / Q[m] * W[m] * 2;
        }
        const at = wrap ? i % N : i;
        if (at < N) x[at] += y * env * vol;
      } });
    }
  }
  return { x, N, sr, R, r, flush, mode, strike, nz, osc, bubble, scrape, crackle, voice };
}

const VOWELS = { a: [760, 1250, 2600], i: [310, 2250, 3000], u: [350, 1250, 2350], e: [500, 1850, 2550], o: [480, 850, 2500], n: [280, 1000, 2200] };

// 店のひびき。遅れをたがいに混ぜる4本。モノラル → 左右
function* reverb(x, sr, { t60 = 1.5, mix = 0.3, damp = 0.35 }) {
  const N = x.length, L = new Float32Array(N), Rr = new Float32Array(N);
  const len = [0.0297, 0.0371, 0.0437, 0.0533].map((s) => Math.floor(s * sr)), line = len.map((n) => new Float32Array(n));
  const g = len.map((n) => Math.pow(10, -3 * n / sr / t60)), lp = [0, 0, 0, 0], p = [0, 0, 0, 0], o = [0, 0, 0, 0];
  const ap = new Float32Array(Math.floor(0.0113 * sr)); let ai = 0;
  const run = (from, to) => { for (let i = from; i < to; i++) {
    const z = ap[ai], inp = x[i] + z * -0.6; ap[ai] = inp; const d = z + inp * 0.6; if (++ai >= ap.length) ai = 0;
    for (let k = 0; k < 4; k++) { lp[k] += (line[k][p[k]] - lp[k]) * (1 - damp); o[k] = lp[k] * g[k]; }
    const sum = (o[0] + o[1] + o[2] + o[3]) / 2;
    for (let k = 0; k < 4; k++) { line[k][p[k]] = d + o[k] - sum; if (++p[k] >= len[k]) p[k] = 0; }
    L[i] = x[i] + mix * (o[0] - o[2]); Rr[i] = x[i] + mix * (o[1] - o[3]);
  } };
  for (let i = 0; i < N; i += CHUNK) { run(i, Math.min(N, i + CHUNK)); yield; }
  return [L, Rr];
}

// 直流を取り、最後を消し、いちばん大きい所を peak にそろえる
function* finish(chs, sr, peak) {
  let top = 1e-9;
  const c = 1 - TAU * 35 / sr, tail = Math.floor(sr * 0.03);
  for (const x of chs) {
    let px = 0, py = 0; const N = x.length;
    const run = (from, to) => {
      for (let i = from; i < to; i++) {
        const y = x[i] - px + c * py; px = x[i]; py = y;
        x[i] = y * Math.min(1, (N - 1 - i) / tail);
        const m = Math.abs(x[i]); if (m > top) top = m;
      }
    };
    for (let i = 0; i < N; i += CHUNK * 4) { run(i, Math.min(N, i + CHUNK * 4)); yield; }
  }
  const g = peak / top;
  for (const x of chs) { for (let i = 0; i < x.length; i++) x[i] *= g; yield; }
  return chs;
}
/** 少しずつ作る物を、最後まで一気に作る */
const drain = (it) => { let r = it.next(); while (!r.done) r = it.next(); return r.value; };

// くり返しのつなぎ目を消す（頭と、はみ出した尻を重ねる）
function seamless(x, sr, seconds) {
  const n = Math.floor(sr * seconds), f = x.length - n, y = x.slice(0, n);
  for (let i = 0; i < f; i++) { const u = i / f; y[i] = x[i] * Math.sqrt(u) + x[n + i] * Math.sqrt(1 - u); }
  return y;
}

// ================================================================ 効果音
// 名前: [秒, 音の大きさ(ピーク), 種類の数, 部屋のひびき 0〜1, 作り方, {reverb}]

const FORK = [[1, 1, 1], [2.13, 0.7, 0.8], [2.94, 0.5, 0.7], [4.37, 0.42, 0.5], [5.9, 0.25, 0.35]];
const CHINA = [[1, 1, 1], [1.72, 0.7, 0.8], [2.66, 0.55, 0.6], [3.9, 0.35, 0.45], [5.3, 0.16, 0.3]];
const CRYSTAL = [[1, 1, 1], [2.32, 0.55, 0.72], [4.25, 0.3, 0.45], [6.1, 0.12, 0.3]];
const DOME = [[1, 1, 1], [1.63, 0.8, 0.9], [2.41, 0.7, 0.8], [3.36, 0.5, 0.6], [4.72, 0.35, 0.45], [6.3, 0.2, 0.3]];

const SFX = {
  stepWood: [0.3, 0.2, 4, 0.5, (k) => {
    const p = k.r(0.92, 1.1);
    for (const [t, g] of [[0.002, 1], [k.r(0.075, 0.1), 0.42]]) {
      k.strike(t, 172 * p * (g < 1 ? 1.35 : 1), g, 0.13, [[1, 1], [1.9, 0.7, 0.7], [3.3, 0.45, 0.5], [5.6, 0.2, 0.3]]);
      k.nz(t, 0.07, { type: 'lp', f: [1500, 300], vol: g * 0.9, a: 0.001 });
      k.nz(t, 0.012, { f: 2600 * p, q: 1, vol: g * 0.6, a: 0.0005 });
    }
  }],
  stepCarpet: [0.32, 0.12, 4, 0.1, (k) => {
    k.nz(0, 0.16, { type: 'lp', f: [520, 160], vol: 1, a: 0.007 });
    k.osc(0, 0.09, { f: [150, 85], vol: 0.5 });
    k.nz(k.r(0.05, 0.08), 0.18, { f: [1300, 2100], q: 0.7, vol: 0.13, amp: hump });
    k.nz(k.r(0.09, 0.12), 0.1, { type: 'lp', f: [420, 200], vol: 0.45, a: 0.008 });
  }],
  stepStone: [0.28, 0.2, 4, 0.35, (k) => {
    const p = k.r(0.93, 1.08);
    for (const [t, g] of [[0.002, 1], [k.r(0.08, 0.1), 0.35]]) {
      k.strike(t, 540 * p, g * 0.8, 0.05, [[1, 1], [1.87, 0.8, 0.8], [3.4, 0.5, 0.6]]);
      k.nz(t, 0.022, { f: 2900 * p, q: 0.9, vol: g, a: 0.0005 });
      k.nz(t, 0.06, { type: 'lp', f: [700, 200], vol: g * 0.9 });
    }
    k.crackle(0.015, 0.11, 12, { vol: 0.25, f: [2500, 6000], d: 0.004 });
  }],
  doorHeavy: [1.75, 0.25, 1, 0.7, (k) => {
    k.strike(0.01, 420, 0.7, 0.12, [[1, 1], [2.3, 0.8, 0.8], [4.6, 0.5, 0.6]]);
    k.strike(0.075, 310, 0.8, 0.14, [[1, 1], [2.6, 0.7, 0.8], [5.1, 0.35, 0.5]]);
    k.scrape(0.2, 0.75, { rate: [26, 48, 74, 58], vol: 0.3, jit: 0.12, d: 0.05, res: [[290, 1], [615, 0.8], [1130, 0.5], [1890, 0.2]] });
    k.nz(0.15, 1.1, { f: [240, 520, 260], q: 0.6, vol: 0.5, amp: hump });
    k.osc(1.27, 0.26, { f: [135, 72], vol: 1.1 });
    k.nz(1.27, 0.24, { type: 'lp', f: [850, 140], vol: 1.2, a: 0.003 });
    k.strike(1.275, 205, 0.6, 0.2, [[1, 1], [1.8, 0.6], [2.9, 0.4]]);
  }],
  doorBell: [2, 0.17, 2, 0.5, (k) => {
    let t = 0.005;
    [1, 0.55, 0.75, 0.4, 0.45, 0.22, 0.16].forEach((g, i) => {
      k.strike(t, i % 2 ? 2790 : 2349, g, 1.1, [[1, 1, 1], [1.505, 0.4, 0.8], [2.71, 0.42, 0.5], [4.2, 0.2, 0.3]], { beat: 0.0022 });
      k.nz(t, 0.008, { f: 6000, q: 1, vol: g * 0.35, a: 0.0004 });
      t += k.r(0.085, 0.13) * (1 + i * 0.12);
    });
  }],
  curtain: [0.85, 0.15, 2, 0.2, (k) => {
    for (let i = 0; i < 15; i++) {
      const u = i / 15, t = 0.03 + 0.62 * Math.pow(u, 0.85) + k.r(0, 0.012);
      k.strike(t, k.r(2500, 3500), 0.2 + 0.4 * hump(u), 0.05, [[1, 1], [1.67, 0.7], [2.4, 0.4]]);
    }
    k.nz(0, 0.8, { f: [900, 2300, 1500], q: 0.6, vol: 1.1, amp: (u) => hump(u) * (0.75 + 0.25 * Math.sin(u * 60)) });
    k.nz(0.55, 0.28, { type: 'lp', f: [900, 250], vol: 0.6, amp: hump });
  }],
  chairPull: [0.75, 0.2, 3, 0.35, (k) => {
    const p = k.r(0.93, 1.07);
    k.scrape(0.01, 0.45, { rate: [44, 72, 92, 60], vol: 0.5, jit: 0.3, d: 0.035, res: [[225 * p, 1], [470 * p, 0.8], [1010 * p, 0.45], [1720 * p, 0.2]] });
    k.nz(0.01, 0.46, { f: [600, 1100, 700], q: 0.7, vol: 0.9, amp: hump });
    k.strike(0.52, 215 * p, 0.7, 0.11, [[1, 1], [2.1, 0.6], [3.7, 0.3]]);
    k.nz(0.52, 0.07, { type: 'lp', f: [900, 200], vol: 0.6 });
  }],
  cloth: [0.5, 0.13, 3, 0.1, (k) => {
    k.nz(0, 0.2, { f: [700, 2300, 1300], q: 0.6, vol: 0.8, amp: hump });
    k.nz(0.13, 0.12, { type: 'lp', f: [2600, 500], vol: 1.1, a: 0.004 });
    k.nz(0.17, 0.32, { f: [2400, 1300], q: 0.6, vol: 0.4, amp: puff });
  }],
  clothPut: [0.35, 0.1, 2, 0.1, (k) => {
    k.nz(0, 0.18, { type: 'lp', f: [1100, 260], vol: 1, a: 0.012 });
    k.nz(0.08, 0.24, { f: [1900, 1200], q: 0.6, vol: 0.3, amp: hump });
  }],
  forkPick: [0.45, 0.12, 3, 0.35, (k) => {
    k.nz(0, 0.06, { f: 4200, q: 0.8, vol: 0.25, amp: hump });
    k.strike(0.035, k.r(1800, 2050), 0.8, 0.34, FORK, { beat: 0.004 });
    k.strike(0.075, k.r(1950, 2200), 0.25, 0.2, FORK);
  }],
  forkPut: [0.55, 0.17, 3, 0.4, (k) => {
    const f = k.r(1540, 1760);
    k.strike(0.002, f, 0.8, 0.3, FORK, { beat: 0.003 });
    k.strike(0.002, 930, 0.6, 0.18, CHINA);
    k.strike(k.r(0.045, 0.06), f * 1.09, 0.45, 0.3, FORK, { beat: 0.003 });
    k.strike(k.r(0.085, 0.1), f, 0.2, 0.2, FORK);
    k.nz(0.002, 0.01, { f: 4500, q: 0.8, vol: 0.5, a: 0.0004 });
  }],
  knifeCut: [0.85, 0.13, 4, 0.2, (k) => {
    let t = 0.01;
    for (let i = 0; i < 4; i++) {
      const d = k.r(0.12, 0.16), up = i % 2;
      k.nz(t, d, { f: up ? [2700, 3500] : [3300, 2500], q: 1.1, vol: 0.5, amp: (u) => hump(u) * (0.7 + 0.3 * Math.sin(u * 95)) });
      k.nz(t, d, { type: 'lp', f: 520, vol: 0.45, amp: hump });
      k.strike(t + d * 0.6, k.r(2300, 2900), 0.05, 0.1, FORK);
      t += d + 0.025;
    }
    k.strike(t, 1020, 0.22, 0.14, CHINA); k.strike(t, 2350, 0.14, 0.18, FORK);
  }],
  plateScreech: [0.6, 0.17, 2, 0.5, (k) => {
    const f = k.r(2250, 2500), wob = (u) => f * (1 + 0.32 * Math.pow(u, 0.6) + 0.025 * Math.sin(u * 44));
    const amp = (u) => Math.min(1, u * 14) * Math.min(1, (1 - u) * 9) * (0.72 + 0.28 * Math.sin(u * 71));
    k.osc(0.01, 0.42, { f: wob, vol: 0.7, amp, jit: 0.025 });
    k.osc(0.01, 0.42, { f: (u) => wob(u) * 1.503, vol: 0.25, amp, jit: 0.03 });
    k.osc(0.01, 0.42, { f: (u) => wob(u) * 0.5, vol: 0.2, amp, jit: 0.02 });
    k.nz(0.01, 0.42, { f: 4300, q: 1, vol: 0.4, amp });
    k.strike(0.43, 1100, 0.3, 0.14, CHINA);
  }],
  plateSet: [0.45, 0.19, 3, 0.35, (k) => {
    const f = k.r(720, 840);
    k.nz(0, 0.09, { type: 'lp', f: [600, 180], vol: 1.1, a: 0.002 });
    k.strike(0.002, f, 0.75, 0.22, CHINA);
    k.strike(k.r(0.035, 0.05), f * 1.03, 0.4, 0.2, CHINA);
    k.osc(0, 0.09, { f: [190, 130], vol: 0.6 });
  }],
  plateClear: [0.85, 0.17, 3, 0.4, (k) => {
    k.strike(0.005, 830, 0.55, 0.26, CHINA);
    for (const t of [0.09, 0.15, 0.24, 0.27, 0.41]) k.strike(t + k.r(0, 0.015), k.r(1600, 2300), k.r(0.2, 0.5), 0.24, FORK, { beat: 0.003 });
    k.nz(0.06, 0.32, { f: [3000, 4200], q: 1, vol: 0.18, amp: hump });
    k.strike(0.44, 760, 0.6, 0.3, CHINA);
    k.nz(0.44, 0.06, { type: 'lp', f: [700, 200], vol: 0.5 });
  }],
  cloche: [2.3, 0.2, 1, 0.6, (k) => {
    k.strike(0.004, 1480, 0.35, 0.5, FORK);
    k.strike(0.004, 587, 0.8, 2.1, DOME, { beat: 0.0045, a: 0.004 });
    k.strike(0.02, 591, 0.35, 1.8, DOME, { beat: 0.007, a: 0.12 });
    k.nz(0.02, 0.7, { f: [500, 1500, 3200], q: 0.7, vol: 0.5, amp: hump });
    [2637, 3136, 3951, 4699].forEach((f, i) => k.strike(0.36 + i * 0.075, f, 0.13, 0.8, [[1, 1], [2.76, 0.25, 0.4]], { beat: 0.002 }));
  }],
  glassSet: [0.4, 0.13, 3, 0.3, (k) => {
    k.nz(0, 0.05, { type: 'lp', f: [900, 250], vol: 1, a: 0.001 });
    k.strike(0.002, k.r(1900, 2150), 0.4, 0.24, CRYSTAL);
    k.strike(k.r(0.03, 0.04), 2050, 0.15, 0.18, CRYSTAL);
  }],
  glassClink: [2.6, 0.24, 2, 0.8, (k) => {
    k.strike(0.003, 1975, 0.8, 2.2, CRYSTAL, { beat: 0.0018 });
    k.strike(0.003, 2349, 0.65, 1.9, CRYSTAL, { beat: 0.0026 });
    k.strike(0.055, 1975, 0.25, 1.2, CRYSTAL);
    k.nz(0.003, 0.008, { f: 7000, q: 0.8, vol: 0.8, a: 0.0003 });
  }],
  pourWine: [2.1, 0.17, 2, 0.2, (k) => {
    let t = 0.03;
    for (let i = 0; t < 1.75; i++) {                 // とくとくとく……
      const u = t / 1.75, f = 290 + 330 * u;
      k.bubble(t, f * k.r(0.94, 1.06), 1 - 0.45 * u, 0.085);
      k.bubble(t + 0.022, f * 1.9 * k.r(0.9, 1.1), 0.4, 0.05);
      t += k.r(0.115, 0.15) * (1 - 0.35 * u);
    }
    for (let i = 0; i < 70; i++) k.bubble(k.r(0.05, 1.85), k.r(900, 2600), 0.13 * k.R(), 0.025);
    k.nz(0.02, 1.9, { f: [1300, 1900, 2500], q: 0.9, vol: 0.13, amp: (u) => Math.min(1, u * 10) * Math.min(1, (1 - u) * 6) });
  }],
  pourWater: [2, 0.16, 2, 0.2, (k) => {
    const amp = (u) => Math.min(1, u * 8) * Math.min(1, (1 - u) * 6);
    k.nz(0, 1.85, { f: [1500, 2300, 3400], q: 1.2, vol: 0.45, amp });
    k.nz(0, 1.85, { f: [520, 760, 1250], q: 4, vol: 0.7, amp });
    for (let i = 0; i < 130; i++) { const t = k.r(0.03, 1.75); k.bubble(t, k.r(600, 1500) * (1 + t * 0.5), 0.45 * k.R(), 0.03); }
    for (const t of [1.82, 1.9]) k.bubble(t, 1500, 0.3, 0.05);
  }],
  sipQuiet: [0.5, 0.08, 2, 0, (k) => {
    k.nz(0, 0.2, { f: [1900, 2700], q: 1.4, vol: 0.35, amp: hump });
    k.osc(0.28, 0.07, { f: [270, 150], vol: 0.24 }); k.osc(0.34, 0.08, { f: [170, 330], vol: 0.2 });
  }],
  slurp: [1.75, 0.34, 2, 0.6, (k) => {
    const N = 1.32, flap = [];                        // くちびるが不ぞろいにふるえる「ズズズズズッ」
    for (let t = 0; t < N; t += 1 / (k.r(19, 27) + 12 * t)) flap.push(t);
    flap.forEach((t, i) => {
      const u = t / N, g = (0.45 + 0.55 * u) * k.r(0.7, 1), len = ((flap[i + 1] || N) - t) * 1.15;
      k.nz(t, len, { f: [(620 + 900 * u) * k.r(0.85, 1.15), (900 + 1200 * u)], q: 2.2, vol: g * 1.5, a: 0.003 });
      k.nz(t, len, { f: 3300, q: 1, vol: g * 0.35, a: 0.002 });
      k.osc(t, len, { f: [150 + 60 * u, 105 + 50 * u], wave: 'sq', vol: g * 0.33 });
      if (k.R() < 0.6) k.bubble(t + k.r(0, 0.02), k.r(420, 1100), g * 0.5, 0.04);
    });
    k.nz(N - 0.05, 0.13, { f: [1500, 4200], q: 1.6, vol: 1.1, amp: (u) => u * u * (1 - u) * 6 });
    k.osc(N + 0.075, 0.09, { f: [340, 780], vol: 1.1, amp: drop(15, 3) });   // すぽっ
  }],
  blow: [1.35, 0.14, 2, 0, (k) => {
    for (const [t, d, g] of [[0, 0.5, 0.85], [0.68, 0.62, 1]]) {
      k.nz(t, d, { f: [700, 1250, 900], q: 0.8, vol: g, amp: (u) => Math.min(1, u * 5) * Math.pow(1 - u, 0.7) });
      k.nz(t, d, { f: [2600, 3600, 3000], q: 0.7, vol: g * 0.22, amp: hump });
    }
  }],
  breadTear: [0.65, 0.16, 3, 0.1, (k) => {
    k.crackle(0.005, 0.2, 40, { vol: 1, f: [900, 4200], amp: (u) => 1 - u * 0.6, d: 0.01 });
    k.nz(0.06, 0.45, { f: [900, 1700, 1100], q: 0.8, vol: 0.32, amp: (u) => hump(u) * (0.6 + 0.4 * Math.abs(Math.sin(u * 46))) });
    k.crackle(0.18, 0.36, 26, { vol: 0.45, f: [700, 2600], amp: (u) => 1 - u, d: 0.012 });
  }],
  butterSpread: [0.8, 0.1, 2, 0, (k) => {
    for (const t of [0.01, 0.38]) {
      k.nz(t, 0.3, { f: [1500, 2300, 1700], q: 0.9, vol: 0.5, amp: (u) => hump(u) * (0.7 + 0.3 * Math.sin(u * 70)) });
      k.nz(t, 0.3, { type: 'lp', f: 420, vol: 0.4, amp: hump });
      k.crackle(t + 0.03, 0.22, 14, { vol: 0.5, f: [1400, 3800], d: 0.005 });
    }
  }],
  chew: [1.1, 0.11, 4, 0, (k) => {
    for (let i = 0; i < 3; i++) {
      const t = 0.01 + i * 0.35 + k.r(0, 0.03);
      k.nz(t, 0.13, { f: [380, 760, 420], q: 2.2, vol: 1, amp: hump });
      k.crackle(t + 0.02, 0.08, 8, { vol: 0.35, f: [800, 2200], d: 0.008 });
      k.nz(t + 0.15, 0.09, { f: [620, 330], q: 2.4, vol: 0.55, amp: hump });
      k.osc(t, 0.08, { f: [140, 95], vol: 0.4 });
    }
  }],
  gulp: [0.45, 0.2, 2, 0, (k) => {
    k.osc(0.005, 0.1, { f: [330, 190, 135], vol: 0.8 });
    k.osc(0.1, 0.13, { f: [150, 260, 520], vol: 1, amp: (u) => Math.min(1, u * 6) * Math.pow(1 - u, 1.1) });
    k.bubble(0.2, 620, 0.35, 0.05);
    k.nz(0.09, 0.05, { f: 900, q: 2, vol: 0.35, amp: hump });
  }],
  // からーん……と落ちて、だれも何も言わない
  forkDrop: [4.6, 0.35, 1, 0, (k) => {
    [[0.004, 1], [0.34, 0.66], [0.59, 0.5], [0.76, 0.38], [0.88, 0.3], [0.965, 0.24], [1.025, 0.19], [1.07, 0.15]].forEach(([t, g], i) => {
      k.strike(t, [1610, 1790, 1580, 1850, 1690][i % 5], g * 0.8, i === 7 ? 1.1 : 0.42, FORK, { beat: 0.0035 });
      k.strike(t, 480, g * 0.5, 0.07, [[1, 1], [2.2, 0.7], [3.9, 0.4]]);
      k.nz(t, 0.012, { f: 4200, q: 0.8, vol: g * 0.8, a: 0.0004 });
    });
    k.nz(1.09, 0.18, { f: [3600, 2600], q: 1.5, vol: 0.05, amp: puff });
  }, { t60: 4.4, mix: 0.4, damp: 0.16 }],
  spill: [1.7, 0.24, 2, 0.35, (k) => {
    k.strike(0.004, 1500, 0.6, 0.35, CRYSTAL); k.strike(0.1, 1420, 0.35, 0.3, CRYSTAL);
    k.nz(0, 0.05, { type: 'lp', f: [900, 250], vol: 0.9 });
    k.nz(0.09, 0.55, { f: [2600, 1500, 900], q: 0.7, vol: 1.1, amp: puff });
    k.nz(0.09, 0.4, { type: 'lp', f: [900, 300], vol: 0.7, amp: puff });
    for (let i = 0; i < 40; i++) k.bubble(0.12 + 0.6 * k.R() * k.R() + 0.02, k.r(500, 1700), 0.5 * k.R(), 0.04);
    for (const [t, f] of [[0.95, 1050], [1.2, 1250], [1.5, 1120]]) { k.bubble(t, f, 0.42, 0.07); k.bubble(t + 0.03, f * 1.5, 0.15, 0.04); }
  }],
  spray: [0.6, 0.15, 2, 0.05, (k) => {
    k.strike(0.004, 900, 0.35, 0.03, [[1, 1], [2.4, 0.6]]);
    k.nz(0.03, 0.42, { f: [6500, 5200, 4200], q: 0.6, vol: 1, amp: (u) => Math.min(1, u * 14) * Math.pow(1 - u, 1.6) });
    k.nz(0.03, 0.3, { f: 2100, q: 0.8, vol: 0.3, amp: puff });
    k.strike(0.4, 760, 0.18, 0.03, [[1, 1], [2.2, 0.6]]);
  }],
  brush: [0.95, 0.13, 2, 0, (k) => {
    [0, 0.17, 0.42, 0.59].forEach((t, i) => {
      k.nz(t, 0.17, { f: i % 2 ? [3800, 2500] : [2500, 4000], q: 0.8, vol: 1, amp: (u) => hump(u) * (0.75 + 0.25 * Math.sin(u * 80)) });
      k.nz(t, 0.16, { f: 850, q: 0.8, vol: 0.3, amp: hump });
    });
  }],
  hanger: [0.7, 0.15, 2, 0.2, (k) => {
    k.scrape(0.005, 0.24, { rate: 120, vol: 0.18, res: [[3100, 1], [4700, 0.6]], d: 0.02 });
    k.strike(0.25, 1290, 0.7, 0.28, FORK, { beat: 0.004 });
    k.strike(0.255, 520, 0.7, 0.07, [[1, 1], [2.3, 0.6], [4.1, 0.3]]);
    k.strike(0.37, 570, 0.35, 0.06, [[1, 1], [2.3, 0.6]]); k.strike(0.45, 545, 0.18, 0.06, [[1, 1], [2.3, 0.5]]);
  }],
  zipper: [0.55, 0.13, 2, 0, (k) => {
    k.scrape(0.005, 0.45, { rate: [85, 150, 215], vol: 0.6, jit: 0.06, d: 0.012, amp: (u) => Math.min(1, u * 8) * (0.65 + 0.35 * u), res: [[1700, 0.6], [3300, 1], [5200, 0.6]] });
    k.nz(0.005, 0.45, { f: [2300, 4300], q: 0.9, vol: 0.45, amp: (u) => Math.min(1, u * 8) });
    k.strike(0.46, 1900, 0.8, 0.05, [[1, 1], [2.1, 0.7]]);
  }],
  // よりによって、いちばん陽気な着信音
  phoneRing: [3, 0.33, 1, 0.9, (k) => {
    [[0, 79], [1, 86], [2, 83], [3, 86], [4, 81], [6, 90], [7, 88], [8, 86], [10, 74], [11, 74]].forEach(([s, m]) => {
      const f = 440 * Math.pow(2, (m - 69) / 12), t = 0.01 + s * 0.112;
      k.strike(t, f, 0.8, 0.5, [[1, 1], [3.98, 0.4, 0.3], [2, 0.22, 0.6], [9.2, 0.1, 0.12]], { beat: 0.003 });
      k.osc(t, 0.1, { f, wave: 'sq', vol: 0.22 });
    });
    [[13, 79], [14, 86], [15, 83], [16, 86], [17, 93], [19, 92], [20, 93]].forEach(([s, m]) => {
      const f = 440 * Math.pow(2, (m - 69) / 12), t = 0.01 + s * 0.112;
      k.strike(t, f, 0.8, 0.5, [[1, 1], [3.98, 0.4, 0.3], [2, 0.22, 0.6]], { beat: 0.003 });
      k.osc(t, 0.1, { f, wave: 'sq', vol: 0.22 });
    });
  }],
  phoneVibe: [1.15, 0.18, 1, 0.1, (k) => {
    for (const t of [0.01, 0.55]) {
      const amp = (u) => Math.min(1, u * 14) * Math.min(1, (1 - u) * 14);
      k.osc(t, 0.4, { f: 158, wave: 'sq', vol: 0.5, amp, jit: 0.01 });
      k.scrape(t, 0.4, { rate: 158, vol: 0.4, jit: 0.02, d: 0.012, amp, res: [[640, 1], [1330, 0.7], [2500, 0.35]] });
    }
  }],
  tapUi: [0.09, 0.12, 1, 0, (k) => {
    k.strike(0.001, 660, 1, 0.05, [[1, 1], [2.7, 0.3, 0.5]]); k.nz(0.001, 0.008, { f: 2400, vol: 0.4, a: 0.0005 });
  }],
  // 小さな木の音「こつ」
  tock: [0.16, 0.15, 3, 0.2, (k) => {
    const f = k.r(690, 780);
    k.strike(0.001, f, 1, 0.075, [[1, 1], [2.05, 0.45, 0.6], [3.7, 0.22, 0.4]]); k.strike(0.001, 330, 0.4, 0.06, [[1, 1]]);
    k.nz(0.001, 0.009, { f: 2300, q: 0.9, vol: 0.5, a: 0.0004 });
  }],
  // 紙飛行機：手をはなれる「しゅっ」と、紙がふるえながら遠ざかる音
  paper: [1.05, 0.11, 2, 0.1, (k) => {
    k.crackle(0.004, 0.09, 12, { vol: 0.4, f: [2200, 6000], d: 0.004 });
    k.nz(0.01, 0.2, { f: [1500, 4200, 2600], q: 0.8, vol: 1, amp: hump });
    const rate = k.r(60, 75);
    k.nz(0.13, 0.88, { f: [2600, 1900, 1200], q: 0.9, vol: 0.45, amp: (u) => Math.min(1, u * 6) * Math.pow(1 - u, 1.7) * (0.6 + 0.4 * Math.sin(u * rate)) });
    k.nz(0.13, 0.8, { type: 'lp', f: [700, 350], vol: 0.35, amp: puff });
  }],
  // 小さな拍手：5人ほど。そろわず始まり、ぱらぱらと終わる
  applause: [2.2, 0.16, 2, 0.45, (k) => {
    for (let p = 0; p < 5; p++) {
      const f = k.r(850, 1500), gap = k.r(0.17, 0.23), g = k.r(0.6, 1), end = k.r(1.35, 2.0);
      for (let t = k.r(0.005, 0.22); t < end; t += gap * k.r(0.9, 1.12)) {
        const v = g * k.r(0.7, 1) * (t > end - 0.5 ? 0.35 + 1.3 * (end - t) : 1);
        k.nz(t, 0.045, { f: [f * 1.25, f * 0.9], q: 1.3, vol: v, a: 0.0008 }); k.nz(t, 0.016, { f: f * 2.6, q: 0.8, vol: v * 0.5, a: 0.0004 });
      }
    }
  }],
  // 小さな呼び鈴「ちりん」
  bellSmall: [1.5, 0.12, 2, 0.5, (k) => {
    const f = k.r(3050, 3200);
    for (const [t, g] of [[0.002, 1], [k.r(0.085, 0.11), 0.5]]) {
      k.strike(t, f, g, 1.3, [[1, 1], [2.42, 0.32, 0.5], [0.5, 0.18, 0.6], [4.1, 0.12, 0.25]], { beat: 0.0016 });
      k.nz(t, 0.006, { f: 6500, q: 1, vol: g * 0.3, a: 0.0004 });
    }
  }],
  pageTurn: [0.6, 0.13, 3, 0.05, (k) => {
    k.nz(0, 0.42, { f: [1700, 3600, 2300], q: 0.7, vol: 0.8, amp: (u) => hump(u) * (0.65 + 0.35 * Math.sin(u * 31)) });
    k.crackle(0.02, 0.36, 26, { vol: 0.5, f: [2000, 6500], d: 0.004 });
    k.nz(0.38, 0.14, { type: 'lp', f: [2200, 500], vol: 0.7, a: 0.004 });
  }],
  pen: [1.15, 0.1, 2, 0, (k) => {
    let t = 0.01;
    while (t < 0.98) {
      const d = k.r(0.05, 0.15);
      k.nz(t, d, { f: [k.r(2800, 4600), k.r(2600, 5000)], q: 1.3, vol: k.r(0.5, 1), amp: hump });
      k.nz(t, 0.012, { f: 1100, q: 1.2, vol: 0.7, a: 0.0006 });
      t += d + k.r(0.015, 0.06);
    }
    k.strike(1.0, 820, 0.7, 0.04, [[1, 1], [2.3, 0.5]]);
  }],
  cork: [1.15, 0.28, 1, 0.4, (k) => {
    for (const [t, d, f] of [[0.01, 0.13, 780], [0.2, 0.11, 860], [0.37, 0.2, 930]]) {
      const amp = (u) => hump(u) * (0.6 + 0.4 * Math.sin(u * 60));
      k.osc(t, d, { f: [f, f * 1.25], wave: 'saw', vol: 0.14, amp, jit: 0.03 });
      k.nz(t, d, { f: 2400, q: 1.4, vol: 0.14, amp });
    }
    k.osc(0.62, 0.11, { f: [420, 760, 640], vol: 1.2, amp: drop(40, 4) });   // ぽんっ
    k.strike(0.62, 505, 0.6, 0.13, [[1, 1], [2.02, 0.4], [3.1, 0.2]]);
    k.nz(0.62, 0.03, { f: 1800, q: 0.8, vol: 0.9, a: 0.0006 });
    k.nz(0.66, 0.35, { f: [2600, 1800], q: 0.8, vol: 0.06, amp: puff });
  }],
  candle: [1.1, 0.13, 1, 0.05, (k) => {
    k.nz(0, 0.16, { f: [3000, 4800], q: 0.8, vol: 0.9, amp: (u) => u * (0.7 + 0.3 * Math.sin(u * 50)) });
    k.nz(0.15, 0.32, { f: [900, 2200, 700], q: 0.6, vol: 1.1, amp: puff });
    k.osc(0.16, 0.2, { f: [150, 100], vol: 0.35 });
    k.nz(0.4, 0.65, { type: 'lp', f: 480, vol: 0.2, amp: (u) => hump(u) * (0.6 + 0.4 * Math.sin(u * 41)) });
    k.crackle(0.25, 0.7, 7, { vol: 0.35 });
  }],
  heartbeat: [0.62, 0.3, 1, 0, (k) => {
    for (const [t, f, g] of [[0.005, 82, 1], [0.235, 98, 0.72]]) {      // スマホでも聞こえるよう、少し上の音も足す
      k.osc(t, 0.2, { f: [f * 1.7, f, f * 0.8], vol: g, amp: drop(14, 3) });
      k.osc(t, 0.12, { f: [f * 3.6, f * 2.4], vol: g * 0.45, amp: drop(9, 3.5) });
      k.nz(t, 0.07, { type: 'lp', f: [600, 180], vol: g * 0.35, a: 0.004 });
    }
  }],
  whisper: [1.9, 0.13, 3, 0.35, (k) => {
    for (const [t, n, size, g] of [[0.01, 7, 1.12, 1], [0.98, 5, 0.98, 0.8]]) {
      const syl = [];
      for (let i = 0; i < n; i++) syl.push([k.r(0.09, 0.15), 150, 'aiueo'[Math.floor(k.R() * 5)], k.r(0.6, 1)]);
      syl.push([0.05, 150, 'n', 0]);
      k.voice(t, syl, { vol: g, breath: 1, size });
      let p = t;                                      // ひそ、の「h」と「s」
      for (const s of syl) { if (k.R() < 0.6) k.nz(p, 0.07, { f: k.r(3200, 5600), q: 1.2, vol: 0.07 * g, amp: hump }); p += s[0]; }
    }
  }],
  shutter: [0.3, 0.17, 1, 0.1, (k) => {
    for (const [t, f, g] of [[0.002, 1700, 1], [0.03, 2300, 0.5], [0.115, 1350, 0.85], [0.135, 2600, 0.4]]) {
      k.nz(t, 0.02, { f: f * 1.7, q: 0.9, vol: g, a: 0.0005 }); k.strike(t, f, g * 0.35, 0.03, [[1, 1], [1.9, 0.6]]);
    }
    k.nz(0.035, 0.08, { f: [2600, 3400], q: 1, vol: 0.2, amp: hump });
  }],
  soupScoop: [0.65, 0.11, 3, 0.15, (k) => {
    k.nz(0, 0.25, { f: [500, 900], q: 1.6, vol: 0.35, amp: hump });
    k.strike(0.1, k.r(1350, 1500), 0.22, 0.2, FORK); k.strike(0.1, 900, 0.25, 0.14, CHINA);
    for (let i = 0; i < 5; i++) k.bubble(0.05 + i * 0.05 + k.r(0, 0.02), k.r(420, 800), k.r(0.2, 0.5), 0.05);
    k.bubble(0.42, 900, 0.55, 0.06); k.bubble(0.53, 1080, 0.25, 0.05);
  }],
  fingerWater: [1.15, 0.12, 2, 0.1, (k) => {
    for (const t of [0.01, 0.36, 0.68]) {
      k.nz(t, 0.2, { f: [700, 1500, 900], q: 1.1, vol: 0.4, amp: hump });
      for (let i = 0; i < 8; i++) k.bubble(t + k.r(0, 0.17), k.r(480, 1250), 0.8 * k.R(), 0.045);
    }
    k.bubble(0.98, 1200, 0.5, 0.06); k.bubble(1.06, 1400, 0.25, 0.05);
  }],
};
export const SND_NAMES = Object.keys(SFX);

// 1つの音を波形にする（確かめ用に外へも出す）。戻り値はチャンネルごとの Float32Array
export const renderSfx = (name, variant = 0, sr = 44100) => drain(makeSfx(name, variant, sr));
function* makeSfx(name, variant, sr) {
  const [sec, peak, , , make, verb] = SFX[name], k = kit(sr, sec, hash(name) + variant * 7919);
  make(k); yield* k.flush();
  return yield* finish(verb ? yield* reverb(k.x, sr, verb) : [k.x], sr, peak);
}

// ================================================================ 環境音の材料

// 言葉にならない話し声（くり返し用）。1人ぶんずつ計算して、画面を止めない
function* babble(sr, sec, seed, people) {
  const k = kit(sr, sec, seed);
  for (let p = 0; p < people; p++) {
    const low = p % 2, base = low ? k.r(105, 135) : k.r(180, 225), size = low ? 1 : 1.13, loud = k.r(0.55, 1), syl = [];
    let t = 0;
    while (t < sec - 2.6) {
      const n = Math.floor(k.r(4, 13)), lift = k.r(0.95, 1.18);
      for (let i = 0; i < n; i++) {
        const len = k.r(0.09, 0.19), end = i === n - 1;
        const f = base * lift * (1.12 - 0.24 * i / n) * k.r(0.94, 1.08) * (end && k.R() < 0.3 ? 1.25 : 1);
        syl.push([end ? len * 1.6 : len, f, 'aaiueeoon'[Math.floor(k.R() * 9)], k.r(0.5, 1)]); t += end ? len * 1.6 : len;
      }
      const rest = k.r(0.35, 2.1); syl.push([rest, base, 'n', 0]); t += rest;
    }
    k.voice(k.r(0, sec), syl, { vol: loud, size, wrap: true });
    yield* k.flush();
  }
  let sum = 0; for (const s of k.x) sum += s * s;
  const g = 0.1 / Math.sqrt(sum / k.N); for (let i = 0; i < k.N; i++) k.x[i] *= g;
  return [k.x];
}

const BEDS = {
  talkA: { sr: 0.5, *make(sr) { return yield* babble(sr, 13.1, 11, 5); } },
  talkB: { sr: 0.5, *make(sr) { return yield* babble(sr, 10.7, 29, 5); } },
  // 上品な笑い声（ほほほ／はっはっは）
  laughA: { sr: 0.5, *make(sr) { return yield* laugh(sr, 5, 265, 1.15, 'o', 6); } },
  laughB: { sr: 0.5, *make(sr) { return yield* laugh(sr, 6, 150, 1, 'a', 5); } },
  fire: { sr: 0.5, *make(sr) {
    const k = kit(sr, 9.6, 77);
    k.nz(0, 9.6, { type: 'lp', f: 210, vol: 0.9, amp: (u) => 0.6 + 0.25 * Math.sin(u * 37) + 0.15 * Math.sin(u * 91) });
    k.nz(0, 9.6, { f: 900, q: 0.6, vol: 0.05, amp: (u) => 0.6 + 0.4 * Math.sin(u * 53) });
    k.crackle(0, 9.3, 90, { vol: 0.8, f: [900, 5000], d: 0.012 });
    for (let i = 0; i < 6; i++) { const t = k.r(0.2, 9); k.crackle(t, 0.14, 9, { vol: 1.3, f: [700, 3500], d: 0.016 }); }
    yield* k.flush(); return yield* finish([seamless(k.x, sr, 9)], sr, 0.3);
  } },
  room: { sr: 0.25, *make(sr) {      // 部屋そのものの、ほとんど聞こえない空気の音
    const k = kit(sr, 8, 5); k.nz(0, 8, { type: 'lp', f: 260, vol: 1, amp: (u) => 0.85 + 0.15 * Math.sin(u * 25) });
    yield* k.flush(); return yield* finish([seamless(k.x, sr, 7.2)], sr, 0.2);
  } },
  town: { sr: 0.5, *make(sr) {       // 夜の町の低いうなりと、弱い風
    const k = kit(sr, 12.5, 9);
    k.nz(0, 12.5, { type: 'lp', f: 230, vol: 1, amp: (u) => 0.75 + 0.25 * Math.sin(u * 19) });
    k.nz(0, 12.5, { f: (u) => 520 + 160 * Math.sin(u * 23), q: 1.4, vol: 0.28, amp: (u) => 0.45 + 0.35 * Math.sin(u * 16 + 1) + 0.2 * Math.sin(u * 41) });
    yield* k.flush(); return yield* finish([seamless(k.x, sr, 11.5)], sr, 0.3);
  } },
  car: { sr: 0.5, *make(sr) {        // 遠くを通りすぎる車
    const k = kit(sr, 5.4, 21), g = (u) => Math.exp(-Math.pow((u - 0.48) / 0.17, 2));
    k.nz(0, 5.4, { f: (u) => 620 - 230 * Math.tanh((u - 0.5) * 7), q: 0.7, vol: 1, amp: g });
    k.nz(0, 5.4, { f: 1500, q: 0.6, vol: 0.22, amp: (u) => g(u) * g(u) });
    k.osc(0, 5.4, { f: (u) => 88 - 9 * Math.tanh((u - 0.5) * 7), wave: 'saw', vol: 0.12, amp: g });
    yield* k.flush(); return yield* finish([k.x], sr, 0.3);
  } },
  tick: { sr: 1, *make(sr) { return yield* clock(sr, 1900); } },
  tock: { sr: 1, *make(sr) { return yield* clock(sr, 1580); } },
  crow: { sr: 0.5, *make(sr) {       // 夕方のカラス。遠くで「かあ、かあ」
    const k = kit(sr, 1.5, 3);
    for (const t of [0.02, 0.62]) {
      k.voice(t, [[0.08, 480, 'a', 0.6], [0.3, 520, 'a', 1], [0.12, 420, 'a', 0.5], [0.05, 400, 'a', 0]], { breath: 0.35, size: 1.35 });
    }
    yield* k.flush(); return yield* finish(yield* reverb(k.x, sr, { t60: 1.4, mix: 0.4 }), sr, 0.3);
  } },
  tofu: { sr: 0.5, *make(sr) {       // 遠くのとうふ屋さんのラッパ「ぷ〜ぴぃ〜」
    const k = kit(sr, 3.2, 4), amp = (u) => Math.min(1, u * 9) * Math.min(1, (1 - u) * 6);
    k.osc(0.05, 0.85, { f: [455, 466, 462], wave: 'saw', vol: 0.5, amp, jit: 0.006 });
    k.osc(0.95, 1.3, { f: [505, 523, 520, 505], wave: 'saw', vol: 0.5, amp, jit: 0.008 });
    yield* k.flush(); return yield* finish(yield* reverb(k.x, sr, { t60: 1.8, mix: 0.5, damp: 0.6 }), sr, 0.25);
  } },
  hallAir: { sr: 1, *make(sr) {      // 店のひびき（Convolver 用）
    const k = kit(sr, 1.5, 61), out = [];
    for (let c = 0; c < 2; c++) {
      const y = new Float32Array(k.N); let lp = 0, e = 0;
      for (let i = Math.floor(sr * 0.012); i < k.N; i++) {
        const s = i / sr; lp += (k.R() * 2 - 1 - lp) * (0.12 + 0.5 * Math.exp(-s * 5));
        y[i] = lp * Math.exp(-s * 5.4);
        if (!(i & 4095)) yield;
      }
      for (let j = 0; j < 7; j++) y[Math.floor(sr * k.r(0.007, 0.05))] += k.r(-0.9, 0.9);
      for (const s of y) e += s * s;
      const g = 1 / Math.sqrt(e); for (let i = 0; i < k.N; i++) y[i] *= g;
      out.push(y);
    }
    return out;
  } },
};
function* clock(sr, f) {
  const k = kit(sr, 0.16, f);
  k.strike(0.002, f, 0.6, 0.045, [[1, 1], [1.62, 0.6], [2.7, 0.4]]); k.strike(0.002, 410, 0.5, 0.06, [[1, 1], [1.9, 0.5]]);
  k.nz(0.002, 0.008, { f: 4200, vol: 0.5, a: 0.0004 });
  yield* k.flush(); return yield* finish([k.x], sr, 0.3);
}
function* laugh(sr, seed, f, size, v, n) {
  const k = kit(sr, 1.7, seed), syl = [];
  for (let i = 0; i < n; i++) {
    const g = 1 - 0.11 * i;
    syl.push([0.035, f, v, 0], [0.12, f * (1.2 - 0.07 * i), v, g]);
  }
  syl.push([0.1, f * 0.8, v, 0]);
  k.voice(0.02, syl, { size, breath: 0.2 });
  yield* k.flush(); return yield* finish([k.x], sr, 0.3);
}

// ピアノの1音。弦の上の音ほど少し高くずれ、3本の弦がわずかにずれて鳴る。3半音ごとに作り、間は再生の速さで出す
function* pianoNote(sr, m) {
  const f0 = 440 * Math.pow(2, (m - 69) / 12), k = kit(sr, 3.4, m * 131), t60 = clamp(9 * Math.pow(0.5, (m - 40) / 17), 1.4, 10);
  const B = 0.00018 * Math.pow(2, (m - 45) / 11);
  for (let n = 1; n <= 14; n++) {
    const f = f0 * n * Math.sqrt(1 + B * n * n); if (f > sr * 0.42 || f > 6500) break;
    const a = Math.abs(Math.sin(Math.PI * n * 0.121)) * Math.pow(n, -0.75) * Math.exp(-f / 1500), d = t60 / (1 + 0.28 * (n - 1));
    k.mode(0.003, f, a, d * 0.45, 0.003); k.mode(0.003, f * 1.0006, a * 0.55, d, 0.004); k.mode(0.003, f * 0.9993, a * 0.4, d * 0.8, 0.004);
  }
  k.nz(0, 0.05, { type: 'lp', f: 700, vol: 0.035, a: 0.002 });
  yield* k.flush(); return yield* finish([k.x], sr, 0.3);
}

// ================================================================ ピアノの曲（このゲームのために書いた、すまし顔の3拍子）

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s) => NOTE[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12 * (Number(s.slice(-1)) + 1);
// 左手：[低音, 上にのせる音]
const CH = {
  F: ['F2', 'A3 C4 E4'], Dm: ['D3', 'A3 C4 F4'], G: ['G2', 'B3 D4 F4'], Gm: ['G2', 'Bb3 D4 F4'], Db: ['Db3', 'F3 B3 Eb4'], C: ['C3', 'G3 Bb3 E4'],
  DmC: ['C3', 'A3 D4 F4'], Bh: ['B2', 'A3 D4 F4'], E: ['E2', 'G#3 D4 E4'], Am: ['A2', 'G3 C4 E4'], DF: ['F#2', 'A3 C4 D4'],
  DbM: ['Db2', 'F3 Ab3 C4'], Gb: ['Gb2', 'Bb3 Db4 F4'], Gh: ['G2', 'Bb3 Db4 F4'], Fm: ['F2', 'Ab3 C4 Eb4'], Fo: ['F#2', 'A3 C4 Eb4'], Go: ['G#2', 'B3 D4 F4'], FA: ['A2', 'F3 C4 F4'], Bb: ['Bb2', 'F3 A3 D4'], F6: ['F2', 'A3 C4 D4'],
};
// 「和音 | 音:拍 …」を8小節。r は休み、! は短く切る
const PARTS = {
  A: ['F|A4:1.5 B4:.5 C5:1', 'F|E5:2 r:1', 'Dm|D5:1.5 C5:.5 A4:1', 'G|B4:2 r:1', 'Gm|Bb4:1.5 A4:.5 G4:1', 'Db|F4:1 Ab4:1 B4:1', 'C|Bb4:2 G4:1', 'C|E4:1 r:1 C5:1'],
  A2: ['F|A4:1.5 B4:.5 C5:1', 'F|E5:2 F5:1', 'Dm|D5:1.5 C5:.5 A4:1', 'G|B4:1 D5:1 r:1', 'Gm|Bb4:1.5 A4:.5 G4:1', 'Db|F4:1 Ab4:1 B4:1', 'C|C5:1 D5:1 E5:1', 'F6|F5:2 r:1'],
  B: ['Dm|D5:1 F5:1 A5:1', 'DmC|G#5:2 A5:1', 'Bh|F5:1.5 E5:.5 D5:1', 'E|G#4:3', 'Am|C5:1 E5:1 G5:1', 'DF|F#5:2 G5:1', 'Gm|Bb4:1.5 D5:.5 F5:1', 'C|E5:1 Db5:1 C5:1'],
  C: ['DbM|F5:3', 'DbM|Eb5:1 C5:1 Ab4:1', 'Gb|Bb4:3', 'Gb|Db5:1 F5:1 Ab5:1', 'Gh|Bb5:2 G5:1', 'C|E5:3', 'Fm|Ab4:1 C5:1 F5:1', 'C|G5:1 E5:.5 Db5:.5 Bb4:1'],
  D: ['F|F4:1! A4:1! C5:1!', 'Fo|C5:1! Eb5:1! r:1', 'Gm|G4:1! Bb4:1! D5:1!', 'Go|D5:1! F5:1! r:1', 'FA|A5:1 F5:1 C5:1', 'Bb|D5:2 Bb4:1', 'C|A4:1 G4:1 E4:1', 'F6|F4:1! r:1 F5:1!'],
  V: ['F|r:3', 'Fo|r:2 C6:1!', 'Gm|r:3', 'C|r:1 Bb4:1! E5:1!'],       // 息つぎ
};
const ORDER = ['V', 'A', 'A2', 'B', 'A2', 'C', 'D', 'V', 'A', 'B', 'C', 'A2'];

function parseBar(bar) {
  const [ch, mel] = bar.split('|'); let b = 0; const notes = [];
  for (const w of mel.split(' ')) {
    const cut = w.endsWith('!'), [n, d] = w.replace('!', '').split(':'), len = Number(d);
    if (n !== 'r') notes.push({ b, m: midi(n), len: cut ? 0.35 : len }); b += len;
  }
  return { bass: midi(CH[ch][0]), chord: CH[ch][1].split(' ').map(midi), notes };
}

// 小節をつぎつぎに出す。戻り値：{ len 秒, ev: [{t, m, len, vol}] }。同じ節でも、左手・かざり・まちがいが毎回かわる
function* waltz() {
  let round = 0, sinceSlip = 0;
  for (;;) {
    let order = ORDER;
    if (round) { order = ['V']; let last = ''; while (order.length < 10) { const p = pick(['A', 'A2', 'B', 'C', 'D', 'A2']); if (p !== last) order.push(last = p); } }
    const key = round ? pick([0, -2, 3, 1, -4]) : 0;
    for (const name of order) {
      const bars = PARTS[name].map(parseBar), left = name === 'C' ? 'roll' : name === 'D' ? 'pah' : pick(['pah', 'pah', 'pa', 'roll']);
      const color = name === 'V' ? '' : pick(['', '', 'third', 'grace', 'high']);
      for (let i = 0; i < bars.length; i++) {
        const { bass, chord, notes } = bars[i], end = i === bars.length - 1;
        const beat = (60 / 88) * (1 + 0.025 * Math.sin(i * 1.3) + rnd(-0.012, 0.012)) * (name === 'C' ? 1.1 : 1) * (end ? 1.1 : 1), ev = [];
        const add = (b, m, len, vol) => ev.push({ t: Math.max(0, b * beat + rnd(-0.008, 0.012)), m: m + key, len: len * beat, vol: vol * rnd(0.9, 1.08) });
        add(0, bass, left === 'pah' ? 1.1 : 2.8, 0.34);
        if (left === 'roll') chord.forEach((m, j) => add(0.5 + j * 0.5, m, 2.4 - j * 0.5, 0.25));
        else for (const b of left === 'pah' ? [0.95, 2] : [1]) chord.forEach((m) => add(b, m, left === 'pah' ? 0.5 : 1.6, b === 2 ? 0.17 : 0.21));
        if (left === 'roll' && Math.random() < 0.4) add(2, chord[1] + 12, 0.9, 0.15);
        const slip = notes.length && sinceSlip > 7 && Math.random() < 0.22 ? Math.floor(Math.random() * notes.length) : -1;
        sinceSlip = slip >= 0 ? 0 : sinceSlip + 1;
        notes.forEach((n, j) => {
          const vol = 0.62 + 0.1 * Math.sin((i / 8) * Math.PI) - (n.b % 1 ? 0.1 : 0), up = color === 'high' && i >= 4 ? 12 : 0;
          if (j === slip) {
            const off = Math.random() < 0.5 ? 1 : -1;
            if (n.len >= 1 && Math.random() < 0.6) {  // となりの鍵盤 → あわてて直す
              add(n.b, n.m + up + off, 0.3, vol * 1.05); add(n.b + 0.36, n.m + up, n.len - 0.36, vol * 0.8);
            } else add(n.b, n.m + up + off, n.len, vol); // はずしたまま、すまし顔
            return;
          }
          add(n.b, n.m + up, n.len * 1.05, vol);
          if (color === 'third' && n.len >= 1) { const low = chord.map((c) => c + 12).filter((c) => c < n.m - 2 && c > n.m - 10).pop(); if (low) add(n.b, low, n.len, vol * 0.45); }
          if (color === 'grace' && n.len >= 1.5) add(Math.max(0, n.b - 0.12), n.m + up - 1, 0.12, vol * 0.5);
        });
        if (end && name === 'A2' && Math.random() < 0.6) [0, 4, 7, 12].forEach((s, j) => add(1.5 + j * 0.22, 77 + s, 1, 0.26));
        yield { len: beat * 3, ev };
      }
    }
    round++;
  }
}

// ================================================================ 鳴らす

let ctx = null, sfxBus, ambBus, talkBus, pianoBus, room, timer = null, resumedAt = -1e9;
const cache = new Map(), voices = new Set(), jobs = [], pianoLive = new Set(), last = {};
let ambWanted = null, amb = null, talk = 1, pianoOn = false, pianoLevel = 1, tune = null, tuneAt = 0;

const ROOM = { home: 0.05, street: 0.04, foyer: 0.16, hall: 0.24 };   // 場所ごとのひびき
const hidden = () => typeof document !== 'undefined' && document.hidden;
const clockNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function toBuffer(chs, sr) {
  const b = ctx.createBuffer(chs.length, chs[0].length, sr);
  chs.forEach((c, i) => b.getChannelData(i).set(c));
  return b;
}
const keep = (key, chs, sr) => { if (!cache.has(key)) cache.set(key, toBuffer(chs, sr)); return cache.get(key); };
const half = (r) => Math.max(8000, Math.round(ctx.sampleRate * r));
function* sfxJob(name, i) { if (!cache.has(name + i)) keep(name + i, yield* makeSfx(name, i, ctx.sampleRate), ctx.sampleRate); }
function* bedJob(name) { if (!cache.has(name)) { const sr = half(BEDS[name].sr); keep(name, yield* BEDS[name].make(sr), sr); } }
function* pianoJob(m) { const sr = half(0.5); if (!cache.has('p' + m)) keep('p' + m, yield* pianoNote(sr, m), sr); }

// 作る順番の列。first はすぐ要る物で、もう並んでいても先頭へ移す
const late = new Set();     // できしだい鳴らす物
let pumping = false;
function want(key, job, first) {
  if (cache.has(key)) return;
  const i = jobs.findIndex((j) => j.key === key), j = i >= 0 ? jobs[i] : { key, it: job };
  if (i >= 0) { if (!first || !i) return; jobs.splice(i, 1); }
  if (first) jobs.unshift(j); else jobs.push(j);
  pump();
}
// 手があいた時に少しずつ作る。1回 4ms、待っている音がある時だけ 8ms まで。間は必ず画面にゆずる
function pump() {
  if (pumping || !jobs.length || !ctx || ctx.state !== 'running') return;
  pumping = true;
  const timer = setTimeout(() => { pumping = false; if (ctx.state === 'running') { work(late.size ? 8 : 4); flushLate(); } pump(); }, late.size ? 4 : 24);
  if (timer && timer.unref) timer.unref();
}
function work(ms) {
  const t = clockNow();
  while (jobs.length && clockNow() - t < ms) {
    let at = 0;
    if (late.size) for (const l of late) { const i = jobs.findIndex((j) => j.key === l.key); if (i >= 0) { at = i; break; } } // 待っている音が先
    const j = jobs[at];
    let done = true; try { done = j.it.next().done; } catch (e) { console.warn('[snd]', j.key, e); }
    if (done) jobs.splice(at, 1);
  }
}
function flushLate() {
  for (const l of [...late]) {
    if (l.closed || clockNow() - l.at > 450 + l.delay * 1000) { late.delete(l); l.closed = true; } // おそすぎる音は、鳴らさないほうがまし
    else if (cache.has(l.key)) { late.delete(l); l.go(); }
  }
}

function setup() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return false;
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch { return false; }
  const soft = ctx.createWaveShaper(), c = new Float32Array(1025);     // 重なって大きくなりすぎた時だけ、まるく抑える
  for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, m = Math.abs(x); c[i] = Math.sign(x) * (m < 0.5 ? m : 0.5 + 0.35 * Math.tanh((m - 0.5) / 0.35)); }
  soft.curve = c; soft.connect(ctx.destination);
  const bus = (v, to = soft) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  sfxBus = bus(1); ambBus = bus(1); talkBus = bus(talk, ambBus); pianoBus = bus(0);
  room = bus(ROOM[ambWanted] || 0.08, soft);
  if (ctx.createConvolver) {
    const conv = ctx.createConvolver(); conv.normalize = false;
    want('hallAir', (function* () { yield* bedJob('hallAir'); conv.buffer = cache.get('hallAir'); })(), true); // できるまでは、ひびきなしで鳴る
    conv.connect(room); room.input = conv;
    const s = ctx.createGain(); s.gain.value = 0.7; pianoBus.connect(s); s.connect(conv);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => sync(true));
    if (typeof addEventListener === 'function') addEventListener('pageshow', () => sync(true));
    // iOS は電話や画面ロックのあと、次のタップでしか再開できないことがある。click は、消音ボタンの処理のあとに合わせるため
    for (const type of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(type, () => sync(true), { passive: true });
  }
  for (const n of ['tapUi', 'stepCarpet', 'stepWood', 'stepStone', ...SND_NAMES]) {
    for (let i = 0; i < SFX[n][2]; i++) want(n + i, sfxJob(n, i));
  }
  timer = setInterval(tick, TICK);
  if (timer && timer.unref) timer.unref();
  return true;
}

// 消音と、画面が隠れたことに合わせて、止める・動かす。tap：指やキーの操作、画面にもどった時（それ以外は1秒に1回だけためす）
let triedAt = -1e9, wasMuted = false;
function sync(tap) {
  if (!ctx || ctx.state === 'closed') return;
  const off = audio.muted, now = clockNow();
  if (off && !wasMuted) { late.clear(); for (const h of [...voices]) h.stop(0.02); } // 消音をといた時に、前の音の続きが鳴らないように
  wasMuted = off;
  const stop = off || hidden();
  if (stop ? ctx.state === 'suspended' : ctx.state === 'running') return;
  if (!stop) {
    if (tap) resumedAt = now; else if (now - triedAt < 1000) return;   // 再開できないままの時に、音をためない
    triedAt = now;
  }
  try { const p = stop ? ctx.suspend() : ctx.resume(); if (p && p.then) p.then(pump, () => {}); } catch { /* 次のタップでもう一度 */ }
}
const canPlay = () => ctx && !audio.muted && !hidden() && (ctx.state === 'running' || clockNow() - resumedAt < 500);

// 波形をひとつ鳴らす。pan は数か [はじめ, おわり]
function fire(buf, { t, vol = 1, pan = 0, rate = 1, to = sfxBus, send = 0, loop = false, lp = 0, set, at = 0 }) {
  const src = ctx.createBufferSource(), g = ctx.createGain(), nodes = [src, g];
  src.buffer = buf; src.playbackRate.value = rate; src.loop = loop; g.gain.value = vol;
  let end = src;
  if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.5; end = end.connect(f); nodes.push(f); }
  end = end.connect(g);
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    if (Array.isArray(pan)) { p.pan.setValueAtTime(pan[0], t); p.pan.linearRampToValueAtTime(pan[1], t + buf.duration); } else p.pan.value = clamp(pan, -1, 1);
    end = end.connect(p); nodes.push(p);
  }
  end.connect(to);
  if (send && room.input) { const s = ctx.createGain(); s.gain.value = send; end.connect(s); s.connect(room.input); nodes.push(s); }
  const h = {
    src, g, t, end: t + (loop ? Infinity : buf.duration / rate), closed: false,
    stop(fade = 0.06) {
      if (h.closed) return; h.closed = true;
      const now = ctx.currentTime;
      const v = g.gain.value; g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(v, now); g.gain.setTargetAtTime(0, now, fade / 4);
      try { src.stop(Math.max(now, t) + fade); } catch { /* もう止まっている */ }
    },
  };
  src.onended = () => { h.closed = true; for (const n of nodes) n.disconnect(); if (set) set.delete(h); };
  if (set) set.add(h);
  src.start(t, at);
  return h;
}

// ---------------------------------------------------------------- 場所の音

// 下地（くり返す波形）と、ときどき鳴る物
const PLACES = {
  home: { beds: [['room', 0.05]], events: [
    { at: 0.4, gap: () => 1, play: (t, n) => bed(n % 2 ? 'tock' : 'tick', { t, vol: 0.16, pan: -0.35, send: 0.3 }) },
    { at: 6, gap: () => rnd(16, 34), play: (t) => bed('crow', { t, vol: rnd(0.05, 0.1), pan: rnd(-0.8, 0.8), lp: 1600, rate: rnd(0.94, 1.05) }) },
    { at: 24, gap: () => rnd(50, 100), play: (t) => bed('tofu', { t, vol: 0.07, pan: [0.7, 0.3], lp: 1300 }) },
    { at: 3, gap: () => rnd(12, 26), play: (t) => bed('car', { t, vol: 0.05, pan: [-0.6, 0.6], lp: 500 }) },
  ] },
  street: { beds: [['town', 0.13]], events: [
    { at: 0.5, gap: () => rnd(4.5, 11), play: (t) => { const s = pick([-1, 1]); bed('car', { t, vol: rnd(0.1, 0.22), pan: [-0.8 * s, 0.8 * s], rate: rnd(0.85, 1.15), lp: rnd(700, 1600) }); } },
    { at: 7, gap: () => rnd(14, 30), play: (t) => { for (let i = 0; i < 5; i++) far('stepStone', { t: t + i * 0.56, vol: 0.13 - 0.018 * i, pan: 0.5 + i * 0.09, lp: 1500 }); } },
  ] },
  foyer: { beds: [['room', 0.05], ['talkA', 0.075, -0.15, 560, 'talk'], ['talkB', 0.075, 0.2, 480, 'talk']], events: [
    { at: 1.5, gap: () => rnd(2.2, 6.5), play: (t) => far(pick(['forkPut', 'plateSet', 'glassSet']), { t, vol: rnd(0.08, 0.2), pan: rnd(-0.4, 0.4), lp: 900, to: talkBus, send: 0.15 }) },
    { at: 9, gap: () => rnd(14, 30), play: (t) => bed(pick(['laughA', 'laughB']), { t, vol: 0.06, pan: rnd(-0.4, 0.4), lp: 650, to: talkBus }) },
  ] },
  hall: { beds: [['room', 0.045], ['fire', 0.26, 0.45], ['talkA', 0.13, -0.5, 1250, 'talk'], ['talkB', 0.13, 0.5, 1100, 'talk']], events: [
    { at: 0.8, gap: () => rnd(0.7, 3.4), play: (t) => far(pick(['forkPut', 'forkPick', 'forkPut', 'plateSet', 'glassSet', 'knifeCut']), { t, vol: rnd(0.05, 0.17), pan: rnd(-0.9, 0.9), rate: rnd(0.9, 1.12), lp: rnd(1800, 3800), to: talkBus, send: 0.3 }) },
    { at: 8, gap: () => rnd(11, 26), play: (t) => bed(pick(['laughA', 'laughB']), { t, vol: rnd(0.06, 0.11), pan: rnd(-0.8, 0.8), rate: rnd(0.92, 1.1), lp: 1300, to: talkBus, send: 0.2 }) },
    { at: 14, gap: () => rnd(18, 40), play: (t) => far(pick(['pourWine', 'stepCarpet', 'chairPull', 'plateClear']), { t, vol: 0.16, pan: rnd(-0.8, 0.8), lp: 2000, to: talkBus, send: 0.3 }) },
  ] },
};
// 材料がまだできていなければ、その回は鳴らさない（作る方を急ぐ）
function bed(name, o) {
  if (!cache.has(name)) { want(name, bedJob(name), true); return; }
  fire(cache.get(name), { to: ambBus, ...o, set: amb.live });
}
function far(name, o) {
  const key = name + Math.floor(Math.random() * SFX[name][2]);
  if (cache.has(key)) fire(cache.get(key), { to: ambBus, ...o, set: amb.live });
}

function startPlace() {
  if (amb) { for (const h of [...amb.live]) h.stop(1); amb = null; }
  room.gain.setTargetAtTime(ROOM[ambWanted] || 0.08, ctx.currentTime, 0.2);
  if (!ambWanted) return;
  const p = PLACES[ambWanted], now = ctx.currentTime;
  amb = { live: new Set(), beds: p.beds.slice(), events: p.events.map((e) => ({ ...e, next: now + e.at, n: 0 })) };
  for (const b of p.beds) want(b[0], bedJob(b[0]), true);
  for (const n of { home: ['tick', 'tock', 'car', 'crow', 'tofu'], street: ['car'] }[ambWanted] || ['laughA', 'laughB']) want(n, bedJob(n));
}

function runPlace(now, until) {
  if (!amb) return;
  amb.beds = amb.beds.filter(([name, vol, pan, lp, bus]) => {      // できた下地から、ふわっと入れる
    if (!cache.has(name)) return true;
    const buf = cache.get(name), h = fire(buf, { t: now + 0.02, vol: 0, pan, lp, loop: true, at: rnd(0, buf.duration * 0.9), to: bus === 'talk' ? talkBus : ambBus, set: amb.live });
    h.g.gain.setValueAtTime(0, now); h.g.gain.linearRampToValueAtTime(vol, now + 1.2);
    return false;
  });
  for (const e of amb.events) {
    if (e.next < now - 0.5) e.next = now + 0.05;
    while (e.next < until) { e.play(Math.max(now, e.next), e.n++); e.next += e.gap(); }
  }
}

function runPiano(now, until) {
  if (!pianoOn) return;
  if (!tune) { tune = waltz(); tuneAt = now + 0.4; for (let m = 30; m <= 93; m += 3) want('p' + m, pianoJob(m), true); } // 先頭に積むので、p30 が最後にできる
  if (tuneAt < now + 0.02) tuneAt = now + 0.05;
  if (!cache.has('p30')) { tuneAt = now + 0.2; return; } // 音ができるまで待つ
  while (tuneAt < until) {
    const bar = tune.next().value;
    for (const e of bar.ev) {
      const base = clamp(Math.round(e.m / 3) * 3, 30, 93), buf = cache.get('p' + base);
      if (!buf) continue;
      const t = tuneAt + e.t, off = t + e.len;
      const h = fire(buf, { t, vol: 0.68 * e.vol, rate: Math.pow(2, (e.m - base) / 12), pan: clamp((e.m - 62) / 60, -0.4, 0.4) - 0.25, lp: 1200 + 3200 * e.vol, to: pianoBus, set: pianoLive });
      h.g.gain.setTargetAtTime(0, off, 0.09); try { h.src.stop(off + 0.6); } catch { /* なくてもよい */ }
    }
    tuneAt += bar.len;
  }
}
function setPianoGain(tc) {
  if (ctx) { pianoBus.gain.cancelScheduledValues(ctx.currentTime); pianoBus.gain.setTargetAtTime(pianoOn ? pianoLevel * (talk < 0.05 ? 0.04 : 1) : 0, ctx.currentTime, tc); }
}

let seenT = -1, seenAt = 0;
function tick() {
  if (!ctx) return;
  sync();                                         // 消音の切りかえは、ここでも見て合わせる
  const at = clockNow(), now = ctx.currentTime;
  if (ctx.state !== 'running') { seenAt = at; return; }
  if (now !== seenT) { seenT = now; seenAt = at; }
  else if (at - seenAt > 1500) {                  // iOS：裏からもどると「動いている」のに時計が止まっていることがある。いちど止めて動かし直す
    seenAt = at; try { ctx.suspend().then(() => { if (!audio.muted && !hidden()) return ctx.resume(); }).catch(() => {}); } catch { /* 次でもう一度 */ }
    return;
  }
  pump();
  try { runPlace(now, now + LOOKAHEAD); runPiano(now, now + LOOKAHEAD); } catch (e) { console.warn('[snd]', e); }
}

const NONE = { stop() {} };
const MAX_SAME = 4;
// 鳴りすぎを防ぐ。同じ音は4つまで、全部で MAX_VOICES まで。いちばん終わりに近い音から消す
function crowd(name) {
  const open = [...voices].filter((h) => !h.closed), same = open.filter((h) => h.name === name);
  const cut = (list) => { const h = list.reduce((a, b) => (a.end <= b.end ? a : b)); h.stop(0.05); return h; };
  let gone = null; if (same.length >= MAX_SAME) gone = cut(same);
  const rest = open.filter((h) => h !== gone); if (rest.length >= MAX_VOICES) cut(rest);
}

export const snd = {
  unlock() {
    if (!ctx) {
      if (!setup()) return;
      if (ambWanted) startPlace();
      if (pianoOn) setPianoGain(0.4);
    }
    if (ctx.state !== 'running') {
      try { // iOS：タップの中で無音を1つ鳴らすと、以後の音が許可される（消音中でも、許可だけはもらっておく）
        const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.onended = () => s.disconnect(); s.start(0);
      } catch { /* なくても動く */ }
    }
    sync(true);
  },

  play(name, opts) {
    if (!Object.hasOwn(SFX, name) || !canPlay()) return NONE;
    try {
      const o = opts || {}, [, , n, send] = SFX[name], t = ctx.currentTime + 0.005 + Math.max(0, num(o.delay, 0));
      const l = last[name] || (last[name] = { t: -1, i: -1 });
      if (Math.abs(t - l.t) < 0.025) return NONE;                        // 同じ音の二重鳴り
      l.t = t; l.i = n > 1 ? (l.i + 1 + Math.floor(Math.random() * (n - 1))) % n : 0; // 同じ波形を続けない
      if (!cache.has(name + l.i)) for (let i = 0; i < n; i++) if (cache.has(name + i)) { l.i = i; break; } // まだなら、できている方で
      const key = name + l.i, delay = Math.max(0, num(o.delay, 0)), start = (when) => {
        crowd(name);
        const h = fire(cache.get(key), { t: when, vol: clamp(num(o.volume, 1), 0, 2), pan: num(o.pan, 0), rate: n > 1 ? rnd(0.965, 1.035) : 1, send, set: voices });
        h.name = name; return h;
      };
      if (!cache.has(key) && SFX[name][0] <= 0.35) keep(key, renderSfx(name, l.i, ctx.sampleRate), ctx.sampleRate); // 短い音は、その場で作っても間に合う
      if (cache.has(key)) return start(t);
      // 長い音は、画面を止めないように分けて作り、できしだい鳴らす
      const w = { name, key, delay, at: clockNow(), closed: false, h: null, stop(fade) { w.closed = true; w.h?.stop(fade); }, go() { w.h = start(Math.max(ctx.currentTime + 0.005, t)); } };
      late.add(w); want(key, sfxJob(name, l.i), true); return w;
    } catch (e) { console.warn('[snd]', name, e); return NONE; }        // 音のせいでゲームを止めない
  },

  stop(name) { for (const h of [...voices, ...late]) if (h.name === name) h.stop(0.05); },

  ambience(name) {
    const next = name && Object.hasOwn(PLACES, name) ? name : null;
    if (next === ambWanted) return;
    ambWanted = next;
    if (ctx) startPlace();
  },

  piano(on, level) {
    const next = !!on && on !== 'off';
    if (level !== undefined) pianoLevel = clamp(num(level, 1), 0, 1.5);
    if (next && !pianoOn) tune = null;                                   // 頭から弾き直す
    pianoOn = next;
    setPianoGain(next ? 0.4 : 0.25);
  },

  chatter(level) {
    const next = clamp(num(level, 1), 0, 1), up = next > talk;
    talk = next;
    if (!ctx) return;
    talkBus.gain.cancelScheduledValues(ctx.currentTime);
    talkBus.gain.setTargetAtTime(talk, ctx.currentTime, up ? 0.9 : 0.05); // すっと静まり、そろそろと戻る
    setPianoGain(up ? 0.7 : 0.06);
  },

  stopAll() {
    snd.ambience(null); snd.piano(false);
    talk = 1; if (ctx) { talkBus.gain.cancelScheduledValues(ctx.currentTime); talkBus.gain.setTargetAtTime(1, ctx.currentTime, 0.1); }
    for (const h of [...voices, ...late, ...pianoLive]) h.stop(0.08);
  },
};
