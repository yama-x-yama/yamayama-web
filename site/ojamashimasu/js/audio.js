// 音はすべてその場で合成。方向(左右)と距離、壁ごしのこもりを付ける
export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.loops = {}; }

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.8;
        this.master.connect(this.ctx.destination);
        const n = this.ctx.sampleRate;
        this.noiseBuf = this.ctx.createBuffer(1, n, n);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch { this.ctx = null; }
  }

  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.8; }

  // 鳴り続ける音(雨・水道・電車・冷蔵庫)。gain 0 で消える
  loop(name, gain) {
    if (!this.ctx) return;
    let l = this.loops[name];
    if (!l) {
      if (gain <= 0) return;
      const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), [type, freq, q] = { rain: ['bandpass', 2600, 0.35], hose: ['highpass', 3200, 0.5], train: ['lowpass', 150, 0.8], fridge: ['lowpass', 95, 4] }[name];
      s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.master); s.start(); l = this.loops[name] = { g, v: -1 };
    }
    if (Math.abs(l.v - gain) > 0.004) { l.v = gain; l.g.gain.setTargetAtTime(gain, this.ctx.currentTime, 0.3); }
  }
  quiet() { for (const k of Object.keys(this.loops)) this.loop(k, 0); }

  out(sp) {
    const c = this.ctx;
    const g = c.createGain();
    g.gain.value = sp.gain;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = sp.muffle ? 650 : 12000;
    g.connect(lp);
    if (c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = sp.pan;
      lp.connect(p); p.connect(this.master);
    } else lp.connect(this.master);
    return g;
  }

  noise(dest, { at = 0, dur = 0.1, freq = 800, q = 1, type = 'bandpass', gain = 0.5, sweep = 0, attack = 0.005 }) {
    const c = this.ctx, t = c.currentTime + at;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.linearRampToValueAtTime(freq + sweep, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  tone(dest, { at = 0, dur = 0.2, freq = 440, to = null, type = 'sine', gain = 0.3, attack = 0.01 }) {
    const c = this.ctx, t = c.currentTime + at;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.linearRampToValueAtTime(to, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }

  play(name, sp = { gain: 1, pan: 0, muffle: false }, arg) {
    if (!this.ctx || this.muted || sp.gain < 0.01) return;
    const d = this.out(sp);
    const N = (o) => this.noise(d, o), T = (o) => this.tone(d, o);
    switch (name) {
      case 'step': {
        const s = arg || 'wood';
        if (sp.bare && (s === 'wood' || s === 'stairs' || s === 'tile')) { N({ freq: 130, type: 'lowpass', gain: 0.75, dur: 0.1 }); if (s === 'stairs') N({ freq: 300, q: 4, gain: 0.25, dur: 0.12 }); break; }
        if (s === 'wood' || s === 'stairs') { N({ freq: 180, q: 1.2, gain: 0.9, dur: 0.09 }); N({ freq: 900, gain: 0.12, dur: 0.04 }); if (s === 'stairs') N({ freq: 320, q: 4, gain: 0.4, dur: 0.14 }); }
        else if (s === 'tatami') { N({ freq: 380, type: 'lowpass', gain: 0.42, dur: 0.1 }); N({ freq: 3600, q: 0.7, gain: 0.05, dur: 0.12, attack: 0.03 }); } else if (s === 'carpet') N({ freq: 260, type: 'lowpass', gain: 0.4, dur: 0.12 });
        else if (s === 'tile') { N({ freq: 1500, q: 2, gain: 0.3, dur: 0.035 }); N({ freq: 420, gain: 0.35, dur: 0.06 }); }
        else if (s === 'gravel') for (let i = 0; i < 5; i++) N({ at: i * 0.022, freq: 2200 + Math.random() * 2500, q: 2, gain: 0.45, dur: 0.05 });
        else if (s === 'grass') N({ freq: 2500, q: 0.6, gain: 0.18, dur: 0.1 });
        else N({ freq: 650, q: 1.5, gain: 0.5, dur: 0.06 });
        break;
      }
      // ---------- 体と物 ----------
      case 'jump': N({ freq: 420, q: 0.7, gain: 0.3, dur: 0.12, sweep: 500, attack: 0.03 }); break;
      case 'land': N({ freq: arg === 'grass' ? 700 : 170, type: 'lowpass', gain: 1.0, dur: 0.13 }); N({ freq: 800, gain: 0.14, dur: 0.05 }); break;
      case 'thud': T({ freq: 92, to: 42, gain: 0.8, dur: 0.24, attack: 0.004 }); N({ freq: 260, type: 'lowpass', gain: 1.0, dur: 0.16 }); break;
      case 'mantle': N({ freq: 500, q: 0.8, gain: 0.35, dur: 0.16, attack: 0.03 }); N({ at: 0.26, freq: 210, type: 'lowpass', gain: 0.7, dur: 0.12 }); break;
      case 'k_wood': T({ freq: 190 + Math.random() * 50, to: 120, type: 'triangle', gain: 0.5, dur: 0.1, attack: 0.002 }); N({ freq: 750, q: 2, gain: 0.6, dur: 0.055 }); if (arg > 0.5) { N({ at: 0.09, freq: 620, q: 2, gain: 0.4, dur: 0.05 }); T({ at: 0.09, freq: 150, to: 100, type: 'triangle', gain: 0.3, dur: 0.09 }); } break;
      case 'k_metal': for (const [f, a] of [[1240, 0.2], [2130, 0.14], [3370, 0.09]]) T({ freq: f * (0.95 + Math.random() * 0.1), type: 'triangle', gain: a, dur: 0.34, attack: 0.002 }); N({ freq: 2600, q: 1, gain: 0.4, dur: 0.06 }); break;
      case 'k_bike': for (let i = 0; i < 5; i++) { const at = i * 0.055 * (1 + Math.random() * 0.5); T({ at, freq: 900 + Math.random() * 2600, type: 'triangle', gain: 0.2, dur: 0.3, attack: 0.002 }); N({ at, freq: 1800 + Math.random() * 2400, q: 1.5, gain: 0.45, dur: 0.07 }); } T({ at: 0.12, freq: 2900, type: 'triangle', gain: 0.18, dur: 0.6 }); N({ freq: 200, type: 'lowpass', gain: 0.9, dur: 0.16 }); break;
      case 'k_plastic': T({ freq: 330 + Math.random() * 160, to: 240, type: 'triangle', gain: 0.35, dur: 0.07, attack: 0.002 }); N({ freq: 1300, q: 2.5, gain: 0.5, dur: 0.05 }); break;
      case 'k_box': N({ freq: 210, type: 'lowpass', gain: 1.0, dur: 0.14 }); N({ freq: 900, q: 0.6, gain: 0.16, dur: 0.1 }); break;
      case 'k_soft': N({ freq: 240, type: 'lowpass', gain: 0.6, dur: 0.13, attack: 0.012 }); break;
      case 'k_pot': T({ freq: 760 + Math.random() * 120, to: 690, type: 'triangle', gain: 0.3, dur: 0.12, attack: 0.002 }); N({ freq: 1500, q: 3, gain: 0.5, dur: 0.04 }); N({ freq: 220, type: 'lowpass', gain: 0.6, dur: 0.1 }); break;
      case 'crash': N({ freq: 4200, q: 0.5, gain: 1.0, dur: 0.22, attack: 0.002 }); for (let i = 0; i < 11; i++) T({ at: 0.02 + Math.random() * 0.38, freq: 1900 + Math.random() * 4600, type: 'triangle', gain: 0.17, dur: 0.12 + Math.random() * 0.16, attack: 0.002 }); N({ at: 0.1, freq: 2800, q: 1, gain: 0.4, dur: 0.3 }); break;
      case 'paw': N({ freq: 300, type: 'lowpass', gain: 0.35, dur: 0.05 }); break;
      case 'door': N({ freq: 500, q: 0.8, gain: 0.45, dur: 0.35, sweep: 500, attack: 0.08 }); N({ at: 0.3, freq: 200, gain: 0.6, dur: 0.07 }); break;
      case 'slam': N({ freq: 250, q: 0.8, gain: 1.0, dur: 0.18 }); N({ freq: 1500, gain: 0.3, dur: 0.08 }); break;
      case 'quiet': N({ freq: 1200, q: 0.5, gain: 0.04, dur: 0.3, attack: 0.1 }); break;
      case 'creak': T({ freq: 210, to: 330, type: 'sawtooth', gain: 0.14, dur: 0.4, attack: 0.05 }); T({ at: 0.05, freq: 640, to: 560, type: 'sawtooth', gain: 0.05, dur: 0.3 }); break;
      case 'bag': for (let i = 0; i < 9; i++) N({ at: i * 0.028, freq: 3000 + Math.random() * 4000, q: 3, gain: 0.35, dur: 0.04 }); break;
      case 'can': T({ freq: 1900, type: 'triangle', gain: 0.3, dur: 0.25 }); T({ at: 0.09, freq: 2450, type: 'triangle', gain: 0.2, dur: 0.2 }); N({ freq: 3000, gain: 0.3, dur: 0.06 }); break;
      case 'toy': T({ freq: 900, to: 1700, type: 'square', gain: 0.12, dur: 0.14 }); T({ at: 0.16, freq: 1600, to: 800, type: 'square', gain: 0.12, dur: 0.16 }); break;
      case 'block': N({ freq: 2500, q: 5, gain: 0.6, dur: 0.04 }); T({ at: 0.08, freq: 260, to: 140, type: 'sawtooth', gain: 0.2, dur: 0.3 }); break;
      case 'rummage': for (let i = 0; i < 4; i++) N({ at: i * 0.13, freq: 900 + Math.random() * 900, q: 1.5, gain: 0.2, dur: 0.08 }); break;
      case 'take': T({ freq: 1320, gain: 0.14, dur: 0.1 }); T({ at: 0.07, freq: 1980, gain: 0.14, dur: 0.18 }); break;
      case 'locked': N({ freq: 1400, q: 4, gain: 0.6, dur: 0.05 }); N({ at: 0.12, freq: 1300, q: 4, gain: 0.5, dur: 0.05 }); break;
      case 'unlock': T({ freq: 2600, type: 'triangle', gain: 0.12, dur: 0.07 }); N({ at: 0.2, freq: 900, q: 6, gain: 0.8, dur: 0.06 }); break;
      case 'keys': for (let i = 0; i < 8; i++) T({ at: i * 0.07, freq: 2400 + Math.random() * 2000, type: 'triangle', gain: 0.1, dur: 0.09 }); break;
      case 'climb': for (let i = 0; i < 4; i++) N({ at: i * 0.4, freq: arg === 'metal' ? 520 : 260, q: arg === 'metal' ? 7 : 2, gain: 0.45, dur: 0.14 }); break;
      case 'voice': {
        const base = arg === 'father' ? 130 : arg === 'child' ? 330 : arg === 'gran' ? 210 : arg === 'passer' ? 150 : 240;
        for (let i = 0; i < 6; i++) T({ at: i * 0.11, freq: base * (0.85 + Math.random() * 0.4), to: base * (0.85 + Math.random() * 0.4), type: 'sawtooth', gain: 0.09, dur: 0.1, attack: 0.02 });
        break;
      }
      case 'scream': T({ freq: 700, to: 1500, type: 'sawtooth', gain: 0.2, dur: 0.6 }); T({ at: 0.05, freq: 720, to: 1430, type: 'square', gain: 0.08, dur: 0.55 }); break;
      case 'siren': for (let i = 0; i < 5; i++) { T({ at: i * 0.9, freq: 960, gain: 0.16, dur: 0.45 }); T({ at: i * 0.9 + 0.45, freq: 770, gain: 0.16, dur: 0.45 }); } break;
      case 'meow': T({ freq: 620, to: 900, type: 'sawtooth', gain: 0.09, dur: 0.25, attack: 0.05 }); T({ at: 0.22, freq: 880, to: 480, type: 'sawtooth', gain: 0.09, dur: 0.35 }); break;
      case 'car': N({ freq: 90, type: 'lowpass', gain: 1.0, dur: 3.5, attack: 1.2 }); T({ freq: 60, to: 45, type: 'sawtooth', gain: 0.15, dur: 3.4, attack: 1 }); N({ at: 3.9, freq: 300, gain: 0.8, dur: 0.15 }); break;
      case 'chime': T({ freq: 660, gain: 0.3, dur: 0.6 }); T({ at: 0.45, freq: 523, gain: 0.3, dur: 0.9 }); break;
      case 'flush': N({ freq: 700, q: 0.5, gain: 0.5, dur: 2.6, attack: 0.2, sweep: -400 }); break;
      case 'water': for (let i = 0; i < 6; i++) N({ at: i * 0.16, freq: 900 + Math.random() * 1500, q: 1, gain: 0.12, dur: 0.25, attack: 0.05 }); break;
      case 'tv': for (let i = 0; i < 4; i++) T({ at: i * 0.17, freq: 220 + Math.random() * 500, type: 'triangle', gain: 0.05, dur: 0.14 }); break;
      case 'ring': for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) T({ at: k * 0.55 + i * 0.033, freq: i % 2 ? 1180 : 940, type: 'triangle', gain: 0.17, dur: 0.05 }); break;
      case 'alarm': for (let k = 0; k < 4; k++) for (let i = 0; i < 3; i++) T({ at: k * 0.42 + i * 0.09, freq: 2100, type: 'square', gain: 0.1, dur: 0.06 }); break;
      case 'melody': [784, 659, 698, 587, 659, 784, 1047].forEach((f, i) => T({ at: i * 0.21, freq: f, type: 'triangle', gain: 0.2, dur: 0.3 })); break;
      case 'ding': T({ freq: 2350, gain: 0.35, dur: 1.1 }); T({ freq: 4700, gain: 0.08, dur: 0.5 }); break;
      case 'rin': T({ freq: 1310, gain: 0.26, dur: 3.2 }); T({ freq: 2630, gain: 0.08, dur: 2.2 }); T({ at: 0.01, freq: 1316, gain: 0.16, dur: 3.0 }); break;
      case 'bell': for (const k of [0, 0.22]) for (let i = 0; i < 4; i++) T({ at: k + i * 0.035, freq: 2900 + (i % 2) * 260, type: 'triangle', gain: 0.17, dur: 0.16 }); break;
      case 'bark': for (const k of [0, 0.32, 0.6]) { T({ at: k, freq: 420, to: 210, type: 'sawtooth', gain: 0.3, dur: 0.14 }); N({ at: k, freq: 900, q: 1, gain: 0.45, dur: 0.11 }); } break;
      case 'hum': T({ freq: 128, type: 'sawtooth', gain: 0.05, dur: 1.3, attack: 0.2 }); N({ freq: 700, q: 1.5, gain: 0.06, dur: 1.3, attack: 0.2 }); break;
      case 'purr': for (let i = 0; i < 14; i++) N({ at: i * 0.055, freq: 130, type: 'lowpass', gain: 0.45, dur: 0.045 }); break;
      case 'stone': N({ freq: 2100, q: 6, gain: 0.8, dur: 0.03 }); N({ at: 0.13, freq: 1900, q: 6, gain: 0.45, dur: 0.03 }); N({ at: 0.21, freq: 2300, q: 6, gain: 0.25, dur: 0.03 }); break;
      case 'throw': N({ freq: 700, q: 0.8, gain: 0.16, dur: 0.2, sweep: 900, attack: 0.05 }); break;
      case 'pip': T({ freq: arg || 1900, type: 'triangle', gain: 0.22, dur: 0.07 }); if (!arg) T({ at: 0.13, freq: 1900, type: 'triangle', gain: 0.22, dur: 0.07 }); break;
      case 'buzz': for (const k of [0, 0.28]) { T({ at: k, freq: 185, type: 'square', gain: 0.2, dur: 0.22 }); T({ at: k, freq: 192, type: 'sawtooth', gain: 0.16, dur: 0.22 }); } break;
      case 'paper': N({ freq: 3400, q: 0.7, gain: 0.35, dur: 0.12, sweep: -900 }); N({ at: 0.11, freq: 2600, q: 0.7, gain: 0.26, dur: 0.14, sweep: 700 }); break;
      case 'chain': for (let i = 0; i < 3; i++) N({ at: i * 0.09, freq: 3100, q: 7, gain: 0.16, dur: 0.018 }); break;
      case 'clang': N({ freq: 900, q: 5, gain: 0.8, dur: 0.12 }); T({ freq: 1240, to: 1180, type: 'triangle', gain: 0.18, dur: 0.4 }); break;
      case 'engine': for (let i = 0; i < 5; i++) T({ at: i * 0.13, freq: 150, to: 105, type: 'sawtooth', gain: 0.2, dur: 0.11 }); T({ at: 0.7, freq: 48, to: 96, type: 'sawtooth', gain: 0.34, dur: 0.55, attack: 0.05 }); N({ at: 0.7, freq: 170, type: 'lowpass', gain: 1.0, dur: 0.9, attack: 0.05 }); T({ at: 1.2, freq: 62, type: 'sawtooth', gain: 0.2, dur: 0.6 }); break;
      case 'motor': { const f = 52 + (arg || 0) * 11; T({ freq: f, to: f * 1.12, type: 'sawtooth', gain: 0.18, dur: 1.0, attack: 0.12 }); N({ freq: 130 + (arg || 0) * 26, type: 'lowpass', gain: 0.6, dur: 1.0, attack: 0.12 }); break; }
      case 'click': N({ freq: 2400, q: 3, gain: 0.45, dur: 0.025 }); break;
      case 'breaker': N({ freq: 380, q: 1.5, gain: 1.0, dur: 0.07 }); N({ freq: 2600, q: 3, gain: 0.45, dur: 0.03 }); T({ at: 0.05, freq: 110, to: 45, type: 'triangle', gain: 0.3, dur: 0.5 }); break;
      case 'eat': for (let i = 0; i < 4; i++) N({ at: i * 0.2, freq: 500 + Math.random() * 300, q: 2, gain: 0.2, dur: 0.07 }); break;
      case 'drink': for (let i = 0; i < 4; i++) T({ at: i * 0.24, freq: 170, to: 330, gain: 0.25, dur: 0.12 }); break;
      case 'pianica': for (const f of [349, 440, 466, 587]) { T({ freq: f, type: 'square', gain: 0.07, dur: 0.95, attack: 0.05 }); T({ freq: f * 1.004, type: 'sawtooth', gain: 0.05, dur: 0.95, attack: 0.05 }); } break;
      case 'snore': N({ freq: 240, q: 2.2, gain: 0.3, dur: 0.95, attack: 0.5, sweep: 130 }); break;
      case 'train': for (const k of [0, 0.16, 0.5, 0.66]) N({ at: k, freq: 210, q: 1.6, gain: 0.55, dur: 0.09 }); break;
      case 'imo': { let at = 0; for (const [f, to, d2] of [[392, 440, 0.5], [440, 440, 0.55], [523, 440, 0.9], [440, 392, 0.45], [392, 330, 1.3]]) { T({ at, freq: f, to, type: 'triangle', gain: 0.22, dur: d2, attack: 0.06 }); at += d2 * 0.92; } break; }
      case 'bird': for (let i = 0; i < 3; i++) T({ at: i * 0.14, freq: 3200 + Math.random() * 900, to: 2600, gain: 0.07, dur: 0.09 }); break;
      case 'crow': for (const k of [0, 0.55]) T({ at: k, freq: 640, to: 520, type: 'sawtooth', gain: 0.07, dur: 0.38, attack: 0.05 }); break;
      case 'cricket': for (let i = 0; i < 6; i++) T({ at: i * 0.05, freq: 4300, gain: 0.035, dur: 0.035 }); break;
      case 'heart': T({ freq: 58, gain: 0.7, dur: 0.12 }); T({ at: 0.18, freq: 50, gain: 0.5, dur: 0.12 }); break;
      case 'gasp': N({ freq: 1500, q: 1, gain: 0.5, dur: 0.45, attack: 0.15 }); break;
    }
  }
}
