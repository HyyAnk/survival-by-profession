"""Railing occluders (H2-E036, 2026-11-16): figures on an open steel stair drew IN FRONT of the painted railings. A plain fg
polygon round a railing would also hide the figure behind the painted GAPS, so this builds the railing itself — handrails,
stringers / slab edges (bands along a line), posts (thin verticals between two lines), any extra polygons — unions each
group in a 4x raster and writes it as ONE fg polygon per group (holes = the gaps, joined by zero-width bridges: the engine's
clip polygon fills by the nonzero rule, so the gaps stay open). One fg entry per group keeps the image count low.

  python pipeline/h2/rail-fg.py <ep dir> <geometry.json> --plates a,b,c [--check out.png --crop x0,y0,x1,y1]

geometry.json (stage px 1920x1080; measure on the plate: pipeline/h2/plate_zoom.py, or LSD lines):
  { "<fg id>": { "z": <feet y: a figure whose feet are above it is behind>, "alpha"?: 1,
      "bands": [{ "line": [[xa, ya], [xb, yb]], "t": <px down from the line>, "x0"?, "x1"? }],
      "posts": [{ "xs": [x, ...], "w": 4, "top": <y | line>, "bot": <y | line> }],
      "polys": [[[x, y], ...]] } }
Each plate in --plates gets the groups merged into h2/fg/<plate>.json (same ids replaced, other entries kept). Pixel-locked
twins (same camera, other light) share one geometry. --check draws the result over the first plate (red) for a look."""
import argparse, json, os
import numpy as np, cv2

ap = argparse.ArgumentParser()
ap.add_argument("ep"); ap.add_argument("geo")
ap.add_argument("--plates", required=True)
ap.add_argument("--check"); ap.add_argument("--crop")
a = ap.parse_args()
K = 4  # raster scale


def yat(line, x):
    (xa, ya), (xb, yb) = line
    return ya + (yb - ya) * (x - xa) / (xb - xa)


def yof(v, x):
    return yat(v, x) if isinstance(v, list) else float(v)


def pieces(g):
    out = []
    for b in g.get("bands", []):
        (xa, _), (xb, _) = b["line"]; x0 = b.get("x0", xa); x1 = b.get("x1", xb); t = b["t"]
        out.append([[x0, yat(b["line"], x0)], [x1, yat(b["line"], x1)], [x1, yat(b["line"], x1) + t], [x0, yat(b["line"], x0) + t]])
    for P in g.get("posts", []):
        w = P.get("w", 4) / 2
        for x in P["xs"]:
            out.append([[x - w, yof(P["top"], x - w)], [x + w, yof(P["top"], x + w)], [x + w, yof(P["bot"], x + w)], [x - w, yof(P["bot"], x - w)]])
    out += g.get("polys", [])
    return out


def area(r):
    x, y = r[:, 0], r[:, 1]
    return 0.5 * float(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1)))


def keyhole(polys):
    m = np.zeros((1080 * K, 1920 * K), np.uint8)
    for p in polys:
        cv2.fillPoly(m, [np.round(np.array(p, np.float64) * K).astype(np.int32)], 255, lineType=cv2.LINE_8)
    cs, hier = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    if not cs: return None, m
    rings = []
    for i, c in enumerate(cs):
        c = cv2.approxPolyDP(c, 1.0, True)[:, 0].astype(np.float64) / K
        if len(c) < 3: continue
        hole = hier[0][i][3] >= 0
        s = area(c)
        if (s > 0) == hole: c = c[::-1]  # outers one way, holes the other (nonzero fill leaves the holes open)
        rings.append((hole, c))
    rings.sort(key=lambda r: r[0])  # an outer first
    O = rings[0][1]; pts = [*O.tolist(), O[0].tolist()]
    for _, r in rings[1:]:
        pts += [*r.tolist(), r[0].tolist(), O[0].tolist()]
    return [[round(x, 2), round(y, 2)] for x, y in pts], m


G = json.load(open(a.geo, encoding="utf8"))
entries, masks = [], []
for gid, g in G.items():
    if gid.startswith("_"): continue
    poly, m = keyhole(pieces(g))
    if not poly: continue
    e = {"id": gid, "poly": poly, "z": g["z"]}
    if g.get("alpha") is not None: e["alpha"] = g["alpha"]
    entries.append(e); masks.append(m)
    print(f"{gid}: z {g['z']}, {len(poly)} points")
for plate in a.plates.split(","):
    fp = os.path.join(a.ep, "h2", "fg", f"{plate}.json")
    j = json.load(open(fp, encoding="utf8")) if os.path.exists(fp) else {"fg": []}
    lst = j if isinstance(j, list) else j.setdefault("fg", [])
    ids = {e["id"] for e in entries}
    keep = [f for f in lst if f.get("id") not in ids]
    if isinstance(j, list): j = keep + entries
    else: j["fg"] = keep + entries
    json.dump(j, open(fp, "w", encoding="utf8"), indent=1)
    print("fg ->", fp)
if a.check:
    plate = a.plates.split(",")[0]
    im = cv2.resize(cv2.imread(os.path.join(a.ep, "h2", "plates", f"{plate}.jpg")), (1920, 1080), interpolation=cv2.INTER_AREA)
    ov = im.copy()
    for e in entries:  # draw the written polygons themselves (nonzero fill, as the engine clips)
        mm = np.zeros((1080 * K, 1920 * K), np.uint8)
        P = np.round(np.array(e["poly"]) * K).astype(np.int32)
        cv2.fillPoly(mm, [P], 255)  # OpenCV fills even-odd; holes stay open either way for these rings
        mm = cv2.resize(mm, (1920, 1080), interpolation=cv2.INTER_AREA)
        ov[mm > 127] = (0, 0, 255)
    out = cv2.addWeighted(ov, 0.5, im, 0.5, 0)
    if a.crop:
        x0, y0, x1, y1 = map(int, a.crop.split(","))
        out = cv2.resize(out[y0:y1, x0:x1], None, fx=3, fy=3, interpolation=cv2.INTER_NEAREST)
    cv2.imwrite(a.check, out)
    print("check ->", a.check)
