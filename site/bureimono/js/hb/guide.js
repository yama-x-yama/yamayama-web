// 本番モードのお題とボタン：いまの小さなゴールと、その場でできる動きだけを出す。
// 場面は export default { guide(X) } で { id, goal, sub, side, moves } を返す（0.2秒ごとに呼ぶ。状態を見るだけで、何も変えない）。
//   goal＝最後にどうなればよいか（やり方は書かない）。moves＝[{ id, label, run, talk, sub, off, end }]（talk＝言葉の id）。まちがいも混ぜる。どれが正しいかは、出さない
//   touch＝指でさわってよい物の id（正規表現）。関係ない時に、食器などを持てないようにする。ボタンの動きは、これに関係なく動く
//   side＝話しかけられた時など、とちゅうに割りこむお題（終わっても「クリア」を出さない）。sub（関数）＝押すと、次のボタンに変わる。end＝いつも最後にならべる
import { CANCEL } from '../core.js';
import { E, note } from './engine.js';

const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };
const misses = () => { let n = 0; for (const l of E.log.values()) if (l.state === 'miss') n += l.n ?? 1; return n; };

/** 前にある、名前のついた物を、近い順・まん中の順に。names＝{ id: 文字 か () => 文字（なければ出さない） か [文字, 動き] } */
export function front(names, max = 3) {
  const out = []; for (const [id, n] of Object.entries(names)) {
    const t = E.get(id); if (!t?.on || !t.o) continue; const v = typeof n === 'function' ? n(t) : n; if (!v) continue; const [label, run] = Array.isArray(v) ? v : [v, null]; const s = E.ahead(t); if (s === null) continue;
    out.push({ id: 'f.' + id, label, s, run: run ?? (() => E.doTap(id)) });
  } return out.sort((a, b) => a.s - b.s).slice(0, max);
}

/** touch（正規表現）が無い時：席では、机の食器にさわれない。歩いている時も同じ */
const SEAT = /^(napkin$|x\.|btl-|menu$|phone$|bag$|tr-|floor:)/, TABLE = /^(tool:|glass:|guestglass$|dish$|bread$|piece$|butter$)/;
export function makeGuide(X) {
  const UI = X.UI; let t = 0, cur = null, base = null, from = 0, sub = null, subT = 0, lock = 0, turn = 0, talk = 0, talkN = 0, off = false; const seed = Math.random() * 1e9 | 0, G = { moves: [], goal: null, press, get talking() { return talk > 0; } };
  function press(id) {
    const m = G.moves.find(q => q.id === id); if (!m || m.off || m.talk && talk > 0 || lock > 0 || E.busy || E.drag || E.paused) return false; E.idle = 0; note('button', m.id, m.label);
    if (m.sub) { sub = m; subT = 0; t = 1; return true; } if (sub) { sub = null; t = 1; } 
    if (m.talk) { m.run?.(); const w = ++talkN; talk = 9; Promise.resolve(E.doTalk(m.talk)).catch(() => {}).finally(() => { if (talkN === w) talk = 0; }); return true; } if (!m.run) return true; // 返事が終わるまで、次の言葉は言えない（言葉がたまらないように）
    const k = ++turn; lock = m.lock ?? 6; let p; try { p = m.run(); } catch (e) { console.error(e); } Promise.resolve(p).catch(e => { if (e !== CANCEL) console.error(e); }).finally(() => { if (turn === k) lock = Math.min(lock, 0.12); }); return true;
  }
  /** 場面のかわり目 */
  G.reset = () => { cur = base = sub = null; lock = talk = 0; E.only = null; talkN++; turn++; G.moves = []; G.goal = null; UI.guide?.(null); };
  /** 体が勝手に動いている間は、ボタンをしまう */
  G.still = () => { sub = null; if (G.moves.length || !G.quiet) { G.quiet = true; G.moves = []; UI.guide?.({ goal: G.goal ?? '', moves: [] }); } };
  G.tick = (dt, ch) => {
    G.quiet = false;
    if (E.busy || E.dead) { sub = null; lock = 0; if (!off) { off = true; UI.guideShow?.(false); } return; } if (off) { off = false; UI.guideShow?.(true); }
    if (lock > 0) lock -= dt; if ((t += dt) < 0.2) return; t = 0; if (talk > 0) talk -= 0.2; const r = (ch?.guide && E.me.mode !== 'none' ? ch.guide(X) : null) ?? {}, M = (r.moves ?? []).filter(Boolean); G.goal = r.goal ?? null; G.id = r.id ?? null;
    { const re = r.touch, sit = E.me.mode === 'sit'; E.only = !ch?.guide ? null : re ? id => re.test(id) : sit ? id => SEAT.test(id) : id => !TABLE.test(id); }
    if (r.goal && r.id !== cur) {
      const done = base && !r.side && base !== r.id; if (done) UI.stamp?.(misses() - from); cur = r.id; if (!r.side && base !== r.id) { base = r.id; from = misses(); UI.task?.(r.goal, r.sub, done ? 0.95 : 0); note('goal', r.id, r.goal); } sub = null;
    } else if (!r.goal) cur = null;
    if (sub) { subT += 0.2; if (subT > 9 || !M.some(m => m.id === sub.id)) sub = null; }
    let L = sub ? sub.sub() : M; const key = r.id ?? ''; L = L.filter(Boolean).map(m => ({ ...m, o: m.end ? 1e10 : hash(seed + key + m.id) })).sort((a, b) => a.o - b.o); if (sub) L.push({ id: 'back', label: 'もどる', back: 1, run: () => {}, lock: 0.1 });
    G.moves = L; UI.guide?.({ goal: r.goal ?? '', moves: L.map(m => ({ id: m.id, label: m.label, off: !!m.off || !!m.talk && talk > 0, more: !!m.sub, lite: !!m.end, back: m.back })), busy: lock > 0.12, small: !!r.side });
  };
  return G;
}
