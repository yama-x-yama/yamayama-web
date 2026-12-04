(() => {
  function revealFeature(hash) {
    const feature = document.getElementById(hash.slice(1));
    if (feature instanceof HTMLDetailsElement && feature.hasAttribute('data-catalog-entry')) {
      feature.open = true;
    }
  }

  // Expand the destination before the browser positions the requested fragment.
  document.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (link && link.origin === location.origin && link.pathname === location.pathname) {
      revealFeature(link.hash);
    }
  });
  revealFeature(location.hash);
  window.addEventListener('hashchange', () => revealFeature(location.hash));

  const map = document.querySelector('.cycle-map');
  if (!map) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let frame = 0;
  const draw = () => {
    frame = 0;
    const rect = map.getBoundingClientRect();
    const travel = Math.min(innerHeight * .64, rect.height);
    const progress = Math.max(0, Math.min(1, (innerHeight * .88 - rect.top) / travel));
    map.style.setProperty('--cycle-offset', String(1 - progress));
  };
  const schedule = () => {
    if (visible && !motion.matches && !frame) frame = requestAnimationFrame(draw);
  };
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(map);
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', schedule);
  motion.addEventListener('change', schedule);

})();
