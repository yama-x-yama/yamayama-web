import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
w, h = im.size
s = int(min(w, h) * 0.86)
l = (w - s)//2; t = (h - s)//2
im = im.crop((l, t, l+s, t+s)).resize((400, 400), Image.LANCZOS)
im.save(dst, "WEBP", quality=82, method=6)
import os
print(dst, im.size, round(os.path.getsize(dst)/1024), "KB")
