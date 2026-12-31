// トップページの英語版（site/en/index.html）を、日本語版（site/index.html）と下の訳から作る。
//   node tools/home-en.mjs          作り直す。訳のない日本語があれば、その行を並べて止まる
//   node tools/home-en.mjs --check  今の英語版が最新かどうかだけを見る
// site/en/index.html は手で直さない。日本語版かこの訳を直して、作り直す。
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const at = path => new URL('../site/' + path, import.meta.url);

// ゲームの名前。帯を開いたときは、日本語の名前も小さく添える。
const games = {
  'マッチしました': 'It’s a Match',
  '無礼者！マナーサバイバル': 'Japan Manners',
  '十五年目の空き瓶': 'The Empty Bottle',
  '見てて': 'Keep Watching',
  'おじゃまします': 'Pardon the Intrusion',
  '父のカーナビ': 'Dad’s GPS',
  'バズれ！': 'Go Viral!',
  '枕投げ Online': 'Pillow Fight Online',
  '写れ！': 'Get in the Shot!',
  'ちんちん侍 Online': 'Chinchin Samurai Online',
};
const genres = { 'アクション': 'Action', 'ストーリー': 'Story', 'スポーツ': 'Sports', '大喜利': 'Comedy', 'パーティー': 'Party', 'ホラー': 'Horror', 'ミステリー': 'Mystery' };

// アプリとゲームの「A × B」。英語の長さは、ステージの大きな字の大きさを決めるのに使う（1文字の高さを1とした幅）。
const mixes = {
  '友達': ['friends', 2.96], '地図': ['map', 1.93],
  '読書': ['books', 2.49], 'メモ': ['notes', 2.3],
  '仲間': ['crew', 2.05], '名言': ['quotes', 2.81],
  '作戦': ['plays', 2.2], '動画': ['video', 2.28],
  '音声': ['voice', 2.16], '時計': ['clock', 2.14],
  '講義': ['lecture', 2.86], '辞書': ['glossary', 3.51],
  '目覚まし': ['alarm', 2.6], 'お金': ['money', 3.1],
};
const formulas = {
  '失踪 × マッチングアプリ': 'Disappearance × dating app',
  '礼儀作法 × サバイバル': 'Etiquette × survival',
  '牛乳配達 × 謎解き': 'Milk round × mystery',
  '見守り × ホラー': 'Live feed × horror',
  '一軒家 × 忍び足': 'House × tiptoe',
  'ドライブ × 父の謎': 'Road trip × a father’s secret',
  'サッカー × 借用書': 'Football × IOUs',
  '大喜利 × 動画タイトル': 'Improv × video titles',
  '修学旅行 × 対戦': 'School trip × battle',
  '集合写真 × 背負い投げ': 'Group photo × judo throw',
  '侍 × 反射神経': 'Samurai × reflexes',
};

// 日本語 → 英語。タグごと書いてよい。長いものから順に置き換える。
const words = {
  // 検索と共有
  'yama × yama.｜スマホアプリと無料ブラウザゲーム': 'yama × yama. | Indie Apps & Free Browser Games',
  'yama × yama.（yamayama）の公式サイト。お出かけマップのOurPins、読書記録のほんのメモ、友達の名言を残す語録部などのスマホアプリと、ひとりでも友達とも遊べる無料ブラウザゲームを紹介します。': 'Discover apps and free browser games by yama × yama. Save places with OurPins, track books with Honmemo, or play a story game solo and a party game with friends.',
  'content="OurPins、ほんのメモ、語録部などのスマホアプリと、登録なしで遊べるブラウザゲームを作っています。"': 'content="Explore our mobile apps and play free browser games with friends or on your own. No sign-up needed."',

  // 上の帯と、最初の画面
  '本文へスキップ': 'Skip to content',
  'yama × yama. トップへ': 'yama × yama. Back to top',
  'aria-label="メイン"': 'aria-label="Main"',
  'メニューを閉じる': 'Close menu',
  '<p class="tag">小さなアイデアから、毎日をもっと面白く。</p>': '<p class="tag"><span class="nb">Apps and browser games</span> <span class="nb">from an indie studio.</span></p>',
  '3つ配信中、6つ開発中': '3 out now, 6 coming',
  '11の無料ブラウザゲーム': '11 free browser games',
  'お店の方へ<small>多言語ページ制作</small>': 'For shops<small>Pages in five languages</small>',
  '>お店の方へ<': '>For shops<',
  '絵の切り替えを止める': 'Pause the slideshow',
  '絵の切り替えを再生する': 'Play the slideshow',
  'yama × yama.（yamayama）は、毎日使いたくなるスマホアプリと、ブラウザですぐに遊べるゲームを作るインディースタジオです。': 'yama × yama. is an indie studio making apps for everyday life and games you can play right in your browser.',

  // Apps
  'アプリを選ぶ': 'Choose an app',
  '>配信中<': '>Out now<',
  '>開発中<': '>Coming<',
  '>作戦ボード<': '>Tactics boards<',
  '>App Storeで見る<': '>App Store<',
  '>公式サイト<': '>Website<',
  'OurPinsの公式サイト': 'OurPins website',
  'ほんのメモの公式サイト': 'Honmemo website, in Japanese',
  'Medziq.の公式サイト': 'Medziq. website',

  'OurPins のイメージ画面：友達の行きたい場所がピンで並ぶ地図': 'Illustration of OurPins: a map with pins for the places friends want to go',
  '行きたい場所をさがす': 'Search for a place',
  'つぎ、どこ行く？': 'Where to next?',
  'みんなの「行きたい」リスト': 'Everyone’s want-to-go list',
  '海の見えるカフェ': 'Café by the sea',
  'K と Y が行きたい': 'K and Y want to go',
  '夜景がきれいな丘': 'Hilltop at night',
  'Y が追加': 'Added by Y',
  '友達と行きたい場所を共有し、次のお出かけにつなげるソーシャルマップアプリ。': 'A social map where friends share the places they want to go, and turn them into the next day out.',

  'ほんのメモ のイメージ画面：読書中の本、気づきメモ、知識のつながり': 'Illustration of Honmemo: the book being read, a note, and a map of linked ideas',
  '読書の記録や気づきを蓄積し、知識をつなげる読書管理アプリ。': 'A reading journal that keeps your notes and links what you learn from book to book. In Japanese.',

  '語録部 のイメージ画面：仲間の語録がカードで並ぶフィード': 'Illustration of OurQuotes: a feed of cards with things friends have said',
  'いつものメンバー': 'The usual crew',
  'それ、ほぼ優勝。': 'Basically a win.',
  'K の語録 ・ きのう': 'K, yesterday',
  '寝れば治る、だいたい。': 'Sleep fixes most of it.',
  'Y の語録 ・ 3日前': 'Y, 3 days ago',
  '今日がいちばん若い。': 'Youngest I’ll ever be.',
  'K の語録 ・ 先週': 'K, last week',
  '＋ 語録をのこす': '+ Add a quote',
  '友達の面白い発言や忘れたくない言葉を、仲間同士で記録・共有するアプリ。': 'A private journal for your group: the funny things friends say, and the words you don’t want to forget.',

  // 作戦ボード
  '>10競技の作戦ボード<': '>Boards for 10 sports<',
  '選手とボールを動かして、戦術を動画でチームに共有。ラクロスとラグビーはそれぞれ専用のアプリで、ほかの8競技は<a href="/tactics-board/">Tactics Board</a>で開発中です。': 'Record a play and share the video with your team. We’re developing dedicated apps for lacrosse and rugby, and <a href="/tactics-board/">Tactics Board</a> for the other eight sports.',
  '競技を選ぶ': 'Choose a sport',
  '>ラクロス<': '>Lacrosse<',
  '>ラグビー<': '>Rugby<',
  '>ネットボール<': '>Netball<',
  '>ハンドボール<': '>Handball<',
  '>フィールドホッケー<': '>Field hockey<',
  '>水球<': '>Water polo<',
  '>アルティメット<': '>Ultimate<',
  '>ゲーリック<': '>Gaelic<',
  '>フロアボール<': '>Floorball<',
  '>オージールールズ<': '>Aussie rules<',
  'data-play="再生する">止める<': 'data-play="Play">Pause<',
  '配信開始のお知らせを受け取る': 'Email me when it’s out',
  'ラクロス界ではまだ少ない、本格的なデジタル作戦ボード。選手とボールの動きを記録・再生し、複雑な戦術も直感的に共有できるアプリ。': 'A full digital tactics board, still a rare thing in lacrosse. Record and replay the players and the ball, and share even a complex play so it’s easy to follow.',
  'ラグビーのための作戦ボード。スクラムやラインアウトをワンタップで並べ、選手とボールの動きを記録・再生して、動画でチームに共有できるアプリ。': 'A tactics board for rugby. Set a scrum or a lineout in one tap, record the move, and send it to your team as a video.',
  'ネットボールのための作戦ボード。センターパスやスローイン、サークルへのフィードをワンタップで並べ、選手とボールの動きを記録・再生して、動画でチームに共有できるアプリ。': 'A tactics board for netball. Set a centre pass, a throw-in or a feed into the circle in one tap, record the move, and send it to your team as a video.',
  'ハンドボールのための作戦ボード。7mスローやフリースロー、3:3のオフェンスをワンタップで並べ、選手とボールの動きを記録・再生して、動画でチームに共有できるアプリ。': 'A tactics board for handball. Set a 7-metre throw, a free throw or a 3:3 attack in one tap, record the move, and send it to your team as a video.',
  'フィールドホッケーのための作戦ボード。ペナルティコーナーやロングコーナー、フリーヒットをワンタップで並べ、選手とボールの動きを記録・再生して、動画でチームに共有できるアプリ。': 'A tactics board for field hockey. Set a penalty corner, a long corner or a free hit in one tap, record the move, and send it to your team as a video.',
  '水球のための作戦ボード。6対5やペナルティスロー、コーナースローをワンタップで並べ、選手とボールの動きを記録・再生して、動画でチームに共有できるアプリ。': 'A tactics board for water polo. Set a 6 on 5, a penalty throw or a corner throw in one tap, record the move, and send it to your team as a video.',
  'アルティメットのための作戦ボード。プルやブリック、バーティカルスタックをワンタップで並べ、選手とディスクの動きを記録・再生して、動画でチームに共有できるアプリ。': 'A tactics board for ultimate. Set a pull, a brick or a vertical stack in one tap, record the players and the disc, and send it to your team as a video.',
  'ゲーリックフットボールのための作戦ボード。キックアウトやペナルティ、45をワンタップで並べ、選手とボールの動きを記録・再生して、動画でチームに共有できるアプリ。': 'A tactics board for Gaelic football. Set a kick-out, a penalty or a ‘45’ in one tap, record the move, and send it to your team as a video.',
  'フロアボールのための作戦ボード。フリーヒットやペナルティショット、パワープレーをワンタップで並べ、選手とボールの動きを記録・再生して、動画でチームに共有できるアプリ。': 'A tactics board for floorball. Set a free-hit, a penalty shot or a power play in one tap, record the move, and send it to your team as a video.',
  'オーストラリアンフットボールのための作戦ボード。キックインやセットショット、フォワードへのエントリーをワンタップで並べ、選手とボールの動きを記録・再生して、動画でチームに共有できるアプリ。': 'A tactics board for Australian rules football. Set a kick-in, a set shot or a forward entry in one tap, record the move, and send it to your team as a video.',

  // Day Maxer、Medziq.
  'Day Maxer のイメージ画面：一日を見渡す円形タイムラインと音声入力': 'Illustration of Day Maxer: the whole day on a round timeline, and voice input',
  '実際の時刻は 8:00': 'The real time is 8:00',
  'チーム定例': 'Team meeting',
  'ランチ': 'Lunch',
  '開発タイム': 'Build time',
  '「明日10時に歯医者」': '“Dentist at 10”',
  '音声AIで予定を簡単に入力。円形タイムラインで一日を見渡し、時間を早める「Early Clock」で遅刻を防ぎ、実際の過ごし方も振り返れるアプリ。': 'Say your plans aloud and voice AI adds them. See the whole day on a round timeline, set the clock ahead with Early Clock so you leave on time, and look back at how the day really went.',
  '>サポート（英語）<': '>Support<',
  'Medziq.で「腎小体の構造」の横にページ情報を開き、糸球体の用語解説と出典を確認する画面': 'Medziq. showing a lecture page on the renal corpuscle, with a panel beside it that explains the glomerulus and cites its sources',
  '医学の講義資料にApple Pencilで書き込みながら、隣のパネルで用語を調べられるiPad向け学習アプリ。授業のメモは一問一答や穴埋め問題にして復習できます。': 'An iPad study app for medical students. Write on lecture slides with Apple Pencil and look up terms in the panel beside them, then review your notes as quick Q&amp;A or fill-in-the-blank questions.',
  'Medziq.の新しいサイトの試作を見る': 'See a preview of the new Medziq. site',
  '>新サイトの試作<': '>New site preview<',

  // 起きたら0円（仮の名前）
  '起きたら0円 のイメージ画面：7:15までに証明すると0円。しめきりまで、あと12分33秒': 'Illustration of Okitara Zero: prove you are up by 7:15 and it costs nothing, with 12 minutes 33 seconds left',
  'あと12:33': '12:33 left',
  '7:15までに証明で0円': '¥0 if you’re up by 7:15',
  '>起きた<': '>I’m up<',
  'しめきりまでに起きたと証明できた日は0円。寝坊したら、自分で決めた金額を払う目覚ましアプリです。30歩あるくか、洗面所などのバーコードを読んで止めます。App Storeで準備中。いまは試し版で、お金は動きません。': 'An alarm clock that costs nothing on the days you prove you are up in time. Oversleep, and you pay an amount you chose yourself. Walk 30 steps or scan a barcode, like one in your bathroom, to stop it. Coming to the App Store. This is a trial version: no money moves yet.',
  '>紹介ページを見る<': '>About the app (Japanese)<',
  '>起きたら0円<': '>Okitara Zero<',

  // Games
  'ひとりで謎を解く物語から、友達と対戦できるパーティーゲームまで。登録なしで遊べる無料ブラウザゲームです。': 'Play a mystery on your own or challenge friends to a party game. Free in your browser, with no sign-up. Most games are in Japanese.',
  '>すべてのゲーム<': '>All games<',
  '>新作<': '>New<',
  '>今すぐ遊ぶ<': '>Play now<',
  '>ゲームの紹介<': '>About the game<',
  '親友が消えた。最後に会っていた誰かを、同じマッチングアプリで探す。スマホの画面だけで進む物語。': 'Your best friend has vanished. Join the dating app she used and find whoever saw her last. A story told entirely on a phone screen. In Japanese.',
  'まちがえると、マナー講師がとんでもない所から出てくる3Dマナーゲーム。': 'A 3D manners game. Get one wrong, and the manners teacher bursts out of the last place you’d expect.',
  '十五年間、手つかずで戻ってきた牛乳瓶が、今朝、空になっていた。': 'For fifteen years the milk bottle came back untouched. This morning, it was empty. In Japanese.',
  '三年前に消えた妹から、「見てて」とリンクが届いた。目を離すと、近づく。': 'Your sister vanished three years ago. Now she’s sent you a link: “Keep watching.” Look away, and it comes closer. In Japanese.',
  'ふつうの一軒家に忍び込んで、見つからずに帰ってくるゲーム。家は毎回変わります。': 'Sneak into an ordinary house and get back out unseen. The house is different every time.',
  '先月まで12キロ先だった「自宅」が、186キロ先になっていた。': 'Last month, “home” was 12 km away. Now Dad’s GPS says 186. In Japanese.',
  '選手は7人。足りないものは、親切な建材屋が何でも貸してくれる。': 'Seven players. Whatever else you need, the friendly builder’s merchant will lend you. In Japanese.',
  '記者会見に現れた柴犬。この動画に、どんなタイトルをつける？': 'A Shiba Inu shows up at a press conference. What do you call the video? In Japanese.',
  '消灯後の旅館で枕投げ。騒ぐほど先生が近づいてきます。足音がしたら、布団へダイブ！': 'A pillow fight at the inn after lights out. The louder you are, the closer the teacher gets. Hear footsteps? Dive into your futon!',
  'シャッター直前、笑顔でピース。と思ったら、まさかの背負い投げ。': 'Smile, peace sign, and just before the shutter, a judo throw.',
  '「侍！」で刀を振るのは、指をさされた人だけ。つられて動いたら、ライフをひとつ失います。': 'On “Samurai!”, only the player being pointed at swings the sword. Move by mistake and you lose a life.',
  '左は「マッチしました！」と祝うアプリの画面。右は深夜0時12分、「この方とはマッチしていません」と表示された相手から届いたメッセージ': 'Two in-game screens. Left: the dating app celebrating a new match. Right: at 0:12 a.m., messages from someone marked as not a match',
  'レストランの席。飛び出す絵本から、赤いメガネのマナー講師が大きな口をあけて現れ、向かいの人がかたまっている': 'A restaurant table. A manners teacher in red glasses bursts out of a pop-up book, mouth wide open, while the other diner freezes',
  '夜明けの町の道。自転車の荷台に、帆布をかけた白い牛乳瓶が並んでいる': 'A town road at dawn. White milk bottles under a canvas sheet in the crate of a bicycle',
  '暗い廊下の白黒の映像。奥の居間で、毛布をかぶった人が背を向けて座っている': 'Black-and-white footage of a dark hallway. In the room beyond, someone sits under a blanket, facing away',
  '夕方のリビング。こたつに入ってテレビを見ているお母さんを、うしろの部屋の隅から見ている': 'A living room in the evening. Seen from a corner behind her, a mother watches TV at the kotatsu',
  '山あいの田んぼの道。ダッシュボードの古いカーナビに「自宅まで 186km」と出ている': 'A road through rice fields in the hills. The old GPS on the dashboard says home is 186 km away',
  '夕暮れの赤土のピッチで、相手のスライディングを飛び越える赤白のユニフォームの選手': 'A player in red and white leaps over a sliding tackle on a red dirt pitch at dusk',
  '「バズれ！」のロゴと、スーツを着て緊急記者会見に臨む柴犬': 'A Shiba Inu in a suit at an emergency press conference, under the game’s logo',
  '月明かりの差し込む旅館の和室で、白い枕を投げ合うジャージ姿の生徒たち': 'Students in tracksuits throwing white pillows in a moonlit tatami room',
  '赤い階段でお辞儀する閣僚たちの横で、ひとりが逆さまに宙を舞う集合写真': 'A group photo on red stairs: ministers bow while one of them flies through the air upside down',
  '桜の道場で指名する青い着物の侍と、桜小町、かっぱ': 'A samurai in a blue kimono pointing at someone in a cherry-blossom dojo, beside a girl in a kimono and a kappa',

  // お店の方へ
  '外国のお客さまに<br>伝わるページを、<br>お作りします。': 'We make pages<br>visitors to Japan<br>can read.',
  '飲食店、宿、体験施設、お店の方へ。お品書き、食べられないもの、お支払いの方法、行き方を、スマホで開く1ページのサイトに5言語でまとめます。': 'For restaurants, inns, tours and shops in Japan. The menu, dietary needs, how to pay and how to get there, on one page made for the phone, in five languages.',
  'お見積りは無料': 'Free quotes',
  '月額なし': 'No monthly fee',
  'お支払いは公開を確認してから': 'Pay after you’ve seen it live',
  '<a class="btn btn-k" href="/inbound/">料金と内容を見る</a><a class="more" href="/inbound/#contact">相談する</a>': '<a class="btn btn-k" href="/inbound/demo/izakaya-daimatsu/">Open a sample page</a><a class="more" href="/inbound/">Details, in Japanese</a>',
  '見本の言語を切り替える': 'Switch the sample’s language',
  '白い皿に盛った銀だらの西京焼き': 'Black cod grilled in white miso, on a white dish',
  '<a href="/inbound/demo/izakaya-daimatsu/">居酒屋の見本を開く</a>（架空のお店です）': 'From our sample izakaya, which isn’t a real place.',
  '見本は23種類。似た業種からどうぞ。': '23 sample pages, all for fictional shops.',
  '>鮨店<': '>Sushi<',
  '>ラーメン<': '>Ramen<',
  '>温泉旅館<': '>Hot spring inn<',
  '>日帰り温泉<': '>Hot spring baths<',
  '>着物レンタル<': '>Kimono rental<',
  '>いちご狩り<': '>Strawberry picking<',
  '>和菓子店<': '>Japanese sweets<',
  '>包丁店<': '>Knife shop<',
  '>すべての見本<': '>All samples<',

  // About
  'Kajiyama と Yamasaki。共通する yama': 'Kajiyama and Yamasaki, with yama in common',
  'Kajiyama と Yamasaki。2人の創業者の名字に共通する「yama」を掛け合わせて、yama × yama。2つの山が重なるところから、アプリが生まれます。': 'Kajiyama and Yamasaki. Both founders have yama, “mountain”, in their surname, so we multiplied them: yama&nbsp;×&nbsp;yama. Our apps come from the place where the two mountains overlap.',
  '人と人とのつながり、日々の発見、思い出、学び。身近な生活の中にある「あったらいいな」を形にし、世界中のユーザーに届けていきます。特定のジャンルに限定せず、さまざまなアイデアをアプリとして実現していきます。': 'Friends, small discoveries, memories, learning. We take the things we wish existed in everyday life, make them real, and bring them to people around the world. We don’t keep to one genre.',
  '<strong>シンプルに。</strong>迷わず使える、必要十分なかたちに。': 'Just enough, so you never get lost.',
  '<strong>美しく。</strong>細部まで整えた、気持ちのいい見た目に。': 'Finished down to the details, and good to look at.',
  '<strong>直感的に。</strong>説明がなくても、自然に手が動くように。': 'Your hands know what to do before anyone explains.',
  '<strong>心地よく。</strong>機能だけでなく、使うこと自体が心地よい体験に。': 'Not only useful. Using it should feel good, too.',

  // 下の帯
  'アプリへのご意見・ご質問、お仕事のご相談など、お気軽にどうぞ。': 'Thoughts on our apps, questions, or work you’d like to talk about: write to us any time.',
  'aria-label="アプリ"': 'aria-label="Apps"',
  'aria-label="ゲーム"': 'aria-label="Games"',
  'aria-label="スタジオ"': 'aria-label="Studio"',
  '>Medziq. 学習デモ<': '>Medziq. study demo (Japanese)<',
  '>ゲーム一覧<': '>All games<',
  '>お店の多言語ページ制作<': '>Pages for shops in Japan<',
  '>OurPinsのInstagram<': '>OurPins on Instagram<',
  '>OFUSEで開発を応援<': '>Support us on OFUSE<',
  '>Buy Me a Coffeeでフォロー<': '>Follow us on Buy Me a Coffee<',
  '>はじめの動きをもう一度見る<': '>Watch the opening again<',
  '>上へ戻る<': '>Back to top<',

  // アプリの名前
  '>ほんのメモ<': '>Honmemo<',
  '>語録部<': '>OurQuotes<',
};

const japanese = /[぀-ヿ㐀-鿿々〆！-～]/;
const source = readFileSync(at('index.html'), 'utf8').replace(/\r\n/g, '\n');
let page = source.replace(/<!--[\s\S]*?-->/g, '').replaceAll('<wbr>', ''); // <wbr> は、日本語の折り返しの目印
const problems = [], kept = [];
// 日本語のまま残す文字。訳の表に当たらないよう、最後まで番号にしておく。
const keep = text => `§${kept.push(text) - 1}§`;
function swap(from, to) {
  const next = page.replace(from, to);
  if (next === page) problems.push('日本語版に見つからない：' + from);
  page = next;
}

// ほんのメモは日本語のアプリなので、画面の絵は日本語のまま残す。
swap(/(<symbol id="s-honmemory"[^>]*>)([\s\S]*?)(<\/symbol>)/, (all, head, body, tail) => `${head}<g lang="ja">${keep(body)}</g>${tail}`);
swap('<h3>ほんのメモ</h3>', () => `<h3>Honmemo <small lang="ja">${keep('ほんのメモ')}</small></h3>`);

// ページの情報と、日本語版との行き来
swap('<html lang="ja">', '<html lang="en">');
swap('<link rel="canonical" href="https://yamaxyama.com/">', '<link rel="canonical" href="https://yamaxyama.com/en/">');
swap('<meta property="og:url" content="https://yamaxyama.com/">', '<meta property="og:url" content="https://yamaxyama.com/en/">');
swap('content="ja_JP"', 'content="en_US"');
swap('<a class="bar-lang" href="/en/" hreflang="en" lang="en" aria-label="English">EN</a>', '<a class="bar-lang" href="/" hreflang="ja" lang="ja">日本語</a>');
swap('<li><a href="/en/" hreflang="en" lang="en">English</a></li>', '<li><a href="/" hreflang="ja" lang="ja">日本語</a></li>');

// アプリの「A × B」
swap(/(<span class="mix-[ab]" style="--n:)[\d.]+(">)([^<]+)(<\/span>)/g, (all, head, mid, word, tail) => {
  if (!mixes[word]) { problems.push('「A × B」の訳がない：' + word); return all; }
  return head + mixes[word][1] + mid + mixes[word][0] + tail;
});

// ゲーム：帯の見出し、英語の名前と日本語の名前、ジャンルと人数
swap(/(<span class="strip-name" aria-hidden="true">)([^<]+)/g, (all, head, name) => head + (games[name] ?? name));
swap(/(<h3><a href="\/games\/[\w-]+\/">)([^<]+)(<\/a><\/h3>)/g, (all, head, name, tail) => head + (games[name] ? `${games[name]} <small lang="ja">${keep(name)}</small>` : name) + tail);
swap(/(<p class="strip-mix">(?:<b class="new">[^<]+<\/b>)?)([^<]+)/g, (all, head, text) => {
  if (!formulas[text]) problems.push('ゲームの「A × B」の訳がない：' + text);
  return head + (formulas[text] ?? text);
});
swap(/<p class="strip-meta"><span>([^<]+)<\/span><span>([^<]+)人<\/span>/g, (all, genre, players) => {
  if (!genres[genre]) problems.push('ジャンルの訳がない：' + genre);
  return `<p class="strip-meta"><span>${genres[genre] ?? genre}</span><span>${players.replace('〜', '–')} ${players === '1' ? 'player' : 'players'}</span>`;
});
swap(/aria-label="([^"]+)をプレイ"/g, (all, name) => `aria-label="Play ${games[name] ?? name}"`);

// 配信開始のお知らせ。件名と本文は、競技ページの英語版と同じ。
swap(/data-notify="([^"]+)" href="mailto:([^?"]+)\?[^"]*"/g, (all, app, to) => `data-notify="${app}" href="mailto:${to}?subject=${encodeURIComponent(app + ' release notice')}&amp;body=${encodeURIComponent(`Please email me when ${app} is out.`)}"`);
swap(/>([\w .]+ Board)のページ/g, '>About $1');

// お品書きの見本は、英語から始める。
swap(/(\n\s*<button type="button" data-lang="ja"[^\n]*)(\n\s*<button type="button" data-lang="en"[^\n]*)/, '$2$1');
swap('data-lang="en" lang="en" aria-pressed="false"', 'data-lang="en" lang="en" aria-pressed="true"');
swap('data-lang="ja" lang="ja" aria-pressed="true"', 'data-lang="ja" lang="ja" aria-pressed="false"');
swap('<div class="menu-page is-on" lang="ja">', '<div class="menu-page" lang="ja">');
swap('<div class="menu-page" lang="en">', '<div class="menu-page is-on" lang="en">');

// 訳の表と、ゲームの名前（下の帯）
const table = { ...words, ...Object.fromEntries(Object.entries(games).map(([ja, en]) => [`>${ja}<`, `>${en}<`])) };
for (const from of Object.keys(table).sort((a, b) => b.length - a.length)) {
  if (page.includes(from)) page = page.replaceAll(from, () => table[from]);
  else problems.push('もう使われていない訳：' + from);
}

// リンク先に英語版があれば、そちらを開く。
page = page
  .replace(/href="\/([a-z-]+-board)\/"/g, 'href="/$1/en/"')
  .replace(/href="(\/inbound\/demo\/[a-z-]+\/)"/g, 'href="$1?lang=en"')
  .replaceAll('https://apps.apple.com/jp/app/', 'https://apps.apple.com/app/')
  .replaceAll('href="https://ourpins.app/"', 'href="https://ourpins.app/en/"')
  .replaceAll('href="https://medziq.com/"', 'href="https://medziq.com/en"')
  .replaceAll('href="/medziq-prototype/"', 'href="/medziq-prototype/en/"');
page = page.replace(/§(\d+)§/g, (all, i) => kept[i]).replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n');
page = page.replace('<html', '<!-- tools/home-en.mjs が site/index.html から作るファイル。手で直さない。 -->\n<html');

// 日本語や中国語だと書いてある所のほかに、日本語が残っていないか。
page.replace(/<!--[\s\S]*?-->/g, '').replace(/<(\w+)[^>]*\slang="(?:ja|zh-Hant|zh-Hans|ko)"[^>]*>[\s\S]*?<\/\1>/g, '').split('\n').forEach(line => {
  const text = line.replace(/%[0-9A-F]{2}(?:%[0-9A-F]{2})*/g, code => { try { return decodeURIComponent(code); } catch { return code; } });
  if (japanese.test(text)) problems.push('訳がない：' + text.trim().slice(0, 300));
});

if (problems.length) {
  console.error(problems.join('\n') + '\n\n英語版は書き換えていません。上の' + problems.length + '件を tools/home-en.mjs で直してください。');
  process.exit(1);
}
let now = '';
try { now = readFileSync(at('en/index.html'), 'utf8').replace(/\r\n/g, '\n'); } catch {}
if (now === page) console.log('英語版は最新です。');
else if (process.argv.includes('--check')) {
  console.error('英語版が古くなっています。node tools/home-en.mjs で作り直してください。');
  process.exit(1);
} else {
  mkdirSync(at('en/'), { recursive: true });
  writeFileSync(at('en/index.html'), page);
  console.log('site/en/index.html を作り直しました。');
}
