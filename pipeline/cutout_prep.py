"""Cut a drawn object off its plain light background: flood-fill from the image corners (tolerance) and make
that region transparent, with a slightly softened edge.   python pipeline/cutout_prep.py <in.jpg> <out.png>"""
import sys
from PIL import Image, ImageDraw, ImageFilter

src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
w, h = im.size
mark = im.copy()
for x, y in [(1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2), (w // 2, 1), (w // 2, h - 2), (1, h // 2), (w - 2, h // 2)]:
    if sum(mark.getpixel((x, y))) > 600:  # only light corners are background
        ImageDraw.floodfill(mark, (x, y), (255, 0, 255), thresh=60)
alpha = Image.new("L", (w, h), 255)
px, ap = mark.load(), alpha.load()
for y in range(h):
    for x in range(w):
        if px[x, y] == (255, 0, 255):
            ap[x, y] = 0
alpha = alpha.filter(ImageFilter.GaussianBlur(1.2))
out = im.convert("RGBA")
out.putalpha(alpha)
out.save(dst)
