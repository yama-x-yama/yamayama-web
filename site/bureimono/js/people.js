// 人形（家族・自分・マナー講師）と、一人称の手
import { THREE, G, part, group, flat, toon, bake } from './toon.js';

const SKIN = 0xf3c49a;
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * 人形を1体作る。足もと（座りなら座面）が原点、+z が正面。
 * o: {skin, top, bottom, hair, hairColor, scale, sit, glasses, stache, extra(d)}
 */
export function doll(o = {}) {
  const root = group(null), d = { root, o, mood: 'calm', talk: 0, look: null, t: Math.random() * 9, blink: 2, react: 0 };
  const skin = o.skin ?? SKIN, top = o.top ?? 0x4477aa, bottom = o.bottom ?? 0x3a3f55;
  root.scale.setScalar(o.scale ?? 1);
  const hipY = o.sit ? 0.2 : 0.66;
  // 足
  if (o.sit) {
    part(root, G.sphere(0.3), bottom, { p: [0, 0.14, 0.14], s: [1.15, 0.55, 1.15] });
  } else {
    d.legs = [-1, 1].map(s => {
      const g = group(root, [s * 0.13, hipY, 0]);
      part(g, G.cap(0.095, 0.42), bottom, { p: [0, -0.3, 0] });
      part(g, G.sphere(0.12), o.shoes ?? 0xf5f1e6, { p: [0, -0.6, 0.06], s: [0.9, 0.55, 1.45] });
      return g;
    });
  }
  // 胴（体をかたむける時はここを回す）
  const body = d.body = group(root, [0, hipY, 0]);
  part(body, G.lathe([[0, 0], [0.25, 0.0], [0.285, 0.12], [0.265, 0.34], [0.2, 0.52], [0.1, 0.6], [0, 0.61]]), top, { s: [1, 1, 0.82] });
  // 腕
  d.arms = [-1, 1].map(s => {
    const sh = group(body, [s * 0.235, 0.47, 0]);
    part(sh, G.cap(0.075, 0.2), top, { p: [0, -0.13, 0] });
    const el = group(sh, [0, -0.27, 0]);
    part(el, G.cap(0.068, 0.17), top, { p: [0, -0.1, 0] });
    const hand = group(el, [0, -0.27, 0]);
    part(hand, G.sphere(0.085), o.glove ?? skin, {});
    const finger = part(hand, G.cap(0.032, 0.1), o.glove ?? skin, { p: [0, -0.12, 0] });
    finger.visible = false;
    return { sh, el, hand, finger, side: s };
  });
  // 頭
  const neck = d.neck = group(body, [0, 0.6, 0.0]);
  part(neck, G.cyl(0.07, 0.08, 0.1), skin, { p: [0, 0.0, 0] });
  const head = d.head = group(neck, [0, 0.27, 0.01]);
  part(head, o.square ? G.round(0.5, 0.54, 0.46, 0.14) : G.sphere(0.27, 26), skin, { s: o.square ? 1 : [1, 1.04, 0.96] });
  for (const s of [-1, 1]) part(head, G.sphere(0.06), skin, { p: [s * 0.265, -0.02, 0], s: [0.6, 1, 0.8] });
  part(head, G.sphere(0.045), skin, { p: [0, -0.035, 0.27], s: [0.9, 1, 0.9] });
  // 目：まんまる。白目と黒目を別に動かす
  d.eyes = [-1, 1].map(s => {
    const g = group(head, [s * 0.105, 0.055, 0.222], [0, s * 0.3, 0]);
    const white = part(g, G.sphere(0.072, 18), 0xffffff, { s: [1, 1, 0.5], flat: true, line: 0.8 });
    const pupil = part(g, G.sphere(0.024, 12), 0x120d0a, { p: [0, 0, 0.034], s: [1, 1, 0.45], flat: true, line: 0 });
    const lid = part(g, G.box(0.14, 0.012, 0.02), 0x1a1410, { p: [0, 0, 0.03], flat: true, line: 0 });
    lid.visible = false;
    const brow = part(head, G.cap(0.015 * (o.brow ?? 1), 0.085, 8), o.browColor ?? o.hairColor ?? 0x2b211c, { p: [s * 0.105, 0.165, 0.235], r: [0, 0, Math.PI / 2], line: 0.4 });
    return { g, white, pupil, lid, brow, s };
  });
  // 口：開き具合 0〜1
  const mouth = d.mouth = group(head, [0, -0.125, 0.232], [0.18, 0, 0]);
  d.mOpen = part(mouth, G.sphere(0.075, 16), 0x5a1216, { s: [1, 1, 0.35], flat: true, line: 0.8 });
  d.tongue = part(mouth, G.sphere(0.045, 12), 0xf0808a, { p: [0, -0.03, 0.012], s: [1, 0.6, 0.4], flat: true, line: 0 });
  d.mLine = part(mouth, G.torus(0.05, 0.008, Math.PI, 12), 0x1a1410, { p: [0, 0.01, 0.02], r: [0, 0, Math.PI], flat: true, line: 0 });
  if (o.teeth) d.teeth = [1, -1].map(s => part(mouth, G.round(0.1, 0.026, 0.02, 0.008), 0xffffff, { p: [0, s * 0.05, 0.016], flat: true, line: 0.3 }));
  if (o.glasses) for (const e of d.eyes) {
    part(head, G.torus(0.088, 0.011), o.glasses, { p: [e.s * 0.105, 0.055, 0.262], r: [0, e.s * 0.3, 0], line: 0.5 });
  }
  if (o.glasses) part(head, G.cap(0.009, 0.03, 6), o.glasses, { p: [0, 0.06, 0.285], r: [0, 0, Math.PI / 2], line: 0.4 });
  o.hair?.(head, o.hairColor ?? 0x2b211c, d);
  o.extra?.(d);

  // 動かない部品を1つにまとめる（講師の顔は色が変わるのでそのまま）
  for (const x of [d.neck, ...d.arms.map(a => a.sh), d.mouth, d.bun, ...d.eyes.flatMap(e => [e.g, e.brow])]) if (x) x.userData.live = true;
  if (!o.keep) { bake(head); bake(body); for (const a of d.arms) { a.el.userData.live = a.hand.userData.live = true; bake(a.sh); bake(a.el); } }

  // --- 姿勢 ---
  d.pose = {}; // 目標値
  d.cur = {};
  d.set = (p, snap) => {
    Object.assign(d.pose, p);
    if (snap) Object.assign(d.cur, p);
  };
  const base = { lx: 0.25, lz: -0.22, le: -0.55, rx: 0.25, rz: 0.22, re: -0.55, bow: 0, turn: 0, nod: 0, tilt: 0, hop: 0, lk: 0, rk: 0 };
  d.rest = () => d.set({ ...base, ...(o.sit ? { lx: -0.55, le: -0.7, rx: -0.55, re: -0.7, lz: -0.08, rz: 0.08 } : {}) });
  d.rest(); Object.assign(d.cur, d.pose);
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  let ex = 0, ey = 0, open = 0, eye = 1, brow = 0, shake = 0;
  d.update = (dt, time) => {
    d.t += dt;
    const k = 1 - Math.exp(-dt * (d.snappy ?? 11));
    for (const key in d.pose) d.cur[key] = lerp(d.cur[key] ?? d.pose[key], d.pose[key], k);
    const c = d.cur, m = d.mood;
    d.arms[0].sh.rotation.set(c.lx, 0, c.lz); d.arms[0].el.rotation.x = c.le;
    d.arms[1].sh.rotation.set(c.rx, 0, c.rz); d.arms[1].el.rotation.x = c.re;
    d.legs && (d.legs[0].rotation.x = c.lk, d.legs[1].rotation.x = c.rk);
    const breathe = Math.sin(d.t * 2.1) * 0.012;
    body.scale.set(1 + breathe * 0.4, 1 + breathe, 1);
    body.rotation.set(c.bow, c.twist ?? 0, c.lean ?? 0);
    // 視線
    let tx = 0, ty = 0, hy = c.turn, hx = c.nod;
    if (d.look) {
      const w = d.look.isVector3 ? d.look : d.look.getWorldPosition(v);
      head.parent.updateWorldMatrix(true, false);
      const l = head.parent.worldToLocal(v.copy(w));
      l.y -= 0.27;
      const yaw = Math.atan2(l.x, l.z), pit = -Math.atan2(l.y, Math.hypot(l.x, l.z));
      hy = THREE.MathUtils.clamp(yaw, -1.25, 1.25); hx = THREE.MathUtils.clamp(pit, -0.6, 0.6);
      tx = THREE.MathUtils.clamp(yaw - head.rotation.y, -0.7, 0.7) * 0.05; ty = -THREE.MathUtils.clamp(pit - head.rotation.x, -0.7, 0.7) * 0.05;
    }
    const hk = 1 - Math.exp(-dt * (m === 'glare' ? 16 : 7));
    head.rotation.y = lerp(head.rotation.y, hy, hk);
    head.rotation.x = lerp(head.rotation.x, hx, hk);
    head.rotation.z = lerp(head.rotation.z, c.tilt + (m === 'calm' ? Math.sin(d.t * 0.8) * 0.03 : 0), hk);
    ex = lerp(ex, tx, 0.35); ey = lerp(ey, ty, 0.35);
    // 表情
    const E = { calm: [1, 0, 0], happy: [1, 0.06, 0.22], shock: [1.34, 0.12, 0.75], glare: [1.22, -0.03, 0], angry: [1.28, -0.5, 1.15], sleepy: [0.5, 0, 0], sad: [1, 0.4, 0.1] }[m];
    eye = lerp(eye, E[0], k * 1.4 > 1 ? 1 : k * 1.4); brow = lerp(brow, E[1], k);
    d.talk = Math.max(0, d.talk - dt);
    const talk = d.talk > 0 ? 0.35 + 0.35 * Math.sin(d.t * 26) + (m === 'angry' ? 0.45 : 0) : 0;
    open = lerp(open, Math.max(d.talk > 0 && m !== 'angry' ? 0 : E[2], talk), 0.4);
    d.blink -= dt; const closed = d.blink < 0.1 && m !== 'glare' && m !== 'angry' && m !== 'shock' || d.squint && !['shock', 'angry', 'glare'].includes(m);
    if (d.blink < 0) d.blink = 1.5 + Math.random() * 3.5;
    for (const e of d.eyes) {
      e.white.visible = e.pupil.visible = !closed; e.lid.visible = !!closed;
      e.white.scale.set(eye, eye, 0.5);
      const ps = m === 'shock' || m === 'glare' || m === 'angry' ? 0.8 : 1.25;
      e.pupil.scale.set(ps, ps, 0.45); e.pupil.position.set(ex, ey, 0.036);
      e.brow.position.y = 0.165 + Math.max(0, brow) * 0.16 + (eye - 1) * 0.06;
      e.brow.rotation.z = Math.PI / 2 + e.s * (m === 'sad' ? -0.35 : Math.min(0, brow) * -1.0);
      if (m === 'angry') e.brow.position.y = o.brow ? 0.19 : 0.15;
      e.brow.position.z = o.brow ? 0.245 : 0.235;
    }
    const o2 = Math.max(0.02, open);
    d.mOpen.visible = open > 0.06; d.tongue.visible = open > 0.3; d.mLine.visible = !d.mOpen.visible;
    d.mOpen.scale.set(0.75 + o2 * 0.4, o2 * 1.05, 0.35); d.tongue.position.y = -0.045 * o2 - 0.012;
    if (d.teeth) d.teeth.forEach((t, i) => { t.visible = open > 0.45; t.position.y = (i ? -1 : 1) * o2 * 0.056; });
    if (d.lip) d.lip.scale.set(0.75 + o2 * 0.4, Math.max(0.3, o2 * 1.05), 1);
    d.mLine.rotation.z = m === 'sad' ? 0 : Math.PI; d.mLine.scale.set(1, m === 'happy' ? 1.1 : m === 'glare' ? 0.12 : 0.45, 1);
    shake = m === 'angry' ? Math.sin(d.t * 55) * 0.012 : 0;
    head.position.x = shake;
  };
  return d;
}

// ---- 髪型 ----
export const hair = {
  // 頭頂だけさみしい
  father: (h, c) => {
    for (const s of [-1, 1]) part(h, G.sphere(0.12), c, { p: [s * 0.225, 0.05, -0.05], s: [0.62, 1.15, 1.35] });
    part(h, G.sphere(0.2), c, { p: [0, 0.03, -0.14], s: [1.15, 1, 0.75] });
    for (const i of [-1, 0, 1]) part(h, G.cap(0.008, 0.16, 6), c, { p: [i * 0.05, 0.285, -0.02], r: [1.45, 0, i * 0.25], line: 0.4 });
  },
  perm: (h, c) => {
    part(h, G.sphere(0.285), c, { p: [0, 0.05, -0.07], s: [1.02, 1, 0.92] });
    for (let i = 0; i < 11; i++) { const a = -0.35 + i / 10 * (Math.PI + 0.7); part(h, G.sphere(0.082, 12), c, { p: [Math.cos(a) * 0.29, 0.06 + Math.sin(a) * 0.235, 0.06 + Math.sin(a) * 0.05] }); }
    for (let i = 0; i < 5; i++) part(h, G.sphere(0.07, 12), c, { p: [-0.16 + i * 0.08, 0.235 + (i % 2) * 0.02, 0.16] });
  },
  bun: (h, c) => {
    part(h, G.dome(0.29, 22, 0.55), c, { p: [0, 0.03, -0.035], r: [-0.5, 0, 0] });
    part(h, G.sphere(0.12), c, { p: [0, 0.32, -0.1] });
    part(h, G.cap(0.011, 0.26, 6), 0xd8443a, { p: [0, 0.32, -0.1], r: [0, 0.4, 1.3], line: 0.5 });
  },
  twin: (h, c) => {
    part(h, G.dome(0.292, 22, 0.56), c, { p: [0, 0.03, -0.03], r: [-0.42, 0, 0] });
    for (const s of [-1, 1]) {
      part(h, G.sphere(0.045), 0xe8453c, { p: [s * 0.27, 0.16, -0.06] });
      part(h, G.sphere(0.1), c, { p: [s * 0.36, 0.08, -0.06], s: [0.75, 1.35, 0.75], r: [0, 0, s * 0.35] });
    }
    for (const x of [-0.12, -0.04, 0.04, 0.12]) part(h, G.sphere(0.06, 10), c, { p: [x, 0.225, 0.17], s: [0.8, 0.9, 0.5], line: 0.6 });
  },
  bob: (h, c) => {
    part(h, G.dome(0.3, 22, 0.58), c, { p: [0, 0.035, -0.035], r: [-0.4, 0, 0] });
    for (const s of [-1, 1]) part(h, G.sphere(0.12), c, { p: [s * 0.235, -0.03, -0.06], s: [0.6, 1.5, 1.2] });
    part(h, G.sphere(0.24), c, { p: [0, -0.03, -0.12], s: [1.08, 1, 0.7] });
    part(h, G.sphere(0.15), c, { p: [0.07, 0.23, 0.12], s: [1.2, 0.5, 0.75], r: [0, 0, -0.3] });
  },
  short: (h, c) => {
    part(h, G.dome(0.296, 22, 0.52), c, { p: [0, 0.045, -0.04], r: [-0.42, 0, 0] });
    for (let i = 0; i < 5; i++) part(h, G.cone(0.065, 0.17, 8), c, { p: [-0.17 + i * 0.085, 0.27 + (i % 2) * 0.03, 0.1], r: [0.7, 0, 0.45 - i * 0.2] });
  },
  // きびしい先生：ひっつめたおだんご
  tight: (h, c, d) => {
    part(h, G.dome(0.287, 24, 0.56), c, { p: [0, 0.035, -0.045], r: [-0.78, 0, 0] });
    part(h, G.sphere(0.25), c, { p: [0, 0.02, -0.09], s: [1.08, 1.05, 0.85] });
    const b = d.bun = group(h, [0, 0.3, -0.1]);
    part(b, G.torus(0.09, 0.03), c, { p: [0, -0.015, 0.01], r: [Math.PI / 2 - 0.35, 0, 0] });
    part(b, G.sphere(0.155), c, { p: [0, 0.1, -0.03], s: [1.12, 0.92, 1.05] });
    part(b, G.torus(0.09, 0.02, 4.4, 18), c, { p: [0, 0.12, 0.12], r: [-0.3, 0, 0.8], line: 0.6 });
    for (const s of [-1, 1]) part(h, G.sphere(0.034, 12), 0xfffbf2, { p: [s * 0.285, -0.1, 0.02], line: 0.7 });
  },
  // 紳士：巨大なうずまき
  swirl: (h, c) => {
    part(h, G.dome(0.3, 22, 0.52), c, { p: [0, 0.05, -0.04], r: [-0.4, 0, 0] });
    part(h, G.sphere(0.22), c, { p: [0.03, 0.36, 0.06], s: [1.35, 0.95, 1.05], r: [0, 0, 0.25] });
    part(h, G.sphere(0.2), c, { p: [-0.13, 0.52, 0.08], s: [1.25, 0.9, 1], r: [0, 0, 0.6] });
    part(h, G.torus(0.105, 0.062, 5.1, 22), c, { p: [-0.29, 0.55, 0.14], r: [0, 0.15, 1.0] });
    for (const s of [-1, 1]) { part(h, G.sphere(0.13), c, { p: [s * 0.28, 0.02, -0.08], s: [0.75, 1.3, 1] }); part(h, G.torus(0.055, 0.032, 4.6, 14), c, { p: [s * 0.34, -0.12, -0.04], r: [0, s > 0 ? 0 : Math.PI, 2.4] }); }
  },
};

export const makeFather = (o = {}) => doll({ sit: true, ...o, top: 0x5f8f4e, bottom: 0x6b5a48, hair: hair.father, hairColor: 0xa9a7a2, glasses: 0x2a2422, extra: d => {
  part(d.body, G.box(0.1, 0.34, 0.02), 0xf4efe2, { p: [0, 0.33, 0.215], r: [-0.12, 0, 0], line: 0.5 });
} });
export const makeMother = (o = {}) => doll({ sit: true, ...o, scale: 0.95, top: 0xa98bd0, bottom: 0x4a4668, hair: hair.perm, hairColor: 0x6b4632, extra: d => {
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; part(d.body, G.sphere(0.02, 8), 0xfffbea, { p: [Math.sin(a) * 0.13, 0.5 - Math.cos(a) * 0.05, 0.13 + Math.cos(a) * 0.05], line: 0.5 }); }
} });
export const makeGranny = (o = {}) => { const d = doll({ sit: true, ...o, scale: 0.8, top: 0x8c4a63, bottom: 0x5b3347, hair: hair.bun, hairColor: 0xf0eeea, browColor: 0xd8d4ce }); d.squint = true; return d; };
export const makeNiece = (o = {}) => doll({ sit: true, ...o, scale: 0.72, top: 0xffc72e, bottom: 0xe8623c, hair: hair.twin, hairColor: 0x3a2620 });
export const makePartner = () => {
  const d = doll({ sit: true, top: 0x2fa9a4, bottom: 0x394b66, hair: hair.bob, hairColor: 0x54382b });
  // いつもスマホを見ている
  const ph = part(d.arms[1].hand, G.round(0.11, 0.2, 0.02, 0.02), 0x22242c, { p: [-0.09, -0.05, 0.06], r: [-1.2, 0, 0] });
  part(ph, G.box(0.09, 0.17, 0.004), 0xbfe9ff, { p: [0, 0, 0.012], flat: true, line: 0 });
  d.set({ lx: -0.75, le: -1.25, lz: 0.16, rx: -0.75, re: -1.25, rz: -0.16, nod: 0.45 }, true);
  return d;
};
export const COAT = 0xf0662b;
export const makeSelf = (o = {}) => doll({ ...o, top: COAT, bottom: 0x35507a, hair: hair.short, hairColor: 0x2b211c, shoes: 0xffffff });
const pointing = d => (on = true) => { d.arms[0].finger.visible = on && !d.stick; d.snappy = 24; if (on) d.set({ lx: -1.5, lz: 0.12, le: -0.05, rx: 0.3, rz: 0.7, re: -1.5 }); else d.rest(); };
/** 8 きびしい先生：赤い三角メガネと指し棒 */
export const SENSEI_SKIN = toon(0xf3c49b, { name: 'sensei' });
export const makeSensei = (o = {}) => doll({ skin: SENSEI_SKIN, ...o, top: 0x43434d, bottom: 0x34343d, hair: hair.tight, hairColor: 0x1d1a20, browColor: 0x1d1a20, brow: 1.5, teeth: true, shoes: 0x17151a, scale: 1.1, extra: d => {
  const RED = 0xd8202f, h = d.head;
  // 三角メガネ：外側がはね上がる
  for (const s of [-1, 1]) {
    const g = group(h, [s * 0.112, 0.055, 0.268], [0, s * 0.3, s * 0.16]);
    part(g, G.torus(0.092, 0.013, Math.PI * 2, 22), RED, { s: [1.12, 0.86, 1], line: 0.5 });
    part(g, G.cone(0.036, 0.12, 10), RED, { p: [s * 0.112, 0.07, -0.006], r: [0, 0, s * -0.95], s: [1, 1, 0.5], line: 0.6 });
    part(h, G.cap(0.009, 0.2, 6), RED, { p: [s * 0.245, 0.085, 0.13], r: [Math.PI / 2, 0, s * -0.22], line: 0.4 });
  }
  part(h, G.cap(0.011, 0.03, 6), RED, { p: [0, 0.06, 0.29], r: [0, 0, Math.PI / 2], line: 0.4 });
  d.lip = part(d.mouth, G.torus(0.074, 0.013, Math.PI * 2, 18), 0xc91d3c, { p: [0, 0, 0.012], s: [1, 0.35, 1], line: 0.3 });
  // 白い大きなリボンとえり
  const b = group(d.body, [0, 0.5, 0.2], [-0.12, 0, 0]);
  for (const s of [-1, 1]) {
    part(b, G.sphere(0.085, 14), 0xffffff, { p: [s * 0.095, 0.01, 0], s: [1.25, 0.72, 0.5], r: [0, 0, s * 0.18] });
    part(b, G.box(0.075, 0.24, 0.022), 0xffffff, { p: [s * 0.05, -0.14, 0.012], r: [0, 0, s * 0.22] });
    part(d.body, G.box(0.075, 0.27, 0.025), 0x55555f, { p: [s * 0.115, 0.4, 0.185], r: [-0.15, s * 0.3, s * -0.32], line: 0.6 });
  }
  part(b, G.sphere(0.04, 12), 0xffffff, { p: [0, 0, 0.03] });
  // 指し棒
  d.stick = group(d.arms[0].hand, [0, -0.05, 0]);
  part(d.stick, G.cyl(0.018, 0.022, 0.16, 10), 0x1d1a20, { p: [0, -0.03, 0] });
  part(d.stick, G.cyl(0.009, 0.012, 0.52, 8), 0xe8e8ea, { p: [0, -0.34, 0], line: 0.6 });
  part(d.stick, G.sphere(0.034, 12), RED, { p: [0, -0.61, 0], line: 0.7 });
  d.point = pointing(d);
} });
/** 1 紳士（スキン） */
export const makeGentleman = () => doll({ top: 0x7a2fa0, bottom: 0x5a1f7c, glove: 0xffffff, hair: hair.swirl, hairColor: 0xd9d6de, browColor: 0x2a2028, glasses: 0xf2b91d, shoes: 0x241a2c, scale: 1.12, extra: d => {
  // 口ひげ・蝶ネクタイ・金ボタン
  for (const s of [-1, 1]) {
    part(d.head, G.sphere(0.06), 0x2a2028, { p: [s * 0.06, -0.08, 0.262], s: [1.3, 0.55, 0.6], r: [0, 0, s * 0.2], line: 0.5 });
    part(d.head, G.torus(0.04, 0.014, 4.2, 12), 0x2a2028, { p: [s * 0.16, -0.055, 0.245], r: [0, s > 0 ? 0 : Math.PI, 3.6], line: 0.4 });
    part(d.body, G.cone(0.07, 0.12, 4), 0xd4166f, { p: [s * 0.065, 0.53, 0.2], r: [0, 0, s * Math.PI / 2] });
    part(d.body, G.cap(0.013, 0.3, 6), 0xf2b91d, { p: [s * 0.085, 0.27, 0.225], r: [-0.1, 0, s * 0.12], line: 0.3 });
  }
  part(d.body, G.sphere(0.035), 0xd4166f, { p: [0, 0.53, 0.22] });
  part(d.body, G.box(0.13, 0.36, 0.02), 0xffffff, { p: [0, 0.31, 0.21], r: [-0.12, 0, 0], line: 0.4 });
  d.point = pointing(d);
} });

/** 一人称の手。カメラの子にする。x+ が画面右 */
export function hand(side, sleeve = COAT, skin = SKIN) {
  const root = group(null), h = { root, side, curl: 0.25, thumb: 0.3, point: 0, cur: { curl: 0.25, thumb: 0.3, point: 0 } };
  const inner = group(root);
  part(inner, G.cyl(0.062, 0.092, 0.62), sleeve, { p: [0, -0.42, 0] });
  part(inner, G.torus(0.064, 0.017), sleeve, { p: [0, -0.115, 0], r: [Math.PI / 2, 0, 0] });
  part(inner, G.cyl(0.043, 0.048, 0.1), skin, { p: [0, -0.07, 0] });
  part(inner, G.sphere(0.075), skin, { p: [0, 0.02, 0], s: [0.95, 1.05, 0.52] });
  h.f = [-0.051, -0.017, 0.017, 0.049].map((x, i) => {
    const a = group(inner, [x, 0.075 - Math.abs(i - 1.4) * 0.006, 0]);
    part(a, G.cap(0.0195, 0.042, 8), skin, { p: [0, 0.028, 0], line: 0.7 });
    const b = group(a, [0, 0.058, 0]);
    part(b, G.cap(0.018, 0.036, 8), skin, { p: [0, 0.024, 0], line: 0.7 });
    return [a, b];
  });
  const th = group(inner, [side * -0.062, 0.005, 0.012], [0, 0, side * 0.75]);
  part(th, G.cap(0.021, 0.05, 8), skin, { p: [0, 0.035, 0], line: 0.7 });
  h.item = group(inner, [0, 0.05, 0.05]);
  h.update = dt => {
    const k = 1 - Math.exp(-dt * 18), c = h.cur;
    for (const key of ['curl', 'thumb', 'point']) c[key] = lerp(c[key], h[key], k);
    h.f.forEach(([a, b], i) => {
      const v = i === (side > 0 ? 0 : 3) ? lerp(c.curl, 0.02, c.point) : lerp(c.curl, 1, c.point); // 指さし
      a.rotation.x = v * 1.55; b.rotation.x = v * 1.75;
    });
    th.rotation.set(c.thumb * 0.9, 0, side * (0.75 - c.thumb * 0.5));
  };
  h.update(1);
  return h;
}
