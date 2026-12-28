// Generate static, linkable guides from the same articles the games dialog uses.
// No client-side fetch or build step on Workers. Run again after editing the catalog.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { guides } from './game-copy.mjs';

const checking = process.argv.includes('--check');
const site = 'https://yamaxyama.com';
const local = path => new URL('../site' + path, import.meta.url);
const read = path => readFileSync(local(path), 'utf8').replace(/\r\n/g, '\n');
const escape = s => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const text = html => html.replaceAll('<wbr>', '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().replaceAll('&amp;', '&');
const schema = data => `<script type="application/ld+json">
${JSON.stringify({'@context': 'https://schema.org', ...data}, null, 2).replaceAll('<', '\\u003c')}
</script>`;
const catalog = read('/games/index.html');
const header = catalog.match(/<header class="bar">[\s\S]*?<\/header>/)[0].replace('aria-current="page"', 'aria-current="location"');
const footer = catalog.match(/<footer class="foot foot-s">.*?<\/footer>/)[0].replace('#library', '/games/#library');
const home = read('/index.html');
const byId = new Map();

// This is the limited, known markup in games/index.html. Fail on incomplete entries
// instead of publishing a page with a guessed launch URL or an empty image.
function get(html, pattern, label) {
  const match = html.match(pattern);
  assert(match, 'ゲーム一覧で確認してください　' + label);
  return match[1];
}
for (const [article, id, players] of catalog.matchAll(/<article class="entry" id="([a-z0-9-]+)" data-players="([^"]+)"[^>]*>[\s\S]*?<\/article>/g)) {
  const copy = guides[id];
  assert(copy && !byId.has(id), id + ' の紹介文またはIDを確認してください。');
  const path = '/games/' + id + '/';
  assert(article.includes('class="game-guide" href="' + path + '"'), path + ' へのリンクが必要です。');
  const heading = get(article, /<h2>(.*?)<\/h2>/, id);
  const name = text(heading);
  const launch = get(article, /<a class="btn launch" href="([^"]+)"/, name);
  assert(launch.startsWith('/') || launch.startsWith('https://'), launch);
  const image = get(article, /(<img [^>]+>)/, name);
  const src = get(image, /src="([^"]+)"/, name);
  const alt = get(image, /alt="([^"]+)"/, name);
  const lead = get(article, /<p>(.*?)<\/p>/, name);
  const attributes = get(article, /(<ul class="chips">.*?<\/ul>)/, name);
  const instructions = [...article.matchAll(/<details[^>]*>\s*<summary[^>]*>(.*?)<\/summary>([\s\S]*?)<\/details>/g)];
  assert(instructions.length > 0 && instructions[0][1] === '遊び方', name);
  assert(copy.mix?.length === 2, name + ' の mix（掛け算の2語）が必要です。');
  // トップページでも紹介している作品は、掛け算の言葉をそろえる。
  const strip = home.match(new RegExp('<li class="strip[^>]* id="' + id + '"[\\s\\S]*?<p class="strip-mix">(.*?)</p>'))?.[1];
  if (strip) assert.equal(strip.replace(/<b.*?<\/b>/, ''), copy.mix.join(' × '), name + ' の掛け算がトップページと違います。');
  for (const [, asset] of article.matchAll(/<img src="([^"?]+)/g)) assert(existsSync(local(asset)), asset);
  byId.set(id, { ...copy, id, path, name, heading, players, launch, image, src, alt, lead, attributes, instructions });
}
assert.equal(byId.size, (catalog.match(/<article class="entry"/g) || []).length);
assert.equal(byId.size, Object.keys(guides).length);
const games = [...byId.values()];

function recommendation(id) {
  const game = byId.get(id);
  assert(game, '関連作品のIDを確認してください　' + id);
  return `<a href="${game.path}">
        <span class="shot">${game.image.replace(/alt="[^"]+"/, 'alt=""')}</span>
        <strong>${escape(game.name)}</strong>
        <span class="related-mix">${escape(game.mix.join(' × '))}（${game.players}）</span>
      </a>`;
}

function guide(g) {
  const url = site + g.path;
  const imageURL = site + g.src;
  const title = escape(g.name + '｜' + g.title + ' | yama × yama.');
  const intro = escape(g.description);
  const play = `<a class="btn" data-launch="${g.id}" href="${g.launch}">今すぐ遊ぶ</a>`;
  // 先頭にジャンルを足す。「ホラー」のように、ジャンルに含まれる語は重ねない。
  const chips = g.attributes.replace(/<li>(.*?)<\/li>/g, (li, word) => g.genre.includes(word) ? '' : li)
    .replace('<ul class="chips">', '<ul class="chips"><li>' + escape(g.genre) + '</li>');
  const breadcrumbs = {
    '@type': 'BreadcrumbList',
    itemListElement: ['yama × yama.', 'ゲーム一覧', g.name].map((name, i) => ({
      '@type': 'ListItem', position: i + 1, name, item: [site + '/', site + '/games/', url][i]
    }))
  };
  const data = schema({ '@graph': [
    breadcrumbs,
    {
      '@type': 'WebPage', url, name: g.name + 'の遊び方', inLanguage: 'ja',
      isPartOf: { '@id': site + '/#website' },
      mainEntity: {
        '@type': 'VideoGame', name: g.name, genre: g.genre, description: text(g.lead),
        image: imageURL, url: new URL(g.launch, site).href, gamePlatform: 'Web browser',
        author: { '@type': 'Organization', '@id': site + '/#studio', name: 'yama × yama.' }
      }
    }
  ] });
  const how = g.instructions.map(([, label, body]) => {
    // Tall screenshots sit alongside the article. Landscape examples stay next to their instructions.
    const phone = body.match(/<figure><img [^>]*width="780" [^>]*><\/figure>/)?.[0];
    return `<section class="instructions${phone ? ' with-screen' : ''}">
      <div class="prose">
        <h2>${label}</h2>
        ${body.replace(phone || '', '').trim().replace(/\n\s*\n/g, '\n')}
      </div>
    ${phone || ''}</section>`;
  }).join('\n    ');
  return `<!doctype html>
<!-- tools/game-guides.mjs で生成。紹介文は tools/game-copy.mjs、操作方法は games/index.html を編集。 -->
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${intro}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ja_JP">
<meta property="og:site_name" content="yama × yama.">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${intro}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${imageURL}">
<meta property="og:image:alt" content="${g.alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#000000">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="preload" href="/fonts/outfit.woff2" as="font" type="font/woff2" crossorigin>
<!-- 文字は site/fonts/ の書体で出す。そこにない文字だけを、あとから Google Fonts で補う。 -->
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=LINE+Seed+JP:wght@400;700;800&amp;display=swap" media="print" onload="this.media='all'">
<link rel="stylesheet" href="/shell.css?v=1">
<link rel="stylesheet" href="/games/guide.css?v=2">
${data}
</head>
<body class="guide-page">
  <a class="skip" href="#main">本文へスキップ</a>
  ${header}
  <main id="main">
    <div class="spread">
      <div class="cover">${g.image.replace('loading="lazy"', 'fetchpriority="high"')}</div>
      <div class="intro">
        <nav class="trail" aria-label="パンくず"><a href="/">yama × yama.</a><a href="/games/">ゲーム一覧</a><span aria-current="page">${escape(g.name)}</span></nav>
        <h1>${g.heading}</h1>
        <p class="mix"><b>${escape(g.mix[0])}</b> <i>×</i> <b>${escape(g.mix[1])}</b></p>
        <p class="summary">${g.lead}</p>
        ${chips}
        <div class="start">${play}<a class="more" href="#how">遊び方を見る</a></div>
      </div>
    </div>
    <article id="how" aria-label="${escape(g.name)}の遊び方">
      <header class="tip">
        <h2>${escape(g.question).replaceAll('|', '<wbr>')}</h2>
        <p>${escape(g.tip)}</p>
      </header>
      ${how}
      <div class="again">${play}<a class="more" href="/games/#${g.id}">一覧で見る</a></div>
    </article>
    <section class="related" aria-label="関連ゲーム">
      <div><h2>次に遊ぶなら</h2><a class="more" href="/games/">すべてのゲーム</a></div>
      ${g.related.map(recommendation).join('\n      ')}
    </section>
  </main>
  ${footer}
  <script src="/shell.js?v=1" defer></script>
  <script src="/games/guide.js?v=1" defer></script>
</body>
</html>
`;
}

const data = schema({
  '@type': 'CollectionPage', name: '無料ブラウザゲーム一覧', url: site + '/games/', inLanguage: 'ja',
  isPartOf: { '@id': site + '/#website' },
  mainEntity: {
    '@type': 'ItemList', numberOfItems: games.length,
    itemListElement: games.map((game, i) => ({
      '@type': 'ListItem', position: i + 1, name: game.name, url: site + game.path
    }))
  }
});
const pages = new Map(games.map(game => [game.path + 'index.html', guide(game)]));
const block = /<!-- games:structured -->[\s\S]*?<!-- \/games:structured -->/;
assert(block.test(catalog));
pages.set('/games/index.html', catalog.replace(block, () => `<!-- games:structured -->
${data}
<!-- /games:structured -->`));
const map = read('/sitemap.xml');
const rows = games.map(game => '  <url><loc>' + site + game.path + '</loc></url>').join('\n');
const marker = '  <url><loc>https://yamaxyama.com/games/</loc></url>';
assert(map.includes(marker));
const clean = map.replace(/\n  <!-- games:guides -->[\s\S]*?<!-- \/games:guides -->/, '');
pages.set('/sitemap.xml', clean.replace(marker, marker + '\n  <!-- games:guides -->\n' + rows + '\n  <!-- /games:guides -->'));

for (const [path, html] of pages) {
  const old = existsSync(local(path)) ? read(path) : '';
  if (old === html) continue;
  if (checking) {
    console.error('更新が必要です　' + path);
    process.exitCode = 1;
    continue;
  }
  if (path.endsWith('/index.html') && path !== '/games/index.html') {
    assert(!old || old.includes('<!-- tools/game-guides.mjs '), '既存のファイルを保護しました　' + path);
    mkdirSync(new URL('.', local(path)), { recursive: true });
  }
  writeFileSync(local(path), html);
}
console.log('ゲームガイド ' + games.length + '件、一覧とサイトマップを' + (checking ? '確認しました。' : '生成しました。'));
