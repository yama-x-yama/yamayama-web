// リズムの場面：合図の音が3つ鳴って、つぎの拍で画面を押す。ステージの kind: 'mini' の中から rhythm() を呼ぶ（docs/stage-guide.md）
//   命令（4拍）→ お手本（4拍。勝手に押す）→ 自分の番3回（ゆっくり1回、速く2回）→ おわり（2拍）。ぜんぶで約9秒
import { onFrame, wait, view, shake } from './core.js';
import { makeBeat, backing } from './beat.js';
import { audio } from './audio.js';
import { T, isEn } from './ui.js';

const BPM = 116, SPB = 60 / BPM, REPS = [[4, 1], [8, 1], [12, 0.5], [14, 0.5]], END = 18, BEST = 0.08, OK = 0.17; // REPS＝[何拍めから, 合図の間（拍）]。はじめの1つが、お手本
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
/** 合図の拍に「着く」動き：n-0.5 から n の間に動いて、n で止まる。p＝-0.5〜4 */
export const land = p => { const n = Math.floor(p), f = p - n; return n + smooth((f - 0.4) / 0.6); };
const WORDS = { jp: { demo: 'お手本', you: 'きみの番！', tap: 'タップ', best: 'ぴたり', okk: 'よし', early: '早い', late: 'おそい', cue: h => `<b>${h}</b>、タップ！` }, en: { demo: 'WATCH', you: 'YOUR TURN!', tap: 'TAP', best: 'WOW!', okk: 'GOOD', early: 'EARLY', late: 'LATE', cue: h => `TAP <b>${h}</b>` } }; // 英語の hint は「when the cup stops」のように、TAP のあとに続く形で書く
let box = null;

/**
 * o = { cmd 命令, hint 押す所, best 決まった時の字, rest(i) 1回ごとに元へもどす, frame(p, h, dt) 毎コマの動き, hit(good, q, p, h) 押した時。h に書いた物は frame で読める }
 *   p＝1回の中の拍：0・1・2 が合図、3 が押す所。h＝押した結果 { q, p, good } か null。q＝'best' | 'okk' | 'early' | 'late'
 * 返り値 { good: できた数, all: 3, last: さいごの失敗 'early' | 'late' | null }
 */
export async function rhythm(o) {
  if (!box) { box = document.createElement('div'); box.id = 'rt'; document.body.append(box); }
  const w = WORDS[isEn() ? 'en' : 'jp']; box.lang = isEn() ? 'en' : 'ja';
  box.innerHTML = `<h2>${T(o.cmd)}</h2><div class="foot"><span class="turn">${w.demo}</span><div class="marks"><i></i><i></i><i></i></div><div class="dots"><i></i><i></i><i></i><i class="hit">${w.tap}</i></div><p>${w.cue(esc(o.hint))}</p></div>`; box.hidden = false;
  const dots = [...box.querySelectorAll('.dots i')], marks = [...box.querySelectorAll('.marks i')], turn = box.querySelector('.turn'), B = makeBeat(), sim = globalThis.RT_SIM; // RT_SIM＝試験用。本当の時計を使わず、進めたコマの分だけ進む
  const plan = [], sec = b => 0.35 + b * SPB; backing(plan, sec, 0, 4, true); backing(plan, sec, 4, 12, false); backing(plan, sec, 16, 2, true); for (const [b, u] of REPS) for (let c = 0; c < 3; c++) plan.push({ at: sec(b + c * u), fn: (k, t) => k.cue(t, 72 + c * 2) });
  let acc = 0, was = 0, rep = -1, h = null, done = false, err = null, res = [], last = null, key = ''; const taps = [], now = () => sim ? acc : B.t;
  const begin = () => { B.plan = plan; B.seek(0); acc = was = 0; rep = -1; h = null; res = []; last = null; taps.length = 0; marks.forEach(m => { m.className = ''; }); o.rest?.(0); };
  const down = e => { if (e.target?.closest?.('button,dialog')) return; taps.push(now()); }, kd = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); taps.push(now()); } };
  const judge = (q, p) => { h = { q, p, good: q === 'best' || q === 'okk' }; o.hit?.(h.good, q, p, h); B.now((k, t) => q === 'best' ? k.hit(t, 67) : q === 'okk' ? k.near(t, 67) : k.miss(t)); if (rep > 0) { res.push(h.good); if (!h.good) last = q; const m = marks[rep - 1]; if (m) m.className = h.good ? 'g' : 'b'; } if (!h.good) shake(0.4); };
  const tick = dt => {
    acc += dt; const t = now(); if (!sim && t - was > 0.7) { begin(); return; } was = t; B.tick(); // ほかの画面へ行って、もどってきたら、頭から
    const b = (t - 0.35) / SPB; if (b >= END) { done = true; return; }
    let k = -1; for (let i = 0; i < REPS.length; i++) if (b >= REPS[i][0] - 0.5 * REPS[i][1]) k = i;
    if (k !== rep) { rep = k; h = null; o.rest?.(k); turn.textContent = k > 0 ? w.you : w.demo; turn.className = k > 0 ? 'turn you' : 'turn'; }
    const [b0, u] = REPS[Math.max(0, rep)], p = rep < 0 ? -0.5 : (b - b0) / u, us = u * SPB;
    while (taps.length) { const a = taps.shift(); if (rep < 1 || h || b >= 16.6) continue; const pp = ((a - 0.35) / SPB - b0) / u, d = (pp - 3) * us; if (d < -0.42) continue; /* 早すぎる押しは、数えない */ judge(Math.abs(d) <= BEST ? 'best' : Math.abs(d) <= OK ? 'okk' : d < 0 ? 'early' : 'late', pp); }
    if (rep === 0 && !h && p >= 3) judge('best', p); else if (rep > 0 && !h && (p - 3) * us > OK + 0.03) judge('late', p);
    o.frame?.(p, h, dt);
    const n = p < -0.02 ? -1 : Math.floor(p + 0.02), s = `${n}|${rep}|${h?.q}`; if (s !== key) { key = s; dots.forEach((d, i) => { d.className = i < 3 ? (i <= n && n < 4 ? 'on' : '') : `hit ${h ? h.q : n === 2 ? 'next' : ''}`; }); if (dots[3]) dots[3].textContent = !h ? w.tap : w[h.q]; }
  };
  audio.bgm(null, { fade: 0.05 }); view.shift = view.H * 0.07; addEventListener('pointerdown', down); addEventListener('keydown', kd); begin(); const off = onFrame(dt => { if (done || err) return; try { tick(dt); } catch (e) { err = e; } });
  globalThis.RT = { get rep() { return rep; }, get done() { return done; }, get h() { return h; }, /** つぎに押す所まで、あと何秒 */ get left() { if (rep < 1 || h) return null; const [b0, u] = REPS[rep]; return 0.35 + (b0 + 3 * u) * SPB - now(); } };
  try { while (!done) { if (err) throw err; await wait(0.05); } } finally { off(); removeEventListener('pointerdown', down); removeEventListener('keydown', kd); B.stop(); view.shift = 0; box.hidden = true; box.innerHTML = ''; globalThis.RT = null; }
  return { good: res.filter(Boolean).length, all: REPS.length - 1, last };
}
/** 自動テスト（tests）用。want：'ok' ぴったり押す／'late' 押さない */
export const tapBeat = c => { const r = globalThis.RT; if (!r) return; if (r.left !== null && r.left < 0.03 && c.mem.rt !== r.rep) { c.mem.rt = r.rep; dispatchEvent(c.ev('pointerdown', {})); } };
