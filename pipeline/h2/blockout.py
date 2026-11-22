"""Layout block-out renderer (2026-11-18, H2-E035 layout rebuild).

Draws a flat-shaded perspective BLOCK-OUT of a set from a floor plan, for one fixed camera, so the plate painter gets the exact
geography as a composition reference (plates.json `blockout`: role "layout" in pipeline/lib/prompt.mjs). Z-buffered (numpy).

  python pipeline/h2/blockout.py <scene.json> <camera id> <out.png> [--w 2048 --h 1152]

scene.json = {
  "plan": { "origin": [px, py], "m_per_px": 0.046 },        # plan pixel -> metres (x east, y north; plan y grows south)
  "background": "#rrggbb",
  "cameras": { "<id>": { "pos": [px, py, z_m], "yaw": deg (0 = north, 90 = east, 180 = south), "pitch": deg (neg = down),
                          "hfov": deg, "sets": ["hall", ...] } },
  "sets": { "<set>": [ primitive, ... ] }
}
primitives (plan px for x/y, metres for z; "color": "#rrggbb"):
  { "box": [x0, y0, x1, y1, z0, z1] , "inside": false }          axis-aligned box (inside = a room seen from inside)
  { "cyl": [cx, cy, r_px, z0, z1], "n": 20, "inside": false }   vertical prism (round tables, a round glass wall)
  { "disc": [cx, cy, r_px, z], "n": 48 }                         horizontal disc (floor, ceiling)
  { "poly": [[x, y, z], ...] }                                   any flat polygon (plan px + z m): doors, screens, tilted slabs
  { "line": [[x, y, z], [x, y, z]], "width_m": 0.08 }            a thin bar facing the camera (straps, rails, rungs)
  "bias": metres pulled toward the camera when depth-testing (doors / signs painted on a wall: 0.05)
"""
import json, math, sys
import numpy as np
from PIL import Image, ImageDraw

def hexrgb(h):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def shade(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c)

def main():
    a = sys.argv[1:]
    scene = json.load(open(a[0], encoding="utf-8")); cam_id = a[1]; out = a[2]
    W = int(a[a.index("--w") + 1]) if "--w" in a else 2048
    H = int(a[a.index("--h") + 1]) if "--h" in a else 1152
    P = scene["plan"]; ox, oy = P["origin"]; mpp = P["m_per_px"]
    to_m = lambda x, y: ((x - ox) * mpp, (oy - y) * mpp)
    cam = scene["cameras"][cam_id]
    cx, cy = to_m(cam["pos"][0], cam["pos"][1]); cz = cam["pos"][2]
    yaw = math.radians(cam["yaw"]); pitch = math.radians(cam.get("pitch", 0))
    fwd = (math.sin(yaw) * math.cos(pitch), math.cos(yaw) * math.cos(pitch), math.sin(pitch))
    right = (math.cos(yaw), -math.sin(yaw), 0.0)
    up = (right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0])
    f = (W / 2) / math.tan(math.radians(cam.get("hfov", 75)) / 2)
    dot = lambda u, v: u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
    NEAR = 0.1

    def cs(p):
        d = (p[0] - cx, p[1] - cy, p[2] - cz)
        return np.array([dot(d, right), dot(d, up), dot(d, fwd)])

    def clip(poly):
        o = []
        for i in range(len(poly)):
            A, B = poly[i], poly[(i + 1) % len(poly)]
            ina, inb = A[2] >= NEAR, B[2] >= NEAR
            if ina: o.append(A)
            if ina != inb:
                t = (NEAR - A[2]) / (B[2] - A[2]); o.append(A + (B - A) * t)
        return o

    proj = lambda q: (W / 2 + f * q[0] / q[2], H / 2 - f * q[1] / q[2])
    img = np.zeros((H, W, 3), np.uint8); img[:] = hexrgb(scene.get("background", "#3a4250"))
    zb = np.full((H, W), np.inf, np.float32)
    uu, vv = np.meshgrid(np.arange(W, dtype=np.float32) + 0.5, np.arange(H, dtype=np.float32) + 0.5)
    rx, ry = (uu - W / 2) / f, (H / 2 - vv) / f
    count = [0]

    def raster(q, color, bias=0.0, outline=True):
        q = clip(q)
        if len(q) < 3: return
        # plane through the polygon (camera space): n . p = d
        n = np.cross(q[1] - q[0], q[2] - q[0])
        if np.linalg.norm(n) < 1e-9:
            for i in range(2, len(q)):
                n = np.cross(q[1] - q[0], q[i] - q[0])
                if np.linalg.norm(n) > 1e-9: break
        d = float(np.dot(n, q[0]))
        pts = [proj(p) for p in q]
        x0 = max(0, int(min(p[0] for p in pts))); x1 = min(W, int(max(p[0] for p in pts)) + 2)
        y0 = max(0, int(min(p[1] for p in pts))); y1 = min(H, int(max(p[1] for p in pts)) + 2)
        if x0 >= x1 or y0 >= y1: return
        m = Image.new("L", (x1 - x0, y1 - y0), 0)
        ImageDraw.Draw(m).polygon([(p[0] - x0, p[1] - y0) for p in pts], fill=255, outline=255 if outline else 0)
        mk = np.asarray(m) > 0
        den = n[0] * rx[y0:y1, x0:x1] + n[1] * ry[y0:y1, x0:x1] + n[2]
        with np.errstate(divide="ignore", invalid="ignore"):
            z = np.where(np.abs(den) > 1e-9, d / den, np.inf).astype(np.float32) - bias
        z[~np.isfinite(z)] = np.inf
        sub = zb[y0:y1, x0:x1]
        win = mk & (z < sub) & (z > 0)
        sub[win] = z[win]
        img[y0:y1, x0:x1][win] = color
        if outline:
            edge = shade(color, 0.55)
            e = Image.new("L", (x1 - x0, y1 - y0), 0)
            ImageDraw.Draw(e).line([(p[0] - x0, p[1] - y0) for p in pts + [pts[0]]], fill=255, width=2)
            em = (np.asarray(e) > 0) & (np.abs(z - sub) < 0.05 + bias)
            img[y0:y1, x0:x1][em] = edge
        count[0] += 1

    def face(pts_m, col, cull=None, k=1.0, bias=0.0):
        if cull is not None:
            c = [sum(p[i] for p in pts_m) / len(pts_m) for i in range(3)]
            if dot(cull, (cx - c[0], cy - c[1], cz - c[2])) <= 0: return
        raster([cs(p) for p in pts_m], shade(col, k), bias)

    for s in cam.get("sets", list(scene["sets"].keys())):
        for pr in scene["sets"][s]:
            col = hexrgb(pr.get("color", "#888888")); sg = -1 if pr.get("inside") else 1; bias = pr.get("bias", 0.0)
            if "box" in pr:
                x0, y0, x1, y1, z0, z1 = pr["box"]
                X0, Y1 = to_m(x0, y0); X1, Y0 = to_m(x1, y1)
                fs = [
                    ([(X0, Y0, z1), (X1, Y0, z1), (X1, Y1, z1), (X0, Y1, z1)], (0, 0, 1), 1.08),
                    ([(X0, Y0, z0), (X0, Y1, z0), (X1, Y1, z0), (X1, Y0, z0)], (0, 0, -1), 0.7),
                    ([(X0, Y0, z0), (X1, Y0, z0), (X1, Y0, z1), (X0, Y0, z1)], (0, -1, 0), 0.95),
                    ([(X0, Y1, z0), (X0, Y1, z1), (X1, Y1, z1), (X1, Y1, z0)], (0, 1, 0), 0.82),
                    ([(X0, Y0, z0), (X0, Y0, z1), (X0, Y1, z1), (X0, Y1, z0)], (-1, 0, 0), 0.88),
                    ([(X1, Y0, z0), (X1, Y1, z0), (X1, Y1, z1), (X1, Y0, z1)], (1, 0, 0), 0.78),
                ]
                for pts, nrm, k in fs: face(pts, col, tuple(sg * v for v in nrm), k, bias)
            elif "cyl" in pr:
                x, y, r, z0, z1 = pr["cyl"]; X, Y = to_m(x, y); R = r * mpp; n = pr.get("n", 20)
                ring = [(X + R * math.cos(2 * math.pi * i / n), Y + R * math.sin(2 * math.pi * i / n)) for i in range(n)]
                for i in range(n):
                    (ax, ay), (bx, by) = ring[i], ring[(i + 1) % n]
                    mx, my = (ax + bx) / 2 - X, (ay + by) / 2 - Y
                    k = 0.72 + 0.32 * (0.5 + 0.5 * math.cos(math.atan2(my, mx) - 2.2))
                    face([(ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1)], col, (sg * mx, sg * my, 0), k, bias)
                if not pr.get("inside"): face([(px, py, z1) for px, py in ring], col, (0, 0, 1), 1.1, bias)
            elif "disc" in pr:
                x, y, r, z = pr["disc"]; X, Y = to_m(x, y); R = r * mpp; n = pr.get("n", 48)
                face([(X + R * math.cos(2 * math.pi * i / n), Y + R * math.sin(2 * math.pi * i / n), z) for i in range(n)], col, None, pr.get("k", 1.0), bias)
            elif "poly" in pr:
                face([(*to_m(p[0], p[1]), p[2]) for p in pr["poly"]], col, None, pr.get("k", 1.0), bias)
            elif "line" in pr:
                (x0, y0, z0), (x1, y1, z1) = pr["line"]
                A = cs((*to_m(x0, y0), z0)); B = cs((*to_m(x1, y1), z1))
                mid = (A + B) / 2; dv = B - A
                side = np.cross(dv, mid); nn = np.linalg.norm(side)
                if nn < 1e-9: continue
                side = side / nn * pr.get("width_m", 0.08) / 2
                raster([A + side, B + side, B - side, A - side], col, bias + 0.02, outline=False)
    Image.fromarray(img).save(out)
    print(out, f"{count[0]} faces")

if __name__ == "__main__":
    main()
