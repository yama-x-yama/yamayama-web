// 本番モードの画面。遊んでいる間に出すのは、お題と、その場のボタンだけ（ゲージと正解は出さない）
// 見た目は hb.css。要素は全部 #hb-root の中。initUI() で作り、destroyUI() で消す（待っていた物は core.js の CANCEL で止まる）
import { CANCEL } from '../core.js';
import { audio } from '../audio.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const br = s => esc(s).replace(/\n/g, '<br>');
const T = (s, c = '') => `<span class="hb-t ${c}" data-t="${esc(s)}">${esc(s)}</span>`;
const pad = n => String(n).padStart(2, '0');
/** 0時からの分 → 18:32。もう文字なら、そのまま */
export const hhmm = m => typeof m === 'number' ? `${pad(Math.floor(m / 60) % 24)}:${pad(Math.floor(m) % 60)}` : m ?? '';
const again = el => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; };
const click = () => { try { audio.play('tap'); } catch { /* 音なしでも動く */ } };
const sfx = n => { try { audio.play(n); } catch { /* 同じ */ } };

// ---------------------------------------------------------------- 絵（線は全部 24×24）
const P = {
  talk: 'M4 5h16v11h-8l-5 4v-4H4zM8 9h8M8 12h5',
  hand: 'M8 13V6.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8c0 4-2 7-5.500 7S7 19 5.500 16.500L4 13.500c-.7-1.500 1.300-2.500 2.300-1.300z',
  bow: 'M17 21.500V11.500L10 8.500M12.500 9.700V16M17 21.500h-2M6 7a2.700 2.700 0 1 1 0 5.400A2.700 2.700 0 0 1 6 7z',
  stand: 'M9 2a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM9 7.500V15M9 15l-3 6.500M9 15l3 6.500M5 11h8M19 19V6M16 9l3-3 3 3',
  sit: 'M8 2a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM8 7.500V15h6v6.500M4 10v11.500M19 4v12M16 13l3 3 3-3',
  phone: 'M7 2.500h10v19H7zM10.500 18.500h3',
  look: 'M2.500 12C6 6 18 6 21.500 12 18 18 6 18 2.500 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  q: 'M8.500 9a3.500 3.500 0 1 1 5.200 3c-1.200.7-1.700 1.300-1.700 2.700M12 18.500v.4',
  x: 'M6 6l12 12M18 6L6 18', back: 'M14.500 5l-7 7 7 7', next: 'M9.500 5l7 7-7 7', down: 'M5 9l7 7 7-7', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  ok: 'M5 12.500l5 5L19.500 7', dot: 'M12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] || P.dot}"/></svg>`;
/** 銀のふた（ふり返りの種明かし）。.lid が持ち上がる */
const cloche = '<svg class="hb-cloche" viewBox="0 0 72 60" aria-hidden="true"><path class="pl" d="M4 49h64c-3 6-12 8-32 8S7 55 4 49z"/><path class="ex" d="M36 24v13M36 43v.500"/><g class="lid"><path class="dm" d="M10 47C10 27 21 16 36 16s26 11 26 31z"/><path class="sh" d="M18 41c1-9 5-14 11-17"/><circle class="kb" cx="36" cy="11" r="4.500"/><path class="rm" d="M6 47h60"/><path class="qm" d="M30.500 29.500a5.500 5.500 0 1 1 8.300 4.700c-2 1.200-2.800 2-2.800 4M36 42.600v.4"/></g></svg>';

// ---------------------------------------------------------------- 土台
let root = null, opt = {}, E = {}, pend = new Set(), timers = new Set(), held = 0;
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('../../hb.css', import.meta.url).href;
const cssReady = new Promise(r => { css.onload = css.onerror = r; }); document.head.append(css);

/** 待てる約束。destroyUI で CANCEL になる（だれも待っていなくても、エラーを出さない） */
function promise(run) {
  let job; const p = new Promise((res, rej) => { job = { res: v => { pend.delete(job); res(v); }, rej }; pend.add(job); run(job.res); });
  p.catch(() => {}); return p;
}
/** 説明や「やめる」が開いている間は止まる時計 */
function after(sec, fn) {
  const t = { left: sec * 1000, id: 0, at: 0, go() { t.at = performance.now(); t.id = setTimeout(() => { timers.delete(t); fn(); }, Math.max(0, t.left)); }, stop() { clearTimeout(t.id); t.left -= performance.now() - t.at; }, kill() { clearTimeout(t.id); timers.delete(t); } };
  timers.add(t); if (!held) t.go(); return t;
}
function hold(on) { held += on ? 1 : -1; if (on && held === 1) { timers.forEach(t => t.stop()); zero(); opt.onPause?.(true); } if (!on && held === 0) { timers.forEach(t => t.go()); opt.onPause?.(false); } }
const wait = sec => promise(res => after(sec, res));
/** 裏に回っている間は、字幕の時計も止める */
let away = false; globalThis.document?.addEventListener?.('visibilitychange', () => { const h = document.hidden && !new URLSearchParams(location.search).has('bg'); if (h === away) return; if (!root && h) return; away = h; hold(h); });

/** 押す。歩きながら（もう片方の指がふれたまま）でもきくように、click ではなく指の上げ下げで見る */
function tap(box, sel, fn) {
  const dn = new Map(), off = e => { const d = dn.get(e.pointerId); dn.delete(e.pointerId); d?.b.classList.remove('on'); return d; };
  box.addEventListener('pointerdown', e => { const b = e.target.closest(sel); if (!b || b.disabled) return; dn.set(e.pointerId, { b, x: e.clientX, y: e.clientY }); b.classList.add('on'); });
  box.addEventListener('pointerup', e => { const d = off(e); if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 26) fn(d.b, e); });
  box.addEventListener('pointercancel', off); box.addEventListener('pointerleave', off);
  box.addEventListener('click', e => { const b = e.detail === 0 && e.target.closest(sel); if (b && !b.disabled) fn(b, e); }); // キーボード
}
const add = (id, cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.id = 'hb-' + id; e.className = cls; e.innerHTML = html; root.append(e); return e; };

/** onQuit：「やめる」が決まった時。onPause(bool)：説明や確認が開いて、時間を止めてほしい時。quitText：確認の一言 */
export function initUI(o = {}) {
  if (root) destroyUI();
  opt = o; held = 0; root = document.createElement('div'); root.id = 'hb-root'; document.body.append(root);
  E = {
    vig: add('vig', 'hb-vig'), stick: add('stick', 'hb-stick', '<i></i>'), body: add('body', 'hb-body'),
    watch: add('watch', 'hb-watch', '<b></b>'), tools: add('tools', 'hb-tools', `<button data-k="help" aria-label="操作の説明">${icon('q')}</button><button data-k="quit" aria-label="やめる">やめる</button>`),
    guide: add('guide', 'hb-guide', '<p></p><p class="aux"></p><div></div>'), task: add('task', 'hb-task'), slip: add('slip', 'hb-slip'), mini: add('mini', 'hb-mini'), explain: add('explain', 'hb-explain'), pop: add('pop', 'hb-pop'), flash: add('flash', 'hb-flash'), line: add('line', 'hb-line'), inner: add('inner', 'hb-inner'), fade: add('fade', 'hb-fade'), place: add('place', 'hb-place'),
    say: add('say', 'hb-say'), phone: add('phone', 'hb-phone'), menu: add('menu', 'hb-menu'), help: add('help', 'hb-help'), quit: add('quit', 'hb-quit'), review: add('review', 'hb-review'), chap: add('chap', 'hb-chap'),
  };
  slips = []; slipping = false; for (const k of ['guide', 'task', 'slip', 'mini', 'explain', 'pop', 'flash', 'stick', 'body', 'watch', 'tools', 'line', 'inner', 'fade', 'place', 'say', 'phone', 'menu', 'help', 'quit', 'review', 'chap']) E[k].hidden = true;
  E.line.setAttribute('role', 'status'); E.watch.setAttribute('role', 'timer');
  initStick(); tap(E.tools, 'button', b => { click(); b.dataset.k === 'help' ? help(true) : quit(); });
  E.tools.hidden = false; acts = []; onAct = null;
  tap(E.body, 'button', b => { click(); onAct?.(b.dataset.id); });
  gKey = ''; tap(E.guide, 'button', b => { click(); opt.onMove?.(b.dataset.id); });
  return cssReady;
}
export function destroyUI() {
  if (!root) return; const old = [...pend]; pend.clear(); old.forEach(j => j.rej(CANCEL)); timers.forEach(t => t.kill()); zero(); removeEventListener('blur', zero);
  root.remove(); root = null; E = {}; opt = {}; held = 0; lineT = innerT = null; sayEnd = phoneEnd = null;
}
/** そこは画面の部品か（3D側のドラッグを無視するため） */
export const isUI = t => !!(root && t?.closest?.('#hb-root'));
/** 遊びをさえぎる画面（スマホ・メニュー・説明・確認・ふり返り・場面えらび）が開いているか */
export const isOpen = () => !!root && ['phone', 'menu', 'explain', 'help', 'quit', 'review', 'chap'].some(k => !E[k].hidden);
/** 右上の「？」「やめる」を出すか（ぶっ飛びの場面などで消す） */
export const toolsShow = v => { if (root) E.tools.hidden = !v; };

/** 遊びの部品を全部かくす（講師が出ている間など。無礼者!!のテロップ中は、呼ばなくても自動でかくれる） */
export function quiet(on = true) { if (!root) return; root.classList.toggle('hb-quiet', !!on); if (on) { zero(); closePhrases(); } }

// ---------------------------------------------------------------- スティック
let zero = () => {};
export const stick = {
  v: { x: 0, y: 0 }, isUI,
  show(on) { if (!root) return; E.stick.hidden = !on; root.classList.toggle('hb-walk', !!on); if (!on) zero(); },
};
function initStick() {
  const el = E.stick, knob = el.firstChild; let id = null;
  const set = (x, y, k = 0) => { stick.v.x = x; stick.v.y = y; knob.style.transform = `translate(${x * k}px, ${-y * k}px)`; };
  zero = () => { id = null; el.classList.remove('on'); set(0, 0); };
  const drag = e => {
    const r = el.getBoundingClientRect(), R = r.width / 2 - 12; let x = (e.clientX - r.left - r.width / 2) / R, y = -(e.clientY - r.top - r.height / 2) / R;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const m = Math.min(1, l); if (m < 0.14) { set(0, 0); knob.style.transform = `translate(${x * R}px, ${-y * R}px)`; return; } // まん中の遊び
    const k = (m - 0.14) / 0.86 / m; set(x * k, y * k); knob.style.transform = `translate(${x * (R - 12)}px, ${-y * (R - 12)}px)`;
  };
  el.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; e.preventDefault(); try { el.setPointerCapture(id); } catch { /* もう離れた指 */ } el.classList.add('on'); drag(e); });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) drag(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, e => { if (e.pointerId === id) zero(); });
  addEventListener('blur', zero);
}

// ---------------------------------------------------------------- 体のボタン
export const ACTIONS = [{ id: 'talk', label: '話す' }, { id: 'hand', label: '手をあげる' }, { id: 'bow', label: 'おじぎ' }, { id: 'stand', label: '立つ' }];
let acts = [], onAct = null;
const drawActs = () => { E.body.innerHTML = acts.map(a => `<button data-id="${esc(a.id)}" ${a.hidden ? 'hidden' : ''}>${icon(a.icon || a.id)}<span>${esc(a.label)}</span></button>`).join(''); };
export function body(actions = ACTIONS, fn) { if (!root) return; acts = (actions || ACTIONS).map(a => ({ ...a })); onAct = fn; drawActs(); E.body.hidden = false; }
export const bodyShow = on => { if (root) E.body.hidden = !on; };
/** 例：setAct('stand', { label: 'すわる', icon: 'sit' }) */
export function setAct(id, o) { const a = acts.find(z => z.id === id); if (!a || !root) return; Object.assign(a, o); drawActs(); }

// ---------------------------------------------------------------- お題と、その場のボタン（guide.js が呼ぶ）
let gKey = '', taskN = 0;
/** g = { goal, moves: [{ id, label, off, more, back }], busy, small } か null */
export function guide(g) {
  if (!root) return; const e = E.guide, k = g && (g.goal || g.moves.length) ? JSON.stringify(g) : ''; if (k === gKey) return; const was = gKey; gKey = k; e.hidden = !k; if (!k) { root.style.setProperty('--gh', '0px'); return; }
  const [p, q, box] = e.children, bar = (p, goal, tag) => { p.hidden = !goal; if (goal && p.dataset.t !== tag + goal) { p.dataset.t = tag + goal; p.innerHTML = `<b>${tag}</b><span>${br(goal)}</span>`; if (was) again(p); } }; bar(p, g.goal, g.ask ? '？' : 'お題'); bar(q, g.ask ? '' : g.also, 'こちらも'); p.classList.toggle('aux', !!g.small); e.classList.toggle('ask', !!g.ask);
  const list = JSON.stringify(g.moves); if (box.dataset.k !== list) { box.dataset.k = list; box.innerHTML = g.moves.map(m => `<button data-id="${esc(m.id)}" class="${m.back ? 'back ' : ''}${m.more ? 'more ' : ''}${m.lite ? 'lite' : ''}${m.aux ? ' aux' : ''}" ${m.off ? 'disabled' : ''}>${esc(m.label)}</button>`).join(''); } box.dataset.n = g.moves.length; e.classList.toggle('busy', !!g.busy);
  gH = e.offsetHeight + 6; root.style.setProperty('--gh', `${gH}px`); root.style.setProperty('--ph', `${p.offsetHeight + (q.hidden ? 0 : q.offsetHeight + 6)}px`);
}
let gH = 0; export const guideH = () => root && !E.guide.hidden ? gH : 0;
/** 選択肢を出している間（時間が止まる） */
export function ask(on) { if (!root || root.classList.contains('hb-asking') === !!on) return; root.classList.toggle('hb-asking', !!on); if (on) { zero(); sfx('pluck'); } }
export const guideShow = on => { if (root) root.classList.toggle('hb-noguide', !on); };
/** 新しいお題を、大きく出す */
export async function task(goal, sub = '', delay = 0) {
  if (!root) return; const n = ++taskN; if (delay) await wait(delay); if (n !== taskN) return; const e = E.task;
  e.innerHTML = `<div class="new"><em>お題</em><h2>${String(goal).split('、').map((s, i, a) => T(s + (i < a.length - 1 ? '、' : ''))).join('<br>')}</h2>${sub ? `<p>${br(sub)}</p>` : ''}</div>`; e.hidden = false; again(e); sfx('drum'); await wait(sub ? 2.4 : 1.7); if (n !== taskN) return; e.firstChild.classList.add('out'); await wait(0.25); if (n === taskN) e.hidden = true;
}
/** お題が終わった。n＝その間の失礼の回数 */
export function stamp(n = 0) { if (!root) return; const e = E.task, k = ++taskN; e.innerHTML = `<div class="done ${n ? 'hm' : ''}">${T('クリア！')}${n ? `<small>失礼 ${n}回</small>` : ''}</div>`; e.hidden = false; again(e); if (!n) sfx('correct'); wait(0.95).then(() => { if (k === taskN) e.hidden = true; }).catch(() => {}); }
/** 解説の札。時間を止めて、押したら進む。{ k:'ok'|'miss'|'soft', title, did, text } */
export function explain(o) {
  if (!root) return Promise.resolve(); hold(true);
  return promise(res => {
    const e = E.explain; e.innerHTML = `<div class="card ${o.k}" role="alertdialog" aria-label="解説"><b class="hd">${T(o.k === 'ok' ? '正解！' : o.k === 'soft' ? 'おしい！' : '失礼！')}</b>${o.did ? `<p class="did">${icon('x')}<span>${esc(o.did)}</span></p>` : ''}<p class="ok">${icon('ok')}<span>${esc(o.title)}</span></p><p class="why">${br(o.text)}</p>${o.how ? `<p class="how"><b>こうする</b>${br(o.how)}</p>` : ''}<button class="go">つづける</button></div>`;
    e.hidden = false; sfx(o.k === 'ok' ? 'correct' : 'awkward'); const born = performance.now(); e.querySelector('.go').focus?.({ preventScroll: true });
    e.onclick = () => { if (performance.now() - born < 350) return; click(); e.onclick = null; e.hidden = true; hold(false); res(); };
  });
}
/** 大きな効果の字。k＝'gag' ふざけた時・失敗 | 'nice' うまくいった時 */
let popN = 0;
export function pop(text, k = 'gag') { if (!root) return; const e = E.pop, n = ++popN; e.className = `hb-pop ${k}`; e.innerHTML = T(text); e.hidden = false; again(e.firstChild); if (k === 'nice') sfx('twinkle'); wait(1.25).then(() => { if (n === popN) e.hidden = true; }).catch(() => {}); }
/** 画面が、白く光る */
export function flash() { if (!root) return; const e = E.flash; e.hidden = false; again(e); wait(0.26).then(() => { e.hidden = true; }).catch(() => {}); }
/** ミニゲームの重ね絵（mini.js が中身を書く） */
export const miniLayer = () => root ? E.mini : null;
export const playing = on => { if (root) root.classList.toggle('hb-playing', !!on); };
/** 失礼があったら、すぐ見せる。{ did, right, soft } か、場面の終わりに気づかなかった事 { lost: [文] }。続いたら、順番に */
let slips = [], slipping = false;
export async function slip(o) {
  if (!root || slips.length > 3) return; slips.push(o); if (slipping) return; slipping = true;
  try {
    while (slips.length && root) {
      while (root?.classList.contains('hb-quiet')) await wait(0.15); const q = slips.shift(), e = E.slip; if (!root) return;
      e.innerHTML = q.good ? `<div class="card good"><b>よし！</b><p>${esc(q.good)}</p></div>` : q.lost ? `<div class="card lost"><b>見のがし</b><ul>${q.lost.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : `<div class="card ${q.soft ? 'soft' : ''}"><b>${q.soft ? 'おしい！' : '失礼！'}</b><p>${esc(q.did)}</p><p class="ok">${icon('ok')}<span>${esc(q.right)}</span></p></div>`;
      e.hidden = false; again(e.firstChild); sfx(q.soft || q.lost || q.good ? 'tap' : 'awkward'); await wait(q.good ? 1.3 : q.lost ? 2.6 : slips.length ? 2.1 : 3.2); if (root) e.hidden = true;
    }
  } catch (x) { if (x !== CANCEL) throw x; } finally { slipping = false; }
}

// ---------------------------------------------------------------- 言葉の一覧
let sayEnd = null;
/** list = [{ id, label }] か ['ありがとうございます', …]。とじたら null。開いている間も、上の3Dは見回せる */
export function phrases(list) {
  sayEnd?.(null);
  return promise(res => {
    const box = E.say, L = list.map(p => typeof p === 'string' ? { id: p, label: p } : p);
    box.innerHTML = `<div class="hb-sheet" role="group" aria-label="なんと言う？"><button class="hb-shut" data-x aria-label="やめる">${icon('down')}</button><div class="hb-words">${L.map((p, i) => `<button data-i="${i}">${esc(p.label ?? p.text)}</button>`).join('')}</div></div>`;
    box.hidden = false; root.classList.add('hb-talking');
    const born = performance.now();
    const end = sayEnd = v => { if (sayEnd !== end) return; sayEnd = null; box.hidden = true; root.classList.remove('hb-talking'); res(v); };
    tap(box.firstChild, 'button', b => { if (performance.now() - born < 180) return; click(); end(b.dataset.i ? L[+b.dataset.i].id : null); });
  });
}
/** 外から閉じる（場面が変わった時など） */
export const closePhrases = () => sayEnd?.(null);

// ---------------------------------------------------------------- 時計・字幕・心の声・場所
let nowT = null;
/** 0時からの分（18:32 = 1112）。null で消す */
export function clock(m) { nowT = m; if (!root) return; E.watch.hidden = m == null; if (m != null) { const t = hhmm(m), b = E.watch.firstChild; if (b.textContent !== t) b.textContent = t; } }

const readSec = s => Math.min(7, 1.3 + String(s).length * 0.115);
const VOICE = [[/あなた/, '#4a4038'], [/ミナト/, '#1f7a54'], [/講師|先生/, '#e3122d'], [/ソムリエ/, '#7a1735'], [/電話|店/, '#8a5a12']];
let lineT = null, innerT = null;
/** 人のせりふ（字幕）。sec を省くと、長さに合わせる。0 なら次まで出したまま */
export function line(who, text, sec = readSec(text)) {
  if (!root) return Promise.resolve(); lineT?.kill(); const e = E.line; if (!text) { e.hidden = true; return Promise.resolve(); }
  const c = VOICE.find(([r]) => r.test(who || ''))?.[1] || '#1d2f5e';
  e.innerHTML = `${who ? `<b style="--c:${c}">${esc(who)}</b>` : ''}<p><span>${br(text)}</span></p>`; e.className = `hb-line${!who || String(who).length > 6 ? ' low' : ''}`; e.hidden = false;
  const p = e.lastChild, rows = () => new Set([...(p.firstChild?.getClientRects?.() ?? [])].map(r => Math.round(r.top))).size; if (rows() > 2) { e.classList.add('sm'); if (rows() > 3) e.classList.add('xs'); } again(e); // 人の目をかくさない
  return sec ? promise(res => { const t = lineT = after(sec, () => { if (lineT === t) e.hidden = true; res(); }); const kill = t.kill; t.kill = () => { kill(); res(); }; }) : Promise.resolve();
}
/** 自分の心の声 */
export function inner(text, sec = readSec(text)) {
  if (!root) return Promise.resolve(); innerT?.kill(); const e = E.inner; if (!text) { e.hidden = true; return Promise.resolve(); }
  e.innerHTML = `<p>${br(text)}</p>`; e.hidden = false; e.classList.remove('out'); again(e);
  return promise(res => { const t = innerT = after(sec, () => { if (innerT === t) { e.classList.add('out'); after(0.4, () => { if (innerT === t) e.hidden = true; }); } res(); }); const kill = t.kill; t.kill = () => { kill(); res(); }; });
}
/** 場面が変わった時の大きな字。1行目が場所、2行目からは小さく（時刻など） */
export async function place(text, sec = 2.8) {
  if (!root) return; const e = E.place, [a, ...b] = String(text).split('\n');
  e.innerHTML = `<div><h2>${[...a].map((c, i) => `<i style="--i:${i}">${esc(c)}</i>`).join('')}</h2>${b.length ? `<p>${b.map(esc).join('<br>')}</p>` : ''}</div>`;
  e.classList.remove('out'); e.hidden = false; await wait(sec); e.classList.add('out'); await wait(0.45); e.hidden = true;
}

// ---------------------------------------------------------------- 暗転・緊張
export function fade(on = true, sec = 0.6) {
  if (!root) return Promise.resolve(); const f = E.fade; f.hidden = false; f.style.transition = 'none'; void f.offsetWidth; f.style.transition = `opacity ${sec}s linear`; f.style.opacity = on ? 1 : 0;
  return wait(sec).then(() => { if (!on && f.style.opacity === '0') f.hidden = true; });
}
/** 0〜1。緊張で、周りが暗くなる */
export function vignette(v) { if (!root) return; v = Math.max(0, Math.min(1, v)); E.vig.style.opacity = v; E.vig.classList.toggle('beat', v > 0.6); }

// ---------------------------------------------------------------- スマホ
let phoneEnd = null;
/** buttons = [{ id, label, kind:'main'|'sub'|'red' }] か文字。html の中の <button data-id="x"> でも返る。続けて呼ぶと、手に持ったまま画面だけ変わる */
export function phone({ title = '', html = '', buttons } = {}) {
  phoneEnd?.(null);
  return promise(res => {
    const e = E.phone, was = !e.hidden, bs = (buttons?.length ? buttons : [{ id: 'close', label: 'しまう' }]).map(b => typeof b === 'string' ? { id: b, label: b } : b);
    e.innerHTML = `<div class="hb-hold ${was ? 'still' : ''}"><div class="hb-fingers"><i></i><i></i><i></i><i></i></div><div class="hb-device" role="dialog" aria-label="スマホ"><div class="hb-stat"><b>${esc(hhmm(nowT) || '')}</b><i></i></div><h2>${esc(title)}</h2><div class="hb-page">${html}</div><div class="hb-pbtn">${bs.map((b, i) => `<button data-id="${esc(b.id)}" class="${b.kind || (i || bs.length === 1 ? 'sub' : 'main')}">${esc(b.label)}</button>`).join('')}</div></div><div class="hb-thumb"></div></div>`;
    e.hidden = false; const born = performance.now();
    const end = phoneEnd = v => { if (phoneEnd !== end) return; phoneEnd = null; res(v); setTimeout(() => { if (phoneEnd || e.hidden) return; e.firstChild?.classList.add('bye'); setTimeout(() => { if (!phoneEnd) e.hidden = true; }, 230); }, 40); };
    e.onclick = ev => { const b = ev.target.closest('[data-id]'); if (!b || b.disabled || performance.now() - born < 260) return; click(); end(b.dataset.id); };
  });
}

// ---------------------------------------------------------------- メニューの本
/** pages = [{ title, lead, items: [{ id, name, sub, price }] }]。料理名を押すと onPick(item, i)。onPick が 'close' を返すと、とじる。とじたら終わる */
export function menuView(pages, o = {}) {
  const onPick = typeof o === 'function' ? o : o.onPick;
  return promise(res => {
    const e = E.menu; let n = 0, busy = false;
    const page = p => typeof p === 'string' ? p : `<h2>${esc(p.title)}</h2>${p.lead ? `<p class="lead">${br(p.lead)}</p>` : ''}<ul>${(p.items || []).map((d, i) => { d = typeof d === 'string' ? { name: d } : d; return `<li><button data-i="${i}"><b>${esc(d.name)}</b>${d.price ? `<em>${esc(d.price)}</em>` : ''}${d.sub ? `<small>${esc(d.sub)}</small>` : ''}</button></li>`; }).join('')}</ul>`;
    e.innerHTML = `<div class="hb-book" role="dialog" aria-label="メニュー"><div class="hb-leaf"></div><nav><button data-k="-1" aria-label="前のページ">${icon('back')}</button><button data-k="x">とじる</button><button data-k="1" aria-label="次のページ">${icon('next')}</button></nav></div>`;
    const leaf = e.querySelector('.hb-leaf'), nav = [...e.querySelectorAll('nav button')];
    const draw = () => { leaf.innerHTML = `<div class="hb-paper">${page(pages[n])}<p class="no">${n + 1} ／ ${pages.length}</p></div>`; nav[0].disabled = n === 0; nav[2].disabled = n === pages.length - 1; };
    const turn = d => { const m = n + d; if (busy || m < 0 || m >= pages.length) return; busy = true; sfx('envelope'); const c = d > 0 ? 'next' : 'prev'; leaf.classList.add(c); setTimeout(() => { n = m; draw(); leaf.classList.replace(c, c + '2'); setTimeout(() => { leaf.classList.remove(c + '2'); busy = false; }, 170); }, 150); };
    draw(); e.hidden = false; const born = performance.now();
    const end = () => { e.hidden = true; e.onclick = null; res(); };
    let sx = null; leaf.onpointerdown = ev => { sx = ev.clientX; }; leaf.onpointerup = ev => { const d = sx === null ? 0 : ev.clientX - sx; sx = null; if (Math.abs(d) > 46) { leaf.dataset.sw = '1'; setTimeout(() => delete leaf.dataset.sw, 60); turn(d < 0 ? 1 : -1); } }; leaf.onpointercancel = () => { sx = null; };
    e.onclick = async ev => {
      if (performance.now() - born < 260 || leaf.dataset.sw) return; const k = ev.target.closest('[data-k]'), b = ev.target.closest('[data-i]');
      if (k) { if (k.dataset.k === 'x') { click(); end(); } else turn(+k.dataset.k); return; }
      if (!b) return; click(); leaf.querySelectorAll('.sel').forEach(z => z.classList.remove('sel')); b.classList.add('sel'); const it = pages[n].items[+b.dataset.i];
      if (await onPick?.(it, +b.dataset.i) === 'close') end();
    };
  });
}

// ---------------------------------------------------------------- 操作の説明・やめる
const SEEN = 'bureimono.hb.help3';
const art = s => `<svg viewBox="0 0 64 56" aria-hidden="true">${s}</svg>`;
const finger = (x, y) => `<g transform="translate(${x} ${y})"><path class="sk" d="M-5 22V2a4.500 4.500 0 0 1 9 0v9l7 2c3 1 4 3 4 6v9H1c-3 0-4-2-6-6z"/></g>`;
/** 操作の言葉。土台の動きに合わせて、進行役が変えてよい（1つ2行まで。7つで 320×568 に入る） */
export const HELP = [
  { t: 'お題', d: '画面の下に出る。2つ同時の時もある', a: art('<path class="kn" d="M6 14h52v28H6z"/><path class="ar" d="M14 28l8 8 18-17"/>') },
  { t: 'どうする？', d: 'マナーの分かれ道。時間が止まるので、ゆっくり選ぶ。解説も出る', a: art(`<path class="wh" d="M5 5h54v13H5zM5 21h54v13H5zM5 37h54v13H5z"/>${finger(44, 26)}`) },
  { t: '見回す', d: '画面を、指でなぞる。止めたまま待つと、よく見える', a: art(`<path class="ar" d="M8 16h48M8 16l7-6M8 16l7 6M56 16l-7-6M56 16l-7 6"/>${finger(32, 22)}`) },
  { t: '歩く', d: '左下の丸を、行きたい方へ', a: art('<circle class="rg" cx="32" cy="28" r="22"/><circle class="kn" cx="38" cy="19" r="10"/><path class="ar" d="M46 10l7-6M53 4h-7M53 4v7"/>') },
  { t: '自分でやる', d: 'スプーンなどは、光る線を指でなぞって動かす', a: art(`<path class="ar" d="M10 40C16 14 40 10 54 24"/>${finger(24, 26)}`) },
];
/** 最初の1回だけ出る。help(true) はいつでも */
export function help(force = false) {
  let seen = false; try { seen = !!localStorage.getItem(SEEN); } catch { /* 毎回出る */ }
  if (!root || (seen && !force) || !E.help.hidden) return Promise.resolve();
  hold(true);
  return promise(res => {
    const e = E.help; e.innerHTML = `<div class="hb-card" role="dialog" aria-label="操作の説明"><h2>${T('操作は、これだけ')}</h2><ul>${HELP.map(h => `<li>${h.a}<div><b>${esc(h.t)}</b><span>${esc(h.d)}</span></div></li>`).join('')}</ul><p class="warn">どれが正しいかは、選んだあとにわかります。</p><button class="hb-go">${force && seen ? 'もどる' : 'はじめる'}</button></div>`;
    e.hidden = false; const born = performance.now();
    e.onclick = ev => { if (!ev.target.closest('.hb-go') || performance.now() - born < 300) return; click(); try { localStorage.setItem(SEEN, '1'); } catch { /* 同じ */ } e.hidden = true; e.onclick = null; hold(false); res(); };
  });
}
function quit() {
  if (!E.quit.hidden) return; hold(true); const e = E.quit;
  e.innerHTML = `<div class="hb-card sm" role="alertdialog" aria-label="やめますか"><h2>${T('やめますか？')}</h2><p>${br(opt.quitText || '席を立つのも、勇気です。')}</p><button class="hb-go" data-k="no">つづける</button><button class="hb-out" data-k="yes">やめて、はじめの画面へ</button></div>`;
  e.hidden = false; const born = performance.now();
  e.onclick = ev => { const b = ev.target.closest('[data-k]'); if (!b || performance.now() - born < 300) return; click(); e.hidden = true; e.onclick = null; const f = opt.onQuit; hold(false); if (b.dataset.k === 'yes') f?.(); };
}

// ---------------------------------------------------------------- ふり返り
const NAME = { ok: 'できた', miss: 'やらかした', blind: '気づかなかった' };
const row = (k, label, text) => text ? `<div class="r ${k}"><b>${label}</b><p>${br(text)}</p></div>` : '';
const facts = i => row('did', i.state === 'miss' ? 'やったこと' : i.state === 'blind' ? 'じつは' : 'できたこと', i.state === 'ok' ? i.ok ?? i.did : i.did) + row('why', 'なぜ', i.why) + row('how', i.state === 'ok' ? 'コツ' : 'どうすれば', i.how) + (i.note ? `<p class="nt">${br(i.note)}</p>` : '');
/** 「次に覚えていたい3つ」に出す順。w（要所の強さ。無ければ2）が大きい物、本当にやった物、何回もやった物が先 */
const weigh = i => (i.w ?? 2) * 10 + (i.state === 'miss' ? 11 : 0) + Math.min(4, i.n ?? 1);
/**
 * 最後のふり返り。返り値 { act:'again'|'chapter'|'home', ch }。shot は画像のURLか canvas（なくてもよい）
 * 上から：呼び名と点 → 次に覚えていたい3つ → 気づかなかったこと（ふたを1つずつ） → 今日の道のり（場面ごとにたたんである。しぼれる）
 */
export function review(data) {
  return promise(res => {
    const e = E.review, d = { cause: '', chapters: [], ...data }, chs = d.chapters.map(c => ({ ...c, items: c.items || [] })).filter(c => c.items.length), all = chs.flatMap(c => c.items.map((i, n) => ({ ...i, ch: c, key: c.id + '/' + n }))), seen = all.filter(i => i.state !== 'none'), of = s => seen.filter(i => i.state === s);
    const score = d.score || { got: of('ok').length, all: seen.length }, blind = of('blind'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const best = [...of('miss'), ...blind].sort((a, b) => weigh(b) - weigh(a) || (a.clock ?? 0) - (b.clock ?? 0)).slice(0, 3), opened = new Set(best.filter(i => i.state === 'blind').map(i => i.key)); // 3つに出した物は、もう種明かしずみ
    const lids = blind.filter(i => !opened.has(i.key)), cls = i => i.state + (opened.has(i.key) ? ' seen' : ''), tip = i => [i.ch.name, hhmm(i.clock)].filter(Boolean).join('　');
    const big = (i, n) => `<li class="${cls(i)}" data-key="${esc(i.key)}"><button class="top" data-open="${esc(i.key)}" aria-expanded="false"><i class="no">${n + 1}</i><span class="hd"><small>${esc(tip(i))}</small><b class="ttl">${esc(i.title)}</b>${i.how ? `<span class="hw">${br(i.how)}</span>` : ''}<span class="mr">なぜ？${icon('down')}</span></span></button><div class="more"><div>${facts({ ...i, how: '' })}</div></div></li>`;
    const item = i => `<li class="${cls(i)}" data-key="${esc(i.key)}"><button class="top" data-open="${esc(i.key)}" aria-expanded="false"><i class="nd">${i.state === 'ok' ? icon('ok') : i.state === 'miss' ? icon('x') : '？'}</i><span class="hd"><small>${esc([hhmm(i.clock), NAME[i.state]].filter(Boolean).join('　'))}</small>${i.state === 'blind' ? '<b class="hid">？？？</b>' : ''}<b class="ttl">${esc(i.title)}</b></span>${icon('down')}</button><div class="more"><div>${facts(i)}</div></div></li>`;
    const pip = i => `<li class="${cls(i)}" data-pip="${esc(i.key)}"></li>`, one = chs.length === 1;
    const chap = c => { const its = all.filter(i => i.ch === c), on = its.filter(i => i.state !== 'none'), no = its.length - on.length;
      return `<section class="stop ${one ? 'open' : ''}" data-stop="${esc(c.id)}"><h3><button class="sec" data-sec="${esc(c.id)}" aria-expanded="${one}"><b>${esc(c.name)}</b>${on.length ? `<em>${on.filter(i => i.state === 'ok').length}<small>／${on.length}</small></em>` : ''}${icon('down')}</button></h3>
        <div class="bd"><ul>${on.map(item).join('')}</ul>${no ? `<p class="none">今回は数えていない要所が、あと${no}つ</p>` : ''}</div><div class="ft"><ol class="pips" aria-hidden="true">${on.map(pip).join('')}</ol><button class="only" data-ch="${esc(c.id)}">ここだけ練習</button></div></section>`; };
    const chip = (f, label, n) => n ? `<button data-f="${f}" aria-pressed="${f === 'all'}">${label}<b>${n}</b></button>` : '';
    e.innerHTML = `<div class="hb-scroll"><div class="hb-in">
      <div class="shot ${d.shot ? '' : 'nos'}"></div>
      <div class="head"><p class="lb">${score.got >= score.all && !d.cause ? '満点' : 'あなたの呼び名'}</p><h1>${T(d.title || '名もなき客')}</h1>${d.cause ? `<p class="cs"><span>${esc(d.cause)}</span></p>` : ''}
        <p class="sc"><b>教養</b><strong data-n="${score.got}">${reduce ? score.got : 0}</strong><span>／${score.all}</span></p>
        <p class="lg"><span class="ok">できた <b>${of('ok').length}</b></span><span class="miss">やらかした <b>${of('miss').length}</b></span><span class="blind">気づかなかった <b>${blind.length}</b></span></p></div>
      ${d.diary ? `<section class="diary"><h2>${esc(d.diary.title)}</h2>${d.diary.lines.map(t => `<p>${br(t)}</p>`).join('')}<small>――ミナトさんの日記より</small></section>` : ''}
      ${best.length ? `<section class="three"><h2>${T(`次に覚えていたい${best.length}つ`)}</h2><p class="ld">今日は、これだけ持って帰れば、だいじょうぶ。</p><ol>${best.map(big).join('')}</ol></section>` : ''}
      ${lids.length ? `<section class="secret"><h2>${T(opened.size ? 'ほかにも、あります' : '気づかなかったこと')}</h2><p class="ld">だれも言わなかっただけ。ふたを、あけてください。</p>
        <div class="dn" ${lids.length > 1 ? '' : 'hidden'}><button data-d="-1" aria-label="前のふた">${icon('back')}</button><p aria-live="polite"></p><button data-d="1" aria-label="次のふた">${icon('next')}</button></div><div class="deck"></div>
        ${lids.length > 1 ? '<button class="every">まとめてあけて、下で見る</button>' : ''}</section>` : blind.length || !seen.length ? '' : `<section class="secret"><h2>${T('気づかなかったこと 0')}</h2><p class="ld">全部見えていた。すこし、こわい。</p></section>`}
      ${chs.length ? `<section class="road" data-f="all"><h2>${T('今日の道のり')}</h2><div class="flt" role="group" aria-label="しぼる" ${seen.length ? '' : 'hidden'}>${chip('all', '全部', seen.length)}${chip('miss', NAME.miss, of('miss').length)}${chip('blind', NAME.blind, blind.length)}${chip('ok', NAME.ok, of('ok').length)}</div>${chs.map(chap).join('')}</section>` : ''}
      </div></div><footer><button class="home" data-act="home">はじめの画面へ</button><button class="re" data-act="again">もう一度、通しで</button></footer>`;
    const $ = q => e.querySelector(q), pic = $('.shot'); if (d.shot) { if (d.shot.nodeType) pic.append(d.shot); else { const im = new Image(); im.alt = '最後の場面'; im.src = d.shot; pic.append(im); } }
    e.hidden = false; const sc = $('.hb-scroll'); sc.scrollTop = 0;
    const st = $('strong'), t0 = performance.now(); if (!reduce) (function up(t) { const k = Math.min(1, Math.max(0, (t - t0 - 500) / 900)); st.textContent = Math.round(score.got * (1 - (1 - k) ** 3)); if (k < 1 && st.isConnected) requestAnimationFrame(up); })(t0);

    // ふた：1つずつ。あける → つぎのふた
    const deck = $('.deck'), dn = $('.dn'), every = $('.every'), road = $('.road'); let at = 0, sx = null, swiped = 0;
    const left = () => lids.filter(i => !opened.has(i.key)).length;
    const sync = () => {
      if (!deck) return; const n = left(), nx = deck.querySelector('.nx'), [b, p, f] = dn.children; b.disabled = at === 0; f.disabled = at === lids.length - 1; p.innerHTML = `<b>${at + 1}</b>／${lids.length}<small>${n ? `まだ、あと${n}つ` : '全部あけた'}</small>`;
      if (nx) { nx.textContent = n ? 'つぎのふた' : 'これで全部。つぎは、できます。'; nx.disabled = !n; } if (every && !n) { every.disabled = true; every.hidden = true; }
    };
    const deal = (n, dir = 0) => {
      at = n; const i = lids[n], on = opened.has(i.key), had = deck.contains(document.activeElement);
      deck.innerHTML = `<div class="cd ${cls(i)} ${on ? 'open' : ''} ${dir > 0 ? 'fw' : dir < 0 ? 'rv' : ''}" data-key="${esc(i.key)}"><button class="top" data-lid aria-expanded="${on}">${cloche}<span class="hd"><small>${esc(tip(i))}</small><b class="hid">？？？</b><b class="ttl">${esc(i.title)}</b></span></button><div class="more"><div>${facts(i)}<button class="nx"></button></div></div></div>`;
      sync(); if (had) deck.querySelector('.top').focus({ preventScroll: true });
    };
    const go = v => { const n = at + v; if (n < 0 || n >= lids.length) return; sfx('envelope'); deal(n, v); };
    const lis = k => e.querySelectorAll(`[data-key="${CSS.escape(k)}"]`);
    const reveal = (i, still) => { if (i.state !== 'blind' || opened.has(i.key)) return false; opened.add(i.key); lis(i.key).forEach(l => l.classList.add('seen')); e.querySelectorAll(`[data-pip="${CSS.escape(i.key)}"]`).forEach(l => l.classList.add('seen')); if (!still) { sfx(left() ? 'glass' : 'clear'); sync(); } return true; };
    const toggle = (l, on) => { l.classList.toggle('open', on); l.querySelector('.top').setAttribute('aria-expanded', on); };
    const fold = (s, on) => { s.classList.toggle('open', on); s.querySelector('.sec').setAttribute('aria-expanded', on); };
    const toRoad = () => road.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    const sift = f => { road.dataset.f = f; road.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f)); road.querySelectorAll('.stop').forEach(s => { const has = f === 'all' || !!s.querySelector(`li[data-key].${f}`); s.classList.toggle('off', !has); fold(s, f === 'all' ? one : has); }); };
    if (deck) {
      deal(0); deck.onpointerdown = ev => { sx = ev.clientX; }; deck.onpointercancel = () => { sx = null; };
      deck.onpointerup = ev => { const v = sx === null ? 0 : ev.clientX - sx; sx = null; if (Math.abs(v) > 46) { swiped = performance.now(); go(v < 0 ? 1 : -1); } };
    }
    e.onclick = ev => {
      if (performance.now() - t0 < 500 || swiped && performance.now() - swiped < 80) return; const b = ev.target.closest('button'); if (!b || b.disabled) return; const k = b.dataset;
      if (k.lid !== undefined) { const c = b.parentNode; if (!reveal(lids[at])) { if (c.classList.contains('open')) return; click(); } toggle(c, true); return; }
      if (b.classList.contains('nx')) { let n = at; do n = (n + 1) % lids.length; while (opened.has(lids[n].key) && n !== at); if (n !== at) { sfx('envelope'); deal(n, 1); } return; }
      if (k.d) return go(+k.d);
      if (k.open) { const i = all.find(z => z.key === k.open), l = b.closest('li'); if (!reveal(i)) click(); toggle(l, !l.classList.contains('open')); return; }
      if (b === every) { lids.forEach(i => reveal(i, true)); sfx('clear'); deal(at); sift('blind'); toRoad(); return; }
      if (k.f) { click(); sift(k.f); toRoad(); return; }
      if (k.sec) { click(); const s = b.closest('.stop'); fold(s, !s.classList.contains('open')); return; }
      const out = k.act ? { act: k.act } : k.ch ? { act: 'chapter', ch: k.ch } : null; if (!out) return;
      click(); e.onclick = null; e.hidden = true; e.innerHTML = ''; res(out);
    };
  });
}

// ---------------------------------------------------------------- 場面えらび
const plate = '<circle class="kn" cx="32" cy="29" r="17"/><circle cx="32" cy="29" r="10"/><path d="M7 8v11c0 3 5 3 5 0V8M9.500 20v28M55 8c-5 4-5 14-2 18h2zM55 26v22"/>';
const SIGN = {
  french: '<path class="kn" d="M4 45h56l-5 7H9z"/><path class="kn" d="M10 42c0-16 9-26 22-26s22 10 22 26z"/><path d="M18 36c1-7 4-11 9-13"/><circle class="gd" cx="32" cy="11" r="4.500"/>',
  italian: '<path class="gd" d="M12 31c0-11 9-17 20-17s20 6 20 17z"/><path d="M20 30c0-6 4-9 10-9M30 30c0-4 3-6 7-6M40 30c0-3 2-4 5-4"/><path class="kn" d="M5 31h54c-2 13-11 20-27 20S7 44 5 31z"/><path d="M47 17L58 4M51 5l-3 8c0 3 4 5 6 3l5-6"/>',
};
/**
 * どの店（コース）へ行くか。list = [{ id, name, sub, best: { got, all }, resume: 続きの場面の名前, soon: まだ遊べない, color, icon: SIGN の名前（無ければ id） }]
 * 返り値：コースの id／もどる null。遊べるコースが1つだけの時は、画面を出さずに、すぐその id を返す（だから、場面えらびで「もどる」を押した時は、呼び直さずに終わること）
 */
export function courses(list = []) {
  const on = list.filter(c => !c.soon); if (on.length < 2) return Promise.resolve(on[0]?.id ?? null);
  return promise(res => {
    const e = E.chap; e.innerHTML = `<div class="hb-scroll"><div class="hb-in"><button class="bk" data-k="back" aria-label="もどる">${icon('back')}</button>
      <h1>${T('本番モード')}</h1><p class="ld">今夜は、どの店へ行きますか。</p>
      <ul class="shops">${list.map(c => `<li><button data-id="${esc(c.id)}" ${c.soon ? 'disabled' : ''} ${c.color ? `style="--k:${esc(c.color)}"` : ''}>${art(SIGN[c.icon ?? c.id] ?? plate)}<span><b>${esc(c.name)}</b>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}<em>${c.soon ? '準備中' : c.resume ? `続きから：${esc(c.resume)}` : c.best?.all ? `これまでの教養 ${c.best.got}／${c.best.all}` : 'はじめて'}</em></span>${icon(c.soon ? 'lock' : 'next')}</button></li>`).join('')}</ul></div></div>`;
    e.hidden = false; e.querySelector('.hb-scroll').scrollTop = 0; const born = performance.now();
    e.onclick = ev => { const b = ev.target.closest('button'); if (!b || b.disabled || performance.now() - born < 300) return; click(); e.onclick = null; e.hidden = true; res(b.dataset.id ?? null); };
  });
}
/**
 * list = [{ id, name }]、prog = { full: 一度通したか, resume: 続きの場面の id, best: { got, all }, ch: { id: { done, got, all } }, name: コースの名前, lead: 説明の文 }
 * 返り値：通し { ch: null }／続きから { ch, resume: true }／場面だけ { ch, only: true }／もどる null
 */
export function chapters(list, prog) {
  return promise(res => {
    const e = E.chap, p = { ch: {}, ...prog }, re = list.find(c => c.id === p.resume), free = c => !!(p.full || p.ch?.[c.id]?.done), some = list.some(free), MIN = { home: 2, door: 2, order: 3, meal: 5, trouble: 2, exit: 2 }; let rb = 0; try { rb = +localStorage.getItem('bureimono.hb.rhythm') || 0; } catch { /* 同じ */ }
    e.innerHTML = `<div class="hb-scroll"><div class="hb-in"><button class="bk" data-k="back" aria-label="もどる">${icon('back')}</button>
      <h1>${T('本番モード')}</h1>${p.name ? `<p class="nm"><span>${esc(p.name)}</span></p>` : ''}<p class="ld">${br(p.lead ?? '家から店を出るまで、はじめてのデート。\nボタンには、わなもまじっています。')}</p>
      ${p.me ? `<fieldset class="me"><legend>あなたは？</legend>${[['m', '男性'], ['f', '女性']].map(([k, t]) => `<button type="button" data-me="${k}" aria-pressed="${p.me.get() === k}">${t}</button>`).join('')}<small></small></fieldset>` : ''}
      ${p.rhythm ? `<button class="big rt" data-k="rhythm"><b>リズムでマナー</b><small>短いミニゲームを5つ。約1分${rb ? `　最高 ${rb}点` : ''}</small></button><h2 class="or">じっくり、デートをやりきる</h2>` : ''}
      ${re ? `<button class="big" data-k="resume"><b>続きから</b><small>${esc(re.name)}</small></button><button class="mid" data-k="full">最初から、通しで</button>` : `<button class="big" data-k="full"><b>通しで遊ぶ</b><small>${p.best ? `これまでの教養 ${p.best.got}／${p.best.all}` : `${esc(p.name ?? 'フランス料理のコース')}を、最後まで`}　約15分</small></button>`}
      ${re && p.best ? `<p class="best">これまでの教養 <b>${p.best.got}</b>／${p.best.all}</p>` : ''}
      <section class="course"><h2>${p.rhythm ? '場面をひとつだけ' : '場面だけの練習'}</h2>${some || p.rhythm ? '' : '<p class="why">一度通すと、ひらきます。先に見せると、本番になりません。</p>'}<ol>${list.map((c, i) => { const q = p.ch?.[c.id], on = free(c) || p.rhythm; return `<li><button data-ch="${esc(c.id)}" ${on ? '' : 'disabled'}><i>${i + 1}</i><b>${esc(c.name)}</b>${on ? q?.all ? `<em>${q.got}／${q.all}</em>` : `<em class="mn">約${MIN[c.id] ?? 3}分</em>` : `<em class="lk">${icon('lock')}<span>${some ? '通しで、ここを終えると' : 'まだ'}</span></em>`}</button></li>`; }).join('')}</ol></section></div></div>`;
    const you = () => { const s = e.querySelector('.me small'); if (s) s.textContent = `今夜の相手：ミナトさん（${p.me.get() === 'f' ? '男性' : '女性'}）`; e.querySelectorAll('[data-me]').forEach(b => b.setAttribute('aria-pressed', b.dataset.me === p.me.get())); }; you();
    e.hidden = false; e.querySelector('.hb-scroll').scrollTop = 0; const born = performance.now();
    e.onclick = ev => { const b = ev.target.closest('button'); if (!b || b.disabled || performance.now() - born < 300) return; click(); if (b.dataset.me) { p.me.set(b.dataset.me); you(); return; } const k = b.dataset.k; e.onclick = null; e.hidden = true; res(k === 'back' ? null : k === 'rhythm' ? { ch: 'rhythm', only: true } : k === 'full' ? { ch: null } : k === 'resume' ? { ch: re.id, resume: true } : { ch: b.dataset.ch, only: true }); };
  });
}
