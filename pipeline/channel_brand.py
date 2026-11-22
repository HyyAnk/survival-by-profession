"""YouTube channel art: compose the banner lettering and the avatar from the art made by channel-art.mjs.

    python pipeline/channel_brand.py <channel/branding>

Banner 2560x1440 (YouTube: TV shows all of it, desktop the middle 2560x423 strip, phones only the centre 1546x423 —
so the lettering stays inside that centre box). Avatar 800x800, shown as a circle down to ~48 px.
Writes branding/out/banner_X.jpg, avatar_X.png and previews (safe areas; avatar circles at real sizes).
"""
import json, os, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

IMPACT = r"C:\Windows\Fonts\impact.ttf"
CHILLER = r"C:\Windows\Fonts\CHILLER.TTF"
SICK = (150, 255, 200)  # sickly zombie-green glow
BW, BH = 2560, 1440
SAFE = (507, 508, 2053, 931)  # phone-safe centre box
DESK = (0, 508, 2560, 931)
BONE = (236, 230, 214)
BLOOD = (196, 18, 22)


def cover(im, w, h):
    s = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def distress(mask, seed, amount=0.16):
    """eat small worn specks out of the letters (old stencil / scratched paint)"""
    rnd = random.Random(seed)
    w, h = mask.size
    holes = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(holes)
    box = mask.getbbox() or (0, 0, w, h)
    n = int((box[2] - box[0]) * (box[3] - box[1]) / 900 * amount)
    for _ in range(n):
        x, y = rnd.uniform(box[0], box[2]), rnd.uniform(box[1], box[3])
        r = rnd.uniform(1.2, 5.5)
        d.ellipse((x - r, y - r * rnd.uniform(0.4, 1), x + r, y + r), fill=255)
    for _ in range(n // 12):  # thin scratches
        x, y = rnd.uniform(box[0], box[2]), rnd.uniform(box[1], box[3])
        d.line((x, y, x + rnd.uniform(-60, 60), y + rnd.uniform(-8, 8)), fill=255, width=rnd.choice((1, 2)))
    return ImageChops.subtract(mask, holes.filter(ImageFilter.GaussianBlur(0.6)))


def text_mask(size, text, font, xy, anchor="mm"):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).text(xy, text, font=font, fill=255, anchor=anchor)
    return m


def drips(mask, seed, n=7, max_len=110, floor=None):
    """blood drips hanging from the bottom edge of the letters"""
    rnd = random.Random(seed)
    w, h = mask.size
    box = mask.getbbox()
    px = mask.load()
    d = ImageDraw.Draw(mask)
    xs = sorted(rnd.uniform(box[0] + 20, box[2] - 20) for _ in range(n * 3))
    done = 0
    for x in xs:
        x = int(x)
        y = next((yy for yy in range(box[3] - 1, box[1], -1) if px[x, yy] > 200), None)
        if y is None or done >= n:
            continue
        L, r = rnd.uniform(25, max_len), rnd.uniform(4.5, 8)
        if floor:  # drips end inside the phone-safe box
            L = min(L, floor - y - r * 1.6)
        d.rounded_rectangle((x - r, y - 6, x + r, y + L), radius=r, fill=255)
        d.ellipse((x - r * 1.35, y + L - r * 1.2, x + r * 1.35, y + L + r * 1.4), fill=255)
        done += 1
    return mask


def glow(mask, color, radius, strength):
    g = mask.filter(ImageFilter.GaussianBlur(radius)).point(lambda v: min(255, int(v * strength)))
    layer = Image.new("RGBA", mask.size, color + (0,))
    layer.putalpha(g)
    return layer


def fill(mask, color, shade=None):
    layer = Image.new("RGBA", mask.size, color + (255,))
    if shade:  # vertical darkening toward the bottom of the letters
        box = mask.getbbox()
        grad = Image.linear_gradient("L").resize((mask.width, box[3] - box[1]))
        dark = Image.new("RGBA", mask.size, shade + (255,))
        gm = Image.new("L", mask.size, 0)
        gm.paste(grad.point(lambda v: int(v * 0.55)), (0, box[1]))
        layer = Image.composite(dark, layer, gm)
    layer.putalpha(mask)
    return layer


def shaky_mask(size, text, font, cx, cy, seed, rot=4.0, dy=10, gap=6):
    """each letter on its own, slightly tilted and off the line (a hand that shakes)"""
    rnd = random.Random(seed)
    m = Image.new("L", size, 0)
    widths = [font.getbbox(ch)[2] - font.getbbox(ch)[0] for ch in text]
    total = sum(widths) + gap * (len(text) - 1)
    x = cx - total / 2
    asc = font.getbbox("A")
    hgt = asc[3] - asc[1]
    for ch, w in zip(text, widths):
        if ch == " ":
            x += w + gap
            continue
        pad = hgt
        g = Image.new("L", (w + pad * 2, hgt + pad * 2), 0)
        ImageDraw.Draw(g).text((pad - font.getbbox(ch)[0], pad - asc[1]), ch, font=font, fill=255)
        g = g.rotate(rnd.uniform(-rot, rot), resample=Image.BICUBIC)
        m.paste(255, (int(x - pad), int(cy - hgt / 2 - pad + rnd.uniform(-dy, dy))), g)
        x += w + gap
    return m


def blood_dots(size, n, x0, y_base, r, step, seed):
    """the '....': falling blood drops (round bottom, pointed top), slightly uneven"""
    rnd = random.Random(seed)
    m = Image.new("L", size, 0)
    d = ImageDraw.Draw(m)
    for i in range(n):
        rr = r * rnd.uniform(0.9, 1.1)
        x, y = x0 + i * step + rnd.uniform(-3, 3), y_base - rr + rnd.uniform(-4, 4)
        d.ellipse((x - rr, y - rr, x + rr, y + rr), fill=255)
        d.polygon([(x - rr * 0.92, y - rr * 0.35), (x + rr * 0.92, y - rr * 0.35), (x + rnd.uniform(-2, 2), y - rr * 2.3)], fill=255)
    return m


def line_with_dots(text, font, cx, y, seed, shaky=True, r=15, step=50, gap=40):
    """'IT'S MY JOB....' -> (words mask, blood-drop dots mask or None), the whole line centred on cx"""
    words = text.rstrip(". ").rstrip()
    ndots = len(text) - len(text.rstrip("."))
    bb = font.getbbox(words)
    ww = bb[2] - bb[0]
    dots_w = (ndots - 1) * step + 2 * r if ndots else 0
    lx = cx - (ww + (gap + dots_w if ndots else 0)) / 2
    if shaky:
        m = shaky_mask((BW, BH), words, font, lx + ww / 2, y, seed + 7, rot=3, dy=5, gap=10)
    else:
        m = text_mask((BW, BH), words, font, (lx + ww / 2, y))
    md = None
    if ndots:
        mb = m.getbbox()
        md = blood_dots((BW, BH), ndots, mb[2] + gap + r, mb[3] - 4, r, step, seed + 3)
    return m, md


def stack(line1, line2, top_margin, bottom_room, gap):
    """move line 1 masks and line 2 masks so the block sits centred in the PC strip / phone box"""
    def box(ms):
        bs = [m.getbbox() for m in ms if m is not None]
        return min(b[1] for b in bs), max(b[3] for b in bs)
    t1, b1 = box(line1)
    t2, b2 = box(line2)
    h1, h2 = b1 - t1, b2 - t2
    avail = (SAFE[3] - SAFE[1]) - top_margin - bottom_room
    top = SAFE[1] + top_margin + max(0, (avail - (h1 + gap + h2)) // 2)
    sh = lambda ms, dy: [ImageChops.offset(m, 0, dy) if m is not None else None for m in ms]
    return sh(line1, top - t1), sh(line2, top + h1 + gap - t2), top + h1 + gap + h2 // 2


def paint(im, m, col, shade, gcol, outline_px=11):
    outline = m.filter(ImageFilter.MaxFilter(outline_px))
    im = Image.alpha_composite(im, glow(outline, (0, 0, 0), 18, 1.6))
    if gcol:
        im = Image.alpha_composite(im, glow(m, gcol, 34, 0.9))
    ol = Image.new("RGBA", im.size, (8, 6, 6, 255))
    ol.putalpha(outline)
    im = Image.alpha_composite(im, ol)
    return Image.alpha_composite(im, fill(m, col, shade))


def claw(mask, seed, n=3, width=20, angle=-0.75):
    """three parallel claw scratches torn through the letters (tapered at both ends)"""
    rnd = random.Random(seed)
    box = mask.getbbox()
    cut = Image.new("L", mask.size, 0)
    d = ImageDraw.Draw(cut)
    cx, cy = (box[0] + box[2]) / 2 + rnd.uniform(-80, 80), (box[1] + box[3]) / 2
    L = (box[3] - box[1]) * 1.7
    import math
    dx, dy = math.cos(angle + math.pi / 2), math.sin(angle + math.pi / 2)  # along the scratch
    px, py = -dy, dx  # across
    for i in range(n):
        o = (i - (n - 1) / 2) * width * 4.2
        ox, oy = cx + px * o + dx * rnd.uniform(-20, 20), cy + py * o
        pts = []
        steps = 24
        for k in range(steps + 1):
            t = k / steps - 0.5
            w = width * (1 - (2 * t) ** 2) * rnd.uniform(0.85, 1.1)
            pts.append((ox + dx * t * L + px * w / 2, oy + dy * t * L + py * w / 2))
        back = [(ox + dx * (k / steps - 0.5) * L - px * width * (1 - (2 * (k / steps - 0.5)) ** 2) / 2,
                 oy + dy * (k / steps - 0.5) * L - py * width * (1 - (2 * (k / steps - 0.5)) ** 2) / 2) for k in range(steps, -1, -1)]
        d.polygon(pts + back, fill=255)
    return ImageChops.subtract(mask, cut), cut


def ecg(size, x0, x_beat_end, x1, y, seed, beats=2, amp=130, fade=160):
    """a heart monitor trace: beats that end just before the word, then flat to the right; both ends fade out"""
    rnd = random.Random(seed)
    m = Image.new("L", size, 0)
    d = ImageDraw.Draw(m)
    bw = 112
    x = x_beat_end - beats * (bw + 30)
    pts = [(x0, y), (x, y)]
    for b in range(beats):
        a = amp * (0.75 + 0.25 * b) * rnd.uniform(0.9, 1.05)
        pts += [(x + 10, y - a * 0.1), (x + 20, y), (x + 32, y + a * 0.18), (x + 48, y - a), (x + 66, y + a * 0.45), (x + 80, y), (x + 104, y - a * 0.14), (x + bw, y)]
        x += bw + 30
        pts.append((x, y))
    pts.append((x1, y))
    d.line(pts, fill=255, width=9, joint="curve")
    ramp = Image.new("L", size, 255)
    rd = ImageDraw.Draw(ramp)
    for i in range(fade):
        v = int(255 * i / fade)
        rd.line((x0 + i, 0, x0 + i, size[1]), fill=v)
        rd.line((x1 - i, 0, x1 - i, size[1]), fill=v)
    return ImageChops.multiply(m, ramp)


def banner_flatline(im, lines, seed):
    """style 2: whispered red 'AM I ....' in Chiller, a heart monitor that beats and goes flat,
    a bone-white ALIVE? torn by three claw marks, sick green glow"""
    cx = BW // 2
    top, big = lines
    f1 = ImageFont.truetype(CHILLER, 176)
    f2 = ImageFont.truetype(IMPACT, 240)
    while f2.getbbox(big)[2] + 14 * len(big) > 1000:
        f2 = ImageFont.truetype(IMPACT, f2.size - 6)
    m1, md = line_with_dots(top, f1, cx, 400, seed, shaky=False, r=13, step=42, gap=26)
    m2 = shaky_mask((BW, BH), big, f2, cx, 900, seed + 5, rot=2.5, dy=6, gap=14)
    (m1, md), (m2,), y2 = stack([m1, md], [m2], 40, 26, 4)
    m2, cut = claw(m2, seed + 9)
    m2 = distress(m2, seed + 2, 0.10)
    wl, wr = m2.getbbox()[0], m2.getbbox()[2]
    # short trace hugging the word: one beat on the left, flat for a little after it (never reaching the figures)
    tr = ecg((BW, BH), max(SAFE[0] + 10, wl - 300), wl - 16, min(SAFE[2] - 10, wr + 200), y2 + 8, seed + 4, beats=1, amp=110, fade=70)
    # the trace runs behind the word: red glow + bright core, hidden where the letters sit
    im = Image.alpha_composite(im, glow(tr, (255, 20, 20), 16, 2.2))
    core = Image.new("RGBA", (BW, BH), (255, 60, 50, 0))
    core.putalpha(tr)
    im = Image.alpha_composite(im, core)
    im = paint(im, m1, BLOOD, (90, 0, 6), (255, 30, 20), 9)
    if md:
        im = paint(im, md, BLOOD, (90, 0, 6), (255, 30, 20), 9)
    im = Image.alpha_composite(im, glow(m2, SICK, 40, 0.7))
    im = paint(im, m2, BONE, (140, 150, 140), None, 13)
    # the claw cuts show a thin red wound edge inside the letters
    edge = ImageChops.subtract(cut.filter(ImageFilter.MaxFilter(7)), cut)
    edge = ImageChops.multiply(edge, m2.filter(ImageFilter.MaxFilter(15)))
    red = Image.new("RGBA", (BW, BH), BLOOD + (0,))
    red.putalpha(edge)
    return Image.alpha_composite(im, red)


def banner(art, out, lines, seed, style="blood"):
    im = cover(Image.open(art).convert("RGB"), BW, BH).convert("RGBA")
    cx, cy = BW // 2, (SAFE[1] + SAFE[3]) // 2
    # darken behind the lettering (soft oval) so it reads on any art
    sh = Image.new("L", (BW, BH), 0)
    ImageDraw.Draw(sh).ellipse((cx - 860, cy - 300, cx + 860, cy + 300), fill=200)
    im = Image.alpha_composite(im, Image.merge("RGBA", (*[Image.new("L", (BW, BH), 0)] * 3, sh.filter(ImageFilter.GaussianBlur(120)))))
    if style == "flatline":
        banner_flatline(im, lines, seed).convert("RGB").save(out, quality=94)
        return out
    top, big = lines
    f1, f2 = ImageFont.truetype(IMPACT, 132), ImageFont.truetype(IMPACT, 240)
    while f2.getbbox(big)[2] + 12 * len(big) > 1150:
        f2 = ImageFont.truetype(IMPACT, f2.size - 6)
    m1, md = line_with_dots(top, f1, cx, 400, seed)
    m1 = distress(m1, seed, 0.12)
    m2 = shaky_mask((BW, BH), big, f2, cx, 900, seed + 5, rot=4.5, dy=9, gap=12)
    (m1, md), (m2,), _ = stack([m1, md], [m2], 30, 46, 12)
    # line 2: shaking blood-red letters with drips
    m2 = distress(drips(m2, seed + 1, n=9, floor=SAFE[3] - 8), seed + 2, 0.18)
    # ghost echo: a faint double of the red line, offset — the picture is not quite right
    ghost = m2.transform(m2.size, Image.AFFINE, (1, 0, -16, 0, 1, 7)).filter(ImageFilter.GaussianBlur(3))
    gl = Image.new("RGBA", (BW, BH), (150, 210, 200, 0))
    gl.putalpha(ghost.point(lambda v: int(v * 0.22)))
    im = Image.alpha_composite(im, gl)
    im = paint(im, m1, BONE, (120, 112, 98), None)
    if md:
        im = paint(im, md, BLOOD, (70, 0, 4), (255, 30, 20), 9)
    im = paint(im, m2, BLOOD, (70, 0, 4), (255, 30, 20))
    im.convert("RGB").save(out, quality=94)
    return out


def banner_preview(path, out):
    im = Image.open(path).convert("RGB")
    d = ImageDraw.Draw(im)
    d.rectangle(DESK, outline=(255, 220, 0), width=6)
    d.rectangle(SAFE, outline=(0, 255, 120), width=6)
    f = ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", 34)
    d.text((24, 20), "TV: whole image", font=f, fill=(255, 255, 255))
    d.text((24, DESK[1] + 12), "desktop", font=f, fill=(255, 220, 0))
    d.text((SAFE[0] + 14, SAFE[3] - 48), "phone / safe area", font=f, fill=(0, 255, 120))
    im.resize((1280, 720), Image.LANCZOS).save(out, quality=88)


def avatar(art, out):
    im = cover(Image.open(art).convert("RGB"), 800, 800)
    im.save(out)
    return out


def avatar_preview(paths, out):
    sizes = [400, 176, 98, 48]
    rowh = 440
    sheet = Image.new("RGB", (60 + sum(s + 40 for s in sizes), rowh * len(paths) + 20), (24, 24, 26))
    for r, p in enumerate(paths):
        a = Image.open(p).convert("RGB")
        x = 40
        for s in sizes:
            t = a.resize((s, s), Image.LANCZOS)
            m = Image.new("L", (s * 4, s * 4), 0)
            ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255)
            sheet.paste(t, (x, 20 + r * rowh + (400 - s) // 2), m.resize((s, s), Image.LANCZOS))
            x += s + 40
        ImageDraw.Draw(sheet).text((x - 30, 20 + r * rowh + 180), os.path.basename(p)[7], font=ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", 60), fill=(240, 240, 240))
    sheet.save(out, quality=90)


def main():
    B = sys.argv[1]
    brand = json.load(open(os.path.join(B, "brand.json"), encoding="utf-8"))
    art, out = os.path.join(B, "art"), os.path.join(B, "out")
    os.makedirs(out, exist_ok=True)
    banners, avatars = [], []
    for i, j in enumerate(brand["banner"]):
        src = os.path.join(art, j["key"] + ".jpg")
        if os.path.exists(src):
            banners.append(banner(src, os.path.join(out, j["key"] + ".jpg"), brand["banner_text"], 11 + i, j.get("text_style", "blood")))
    for j in brand["avatar"]:
        src = os.path.join(art, j["key"] + ".jpg")
        if os.path.exists(src):
            avatars.append(avatar(src, os.path.join(out, j["key"] + ".png")))
    if banners:
        prevs = []
        for b in banners:
            pv = b.replace(".jpg", "_safe.jpg")
            banner_preview(b, pv)
            prevs.append(pv)
        sheet = Image.new("RGB", (1280, 730 * len(prevs)), (24, 24, 26))
        for i, p in enumerate(prevs):
            sheet.paste(Image.open(p), (0, i * 730))
        sheet.save(os.path.join(out, "banners_preview.jpg"), quality=86)
        # what a PC shows: the full-width 2560x423 strip, one under the other
        strips = [Image.open(b).convert("RGB").crop(DESK).resize((1600, 264), Image.LANCZOS) for b in banners]
        pc = Image.new("RGB", (1600, 290 * len(strips)), (24, 24, 26))
        for i, st in enumerate(strips):
            pc.paste(st, (0, i * 290))
            ImageDraw.Draw(pc).text((10, i * 290 + 266), "PC: " + os.path.basename(banners[i]), font=ImageFont.truetype(IMPACT.replace("impact", "arialbd"), 18), fill=(200, 200, 200))
        pc.save(os.path.join(out, "banners_pc_preview.jpg"), quality=88)
    if avatars:
        avatar_preview(avatars, os.path.join(out, "avatars_preview.jpg"))
    print(f"[brand] {len(banners)} banner(s), {len(avatars)} avatar(s) -> {out}")


if __name__ == "__main__":
    main()
