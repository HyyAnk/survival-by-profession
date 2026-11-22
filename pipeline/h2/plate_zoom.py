"""H2: zoom into one region of a plate in STAGE coordinates, for measuring doors, gates and other things that must line up
with the painting (plates_meta.json → doors).
    python pipeline/h2/plate_zoom.py <plate.jpg> x0,y0,x1,y1 <out.png> [--quad x,y,x,y,x,y,x,y]... [--step 20]
The plate is placed exactly as the stage shows it (cover 1935×1080, shifted −7.5 px, as plate_grid.py), the region is
enlarged to ~1400 px wide with a grid every `step` px (labels every 2 steps), and each --quad (tl,tr,br,bl) is drawn on top
in magenta so a measured outline can be checked against the painted one."""
import sys
from PIL import Image, ImageDraw, ImageFont

src, box, out = sys.argv[1], [float(v) for v in sys.argv[2].split(",")], sys.argv[3]
quads, step, i = [], 20, 4
while i < len(sys.argv):
    if sys.argv[i] == "--quad": quads.append([float(v) for v in sys.argv[i + 1].split(",")]); i += 2
    elif sys.argv[i] == "--step": step = int(sys.argv[i + 1]); i += 2
    else: i += 1
try: font = ImageFont.truetype("arialbd.ttf", 18)
except OSError: font = ImageFont.load_default()

im = Image.open(src).convert("RGB").resize((1935, 1080), Image.LANCZOS).crop((7, 0, 1927, 1080))
x0, y0, x1, y1 = box
k = 1400 / (x1 - x0)
z = im.crop((int(x0), int(y0), int(x1), int(y1))).resize((int((x1 - x0) * k), int((y1 - y0) * k)), Image.LANCZOS)
d = ImageDraw.Draw(z)
P = lambda x, y: ((x - x0) * k, (y - y0) * k)
gx = int(x0 // step * step)
while gx <= x1:
    major = gx % (2 * step) == 0
    d.line([P(gx, y0), P(gx, y1)], fill=(255, 230, 0) if major else (150, 135, 0), width=1)
    if major: d.text((P(gx, y0)[0] + 2, 2), str(gx), fill=(255, 230, 0), font=font, stroke_width=2, stroke_fill=(0, 0, 0))
    gx += step
gy = int(y0 // step * step)
while gy <= y1:
    major = gy % (2 * step) == 0
    d.line([P(x0, gy), P(x1, gy)], fill=(0, 230, 255) if major else (0, 135, 150), width=1)
    if major: d.text((2, P(x0, gy)[1] + 2), str(gy), fill=(0, 230, 255), font=font, stroke_width=2, stroke_fill=(0, 0, 0))
    gy += step
for q in quads:
    pts = [P(q[j], q[j + 1]) for j in range(0, len(q), 2)]
    d.line(pts + [pts[0]], fill=(255, 0, 255), width=3)
    for p in pts: d.ellipse([p[0] - 5, p[1] - 5, p[0] + 5, p[1] + 5], outline=(255, 0, 255), width=2)
z.save(out)
print(out)
