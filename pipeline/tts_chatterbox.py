"""Narration with Chatterbox (Resemble AI, MIT) — the expressive engine. Runs inside its own Python 3.11
venv (torch + CUDA, see channel.config.json → voice.chatterbox.python); `tts.py` calls it when
voice.engine_id == "chatterbox", then assembles narration.wav + timeline.json as usual.

    <venv python> pipeline/tts_chatterbox.py <episode_dir> [--force] [--only s2_004,s2_005] [--keep-timing]
                                            [--dtype bf16|fp32] [--asr-device cpu|cuda]

Writes voice/lines/<id>.wav and the same voice/voice.json manifest entries as the Kokoro path.
Model "original" (0.5B) supports per-line emotion. Per line, in order of priority:
  1. episodes/<ep>/voice/direction.json → lines[id] = {exaggeration, cfg_weight, temperature, say, pause_after, note}
     (the "voice direction" pass Claude writes after reading the script: emphasis, pace, pronunciation)
  2. the line's script tags (TAG_EMOTION below), relative to the channel base (channel.config.json)
  3. the channel base (voice.chatterbox.exaggeration / cfg_weight)
Model "turbo" (350M) ignores exaggeration; expression comes from the reference voice and [sigh]-style tags.
Every take is checked (speech rate, runaway length, and by ear: Whisper flags repeated phrases / dropped words);
a bad take is regenerated with the next seed.

Official accelerated runtime (`chatterbox_opt.py`, owner-approved 2026-11-29):
  - Selective bf16 on T3 + S3Gen flow estimator (Conformer encoder & HiFiGAN vocoder stay fp32)
  - Offload one-time conditioning encoders (s3gen.tokenizer, speaker_encoder, ve) to CPU (~530 MB VRAM freed)
  - Static KV Cache + CUDA Graph T3 decoder (0.000000 diff vs LlamaModel, ~93 tok/s on RTX 3050)
  - Fast GPU sampling + dynamic max_new_tokens runaway cap + skip vocoder on runaway retries
  - Perth watermark applied only on winning takes + async CPU Whisper QC overlapped with GPU generation
"""
import argparse, hashlib, json, os, re, sys, time
from collections import deque
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

# Script tag → (Δexaggeration, Δcfg_weight) relative to the channel base (0.7 / 0.35 = the owner's pick).
# Higher exaggeration = more intense and faster; lower cfg = slower, more deliberate delivery.
TAG_EMOTION = [
    ({"TWIST", "RESCUE"}, (+0.15, -0.07)),
    ({"DANGER", "FIGHT", "COLD"}, (+0.10, -0.05)),  # COLD: the cold open (owner 2026-11-18), voiced like danger
    ({"HOOK", "CLIFF", "BET", "MYSTERY", "EXHIBIT"}, (+0.05, -0.03)),  # EXHIBIT: opening frame F4 (2026-11-20), a case exhibit read with a touch of mystery
    ({"PAUSE", "LESSON"}, (-0.20, +0.10)),
    ({"JOKE"}, (-0.05, +0.05)),
    ({"RULE", "SURVIVAL"}, (0.0, +0.05)),
]

# Words Chatterbox tends to misread when written as-is.
SAY = [(re.compile(r"\bER\b"), "E.R."), (re.compile(r"\bICU\b"), "I.C.U."), (re.compile(r"\s*×\s*"), " by ")]
CAPS = re.compile(r"\b[A-Z]{2,}\b")
ACRONYMS = {"TV", "CCTV", "SOS", "GPS", "CPR", "ATM", "ID", "UK", "US", "USA", "NHS", "OK", "HGV", "DIY", "PA", "AM", "PM", "CB", "VHF"}
STOP = {"the", "a", "an", "and", "to", "of", "you", "it", "in", "on", "your", "he", "his", "she", "her", "is", "at", "i"}


def load_json(p, default=None):
    if not os.path.exists(p):
        return default
    with open(p, "r", encoding="utf-8") as f:
        return json.load(f)


def save_json(p, d):
    tmp = p + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp, p)


def clamp(x, lo, hi):
    return max(lo, min(hi, x))


def emotion(tags, base):
    for keys, (de, dc) in TAG_EMOTION:
        if keys & set(tags):
            return round(clamp(base[0] + de, 0.25, 1.2), 2), round(clamp(base[1] + dc, 0.15, 0.7), 2)
    return base


def spoken_text(text):
    t = text.replace("—", ", ").replace("–", ", ").replace(" · ", ", ").replace("“", '"').replace("”", '"').replace("’", "'")
    for rx, rep_ in SAY:
        t = rx.sub(rep_, t)
    # words written in CAPITALS for emphasis (OFF THE STONE, ELLIS. DEAF.) are read as words, not spelled letter by letter
    # (owner 2026-10-21, H2-E005); real acronyms stay
    return CAPS.sub(lambda m: m.group(0) if m.group(0) in ACRONYMS else m.group(0).capitalize(), t)


def check_asr_text(text, heard):
    """Compare script text vs Whisper transcript; return list of QC issues."""
    W = lambda s: re.sub(r"[^a-z0-9' ]", " ", s.lower()).split()
    s, h = W(text), W(heard)
    grams = lambda ws, n: [" ".join(ws[j:j + n]) for j in range(len(ws) - n + 1)]
    issues = []
    for n in (1, 2, 3):
        hg, sg = grams(h, n), grams(s, n)
        for g in sorted(set(hg)):
            if n == 1 and g in STOP:
                continue
            if hg.count(g) >= 2 and hg.count(g) > sg.count(g):
                issues.append(f"repeat '{g}'")
    if len(h) - len(s) >= 3:
        issues.append(f"{len(h) - len(s)} extra words")
    if len(s) >= 5 and len(h) < 0.6 * len(s):
        issues.append("dropped words")
    return issues


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("episode_dir")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--only", default="")
    # --keep-timing: every line voiced in this run keeps the length of the take it replaces (voice_fit.py), so
    # timeline.json does not move and the fix can be patched into the render (render-patch.mjs); per line:
    # direction.json → lines.<id>.lock_len: true
    ap.add_argument("--keep-timing", action="store_true")
    ap.add_argument("--dtype", choices=["bf16", "fp32"], default=None, help="Override compute dtype (default: channel.config.json -> bf16)")
    ap.add_argument("--asr-device", choices=["cpu", "cuda"], default=None, help="Override Whisper QC device (default: cpu async)")
    a = ap.parse_args()

    cfg = load_json(os.path.join(ROOT, "channel", "channel.config.json"))["voice"]
    cb = cfg.get("chatterbox", {})
    model_kind = cb.get("model", "original")
    ref = cb.get("reference")  # path relative to the project, or null = the model's built-in voice
    ref_path = os.path.join(ROOT, ref) if ref else None
    base = (cb.get("exaggeration", 0.55), cb.get("cfg_weight", 0.4))
    temperature = cb.get("temperature", 0.8)
    seed = cb.get("seed", 7)
    qc = {"min_wps": 1.6, "max_wps": 3.8, "max_line_s_per_word": 0.75, "retries": 2, **cb.get("qc", {})}
    use_watermark = bool(cb.get("watermark", True))

    ep_dir = os.path.abspath(a.episode_dir)
    ep = load_json(os.path.join(ep_dir, "episode.json"))
    out_dir = os.path.join(ep_dir, "voice", "lines")
    os.makedirs(out_dir, exist_ok=True)
    manifest_p = os.path.join(ep_dir, "voice", "voice.json")
    manifest = load_json(manifest_p, {"lines": {}})
    only = set(x for x in a.only.split(",") if x)
    dir_all = load_json(os.path.join(ep_dir, "voice", "direction.json"), {}) or {}
    direction = dir_all.get("lines", {})
    # direction.json → "pronounce": { "Margot": "Margo" } — whole-word respellings for every line without its own `say`
    # (H2-E015: names Chatterbox misreads everywhere)
    pron = [(re.compile(r"\b" + re.escape(k) + r"\b"), v) for k, v in (dir_all.get("pronounce") or {}).items()]

    import torch, torchaudio as ta
    import torchaudio.functional as AF
    import chatterbox_opt as opt
    from voice_fit import fit, wav_frames

    todo = []
    lines = list(ep["lines"])
    # v5 Ep. 1 ends on the OPEN case file: the narrator says "Case still open." right after the stamp (owner 2026-10-17);
    # a pseudo-line, mixed in by tts.py at the stamp, never part of the script or the timeline's narration
    if ep.get("format") == "v5" and (ep.get("story") or {}).get("ep") == 1:
        lines.append({"id": "end_case_open", "kind": "narration", "text": cfg.get("case_open_line", "Case still open."), "tags": ["CLIFF"]})
    for l in lines:
        if l["kind"] != "narration":
            continue
        d = direction.get(l["id"], {})
        exg, cfgw = emotion(l.get("tags", []), base)
        exg, cfgw = d.get("exaggeration", exg), d.get("cfg_weight", cfgw)
        temp = d.get("temperature", temperature)
        # per-line `seed`: another take of the same text (H2-E021: a name at the start of a line lost its K on seed 7 only)
        lseed = d.get("seed", seed)
        say = d.get("say")
        if not say:
            say = spoken_text(l["text"])
            for rx, rep_ in pron:
                say = rx.sub(rep_, say)
        key = hashlib.sha256(f"cb|{model_kind}|{ref}|{exg}|{cfgw}|{temp}|{lseed}|{say}".encode()).hexdigest()[:16]
        # H2-SP01 (owner 2026-11-19): a line in several VOICES — direction lines.<id>.parts = [{ say, voice?, gap?, exaggeration?,
        # cfg_weight? }] (no voice = the narrator); voices from direction.json → "voices": { name: { reference, exaggeration?,
        # cfg_weight?, fx?: "ai" | "speaker" | "radio" | <ffmpeg -af string> } }. Lines without parts keep their old key.
        if d.get("parts"):
            say = " ".join(str(pp.get("say", "")).strip() for pp in d["parts"])
            vsig = json.dumps({k: (dir_all.get("voices") or {}).get(k) for k in sorted({pp.get("voice") for pp in d["parts"] if pp.get("voice")})}, sort_keys=True)
            key = hashlib.sha256(f"cbp|{model_kind}|{ref}|{exg}|{cfgw}|{temp}|{lseed}|{json.dumps(d['parts'], sort_keys=True)}|{vsig}".encode()).hexdigest()[:16]
        p = os.path.join(out_dir, f"{l['id']}.wav")
        prev = manifest["lines"].get(l["id"])
        fresh = prev and prev.get("key") == key and os.path.exists(p)
        if only and l["id"] not in only:
            continue
        if fresh and not a.force and not only:
            continue
        lock = a.keep_timing or bool(d.get("lock_len"))
        todo.append((l, exg, cfgw, temp, say, key, p, lseed, lock))
    if not todo:
        print("[chatterbox] all lines up to date", flush=True)
        return

    t_start = time.perf_counter()
    device = "cuda" if torch.cuda.is_available() else "cpu"
    opt.enable_fast_cuda()
    is_orig = model_kind != "turbo"
    t3_dtype = opt.resolve_dtype(a.dtype or cb.get("dtype", "bf16"), device) if is_orig else torch.float32

    if model_kind == "turbo":
        from chatterbox.tts_turbo import ChatterboxTurboTTS as M
    else:
        from chatterbox.tts import ChatterboxTTS as M
    model = M.from_pretrained(device=device)
    if ref_path:
        model.prepare_conditionals(ref_path, exaggeration=base[0])

    # ---- H2-SP01: several voices in one line (direction parts). Prepare all needed voices BEFORE offloading
    # one-time conditioning encoders (s3gen.tokenizer 495 MB + speaker_encoder 28 MB + ve 6 MB) to CPU.
    FX = {
        "ai": "highpass=f=140,lowpass=f=9000,chorus=0.7:0.9:22:0.28:0.3:1.6,aecho=0.85:0.5:16:0.18",
        "speaker": "highpass=f=380,lowpass=f=4300,acrusher=bits=11:mix=0.22,aecho=0.8:0.4:9:0.2",
        "radio": "highpass=f=330,lowpass=f=3100,acompressor=threshold=0.1:ratio=6,acrusher=bits=10:mix=0.18,volume=1.6",
    }
    voices_cfg = dir_all.get("voices") or {}
    conds_cache = {None: getattr(model, "conds", None)}
    multi = [x for x in todo if direction.get(x[0]["id"], {}).get("parts")]
    single = [x for x in todo if not direction.get(x[0]["id"], {}).get("parts")]
    offloaded = False

    def prepare_voice(name):
        if name in conds_cache:
            return
        vc = voices_cfg.get(name)
        if not vc or not vc.get("reference"):
            raise SystemExit(f"[chatterbox] direction.json voices.{name} has no reference")
        if offloaded:
            opt.restore_cond_encoders(model, device)
        model.prepare_conditionals(os.path.join(ROOT, vc["reference"]), exaggeration=vc.get("exaggeration", base[0]))
        if is_orig and t3_dtype != torch.float32:
            opt.cast_t3_cond(model.conds.t3, device, t3_dtype)
        conds_cache[name] = model.conds
        if offloaded:
            opt.offload_cond_encoders(model)

    needed_voices = sorted({pp.get("voice") for x in multi for pp in direction[x[0]["id"]]["parts"] if pp.get("voice")})
    for vname in needed_voices:
        prepare_voice(vname)
    model.conds = conds_cache[None]
    if device == "cuda":
        opt.offload_cond_encoders(model)
        offloaded = True
        if is_orig:
            opt.apply_precision(model, conds_cache, device, t3_dtype)

    def use_voice(name):
        if name not in conds_cache:
            prepare_voice(name)
        model.conds = conds_cache[name]

    def trim(wav):
        # trim leading/trailing silence so tts.py controls the gaps
        x = wav[0]
        idx = (x.abs() > 0.004).nonzero()
        if len(idx):
            s0 = max(0, int(idx[0]) - int(0.03 * model.sr))
            s1 = min(len(x), int(idx[-1]) + int(0.09 * model.sr))
            wav = wav[:, s0:s1]
        return wav

    # QC by ear (H2-E019, owner 2026-10-31): Chatterbox sometimes loops the tail of a line ("Your hotel's. Your hotel's.",
    # "Five, five") — the rate/length check lets a 2-word repeat through, so Whisper hears every take and a take with a
    # repeated phrase, a runaway tail or a dropped half counts as bad (next seed). qc.asr: false switches it off.
    asr_fast = None
    asr_device = a.asr_device or qc.get("asr_device") or "cpu"
    if qc.get("asr", True):
        asr_model = qc.get("asr_model", "openai/whisper-base.en")
        try:
            if asr_device == "cpu":
                opt.configure_cpu_threads_for_overlap()
            asr_fast = opt.FastCpuWhisper(model_name=asr_model, device=asr_device)
        except Exception as e:  # no transformers / model in this venv: keep the old rate/length QC
            print(f"[chatterbox] ASR check off ({e.__class__.__name__}: {e})", flush=True)

    use_async_qc = bool(asr_fast is not None and asr_device == "cpu" and len(single) > 1)
    alloc_gb, res_gb = opt.vram_report_gb()
    dt_lbl = "bf16" if t3_dtype == torch.bfloat16 else "fp32"
    asr_lbl = "off" if asr_fast is None else (f"{asr_device}-async" if use_async_qc else asr_device)
    print(f"[chatterbox] {model_kind} dtype={dt_lbl} graph={'on' if is_orig and device=='cuda' else 'off'} asr={asr_lbl} watermark={use_watermark} vram={alloc_gb:.2f}GB (res {res_gb:.2f}GB) todo={len(todo)}", flush=True)

    def heard_problems(text, wav):
        if asr_fast is None:
            return None, []
        x = AF.resample(wav[0].detach().cpu().float(), model.sr, 16000).numpy()
        heard = asr_fast.transcribe(x)
        return heard, check_asr_text(text, heard)

    def apply_fx(wav, fx):
        if not fx:
            return wav
        import subprocess, tempfile
        af = FX.get(fx, fx)
        with tempfile.TemporaryDirectory() as td:
            a_, b_ = os.path.join(td, "a.wav"), os.path.join(td, "b.wav")
            ta.save(a_, wav.cpu(), model.sr)
            subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", a_, "-af", af, "-ar", str(model.sr), "-ac", "1", b_], check=True)
            y, sr_ = ta.load(b_)
        return y

    def gen_one_take(text, exg_, cfgw_, temp_, seed_, *, has_more_retries=False):
        """Generate one candidate take. Returns (wav_trimmed_or_None, hit_eos, n_tok)."""
        torch.manual_seed(seed_)
        if torch.cuda.is_available():
            torch.cuda.manual_seed(seed_)
        if is_orig:
            max_tok = opt.calc_max_tokens(text, qc["max_line_s_per_word"])
            w_, hit_eos, n_tok = opt.fast_generate_raw(
                model,
                text,
                exaggeration=exg_,
                cfg_weight=cfgw_,
                temperature=temp_,
                max_new_tokens=max_tok,
                skip_vocoder_on_cap=has_more_retries,
            )
            if w_ is None:
                return None, hit_eos, n_tok
            return trim(w_), hit_eos, n_tok
        w_ = trim(model.generate(text, temperature=temp_))
        return w_, True, 0

    def finalize_wav(wav, lock_n):
        """Apply optional Perth watermark (for original raw takes) and lock_len fit."""
        if is_orig:
            wav = opt.apply_watermark(model, wav, enabled=use_watermark)
        dur = wav.shape[1] / model.sr
        locked = None
        if lock_n:
            y, locked = fit(wav[0].cpu().numpy(), model.sr, lock_n, lock_max)
            wav, dur = torch.from_numpy(y).unsqueeze(0), lock_n / model.sr
        return wav, dur, locked

    lock_max = cfg.get("lock_tempo_max", 0.08)
    flagged = []

    # ---- Multi-voice lines (direction.json -> lines.<id>.parts) ----
    def best_take(line_id, text, exg_, cfgw_, temp_, seed_):
        words_ = max(1, len(text.split()))
        best_ = None
        for k_ in range(qc["retries"] + 1):
            has_more = k_ < qc["retries"]
            w_, hit_eos, n_tok = gen_one_take(text, exg_, cfgw_, temp_, seed_ + k_, has_more_retries=has_more)
            if w_ is None:
                print(f"[chatterbox] {line_id} part take {k_+1}: runaway cap ({n_tok} tok, no EOS) — retrying", flush=True)
                continue
            dur_ = w_.shape[1] / model.sr
            wps_ = words_ / max(dur_, 0.1)
            ok_ = hit_eos and qc["min_wps"] <= wps_ <= qc["max_wps"] and dur_ <= words_ * qc["max_line_s_per_word"] + 1.0
            heard_, issues_ = heard_problems(text, w_) if ok_ else (None, [])
            if issues_:
                ok_ = False
                print(f"[chatterbox] {line_id} part take {k_+1}: {'; '.join(issues_)} — heard \"{heard_}\"", flush=True)
            sc_ = abs(wps_ - 2.7)
            if best_ is None or (ok_ and not best_[1]) or (ok_ == best_[1] and sc_ < best_[2]):
                best_ = (w_, ok_, sc_, k_)
            if ok_:
                break
        if best_ is None:
            w_, _, _ = gen_one_take(text, exg_, cfgw_, temp_, seed_ + qc["retries"], has_more_retries=False)
            if w_ is None:
                w_ = torch.zeros(1, int(0.5 * model.sr))
            best_ = (w_, False, 99.0, qc["retries"])
        w_out = opt.apply_watermark(model, best_[0], enabled=use_watermark) if is_orig else best_[0]
        return w_out, best_[1], best_[3]

    for i, (l, exg, cfgw, temp, say, key, p, lseed, lock) in enumerate(multi):
        d = direction[l["id"]]
        chunks, all_ok, last_k = [], True, 0
        spans, at_n = [], 0   # where each part's voice sits in the line (samples) → voice.json spans (H3 speech.mjs: mouths)
        for j, pp in enumerate(d["parts"]):
            vname = pp.get("voice")
            vc = voices_cfg.get(vname, {}) if vname else {}
            use_voice(vname)
            w, ok, k = best_take(l["id"], str(pp.get("say", "")).strip(), pp.get("exaggeration", vc.get("exaggeration", exg)), pp.get("cfg_weight", vc.get("cfg_weight", cfgw)), temp, lseed + 101 * j)
            w = apply_fx(w, pp.get("fx", vc.get("fx")))
            all_ok = all_ok and ok
            last_k = max(last_k, k)
            if chunks:
                gap_n = int(float(pp.get("gap", 0.16)) * model.sr)
                chunks.append(torch.zeros(1, gap_n))
                at_n += gap_n
            chunks.append(w.cpu())
            spans.append([at_n, at_n + w.shape[-1], pp.get("voice") or "narrator"])
            at_n += w.shape[-1]
        use_voice(None)
        wav = torch.cat(chunks, dim=1)
        raw_n = wav.shape[1]
        dur = wav.shape[1] / model.sr
        locked = None
        lock_n = wav_frames(p) if lock and os.path.exists(p) else None
        if lock_n:
            y, locked = fit(wav[0].numpy(), model.sr, lock_n, lock_max)
            wav, dur = torch.from_numpy(y).unsqueeze(0), lock_n / model.sr
        k_n = (wav.shape[1] / raw_n) if raw_n else 1.0
        spans = [[round(a * k_n / model.sr, 3), round(b * k_n / model.sr, 3), v] for a, b, v in spans]
        if not all_ok:
            flagged.append(l["id"])
        ta.save(p, wav, model.sr)
        manifest["lines"][l["id"]] = {"key": key, "duration": round(dur, 3), "sr": model.sr, "engine": f"chatterbox-{model_kind}", "exaggeration": exg, "cfg_weight": cfgw, "seed": lseed + last_k, "qc_ok": all_ok, "voices": [pp.get("voice") or "narrator" for pp in d["parts"]], "spans": spans, **({"lock": locked} if locked else {})}
        print(f"[chatterbox] parts {i+1}/{len(multi)} {l['id']} {dur:.2f}s voices={'+'.join(pp.get('voice') or 'narrator' for pp in d['parts'])}{'' if all_ok else '  ! QC: check this line'}", flush=True)
    if multi:
        save_json(manifest_p, manifest)

    # ---- Single-voice narration lines ----
    if not use_async_qc:
        for i, (l, exg, cfgw, temp, say, key, p, lseed, lock) in enumerate(single):
            words = max(1, len(say.split()))
            best = None
            lock_n = wav_frames(p) if lock and os.path.exists(p) else None
            if lock and lock_n is None:
                print(f"[chatterbox] {l['id']}: no previous take to keep the timing of — voiced unlocked", flush=True)
            for k in range(qc["retries"] + 1):
                has_more = k < qc["retries"]
                wav, hit_eos, n_tok = gen_one_take(say, exg, cfgw, temp, lseed + k, has_more_retries=has_more)
                if wav is None:
                    print(f"[chatterbox] {l['id']} take {k+1}: runaway cap ({n_tok} tok, no EOS) — retrying", flush=True)
                    continue
                dur = wav.shape[1] / model.sr
                wps = words / max(dur, 0.1)
                ok = hit_eos and qc["min_wps"] <= wps <= qc["max_wps"] and dur <= words * qc["max_line_s_per_word"] + 1.0
                heard, issues = heard_problems(say, wav) if ok else (None, [])
                if issues:
                    ok = False
                    print(f"[chatterbox] {l['id']} take {k+1}: {'; '.join(issues)} — heard \"{heard}\"", flush=True)
                if ok and lock_n:
                    ok = not fit(wav[0].cpu().numpy(), model.sr, lock_n, lock_max)[1]["forced"]
                score = abs(wps - 2.7)
                if best is None or (ok and not best[2]) or (ok == best[2] and score < best[3]):
                    best = (wav, dur, ok, score, k)
                if ok:
                    break
            if best is None:
                wav, _, _ = gen_one_take(say, exg, cfgw, temp, lseed + qc["retries"], has_more_retries=False)
                if wav is None:
                    wav = torch.zeros(1, int(0.5 * model.sr))
                best = (wav, wav.shape[1] / model.sr, False, 99.0, qc["retries"])
            wav, dur, ok, _, k = best
            wav, dur, locked = finalize_wav(wav, lock_n)
            if not ok:
                flagged.append(l["id"])
            ta.save(p, wav.cpu(), model.sr)
            manifest["lines"][l["id"]] = {"key": key, "duration": round(dur, 3), "sr": model.sr, "engine": f"chatterbox-{model_kind}", "exaggeration": exg, "cfg_weight": cfgw, "seed": lseed + k, "qc_ok": ok, **({"lock": locked} if locked else {})}
            lk = f"  [locked {locked['raw_s']:.2f}s -> {locked['target_s']:.2f}s: {locked['how']}]" if locked else ""
            print(f"[chatterbox] {i+1}/{len(single)} {l['id']} {dur:.2f}s exg={exg} cfg={cfgw}{'' if k == 0 else f' (take {k+1})'}{lk}{'' if ok else '  ! QC: check this line'}", flush=True)
            if (i + 1) % 10 == 0:
                save_json(manifest_p, manifest)
    else:
        # Async CPU QC overlap: GPU generates line N+1 while CPU thread runs Whisper QC for line N.
        # Failed ASR takes are queued back to GPU for the next retry seed (keeping exact same QC logic & retry count).
        max_retries = qc["retries"]
        pending = deque()
        for item in single:
            l, exg, cfgw, temp, say, key, p, lseed, lock = item
            lock_n = wav_frames(p) if lock and os.path.exists(p) else None
            if lock and lock_n is None:
                print(f"[chatterbox] {l['id']}: no previous take to keep the timing of — voiced unlocked", flush=True)
            pending.append({
                "l": l, "exg": exg, "cfgw": cfgw, "temp": temp, "say": say,
                "key": key, "p": p, "lseed": lseed, "lock_n": lock_n,
                "words": max(1, len(say.split())), "k": 0, "best": None,
            })
        retry_q = deque()
        in_flight = deque()
        done_count = 0
        total_single = len(single)
        max_in_flight = 2

        def cpu_qc_worker(say_, wav_, dur_, wps_, hit_eos_, lock_n_, k_):
            ok_ = hit_eos_ and qc["min_wps"] <= wps_ <= qc["max_wps"] and dur_ <= max(1, len(say_.split())) * qc["max_line_s_per_word"] + 1.0
            heard_, issues_ = heard_problems(say_, wav_) if ok_ else (None, [])
            if issues_:
                ok_ = False
            if ok_ and lock_n_:
                ok_ = not fit(wav_[0].cpu().numpy(), model.sr, lock_n_, lock_max)[1]["forced"]
            return ok_, heard_, issues_, wav_, dur_, wps_, k_

        def commit_line(st):
            nonlocal done_count
            wav_, dur_, ok_, _, k_ = st["best"]
            wav_, dur_, locked_ = finalize_wav(wav_, st["lock_n"])
            if not ok_:
                flagged.append(st["l"]["id"])
            ta.save(st["p"], wav_.cpu(), model.sr)
            manifest["lines"][st["l"]["id"]] = {
                "key": st["key"], "duration": round(dur_, 3), "sr": model.sr,
                "engine": f"chatterbox-{model_kind}", "exaggeration": st["exg"],
                "cfg_weight": st["cfgw"], "seed": st["lseed"] + k_, "qc_ok": ok_,
                **({"lock": locked_} if locked_ else {}),
            }
            done_count += 1
            lk = f"  [locked {locked_['raw_s']:.2f}s -> {locked_['target_s']:.2f}s: {locked_['how']}]" if locked_ else ""
            print(f"[chatterbox] {done_count}/{total_single} {st['l']['id']} {dur_:.2f}s exg={st['exg']} cfg={st['cfgw']}{'' if k_ == 0 else f' (take {k_+1})'}{lk}{'' if ok_ else '  ! QC: check this line'}", flush=True)
            if done_count % 10 == 0:
                save_json(manifest_p, manifest)

        def drain_one():
            st, fut = in_flight.popleft()
            ok_, heard_, issues_, wav_, dur_, wps_, k_ = fut.result()
            if issues_:
                print(f"[chatterbox] {st['l']['id']} take {k_+1}: {'; '.join(issues_)} — heard \"{heard_}\"", flush=True)
            score = abs(wps_ - 2.7)
            best = st["best"]
            if best is None or (ok_ and not best[2]) or (ok_ == best[2] and score < best[3]):
                st["best"] = (wav_, dur_, ok_, score, k_)
            if ok_ or k_ >= max_retries:
                commit_line(st)
            else:
                st["k"] = k_ + 1
                retry_q.append(st)

        with ThreadPoolExecutor(max_workers=1) as pool:
            while retry_q or pending or in_flight:
                while in_flight and in_flight[0][1].done():
                    drain_one()
                while len(in_flight) >= max_in_flight:
                    drain_one()
                if not retry_q and not pending:
                    if in_flight:
                        drain_one()
                    continue
                st = retry_q.popleft() if retry_q else pending.popleft()
                k = st["k"]
                has_more = k < max_retries
                wav, hit_eos, n_tok = gen_one_take(st["say"], st["exg"], st["cfgw"], st["temp"], st["lseed"] + k, has_more_retries=has_more)
                if wav is None:
                    print(f"[chatterbox] {st['l']['id']} take {k+1}: runaway cap ({n_tok} tok, no EOS) — retrying", flush=True)
                    if has_more:
                        st["k"] = k + 1
                        retry_q.append(st)
                    else:
                        if st["best"] is None:
                            w_fb, _, _ = gen_one_take(st["say"], st["exg"], st["cfgw"], st["temp"], st["lseed"] + k, has_more_retries=False)
                            if w_fb is None:
                                w_fb = torch.zeros(1, int(0.5 * model.sr))
                            st["best"] = (w_fb, w_fb.shape[1] / model.sr, False, 99.0, k)
                        commit_line(st)
                    continue
                dur = wav.shape[1] / model.sr
                wps = st["words"] / max(dur, 0.1)
                rate_ok = hit_eos and qc["min_wps"] <= wps <= qc["max_wps"] and dur <= st["words"] * qc["max_line_s_per_word"] + 1.0
                if not rate_ok:
                    score = abs(wps - 2.7)
                    best = st["best"]
                    if best is None or (not best[2] and score < best[3]):
                        st["best"] = (wav, dur, False, score, k)
                    if has_more:
                        st["k"] = k + 1
                        retry_q.append(st)
                    else:
                        commit_line(st)
                    continue
                fut = pool.submit(cpu_qc_worker, st["say"], wav, dur, wps, hit_eos, st["lock_n"], k)
                in_flight.append((st, fut))

    save_json(manifest_p, manifest)
    elapsed = time.perf_counter() - t_start
    total_audio = sum(manifest["lines"].get(x[0]["id"], {}).get("duration", 0.0) for x in todo)
    rtf = elapsed / total_audio if total_audio > 0 else 0.0
    print(f"[chatterbox] done: {len(todo)} line(s) ({total_audio/60:.2f} min audio) in {elapsed/60:.2f} min (RTF {rtf:.2f}x)", flush=True)
    if flagged:
        print(f"[chatterbox] {len(flagged)} line(s) failed QC after retries (listen to them): {', '.join(flagged)}", flush=True)


if __name__ == "__main__":
    sys.exit(main())
