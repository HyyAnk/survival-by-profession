"""H2: stage-coordinate grids for annotating plates (plates_meta.json).
    python pipeline/h2/plate_grid.py <plates dir> <out dir> [id,id,...]
Each plate is placed exactly as the stage shows it (cover 1935×1080, shifted −7.5 px), a 120 px grid with
labels is drawn, and plates are tiled 2×2 into grid_NN.jpg (each tile = one plate at half size)."""
import os, sys
from PIL import Image, ImageDraw, ImageFont

src, dst = sys.argv[1], sys.argv[2]
only = set(sys.argv[3].split(",")) if len(sys.argv) > 3 and sys.argv[3] else None
os.makedirs(dst, exist_ok=True)
ids = sorted(f[:-4] for f in os.listdir(src) if f.endswith(".jpg") and (not only or f[:-4] in only))
try:
    font = ImageFont.truetype("arialbd.ttf", 30)
    big = ImageFont.truetype("arialbd.ttf", 44)
except OSError:
    font = big = ImageFont.load_default()

def stage(pid):
    im = Image.open(os.path.join(src, pid + ".jpg")).convert("RGB").resize((1935, 1080))
    im = im.crop((7, 0, 1927, 1080))
    d = ImageDraw.Draw(im)
    for x in range(0, 1920, 120):
        d.line([(x, 0), (x, 1080)], fill=(255, 230, 0), width=2)
        d.text((x + 4, 4), str(x), fill=(255, 230, 0), font=font, stroke_width=3, stroke_fill=(0, 0, 0))
    for y in range(0, 1080, 120):
        d.line([(0, y), (1920, y)], fill=(0, 230, 255), width=2)
        d.text((4, y + 4), str(y), fill=(0, 230, 255), font=font, stroke_width=3, stroke_fill=(0, 0, 0))
    d.text((960, 1030), pid, fill=(255, 255, 255), font=big, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
    return im

for k in range(0, len(ids), 4):
    sheet = Image.new("RGB", (1920, 1080), (20, 20, 20))
    for j, pid in enumerate(ids[k:k + 4]):
        sheet.paste(stage(pid).resize((960, 540)), ((j % 2) * 960, (j // 2) * 540))
    sheet.save(os.path.join(dst, f"grid_{k // 4 + 1:02d}.jpg"), quality=88)
    print(f"grid_{k // 4 + 1:02d}: {', '.join(ids[k:k + 4])}")
