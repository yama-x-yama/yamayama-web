# yama × yama. Website

`site/` が公開するLPです。元のClaudeデザインとZIPはローカルに保存し、Gitと公開対象から除外しています。ビルドや依存ライブラリのインストールは不要です。

## 編集するファイル

- `site/index.html`: 文言、アプリ紹介、リンク、問い合わせ先
- `site/en/index.html`: トップページの英語版。`tools/home-en.mjs` が作るので、手で直しません（下の「英語版を作り直す」）
- `site/shell.css` / `site/shell.js`: スタジオのページ（トップ、Games、お店の方へ、利用案内、404）で共通の土台。上の帯、メニュー、ボタン、フッター、×で開く動き
- `site/home.css` / `site/home.js` / `site/home/`: トップページだけの見た目、動き、画像
- `site/home-boards.js`: トップページの作戦ボードで動くピッチ。線と選手の位置は、各競技の `fields.js` を読みます。
- `site/games/catalog.css` / `site/games/guide.css` / `site/inbound/style.css`: Gamesの一覧、作品の紹介ページ、お店の方へのページだけの見た目
- `site/fonts/`: 使う文字だけにした書体。`tools/fonts.py` が作ります（下の「書体」）
- `site/styles.css` / `site/main.js` / `site/games/games.css`: 以前のデザインのファイル。いまはどのページも読んでいません。
- `site/medziq/`: Medziq.の製品ページ、学習デモ、知識マップ、開発版の画面。

問い合わせ先: `kajiyama@yamaxyama.com`

公式Instagram: [@yamaxyama.studio](https://www.instagram.com/yamaxyama.studio/)

### 見た目の決まり

スタジオのページは「×（掛け算）」を骨組みにしています。色は黒と白だけで、ほかの色は作品の絵や写真が持ってきます。角は丸めず、斜めに切ります。アプリもゲームも「友達 × 地図」「失踪 × マッチングアプリ」のように、2つの言葉の掛け算で紹介します。アプリごとのページ（`*-board/`、`medziq/`、`day-maxer/` など）と、お店の見本（`inbound/demo/` の各店）は、それぞれのデザインのままです。

長い見出しには、折り返してよい場所に `<wbr>` を入れます。`<wbr>` のある文は、どのブラウザでもそこでだけ折り返します。入れないと、iPhoneのSafariでは「ありがと／う。」のように言葉の途中で切れます。英語版を作るときは、`<wbr>` を自動で外します。

### はじめの動き

トップページを開くと、kajiyamaとyamasakiが左右から来てぶつかり、×が生まれて「yama × yama.」になり、その×が画面を4つの扉に割ります。約3秒で、押す、スクロールする、キーを押す、のどれでも飛ばせます。

- 全部を見せるのは、サイトを開いたとき（その訪問ではじめてトップを見たときと、再読み込み）です。ゲームの紹介などからトップに戻ったときは、短い動きだけにします。`/#games` のような場所を指すリンクと、端末の「視差効果を減らす」がオンのときは出しません。フッターの「はじめの動きをもう一度見る」でいつでも見られます。
- いつ見せるかは `site/index.html` の `<head>` にある1行の `<script>` で決めています（見た印は `sessionStorage` の `yxy-intro`）。
- 動きは `site/home.js` の `intro()` にあります。時間は `HIT`（ぶつかる）、`ZOOM`（kajiとsakiが外へ出る）、`SPLIT`（画面が割れる）、`DONE`（終わり）で、単位はミリ秒です。

### Apps

`site/index.html` の `#apps` では、上に並ぶ名前（`.tabs`）と `<article class="app">` を**同じ順番で**1つずつ書きます。配信が始まったアプリは、名前を「開発中」から「配信中」の列に、`<article>` も同じ順番の場所に移し、お知らせのボタンをApp Storeのボタンに替えます。最初に開いておくアプリに `is-on` を付けます。開始画面の扉にある「3つ配信中、6つ開発中」と、フッターも直します（作戦ボードは、Lacrosse Board、Rugby Board、Tactics Boardの3つと数えています）。

作戦ボードの競技を足すときは、`.sports` のリンクと `<article class="sport">` を同じ順番で1つずつ、`site/home-boards.js` の `SPORTS` に1行足し、フッターの「10競技の作戦ボード」も直します。

### お知らせのボタン

トップページと、9競技の作戦ボード、Tactics Boardのページ（日本語と英語）にある「配信開始のお知らせを受け取る」（英語は「Email me when it’s out」）は、下書き入りのメール（`mailto:`）を開きます。サイトにはアドレスを保存しません。届くメールの件名は「（アプリ名）の配信開始のお知らせを希望」、英語のページからは「（アプリ名） release notice」です。8競技（ネットボールなど）のボタンは、単独のアプリではなく「Tactics Board」のお知らせとして届きます。`data-from="元のアプリ名"` を付けると、Tactics Boardに入ることが開いた画面に出ます。宛先は、作戦ボードがどれも `yamasaki@yamaxyama.com`、Day Maxerが `support@ourpins.app`、Medziq.が `support@medziq.com` です。配信が始まったら、この2つの件名で受信箱を検索し、1人ずつ、またはBCCで一度だけお知らせします。「Netball Board」のような8競技の名前で届いた古いメールにも、Tactics Boardの配信を知らせます。そのあと、トップページの紹介と、その競技の日本語と英語のページのボタン（1ページに2か所）をApp Storeのリンクに替えます。押したときに開く画面は `site/notify.css` と `site/notify.js` にあり、`data-notify="アプリ名"` を付けた `mailto:` のリンクで動きます。直したら、読み込んでいるページの `?v=` も上げます。トップページでの見た目だけは、`site/home.css` の終わりで上書きしています。

### アプリごとのページ

OurPinsとほんのメモの紹介にはApp Storeと公式サイトへのリンク、語録部の紹介にはApp Storeへのリンクがあります。Day Maxer、Lacrosse Board、Rugby Board、Netball Board、Handball Board、Field Hockey Board、Water Polo Board、Ultimate Board、Gaelic Board、Floorball Board、Aussie Rules Board、Medziq.は「開発中」の列にあります。Medziq.の紹介からは[公式サイト](https://medziq.com/)、Rugby Boardの紹介からは[公式サイト](https://yamaxyama.com/rugby-board/)を開けます。Rugby Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/rugby-board/` にあります（2026-12-09に ourpins.app から移しました）。グラウンドの線と駒の配置 `site/rugby-board/fields.js` は、アプリのリポジトリ（`yama-x-yama/rugbyboard`）の `docs/preview/export-fields.ts` で書き出したもので、手で編集しません。プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じなので、変えるときは両方を直します。
Netball Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/netball-board/` にあり、Rugby Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/netballboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Handball Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/handball-board/` にあり、Netball Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/handballboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Field Hockey Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/field-hockey-board/` にあり、Handball Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/fieldhockeyboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Water Polo Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/water-polo-board/` にあり、Field Hockey Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/waterpoloboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Ultimate Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/ultimate-board/` にあり、Water Polo Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/ultimateboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Gaelic Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/gaelic-board/` にあり、Ultimate Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/gaelicboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Floorball Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/floorball-board/` にあり、Gaelic Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/floorballboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。
Aussie Rules Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/aussie-rules-board/` にあり、Floorball Boardと同じ作りです（`fields.js` はアプリのリポジトリ `yama-x-yama/aussierulesboard` の `docs/preview/export-fields.ts` で書き出すので手で編集せず、プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じです）。

Tactics Boardのページ（紹介・サポート・プライバシーポリシー、日本語と英語）は `site/tactics-board/` にあります。8競技（ネットボール、ハンドボール、フィールドホッケー、水球、アルティメット、ゲーリックフットボール、フロアボール、オーストラリアンフットボール）を1つにまとめたアプリで、上の8競技の単独のアプリの代わりにApp Storeへ出します（Rugby BoardとLacrosse Boardは単独のまま）。`fields.js` は手で編集せず、アプリのリポジトリ（`yama-x-yama/tacticsboard`）の `tools/preview/export-fields.ts` で書き出し、ここの `node tools/tactics-fields.mjs <書き出したファイル>` で作ります。プライバシーポリシーの本文はアプリ側の `docs/privacy-policy.md` と同じなので、変えるときは両方を直します。トップページの紹介と、8競技の単独のページは、配信が始まったら直します。お知らせのボタンだけは、先にTactics Board宛てに変えてあります。

起きたら0円（仮の名前）の紹介ページは `site/okitara/` にあります（日本語だけ）。寝坊した日の金額を前の夜に自分で決め、朝、起きた証明ができれば0円になるサービスです。アプリは鳴り、ウェブ版は鳴りません（どちらも準備中）。売り文句は「鳴る」ではなく「証明で0円」にします。いまは試し版で、お金は動きません。中身は `yama-x-yama/okitara-zero` で作っています。絵はすべて `index.html` の中の SVG、動きは `okitara.js` です（外の部品は使いません）。アプリの画面が変わったら、`index.html` の `.phone` の中と、トップページの `s-okitara`（電話の絵）を直します。夜が明ける場面は `site/okitara/dawn/`、紹介動画は `site/okitara/assets/film.mp4`（5MBまで。`?v=` も上げる）、アイコンは `icon-96.png`・`favicon-32.png`・`apple-touch-icon.png`・`og.png` です。使った人の声は `okitara.js` の `VOICES` に入れると出ます。文言を変えたら `tools/okitara-fonts.py` で書体（LINE Seed JP と Shippori Mincho、どちらも OFL）を作り直します。名前が決まったら、フォルダ名とトップページの名前を直します。

`site/app-ads.txt` は、広告を出すアプリのAdMobの持ち主を並べたファイルです。1行が1つのAdMobアカウントで、2つとも使っています。足すときは、前の行を消さずに足します。

## 英語版を作り直す

トップページの英語版（https://yamaxyama.com/en/ ）は、`site/index.html` と、`tools/home-en.mjs` にある訳の表から作ります。**`site/index.html` を直したら、必ず作り直して一緒にコミットします。**

```
node tools/home-en.mjs          # 作り直す
node tools/home-en.mjs --check  # 最新かどうかだけを見る
```

訳のない日本語があると、その文を並べて止まり、英語版は前のまま残ります。出てきた文を `words` に足してください。ゲームを足したときは `games` に英語の名前、`formulas` に掛け算の言葉、新しいジャンルなら `genres` にも足します。アプリの掛け算の言葉は `mixes` です。英語の名前は、日本語の名前と並べて出ます。リンク先に英語のページがあるもの（作戦ボードの9競技、OurPins、Medziq.、お店の見本）は、英語のほうを開きます。

## ゲーム一覧に作品を追加する

1. `site/games/` に作品画像を置き、`site/games/index.html` の `#library` 内にある `<article class="entry">` を1つ複製します。新しい作品を上に置くと、同日の作品がその順で並びます。
2. `id` は他と重複しない英数字の名前にします。公開後は `/games/その名前/` が作品の紹介・共有URLです。従来の `/games/#その名前` も一覧の詳細画面を開くのでIDは変えません。遊び方の `summary` などにも固有のIDを付けます。
3. `data-genre` は `party`（パーティー）、`sports`（スポーツ）、`action`（アクション）、`comedy`（大喜利）、`story`（ストーリー）のいずれかです。`data-reading` に読み仮名、`data-keywords` に別名や検索語を記入します。
4. 一覧への追加日を `time` の属性と表示に入れ、作品名、画像、紹介文、人数や対応端末、プレイ先、遊び方を更新します。画像は中央を横長に切り取っても主役が収まるものを使います。長い作品名は、`<h2>` の中の折り返してよい場所に `<wbr>` を入れます。
5. `data-players` に遊べる人数を「1人」「1〜8人」のように書きます。2人以上なら「友達と遊べる」に入ります。
6. 下の「News!」にも「新作」を1件足します。
7. 一覧の件数、絞り込み、検索、詳細、シェア、「新作」「今日の一本」はこの作品情報を使います。公開前にスマホ幅でマップと一覧から作品を開き、プレイ先と共有リンクを確認します。トップページでも紹介する場合は、下の「トップページのGames」のとおりに足します。

### トップページのGames

`site/index.html` の `<ul class="strips">` のいちばん上に、`<li class="strip">` を1つ足します。`is-on` と `<b class="new">新作</b>` は、それまでの新作から外して、新しい作品に移します。帯は何本になっても自動で並びます。`site/home.css` の `--tall`（描く前の高さの見積もり）に2か所ある「10」だけは、先頭を除いた本数に直します。

- `strip-mix` は「失踪 × マッチングアプリ」のような掛け算の2語です。`tools/game-copy.mjs` の `mix` と同じ言葉にします（違うと `tools/game-guides.mjs` が止まります）。
- 絵のどこを見せるかは、`<li>` の `style` で決めます。`--fx`（開いたとき）、`--fx-off`（閉じているとき）、`--fx-m`（スマホで先頭のとき）が横の位置です。絵の中の文字が題名と重なるときは、`--z`（拡大）、`--y`（上下の位置）、`--floor`（下から黒く塗る高さ。スマホは `--floor-m`）でよけます。
- 開始画面の扉にある「11の無料ブラウザゲーム」と、フッターの一覧も直し、英語版を作り直します。

### 作品の紹介ページと検索用データ

- 一覧の各記事で、プレイ先は `<a class="btn launch">`、紹介先は `.game-guide` に指定します。後者のURLは `/games/記事のID/` です。カードの通常クリックでは引き続き一覧の詳細が開き、別タブやシェアでは紹介ページを開きます。
- `tools/game-copy.mjs` に掛け算の2語（`mix`）、ジャンル、検索結果用の見出しと説明、最初に知りたいポイント、関連作品のIDを記入します。起動先、画像、人数、遊び方の本文は一覧の記事から取り込みます。
- 一覧の記事を編集したときも、次のコマンドで各作品のHTML、一覧の構造化データ、サイトマップを作り直します。生成物も一緒にコミットします。トップの紹介リンクとフッターも `/games/記事のID/` に合わせ、英語版は上記の手順で更新します。

```
node tools/game-guides.mjs
node tools/game-guides.mjs --check
node tools/home-en.mjs --check
```

本番公開後は [Search Console](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Ayamaxyama.com) で [サイトマップ](https://yamaxyama.com/sitemap.xml) の読み込みを確認できます。検出された件数と検索に登録された件数は別です。

## お店の方へ（site/inbound/）

`site/inbound/index.html` と `site/inbound/demo/index.html` にある `<!-- cards:start -->` のような目印のあいだは、見本を作る `build.py`（このリポジトリにはありません）が書き込む場所です。目印と、中で使っているクラスの名前（`.reel-col`、`.chip`、`.pc`、`.pc-shot`、`.pc-meta`、`.pill` など）は変えないでください。見た目は `site/inbound/style.css` で直します。トップページの「見本は23種類」と、開始画面の扉の写真は手で直します。

## 書体

英数字はOutfit、日本語はLINE Seed JPです（どちらもSIL Open Font License。本文は `site/fonts/OFL.txt`）。LINE Seed JPは全部入りだと重いので、使う文字だけを切り出したものを `site/fonts/` に置いています。

文言を変えただけなら、何もしなくて大丈夫です。切り出したものにない文字は、Google FontsのLINE Seed JPが後から補います。新しい文言が増えてきたら作り直すと、その分だけ軽くなります。書体の名前や範囲は `site/shell.css` に書き込まれるので、一緒にコミットします。`site/fonts/` のファイルは見た人のブラウザに1年残ります（`site/_headers`）。LINE Seed JPは作り直すと名前が変わりますが、`outfit.woff2` を差し替えるときは手で名前を変えてください。

```
pip install fonttools brotli
python3 tools/fonts.py
```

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
- 旧ゲームURLの転送は `site/_redirects`、検証用ホストの `noindex` と書体のキャッシュは `site/_headers`、見つからないページは `site/404.html` で管理します。`site/.assetsignore` でGitHub Pages用の `CNAME` と `.nojekyll` をWorkersの公開対象から外しています。
- 書体のキャッシュは10分です。長くしないでください。公開してから行き渡るまでの1分ほどは、新しい書体が404になることがあり、ブラウザはその404も同じ期間だけ覚えます。手元で試すと、1年の設定ではその間に開いたChromeで、再読み込みしても書体が戻りませんでした。

### 切り戻し

通常はCloudflareで直前の正常なデプロイに戻します。GitHub Pagesへ戻す場合は、[手動公開ワークフロー](https://github.com/yama-x-yama/yamayama-web/actions/workflows/deploy-pages.yml) を実行し、Pages側の独自ドメインとHTTPS証明書を確認します。ルートドメインのA・AAAAをすべてDNS onlyにし、`www` を `yama-x-yama.github.io` 宛てのDNS onlyに戻してから、両方のURLを確認します。旧設定の `yamaxyama.com.zone` は一括インポートせず、メールのMX・TXTは維持します。

## Day Maxer public pages

- `site/day-maxer/privacy/` and `site/day-maxer/support/` serve the app links.
- Update these alongside Day Maxer feature changes. AI/account sections distinguish older releases from the current local ring-first app.
- Existing Day Maxer contact addresses are retained; this move does not change DNS or shared email configuration.
