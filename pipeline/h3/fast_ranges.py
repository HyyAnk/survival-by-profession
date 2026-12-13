"""Bound actual GPU concurrency and balance expensive overlay captures."""
import json
import math
import os
import re

MAX_WORKERS = 4


def canvas_bars_enabled() -> bool:
    return os.environ.get("SBP_H3_CANVAS_BAR") != "0"


def worker_count(requested, frames):
    return max(1, min(MAX_WORKERS, int(requested), math.ceil(frames / 300)))


def split_frames_weighted(comp_path, total_frames, fps, n_workers, offset=0):
    if n_workers <= 1 or not os.path.exists(comp_path):
        return [(round(total_frames * k / n_workers), round(total_frames * (k + 1) / n_workers)) for k in range(n_workers)]
    with open(comp_path, "r", encoding="utf-8") as f:
        html = f.read()
    m_ov = re.search(r"^\s*const OVERLAY_WINDOWS = (.*);\s*$", html, re.M)
    m_t0 = re.search(r"^\s*const __T0 = ([-\d.]+);", html, re.M)
    ov = json.loads(m_ov.group(1)) if m_ov else []
    if canvas_bars_enabled():
        # A lone situation bar normally costs one GPU frame. Keep weights for overlapping cards.
        ov = [win for win in ov if win.get("opaque") or not re.fullmatch(r"h3-bar-\d+", win.get("id") or "")]
    t0 = float(m_t0.group(1)) if m_t0 else 0.0
    if not ov:
        return [(round(total_frames * k / n_workers), round(total_frames * (k + 1) / n_workers)) for k in range(n_workers)]
    # Weight DOM overlay frames higher (clip ~4x, opaque card ~8x) so workers finish simultaneously
    cum = [0.0] * (total_frames + 1)
    for i in range(total_frames):
        t = t0 + (offset + i) / fps
        w = 1.0
        for win in ov:
            if float(win.get("start", 0)) - 1e-4 <= t < float(win.get("end", 0)) - 1e-4:
                w = 8.0 if win.get("opaque") else 4.5
                break
        cum[i + 1] = cum[i] + w
    total_w = cum[total_frames]
    ranges = []
    cur = 0
    for k in range(n_workers):
        if k == n_workers - 1:
            nxt = total_frames
        else:
            target = total_w * (k + 1) / n_workers
            nxt = cur
            while nxt < total_frames and cum[nxt] < target:
                nxt += 1
        if nxt > cur:
            ranges.append((cur, nxt))
            cur = nxt
    return ranges
