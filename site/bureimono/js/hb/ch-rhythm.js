// リズムでマナー：1回1分ちょっと。合図の3拍を聞いて、4拍めで画面を押すだけのミニゲームを、5つ続けてやる
//   GAME = { id, pt 要所, cmd 大きな命令, hint 押す所, best 決まった時の字, taps:[押す拍], build(R), frame(p, hit, dt), hit(q, p) }
//   p＝1回分の中の時間。0・1・2 が合図、3 が押す所、4 で次の回。q＝'best' ぴったり | 'ok' | 'early' | 'late'
//   命令（8拍・止まった絵を見る）→ 5回（ゆっくり2回、速く2回、ゆっくり1回）→ 結果（4拍）。止めたら、そのミニゲームの頭から
import { THREE, G as Geo, group, part } from '../toon.js';
import { E, TY } from './engine.js';
import { GC } from './dine.js';
import * as T from './table.js';
import { audio } from '../audio.js';
import { snd } from './sound.js';
import { fewest } from './guide.js';
import { makeBeat, backing } from './beat.js';

const C = [0, -5.86]; // 皿の場所。いつもより少し奥（下の合図に、かくれないように）
const V = THREE.Vector3, PI = Math.PI, lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const EYE = { p: [0, -5.27], h: 1.2, pitch: -0.4 }, NEAR = { p: [0, -5.42], h: 1.14, pitch: -0.48 }, /* NEAR＝手もとを大きく見る */ BPM = 108, REPS = [[0, 1], [4, 1], [8, 0.5], [10, 0.5], [12, 1]], CMD = 8, PLAY = 16, OUT = 4, LEN = CMD + PLAY + OUT, COUNT = 5; // REPS＝[何拍めから, 合図の間（拍）]
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** 合図の拍に「着く」動き：n-0.5 から n の間に動いて、n で止まる */
const land = p => { const n = Math.floor(p), f = p - n; return n + smooth((f - 0.45) / 0.55); };
const hnd = (side, p, o = {}) => E.handAt(side, p, { s: 0.5, ...o }); // 手もとがかくれないよう、小さめ
let R = null, X = null; // R＝いまの1回分の、舞台と物

// ================================================================ 部品
const at = (o, x, y, z, ry = 0) => { R.g.add(o); o.position.set(x, y, z); o.rotation.set(0, ry, 0); return o; };
const q1 = new THREE.Quaternion(), eu = new THREE.Euler(), v = new V();
/** 食器の先を p（世界）に向けて、手に持つ */
function hold(o, p, pitch = -0.45, yaw = 0.42) { eu.set(pitch, yaw, 0, 'YXZ'); q1.setFromEuler(eu); o.quaternion.copy(q1); v.set(0, 0.008, -0.075).applyQuaternion(q1); o.position.set(p[0] - v.x, p[1] - v.y - TY, p[2] - v.z); v.set(0, 0, 0.1).applyQuaternion(q1); hnd('R', [o.position.x + v.x, o.position.y + TY + v.y, o.position.z + v.z], { curl: 0.85, thumb: 0.8 }); }
/** 皿の上に、柄を時計の clock 時へ */
function lay(o, clock, off = 0) { const a = clock / 12 * 2 * PI, s = Math.sin(a), c = -Math.cos(a); o.position.set(C[0] + s * 0.075 + c * off, 0.02, C[1] + c * 0.075 - s * off); o.rotation.set(0, Math.atan2(s, c), 0); }
const mix3 = (a, b, k) => a.map((n, i) => lerp(n, b[i], k)), walk = (P, p) => { p = clamp(p, 0, P.length - 1); const i = Math.min(P.length - 2, Math.floor(p)); return mix3(P[i], P[i + 1], p - i); };
const bits = [];
/** 小さな粒を、とばす */
function spray(from, to, n, color, size = 0.008, sec = 0.7) { for (let i = 0; i < n; i++) { const m = part(null, Geo.sphere(size * (0.6 + Math.random() * 0.8), 6), color, { line: 0.4 }); R.g.add(m); const a = [from[0], from[1] - TY, from[2]], b = [to[0] + (Math.random() - 0.5) * 0.35, to[1] - TY + (Math.random() - 0.5) * 0.25, to[2]]; bits.push({ m, a, b, t: 0, sec: sec * (0.7 + Math.random() * 0.6), h: 0.08 + Math.random() * 0.12 }); } }
const guest = () => X.cast.guest, face = m => { const d = guest(); d.mood = m; R.faceT = 0.9; }, stare = () => { const L = X.cast.others.filter(d => d.on && d.root.visible); for (const d of L) { d.eye = new V(0, 1.2, -5.2); d.mood = 'shock'; } R.stareT = 1.1; };
const pop = (t, k = 'gag') => { R.pop = { t, k }; }, sfx = (n, o) => audio.play(n, o), fx = (n, o) => snd.play?.(n, o);
const tilt = (yaw, pitch) => { R.yaw = yaw; R.pitch = pitch; };

// ================================================================ ミニゲーム
const GAMES = [
  { id: 'tidy', cam: NEAR, pt: 'm.finish', cmd: 'カトラリーを、そろえろ！', hint: 'ナイフが、フォークの となりに来たら', best: 'ぴたっ！', taps: [3],
    build() { this.dish = group(R.g); const p = T.plate(null, 'main'); this.dish.add(p); p.position.set(C[0], 0.004, C[1]); this.fork = T.cutlery('fork'); this.knife = T.cutlery('knife'); this.dish.add(this.fork, this.knife); const c = T.spill(0x8a3a24, 0.035); this.dish.add(c); c.position.set(-0.03, 0.013, C[1] - 0.03); c.grow?.(1); },
    rest() { this.end = null; }, frame(p, h) { lay(this.fork, 4, -0.012); const e = h ? this.end : 10 + Math.max(0, land(p)) * 2; lay(this.knife, e, 0.012); this.knife.position.y = h ? 0.02 : 0.03; const go = p > 3.45 && h ? smooth((p - 3.45) / 0.4) : 0, come = p < 0 ? 0 : smooth(1 - (p + 0) / 0.4); this.dish.position.set(-0.9 * go + (R.first ? 0 : 0.9 * come), 0, 0); },
    hit(q, p) { const g = q === 'best' || q === 'ok'; this.end = g ? 4 : q === 'early' ? 2.4 : 5.9; fx('forkPut', { volume: 1 }); if (!g) { pop(q === 'early' ? 'バラッ！' : 'ガチャン!!'); face('shock'); } } },
  { id: 'soup', cam: NEAR, pt: 'm.soup', cmd: '音を立てずに、飲め！', hint: 'スプーンが、口に着いたら', best: 'しーん…', taps: [3],
    build() { this.plate = at(T.soup('potage'), C[0], 0.004, C[1]); this.sp = T.cutlery('soupspoon'); R.g.add(this.sp); this.sip = T.sip('potage'); this.sp.carry(this.sip); },
    frame(p, h) { const m = E.seen(0.02, -0.12, 0.34), a = [C[0] - 0.03, TY + 0.03, C[1] + 0.05], P = [a, [C[0] + 0.02, TY + 0.05, C[1] - 0.05], mix3([C[0], TY + 0.12, C[1] + 0.03], m, 0.45), m], k = h ? 3 - smooth((p - h.p - 0.25) / 0.5) * 3 : clamp(land(p), 0, 3); hold(this.sp, walk(P, k), lerp(-0.45, -0.1, k / 3)); this.sip.visible = !h && p > 0.4; },
    hit(q) { if (q === 'best' || q === 'ok') { fx('sipQuiet'); return; } fx('slurp', { volume: 1.2 }); pop(q === 'early' ? 'ぽたぽた…' : 'ズズズーッ!!'); if (q === 'early') { const s = T.spill(0xe89a4a, 0.04); at(s, 0.1, 0.002, -5.62); s.grow?.(1); } else stare(); face('shock'); } },
  { id: 'toast', pt: 'o.toast', cmd: '目の高さで、止めろ！', hint: 'グラスが、目の高さに来たら', best: '乾杯！', taps: [3],
    build() { this.gl = T.glass('champagne'); R.g.add(this.gl); this.gl.setLevel?.(0.6); this.g2 = T.glass('champagne'); this.g2.setLevel?.(0.6); R.g.add(this.g2); },
    frame(p, h) { const top = E.seen(0.06, 0.0, 0.5), a = [0.13, TY + 0.12, -5.8], P = [a, mix3(a, top, 0.35), mix3(a, top, 0.7), top, mix3(a, top, 1.45)], k = h ? (p > h.p + 0.7 ? lerp(h.k, 0, smooth((p - h.p - 0.7) / 0.5)) : h.k) : clamp(land(p), 0, 4); this.k = k; const w = walk(P, k); this.gl.position.set(w[0], w[1] - 0.13 - TY, w[2]); hnd('R', [w[0], w[1] - 0.09, w[2]], { up: 1, curl: 0.7 }); const g = clamp(k, 0, 3) / 3; this.g2.position.set(-0.19, g * 0.3, -6.25); },
    hit(q, p) { const g = q === 'best' || q === 'ok'; R.h.k = g ? 3 : q === 'late' ? 4 : Math.max(0.5, land(p)); if (g) { face('happy'); return; } if (q === 'late') { pop('自由の女神！'); sfx('clap'); stare(); } else { pop('ひくっ！'); face('sad'); } } },
  { id: 'answer', pt: 'm.mouth', cmd: '飲みこんでから、答えろ！', hint: '「ごくん」の、次', best: '「はい！」', taps: [3],
    build() { this.dish = at(T.dish('beef'), C[0], 0.004, C[1]); },
    frame(p, h) { const s = Math.floor(p); if (s === this.s) return; this.s = s; if (h) return; if (s === 0) { R.say = 'おいしい？'; guest().talk = 0.4; } else if (s === 1) { R.mouth = 'もぐもぐ'; fx('chew', { volume: 0.8 }); } else if (s === 2) { R.mouth = 'ごくん'; sfx('gulp'); } }, rest() { this.s = -9; R.mouth = R.say = ''; },
    hit(q) { R.mouth = ''; R.say = ''; if (q === 'best' || q === 'ok') { face('happy'); return; } if (q === 'early') { pop('「ふぁいっ！」'); const m = E.seen(0, -0.1, 0.25); spray(m, [0, 1.2, -6.6], 16, 0x8a4a30); face('shock'); } else { pop('「…………」'); face('sad'); } } },
  { id: 'sneeze', pt: 't.sneeze', cmd: 'くしゃみは、横を向け！', hint: '「は、は、はっ」の、次', best: 'くしゅん', taps: [3],
    build() { this.dish = at(T.dish('beef'), C[0], 0.004, C[1]); this.cloth = part(null, Geo.round(0.17, 0.17, 0.008, 0.02), 0xdfeaf6, { line: 0.5 }); R.g.add(this.cloth); this.cloth.visible = false; }, rest() { this.s = -9; R.mouth = ''; tilt(0, 0); this.cloth.visible = false; },
    frame(p, h) { const s = Math.floor(p); if (!h) { tilt(0, 0.05 * clamp(land(p), 0, 3)); if (s !== this.s && s >= 0 && s < 3) { this.s = s; R.mouth = ['は…', 'は…', 'はっ…'][s]; sfx('pluck', { volume: 0.4 }); } this.cloth.visible = false; return; } const k = smooth((p - h.p) / 0.18) * (1 - smooth((p - h.p - 0.75) / 0.4)); if (h.good) { tilt(-1.0 * k, -0.12 * k); this.cloth.visible = k > 0.05; const w = E.seen(0.02, -0.13 - (1 - k) * 0.2, 0.33); this.cloth.position.set(w[0], w[1] - TY, w[2]); this.cloth.rotation.set(0.2, E.me.yaw, 0.1); hnd('R', E.seen(0.07, -0.2 - (1 - k) * 0.2, 0.32), { up: 1, curl: 0.5 }); } else tilt(0, -0.3 * k); },
    hit(q) { R.mouth = ''; const g = q === 'best' || q === 'ok'; if (g) { sfx('whoosh', { volume: 0.5 }); return; } sfx('launch'); pop('ハーックション!!'); spray(E.seen(0, -0.08, 0.3), [0, 1.2, -6.7], 26, 0xcfeaf8, 0.011, 0.5); face('shock'); stare(); R.shake = 0.5; } },
  { id: 'phone', cam: NEAR, pt: 'd.silent', cmd: '鳴る前に、切れ！', hint: '3回ふるえた、次', best: 'しずか', taps: [3],
    build() { this.ph = group(R.g); part(this.ph, Geo.round(0.078, 0.155, 0.009, 0.012), 0x2a2f3a, { p: [0, 0.006, 0], r: [-PI / 2, 0, 0], line: 0.5 }); this.lit = part(this.ph, Geo.round(0.068, 0.14, 0.002, 0.008), 0x39404e, { p: [0, 0.0125, 0], r: [-PI / 2, 0, 0], line: 0, flat: true }); this.lit.material = this.lit.material.clone(); this.ph.scale.setScalar(1.5); this.ph.position.set(0, 0, C[1]); },
    frame(p, h) { const s = Math.floor(p), f = p - s, on = !h && s >= 0 && s < 3 && f < 0.45; if (!h && s !== this.s && s >= 0 && s < 3) { this.s = s; sfx('hit', { volume: 0.35 }); } const w = on || h && !h.good && p < h.p + 0.9 ? Math.sin(p * 95) : 0; this.ph.position.x = w * 0.006; this.ph.rotation.y = -0.12 + w * 0.05; this.ph.position.y = Math.abs(w) * 0.004; this.lit.material.color.set(h?.good ? 0x20242c : on || h ? 0xfff3c4 : 0x39404e); const d = h ? smooth(1 - (p - h.p) / 0.5) : 0, r = [0.02 + (1 - d) * 0.13, TY + 0.035 + (1 - d) * 0.07, C[1] + 0.06 + (1 - d) * 0.05]; hnd('R', r, { point: 1, curl: 0.85 }); }, rest() { this.s = -9; },
    hit(q) { if (q === 'best' || q === 'ok') { sfx('tap'); return; } if (q === 'late') fx('phoneRing', { volume: 0.7 }); pop(q === 'late' ? 'プルルルル!!' : 'まだ！'); face('shock'); if (q === 'late') { stare(); setTimeout(() => snd.stop?.('phoneRing'), 700); } } },
  { id: 'bread', cam: NEAR, pt: 'm.bread', cmd: 'ちぎって、食べろ！', hint: '「ちぎって、ぱくっ」で、2回', best: 'ぱくっ', taps: [2, 3],
    build() { this.pl = at(T.plate(0.12, 'bread'), C[0], 0.004, C[1]); this.fresh(); }, fresh() { this.b?.removeFromParent(); this.pc?.removeFromParent(); this.b = at(T.bread(), C[0], 0.018, C[1]); this.b.scale.setScalar(1.6); this.pc = null; }, rest(i) { if (i) this.fresh(); this.ok = 0; },
    frame(p, h, hs) { const t = hs[0], e = hs[1]; if (this.pc) { const m = E.seen(0.02, -0.15, 0.3), a = [C[0] - 0.05, TY + 0.09, C[1] + 0.02], k = e ? smooth((p - e.p) / 0.2) : 0, w = mix3(a, m, 0.35 + 0.65 * k); this.pc.position.set(w[0], w[1] - TY, w[2]); this.pc.visible = !(e && p > e.p + 0.22); hnd('L', [w[0] - 0.02, w[1] - 0.01, w[2] + 0.02], { curl: 0.8 }); } const n = p >= 0 && p < 2 && !t ? Math.abs(Math.sin(clamp(p % 1 / 0.5) * PI)) : 0; this.b.position.y = 0.018 + n * 0.012; hnd('R', [C[0] + 0.12, TY + 0.03 + n * 0.012, C[1] + 0.06], { curl: 0.7 }); },
    hit(q, p, i) { const g = q === 'best' || q === 'ok'; if (i === 0) { if (g) { this.pc = this.b.tear(0); if (this.pc) { R.g.add(this.pc); this.pc.scale.setScalar(1.6); } fx('breadTear'); } else { this.b.bite?.(); pop('がぶっ!!'); fx('chew'); face('shock'); } } else if (g && this.pc) fx('chew'); else if (!g) { pop(this.pc ? 'ぽろっ' : 'がぶがぶ!!'); face('shock'); } } },
];

// ================================================================ 画面（文字）
function layer() {
  const root = document.getElementById('hb-root'), e = document.createElement('div'); e.className = 'hb-rt'; root.append(e); root.classList.add('hb-rhythm');
  e.innerHTML = '<div class="tap"></div><div class="top"><b class="no"></b><h2></h2></div><div class="sayb"></div><div class="mouth"></div><div class="pop"></div><div class="foot"><p class="hint"></p><div class="dots"><i></i><i></i><i></i><i></i></div><div class="marks"></div></div><div class="sheet" hidden></div>';
  const $ = s => e.querySelector(s), memo = {}, set = (s, t) => { if (memo[s] !== t) { memo[s] = t; $(s).innerHTML = t; $(s).hidden = !t; } }; return { e, $, set, again(s) { const n = $(s); n.style.animation = 'none'; void n.offsetWidth; n.style.animation = ''; }, off() { e.remove(); root.classList.remove('hb-rhythm'); } };
}
const BEST = 'bureimono.hb.rhythm', best = () => { try { return +localStorage.getItem(BEST) || 0; } catch { return 0; } };

/** 札を出して、押すまで待つ。返り値は押したボタンの data-k */
function sheet(U, html, cls = '') { const s = U.$('.sheet'); s.className = `sheet ${cls}`; s.innerHTML = html; s.hidden = false; s.scrollTop = 0; const born = performance.now(); let r = null; s.onclick = ev => { const b = ev.target.closest('[data-k]'); if (!b || performance.now() - born < 300) return; sfx('tap'); r = b.dataset.k; }; return E.until(() => r).then(() => { s.hidden = true; s.onclick = null; return r; }); }

// ================================================================ 1回分
async function session(U, beat) {
  const ids = globalThis.RT?.map(k => 'rt.' + k) /* 試験用 */ ?? fewest(GAMES.map(g => 'rt.' + g.id), COUNT), list = GAMES.filter(g => ids.includes('rt.' + g.id)).sort(() => Math.random() - 0.5); { const i = list.findIndex(g => g.taps.length === 1); if (i > 0) [list[0], list[i]] = [list[i], list[0]]; } // はじめは、1回押すだけの物から
  try { const S = JSON.parse(localStorage.getItem('bureimono.hb.seen')) ?? {}; for (const g of list) S['rt.' + g.id] = (S['rt.' + g.id] ?? 0) + 1; localStorage.setItem('bureimono.hb.seen', JSON.stringify(S)); } catch { try { localStorage.setItem('bureimono.hb.seen', JSON.stringify(Object.fromEntries(list.map(g => ['rt.' + g.id, 1])))); } catch { /* 保存できなくても遊べる */ } }
  // 時間の表：ゲームごとに、少しずつ速くなる
  const plan = [], S = []; let t = 0.6; list.forEach((g, n) => { const spb = 60 / (BPM + n * 5), s0 = t, sec = b => s0 + b * spb; S.push({ g, s0, spb, hits: [], end: sec(LEN) }); backing(plan, sec, 0, CMD, true); backing(plan, sec, CMD, PLAY, false); backing(plan, sec, CMD + PLAY, OUT, true); for (const [b, u] of REPS) for (let c = 0; c < 4; c++) if (!g.taps.includes(c)) plan.push({ at: sec(CMD + b + c * u), fn: (k, w) => k.cue(w, 72 + [0, 2, 4][c]) }); t = sec(LEN); });
  beat.plan = plan; beat.seek(0); let n = -1, rep = -1, G = null, done = false, was = 0, marks = []; const taps = [];
  const down = e => { if (e.target.closest?.('.sheet:not([hidden]),.hb-tools,button')) return; e.preventDefault?.(); taps.push(beat.t); }; U.e.addEventListener('pointerdown', down); const key = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) taps.push(beat.t); } }; addEventListener('keydown', key);
  const clear = () => { bits.length = 0; for (const o of [...R.g.children]) o.removeFromParent(); R.h = null; R.hs = []; R.pop = R.mouth = R.say = ''; R.yaw = R.pitch = R.shake = 0; guest().mood = 'calm'; };
  const open = i => { n = i; G = S[i]; G.hits = []; rep = -1; marks = []; clear(); R.first = true; { const c = G.g.cam ?? EYE; E.me.x = c.p[0]; E.me.z = c.p[1]; E.me.h = c.h; } G.g.build(); G.g.rest?.(0); U.set('.no', `${i + 1}／${COUNT}`); U.set('h2', esc(G.g.cmd)); U.set('.hint', `<b>${esc(G.g.hint)}</b>、画面をタップ`); U.$('.top').className = 'top big'; U.again('.top'); U.set('.marks', ''); U.set('.pop', ''); };
  /** 押した（か、押さなかった）。i＝何回めの押す所か */
  const judge = (i, q, p) => { const h = { q, p, good: q === 'best' || q === 'ok' }; R.hs[i] = R.h = h; if (G.g.taps.length > 1) R.h = R.hs[G.g.taps.length - 1] ?? null; else R.h = h; const keep = R.h; R.h = h; G.g.hit(q, p, i); R.h = keep; G.hits.push(q); marks.push(q); beat.now((k, w) => h.good ? q === 'best' ? k.hit(w, 67 + (i ? 5 : 0)) : k.near(w, 67) : k.miss(w)); if (h.good) { const last = i === G.g.taps.length - 1; R.pop = last ? { t: G.g.best, k: q === 'best' ? 'nice' : 'okk' } : R.pop; } else if (!R.pop) R.pop = { t: q === 'early' ? '早い！' : 'おそい！', k: 'gag' }; U.set('.marks', marks.map(m => `<i class="${m}"></i>`).join('')); };
  const tick = () => {
    if (E.paused) { beat.pause(); return done; } if (beat.paused) { beat.seek(S[Math.max(0, n)].s0); open(Math.max(0, n)); was = beat.t; taps.length = 0; return false; } // とめて、もどったら、このミニゲームの頭から
    beat.tick(); const now = beat.t, dt = clamp(now - was, 0, 0.1); was = now; if (n < 0) open(0); else if (now >= G.end) { if (n === S.length - 1) { done = true; return true; } open(n + 1); }
    const b = (now - G.s0) / G.spb - CMD; // このゲームの、遊び始めからの拍
    U.$('.top').classList.toggle('big', b < -0.6); let k = -1; for (let i = 0; i < REPS.length; i++) if (b >= REPS[i][0] - 0.02) k = i; if (b >= PLAY) k = REPS.length;
    if (k !== rep && k >= 0 && k < REPS.length) { rep = k; R.hs = []; R.h = null; R.pop = ''; R.first = k === 0; G.g.rest?.(k); }
    const [b0, u] = REPS[clamp(rep, 0, REPS.length - 1)], p = rep < 0 ? -0.5 : (b - b0) / u, us = u * G.spb;
    // 押したかを見る
    while (taps.length) { const tp = taps.shift(); if (E.auto) continue; if (rep < 0 || rep >= REPS.length) continue; const pp = ((tp - G.s0) / G.spb - CMD - b0) / u, i = G.g.taps.findIndex((_, j) => !R.hs[j]); if (i < 0) continue; const d = (pp - G.g.taps[i]) * us; if (d < -Math.max(0.42, us * 0.9)) continue; /* 早すぎる押しは、数えない */ judge(i, Math.abs(d) <= 0.075 ? 'best' : Math.abs(d) <= 0.16 ? 'ok' : d < 0 ? 'early' : 'late', pp); }
    if (rep >= 0 && rep < REPS.length) G.g.taps.forEach((a, i) => { if (R.hs[i]) return; if (E.auto === 'ok' && p >= a) judge(i, 'best', p); else if (E.auto === 'mix' && p >= a - 0.1) judge(i, ['best', 'ok', 'early', 'late'][Math.random() * 4 | 0], p); else if ((p - a) * us > Math.min(0.2, us * 0.75)) judge(i, 'late', p); });
    if (rep < REPS.length || b < PLAY + 0.2) G.g.frame(p, R.h, R.hs, dt);
    // 画面
    const sh = R.shake > 0 ? (R.shake -= dt, Math.sin(now * 70) * 0.02) : 0; E.me.yaw = R.yaw + sh; E.me.pitch = (G.g.cam ?? EYE).pitch + R.pitch + sh; if (R.faceT > 0 && (R.faceT -= dt) <= 0) guest().mood = 'calm'; if (R.stareT > 0 && (R.stareT -= dt) <= 0) for (const d of X.cast.others) { d.eye = null; d.mood = 'calm'; }
    for (let i = bits.length; i--;) { const q = bits[i]; q.t += dt / q.sec; if (q.t >= 1) { q.m.removeFromParent(); bits.splice(i, 1); continue; } const w = mix3(q.a, q.b, q.t); q.m.position.set(w[0], w[1] + Math.sin(q.t * PI) * q.h, w[2]); }
    U.set('.sayb', R.say ? esc(R.say) : ''); U.set('.mouth', R.mouth ? esc(R.mouth) : ''); const P = R.pop; if (P !== U.p) { U.p = P; U.set('.pop', P ? `<span class="${P.k}">${esc(P.t)}</span>` : ''); if (P) U.again('.pop'); }
    const D = U.$('.dots'), on = p >= -0.02 && p < 4 && rep >= 0 && rep < REPS.length ? Math.floor(p + 0.02) : -1, ks = `${on}|${rep}|${R.hs.map(h => h?.q).join()}|${n}`; if (ks !== U.ks) { U.ks = ks; [...D.children].forEach((o, i) => { const j = G.g.taps.indexOf(i), h = j >= 0 && R.hs[j]; o.className = `${j >= 0 ? 'hit' : ''} ${i <= on && j < 0 ? 'on' : ''} ${h ? h.q : ''} ${j >= 0 && i - 1 === on && !h ? 'next' : ''}`; }); D.classList.toggle('fast', u < 1 && rep >= 0 && rep < REPS.length); }
    if (b >= PLAY && !G.out) { G.out = true; const got = G.hits.filter(q => q === 'best' || q === 'ok').length, P2 = X.P[G.g.pt]; U.set('.hint', `<b>${esc(P2.short)}</b>`); R.pop = { t: got === G.hits.length ? '全部、決まった！' : got > G.hits.length / 2 ? 'よし！' : 'つぎ、いこう！', k: got > G.hits.length / 2 ? 'nice' : 'okk' }; }
    return false;
  };
  try { await E.until(() => { try { return tick(); } catch (e) { console.error(e); E.err = e; done = true; return true; } }); } finally { U.e.removeEventListener('pointerdown', down); removeEventListener('keydown', key); beat.stop(); clear(); tilt(0, 0); for (const s of ['.pop', '.mouth', '.sayb', '.marks', '.hint', '.no', 'h2']) U.set(s, ''); U.p = null; E.me.yaw = 0; E.me.pitch = EYE.pitch; }
  return S;
}
const word = r => r >= 0.95 ? ['店の人が、ひそかに拍手', '満点に近い、なめらかさ'] : r >= 0.8 ? ['リズムのいい客', '見ていて、気持ちがいい'] : r >= 0.55 ? ['おしい客', 'ときどき、にぎやか'] : ['にぎやかな客', 'となりの席も、楽しそうだった'];

export default {
  id: 'rhythm', name: 'リズムでマナー', title: false,
  async start(x) {
    X = x; const { cast, rest } = x, G = cast.guest; E.place('rest', { p: EYE.p, yaw: 0, pitch: EYE.pitch }); E.me.mode = 'still'; E.me.h = EYE.h; rest.set?.('chairMe', 0); rest.set?.('chairGuest', 0); if (!cast.others.some(d => d.on)) cast.seatOthers?.(rest.o.seats ?? []); if (!G.seated) G.sit?.(true);
    R = { g: group(rest.g, [0, TY, 0]), h: null, hs: [], yaw: 0, pitch: 0, shake: 0, pop: '', mouth: '', say: '', faceT: 0, stareT: 0 }; const gp = T.plate(null, 'main'); R.own = group(rest.g, [0, TY, 0]); R.own.add(gp); gp.position.set(GC[0], 0.004, GC[1]);
    const tb = rest.o.table; if (tb?.flowers) tb.flowers.position.set(-0.46, 0, 0); if (tb?.candle) tb.candle.position.set(0.46, 0, 0.02); x.snd.ambience?.('hall'); x.snd.chatter?.(0.35); x.snd.piano?.(false); E.rate = E.clock = 0;
  },
  async run(x) {
    const U = R.U = layer(), beat = R.beat = makeBeat(); x.mem.rhythm = 'back';
    await sheet(U, `<div class="box"><h2>リズムでマナー</h2><p>短いミニゲームを、${COUNT}つ続けます。1分ちょっとで終わります。</p><ol class="how"><li><span class="d3"><i></i><i></i><i></i></span>合図が3つ鳴る</li><li><span class="d1"><i></i></span>その次の拍で、画面をタップ</li></ol><p class="sm">場所はどこでもよい。音を出すと、やりやすいです。${audio.muted ? '（いまは、音が消えています）' : ''}</p><button class="go" data-k="go">はじめる</button></div>`);
    for (;;) {
      const S = await session(U, beat), pts = S.flatMap(s => s.hits).reduce((a, q) => a + (q === 'best' ? 1 : q === 'ok' ? 0.7 : 0), 0), all = S.reduce((a, s) => a + s.hits.length, 0), score = Math.round(pts / Math.max(1, all) * 100), old = best(), [name, sub] = word(score / 100); if (score > old) try { localStorage.setItem(BEST, String(score)); } catch { /* 保存できなくても遊べる */ }
      sfx('clear'); note1(S, score); const r = await sheet(U, `<div class="res"><p class="sc"><strong>${score}</strong>点${score > old && old ? '<em>自己ベスト</em>' : old ? `<small>これまでの最高 ${Math.max(old, score)}点</small>` : ''}</p><h2>${name}</h2><p class="sm">${sub}</p><h3>今日のマナー</h3><ul>${S.map(s => { const P = x.P[s.g.pt], ok = s.hits.filter(q => q === 'best' || q === 'ok').length; return `<li><div class="hd"><b>${esc(P.title)}</b><span>${ok}／${s.hits.length}</span></div><p>${esc(P.why)}</p><p class="do">${esc(P.how)}</p>${P.note ? `<small>${esc(P.note)}</small>` : ''}</li>`; }).join('')}</ul></div><footer><button class="sub" data-k="back">もどる</button><button class="go" data-k="again">もう1回</button></footer>`, 'full');
      if (r !== 'again') return;
    }
  },
  /** 試験用（hb-film.mjs）：勝手に押す */
  async bot(x, mode) { E.auto = mode === 'ok' ? 'ok' : 'mix'; await E.until(() => { const s = document.querySelector('.hb-rt .sheet'), b = s && !s.hidden && s.querySelector('.go'); if (b) s.onclick?.({ target: b }); return false; }, 400); },
  end() { R?.beat?.stop(); R?.U?.off(); document.getElementById('hb-root')?.classList.remove('hb-rhythm'); R?.g?.removeFromParent(); R?.own?.removeFromParent(); bits.length = 0; if (X) { X.cast.guest.mood = 'calm'; for (const d of X.cast.others) { d.eye = null; d.mood = 'calm'; } } R = null; },
};
function note1(S, score) { E.trail.push({ t: 'rhythm', a: [score, S.map(s => s.g.id + ':' + s.hits.join('/')).join(' ')], c: 0 }); }
export { GAMES };
