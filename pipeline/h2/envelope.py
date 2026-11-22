"""H2: narration loudness envelope for mouth flaps (talking characters follow the real voice).
    python pipeline/h2/envelope.py <narration.wav> <out.json> [fps=30]
Writes {"fps": 30, "v": [0..255 per frame], "m": "0123…"} — v normalised to the 95th percentile of voiced frames.
m (motion 6, 2026-11-07) = one mouth shape per frame read from the voice's spectrum: 0 open (a), 1 wide / teeth (s, f, sh, z —
hiss above 3 kHz), 2 round (o, u, w — energy low, under ~900 Hz), 3 closed (silence / m, b, p), 4 half-open spread (e, i —
energy pushed up into 0.9–2.5 kHz). A 3-frame majority filter keeps it from flickering. The engine only reads it at motion ≥ 6."""
import json, os, sys
import numpy as np
import soundfile as sf

src, dst = sys.argv[1], sys.argv[2]
fps = int(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3].isdigit() else 30
x, sr = sf.read(src, dtype="float32")
if x.ndim > 1:
    x = x.mean(1)
hop = sr // fps
n = len(x) // hop
rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1))
voiced = rms[rms > 0.005]
# 2026-11-13 (owner: "why re-render everything for a fix in the first block?"): the normalisation used to be recomputed from the
# WHOLE narration on every build, so re-voicing one line shifted every frame's value by ±1 and no cached render block matched.
# The reference and the mouth thresholds are now stored in the output and reused on later builds (delete the file or pass
# --renorm to recompute them).
prev = {}
if "--renorm" not in sys.argv and os.path.exists(dst):
    try:
        prev = json.load(open(dst)).get("norm") or {}
    except Exception:
        prev = {}
ref = prev.get("ref") or (np.percentile(voiced, 95) if len(voiced) else 1.0)
v = np.clip(rms / ref, 0, 1)
v = np.where(rms > 0.004, v, 0)

# ---- mouth shapes from the spectrum (2-hop Hann window centred on each frame)
win = 2 * hop
w = np.hanning(win).astype("float32")
pad = np.pad(x, (hop // 2, win))
freqs = np.fft.rfftfreq(win, 1.0 / sr)
b_low = (freqs >= 150) & (freqs < 900)
b_mid = (freqs >= 900) & (freqs < 2500)
b_high = (freqs >= 3000) & (freqs < 8000)
from numpy.lib.stride_tricks import sliding_window_view
fr = sliding_window_view(pad, win)[::hop][:n]
lo = np.empty(n); mi = np.empty(n); hi = np.empty(n)
CH = 4096
for c0 in range(0, n, CH):
    P = np.abs(np.fft.rfft(fr[c0:c0 + CH] * w, axis=1)) ** 2
    lo[c0:c0 + CH], mi[c0:c0 + CH], hi[c0:c0 + CH] = P[:, b_low].sum(1), P[:, b_mid].sum(1), P[:, b_high].sum(1)
tot = lo + mi + hi + 1e-12
hf = hi / tot
lf = lo / (lo + mi + 1e-12)
on = v > 0.08
# thresholds RELATIVE to this voice (a deep voice keeps most energy low): round = the darkest 22 % of the voiced frames,
# spread = the brightest 25 %, wide / teeth = the hissiest 15 %, the rest open
if prev.get("th"):
    t_round, t_spread, t_hiss = prev["th"]
elif on.sum() > 50:
    t_round, t_spread, t_hiss = np.percentile(lf[on], 78), np.percentile(lf[on], 25), np.percentile(hf[on], 85)
else:
    t_round, t_spread, t_hiss = 0.8, 0.5, 0.35
cls = np.where(hf >= t_hiss, 1, np.where(lf >= t_round, 2, np.where(lf <= t_spread, 4, 0)))
m = np.where(on, cls, 3).astype(np.int8)
# 3-frame majority (a lone frame of another shape is the shape around it)
mm = m.copy()
for i in range(1, n - 1):
    if m[i - 1] == m[i + 1] and m[i] != m[i - 1]:
        mm[i] = m[i - 1]
json.dump({"fps": fps, "v": [int(round(a * 255)) for a in v], "m": "".join(str(int(c)) for c in mm),
           "norm": {"ref": float(ref), "th": [float(t_round), float(t_spread), float(t_hiss)]}}, open(dst, "w"), separators=(",", ":"))
voiced_m = mm[v > 0.08]
share = {k: round(float((voiced_m == k).mean()) * 100, 1) for k in range(5)} if len(voiced_m) else {}
print(f"{n} frames, ref {ref:.4f}, mouth shapes (voiced %): {share}")
