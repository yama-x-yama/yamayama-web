// ゲーム本体:1回分の「家」と、その中で起きることすべて
import * as THREE from 'three';
import { World, LIGHTS, LIT, lambert, mergeBy } from './world.js';
import { buildHouse } from './house.js';
import { makeTextures, skyTexture } from './textures.js';
import { NavGrid, Resident, Passer, Dog, detail } from './npc.js';
import { ACTS, DEEDS, actTargets, idleTarget, meow, describe } from './actions.js';
import { plan } from './events.js';
import { LOOT_SHAPE } from './items.js';
import { WORTH } from './goods.js';
import { Physics } from './physics.js';
import { body } from './body.js';
import { stones } from './stones.js';
import { climb } from './climb.js';
import { tricks } from './tricks.js';
import { Hands } from './hands.js';
import { pickTasks, updateTasks, haul } from './tasks.js';
import { lawn, shafts, Dust } from './nature.js';
import { makeRng, clamp, wrap, floorOf, segBox, F1, F2 } from './util.js';

export const TOD = { day: '昼 14:00', evening: '夕方 18:30', night: '深夜 2:00' };
const BAG_MAX = 12;


// 懐中電灯の光の形:真ん中が明るく、まわりに輪が残る
let beamMap = null;
function torchMap() {
  if (beamMap) return beamMap; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  const q = g.createRadialGradient(128, 128, 0, 128, 128, 124); for (const [t, v] of [[0, 255], [0.16, 238], [0.34, 150], [0.52, 96], [0.62, 104], [0.7, 82], [0.86, 34], [1, 0]]) q.addColorStop(t, `rgb(${v},${v},${Math.round(v * 0.96)})`); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
  beamMap = new THREE.CanvasTexture(c); beamMap.colorSpace = THREE.SRGBColorSpace; beamMap.userData.keep = true; return beamMap;
}

export class Game {
  // force はチェック用:{ tod, layout, dog, cat, residents:[...], quiet:true(出来事なし) }
  constructor({ renderer, sound, ui, seed, mode, dayKey, force = {} }) {
    Object.assign(this, { renderer, sound, ui, seed, mode, dayKey, force });
    this.rng = makeRng(seed ^ 0x9e3779b9);
    const hr = makeRng(seed);
    this.tod = hr.pick(['day', 'evening', 'night']);
    if (force.tod) this.tod = force.tod;
    this.time = 0; this.over = false; this.events = []; this.markers = []; this.investigations = 0; this.visited = new Set();
    this.did = new Map(); this.fired = []; this.returns = [];
    this.power = true; this.sw = new Map(); this.lightsOn = new Set(); this.tvOn = false; this.watching = false;
    this.hose = 0; this.rain = 0; this.cover = 0; this.robotOn = 0; this.peekT = 0; this.sensorOn = false; this.wary = false; this.noiseLevel = 0;
    this.shoes = null; this.prints = { n: 0, at: [], noticed: false };

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.05, 150);
    this.camera.rotation.order = 'YXZ';
    this.world = new World(this.scene, makeTextures());
    this.info = buildHouse(this.world, hr, { ...force, seed });
    this.setupLights();
    { const R = this.info.rooms, fp = this.info.fp; this.world.finalize((c) => { const f = c.y > 2.95 ? 1 : 0, i = R.findIndex((r) => (r.floor ? 1 : 0) === f && c.x > r.x0 - 0.06 && c.x < r.x1 + 0.06 && c.z > r.z0 - 0.06 && c.z < r.z1 + 0.06); return i >= 0 ? i : c.z > fp[3] ? 'front' : Math.abs(c.x) > 9 ? 'far' : c.y > 2.95 ? 'top' : c.x < 0 ? 'left' : 'right'; }); }
    { const g = lawn(this.world, this.info, this.world.leaves.blade, detail.k < 1 ? 800 : 1500); if (g) this.scene.add(g); const b = shafts(this.info, this.sun.position, this.tod); if (b) this.scene.add(b); this.shafts = b; this.dust = new Dust(this.scene); }
    this.nav = new NavGrid(this.world, this.info);
    this.setupEffects();
    this.player = { x: this.info.gate, y: 0, z: 10.6, yaw: 0, pitch: -0.02, crouch: false, run: false, height: 1.65, eye: 1.55, hidden: null, moving: false, stride: 0, torch: false, breath: 1, holding: false, climbing: null, shoes: true, stones: 0, snack: 2, lung: 1, gloves: false, ladder: false, boots: false, box: false };
    this.bag = []; this.loot = 0; this.entry = null; this.usedKey = false; this.wasInside = false;
    this.act = null; this.target = null; this.hold = null;
    this.setupResidents(hr);
    this.passer = new Passer(this);
    if (this.info.hasDog) this.dog = new Dog(this, this.info.dogAt[0] + 0.7, this.info.dogAt[1] + 0.35);
    if (!force.quiet) plan(this, hr);
    this.setTricks(); this.tasks = pickTasks(this, makeRng(seed ^ 0x7a5c)); this.fine = true;
    if (Physics.on && !force.still) this.phys = new Physics(this);
    this.shadow();
  }

  // ---------- 明かり ----------
  setupLights() {
    const s = this.scene, night = this.tod === 'night', eve = this.tod === 'evening', fp = this.info.fp;
    s.background = new THREE.Color(night ? 0x28304e : eve ? 0xf2bc8c : 0xdce8f0);
    s.fog = new THREE.Fog(s.background.getHex(), 26, 75);
    const at = night ? [-8, 14, 10] : eve ? [-16, 7, 8] : [9, 15, 11];
    const sky = new THREE.Mesh(new THREE.SphereGeometry(72, 48, 28), new THREE.MeshBasicMaterial({ map: skyTexture(this.tod, new THREE.Vector3(...at)), side: THREE.BackSide, fog: false, depthWrite: false })); s.add(sky);
    s.add(night ? new THREE.HemisphereLight(0x8a9bd4, 0x4a4252, 1.1) : eve ? new THREE.HemisphereLight(0xc9b8dc, 0x86705e, 1.6) : new THREE.HemisphereLight(0xdce9ff, 0xb3a78e, 1.65));
    const sun = new THREE.DirectionalLight(night ? 0x93a8e8 : eve ? 0xff9a55 : 0xfff0d6, night ? 0.8 : eve ? 3.6 : 3.9);
    sun.position.set(...at);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 45 });
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
    s.add(sun); this.sun = sun;
    // 点光源は必ず LIGHTS 個。順番は 室内6・目の慣れ・街灯・センサーライト(world.js の箱と対応)
    this.pool = [];
    for (let i = 0; i < LIGHTS - 3; i++) { const l = new THREE.PointLight(0xffe0b0, 0, 8, 1.35); s.add(l); this.pool.push({ light: l, src: null }); }
    this.eyeLight = new THREE.PointLight(0x8fa0d0, night ? 0.9 : eve ? 0.35 : 0, 4.5, 1.4); s.add(this.eyeLight);
    const lamp = new THREE.PointLight(0xffd9a0, night ? 16 : eve ? 5 : 0, 11, 1.35); lamp.position.copy(this.info.streetLamp); s.add(lamp);
    this.sensorLight = new THREE.PointLight(0xfff6df, 0, 9, 1.3); s.add(this.sensorLight);
    this.torchLight = new THREE.SpotLight(0xfff1d6, 0, 13, 0.56, 0.55, 1.15); this.torchTarget = new THREE.Object3D(); this.torchLight.target = this.torchTarget; s.add(this.torchLight, this.torchTarget);
    this.torchLight.map = torchMap(); this.torchLight.shadow.mapSize.set(1024, 1024); this.torchLight.shadow.bias = -0.0025; this.torchLight.shadow.radius = 2.5; this.torchLight.shadow.camera.near = 0.12; this.sun.shadow.autoUpdate = false; this.sun.shadow.needsUpdate = true;
    // 部屋ごとの「照らしてよい箱」
    this.boxes = {};
    for (const r of this.info.rooms) {
      if (!r.key) continue;
      const b = this.boxes[r.key] || (this.boxes[r.key] = { x0: 99, x1: -99, z0: 99, z1: -99, y0: r.floor ? 3.0 : 0, y1: r.floor ? 5.95 : 3.0 });
      b.x0 = Math.min(b.x0, r.x0 - 0.03); b.x1 = Math.max(b.x1, r.x1 + 0.03); b.z0 = Math.min(b.z0, r.z0 - 0.03); b.z1 = Math.max(b.z1, r.z1 + 0.03);
    }
    // 狭い部屋に灯りが多いとまぶしいので、広さに合わせて弱める
    for (const l of this.info.lights) { const same = this.info.lights.filter((q) => q.room === l.room).reduce((n, q) => n + q.power, 0), area = this.info.rooms.filter((r) => r.key === l.room).reduce((n, r) => n + (r.x1 - r.x0) * (r.z1 - r.z0), 0); l.k = clamp(area * 0.62 / same, 0.5, 1); }
    // 窓の光も同じ(縁側のように窓が続く細い部屋は、合計を抑える)
    for (const w of this.info.windows) { if (!w.room) continue; const sum = this.info.windows.filter((q) => q.room === w.room).reduce((n, q) => n + Math.min(4.2, q.area * 1.9), 0), area = this.info.rooms.filter((r) => r.key === w.room).reduce((n, r) => n + (r.x1 - r.x0) * (r.z1 - r.z0), 0); w.k = Math.min(1, (2 + area * 0.25) / sum); }
    if (this.info.stairs) { if (this.boxes.hall) this.boxes.hall.y1 = 4.2; if (this.boxes.up) this.boxes.up.y0 = 1.8; }
    const n = LIGHTS, all = 99;
    for (let i = 0; i < n; i++) { LIT.roomMin.value[i].set(-all, -all, -all); LIT.roomMax.value[i].set(all, all, all); }
    LIT.roomMin.value[n - 2].set(-all, -all, fp[3] + 0.04);
    for (const i of [0, 1]) { LIT.inMin.value[i].set(fp[0], 0.08, fp[2]); LIT.inMax.value[i].set(fp[1], 5.62, fp[3]); }
    if (night) LIT.indoor.value.set(0.7, 0.7, 0.7); else if (eve) LIT.indoor.value.set(1.0, 0.88, 0.76); else LIT.indoor.value.set(1.36, 1.27, 1.16); // 家の中は、空の青さより壁の照り返しの色
  }

  setupEffects() {
    // 雨
    const v = [], r = makeRng(5);
    for (let i = 0; i < 420; i++) { const x = r.range(-7, 7), z = r.range(-7, 7), y = r.range(0, 7); for (const k of [0, 7]) v.push(x, y + k, z, x + 0.03, y + k + 0.42, z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    this.rainLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xcfdcea, transparent: true, opacity: 0.45 }));
    this.rainLines.visible = false; this.rainLines.frustumCulled = false; this.scene.add(this.rainLines);
    // 土足の足跡
    const sole = new THREE.CircleGeometry(0.05, 12); sole.scale(0.85, 1.35, 1); sole.translate(0, 0.05, 0); const heel = new THREE.CircleGeometry(0.035, 10); heel.translate(0, -0.07, 0);
    const pg = mergeBy([[sole, 1], [heel, 1]])[0].geometry; pg.rotateX(-Math.PI / 2);
    this.printMesh = new THREE.InstancedMesh(pg, lambert({ color: 0x4a3522, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 80);
    this.printMesh.count = 0; this.printMesh.frustumCulled = false; this.scene.add(this.printMesh);
  }

  // 見えるはずのない部屋の物を描かない:別の階、遠くの部屋の小物
  cull() {
    const c = this.camera.position, R = this.info.rooms, low = detail.k < 1, fl = c.y > 2.95 ? 1 : 0, here = R.find((r) => (r.floor ? 1 : 0) === fl && c.x > r.x0 && c.x < r.x1 && c.z > r.z0 && c.z < r.z1), open = !here || here.key === 'hall' || here.key === 'up' || this.sun.shadow.needsUpdate, far = here ? (low ? 5.5 : 99) : low ? 4.5 : 11;
    for (const m of this.world.zones) { const r = R[m.userData.zone], d = m.userData.small ? Math.hypot(Math.max(r.x0 - c.x, 0, c.x - r.x1), Math.max(r.z0 - c.z, 0, c.z - r.z1)) : 0; m.visible = (open || (r.floor ? 1 : 0) === fl || r.key === 'hall' || r.key === 'up') && (d < far || (this.sun.shadow.needsUpdate && !low)); }
  }

  shadow() { this.sun.shadow.needsUpdate = true; this.renderer.shadowMap.needsUpdate = true; }

  // ---------- 住人 ----------
  setupResidents(r) {
    const t = this.tod, S = this.info.stations, f = this.force;
    let list;
    if (t === 'day') list = r.pick([[], ['gran'], ['mother'], ['mother'], ['mother', 'gran']]);
    else if (t === 'evening') list = r.pick([['mother', 'child'], ['mother', 'child', 'gran'], ['mother'], ['child'], ['mother', 'gran']]);
    else list = r.pick([['father', 'mother', 'child'], ['father', 'mother', 'child', 'gran'], ['mother', 'child'], ['father', 'mother']]);
    if (f.residents) list = f.residents;
    if (t === 'night') list = list.filter((q) => S[`bed_${q}`]);
    const start = {
      day: { father: ['desk_study', 'sofa'], mother: ['kitchen', 'wash', 'kotatsu', 'veranda'], child: ['desk_kid', 'kotatsu'], gran: ['butsudan', 'kotatsu', 'bed_gran'] },
      evening: { father: ['sofa'], mother: ['kitchen'], child: ['desk_kid', 'kotatsu'], gran: ['kotatsu', 'butsudan'] },
    }[t];
    const used = new Set();
    this.residents = list.map((type) => {
      const at = r(), all = t === 'night' ? [`bed_${type}`] : start[type].filter((k) => S[k]), open = all.filter((k) => !used.has(k)), opts = open.length ? open : all;
      used.add(opts[Math.floor(at * opts.length)]);
      const res = new Resident(this, type, opts[Math.floor(at * opts.length)]);
      if (t === 'night') res.home = `bed_${type}`; else if (res.state === 'sleep') res.nap = r.range(50, 130);
      return res;
    });
    const cat = r.chance(0.4), col = r.pick([0xd8953f, 0x333333, 0xeeeae0, 0x8a8a8a]), catAt = r.pick(['kotatsu', 'butsudan', 'desk_kid', 'sofa']);
    this.hasCat = f.cat ?? cat;
    if (this.hasCat) this.residents.push(new Resident(this, 'cat', catAt, { color: col }));

    const home = new Set(list), dad = r(), carOut = r(), at = r.range(55, 130), kid = r.chance(0.75);
    const returner = f.quiet ? null : !home.has('father') && t !== 'night' && dad < (t === 'evening' ? 0.75 : 0.35) ? 'father' : list.length === 0 ? 'mother' : null;
    this.family = ['father', 'mother', 'child', 'gran'].filter((q) => home.has(q) || q === 'father' || q === 'mother' || (q === 'child' && kid));
    this.carAway = false;
    if (returner === 'father' || (t === 'day' && carOut < 0.7)) this.setCar(false);
    this.arriveAt = returner ? at : Infinity; if (returner) this.later(at, () => this.arrival(returner));
  }

  setCar(present) {
    for (const q of this.phys?.car || []) q.setEnabled(present);
    this.carAway = !present; this.info.car.visible = present;
    for (const c of this.info.carCols) [c.y0, c.y1] = present ? c.up : [-10, -9];
    this.shadow();
  }

  people() { return this.residents.filter((r) => r.person && !r.gone); }
  // 手が空いている人のうち、いちばん近い人
  helper(key) {
    const s = this.info.stations[key] || this.info.stations.genkan, d = (r) => Math.hypot(r.x - s.x, r.z - s.z) + (r.floor !== s.floor ? 6 : 0);
    return this.people().filter((r) => r.free).sort((a, b) => d(a) - d(b))[0] || null;
  }
  remove(res) { res.gone = true; this.scene.remove(res.mesh); this.residents = this.residents.filter((q) => q !== res); }

  later(sec, fn) { this.events.push({ t: this.time + sec, fn }); }
  count(id) { this.did.set(id, (this.did.get(id) || 0) + 1); }
  done(id, msg, kind = 'get') { this.count(id); if (msg) this.ui.toast(msg, kind); }

  // 家族が帰ってくる
  arrival(type) {
    if (this.over) return;
    const f = this.info.front, dad = type === 'father';
    this.emit('car', dad ? this.info.carPos : { x: f.x, y: 0.8, z: 9 });
    this.ui.toast(dad ? '車の音がする……！' : '表で足音と袋の音がする……！', 'warn');
    this.later(5, () => { if (dad) { this.setCar(true); this.keyBack(); } this.emit('keys', { x: f.x, y: 1.2, z: f.z + 0.1 }); this.ui.toast('玄関で鍵の音がする！', 'warn'); });
    this.later(8.5, () => {
      if (this.over) return;
      const d = f.door, forgotOpen = d.leftOpen || d.open > 0.3, p = this.player;
      d.anim = { to: 1, speed: 1.6 }; this.emit('door', d.pos);
      const res = new Resident(this, type, 'genkan');
      Object.assign(res, { x: f.inX, z: f.inZ, y: F1, h: Math.PI, targetH: Math.PI, home: 'sofa' }); this.residents.push(res);
      if (!p.hidden && !(p.box && !p.moving) && Math.abs(p.x - f.x) < 3.5 && p.z > f.z - 0.1 && p.z < 9.2 && p.y < 1) { this.caught('seen', res); return; }
      this.later(2.5, () => { d.anim = { to: 0, speed: 1.6 }; d.leftOpen = false; });
      if (forgotOpen) { res.say('……玄関が開いてる？'); res.alert = 0.9; const s = this.info.stations.dining; res.investigate(s.x, s.floor, s.z); } else { res.say('ただいま〜'); res.gotoStation(dad ? 'sofa' : 'kitchen'); }
    });
  }

  routine(type) {
    const list = type === 'cat' ? ['kotatsu', 'butsudan', 'kitchen', 'dining', 'desk_kid', 'desk_study', 'sofa']
      : type === 'father' ? ['sofa', 'kotatsu', 'desk_study', 'wc', 'kitchen', 'bath', 'washitsu']
        : type === 'child' ? ['desk_kid', 'desk_kid', 'kotatsu', 'sofa', 'wc', 'wc2', 'kitchen']
          : type === 'gran' ? ['butsudan', 'washitsu', 'kotatsu', 'wc']
            : this.tod === 'evening' ? ['kitchen', 'kitchen', 'kitchen', 'dining', 'kotatsu', 'wc', 'wash'] : ['kitchen', 'wash', 'kotatsu', 'veranda', 'dining', 'wc', 'butsudan', 'sofa'];
    return list.filter((k) => this.info.stations[k]);
  }

  // 次の居場所。ほかの人がいる(向かっている)所は避ける
  nextStation(res) { const list = this.routine(res.type), free = list.filter((k) => !this.residents.some((r) => r !== res && r.station === k)); return this.rng.pick(free.length ? free : list); }

  // ---------- 場所 ----------
  inside(p) { const [x0, x1, z0, z1] = this.info.fp; return !(p.y > this.info.roofY) && p.x > x0 + 0.05 && p.x < x1 - 0.05 && p.z > z0 + 0.05 && p.z < z1 - 0.05; }
  roomAt(x, z, floor) { return this.info.rooms.find((r) => r.floor === floor && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1); }
  roomKey(r) { return this.roomAt(r.x, r.z, r.floor ?? floorOf(r.y))?.key || null; }
  isLit(x, z, y) {
    if (this.tod === 'day') return true;
    if (!this.inside({ x, z })) {
      if (this.tod === 'evening') return true;
      const s = this.sensorOn && this.info.sensors.some((q) => q.t > 0 && x > q.zone[0] - 0.4 && x < q.zone[1] + 0.4 && z > q.zone[2] - 0.4 && z < q.zone[3] + 0.4);
      return s || Math.hypot(x - this.info.streetLamp.x, z - this.info.streetLamp.z) < 4.5;
    }
    const k = this.roomAt(x, z, floorOf(y))?.key;
    return !!k && this.lightsOn.has(k);
  }

  // ---------- 音 ----------
  spatial(pos) {
    const p = this.player, dx = pos.x - p.x, dz = pos.z - p.z, d = Math.hypot(dx, dz);
    const df = floorOf(pos.y - 0.2) - floorOf(p.y);
    const rel = Math.atan2(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw), -dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw));
    const occ = df !== 0 || !this.world.los({ x: p.x, y: p.y + p.eye, z: p.z }, { x: pos.x, y: pos.y + 0.9, z: pos.z }, null, true);
    const gain = Math.pow(clamp(1 - d / 17, 0, 1), 1.2) * (df ? 0.6 : 1) * (occ ? 0.75 : 1) * (this.cover > 0 ? 0.6 : this.rain > 0 ? 0.8 : 1);
    return { gain, pan: Math.sin(rel) * 0.9, muffle: occ, df, dist: d };
  }

  // 家の側で出た音(住人の足音など)。画面の輪にも方向を出す
  emit(kind, pos, src) {
    const sp = this.spatial(pos);
    this.sound.play(kind, sp, kind === 'step' ? this.world.ground(pos.x, pos.z, pos.y).kind : undefined);
    const type = { step: 'step', paw: 'paw', meow: 'paw', purr: 'paw', bark: 'dog', door: 'door', keys: 'door', unlock: 'door', car: 'car', voice: 'voice', chime: 'chime', ring: 'ring', melody: 'ring', alarm: 'ring', ding: 'ring', rin: 'ring', stone: 'stone', snore: 'snore', tv: 'tv', water: 'tv', flush: 'tv', hum: 'tv', breaker: 'door', pip: 'ring', buzz: 'ring', engine: 'car' }[kind] || 'tv';
    if (sp.gain > 0.04) this.markers.push({ x: pos.x, z: pos.z, type, df: sp.df, str: sp.gain, t: type === 'snore' ? 0.7 : 1, src });
  }

  say(who, text, dur) {
    if (who.type === 'cat' || who.gone) return;
    const sp = this.spatial({ x: who.x, y: who.y || 0, z: who.z });
    this.sound.play('voice', sp, who.type || 'passer');
    if (sp.dist < 11 || this.over) {
      this.ui.subtitle(`${sp.df > 0 ? '（上の階）' : sp.df < 0 ? '（下の階）' : ''}${who.name}「${text}」`, dur);
      this.markers.push({ x: who.x, z: who.z, type: 'voice', df: sp.df, str: Math.max(0.5, sp.gain), t: 1.6 });
    }
  }

  // 雨・電車・水音・テレビなどで、音がどれだけ紛れるか(1 = 紛れない)
  masking() {
    let m = 1;
    if (this.cover > 0) m *= 0.5;
    if (this.rain > 0) m *= 0.7;
    if (this.hose > 0) m *= 0.75;
    if (this.tvOn) m *= 0.8;
    if (this.robotOn > 0) m *= 0.88;
    return Math.max(0.4, m);
  }

  // 自分が出した音。住人に聞こえるかもしれない
  noise(r, pos, sound, arg, kind) {
    const p = this.player, at = pos || { x: p.x, y: p.y + 0.2, z: p.z };
    if (sound) this.sound.play(sound, { gain: clamp(0.15 + r / 12, 0, 1), pan: 0, muffle: false, bare: !p.shoes }, arg);
    this.noiseLevel = Math.max(this.noiseLevel || 0, r);
    const eff = kind ? r : r * this.masking();
    for (const res of this.residents) { const before = res.hunting; res.hear({ x: at.x, y: at.y, z: at.z, r: eff, kind }); if (!before && res.hunting) this.investigations++; }
  }

  // ---------- お宝 ----------
  bagValue() { return this.loot; }
  bagWeight() { return this.bag.reduce((s, i) => s + i.weight, 0); }
  // 荷物の重さ(風呂敷+手に持った物)。0〜1 で、1 がいちばん重い
  load() { return Math.min(1, (this.bagWeight() + (this.player.held ? this.player.held.mass * 0.75 : 0)) / 13); }
  take(name, value, weight, src = null, shape = null) {
    if (this.bagWeight() + weight > BAG_MAX) { this.ui.toast(`重くて持てない（${name} ${weight}kg）`); return false; }
    this.bag.push({ name, value, weight, src, shape: src?.ranges || src?.parts ? src : shape || src?.shape || LOOT_SHAPE[name] || 'pouch' }); this.loot += value;
    this.ui.toast(value ? `${name}　+${value.toLocaleString('ja-JP')}円` : `${name}　（0円）`, value >= 30000 ? 'big' : 'get');
    const w = this.bagWeight(), lv = w > 8 ? 2 : w > 4.5 ? 1 : 0; if (lv > (this.heavy || 0)) this.ui.toast(lv > 1 ? 'ずっしり重い。走れず、足音も響く' : '風呂敷が重くなってきた。足が遅くなる', 'noise'); this.heavy = lv;
    return true;
  }
  unbag(it) { const i = this.bag.findIndex((q) => q.src === it); if (i < 0) return false; this.loot -= this.bag[i].value; this.bag.splice(i, 1); return true; }
  drop(i) {
    const it = this.bag[i], p = this.player;
    if (!it) return;
    this.bag.splice(i, 1); this.loot -= it.value;
    if (it.src?.parts) { // 動く物は、また動く物として足元へ
      const b = it.src.body, off = b.home.y - b.box.min.y; this.phys.launch(b, { x: p.x - Math.sin(p.yaw) * 0.5, y: p.y + off + 0.1, z: p.z - Math.cos(p.yaw) * 0.5 }, { x: 0, y: 0, z: 0 }, 0); b.thrown = 0;
    } else if (it.src) { // 足元に置く。あとで拾い直せる
      const s = it.src, x = p.x - Math.sin(p.yaw) * 0.25, z = p.z - Math.cos(p.yaw) * 0.25;
      s.mesh.position.set(x, p.y + 0.002, z); s.pos = new THREE.Vector3(x, p.y + (s.mesh.userData.h || 0.1) / 2, z); s.floor = floorOf(p.y); s.taken = false; this.scene.add(s.mesh); if (this.phys && s.phys) this.phys.restore(s.phys, s.mesh); if (!s.ranges) this.returns = this.returns.filter((q) => q.it !== s); else if (!this.info.items.includes(s)) this.info.items.push(s);
    }
    this.noise(2 + it.weight, null, 'block'); this.ui.toast(`${it.name}を置いた`);
  }

  // ---------- 調べる・開ける ----------
  targets() {
    const out = [], p = this.player, W = this.world, info = this.info, inside = this.inside(p), fl = floorOf(p.y), front = info.front.door;
    for (const d of W.doors) {
      let label = `${d.name}${d.locked ? '（鍵）' : d.open > 0.5 ? 'を閉める' : 'を開ける'}`, short = d.locked ? '鍵' : d.open > 0.5 ? '閉める' : '開ける';
      if (d.locked && d.exterior && inside) { label = `${d.name}の鍵を開ける`; short = '鍵を開ける'; } else if (d.locked && d === front && info.key.found) { label = '合鍵で玄関を開ける'; short = '鍵を開ける'; }
      out.push({ pos: d.pos, type: 'door', door: d, label, short, sub: d.locked ? '' : d.open < 0.2 && p.crouch ? '長押し：そっと／じっとしていると聞き耳' : '長押し：そっと／ちょん押し：素早く', reach: 1.9 });
    }
    for (const c of info.containers) {
      if (!c.searched) out.push({ pos: c.pos, type: 'search', c, label: `${c.name}を調べる`, short: '調べる', sub: '長押し', hold: 1.3, reach: 1.9 });
      else if (c.opened) out.push({ pos: c.pos, type: 'closebox', c, label: `${c.name}を閉めておく`, short: '閉める', sub: '痕跡を消す', reach: 1.9 });
    }
    for (const it of info.items) if (!it.taken) out.push({ pos: it.pos, type: 'item', it, label: `${it.name}を盗る`, short: '盗る', sub: it.weight >= 1 ? `${it.weight}kg` : '', reach: 2.1 });
    for (const it of W.props) { // 棚や机の上の小物。よく見たときだけ選べる
      if (it.away || it.fl !== fl) continue; const c = it.mid, dx = p.x - c.x, dz = p.z - c.z; if (dx * dx + dz * dz > 3.4) continue; if (it.act && !it.act.gone && (!ACTS[it.act.kind].can || ACTS[it.act.kind].can(this, it.act))) continue;
      out.push({ pos: { x: c.x + dx * 0.07, y: c.y + 0.02, z: c.z + dz * 0.07 }, type: 'prop', it, label: `${it.name}を盗る`, short: '盗る', sub: `${it.value.toLocaleString('ja-JP')}円${it.weight >= 1 ? `、${it.weight}kg` : ''}`, reach: 1.85 });
    }
    const neko = this.bag.find((q) => q.src?.shape === 'neko');
    for (const b of this.returns) if (b.t < this.time && !b.neko && (!b.it.ranges || this.bag.some((q) => q.src === b.it))) out.push({ pos: b.pos, type: 'return', b, label: `${b.it.name}を元に戻す`, short: '戻す', sub: neko && neko.src !== b.it ? '長押し：招き猫を身代わりに置く' : '', hold: 0.7, reach: 1.9 });
    for (const h of W.hides) {
      if (h.floor !== fl || (h.pretend && this.residents.some((r) => r.state === 'sleep' && r.floor === fl && Math.hypot(r.mesh.position.x - h.pos.x, r.mesh.position.z - h.pos.z) < 1.7))) continue;
      out.push({ pos: h.pos, type: 'hide', h, label: h.pretend ? `${h.name}で寝ているふりをする` : `${h.name}に隠れる`, short: h.pretend ? '寝たふり' : '隠れる', reach: 1.7 });
    }
    if (this.phys) for (const b of this.phys.bodies) {
      if (b.gone || b.stuck || b.item || b === p.held) continue; const t = b.body.translation(); if (Math.abs(t.x - p.x) > 2 || Math.abs(t.z - p.z) > 2 || Math.abs(t.y - p.y - 0.9) > 1.9) continue;
      const pos = { x: t.x, y: t.y, z: t.z }, loot = b.rec.loot;
      if (b.kind === 'pebble') { out.push({ pos, type: 'pebble', b, label: '小石を拾う', short: '拾う', sub: 'ポケットに5個まで。Qで投げる', reach: 1.6 }); continue; }
      if (b.hold) out.push({ pos, type: 'grab', b, steal: !loot && WORTH[b.name] !== undefined, label: loot ? `${b.name}を担ぐ` : `${b.name}を持つ`, short: loot ? '担ぐ' : '持つ', sub: loot ? `${loot.value.toLocaleString('ja-JP')}円、${b.mass}kg。道路まで運べば自分の物` : '長押し：盗る（風呂敷へ）', reach: loot ? 1.9 : 1.65 });
      else if (b.kind === 'bike' && !b.awake && b.box.max.y - b.box.min.y < 0.72) out.push({ pos: { ...pos, y: pos.y + 0.2 }, type: 'raise', b, label: `${b.name}を起こす`, short: '起こす', sub: '長押し：痕跡を消す', hold: 1.1, reach: 2.0 });
    }
    const port = (pos, label, path, dur, o) => out.push({ pos, type: 'portal', label, path, dur, reach: 2.0, ...o });
    for (const s of info.small) { // 人が通れる小窓
      const e = info.entries.find((q) => q.id === s.id), ax = s.axis === 'x', isIn = ((ax ? p.z : p.x) - s.fixed) * s.out < 0, at = (off, y) => (ax ? [s.c, y, s.fixed + s.out * off] : [s.fixed + s.out * off, y, s.c]);
      port(new THREE.Vector3(...at(isIn ? -0.12 : 0.12, F1 + 1.3)), e.open ? `${e.name}から${isIn ? '出る' : '入る'}` : `${e.name}（閉まっている）`, null, 2.1, { small: { x: ax ? s.c - s.out * s.w * 0.23 : s.fixed, z: ax ? s.fixed : s.c + s.out * s.w * 0.23, dx: ax ? 0 : isIn ? s.out : -s.out, dz: ax ? (isIn ? s.out : -s.out) : 0, sill: F1 + s.bt, to: isIn ? at(0.62, 0) : s.in }, locked: !e.open, noise: 2.5, sound: 'quiet', id: s.id, short: e.open ? (isIn ? '出る' : '入る') : '閉' });
    }
    const lad = p.ladder ? 0.65 : 1;
    for (const c of info.climbs) if (c.up ? p.y < 2.9 && !inside : p.y > 2.9 && p.y < 4.4 && !inside) port(c.up && p.y > 0.5 && c.pos2 ? c.pos2 : c.pos, c.label, c.path, c.dur * lad, { climb: c, noise: c.noise * lad, sound: 'climb', arg: c.arg, short: c.up ? 'のぼる' : '下りる' });
    actTargets(this, out); this.carTargets(out);
    return out;
  }

  // 閉まったガラス戸の向こうの物には手が届かない
  glassed(a, b, skip) { return this.world.doors.some((d) => d.glass && d !== skip && d.open < 0.5 && segBox(a.x, a.y, a.z, b.x, b.y, b.z, d.col)); }

  findTarget() {
    const p = this.player;
    if (p.hidden || p.climbing || this.over) return null;
    const trick = this.trickTarget(); if (trick) return trick.type === 'none' ? null : trick;
    const home = { type: 'escape', label: 'このまま帰る（脱出）', short: '帰る', sub: this.shoes ? '靴を置いてきている……' : '' };
    if (p.z > 9.35 && (this.wasInside || this.bag.length || p.held?.rec?.loot)) return home;
    const eye = { x: p.x, y: p.y + p.eye, z: p.z }, cp = Math.cos(p.pitch), dir = [-Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp];
    let best = null, bs = 1e9;
    for (const t of this.targets()) {
      if (p.held && ['hide', 'portal', 'grab', 'throw'].includes(t.type)) continue;
      const v = [t.pos.x - eye.x, t.pos.y - eye.y, t.pos.z - eye.z], flat = Math.hypot(v[0], v[2]), d = Math.hypot(flat, v[1]);
      if (flat > t.reach || Math.abs(v[1]) > 1.9) continue;
      const ang = Math.acos(clamp((v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]) / (d || 1), -1, 1));
      // 戸は大きいので広めに判定。上下の向きはゆるくする
      const flatAng = Math.abs(wrap(Math.atan2(-v[0], -v[2]) - p.yaw));
      const wide = t.type === 'door' || t.type === 'portal';
      if (Math.min(ang, flatAng + (t.type === 'prop' ? 0.3 : 0.12)) > (wide ? 0.75 : t.type === 'prop' ? 0.33 : t.type === 'grab' ? 0.36 : 0.55)) continue;
      if (!this.world.los(eye, t.pos, t.door || null, true) || this.glassed(eye, t.pos, t.door)) continue;
      const score = ang + d * 0.12 + ({ door: 0.18, hide: 0.12, peek: 0.16, return: 0.2, closebox: 0.08, prop: 0.17, grab: 0.3, pebble: 0.34, raise: 0.1 }[t.type] || 0);
      if (score < bs) { bs = score; best = t; }
    }
    if (!best && p.z > 9.35 && this.did.size) return home;
    if (!best && p.held) return { type: 'place', label: `${p.held.name}を置く`, short: '置く', sub: p.held.rec.loot ? '重くてゆっくりしか歩けない' : '投げると、音で気をそらせる' };
    return best || idleTarget(this);
  }

  press() {
    const p = this.player, t = this.target;
    if (this.over) return;
    if (p.hidden) { this.hold = { t: 0 }; return; } // ちょん押し=出る、長押し=ねこの鳴きまね
    if (p.climbing || !t) return;
    if (t.type === 'escape') this.escape();
    else if (t.steal) this.act = { t: { ...t, hold: 0.55 }, time: 0, tap: t }; // ちょん押し=使う・持つ、長押し=盗る
    else if (t.type === 'prop') this.takeProp(t.it);
    else if (t.type === 'grab') this.grab(t.b);
    else if (t.type === 'place') this.putDown();
    else if (t.type === 'ride') this.ride(t.b); else if (t.type === 'getoff') this.getOff(); else if (t.type === 'beep') this.beep();
    else if (t.type === 'item') {
      const it = t.it;
      if (it.ranges) this.takeProp(it); else if (this.take(it.name, it.value, it.weight, it)) {
        this.hands?.play('take', { dur: 0.42, at: it.pos.clone() });
        it.taken = true; this.scene.remove(it.mesh); if (it.phys) this.phys.remove(it.phys); this.returns = this.returns.filter((q) => q.it !== it);
        this.returns.push({ it, t: this.time + 4, pos: it.pos.clone(), at: it.mesh.position.clone() });
        this.noise(it.weight > 2 ? 3 : 0.8, null, 'take');
      }
    } else if (t.type === 'hide') this.hide(t.h);
    else if (t.type === 'door') this.doorPress(t.door);
    else if (t.type === 'closebox') { t.c.opened = false; t.c.noticed = false; t.c.mesh.visible = false; this.noise(1, null, 'quiet'); this.done('restore', '元どおりに閉めた'); } else if (t.type === 'portal') {
      if (t.locked) { this.sound.play('locked'); this.noise(2); this.ui.toast('閉まっている。ほかの入り口を探そう'); return; }
      if (t.small) this.crawl(t.small, t.dur); else { const c = t.climb, skip = c.up && p.y > 0.5 ? c.path.findIndex((q) => q[1] > p.y + 0.25) : 0; this.route(skip > 0 ? { ...c, path: c.path.slice(skip) } : c, t.dur * (skip > 0 ? 0.7 : 1), () => this.landed(null, c.up ? 1.6 : 2.6)); }
      this.noise(t.noise, null, t.sound, t.arg);
    } else if (t.type === 'unbox') { p.box = false; p.crouch = false; this.noise(1.2, null, 'quiet'); } else if (t.type === 'meow') meow(this);
    else if (t.type === 'throw') this.throwStone(); else if (t.type === 'pebble') { if (this.pickPebble(t.b)) this.ui.toast(`小石を拾った（${this.player.stones}個）`, 'get'); }
    else if (t.type === 'act' && !t.hold) t.d.run(this, t.a);
    else { this.act = { t, time: 0 }; if (t.type === 'search') this.noise(p.gloves ? 1.2 : 2.2, null, 'rummage'); else if (t.type === 'act') this.sound.play('quiet'); }
  }

  doorPress(d) {
    if (d.locked) {
      if (d.exterior && this.inside(this.player)) { d.locked = false; if (d.entry) d.entry.open = true; this.sound.play('unlock'); this.noise(2.5); this.ui.toast(`${d.name}の鍵を開けた（逃げ道を確保）`); return; }
      if (d === this.info.front.door && this.info.key.found) { d.locked = false; this.usedKey = true; if (d.entry) d.entry.open = true; this.sound.play('unlock'); this.noise(2.2); return; }
      this.sound.play('locked'); this.noise(3); this.ui.toast('鍵がかかっている。ほかの入り口を探そう');
      return;
    }
    this.act = { t: { type: 'door', door: d }, time: 0, to: d.open > 0.5 ? 0 : 1, was: d.leftOpen }; d.anim = null;
  }

  release() {
    const a = this.act, h = this.hold;
    this.hold = null;
    if (a?.tap) { this.act = null; if (a.tap.type === 'grab') this.grab(a.tap.b); else if (a.tap.type === 'car') this.startCar(); else a.tap.d.run(this, a.tap.a); return; }
    if (h && this.player.hidden) { if (!h.done) this.unhide(); return; }
    if (!a) return;
    if (a.t.type === 'door' && a.time < 0.24) {
      const d = a.t.door;
      d.anim = { to: a.to, speed: 4.5 }; d.leftOpen = a.to === 1; if (a.to === 0) { d.noticed = false; if (a.was) this.count('restore'); }
      this.noise(6.2, { x: d.pos.x, y: d.y0 + 0.2, z: d.pos.z }, d.kind === 'swing' || a.to === 0 ? 'slam' : 'door');
    } else if (a.t.type === 'return' && a.time < 0.5) this.putBack(a.t.b);
    this.act = null;
  }

  putBack(b) {
    if (!this.unbag(b.it)) return;
    if (b.it.ranges) this.propGone(b.it, false); else {
    b.it.taken = false; b.it.mesh.position.copy(b.at); b.it.pos.copy(b.pos); this.scene.add(b.it.mesh); if (this.phys && b.it.phys) this.phys.restore(b.it.phys, b.it.mesh); } this.returns = this.returns.filter((q) => q !== b);
    this.noise(0.8, null, 'take'); this.done('putback', `${b.it.name}を元に戻した`);
  }
  // 小物を盗る。まわりの家具と一緒に描いているので、その分だけ消して、持ち帰る形を作る
  takeProp(it) {
    const first = !it.mesh; if (first) it.mesh = this.world.lift(it); if (!this.take(it.name, it.value, it.weight, it)) return false;
    this.hands?.play('take', { dur: 0.42, at: new THREE.Vector3(it.pos.x, it.pos.y, it.pos.z) }); this.scene.remove(it.mesh); this.info.items = this.info.items.filter((q) => q !== it); this.propGone(it, true);
    if (!this.returns.some((q) => q.it === it)) this.returns.push({ it, t: this.time + 4, pos: it.mid.clone(), at: it.homeAt || (it.homeAt = it.mesh.position.clone()), big: it.value >= 10000 || it.weight >= 2.5 });
    this.noise(it.weight > 2 ? 3 : 0.8, null, 'take'); this.count('prop'); this.secretOf(it); if (it.act?.kind === 'hint') this.readHint(it.act); if (it.act?.kind === 'map' && this.info.dig) this.readMap(); return true;
  }
  propGone(it, gone) { it.taken = it.away = gone; this.world.showProp(it, !gone); if (it.act) it.act.gone = gone; it.hooks?.on(!gone); if (!gone) { it.pos = it.mid.clone(); it.floor = it.fl; it.mesh.position.copy(it.homeAt); } if (it.id === 'tv' && gone) this.tvOn = false; }
  // 椅子やぬいぐるみなど、動く物も風呂敷に入る
  stash(b) {
    const r = b.rec; r.body = b; if (!this.take(b.name, WORTH[b.name] ?? 0, Math.round(b.mass * 10) / 10, r)) return false;
    this.potKey(b); this.hands?.play('take', { dur: 0.42, at: new THREE.Vector3().copy(b.body.translation()) }); this.phys.remove(b); this.noise(b.mass > 2 ? 3 : 1, null, 'take'); this.count('prop'); return true;
  }
  // 盗った物の代わりに招き猫を置く
  decoy(b) {
    const n = this.bag.find((q) => q.src?.shape === 'neko')?.src;
    if (!n || n === b.it) return;
    this.unbag(n); n.mesh.position.copy(b.at); this.scene.add(n.mesh); if (this.phys && n.phys) this.phys.restore(n.phys, n.mesh); this.returns = this.returns.filter((q) => q.it !== n); b.neko = true;
    this.noise(1, null, 'take'); this.done('neko', `${b.it.name}の場所に招き猫を置いた`);
  }

  updateAct(dt) {
    const a = this.act, p = this.player;
    if (p.hidden) { if (this.hold && !this.hold.done) { this.hold.t += dt; if (this.hold.t > 0.45) { this.hold.done = true; meow(this); } } return; }
    if (!a) return;
    a.time += dt;
    if (a.tap) { const q = a.tap.pos; if (Math.hypot(p.x - q.x, p.z - q.z) > a.tap.reach + 0.3) this.act = null; else if (a.time >= 0.55) { this.act = null; if (a.tap.type === 'grab') this.stash(a.tap.b); else if (a.tap.type === 'car') this.load2car(); else this.takeProp(a.tap.a.prop); } return; }
    if (a.t.type === 'door') {
      const d = a.t.door;
      if (a.time < 0.12) return;
      this.world.setDoor(d, d.open + (a.to ? 1 : -1) * dt / 1.7);
      d.leftOpen = d.open > 0.25; if (!d.leftOpen) d.noticed = false;
      if (!a.snd || a.time - a.snd > 0.35) { a.snd = a.time; this.noise(d.kind === 'swing' ? 1.6 : 1.1, { x: d.pos.x, y: d.y0 + 0.2, z: d.pos.z }, 'quiet'); }
      if (d.open === a.to) { if (!a.to && a.was) this.count('restore'); this.act = null; }
      return;
    }
    if (a.t.pos && Math.hypot(p.x - a.t.pos.x, p.z - a.t.pos.z) > a.t.reach + 0.3) { this.act = null; return; }
    if (a.t.type === 'peek') this.peekT = 0.6;
    if (a.time < a.t.hold) return;
    this.act = null;
    if (a.t.type === 'act') a.t.d.run(this, a.t.a);
    else if (a.t.type === 'raise') this.raise(a.t.b);
    else if (a.t.type === 'peek') { this.done('peek'); this.peekT = 1.2; this.ui.toast(`のぞいた：${describe(this, { key: a.t.w.room }, a.t.w.floor)}`, 'get'); } else if (a.t.type === 'return') { if (a.t.sub) this.decoy(a.t.b); else this.putBack(a.t.b); } else if (a.t.type === 'search') {
      const c = a.t.c;
      c.opened = c.searched = true; c.mesh.visible = true;
      if (!c.loot.length) this.ui.toast(`${c.name}は空っぽだった`);
      c.loot.forEach((it) => this.take(it.name, it.value, it.weight));
      this.noise(p.gloves ? 1.3 : 2.4, null, 'take');
    }
  }

  // しのび足で戸のそばに止まると、向こうの気配が聞こえる
  updateEar(dt) {
    const p = this.player, fl = floorOf(p.y);
    if (this.earDoor && Math.hypot(this.earDoor.pos.x - p.x, this.earDoor.pos.z - p.z) > 1.4) this.earDoor = null;
    const d = p.crouch && !p.moving && !this.act && !p.hidden && !p.box ? this.world.doors.find((q) => q.open < 0.1 && floorOf(q.y0) === fl && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 0.95) : null;
    if (!d || d === this.earDoor) { this.earT = 0; return; }
    this.earT = (this.earT || 0) + dt;
    if (this.earT < 0.9) return;
    this.earDoor = d;
    const ax = d.axis === 'x', x = ax ? d.pos.x : d.pos.x + Math.sign(d.pos.x - p.x) * 0.6, z = ax ? d.pos.z + Math.sign(d.pos.z - p.z) * 0.6 : d.pos.z, room = this.roomAt(x, z, fl);
    this.done('ear', `聞き耳：${room?.key ? describe(this, room, fl, true) : '外は静かだ'}`);
  }

  // ---------- 靴 ----------
  toggleShoes() {
    const p = this.player;
    if (p.shoes) {
      const parts = [], g = new THREE.Group(), m = this.world.mat(0x26262a, { shine: 25 }), w = this.world.mat(0xe8e4dc);
      for (const s of [-0.06, 0.06]) { this.world.on(s, 0, 0, 0.09, 0.022, 0.26, w, { r: 0.01, into: parts }); this.world.ball(s, 0.035, -0.055, 0.046, m, 0.85, { sz: 1.8, seg: 9, seg2: 6, into: parts }); this.world.on(s, 0.02, 0.055, 0.08, 0.075, 0.12, m, { r: 0.024, into: parts }); }
      mergeBy(parts).forEach((q) => g.add(q)); g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw; this.scene.add(g);
      p.shoes = false; this.shoes = { x: p.x, y: p.y + 0.1, z: p.z, mesh: g, noticed: false };
      this.done('shoesOff', '靴を脱いだ。足音が小さくなる（帰りに忘れずに）');
    } else if (this.shoes) { this.scene.remove(this.shoes.mesh); this.shoes = null; p.shoes = true; this.ui.toast('靴をはいた'); }
    this.noise(0.6, null, 'quiet');
  }
  print() {
    const p = this.player, q = this.prints;
    if (q.n >= 80) return;
    if (!q.n) this.done('dirty', '土足で上がってしまった（足跡が残る）', 'noise');
    const s = q.n % 2 ? 0.08 : -0.08, x = p.x + Math.cos(p.yaw) * s, z = p.z - Math.sin(p.yaw) * s, m = new THREE.Matrix4().makeRotationY(p.yaw).setPosition(x, p.y + 0.012, z);
    this.printMesh.setMatrixAt(q.n, m); this.printMesh.instanceMatrix.needsUpdate = true; q.n++; this.printMesh.count = q.n; q.at.push({ x, y: p.y + 0.05, z });
  }

  // ---------- 隠れる ----------
  hide(h) {
    const p = this.player; if (p.held) this.putDown(); p.air = false; p.vy = 0;
    this.duckTo(this.camera); p.box = false; p.back = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
    p.hidden = h; p.yaw = h.yaw; p.pitch = 0; p.breathClock = 0; this.breathHeard = false; this.oddT = 0; this.act = null; this.hold = null;
    for (const k of ['kotatsu', 'pretend', 'curtain']) if (h[k]) this.count(k);
    this.noise(1.6, null, 'quiet');
    for (const r of this.people()) if (r.awake && r.floor === h.floor && r.seen > 0.35) r.checkHide(h, true);
  }
  unhide() {
    const p = this.player;
    this.duckTo(this.camera, true); Object.assign(p, p.back); p.hidden = null; p.holding = false; p.pitch = 0;
    this.noise(1.8, null, 'quiet');
  }
  updateHidden(dt) {
    const p = this.player, h = p.hidden, close = this.people().filter((r) => r.awake && !r.doze && r.floor === h.floor && Math.hypot(r.x - h.pos.x, r.z - h.pos.z) < 2.6), near = close.find((r) => Math.hypot(r.x - h.pos.x, r.z - h.pos.z) < 2.3);
    this.nearHide = !!near;
    if (near) { this.heartT = (this.heartT || 0) - dt; if (this.heartT <= 0) { this.heartT = 0.75; this.sound.play('heart'); } }
    // カーテンは足が見える。こたつは足が当たる
    const odd = h.curtain ? close.find((r) => this.isLit(h.pos.x, h.pos.z, h.pos.y) && this.world.los(r.head(), h.stand, null, true) && Math.abs(wrap(Math.atan2(h.pos.x - r.x, h.pos.z - r.z) - r.h)) < 1) : h.kotatsu ? close.find((r) => r.station === 'kotatsu' && r.state === 'idle') : null;
    if (odd && odd.state !== 'check' && !odd.hunting) { this.oddT = (this.oddT || 0) + dt; if (this.oddT > (h.curtain ? 2.4 : 3.5)) { this.oddT = -6; odd.say(h.curtain ? 'カーテンの下に……足？' : 'ん？ 足に何か当たった……'); odd.checkHide(h, false); this.investigations++; } }
    if (p.holding && p.breath > 0) {
      p.breath -= dt / (6.5 * p.lung); p.breathClock = 0;
      if (p.breath <= 0) { p.breath = 0; p.holding = false; p.gasped = true; this.ui.toast('息が続かない！', 'warn'); this.noise(5.5, null, 'gasp'); }
      return;
    }
    p.breath = Math.min(1, p.breath + dt / 4);
    if (near && !this.breathHeard) {
      p.breathClock += dt * this.masking();
      if (p.breathClock > 2.6 && near.state !== 'check') { this.breathHeard = true; near.say('……息の音？'); near.checkHide(h, false); this.investigations++; }
    }
  }

  // ---------- 通報・脱出 ----------
  caught(reason, who) {
    if (this.over) return;
    this.over = true; this.act = null; if (this.pad) this.closePad(); if (this.player.held) this.putDown();
    const p = this.player, msg = reason === 'found' ? '隠れているところを見つかった！' : reason === 'passer' ? '外から見られていた！' : reason === 'police' ? '窓を割った音で通報された！' : p.box ? '段ボールごと見つかった！' : '姿を見られた！';
    const cop = reason === 'police'; this.sound.play(cop ? 'siren' : 'scream', { gain: 0.9, pan: this.spatial({ x: who.x, y: who.y || 0, z: who.z }).pan, muffle: false });
    this.ui.subtitle(cop ? `${who.name}「そこまでだ！ 動くな！」` : `${who.name}「きゃあっ！ 泥棒！！」`, 3); this.ui.toast(msg, 'warn'); this.ui.flash(true);
    this.lookAt = { x: who.x, y: (who.y || 0) + 1.35, z: who.z };
    if (p.hidden) p.back = null;
    setTimeout(() => { if (!this.disposed && this.shoot) this.photo = this.shoot(); }, 620); // 貼り紙に載せる1枚
    setTimeout(() => { if (!this.disposed) { this.sound.play('siren'); this.ui.subtitle(cop ? `${who.name}「窓を割ったのはきみだな」` : `${who.name}「もしもし、警察ですか！？」`, 3); } }, 900);
    setTimeout(() => { if (!this.disposed) this.finish(false, msg); }, 3400);
  }

  escape() {
    if (this.over) return; this.rideHome(); const h = this.player.held, l = h?.rec?.loot;
    if (l) { this.bag.push({ name: l.name, value: l.value, weight: h.mass, shape: l.shape, src: null }); this.loot += l.value; this.count('bigLoot'); }
    this.over = true; this.sound.play('take'); this.finish(true, '脱出成功'); }

  // 帰ったあとに残っている痕跡
  traces() {
    const out = [], i = this.info;
    if (this.world.doors.some((d) => d.leftOpen && d.open > 0.25)) out.push('開けっぱなしの戸');
    if (i.containers.some((c) => c.opened)) out.push('開けっぱなしの引き出し');
    if (this.shoes) out.push('置き忘れた靴');
    if (this.prints.n) out.push('土足の足跡');
    if (this.tvOn) out.push('つけっぱなしのテレビ');
    if ([...this.sw.values()].some(Boolean)) out.push('つけっぱなしの電気');
    if (!this.power) out.push('落ちたブレーカー');
    if (this.did.has('note')) out.push('書き置き');
    if (this.did.has('pudding')) out.push('プリンの空き容器');
    if (this.did.has('smash')) out.push('割れた破片');
    if (this.did.has('window')) out.push('割れた窓');
    const down = this.phys?.fallen(); if (down) out.push(`倒れた${down.name}`);
    return out;
  }

  finish(ok, reason) {
    this.ui.flash(false); this.ended = true;
    const traces = this.traces(), items = this.bag.slice();
    let bonus = 0;
    if (ok) {
      if (this.shoes) this.count('forgotShoes');
      if (this.wasInside && this.loot > 0 && !traces.length) { this.count('noTrace'); bonus = Math.round(this.loot * 0.1 / 100) * 100; if (bonus) items.push({ name: '痕跡ゼロボーナス', value: bonus, weight: 0 }); }
      if (this.wasInside && this.loot === 0 && this.did.has('putback')) this.count('putbackAll');
    }
    for (const t of updateTasks(this, ok)) { items.push({ name: `お題「${t.text}」`, value: t.bonus, weight: 0, task: true }); bonus += t.bonus; }
    if (this.fooled) this.count('fooled');
    if (ok && this.wasInside) for (const id of haul(this)) this.count(id);
    const deeds = DEEDS.filter(([id]) => this.did.has(id)).map(([id, title, text]) => ({ id, title, text }));
    const best = this.bag.slice().sort((a, b) => b.value - a.value)[0];
    const photo = this.photo || (this.shoot && !ok ? this.shoot() : null);
    this.ui.showResult({ ok, reason, total: this.loot + bonus, bonus, items, best, seed: this.seed, layout: this.info.layout, tasks: this.tasks, time: this.time, entry: this.entry, surname: this.info.surname, layoutName: this.info.layoutName, tod: TOD[this.tod], todKey: this.tod, load: this.bagWeight(), suspicious: this.investigations, mode: this.mode, dayKey: this.dayKey, deeds, traces, onCam: !!this.onCam }, photo, this.thumb);
  }

  // ---------- 毎フレーム ----------
  move(dt, input) {
    const p = this.player, W = this.world;
    if (p.climbing) { this.climbStep(dt); return; }
    if (p.driving) { this.driveStep(dt); return; } if (p.riding) { this.rideStep(dt, input); return; }
    if (p.hidden) { p.moving = false; return; }
    let { x: ix, y: iy } = input.move;
    const len = Math.hypot(ix, iy);
    if (len > 1) { ix /= len; iy /= len; }
    const load = this.load(), roof = this.headroom(p), low = roof - p.y < 1.72; p.low = low;
    p.run = input.run && !p.crouch && !low && load < 0.62 && !(p.held?.mass > 6); p.moving = len > 0.08;
    p.height += ((p.crouch || low ? Math.min(0.95, Math.max(0.6, roof - p.y - 0.06)) : 1.65) - p.height) * Math.min(1, dt * 10); p.eye = p.height - 0.1;
    this.fall(dt, roof); this.unstick(dt);
    if (!p.moving) { if (!p.air && W.stand(p.x, p.z, p.y, 0.46, !!this.phys).h < p.y - 0.12) { p.air = true; p.vy = 0; p.from = p.y; } return; }
    // 重いほど遅い(軽いうちはほぼ変わらず、満杯で半分以下)。重い物を押していても遅くなる
    const speed = (p.box ? 0.55 : p.crouch || low ? 0.95 : p.run ? 3.1 : 1.75) * (1 - 0.58 * load ** 1.25) / (1 + (this.phys?.pushing || 0) * 0.055) * (p.stun > 0 ? 0.35 : 1);
    const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw), vx = (-sin * iy + cos * ix) * speed * dt, vz = (-cos * iy - sin * ix) * speed * dt;
    const loose = !!this.phys;
    const ox = p.x, oz = p.z;
    if (this.fits(p.x + vx, p.z)) p.x += vx;
    if (this.fits(p.x, p.z + vz)) p.z += vz;
    const gr = W.stand(p.x, p.z, p.y, p.air ? 0.12 : 0.46, loose);
    if (p.air) return;
    if (gr.h < p.y - 0.5) { p.air = true; p.vy = 0; p.from = p.y; return; } // 段から踏み出した
    p.y += (gr.h - p.y) * Math.min(1, dt * 14); if (Math.abs(gr.h - p.y) < 0.02) p.y = gr.h;
    if (gr.kind === 'wall') this.count('fence'); if (gr.kind === 'roof') this.onRoof();
    p.surface = gr.kind; p.stride += Math.hypot(p.x - ox, p.z - oz); p.bob = p.stride * (p.crouch ? 6.28 / 0.5 : p.run ? 6.28 / 0.85 : 6.28 / 0.65) / 2;
    const indoors = this.inside(p), soft = p.crouch ? 0.34 : p.run ? 2.2 : 1;
    if (p.stride > (p.crouch ? 0.5 : p.run ? 0.85 : 0.65)) {
      p.stride = 0;
      const base = { wood: 3.6, tatami: 2.3, carpet: 2.1, tile: 3.4, stone: 3.2, stairs: 4.8, gravel: 8.5, roof: 4.4, grass: 2.3, road: 2.5, furniture: 3.8, wall: 2.6 }[gr.kind] || 3;
      this.noise(base * soft * (1 + load * 0.55) * (indoors && !p.shoes ? 0.7 : 1) * (gr.kind === 'gravel' && p.boots ? 0.55 : 1), null, 'step', gr.kind);
      const T = this.info.tataki, onTataki = p.x > T[0] && p.x < T[1] && p.z > T[2] && p.z < T[3] && p.y < 0.3;
      if (indoors && p.shoes && !onTataki && Math.abs(gr.h - p.y) < 0.05) this.print();
    }
    // 鳴る床と、踏むと音の出る物
    const fl = floorOf(p.y), feet = p.y - (fl ? F2 : F1);
    if (feet > 0.12) return; // 家具の上なら床は鳴らない
    for (const c of this.info.creaks) {
      const d = Math.hypot(p.x - c.x, p.z - c.z);
      if (c.floor === fl && d < 0.33 && !c.on) { c.on = true; this.noise(p.crouch ? 2.6 : p.run ? 9 : 6.4, null, 'creak'); this.ui.toast(p.crouch ? 'ミシ……' : 'ギシッ！', 'noise'); }
      if (d > 0.5) c.on = false;
    }
    for (const n of this.info.noisy) {
      if (n.rec && this.phys) { if (n.kind === 'can') continue; const m = n.rec.matrix.elements; n.x = m[12]; n.z = m[14]; if (n.rec.gone || m[13] > p.y + 0.25) continue; }
      if (n.floor !== fl) continue;
      const d = Math.hypot(p.x - n.x, p.z - n.z);
      if (d < 0.24 && !n.on) {
        n.on = true; this.noise({ bag: 4.5, can: 6.5, toy: 7.5, block: 5.5, pianica: 9.5 }[n.kind] * (p.crouch ? 0.5 : 1), null, n.kind);
        if (n.kind === 'pianica') this.done('pianica', 'ファ〜〜♪（ピアニカを踏んだ！）', 'noise'); else this.ui.toast(`${n.label}を踏んだ！`, 'noise');
      }
      if (d > 0.4) n.on = false;
    }
  }

  updateLights(dt) {
    const t = this.tod, p = this.player, fl = floorOf(p.y), info = this.info, on = this.lightsOn, night = t === 'night';
    on.clear();
    if (this.power) {
      if (t !== 'day') {
        if (t === 'evening' && this.people().length) on.add('hall');
        for (const r of this.people()) if (r.awake) { const k = this.roomKey(r); if (k) on.add(k); }
      }
      for (const [k, v] of this.sw) if (v) on.add(k); else on.delete(k);
    }
    const sleeping = new Set(night && this.power ? this.people().filter((r) => r.state === 'sleep').map((r) => info.stations[r.station].room) : []);
    const here = this.inside(p) ? this.roomKey({ x: p.x, z: p.z, floor: fl }) : null, list = [];
    const add = (src, pos, key, pow, color) => { const b = this.boxes[key]; if (b) list.push({ src, pos, b, pow, color, d: Math.hypot(pos.x - p.x, pos.z - p.z) + ((pos.y > 3 ? 1 : 0) !== fl ? 7 : 0) - (key === here ? 4 : 0) }); };
    for (const l of info.lights) {
      const lit = on.has(l.room), dim = sleeping.has(l.room);
      if (l.mat) l.mat.emissiveIntensity = lit ? 1 : dim ? 0.3 : 0;
      if (lit || dim) add(l, l.pos, l.room, lit ? l.power * l.k * (t === 'day' ? 0.4 : 1) : 0.8, lit ? l.color : 0xff9a50);
    }
    if (!night) for (const w of info.windows) if (w.room && !(t === 'evening' && on.has(w.room))) add(w, w.pos, w.room, Math.min(4.2, w.area * 1.9) * w.k * (t === 'day' ? 1 : 0.35), t === 'day' ? 0xeef4ff : 0xffb27a);
    const tv = info.tv, showing = this.power && !tv.gone && (this.tvOn || this.watching), flick = 0.75 + 0.25 * Math.sin(this.time * 7) * Math.sin(this.time * 3.1);
    tv.mat.emissiveIntensity = showing ? flick : 0;
    if (showing && t !== 'day') add(tv, tv.pos, tv.room, 2.4 * flick, 0x8fb4ff);
    list.sort((a, b) => a.d - b.d);
    const top = list.slice(0, this.pool.length), k = dt < 0.001 ? 1 : Math.min(1, dt * 9);
    for (const s of this.pool) { s.want = top.find((e) => e.src === s.src); if (!s.want) { s.light.intensity *= 1 - k; if (s.light.intensity < 0.05) { s.light.intensity = 0; s.src = null; } } }
    const taken = new Set(this.pool.map((s) => s.src));
    for (const e of top) { if (taken.has(e.src)) continue; const s = this.pool.find((q) => !q.src); if (!s) break; s.src = e.src; s.want = e; taken.add(e.src); }
    this.pool.forEach((s, i) => {
      const e = s.want; if (!e) return;
      s.light.position.copy(e.pos); s.light.color.setHex(e.color); s.light.intensity += (e.pow - s.light.intensity) * k;
      LIT.roomMin.value[i].set(e.b.x0, e.b.y0, e.b.z0); LIT.roomMax.value[i].set(e.b.x1, e.b.y1, e.b.z1);
    });
  }

  // センサーライト(夕方と夜)
  updateSensors(dt) {
    const p = this.player, n = LIGHTS - 1, fp = this.info.fp;
    if (this.tod === 'day') return;
    let on = null;
    for (const s of this.info.sensors) {
      s.t = Math.max(0, s.t - dt);
      const [x0, x1, z0, z1] = s.zone;
      if (this.power && !p.hidden && p.moving && p.y < 1.5 && !this.inside(p) && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) {
        if (s.t <= 0) {
          this.sound.play('click'); this.ui.toast('センサーライトがついた！', 'warn'); this.fired.push('sensor');
          for (const r of this.people()) if (r.awake && !r.doze && this.roomKey(r) === s.room) { r.alert += 0.5; r.faceTo(s.pos.x, s.pos.z); r.say('外のライトがついた……？'); }
        }
        s.t = 6;
      }
      if (s.t > 0) on = s;
    }
    this.sensorOn = !!on; this.sensorLight.intensity = on ? 13 : 0;
    if (!on) return;
    const q = on.pos, a = LIT.roomMin.value[n].set(-99, -99, -99), b = LIT.roomMax.value[n].set(99, 99, 99);
    this.sensorLight.position.copy(q);
    if (q.z > fp[3]) a.z = fp[3] + 0.04; else if (q.z < fp[2]) b.z = fp[2] - 0.04; else if (q.x > fp[1]) a.x = fp[1] + 0.04; else b.x = fp[0] - 0.04;
  }

  updateRobot(dt) {
    const m = this.info.robot;
    if (!m || this.robotOn <= 0) return;
    this.robotOn = this.power ? Math.max(0, this.robotOn - dt) : 0;
    const o = m.mesh.position, a = m.a ?? (m.a = 0), x = o.x + Math.sin(a) * 0.32 * dt, z = o.z + Math.cos(a) * 0.32 * dt, fy = m.floor ? F2 : F1;
    if (this.world.blocked(x, z, fy - 0.42, 0.62, 0.19) || !this.inside({ x, z }) || Math.abs(this.world.ground(x, z, fy).h - fy) > 0.05) m.a += this.rng.range(1.2, 3.6); else { o.x = x; o.z = z; m.mesh.rotation.y = a; }
    m.hum = (m.hum || 0) - dt; if (m.hum <= 0) { m.hum = 1.4; this.emit('hum', { x: o.x, y: o.y, z: o.z }); }
  }

  ambient(dt) {
    const S = this.sound, p = this.player, out = !this.inside(p) || p.y > 2.5 && p.z > this.info.fp[3];
    S.loop('rain', this.rain > 0 ? (out ? 0.32 : 0.12) : 0); S.loop('hose', this.hose > 0 && this.hosePos ? 0.22 * clamp(1 - Math.hypot(p.x - this.hosePos.x, p.z - this.hosePos.z) / 14, 0, 1) : 0); S.loop('train', this.cover > 0 && this.coverKind === 'train' ? 0.5 * Math.min(1, this.cover / 3) : 0);
    if (this.info.fridge) S.loop('fridge', this.power ? 0.22 * clamp(1 - Math.hypot(p.x - this.info.fridge.x, p.z - this.info.fridge.z) / 4.5, 0, 1) * (p.y < 2 ? 1 : 0) : 0);
    this.ambT = (this.ambT || 0) - dt;
    if (this.ambT > 0) return;
    this.ambT = 0.8;
    const far = { gain: out ? 0.35 : 0.13, pan: this.rng.range(-0.9, 0.9), muffle: !out };
    if (this.rng.chance(this.tod === 'night' ? 0.5 : 0.14)) S.play({ day: 'bird', evening: 'crow', night: 'cricket' }[this.tod], far);
    if (this.cover > 0) { if (this.coverKind === 'train') S.play('train', { ...far, gain: 0.5 }); else if ((this.imoN = (this.imoN || 0) + 1) % 6 === 1) S.play('imo', { ...far, gain: 0.55 }); }
    if (this.power && (this.tvOn || this.watching)) this.emit('tv', this.info.tv.pos);
    for (const r of this.residents) {
      if (r.state === 'sleep' || r.doze > 0) { if (this.rng.chance(0.3)) this.emit('snore', { x: r.x, y: r.y + 0.3, z: r.z }); continue; }
      if (r.state !== 'idle') continue;
      if (r.type === 'cat') { if (!r.fed && this.rng.chance(0.04)) this.emit('meow', { x: r.x, y: r.y, z: r.z }); } else if (['kitchen', 'bath', 'wash'].includes(r.station) && this.rng.chance(0.6)) this.emit('water', { x: r.x, y: r.y, z: r.z });
    }
  }

  // 住人が部屋に入ったとき:つけっぱなしの電気に気づく、消えていればつける
  roomChange(r) {
    if (!r.person || !r.awake) return;
    const k = this.roomKey(r);
    if (k === r.roomWas) return;
    r.roomWas = k;
    if (!this.sw.has(k)) return;
    const on = this.sw.get(k); this.sw.delete(k);
    if (on) { r.alert += 0.45; r.say('あれ、電気つけっぱなし……'); if (r.alert >= 1) r.investigate(r.x, r.floor, r.z); }
  }

  update(dt, input) {
    const p = this.player; this.input = input;
    if (!this.phys && Physics.on && !this.force.still) this.phys = new Physics(this);
    if (!this.over) {
      this.time += dt; p.stun = Math.max(0, (p.stun || 0) - dt);
      for (const k of ['rain', 'cover', 'hose', 'peekT']) this[k] = Math.max(0, this[k] - dt);
      p.holding = !!(p.hidden && input.breath && !(p.gasped && p.breath < 0.45));
      if (p.breath >= 0.45) p.gasped = false;
      p.yaw -= input.look.x; p.pitch = clamp(p.pitch - input.look.y, -1.35, 1.35);
      if (p.hidden) { p.yaw = p.hidden.yaw + clamp(wrap(p.yaw - p.hidden.yaw), -0.9, 0.9); p.pitch = clamp(p.pitch, -0.4, 0.4); }
      this.move(dt, input);
      if (p.hidden) this.updateHidden(dt); else p.breath = Math.min(1, p.breath + dt / 4);
      if (this.pad && (p.hidden || Math.hypot(this.pad.a.pos.x - p.x, this.pad.a.pos.z - p.z) > 2.3)) this.closePad();
      this.updateAct(dt); this.updateEar(dt); this.updateSensors(dt); this.updateRobot(dt); this.updateAlarm(dt);
      const due = this.events.filter((e) => e.t <= this.time);
      if (due.length) { this.events = this.events.filter((e) => e.t > this.time); for (const e of due) if (!this.over) e.fn(); }
    }
    if (this.phys) {
      this.phys.step(dt); updateTasks(this);
      if (this.shadowSoon > 0) { this.shadowSoon -= dt; if (this.shadowSoon <= 0) this.shadow(); } else if (this.phys.any && this.fine && (this.shadeN = (this.shadeN || 0) + 1) % 9 === 0) this.shadow();
    }
    for (const d of this.world.doors) {
      if (!d.anim) continue;
      const dir = Math.sign(d.anim.to - d.open);
      this.world.setDoor(d, d.open + dir * d.anim.speed * dt);
      if (!dir || (dir > 0 ? d.open >= d.anim.to : d.open <= d.anim.to)) { this.world.setDoor(d, d.anim.to); d.anim = null; }
    }
    if (!this.over) {
      this.watching = this.power && !this.info.tv.gone && this.people().some((r) => r.state === 'idle' && !r.doze && (r.station === 'sofa' || r.station === 'kotatsu'));
      for (const r of this.residents.slice()) {
        if (r.nap !== undefined && r.state === 'sleep') { r.nap -= dt; if (r.nap <= 0) { r.nap = undefined; r.home = 'kotatsu'; r.wake(); r.say('ふぁ〜……よく寝た'); r.gotoStation('wc'); } }
        const before = r.hunting;
        r.update(dt); r.notice(); this.roomChange(r);
        if (!before && r.hunting) this.investigations++;
        const d = r.floor === floorOf(p.y) && !p.hidden ? Math.hypot(r.x - p.x, r.z - p.z) : 99;
        if (r.type === 'cat') {
          if (d < 1.3 && !r.fed && this.time - (this.meowAt || -99) > 14) { this.meowAt = this.time; this.ui.toast('ねこに見つかった。鳴いている！', 'noise'); this.emit('meow', r); this.noise(6, { x: r.x, y: r.y + 0.2, z: r.z }); }
        } else if (r.awake && r.doze <= 0 && d < 0.5) this.caught('seen', r);
        if (this.over) break;
      }
      this.passer.update(dt); this.visitor?.update(dt); this.dog?.update(dt);
      this.ambient(dt);
      const inside = this.inside(p), fl = floorOf(p.y);
      if (inside && !p.climbing && !this.wasInside) {
        this.wasInside = true;
        const e = this.info.entries.filter((q) => (q.floor || 0) === fl).sort((a, b) => Math.hypot(a.pos[0] - p.x, a.pos[1] - p.z) - Math.hypot(b.pos[0] - p.x, b.pos[1] - p.z))[0];
        this.entry = e ? e.name + (e.id === 'front' && this.usedKey ? '（合鍵）' : '') : '？';
        this.ui.toast(`侵入した（${this.entry}）`);
      }
      const room = this.roomAt(p.x, p.z, fl); if (room && (inside || p.y > 2)) this.visited.add(room);
    }
    this.updateLights(dt);

    const cam = this.camera; { const K = this.kick || (this.kick = { pitch: 0, roll: 0 }), want = p.air ? clamp(-p.vy * 0.012, -0.05, 0.07) : 0; if (!p.climbing) { const k = 1 - Math.exp(-dt * 9); K.pitch += (want - K.pitch) * k; K.roll -= K.roll * k; } }
    if (p.hidden) cam.position.copy(p.hidden.pos); else {
      const k = p.moving && !p.climbing && !p.air ? 1 : 0, amp = (p.run ? 0.034 : 0.017) * (1 + this.load() * 1.4); this.sway = (this.sway || 0) + (k - (this.sway || 0)) * Math.min(1, dt * 9); p.dip = (p.dip || 0) * Math.exp(-dt * 9);
      const b = p.bob || 0, side = Math.cos(b) * amp * 0.7 * this.sway; cam.position.set(p.x + Math.cos(p.yaw) * side, p.y + p.eye - Math.abs(Math.sin(b)) * amp * 1.5 * this.sway - p.dip, p.z - Math.sin(p.yaw) * side);
    }
    const tip = this.duckCam(cam, dt);
    if (this.over && this.lookAt) {
      const dx = this.lookAt.x - cam.position.x, dz = this.lookAt.z - cam.position.z, k = Math.min(1, dt * 6);
      p.yaw += wrap(Math.atan2(-dx, -dz) - p.yaw) * k; p.pitch += (Math.atan2(this.lookAt.y - cam.position.y, Math.hypot(dx, dz)) - p.pitch) * k;
    }
    { const want = clamp(-(input.move?.x || 0) * (p.moving && !p.hidden ? 0.012 : 0), -0.02, 0.02) + (p.hidden ? 0 : Math.cos(p.bob || 0) * 0.004 * this.load() * (this.sway || 0) * 2); p.lean = (p.lean || 0) + (want - (p.lean || 0)) * Math.min(1, dt * 7); }
    cam.rotation.set(clamp((tip ? tip.pitch : p.pitch) - (p.hidden ? 0 : (p.dip || 0) * 0.35) + this.kick.pitch, -1.5, 1.5), tip ? tip.yaw : p.yaw, (p.lean || 0) + this.kick.roll + (tip ? tip.roll : 0));
    if (!this.hands && !this.force.still) this.hands = new Hands(this); this.hands?.update(dt);
    const c = cam.position, cp = Math.cos(p.pitch);
    this.eyeLight.position.copy(c); this.torchLight.position.set(c.x + Math.cos(p.yaw) * 0.17, c.y - 0.24, c.z - Math.sin(p.yaw) * 0.17);
    this.torchTarget.position.set(c.x - Math.sin(p.yaw) * cp * 4, c.y + Math.sin(p.pitch) * 4, c.z - Math.cos(p.yaw) * cp * 4);
    const beam = p.torch && !p.hidden && !p.box; this.torchLight.intensity = beam ? 21 : 0; if (beam && this.torchLight.castShadow) this.renderer.shadowMap.needsUpdate = true;
    LIT.wind.value = this.time + (this.clock || 0); this.dust.update(cam, this.time, this.tod !== 'night' && this.inside(p) ? 1 : 0, beam ? 1 : 0, this.renderer.domElement.height);
    // 仕上げの色:夜は青く沈め、見られるほど画面のまわりが暗く赤くなる
    const seen = this.over ? 1 : Math.min(1, Math.max(0, ...this.residents.map((r) => r.seen), this.passer.seen, this.visitor?.seen || 0)); this.danger = (this.danger || 0) + (seen - (this.danger || 0)) * Math.min(1, dt * 6);
    this.rainLines.visible = this.rain > 0 && !this.inside(p);
    if (this.rainLines.visible) this.rainLines.position.set(p.x, -((this.time * 13) % 7) + Math.max(0, p.y - 1), p.z);
    this.target = this.over ? null : this.findTarget();
    for (const m of this.markers) m.t -= dt;
    this.markers = this.markers.filter((m) => m.t > 0);
    this.noiseLevel = Math.max(0, (this.noiseLevel || 0) - dt * 7);
  }

  dispose() {
    this.disposed = true; this.sound.quiet(); this.phys?.dispose(); this.phys = null; this.world.skeleton?.dispose();
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) { if (m.map && !m.map.userData.keep) m.map.dispose(); if (!m.userData.keep) m.dispose(); }
    });
  }
}
Object.assign(Game.prototype, body, stones, climb, tricks);
