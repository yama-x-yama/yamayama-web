import * as likes from './likes.js?v=1';
import { createSky } from './sky.js?v=1';

const $ = selector => document.querySelector(selector);
const dialog = $('#game-dialog');
if (dialog.showModal) main(); // Otherwise the static articles still include play links and guides.

function main() {
  const results = $('#results');
  const search = $('#search');
  const sort = $('#sort');
  const sortList = $('#sort-list');
  const searchClear = $('#search-clear');
  const pins = [...document.querySelectorAll('.map-pins button')];
  const shuffle = $('#shuffle');
  const scrollArea = $('.detail-scroll');
  const shareStatus = $('#share-status');
  const shareURL = $('#share-url');
  const routes = new Map();
  const views = [...document.querySelectorAll('#views button')];
  const toast = $('#toast');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let genre = '';
  let view = '';
  let active;

  function normalize(text) {
    return text.normalize('NFKC').toLowerCase()
      .replace(/[ァ-ヶ]/g, char => String.fromCharCode(char.charCodeAt(0) - 96))
      .replaceAll('ó', 'o').replace(/[\s!！]+/g, '');
  }

  // The article is the only source for its thumbnail, guide, player link and search index.
  const games = [...document.querySelectorAll('.entry')].map(entry => {
    const { id, dataset: { genre, reading, keywords, players } } = entry;
    const pin = pins.find(button => button.dataset.genre === genre);
    const time = entry.querySelector('time');
    const heading = entry.querySelector('h2');
    const words = [...heading.childNodes].filter(node => node.nodeName !== 'SMALL');
    const title = words.map(node => node.textContent).join('').trim();
    const launch = entry.querySelector('.launch');
    if (!pin || !launch) {
      console.warn('ゲームのジャンルとリンクを確認してください', id);
      return null;
    }
    const tile = $('#tile').content.firstElementChild.cloneNode(true);
    const link = tile.querySelector('.tile-link');
    // A normal click opens the dialog. Opening the link in a tab loads the full guide.
    link.href = entry.querySelector('.game-guide')?.href || '#' + id;
    link.dataset.game = id;
    link.setAttribute('aria-label', title + 'の詳細');
    const image = entry.querySelector('img').cloneNode();
    image.alt = '';
    tile.querySelector('.art').prepend(image);
    tile.querySelector('h3').append(...words.map(node => node.cloneNode()));
    tile.querySelector('.genre').append(pin.querySelector('svg').cloneNode(true), pin.textContent);
    tile.querySelector('.tile-meta').append(time.cloneNode(true));
    const lead = entry.querySelector(':scope > p').firstChild.textContent;
    tile.querySelector('.tile-lead').textContent = lead;
    tile.querySelector('.players').textContent = players;
    tile.querySelector('.tile-foot').append(likeButton(id, title));

    const index = [id, reading, keywords, pin.textContent, entry.textContent].map(normalize).join(' ');
    const friends = /[2-9]人/.test(players);
    const game = { id, genre, reading, index, date: time.dateTime, entry, tile, image, launch, title, lead, heading, friends };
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

  function markOpened(game) {
    try { localStorage.setItem('yx.games.opened.' + game.id, Date.now()); }
    catch { /* Playing also works with storage disabled. */ }
  }
  dialog.addEventListener('click', event => {
    if (active && event.target.closest('.launch, details a[href]')) markOpened(active);
  });

  // Likes. Every heart for the same game shows the same state.
  function likeButton(id, title) {
    const button = $('#like').content.firstElementChild.cloneNode(true);
    button.dataset.like = id;
    button.dataset.title = title;
    return button;
  }
  function showLikes() {
    for (const button of document.querySelectorAll('[data-like]')) paintLike(button);
    games.forEach(game => paintLike(game.tile.querySelector('.like')));
    const { total, mine } = likes.stars();
    sky.show({ total, mine });
    const note = $('#sky-note');
    note.hidden = false;
    note.textContent = total
      ? `夜空の星は、みんなの「いいね」。いま${total.toLocaleString('ja')}個。`
      : 'ゲームに「いいね」すると、夜空に星がひとつ増えます。';
    if (!likes.isOnline()) return;
    sort.querySelector('[value=likes]').disabled = false;
    $('[data-pick=liked]').hidden = likes.count(mostLiked().id) < 5;
  }
  function paintLike(button) {
    const { like: id, title } = button.dataset;
    const n = likes.isOnline() ? likes.count(id) : 0;
    button.setAttribute('aria-pressed', String(likes.isLiked(id)));
    button.setAttribute('aria-label', title + 'にいいね' + (n ? `、${n}件` : ''));
    button.querySelector('span').textContent = n ? n.toLocaleString('ja') : 'いいね';
  }
  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-like]');
    if (!button) return;
    const liking = !likes.isLiked(button.dataset.like);
    button.classList.toggle('is-lit', liking);
    if (!liking) notify('いいねを取り消しました');
    const { on, star } = await likes.toggle(button.dataset.like);
    if (liking && on) notify(star ? `夜空に${star.toLocaleString('ja')}個目の星が灯りました` : 'いいねしました', star);
    if (view === 'liked' && !dialog.open) render();
  });

  let toastTimer;
  function notify(text, star) {
    // A modal dialog makes everything outside it inert, so the message moves inside.
    if (dialog.open) $('.dialog-actions').before(toast);
    else document.body.append(toast);
    const [message, button] = toast.children;
    message.textContent = text;
    button.hidden = !star;
    button.onclick = () => showStar(star);
    toast.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(closeToast, 6000);
  }
  function closeToast() {
    clearTimeout(toastTimer);
    toast.classList.remove('is-open');
    toast.firstElementChild.textContent = '';
    toast.lastElementChild.hidden = true;
  }
  function showStar(star) {
    closeToast();
    if (dialog.open) closeDialog();
    // Going back restores the old scroll position, so wait for that first.
    setTimeout(() => {
      $('.world').scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'center' });
      sky.point(star);
    }, 120);
  }

  // The large card. "Today" changes at midnight in Japan and is the same for everyone.
  const newest = games.reduce((a, b) => b.date > a.date ? b : a);
  const mostLiked = () => games.reduce((a, b) => likes.count(b.id) > likes.count(a.id) ? b : a);
  function todays() {
    const day = Math.floor((Date.now() + 9 * 36e5) / 864e5);
    const others = games.filter(game => game !== newest).sort((a, b) => a.id < b.id ? -1 : 1);
    return others[day % others.length] || newest;
  }
  const picks = { new: () => newest, today: todays, liked: mostLiked };
  const pickButtons = [...document.querySelectorAll('[data-pick]')];
  function showPick(name) {
    const game = picks[name]();
    pickButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.pick === name)));
    const art = $('.pick-art');
    const image = game.image.cloneNode();
    image.loading = 'eager';
    art.href = '#' + game.id;
    art.dataset.game = game.id;
    art.replaceChildren(image);
    $('#pickup .genre').replaceWith(game.tile.querySelector('.genre').cloneNode(true));
    $('#pickup-title').textContent = game.title;
    $('.pick-text p').textContent = game.lead;
    const play = game.launch.cloneNode(true);
    play.addEventListener('click', () => markOpened(game));
    const guide = Object.assign(document.createElement('a'), { className: 'guide', href: '#' + game.id, textContent: 'くわしく' });
    const like = likeButton(game.id, game.title);
    paintLike(like);
    $('.pick-actions').replaceChildren(play, guide, like);
  }
  pickButtons.forEach(button => button.addEventListener('click', () => showPick(button.dataset.pick)));

  // News is written once in the list; the thumbnail and link come from the game.
  const news = [...document.querySelectorAll('.news-list li')];
  function setUpNews() {
    let seen = news.length;
    try {
      seen = Number(localStorage.getItem('yx.games.news') ?? news.length);
      localStorage.setItem('yx.games.news', news.length);
    } catch { /* Without storage nothing is marked as unread. */ }
    news.forEach((item, i) => {
      const game = routes.get(item.dataset.game)?.game;
      const thumb = document.createElement('span');
      thumb.className = 'thumb';
      if (game) {
        const image = game.image.cloneNode();
        thumb.append(image);
        const link = Object.assign(document.createElement('a'), { href: '#' + game.id });
        const text = item.querySelector('p');
        link.append(...text.childNodes);
        text.append(link);
      } else {
        thumb.append($('.bar-mark svg').cloneNode(true));
      }
      item.prepend(thumb);
      if (i < news.length - seen) {
        item.classList.add('is-unread');
        item.querySelector('.kind').insertAdjacentHTML('afterend', '<span class="unread">未読</span>');
      }
    });
    const more = $('#news-more');
    more.hidden = false;
    more.addEventListener('click', () => {
      const open = more.getAttribute('aria-expanded') !== 'true';
      more.setAttribute('aria-expanded', String(open));
      more.textContent = open ? '閉じる' : 'もっと見る';
      $('#news').classList.toggle('is-open', open);
    });
  }
  function gameNews(game) {
    const items = news.filter(item => item.dataset.game === game.id).slice(0, 3);
    if (!items.length) return [];
    const list = document.createElement('ul');
    list.className = 'entry-news';
    list.setAttribute('aria-label', game.title + 'のNews!');
    for (const item of items) {
      const row = document.createElement('li');
      const text = document.createElement('p');
      text.textContent = item.querySelector('p').textContent;
      row.append(item.querySelector('time').cloneNode(true), text);
      list.append(row);
    }
    return [list];
  }

  function showResume() {
    const played = games.map(game => ({ game, last: lastOpened(game.id) }))
      .filter(({ last }) => last).sort((a, b) => b.last - a.last).slice(0, 4);
    $('#resume').hidden = !played.length;
    const day = time => Math.floor((time - new Date().getTimezoneOffset() * 6e4) / 864e5);
    const relative = new Intl.RelativeTimeFormat('ja', { numeric: 'auto' });
    $('#resume ul').replaceChildren(...played.map(({ game, last }) => {
      const item = document.createElement('li');
      const link = Object.assign(document.createElement('a'), { href: game.launch.href });
      const title = Object.assign(document.createElement('strong'), { textContent: game.title });
      const when = Object.assign(document.createElement('small'), { textContent: relative.format(Math.min(0, day(last) - day(Date.now())), 'day') });
      const text = document.createElement('span');
      text.append(title, when);
      link.append(game.image.cloneNode(), text);
      link.addEventListener('click', () => markOpened(game));
      item.append(link);
      return item;
    }));
  }

  // NEW: the two latest games, for two weeks, until they have been opened here.
  function showBadges() {
    const latest = [...games].sort(byDate).slice(0, 2);
    for (const game of games) {
      const age = Date.now() - Date.parse(game.date + 'T00:00:00+09:00');
      game.tile.querySelector('.badge').hidden = !latest.includes(game) || age > 14 * 864e5 || lastOpened(game.id) > 0;
    }
  }

  const byDate = (a, b) => b.date.localeCompare(a.date);
  const orders = {
    new: byDate,
    likes: (a, b) => likes.count(b.id) - likes.count(a.id) || byDate(a, b),
    old: (a, b) => byDate(b, a),
    name: (a, b) => a.reading.localeCompare(b.reading, 'ja'),
    recent: (a, b) => b.last - a.last || byDate(a, b)
  };

  function render() {
    const terms = search.value.trim().split(/\s+/).map(normalize);
    const visible = games.filter(game => (!genre || game.genre === genre)
      && (!view || (view === 'friends' ? game.friends : likes.isLiked(game.id)))
      && terms.every(term => game.index.includes(term)));
    if (sort.value === 'recent') visible.forEach(game => game.last = lastOpened(game.id));
    visible.sort(orders[sort.value]);
    results.replaceChildren(...visible.map(game => game.tile));
    $('#count').textContent = '(' + String(visible.length).padStart(2, '0') + ')';
    $('.empty').hidden = visible.length !== 0;
    $('.empty p').textContent = view === 'liked' && !games.some(game => likes.isLiked(game.id))
      ? 'ハートを押したゲームが、ここに並びます。'
      : '条件に合うゲームが見つかりません。';
    views.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
    shuffle.disabled = !visible.length;
    searchClear.hidden = !search.value;
    paintSort();
    $('#unfilter').hidden = !genre;
    $('#library-title').textContent = 'ゲーム一覧';
    for (const pin of pins) {
      const selected = pin.dataset.genre === genre;
      pin.setAttribute('aria-pressed', String(selected));
      if (selected) $('#library-title').textContent = pin.textContent;
    }
  }

  // Each browser draws its own picker for <select>, so draw one that belongs here.
  // The select stays as the single source of the options and the current value,
  // and is still what older browsers without popovers show.
  let sortButton;
  function dressSort() {
    if (!sortList.showPopover) return;
    sortButton = document.createElement('button');
    sortButton.type = 'button';
    sortButton.id = 'sort-open';
    sortButton.setAttribute('aria-haspopup', 'listbox');
    sortButton.setAttribute('aria-expanded', 'false');
    sortButton.popoverTargetElement = sortList;
    sort.before(sortButton);
    sort.hidden = true;

    sortList.append(...[...sort.options].map(option => {
      const row = document.createElement('div');
      row.role = 'option';
      row.tabIndex = -1;
      row.dataset.value = option.value;
      row.innerHTML = '<svg aria-hidden="true"><use href="#sort-' + option.value + '"/></svg>';
      row.append(option.text);
      return row;
    }));
    const rows = [...sortList.children];
    const usable = () => rows.filter(row => row.ariaDisabled !== 'true');
    const place = () => {
      const box = sortButton.getBoundingClientRect();
      const room = 290;
      const up = innerHeight - box.bottom < room && box.top > room;
      sortList.classList.toggle('is-up', up);
      sortList.style.top = scrollY + (up ? box.top - 8 : box.bottom + 8) + 'px';
      sortList.style.right = document.documentElement.clientWidth - box.right + 'px';
    };
    const choose = row => {
      if (!row || row.ariaDisabled === 'true') return;
      sortList.hidePopover();
      if (sort.value === row.dataset.value) return;
      sort.value = row.dataset.value;
      render();
    };

    sortList.addEventListener('beforetoggle', event => {
      if (event.newState === 'open') { paintSort(); place(); }
    });
    sortList.addEventListener('toggle', event => {
      const open = event.newState === 'open';
      sortButton.setAttribute('aria-expanded', String(open));
      if (open) rows.find(row => row.ariaSelected === 'true').focus({ preventScroll: true });
    });
    window.addEventListener('resize', () => {
      if (sortList.matches(':popover-open')) place();
    });
    // A press outside only closes the list; it must not open the game underneath.
    let dismissing = false;
    document.addEventListener('pointerdown', event => {
      dismissing = sortList.matches(':popover-open') && !sortList.contains(event.target) && !sortButton.contains(event.target);
    }, true);
    document.addEventListener('pointercancel', () => dismissing = false, true);
    document.addEventListener('click', event => {
      if (!dismissing) return;
      dismissing = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);
    sortList.addEventListener('click', event => choose(event.target.closest('[role=option]')));
    sortList.addEventListener('keydown', event => {
      const list = usable();
      const at = list.indexOf(document.activeElement);
      const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[event.key];
      if (next !== undefined) list[(next + list.length) % list.length].focus();
      else if (event.key === 'Enter' || event.key === ' ') choose(document.activeElement);
      else if (event.key === 'Tab') return sortList.hidePopover();
      else return;
      event.preventDefault();
    });
    sortButton.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      sortList.showPopover();
    });
  }
  function paintSort() {
    if (!sortButton) return;
    const label = sort.selectedOptions[0].text;
    sortButton.textContent = label;
    sortButton.setAttribute('aria-label', '並び順：' + label);
    for (const row of sortList.children) {
      const option = sort.querySelector(`[value=${row.dataset.value}]`);
      row.ariaSelected = String(option.selected);
      row.ariaDisabled = String(option.disabled);
    }
  }

  function filterBy(value, clearSearch = true) {
    genre = value;
    if (clearSearch) {
      search.value = '';
      view = '';
    }
    render();
    $('#library').focus({ preventScroll: true });
    $('#library').scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }
  pins.forEach(pin => pin.addEventListener('click', () => {
    filterBy(genre === pin.dataset.genre ? '' : pin.dataset.genre);
  }));
  $('#unfilter').addEventListener('click', () => filterBy('', false));
  $('#reset').addEventListener('click', () => filterBy(''));
  views.forEach(button => button.addEventListener('click', () => {
    view = button.dataset.view;
    render();
  }));
  search.addEventListener('input', render);
  searchClear.addEventListener('click', event => {
    event.preventDefault();
    search.value = '';
    render();
    search.focus();
  });
  sort.addEventListener('change', render);
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    showResume();
    showBadges();
    if (sort.value === 'recent') render();
  });

  // Keep shared links and the original guide anchors addressable. Back closes a
  // detail opened here, while closing a direct visit stays in the catalog.
  function syncDialog() {
    if (['#kyori12m', '#matakondone'].includes(location.hash)) history.replaceState(history.state, '', '#match'); // 旧題のリンク
    const route = routes.get(location.hash.slice(1));
    closeToast();
    if (!route) {
      if (dialog.open) dialog.close();
      active = null;
      if (location.hash === '#storage') $('.storage').open = true;
      return;
    }
    active = route.game;
    active.entry.querySelector('.entry-news')?.remove();
    const guideLink = active.entry.querySelector('.game-guide');
    (guideLink || active.entry.querySelector('.chips')).after(...gameNews(active));
    active.entry.querySelectorAll('details').forEach(guide => guide.open = guide === route.guide);
    $('.detail-head').replaceChildren(active.tile.querySelector('.tile-meta').cloneNode(true), active.heading);
    scrollArea.replaceChildren(active.entry);
    dialog.querySelector('.launch')?.remove();
    dialog.querySelector('.like')?.remove();
    const like = likeButton(active.id, active.title);
    paintLike(like);
    $('.dialog-actions').prepend(active.launch, like);
    shareStatus.textContent = '';
    shareURL.hidden = true;
    if (!dialog.open) dialog.showModal();
    scrollArea.scrollTop = 0;
    if (route.guide) route.guide.scrollIntoView({ block: 'start' });
  }

  scrollArea.addEventListener('toggle', event => {
    if (event.target.open) event.target.scrollIntoView({ block: 'start' });
  }, true);

  function openGame(id) {
    history.pushState({ gameDialog: true }, '', '#' + id);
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
  $('main').addEventListener('click', event => {
    const link = event.target.closest('a.tile-link, a[href^="#"]');
    const game = link && routes.get(link.dataset.game || link.hash.slice(1))?.game;
    if (!game || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openGame(game.id);
  });
  shuffle.addEventListener('click', () => {
    const links = results.querySelectorAll('.tile-link');
    if (links.length) openGame(links[Math.floor(Math.random() * links.length)].dataset.game);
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
    const url = game.tile.querySelector('.tile-link').href;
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

  const sky = createSky($('.world'));
  dressSort();
  render();
  setUpNews();
  showPick('new');
  showResume();
  showBadges();
  showLikes();
  for (const selector of ['.map-pins', '#map-hint', '.tools', '#views', '#pickup']) $(selector).hidden = false;
  syncDialog();
  likes.onChange(showLikes);
  likes.connect().then(() => {
    if (sort.value === 'likes' && !dialog.open) render();
  });
}
