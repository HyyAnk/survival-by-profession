"""YouTube TV-show key art: letter the title on the art made by tvshow-art.mjs.

    python pipeline/tvshow_brand.py <channel/branding/tvshow>

One 16:9 picture, all of it visible (no PC/phone strip): 3840x2160 master + 1280x720 upload copy (< 2 MB) + a clean
twin without text. Same 'IT'S MY JOB.... TO SURVIVE' blood lettering as the channel banner (channel_brand.py), placed in
the calm band the art kept free (`title_at`: top | bottom), with a small tagline under it.
Writes tvshow/out/tvshow_<key>.jpg, tvshow_<key>_1280.jpg, tvshow_<key>_clean.jpg and tvshow_preview.jpg.
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

import channel_brand as cb

W, H = 3840, 2160
S = W / 2560


def shade_band(im, at):
    """dark gradient behind the title (top or bottom third) + a soft vignette, so the letters read on any art"""
    a = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(a)
    band = int(H * 0.42)
    for i in range(band):
        v = int(215 * (1 - i / band) ** 1.6)
        y = i if at == "top" else H - 1 - i
        d.line((0, y, W, y), fill=v)
    vig = Image.new("L", (W, H), 0)
    ImageDraw.Draw(vig).ellipse((-W * 0.15, -H * 0.2, W * 1.15, H * 1.2), fill=255)
    vig = ImageChops.invert(vig.filter(ImageFilter.GaussianBlur(260))).point(lambda v: int(v * 0.55))
    a = ImageChops.lighter(a, vig)
    return Image.alpha_composite(im, Image.merge("RGBA", (*[Image.new("L", (W, H), 0)] * 3, a)))


def tagline_mask(text, cy, size):
    f = ImageFont.truetype(cb.IMPACT, size)
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    sp = int(size * 0.08)  # letter spacing
    ws = [f.getbbox(c)[2] - f.getbbox(c)[0] if c != " " else int(size * 0.3) for c in text]
    x = W / 2 - (sum(ws) + sp * (len(text) - 1)) / 2
    for c, w in zip(text, ws):
        if c != " ":
            d.text((x - f.getbbox(c)[0], cy), c, font=f, fill=255, anchor="lm")
        x += w + sp
    b = m.getbbox()
    rule = Image.new("L", (W, H), 0)
    rd = ImageDraw.Draw(rule)
    L, gap, t = int(size * 3.2), int(size * 0.6), max(3, int(size * 0.06))
    rd.rectangle((b[0] - gap - L, cy - t, b[0] - gap, cy + t), fill=255)
    rd.rectangle((b[2] + gap, cy - t, b[2] + gap + L, cy + t), fill=255)
    return m, rule


def letter(art, out, title, tagline, at, seed, scale=1.0):
    cb.BW, cb.BH = W, H
    im = cb.cover(Image.open(art).convert("RGB"), W, H).convert("RGBA")
    im.convert("RGB").save(out.replace(".jpg", "_clean.jpg"), quality=93)
    im = shade_band(im, at)
    top, big = title
    cx = W // 2
    f2 = ImageFont.truetype(cb.IMPACT, int(300 * S))
    while f2.getbbox(big)[2] + 14 * S * len(big) > W * 0.40 * scale:
        f2 = ImageFont.truetype(cb.IMPACT, f2.size - 6)
    f1 = ImageFont.truetype(cb.IMPACT, int(f2.size * 0.52))
    k = f2.size / 300
    m1, md = cb.line_with_dots(top, f1, cx, 600, seed, r=int(15 * k), step=int(50 * k), gap=int(40 * k))
    m1 = cb.distress(m1, seed, 0.12)
    m2 = cb.shaky_mask((W, H), big, f2, cx, 1200, seed + 5, rot=4.5, dy=int(9 * S), gap=int(12 * S))
    m2 = cb.distress(cb.drips(m2, seed + 1, n=10, max_len=int(95 * k)), seed + 2, 0.18)
    # stack: line 1, line 2, tagline — block in the band the art left calm
    b1 = ImageChops.lighter(m1, md).getbbox() if md else m1.getbbox()
    b2 = m2.getbbox()
    gap, tag_gap, tag_h = int(14 * k), int(26 * k), int(60 * k)
    block = (b1[3] - b1[1]) + gap + (b2[3] - b2[1]) + tag_gap + tag_h
    y0 = int(H * 0.055) if at == "top" else int(H * 0.955) - block
    off = lambda m, dy: ImageChops.offset(m, 0, dy) if m is not None else None
    m1, md = off(m1, y0 - b1[1]), off(md, y0 - b1[1])
    y2 = y0 + (b1[3] - b1[1]) + gap
    m2 = off(m2, y2 - b2[1])
    tag, rule = tagline_mask(tagline, y2 + (b2[3] - b2[1]) + tag_gap + tag_h // 2, int(64 * k))
    # ghost echo of the red line (the picture is not quite right)
    ghost = m2.transform(m2.size, Image.AFFINE, (1, 0, -16 * S, 0, 1, 7 * S)).filter(ImageFilter.GaussianBlur(3 * S))
    gl = Image.new("RGBA", (W, H), (150, 210, 200, 0))
    gl.putalpha(ghost.point(lambda v: int(v * 0.22)))
    im = Image.alpha_composite(im, gl)
    im = cb.paint(im, m1, cb.BONE, (120, 112, 98), None, int(11 * S) | 1)
    if md:
        im = cb.paint(im, md, cb.BLOOD, (70, 0, 4), (255, 30, 20), int(9 * S) | 1)
    im = cb.paint(im, m2, cb.BLOOD, (70, 0, 4), (255, 30, 20), int(13 * S) | 1)
    im = Image.alpha_composite(im, cb.glow(rule, (255, 30, 20), int(10 * S), 1.6))
    red = Image.new("RGBA", (W, H), (210, 30, 26, 0))
    red.putalpha(rule)
    im = Image.alpha_composite(im, red)
    im = cb.paint(im, tag, cb.BONE, None, None, int(7 * S) | 1)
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
    T = sys.argv[1]
    brand = json.load(open(os.path.join(T, "tvshow.json"), encoding="utf-8"))
    art, out = os.path.join(T, "art"), os.path.join(T, "out")
    os.makedirs(out, exist_ok=True)
    done = []
    for i, j in enumerate(brand["art"]):
        src = os.path.join(art, j["key"] + ".jpg")
        if os.path.exists(src):
            done.append((j, letter(src, os.path.join(out, f"tvshow_{j['key']}.jpg"), brand["title"], brand["tagline"], j.get("title_at", "top"), 31 + i, j.get("title_scale", 1.0))))
    if not done:
        print("[tvshow] no art yet")
        return
    # preview: every variant at 1280x720 (TV) + a 480x270 tile (how small the Show card can get)
    cols = 2
    rows = (len(done) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * 1640 + 20, rows * 790 + 20), (22, 22, 24))
    lab = ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", 30)
    for k, (j, p) in enumerate(done):
        x, y = 20 + (k % cols) * 1640, 20 + (k // cols) * 790
        im = Image.open(p).convert("RGB")
        sheet.paste(im.resize((1280, 720), Image.LANCZOS), (x, y))
        tile = im.resize((320, 180), Image.LANCZOS)
        sheet.paste(tile, (x + 1290, y + 540))
        ImageDraw.Draw(sheet).text((x, y + 728), f"{j['key']} · {j['name']}   (small tile = card size)", font=lab, fill=(230, 230, 230))
    sheet.save(os.path.join(out, "tvshow_preview.jpg"), quality=88)
    print(f"[tvshow] {len(done)} key art(s) -> {out}")


if __name__ == "__main__":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    main()
