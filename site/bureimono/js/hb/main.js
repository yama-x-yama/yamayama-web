// 本番モード：場面えらび → 家 → 入口 → 注文 → 食事 → 店を出る → ふり返り
import { THREE, toon } from '../toon.js';
import { COAT } from '../people.js';
import { S, hemi, sun, view, onFrame, CANCEL, cancelAll, snapshot, dropHands, hands, dolls } from '../core.js';
import * as ST from '../stage.js';
import { audio } from '../audio.js';
import { E, note, WORDS } from './engine.js';
import { D } from './dine.js';
import * as UI from './ui.js';
import { snd } from './sound.js';
import { POINTS, CH } from './points.js';
import { buildHome } from './set-home.js';
import { buildRest } from './set-rest.js';
import { buildCast } from './cast.js';
import * as sensei from './sensei.js';
import { makeGuide } from './guide.js';

const qs = new URLSearchParams(location.search);
// 店（コース）ごとの場面、要所、部品。イタリアンは、選んだ時に読む
const COURSE = {
  french: { key: 'bureimono.hb', name: 'フランス料理のコース', full: ['home', 'door', 'order', 'meal', 'exit'], list: [['home', '家を出る前'], ['door', '入口から席まで'], ['order', '注文と乾杯'], ['meal', '食事'], ['trouble', 'こまった時'], ['exit', '会計と見送り']], parts: { home: ['home'], door: ['door', 'seat'], order: ['seat', 'order'], meal: ['meal', 'trouble'], trouble: ['trouble'], exit: ['exit'], rhythm: [] }, points: POINTS, ch: CH },
  italian: { key: 'bureimono.hb.it', name: 'イタリアン', full: ['it-door', 'it-order', 'it-meal', 'it-exit'], list: [['it-door', '待ち合わせと入口'], ['it-order', '注文を組み立てる'], ['it-meal', '取り分けとパスタ'], ['it-exit', '食後と会計']], parts: { 'it-door': ['it-door'], 'it-order': ['it-order'], 'it-meal': ['it-meal'], 'it-exit': ['it-exit'] } },
};
// 部品を自分で持つコース：load() が { key, name, full, list, parts, points, ch, build(S), words?, light?, on?(X), off?(X), names?(end, t) } を返す（docs/hb-brief/course.md）
COURSE.italian.load = async () => ({ ...COURSE.italian, ...(await import('./course-it.js')).COURSE_IT });
export const READY = ['french']; // できて、確かめたものだけ
const WORDS0 = [...WORDS];
let K = COURSE.french, KEY, FULL, LIST, PARTS, PT, CHS;
const use = k => { K = COURSE[k]; KEY = K.key; FULL = K.full; LIST = K.list.map(([id, name]) => ({ id, name })); PARTS = K.parts; PT = K.points; CHS = K.ch; WORDS.splice(0, WORDS.length, ...(K.words ?? WORDS0)); }; use('french');
/** コースを選ぶ。部品は、はじめて選んだ時に読む */
const pick = async k => { const c = COURSE[k] ?? COURSE.french; if (c.load && !c.loaded) { const m = await c.load(); Object.assign(c, m, { loaded: true }); } use(COURSE[k] ? k : 'french'); };
const DINE = /^(napkin$|glass:|guestglass$|tool:|bread$|piece$|butter$|dish$)/; // 場面が変わっても机の上に残る物
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } }, store = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* 保存できなくても遊べる */ } };
const LIGHT = { home: [0xf0a878, 0xfff0df, 0xb98f7c, 1.55, 0xffd3a2, 1.7, [3, 4, -4]], street: [0x141a44, 0xcfd6ff, 0x6a5a72, 1.25, 0xffe2b4, 1.35, [2, 5, 6]], rest: [0x141a44, 0xfff0dc, 0xa8766a, 1.5, 0xffe0b0, 1.55, [-2, 6, 3]] };
const now = {}, tint = new THREE.Color();
function light(k, dt = 9) { const t = X?.light?.[k] ?? K.light?.[k] ?? LIGHT[k], a = 1 - Math.exp(-dt * 2.2); if (now.k === undefined || !S.background?.isColor) { S.background = new THREE.Color(t[0]); } S.background.lerp(tint.set(t[0]), a); hemi.color.lerp(tint.set(t[1]), a); hemi.groundColor.lerp(tint.set(t[2]), a); hemi.intensity += (t[3] - hemi.intensity) * a; sun.color.lerp(tint.set(t[4]), a); sun.intensity += (t[5] - sun.intensity) * a; sun.position.set(...t[6]); now.k = k; }

let X = null, chs = {}; const XS = {}; // XS＝作ったコース（1回だけ作る）
const chapter = async id => (chs[id] ??= (await import(`./ch-${id}.js`)));
async function build() {
  if (XS[KEY]) { X = XS[KEY]; X.tone = null; E.init(X); X.sensei.init?.({ home: X.home, rest: X.rest }); return X; }
  if (K.build) { const b = await K.build(S); X = XS[KEY] = { E, D, UI, snd, sensei, home: null, P: PT, mem: {}, ...b }; for (const q of [X.home, X.rest]) if (q?.g) { if (!q.g.parent) S.add(q.g); q.g.visible = false; } if (!b.sensei) { sensei.buildSensei?.(S); sensei.init?.({ home: X.home, rest: X.rest }); } E.init(X); return X; }
  const home = buildHome(), rest = buildRest(); for (const s of [home, rest]) { S.add(s.g); s.g.visible = false; }
  const cast = buildCast(rest.g); cast.seatOthers?.(rest.o.seats);
  const NEAR = { take: ['forkPick', 0.35], put: ['forkPut', 0.35], cut: ['knifeCut', 0.3], tear: ['breadTear', 0.35], wipe: ['cloth', 0.3], scoop: ['soupScoop', 0.3], plate: ['plateSet', 0.6], chair: ['chairPull', 0.7], coat: ['cloth', 0.6], slurp: ['slurp', 0.35] }; // 人の動きの音（遠い人は小さく）
  cast.on = (n, who, info) => { if (E.busy) return; const p = who?.root?.position, d = p ? Math.hypot(p.x - E.me.x, p.z - E.me.z) : 1, k = 1 / (1 + d * 0.45); if (n === 'step') { if (d < 7) snd.play(E.me.z > 5 ? 'stepStone' : 'stepCarpet', { volume: 0.4 * k }); return; } const q = NEAR[n]; if (q && d < 8) snd.play(q[0], { volume: q[1] * k * 1.6 }); void info; }; sensei.buildSensei?.(S); sensei.init?.({ home, rest });
  X = XS[KEY] = { E, D, UI, snd, home, rest, cast, sensei, P: POINTS, mem: {} }; E.init(X); return X;
}

/** 自分の手のそでを、今着ている物の色に（クイズモードは、だいだい色のまま） */
const SLEEVE = { jacket: 0x2f3d5c, tee: 0xf3e6c8 }, sleeves = []; let sleeveNow = null;
function sleeve(top) {
  if (!sleeves.length) for (const h of [hands.L, hands.R]) h.root.traverse(o => { if (o.isMesh && !o.userData.ink && o.material.color?.getHex?.() === COAT) sleeves.push([o, o.material]); });
  if (sleeveNow === top) return; sleeveNow = top; for (const [o, m] of sleeves) o.material = SLEEVE[top] ? toon(SLEEVE[top]) : m;
}
/** 前の回の物を残さない */
function fresh(x) {
  const { cast, rest } = x, o = rest.o ?? {}; E.where = null; E.me.mode = 'still';
  cast.reset?.(); if (cast.guest) { cast.guest.things = {}; cast.guest.look = null; }
  for (const k of ['myBag', 'myCoat', 'guestCoat']) if (o[k]) { o[k].removeFromParent?.(); o[k] = null; }
  for (const [k, v] of [['door', 0], ['curtain', 1], ['chairMe', 0], ['chairGuest', 0], ['kitchen', 0], ['wc', 0]]) rest.set?.(k, v);
}
/** 1回分。ids＝通す場面。返り値はふり返りのデータか null（やめた） */
async function play(ids, from = null, full = ids.length > 1) {
  const x = X; x.tone = null; x.mem = from ? structuredClone(from.mem) : {}; E.log = new Map(from ? from.log : []); E.armed.clear(); E.anger = from?.anger ?? 0; E.lv = 0; E.dead = null; E.busy = E.paused = false; E.trail.length = 0; E.err = null; E.clock = from?.clock ?? 0; E.idle = 0; E.raise = 0;
  x.mem.me = ME.get(); x.cast.who?.(x.mem.me === 'f' ? 'm' : 'f'); E.told = new Set(); E.tapOnly = false;
  fresh(x); let quit = false, stopped = null, was = false;
  const bail = new Promise((_, rej) => { stopped = rej; }); bail.catch(() => {}); E.onDead = () => stopped('dead');
  const gd = x.guide = makeGuide(x); let now1 = null; /* 席では、お題とボタンのぶん、景色を少し上へ（view.shift） */ await UI.initUI({ onMove: id => gd.press(id), onQuit: () => { quit = true; stopped('quit'); }, onPause: on => { E.paused = on; } });
  E.start(); UI.body(UI.ACTIONS, id => E.bg(E.act(id))); UI.bodyShow(false); UI.fade(true, 0); if (ids[0] !== 'rhythm') await UI.help();
  const off = onFrame((E.guard ?? (f => f))(dt => {
    x.home?.g.visible && x.home.update?.(dt); if (x.rest.g.visible) { x.rest.update?.(dt); x.cast.update?.(dt); const din = x.rest.o.areas?.dining?.visible !== false; if (din !== off.din) { off.din = din; for (const d of x.cast.others ?? []) if (d.on !== undefined ? d.on || d.hid : true) { d.hid = !din; d.root.visible = din; } } }
    if (E.me.mode !== 'still' || E.busy) gd.tick(dt, now1); else gd.still?.();
    light(x.tone ?? (E.where === 'home' ? 'home' : E.me.z > 5 ? 'street' : 'rest'), dt); UI.clock(E.clock > 0 ? E.clock : null); sleeve(x.mem.wear?.top ?? 'jacket');
    if (E.busy !== was) { was = E.busy; UI.quiet(was); } const sit = E.me.mode === 'sit'; if (sit !== off.sit) { off.sit = sit; document.getElementById('hb-root')?.classList.toggle('hb-sit', sit); } view.shift = sit && !E.busy ? Math.min(view.H * 0.075, UI.guideH?.() * 0.42) : 0; const dr = !!E.drag && !E.drag.sim; if (dr !== off.dr) { off.dr = dr; document.getElementById('hb-root')?.classList.toggle('hb-dragging', dr); } const show = E.me.mode !== 'still' && !E.busy; if (show !== off.show) { off.show = show; UI.bodyShow(show); }
  }));
  let end = 'clear', shot = null, seen = [];
  try {
    for (const id of ids) {
      const m = await chapter(id), c = m.default; E.ch = id; seen.push(id); x.D.offAll?.(); for (const [k, t] of [...E.things]) if (!(x.D.KEEP ?? DINE).test(k)) t.remove(); E.onAct = E.onTalk = null; if (id === 'meal' && !x.mem.trouble) (await chapter('trouble')).plan?.(x.mem);
      if (c.clock && (!full || !E.clock || id === ids[0] && !from)) E.clock = c.clock; note('chapter', id); UI.fade(true, 0.01);
      await Promise.race([(async () => { await c.start(x); if (UI.place && c.title !== false) E.bg(UI.place(c.place ?? c.name, 2.4)); UI.fade(false, 0.9); now1 = c; await c.run(x); })(), bail]);
      await Promise.race([E.read(), bail]); now1 = null; gd.reset(); E.close(); if (id === ids.at(-1)) { try { shot = snapshot(720, 960); } catch { /* なくてもよい */ } } c.end?.(x); UI.fade(true, 0.5); await Promise.race([E.wait(0.55), bail]); E.cancel();
      const s = load(), next = full ? ids[ids.indexOf(id) + 1] : null; s.ch ??= {}; s.ch[id] = { ...s.ch[id], done: true, ...tally(PARTS[id]) }; if (full) s.save = next ? { ch: next, mem: plain(x.mem), log: [...E.log], anger: E.anger, clock: E.clock } : null; store(s);
    }
  } catch (e) {
    if (e === 'quit') end = 'quit'; else if (e === 'dead') { end = 'dead'; E.close(); try { shot = snapshot(720, 960); } catch { /* なくてもよい */ } } else { console.error(e); throw e; }
    for (const id of seen) try { chs[id].default.end?.(x); } catch (q) { if (q !== CANCEL) console.error(q); }
  } finally { off(); view.shift = 0; view.rate = 1; sleeve(null); E.cancel(); E.stop(); cancelAll(); x.D.end?.(); x.snd.stopAll?.(); if (x.snd !== snd) snd.stopAll?.(); x.sensei.lurk?.(0); E.onDead = null; E.busy = E.paused = false; hands.L.root.visible = hands.R.root.visible = false; }
  if (end === 'quit') return null;
  const parts = full ? CHS.map(c => c.id) : PARTS[ids[0]], t = tally(parts), s = load(); if (full && end === 'clear') { s.full = true; if (!s.best || t.got / t.all > s.best.got / s.best.all) s.best = t; } if (full) s.save = end === 'dead' ? s.save : null; store(s);
  return { ...name(end, t), score: t, shot, full, diary: full || end === 'dead' ? diary(end, x.mem) : null, chapters: CHS.filter(c => parts.includes(c.id)).map(c => ({ ...c, items: Object.entries(PT).filter(([, p]) => p.ch === c.id).map(([id, p]) => { const l = E.log.get(id), soft = p.bonus && l && l.state !== 'ok'; return { id, state: soft ? 'none' : l?.state ?? 'none', title: p.title, short: p.short, w: p.w, n: l?.n, ok: p.ok, did: l?.state === 'blind' ? p.blind ?? '気づかないまま、過ぎていった' : l?.did ?? p.did, why: p.why, how: p.how, note: p.note, clock: l?.clock ?? 0 }; }).sort((a, b) => a.clock - b.clock) })) };
}
/** 自分の性別。ミナトさんは、その反対になる */
const ME = { get() { try { return localStorage.getItem('bureimono.hb.me') === 'f' ? 'f' : 'm'; } catch { return 'm'; } }, set(v) { try { localStorage.setItem('bureimono.hb.me', v); } catch { /* 保存できなくても遊べる */ } } };
const plain = m => JSON.parse(JSON.stringify(m, (k, v) => typeof v === 'function' || v?.isObject3D ? undefined : v));
function tally(parts) { let got = 0, all = 0; for (const [id, l] of E.log) { const p = PT[id]; if (!p || !parts.includes(p.ch)) continue; if (p.bonus && l.state !== 'ok') continue; all++; if (l.state === 'ok') got++; } return { got, all }; }
/** ミナトさんの日記：今夜の3つを、相手の目で。[id, できた, できなかった]。上ほど、心にのこる事 */
const DIARY = [
  ['o.allergy', 'くるみのこと、わたしが言う前に、お店の人に伝えてくれた。おぼえていてくれた。', 'くるみのことは、さいごまで言いだせなかった。次は、じぶんで言おう。'],
  ['m.wait', 'わたしのお皿が来るまで、ずっと待っていてくれた。手は、フォークの前で、ふるえていた。', 'わたしのお皿が来る前に、もう食べていた。よほど、おなかがすいていたのだと思う。'],
  ['m.bread', null, 'パンに、歯形がついていた。りっぱな歯だった。'],
  ['m.soup', null, 'スープの音で、ピアノの人が、一しゅん、手を止めた。'],
  ['o.call', null, '「すみませーん!!」で、となりの席の人が、返事をしていた。'],
  ['t.drop', null, '机の下から「ゴン」と聞こえた。わたしは、お花を見ていた。'],
  ['h.perfume', null, '今夜のスープは、花の香りがした。たぶん、スープのせいではない。'],
  ['o.toast', '乾杯のとき、グラスは鳴らなかった。かわりに、目が合った。', '乾杯が、お店じゅうに聞こえた。お祝いされた気分だった。'],
  ['m.pace', '同じころに食べおわった。急いでくれたのか、待ってくれたのか、聞かなかった。', '食べる速さが、ぜんぜんちがった。つぎは、とちゅうで一回、目を合わせたい。'],
  ['m.mouth', '話しかけるのは、いつも、口に入れたすぐあとになる。飲みこむまで、うなずいてくれた。', 'もごもごの返事は、半分しかわからなかった。でも、おいしいのは、わかった。'],
  ['d.guest', 'ドアの前で「お先に」と言ってくれた。ちょっと、照れた。', null],
];
function diary(end, m) {
  if (K !== COURSE.french) return K.diary?.(end, m, E.log) ?? null;
  if (end === 'dead') return { title: '今日の題名：星がきれいだった', lines: ['いっしょに食事をしていた人が、とちゅうで、星になった。', 'デザートは、ふたつとも、いただいた。', 'また、さそってほしい。今度は、地上で。'] };
  const hit = DIARY.map(([id, a, b]) => { const s = E.log.get(id)?.state; return [s, s === 'ok' ? a : s === 'miss' ? b : null]; }).filter(x => x[1]), bad = hit.filter(x => x[0] === 'miss'), good = hit.filter(x => x[0] === 'ok'), pickd = [good[0], ...bad.slice(0, 2), ...good.slice(1)].filter(Boolean).slice(0, 3).map(x => x[1]); if (!pickd.length) return null;
  return { title: `今日の題名：${bad.length > 2 ? 'にぎやかな、フルコース' : bad.length ? 'ちょっと鳴って、よく笑った夜' : 'しずかで、いい夜'}`, lines: [...pickd, m.again ? '「また、さそっていいですか」と聞かれた。返事は、歩く前から、決まっていた。' : m.offer === 'kindly' ? 'ごちそうになってしまった。次は、わたしがさそう。' : 'また、いっしょに行きたい。'] };
}
/** 呼び名 */
function name(end, { got, all }) {
  if (K.names) return K.names(end, { got, all, dead: E.dead, log: E.log, points: PT });
  if (end === 'dead') return { title: '流れ星の客', cause: `${E.dead.did ?? E.dead.P.did}。そして、空へ` }; const r = got / Math.max(1, all), big = [...E.log.values()].filter(l => l.state === 'miss' && PT[l.id]?.w >= 3).sort((a, b) => (b.n ?? 1) - (a.n ?? 1))[0];
  if (r === 1) return { title: 'ひとりで完走', cause: 'だれにも何も言われず、いつもどおり帰った' }; if (r > 0.88) return { title: '常連の風格', cause: '店の人が、名前をおぼえた' }; if (big) return { title: '無礼者・本番編', cause: big.did ?? PT[big.id].did };
  if (r > 0.7) return { title: 'あと一皿の人', cause: '惜しい。店の人は、少しだけ気づいていた' }; if (r > 0.45) return { title: 'フォークの迷子', cause: '楽しんではいた。それは、だいじ' }; return { title: '店の伝説', cause: '閉店後、しばらく話題になった' };
}

/** 選択画面から呼ばれる入口 */
export async function honban(o = {}) {
  audio.bgm(null); audio.ambience(null); ST.off(); ST.common.visible = true; const kept = [S.background, hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity, sun.color.clone(), sun.intensity, sun.position.clone()];
  const wake = () => { snd.unlock?.(); if (X && X.snd !== snd) X.snd.unlock?.(); }; for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, wake, true); await new Promise(r => setTimeout(r, 60)); try { await pick(o.course ?? qs.get('course') ?? 'french'); await build(); K.on?.(X); } finally { o.ready?.(); } let next = qs.get('ch') ? { ch: qs.get('ch'), only: true } : null;
  try {
    for (;;) {
      if (!next && READY.length > 1 && UI.courses && !o.course && !qs.get('course') && !honban.at) { await UI.initUI({}); UI.toolsShow?.(false); const id = await UI.courses(READY.map(id => ({ id, name: COURSE[id].name }))); UI.destroyUI(); if (!id) return; honban.at = id; if (COURSE[id] !== K) { K.off?.(X); if (X.home) X.home.g.visible = false; X.rest.g.visible = false; await pick(id); await build(); K.on?.(X); } }
      if (!next) { await UI.initUI({}); UI.toolsShow?.(false); const s = load(); light('home'); next = await UI.chapters(LIST, { full: s.full, resume: s.save?.ch, best: s.best, ch: s.ch ?? {}, name: K.name, lead: K.lead, rhythm: K === COURSE.french, me: K === COURSE.french ? ME : null }); UI.destroyUI(); if (!next) { if (READY.length > 1 && honban.at) { honban.at = null; continue; } return; } }
      const s = load(), c = next; next = null; const r = await play(c.only ? [c.ch] : c.resume && s.save ? FULL.slice(FULL.indexOf(s.save.ch)) : FULL, c.resume ? s.save : null, !c.only); if (!r || c.ch === 'rhythm') { UI.destroyUI(); audio.bgm(null); continue; } // リズムは、結果も自分の中で出す
      UI.fade(false, 0); UI.toolsShow?.(false); audio.play('result'); const a = await UI.review(r); audio.bgm(null); UI.destroyUI();
      if (a.act === 'again') next = { ch: null }; else if (a.act === 'chapter') next = { ch: Object.keys(PARTS).find(k => PARTS[k][0] === a.ch) ?? { seat: 'door' }[a.ch] ?? a.ch, only: true };
    }
  } finally { for (const e of ['touchend', 'click', 'keydown']) removeEventListener(e, wake, true); K.off?.(X); if (X.home) X.home.g.visible = false; X.rest.g.visible = false; ST.common.visible = false; view.zoom = 1; view.roll = 0; S.background = kept[0]; hemi.color.copy(kept[1]); hemi.groundColor.copy(kept[2]); hemi.intensity = kept[3]; sun.color.copy(kept[4]); sun.intensity = kept[5]; sun.position.copy(kept[6]); dropHands().catch(() => {}); void dolls; }
}
export { E, D };
