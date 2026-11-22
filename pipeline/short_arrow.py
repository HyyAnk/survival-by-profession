"""Art for the Shorts end card (owner 2026-10-25: "NEXT / PART N" with a moving arrow): a bold yellow arrow with a black
outline and a set of speed streaks that trail it while it slides in. shorts.mjs animates them with ffmpeg overlay.
    python pipeline/short_arrow.py <out dir>   → arrow.png, streak.png
"""
import os, sys
from PIL import Image, ImageDraw

YELLOW = (245, 197, 66, 255)
OUT = (12, 12, 12, 255)


def arrow(path, w=420, h=160, line=12):
    im = Image.new("RGBA", (w + 2 * line, h + 2 * line), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    o = line
    shaft_h, head_w = int(h * 0.42), int(w * 0.38)
    y0, y1 = o + (h - shaft_h) // 2, o + (h + shaft_h) // 2
    pts = [(o, y0), (o + w - head_w, y0), (o + w - head_w, o), (o + w, o + h // 2), (o + w - head_w, o + h), (o + w - head_w, y1), (o, y1)]
    d.polygon(pts, fill=OUT)
    # inner fill a little smaller than the outline polygon
    s = line * 0.9
    inner = [(o + s, y0 + s), (o + w - head_w + s * 0.2, y0 + s), (o + w - head_w + s * 0.2, o + s * 2.3), (o + w - s * 2.4, o + h // 2),
             (o + w - head_w + s * 0.2, o + h - s * 2.3), (o + w - head_w + s * 0.2, y1 - s), (o + s, y1 - s)]
    d.polygon(inner, fill=YELLOW)
    im.save(path)


def streak(path, w=460, h=184):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for (y, x0, t) in [(int(h * 0.22), int(w * 0.35), 7), (int(h * 0.5), 0, 9), (int(h * 0.78), int(w * 0.2), 7)]:
        # each streak fades in from its tail
        for x in range(x0, w, 4):
            a = int(230 * (x - x0) / max(1, w - x0))
            d.line([(x, y), (x + 4, y)], fill=(245, 197, 66, a), width=t)
    im.save(path)


if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    arrow(os.path.join(out, "arrow.png"))
    streak(os.path.join(out, "streak.png"))
