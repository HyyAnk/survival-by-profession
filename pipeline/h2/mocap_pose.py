"""H2 — key poses from motion capture (CMU BVH): mocap is the REFERENCE for a pose, never played back.

  python -I pipeline/h2/mocap_pose.py scan <file.bvh> [--limb auto|ha_l|ha_r|ft_l|ft_r] [--out sheet.jpg] [--json out.json]
  python -I pipeline/h2/mocap_pose.py frames <file.bvh> --at 120,180,240 [--dir 180] [--limb ft_r] [--out sheet.jpg]

scan   finds every strike of a limb (speed peak of the hand / foot relative to the hip), and for each one the chamber
       (most bent before it), the peak (most extended) and the recovery; frames = picks given frames.
Each key frame is shown side on — the projection plane holds the strike direction, the way an animator stages a kick in
profile — and converted to the H2 rig's side-view angles (rig.js joints(): angles from straight down, + = forward; leg
{a, k}: thigh a, shin a − k; arm {a, e}: upper arm a, forearm a + e; lean + = forward; bob = hip drop; lift = off the
ground). Limb 0 = the LEAD side (front foot / front hand), limb 1 = the rear (power) side, decided once per strike.
The sheet draws the projected capture (grey) under the H2 rebuild (black): check that they match, then copy the printed
JSON into rig.js POSE (round, tidy, and give the pose a name).
"""
import json
import math
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

STICK = {
    "hip": "Hips", "neck": "Neck1", "head": "Head",
    "sh_l": "LeftArm", "el_l": "LeftForeArm", "ha_l": "LeftHand",
    "sh_r": "RightArm", "el_r": "RightForeArm", "ha_r": "RightHand",
    "hp_l": "LeftUpLeg", "kn_l": "LeftLeg", "ft_l": "LeftFoot", "to_l": "LeftToeBase",
    "hp_r": "RightUpLeg", "kn_r": "RightLeg", "ft_r": "RightFoot", "to_r": "RightToeBase",
}
N = list(STICK)
I = {n: i for i, n in enumerate(N)}
RIG = {"thigh": 23, "shin": 23, "torso": 30, "upper": 15, "lower": 14, "head": 10}


def _rot(axis, deg):
    a = np.radians(deg)
    c, s = np.cos(a), np.sin(a)
    R = np.zeros((len(a), 3, 3))
    if axis == "X":
        R[:, 0, 0] = 1; R[:, 1, 1] = c; R[:, 1, 2] = -s; R[:, 2, 1] = s; R[:, 2, 2] = c
    elif axis == "Y":
        R[:, 1, 1] = 1; R[:, 0, 0] = c; R[:, 0, 2] = s; R[:, 2, 0] = -s; R[:, 2, 2] = c
    else:
        R[:, 2, 2] = 1; R[:, 0, 0] = c; R[:, 0, 1] = -s; R[:, 1, 0] = s; R[:, 1, 1] = c
    return R


def load_bvh(path):
    """BVH → (frames, joints, 3) world positions of the STICK joints resampled to 60 fps, y up."""
    toks = open(path).read().split()
    i, joints, stack = 0, [], []
    while toks[i] != "MOTION":
        t = toks[i]
        if t in ("ROOT", "JOINT"):
            joints.append([toks[i + 1], stack[-1] if stack else -1, None, []]); i += 2
        elif t == "End":
            joints.append([joints[stack[-1]][0] + "_end", stack[-1], None, []]); i += 2
        elif t == "{":
            stack.append(len(joints) - 1); i += 1
        elif t == "}":
            stack.pop(); i += 1
        elif t == "OFFSET":
            joints[stack[-1]][2] = np.array([float(x) for x in toks[i + 1:i + 4]]); i += 4
        elif t == "CHANNELS":
            n = int(toks[i + 1]); joints[stack[-1]][3] = toks[i + 2:i + 2 + n]; i += 2 + n
        else:
            i += 1
    nf, ft = int(toks[i + 2]), float(toks[i + 5])
    data = np.array(toks[i + 6:], dtype=float).reshape(nf, -1)
    pos, rot, col = np.zeros((nf, len(joints), 3)), np.zeros((nf, len(joints), 3, 3)), 0
    for j, (name, par, off, ch) in enumerate(joints):
        R, p = np.tile(np.eye(3), (nf, 1, 1)), np.zeros((nf, 3))
        for c in ch:
            v = data[:, col]; col += 1
            if c.endswith("position"):
                p[:, "XYZ".index(c[0])] = v
            else:
                R = R @ _rot(c[0], v)
        if par < 0:
            rot[:, j], pos[:, j] = R, p + off
        else:
            rot[:, j] = rot[:, par] @ R
            pos[:, j] = pos[:, par] + np.einsum("fij,j->fi", rot[:, par], off)
    idx = {jt[0]: k for k, jt in enumerate(joints)}
    out = np.stack([pos[:, idx[STICK[n]]] for n in N], axis=1)
    t_src = np.arange(nf) * ft
    t_dst = np.arange(0, t_src[-1], 1 / 60)
    J = np.empty((len(t_dst), len(N), 3))
    for a in range(len(N)):
        for b in range(3):
            J[:, a, b] = np.interp(t_dst, t_src, out[:, a, b])
    J[:, :, 1] -= min(J[:, I["to_l"], 1].min(), J[:, I["to_r"], 1].min())  # ground at y = 0
    global ANKLE0  # the ankle height of a planted foot
    ANKLE0 = float(np.percentile(np.minimum(J[:, I["ft_l"], 1], J[:, I["ft_r"], 1]), 20))
    return J


ANKLE0 = 0.0


UP = np.array([0.0, 1.0, 0.0])


def horiz(v):
    v = np.array([v[0], 0.0, v[2]]); n = np.linalg.norm(v)
    return v / n if n > 1e-6 else np.array([1.0, 0, 0])


def facing(F):
    f = horiz(np.cross(F[I["hp_l"]] - F[I["hp_r"]], UP))
    toes = horiz((F[I["to_l"]] - F[I["ft_l"]]) + (F[I["to_r"]] - F[I["ft_r"]]))
    return f if f @ toes >= 0 else -f


def ang_down(x, y):
    """angle of a screen vector (x forward, y UP) from straight down, + = forward (rig.js polar())."""
    return math.degrees(math.atan2(x, -y))


def wrap(d):
    while d > 180: d -= 360
    while d < -180: d += 360
    return d


def to_rig(F, fwd, lead_arm, lead_leg, scale):
    """one frame → rig pose dict (side view, facing fwd)."""
    P = {n: np.array([(F[I[n]] - F[I["hip"]]) @ fwd, (F[I[n]] - F[I["hip"]]) @ UP]) for n in N}
    P["hip"] = np.zeros(2)
    lean = math.degrees(math.atan2(P["neck"][0], P["neck"][1]))
    legs = []
    for s in (lead_leg, "r" if lead_leg == "l" else "l"):
        k_, f_ = P["kn_" + s] - P["hp_" + s], P["ft_" + s] - P["kn_" + s]
        a = ang_down(*k_); sh = ang_down(*f_)
        legs.append({"a": round(a, 1), "k": round(wrap(a - sh), 1)})
    arms = []
    for s in (lead_arm, "r" if lead_arm == "l" else "l"):
        u_, l_ = P["el_" + s] - P["sh_" + s], P["ha_" + s] - P["el_" + s]
        a = ang_down(*u_); fa = ang_down(*l_)
        arms.append({"a": round(wrap(a), 1), "e": round(wrap(fa - a), 1)})
    reach = max(RIG["thigh"] * math.cos(math.radians(l["a"])) + RIG["shin"] * math.cos(math.radians(l["a"] - l["k"])) for l in legs)
    out = {"lean": round(lean, 1), "bob": round(46 - reach, 1), "legs": legs, "arms": arms}
    # off the ground: judged by the capture's lower ankle (projected angles foreshorten, so never by the leg reach)
    lift = (min(F[I["ft_l"]][1], F[I["ft_r"]][1]) - ANKLE0) * scale
    if lift > 4:
        out["lift"] = round(lift, 1); out["air"] = True
    head_v = P["head"] - P["neck"]
    tilt = math.degrees(math.atan2(head_v[0], head_v[1])) - lean
    out["ht"] = round(max(-20, min(20, tilt * 0.6)), 1)
    return out


def rig_joints(p):
    """rig.js joints() for the side view (no IK) → screen points (y down), feet at y 0."""
    D = math.radians
    pol = lambda L, a: np.array([L * math.sin(D(a)), L * math.cos(D(a))])
    hip = np.array([0.0, -46 + p.get("bob", 0) - p.get("lift", 0)])
    a = D(p.get("lean", 0)); up = np.array([math.sin(a), -math.cos(a)])
    neck, sh = hip + up * RIG["torso"], hip + up * (RIG["torso"] - 3)
    J = {"hip": hip, "neck": neck, "head": neck + up * RIG["head"] * 0.95, "legs": [], "arms": []}
    for lg in p["legs"]:
        k = hip + pol(RIG["thigh"], lg["a"]); J["legs"].append((k, k + pol(RIG["shin"], lg["a"] - lg["k"])))
    for ar in p["arms"]:
        e = sh + pol(RIG["upper"], ar["a"]); J["arms"].append((e, e + pol(RIG["lower"], ar["a"] + ar["e"])))
    J["sh"] = sh
    return J


def draw_panel(F, fwd, pose, scale, label, W=300, H=360):
    im = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(im)
    k = 3.0; ox, oy = W / 2, H - 40
    S = lambda q: (ox + q[0] * k, oy + q[1] * k)
    d.line([(0, oy), (W, oy)], fill="#bbbbbb")
    # the capture (grey): hip-relative, scaled to rig units, y flipped
    def C(n):
        v = F[I[n]] - np.array([F[I["hip"]][0], 0, F[I["hip"]][2]])
        return S((v @ fwd * scale, -v[1] * scale))
    for chain in (("hip", "neck", "head"), ("sh_l", "el_l", "ha_l"), ("sh_r", "el_r", "ha_r"), ("hp_l", "kn_l", "ft_l", "to_l"), ("hp_r", "kn_r", "ft_r", "to_r")):
        d.line([C(n) for n in chain], fill="#9a9a9a", width=6)
    J = rig_joints(pose)
    col = ["#d33", "#36c"]  # lead = red, rear = blue
    d.line([S(J["hip"]), S(J["neck"])], fill="black", width=3)
    hc = S(J["head"]); d.ellipse([hc[0] - 22, hc[1] - 22, hc[0] + 22, hc[1] + 22], outline="black", width=3)
    for i, (kn, ft) in enumerate(J["legs"]):
        d.line([S(J["hip"]), S(kn), S(ft)], fill=col[i], width=3)
    for i, (el, ha) in enumerate(J["arms"]):
        d.line([S(J["sh"]), S(el), S(ha)], fill=col[i], width=3)
    d.text((6, 6), label, fill="black")
    return im


def speed(J, n):
    rel = J[:, I[n]] - J[:, I["hip"]]
    v = np.zeros(len(J)); v[1:] = np.linalg.norm(np.diff(rel, axis=0), axis=1) * 60
    return v


def ext(J, n):
    base = {"ha": "sh", "ft": "hp"}[n[:2]] + n[2:]
    return np.linalg.norm(J[:, I[n]] - J[:, I[base]], axis=1)


def events(J, limb, thr=None, gap=40):
    v, e = speed(J, limb), ext(J, limb)
    thr = thr or (4.0 if limb.startswith("ha") else 4.5)
    out, i = [], 20
    while i < len(J) - 20:
        if v[i] > thr and v[i] >= v[i - 1] and v[i] >= v[i + 1]:
            pk = int(i + np.argmax(e[i:i + 15]))
            lo = max(0, pk - 45); ch = int(lo + np.argmin(e[lo:pk])) if pk > lo else pk
            hi = min(len(J) - 1, pk + 50); rc = int(pk + np.argmin(e[pk:hi])) if hi > pk else pk
            out.append({"limb": limb, "speed": round(float(v[i]), 1), "chamber": ch, "peak": pk, "recover": rc, "guard": max(0, ch - 25)})
            i += gap
        else:
            i += 1
    return out


def scale_of(J):
    legl = np.median(np.linalg.norm(J[:, I["kn_l"]] - J[:, I["hp_l"]], axis=1) + np.linalg.norm(J[:, I["ft_l"]] - J[:, I["kn_l"]], axis=1))
    return 46 / legl


def leads(F, fwd):
    x = lambda n: (F[I[n]] - F[I["hip"]]) @ fwd
    return ("l" if x("ha_l") >= x("ha_r") else "r"), ("l" if x("ft_l") >= x("ft_r") else "r")


def keyset(J, ev, sc):
    pk = J[ev["peak"]]
    end = ev["limb"]
    fwd = horiz(pk[I[end]] - pk[I["hip"]]) if ev.get("dir") is None else facing(J[ev["dir"]])
    la, ll = leads(J[ev["guard"]], fwd)
    keys = {}
    for name in ("guard", "chamber", "peak", "recover"):
        keys[name] = to_rig(J[ev[name]], fwd, la, ll, sc)
    return fwd, keys


def arg(name, default=None):
    a = sys.argv
    return a[a.index(name) + 1] if name in a else default


def main():
    cmd, path = sys.argv[1], sys.argv[2]
    J = load_bvh(path); sc = scale_of(J)
    out_img, out_json = arg("--out"), arg("--json")
    rows, report = [], []
    if cmd == "scan":
        limb = arg("--limb", "auto")
        limbs = ["ha_l", "ha_r", "ft_l", "ft_r"] if limb == "auto" else [limb]
        evs = sorted([e for l in limbs for e in events(J, l)], key=lambda e: e["peak"])
    else:
        # --at a,b,c (or a:b:step) · --dir F (facing at frame F) | --toward ft_r@F (hip → that hand / foot at frame F: the strike
        # direction) · --lead F (front hand / foot decided at frame F, the same for every panel: a coherent set of keys)
        spec = arg("--at")
        at = list(range(*[int(x) for x in spec.split(":")])) if ":" in spec else [int(x) for x in spec.split(",")]
        d, tw, ld = arg("--dir"), arg("--toward"), arg("--lead")
        if tw:
            n, f = tw.split("@"); F = J[int(f)]; fwd0 = horiz(F[I[n]] - F[I["hip"]])
        else:
            fwd0 = facing(J[int(d)]) if d else None
        evs = [{"limb": "-", "guard": f, "chamber": f, "peak": f, "recover": f, "fwd": fwd0, "lead": int(ld) if ld else f} for f in at]
    for k, ev in enumerate(evs):
        if "fwd" in ev:
            fwd = ev["fwd"] if ev["fwd"] is not None else facing(J[ev["peak"]])
            la, ll = leads(J[ev["lead"]], fwd)
            keys = {n: to_rig(J[ev[n]], fwd, la, ll, sc) for n in ("guard", "chamber", "peak", "recover")}
        else:
            fwd, keys = keyset(J, ev, sc)
        report.append({**ev, "keys": keys})
        print(json.dumps({k2: ev[k2] for k2 in ("limb", "guard", "chamber", "peak", "recover")}) if cmd == "scan" else f"f{ev['peak']}")
        for name in (("chamber", "peak") if cmd == "scan" else ("peak",)):
            print(f"  {name:8s}", json.dumps(keys[name]))
        if out_img:
            names = ("guard", "chamber", "peak", "recover") if cmd == "scan" else ("peak",)
            rows.append([draw_panel(J[ev[n]], fwd, keys[n], sc, f"#{k} {ev['limb']} {n} f{ev[n]}") for n in names])
    if out_img and rows:
        w = max(len(r) for r in rows) * 300
        sheet = Image.new("RGB", (w if cmd == "scan" else min(len(rows), 6) * 300, (len(rows) if cmd == "scan" else math.ceil(len(rows) / 6)) * 360), "white")
        for r, row in enumerate(rows):
            for c, im in enumerate(row):
                if cmd == "scan": sheet.paste(im, (c * 300, r * 360))
                else: sheet.paste(im, ((r % 6) * 300, (r // 6) * 360))
        sheet.save(out_img, quality=88)
        print("sheet:", out_img)
    if out_json:
        json.dump(report, open(out_json, "w"), indent=1)


if __name__ == "__main__":
    main()
