"""Objective "listening" report for a music bed: does it work under a voice-over?

    python pipeline/analyze-music.py <file.mp3> [more files...] [--json out.json]

Reports: duration, integrated loudness + range, loudness curve (10 s windows), tempo, intro/outro
behaviour, share of energy in the speech band (300 Hz–3.4 kHz, where it would mask the narrator),
silent gaps, abrupt jumps (drops/hits), and whether a vocal track slipped in (Whisper transcription).
"""
import sys, json, subprocess, os, re
import numpy as np
import librosa


def lufs(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True, text=True)
    i = re.search(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    lra = re.search(r"LRA:\s+([\d.]+) LU", r.stderr)
    return float(i.group(1)) if i else None, float(lra.group(1)) if lra else None


def vocals_check(path):
    """Transcribe with HyperFrames' Whisper; real lyrics come back as many words."""
    try:
        r = subprocess.run(["npx", "hyperframes", "transcribe", path, "--model", "small.en", "--json"], capture_output=True, text=True, timeout=600, shell=os.name == "nt")
        m = re.search(r"\{[\s\S]*\}\s*$", r.stdout)
        words = json.loads(m.group(0)).get("words", []) if m else []
        text = " ".join(w.get("text", "") for w in words).strip()
        return len(words), text[:120]
    except Exception as e:  # transcription is a hint, never a blocker
        return None, f"transcribe unavailable: {e}"


def analyze(path, check_vocals=True):
    y, sr = librosa.load(path, sr=22050, mono=True)
    dur = len(y) / sr
    I, LRA = lufs(path)
    rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=512)[0]
    t = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=512)
    db = 20 * np.log10(np.maximum(rms, 1e-6))
    win = [float(np.mean(db[(t >= s) & (t < s + 10)])) for s in range(0, int(dur), 10)]
    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
    S = np.abs(librosa.stft(y, n_fft=4096)) ** 2
    f = librosa.fft_frequencies(sr=sr, n_fft=4096)
    tot = S.sum()
    speech = S[(f >= 300) & (f <= 3400)].sum() / tot
    low = S[f < 300].sum() / tot
    high = S[f > 3400].sum() / tot
    med = np.median(db)
    # jumps: 1 s smoothed loudness rising > 9 dB within 1 s (hits / drops that fight narration)
    smooth = np.convolve(db, np.ones(43) / 43, mode="same")
    jumps = [round(float(t[i]), 1) for i in range(43, len(smooth)) if smooth[i] - smooth[i - 43] > 9]
    jumps = [j for k, j in enumerate(jumps) if k == 0 or j - jumps[k - 1] > 3]
    silent = float(np.mean(db < med - 25))
    intro = float(np.mean(db[t < 4]) - med)
    outro = float(np.mean(db[t > dur - 4]) - med)
    nwords, text = vocals_check(path) if check_vocals else (None, "")
    return {
        "file": os.path.basename(path), "duration_s": round(dur, 1), "lufs": I, "lra": LRA,
        "tempo_bpm": round(float(np.atleast_1d(tempo)[0]), 1),
        "loudness_10s_db": [round(x, 1) for x in win],
        "speech_band_share": round(float(speech), 2), "low_share": round(float(low), 2), "high_share": round(float(high), 2),
        "jumps_s": jumps[:20], "silent_share": round(silent, 3),
        "intro_vs_median_db": round(intro, 1), "outro_vs_median_db": round(outro, 1),
        "vocal_words": nwords, "vocal_text": text,
    }


def verdict(r):
    notes = []
    if r["vocal_words"] and r["vocal_words"] > 8:
        notes.append(f"VOCALS detected ({r['vocal_words']} words) — reject for narration beds")
    if r["speech_band_share"] > 0.55:
        notes.append("heavy energy in the speech band — will mask the narrator unless ducked hard")
    if r["lra"] and r["lra"] > 12:
        notes.append(f"wide dynamics (LRA {r['lra']}) — quiet parts vanish / loud parts poke through")
    if len(r["jumps_s"]) > 4:
        notes.append(f"{len(r['jumps_s'])} sudden loudness jumps — hits may fight speech")
    if r["silent_share"] > 0.08:
        notes.append("noticeable silent gaps")
    if r["intro_vs_median_db"] < -12:
        notes.append("long quiet intro — trim the start")
    return notes or ["OK as a narration bed"]


if __name__ == "__main__":
    args = sys.argv[1:]
    out = None
    if "--json" in args:
        out = args[args.index("--json") + 1]
        args = [a for a in args if a not in ("--json", out)]
    reports = []
    for p in args:
        r = analyze(p)
        r["verdict"] = verdict(r)
        reports.append(r)
        print(json.dumps(r, ensure_ascii=False, indent=1))
    if out:
        json.dump(reports, open(out, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
