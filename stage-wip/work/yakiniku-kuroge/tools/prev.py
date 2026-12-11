import sys, os
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
names = sys.argv[3:]
ims = []
for n in names:
    im = Image.open(os.path.join(src, n)).convert("RGB")
    print(n, im.size)
    im.thumbnail((512, 512))
    ims.append(im)
w = sum(i.width for i in ims); h = max(i.height for i in ims)
sheet = Image.new("RGB", (w, h), (128, 128, 128))
x = 0
for i in ims:
    sheet.paste(i, (x, 0)); x += i.width
sheet.save(dst, quality=85)
