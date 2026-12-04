const figure = document.querySelector('[data-heart-model]');
if (figure) initHeart(figure);

function initHeart(figure) {
  const stage = figure.querySelector('.heart-stage');
  const canvas = stage.querySelector('canvas');
  const poster = stage.querySelector('img');
  const instructions = figure.querySelector('.heart-instructions');
  const fallback = figure.querySelector('.heart-fallback');
  const spin = figure.querySelector('[data-spin]');
  const front = figure.querySelector('[data-front]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let automatic = !motion.matches;
  let visible = false;
  let scene;
  let drag;
  let frame = 0;
  let last = 0;
  let generation = 0;

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 1000 / 30) return;
    // AtlasRenderer uses 0.009 radians per drag unit. One turn takes about 40s.
    scene.rotate(-Math.min(now - last, 80) * (2 * Math.PI / 40000 / .009), 0);
    last = now;
  }
  function syncRotation() {
    cancelAnimationFrame(frame);
    spin.textContent = automatic ? spin.dataset.stop : spin.dataset.start;
    if (scene && visible && automatic && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function stopRotation() {
    figure.dataset.touched = '';
    if (!automatic) return;
    automatic = false;
    syncRotation();
  }
  function showModel(ready) {
    canvas.hidden = !ready;
    poster.hidden = ready;
    instructions.hidden = !ready;
    spin.hidden = front.hidden = !ready;
    fallback.hidden = ready;
  }
  async function load() {
    const request = ++generation;
    try {
      const { createHeart } = await import('./heart-atlas.mjs');
      if (request !== generation) return;
      const model = await createHeart(canvas, stage);
      if (request !== generation) { model.dispose(); return; }
      scene = model;
      showModel(true);
      scene.invalidate();
      syncRotation();
    } catch {
      if (request === generation) showModel(false);
    }
  }
  const nearby = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    nearby.disconnect();
    load();
  }, { rootMargin: '240px' });
  nearby.observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncRotation();
  }).observe(stage);
  new ResizeObserver(() => scene?.resize()).observe(stage);
  document.addEventListener('visibilitychange', syncRotation);
  motion.addEventListener('change', () => {
    if (motion.matches) stopRotation();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    generation++;
    scene?.dispose();
    scene = undefined;
    drag = undefined;
    syncRotation();
    showModel(false);
  });
  canvas.addEventListener('webglcontextrestored', load);

  spin.addEventListener('click', () => {
    automatic = !automatic;
    syncRotation();
  });
  front.addEventListener('click', () => {
    stopRotation();
    scene?.face('front');
  });
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !scene) return;
    if (event.pointerType !== 'touch') stopRotation();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, started: event.pointerType !== 'touch' };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId || !scene) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.started) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = undefined; return; }
      drag.started = true;
      stopRotation();
    }
    scene.rotate(dx, dy);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(name, event => { if (drag?.id === event.pointerId) drag = undefined; });
  }
  canvas.addEventListener('keydown', event => {
    const steps = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] };
    if (!scene || !(event.key in steps)) return;
    event.preventDefault();
    stopRotation();
    scene.rotate(...steps[event.key]);
  });
}
