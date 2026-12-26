// 本番モードの土台：自分の目線、歩く、さわる・つかむ、記録、時間。約束は docs/hb-api.md
import { THREE } from '../toon.js';
import * as K from '../core.js';

const { view, cam, S, hands, CANCEL } = K, V3 = THREE.Vector3, PI = Math.PI;
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, smooth = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const TY = 0.74, STAND = 1.55, SIT = 1.22;
export const WORDS = [['onegai', 'お願いします'], ['arigato', 'ありがとうございます'], ['sumimasen', 'すみません'], ['name', '予約した者です'], ['dozo', 'お先にどうぞ'], ['nigate', '苦手な物があります'], ['nani', 'これは何ですか？'], ['oishii', 'おいしいですね'], ['sekihazusu', '少し席を外します'], ['kaikei', 'お会計をお願いします'], ['kanpai', '乾杯'], ['fufu', '（ふうふう）']];

const things = new Map(), ray = new THREE.Raycaster(), v = new V3(), v2 = new V3(), v2b = new V3(), box = new THREE.Box3(), plane = new THREE.Plane(new V3(0, 1, 0), 0), q = new THREE.Quaternion();
let X = null, live = false, sets = {}, cur = null, tasks = [], off = null, line = Promise.resolve(), step = 0, stopTurn = null;
/** 待つ物を予約する。遊んでいない間は予約しない（前の回の続きを、次の回へ持ちこまない） */
const job = t => { if (!live) { const p = Promise.reject(CANCEL); p.catch(() => {}); return p; } return new Promise((res, rej) => tasks.push({ ...t, res, rej })); };
const eye = () => new V3(E.me.x, E.me.h, E.me.z);
const dir = (o = new V3()) => o.set(-Math.sin(E.me.yaw) * Math.cos(E.me.pitch), Math.sin(E.me.pitch), -Math.cos(E.me.yaw) * Math.cos(E.me.pitch));
const shown = o => { while (o) { if (!o.visible) return false; if (o === S) return true; o = o.parent; } return false; };
const world = p => p?.isObject3D ? p.getWorldPosition(new V3()) : p?.root ? p.head.getWorldPosition(new V3()) : Array.isArray(p) ? new V3(...p) : p;

export const E = {
  me: { x: 0, z: 0, yaw: 0, pitch: 0, h: STAND, mode: 'still', base: 0 }, clock: 0, rate: 0, idle: 0, busy: false, paused: false, dead: null, anger: 0, log: new Map(), armed: new Map(), trail: [], things, where: null, drag: null, onAct: null, onTalk: null, ch: null, fast: false, hold: false, saying: 0, told: new Set(), asked: null, tapOnly: false, only: null, // hold＝選択肢を出している間（せりふも動きも止まる）。asked＝いま答えた選択肢。tapOnly＝指でつかめない。 only＝いま、さわってよい物か（guide.js が決める。null なら何でも）
  get X() { return X; }, get mem() { return X.mem; },
  /** はじめに1回 */
  init(x) { X = x; sets = { home: x.home, rest: x.rest }; },
  start() { if (live) return; live = true; E.hold = false; E.asked = null; E.saying = 0; cards.length = 0; off = K.onFrame(frame); listen(true); view.sway = 0.35; },
  stop() { live = false; off?.(); off = null; listen(false); E.cancel(); things.clear(); for (const s of ['L', 'R']) { want[s] = null; hands[s].root.scale.setScalar(0.72); } view.sway = 1; },
  /** 待っている物を全部やめる（場面を途中でやめる時） */
  cancel() { const old = tasks; tasks = []; old.forEach(t => t.rej(CANCEL)); line = Promise.resolve(); gen++; letGo(); E.onAct = E.onTalk = null; },

  // ------------------------------------------------ 場所と自分
  place(name, o = {}) {
    cur = sets[name]; E.where = name; for (const k in sets) if (sets[k]?.g) sets[k].g.visible = k === name;
    const s = cur?.spawn ?? { p: [0, 0], yaw: 0 }, p = o.p ?? s.p; Object.assign(E.me, { x: p[0], z: p[1], yaw: o.yaw ?? s.yaw ?? 0, pitch: o.pitch ?? 0 }); E.me.base = E.me.yaw; aim();
  },
  mode(m) { const me = E.me; me.mode = m; me.base = me.yaw; X?.UI?.stick?.show(m === 'walk'); if (m === 'walk') E.height(STAND, 0.4); if (m === 'sit') E.height(SIT, 0.5); },
  height(h, sec = 0.5) { const a = E.me.h; return E.tween(sec, k => { E.me.h = lerp(a, h, k); }); },
  turn(yaw, pitch = E.me.pitch, sec = 0.6) { const a = E.me.yaw, b = E.me.pitch, d = Math.atan2(Math.sin(yaw - a), Math.cos(yaw - a)); return E.tween(sec, k => { E.me.yaw = a + d * k; E.me.pitch = lerp(b, pitch, k); }); },
  /** その物や場所のほうを向く */
  face(p, sec = 0.6) { const t = world(p), dx = t.x - E.me.x, dz = t.z - E.me.z; return E.turn(Math.atan2(-dx, -dz), Math.atan2(t.y - E.me.h, Math.hypot(dx, dz)), sec); },
  goTo([x, z], sec) { const a = E.me.x, b = E.me.z, d = Math.hypot(x - a, z - b); return E.tween(sec ?? d / 1.5, k => { E.me.x = lerp(a, x, k); E.me.z = lerp(b, z, k); }); },
  dist: (x, z) => Math.hypot(E.me.x - x, E.me.z - z),
  near: (o, m = 1.5) => { const p = world(o); return Math.hypot(E.me.x - p.x, E.me.z - p.z) < m; },
  looking(o, deg = 12) { const p = world(o).sub(eye()).normalize(); return p.dot(dir(v)) > Math.cos(deg * PI / 180); },
  /** その場所に立てるか */
  can(x, z, r = 0.2) { if (!cur) return true; const F = cur.floor ?? []; if (F.length && !F.some(f => x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1)) return false; return !(cur.solid ?? []).some(s => s.on !== false && (s.r ? Math.hypot(x - s.x, z - s.z) < s.r + r : x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r)); },
  warp(x, z, yaw = E.me.yaw) { Object.assign(E.me, { x, z, yaw }); aim(); },

  // ------------------------------------------------ さわる物
  thing(id, o, h = {}) { const t = { id, o, reach: 2.2, on: true, pad: 0.03, ...h, remove() { if (things.get(id) === t) things.delete(id); } }; things.set(id, t); return t; },
  get: id => things.get(id),
  clear(pre = '') { for (const k of [...things.keys()]) if (k.startsWith(pre)) things.delete(k); },
  /** 画面のその場所にある物 */
  pick(x, y, but) {
    let best = null, bs = 1e9; ray.setFromCamera(v2.set(x / view.W * 2 - 1, 1 - y / view.H * 2, 0), cam);
    for (const t of things.values()) {
      if (!t.on || t === but || !t.o || !but && E.only && !E.only(t.id) || !shown(t.o)) continue; if (t.seg) { const [d, dep] = thin(t.seg(), x, y); if (d > 24 || dep > t.reach) continue; const s = d * 5 + 3 + dep * 12 - (t.first ?? 0) - (d < 9 ? 60 : 0); if (s < bs) { bs = s; best = t; } continue; }
      const b = rect(t); if (!b) continue;
      const dx = Math.max(b.x0 - x, 0, x - b.x1), dy = Math.max(b.y0 - y, 0, y - b.y1), d = Math.hypot(dx, dy); if (d > 24 || b.depth > t.reach) continue;
      let s = d * 5 + Math.sqrt((b.x1 - b.x0) * (b.y1 - b.y0)) * 0.3 + b.depth * 12 - (t.first ?? 0); if (!t.at && d < 12 && s - 60 < bs) { const hit = t.hit ? t.hit(ray.ray) : ray.intersectObject(t.o, true).find(i => !i.object.userData.ink); if (hit) s -= 60; }
      if (s < bs) { bs = s; best = t; }
    }
    return best;
  },

  // ------------------------------------------------ 記録
  /** この要所が、今まさに起きうる */
  arm(id) { if (!E.armed.has(id)) { E.armed.set(id, E.clock); note('arm', id); } },
  has: id => E.log.get(id)?.state ?? null,
  /** o.quiet＝小さな知らせも出さない */
  good(id, did, o) { E.arm(id); if (E.log.has(id)) return; E.log.set(id, { id, state: 'ok', did, clock: E.clock, ch: E.ch }); note('good', id); const P = X.P?.[id]; if (P && !o?.quiet && !E.asked && !E.told.has(id)) X.UI?.slip?.({ good: P.title }); },
  /** 解説の札。時間を止めて、押したら進む。k＝'ok' | 'miss' | 'soft'。同じ要所の同じ札は、1回の遊びで1度だけ（返り値 false） */
  tell(id, k, o = {}) { const P = X.P?.[id] ?? (o.title ? {} : null); if (!P || !X.UI?.explain) return false; const key = o.key ?? id + (k === 'ok' ? '+' : '-'); if (E.told.has(key)) return false; E.told.add(key); E.told.add(id); cards.push({ k, title: o.title ?? P.title, did: k === 'ok' ? null : o.did ?? P.did, text: o.text ?? P.why, how: k !== 'ok' && !o.title ? P.how : null, id }); note('tell', id, k); showCards(); return true; },
  /** 札が、全部読まれるまで */
  read: () => E.until(() => !cards.length && !showing),
  async miss(id, o = {}) {
    if (E.dead) return; const P = X.P?.[id] ?? { w: 2, title: id, teach: '無礼者！' }, old = E.log.get(id), big = P.w >= 3; if (E.busy && big) return; E.arm(id); note('miss', id, o.did); // 講師が出ている間も、○は記録だけする
   
    if (old?.state === 'miss') old.n = (old.n ?? 1) + 1; else E.log.set(id, { id, state: P.bonus ? 'blind' : 'miss', did: o.did, clock: E.clock, ch: E.ch, n: 1 });
    E.anger = big ? E.anger + 24 : P.bonus ? E.anger : Math.min(92, E.anger + (old ? 3 : 7));
    const lv = Math.min(4, E.anger / 20 | 0); if (lv !== E.lv) { E.lv = lv; try { X.sensei?.lurk?.(lv, E.spot()); } catch (e) { console.error(e); } }
    if (!big) { E.slip(id, o.did); return; }
    E.busy = true; letGo(); if (peekTo) { peek = 0; peekTo = null; aim(); } for (const s of ['L', 'R']) want[s] = null; X.UI?.vignette?.(0); const me = { ...E.me }; X.snd?.chatter?.(0); X.snd?.piano?.(false);
    try {
      let shot = null; if (E.anger >= 100) { E.dead = { id, did: o.did, P }; await X.sensei?.scold?.({ teach: P.teach, note: P.how, place: E.spot(), last: true, id }); await X.sensei?.blast?.(E.spot()); E.dead.shot = shot; E.trail.push({ t: 'dead', id }); E.onDead?.(); return; }
      await X.sensei?.scold?.({ teach: P.teach, note: P.how, place: E.spot(), id });
      await o.undo?.(); Object.assign(E.me, { x: me.x, z: me.z, yaw: me.yaw, pitch: me.pitch, h: me.h }, o.back ?? {}); aim();
    } finally { if (!E.dead) { E.busy = false; E.slip(id, o.did); X.snd?.chatter?.(0.6); if (E.where === 'rest' && E.me.z < 5) X.snd?.piano?.(true); } E.idle = 0; }
  },
  /** 失礼を、その場で見せる（何をしたか → どうすればよいか） */
  slip(id, did) { const P = X.P?.[id]; if (!P) return; if (E.tell(id, P.bonus ? 'soft' : 'miss', { did, text: E.why?.[id] })) return; X.UI?.slip?.({ did: did ?? P.did, right: P.title, soft: !!P.bonus }); },
  spot: () => E.where === 'home' ? 'home' : E.me.z > 5 ? 'street' : E.me.z > 0 ? 'foyer' : 'hall',
  /** 場面の終わり：起きえたのに何も記録がない要所は「気づかなかった」 */
  close() { const lost = []; for (const [id, c] of E.armed) if (!E.log.has(id)) { E.log.set(id, { id, state: 'blind', clock: c, ch: E.ch }); note('blind', id); if (X.P?.[id] && !X.P[id].bonus) lost.push(X.P[id].title); if (!X.P?.[id]?.bonus) E.anger = Math.min(92, E.anger + 4); } E.armed.clear(); if (lost.length) X.UI?.slip?.({ lost: lost.slice(0, 3) }); },

  // ------------------------------------------------ 時間（講師が出ている間は止まる）
  wait: sec => job({ t: sec }),
  until: (fn, max = Infinity) => live && fn() ? Promise.resolve(true) : job({ t: max, fn }),
  tween: (sec, f, ease = K.ease.io) => { if (live && sec <= 0) { f(1); return Promise.resolve(); } return job({ t: sec, sec, f, ease }); },
  every(sec, fn) { let on = true; (async () => { try { while (on) { await E.wait(sec); if (on) await fn(); } } catch (e) { if (e !== CANCEL) console.error(e); } })(); return () => { on = false; }; },
  /** 失敗しても止まらない「裏で動かす」 */
  bg(p) { const x = typeof p === 'function' ? p() : p; x?.catch?.(e => { if (e !== CANCEL) { console.error(e); E.err = e; } }); return x; },

  // ------------------------------------------------ 話す・体
  say(d, who, text, o = {}) { const sec = o.sec ?? clamp(0.55 + text.length * 0.09, 1.1, 4.2); E.saying++; const g = gen, go = line.catch(() => {}).then(async () => { if (g !== gen) throw CANCEL; /* 前の場面のせりふは、もう言わない */ note('say', who, text); X.UI?.line?.(who, text, sec); if (d) { d.talk = Math.min(sec - 0.3, 0.3 + text.length * 0.08); if (o.look !== false && d.root) d.look = view.pos; } await job({ t: sec, say: 1 }); }).finally(() => { E.saying = Math.max(0, E.saying - 1); }); line = go.catch(() => {}); return go; },
  /** 字幕を、先へ送る */
  skip() { const t = tasks.find(t => t.say); if (t && !E.busy && !E.paused && t.t > 0.12) { t.t = 0.05; X.UI?.line?.('', ''); } },
  inner(text, sec) { note('inner', text); X.UI?.inner?.(text, sec ?? clamp(1 + text.length * 0.09, 1.6, 4)); return E.wait((sec ?? clamp(1 + text.length * 0.09, 1.6, 4)) * 0.45); },
  async act(id) { if (E.busy || !live) return; E.idle = 0; note('act', id); if (id === 'talk') { const w = await X.UI.phrases(WORDS.map(([id, label]) => ({ id, label }))); if (w) await E.talk(w); return; } if (id === 'hand') E.raise = 1.6; if (id === 'bow') E.bg(E.nod()); try { await E.onAct?.(id); } catch (e) { if (e !== CANCEL) throw e; } },
  async talk(id) { if (E.busy || !live) return; E.idle = 0; note('talk', id); const w = WORDS.find(x => x[0] === id)?.[1] ?? id; X.UI?.line?.('あなた', w, 1.2); try { const r = await E.onTalk?.(id); if (r === false || !E.onTalk) await E.defaultTalk(id); } catch (e) { if (e !== CANCEL) throw e; } },
  async defaultTalk(id) { await E.wait(0.5); if (id === 'fufu') await E.inner('（……だれにも見られていない。はず）'); else if (id === 'kanpai') await E.inner('（……ひとりで言ってしまった）'); else await E.inner(['（……だれも聞いていなかった）', '（声が小さかったかな）', '（……今じゃなかったかも）'][Math.random() * 3 | 0]); },
  /** おじぎ：視点が下がってもどる */
  nod() { if (nodding) return nodding; const p = E.me.pitch; return nodding = E.tween(0.9, k => { E.me.pitch = p - Math.sin(k * PI) * 0.45; }, k => k).finally(() => { nodding = null; }); },
  ring() { if (X.mem.silent) return false; X.snd?.play?.('phoneRing'); note('ring'); return true; },
  /** 手を物のそばに出す（毎フレーム呼ぶ間だけ見える）。side 'L'|'R'、p は世界の場所 */
  handAt(side, p, o = {}) { want[side] = { p: world(p).clone(), o, f: step }; },

  // ------------------------------------------------ 試験用
  doTap(id) { const t = things.get(id); if (!t?.on || !t.tap) { note('NOTAP', id); return false; } E.idle = 0; note('tap', id); return E.bg(Promise.resolve(t.tap({ p: world(t.o) }))); },
  doSwipe(id, d) { const t = things.get(id); if (!t?.on || !t.swipe) { note('NOSWIPE', id); return false; } E.idle = 0; note('swipe', id, d); return E.bg(Promise.resolve(t.swipe(d, { len: 90 }))); },
  async doDrag(id, to = {}) { const t = things.get(id); if (!t?.on || !t.drag) { note('NODRAG', id); return false; } E.idle = 0; note('drag', id, JSON.stringify(to)); begin(t, view.W / 2, view.H / 2); if (!E.drag) return false; const d = E.drag; d.sim = to; await E.wait(to.sec ?? 0.35); if (E.drag !== d) return false; const over = to.over && things.get(to.over); const p = to.p ? new V3(...to.p) : over ? world(over.o) : world(t.o); return finish({ self: !!to.self, up: !!to.up, out: !!to.out, fast: !!to.fast, over: to.over ?? null, p: p.toArray(), v: p }); },
  doAct: id => E.bg(E.act(id)), doTalk: id => E.bg(E.talk(id)),

  /** 物をつかんで、自分で動かす（mini.js）。{ set({ p, self, up, x, y }), end(o) } か null。x,y＝画面での場所（動きの速さに使う） */
  grip(id, p0) {
    const t = things.get(id); if (!live || !t?.on || !t.drag || E.drag || E.busy) return null; E.idle = 0; note('grip', id); const a = new V3(...p0), o = eye(), q0 = E.px(a); begin(t, q0[0], q0[1], q0[0], q0[1], 400, new THREE.Ray(o, a.clone().sub(o).normalize())); const d = E.drag; if (!d) return null; const s = d.sim = { auto: 1, p: a.toArray(), self: 0, up: false };
    return { get on() { return E.drag === d; }, get x() { return d.x; }, get y() { return d.y; }, set(k) { if (E.drag !== d) return; if (k.p) s.p = [...k.p]; s.self = k.self ?? s.self; s.up = !!k.up; if (k.x !== undefined) d.x = k.x; if (k.y !== undefined) d.y = k.y; }, end(o = {}) { if (E.drag !== d) return false; return finish({ self: s.self > 0.5, up: s.up, out: false, fast: false, over: null, p: s.p.slice(), v: new V3(...s.p), ...o }); } };
  },

  // ------------------------------------------------ ボタンの手（guide.js）
  /** 目の前にあって、手がとどく物なら、まん中からのずれ（0〜1）。そうでなければ null */
  ahead(t) { if (!t.o || !shown(t.o)) return null; const b = rect(t); if (!b || b.depth > t.reach) return null; const W = view.W, H = view.H, x = clamp(W / 2, b.x0, b.x1), y = clamp(H * 0.48, b.y0, b.y1), dx = Math.abs(x - W / 2) / W, dy = Math.abs(y - H * 0.48) / H; if (dx > 0.46 || dy > 0.5) return null; return dx + dy * 0.5 + b.depth * 0.12 + Math.abs((b.x0 + b.x1) / 2 - W / 2) / W * 0.2; },
  /** 指のかわりに、物を持って動かす。本物の指と同じ道を通る。keys＝[{ p:[x,y,z], self:0〜1, up, sec, dy:指の動き(px), wig:行き来の回数, amp }]。はじめの1つは、つかむ所 */
  async puppet(id, keys, end = {}) {
    const t = things.get(id); if (!live || !t?.on || !t.drag || E.drag || E.busy) return false; E.idle = 0; note('puppet', id); const a = new V3(...keys[0].p), o = eye(), q0 = E.px(a), W = view.W, H = view.H, x = clamp(q0[0], 0, W), y = clamp(q0[1], 0, H * 0.7);
    begin(t, x, y, x, y, 400, new THREE.Ray(o, a.clone().sub(o).normalize())); const d = E.drag; if (!d) return false; const s = d.sim = { auto: 1, p: a.toArray(), self: 0, up: false };
    for (const k of keys.slice(1)) { const p0 = [...s.p], s0 = s.self, x0 = d.x, y0 = d.y, to = k.self ?? 0, dy = k.dy ?? (to - s0) * 230; s.up = !!k.up; await E.tween(k.sec ?? 0.35, e => { if (E.drag !== d) return; const P = typeof k.p === 'function' ? k.p() : k.p ?? p0; for (let i = 0; i < 3; i++) s.p[i] = lerp(p0[i], P[i], e); s.self = lerp(s0, to, e); const w = Math.sin(e * PI * 2 * (k.wig ?? 0)) * (k.amp ?? 24); d.x = x0 + (k.dx ?? 0) * e; d.y = y0 + dy * e + w; }, k.wig ? z => z : undefined); if (E.drag !== d) return false; }
    const v = new V3(...s.p); return finish({ self: s.self > 0.5, up: s.up, out: false, fast: false, over: null, p: s.p.slice(), v, ...end });
  },
  pointOf: o => world(o).toArray(),
  /** 目の前の、画面で見た場所（右・上・前。m） */
  seen: (x, y, z) => new V3(x, y, -z).applyMatrix4(cam.matrixWorld).toArray(),
};
const cards = []; let showing = false;
async function showCards() {
  if (showing) return; showing = true;
  try { while (cards.length) { await E.until(() => !E.busy && !E.drag && !E.hold); const c = cards[0]; await X.UI.explain(c); cards.shift(); } } catch (e) { cards.length = 0; if (e !== CANCEL) throw e; } finally { showing = false; }
}
export const note = (t, ...a) => { E.trail.push({ t, a, c: +E.clock.toFixed(2) }); if (E.trail.length > 900) E.trail.splice(0, 200); };

/** 世界の場所 → 画面（CSSの座標）と奥行き */
E.px = p => { v.copy(p).applyMatrix4(cam.matrixWorldInverse); const z = -v.z; if (z < 0.03) return [-1e4, 1e4, 1e4]; v.applyMatrix4(cam.projectionMatrix); return [(v.x + 1) / 2 * view.W, (1 - v.y) / 2 * view.H, z]; };
/** 細長い物：はしからはしまでの線と、指との近さ（四角で見ると、となりや皿をじゃまする） */
function thin([a, b], x, y) { let bd = 1e9, dep = 1e9, o = null; for (let i = 0; i <= 8; i++) { const q = E.px(v2b.lerpVectors(a, b, i / 8)); if (q[2] > 1e3) { o = null; continue; } if (o) { const ax = o[0], ay = o[1], ux = q[0] - ax, uy = q[1] - ay, k = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1), 0, 1), d = Math.max(0, Math.hypot(ax + ux * k - x, ay + uy * k - y) - 5); if (d < bd) { bd = d; dep = lerp(o[2], q[2], k); } } o = q; } return [bd, dep]; }
/** 画面での四角と、目からの近さ */
function rect(t) {
  if (t.at) { v.set(...(typeof t.at === 'function' ? t.at() : t.at)); const r = t.r ?? 0.12; box.min.copy(v).subScalar(r); box.max.copy(v).addScalar(r); } else { t.o.updateWorldMatrix(true, true); box.setFromObject(t.o); if (box.isEmpty()) return null; box.expandByScalar(t.pad); }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, n = 0; const e = eye(), depth = box.distanceToPoint(e);
  for (let i = 0; i < 8; i++) { v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(cam.matrixWorldInverse); if (v.z > -0.02) { n++; v.z = -0.02; } v.applyMatrix4(cam.projectionMatrix); const X = (v.x + 1) / 2 * view.W, Y = (1 - v.y) / 2 * view.H; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
  return n === 8 ? null : { x0, x1, y0, y1, depth };
}
function aim() { const p = eye(); view.pos.copy(p); view.look.copy(p).add(dir(v)); view.roll = 0; view.zoom = 1; }

// ================================================================ 毎フレーム
const want = { L: null, R: null }, keys = new Set(), HOME = { L: new V3(-0.26, -0.8, -0.55), R: new V3(0.26, -0.8, -0.55) };
let walked = 0, bob = 0, peek = 0, peekTo = null;
/** じっと見る：おさえたまま待つと、そこへ寄る。はなすか、動かすと、もどる */
function stare(dt) {
  const p = E.drag ? null : [...P.values()].find(p => !p.moved && performance.now() - p.t0 > 380);
  if (p && !peekTo && p.ray) peekTo = p.ray.direction.clone(); peek += ((p ? 1 : 0) - peek) * (1 - Math.exp(-dt * (p ? 5 : E.drag ? 16 : 9))); if (!p && peek < 0.01) { peek = 0; peekTo = null; }
  if (peekTo) { view.look.copy(view.pos).add(dir(v).lerp(peekTo, peek).normalize()); view.zoom = 1 + peek * 0.9; }
}
/** 毎コマの例外で、画面を固まらせない。同じ例外は1回だけ出す */
E.guard = f => { const seen = new Set(); return (...a) => { try { return f(...a); } catch (e) { if (e === CANCEL) return; const k = String(e?.stack ?? e).slice(0, 300); if (!seen.has(k)) { seen.add(k); console.error(e); E.err = e; } } }; };
const safe = E.guard((f, ...a) => f(...a)); let gen = 0, nodding = null;
const frame = E.guard((...a) => each(...a));
function each(dt) {
  step++; const me = E.me; if (E.paused) { hide(dt); return; } if (!E.busy && !E.hold) { E.clock += E.rate * dt; E.idle += dt; }
  // 待っている物
  if (!E.busy && !E.hold && tasks.length) { const now = tasks; for (const t of now) { t.t -= dt; if (t.f) { safe(t.f, t.ease(clamp(1 - t.t / t.sec, 0, 1))); if (t.t <= 0) t.done = 1; } else if (t.fn) { if (safe(t.fn)) t.done = 1; else if (t.t <= 0) t.done = 2; } else if (t.t <= 0) t.done = 1; } const d = now.filter(t => t.done); if (d.length) { tasks = tasks.filter(t => !t.done); d.forEach(t => t.res(t.done === 1)); } }
  if (E.busy) { hide(dt); return; }
  // 歩く
  if (me.mode === 'walk' && !E.hold) {
    const s = X?.UI?.stick?.v ?? { x: 0, y: 0 }; let sx = s.x + (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0), sy = s.y + (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0); const l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; }
    if (l > 0.08) { E.idle = 0; const sp = (me.speed ?? 1.7) * dt, c = Math.cos(me.yaw), n = Math.sin(me.yaw), dx = (sx * c - sy * n) * sp, dz = (-sx * n - sy * c) * sp; let m = 0; if (E.can(me.x + dx, me.z)) { me.x += dx; m += Math.abs(dx); } if (E.can(me.x, me.z + dz)) { me.z += dz; m += Math.abs(dz); } walked += m; bob += m; if (walked > 0.68) { walked = 0; X.snd?.play?.(cur?.surface?.(me.x, me.z) ?? (E.where === 'home' ? 'stepWood' : me.z > 5 ? 'stepStone' : me.z > 0 ? 'stepWood' : 'stepCarpet'), { volume: 0.5 }); } }
  }
  aim(); view.pos.y += Math.abs(Math.sin(bob * PI / 0.68)) * 0.022 * (me.mode === 'walk' ? 1 : 0); view.look.y += view.pos.y - me.h;
  stare(dt); if (E.drag) dragging(dt);
  if (E.raise > 0) { E.raise -= dt; const p = new V3(0.2, -0.02 - smooth(E.raise, 0.35, 0) * 0.6 - smooth(E.raise, 1.3, 1.6) * 0.6, -0.5).applyMatrix4(cam.matrixWorld); E.handAt('R', p, { up: 1, curl: 0.05, thumb: 0.2 }); }
  hide(dt);
}
/** 手：出番のない時は下へしまう */
function hide(dt) {
  for (const s of ['L', 'R']) { const h = hands[s], w = want[s], on = w && w.f >= step - 1, g = on ? 1 - Math.exp(-dt * 20) : 1 - Math.exp(-dt * 9); if (on && !h.root.visible) { h.root.position.copy(HOME[s]); h.root.visible = true; }
    if (!h.root.visible) { h.root.scale.setScalar(0.72); continue; } const o = w?.o ?? {}, sc = o.s ?? (E.me.mode === 'sit' && !o.up ? 0.52 : 0.72); /* 机の上では、皿がかくれないよう小さめ */ if (on) h.root.scale.setScalar(lerp(h.root.scale.x, sc, g)); if (on) { v.copy(w.p); cam.worldToLocal(v); v.x += (o.dx ?? 0) * h.side; v.y += o.dy ?? (o.up ? 0 : -0.062 * sc); v.z += o.dz ?? (o.up ? 0 : 0.07 * sc); } else v.copy(HOME[s]);
    h.root.position.lerp(v, g); const rx = o.up ? -0.1 : (o.rx ?? -0.95), rz = o.up ? 0 : (o.rz ?? 0.18) * h.side; h.root.rotation.x = lerp(h.root.rotation.x, rx, g); h.root.rotation.z = lerp(h.root.rotation.z, rz, g); h.root.rotation.y = lerp(h.root.rotation.y, (o.ry ?? 0) * h.side, g);
    h.curl = on ? o.curl ?? 0.75 : 0.3; h.thumb = on ? o.thumb ?? 0.7 : 0.3; h.point = on ? o.point ?? 0 : 0; if (!on && h.root.position.y < -0.72) h.root.visible = false; }
}

// ================================================================ 指
const P = new Map();
const LIFT = 30; // つかんだ物は、指の少し上に見える（px）
/** x0,y0＝はじめにふれた所。press＝動かすまで、おさえていた時間（ms。試験の doDrag では undefined） */
function begin(t, x, y, x0 = x, y0 = y, press, from) {
  if (!t.drag || E.drag) return; const o = t.o, d = E.drag = { t, x, y, x0, y0, px: x, py: y, vx: 0, vy: 0, sx: 0, sy: 0, rx: 0, ry: 0, tx: { a: x, s: 0, t: 0 }, ty: { a: y, s: 0, t: 0 }, far: 0, time: 0, press, lift: 0, ly: 0, low: y0 > view.H * 0.77, hot: 0, gaze: E.me.mode === 'sit' ? t.gaze ?? null : null, home: going.get(o) ?? { parent: o.parent, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }, w: o.getWorldPosition(new V3()), g: null };
  ray.setFromCamera(v2.set(x0 / view.W * 2 - 1, 1 - y0 / view.H * 2, 0), cam); if (from) ray.ray.copy(from); /* じっと見ている間に、画面が動いているから、ふれた時の線を使う */ plane.constant = -(t.plane ?? (E.me.mode === 'sit' ? TY : 0)); const g = new V3(); if (ray.ray.intersectPlane(plane, g)) d.g = g; if (t.fixed && d.g) d.w.copy(g); if (t.start?.() === false) E.drag = null;
}
/** 画面の下＝口・ひざ。はじめから下のほうをつかんだ時は、一度上がるか、さらに下げるまで、口にはしない */
const low = d => { const H = view.H; d.top = Math.min(d.top ?? d.y0, d.y); if (d.low && d.y < H * 0.77) d.low = false; const a = Math.max(d.top + 12, Math.min(d.top + 32, H - 40)); return d.low ? smooth(d.y, a, Math.min(a + 40, Math.max(H - 12, a + 10))) : smooth(d.y, H * 0.83, H * 0.93); };
/** 行ったり来たりの回数。0.8秒とぎれたら、はじめから */
const back = (m, p, now) => { if (m.s === 0) { if (Math.abs(p - m.a) > 14) { m.s = Math.sign(p - m.a); m.a = p; } return 0; } if ((p - m.a) * m.s > 0) { m.a = p; return 0; } if (Math.abs(p - m.a) > 22) { m.s = -m.s; m.a = p; m.t = now; return 1; } return 0; };
/** 指をはなさずに、講師が出た・電話が来た時など */
function letGo() { const d = E.drag; E.drag = null; if (!d) return; try { d.t.cancel?.(d); } catch (e) { console.error(e); } if (!d.t.fixed && d.t.o.parent) E.home(d.t.o, d.home); }
function where(d) {
  const raw = d.sim ? +d.sim.self || 0 : low(d), self = d.t.noself?.() ? 0 : raw; d.raw = raw; d.ey = d.y - (d.sim ? 0 : d.lift); ray.setFromCamera(v2.set(d.x / view.W * 2 - 1, 1 - d.ey / view.H * 2, 0), cam); const r = ray.ray, up = d.sim ? !!d.sim.up : r.direction.y > -0.16;
  const p = new V3(); if (d.sim?.auto) p.set(...d.sim.p); else if (d.sim && !d.sim.self && !d.sim.up) { const o = d.sim.over && things.get(d.sim.over); if (d.sim.p) p.set(...d.sim.p); else if (o) p.copy(world(o.o)); else p.copy(d.w); p.y += 0.05; } else { const h = (d.t.plane ?? (E.me.mode === 'sit' ? TY : null)); let ok = false; if (h !== null && !up) { plane.constant = -(h + (d.t.lift ?? 0.05)); ok = !!r.intersectPlane(plane, p) && p.distanceTo(r.origin) < 1.7; } if (!ok) p.copy(r.origin).addScaledVector(r.direction, d.t.hold ?? 0.72); }
  if (self > 0) { v.set(...(d.t.mouth ?? [0, -0.17, -0.3])).applyMatrix4(cam.matrixWorld); p.lerp(v, self); }
  return { p, self, up };
}
function dragging(dt) {
  const d = E.drag, t = d.t; d.time += dt; E.idle = 0; const q = 1 - Math.exp(-dt * 30), kd = Math.max(dt, 0.001); d.sx += ((d.x - d.px) / kd - d.sx) * q; d.sy += ((d.y - d.py) / kd - d.sy) * q; d.far = Math.max(d.far, Math.hypot(d.x - d.x0, d.y - d.y0));
  if (d.time - Math.max(d.tx.t, d.ty.t) > 0.8) d.rx = d.ry = 0; d.rx += back(d.tx, d.x, d.time); d.ry += back(d.ty, d.y, d.time);
  // 下を見る：つかんだ所が、指といっしょに画面のまん中へ来る
  if (d.gaze !== null && !d.sim) { const me = E.me; d.p0 ??= me.pitch; const hi = d.y < view.H * 0.36, u = (hi ? d.p0 : d.gaze) - me.pitch; /* 上へ向けたら、もとの高さを見る */ if (!hi && u > -0.01 && d.p0 <= d.gaze) d.gaze = null; else { me.pitch += u * (1 - Math.exp(-dt * 8)); } if (d.g) d.ly = clamp(d.y0 - E.px(d.g)[1], 0, view.H * 0.45); }
  d.lift += ((t.lift2 ?? LIFT) + d.ly - d.lift) * (1 - Math.exp(-dt * 14)); const w = where(d); d.gp ??= new V3(); plane.constant = -(t.plane ?? (E.me.mode === 'sit' ? TY : 0)); if (d.sim || w.up || !ray.ray.intersectPlane(plane, d.gp)) d.gp.copy(d.w); const mx = d.x - d.px, my = d.y - d.py; d.px = d.x; d.py = d.y; d.hot = w.self > 0.7 ? 0.16 : d.hot - dt; d.w.lerp(w.p, 1 - Math.exp(-dt * 22)); d.self = w.self; d.up = w.up; const o = t.o; if (!t.fixed) { o.parent.updateWorldMatrix(true, false); o.position.copy(o.parent.worldToLocal(v.copy(d.w))); }
  t.move?.({ v: d.w, g: d.gp, p: d.w.toArray(), self: w.self, raw: d.raw, up: w.up, dt, x: d.x / view.W, y: d.y / view.H, vx: d.vx, vy: d.vy, mx, my, sx: d.sx, sy: d.sy, rx: d.rx, ry: d.ry, dx: d.x - d.x0, dy: d.y - d.y0, time: d.time, over: () => over(d) }); if (t.hand !== false && E.drag) E.handAt(t.side ?? 'R', d.w, t.hand ?? {}); d.vx *= 0.8; d.vy *= 0.8;
}
const over = d => (E.pick(d.x, d.ey ?? d.y, d.t) ?? E.pick(d.x, d.y, d.t))?.id ?? null;
async function finish(sim) {
  const d = E.drag; if (!d) return; E.drag = null; const t = d.t, o = t.o; let i = sim; if (!i) { const dx = d.x - d.x0, dy = d.y - d.y0, len = Math.hypot(dx, dy); // 押したつもりが少しすべった／さっとこすった
    if (t.tap && t.slop !== false && d.time < 0.32 && d.far < 24) { t.cancel?.(d); if (!t.fixed && o.parent) E.home(o, d.home); note('tap', t.id); return t.tap({ x: d.x, y: d.y }); }
    if (t.swipe && t.flick !== false && d.time < 0.3 && len > 24 && len < view.H * 0.26 && d.far < len * 1.15 && low(d) < 0.5) { const s = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up'; t.cancel?.(d); if (!t.fixed && o.parent) E.home(o, d.home); note('swipe', t.id, s); return t.swipe(s, { len, dx, dy, ms: d.time * 1000 }); }
    const w = where(d); plane.constant = -(t.plane ?? (E.me.mode === 'sit' ? TY : 0)); const g = new V3(), hit = ray.ray.intersectPlane(plane, g); const p = hit ? g : w.p; const me = w.self > 0.5 || d.hot > 0; i = { real: true, self: me, up: w.up && !me, over: over(d), p: p.toArray(), v: p, fast: Math.hypot(d.sx, d.sy) > 1500, dx, dy, len, far: d.far, rx: d.rx, ry: d.ry, ex: d.x, ey: d.ey }; i.out = E.me.mode === 'sit' && !i.self && !i.up && (Math.abs(p.x) > 0.6 || p.z > -5.45 && p.z < -4 || p.z < -6.55); }
  i.time = d.time; let r; try { r = await t.drop?.(i); } catch (e) { if (e !== CANCEL) throw e; return; }
  if (r === true) going.delete(o);
  if (r !== true && o.parent && !t.fixed && E.drag?.t !== t) E.home(o, d.home);
  return r;
}
/** 元の所へもどす */
const going = new WeakMap(); // 帰る途中の物の、本当の置き場
E.home = (o, h) => { going.set(o, h); if (o.parent !== h.parent) h.parent.add(o); const a = o.position.clone(), qa = o.quaternion.clone(); return E.bg(E.tween(0.22, k => { if (o.parent !== h.parent || going.get(o) !== h) return; o.position.lerpVectors(a, h.p, k); o.quaternion.slerpQuaternions(qa, h.q, k); o.scale.copy(h.s); }).finally(() => { if (going.get(o) === h) going.delete(o); })); };
const H = {
  pointerdown(e) { if (e.target?.closest?.('button,dialog,[data-ui]') || X?.UI?.isUI?.(e.target) || E.busy || E.paused || E.me.mode === 'still') return; E.idle = 0; const x = e.clientX, y = e.clientY, t = E.drag ? null : E.pick(x, y); ray.setFromCamera(v2.set(x / view.W * 2 - 1, 1 - y / view.H * 2, 0), cam); P.set(e.pointerId, { ray: ray.ray.clone(), x, y, x0: x, y0: y, t0: performance.now(), t, look: !t || !(t.drag || t.swipe) }); try { e.target.setPointerCapture?.(e.pointerId); } catch { /* なくてもよい */ } },
  pointermove(e) { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; const far = Math.hypot(p.x - p.x0, p.y - p.y0); if (E.busy) return; if (E.tapOnly) p.look = true;
    if (p.drag) { if (E.drag === p.drag) { p.drag.x = p.x; p.drag.y = p.y; p.drag.vx = p.drag.vx * 0.6 + dx * 0.4; p.drag.vy = p.drag.vy * 0.6 + dy * 0.4; } return; }
    if (far > 9 && !p.moved) { p.moved = true; p.t1 = performance.now(); } if (!p.moved) return; E.idle = 0;
    if (!p.look && p.t?.on) { if (p.t.lazy && performance.now() - p.t0 < 260) { p.look = true; return; } if (p.t.swipe && !p.t.drag) return; if (p.t.swipe && performance.now() - p.t0 < 130 && far < 60) return; if (E.drag) { p.look = true; return; } begin(p.t, p.x, p.y, p.x0, p.y0, (p.t1 ??= performance.now()) - p.t0, p.ray); p.drag = E.drag; if (!p.drag) p.look = true; return; }
    if (E.drag) E.drag.gaze = null; const me = E.me, k = 2 * Math.atan(0.38) / view.W * 1.35; me.yaw -= dx * k; me.pitch = clamp(me.pitch - dy * k * 0.9, -1.2, 0.85); if (me.mode === 'sit') { const a = Math.atan2(Math.sin(me.yaw - me.base), Math.cos(me.yaw - me.base)); me.yaw = me.base + clamp(a, -1.9, 1.9); } },
  pointerup(e) { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); if (p.drag) { if (E.drag === p.drag) E.bg(finish()); return; } if (E.busy) return; const ms = performance.now() - p.t0, dx = p.x - p.x0, dy = p.y - p.y0, t = p.t; if (!t?.on || E.hold) { if (!p.moved && ms < 480) E.skip(); return; }
    if (!p.moved && ms < 480) { if (t.tap) { note('tap', t.id); E.bg(Promise.resolve(t.tap({ x: p.x, y: p.y }))); } } else if (t.swipe && !p.look && Math.hypot(dx, dy) > 16) { const s = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up'; note('swipe', t.id, s); E.bg(Promise.resolve(t.swipe(s, { len: Math.hypot(dx, dy), dx, dy, ms }))); } },
  keydown(e) { keys.add(e.key.toLowerCase()); }, keyup(e) { keys.delete(e.key.toLowerCase()); }, blur() { keys.clear(); P.clear(); if (E.drag) E.bg(finish({ self: false, up: false, over: null, p: E.drag.w.toArray(), v: E.drag.w })); },
};
H.pointercancel = e => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); const d = p.drag; if (d && E.drag === d) letGo(); }; // 通知などで、指を取り上げられた
function listen(on) { for (const k in H) (on ? addEventListener : removeEventListener)(k, H[k]); const g = document.getElementById?.('gl'); if (g?.style) g.style.touchAction = on ? 'none' : ''; P.clear(); keys.clear(); }
