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
