// ONSEN ステージ（英語）：9つの場面。マナーの出典は docs/manners-onsen.md
import { THREE, G, part, group } from './toon.js';
import { cam, view, cut, glide, move, tween, wait, ease, shake, hands, pose, onFrame, hemi } from './core.js';
import { audio } from './audio.js';
import { free, say as speak, hush, flash } from './ui.js';
import { O, C, HOME, WY, soak, SPOTS, BLAST, build, reset, wear, redden, seatBath, seatRest, seatDress, spout, splash, pour, wet, label, bucket, hop, homeCam, puff, scold, lights, only, jump, debris, run } from './set-onsen.js';

// ふきだしが画面の右はしでつぶれないように、幅を先に決める（reset でもどす）
const bub = document.querySelector('#bubble'), say = (...a) => { bub.style.width = 'max-content'; return speak(...a); };
const { R } = hands, V3 = THREE.Vector3, PI = Math.PI, SIT = { lk: -1.5, rk: -1.5 }, UP = { lx: -2.8, rx: -2.8, le: 0, re: 0 }, PRAY = { lx: -1.1, rx: -1.1, le: -1.4, re: -1.4, lz: 0.35, rz: -0.35 };
let at = 'dress', card, phone, banana, cup, crown, puffy, foam, shaker, stack, puddle, lap = null;
const men = () => O.wash.men, bathers = () => [O.g1, O.g2, ...O.mk], resters = () => [O.r1, O.r2, O.rm, O.okami], drop = o => o.removeFromParent();

function props() {
  card = group(null); label(card, '2.5', 0.24, 0.17, { p: [0, 0.1, 0.012] }); part(card, G.box(0.25, 0.18, 0.012), 0xffffff, { p: [0, 0.1, 0] }); part(card, G.cyl(0.01, 0.01, 0.2, 8), 0xa8683a, { p: [0, -0.06, 0] });
  O.cards = ['3.0', '1.5'].map(s => { const c = group(null); label(c, s, 0.34, 0.24, { p: [0, 0.16, 0.014] }); part(c, G.box(0.36, 0.26, 0.016), 0xffffff, { p: [0, 0.16, 0] }); return c; });
  phone = group(null); part(phone, G.round(0.13, 0.25, 0.022, 0.025), 0x22242c); part(phone, G.box(0.11, 0.21, 0.004), 0xbfe9ff, { p: [0, 0, 0.013], flat: true, line: 0 }); part(phone, G.sphere(0.014, 10), 0x5fb0ff, { p: [0.035, 0.09, -0.014], line: 0.5 });
  banana = group(null); part(banana, G.torus(0.16, 0.042, 2.2, 14), 0xffd93a, { p: [0, 0.02, 0], r: [0, 0, 0.5] }); part(banana, G.sphere(0.03, 8), 0x5b3a20, { p: [0.14, 0.1, 0] });
  cup = group(null); part(cup, G.cyl(0.05, 0.04, 0.15, 16), 0xbfe9f5);
  crown = group(null); bucket(crown, [0, 0.14, 0], { r: [PI, 0, 0] }); for (let i = 0; i < 6; i++) part(crown, G.sphere(0.05, 10), 0xff9a1f, { p: [Math.cos(i * 1.05) * 0.19, 0.0, Math.sin(i * 1.05) * 0.19] }); crown.scale.setScalar(1.15);
  // 湯を吸ってふくらむ、大きいタオル
  puffy = group(O.fit.towel.body, [0, 0.3, 0]); part(puffy, G.sphere(1, 26), 0xffffff, { line: 1.5 }); for (const y of [0.42, 0.24]) part(puffy, G.torus(Math.sqrt(1 - y * y) - 0.006, 0.035), 0x3f86c4, { p: [0, y, 0], r: [PI / 2, 0, 0], line: 0 }); for (let i = 0; i < 7; i++) part(puffy, G.cap(0.012, 0.5, 6), 0xd3dce2, { p: [Math.sin(i * 0.5 - 1.5) * 0.98, -0.3, Math.cos(i * 0.5 - 1.5) * 0.94], line: 0 });
  // 風呂いっぱいのあわ
  foam = group(O.bath.g); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26); part(foam, G.sphere(0.34 + (i * 7 % 5) * 0.06, 12), 0xffffff, { p: [Math.cos(a) * q * 2.5, WY + (i % 3) * 0.05, -0.5 + Math.sin(a) * q * 1.8], s: [1.1, 0.85, 1] }); }
  shaker = group(null); part(shaker, G.cyl(0.07, 0.085, 0.22, 12), 0xffffff); part(shaker, G.dome(0.07, 12), 0xc9ccd6, { p: [0, 0.11, 0] });
  puddle = part(O.dress.g, G.cyl(1, 1, 0.01, 30), 0xa9dcec, { p: [0, 0.008, 0], line: 0.6 });
  // 頭の上に、つみ重なる物（タオル、桶、子ざる）
  stack = group(O.fit.towel.head, [0, 0.3, 0]); O.st = [group(stack), group(stack, [0, 0.08, 0])]; part(O.st[0], G.round(0.36, 0.25, 0.08, 0.04), 0xffffff, { p: [0, 0.03, 0], r: [-PI / 2, 0, 0] }); part(O.st[0], G.box(0.05, 0.085, 0.255), 0x3f86c4, { p: [0.1, 0.03, 0], line: 0.2 }); bucket(O.st[1], [0, 0, 0]).scale.setScalar(1.1);
}

// ---------------------------------------------------------------- 動きの部品
const selfAt = (p, ry = 0, m = 'calm') => { const d = C.self; d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(0, ry, 0); d.root.scale.setScalar(1); d.mood = m; d.rest(); d.set({ lk: 0, rk: 0, bow: 0, tilt: 0, lean: 0 }, true); d.look = view.pos; return d; };
const inBath = (x = 0, z = -0.35, m = 'calm') => { const d = selfAt([x, soak(), z], 0, m); O.fit.towel.headTowel.visible = true; return d; };
/** 場面のとちゅうで、別の場所を見せる（次の場面では自動でもどる） */
const into = (k, p, l) => { only(k); at = k; flash('#1a1410', 1); if (k === 'bath') seatBath(); cut(p, l); };
/** 人形を to へ動かす。h は山の高さ */
const go = (d, to, sec, h = 0, e = ease.lin) => { const a = d.root.position.clone(), b = new V3(...to); return tween(sec, k => { d.root.position.lerpVectors(a, b, k); d.root.position.y += Math.sin(k * PI) * h; }, e); };
const stopLap = () => { lap?.(); lap = null; };
const FRONT = [[0, 1.2, 2.35], [0, 0.78, -0.5]]; // 湯につかった自分を、正面から
const pileBuckets = (from, k = 1) => { const w = O.wash; w.pile.visible = false; audio.play('crash'); for (let i = 0; i < 4; i++) audio.play(i % 2 ? 'chopsticks' : 'cup', { delay: i * 0.1 }); w.fly.forEach((b, i) => { b.visible = true; b.rotation.set(0, 0, 0); b.position.set(from[0] + (i % 3 - 1) * 0.35, 0.3 + (i / 3 | 0) * 0.3, from[2]); jump(b, [from[0] - 0.7 + (i * 1.7 % 3.2) * k, 0.02, from[2] + 0.4 + (i % 4) * 0.4], 0.7 + (i % 3) * 0.1, 1.1 + (i % 4) * 0.4, [PI * 2, i, PI * 2]).catch(() => {}); }); };
function tidy() {
  stopLap(); for (const o of [card, phone, banana, cup, crown, shaker, ...O.cards]) drop(o); puffy.visible = foam.visible = stack.visible = puddle.visible = false; O.suds.forEach(s => { s.visible = false; }); O.wash.held.visible = false; O.fit.towel.headTowel.visible = false; redden(O.fit.towel, 0);
  O.bath.g.add(O.mk[2].root); O.bath.snowman.visible = O.dress.cart.visible = O.dress.heap.visible = O.wash.pile.visible = true; O.bath.pileSnow.visible = false; O.wash.fly.forEach(b => { b.visible = false; }); hemi.color.set(0xffffff); view.roll = 0;
}

const ONSEN = [
  // 0 ---------------------------------------------------------------- 大きいタオルと、小さいタオル
  { id: 'towels', min: 2, place: 'dress', h: 'Big towel or small towel', q: 'Big towel, small towel.\nWhich goes to the bath?',
    async setup() { await homeCam('dress', 0.25); say(O.okami, 'Here are your two towels!'); await wait(0.5); },
    opts: [
      { t: 'Only the small one', ok: 1, async act() {
        const D = O.dress.doors.right; O.okami.root.visible = false; await move(D, { r: [0, -2, 0] }, 0.15, ease.out); audio.play('whoosh'); debris([0.95, 1.5, -2.1], 6, 3, [0xf0662b, 0x35507a, 0xffffff], 0.8); await wait(0.25); move(D, { r: [0, 0, 0] }, 0.12, ease.in).catch(() => {}); audio.play('step');
        flash('#fff', 0.9); wear('towel'); const d = selfAt([0.12, 0, -0.5], 0, 'happy'), o = O.okami; d.set({ rx: -2.6, rz: 0.5, re: -0.4, lx: 0.3, lz: -0.75, le: -1.6 }, true); o.root.visible = true; o.root.position.set(-0.62, 0, -1.15); o.root.rotation.y = 0.3; O.dress.cart.visible = false; o.mood = 'happy'; o.look = d.head; cut([0, 1.35, 2.0], [0, 1.0, -0.6]); audio.play('twinkle'); audio.play('clap', { delay: 0.2 }); audio.play('clap', { delay: 0.4 }); o.set({ lx: -1.2, rx: -1.2, le: -1.1, re: -1.1 }); await wait(0.95);
      } },
      { t: 'The big one. It covers more', ng: { cause: 'Wore the big towel in. It drank half the bath', name: 'THE SPONGE', teach: 'The big towel stays dry.\nTake only the small one', note: 'The big one waits at your locker, for the end', pt: 32, spot: 'fence' }, async act() {
        wear('towel'); into('bath', [0, 1.35, 3.1], [0, 0.75, -0.6]); const d = selfAt([0, soak() + 0.05, -0.45], 0, 'happy'), w = O.bath.water; bathers().forEach(x => { x.look = d.head; }); puffy.visible = true; puffy.scale.setScalar(0.3); d.set({ lx: -0.3, rx: -0.3, lz: -1.3, rz: 1.3 }); await wait(0.3); audio.play('gulp', { count: 6 }); wet.bubble(12); audio.play('launch', { volume: 0.4 });
        await tween(1.5, k => { const q = 0.36 + k * 0.86; puffy.scale.set(q, q * 0.92, q); puffy.position.y = 0.55 - q * 0.9; d.root.position.y = soak() + 0.05 + k * 0.62; d.set({ lz: -1.3 - k * 0.6, rz: 1.3 + k * 0.6 }); w.position.y = WY - 0.02 - k * 0.09; if (k > 0.45) { d.mood = 'shock'; bathers().forEach(x => { x.mood = 'shock'; }); } shake(k * 0.25); });
        audio.play('boing'); await wait(0.25); C.pic(0.42); splash([0, 0.5, 0.3], 14, 1); await wait(0.4); d.root.visible = false; w.position.y = WY - 0.02;
      } },
      { t: 'Neither. I have a duck ring', ng: { cause: 'Dressed for a water park at a mountain hot spring', name: 'POOL PARTY', teach: 'No swimsuits in most baths.\nJust you and a small towel', note: 'Some places do allow swimsuits. Check first', pt: 32, spot: 'locker' }, async act() {
        flash('#1a1410', 1); wear('swim'); const d = selfAt([-1.9, 0, -0.35], 0.9, 'happy'); d.look = null; cut([0, 1.35, 2.7], [0, 0.85, -0.5]); O.okami.look = d.head; O.dress.cart.visible = false; let t = 0; const off = onFrame(dt => { t += dt; const a = Math.sin(t * 13); d.set({ lk: a * 0.9, rk: -a * 0.9, lz: -1.2, rz: 1.2, lx: a * 0.3, rx: -a * 0.3, lean: a * 0.14 }); d.duck.rotation.z = -a * 0.12; });
        for (let i = 0; i < 6; i++) { audio.play('clap', { delay: i * 0.2, volume: 0.8 }); audio.play('boing', { delay: i * 0.2 + 0.05, volume: 0.35 }); } try { await go(d, [0, 0, -0.35], 1.2); } finally { off(); }
        d.root.rotation.y = 0; d.look = view.pos; d.set({ lk: 0, rk: 0, lean: 0, lz: -0.9, rz: 0.9, lx: -2.5, rx: -2.5 }); O.okami.mood = 'shock'; audio.play('gag', { volume: 0.5 }); await tween(0.35, k => { d.duck.scale.setScalar(1 + k * 0.35); }, ease.back); await wait(0.15); C.pic(0.4); await wait(0.4); d.duck.scale.setScalar(1); d.root.visible = false;
      } },
    ], late: { cause: 'Hugged two towels until closing time', name: 'TOWEL RACK', teach: 'The big towel stays dry.\nTake only the small one', pt: 22, spot: 'cart' } },

  // 1 ---------------------------------------------------------------- 入る前に、どこまで洗う？
  { id: 'first', min: 5, place: 'wash', h: 'How clean before you get in', q: 'Before you get in,\nhow clean is clean?',
    async setup() { await glide([0.12, 1.5, 2.5], [0.25, 0.85, -3], 0.3); men()[0].mood = 'happy'; say(men()[1], 'Scrub, scrub, scrub...'); },
    opts: [
      { t: 'Soap everywhere, then rinse', ok: 1, async act() {
        flash('#1a1410', 1); const d = selfAt([0, -0.32, -0.12], 0, 'happy'); d.set(SIT, true); cut([0, 1.35, 2.9], [0, 0.95, 0]); let n = 0; const off = onFrame(() => { n += 0.5; d.set({ lx: -1.6 + Math.sin(n) * 0.6, rx: -1.6 - Math.sin(n) * 0.6, le: -1.5, re: -1.5, lz: 0.2, rz: -0.2 }); });
        try { for (let i = 0; i < 3; i++) { wet.bubble(4); audio.play('bag', { volume: 0.5 }); O.suds[i].visible = true; O.suds[i].scale.setScalar(0.3); await move(O.suds[i], { s: 1 }, 0.25, ease.back); } } finally { off(); } d.rest(); await wait(0.3);
      } },
      { t: 'I showered today. Quick splash', ng: { cause: 'Said "I showered today" and rinsed two toes', name: 'TWO TOES', teach: 'Wash again, right here.\nEveryone shares this water', note: 'Even if you just had a shower', pt: 32, spot: 'buckets' }, async act() {
        flash('#1a1410', 1); const d = selfAt([0, 0, 0.35], 0, 'happy'), h = O.wash.held; cut([0.25, 0.55, 1.7], [0.05, 0.27, 0.4]); h.visible = true; h.position.set(0.3, 0.62, 0.62); h.rotation.set(0, 0, 0.3); d.set({ rk: -0.35 }); await tween(0.3, k => { h.rotation.z = 0.3 + k * 0.75; });
        for (let i = 0; i < 2; i++) { wet.drip(); const m = O.drops[i]; m.visible = true; m.scale.setScalar(0.8); await tween(0.26, k => { m.position.set(0.16, 0.6 - k * 0.5, 0.62); }, ease.in); m.visible = false; await wait(0.08); } h.visible = false; d.set({ rk: 0 });
        await glide([0, 1.35, 2.9], [0, 0.95, 0.1], 0.35); d.set({ lz: -0.8, rz: 0.8, le: -1.7, re: -1.7 }); audio.play('correct', { volume: 0.4 }); puff([0, 1.5, 0.2], 6, 1.1); audio.play('fart', { size: 0.5 }); men().forEach((m, i) => { m.mood = 'shock'; m.set({ tilt: i ? -0.5 : 0.5, lx: -1.9, rx: -1.9, le: -1.8, re: -1.8 }); move(m.root, { p: [i ? 1.2 : -1.2, 0.24, 0] }, 0.25).catch(() => {}); }); await wait(0.6); C.pic(0.42); await wait(0.35); d.root.visible = false; men().forEach((m, i) => { m.root.position.x = i ? 0.95 : -0.95; });
      } },
      { t: 'Get in and wash in there', ng: { cause: 'Turned a mountain hot spring into a bubble bath', name: 'BUBBLE BATH', teach: 'The bath is for soaking.\nSoap never goes in', pt: 38, spot: 'snorkel' }, async act() {
        into('bath', [0, 1.5, 3.4], [0, 0.7, -0.7]); const d = inBath(0, -0.4, 'happy'); foam.visible = true; let n = 0; const off = onFrame(() => { n += 0.5; d.set({ lx: -2.5 + Math.sin(n) * 0.35, rx: -2.5 - Math.sin(n) * 0.35, le: -0.9, re: -0.9 }); }); wet.bubble(14); audio.play('bag');
        try { await tween(1.5, k => { foam.scale.set(0.12 + k * 0.92, 0.1 + k * 0.72, 0.12 + k * 0.92); foam.position.y = 0; if (k > 0.5) bathers().forEach(x => { x.mood = 'shock'; x.look = d.head; }); }); } finally { off(); } audio.play('boing'); O.g1.set({ tilt: 0.3 }); await wait(0.3); C.pic(0.45); await wait(0.45); d.root.visible = false;
      } },
      { t: 'Clean enough. CANNONBALL!', ng: { cause: 'Cannonballed into a 1,200-year-old bath', name: 'THE CANNONBALL', teach: 'Wash first, soap and all.\nThen step in, slowly', pt: 44, spot: 'fence' }, async act() {
        into('bath', [0, 1.65, 4.0], [0, 1.0, -0.8]); const d = selfAt([-3.4, 0.35, -0.2], PI / 2, 'happy'), stop = run(d); d.look = null; try { await go(d, [-2.5, 0.35, -0.3], 0.3); } finally { stop(); } audio.play('boing'); audio.play('whoosh'); d.set({ lk: -1.9, rk: -1.9, bow: 0.7, lx: -1.5, rx: -1.5 }); d.root.rotation.y = 0.3; bathers().forEach(x => { x.look = d.head; });
        const p = d.root.position.clone(); await tween(0.75, k => { d.root.position.set(p.x * (1 - k), p.y + Math.sin(k * PI) * 2.2 + (-0.6 - p.y) * k, p.z - 0.3 * k); d.root.rotation.z = -k * PI * 2; }, ease.lin);
        audio.play('crash'); audio.play('launch'); splash([0, WY, -0.4], 34, 3.2); shake(1.6); flash('#fff', 0.6); d.root.visible = false; O.bath.water.position.y = 0.05; const B = bathers(), T = [[-1.75, 0.75, -2.4], [1.75, 0.95, -2.7], [-0.6, 1.85, -3.7], [0.5, 1.85, -3.7], [0, 0.9, 0.2]];
        B.forEach(x => { x.mood = 'shock'; x.look = view.pos; x.set({ ...UP, lz: -0.6, rz: 0.6 }); }); wet.spray(0.9); await Promise.all(B.map((x, i) => { const a = x.root.position.clone(), s = x.o.scale ?? 1, b = [T[i][0], T[i][1] - 0.66 * s, T[i][2]]; return tween(1.0, k => { x.root.position.set(a.x + (b[0] - a.x) * k, a.y + (b[1] - a.y) * k + Math.sin(k * PI) * (1.6 + i * 0.25), a.z + (b[2] - a.z) * k); x.root.rotation.z = k * PI * 2 * (i % 2 ? 1 : -1); }, ease.lin); }));
        audio.play('step'); shake(0.6); d.root.visible = true; d.root.position.set(0, -0.5, -0.4); d.root.rotation.set(0, 0, 0); d.set({ ...SIT, bow: 0, ...UP }, true); d.mood = 'happy'; d.look = view.pos; O.mk[2].root.position.set(0, 1.0, -0.4); O.mk[2].set(SIT); await wait(0.25); C.pic(0.42); await wait(0.55); d.root.visible = O.mk[2].root.visible = false;
      } },
    ], late: { cause: 'Stared at the bath until it got cold', name: 'WINDOW SHOPPER', teach: 'Wash first, soap and all.\nThen enjoy the bath', pt: 22 },
    clean() { men().forEach((m, i) => { m.root.position.set(i ? 0.95 : -0.95, 0.24, 0); m.rest(); m.set({ tilt: 0 }); }); } },

  // 2 ---------------------------------------------------------------- あわを流す（ミニゲーム）
  { id: 'rinse', min: 9, place: 'wash', h: 'Rinse without a splash', kind: 'mini', bgm: 'cancan',
    tests: { ok: c => { if (O.ready && Math.abs(O.bx) < 0.2) c.big.click(); return O.hits >= 3; }, neighbor: c => O.ready && O.bx < -0.85 && (c.big.click(), 1), late: () => false },
    async setup() { flash('#1a1410', 1); const d = selfAt([0, -0.32, -0.12], 0, 'sleepy'); d.look = null; d.set(SIT, true); O.suds.forEach(s => { s.visible = true; s.scale.setScalar(1); }); men().forEach(m => { m.foam.visible = true; m.mood = 'happy'; m.look = null; }); O.wash.held.visible = true; O.wash.held.position.set(0, 2.05, 0); O.hits = 0; O.ready = false; cut([0, 1.4, 3.3], [0, 1.0, 0]); await glide([0, 1.4, 3.0], [0, 1.05, 0], 0.3); },
    async play() {
      const h = O.wash.held, d = C.self, sp = [2.1, 2.9, 3.8]; let t = Math.random() * 6, busy = 0;
      const r = await free('Rinse YOURSELF.\nNot the neighbors!', '<button class="big">POUR!</button>', 14, (el, end) => {
        const off = onFrame(dt => { O.ready = !busy; if (busy) return; t += dt * sp[Math.min(2, O.hits)]; O.bx = Math.sin(t) * 1.02; h.position.set(O.bx, 2.05 + Math.abs(Math.cos(t)) * 0.06, 0); h.rotation.set(0, 0, Math.cos(t) * -0.25); d.look = h; });
        el.onclick = () => { if (busy || O.hits >= 3) return; busy = 1; O.ready = false; (async () => {
          const x = O.bx, a = Math.abs(x); await tween(0.1, k => { h.rotation.set(0, 0, k * 2.6); }); pour([x, 1.95, 0.05], 14); await wait(0.22); splash([x, a < 0.62 ? 1.0 : 1.2, 0.1], 8, 0.6); shake(0.35);
          if (a < 0.36) { const s = O.suds[2 - O.hits]; O.hits++; move(s, { s: 0.01 }, 0.15).then(() => { s.visible = false; }, () => {}); audio.play('correct', { volume: 0.35 }); d.mood = O.hits > 2 ? 'happy' : 'calm'; if (O.hits >= 3) { await wait(0.15); return end('ok'); } }
          else if (a > 0.6) return end(x < 0 ? 0 : 1); else { d.mood = 'glare'; audio.play('awkward', { volume: 0.4 }); }
          await tween(0.12, k => { h.rotation.z = 2.6 * (1 - k); }); busy = 0;
        })().catch(() => {}); };
        return off;
      });
      h.visible = false;
      if (r === 'ok') { d.look = view.pos; d.set({ ...SIT, ...UP, lz: -0.4, rz: 0.4 }); audio.play('twinkle'); men().forEach(m => { m.mood = 'happy'; m.look = d.head; }); await wait(0.45); return { ok: 1 }; }
      if (r === 'timeout') return { ng: { cause: 'Never rinsed. Left as a big fluffy sheep', name: 'THE SHEEP', teach: 'Rinse off ALL the soap\nbefore you get in', note: 'Then rinse your stool for the next person', pt: 30, spot: 'sauna' }, async act() { d.mood = 'sad'; d.look = view.pos; men().forEach(m => { m.look = d.head; m.mood = 'shock'; }); say(d, 'Baa...'); await wait(1.0); d.root.visible = false; } };
      return { ng: { cause: 'Poured a cold bucket on the grandpa next door', name: 'WRONG TARGET', teach: 'Stay seated and pour slowly.\nMind the people beside you', note: 'Standing up makes it splash even more', pt: 34, spot: r ? 'barrel' : 'buckets' }, async act() {
        const m = men()[r], x = m.root.position.x; m.foam.visible = false; m.mood = 'shock'; m.look = null; m.set({ ...UP, lz: -0.7, rz: 0.7 }); audio.play('boing'); await glide([x * 0.55, 1.35, 2.2], [x * 0.85, 1.05, 0], 0.3); for (let i = 0; i < 8; i++) { m.root.position.x = x + (i % 2 ? 0.03 : -0.03); audio.play('chopsticks', { volume: 0.7 }); await wait(0.06); } m.root.position.x = x; m.rest(); m.look = d.head; d.look = m.head; d.mood = 'shock'; m.mood = 'glare'; await wait(0.4); C.pic(0.42); await wait(0.3); d.root.visible = false;
      } };
    }, clean() { men().forEach(m => { m.rest(); m.foam.visible = true; }); } },

  // 3 ---------------------------------------------------------------- 湯の中では、タオルは頭の上（ミニゲーム）
  { id: 'head', min: 14, place: 'bath', light: 'dusk', h: 'Where the small towel goes', kind: 'mini', bgm: 'cancan',
    tests: { ok: c => { const m = c.mem, q = O.tilt + O.tv * 0.35; if (Math.abs(q) > 0.07 && c.t - (m.l ?? 0) > 0.13) { m.l = c.t; c.all('.opts .big')[q > 0 ? 0 : 1].dispatchEvent(c.ev('pointerdown')); } return false; }, drop: () => false, late: c => { const m = c.mem, q = O.tilt + O.tv * 0.35; if (c.t < 5.6 && Math.abs(q) > 0.07 && c.t - (m.l ?? 0) > 0.13) { m.l = c.t; c.all('.opts .big')[q > 0 ? 0 : 1].dispatchEvent(c.ev('pointerdown')); } return false; } },
    async setup() { const d = inBath(0, -0.35, 'happy'); d.headTowel.visible = false; stack.visible = true; stack.rotation.z = 0; stack.position.set(0, 0.3, 0); O.st[1].visible = false; O.mk[2].root.visible = false; O.tilt = 0; await hop([0, 1.25, 2.3], [0, 0.95, -0.4]); say(O.g1, 'Towel on your head, friend!'); await wait(0.7); },
    async play() {
      const d = C.self, mk = O.mk[2]; let lv = 0, t = 0, out = 0; O.tilt = (Math.random() < 0.5 ? 1 : -1) * 0.05; O.tv = 0; // tilt>0 は、画面の左へたおれる
      const r = await free('Keep the towel\nout of the water!', '<div class="pair"><button class="big">PUSH &gt;</button><button class="big">&lt; PUSH</button></div>', 0, (el, end) => {
        const hit = s => e => { e.preventDefault(); if (out) return; O.tv -= s * 0.95; audio.play('tap', { volume: 0.5 }); d.set(s > 0 ? { rx: -2.7, rz: 0.1 } : { lx: -2.7, lz: -0.1 }); clearTimeout(O.armT); O.armT = setTimeout(() => d.rest(), 160); }, [a, b] = el.querySelectorAll('.big'); a.onpointerdown = hit(1); b.onpointerdown = hit(-1);
        return onFrame(dt => {
          if (out) return; t += dt; O.tv += (O.tilt * [2.6, 3.1, 3.6][lv] + Math.sin(t * 2.3) * 0.35) * dt; O.tilt += O.tv * dt; stack.rotation.z = O.tilt; stack.position.x = -O.tilt * 0.12; d.mood = Math.abs(O.tilt) > 0.35 ? 'shock' : 'calm'; d.set({ tilt: O.tilt * -0.25 });
          if (lv === 0 && t > 2.4) { lv = 1; O.st[1].visible = true; audio.play('cup'); shake(0.3); say(O.g2, 'Hold this, please.'); }
          if (lv === 1 && t > 5.0) { lv = 2; stack.add(mk.root); mk.root.visible = true; mk.root.position.set(0, 0.0, 0.02); mk.root.rotation.set(0, 0, 0); mk.set({ ...SIT, ...UP, lz: -0.5, rz: 0.5 }, true); mk.mood = 'happy'; mk.look = view.pos; audio.play('boing'); shake(0.4); say(mk, 'Ook!'); }
          if (Math.abs(O.tilt) > 0.78) { out = 1; end('drop'); } else if (t > 7.8) { out = 1; end('ok'); }
        });
      });
      hush(); d.set({ tilt: 0 });
      if (r === 'ok') { d.mood = 'happy'; await tween(0.2, k => { stack.rotation.z = O.tilt * (1 - k); }); d.set({ lx: -1.3, rx: -1.3, le: -0.2, re: -0.2, lz: -0.9, rz: 0.9 }); audio.play('twinkle'); [O.g1, O.g2].forEach(x => { x.mood = 'happy'; x.look = d.head; x.set(PRAY); }); audio.play('clap'); audio.play('clap', { delay: 0.18 }); await wait(0.6); return { ok: 1 }; }
      const [cause, name] = [['Dropped a towel in the bath. Towel soup for all', 'TOWEL SOUP'], ['Dropped a towel AND a bucket in the bath', 'THE JUGGLER'], ['Dropped a towel, a bucket and a baby monkey', 'MONKEY DROPPER']][lv];
      return { ng: { cause, name, teach: 'Never dip your towel in.\nOn your head, or on the side', note: 'Even a clean one. No wringing it out in there, too', pt: 32 }, async act() {
        const s = O.tilt > 0 ? -1 : 1, g = O.bath.g, P = [O.st[0], ...(lv > 0 ? [O.st[1]] : []), ...(lv > 1 ? [mk.root] : [])]; g.updateMatrixWorld(true); P.forEach(o => g.attach(o)); d.mood = 'shock'; audio.play('whoosh'); await Promise.all(P.map((o, i) => { const b = [s * (0.62 + i * 0.22), i === 2 ? soak(0.4) + 0.2 : WY - 0.02, 0.1 + i * 0.12]; return jump(o, b, 0.45 + i * 0.1, 0.35, [i === 1 ? PI : 0, 0, i === 2 ? 0 : s * 0.2]).then(() => splash([b[0], WY, b[2]], 7, 0.8)); }));
        bathers().forEach(x => { x.look = O.st[0]; x.mood = 'shock'; }); if (lv > 1) { mk.mood = 'glare'; mk.look = view.pos; } say(O.g2, 'Mmm. Towel soup.'); await wait(0.6); C.pic(0.5); await wait(0.7); hush(); d.root.visible = false;
      } };
    }, clean() { restack(); } },

  // 4 ---------------------------------------------------------------- 泳いでいる人（どう答えても正解）
  { id: 'swimmer', min: 19, place: 'bath', light: 'dusk', h: 'A man is swimming laps', q: 'This man is doing laps.\nWhat do you do?', twist: 1,
    async setup() {
      const s = O.swimmer, r = s.root; O.g1.root.position.set(-0.8, soak(), -1.75); O.g2.root.position.set(0.85, soak(), -1.75); O.mk[0].root.position.z = -2.3; O.mk[1].root.visible = O.mk[2].root.visible = false; r.visible = true; s.mood = 'happy'; s.look = null; let t = 0, w = 0; stopLap();
      lap = onFrame(dt => { t += dt; const u = (t * 0.42) % 2, k = u < 1 ? u : 2 - u, dir = u < 1 ? 1 : -1; r.position.set(-0.95 + 1.9 * k - 0.9 * dir, WY + 0.06 + Math.sin(t * 9) * 0.03, -0.55); r.rotation.set(-0.25, 0, -dir * PI / 2); s.set({ lx: -t * 9, rx: -t * 9 - PI, le: -0.1, re: -0.1, lk: Math.sin(t * 20) * 0.4, rk: -Math.sin(t * 20) * 0.4 }, true); w += dt; if (w > 0.3) { w = 0; splash([r.position.x + dir * 1.5, WY, -0.4], 3, 0.8); [O.g1, O.g2].forEach(x => { x.mood = 'glare'; x.look = s.head; }); } });
      await hop([0, 1.35, 2.7], [0, 0.6, -0.9]);
    },
    opts: [
      { t: 'Tell the staff', ok: 1, async act() { say(() => new V3(0, 0.9, 0.9), 'Excuse me! Front desk!'); await wait(0.9); hush(); } },
      { t: 'Say nothing. Just float', ok: 1, async act() { wet.bubble(6); await glide([0, 0.55, 2.2], [0, 0.45, -0.9], 0.3); splash([0, 0.3, 1.2], 14, 1.1); shake(0.6); await wait(0.5); } },
      { t: 'Hold up a score: 2.5', ok: 1, async act() { R.item.add(card); card.position.set(0, 0.06, 0.02); card.rotation.set(0.35, 0, 0); audio.play('clap'); await pose(R, { p: [0.12, -0.08, -0.85], r: [-0.35, 0, 0], curl: 0.8, thumb: 0.8 }, 0.2); [O.g1, O.g2].forEach((x, i) => { x.arms[1].hand.add(O.cards[i]); O.cards[i].position.set(0, -0.08, 0.05); O.cards[i].rotation.set(PI, 0, 0); x.set({ rx: -3.0, re: 0, rz: 0.1 }); }); audio.play('gag', { volume: 0.5 }); await wait(1.2); } },
    ],
    // 怒られるのは、泳いでいた人
    async after() {
      const s = O.swimmer, r = s.root, gs = O.bath.geyser.position; wait(1.35).then(() => { stopLap(); r.position.set(0.76, soak(), -0.6); r.rotation.set(0, -0.35, 0); s.set({ lx: -0.4, rx: -0.4, lk: 0, rk: 0 }, true); s.rest(); s.mood = 'shock'; s.look = view.pos; splash([0.76, WY, -0.5], 6, 0.7); }, () => {});
      await scold({ spot: 'snorkel', target: s, teach: 'No swimming. No diving.\nA bath is not a pool!', note: 'Your answer was fine. He was the rude one', hold: 2.8 }); O.cards.forEach(drop);
      await glide([0.3, 1.45, 3.3], [0.45, 1.0, -0.4], 0.3); audio.play('fart', { size: 1.3 }); wet.bubble(9); shake(0.7); splash([0.76, WY, -0.5], 6, 0.6); await wait(0.4); gs.set(0.76, 0, -0.7); audio.play('launch'); wet.spray(1.6); shake(1.3); splash([0.76, WY, -0.6], 20, 1.7); s.set({ ...UP, lz: -0.7, rz: 0.7 }); s.look = null;
      await tween(0.9, k => { spout(k < 0.75 ? k * 4 : 12 * (1 - k)); r.position.y = soak() + k * k * 7 + k * 1.5; r.rotation.set(0, k * 16, 0); view.look.y = 1.0 + Math.min(1, k * 1.6) * 0.9; }, ease.lin); spout(0); audio.play('twinkle'); await wait(0.25); audio.play('whoosh'); r.rotation.set(PI, 0, 0); s.set({ lx: 0, rx: 0, lz: -0.2, rz: 0.2 }, true);
      glide([0.1, 1.5, 2.2], [0.1, 1.0, -2.7], 0.3).catch(() => {}); await tween(0.35, k => { r.position.set(0.1, 6 - 4.55 * k, -2.85); }, ease.in); audio.play('step'); audio.play('boing'); shake(0.9); puff([0.1, 0.6, -2.6], 9, 1.3); debris([0.1, 0.6, -2.5], 8, 3, [0xffffff, 0xe3eef8], 0.6); let t = 0; const off = onFrame(dt => { t += dt; s.set({ lk: Math.sin(t * 14) * 0.6, rk: -Math.sin(t * 14) * 0.6 }); }); say(() => new V3(0.1, 1.75, -2.8), 'Mmmf... sowwy...'); [O.g1, O.g2].forEach(x => { x.mood = 'happy'; x.look = view.pos; }); try { await wait(1.35); } finally { off(); } hush();
    },
    late: { cause: 'Watched a man do forty laps', name: 'THE LIFEGUARD', teach: '', pt: 0 },
    clean() { stopLap(); O.swimmer.root.visible = false; O.swimmer.set({ lk: 0, rk: 0 }, true); O.cards.forEach(drop); } },

  // 5 ---------------------------------------------------------------- 野生のさるが見ている
  { id: 'monkey', min: 25, place: 'bath', light: 'night', h: 'A wild monkey looks at you', q: 'A wild monkey gets in.\nHe is looking at you.',
    async setup() { const m = O.mk[0]; m.root.position.set(0, soak(0.62) + 0.02, -0.5); m.root.rotation.y = 0; m.look = view.pos; m.mood = 'glare'; await hop([0, 1.05, 1.15], [0, 0.55, -0.6]); wet.drip(); say(m, '...'); },
    opts: [
      { t: 'Look away. Pretend he is a rock', ok: 1, async act() { hush(); await glide([0, 1.05, 1.15], [-1.9, 1.35, -2.8], 0.4); audio.play('twinkle', { volume: 0.4 }); await wait(0.45); const m = O.mk[0]; m.mood = 'happy'; m.look = null; m.set({ tilt: 0.25 }); await glide([0, 1.05, 1.15], [0, 0.55, -0.6], 0.35); say(m, 'Ook.'); await wait(0.6); } },
      { t: 'Smile at him, nice and big', ng: { cause: 'Smiled at a wild monkey. It meant war', name: 'MONKEY WAR', teach: 'Do not stare or show teeth.\nMonkeys think you want a fight', note: 'A snow monkey park says: no staring, no open mouth', pt: 36, spot: 'monkeySuit' }, async act() {
        hush(); flash('#1a1410', 1); const d = inBath(0, -0.45, 'happy'), K = O.mk; d.headTowel.visible = false; cut(...FRONT); K.forEach((m, i) => { m.root.position.set([-0.55, 0.55, 0.02][i], soak(m.o.scale), [-0.2, -0.25, -1.1][i]); m.root.rotation.y = [0.9, -0.9, 0][i]; m.look = d.head; m.mood = 'glare'; }); d.set({ lx: -1.6, rx: -1.6, le: -2.2, re: -2.2 }); say(d, 'Hiii, buddy!'); audio.play('correct', { volume: 0.4 }); await wait(0.75); hush(); K.forEach(m => { m.mood = 'angry'; }); audio.play('shout', { volume: 0.4 }); audio.play('whoosh'); d.mood = 'shock';
        await swarm(d, K); let t = 0; const off = onFrame(dt => { t += dt; const a = Math.sin(t * 34); d.set({ tilt: a * 0.4, ...UP, lz: -0.9 + a * 0.3, rz: 0.9 + a * 0.3 }); K.forEach((m, i) => { const b = i % 2 ? a : -a; m.set({ lx: -1.6 + b * 0.9, rx: -1.6 - b * 0.9 }); m.root.rotation.z = a * 0.18; }); shake(0.45); });
        for (let i = 0; i < 6; i++) audio.play(i % 2 ? 'clap' : 'boing', { delay: i * 0.16 }); try { await wait(0.5); C.pic(0.42); await wait(0.6); splash([0, WY, 0], 8, 1); } finally { off(); } d.root.visible = false; seatBath();
      } },
      { t: 'Take one photo. Just one', ng: { cause: 'Brought a phone to the bath. A monkey owns it now', name: 'THE SELFIE', teach: 'Phones never go in the bath.\nNo photos, not even one', note: 'Other people are bathing too', pt: 36, spot: 'snowman' }, async act() {
        hush(); const m = O.mk[0]; R.item.add(phone); phone.position.set(0, 0.08, 0.02); phone.rotation.set(0.5, 0, 0); await pose(R, { p: [0.12, -0.08, -0.7], r: [-0.45, 0, 0.1], curl: 0.7, thumb: 0.9 }, 0.2); audio.play('tick'); flash('#fff', 1); m.mood = 'shock'; await wait(0.35); m.mood = 'happy'; m.set({ lx: -1.8, rx: -1.8, le: 0, re: 0 }); audio.play('whoosh'); await move(m.root, { p: [0.1, soak(0.62) + 0.14, 0.1] }, 0.2, ease.out); R.root.visible = false; R.item.clear();
        flash('#1a1410', 1); const d = inBath(-0.1, -1.1, 'shock'); m.root.position.set(0.18, soak(0.62) + 0.1, 0.35); m.root.rotation.y = 0; O.g1.root.position.x = -1.15; m.arms[0].hand.add(phone); phone.position.set(0.1, -0.12, 0.04); phone.rotation.set(-1.2, 0, PI); m.set({ lx: -2.1, le: -0.2, lz: -0.5, rx: -2.4, rz: 0.5, re: -0.6, tilt: -0.2 }, true); m.look = view.pos; d.set({ ...UP, lz: -0.6, rz: 0.6 }); cut([0, 1.05, 2.1], [0, 0.62, -0.3]);
        for (let i = 0; i < 3; i++) { audio.play('tick'); flash('#fff', 0.95); await wait(0.28); m.set({ tilt: i % 2 ? -0.3 : 0.3 }); if (i === 1) C.pic(0.5); } O.bath.g.attach(phone); audio.play('whoosh'); await jump(phone, [0.55, WY - 0.12, 0.6], 0.35, 0.4, [2, 1, 4]); splash([0.55, WY, 0.6], 6, 0.7); wet.bubble(6); drop(phone); await wait(0.45); d.root.visible = false; seatBath();
      } },
      { t: 'Offer him my banana', odd: 1, ng: { cause: 'Offered a wild monkey a banana. Got taken home', name: 'THE TAKEOUT', teach: 'Never feed wild monkeys.\nNever touch them, too', note: 'A real rule at a snow monkey park', pt: 36, spot: 'fence' }, async act() {
        hush(); flash('#1a1410', 1); const d = inBath(0, -0.5, 'happy'), K = O.mk; d.headTowel.visible = false; cut([0, 1.35, 2.3], [0, 0.9, -0.9]); d.arms[1].hand.add(banana); banana.position.set(0, -0.12, 0.04); banana.rotation.set(PI, 0, 0); d.set({ rx: -2.7, rz: 0.4, re: -0.2 }); K.forEach((m, i) => { m.root.position.set([-0.62, 0.62, 0.0][i], soak(m.o.scale), [-0.5, -0.5, -1.4][i]); m.look = banana; m.mood = 'shock'; }); audio.play('twinkle', { volume: 0.5 }); await wait(0.7); K.forEach(m => { m.mood = 'happy'; }); drop(banana); await swarm(d, K); d.mood = 'shock'; audio.play('crunch'); await wait(0.25);
        splash([0, WY, -0.4], 12, 1.1); audio.play('launch', { volume: 0.5 }); d.look = null; d.set({ ...UP, lz: -0.3, rz: 0.3, lk: 0.3, rk: -0.3 }); K.forEach((m, i) => { m.root.rotation.set(0, 0, 0); m.set({ ...UP, lz: 0, rz: 0, lk: 0, rk: 0 }, true); }); const carry = (x, y, z, w) => { d.root.position.set(x + 0.85, y + 0.98 + Math.abs(w) * 0.06, z); d.root.rotation.set(-0.5, 0, PI / 2); K.forEach((m, i) => { m.root.position.set(x + [-0.5, 0.55, 0.05][i], y - 0.02, z + [0, 0, 0.12][i]); m.set({ lk: w, rk: -w }); }); };
        let t = 0; const pathed = (a, b, sec, h) => tween(sec, k => { t += 0.4; carry(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * PI) * h, a[2] + (b[2] - a[2]) * k, Math.sin(t) * 0.7); }, ease.lin); await pathed([0, 0.1, -0.7], [0, 0.35, -2.6], 0.6, 0.35); say(d, 'Nice monkeys? NICE MONKEYS?'); C.pic(0.42); audio.play('boing'); await pathed([0, 0.35, -2.6], [0, 1.85, -3.7], 0.35, 0.5); await pathed([0, 1.85, -3.7], [0, -1.6, -5.2], 0.4, 0.5); audio.play('step'); shake(0.6); puff([0, 1.7, -4.2], 6, 1.2); hush(); d.root.visible = false; await wait(0.45); seatBath();
      } },
      { t: 'Bow to him. Deeply', odd: 1, gag: { cause: 'Bowed to a monkey. Got elected boss of the mountain', name: 'MONKEY BOSS' }, async act() {
        hush(); flash('#1a1410', 1); const d = inBath(0, -0.45), K = bathers(); d.headTowel.visible = false; cut([0, 1.3, 2.7], [0, 0.7, -0.8]); O.mk.forEach((m, i) => { m.root.position.set([-0.62, 0.62, 0.0][i], soak(m.o.scale), [-0.9, -0.95, -1.5][i]); m.look = d.head; }); d.look = null; for (let i = 0; i < 2; i++) { d.set({ bow: 0.75 }); audio.play('whoosh', { volume: 0.5 }); await wait(0.3); d.set({ bow: 0 }); await wait(0.2); K.forEach(m => { m.look = null; m.set({ bow: 0.7 }); }); audio.play('step'); await wait(0.28); K.forEach(m => m.set({ bow: 0 })); await wait(0.12); }
        audio.play('gag'); flash('#fff', 1); shake(0.8); d.root.position.set(1.7, 0.5, -2.75); d.root.rotation.y = -0.25; d.set({ ...SIT, bow: 0, lx: -0.6, rx: -2.3, rz: 0.5, re: -0.4 }, true); d.mood = 'happy'; d.look = view.pos; d.head.add(crown); crown.position.set(0, 0.24, 0); K.forEach((m, i) => { m.root.position.set([0.75, 2.35, 1.25, 1.95, 1.62][i], soak(m.o.scale ?? 1), [-1.35, -1.4, -1.15, -1.1, -0.75][i]); m.root.rotation.y = PI; m.look = null; m.set({ ...UP, lz: -0.3, rz: 0.3 }); });
        cut([1.15, 1.75, 2.1], [1.55, 1.05, -2.4]); const off = onFrame(() => { const a = Math.sin(performance.now() / 130) > 0; K.forEach(m => m.set({ bow: a ? 0.55 : 0 })); }); say(d, 'I promise... more bananas!'); try { await glide([1.25, 1.7, 1.5], [1.6, 1.0, -2.5], 1.5); C.pic(0.33); hush(); await wait(0.5); } finally { off(); }
      } },
    ], late: { cause: 'Lost a staring contest with a monkey', name: 'THE LOSER', teach: 'Do not stare at monkeys.\nLook away, stay calm', pt: 26, spot: 'monkeySuit' },
    clean() { drop(crown); drop(phone); drop(banana); O.mk.forEach(m => { m.root.rotation.z = 0; m.set({ lk: 0, rk: 0, tilt: 0 }); }); } },

  // 6 ---------------------------------------------------------------- のぼせる前に上がる（ミニゲーム）
  { id: 'boil', min: 33, place: 'bath', light: 'night', h: 'Get out before you boil', kind: 'mini', bgm: 'cancan',
    tests: { ok: c => O.heat > 62 && (c.big.click(), 1), red: c => O.heat > 88 && (c.big.click(), 1), never: () => false },
    async setup() { O.g1.root.position.set(-0.82, soak(), -0.75); O.g2.root.position.set(0.82, soak(), -0.75); O.heat = 0; inBath(0, -0.35, 'happy'); await hop(...FRONT); say(O.g1, 'Ahhh... nice and hot.'); },
    async play() {
      const d = C.self, G3 = [d, O.g1, O.g2]; let said = 0, over = 0, t = 0, burp = 1.4 + Math.random();
      const r = await free('Get out\nin the GREEN!', '<div style="position:relative;height:40px;margin:0 4px 12px;border:4px solid #1a1410;background:linear-gradient(90deg,#8fd3e8 0 54%,#58cf62 54% 80%,#ff4a35 80%)"><i style="position:absolute;top:-10px;bottom:-10px;left:0;width:12px;margin-left:-6px;background:#fff;border:4px solid #1a1410"></i></div><button class="big">GET OUT!</button>', 0, (el, end) => {
        const n = el.querySelector('i'), b = el.querySelector('.big');
        b.onclick = () => { if (over) return; if (O.heat < 54) { say(O.g2, 'Already? You just got in!'); audio.play('awkward', { volume: 0.5 }); return; } over = 1; end(O.heat < 81 ? 'ok' : 'red'); };
        return onFrame(dt => {
          if (over) return; t += dt; O.heat += dt * (10 + O.heat * 0.09); if (t > burp) { burp = t + 1.3 + Math.random() * 1.5; O.heat += 5; wet.bubble(5); audio.play('fart', { size: 0.35, volume: 0.6 }); splash([(Math.random() - 0.5) * 1.2, WY, 0.15], 4, 0.5); shake(0.25); }
          const h = O.heat, k = h / 100; n.style.left = Math.min(100, h) + '%'; G3.forEach((x, i) => redden(x, Math.min(1, k * (i ? 0.8 : 1.05)))); d.mood = h > 80 ? 'shock' : h > 54 ? 'happy' : 'calm'; view.roll = Math.sin(t * 3) * 0.05 * k * k; d.set({ tilt: Math.sin(t * 4) * 0.3 * k });
          if (h > 45) O.mk.forEach((m, i) => { m.look = view.pos; m.mood = 'happy'; m.set({ lx: -1.6 + Math.sin(t * 7 + i) * 1.2, rx: -1.6 - Math.sin(t * 7 + i) * 1.2, le: -0.4, re: -0.4 }); m.root.position.y = soak(m.o.scale) + Math.abs(Math.sin(t * 7 + i)) * 0.16; });
          if (said < 1 && h > 26) { said = 1; say(O.g1, 'Kids get out so early.'); } if (said < 2 && h > 56) { said = 2; say(O.g2, 'I can stay all day.'); } if (said < 3 && h > 78) { said = 3; say(O.g1, 'Are the monkeys dancing?'); } if (h >= 100) { over = 1; end('never'); }
        });
      });
      hush(); view.roll = 0; d.set({ tilt: 0 });
      if (r === 'ok') { splash([0, WY, -0.3], 10, 1); d.headTowel.visible = false; glide([0, 1.5, 2.9], [0, 1.0, -0.4], 0.25).catch(() => {}); await go(d, [0, -0.36, -0.35], 0.25, 0, ease.back); d.mood = 'happy'; d.set({ rx: -1.9, re: -1.6, lz: -0.8, le: -1.6, lx: 0.2 }); d.arms[1].hand.add(cup); cup.position.set(0, -0.06, 0.08); cup.rotation.set(1.6, 0, 0); audio.play('gulp'); puff([0, 1.6, -0.3], 7, 0.9); await wait(0.7); return { ok: 1 }; }
      if (r === 'red') return { ng: { cause: 'Stayed in too long and came out hard-boiled', name: 'HARD-BOILED', teach: 'Go in for short soaks.\nToo hot? Get out, drink water', note: 'Drink water before you get in, too', pt: 34, spot: 'fence' }, async act() {
        d.headTowel.visible = false; d.mood = 'sleepy'; d.look = null; audio.play('slide'); splash([0, WY, -0.2], 8, 0.9); await tween(0.5, k => { d.root.rotation.set(-0.5 * k, 0, k * PI / 2); d.root.position.set(1.02 * k, soak() + (WY + 0.03 - soak()) * k, -0.35 + 0.15 * k); }); redden(d, 1); const m = O.mk[0]; m.root.position.set(-0.35, soak(0.62) + 0.2, -0.75); m.look = d.head; m.arms[1].hand.add(shaker); shaker.position.set(0, -0.1, 0.05); shaker.rotation.set(0, 0, 0); say(O.g2, 'Mmm. Hard-boiled.'); m.set({ rx: -1.7, re: -0.2, rz: 0 });
        for (let i = 0; i < 4; i++) { audio.play('chopsticks', { volume: 0.7 }); m.set({ rx: i % 2 ? -1.3 : -1.9 }); pour([-0.35, 0.95, -0.2], 4, 0xffffff); await wait(0.24); if (i === 1) C.pic(0.55); } await wait(0.3); hush(); d.root.visible = false; seatBath();
      } };
      return { gag: { cause: 'Never got out. 100 years later, a local landmark', name: 'THE LANDMARK' }, async act() {
        d.mood = 'happy'; audio.play('gag'); for (let i = 0; i < 14; i++) { lights(['day', 'dusk', 'night'][i % 3]); audio.play(i % 2 ? 'tick' : 'tickFast'); if (i === 5) { splash([0, WY, 0], 5, 0.5); O.g1.root.visible = O.g2.root.visible = false; } if (i === 9) { flash('#fff', 0.8); d.root.visible = false; const s = O.statue; s.root.visible = true; s.root.position.set(0, soak() + 0.02, -0.35); s.mood = 'happy'; s.look = null; s.set({ rx: -2.7, rz: 0.3, re: -0.3, lx: -0.2 }, true); O.sign.visible = true; audio.play('step'); shake(0.7); } await wait(0.13); } lights('day'); audio.play('bell');
        const P = [O.g1, O.g2, ...O.mk]; P.forEach((x, i) => { x.root.visible = true; redden(x, 0); x.root.position.set([-0.92, 0.95, -0.5, 0.45, 0.02][i], soak(x.o.scale ?? 1), [-1.0, -1.05, -1.5, -1.6, -1.45][i]); x.look = O.statue.head; x.mood = 'calm'; x.set({ ...PRAY, bow: 0.3 }); }); O.statue.head.add(O.mk[2].root); const b = O.mk[2]; b.root.position.set(0, 0.06, 0); b.set({ ...SIT, bow: 0, ...UP }, true); b.mood = 'happy'; b.look = view.pos; await glide([0.1, 1.2, 2.5], [0.05, 0.85, -0.5], 0.9); audio.play('bell'); C.pic(0.52); await wait(0.9);
      } };
    }, clean() { drop(cup); drop(shaker); O.mk[0].rest(); } },

  // 7 ---------------------------------------------------------------- どこで体をふく？
  { id: 'dry', min: 41, place: 'wash', light: 'night', h: 'Where to dry off', q: 'Bath done. Dripping wet!\nWhere do you dry off?',
    async setup() { men().forEach(m => { m.mood = 'happy'; }); wet.drip(); await glide([0, 1.5, 2.7], [0.05, 0.9, -1.2], 0.3); say(men()[0], 'Changing room is that way!'); },
    opts: [
      { t: 'Right here, before the door', ok: 1, async act() { hush(); flash('#1a1410', 1); const d = selfAt([0, 0, 0.32], 0, 'happy'); d.headTowel.visible = true; cut([0, 1.4, 2.7], [0, 0.95, -0.2]); let n = 0; const off = onFrame(() => { n += 0.55; d.set({ lx: -2.4 + Math.sin(n) * 0.4, rx: -2.4 - Math.sin(n) * 0.4, le: -1.1, re: -1.1, tilt: Math.sin(n) * 0.12 }); }); for (let i = 0; i < 4; i++) audio.play('bag', { delay: i * 0.14, volume: 0.6 }); try { await wait(0.65); } finally { off(); } d.set({ ...UP, lz: -0.5, rz: 0.5, tilt: 0 }); audio.play('twinkle'); await wait(0.4); } },
      { t: 'At my locker, with my big towel', ng: { cause: 'Dripped to the locker. The manager took off', name: 'THE PUDDLE', teach: 'Wipe off with the small towel\nBEFORE the changing room', note: 'Then finish with the big one at your locker', pt: 34, spot: 'cart' }, async act() {
        hush(); seatDress(); const o = O.okami; into('dress', [0, 1.5, 2.8], [0, 0.9, -1.0]); const d = selfAt([0.45, 0, -1.35], 0, 'happy'); puddle.visible = true; puddle.position.set(0.1, 0.008, -0.6); o.root.position.set(2.1, 0, -0.35); o.root.rotation.y = -PI / 2; o.mood = 'happy'; o.look = null; d.set({ lx: -2.4, rx: -2.4, le: -1.1, re: -1.1 }); for (let i = 0; i < 4; i++) wait(i * 0.18).then(() => { wet.drip(); splash([0.45, 0.9, -1.2], 3, 0.4); }).catch(() => {}); await tween(0.75, k => { puddle.scale.set(0.15 + k * 1.35, 1, 0.1 + k * 0.75); });
        const stop = run(o, 1); try { await go(o, [1.0, 0, -0.35], 0.35); } finally { stop(); } audio.play('slide'); audio.play('boing'); o.mood = 'shock'; o.look = view.pos; d.mood = 'shock'; d.look = o.head; o.set({ ...UP, lz: -0.9, rz: 0.9, bow: -0.35 }); let n = 0; await tween(0.6, k => { o.root.position.set(1.0 - 1.75 * k, 0.06, -0.35 - 0.35 * k); o.root.rotation.set(-0.2, -PI / 2 + k * PI * 4.5, 0); if (k > n * 0.2) { n++; splash([o.root.position.x, 0.05, -0.4], 3, 0.5); } }, ease.lin);
        audio.play('crash'); shake(1.2); O.dress.heap.visible = false; debris([-1.0, 1.1, -1.0], 12, 6, [0xffffff, 0xf3f7fb], 0.95); o.root.rotation.set(PI, 0.3, 0); o.set({ bow: 0, lx: 0, rx: 0 }, true); o.root.position.set(-1.02, 2.0, -1.15); puff([-1.02, 1.1, -0.8], 8, 1.2); let t = 0; const off = onFrame(dt => { t += dt; o.set({ lk: Math.sin(t * 15) * 0.6, rk: -Math.sin(t * 15) * 0.6 }); }); await glide([-0.3, 1.5, 2.6], [-0.55, 1.1, -1.0], 0.25); try { await wait(0.35); C.pic(0.37); await wait(0.6); } finally { off(); } o.set({ lk: 0, rk: 0 }, true); seatDress(); O.okami.root.visible = d.root.visible = false;
      } },
      { t: 'No time, it is cold. Run!', ng: { cause: 'Ran on a wet floor and bowled a perfect strike', name: 'THE STRIKE', teach: 'Never run on the wet floor.\nWipe off here, then walk', pt: 38, spot: 'slide' }, async act() {
        hush(); const w = O.wash, d = selfAt([1.35, 0, -0.55], -PI / 2, 'happy'); d.look = null; men()[0].root.visible = false; w.pile.position.set(-0.8, 0, -1.4); w.pile.rotation.y = 0.35; flash('#1a1410', 1); cut([0, 1.5, 3.1], [-0.1, 0.85, -0.8]); const stop = run(d); try { await go(d, [0.6, 0, -0.65], 0.3); } finally { stop(); } audio.play('slide'); audio.play('boing'); d.mood = 'shock'; d.look = view.pos; d.set({ ...SIT, ...UP, lz: -0.6, rz: 0.6 }, true); men().forEach(m => { m.look = d.head; m.mood = 'shock'; }); let n = 0;
        await tween(0.65, k => { d.root.position.set(0.6 - 1.2 * k, -0.5, -0.65 - 0.6 * k); d.root.rotation.y = -PI / 2 + k * PI * 4.5; if (k > n * 0.2) { n++; splash([d.root.position.x, 0.05, d.root.position.z], 3, 0.5); } }, ease.lin); pileBuckets([-0.75, 0, -1.3]); shake(1.4); flash('#fff', 0.5); d.root.rotation.y = 0.35; d.root.position.set(-0.3, -0.5, -0.75); say(men()[1], 'STRIKE!'); men().forEach(m => { m.mood = 'happy'; m.set(UP); }); audio.play('gag', { volume: 0.5 }); await wait(0.45); C.pic(0.45); await wait(0.6); hush(); d.root.visible = false; men()[0].root.visible = true; w.pile.position.set(-2.3, 0, -0.95); w.pile.rotation.y = 1.4; w.pile.visible = true; w.fly.forEach(b => { b.visible = false; });
      } },
      { t: 'Shake it off, like a dog', ng: { cause: 'Shook off like a wet dog. Soaked two grandpas', name: 'WET DOG', teach: 'Wipe off with the small towel\nBEFORE the changing room', note: 'It keeps the changing room floor dry', pt: 36, spot: 'barrel' }, async act() {
        hush(); flash('#1a1410', 1); const d = selfAt([0, 0, 0.32], 0, 'happy'); d.look = null; d.snappy = 30; cut([0, 1.4, 3.0], [0, 0.95, -0.1]); let t = 0, w = 0; wet.spray(1.2); const off = onFrame(dt => { t += dt; w += dt; const a = Math.sin(t * 38); d.set({ lean: a * 0.25, tilt: -a * 0.6, lz: -1.2 + a * 0.6, rz: 1.2 + a * 0.6, lx: 0, rx: 0, le: 0, re: 0 }); d.root.rotation.y = a * 0.7; if (w > 0.1) { w = 0; splash([0, 1.2, 0.4], 4, 1.4); } shake(0.35); }); await wait(0.35); men().forEach((m, i) => { m.foam.visible = false; m.mood = 'shock'; m.look = null; m.set({ bow: -0.2, tilt: i ? -0.4 : 0.4, ...UP, lz: -0.8, rz: 0.8 }); move(m.root, { p: [i ? 1.12 : -1.12, 0.24, 0] }, 0.3).catch(() => {}); });
        try { await wait(0.45); C.pic(0.42); await wait(0.45); } finally { off(); } d.snappy = 11; d.root.rotation.y = 0; d.rest(); d.set({ lean: 0, tilt: 0 }); d.look = view.pos; d.mood = 'happy'; say(d, 'Woof!'); men().forEach(m => { m.rest(); m.set({ bow: 0, tilt: 0 }); m.mood = 'glare'; m.look = d.head; }); await wait(0.75); hush(); d.root.visible = false;
      } },
    ], late: { cause: 'Air-dried in winter. Became an icicle', name: 'THE ICICLE', teach: 'Wipe off with the small towel\nBEFORE the changing room', pt: 24 },
    clean() { men().forEach((m, i) => { m.foam.visible = true; m.rest(); m.set({ tilt: 0, bow: 0 }); m.root.position.set(i ? 0.95 : -0.95, 0.24, 0); }); O.fit.towel.set({ lean: 0 }); } },

  // 8 ---------------------------------------------------------------- 浴衣は、どちらを上に？
  { id: 'yukata', min: 47, place: 'rest', light: 'night', h: 'Which side of the yukata goes on top', q: 'Yukata time!\nWhich side goes on top?',
    async setup() { const d = selfAt([0, 0, -0.3]); d.fold(0); d.set({ lx: -0.9, rx: -0.9, le: -1.7, re: -1.7, lz: 0.2, rz: -0.2 }); O.okami.root.position.x = 0.95; await hop([0, 1.4, 2.15], [0, 0.88, -0.5]); say(O.okami, 'One size fits all!'); },
    opts: [
      { t: 'Left side, for everybody', ok: 1, async act() { hush(); const d = C.self; audio.play('bag'); await wait(0.12); d.fold(1); d.mood = 'happy'; d.set({ rx: -2.5, rz: 0.4, re: -0.5, lx: 0.2, lz: -0.8, le: -1.6 }); audio.play('twinkle'); O.okami.mood = 'happy'; await tween(0.55, k => { d.root.rotation.y = k * PI * 2; }); d.root.rotation.y = 0; await wait(0.35); } },
      { t: 'Men left, women right', ng: { cause: 'Used shirt rules on a yukata. Tied in a knot', name: 'SHIRT LOGIC', teach: 'Not like shirt buttons!\nLeft side on top, always', note: 'Same for men and women', pt: 32, spot: 'chair' }, async act() {
        const d = C.self; hush(); d.mood = 'shock'; let n = 0; say(d, 'Left? Right? Left?'); audio.play('slide'); d.look = null; d.snappy = 26; await tween(1.35, k => { d.root.rotation.y = k * k * PI * 12; if (k > n * 0.09) { n++; d.fold(n % 2 ? 1 : -1); audio.play('bag', { volume: 0.7 }); d.set({ lx: n % 2 ? -2.6 : -0.3, rx: n % 2 ? -0.3 : -2.6, lz: 0.3, rz: -0.3 }); } }, ease.lin); d.snappy = 11; audio.play('boing'); d.root.rotation.set(0, 0, 0); d.set({ lx: 0.9, rx: 0.9, lz: 0.4, rz: -0.4, le: -0.2, re: -0.2 }); d.mood = 'sleepy'; for (let i = 0; i < 6; i++) audio.play('twinkle', { delay: i * 0.1, volume: 0.25 });
        await tween(0.5, k => { d.root.rotation.z = Math.sin(k * 9) * 0.16; }); O.okami.mood = 'shock'; await tween(0.3, k => { d.root.rotation.z = -k * PI / 2; d.root.position.set(-1.05 * k, 0.26 * k, -0.3); }, ease.in); audio.play('step'); shake(0.9); puff([0, 0.3, -0.1], 6, 1); glide([0, 1.35, 1.9], [0, 0.55, -0.4], 0.2).catch(() => {}); await wait(0.35); C.pic(0.5); await wait(0.5); d.root.visible = false;
      } },
      { t: 'Right side, for everybody', ng: { cause: 'Dressed like the guest of honor at a funeral', name: 'THE LATE GUEST', teach: 'Left side on top, always.\nRight on top is for the dead', note: 'Same for men and women', pt: 36, spot: 'futon' }, async act() {
        const d = C.self; hush(); audio.play('bag'); d.fold(-1); d.mood = 'happy'; await wait(0.4); audio.play('bell'); flash('#1a1410', 1); d.tri.visible = true; d.mood = 'shock'; d.set({ lx: -1.2, rx: -1.2, le: -0.5, re: -0.5, lz: 0.05, rz: -0.05 }); hemi.color.set(0x7f9fff); hemi.intensity = 0.9; cut([0, 1.45, 2.5], [0, 0.85, -0.6]); for (const [x, a, z, y] of [[O.r1, -0.85, -1.0, 0.5], [O.r2, 0.85, -1.0, -0.5], [O.okami, -0.45, -1.7, 0.2], [O.rm, 0.5, -1.75, -0.2]]) { x.root.position.set(a, 0, z); x.root.rotation.y = y; x.look = d.head; x.mood = 'sad'; x.set({ ...PRAY, bow: 0.25 }, true); }
        const F = []; O.flowers = F; for (let i = 0; i < 10; i++) { const f = group(O.rest.g, [(i % 2 ? 1 : -1) * (0.36 + (i >> 1) * 0.12), 0, 0.25 - (i >> 1) * 0.16]); part(f, G.cap(0.012, 0.3, 6), 0x4b7a3a, { p: [0, 0.16, 0], line: 0.4 }); part(f, G.sphere(0.075, 10), 0xffffff, { p: [0, 0.36, 0], s: [1, 0.7, 1] }); part(f, G.sphere(0.03, 8), 0xffd21f, { p: [0, 0.41, 0.03], line: 0.4 }); f.scale.setScalar(0.01); wait(i * 0.05).then(() => move(f, { s: 1 }, 0.15, ease.back)).catch(() => {}); F.push(f); }
        audio.play('bell', { delay: 0.7 }); say(O.r1, 'So young...'); await wait(0.8); C.pic(0.42); await wait(0.95); hush(); d.root.visible = false; lights('night'); F.forEach(drop); seatRest();
      } },
      { t: 'Skip it. Belt on my head!', ng: { cause: 'Tied a belt on my head and fought a milk machine', name: 'BATH NINJA', teach: 'Left side on top, always.\nThe belt goes on your waist', pt: 36, spot: 'chair' }, async act() {
        const d = C.self, f = O.rest.fridge; hush(); audio.play('whoosh'); d.fold(1); d.band.visible = true; d.mood = 'glare'; d.set({ lx: -1.6, le: -0.9, lz: -0.3, rx: -0.6, re: -1.9, rz: 0.5 }, true); say(d, 'HIIII-YAH!'); audio.play('shout', { volume: 0.45 }); await wait(0.5); O.r1.root.position.set(-0.55, 0, -2.1); O.rm.root.visible = false; await glide([-0.35, 1.5, 1.6], [-1.1, 0.95, -1.7], 0.2); hush();
        d.look = null; d.root.rotation.y = PI + 0.7; const stop = run(d); try { await go(d, [-0.95, 0, -1.1], 0.25); } finally { stop(); } audio.play('boing'); d.set({ lk: -1.5, rk: 0.4, bow: -0.4, ...UP }); await go(d, [-1.5, 0.45, -1.75], 0.22, 0.5); audio.play('crash'); audio.play('glass'); audio.play('glass', { delay: 0.12 }); shake(1.4); flash('#fff', 0.6); splash([-1.6, 1.2, -1.8], 24, 1.7, 0xffffff);
        O.rest.shots.forEach((m, i) => { m.visible = true; m.rotation.set(0, 0, 0); m.position.set(-1.75, 1 + (i % 3) * 0.2, -1.95); jump(m, [-2.4 + i * 0.42, 0.05, -0.9 + (i % 3) * 0.35], 0.7, 1 + (i % 3) * 0.4, [6, i, 7.85]).catch(() => {}); }); move(f, { r: [-0.16, 0.18, 0.16] }, 0.15, ease.out).catch(() => {}); O.r1.mood = O.r2.mood = 'shock'; await go(d, [-0.85, -0.5, -0.75], 0.35, 0.5); d.root.rotation.y = 0.35; d.set({ ...SIT, bow: 0, lx: -0.3, rx: -0.3 }, true); d.mood = 'shock'; d.look = view.pos; audio.play('step'); await wait(0.5); C.pic(0.42); await wait(0.4); d.root.visible = false;
      } },
    ], late: { cause: 'Got lost inside a yukata sleeve', name: 'SLEEVE GHOST', teach: 'Left side on top, always.\nThen tie the belt', pt: 22 },
    clean() { const d = O.fit.yukata; d.fold(1); d.tri.visible = d.band.visible = false; O.flowers?.forEach(drop); O.rest.shots.forEach(m => { m.visible = false; }); O.rest.fridge.rotation.set(0, 0.18, 0); seatRest(); } },
];
/** さるが、いっせいにとびつく */
async function swarm(d, K) { const T = [[-0.33, 0.78, -0.4], [0.33, 0.8, -0.4], [0, 1.14, -0.45]]; await Promise.all(K.map((m, i) => { m.set({ lx: -1.5, rx: -1.5, le: -0.3, re: -0.3, ...SIT }); return go(m, [T[i][0], T[i][1] - 0.66 * m.o.scale, T[i][2]], 0.3, 0.6); })); splash([0, WY, -0.2], 10, 1); audio.play('crunch'); }
function restack() { stack.add(O.st[0], O.st[1]); O.st[0].position.set(0, 0, 0); O.st[1].position.set(0, 0.08, 0); O.st.forEach(o => { o.rotation.set(0, 0, 0); o.scale.setScalar(1); }); O.mk[2].set({ lk: 0, rk: 0 }); clearTimeout(O.armT); }

/** ステージの形は docs/stage-guide.md */
export default {
  id: 'onsen', name: 'ONSEN', where: 'at a hot spring', lang: 'en', at: 990, slack: 1.5, light: 'day', scenes: ONSEN, spots: SPOTS, blasts: BLAST,
  build(root) { build(root); props(); },
  reset() { bub.style.width = ''; tidy(); restack(); O.flowers?.forEach(drop); reset(); at = 'dress'; },
  places: {
    dress: { get g() { return O.dress.g; }, home: HOME.dress, amb: 'none', enter() { at = 'dress'; wear('coat'); seatDress(); } },
    wash: { get g() { return O.wash.g; }, home: HOME.wash, amb: 'none', enter() { at = 'wash'; wear('towel'); } },
    bath: { get g() { return O.bath.g; }, home: HOME.bath, amb: 'outside', enter() { at = 'bath'; wear('towel'); seatBath(); } },
    rest: { get g() { return O.rest.g; }, home: HOME.rest, amb: 'house', enter() { at = 'rest'; wear('yukata'); seatRest(); } },
    slope: { get g() { return O.slope.g; }, home: [[0, 2.6, 4.5], [0, 0, -4]], amb: 'outside' },
  },
  people: () => ({ dress: [O.okami], wash: men(), bath: bathers(), rest: resters() })[at] ?? [],
  onLight(k) { O.waterMat.color.set({ day: 0xd3f0ee, dusk: 0xe6dcec, night: 0x9cc3d3 }[k]); },
  after() { tidy(); if (at === 'bath') seatBath(); },
  clear: [{ name: 'THE REGULAR', cause: 'Survived. The grandpas booked you for tomorrow' }, { name: 'BATH MASTER', cause: 'Too polite to leave. Works here full-time now' }],
  // 全部終わった：気に入られすぎる
  async finale() {
    seatRest(); const d = selfAt([-0.3, 0, -0.9], 0, 'happy'); for (const [x, a, z, y] of [[O.okami, 0.36, -1.0, 0], [O.r1, -0.85, -0.45, 0.25], [O.r2, 0.85, -0.45, -0.25], [O.rm, 0.02, -0.1, 0]]) { x.root.position.set(a, 0, z); x.root.rotation.y = y; } [d, ...resters()].forEach(x => { x.mood = 'happy'; x.look = view.pos; x.set({ ...UP, lz: -0.35, rz: 0.35 }); }); lights('day');
    await glide([0, 1.5, 2.9], [0, 1.0, -0.6], 0.5); audio.play('clap'); audio.play('clap', { delay: 0.2 }); say(O.okami, 'Same time tomorrow!'); await wait(1.1);
  },
  // ミニゲームの中だけに出る呼び名（図鑑用）
  extra: [['THE SHEEP', 'Never rinsed. Left as a big fluffy sheep'], ['WRONG TARGET', 'Poured a cold bucket on the grandpa next door'], ['TOWEL SOUP', 'Dropped a towel in the bath. Towel soup for all'], ['THE JUGGLER', 'Dropped a towel AND a bucket in the bath'], ['MONKEY DROPPER', 'Dropped a towel, a bucket and a baby monkey'], ['HARD-BOILED', 'Stayed in too long and came out hard-boiled']].map(([name, cause]) => ({ name, cause })).concat({ name: 'THE LANDMARK', cause: 'Never got out. 100 years later, a local landmark', type: 'gag' }),
};
