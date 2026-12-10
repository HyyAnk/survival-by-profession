# Draws the pair strip of pipeline/h3/motion-pair-strip.mjs: per moment all bodies, seen from the side of the FIRST body
# (it looks to the right) and from its front. First body: right limbs dark red, left blue; the others: green / grey.
import json, math, sys
from PIL import Image, ImageDraw

data = json.load(open(sys.argv[1], encoding="utf-8"))
frames = data["frames"]
n = len(frames)
CW, CH, S = 300, 330, 120.0


def projs(f):
    a = f["bodies"][0]
    yaw = a["yaw"]
    fx, fz = math.sin(yaw), math.cos(yaw)  # its front
    lx, lz = math.cos(yaw), -math.sin(yaw)  # its left
    cx = sum(b["J"]["pelvisP"][0] for b in f["bodies"]) / len(f["bodies"])
    cz = sum(b["J"]["pelvisP"][2] for b in f["bodies"]) / len(f["bodies"])
    side = lambda v: ((v[0] - cx) * fx + (v[2] - cz) * fz, v[1])
    front = lambda v: ((v[0] - cx) * lx + (v[2] - cz) * lz, v[1])  # (seen from its front: its left is on our right)
    return side, front


# the panel fits the bodies' widest spread (bodies > ~2.5 m apart no longer spill into the next frame)
reach = 0.0
for f in frames:
    for proj in projs(f):
        for b in f["bodies"]:
            for v in b["J"].values():
                reach = max(reach, abs(proj(v)[0]) + b["headR"])
        for v in f.get("prop", []):
            reach = max(reach, abs(proj(v)[0]))
CW = max(CW, int(math.ceil(reach * S * 2 + 30)))
img = Image.new("RGB", (CW * n, CH * 2 + 26), (246, 246, 242))
d = ImageDraw.Draw(img)
d.text((6, 4), data["title"] + "   (top: side of the first body, it looks right · bottom: its front)", fill=(40, 40, 40))
COLS = [((40, 90, 200), (170, 40, 40), (30, 30, 30)), ((60, 150, 90), (40, 110, 60), (70, 90, 70)), ((150, 120, 60), (120, 90, 40), (100, 90, 70))]


def draw(row, i, f, proj, origin):
    ox = CW * i + origin
    oy = 26 + CH * row + CH - 22
    d.line([(CW * i, oy), (CW * (i + 1), oy)], fill=(190, 190, 185), width=1)
    if "prop" in f:
        pts = [(ox + proj(v)[0] * S, oy - proj(v)[1] * S) for v in f["prop"]]
        for a in range(len(pts)):
            for b in range(a + 1, len(pts)):
                d.line([pts[a], pts[b]], fill=(230, 130, 20), width=1)
    for bi, b in enumerate(f["bodies"]):
        LEFT, RIGHT, MID = COLS[min(bi, len(COLS) - 1)]
        P = {k: (ox + proj(v)[0] * S, oy - proj(v)[1] * S) for k, v in b["J"].items()}
        def seg(a, c, col, w=4):
            d.line([P[a], P[c]], fill=col, width=w)
        for s, col in (("L", LEFT), ("R", RIGHT)):
            seg("hip" + s + "P", "kn" + s + "P", col); seg("kn" + s + "P", "an" + s + "P", col)
        seg("pelvisP", "chestP", MID, 5); seg("chestP", "neckP", MID, 5); seg("hipLP", "hipRP", MID, 3); seg("shLP", "shRP", MID, 3)
        r = b["headR"] * S
        hx, hy = P["headP"]
        d.ellipse([hx - r, hy - r, hx + r, hy + r], outline=MID, width=2)
        for s, col in (("L", LEFT), ("R", RIGHT)):
            seg("sh" + s + "P", "el" + s + "P", col); seg("el" + s + "P", "ha" + s + "P", col)
            x, y = P["ha" + s + "P"]
            d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=col)


for i, f in enumerate(frames):
    side, front = projs(f)
    draw(0, i, f, side, CW // 2)
    draw(1, i, f, front, CW // 2)
    d.text((CW * i + 6, 26 + 4), "%.2fs" % f["t"], fill=(60, 60, 60))
    d.text((CW * i + 6, 26 + 16), " / ".join(b["clip"] for b in f["bodies"])[:48], fill=(110, 110, 110))
img.save(sys.argv[2])
