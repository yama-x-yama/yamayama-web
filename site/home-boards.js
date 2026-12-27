// トップページの「作戦ボード」。ステージ全体を1枚のピッチにして、選手とボールを配置から配置へ動かす。
// 線、色、選手の位置は、各アプリから書き出した fields.js のものを使う（ラクロスだけは、ここに書いてある）。
// home.js が、この場所が近づいたときに読み込む。
const NS = 'http://www.w3.org/2000/svg';
const FONT = "Outfit,'yama Seed','LINE Seed JP',system-ui,sans-serif";

// 競技のアンカー → 使うデータと、順に見せる配置（最初は、新しいボードを開いたときの配置）
const SPORTS = {
  lacrosseboard: { own: true, tour: ['set231', 'set141'] },
  rugbyboard: { rugby: true, tour: ['scrum', 'lineout'] },
  netballboard: { id: 'netball', tour: ['circleFeed', 'zone'] },
  handballboard: { id: 'handball', tour: ['attack33', 'defence51'] },
  fieldhockeyboard: { id: 'fieldhockey', tour: ['penaltyCorner', 'fullPress'] },
  waterpoloboard: { id: 'waterpolo', tour: ['powerPlay', 'zoneDrop'] },
  ultimateboard: { id: 'ultimate', tour: ['verticalStack', 'cup'] },
  gaelicboard: { id: 'gaelic', tour: ['kickOut', 'arcAttack'] },
  floorballboard: { id: 'floorball', tour: ['freeHit', 'powerPlay'] },
  aussierulesboard: { id: 'aussierules', tour: ['kickIn', 'zoneDefence'] },
};
const NAMES = {
  rugby: { start: ['キックオフ', 'Kick-off'], scrum: ['スクラム', 'Scrum'], lineout: ['ラインアウト', 'Lineout'] },
  lacrosse: { start: ['フェイスオフ', 'Face-off'], set231: ['2-3-1のセットオフェンス', '2-3-1 set offence'], set141: ['1-4-1のセットオフェンス', '1-4-1 set offence'] },
};

// ラクロス（男子）。単位はヤード。a が上のゴールを攻める。
const LACROSSE = (() => {
  const team = (t, spots) => spots.map(([label, x, y]) => [t + label, 'player', t, label, x, y]);
  const play = (a, b, ball) => [...team('a', a), ...team('b', b), ['ball', 'ball', '', '', ...ball]];
  const back = [['7', 17, 65], ['8', 30, 68], ['9', 43, 65], ['G', 30, 93.6]];
  const wait = [['1', 20, 60], ['2', 30, 61.5], ['3', 40, 60]];
  return {
    view: { x: -4, y: -4, width: 68, height: 118 }, scale: .86, grow: 1,
    palette: { surround: '#164C38', turf: '#23795A', shade: '#2A8866', line: '#FFFFFF', posts: '#FF9F43' },
    stroke: { boundary: .34, normal: .2, heavy: .36, posts: .22 },
    teams: ['#FFC53D', '#F4F5F7'],
    ball: { color: '#FFFFFF', outline: '#243238' },
    layers: [
      ['M0 0H60V110H0Z', 'turf'], ['M10 0H50V35H10Z M10 75H50V110H10Z', 'shade'],
      ['M10 0V35M50 0V35M10 75V110M50 75V110M0 35H60M0 75H60M10 45V65M50 45V65M33 15A3 3 0 1 1 27 15A3 3 0 1 1 33 15M33 95A3 3 0 1 1 27 95A3 3 0 1 1 33 95M29.2 54.2L30.8 55.8M30.8 54.2L29.2 55.8', 'line', 'normal'],
      ['M0 55H60', 'line', 'heavy'], ['M0 0H60V110H0Z', 'line', 'boundary'],
      ['M29 15H31L30 13.2ZM29 95H31L30 96.8Z', 'posts', 'posts'],
    ],
    start: play(
      [['4', 30, 57], ['5', 11.6, 58.5], ['6', 48.4, 58.5], ['1', 17, 28.5], ['2', 30, 25], ['3', 43, 28.5], ['7', 19, 83], ['8', 30, 87], ['9', 41, 83], ['G', 30, 93.6]],
      [['4', 30, 53], ['5', 8.4, 51.5], ['6', 51.6, 51.5], ['7', 20, 25.5], ['8', 30, 21], ['9', 40, 25.5], ['1', 17, 80], ['2', 30, 83], ['3', 43, 80], ['G', 30, 16.4]],
      [30, 55]),
    sets: {
      set231: play(
        [['4', 21, 37], ['5', 39, 37], ['1', 11.5, 21], ['6', 30, 24.5], ['3', 48.5, 21], ['2', 30, 6.5], ...back],
        [['4', 22.6, 32.6], ['5', 37.4, 32.6], ['7', 16.6, 20], ['8', 30, 20.6], ['9', 43.4, 20], ['6', 27, 10.4], ...wait, ['G', 30, 16.4]],
        [22.9, 38.2]),
      set141: play(
        [['4', 30, 39], ['5', 9, 25], ['1', 23.6, 23.5], ['6', 36.4, 23.5], ['3', 51, 25], ['2', 30, 6], ...back],
        [['4', 30, 34.4], ['5', 14, 23.4], ['7', 24.4, 19.4], ['8', 35.6, 19.4], ['9', 46, 23.4], ['6', 33, 10.2], ...wait, ['G', 30, 16.4]],
        [32, 40.2]),
    },
  };
})();

const scripts = {};
const load = src => scripts[src] ??= new Promise((done, fail) => {
  document.head.append(Object.assign(document.createElement('script'), { src, onload: done, onerror: () => { delete scripts[src]; fail(new Error(src)); } }));
});

// 3つの書式を、同じ形にそろえる。
async function field(sport, ja) {
  const pick = names => names[ja ? 0 : 1];
  if (sport.own) {
    const all = { start: LACROSSE.start, ...LACROSSE.sets };
    return { ...LACROSSE, steps: ['start', ...sport.tour].map(id => [pick(NAMES.lacrosse[id]), all[id]]) };
  }
  if (sport.rugby) {
    await load('/rugby-board/fields.js?v=2');
    const { xvFull: full, xvHalf: half } = window.RUGBY_FIELDS, p = full.paths;
    return {
      view: { x: -3, y: -3, width: full.w + 6, height: full.l + 6 }, scale: 1, grow: 1,
      palette: { surround: '#12301F', turf: '#2E6B45', shade: '#27603D', line: '#FFFFFF', posts: '#FFD86B' },
      stroke: { boundary: .36, normal: .22, heavy: .4, posts: .34 },
      teams: ['#1E6FE0', '#D93A3A'], ball: { color: '#FFD96A', outline: '#4A2B10', oval: true },
      layers: [[`M0 0H${full.w}V${full.l}H0Z`, 'turf'], [p.inGoal, 'shade'], [p.normal, 'line', 'normal'], [p.heavy, 'line', 'heavy'], [p.boundary, 'line', 'boundary'], [p.posts, 'posts', 'posts']],
      steps: [[pick(NAMES.rugby.start), full.start], ...sport.tour.map(id => [pick(NAMES.rugby[id]), half.presets.find(s => s.id === id).pieces])],
    };
  }
  await load('/tactics-board/fields.js?v=3');
  const data = window.TACTICS_FIELDS[sport.id], f = Object.values(data.fields)[0];
  const names = data.names[ja ? 'ja' : 'en'].presets;
  return { ...f, steps: [[names[f.startId], f.start], ...sport.tour.map(id => [names[id], f.presets.find(s => s[0] === id)[2]])] };
}

const el = (tag, attrs, html = '') => {
  const node = document.createElementNS(NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  node.innerHTML = html;
  return node;
};
// 駒の上でも読める文字色（アプリの pieceInk と同じ計算）
const ink = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return (.299 * r + .587 * g + .114 * b) / 255 > .62 ? '#16181D' : '#FFFFFF';
};
const lines = f => f.layers.map(([d, paint, weight]) => {
  const color = f.palette[paint];
  if (!color) return '';
  return weight
    ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f.stroke[weight]}" stroke-linecap="${weight === 'boundary' ? 'square' : weight === 'posts' ? 'round' : 'butt'}"/>`
    : `<path d="${d}" fill="${color}"/>`;
}).join('');
function piece(f, [, kind, team, label]) {
  if (kind === 'ball') {
    if (f.ball.body) return `<g transform="scale(${f.scale})"><path d="${f.ball.body}" fill="${f.ball.color}" stroke="${f.ball.outline}" stroke-width=".176"/><path d="${f.ball.seam}" fill="none" stroke="${f.ball.outline}" stroke-width=".13"/></g>`;
    return f.ball.oval
      ? `<ellipse rx="1.15" ry=".74" transform="rotate(-32)" fill="${f.ball.color}" stroke="${f.ball.outline}" stroke-width=".2"/>`
      : `<circle r=".8" fill="${f.ball.color}" stroke="${f.ball.outline}" stroke-width=".18"/>`;
  }
  const r = 1.8 * f.scale * f.grow, out = .22 * f.scale, fill = f.teams[team === 'b' ? 1 : 0], on = ink(fill);
  let wide = 0;
  for (const c of label ?? '') wide += /[WM]/.test(c) ? .9 : /[I1]/.test(c) ? .42 : .68;
  const size = Math.min(1.9 * f.scale * f.grow, 3 * f.scale * f.grow / (wide || 1));
  return `<circle r="${r}" fill="${fill}"/><circle r="${r - out / 2}" fill="none" stroke="${on}" stroke-width="${out}"/>` +
    (label ? `<text y="${size * .36}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${on}" style="font-family:${FONT}">${label}</text>` : '');
}

// host に描く。caption には、いまの配置の名前を書く。
export function createPitch(host, caption, { ja, still }) {
  let now, id, step = 0, timer = 0, playing = !still, seen = false, nodes = {}, svg;
  const wide = () => host.clientWidth > host.clientHeight * 1.05;

  function draw() {
    const { view: v } = now, turn = wide();
    // 横長のときは、右へ攻める向きに回す。背番号は起こしたままにする。
    svg = el('svg', { viewBox: turn ? [-(v.y + v.height), v.x, v.height, v.width].join(' ') : [v.x, v.y, v.width, v.height].join(' '), 'aria-hidden': 'true', focusable: 'false' });
    svg.dataset.turn = turn;
    // 傾けた手前側が、左右にはみ出さない大きさにする（home.css の .pitch svg）。
    if (turn) svg.style.setProperty('--zoom', Math.min(1.16, host.clientWidth / (host.clientHeight * v.height / v.width * 1.13)));
    const rest = el('g', turn ? { transform: 'rotate(90)' } : {}, lines(now)), layer = el('g', {});
    rest.append(layer);
    svg.append(rest);
    nodes = {};
    for (const p of now.steps[step][1]) {
      nodes[p[0]] = el('g', { class: 'piece' }, turn ? `<g transform="rotate(-90)">${piece(now, p)}</g>` : piece(now, p));
      layer.append(nodes[p[0]]);
    }
    if (nodes.ball) layer.append(nodes.ball); // ボールはいつも一番上
    host.parentElement.style.setProperty('--field', now.palette.surround);
    host.replaceChildren(svg);
    place(false);
  }
  function place(move) {
    const [name, spots] = now.steps[step], on = {};
    spots.forEach((p, i) => {
      const n = nodes[p[0]];
      if (!n) return;
      on[p[0]] = true;
      n.style.transitionDelay = move ? `${p[1] === 'ball' ? 260 : i * 47 % 240}ms` : '0ms';
      n.style.transform = `translate(${p[4]}px,${p[5]}px)`;
      n.style.opacity = 1;
    });
    for (const k in nodes) if (!on[k]) nodes[k].style.opacity = 0;
    caption.textContent = name;
  }
  function schedule() {
    clearTimeout(timer);
    if (playing && seen && now && !document.hidden) timer = setTimeout(() => {
      step = (step + 1) % now.steps.length;
      place(true);
      schedule();
    }, 2700);
  }
  new ResizeObserver(() => { if (now && String(wide()) !== svg.dataset.turn) draw(); }).observe(host);
  document.addEventListener('visibilitychange', schedule);

  return {
    async show(next) {
      id = next;
      const data = await field(SPORTS[next], ja);
      if (id !== next) return;
      now = data;
      step = still ? 1 : 0;
      draw();
      schedule();
    },
    get playing() { return playing; },
    play(value) { playing = value; schedule(); },
    visible(value) { seen = value; schedule(); },
  };
}
