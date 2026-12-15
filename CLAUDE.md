# Survival by Profession — video production system

YouTube channel "Survival by Profession": long-form POV stories, "how useful is
your job when the world breaks?" Start with `agent-system/START_HERE.md` from the video repo root.
Drafts live in SBP Script Room. This repo produces video from the locked script delivered via Drive.
For the local S7 reader, use story.dashboard and SBP Script Room/DASHBOARD.md. Opening the reader never authorizes editorial decisions or production.
For S5, use Script Room tools/bridge.mjs for read-only feasibility and draft analysis. Follow docs/h3-story-package.md for an existing locked package. Validate the received source first. A package is not authorization to ingest, bind a venue or start production.
Writing requests start here in the same conversation. Follow `agent-system/domains/script-room.md` and the resolved room's own rules. Use the current task's roles and required reading. For an existing story run `node agent-system/router/route.mjs <task.id> --story H3-E###` before relying on a saved decision. Show the full Vietnamese Outline through the ending. After approval and a request to write, complete the English draft with internal Part checks.
Use A3 suggestions only as reading pointers. If absent or the task changes, look up the current task in `agent-system/START_HERE.md`. Approval, locking and publishing each need the owner's decision.

**A8.1** Every agent adding, changing or retiring a feature, tool or shared rule must follow `agent-system/ARCHITECTURE_IMPACT.md` even without hooks. Before editing, identify the source, actual consumers, compatibility risks across video and Script Room and the checks needed. At handoff, report actual impact, evidence and gaps. Keep local changes brief. Ordinary story work needs no architecture report.

The user writes in Vietnamese; answer in Vietnamese. Scripts and on-screen text are English.
**A8.2** After feature, module or documentation changes, check `node agent-system/doctor.mjs --discovery --json` before handoff. Compare findings with the actual changes. Supported post-edit hooks notify on gaps. Do not extend the initial baseline to silence warnings.
**A8.3** Implementers must maintain the affected map, dependencies, documents and task guidance in the same change. Follow `agent-system/ARCHITECTURE_MAINTENANCE.md` and verify with `node agent-system/router/route.mjs --source video <path>`. Keep review-only tasks read-only.
**A8.4** When H3 changes what a writer can ask for, update the live capability guidance and its evidence per `docs/h3-story-package.md`. Verify `tools/bridge.mjs brief` and `gaps` at S. Keep scene requests open until checked in context. Never infer story approval or production authority.
**A8.5** Before handing off a feature, tool or shared-rule change, run `node agent-system/doctor.mjs --compatibility --json` after sync. Read `gate` and report blockers, warnings and untested scope per `agent-system/doctor/README.md`. Run once across both trusted checkouts. Ordinary writing and review are exempt.
## H3 ONLY from 2026-12-10 (owner: "tất cả mọi công việc sẽ sử dụng và áp dụng cho H3, tôi sẽ ngừng sử dụng H2")

Every new story and all new work (scripts, rules, tools, engine, owner rules) is **H3**, the 3-D three.js method (`docs/h3-architecture.md`,
`channel/h3/`, World Atlas + City Kit). H2 is stopped: no new H2 episode, no H2 engine pass; ingest STOPs on a new `production_method: H2`
script (`--legacy-h2` only to re-ingest / patch a finished H2 episode). Ids continue the channel numbering as `H3-E###` (first **H3-E047**),
Drive `02_Episodes/H3/`, tracker tab "Episodes H3"; venues and survival rules are Free again for H3 (anti-repeat counts within H3 only).
Owner rules written for H2 (looks, no beard, no belly, fights, one place = one take, calm camera, dialogue, voice first…) carry over to H3.
Script side: select task modules from `rules/v7/README.md` in SBP Script Room. Follow `rules/outline/README.md` for Outlines and `stories/REVISIONS.md` for scoped feedback, impact, comparison and recovery. The owner reads one Vietnamese Outline through the ending. After approval and a request to write, follow `rules/writing/README.md` for the English draft, internal Part checks, nine editorial passes and reader copies. Use module 10 and `rules/current.md` for formatting and handoff. `docs/script-h3-bridge.md` includes both proposals and implemented features. A check never records approval or authorizes ingest.
**No 9:16 in H3 (owner 12-11):** one 16:9 video, no Shorts / trailer; those tools STOP on H3 (h3-architecture.md "One 16:9 video").
H3 steps: `node pipeline/ingest.mjs --file <locked.md>`, then `node pipeline/run.mjs <step> <ID>` for voice → compile → build → snapshot → render (see `README.md` and “Scene compiler” in `docs/h3-architecture.md`). Check compiler stages, fight todos and gaps. The first H3 story is also the pilot (bridge S4). The H2 sections below stay
only for maintaining finished H2 episodes.
- **H3 hands (owner 2026-12-15).** New S3 scenes use grouped human hands on Rig D. Switch to zombie hands at conversion. Use the index finger for a button unless the action specifies the thumb. Check the wrist, fingertips, held object and resting surface through approach, contact and release. For directed holds and the E047 review, follow [hand contact](docs/h3-venue-rehearsal.md#tay-người-và-tiếp-xúc-trong-bản-thử-h3).
- **H3 occupational accessories** — Establish the profession briefly. Retire a police or pilot cap or chef's hat at a motivated action or elapsed cut once it has no use. Keep protective headwear through hazards unless the story calls for its loss. Preserve glasses, hair, declared changes and the location of a dropped hat. Inspect `filmQA.accessories` and [WP4](docs/h3-character-v3.md#wp4--kiểm-tra-phụ-kiện). Review long wear in context, never remove on a timer. Check the hand, release, landing and next appearance in the picture. Fix blocked stages at source and recompile without editing locked prose or hand-finished takes.
- **H3 crowd wardrobe (owner 2026-12-15)** — Whenever at least two background figures appear together, show at least two garment cuts, including within a crowd group. Colour, hair, named roles and the hero do not count. Keep each person's outfit stable across shots. Use role-appropriate uniform variants. S3 checks the final camera at 30 fps and packaging rechecks the scene. Resolve `CROWD_WARDROBE` before rendering. See [wardrobe QA](docs/h3-zombie-wardrobe.md#phân-bổ-trong-đám-đông).
- **H3 colour hierarchy (owner 2026-12-15)** — Reserve the hero's accent colour. Mute supporting clothes, then crowds and background dead more strongly. Preserve scripted colours, occupational uniforms, dark cloth, faces, hair and the hero highlight. Checked builds sample rendered torsos and may soften an unlocked garment once across the take. Review outstanding warnings in `video/wardrobe-review.json` against the picture.
- **H3 protagonist wardrobe (owner 2026-12-15)** — Dress the protagonist in the profession's uniform or a credible work colour. Never use solid yellow as the main garment. Yellow may appear on occupational stripes, small details, accessories and props. Keep those colours separate from the garment. Retain the default hero highlight. Recompile older scenes flagged by `HERO_WARDROBE` without rewriting locked scripts.
- **New H3 demos** — run `node pipeline/run.mjs demo <episode> --scene <n>` from the current integrated checkout. Use the episode source and recording. The command creates an isolated build, checks the packaged engine and renders the scene. See `docs/h3-demo.md` for the E902 performance and build-only checks.
- **Render cache + patch (2026-12-11, `docs/render-patch-cache.md` "H3"):** `run.mjs render` caches per-place blocks; after a fix `run.mjs patch H3-E### --dry-run` → `patch`.
- **Fight v2a (2026-12-11, `docs/h3-architecture.md` "Fight v2a"):** compiled cast carries `combat` levels; the engine adds set-up body blows / ORDINARY misses + back-off (`LEVELS.fin/miss`, `setup: false` opts out); `compile/fight.mjs` reads bites, turning on screen, ankle grabs, thrown grenades / molotovs (`fx`), reloads / dry clicks.
- **Dead pressure + line-of-fire solver (2026-12-11, `docs/h3-architecture.md` "Scene compiler"):** no dead stands through a fight; no round past a friend.
- **Hero sets (2026-12-11, `docs/h3-hero-sets.md`, pilot):** near detail by PLACE — `compile/dressing.mjs` makes a canon dressing pool per place (saved `channel/atlas/sets/<site>/<place>.json`, real episodes only; tests keep `<ep>/h3/sets/`), the episode state file changes it, the scene's cameras only filter the `near` tier; engine prefab `dressing` (`prefabs-dressing.js`); `--no-dressing` off. **Building plans** (same doc): a site with no script layout = ONE building generated by type inside its atlas shell (`compile/building-plan.mjs`, canon `sets/<site>/_plan.json`, dressing per room), each scene shows its room; sheet `plan-sheet.py`; `--no-plan` off.
- **Transport & Rail Engine (`docs/transport-vehicles-engine.md`):** H3 watercraft, coupled multi-car trains with timeline doors, helicopter.
- **H3 shields (owner 2026-12-15).** A held shield always uses the left hand, with the fist on the grip and the forearm against the inside pad. In ready poses keep it upright in front, forearm level near shoulder height. During ordinary conversation turn the held panel beside the left shoulder, perpendicular to the chest, unless the scene requires readiness. When unused, sling it on the back and release the arm. Check all three poses in [prop review](docs/h3-prop-review.md).
- **Stance & Carry System (`docs/h3-stance-carry.md`):** 4 stances, 7 body mounts, `CARRY_CLIPS`, gate `STANCE_CONFLICT`.
- **S3 Vehicles, Crowd Combat & Locomotion (2026-12-11, `docs/h3-architecture.md`):** road vehicles (`compile/vehicles.mjs`, `vehicle-cam.js`), vehicle combat + `> 12` crowds in fights (`crowdCtx`), corpse detour & auto-sidestep; test `test-s3-vehicles-crowds.mjs` (`H3-E903`).
- **Wave 7 Survival Life Kit (2026-12-11, `docs/h3-architecture.md`):** mid-scene item hand-offs + `itemKeys` (`motion-handoff.js`, `item-keys.js`), `board_up` + moving colliders (`board-up.js`), 69 clips rows 50–58 (`survival-{search,fortify,camp,hands,pair}.js`), 6 kit items (`plank`, `fixings`, `cutlery`, `fire_starter`, `zip_tie`, `duct_tape`), and S3 `compile/survival.mjs` + `lexicon.mjs` verified on `_h3_wave7_core`, `_h3_wave7_survival`, and `H3-E904`.

**Zombie world only** (owner 2026-12-10: "hệ thống chỉ chuyển riêng cho thế giới zombie"): W02 AI Takeover and W03 Alien Invasion were removed
(style.json 4.5, anchors, ending art, KITS, CREATURE map); every story is W01 and ingest STOPs on any other `world.id`.

## ONE VIDEO per story (Drive README 2026-10-19 — supersedes the two-video system below)

Every story is ONE video and ONE file `<ID>_script_final.md` (Drive search `title = 'H2-E003_script_final.md'`): 60 days,
10 parts (Act 1 Trapped = Parts 1–5, Day 0–30; Act 2 Breakout = Parts 6–10, Day 31–60). No `episode_id`/`ep`; the story id
IS the video id: `node pipeline/run.mjs <step> H2-E003`, folder `episodes/H2-E003_police_zombie/`. Old `-1`/`-2` files and
folders are superseded (discard; rebuild from the merged file). Ingest detects it (`episode.json → one_video: true`) and
checks: exactly 10 parts, `days: "0-60"` before sequel offsets. H3 uses eight visible rules numbered 1–8 in Parts 1–4 and 6–9 (Writing Rules v6.8 B1). Rule N in Part N is legacy H2. Part 5 ends on its Day-30 [CLIFF], Part 10 ends
with `> SCORECARD` … "The <job> file closed.", `scores` + `mystery.{question,answer,open_question}`.
- **Scorecard segment = parts + 1 (11)**, coda = 12 (5-part videos keep 6/7): `episode.json → roles`; plan.mjs/tts.py read it.
  Line ids of the scorecard are `s11_nnn`.
- **No CASE OPEN in the middle**: no `sh_end_fileopen`, no "Case still open." (only when `story.ep === 1`). The end is the old
  Ep. 2 end: open question → ~1 s breath → scorecard (TRAPPED/BREAKOUT/TOGETHER + stamp) → "The <job> file closed." →
  closed case-file card. The scorecard portrait = the LAST part file's top-level `portrait` (H2: p10.json).
- **Titles**: the main title = the script's `title` (owner 2026-10-20; `seriesTitle()` returns it for one-video stories).
- **Chapters**: one per part, `Day N · <Part title>` (N = first day in `parts[].days`), first at 0:00 (render.mjs).
- **Shorts (legacy H2 only)**: one per part, numbered 1–10 locally (no Ep. offset); title = the script's `parts[].short_title` + the world
  Short hashtags when ≤ 100 chars (owner 2026-10-20); each end card "NEXT · PART N+1", Part 10 points to the full video.
- **Dashboard**: a one-video story shows one tile (`oneVideo`) instead of Ep. 1 / Ep. 2.
- **H2 look rule** (README 2026-10-19 wording): also no pockets, zips or laces on clothing (ingest flags them).
- **The protagonist NEVER has a beard or moustache** (owner 2026-10-21, every video): drop any beard/stubble from
  the script look when designing "You". `run.mjs h2-cast` STOPs on facial hair on the protagonist.
- **Never a round shape on a body** (owner 2026-11-06): no `belly` item on any character — "heavy/huge" = height, coat,
  props. `run.mjs h2-cast` STOPs on it.

**Special episodes** (frontmatter `special: true`, id `H2-SP##`, first H2-SP01 2026-11-19: 12 parts, `[MEMORY]`/`[PROLOGUE]`,
STATUS `status_fields`, text scorecard, combat SPECIAL): read `docs/special-episodes.md` before working on one.

**Sequels** (frontmatter `series: { prev, offset }`, `> PREVIOUSLY` + `[RECAP]` lines; owner-approved opening template 2026-11-11,
first H2-E033): read `docs/series-sequel.md` before ingest / h2-init / planning Part 1. **H3 sequels: `docs/series-sequel-h3.md`** (owner 2026-12-10: same template, recap re-filmed from the previous episode's place stages, the world carries over; no hair registry in H3).

**H3 opening** follows v6.8 A3. F1 has one 8–15 word `[COLD]` line with a later payoff. F4 is retired. Sequels use F2 and PREVIOUSLY.

**Legacy H2 opening hook** (owner 2026-11-18, non-fighting jobs): a `> COLD OPEN · DAY N · PLACE` scene of 3–5 `[COLD]` lines (frontmatter
`cold_open`) borrowed from the job's big moment, then Day 0; first kill by the job, no postcard `[WIDE]` run under threat, a near-death
and a clock in Part 1. Script-agent prompt + pipeline notes: `docs/script-agent-opening-hook-prompt.md`; building it (plan the source part
first, cold shots `src` + `node pipeline/h2/cold-open.mjs <ID>`, "N DAYS EARLIER" card): `pipeline/h2/guide/set-pieces.md` "Cold open".
Its own look (owner 2026-11-20, pass CO, written by cold-open.mjs): letterbox 2.2:1 opening out of black, punchier grade + grain, a climax
cue, the last shot freezes and runs backwards into the card — and a trailer rhythm (6–10 pictures, ×1.1–1.3): same guide, "Look" / "Rhythm".

## Two-video stories (LEGACY) and the H2 look rule

Old `-1`/`-2` stories (two videos per story: ids, Ep. 1 open case file, Ep. 2 inheritance by `h2-init`, card details) →
`docs/legacy-two-video.md`; read it only when working on such a folder.

**H2 look rule (Writing Rules 5.9, Drive README re-issued 2026-10-17 — supersedes the "white 9 on the helmet" idea):** draw
each figure ONLY from the items in its script `look`, at most three, each one solid colour (helmet or hair · one main
garment · one signature item); never text, numbers, logos, badges, unit codes, reflective stripes, patterns or small
details on clothing — story text goes on a background or prop. Ingest warns on a look that breaks it. Rig items:
`jacket` (length jacket|coat; also cardigans), `backpack`, `hand_can`, facewear `beard`, plain `fire_helmet` (shield/badge
only if explicitly set — never for H2 v5). Hair not in the look = no hair.

## Build method H2 (LEGACY since 2026-12-10 — finished H2 episodes only)

Finished H2 episodes use the puppet-animation method (style of `ref & docs/references video 2`): AI paints EMPTY plates only; the
cast are code-drawn SVG stick figures (style v4.1) rigged with joints, animated over the plates, with occluders cut from the plate,
props, screens, paper notes and camera on one seekable timeline. Ingest stores the script's `production_method` in
`episode.json → method` and STOPs when it disagrees with the id prefix. Only H3 is accepted for new stories.
- Episodes live in `episodes/<ID>_job_world/`; worked example `episodes/H2-E001-1_firefighter_zombie/`.
- "thử H2 …" without a script = a test in an `_anim_` folder; ask which part/scene.
- **World Atlas (H3 city planning, v2 approved + frozen 2026-12-09 = v1 + a street plan per city `channel/atlas/streets/<CITY>.json`, lots cut from real-city-like street networks by `streets-city.mjs`):** one fixed region, 6 linked cities (Aldercrest, Ironvale, Saltmere, Bellhaven, Kestrel, Thornwood), core program per city, filler lots swappable until `featured`; `channel/atlas/atlas.json` → `node pipeline/atlas/atlas-build.mjs` (lots, maps, `ATLAS_BIBLE.md`), new places via `atlas-fit.mjs`; changes = new version. Rules: `docs/world-atlas.md`. 3D models = the City Kit (code models in `channel/atlas/kit/models/`, palette slots, 3 LODs, gate `model-check.mjs`, sheet `model-preview.mjs`; agents follow `pipeline/atlas/MODEL_BRIEF.md`): `docs/world-atlas-models.md`. Items (kit v2 2026-12-09: weapons, carried things, fixtures, vehicles with grips / joints / variants / states) = catalog `channel/atlas/kit/items.json`, rules `docs/item-models.md`, agents `pipeline/atlas/ITEM_BRIEF.md`; owner review dashboard "Kho 3D" = `Mo Kho 3D.bat` (localhost:4321, approve / send back with notes). World viewer + review pins "Xem Thế Giới" = `Mo The Gioi.bat` (localhost:4324); "xem ghim mới" = `node pipeline/atlas/world-view.mjs --pins` (docs/world-ground.md "Viewer"). Ground (W6: terrain, water, decks, horizon) = `docs/world-ground.md`. Terrain shade (owner 2026-12-10, default ON): mountain shadows at any hour + hollows + rock on steep faces, baked per layout by `pipeline/atlas/terrain-shade-build.mjs` (H3 build bakes / stages it) — world-ground.md "Terrain shade"; land erosion (owner-approved 2026-12-10, default ON: `terrain-erode.mjs`, rides in the shade file) — "Erosion". Street trees in a camera's way are left out per scene (owner-approved 2026-12-10; `treesInView`, `world.city.clearTrees: false` = keep) — "Trees out of the camera's way". Countryside woods / hedgerows by biome × clump (owner-approved 2026-12-10; `land-trees.js`, in the terrain file; `world.city.landTrees: false` = off) — "Land trees". Mountain outcrops on steep faces (owner-approved 2026-12-10; `land-rocks.js`, same file; `landRocks: false` = off) — "Land rocks". Near water mirrors the city / land / sky + takes the land's shadows (owner-approved 2026-12-10; `water-reflect.js`; `waterReflect: false` = off) — "Water reflections". Far city to the horizon for high cameras (2026-12-11, default ON, look awaiting the owner; `city-far.js` + `far-city-build.mjs`, baked by the H3 build; `world.city.far: false` = off) — "Far city". **Multi-agent world work starts at `docs/world-roadmap.md`** (phases W1–W9, who edits what, claiming, packs for agents without the repo: `model-pack.mjs`).

## H2 runbook (script says `build: H2`)

**Main-session token budget (2026-12-01: main sessions averaged ~490 turns and every turn re-reads the whole context).** One session per
task — an episode step (cast · plates · plan + review · merge + build · render · thumbnails / Shorts), an engine pass, a fix round — then
a new session; the episode folder, `run.mjs status` and memory carry the state, not the chat. In the main session: wide reading / searching
goes to an agent (Explore or the h2 types) that returns a short report; images go to `h2-look`; long command output `| tail -n 40`;
never Read a whole guide module, shots.json, part file or engine source — use `part-pack`, `guide-find`, `part-gates`.
Token pass 4 (2026-12-01): a shot = `node pipeline/h2/shot-inspect.mjs <ep> <ids>`, edited with Edit (no `node -e` / `python << EOF` patches);
JSON is written compact-pretty (`writeJson`, `json-compact.mjs`); `part-gates --file <fragment>` now runs fight-read / carry / pop-check too.
**Gate lean (owner 2026-12-08, blind A/B on E045: the gate-looped cut was only ~5–10 % better than the raw draft, for ≈ 25 % of tokens):**
`part-gates` BLOCKS only picture breakage (validate errors, pop, carry, cross, pose-pops, kit gates, fight-read FLIP/JITTER, crashes); taste
gates (IDLE, SLOW, tempo, reach, threat, variety, level, director…) print as `advice`, never a fail or a loop; `--fix` = breakage fixers only
(unpop · unthrough · unjig · unjump); at most TWO part-gates runs per part / fragment; the reviewer is the viewer pass. `docs/gate-lean.md`.

**Engine source (2026-11-22, Gói 3): edit the modules in `channel/h2/src/rig/` + `src/stage/` (manifest.json), then
`node pipeline/run.mjs h2-bundle` rebuilds `rig.js` / `stage.js` — NEVER edit the two dists by hand (the next bundle wipes it; `run.mjs build`
and `h2-merge` STOP when dist ≠ src). New passes hook in through the `HOOKS` registry (onMount / onJoints / onCam / onFrame / onUnmount),
never by wrapping `H2_E025.mount` / `actorJoints`. Map + workflow: `docs/engine-architecture.md`.**
**No merge conflicts (infra pass 2026-11-24):** a new module = a new file that sorts last (`99t_<pass>.js`), never a manifest edit
(the bundler appends unlisted modules by name); a new motion level = `node pipeline/h2/motion-level.mjs reserve "<pass>"` (registry
`channel/h2/motion_levels.txt`, h2-init writes its highest line, `S.m<n>` already exists — never max + 1 by hand); engine edits happen
on a branch / worktree, also during an episode build (never uncommitted engine modules in the main checkout); after an engine merge
`node pipeline/run.mjs h2-after-merge` (git keeps our `rig.js` / `stage.js` / ENGINE_INDEX: `merge=h2gen`) → regress + h2-smoke.
Engine `channel/h2/rig.js` (puppets: FK/IK, views, hair/headwear/face/body libraries, props, expressions with
auto-blink and talking mouth, POSE/CYCLE) + `channel/h2/stage.js` (stage shots, crowds, occluders, objects, camera);
world kits `channel/h2/worlds/W##.json`; shot format `pipeline/h2/H2_SHOT_GUIDE.md` = the CORE (read it before planning) + topic modules `pipeline/h2/guide/*.md` (cars,
fights-combat, trains, boats, aircraft, archery, tanks-rail, vehicles, set-pieces, cast-items, animals-farm-site, everyday-acting) + `pipeline/h2/ENGINE_INDEX.md`
(every engine name → the file that documents it; `node pipeline/h2/engine-index.mjs` regenerates it); agents look a name up with
`node pipeline/h2/guide-find.mjs <name>` (prints the documenting paragraphs — never grep / sed through the big modules). Split 2026-11-04 to save tokens: a
new engine pass goes into its module (or a new one listed in `pipeline/h2/GUIDE_MODULES.md`), never appended to the core; re-run engine-index after it.
`node pipeline/run.mjs status E###` shows H2 progress. Stop and report at any STOP.

1. **Fetch + ingest**: `docs/episode-start.md` step 1.
2. **Scaffold**: `node pipeline/run.mjs h2-init E###` → `h2/` (cast skeleton from the frontmatter, empty plates /
   filenotes / inserts files). STOP if the world has no H2 kit: the first H2 episode of a world designs it (copy
   `W01.json`'s structure, threat variants in style v4.1 + the world's `W##_creature` anchor) with owner approval.
3. **Cast (owner rule: characters first, approved before any scene)**: design every character in `h2/cast.json`
   from the libraries (identity = hair/headwear + 1–2 accessories; story variants `id@variant` with `parts`) →
   `node pipeline/run.mjs h2-cast E###` → cast book `h2/sheets/png/*.png` + reel `h2/reel/cast_reel.mp4` + cast refs
   for thumbnails (`cast/<id>.jpg`, `cast.json`). **STOP: send the owner the pages + reel (full paths) for approval.**
   Women's hair (owner 2026-10-17): use the seamless HAIR set v2 in `rig.js` (pixie, sleek_bob, high_ponytail, top_bun,
   long_wavy, curly_cloud — one outline each, never a second circle); catalog `node pipeline/h2/hair-catalog.mjs` →
   `channel/h2/hair_catalog.png`. ONE style per woman per story (Ep. 1 + Ep. 2, every part) and a different style from
   other stories: `h2-init` lists the unused ones, `h2-cast` records the story in `channel/h2/hair_registry.json` and
   STOPs if Ep. 2 differs from Ep. 1. Women get hair even when the script look omits it.
4. **Voice**: `voice/direction.json` as `docs/episode-start.md` step 2 → `node pipeline/run.mjs cut E###` (shot ids, so plates can
   start) and `node pipeline/run.mjs voice E###` (check `! QC` lines). **Voice first** (owner 2026-12-03): no part is planned before it —
   part-pack / part-gates STOP on an estimated timeline (`pipeline/h2/voice-first.mjs`; `--estimated-ok` only for a deliberate test).
   **4b. Engine gap scan** (owner 2026-12-03: engine additions during a build are needed — found early, done in batches, opt-in only): one
   `h2-engine` agent per `pipeline/h2/GAP_SCAN_BRIEF.md` → `h2/engine_gaps.md` → ONE engine pass before planning; a gap found later = a
   stand-in shot with `"gap"` (never a stop), listed by part-gates / h2-merge / `engine-gaps.mjs`, filled in one more batched pass.
5. **Plates**: `node pipeline/run.mjs h2-light E### --scenes` (the times of day each place needs) → write `h2/plates.json` (one EMPTY plate per location, `base` for same camera / other light — one per light the place needs) →
   `node pipeline/run.mjs h2-plates E###` → look at every plate (`h2/grids/`). Then `h2/plates_meta.json`
   (ground = figure height at two foot lines, MEASURED against a known object — a door ≈ 2 m, a seat ≈ 0.45 m —
   walk area, named spots; a stair flight = a ground `line` + `steps` = its tread count) and `h2/fg/<plate>.json` occluders (tight polygons of solid things, glass with alpha).
   Plates are painted from far enough back that a figure in the middle of the walk area is ≈ 20–30 % of the frame height at
   zoom 1 (owner 2026-11-01); a plate measured much bigger gets a painted margin (`plate-extend.mjs`, framing below).
   Every painted door, shutter, gate or ramp that a shot opens or shuts is measured into `plates_meta[plate].doors`
   (`pipeline/h2/plate_zoom.py`; H2_SHOT_GUIDE "Doors that move") — owner 2026-10-21: the moving door must match the painted
   door's shape, angle and look; shots name it (`rolldoor`/`hinge` `door`), never a guessed box. Every painted fence / wall / gate / roof edge a
   figure crosses or climbs is measured the same way into `plates_meta[plate].obstacles` (`obstacle_zoom.py`; guide/climbing.md).
6. **Plan**: one `h2/parts/pNN.json` per script part (H2_SHOT_GUIDE §2–§5; detailed motion on every action line — fight/mocap
   poses, small acting, living crowds: §3 rule 10, owner 2026-11-02; parallel agents, 1–2 parts each; each
   runs every gate in ONE call `node pipeline/h2/part-gates.mjs <dir> --part N` (or `--file <fragment>`; prints only problems) + previews:
   `node pipeline/h2/preview.mjs <dir> --file … --tag pNN`). **Spawn H2 agents with the lean types in `.claude/agents/`** (token pass
   2026-12-01: only Read/Edit/Write/Bash/Grep/Glob, same model): `subagent_type` `h2-planner` · `h2-reviewer` · `h2-fight` · `h2-engine` — never `general-purpose`.
   **The main session never opens a batch of images itself** (3+ contact sheets, snapshots, stills, plates, thumbnails: each image ≈ 1.6k
   tokens re-read on every later turn of a long session): it sends them to `subagent_type: h2-look` (one agent per batch, with what each
   shot / image must show) and works from its text findings; it opens one image itself only to judge a single doubtful detail. **Planner brief = `pipeline/h2/PLAN_BRIEF.md` (standard) + the episode's
   `h2/plan_brief.md` with its FACTS ONLY (cast/prop continuity by day, plate flaws + spots, key beats) — never a copy of rules already in
   CLAUDE.md or the guide (owner 2026-11-09).** **Plan brief = token budget (2026-11-04: planners were ~half of all
   tokens):** its "Read first" names the core + `guide-find.mjs` for engine names + only the modules each part needs (e.g. "P5: fights-combat,
   set-pieces") — never "ALL of the guide", never `rig.js`/`stage.js`; look at the contact sheet first, single frames only for a
   shot that looks wrong; validate prints only problems (`--verbose` for per-shot lines); long command output through `| tail -n 40`.
   Data per part in one call: `node pipeline/h2/part-pack.mjs <dir> --part N [--from id --to id]` (scenes + % CAST, shots with
   video time and clause, the part's plates, valid cast/variants; `--plate id` = coordinates) — no dumping shots/plates/cast JSON;
   sounds: `node pipeline/sfx-find.mjs <words> [--amb|--bgm]`. Validate runs reach-check on every strike/combo shot.
   **Two passes per part (2026-11-04):** the planner writes, validates, previews once, fixes what is broken and stops; then a
   FRESH agent per 1–2 parts runs `pipeline/h2/REVIEW_BRIEF.md` (checks A–F, fixes the part file, reports weak spots with shot
   id + mm:ss) — cheaper looks, and an eye without the planner's assumptions.
   Give the last part a top-level `portrait` stage (the
   scorecard photo). Inserts (phone photos, TV pictures, bubble pictures) → `h2/inserts.d/pNN.json`.
   No FILE NOTE (owner 2026-10-17): no `facts`, no `h2/filenotes*` pages. Each SURVIVAL RULE card gets its big
   illustration: `diagram_art: { "rule_<rule shot id>": "objects only, what the rule protects" }` in the part file →
   after merge `node pipeline/diagram-art.mjs E###` (h2-merge flags a rule card without one).
7. **Merge**: `node pipeline/run.mjs h2-merge E###` (parts → shots.json, validates all, reports plate light vs scene time —
   fix every MISMATCH —, draws inserts, generates missing SFX, prints the framing split) → `node pipeline/run.mjs stills E###` (a still per shot → `images/`, scorecard portrait).
   **Framing (owner 2026-11-01: too many close shots, the places must read):** bands of H2_SHOT_GUIDE §3 rule 9 (wide = figure ≤ 25 % of the frame height,
   full 25–45 %, medium 45–60 %, close > 60 % only marked key beats ≤ 12 % of shots). Share of WIDE shots: up to ≈ 50 % per part is fine (owner
   2026-11-09: "I like many wide shots") — never push cameras in just to lower it. `node pipeline/h2/framing.mjs <ep dir>` measures
   it with the engine; `--fix` pulls cameras back in the part files (never revealing off-frame figures) → re-run h2-merge.
   A plate too close at zoom 1 gets a painted margin: `node pipeline/h2/plate-extend.mjs <ep dir> --only <plates>`
   (`__ext.jpg` + `plates_meta.ext`; look at each). New plans may use `cam: { frame, size, place }`.
8. **Build**: `node pipeline/run.mjs build E###` = NaN scan (`h2/nan-scan.mjs`, stops on a drawn NaN) + build + premix (one SFX stem per segment, else Windows render
   fails `spawn ENAMETOOLONG`) + per-line ducking (every line ≥ 13 dB over the background, owner standard) +
   `hyperframes check --timeout 120000`. Snapshot ~40 frames across the episode and have every one looked at (by `h2-look` agents, below).
9. **Preview / render** after the owner's OK: `node pipeline/run.mjs render E###` (adds `--gpu --workers 4`:
   Chrome capture on the RTX GPU + NVENC; owner 2026-10-24: 4 workers at most — 6 froze the PC; `render.mjs`
   caps it at 4; owner 2026-11-01: SEGMENTED capture only — render.mjs / render-chunks / render-patch force
   `HF_SEGMENTED_CAPTURE=true` (a single pass stalls at the last frame, "capture_disk stalled"); a stopped render resumes with `--resume`; each H2 worker ≈ 1.4 GB RAM; one GPU job at a time — no other render or voice running, any session: enforced machine-wide
   by `pipeline/lib/gpu-guard.mjs` (owner 2026-11-05: WAIT, never STOP) — render / chunks / patch and the
   Chatterbox voice wait for a lock `~/.cache/sbp/gpu.lock` + a process scan, whichever session/IDE/terminal started them;
   `node pipeline/lib/gpu-guard.mjs status` shows who holds it; run these commands in the background since they may wait) →
   `renders/E###_final.mp4` (−14 LUFS) + `E###_youtube.md`. **Report the full path.**
   **After a render, a fix is a patch or the block cache, never a blind full re-render** (owner 2026-10-30/31): `run.mjs build`
   → `node pipeline/run.mjs patch E### --dry-run` → `patch`; timing changes go through the block render cache (`run.mjs render`
   reuses cached ~90 s blocks); voice retakes with `--keep-timing`. Flags, refusals, re-seeding: `docs/render-patch-cache.md` —
   read it before any re-render. Say which path and how long BEFORE rendering.
10. **Thumbnails, YouTube notes, Shorts** (`docs/youtube-notes.md`, `docs/thumbnails.md`, `docs/shorts.md`): `youtube.json` →
    `node pipeline/run.mjs thumbnail E###` (6 variants; art refs = the approved puppets in `cast/`),
    `node pipeline/render.mjs E### --notes-only`, `youtube.json → short_covers` (shots = H2 stills) →
    `node pipeline/run.mjs shorts E###`. Give the paths. Shorts set the Situation Bars in the 9:16 bands over a text-free
    twin: `run.mjs build` writes `video_clean/` after premix (`pipeline/clean-twin.mjs`) → `node pipeline/render.mjs E###
    --clean --gpu --workers 4` → `renders/E###_clean.mp4` before `shorts` (owner: native 9:16, text off the picture).

**Fights, kills, mass kills — FULL owner rules in `docs/fight-rules.md` (moved 2026-12-01; every agent that plans, reviews, choreographs or
fixes a fight reads it first).** The headlines: every video has ≥ 2 rescue kills + one job-based mass kill (big set piece), cartoon never gory
(dust puff, body drops, eyes closed); fights are relentless (first blow as soon as the line brings the dead in, never idle > 0.4 s under threat,
blows chained 0.45–0.65 s, the dead charge at a run) but never fidget (a waiting figure = one `brace`); one `strike` step per blow, NO camera
shake on blows; body blows only knock the dead down (`hit.getup`), only head blows kill; every blow reaches (same ground line); no repeated
blow / fall; each hero fights at its job's combat level × weapon tier; armed allies fight in every shot (`nofight` only for a literal
inability); every [FIGHT] / mass kill gets its own choreography agent and meets `guide/action-detail.md`; melee mixes hands + feet, the hero
dodges allies' fire. Gates (all in `part-gates.mjs`, advice under gate lean except fight-read FLIP/JITTER): fight-read, fight-tempo, fight-variety, fight-level, action-detail, reach-check.
**For every planned scene (owner 2026-11-27/28, H2-E040):** act WHILE the narration speaks (motion from t = 0–0.25 s, no dead pauses); live
dead react and charge at once on any sound / sight; look ahead 1–2 shots to pre-roll vehicles, arrivals and prop prep (`POP_VEHICLE`); rapid
dialogue = distinct voices (`direction.json` `voices`/`parts`) + synced mouths, trim "X said" tags; talk-only ≥ 15–20 s gets motion
graphics (`tactical_card`, `briefing`) or cutaways; verbose lines are trimmed in the local script (`% CUT`) and re-voiced.

**One place = one take (owner 2026-11-23, H2-E018 2:38: "same place, the story goes on, but it keeps jumping to a new shot and zooming
in"):** consecutive shots of one scene on ONE plate never cut — h2-merge runs `pipeline/h2/carry.mjs` (cast.json `carry: 1`, written by h2-init;
older episodes only on the owner's word): the next shot opens on the previous shot's last frame, the camera glides into its framing (engine hook
`carry_take`, `stage.carry`), figures start where they stood / in the pose they had, a falling body keeps falling, people left out stay put. A
real cut in one place = another plate, a time skip in the line, or `"cut": "<reason>"` on the shot. A plan that breaks continuity keeps a hard
cut and is reported (POP / JUMP / STATE, `h2/carry_report.json`); planners / reviewers: `node pipeline/h2/carry.mjs <ep> --check --parts N` → 0,
fix pass brief `pipeline/h2/CARRY_BRIEF.md`; H2_SHOT_GUIDE §3 rule 2.
- **Master Take (owner 2026-11-27, H2-E040):** long same-plate scenes run as ONE continuous `H2Stage` mounted once in `build.mjs` — either hand-authored (`take: [id0, id1, …]`, `pipeline/h2/takes.mjs`) or auto-compiled by `pipeline/h2/fuse-takes.mjs` (`cast.json → fuse_takes: 1`, written by `h2-init`, run by `h2-merge` before `carry`, report `h2/fuse_report.json`) to eliminate stop-start runs, crowd seed teleports, micro-skates, and corpse shifts; a boundary that would pop a figure / prop into view, change a stage field (water, combat, light…), the crowd slots, or would slide a seated / hurt / too-far figure (JUMP) keeps its cut; foley and the gates read a take once (`takes.mjs takeView / takeIdAt`) (`docs/h2-engine-passes.md` "Master Take").

H2 standards (owner 2026-10-17): occlusion only through plate cut-outs; phones/monitors/boards/notes always
legible (`phone_ui` chat, `screen`, `paper`, inserts) — never an empty box; written BEFORE the voice ends and never cropped by the
frame (owner 2026-11-24: motion 44 times / fits them, gate `pipeline/h2/text-fit.mjs`, run by h2-merge); no FILE NOTE, no full-frame
page over a shot; SURVIVAL RULE card = big illustration + rule; no picture < 1 s (FLASH CUT); calm camera (H2_SHOT_GUIDE camera rules). Open ideas and plate corrections: `pipeline/h2/H2_BACKLOG.md`.
**Engine passes & motion levels (2 → 49+ & opt-in kits — full per-pass reference in `docs/h2-engine-passes.md` + `pipeline/h2/ENGINE_INDEX.md`):**
- `h2/cast.json → motion` is written by `h2-init` from the highest line of `channel/h2/motion_levels.txt` (each episode keeps its level; none = 1 — never change it after a render because patches would mismatch).
- **Removed features — NEVER plan (owner rules):** depth tint (`stage.atmos`, removed 2026-11-23), handheld camera drift/roll in fights (`cam.handheld`, removed 2026-11-23; still camera on fights stays the rule), and horizon roll at sea (owner 2026-11-24: "giữ yên").
- **Pass → guide & gate map** (passes 2–52, the opt-in kits weather / boarding / darkness / scavenge / time-lapse / traps / loupe / unpop, P0–P2
  gates): `docs/h2-engine-passes.md` "Pass map"; every engine name → its file: `pipeline/h2/ENGINE_INDEX.md`.
- **Unpop (2026-12-01):** nobody appears / vanishes inside the picture — `enter: { from: "crowd" }` / `exit: { into: "crowd" }`, doorway, cut-out or off-frame; `pop-check` + fight-read SLOW required in PLAN / REVIEW / FIGHT briefs; fixer `pipeline/h2/unpop.mjs <ep> --parts N [--write]`.
- **Turn (motion 53, 2026-12-02):** a living person becomes one of the dead ON SCREEN, the same figure — step `turn: "slow" | "fast" | "wake"`, then `turned: true` on the same key in later shots; never hide the living actor and unhide an `<id>@dead` copy (`pipeline/h2/guide/turning.md`).
- For H2 maintenance read **Episode pass summaries** in `docs/h2-engine-passes.md` for E041–E046, then the guide for the affected pass.
- **Zombie Attack Family & Gate (motion 57, 2026-12-08):** `z_lunge_wind`/`z_claw_high`/`z_claw_swipe`/`z_lunge_low`/`z_claw_wind`/`z_pounce_floor` + `BLOWS.zombie`/`VARIANTS.zombie`; at `S.m57` zombie `strike.pose: "auto"` uses feral claws/lunges instead of `boot` kicks; `validate.mjs` `ZOMBIE_MARTIAL` blocks human martial/weapon poses on zombies (`docs/h2-engine-passes.md`, `guide/fight-matrix.md`).
- **Dual-agent sync (`Claude Code <-> Antigravity`) after every engine pass / rule edit:** write detailed new-pass specs in `docs/h2-engine-passes.md` + `pipeline/h2/guide/*.md` (re-run `engine-index.mjs`), and add only a **1-line summary** in `CLAUDE.md` (so always-on rules stay under Antigravity's 18k-token threshold / 20k cap). Never edit `.agents/rules/` or `.agents/skills/` by hand — hooks sync automatically; run `node pipeline/sync-agent-rules.mjs --check` to verify rules, feedback, skills mirror, and token budget stay green.
**Auto foley + direction gate** (owner 2026-11-22): footfalls, falls, blows, rounds and doors come from the engine's events (`foley.mjs`,
`guide/foley.md`) — planners never cue them by hand; `director-check.mjs` clean (`guide/director.md`). Full text: `docs/h2-engine-passes.md`.
Every engine pass: regress sets identical + `node pipeline/run.mjs h2-smoke` green (`docs/engine-architecture.md` §3).

## When the user says "dựng video E###" / "build E###" — start with `docs/episode-start.md`

Read `docs/episode-start.md` before fetching/ingesting a script, writing `voice/direction.json`, running the voice, or filling
sounds (`audio-lib.mjs fill` / `takes`): Drive fetch + ingest exits, voice direction rules (Chatterbox, Whisper QC), sound kit. Then
follow the H3 workflow in `README.md` for H3, or the H2 runbook above for finished H2 episodes. The script rules every planner needs stay here:
- Build only from the locked `<ID>_script_final.md` (never a draft Google Doc); the local `source/` copy is the input.
- **Dialogue lines** (owner 2026-12-10): `NAME (how, to X): "…"` on its own line = that character's voice (`dialogue-voices.mjs`, run by
  `run.mjs voice`, fills `direction.json`; hand-tuned entries without `auto` are kept). Script-agent rule: `docs/script-agent-dialogue-prompt.md`.
- **Places + needs** (owner 2026-12-10): `home_city`, `building_map[].site` (atlas id) or `new: { type, city, near }`, `needs: [{ kind, what }]` —
  checked by ingest (`lib/atlas-sites.mjs`, only once a script uses them) → `episode.json → atlas`; `node pipeline/script-needs.mjs <ep>` after locking.
  Rule: `docs/script-agent-places-needs-prompt.md`. Ingest accepts `production_method: H3` (S0); `run.mjs` H3 steps: status / voice / compile / build / snapshot / render.
- **Continuity** (owner 2026-12-10, Đ5): `[BEAT]` ≤ 15 % of lines (cinematic camera only there), `% SHOW · …` under `% CAST` for long talk (→ `show`),
  bar times fit `node pipeline/atlas/atlas-route.mjs <from> <to>`; checks `lib/continuity.mjs`. A locked H3 script writes its sites to `usage.json` (featured).
  Rule: `docs/script-agent-continuity-prompt.md`.
- **Layout + continuity data** (2026-12-10, Đ3/Đ4, H3 only): `building_map[].layout { zones, marks, doors }`, `% STAGE` by mark ids, `props[].item` = items.json id,
  `loadout` hands (right/left/both/back/belt), `fortify` → `lib/layout.mjs` → `episode.json → h3`; unknown items = needs. Rule: `docs/script-agent-layout-continuity-prompt.md`.
- **Scripts are written in the Script Room** (`SBP_SCRIPT_ROOM` or sibling `SBP Script Room`, Codex, Claude Code and Antigravity,
  its own CLAUDE.md → `.agents/rules`, `rules/drive/` Drive copies, `rules/repo/` copies of this repo's script rules + ATLAS_BIBLE via
  `tools/sync-agents.mjs`, `tools/check.mjs` = this repo's parser + v6 counts). A parser change here changes what writers see there.
- The `% CAST · …` line under each Situation Bar is the SOURCE OF TRUTH for who is in a scene, how many and their state; state
  counts exactly and never draw a person the line marks "voice only" or gone (part-pack prints it per scene).
- Long lines are split at the narrator's breath; each piece carries `clause` = its words → draw THAT clause.
- `@ STATUS` lines are silent data cards (never narrated); no FILE NOTE; `[CHOICE]` lines are built as written (decisive actions).
- `% STAGE · …` (since 2026-11-06, optional, silent) = the fight blocking from the script: threat entry, hero start/end, cover,
  exit, hands — rides on the scene's `% CAST` (shots.json `scenes[k].stage`, part-pack prints it); block the fight by it. The
  script agent's rule text: `docs/script-agent-fight-writing-prompt.md`.

## YouTube notes, thumbnails, Shorts, dashboard, upload, channel site — read the doc first

- **YouTube description + titles** (every episode, before the render notes: `youtube.json`, `render.mjs --notes-only`, short
  description, title formula, world hashtags) → `docs/youtube-notes.md`. Never put the episode code in titles or descriptions.
- **Thumbnails** ("tạo thumbnail E###", part of every finished episode: 6 variants A–F, imgstudio only, Claude marks the
  keep-clear boxes, the threat never touches the hero) → `docs/thumbnails.md`.
- **Shorts** ("tạo short E###"; H2 only, never H3; only for an episode the owner names, every Short ≤ 180 s, covers) → `docs/shorts.md`.
- **Dashboard** ("mở dashboard", `Mo Dashboard.bat`, localhost:4317, writes only `publish.json`) → `docs/dashboard.md`.
- **YouTube API upload** (never upload unless the owner asks; secrets never printed) and the **channel site** `site/`
  (pushing publishes: only when asked) → `docs/youtube-api-and-site.md`.

## Layout

```
channel/                 one look and sound for the whole channel (never per episode)
  channel.config.json    models, 10 lanes, voice, timing, loudness, edit rhythm
  style/style.json       prompt prefix/suffix, world looks, segment moods, shot vocabulary (versioned)
  style/anchors/         style + world + creature reference images (anchors.mjs)
  audio/library.json     every SFX / music bed the builder may use (audio-lib.mjs)
  audio/seed.json        ElevenLabs channel sound kit (music moods share one palette + core SFX)
  audio/bgm_map.json     legacy per-segment music (episodes with shots.json → music_cues use cues instead)
  voice_samples/         voice comparison clips (Kokoro, chatterbox_test/)
  h2/                    H2 engine: rig.js (puppets), stage.js (stage shots), worlds/W##.json (threat kits)
pipeline/                the scripts (Node ESM + Python helpers); h3/ (current production) · h2/ (H2 tools + H2_SHOT_GUIDE.md core, guide/ modules, ENGINE_INDEX.md)
episodes/E###_job_world/ source/ (locked script copy + meta) · episode.json · voice/ ·
                         timeline.json · cast.json · shots.json · cast/ · images/ · video/ (HyperFrames) · renders/
                         H2 adds h2/ (cast.json, plates/, plates_meta.json, fg/, parts/, inserts/, filenotes.json, sheets/)
docs/                    procedures moved out of CLAUDE.md (episode start: ingest/voice/sound, h2-engine-passes, engine-architecture, patch/cache, YouTube notes, thumbnails, Shorts, dashboard, upload/site; archived: legacy two-video)
ref & docs/              reference video, image API docs, .secrets (API key — never print or copy it)
```

## Rules

- **Drive may be written (owner 2026-12-10, replaces "Drive is read-only")**: the video system may create and change folders,
  files and data on Drive (rules docs, README, tracker, the production pack `03_Production_Pack/` that `docs/script-h3-bridge.md` Đ7
  describes). Read a file before changing it, trash instead of deleting for good, and report each change with its link. The Drive
  connector can usually change only files it created: for an owner-made file it refuses, tell the owner (or write a new version).
  The local copy in `episodes/<ep>/source/` is the production input; later
  Drive edits do not change an episode already in production unless the user asks to re-ingest.
- Never print, log or commit the API key (`ref & docs/.secrets/`).
- Keep the channel look stable: change `channel/style/style.json` or overlays only on purpose,
  bump its `version`, and tell the user — it changes every future episode.
- Image prompts must respect the script's content limits (no gore, death by absence, no children
  in danger, no text in images).
- HyperFrames rules: see the hyperframes skills; `build.mjs` already follows them (sub-composition
  per segment, local media timing, fonts League Gothic + IBM Plex Mono + Inter for data cards).
- Channel look since style v4.1 (2026-10-17, owner-approved, matched to the reference video): BARE stick figures — round
  white head ≈ 1/5 of the height, dot eyes, one-line body, no clothes; identity = headwear + 1–2 small accessories;
  characters in bold pure-black lines that pop, backgrounds richly painted with thin colored lines; figures small to
  medium in the frame. W01 zombies = bare stick figures with grey-green heads (anchor W01_creature v4).
  H2 scripts of system v5 add ONE solid-colour main garment per character when its `look` names one (rule 5.9 above).
  Sound = voice + scene ambience + SFX; music only on a few `music_cues`. Every script ends (since 2026-10-17)
  Life goes on → its open question → ~1 s breath without voice (ambience/SFX/music keep playing, `voice.mystery_hold_s`) → Scorecard → "The <job> file closed." → the animated case-file card: old stained file on a dark desk under a weak lamp (art in `channel/style/ending/W01/`, shared by every episode), portrait + 3 polaroids from the episode, typed notes, cover flips shut with a dust puff, a worn red rubber stamp slams down (blur → sharp, ink specks, shake), the lamp flickers. Camera grammar in H2_SHOT_GUIDE camera rules (owner 2026-10-17: calm by default — ≈40 % still, ≈45 % slow drift, ≤15 % accents on the hits; never the same picture twice in a row).
- The episode code (E###) is an internal production id: never put it on screen (cards, scorecard, file card, shorts); use the job / world / channel name.
- `pipeline/fixtures/E000_script_final.md` builds a pipeline test episode (`E000_barista_zombie`, not a real episode; its
  folder was deleted 2026-10-18 — re-ingest the fixture when a test is needed).
