"""H2 plate extension (owner 2026-11-01: "the camera is too close — show the places"): a plate painted close leaves the camera
no room to pull back (zoom 1.0 = the whole plate). This paints the world AROUND the plate, so the stage can show a wider view
while every coordinate, occluder, door and spot stays as measured (the original sits in the middle, pixel-exact except a 7 %
feather inside its edge where the aligned painting takes over).
  canvas <src.jpg> <out.jpg> --m 0.25        the API reference: the plate shrunk into the middle of a 16:9 frame, a flat grey
                                             border of m × its size on every side to paint
  paste  <src.jpg> <painted.jpg> <out.jpg> --m 0.25
                                             the painted frame lined up on the plate (scale 0.70–1.10 + shift search, a
                                             similarity fit on ORB matches, then a smooth dense-flow bend), colour-matched, the
                                             original back in the middle with a 7 % feather inside its edge, each side checked
                                             (a failing side is cut), cropped to what the painting covers. Prints one JSON line
                                             with `ext` = [left, top, right, bottom] margins as fractions of the plate, `agree`
                                             per side (0–1) and `cut` (the sides given no margin).
Stage placement (build.mjs / stage.js): the plate covers x −7.5 … 1927.5, y 0 … 1080; the extended file covers
x −7.5 − 1935·left … 1927.5 + 1935·right, y −1080·top … 1080(1 + bottom).

2026-11-09 (owner: "the frame shrunk and the gaps filled round it look ugly and illogical", H2-E018 5:20 / 5:30 / 6:20): the
painter redraws the middle up to ~15 % BIGGER than the canvas had it (E018: scale 0.85–0.87), the old search ran 0.95–1.05, so
the plate went back in at the wrong size → doubled doors / lamps, a room inside a room, broken lines; and its 2 % ring showed
every mismatch as a hard seam. Now: the wide search, the dense bend, the 7 % feather and the side check (agree < 0.6 → cut).
"""
import json
import sys

import cv2
import numpy as np


def arg(name, default=None, cast=str):
    if name in sys.argv:
        return cast(sys.argv[sys.argv.index(name) + 1])
    return default


def canvas(src, out, m):
    img = cv2.imread(src)
    W, H = 1920, 1080
    iw, ih = round(W / (1 + 2 * m)), round(H / (1 + 2 * m))
    c = np.full((H, W, 3), 128, np.uint8)
    x0, y0 = (W - iw) // 2, (H - ih) // 2
    c[y0:y0 + ih, x0:x0 + iw] = cv2.resize(img, (iw, ih), interpolation=cv2.INTER_AREA)
    cv2.imwrite(out, c, [cv2.IMWRITE_JPEG_QUALITY, 95])
    print(json.dumps({"canvas": out, "inner": [x0, y0, x0 + iw, y0 + ih]}))


def edge_map(a, s):
    g = cv2.Canny(cv2.cvtColor(cv2.resize(a, None, fx=s, fy=s, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY), 60, 140)
    return cv2.GaussianBlur(g.astype(np.float32), (0, 0), 2)


def corr(a, b):
    a, b = a - a.mean(), b - b.mean()
    d = np.sqrt((a * a).sum() * (b * b).sum())
    return float((a * b).sum() / d) if d > 0 else 1.0


def fit(org, gen, m):
    """painted px → extended px: the scale + shift that put the painting's middle on the plate, refined on ORB matches."""
    h, w = org.shape[:2]
    EW, EH = round(w * (1 + 2 * m)), round(h * (1 + 2 * m))
    s = 640.0 / w
    eo = edge_map(org, s)
    ph, pw = eo.shape
    my, mx = int(0.08 * ph), int(0.08 * pw)
    tpl = eo[my:ph - my, mx:pw - mx]
    lim = int(0.10 * pw)
    best = None
    for k in np.linspace(0.70, 1.10, 41):
        big = cv2.resize(gen, (round(EW * k), round(EH * k)), interpolation=cv2.INTER_AREA)
        cx0, cy0 = (big.shape[1] - w) // 2, (big.shape[0] - h) // 2
        em = edge_map(big, s)
        ox, oy = int(round(cx0 * s)), int(round(cy0 * s))
        x0s, y0s = ox + mx - lim, oy + my - lim
        win = em[max(0, y0s):y0s + tpl.shape[0] + 2 * lim, max(0, x0s):x0s + tpl.shape[1] + 2 * lim]
        if win.shape[0] < tpl.shape[0] or win.shape[1] < tpl.shape[1]:
            continue
        res = cv2.matchTemplate(win, tpl, cv2.TM_CCOEFF_NORMED)
        _, c, _, loc = cv2.minMaxLoc(res)
        dx = (max(0, x0s) + loc[0] - (ox + mx)) / s
        dy = (max(0, y0s) + loc[1] - (oy + my)) / s
        if best is None or c > best[0]:
            best = (float(c), float(k), dx, dy)
    c, k, dx, dy = best
    gh, gw = gen.shape[:2]
    x0, y0 = round(m * w), round(m * h)
    A0 = np.array([[EW * k / gw, 0, -((EW * k - EW) / 2 + dx)], [0, EH * k / gh, -((EH * k - EH) / 2 + dy)], [0, 0, 1]], np.float64)
    A = A0
    ext0 = cv2.warpAffine(gen, A0[:2], (EW, EH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    orb = cv2.ORB_create(5000)
    k1, d1 = orb.detectAndCompute(cv2.cvtColor(org, cv2.COLOR_BGR2GRAY), None)
    k2, d2 = orb.detectAndCompute(cv2.cvtColor(ext0[y0:y0 + h, x0:x0 + w], cv2.COLOR_BGR2GRAY), None)
    refined = False
    if d1 is not None and d2 is not None and len(k1) > 50 and len(k2) > 50:
        mt = sorted(cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(d2, d1), key=lambda x: x.distance)[:1500]
        if len(mt) >= 40:
            src = np.float32([k2[x.queryIdx].pt for x in mt]).reshape(-1, 1, 2)
            dst = np.float32([k1[x.trainIdx].pt for x in mt]).reshape(-1, 1, 2)
            S2, inl = cv2.estimateAffinePartial2D(src, dst, method=cv2.RANSAC, ransacReprojThreshold=3.0)
            if S2 is not None and inl is not None and inl.sum() >= 40:
                sc = float(np.hypot(S2[0, 0], S2[1, 0]))
                if 0.96 < sc < 1.04 and abs(S2[0, 2]) < 0.04 * w and abs(S2[1, 2]) < 0.04 * h:
                    T = np.array([[1, 0, x0], [0, 1, y0], [0, 0, 1]], np.float64)
                    Ti = np.array([[1, 0, -x0], [0, 1, -y0], [0, 0, 1]], np.float64)
                    A = T @ np.vstack([S2, [0, 0, 1]]) @ Ti @ A0
                    refined = True
    return c, k, dx, dy, A, refined


def paste(src, painted, out, m):
    org = cv2.imread(src)
    h, w = org.shape[:2]
    EW, EH = round(w * (1 + 2 * m)), round(h * (1 + 2 * m))
    gen = cv2.imread(painted)
    gh, gw = gen.shape[:2]
    x0, y0 = round(m * w), round(m * h)
    c, k, dx, dy, A, refined = fit(org, gen, m)
    ext = cv2.warpAffine(gen, A[:2], (EW, EH), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
    valid = cv2.warpAffine(np.full((gh, gw), 255, np.uint8), A[:2], (EW, EH), flags=cv2.INTER_NEAREST, borderMode=cv2.BORDER_CONSTANT)
    valid = cv2.erode(valid, np.ones((9, 9), np.uint8)) > 0
    # dense flow plate → painting (where each plate pixel's content sits in the painting), smoothed hard and clamped, so the
    # painting's middle lies on the plate's lines
    inner = ext[y0:y0 + h, x0:x0 + w]
    sc = 0.5
    g1 = cv2.resize(cv2.cvtColor(org, cv2.COLOR_BGR2GRAY), None, fx=sc, fy=sc)
    g2 = cv2.resize(cv2.cvtColor(inner, cv2.COLOR_BGR2GRAY), None, fx=sc, fy=sc)
    F = cv2.resize(cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(g1, g2, None) / sc, (w, h))
    F = np.clip(np.dstack([cv2.GaussianBlur(F[..., i], (0, 0), 30) for i in range(2)]), -0.025 * w, 0.025 * w)
    # the bend carried out over the margin as its slow part only, fading to nothing (lines bend smoothly, never wave)
    Fb = cv2.copyMakeBorder(F, y0, EH - y0 - h, x0, EW - x0 - w, cv2.BORDER_REPLICATE)
    yy, xx = np.mgrid[0:EH, 0:EW].astype(np.float32)
    dist = np.maximum(np.maximum(x0 - xx, xx - (x0 + w)), np.maximum(y0 - yy, yy - (y0 + h))).clip(0)
    inside = np.zeros((EH, EW), np.float32)
    inside[y0:y0 + h, x0:x0 + w] = 1
    inside = cv2.GaussianBlur(inside, (0, 0), 40)[..., None]
    Fs = np.dstack([cv2.GaussianBlur(Fb[..., i], (0, 0), 90) for i in range(2)])
    fall = np.clip(1 - dist / (0.5 * min(x0, y0) + 1), 0, 1)
    fall = (fall * fall * (3 - 2 * fall))[..., None]
    Fb = (Fb * inside + Fs * (1 - inside)) * fall
    extw = cv2.remap(ext, xx + Fb[..., 0], yy + Fb[..., 1], cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
    # colour: the painting's low frequencies pulled toward the plate's near the plate, fading out away from it
    innerw = extw[y0:y0 + h, x0:x0 + w]
    diff = np.clip(cv2.GaussianBlur(org.astype(np.float32), (0, 0), 60) - cv2.GaussianBlur(innerw, (0, 0), 60), -25, 25)
    full = cv2.copyMakeBorder(diff, y0, EH - y0 - h, x0, EW - x0 - w, cv2.BORDER_REPLICATE)
    extw = np.clip(extw + full * np.clip(1 - dist / (0.7 * min(x0, y0) + 1), 0, 1)[..., None], 0, 255)
    innerw = extw[y0:y0 + h, x0:x0 + w]
    # the margin the painting covers on each side (the biggest frame it fully covers)
    L, T_, R, B = 0, 0, EW, EH
    vv = valid.copy()
    vv[y0:y0 + h, x0:x0 + w] = True
    # shrink the worst edge first (shrinking all bad edges at once cut the top and bottom away whenever the painting sat a
    # little to one side: their rows still crossed the uncovered columns)
    for _ in range(4 * max(EW, EH)):
        miss = [1 - vv[T_:B, L].mean() if L < x0 else 0, 1 - vv[T_, L:R].mean() if T_ < y0 else 0,
                1 - vv[T_:B, R - 1].mean() if R > x0 + w else 0, 1 - vv[B - 1, L:R].mean() if B > y0 + h else 0]
        i = int(np.argmax(miss))
        if miss[i] <= 0:
            break
        if i == 0: L += 2
        elif i == 1: T_ += 2
        elif i == 2: R -= 2
        else: B -= 2
        L, T_, R, B = min(L, x0), min(T_, y0), max(R, x0 + w), max(B, y0 + h)
    sides = [(x0 - L) / w, (y0 - T_) / h, (R - x0 - w) / w, (B - y0 - h) / h]
    # per-side check: the plate's lines against the bent painting's in that side's feather band
    r = max(12, int(0.07 * min(w, h)))
    ix, iy = xx[:h, :w], yy[:h, :w]
    dl, dt, dr, db = ix, iy, w - 1 - ix, h - 1 - iy
    near = np.argmin(np.dstack([dl, dt, dr, db]), axis=2)
    dmin = np.minimum(np.minimum(dl, dr), np.minimum(dt, db))
    e1 = cv2.GaussianBlur(cv2.Canny(cv2.cvtColor(org, cv2.COLOR_BGR2GRAY), 60, 140).astype(np.float32), (0, 0), 3)
    e2 = cv2.GaussianBlur(cv2.Canny(cv2.cvtColor(innerw.astype(np.uint8), cv2.COLOR_BGR2GRAY), 60, 140).astype(np.float32), (0, 0), 3)
    agree, cut = [], []
    for i in range(4):  # L T R B
        band = (near == i) & (dmin < r)
        a_ = corr(e1[band], e2[band]) if band.sum() > 500 else 1.0
        agree.append(round(a_, 3))
        if sides[i] < 0.03 or a_ < 0.6:
            cut.append(i)
            sides[i] = 0.0
    if 0 in cut: L = x0
    if 1 in cut: T_ = y0
    if 2 in cut: R = x0 + w
    if 3 in cut: B = y0 + h
    # the plate back in: a feather inside its edge, none on a cut side (the plate runs to the frame edge there)
    dd = np.full((h, w), 1e9, np.float32)
    for i, d_ in enumerate((dl, dt, dr, db)):
        if i not in cut:
            dd = np.minimum(dd, d_)
    mk = np.clip(dd / r, 0, 1)
    mk = (mk * mk * (3 - 2 * mk))[..., None]
    extw[y0:y0 + h, x0:x0 + w] = org.astype(np.float32) * mk + innerw * (1 - mk)
    cv2.imwrite(out, extw[T_:B, L:R].astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])
    kept = [v for v in sides if v > 0]
    print(json.dumps({"out": out, "ok": c >= 0.4 and len(kept) >= 2 and max(sides) >= 0.08, "corr": round(c, 3), "refined": refined,
                      "scale": round(float(k), 3), "shift": [round(dx, 1), round(dy, 1)], "ext": [round(v, 4) for v in sides],
                      "agree": agree, "cut": ["LTRB"[i] for i in cut], "size": [R - L, B - T_]}))


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    m = arg("--m", 0.25, float)
    if mode == "canvas":
        canvas(sys.argv[2], sys.argv[3], m)
    elif mode == "paste":
        paste(sys.argv[2], sys.argv[3], sys.argv[4], m)
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
