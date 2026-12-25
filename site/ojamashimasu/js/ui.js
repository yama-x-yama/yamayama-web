// 画面表示:お金、足音の輪、見られ具合、間取り図、風呂敷、結果
import { rankOf } from './loot.js';
import { drawCard } from './card.js';
import { duelUrl, banzuke, totals, seat } from './record.js';
import { today, TOWN, townSeed, placeName } from './town.js';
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

  subtitle(text, dur = 2.6) { $('subtitle').textContent = text; $('subtitle').style.opacity = 1; this.subT = dur; }
  flash(on) { $('flash').classList.toggle('on', on); }
  clear() { $('toasts').textContent = ''; $('subtitle').textContent = ''; this.flash(false); this.cache = {}; this.hintT = 0; $('hint').classList.remove('faded'); document.querySelectorAll('#hud [data-clear]').forEach((e) => { e.textContent = ''; }); }

  update(g, dt) {
    const p = g.player;
    this.subT -= dt;
    if (this.subT <= 0) $('subtitle').style.opacity = 0;
    if (this.hintT < 50) { this.hintT += dt; if (this.hintT >= 50) $('hint').classList.add('faded'); }
    this.set('money', fmt(g.loot)); $('money').classList.toggle('has', g.loot > 0);
    const w = g.bagWeight();
    this.set('weight', `風呂敷 ${w.toFixed(1)} / 12kg`);
    $('kgbar').style.width = `${Math.min(1, w / 12) * 100}%`; $('kgbar').style.background = w > 10 ? 'var(--shu)' : w > 6 ? 'var(--akari)' : 'var(--kami)';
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
    $('seen').style.display = seen > 0.03 && !g.over ? 'block' : 'none'; $('seen').style.setProperty('--open', seen);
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
    for (const r of rooms) { x.fillStyle = g.visited.has(r) ? tone(r) : '#f0eee7'; x.fillRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * s, (r.z1 - r.z0) * s); }
    for (const r of rooms) x.strokeRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * s, (r.z1 - r.z0) * s);
    // 戸の所は壁を抜く
    for (const d of g.world.doors) {
      if ((d.y0 > 2.3 ? 1 : 0) !== fl) continue; const ax = d.axis === 'x', a = d.c - d.w / 2, px = ax ? X(a) : X(d.pos.x), pz = ax ? Z(d.pos.z) : Z(a), l = d.w * s;
      x.fillStyle = '#fbfaf5'; if (ax) x.fillRect(px + 2, pz - 5, l - 4, 10); else x.fillRect(px - 5, pz + 2, 10, l - 4);
      x.fillStyle = INK; const o = d.open > 0.5 ? l * 0.55 : 0; if (ax) x.fillRect(px + 2, pz - 1.5, l - 4 - o, 3); else x.fillRect(px - 1.5, pz + 2, 3, l - 4 - o);
    }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INK;
    for (const r of rooms) {
      if (!g.visited.has(r)) continue;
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
  // 番付は3枚:みんなの最高額、家ごと、この端末の記録
  showBanzuke(enter, tab = 'all', seed) {
    $('banzuke').hidden = false; $('banzuke').scrollTop = 0; this.enter = enter; this.bz = { tab, seed: seed ?? today() };
    const pick = $('hpick'), rec = new Map(banzuke().map((h) => [h.seed, h.name])), list = [today(), ...Array.from({ length: TOWN }, (_, i) => townSeed(i + 1))]; if (!list.includes(this.bz.seed)) list.unshift(this.bz.seed);
    pick.replaceChildren(...list.map((s) => { const o = el('option', '', placeName(s) + (rec.has(s) ? `（${rec.get(s)}さん家）` : '')); o.value = s; return o; }));
    for (const b of $('bztabs').children) b.onclick = () => { this.bz.tab = b.dataset.tab; this.drawBanzuke(); };
    pick.onchange = () => { this.bz.seed = Number(pick.value); this.drawBanzuke(); }; const step = (d) => () => { pick.selectedIndex = (pick.selectedIndex + d + pick.length) % pick.length; pick.onchange(); }; $('hprev').onclick = step(-1); $('hnext').onclick = step(1); $('henter').onclick = () => enter(this.bz.seed);
    $('bzrename').onclick = () => this.askName(() => this.drawBanzuke()); this.drawBanzuke();
  }
  async drawBanzuke() {
    const { tab, seed } = this.bz, turn = this.bzTurn = (this.bzTurn || 0) + 1, say = (t) => { $('bzempty').textContent = t; $('bzempty').hidden = !t; };
    for (const b of $('bztabs').children) b.setAttribute('aria-selected', String(b.dataset.tab === tab)); $('bzhouse').hidden = tab !== 'house'; $('hpick').value = seed; $('bzwho').firstElementChild.textContent = myName() || 'まだない'; $('bzrename').textContent = myName() ? '変える' : '決める'; $('bzwho').hidden = tab === 'mine'; $('bzme').hidden = true; $('bzsum').textContent = '';
    if (tab === 'mine') {
      const list = banzuke(), t = totals(); $('bzsum').textContent = t.tries ? `入った家 ${t.houses}軒、挑戦 ${t.tries}回、通報 ${t.caught}回` : ''; $('bznote').textContent = 'この端末にだけ残る記録です。家を選ぶと、同じ家にもう一度入れます。';
      this.rows(list.map((h) => ({ name: h.name, y: h.best, foot: placeName(h.seed), sub: `${placeName(h.seed)}　${h.kind}`, wide: `${h.name}さん家`, go: () => this.enter(h.seed) }))); say(list.length ? '' : 'まだ白紙です。どこかの家から無事に帰ると、その家の最高額がここに載ります。'); return;
    }
    $('bznote').textContent = tab === 'all' ? 'ひとり1行、いちばん高い1回の金額です。行を選ぶと、その家の番付を見られます。' : '同じ家に入った人どうしの番付です。';
    this.rows([]); say('番付を取り寄せています……'); let d; try { d = await board(tab === 'house' ? seed : undefined); } catch { if (turn === this.bzTurn) say('番付につながりません。少し待って、もう一度開いてください。この端末の記録は「この端末」で見られます。'); return; }
    if (turn !== this.bzTurn) return; const q = tab === 'house' ? d.house : d.all; $('bzsum').textContent = q.n ? `${fmt(q.n)}人` : '';
    this.rows(q.rows.map((r) => { const s = parseInt(r.ie, 36), where = tab === 'house' ? mmss(r.t) : placeName(s); return { name: r.name, y: r.y, foot: where, sub: tab === 'house' ? where : `${where}　${mmss(r.t)}`, wide: r.name, me: r.me, go: tab === 'house' ? null : () => { this.bz = { tab: 'house', seed: s }; if (![...$('hpick').options].some((o) => o.value === String(s))) { const o = el('option', '', placeName(s)); o.value = s; $('hpick').prepend(o); } this.drawBanzuke(); } }; }));
    say(q.rows.length ? '' : tab === 'house' ? 'この家から帰った人は、まだいません。いちばん乗りになれます。' : 'まだ白紙です。最初に名前をのせるのは、だれ？');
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
    const box = $('rank'); box.textContent = ''; box.hidden = !(r.ok && r.total > 0); if (box.hidden) return; const turn = this.rankTurn = (this.rankTurn || 0) + 1;
    if (!myName()) { const p = el('p', '', '泥棒名を決めると、みんなの番付にのせられます。'), b = el('button', 'btn main', '名前を決めてのせる'); b.onclick = () => this.askName(() => { if (this.result === r && myName()) this.showRank(r); }); box.append(p, b); return; }
    box.append(el('p', '', '番付にのせています……')); let d; try { d = await submit(runOf(r)); } catch { if (turn === this.rankTurn) box.replaceChildren(el('p', '', '番付につながりませんでした。記録は取ってあり、次に帰ったときにいっしょに送ります。')); return; }
    if (turn !== this.rankTurn || this.result !== r) return; const row = (label, q) => { const e = el('div'); e.append(el('span', '', label), el('b', '', q.me ? `${fmt(q.me.rank)}位` : '圏外'), el('span', '', `${fmt(q.n)}人中`)); return e; }, more = el('button', 'btn moji', '番付を見る'); more.onclick = () => this.showBanzuke(this.enterHouse, 'house', r.seed);
    box.replaceChildren(el('h3', '', `${myName()}の順位`), row(placeName(r.seed), d.house), row('全体', d.all), more);
  }

  // ---------- 風呂敷 ----------
  // 金庫の番号を押す画面。ゲームは止まらない
  pad(g) {
    const P = g.pad, box = $('safepad'); box.hidden = !P; document.body.classList.toggle('padding', !!P); if (!P) return;
    const s = P.digits.padEnd(4, '・'); $('safenum').textContent = s.split('').join(' '); $('safenum').classList.toggle('bad', P.bad !== undefined && g.time - P.bad < 0.6 && !P.digits); const m = g.safeMask(); $('safememo').textContent = /\d/.test(m) ? `メモ：${m}` : '手がかりは、まだない';
  }

  showBag(g, drop) {
    const list = $('baglist'), w = g.bagWeight(); list.textContent = '';
    $('bagsum').textContent = `${fmt(g.loot)}円`; $('bagkg').firstElementChild.textContent = `${w.toFixed(1)} / 12kg　重いほど足が遅くなる`; $('baggauge').firstElementChild.style.cssText = `width:${Math.min(1, w / 12) * 100}%;background:${w > 10 ? 'var(--shu)' : w > 6 ? 'var(--akari)' : 'var(--kami)'}`;
    this.taskList($('bagtasks'), g.tasks, true);
    if (!g.bag.length) list.append(el('p', '', 'まだ空っぽ。家の中で気になる物を探そう')), list.firstChild.id = 'bagempty';
    g.bag.forEach((it, i) => {
      const row = el('div', 'loot'), img = el('img'), t = el('div', '', it.name), b = el('button', '', 'ここに置く');
      img.alt = ''; img.src = g.thumb(it.shape).toDataURL('image/jpeg', 0.9);
      t.append(el('b', '', `${fmt(it.value)}円`), el('span', '', it.weight ? `${it.weight}kg` : '軽い')); b.onclick = () => drop(i);
      row.append(img, t, b); list.append(row);
    });
  }

  // ---------- 結果 ----------
  // 投稿文。Xの数え方(全角2、URL23)で280に収まるよう、大事でない行から落とす
  shareText(r) {
    const title = r.deeds[0];
    const lines = [
      ['【ゲーム：おじゃまします】', 0],
      [r.ok ? `${r.surname}さん家（${r.layoutName}）から ${fmt(r.total)}円分いただいて脱出成功！` : `${r.surname}さん家（${r.layoutName}）で ${fmt(r.total)}円分かかえたまま通報されました🚨`, 0],
      [`侵入：${r.entry || '入れず'}／${r.tod}／${mmss(r.time)}／怪しまれた回数 ${r.suspicious}`, 2],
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
    $('rtitle').textContent = r.ok ? 'おじゃましました' : '通報されました';
    $('rreason').textContent = r.ok ? `脱出成功。${n ? `${n}点を持ち帰った${!r.traces.length ? '（痕跡ゼロのボーナスつき）' : ''}` : '何も盗らずに帰った'}` : r.reason;
    const amount = $('ramount'); amount.className = r.ok ? 'ok' : 'ng'; amount.hidden = !r.ok && !r.total; this.count(amount, r.total, r.ok ? '円' : '円は没収');
    this.showRecord(r); this.showRank(r);
    $('deeds').textContent = '';
    const row = (head, text) => { const e = el('div'); e.append(el('b', '', head), text || ''); $('deeds').append(e); };
    if (r.ok) row(`「${rankOf(r.total)}」`, '今回の称号');
    for (const d of r.deeds.slice(0, 5)) row(`「${d.title}」`, d.text);
    if (r.ok && r.traces.length) row('残した痕跡', r.traces.join('、'));
    if (r.onCam) row('インターホンのカメラに映っていた');
    $('deeds').hidden = !$('deeds').children.length;
    $('cardimg').src = drawCard(r, photo, thumb).toDataURL('image/png');
    const text = this.shareText(r), link = duelUrl(SHARE_URL, r.seed, r.ok ? r.total : 0);
    $('sharetext').value = `${text}\n${link}`;
    $('tweet').href = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`;
    $('share').hidden = !this.canShare();
  }

  // この家の記録(上位3つと今回)
  showRecord(r) {
    const box = $('record'), q = r.record; box.textContent = ''; box.hidden = !q || (!q.runs.length && !r.duel); if (box.hidden) return;
    const h = el('h3', '', `${r.surname}さん家（${placeName(r.seed)}）の記録`); h.append(el('span', '', '')); box.append(h);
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
