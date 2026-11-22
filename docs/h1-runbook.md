# H1 runbook — steps 3–4 and 6–8 (image method)

Moved out of CLAUDE.md on 2026-11-06 (CLAUDE.md is loaded into every agent's context, so rarely needed procedures live here). Still binding: read this file before doing this work.

3. **Plan (the creative step):** fill `cast.json` and `shots.json` following
   `pipeline/SHOT_GUIDE.md`. Work segment by segment; write each part as JSON and merge with
   `node pipeline/plan-merge.mjs E### <part.json>`. For a full episode (~170 shots) it is fine to
   plan segments in parallel with subagents, each returning a part file. Finish with
   `node pipeline/run.mjs status E###` → plan must read N/N.
3a. **Owner rules from the H1-E001-1 review (2026-10-17):** no FILE NOTE at all (no pages, no cards); no full-frame overlay
   that hides a shot; no picture < 1 s on screen (build flags FLASH CUT); no day card on the first scene; Ep. 1 ends with a loud
   CASE OPEN stamp + the narrator's "Case still open."; every SURVIVAL RULE card has a big illustration (`diagram_art.rule_<shot>`);
   check gauges/counters frame by frame before render; base variants are aligned whole (never region-patched).
3b. **Motion layer (owner 2026-10-17, both methods; SHOT_GUIDE §8):** places are locked plates (`base` variants are
   aligned + patched onto the plate by `plate_lock.py`, only the changed regions differ); plan pass A (before images) adds
   `transition`, shake/flicker/tint, screen marks and a code `diagrams` page for every [JOB:*] line (FILE NOTE tab kept on
   top); plan pass B (after images, looking at each picture on a grid) adds x/y marks and motion (box, circle, ✓/✗, labels,
   arrows, rings, puffs, glow). Status cards animate the change from the last card (old value struck out).
4. **Images:** `node pipeline/run.mjs images E###` (character sheets first, then all shots;
   10 lanes per API key — `img-studio-api-key.txt` holds one key per line, each from a DIFFERENT imgstudio account (the
   site rate-limits per account; lanes = 10 × the keys in the file, 3 keys on 2026-10-17 = 30 lanes; H2 plates/inserts use the same lanes; a key answering 401/402 retires itself); primary Flow Nano Banana 2.1 (3 refs) → GPT-Image-2.5-Flare → GPT-Image-2.5-Sunburst (2 refs each); 429 = wait, repeated 5xx trips a per-run circuit breaker; resumable).
   Look at the cast sheets and every `images/_review/contact_*.jpg`. Fix bad frames (wrong
   character, extra creatures, text in image, gore, style drift) by editing the shot prompt and
   re-running `node pipeline/images.mjs E### --only <ids> --force`.
   **Image QA (mandatory, owner 2026-10-17):** check EVERY picture at full size for anatomy (exactly 2 arms + 2 legs per
   figure, normal-length limbs), the right cast and no stray objects (agents with plan_parts/BRIEF_QA.md for a full episode);
   redraw the bad ones, re-check them, then `node pipeline/qa-gate.mjs E### --pass <ids>`. `render.mjs` STOPs while any
   picture is unchecked since it was drawn.
   Exit 4 = some jobs failed on both models (usually a content-policy refusal: soften the prompt).
   Exit 6 = API key / balance problem → tell the user.

6. **Build:** `node pipeline/run.mjs build E###` → HyperFrames project in `episodes/<ep>/video/`
   and `hyperframes check` (must be 0 errors). Read `build_report.json` anomalies (missing SFX
   names, placeholder music). Spot-check with
   `npx hyperframes snapshot --at <times>` inside `video/`.
7. **Preview, then render:** open Studio (`node pipeline/run.mjs preview E###`, or
   `npx hyperframes preview` in `video/`) so the user can look/edit; render after they approve:
   `node pipeline/run.mjs render E###` → `renders/E###_final.mp4` (-14 LUFS) + `E###_youtube.md`
   (upload notes: titles, ready-to-paste SEO description, tags, checklist).
8. Report: video path, length, image cost, fallbacks used, anomalies.

## Archived from CLAUDE.md on 2026-11-06 (owner: H1 not used)

## Build methods: H1 and H2 — the SCRIPT decides (owner 2026-10-17)

Every locked script names its method in the frontmatter: `production_method: H1|H2` (v5; must equal the id prefix,
else ingest STOPs) or the older `build: H1|H2`. Ingest prints `build method: …`, stores it in `episode.json → method`,
STOPs on any other value, and warns (→ H1) only for old `E###` scripts without the field. `run.mjs` STOPs when the id
prefix and the method disagree, or an `h2-*`/`stills` stage runs on an H1 episode. Always name the method when talking
about a build or render.

- **H1 — image method.** One AI image per shot (`images.mjs`), camera moves on stills (SHOT_GUIDE §4),
  overlays/cards from `build.mjs`. Runbook: "dựng video E###" below (steps 1–2b, 5) + `docs/h1-runbook.md`.
- **H2 — puppet-animation method** (style of `ref & docs/references video 2`). AI paints EMPTY plates only; the
  cast are code-drawn SVG stick figures (style v4.1) rigged with joints, animated over the plates, with occluders
  cut from the plate, props, screens, paper notes and camera on one seekable timeline. Same voice, cut, cards,
  scorecard, file card, SFX, music, thumbnails, Shorts and YouTube notes as H1. Runbook: "H2 runbook" below.
- Both live in the normal folder `episodes/<ID>_job_world/`. The H2 worked example is `episodes/H2-E001-1_firefighter_zombie/`
  (the old development episode `_anim_E001_doctor_zombie` and the pre-v5 `E000`–`E006` folders were deleted 2026-10-18).
- "thử H2 …" without a script = a test in an `_anim_` folder; ask which part/scene.
