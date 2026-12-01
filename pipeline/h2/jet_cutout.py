"""jet_cutout.py — cut a PAINTED aircraft out of a plate into the `art` block of an OBJ `bigjet` (H2-E041 engine pass B, 2026-12-01).

The engine moves the painted jet itself (guide/aircraft.md "H2-E041 items (pass B)"): it needs the jet's outline, where its nose / tail /
wheels are, and the pieces that move or sort on their own (the nose gear that folds, the near engine pods that stand nearer the camera).

  python pipeline/h2/jet_cutout.py <plate.jpg> <out.json> --mode plain | twin | ink [--twin <clean.jpg>] [--region x0,y0,x1,y1]
      [--thresh 26] [--close 5] [--eps 1.2] [--grow 1] [--hole 350] [--seed x,y …] [--nose-gear x0,y0,x1,y1] [--pod name:x0,y0,x1,y1 …]
      [--row name:x0,y0,x1,y1:n|auto …] [--painted lit|black] [--preview <png>] [--plate-id <id>]

  --mode plain  the jet ALONE on a plain strip (`jet_alone_strip`): everything that differs from the backdrop colour (sampled along the
                region's edge) is the jet.
  --mode twin   the parked jet + its CLEAN twin (same camera, the jet gone): the difference is the jet.
  --mode ink    no twin: flood the backdrop in from the region's edge, stopped by the jet's dark outline (leaks where the outline is
                broken — LOOK at the preview; close gaps with --close).
  --seed        (ink mode) a point of backdrop the flood cannot reach from the edge: under the belly, between the gear legs.
  --region      stage coords (1920 × 1080; the plate is drawn at x −7.5, width 1935) round the jet, a little generous.
  --nose-gear   a box round the nose gear below the belly: the part of the jet inside it becomes `nose_gear` (it folds away).
  --pod         `near_in:x0,y0,x1,y1` / `near_out:…`: a box round a near engine pod → a `layers` piece at that pod's lane + its lip /
                exhaust points (`pods`), so the dead standing between hull and pod are hidden by the pod and its flames sit right.
  --row         `upper:x0,y0,x1,y1:n` a window row's first-to-last window box + the number of windows (`rows`); `:auto` = find each
                painted window in the box (`rows.<name>.xs`: door gaps keep their place; `--win-thresh` 140).
Writes { plate, poly, hide (holes: between the gear legs, under the wing), nose, tail, ground, main, nose_gear?, layers?, pods?, rows?,
painted? } in stage coords and prints the measured length in px. All x / y are STAGE coords.
"""
import json
import sys

import cv2
import numpy as np


def args_of(name):
    out = []
    for i, x in enumerate(sys.argv):
        if x == name and i + 1 < len(sys.argv):
            out.append(sys.argv[i + 1])
    return out


def arg(name, default=None, cast=str):
    v = args_of(name)
    return cast(v[0]) if v else default


def main():
    flags = {"--seed", "--mode", "--twin", "--region", "--thresh", "--close", "--eps", "--grow", "--hole", "--nose-gear", "--pod", "--row", "--painted", "--preview", "--plate-id"}
    pos, skip = [], False
    for x in sys.argv[1:]:
        if skip:
            skip = False
            continue
        if x in flags:
            skip = True
            continue
        pos.append(x)
    plate_p, out_p = pos[:2]
    img = cv2.imread(plate_p)
    H, W = img.shape[:2]
    sx, sy = 1935.0 / W, 1080.0 / H
    to_img = lambda p: (int(round((p[0] + 7.5) / sx)), int(round(p[1] / sy)))
    to_stage = lambda p: [round(-7.5 + float(p[0]) * sx, 1), round(float(p[1]) * sy, 1)]
    box = lambda s: [float(v) for v in s.split(",")]
    reg = box(arg("--region", "0,0,1920,1080"))
    (rx0, ry0), (rx1, ry1) = to_img(reg[:2]), to_img(reg[2:])
    rx0, ry0, rx1, ry1 = max(0, rx0), max(0, ry0), min(W, rx1), min(H, ry1)
    mode = arg("--mode", "plain")
    th = arg("--thresh", 26, int)
    blur = cv2.GaussianBlur(img, (0, 0), 1.2).astype(np.int16)
    m = np.zeros((H, W), np.uint8)
    if mode == "twin":
        twin = cv2.resize(cv2.imread(arg("--twin")), (W, H), interpolation=cv2.INTER_AREA)
        d = np.abs(blur - cv2.GaussianBlur(twin, (0, 0), 1.2).astype(np.int16)).max(axis=2)
        m[d > th] = 255
    elif mode == "plain":
        edge = np.concatenate([blur[ry0, rx0:rx1], blur[ry1 - 1, rx0:rx1], blur[ry0:ry1, rx0], blur[ry0:ry1, rx1 - 1]])
        bg = np.median(edge, axis=0)
        d = np.abs(blur - bg).max(axis=2)
        m[d > th] = 255
    else:  # ink: the backdrop floods in from the region's edge and stops at the dark outline
        g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        ink = (g < arg("--thresh", 95, int)).astype(np.uint8)
        k = arg("--close", 5, int)
        ink = cv2.morphologyEx(ink, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
        free = np.zeros((H + 2, W + 2), np.uint8)
        free[1:-1, 1:-1] = ink
        sub = np.ones((H, W), np.uint8)
        sub[ry0:ry1, rx0:rx1] = 0
        free[1:-1, 1:-1] |= sub  # outside the region = wall
        canvas = np.zeros((H, W), np.uint8)
        for x in range(rx0, rx1, 6):
            for y in (ry0, ry1 - 1):
                if not free[y + 1, x + 1] and not canvas[y, x]:
                    cv2.floodFill(canvas, free, (x, y), 255)
        for y in range(ry0, ry1, 6):
            for x in (rx0, rx1 - 1):
                if not free[y + 1, x + 1] and not canvas[y, x]:
                    cv2.floodFill(canvas, free, (x, y), 255)
        for sd in args_of("--seed"):  # backdrop enclosed by the jet and the ground line (under the belly, between the gear legs)
            x, y = to_img(box(sd))
            if not free[y + 1, x + 1] and not canvas[y, x]:
                cv2.floodFill(canvas, free, (x, y), 255)
        m[ry0:ry1, rx0:rx1] = 255 - canvas[ry0:ry1, rx0:rx1]
    keep = np.zeros_like(m)
    keep[ry0:ry1, rx0:rx1] = m[ry0:ry1, rx0:rx1]
    m = keep
    if mode != "ink":
        k = arg("--close", 5, int)
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])) if n > 1 else 0
    m = np.where(lab == big, 255, 0).astype(np.uint8)
    gr = arg("--grow", 1, int)
    if gr > 0:
        m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * gr + 1, 2 * gr + 1)))
    eps = arg("--eps", 1.2, float)
    cs, hier = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    outer, holes = None, []
    hole_min = arg("--hole", 350, float)
    for i, c in enumerate(cs):
        a = cv2.contourArea(c)
        if hier[0][i][3] < 0:
            if outer is None or a > cv2.contourArea(outer):
                outer = c
        elif a >= hole_min:
            holes.append(c)
    simp = lambda c: [to_stage(p[0]) for p in cv2.approxPolyDP(c, eps, True)]
    poly = simp(outer)
    xs, ys = np.where(m.any(axis=0))[0], np.where(m.any(axis=1))[0]
    x0, x1, yb = int(xs[0]), int(xs[-1]), int(ys[-1])
    col_mid = lambda x: float(np.mean(np.where(m[:, x] > 0)[0]))
    # which end is the nose: the tail carries the fin — the end whose top is higher
    top_l, top_r = int(np.where(m[:, x0:x0 + (x1 - x0) // 6].any(axis=1))[0][0]), int(np.where(m[:, x1 - (x1 - x0) // 6:x1].any(axis=1))[0][0])
    nose_left = top_l > top_r
    nose = to_stage((x0 if nose_left else x1, col_mid(x0 + 2 if nose_left else x1 - 2)))
    tail = to_stage((x1 if nose_left else x0, col_mid(x1 - 2 if nose_left else x0 + 2)))
    out = {"plate": arg("--plate-id") or plate_p.replace("\\", "/").split("/")[-1].rsplit(".", 1)[0], "poly": poly, "hide": [simp(h) for h in holes], "nose": nose, "tail": tail, "ground": to_stage((0, yb))[1]}

    def piece(bx):
        (a0, b0), (a1, b1) = to_img(bx[:2]), to_img(bx[2:])
        sub = np.zeros_like(m)
        sub[b0:b1, a0:a1] = m[b0:b1, a0:a1]
        c2, _ = cv2.findContours(sub, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        return simp(max(c2, key=cv2.contourArea)) if c2 else None

    ng = arg("--nose-gear")
    if ng:
        p = piece(box(ng))
        if p:
            out["nose_gear"] = p
    pods, layers = {}, []
    for s in args_of("--pod"):
        name, b = s.split(":")
        bx = box(b)
        p = piece(bx)
        if not p:
            continue
        layers.append({"poly": p, "lat": 26 if name.endswith("out") else 14, "pod": name})
        cy = (bx[1] + bx[3]) / 2
        lip, exh = ([bx[0], cy], [bx[2], cy]) if nose_left else ([bx[2], cy], [bx[0], cy])
        pods[name] = {"lip": lip, "exhaust": exh}
    if layers:
        out["layers"], out["pods"] = layers, pods
    rows = {}
    for s in args_of("--row"):
        name, b, nn = s.split(":")
        bx = box(b)
        cy = (bx[1] + bx[3]) / 2
        xs = None
        if nn == "auto":  # find every painted window in the box (dark outlines, closed): one x each — door gaps keep their place
            (a0, b0), (a1, b1) = to_img(bx[:2]), to_img(bx[2:])
            g2 = cv2.cvtColor(img[b0:b1, a0:a1], cv2.COLOR_BGR2GRAY)
            bw = cv2.morphologyEx((g2 < arg("--win-thresh", 140, int)).astype(np.uint8) * 255, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
            cw, _ = cv2.findContours(bw, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            bb = sorted(cv2.boundingRect(c) for c in cw if cv2.boundingRect(c)[3] >= (b1 - b0) * 0.35)
            xs = [round(-7.5 + (a0 + b[0] + b[2] / 2) * sx, 1) for b in bb]
            n_w = len(xs)
            w = float(np.median([b[2] for b in bb])) * sx * 0.8 if bb else 6
        else:
            n_w = int(nn)
            w = (bx[2] - bx[0]) / max(1, n_w) * 0.62
        a, z = [bx[0] + w / 2, cy], [bx[2] - w / 2, cy]
        if xs:
            a, z = [xs[0], cy], [xs[-1], cy]
        rows[name] = {"from": a if nose_left else z, "to": z if nose_left else a, "n": n_w, "w": round(w, 1), "h": round(abs(bx[3] - bx[1]), 1)}
        if xs:
            rows[name]["xs"] = xs if nose_left else xs[::-1]
    if rows:
        out["rows"] = rows
    if arg("--painted"):
        out["painted"] = arg("--painted")
    json.dump(out, open(out_p, "w"), separators=(",", ":"))
    pv = arg("--preview")
    if pv:
        vis = img.copy()
        vis[m == 0] = (vis[m == 0] * 0.35).astype(np.uint8)
        cv2.drawContours(vis, [outer], -1, (0, 0, 255), 1)
        cv2.drawContours(vis, holes, -1, (0, 255, 255), 1)
        for key, colr in (("nose_gear", (0, 255, 0)),):
            if key in out:
                cv2.polylines(vis, [np.array([to_img(p) for p in out[key]], np.int32)], True, colr, 2)
        for Ly in out.get("layers", []):
            cv2.polylines(vis, [np.array([to_img(p) for p in Ly["poly"]], np.int32)], True, (255, 0, 255), 2)
        for r in rows.values():
            cv2.line(vis, to_img(r["from"]), to_img(r["to"]), (255, 255, 0), 1)
        for p in (nose, tail):
            cv2.circle(vis, to_img(p), 6, (255, 0, 0), 2)
        cv2.line(vis, (0, yb), (W, yb), (255, 128, 0), 1)
        cv2.imwrite(pv, vis)
    print(f"jet_cutout: {len(poly)} points, {len(holes)} holes, length {abs(nose[0] - tail[0]):.0f} px ({abs(nose[0] - tail[0]) / 73:.2f} px/m), nose {'LEFT' if nose_left else 'RIGHT'}, ground y {out['ground']}")


main()
