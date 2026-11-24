"""plate_cutout.py — trace what a twin plate REMOVED from its base into stage polygons (H2-E039 engine pass C, 2026-11-24).

A `plate_tip` / `plate_piece` object (guide set-pieces.md "H2-E039 pass C") cuts a painted thing out of a plate and moves it; it
needs the thing's outline. When a base twin paints the same camera WITHOUT the thing (a clean twin: the stack gone, the wall gone)
or WITH a changed thing (a crushed twin: the car on the cabin), the difference between the two pictures IS the outline.

  python pipeline/h2/plate_cutout.py <base.jpg> <twin.jpg> <out.json> [--region x,y;x,y;…] [--thresh 30] [--close 9] [--open 3]
      [--min 1500] [--eps 2.0] [--grow 2] [--keep 1] [--preview <png>] [--fill] [--foot x,y;x,y [--smooth 7]] [--seam <twin out.jpg>]

  --region  a polygon in STAGE coords (1920 × 1080, the plate drawn at x −7.5, w 1935) that limits the cut (both sides of a lane:
            run once per side); --keep N = the N largest pieces; --grow px = dilate the mask (a little of the base's own edge
            goes with the piece, so no bright seam of the old outline stays on the twin); --fill = fill holes inside each piece.
--seam writes the twin Poisson-blended onto the base inside the cut (+15 px): the clean twin's new sky / ground meets the base
            with no colour step at the outline (run it once per cut on a copy; keep the raw twin in h2/_rejected/); --seam-onto <img> blends onto that picture
            instead of the base (a second cut on the first one's output).
Writes { base, twin, polys: [[[x, y], …], …] (stage coords, 1 decimal), area: [px²…] } and, with --preview, the base with the
cut drawn on it (LOOK at it). Prints one line: the number of pieces and their areas.
"""
import json
import sys

import cv2
import numpy as np


def arg(name, default=None, cast=str):
    if name in sys.argv:
        return cast(sys.argv[sys.argv.index(name) + 1])
    return default


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    flags_with_val = {"--seam-onto", "--seam", "--foot", "--smooth", "--region", "--thresh", "--close", "--open", "--min", "--eps", "--grow", "--keep", "--preview"}
    pos, skip = [], False
    for i, x in enumerate(sys.argv[1:]):
        if skip:
            skip = False
            continue
        if x in flags_with_val:
            skip = True
            continue
        if x.startswith("--"):
            continue
        pos.append(x)
    base_p, twin_p, out_p = pos[:3]
    base = cv2.imread(base_p)
    twin = cv2.imread(twin_p)
    H, W = base.shape[:2]
    twin = cv2.resize(twin, (W, H), interpolation=cv2.INTER_AREA)
    sx, sy = 1935.0 / W, 1080.0 / H
    to_img = lambda p: (int(round((p[0] + 7.5) / sx)), int(round(p[1] / sy)))
    to_stage = lambda p: [round(-7.5 + p[0] * sx, 1), round(p[1] * sy, 1)]

    b1 = cv2.GaussianBlur(base, (0, 0), 2.2).astype(np.int16)
    b2 = cv2.GaussianBlur(twin, (0, 0), 2.2).astype(np.int16)
    d = np.abs(b1 - b2).max(axis=2).astype(np.uint8)
    m = (d > arg("--thresh", 30, int)).astype(np.uint8) * 255
    k = arg("--close", 9, int)
    if k > 0:
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    k = arg("--open", 3, int)
    if k > 0:
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    reg = arg("--region")
    if reg:
        pts = [to_img([float(v) for v in q.split(",")]) for q in reg.split(";") if q.strip()]
        rm = np.zeros_like(m)
        cv2.fillPoly(rm, [np.array(pts, np.int32)], 255)
        m = cv2.bitwise_and(m, rm)
    foot = arg("--foot")
    if foot:  # the thing stands on a foot line: every column from its top silhouette down to the line (extended), inside the region
        fp = [to_img([float(v) for v in q.split(",")]) for q in foot.split(";") if q.strip()][:2]
        (fx0, fy0), (fx1, fy1) = fp
        sl = (fy1 - fy0) / ((fx1 - fx0) or 1e-6)
        cols = np.where(m.any(axis=0))[0]
        top = np.full(W, -1)
        for x in cols:
            top[x] = int(np.argmax(m[:, x] > 0))
        # a running median over the top line: no spikes, no notches
        r = arg("--smooth", 7, int)
        for x in cols:
            a0, a1 = max(0, x - r), min(W, x + r + 1)
            v = top[a0:a1]
            v = v[v >= 0]
            yt = int(np.median(v)) if len(v) else top[x]
            yb = int(min(H, max(0, fy0 + sl * (x - fx0))))
            if yt < yb:
                m[yt:yb, x] = 255
        if reg:
            m = cv2.bitwise_and(m, rm)
    if "--fill" in sys.argv:
        cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        cv2.drawContours(m, cs, -1, 255, -1)
    g = arg("--grow", 2, int)
    if g > 0:
        m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * g + 1, 2 * g + 1)))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    mn = arg("--min", 1500, float) / (sx * sy)
    cs = sorted([c for c in cs if cv2.contourArea(c) >= mn], key=cv2.contourArea, reverse=True)
    keep = arg("--keep", 0, int)
    if keep > 0:
        cs = cs[:keep]
    eps = arg("--eps", 2.0, float) / sx
    polys, areas = [], []
    for c in cs:
        ap = cv2.approxPolyDP(c, eps, True).reshape(-1, 2)
        polys.append([to_stage(p) for p in ap.tolist()])
        areas.append(round(cv2.contourArea(c) * sx * sy))
    json.dump({"base": base_p.replace("\\", "/").split("/")[-1], "twin": twin_p.replace("\\", "/").split("/")[-1], "polys": polys, "area": areas}, open(out_p, "w"))
    seam = arg("--seam")
    if seam:  # the clean twin made seamless with its base inside the cut (Poisson): no lighter / darker sky patch where the thing was
        sm = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
        sm[:3, :] = 0; sm[-3:, :] = 0; sm[:, :3] = 0; sm[:, -3:] = 0
        x, y, w, h = cv2.boundingRect(sm)
        onto = arg("--seam-onto")
        dst = cv2.resize(cv2.imread(onto), (W, H), interpolation=cv2.INTER_AREA) if onto else base
        out = cv2.seamlessClone(twin, dst, sm, (x + w // 2, y + h // 2), cv2.NORMAL_CLONE)
        tw0 = cv2.imread(twin_p)
        out = cv2.resize(out, (tw0.shape[1], tw0.shape[0]), interpolation=cv2.INTER_AREA) if tw0.shape[:2] != out.shape[:2] else out
        cv2.imwrite(seam, out, [cv2.IMWRITE_JPEG_QUALITY, 94])
    pv = arg("--preview")
    if pv:
        v = base.copy()
        ov = v.copy()
        for c in cs:
            cv2.drawContours(ov, [c], -1, (60, 200, 255), -1)
        v = cv2.addWeighted(ov, 0.35, v, 0.65, 0)
        for c in cs:
            cv2.drawContours(v, [cv2.approxPolyDP(c, eps, True)], -1, (0, 0, 255), 2)
        cv2.imwrite(pv, cv2.resize(v, (1600, int(1600 * H / W))))
    print(f"{len(polys)} piece(s): " + ", ".join(f"{len(p)} pts / {a} px²" for p, a in zip(polys, areas)))


if __name__ == "__main__":
    main()
