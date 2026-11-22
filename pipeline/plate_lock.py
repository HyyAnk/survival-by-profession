"""Lock a state/pose variant onto its base plate (owner 2026-10-17, learned from the "100 days" reference: a place is
one locked picture all story long; later shots only change small things inside it).

The image model redraws a `base` variant "with the same camera", but it still shifts and redraws details. This step
  1. aligns the variant to the base (ORB features + RANSAC homography, ECC refinement; falls back to no warp),
  2. finds where the two really differ (colour difference after a light blur, cleaned, small specks dropped),
  3. pastes ONLY those regions (feathered) of the aligned variant onto the untouched base.
So everything that did not change is pixel-identical to the base, and pose swaps / lights going out read as animation.
When most of the frame changed (a lighting change: power cut, dawn, rain) the aligned variant is kept whole; the
geometry still matches the base, and the builder's crossfade hides the rest.

  python plate_lock.py <base.jpg> <variant.jpg> <out.jpg> [--mask <mask.png>] [--whole 0.55] [--thresh 26]
prints JSON: {"mode": "patch"|"whole"|"copy", "changed": 0.12, "aligned": true}
"""
import json
import sys

import cv2
import numpy as np


def arg(name, default=None, cast=str):
    if name in sys.argv:
        return cast(sys.argv[sys.argv.index(name) + 1])
    return default


def align(base, var):
    """Warp `var` onto `base`. Returns (warped, ok)."""
    g1 = cv2.cvtColor(base, cv2.COLOR_BGR2GRAY)
    g2 = cv2.cvtColor(var, cv2.COLOR_BGR2GRAY)
    orb = cv2.ORB_create(6000)
    k1, d1 = orb.detectAndCompute(g1, None)
    k2, d2 = orb.detectAndCompute(g2, None)
    H = None
    if d1 is not None and d2 is not None and len(k1) > 50 and len(k2) > 50:
        m = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(d2, d1)
        m = sorted(m, key=lambda x: x.distance)[:1500]
        if len(m) >= 40:
            src = np.float32([k2[x.queryIdx].pt for x in m]).reshape(-1, 1, 2)
            dst = np.float32([k1[x.trainIdx].pt for x in m]).reshape(-1, 1, 2)
            H, inl = cv2.findHomography(src, dst, cv2.RANSAC, 4.0)
            if H is not None and inl is not None and inl.sum() < 30:
                H = None
    # reject wild warps (a redraw from another angle is not a variant of this plate)
    if H is not None:
        h, w = g1.shape
        corners = np.float32([[0, 0], [w, 0], [w, h], [0, h]]).reshape(-1, 1, 2)
        moved = cv2.perspectiveTransform(corners, H)
        if np.abs(moved - corners).max() > 0.12 * w:
            H = None
    if H is None:
        H = np.eye(3, dtype=np.float32)
    size = (base.shape[1], base.shape[0])
    warped = cv2.warpPerspective(var, H, size, flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    moved = not np.allclose(H, np.eye(3), atol=1e-3)
    # ECC refinement (affine, on a half-size copy): a(x) ≈ warped(M·x) → warpAffine(..., WARP_INVERSE_MAP)
    try:
        s = 0.5
        a = cv2.resize(g1, None, fx=s, fy=s).astype(np.float32) / 255
        b = cv2.resize(cv2.cvtColor(warped, cv2.COLOR_BGR2GRAY), None, fx=s, fy=s).astype(np.float32) / 255
        M = np.eye(2, 3, dtype=np.float32)
        _, M = cv2.findTransformECC(a, b, M, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 80, 1e-6), None, 5)
        M[:, 2] /= s
        if np.abs(M[:, 2]).max() < 0.05 * size[0] and np.abs(M[:, :2] - np.eye(2)).max() < 0.05:
            warped = cv2.warpAffine(warped, M, size, flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
            moved = moved or not np.allclose(M, np.eye(2, 3), atol=1e-3)
    except cv2.error:
        pass
    return warped, moved


def change_mask(base, warped, thresh):
    """Where the story changed. Compared at ~690 px wide: an AI redraw jitters every thin line a little (noise that the
    blur removes), while a new object, a moved person or a light switched off is a solid patch of different colour."""
    h0, w0 = base.shape[:2]
    sw = 690
    sh = round(h0 * sw / w0)
    a = cv2.resize(base, (sw, sh), interpolation=cv2.INTER_AREA)
    b = cv2.resize(warped, (sw, sh), interpolation=cv2.INTER_AREA)
    a = cv2.GaussianBlur(cv2.cvtColor(a, cv2.COLOR_BGR2LAB).astype(np.float32), (0, 0), 1.6)
    b = cv2.GaussianBlur(cv2.cvtColor(b, cv2.COLOR_BGR2LAB).astype(np.float32), (0, 0), 1.6)
    d = np.sqrt(((a - b) ** 2).sum(axis=2))
    m = (d > thresh).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    # keep a patch when it is big enough OR strongly different (a small new object: a plane in the sky, a torch)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
    keep = np.zeros_like(m)
    for i in range(1, n):
        area = stats[i, cv2.CC_STAT_AREA]
        if area < 12:
            continue
        strong = float(d[lab == i].mean())
        if area >= 0.0025 * m.size or (area >= 40 and strong > thresh * 1.6):
            keep[lab == i] = 255
    keep = cv2.dilate(keep, np.ones((9, 9), np.uint8))
    return cv2.resize(keep, (w0, h0), interpolation=cv2.INTER_LINEAR)


def main():
    if len(sys.argv) < 4:
        print(__doc__)
        sys.exit(1)
    base = cv2.imread(sys.argv[1], cv2.IMREAD_COLOR)
    var = cv2.imread(sys.argv[2], cv2.IMREAD_COLOR)
    out = sys.argv[3]
    whole = arg("--whole", 0.55, float)
    # mode "align" (default since 2026-10-17): warp the redraw onto the plate's camera and keep it WHOLE. "patch" pastes
    # only changed regions onto the plate — it leaves ghost figures and cut limbs on thin stick-figure lines, so it is
    # only for object-only changes with no people (opt-in: lock_opts.mode = "patch").
    mode_req = arg("--mode", "align")
    thresh = arg("--thresh", 26.0, float)
    if base is None or var is None:
        print(json.dumps({"mode": "error", "error": "cannot read input"}))
        sys.exit(2)
    if var.shape[:2] != base.shape[:2]:
        var = cv2.resize(var, (base.shape[1], base.shape[0]), interpolation=cv2.INTER_AREA)
    warped, aligned = align(base, var)
    mask = change_mask(base, warped, thresh)
    changed = float((mask > 0).mean())
    if mode_req == "align":
        res, mode = warped, "align"
    elif changed >= whole:
        res, mode = warped, "whole"
    elif changed < 0.002:
        res, mode = warped, "copy"  # nothing measurable changed: keep the aligned redraw (the prompt asked for a change)
    else:
        feather = max(5, base.shape[1] // 120) | 1
        alpha = cv2.GaussianBlur(mask.astype(np.float32) / 255, (feather * 2 + 1, feather * 2 + 1), 0)[..., None]
        res = (warped.astype(np.float32) * alpha + base.astype(np.float32) * (1 - alpha)).clip(0, 255).astype(np.uint8)
        mode = "patch"
    cv2.imwrite(out, res, [cv2.IMWRITE_JPEG_QUALITY, 93])
    mp = arg("--mask")
    if mp:
        cv2.imwrite(mp, mask)
    print(json.dumps({"mode": mode, "changed": round(changed, 4), "aligned": aligned}))


if __name__ == "__main__":
    main()
