# usage: py conv.py <src.png> <dst.webp> <max_side> [crop=l,t,r,b as fractions] [auto]
import sys, os, io
from PIL import Image
src, dst, max_side = sys.argv[1], sys.argv[2], int(sys.argv[3])
opts = sys.argv[4:]
im = Image.open(src).convert("RGB")
W, H = im.size
for o in opts:
    if o.startswith("crop="):
        l, t, r, b = [float(x) for x in o[5:].split(",")]
        im = im.crop((int(W*l), int(H*t), int(W*r), int(H*b)))
    if o == "auto":
        # bounding box of bright pixels (for the light rim of the grill), made square around its center
        g = im.convert("L").point(lambda v: 255 if v > 120 else 0)
        bb = g.getbbox()
        cx = (bb[0]+bb[2])/2; cy = (bb[1]+bb[3])/2; r = max(bb[2]-bb[0], bb[3]-bb[1])/2
        r = min(r, cx, cy, W-cx, H-cy)
        print("auto bbox", bb, "center", cx, cy, "r", r)
        im = im.crop((int(cx-r), int(cy-r), int(cx+r), int(cy+r)))
if max(im.size) > max_side:
    im.thumbnail((max_side, max_side), Image.LANCZOS)
q = 84
while True:
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=q, method=6)
    if buf.tell() <= 245*1024 or q <= 50:
        break
    q -= 4
open(dst, "wb").write(buf.getvalue())
print(os.path.basename(dst), im.size, "q", q, round(buf.tell()/1024), "KB")
