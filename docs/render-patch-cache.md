# Fixes after a render: patch and the block render cache

Moved out of CLAUDE.md on 2026-11-06 (CLAUDE.md is loaded into every agent's context, so rarely needed procedures live here). Still binding: read this file before doing this work.

   **Small fix after a render = patch, not a full render** (owner 2026-10-30, H1 + H2): every full render saves a fingerprint
   of the built project in `renders/.render_state.json`; after the fix, `run.mjs build E###` → `node pipeline/run.mjs patch
   E### --dry-run` (changed time ranges, padded to shot cuts + the final's keyframes) → `node pipeline/run.mjs patch E###`
   (renders only those ranges with the same settings, splices them in by stream copy, re-mixes the sound through the
   −14 LUFS pass only if it changed; checks the frame count and the frames at every join; `--clean` for the clean twin,
   `--shots <ids>` to add shots, `--keep-old`; `--audio-only` = a voice retake when the picture diff is only shared
   engine/template edits from other sessions: keep every old frame, re-mix the sound). It REFUSES when the timeline moved (length, segment starts, any
   timeline.json entry) → full render. Voice retakes keep the timeline: `node pipeline/run.mjs voice E### --only <ids>
   --keep-timing` (or `direction.json → lines.<id>.lock_len: true`; new seed via `seed`): each take is fitted to its old
   length (`voice_fit.py`: ±8 % tempo, else pad / shorter pauses; `forced` = listen) and tts.py says whether the timeline
   moved. Engine/cast/world changes touch every shot → STOP (full render, or `--ignore-global --shots <ids>`). A render
   made before 2026-10-30 has no state: `node pipeline/render-patch.mjs E### --baseline` if it shows the current build.
   **Block render cache (owner 2026-10-31: never re-render a whole video for a fix):** every full render seeds
   `renders/.chunks/<kind>/` — the final cut (stream copy) into ~90 s blocks, each named by the content hash of its window
   with every time RELATIVE to the block (`lib/chunk-hash.mjs`), edges anchored to shots. From then on `run.mjs render E###`
   re-plans the blocks on the current build, reuses every cached block (also when it only MOVED: a cut/added line or pause),
   renders only the missing ones, joins by stream copy, re-mixes the sound only if it changed (`render-chunks.mjs`;
   `run.mjs chunks E### render --dry-run` lists them; `seed` re-cuts the current final; `render --full` = old single pass).
   Since 2026-11-05 (H2-E027) a re-voiced line no longer defeats it: block times are relative to the exact anchor, the mouth
   envelope counts only inside `say` windows, and a `<hash>.sig.txt` per block lets a block whose timings differ only by ±4 ms
   rounding reuse its file ("cached (≈ timing)"). Re-seed after any patch (`chunks E### seed`), else the cache is stale.
   Small in-place fixes: `patch` (smaller ranges); timing changes: the cache. Say which and how long BEFORE rendering.
   **2026-11-13 (owner: "a fix in the first block re-rendered everything — only the edited part may re-render"):** three leaks
   fixed so a block whose content only MOVED is reused: (1) `envelope.py` stores its normalisation (`env.json → norm`: the 95th-
   percentile ref + the mouth-shape thresholds) and reuses it — before, re-voicing one line re-normalised every frame; delete
   env.json or pass `--renorm` to recompute; (2) `h2/stills.mjs` redraws a still only when its shot's stage JSON / plates changed
   (`images/<id>.key`) — before, every merge redrew every still and the status-card polaroids changed every block; (3) blocks of a
   build with a stored norm hash the mouths as `env5` = say windows + per talking shot its voice lines (relative start/end + wav
   hash) + the norm, instead of per-frame values — a sub-frame shift (any re-voiced line earlier) no longer changes the hash, a
   re-voiced line inside the block still does. Builds without `norm` (episodes rendered before 2026-11-13) keep `env3`, so their
   caches stay valid. Engine edits that a block does not use: `--ignore-global` as before.
   **Same day, second leak:** the manifest saved each block's anchor re-derived from its frame-ROUNDED start, while the block had been
   hashed against the EXACT anchor — the next render saw every element moved by up to ½ frame (> the ±4 ms sigMatch) and re-rendered
   all blocks. `writeMan` now saves the anchor the block was planned with. An engine fix that one block needs while `--ignore-global`
   keeps the rest: move that block's `<hash>.mp4` out of `.chunks/<kind>/` (to `.chunks/_aside/`) and run `render --ignore-global` —
   only it re-renders, on the current engine. A killed render can leave a `._<hash>.hf-transaction-*` folder in the cache (now removed
   by the cleanup) and a stale `~/.cache/hyperframes/locks/render.lock` whose pid Windows later reuses (the next render then "waits for
   another render" forever) — `gpu-guard` now moves such a lock aside when it wins the GPU.
   **2026-11-19 (H2-E019, owner: "the system re-renders only the parts I fixed"):** a shared TEMPLATE edit by another session
   (build.mjs / overlays.mjs CSS, e.g. the H2-SP01 machine-HUD rules) changes the static hash of every composition (`comp seg …`
   in the block signature), so every block missed although no pixel moved. Under `--ignore-global` a block that matches once its
   `comp …` lines are dropped (every timed element, tween, stage shot, plate and voice line equal / ±4 ms) is reused, listed
   "cached (template edit ignored)". Use it only when the template edit cannot touch the episode (read the diff first). The tween-duration
   leak is closed (2026-11-22): the hash is unchanged, but each signature also carries `twd` lines (a tween's text with its
   `duration:` values blanked + the values), and sigMatch reuses a block whose tweens differ only by durations within ±4 ms.
   **One segment per worker (2026-11-19):** HyperFrames' segmented capture hands each worker one SEGMENT (`HF_SEGMENT_FRAMES`,
   default 3000 frames = 100 s), so a ~90 s block or a short patch range was ONE segment = one worker whatever `--workers` said
   (rented PC: 11.3 fps at 4 workers → 35 fps at 4 segments, 47 fps at 8). `render-chunks.mjs` (blocks) and `render-patch.mjs`
   (ranges, `--shift-at` head) now set `HF_SEGMENT_FRAMES = ceil(frames / workers)` per render (`lib/segments.mjs`, capped at 3000,
   so full renders and their `--resume` plan are unchanged); an explicit `HF_SEGMENT_FRAMES` in the environment wins. Blocks
   rendered this way can carry extra keyframes inside; joins by stream copy are unaffected.

## Pre-render H2 QA gate, parallel merge gates & HyperFrames pinning (2026-11-30 P0)

- **Parallel read-only QA gates in `h2-merge` (`pipeline/h2/merge.mjs`):** mutating passes (`applyFuseTakes`, `applyCarry`, `shots.json` write, `filenotes.d` merge, and later `foley.mjs`) remain strictly sequential. All **22 read-only QA gates** (including the 6 previously manual fight/pose gates: `action-detail`, `fight-tempo`, `fight-level`, `fight-variety`, `tired-check`, `pose-pops`) run concurrently in a capped pool of **at most 4 workers** (heavy probes scheduled first; auto-throttled to **2 workers** when free RAM `< 4 GB` or `~/.cache/sbp/gpu.lock` has a live PID, or **1 worker** under `< 2 GB`). Before launching active gates, old JSON reports are removed so a crash can never leave a stale clean file behind; any crashed gate (or `ext-check` failure) writes an unwaivable `CRASH` record to `h2/gate_crashes.json`, and `h2/gates_meta.json` records `plan_hash` + whether `--no-gates` was passed.
- **Pre-render H2 Gate (`pipeline/h2/h2-gate.mjs`, `node pipeline/run.mjs h2-gate <EP>`):** summarizes all `h2/*_check.json` reports + `gate_crashes.json` + `build_report.json` before burning render time.
  - **Opt-in enforcement:** `render.mjs`, `render-chunks.mjs`, and `render-patch.mjs` (scoped to patched shots + expanded Master Take followers + global blockers/freshness) enforce the gate when `h2/cast.json` has `gate: 1` (automatically written by `h2-init` for all new episodes) or when `--gate` is passed; already-rendered legacy episodes without `cast.gate` log a non-blocking skip so `patch` and targeted block re-renders keep working. `--skip-qa`, `--notes-only`, `--tag`, `--draft`, and `--dry-run` bypass the gate.
  - **Freshness (always blocks):** stale reports (oldest report predating `shots.json`, `h2-merge --no-gates`, or any change to `shots.json` / `plates_meta` / `fg` / `cast` / `rig.js` / `stage.js` since the last merge) set `ok: false` and block render/patch.
  - **Tiers:** Tier 1 (`BLOCK`) holds reliable mechanical defects (`CRASH`, `build:MISSING/FAIL/FOLEY`, `ext-check:EXT_BAD`, `text-fit:CROP/LATE/SQUEEZE`, `pose-pops:POSEPOP/ERR`, `pop-check:POPIN/VANISH`, `fight-read:SKATE/FLIP/OVERLAP/FIRE/JITTER/SLOW`, `board-check`, `boat-check`, `dark-check`, `bound-check`, `lock-check`, `fire-check`, `injury-check`, `action-detail:ARMED`). Wildcard waivers (`*` and `--waive-gate`) are **forbidden** on Tier 1 `BLOCK` codes (both in CLI and runtime evaluation — must fix or waive one shot at a time; `CRASH` is unwaivable). Tier 2 (`REVIEW`) holds context-sensitive checks (`cross-check`, `push-check`, `threat-check`, `fight-read:RUSH`, non-ARMED `action-detail`, `fight-tempo/level/variety`, `tired-check`, `stealth-check`, `weather-check`, `framing`).
  - **Shot-hash waivers (`h2/qa_waivers.json`):** `h2-gate <EP> --waive <gate>:<code|*>:<shot|*> --reason "<why>"` pins `shot_hash` (stage + duration + plate meta/`fg`; `depth` excluded), `shots_hashes` (exact map of currently failing shots for Tier 2 `*`), or `plan_hash` (for shot-less items `-`). Editing a shot or re-measuring its plate/`fg` expires its waivers; a `cast.json` or engine change does not expire waivers (the engine is rebundled almost daily) but makes the reports stale (`gates_meta.plan_hash`), so render blocks until `h2-merge` re-runs the gates (`[EXPIRED WAIVERS]`); unhashed waivers are rejected, and `*` waivers never pre-waive future failing shots.
- **Stricter `pop-check.mjs` & fixed `pose-pops.mjs`:** `pop-check.mjs` exempts `painted: "open"` doors and already-open door objects only when the actor is inside the door's 2-D `inDoorBox` (both X and Y) AND moves out of/into the doorway, exempts `fg` plate cut-outs only when every body point is covered by opaque polygons (`alpha >= 0.85`, `z > cy`), and ignores duplicate/already-visible no-op `show` steps. `pose-pops.mjs` uses shared `engine-node.mjs` + `takes.mjs` at 30 fps (exact parity with the original probe without the `removeAttribute` crash).
- **Centralized HyperFrames pinning (`pipeline/lib/common.mjs`):** `HF_RENDER` (`hyperframes@0.9.28`) and `HF_SNAP` (`hyperframes@0.8.156`) are exported once and used by every `npx` caller across `pipeline/` (zero unpinned `npx hyperframes` calls). `weapon-check.mjs` now runs automatically inside `h2-bundle`.

## P1 Operational Hardening (2026-11-30)

- **P1-1 Safe `h2/preview/stills_*` cleanup (`pipeline/h2/stills.mjs`):** after generating stills, `safeCleanStillsDirs()` removes only real `h2/preview/stills_*` temporary directories (`--keep-preview` to retain, `--clean-only` to clean without re-rendering). Every directory and nested entry is verified with `lstatSync` (`!isSymbolicLink()`) + `realpathSync` containment and deleted bottom-up with `unlinkSync`/`rmdirSync` — never follows Windows NTFS junctions or symlinks.
- **P1-2 `H2Hand` (`Segoe Print`) font check (`visual-smoke.mjs` + `visual_smoke.py` + `pipeline/remote/check-font.mjs` + `bench.ps1`):** verifies `document.fonts.check` (weights 400 & 700) plus distinct canvas glyph width vs fallback monospace/sans-serif in Chrome during `run.mjs h2-smoke`, and checks both Windows installed fonts (early `-NoRender` guard) and real Chrome `document.fonts.check` inside the remote bench kit (`make-bench-kit.mjs` ships `check-font.mjs`). Fails loudly on missing Segoe Print instead of silently falling back and breaking `text-fit`.
- **P1-3 Post-render MP4 QC (`pipeline/qc-mp4.mjs`, `node pipeline/run.mjs qc <EP>`):** strictly read-only (`ffprobe` + parallel `-f null -` video/audio FFmpeg passes; NEVER re-encodes the final MP4) and report-only by default (exit 0 unless `--strict`). Auto-runs non-blocking after `final` renders in `render.mjs` / `render-chunks.mjs` (`--no-qc` to skip, writes `renders/<EP>_final_qc.json`). Checks A/V sync (`<= 0.5 s`), EBU R128 loudness (`|I - target| <= 1.5 LU`) & True Peak (`<= +0.3 dBTP` via fast `ebur128=peak=true`), unintended `BLACK` (`>= 0.5 s`), `FREEZE_CUT` (`>= 2.0 s` across plate/layout cuts) / `FREEZE` (`>= 3.0 s` at `-60 dB` on moving-cam shots), and dead `SILENCE` (`<= -55 dB` for `>= 2.5 s`). Calibrated on `H2-E039_final.mp4` (`CLEAN`, `0B/11F/0S` excluded) and `H2-E040_final.mp4` (caught 1 real 3.37 s clamped-camera freeze on `sh_s4_079`, `0B/7F/0S` excluded), automatically excluding merged cold-open freeze/rewind windows, still-camera shots, cards, pre-scorecard mystery breath, and ending case-file cards.
- **P1-4 Extended `visual-smoke` to motion 32–51 + opt-in kits (`pipeline/h2/fixtures/smoke/m32_51.json` + `baselines/m51_*.png`):** additive 6-scene suite (`m51_weather_rain`, `m51_dark_beam`, `m51_boat3d_water`, `m51_briefing_hud`, `m51_trap_fire_scav`, `m51_master_take`) reusing the frozen plates/cast without modifying `fixture.json` or m29–m31 baselines. Verifies storm/wind/lightning, darkness mask + torch `light_beam`, 3-D speedboat with zero camera roll, `briefing` HUD rendering, campfire + `stash` rummage + wire `trap`, and Master Take single-DOM-mount continuity across a shot boundary (`--freeze-m32-51` refreshes only `m32_51` baselines). `visual-smoke.mjs` now also guards against shared-GPU contention via `gpuStatus()` (refuses to launch Chrome while a render holds `~/.cache/sbp/gpu.lock` unless `--force-gpu`).
- **P1-5 Five new animal foley species without bumping `FOLEY_V` (`pipeline/foley-kit.mjs`, `pipeline/h2/foley.mjs`, `pipeline/h2/foley-lib.mjs`):** added 10 additive foley groups (`cat-meow`, `cat-hiss`, `goat-bleat`, `goat-butt`, `pig-oink`, `pig-squeal`, `chicken-cluck`, `chicken-squawk`, `wolf-howl`, `wolf-growl`) into `channel/audio/foley_kit.json` and `channel/audio/library.json` (7 hot ElevenLabs sources declipped via `volume=-6dB,adeclip`, all 10 final hits verified `0.000%` clip, `pk <= -1.24 dBFS`, zero background hiss, and audited by ear). `FOLEY_V` remains `17`, and `foley.mjs` now tracks per-group `kit_groups` signatures (`shotKitValid`) so purely additive kit additions never wipe or recompute unaffected shots in existing episodes' `h2/foley.json`.


