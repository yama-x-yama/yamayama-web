/* medziq. 公式サイト — 操作と動き
   情報とリンクは、このスクリプトが動かなくても読めるように組んでいます（JSなしでは手順は縦並び、動画は標準の再生ボタン）。 */
(() => {
  const d = document;
  const root = d.documentElement;
  root.classList.add('js');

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

  /* The poster and native controls are the fallback. Each film plays on request. */
  const films = Array.from(d.querySelectorAll('[data-film] video'));
  // Normalized focal points are in CSS. Times come from the recorded interactions.
  const cues = {
    'film-read': [[0.85, 'toolbar'], [2.15, 'annotation']],
    'dictionary-film': [[0.25, 'search'], [4.15, 'definition']],
    'practice-film': [[2.30, 'answer'], [4.60, 'overview']]
  };
  d.querySelectorAll('[data-film]').forEach((fig) => {
    const video = fig.querySelector('video');
    const btn = fig.querySelector('[data-play]');
    const full = fig.querySelector('[data-full-film]');
    const label = btn.querySelector('[data-label]');
    video.removeAttribute('controls');
    video.loop = false;
    const set = (state) => {
      fig.dataset.state = state;
      label.textContent = btn.dataset['label' + state[0].toUpperCase() + state.slice(1)];
    };
    set('idle');
    const updateFocus = () => {
      const cue = cues[video.id]?.findLast(([start]) => video.currentTime >= start);
      fig.dataset.focus = cue ? cue[1] : 'overview';
    };
    video.addEventListener('timeupdate', updateFocus);
    video.addEventListener('seeked', updateFocus);
    if (d.fullscreenEnabled || video.webkitEnterFullscreen) {
      full.hidden = false;
      full.addEventListener('click', async () => {
        try {
          video.controls = true;
          if (d.fullscreenEnabled) await video.requestFullscreen();
          else video.webkitEnterFullscreen();
        } catch { video.controls = false; }
      });
      video.addEventListener('fullscreenchange', () => { video.controls = d.fullscreenElement === video; });
      video.addEventListener('webkitendfullscreen', () => { video.controls = false; });
    }
    btn.addEventListener('click', () => {
      if (!video.paused && !video.ended) { video.pause(); return; }
      if (video.ended) video.currentTime = 0;
      const p = video.play();
      if (p && p.catch) p.catch(() => set('idle'));
    });
    video.addEventListener('play', () => {
      films.forEach(other => { if (other !== video && !other.paused) other.pause(); });
      set('playing');
    });
    video.addEventListener('pause', () => { if (!video.ended) set('paused'); });
    video.addEventListener('ended', () => set('ended'));
    video.addEventListener('error', () => {
      video.controls = true;
      btn.hidden = true;
      fig.dataset.state = 'error';
    });
  });
  d.addEventListener('visibilitychange', () => {
    if (d.hidden) films.forEach(video => video.pause());
  });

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

  const lesson = d.querySelector('[data-lesson]');
  if (lesson) {
    const list = lesson.querySelector('.lesson-tabs');
    const tabs = Array.from(list.querySelectorAll('a'));
    const panels = tabs.map(tab => d.getElementById(tab.hash.slice(1)));
    let selected = 0;

    function select(index) {
      if (selected !== index) lesson.dataset.switched = '';
      selected = index;
      tabs.forEach((tab, i) => {
        const active = index === i;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        if (!active) panels[i].querySelector('video')?.pause();
        panels[i].hidden = !active;
      });
    }
    function indexForHash(hash) {
      return tabs.findIndex(tab => tab.hash === hash || '#' + tab.id === hash);
    }
    function syncHash() {
      const index = indexForHash(location.hash);
      if (index >= 0) select(index);
    }
    list.setAttribute('role', 'tablist');
    tabs.forEach((tab, index) => {
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panels[index].id);
      panels[index].setAttribute('role', 'tabpanel');
      panels[index].setAttribute('aria-labelledby', tab.id);
      tab.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        select(index);
        history.replaceState(null, '', tab.hash);
      });
    });
    list.addEventListener('keydown', event => {
      const keys = { Home: 0, End: tabs.length - 1,
        ArrowLeft: (selected + tabs.length - 1) % tabs.length, ArrowRight: (selected + 1) % tabs.length };
      if (!(event.key in keys)) return;
      event.preventDefault();
      const index = keys[event.key];
      select(index);
      tabs[index].focus();
      history.replaceState(null, '', tabs[index].hash);
    });
    // Reveal the panel before native fragment scrolling, including repeated links.
    d.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || list.contains(link) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          link.origin !== location.origin || link.pathname !== location.pathname) return;
      const index = indexForHash(link.hash);
      if (index >= 0) {
        if (lesson.contains(link)) {
          event.preventDefault();
          history.replaceState(null, '', link.hash);
        }
        select(index);
        tabs[index].focus({preventScroll: true});
      }
    });
    lesson.dataset.ready = '';
    select(0);
    syncHash();
    addEventListener('hashchange', syncHash);
  }

  // The scroll preview uses the actual annotated frame. Manual video playback
  // takes over in this same frame without seeking or autoplaying the recording.
  const handout = d.querySelector('#step-read .screen-mount');
  if (handout) {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let pending = 0;
    const update = () => {
      pending = 0;
      if (!visible || preference.matches) return;
      const rect = handout.getBoundingClientRect();
      const start = Math.max(0, scrollY + rect.top - innerHeight * .76);
      const travel = Math.max(1, Math.min(innerHeight * .4, rect.height * .68));
      const progress = Math.min(1, Math.max(0, (scrollY - start) / travel));
      const eased = progress * progress * (3 - 2 * progress);
      handout.style.setProperty('--note-visible', String(Math.min(1, Math.max(0, (eased - .25) / .55))));
      handout.style.setProperty('--note-scale', String(1 + eased * (innerWidth <= 600 ? 1.25 : .55)));
    };
    const queue = () => {
      if (visible && !pending && !preference.matches) pending = requestAnimationFrame(update);
    };
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; queue(); }).observe(handout);
    addEventListener('scroll', queue, {passive: true});
    addEventListener('resize', queue);
    preference.addEventListener('change', queue);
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

})();
