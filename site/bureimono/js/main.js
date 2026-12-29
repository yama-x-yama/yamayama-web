// 進行：選択画面 → ステージ → 結果
import { THREE } from './toon.js';
import { R, S, cam, view, start, cancelAll, CANCEL, wait, snapshot, dropHands, glide, step, draw } from './core.js';
import * as U from './ui.js';
import { audio } from './audio.js';
import * as ST from './stage.js';
import * as P from './people.js';
import { faceAt } from './card.js';

// 遊べるステージ。足すときは、ここと js/title.js の表に書く
// 遊べるステージ（できて、確かめたものだけ）。選んだ時に、そのステージだけを読む
const STAGES = ['giri', 'sushi', 'hatsumode', 'onsen', 'restaurant', 'interview', 'train', 'wedding', 'office', 'nomikai', 'italian', 'soshiki', 'sushi-en', 'shrine-en', 'shogatsu', 'buffet', 'ryokan-en', 'mimai', 'ramen-en', 'webmeet', 'taxi', 'yakiniku', 'izakaya-en', 'denwa', 'hikkoshi', 'baby', 'taxi-en', 'hoji', 'ramen', 'soba', 'golf', 'tea-en', 'elevator', 'shinchiku', 'meeting', 'ochakai', 'izakaya', 'nabe', 'gift', 'kanreki', 'sotsugyo', 'reunion', 'shichigosan', 'fireworks', 'sumaho'], LIST = {};
const load = async k => (LIST[k] ??= (await import(`./stage-${k}.js`)).default);
const { C: W } = ST, qs = new URLSearchParams(location.search);
if (qs.has('sheet')) window.requestAnimationFrame = () => 0;
else if (qs.has('bg')) { // 裏のタブで試すとき用：画面の更新を自分で進め、pick に書いた選択肢を自動で押す
  window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 33);
  document.head.insertAdjacentHTML('beforeend', '<style>*,*::before{transition:none!important;animation-duration:.01s!important;animation-delay:0s!important}</style>');
  if (qs.get('pick')) { const t = setInterval(() => { const b = [...document.querySelectorAll('.opts button,#spots button')].find(x => x.textContent.includes(qs.get('pick')) && !x.closest('.done')); if (b) { clearInterval(t); setTimeout(() => b.click(), 300); } }, 80); }
}

// ---------------------------------------------------------------- 右上の小窓：スタジオで見ている講師
const st = { s: new THREE.Scene(), c: new THREE.PerspectiveCamera(34, 1, 0.1, 9), d: P.makeSensei({ keep: true }), glad: 0 };
{ const h = new THREE.HemisphereLight(0xffffff, 0xd9b08a, 1.7), l = new THREE.DirectionalLight(0xffffff, 1.8); l.position.set(-2, 3, 4); st.s.add(h, l, st.d.root); st.s.background = new THREE.Color(0xffd21f); st.c.position.set(0, 1.62, 2.0); st.c.lookAt(0, 1.7, 0); }
let rage = 0, shown = 0, shooting = false, busy = false;
const K = k => new THREE.Color(k), skin = [K(0xf3c49b), K(0xff4a35)], back = [K(0xffd21f), K(0xff2a2a)];
function studio() {
  const r = U.wipeRect(); if (!r) return;
  shown += (rage - shown) * 0.08; const k = Math.min(1, shown / 100), d = st.d, now = performance.now();
  d.o.skin.color.lerpColors(...skin, k * k); st.s.background.lerpColors(...back, k * k);
  d.mood = st.glad > 0 ? 'happy' : k > 0.72 ? 'angry' : k > 0.38 ? 'glare' : 'calm'; st.glad -= 0.016;
  d.root.rotation.z = Math.sin(now / (k > 0.6 ? 45 : 600)) * 0.025; d.update(0.016);
  const y = view.H - r.y - r.h; R.setScissorTest(true); R.setScissor(r.x, y, r.w, r.h); R.setViewport(r.x, y, r.w, r.h);
  R.render(st.s, st.c); R.setScissorTest(false); R.setViewport(0, 0, view.W, view.H);
}
const raw = R.render.bind(R);
R.render = (s, c) => { raw(s, c); if (s === S && !busy && !shooting && !R.getRenderTarget()) { busy = true; studio(); busy = false; } };
const photo = () => { shooting = true; try { return snapshot(1080, 1500); } finally { shooting = false; } };

// やらかした瞬間の写真（講師の顔よりおもしろい場面だけ、動きの途中で撮る）。y は見せたい所の高さ 0〜1
W.pic = y => { W.shot = faceAt(photo(), view.H * y, view.W, view.H); };

// ---------------------------------------------------------------- 1回の遊び
const WORD = {
  jp: { ok: ['お見事！', 'ていねい！', '満点！', 'さすが！'], gag: '珍エンド！', late: '時間切れ', clear: '生還！！' },
  en: { ok: ['PERFECT!', 'POLITE!', 'SMOOTH!', 'NICE ONE!'], gag: 'WEIRD ENDING!', late: 'Too slow', clear: 'SURVIVED!!' },
};
/** ありえない選択肢（odd）は、遊ぶたびに1つだけ。珍エンドは3回に1回くらい */
const deal = l => { const odd = l.filter(o => o.odd); if (!odd.length) return l; const want = window.G.want, g = odd.filter(o => o.gag), n = odd.filter(o => !o.gag), from = g.length && Math.random() < 0.33 ? g : n, one = odd.find(o => o.t === want) ?? (want && odd.find(o => o.t.includes(want))) ?? from[Math.random() * from.length | 0]; return l.filter(o => !o.odd || o === one); };
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const music = q => { audio.setTempo(1); if (q?.bgm) audio.bgm(q.bgm); else if (rage >= 45) audio.bgm('rage', { level: Math.min(1, (rage - 45) / 50) }); else audio.bgm('polite'); };
const addRage = v => { rage = Math.max(0, Math.min(100, rage + v)); U.setGauge(rage); };

async function play(sg, from = 0) {
  const Q = sg.scenes, w = WORD[sg.lang], clock = m => { const t = sg.at + m; return `${(t / 60 | 0) % 24}:${String(t % 60).padStart(2, '0')}`; };
  U.setLang(sg.lang); U.setCalm(sg.calm); ST.use(sg); rage = shown = 0; U.setGauge(0); U.show('#hud'); if (qs.has('rage')) addRage(+qs.get('rage')); let oks = 0; const misses = [];
  const end = (type, e, q) => ({ type, calm: !!sg.calm, stage: sg.name, lang: sg.lang, quiet: sg.quiet, span: sg.span, where: sg.where, minutes: Math.max(1, q.min + (Math.random() * 5 | 0)), cause: e.cause, name: e.name, shot: e.shot ?? null, misses, oks, total: Q.length });
  for (let i = from; i < Q.length; i++) {
    const q = Q[i]; window.G.sceneIndex = i; U.setPlace(sg.name, q.time ?? clock(q.min)); ST.lights(q.light ?? sg.light ?? 'day'); music(q); await ST.go(q.place); ST.relax(); await q.setup?.();
    let o, label;
    if (q.kind === 'mini') { o = await q.play(); label = q.h; }
    else {
      const spot = q.kind === 'spot', list = spot ? deal(q.spots) : shuffle(deal(q.opts)), time = Math.max(4.4, 7.6 - i * 0.2) + (list.length > 3 ? 0.8 : 0) + (sg.slack ?? 0) + (q.slack ?? 0) + (sg.calm ? 5 + (q.q + list.map(x => x.t).join('')).length * 0.1 : 0); // calm：読む時間を、字の数だけ足す
      const n = await (spot ? U.chooseSpot(q.q, list, time) : U.choose(q.q, list.map(x => x.t), time)); o = n < 0 ? { ng: q.late, late: 1 } : list[n]; label = n < 0 ? w.late : list[n].t;
    }
    U.hush(); W.shot = null; await o.act?.(); U.hush();
    if (o.gag) { const shot = W.shot ?? photo(); U.flash('#fff', 1); U.show('#hud', false); await U.stamp(w.gag, 1.1); return end('gag', { ...o.gag, shot }, q); }
    const good = async v => { oks++; st.glad = 1; audio.play('correct'); addRage(v); if (sg.calm && !q.twist && tip(q)) { dropHands().catch(() => {}); await why(q, w.ok[i % 4]); return; } await U.stamp(w.ok[i % 4], 0.62); await dropHands(); };
    const tip = q => { const l = (q.opts ?? q.spots ?? []).map(x => x.ng?.teach).filter(Boolean); return q.teach ?? l.sort((a, b) => l.filter(x => x === b).length - l.filter(x => x === a).length)[0]; };
    const why = async (q, head) => { const t = tip(q); U.caption(t, q.note ?? (q.opts ?? q.spots ?? []).find(x => x.ng?.teach === t && x.ng.note)?.ng.note, { ok: 1, head }); await U.tapOr(Infinity); U.caption(null); }; // 正解の時も、わけを見せて、押すまで待つ
    // どう答えても正解の場面：まず「正解」を見せてから、いちゃもんを付けた人が怒られる。時間切れの時は、正解の表示なし
    if (q.twist) { if (o.late) { await dropHands(); oks++; addRage(-12); } else { await good(-12); await wait(0.25); } await q.after(); }
    else if (o.ok) await good(-5);
    else {
      const g = o.ng, pt = g.pt * (sg.mild ?? 1), last = rage + pt >= 100, s = { teach: g.teach, note: g.note, spot: g.spot, photo: 1, snap: photo, last };
      misses.push({ q: q.h, did: label, teach: g.teach.replace(/\n/g, sg.lang === 'en' ? ' ' : ''), note: g.note ?? '' });
      wait(1.1).then(() => addRage(pt), () => {}); await ST.scold(s); const shot = W.shot ?? s.shot;
      if (last) { ST.forget(); U.show('#hud', false); await ST.blast(qs.get('blast')); return end('dead', { ...g, shot }, q); }
      music(q);
    }
    q.clean?.(); W.self.root.visible = false; sg.after?.(); ST.relax();
  }
  U.show('#hud', false); audio.bgm(null); audio.play(sg.quiet ? 'result' : 'clear'); await U.stamp(sg.quiet ? '無事に終了' : w.clear, 0.9); await sg.finale(); const shot = photo(); await wait(0.6); U.hush();
  return end('clear', { ...sg.clear[misses.length ? 0 : 1], shot }, { min: Q.at(-1).min + 5 });
}
/** 図鑑：全部のステージの呼び名 */
/** 図鑑の一覧。js/names.js は tools/names.mjs が作る */
const names = async () => (await import('./names.js')).default.flatMap(([stage, lang, quiet, l]) => l.map(([name, cause, type]) => ({ name, cause, type, stage, lang, quiet: !!quiet })));

// ---------------------------------------------------------------- はじまり
let begun; const ready = new Promise(r => { begun = r; });
// 読みこみ中の幕。長引いた時や失敗した時は「もう一度」を出す（だまって止まらないように）
const veil = on => { const l = U.$('#load'); clearTimeout(veil.h); clearTimeout(veil.t); if (on) { l.hidden = false; l.style.opacity = 1; veil.t = setTimeout(stuck, 15000); } else { l.style.opacity = 0; veil.h = setTimeout(() => { l.hidden = true; }, 350); } };
const stuck = () => { const l = U.$('#load'), en = LIST[qs.get('stage')]?.lang === 'en' || document.querySelector('#hud')?.lang === 'en'; clearTimeout(veil.h); l.hidden = false; l.style.opacity = 1; l.innerHTML = `<p>${en ? 'This is taking too long.' : '読みこみに、時間がかかっています'}<br><br><button class="plate">${en ? 'Try again' : 'もう一度'}</button></p>`; l.querySelector('button').onclick = () => location.reload(); };
const fetched = async k => { const h = setTimeout(() => veil(1), 500); try { const s = await load(k); if (!U.$('#load').hidden) veil(0); return s; } finally { clearTimeout(h); } };
async function run() {
  veil(1);
  start(); ST.buildCommon();
  // 看板の字：Dela の全部のファイルを待つ（あとから字がとどいても、3Dの看板は、かき直さないため）。回線が遅い時は、3秒で先に進む。ほかの読みこみは、いっしょに進める
  const fonts = Promise.race([Promise.allSettled([...[...document.fonts].filter(f => /Dela/.test(f.family)).map(f => f.load()), document.fonts.load('900 20px Zen', '無礼者')]), new Promise(r => setTimeout(r, 3000))]);
  const [{ title }, { result, initZukan, progress }] = await Promise.all([import('./title.js').catch(e => { console.error(e); return { title: async () => {} }; }), import('./result.js')]); initZukan?.(names);
  const only = qs.get('stage'); if (only) await load(only); await fonts;
  for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, () => audio.unlock(), true);
  veil(0);
  let id = only ?? 'giri'; if (qs.has('sheet')) ST.use(await load(id)); begun(); if (qs.has('spots')) return; let skip = qs.has('q'), from = +qs.get('q') || 0, first = true;
  for (;;) {
    try {
      if (!skip) { ST.off(); const t = qs.has('hb') && first ? { stage: 'restaurant' } /* 前の「本番モード」のリンク */ : await title({ skipIntro: !first, motion: true, ready: STAGES, progress: progress() }); id = STAGES.includes(t?.stage) ? t.stage : 'giri'; first = false; }
      const r = await play(await fetched(id), from); from = 0; U.show('#hud', false); skip = await result(r) === 'again';
    } catch (e) { if (e !== CANCEL) { console.error(e); throw e; } }
    cancelAll(); U.abortAsk();
  }
}
window.G = { want: qs.get('pick'), ST, C: W, U, view, LIST, get stage() { return ST.stage(); }, step, draw, R, S, cam, get rage() { return rage; }, set rage(v) { rage = v; U.setGauge(v); } };
run().catch(e => { console.error(e); stuck(); });
if (qs.has('sheet')) ready.then(() => import(qs.has('spots') ? '../tools/spots.js' : '../tools/sheet.js'));
if (qs.has('bot')) ready.then(() => import('../tools/bot.js'));
