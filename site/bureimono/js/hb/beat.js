// リズムの拍と曲（自作。すべて合成）。時計は performance.now。音は、少し先まで AudioContext に予約する
import { audio } from '../audio.js';

const hz = n => 440 * 2 ** ((n - 69) / 12);
/** ならす道具。t は AudioContext の時刻 */
function kit(ctx, out) {
  const nb = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const env = (t, v, len) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(out); return g; };
  const osc = (t, f, len, v, type = 'sine', to) => { const o = ctx.createOscillator(), g = env(t, v, len); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len * 0.8); o.connect(g); o.start(t); o.stop(t + len + 0.02); o.onended = () => { o.disconnect(); g.disconnect(); }; };
  const hiss = (t, f, len, v, type = 'highpass') => { const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = env(t, v, len); s.buffer = nb; q.type = type; q.frequency.value = f; s.connect(q).connect(g); s.start(t, Math.random() * 0.3); s.stop(t + len + 0.02); s.onended = () => { s.disconnect(); q.disconnect(); g.disconnect(); }; };
  return {
    kick: (t, v = 1) => { osc(t, 170, 0.16, 0.5 * v, 'sine', 62); osc(t, 330, 0.05, 0.16 * v, 'triangle', 150); },
    clap: (t, v = 1) => { for (const e of [0, 0.012, 0.026]) hiss(t + e, 1500, 0.09, 0.16 * v, 'bandpass'); }, hat: (t, v = 1) => hiss(t, 7500, 0.035, 0.07 * v),
    bass: (t, n, len) => { osc(t, hz(n), len, 0.2, 'triangle'); osc(t, hz(n + 12), len * 0.6, 0.07, 'sine'); }, pluck: (t, n, v = 0.1, len = 0.22) => { osc(t, hz(n), len, v, 'triangle'); osc(t, hz(n) * 4, len * 0.25, v * 0.3); },
    /** 合図：木琴ふうの、はっきりした音 */ cue: (t, n, v = 0.3) => { osc(t, hz(n), 0.26, v); osc(t, hz(n) * 3.93, 0.07, v * 0.4); hiss(t, 2600, 0.012, v * 0.4, 'bandpass'); },
    /** 押して、合った時 */ hit: (t, n) => { osc(t, hz(n), 0.42, 0.32); osc(t, hz(n + 4), 0.4, 0.2); osc(t, hz(n + 7), 0.4, 0.2); osc(t, hz(n + 12), 0.5, 0.16, 'triangle'); hiss(t, 1800, 0.07, 0.2, 'bandpass'); }, near: (t, n) => { osc(t, hz(n), 0.3, 0.28); osc(t, hz(n + 7), 0.25, 0.12); }, miss: t => { osc(t, 210, 0.22, 0.24, 'sawtooth', 120); },
  };
}
const CH = [[48, [64, 67, 72]], [45, [64, 69, 72]], [41, [65, 69, 72]], [43, [65, 67, 71]]]; // C Am F G

/** 拍の時計。seek(秒) でその場所へ。plan＝[{ at 秒, fn(kit, t) }]（時間順） */
export function makeBeat() {
  let t0 = performance.now(), stop = 0, plan = [], i = 0, K = null, bus = null, last = 0; const lat = () => { const c = audio.ctx; return c ? Math.min(0.25, c.outputLatency || c.baseLatency || 0) : 0; };
  const B = {
    get t() { return ((stop || performance.now()) - t0) / 1000; }, set plan(p) { plan = p.sort((a, b) => a.at - b.at); i = 0; },
    seek(s) { t0 = performance.now() - s * 1000; stop = 0; for (i = 0; i < plan.length && plan[i].at < s; i++); B.hush(); }, pause() { if (!stop) { stop = performance.now(); B.hush(); } }, get paused() { return !!stop; },
    /** 予約した音を、すぐ止める */ hush() { if (!bus) return; const b = bus, c = audio.ctx; b.gain.setTargetAtTime(0, c.currentTime, 0.01); setTimeout(() => b.disconnect(), 120); bus = K = null; },
    kit() { const c = audio.ctx; if (!c || c.state !== 'running' || audio.muted) return null; if (!K || K.c !== c) { bus = c.createGain(); bus.gain.value = 0.95; bus.connect(audio.bus); K = Object.assign(kit(c, bus), { c }); } return K; },
    /** 毎コマ呼ぶ。0.25秒先までの音を予約する */
    tick() { if (stop) return; const now = B.t, k = B.kit(), L = lat(); for (; i < plan.length && plan[i].at < now + 0.25 + L; i++) { const wait = plan[i].at - now - L; if (k && wait > -0.05) plan[i].fn(k, k.c.currentTime + Math.max(0.003, wait)); } last = now; void last; },
    /** いますぐ */ now(f) { const k = B.kit(); if (k) f(k, k.c.currentTime + 0.002); }, stop() { stop = performance.now(); plan = []; B.hush(); },
  }; return B;
}
/** 伴奏：b0 拍めから n 拍ぶん。sec(拍) → 秒。quiet＝お題を読む間は、ひかえめ */
export function backing(out, sec, b0, n, quiet) {
  for (let b = 0; b < n; b++) { const at = b0 + b, bar = Math.floor(b / 4), [root, ch] = CH[bar % 4], q = b % 4, spb = sec(at + 1) - sec(at); const put = (o, fn) => out.push({ at: sec(at + o), fn });
    put(0, (k, t) => { if (q % 2 === 0) k.kick(t, quiet ? 0.6 : 1); else k.clap(t, quiet ? 0.4 : 0.75); k.hat(t, 0.7); }); put(0.5, (k, t) => k.hat(t, 1));
    put(0, (k, t) => { if (q % 2 === 0) k.bass(t, q === 2 ? root + 7 : root, spb * 0.8); else for (const m of ch) k.pluck(t, m, 0.045); }); if (!quiet && q === 3) put(0.5, (k, t) => k.bass(t, root + 5, spb * 0.4)); if (q === 3 && bar % 4 === 3) for (const e of [0.25, 0.5, 0.75]) put(e, (k, t) => k.clap(t, 0.35 + e * 0.4)); }
}
