# H3 wardrobe sheet: draws every entry of channel/h3/wardrobe.json (each job's protagonist, the stock side
# characters) with the rig-D blocks that exist today, and lists what is still missing.
#
#   python pipeline/h3/wardrobe_sheet.py [--no-render]
#
# Writes the stage episodes/_h3_wardrobe (cast.json, scene.json, world.json), builds + snapshots it and
# composes episodes/_h3_wardrobe/wardrobe_jobs.jpg + wardrobe_extras.jpg (figure, name, fit, missing blocks).
# Prints the gap list: missing block -> the entries that wait for it. --no-render: table checks + gap list only.
import json
import os
import shutil
import subprocess
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
STAGE = os.path.join(REPO, "episodes", "_h3_wardrobe")
WORLD = os.path.join(REPO, "episodes", "_h3_rig3_armpit", "world.json")  # the plain studio hall
CAST_KEYS = {"hair", "hairColor", "cap", "helmet", "visor", "goggles", "hardhat", "glasses", "scarf", "collar", "pack", "beanie", "bobble", "peakedCap", "chefHat", "beard", "beardColor", "lanyard", "badge", "towel", "stole", "apron", "dress", "suit", "hat", "hatKind", "hijab", "veil", "shirt", "sleeves", "hoodie", "coat", "jacket", "robe", "trousers", "overalls", "vest", "tie", "backpack", "shield", "pistol", "shoes", "zombie", "hands"}
PER_ROW = 5
SPACING, CAM_Z, FOV = 0.85, 4.3, 36
FIT = {"exact": ("đúng", (120, 215, 130)), "close": ("gần đúng", (235, 190, 90)), "stand_in": ("tạm thay", (240, 120, 105))}


def load():
    with open(os.path.join(REPO, "channel", "h3", "wardrobe.json"), encoding="utf-8") as f:
        table = json.load(f)
    known = table["blocks"]["missing"]
    for group in ("jobs", "extras"):
        for e in table[group]:
            bad = set(e["cast"]) - CAST_KEYS
            if bad:
                sys.exit(f"wardrobe.json: {e['id']}: cast keys the rig does not have: {sorted(bad)}")
            for m in e.get("missing", []):
                if m not in known:
                    sys.exit(f"wardrobe.json: {e['id']}: missing block \"{m}\" is not listed in blocks.missing")
            if e["fit"] not in FIT:
                sys.exit(f"wardrobe.json: {e['id']}: fit \"{e['fit']}\"")
            if e["fit"] == "exact" and e.get("missing"):
                sys.exit(f"wardrobe.json: {e['id']}: fit exact with missing blocks")
    return table


def rows(table):
    out = []
    for group in ("jobs", "extras"):
        entries = table[group]
        for i in range(0, len(entries), PER_ROW):
            out.append((group, entries[i:i + PER_ROW]))
    return out


def col_x(entries, i):
    """where figure i of a row stands (metres); a row that ends with a shield bearer moves left to keep the shield in frame"""
    return (i - (len(entries) - 1) / 2) * SPACING - (0.3 if entries[-1]["cast"].get("shield") else 0.0)


def write_stage(table):
    os.makedirs(STAGE, exist_ok=True)
    shutil.copyfile(WORLD, os.path.join(STAGE, "world.json"))
    cast, actors, shots = {}, {}, []
    for k, (group, entries) in enumerate(rows(table)):
        shots.append({"t0": k, "t1": k + 1, "fov": FOV, "pos0": [0, 1.0, CAM_Z], "pos1": [0, 1.0, CAM_Z], "look0": [0, 0.93, 0], "look1": [0, 0.93, 0], "ease": "linear"})
        for i, e in enumerate(entries):
            key = f"{group[0]}_{e['id']}"
            x = col_x(entries, i)
            cast[key] = {"rig": "d", "height": 1, "expr": "focused" if group == "jobs" else "calm", **e["cast"]}
            actors[key] = {"capsule": False, "noWorldCollider": True, "showAt": k, "hideAt": k + 1,
                           "tracks": [{"t0": 0, "t1": len(rows(table)), "action": "pose", "pos": [round(x, 3), 0], "yaw": 0.3, "pose": {}}]}
    n = len(shots)
    with open(os.path.join(STAGE, "cast.json"), "w", encoding="utf-8") as f:
        json.dump({"actors": cast}, f, indent=2)
    with open(os.path.join(STAGE, "scene.json"), "w", encoding="utf-8") as f:
        json.dump({"title": "wardrobe", "duration": n, "capsuleRadius": 0.2, "audio": {}, "camera": {"fov": FOV, "shots": shots}, "actors": actors}, f, indent=2)
    return n


def render(n):
    node = shutil.which("node") or "node"
    rel = os.path.relpath(STAGE, REPO)
    subprocess.run([node, "pipeline/h3/build.mjs", rel, "--skip-check"], cwd=REPO, check=True, stdout=subprocess.DEVNULL)
    subprocess.run([node, "pipeline/h3/snapshot.mjs", rel, "--at", ",".join(str(k + 0.5) for k in range(n))], cwd=REPO, check=True, stdout=subprocess.DEVNULL)


def sheets(table):
    import glob
    import math
    from PIL import Image, ImageDraw, ImageFont

    def font(size, bold=False):
        for name in (("segoeuib.ttf", "arialbd.ttf") if bold else ("segoeui.ttf", "arial.ttf")):
            try:
                return ImageFont.truetype(os.path.join(os.environ.get("WINDIR", "C:/Windows"), "Fonts", name), size)
            except OSError:
                continue
        return ImageFont.load_default()

    f_name, f_fit, f_miss = font(30, True), font(24, True), font(21)
    half = CAM_Z * math.tan(math.radians(FOV / 2)) * 16 / 9  # half the picture's width at the figures, metres
    vi = {k: v.get("vi", k) for k, v in table["blocks"]["missing"].items()}
    out = {}
    for k, (group, entries) in enumerate(rows(table)):
        frame = Image.open(glob.glob(os.path.join(STAGE, "snapshots", f"frame-{k:02d}-*.png"))[0]).convert("RGB")
        W, H = frame.size
        top = int(H * 0.08)
        band = 230
        tile = Image.new("RGB", (W, H - top + band), (22, 24, 28))
        tile.paste(frame.crop((0, top, W, H)), (0, 0))
        dr = ImageDraw.Draw(tile)
        for i, e in enumerate(entries):
            cx = W * (0.5 + col_x(entries, i) / (2 * half))
            y = H - top + 14
            col = W * SPACING / (2 * half) - 16  # a long name is set smaller, so it stays inside its column
            size = 30
            while size > 16 and dr.textlength(e["label_vi"], font=font(size, True)) > col:
                size -= 1
            dr.text((cx, y + (30 - size) // 2), e["label_vi"], font=font(size, True), fill=(238, 238, 234), anchor="ma")
            word, colour = FIT[e["fit"]]
            dr.text((cx, y + 42), word, font=f_fit, fill=colour, anchor="ma")
            for j, m in enumerate(e.get("missing", [])[:4]):
                dr.text((cx, y + 80 + j * 27), "thiếu: " + vi[m], font=f_miss, fill=(170, 176, 186), anchor="ma")
        out.setdefault(group, []).append(tile)
    paths = []
    for group, tiles in out.items():
        sheet = Image.new("RGB", (tiles[0].size[0], sum(t.size[1] for t in tiles)), (22, 24, 28))
        y = 0
        for t in tiles:
            sheet.paste(t, (0, y))
            y += t.size[1]
        path = os.path.join(STAGE, f"wardrobe_{group}.jpg")
        sheet.save(path, quality=90)
        paths.append(path)
    return paths


def gaps(table):
    need = {}
    for group in ("jobs", "extras"):
        for e in table[group]:
            for m in e.get("missing", []):
                need.setdefault(m, {"jobs": [], "extras": []})[group].append(e["label"])
    print("\nMissing blocks (most wanted first; jobs count double):")
    for m, who in sorted(need.items(), key=lambda kv: -(2 * len(kv[1]["jobs"]) + len(kv[1]["extras"]))):
        b = table["blocks"]["missing"][m]
        print(f"  {m:17s} {b['kind']:9s} jobs {len(who['jobs'])}: {', '.join(who['jobs']) or '-'} | side {len(who['extras'])}: {', '.join(who['extras']) or '-'}")
    unused = [m for m in table["blocks"]["missing"] if m not in need]
    print("  listed, no entry waits for it yet:", ", ".join(unused) or "-")
    fits = {}
    for group in ("jobs", "extras"):
        for e in table[group]:
            fits.setdefault((group, e["fit"]), []).append(e["label"])
    for (group, fit), names in sorted(fits.items()):
        print(f"  {group} {fit}: {len(names)} ({', '.join(names)})")


if __name__ == "__main__":
    table = load()
    if "--no-render" not in sys.argv:
        n = write_stage(table)
        render(n)
        for p in sheets(table):
            print("[WARDROBE]", p)
    gaps(table)
