"""16:9 banner 'ZOMBIE OUTBREAK' / 'UNLIMITED MISSION' (owner 2026-11-10) on the TV-show key art backgrounds.

    python pipeline/outbreak_brand.py [--only A,C]

Reuses channel/branding/tvshow/art/<key>.jpg (no new AI art) and the calm band each art kept free (`title_at`).
Line 1 = big red shaky blood lettering with drips, line 2 = bone-white subtitle between red rules.
Writes channel/branding/outbreak/out/outbreak_<key>.jpg (3840x2160), _1280.jpg (< 2 MB) and outbreak_preview.jpg.
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import channel_brand as cb
import tvshow_brand as tb

W, H, S = tb.W, tb.H, tb.S
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TV = os.path.join(ROOT, "channel", "branding", "tvshow")
OUT = os.path.join(ROOT, "channel", "branding", "outbreak", "out")
LINE1, LINE2 = "ZOMBIE OUTBREAK", "UNLIMITED MISSION"


def letter(art, out, at, seed, scale=1.0):
    cb.BW, cb.BH = W, H
    im = cb.cover(Image.open(art).convert("RGB"), W, H).convert("RGBA")
    im = tb.shade_band(im, at)
    cx = W // 2
    f1 = ImageFont.truetype(cb.IMPACT, int(300 * S))
    while f1.getbbox(LINE1)[2] + 14 * S * len(LINE1) > W * 0.60 * scale:
        f1 = ImageFont.truetype(cb.IMPACT, f1.size - 6)
    k = f1.size / 300
    m1 = cb.shaky_mask((W, H), LINE1, f1, cx, 1200, seed + 5, rot=4.0, dy=int(9 * S), gap=int(12 * S))
    m1 = cb.distress(cb.drips(m1, seed + 1, n=13, max_len=int(95 * k)), seed + 2, 0.16)
    b1 = m1.getbbox()
    sub = int(118 * k)
    gap = int(30 * k)
    block = (b1[3] - b1[1]) + gap + sub
    y0 = int(H * 0.06) if at == "top" else int(H * 0.95) - block
    m1 = ImageChops.offset(m1, 0, y0 - b1[1])
    tag, rule = tb.tagline_mask(LINE2, y0 + (b1[3] - b1[1]) + gap + sub // 2, sub)
    # ghost echo of the red line
    ghost = m1.transform(m1.size, Image.AFFINE, (1, 0, -16 * S, 0, 1, 7 * S)).filter(ImageFilter.GaussianBlur(3 * S))
    gl = Image.new("RGBA", (W, H), (150, 210, 200, 0))
    gl.putalpha(ghost.point(lambda v: int(v * 0.22)))
    im = Image.alpha_composite(im, gl)
    im = cb.paint(im, m1, cb.BLOOD, (70, 0, 4), (255, 30, 20), int(13 * S) | 1)
    im = Image.alpha_composite(im, cb.glow(rule, (255, 30, 20), int(10 * S), 1.6))
    red = Image.new("RGBA", (W, H), (210, 30, 26, 0))
    red.putalpha(rule)
    im = Image.alpha_composite(im, red)
    im = cb.paint(im, tag, cb.BONE, (120, 112, 98), None, int(9 * S) | 1)
    im = im.convert("RGB")
    im.save(out, quality=93)
    small = out.replace(".jpg", "_1280.jpg")
    q = 92
    im.resize((1280, 720), Image.LANCZOS).save(small, quality=q)
    while os.path.getsize(small) > 1_900_000 and q > 60:
        q -= 6
        im.resize((1280, 720), Image.LANCZOS).save(small, quality=q)
    return out


def main():
    only = None
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
    brand = json.load(open(os.path.join(TV, "tvshow.json"), encoding="utf-8"))
    os.makedirs(OUT, exist_ok=True)
    done = []
    for i, j in enumerate(brand["art"]):
        src = os.path.join(TV, "art", j["key"] + ".jpg")
        if (only and j["key"] not in only) or not os.path.exists(src):
            continue
        done.append((j, letter(src, os.path.join(OUT, f"outbreak_{j['key']}.jpg"), j.get("title_at", "top"), 51 + i, j.get("title_scale", 1.0))))
    cols = 2
    rows = (len(done) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * 1300 + 20, rows * 770 + 20), (22, 22, 24))
    lab = ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", 30)
    for n, (j, p) in enumerate(done):
        x, y = 20 + (n % cols) * 1300, 20 + (n // cols) * 770
        sheet.paste(Image.open(p).convert("RGB").resize((1280, 720), Image.LANCZOS), (x, y))
        ImageDraw.Draw(sheet).text((x, y + 726), f"{j['key']} · {j['name']}", font=lab, fill=(230, 230, 230))
    sheet.save(os.path.join(OUT, "outbreak_preview.jpg"), quality=88)
    print(f"[outbreak] {len(done)} banner(s) -> {OUT}")


if __name__ == "__main__":
    main()
