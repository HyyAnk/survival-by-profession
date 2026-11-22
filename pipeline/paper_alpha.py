"""Paper → transparent for diagram illustrations (pipeline/diagram-art.mjs): the AI paints on off-white paper that never
matches the page exactly, which shows as a lighter box. This keys the paper out (colour distance from the paper tone
sampled on the border, soft edge) so only the drawing and its soft shadow land on the page.

  python paper_alpha.py <in.jpg> <out.png> [--soft 18] [--hard 46]
"""
import sys

import cv2
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
soft = float(sys.argv[sys.argv.index("--soft") + 1]) if "--soft" in sys.argv else 18.0
hard = float(sys.argv[sys.argv.index("--hard") + 1]) if "--hard" in sys.argv else 46.0
im = cv2.imread(src, cv2.IMREAD_COLOR)
h, w = im.shape[:2]
lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
b = max(4, min(h, w) // 60)
border = np.concatenate([lab[:b].reshape(-1, 3), lab[-b:].reshape(-1, 3), lab[:, :b].reshape(-1, 3), lab[:, -b:].reshape(-1, 3)])
paper = np.median(border, axis=0)
d = np.sqrt(((lab - paper) ** 2).sum(axis=2))
d = cv2.GaussianBlur(d, (0, 0), 1.2)
alpha = np.clip((d - soft) / max(1.0, hard - soft), 0, 1)
# keep enclosed light areas (white fuselage, cutaway interior) opaque: fill holes of the opaque region
mask = (alpha > 0.5).astype(np.uint8) * 255
ff = mask.copy()
cv2.floodFill(ff, np.zeros((h + 2, w + 2), np.uint8), (0, 0), 255)
holes = cv2.bitwise_not(ff)
alpha = np.maximum(alpha, (holes > 0).astype(np.float32))
alpha = cv2.GaussianBlur(alpha, (0, 0), 0.8)
out = np.dstack([im, (alpha * 255).astype(np.uint8)])
# crop to the drawing (owner 2026-10-17: the subject must fill its frame, not float in empty paper) + 4 % margin
ys, xs = np.where(alpha > 0.25)
if len(xs) > 100:
    m = int(0.04 * max(h, w))
    x0, x1 = max(0, xs.min() - m), min(w, xs.max() + m)
    y0, y1 = max(0, ys.min() - m), min(h, ys.max() + m)
    out = out[y0:y1, x0:x1]
cv2.imwrite(dst, out)
print(f"paper {paper.round(1).tolist()} -> {dst}")
