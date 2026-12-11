# usage: py conv.py <src.png> <dst.webp> [max_long_edge=1536] [max_kb=250]
import sys, os
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
edge = int(sys.argv[3]) if len(sys.argv) > 3 else 1536
max_kb = int(sys.argv[4]) if len(sys.argv) > 4 else 250
im = Image.open(src).convert("RGB")
w, h = im.size
s = min(1.0, edge / max(w, h))
if s < 1.0:
    im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
q = 86
while True:
    im.save(dst, "WEBP", quality=q, method=6)
    kb = os.path.getsize(dst) / 1024
    if kb <= max_kb or q <= 40:
        break
    q -= 4
print(os.path.basename(dst), im.size, f"q={q}", f"{kb:.0f}KB", f"src={w}x{h}")
