"""Compose grayscale depth-tested hand projections into labelled inspection pages."""
from pathlib import Path
import json
import sys
from PIL import Image, ImageDraw, ImageFont, ImageOps

BG = "#0d1925"
FG = "#eef4f9"
DIM = "#abc1cd"
INK = "#162735"
LINE = "#65859a"
ACCENT = "#67d7c3"


def font(size, bold=False):
    for name in (["segoeuib.ttf", "DejaVuSans-Bold.ttf"] if bold else ["segoeui.ttf", "DejaVuSans.ttf"]):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default(size=size)


title, name, note, small = font(32, True), font(19, True), font(16), font(14, True)


def tile(raw, side, meta, dead):
    mask = Image.frombytes("L", (side, side), raw)
    if not mask.getbbox() or sum(mask.histogram()[1:]) != meta["pixels"]:
        raise ValueError("Inconsistent projected hand area")
    hand = ImageOps.colorize(mask, "#212c35", "#c4deb4" if dead else "#ffead5")
    base = Image.new("RGB", mask.size, INK)
    ImageDraw.Draw(base).line(meta["axis"], fill=LINE, width=5)
    base.paste(hand, mask=mask.point(lambda x: 255 if x else 0))
    return base.resize((116, 116), Image.Resampling.LANCZOS)


def compose(page, visible, raw, size, output):
    width, height = 514, 320
    image = Image.new("RGB", (width*3+32, height*8+119), BG)
    draw = ImageDraw.Draw(image)
    draw.text((24, 13), "H3   /   Bàn tay theo clip", FG, font=title)
    draw.text((image.width-24, 18), f"RIG D     /     {page:02}", ACCENT, font=name, anchor="ra")
    draw.text((24, 62), "Trên  91%     ·     Dưới  109%         |         Góc trước  L, R     ·     Góc bên  L, R         |         Đường xanh hướng về khuỷu tay", DIM, font=note)
    if len(raw) != len(visible)*8*size**2:
        raise ValueError("Unexpected page length")
    pos = 0
    for i, row in enumerate(visible):
        x, y = 22 + i%3*width, 101 + i//3*height
        draw.text((x, y), row["name"], FG, font=name)
        draw.text((x+488, y+3), f'{row["phase"]:.0%}', ACCENT, font=note, anchor="ra")
        flags = []
        for j, rig in enumerate(row["rigs"]):
            for k, meta in enumerate(rig["projections"]):
                if meta["pixels"] < .03*size*size:
                    flags.append("small")
                preview = tile(raw[pos:pos+size**2], size, meta, row["zombie"])
                pos += size**2
                image.paste(preview, (x+k*120+(8 if k>1 else 0), y+32+j*120))
            if max(rig["bends"]) > 75:
                flags.append("bend")
        row["flags"] = sorted(set(flags))
        shapes = [" / ".join(r["shapes"].values()) for r in row["rigs"]]
        tags = shapes[0] if shapes[0]==shapes[1] else "    ·    ".join(shapes)
        draw.text((x, y+276), tags, DIM, font=note)
        angles = row["rigs"][0]["bends"]
        draw.text((x+486, y+277), f'{angles[0]:.0f}°    {angles[1]:.0f}°', "#fabb79" if flags else ACCENT, font=small, anchor="ra")
    file = output / f"hands-{page:02}.jpg"
    image.crop((0, 0, image.width, 106+((len(visible)+2)//3)*height)).save(file, quality=93, subsampling=0)
    with Image.open(file) as result:
        result.load()


def compose_all(source, output):
    index = json.loads((source / "index.json").read_text(encoding="utf8"))
    rows = index["rows"]
    for page in range(1, rows[-1]["page"]+1):
        subset = [r for r in rows if r["page"] == page]
        compose(page, subset, (source / f"{page}.raw").read_bytes(), index["size"], output)
    index["images"] = len(rows)*8
    index["flagged"] = [r["name"] for r in rows if r["flags"]]
    (output / "index.json").write_text(json.dumps(index, indent=1), encoding="utf8")


if __name__ == "__main__":
    compose_all(Path(sys.argv[1]), Path(sys.argv[2]))
