#!/usr/bin/env python3
"""起きたら0円 のページで使う字だけの書体を作り、site/okitara/fonts/ に書く。

    pip install fonttools brotli
    npm pack @expo-google-fonts/line-seed-jp @expo-google-fonts/shippori-mincho   # それぞれ展開する
    python3 tools/okitara-fonts.py <LINE Seed の package> <Shippori Mincho の package>

どちらも SIL Open Font License 1.1。文言を変えたら作り直す。
"""
import pathlib
import re
import sys
from fontTools import subset

SITE = pathlib.Path(__file__).resolve().parent.parent / 'site' / 'okitara'
OUT = SITE / 'fonts'
seed, mincho = map(pathlib.Path, sys.argv[1:3])
html = (SITE / 'index.html').read_text(encoding='utf-8')
body = re.sub(r'<(script|style|svg)\b.*?</\1>', '', html[html.index('<body'):], flags=re.S)
said = ''.join(re.findall(r'<p class="mincho">(.*?)</p>', body, flags=re.S))
strip = lambda s: re.sub(r'<[^>]*>', '', s)
js = ''.join(re.findall(r"'([^']*)'|`([^`]*)`", (SITE / 'okitara.js').read_text(encoding='utf-8')) and
             re.findall(r'[^\x00-\x7f]', re.sub(r'//.*|/\*.*?\*/', '', (SITE / 'okitara.js').read_text(encoding='utf-8'))))
ALWAYS = ''.join(map(chr, range(0x20, 0x7f))) + '、。「」（）？！・ー〜％　'
text = set(strip(body) + js + ALWAYS)
heads = ''.join(re.findall(r'<(?:h[1-3]|b|button|summary|label|em|dd|a|dt)\b.*?</(?:h[1-3]|b|button|summary|label|dd|a|dt)>', body, flags=re.S))
bold = set(strip(heads) + ''.join(strip(x) for x in re.findall(r'<(?:p|span) [^>]*class="(?:lb|why|vt|btn[^"]*|left|ok|small|sm)".*?</(?:p|span)>', body, flags=re.S)) + ''.join(strip(x) for x in re.findall(r'<li.*?</li>', body, flags=re.S)) + js + ALWAYS)
heavy = set('起きたら円あと夜前の日まで歩いて止める予約ずみする' + ''.join(map(chr, range(0x20, 0x7f))))


def cut(src, name, chars):
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = ['kern', 'palt', 'tnum']
    font = subset.load_font(str(src), options)
    tool = subset.Subsetter(options)
    tool.populate(text=''.join(chars))
    tool.subset(font)
    OUT.mkdir(exist_ok=True)
    subset.save_font(font, str(OUT / name), options)
    print(name, len(chars), (OUT / name).stat().st_size)


cut(seed / '400Regular/LINESeedJP_400Regular.ttf', 'seed-4.woff2', text)
cut(seed / '700Bold/LINESeedJP_700Bold.ttf', 'seed-7.woff2', bold)
cut(seed / '800ExtraBold/LINESeedJP_800ExtraBold.ttf', 'seed-8.woff2', heavy)
cut(mincho / '500Medium/ShipporiMincho_500Medium.ttf', 'mincho.woff2', set(strip(said)))
(OUT / 'OFL-LINESeedJP.txt').write_text((seed / 'LICENSE_FONT').read_text(encoding='utf-8'), encoding='utf-8')
(OUT / 'OFL-ShipporiMincho.txt').write_text((mincho / 'LICENSE_FONT').read_text(encoding='utf-8'), encoding='utf-8')
