"""Web copies of the site paintings: channel/branding/site/art/*.jpg → site/img/*.webp (+ og.jpg).
Usage: python pipeline/site_web_assets.py"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "channel" / "branding" / "site" / "art"
IMG = ROOT / "site" / "img"
# key → (output, width, crop box as fractions x0, y0, x1, y1 or None)
JOBS = {
    "hero": ("hero.webp", 2560, None),
    "job_firefighter": ("jobs/firefighter.webp", 1600, None),
    "job_surgeon": ("jobs/surgeon.webp", 1600, None),
    "job_pilot": ("jobs/pilot.webp", 1600, None),
    # the soldier painting came back with a black band under the quay: keep the picture above it, still 4:3
    "job_soldier": ("jobs/soldier.webp", 1600, (628 / 3840, 0, 1, 2409 / 2868)),
    "job_busdriver": ("jobs/busdriver.webp", 1600, None),
    "job_superstar": ("jobs/superstar.webp", 1600, None),
    "trapped": ("trapped.webp", 2400, None),
    "breakout": ("breakout.webp", 2400, None),
    "closed": ("closed.webp", 2400, None),
    "dawn": ("dawn.webp", 2400, None),
}

for key, (out, width, crop) in JOBS.items():
    src = ART / f"{key}.jpg"
    if not src.exists():
        print("missing", src.name)
        continue
    im = Image.open(src).convert("RGB")
    if crop:
        W, H = im.size
        im = im.crop((round(crop[0] * W), round(crop[1] * H), round(crop[2] * W), round(crop[3] * H)))
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    dst = IMG / out
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, "WEBP", quality=80, method=6)
    print(f"{out:28s} {im.size} {dst.stat().st_size // 1024} KB")

# share card: the hero, cropped to 1200×630 around the worker and the sky
hero = ART / "hero.jpg"
if hero.exists():
    im = Image.open(hero).convert("RGB")
    W, H = im.size
    h = round(W * 630 / 1200 * 0.78)
    w = round(h * 1200 / 630)
    x0 = min(W - w, max(0, round(W * 0.74 - w * 0.62)))
    y0 = min(H - h, round(H * 0.42 - h / 2))
    im.crop((x0, y0, x0 + w, y0 + h)).resize((1200, 630), Image.LANCZOS).save(IMG / "og.jpg", quality=86)
    print("og.jpg")
