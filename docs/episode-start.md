# Episode start: fetch, ingest, voice, sound

Moved out of CLAUDE.md on 2026-11-06 (CLAUDE.md is loaded into every agent's context; planners never need this). Still binding: read it before ingest, voice direction, the voice run or the sound fill.
The H2 runbook in CLAUDE.md points here: its step 1 = step 1 below, its step 4 = steps 2–2b, the sound kit = step 5.

## When the user says "dựng video E###" / "build E###" — fetch, ingest, voice, sound

These are the steps the H2 runbook above points to (its step 1 = step 1 here, its step 4 = steps 2–2b here; the sound kit = step 5).
Stop and report at any STOP.

1. **Fetch the locked script from Drive.** (Since 2026-12-10 the video system may write on Drive — CLAUDE.md Rules — but fetching
   a script changes nothing there; a locked script edited on Drive is a re-ingest with `--force`.)
   - Drive search: `title = 'H2-E001-1_script_final.md'` (v5; older: `E###_script_final.md`) (Drive connector `search_files`).
     Not found → STOP: the script is not locked yet; tell the user. Never use a draft Google Doc.
   - Folder name: v5 = the story folder name with the video number, e.g. Drive `H2-E001_firefighter_zombie` →
     `--folder H2-E001-1_firefighter_zombie` (older: the parent folder name, e.g. `E001_doctor_zombie`).
   - `download_file_content` → decode base64 → save to the scratchpad (check the byte size equals Drive's `fileSize`) → ingest:
     `node pipeline/ingest.mjs --file <tmp.md> --folder <folder name> --drive-file-id <id> --drive-modified <modifiedTime>`
     Since 2026-12-10 only H3 scripts are ingested (CLAUDE.md "H3 ONLY"); a finished H2 episode (or the E000 fixture) needs `--legacy-h2`.
   - Exit 2 = `status` is not `locked` → STOP. Exit 3 = a different locked script was already
     ingested → ask the user before `--force` (the old copy is kept).
   - Show the ingest warnings to the user (segment count, unknown tags, long Situation Bars,
     parts that do not open on [HOOK] / end on [CLIFF]).
   - Script format v2 (since E001 rev. 2026-10-14): `### Part N · Title` headings split the story into
     parts (frontmatter `parts` gives titles; `short_title` is ignored — no Shorts, owner 2026-12-11), `@ STATUS · DAY 7 · Label: value · …`
     lines are silent data cards (never narrated), and the tags [HOOK] [PROBLEM] [CLIFF] [RULE] [MYSTERY]
     [COUNTER] are known. `counter` in the frontmatter names the running number charted on status cards.
   - Writing Rules v4 (from 2026-10-16, first: E003 re-lock): a story read aloud, not a report: no "First problem:",
     "File note:", "The limit:", "<Job>'s rule N" labels, no [RULE]/[PROBLEM] → no rule cards. Sentences are longer
     (~16 words): the cutter splits a long line at the narrator's breath pauses (`edit.clause_split_s`) and each
     piece carries `clause` = its words → draw that clause. Facts are woven into the story: put FILE NOTE `facts` there.
     A re-locked script on an episode already built: move the old build to `_v1/` and mark matching frames
     `reuse: "_v1/images/<old>.jpg"` (copied, not redrawn; `review.mjs --new` shows only the new drawings).
   - Writing Rules 5.8 (from 2026-10-17): a `% CAST · You (firefighter, POV) · Mira (voice only) · eight infected · total 13`
     line under every Situation Bar is the SOURCE OF TRUTH for who is in each scene, how many and their state. It is
     never read or shown (parser kind `cast`, no line number, so narration ids are unchanged); `shots.json →
     scenes[k].cast` carries it into planning. Every person in the frontmatter (protagonist, loved_one, supporting,
     extras) gets a `cast.json` entry with `aliases` matching the cast-line names; looks follow style v4.1 (owner chose
     2026-10-17: translate clothing looks into headwear + 1–2 accessories, e.g. green paramedic jacket → green scarf with
     a cross pin; no numbers on badges). `plan-merge.mjs` warns when a shot shows a named person not in its scene's line
     (thought bubbles excepted). Planning prompts must state counts ("exactly eight infected") and never draw a person the
     line marks "voice only" or gone. Segments since 2026-10-17: 6 = Life goes on, 7 = Scorecard (parser maps by name).
   - Choice beats: handled in the SCRIPT (owner 2026-11-06): the writing system now always writes `[CHOICE]` lines as decisive
     actions, so build them as written — never cut or rewrite a `[CHOICE]` line. Ingest only warns on a leftover hesitation line
     ("You could X, or Y."). The closing open question stays.
   - Only the README + the final script are needed. Do not read the tracker or story system to build.
2. **Voice direction (before the voice, every episode):** read the whole script and write
   `episodes/<ep>/voice/direction.json` → `{ "lines": { "<line id>": { exaggeration, cfg_weight, pause_after, say, note } } }`
   for the lines that need a different delivery than their tags give: hooks and cliffhangers (land them,
   extra air after), dread/whisper beats (lower cfg = slower), sudden alarm/twist (exaggeration 0.85–0.9),
   relief beats ("Glass, not teeth."), grief (0.4–0.5, slower), quoted dialogue (who speaks, how — **owner 2026-11-28**: rapid multi-speaker exchanges MUST use distinct character voices via `direction.json` `"voices"` + `"parts"` with reference clips from `channel/voice_samples/`, and trim repetitive `"he said / she said / X said"` tags while syncing each character's `say` mouth animation), the
   scorecard numbers (scoring v7 also reads "Expected: <Label>, <n>. Proved: <Label>, <n>.": keep the two sentences in one line, numbers in words), and `say` for anything Chatterbox may misread (abbreviations, numbers, names).
   Base = 0.7 / 0.35 (the owner's pick, clip D); tags shift it (DANGER +0.1, TWIST/RESCUE +0.15, PAUSE −0.2…).
   Typically 40–60 of ~190 lines get an entry; the rest follow the tags.
   Never write "…" before a short tail in `say` ("…on the quay... Your hotel's.") — Chatterbox loops the tail ("Your hotel's.
   Your hotel's."); use a full stop + `pause_after`. The voice QC hears every take with Whisper (`voice.chatterbox.qc.asr`,
   default on, model `asr_model` = whisper-base.en) and retakes a repeated phrase, a runaway tail or dropped words (owner 2026-10-31).
2b. **Voice + cut:** `node pipeline/run.mjs voice E###` → narration, `timeline.json`,
   skeleton `cast.json` + `shots.json`. Engine = `channel.config.json → voice.engine_id`: `kokoro` (flat,
   fast) or `chatterbox` (expressive; own Python 3.11 venv at `~/.cache/sbp/chatterbox/venv`, run by
   `pipeline/tts_chatterbox.py` + `pipeline/chatterbox_opt.py`: selective `bf16` on T3 & S3Gen flow estimator, offloaded conditioning encoders, Static KV Cache + CUDA Graph decoder, dynamic runaway cap, async CPU Whisper QC — ~2.2 GB VRAM, ~0.55× RTF on RTX 3050; per-line emotion from the script tags). Check the reported length and any line the QC flags (`! QC`) — listen, then fix with a `say`/`exaggeration` override and `--only <ids>` (after a render: add `--keep-timing`, then `run.mjs patch` — step 9 of the H2 runbook).
5. **Sound:** `node pipeline/audio-lib.mjs fill E###` generates (ElevenLabs sound-generation) every
   SFX cue the plan names that the channel library lacks, from the cue's `desc`, and adds it to the
   library for future episodes. Music beds come from the channel kit (`audio-lib.mjs seed`, once).
   ElevenLabs keys: one per line in `ref & docs/.secrets/Eleven-lab-api-key.txt`; one lane per key, round robin,
   bad/empty keys retire automatically (exit 6 only when all are gone). Current keys are free plan: SFX works,
   Music API does not. Music beds come from Lyria 3 Pro via OpenRouter (`audio-lib.mjs lyria`, key
   `ref & docs/.secrets/Openrouter-key.txt`, ~$0.08/track, prompts in `channel/audio/gemini_music_prompts.json`,
   keep them SHORT). 24 beds / 9 moods exist; ElevenLabs 30 s loops are only a fallback.
   **Ambience/BGM never loop short (owner 2026-10-19):** after `fill`, run `node pipeline/audio-lib.mjs takes E###` — it makes
   extra 30 s takes of every looped ambience until the unique material covers the episode's longest bed; `build.mjs` joins
   the takes shuffled with crossfades, levelled, from a seeded start (a single 22 s file repeating = anomaly). Panic/crowd
   beds are a dense wash with no distinct screams (`--prompts`, `--replace`); distinct screams are one-shot cues. Music
   beds always use a composed track longer than the cue (anomaly otherwise).
