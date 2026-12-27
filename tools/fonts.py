#!/usr/bin/env python3
"""スタジオのページで使う文字だけのフォントを作り、site/fonts/ と shell.css に書く。

    pip install fonttools brotli
    python3 tools/fonts.py

対象は、トップ（日英）、Games、お店の方へ、利用案内、404。アプリごとのページは使わない。
LINE Seed JP は全部入りだと重い（トップだけで1.6MB）ので、使う文字だけを太さごとに切り出す。

文言を変えても、作り直さなくてよい。ここにない文字は、各ページが後から読む Google Fonts の
LINE Seed JP が補う。新しい文言が増えてきたら作り直すと、その分だけ軽くなる。
"""
import hashlib
import io
import pathlib
import re
import sys
import urllib.request
from html.parser import HTMLParser

try:
    from fontTools import subset
    from fontTools.ttLib import TTFont
    import brotli  # noqa: F401  woff2 の書き出しに使う
except ImportError:
    sys.exit('先に pip install fonttools brotli を実行してください。')

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / 'site'
FONTS = SITE / 'fonts'
SHELL = SITE / 'shell.css'
FAMILY = 'yama Seed'
CSS_URL = 'https://fonts.googleapis.com/css2?family=LINE+Seed+JP:wght@400;700;800'

# トップで使う文字（top）と、ほかのページだけで使う文字（more）に分ける。トップでは more を読まない。
TOP = ['index.html', 'en/index.html', 'home.js', 'home-boards.js', 'notify.js']
MORE = ['games/index.html', 'games/*/index.html', 'games/catalog.js', 'games/guide.js', 'games/likes.js', 'games/sky.js',
        'inbound/index.html', 'inbound/demo/index.html', 'commerce/index.html', '404.html']
# 本文と太字には、ひらがな、カタカナ、よく使う記号をいつも入れておく。見出しの太さは、使う文字だけにする。
ALWAYS = {chr(c) for c in [*range(0x3041, 0x3097), *range(0x30A1, 0x30FD)]} | set('、。「」『』（）！？：・ー〜％＋－／　')

# 太さは shell.css と各ページの CSS に合わせる。どちらもありうるものは、両方に入れる。
HEADING, STRONG, EITHER = {700, 800}, {700, 800}, {400, 700}
TAGS = {**dict.fromkeys(('h1', 'h2', 'h3', 'h4'), HEADING), **dict.fromkeys(('b', 'strong', 'dt'), STRONG),
        **dict.fromkeys(('a', 'button', 'summary', 'small', 'li', 'label', 'legend', 'th', 'symbol', 'svg'), EITHER)}
CLASSES = {**dict.fromkeys(('mix-a', 'mix-b', 'strip-name', 'label', 'vs-amt', 'price-big'), {800}),
           **dict.fromkeys(('tag', 'about-lead', 'hero-lead', 'strip-mix', 'genre', 'kind', 'price-sub', 'gal-more', 'related-mix',
                            'world-title', 'lost-text', 'empty', 'vs-note', 'menu-q', 'menu-dish', 'like', 'news-list'), EITHER)}
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}


class Text(HTMLParser):
    """ページの文字を、使いそうな太さごとに集める。"""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.open, self.chars = [], {400: set(), 700: set(), 800: set()}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        weights = set(TAGS.get(tag, ()))
        for name in (attrs.get('class') or '').split():
            weights |= CLASSES.get(name, set())
        for name in ('placeholder', 'data-play'):
            self.add(attrs.get(name) or '', EITHER)
        if tag not in VOID:
            self.open.append((tag, weights))

    def handle_endtag(self, tag):
        while any(name == tag for name, _ in self.open):
            if self.open.pop()[0] == tag:
                break

    def handle_data(self, data):
        if any(tag in ('script', 'style', 'title') for tag, _ in self.open):
            return
        weights = set().union(*(found for _, found in self.open)) or {400}
        self.add(data, weights)

    def add(self, text, weights):
        for weight in weights:
            self.chars[weight] |= set(text)


def characters(patterns):
    found = {400: set(), 700: set(), 800: set()}
    for path in sorted({path for pattern in patterns for path in SITE.glob(pattern)}):
        source = path.read_text(encoding='utf-8')
        if path.suffix == '.html':
            page = Text()
            page.feed(source)
            page.close()
            for weight, chars in page.chars.items():
                found[weight] |= chars
        else:  # JavaScript が出す文字。コメントは除く。
            source = re.sub(r'/\*.*?\*/|(?<![:"\'])//[^\n]*', '', source, flags=re.S)
            for weight in EITHER:
                found[weight] |= set(source)
    return found


def cut(source, chars):
    options = subset.Options(flavor='woff2', layout_features=['*'], name_IDs=[0, 1, 2, 3, 4, 5, 6, 13, 14], notdef_outline=True)
    font = subset.load_font(io.BytesIO(source), options)
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=[ord(char) for char in chars])
    cutter.subset(font)
    out = io.BytesIO()
    subset.save_font(font, out, options)
    return out.getvalue()


def ranges(chars):
    codes, parts = sorted(ord(char) for char in chars), []
    for code in codes:
        if parts and parts[-1][1] == code - 1:
            parts[-1][1] = code
        else:
            parts.append([code, code])
    return ','.join(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}' for a, b in parts)


def main():
    legacy = urllib.request.Request(CSS_URL, headers={'User-Agent': 'Mozilla/4.0'})  # 古いブラウザ向けの、分かれていないファイル
    sheet = urllib.request.urlopen(legacy, timeout=60).read().decode()
    urls = {int(weight): url for weight, url in re.findall(r'font-weight:\s*(\d+);\s*src:\s*url\(([^)]+)\)', sheet)}
    top, more = characters(TOP), characters(MORE)
    latin = set(TTFont(FONTS / 'outfit.woff2').getBestCmap())  # Outfit にある文字は、先に Outfit が使われる
    files, faces = {}, []
    for weight in (400, 700, 800):
        source = urllib.request.urlopen(urls[weight], timeout=60).read()
        known = set(TTFont(io.BytesIO(source)).getBestCmap())
        usable = lambda chars: {char for char in chars if ord(char) in known and ord(char) not in latin}
        first = usable(top[weight] | (ALWAYS if weight < 800 else set()))
        rest = usable(more[weight]) - first
        for name, chars in (('top', first), ('more', rest)):
            data = cut(source, chars)
            file = f'seed-{weight}-{name}.{hashlib.sha256(data).hexdigest()[:8]}.woff2'
            files[file] = data
            # top には範囲を書かない。ここにもほかにもない文字は、次の書体（Google Fonts）へ進む。
            limit = f';unicode-range:{ranges(chars)}' if name == 'more' else ''
            faces.append(f'@font-face{{font-family:"{FAMILY}";font-weight:{weight};font-display:swap;src:url(/fonts/{file}) format("woff2"){limit}}}')
            print(f'{file}  {len(chars)}字  {len(data) // 1024}KB')

    css = SHELL.read_text(encoding='utf-8')
    start, end = '/* fonts:start', '/* fonts:end */'
    if css.count(start) != 1 or css.count(end) != 1:
        sys.exit('shell.css に fonts:start と fonts:end の印がありません。何も書き換えていません。')
    head, tail = css.split(start)[0], css.split(end)[1]
    note = '（tools/fonts.py が書く。手で直さない）*/'
    for file, data in files.items():
        (FONTS / file).write_bytes(data)
    SHELL.write_text(f'{head}{start}{note}\n' + '\n'.join(faces) + f'\n{end}{tail}', encoding='utf-8')
    for old in sorted(set(path.name for path in FONTS.glob('seed-*.woff2')) - set(files)):
        print(f'もう使わない：site/fonts/{old}（消してよい）')


if __name__ == '__main__':
    main()
