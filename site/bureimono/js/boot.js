// main.js が動き出す前に止まった時の見張り。部品のファイルが1つ届かない・3Dの準備に失敗した時、だまって「したく中…」のままにしない。
// 失敗なら1回は自動で開き直し、2回目は「もう一度」のボタンを出す。遅いだけの時（25秒）は、開き直さずボタンだけ出す（届いたら、そのまま始まる）。main.js が動き出したら（window.G ができたら）、あとは main.js の stuck() に任せる
(function () {
  var done = 0, KEY = 'bureimono-retry';
  function tried() { try { var n = +sessionStorage.getItem(KEY) || 0; sessionStorage.setItem(KEY, n + 1); return n; } catch (e) { return 1; } }
  function fail(e) {
    if (done || window.G) return; done = 1;
    var gl = /webgl/i.test((e && e.message) || '');
    if (e && !gl && !tried()) { location.reload(); return; }
    var l = document.getElementById('load'); if (!l) return;
    l.hidden = false; l.style.opacity = 1;
    l.innerHTML = '<p>' + (gl ? '3Dの画面を 出せませんでした。<br>ほかのタブや アプリを 閉じて、もう一度<br><small>Could not start 3D. Close other tabs and try again.</small>' : '読みこみに、時間がかかっています<br><small>This is taking too long.</small>') + '<br><br><button class="plate">もう一度 / Try again</button></p>';
    l.querySelector('button').onclick = function () { location.reload(); };
  }
  addEventListener('error', fail, true);
  setTimeout(fail, 25000);
  var t = setInterval(function () { if (window.G) { clearInterval(t); try { sessionStorage.removeItem(KEY); } catch (e) { /* 使えない所では何もしない */ } } }, 1000);
})();
