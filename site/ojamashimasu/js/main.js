// 起動、入力(PC/スマホ)、画面の切り替え
import * as THREE from 'three';
import { Game } from './game.js';
import { detail } from './npc.js';
import { UI, TIME } from './ui.js';
import { Photo } from './photo.js';
import { Sound } from './audio.js';
import { Look } from './look.js';
import { meow } from './actions.js';
import { saveRun, houseRecord, readDuel, totals } from './record.js';
import { dayKey, today } from './town.js';
import { myName } from './rank.js';
import { LEVELS, level, setLevel, isLevel } from './level.js';
import { bank, owned, canBuy } from './dogu.js';
import { LESSON, lessonDone, beginLesson, updateLesson, endLesson } from './lesson.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const touch = window.matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');
document.body.classList.toggle('touch', touch);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  $('loading').textContent = 'この端末のブラウザでは3D表示(WebGL)が使えません';
  throw e;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;

const ui = new UI();
const sound = new Sound();
const photo = new Photo(renderer), look = new Look(renderer, touch);
detail.k = look.level <= 1 ? 0.7 : 1;
const EXPO = { day: 1.02, evening: 0.9, night: 1.12 }, TINT = { day: [1.02, 1.0, 0.97], evening: [1.05, 0.99, 0.94], night: [0.93, 0.98, 1.1] };
let game = null, stale = null, paused = true, last = 0, current = null;
let demo = null; // はじまりの画面の背景に映す「今日の家」

const input = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, run: false, breath: false, jump: false };
const keys = new Set();


// 書体は最初に読んでおく(画像の文字にも使うため)
for (const f of ['20px Dela', '500 20px Zen', '700 20px Zen']) document.fonts?.load(f, 'おじゃまします家長').catch(() => {});

let duel = readDuel(location.search); // 友達からの挑戦状
// 記録は、結果の画面に渡す直前に残す
const showResult = ui.showResult.bind(ui);
ui.showResult = (r, ...rest) => {
  if (r.mode === 'lesson') { endLesson(); document.exitPointerLock?.(); $('hud').hidden = true; $('lessonsum').textContent = `${r.items.length}点、${r.total.toLocaleString('ja-JP')}円分を持ち帰った。練習なので、記録と貯金には入りません。`; $('lessonend').hidden = false; return; }
  if (r.ok) bank(r.total); r.duel = duel && duel.seed === r.seed ? duel : null; r.record = saveRun(r); showResult(r, ...rest); if (game) draw(); /* 物の絵を描いた跡を消す */ $('rdogu').textContent = canBuy() ? '道具を買う' : '道具を見る'; $('result').inert = true; setTimeout(() => { $('result').inert = false; }, 500); }; // 出た直後の押しまちがいを防ぐ

// ---------- はじまりの画面 ----------
const mute = new Proxy({}, { get: () => () => {} });
function openTitle() {
  document.body.classList.add('title'); $('b-name').textContent = myName() ? `泥棒名：${myName()}` : '泥棒名を決める';
  $('title').hidden = false; $('result').hidden = true; $('hud').hidden = true; $('menu').hidden = true; $('bagpanel').hidden = true; $('lessonend').hidden = true; paused = true; offPlay(); $('b-dogu').classList.toggle('new', canBuy()); drawLevels();
  if (game) { stale?.dispose(); stale = game; game.disposed = true; game = null; sound.quiet(); }
  try {
    const key = dayKey(), seed = duel ? duel.seed : today(); demo = new Game({ renderer, sound: mute, ui: mute, seed, mode: 'daily', dayKey: key, force: { still: true } }); demo.clock = 0; demo.passer.wait = 1e9;
    const i = demo.info, t = $('today'), s = document.createElement('small'); t.textContent = `${i.surname}さん家`; s.textContent = `${i.layoutName}、${TIME[demo.tod]}`; t.append(s); t.hidden = false; resize();
    const first = !lessonDone() && !totals().tries; document.body.classList.toggle('first', first); $('start-lesson').hidden = !first; document.body.classList.toggle('duel', !!duel); $('start-duel').hidden = !duel; $('start-daily').textContent = duel ? '今日の家へ' : '今日の家に忍び込む'; const h = houseRecord(seed), b = $('best'), v = duel?.y || h?.best, n = document.createElement('b'); n.textContent = v ? `${v.toLocaleString('ja-JP')}円` : ''; b.textContent = ''; b.hidden = !duel && !h; b.append(n, duel ? (duel.y ? 'を超えられるか、という挑戦状が届いている' : '友達が入った家') : h?.best ? 'が自己最高' : h ? `${h.tries}回入って、まだ無事に帰れていない` : '');
  } catch (e) { demo = null; console.error(e); }
}
// 門の前をゆっくり左右に。タイトルの布に隠れないよう、家を右へ寄せる
function demoStep(dt) {
  const g = demo, c = g.camera, i = g.info, t = (g.clock += dt), wide = innerWidth > innerHeight, cx = (i.fp[0] + i.fp[1]) / 2;
  g.update(dt, { move: { x: 0, y: 0 }, look: { x: 0, y: 0 } });
  const x = i.gate + (wide ? 2.4 : 1.2) + Math.sin(t * 0.13) * 1.2, z = wide ? 14.2 : 15.0; c.position.set(x, 1.95 + Math.sin(t * 0.21) * 0.1, z);
  c.rotation.set(wide ? 0.05 : -0.13, Math.atan2(x - (cx * 0.4 - (wide ? 2.6 : 1.5)), z), 0);
}
// ふすまを閉めて、用意ができたら開ける
let busy = false, waiting = 0, turn = 0;
// 画面を出す前の準備。終わるまで描かないし、時間も進めない
async function ready() { const g = demo || game; if (!g || window.__manual) return; const n = waiting = ++turn; tune(g); await look.prepare(g.scene, g.camera); if (n === waiting) { draw(); waiting = 0; last = performance.now(); } }
function through(fn) {
  if (busy) return; busy = true; sound.unlock(); sound.play('door', { gain: 0.5, pan: 0, muffle: false });
  $('fusuma').classList.add('shut');
  setTimeout(async () => { try { fn(); await ready(); } catch (e) { console.error(e); waiting = 0; } finally { requestAnimationFrame(() => setTimeout(() => { $('fusuma').classList.remove('shut'); busy = false; }, 90)); } }, 360);
}

// ちがう家を探すときの難しさ
function drawLevels() { for (const b of $('levels').children) b.setAttribute('aria-checked', String(b.dataset.level === level())); $('levelnote').textContent = LEVELS[level()].note; }

// force はテスト用({ tod: 'night', level: 'hard', kit: ['tabi'] } など)
function start(mode, seed, force = {}, lv) {
  sound.unlock();
  // 前の家は、次の家を1回描いてから片づける(描画の準備を使い回して、待ち時間を短くする)
  if (demo) { stale?.dispose(); stale = demo; demo.disposed = true; demo = null; }
  if (game) { stale?.dispose(); stale = game; game.disposed = true; sound.quiet(); }
  ui.clear();
  const key = dayKey();
  if (mode === 'lesson') { seed = LESSON.seed; force = { ...LESSON.force, ...force }; }
  const s = seed ?? (mode === 'daily' ? today() : Math.floor(Math.random() * 4294967295));
  // 「今日の家」は、みんな同じ条件(ふつう、道具なし)
  const fair = s === today(), hard = mode === 'lesson' ? 'easy' : fair ? 'normal' : isLevel(force.level) ? force.level : lv || (mode === 'duel' ? duel?.level : null) || level();
  current = { mode, seed: s, level: hard };
  game = new Game({ renderer, sound, ui, seed: s, mode, dayKey: key, level: hard, kit: force.kit || (fair || mode === 'lesson' ? [] : owned()), force });
  if (mode === 'lesson') beginLesson(game);
  photo.forget(); window.__game = game; game.thumb = (shape) => photo.thumb(game, shape); game.shoot = () => { const m = game.hands?.mesh, v = m?.visible; if (m) m.visible = false; draw(); const s = photo.snap(); if (m) m.visible = v; return s; };
  resize();
  document.body.classList.remove('title');
  $('title').hidden = true; $('result').hidden = true; $('bagpanel').hidden = true; $('how').hidden = true; $('banzuke').hidden = true; $('dogu').hidden = true; $('lessonend').hidden = true; $('menu').hidden = true; onPlay();
  $('hud').hidden = false;
  paused = false;
  if (mode !== 'lesson') { if (touch) ui.toast('左で歩く、右をなぞって見回す'); ui.toast(`${game.info.surname}さん家。入れる場所を探そう`); if (hard !== 'normal') ui.toast(`難しさ：${LEVELS[hard].name}`); }
  const rec = houseRecord(s), mine = duel && duel.seed === s && duel.y ? { y: duel.y, duel: true } : rec?.best ? { y: rec.best } : null; game.goal = mode === 'lesson' ? null : mine;
  lock();
}

function lock() {
  if (touch || !canvas.requestPointerLock) return;
  try { const r = canvas.requestPointerLock(); r?.catch?.(() => {}); } catch { /* ドラッグ操作にする */ }
}

// ひと休み:続ける、やり直す、はじめの画面へ
let menuAt = 0;
function letGo() { keys.clear(); game?.release(); input.move.x = input.move.y = 0; input.touchRun = input.touchBreath = false; sticks.move = sticks.look = null; stickEl.style.display = 'none'; }
function toggleMenu(open) {
  if (!game || game.over || busy) return;
  $('bagpanel').hidden = true; $('menu').hidden = !open; paused = open; letGo();
  if (!open) { lock(); return; }
  menuAt = performance.now(); sound.quiet(); document.exitPointerLock?.(); $('menusum').textContent = game.lesson ? '手ほどきは練習なので、いつやめても大丈夫です。' : game.bag.length ? `いまの風呂敷は${game.loot.toLocaleString('ja-JP')}円。途中でやめると、記録には残りません。` : 'まだ何も盗っていません。'; draw();
}
// マウスの固定が外れたとき(Escなど)は、休みたいとみなす
let locked = false;
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (was && !locked && !paused && game && !game.over && !game.pad) toggleMenu(true); });
// スマホの「戻る」で、いきなりページを出ない。プレイ中はひと休み、結果からは、はじめの画面へ
let leaving = false;
if (history.state?.ojama) history.replaceState(null, '');
function onPlay() { if (!history.state?.ojama) history.pushState({ ojama: 1 }, ''); }
function offPlay() { if (history.state?.ojama) { leaving = true; history.back(); } }
addEventListener('popstate', () => {
  if (leaving) { leaving = false; return; }
  if (!$('title').hidden) return;
  onPlay(); const open = ['namebox', 'banzuke', 'dogu', 'how'].find((id) => !$(id).hidden);
  if (open) $(open).hidden = true; else if (busy) return; else if (!$('lessonend').hidden || !$('result').hidden) $('totitle').click(); else if (!$('bagpanel').hidden) toggleBag(false); else toggleMenu($('menu').hidden);
});

function toggleBag(open) {
  if (!game || game.over || !$('menu').hidden) return;
  const panel = $('bagpanel');
  const show = open ?? panel.hidden;
  panel.hidden = !show;
  paused = show;
  if (!show) { lock(); return; }
  document.exitPointerLock?.();
  ui.showBag(game, (i) => { game.drop(i); toggleBag(true); }); draw();
}

const act = {
  crouch: () => { const p = game.player; if (!p.hidden && !p.climbing && !p.box && !p.riding && !p.driving) { p.crouch = !p.crouch; $('b-crouch').classList.toggle('on', p.crouch); } },
  torch: () => { game.player.torch = !game.player.torch; $('b-torch').classList.toggle('on', game.player.torch); },
};

// ボタンに残ったフォーカスで Space が押し直されないようにする
addEventListener('click', (e) => e.target.closest?.('button')?.blur());

// 指でなぞった直後や、画面が重くて長押しとみなされたとき、ブラウザが click を出さないことがある。指を離して少し待っても来なければ、代わりに押す
{
  let down = null, made = null;
  const spot = (e) => e.target.closest?.('button');
  addEventListener('pointerdown', (e) => { down = e.pointerType === 'touch' && e.isPrimary && spot(e) ? { el: spot(e), x: e.clientX, y: e.clientY, t: e.timeStamp } : null; }, true);
  addEventListener('pointerup', (e) => {
    const d = down; down = null; if (!d || spot(e) !== d.el || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12 || e.timeStamp - d.t > 2000) return;
    d.el.addEventListener('click', () => { d.done = true; }, { once: true, capture: true });
    setTimeout(() => { if (d.done || !d.el.isConnected || d.el.disabled || document.elementFromPoint(d.x, d.y)?.closest('button') !== d.el) return; made = { el: d.el, t: performance.now() }; d.el.click(); }, 320);
  }, true);
  // 遅れて本物の click が来たら、2回押したことにしない
  addEventListener('click', (e) => { if (e.isTrusted && made && spot(e) === made.el && performance.now() - made.t < 900) { made = null; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}

addEventListener('keydown', (e) => {
  if (!game || game.over || $('hud').hidden) return;
  if (game.pad) { const k = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1]; if (k) { e.preventDefault(); if (!e.repeat) game.padPress(k); return; } if (e.code === 'Backspace') { game.padPress('back'); return; } if (e.code === 'Escape' || e.code === 'KeyE') { game.closePad(); lock(); return; } }
  if (e.code === 'Tab') { e.preventDefault(); toggleBag(); return; }
  if (e.code === 'Escape') { if (!$('how').hidden) $('how').hidden = true; else if (!$('bagpanel').hidden) toggleBag(false); else if ($('menu').hidden) toggleMenu(true); else if (performance.now() - menuAt > 300) toggleMenu(false); return; }
  if (paused) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'KeyE') game.press();
  if (e.code === 'KeyC') act.crouch();
  if (e.code === 'KeyF') act.torch();
  if (e.code === 'KeyQ') game.throwHeld();
  if (e.code === 'Space') game.jump();
  if (e.code === 'KeyM') $('map').classList.toggle('off');
});
addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'KeyE') game?.release(); });
addEventListener('blur', () => { keys.clear(); game?.release(); });

// マウス:固定できるときは固定、できないときはドラッグで見回す
let drag = null;
canvas.addEventListener('mousedown', (e) => {
  if (!game || paused) return;
  if (e.button === 2) { game.throwHeld(); return; }
  if (document.pointerLockElement === canvas) { if (e.button === 0) game.press(); return; }
  drag = { x: e.clientX, y: e.clientY };
  lock();
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mouseup', () => { drag = null; game?.release(); });
addEventListener('mousemove', (e) => {
  if (!game || paused) return;
  if (document.pointerLockElement === canvas) { input.look.x += e.movementX * 0.0023; input.look.y += e.movementY * 0.0023; } else if (drag) {
    input.look.x += (e.clientX - drag.x) * 0.005; input.look.y += (e.clientY - drag.y) * 0.005;
    drag = { x: e.clientX, y: e.clientY };
  }
});

// タッチ:左半分がスティック、右半分が視点
const sticks = { move: null, look: null };
const stickEl = $('stick'), knob = $('knob');
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.clientX < window.innerWidth * 0.45 && !sticks.move) {
      sticks.move = { id: t.identifier, x: t.clientX, y: t.clientY };
      stickEl.style.display = 'block'; stickEl.style.left = `${t.clientX}px`; stickEl.style.top = `${t.clientY}px`; knob.style.transform = '';
    } else if (!sticks.look) sticks.look = { id: t.identifier, x: t.clientX, y: t.clientY };
  }
}, { passive: false });
canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    const m = sticks.move, l = sticks.look;
    if (m && t.identifier === m.id) {
      let dx = (t.clientX - m.x) / 52, dy = (t.clientY - m.y) / 52;
      const d = Math.hypot(dx, dy);
      if (d > 1) { dx /= d; dy /= d; }
      input.move.x = dx; input.move.y = -dy;
      knob.style.transform = `translate(${dx * 40}px, ${dy * 40}px)`;
    } else if (l && t.identifier === l.id) {
      input.look.x += (t.clientX - l.x) * 0.0062; input.look.y += (t.clientY - l.y) * 0.0062;
      l.x = t.clientX; l.y = t.clientY;
    }
  }
}, { passive: false });
const touchEnd = (e) => {
  for (const t of e.changedTouches) {
    if (sticks.move?.id === t.identifier) { sticks.move = null; input.move.x = input.move.y = 0; stickEl.style.display = 'none'; }
    if (sticks.look?.id === t.identifier) sticks.look = null;
  }
};
canvas.addEventListener('touchend', touchEnd);
canvas.addEventListener('touchcancel', touchEnd);

function holdButton(id, down, up) {
  const el = $(id);
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* 古い端末 */ } el.classList.add('held'); if (game && !paused) down(); });
  // 押した瞬間に画面が変わっても、指を離した動作が、下に出てきたボタンを押したことにならないように
  el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  const end = () => { el.classList.remove('held'); up?.(); };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
holdButton('b-act', () => game.press(), () => game?.release());
holdButton('b-crouch', () => act.crouch());
holdButton('b-torch', () => act.torch());
holdButton('b-jump', () => game.jump());
holdButton('b-throw', () => game.throwHeld());
holdButton('b-run', () => { input.touchRun = true; }, () => { input.touchRun = false; });
holdButton('b-breath', () => { input.touchBreath = true; }, () => { input.touchBreath = false; });
holdButton('b-out', () => game.unhide());
holdButton('b-meow', () => meow(game));
$('b-bag').onclick = () => toggleBag();
$('bagclose').onclick = () => toggleBag(false);
$('b-menu').onclick = () => toggleMenu(true);
$('menuback').onclick = () => toggleMenu(false);
$('menuagain').onclick = () => through(() => start(current.mode, current.seed, {}, current.level));
$('menuhow').onclick = () => { $('how').hidden = false; };
$('menuhome').onclick = () => through(openTitle);
$('b-mute').onclick = () => { sound.setMuted(!sound.muted); $('b-mute').classList.toggle('off', sound.muted); };

for (const b of document.querySelectorAll('#safekeys button')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (game?.pad && !paused) game.padPress(b.dataset.k); });
$('safeclose').onclick = () => { game?.closePad(); lock(); };

$('share').onclick = () => ui.share();

$('start-daily').onclick = () => through(() => start('daily'));
$('start-random').onclick = () => through(() => start('random'));
$('again').onclick = () => through(() => start(current.mode, current.seed, {}, current.level));
for (const id of ['start-lesson', 'howlesson']) $(id).onclick = () => through(() => start('lesson'));
$('lessondaily').onclick = () => through(() => start('daily'));
$('lessonhome').onclick = () => $('totitle').click();
for (const b of $('levels').children) b.onclick = () => { setLevel(b.dataset.level); drawLevels(); };
// 道具の絵は、いま建っている家の画面を借りて描く
const openDogu = () => { ui.showDogu((shape) => { const g = demo || game; return g ? photo.thumb(g, shape) : null; }); if (demo || game) draw(); };
$('b-dogu').onclick = $('rdogu').onclick = openDogu;
$('doguclose').onclick = () => { $('dogu').hidden = true; $('b-dogu').classList.toggle('new', canBuy()); };
$('another').onclick = () => through(() => start('random'));
$('start-duel').onclick = () => through(() => start('duel', duel.seed));
ui.enterHouse = (seed) => through(() => start(seed === today() ? 'daily' : 'random', seed));
$('b-banzuke').onclick = () => ui.showBanzuke(ui.enterHouse);
$('bzclose').onclick = () => { $('banzuke').hidden = true; };
$('b-name').onclick = () => ui.askName(() => { $('b-name').textContent = myName() ? `泥棒名：${myName()}` : '泥棒名を決める'; });
$('b-how').onclick = () => { $('how').hidden = false; };
$('howclose').onclick = () => { $('how').hidden = true; };
$('save').onclick = () => ui.save();
$('showtext').onclick = () => { $('textbox').hidden = !$('textbox').hidden; if (!$('textbox').hidden) $('textbox').scrollIntoView({ block: 'end' }); };
$('totitle').onclick = () => through(() => { duel = null; openTitle(); });
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('sharetext').value); $('copy').textContent = 'コピーしました'; } catch { $('sharetext').select(); $('copy').textContent = '選択しました。コピーしてください'; }
  setTimeout(() => { $('copy').textContent = '文章をコピー'; }, 2200);
};

// スマホでは、アドレスバーが出入りすると、見えている高さが変わる。知らせ(resize)が来ない端末もあるので、描きながらときどき測り直す
let size = '';
const seenSize = () => { const v = window.visualViewport, z = v && Math.abs(v.scale - 1) < 0.01 ? v.height + v.offsetTop : 0; return Math.max(window.innerHeight, Math.round(z)); };
const sizeKey = () => [window.innerWidth, seenSize(), canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio].join();
function resize() {
  const see = seenSize(); document.documentElement.style.setProperty('--mieru', `${see}px`);
  // w, h は文字とボタンの広さ、full は絵の広さ。絵のほうが下へ長いときは、真ん中の点と視線がずれないように、はみ出した分だけ下を描き足す
  const w = canvas.clientWidth || window.innerWidth, full = canvas.clientHeight || see, h = Math.min(full, $('hud').offsetHeight || see);
  look.resize(w, full); size = sizeKey();
  for (const g of [game, demo]) if (g) { const c = g.camera; c.aspect = w / h; c.fov = g === demo ? (w < h ? 74 : 52) : w < h ? 82 : 70; if (full - h > 0.5) c.setViewOffset(w, h, 0, 0, w, full); else if (c.view) c.clearViewOffset(); c.updateProjectionMatrix(); }
}
addEventListener('resize', resize); window.visualViewport?.addEventListener('resize', resize);
setInterval(() => { if (!document.hidden && size && size !== sizeKey()) resize(); }, 400);

function step(dt) {
  if (!game) return;
  if (!touch || keys.size) {
    input.move.x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    input.move.y = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  }
  input.run = !!input.touchRun || keys.has('ShiftLeft') || keys.has('ShiftRight');
  input.breath = !!input.touchBreath || keys.has('Space');
  game.update(dt, input); if (game.lesson && !game.over) updateLesson(game, dt, touch);
  input.look.x = input.look.y = 0;
  ui.update(game, dt);
}
window.__step = step;
window.__input = input;

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0.016)); // 準備を待った直後は、描く時刻のほうが古いことがある
  last = now;
  if (window.__manual || waiting) return;
  if (!paused || demo) look.tick(dt);
  if (demo && !document.hidden) { if (!busy) demoStep(dt); draw(); return; }
  if (!game) return;
  if (!paused && !document.hidden) step(dt);
  if ($('result').hidden || stale) draw();
}
// 懐中電灯の影は、時間帯ではなく画質だけで決める(途中で変えると、全部の材質を準備し直して止まる)
function tune(g) { const cast = look.q.torch; if (g.torchLight.castShadow !== cast) { g.torchLight.castShadow = cast; g.shadow(); } }
function draw() {
  const g = demo || game, G = look.grade; tune(g); G.exposure = EXPO[g.tod]; G.tint.setRGB(...TINT[g.tod]); G.danger = demo ? 0 : g.danger || 0;
  g.cull(); look.draw(g.scene, g.camera); if (stale) { stale.dispose(); stale = null; }
}
requestAnimationFrame(loop);
window.__render = draw;
window.__start = start;
window.__renderer = renderer;
window.__look = look;
window.__ui = ui;

$('buttons').hidden = false;
// 背景の家は、画面を出してから建てる
setTimeout(async () => { if (!window.__manual && !game) { openTitle(); await ready(); } $('loading').hidden = true; }, 60);
