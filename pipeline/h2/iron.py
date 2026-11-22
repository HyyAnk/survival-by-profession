"""See-through gate leaves (H2-E015): cut the dark ironwork of a painted gate out of a plate into <plate>__iron.png
(same size as the plate jpg, transparent everywhere else), for `hinge { door, seeThrough: true }`.

  python pipeline/h2/iron.py <h2/plates/plate.jpg> --rect x0,y0,x1,y1 [--rect …] [--lo 70 --hi 135]

--rect = stage coordinates (1920x1080) of each gate area; alpha = 1 at luminance <= lo, 0 at >= hi (smooth between)."""
import argparse, os
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("plate")
ap.add_argument("--rect", action="append", required=True)
ap.add_argument("--lo", type=float, default=70)
ap.add_argument("--hi", type=float, default=135)
a = ap.parse_args()
im = Image.open(a.plate).convert("RGB")
W, H = im.size
k = W / 1920
rgb = np.asarray(im).astype(np.float32)
lum = rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114
alpha = np.clip((a.hi - lum) / (a.hi - a.lo), 0, 1)
mask = np.zeros((H, W), np.float32)
for r in a.rect:
    x0, y0, x1, y1 = [float(v) * k for v in r.split(",")]
    mask[int(y0):int(y1), int(x0):int(x1)] = 1
out = np.dstack([rgb, alpha * mask * 255]).astype(np.uint8)
dst = os.path.splitext(a.plate)[0] + "__iron.png"
Image.fromarray(out, "RGBA").save(dst)
print("iron ->", dst)
