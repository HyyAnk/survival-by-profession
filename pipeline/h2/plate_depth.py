"""motion 28 plate parallax: a depth map per plate, calibrated to the plate's ground scale.

Run by pipeline/h2/plate-depth.mjs with the Chatterbox venv python (torch + transformers; CPU — no GPU lock needed):
    <venv python> pipeline/h2/plate_depth.py <jobs.json>
jobs.json = [{ id, img (the DISPLAYED plate: __ext.jpg when it exists), out (…__kmap.png), box: [left, top, w, h] (stage px of the
image), ground: [[y1, h1], [y2, h2]] (figure height px at two foot lines), walk: [x0, y0, x1, y1] }]
For each: Depth Anything V2 → relative inverse depth d (affine-invariant) → fit s = a·d + b on the floor rows of the walk area,
where s(y) is the ground model's figure height → s (px) per pixel → kmap PNG (8-bit grey, v = (log2(s/100) − L0) / (L1 − L0)).
Prints one JSON line per plate: { id, ok, L0, L1, w, h, fit: { a, b, rmse, n }, note? }.
"""
import json, math, sys
import numpy as np
from PIL import Image, ImageFilter

L0, L1 = -5.0, 3.0  # log2(s/100): s from ≈ 3 px (far horizon) to 800 px (at the lens)
OUT_W = 960
MODEL = "depth-anything/Depth-Anything-V2-Base-hf"


def s_of_y(ground, y):
    (y1, h1), (y2, h2) = ground
    u = (y - y1) / ((y2 - y1) or 1)
    return max(20.0, h1 + (h2 - h1) * u)


def main():
    jobs = json.load(open(sys.argv[1], encoding="utf-8"))
    model = sys.argv[2] if len(sys.argv) > 2 else MODEL
    import torch
    from transformers import AutoImageProcessor, AutoModelForDepthEstimation
    torch.set_num_threads(max(1, (torch.get_num_threads() or 4)))
    proc = AutoImageProcessor.from_pretrained(model)
    net = AutoModelForDepthEstimation.from_pretrained(model).eval()
    for J in jobs:
        try:
            im = Image.open(J["img"]).convert("RGB")
            W0, H0 = im.size
            with torch.no_grad():
                inp = proc(images=im, return_tensors="pt")
                pd = net(**inp).predicted_depth  # (1, h, w) relative inverse depth (bigger = nearer)
            w = OUT_W
            h = max(2, round(H0 * w / W0))
            d = torch.nn.functional.interpolate(pd.unsqueeze(1), size=(h, w), mode="bicubic", align_corners=False)[0, 0].numpy().astype(np.float64)
            d = np.asarray(Image.fromarray(d.astype(np.float32)).filter(ImageFilter.MedianFilter(5)), dtype=np.float64)
            bl, bt, bw, bh = J["box"]
            sx = lambda xs: (np.asarray(xs) - bl) / bw * w  # stage x → kmap column
            sy = lambda ys: (np.asarray(ys) - bt) / bh * h
            ground, walk = J["ground"], J["walk"]
            x0, y0, x1, y1 = walk
            # floor rows: from the walk area's top (or the farther ground line) to its bottom, inside the image
            ya = max(y0, min(ground[0][0], ground[1][0]) - 0.15 * abs(ground[1][0] - ground[0][0]), bt + 2)
            yb = min(y1, bt + bh - 2)
            xm, xr = (x0 + x1) / 2, (x1 - x0) * 0.3
            D, S = [], []
            for y in np.linspace(ya, yb, 28):
                r = int(round(sy(y)))
                if r < 0 or r >= h:
                    continue
                c0, c1 = int(max(0, sx(xm - xr))), int(min(w - 1, sx(xm + xr)))
                if c1 - c0 < 4:
                    continue
                D.append(float(np.median(d[r, c0:c1])))
                S.append(s_of_y(ground, y))
            D, S = np.array(D), np.array(S)
            note = ""
            if len(D) < 6:
                print(json.dumps({"id": J["id"], "ok": False, "note": "too few floor rows"}), flush=True)
                continue
            keep = np.ones(len(D), bool)
            for _ in range(3):  # robust: drop rows off the line (a table, a hay bale on the floor row)
                A = np.vstack([D[keep], np.ones(keep.sum())]).T
                a, b = np.linalg.lstsq(A, S[keep], rcond=None)[0]
                res = np.abs(a * D + b - S)
                lim = max(6.0, 2.2 * np.median(res[keep]))
                keep = res <= lim
                if keep.sum() < 5:
                    keep = res <= np.sort(res)[4]
            A = np.vstack([D[keep], np.ones(keep.sum())]).T
            a, b = np.linalg.lstsq(A, S[keep], rcond=None)[0]
            rmse = float(np.sqrt(np.mean((a * D[keep] + b - S[keep]) ** 2)))
            if a <= 0:
                print(json.dumps({"id": J["id"], "ok": False, "note": f"depth runs the wrong way on the floor (a={a:.3g})"}), flush=True)
                continue
            if rmse > 0.18 * float(np.mean(S)):
                note = f"loose fit (rmse {rmse:.1f} px on {S.mean():.0f} px figures)"
            s = np.clip(a * d + b, 3.0, 800.0)
            v = np.clip((np.log2(s / 100.0) - L0) / (L1 - L0), 0, 1)
            # thin near things (poles, rails) over a far background: grow the near side a little, then soften the map, so the
            # background beside them is carried along (a slight bend) instead of a ghost copy of the pole (backward warp)
            # 2026-11-24 (owner on H2-E018 40:31: "railings / barriers bend with the camera"): a railing's bars over a far river came
            # out of the model as a patchwork of near / far blocks, and the warp twisted every bar into a squiggle. Where the map is
            # BUSY (its local range, max − min over 9 px averaged over 21, is high: bars, fences, lattices, mesh, foliage against
            # sky) it is replaced by a big CLOSING (grow the near side 41 px of the 960 map, shrink back 25): the whole railing moves
            # as ONE near band and the water seen through it rides along. Calm areas keep their depth. Old maps stay until re-run
            # (`node pipeline/h2/plate-depth.mjs <ep> --force --only <plates>`).
            def _f(a, flt):
                return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), "L").filter(flt), dtype=np.float64) / 255.0
            busy = _f(_f(v, ImageFilter.MaxFilter(9)) - _f(v, ImageFilter.MinFilter(9)), ImageFilter.BoxBlur(10))
            closed = _f(_f(v, ImageFilter.MaxFilter(41)), ImageFilter.MinFilter(25))
            wgt = _f(np.clip((busy - 0.08) / 0.10, 0, 1), ImageFilter.GaussianBlur(8))
            v = v * (1 - wgt) + np.maximum(v, closed) * wgt
            km = Image.fromarray((np.clip(v, 0, 1) * 255 + 0.5).astype(np.uint8), "L").filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(3))
            km.save(J["out"])
            print(json.dumps({"id": J["id"], "ok": True, "L0": L0, "L1": L1, "w": w, "h": h, "fit": {"a": float(a), "b": float(b), "rmse": round(rmse, 2), "n": int(keep.sum())}, "src": J.get("src"), "note": note}), flush=True)
        except Exception as e:  # one bad plate never stops the rest
            print(json.dumps({"id": J["id"], "ok": False, "note": f"{type(e).__name__}: {e}"}), flush=True)


if __name__ == "__main__":
    main()
