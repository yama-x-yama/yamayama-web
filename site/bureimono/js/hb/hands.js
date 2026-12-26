// 机の上のボタンの中身：指の動き（engine.js の puppet）で、本物と同じ道を通して動かす。判定はしない。場面の guide() が、どれを出すかを決める
import { E, TY } from './engine.js';
import { D, C } from './dine.js';
import { trace, saw } from './mini.js';
import { fly, GAG } from './gags.js';
import * as T from './table.js';

const L = { L: 8, R: 4 }, P0 = [C[0], TY + 0.03, C[1]], down = async () => { if (E.me.pitch > -0.44 || Math.abs(E.me.yaw - E.me.base) > 0.3) await E.turn(E.me.base, -0.5, 0.28); };
const isKnife = k => /knife/.test(k ?? ''), course = () => D.current;
export const holding = () => [D.held.L, D.held.R].filter(k => k && k !== 'butterknife');
/** 指でさわってよい物。料理を食べている間は、その料理に使いうる物を全部。ほかの時は、机の食器はただの景色 */
const AROUND = 'napkin$|edge$|bread$|piece$|butter$|tool:butterknife$|glass:|floor:';
export const WAITING = new RegExp(`^(${AROUND})`);
export const touchEat = dish => new RegExp(`^(${AROUND}|dish$|x\\.coffee$|${dish === 'soup' ? 'tool:soupspoon$' : /cake|sorbet/.test(dish) ? 'tool:dessert' : 'tool:(fish)?(fork|knife)$'})`);
const any = a => a[Math.random() * a.length | 0], at = (g, y = 0.02) => { const v = E.pointOf(g); return [v[0], v[1] + y, v[2]]; };

export const H = {
  async take(...ks) { await down(); for (const k of ks) if (D.tool(k) && D.tool(k).where !== 'held') { D.hold(k); await E.wait(0.12); } },
  /** 置く。how＝'hachi' 八の字 | 'end' そろえる | 'cloth' 机の上 */
  async put(how) {
    await down(); const ks = holding(); if (!ks.length) return;
    if (how === 'cloth') { for (const k of ks) await E.doDrag('tool:' + k, { p: [D.tool(k).side === 'L' ? -0.33 : 0.33, TY, -5.74], sec: 0.25 }); return; }
    for (const [i, k] of ks.entries()) { D.putDown(k, how === 'end' ? 4 + i * 0.3 : L[D.tool(k).side]); await E.wait(0.15); }
  },
  /** すくって、口へ。fast＝いっきに（ズズッと鳴る） */
  async spoon(fast) {
    const c = course(); if (!c) return; await down(); if (c.soup) await H.take('soupspoon'); const S = D.tool(D.held.R) ?? D.tool(D.held.L); if (!S) return; if (c.soup) c.amount = c.left < 0.4 ? 0.4 : 0.26; if (fast) c.zu = true;
    const p = c.soup ? P0 : c.spot?.()?.p ?? P0; await E.puppet('dish', [{ p }, { p: [p[0] + 0.01, p[1], p[2] - 0.03], sec: 0.28, dy: -34, dx: 12 }, ...(fast ? [{ self: 1, sec: 0.2, dy: 620 }, { self: 1, sec: 0.12, dy: 330 }] : [{ self: 1, sec: 0.5, dy: 190 }]), { self: 1, sec: 0.12, dy: 0 }], { self: false });
  },
  /** 切って、刺して、口へ。k＝左はしからの割合。0.5 なら、まん中から */
  async bite(k = 0.3) {
    const c = course(); if (!c) return; await down(); const s = c.spot(k); if (!s || s.bone) return;
    const up = [{ self: 1, sec: 0.42, dy: 210 }, { self: 1, sec: 0.12, dy: 0 }]; if (s.small) return E.puppet('dish', [{ p: s.p }, { p: s.p, sec: 0.2, dy: 2 }, ...up], { self: false });
    return E.puppet('dish', [{ p: s.p }, { p: s.p, sec: 0.55, wig: 3, amp: 22, dy: 0 }, { p: s.p, sec: 0.18, dy: 85 }, ...up], { self: false });
  },
  // ---- 自分の指でやる（mini.js）
  /** すくって口へ。way＝'far' 手前から向こうへ | 'near' 向こうから手前へ。返り値 hot＝速すぎた */
  async spoonSelf(way = 'far') {
    const c = course(); if (!c?.soup) return; await down(); await H.take('soupspoon'); const y = TY + 0.03, a = [C[0], y, C[1] + 0.062], b = [C[0], y, C[1] - 0.062], [p, q] = way === 'far' ? [a, b] : [b, a]; c.amount = 0.26; c.zu = true; c.vmax = 760; const v = c.left;
    const r = await trace({ id: 'dish', keys: way === 'far' ? [{ p: [p[0] - 0.035, p[1], p[2]] }, { p: [q[0] - 0.02, q[1], q[2]] }, { p: [C[0] + 0.075, y + 0.04, C[1] - 0.02] }, { p: [C[0] + 0.16, y + 0.05, C[1] + 0.05], self: 0.3 }, { p: [C[0] + 0.1, y + 0.05, C[1] + 0.03], self: 1 }] : [{ p }, { p: q }, { p: [C[0], y + 0.05, C[1] + 0.09], self: 0.25 }, { p: [C[0], y + 0.05, C[1] + 0.09], self: 1 }], title: 'スープを、口へ！', hint: 'ゆっくり。速いと、ズズッと鳴る', limit: 600 * innerHeight / 780, from: 0.35, end: { self: false } }); c.vmax = null; if (c.left >= v - 0.01) await H.spoon(); const X = E.X;
    if (r.off > 0.25) { const m = T.spill(0xe89a4a, 0.045); D.root.add(m); m.position.set(0.13, 0.002, -5.66); m.grow?.(1); X.UI?.pop?.('ぽたっ'); X.cast?.guest?.react?.('glance'); await E.say(X.cast?.guest, 'ミナトさん', '……クロスに、小さな夕日が'); return { fail: 'soft', did: 'スプーンがゆれて、クロスにスープをこぼした', title: 'ひとさじは、少なめに', ex: 'スプーンに7分目くらいだと、こぼれにくい。クロスのしみは、あわてず、そのままでよい。' }; }
    if (r.ok && r.rush < 0.12) { X.UI?.pop?.('無音！', 'nice'); X.cast?.guest?.react?.('glad'); }
  },
  /** ナイフを、行ったり来たり。切れたら、口へ */
  async cutSelf(k = 0.3) {
    const c = course(), s = c?.spot(k); if (!s || s.bone || s.small) return H.bite(k); await down(); const n = c.cuts ?? 0, x = s.p[0], y = s.p[1]; c.sawn = 0; c.tough = 3.4;
    const r = await saw({ id: 'dish', a: [x, y, C[1] - 0.05], b: [x, y, C[1] + 0.06], title: 'ナイフで、切れ！', hint: '上下に、ゆっくり引く', done: () => (c.cuts ?? 0) > n, amount: () => c.sawn ?? 0, limit: 1100, after: async (g, r) => { if (r.rush > 0.4) return; const y0 = g.y; await E.tween(0.2, e => g.set({ y: y0 + e * innerHeight * 0.12 })); await E.tween(0.42, e => g.set({ self: e, y: y0 + (0.12 + e * 0.2) * innerHeight })); await E.wait(0.1); } });
    c.tough = 1; const X = E.X; if ((c.cuts ?? 0) === n) { await H.bite(k); return; }
    if (r.rush > 0.4 && c.loose?.parent) { // 力まかせ：肉が、ミナトさんの皿へ飛ぶ
      const q = c.loose, o = c.dish.pieces?.includes(q) ? c.dish.take(q) ?? q : q; c.loose = null; X.UI?.pop?.('すぽーーん!!'); X.snd?.play?.('plateScreech', { volume: 1 }); E.bg(E.turn(E.me.base, -0.3, 0.3)); E.bg(X.cast?.guest?.react?.('surprise')); E.bg(X.cast?.stare?.([0, 1.2, -5.3], 1.4)); await fly(X, o, [0.04, TY + 0.03, -6.2], 0.45, 0.8); if (D.guest.dish?.parent) D.guest.dish.attach(o); X.snd?.play?.('plateSet', { volume: 1 });
      await E.say(X.cast?.guest, 'ミナトさん', ['……おすそわけ、ありがとうございます', '……お肉が、ひとつ、ふえました'][Math.random() * 2 | 0]); await H.bite(); return { fail: 'soft', did: '力まかせに切って、お肉を飛ばした', title: 'ナイフは、軽く引いて切る', ex: '押しつけず、手前に引く時に切る。フォークで、しっかりおさえておけば、飛ばない。' };
    }
    if (r.rush < 0.12) X.UI?.pop?.('お見事！', 'nice');
  },
  /** 骨を、指で外す */
  async boneSelf() {
    await down(); const y = P0[1], c = course(), X = E.X, r = await trace({ id: 'dish', keys: [{ p: [C[0] - 0.05, y, C[1]] }, { p: [C[0] + 0.055, y, C[1]] }, { p: [C[0] + 0.03, y + 0.03, C[1] - 0.14] }], title: '骨を、はがせ！', hint: '骨にそって。それから、皿の奥へ', limit: 620, end: {} }); if (c?.spot?.()?.bone) { await H.bone('off'); return; }
    if (r.rush > 0.3) { const o = c.dish.children.at(-1); X.UI?.pop?.('びよーーん!!'); E.bg(E.turn(E.me.base, -0.2, 0.3)); E.bg(X.cast?.guest?.react?.('surprise')); await fly(X, o, [0, TY + 0.86, -6.72], 0.4, 0.8, 12); await E.say(X.cast?.guest, 'ミナトさん', ['……かみかざり、ありがとうございます', '……頭に、海が、乗りました'][Math.random() * 2 | 0]); o.removeFromParent(); return { fail: 'soft', did: 'いきおいよく、骨を飛ばした', title: '骨は、ゆっくり外す', ex: 'ナイフを骨にそって入れて、身からはがす。それから、皿の奥にそっと置く。' }; }
    if (r.rush < 0.12) X.UI?.pop?.('するり！', 'nice');
  },
  /** 乾杯：グラスを、目の高さへ */
  async raiseSelf(k = 'champagne') {
    await E.turn(E.me.base - 0.2, -0.24, 0.3); const p = at(D.glasses[k], 0.1), e = [0.05, 1.13, -5.86], X = E.X, g = X.cast?.guest;
    const r = await trace({ id: 'glass:' + k, keys: [{ p }, { p: e, up: true }, { p: [0.1, 1.5, -5.95], up: true }], stop: 1, title: '目の高さで、止めろ！', hint: '白い丸の所で、指を止める', hold: 0.7, limit: 900, end: { up: true } }), d = r.at - (r.goal ?? 0.7); D.emit('toast', { kind: k });
    if (r.rush > 0.3) { // いきおいで、中身が飛ぶ
      const m = T.spill(0xf3d98a, 0.1), q = D.glasses[k]; D.root.add(m); m.position.set(0.06, 0.002, -6.0); m.grow?.(1); X.UI?.pop?.('ばっしゃーん!!'); X.snd?.play?.('spill', { volume: 1 }); q.lv = 0.2; q.setLevel?.(0.2); E.bg(g?.react?.('wince')); E.bg(X.cast?.stare?.([0, 1.2, -5.3], 1.5));
      await E.say(g, 'ミナトさん', any(['……乾杯の前に、シャワーを、いただきました', '……泡が、おでこで、はじけています'])); return { fail: 'soft', did: 'いきおいよく上げて、中身を飛ばした', title: '乾杯は、ゆっくり目の高さへ', ex: 'ゆっくり持ち上げて、相手と目を合わせてから、ほほえむ。いきおいは、いらない。' };
    }
    if (d > 0.13) {
      X.UI?.pop?.('自由の女神！'); E.bg(E.turn(E.me.base, 0.12, 0.3)); E.bg(X.cast?.stare?.([0, 1.5, -5.3], 2)); X.snd?.play?.('applause', { volume: 0.7 }); for (const q of (X.cast?.others ?? []).filter(q => q.on && !q.busy).slice(0, 2)) E.bg(q.nod?.(1));
      await E.say(g, 'ミナトさん', any(['……たいまつ、ですか？ ……まぶしいです', '……優勝、おめでとうございます'])); return { fail: 'soft', did: 'グラスを、頭より高くかかげた', title: '高さは、目の高さまで', ex: '高くかかげるのは、大きな宴会のやり方。静かな席では、目の高さで、目を合わせるだけ。' };
    }
    if (d < -0.16) {
      E.bg((async () => { g?.set?.({ bow: 0.4 }); await E.wait(1.8); g?.set?.({ bow: 0 }); })()); await E.say(g, 'ミナトさん', '……グラス、どこですか？ ……あ、下に'); return { fail: 'soft', did: 'グラスが低すぎて、ミナトさんが、のぞきこんだ', title: '高さは、目の高さまで', ex: '低いままだと、乾杯に気づいてもらえない。胸より上、目の高さくらいまで上げる。' };
    }
    X.UI?.pop?.('キラーン！', 'nice'); E.bg(g?.react?.('glad'));
  },
  /** 皿の手前を、少しだけ持ち上げて、奥に集める */
  async tilt() { const c = course(); if (!c) return; await down(); await E.tween(0.35, e => { c.dish.rotation.x = -0.2 * e; }); await H.spoon(); await E.tween(0.3, e => { c.dish.rotation.x = -0.2 * (1 - e); }); },
  /** 食べずに、切るだけ */
  async cut(k = 0.2) { const c = course(), s = c?.spot(k); if (!s || s.bone || s.small) return; await down(); return E.puppet('dish', [{ p: s.p }, { p: s.p, sec: 0.6, wig: 3, amp: 22, dy: 0 }], {}); },
  /** 骨：'off' 外す | 'flip' 裏返す */
  async bone(how) { await down(); return E.puppet('dish', how === 'off' ? [{ p: P0 }, { p: [C[0] + 0.05, P0[1], C[1]], dx: 80, dy: 0, sec: 0.35 }, { p: [C[0] + 0.05, P0[1] + 0.02, C[1] - 0.08], dy: -110, sec: 0.5 }] : [{ p: [C[0] - 0.06, P0[1], C[1]] }, { p: [C[0] + 0.1, P0[1], C[1]], dx: 330, dy: 0, sec: 0.22 }], {}); },
  /** 皿ごと持ち上げる */
  async lift() { await down(); return E.puppet('dish', [{ p: P0 }, { self: 0.65, sec: 0.7, dy: 160 }, { self: 0.65, sec: 0.3, dy: 0 }], { self: false }); },
  async shrimp() { await down(); E.doTap('dish'); await E.wait(0.7); },
  /** ナイフを、口へ */
  async lick() { const k = holding().find(isKnife) ?? holding()[0]; if (!k) return; return E.puppet('tool:' + k, [{ p: P0 }, { self: 1, sec: 0.5 }, { self: 1, sec: 0.7, dy: 0 }], { self: true }); },
  /** グラス。to＝'sip' ひと口 | 'gulp' 飲みほす | 'up' 高くかかげる | 'clink' 当てる | 'hold' 持ちあげて待つ | 'swirl' 回す */
  async glass(k, to = 'sip', sec) {
    const g = D.glasses[k], p = at(g, 0.1); if (to === 'clink' || to === 'up') await E.turn(E.me.base, -0.16, 0.35); const eye = () => E.seen(0.05, -0.07, 0.6);
    if (to === 'sip') return E.puppet('glass:' + k, [{ p }, { self: 1, sec: 0.5 }, { self: 1, sec: 0.4, dy: 0 }], { self: true });
    if (to === 'gulp') return E.puppet('glass:' + k, [{ p }, { self: 1, sec: 0.6 }, { self: 1, sec: 3.2, dy: 0 }], { self: true });
    if (to === 'up') return E.puppet('glass:' + k, [{ p }, { p: eye, up: true, sec: 0.7 }, { p: eye, up: true, sec: sec ?? 0.9, dy: 0 }], { up: true });
    if (to === 'hold') return E.puppet('glass:' + k, [{ p }, { p: [p[0] - 0.02, p[1] + 0.12, p[2] + 0.05], sec: 0.4 }, { p: [p[0] - 0.02, p[1] + 0.12, p[2] + 0.05], sec: sec ?? 1.4, dy: 0 }], {});
    if (to === 'swirl') return E.puppet('glass:' + k, [{ p }, { p: [p[0], p[1] + 0.05, p[2]], sec: 0.3 }, { p: [p[0], p[1] + 0.05, p[2]], sec: 1.6, wig: 6, amp: 26, dy: 0 }], {});
    const q = at(D.gglass[k], 0.1); return E.puppet('glass:' + k, [{ p }, { p: [q[0] * 0.5, q[1] + 0.06, -5.98], sec: 0.45 }, { p: [q[0], q[1], q[2] + 0.03], sec: 0.14 }, { p: [q[0] * 0.5, q[1] + 0.04, -5.98], sec: 0.3 }], {});
  },
  wipe: () => D.wipe(),
  /** 指で、そっと指さす */
  point: () => E.tween(0.9, k => { E.handAt('R', E.seen(0.06, -0.12 + Math.sin(k * Math.PI) * 0.03, 0.42), { up: 1, point: 1, curl: 0.8 }); }, k => k),
  // ---- パン
  async tear() { await E.turn(E.me.base + 0.12, -0.5, 0.3); E.doTap('bread'); await E.wait(0.5); },
  async gnaw() { await E.turn(E.me.base + 0.12, -0.42, 0.3); return E.puppet('bread', [{ p: at(D.bread) }, { self: 1, sec: 0.6 }, { self: 1, sec: 0.75, dy: 0 }], { self: false }); },
  async slice() { const k = ['knife', 'fishknife'].find(k => D.tool(k)); if (!k) return; await E.turn(E.me.base + 0.12, -0.5, 0.3); if (D.tool(k).where !== 'held') D.hold(k); await E.wait(0.2); await E.doDrag('tool:' + k, { over: 'bread', sec: 0.5 }); },
  async butter(all) { await E.turn(E.me.base + 0.12, -0.5, 0.3); E.doTap('butter'); await E.wait(0.35); if (all) await E.doDrag('tool:butterknife', { over: 'bread', sec: 0.5 }); else E.doTap('piece'); await E.wait(0.3); },
  async crumb() { return E.puppet('piece', [{ p: at(D.piece) }, { self: 1, sec: 0.6 }], { self: true }); },
  // ---- ナプキン
  async spread() { const p = at(D.napkin.g); await E.puppet('napkin', [{ p }, { self: 1, sec: 0.6 }], { self: true }); },
  async fold(way) { await D.setNapkin(way === 'near' ? 'lap' : 'lapwrong'); },
};

// ================================================================ 場面をまたいで使うボタン
/** ひざに広げるまで → 折り目 */
export function napkinMoves() { const s = D.napkin.state; if (/^(fan|table|neat)$/.test(s) && !D.standing) return [{ id: 'nap', label: 'ナプキンを広げる', run: H.spread }]; return s === 'lapflat' ? [{ id: 'fold', label: 'ナプキンを折る', sub: () => [{ id: 'near', label: '折り目を、手前に', run: () => H.fold('near') }, { id: 'farr', label: '折り目を、向こうに', run: () => H.fold('far') }] }] : []; }
/** 飲む・口をふく */
export function drinkMoves() {
  const g = D.glasses, L = [['water', '水を飲む'], ['wine', '']].filter(([k]) => g[k]?.visible !== false && g[k]?.lv > 0.02 && E.get('glass:' + k)?.on !== false); if (!L.length) return [];
  return [{ id: 'drink', label: '飲み物', sub: () => [...L.map(([k, label]) => ({ id: k, label: k === 'wine' ? E.mem.drink === 'na' ? '白ぶどうを飲む' : 'ワインを飲む' : label, run: () => H.glass(k) })), /^lap/.test(D.napkin.state) && { id: 'wipe', label: '口をふく', run: H.wipe }] }];
}
export function breadMoves() {
  if (!D.bread?.visible || !E.get('bread')) return []; const knife = ['knife', 'fishknife'].some(k => D.tool(k) && D.tool(k).where !== 'floor');
  return [{ id: 'bread', label: 'パン', sub: () => D.piece?.parent ? [{ id: 'crumb', label: '口へ運ぶ', run: H.crumb }, !D.piece.butter && { id: 'but', label: 'ちぎった分に、バター', run: () => H.butter() }, !D.bread.hbAll && { id: 'butall', label: '残り全部に、バター', run: () => { D.bread.hbAll = 1; return H.butter(true); } }]
    : [{ id: 'tear', label: 'ちぎる', run: H.tear }, { id: 'gnaw', label: 'そのまま、かじる', run: H.gnaw }, knife && { id: 'slice', label: 'ナイフで切る', run: H.slice }, !D.bread.hbAll && { id: 'butall', label: '丸ごと、バターをぬる', run: () => { D.bread.hbAll = 1; return H.butter(true); } }] }];
}
export function restMoves(two) {
  if (!holding().length) return []; return [{ id: 'rest', label: two ? 'ナイフとフォークを置く' : '置く', sub: () => two ? [{ id: 'hachi', label: '皿に、八の字', run: () => H.put('hachi') }, { id: 'end', label: '皿に、そろえる', run: () => H.put('end') }, { id: 'cloth', label: '机の上に置く', run: () => H.put('cloth') }] : [{ id: 'end', label: '皿に置く', run: () => H.put('end') }, { id: 'cloth', label: '机の上に置く', run: () => H.put('cloth') }] }];
}
