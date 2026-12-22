(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const dialog = $('#game-dialog');
  if (!dialog.showModal) return; // The static articles still include play links and guides.

  const results = $('#results');
  const search = $('#search');
  const sort = $('#sort');
  const pins = [...document.querySelectorAll('.map-pins button')];
  const shuffle = $('#shuffle');
  const scrollArea = $('.detail-scroll');
  const shareStatus = $('#share-status');
  const shareURL = $('#share-url');
  const routes = new Map();
  let genre = '';
  let active;

  function normalize(text) {
    return text.normalize('NFKC').toLowerCase()
      .replace(/[ァ-ヶ]/g, char => String.fromCharCode(char.charCodeAt(0) - 96))
      .replaceAll('ó', 'o').replace(/[\s!！]+/g, '');
  }

  // The article is the only source for its thumbnail, guide, player link and search index.
  const games = [...document.querySelectorAll('.entry')].map(entry => {
    const { id, dataset: { genre, reading, keywords } } = entry;
    const pin = pins.find(button => button.dataset.genre === genre);
    const time = entry.querySelector('time');
    const heading = entry.querySelector('h2');
    const title = heading.firstChild.textContent.trim();
    const launch = entry.querySelector('.launch');
    if (!pin || !launch) {
      console.warn('ゲームのジャンルとリンクを確認してください', id);
      return null;
    }
    const tile = $('#tile').content.firstElementChild.cloneNode(true);
    tile.href = '#' + id;
    tile.setAttribute('aria-label', title + 'の詳細');
    const image = entry.querySelector('img').cloneNode();
    image.alt = '';
    tile.querySelector('.art').prepend(image);
    tile.querySelector('h3').textContent = title;
    tile.querySelector('.genre').append(pin.querySelector('svg').cloneNode(true), pin.textContent);
    tile.querySelector('.tile-meta').append(time.cloneNode(true));

    const index = [id, reading, keywords, pin.textContent, entry.textContent].map(normalize).join(' ');
    const game = { id, genre, reading, index, date: time.dateTime, entry, tile, launch, title, heading };
    routes.set(id, { game });
    for (const target of entry.querySelectorAll('details[id], summary[id]')) {
      routes.set(target.id, { game, guide: target.closest('details') });
    }
    entry.remove();
    launch.remove();
    heading.remove();
    heading.id = 'detail-title';
    time.remove();
    return game;
  }).filter(Boolean);

  function lastOpened(id) {
    try { return Number(localStorage.getItem('yx.games.opened.' + id)) || 0; }
    catch { return 0; }
  }

  dialog.addEventListener('click', event => {
    if (active && event.target.closest('a[href]')) {
      try { localStorage.setItem('yx.games.opened.' + active.id, Date.now()); }
      catch { /* Playing also works with storage disabled. */ }
    }
  });

  const byDate = (a, b) => b.date.localeCompare(a.date);
  const orders = {
    new: byDate,
    old: (a, b) => byDate(b, a),
    name: (a, b) => a.reading.localeCompare(b.reading, 'ja'),
    recent: (a, b) => b.last - a.last || byDate(a, b)
  };

  function render() {
    const terms = search.value.trim().split(/\s+/).map(normalize);
    const visible = games.filter(game => (!genre || game.genre === genre)
      && terms.every(term => game.index.includes(term)));
    if (sort.value === 'recent') visible.forEach(game => game.last = lastOpened(game.id));
    visible.sort(orders[sort.value]);
    results.replaceChildren(...visible.map(game => game.tile));
    $('#count').textContent = '(' + String(visible.length).padStart(2, '0') + ')';
    $('.empty').hidden = visible.length !== 0;
    shuffle.disabled = !visible.length;
    $('#unfilter').hidden = !genre;
    $('#library-title').textContent = 'ゲーム一覧';
    for (const pin of pins) {
      const selected = pin.dataset.genre === genre;
      pin.setAttribute('aria-pressed', String(selected));
      if (selected) $('#library-title').textContent = pin.textContent;
    }
  }

  function filterBy(value, clearSearch = true) {
    genre = value;
    if (clearSearch) search.value = '';
    render();
    $('#library').focus({ preventScroll: true });
    $('#library').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  pins.forEach(pin => pin.addEventListener('click', () => {
    filterBy(genre === pin.dataset.genre ? '' : pin.dataset.genre);
  }));
  $('#unfilter').addEventListener('click', () => filterBy('', false));
  $('#reset').addEventListener('click', () => filterBy(''));
  search.addEventListener('input', render);
  sort.addEventListener('change', render);
  window.addEventListener('pageshow', event => {
    if (event.persisted && sort.value === 'recent') render();
  });

  // Keep shared links and the original guide anchors addressable. Back closes a
  // detail opened here, while closing a direct visit stays in the catalog.
  function syncDialog() {
    const route = routes.get(location.hash.slice(1));
    if (!route) {
      if (dialog.open) dialog.close();
      active = null;
      if (location.hash === '#storage') $('.storage').open = true;
      return;
    }
    active = route.game;
    active.entry.querySelectorAll('details').forEach(guide => guide.open = guide === route.guide);
    $('.detail-head').replaceChildren(active.tile.querySelector('.tile-meta').cloneNode(true), active.heading);
    scrollArea.replaceChildren(active.entry);
    dialog.querySelector('.launch')?.remove();
    $('.dialog-actions').prepend(active.launch);
    shareStatus.textContent = '';
    shareURL.hidden = true;
    if (!dialog.open) dialog.showModal();
    scrollArea.scrollTop = 0;
    if (route.guide) route.guide.scrollIntoView({ block: 'start' });
  }

  scrollArea.addEventListener('toggle', event => {
    if (event.target.open) event.target.scrollIntoView({ block: 'start' });
  }, true);

  function openTile(tile) {
    history.pushState({ gameDialog: true }, '', tile.hash);
    syncDialog();
  }
  function closeDialog() {
    if (history.state?.gameDialog) {
      history.back();
    } else {
      history.replaceState(null, '', location.pathname + location.search);
      syncDialog();
      $('#library').focus({ preventScroll: true });
    }
  }
  results.addEventListener('click', event => {
    const tile = event.target.closest('.tile');
    if (!tile || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openTile(tile);
  });
  shuffle.addEventListener('click', () => {
    const tiles = results.children;
    if (tiles.length) openTile(tiles[Math.floor(Math.random() * tiles.length)]);
  });
  window.addEventListener('hashchange', syncDialog);
  $('#close').addEventListener('click', closeDialog);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeDialog();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) closeDialog();
    }
  });

  $('#share').addEventListener('click', async () => {
    const game = active;
    const url = $('link[rel="canonical"]').href + '#' + game.id;
    if (navigator.share) {
      try {
        await navigator.share({ title: game.title + ' | yama × yama.', url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      if (active === game) shareStatus.textContent = 'リンクをコピーしました';
    } catch {
      if (active !== game) return;
      shareStatus.textContent = 'このリンクをコピーしてください';
      shareURL.value = url;
      shareURL.hidden = false;
      shareURL.select();
    }
  });

  render();
  for (const selector of ['.map-pins', '#map-hint', '.tools']) $(selector).hidden = false;
  syncDialog();
})();
