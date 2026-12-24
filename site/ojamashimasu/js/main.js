// 起動、入力(PC/スマホ)、画面の切り替え
import * as THREE from 'three';
import { Game } from './game.js';
import { UI } from './ui.js';
import { Sound } from './audio.js';
import { meow } from './actions.js';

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
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touch ? 1.4 : 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;

const ui = new UI();
const sound = new Sound();
let game = null, stale = null, paused = true, last = 0, current = null;

const input = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, run: false, breath: false };
const keys = new Set();

const dayKey = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

// force はテスト用({ tod: 'night' } など)
function start(mode, seed, force = {}) {
  sound.unlock();
  // 前の家は、次の家を1回描いてから片づける(描画の準備を使い回して、待ち時間を短くする)
  if (game) { stale?.dispose(); stale = game; game.disposed = true; sound.quiet(); }
  ui.clear();
  const key = dayKey();
  const s = seed ?? (mode === 'daily' ? hash('ojama-' + key) : Math.floor(Math.random() * 4294967295));
  current = { mode, seed: s };
  game = new Game({ renderer, sound, ui, seed: s, mode, dayKey: key, force });
  window.__game = game;
  resize();
  $('title').hidden = true; $('result').hidden = true; $('bagpanel').hidden = true;
  $('hud').hidden = false;
  paused = false;
  ui.toast(touch ? '左で移動、右をなぞって見回す' : 'WASDで移動、マウスで見回す、Eで調べる');
  ui.toast(`${game.info.surname}さん家（${game.info.layoutName}）。入れる場所を探そう。持って道路まで戻れば成功`);
  lock();
}

function lock() {
  if (touch || !canvas.requestPointerLock) return;
  try { const r = canvas.requestPointerLock(); r?.catch?.(() => {}); } catch { /* ドラッグ操作にする */ }
}

function toggleBag(open) {
  if (!game || game.over) return;
  const panel = $('bagpanel');
  const show = open ?? panel.hidden;
  panel.hidden = !show;
  paused = show;
  if (!show) { lock(); return; }
  document.exitPointerLock?.();
  const list = $('baglist');
  list.textContent = '';
  if (!game.bag.length) list.textContent = 'まだ何も入っていません';
  game.bag.forEach((it, i) => {
    const row = document.createElement('div');
    row.className = 'bagrow';
    const name = document.createElement('span');
    name.textContent = `${it.name}　${it.value.toLocaleString('ja-JP')}円　${it.weight}kg`;
    const b = document.createElement('button');
    b.textContent = '置く';
    b.onclick = () => { game.drop(i); toggleBag(true); };
    row.append(name, b);
    list.append(row);
  });
}

const act = {
  crouch: () => { const p = game.player; if (!p.hidden && !p.climbing && !p.box) { p.crouch = !p.crouch; $('b-crouch').classList.toggle('on', p.crouch); } },
  torch: () => { game.player.torch = !game.player.torch; $('b-torch').classList.toggle('on', game.player.torch); },
};

// ボタンに残ったフォーカスで Space が押し直されないようにする
addEventListener('click', (e) => e.target.closest?.('button')?.blur());

addEventListener('keydown', (e) => {
  if (!game || game.over || $('hud').hidden) return;
  if (e.code === 'Tab') { e.preventDefault(); toggleBag(); return; }
  if (e.code === 'Escape' && !$('bagpanel').hidden) toggleBag(false);
  if (paused) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'KeyE') game.press();
  if (e.code === 'KeyC') act.crouch();
  if (e.code === 'KeyF') act.torch();
  if (e.code === 'KeyM') $('map').classList.toggle('off');
});
addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'KeyE') game?.release(); });
addEventListener('blur', () => { keys.clear(); game?.release(); });

// マウス:固定できるときは固定、できないときはドラッグで見回す
let drag = null;
canvas.addEventListener('mousedown', (e) => {
  if (!game || paused) return;
  if (document.pointerLockElement === canvas) { if (e.button === 0) game.press(); return; }
  drag = { x: e.clientX, y: e.clientY };
  lock();
});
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
  const end = () => { el.classList.remove('held'); up?.(); };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
holdButton('b-act', () => game.press(), () => game?.release());
holdButton('b-crouch', () => act.crouch());
holdButton('b-torch', () => act.torch());
holdButton('b-run', () => { input.touchRun = true; }, () => { input.touchRun = false; });
holdButton('b-breath', () => { input.touchBreath = true; }, () => { input.touchBreath = false; });
holdButton('b-out', () => game.unhide());
holdButton('b-meow', () => meow(game));
$('b-bag').onclick = () => toggleBag();
$('bagclose').onclick = () => toggleBag(false);
$('b-mute').onclick = () => { sound.setMuted(!sound.muted); $('b-mute').textContent = sound.muted ? '音 OFF' : '音 ON'; };

$('share').onclick = () => ui.share();

$('start-daily').onclick = () => start('daily');
$('start-random').onclick = () => start('random');
$('again').onclick = () => start(current.mode, current.seed);
$('another').onclick = () => start('random');
$('totitle').onclick = () => { $('result').hidden = true; $('hud').hidden = true; $('title').hidden = false; paused = true; sound.quiet(); };
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('sharetext').value); $('copy').textContent = 'コピーしました'; } catch { $('sharetext').select(); $('copy').textContent = '選択しました。コピーしてください'; }
  setTimeout(() => { $('copy').textContent = '文章をコピー'; }, 2200);
};

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  if (game) {
    game.camera.aspect = w / h;
    game.camera.fov = w < h ? 82 : 70;
    game.camera.updateProjectionMatrix();
  }
}
addEventListener('resize', resize);

function step(dt) {
  if (!game) return;
  if (!touch || keys.size) {
    input.move.x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    input.move.y = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  }
  input.run = !!input.touchRun || keys.has('ShiftLeft') || keys.has('ShiftRight');
  input.breath = !!input.touchBreath || keys.has('Space');
  game.update(dt, input);
  input.look.x = input.look.y = 0;
  ui.update(game, dt);
}
window.__step = step;
window.__input = input;

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  if (!game || window.__manual) return;
  if (!paused && !document.hidden) step(dt);
  draw();
}
function draw() { renderer.render(game.scene, game.camera); if (stale) { stale.dispose(); stale = null; } }
requestAnimationFrame(loop);
window.__render = draw;
window.__start = start;
window.__renderer = renderer;

$('loading').hidden = true;
$('buttons').hidden = false;
