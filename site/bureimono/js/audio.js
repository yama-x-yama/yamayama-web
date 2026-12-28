// 「無礼者！マナーサバイバル」の音。すべて WebAudio の合成（音声ファイルなし）。BGM の楽譜と楽器は music.js。
//   audio.unlock()                 最初のタップの中で呼ぶ
//   audio.play('fart', {size: 2})  共通の opts: volume(1), delay(秒), pan(-1..1)
//   audio.bgm('polite') / audio.setTempo(1.2) / audio.ambience('house')
//   audio.bgm('rage', {level: 0.7})  level 0〜1。鳴っている間に呼ぶと、頭に戻らず激しさだけ変わる
//   bgm と ambience は unlock 前に呼んでもよい（unlock したときに鳴り始める）

import { SONGS, ALIASES, createMusic } from './music.js';

const MUTE_KEY = 'bureimono.muted';
const MAX_VOICES = 12;   // 同時に鳴らす効果音の数
const MAX_SOURCES = 140; // 予約ぶんも含めた音源ノードの数（全体）
const LOOKAHEAD = 0.3;   // BGM を何秒先まで予約するか（3D の処理落ちに備える）
const LEVEL = { sfx: 0.9, bgm: 0.3, amb: 0.16 };

let ctx = null;
let sfxBus, bgmBus, ambBus, noiseBuf;
let muted = readMuted();
let resumedAt = -1e9;
let timer = null;
let liveSources = 0;
let tempo = 1;
let track = null, bgmWanted = null;
let amb = null, ambWanted = null;
const voices = [];
const lastPlayed = {};
const pluckCache = new Map();

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const num = (x, fallback) => (Number.isFinite(x) ? x : fallback);
const isHidden = () => typeof document !== 'undefined' && document.hidden;

function readMuted() {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
}

// ---------------------------------------------------------------- 土台

function setup() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return false;
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch { return false; }

  // 各バス → コンプレッサー → 下げる（ブラウザが自動で持ち上げる分） → やわらかい頭打ち → 出力
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 10;
  comp.ratio.value = 8;
  comp.attack.value = 0.003;
  comp.release.value = 0.18;
  const post = ctx.createGain();
  post.gain.value = 0.58;
  const clip = ctx.createWaveShaper();
  clip.curve = softClipCurve();
  comp.connect(post).connect(clip).connect(ctx.destination);

  const bus = (level) => {
    const g = ctx.createGain();
    g.gain.value = level;
    g.connect(comp);
    return g;
  };
  sfxBus = bus(LEVEL.sfx);
  bgmBus = bus(LEVEL.bgm);
  ambBus = bus(LEVEL.amb);

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', syncState);
    // iOS は電話や画面ロックのあと、次のタップでしか再開できないことがある
    for (const type of ['pointerdown', 'touchend', 'keydown']) {
      document.addEventListener(type, () => {
        if (ctx.state !== 'running') syncState();
      }, { passive: true });
    }
  }
  return true;
}

function softClipCurve() {
  const c = new Float32Array(1025);
  for (let i = 0; i < c.length; i++) {
    const x = i / 512 - 1, m = Math.abs(x);
    c[i] = Math.sign(x) * (m < 0.6 ? m : 0.6 + 0.35 * Math.tanh((m - 0.6) / 0.35));
  }
  return c;
}

// 消音中と画面が隠れている間は AudioContext ごと止める（電池のため）。戻れば続きから鳴る
function syncState() {
  if (!ctx || ctx.state === 'closed') return;
  const stop = muted || isHidden();
  if (!stop) resumedAt = performance.now();
  try {
    const p = stop ? ctx.suspend() : ctx.resume();
    if (p && p.catch) p.catch(() => {});
  } catch { /* 次のタップでもう一度ためす */ }
}

function canPlay() {
  if (!ctx || muted || isHidden()) return false;
  // 再開待ちの間に音がたまって、あとで一度に鳴るのを防ぐ
  return ctx.state === 'running' || performance.now() - resumedAt < 500;
}

// ---------------------------------------------------------------- 音の部品
// v = { t: 基準の時刻, out: 出口, srcs: Set }。効果音1回ぶん、または BGM・環境音1つぶん

function openVoice(bus, volume, t, pan) {
  const out = ctx.createGain();
  out.gain.value = volume;
  let panner = null;
  if (pan && ctx.createStereoPanner) {
    panner = ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -1, 1);
    out.connect(panner).connect(bus);
  } else {
    out.connect(bus);
  }
  return { t, out, panner, srcs: new Set(), closing: false };
}

function freeVoice(v) {
  v.out.disconnect();
  if (v.panner) v.panner.disconnect();
  const i = voices.indexOf(v);
  if (i >= 0) voices.splice(i, 1);
}

function closeVoice(v, fade) {
  v.closing = true;
  const now = ctx.currentTime;
  v.out.gain.setTargetAtTime(0, now, fade / 4);
  for (const s of v.srcs) { try { s.stop(now + fade); } catch { /* もう止まっている */ } }
  if (!v.srcs.size) freeVoice(v);
}

// 音源を動かし、鳴り終わったら、つないだノードをまとめて外す
function run(v, src, nodes, t0, t1, offset) {
  liveSources++;
  v.srcs.add(src);
  src.onended = () => {
    liveSources--;
    v.srcs.delete(src);
    src.disconnect();
    for (const n of nodes) n.disconnect();
    if (!v.srcs.size && (v.once || v.closing)) freeVoice(v);
  };
  if (offset === undefined) src.start(t0); else src.start(t0, offset);
  if (t1 !== undefined) src.stop(t1);
}

const full = () => liveSources >= MAX_SOURCES;

// 数値ならそのまま、配列なら等間隔でなめらかに動かす
function sweep(param, f, t, len) {
  if (!Array.isArray(f)) { param.setValueAtTime(f, t); return; }
  param.setValueAtTime(f[0], t);
  for (let i = 1; i < f.length; i++) {
    param.exponentialRampToValueAtTime(f[i], t + (len * i) / (f.length - 1));
  }
}

function envelope(param, t, a, hold, d, vol) {
  param.setValueAtTime(0, t);
  param.linearRampToValueAtTime(vol, t + a);
  if (hold) param.setValueAtTime(vol, t + a + hold);
  param.exponentialRampToValueAtTime(0.0001, t + a + hold + d);
}

function filter(type, f, q, t, len) {
  const n = ctx.createBiquadFilter();
  n.type = type;
  n.Q.value = q;
  sweep(n.frequency, f, t, len);
  return n;
}

// param を rate ヘルツで ±depth ゆらす
function wobble(v, param, { rate, depth, type = 'sine', fade }, t, end) {
  const lfo = ctx.createOscillator(), g = ctx.createGain();
  lfo.type = type;
  sweep(lfo.frequency, rate, t, end - t);
  g.gain.setValueAtTime(depth, t);
  if (fade) g.gain.exponentialRampToValueAtTime(depth * 0.01, end);
  lfo.connect(g).connect(param);
  run(v, lfo, [g], t, end);
}

function tone(v, o) {
  if (full()) return;
  const { f, type = 'sine', t = 0, a = 0.003, hold = 0, d = 0.2, vol = 0.3, lp, bp, q = 1, vib, trem } = o;
  const t0 = v.t + t, len = a + hold + d, end = t0 + len + 0.02;
  const osc = ctx.createOscillator(), amp = ctx.createGain(), nodes = [amp];
  osc.type = type;
  sweep(osc.frequency, f, t0, len);
  envelope(amp.gain, t0, a, hold, d, vol);
  let last = osc;
  if (lp || bp) {
    const flt = filter(lp ? 'lowpass' : 'bandpass', lp || bp, q, t0, len);
    nodes.push(flt);
    last = last.connect(flt);
  }
  if (trem) {
    const g = ctx.createGain();
    g.gain.value = 1 - trem.depth;
    nodes.push(g);
    last = last.connect(g);
    wobble(v, g.gain, trem, t0, end);
  }
  last.connect(amp).connect(v.out);
  if (vib) wobble(v, osc.frequency, vib, t0, end);
  run(v, osc, nodes, t0, end);
}

function noise(v, o) {
  if (full()) return;
  const { f, type = 'bandpass', q = 1, t = 0, a = 0.002, hold = 0, d = 0.1, vol = 0.3, shake } = o;
  const t0 = v.t + t, len = a + hold + d, end = t0 + len + 0.02;
  const src = ctx.createBufferSource(), amp = ctx.createGain();
  const flt = filter(type, f, q, t0, len);
  src.buffer = noiseBuf;
  src.loop = true;
  envelope(amp.gain, t0, a, hold, d, vol);
  src.connect(flt).connect(amp).connect(v.out);
  if (shake) wobble(v, flt.frequency, shake, t0, end);
  run(v, src, [flt, amp], t0, end, rnd(0, 1.9));
}

// 木をたたく音
function wood(v, f, t = 0, vol = 0.3, d = 0.07) {
  tone(v, { f: [f * 1.12, f, f], t, a: 0.001, d, vol });
  tone(v, { f: f * 2.71, t, a: 0.001, d: d * 0.45, vol: vol * 0.4 });
  noise(v, { f: Math.min(f * 3, 9000), t, a: 0.001, d: 0.012, vol: vol * 0.7 });
}

// 木琴ふう（音程がわかる木の音）
function marimba(v, f, t = 0, vol = 0.3, d = 0.35) {
  tone(v, { f, t, a: 0.002, d, vol });
  tone(v, { f: f * 3.93, t, a: 0.001, d: d * 0.25, vol: vol * 0.3 });
  noise(v, { f: 2600, t, a: 0.001, d: 0.01, vol: vol * 0.35 });
}

// 太鼓。スマホのスピーカーは低音が出ないので、胴と皮の中音も足す
function drum(v, f, t = 0, vol = 0.6, d = 0.4) {
  tone(v, { f: [f * 2.2, f, f * 0.9], t, a: 0.002, d, vol });
  tone(v, { type: 'triangle', f: [f * 4.2, f * 2.6, f * 2.4], t, a: 0.002, d: d * 0.5, vol: vol * 0.5 });
  noise(v, { type: 'lowpass', f: [2200, 300], t, a: 0.001, d: Math.min(0.12, d * 0.4), vol: vol * 0.7 });
}

function metal(v, f, t, vol, d, partials = [1, 2.71, 5.15]) {
  partials.forEach((p, i) => {
    tone(v, { f: f * p, t, a: 0.002, d: d / (1 + i * 0.9), vol: vol / (1 + i * 1.4) });
  });
}

function brass(v, f, t, len, vol, bend = 1) {
  const pitch = bend === 1 ? f : [f, f, f * bend];
  for (const detune of [1, 1.012]) {
    tone(v, {
      type: 'sawtooth', f: Array.isArray(pitch) ? pitch.map((x) => x * detune) : f * detune,
      t, a: 0.025, hold: len * 0.7, d: len * 0.3 + 0.05, vol: vol * 0.5, lp: [600, 2600, 1500], q: 1,
    });
  }
}

// 撥弦（Karplus-Strong）。音の高さごとに1回だけ計算して使い回す
const PLUCKS = {
  shami: { len: 0.7, t60: 0.9, soft: 1, pos: 0.12, skin: 0.5 },   // 三味線ふう：短く、皮の音が混じる
  koto: { len: 1.5, t60: 2.4, soft: 4, pos: 0.25, skin: 0.08 },    // 琴ふう：長くやわらかい
};

function pluckBuffer(kind, midi) {
  const key = kind + midi;
  if (pluckCache.has(key)) return pluckCache.get(key);
  const p = PLUCKS[kind], sr = ctx.sampleRate, f = hz(midi);
  const n = Math.max(2, Math.round(sr / f - 0.5));
  const size = Math.floor(sr * p.len);
  const buf = ctx.createBuffer(1, size, sr), y = buf.getChannelData(0);

  const ex = new Float32Array(n);
  for (let i = 0; i < n; i++) ex[i] = Math.random() * 2 - 1;
  for (let k = 0; k < p.soft; k++) for (let i = n - 1; i > 0; i--) ex[i] = (ex[i] + ex[i - 1]) / 2;
  const gap = Math.max(1, Math.floor(n * p.pos)); // はじく位置
  let mean = 0;
  for (let i = 0; i < n; i++) { y[i] = ex[i] - ex[(i + n - gap) % n]; mean += y[i] / n; }
  for (let i = 0; i < n; i++) y[i] -= mean;

  const loss = Math.pow(10, (-3 * n) / sr / p.t60);
  for (let i = n; i < size; i++) y[i] = loss * 0.5 * (y[i - n] + y[i > n ? i - n - 1 : 0]);

  // 余韻の大きさをそろえる（はじいた瞬間だけ大きくなるのを防ぐ）
  let sum = 0;
  const from = Math.floor(sr * 0.02), to = Math.floor(sr * 0.12);
  for (let i = from; i < to; i++) sum += y[i] * y[i];
  const gain = 0.22 / Math.sqrt(sum / (to - from));
  for (let i = 0; i < size; i++) {
    const s = i / sr;
    const skin = p.skin * Math.exp(-s * 90) * (Math.sin(s * 2 * Math.PI * 310) + (Math.random() - 0.5));
    y[i] = 0.7 * Math.tanh((y[i] * gain + skin * 0.5) / 0.7) * Math.min(1, (size - i) / (sr * 0.05));
  }
  const made = { buf, rate: (f * (n + 0.5)) / sr }; // 整数の周期のずれを再生速度で直す
  pluckCache.set(key, made);
  return made;
}

function pluck(v, kind, midi, t = 0, vol = 0.4) {
  if (full()) return;
  const { buf, rate } = pluckBuffer(kind, midi);
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buf;
  src.playbackRate.value = rate;
  g.gain.value = vol;
  src.connect(g).connect(v.out);
  run(v, src, [g], v.t + t);
}

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// 大事な音のあいだ、BGM を下げる
function duck(level, hold) {
  if (!ctx) return;
  const g = bgmBus.gain, now = ctx.currentTime;
  g.cancelScheduledValues(now);
  g.setTargetAtTime(LEVEL.bgm * level, now, 0.015);
  g.setTargetAtTime(LEVEL.bgm, now + hold, 0.25);
}

// ---------------------------------------------------------------- 効果音

function dingdong(v, t, vol, d = 1.1, tune = 1) {
  [[698, 0, d * 0.6], [554, 0.32 * Math.min(1, d), d]].forEach(([f, dt, len]) => {
    tone(v, { f: f * tune, t: t + dt, a: 0.004, d: len, vol });
    tone(v, { f: f * tune * 2, t: t + dt, a: 0.004, d: len * 0.5, vol: vol * 0.35 });
    tone(v, { f: f * tune * 4.1, t: t + dt, a: 0.002, d: 0.08, vol: vol * 0.2 });
  });
}

const SFX = {
  // 太鼓ひと打ち・ドスンと当たる音・琴のかき鳴らし・三味線・はじく音（2026-12-24。8ステージが名前だけ呼んでいて、鳴っていなかった）
  drum(v) { drum(v, 88 * rnd(0.97, 1.03), 0, 0.75, 0.45); wood(v, 300, 0, 0.14, 0.05); },

  hit(v) {
    const k = rnd(0.92, 1.08);
    drum(v, 105 * k, 0, 0.55, 0.16); wood(v, 380 * k, 0.004, 0.4, 0.06);
    noise(v, { f: 1500 * k, q: 0.9, a: 0.001, d: 0.06, vol: 0.4 });
  },

  koto(v) { [62, 67, 69, 74, 79].forEach((m, i) => pluck(v, 'koto', m, i * 0.075, 0.34)); },

  shami(v) { [50, 57, 62].forEach((m, i) => pluck(v, 'shami', m, i * 0.07, 0.5)); },

  pluck(v) { pluck(v, 'shami', [57, 62, 64][Math.random() * 3 | 0], 0, 0.6); },

  noise(v) { noise(v, { f: [500, 1500, 420], q: 0.7, a: 0.3, hold: 0.5, d: 0.7, vol: 0.4 }); },

  drone(v) {
    for (const [f, vol] of [[98, 0.26], [103.8, 0.24], [196, 0.12]]) tone(v, { type: 'triangle', f: [f, f * 0.96], a: 0.35, hold: 0.9, d: 0.8, vol, lp: 700, trem: { rate: 5, depth: 0.4 } });
  },

  outside(v) { noise(v, { f: [380, 760, 340], q: 3, a: 0.4, hold: 0.4, d: 0.8, vol: 0.5 }); },

  run(v) { for (let i = 0; i < 3; i++) { tone(v, { f: [240, 130], t: i * 0.09, d: 0.07, vol: 0.34 }); noise(v, { type: 'lowpass', f: 800, t: i * 0.09, d: 0.03, vol: 0.26 }); } },

  wobble(v) { tone(v, { f: [420, 300, 340, 180], a: 0.01, hold: 0.5, d: 0.45, vol: 0.3, vib: { rate: 7, depth: 38 } }); },

  chime: (v) => dingdong(v, 0, 0.32),

  chimeSpam(v, o) {
    const n = clamp(Math.round(num(o.count, 6)), 2, 9);
    for (let i = 0; i < n; i++) dingdong(v, i * 0.2, 0.26, i === n - 1 ? 1.1 : 0.3, rnd(0.985, 1.015));
  },

  doorSlide(v) {
    noise(v, { f: [500, 900, 600], q: 0.8, a: 0.05, hold: 0.45, d: 0.15, vol: 0.22 });
    for (let i = 0; i < 13; i++) {
      const t = i * 0.05 + rnd(0, 0.012);
      noise(v, { f: rnd(1500, 2800), q: 2.5, t, d: 0.03, vol: rnd(0.25, 0.42) });
    }
    wood(v, 310, 0.68, 0.5, 0.09);
    noise(v, { f: 3200, q: 3, t: 0.7, d: 0.12, vol: 0.12 });
  },

  fusumaBang(v) {
    duck(0.35, 0.5);
    noise(v, { f: [700, 2600], q: 0.9, a: 0.07, d: 0.05, vol: 0.4 });
    noise(v, { type: 'lowpass', f: [5000, 500], t: 0.1, a: 0.001, d: 0.22, vol: 0.8 });
    drum(v, 95, 0.1, 0.8, 0.35);
    wood(v, 520, 0.1, 0.55, 0.1);
    for (let i = 0; i < 4; i++) wood(v, rnd(340, 460), 0.2 + i * 0.055, 0.2 / (i + 1), 0.04);
  },

  step(v) {
    const k = rnd(0.9, 1.1);
    tone(v, { f: [230 * k, 120 * k], d: 0.14, vol: 0.4 });
    noise(v, { type: 'lowpass', f: 700 * k, d: 0.05, vol: 0.3 });
  },

  tatami(v) {
    const k = rnd(0.88, 1.12);
    noise(v, { f: [1300 * k, 2100 * k], q: 0.8, a: 0.02, d: 0.14, vol: 0.34 });
    tone(v, { f: [190 * k, 110 * k], d: 0.07, vol: 0.26 });
  },

  bag(v) {
    for (let i = 0, t = 0; i < 11; i++, t += rnd(0.02, 0.075)) {
      noise(v, { f: rnd(1800, 6000), q: 1.4, t, a: rnd(0.002, 0.012), d: rnd(0.02, 0.07), vol: rnd(0.15, 0.42) });
    }
  },

  cup(v) {
    wood(v, 430, 0, 0.4, 0.07);
    tone(v, { f: 1870, d: 0.09, vol: 0.16 });
    tone(v, { f: 2930, d: 0.05, vol: 0.1 });
    wood(v, 470, 0.075, 0.13, 0.04);
  },

  glass(v) {
    metal(v, 2090, 0, 0.24, 1.3, [1, 1.006, 2.32, 3.9]);
    noise(v, { type: 'highpass', f: 5000, d: 0.015, vol: 0.2 });
  },

  gulp(v, o) {
    const n = clamp(Math.round(num(o.count, 3)), 1, 6);
    for (let i = 0; i < n; i++) {
      const t = i * 0.27, k = rnd(0.93, 1.07);
      tone(v, { f: [420 * k, 190 * k, 560 * k], t, a: 0.015, d: 0.13, vol: 0.5 });
      noise(v, { f: [500, 1000], q: 3, t: t + 0.02, a: 0.02, d: 0.08, vol: 0.2 });
    }
  },

  crunch(v) {
    [0, 0.05, 0.085, 0.24, 0.28].forEach((t, i) => {
      noise(v, { f: rnd(2600, 4600), q: 0.8, t, a: 0.001, d: rnd(0.025, 0.055), vol: i < 3 ? 0.65 : 0.35 });
      noise(v, { f: rnd(700, 1100), q: 1.5, t, a: 0.001, d: 0.035, vol: 0.35 });
    });
  },

  chopsticks(v) {
    wood(v, 1850, 0, 0.26, 0.035);
    wood(v, 2250, 0.07, 0.22, 0.03);
  },

  bell(v) {
    metal(v, 1046, 0, 0.32, 3.6);
    tone(v, { f: 1049.5, a: 0.004, d: 3.6, vol: 0.2 }); // わずかにずらして、うなりを出す
    wood(v, 800, 0, 0.12, 0.03);
  },

  clap(v) {
    [0, 0.009, 0.019].forEach((t) => noise(v, { f: 1500, q: 0.7, t, a: 0.001, d: 0.012, vol: 0.6 }));
    noise(v, { f: [1700, 900], q: 0.8, t: 0.026, a: 0.001, d: 0.13, vol: 0.75 });
  },

  fridge(v) {
    wood(v, 240, 0, 0.45, 0.06);
    noise(v, { f: [350, 1600], q: 0.8, t: 0.03, a: 0.05, d: 0.2, vol: 0.35 });
    tone(v, { type: 'sawtooth', f: 100, t: 0.15, a: 0.15, hold: 0.6, d: 0.4, vol: 0.12, lp: 420 });
    [0.2, 0.27, 0.36].forEach((t) => metal(v, rnd(2300, 3100), t, 0.07, 0.18, [1, 2.3]));
  },

  envelope(v) {
    noise(v, { f: [2200, 4800], q: 0.9, a: 0.06, d: 0.12, vol: 0.32 });
    noise(v, { f: 3600, q: 1.2, t: 0.2, a: 0.002, d: 0.04, vol: 0.4 });
    noise(v, { f: 1100, q: 1.2, t: 0.2, a: 0.002, d: 0.05, vol: 0.25 });
  },

  tick: (v) => wood(v, 1150, 0, 0.28, 0.03),

  tickFast(v) {
    wood(v, 1550, 0, 0.34, 0.028);
    wood(v, 1300, 0.11, 0.28, 0.028);
  },

  correct(v) {
    [440, 587, 659, 880].forEach((f, i) => marimba(v, f, i * 0.065, 0.36, i === 3 ? 0.4 : 0.16));
    wood(v, 990, 0.3, 0.2, 0.04);
    wood(v, 1320, 0.37, 0.24, 0.05);
  },

  // 竹が石に当たる「カ・コーン」→ 庭のひびき → BGM も消えて、しずくが1つだけ落ちる
  awkward(v) {
    duck(0, 2.1);
    wood(v, 940, 0, 0.45, 0.035);
    const kon = (t, vol, d) => {
      tone(v, { f: [610, 548, 540], t, a: 0.001, d, vol });
      tone(v, { f: 540 * 2.83, t, a: 0.001, d: d * 0.35, vol: vol * 0.38 });
      tone(v, { type: 'triangle', f: [330, 272], t, a: 0.001, d: d * 0.4, vol: vol * 0.45 });
    };
    kon(0.085, 0.75, 0.95);
    noise(v, { f: 1900, q: 1, t: 0.085, a: 0.001, d: 0.025, vol: 0.6 });
    kon(0.42, 0.12, 0.7);
    kon(0.76, 0.045, 0.6);
    tone(v, { f: [900, 1500], t: 1.55, a: 0.004, d: 0.07, vol: 0.09 });
    tone(v, { f: [1250, 1900], t: 1.63, a: 0.004, d: 0.06, vol: 0.045 });
  },

  // ツケ「バタッ」→ 太鼓の連打（だんだん速く、大きく）→ 0.75 秒で「ドン」
  shout(v) {
    duck(0.08, 1.3);
    const tsuke = (t, vol) => {
      wood(v, 1240, t, vol, 0.045);
      noise(v, { f: 2300, q: 0.7, t, a: 0.001, d: 0.045, vol });
    };
    tsuke(0, 0.75);
    tsuke(0.085, 0.85);
    let t = 0.2;
    for (let i = 0; i < 7; i++) {
      drum(v, 120 + i * 3, t, 0.28 + i * 0.05, 0.12);
      t += 0.095 - i * 0.007;
    }
    drum(v, 72, 0.75, 0.8, 1.2);
    drum(v, 108, 0.75, 0.4, 0.6);
    tsuke(0.75, 0.6);
    noise(v, { type: 'lowpass', f: [900, 200], t: 0.76, a: 0.01, d: 0.7, vol: 0.25 });
  },

  whoosh(v, o) {
    const len = clamp(num(o.length, 0.35), 0.1, 1.5);
    noise(v, { f: [350, 2400, 500], q: 1.3, a: len * 0.45, d: len * 0.55, vol: 0.65 });
  },

  launch(v) {
    duck(0.4, 1.2);
    drum(v, 90, 0, 0.9, 0.35);
    noise(v, { type: 'lowpass', f: [3500, 400], d: 0.3, vol: 0.6 });
    noise(v, { f: [500, 3800], q: 1.2, t: 0.03, a: 0.1, d: 1.1, vol: 0.4 });
    tone(v, { f: [260, 900, 2300], t: 0.05, a: 0.03, hold: 0.45, d: 0.85, vol: 0.28, vib: { rate: 17, depth: 26 } });
  },

  twinkle(v) {
    [1760, 2349, 2960].forEach((f, i) => metal(v, f, i * 0.06, 0.12, 0.3, [1, 2.76]));
    metal(v, 3520, 0.22, 0.24, 1.5, [1, 1.004, 1.5, 2.02]);
    for (let i = 0; i < 4; i++) tone(v, { f: rnd(4000, 6500), t: 0.35 + i * 0.12, d: 0.12, vol: 0.05 });
  },

  crash(v) {
    duck(0.3, 0.9);
    drum(v, 78, 0, 0.9, 0.5);
    noise(v, { type: 'lowpass', f: [6500, 350], a: 0.002, d: 0.55, vol: 0.8 });
    for (let i = 0; i < 11; i++) {
      wood(v, rnd(280, 1300), 0.05 + 0.85 * (i / 11) ** 1.4 + rnd(0, 0.03), rnd(0.2, 0.4) * (1 - i / 14), rnd(0.03, 0.08));
    }
    metal(v, 1650, 0.95, 0.1, 0.25, [1, 2.4]); // 最後にかけらが1つ
  },

  boing(v) {
    const k = rnd(0.92, 1.1);
    tone(v, {
      type: 'triangle', f: [150 * k, 330 * k, 250 * k], a: 0.004, hold: 0.08, d: 0.6, vol: 0.6,
      vib: { rate: [22, 11], depth: 75 * k, fade: true },
    });
    tone(v, { type: 'sawtooth', f: [300 * k, 650 * k, 500 * k], d: 0.4, vol: 0.12, bp: [600, 1900, 800], q: 4 });
  },

  // size: 0.3（ぷ）〜 1（ふつう）〜 4（とても長い）
  fart(v, o) {
    const size = clamp(num(o.size, 1), 0.3, 4);
    const len = 0.12 + 0.36 * size;
    const base = rnd(105, 135) / Math.pow(size, 0.25);
    const wander = [base * 1.25];
    for (let i = 0; i < 3 + size * 3; i++) wander.push(base * rnd(0.78, 1.2));
    wander.push(base * rnd(1.4, 1.9)); // 最後に少し上がる
    const shape = { a: 0.012, hold: len * 0.75, d: len * 0.25 };
    const trem = { rate: [rnd(30, 38), rnd(17, 24)], depth: 0.42, type: 'square' };
    tone(v, { ...shape, type: 'sawtooth', f: wander, vol: 0.75, lp: [900, 620, 1100], q: 3, trem });
    tone(v, { ...shape, type: 'square', f: wander.map((f) => f * 2.02), vol: 0.16, bp: 850, q: 2, trem });
    noise(v, { ...shape, f: 700, q: 1, vol: 0.1 });
  },

  slide(v) {
    noise(v, { f: [2600, 1500, 800], q: 1, a: 0.04, hold: 0.3, d: 0.4, vol: 0.45, shake: { rate: 31, depth: 260 } });
    noise(v, { f: 420, q: 1, a: 0.04, hold: 0.3, d: 0.3, vol: 0.25 });
    tone(v, { f: [170, 100], t: 0.68, d: 0.12, vol: 0.4 });
  },

  // 立派に始まって、最後の音だけ外れてしぼむ
  gag(v) {
    duck(0.15, 1.9);
    [[466, 0, 0.1], [466, 0.14, 0.1], [587, 0.28, 0.2], [523, 0.52, 0.1], [698, 0.66, 0.3]]
      .forEach(([f, t, len]) => brass(v, f, t, len, 0.4));
    [233, 370, 479].forEach((f) => brass(v, f, 1.08, 0.75, 0.26, 0.86));
    drum(v, 100, 0, 0.45, 0.2);
    drum(v, 100, 0.66, 0.45, 0.2);
    drum(v, 80, 1.08, 0.7, 0.4);
    wood(v, 760, 1.95, 0.35, 0.06);
    wood(v, 560, 2.08, 0.4, 0.08);
  },

  result(v) {
    duck(0.2, 1.1);
    const hit = (t, notes, vol) => {
      notes.forEach((m, i) => pluck(v, i ? 'shami' : 'koto', m, t + i * 0.008, vol));
      drum(v, 88, t, vol * 1.6, 0.35);
      wood(v, 900, t, vol, 0.05);
    };
    hit(0, [50, 62, 67, 69], 0.32);
    hit(0.2, [50, 62, 69, 74, 77], 0.42);
    metal(v, 1175, 0.2, 0.08, 0.9);
  },

  clear(v) {
    duck(0.1, 2.9);
    [62, 67, 69, 72, 74, 79, 81].forEach((m, i) => {
      pluck(v, 'koto', m, i * 0.085, 0.42);
      marimba(v, hz(m + 12), i * 0.085, 0.14, 0.2);
    });
    for (let i = 0; i < 6; i++) drum(v, 120, 0.68 + i * 0.055, 0.16 + i * 0.05, 0.1);
    [0, 0.3, 0.45].forEach((dt, k) => {
      const t = 1.05 + dt, last = k === 2;
      (last ? [55, 67, 74, 79, 83] : [53, 65, 72, 77]).forEach((m) => pluck(v, 'koto', m, t, 0.36));
      drum(v, last ? 80 : 110, t, last ? 0.8 : 0.45, last ? 0.6 : 0.15);
      wood(v, 1100, t, 0.3, 0.05);
    });
    [0, 0.09, 0.18, 0.27].forEach((dt, i) => metal(v, [1568, 1976, 2349, 3136][i], 1.55 + dt, 0.09, 1, [1, 2.76]));
  },

  tap(v) {
    wood(v, 720, 0, 0.26, 0.035);
  },

  // ベートーヴェン「運命」の出だし
  fate(v) {
    duck(0.1, 2.1);
    music.playOnce(v, 'fate');
  },
};

export const SFX_NAMES = Object.keys(SFX);

// ---------------------------------------------------------------- BGM（楽譜と楽器は music.js）

export const BGM_NAMES = Object.keys(SONGS);
const music = createMusic({ ctx: () => ctx, run, full, hz });
let bgmLevel; // rage の激しさ。未指定なら曲の初期値

const songName = (name) => {
  const n = Object.hasOwn(ALIASES, name) ? ALIASES[name] : name;
  return Object.hasOwn(SONGS, n) ? n : null;
};

function advanceBgm(now) {
  if (!track || !music.advance(track, now, now + LOOKAHEAD, tempo)) return;
  // 1回きりの曲を最後まで予約した。余韻が消えたら片づく。同じ曲をまた頼めるように忘れる
  track.once = true;
  if (!track.srcs.size) freeVoice(track);
  track = bgmWanted = null;
  syncTimer();
}

function startBgm() {
  if (track) { closeVoice(track, bgmWanted ? 0.35 : num(track.fadeOut, 0.6)); track = null; }
  if (bgmWanted) {
    track = openVoice(bgmBus, SONGS[bgmWanted].level, 0);
    music.start(track, bgmWanted, ctx.currentTime + 0.12, bgmLevel);
  }
  syncTimer();
}

// ---------------------------------------------------------------- 環境音

// 鳴らし続ける音源。closeVoice で止まる
function drone(v, src, nodes) {
  [...nodes, v.out].reduce((a, b) => a.connect(b), src);
  run(v, src, nodes, ctx.currentTime);
}
function loopNoise() {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  return s;
}

const AMBIENCE = {
  // 掛け時計と、となりの部屋のテレビ（言葉にならない、くぐもった声）
  house(v) {
    const talk = ctx.createGain(), muffle = filter('bandpass', 420, 1.1, ctx.currentTime, 0);
    talk.gain.value = 0;
    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.value = 140;
    drone(v, saw, [muffle, talk]);
    let clock = ctx.currentTime + 0.3, voice = clock, tock = false;
    return (until) => {
      for (; clock < until; clock += 1, tock = !tock) wood(v, tock ? 1050 : 1250, clock, 0.3, 0.03);
      while (voice < until) {
        const base = Math.random() < 0.5 ? 125 : 205; // 二人の話し声ふう
        for (let n = Math.floor(rnd(4, 13)); n > 0; n--) {
          const len = rnd(0.09, 0.2);
          talk.gain.setTargetAtTime(rnd(0.25, 0.6), voice, 0.02);
          talk.gain.setTargetAtTime(0.06, voice + len * 0.7, 0.025);
          saw.frequency.setTargetAtTime(base * rnd(0.85, 1.25), voice, 0.04);
          muffle.frequency.setTargetAtTime(rnd(320, 640), voice, 0.03);
          voice += len;
        }
        talk.gain.setTargetAtTime(0, voice, 0.04);
        voice += rnd(0.4, 1.8);
      }
    };
  },

  // 冬の風と、たまに遠くの鳥
  outside(v) {
    const wind = ctx.createGain(), flt = filter('bandpass', 480, 1.6, ctx.currentTime, 0);
    wind.gain.value = 0.3;
    drone(v, loopNoise(), [flt, wind]);
    let gust = ctx.currentTime, bird = gust + rnd(3, 7);
    return (until) => {
      while (gust < until) {
        const k = Math.random();
        wind.gain.setTargetAtTime(0.2 + k * 0.8, gust, 0.8);
        flt.frequency.setTargetAtTime(330 + k * 520, gust, 0.9);
        gust += rnd(1.2, 3.2);
      }
      while (bird < until) {
        const f = rnd(2500, 3300), n = Math.floor(rnd(2, 5));
        for (let i = 0; i < n; i++) {
          tone(v, { f: [f, f * 1.18, f * 0.94], t: bird + i * 0.17, a: 0.02, d: 0.09, vol: 0.13 });
        }
        bird += rnd(7, 16);
      }
    };
  },
};
export const AMBIENCE_NAMES = Object.keys(AMBIENCE);

function startAmbience() {
  if (amb) { closeVoice(amb, 0.8); amb = null; }
  if (AMBIENCE[ambWanted]) {
    amb = openVoice(ambBus, 1, 0);
    amb.advance = AMBIENCE[ambWanted](amb);
  }
  syncTimer();
}

// ---------------------------------------------------------------- 進行

function tickAll() {
  if (!ctx || ctx.state !== 'running') return;
  advanceBgm(ctx.currentTime);
  if (amb) amb.advance(ctx.currentTime + LOOKAHEAD);
}

function syncTimer() {
  const need = !!(track || amb);
  if (need && !timer) timer = setInterval(tickAll, 60);
  if (!need && timer) { clearInterval(timer); timer = null; }
}

// ---------------------------------------------------------------- 公開する形

export const audio = {
  unlock() {
    if (!ctx) {
      if (!setup()) return;
      if (bgmWanted) startBgm();
      if (ambWanted) startAmbience();
    }
    syncState();
    // iOS：タップの中で無音を1つ鳴らすと、以後の音が許可される
    try {
      const s = ctx.createBufferSource();
      s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      s.connect(ctx.destination);
      s.onended = () => s.disconnect();
      s.start(0);
    } catch { /* なくても動く */ }
  },

  setMuted(value) {
    muted = !!value;
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* 保存できなくてもよい */ }
    syncState();
  },

  get muted() { return muted; },
  /** リズムの場面（js/hb/beat.js）が、時刻を決めて鳴らすため */
  get ctx() { return ctx; }, get bus() { return sfxBus; },

  play(name, opts) {
    const make = Object.hasOwn(SFX, name) ? SFX[name] : null;
    if (!make || !canPlay()) return;
    const o = opts || {};
    try {
      const now = ctx.currentTime, delay = Math.max(0, num(o.delay, 0)), t = now + 0.005 + delay;
      if (Math.abs(t - num(lastPlayed[name], -1)) < 0.025) return; // 同じ音の二重鳴り
      lastPlayed[name] = t;
      const active = voices.filter((x) => !x.closing);
      if (active.length >= MAX_VOICES) closeVoice(active[0], 0.05); // いちばん古い音をゆずる
      const v = openVoice(sfxBus, clamp(num(o.volume, 1), 0, 2), t, num(o.pan, 0));
      v.once = true;
      voices.push(v);
      make(v, o);
      if (!v.srcs.size) freeVoice(v);
    } catch (e) {
      console.warn('[audio]', name, e); // 音のせいでゲームを止めない
    }
  },

  // opts.tempo: 速さを同時に決める / opts.restart: 同じ曲でも頭から / opts.fade: 止めるときの秒数
  // opts.level: 0〜1（rage の激しさ。鳴らしたまま変えられる）
  bgm(name, opts) {
    const o = opts || {}, next = songName(name), level = Number.isFinite(o.level) ? o.level : undefined;
    if (o.tempo !== undefined) audio.setTempo(o.tempo);
    if (next === bgmWanted && !o.restart) {
      if (level !== undefined) { bgmLevel = level; if (track) music.setLevel(track, level); }
      return;
    }
    bgmWanted = next;
    bgmLevel = level;
    if (!ctx) return;
    if (track) track.fadeOut = clamp(num(o.fade, 0.6), 0.02, 5);
    startBgm();
  },

  // 1 = もとの速さ。曲を替えても引きつぐ
  setTempo(rate) { tempo = clamp(num(rate, 1), 0.5, 2); },

  ambience(name) {
    const next = Object.hasOwn(AMBIENCE, name) ? name : null;
    if (next === ambWanted) return;
    ambWanted = next;
    if (ctx) startAmbience();
  },
};
