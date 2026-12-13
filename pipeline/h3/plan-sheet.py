"""Building plan sheet (docs/h3-hero-sets.md "Building plans"): a top view of a canon plan for the owner to approve.

    python pipeline/h3/plan-sheet.py <plan.json> <out.png> [--scenes <h3 dir>]

Rooms with their names, doors (shut = dark, open = gap), windows, marks, the shell outline (the atlas building) and,
with --scenes, which rooms each compiled stage shows (one colour band per stage).
"""
import json, sys, os
from PIL import Image, ImageDraw, ImageFont

args = sys.argv[1:]
if len(args) < 2:
    sys.exit(__doc__)
src, out = args[0], args[1]
scenes_dir = args[args.index("--scenes") + 1] if "--scenes" in args else None
doc = json.load(open(src, encoding="utf-8"))
plan = doc.get("plan", doc)
def draw_floor(floor):
    rooms = floor["rooms"]
    level = floor["level"]
    xs = [v for r in rooms for v in (r["rect"][0], r["rect"][2])]
    zs = [v for r in rooms for v in (r["rect"][1], r["rect"][3])]
    x0, x1, z0, z1 = min(xs) - 1.5, max(xs) + 1.5, min(zs) - 1.75, max(zs) + 1.25
    S = min(48, 3800 / max(x1-x0, z1-z0))
    W, H = max(640, int((x1 - x0) * S)), int((z1 - z0) * S) + 60
    x0 -= (W / S - (x1 - x0)) / 2
    img = Image.new("RGB", (W, H), "#f3efe6")
    d = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("arial.ttf", 15); small = ImageFont.truetype("arial.ttf", 11); big = ImageFont.truetype("arialbd.ttf", 20)
    except OSError:
        font = small = big = ImageFont.load_default()
    # Keep the plan origin fixed while iterating over room and window coordinates.
    def P(x, z):
        return ((x - x0) * S, (z - z0) * S + 60)
    poly = (plan.get("shell") or {}).get("poly")
    if poly:
        d.polygon([P(x, z) for x, z in poly], outline="#b9a98c", fill="#ebe4d6")
    FILL = {"lobby": "#d9e6ef", "corridor": "#e6e1d3", "custody": "#efd9d4", "cells": "#e8cfc8", "control": "#d8ecd9", "hall": "#e2dcef", "garage": "#dddddd"}
    for building in (plan.get("campus") or {}).get("buildings", []):
        a, b, c, e = building["rect"]
        d.rectangle([P(a-.16,b-.16),P(c+.16,e+.16)], outline="#967948", width=2)
        d.text(P(a,b-.5), building["id"], fill="#755624", font=small, anchor="lm")
    FILL.update({"tunnel":"#cfd7de", "grounds":"#d5e6cc", "deck":"#cee0e7", "cabin":"#d9e4f2"})
    def label(text, x, y, width, face, ink):
        if d.textlength(text, font=face) > width:
            while text and d.textlength(text + "…", font=face) > width:
                text = text[:-1]
            text += "…"
        d.text((x, y), text, fill=ink, font=face, anchor="mm")

    for r in rooms:
        a, b, c, e = r["rect"]
        d.rectangle([P(a, b), P(c, e)], fill=FILL.get(r["kind"], "#fbf8f1"), outline="#2b2b2b", width=3)
        cx, cz = P((a + c) / 2, (b + e) / 2)
        label(r["name"], cx, cz - 9, (c-a)*S-10, font, "#1d1d1d")
        label(f'{r["id"]} · {c - a:.1f} × {e - b:.1f} m', cx, cz + 9, (c-a)*S-10, small, "#6b6b6b")
    byId = {r["id"]: r for r in rooms}
    for w in plan.get("windows", []):
        if w["room"] not in byId: continue
        r = byId[w["room"]]
        left, back, right, front = r["rect"]
        wall = w.get("wall","back")
        lo,hi = w["x"] - w["w"]/2,w["x"] + w["w"]/2
        if wall in ("left","right"):
            x = left if wall == "left" else right
            segment = [P(x,lo),P(x,hi)]
        else:
            z = back if wall == "back" else front
            segment = [P(lo,z),P(hi,z)]
        d.line(segment,fill="#5aa9d6",width=6)
    def side_line(A, B):
        a, b = byId.get(A), byId.get(B)
        if not a or not b:
            return None
        ar, br = a["rect"], b["rect"]
        if abs(ar[3] - br[1]) < 0.05: return ("x", ar[3], max(ar[0], br[0]), min(ar[2], br[2]))
        if abs(ar[1] - br[3]) < 0.05: return ("x", ar[1], max(ar[0], br[0]), min(ar[2], br[2]))
        if abs(ar[2] - br[0]) < 0.05: return ("z", ar[2], max(ar[1], br[1]), min(ar[3], br[3]))
        if abs(ar[0] - br[2]) < 0.05: return ("z", ar[0], max(ar[1], br[1]), min(ar[3], br[3]))
        return None
    door_key = []
    for dr in plan.get("doors", []):
        A, B = dr["between"]
        if A not in byId: continue
        w = dr.get("width", 2.4 if dr["kind"] in ("double", "roller") else 1.2)
        col = "#c0392b" if dr["state"] in ("closed", "locked") else "#27ae60"
        if B == "outside":
            r = byId[A]["rect"]
            if dr.get("wall") in ("left","right"):
                x = r[0] if dr["wall"] == "left" else r[2]
                at = dr.get("at", (r[1]+r[3])/2)
                seg = [P(x,at-w/2),P(x,at+w/2)]
            elif dr.get("wall") == "front":
                at = dr.get("at") if dr.get("at") is not None else (r[0] + r[2]) / 2
                seg = [P(at - w / 2, r[3]), P(at + w / 2, r[3])]
            else:
                at = dr["at"] if dr.get("at") is not None else (r[0] + r[2]) / 2
                seg = [P(at - w / 2, r[1]), P(at + w / 2, r[1])]
        else:
            L = side_line(A, B)
            if not L: continue
            ax, line, s0, s1 = L
            at = dr.get("at") if dr.get("at") is not None and s0 + 0.6 < dr["at"] < s1 - 0.6 else (s0 + s1) / 2
            seg = [P(at - w / 2, line), P(at + w / 2, line)] if ax == "x" else [P(line, at - w / 2), P(line, at + w / 2)]
        d.line(seg, fill=col, width=8)
        mx, my = (seg[0][0] + seg[1][0]) / 2, (seg[0][1] + seg[1][1]) / 2
        door_key.append((dr["id"], col))
        tag = str(len(door_key))
        d.ellipse((mx-10, my-10, mx+10, my+10), fill=col)
        d.text((mx, my), tag, fill="white", font=small, anchor="mm")
    d.rectangle((0, 0, W, 57), fill="#f3efe6")
    d.text((12, 10), f'{plan.get("category")} · {plan.get("site")} · {plan["size"][0]} × {plan["size"][1]} m · level {level}', fill="#1d1d1d", font=big)
    d.text((12, 36), "Red = closed · Green = open · Blue = window · Beige = site boundary", fill="#555", font=small)
    if scenes_dir:
        cols = ["#e67e22", "#8e44ad", "#16a085", "#2c3e50", "#d35400"]
        k = 0
        rep = json.load(open(os.path.join(scenes_dir, "compile_report.json"), encoding="utf-8"))
        for stg in rep.get("stages", []):
            pl = stg.get("plan") or {}
            if not pl: continue
            st = os.path.join(scenes_dir, "stages", stg["id"], "scene.json")
            for rid in pl.get("rooms", []):
                if rid not in byId: continue
                a, b, c, e = byId[rid]["rect"]
                pa, pb = P(a, b), P(c, e)
                d.rectangle([pa[0] + 6 + 5 * k, pa[1] + 6 + 5 * k, pb[0] - 6 - 5 * k, pb[1] - 6 - 5 * k], outline=cols[k % len(cols)], width=2)
            d.text((W - 360, 12 + 16 * k), f'{os.path.basename(os.path.dirname(st))}: {pl.get("room")}', fill=cols[k % len(cols)], font=font)
            k += 1
    for link in plan.get("verticalLinks", []):
        src, dst = link["between"]
        own = src if src in byId else dst if dst in byId else None
        if own:
            a, b, c, e = byId[own]["rect"]
            point = P((a+c)/2, b + 0.6 if own == src else e - 0.6)
            d.text(point, ("UP " if own == src else "DOWN ") + link["kind"], font=small, fill="#06745c", anchor="mm")
    if not door_key:
        return img
    longest = max(d.textlength(name, font=font) for name, _ in door_key)
    columns = max(1, int((W - 32) / (longest + 58)))
    rows = (len(door_key) + columns - 1) // columns
    # Number openings on the plan. Keep the full script ids out of the room labels.
    result = Image.new("RGB", (W, H + 24 + 24 * rows), "#f3efe6")
    result.paste(img)
    legend = ImageDraw.Draw(result)
    legend.line((16, H-4, W-16, H-4), fill="#b9a98c")
    for index, (name, color) in enumerate(door_key):
        x = 16 + index % columns * ((W - 32) // columns)
        y = H + 18 + index // columns * 24
        legend.text((x, y), str(index+1), fill=color, font=font, anchor="lm")
        legend.text((x+28, y), name, fill="#343637", font=font, anchor="lm")
    return result


for index, floor in enumerate(plan["floors"]):
    image = draw_floor(floor)
    output = out if not index else f"{os.path.splitext(out)[0]}-level-{floor['level']}.png"
    image.save(output)
