# Fixes after a render: patch and the block render cache

Moved out of CLAUDE.md on 2026-11-06 (CLAUDE.md is loaded into every agent's context, so rarely needed procedures live here). Still binding: read this file before doing this work.

   **Small fix after a render = patch, not a full render** (owner 2026-10-30, H2): every full render saves a fingerprint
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
   rounding reuse its file ("cached (≈ timing)"). Since 2026-11-30 (P2-2), `render-patch.mjs` automatically re-seeds
   `.chunks/<kind>/` whenever a cache already exists (`--no-reseed` to opt out); manual `chunks E### seed` is only needed
   if auto re-seed was skipped or failed. It never runs after `--ignore-global` or `--audio-only`: the unpatched frames still show the old build, and seeding them under the current build's block hashes would let a later plain `render` reuse old pixels as up to date (seed by hand only when every frame of the final shows this build).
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
   **Several timeline shifts: `--shifts auto` (2026-12-08, H2-E045 v07: P1 rewritten +62.1 s, then +63.8 / +65.233 / +64.667 s
   at three later edits).** `--shift-at` handles ONE constant Δ; `patch E### --shifts auto --ignore-global --shots <changed shots>
   --dry-run` reads a piecewise map off the build (old→new points from every timeline entry, segment host and clip; a gap
   between two points with the same whole-frame Δ = old picture, moved), renders fresh every changed zone (re-timed lines /
   clips, mixed or sub-frame Δs, new / removed lines and clips, changed plates, `--shots`) grown to the shot cuts, and
   stream-copies the old render's pieces between them (cut at its keyframes, each ≥ `--min-piece` 20 s) to their new place.
   The dry run prints the map, every FRESH range (new time) and copied piece, and ≈ minutes (2.1 s per fresh second + the
   ~8 min sound pass). `--shifts t1:Δ1,t2:Δ2` (old seconds : cumulative Δ) = the same plan, refused if the build disagrees.
   Checks: points inside each piece, frame totals, PSNR of each fresh range's unchanged edge frames vs the old render's
   mapped frames, decoded frames at every join, a fresh full mix + −14 LUFS. Clip hashes of moved shots are NOT compared
   (any re-merge changes them; the dry run counts them) — list every shot whose content changed in `--shots`.

## Pre-render H2 QA gate, parallel merge gates & HyperFrames pinning (2026-11-30 P0)

- **Parallel read-only QA gates in `h2-merge` (`pipeline/h2/merge.mjs`):** mutating passes (`applyFuseTakes`, `applyCarry`, `shots.json` write, `filenotes.d` merge, and later `foley.mjs`) remain strictly sequential. All **22 read-only QA gates** (including the 6 previously manual fight/pose gates: `action-detail`, `fight-tempo`, `fight-level`, `fight-variety`, `tired-check`, `pose-pops`) run concurrently in a capped pool of **at most 4 workers** (heavy probes scheduled first; auto-throttled to **2 workers** when free RAM `< 4 GB` or `~/.cache/sbp/gpu.lock` has a live PID, or **1 worker** under `< 2 GB`). Before launching active gates, old JSON reports are removed so a crash can never leave a stale clean file behind; any crashed gate (or `ext-check` failure) writes an unwaivable `CRASH` record to `h2/gate_crashes.json`, and `h2/gates_meta.json` records `plan_hash` + whether `--no-gates` was passed.
- **Pre-render H2 Gate (`pipeline/h2/h2-gate.mjs`, `node pipeline/run.mjs h2-gate <EP>`):** summarizes all `h2/*_check.json` reports + `gate_crashes.json` + `build_report.json` before burning render time.
  - **Opt-in enforcement:** `render.mjs`, `render-chunks.mjs`, and `render-patch.mjs` (scoped to patched shots + expanded Master Take followers + global blockers/freshness) enforce the gate when `h2/cast.json` has `gate: 1` (automatically written by `h2-init` for all new episodes) or when `--gate` is passed; already-rendered legacy episodes without `cast.gate` log a non-blocking skip so `patch` and targeted block re-renders keep working. `--skip-qa`, `--notes-only`, `--tag`, `--draft`, and `--dry-run` bypass the gate.
  - **Freshness (always blocks):** stale reports (oldest report predating `shots.json`, `h2-merge --no-gates`, or any change to `shots.json` / `plates_meta` / `fg` / `cast` / `rig.js` / `stage.js` since the last merge) set `ok: false` and block render/patch.
  - **Tiers:** Tier 1 (`BLOCK`) holds reliable mechanical defects (`CRASH`, `build:MISSING/FAIL/FOLEY`, `ext-check:EXT_BAD`, `text-fit:CROP/LATE/SQUEEZE`, `pose-pops:POSEPOP/ERR`, `pop-check:POPIN/VANISH`, `fight-read:SKATE/FLIP/OVERLAP/FIRE/JITTER/SLOW`, `board-check`, `boat-check`, `dark-check`, `bound-check`, `lock-check`, `fire-check`, `injury-check`, `action-detail:ARMED`). Wildcard waivers (`*` and `--waive-gate`) are **forbidden** on Tier 1 `BLOCK` codes (both in CLI and runtime evaluation — must fix or waive one shot at a time; `CRASH` is unwaivable). Tier 2 (`REVIEW`) holds context-sensitive checks (`cross-check`, `push-check`, `threat-check`, `fight-read:RUSH`, non-ARMED `action-detail`, `fight-tempo/level/variety`, `tired-check`, `stealth-check`, `weather-check`, `framing`).
  - **Shot-hash waivers (`h2/qa_waivers.json`):** `h2-gate <EP> --waive <gate>:<code|*>:<shot|*> --reason "<why>"` pins `shot_hash` (stage + duration + plate meta/`fg`; `depth` excluded), `shots_hashes` (exact map of currently failing shots for Tier 2 `*`), or `plan_hash` (for shot-less items `-`). Editing a shot or re-measuring its plate/`fg` expires its waivers; a `cast.json` or engine change does not expire waivers (the engine is rebundled almost daily) but makes the reports stale (`gates_meta.plan_hash`), so render blocks until `h2-merge` re-runs the gates (`[EXPIRED WAIVERS]`); unhashed waivers are rejected, and `*` waivers never pre-waive future failing shots.
  - **Stacked SFX + clipped stems (2026-11-30, H2-E040 32:09):** before `pipeline/h2/auto-sfx.mjs` every `h2-merge` re-added the motion 28 slow-motion whoosh / motion 29 notice sting to part shots without their own `sfx` (E037/E039/E040 carried 15–27 copies of one cue). The merge now strips and re-makes them once, and marks re-timed slow-motion cues `clock: "shot"` so they are never re-timed twice. `build.mjs` plays an auto cue once per time and reports any stack (`sfx stacked:` → h2-gate `build:STACK`); `premix.mjs` measures every segment stem and reports one past 0 dBFS (`premix: segN_fx peaks` → `build:CLIP`), both BLOCK. A rendered episode: `node pipeline/h2/auto-sfx-repair.mjs <EP>` (dry run) → `--write` → `run.mjs build` → `run.mjs patch <EP> --dry-run --audio-only` → `patch <EP> --audio-only` (picture kept; add `--ignore-global` when the engine changed since the render).
- **Stricter `pop-check.mjs` & fixed `pose-pops.mjs`:** `pop-check.mjs` exempts `painted: "open"` doors and already-open door objects only when the actor is inside the door's 2-D `inDoorBox` (both X and Y) AND moves out of/into the doorway, exempts `fg` plate cut-outs only when every body point is covered by opaque polygons (`alpha >= 0.85`, `z > cy`), and ignores duplicate/already-visible no-op `show` steps. `pose-pops.mjs` uses shared `engine-node.mjs` + `takes.mjs` at 30 fps (exact parity with the original probe without the `removeAttribute` crash).
- **Centralized HyperFrames pinning (`pipeline/lib/common.mjs`):** `HF_RENDER` (`hyperframes@0.9.28`) and `HF_SNAP` (`hyperframes@0.8.156`) are exported once and used by every `npx` caller across `pipeline/` (zero unpinned `npx hyperframes` calls). `weapon-check.mjs` now runs automatically inside `h2-bundle`.

## P1 Operational Hardening (2026-11-30)

- **P1-1 Safe `h2/preview/stills_*` cleanup (`pipeline/h2/stills.mjs`):** after generating stills, `safeCleanStillsDirs()` removes only real `h2/preview/stills_*` temporary directories (`--keep-preview` to retain, `--clean-only` to clean without re-rendering). Every directory and nested entry is verified with `lstatSync` (`!isSymbolicLink()`) + `realpathSync` containment and deleted bottom-up with `unlinkSync`/`rmdirSync` — never follows Windows NTFS junctions or symlinks.
- **P1-2 `H2Hand` (`Segoe Print`) font check (`visual-smoke.mjs` + `visual_smoke.py` + `pipeline/remote/check-font.mjs` + `bench.ps1`):** verifies `document.fonts.check` (weights 400 & 700) plus distinct canvas glyph width vs fallback monospace/sans-serif in Chrome during `run.mjs h2-smoke`, and checks both Windows installed fonts (early `-NoRender` guard) and real Chrome `document.fonts.check` inside the remote bench kit (`make-bench-kit.mjs` ships `check-font.mjs`). Fails loudly on missing Segoe Print instead of silently falling back and breaking `text-fit`.
- **P1-3 Post-render MP4 QC (`pipeline/qc-mp4.mjs`, `node pipeline/run.mjs qc <EP>`):** strictly read-only (`ffprobe` + parallel `-f null -` video/audio FFmpeg passes; NEVER re-encodes the final MP4) and report-only by default (exit 0 unless `--strict`). Auto-runs non-blocking after `final` renders in `render.mjs` / `render-chunks.mjs` (`--no-qc` to skip, writes `renders/<EP>_final_qc.json`). Checks A/V sync (`<= 0.5 s`), EBU R128 loudness (`|I - target| <= 1.5 LU`) & True Peak (`<= +0.3 dBTP` via fast `ebur128=peak=true`), unintended `BLACK` (`>= 0.5 s`), `FREEZE_CUT` (`>= 2.0 s` across plate/layout cuts) / `FREEZE` (`>= 3.0 s` at `-60 dB` on moving-cam shots), and dead `SILENCE` (`<= -55 dB` for `>= 2.5 s`). Calibrated on `H2-E039_final.mp4` (`CLEAN`, `0B/11F/0S` excluded) and `H2-E040_final.mp4` (caught 1 real 3.37 s clamped-camera freeze on `sh_s4_079`, `0B/7F/0S` excluded), automatically excluding merged cold-open freeze/rewind windows, still-camera shots, cards, pre-scorecard mystery breath, and ending case-file cards.
- **P1-4 Extended `visual-smoke` to motion 32–51 + opt-in kits (`pipeline/h2/fixtures/smoke/m32_51.json` + `baselines/m51_*.png`):** additive 6-scene suite (`m51_weather_rain`, `m51_dark_beam`, `m51_boat3d_water`, `m51_briefing_hud`, `m51_trap_fire_scav`, `m51_master_take`) reusing the frozen plates/cast without modifying `fixture.json` or m29–m31 baselines. Verifies storm/wind/lightning, darkness mask + torch `light_beam`, 3-D speedboat with zero camera roll, `briefing` HUD rendering, campfire + `stash` rummage + wire `trap`, and Master Take single-DOM-mount continuity across a shot boundary (`--freeze-m32-51` refreshes only `m32_51` baselines). `visual-smoke.mjs` now also guards against shared-GPU contention via `gpuStatus()` (refuses to launch Chrome while a render holds `~/.cache/sbp/gpu.lock` unless `--force-gpu`).
- **P1-5 Five new animal foley species without bumping `FOLEY_V` (`pipeline/foley-kit.mjs`, `pipeline/h2/foley.mjs`, `pipeline/h2/foley-lib.mjs`):** added 10 additive foley groups (`cat-meow`, `cat-hiss`, `goat-bleat`, `goat-butt`, `pig-oink`, `pig-squeal`, `chicken-cluck`, `chicken-squawk`, `wolf-howl`, `wolf-growl`) into `channel/audio/foley_kit.json` and `channel/audio/library.json` (7 hot ElevenLabs sources declipped via `volume=-6dB,adeclip`, all 10 final hits verified `0.000%` clip, `pk <= -1.24 dBFS`, zero background hiss, and audited by ear). `FOLEY_V` remains `17`, and `foley.mjs` now tracks per-group `kit_groups` signatures (`shotKitValid`) so purely additive kit additions never wipe or recompute unaffected shots in existing episodes' `h2/foley.json`.
- **P1-6 Opt-in direct FFmpeg audio mix (`pipeline/lib/ffmpeg-audio.mjs`, `--ffmpeg-audio` in `render-chunks.mjs` / `render.mjs`):** replaces the Chrome 1-fps dummy-video pass solely used to reach HyperFrames' internal FFmpeg audio mix (keeping HyperFrames 1-fps as the default; `render-patch.mjs` left on HyperFrames default until further review). Parses `<audio>` tracks from `index.html` + nested compositions (fails loud on unsupported `data-fx-chain`, audible `<video>`, non-unit playback rate, or curved bezier automation), upmixes mono sources with HyperFrames' exact 0 dB `pan=stereo|FL=FL+FC|FR=FR+FC`, bakes sample-accurate linear `data-automation` volume envelopes in float32 PCM, sums at 48 kHz stereo into 24-bit PCM (`pcm_s24le`, clamping unplayable >0 dBFS float32 SFX spikes without an extra lossy AAC generation), and runs the exact two-pass `loudnorm` (`apad=pad_dur=0.2` in pass 2 + `-t total/fps` for exact frame-boundary `duration_ts`). Phase-inverted null-tested on `H2-E039` (mix `5.6 s`, `|ΔLUFS| = 0.000 LU`, `duration_ts` diff `0` / `0.000 ms`, lag `0`, `nullRMS = -48.16 dBFS`, 100 ms envelope median `0.015 dB`) and `H2-E040` (mix `6.4 s`, `|ΔLUFS| = 0.000 LU`, `duration_ts` diff `0` / `0.000 ms`, lag `0`, `nullRMS = -47.58 dBFS`, 100 ms envelope median `0.021 dB`, 11 segment J/L-cut seams max `0.174 dB`).

## P2 Selected Reliability & Deduplication (2026-11-30)

- **P2-1 Merge idempotency test & 3 partial-merge bug fixes (`pipeline/h2/merge-idempotency.mjs`, `run.mjs h2-idempotency` & `h2-smoke`, `merge.mjs`, `fuse-takes.mjs`):** copies only JSON merge inputs into an isolated temp directory (zero junctions/symlinks; read-only on `episodes/`), runs `merge.mjs --no-gates` twice (plus optional `--partial` single-part re-merge), and deep-diffs the ENTIRE `shots.json` (and pre-v5 `filenotes.json`) across every field — any drift fails. Runs automatically on a self-contained multi-pass fixture (`--fixture`, ~0.8 s) inside `run.mjs h2-smoke`, and on real episodes via `node pipeline/run.mjs h2-idempotency <EP1> <EP2> ... --partial`. Fixed 3 real partial-merge bugs uncovered by testing on `H2-E038`, `H2-E039`, `H2-E040`, and `H2-SP01`: (1) `merge.mjs` now filters newly merged part `music_cues` by `partOf[c.from] !== undefined` (preventing removed-shot ghost cues like `E039 sh_s1_043` from re-entering on partial merges); (2) `fuse-takes.mjs` calls `stripCarry(plan)` before scanning runs so partial merges never fuse already-carried stages in untouched parts (preventing `E040 sh_s3_035` `_carry` steps from baking into a Master Take); (3) `merge.mjs` checks `!t.stage.actors?.length` on `combat.arc` and `injury` `stage.day` so 0-actor crowd-only shots fused with `actors: []` never gain spurious `stage.day` on partial re-merge. Verified 5/5 PASS (`0` full diffs, `0` partial diffs across `fixture` + `E038`/`E039`/`E040`/`SP01`).
- **P2-2 Shared `trim-comp.mjs` in `render-patch.mjs` + automatic `.chunks` re-seed (`pipeline/render-patch.mjs`, `pipeline/lib/trim-comp.mjs`, `pipeline/render-chunks.mjs`):** removed the duplicated composition trimmer (`fix` / `shiftedSegment` / `trimmed` / `comp` / `cleanup`) from `render-patch.mjs` in favor of shared `makeTrimmer(SRC, "_patch_")` from `lib/trim-comp.mjs` (100% byte-identical main HTML and shifted segment outputs on `H2-E039` across start, mid-segment, end, and audio-only windows; zero `_patch_*.html` leftovers). After both normal and `--shift-at` patches write `.render_state.json`, `render-patch.mjs` cleans temp compositions and automatically runs `render-chunks.mjs <EP> seed [--clean]` whenever `renders/.chunks/<kind>/manifest.json` already exists (non-fatal warning on error; `--no-reseed` opts out; skipped for test `--src`/`--state-dir`; announced on `--dry-run`). Also added a 1-block (`edges.length === 1`) fallback in `render-chunks.mjs seed` for <115 s test clips. Verified without Chrome renders: `patch --dry-run` parity on `H2-E039` & `H2-E040`, real `H2-E039_final.mp4` (`80685` frames) splice + 30-block re-seed `nb_frames` & `framemd5` (`116/116` join-seam frames identical across all 29 internal seams), and full end-to-end auto re-seed → `chunks render --dry-run` `0.0 %` to render.



## H3: block render cache + patch (2026-12-11, `pipeline/h3/render-blocks.mjs` + `pipeline/h3/blocks.mjs`)

The H2 tools above (`render-patch.mjs`, `render-chunks.mjs`) read `shots.json` / `timeline.json` and STOP on nothing H3 has; H3
has its own, same CLI shape. Since 2026-12-11 `node pipeline/run.mjs render H3-E###` IS the block render (the first one seeds
the cache), and `patch` is the same machinery that refuses to start without an earlier block render.

```powershell
node pipeline/run.mjs build H3-E047                    # rebuild after the fix (episode.mjs, every episode file h3/pNN)
node pipeline/run.mjs patch H3-E047 --dry-run          # which blocks render, why, ≈ minutes
node pipeline/run.mjs patch H3-E047                    # render them, splice, one sound mix, one −14 LUFS pass
```

- **Blocks** (`blocks.mjs planBlocks`): per episode file (`h3/pNN/video`), edges at every place's first frame and at opaque
  card windows (scorecard / file-closed / series-open — always a block of their own: their capture bindings mount every place
  they photograph, so the place before the card renders alone), any other block < 8 s merged into the one before, a place
  > 150 s split into ~90 s pieces. A place / overlay belongs to a block only if it is up on one of its FRAMES (the page's own
  `placeAt` and `start − 1e-4 ≤ t < end − 1e-4`). Places start on whole frames (`episode.mjs` rounds `start`, ≤ ½ frame against the voice), so a place that only
  MOVED renders pixel-identical.
- **Hash** (`blockSig`): everything the block's frames read, taken from the BUILT `video/` (what the renderer sees) —
  `global` = engine + vendor (`assets/h3`, `assets/vendor`, `atlas/`), textures, the composition template (index.html without
  its clips, audio, timing constants and tweens), every file nobody else claims; per place SHOWN in the window (the page's own
  `placeAt`) = every file of `assets/places/<id>/` (scene / world / cast JSON, city layout, terrain shade, far city), the rig
  models its cast loads (engine `rigAssetsFor`), the City Kit if it uses it, its start / length / fades relative to the block;
  per overlay in the window = its HTML, tweens, overlay window, images, and the places a capture binding photographs (those are
  mounted too); shows, master fades, frame size / rate / count. All times are frames from the block's first frame. What the
  parse does not understand goes into `global` (a needless re-render, never a stale block).
- **Worker limit**. The render commands accept `--workers N` and `--workers=N` and clamp to 1–4. A block gets at most
  one worker per 15 seconds, rounded up. The GPU lock serializes local jobs, including direct WebCodecs commands.
  Remote jobs and benchmarks also cap their requested counts at four.
- **WebCodecs**. The default H3 path uses headless Chromium, Playwright, WebGL2 and FFmpeg. Each built `pNN/video`
  has its own session. Workers start on demand and keep a browser and asset cache across sequential blocks.
  Consecutive pieces of the same single place share a mounted page, shaders, textures and pixel buffers. Each piece
  starts a fresh encoder with a keyframe and its own timestamps. The capture offset also applies to overlay scheduling.
  A gap, card, changed place or multi-place block starts a fresh page. Idle workers release their pages.
  Each block is checked and cached independently. The manifest records mount times separately from capture speed.
- **Situation Bar**. H3 WebCodecs draws a lone standard bar on a separate transparent canvas and composites it on the GPU.
  The built HTML supplies the layout, colors, font, wipe and per-character GSAP state. Preview and HyperFrames still use HTML.
  Fades to black, active looks, concurrent overlays and unsupported bar layouts keep the screenshot path. Worker logs show
  `barFrames` (a subset of GPU frames) and `domFrames` (screenshots). To compare or revert just this optimization, set
  `$env:SBP_H3_CANVAS_BAR = "0"` in the rendering PowerShell session. Restore the default with
  `Remove-Item Env:SBP_H3_CANVAS_BAR`. Only blocks containing a Situation Bar include the canvas renderer hash.
  Switching modes can re-render those blocks while preserving the audio and all unrelated blocks.
- **Recovery**. On a fast-render error the session closes before HyperFrames retries the affected block with its own
  `__T0`, segmented capture and the same worker limit. Use `--no-fast` for HyperFrames or `--fast` to surface errors
  without retrying. Both paths omit audio during picture capture and check the frame count before caching a block.
- **Join + sound**: blocks stream-copied with timestamps rebuilt from the frame number (`setts=N/(fps·TB)`, the H2 join), the
  first frames at every join checked (framemd5); the sound = ONE FFmpeg mix of every episode file's `<audio>`
  (`lib/ffmpeg-audio.mjs`, sample-exact, chunk mixes concatenated as PCM; HyperFrames' 1-fps audio pass as the fallback) and ONE
  −14 LUFS pass over the whole video — the per-chunk loudnorm + concat of the old H3 render (and the 0.1 s drift / double
  normalisation of the E046 slice joined by hand) are gone. Frames and audio length are checked before the final is replaced.
- **Cache**: `renders/.h3blocks/` — `<hash>.mp4` + `<hash>.json` (signature), `audio_<hash>.m4a`, `manifest.json` (blocks, per-file
  hashes of the global set and of every place, measured render speed → the dry run's minutes), `filehash.json` (speed-up). Kept:
  this set and the one before; the rest is deleted after each render (`--no-cleanup`).
- **Dry run** lists every block: `cached`, `cached (moved +Δ s)`, or `RENDER — <why>`: `place s03 (scene.json)`, `place s03 length
  40.3310 → 41.0000 s`, `overlay h3-bar-2`, `engine/template (assets/h3/clips/zombie.js, …)`, `new`.
- **Refusals**: `patch` with no earlier block render → the first `render` (≈ minutes); an engine / template change that touches
  every block → STOP with the changed files and the full-render time. `--ignore-global` (only when that edit cannot change this
  episode's pixels — read the diff) keeps blocks that differ only by it; `--force <block numbers | place ids>` re-renders
  named blocks anyway (e.g. the one place that uses the new engine feature). Under `--ignore-global` the manifest keeps the OLD
  global (the cached blocks still show it), so the next patch reports the change again. `--adopt-global` instead re-files the
  blocks that differ ONLY by the global hash under the current one — only for a change that provably moves no pixel (a change
  of the hash definition itself, or an engine edit checked frame by frame against the final). Timing changes need no refusal: a changed place
  renders, the places after it are reused as `moved`, and the sound is re-mixed.
- Other flags: `--workers N` (≤ 4), `--keep-old` (previous final kept as `<ID>_final.prev.mp4`). `run.mjs render --stage sNN` /
  `--chunk p01` still render one composition alone (`pipeline/h3/render.mjs`, tuning); `run.mjs render --full` = the old
  single pass per episode file (no cache).
- **Verified 2026-12-11** on `episodes/H3-E990_patch_test` (a worktree copy of the H3-E903 riot fixture: 4 city places + the
  file-closed card, 3:09.6): first block render 13.8 min vs 7.8 min for the old single pass (every block re-mounts its city places
  in every worker — the price of the cache, paid once); same 5688 frames / length, PSNR 49.4 dB average against the single pass.
  s03 sky changed → `patch` re-rendered s03 + the card (its s03 polaroid) only: s01 / s02 frames bit-identical (frame PSNR ∞),
  −14.1 LUFS. s01 cut 1.5 s with everything after it moved → s01 + card rendered (4.0 min), s02–s04 reused as `moved −1.500 s`,
  bit-identical to their old frames, 188.100 s = 5643 frames exactly, −14.1 LUFS. Engine edit → STOP with the file; reverted →
  0 blocks.
- **Engine caveat (not the cache):** a frame is not always the same whatever was drawn before it — at 1:46–1:51 the single-pass
  render drew a crowd as outline-only "ghost" figures the block render (one place per page) did not, and in s04 every 3rd frame
  (10 Hz crowd sample) differed by where the render started (place start vs mid-way). A re-rendered block can therefore differ
  slightly from the frames it replaces even with unchanged data. `fx-seek-check.mjs` cannot see it on city places (its first
  snapshot is taken before the city loads: black). Owner of the fix: the crowd engine (`crowd-instanced.js` / `crowd-sim.js`).

## H3 Production Optimization

Đợt 14 áp dụng cho `render` và `patch` theo khối. Lệnh dựng một cảnh, `--chunk` và `--full` giữ quy trình riêng.

```powershell
node pipeline/run.mjs render H3-E047 --dry-run --verify-cache
node pipeline/run.mjs render H3-E047 --max-blocks 3
node pipeline/run.mjs render H3-E047
node pipeline/run.mjs patch H3-E047 --dry-run --verify-cache
```

- Run only on a checked build. A dry run reads the build and cache, shows pending work, master and PCM reuse, estimated extra space and free space. The estimate depends on compression and excludes temporary browser and worker data. A warning does not block the render.
- A batch captures up to `--max-blocks N` missing picture blocks. If more remain it returns normally with `phase=paused` and leaves the final untouched. Repeat with the same limit or omit it to finish. Do not combine a batch limit with `--force`, which explicitly invalidates the selected blocks on every invocation.
- Read `renders/production.json` for the latest run. `summary.picturePercent` measures verified picture frames including cached blocks. At 100% the master, joins and QA may still be pending. Only `phase=complete` means the whole job succeeded. Inspect the separate `qa` result for editorial review. An abrupt kill may leave the last recorded phase and PID. Rerun the same command after the worker exits. An interrupted first render resumes with `render`, since `patch` needs an earlier successful manifest.
- One writer owns each episode. A competing writer exits without modifying its files. The existing GPU guard still queues GPU work across episodes. If a tracked input changes during capture, finish the build and restart. Recovery always derives work from the current build and validated media receipts, independent of the progress file.
- The default checks each block signature and recorded file size, mtime and ctime. Changed stamps trigger SHA-256 verification. `--verify-cache` also bypasses persisted source hashes and rereads cached media. Old signed blocks without a checksum get stream and packet verification before a checksum is recorded. Missing or damaged block receipts cause a targeted capture. A first upgrade rebuilds audio and assembles the film once to establish the new receipts.
- `pcm_<hash>.wav` caches each part's unnormalized stereo mix at 48 kHz. A change to just one part reuses the others. One master is encoded from the ordered mixes, with the bounded retry from Đợt 13. Current and previous cache entries are retained after successful assembly. The final is reused only when its receipt matches the ordered picture signatures, output digests and master digest. A reverted edit can require assembly even with zero pending picture blocks.
- The candidate is checked for streams, frame count, join frames, sync and film QA before replacement. A failed scan retains the current film. `review` remains advisory. Use `--keep-old` to save the earlier film as `<ID>_final.prev.mp4`. Publication and metadata each use a temporary file and rename. Restart after interruption to reconcile the manifest and QA report.

Test the policy with `node --test pipeline/h3/production-cache.test.mjs pipeline/h3/render-workers.test.mjs pipeline/h3/film-output.test.mjs`.

## H3 Production Pilot

Run `node pipeline/h3/production-pilot.mjs H3-E047` on a full, locally ingested H3 film. It writes `production-pilot.json` beside `episode.json`. Run it again after each delivery. The report is a snapshot, with no automatic approval or upload.

- `incomplete` (exit 2) lists missing evidence. Check the locked source, full recorded timeline, ordered stages and chunks, silent cards, scorecard and close. Each part needs a successful HyperFrames browser check at least as recent as its built index. Check `build` for absent, failed or unchecked parts. Multi-place builds allow six minutes for startup, or fifteen for parts longer than 450 seconds, and retain all browser samples. WebCodecs workers also allow fifteen minutes to mount a heavy block before retrying. Resume an interrupted render with the original command. Exit 1 indicates an inspection error.
- `review` (exit 0) means a verified master exists with outstanding checks. Use `voice.flagged`, `voice.offCamera`, scene notes, the compiler's gaps and final scan issues. Radio, recordings and public announcements can legitimately lack mouth animation.
- `ready-for-screening` (exit 0) means the automated checks found no outstanding items. Inspect the edit in playback. Review who is speaking, what the audience can see and hear during action, the continuity of props and injuries, and whether each time jump reads clearly.

For changes since the last build, rebuild affected chunks and run `node pipeline/run.mjs patch H3-E047 --dry-run --verify-cache` before screening. A receipt checks film bytes, stream integrity, the matching scan, ordered source IDs and the completed job. It cannot prove staging accuracy or detect every edit to source assets on disk. Keep the script and S5 package intact. Never treat a fixture or an estimated cut as the finished film.

Use `voice.fights` to compare seconds allocated to narration, character dialogue and gaps in the marked action. It intersects recorded takes with the union of scene-local fight windows. A take can contain breaths and pauses. A gap may contain music or effects. These numbers describe only the marked windows and never trigger an automatic creative decision.

Check the scorecard both before and after the underlying scene ends. WebCodecs captures the full frame for that card, because the portrait bounds exclude the score panel and the stamp. Only blocks showing the card get the new capture signature.

Regression tests use `node --test pipeline/h3/render-workers.test.mjs pipeline/h3/production-pilot.test.mjs pipeline/h3/scene-clock.test.mjs pipeline/h3/production-staging.test.mjs`.
