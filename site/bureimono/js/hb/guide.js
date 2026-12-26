// 本番モードのお題とボタン：いまの小さなゴールと、その場でできる動きだけを出す。
// 場面は export default { guide(X) } で { id, goal, sub, side, moves } を返す（0.2秒ごとに呼ぶ。状態を見るだけで、何も変えない）。
//   goal＝最後にどうなればよいか（やり方は書かない）。moves＝[{ id, label, run, talk, sub, off, end }]（talk＝言葉の id）。まちがいも混ぜる。どれが正しいかは、出さない
//   touch＝指でさわってよい物の id（正規表現）。関係ない時に、食器などを持てないようにする。ボタンの動きは、これに関係なく動く
//   side＝話しかけられた時など、とちゅうに割りこむお題（終わっても「クリア」を出さない）。sub（関数）＝押すと、次のボタンに変わる。end＝いつも最後にならべる
//   also＝同時に進む、もう1つのお題 { id, goal, moves }
//   ask＝マナーが試される瞬間の選択肢 { id, q, pt, moves, now }。時間を止めて出す。1回答えたら、もう出ない（G.asked(id)）
//     look＝そちらを見てから。show＝出す時に起きる事（ナプキンが落ちるなど。短く）
//     q＝何の場面か（「〜。どうする？」）。moves＝[{ id, label, run か talk, ok, pt, ex, did, title, soft }]。ok＝正しい（いくつあってもよい）。ex＝解説（なければ points.js の why）
//     まちがいを選んだら、本当にその動きをする。動きの中で E.miss が出なければ、did の文でミスにする。did も無ければ、何も言わない
//     run が { fail:'soft'|'miss', did, ex, title } を返したら（ミニゲームの失敗など）、正しい選択でも、その結果の札を出す
//     soft＝流儀でちがう事など、ミスにしないで「おしい！」とだけ言う。fix＝解説のあとに、やり直す動き
import { CANCEL, view } from '../core.js';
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
/** その選択肢を、これまで何回見たか（次に遊ぶ時、まだ見ていない物から出す） */
const SEEN = 'bureimono.hb.seen', book = () => { try { return JSON.parse(localStorage.getItem(SEEN)) ?? {}; } catch { return {}; } }, count = id => { const b = book(), k = id.replace(/-\d+$/, ''); b[k] = (b[k] ?? 0) + 1; try { localStorage.setItem(SEEN, JSON.stringify(b)); } catch { /* 保存できなくても遊べる */ } };
/** ids から、あまり見ていない n 個を選ぶ */
export function fewest(ids, n) { const b = book(); return ids.map(id => [id, (b[id] ?? 0) + Math.random() * 0.9]).sort((a, c) => a[1] - c[1]).slice(0, n).map(x => x[0]); }
export function makeGuide(X) {
  const UI = X.UI, G = { moves: [], goal: null, ask: null, done: new Map(), press, get talking() { return talk > 0; } }; const seed = Math.random() * 1e9 | 0;
  let t = 0, cur = null, base = null, from = 0, sub = null, subT = 0, lock = 0, turn = 0, talk = 0, talkN = 0, off = false, acting = 0, wait = 0;
  /** その選択肢に、もう答えたか。答えた物の id か null */
  G.asked = id => G.done.get(id) ?? null;
  /** 答えるまで待つ（出せない時のために、sec で先へ） */
  G.wait = (id, sec = 25) => E.until(() => G.done.has(id) && !acting, sec);
  G.idle = () => !acting && !G.ask;
  function press(id) {
    const m = G.moves.find(q => q.id === id); if (!m || m.off || m.talk && talk > 0 || lock > 0 || E.busy || E.drag || E.paused) return false; E.idle = 0; note('button', m.id, m.label);
    if (m.sub) { sub = m; subT = 0; t = 1; return true; } if (sub) { sub = null; t = 1; }
    if (G.ask) { answer(G.ask, m); return true; }
    if (m.talk) { m.run?.(); const w = ++talkN; talk = 9; Promise.resolve(E.doTalk(m.talk)).catch(() => {}).finally(() => { if (talkN === w) talk = 0; }); return true; } if (!m.run) return true; // 返事が終わるまで、次の言葉は言えない（言葉がたまらないように）
    const k = ++turn; lock = m.lock ?? 6; let p; try { p = m.run(); } catch (e) { console.error(e); } Promise.resolve(p).catch(e => { if (e !== CANCEL) console.error(e); }).finally(() => { if (turn === k) lock = Math.min(lock, 0.12); }); return true;
  }
  /** 選択肢に答えた：時間が動きだす → その動きをする → 解説 */
  async function answer(A, m) {
    G.ask = null; E.hold = false; G.done.set(A.id, m.id); G.moves = []; UI.ask?.(false); UI.guide?.({ goal: G.goal ?? '', moves: [] }); acting++; count(A.id); const pt = m.pt ?? A.pt, n = () => E.log.get(pt)?.state === 'miss' || E.log.get(pt)?.state === 'blind' ? E.log.get(pt).n ?? 1 : 0, was = n(); note('ask', A.id, m.id, m.ok ? 'ok' : 'ng');
    E.asked = pt ?? A.id; if (m.ex) (E.why ??= {})[pt] = m.ex;
    try {
      let over = false, res = null; const go = (async () => { if (m.talk) await E.doTalk(m.talk); else res = await m.run?.(); })().catch(e => { if (e !== CANCEL) console.error(e); }).finally(() => { over = true; }); void go;
      await E.until(() => over, m.max ?? 6); await E.until(() => !E.busy && !E.drag, 12); await E.wait(m.pause ?? 0.25);
      if (res?.fail) { await E.until(() => !E.saying, 6); if (res.fail === 'miss') await E.miss(res.pt ?? pt, { did: res.did }); else E.tell(res.pt ?? pt, 'soft', { did: res.did, text: res.ex, title: res.title, key: E.ch + A.id + 'x' }); if (m.ok && !m.later && !E.has(pt)) E.good(pt); }
      else if (m.ok) { if (pt && !m.later) E.good(pt); if (pt || m.title) E.tell(pt, 'ok', { text: m.ex, title: m.title, key: E.ch + A.id }); }
      else if (m.soft) E.tell(pt, 'soft', { did: m.did, text: m.ex, title: m.title, key: E.ch + A.id });
      else if (!pt && m.did) E.tell(null, 'soft', { did: m.did, text: m.ex, title: m.title, key: E.ch + A.id });
      else if (n() === was && m.did) await E.miss(pt, { did: m.did }); if (pt && !m.ok && !m.soft && E.log.get(pt)?.state === 'ok' && n() === was && m.did) E.tell(pt, 'miss', { did: m.did, text: m.ex });
      await E.read(); if (m.fix) await m.fix();
    } catch (e) { if (e !== CANCEL) throw e; } finally { acting--; E.asked = null; if (E.why) delete E.why[pt]; }
  }
  /** 場面のかわり目 */
  G.reset = () => { view.rate = 1; G.done.clear(); cur = base = sub = null; lock = talk = wait = 0; E.only = null; E.hold = false; G.ask = null; UI.ask?.(false); talkN++; turn++; G.moves = []; G.goal = null; UI.guide?.(null); };
  /** 体が勝手に動いている間は、ボタンをしまう */
  G.still = () => { sub = null; if (G.moves.length || !G.quiet) { G.quiet = true; G.moves = []; UI.guide?.({ goal: G.goal ?? '', moves: [] }); } };
  const show = (g, L, o = {}) => { G.moves = L; UI.guide?.({ goal: g.goal ?? '', also: g.also?.goal ?? null, moves: L.map(m => ({ id: m.id, label: m.label, off: !!m.off || !!m.talk && talk > 0, more: !!m.sub, lite: !!m.end, aux: !!m.aux, back: m.back })), busy: lock > 0.12, small: !!g.side, ...o }); };
  const order = (L, key) => L.filter(Boolean).map(m => ({ ...m, o: m.end ? 1e10 : m.aux ? -1 : hash(seed + key + m.id) })).sort((a, b) => a.o - b.o);
  /** やることがない間（だれも話さず、押すボタンも、おまけだけ）は、まわりの動きを早送りする。歩いている時は、自分も動けるので、ひかえめに */
  const hurry = dt => { const idle = !G.ask && !acting && !lock0() && !E.busy && !E.drag && !E.paused && !E.saying && talk <= 0 && !UI.isOpen?.() && G.goal && !G.moves.some(m => !m.end && !m.off && !m.back) && E.me.mode !== 'none', to = idle ? E.me.mode === 'walk' ? 1.35 : 1.9 : 1; view.rate = (view.rate ?? 1) + (to - (view.rate ?? 1)) * (1 - Math.exp(-dt * (idle ? 2 : 14))); if (!idle && view.rate < 1.03) view.rate = 1; }, lock0 = () => lock > 0.12;
  G.tick = (dt, ch) => {
    hurry(dt);
    G.quiet = false; E.tapOnly = !!ch?.guide;
    if (E.busy || E.dead) { sub = null; lock = 0; if (!off) { off = true; UI.guideShow?.(false); } return; } if (off) { off = false; UI.guideShow?.(true); }
    if (lock > 0) lock -= dt; if ((t += dt) < 0.2) return; t = 0; if (talk > 0) talk -= 0.2; if (G.ask) { if (G.gone?.()) { G.ask = null; E.hold = false; UI.ask?.(false); } else return; }
    const r = (ch?.guide && E.me.mode !== 'none' ? ch.guide(X) : null) ?? {}; let M = (r.moves ?? []).filter(Boolean); G.goal = r.goal ?? null; G.id = r.id ?? null;
    { const re = r.touch, sit = E.me.mode === 'sit'; E.only = !ch?.guide ? null : re ? id => re.test(id) : sit ? id => SEAT.test(id) : id => !TABLE.test(id); }
    if (r.goal && r.id !== cur) {
      const done = base && !r.side && base !== r.id; if (done) UI.stamp?.(misses() - from); cur = r.id; if (!r.side && base !== r.id) { base = r.id; from = misses(); UI.task?.(r.goal, r.sub, done ? 0.7 : 0); note('goal', r.id, r.goal); } sub = null;
    } else if (!r.goal) cur = null;
    // 選択肢：だれかが話しおわって、手もあいてから、時間を止めて出す
    const A = r.ask && !G.done.has(r.ask.id) ? r.ask : null;
    if (A) {
      wait += 0.2; if (acting || lock > 0.12 || talk > 0 || E.drag || (E.saying > 0 && !A.now && wait < 9) || wait < (A.now ? 0.3 : 0.6)) return show(r, []);
      wait = 0; sub = null; G.ask = A; E.hold = true; note('question', A.id, A.q); if (A.look || A.show) { E.hold = false; E.bg(Promise.all([A.look && E.face(A.look, 0.3), A.show?.()]).finally(() => { if (G.ask === A) E.hold = true; })); } UI.ask?.(true); show({ goal: A.q, side: false }, order(A.moves, A.id), { ask: true }); return;
    } wait = 0; if (acting) return show(r, []);
    if (r.also) { M = [...(r.also.moves ?? []).filter(Boolean).map(m => ({ ...m, aux: true })), ...M]; if (r.also.id !== G.alsoId) note('also', r.also.id, r.also.goal); } G.alsoId = r.also?.id ?? null;
    if (sub) { subT += 0.2; if (subT > 9 || !M.some(m => m.id === sub.id)) sub = null; }
    const L = order(sub ? sub.sub() : M, r.id ?? ''); if (sub) L.push({ id: 'back', label: 'もどる', back: 1, run: () => {}, lock: 0.1 }); show(r, L);
  };
  return G;
}
