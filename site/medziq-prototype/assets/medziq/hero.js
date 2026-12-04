/* 冒頭の動き：心臓の動画（画面内だけ再生・止められる）、製品画面の起き上がり、スクロールで現れる要素。
   動きを減らす設定では、動画は自動で再生せず、起き上がりも現れる動きも使わない。 */
(() => {
  const d = document;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const hero = d.querySelector('[data-hero]');
  if (hero) {
    const video = hero.querySelector('video');
    const button = hero.querySelector('[data-hero-toggle]');
    let stoppedByUser = false;
    let visible = true;
    const label = () => { button.textContent = video.paused ? button.dataset.play : button.dataset.pause; };
    const sync = () => {
      if (reduce.matches || stoppedByUser || !visible || d.hidden) video.pause();
      else video.play().catch(() => {});
    };
    if (reduce.matches) { video.removeAttribute('autoplay'); video.pause(); }
    button.hidden = false;
    label();
    button.addEventListener('click', () => {
      if (video.paused) { stoppedByUser = false; video.play().catch(() => {}); }
      else { stoppedByUser = true; video.pause(); }
    });
    video.addEventListener('play', label);
    video.addEventListener('pause', label);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: 0.2 }).observe(video);
    }
    d.addEventListener('visibilitychange', sync);
    reduce.addEventListener('change', sync);

    const stage = hero.querySelector('[data-stage]');
    const wide = matchMedia('(min-width: 900px)');
    let frame = 0;
    const tilt = () => {
      frame = 0;
      if (!wide.matches || reduce.matches) { stage.style.setProperty('--p', '1'); return; }
      const top = stage.getBoundingClientRect().top;
      const p = clamp((innerHeight * 1.05 - top) / (innerHeight * 0.7), 0, 1);
      stage.style.setProperty('--p', (p * p * (3 - 2 * p)).toFixed(4));
    };
    addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(tilt); }, { passive: true });
    addEventListener('resize', tilt);
    reduce.addEventListener('change', tilt);
    tilt();
  }

  if ('IntersectionObserver' in window && !reduce.matches) {
    const targets = d.querySelectorAll('.lecture-copy, .dictionary-copy, .recall, .cycle-copy, .cycle-map, .cycle-research, .catalog-directory, .catalog-chapter > header');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach((el) => { el.classList.add('reveal'); io.observe(el); });
  }
})();
