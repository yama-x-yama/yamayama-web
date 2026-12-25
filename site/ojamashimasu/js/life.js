// 生活感の小物を、空いている壁や床に自動で置く。車のカギ、金庫、へそくり、宝の地図の隠し場所もここで決める
// 家の並びを変えないよう、乱数は家のシードから作った別の列を使う
import * as THREE from 'three';
import { F1, F2, makeRng } from './util.js';
import { V } from './kit.js';

const PI = Math.PI;

// 見えている物を避けて、空いている壁ぎわを探す
function finder(K) {
  const { W, info } = K, boxes = [], hit = new THREE.Box3();
  for (const geos of W.buckets.values()) for (const g of geos) { if (!g.boundingBox) g.computeBoundingBox(); boxes.push(g.boundingBox); }
  for (const m of W.movers) boxes.push(m.box); for (const it of info.items) boxes.push(new THREE.Box3().setFromObject(it.mesh)); for (const a of info.acts) boxes.push(new THREE.Box3().setFromCenterAndSize(a.pos, V(0.16, 0.16, 0.16)));
  // o: w 幅, y0〜y1 床からの高さ, depth 奥行き, front 手前に空けておく広さ, floor 床に置く物
  return (r, room, o) => {
    const fy = room.floor ? F2 : F1, list = [], S = [['x', room.z0, 1, room.x0, room.x1], ['x', room.z1, -1, room.x0, room.x1], ['z', room.x0, 1, room.z0, room.z1], ['z', room.x1, -1, room.z0, room.z1]], half = o.w / 2 + 0.03, y0 = fy + Math.max(o.y0, 0.03), y1 = fy + o.y1;
    for (const [axis, fixed, s, from, to] of S) for (const w of W.walls) {
      if (w.axis !== axis || Math.abs(w.fixed - fixed) > 0.02 || w.y0 > fy + 0.1 || w.y1 < y1) continue; const face = fixed + s * (w.thick / 2 + 0.005), a = Math.max(from, w.from) + half + 0.07, b = Math.min(to, w.to) - half - 0.07;
      for (let t = a; t <= b; t += 0.11) {
        if (w.ops.some((q) => Math.abs(q.c - t) < q.w / 2 + half + (q.b ? 0.16 : 0.07) && (w.y0 + (q.b || 0) < y1 + 0.1 && w.y0 + (q.t || 9) > y0 - 0.1))) continue;
        if (W.doors.some((d) => Math.abs(d.y0 - fy) < 1 && d.axis === axis && Math.abs(d.fixed - fixed) < 0.25 && Math.abs(d.c - t) < d.w * 1.55 + half)) continue;
        const P = (u, v) => (axis === 'x' ? [t + u, face + s * v] : [face + s * v, t + u]), [cx, cz] = P(0, o.depth / 2);
        if (o.floor && (W.doors.some((d) => Math.abs(d.y0 - fy) < 1 && Math.hypot(d.pos.x - cx, d.pos.z - cz) < d.w + half) || Object.values(info.stations).some((q) => q.floor === room.floor && Math.hypot(q.x - cx, q.z - cz) < half + 0.42) || W.hides.some((q) => q.floor === room.floor && q.stand && Math.hypot(q.stand.x - cx, q.stand.z - cz) < half + 0.3))) continue;
        const clear = (d0, d1, h0, wide) => { const [x0, z0] = P(-wide, d0), [x1, z1] = P(wide, d1); hit.min.set(Math.min(x0, x1), h0, Math.min(z0, z1)); hit.max.set(Math.max(x0, x1), y1, Math.max(z0, z1)); return !boxes.some((q) => q.intersectsBox(hit)); };
        if (!clear(0.014, o.depth + 0.02, y0, half) || (o.front && !clear(o.depth, o.depth + o.front, fy + 0.03, Math.max(half, 0.3)))) continue;
        const [x, z] = P(0, 0); list.push({ x, z, y: fy, face: axis === 'x' ? (s > 0 ? 's' : 'n') : s > 0 ? 'e' : 'w', half, depth: o.depth, y0, y1, P });
      }
    }
    if (!list.length) return null; const q = list[Math.floor(r() * list.length)], [x0, z0] = q.P(-half - 0.05, 0), [x1, z1] = q.P(half + 0.05, o.depth + (o.front || 0) * 0.7);
    boxes.push(new THREE.Box3(V(Math.min(x0, x1), y0, Math.min(z0, z1)), V(Math.max(x0, x1), y1, Math.max(z0, z1)))); return q;
  };
}

const HESO = { frame: '額縁の裏', poster: 'ポスターの裏', scroll: '掛け軸の裏', calendar: 'カレンダーの裏', clock: '時計の裏', books: '本のあいだ', comics: 'まんがの奥', cushion: 'クッションの下', globe: '地球儀の下', suihan: '炊飯器の下', nabe: '鍋の中', pillow: 'まくらの下', vase: '花びんの中', randoseru: 'ランドセルの底', chazutsu: '茶筒の下', toolbox: '工具箱の下', tissue: 'ティッシュの箱の下', katori: 'ぶたの中', kakeibo: '家計簿のあいだ' };

export function placeLife(K, seed, used) {
  const { W, C, M, info, at } = K, r = makeRng((seed || 1) ^ 0x51f3aa), find = finder(K), R = info.rooms.filter((q) => q.key), by = (...keys) => r.shuffle(R.filter((q) => keys.some((k) => q.key.includes(k)))), old = info.layout === 'engawa' || info.layout === 'hiraya';
  const wall = (rooms, o, put) => { for (const m of rooms) { const s = find(r, m, o); if (s) return put(at(s.x, s.y, s.z, s.face), s, m) || true; } return null; };
  const living = by('ldk', 'living'), kid = by('kid'), sleep = by('bedroom', 'granny', 'washitsu', 'zashiki'), hall = by('hall', 'genkan'), store = by('storage', 'nando'), indoor = r.shuffle(R.filter((q) => !/wc|bath/.test(q.key)));

  // ---------- 金庫(床に置く大きい物から決める) ----------
  const bd = [r.int(1, 12), r.int(1, 28)], code = String(bd[0]).padStart(2, '0') + String(bd[1]).padStart(2, '0');
  wall([...by('study', 'bedroom'), ...store, ...sleep, ...hall, ...indoor], { w: 0.44, y0: 0, y1: 0.52, depth: 0.42, front: 0.62, floor: true }, (f) => {
    const m = M(0x3a4048, { shine: 58, metal: 0.25 }); f.r(0, 0.02, 0.2, 0.42, 0.46, 0.38, m, 0.012); for (const s of [-1, 1]) f.b(s * 0.17, 0, 0.2, 0.05, 0.024, 0.3, C.black); f.r(0, 0.045, 0.392, 0.37, 0.41, 0.022, M(0x474e57, { shine: 62, metal: 0.25 }), 0.008); f.label(-0.05, 0.35, 0.4045, 0.16, 0.115, 'kinko', { gloss: 0.4, glow: 0.35 }); f.tube(0.115, 0.27, 0.405, [[0, 0, 0], [0, 0, 0.03]], 0.014, C.chrome, { seg: 2 }); f.b(0.115, 0.215, 0.436, 0.022, 0.11, 0.014, C.chrome, { r: 0.005 }); for (const y of [0.12, 0.38]) f.cyl(-0.19, y, 0.398, 0.01, 0.045, C.chrome, { seg: 8 }); f.b(0, 0.09, 0.4045, 0.1, 0.02, 0.002, C.brass);
    const top = f.p(0, 0.3, 0.42); W.addCollider(...(() => { const a = f.p(-0.21, 0, 0), b = f.p(0.21, 0, 0.4); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), f.y, f.y + 0.48, Math.min(a[2], b[2]), Math.max(a[2], b[2])]; })(), false); f.shade(0, 0.2, 0.42, 0.38);
    { const g = new THREE.Group(), box = (x, y, z, w, h, d, c, p = g) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); q.position.set(x, y, z); p.add(q); return q; }; box(0, 0.25, 0.4035, 0.372, 0.412, 0.004, 0x0d0f12); box(0, 0.25, 0.4065, 0.33, 0.012, 0.003, 0x3a4048); const door = new THREE.Group(); door.position.set(-0.185, 0.25, 0.408); door.rotation.y = -1.9; box(0.185, 0, 0.014, 0.37, 0.41, 0.028, 0x474e57, door); box(0.3, 0.02, 0.05, 0.022, 0.11, 0.014, 0xc8ccd0, door); for (const y of [-0.12, 0.12]) box(0.36, y, 0.012, 0.03, 0.03, 0.016, 0xc8ccd0, door); g.add(door); g.position.set(f.x, f.y, f.z); g.rotation.y = f.a; g.visible = false; W.scene.add(g); info.safeSwing = g; }
    info.safe = K.act('safe', '金庫', top, { code, reach: 1.7 }); info.safe.swing = info.safeSwing; info.safe.loot = r.pick([['金庫の札束', r.int(12, 48) * 10000, 0.5, 'cash'], ['土地の権利書(読んでもわからない)', r.int(2, 9) * 10000, 0.1, 'envelope'], ['記念コイン一式', r.int(8, 30) * 10000, 1.8, 'coins'], ['金色の文鎮', 300, 1.0, 'gold'], ['母子手帳とへその緒', 0, 0.1, 'album']]);
  });

  // ---------- 壁の物 ----------
  // カギ掛け。車のカギ、自転車のカギはここか、どこかの棚の上
  const keys = r.chance(0.5) ? 'hook' : 'spot'; info.keyWhere = {}; const free = r.shuffle(['getabako', 'dining', 'rack', 'dresser', 'pcdesk', 'counter', 'shelf', 'cabinet', 'tvtop', 'zataku', 'desk', 'kotatsu'].flatMap((k) => info.spots[k] || []).filter((p) => !used.has(p)));
  const drop = (id, hook) => { if (hook) { return true; } const p = free.find((q) => !used.has(q)); if (!p) return false; used.add(p); K.good(id, p[0], p[1], p[2], r.range(-0.6, 0.6)); return true; };
  let hooks = null; wall([...hall, ...living], { w: 0.3, y0: 1.28, y1: 1.56, depth: 0.07 }, (f) => { f.r(0, 1.42, 0.008, 0.24, 0.105, 0.014, C.maple, 0.004); f.label(0, 1.4725, 0.0158, 0.232, 0.1, 'kagi'); for (const dx of [-0.075, 0.0, 0.075]) f.tube(dx, 1.43, 0.014, [[0, 0.008, 0], [0, 0, 0.012], [0, -0.012, 0.015], [0, -0.012, 0.024], [0, -0.003, 0.027]], 0.0022, C.brass, { seg: 8, seg2: 5 }); hooks = (i) => [...f.p(i * 0.075, 1.421, 0.026), f.a]; });
  const put = (id, i, on) => { if (on && hooks) { const [x, y, z, a] = hooks(i); K.good(id + 'H', x, y, z, a); info.keyWhere[id] = 'hook'; } else if (drop(id)) info.keyWhere[id] = 'spot'; else if (hooks) { const [x, y, z, a] = hooks(i); K.good(id + 'H', x, y, z, a); info.keyWhere[id] = 'hook'; } };
  put('carkey', -1, keys === 'hook'); put('bikekey', 1, r.chance(0.5));
  // 上着や帽子の掛かったフック
  for (const list of [hall, sleep]) wall(list, { w: 0.86, y0: 0.95, y1: 1.86, depth: 0.2, front: 0.5 }, (f) => { f.r(0, 1.74, 0.012, 0.8, 0.07, 0.02, C.maple, 0.005); for (let i = 0; i < 4; i++) f.tube(-0.3 + i * 0.2, 1.77, 0.02, [[0, 0, 0], [0, -0.01, 0.03], [0, 0.02, 0.05]], 0.0055, C.metal, { seg: 6 }); const s = r.shuffle(list === hall ? [['jumper', {}], ['cap', {}], ['tote', {}]] : [['jumper', { m: M('fabric', { color: r.pick([0x7f8fa8, 0x3b4258, 0xb86f6a]), side: 2 }), name: 'カーディガン', value: 2200, weight: 0.5 }], ['tote', {}]]); s.forEach(([id, o], i) => { if (id === 'jumper' || i < 2) f.good(id, s.length === 3 ? [-0.24, 0.1, 0.33][i] : [-0.2, 0.2][i], 1.76, 0.0, 0, o); }); });
  // 柱のきず(家族の誕生日がわかる)、子どもの絵、時間割、宝の地図
  const hint = []; wall([...living, ...sleep], { w: 0.09, y0: 0.78, y1: 1.42, depth: 0.03 }, (f, s, m) => { f.label(0, 1.1, 0.012, 0.085, 0.56, 'hashira'); hint.push([V(...f.p(0, 1.2, 0.03)), '柱のきず', '柱のきず', null]); });
  wall([...living, ...kid], { w: 0.34, y0: 1.05, y1: 1.5, depth: 0.03 }, (f) => { K.good('drawing', ...f.p(0, 1.16, 0.0), f.a, { label: 'oekaki' }); });
  wall(kid, { w: 0.3, y0: 1.1, y1: 1.45, depth: 0.03 }, (f) => { f.label(0, 1.28, 0.008, 0.26, 0.19, 'jikanwari', { gloss: 0.2 }); for (const s of [-1, 1]) f.ball(s * 0.115, 1.363, 0.01, 0.005, C.red, 1, { seg: 6 }); });
  // コンセントとコード
  for (const m of indoor) for (let i = 0; i < 2; i++) wall([m], { w: 0.09, y0: 0.2, y1: 0.36, depth: 0.05 }, (f) => {
    f.r(0, 0.22, 0.004, 0.07, 0.12, 0.007, C.gloss, 0.003); for (const y of [0.255, 0.297]) for (const s of [-1, 1]) f.b(s * 0.0065, y, 0.0079, 0.0018, 0.009, 0.0006, C.dark); if (!r.chance(0.55)) return;
    const g = r.chance(0.5) ? C.black : C.cream, k = r.chance(0.5) ? 1 : -1, len = r.range(0.35, 0.8); f.r(0, 0.29, 0.02, 0.024, 0.02, 0.026, g, 0.004); f.tube(0, 0, 0, [[0, 0.3, 0.03], [k * 0.01, 0.2, 0.045], [k * 0.05, 0.03, 0.05], [k * len * 0.5, 0.006, 0.035], [k * len, 0.006, 0.02]], 0.0032, g, { seg: 16, seg2: 5 });
  });

  // ---------- 床の物 ----------
  const ground = (rooms, w, h, d, id, o) => wall(rooms, { w, y0: 0, y1: h, depth: d, front: 0.25, floor: true }, (f) => { f.good(id, 0, 0, d / 2 + 0.01, 0, o); });
  ground([...hall, ...living], 0.18, 0.5, 0.17, 'shoukaki'); if (r.chance(0.8)) ground([...by('study', 'bedroom'), ...store], 0.26, 0.14, 0.13, 'tetsu'); ground([...store, ...hall, ...living], 0.3, 0.2, 0.22, 'furushin'); ground([...hall, ...store, ...living], 0.32, 0.45, 0.12, 'kamibukuro'); if (r.chance(0.7)) ground([...hall, ...kid], 0.24, 0.16, 0.3, 'met'); if (old) ground([...living, ...sleep], 0.24, 0.24, 0.26, 'katori');
  { const f = info.front, x = f.x + (r.chance(0.5) ? 0.62 : -0.62); if (!W.blocked(x, f.z + 0.16, -0.05, 0.9, 0.03, 0.02)) K.good('kasa', x, 0.08, f.z + 0.17, r.range(-0.4, 0.4)); }
  // 火災の警報器(天井)
  for (const m of R) if (!/wc|bath|wash/.test(m.key)) { const y = m.floor ? 5.6 : 2.8, x = m.x0 + 0.55, z = m.z0 + 0.55; W.cyl(x, y - 0.034, z, 0.05, 0.03, C.gloss, { seg: 18, rt: 0.056 }); W.cyl(x + 0.02, y - 0.036, z + 0.02, 0.005, 0.003, C.red, { seg: 6 }); }

  info.carValue = info.carKind === 'truck' ? r.int(14, 30) * 10000 : r.int(16, 42) * 10000;

  // ---------- 金庫の番号の手がかり ----------
  if (info.safe) {
    const cal = r.shuffle(W.props.filter((q) => q.id === 'calendar'))[0], pic = r.shuffle(W.props.filter((q) => q.id === 'photo' || q.id === 'drawing'))[0], book = W.props.find((q) => q.id === 'kakeibo');
    if (cal) hint.push([cal.mid.clone(), 'カレンダー', 'カレンダー', cal]); if (pic) hint.push([pic.mid.clone(), pic.name, pic.name, pic]); if (book) hint.push([book.mid.clone(), '家計簿', '家計簿', book]); if (info.fridge) hint.push([info.fridge.clone().add(V(0, 0.42, 0)), '冷蔵庫のメモ', '冷蔵庫のメモ', null]);
    const two = r.shuffle(hint).slice(0, 2), txt = [[`「誕生日は${bd[0]}月！」と書いてある`, `${code.slice(0, 2)}**`], [`${bd[1]}日に丸がついていて「たんじょう日」とある`, `**${code.slice(2)}`]];
    two.forEach(([p, name, , prop], i) => { const a = K.act('hint', name, p.toArray(), { part: i, text: `${name}に、${txt[i][0]}`, mask: txt[i][1], reach: 2.0 }); if (prop && !prop.act) { prop.act = a; a.prop = prop; } }); info.safe.hints = two.length;
  }

  // ---------- へそくり ----------
  { const list = r.shuffle(W.props.filter((q) => HESO[q.id] && !q.act)), n = r.int(2, 3); for (const q of list.slice(0, n)) q.secret = { where: HESO[q.id], name: 'へそくりの封筒', value: r.int(5, 120) * 1000, weight: 0.1, shape: 'envelope' }; info.secrets = list.slice(0, n); }

  // ---------- 宝の地図と、庭のタイムカプセル ----------
  {
    const [px0, px1] = info.plot, grass = (x, z) => { let top = null; for (const s of W.surfaces) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && typeof s.h !== 'function' && s.h < 0.05) top = s.kind; return top === 'grass'; };
    let spot = null; for (let i = 0; i < 200 && !spot; i++) { const x = r.range(px0 + 0.8, px1 - 0.8), z = r.range(info.fp[3] + 0.9, 8.4); if ([[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([a, b]) => grass(x + a, z + b)) && !W.blocked(x, z, -0.4, 1.2, 0.5) && W.movers.every((m) => m.box.min.y > 0.6 || Math.hypot(Math.max(m.box.min.x - x, 0, x - m.box.max.x), Math.max(m.box.min.z - z, 0, z - m.box.max.z)) > 0.45) && !(W.bushes || []).some((b) => b.y < 1.2 && Math.hypot(b.x - x, b.z - z) < b.r + 0.5) && Math.hypot(x - info.dogAt[0], z - info.dogAt[1]) > 1.2 && Math.abs(x - info.front.x) > 0.7) spot = [x, z]; }
    const mapped = spot && wall([...kid, ...living, ...sleep], { w: 0.3, y0: 0.75, y1: 1.2, depth: 0.03 }, (f) => { const rec = K.good('drawing', ...f.p(0, 0.86, 0), f.a, { label: 'chizu', name: 'たからのちず' }); rec.act = K.act('map', 'たからのちず', rec.mid.toArray(), { prop: rec, reach: 2.0 }); });
    if (mapped) {
      const [x, z] = spot, soil = M(0x5e4630, { kind: 'rough' }); W.soft(x, -0.012, z, 0.42, 0.045, 0.36, soil, { puff: 0.9, seg: 8 }); W.on(x + 0.13, 0, z - 0.1, 0.012, 0.13, 0.003, C.maple, { ry: 0.5, rz: 0.12 });
      const g = new THREE.Group(), hole = new THREE.Mesh(new THREE.CircleGeometry(0.17, 18).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x17100a })); hole.position.y = 0.036; g.add(hole); const lump = new THREE.MeshLambertMaterial({ color: 0x5e4630 }); for (let i = 0; i < 7; i++) { const q = new THREE.Mesh(new THREE.IcosahedronGeometry(r.range(0.035, 0.07), 0), lump); const a = i * 0.8 + 0.4; q.position.set(Math.cos(a) * 0.24, 0.03, Math.sin(a) * 0.22); g.add(q); } g.position.set(x, 0, z); g.visible = false; W.scene.add(g);
      const loot = r.pick([['タイムカプセルのレアカード', r.int(4, 22) * 10000, 0.1, 'cards'], ['タイムカプセルの古銭', r.int(2, 12) * 10000, 0.6, 'coins'], ['タイムカプセルの超合金', r.int(3, 15) * 10000, 0.8, 'figure'], ['20年前の0点のテスト', 0, 0.1, 'paper']]); info.dig = K.act('dig', '埋めたあと', [x, 0.1, z], { hole: g, loot, reach: 1.7 });
    }
  }
}
