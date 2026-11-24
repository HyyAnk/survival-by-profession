"""H2 climb pass (2026-11-24): measure an obstacle a figure can cross / climb (a fence, wall, gate, barrier, sill, roof edge, crate, car,
pipe, rope, ladder) into plates_meta[plate].obstacles — like plate_zoom.py for doors (guide/climbing.md "Measuring").
    python pipeline/h2/obstacle_zoom.py <ep dir> <plate> x0,y0,x1,y1 <out.png> [--line x,y,x,y] [--top x,y,x,y] [--name n]
        [--kind wall] [--w units] [--see mesh|bars|none] [--step 10] [--write] [--also plate2,plate3]
The plate is placed as the stage shows it (cover 1935x1080, shifted -7.5 px), the region enlarged to ~1400 px with a grid every `step`
px; the plate's measured obstacles are drawn (thin), the new one on top: the FOOT line green (where it stands on the ground: line[0]
under top[0]), the painted TOP edge magenta, the uprights between their ends. It prints the height at both ends in figure units (100 =
a person, from plates_meta.ground) and the entry; --write stores it in plates_meta.json (and in each --also plate: the light variants
of the same camera get the same obstacles)."""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

a = sys.argv[1:]
if len(a) < 4:
    print(__doc__); sys.exit(1)
ep, plate, box, out = a[0], a[1], [float(v) for v in a[2].split(",")], a[3]
opt = {}
i = 4
while i < len(a):
    if a[i] == "--write": opt["write"] = True; i += 1
    elif a[i].startswith("--") and i + 1 < len(a): opt[a[i][2:]] = a[i + 1]; i += 2
    else: i += 1
step = int(opt.get("step", 10))
pts = lambda s: [[float(v) for v in s.split(",")[j:j + 2]] for j in range(0, 4, 2)] if s else None
line, top = pts(opt.get("line")), pts(opt.get("top"))
meta_p = os.path.join(ep, "h2", "plates_meta.json")
meta = json.load(open(meta_p, encoding="utf8"))
pm = meta.get(plate, {})
g = pm.get("ground") or [[540, 160], [1080, 330]]
def px_at(y):  # figure height (px) for a foot at y
    (y0, h0), (y1, h1) = g
    return max(20.0, h0 + (y - y0) * (h1 - h0) / ((y1 - y0) or 1))
try: font = ImageFont.truetype("arialbd.ttf", 18)
except OSError: font = ImageFont.load_default()
im = Image.open(os.path.join(ep, "h2", "plates", plate + ".jpg")).convert("RGB").resize((1935, 1080), Image.LANCZOS).crop((7, 0, 1927, 1080))
x0, y0, x1, y1 = box
k = 1400 / (x1 - x0)
z = im.crop((int(x0), int(y0), int(x1), int(y1))).resize((int((x1 - x0) * k), int((y1 - y0) * k)), Image.LANCZOS)
d = ImageDraw.Draw(z)
P = lambda x, y: ((x - x0) * k, (y - y0) * k)
gx = int(x0 // step * step)
while gx <= x1:
    major = gx % (2 * step) == 0
    d.line([P(gx, y0), P(gx, y1)], fill=(255, 230, 0) if major else (150, 135, 0), width=1)
    if major: d.text((P(gx, y0)[0] + 2, 2), str(gx), fill=(255, 230, 0), font=font, stroke_width=2, stroke_fill=(0, 0, 0))
    gx += step
gy = int(y0 // step * step)
while gy <= y1:
    major = gy % (2 * step) == 0
    d.line([P(x0, gy), P(x1, gy)], fill=(0, 230, 255) if major else (0, 135, 150), width=1)
    if major: d.text((2, P(x0, gy)[1] + 2), str(gy), fill=(0, 230, 255), font=font, stroke_width=2, stroke_fill=(0, 0, 0))
    gy += step
def draw_ob(L, T, wd, name=None):
    d.line([P(*L[0]), P(*L[1])], fill=(40, 220, 90), width=wd)
    d.line([P(*T[0]), P(*T[1])], fill=(255, 0, 255), width=wd)
    for j in (0, 1): d.line([P(*L[j]), P(*T[j])], fill=(255, 255, 255), width=1)
    if name: d.text((P(*T[0])[0] + 4, P(*T[0])[1] - 22), name, fill=(255, 0, 255), font=font, stroke_width=2, stroke_fill=(0, 0, 0))
for nm, ob in (pm.get("obstacles") or {}).items():
    if ob.get("line") and ob.get("top") and nm != opt.get("name"): draw_ob(ob["line"], ob["top"], 1, nm)
if line and top:
    draw_ob(line, top, 3, opt.get("name"))
    hs = [(line[j][1] - top[j][1]) / px_at(line[j][1]) * 100 for j in (0, 1)]
    print(f"height: {hs[0]:.1f} / {hs[1]:.1f} figure units at the two ends (100 = a person; ground {g})")
    ent = {"kind": opt.get("kind", "wall"), "line": [[round(v, 1) for v in p] for p in line], "top": [[round(v, 1) for v in p] for p in top], "h": round((hs[0] + hs[1]) / 2, 1)}
    if "w" in opt: ent["w"] = float(opt["w"])
    if opt.get("see") == "none": ent["see_through"] = False
    elif opt.get("see"): ent["see_through"] = opt["see"]
    print(json.dumps({opt.get("name", "obstacle"): ent}))
    if opt.get("write"):
        if not opt.get("name"): print("--write needs --name"); sys.exit(1)
        for p2 in [plate] + [x for x in opt.get("also", "").split(",") if x]:
            meta.setdefault(p2, {}).setdefault("obstacles", {})[opt["name"]] = ent
        with open(meta_p, "w", encoding="utf8", newline="\n") as fh: json.dump(meta, fh, indent=2, ensure_ascii=False)
        print("written to", meta_p)
z.save(out)
print(out)
