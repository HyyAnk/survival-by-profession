"""H2 plate detail (owner 2026-10-25, H2-E013 review: "a deep zoom into a wide plate looks soft — redraw the zoomed part").

The stage shows a plate at 1920×1080 stage px, so a plate file with MORE pixels is simply sharper when the camera zooms in;
coordinates, occluders, doors and spots stay as measured. This tool builds that bigger file:
  crop     <src.jpg> <x0,y0,x1,y1> <out.jpg> [--size 1920x1080]   cut a stage-px rect out of the plate (the API reference)
  compose  <src.jpg> <out.jpg> --width W --patches <patches.json>  upscale the plate to W px wide and paste each redrawn region
                                                                   (aligned onto the upscaled original, feathered edges)
patches.json = [{ "rect": [x0, y0, x1, y1] (stage px), "img": "<redraw.jpg>" }, …]; prints one JSON line per patch.
Stage px → image px: the plate image is drawn at x −7.5, width 1935 (build.mjs / stage.js), so px = (x + 7.5) · W / 1935.
"""
import json
import os
import sys

import cv2
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from plate_lock import align  # noqa: E402  (ORB + homography + ECC, rejects wild warps)


def arg(name, default=None, cast=str):
    if name in sys.argv:
        return cast(sys.argv[sys.argv.index(name) + 1])
    return default


def to_px(rect, w, h):
    x0, y0, x1, y1 = rect
    sx, sy = w / 1935.0, h / 1080.0
    return [int(round((x0 + 7.5) * sx)), int(round(y0 * sy)), int(round((x1 + 7.5) * sx)), int(round(y1 * sy))]


def crop(src, rect, out, size):
    img = cv2.imread(src)
    h, w = img.shape[:2]
    x0, y0, x1, y1 = to_px(rect, w, h)
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(w, x1), min(h, y1)
    c = img[y0:y1, x0:x1]
    c = cv2.resize(c, size, interpolation=cv2.INTER_LANCZOS4)
    cv2.imwrite(out, c, [cv2.IMWRITE_JPEG_QUALITY, 95])
    print(json.dumps({"crop": out, "px": [x0, y0, x1, y1]}))


def edge_corr(a, b):
    """How well two same-size pictures line up: correlation of their blurred edge maps (1 = identical lines)."""
    s = 640.0 / a.shape[1]
    ga = cv2.Canny(cv2.cvtColor(cv2.resize(a, None, fx=s, fy=s), cv2.COLOR_BGR2GRAY), 60, 140).astype(np.float32)
    gb = cv2.Canny(cv2.cvtColor(cv2.resize(b, None, fx=s, fy=s), cv2.COLOR_BGR2GRAY), 60, 140).astype(np.float32)
    ga, gb = cv2.GaussianBlur(ga, (0, 0), 3), cv2.GaussianBlur(gb, (0, 0), 3)
    ga, gb = ga - ga.mean(), gb - gb.mean()
    d = np.sqrt((ga * ga).sum() * (gb * gb).sum())
    return float((ga * gb).sum() / d) if d > 0 else 0.0


def compose(src, out, width, patches, min_corr, color=0.7):
    img = cv2.imread(src)
    h, w = img.shape[:2]
    width = max(width, w)
    big = cv2.resize(img, (width, round(h * width / w)), interpolation=cv2.INTER_LANCZOS4) if width != w else img.copy()
    H, W = big.shape[:2]
    for p in patches:
        x0, y0, x1, y1 = to_px(p["rect"], W, H)
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
        pw, ph = x1 - x0, y1 - y0
        gen = cv2.imread(p["img"])
        if gen is None or pw < 16 or ph < 16:
            print(json.dumps({"img": p["img"], "ok": False, "why": "missing"}))
            continue
        base = big[y0:y1, x0:x1].copy()
        gen = cv2.resize(gen, (pw, ph), interpolation=cv2.INTER_AREA)
        warped, moved = align(base, gen)
        corr = edge_corr(base, warped)
        if corr < min_corr:  # the redraw does not line up with the plate (moved things / another angle): keep the original
            print(json.dumps({"img": p["img"], "ok": False, "why": "misaligned", "corr": round(corr, 3)}))
            continue
        # match the redraw's overall colour to the plate so the patch does not read as a different picture
        bl = cv2.GaussianBlur(base.astype(np.float32), (0, 0), 25)
        wl = cv2.GaussianBlur(warped.astype(np.float32), (0, 0), 25)
        warped = np.clip(warped.astype(np.float32) + (bl - wl) * color, 0, 255)  # --color 1.0 = keep the plate's tint exactly (H2-E036: dawn pink was lost at 0.7)
        # feathered mask: full inside, ramping to 0 over ~6 % of the patch at the edges (none at the plate's own border)
        m = np.ones((ph, pw), np.float32)
        r = max(8, int(0.06 * min(pw, ph)))
        ramp = np.linspace(0, 1, r, dtype=np.float32)
        if x0 > 0: m[:, :r] *= ramp[None, :]
        if x1 < W: m[:, -r:] *= ramp[::-1][None, :]
        if y0 > 0: m[:r, :] *= ramp[:, None]
        if y1 < H: m[-r:, :] *= ramp[::-1][:, None]
        m = m[:, :, None]
        big[y0:y1, x0:x1] = (warped * m + base.astype(np.float32) * (1 - m)).astype(np.uint8)
        print(json.dumps({"img": p["img"], "ok": True, "corr": round(corr, 3), "moved": bool(moved)}))
    cv2.imwrite(out, big, [cv2.IMWRITE_JPEG_QUALITY, 90])


def main():
    mode = sys.argv[1]
    if mode == "crop":
        sz = [int(v) for v in arg("--size", "1920x1080").split("x")]
        crop(sys.argv[2], [float(v) for v in sys.argv[3].split(",")], sys.argv[4], tuple(sz))
    elif mode == "compose":
        with open(arg("--patches"), encoding="utf-8") as f:
            patches = json.load(f)
        compose(sys.argv[2], sys.argv[3], arg("--width", 0, int), patches, arg("--min-corr", 0.22, float), arg("--color", 0.7, float))
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
