// 画面の文字と、ボタン
import { view, toScreen, onFrame, wait, CANCEL } from './core.js';
import { audio } from './audio.js';

export const $ = (q, el = document) => el.querySelector(q);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const T = (s, extra = '') => `<span class="t" data-t="${esc(s)}" ${extra}>${esc(s)}</span>`;
export const show = (id, on = true) => { $(id).hidden = !on; };
const again = el => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; };

const hud = $('#hud'), gauge = $('.gauge'), bar = $('.gauge i');
export function setGauge(v) { bar.style.width = `calc(${Math.min(100, v)}% - ${v ? 4 : 0}px)`; gauge.dataset.lv = v >= 75 ? 3 : v >= 45 ? 2 : 1; gauge.setAttribute('aria-valuenow', Math.round(v)); hud.classList.toggle('hot', v >= 75); }
export function setPlace(name, min) { $('.place').textContent = name; $('.side time').textContent = min; }
export function wipeRect() { const r = $('.wipe').getBoundingClientRect(); return hud.hidden ? null : { x: r.left + 4, y: r.top + 4, w: r.width - 8, h: r.height - 8 }; }

export function flash(color = '#fff', o = 1) { const f = $('#flash'); f.style.transition = 'none'; f.style.background = color; f.style.opacity = o; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity .35s'; f.style.opacity = 0; })); }

// ---------------------------------------------------------------- せりふ
const bub = $('#bubble'); let bAt = null;
onFrame(() => {
  if (!bAt) return; const w = bub.offsetWidth / 2 + 8, h = bub.offsetHeight, p = toScreen(bAt(0)), x = Math.max(w, Math.min(view.W - w, p.x)), dn = p.y - h - 14 < 96, y = dn ? toScreen(bAt(1)).y + 12 : p.y - 14; // 上に入らない時は、あごの下に出す
  bub.classList.toggle('dn', dn); bub.style.left = x + 'px'; bub.style.top = y + 'px'; bub.style.setProperty('--tail', Math.max(12, Math.min(88, 50 + (p.x - x) / bub.offsetWidth * 100)) + '%');
});
/** 人の頭の上にふきだし。d は人形か、場所を返す関数 */
export function say(d, text, sec) {
  bAt = typeof d === 'function' ? d : low => { const v = d.head.getWorldPosition(d._v ||= view.pos.clone()); v.y += (low ? -0.3 : 0.36) * d.root.scale.y; return v; };
  $('p', bub).textContent = text; bub.hidden = false; again(bub); if (d.head) d.talk = Math.min(1.4, 0.3 + text.length * 0.07);
  return sec ? wait(sec).then(hush) : undefined;
}
export function hush() { bub.hidden = true; bAt = null; }

// ---------------------------------------------------------------- 質問
const ask$ = $('#ask'), q$ = $('#ask h2'), tm = $('.timer'), op = $('.opts');
const KEYS = [['青', 'var(--blue)'], ['赤', 'var(--red)'], ['緑', 'var(--green)'], ['黄', 'var(--yel)', 'var(--ink)']];
/** ステージのことば（jp か en） */
let EN = false;
export const isEn = () => EN;
export function setLang(l) { const en = EN = l === 'en'; ['青', '赤', '緑', '黄'].forEach((k, i) => { KEYS[i][0] = en ? 'ABCD'[i] : k; }); $('.gauge b').textContent = en ? 'RAGE' : '怒りゲージ'; for (const q of ['#hud', '#ask', '#cap', '#bubble', '#stamp', '#shout']) $(q).lang = en ? 'en' : 'ja'; }
/** 読みやすくて、にぎやかな画面（stage の calm: true）。見た目は style.css の body.calm */
let calm = false;
export function setCalm(on) { calm = !!on; document.body.classList.toggle('calm', calm); }
let clock = null;
onFrame(dt => { if (!clock) return; clock.t -= dt; const k = Math.max(0, clock.t / clock.max); $('i', tm).style.transform = `scaleX(${k})`; const sec = Math.ceil(clock.t); if (sec !== clock.sec && sec <= 3 && sec > 0) audio.play(sec === 1 ? 'tickFast' : 'tick'); clock.sec = sec; tm.classList.toggle('hurry', k < 0.35); if (clock.t <= 0) { const c = clock; clock = null; c.end(-1); } });
function open(q, html, time) {
  q$.textContent = q; q$.dataset.t = q; op.className = 'opts'; op.innerHTML = html; ask$.hidden = false; again(q$); tm.hidden = !time;
  view.shift = Math.min(ask$.offsetHeight * 0.44, view.H * 0.24);
}
export function closeAsk() { ask$.hidden = true; clock = null; view.shift = 0; }
let bail = null;
export function abortAsk() { bail?.(CANCEL); bail = null; closeAsk(); $('#spots').innerHTML = ''; hush(); show('#shout', false); show('#cap', false); show('#stamp', false); }
/** 3〜4択。返り値は選んだ番号。時間切れは -1 */
/** 切れ目のない所が長い選択肢は、字を少し小さくして、半端な所で折れないようにする（calm の日本語だけ） */
const fit = t => { if (!calm || isEn()) return ''; const n = Math.max(...t.split(/[、。 　]/).map(x => [...x].length)); return n > 9 ? ` style="font-size:${Math.max(0.78, 9.2 / n).toFixed(2)}em"` : ''; };
/** 選択肢の字。「、」「。」が行の頭に来ない。短い「〇〇」と すぐ後ろの助詞1字（次が空白の時）、「2〜3分」のような数は、とちゅうで折れない（calm の日本語だけ） */
const NB = /「[^「」、。]{1,5}」[ぁ-ん](?= )|\d+〜\d+[^\s、。「」]?/g;
const words = t => calm ? (isEn() ? esc(t) : esc(t).replace(NB, '<u>$&</u>')).replace(/([、。])/g, '<i>$1</i>') : esc(t);
export async function choose(q, opts, time) {
  open(q, opts.map((t, i) => `<button data-i="${i}" style="--i:${i};--c:${KEYS[i % KEYS.length][1]};--k:${KEYS[i % KEYS.length][2] || '#fff'}"><b>${KEYS[i % KEYS.length][0]}</b><span${fit(t)}>${words(t)}</span></button>`).join(''), time);
  const r = await new Promise((res, rej) => { bail = rej; clock = { t: time, max: time, end: res }; op.onclick = e => { const b = e.target.closest('button'); if (!b || op.classList.contains('done')) return; op.classList.add('done'); b.classList.add('sel'); audio.play('tap'); clock = null; res(+b.dataset.i); }; });
  bail = null; op.onclick = null; if (r < 0) op.classList.add('done');
  await wait(r < 0 ? 0.1 : 0.26); closeAsk(); return r;
}
/** 部屋の中の札を選ぶ */
export async function chooseSpot(q, spots, time) {
  open(q, '', time); view.shift = -view.H * 0.02; const box = $('#spots'); box.innerHTML = spots.map((s, i) => `<button data-i="${i}" style="--i:${i}">${esc(s.t)}</button>`).join('');
  const top = hud.hidden ? [] : [gauge, $('.side'), $('.wipe')].map(e => e.getBoundingClientRect()); // 上のゲージ・時刻・小窓にかさなる札は、その下まで下げる
  const place = () => { const put = [...box.children].map((b, i) => { const p = toScreen(spots[i].at), w = b.offsetWidth / 2 + 6, x = Math.max(w, Math.min(view.W - w, p.x)), low = Math.max(0, ...top.filter(r => x + w > r.left && x - w < r.right).map(r => r.bottom)) + 5 + b.offsetHeight; return { b, x, y: Math.max(low, p.y - 12), w: w - 6, h: b.offsetHeight, down: low > p.y - 12 }; });
    for (const a of put) { if (a.down) for (const o of put) { const n = a.w + o.w + 6; if (o !== a && !o.down && Math.abs(a.x - o.x) < n && a.y > o.y - o.h - 4 && a.y - a.h < o.y + 4) a.x = Math.max(a.w + 6, Math.min(view.W - a.w - 6, o.x + (a.x < o.x ? -n : n))); } a.b.style.left = a.x + 'px'; a.b.style.top = a.y + 'px'; } }; // 下げた札が、ほかの札にかさなる時は、横へよける
  const off = onFrame(place); place();
  try { const r = await new Promise((res, rej) => { bail = rej; clock = { t: time, max: time, end: res }; box.onclick = e => { const b = e.target.closest('button'); if (!b) return; audio.play('tap'); clock = null; res(+b.dataset.i); }; }); bail = null; return r; }
  finally { off(); box.innerHTML = ''; closeAsk(); }
}
/** 自由なボタン。setup(箱, 終わらせる関数, 時計) */
export async function free(q, html, time, setup) {
  open(q, html, time); let undo;
  try { return await new Promise((res, rej) => { bail = rej; clock = time ? { t: time, max: time, end: () => res('timeout') } : null; undo = setup(op, res); }); }
  finally { bail = null; undo?.(); op.onclick = null; closeAsk(); }
}
export const setQ = q => { q$.textContent = q; q$.dataset.t = q; again(q$); };

// ---------------------------------------------------------------- テロップ
export function shout(text = '無礼者!!', at) { const e = $('#shout'), t = $('.t', e); t.textContent = t.dataset.t = text; e.hidden = false; const p = at ? toScreen(at) : { x: view.W / 2, y: view.H * 0.4 }; e.style.left = '50%'; e.style.top = Math.max(view.H * 0.27, Math.min(view.H * 0.66, p.y)) + 'px'; again(t); }
export function caption(lines, note, o = {}) {
  const c = $('#cap'); if (!lines) { c.hidden = true; return; }
  if (calm) { const s = [].concat(lines).join(EN ? '\n' : '').replace(/\n/g, EN ? ' ' : ''), w = EN ? ['CORRECT!', 'A word from the teacher', 'The right way', 'NEXT'] : ['正解！', '講師のひとこと', '正しくは', 'つぎへ']; c.innerHTML = `<div class="read ${o.ok ? 'ok' : ''}"><b>${o.ok ? o.head ?? w[0] : o.other ? w[1] : w[2]}</b><p>${esc(s)}</p>${note && note !== o.tap ? `<small>${esc(note)}</small>` : ''}<i>${w[3]}</i></div>`; c.hidden = false; return; }
  c.innerHTML = [].concat(lines).map(l => T(l)).join('<br>') + (note ? `<small><span>${esc(note)}</span></small>` : ''); c.hidden = false; }
export async function stamp(text, sec = 0.7) { const e = $('#stamp'); e.innerHTML = T(text); e.hidden = false; await wait(sec); e.hidden = true; }
/** 早送りなどの掛け声。sec 秒で消える（待たない） */
let popN = 0;
export function pop(text, sec = 0.6, cls = '') { let e = $('#pop'); if (!e) { e = document.createElement('div'); e.id = 'pop'; document.body.append(e); } const n = ++popN; e.className = cls; e.innerHTML = T(text); e.hidden = false; const off = () => { if (n === popN) e.hidden = true; }; wait(sec).then(off, off); }
/** 画面のどこかを押すまで待つ（最長 sec 秒） */
export function tapOr(sec) { let f; return Promise.race([wait(sec), new Promise(r => setTimeout(() => addEventListener('pointerdown', f = () => r(), { once: true }), 350))]).finally(() => f && removeEventListener('pointerdown', f)); }

// ---------------------------------------------------------------- 小窓
export function panel(html) { const p = $('#panel'); p.innerHTML = html + '<button class="plate" data-close>とじる</button>'; p.showModal(); p.onclick = e => { if (e.target === p || e.target.closest('[data-close]')) p.close(); }; return p; }
export const ICON = { sound: 'M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12', mute: 'M4 9v6h4l5 4V5L8 9zM16.500 9.500l5 5M21.500 9.500l-5 5', gear: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100', back: 'M14.500 5l-7 7 7 7', book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13', face: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM6.500 9.500l4 1.500M17.500 9.500l-4 1.500M9 16c1.500-2 4.500-2 6 0', q: 'M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 17.500v.5' };
export const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
