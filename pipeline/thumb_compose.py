"""Thumbnail lettering (1280x720): a red hook label + a big white outlined headline, over a soft dark gradient.
The arrangement is NOT fixed: each variant uses one of the LAYOUTS below (where the text sits, label above/under the
headline, straight or tilted) and a seeded jitter of sizes and angles, so the channel's thumbnails do not all look
alike. The art must leave room where the layout puts the text — thumbnail.mjs asks the image model for that
(LAYOUT_ART there mirrors the names here). Since 2026-10-19 the layout is only a PREFERENCE: the headline and label are
placed (size, line breaks, position) where they cover the least of the protagonist and the threat (vision boxes in
--protect, else a local detector), with a soft dark pad behind the text only.

    python pipeline/thumb_compose.py <bg.jpg> <out.jpg> --hook "Everyone wants you" --headline "You're a doctor!" [--layout left] [--seed 7]
    python pipeline/thumb_compose.py --preview <out.jpg> <thumb1.jpg> [<thumb2.jpg> ...]
"""
import argparse, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1280, 720
HEAVY = r"C:\Windows\Fonts\ariblk.ttf"  # Arial Black
RED = (214, 40, 40)
PAD = 46
# where the text goes; the subject/threat fills the opposite side of the frame
LAYOUTS = ["left", "right_under", "top", "left_under", "right", "bottom"]


def font(size):
    return ImageFont.truetype(HEAVY, size)


def wrap(text, max_lines=3):
    words = text.split()
    # keep the article with the verb: "YOU'RE A" / "YOU'RE AN" never splits
    if len(words) > 2 and words[1] in ("A", "AN", "THE"):
        words = [words[0] + " " + words[1]] + words[2:]
    if len(words) == 1:
        return words
    # balance lines: pick the split that minimises the longest line
    best = None
    for n in range(1, min(max_lines, len(words)) + 1):
        def splits(ws, k):
            if k == 1:
                yield [ws]
                return
            for i in range(1, len(ws) - k + 2):
                for rest in splits(ws[i:], k - 1):
                    yield [ws[:i]] + rest
        for parts in splits(words, n):
            lines = [" ".join(p) for p in parts]
            # never leave a tiny word ("A", "OF") alone on a line
            score = max(len(l) for l in lines) + n * 4.5 + sum(8 for l in lines if len(l) <= 2)
            if best is None or score < best[0]:
                best = (score, lines)
    return best[1]


def wrap_n(text, n):
    """Exactly n lines, balanced by length ("DEAD CROWD" / "WANTS YOU!")."""
    words = text.split()
    if n <= 1 or len(words) < n:
        return [text]
    best = None
    for i in range(1, len(words)):
        lines = [" ".join(words[:i]), " ".join(words[i:])]
        score = max(len(l) for l in lines) + sum(8 for l in lines if len(l) <= 2)
        if best is None or score < best[0]:
            best = (score, lines)
    return best[1]


def fit(draw, lines, max_w, max_h, start=170, stroke_ratio=0.085):
    size = start
    while size > 30:
        f = font(size)
        sw = max(4, int(size * stroke_ratio))
        widths = [draw.textbbox((0, 0), l, font=f, stroke_width=sw)[2] for l in lines]
        lh = int(size * 1.02)
        if max(widths) <= max_w and lh * len(lines) <= max_h:
            return f, sw, lh
        size -= 4
    return font(30), 4, 32


def gradient(side):
    """Dark gradient (L mask) under the text side."""
    g = Image.linear_gradient("L")  # 0 at top → 255 at bottom
    g = {"left": g.rotate(90), "right": g.rotate(-90), "top": g.rotate(180), "bottom": g}[side]
    reach = 70 if side in ("left", "right") else 95
    return g.resize((W, H)).point(lambda v: int(max(0, v - reach) * 0.9))


def label_layer(text, size, angle):
    """Red rounded label with a white rim, as an RGBA layer (rotated). A "\\n" in text = a two-line label (centred).
    A word written ~~LIKE THIS~~ is crossed out with a bold diagonal slash (owner 2026-10-25: "CORPSE ~~BEAT~~ BIT COPS")."""
    strike = []
    if "~~" in text:
        for li, line in enumerate(text.split("\n")):
            parts = line.split("~~")  # odd parts are struck
            for k in range(1, len(parts), 2):
                strike.append((li, "".join(parts[:k]), parts[k]))
        text = text.replace("~~", "")
    f = font(size)
    sp = int(size * 0.16)
    tb = [int(round(v)) for v in ImageDraw.Draw(Image.new("L", (1, 1))).multiline_textbbox((0, 0), text, font=f, spacing=sp, align="center")]
    px, py = int(size * 0.48), int(size * 0.32)
    lw, lh = tb[2] - tb[0] + 2 * px, tb[3] - tb[1] + 2 * py
    m = 24
    lay = Image.new("RGBA", (lw + 2 * m, lh + 2 * m), (0, 0, 0, 0))
    sh = Image.new("L", lay.size, 0)
    ImageDraw.Draw(sh).rounded_rectangle([m + 6, m + 8, m + lw + 6, m + lh + 8], radius=int(size * 0.26), fill=160)
    lay.paste((0, 0, 0, 255), (0, 0), sh.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([m, m, m + lw, m + lh], radius=int(size * 0.26), fill=RED + (255,), outline=(255, 255, 255, 255), width=max(3, size // 14))
    d.multiline_text((m + px - tb[0], m + py - tb[1]), text, font=f, fill=(255, 255, 255, 255), spacing=sp, align="center")
    if strike:
        lines, bw = text.split("\n"), tb[2] - tb[0]
        step = d.textbbox((0, 0), "A", font=f)[3] + sp  # Pillow's multiline line step
        for li, before, word in strike:
            lw_ = d.textlength(lines[li], font=f)
            x1 = m + px + (bw - lw_) / 2 + d.textlength(before, font=f)
            x2 = x1 + d.textlength(word, font=f)
            wb = d.textbbox((0, 0), word, font=f)  # the letters' own top / bottom
            yc = m + py - tb[1] + li * step + (wb[1] + wb[3]) / 2
            a, b = (x1 - size * 0.1, yc + size * 0.5), (x2 + size * 0.1, yc - size * 0.18)  # measured: crosses the letters' middle
            d.line([a, b], fill=(255, 255, 255, 255), width=max(8, int(size * 0.24)))
            d.line([a, b], fill=(20, 20, 20, 255), width=max(5, int(size * 0.15)))
    return lay.rotate(angle, resample=Image.BICUBIC, expand=True) if angle else lay


def headline_layer(lines, f, sw, lh, align, angle):
    """Outlined white headline block (drop shadow), as an RGBA layer (rotated)."""
    d0 = ImageDraw.Draw(Image.new("L", (1, 1)))
    boxes = [d0.textbbox((0, 0), l, font=f, stroke_width=sw) for l in lines]
    bw = max(b[2] - b[0] for b in boxes)
    m = 30
    lay = Image.new("RGBA", (bw + 2 * m + 10, lh * len(lines) + 2 * m + 12), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    y = m
    for l, b in zip(lines, boxes):
        w = b[2] - b[0]
        x = m + {"left": 0, "right": bw - w, "center": (bw - w) // 2}[align]
        d.text((x + 7 - b[0], y + 9 - b[1]), l, font=f, fill=(0, 0, 0, 255), stroke_width=sw, stroke_fill=(0, 0, 0, 255))
        d.text((x - b[0], y - b[1]), l, font=f, fill=(255, 255, 255, 255), stroke_width=sw, stroke_fill=(0, 0, 0, 255))
        y += lh
    return (lay.rotate(angle, resample=Image.BICUBIC, expand=True) if angle else lay), m


# ---------------------------------------------------------------- keep-clear map (owner 2026-10-19)
# The lettering must not cover the protagonist or the threat. `protect` = boxes found on the art by a vision model
# (thumbnail.mjs → thumb_bg_X.protect.json); without it a local detector (round outlined heads + busy detail) is used.
# Cost per pixel = how bad it is to put text there.
WEIGHT = {"protagonist_face": 14.0, "character_face": 8.0, "threat_face": 7.0, "threat_hands": 5.0,
          "protagonist_body": 5.0, "character_body": 3.0, "threat_crowd": 3.0, "threat_body": 2.5, "key_object": 2.0}
SC = 4  # cost map at 1/4 resolution


def cost_map(im, protect, crop):
    import numpy as np, cv2
    w, h = W // SC, H // SC
    g = cv2.cvtColor(np.asarray(im.convert("RGB")), cv2.COLOR_RGB2GRAY)
    edges = cv2.Canny(cv2.GaussianBlur(g, (5, 5), 0), 60, 150).astype("float32") / 255.0
    busy = cv2.resize(cv2.blur(edges, (31, 31)), (w, h), interpolation=cv2.INTER_AREA)
    c = 0.6 * busy  # busy detail: text reads worse there
    boxes = []
    if protect:
        (bw, bh, s, x0, y0) = crop
        for it in protect:
            lbl = it.get("label", "")
            wgt = WEIGHT.get(lbl, 2.0)
            y1, x1, y2, x2 = it["box_2d"]
            X1, X2 = x1 / 1000 * bw * s - x0, x2 / 1000 * bw * s - x0
            Y1, Y2 = y1 / 1000 * bh * s - y0, y2 / 1000 * bh * s - y0
            pad = 0.12 * max(X2 - X1, Y2 - Y1) + (14 if "face" in lbl else 6)  # breathing room
            boxes.append((lbl, X1, Y1, X2, Y2))
            a, b = int(max(0, (X1 - pad) / SC)), int(min(w, (X2 + pad) / SC + 1))
            cc, d = int(max(0, (Y1 - pad) / SC)), int(min(h, (Y2 + pad) / SC + 1))
            if b > a and d > cc:
                c[cc:d, a:b] = np.maximum(c[cc:d, a:b], wgt)
    else:
        # fallback: round outlined heads (white faces / grey-green zombie heads) count as faces
        circles = cv2.HoughCircles(cv2.medianBlur(g, 5), cv2.HOUGH_GRADIENT, dp=1.3, minDist=30, param1=140, param2=48, minRadius=14, maxRadius=170)
        for (cx, cy, r) in (circles[0] if circles is not None else []):
            boxes.append(("face?", cx - r, cy - r, cx + r, cy + r))
            a, b = int(max(0, (cx - 1.5 * r) / SC)), int(min(w, (cx + 1.5 * r) / SC + 1))
            cc, d = int(max(0, (cy - 1.5 * r) / SC)), int(min(h, (cy + 3.2 * r) / SC + 1))
            c[cc:d, a:b] = np.maximum(c[cc:d, a:b], 7.0)
    return c, boxes


def box_costs(I, bw, bh):
    """Sum of the cost map under every bw x bh box (map units) for all top-left positions (integral image)."""
    return I[bh:, bw:] - I[:-bh, bw:] - I[bh:, :-bw] + I[:-bh, :-bw]


def best_spot(I, lw, lh, avoid=None, prefer=None, near=None, step=2):
    """Lowest-cost top-left (px) for a lw x lh px block. avoid = px box to keep clear of; prefer = side to lean to
    (variety); near = px box the block should sit next to (the label by the headline)."""
    import numpy as np
    bw, bh = max(1, int(round(lw / SC))), max(1, int(round(lh / SC)))
    mh, mw = I.shape[0] - 1, I.shape[1] - 1
    m = int(14 / SC)
    if bw + 2 * m >= mw or bh + 2 * m >= mh:
        return None
    C = box_costs(I, bw, bh)
    ys, xs = np.mgrid[0:C.shape[0], 0:C.shape[1]]
    pen = np.zeros_like(C)
    pen[(ys < m) | (xs < m) | (ys > C.shape[0] - 1 - m) | (xs > C.shape[1] - 1 - m)] = 1e9  # inside the frame
    bx0, by0 = (W - 190) / SC, (H - 70) / SC  # YouTube duration badge (bottom-right) stays clear
    pen[((xs + bw) > bx0) & ((ys + bh) > by0)] = 1e9
    if avoid is not None:
        a0, b0, a1, b1 = [v / SC for v in avoid]
        gp = 12 / SC
        pen[(xs < a1 + gp) & (xs + bw > a0 - gp) & (ys < b1 + gp) & (ys + bh > b0 - gp)] = 1e9
    area = bw * bh
    if prefer:  # gentle lean to the requested side, never stronger than a little overlap
        cx, cy = (xs + bw / 2) / mw, (ys + bh / 2) / mh
        lean = {"left": cx, "right": 1 - cx, "top": cy, "bottom": 1 - cy}.get(prefer)
        if lean is not None:
            pen = pen + 0.25 * area * lean
    if near is not None:  # as close as possible to that block
        n0, m0, n1, m1 = [v / SC for v in near]
        dx = np.maximum(0, np.maximum(n0 - (xs + bw), xs - n1))
        dy = np.maximum(0, np.maximum(m0 - (ys + bh), ys - m1))
        pen = pen + 0.02 * area * (dx + dy)
    T = (C + pen)[::step, ::step]
    k = np.unravel_index(np.argmin(T), T.shape)
    y, x = k[0] * step, k[1] * step
    return x * SC, y * SC, float(C[y, x]) / area


def text_shade(im, rects):
    """Soft dark pad behind the text only (instead of darkening a whole side of the art)."""
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    for (x0, y0, x1, y1) in rects:
        d.rounded_rectangle([x0 - 10, y0 - 6, x1 + 10, y1 + 6], radius=40, fill=150)
    m = m.filter(ImageFilter.GaussianBlur(38))
    return Image.composite(Image.new("RGB", (W, H), (8, 10, 14)), im, m)


def compose(bg, out, hook, headline, layout="left", seed=0, protect=None, debug=None):
    import numpy as np, json
    rnd = random.Random(seed)
    im0 = Image.open(bg).convert("RGB")
    s = max(W / im0.width, H / im0.height)
    im = im0.resize((int(im0.width * s + 0.5), int(im0.height * s + 0.5)), Image.LANCZOS)
    x0, y0 = (im.width - W) // 2, (im.height - H) // 2
    im = im.crop((x0, y0, x0 + W, y0 + H))
    items = json.load(open(protect, encoding="utf8")).get("items", []) if protect else None
    cmap, boxes = cost_map(im, items, (im0.width, im0.height, s, x0, y0))
    I = np.pad(cmap, ((1, 0), (1, 0))).cumsum(0).cumsum(1)

    side = layout.split("_")[0]
    under = layout.endswith("_under")
    hook = hook.upper().rstrip(".")
    head = headline.upper()
    hook_tilt = 0 if (not under and rnd.random() < 0.5) else rnd.choice([-5, -4, -3, 3, 4])
    head_tilt = rnd.choice([0, 0, -2, 2, -3])

    # headline: every wrap (1-3 lines) and size (big -> still readable on a phone); the least covering spot wins,
    # a bigger headline only when it covers (almost) nothing more than a smaller one
    best = None
    # 4 lines only for a long headline (4+ words, H2-E032 "YOU'RE SPECIAL FORCE COMMANDO", 2026-11-09): stacks narrow enough for one side
    # never a 4-line stack with a 1-2 letter line ("YOU'RE / A / NAVY / SEAL", owner 2026-11-26 on H2-E040 B/E): such a headline stays at 1-3 lines
    stacks = {(tuple(head.split()) if len(head.split()) == 4 else tuple(wrap(head, 4))) if n == 4 else tuple(wrap(head, n)) for n in ((1, 2, 3, 4) if len(head.split()) >= 4 else (1, 2, 3))}
    stacks = {l for l in stacks if len(l) < 4 or min(len(w) for w in l) > 2}
    for lines in stacks:
        for size in range(176, 79, -8):
            f = font(size)
            sw = max(4, int(size * 0.085))
            hl, hm = headline_layer(list(lines), f, sw, int(size * 1.02), "right" if side == "right" else "left", head_tilt)
            bw_, bh_ = hl.width - 2 * hm, hl.height - 2 * hm
            if bw_ > W - 2 * PAD or bh_ > H * 0.62:
                continue
            spot = best_spot(I, bw_, bh_, prefer=side)
            if not spot:
                continue
            x, y, c = spot
            score = c * 6.0 - size * 0.022 - (0.15 if len(lines) == 2 else 0)
            if best is None or score < best[0]:
                best = (score, hl, hm, x, y, c, size, lines)
    _, hl, hm, hx, hy, hcost, hsize, hlines = best
    hbox = (hx, hy, hx + hl.width - 2 * hm, hy + hl.height - 2 * hm)

    # hook label: the biggest size that sits on (almost) nothing important right by the headline; when even the smallest
    # covers something, the least covering one wins. A hook of 3+ words may also break into two balanced lines (owner
    # 2026-10-24): a compact block fits beside the figures at a bigger, phone-readable size; same size → one line wins
    texts = [(1, hook)]
    if len(hook.split()) >= 3:
        texts.append((2, "\n".join(wrap_n(hook, 2))))
    cands = []
    for n, txt in texts:
        sizes = [70, 64, 58, 52, 46, 40] if under else [64, 58, 52, 46, 40]
        # two lines (owner 2026-10-24): letters at most 60 % of the headline's, so the label never competes with the title
        for size in ([z for z in [64, 58, 52, 48, 44, 40] if z <= hsize * 0.6] or [40] if n == 2 else sizes):
            lab = label_layer(txt, size, hook_tilt)
            spot = best_spot(I, lab.width - 40, lab.height - 40, avoid=hbox, near=hbox, prefer=side)
            if spot:
                cands.append((size, -n, lab) + spot)
    clear = [c for c in cands if c[5] < 0.9]
    size_, neg_n, lab, lx, ly, lcost = (max(clear, key=lambda c: (c[0], c[1])) if clear else min(cands, key=lambda c: c[5]))
    lbox = (lx, ly, lx + lab.width - 40, ly + lab.height - 40)

    im = text_shade(im, [hbox, lbox]).convert("RGBA")
    im.alpha_composite(hl, (int(hx - hm), int(hy - hm)))
    im.alpha_composite(lab, (int(lx - 20), int(ly - 20)))
    im.convert("RGB").save(out, quality=92)

    def covered(prefix):  # share of those boxes' area that sits under the lettering
        tot = hit = 0.0
        for (l, a0, b0, a1, b1) in boxes:
            if not (l or "").startswith(prefix):
                continue
            tot += max(0, a1 - a0) * max(0, b1 - b0)
            for (c0, d0, c1, d1) in (hbox, lbox):
                hit += max(0, min(a1, c1) - max(a0, c0)) * max(0, min(b1, d1) - max(b0, d0))
        return round(hit / tot, 3) if tot else 0.0
    rep = {"protagonist_face": covered("protagonist_face"), "protagonist": covered("protagonist"), "threat": covered("threat"),
           "headline_px": hsize, "lines": len(hlines), "hook_px": size_, "hook_lines": -neg_n, "detector": "marked" if items is not None else "local"}
    if debug:
        dbg = Image.open(out).convert("RGB")
        dd = ImageDraw.Draw(dbg)
        for (l, a0, b0, a1, b1) in boxes:
            dd.rectangle([a0, b0, a1, b1], outline=(255, 60, 60) if "protagonist" in (l or "") else (60, 255, 120), width=3)
        for bx in (hbox, lbox):
            dd.rectangle(bx, outline=(255, 230, 0), width=3)
        dbg.save(debug, quality=85)
    print(json.dumps(rep))
    return rep


def preview(out, files):
    big = [Image.open(f).convert("RGB").resize((640, 360), Image.LANCZOS) for f in files]
    small = [Image.open(f).convert("RGB").resize((246, 138), Image.LANCZOS) for f in files]
    # three per row (more than three variants wrap onto further rows)
    cols, rows = min(3, len(files)), (len(files) + 2) // 3
    RH = 360 + 40 + 138 + 40
    sheet = Image.new("RGB", (cols * 660 + 20, rows * RH), (24, 24, 26))
    d = ImageDraw.Draw(sheet)
    for i, (b, s) in enumerate(zip(big, small)):
        x, y = 20 + (i % 3) * 660, (i // 3) * RH
        sheet.paste(b, (x, y + 20))
        sheet.paste(s, (x, y + 400))
        d.text((x + 260, y + 460), chr(65 + i) + "  (phone feed size)", fill=(200, 200, 200), font=font(18))
    sheet.save(out, quality=90)


def grid(bg, out):
    """The art with a 0–1000 coordinate grid (x across, y down — the box_2d units of protect.json), for Claude to mark the
    keep-clear boxes by eye (owner 2026-10-25: Claude marks them itself, no outside vision model)."""
    im = Image.open(bg).convert("RGB").resize((1000, 558))
    d = ImageDraw.Draw(im)
    for i in range(0, 1001, 50):
        x = min(999, i)
        y = min(557, int(i * 0.558))
        major = i % 100 == 0
        d.line([(x, 0), (x, 557)], fill=(255, 230, 0) if major else (150, 140, 40), width=1)
        d.line([(0, y), (999, y)], fill=(255, 230, 0) if major else (150, 140, 40), width=1)
        if major:
            d.text((x + 2, 2), str(i), fill=(255, 255, 0))
            d.text((2, y + 2), str(i), fill=(255, 255, 0))
    im.save(out, quality=85)


if __name__ == "__main__":
    if sys.argv[1] == "--preview":
        preview(sys.argv[2], sys.argv[3:])
        sys.exit(0)
    if sys.argv[1] == "--grid":
        grid(sys.argv[2], sys.argv[3])
        sys.exit(0)
    ap = argparse.ArgumentParser()
    ap.add_argument("bg")
    ap.add_argument("out")
    ap.add_argument("--hook", required=True)
    ap.add_argument("--headline", required=True)
    ap.add_argument("--layout", default="left", choices=LAYOUTS)
    ap.add_argument("--side", default=None)  # legacy: --side right = layout right
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--protect", default=None)  # vision boxes json (thumbnail.mjs); else the local detector
    ap.add_argument("--debug", default=None)    # write a copy with the keep-clear boxes drawn
    a = ap.parse_args()
    compose(a.bg, a.out, a.hook, a.headline, a.side or a.layout, a.seed, a.protect, a.debug)
