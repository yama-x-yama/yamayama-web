(() => {
  'use strict';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // 作戦ボード。競技名のリンクは、横に並んだボードの中だけを動かす。スワイプでも選べる。
  const track = document.querySelector('.boards-track');
  const boards = [...track.children];
  const names = [...document.querySelectorAll('.sports a')];
  const narrow = matchMedia('(max-width: 999px)');
  let current = 0;
  let heading = -1;
  function mark(index) {
    current = index;
    names.forEach((name, i) => {
      if (i === index) name.setAttribute('aria-current', 'true');
      else name.removeAttribute('aria-current');
    });
    fit();
  }
  // 縦に積む幅では、説明が短い競技の下に余白が残らないよう高さを合わせる。
  function fit() {
    track.style.height = narrow.matches ? boards[current].offsetHeight + 'px' : '';
  }
  function show(index) {
    // 離れた競技へは、途中のボードを通り過ぎずに切り替える。
    const near = Math.abs(index - current) === 1 && !reducedMotion.matches;
    heading = near ? index : -1;
    track.scrollTo({ left: index * track.clientWidth, behavior: near ? 'smooth' : 'instant' });
    if (!near && !reducedMotion.matches) {
      boards[index].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
    }
    mark(index);
  }
  names.forEach((name, i) => name.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    show(i);
  }));
  track.addEventListener('scroll', () => {
    const index = Math.round(track.scrollLeft / track.clientWidth);
    // 名前を押して動いている途中は、通り過ぎる手前の競技に印を戻さない。
    if (heading >= 0) {
      if (Math.abs(track.scrollLeft - heading * track.clientWidth) < 2) heading = -1;
      return;
    }
    if (index !== current && Math.abs(track.scrollLeft - index * track.clientWidth) < track.clientWidth * .3) mark(index);
  }, { passive: true });
  track.addEventListener('pointerdown', () => { heading = -1; }, { passive: true });
  track.addEventListener('scrollend', () => {
    heading = -1;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    if (index !== current) mark(index);
  });
  let width = track.clientWidth;
  addEventListener('resize', () => {
    // スマホでは、アドレスバーの出入りでも resize が来る。
    if (track.clientWidth === width) return;
    width = track.clientWidth;
    track.scrollTo({ left: current * width, behavior: 'instant' });
    fit();
  });
  document.fonts?.ready.then(fit);
  fit();
  function openLinked() {
    const index = boards.findIndex(board => '#' + board.id === location.hash);
    if (index < 0) return;
    show(index);
    document.querySelector('.boards').scrollIntoView({ behavior: 'instant' });
  }
  addEventListener('hashchange', openLinked);
  openLinked();

  // 配信開始のお知らせ。リンクはそのままでもメールが開く。ここでは、送る内容を先に見せる。
  const notify = document.querySelector('#notify');
  const part = name => notify.querySelector('[data-' + name + ']');
  const hint = part('status').textContent;
  document.querySelectorAll('[data-notify]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !notify.showModal) return;
      event.preventDefault();
      const mail = new URL(link.href);
      part('app').textContent = link.closest('article').querySelector('h4,h5').textContent;
      part('to').textContent = mail.pathname;
      part('subject').textContent = mail.searchParams.get('subject');
      part('body').textContent = mail.searchParams.get('body');
      part('status').textContent = hint;
      notify.querySelector('.notify-open').href = link.href;
      notify.showModal();
    });
  });
  part('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(part('to').textContent);
      part('status').textContent = '宛先をコピーしました。アプリの名前を書いて送ってください。';
    } catch {
      getSelection().selectAllChildren(part('to'));
      part('status').textContent = 'コピーできませんでした。選択した宛先を、手でコピーしてください。';
    }
  });
  part('close').addEventListener('click', () => notify.close());
  // 外側の暗い所を押したら閉じる。
  notify.addEventListener('click', event => {
    const box = notify.getBoundingClientRect();
    if (event.target === notify && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) notify.close();
  });

  // お品書きの見本。はじめて見えたときに一度だけ5言語をめくって見せ、日本語に戻る。
  const menu = document.querySelector('.menu');
  const buttons = [...menu.querySelectorAll('[data-lang]')];
  const pages = [...menu.querySelectorAll('.menu-page')];
  let timer;
  function speak(lang) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === lang)));
    pages.forEach(page => page.hidden = page.lang !== lang);
  }
  menu.querySelector('.menu-langs').hidden = false;
  buttons.forEach(button => button.addEventListener('click', () => {
    clearInterval(timer);
    speak(button.dataset.lang);
  }));
  if (reducedMotion.matches || !window.IntersectionObserver) return;
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    let i = 0;
    timer = setInterval(() => {
      i += 1;
      speak(buttons[i % buttons.length].dataset.lang);
      if (i === buttons.length) clearInterval(timer);
    }, 900);
  }, { threshold: .6 });
  seen.observe(menu.querySelector('.yx-phone'));
})();
