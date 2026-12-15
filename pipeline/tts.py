"""Stage 2 — narration with Kokoro-82M (the same model + voices HyperFrames' `hyperframes tts` uses),
loaded once for the whole episode. Writes one wav per narration line, then assembles
narration.wav with the timing rules from channel.config.json and writes timeline.json.

    python pipeline/tts.py <episode_dir> [--voice am_michael] [--speed 1.0] [--force] [--only s2_004,s2_005] [--keep-timing]

--keep-timing (or direction.json → lines.<id>.lock_len: true): a retaken line keeps the exact length of the take it
replaces (voice_fit.py), so timeline.json does not move and render-patch.mjs can re-render just the changed shots.

Timing model (seconds):
  - each Situation Bar line reserves `situation_bar_lead_s` of air before the next narration
  - `line_gap_s` between narration lines; a [PAUSE] tag adds `pause_tag_s`
  - `segment_gap_s` before each new segment (except the first)
"""
import json, os, re, sys, hashlib, argparse
import numpy as np
import soundfile as sf

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CACHE = os.path.join(os.path.expanduser("~"), ".cache", "hyperframes", "tts")
MODEL = os.path.join(CACHE, "models", "kokoro-v1.0.onnx")
VOICES = os.path.join(CACHE, "voices", "voices-v1.0.bin")


def load_json(p):
    with open(p, "r", encoding="utf-8") as f:
        return json.load(f)


def save_json(p, d):
    tmp = p + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp, p)


def tts_text(text):
    # Kokoro reads these more naturally.
    t = text.replace("—", ", ").replace("–", ", ").replace(" · ", ", ")
    t = t.replace("“", '"').replace("”", '"').replace("’", "'")
    return t


def trim_silence(samples, sr, thresh=0.004, pad=0.03):
    a = np.abs(samples)
    idx = np.where(a > thresh)[0]
    if len(idx) == 0:
        return samples
    s = max(0, idx[0] - int(pad * sr))
    e = min(len(samples), idx[-1] + int(pad * sr * 3))
    return samples[s:e]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("episode_dir")
    ap.add_argument("--voice")
    ap.add_argument("--speed", type=float)
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--only", default="")
    ap.add_argument("--engine", choices=["kokoro", "chatterbox"])
    # --estimate: write timeline.json from known/estimated line lengths without generating audio, so the shot
    # cut, the plan and the images can start while the (slow) expressive voice is still being recorded.
    ap.add_argument("--estimate", action="store_true")
    ap.add_argument("--keep-timing", action="store_true")
    ap.add_argument("--dtype", choices=["bf16", "fp32"], default=None)
    ap.add_argument("--asr-device", choices=["cpu", "cuda"], default=None)
    a = ap.parse_args()

    cfg = load_json(os.path.join(ROOT, "channel", "channel.config.json"))["voice"]
    voice = a.voice or cfg["voice"]
    speed = a.speed or cfg["speed"]
    lang = cfg.get("lang", "en-us") if voice.startswith("a") else "en-gb"
    ep_dir = os.path.abspath(a.episode_dir)
    ep = load_json(os.path.join(ep_dir, "episode.json"))
    out_dir = os.path.join(ep_dir, "voice", "lines")
    os.makedirs(out_dir, exist_ok=True)
    manifest_p = os.path.join(ep_dir, "voice", "voice.json")
    manifest = load_json(manifest_p) if os.path.exists(manifest_p) else {"lines": {}}
    only = set(x for x in a.only.split(",") if x)

    engine = a.engine or cfg.get("engine_id", "kokoro")
    if a.estimate:
        engine = "estimate"
    todo = [l for l in ep["lines"] if l["kind"] == "narration"]
    if engine == "estimate":
        todo = []
    elif engine == "chatterbox":
        # Chatterbox runs in its own Python 3.11 venv (torch + CUDA); it writes the same
        # voice/lines/<id>.wav files and manifest entries, then we assemble below.
        import subprocess
        cb = cfg.get("chatterbox", {})
        py = os.path.expanduser(cb.get("python", "~/.cache/sbp/chatterbox/venv/Scripts/python.exe"))
        cmd = (
            [py, os.path.join(ROOT, "pipeline", "tts_chatterbox.py"), ep_dir]
            + (["--force"] if a.force else [])
            + (["--only", a.only] if a.only else [])
            + (["--keep-timing"] if a.keep_timing else [])
            + (["--dtype", a.dtype] if a.dtype else [])
            + (["--asr-device", a.asr_device] if a.asr_device else [])
        )
        # one GPU job at a time, machine-wide (owner 2026-10-24 / 2026-11-05): lib/gpu-guard.mjs waits for a running render
        # or another voice run (any session, IDE or terminal), holds the GPU lock while Chatterbox runs, then frees it
        guard = os.path.join(ROOT, "pipeline", "lib", "gpu-guard.mjs")
        cmd = ["node", guard, "run", "--what", f"voice {ep.get('episode_id', os.path.basename(ep_dir))}", "--"] + cmd
        r = subprocess.run(cmd)
        if r.returncode != 0:
            sys.exit(r.returncode)
        manifest = load_json(manifest_p)
        voice, speed = f"chatterbox:{cb.get('reference', 'default')}", 1.0
        todo = []
    else:
        import kokoro_onnx

        model = kokoro_onnx.Kokoro(MODEL, VOICES)
    dp = os.path.join(ep_dir, "voice", "direction.json")
    casting = load_json(dp) if os.path.exists(dp) else {}
    direction = casting.get("lines", {})
    directed = ep.get("method") == "H3" and (
        ep["front"].get("narration_mode") == "third_person" or any(l.get("direction") for l in ep["lines"])
    )
    for i, l in enumerate(todo):
        performer = voice
        if directed and l.get("dialogue"):
            parts = direction.get(l["id"], {}).get("parts", [])
            actor = parts[0].get("voice") if len(parts) == 1 else l["speaker"]
            ref = casting.get("voices", {}).get(actor, {}).get("reference", "")
            sample = re.fullmatch(r"([ab][fm]_[a-z]+)_x1\.00\.mp3", os.path.basename(ref))
            if not sample or sample[1] == voice:
                raise ValueError(f"{l['id']}: run dialogue-voices first or use Chatterbox for custom voices")
            performer = sample[1]
        key = hashlib.sha256(f"{performer}|{speed}|{l['text']}".encode()).hexdigest()[:16]
        p = os.path.join(out_dir, f"{l['id']}.wav")
        prev = manifest["lines"].get(l["id"])
        fresh = prev and prev.get("key") == key and os.path.exists(p)
        if fresh and not a.force and not (only and l["id"] in only):
            continue
        if only and l["id"] not in only and fresh:
            continue
        samples, sr = model.create(tts_text(l["text"]), voice=performer, speed=speed,
                                   lang=lang if performer == voice else ("en-us" if performer.startswith("a") else "en-gb"))
        samples = trim_silence(np.asarray(samples, dtype=np.float32), sr)
        locked = None
        if (a.keep_timing or direction.get(l["id"], {}).get("lock_len")) and os.path.exists(p):
            from voice_fit import fit
            samples, locked = fit(samples, sr, sf.info(p).frames, cfg.get("lock_tempo_max", 0.08))
        sf.write(p, samples, sr)
        manifest["lines"][l["id"]] = {"key": key, "duration": round(len(samples) / sr, 3), "sr": sr, **({"voice": performer} if directed else {}), **({"lock": locked} if locked else {})}
        lk = f"  [locked {locked['raw_s']:.2f}s -> {locked['target_s']:.2f}s: {locked['how']}]" if locked else ""
        print(f"[tts] {i+1}/{len(todo)} {l['id']} {len(samples)/sr:.2f}s{lk}{'  ! forced fit: listen' if locked and locked['forced'] else ''}", flush=True)
    if not a.estimate:  # the voice engine may be writing this manifest right now
        manifest.update({"voice": voice, "speed": speed, "lang": lang})
        save_json(manifest_p, manifest)

    # ---- assemble narration + timeline ----
    # voice direction (episodes/<ep>/voice/direction.json): extra air after chosen lines
    dp = os.path.join(ep_dir, "voice", "direction.json")
    direction = (load_json(dp).get("lines", {}) if os.path.exists(dp) else {})
    tl_p = os.path.join(ep_dir, "timeline.json")
    old_tl = load_json(tl_p) if os.path.exists(tl_p) else None
    gap, pause, seg_gap, bar_lead = cfg["line_gap_s"], cfg["pause_tag_s"], cfg["segment_gap_s"], cfg["situation_bar_lead_s"]
    # H2-E037 pass D2: the cold open's exit (guide/set-pieces.md "Cold open" → "the flash exit"); absent = freeze + rewind
    cp_ = os.path.join(ep_dir, "h2", "cast.json")
    coo_ = (load_json(cp_).get("cold_open_out") if os.path.exists(cp_) else None)
    cold_flash = coo_ == "flash" or (isinstance(coo_, dict) and bool(coo_.get("flash")))
    t = 0.35  # small head
    chunks = []
    timeline = []
    last_seg = None
    sr = None
    # ending: the open question gets a silent, creepy hold before the closing "File closed." line,
    # and the file-closed card holds a while after it (channel.config voice.ending_hold_s / file_closed_tail_s)
    narr = [l for l in ep["lines"] if l["kind"] == "narration"]
    # closing line = "File closed." or "The <job> file closed."
    closing = narr[-1]["id"] if narr and re.search(r"(^|\s)file closed\.?$", narr[-1]["text"].strip(), re.I) else None
    # scorecard after the coda (since 2026-10-17): the coda's open question gets only a short breath
    # (voice.mystery_hold_s, ambience keeps playing) before the scorecard, instead of pause + segment gap
    segs_in_order = [l["segment"] for l in ep["lines"]]
    # scorecard / coda segment numbers: 6 / 7, or parts+1 / parts+2 in one-video stories (episode.json -> roles)
    SC = (ep.get("roles") or {}).get("scorecard", 6)
    CO = (ep.get("roles") or {}).get("coda", 7)
    coda_last = None
    if CO in segs_in_order and SC in segs_in_order and segs_in_order.index(CO) < segs_in_order.index(SC):
        coda_n = [l for l in narr if l["segment"] == CO]
        coda_last = coda_n[-1]["id"] if coda_n else None
    elif ep.get("format") == "v5" and SC in segs_in_order:
        # script system v5 (Ep. 2 / one video): the scorecard follows the last story line of the last part directly
        before = [l for l in narr if l["segment"] != SC and segs_in_order.index(l["segment"]) < segs_in_order.index(SC)]
        coda_last = before[-1]["id"] if before else None
    skip_seg_gap = False
    tail = 1.5
    # script system v5: parts are not shown on screen (no chapter cards → no chapter gap); the first bar of each
    # new day opens with a full-screen day card ("DAY 7", voice.day_card_s) before the scene
    v5 = ep.get("format") == "v5"
    day_card = cfg.get("day_card_s", 1.3)
    for l in ep["lines"]:
        if l["id"] == closing:
            t += cfg.get("ending_hold_s", 3.5)
            tail = cfg.get("file_closed_tail_s", 4.0)
        if last_seg is not None and l["segment"] != last_seg and skip_seg_gap:
            skip_seg_gap = False
        elif last_seg is not None and l["segment"] != last_seg:
            t += cfg.get("chapter_gap_s", seg_gap) if not v5 and l["segment"] in cfg.get("chapter_segments", []) else seg_gap
        last_seg = l["segment"]
        if l["kind"] == "action":
            end = t + l["seconds"]
            timeline.append({**l, "start": round(t, 3), "end": round(end, 3)})
            t = end
            continue
        if l["kind"] == "cast":
            # "% CAST" lines are planning data: no time, no voice; kept in the timeline for the planner
            timeline.append({"id": l["id"], "kind": "cast", "segment": l["segment"], "scene": l["scene"], "part": l.get("part"), "text": l["text"], "cast": l.get("cast"), **({"stage": l["stage"]} if l.get("stage") else {}), "start": round(t, 3)})
            continue
        if l["kind"] == "bar":
            # owner 2026-10-17: no day card on the very first scene of a video — it opens straight on the hook picture
            # (the Situation Bar still shows the day); later new days keep their full-screen card
            # sequels (docs/series-sequel.md, 2026-11-11): the "> PREVIOUSLY" recap bar does not count — the first story scene after
            # the recap opens on the same plate with no day card (the recap's grade wipes off into it)
            # opening frame F4 (README 2026-11-19): the "> EXHIBIT" bar does not count either — Day 0 after the exhibit opens with no card
            first_bar = not any(e["kind"] == "bar" and not e.get("recap") and not e.get("exhibit") for e in timeline)
            dc = day_card if v5 and l.get("new_day") and not first_bar and not l.get("recap") else 0
            # cold open (owner 2026-11-18, docs/script-agent-opening-hook-prompt.md): the "> COLD OPEN · DAY 30" scene is told first;
            # the first story bar after it opens on a longer card "30 DAYS EARLIER / DAY 0" (voice.cold_open_card_s)
            prev_bars = [e for e in timeline if e["kind"] == "bar"]
            earlier = None
            if dc and prev_bars and prev_bars[-1].get("cold") and prev_bars[-1].get("cold_day") is not None and l.get("day") is not None:
                earlier = prev_bars[-1]["cold_day"] - l["day"]
                dc = cfg.get("cold_open_card_s", 2.4)
                # owner 2026-11-20 (H2-E038): the cold open's last shot freezes and the whole cold open RUNS BACKWARDS to its first
                # picture before the card — extra seconds after the last cold line (voice.cold_open_rewind_s, cold-open.mjs reverse pieces)
                # H2-E037 pass D2 (2026-11-30): a FLASH exit (h2/cast.json → cold_open_out: "flash" | { flash: {…} }) blows out to white on
                # the last cold line instead — no rewind, only a short white hold before the card (voice.cold_open_flash_s)
                t += cfg.get("cold_open_flash_s", 0.5) if cold_flash else cfg.get("cold_open_rewind_s", 0)
            timeline.append({"id": l["id"], "kind": "bar", "segment": l["segment"], "scene": l["scene"], "part": l.get("part"), "text": l["text"], "start": round(t, 3), **({"day": l["day"], "day_card": dc} if dc else {}), **({"day_card_earlier": earlier} if earlier else {}), **({"recap": True} if l.get("recap") else {}), **({k: l[k] for k in ("memory", "memory_day", "prologue", "hide") if l.get(k) is not None}), **({"cold": True, **({"cold_day": l["cold_day"]} if l.get("cold_day") is not None else {})} if l.get("cold") else {}), **({"exhibit": True, **({"exhibit_day": l["exhibit_day"]} if l.get("exhibit_day") is not None else {})} if l.get("exhibit") else {})})
            t += dc + bar_lead
            continue
        if l["kind"] == "card":
            # a silent full-screen data card (e.g. @ STATUS): the narration waits for it
            hold = cfg.get("card_hold_s", 3.2)
            # H2-SP01 v13: "@ HUD" = a silent readout over a first-person picture — a shorter beat than a full card
            if (l.get("card") or {}).get("type") == "hud":
                hold = cfg.get("hud_card_hold_s", 2.8)
            timeline.append({"id": l["id"], "kind": "card", "segment": l["segment"], "scene": l["scene"], "part": l.get("part"), "text": l["text"], "card": l["card"], "start": round(t, 3), "end": round(t + hold, 3)})
            t += hold + gap
            continue
        # direction.json lines[id].lead: silence before this line so a loud SFX (alarm, horn, crash) finishes first
        lead = float(direction.get(l["id"], {}).get("lead", 0))
        t += lead
        p = os.path.join(out_dir, f"{l['id']}.wav")
        if a.estimate:
            # real length when this line is already recorded, else ~2.6 words/s (Chatterbox base delivery)
            known = manifest["lines"].get(l["id"], {}).get("duration") if os.path.exists(p) else None
            dur = known or (len(l["text"].split()) / cfg.get("estimate_wps", 2.6) + 0.25)
            sr = sr or 24000
        else:
            samples, sr = sf.read(p, dtype="float32")
            if samples.ndim > 1:
                samples = samples.mean(axis=1)
            dur = len(samples) / sr
            chunks.append((t, samples))
        timeline.append({"id": l["id"], "kind": "narration", "segment": l["segment"], "scene": l["scene"], "part": l.get("part"), "text": l["text"], "tags": l["tags"], "start": round(t, 3), "end": round(t + dur, 3), **({"lead": lead} if lead else {})})
        if l["id"] == coda_last:
            t += dur + cfg.get("mystery_hold_s", 1.0)
            skip_seg_gap = True
        else:
            t += dur + gap + (pause if "PAUSE" in l["tags"] else 0) + float(direction.get(l["id"], {}).get("pause_after", 0))
    # v5 Ep. 1 ends on its cliff with no scorecard: the case file is left OPEN (owner 2026-10-17) — a silent card
    # after the last line ("CASE OPEN · DAY 30", "Ep. 2 · Breakout"); ambience keeps playing under it
    if v5 and (ep.get("story") or {}).get("ep") == 1 and narr:
        last = ep["lines"][-1]
        t0 = t + cfg.get("open_file_hold_s", 0.5)
        t1 = t0 + cfg.get("open_file_s", 6.0)
        timeline.append({"id": "end_fileopen", "kind": "ending", "segment": last["segment"], "scene": last["scene"], "part": last.get("part"), "text": "CASE OPEN", "start": round(t0, 3), "end": round(t1, 3)})
        # "Case still open." spoken right after the stamp slams (build.mjs: stamp at min(dur - 2.2, 2.0) s into the card)
        cp = os.path.join(ep_dir, "voice", "lines", "end_case_open.wav")
        if not a.estimate and os.path.exists(cp):
            cs, csr = sf.read(cp, dtype="float32")
            if cs.ndim > 1:
                cs = cs.mean(axis=1)
            at = t0 + min(cfg.get("open_file_s", 6.0) - 2.2, 2.0) + cfg.get("case_open_voice_after_stamp_s", 0.45)
            chunks.append((at, cs))
            timeline.append({"id": "end_case_open", "kind": "ending_voice", "segment": last["segment"], "scene": last["scene"], "part": last.get("part"), "text": cfg.get("case_open_line", "Case still open."), "start": round(at, 3), "end": round(at + len(cs) / csr, 3)})
        t, tail = t1, 0.2
    total = t + tail
    if a.estimate:
        chunks = None
    sr = sr or 24000  # A standalone silent scene has no recorded lines.
    buf = None if a.estimate else np.zeros(int(total * sr) + 1, dtype=np.float32)
    for start, s in chunks or []:
        i0 = int(round(start * sr))
        buf[i0 : i0 + len(s)] += s
    if buf is not None:
        peak = float(np.max(np.abs(buf))) or 1.0
        buf = buf * min(1.0, 0.89 / peak)
        sf.write(os.path.join(ep_dir, "voice", "narration.wav"), buf, sr)

    segs = {}
    for e in timeline:
        s = segs.setdefault(e["segment"], {"segment": e["segment"], "start": e["start"], "end": e.get("end", e["start"])})
        s["end"] = max(s["end"], e.get("end", e["start"]))
    parts = {}
    for e in timeline:
        if e.get("part") is None:
            continue
        p = parts.setdefault(e["part"], {"part": e["part"], "start": e["start"], "end": e.get("end", e["start"])})
        p["end"] = max(p["end"], e.get("end", e["start"]))
    report_moves(old_tl, timeline, total, a.keep_timing)
    save_json(tl_p, {"voice": voice, "speed": speed, "estimated": bool(a.estimate), "duration": round(total, 3), "segments": list(segs.values()), "parts": list(parts.values()), "entries": timeline})
    words = sum(len(e["text"].split()) for e in timeline if e["kind"] == "narration")
    print(f"[tts] narration.wav {total/60:.2f} min, {words} words, {words/(total/60):.0f} wpm overall")


def report_moves(old, entries, total, keep_timing):
    """Did the timeline move? A moved timeline means a full render; an unmoved one can be patched (render-patch.mjs)."""
    if not old or old.get("estimated"):
        return
    prev = {e["id"]: e for e in old.get("entries", [])}
    moved = []
    for e in entries:
        o = prev.get(e["id"])
        if not o:
            continue
        d = max(abs(e["start"] - o["start"]), abs(e.get("end", e["start"]) - o.get("end", o["start"])))
        if d > 0.0005:
            moved.append((e, e["start"] - o["start"]))
    dd = total - old.get("duration", total)
    if not moved and abs(dd) <= 0.0005 and len(prev) == len(entries):
        print("[tts] timeline unchanged — a small fix can be patched into the render: node pipeline/run.mjs patch <EP> --dry-run", flush=True)
        return
    first = moved[0][0]["start"] if moved else 0
    big = max((abs(m) for _, m in moved), default=0)
    print(f"[tts] timeline MOVED: {len(moved)}/{len(entries)} entries from {int(first // 60)}:{first % 60:04.1f} (max {big:+.2f}s), "
          f"length {dd:+.2f}s -> the next render must be a full render{'' if keep_timing else ' (use --keep-timing / lock_len to retake lines without moving it)'}", flush=True)


if __name__ == "__main__":
    main()
