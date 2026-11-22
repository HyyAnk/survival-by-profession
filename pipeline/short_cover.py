"""Shorts covers (1080x1920): one dramatic shot of the part, cropped full-bleed to 9:16 around a chosen x, a red
"PART N" label + yellow series line on top, a big white outlined headline in the lower-middle. Same lettering as the
long-video thumbnails (thumb_compose.py). Text is set in code, never by the image model.

    python pipeline/short_cover.py <jobs.json>      jobs = [{bg, out, x, zoom, part, series, headline, label?}, ...]  (label replaces "PART N", e.g. the H3 trailer)
    python pipeline/short_cover.py --preview <out.jpg> <cover1.jpg> [...]
"""
import json, sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
from thumb_compose import RED, font, wrap, fit

W, H = 1080, 1920
# YouTube on PC shows Shorts covers as a centred 2:3 crop (1080x1620 → y 150..1770): every letter stays inside
# SAFE_TOP..SAFE_BOT (that crop plus a margin), so nothing is cut on either screen.
PC_CROP = (H - W * 3 // 2) // 2
SAFE_TOP, SAFE_BOT = PC_CROP + 80, H - PC_CROP - 80
YELLOW = (245, 197, 66)


def cover(job):
    im = Image.open(job["bg"]).convert("RGB")
    zoom = float(job.get("zoom") or 1.0)
    # 9:16 slice of the 16:9 art at full height (zoom > 1 tightens it), centred on x (0..1 of the width)
    ch = im.height / zoom
    cw = ch * W / H
    cx = float(job.get("x", 0.5)) * im.width
    cy = float(job.get("y", 0.5)) * im.height
    x0 = min(max(0, cx - cw / 2), im.width - cw)
    y0 = min(max(0, cy - ch / 2), im.height - ch)
    im = im.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W, H), Image.LANCZOS)
    im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.12)).enhance(1.06)

    # dark gradients behind the header (top) and the headline (lower-middle → bottom)
    g = Image.new("L", (1, H), 0)
    for y in range(H):
        top = max(0, 1 - y / 640) * 200
        bot = max(0, (y - 1050) / (H - 1050)) * 215
        g.putpixel((0, y), int(max(top, bot)))
    im = Image.composite(Image.new("RGB", (W, H), (8, 10, 14)), im, g.resize((W, H)))
    d = ImageDraw.Draw(im)

    # red PART label + yellow series line, centred
    label = job.get("label") or f"PART {job['part']}"
    lf = font(78)
    tb = d.textbbox((0, 0), label, font=lf)
    lw, lh = tb[2] - tb[0] + 70, tb[3] - tb[1] + 44
    lx, ly = (W - lw) // 2, SAFE_TOP
    sh = Image.new("L", (W, H), 0)
    ImageDraw.Draw(sh).rounded_rectangle([lx + 6, ly + 9, lx + lw + 6, ly + lh + 9], radius=18, fill=150)
    im.paste((0, 0, 0), (0, 0), sh.filter(ImageFilter.GaussianBlur(7)))
    d.rounded_rectangle([lx, ly, lx + lw, ly + lh], radius=18, fill=RED, outline=(255, 255, 255), width=5)
    d.text((lx + 35 - tb[0], ly + 22 - tb[1]), label, font=lf, fill=(255, 255, 255))
    series = job["series"].upper()
    sf = font(46)
    while d.textbbox((0, 0), series, font=sf, stroke_width=4)[2] > W - 100 and sf.size > 24:
        sf = font(sf.size - 2)
    sb = d.textbbox((0, 0), series, font=sf, stroke_width=4)
    d.text(((W - sb[2]) // 2, ly + lh + 30), series, font=sf, fill=YELLOW, stroke_width=4, stroke_fill=(0, 0, 0))

    # headline: big, centred, lower-middle (clear of the PART header, above the feed's bottom UI)
    lines = wrap(job["headline"].upper().rstrip("."), 3)
    hf, sw, lht = fit(d, lines, W - 110, 420, start=170)
    y = min(1440 - (lht * len(lines)) // 2, SAFE_BOT - lht * len(lines))
    for line in lines:
        bb = d.textbbox((0, 0), line, font=hf, stroke_width=sw)
        x = (W - (bb[2] - bb[0])) // 2
        d.text((x + 8, y + 10 - bb[1]), line, font=hf, fill=(0, 0, 0), stroke_width=sw, stroke_fill=(0, 0, 0))
        d.text((x, y - bb[1]), line, font=hf, fill=(255, 255, 255), stroke_width=sw, stroke_fill=(0, 0, 0))
        y += lht
    im.save(job["out"], quality=92)


def preview(out, files):
    # each cover twice: as phones show it (9:16) and as YouTube on PC shows it (centred 2:3 crop)
    from PIL import ImageFont
    tw, gap, lab = 170, 12, 120
    t1, t2 = tw * 16 // 9, tw * 3 // 2
    sheet = Image.new("RGB", (lab + len(files) * (tw + gap) + gap, t1 + t2 + gap * 3), (24, 24, 26))
    d = ImageDraw.Draw(sheet)
    f = ImageFont.truetype(r"C:/Windows/Fonts/arialbd.ttf", 22)
    d.text((14, gap + t1 // 2 - 24), "PHONE" + chr(10) + "9:16", font=f, fill=(220, 220, 220))
    d.text((14, gap * 2 + t1 + t2 // 2 - 24), "PC" + chr(10) + "2:3", font=f, fill=(220, 220, 220))
    for i, fn in enumerate(files):
        im = Image.open(fn).convert("RGB")
        x = lab + i * (tw + gap)
        sheet.paste(im.resize((tw, t1), Image.LANCZOS), (x, gap))
        sheet.paste(im.crop((0, PC_CROP, W, H - PC_CROP)).resize((tw, t2), Image.LANCZOS), (x, gap * 2 + t1))
    sheet.save(out, quality=88)


if __name__ == "__main__":
    if sys.argv[1] == "--preview":
        preview(sys.argv[2], sys.argv[3:])
    else:
        for job in json.load(open(sys.argv[1], encoding="utf-8")):
            cover(job)
            print("ok", job["out"])
