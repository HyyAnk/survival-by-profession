"""Timing-locked voice retakes: fit a new take of a narration line to the exact length of the take it replaces, so
timeline.json does not move and a small fix can be patched into the rendered video (render-patch.mjs) instead of a full
render (owner 2026-10-30, after 66 retakes shifted H2-E021's whole timeline by up to 15.8 s).

Used by tts.py (Kokoro) and tts_chatterbox.py (its own venv: numpy + ffmpeg only, no soundfile).
A line is locked by `direction.json → lines.<id>.lock_len: true` or by `run.mjs voice <EP> --keep-timing` (every line
voiced in that run). Fit, in order:
  - within ±8 % (voice.lock_tempo_max): time-stretch to the exact length (ffmpeg rubberband, else atempo)
  - shorter by more: silence padded at the end (the pace stays natural)
  - longer by more: stretch 8 %, then shorten the pauses inside the line (never below 80 ms);
    still too long → stretched further (≤ 25 %) and flagged `forced` (listen; retake with another `seed`)
The result has exactly the old take's sample count.
"""
import struct, subprocess
import numpy as np

_FILTER = None


def _stretch_filter():
    global _FILTER
    if _FILTER is None:
        try:
            out = subprocess.run(["ffmpeg", "-hide_banner", "-filters"], capture_output=True, text=True).stdout
        except OSError:
            out = ""
        _FILTER = "rubberband" if " rubberband " in out else "atempo"
    return _FILTER


def stretch(x, sr, rate):
    """Tempo change by `rate` (> 1 = faster/shorter), pitch kept."""
    if abs(rate - 1.0) < 1e-4:
        return x
    af = f"rubberband=tempo={rate:.6f}:pitch=1:formant=preserved" if _stretch_filter() == "rubberband" else f"atempo={rate:.6f}"
    r = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "pipe:0",
         "-af", af, "-f", "f32le", "-ar", str(sr), "-ac", "1", "pipe:1"],
        input=np.ascontiguousarray(x, dtype=np.float32).tobytes(), capture_output=True)
    if r.returncode != 0:
        raise RuntimeError(f"ffmpeg {af} failed: {r.stderr.decode(errors='ignore')[-300:]}")
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


def shorten_pauses(x, sr, excess, thresh=0.006, min_gap=0.12, keep=0.08):
    """Cut up to `excess` samples out of the silent stretches inside the line (each kept ≥ `keep` s)."""
    hop = max(1, int(0.01 * sr))
    n = len(x) // hop
    if n < 3 or excess <= 0:
        return x, 0
    loud = np.abs(x[: n * hop]).reshape(n, hop).max(axis=1) > thresh
    voiced = np.where(loud)[0]
    if len(voiced) < 2:
        return x, 0
    runs, i = [], voiced[0]
    while i < voiced[-1]:
        if loud[i]:
            i += 1
            continue
        j = i
        while j < n and not loud[j]:
            j += 1
        if (j - i) * hop >= min_gap * sr:
            runs.append((i * hop, j * hop))
        i = j
    room = [max(0, (b - a) - int(keep * sr)) for a, b in runs]
    total = sum(room)
    if total <= 0:
        return x, 0
    take = min(excess, total)
    parts, last = [], 0
    for (a, b), rm in zip(runs, room):
        cut = int(round(rm * take / total))
        if cut <= 0:
            continue
        mid = (a + b) // 2
        c0 = mid - cut // 2
        parts.append(x[last:c0])
        last = c0 + cut
    parts.append(x[last:])
    y = np.concatenate(parts)
    return y, len(x) - len(y)


def wav_frames(path):
    """Sample count of a WAV file (PCM or float) from its header — no audio library needed."""
    with open(path, "rb") as f:
        riff, _, wave = struct.unpack("<4sI4s", f.read(12))
        if riff != b"RIFF" or wave != b"WAVE":
            raise ValueError(f"not a WAV file: {path}")
        block = None
        while True:
            hdr = f.read(8)
            if len(hdr) < 8:
                raise ValueError(f"no data chunk in {path}")
            cid, size = struct.unpack("<4sI", hdr)
            if cid == b"fmt ":
                fmt = f.read(size)
                block = struct.unpack("<H", fmt[12:14])[0]
                f.seek(size % 2, 1)
            elif cid == b"data":
                return size // block
            else:
                f.seek(size + size % 2, 1)


def fit(x, sr, target_n, max_tempo=0.08, max_forced=0.25):
    """→ (samples of exactly target_n, info {raw_s, target_s, how, forced})."""
    x = np.asarray(x, dtype=np.float32)
    n = len(x)
    info = {"raw_s": round(n / sr, 3), "target_s": round(target_n / sr, 3), "forced": False}
    how = []
    tiny = int(0.02 * sr)  # ≤ 20 ms off: just trim the tail pad / pad silence
    if n > target_n + tiny:
        rate = min(n / target_n, 1 + max_tempo)
        x = stretch(x, sr, rate)
        how.append(f"tempo x{rate:.3f}")
        if len(x) > target_n:
            x, cut = shorten_pauses(x, sr, len(x) - target_n)
            if cut:
                how.append(f"pauses -{cut / sr:.2f}s")
        if len(x) > target_n + tiny:
            rate2 = min(len(x) / target_n, (1 + max_forced) / (1 + max_tempo))
            x = stretch(x, sr, rate2)
            how.append(f"forced x{rate2:.3f}")
            info["forced"] = True
    elif tiny < target_n - n <= max_tempo * target_n:
        rate = n / target_n
        x = stretch(x, sr, rate)
        how.append(f"tempo x{rate:.3f}")
    if len(x) > target_n:
        # only the tail of the trim pad (or a few ms of stretch rounding) is cut; fade the last 10 ms
        x = x[:target_n].copy()
        f = min(len(x), int(0.01 * sr))
        x[-f:] *= np.linspace(1, 0, f, dtype=np.float32)
    elif len(x) < target_n:
        pad = target_n - len(x)
        if pad > tiny:
            how.append(f"pad +{pad / sr:.2f}s")
        x = np.concatenate([x, np.zeros(pad, dtype=np.float32)])
    info["how"] = ", ".join(how) or "exact"
    return x, info
