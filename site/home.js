// トップページの動き。JavaScript がなくても、扉のリンク、アプリ、ゲームはすべて読める。
(() => {
  'use strict';
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (selector, from = document) => from.querySelector(selector);
  const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];
  const ease = (value, or) => CSS.supports('transition-timing-function', value) ? value : or;
  const SPRING = ease('linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1.004 83.8%,1)', 'cubic-bezier(.3,1.45,.5,1)');
  const BOUNCE = ease('linear(0,.25 18%,1 36%,.72 48%,.65 54%,.72 61%,1 73%,.93 82%,1 91%,.99,1)', 'ease-in');

  // ───── 導入：kajiyama と yamasaki が左右から来てぶつかり、× が生まれる。
  //        名字の残り（kaji と saki）が画面の外へ出て yama × yama. になり、
  //        その × が画面の四隅まで伸びて、最初の画面を4つに割る。
  const doors = $('#doors'), word = $('.word');
  let ending = null;
  async function intro() {
    if (ending) return;
    root.classList.add('intro');
    root.classList.remove('told');
    scrollTo({ top: 0, behavior: 'instant' });
    const stage = document.createElement('div'), skip = document.createElement('button');
    stage.className = 'in';
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = '<div class="in-white"></div>';
    Object.assign(skip, { type: 'button', className: 'in-skip', textContent: root.lang === 'ja' ? 'スキップ' : 'Skip' });
    document.body.append(stage, skip);

    let over = false;
    const quit = new AbortController();
    const end = ending = () => {
      if (over) return;
      over = true;
      ending = null;
      quit.abort();
      if (document.activeElement === skip) $('.bar-mark').focus({ preventScroll: true });
      root.classList.add('told');
      root.classList.remove('intro', 'is-on');
      stage.remove();
      skip.remove();
      try { sessionStorage.setItem('yxy-intro', '1'); } catch {}
      tick();
    };
    // どこを押しても、スクロールしても、キーを押しても飛ばせる。
    for (const type of ['pointerdown', 'wheel', 'touchmove', 'keydown']) {
      addEventListener(type, event => { if (event.key !== 'Tab' && event.key !== 'Shift') end(); }, { signal: quit.signal, passive: true });
    }
    // 向きが変わったら終える。スマホのアドレス欄の出入りで高さだけが変わるのは、続ける。
    const width = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== width) end(); }, { signal: quit.signal });

    // 文字の幅で動きを決めるので、フォントを待つ。届かなければ、1.5秒で始める。
    if (document.fonts) await Promise.race([document.fonts.load('700 80px Outfit', 'kajiyamasaki×').catch(() => {}), new Promise(done => setTimeout(done, 1500))]);
    await new Promise(requestAnimationFrame);
    if (over) return;

    const white = $('.in-white', stage);
    white.innerHTML = '<i class="in-bar"></i><i class="in-bar"></i><span class="in-n in-a"><i>kaji</i>yama</span><span class="in-n in-x"><b>×</b></span><span class="in-n in-b">yama<i>saki</i><u>.</u></span>';
    const [a, x, b] = $$('.in-n', white), bars = $$('.in-bar', white);
    const kaji = $('i', a), saki = $('i', b), dot = $('u', b), star = $('b', x);
    root.classList.add('is-on');

    // 行き先は、本物の見出し。1em を単位にして測る。
    const box = doors.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    const size = parseFloat(getComputedStyle(word).fontSize), rects = [...word.children].map(el => el.getBoundingClientRect());
    const wy = rects[0].width / size, high = rects[0].height / size;
    a.style.fontSize = b.style.fontSize = x.style.fontSize = '100px';
    const wk = kaji.offsetWidth / 100, ws = saki.offsetWidth / 100;
    // × の見た目の中心と大きさ（行の箱の中心とはずれている）
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = '700 100px Outfit,sans-serif';
    const ink = ctx.measureText('×'), up = ink.fontBoundingBoxAscent ?? 100, down = ink.fontBoundingBoxDescent ?? 26;
    const kx = (high * 100 / 2 + (up - down) / 2 - (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2) / 100;
    const glyph = (ink.actualBoundingBoxRight + ink.actualBoundingBoxLeft) / 100;
    const mid = (ink.actualBoundingBoxRight - ink.actualBoundingBoxLeft) / 200;
    const near = (rects[1].left - rects[0].right) / size + mid, far = (rects[2].left - rects[1].left) / size - mid;

    const cx = box.left + box.width / 2, cy = box.top + box.height / 2, tall = W < H * .8;
    // big：yama × yama の文字の大きさ。small：名前が全部入る大きさ
    const big = tall ? Math.min(W * .92 / (wy + .26), H * .3) : Math.min(W * .435 / (near + wy), H * .5);
    const small = tall ? Math.min(W * .9 / (wk + wy), H * .2) : W * .455 / (Math.max(near + wk, far + ws) + wy);
    const row = tall ? .66 : 0, wide = tall ? .82 : 0;
    a.style.fontSize = b.style.fontSize = x.style.fontSize = big + 'px';
    const at = (left, top, fs, lean = 0) => `translate(${left}px,${top}px) scale(${fs / big}) skewX(${lean}deg)`;
    // 名前が並んだところ。apart は、ぶつかって離れる前の寄り（1 で並びの位置）
    const namesA = (apart = 1) => tall
      ? [cx - (wk + wy) * small / 2 + wk * small, cy - (kx + wide * apart) * small, small]
      : [cx - (near * apart + wy) * small, cy - kx * small, small];
    const namesB = (apart = 1) => tall
      ? [cx - (wy + ws) * small / 2, cy - (kx - wide * apart) * small, small]
      : [cx + far * apart * small, cy - kx * small, small];
    const pairA = [tall ? cx - (wy + .26) * big / 2 : cx - (near + wy) * big, cy - (kx + row) * big, big];
    const pairB = [tall ? cx - (wy + .26) * big / 2 : cx + far * big, cy - (kx - row) * big, big];
    const cross = fs => [cx - mid * fs, cy - kx * fs, fs];
    const home = i => [rects[i].left, rects[i].top, size];

    const HIT = 560, THIN = 1060, ZOOM = 1420, FLY = 2240, SPLIT = 2320, DONE = 2990;
    const run = (el, frames, delay, duration, easing) => el.animate(frames.map(frame => typeof frame === 'string' ? { transform: frame } : frame), { delay, duration, easing, fill: 'both', composite: 'replace' });
    const chain = (el, steps) => {
      // 前の動きの終わりを次の始まりにして、1本の時間の流れにつなぐ。
      const frames = [], total = DONE;
      for (const [time, transform, easing] of steps) frames.push({ offset: time / total, transform, easing: easing ?? 'linear' });
      if (frames[0].offset > 0) frames.unshift({ ...frames[0], offset: 0, easing: 'linear' });
      return el.animate(frames, { duration: total, fill: 'both' });
    };
    const RUSH = 'cubic-bezier(.45,.2,.85,.6)', GO = 'cubic-bezier(.72,0,.12,1)';
    const outside = tall ? H * .5 : 0;
    const fromA = at(-(wy + .1) * small, namesA()[1] - outside, small, 16), fromB = at(W + .1 * small, namesB()[1] + outside, small, 16);
    chain(a, [[80, fromA, RUSH], [HIT, at(...namesA(.12), 4), SPRING], [ZOOM, at(...namesA()), GO], [ZOOM + 560, at(...pairA)], [FLY, at(...pairA), GO], [DONE - 60, at(...home(0))], [DONE, at(...home(0))]]);
    chain(b, [[80, fromB, RUSH], [HIT, at(...namesB(.12), 4), SPRING], [ZOOM, at(...namesB()), GO], [ZOOM + 560, at(...pairB)], [FLY, at(...pairB), GO], [DONE - 60, at(...home(2))], [DONE, at(...home(2))]]);
    chain(x, [[0, at(...cross(small))], [ZOOM, at(...cross(small)), GO], [ZOOM + 560, at(...cross(big))], [FLY, at(...cross(big)), GO], [DONE - 60, at(...home(1))], [DONE, at(...home(1))]]);
    // ぶつかった所から × が回りながら飛び出し、拡大のときにもう半回転する（× は半回転しても同じ形）。
    star.style.transformOrigin = `${mid}em ${kx}em`;
    chain(star, [[HIT, 'rotate(-180deg) scale(0)', SPRING], [HIT + 700, 'rotate(0deg) scale(1)'], [ZOOM, 'rotate(0deg) scale(1)', GO], [ZOOM + 560, 'rotate(180deg) scale(1)'], [DONE, 'rotate(180deg) scale(1)']]);
    // 拡大で画面の外へ出るぶんに、もう少し勢いを足す。
    const push = tall ? .3 : .5;
    run(kaji, ['translateX(0)', `translateX(${-push}em)`], ZOOM, 560, GO);
    run(saki, ['translateX(0)', `translateX(${push}em)`], ZOOM, 560, GO);
    for (const el of [kaji, saki]) run(el, [{ opacity: 1 }, { opacity: 0 }], ZOOM + 560, 1, 'linear');
    run(dot, [{ transform: 'translateY(-3em)', opacity: 0, offset: 0 }, { opacity: 1, offset: .08 }, { transform: 'none', opacity: 1, offset: 1 }], ZOOM + 280, 500, BOUNCE);

    // × の2本の線が、文字の × から四隅へ伸びる。同じ線が、扉のあいだの黒い帯になる。
    const gap = parseFloat(getComputedStyle(doors).getPropertyValue('--gap')) || 24, angle = Math.atan2(box.height, box.width) * 180 / Math.PI;
    const long = Math.hypot(box.width, box.height) + gap * 4, arm = glyph * big * 1.2, thick = .13 * big;
    bars.forEach((bar, i) => {
      const turn = i ? -1 : 1;
      bar.style.cssText = `width:${long}px;height:${gap}px`;
      const pose = (length, height, deg) => `translate(${cx - long / 2}px,${cy - gap / 2}px) rotate(${turn * deg}deg) scale(${length / long},${height / gap})`;
      run(bar, [pose(arm * .4, thick * .6, 45), pose(long, gap, angle)], SPLIT, DONE - SPLIT - 50, 'cubic-bezier(.8,0,.18,1)');
      run(bar, [{ opacity: 0 }, { opacity: 1 }], SPLIT, 1, 'linear');
    });
    // 白い紙が、画面いっぱいから扉の枠まで縮む。
    const inset = (t, r, bt, l) => `inset(${t}px ${r}px ${bt}px ${l}px)`;
    run(white, [{ clipPath: inset(0, 0, 0, 0) }, { clipPath: inset(box.top, W - box.right, H - box.bottom, box.left) }], SPLIT, DONE - SPLIT, 'cubic-bezier(.8,0,.18,1)');
    setTimeout(() => stage.classList.add('is-thin'), THIN);
    setTimeout(() => skip.remove(), SPLIT);
    setTimeout(end, DONE);
  }
  if (root.classList.contains('intro')) {
    if (still.matches) root.classList.remove('intro');
    else intro();
  }

  // ───── 最初の画面：扉の絵を1枚ずつ替える。替わる扉のほうへ、× が少し傾く。
  const pin = $('.top-pin'), stop = $('.doors-stop');
  const reels = ['games', 'apps', 'shops'].map(name => ({ name, door: $('.door-' + name), slides: $$('.door-' + name + ' .slide') }));
  let turn = 0, playing = !still.matches, onScreen = true, ticking = 0;
  function change() {
    const reel = reels[turn++ % reels.length], from = reel.slides.findIndex(slide => slide.classList.contains('is-on'));
    const old = reel.slides[from], next = reel.slides[(from + 1) % reel.slides.length], image = $('img', next);
    if (image && !(image.complete && image.naturalWidth)) return; // まだ届いていない絵は飛ばす
    doors.dataset.lean = reel.name;
    next.classList.add('is-new');
    reel.door.style.setProperty('--ink', next.style.getPropertyValue('--ink') || '#fff');
    next.addEventListener('animationend', () => {
      old.classList.remove('is-on');
      next.classList.add('is-on');
      next.classList.remove('is-new', 'is-next');
      prepare(reel);
    }, { once: true });
  }
  // 次に出る1枚だけを、先に読んでおく。
  function prepare({ slides }) {
    slides[(slides.findIndex(slide => slide.classList.contains('is-on')) + 1) % slides.length].classList.add('is-next');
  }
  // 導入の間は数えない。終わってから3秒で、最初の1枚が替わる。
  function tick() {
    clearInterval(ticking);
    if (playing && onScreen && !document.hidden && !root.classList.contains('intro')) ticking = setInterval(() => {
      // 選んでいる間、開いている間は替えない。
      if (!root.classList.contains('intro') && !doors.matches('.is-open') && !$('.door:hover,.door:focus-visible', doors)) change();
    }, 3000);
  }
  if (!still.matches) {
    stop.hidden = false;
    stop.addEventListener('click', () => {
      playing = !playing;
      const label = stop.getAttribute('aria-label');
      stop.setAttribute('aria-label', stop.dataset.play);
      stop.dataset.play = label;
      $('path', stop).setAttribute('d', playing ? 'M6 4V16M14 4V16' : 'M6 4L16 10L6 16Z');
      if (!playing) doors.removeAttribute('data-lean');
      tick();
    });
    // 2枚目の絵は、ほかの読み込みが終わってから取りに行く。
    const rest = () => { reels.forEach(prepare); tick(); };
    if (document.readyState === 'complete') rest(); else addEventListener('load', rest, { once: true });
    document.addEventListener('visibilitychange', tick);
    new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; tick(); }).observe(pin);
  }

  // ───── スクロールすると、扉が四方へ開く。
  if (!still.matches) {
    let asked = 0;
    const open = () => {
      asked = 0;
      const top = pin.parentElement, way = top.offsetHeight - pin.offsetHeight;
      const at = Math.min(1, Math.max(0, (scrollY - top.offsetTop + parseFloat(getComputedStyle(pin).top || 0)) / way / .82));
      pin.style.setProperty('--open', at.toFixed(4));
      doors.classList.toggle('is-open', at > .015);
    };
    const ask = () => { asked ||= requestAnimationFrame(open); };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    open();
  }

  // ───── Games とお店の扉は、押すと画面いっぱいに開いてから移る。
  for (const door of $$('.door-games,.door-shops')) door.addEventListener('click', event => {
    if (still.matches || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    doors.classList.add('is-going');
    door.classList.add('is-gone');
    setTimeout(() => { location.href = door.href; }, 380);
  });
  addEventListener('pageshow', event => {
    if (event.persisted) { doors.classList.remove('is-going'); $$('.is-gone', doors).forEach(door => door.classList.remove('is-gone')); }
  });

  // ───── Apps：名前を選ぶと、× が開いて次のステージに替わる。
  const reel = $('.reel'), apps = $$('.app', reel), tabs = $$('.tabs a'), boards = $('#boards');
  const sports = $$('.sport'), picks = $$('.sports a'), pause = $('.now-stop');
  const plain = event => !(event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
  const mark = (links, index) => links.forEach((link, i) => i === index ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current'));
  let app = 0, sport = 0, wiping = 0, opening = 0, pitch = null;

  function showApp(index, animate = true) {
    const from = apps[app], to = apps[index];
    if (from !== to) from.classList.remove('is-on', 'is-new');
    apps.forEach(el => el.classList.toggle('is-old', animate && el === from && el !== to));
    app = index;
    to.classList.remove('is-new');
    void to.offsetWidth;
    to.classList.add('is-on');
    to.classList.toggle('is-new', animate);
    mark(tabs, index);
    clearTimeout(wiping);
    wiping = setTimeout(() => from.classList.remove('is-old'), 700);
    if (to === boards) openBoards(animate); else { clearTimeout(opening); pitch?.then(it => it.visible(false)); }
  }
  // 作戦ボードは、「作戦 × 動画」を見せてから、ステージごとピッチに替わる。
  function openBoards(animate) {
    pitch ??= import('/home-boards.js?v=1').then(({ createPitch }) => {
      const it = createPitch($('.pitch'), $('.now-name'), { ja: root.lang === 'ja', still: still.matches });
      return it;
    });
    clearTimeout(opening);
    boards.classList.remove('is-open');
    if (animate && !still.matches) boards.classList.remove('is-live');
    pitch.then(async it => {
      await it.show(sports[sport].id);
      it.visible(true);
      if (boards.classList.contains('is-live')) return;
      opening = setTimeout(() => boards.classList.add('is-live', 'is-open'), animate && !still.matches ? 1150 : 0);
    }).catch(() => { pitch = null; });
  }
  function showSport(index) {
    sport = index;
    sports.forEach((el, i) => el.classList.toggle('is-on', i === index));
    mark(picks, index);
    const pick = picks[index], bar = pick.parentElement;
    if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: pick.offsetLeft - (bar.clientWidth - pick.offsetWidth) / 2, behavior: still.matches ? 'instant' : 'smooth' });
    pitch?.then(it => it.show(sports[index].id));
  }
  const remember = id => history.replaceState(history.state, '', '#' + id);
  tabs.forEach((tab, i) => tab.addEventListener('click', event => {
    if (!plain(event)) return;
    event.preventDefault();
    if (i !== app) showApp(i, !still.matches);
    remember(apps[i].id);
  }));
  picks.forEach((pick, i) => pick.addEventListener('click', event => {
    if (!plain(event)) return;
    event.preventDefault();
    showSport(i);
    remember(sports[i].id);
  }));
  pause.hidden = still.matches;
  pause.addEventListener('click', () => pitch?.then(it => {
    it.play(!it.playing);
    const label = pause.textContent;
    pause.textContent = pause.dataset.play;
    pause.dataset.play = label;
  }));
  // スマホでは、ステージを横にはらっても替わる。
  let touch = null;
  reel.addEventListener('touchstart', event => { touch = event.touches.length === 1 && event.target.closest('.stage') && !event.target.closest('.sports') ? event.touches[0] : null; }, { passive: true });
  reel.addEventListener('touchend', event => {
    if (!touch) return;
    const x = event.changedTouches[0].clientX - touch.clientX, y = event.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(x) < 56 || Math.abs(x) < Math.abs(y) * 1.6) return;
    const next = app + (x < 0 ? 1 : -1);
    if (apps[next]) showApp(next, !still.matches);
  }, { passive: true });

  // ───── Games：帯に触れると開く。触る画面では、1回目で開き、2回目で紹介へ移る。
  const strips = $$('.strip'), wide = matchMedia('(min-width: 1100px)');
  const openStrip = strip => strips.forEach(el => el.classList.toggle('is-on', el === strip));
  for (const strip of strips) {
    let was = true;
    strip.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse' && wide.matches) openStrip(strip); });
    strip.addEventListener('pointerdown', () => { was = strip.classList.contains('is-on'); }, true);
    strip.addEventListener('focusin', () => { if (wide.matches) openStrip(strip); });
    strip.addEventListener('click', event => {
      if (!wide.matches || !event.detail || was) return;
      event.preventDefault();
      openStrip(strip);
    });
  }

  // ───── #rugbyboard のようなリンクで来たら、その競技やアプリ、ゲームを開いておく。
  // 印の場所は隠れていたり途中にあったりするので、その区切りの先頭が見える所を、止まる位置にする。
  function land(target, section) {
    target.style.scrollMarginTop = target.getBoundingClientRect().top - section.getBoundingClientRect().top + 'px';
    target.scrollIntoView({ behavior: 'instant' });
  }
  function follow() {
    const id = decodeURIComponent(location.hash.slice(1));
    const which = sports.findIndex(el => el.id === id), index = which < 0 ? apps.findIndex(el => el.id === id) : apps.indexOf(boards);
    if (index >= 0) {
      if (which >= 0) showSport(which);
      showApp(index, false);
      land(which >= 0 ? sports[which] : apps[index], $('#apps'));
      return true;
    }
    const strip = strips.find(el => el.id === id);
    if (!strip) return false;
    openStrip(strip);
    if (wide.matches) land(strip, $('#games'));
    return true;
  }
  showSport(0);
  if (!follow()) {
    showApp(0, false);
    // はじめて見えたときに、言葉が左右から来て画面が飛び出す。
    if (!still.matches && window.IntersectionObserver) {
      const seen = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        apps[app].classList.add('is-new', 'is-first');
      }, { threshold: .45 });
      seen.observe(reel);
    }
  }
  addEventListener('hashchange', follow);

  // ───── お品書きの見本。はじめて見えたときに一度だけ5言語をめくって見せ、はじめの言語に戻る。
  const langs = $$('.menu-langs button'), pages = $$('.menu-page');
  let flipping = 0;
  function speak(lang) {
    const old = $('.menu-page.is-on'), next = pages.find(page => page.lang === lang);
    langs.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === lang)));
    if (old === next) return;
    pages.forEach(page => { page.classList.remove('is-new', 'is-on'); page.classList.toggle('is-old', page === old); });
    next.classList.add('is-on', 'is-new');
  }
  $('.menu-langs').hidden = false;
  langs.forEach(button => button.addEventListener('click', () => { clearInterval(flipping); speak(button.dataset.lang); }));
  if (!still.matches && window.IntersectionObserver) {
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      let i = 0;
      flipping = setInterval(() => {
        i += 1;
        speak(langs[i % langs.length].dataset.lang);
        if (i === langs.length) clearInterval(flipping);
      }, 1000);
    }, { threshold: .7 });
    seen.observe($('.menu-phone'));
  }

  // ───── About：スクロールに合わせて、2つの名前が yama で重なる。
  const names = $('.names');
  if (!still.matches) {
    let asked = 0;
    const meet = () => {
      asked = 0;
      const top = names.getBoundingClientRect().top / innerHeight;
      if (top > 1.2 || top < -.6) return;
      const at = Math.min(1, Math.max(0, (1 - top) / .56));
      names.style.setProperty('--meet', (1 - (1 - at) ** 2.2).toFixed(4));
    };
    const ask = () => { asked ||= requestAnimationFrame(meet); };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    meet();
  }

  // フッターの「はじめの動きをもう一度見る」
  for (const button of $$('[data-replay]')) {
    if (still.matches) continue;
    button.hidden = false;
    button.addEventListener('click', intro);
  }
})();
