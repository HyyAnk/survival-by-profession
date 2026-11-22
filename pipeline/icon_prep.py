"""Card icon prep: AI icons come on a paper-coloured square with a lot of empty margin, and the subject
is rarely centred. Never crop blindly: find the drawing's real bounding box, keep a margin, centre it on a
square, and turn the paper background transparent (soft edge), so it sits cleanly on the card.

    python pipeline/icon_prep.py <in.jpg> <out.png> [--pad 0.08] [--size 512]

Prints a JSON line: {"bbox": [x0,y0,x1,y1], "touches_edge": bool}. touches_edge = the drawing itself
runs off the generated image (the model cropped it) → regenerate that icon instead of using it.
"""
import argparse, json
from PIL import Image, ImageChops, ImageFilter


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("dst")
    ap.add_argument("--pad", type=float, default=0.08)
    ap.add_argument("--size", type=int, default=512)
    ap.add_argument("--thresh", type=int, default=38)
    a = ap.parse_args()

    im = Image.open(a.src).convert("RGB")
    w, h = im.size
    # background = median of a thin border ring
    ring = [im.getpixel((x, y)) for x in range(0, w, max(1, w // 64)) for y in (2, h - 3)] + [im.getpixel((x, y)) for y in range(0, h, max(1, h // 64)) for x in (2, w - 3)]
    bg = tuple(sorted(c[i] for c in ring)[len(ring) // 2] for i in range(3))
    diff = ImageChops.difference(im, Image.new("RGB", im.size, bg)).convert("L")
    # alpha: 0 on paper, ramps to 255 just above the noise threshold (soft anti-aliased edge)
    alpha = diff.point(lambda v: 0 if v < a.thresh * 0.5 else min(255, int((v - a.thresh * 0.5) * 255 / (a.thresh * 0.7))))
    mask = diff.point(lambda v: 255 if v >= a.thresh else 0).filter(ImageFilter.MinFilter(3))  # drop speckle
    box = mask.getbbox() or (0, 0, w, h)
    edge = int(min(w, h) * 0.006)
    touches = box[0] <= edge or box[1] <= edge or box[2] >= w - edge or box[3] >= h - edge

    rgba = im.copy()
    rgba.putalpha(alpha)
    x0, y0, x1, y1 = box
    side = int(max(x1 - x0, y1 - y0) * (1 + 2 * a.pad))
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(rgba.crop((x0, y0, x1, y1)), (side // 2 - (cx - x0), side // 2 - (cy - y0)))
    canvas.resize((a.size, a.size), Image.LANCZOS).save(a.dst)
    print(json.dumps({"bbox": list(box), "touches_edge": bool(touches)}))


if __name__ == "__main__":
    main()
