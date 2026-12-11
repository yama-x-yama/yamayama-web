# -*- coding: utf-8 -*-
"""生成したPNGを、ページ用の webp に変換する（1枚250KB以下・長辺1536px以下）。
丸い器（mori / kake / ten）は、器の円を見つけて背景を透明にした切り抜きにする。"""
import os, sys, io
from PIL import Image, ImageDraw, ImageFilter, ImageChops

W = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(W, "..", "..", "inbound", "demo", "soba-komorebi", "img"))
THUMB = os.path.normpath(os.path.join(W, "..", "..", "inbound", "demo", "thumb", "soba.webp"))
os.makedirs(OUT, exist_ok=True)
LIMIT = 250 * 1024

def save(im, name, q=82, limit=LIMIT):
    path = os.path.join(OUT, name + ".webp")
    while True:
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=q, method=6)
        if buf.tell() <= limit or q <= 40:
            break
        q -= 4
    with open(path, "wb") as f:
        f.write(buf.getvalue())
    print(f"{name}.webp {im.size} q{q} {buf.tell()//1024}KB")

def photo(name, size):
    src = os.path.join(W, name + ".png")
    if not os.path.exists(src):
        print("missing", name); return
    im = Image.open(src).convert("RGB")
    tw, th = size
    w, h = im.size
    s = max(tw / w, th / h)
    im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
    w, h = im.size
    l, t = (w - tw) // 2, (h - th) // 2
    im = im.crop((l, t, l + tw, t + th))
    save(im, name)

def cutout(name, out=900, thr=66, shrink=0.992, dark=0):
    src = os.path.join(W, name + ".png")
    if not os.path.exists(src):
        print("missing", name); return
    im = Image.open(src).convert("RGB")
    w, h = im.size
    # 背景色＝四隅の平均
    px = im.load()
    cs = [px[4, 4], px[w - 5, 4], px[4, h - 5], px[w - 5, h - 5]]
    bg = tuple(sum(c[i] for c in cs) // 4 for i in range(3))
    d3 = ImageChops.difference(im, Image.new("RGB", im.size, bg)).split()
    diff = ImageChops.lighter(ImageChops.lighter(d3[0], d3[1]), d3[2])  # 3色のうち最も差の大きい色で見る（淡い影を拾わない）
    mask = diff.point(lambda v: 255 if v > thr else 0).filter(ImageFilter.MedianFilter(5))
    if dark:  # 濃い色の器は、暗い画素だけで縁を探す（右下の影を器と間違えない）
        mask = im.convert("L").point(lambda v: 255 if v < dark else 0).filter(ImageFilter.MedianFilter(5))
    # 行ごとの幅のいちばん広いところを直径とみなす（下に落ちた影で縦に伸びるのを避ける）
    bbox = mask.getbbox()
    l, t, r, b = bbox
    cx = (l + r) / 2
    rad = (r - l) / 2
    if dark:
        rad = min(r - l, b - t) / 2
    # 縦の中心は、上端＋半径（影は下に出るので上端を信用する）
    cy = (t + b) / 2 if dark else t + rad
    rad *= shrink
    print(name, "bg", bg, "bbox", bbox, "c", round(cx), round(cy), "r", round(rad))
    S = 4
    big = Image.new("L", (w * S, h * S), 0)
    ImageDraw.Draw(big).ellipse(((cx - rad) * S, (cy - rad) * S, (cx + rad) * S, (cy + rad) * S), fill=255)
    alpha = big.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
    rgba = im.convert("RGBA"); rgba.putalpha(alpha)
    m = rad * 1.012
    box = (round(cx - m), round(cy - m), round(cx + m), round(cy + m))
    rgba = rgba.crop(box).resize((out, out), Image.LANCZOS)
    save(rgba, name, q=84)

if __name__ == "__main__":
    photo("hero", (1200, 1200))
    cutout("mori"); cutout("ten"); cutout("kake", dark=120, shrink=0.985)
    for n in ("uchi", "tsuyu", "sobayu"):
        photo(n, (800, 1200))
    photo("sugi", (1200, 800))
    # 一覧用のサムネイル（主役の写真から 400×400）
    src = os.path.join(W, "hero.png")
    if os.path.exists(src):
        im = Image.open(src).convert("RGB")
        w, h = im.size
        s = min(w, h)
        im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s)).resize((400, 400), Image.LANCZOS)
        os.makedirs(os.path.dirname(THUMB), exist_ok=True)
        im.save(THUMB, "WEBP", quality=82, method=6)
        print("thumb", os.path.getsize(THUMB) // 1024, "KB")
