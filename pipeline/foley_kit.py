# Foley kit (2026-11-22, auto foley pass): cut single hits out of the channel's multi-hit SFX files (a 3 s "footsteps-walk-concrete"
# = 4-6 steps) so the engine's events can each get ONE sound at the exact frame (pipeline/h2/foley.mjs).
#   python pipeline/foley_kit.py <in.mp3> <out_prefix> [--max 6] [--len 0.45] [--min-gap 0.12] [--first]
#   python pipeline/foley_kit.py <in.mp3> <out_prefix> --bed [--len 4] [--max 3] [--fade 0.6] [--fade-out s] [--peak --pre 1.0]
#   (any mode: [--lp <Hz>] [--af <ffmpeg filter>]; every slice also reports hf = energy share > 5 kHz, clip = share of |x| > 0.98)
# Prints JSON: [{ "file": "<out_prefix>_1.wav", "dur": s, "peak_db": dB }, ...] — the cleanest slices, each starting 8 ms before its
# onset, cut before the next onset (or at --len), faded out, peak-normalised to -1 dBFS. --first = only the first big onset, kept
# whole for --len (a gunshot with its tail, a body fall with its settle). --min-gap = onsets closer than that are one hit.
import json
import subprocess
import sys

import numpy as np

SR = 48000


def load(p, af=None):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", p, *(["-af", af] if af else []), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                       capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


def save(p, x):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", p],
                   input=x.astype(np.float32).tobytes(), check=True)


def voiced_s(seg):
    # longest run (s) of VOICE-like frames: periodic (autocorrelation peak > 0.75) at a human pitch 80–550 Hz, within 20 dB of the
    # slice peak. Footsteps / blows / falls are noise bursts (≈ 0); a grunt or pant cut in with a step reads 0.08–0.5 s.
    # (2026-11-22: footsteps-concrete-quick's woman's "hah" landed in 3 concrete-run steps — heard as a strange voice on every run.)
    w, h = int(0.04 * SR), int(0.01 * SR)
    lo, hi = int(SR / 1200), int(SR / 80)
    if len(seg) < w + hi:
        return 0.0
    frames = [seg[i:i + w] for i in range(0, len(seg) - w, h)]
    e = np.array([np.sqrt(np.mean(f * f)) + 1e-12 for f in frames])
    best = run = 0
    for f, ee in zip(frames, e):
        ok = False
        if ee >= e.max() * 0.1:
            f = f - f.mean()
            c = np.correlate(f, f, "full")[w - 1:]
            c = c / (c[0] + 1e-12)
            k = lo + int(np.argmax(c[lo:min(hi, len(c))]))
            ok = c[k] > 0.75 and SR / k < 550
        run = run + 1 if ok else 0
        best = max(best, run)
    return best * 0.01


def qc(seg):
    # weather pass (2026-11-24): the kit's measurement of a slice of the SOURCE (before any gain) — hf = share of the energy above
    # 5 kHz (ElevenLabs beds can be mostly hiss: amb-dark-store 0.63), clip = share of samples at |x| > 0.98
    if not len(seg):
        return {"hf": 0.0, "clip": 0.0}
    sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) ** 2
    fr = np.fft.rfftfreq(len(seg), 1 / SR)
    return {"hf": round(float(sp[fr > 5000].sum() / (sp.sum() + 1e-12)), 3), "clip": round(float(np.mean(np.abs(seg) > 0.98)), 4)}


def bed(x, pre, a, opt):
    # weather pass (2026-11-24): BED slices for sounds the engine cues every ~3.2 s (rain, wind, sand, hail …): windows of --len s
    # (default 4) cut from the steadiest stretches of a long take (the loudness of 100 ms frames varies least), up to --max of them
    # overlapping by at most a quarter, soft equal-power fades of --fade s (default 0.6) at both ends so cues overlap without a seam,
    # levelled to -20 dBFS RMS (peak <= -1 dBFS). --peak = ONE window around the loudest moment instead, starting --pre s before it
    # (a gust swelling and passing, a far roll of thunder, a flap). --lp <Hz> = low-passed first (the same sound heard from indoors).
    mx, ln, fade = int(opt("--max", 3)), opt("--len", 4.0), opt("--fade", 0.6)
    edge = int(0.25 * SR)
    lo, hi = min(edge, len(x) // 10), max(len(x) - edge, len(x) * 9 // 10)
    W = min(int(ln * SR), hi - lo)
    if W < int(0.5 * SR):
        return []
    fh = int(0.1 * SR)
    fdb = np.array([20 * np.log10(np.sqrt(np.mean(x[i:i + fh] ** 2)) + 1e-9) for i in range(0, len(x) - fh + 1, fh)])
    wins = []
    if "--peak" in a:
        sm = np.convolve(fdb, np.ones(3) / 3, "same")
        pk = int(np.argmax(sm[lo // fh:hi // fh])) * fh + lo
        s0 = int(min(max(lo, pk - opt("--pre", 1.0) * SR), hi - W))
        wins = [s0]
    else:
        cand = []
        for s0 in range(lo, hi - W + 1, int(0.25 * SR)):
            seg = fdb[s0 // fh:(s0 + W) // fh]
            cand.append((float(np.std(seg)) - 0.02 * float(np.mean(seg)), s0))
        for _, s0 in sorted(cand):
            if all(abs(s0 - w) >= 0.75 * W for w in wins):
                wins.append(s0)
            if len(wins) >= mx:
                break
        wins.sort()
    res = []
    for j, s0 in enumerate(wins):
        raw = x[s0:s0 + W].copy()
        if "--allow-voice" not in a and voiced_s(raw) >= 0.25:
            continue  # a voice in a bed (a long periodic run; wind howls stay under 0.25 s)
        m = qc(raw)
        rms = float(np.sqrt(np.mean(raw ** 2)) + 1e-9)
        seg = raw * (10 ** (-20 / 20) / rms)
        pk = float(np.max(np.abs(seg)) + 1e-9)
        if pk > 10 ** (-1 / 20):
            seg *= 10 ** (-1 / 20) / pk
        fi = min(int(fade * SR), len(seg) // 3)
        fo = min(int(opt("--fade-out", fade) * SR), len(seg) // 3)
        seg[:fi] *= np.sin(np.linspace(0, np.pi / 2, fi)) ** 2
        seg[-fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        f = f"{pre}_{j + 1}.wav"
        save(f, seg)
        res.append({"file": f, "dur": round(len(seg) / SR, 3), "peak_db": 0.0, "lead_db": -99.0, "rms_db": round(float(20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)), 1), **m})
    return res


def main():
    a = sys.argv[1:]
    src, pre = a[0], a[1]
    opt = lambda k, d: float(a[a.index(k) + 1]) if k in a else d
    # --af <ffmpeg filter> before the cut (weather pass: "volume=-6dB,adeclip" on a clipped source), --lp <Hz> = a steep low-pass after it
    af = ",".join(([a[a.index("--af") + 1]] if "--af" in a else []) + ([f"lowpass=f={int(opt('--lp', 0))}"] * 2 if "--lp" in a else [])) or None
    if "--bed" in a:
        print(json.dumps(bed(load(src, af), pre, a, opt)))
        return
    mx, ln, gap, first = int(opt("--max", 6)), opt("--len", 0.45), opt("--min-gap", 0.12), "--first" in a
    x = load(src, af)
    hop = int(0.005 * SR)
    n = len(x) // hop
    env = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    db = 20 * np.log10(env + 1e-9)
    top = np.percentile(db, 99)
    floor = np.percentile(db, 20)
    # onset = a rise of >= 9 dB over the minimum of the last 60 ms, above floor + 40 % of the range
    thr = floor + 0.4 * (top - floor)
    on = []
    for i in range(12, n):
        if db[i] > thr and db[i] - db[i - 12:i].min() >= 9 and (not on or (i - on[-1]) * 0.005 >= gap):
            on.append(i)
    if not on:
        on = [int(np.argmax(db))]
    if first:
        # the MAIN hit: back from the loudest frame to where the rise starts (20 dB under it, or a 30 ms flat run)
        pk_i = int(np.argmax(db))
        i = pk_i
        while i > 0 and db[i - 1] > db[pk_i] - 20 and pk_i - i < 40:
            i -= 1
        on = [i]
    out = []
    for k, i in enumerate(on):
        s0 = max(0, i * hop - int(0.008 * SR))
        nxt = on[k + 1] * hop - int(0.02 * SR) if k + 1 < len(on) and not first else len(x)
        e0 = min(len(x), s0 + int(ln * SR), nxt)
        seg = x[s0:e0].copy()
        if len(seg) < int(0.06 * SR):
            continue
        if "--allow-voice" not in a and voiced_s(seg) >= 0.05:
            continue  # a voice (grunt, pant, word) rides on this hit: never in the kit
        pk = float(np.max(np.abs(seg)) + 1e-9)
        # how clean the start is: the 40 ms before the onset vs the slice peak
        pre_seg = x[max(0, s0 - int(0.04 * SR)):s0]
        lead = 20 * np.log10((np.sqrt(np.mean(pre_seg ** 2)) if len(pre_seg) else 1e-6) + 1e-9) - 20 * np.log10(pk)
        out.append({"s0": s0, "seg": seg, "pk": pk, "lead": lead, "qc": qc(seg)})
        if first:
            break
    if not out:
        print("[]")
        return
    pmax = max(o["pk"] for o in out)
    # keep slices within 8 dB of the loudest, cleanest lead first
    keep = [o for o in out if 20 * np.log10(o["pk"] / pmax) > -8] or out
    keep.sort(key=lambda o: o["lead"])
    keep = sorted(keep[:mx], key=lambda o: o["s0"])
    res = []
    for j, o in enumerate(keep):
        seg = o["seg"] / o["pk"] * 10 ** (-1 / 20)
        fo = min(len(seg) // 3, int(0.08 * SR))
        seg[-fo:] *= np.linspace(1, 0, fo) ** 2
        fi = int(0.002 * SR)
        seg[:fi] *= np.linspace(0, 1, fi)
        f = f"{pre}_{j + 1}.wav"
        save(f, seg)
        res.append({"file": f, "dur": round(len(seg) / SR, 3), "peak_db": round(20 * np.log10(o["pk"] / pmax), 1), "lead_db": round(o["lead"], 1), **o["qc"]})
    print(json.dumps(res))


if __name__ == "__main__":
    main()
