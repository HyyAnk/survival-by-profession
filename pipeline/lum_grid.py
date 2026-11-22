"""Brightness grid of every shot picture, for auto-contrast motion marks (owner 2026-10-17: a white arrow on a bright sky is
unreadable → red there). Writes <episode>/images/_lum.json: { "<id>": [[L 0..1, 16 columns] x 9 rows] } (cached by mtime).

  python lum_grid.py <episode dir>
"""
import json
import os
import sys

import cv2

ep = sys.argv[1]
src = os.path.join(ep, "images")
out = os.path.join(src, "_lum.json")
cache = {}
if os.path.exists(out):
    with open(out, encoding="utf8") as f:
        cache = json.load(f)
meta = cache.pop("_mtime", {})
n = 0
for f in sorted(os.listdir(src)):
    if not (f.startswith("sh_") and f.endswith(".jpg")):
        continue
    k = f[:-4]
    mt = os.path.getmtime(os.path.join(src, f))
    if k in cache and meta.get(k) == mt:
        continue
    im = cv2.imread(os.path.join(src, f), cv2.IMREAD_GRAYSCALE)
    if im is None:
        continue
    g = cv2.resize(im, (16, 9), interpolation=cv2.INTER_AREA)
    cache[k] = [[round(float(v) / 255, 3) for v in row] for row in g]
    meta[k] = mt
    n += 1
cache["_mtime"] = meta
with open(out, "w", encoding="utf8") as f:
    json.dump(cache, f)
print(f"lum grid: {n} updated")
