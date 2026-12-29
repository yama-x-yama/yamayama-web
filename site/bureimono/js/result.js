// 結果の画面、投稿、記録、図鑑
import { $, panel, icon } from './ui.js';
import { audio } from './audio.js';
import { card, causeOf, fontsReady, lived } from './card.js';

const INSTAGRAM = 'https://www.instagram.com/fortune_teller_your_day/'; // 名前が変わったら、ここだけ直す
const GAMES = 'https://yamaxyama.com/games/';
const TAG = { jp: '#無礼者マナーサバイバル', en: '#JapanManners' };
const HALLELUJA_SEC = 11; // ハレルヤは1回きりの曲。終わったら結果の曲へ
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const kind = d => d.quiet && d.type === 'dead' ? 'やらかし' : KIND[d.lang === 'en' ? 'en' : 'jp'][d.type]; // quiet：お葬式のように「死因」と言わないステージ
const KIND = { jp: { dead: '死因', gag: '珍エンド', clear: '結末' }, en: { dead: 'Cause', gag: 'Weird ending', clear: 'Ending' } };
const TX = {
  jp: { fresh: 'あたらしい呼び名！', best: '最長記録！', again: 'もう1回', x: 'Xに投稿', save: '画像を保存・送る', title: 'ステージをえらぶ', zukan: '呼び名の図鑑', score: (n, ok, top) => `${n}問中 <b>${ok}</b>問 正解　最長 <b>${top}</b>分`, miss: '今日まちがえたマナー', did: 'やった', right: '正しくは', next: 'つぎは恥をかかないために', more: 'マナーをもっと知る', games: 'ほかのゲームで遊ぶ', foot: 'マナーは家や地域によって違います。<br>制作：yama × yama.', hold: '画像を長押しして保存してね', saved: '保存しました', name: '呼び名',
    praise: { dead: 'まちがいの記録なし。それで、どうしてこうなった。', gag: 'マナーは完ぺき。人としては、なぞ。', clear: 'まちがい0件。もう、あなたが講師です。' } },
  en: { fresh: 'NEW TITLE!', best: 'NEW RECORD!', again: 'TRY AGAIN', x: 'Post on X', save: 'Save or share image', title: 'Pick a stage', zukan: 'Your titles', score: (n, ok, top) => `<b>${ok}</b> of ${n} correct, best <b>${top}</b> min`, miss: 'What you got wrong', did: 'You', right: 'Do this', next: 'Before your trip', more: 'More manners', games: 'More games', foot: 'Manners differ by place and people.<br>Made by yama × yama.', hold: 'Press and hold the image to save it', saved: 'Saved', name: 'I am',
    praise: { dead: 'No mistakes on record. So how did this happen?', gag: 'Perfect manners. Questionable life choices.', clear: 'Zero mistakes. You are the teacher now.' } },
};

// ---------------------------------------------------------------- 記録
const KEY = 'bureimono.record';
let memo = { best: {}, names: {} }; // 保存できない時も、開いている間は覚えておく
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) memo = { best: d.best || {}, names: d.names || {} }; } catch { /* 保存なしで遊べる */ }
  return memo;
}
const keyOf = (stage, name) => stage === '義実家' || !stage ? name : `${stage}/${name}`; // はじめのステージだけは、前からの記録に合わせて名前だけ
function record({ stage, minutes, name: n, cause, type }) {
  const name = keyOf(stage, n), d = load(), old = d.best[stage], fresh = !Object.hasOwn(d.names, name), best = old !== undefined && minutes > old;
  d.best[stage] = Math.max(old ?? 0, minutes); d.names[name] ??= { cause, type };
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* 同じ */ }
  return { fresh, best, top: d.best[stage] };
}

// ---------------------------------------------------------------- 投稿の文
/** Xの数え方：日本語は2、英数字は1、URLは23。280まで */
export const weight = s => [...s.replace(/https?:\/\/\S+/g, 'x'.repeat(23))].reduce((n, c) => { const k = c.codePointAt(0); return n + (k <= 0x10ff || (k >= 0x2000 && k <= 0x200d) || (k >= 0x2010 && k <= 0x201f) || (k >= 0x2032 && k <= 0x2037) ? 1 : 2); }, 0);
const here = () => location.origin + location.pathname;
export function postText(d) {
  const l = d.lang ?? 'jp', t = TX[l], c = l === 'en' ? ': ' : '：', dot = l === 'en' ? '.' : '。';
  const head = d.type === 'clear' && !d.misses?.length && l === 'jp' ? `${d.stage}で全問正解しました` : lived(d);
  const make = cause => `${head}${dot}\n${kind(d)}${c}${cause}\n${t.name}${c}${d.name}\n\n${TAG[l]}\n`;
  let cause = causeOf(d);
  while (weight(make(cause) + here()) > 280 && cause.length > 2) cause = cause.slice(0, -2) + '…';
  return make(cause);
}
export const postUrl = d => 'https://x.com/intent/post?text=' + encodeURIComponent(postText(d) + here());

// ---------------------------------------------------------------- 結果
const line = s => esc(s).replace(/\n/g, ''); // ゲーム中のテロップ用の改行は、ここでは使わない
const miss = t => m => `<li><h4>${esc(m.q)}</h4><p class="ng"><b>${t.did}</b><span>${line(m.did)}</span></p>${m.teach ? `<p class="ok"><b>${t.right}</b><span>${line(m.teach)}</span></p>` : ''}${m.note ? `<small>${line(m.note)}</small>` : ''}</li>`;

export async function result(data) {
  const d = { type: 'dead', misses: [], ...data }; d.cause = causeOf(d);
  const box = $('#result'), rec = record(d), l = d.lang ?? 'jp', t = TX[l];
  await fontsReady(d);
  const cv = card(d), text = postText(d), alt = text.split('\n\n')[0].replace(/\n/g, l === 'en' ? '. ' : '。').replace(/。。/g, '。').replace(/\.\. /g, '. ');
  // 押した瞬間に送れるように、先にファイルにしておく（iPhone は間があくと断る）
  let file = null;
  const ready = new Promise(r => cv.toBlob(b => { if (b) file = new File([b], 'bureimono.png', { type: 'image/png' }); r(); }, 'image/png'));

  box.dataset.type = d.type; box.classList.toggle('calm', !!d.calm); box.lang = l === 'en' ? 'en' : 'ja'; last = d.stage;
  box.innerHTML = `<div class="in">
    <img class="shot" width="1080" height="1350" alt="${esc(alt)}" src="${cv.toDataURL('image/jpeg', 0.93)}">
    <div class="body">
      ${rec.fresh || rec.best ? `<p class="news">${rec.fresh ? `<b>${t.fresh}</b>` : ''}${rec.best ? `<b class="r">${t.best}</b>` : ''}</p>` : ''}
      <div class="btns">
        <button class="again" data-do="again">${t.again}</button>
        <a class="x" href="${esc(postUrl(d))}" target="_blank" rel="noopener">${t.x}</a>
        <button class="img" data-do="save">${t.save}</button>
      </div>
      <p class="sub"><button data-do="title">${t.title}</button><button data-do="zukan">${t.zukan}</button></p>
      <p class="score">${t.score(d.total, d.oks ?? 0, rec.top)}</p>
      <h3>${t.miss}</h3>
      ${d.misses.length ? `<ul class="fix">${d.misses.map(miss(t)).join('')}</ul>` : `<p class="praise">${t.praise[d.type]}</p>`}
      <h3>${t.next}</h3>
      <div class="links"><a href="${INSTAGRAM}" target="_blank" rel="noopener">${t.more}<small>Instagram</small></a><a href="${GAMES}" target="_blank" rel="noopener">${t.games}<small>yama × yama.</small></a></div>
      <p class="mini">${t.foot}</p>
    </div></div>`;
  box.hidden = false; box.scrollTop = 0;

  let next;
  if (d.quiet) audio.bgm('result'); else if (d.type === 'clear') { audio.bgm('halleluja', { restart: true }); next = setTimeout(() => audio.bgm('result'), HALLELUJA_SEC * 1000); } else if (d.type === 'dead') audio.bgm('doom'); // ぶっ飛びの曲を、切らずに続ける
  else { audio.play('result'); audio.bgm('result'); }

  const born = performance.now();
  const go = await new Promise(res => {
    box.onclick = e => {
      const b = e.target.closest('[data-do]'), k = b?.dataset.do;
      if (!k || performance.now() - born < 350) return; // 連打のいきおいで進まないように
      audio.play('tap');
      if (k === 'save') save(b); else if (k === 'zukan') dispatchEvent(new Event('zukan')); else res(k);
    };
  });
  box.onclick = null; clearTimeout(next); box.hidden = true; box.innerHTML = '';
  return go;

  async function save(b) {
    if (!file) await ready;
    if (!file) { say(b, t.hold); return; }
    const pack = { files: [file], text: text + here() };
    if (navigator.canShare?.(pack)) {
      try { await navigator.share(pack); return; } catch (e) { if (e.name === 'AbortError') return; } // やめただけ
    }
    const url = URL.createObjectURL(file), a = document.createElement('a');
    a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    say(b, t.saved);
  }
  function say(b, s) { const old = t.save; b.textContent = s; setTimeout(() => { b.textContent = old; }, 2200); }
}

// ---------------------------------------------------------------- 図鑑
let last = '義実家'; // さっき遊んだステージを開いておく
/** all = [{ name, cause, type, stage, lang }]。まだ出ていないものは「？？？」 */
export function zukan(all) {
  const { names } = load(), has = z => Object.hasOwn(names, keyOf(z.stage, z.name)), got = all.filter(has).length, groups = [...new Set(all.map(z => z.stage))], en = all.find(z => z.stage === last)?.lang === 'en';
  const li = z => has(z) ? `<li data-type="${esc(z.type)}"><b>${esc(z.name)}</b><small>${kind(z)}${z.lang === 'en' ? ': ' : '：'}${esc(z.cause || '')}</small></li>` : `<li class="no"><b>${z.lang === 'en' ? '???' : '？？？'}</b></li>`;
  const p = panel(`<div class="zk"><h2>${icon('book')}${TX[en ? 'en' : 'jp'].zukan}</h2><p class="count"><b>${got}</b>／${all.length}</p>
    ${groups.map(g => { const l = all.filter(z => z.stage === g); return `<details ${g === last ? 'open' : ''}><summary>${esc(g)}<span>${l.filter(has).length}／${l.length}</span></summary><ul>${l.map(li).join('')}</ul></details>`; }).join('')}
    <p class="mini">${en ? 'Every mistake earns a title.' : got === all.length ? '全部集まりました。もう、どこへも呼ばれません。' : got ? 'まちがえるほど、集まります。' : 'まずは1回、やらかしてみよう。'}</p></div>`);
  if (en) p.querySelector('[data-close]').textContent = 'Close';
  p.scrollTop = 0;
  return p;
}
/** 射的の札用：{ id: { got, all, clear } }。got = 集めた呼び名の数、clear = 生きて帰ったことがある */
export async function progress() {
  const { names } = load(), list = (await import('./names.js')).default;
  return Object.fromEntries(list.map(([stage, , , l, id]) => { const g = l.filter(z => Object.hasOwn(names, keyOf(stage, z[0]))); return [id, { got: g.length, all: l.length, clear: g.some(z => z[2] === 'clear') }]; }));
}
export function initZukan(getAll) { addEventListener('zukan', async () => zukan(await getAll())); }
