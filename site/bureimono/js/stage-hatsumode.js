// 初詣ステージ：9つの場面。マナーの出典は docs/manners-hatsumode.md
import { THREE, G, part, group, canvasTex } from './toon.js';
import { cam, view, cut, glide, move, tween, wait, ease, shake, hands, pose, dropHands, onFrame } from './core.js';
import { audio } from './audio.js';
import { $, free, say as say0, hush, flash } from './ui.js';
import { C, hop, homeCam, puff, debris, scold, jump, lights, placeName } from './stage.js';
import { H, HOME, SPOTS, BLAST, build, reset, cast, put, lineUp, LINE, junk, stone, onLight, ladle } from './set-hatsumode.js';

/** ふきだし。画面のはしでも、たて長につぶれないようにする */
const say = (...a) => { $('#bubble').style.width = 'max-content'; return say0(...a); };
const { L, R } = hands, V3 = THREE.Vector3, PI = Math.PI, TX = HOME.temizu[0][0], JX = HOME.juyo[0][0];
const drop = o => o?.removeFromParent(), near = o => { cam.add(o); return o; };
let phone, coin, lad, slip, mamo, bills;
/** 字を書いた紙 */
const paper = (w, h, title, lines = 7, o = {}) => part(null, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(160, 160 * h / w | 0, (c, W, Hh) => {
  c.fillStyle = o.bg ?? '#fffdf5'; c.fillRect(0, 0, W, Hh); c.strokeStyle = o.fg ?? '#e3122d'; c.lineWidth = 6; c.strokeRect(6, 6, W - 12, Hh - 12); c.fillStyle = o.fg ?? '#e3122d'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${Math.min(W * 0.8 / title.length, W * 0.42)}px "Dela","Hiragino Sans","Yu Gothic",sans-serif`; c.fillText(title, W / 2, lines ? W * 0.34 : Hh / 2);
  c.fillStyle = '#6a6258'; const y0 = W * 0.68; for (let i = 0; i < lines; i++) c.fillRect(W * 0.14, y0 + i * (Hh - y0 - 12) / lines, W * (0.5 + (i * 7 % 5) * 0.055), 5);
}) }), { line: 0 });
/** お守り。色を変えられる */
function charm(c) { const m = group(null); part(m, G.round(0.11, 0.16, 0.03, 0.02), c); part(m, G.box(0.05, 0.1, 0.034), 0xfffdf5, { p: [0, -0.01, 0], line: 0.4 }); part(m, G.torus(0.04, 0.009), 0xf2c230, { p: [0, 0.11, 0], line: 0.5 }); return m; }
/** お守りに、目とグローブをつける */
function fighter(q) { const f = group(q); f.name = 'face'; for (const s of [-1, 1]) { part(f, G.sphere(0.02, 10), 0xffffff, { p: [s * 0.024, 0.03, 0.02], flat: true, line: 0.6 }); part(f, G.sphere(0.008, 8), 0x120d0a, { p: [s * 0.022, 0.028, 0.036], flat: true, line: 0 }); part(f, G.cap(0.005, 0.026, 6), 0x1a1410, { p: [s * 0.026, 0.056, 0.03], r: [0, 0, Math.PI / 2 + s * 0.5], line: 0 }); part(f, G.sphere(0.034, 12), 0xffd800, { p: [s * 0.085, -0.01, 0.03], line: 0.8 }); } return f; }
const unface = q => { for (const c of [...q.children]) if (c.name === 'face') drop(c); };
function props() {
  phone = group(null); part(phone, G.round(0.1, 0.2, 0.02, 0.02), 0x22242c); part(phone, G.box(0.085, 0.17, 0.004), 0xbfe9ff, { p: [0, 0, 0.012], flat: true, line: 0 });
  coin = part(null, G.cyl(0.045, 0.045, 0.012, 16), 0xf2c230, {}); lad = ladle(); slip = paper(0.15, 0.32, '小吉'); mamo = charm(0xe3122d);
  bills = group(null); for (const i of [-1, 0, 1]) { const b = group(bills, [0, 0, i * 0.008], [0, 0, i * -0.4]); part(b, G.box(0.1, 0.2, 0.004), 0xd9cfae, { p: [0, 0.12, 0] }); part(b, G.box(0.05, 0.05, 0.006), 0x8a7a5a, { p: [0, 0.13, 0], line: 0.3 }); }
}

// ---------------------------------------------------------------- 動きの部品
const selfAt = (p, ry = 0, m = 'calm') => { const d = C.self; d.root.visible = true; d.root.position.set(...p); d.root.rotation.set(0, ry, 0); d.root.scale.setScalar(1); d.mood = m; d.snappy = 14; d.rest(); d.set({ lk: 0, rk: 0, bow: 0, nod: 0, tilt: 0 }, true); d.look = null; return d; };
async function walk(d, p, sec, o = {}) {
  let t = 0; const off = onFrame(dt => { t += dt; const a = Math.sin(t * (o.hz ?? 15)); d.set({ lk: a * 0.8, rk: -a * 0.8, ...(o.arms ? {} : { lx: -a * 0.7, rx: a * 0.7 }) }); });
  for (let i = 0; i < sec * 4; i++) audio.play('step', { delay: i * 0.25, volume: 0.5 });
  try { await move(d.root, { p }, sec, ease.lin); } finally { off(); d.set({ lk: 0, rk: 0 }); if (!o.arms) d.rest(); }
}
const PRONE = [PI / 2, 0, PI], sit = d => d.set({ lk: -1.5, rk: -1.5 }, true), at = (x, y, z) => () => new V3(x, y, z), COINS = [0xf2c230, 0xc9ccd2, 0xb5702a];
/** はとが、いっせいに飛び立つ */
const scatter = () => { audio.play('bag'); H.birds.forEach((b, i) => { const p = b.position.clone(), back = () => { b.position.copy(p); }; tween(0.9, k => { b.position.set(p.x + (i - 1.5) * 2.4 * k, p.y + 4.5 * k + Math.sin(k * 40) * 0.05, p.z + 1.5 * k); b.rotation.y = i; }, ease.out).then(back, back); }); };
/** おじぎ（自分の目線） */
const bow = async (y = 0.35, d = 0.2) => { const a = view.look.y, p = view.pos.y; await tween(d, k => { view.look.y = a + (y - a) * k; view.pos.y = p - 0.2 * k; }, ease.out); await tween(d, k => { view.look.y = y + (a - y) * k; view.pos.y = p - 0.2 * (1 - k); }); };
const PALM = { r: [-0.5, 1.35, 0.1], curl: 0.02, thumb: 0.1 }, palms = (x, t) => { pose(L, { p: [x, -0.2, -0.72], ...PALM }, t); return pose(R, { p: [x, -0.2, -0.72], ...PALM }, t); };
const clap = async (t = 0.08) => { await palms(0.17, t); await palms(0.03, 0.05); audio.play('clap'); shake(0.3); };
/** 小さい物を投げる */
const toss = (o, a, b, d, h = 0.6, spin = 1) => { const A = new V3(...a), B = new V3(...b); return tween(d, k => { o.position.lerpVectors(A, B, k); o.position.y += Math.sin(k * PI) * h; if (spin) o.rotation.set(k * 14, 0, k * 9); }, ease.lin); };
const newCoin = (i = 0) => junk(part(null, G.cyl(0.05, 0.05, 0.014, 14), COINS[i % 3], {})), copy = o => { const c = junk(o.clone()); c.visible = true; return c; };
/** 朝→夕→夜と、時間がたつ */
async function days(n, f) { for (let i = 0; i < n; i++) { lights(['day', 'dusk', 'night'][i % 3]); audio.play(i % 2 ? 'tick' : 'tickFast'); f?.(i); await wait(0.13); } lights('day'); }
const sleepMiko = on => { const m = H.miko; m.squint = on; m.mood = on ? 'sleepy' : 'happy'; m.set({ nod: on ? 0.5 : 0, tilt: on ? 0.25 : 0 }); m.look = on ? null : view.pos; };
const holdMamo = () => { R.item.add(mamo); mamo.visible = true; mamo.scale.setScalar(1); mamo.position.set(0, 0.13, 0.03); mamo.rotation.set(0.2, 0, 0); };

/*  q: 質問, h: 記録用の見出し, min: 着いてからの分, opts: [{t, ok|ng|gag, odd, act}] */
const SCENES = [
  { id: 'wataru', min: 2, place: 'sando', h: '参道のまん中を、横切る', q: 'まん中は、神さまの通り道。\n反対側へ渡るには？',
    async setup() { // 鳥居をくぐって入ってくる
      cut([0.5, 1.6, 9.8], [0, 2.1, 0]); say(H.tomo, 'あけまして、おめでとう！'); await glide([-0.35, 1.75, 3.5], [0.05, 1.0, -3.4], 1.0); await wait(0.25); hush();
    },
    opts: [
      { t: '軽く頭を下げて、渡る', ok: 1, async act() { const d = selfAt([-1.0, 0, -0.9], PI / 2); d.set({ bow: 0.55 }); await walk(d, [0.98, 0, -0.9], 0.95); d.set({ bow: 0 }); d.root.rotation.y = 0.2; d.mood = 'happy'; d.look = view.pos; H.tomo.mood = 'happy'; await wait(0.4); } },
      { t: 'すばやく、走りぬける', ng: { cause: '神さまの通り道を、時速40キロで横切った', name: '飛び出しの人', teach: '渡る時は、\n軽く頭を下げて、しずかに', note: 'まん中で、社殿に一礼してから渡る形もあります', pt: 30, spot: '破魔矢' }, async act() {
        const d = selfAt([-2.3, 0, -0.7], PI / 2, 'glare'); d.snappy = 40; audio.play('whoosh'); audio.play('launch', { volume: 0.4 }); H.tomo.look = d.head; const go = walk(d, [-0.5, 0, -0.7], 0.3, { hz: 40 }); puff([-1.7, 0.2, -0.6], 5, 0.8); await go; audio.play('slide'); d.mood = 'shock'; d.set({ lx: -2.6, rx: -2.6, lz: -1.2, rz: 1.2, le: 0, re: 0, lk: -1.3, rk: 0.4 }, true); H.tomo.mood = 'shock';
        await tween(0.7, k => { d.root.position.set(-0.5 + 1.35 * k, Math.sin(k * PI) * 0.55, -0.7); d.root.rotation.set(0, PI / 2 + k * 19, Math.sin(k * PI) * 0.5); }, ease.lin); d.root.rotation.set(PI / 2, 0, PI * 0.8); d.root.position.set(0.75, 0.24, -0.4); audio.play('crash', { volume: 0.7 }); shake(1.2); puff([0.8, 0.3, -0.5], 8, 1.2); scatter(); put(H.know, -0.75, 0, -1.7, 0.4, 'angry'); H.know.look = d.head; H.know.set({ rx: -2.7, re: 0, rz: 0.1 }); say(H.know, 'スピード違反！！'); await wait(0.25); C.pic(0.45); await wait(0.7);
      } },
      { t: 'まん中を歩きながら、ななめに', ng: { cause: '参道のまん中に、レッドカーペットをしいた', name: '王さまの人', teach: 'まん中は歩かず、\n軽く頭を下げて、横切る', note: 'まん中は「正中」といって、神さまの通り道とされます', pt: 34, spot: '人の列' }, async act() {
        const c = junk(group(null, [0, 0.03, 0.9])), m = part(c, G.box(1.1, 0.02, 1), 0xd81f2f, { p: [0, 0, -0.5] }), r = part(c, G.cyl(0.13, 0.13, 1.1, 14), 0xb0121f, { r: [0, 0, PI / 2] }); audio.play('slide'); audio.play('clear', { volume: 0.4 }); await tween(0.35, k => { m.scale.z = 4.4 * k + 0.01; m.position.z = -2.2 * k; r.position.set(0, 0.12, -4.4 * k); r.rotation.x = -k * 20; });
        H.crown.visible = true; const d = selfAt([0, 0.04, 0.6], PI, 'happy'); d.set({ lx: 0.1, rx: 0.1, lz: -0.75, rz: 0.75, le: -1.5, re: -1.5 }, true); await walk(d, [0, 0.04, -1.5], 0.7, { arms: 1 }); await tween(0.15, k => { d.root.rotation.y = PI * (1 - k); }); d.look = view.pos; d.set({ rx: -2.8, rz: 0.3, re: -0.3 }); H.tomo.mood = 'shock'; H.tomo.look = d.head; glide([0, 1.75, 2.0], [0, 1.0, -2.4], 0.35); say(d, 'くるしゅうない'); await wait(0.35); C.pic(0.42); await wait(0.7);
      } },
      { t: '灯ろうの上を、飛んで渡る', odd: 1, ng: { cause: '灯ろうから灯ろうへ飛んで、足をすべらせた', name: '忍びきれない人', teach: '灯ろうや石像に、のらない。\n頭を下げて、歩いて渡る', pt: 44, spot: 'こま犬' }, async act() {
        H.tomo.root.visible = false; glide([0, 2.5, 0.9], [-0.1, 1.55, -5], 0.4); const d = selfAt([0.5, 0, -0.4], PI, 'glare'); d.snappy = 30; const J = { lx: 0.9, rx: 0.9, lz: -0.5, rz: 0.5, le: -0.2, re: -0.2, lk: -0.9, rk: 0.6, bow: 0.4 }, Q = { lx: -1.2, rx: -1.2, le: -1.3, re: -1.3, lz: 0.4, rz: -0.4, lk: -1.1, rk: 0, bow: 0 };
        for (const [p, ry] of [[[1.75, 2.3, -3.6], 2.6], [[1.85, 1.9, -6.2], 1.5], [[-1.85, 1.9, -6.2], 0]]) { audio.play('whoosh'); d.set(J, true); await jump(d.root, p, 0.3, 0.9, [0, ry, 0]); audio.play('chopsticks'); d.set(Q, true); await wait(0.1); } d.look = view.pos; say(d, 'にんにん'); await wait(0.45); hush(); d.mood = 'shock'; audio.play('boing'); d.set({ lx: -2.8, rx: -2.8, lz: -1, rz: 1, le: 0, re: 0, lk: -0.6, rk: 0.6 }); let p = 0;
        await tween(0.42, k => { d.root.position.set(-1.85 + k * 0.9, 1.9 - 1.75 * k * k, -6.2 + 1.7 * k); d.root.rotation.set(k * 1.5, 0, k * 4.7); if (!p && k > 0.3) { p = 1; C.pic(0.4); } }, ease.lin); audio.play('crash'); shake(1.2); puff([-0.95, 0.3, -4.4], 9, 1.3); await wait(0.45);
      } },
      { t: 'こま犬の台で、ひと休み', odd: 1, gag: { cause: 'こま犬の台にすわって、そのまま二代目になった', name: '二代目こま犬の人' }, async act() {
        const d = selfAt([-0.9, 0, -0.6], PI + 0.4); H.tomo.root.position.set(0.6, 0, -0.6); audio.play('boing'); await jump(d.root, [-1.75, 0.6, -3.6], 0.45, 1.3, [0, 0.2, 0]); sit(d); d.set({ lx: -0.75, rx: -0.75, le: -0.35, re: -0.35, lz: 0.05, rz: -0.05 }, true); d.mood = 'happy'; audio.play('cup'); glide([-0.75, 1.75, -0.3], [-1.6, 1.62, -3.6], 0.7); await wait(0.45); audio.play('gag');
        await days(12, i => { if (i === 6) { stone(true); d.mood = 'glare'; H.junk.push(part(d.body, G.box(0.36, 0.26, 0.03), 0xe3122d, { p: [0, 0.38, 0.27], r: [-0.25, 0, 0] })); } });
        H.birds[0].position.set(-1.75, 2.13, -3.62); H.birds[0].rotation.set(0, 0.3, 0); H.birds[1].position.set(-1.3, 1.05, -3.25); put(H.know, -2.55, 0, -2.35, 2.9); put(H.tomo, -0.8, 0, -2.45, 3.6); glide([-0.95, 1.8, -0.5], [-1.68, 1.5, -3.6], 0.5); say(H.tomo, '新しいこま犬、かわいい！'); H.know.set({ bow: 0.6, lx: -1.2, rx: -1.2, le: -1.2, re: -1.2 }); await wait(0.3); audio.play('clap'); audio.play('clap', { delay: 0.35 }); await wait(1.5); hush(); await wait(0.2);
      } },
    ], late: { cause: '渡るタイミングを見失って、参道のはしに根がはえた', name: '根がはえた人', teach: '軽く頭を下げて、渡ってよい', pt: 24 },
    clean() { H.crown.visible = false; } },

  { id: 'temizu', min: 5, place: 'temizu', h: '手水の順番', kind: 'mini', bgm: 'cancan',
    tests: (() => { const seq = (...k) => c => { const i = c.mem.i ?? 0; if (i < k.length) { if (c.t > 0.5 + i * 0.35) { c.$(`.opts [data-k="${k[i]}"]`).click(); c.mem.i = i + 1; } return false; } return true; }; return { ok: seq('L', 'R', 'M', 'L', 'H'), drink: seq('L', 'R', 'D'), forget: seq('L', 'R', 'M', 'H'), order: seq('R'), shower: seq('S'), late: () => true }; })(),
    async setup() { H.ladles[2].visible = false; R.item.add(lad); lad.position.set(0, -0.02, 0.03); lad.rotation.set(0, 0, 0); lad.visible = true; say(H.know, '手水の順番、知っとるか？'); await pose(R, { p: [0.16, -0.25, -0.72], r: [-1.25, 0, 0.35], curl: 0.75, thumb: 0.8 }); await wait(0.4); },
    async play() {
      const ORDER = ['L', 'R', 'M', 'L', 'H'], B = [['L', '左手'], ['R', '右手'], ['M', '口をすすぐ'], ['H', 'ひしゃくの柄'], ['D', 'ひと口、飲む'], ['S', '頭からあびる']].sort(() => Math.random() - 0.5);
      const water = near(part(null, G.cyl(0.018, 0.026, 0.3, 8), 0x8fdcee, { flat: true, line: 0.6 })); water.visible = false; const pour = (x, y, z, h = 0.24) => { water.position.set(x, y, z); water.scale.y = h / 0.3; water.visible = true; audio.play('gulp', { count: 1 }); };
      const HOLD = { p: [0.16, -0.25, -0.72], r: [-1.25, 0, 0.35], curl: 0.75, thumb: 0.8 }, TILT = { p: [0.16, -0.12, -0.7], r: [-1.25, 0.1, 0.9], curl: 0.75, thumb: 0.8 }, OPEN = { p: [0.1, -0.3, -0.85], r: [-1.35, 0, -0.5], curl: 0.15, thumb: 0.1 }, AWAY = { p: [0.2, -0.36, -0.78], r: [-1.25, 0, 0.3], curl: 0.2 };
      const A = {
        async L() { if (lad.parent !== R.item) R.item.add(lad); pose(L, OPEN, 0.14); await pose(R, TILT, 0.14); pour(-0.09, -0.16, -0.96); await wait(0.2); water.visible = false; await pose(R, HOLD, 0.1); },
        async R() { L.item.add(lad); pose(R, OPEN, 0.14); await pose(L, TILT, 0.14); pour(0.09, -0.16, -0.96); await wait(0.2); water.visible = false; R.item.add(lad); pose(L, AWAY, 0.1); await pose(R, HOLD, 0.1); },
        async M() { await pose(L, { p: [0.0, -0.18, -0.42], r: [-0.4, 0, 0.5], curl: 0.45 }, 0.16); audio.play('gulp', { count: 2 }); await wait(0.22); pose(L, AWAY, 0.14); await wait(0.1); },
        async H() { await pose(R, { p: [0.05, -0.32, -0.72], r: [-0.15, 0, -0.05] }, 0.16); pour(0.035, -0.18, -0.66, 0.34); await wait(0.28); water.visible = false; },
      };
      let n = 0, chain = Promise.resolve(), over = false, r;
      try {
        r = await free('手水、正しい順番は？\n（全部で5回）', `<div style="display:flex;justify-content:center;gap:8px">${ORDER.map((_, i) => `<i style="width:34px;height:34px;border:4px solid var(--ink);border-radius:50%;background:#fff;display:grid;place-items:center;font-style:normal;font-size:16px">${i + 1}</i>`).join('')}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${B.map(([k, t]) => `<button data-k="${k}" style="animation:none;justify-content:center"><span style="text-align:center;padding:6px 4px">${t}</span></button>`).join('')}</div>`, 13, (el, end) => {
          el.onclick = e => {
            const b = e.target.closest('[data-k]'); if (!b || over) return; const k = b.dataset.k; audio.play('tap'); if (k !== ORDER[n]) { over = true; return end(k === 'D' || k === 'S' ? k : k === 'H' && n === 3 ? 'forget' : 'order'); }
            el.querySelectorAll('i')[n].style.background = 'var(--yel)'; n++; b.style.background = 'var(--yel)'; setTimeout(() => { b.style.background = ''; }, 160); hush(); chain = chain.then(A[k]); chain.catch(() => {}); if (n === 5) { over = true; chain.then(() => end('ok'), () => {}); }
          };
        });
        over = true; await chain;
      } finally { drop(water); }
      hush(); const teach = '左手 → 右手 → 口 →\nもう一度左手 → 柄', note = '口をつけた左手を、もう一度清める。手水がお休みの所もある';
      if (r === 'ok') { H.know.mood = H.tomo.mood = 'happy'; say(H.know, 'ぐぬぬ……完ぺきだ'); await wait(0.8); return { ok: 1 }; }
      if (r === 'D') return { ng: { cause: 'ひしゃくに口をつけて、7はい おかわりした', name: 'おかわりの人', teach: 'ひしゃくに口をつけない。\n左手に受けて、すすぐだけ', note: '飲まずに、しずかに出します', pt: 34, spot: '水の中' }, async act() { for (let i = 0; i < 3; i++) { await pose(R, { p: [0.03, -0.12, -0.36], r: [-0.55, 0, 0.15] }, 0.14); audio.play('gulp', { count: 2 }); await wait(0.22); await pose(R, { p: [0.12, -0.28, -0.8], r: [-1.35, 0, 0.3] }, 0.12); if (!i) { H.know.mood = H.tomo.mood = 'shock'; H.know.look = H.tomo.look = view.pos; } } say(H.tomo, 'おいしいの……？'); await wait(0.8); } };
      if (r === 'S') return { ng: { cause: '手水を頭からあびて、ととのった', name: 'ととのった人', teach, note: '手水は、手と口を清める所', pt: 42, spot: '水の中' }, async act() {
        R.root.visible = L.root.visible = false; await hop([TX + 0.1, 1.6, -1.3], [TX, 1.15, -4.4], 0.25); const d = selfAt([TX, 0, -3.95], 0, 'calm'), l = ladle(), foam = group(d.head); d.arms[1].hand.add(l); H.junk.push(l, foam); l.position.set(0, -0.1, 0.05); l.rotation.set(PI, 0, 0); for (const [x, y, z, k] of [[0, 0.3, 0.05, 0.14], [-0.15, 0.24, 0.05, 0.11], [0.15, 0.25, 0.05, 0.12], [0.05, 0.42, 0.02, 0.1]]) part(foam, G.sphere(k, 10), 0xffffff, { p: [x, y, z] }); d.snappy = 22; H.know.look = H.tomo.look = d.head;
        for (let i = 0; i < 3; i++) { d.set({ rx: -2.9, re: -0.9, rz: -0.1, lx: -2.6, le: -1.2, lz: 0.2 }); await wait(0.14); audio.play('gulp', { count: 1 }); audio.play('whoosh', { volume: 0.5 }); debris([TX, 1.95, -3.7], 12, 2.2, [0x8fdcee, 0xc9f0f8, 0xffffff], 0.4); d.set({ re: -1.5 }); H.know.mood = H.tomo.mood = 'shock'; await wait(0.25); } d.set({ rx: 0.2, re: -0.3, lx: -0.4, le: -1.6, lz: -0.6 }); d.mood = 'happy'; d.look = view.pos; puff([TX, 2.0, -3.8], 8, 0.9); say(d, 'ふぅ〜〜……'); await wait(0.3); C.pic(0.42); await wait(0.7);
      } };
      if (r === 'timeout') return { ng: { cause: 'ひしゃくを持って、水にうつる自分に見とれた', name: '水鏡の人', teach, note, pt: 26 }, async act() { await glide([TX, 1.35, -3.6], [TX, 0.7, -5], 0.5); audio.play('twinkle'); await wait(0.5); } };
      return { ng: r === 'forget' ? { cause: '口にふれた左手を、そのままにした', name: 'あと一手の人', teach, note, pt: 22 } : { cause: '手水の順番がこんがらかり、ふりだしにもどった', name: 'すごろくの人', teach, note, pt: 28 }, async act() { audio.play('gag', { volume: 0.5 }); H.know.mood = 'happy'; say(H.know, r === 'forget' ? 'おしい！ あと1回！' : 'ちがう、ちがーう！'); for (let i = 0; i < 4; i++) { await pose(R, { p: [i % 2 ? -0.1 : 0.22, -0.2, -0.75], r: [-1.2, 0, i % 2 ? -0.8 : 1.1] }, 0.12); audio.play('gulp', { count: 1 }); puff([TX + (i % 2 ? -0.3 : 0.3), 0.95, -4.6], 4, 0.5); } await wait(0.3); } };
    }, clean() { drop(lad); H.ladles[2].visible = true; } },

  { id: 'saki', min: 9, place: 'juyo', h: 'おまいりの前のお守り', q: 'おまいりは、まだ。\nでも、お守りはガラガラ！',
    async setup() { sleepMiko(true); H.know.root.visible = false; await wait(0.15); say(H.miko, 'むにゃ……いらっしゃい……'); await wait(0.3); },
    opts: [
      { t: 'お守りは、あとにする', ok: 1, async act() { hush(); await hop([3.0, 1.7, -4.5], [0.4, 2.3, -13], 0.4); put(H.tomo, 1.75, 0, -7.9, 0.35, 'happy'); H.tomo.look = view.pos; H.tomo.set({ lx: -2.7, le: -0.1, lz: -0.3 }); say(H.tomo, '先に、おまいりだね！'); await wait(1.0); } },
      { t: '今のうちに、いただく', ng: { cause: '神さまにあいさつする前に、おみやげをもらった', name: '先取りの人', teach: 'まず、おまいり。\nお守りは、そのあと', note: '先におまいりしてから受けるのが礼儀（神田明神の案内）', pt: 30, spot: 'おみくじの筒' }, async act() {
        hush(); await glide([JX + 0.15, 1.5, -5.4], [JX + 0.35, 0.95, -7.3], 0.3); await pose(R, { p: [0.08, -0.17, -1.0], r: [-1.6, 0, 0.2], curl: 0.2 }, 0.2); audio.play('bag', { volume: 0.6 }); holdMamo(); await pose(R, { p: [0.14, -0.14, -0.72], r: [-0.4, 0, 0.1], curl: 0.6, thumb: 0.9 }, 0.2);
        sleepMiko(false); H.miko.mood = 'glare'; audio.play('boing'); shake(0.4); await glide([JX + 0.1, 1.5, -5.6], [JX + 0.2, 1.45, -7.9], 0.2); say(H.miko, 'おまいりは、おすみですか？'); await wait(1.2);
      } },
      { t: '20個、まとめて首にかける', odd: 1, ng: { cause: 'お守りを20個かけて、首が回らなくなった', name: '守られすぎの人', teach: 'まず、おまいり。\nお守りは、大切にできる数を', note: 'いくつ持ってもよいけれど、そまつにしないこと（神田明神）', pt: 40 }, async act() {
        hush(); flash('#1a1410', 1); cut([JX - 0.1, 1.55, -2.2], [JX - 0.1, 1.05, -5.6]); const d = selfAt([JX - 0.35, 0, -5.4], 0, 'happy'), g = group(d.body, [0, 0.5, 0]); H.junk.push(g); sleepMiko(false); H.miko.mood = 'shock'; H.miko.look = d.head; d.set({ lx: -0.6, rx: -0.6, lz: -0.9, rz: 0.9, le: -0.8, re: -0.8 }); const Cc = [0xe3122d, 0x1457d6, 0xf2c230, 0x0c9a43, 0xf27fa6, 0x6a3f9a];
        for (let i = 0; i < 20; i++) { const a = (i * 2.4) % 6.28, ring = i / 20, q = group(g, [Math.sin(a) * (0.3 + ring * 0.2), -0.12 - ring * 0.18 + (i % 3) * 0.12, Math.cos(a) * (0.27 + ring * 0.16)], [0, a, ((i * 5) % 5 - 2) * 0.12]); part(q, G.box(0.15, 0.2, 0.05), Cc[i % 6]); part(q, G.box(0.06, 0.12, 0.054), 0xfffdf5, { line: 0.3 }); audio.play(i % 2 ? 'cup' : 'chopsticks', { volume: 0.7 }); d.root.position.y = -0.012 * i; d.root.scale.set(1 + i * 0.008, 1 - i * 0.012, 1 + i * 0.008); d.root.rotation.z = Math.sin(i * 1.8) * 0.004 * i; if (i === 11) d.mood = 'shock'; await wait(0.055); }
        say(d, 'お、おもい……'); C.pic(0.5); audio.play('slide'); await tween(0.6, k => { d.root.rotation.z = Math.sin(k * 12) * 0.12; }); await tween(0.3, k => { d.root.rotation.x = 1.5 * k; d.root.position.y = -0.2 + 0.4 * k; }, ease.in); hush(); audio.play('crash'); shake(1.3); puff([JX - 0.35, 0.3, -4.6], 9, 1.3); await wait(0.45);
      } },
      { t: 'おみくじの筒を、ふりまくる', odd: 1, ng: { cause: 'おみくじの棒を、100本ぶちまけた', name: '花火の人', teach: 'まず、おまいり。\nおみくじは、そのあと', note: '引き方は、神社によってちがいます', pt: 40 }, async act() {
        hush(); flash('#1a1410', 1); cut([JX - 0.1, 1.6, -2.0], [JX - 0.1, 1.35, -5.8]); const d = selfAt([JX - 0.35, 0, -5.5], 0, 'happy'), t = group(d.arms[1].hand, [0, -0.02, 0.1]); H.junk.push(t); part(t, G.cyl(0.11, 0.11, 0.42, 6), 0xe3122d); for (const y of [-0.2, 0.2]) part(t, G.cyl(0.12, 0.12, 0.05, 6), 0xf2c230, { p: [0, y, 0] }); d.snappy = 45; audio.setTempo(1.4); audio.bgm('cancan');
        for (let i = 0; i < 9; i++) { d.set({ lx: i % 2 ? -2.6 : -1.3, rx: i % 2 ? -2.6 : -1.3, le: -0.7, re: -0.7, lz: 0.35, rz: -0.35, bow: i % 2 ? -0.15 : 0.2 }); audio.play('chopsticks'); if (i === 5) { sleepMiko(false); H.miko.look = d.head; } await wait(0.085); }
        const S2 = Array.from({ length: 26 }, () => junk(part(null, G.box(0.035, 0.44, 0.018), 0xe8c48e, {}))); H.miko.mood = 'shock'; d.mood = 'shock'; d.set({ lx: -2.8, rx: -2.8, lz: -0.6, rz: 0.6 }); audio.play('launch'); shake(1.2); flash('#fff', 0.6); let p = 0;
        await tween(1.2, k => { S2.forEach((s, i) => { const u = k * 1.2, a = i * 2.4, v = 0.4 + (i % 5) * 0.24; s.position.set(JX - 0.35 + Math.cos(a) * v * u * 1.5, Math.max(0.05, 1.9 + (4.4 + (i % 4)) * u - 5.4 * u * u), -5.3 + Math.sin(a) * v * u * 1.1 + 0.4 * u); s.rotation.set(u * (8 + i % 5), a, u * (6 + i % 4)); }); if (!p && k > 0.3) { p = 1; C.pic(0.45); } }, ease.lin);
        H.junk.push(part(H.miko.head, G.box(0.035, 0.44, 0.018), 0xe8c48e, { p: [0.1, 0.42, 0], r: [0, 0, -0.35] })); audio.play('step'); d.root.position.x = JX - 0.6; say(H.miko, 'お、起きてます！！'); await wait(0.9);
      } },
    ], late: { cause: 'お守りの前で、色を決められず日がくれた', name: '決められない人', teach: 'まず、おまいり。\nお守りは、そのあと', pt: 22 },
    clean() { drop(mamo); } },

  { id: 'retsu', min: 12, place: 'sando', h: 'すいている、はし', q: '大行列。はしは、ガラガラ。\nはしから、おまいりできる？',
    async setup() { await hop([0, 1.8, -1.5], [0.05, 1.3, -6]); say(H.know, 'まだまだ、かかるぞ'); },
    opts: [
      { t: 'できる', ok: 1, async act() { hush(); put(H.kan, 1.0, 0.72, -12.75, 0); H.kan.look = view.pos; await hop([1.85, 1.6, -8.6], [1.1, 1.75, -12.7], 0.4); H.kan.mood = 'happy'; H.kan.set({ rx: -1.5, re: -0.2, rz: 0.5 }); say(H.kan, 'はしからも、どうぞどうぞ！'); await wait(1.1); } },
      { t: 'できない。まん中が正式', ng: { cause: 'まん中にこだわって、三日三晩ならんだ', name: 'まじめすぎる人', teach: '混んでいる時は、\nはしからでもよい', note: '神社本庁の案内より。列の作り方は、その神社に合わせて', pt: 26, spot: '人の列' }, async act() {
        hush(); H.know.root.visible = false; flash('#1a1410', 1); cut([1.0, 1.75, -0.9], [0.1, 1.25, -4.6]); const d = selfAt([0.1, 0, -3.8], 0.5, 'calm'); d.look = view.pos; const beard = part(d.head, G.cone(0.17, 0.5, 10), 0x8d8a86, { p: [0, -0.34, 0.16], r: [PI, 0, 0] }); beard.visible = false; H.junk.push(beard); say(d, 'まん中が、いいもん'); await wait(0.6); hush();
        await days(13, i => { H.mobs.forEach((m, j) => { m.position.y = (i + j) % 2 * 0.05; }); if (i === 4) { d.mood = 'sleepy'; d.set({ tilt: 0.25 }); } if (i === 7) { beard.visible = true; H.birds[0].position.set(0.1, 1.86, -3.8); } }); beard.scale.setScalar(1.25); say(d, 'まだ、かのう……'); C.pic(0.45); await wait(0.9); d.root.visible = false; H.birds[0].position.set(-1.5, 0, -2.6);
      } },
      { t: 'できるけど、ご利益は半分', ng: { cause: 'ご利益に、かってに半額シールをはった', name: '半額の人', teach: 'はしからでも、\n同じおまいり', note: '混んでいる時は、はしからでもよい（神社本庁の案内）', pt: 28, spot: 'おみこし' }, async act() {
        hush(); put(H.kan, 0.75, 0.72, -12.6, 0.1); H.kan.look = view.pos; await hop([1.55, 1.75, -9.6], [0.85, 1.95, -12.6], 0.3); const mk = () => junk(paper(0.56, 0.4, '半額', 0, { bg: '#ffd800' })), P3 = [[1.75, 1.9, -12.83, 0.2], [0.35, 2.75, -12.55, -0.25], [1.3, 2.75, -12.55, 0.15]];
        for (const [x, y, z, a] of P3) { const s = mk(); s.rotation.z = a; audio.play('whoosh', { volume: 0.5 }); await toss(s, [1.5, 1.4, -10.4], [x, y, z], 0.13, 0.05, 0); audio.play('clap'); shake(0.3); } const h = paper(0.42, 0.3, '半額', 0, { bg: '#ffd800' }); H.kan.head.add(h); H.junk.push(h); h.position.set(0.02, 0.27, 0.25); h.rotation.set(-0.35, 0, 0.12); audio.play('clap'); audio.play('boing'); shake(0.5); H.kan.mood = 'shock'; await wait(0.3); C.pic(0.4); say(H.kan, 'スーパーじゃ、ありません！'); await wait(1.0);
      } },
      { t: '後ろから、さい銭を投げる', odd: 1, ng: { cause: '前の人のフードに、さい銭が860円たまった', name: '遠投の人', teach: 'さい銭は、前まで行って、\nていねいに入れる', note: '混んでいる時は、はしからでもよい（神社本庁の案内）', pt: 38 }, async act() {
        hush(); R.item.add(coin); coin.visible = true; coin.position.set(0, 0.08, 0.03); await pose(R, { p: [0.3, 0.1, -0.5], r: [0.2, 0, -0.3], curl: 0.6 }, 0.2); audio.play('whoosh'); pose(R, { p: [0.05, -0.1, -0.9], r: [-1.5, 0, 0.2], curl: 0.1 }, 0.12); coin.visible = false; const h = H.hood.getWorldPosition(new V3()), M = [];
        for (let i = 0; i < 9; i++) { const c = newCoin(i); M.push(c); toss(c, [0.3, 1.5, -2.2], [h.x + ((i * 5) % 7 - 3) * 0.035, h.y + 0.04 + (i % 3) * 0.03, h.z + 0.02 + (i % 2) * 0.05], 0.4, 0.9).then(() => { audio.play('glass', { volume: 0.7 }); H.know.set({ bow: 0.12 }); }, () => {}); await wait(0.1); }
        await wait(0.45); dropHands(0.1); const g = group(H.know.body, [0, 0.62, -0.27]); H.junk.push(g); for (let i = 0; i < 26; i++) { const q = 0.17 * (1 - i / 34); part(g, G.cyl(0.06, 0.06, 0.018, 12), COINS[i % 3], { p: [Math.sin(i * 2.4) * q, i * 0.012, Math.cos(i * 2.4) * q * 0.7 - 0.03], r: [i % 3 * 0.4, 0, i % 2 * 0.5], line: 0.7 }); } M.forEach(drop); glide([0.0, 1.95, -2.9], [0.45, 1.5, -5], 0.35); await tween(0.35, k => { H.know.root.rotation.y = PI + k * 1.75; }); H.know.look = view.pos; H.know.mood = 'angry'; say(H.know, 'だれだ！ フードが重い！'); await wait(0.25); C.pic(0.4); await wait(0.7);
      } },
      { t: '「すみません」で、前へ出る', odd: 1, ng: { cause: '「すみません」を14回言って、14人ぬかした', name: 'すみませんの人', teach: '列には、割りこまない。\nはしは、だれでもどうぞ', note: '混んでいる時は、はしからでもよい（神社本庁の案内）', pt: 38, spot: '人の列' }, async act() {
        hush(); H.know.root.visible = false; lineUp(); let n = 0; const side = i => (i % 2 ? 1 : -1); await tween(1.7, k => {
          const z = -2.3 - 6.6 * k; view.pos.set(Math.sin(k * 22) * 0.1, 1.55, z); view.look.set(Math.sin(k * 22 + 0.6) * 0.35, 1.3, z - 3); H.mobs.forEach((m, i) => { const d = THREE.MathUtils.clamp((m.position.z - z + 1.3) / 0.9, 0, 1), q = d * d; m.position.x = LINE(i)[0] + side(i) * q * 0.55; m.rotation.z = side(i) * q * 1.35; m.position.y = q * 0.12; });
          if (k > n * 0.16) { n++; say(at(side(n) * 0.3, 1.75, z - 1.6), 'すみません！'); audio.play('boing', { volume: 0.5 }); audio.play('step'); shake(0.45); }
        }, ease.lin); hush(); cut([0.1, 2.3, -9.3], [0, 0.45, -5.6]); flash('#1a1410', 0.8); audio.play('crash', { volume: 0.5 }); shake(0.6); for (const i of [0, 3, 4, 7]) puff([LINE(i)[0] * 2, 0.4, LINE(i)[2]], 3, 0.8); await wait(0.25); C.pic(0.5); await wait(0.6);
      } },
      { t: '人の頭の上を、泳いで行く', odd: 1, gag: { cause: '人の上を泳いでいたら、おみこしとして町を3周した', name: 'おみこしの人' }, async act() {
        hush(); H.know.root.visible = H.tomo.root.visible = false; lineUp(); const d = selfAt([0, 2.02, -3.9], 0, 'happy'); d.snappy = 30; d.root.rotation.set(...PRONE); flash('#1a1410', 1); cut([0.85, 3.5, -1.9], [0, 1.9, -5.6]); let t = 0; const swim = onFrame(dt => { t += dt; const a = t * 9; d.set({ lx: -1.6 - Math.sin(a) * 1.4, rx: -1.6 + Math.sin(a) * 1.4, le: -0.1, re: -0.1, lk: Math.sin(a * 2) * 0.4, rk: -Math.sin(a * 2) * 0.4 }); }); audio.play('whoosh'); H.lively = 0.5;
        try { await tween(1.1, k => { d.root.position.set(0, 2.05 + Math.sin(k * 18) * 0.05, -3.9 - 2.0 * k); }, ease.lin); } finally { swim(); } audio.setTempo(1.3); audio.bgm('cancan'); audio.play('gag'); H.lively = 0.9; const g = junk(group(null)); part(g, G.box(1.0, 0.1, 0.9), 0x2a2422); part(g, G.box(1.06, 0.05, 0.96), 0xf2c230, { p: [0, 0.07, 0] }); part(g, G.sphere(0.36, 16), 0x6a3f9a, { p: [0, 0.14, 0], s: [1.1, 0.3, 1] }); for (const s of [-1, 1]) { part(g, G.cyl(0.05, 0.05, 3.6, 10), 0x9a5b32, { p: [s * 0.4, -0.06, 0], r: [PI / 2, 0, 0] }); for (const z of [-1, 1]) part(g, G.sphere(0.07, 10), 0xf2c230, { p: [s * 0.5, 0.14, z * 0.44] }); }
        flash('#fff', 0.8); d.root.rotation.set(0, 0, 0); sit(d); d.set({ lx: -2.8, rx: -2.8, lz: -0.6, rz: 0.6, le: -0.2, re: -0.2 }); d.look = view.pos; H.mobs.forEach(m => { m.rotation.y = 0.08; }); cut([0.7, 2.6, 0.6], [0, 2.0, -4.6]); glide([0.45, 2.35, 2.2], [0, 1.95, -3.4], 1.4); const z0 = H.mobs.map((m, i) => LINE(i)); for (let i = 0; i < 3; i++) { say(at(i % 2 ? 0.5 : -0.5, 2.8, -4), 'わっしょい！'); audio.play('clap'); shake(0.4); await tween(0.5, k => { const u = (i + k) / 3, x = Math.sin(u * PI * 2) * 0.55, z = u * 2.3; H.mobs.forEach((m, j) => { m.position.x = z0[j][0] * 0.9 + x; m.position.z = z0[j][2] + z; }); const y = 1.88 + Math.abs(Math.sin(k * PI * 2)) * 0.2, a = Math.sin(k * PI * 2) * 0.1; g.position.set(x, y, -5.6 + z); d.root.position.set(x, y - 0.4, -5.65 + z); g.rotation.z = d.root.rotation.z = a; }, ease.lin); } await wait(0.1);
      } },
    ], late: { cause: '列の後ろで足ぶみして、参道に穴をほった', name: '足ぶみの人', teach: '混んでいる時は、\nはしからでもよい', pt: 22 }, clean() { drop(coin); } },

  { id: 'saisen', min: 38, place: 'haiden', h: 'さい銭の金額', q: 'さい銭は、\nいくらが正しい？',
    async setup() { await homeCam('haiden', 0.2); R.item.add(coin); coin.visible = true; coin.position.set(0, 0.1, 0.03); coin.rotation.set(PI / 2, 0, 0); await pose(R, { p: [0.12, -0.2, -0.75], r: [-0.8, 0, 0.2], curl: 0.6, thumb: 0.8 }); },
    opts: [
      { t: '決まりはない', ok: 1, async act() { await glide([0, 1.6, -9.3], [0, 1.0, -11.6], 0.35); await pose(R, { p: [0.04, -0.12, -0.95], r: [-1.3, 0, 0.1], curl: 0.2 }, 0.2); coin.visible = false; const c = newCoin(); audio.play('slide', { volume: 0.4 }); await toss(c, [0.05, 1.3, -10.3], [0.05, 0.76, -11.1], 0.2, 0.05); await tween(0.15, k => { c.position.set(0.05, 0.76 - k * 0.2, -11.1 - k * 0.2); }); audio.play('glass'); drop(c); H.kan.mood = 'happy'; H.kan.set({ bow: 0.35 }); await wait(0.5); H.kan.set({ bow: 0 }); } },
      { t: '5円。ご縁があるから', ng: { cause: '5円玉がなくて、神主さんに両替をたのんだ', name: '両替の人', teach: '金額に、決まりはない。\n大事なのは、気持ち', note: '5円＝ご縁は、ただのごろ合わせ（神社本庁の案内）', pt: 24, spot: 'さい銭箱' }, async act() {
        coin.visible = false; R.item.add(bills); bills.visible = true; bills.position.set(0, 0.05, 0.02); bills.scale.setScalar(0.9); bills.children.forEach((b, i) => { b.visible = i === 1; }); await glide([0.45, 1.65, -9.7], [0.85, 1.75, -12.7], 0.35); H.kan.look = view.pos; await pose(R, { p: [0.13, -0.24, -0.9], r: [-0.7, 0, 0.15] }, 0.2); say(at(0.5, 1.15, -10.6), '5円に、くずせます？'); await wait(0.85); H.kan.mood = 'glare'; say(H.kan, '……銀行じゃ、ないので'); await wait(1.1);
      } },
      { t: '高いほど、よく効く', ng: { cause: 'さい銭に3万円入れて、領収書をたのんだ', name: '領収書の人', teach: '金額に、決まりはない。\n大事なのは、気持ち', note: 'さい銭は、感謝をあらわす、おそなえ（神社本庁の案内）', pt: 34, spot: 'さい銭箱' }, async act() {
        coin.visible = false; R.item.add(bills); bills.visible = true; bills.position.set(0, 0.05, 0.02); bills.scale.setScalar(1); audio.play('envelope'); await pose(R, { p: [0.06, -0.06, -0.62], r: [-0.3, 0, 0.1] }, 0.2); H.kan.mood = H.know.mood = H.tomo.mood = 'shock'; H.kan.look = H.know.look = H.tomo.look = view.pos; audio.play('twinkle'); await wait(0.45); C.pic(0.45); await glide([0, 1.6, -9.6], [0, 1.0, -11.5], 0.3); await pose(R, { p: [0.03, -0.14, -1.0], r: [-1.6, 0, 0.1] }, 0.18); bills.visible = false; audio.play('bag'); dropHands(0.15); await homeCam('haiden', 0.25); say(at(0, 0.95, -9.6), '領収書、ください'); await wait(0.9); say(H.kan, '出ません！！'); shake(0.5); await wait(0.8);
      } },
      { t: 'いくらでも、全力投球', odd: 1, ng: { cause: 'さい銭の全力投球で、神主さんのぼうしを飛ばした', name: '開幕投手の人', teach: '投げ入れる時も、\nていねいに', note: 'おそなえや、おはらいの意味があるともいわれます', pt: 40 }, async act() {
        await pose(R, { p: [0.32, 0.18, -0.55], r: [0.4, 0, -0.4], curl: 0.8 }, 0.3); await wait(0.15); audio.play('whoosh'); pose(R, { p: [0.0, -0.16, -0.95], r: [-1.1, 0, 0.3], curl: 0.1 }, 0.1).then(() => dropHands(0.2)).catch(() => {}); coin.visible = false; const c = newCoin(); c.scale.setScalar(1.6); glide([0.15, 1.75, -7.7], [0.45, 1.75, -12], 0.25); H.kan.look = H.know.look = c;
        const e = H.eboshi.getWorldPosition(new V3()), P2 = [[0, 1.6, -8.6], [0, 0.8, -11.0], [-1.7, 2.6, -12.8], [0, 3.2, -11.5], [e.x - 0.1, e.y + 0.2, e.z + 0.15]]; for (let i = 1; i < P2.length; i++) { await toss(c, P2[i - 1], P2[i], 0.15, 0.08); audio.play(['', 'step', 'chopsticks', 'bell', 'boing'][i]); shake(0.35); if (i === 3) move(H.suzu, { r: [0, 0, 0.5] }, 0.1).catch(() => {}); }
        audio.play('whoosh'); H.kan.mood = 'shock'; jump(H.eboshi, [0.55, 1.35, 0.2], 0.9, 0.9, [3, 0, -9]).catch(() => {}); toss(c, P2[4], [2, 0.1, -9.5], 0.5, 1).catch(() => {}); await wait(0.3); C.pic(0.36); H.kan.set({ lx: -2.8, rx: -2.8, le: -0.9, re: -0.9 }); H.tomo.mood = 'shock'; H.tomo.look = H.kan.head; await wait(0.55); H.suzu.rotation.set(0, 0, 0);
      } },
      { t: 'お金より、自分を入れる', odd: 1, ng: { cause: '「わたしがご縁です」と、さい銭箱に自分を入れた', name: 'ご縁の人', teach: 'さい銭箱に入るのは、\nさい銭だけ', note: '金額に決まりはない。大事なのは気持ち（神社本庁の案内）', pt: 44, spot: 'さい銭箱' }, async act() {
        coin.visible = false; R.root.visible = false; flash('#1a1410', 1); cut([-0.9, 1.75, -7.2], [0, 1.05, -11.1]); const d = selfAt([0, 0, -9.3], PI, 'happy'); d.snappy = 30; H.kan.look = H.tomo.look = H.know.look = d.head; H.box.rotation.x = -1.5; audio.play('doorSlide', { volume: 0.6 }); await walk(d, [0, 0, -10.0], 0.3); d.set({ lx: -2.9, rx: -2.9, le: 0, re: 0 }, true); audio.play('whoosh');
        await tween(0.45, k => { d.root.position.set(0, 1.85 * k + Math.sin(k * PI) * 0.9, -10.0 - 1.2 * k); d.root.rotation.set(-PI * k, PI, 0); }, ease.lin); audio.play('crash', { volume: 0.7 }); audio.play('glass'); shake(1); debris([0, 1.0, -11.0], 12, 5, COINS, 0.3); d.root.position.set(0, 1.62, -11.2); H.kan.mood = H.tomo.mood = H.know.mood = 'shock';
        glide([-0.55, 1.65, -7.6], [0, 1.15, -11.1], 0.6); await tween(0.9, k => { d.set({ lk: Math.sin(k * 26) * 0.9, rk: -Math.sin(k * 26) * 0.9 }, true); H.box.rotation.x = -1.5 + Math.sin(k * 26) * 0.05; }); d.set({ lk: 0.9, rk: -0.9 }); say(H.kan, 'おことわりします！'); await wait(0.2); C.pic(0.5); await wait(0.7); H.box.rotation.x = 0;
      } },
    ], late: { cause: 'さいふの底の5円玉を、10分さがしつづけた', name: '小銭をほる人', teach: '金額に、決まりはない', pt: 22 },
    clean() { drop(coin); drop(bills); bills.children.forEach(b => { b.visible = true; }); H.eboshi.position.set(0, 0.2, -0.05); H.eboshi.rotation.set(0, 0, 0); H.box.rotation.set(0, 0, 0); } },

  { id: 'hairei', min: 40, place: 'haiden', h: 'おまいりの順番と、祈る時', kind: 'mini', bgm: 'cancan',
    tests: (() => { const Y = 560, seq = k => c => { const m = c.mem; m.i ??= 0; m.t ??= 0.6; if (m.i >= k.length) return true; if (c.t < m.t) return false; const s = k[m.i]; if (!m.dn) { c.down(c.big, { clientX: 190, clientY: Y }); m.dn = 1; m.t = c.t + (s === 'p' ? 0.75 : 0.05); return false; } if (s === 'b') c.move({ clientX: 190, clientY: Y + 100 }); c.up({ clientX: 190, clientY: s === 'b' ? Y + 100 : Y }); m.dn = 0; m.i++; m.t = c.t + 0.4; return false; }; return { ok: seq('bbccpb'), encore: seq('bbccc'), bows: seq('bbb'), early: seq('bbp'), forget: seq('bbccb'), first: seq('c'), late: () => true }; })(),
    async setup() {
      await glide([0, 1.62, -9.7], [0, 1.6, -12.5], 0.3); pose(L, { p: [0.05, -0.2, -0.86], r: [-0.5, 0, 0.3], curl: 0.95 }, 0.16); await pose(R, { p: [0.05, -0.04, -0.86], r: [-0.5, 0, 0.3], curl: 0.95, thumb: 0.9 }, 0.16);
      for (let i = 0; i < 2; i++) { audio.play('bell', { volume: 0.5 }); audio.play('glass'); await tween(0.2, k => { const a = Math.sin(k * PI * 2) * 0.2; H.rope.rotation.z = a; H.suzu.rotation.z = -a * 1.5; R.root.position.x = 0.05 + a * 0.3; L.root.position.x = -0.05 + a * 0.3; }); } H.rope.rotation.z = H.suzu.rotation.z = 0; dropHands(0.12); say(H.kan, 'さあおまいりくださいどうぞどうぞ！'); H.kan.talk = 1.2; await homeCam('haiden', 0.3); await wait(0.6); hush();
    },
    async play() {
      const SEQ = 'bbccpb', K = { b: 'おじぎ', c: 'パン！', p: '祈る' }; let n = 0, over = false, chain = Promise.resolve(), y0 = null, held = 0;
      const r = await free('おまいりの順番は？\n祈るのは、いつ？', `<div style="display:flex;justify-content:center;gap:6px">${[1, 2, 3, 4, 5, 6].map(t => `<i style="width:50px;height:42px;border:4px solid var(--ink);border-radius:8px;background:#fff;display:grid;place-items:center;font-style:normal;font-size:13px">${t}</i>`).join('')}</div><button class="big" style="min-height:158px;font-size:21px;line-height:1.55;touch-action:none"><span style="text-align:left;flex:none">↓ なぞる … おじぎ<br>ポン … 手を打つ<br>長押し … 祈る</span></button>`, 12, (el, end) => {
        const b = el.querySelector('.big'), dots = el.querySelectorAll('i'), done = v => { over = true; chain.then(() => end(v), () => {}); };
        const act = { b: () => bow(0.1, 0.13), c: () => clap(0.05), p: async () => { audio.play('twinkle', { volume: 0.5 }); await palms(0.03, 0.1); await wait(0.2); } };
        const hit = k => {
          if (over) return; if (SEQ[n] !== k) return done(k === 'p' ? 'early' : k === 'c' ? (n < 2 ? 'first' : 'encore') : n === 4 ? 'forget' : 'bows');
          dots[n].style.background = 'var(--yel)'; dots[n].textContent = K[k]; n++; hush(); chain = chain.then(act[k]); chain.catch(() => {}); if (n === 6) done('ok');
        };
        const off = onFrame(dt => { if (y0 === null) return; held += dt; if (held > 0.5) { y0 = null; b.classList.remove('on'); hit('p'); } });
        const down = e => { e.preventDefault(); y0 = e.clientY; held = 0; b.classList.add('on'); }, mv = e => { if (y0 !== null && e.clientY - y0 > 30) { y0 = null; b.classList.remove('on'); hit('b'); } }, up = () => { b.classList.remove('on'); if (y0 !== null) { y0 = null; hit('c'); } };
        b.addEventListener('pointerdown', down); b.addEventListener('contextmenu', e => e.preventDefault()); const lost = () => { y0 = null; b.classList.remove('on'); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', lost); return () => { off(); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', lost); };
      });
      over = true; await chain; hush(); const teach = '二礼 → 二拍手 →\n祈る → 一礼', note = '四拍手など、ちがう神社もある。そこの案内のとおりに';
      if (r === 'ok') { H.kan.mood = 'happy'; H.kan.set({ bow: 0.5 }); say(H.kan, 'おみごと！'); dropHands(); await wait(0.7); H.kan.set({ bow: 0 }); return { ok: 1 }; }
      if (r === 'timeout') return { ng: { cause: '神さまの前で、頭がまっ白になった', name: 'まっ白の人', teach, note, pt: 28 }, async act() { flash('#fff', 1); await wait(0.25); H.kan.look = view.pos; say(H.kan, '……もしもし？'); await wait(0.9); } };
      const side = () => { dropHands(0.1); flash('#1a1410', 1); cut([-2.0, 1.7, -7.7], [-0.1, 1.05, -10.7]); H.tomo.root.position.x = -1.9; const d = selfAt([0, 0, -10.15], PI, 'glare'); H.kan.look = d.head; H.kan.mood = 'shock'; return d; };
      if (r === 'forget') return { ng: { cause: '順番に集中しすぎて、祈るのをわすれた', name: '手ぶらの人', teach, note: '手を打ったあと、両手を合わせたまま祈る', pt: 26 }, async act() { const d = side(); d.set({ bow: 0.9 }); await wait(0.3); d.set({ bow: 0 }); d.mood = 'happy'; await tween(0.25, k => { d.root.rotation.y = PI * (1 - k); }); await walk(d, [-0.5, 0, -9.2], 0.4); d.mood = 'shock'; audio.play('boing'); d.set({ lx: -2.6, rx: -2.6, le: -1.9, re: -1.9, lz: -0.4, rz: 0.4 }); d.look = view.pos; say(d, '……あっ！ 願いごと！'); await wait(0.25); C.pic(0.42); await wait(0.8); d.root.visible = false; } };
      if (r === 'early') return { ng: { cause: '手を打つ前に、願いごとを38個言いおわった', name: 'フライングの人', teach, note: '手を打ったあと、両手を合わせたまま祈る', pt: 28 }, async act() { const d = side(); d.root.rotation.y = PI + 1.35; d.mood = 'calm'; d.snappy = 30; d.set({ lx: -1.2, rx: -1.2, le: -1.3, re: -1.3, lz: 0.35, rz: -0.35, bow: 0.2 }); for (const s of ['健康で、宝くじで', 'やせて、モテて', 'ねこも、かいたくて']) { say(d, s); audio.play('tickFast'); audio.play('tickFast', { delay: 0.15 }); await wait(0.42); } H.kan.mood = 'glare'; say(H.kan, '長い！ まだ早い！'); shake(0.5); await wait(0.9); d.root.visible = false; } };
      if (r === 'bows') return { ng: { cause: 'おじぎが止まらず、さい銭箱をドラムにした', name: 'ヘドバンの人', teach, note, pt: 34, spot: 'さい銭箱' }, async act() {
        const d = side(); d.snappy = 60; audio.setTempo(1.5); audio.bgm('cancan'); for (let i = 0; i < 9; i++) { d.set({ bow: 1.25, lx: 0.8, rx: 0.8 }); await wait(0.09); audio.play('step'); audio.play('glass', { volume: 0.6 }); shake(0.55); H.box.position.y = 0.76; if (i === 6) C.pic(0.5); await wait(0.04); H.box.position.y = 0.7; if (i < 8) { d.set({ bow: -0.1 }); await wait(0.09); } } puff([0, 1.0, -10.9], 7, 0.9); await wait(0.35); d.root.visible = false;
      } };
      return { ng: r === 'encore' ? { cause: '拍手が止まらず、アンコールになった', name: 'アンコールの人', teach, note, pt: 34 } : { cause: 'いきなり拍手して、ライブが始まった', name: 'オープニングの人', teach, note, pt: 34 }, async act() {
        dropHands(0.1); flash('#1a1410', 1); H.know.root.visible = H.tomo.root.visible = H.kan.root.visible = false; cut([0.35, 2.15, -12.5], [0, 1.25, -8]); const d = selfAt([0, 0, -9.7], PI, 'happy'); d.snappy = 40; d.look = view.pos; H.mobs.forEach((m, i) => { m.position.set((i % 5 - 2) * 0.62, 0, -8.2 + (i > 4 ? 0.8 : 0)); m.rotation.y = PI; }); H.lively = 1.2; audio.setTempo(1.4); audio.bgm('cancan'); say(at(0.3, 2.0, -8), r === 'encore' ? 'アンコール！ アンコール！' : 'いいぞー！'); for (let i = 0; i < 9; i++) { d.set({ lx: -2.5, rx: -2.5, lz: -0.6, rz: 0.6, le: -0.3, re: -0.3 }); await wait(0.08); d.set({ lz: 0.35, rz: -0.35 }); await wait(0.07); audio.play('clap'); shake(0.35); if (i === 6) C.pic(0.45); } await wait(0.3); d.root.visible = false; cast('haiden');
      } };
    }, clean() { H.lively = 0; H.box.position.y = 0.7; } },

  { id: 'omikuji', min: 45, place: 'juyo', h: '引いたおみくじ', q: 'おみくじは「小吉」。\n結ぶ？ 持って帰る？', twist: 1,
    async setup() { put(H.know, JX - 0.75, 0, -6.35, 0.35, 'glare'); H.know.look = view.pos; H.tomo.root.visible = false; await glide([JX - 0.2, 1.5, -4.0], [JX - 0.45, 1.3, -7], 0.3); R.item.add(slip); slip.position.set(-0.02, 0.17, 0.05); slip.rotation.set(0.2, 0, 0); await pose(R, { p: [0.17, -0.24, -0.72], r: [-0.3, 0, 0.08], curl: 0.6, thumb: 0.9 }); H.know.set({ rx: -1.5, re: -0.1, rz: 0.2 }); say(H.know, 'わしは、くわしいぞ！'); await wait(0.5); },
    opts: [
      { t: '結んで帰る', ok: 1, async act() { hush(); await hop([9.35, 1.4, -5.1], [9.35, 1.05, -6.9]); await pose(R, { p: [0.0, -0.12, -0.95], r: [-0.8, 0, 0.1] }, 0.2); audio.play('envelope'); slip.visible = false; junk(part(null, G.box(0.07, 0.24, 0.03), 0xfffdf5, { p: [9.4, 1.15, -6.82], r: [0, 0, 0.1] })); dropHands(0.15); await glide([9.4, 1.5, -3.6], [9.3, 1.15, -6.9], 0.25); put(H.know, 8.8, 0, -6.2, 0.2, 'angry'); H.know.set({ rx: -2.6, re: -0.3 }); H.know.look = view.pos; audio.play('step'); say(H.know, 'ちがう！ 持って帰るもんだ！'); await wait(1.3); } },
      { t: '持って帰る', ok: 1, async act() { hush(); await pose(R, { p: [0.25, -0.5, -0.5], r: [-1.6, 0, 0.3] }, 0.25); slip.visible = false; audio.play('envelope'); H.know.mood = 'angry'; H.know.set({ lx: -2.6, rx: -2.6, le: -0.5, re: -0.5 }); say(H.know, 'ちがう！ 結んで帰るもんだ！'); await wait(1.3); } },
      { t: 'どちらでもよい', ok: 1, async act() { hush(); H.know.mood = 'shock'; await wait(0.35); H.know.mood = 'angry'; H.know.set({ lx: -2.6, rx: -2.6, le: -0.5, re: -0.5 }); say(H.know, 'どっちでもは、いかん！！'); shake(0.4); await wait(1.2); } },
    ],
    // どう答えても正解。怒られるのは、言いはった人
    async after() {
      put(H.know, 5.28, 0, -3.5, -0.35, 'angry'); H.tomo.root.visible = false; await scold({ spot: 'おみくじの筒', target: H.know, teach: '結んでも、持ち帰っても、\n正解！', note: '神社本庁の案内にも、どちらでもよいとあります', hold: 2.8 });
      const f = H.know; put(f, 5.0, 0, -4.2, -0.1, 'shock'); await hop([4.9, 1.6, -0.9], [5.0, 1.3, -5], 0.2); f.look = view.pos; audio.play('launch'); shake(1); puff([5.0, 0.4, -4], 8, 1.2); f.set({ lx: -2.8, rx: -2.8, lz: -0.6, rz: 0.6 }); await tween(0.6, k => { f.root.position.y = k * 7; f.root.rotation.set(k * 9, 0, k * 6); }, ease.in); audio.play('twinkle'); await wait(0.3);
      // 結び所に、おみくじのように結ばれている
      await hop([9.35, 1.45, -3.9], [9.35, 1.15, -6.8], 0.2); audio.play('whoosh'); f.root.rotation.set(0, 0, PI); f.set({ lx: -0.2, rx: -0.2, lz: -1.1, rz: 1.1, le: -0.2, re: -0.2, lk: -0.7, rk: 0.5 }, true); await tween(0.22, k => { f.root.position.set(9.35, 5 - 3.0 * k, -6.62); }, ease.in); audio.play('boing'); shake(0.8); puff([9.35, 1.6, -6.4], 6, 0.8); f.mood = 'sad'; say(at(9.35, 1.95, -6.5), 'わしが、結ばれた……'); await tween(1.4, k => { f.root.rotation.z = PI + Math.sin(k * 14) * 0.16 * (1 - k); }); hush();
    },
    late: { cause: '', name: '', teach: '', pt: 0 }, clean() { drop(slip); slip.visible = true; } },

  { id: 'furui', min: 49, place: 'juyo', h: '別の神社の、古いお守り', q: '遠い神社の、古いお守り。\nここで納めてもいい？',
    async setup() { H.tomo.root.visible = H.know.root.visible = false; sleepMiko(true); await hop([JX + 0.6, 1.6, -3.5], [JX + 0.5, 1.0, -7.2]); holdMamo(); await pose(R, { p: [0.14, -0.2, -0.72], r: [-0.4, 0, 0.1], curl: 0.6, thumb: 0.9 }); },
    opts: [
      { t: '納めてもいい', ok: 1, async act() { await glide([JX + 1.0, 1.6, -4.5], [JX + 1.1, 0.85, -6.5], 0.35); await pose(R, { p: [0.03, -0.1, -0.95], r: [-1.2, 0, 0.1] }, 0.2); mamo.visible = false; const m = copy(mamo); await toss(m, [JX + 1.05, 1.35, -5.4], [JX + 1.15, 0.85, -6.3], 0.25, 0.15); audio.play('cup'); sleepMiko(false); dropHands(0.15); await glide([JX + 0.6, 1.55, -3.9], [JX + 0.45, 1.2, -7.6], 0.3); say(H.miko, 'おあずかりします！'); await wait(0.8); } },
      { t: 'だめ。神さまが、けんかする', ng: { cause: 'お守りどうしの、けんかの審判をした', name: 'レフェリーの人', teach: '遠い神社のものなら、\n近くの神社でもよい', note: 'もらった神社が一番。むりなら近くへ（東京都神社庁の案内）', pt: 26 }, async act() {
        const b = charm(0x1457d6); fighter(b); fighter(mamo); L.item.add(b); b.position.set(0, 0.13, 0.03); b.rotation.set(0.2, 0, 0); H.junk.push(b); sleepMiko(false); H.miko.mood = 'shock'; const o = { p: [0.2, -0.14, -0.66], r: [-0.35, 0, 0.1], curl: 0.6, thumb: 0.9 }; audio.play('bell'); pose(L, o, 0.2); await pose(R, o, 0.2); say(at(JX + 0.55, 1.75, -5), 'ファイッ！'); await wait(0.3); audio.setTempo(1.4); audio.bgm('cancan');
        for (let i = 0; i < 6; i++) { pose(L, { p: [0.17, -0.14, -0.66], r: [-0.35, 0, i % 2 ? 0.5 : 0.1] }, 0.08); await pose(R, { p: [0.17, -0.14, -0.66], r: [-0.35, 0, i % 2 ? 0.1 : 0.5] }, 0.08); pose(L, { p: [0.065, -0.12 + (i % 3) * 0.02, -0.66] }, 0.05); await pose(R, { p: [0.065, -0.13 + (i % 2) * 0.03, -0.66] }, 0.05); audio.play('clap'); audio.play('boing', { volume: 0.4 }); shake(0.4); if (i === 4) C.pic(0.55); } audio.play('bell'); say(H.miko, 'だれも、けんかしてません！'); await wait(1.0); unface(mamo);
      } },
      { t: 'たき火で、おたき上げ', ng: { cause: 'お守りをたき火に投げて、焼きいもが打ち上がった', name: '焼きいもの人', teach: 'おたき上げは、神社の仕事。\n納める所へ、わたす', note: '遠い神社のものでもよい（東京都神社庁の案内）', pt: 36, spot: '絵馬' }, async act() {
        await hop([-2.85, 1.6, 8.3], [-3.0, 1.35, 4.6]); await pose(R, { p: [0.3, 0.1, -0.55], r: [0.2, 0, -0.3] }, 0.15); audio.play('whoosh'); pose(R, { p: [0.05, -0.1, -0.9], r: [-1.5, 0, 0.2], curl: 0.1 }, 0.1); mamo.visible = false; const m = copy(mamo); await toss(m, [-2.8, 1.5, 7.2], [-3.0, 0.95, 4.6], 0.35, 0.7); drop(m); dropHands(0.1); H.mobs[8].position.set(-2.0, 0, 4.4); H.mobs[8].rotation.y = -1.0; H.mobs[2].position.set(-4.0, 0, 4.5); H.mobs[2].rotation.y = 1.0;
        audio.play('launch'); audio.play('crash', { volume: 0.6 }); flash('#ff9a2a', 0.8); shake(1.3); puff([-3.0, 1.6, 4.8], 9, 1.4); const I = Array.from({ length: 6 }, () => junk(part(null, G.sphere(0.13, 12), 0x8a3f6a, { s: [0.8, 1.7, 0.8] }))); H.lively = 1.5; say(at(-3.0, 2.3, 4.6), 'ドーン！'); tween(1.0, k => { H.fire.scale.setScalar(1 + Math.sin(k * PI) * 1.3); }).catch(() => {}); let p = 0; await tween(1.15, k => { I.forEach((o, i) => { const t = k * 1.15; o.position.set(-3.0 + (i - 2.5) * 0.42 * t, Math.max(0.12, 1.1 + (5.4 + (i % 3) * 0.6) * t - 5.4 * t * t), 4.7 + (i % 2) * 0.5 * t); o.rotation.set(t * 8, 0, t * 6 + i); }); if (!p && k > 0.42) { p = 1; C.pic(0.4); } }, ease.lin); hush(); say(at(-4.0, 1.5, 4.5), 'やきいも！'); H.lively = 0.6; await wait(0.6); H.lively = 0;
      } },
      { t: '中を見てから、納める', odd: 1, ng: { cause: 'お守りの中を見ようとしたら、はとが出てきた', name: '手品師の人', teach: 'お守りは、あけずに\nそのまま納める', note: '中を見ないのが、昔からの習わしといわれます', pt: 34 }, async act() {
        pose(R, { p: [0.05, -0.12, -0.62], r: [-0.3, 0, 0.1] }, 0.2); await pose(L, { p: [0.03, -0.02, -0.62], r: [-0.4, 0, -0.5], curl: 0.6, thumb: 0.9 }, 0.2); audio.play('envelope'); await tween(0.3, k => { mamo.rotation.z = Math.sin(k * 25) * 0.15; mamo.scale.setScalar(1 + k * 0.5); }); audio.play('boing'); audio.play('bag'); flash('#fff', 0.8); shake(0.8); dropHands(0.1);
        const b = H.hero, c = view.pos.clone(), f = view.look.clone().sub(c).normalize(); b.visible = true; b.scale.setScalar(2.2); sleepMiko(false); H.miko.mood = 'shock'; H.miko.look = b; let p = 0; await tween(1.2, k => { const q = c.clone().addScaledVector(f, 1.0 + k * 0.9); b.position.set(q.x + Math.sin(k * 12) * 0.35, q.y - 0.55 + k * 0.5 + Math.sin(k * 30) * 0.04, q.z); b.rotation.set(-0.2, Math.sin(k * 12) * 0.6, 0); b.w.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(k * 60) * 0.9; }); if (!p && k > 0.45) { p = 1; C.pic(0.4); } }, ease.lin); say(H.miko, 'ど、どうやって！？'); await wait(0.7); b.visible = false;
      } },
      { t: 'はとの首に、かける', odd: 1, ng: { cause: 'お守りをかけたはとが、境内の番長になった', name: '番長を生んだ人', teach: '古いお守りは、\n神社の、納める所へ', note: '遠い神社のものでもよい（東京都神社庁の案内）', pt: 38 }, async act() {
        dropHands(0.1); const b = H.hero, x = JX + 0.1; b.visible = true; b.scale.setScalar(1.5); b.position.set(x, 0, -5.5); b.rotation.set(0, 0, 0); b.w.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * 0.5; }); H.birds.forEach((q, i) => { q.position.set(x + [-0.95, -0.5, 0.55, 1.0][i], 0, -4.75 + (i % 3 ? 0.15 : 0)); q.rotation.set(0, PI, 0); }); const m = mamo.clone(); m.visible = true; b.add(m); H.junk.push(m); m.scale.setScalar(0.85); m.position.set(0, 0.13, 0.17); m.rotation.set(-0.1, 0, 0); await hop([x + 0.15, 1.35, -2.0], [x, 0.85, -5.5], 0.3); audio.bgm('rage', { level: 0.6 }); sleepMiko(false); H.miko.mood = 'shock'; H.miko.look = b;
        for (let i = 0; i < 4; i++) { audio.play('launch', { volume: 0.4 }); audio.play('step'); shake(0.6); const s = b.scale.x; await tween(0.2, k => { b.scale.setScalar(s + 1.15 * k); }, ease.back); await wait(0.1); } say(at(x, 2.0, -5.3), 'クルッ……ポォォ……'); H.birds.forEach(q => { q.rotation.x = 0.7; }); audio.play('gag'); await wait(0.3); C.pic(0.42); await wait(0.9);
      } },
    ], late: { cause: '去年のお守りに、1年分の思い出を語りはじめた', name: '語る人', teach: '遠い神社のものでも、\n納める所へ', pt: 22 },
    clean() { drop(mamo); unface(mamo); mamo.scale.setScalar(1); H.hero.visible = false; H.fire.scale.setScalar(1); } },

  { id: 'kaeri', min: 56, place: 'torii', h: '帰りの鳥居', q: '帰り道。鳥居を、出た。\nこのあとは？',
    async setup() { const d = selfAt([0, 0, 1.0], 0, 'happy'); await walk(d, [0, 0, 4.7], 0.9); d.look = view.pos; },
    opts: [
      { t: 'ふり返って、一礼', ok: 1, async act() { const d = C.self; d.look = null; await tween(0.2, k => { d.root.rotation.y = PI * k; }); d.set({ bow: 0.95 }); H.tomo.look = null; H.tomo.root.rotation.y = PI; H.tomo.set({ bow: 0.6 }); await wait(0.5); d.set({ bow: 0 }); H.tomo.set({ bow: 0 }); H.know.mood = 'happy'; say(H.know, 'ほう、やるじゃないか'); await wait(0.8); } },
      { t: '前を向いたまま、軽く会釈', ng: { cause: '神社におしりを向けて、ていねいに会釈した', name: 'おしり会釈の人', teach: '社殿のほうに向き直って、\n一礼', note: '必ずではないけれど、するなら社殿に向かって', pt: 32, spot: '鳥居の上' }, async act() {
        const d = C.self; d.look = null; d.set({ bow: 0.5 }); audio.play('tap'); await wait(0.35); d.set({ bow: 0 }); flash('#1a1410', 1); H.tomo.root.visible = H.know.root.visible = false; H.butt.visible = true; d.set({ bow: 1.25, lx: 0.2, rx: 0.2 }, true); cut([0.05, 1.35, 2.2], [0, 0.8, 4.8]); glide([0, 1.0, 3.5], [0, 0.78, 4.8], 0.7); await wait(0.55); audio.play('boing'); shake(0.4); C.pic(0.42); await tween(0.5, k => { H.butt.scale.setScalar(1 + Math.sin(k * 25) * 0.09 * (1 - k)); }); await wait(0.35); H.butt.visible = false; flash('#1a1410', 1); cut(...HOME.torii); d.root.visible = false;
      } },
      { t: 'スマホで、写真を見ながら歩く', ng: { cause: 'スマホを見ながら歩いて、鳥居に頭突きした', name: '頭突きの人', teach: '止まって、向き直って、\n一礼', note: '鳥居は、神さまの場所への入口といわれます', pt: 34, spot: '鳥居の上' }, async act() {
        flash('#1a1410', 1); cut([0.5, 1.55, 7.0], [-1.55, 1.35, 3.1]); H.know.root.visible = false; const d = selfAt([-1.95, 0, 5.2], PI), p = phone.clone(); d.arms[1].hand.add(p); H.junk.push(p); p.position.set(-0.08, -0.05, 0.06); p.rotation.set(-1.2, 0, 0); H.tomo.root.visible = false; d.set({ rx: -0.9, re: -1.2, nod: 0.5 }, true); await walk(d, [-1.98, 0, 3.6], 0.6, { arms: 1 });
        audio.play('crash', { volume: 0.7 }); audio.play('bell', { volume: 0.5 }); shake(1.4); flash('#fff', 0.6); d.mood = 'shock'; d.set({ bow: -0.55, lx: -1.4, rx: -1.4, lz: -0.9, rz: 0.9 }); scatter(); puff([-2.0, 1.7, 3.6], 7, 0.8); await wait(0.12); C.pic(0.45); await tween(0.5, k => { d.root.position.z = 3.6 + k * 0.9; d.root.rotation.x = 1.45 * k * k; }, ease.in); audio.play('step'); await wait(0.3); d.root.visible = false;
      } },
      { t: '鳥居で、けんすい', odd: 1, ng: { cause: '鳥居で、けんすいを10回した', name: 'けんすいの人', teach: '社殿のほうに向き直って、\n一礼', pt: 44, spot: '焼きそば' }, async act() {
        flash('#1a1410', 1); cut([0.2, 1.6, 8.6], [0, 2.7, 3]); const d = selfAt([0, 1.72, 3.42], 0, 'glare'); d.snappy = 30; d.look = view.pos; H.tomo.look = H.know.look = d.head; H.tomo.mood = 'happy'; H.know.mood = 'shock'; const n = ['いーち！', 'にーい！', 'さーん！', '……きゅう！', 'じゅーう！！'];
        for (let i = 0; i < 5; i++) { say(H.tomo, n[i]); audio.play('boing', { volume: 0.5 }); await tween(0.17, k => { d.root.position.y = 1.72 + 0.62 * k; d.set({ lx: -2.95, rx: -2.95, lz: -0.35 - k * 0.5, rz: 0.35 + k * 0.5, le: -1.5 * k, re: -1.5 * k, lk: 0.3 * k, rk: -0.3 * k }, true); }); shake(0.3); if (i === 4) { d.mood = 'happy'; await wait(0.1); C.pic(0.42); await wait(0.5); break; } await tween(0.16, k => { d.root.position.y = 2.34 - 0.62 * k; d.set({ lz: -0.85 + k * 0.5, rz: 0.85 - k * 0.5, le: -1.5 + 1.5 * k, re: -1.5 + 1.5 * k }, true); }); } d.root.visible = false;
      } },
      { t: 'ヘッドスライディング', odd: 1, ng: { cause: '鳥居から、ヘッドスライディングで生還した', name: 'セーフの人', teach: '止まって、向き直って、\n一礼', pt: 40, spot: '焼きそば' }, async act() {
        flash('#1a1410', 1); cut([-0.6, 1.5, 9.8], [0.1, 1.0, 4]); put(H.know, 1.0, 0, 5.6, -0.2); H.tomo.root.position.set(-1.2, 0, 4.6); const d = selfAt([0, 0, -0.6], 0, 'happy'); d.snappy = 30; await walk(d, [0, 0, 1.6], 0.35); d.set({ lx: -2.9, rx: -2.9, le: 0, re: 0, lk: 0.2, rk: -0.1 }, true); d.root.rotation.set(PI / 2, 0, 0); d.look = view.pos; audio.play('whoosh'); await toss(d.root, [0, 0.9, 1.8], [0, 0.26, 3.4], 0.2, 0.3, 0); audio.play('slide'); shake(0.7); let n = 0;
        await tween(0.6, k => { d.root.position.z = 3.4 + 2.5 * k; if (k > n * 0.2) { puff([0.1, 0.2, d.root.position.z], 5, 0.8); n++; } }, ease.out); H.know.mood = 'angry'; H.know.set({ lx: -0.1, rx: -0.1, lz: -1.55, rz: 1.55, le: 0, re: 0 }); say(H.know, 'セーーーフ！'); audio.play('clap'); await wait(0.3); C.pic(0.5); await wait(0.6); d.root.visible = false;
      } },
    ], late: { cause: '鳥居の前で、出るタイミングを見失った', name: '大なわの人', teach: '社殿のほうに向き直って、\n一礼', pt: 22 } },
];

const EXTRA = [['おかわりの人', 'ひしゃくに口をつけて、7はい おかわりした'], ['ととのった人', '手水を頭からあびて、ととのった'], ['すごろくの人', '手水の順番がこんがらかり、ふりだしにもどった'], ['あと一手の人', '口にふれた左手を、そのままにした'], ['水鏡の人', 'ひしゃくを持って、水にうつる自分に見とれた'], ['アンコールの人', '拍手が止まらず、アンコールになった'], ['オープニングの人', 'いきなり拍手して、ライブが始まった'], ['ヘドバンの人', 'おじぎが止まらず、さい銭箱をドラムにした'], ['フライングの人', '手を打つ前に、願いごとを38個言いおわった'], ['手ぶらの人', '順番に集中しすぎて、祈るのをわすれた'], ['まっ白の人', '神さまの前で、頭がまっ白になった']];
/** ステージの形は docs/stage-guide.md */
export default {
  id: 'hatsumode', name: '初詣', lang: 'jp', at: 511, light: 'day', scenes: SCENES, spots: SPOTS, blasts: BLAST, onLight,
  reset() { $('#bubble').style.width = ''; reset(); },
  build(root) { build(root); props(); H.shown = () => root.visible; },
  places: Object.fromEntries(Object.keys(HOME).map(k => [k, { get g() { return H.at[k]; }, home: HOME[k], amb: 'outside', enter() { cast(k); } }])),
  people: () => H.cast,
  // 列の人も、こちらを見る
  beforeScold() { H.lively = 0; H.mobs.forEach(m => { m.rotation.y = Math.atan2(view.pos.x - m.position.x, view.pos.z - m.position.z); }); },
  after() { hush(); H.junk.forEach(drop); H.junk = []; C.self.snappy = 11; if (placeName()) cast(placeName()); },
  afterLast() { cast('torii'); H.junk.forEach(drop); H.junk = []; H.hero.visible = false; },
  // 全部終わった：おがまれる
  clear: [{ name: '来年の福男', cause: '生還したけれど、来年の福男に、勝手に選ばれた' }, { name: 'おがまれる人', cause: '作法が完ぺきすぎて、帰り道で、自分がおがまれた' }],
  async finale() {
    flash('#fff', 1); cast('torii'); const { tomo, know, kan, miko } = H; put(kan, 0.85, 0, 3.9, -0.1, 'happy'); put(miko, -0.85, 0, 3.9, 0.1, 'happy'); put(tomo, 1.6, 0, 4.4, -0.2, 'happy'); put(know, -1.6, 0, 4.4, 0.2, 'happy'); for (const o of [...H.birds, H.box, H.miko2]) o.visible = false; H.mobs.forEach((m, i) => { m.visible = i < 5; m.position.set((i % 5 - 2) * 0.72, 0, 1.9 - (i > 4 ? 0.9 : 0)); m.rotation.set(0, 0, 0); });
    const d = selfAt([0, 0, 5.4], 0, 'happy'); d.look = view.pos; cut([0.3, 1.9, 10.2], [0, 1.75, 4]); glide([0.15, 1.75, 9.4], [0, 1.65, 4], 1.0); await wait(0.3); H.halo.visible = true; audio.play('bell'); d.set({ lx: -1.1, rx: -1.1, le: -1.4, re: -1.4, lz: 0.35, rz: -0.35 }); H.cast.forEach(x => { x.look = null; x.set({ bow: 0.7, lx: -1.2, rx: -1.2, le: -1.2, re: -1.2, lz: 0.25, rz: -0.25 }); }); H.mobs.forEach(m => move(m, { r: [0.5, 0, 0] }, 0.3).catch(() => {})); say(kan, 'ありがたや〜'); audio.play('clap', { delay: 0.25 }); audio.play('clap', { delay: 0.5 }); await wait(0.9);
  },
  extra: EXTRA.map(([name, cause]) => ({ name, cause })),
};
