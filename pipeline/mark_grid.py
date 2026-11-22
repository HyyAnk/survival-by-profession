"""Coordinate grids for plan pass B (motion layer marks, SHOT_GUIDE §8): each shot picture with a 0..1 grid every 0.1
(labelled), so a planner looking at the image can read x, y of the thing a mark must point at.

  python mark_grid.py <episode dir> [id,id,...]  → <episode>/images/_grid/<id>.jpg (1280 px wide)
"""
import os
import sys

import cv2

ep = sys.argv[1]
ids = sys.argv[2].split(",") if len(sys.argv) > 2 and sys.argv[2] else None
src_dir = os.path.join(ep, "images")
out_dir = os.path.join(src_dir, "_grid")
os.makedirs(out_dir, exist_ok=True)
names = ids or sorted(f[:-4] for f in os.listdir(src_dir) if f.startswith("sh_") and f.endswith(".jpg"))
n = 0
for name in names:
    p = os.path.join(src_dir, name + ".jpg")
    im = cv2.imread(p)
    if im is None:
        continue
    im = cv2.resize(im, (1280, 720), interpolation=cv2.INTER_AREA)
    for i in range(1, 10):
        x, y = i * 128, i * 72
        cv2.line(im, (x, 0), (x, 720), (0, 230, 255), 1)
        cv2.line(im, (0, y), (1280, y), (0, 230, 255), 1)
        cv2.putText(im, f".{i}", (x + 3, 16), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 0), 3)
        cv2.putText(im, f".{i}", (x + 3, 16), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 230, 255), 1)
        cv2.putText(im, f".{i}", (3, y - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 0), 3)
        cv2.putText(im, f".{i}", (3, y - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 230, 255), 1)
    cv2.putText(im, name, (8, 708), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 0), 4)
    cv2.putText(im, name, (8, 708), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
    cv2.imwrite(os.path.join(out_dir, name + ".jpg"), im, [cv2.IMWRITE_JPEG_QUALITY, 85])
    n += 1
print(f"{n} grid image(s) -> {out_dir}")
