"""Rubber stamp PNG: bold condensed lettering in a double border, red ink with a worn, uneven print
(speckled gaps, heavier/lighter areas, slightly rough edges), transparent background.

    python pipeline/stamp_prep.py <out.png> --text "FILE CLOSED" [--seed 7]
"""
import argparse, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--text", default="FILE CLOSED")
    ap.add_argument("--font", default=r"C:\Windows\Fonts\impact.ttf")
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--rgb", default="168,16,30")
    a = ap.parse_args()
    rnd = random.Random(a.seed)

    font = ImageFont.truetype(a.font, 230)
    pad, b1, b2 = 70, 22, 8
    tw, th = font.getbbox(a.text)[2:]
    W, H = tw + 2 * pad + 60, th + 2 * pad + 40
    ink = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(ink)
    d.rounded_rectangle([b1, b1, W - b1, H - b1], radius=26, outline=255, width=b1)
    d.rounded_rectangle([b1 + 34, b1 + 34, W - b1 - 34, H - b1 - 34], radius=16, outline=255, width=b2)
    d.text(((W - tw) // 2, (H - th) // 2 - 18), a.text, font=font, fill=255)

    # worn rubber: cloudy pressure (low-res noise blown up), many small ink gaps, eaten edges, drag streaks
    def cloud(cells, blur):
        small = Image.effect_noise((max(2, W // cells), max(2, H // cells)), 80)
        return small.resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(blur))
    pressure = cloud(60, 6).point(lambda v: max(130, min(255, 90 + v)))
    gaps = Image.new("L", (W, H), 255)
    gd = ImageDraw.Draw(gaps)
    for _ in range(int(W * H / 900)):
        x, y, r = rnd.randint(0, W), rnd.randint(0, H), rnd.choice([1, 1, 2, 2, 3, 4, 6])
        gd.ellipse([x - r, y - r, x + r, y + r], fill=rnd.randint(40, 150))
    eaten = cloud(18, 2).point(lambda v: 90 if v > 198 else (190 if v > 178 else 255))  # patches where the rubber did not touch
    streak = Image.new("L", (W, H), 255)
    sd = ImageDraw.Draw(streak)
    for _ in range(30):
        y = rnd.randint(0, H)
        sd.line([(rnd.randint(-50, W // 2), y), (rnd.randint(W // 2, W + 50), y + rnd.randint(-20, 20))], fill=rnd.randint(90, 180), width=rnd.randint(1, 5))
    a_ch = ink
    for m in (pressure, gaps, eaten, streak):
        a_ch = ImageChops.multiply(a_ch, m)
    a_ch = a_ch.filter(ImageFilter.GaussianBlur(0.7)).point(lambda v: 0 if v < 35 else min(255, int(v * 1.25)))

    out = Image.new("RGBA", (W, H), tuple(int(v) for v in a.rgb.split(",")) + (0,))
    out.putalpha(a_ch)
    out.save(a.out)


if __name__ == "__main__":
    main()
