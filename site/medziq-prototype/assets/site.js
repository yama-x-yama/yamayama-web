/* medziq. 公式サイト プロトタイプ — 操作と動き
   情報とリンクは、このスクリプトが動かなくても読めるように組んでいます（JSなしでは手順は縦並び、動画は標準の再生ボタン）。 */
(() => {
  const d = document;
  const root = d.documentElement;
  root.classList.add('js'); // <head> でも付けている（最初の描画からタブの形にするため）
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ヘッダー：スクロールしたら境界線 */
  const header = d.querySelector('[data-header]');
  const onScrollHeader = () => header && header.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* スマホのメニュー：リンクを選んだら閉じる */
  d.querySelectorAll('details.menu').forEach((m) => {
    m.addEventListener('click', (e) => { if (e.target.closest('a')) m.removeAttribute('open'); });
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && m.open) { m.removeAttribute('open'); m.querySelector('summary').focus(); } });
  });

  /* ---------- ファーストビューの動画 ----------
     通常：画面に入っている間だけ、無音で繰り返し再生（ボタンで止められる。止めたら勝手には再開しない）
     動きを減らす設定：自動では動かさず、押したときだけ1回再生 */
  d.querySelectorAll('[data-hero-video]').forEach((fig) => {
    const video = fig.querySelector('video');
    const btn = fig.querySelector('[data-play]');
    const label = btn.querySelector('[data-label]');
    video.removeAttribute('controls');
    let userPaused = false;
    let visible = false;
    const auto = () => fig.hasAttribute('data-autoplay') && !reduce.matches;
    const set = (state) => {
      fig.dataset.state = state;
      label.textContent = btn.dataset['label' + state[0].toUpperCase() + state.slice(1)];
    };
    const play = () => { const p = video.play(); if (p && p.catch) p.catch(() => set('idle')); };
    const sync = () => {
      video.loop = auto();
      if (!auto()) { if (!video.paused) video.pause(); return; }
      if (visible && !userPaused) play(); else if (!video.paused) video.pause();
    };
    set('idle');
    btn.addEventListener('click', () => {
      if (!video.paused && !video.ended) { userPaused = true; video.pause(); return; }
      userPaused = false;
      if (video.ended) video.currentTime = 0;
      play();
    });
    video.addEventListener('play', () => set('playing'));
    video.addEventListener('pause', () => { if (!video.ended) set(video.currentTime > 0 && userPaused ? 'paused' : 'idle'); });
    video.addEventListener('ended', () => set('ended'));
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; sync(); }, { threshold: 0.25 }).observe(video);
    }
    reduce.addEventListener('change', sync);
    d.addEventListener('visibilitychange', () => { if (d.hidden && !video.paused) video.pause(); else sync(); });
  });

  /* ---------- ファーストビューの製品画面：スクロールに合わせて起き上がる（PCのみ） ---------- */
  const stage = d.querySelector('[data-stage]');
  if (stage) {
    const mq = matchMedia('(min-width: 900px)');
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!mq.matches || reduce.matches) { stage.style.setProperty('--p', 1); return; }
      const r = stage.getBoundingClientRect();
      const p = clamp((innerHeight * 1.05 - r.top) / (innerHeight * 0.7), 0, 1);
      stage.style.setProperty('--p', (p * p * (3 - 2 * p)).toFixed(4));
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', update);
    reduce.addEventListener('change', update);
    update();
  }

  /* ---------- スクロールで現れる（情報は最初からHTMLにあり、動きを減らす設定では何もしない） ---------- */
  if ('IntersectionObserver' in window) {
    const groups = ['.section-title', '.section-intro', '.f-index > li', '.chapter-head', '.row-text', '.row-fig', '.duo-text', '.duo-full', '.duo-zoom', '.row-note', '.quote', '.avail > *'];
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    d.querySelectorAll(groups.join(',')).forEach((el) => {
      const sibs = el.parentElement ? [...el.parentElement.children].filter((c) => c.matches(groups.join(','))) : [el];
      el.style.setProperty('--d', Math.min(sibs.indexOf(el), 4) * 80 + 'ms');
      el.classList.add('reveal');
      io.observe(el);
    });
  }

  /* ---------- ライトボックス：実画面を拡大、Escapeで戻る ---------- */
  const lb = d.querySelector('[data-lightbox]');
  let opener = null;
  if (lb) {
    const img = lb.querySelector('img');
    const cap = lb.querySelector('[data-lb-cap]');
    const actual = lb.querySelector('[data-lb-actual]');
    const setActual = (on) => { lb.classList.toggle('is-actual', on); actual.setAttribute('aria-pressed', String(on)); };
    d.addEventListener('click', (e) => {
      const t = e.target.closest('[data-zoom]');
      if (!t) return;
      opener = t;
      img.src = t.dataset.src;
      img.alt = t.dataset.alt || '';
      img.width = +t.dataset.w || 0; img.height = +t.dataset.h || 0;
      cap.textContent = t.dataset.cap || t.dataset.alt || '';
      setActual(false);
      lb.showModal();
      lb.querySelector('[data-lb-close]').focus();
    });
    lb.querySelector('[data-lb-close]').addEventListener('click', () => lb.close());
    actual.addEventListener('click', () => setActual(!lb.classList.contains('is-actual')));
    img.addEventListener('click', () => setActual(!lb.classList.contains('is-actual')));
    lb.addEventListener('click', (e) => { if (e.target === lb || e.target.classList.contains('lb-stage')) lb.close(); });
    lb.addEventListener('close', () => { img.removeAttribute('src'); if (opener) opener.focus(); opener = null; });
  }

  /* ---------- 4つの手順：720px以上でタブ、未満は縦に順番に読む ---------- */
  const walk = d.querySelector('[data-walk]');
  if (walk) {
    const list = walk.querySelector('.walk-tabs');
    const tabs = [...list.querySelectorAll('.walk-tab')];
    const panels = tabs.map((t) => d.getElementById(t.dataset.target));
    let current = 0;
    const select = (i, focus) => {
      current = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => {
        const on = k === current;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[k].classList.toggle('is-active', on);
      });
      if (focus) tabs[current].focus();
      updateZoom();
    };
    const enable = () => {
      walk.classList.add('is-tabs');
      list.setAttribute('role', 'tablist');
      list.setAttribute('aria-orientation', matchMedia('(min-width: 1024px)').matches ? 'vertical' : 'horizontal');
      tabs.forEach((t, k) => {
        t.setAttribute('role', 'tab');
        t.setAttribute('aria-controls', panels[k].id);
        panels[k].setAttribute('role', 'tabpanel');
        panels[k].setAttribute('aria-labelledby', t.id);
      });
      select(current, false);
    };
    const disable = () => {
      walk.classList.remove('is-tabs');
      list.removeAttribute('role');
      tabs.forEach((t, k) => {
        ['role', 'aria-controls', 'aria-selected'].forEach((a) => t.removeAttribute(a));
        t.removeAttribute('tabindex');
        ['role', 'aria-labelledby'].forEach((a) => panels[k].removeAttribute(a));
        panels[k].classList.remove('is-active');
      });
      updateZoom();
    };
    tabs.forEach((t, k) => t.addEventListener('click', () => { stopAuto(); select(k, false); }));
    list.addEventListener('keydown', (e) => {
      if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(e.key)) stopAuto();
      const map = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (e.key in map) { e.preventDefault(); select(current + map[e.key], true); }
      else if (e.key === 'Home') { e.preventDefault(); select(0, true); }
      else if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
    });
    /* 手順へのリンク（#step-…）で該当タブを開く */
    const openFromHash = () => {
      const k = panels.findIndex((p) => '#' + p.id === location.hash);
      if (k >= 0 && walk.classList.contains('is-tabs')) select(k, false);
    };
    addEventListener('hashchange', openFromHash);
    const mqTabs = matchMedia('(min-width: 720px)');
    const applyMode = () => (mqTabs.matches ? enable() : disable());
    mqTabs.addEventListener('change', applyMode);
    matchMedia('(min-width: 1024px)').addEventListener('change', () => walk.classList.contains('is-tabs') && enable());

    /* ---------- PCだけ：スクロールに合わせて、講義PDFの全体から肺循環・体循環の行へ寄せる ---------- */
    const zoom = walk.querySelector('[data-scrollzoom]');
    const mqDesk = matchMedia('(min-width: 1024px)');
    let ticking = false;
    function setCrop(el, x, y, s) { el.style.setProperty('--x', x); el.style.setProperty('--y', y); el.style.setProperty('--w', s); }
    function updateZoom() {
      if (!zoom) return;
      const [tx, ty, ts] = zoom.dataset.target.split(',').map(Number);
      const active = walk.classList.contains('is-tabs') && current === 0 && mqDesk.matches && !reduce.matches;
      if (!active) { setCrop(zoom, tx, ty, ts); return; }
      const r = walk.getBoundingClientRect();
      const vh = innerHeight;
      const p = clamp((vh * 0.85 - r.top) / (vh * 0.6), 0, 1);
      const e = p * p * (3 - 2 * p);
      setCrop(zoom, (tx * e).toFixed(4), (ty * e).toFixed(4), (1 + (ts - 1) * e).toFixed(4));
    }
    addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; updateZoom(); });
    }, { passive: true });
    addEventListener('resize', updateZoom);
    reduce.addEventListener('change', updateZoom);
    mqDesk.addEventListener('change', updateZoom);
    /* 自動で次の手順へ（タブ表示・画面内・操作前だけ）。触れたら止まり、以後は自分のペースで読める */
    function stopAuto() { walk.classList.remove('is-auto', 'is-paused'); }
    list.addEventListener('animationend', (e) => {
      if (e.animationName !== 'walkbar' || !walk.classList.contains('is-auto')) return;
      select(current + 1, false);
    });
    const pause = (on) => walk.classList.toggle('is-paused', on);
    let inView = false, hover = false;
    const syncPause = () => pause(!inView || hover || d.hidden);
    walk.addEventListener('pointerenter', () => { hover = true; syncPause(); });
    walk.addEventListener('pointerleave', () => { hover = false; syncPause(); });
    walk.addEventListener('focusin', () => stopAuto());
    d.addEventListener('visibilitychange', syncPause);
    if ('IntersectionObserver' in window && !reduce.matches) {
      walk.classList.add('is-auto', 'is-paused');
      new IntersectionObserver((es) => { inView = es[0].isIntersecting; syncPause(); }, { threshold: 0.35 }).observe(walk);
      reduce.addEventListener('change', () => reduce.matches && stopAuto());
    }
    applyMode();
    openFromHash();
    if (location.hash.startsWith('#step-')) stopAuto();
  }

  /* ---------- 選択中の章（機能の索引・法務ページの目次）：画面の上から40%の位置を過ぎた最後の章 ---------- */
  d.querySelectorAll('[data-spy]').forEach((nav) => {
    const links = [...nav.querySelectorAll('a[href*="#"]')];
    const pairs = links.map((a) => [a, d.getElementById(a.hash.slice(1))]).filter(([, t]) => t);
    if (!pairs.length) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = innerHeight * 0.4;
      let cur = null;
      for (const [a, t] of pairs) if (t.getBoundingClientRect().top <= line) cur = a;
      const last = pairs[pairs.length - 1][1].closest('section, article') || pairs[pairs.length - 1][1];
      if (cur && pairs[0][1].closest('#features') && last.getBoundingClientRect().bottom < line) cur = null;
      links.forEach((a) => (a === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', update);
    update();
  });

  /* ---------- 学生の声：公開版（承認済み0件）の見え方を確認する ---------- */
  d.querySelectorAll('[data-voices-hide]').forEach((b) => b.addEventListener('click', () => {
    root.dataset.voices = '0';
    const r = d.querySelector('.voices-restore');
    if (r) r.focus();
  }));
  d.querySelectorAll('[data-voices-show]').forEach((b) => b.addEventListener('click', () => {
    delete root.dataset.voices;
    const v = d.getElementById('voices');
    if (v) { v.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' }); v.querySelector('[data-voices-hide]')?.focus({ preventScroll: true }); }
  }));
})();
