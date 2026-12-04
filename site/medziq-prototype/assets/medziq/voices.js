(() => {
  const root = document.querySelector('[data-reader-voices]');
  if (!root) return;
  const rails = root.querySelector('[data-voice-rows]');
  const toggle = root.querySelector('[data-voice-toggle]');
  const label = toggle.querySelector('[data-toggle-label]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const rows = Array.from(rails.querySelectorAll('[data-voice-row]'), (viewport, index) => ({
    viewport, list: viewport.querySelector('[data-voice-original]'), direction: index === 0 ? 1 : -1,
    period: 0, position: 0, loop: false, step: 0
  }));
  const wrap = (value, span) => ((value % span) + span) % span;
  let paused = false;
  let overRows = matchMedia('(hover: hover)').matches && rails.matches(':hover');
  let visible = false;
  let frame = 0;
  let lastTime = 0;

  function tick(time) {
    // Keep fractional pixels between frames, even on browsers that round scrollLeft.
    const distance = lastTime ? Math.min(time - lastTime, 100) * .015 : 0;
    lastTime = time;
    for (const row of rows) {
      if (!row.loop) continue;
      row.position = wrap(row.position + row.direction * distance, row.period);
      row.viewport.scrollLeft = row.period + row.position;
    }
    frame = requestAnimationFrame(tick);
  }

  function update() {
    const canRun = rows.some(row => row.loop) && !motion.matches;
    toggle.hidden = !canRun;
    toggle.toggleAttribute('data-paused', paused);
    label.textContent = paused ? toggle.dataset.resume : toggle.dataset.pause;
    const run = canRun && visible && !document.hidden && !paused && !overRows && !rails.contains(document.activeElement);
    if (run && !frame) {
      for (const row of rows) {
        if (row.loop) row.position = wrap(row.viewport.scrollLeft, row.period);
      }
      lastTime = 0;
      frame = requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function visualCopy(list) {
    const copy = list.cloneNode(true);
    copy.removeAttribute('data-voice-original');
    copy.setAttribute('data-voice-clone', '');
    copy.setAttribute('aria-hidden', 'true');
    return copy;
  }

  function measure() {
    for (const row of rows) {
      const { viewport, list } = row;
      const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
      const span = list.getBoundingClientRect().width;
      const overflow = span - gap > viewport.clientWidth + 1;
      const loop = overflow && !motion.matches && list.children.length > 1;
      row.step = list.firstElementChild.getBoundingClientRect().width + gap;
      viewport.tabIndex = overflow ? 0 : -1;
      if (loop === row.loop && span === row.period) continue;
      const progress = row.period ? wrap(viewport.scrollLeft, row.period) / row.period : 0;
      if (loop !== row.loop) {
        if (loop) {
          // Keep the original accessible list in the middle, with a seamless wrap at either end.
          list.before(visualCopy(list));
          list.after(visualCopy(list));
        } else {
          viewport.querySelectorAll('[data-voice-clone]').forEach(copy => copy.remove());
        }
      }
      const stagger = !row.period && loop && row.direction < 0 && viewport.clientWidth > 700 ? row.step * .45 : 0;
      row.period = span;
      row.loop = loop;
      row.position = progress * span + stagger;
      viewport.scrollLeft = (loop ? span : 0) + row.position;
    }
    update();
  }

  function pauseForReading() {
    paused = true;
    update();
  }
  toggle.addEventListener('click', () => { paused = !paused; update(); });
  rails.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') { overRows = true; update(); }
  });
  rails.addEventListener('pointerleave', () => { overRows = false; update(); });
  rails.addEventListener('pointerdown', pauseForReading);
  rails.addEventListener('wheel', event => {
    if (event.deltaX || event.shiftKey) pauseForReading();
  }, { passive: true });
  rails.addEventListener('focusin', update);
  rails.addEventListener('focusout', () => queueMicrotask(update));
  for (const row of rows) {
    row.viewport.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey ||
          !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      pauseForReading();
      const start = row.loop ? row.period : 0;
      if (event.key === 'Home') row.viewport.scrollLeft = start;
      else if (event.key === 'End') row.viewport.scrollLeft = start + (row.list.children.length - 1) * row.step;
      else {
        const next = row.viewport.scrollLeft + (event.key === 'ArrowRight' ? row.step : -row.step);
        row.viewport.scrollLeft = row.loop ? start + wrap(next, row.period) : next;
      }
    });
  }
  const size = new ResizeObserver(measure);
  for (const { viewport, list } of rows) { size.observe(viewport); size.observe(list); }
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
  visibility.observe(rails);
  motion.addEventListener('change', measure);
  document.addEventListener('visibilitychange', update);
  measure();
})();
