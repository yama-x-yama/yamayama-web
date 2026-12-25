// 配信開始のお知らせ。data-notify="アプリ名" の付いた mailto: リンクを押すと、送る内容を先に見せる。
// JavaScriptが無効でも、リンクだけでメールの下書きが開く。
// data-from="Netball Board" のように付けると、そのアプリが Tactics Board に入ることを画面で説明する。
(() => {
  'use strict';
  const links = document.querySelectorAll('a[data-notify]');
  if (!links.length || !window.HTMLDialogElement) return;
  const en = document.documentElement.lang === 'en';
  const text = en ? {
    title: 'We’ll email you when <span data-app></span> is out.',
    lead: 'This opens a draft with the message below. Just send it. We’ll use your address only for this notice.',
    from: '<span data-from></span> is coming as part of <a href="/tactics-board/en/">Tactics Board</a>, one app for eight sports.',
    to: 'To', subject: 'Subject', body: 'Message', copy: 'Copy', open: 'Open the email draft', close: 'Close',
    hint: 'If nothing opens, copy the address and email us the name of the app.',
    copied: 'Address copied. Email us the name of the app.',
    failed: 'Couldn’t copy. The address is selected, so copy it by hand.',
  } : {
    title: '<span data-app></span>の配信が始まったら、<span>メールで</span>お知らせします。',
    lead: 'この内容の下書きが開くので、そのまま送ってください。いただいたアドレスは、このお知らせだけに使います。',
    from: '<span data-from></span>は、8競技をまとめたアプリ「<a href="/tactics-board/">Tactics Board</a>」に入ります。',
    to: '宛先', subject: '件名', body: '本文', copy: 'コピー', open: 'メールの下書きを開く', close: '閉じる',
    hint: '開かないときは、宛先をコピーして、アプリの名前を書いて送ってください。',
    copied: '宛先をコピーしました。アプリの名前を書いて送ってください。',
    failed: 'コピーできませんでした。選択した宛先を、手でコピーしてください。',
  };

  const dialog = document.createElement('dialog');
  dialog.className = 'notify';
  dialog.id = 'notify';
  dialog.setAttribute('aria-labelledby', 'notify-title');
  dialog.innerHTML = `
    <h2 id="notify-title">${text.title}</h2>
    <p class="notify-from" hidden>${text.from}</p>
    <p>${text.lead}</p>
    <dl class="notify-mail">
      <div><dt>${text.to}</dt><dd><span data-to></span> <button type="button" data-copy>${text.copy}</button></dd></div>
      <div><dt>${text.subject}</dt><dd data-subject></dd></div>
      <div><dt>${text.body}</dt><dd data-body></dd></div>
    </dl>
    <div class="notify-go">
      <a class="notify-open" autofocus>${text.open}</a>
      <button type="button" data-close>${text.close}</button>
    </div>
    <p class="notify-alt" role="status" data-status></p>`;
  document.body.append(dialog);
  const part = name => dialog.querySelector('[data-' + name + ']');

  links.forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const mail = new URL(link.href);
      part('app').textContent = link.dataset.notify;
      part('from').textContent = link.dataset.from || '';
      dialog.querySelector('.notify-from').hidden = !link.dataset.from;
      part('to').textContent = mail.pathname;
      part('subject').textContent = mail.searchParams.get('subject');
      part('body').textContent = mail.searchParams.get('body');
      part('status').textContent = text.hint;
      dialog.querySelector('.notify-open').href = link.href;
      dialog.showModal();
    });
  });
  part('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(part('to').textContent);
      part('status').textContent = text.copied;
    } catch {
      getSelection().selectAllChildren(part('to'));
      part('status').textContent = text.failed;
    }
  });
  part('close').addEventListener('click', () => dialog.close());
  // 外側の暗い所を押したら閉じる。
  dialog.addEventListener('click', event => {
    const box = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
  });
})();
