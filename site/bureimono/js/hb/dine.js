// 机の上の動き：食器を持つ・置く、切る、すくう、口へ運ぶ、飲む、ちぎる、ナプキン。判定はしない（出来事を出すだけ）。約束は docs/hb-api.md
import { THREE, group } from '../toon.js';
import { onFrame, cam, CANCEL } from '../core.js';
import { E, TY, note } from './engine.js';
import * as T from './table.js';

const V3 = THREE.Vector3, PI = Math.PI, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
export const C = [0, -5.79], GC = [0, -6.2], BREAD = [-0.3, -5.95], SEAT = [0, -5.27];
const SIDE = { fork: 'L', fishfork: 'L', dessertfork: 'L', knife: 'R', fishknife: 'R', soupspoon: 'R', dessertspoon: 'R', butterknife: 'R' };
/** 並べ方。[種類, x, z, 向き]。外側から順 */
const LAY = {
  A: [['fishfork', -0.202, -5.77], ['fork', -0.168, -5.77], ['knife', 0.166, -5.77], ['fishknife', 0.196, -5.77], ['soupspoon', 0.228, -5.77]],
  B: [['fishfork', -0.202, -5.77], ['fork', -0.168, -5.77], ['knife', 0.166, -5.77], ['fishknife', 0.196, -5.77]],
};
const DESSERT = [['dessertfork', 0, -5.985, PI / 2], ['dessertspoon', 0, -6.015, -PI / 2]];
const ORDER = { A: { soup: ['soupspoon'], fish: ['fishfork', 'fishknife'], meat: ['fork', 'knife'] }, B: { fish: ['fishfork', 'fishknife'], meat: ['fork', 'knife'] } };
const bus = new Map(); let X, root, off, tools = [], course = null, chew = 0, glassHold = null, menu = 'A';
const v = new V3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler();
const sfx = (n, o) => X.snd?.play?.(n, o);

export const D = {
  held: { L: null, R: null }, tools, glasses: {}, napkin: { state: 'fan', g: null }, wiped: true, clean: true, pouring: null, on(ev, fn) { if (!bus.has(ev)) bus.set(ev, new Set()); bus.get(ev).add(fn); return () => bus.get(ev).delete(fn); },
  emit(ev, a) { note('D', ev, typeof a === 'object' ? a?.kind ?? '' : a); for (const f of [...(bus.get(ev) ?? [])]) { try { const r = f(a); r?.catch?.(e => { if (e !== CANCEL) console.error(e); }); } catch (e) { if (e !== CANCEL) console.error(e); } } },
  get chewing() { return chew > 0; }, get root() { return root; }, get course_() { return course; }, order: () => ORDER[menu],

  // ------------------------------------------------ 準備と片づけ
  begin(x) {
    X = x; if (root) return D; root = group(X.rest.g, [0, TY, 0]); off = onFrame(frame);
    // 飾り皿、パン皿、バター、グラス、ナプキン
    D.show = T.plate(0.15, 'show'); put(D.show, C[0], C[1]); D.breadPlate = T.plate(0.075, 'bread'); put(D.breadPlate, ...BREAD);
    D.napkin.g = T.napkin(); D.napkin.g.set?.('fan'); put(D.napkin.g, C[0], C[1], 0.02); D.napkin.state = 'fan'; napkinThing();
    for (const [k, x, z, c] of [['water', 0.17, -6.02, 0xcfeaf5], ['wine', 0.245, -5.98, 0x8a1f3a], ['champagne', 0.315, -5.93, 0xf3dc8a]]) { const g = T.glass(k); put(g, x, z); g.color?.(c); g.setLevel?.(0); D.glasses[k] = Object.assign(g, { kind: k, at: [x, z], lv: 0 }); glassThing(g); }
    // ミナトさんの側
    D.gs = group(root); const m = (g, x, z, r = 0) => { D.gs.add(g); g.position.set(x, 0, z); g.rotation.y = r; return g; }; m(T.plate(0.075, 'bread'), 0.3, -6.12); D.gglass = {}; for (const [k, x, z, c] of [['water', -0.17, -6.05, 0xcfeaf5], ['wine', -0.245, -6.08, 0x8a1f3a], ['champagne', -0.315, -6.13, 0xf3dc8a]]) { const g = D.gglass[k] = m(T.glass(k), x, z); g.color?.(c); g.setLevel?.(0); }
    E.thing('guestglass', D.gglass.champagne, { tap() {}, reach: 1.6 }); E.get('guestglass').tap = null;
    return D;
  },
  end() { for (const k of ['napkin', 'bread', 'piece', 'butter', 'dish', 'guestglass']) E.get(k)?.remove(); E.clear('tool:'); E.clear('glass:'); E.clear('floor:'); off?.(); root?.removeFromParent(); root = off = course = null; tools.length = 0; bus.clear(); D.held.L = D.held.R = null; D.guest.stop(); D.napkin.state = 'fan'; D.bread = D.piece = D.butter = null; chew = 0; glassHold = null; D.pouring = null; D.wiped = D.clean = true; },
  /** 出来事の受け手だけを全部外す（場面の終わりに） */
  offAll() { bus.clear(); },
  /** カトラリーを並べる */
  lay(m = 'A', o = {}) { menu = m; while (tools.length) removeTool(tools[0]); for (const [k, x, z, r] of [...(LAY[m] ?? LAY.A), ...(o.dessert === false ? [] : DESSERT)]) addTool(k, x, z, r ?? 0); D.gt?.removeFromParent(); D.gt = group(D.gs); for (const [k, x, z, r] of (LAY[m] ?? LAY.A)) { const g = T.cutlery(k); D.gt.add(g); g.position.set(-x, 0, -5.98 - (z + 5.77) - 0.24); g.rotation.y = PI + (r ?? 0); g.userData.k = k; } },
  /** ミナトさんの側の、使う食器を見えなくする */
  guestTake(kinds) { D.gt?.children.forEach(g => { if (kinds.includes(g.userData.k)) g.visible = false; }); },
  tool: k => tools.find(t => t.kind === k),
  /** 新しい食器を出す（落とした時など） */
  addTool: (k, x, z, r = 0) => { const l = [...LAY.A, ...DESSERT].find(a => a[0] === k); return addTool(k, x ?? l[1], z ?? l[2], r ?? l[3] ?? 0); },
  removeTool: k => { const t = typeof k === 'string' ? D.tool(k) : k; if (t) removeTool(t); },
  hold: k => { const t = D.tool(k); if (t) take(t); }, drop: k => { const t = D.tool(k); if (t) fall(t); },
  putDown(k, clock) { const t = D.tool(k); if (t) lean(t, clock); },
  /** 座った時の目の位置へ */
  async seat() { E.me.mode = 'sit'; E.me.base = 0; X.UI?.stick?.show?.(false); await Promise.all([E.goTo(SEAT, 0.7), E.height(1.2, 0.7), E.turn(0, -0.3, 0.7)]); },
  /** 手もとを見る／前を見る */
  lookDown: (sec = 0.6) => E.turn(0, -0.62, sec), lookUp: (sec = 0.6) => E.turn(0, -0.1, sec),

  // ------------------------------------------------ 料理
  /** 自分の前に料理を出す。dish は table.js の soup() か dish(kind)。返り値 { left, done, on, clear() } */
  course(dish, o = {}) {
    if (typeof dish === 'string') dish = make(dish); course?.clear(); const listeners = new Map(), c = course = { dish, o, kind: dish.scoop ? 'soup' : o.kind ?? dish.kind ?? dish.userData?.kind, first: false, fin: false, used: new Set(), soup: !!(o.soup ?? dish.scoop), at: E.clock,
      get left() { return c.soup ? dish.level ?? 0 : dish.left ?? 0; }, on(ev, fn) { if (!listeners.has(ev)) listeners.set(ev, []); listeners.get(ev).push(fn); return c; },
      emit(ev, a) { D.emit('dish:' + ev, a); (listeners.get(ev) ?? []).forEach(f => { try { f(a)?.catch?.(e => { if (e !== CANCEL) console.error(e); }); } catch (e) { if (e !== CANCEL) console.error(e); } }); },
      clear() { E.get('dish')?.remove(); dish.removeFromParent(); for (const t of [...tools]) if (t.where === 'plate') removeTool(t); if (course === c) course = null; c.res?.(); },
    };
    c.done = new Promise(r => { c.res = r; }); if (o.place !== false) put(dish, C[0], C[1], 0.004); dishThing(c); return c;
  },
  get current() { return course; }, clear() { course?.clear(); },
  /** 食器の置き方 */
  rest() {
    const u = tools.filter(t => course?.used.has(t.kind) || t.where === 'held'); if (!u.length) return 'none'; if (u.some(t => t.where === 'held')) return 'held'; if (u.some(t => t.where === 'cloth')) return 'cloth'; const p = u.filter(t => t.where === 'plate'); if (!p.length) return 'none';
    const h = p.map(t => t.clock); if (p.length === 1) return course?.soup || h[0] >= 2.3 && h[0] <= 6.9 && ((course?.o.tools?.length ?? 0) < 2 || course.left <= 0.03) ? 'end' : 'odd'; /* 2本使う料理で1本だけなら、まだ途中 */ const [a, b] = h, dif = Math.min(Math.abs(a - b), 12 - Math.abs(a - b));
    if (dif < 1.5 && h.every(x => x >= 2.3 && x <= 6.9)) return 'end'; const f = p.find(t => SIDE[t.kind] === 'L')?.clock, k = p.find(t => SIDE[t.kind] === 'R')?.clock; if (f >= 6.4 && f <= 10 && k >= 2 && k <= 5.7) return 'hachi'; return 'odd';
  },
  /** 口に物を入れる */
  eat(sec = 2.2) { chew = Math.max(chew, sec); D.wiped = false; D.emit('chew'); sfx('chew', { volume: 0.5 }); },

  // ------------------------------------------------ パン
  setBread(on = true) { D.bread?.removeFromParent(); E.get('bread')?.remove(); E.get('piece')?.remove(); E.get('butter')?.remove(); D.butter?.removeFromParent(); D.piece?.removeFromParent(); D.piece = null; if (!on) { D.bread = D.butter = null; return; } D.bread = T.bread(); put(D.bread, BREAD[0], BREAD[1], 0.012); D.butter = T.butterDish(); put(D.butter, -0.17, -6.06); if (!D.tool('butterknife')) addTool('butterknife', BREAD[0] + 0.045, BREAD[1] + 0.01, 0.1, 0.014); breadThing(); },

  // ------------------------------------------------ 飲み物
  /** 注ぐ間に自分がグラスを持つと 'lift-glass' */
  async pourInto(kind, sec = 2.4, to = 0.55) { const g = D.glasses[kind], a = g.lv; D.pouring = kind; if (glassHold === kind) D.emit('lift-glass', { kind }); sfx(kind === 'water' ? 'pourWater' : 'pourWine'); try { await E.tween(sec, k => { g.lv = lerp(a, to, k); g.setLevel?.(g.lv); }, k => k); } finally { D.pouring = null; } },
  fillGuest(kind, to = 0.55) { return E.tween(1.6, k => D.gglass[kind]?.setLevel?.(to * k)); },
  setGlass(kind, lv) { const g = D.glasses[kind]; g.lv = lv; g.setLevel?.(lv); D.gglass[kind]?.setLevel?.(lv); },

  // ------------------------------------------------ ナプキン
  /** ナプキンの状態を変える。lapflat lap lapwrong seat table neat floor hand fan */
  async setNapkin(s, sec = 0.4) {
    const n = D.napkin, g = n.g, was = n.state; n.state = s; const pos = { fan: [C[0], 0.02, C[1]], lapflat: [0, -0.2, -5.4], lap: [0, -0.2, -5.4], lapwrong: [0, -0.2, -5.4], table: [-0.32, 0.004, -5.68], neat: [-0.32, 0.004, -5.68], floor: [0.25, -TY + 0.01, -4.95] }[s];
    const look = { fan: 'fan', lapflat: 'lap', lap: 'half', lapwrong: 'half', seat: 'seat', table: 'loose', neat: 'neat', floor: 'crumple', hand: 'crumple' }[s]; g.visible = true; sfx(s === 'table' || s === 'seat' ? 'clothPut' : 'cloth'); if (g.parent !== root) root.attach?.(g);
    if (s === 'seat') { const c = X.rest.o?.chairMe, p = c ? c.getWorldPosition(new V3()) : v.set(0, 0, -5.1); pos0(g, [p.x, 0.5 - TY, p.z], sec); g.rotation.set(0, 0.3, 0); } else if (pos) { pos0(g, pos, sec); g.rotation.set(0, s === 'table' ? 0.22 : s === 'lapwrong' ? PI : 0, 0); }
    g.set?.(look, sec); D.emit('napkin', { state: s, was });
  },
  /** 立つ時：ひざのナプキンを手に持つ */
  standNapkin() { if (/^lap/.test(D.napkin.state)) return D.setNapkin('hand', 0.2); },
  /** グラスを、顔の前へ持ち上げて、もどす（選択肢の動き。飲まない） */
  async lift(kind = 'wine', sec = 0.8, o = {}) { const g = D.glasses[kind]; if (!g?.visible) return; const a = g.position.clone(), b = new V3(); sfx('glassSet', { volume: 0.4 }); const at = () => root.worldToLocal(b.set(o.x ?? 0.03, o.y ?? -0.16, -(o.z ?? 0.42)).applyMatrix4(cam.matrixWorld)); try { await E.tween(0.4, k => { g.position.lerpVectors(a, at(), k); g.rotation.z = (o.tilt ?? 0) * k; E.handAt('R', g.getWorldPosition(v2).clone(), { curl: 0.7 }); }); await E.tween(sec, k => { g.position.copy(at()); if (o.swirl) { g.position.x += Math.cos(k * 26) * 0.012; g.position.z += Math.sin(k * 26) * 0.012; } g.rotation.z = o.tilt ?? 0; E.handAt('R', g.getWorldPosition(v2).clone(), { curl: 0.7 }); }, k => k); await E.tween(0.32, k => { g.position.lerpVectors(at().clone(), a, k); g.rotation.z = (o.tilt ?? 0) * (1 - k); }); } finally { g.position.set(g.at[0], 0, g.at[1]); g.rotation.set(0, 0, 0); } },
  async wipe() { if (D.busyWipe) return; D.busyWipe = true; D.napkin.lapP = null; const g = D.napkin.g; const back = { lapflat: 'lap', lap: 'half', lapwrong: 'half' }[D.napkin.state]; try { E.wiping = 1; g.set?.('crumple', 0.12); sfx('cloth'); await E.wait(0.75); D.wiped = true; g.stain?.(1); D.emit('wipe'); } finally { E.wiping = 0; D.busyWipe = false; if (back && /^lap/.test(D.napkin.state)) g.set?.(back, 0.15); } },

  // ------------------------------------------------ ミナトさんの食べる速さ
  guest: {
    on: false, progress: 0, dish: null,
    /** ミナトさんの料理を出して、食べ始める。sec＝食べ終わるまで。kind＝'soup'|'fish'|'meat'|'shrimp'|'bread'… */
    async course(dish, o = {}) {
      const G = D.guest, g = X.cast?.guest; if (typeof dish === 'string') dish = make(dish); if (dish !== G.dish || !dish?.parent) G.serve(dish); const id = (G.id = (G.id ?? 0) + 1), K = dish?.scoop ? 'soup' : dish?.kind ?? 'beef'; o = { tools: K === 'soup' ? ['soupspoon'] : /fish|meunier/.test(K) ? ['fishfork', 'fishknife'] : K === 'shrimp' ? [] : /cake|sorbet/.test(K) ? ['dessertspoon'] : ['fork', 'knife'], kind: K === 'soup' ? 'soup' : /fish|meunier/.test(K) ? 'fish' : /shrimp|cake|sorbet/.test(K) ? K : 'meat', ...o }; G.progress = 0; G.on = o.auto !== false; const n = o.n ?? 9, sec = o.sec ?? 60; D.guestTake(o.tools ?? []); E.bg(g?.use?.(o.tools?.length > 1 ? o.tools : o.tools?.[0]));
      for (let i = 0; i < n; i++) { await E.until(() => G.on || G.id !== id); if (G.id !== id) return; if (i % 4 === 3 && !G.fast) { E.bg(g?.rest?.()); await E.wait(0.6); await (i % 8 === 3 && D.gglass.wine ? g?.drink?.('wine') : g?.nod?.(1)); E.bg(g?.use?.(o.tools?.length > 1 ? o.tools : o.tools?.[0])); } if (G.id !== id) return; await Promise.all([g?.eat?.(o.kind ?? 'meat', G.fast ? 1.1 : 2.6), G.fast ? E.wait(1) : E.until(() => G.fast, sec / n)]); if (G.id !== id) return; if (dish?.scoop) dish.setLevel(1 - (i + 1) / n, 0.3); else if (dish?.stage === 1) { const b = dish.take(); if (b) boneAside(dish, b); } else if (dish?.pieces?.length) { const u = K === 'shrimp' || i === n - 1 ? null : -1 + 2 * (dish.stage === undefined ? (i + 1) / n : ((i * 2.2) % n + 2) / n), q = u === null ? dish.pieces[0] : dish.cutAt(Math.min(0.96, u)); if (K !== 'shrimp' || i % 3 === 2) dish.take(q)?.removeFromParent(); } G.progress = (i + 1) / n; }
      dish?.mess?.(); await g?.finish?.();
    },
    /** 皿を置くだけ（まだ食べない） */
    serve(dish) { const G = D.guest; if (typeof dish === 'string') dish = make(dish); G.stop(); G.dish?.removeFromParent(); G.dish = dish; G.progress = 0; if (dish) { root.add(dish); dish.position.set(GC[0], 0.004, GC[1]); dish.rotation.y = PI; } return dish; },
    pause() { D.guest.on = false; E.bg(X.cast?.guest?.rest?.()); }, go() { D.guest.on = true; }, stop() { D.guest.id = (D.guest.id ?? 0) + 1; }, clear() { D.guest.stop(); D.guest.dish?.removeFromParent(); D.guest.dish = null; },
  },
};

const make = k => /soup|potage|consomme|bisque/.test(k) ? T.soup(k === 'soup' ? undefined : k) : T.dish(k);
const boneAside = (d, b) => { d.add(b); b.position.set(0, 0.012, -0.062); b.rotation.set(0, 0.12, 0); };
const put = (g, x, z, y = 0, r = 0) => { root.add(g); g.position.set(x, y, z); g.rotation.set(0, r, 0); return g; };
const pos0 = (g, p, sec) => { const a = g.position.clone(), b = new V3(...p); return E.bg(E.tween(sec, k => { g.position.lerpVectors(a, b, k); g.position.y += Math.sin(k * PI) * 0.06; })); };

// ================================================================ 食器
function addTool(kind, x, z, r = 0, y = 0) { const g = T.cutlery(kind), t = { kind, g, side: SIDE[kind] ?? 'R', where: 'lay', clock: null, load: null, lay: [x, z, r, y] }; put(g, x, z, y, r); tools.push(t); toolThing(t); return t; }
function removeTool(t) { const i = tools.indexOf(t); if (i >= 0) tools.splice(i, 1); if (D.held[t.side] === t.kind) D.held[t.side] = null; t.where = 'gone'; t.g.removeFromParent(); t.th?.remove(); }
function take(t) { const o = D.held[t.side] && tools.find(x => x.kind === D.held[t.side] && x !== t); if (o) { if (course?.used.has(o.kind) && o.kind !== 'butterknife') lean(o, o.side === 'L' ? 8 : 4); else lay(o); } t.where = 'held'; t.clock = null; D.held[t.side] = t.kind; sfx('forkPick'); D.emit('take', { kind: t.kind }); }
/** もとの場所（クロスの上）へ */
function lay(t) { release(t); t.where = course?.used.has(t.kind) ? 'cloth' : 'lay'; pos0(t.g, [t.lay[0], t.lay[3] ?? 0, t.lay[1]], 0.2); t.g.rotation.set(0, t.lay[2], 0); }
function release(t) { if (D.held[t.side] === t.kind) D.held[t.side] = null; if (t.load) { const p = t.load, c = course; unload(t); if (c && !c.soup && p.userData?.kind !== 'soup' && p.userData?.kind !== 'bone') { c.dish.add(p); p.position.set(t.side === 'L' ? -0.035 : 0.035, 0.012, 0.05); p.rotation.set(0, 0.3, 0); p.scale.setScalar(1); c.loose = p; } } else if (t.has) unload(t); }
const clockOf = (x, z) => ((Math.atan2(x - C[0], -(z - C[1])) / (2 * PI) * 12) + 12) % 12;
/** 皿の上に置く。柄を時計の clock 時の方へ出す */
function lean(t, clock) { release(t); const same = tools.find(o => o !== t && o.where === 'plate' && Math.min(Math.abs(o.clock - clock), 12 - Math.abs(o.clock - clock)) < 1.3); if (same) clock = same.clock; /* だいたい同じ向きなら、きれいにそろう */ t.where = 'plate'; t.clock = clock; const a = clock / 12 * 2 * PI, s = Math.sin(a), c = -Math.cos(a), sh = same ? t.side === 'R' ? 0.022 : -0.022 : 0; t.g.position.set(C[0] + s * 0.075 + c * sh, 0.02, C[1] + c * 0.075 - s * sh); t.g.rotation.set(0, Math.atan2(s, c), 0); if (t.side === 'L') t.g.rotation.z = 0; sfx('forkPut'); D.emit('put', { kind: t.kind, clock, rest: D.rest() }); if (course && course.left <= 0.03 && D.rest() === 'end' && !course.fin) { course.fin = true; course.emit('finish'); course.res?.(); } }
function fall(t) { release(t); t.where = 'floor'; t.th?.remove(); const p = t.g.position.clone(); t.g.position.set(clamp(p.x, -0.75, 0.75) + (p.x < 0 ? -0.08 : 0.12), -TY + 0.01, -5.2); t.g.rotation.set(0, 1.1, 0); sfx('forkDrop'); X.snd?.chatter?.(0); E.bg(E.wait(1.6).then(() => X.snd?.chatter?.(0.6))); t.th = E.thing('floor:' + t.kind, t.g, { reach: 1.9, pad: 0.08, drag: true, plane: 0.05, tap: () => D.emit('pick-floor', { kind: t.kind }), drop: () => { D.emit('pick-floor', { kind: t.kind }); return false; } }); D.emit('drop-tool', { kind: t.kind }); }
/** 食器の先と、柄のはし（世界の場所） */
const tipOf = (t, o, z = -0.092) => { t.g.updateWorldMatrix(true, false); return t.g.localToWorld(o.set(0, 0.008, z)); }, flat = (a, o) => o ? Math.hypot(a.x - o.getWorldPosition(v).x, a.z - v.z) : 9;
/** 皿の上に置ける広さ。使っている食器は、ふちの外で放しても皿の上 */
const plateR = t => course?.used.has(t.kind) ? 0.25 : 0.17, hourOf = (t, x, z) => Math.hypot(x - C[0], z - C[1]) < 0.03 ? t.hour ?? (t.side === 'L' ? 8 : 4) : clockOf(x, z);
function toolThing(t) {
  const A = new V3(), B = new V3(), butterIt = () => { D.piece.butter = true; D.bread?.butter?.(D.piece); t.buttered = false; t.g.dirty?.(false); sfx('butterSpread'); D.emit('butter-piece'); };
  /** ナイフの先は、ひと口か、パンか */
  const target = (p, i) => { if (!i.real) return i.over; const a = flat(p, D.piece?.parent && D.piece), b = flat(p, D.bread?.visible && D.bread); return a < 0.05 && a < b + 0.02 ? 'piece' : b < 0.05 ? 'bread' : null; };
  t.th = E.thing('tool:' + t.kind, t.g, {
    reach: 1.6, drag: true, side: t.side, hand: false, fixed: true, first: 6, gaze: -0.58, slop: false, seg: () => [tipOf(t, A), tipOf(t, B, 0.112)],
    tap: () => { if (t.where !== 'held') take(t); else D.emit('fidget', { kind: t.kind }); },
    start() { t.was = t.where; if (t.where !== 'held') take(t); else if (E.drag) { E.drag.g = null; tipOf(t, E.drag.w); } t.free = true; t.point = t.mouthT = t.cutT = t.spread = 0; t.hour = null; },
    cancel() { t.free = false; },
    move(i) {
      const at = i.g ?? i.v, near = Math.hypot(at.x - C[0], at.z - C[1]);
      if (t.has && course) { t.free = true; pose(t, i.v, { pitch: i.self > 0.3 ? -0.02 : -0.4, roll: t.side === 'L' ? PI * (1 - i.self) : 0 }); course.speed?.(i); if (i.self > 0.72) course.eatLoad(t); return; }
      if (t.was === 'held' && t.kind !== 'butterknife' && !i.self && !i.up && near < plateR(t) && (course || D.show?.visible)) { const c = t.hour = hourOf(t, at.x, at.z), a = c / 12 * 2 * PI; t.free = true; const k = t.set ? 0.35 : 1; t.set = true; t.g.position.lerp(v.set(C[0] + Math.sin(a) * 0.075, 0.045, C[1] - Math.cos(a) * 0.075), k); t.g.rotation.set(0.12, Math.atan2(Math.sin(a), -Math.cos(a)), 0); E.handAt(t.side, new V3(C[0] + Math.sin(a) * 0.19, TY + 0.05, C[1] - Math.cos(a) * 0.19)); return; }
      t.set = false; t.free = true; pose(t, i.v, { pitch: i.up ? 0.9 : -0.45 }); if (i.up) { t.point += i.dt; if (t.point > 0.5 && !t.pointed) { t.pointed = true; D.emit('point', { kind: t.kind }); } } else t.pointed = false;
      if (t.kind === 'butterknife' && !t.buttered && flat(at, D.butter) < 0.07) { t.buttered = true; D.butter.take?.(); sfx('butterSpread', { volume: 0.5 }); t.g.dirty?.(true, 0xffe07a); }
      if (t.buttered && D.piece?.parent && flat(at, D.piece) < 0.03) { t.spread += i.dt; if (t.spread > 0.2) { t.spread = 0; butterIt(); } } else t.spread = 0;
      const bread = i.rx + i.ry >= 2 && D.bread?.visible && flat(at, D.bread) < 0.05 && !(D.piece?.parent && flat(at, D.piece) < 0.05); if (bread && t.kind === 'butterknife' && t.buttered) { t.buttered = false; t.g.dirty?.(false); sfx('butterSpread'); D.bread.butter?.(D.bread); D.emit('butter-whole'); }
      if (bread && t.kind !== 'butterknife' && /knife/.test(t.kind) && !t.sliced) { t.sliced = true; sfx('knifeCut'); D.bread.slice?.(); D.emit('bread-cut'); }
      if (i.self > 0.85) { t.mouthT += i.dt; if (t.mouthT > 0.5 && !t.mouthed) { t.mouthed = true; D.emit(/knife/.test(t.kind) ? 'knife-mouth' : 'empty-mouth', { kind: t.kind }); } } else if (i.self < 0.3) { t.mouthed = false; t.mouthT = 0; }
    },
    drop(i) {
      t.free = false; if (t.where !== 'held') return true; const sliced = t.sliced; t.sliced = false; if (i.self && !i.real && !t.mouthed && !t.has) D.emit(/knife/.test(t.kind) ? 'knife-mouth' : 'empty-mouth', { kind: t.kind });
      if (i.self || i.up || t.has || i.real && t.was === 'held' && i.far < 60) return true; const near = Math.hypot(i.p[0] - C[0], i.p[2] - C[1]);
      if (i.out && Math.abs(i.p[0]) > 0.62) { fall(t); return true; }
      if (i.p[2] > -5.42) return true; // 自分のほうへ引いただけ
      const on = /knife/.test(t.kind) ? target(v3.set(...i.p), i) : null;
      if (on === 'piece' && D.piece) { if (t.buttered || t.kind !== 'butterknife') butterIt(); return true; }
      if (on === 'bread' && D.bread) { if (t.kind === 'butterknife' && t.buttered && !i.real) { t.buttered = false; t.g.dirty?.(false); sfx('butterSpread'); D.bread.butter?.(D.bread); D.emit('butter-whole'); return true; } if (t.kind !== 'butterknife' && (!i.real || t.was === 'held')) { if (!sliced) { sfx('knifeCut'); D.bread.slice?.(); D.emit('bread-cut'); } return true; } }
      if (t.was !== 'held') return true;
      if (t.kind === 'butterknife') { if (t.buttered) return true; lay(t); t.where = 'lay'; return true; }
      if (near < plateR(t) && (course || D.show?.visible)) lean(t, hourOf(t, i.p[0], i.p[2])); else { release(t); t.where = 'cloth'; t.g.position.set(clamp(i.p[0], -0.5, 0.5), 0, clamp(i.p[2], -6.05, -5.6)); t.g.rotation.set(0, i.p[0] < 0 ? -0.1 : 0.1, 0); if (course?.used.has(t.kind)) D.emit('cloth', { kind: t.kind }); else { t.where = 'lay'; pos0(t.g, [t.lay[0], t.lay[3] ?? 0, t.lay[1]], 0.2); t.g.rotation.set(0, t.lay[2], 0); } sfx('forkPut', { volume: 0.5 }); D.emit('put', { kind: t.kind, rest: D.rest() }); }
      return true;
    },
  });
}
/** 食器の先を p（世界の場所）へ向けて持つ */
function pose(t, p, o = {}) { const yaw = E.me.yaw + (o.yaw ?? (t.side === 'L' ? -0.42 : 0.42)); eu.set(o.pitch ?? -0.45, yaw, 0, 'YXZ'); qa.setFromEuler(eu); if (o.roll) qa.multiply(qb.setFromAxisAngle(v.set(0, 0, 1), o.roll)); t.g.quaternion.copy(qa); v.set(0, 0.008, -(o.len ?? 0.095)).applyQuaternion(qa); t.g.position.set(p.x - v.x, p.y - v.y - TY, p.z - v.z); v.set(0, 0, 0.1).applyQuaternion(qa); E.handAt(t.side, new V3(t.g.position.x + v.x, t.g.position.y + TY + v.y, t.g.position.z + v.z), { curl: 0.85, thumb: 0.8 }); }

// ================================================================ 皿の上：切る・刺す・すくう
function dishThing(c) {
  const d = c.dish; let m = { mode: 'none' }; const heldKinds = () => [D.held.L, D.held.R].filter(Boolean), use = () => { for (const k of heldKinds()) if (!c.used.has(k)) { c.used.add(k); if (k !== 'butterknife') { D.emit('use', { kind: k }); c.emit('tool', k); if (c.o.tools && !c.o.tools.includes(k)) c.emit('wrongtool', k); } } };
  const ate = big => { if (!c.first) { c.first = true; c.emit('first'); } c.emit('bite', big); D.eat(big ? 3 : 1.3); }, SMALL = 0.3;
  /** 切れたひと切れを、指の近くからさがす。大きなかたまりは、切るまで刺さらない */
  const nearPiece = p => { let b = null, mn = c.kind === 'shrimp' ? 0.09 : 0.045; for (const q of d.pieces ?? []) { if (c.kind !== 'shrimp' && ((q.frac ?? 1) > SMALL || d.stage === 1)) continue; q.getWorldPosition(v2); const e = Math.hypot(v2.x - p.x, (v2.z - p.z) * 0.5); if (e < mn) { mn = e; b = q; } } return b; };
  /** 指の x → どこを切るか。だいたい左（右）はしなら、ひと口の大きさへ寄せる。返り値 { q, u, x } か、もう小さければ { q } */
  const aimCut = p => {
    const ps = d.pieces; if (!ps?.length || d.stage === 1 || c.kind === 'shrimp') return null; const h = ps[0].parent; h.updateWorldMatrix(true, false); const x = h.worldToLocal(v4.copy(p)).x; let b = null, bd = 1e9;
    for (const q of ps) { const a = q.userData; if (!(a.x1 > a.x0)) continue; const w = (a.x1 - a.x0) / 2, f = a.frac ?? 1, e = Math.max(Math.abs(x - q.position.x) - w, 0) + (f <= SMALL ? 0.03 : 0); if (e < bd) { bd = e; b = q; } }
    if (!b) return null; const a = b.userData, f = a.frac ?? 1, w = a.x1 - a.x0, L = w / f / 2; if (f <= SMALL || !(L > 0)) return { q: b }; const l = b.position.x - w / 2; let k = clamp((x - l) / w, 0, 1) * f; const s = k > f / 2, e = s ? f - k : k; let g = e; if (f < 0.36) g = f / 2; else if (e < 0.13) g = 0.14; else if (e > 0.25 && e < 0.39) g = 0.25; k = s ? f - g : g;
    return { q: b, u: a.x0 / L + 2 * k, x: h.localToWorld(v4.set(l + k / f * w, 0, 0)).x };
  };
  /** 甘いもの：左から、ひとさじ */
  const spoonful = () => { const ps = d.pieces; if (!ps?.length) return null; const a = ps[0].userData, f = a.frac ?? 1; if (c.kind === 'shrimp' || f <= SMALL) return d.take(ps[0]); const L = (a.x1 - a.x0) / f / 2; return d.take(d.cutAt(a.x0 / L + 2 * (f < 0.36 ? f / 2 : 0.19), 0) ?? ps[0]); };
  let vm = 0; c.speed = i => { vm = i.sy > (c.vmax ?? 1700) * innerHeight / 780 ? vm + i.dt : Math.max(0, vm - i.dt * 0.4); }; // 速かった時間
  /** 食器にのっている物を、口へ */
  c.eatLoad = t => { if (!t?.has) return; const spoon = /spoon/.test(t.kind), big = !spoon && c.big; unload(t); c.big = false; if (c.soup && spoon) { if (vm > 0.05 && c.zu) { sfx('slurp'); c.emit('slurp'); } else if (vm > 0.05) { c.zu = true; sfx('slurp', { volume: 0.22 }); X.cast?.guest?.react?.('glance'); c.emit('zu'); } else sfx('sipQuiet'); } vm = 0; ate(big); if (big) c.emit('bigbite'); done(c); };
  const fork = () => [m.L, m.R].find(t => t && /fork/.test(t.kind)), knife = () => m.R && /knife/.test(m.R.kind) ? m.R : m.L && /knife/.test(m.L.kind) ? m.L : null;
  /** 刺して持つ */
  const stab = (F, q) => { m.mode = 'stab'; m.t = 0; if (F.has) { m.got = true; return; } m.q = q; m.got = false; };
  const pick = (F, q) => { m.got = true; c.big = (q.frac ?? 0) > 0.36; const got = d.pieces?.includes(q) ? d.take(q) : null; q.removeFromParent(); load(F, got ?? q); if (c.loose === q) c.loose = null; sfx('forkPick', { volume: 0.4 }); };
  const plane = new THREE.Plane(new V3(0, 1, 0), -TY - 0.012), P0 = new V3();
  E.thing('dish', d, {
    hit: r => r.intersectPlane(plane, P0) && Math.hypot(P0.x - C[0], P0.z - C[1]) < (d.r ?? 0.138) + 0.004, // 三角形が多いので、丸で見る
    reach: 1.6, drag: true, fixed: true, hand: false, pad: 0, gaze: -0.58, slop: false, flick: false, noself: () => !(m.full || m.mode === 'stab' || m.mode === 'hand' || m.mode === 'lift'),
    tap() { if (!heldKinds().some(k => k !== 'butterknife') && c.kind === 'shrimp') return handPiece(c, ate); c.emit('tap'); },
    start() {
      const h = heldKinds(), L = D.held.L, R = D.held.R, press = E.drag?.press; m = { mode: 'none', t: 0, saw: 0, stroke: 0, path: 0 }; vm = 0;
      if (h.some(k => /spoon/.test(k)) && (c.soup || /sorbet|cake|shrimp|soup/.test(c.kind))) m.mode = 'scoop'; else if (h.some(k => /fork|knife/.test(k) && k !== 'butterknife')) m.mode = c.soup ? 'odd' : 'cut'; else m.mode = h.some(k => k !== 'butterknife') ? 'odd' : c.kind === 'shrimp' ? 'hand' : 'lift';
      if (m.mode === 'lift' && press !== undefined && press < 280) { m.mode = 'none'; return false; } // さっとなぞった時は、見回しただけ
      if (m.mode !== 'lift') use(); m.L = L && D.tool(L); m.R = R && D.tool(R); [m.L, m.R].forEach(t => { if (t) t.free = true; });
      if (m.mode === 'cut') { const F = fork(); if (F && d.stage !== 1 || F?.has) { const q = F.has ? null : (c.loose?.parent ? c.loose : null) ?? nearPiece(floorPoint()) ?? (a => a && a.u === undefined ? a.q : null)(aimCut(floorPoint())); if (F.has || q) stab(F, q); } }
      if (m.mode === 'scoop') { m.S = [m.R, m.L].find(t => t && /spoon/.test(t.kind)); m.full = !!m.S.has; }
    },
    cancel() { if (m.mode === 'hand' && m.piece && !m.eaten) { c.handed = m.piece; d.add(m.piece); m.piece.position.set(0, 0.012, 0.045); } [m.L, m.R].forEach(t => { if (t) t.free = false; }); if (m.moved) d.position.set(C[0], 0.004, C[1]); m = { mode: 'none' }; },
    move(i) {
      m.t += i.dt; const on = Math.hypot(i.v.x - C[0], i.v.z - C[1]) < 0.18, step = Math.hypot(i.mx, i.my); c.speed(i);
      if (m.mode === 'scoop') {
        if (on && !i.self && !m.full) { m.path += step; if (m.path > 16) { m.full = true; vm = 0; const p = c.soup ? d.scoop(clamp(i.v.x - C[0], -0.06, 0.06), clamp(i.v.z - C[1], -0.06, 0.06), c.amount ?? 0.1) : spoonful(); if (c.soup) sfx('soupScoop'); if (p || c.soup) load(m.S, p); else m.full = false; } }
        if (!i.self) i.v.y = TY + (m.full ? 0.055 : 0.03); pose(m.S, i.v, { pitch: i.self > 0.3 ? 0.02 : m.full ? -0.12 : -0.4 }); const o = m.S === m.R ? m.L : m.R; if (o) hang(o); if (i.self > 0.72 && m.full) { m.full = false; m.path = c.vmax ? -1e9 : -30; c.eatLoad(m.S); } return;
      }
      if (m.mode === 'cut') {
        const F = fork(), N = knife();
        if (d.stage === 1) { // 骨：上へ引けば外れる。横へ勢いよくなら、裏返る
          if (F) pose(F, v2.copy(i.v).add(v3.set(-0.02, 0, 0)), {}); if (N) pose(N, v2.copy(i.v).add(v3.set(0.02, 0, 0)), {});
          if (d.bone && !m.loose && Math.abs(i.dx) > 60) { m.loose = true; d.bone.position.y += 0.005; sfx('knifeCut', { volume: 0.3 }); }
          if (Math.abs(i.dx) > 130 && Math.abs(i.dx) > Math.abs(i.dy) * 1.5 && Math.abs(i.sx) > 1000) { m.mode = 'wait'; d.flip?.(); sfx('spill', { volume: 0.4 }); c.emit('flip'); } else if (i.dy < (m.loose ? -45 : -75)) { m.mode = 'wait'; const b = d.take(); if (b) boneAside(d, b); c.emit('bones'); } return;
        }
        m.wx = m.wx === undefined ? floorPoint().x : lerp(m.wx, (i.g ?? i.v).x, 0.05); const a = aimCut(v3.set(m.wx, 0, i.v.z)), y = TY + 0.045, x = a?.x ?? i.v.x, z = clamp(i.v.z, C[1] - 0.05, C[1] + 0.06); if (N) pose(N, v3.set(x + 0.004, y, z), { pitch: -0.5, yaw: 0.16 }); if (F) pose(F, v3.set(x - (N ? 0.026 : 0), y, C[1] + (N ? 0.004 : (z - C[1]) * 0.6)), { pitch: -0.75, roll: m.L === F ? PI : 0, yaw: -0.3 });
        // のこぎりのように行ったり来たり。ひと引きだけでは切れない
        const s = Math.sign(i.my); if (s && s !== m.dir) { m.turn = (m.turn ?? 0) + Math.abs(i.my); if (m.turn > 6) { m.dir = s; m.turn = 0; m.stroke = 0; } } else m.turn = 0; const g = Math.min(Math.abs(i.my) + Math.abs(i.mx) * 0.3, Math.max(0, 40 - m.stroke)); m.stroke += g; m.saw += g * (N ? 1 : 0.8); c.sawn = m.saw / ((c.o.soft ? 50 : 82) * (c.tough ?? 1));
        m.tick = (m.tick ?? 0) + Math.abs(i.my); if (m.tick > 55) { m.tick = 0; if (Math.abs(i.vy) > 38 && N) { sfx('plateScreech', { volume: 0.7 }); c.emit('screech'); } else sfx('knifeCut', { volume: 0.4 }); }
        if (m.saw > (c.o.soft ? 50 : 82) * (c.tough ?? 1) && a?.u !== undefined) { m.mode = 'wait'; const n = d.pieces.length, p = d.cutAt?.(a.u); const nx = d.pieces[d.pieces.indexOf(p) + 1]; c.loose = p && d.pieces.length > n ? (p.frac > SMALL && nx?.frac < p.frac ? nx : p) : null; c.big = (c.loose?.frac ?? 0) > 0.36; c.cuts = (c.cuts ?? 0) + 1; c.emit('cut', a.u); D.emit('cut', a.u); [N, F].forEach(t => t?.g.dirty?.(true)); m.y0 = i.y; }
        return;
      }
      if (m.mode === 'wait') { // 切れたあと、指をはなさず、そのまま口へ持っていってもよい
        const F = fork(), N = knife(), y = TY + 0.05; if (F && !F.has) pose(F, v3.set(i.v.x - (N ? 0.026 : 0), y, i.v.z), { pitch: -0.75, roll: m.L === F ? PI : 0, yaw: -0.3 }); if (N) pose(N, v3.set(i.v.x + 0.01, y, i.v.z), { pitch: -0.5, yaw: 0.16 });
        if (F && c.loose?.parent && d.stage !== 1 && i.y - (m.y0 ?? i.y) > 0.085) stab(F, c.loose); return;
      }
      if (m.mode === 'stab') {
        const F = fork(); if (!F) return; pose(F, i.v, { pitch: i.self > 0.3 ? -0.08 : -0.6, roll: F === m.L ? PI : 0 }); if (!m.got && m.t > 0.06) pick(F, m.q);
        if (i.self > 0.72 && m.got) { c.eatLoad(F); m.got = false; m.mode = 'full'; } const N = knife(); if (N) hang(N); return;
      }
      if (m.mode === 'full') { [m.L, m.R].forEach(t => t && hang(t)); return; }
      if (m.mode === 'hand') { E.handAt('R', i.v, { curl: 0.6 }); if (!m.got) { m.got = true; m.piece = c.handed ?? d.take?.(nearPiece(i.v) ?? undefined) ?? null; c.handed = null; if (m.piece) { root.add(m.piece); peel(c, m.piece); } } if (m.piece) m.piece.position.set(i.v.x, i.v.y - TY, i.v.z); if (i.self > 0.72 && m.piece && !m.eaten) { m.eaten = true; m.piece.removeFromParent(); D.fingers = true; ate(false); done(c); m.mode = 'wait'; } return; }
      if (m.mode === 'odd') { for (const t of [m.L, m.R]) if (t) pose(t, v3.set(i.v.x + (t.side === 'L' ? -0.02 : 0.02), TY + 0.05, i.v.z), {}); return; }
      if (m.mode === 'lift') { E.handAt('R', v2.set(i.v.x, TY + 0.06, i.v.z), {}); m.path += step; if (m.path > 14) { m.moved = true; if (i.self > 0.4 || i.up || i.dy < -140) m.lifted ??= (c.emit('lift'), D.emit('lift', { kind: 'dish' }), true); d.position.set(C[0] + (i.v.x - C[0]) * 0.5, 0.05 + i.self * 0.12, C[1] + (i.v.z - C[1]) * 0.5); } }
    },
    drop() { [m.L, m.R].forEach(t => { if (t) t.free = false; }); if (m.mode === 'lift' && m.moved) { if (!m.lifted) c.emit('tap'); pos0(d, [C[0], 0.004, C[1]], 0.2); sfx('plateSet'); } if (m.mode === 'hand' && m.got && !m.eaten && m.piece) { c.handed = m.piece; d.add(m.piece); m.piece.position.set(0, 0.012, 0.045); } m = { mode: 'none' }; return true; },
  });
  /** ボタン用：次にねらう所（世界の場所）。k＝かたまりの左からの割合。もう小さく切れた物があれば、それ */
  c.spot = (k = 0.2) => { const ps = d.pieces ?? []; if (!ps.length) return null; const y = TY + 0.03; if (d.stage === 1) return { p: [C[0], y, C[1]], bone: true }; if (c.kind === 'shrimp') { ps[0].getWorldPosition(v2); return { p: [v2.x, y, v2.z], small: true }; } const small = (c.loose?.parent && (c.loose.frac ?? 0) <= SMALL ? c.loose : null) ?? ps.find(q => (q.frac ?? q.userData.frac ?? 1) <= SMALL); if (small) { small.getWorldPosition(v2); return { p: [v2.x, y, v2.z], small: true }; } const b = ps.reduce((a, q) => (q.userData.x0 ?? 0) < (a.userData.x0 ?? 0) ? q : a), a = b.userData, h = b.parent; h.updateWorldMatrix(true, false); h.localToWorld(v2.set(b.position.x - (a.x1 - a.x0) / 2 + (a.x1 - a.x0) * Math.min(0.5, k / (a.frac ?? 1)), 0, 0)); return { p: [v2.x, y, C[1]], frac: a.frac ?? 1 }; };
  // 試験用：食べる動きを1回分、直に起こす
  c.sim = async (o = {}) => { use(); if (c.soup) { d.scoop(0, 0.02, o.k ?? 0.1); await E.wait(0.4); if (o.slurp) { sfx('slurp'); c.emit('slurp'); } ate(false); } else if (c.kind === 'shrimp') { d.take?.()?.removeFromParent?.(); await E.wait(0.4); D.fingers = true; ate(false); } else { if (d.stage === 1) { if (o.flip) { d.flip?.(); c.emit('flip'); } const b = d.take(); if (b) boneAside(d, b); if (!o.flip) c.emit('bones'); await E.wait(0.4); } const u = o.u ?? -1 + 2 * Math.min(1, 1 - (d.stage === undefined ? d.left : d.stage ? d.left * 2 : d.left * 2 - 1) + (o.k ?? 0.17)); const p = d.cutAt?.(u); c.big = (p?.frac ?? 0) > 0.36; c.emit('cut', u); D.emit('cut', u); await E.wait(0.5); d.take(p)?.removeFromParent(); ate(c.big); if (c.big) c.emit('bigbite'); } done(c); await E.wait(o.sec ?? 0.8); };
}
const v2 = new V3(), v3 = new V3(), v4 = new V3();
function load(t, p) { if (!t) return; t.load = p?.isObject3D ? p : null; if (t.load) { if (t.g.carry) t.g.carry(p); else { t.g.add(p); p.position.set(0, 0.01, -0.09); p.rotation.set(0, 0, 0); } } t.has = true; }
function unload(t) { if (!t) return; t.load?.removeFromParent(); t.load?.scale.setScalar(1); t.load = null; t.has = false; }
/** えびの殻をはずして、皿のはしへ */
function peel(c, p) { const s = p.peel?.(); if (s) { const n = (c.shells = (c.shells ?? 0) + 1); c.dish.add(s); s.position.set(0.06 - n * 0.012, 0.006, -0.05 + n * 0.012); s.rotation.set(0, n, 0); sfx('breadTear', { volume: 0.4 }); c.emit('peel'); } }
const floorPoint = () => { const d = E.drag; return d?.g ?? d?.w ?? v3; };
function done(c) { if (c.left <= 0.03 && !c.empty) { c.empty = true; c.dish.mess?.(); c.emit('empty'); } }
async function handPiece(c, ate) { if (c.handing) return; c.handing = true; const p = c.handed ?? c.dish.take?.(); c.handed = null; D.fingers = true; if (p) { root.attach?.(p); peel(c, p); const a = p.position.clone(); await E.tween(0.5, k => { v2.set(0, -0.16, -0.3).applyMatrix4(cam.matrixWorld); p.position.set(lerp(a.x, v2.x, k), lerp(a.y, v2.y - TY, k), lerp(a.z, v2.z, k)); E.handAt('R', v3.set(p.position.x, p.position.y + TY, p.position.z), { curl: 0.6 }); }); p.removeFromParent(); ate(false); } c.handing = false; done(c); }

// ================================================================ グラス
/** 画面の上で、ほんとうに重なっているか */
const touching = (o, i) => { if (!o?.parent) return false; const p = E.px(o.getWorldPosition(v2).add(v3.set(0, 0.1, 0))); return p[2] < 2 && Math.abs(p[0] - i.ex) < 26 && p[1] > i.ey - 34 && p[1] < i.ey + 64; };
function glassThing(g) {
  const k = g.kind, base = () => ({ p: g.at });
  E.thing('glass:' + k, g, {
    reach: 1.7, drag: true, slop: false, lift: 0.1, mouth: [0.01, -0.21, -0.4], hold: 0.62, side: 'R', hand: { curl: 0.7, dy: 0.02, dz: 0.03 }, tap() { D.emit('touch-glass', { kind: k }); },
    cancel() { glassHold = null; g.rotation.set(0, 0, 0); pos0(g, [g.at[0], 0, g.at[1]], 0.22); },
    start() { glassHold = k; g.sip = 0; g.swirl = 0; g.upT = 0; g.clinked = false; sfx('glassSet', { volume: 0.4 }); if (D.pouring === k) D.emit('lift-glass', { kind: k }); D.emit('hold-glass', { kind: k }); },
    move(i) {
      const s = i.self; g.rotation.x = s > 0.4 && g.lv > 0 ? lerp(g.rotation.x, clamp(0.85 + E.me.pitch * 0.7, 0.3, 0.85), 0.15) : lerp(g.rotation.x, 0, 0.2); g.rotation.z = lerp(g.rotation.z, clamp(-i.vx * 0.02, -0.4, 0.4), 0.2);
      if (s > 0.72 && g.lv > 0.001) { if (!g.sip) { D.emit('drink', { kind: k, wiped: D.wiped, chewing: D.chewing, level: g.lv }); sfx('sipQuiet'); } g.sip += i.dt; g.lv = Math.max(0, g.lv - i.dt * 0.22); g.setLevel?.(g.lv); if (g.lv === 0) D.emit('drained', { kind: k }); if (g.sip > 0.9) D.wiped = true; }
      if (i.up) { g.upT += i.dt; if (g.upT > 0.35 && !g.toast) { g.toast = true; D.emit('toast', { kind: k }); } } else if (!s) g.toast = false;
      const gg = D.gglass[k]; if (gg && !g.clinked) { const a = gg.getWorldPosition(v2), b = v3.copy(i.v); if (Math.hypot(a.x - b.x, a.z - b.z) < 0.085 && Math.abs(a.y - b.y) < 0.2) { g.clinked = true; sfx('glassClink'); D.emit('clink', { kind: k }); } }
      if (i.rx >= 5 && !g.swirl) { g.swirl = 1; D.emit('swirl', { kind: k }); }
    },
    drop(i) { glassHold = null; g.rotation.set(0, 0, 0); g.swirl = 0; if ((i.real ? touching(D.gglass[k], i) || touching(E.get('guestglass')?.o, i) : i.over === 'guestglass') && !g.clinked) { sfx('glassClink'); D.emit('clink', { kind: k }); } if (i.up && !g.toast) D.emit('toast', { kind: k }); if (i.self && !g.sip && g.lv > 0) { D.emit('drink', { kind: k, wiped: D.wiped, chewing: D.chewing, level: g.lv }); g.lv = Math.max(0, g.lv - 0.1); g.setLevel?.(g.lv); sfx('sipQuiet'); } g.toast = false; if (i.fast && g.lv > 0.15 && !i.self) D.emit('spill', { kind: k, at: i.p }); E.bg(E.wait(0.2).then(() => sfx('glassSet', { volume: 0.4 }))); void base; pos0(g, [g.at[0], 0, g.at[1]], 0.22); return true; },
  });
}

// ================================================================ パン
function breadThing() {
  const tear = () => { if (!D.bread || D.piece?.parent) return; const p = D.bread.tear?.(); sfx('breadTear'); if (!p) { D.emit('bread-end'); D.bread.visible = false; E.get('bread')?.remove(); return; } D.piece = p; root.add(p); p.position.set(BREAD[0] + 0.06, 0.02, BREAD[1] + 0.035); p.butter = false; pieceThing(p); D.emit('bread-tear'); };
  E.thing('bread', D.bread, { reach: 1.7, drag: true, side: 'L', gaze: -0.42, hand: { curl: 0.5, dy: -0.055, dz: 0.03 }, tap: tear, swipe: tear, cancel(o) { D.bit = false; if (D.bread) E.home(D.bread, o.home); }, start() { D.torn = false; D.bitT = 0; },
    move(i) { if (!D.torn && !i.raw && !D.piece?.parent && (i.rx >= 1 || i.ry >= 2)) { D.torn = true; tear(); } if (i.self > 0.85 && !D.torn) { D.bitT += i.dt; if (D.bitT > 0.5 && !D.bit) { D.bit = true; D.bread.bite?.(); sfx('chew'); D.eat(3); D.emit('bread-bite'); } } if (i.self < 0.3) { D.bit = false; D.bitT = 0; } },
    drop(i) { if (i.self && !i.real && !D.bit && !D.torn) { D.bread.bite?.(); D.eat(3); D.emit('bread-bite'); } D.bit = false; } });
  E.thing('butter', D.butter, { reach: 1.7, tap() { const t = D.tool('butterknife'); if (t && !t.buttered) { t.buttered = true; D.butter.take?.(); sfx('butterSpread', { volume: 0.5 }); t.g.dirty?.(true, 0xffe07a); } } });
}
function pieceThing(p) {
  const eat = () => { E.get('piece')?.remove(); p.removeFromParent(); D.piece = null; D.eat(1.2); D.emit('bread-eat', { butter: p.butter }); };
  E.thing('piece', p, { reach: 1.7, drag: true, side: 'L', first: 26, pad: 0.012, gaze: -0.42, hand: { curl: 0.55, dy: -0.045, dz: 0.03 }, tap() { const t = D.tool('butterknife'); if (t?.buttered && !p.butter) { p.butter = true; t.buttered = false; D.bread?.butter?.(p); sfx('butterSpread'); D.emit('butter-piece'); } }, move(i) { if (D.butter && !p.butter && !i.self && Math.hypot(i.v.x - D.butter.getWorldPosition(v2).x, i.v.z - v2.z) < 0.05) { p.butter = true; D.butter.take?.(); D.bread?.butter?.(p); sfx('butterSpread'); D.emit('butter-piece'); } if (!i.self && course && Math.hypot(i.v.x - C[0], i.v.z - C[1]) < 0.1 && !p.dip) { p.dip = true; D.emit('dip', { soup: course.soup }); } }, drop(i) { if (i.self) { eat(); return true; } } });
}

// ================================================================ ナプキンをさわる
function napkinThing() {
  const n = D.napkin, LOOK = { fan: 'fan', lapflat: 'lap', lap: 'half', lapwrong: 'half', table: 'loose', neat: 'neat', hand: 'crumple', seat: 'seat', floor: 'crumple' }; let lap = 0;
  /** もとの所へ、もとの形で */
  const same = () => { n.g.set?.(LOOK[n.state] ?? 'crumple', 0.15); if (n.at) { n.g.position.copy(n.at[0]); n.g.rotation.set(0, n.at[1], 0); } };
  E.thing('napkin', n.g, {
    reach: 1.9, drag: true, side: 'L', hand: { curl: 0.55 }, mouth: [0, -0.34, -0.3],
    tap(i) { if (/^lap/.test(n.state)) return D.wipe(); if ((n.state === 'table' || n.state === 'neat') && i?.x === undefined) return D.setNapkin(n.state === 'neat' ? 'table' : 'neat'); /* 指では、こすった時だけ */ if (n.state === 'fan') { D.emit('touch-napkin'); } },
    swipe(d) { if (/^lap/.test(n.state)) { if (d === 'up') return D.setNapkin('lap'); if (d === 'down') return D.setNapkin('lapwrong'); return D.wipe(); } if (n.state === 'table' || n.state === 'neat') return D.setNapkin(n.state === 'neat' ? 'table' : 'neat'); },
    start() { lap = 0; n.from = n.state; n.at = [n.g.position.clone(), n.g.rotation.y]; n.g.set?.('crumple', 0.15); sfx('cloth', { volume: 0.5 }); },
    cancel() { same(); },
    move(i) { if (i.self > 0.8) lap += i.dt; },
    async drop(i) {
      const was = n.from; if (/^lap/.test(was) && i.real && E.me.mode === 'sit') { if (i.self || lap > 0.15) { same(); E.bg(D.wipe()); return true; } if (i.p[2] > -5.56 || i.len < 190 && i.time < 0.6) { same(); if (Math.abs(i.dy) > 26) await D.setNapkin(i.dy < 0 ? 'lap' : 'lapwrong'); return true; } } // ひざの上：上へなでる＝折る、口へ＝ふく
      if (i.self) { if (E.me.mode === 'sit' && !D.standing) { await D.setNapkin(/^lap/.test(was) ? was : 'lapflat', 0.3); if (!/^lap/.test(was)) E.bg(E.turn(E.me.base, -1.0, 0.6)); } else await D.setNapkin('hand', 0.1); return true; }
      if (i.over === 'chair' || i.over === 'chairMe') { await D.setNapkin('seat'); return true; }
      if (i.over?.startsWith?.('floor') || i.out && Math.abs(i.p[0]) > 0.75) { await D.setNapkin('floor'); return true; }
      if (i.p[2] < -5.45 && Math.abs(i.p[0]) < 0.7) { await D.setNapkin('table'); return true; }
      if (/^lap/.test(was)) { await D.setNapkin(was, 0.2); return true; } if (D.standing || E.me.mode !== 'sit') { await D.setNapkin('hand', 0.1); return true; } n.g.set?.(was === 'fan' ? 'fan' : was, 0.2);
    },
  });
}

// ================================================================ 毎フレーム
const hangP = { L: new V3(-0.105, -0.245, -0.4), R: new V3(0.105, -0.245, -0.4) };
/** 手に持ったまま、下で待つ */
function hang(t) { v2.copy(hangP[t.side]).applyMatrix4(cam.matrixWorld); pose(t, v2, { pitch: -0.05 + E.me.pitch * 0.35, yaw: t.side === 'L' ? -0.5 : 0.5, len: 0 }); }
const frame = E.guard(dt => each(dt));
function each(dt) {
  if (!root || E.busy) return; if (chew > 0 && !E.hold) chew -= dt;
  for (const t of tools) if (t.where === 'held' && !(t.free && E.drag)) { t.free = false; hang(t); }
  const n = D.napkin; if (n.g) { if (E.wiping) { v2.set(0.02, -0.23, -0.34).applyMatrix4(cam.matrixWorld); n.lapP ??= n.g.position.clone(); n.g.position.set(v2.x, v2.y - TY, v2.z); E.handAt('R', v2, { curl: 0.6 }); } else if (n.lapP) { n.g.position.copy(n.lapP); n.lapP = null; } if (n.state === 'hand' && E.drag?.t.id !== 'napkin') { v2.set(-0.16, -0.27, -0.42).applyMatrix4(cam.matrixWorld); n.g.position.set(v2.x, v2.y - TY, v2.z); E.handAt('L', v2, { curl: 0.7 }); } }
}
