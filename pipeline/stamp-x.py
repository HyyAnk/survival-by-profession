# H2-E033 engine pass R (2026-11-11) — the sequel opening's X: two rubber-stamp BARS that cross the previous episode's FILE CLOSED stamp,
# in the same worn ink as channel/style/ending/<W##>/stamp.png (solid ink 150,14,22 multiplied into the paper; texture = alpha: ragged
# edges, a darker rim, pale mottled blobs, white specks, scratch lines along the bar, one end lighter, a few ink specks thrown off).
# Owner-approved look (storyboard 2026-11-11, scratchpad make_xstamp.py); never drawn marker strokes, never a "REOPENED" stamp.
#
#   python pipeline/stamp-x.py --world W01 [--check <last frame png/jpg> --out <check.jpg> --cam 1.045]
#
# Writes channel/style/ending/<W##>/stamp_x1.png (top-left -> bottom-right) and stamp_x2.png (top-right -> bottom-left) in the case
# file's own coordinates (the closed file box of pipeline/lib/overlays.mjs fileClosedCard: 980 x 735, drawn at 2x = 1960 x 1470), so
# the card lays each one over the whole cover (mix-blend multiply) and it flips with the cover. Positions = the approved storyboard
# frame (bars (512,316)->(1092,576) and (1096,304)->(520,584), 40 px thick, on the 1600 x 900 frame of H2-E032's last card frame)
# mapped back through the card's camera (scale ~1.048 about the centre) and the file's -2 deg turn about its left-middle.
# --check composites the bars onto a frame of the closed card (e.g. the previous episode's last frame) for a look.
import sys, math, random, argparse, os
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FW, FH, FX, FY = 980, 735, 470, 175            # fileClosedCard: the file box on the 1920 x 1080 frame
K = 2                                          # drawn at 2x
INK = (150, 14, 22)
F_ROT = -2.0                                   # the closed file's turn (deg), about its left-middle
CAM_SB = 1.048                                 # the card camera's scale at the storyboard frame (end - 3 s of a 9.5 s card)


def to_file(px, py, cam=CAM_SB):
    """1920-frame point -> file-local point (undo the camera scale about the centre, then the file turn)."""
    x = 960 + (px - 960) / cam
    y = 540 + (py - 540) / cam
    ox, oy = FX, FY + FH / 2
    a = math.radians(-F_ROT)
    dx, dy = x - ox, y - oy
    return ox + dx * math.cos(a) - dy * math.sin(a) - FX, oy + dx * math.sin(a) + dy * math.cos(a) - FY


def to_frame(lx, ly, cam):
    """file-local point -> 1920-frame point (the inverse of to_file)."""
    ox, oy = FX, FY + FH / 2
    a = math.radians(F_ROT)
    dx, dy = lx + FX - ox, ly + FY - oy
    x, y = ox + dx * math.cos(a) - dy * math.sin(a), oy + dx * math.sin(a) + dy * math.cos(a)
    return 960 + (x - 960) * cam, 540 + (y - 540) * cam


SB = 1920 / 1600                               # storyboard 1600-frame -> 1920-frame
BARS = [((512, 316), (1092, 576), 11), ((1096, 304), (520, 584), 29)]
THICK = 40 * SB / CAM_SB                       # file-local px


def noise(w, h, scale, seed):
    random.seed(seed)
    small = Image.new("L", (max(2, int(w // scale)), max(2, int(h // scale))))
    small.putdata([random.randint(0, 255) for _ in range(small.width * small.height)])
    return small.resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(scale / 3))


def odd(v):
    v = max(3, int(round(v)))
    return v if v % 2 else v + 1


def bar(W, H, p0, p1, thick, seed, f):
    """One worn rubber-stamp bar on a W x H transparent layer (port of the approved make_xstamp.py; f = texture scale)."""
    L = int(math.dist(p0, p1)) + int(40 * f)
    pad = int(20 * f)
    bw, bh = L, int(thick + 2 * pad)
    m = Image.new("L", (bw, bh), 0)
    ImageDraw.Draw(m).rounded_rectangle([pad, pad, bw - pad, bh - pad], radius=int(10 * f), fill=255)
    edge = noise(bw, bh, 6 * f, seed).point(lambda v: 255 if v > 70 else 0)
    er = m.filter(ImageFilter.MinFilter(odd(7 * f)))
    m = ImageChops.lighter(er, ImageChops.multiply(m, edge))
    blobs = noise(bw, bh, 20 * f, seed + 1).point(lambda v: 45 if v > 160 else 255).filter(ImageFilter.GaussianBlur(2 * f))
    a = ImageChops.multiply(m, blobs)
    rim = ImageChops.subtract(m, m.filter(ImageFilter.MinFilter(odd(9 * f))))
    a = ImageChops.lighter(a, rim.point(lambda v: v * 92 // 100))
    grad = Image.linear_gradient("L").rotate(90, expand=True).resize((bw, bh)).point(lambda v: 205 + v * 50 // 255)
    a = ImageChops.multiply(a, grad)
    random.seed(seed + 2)
    d = ImageDraw.Draw(a)
    for _ in range(int(L / f * 0.18)):
        x, y, r = random.uniform(pad, bw - pad), random.uniform(pad, bh - pad), random.uniform(1.2, 4.2) * f
        d.ellipse([x - r, y - r, x + r, y + r], fill=random.randint(10, 90))
    for _ in range(9):
        y = random.uniform(pad + 4 * f, bh - pad - 4 * f)
        x0 = random.uniform(pad, bw * 0.5)
        x1 = x0 + random.uniform(bw * 0.15, bw * 0.5)
        d.line([x0, y, x1, y + random.uniform(-1.5, 1.5) * f], fill=random.randint(90, 150), width=max(2, int(round(2 * f))))
    a = a.filter(ImageFilter.GaussianBlur(0.7 * f)).point(lambda v: v * 88 // 100)
    img = Image.new("RGBA", (bw, bh), INK + (0,))
    img.putalpha(a)
    ang = -math.degrees(math.atan2(p1[1] - p0[1], p1[0] - p0[0]))
    img = img.rotate(ang, resample=Image.BICUBIC, expand=True)
    layer = Image.new("RGBA", (W, H), INK + (0,))
    cx, cy = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
    layer.alpha_composite(img, (int(cx - img.width / 2), int(cy - img.height / 2)))
    random.seed(seed + 3)
    d2 = ImageDraw.Draw(layer)
    Lr = math.dist(p0, p1)
    for _ in range(14):
        t = random.random()
        off = random.uniform(-1, 1) * thick * 1.6
        nx, ny = -(p1[1] - p0[1]) / Lr, (p1[0] - p0[0]) / Lr
        x = p0[0] + (p1[0] - p0[0]) * t + nx * off
        y = p0[1] + (p1[1] - p0[1]) * t + ny * off
        r = random.uniform(1, 3.2) * f
        d2.ellipse([x - r, y - r, x + r, y + r], fill=INK + (random.randint(120, 220),))
    return layer


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--world", default="W01")
    ap.add_argument("--check", help="a frame of the closed card (1920 x 1080) to composite the bars onto")
    ap.add_argument("--out", help="where the check composite goes")
    ap.add_argument("--cam", type=float, default=1.045, help="the card camera's scale in the --check frame")
    a = ap.parse_args()
    out_dir = os.path.join(ROOT, "channel", "style", "ending", a.world.upper())
    os.makedirs(out_dir, exist_ok=True)
    W, H = FW * K, FH * K
    f = THICK * K / 40.0                        # the approved texture was tuned for a 40 px bar
    layers = []
    for i, (p0, p1, seed) in enumerate(BARS, 1):
        q0 = [v * K for v in to_file(p0[0] * SB, p0[1] * SB)]
        q1 = [v * K for v in to_file(p1[0] * SB, p1[1] * SB)]
        lay = bar(W, H, q0, q1, THICK * K, seed, f)
        lay.save(os.path.join(out_dir, f"stamp_x{i}.png"))
        layers.append(lay)
        print(f"stamp_x{i}.png  file-local {q0[0] / K:.1f},{q0[1] / K:.1f} -> {q1[0] / K:.1f},{q1[1] / K:.1f}  thick {THICK:.1f}")
    if a.check:
        base = Image.open(a.check).convert("RGB").resize((1920, 1080))
        for lay in layers:
            # the file-local layer -> frame: scale 1/K, turn F_ROT about the file's left-middle, camera scale about the centre
            small = lay.resize((FW, FH), Image.LANCZOS)
            canvas = Image.new("RGBA", (1920, 1080), INK + (0,))
            canvas.alpha_composite(small, (FX, FY))
            canvas = canvas.rotate(-F_ROT, resample=Image.BICUBIC, center=(FX, FY + FH / 2))
            cw, ch = int(1920 * a.cam), int(1080 * a.cam)
            canvas = canvas.resize((cw, ch), Image.LANCZOS).crop(((cw - 1920) // 2, (ch - 1080) // 2, (cw - 1920) // 2 + 1920, (ch - 1080) // 2 + 1080))
            al = canvas.split()[3]
            mul = ImageChops.multiply(base, Image.new("RGB", (1920, 1080), INK))
            base = Image.composite(mul, base, al)
        o = a.out or os.path.join(out_dir, "stamp_x_check.jpg")
        base.save(o, quality=90)
        print("check ->", o)


if __name__ == "__main__":
    main()
