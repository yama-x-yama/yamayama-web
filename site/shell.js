// スタジオのページで共通。
(() => {
  'use strict';
  // ページの中のリンクは、なめらかに動かす。ほかのページから /#about のように来たときは、すぐその場所に着く。
  addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('is-smooth'), 100));

  // メニューはブラウザの popover で開くので、ここでは閉じる場面だけを足す。
  const nav = document.getElementById('nav');
  if (!nav || !nav.hidePopover) return;
  const close = () => { if (nav.matches(':popover-open')) nav.hidePopover(); };
  nav.addEventListener('click', event => { if (event.target.closest('a')) close(); });
  matchMedia('(min-width:768px)').addEventListener('change', close);
  // 「戻る」で復元されたときに、開いたままにしない。
  addEventListener('pageshow', event => { if (event.persisted) close(); });
})();
