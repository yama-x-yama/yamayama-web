// 画面表示:お金、足音の輪、見られ具合、間取り図、風呂敷、道具、手ほどきの案内、結果
import * as THREE from 'three';
import { rankOf } from './loot.js';
import { drawCard } from './card.js';
import { duelUrl, banzuke, totals, seat } from './record.js';
import { LEVELS } from './level.js';
import { DOGU, savings, owned, buy } from './dogu.js';
import { myName, setName, trim, board, submit, runOf, forget } from './rank.js';

const $ = (id) => document.getElementById(id);
export const SHARE_URL = 'https://yamaxyama.com/ojamashimasu/';
const fmt = (n) => n.toLocaleString('ja-JP');
const mmss = (t) => `${Math.floor(t / 60)}分${String(Math.floor(t % 60)).padStart(2, '0')}秒`;
// 番付に出る名前用の書体は、名前を出すときに初めて読む
const nameFonts = () => { if ($('namecss')) return; const l = el('link'); l.id = 'namecss'; l.rel = 'stylesheet'; l.href = './fonts/names.css'; document.head.append(l); };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export const TIME = { day: '昼 14:00', evening: '夕方 18:30', night: '深夜 2:00' };
const SURF = { wood: '板の間', tatami: '畳', carpet: 'じゅうたん', tile: 'タイル', stone: 'かたい地面', stairs: '階段', gravel: '砂利！', grass: '土と草', road: '道路', furniture: '家具の上', wall: '塀の上' };

const P = new THREE.Vector3();

export class UI {
  constructor() {
    this.ring = $('ring'); this.map = $('map');
    this.subT = 0; this.cache = {}; this.hintT = 0;
  }

  set(id, text) { if (this.cache[id] !== text) { this.cache[id] = text; $(id).textContent = text; } }

  toast(text, kind = '') {
    const box = $('toasts'), e = el('div', 'toast ' + kind, text);
    for (const o of box.children) if (o.textContent === text) o.remove();
    box.appendChild(e);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => e.remove(), kind === 'big' || kind === 'warn' ? 3600 : kind === 'noise' ? 1500 : 2400);
  }

  wipe() { $('toasts').textContent = ''; }
  subtitle(text, dur = 2.6) { $('subtitle').textContent = text; $('subtitle').style.opacity = 1; this.subT = dur; }
  flash(on) { $('flash').classList.toggle('on', on); }
  clear() { $('toasts').textContent = ''; $('subtitle').textContent = ''; this.flash(false); this.cache = {}; this.hintT = 0; $('hint').classList.remove('faded'); document.querySelectorAll('#hud [data-clear]').forEach((e) => { e.textContent = ''; }); }

  update(g, dt) {
    const p = g.player;
    this.subT -= dt;
    if (this.subT <= 0) $('subtitle').style.opacity = 0;
    if (this.hintT < 50) { this.hintT += dt; if (this.hintT >= 50) $('hint').classList.add('faded'); }
    this.set('money', fmt(g.loot)); $('money').classList.toggle('has', g.loot > 0);
    const w = g.bagWeight(), full = w / g.bagMax;
    this.set('weight', `風呂敷 ${w.toFixed(1)} / ${g.bagMax}kg`);
    $('kgbar').style.width = `${Math.min(1, full) * 100}%`; $('kgbar').style.background = full > 0.83 ? 'var(--shu)' : full > 0.5 ? 'var(--akari)' : 'var(--kami)';
    const goal = g.goal, left = goal ? goal.y - g.loot : 0;
    this.set('goal', !goal ? '' : left > 0 ? `${goal.duel ? '挑戦状' : '自己最高'} ${fmt(goal.y)}円まで あと${fmt(left)}円` : goal.duel ? '挑戦状の金額を超えた。無事に帰れ！' : '自己最高を超えた。無事に帰れ！');
    const tk = g.tasks.map((t) => t.id + (t.done ? 1 : t.gone ? 2 : 0)).join(); if (this.cache.tasks !== tk) { this.cache.tasks = tk; this.taskList($('tasks'), g.tasks); }
    const mm = g.memo.map((m) => m.text).join('\n'); if (this.cache.memo !== mm) { this.cache.memo = mm; $('memo').hidden = !mm; $('memo').replaceChildren(...g.memo.map((m) => el('div', '', m.text))); $('hud').style.setProperty('--memo', `${mm ? $('memo').offsetHeight + 8 : 0}px`); }
    document.body.classList.toggle('driving', !!p.driving);
    this.set('where', `${g.info.surname}さん家　${TIME[g.tod]}`);
    this.set('clock', mmss(g.time));
    this.set('pose', p.hidden ? '隠れている' : p.driving ? '運転中' : p.riding ? '自転車' : p.box ? '段ボール' : p.climbing ? 'よじ登り中' : p.air ? '空中' : p.crouch ? 'しのび足' : p.run ? '走っている' : '歩き');
    this.set('foot', `${SURF[p.surface] || '道路'}${p.shoes ? '' : '、靴なし'}${g.masking() < 0.99 ? '、音がまぎれている' : ''}`);
    $('boxview').hidden = !p.box || !!p.hidden;
    $('noise').style.width = `${Math.min(100, g.noiseLevel * 11)}%`;
    $('noise').style.background = g.noiseLevel > 5.5 ? 'var(--shu)' : g.noiseLevel > 2.8 ? 'var(--akari)' : 'var(--kami)';

    const t = g.target;
    $('prompt').style.display = t ? 'block' : 'none';
    if (t) { this.set('plabel', t.label); this.set('psub', t.sub || ''); }
    this.set('b-act', t?.short || '調べる'); $('b-act').classList.toggle('ready', !!t);
    $('b-throw').hidden = !p.held && !(p.stones > 0) || !!p.hidden; this.set('b-throw', p.held ? '投げる' : `小石 ${p.stones}`);
    // 手をかけて上がれる所の前では「のぼる」と出す
    if ((this.leapT = (this.leapT || 0) - dt) <= 0) { this.leapT = 0.16; const free = !p.riding && !p.driving && !p.hidden && !p.climbing && !p.air && !p.box && !g.over && !(p.held?.mass > 6), l = free ? g.ledge() : null; this.leap = !l ? '' : l.c.fence ? 'こえる' : 'のぼる'; }
    this.set('b-jump', this.leap || 'とぶ'); $('b-jump').classList.toggle('ready', !!this.leap); $('leap').hidden = !this.leap; if (this.leap) this.set('leapword', this.leap);
    this.guide(g);
    $('alarm').hidden = !(g.alarm > 0) || !!g.over; if (g.alarm > 0) { this.set('alarmt', mmss(Math.ceil(g.alarm))); $('alarm').classList.toggle('near', g.alarm < 28); }
    const a = g.act;
    let prog = 0;
    if (a) prog = a.t.type === 'door' ? (a.to ? a.t.door.open : 1 - a.t.door.open) : a.time / a.t.hold;
    $('progress').style.display = a ? 'block' : 'none';
    $('progress').style.setProperty('--p', `${Math.min(1, prog) * 360}deg`);

    $('hidden').style.display = p.hidden ? 'block' : 'none';
    if (p.hidden) {
      $('breath').style.width = `${p.breath * 100}%`; $('breath').classList.toggle('low', p.breath < 0.35);
      this.set('hname', `${p.hidden.name}に隠れている`);
      this.set('hmsg', g.nearHide ? 'すぐ近くにいる。息を止めろ' : '足音が遠のくのを待とう');
    }
    const seen = Math.min(1, Math.max(0, ...g.residents.map((r) => r.seen), g.passer.seen, g.visitor?.seen || 0));
    $('seen').style.display = seen > 0.03 && !g.over && !g.busted ? 'block' : 'none'; $('seen').style.setProperty('--open', seen);
    this.set('seenword', seen > 0.6 ? '見つかる！' : '見られている');
    $('targetdot').classList.toggle('active', !!t);
    this.drawRing(g);
    this.drawMap(g);
  }

  // 音のした方向。はけ目のような弧で、遠いほど細く
  drawRing(g) {
    const c = this.ring, dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.min(window.innerWidth, window.innerHeight) * 0.7;
    if (c.width !== Math.round(size * dpr)) { c.width = c.height = Math.round(size * dpr); c.style.width = c.style.height = `${size}px`; }
    const x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    const mid = c.width / 2, R = mid * 0.82, p = g.player;
    const alarm = '255,112,84', lamp = '255,200,69', plain = '251,250,245', calm = '190,214,196';
    const col = { step: plain, paw: calm, dog: alarm, door: lamp, car: lamp, chime: lamp, ring: lamp, stone: calm, crash: lamp, snore: calm, voice: lamp, tv: calm };
    const names = { step: '足音', paw: 'ねこ？', dog: '犬', door: '戸', car: '車', chime: '呼び鈴', ring: '鳴る音', stone: '小石', crash: '物音', snore: '寝息', voice: '声', tv: '生活音' };
    const used = [];
    for (const m of g.markers) {
      const dx = m.x - p.x, dz = m.z - p.z;
      const rel = Math.atan2(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw), -dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw));
      const a = -Math.PI / 2 + rel, alpha = Math.min(1, m.t) * Math.min(1, 0.4 + m.str), span = 0.12 + m.str * 0.22, wide = (2.5 + m.str * 11) * dpr;
      // 真ん中が太く、両端が細い三日月
      x.beginPath(); x.arc(mid, mid, R + wide / 2, a - span, a + span); x.arc(mid + Math.cos(a) * wide * 0.5, mid + Math.sin(a) * wide * 0.5, R - wide, a + span, a - span, true); x.closePath();
      x.fillStyle = `rgba(${col[m.type]},${alpha})`; x.shadowColor = `rgba(0,0,0,${0.7 * alpha})`; x.shadowBlur = 5 * dpr; x.fill();
      const label = names[m.type] + (m.df > 0 ? '（上）' : m.df < 0 ? '（下）' : '');
      // 近い向きの文字は重ねず、内側へずらす(同じ文字は1つだけ)
      const near = used.filter((u) => Math.abs(Math.atan2(Math.sin(u.a - a), Math.cos(u.a - a))) < 0.34);
      if (near.some((u) => u.label === label)) continue;
      const q = R - (23 + 18 * near.length) * dpr; used.push({ a, label });
      x.font = `700 ${13 * dpr}px Zen, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(label, mid + Math.cos(a) * q, mid + Math.sin(a) * q); x.shadowBlur = 0;
    }
  }

  // 不動産のチラシのような間取り図。入った部屋だけ色と名前が付く
  drawMap(g) {
    const c = this.map, x = c.getContext('2d'), p = g.player, fl = p.y > 2.3 ? 1 : 0, R = g.info.rooms, INK = '#17201b';
    const bx0 = Math.min(...R.map((r) => r.x0)), bx1 = Math.max(...R.map((r) => r.x1)), bz0 = Math.min(...R.map((r) => r.z0)), bz1 = Math.max(...R.map((r) => r.z1));
    const s = Math.min((c.width - 34) / (bx1 - bx0), (c.height - 56) / (bz1 - bz0)), ox = (c.width - (bx1 - bx0) * s) / 2, oz = 36;
    const X = (v) => ox + (v - bx0) * s, Z = (v) => oz + (v - bz0) * s;
    x.clearRect(0, 0, c.width, c.height); x.globalAlpha = 0.93;
    x.fillStyle = '#fbfaf5'; x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1;
    const rooms = R.filter((r) => r.floor === fl), tone = (r) => (/和室|仏間|座敷|床の間|茶の間/.test(r.name) ? '#cfdcae' : /風呂|浴|洗面|脱衣|トイレ|WC/.test(r.name) ? '#bfdcd8' : /玄関|土間/.test(r.name) ? '#d5d2ca' : /ベランダ|縁側/.test(r.name) ? '#e2e8dd' : '#eed3a4');
    x.lineWidth = 6; x.strokeStyle = INK; x.lineJoin = 'miter';
    for (const r of rooms) { x.fillStyle = g.mapped || g.visited.has(r) ? tone(r) : '#f0eee7'; x.fillRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * s, (r.z1 - r.z0) * s); }
    for (const r of rooms) x.strokeRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * s, (r.z1 - r.z0) * s);
    // 戸の所は壁を抜く
    for (const d of g.world.doors) {
      if ((d.y0 > 2.3 ? 1 : 0) !== fl) continue; const ax = d.axis === 'x', a = d.c - d.w / 2, px = ax ? X(a) : X(d.pos.x), pz = ax ? Z(d.pos.z) : Z(a), l = d.w * s;
      x.fillStyle = '#fbfaf5'; if (ax) x.fillRect(px + 2, pz - 5, l - 4, 10); else x.fillRect(px - 5, pz + 2, 10, l - 4);
      x.fillStyle = INK; const o = d.open > 0.5 ? l * 0.55 : 0; if (ax) x.fillRect(px + 2, pz - 1.5, l - 4 - o, 3); else x.fillRect(px - 1.5, pz + 2, 3, l - 4 - o);
    }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INK;
    for (const r of rooms) {
      if (!g.mapped && !g.visited.has(r)) continue;
      const w = (r.x1 - r.x0) * s, h = (r.z1 - r.z0) * s, mx = X((r.x0 + r.x1) / 2), mz = Z((r.z0 + r.z1) / 2), jo = Math.round((r.x1 - r.x0) * (r.z1 - r.z0) / 1.62), size = 19, name = r.name.length * size > w - 6 ? r.name.slice(0, Math.max(2, Math.floor((w - 4) / size))) : r.name;
      const two = h > 52 && w > 52 && jo >= 4; x.font = `700 ${size}px Zen, sans-serif`; x.fillText(name, mx, mz - (two ? 10 : 0)); if (two) { x.font = '500 16px Zen, sans-serif'; x.fillText(`${jo}帖`, mx, mz + 11); }
    }
    if (g.shoes && (g.shoes.y > 2.3 ? 1 : 0) === fl) { x.fillStyle = '#1f6148'; x.font = '700 18px Zen, sans-serif'; x.fillText('靴', X(g.shoes.x), Z(g.shoes.z)); }
    x.save();
    x.translate(Math.max(11, Math.min(c.width - 11, X(p.x))), Math.max(11, Math.min(c.height - 11, Z(p.z))));
    x.rotate(-p.yaw); x.fillStyle = '#d63a26'; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -14); x.lineTo(10, 11); x.lineTo(0, 6); x.lineTo(-10, 11); x.closePath(); x.stroke(); x.fill(); x.restore();
    x.fillStyle = INK; x.textAlign = 'left'; x.font = '19px Dela, sans-serif'; x.fillText(g.info.floors > 1 ? (fl ? '2階' : '1階') : g.info.layoutName.slice(0, 9), 11, 18);
  }

  taskList(box, tasks, long) { box.replaceChildren(...tasks.map((t) => el('div', t.done ? 'done' : t.gone ? 'gone' : '', `${t.text}${long ? `（+${fmt(t.bonus)}円）` : ''}`))); }

  // ---------- 番付 ----------
  // 番付は2枚:みんなの最高額と、この端末の記録
  showBanzuke(enter, tab = 'all') {
    $('banzuke').hidden = false; $('banzuke').scrollTop = 0; this.enter = enter; this.tab = tab;
    for (const b of $('bztabs').children) b.onclick = () => { this.tab = b.dataset.tab; this.drawBanzuke(); };
    $('bzrename').onclick = () => this.askName(() => this.drawBanzuke()); this.drawBanzuke();
  }
  async drawBanzuke() {
    const tab = this.tab, turn = this.bzTurn = (this.bzTurn || 0) + 1, say = (t) => { $('bzempty').textContent = t; $('bzempty').hidden = !t; };
    for (const b of $('bztabs').children) b.setAttribute('aria-selected', String(b.dataset.tab === tab)); $('bzwho').firstElementChild.textContent = myName() || 'まだない'; $('bzrename').textContent = myName() ? '変える' : '決める'; $('bzwho').hidden = tab === 'mine'; $('bzme').hidden = true; $('bzsum').textContent = '';
    if (tab === 'mine') {
      const list = banzuke(), t = totals(), when = (h) => TIME[h.tod]?.split(' ')[0] || ''; $('bzsum').textContent = t.tries ? `入った家 ${t.houses}軒、挑戦 ${t.tries}回、捕まった ${t.caught}回` : ''; $('bznote').textContent = 'この端末にだけ残る記録です。家を選ぶと、同じ家にもう一度入れます。';
      this.rows(list.map((h) => ({ name: h.name, y: h.best, foot: when(h), sub: `${h.kind}　${when(h)}`, wide: `${h.name}さん家`, go: () => this.enter(h.seed) }))); say(list.length ? '' : 'まだ白紙です。どこかの家から無事に帰ると、その家の最高額がここに載ります。'); return;
    }
    $('bznote').textContent = 'ひとり1行、いちばん高い1回の金額です。行を選ぶと、その人が入った家に自分も入れます。';
    this.rows([]); say('番付を取り寄せています……'); let d; try { d = await board(); } catch { if (turn === this.bzTurn) say('番付につながりません。少し待って、もう一度開いてください。この端末の記録は「この端末」で見られます。'); return; }
    if (turn !== this.bzTurn) return; const q = d.all; $('bzsum').textContent = q.n ? `${fmt(q.n)}人` : '';
    this.rows(q.rows.map((r) => ({ name: r.name, y: r.y, foot: mmss(r.t), sub: mmss(r.t), wide: r.name, me: r.me, go: () => this.enter(parseInt(r.ie, 36)) })));
    say(q.rows.length ? '' : 'まだ白紙です。最初に名前をのせるのは、だれ？');
    if (q.me) { $('bzme').hidden = false; $('bzme').textContent = `あなたは${fmt(q.me.rank)}位（${fmt(q.me.y)}円）`; }
  }
  // 上位5人は縦書きで大きく、あとは一覧で
  rows(list) {
    const man = (n) => (n >= 1000000 ? `${Math.floor(n / 10000)}万円` : n >= 100000 ? `${(Math.floor(n / 1000) / 10).toFixed(1)}万円` : `${fmt(n)}円`); $('sanyaku').hidden = !list.length;
    nameFonts(); const make = (h, label) => { const b = el(h.go ? 'button' : 'div', h.me ? 'me' : ''); if (h.go) { b.onclick = h.go; b.setAttribute('aria-label', label); } return b; };
    $('sanyaku').replaceChildren(...list.slice(0, 5).map((h, i) => { const b = make(h, `${seat(i)} ${h.wide} ${fmt(h.y)}円`), n = el('b', '', h.name), len = [...h.name].length; if (len > 4) n.style.setProperty('--n', len); if (len > 4) n.className = 'long'; b.append(el('small', '', seat(i).replace('筆頭', '')), n, el('em', '', man(h.y)), el('span', '', h.foot)); return b; }));
    $('hira').replaceChildren(...list.slice(5).map((h, i) => { const b = make(h, `${seat(i + 5)} ${h.wide} ${fmt(h.y)}円`), n = el('span', '', h.wide); n.append(el('span', '', h.sub)); b.append(el('small', '', seat(i + 5)), n, el('em', '', `${fmt(h.y)}円`)); return b; }));
  }

  // ---------- ニックネーム ----------
  askName(after) {
    const box = $('namebox'), input = $('nameinput'), close = () => { box.hidden = true; }; box.hidden = false; input.value = myName(); $('namemsg').textContent = ''; $('nameforget').hidden = !myName(); $('nameforget').textContent = '自分の記録を番付から消す'; if (!matchMedia('(pointer: coarse)').matches) input.focus();
    $('nameform').onsubmit = async (e) => { e.preventDefault(); if (!trim(input.value)) { $('namemsg').textContent = '1文字以上、入れてください'; return; } $('nameok').disabled = true; await setName(input.value); $('nameok').disabled = false; close(); after?.(); };
    $('nameclose').onclick = close; $('nameforget').onclick = async () => { const b = $('nameforget'); if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '本当に消す（元に戻せません）'; return; } b.dataset.sure = ''; try { await forget(); close(); after?.(); } catch { $('namemsg').textContent = '番付につながりません。少し待って、もう一度押してください'; } }; $('nameforget').dataset.sure = '';
  }
  // 結果の画面:名前があれば自動でのせて、順位を出す。なければ、その場で名前を決められる
  async showRank(r) {
    const box = $('rank'); box.textContent = ''; box.hidden = !(r.ok && r.total > 0); if (box.hidden) return; if (r.level === 'easy') { box.append(el('p', '', '「やさしい」の記録は、この端末の番付にだけ残ります。')); return; } const turn = this.rankTurn = (this.rankTurn || 0) + 1;
    if (!myName()) { const p = el('p', '', '泥棒名を決めると、みんなの番付にのせられます。'), b = el('button', 'btn main', '名前を決めてのせる'); b.onclick = () => this.askName(() => { if (this.result === r && myName()) this.showRank(r); }); box.append(p, b); return; }
    box.append(el('p', '', '番付にのせています……')); let d; try { d = await submit(runOf(r)); } catch { if (turn === this.rankTurn) box.replaceChildren(el('p', '', '番付につながりませんでした。記録は取ってあり、次に帰ったときにいっしょに送ります。')); return; }
    if (turn !== this.rankTurn || this.result !== r) return; const row = (label, q) => { const e = el('div'); e.append(el('span', '', label), el('b', '', q.me ? `${fmt(q.me.rank)}位` : '圏外'), el('span', '', `${fmt(q.n)}人中`)); return e; }, more = el('button', 'btn moji', '番付を見る'); more.onclick = () => this.showBanzuke(this.enterHouse);
    box.replaceChildren(el('h3', '', `${myName()}の順位`), row('全体', d.all), more);
  }

  // 小さく見せる絵は、まわりの余白を切り落とす
  crop(src) { const c = document.createElement('canvas'), h = src.height * 0.88, w = Math.min(src.width, h * 8 / 7); c.width = 160; c.height = 140; c.getContext('2d').drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, 160, 140); return c.toDataURL('image/jpeg', 0.9); }

  // ---------- 風呂敷 ----------
  // 金庫の番号を押す画面。ゲームは止まらない
  pad(g) {
    const P = g.pad, box = $('safepad'); box.hidden = !P; document.body.classList.toggle('padding', !!P); if (!P) return;
    const s = P.digits.padEnd(4, '・'); $('safenum').textContent = s.split('').join(' '); $('safenum').classList.toggle('bad', P.bad !== undefined && g.time - P.bad < 0.6 && !P.digits); const m = g.safeMask(); $('safememo').textContent = /\d/.test(m) ? `メモ：${m}` : '手がかりは、まだない';
  }

  showBag(g, drop) {
    const list = $('baglist'), w = g.bagWeight(), full = w / g.bagMax, slow = full > 0.83 ? 'かなり遅い' : full > 0.5 ? '足が遅くなっている' : '重いほど足が遅くなる', from = $('bagscroll').scrollTop;
    $('bagsum').textContent = `${fmt(g.loot)}円`; $('bagkg').firstElementChild.replaceChildren(el('b', '', `${w.toFixed(1)} / ${g.bagMax}kg`), el('span', '', slow)); $('baggauge').firstElementChild.style.cssText = `width:${Math.min(1, full) * 100}%;background:${full > 0.83 ? 'var(--shu)' : full > 0.5 ? '#d99a12' : 'var(--kusa)'}`;
    $('bagtasks').replaceChildren(el('h3', '', 'お題'), ...g.tasks.map((t) => { const e = el('div', t.done ? 'done' : t.gone ? 'gone' : ''); e.append(el('span', '', t.text), el('b', '', `+${fmt(t.bonus)}円`)); return e; })); $('bagtasks').hidden = !g.tasks.length;
    if (!g.bag.length) { const p = el('p', '', 'まだ空っぽ。家の中で気になる物を探そう'); p.id = 'bagempty'; list.replaceChildren(p); return; }
    // 新しく盗った物が上
    list.replaceChildren(...g.bag.map((it, i) => {
      const row = el('div', 'loot'), img = el('img'), t = el('div', '', it.name), b = el('button', '', '置く'), p = el('p');
      img.alt = ''; img.src = this.crop(g.thumb(it.shape)); p.append(el('b', '', `${fmt(it.value)}円`), el('span', '', it.weight ? `${it.weight}kg` : '軽い')); t.append(p);
      b.setAttribute('aria-label', `${it.name}をここに置く`); b.onclick = () => drop(i); row.append(img, t, b); return row;
    }).reverse()); $('bagscroll').scrollTop = from;
  }

  // ---------- 道具 ----------
  // draw(形の名前) は、物の絵を返す(まだ描けないときは null)
  showDogu(draw) {
    const have = owned(), yen = savings(), box = $('dogulist'), from = $('doguscroll').scrollTop; $('dogu').hidden = false; $('doguyen').textContent = `${fmt(yen)}円`;
    box.replaceChildren(...DOGU.map((d) => {
      const got = have.includes(d.id), short = d.yen - yen, row = el('div', got ? 'loot got' : 'loot'), img = el('img'), t = el('div', '', d.name), p = el('p'), pic = draw(d.id === 'omamori' ? 'omamori' : `d_${d.id}`);
      img.alt = ''; if (pic) img.src = this.crop(pic); t.append(el('small', '', d.text)); p.append(el('b', '', `${fmt(d.yen)}円`)); if (!got && short > 0) p.append(el('span', '', `あと${fmt(short)}円`)); t.append(p);
      if (got) { row.append(img, t, el('i', '', '持っている')); return row; }
      const b = el('button', '', '買う'); b.disabled = short > 0; b.setAttribute('aria-label', `${d.name}を${fmt(d.yen)}円で買う`); b.onclick = () => { if (buy(d.id)) this.showDogu(draw); }; row.append(img, t, b); return row;
    })); $('doguscroll').scrollTop = from;
  }

  // ---------- 手ほどき ----------
  // いまやることと、行き先の印。画面の外にあるときは、ふちに寄せて矢印を向ける
  guide(g) {
    const L = g.lesson, on = !!L && !g.over; $('lesson').hidden = !on; $('mark').hidden = !on || !L.at; if (!on) return; this.set('lessontext', L.text || ''); this.set('lessonstep', `${L.n + 1} / ${L.of}`); if (!L.at) return;
    const c = g.camera, v = $('view'), W = v.clientWidth, H = v.clientHeight, h = $('hud').offsetHeight; c.updateMatrixWorld(); P.set(L.at.x, L.at.y, L.at.z); const far = Math.hypot(L.at.x - g.player.x, L.at.z - g.player.z); P.applyMatrix4(c.matrixWorldInverse); const back = P.z > -0.05; P.applyMatrix4(c.projectionMatrix);
    let x = (P.x + 1) / 2 * W, y = (1 - P.y) / 2 * H; if (back) { x = W - x; y = h * 0.62; if (Math.abs(x - W / 2) < W * 0.4) x = x < W / 2 ? -1 : W + 1; }
    const X = Math.max(34, Math.min(W - 34, x)), Y = Math.max(h * 0.3, Math.min(h * 0.66, y)), off = Math.abs(x - X) > 1, m = $('mark'); m.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; m.dataset.to = off ? (x < X ? 'left' : 'right') : 'down'; this.set('markfar', `${Math.max(1, Math.round(far))}m`);
  }

  // ---------- 結果 ----------
  // 投稿文。Xの数え方(全角2、URL23)で280に収まるよう、大事でない行から落とす
  shareText(r) {
    const title = r.deeds[0];
    const lines = [
      ['【ゲーム：おじゃまします】', 0],
      [r.fled ? `${r.surname}さん家（${r.layoutName}）で見つかって通報されたけど、${fmt(r.total)}円分かかえて逃げ切った！` : r.ok ? `${r.surname}さん家（${r.layoutName}）から ${fmt(r.total)}円分いただいて脱出成功！` : `${r.surname}さん家（${r.layoutName}）で ${fmt(r.total)}円分かかえたまま捕まりました🚨`, 0],
      [`侵入：${r.entry || '入れず'}／${r.tod}／${mmss(r.time)}／怪しまれた回数 ${r.suspicious}${r.level !== 'normal' ? `／${LEVELS[r.level].name}` : ''}`, 2],
      [r.best && r.best.value ? `一番の収穫：${r.best.name}` : '', 4],
      [`称号「${r.ok ? rankOf(r.total) : '現行犯'}」${title ? `「${title.title}」` : ''}`, 0],
      [title ? `やったこと：${title.text}` : '', 3],
      [r.onCam ? 'インターホンのカメラに映っていた模様' : '', 5],
      ['↓同じ家に挑戦できます', 1],
      [`#おじゃましますゲーム${r.mode === 'daily' ? ` #今日の家${r.dayKey.slice(5).replace('-', '')}` : ''}`, 0],
    ].filter((q) => q[0]);
    const join = (l) => l.map((q) => q[0]).join('\n'), len = (t) => [...t].reduce((n, ch) => n + (ch.codePointAt(0) < 0x1100 ? 1 : 2), 0) + 24;
    while (len(join(lines)) > 276) { const drop = lines.reduce((m, q) => (q[1] > m[1] ? q : m)); if (!drop[1]) break; lines.splice(lines.indexOf(drop), 1); }
    return join(lines);
  }


  showResult(r, photo, thumb) {
    document.exitPointerLock?.();
    this.result = r; const n = r.items.length;
    $('result').hidden = false; $('result').scrollTop = 0; $('boxview').hidden = true; $('hud').hidden = true; $('textbox').hidden = true;
    $('rtitle').textContent = r.fled ? '逃げ切った！' : r.ok ? 'おじゃましました' : '捕まりました';
    $('rreason').textContent = r.fled ? `警察が来る${r.left}秒前に逃げ切った。${n ? `${n}点を持ち帰ったが、通報されたのでお題の上乗せはなし` : '盗った物はなし'}` : r.ok ? `脱出成功。${n ? `${n}点を持ち帰った${!r.traces.length ? '（痕跡ゼロのボーナスつき）' : ''}` : '何も盗らずに帰った'}` : r.reason;
    const amount = $('ramount'); amount.className = r.ok ? 'ok' : 'ng'; amount.hidden = !r.ok && !r.total; this.count(amount, r.total, r.ok ? '円' : '円は没収');
    $('rsave').hidden = !(r.ok && r.total > 0); $('rsaveyen').textContent = `${fmt(savings())}円`;
    this.showRecord(r); this.showRank(r);
    $('deeds').textContent = '';
    const row = (head, text) => { const e = el('div'); e.append(el('b', '', head), text || ''); $('deeds').append(e); };
    if (r.ok) row(`「${rankOf(r.total)}」`, '今回の称号');
    for (const d of r.deeds.slice(0, 5)) row(`「${d.title}」`, d.text);
    if (r.ok && r.traces.length) row('残した痕跡', r.traces.join('、'));
    if (r.onCam) row('インターホンのカメラに映っていた');
    $('deeds').hidden = !$('deeds').children.length;
    $('cardimg').src = drawCard(r, photo, thumb).toDataURL('image/png');
    const text = this.shareText(r), link = duelUrl(SHARE_URL, r.seed, r.ok ? r.total : 0, r.level);
    $('sharetext').value = `${text}\n${link}`;
    $('tweet').href = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`;
    $('share').hidden = !this.canShare();
  }

  // この家の記録(上位3つと今回)
  showRecord(r) {
    const box = $('record'), q = r.record; box.textContent = ''; box.hidden = !q || (q.runs.length < 2 && !r.duel); if (box.hidden) return;
    const h = el('h3', '', `${r.surname}さん家での自分の記録`); h.append(el('span', '', '')); box.append(h);
    q.runs.forEach((n, i) => { if (i > 2 && !n.now) return; const e = el('div', n.now ? 'now' : ''); e.append(el('span', '', `${i + 1}位`), el('b', '', `${fmt(n.y)}円`), el('span', '', n.now ? `今回 ${mmss(n.t)}` : `${new Date(n.d).getMonth() + 1}/${new Date(n.d).getDate()} ${mmss(n.t)}`)); box.append(e); });
    if (r.duel?.y) box.append(el('p', '', !r.ok ? `挑戦状 ${fmt(r.duel.y)}円：失敗` : r.total > r.duel.y ? `挑戦状 ${fmt(r.duel.y)}円に勝った！` : `挑戦状 ${fmt(r.duel.y)}円まで、あと${fmt(r.duel.y - r.total)}円`));
    const win = r.ok && r.duel?.y && r.total > r.duel.y; if (win || q.best) box.append(el('i', '', win ? '挑戦に勝利' : '自己最高'));
  }

  // 金額を数え上げる
  count(e, to, unit) {
    const t0 = performance.now(), still = matchMedia('(prefers-reduced-motion:reduce)').matches; e.textContent = `${fmt(to)}${unit}`;
    if (still || to < 100) return;
    const tick = () => { const k = Math.min(1, (performance.now() - t0) / 900), v = 1 - (1 - k) ** 3; e.textContent = `${fmt(k < 1 ? Math.round(to * v / 100) * 100 : to)}${unit}`; if (k < 1 && this.result && !$('result').hidden) requestAnimationFrame(tick); else e.textContent = `${fmt(to)}${unit}`; };
    requestAnimationFrame(tick);
  }

  save() { const a = document.createElement('a'); a.href = $('cardimg').src; a.download = 'ojamashimasu.png'; a.click(); }

  // 画像つきで共有できる端末か(スマホの共有メニュー)
  file() {
    const bin = atob($('cardimg').src.split(',')[1]), u8 = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    return new File([u8], 'ojamashimasu.png', { type: 'image/png' });
  }
  canShare() { try { return !!navigator.canShare?.({ files: [this.file()] }); } catch { return false; } }
  async share() { try { await navigator.share({ files: [this.file()], text: $('sharetext').value }); } catch { /* 閉じただけ */ } }
}
