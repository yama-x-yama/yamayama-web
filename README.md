# yama × yama. Website

`site/` が公開するLPです。元のClaudeデザインとZIPはローカルに保存し、Gitと公開対象から除外しています。ビルドや依存ライブラリのインストールは不要です。

## 編集するファイル

- `site/index.html`: 文言、アプリ紹介、リンク、問い合わせ先
- `site/en/index.html`: トップページの英語版。`tools/home-en.mjs` が作るので、手で直しません（下の「英語版を作り直す」）
- `site/home.css` / `site/home.js` / `site/home/`: トップページだけの見た目、動き、画像（共通の部品は `site/styles.css`）
- `site/styles.css`: デザイン、レスポンシブ表示、アニメーション
- `site/main.js`: 初回イントロ、スキップ、リプレイ。JavaScriptが無効でも本文を表示します。
- `site/medziq/`: Medziq.の製品ページ、学習デモ、知識マップ、開発版の画面。

問い合わせ先: `kajiyama@yamaxyama.com`

公式Instagram: [@yamaxyama.studio](https://www.instagram.com/yamaxyama.studio/)

トップページのAppsは「App Storeで配信中」と「開発中」の2段です。配信が始まったアプリは、`<article class="app">` を上の段（`apps-3`）に移し、App Storeのボタンを付けます。作戦ボードの競技を足すときは、`.sports` のリンクと `.boards-track` の `<article class="board">` を同じ順番で1つずつ足し、見出しの「10競技」、Our Appsと開始画面の本数、フッターの「10競技の作戦ボード」も直します。Our Gamesに新作を足すときは、いまの大きな枠を下の一覧の先頭に移し、新作を大きな枠に入れます。

トップページと、9競技の作戦ボード、Tactics Boardのページ（日本語と英語）にある「配信開始のお知らせを受け取る」（英語は「Email me when it’s out」）は、下書き入りのメール（`mailto:`）を開きます。サイトにはアドレスを保存しません。届くメールの件名は「（アプリ名）の配信開始のお知らせを希望」、英語のページからは「（アプリ名） release notice」です。8競技（ネットボールなど）のボタンは、単独のアプリではなく「Tactics Board」のお知らせとして届きます。`data-from="元のアプリ名"` を付けると、Tactics Boardに入ることが開いた画面に出ます。宛先は、作戦ボードがどれも `yamasaki@yamaxyama.com`、Day Maxerが `support@ourpins.app`、Medziq.が `support@medziq.com` です。配信が始まったら、この2つの件名で受信箱を検索し、1人ずつ、またはBCCで一度だけお知らせします。「Netball Board」のような8競技の名前で届いた古いメールにも、Tactics Boardの配信を知らせます。そのあと、トップページのカードと、その競技の日本語と英語のページのボタン（1ページに2か所）をApp Storeのリンクに替えます。押したときに開く画面は `site/notify.css` と `site/notify.js` にあり、`data-notify="アプリ名"` を付けた `mailto:` のリンクで動きます。直したら、読み込んでいるページの `?v=` も上げます。

OurPinsとほんのメモのカードにはApp Storeと公式サイトへのリンク、語録部のカードにはApp Storeへのリンクがあります。Day Maxer、Lacrosse Board、Rugby Board、Netball Board、Handball Board、Field Hockey Board、Water Polo Board、Ultimate Board、Gaelic Board、Floorball Board、Aussie Rules Board、Medziq.は「開発中」の見出しの下にあります。Medziq.のカードからは[公式サイト](https://medziq.com/)、Rugby Boardのカードからは[公式サイト](https://yamaxyama.com/rugby-board/)を開けます。Rugby Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/rugby-board/` にあります（2026-12-09に ourpins.app から移しました）。グラウンドの線と駒の配置 `site/rugby-board/fields.js` は、アプリのリポジトリ（`yama-x-yama/rugbyboard`）の `docs/preview/export-fields.ts` で書き出したもので、手で編集しません。プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じなので、変えるときは両方を直します。
Netball Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/netball-board/` にあり、Rugby Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/netballboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Handball Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/handball-board/` にあり、Netball Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/handballboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Field Hockey Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/field-hockey-board/` にあり、Handball Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/fieldhockeyboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Water Polo Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/water-polo-board/` にあり、Field Hockey Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/waterpoloboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Ultimate Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/ultimate-board/` にあり、Water Polo Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/ultimateboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Gaelic Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/gaelic-board/` にあり、Ultimate Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/gaelicboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Floorball Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/floorball-board/` にあり、Gaelic Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/floorballboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Aussie Rules Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/aussie-rules-board/` にあり、Floorball Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/aussierulesboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。

Tactics Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/tactics-board/` にあります。8競技（ネットボール、ハンドボール、フィールドホッケー、水球、アルティメット、ゲーリックフットボール、フロアボール、オーストラリアンフットボール）を1つにまとめたアプリで、上の8競技の単独のアプリの代わりにApp Storeへ出します（Rugby BoardとLacrosse Boardは単独のまま）。`fields.js` は手で編集せず、アプリのリポジトリ（`yama-x-yama/tacticsboard`）の `tools/preview/export-fields.ts` で書き出し、ここの `node tools/tactics-fields.mjs <書き出したファイル>` で作ります。プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じなので、変えるときは両方を直します。トップページのカードと、8競技の単独のページは、配信が始まったら直します。お知らせのボタンだけは、先にTactics Board宛てに変えてあります。

`site/app-ads.txt` は、広告を出すアプリのAdMobの持ち主を並べたファイルです。1行が1つのAdMobアカウントで、2つとも使っています。足すときは、前の行を消さずに足します。

## 英語版を作り直す

トップページの英語版（https://yamaxyama.com/en/ ）は、`site/index.html` と、`tools/home-en.mjs` にある訳の表から作ります。**`site/index.html` を直したら、必ず作り直して一緒にコミットします。**

```
node tools/home-en.mjs          # 作り直す
node tools/home-en.mjs --check  # 最新かどうかだけを見る
```

訳のない日本語があると、その文を並べて止まり、英語版は前のまま残ります。出てきた文を `words` に足してください。ゲームを足したときは `games` に英語の名前を、新しいジャンルなら `genres` にも足します。英語の名前は、一覧で日本語の名前と並べて出ます。リンク先に英語のページがあるもの（作戦ボードの9競技、OurPins、Medziq.、お店の見本）は、英語のほうを開きます。

## ゲーム一覧に作品を追加する

1. `site/games/` に作品画像を置き、`site/games/index.html` の `#library` 内にある `<article class="entry">` を1つ複製します。新しい作品を上に置くと、同日の作品がその順で並びます。
2. `id` は他と重複しない英数字の名前にします。公開後は `/games/その名前/` が作品の紹介・共有URLです。従来の `/games/#その名前` も一覧の詳細画面を開くのでIDは変えません。遊び方の `summary` などにも固有のIDを付けます。
3. `data-genre` は `party`（パーティー）、`sports`（スポーツ）、`action`（アクション）、`comedy`（大喜利）、`story`（ストーリー）のいずれかです。`data-reading` に読み仮名、`data-keywords` に別名や検索語を記入します。
4. 一覧への追加日を `time` の属性と表示に入れ、作品名、画像、紹介文、人数や対応端末、プレイ先、遊び方を更新します。画像は中央を横長に切り取っても主役が収まるものを使います。
5. `data-players` に遊べる人数を「1人」「1〜8人」のように書きます。2人以上なら「友達と遊べる」に入ります。
6. 下の「News!」にも「新作」を1件足します。
7. 一覧の件数、絞り込み、検索、詳細、シェア、「新作」「今日の一本」はこの作品情報を使います。公開前にスマホ幅でマップと一覧から作品を開き、プレイ先と共有リンクを確認します。トップページでも紹介する場合は `site/index.html` 内の Our Games とフッターも更新し、英語版を作り直します。新作は大きな枠（`g-lead`）に置き、それまでの新作は `.g-shelf` の先頭に `<li>` で移します。PC幅では、最後の段の空きをGamesページへのマップが自動で埋めるので、何本になっても並びは直さなくて大丈夫です。

### 作品の紹介ページと検索用データ

- 一覧の各記事で、プレイ先は `.launch`、紹介先は `.game-guide` に指定します。後者のURLは `/games/記事のID/` です。カードの通常クリックでは引き続き一覧の詳細が開き、別タブやシェアでは紹介ページを開きます。
- `tools/game-copy.mjs` にジャンル、検索結果用の見出しと説明、最初に知りたいポイント、関連作品のIDを記入します。起動先、画像、人数、遊び方の本文は一覧の記事から取り込みます。
- 一覧の記事を編集したときも、次のコマンドで各作品のHTML、一覧の構造化データ、サイトマップを作り直します。生成物も一緒にコミットします。トップの紹介リンクとフッターも `/games/記事のID/` に合わせ、英語版は上記の手順で更新します。

```
node tools/game-guides.mjs
node tools/game-guides.mjs --check
node tools/home-en.mjs --check
```

本番公開後は [Search Console](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Ayamaxyama.com) で [サイトマップ](https://yamaxyama.com/sitemap.xml) の読み込みを確認できます。検出された件数と検索に登録された件数は別です。

## 無礼者！マナーサバイバル（site/bureimono/）

中身は `yama-x-yama/bureimono` で作り、そこの `python tools/site.py <このフォルダ>` で書き出したものです。手で編集しないでください（次の書き出しで消えます）。`site/bureimono/images/` と、`site/games/bureimono*.webp`、一覧の紹介文は、こちらで直してかまいません。

## マッチしました（site/match/）

このフォルダが元データです。ビルドはありません。会話、章、結末の文章は `story.js`、動きと画面は `game.js`、見た目は `style.css`、写真（AIで生成）は `img/`、音は `audio/`（出どころは `CREDITS.txt`）にあります。直したら、`index.html` の `?v=` の数字を1つ上げます。進み具合は、遊んだ人のブラウザ（`localStorage` の `matakondone.v1`。旧題の名前のまま変えない）だけに保存します。

## News! を足す

`site/games/index.html` の `<ol class="news-list">` のいちばん上に `<li>` を1つ足します。`kind` は「新作」「更新」「お知らせ」のどれかです。`data-game` に作品の `id` を書くと、画像とリンクが付き、そのゲームの詳細にも新しい3件まで出ます。前に見た人には、増えた件数だけ「未読」が付きます。古いお知らせは消さずに残してください。

## いいね

- 数を数えるのは `likes/` のCloudflare Worker（`yamaxyama-games`）です。サイト本体の公開対象は `site/` だけなので、いいね機能を直したら別に公開します。保存するのは、ゲームのID、ブラウザごとの無作為な番号、日時だけです。
- 作品を足してもWorkerは直しません。はじめて「いいね」された作品は、公開中のGamesページに `class="entry" id="作品のid"` があるかを見て数え始めます。
- Workerにつながらないときも押せます。記録はブラウザに残り、次に開いたときに送ります。
- 画面側は `site/games/likes.js`、マップの星は `site/games/sky.js` です。マップの絵を差し替えたら、`sky.js` の空の形（`SKYLINES`）と文字の場所（`WORDS`）も合わせます。

公開（Cloudflareにログイン済みのwranglerが必要）:

```
cd likes
npx wrangler deploy
```

手元で試すときは、`site/` を `http://localhost:8123` で開けるようにしてから次を実行します。`localhost` で開いたGamesページは、このWorkerにつながります。

```
cd likes
npx wrangler dev --port 8787 --var ALLOWED_ORIGIN:http://localhost:8123 --var GAMES_PAGE:http://localhost:8123/games/
node test.mjs
```

## Cloudflare Workersでの公開

[本番サイト](https://yamaxyama.com/) は `yamaxyama-web`（Workers Static Assets）から配信します。[yama-x-yama/yamayama-web](https://github.com/yama-x-yama/yamayama-web) の `main` にpushすると、CloudflareのWorkers Buildsがリポジトリ直下の `wrangler.jsonc` を読み、`site/` を自動公開します。ビルド工程はありません。ゲームの「いいね」用Workerとはアカウントが異なるため、サイトの公開にはGit連携を使います。

- GitHubのコミットに付く **Workers Builds: yamaxyama-web** で公開結果を確認します。
- 公開後に [Check Workers site](https://github.com/yama-x-yama/yamayama-web/actions/workflows/check-workers.yml) を実行すると、サイトマップの全ページと主要ファイル、転送、404を照合できます。対象は通常 `production` です。`workers` を選ぶと検索対象外にした `workers.dev` 側を確認できます。
- 本番のHTMLを照合する際は、Cloudflare Web Analyticsが末尾に追加する計測タグだけを除きます。

### ドメインと転送

- Cloudflare DNSのルートドメインはプロキシを有効にし、`yamaxyama.com/*` のWorkerルートで配信します。A・AAAAの値には切り戻し用にGitHub Pagesのアドレスを残しています。
- `www` は `yamaxyama.com` を参照するプロキシ有効のCNAMEです。Cloudflareの「yamaxyama.com - HTTPS and canonical host」ルールで、www付きとHTTPのリクエストをパス・クエリごと `https://yamaxyama.com` へ301転送します。
- 旧ゲームURLの転送は `site/_redirects`、検証用ホストの `noindex` は `site/_headers`、見つからないページは `site/404.html` で管理します。`site/.assetsignore` でGitHub Pages用の `CNAME` と `.nojekyll` をWorkersの公開対象から外しています。

### 切り戻し

通常はCloudflareで直前の正常なデプロイに戻します。GitHub Pagesへ戻す場合は、[手動公開ワークフロー](https://github.com/yama-x-yama/yamayama-web/actions/workflows/deploy-pages.yml) を実行し、Pages側の独自ドメインとHTTPS証明書を確認します。ルートドメインのA・AAAAをすべてDNS onlyにし、`www` を `yama-x-yama.github.io` 宛てのDNS onlyに戻してから、両方のURLを確認します。旧設定の `yamaxyama.com.zone` は一括インポートせず、メールのMX・TXTは維持します。

## Day Maxer public pages

- `site/day-maxer/privacy/` and `site/day-maxer/support/` serve the app links.
- Update these alongside Day Maxer feature changes. AI/account sections distinguish older releases from the current local ring-first app.
- Existing Day Maxer contact addresses are retained; this move does not change DNS or shared email configuration.
