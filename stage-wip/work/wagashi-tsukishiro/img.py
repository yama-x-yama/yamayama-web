# -*- coding: utf-8 -*-
# 生成した PNG を webp にする。商品写真は背景をページの地（#ecebea）に寄せ、被写体を中心に 2:1 に切る。
import os, sys
from PIL import Image, ImageChops, ImageFilter
here = os.path.dirname(os.path.abspath(__file__))
gen = os.path.join(here, "gen")
out = os.path.normpath(os.path.join(here, "..", "..", "inbound", "demo", "wagashi-tsukishiro", "img"))
thumb = os.path.normpath(os.path.join(here, "..", "..", "inbound", "demo", "thumb", "wagashi.webp"))
os.makedirs(out, exist_ok=True)
BG = (236, 235, 234)
def median_border(im):
    w, h = im.size; b = int(min(w, h) * .04)
    px = []
    for box in [(0, 0, w, b), (0, h - b, w, h), (0, 0, b, h), (w - b, 0, w, h)]:
        px += list(im.crop(box).resize((64, 8)).get_flattened_data())
    px.sort(key=lambda p: sum(p)); return px[len(px) // 2]
def save(im, path, q=84):
    while True:
        im.save(path, "WEBP", quality=q, method=6)
        if os.path.getsize(path) <= 250 * 1024 or q <= 60: break
        q -= 4
    print(os.path.basename(path), im.size, os.path.getsize(path) // 1024, "KB q", q)
def product(src, name):
    im = Image.open(os.path.join(gen, src)).convert("RGB")
    m = median_border(im)
    # 背景の色をページの地に合わせる（チャンネルごとに掛ける）
    r, g, b = im.split()
    lut = lambda ch, a, t: ch.point([min(255, round(v * t / a)) for v in range(256)])
    im = Image.merge("RGB", (lut(r, m[0], BG[0]), lut(g, m[1], BG[1]), lut(b, m[2], BG[2])))
    # 被写体の位置
    diff = ImageChops.difference(im, Image.new("RGB", im.size, BG)).convert("L").filter(ImageFilter.GaussianBlur(4)).point(lambda v: 255 if v > 26 else 0)
    bb = diff.getbbox(); w, h = im.size
    cx = (bb[0] + bb[2]) / 2; cy = (bb[1] + bb[3]) / 2
    CW, CH = 1536, 768
    # 被写体が 2:1 の枠の 幅60%・高さ64% に収まるように縮め、地の色のキャンバスに端をぼかして置く
    f = min(1.0, .64 * CH / (bb[3] - bb[1]), .60 * CW / (bb[2] - bb[0]))
    sm = im.resize((round(w * f), round(h * f)), Image.LANCZOS)
    mask = Image.new("L", sm.size, 0); e = 70
    mask.paste(255, (e, e, sm.size[0] - e, sm.size[1] - e)); mask = mask.filter(ImageFilter.GaussianBlur(e / 2.2))
    cv = Image.new("RGB", (CW, CH), BG)
    ox = round(CW / 2 - cx * f); oy = round(CH / 2 - cy * f + (bb[3] - bb[1]) * f * .03)
    cv.paste(sm, (ox, oy), mask)
    print(name, "border", m, "bbox", bb, "scale", round(f, 3), "offset", ox, oy)
    save(cv, os.path.join(out, name + ".webp"))
    return im, bb
def scene(src, name):
    im = Image.open(os.path.join(gen, src)).convert("RGB")
    if max(im.size) > 1536: im.thumbnail((1536, 1536))
    save(im, os.path.join(out, name + ".webp"), 80)
mizu = "p2b-mizu.png" if os.path.exists(os.path.join(gen, "p2b-mizu.png")) else "p2-mizu.png"
im1, bb1 = product("p1-neri.png", "p1-neri")
product(mizu, "p2-mizu")
product("p3-monaka.png", "p3-monaka")
product("p4-nama.png", "p4-nama")
product("p5-higashi.png", "p5-higashi")
scene("s1-pot.png", "s1-pot"); scene("s2-zairyo.png", "s2-zairyo"); scene("s3-plate.png", "s3-plate")
# 一覧用の 400×400：煉り羊羹の全体が入るように縮め、地の色の正方形に置く
w, h = im1.size; cx = (bb1[0] + bb1[2]) / 2; cy = (bb1[1] + bb1[3]) / 2
S = 800; f = .80 * S / (bb1[2] - bb1[0])
sm = im1.resize((round(w * f), round(h * f)), Image.LANCZOS)
mask = Image.new("L", sm.size, 0); e = 40
mask.paste(255, (e, e, sm.size[0] - e, sm.size[1] - e)); mask = mask.filter(ImageFilter.GaussianBlur(e / 2.2))
cv = Image.new("RGB", (S, S), BG); cv.paste(sm, (round(S / 2 - cx * f), round(S / 2 - cy * f)), mask)
th = cv.resize((400, 400), Image.LANCZOS)
th.save(thumb, "WEBP", quality=88, method=6); print("thumb", th.size, os.path.getsize(thumb) // 1024, "KB")
th.save(os.path.join(gen, "pv-thumb.png"))
