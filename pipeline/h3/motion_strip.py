# Draws the pose strip for pipeline/h3/motion-strip.mjs: per moment the skeleton from the side (the figure looks to
# the right) and from the front. Right limbs dark red, left limbs blue, weapon orange, the head as its real circle.
import json, sys
from PIL import Image, ImageDraw

data = json.load(open(sys.argv[1], encoding="utf-8"))
frames = data["frames"]
n = len(frames)
CW, CH, S = 250, 300, 125.0  # cell size, pixels per metre
img = Image.new("RGB", (CW * n, CH * 2 + 26), (246, 246, 242))
d = ImageDraw.Draw(img)
d.text((6, 4), data["title"] + "   (top: from the side, it looks to the right · bottom: from the front)", fill=(40, 40, 40))
z0 = frames[0]["J"]["pelvisP"][2]
x0 = frames[0]["J"]["pelvisP"][0]
LEFT, RIGHT, MID, WPN = (40, 90, 200), (170, 40, 40), (30, 30, 30), (230, 130, 20)

def draw(row, i, f, proj, origin):
    ox = CW * i + origin
    oy = 26 + CH * row + CH - 22
    P = {k: (ox + proj(v)[0] * S, oy - proj(v)[1] * S) for k, v in f["J"].items()}
    d.line([(CW * i, oy), (CW * (i + 1), oy)], fill=(190, 190, 185), width=1)
    def seg(a, b, col, w=4):
        d.line([P[a], P[b]], fill=col, width=w)
    # far side first
    order = [("L", LEFT), ("R", RIGHT)]
    for s, col in order:
        seg("hip" + s + "P", "kn" + s + "P", col); seg("kn" + s + "P", "an" + s + "P", col); seg("an" + s + "P", "toe" + s, col, 3)
    seg("pelvisP", "chestP", MID, 5); seg("chestP", "neckP", MID, 5); seg("hipLP", "hipRP", MID, 3); seg("shLP", "shRP", MID, 3)
    r = data["headR"] * S
    hx, hy = P["headP"]
    d.ellipse([hx - r, hy - r, hx + r, hy + r], outline=MID, width=2)
    for s, col in order:
        seg("sh" + s + "P", "el" + s + "P", col); seg("el" + s + "P", "ha" + s + "P", col)
        x, y = P["ha" + s + "P"]
        d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=col)
    if "tip" in f["J"]:
        seg("haRP", "tip", WPN, 4)
    return ox, oy

for i, f in enumerate(frames):
    side = lambda v: (v[2] - z0, v[1])
    front = lambda v: (v[0] - x0, v[1])
    ox, oy = draw(0, i, f, side, 70)
    if data.get("target"):
        tz, ty = data["target"]
        d.ellipse([ox + (tz - z0) * S - 5, oy - ty * S - 5, ox + (tz - z0) * S + 5, oy - ty * S + 5], outline=(0, 150, 60), width=2)
    draw(1, i, f, front, CW // 2)
    label = "%.2fs %s" % (f["t"], f["mark"])
    d.text((CW * i + 6, 26 + 4), label, fill=(200, 0, 0) if f["mark"] else (60, 60, 60))
    d.text((CW * i + 6, 26 + 16), f["clip"] + "  feet " + "".join("LR"[k] if v else "-" for k, v in enumerate(f["feet"])), fill=(110, 110, 110))
    d.line([(CW * i, 26), (CW * i, CH * 2 + 26)], fill=(215, 215, 210), width=1)
img.save(sys.argv[2])
