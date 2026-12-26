// 本番モード：食事の間に起きる、こまった事（要所 t.*）
//  plan(mem)      … 1回の通しで起きる物を2〜3個えらび、mem.trouble(X, when) を作る（食事の担当が、各料理の途中で await する）
//  export default … それだけを続けて練習する場面
// どの出来事も、何もしなくても、まわりの人が自然に気づいて終わる。正解は言わない。
import { GAG, act as play1 } from './gags.js';
import { route } from './cast.js';
import { THREE, part, group, G, bake } from '../toon.js';
import { onFrame, shake, cam, ease } from '../core.js';
import { audio } from '../audio.js';
import { note } from './engine.js';
import * as TB from './table.js';
import { H, holding, touchEat, WAITING, drinkMoves, breadMoves, restMoves } from './hands.js';

const TY = 0.74, WINE = 0x8c1230, V3 = THREE.Vector3, PI = Math.PI;
const OUT = [-0.97, -4.95], STAND = [-1.55, -7.75], SIDE = [1.06, -5.8], HOME = [-5.2, -7], WC = [6, -9];   // いすの左／店の人が見守る所／席の横／厨房の前／化粧室
const WATCH = 46;                                                                  // だまっていると、この秒で人が気づく
const M = 'ミナトさん', W = '給仕', NB = 'となりのお客さん';
const rnd = Math.random, pick = a => a[rnd() * a.length | 0], lerp = (a, b, k) => a + (b - a) * k;

// ---------------------------------------------------------------- 1つの出来事の間だけある物・聞き耳。close で全部消える
const scopes = new Set(), left = new Set();          // left＝出来事のあとも机に残る物（しみをかくす布）
let now = null, botOn = false, poke = null;          // now＝今の出来事（試験の動きが見る）
const sweep = () => { [...scopes].forEach(h => h.close()); left.forEach(o => o.removeFromParent()); left.clear(); now = null; poke = null; };
function scope(X, kind) {
  const { E, D } = X, fs = [], root = X.rest.g;
  const H = {
    live: true, root, kind, step: 0, add(f) { fs.push(f); return f; }, sub: () => { const s = { on: true }; fs.push(() => { s.on = false; }); return s; },
    obj(o, p, r, parent = root) { parent.add(o); if (p) o.position.set(...p); if (r) o.rotation.set(...r); fs.push(() => o.removeFromParent()); return o; },
    thing(id, o, opt) { const t = E.thing(id, o, opt); fs.push(() => t.remove()); return t; },
    on(ev, fn) { fs.push(D.on(ev, a => H.live ? fn(a) : undefined)); },
    frame(f) { fs.push(onFrame(f)); },
    /** 体のボタンと言葉を先に聞く。true を返したら受け取った。ほかは元の聞き手（食事の担当）へ。返り値で、聞くのをやめる */
    listen({ act, talk }) {
      const a0 = E.onAct, t0 = E.onTalk; let on = true;
      const a = async id => on && H.live && await act?.(id) ? true : a0?.(id), t = async id => on && H.live && await talk?.(id) ? true : t0 ? t0(id) : false;
      E.onAct = a; E.onTalk = t; const stop = () => { on = false; if (E.onAct === a) E.onAct = a0; if (E.onTalk === t) E.onTalk = t0; }; fs.push(stop); return stop;
    },
    close() { if (!H.live) return; H.live = false; scopes.delete(H); for (const f of fs.reverse()) try { f?.(); } catch (e) { console.error(e); } if (now === H) now = null; },
  };
  scopes.add(H); now = H; return H;
}
async function within(X, kind, ...a) { const H = scope(X, kind); try { return await RUN[kind](X, H, ...a); } finally { H.close(); } }

// ---------------------------------------------------------------- 人の動き
const ok = (E, id) => { if (E.has(id) !== 'miss') E.good(id); };
const pos = d => d.root.position, wt = X => X.cast.waiter, gu = X => X.cast.guest;
const says = (X, d, who, s) => X.E.say(d, who, s), gsay = (X, s) => says(X, gu(X), M, s), wsay = (X, s) => says(X, wt(X), W, s);
const react = (X, d, k, o) => d && X.E.bg(d.react(k, o));
const others = X => X.cast.others.filter(o => o.root.visible);
/** 店じゅうが、こちらを見る */
const stare = (X, k = 'glance') => { for (const o of others(X)) if (!o.busy || rnd() < 0.5) react(X, o, k); };
const hush = (X, sec = 1.6) => { const { E, snd } = X; snd.chatter(0); E.bg(E.wait(sec).then(() => snd.chatter(0.6))); };
/** 相手の動きを待つ。ただし長くても max 秒 */
async function lim(X, p, max = 9) { let done = false; Promise.resolve(p).then(() => { done = true; }, () => { done = true; }); await X.E.until(() => done, max); }
/** 給仕が、見える所へ出てくる */
function appear(X) {
  const w = wt(X), p = pos(w), { E, rest, snd } = X; if (w.root.visible && Math.hypot(p.x, p.z + 6) < 2.6) return;
  if (!w.root.visible || p.x < -5) { w.root.visible = true; if (p.x < -5.4) p.set(HOME[0], 0, HOME[1]); rest.set('kitchen', 1); snd.play('doorHeavy', { volume: 0.15 }); E.bg(E.wait(1.2).then(() => rest.set('kitchen', 0))); }
  E.bg(w.go(...STAND, 1.1).then(() => w.face(0, -5.4)));
}
async function come(X, sp = 1.5) { const w = wt(X); if (Math.hypot(pos(w).x - SIDE[0], pos(w).z - SIDE[1]) > 0.3) await lim(X, w.go(...SIDE, sp), 12); await lim(X, w.face(0, -5.25), 2); }
const back = X => { const w = wt(X); X.E.bg(w.go(...HOME, 1.15).then(() => w.face(0, -6))); };
/** 手もとや床に、目が行く。そのまま何もさわらなければ、顔を上げる（まわりの人の様子が見えるように） */
const glimpse = (X, p, sec = 0.45, keep = 0.3) => X.E.bg((async () => { const { E } = X, a = E.me.yaw, b = Math.max(E.me.pitch, -0.4); await E.face(p, sec); const y = E.me.yaw, q = E.me.pitch; await E.wait(1.7); if (E.me.mode === 'sit' && !E.drag && E.me.yaw === y && E.me.pitch === q) await E.turn(a + Math.atan2(Math.sin(y - a), Math.cos(y - a)) * keep, Math.max(b, q), 0.7); })());

/** 店の人への合図：手をあげる／「すみません」／目が合う。給仕の方を一度でも見て、待っていれば 'wait'。まったく見ずにだまっていれば null */
async function signal(X, H, { max = WATCH, onTalk, stop, hint } = {}) {
  const { E } = X, w = wt(X), g = gu(X), me = [0, 1.2, -5.27]; let sig = null, eye = 0, seen = 0, t = 0;
  const off = H.listen({
    act: id => { if (id === 'hand') { sig ??= 'hand'; return true; } },
    talk: async id => { if (await onTalk?.(id)) return true; if (id === 'sumimasen' || id === 'onegai') { sig ??= 'voice'; return true; } },
  });
  while (!sig && !stop?.() && t < max) {
    await E.wait(0.2); t += 0.2; const p = pos(w), s = Math.round(t * 5);
    if (w.root.visible && E.looking([p.x, 1.35, p.z], 20)) seen += 0.2;
    if (w.root.visible) { eye = E.looking([p.x, 1.4, p.z], 9) ? eye + 0.2 : Math.max(0, eye - 0.1); if (eye >= 1.1) sig ??= 'eye'; }
    if (s === 30) react(X, g, 'glance', { at: [p.x, 1.4, p.z] });                    // ミナトさんが、給仕の方をちらり
    if (s === 65) react(X, w, 'glance', { at: me });
    if (s === 100) hint?.();
    if (s === 140 && !sig) E.bg(w.go(-1.0, -7.7, 0.7).then(() => w.face(0, -5.3)));   // 給仕が、そわそわ寄ってくる
    if (s === 185) react(X, g, 'glance', { at: [p.x, 1.4, p.z] });
  }
  off(); if (sig) { E.bg(w.nod(1)); if (sig === 'eye') await E.wait(0.4); }
  return sig ?? (seen >= 0.6 && !stop?.() ? 'wait' : null);
}
/** 「ありがとう」や、おじぎに、給仕がうれしい（点はない） */
async function thanks(X, H, lines, sec = 2.6) {
  let said = false; const off = H.listen({ act: id => { if (id === 'bow') return said = true; }, talk: id => { if (id === 'arigato') return said = true; } });
  await X.E.until(() => said, sec); off(); if (said) { react(X, wt(X), 'glad'); await wsay(X, pick(lines)); }
}

// ================================================================ 1 フォークかナイフが落ちる
const NAME = { fork: 'フォーク', knife: 'ナイフ', soupspoon: 'スプーン', fishfork: 'フォーク', fishknife: 'ナイフ', dessertfork: 'フォーク', dessertspoon: 'スプーン', butterknife: 'バターナイフ' };
async function drop(X, H) {
  const { E, D, snd } = X; appear(X);
  await E.until(() => (D.held.R || D.held.L) && !E.drag, 7);                          // 手に持っている物が、するっと。何も持っていなければ、ひじが当たる
  if (E.drag) await E.until(() => !E.drag, 6);
  const held = D.held.R ?? D.held.L, need = D.current?.o.tools ?? [], kind = held ?? need.find(k => D.tool(k)) ?? D.tools.find(t => t.where !== 'floor')?.kind;
  if (!kind) return; const tl = D.tool(kind), g = tl.g, sx = tl.side === 'L' ? -1 : 1, nm = NAME[kind], lay = [...tl.lay];
  g.updateWorldMatrix(true, false); const a = g.getWorldPosition(new V3()), f = [sx * 1.28, 0.012, -5.7];
  D.drop(kind); const th = E.get('floor:' + kind); if (th) th.on = false; H.root.attach(g); g.position.copy(a);
  E.bg(E.inner(held ? pick(['（あっ。手が、つるっと）', '（あっ。指から、旅立った）']) : '（あっ。ひじが、当たった）'));
  const hop = (x0, y0, z0, x1, z1, h, sec) => E.tween(sec, k => { g.position.set(lerp(x0, x1, k), lerp(y0, 0.012, k) + h * 4 * k * (1 - k), lerp(z0, z1, k)); g.rotation.set(k * 6.28, k * 2 + sx, 0); }, k => k);
  E.bg(E.wait(0.25).then(() => glimpse(X, [f[0], 0.1, f[2]], 0.5)));
  await hop(a.x, a.y, a.z, sx * 0.9, -5.58, 0.12, 0.5); snd.play('forkDrop'); shake(0.1); hush(X, 2.2);
  await hop(sx * 0.9, 0.012, -5.58, sx * 1.16, -5.66, 0.09, 0.28); await hop(sx * 1.16, 0.012, -5.66, f[0], f[2], 0.02, 0.16); g.rotation.set(0, 0.9 * sx, 0);
  E.arm('t.drop'); E.arm('t.signal'); H.step = 1; stare(X); react(X, gu(X), 'surprise', { at: f });

  let busy = false, grabbed = 0, calm = 0;
  const grab = async () => {
    if (busy || !H.live || H.step !== 1) return; busy = true; grabbed++;
    try {
      E.bg(E.turn(-1.2 * sx, -0.95, 0.35)); E.bg(E.height(0.8, 0.4)); await E.wait(0.4);                  // もぐって、頭を机にぶつける
      audio.play('hit'); shake(0.55); snd.play('glassClink', { volume: 0.6 }); react(X, gu(X), 'surprise'); await E.inner('（ゴン。……机の、うら側だ）');
      const put = () => { g.position.set(...f); g.rotation.set(0, 0.9 * sx, 0); };
      await E.miss('t.drop', { did: `落とした${nm}を、机の下にもぐって拾った`, undo: put, back: { h: 1.2, yaw: 0, pitch: -0.3 } }); put(); E.me.h = 1.2;
    } finally { busy = false; calm = 0; }
  };
  if (th) { Object.assign(th, { on: true, reach: 2.6, pad: 0.07, tap: grab, drop: () => { E.bg(grab()); return false; } }); H.add(() => th.remove()); }
  const sig = await signal(X, H, { stop: () => grabbed && !busy && (calm += 0.2) > 11, hint: () => react(X, gu(X), 'glance', { at: f }) });
  await E.until(() => !busy, 25); H.step = 2; if (th) th.on = false;
  if (sig) ok(E, 't.signal'); else if (grabbed) await E.miss('t.signal', { did: `${nm}を落としたのに、店の人に言わなかった` });
  ok(E, 't.drop');
  if (!sig || sig === 'wait') await wsay(X, pick(['……お客さま。床に、キラリと。', '……今、いい音が、いたしましたね。']));
  const w = wt(X), nu = H.obj(TB.cutlery(kind), [0, -9, 0]), to = [lay[0], TY + (lay[3] ?? 0), lay[1]];
  if (sx < 0) await lim(X, w.go(-1.9, -5.6, 1.4), 10);
  await lim(X, w.pickUp(g, nu, to, { side: sx < 0 ? 'left' : 'right', ry: lay[2] }), 14);
  nu.visible = false; g.visible = false; D.removeTool(tl); const t2 = D.addTool(kind, lay[0], lay[1], lay[2]); if (t2 && D.current?.used.has(kind)) D.current.used.add(kind);
  snd.play('forkPut'); await wsay(X, pick([`新しい${nm}で、ございます。`, `かわりの${nm}を。……落ちたほうは、休ませます。`, `どうぞ。こちらは、床を知らない${nm}です。`]));
  await thanks(X, H, ['いえ。拾うのが、とくいなもので。', 'おそれいります。何度でも、まいります。']); back(X);
}

// ================================================================ 2 ワインをこぼす
/** こすったしみは、だれかの三角メガネに似てくる */
function specs() { const g = group(null); for (const s of [-1, 1]) part(g, G.torus(0.034, 0.0055, PI * 2, 3), 0x5e0a20, { p: [s * 0.04, 0, 0], r: [-PI / 2, 0, PI / 2], s: [1, 1, 0.2], line: 0 }); part(g, G.box(0.03, 0.002, 0.007), 0x5e0a20, { line: 0 }); return bake(g); }
async function spill(X, H) {
  const { E, D, snd } = X, wine = D.glasses.wine; appear(X);
  if (wine.lv < 0.25) { wine.lv = 0.3; E.bg(wine.setLevel(0.3, 0.01)); }
  await E.until(() => E.idle < 0.5 && !E.drag, 7); if (E.drag) await E.until(() => !E.drag, 6);              // 手を動かした、その帰りに当たる
  const at = wine.at, r0 = 0, dir = 1, gt = E.get('glass:wine'); if (gt) gt.on = false; H.add(() => { if (gt) gt.on = true; wine.rotation.set(0, 0, 0); });
  E.bg(E.inner(pick(['（あっ。手の甲が、グラスに）', '（ゆれている。……グラスが、ゆれている）']))); glimpse(X, [at[0] + 0.05, TY, at[1]], 0.4, 0.6); snd.play('glassClink', { volume: 0.7 });
  await E.tween(0.7, k => { wine.rotation.z = r0 - dir * Math.sin(k * 15) * 0.2 * k; }, k => k);
  await E.tween(0.2, k => { wine.rotation.z = -dir * 1.45 * k; }, ease.in); wine.lv = 0.03; E.bg(wine.setLevel(0.03, 0.3)); snd.play('spill'); shake(0.18); hush(X, 1.8);
  const sp = [0.35, TY + 0.003, -5.86], stain = H.obj(TB.spill(WINE, 0.12), sp); let size = 0; const grow = (to, sec) => { size = Math.min(1, to); return E.bg(stain.grow(size, sec)); };
  grow(0.6, 3); stare(X); react(X, gu(X), 'surprise', { at: sp }); E.arm('t.spill'); E.arm('t.signal'); H.step = 1;
  await E.wait(0.8); E.bg(E.tween(0.5, k => { wine.rotation.z = -dir * 1.45 * (1 - k); }));

  let busy = false, calm = 0, rubs = 0, dabs = 0, care = false, art = null; const nap = D.napkin.g;
  /** ひざのナプキンで。hard＝ごしごし、そうでなければ、そっとおさえる */
  const cloth = async hard => {
    if (busy || !H.live || H.step !== 1) return; busy = true;
    try {
      H.root.attach(nap); E.bg(nap.set('crumple', 0.1)); nap.rotation.set(0, 0, 0); snd.play('cloth'); const n = hard ? rubs ? 5 : 2 : 1, y = TY + 0.012;
      await E.tween(hard ? 1.1 : 1.3, k => { nap.position.set(sp[0] + (hard ? Math.sin(k * PI * 2 * n) * 0.1 : 0), y + (hard ? 0 : 0.05 * Math.abs(Math.cos(k * PI))), sp[2] + (hard ? Math.sin(k * 9) * 0.04 : 0)); E.handAt('R', nap.position, { curl: 0.5 }); }, k => k);
      nap.stain?.(hard ? 3 : 1);
      if (hard) {
        rubs++; grow(size + 0.16, 0.6); snd.play('cloth');
        if (rubs === 2) { art = H.obj(specs(), [sp[0], TY + 0.006, sp[2]]); art.scale.setScalar(0.2); E.bg(E.tween(0.5, k => art.scale.setScalar(0.2 + 0.9 * k), ease.back)); react(X, gu(X), 'wince', { at: sp }); E.bg(E.inner('（しみが、だれかの三角メガネに、似てきた）')); await E.miss('t.spill', { did: '自分のナプキンで、机のしみをごしごしふき回った' }); }
        else E.bg(E.inner(rubs === 1 ? '（……広がった）' : '（ふくほど、育つ）'));
      } else if (!dabs++) E.bg(E.inner('（そっと。……しみが、少し、引っこした）'));
      await D.setNapkin('lap', 0.3);
    } finally { busy = false; calm = 0; }
  };
  H.on('napkin', e => { if (!busy && (e.state === 'table' || e.state === 'neat')) E.bg(cloth(false)); });
  const t = H.thing('tr-stain', stain, { reach: 1.7, pad: 0.03, first: 20, swipe: () => cloth(true), tap: () => cloth(false) });
  const sig = await signal(X, H, {
    stop: () => rubs + dabs && !busy && (calm += 0.2) > 14,
    onTalk: async id => {                                                             // 「すみません」は、まずミナトさんへ。給仕にも聞こえる
      if (id !== 'sumimasen' || care) return false; care = true; react(X, gu(X), 'glad');
      await gsay(X, pick(['かかっていませんよ。白いクロスは、こういう日のために白いんです。', 'だいじょうぶ。……ちょっと、花の形に見えますね。', '服は無事です。わたしなんて前に、机ごと、いきました。'])); return false;
    },
  });
  await E.until(() => !busy, 12); H.step = 2; t.on = false;
  if (sig) ok(E, 't.signal'); else if (rubs + dabs) await E.miss('t.signal', { did: 'こぼしたのに、店の人に言わず、自分だけでなんとかしようとした' });
  ok(E, 't.spill'); if (!sig || sig === 'wait') E.bg(wsay(X, 'おや。クロスに、花が咲きましたね。'));
  await come(X); const w = wt(X), sheet = group(null); part(sheet, G.round(0.3, 0.3, 0.004, 0.012), 0xfffdf6, { r: [-PI / 2, 0, 0], line: 0.4 }); H.root.add(sheet); left.add(sheet);
  sheet.position.set(0.9, 1.0, -5.8); E.bg(w.gesture('please', sp, 0.4)); snd.play('clothPut'); await E.tween(0.6, k => { sheet.position.set(lerp(0.9, sp[0], k), lerp(1.0, TY + 0.003, k), lerp(-5.8, sp[2], k)); sheet.rotation.set(0, 0.05, 0.5 * (1 - k)); }, ease.out);
  D.root.attach(sheet); stain.visible = false; if (art) art.visible = false;
  await wsay(X, rubs > 1 ? 'おまかせください。……ナプキンも、新しい物に。だいぶ、お疲れのようですので。' : pick(['おまかせください。……はい、雪が降りました。', '失礼いたします。クロスも、ひと休みです。']));
  if (rubs) E.bg(nap.stain?.(0)); E.bg(w.pour(wine, { level: 0, color: WINE }).then(() => w.dropBottle())); await E.wait(1.6); await D.pourInto('wine', 1.8, 0.5);
  if (!care) await gsay(X, pick(['わたしは、無事です。……グラスも、ほっとしています。', 'ろうそくが、いちばん、びっくりしていました。']));
  await thanks(X, H, ['いえ。こぼれるのも、ワインの仕事でして。', 'おそれいります。クロスは、あと40枚ございます。'], 2.2); w.dropBottle(); back(X);
}

// ================================================================ 3 電話が鳴る
const CALLS = [
  { who: 'シェ・ドキドキ', d: 'maitre', by: '電話の声', say: 'シェ・ドキドキです。ご予約の確認で……あ、お姿が、見えております。' },
  { who: '宅配便', by: '電話の声', say: 'お荷物、玄関の前なんですが……え、レストラン？ いいですねえ！' },
  { who: 'じぶんの家', by: '電話の声', say: 'るすばん電話です。1件です。「今夜は、音を切っておくこと」。' },
  { who: 'はいしゃさん', by: '電話の声', say: '来週のご予約の件で……今、かんでる音、しませんでした？' },
];
function phoneModel() { const g = group(null); part(g, G.round(0.066, 0.135, 0.009, 0.01), 0x23232b, { line: 0.5 }); part(g, G.round(0.058, 0.122, 0.003, 0.007), 0x9fe8ff, { p: [0, 0, 0.0055], line: 0, flat: true }); part(g, G.round(0.022, 0.022, 0.003, 0.01), 0x37c26a, { p: [0, -0.035, 0.0075], line: 0, flat: true }); return g; }
async function ring(X, H) {
  const { E, UI, snd, mem } = X, call = pick(CALLS); await E.until(() => !E.drag, 6); mem.silent = false; E.arm('t.ring'); H.step = 1; snd.chatter(0);
  let end = null, t = 0, busy = false, beat = 9, talking = false;
  const ph = H.obj(phoneModel(), [0.035, -0.42, -0.42], [-0.3, -0.12, -0.12], cam), quiet = () => { snd.stop('phoneRing'); snd.stop('phoneVibe'); snd.chatter(0.6); }; H.add(quiet);
  E.bg(E.tween(0.5, k => { ph.position.y = lerp(-0.42, -0.175, k); }, ease.out)); H.frame((dt, s) => { ph.rotation.z = -0.12 + (end || talking ? 0 : Math.sin(s * 70) * 0.05 * (s % 1.5 < 0.9 ? 1 : 0)); });
  const answer = async () => {
    talking = true; snd.stop('phoneRing'); react(X, gu(X), 'surprise'); await says(X, null, 'あなた', 'もしもし！！ はい！ 今？ 今ね、レストラン！！'); E.bg(X.cast.stare([0, 1.2, -5.2], 2));
    await says(X, call.d ? X.cast[call.d] : null, call.by, call.say); await E.miss('t.ring', { did: '鳴った電話に、席で出て、大きな声で話した' }); talking = false; beat = 9;
  };
  const take = async () => {                                                           // 手に取ると、画面が見える。出るか切るかは、ふつうのスマホと同じ
    if (busy || end) return; busy = true;
    try {
      const hand = new Promise(r => { poke = r; }), id = await (botOn ? hand : UI.phone({ title: '着信', html: `<p style="text-align:center;font-size:1.3em">${call.who}</p>`, buttons: [{ id: 'deru', label: '出る', kind: 'main' }, { id: 'kiru', label: '切る', kind: 'red' }, { id: 'oto', label: '音を消す', kind: 'sub' }] }));
      if (end || !H.live) return; if (id === 'deru') await answer(); else if (id === 'kiru' || id === 'oto') end = id;
    } finally { poke = null; busy = false; }
  };
  H.cut = id => { end ??= id; }; H.answer = answer; H.thing('tr-phone', ph, { reach: 3, pad: 0.03, first: 60, tap: take, swipe: take });
  let said = false;
  const off = H.listen({
    act: id => { if (id === 'stand' && !talking) { end ??= 'out'; return true; } },
    talk: async id => { if (id === 'sekihazusu') { said = true; E.bg(gsay(X, 'どうぞ、どうぞ。')); return true; } if (id === 'sumimasen') { react(X, gu(X), 'glad'); E.bg(gsay(X, pick(['いえいえ。どうぞ、お気になさらず。', 'いえ。わたしのかと思って、どきっとしました。']))); return true; } },
  });
  while (!end && t < WATCH) {
    await E.wait(0.2); if (talking) continue; if (!busy) t += 0.2; if ((beat += 0.2) >= 3.4) { beat = 0; if (!E.ring()) snd.play('phoneRing'); snd.play('phoneVibe', { volume: 0.5 }); }
    const s = Math.round(t * 5); if (s === 8) stare(X); if (s === 18) react(X, gu(X), 'surprise'); if (s === 70) E.bg(E.inner('（……だれの電話だろう。胸のあたりが、光っている）')); if (s === 130) stare(X, 'wince'); if (s === 170) react(X, wt(X), 'cough');
    if (t > 20 && !E.has('t.ring')) { E.log.set('t.ring', { id: 't.ring', state: 'miss', did: '電話を、長いあいだ鳴らしっぱなしにした', clock: E.clock, ch: E.ch, n: 1 }); note('miss', 't.ring', '電話を、長いあいだ鳴らしっぱなしにした'); E.slip('t.ring', '電話を、長いあいだ鳴らしっぱなしにした'); }   // 講師は呼ばず、だまって記録
  }
  H.step = 2; quiet(); off(); mem.silent = true;
  if (end === 'out') {                                                                 // 席の外へ。用はすぐ終わる
    ok(E, 't.ring'); if (!said) react(X, gu(X), 'surprise'); await UI.fade(true, 0.5); ph.visible = false; snd.play('stepCarpet'); await E.wait(0.8); await E.inner(`（${call.who}……。あとで、かけ直そう）`); await UI.fade(false, 0.5);
    await gsay(X, said ? 'おかえりなさい。' : 'おかえりなさい。急に消えたので、手品かと。'); return;
  }
  if (end) { ok(E, 't.ring'); snd.play('tapUi'); } E.bg(E.tween(0.35, k => { ph.position.y = lerp(-0.175, -0.45, k); }, ease.in)); await E.wait(0.7);
  await gsay(X, end ? pick(['……で、何の話でしたっけ。', '今の曲、しぶいですね。', '……店じゅうが、同じ息をはきましたね。']) : pick(['……止まりましたね。みなさん、ポケットを調べていました。', '……終わった。長い曲でしたね。']));
}

// ================================================================ 4 席を立ちたくなる
/** 皿と皿の間か。自分の皿が空になった時や、半分より食べて食器をそろえた時も、間とみなす */
const between = (X, o) => { if (o.gap?.()) return true; const c = X.D.current; return !c || c.left < 0.06 || c.left < 0.5 && X.D.rest() === 'end'; };
async function away(X, H, o = {}) {
  const { E, D, UI, snd, rest } = X, g = gu(X), nap = D.napkin; let said = false, up = false; H.step = 1; H.gap = false;
  E.bg(E.inner('（……お手洗い）')); appear(X); if (!o.gap) D.guest.go();                  // ミナトさんは、食べ続ける
  const off = H.listen({ act: id => { if (id === 'stand' && !up) return up = true; }, talk: async id => { if (id !== 'sekihazusu') return false; if (!said) { said = true; E.bg(g.nod(1)); E.bg(gsay(X, pick(['ええ、ごゆっくり。', 'どうぞ。パンは、見張っておきます。']))); } return true; } });
  let free = 0, t = 0;                                                                 // 立てる時になってから40秒。立たなくても、まちがいではない
  while (!up && free < 40 && t < 170 && !(t > 60 && E.idle > 55)) { await E.wait(0.2); t += 0.2; if (between(X, o)) free += 0.2; H.gap = free > 0.4; if (Math.round(t * 5) === 90) E.bg(E.inner('（……お水は、もう、やめておこう）')); }
  if (!up) { off(); return E.inner('（……おさまった。気のせいだったらしい）'); }

  // ---- 立つ
  const gap = between(X, o); H.step = 2; E.arm('t.leave'); D.guest.pause();                       // t.seat は、出かける時の置き場所で決まる。机や背に置く流儀もあるので、そこなら記録しない
  if (!said) { react(X, g, 'surprise'); await E.until(() => said, 3.5); }                    // 立ちながら言っても、よい
  if (said) ok(E, 't.leave'); else await E.miss('t.leave', { did: gap ? 'なにも言わずに、席を立った' : '料理のとちゅうで、だまって席を立った' });   // ひとこと言えば、料理が残っていてもよい（docs/hb-fact-3.md）
  if (!said) E.bg(gsay(X, pick(['……え。あの、どちらへ？', '……おこらせること、言いましたっけ。'])));
  for (const s of ['L', 'R']) if (D.held[s]) { const k = D.held[s]; D.putDown(k, s === 'L' ? 8 : 4); }
  D.standing = true; H.add(() => { D.standing = false; }); snd.play('chairPull'); E.bg(E.tween(0.7, k => rest.set('chairMe', k))); E.bg(E.height(1.55, 0.8)); await E.wait(0.35); D.standNapkin(); await E.goTo(OUT, 0.8); E.mode('walk');
  UI.setAct('stand', { label: 'すわる', icon: 'sit' }); H.add(() => UI.setAct('stand', { label: '立つ', icon: 'stand' }));
  await E.face([0, 0.55, -4.88], 0.4); const nt = E.get('napkin'); if (nt) { nt.plane = TY; H.add(() => { delete nt.plane; }); }

  // ---- ナプキンは、いす（背でもよい）・机・手のまま・床。どこに置いても、出かけるまでは置き直せる
  let sit = false; const hand = () => nap.state === 'hand' || /^lap/.test(nap.state);
  H.thing('chairMe', rest.o.chairMe, { reach: 1.9, tap: () => { if (hand()) return D.setNapkin('seat'); sit = true; } });
  H.thing('tr-table', rest.o.table, { reach: 1.4, first: -30, tap: () => { if (hand()) return D.setNapkin('table'); } });
  off(); H.listen({ act: id => { if (id === 'stand') { sit = true; return true; } }, talk: async id => { if (id === 'sekihazusu') { E.bg(gsay(X, 'はい、ごゆっくり。')); return true; } } }); H.step = 3;
  const far = () => E.dist(...OUT);
  let bye = null, gone = false; const goodbye = () => bye ??= E.bg((async () => {               // 机のナプキン＝「もう帰る」。給仕は、仕事が早い
    const w = wt(X); await lim(X, w.go(-0.95, -4.4, 1.6), 10); await lim(X, w.face(0, -5), 1); E.bg(E.tween(0.8, k => rest.set('chairMe', 1 - k))); snd.play('chairPull'); await wsay(X, '本日は、まことに、ありがとうございました。'); react(X, g, 'surprise'); await gsay(X, '……え。わたしも、帰る流れですか？'); await wsay(X, '……まだ、お食事の……？ し、失礼いたしました！'); rest.set('chairMe', 1); back(X);
  })());
  const depart = async () => {
    if (gone) return; gone = true; const s = nap.state; if (s === 'seat') return ok(E, 't.seat');
    if (hand()) { stare(X); E.bg(E.inner('（ナプキンが、ひらひら、ついてくる）')); await E.miss('t.seat', { did: 'ナプキンを手に持ったまま、お手洗いへ歩いた' }); }
    else if (s === 'floor') await E.miss('t.seat', { did: 'ナプキンを、床に落としたまま、席を外した' });
    else goodbye();                                                                    // ミスではない。給仕が、早とちりするだけ
  };

  // ---- 化粧室へ
  let wc = false; H.thing('tr-wc', rest.o.wcDoor, { reach: 1.9, tap: () => { wc = true; } }); H.add(() => rest.set('wc', 0));
  for (t = 0; !wc && t < 110;) {
    await E.wait(0.2); t += 0.2; if (far() > 1.5) await depart(); if (E.dist(...WC) < 0.95) wc = true;
    if (sit && !gone) { if (far() < 1.5) break; sit = false; } if (sit && far() < 1.2) break; sit = false;                 // 気が変わって、すわる
    if (Math.round(t * 5) === 200 && !bye) { const w = wt(X); E.bg(w.go(1.2, -7.75, 1.2).then(() => w.gesture('please', [WC[0], 1.2, WC[1]]))); E.bg(wsay(X, 'お手洗いは、あちらの奥でございます。')); }
  }
  if (!sit) {
    await depart(); snd.play('doorHeavy', { volume: 0.4 }); E.bg(E.tween(0.5, k => rest.set('wc', k))); await UI.fade(true, 0.7); if (bye) await lim(X, bye, 7); H.step = 4; snd.play('pourWater', { volume: 0.4 });
    await E.inner(pick(['（……ふう。タオルが、うちのふとんより、ふかふかだ）', '（鏡のすみに、赤い三角メガネが……いや、気のせいだ）', '（石けんまで、わたしより、いい香りがする）']));
    if (nap.state !== 'seat') await D.setNapkin('seat', 0.05); nap.g.rotation.set(0, 0, 0); E.warp(4.95, WC[1], PI / 2); E.me.pitch = 0; E.mode('walk'); rest.set('wc', 0); await E.wait(0.2); await UI.fade(false, 0.6); H.step = 5; sit = false; D.guest.pause();
    for (t = 0; !sit && t < 110;) { await E.wait(0.2); t += 0.2; if (sit && far() > 1.7) sit = false; if (Math.round(t * 5) === 200) E.bg(gsay(X, '……こっちです。こっち。（小声）')); }
    if (!sit) { E.bg(wsay(X, 'お席まで、ごいっしょに。')); await UI.fade(true, 0.5); E.warp(...OUT, 0); await UI.fade(false, 0.5); }
  }
  // ---- すわる
  H.step = 6; E.mode('still'); E.get('chairMe')?.remove(); D.standing = false; snd.play('chairPull'); E.bg(E.tween(0.8, k => rest.set('chairMe', 1 - k))); await D.seat(); E.mode('sit'); E.me.base = 0; await D.setNapkin('lap', 0.3);
  if (gone) await gsay(X, pick(['おかえりなさい。パンは、逃げませんでした。', 'おかえりなさい。窓の明かりが、3つ、ふえましたよ。', 'おかえりなさい。その間に、わたしの話が、1つ、面白くなりました。'])); if (!o.gap) D.guest.go();
}

// ================================================================ 5 たのんでいない料理（点はない。まわりの反応だけ）
async function wrong(X, H) {
  const { E, snd } = X, w = wt(X), nb = others(X).filter(o => pos(o).z < -7).sort((a, b) => Math.abs(pos(a).x - 1.5) - Math.abs(pos(b).x - 1.5))[0] ?? others(X)[0], dk = rnd() < 0.5 ? 'cake' : 'terrine', nm = { cake: 'ケーキ', terrine: 'テリーヌ' }[dk], spot = [0.4, TY + 0.004, -5.74];
  const dish = H.obj(TB.dish(dk), [0, -9, 0]), lid = TB.cloche(); dish.scale.setScalar(0.82); dish.add(lid); lid.position.y = 0.006;
  w.root.visible = true; if (pos(w).x < -5.4) pos(w).set(HOME[0], 0, HOME[1]); E.bg(w.carry(dish, 'both', { sec: 0.01 })); await lim(X, w.serve(dish, spot, 'right', { parent: H.root }), 14);
  if (dish.parent !== H.root) { w.drop(dish, H.root); } dish.position.set(...spot); dish.rotation.set(0, 0, 0); dish.visible = true; snd.play('cloche'); E.bg(E.tween(0.6, k => { lid.position.set(0.1 * k, 0.3 * k, 0); lid.rotation.z = -0.5 * k; if (k > 0.98) lid.removeFromParent(); }));
  await wsay(X, dk === 'cake' ? 'お誕生日、おめでとうございます。……本日の、主役のケーキでございます。' : 'テリーヌでございます。ご希望どおり、角を、まっすぐに。');
  E.bg(w.go(...STAND, 1.1).then(() => w.face(0, -5.4))); H.step = 1; glimpse(X, spot, 0.5, 0.75); await E.inner(dk === 'cake' ? '（……きょうは、誕生日ではない）' : `（……${nm}？ たのんだかな）`); if (nb) { react(X, nb, 'surprise', { at: [0.4, 0.8, -5.8] }); }
  let ate = false, stop = false;
  const eat = async () => {
    if (ate || stop) return; ate = true; const c = dish.take?.(); snd.play('chew'); if (c?.isObject3D) c.removeFromParent(); X.D.eat(2.4); await E.inner('（おいしい。……おいしいのが、こわい）'); react(X, nb, 'wince', { at: [0.4, 0.8, -5.8] }); await says(X, nb, NB, `……あの。それ、わたしの${nm}では。`); stop = true;
  };
  const th = H.thing('tr-dish', dish, { reach: 1.8, drag: true, first: 60, tap: eat, drop: i => { if (i.self) E.bg(eat()); return false; } });
  const sig = await signal(X, H, { max: 34, stop: () => ate, hint: () => react(X, nb, 'glance', { at: [0.4, 0.8, -5.8] }), onTalk: async id => { if (id === 'arigato' || id === 'oishii') { await gsay(X, `……たのみましたっけ、${nm}。`); return true; } if (id === 'nani') { await gsay(X, `${nm}……ですよね。わたしのでは、ないです。`); return true; } return false; } });
  await E.until(() => !ate || stop, 14); H.step = 2; th.on = false;
  if ((!sig || sig === 'wait') && !ate) { await says(X, nb, NB, `あの……。その${nm}と、さっきから、目が合うんです。`); }
  await come(X);
  if (ate) { await wsay(X, `……お味は、いかがでしたか。いえ、おとなりの、${nm}でして。`); await says(X, nb, NB, 'おいしかったなら、いいんです。……いいんです。'); }
  else if (sig && sig !== 'wait') { await wsay(X, '……！ 失礼いたしました。おとなりの、お料理でございます。'); react(X, nb, 'glad'); await says(X, nb, NB, 'たすかりました。ずっと、目で追いかけていました。'); }
  else await wsay(X, `も、申しわけございません。${nm}を、お返しいたします。`);
  await lim(X, w.clear([dish], 'right'), 9); snd.play('plateClear', { volume: 0.5 }); E.bg(w.go(...HOME, 1.2)); await E.wait(2.6); w.drop(dish)?.removeFromParent(); dish.removeFromParent();
}

// ================================================================ 6 スープに、小さなシェフの帽子（点はない）
function toque() {
  const g = group(null); part(g, G.cyl(0.0125, 0.0132, 0.013, 16), 0xfffdf6, { p: [0, 0.0065, 0], line: 0.3 }); part(g, G.cyl(0.0136, 0.0138, 0.004, 16), 0xc8283c, { p: [0, 0.003, 0], line: 0 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; part(g, G.sphere(0.0082, 12), 0xfffdf6, { p: [Math.cos(a) * 0.0088, 0.0172, Math.sin(a) * 0.0088], line: 0.3 }); } part(g, G.sphere(0.0105, 12), 0xfffdf6, { p: [0, 0.0205, 0], line: 0.3 }); return bake(g);
}
async function hat(X, H) {
  const { E, D, snd } = X, c = D.current, y0 = TY + (c?.soup ? 0.024 : 0.03), base = [0.018, y0, -5.79], h = H.obj(toque(), [base[0], y0 - 0.03, base[2]]); let held = false, stop = null; appear(X); if (E.drag) await E.until(() => !E.drag, 6);
  snd.play('soupScoop'); await E.tween(0.7, k => { h.position.y = lerp(y0 - 0.03, y0, k); }, ease.back); H.step = 1; H.frame((dt, s) => { if (!held && E.drag?.t.id !== 'tr-hat') { h.position.y = y0 + Math.sin(s * 2.1) * 0.0022; h.rotation.set(Math.sin(s * 1.7) * 0.14, s * 0.35, 0.1); } });
  glimpse(X, base, 0.5); await E.inner('（スープに、ぼうしが、浮いている）');
  const show = async () => { if (stop) return; stop = 'show'; held = true; const a = h.position.clone(); await E.tween(0.4, k => { h.position.set(lerp(a.x, 0.04, k), lerp(a.y, 1.24, k), lerp(a.z, -5.72, k)); h.scale.setScalar(1 + 1.2 * k); E.handAt('R', h.position); }); snd.chatter(0); E.bg(X.cast.stare([0, 1.2, -5.2], 2)); await says(X, null, 'あなた', 'ぼうしが！！ 入っています！！'); snd.chatter(0.6); };
  const chew = async () => { if (stop) return; stop = 'eat'; held = true; h.visible = false; snd.play('chew'); D.eat(3); react(X, gu(X), 'surprise'); await E.inner('（……フェルトの、味）'); };
  let looks = 0; const th = H.thing('tr-hat', h, { reach: 1.6, pad: 0.012, drag: true, first: 80, tap: () => E.inner(['（小さい。……だれのだろう）', '（ぬい目まで、ていねいだ）', '（目が合った気がする。目は、ないのに）'][Math.min(2, looks++)]), drop: i => { if (i.up) E.bg(show()); else if (i.self) E.bg(chew()); return false; } });
  const sig = await signal(X, H, { max: 34, stop: () => stop, onTalk: async id => { if (id !== 'nani') return false; await gsay(X, '……ぼうし、ですね。どこから見ても。'); return true; } });
  if (stop) await E.wait(1.2); H.step = 2; th.on = false; if ((!sig || sig === 'wait') && !stop) await gsay(X, '……それ、浮いてますよね。わたしにだけ、見えているのかと。');
  await come(X); held = true; const w = wt(X);
  if (stop === 'show') { await wsay(X, 'お、お静かに……。シェフの、だいじな、ぼうしの飾りで……。'); await gsay(X, 'お店じゅうが、自分のスープを、のぞきこんでいます。'); }
  else if (stop === 'eat') { await wsay(X, 'シェフが、ぼうしの飾りを、さがしておりまして。……え？ ……え？'); await gsay(X, '……いい歯ごたえでしたか？'); }
  else { await wsay(X, '（小声）……！ シェフが、朝から、さがしておりました。'); E.bg(w.bow(1)); }
  if (h.visible) { const a = h.position.clone(), s = h.scale.x; await E.tween(0.5, k => { h.position.set(lerp(a.x, 0.75, k), lerp(a.y, 1.08, k), lerp(a.z, -5.8, k)); h.scale.setScalar(lerp(s, 1, k)); }); h.visible = false; }
  if (c?.soup) { snd.play('soupScoop'); E.bg(c.dish.setLevel(Math.max(c.left, 0.6), 1.2)); } await wsay(X, stop === 'eat' ? 'お口直しに、スープを、足しておきます。' : 'スープは、新しい物に、いたしました。'); back(X);
}

// ================================================================ えらぶ
const RUN = { drop, spill, ring, away, wrong, hat }, SCORED = ['drop', 'spill', 'away'];
const CAN = { soup: ['hat', 'hat', 'drop', 'wrong'], fish: ['drop', 'spill', 'away', 'wrong'], meat: ['spill', 'drop', 'away', 'wrong'] };
let last = '';
/** 店に入る前に音を切っていないか。入口の場面を通っていない時は「切ってある」とみなす */
const loud = (E, mem) => mem.silent === false || (mem.silent == null && ['miss', 'blind'].includes(E.has('d.silent')));
export function plan(mem) {
  sweep(); let set = {}, key = '';
  for (let i = 0; i < 60; i++) {
    set = {}; const whens = ['soup', 'fish', 'meat']; if (rnd() < 0.45) whens.splice(rnd() * 3 | 0, 1);
    for (const w of whens) set[w] = pick(CAN[w].filter(k => !Object.values(set).includes(k) && !(k === 'hat' && mem.menu === 'B')));
    const v = Object.values(set); key = Object.entries(set).join(); if (v.some(k => SCORED.includes(k)) && v.filter(k => !SCORED.includes(k)).length < 2 && key !== last) break; // 点のある物を必ず1つ。前と同じ組は出ない
  }
  last = key; let rang = false; const done = new Set();
  const f = mem.trouble = async (X, when) => {
    if (done.has(when)) return; done.add(when); let k = set[when];
    if (!rang && when !== 'soup' && loud(X.E, mem)) { rang = true; k = 'ring'; }                 // 音を切っていないと、ここで必ずひびく
    if (k === 'hat' && !X.D.current?.soup) k = 'drop';                                        // スープの皿でなければ、ぼうしは浮かばない
    if (k === 'drop' && !X.D.tools.length) k = 'wrong';
    if (k) await within(X, k, {});
  };
  f.set = set; f.bot = tick; return set;
}

// ================================================================ 試験の動き：今起きている事に、1回だけ手を出す
export async function tick(X, mode) {
  const n = now; if (!n?.step || n.did === n.step || mode === 'idle') return false; const { E } = X, bad = mode === 'bad' || mode === 'table', mark = () => { n.did = n.step; }, still = () => now === n && n.step === n.did;
  if (n.kind === 'drop' && n.step === 1) { mark(); if (bad) { E.things.forEach((t, id) => { if (id.startsWith('floor:')) E.doTap(id); }); } else { await E.wait(1); E.doAct('hand'); } }
  else if (n.kind === 'spill' && n.step === 1) { mark(); await E.wait(1.2); if (bad) for (let i = 0; i < 2 && still(); i++) { E.doSwipe('tr-stain', 'left'); await E.wait(3); } else E.doTalk('sumimasen'); }
  else if (n.kind === 'ring' && n.step === 1) {
    mark(); await E.wait(1); botOn = true; const press = async id => { E.doTap('tr-phone'); await E.until(() => poke, 3); poke?.(id); await E.wait(0.5); };
    try { if (bad) { await press('deru'); await E.until(() => E.has('t.ring'), 40); await E.until(() => !E.busy, 60); await E.wait(1); } await press('kiru'); } finally { botOn = false; }
  } else if (n.kind === 'away') {
    if (n.step === 1) {
      if (!bad && !n.gap) { const c = X.D.current; if (!c) return false; if (c.left > 0.05) { c.o.tools?.forEach(k => { if (X.D.tool(k)?.where !== 'held') X.D.hold(k); }); await c.sim({ k: 0.12, sec: 0.6 }); } else { c.o.tools?.forEach((k, i) => X.D.putDown(k, 4.2 + i * 0.3)); await E.wait(1); } return true; }   // 食べ終わってから立つ
      mark(); if (!bad) { E.doTalk('sekihazusu'); await E.wait(2.5); } E.doAct('stand'); }
    else if (n.step === 3) { mark(); await E.wait(1); if (!bad) E.doTap('chairMe'); else if (mode === 'table') E.doTap('tr-table'); await E.wait(1.5); E.warp(2.4, -6.7, -1.9); await E.wait(1); E.warp(5.2, -9, -PI / 2); }
    else if (n.step === 5) { mark(); await E.wait(1); E.warp(...OUT, 0); await E.wait(0.4); E.doAct('stand'); }
  } else if (n.kind === 'wrong' && n.step === 1) { mark(); await E.wait(4); if (still()) bad ? E.doTap('tr-dish') : E.doAct('hand'); }
  else if (n.kind === 'hat' && n.step === 1) { mark(); await E.wait(4); if (still()) bad ? await E.doDrag('tr-hat', { up: 1 }) : E.doAct('hand'); }
  return true;
}

// ================================================================ 練習の場面：席で、食事のとちゅう
let R = null;
/** お題と、その場のボタン（guide.js）。食事の途中（ch-meal）からも呼ばれる */
export function guide(X) {
  const n = now, { E, D } = X; if (!n?.live || !n.step) return null; const g = events(X, n); if (g) g.ask = asks(X, n); if (g) g.touch ??= { drop: /^floor:/, spill: /^tr-stain$/, ring: /^tr-phone$/, wrong: /^tr-dish$/, hat: /^tr-hat$/ }[n.kind] ?? (n.step === 1 ? /^x\./ : null); return g;
}
/** マナーの分かれ道（guide.js の ask） */
function asks(X, n) {
  const { E, D } = X, hand = (label, o = {}) => ({ id: 'hand', label, ok: true, run: () => E.doAct('hand'), ...o }), tail = '-' + (n.no ??= ++askN);
  if (n.step === 1) switch (n.kind) {
    case 'drop': return { id: 'drop' + tail, pt: 't.drop', q: 'カラーン！ 落としてしまった。\n店じゅうが、こちらを見ている。どうする？', moves: [hand('店の人に、軽く手をあげる'), { id: 'pick', label: '机の下にもぐって、拾う', max: 5, run: async () => { for (const k of E.things.keys()) if (k.startsWith('floor:')) { E.doTap(k); break; } await E.wait(2.5); }, did: '落とした物を、自分で拾おうとした', fix: () => E.doAct('hand') }, { id: 'kick', label: 'そっと、足でかくす', max: 18, run: () => GAG.kick(X), did: '落とした食器を、足で、いすの下にかくした', ex: 'だれかが、ふんでころぶ。はずかしくない。店の人に合図すれば、新しい物が来る。', fix: () => E.doAct('hand') }] };
    case 'spill': return { id: 'spill' + tail, pt: 't.spill', q: 'ワインを、こぼした！\nしみが、広がっていく。どうする？', moves: [hand('店の人に合図して、まかせる'), { id: 'rub', label: 'ナプキンで、ごしごしふく', max: 9, run: async () => { E.doSwipe('tr-stain', 'left'); await E.wait(1.5); E.doSwipe('tr-stain', 'right'); await E.wait(1.6); }, did: '自分のナプキンで、机のしみをごしごしふき回った', fix: () => E.doAct('hand') }, { id: 'hide', label: '皿を動かして、しみをかくす', max: 18, run: () => GAG.cover(X), did: '皿を動かして、しみをかくした', ex: 'あとで見つかると、もっと気まずい。すぐ合図すれば、店の人が、白い布をかけてくれる。', fix: () => E.doAct('hand') }] };
    case 'ring': return { id: 'ring' + tail, pt: 't.ring', now: true, q: '静かな店に、着信音！\nあなたの、スマホだ。どうする？', moves: [{ id: 'oto', label: 'すぐに音を止めて、しまう', ok: true, run: () => n.cut?.('oto') }, { id: 'out', label: 'ひとこと言って、席の外で出る', ok: true, title: '急ぎの電話は、席の外で', ex: '仕事や家族の急ぎの電話なら、これでよい。「失礼します」と言って、席をはなれる。', run: async () => { await E.doTalk('sekihazusu'); n.cut?.('out'); } }, { id: 'deru', label: '出て「今、レストラン！」', max: 14, run: () => n.answer?.(), did: '鳴った電話に、席で出て、大きな声で話した', fix: () => n.cut?.('kiru') }] };
    case 'wrong': return { id: 'wrong' + tail, pt: 't.signal', q: 'たのんでいない料理が、置かれた。\nとてもおいしそうだ。どうする？', moves: [hand('店の人を呼んで、たしかめる', { title: 'おかしいと思ったら、店の人に', ex: 'まちがいは、早く言うほど、みんながたすかる。せめる言い方は、しなくてよい。' }), { id: 'nani', label: 'ミナトさんに「たのみました？」', ok: true, talk: 'nani', title: 'おかしいと思ったら、たしかめる', ex: '相手がたのんだ物かもしれない。2人とも知らなければ、店の人を呼ぶ。' }, { id: 'eat', label: 'だまって、食べる', max: 12, run: async () => { E.doTap('tr-dish'); await E.wait(3); }, did: 'たのんでいない料理を、だまって食べた', title: 'おかしいと思ったら、店の人に', ex: 'ほかの席の人が、待っているかもしれない。食べる前に、店の人に聞く。' }] };
    case 'hat': return { id: 'hat' + tail, pt: 't.signal', q: 'スープの中に、小さなぼうしが、うかんでいる。\nどうする？', moves: [hand('店の人に合図して、そっと見せる', { title: '変な物が入っていたら、しずかに店の人へ', ex: '大声で言わなくても、すぐに取りかえてくれる。まわりの席も、いやな気持ちにならない。' }), { id: 'show', label: '高くかかげて、みんなに見せる', max: 9, run: () => E.doDrag('tr-hat', { up: 1 }), did: 'スープのぼうしを、店じゅうに見せた', title: '変な物が入っていたら、しずかに店の人へ', ex: 'まわりの人の食事まで、台なしになる。店の人にだけ、そっと知らせる。', fix: () => E.doAct('hand') }, { id: 'eat', label: 'これも料理だ。食べてみる', max: 9, run: () => E.doDrag('tr-hat', { self: 1 }), did: 'スープのぼうしを、食べようとした', title: '変な物が入っていたら、しずかに店の人へ', ex: 'がまんして食べなくてよい。店の人に合図すれば、すぐに取りかえてくれる。', fix: () => E.doAct('hand') }] };
    case 'away': { const c = D.current, busy = !n.gap && c && !c.fin && c.left > 0.06, go = said => async () => { if (said) { await E.doTalk('sekihazusu'); await E.wait(0.6); } E.doAct('stand'); await E.wait(1.2); }, say = { id: 'say', label: '「少し、席を外します」と言って立つ', ok: true, max: 9, run: go(true), later: true }, mute = { id: 'mute', label: 'だまって、すっと立つ', max: 9, run: go(false), did: 'なにも言わずに、席を立った' };
      if (busy && !X.guide?.asked('away' + tail)) return { id: 'away' + tail, pt: 't.leave', q: 'お手洗いに、行きたい。\nでも、料理は、まだとちゅう。どうする？', moves: [{ id: 'wait', label: 'この料理が終わるまで、待つ', ok: true, run: () => {}, later: true }, { ...say, ex: 'なるべく料理の合間がよい。がまんできない時は、ひとこと言えば、とちゅうで立ってもよい。' }, mute] };
      return !busy ? { id: 'awaygo' + tail, pt: 't.leave', q: '料理の合間だ。お手洗いに行くなら、今。\nどうする？', moves: [say, mute, { id: 'loud', label: '「トイレ！」と元気に言う', max: 18, run: async () => { await GAG.toilet(X); await go(true)(); }, did: '「トイレ！」と、元気に言って立った', ex: '食事の席では、行き先は言わなくてよい。「少し、席を外します」で、じゅうぶん伝わる。' }] } : null; }
  }
  if (n.kind === 'away' && n.step === 3 && D.napkin.state === 'hand' && E.dist(...OUT) < 1.5) return { id: 'seat' + tail, now: true, pt: 't.seat', q: '席を立った。手には、ナプキン。\nどこに置いて、行く？', moves: [{ id: 'seat', label: 'いすの上に置く', ok: true, run: () => E.doTap('chairMe') }, { id: 'table', label: '机の上に置く', soft: true, run: () => E.doTap('tr-table'), did: '出かける時に、ナプキンを机の上に置いた', ex: '机の上は「もう帰ります」の合図になることがある。もどってくる時は、いすの上。' }, { id: 'hold', label: 'にぎったまま、行く', max: 14, run: () => play1(X, { sfx: 'cloth' }, ['in', '（ナプキンが、ひらひら、ついてくる。……子犬みたいだ）'], ['となりの席', '（……白旗？）']), did: 'ナプキンを手に持ったまま、お手洗いへ行こうとした', fix: () => E.doTap('chairMe') }] };
  return null;
}
let askN = 0;
/** 机をよけて、そこまで歩く */
async function stroll(X, to) { const { E } = X; E.mode('still'); for (const p of route([E.me.x, E.me.z], to)) { const d = E.dist(...p); if (d < 0.08) continue; E.bg(E.face([p[0], E.me.h - 0.15, p[1]], 0.3)); await E.goTo(p, d / 2.2); } E.mode('walk'); }
function events(X, n) {
  const { E, D } = X; const w = (id, label) => ({ id: 'w.' + id, label, talk: id }), hand = { id: 'hand', label: 'だまって、手をあげる', run: () => { E.doAct('hand'); } }, act = (id, label) => ({ id: 'a.' + id, label, run: () => { E.doAct(id); } }), tap = (id, t, label) => ({ id, label, run: () => { E.doTap(t); } });
  if (n.kind === 'drop' && n.step === 1) return { id: 'drop', goal: '落とした食器を、なんとかしろ！', moves: X.guide?.asked('drop-' + n.no) ? [hand] : [] };
  if (n.kind === 'spill' && n.step === 1) return { id: 'spill', goal: 'こぼしたワインを、なんとかしろ！', moves: X.guide?.asked('spill-' + n.no) ? [hand] : [] };
  if (n.kind === 'ring' && n.step === 1) return { id: 'ring', goal: '鳴っている電話を、なんとかしろ！', moves: X.guide?.asked('ring-' + n.no) ? [{ id: 'oto', label: '音を止める', run: () => n.cut?.('oto') }] : [] };
  if (n.kind === 'wrong' && n.step === 1) return { id: 'wrong', goal: 'たのんでいない料理を、なんとかしろ！', moves: X.guide?.asked('wrong-' + n.no) ? [hand] : [] };
  if (n.kind === 'hat' && n.step === 1) return { id: 'hat', goal: 'スープのぼうしを、なんとかしろ！', moves: X.guide?.asked('hat-' + n.no) ? [hand] : [] };
  if (n.kind === 'away') {
    if (n.step === 1) return { id: 'away', goal: 'お手洗いへ、行ってこい！', sub: 'いつ立つかは、自分で決める', moves: [act('stand', 'だまって、立つ'), w('sekihazusu', '「少し、席を外します」'), ...(D.current && !D.current.fin && D.current.left > 0.05 && holding().length ? [{ id: 'eat', label: D.chewing ? 'もぐもぐ……' : 'もう少し、食べる', off: D.chewing, run: () => D.current?.soup ? H.spoon() : H.bite() }] : []), ...restMoves(holding().length > 1)] };
    if (n.step === 2) return { id: 'away', goal: 'お手洗いへ、行ってこい！', moves: [w('sekihazusu', '「少し、席を外します」')] };
    if (n.step === 3) { const h = D.napkin.state === 'hand' || /^lap/.test(D.napkin.state); return { id: 'away', goal: 'お手洗いへ、行ってこい！', moves: E.dist(...OUT) < 1.5 && h ? [tap('seat', 'chairMe', 'ナプキンを、いすの上に'), tap('tbl', 'tr-table', 'ナプキンを、机の上に')] : [E.dist(...WC) < 2.2 ? tap('wc', 'tr-wc', 'お手洗いに入る') : { id: 'go', label: 'お手洗いへ、歩く', run: async () => { await stroll(X, [4.6, -9]); await E.face([WC[0], 1.3, WC[1]], 0.25); } }] }; }
    if (n.step === 5) return { id: 'back', goal: '席へ、もどれ！', moves: E.dist(...OUT) < 1.7 ? [act('stand', 'すわる')] : [{ id: 'go', label: '席へ、歩く', run: async () => { await stroll(X, OUT); await E.face([0, 0.9, -5.4], 0.25); } }] };
  } return null;
}
const PSP = { soup: { dish: 'soup', tools: ['soupspoon'] }, fish: { dish: 'fish', tools: ['fishfork', 'fishknife'] }, beef: { dish: 'beef', tools: ['fork', 'knife'] } };
/** 練習の場面だけの時：出来事のない間は、食べる */
async function lazyEat() { eatM ??= (await import('./ch-meal.js')).eatMoves; }
let eatM = null, wayC = null, way = {};
function practice(X) {
  const g = guide(X), c = R?.c, { E, D } = X; if (g) return g; if (now?.step && now.kind !== 'away') return null; if (!c || !eatM) { lazyEat(); return { id: 'rest', side: true, goal: '次に、そなえろ！', touch: WAITING, moves: drinkMoves() }; }
  const sp = PSP[c.kind] ?? PSP.beef; if (wayC !== c) { wayC = c; way = {}; } if (c.left <= 0.03) return { id: 'fin', side: true, goal: '食べ終わったと、伝えろ！', touch: touchEat(sp.dish), moves: holding().length ? restMoves(sp.tools.length > 1)[0].sub() : [] };
  return { id: 'eat', side: true, goal: '食事を、続けろ！', touch: touchEat(sp.dish), moves: [...eatM(X, c, sp, way), ...[...breadMoves(), ...drinkMoves(), ...restMoves(sp.tools.length > 1)].map(m => ({ ...m, end: true }))] };
}
export default {
  guide: practice,
  id: 'trouble', name: 'こまった時', clock: 19 * 60 + 25,
  async start(X) {
    const { E, D, mem, rest, cast } = X; sweep(); R = { X, live: true, c: null, clean: false }; mem.menu = 'A'; mem.silent ??= true;
    E.place('rest', { p: [0, -5.27], yaw: 0, pitch: -0.3 }); E.mode('sit'); E.me.h = 1.2; E.rate = 0.12; D.begin(X); D.lay('A'); await D.setNapkin('lap', 0); if (D.show) D.show.visible = false;
    D.setGlass('water', 0.6); D.setGlass('wine', 0.5); D.setGlass('champagne', 0.1); D.setBread(); rest.set('chairMe', 0); rest.set('chairGuest', 0);
    if (!others(X).length) cast.seatOthers(rest.o.seats); if (!cast.guest.seated) await cast.guest.sit(true); const w = cast.waiter; w.put(...HOME, PI / 2); X.snd.ambience('hall'); X.snd.chatter(0.6);
  },
  async run(X) {
    const { E, D, snd } = X, st = R, w = wt(X);
    const serve = async (dish, his, kind, tools, line) => {                              // 話の途中から。皿は、もう来ている
      st.clean = false; D.guest.clear(); snd.play('plateSet', { volume: 0.6 }); st.c = D.course(dish, { tools, kind }); E.bg(D.guest.course(his, { tools, kind, sec: 70 })); await wsay(X, line); back(X); await E.wait(3);
    };
    const clear = async max => {                                                         // 食器をそろえたら下げる。いつまでも置いてあれば、聞いて下げる
      const c = st.c; if (!c) return; const end = () => c.left <= 0.06 && D.rest() !== 'held' || D.rest() === 'end'; await E.until(() => end() || !st.live, max); if (!st.live) return;
      const ask = !end(); await come(X); if (ask) await wsay(X, 'お済みでしょうか。'); await lim(X, w.clear([c.dish, D.guest.dish].filter(Boolean), 'right'), 14); snd.play('plateClear'); w.go(...HOME, 1.2).then(() => { while (w.load?.length) w.drop().removeFromParent(); }, () => {});
      c.clear(); D.guest.stop(); D.guest.dish = null; st.c = null; st.clean = true;
    };
    await come(X); await serve(TB.soup(), TB.soup(), 'soup', ['soupspoon'], 'スープでございます。'); await E.wait(2); await within(X, 'hat', {}); await E.wait(3); await within(X, 'ring', {}); await clear(18); await E.wait(4);
    await come(X); await serve(TB.dish('fish'), TB.dish('fish'), 'fish', ['fishfork', 'fishknife'], '白身魚のポワレでございます。'); await E.wait(3); await within(X, 'drop', {}); await E.wait(4); await within(X, 'wrong', {}); await clear(18); await E.wait(4);
    await come(X); await serve(TB.dish('beef'), TB.dish('beef'), 'beef', ['fork', 'knife'], '牛フィレ肉のステーキでございます。'); await E.wait(3); await within(X, 'spill', {}); await E.wait(3);
    E.bg(clear(55)); await within(X, 'away', { gap: () => st.clean }); await E.until(() => st.clean, 40); await E.wait(1);
    await gsay(X, pick(['いろいろ、起きましたね。……いい夜です。', 'こんなに見どころの多い食事は、はじめてです。', '次は、何が落ちてくるんでしょうね。']));
  },
  end(X) { if (R) R.live = false; sweep(); X.E.onAct = X.E.onTalk = null; X.E.rate = 0; },
  async bot(X, mode) {
    const { E, D } = X; await E.wait(0.5); const st = R; let t = 0;
    while (st.live) {
      await E.wait(0.4); if (!st.live) return; if (await tick(X, mode)) continue; if (mode === 'idle' || (t += 0.4) < 2 || (now && !(now.kind === 'away' && now.step === 1)) || !st.c) continue; t = 0; const c = st.c;   // 出来事のない間は、食べる
      const ks = c.o.tools; if (c.left > 0.05) { ks.forEach(k => { if (D.tool(k)?.where !== 'held') D.hold(k); }); await c.sim({ k: 0.12, sec: 0.2 }); } else ks.forEach((k, i) => D.putDown(k, 4.2 + i * 0.3));
    }
  },
};
