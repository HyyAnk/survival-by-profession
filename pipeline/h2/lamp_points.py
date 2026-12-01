"""lamp_points.py — measure the PAINTED lamps of a night plate for OBJ `edge_lights { points, painted: "lit" }` (H2-E041 pass B, 2026-12-01).

  python pipeline/h2/lamp_points.py <plate.jpg> [--region x0,y0,x1,y1] [--min 4] [--v 200] [--s 60]

Finds the small bright warm blobs (HSV value > --v, saturation > --s, hue yellow-orange) inside the region (STAGE coords, 1920 x 1080;
the plate is drawn at x -7.5, width 1935) and prints `points: [[x, y, r], ...]` in stage coords, sorted near (low on screen) to far.
Blobs that merge far away (a glow strip) come out as one big lamp: cut the region short of them, or drop them by hand.
"""
import json
import sys

import cv2
import numpy as np


def arg(name, default, cast=str):
    return cast(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


img = cv2.imread(sys.argv[1])
H, W = img.shape[:2]
sx, sy = 1935 / W, 1080 / H
reg = [float(v) for v in arg("--region", "0,0,1920,1080").split(",")]
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
m = ((hsv[..., 2] > arg("--v", 200, int)) & (hsv[..., 1] > arg("--s", 60, int)) & (hsv[..., 0] < 35)).astype(np.uint8)
n, lab, st, cen = cv2.connectedComponentsWithStats(m, 8)
pts = []
for i in range(1, n):
    a = st[i, cv2.CC_STAT_AREA]
    if a < arg("--min", 4, int):
        continue
    x, y = -7.5 + cen[i][0] * sx, cen[i][1] * sy
    if reg[0] <= x <= reg[2] and reg[1] <= y <= reg[3]:
        pts.append([round(x, 1), round(y, 1), round(max(2.0, (a / np.pi) ** 0.5 * sx), 1)])
# one lamp painted as several blobs (the bulb, its glow, the post's glint): merge blobs nearer than --merge px (16), keep the biggest radius
mg = arg("--merge", 16.0, float)
pts.sort(key=lambda p: -p[2])
merged = []
for p in pts:
    q = next((m for m in merged if ((m[0] - p[0]) ** 2 + (m[1] - p[1]) ** 2) ** 0.5 < mg), None)
    if q is None:
        merged.append(list(p))
    else:
        q[2] = round(max(q[2], p[2]) * 1.15, 1)
pts = merged
pts.sort(key=lambda p: -p[1])
print(json.dumps({"points": pts}, separators=(",", ":")))
print(f"lamp_points: {len(pts)} lamps", file=sys.stderr)
