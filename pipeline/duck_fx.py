"""Duck the pre-mixed SFX/ambience stems under the narration (owner mix standard: background 13–16 dB under the voice).
    python pipeline/duck_fx.py <episode dir> [--gap 14.5] [--max 18]
Run after `node pipeline/premix.mjs`. For every 50 ms hop where the voice speaks, the stem is lowered just enough
that its level sits `gap` dB under the voice (smoothed voice level), never more than `max` dB; fast attack, slow
release, untouched between lines. The first run keeps the original as segN_fx_raw.wav and always ducks from it."""
import argparse, json, os, re
import numpy as np
import soundfile as sf

ap = argparse.ArgumentParser()
ap.add_argument("episode_dir")
ap.add_argument("--gap", type=float, default=14.5)
ap.add_argument("--max", type=float, default=18.0)
ap.add_argument("--per-line", action="store_true", help="duck whole narration lines (timeline.json) instead of 50 ms hops")
a = ap.parse_args()
E = os.path.abspath(a.episode_dir)
V = os.path.join(E, "video")
SR, HOP = 48000, 2400  # 50 ms

nar, nsr = sf.read(os.path.join(E, "voice", "narration.wav"), dtype="float32")
if nar.ndim > 1:
    nar = nar.mean(1)
t = np.arange(int(len(nar) * SR / nsr)) / SR
nar = np.interp(t, np.arange(len(nar)) / nsr, nar).astype("float32")
nh = len(nar) // HOP
vr = np.sqrt((nar[: nh * HOP].reshape(nh, HOP) ** 2).mean(1) + 1e-12)
voiced = vr > 0.006
# voice level for the target: 400 ms moving RMS (so syllable gaps do not pump the bed)
k = 8
vs = np.sqrt(np.convolve(vr ** 2, np.ones(k) / k, mode="same") + 1e-12)
vdb = 20 * np.log10(vs)
# keep "voiced" through short gaps inside a line (≤ 300 ms)
v2 = voiced.copy()
for i in range(len(voiced)):
    if not voiced[i] and voiced[max(0, i - 6): i].any() and voiced[i + 1: i + 7].any():
        v2[i] = True

LINES = [e for e in json.load(open(os.path.join(E, "timeline.json"), encoding="utf-8"))["entries"] if e["kind"] == "narration"]
# stealth pass (2026-11-24): a held breath ducks the background a touch (h2/foley.json → shots.<id>.hush [{at, dur, db}], shot time)
HUSH = []
try:
    _fol = json.load(open(os.path.join(E, "h2", "foley.json"), encoding="utf-8"))
    _sh = {x["id"]: x for x in json.load(open(os.path.join(E, "shots.json"), encoding="utf-8")).get("shots", [])}
    for _id, _v in (_fol.get("shots") or {}).items():
        for _h in _v.get("hush") or []:
            if _id in _sh and _sh[_id].get("start") is not None:
                HUSH.append((_sh[_id]["start"] + _h["at"], _sh[_id]["start"] + _h["at"] + _h["dur"], float(_h.get("db", 4))))
except Exception:
    HUSH = []
idx = open(os.path.join(V, "index.html"), encoding="utf-8").read()
report = []
for m in re.finditer(r'<audio id="fx-(seg\d+)" src="([^"]+)" data-start="([\d.]+)"', idx):
    seg, rel, st = m.group(1), m.group(2), float(m.group(3))
    p = os.path.join(V, rel)
    raw = p.replace("_fx.wav", "_fx_raw.wav")
    graph = p.replace(".wav", ".ffgraph")
    # a new premix (its .ffgraph is newer than the kept raw) replaces the raw — otherwise a rebuild would duck the OLD mix
    # and silently drop every SFX change made since the first build (bug found on H1-E002-1, 2026-10-18)
    if os.path.exists(raw) and os.path.exists(graph) and os.path.getmtime(graph) > os.path.getmtime(raw):
        os.remove(raw)
    if not os.path.exists(raw):
        os.replace(p, raw)
    x, sr = sf.read(raw, dtype="float32", always_2d=True)
    assert sr == SR
    n = len(x) // HOP
    xm = x[: n * HOP].mean(1).reshape(n, HOP)
    fdb = 20 * np.log10(np.sqrt((xm ** 2).mean(1) + 1e-12))
    h0 = int(round(st * SR / HOP))
    g = np.zeros(n)
    if a.per_line:
        # per line: lower the whole line just enough that the line's background sits `gap` dB under its voice
        for e in LINES:
            i0, i1 = int(e["start"] * SR / HOP) - h0, int(e["end"] * SR / HOP) - h0
            if i1 <= 0 or i0 >= n:
                continue
            i0, i1 = max(0, i0), min(n, i1)
            j0, j1 = i0 + h0, i1 + h0
            vline = 10 * np.log10(np.mean(vr[j0:j1] ** 2) + 1e-12)
            fline = 10 * np.log10(np.mean(10 ** (fdb[i0:i1] / 10)) + 1e-12)
            need = vline - a.gap - fline
            if need < 0:
                g[i0:i1] = max(-a.max, need)
    else:
        for i in range(n):
            j = h0 + i
            if 0 <= j < len(v2) and v2[j]:
                g[i] = max(-a.max, min(0.0, vdb[j] - a.gap - fdb[i]))
    for (_a, _b, _db) in HUSH:
        i0, i1 = max(0, int(_a * SR / HOP) - h0), min(n, int(_b * SR / HOP) - h0)
        if i1 > i0:
            g[i0:i1] = np.minimum(g[i0:i1], -abs(_db))
    # smoothing: attack 60 ms (fall), release 450 ms (rise)
    sm = np.zeros(n)
    cur = 0.0
    att, rel_ = 1 - np.exp(-1 / 1.2), 1 - np.exp(-1 / 9.0)
    for i in range(n):
        tgt = g[i]
        cur += (tgt - cur) * (att if tgt < cur else rel_)
        sm[i] = cur
    # look-ahead 100 ms so the dip lands with the first word
    sm = np.minimum(sm, np.concatenate([sm[2:], [0, 0]]))
    gain = 10 ** (np.repeat(sm, HOP) / 20)
    gain = np.concatenate([gain, np.full(len(x) - len(gain), gain[-1] if len(gain) else 1.0)])
    sf.write(p, (x * gain[:, None]).astype("float32"), SR, subtype="FLOAT")
    report.append(f"{seg}: max dip {sm.min():.1f} dB, ducked {100 * (sm < -1).mean():.0f}% of hops")
print("\n".join(report))
