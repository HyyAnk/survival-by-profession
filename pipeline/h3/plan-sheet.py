"""Building plan sheet (docs/h3-hero-sets.md "Building plans"): a top view of a canon plan for the owner to approve.

    python pipeline/h3/plan-sheet.py <plan.json> <out.png> [--scenes <h3 dir>]

Rooms with their names, doors (shut = dark, open = gap), windows, marks, the shell outline (the atlas building) and,
with --scenes, which rooms each compiled stage shows (one colour band per stage).
"""
import json, sys, os, glob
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
    x0, x1, z0, z1 = min(xs) - 6, max(xs) + 6, min(zs) - 9, max(zs) + 6
    S = min(22, 3800 / max(x1-x0, z1-z0))
    W, H = int((x1 - x0) * S), int((z1 - z0) * S) + 60
    img = Image.new("RGB", (W, H), "#f3efe6")
    d = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("arial.ttf", 15); small = ImageFont.truetype("arial.ttf", 11); big = ImageFont.truetype("arialbd.ttf", 20)
    except OSError:
        font = small = big = ImageFont.load_default()
    P = lambda x, z: ((x - x0) * S, (z - z0) * S + 60)
    poly = (plan.get("shell") or {}).get("poly")
    if poly:
        d.polygon([P(x, z) for x, z in poly], outline="#b9a98c", fill="#ebe4d6")
    FILL = {"lobby": "#d9e6ef", "corridor": "#e6e1d3", "custody": "#efd9d4", "cells": "#e8cfc8", "control": "#d8ecd9", "hall": "#e2dcef", "garage": "#dddddd"}
    for building in (plan.get("campus") or {}).get("buildings", []):
        a, b, c, e = building["rect"]
        d.rectangle([P(a-.16,b-.16),P(c+.16,e+.16)], outline="#967948", width=2)
        d.text(P(a,b-.5), building["id"], fill="#755624", font=small, anchor="lm")
    FILL.update({"tunnel":"#cfd7de", "grounds":"#d5e6cc", "deck":"#cee0e7", "cabin":"#d9e4f2"})
    for r in rooms:
        a, b, c, e = r["rect"]
        d.rectangle([P(a, b), P(c, e)], fill=FILL.get(r["kind"], "#fbf8f1"), outline="#2b2b2b", width=3)
        cx, cz = P((a + c) / 2, (b + e) / 2)
        d.text((cx, cz - 9), r["name"], fill="#1d1d1d", font=font, anchor="mm")
        d.text((cx, cz + 9), f'{r["id"]} · {c - a:.1f} × {e - b:.1f} m', fill="#6b6b6b", font=small, anchor="mm")
    byId = {r["id"]: r for r in rooms}
    for w in plan.get("windows", []):
        if w["room"] not in byId: continue
        r = byId[w["room"]]
        x0,z0,x1,z1 = r["rect"]
        wall = w.get("wall","back")
        lo,hi = w["x"] - w["w"]/2,w["x"] + w["w"]/2
        if wall in ("left","right"):
            x = x0 if wall == "left" else x1
            segment = [P(x,lo),P(x,hi)]
        else:
            z = z0 if wall == "back" else z1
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
                at = dr.get("at") if dr.get("at") not in (None, 0) else (r[0] + r[2]) / 2
                seg = [P(at - w / 2, r[3]), P(at + w / 2, r[3])]
            else:
                at = dr.get("at") or 0
                seg = [P(at - w / 2, r[1]), P(at + w / 2, r[1])]
        else:
            L = side_line(A, B)
            if not L: continue
            ax, line, s0, s1 = L
            at = dr.get("at") if dr.get("at") is not None and s0 + 0.6 < dr["at"] < s1 - 0.6 else (s0 + s1) / 2
            seg = [P(at - w / 2, line), P(at + w / 2, line)] if ax == "x" else [P(line, at - w / 2), P(line, at + w / 2)]
        d.line(seg, fill=col, width=8)
        mx, my = (seg[0][0] + seg[1][0]) / 2, (seg[0][1] + seg[1][1]) / 2
        d.text((mx + 4, my + 6), dr["id"], fill=col, font=small)
    d.text((12, 10), f'{plan.get("category")} · {plan.get("site")} · {plan["size"][0]} × {plan["size"][1]} m · level {level}', fill="#1d1d1d", font=big)
    d.text((12, 36), "red = shut door · green = open · blue = window · street at the top (entrance at x = 0) · beige = atlas footprint", fill="#555", font=small)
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
    return img


for index, floor in enumerate(plan["floors"]):
    image = draw_floor(floor)
    output = out if not index else f"{os.path.splitext(out)[0]}-level-{floor['level']}.png"
    image.save(output)
