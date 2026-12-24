// 画面表示:お金、足音の輪、見つかりそうな気配、間取り図、結果
import { rankOf } from './loot.js';

const $ = (id) => document.getElementById(id);
export const SHARE_URL = 'https://yamaxyama.com/ojamashimasu/';
const fmt = (n) => n.toLocaleString('ja-JP');
const mmss = (t) => `${Math.floor(t / 60)}分${String(Math.floor(t % 60)).padStart(2, '0')}秒`;

export class UI {
  constructor() {
    this.ring = $('ring'); this.map = $('map');
    this.subT = 0; this.cache = {};
  }

  set(id, text) { if (this.cache[id] !== text) { this.cache[id] = text; $(id).textContent = text; } }

  toast(text, kind = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = text;
    $('toasts').appendChild(el);
    while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
    setTimeout(() => el.remove(), kind === 'big' || kind === 'warn' ? 3600 : 2300);
  }

  subtitle(text, dur = 2.6) { $('subtitle').textContent = text; $('subtitle').style.opacity = 1; this.subT = dur; }
  flash(on) { $('flash').classList.toggle('on', on); }
  clear() { $('toasts').textContent = ''; $('subtitle').textContent = ''; this.flash(false); this.cache = {}; document.querySelectorAll('#hud [data-clear]').forEach((e) => { e.textContent = ''; }); }

  update(g, dt) {
    const p = g.player;
    this.subT -= dt;
    if (this.subT <= 0) $('subtitle').style.opacity = 0;
    this.set('money', fmt(g.loot));
    const w = g.bagWeight();
    this.set('weight', `バッグ ${w.toFixed(1)} / 12kg・${g.bag.length}点`);
    this.set('where', `${g.info.surname}さん家・${g.info.layoutName}・${{ day: '昼 14:00', evening: '夕方 18:30', night: '深夜 2:00' }[g.tod]}`);
    this.set('clock', mmss(g.time));
    const surf = { wood: '板の間', tatami: '畳', carpet: 'じゅうたん', tile: 'タイル', stone: 'かたい地面', stairs: '階段', gravel: '砂利！', grass: '土と草', road: '道路' }[p.surface] || '道路';
    this.set('stance', `${p.hidden ? '隠れている' : p.box ? '段ボール' : p.climbing ? 'よじ登り中' : p.crouch ? 'しのび足' : p.run ? '走っている' : '歩き'}・足元：${surf}${p.shoes ? '' : '・靴なし'}${g.masking() < 0.99 ? '・音がまぎれている' : ''}`);
    $('boxview').hidden = !p.box || !!p.hidden;
    $('noise').style.width = `${Math.min(100, g.noiseLevel * 11)}%`;
    $('noise').style.background = g.noiseLevel > 5.5 ? '#ff5a4f' : g.noiseLevel > 2.8 ? '#ffc53d' : '#7fe0a0';

    const t = g.target;
    $('prompt').style.display = t ? 'block' : 'none';
    if (t) { this.set('plabel', t.label); this.set('psub', t.sub || ''); }
    this.set('b-act', t?.short || '調べる');
    const a = g.act;
    let prog = 0;
    if (a) prog = a.t.type === 'door' ? (a.to ? a.t.door.open : 1 - a.t.door.open) : a.time / a.t.hold;
    $('progress').style.display = a ? 'block' : 'none';
    $('progress').style.setProperty('--p', `${Math.min(1, prog) * 360}deg`);

    $('hidden').style.display = p.hidden ? 'block' : 'none';
    if (p.hidden) {
      $('breath').style.width = `${p.breath * 100}%`;
      this.set('hname', `${p.hidden.name}に隠れている`);
      this.set('hmsg', g.nearHide ? 'すぐ近くにいる……息を止めろ' : '足音が遠のくのを待とう');
    }
    const seen = Math.max(0, ...g.residents.map((r) => r.seen), g.passer.seen, g.visitor?.seen || 0);
    $('seen').style.display = seen > 0.03 ? 'block' : 'none';
    $('seenbar').style.width = `${Math.min(1, seen) * 100}%`;
    $('targetdot').classList.toggle('active', !!t);
    this.drawRing(g);
    this.drawMap(g);
  }

  drawRing(g) {
    const c = this.ring, dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.min(window.innerWidth, window.innerHeight) * 0.7;
    if (c.width !== Math.round(size * dpr)) { c.width = c.height = Math.round(size * dpr); c.style.width = c.style.height = `${size}px`; }
    const x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    const mid = c.width / 2, R = mid * 0.82, p = g.player;
    const col = { step: '255,255,255', paw: '190,230,190', dog: '255,120,90', door: '255,170,60', car: '255,170,60', chime: '255,170,60', ring: '255,140,190', stone: '200,200,190', snore: '170,180,235', voice: '255,220,90', tv: '130,190,255' };
    const names = { step: '足音', paw: 'ねこ？', dog: '犬', door: '戸', car: '車', chime: '呼び鈴', ring: '鳴る音', stone: '小石', snore: '寝息', voice: '声', tv: '生活音' };
    const used = [];
    for (const m of g.markers) {
      const dx = m.x - p.x, dz = m.z - p.z;
      const rel = Math.atan2(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw), -dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw));
      const a = -Math.PI / 2 + rel, alpha = Math.min(1, m.t) * Math.min(1, 0.35 + m.str);
      x.strokeStyle = `rgba(${col[m.type]},${alpha})`;
      x.lineWidth = (3 + m.str * 11) * dpr;
      x.lineCap = 'round';
      const span = 0.12 + m.str * 0.22;
      x.beginPath(); x.arc(mid, mid, R, a - span, a + span); x.stroke();
      const label = names[m.type] + (m.df > 0 ? '↑' : m.df < 0 ? '↓' : '');
      x.fillStyle = `rgba(${col[m.type]},${alpha})`;
      x.font = `bold ${12 * dpr}px sans-serif`;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      // 近い向きの文字は重ねず、内側へずらす(同じ文字は1つだけ)
      const near = used.filter((u) => Math.abs(Math.atan2(Math.sin(u.a - a), Math.cos(u.a - a))) < 0.34);
      if (near.some((u) => u.label === label)) continue;
      const q = R - (20 + 17 * near.length) * dpr; used.push({ a, label });
      x.fillText(label, mid + Math.cos(a) * q, mid + Math.sin(a) * q);
    }
  }

  drawMap(g) {
    const c = this.map, x = c.getContext('2d'), p = g.player, fl = p.y > 2.3 ? 1 : 0, R = g.info.rooms;
    const bx0 = Math.min(...R.map((r) => r.x0)), bx1 = Math.max(...R.map((r) => r.x1)), bz0 = Math.min(...R.map((r) => r.z0)), bz1 = Math.max(...R.map((r) => r.z1));
    const s = Math.min((c.width - 24) / (bx1 - bx0), (c.height - 40) / (bz1 - bz0)), ox = (c.width - (bx1 - bx0) * s) / 2, oz = 26;
    const X = (v) => ox + (v - bx0) * s, Z = (v) => oz + (v - bz0) * s;
    x.clearRect(0, 0, c.width, c.height);
    x.fillStyle = 'rgba(10,12,18,.62)'; x.fillRect(0, 0, c.width, c.height);
    x.font = 'bold 16px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 2;
    const rooms = R.filter((r) => r.floor === fl);
    for (const r of rooms) {
      x.fillStyle = g.visited.has(r) ? 'rgba(235,222,190,.25)' : 'rgba(255,255,255,.04)';
      x.fillRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * s, (r.z1 - r.z0) * s); x.strokeRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * s, (r.z1 - r.z0) * s);
    }
    x.fillStyle = 'rgba(255,255,255,.9)';
    for (const r of rooms) if (g.visited.has(r)) x.fillText(r.name.length * 16 > (r.x1 - r.x0) * s + 14 ? r.name.slice(0, 2) : r.name, X((r.x0 + r.x1) / 2), Z((r.z0 + r.z1) / 2));
    if (g.shoes && (g.shoes.y > 2.3 ? 1 : 0) === fl) { x.fillStyle = '#8fd8ff'; x.fillText('靴', X(g.shoes.x), Z(g.shoes.z)); }
    x.save();
    x.translate(Math.max(8, Math.min(c.width - 8, X(p.x))), Math.max(8, Math.min(c.height - 8, Z(p.z))));
    x.rotate(-p.yaw); x.fillStyle = '#ff6a5c'; x.beginPath(); x.moveTo(0, -10); x.lineTo(7, 8); x.lineTo(-7, 8); x.fill(); x.restore();
    x.fillStyle = '#ffe9a8'; x.textAlign = 'left'; x.fillText(g.info.floors > 1 ? (fl ? '2階' : '1階') : g.info.layoutName, 8, 13);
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
      [`#おじゃましますゲーム${r.mode === 'daily' ? ` #今日の家${r.dayKey.slice(5).replace('-', '')}` : ''}`, 0],
    ].filter((q) => q[0]);
    const join = (l) => l.map((q) => q[0]).join('\n'), len = (t) => [...t].reduce((n, ch) => n + (ch.codePointAt(0) < 0x1100 ? 1 : 2), 0) + 24;
    while (len(join(lines)) > 276) { const drop = lines.reduce((m, q) => (q[1] > m[1] ? q : m)); if (!drop[1]) break; lines.splice(lines.indexOf(drop), 1); }
    return join(lines);
  }

  card(r) {
    const c = document.createElement('canvas');
    c.width = 800; c.height = 1000;
    const g = c.getContext('2d');
    g.fillStyle = '#1c1f2b'; g.fillRect(0, 0, 800, 1000);
    g.fillStyle = '#f6f1e3'; g.fillRect(50, 46, 700, 908);
    g.fillStyle = '#23201b'; g.textAlign = 'center';
    g.font = 'bold 52px serif'; g.fillText('おじゃまします', 400, 130);
    g.font = '26px sans-serif'; g.fillText(`${r.surname}さん家（${r.layoutName}）・${r.tod}${r.mode === 'daily' ? `・今日の家 ${r.dayKey}` : ''}`, 400, 176, 640);
    const line = (y) => { g.strokeStyle = '#8c8575'; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(80, y); g.lineTo(720, y); g.stroke(); g.setLineDash([]); };
    line(204);
    const items = r.items.slice().sort((a, b) => b.value - a.value);
    g.font = '28px sans-serif';
    items.slice(0, 10).forEach((it, i) => {
      g.textAlign = 'left'; g.fillText(it.name, 92, 252 + i * 44);
      g.textAlign = 'right'; g.fillText(`${fmt(it.value)}円`, 708, 252 + i * 44);
    });
    g.textAlign = 'center';
    if (!items.length) g.fillText('（何も盗っていない）', 400, 300);
    if (items.length > 10) g.fillText(`ほか ${items.length - 10} 点`, 400, 252 + 10 * 44);
    line(720);
    g.font = '30px sans-serif'; g.fillText(r.ok ? '持ち帰った金額' : '未遂（没収）', 400, 768);
    g.font = 'bold 84px serif'; g.fillText(`${fmt(r.total)}円`, 400, 854);
    g.font = '26px sans-serif'; g.fillText(`称号「${r.ok ? rankOf(r.total) : '現行犯'}」${r.deeds[0] ? `「${r.deeds[0].title}」` : ''}　${mmss(r.time)}`, 400, 906, 660);
    g.save();
    g.translate(610, 640); g.rotate(-0.25);
    g.strokeStyle = g.fillStyle = r.ok ? 'rgba(40,120,80,.85)' : 'rgba(200,40,30,.88)';
    g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 92, 0, 7); g.stroke();
    g.font = 'bold 44px serif'; g.textBaseline = 'middle'; g.fillText(r.ok ? '脱出' : '通報', 0, 3);
    g.restore();
    g.fillStyle = '#c9c3b4'; g.font = '22px sans-serif'; g.fillText('これはフィクションのゲームです　yamaxyama.com/ojamashimasu/', 400, 984, 760);
    return c.toDataURL('image/png');
  }

  showResult(r) {
    document.exitPointerLock?.();
    this.result = r;
    $('result').hidden = false; $('result').scrollTop = 0; $('boxview').hidden = true;
    $('rtitle').textContent = r.ok ? '脱出成功' : '通報されました';
    $('rtitle').className = r.ok ? 'ok' : 'ng';
    $('rreason').textContent = r.ok ? `${fmt(r.total)}円分を持ち帰った${r.bonus ? `（痕跡ゼロボーナス +${fmt(r.bonus)}円）` : ''}` : `${r.reason}　抱えていた ${fmt(r.total)}円分は没収`;
    $('deeds').textContent = '';
    const row = (head, text) => { const e = document.createElement('div'), b = document.createElement('b'); b.textContent = head; e.append(b, text ? `　${text}` : ''); $('deeds').append(e); };
    for (const d of r.deeds.slice(0, 6)) row(`「${d.title}」`, d.text);
    if (r.ok && r.traces.length) row('残した痕跡：', r.traces.join('、'));
    if (r.onCam) row('インターホンのカメラに映っていた');
    $('deeds').hidden = !$('deeds').children.length;
    $('cardimg').src = this.card(r);
    const text = this.shareText(r);
    $('sharetext').value = `${text}\n${SHARE_URL}`;
    $('tweet').href = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(SHARE_URL)}`;
    $('share').hidden = !this.canShare();
  }

  // 画像つきで共有できる端末か(スマホの共有メニュー)
  file() {
    const bin = atob($('cardimg').src.split(',')[1]), u8 = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    return new File([u8], 'ojamashimasu.png', { type: 'image/png' });
  }
  canShare() { try { return !!navigator.canShare?.({ files: [this.file()] }); } catch { return false; } }
  async share() { try { await navigator.share({ files: [this.file()], text: $('sharetext').value }); } catch { /* 閉じただけ */ } }
}
