# Survival by Profession — video production system

YouTube channel "Survival by Profession": long-form (20–28 min) POV stories, "how useful is
your job when the world breaks?". Scripts are written and locked on Google Drive; this
folder turns a locked script into a finished video with HyperFrames.

The user writes in Vietnamese; answer in Vietnamese. Scripts and on-screen text are English.

## ONE VIDEO per story (Drive README 2026-10-19 — supersedes the two-video system below)

Every story is ONE video and ONE file `<ID>_script_final.md` (Drive search `title = 'H2-E003_script_final.md'`): 60 days,
10 parts (Act 1 Trapped = Parts 1–5, Day 0–30; Act 2 Breakout = Parts 6–10, Day 31–60). No `episode_id`/`ep`; the story id
IS the video id: `node pipeline/run.mjs <step> H2-E003`, folder `episodes/H2-E003_police_zombie/`. Old `-1`/`-2` files and
folders are superseded (discard; rebuild from the merged file). Ingest detects it (`episode.json → one_video: true`) and
checks: exactly 10 parts, `days: "0-60"`, rule N in Part N (rules 1–10), Part 5 ends on its Day-30 [CLIFF], Part 10 ends
with `> SCORECARD` … "The <job> file closed.", `scores` + `mystery.{question,answer,open_question}`.
- **Scorecard segment = parts + 1 (11)**, coda = 12 (5-part videos keep 6/7): `episode.json → roles`; plan.mjs/tts.py read it.
  Line ids of the scorecard are `s11_nnn`.
- **No CASE OPEN in the middle**: no `sh_end_fileopen`, no "Case still open." (only when `story.ep === 1`). The end is the old
  Ep. 2 end: open question → ~1 s breath → scorecard (TRAPPED/BREAKOUT/TOGETHER + stamp) → "The <job> file closed." →
  closed case-file card. The scorecard portrait = the LAST part file's top-level `portrait` (H2: p10.json).
- **Titles**: the main title = the script's `title` (owner 2026-10-20; `seriesTitle()` returns it for one-video stories).
- **Chapters**: one per part, `Day N · <Part title>` (N = first day in `parts[].days`), first at 0:00 (render.mjs).
- **Shorts**: one per part, numbered 1–10 locally (no Ep. offset); title = the script's `parts[].short_title` + the world
  Short hashtags when ≤ 100 chars (owner 2026-10-20); each end card "NEXT · PART N+1", Part 10 points to the full video.
- **Dashboard**: a one-video story shows one tile (`oneVideo`) instead of Ep. 1 / Ep. 2.
- **H2 look rule** (README 2026-10-19 wording): also no pockets, zips or laces on clothing (ingest flags them).
- **The protagonist NEVER has a beard or moustache** (owner 2026-10-21, every video, H1 and H2): drop any beard/stubble from
  the script look when designing "You" (H1 prompts too). `run.mjs h2-cast` STOPs on facial hair on the protagonist.
- **Never a round shape on a body** (owner 2026-11-06): no `belly` item on any character — "heavy/huge" = height, coat,
  props. `run.mjs h2-cast` STOPs on it.

**Special episodes** (frontmatter `special: true`, id `H2-SP##`, first H2-SP01 2026-11-19: 12 parts, `[MEMORY]`/`[PROLOGUE]`,
STATUS `status_fields`, text scorecard, combat SPECIAL): read `docs/special-episodes.md` before working on one.

**Sequels** (frontmatter `series: { prev, offset }`, `> PREVIOUSLY` + `[RECAP]` lines; owner-approved opening template 2026-11-11,
first H2-E033): read `docs/series-sequel.md` before ingest / h2-init / planning Part 1.

**Opening hook** (owner 2026-11-18, non-fighting jobs): a `> COLD OPEN · DAY N · PLACE` scene of 3–5 `[COLD]` lines (frontmatter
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

## Build method: H2 only (owner 2026-11-06: H1 and the H3 trailer are not used)

Every episode is H2, the puppet-animation method (style of `ref & docs/references video 2`): AI paints EMPTY plates only; the
cast are code-drawn SVG stick figures (style v4.1) rigged with joints, animated over the plates, with occluders cut from the plate,
props, screens, paper notes and camera on one seekable timeline. Ingest stores the script's `production_method` in
`episode.json → method` and STOPs when it disagrees with the id prefix. A script that says H1, or a request for a trailer: STOP
and ask the owner (the old procedures are archived in `docs/h1-runbook.md` and `docs/h3-trailer.md`).
- Episodes live in `episodes/<ID>_job_world/`; worked example `episodes/H2-E001-1_firefighter_zombie/`.
- "thử H2 …" without a script = a test in an `_anim_` folder; ask which part/scene.

## H2 runbook (script says `build: H2`)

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
(every engine name → the file that documents it; `node pipeline/h2/engine-index.mjs` regenerates it). Split 2026-11-04 to save tokens: a
new engine pass goes into its module (or a new one listed in the core's table), never appended to the core; re-run engine-index after it.
`node pipeline/run.mjs status E###` shows H2 progress. Stop and report at any STOP.

1. **Fetch + ingest**: `docs/episode-start.md` step 1 (Drive read-only).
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
4. **Voice**: `voice/direction.json` as `docs/episode-start.md` step 2 → `node pipeline/run.mjs cut E###` (shot ids, so planning can
   start) and `node pipeline/run.mjs voice E###` (re-times; check `! QC` lines).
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
   2026-12-01: only Read/Edit/Write/Bash/Grep/Glob, same model): `subagent_type` `h2-planner` · `h2-reviewer` · `h2-fight` · `h2-engine` — never `general-purpose`. **Planner brief = `pipeline/h2/PLAN_BRIEF.md` (standard) + the episode's
   `h2/plan_brief.md` with its FACTS ONLY (cast/prop continuity by day, plate flaws + spots, key beats) — never a copy of rules already in
   CLAUDE.md or the guide (owner 2026-11-09).** **Plan brief = token budget (2026-11-04: planners were ~half of all
   tokens):** its "Read first" names the core + `ENGINE_INDEX.md` + only the modules each part needs (e.g. "P5: fights-combat,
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
   `hyperframes check --timeout 120000`. Snapshot ~40 frames across the episode and look at every one.
9. **Preview / render** after the owner's OK: `node pipeline/run.mjs render E###` (adds `--gpu --workers 4`:
   Chrome capture on the RTX GPU + NVENC; owner 2026-10-24: 4 workers at most, H1 and H2 — 6 froze the PC; `render.mjs`
   caps it at 4; owner 2026-11-01: SEGMENTED capture only — render.mjs / render-chunks / render-patch force
   `HF_SEGMENTED_CAPTURE=true` (a single pass stalls at the last frame, "capture_disk stalled"); a stopped render resumes with `--resume`; each H2 worker ≈ 1.4 GB RAM; one GPU job at a time — no other render or voice running, any session: enforced machine-wide
   by `pipeline/lib/gpu-guard.mjs` (owner 2026-11-05: WAIT, never STOP) — render / chunks / patch / trailer render and the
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

**Fights must read (owner 2026-11-23, H2-E018: "the fights look chaotic, figures move erratically"):** motion 44 (h2-init writes 44) —
short steps keep the facing, `walk_back` sideways = backing off (`guide/everyday-acting.md` "Motion 44"); every fight part:
`node pipeline/h2/fight-read.mjs <ep> --part N` clean (FLIP / SKATE / RUSH / OVERLAP / FIRE / JITTER; `--check` reads the part files without a merge),
fix brief `pipeline/h2/FIGHT_READ_BRIEF.md`. h2-merge runs it on the whole episode (≈ 1 min; `! fight-read:` lines, list in
`h2/fight_read.json`) — fix every line before `build`.

**One place = one take (owner 2026-11-23, H2-E018 2:38: "same place, the story goes on, but it keeps jumping to a new shot and zooming
in"):** consecutive shots of one scene on ONE plate never cut — h2-merge runs `pipeline/h2/carry.mjs` (cast.json `carry: 1`, written by h2-init;
older episodes only on the owner's word): the next shot opens on the previous shot's last frame, the camera glides into its framing (engine hook
`carry_take`, `stage.carry`), figures start where they stood / in the pose they had, a falling body keeps falling, people left out stay put. A
real cut in one place = another plate, a time skip in the line, or `"cut": "<reason>"` on the shot. A plan that breaks continuity keeps a hard
cut and is reported (POP / JUMP / STATE, `h2/carry_report.json`); planners / reviewers: `node pipeline/h2/carry.mjs <ep> --check --parts N` → 0,
fix pass brief `pipeline/h2/CARRY_BRIEF.md`; H2_SHOT_GUIDE §3 rule 2.
- **Master Take (owner 2026-11-27, H2-E040):** long same-plate scenes run as ONE continuous `H2Stage` mounted once in `build.mjs` — either hand-authored (`take: [id0, id1, …]`, `pipeline/h2/takes.mjs`) or auto-compiled by `pipeline/h2/fuse-takes.mjs` (`cast.json → fuse_takes: 1`, written by `h2-init`, run by `h2-merge` before `carry`, report `h2/fuse_report.json`) to eliminate stop-start runs, crowd seed teleports, micro-skates, and corpse shifts; a boundary that would pop a figure / prop into view, change a stage field (water, combat, light…), the crowd slots, or would slide a seated / hurt / too-far figure (JUMP) keeps its cut; foley and the gates read a take once (`takes.mjs takeView / takeIdAt`) (`docs/h2-engine-passes.md` "Master Take").

**Kills on screen (Drive README 2026-10-29, from H2-E021):** every video has ≥ 2 rescue kills (he puts down one or two of the
dead to save someone) and, from H2-E022 / H1-E007, one job-based mass kill (frontmatter `mass_kill: { day, how, cost }`, metadata
only — build it as a big set piece, it is not a `[FIGHT]`). Cartoon, never gory: a dry dust puff, the body drops and lies still
with closed eyes. H2 combat kit (engine pass 2026-10-30): guns `carbine`/`marksman`/`shotgun`/`pistol` with aim poses (support
hand on the handguard), `reload` cycle, butt strokes, knife poses, `down` step, crowd `kill` waves, `gunfire` (flash, smoke, brass,
tracers, recoil), `bullet_hit`, fireman's carry (`on` + `draped`), `low_crawl`, hand signals, `apc` with a heavy machine gun,
`army_truck` — `pipeline/h2/guide/fights-combat.md` "Combat"; test shots `episodes/H2-E021_soldier_zombie/h2/_demo/combat_demo.json`.
Every blow is ONE `strike` step on the attacker (t = contact; `hit` alone for bullets) — the engine adds wind-up hold, a 2–3-frame
swing, hit-stop (2/3/5 frames), the victim's instant recoil + fall, impact and a short flash — NO camera shake on blows (owner
2026-10-31: shake is for collapses / big world events; `cam: true` only for a rare hero blow) (2026-10-30, timing from
the ngquegod animation notes; test `h2/_demo/strike_demo.json`). Old hand-built beats still render the same.
Martial arts kit (2026-10-31): ~30 poses from CMU motion capture (guard, jab, cross, hook, uppercut, front/round/side/back kicks,
knee clinch, sweep, blocks, hit reactions, salute/bow/horse stance, `shuffle`/`bounce` cycles), step `combo`, `hit.pose`/`push`,
kick smear — `guide/fights-combat.md` "Martial arts kit"; catalog + fights `h2/_demo/martial_demo.json`; new poses via
`pipeline/h2/mocap_pose.py` (mocap = reference for key poses, never played back).
**Fights are relentless (owner 2026-11-06, H2-E029):** never a held guard waiting, never idle > 0.4 s under threat, the first blow
as soon as the line brings the dead in, blows chained 0.45–0.65 s (strikes `tempo: "fierce"`, fight-gen's default), the dead charge
at a run, under fire the hero dodges / rolls into cover and fires back, motion and positions carry across cuts — ACTIVELY rewrite the
choreography, not only follow the plan. "Relentless" never means fidgeting (owner 2026-11-24, H2-E018 13:40): a figure waiting for
the charge holds a steady ready stance — step `brace` (counts as ready for the gates) — never short gos back and forth, an aim rocking or
the head snapping side to side (fight-read JITTER; `pipeline/h2/unjig.mjs` converts them; `guide/everyday-acting.md` "Brace"). Gate: `node pipeline/h2/fight-tempo.mjs <ep dir> [--part N | --file <fragment>]` clean
(START/GAP/WAIT/SITDUCK/LATE). Brief template `episodes/H2-E029_assassin_zombie/h2/refight_brief.md`.
Fight rule (owner 2026-10-31): body blows only knock the dead down — `hit.getup` (driven back, sits down hard, eyes open, step `rise` climbs back up; never lies flat like a kill);
only head blows kill. Crowbar poses `bar_*`; fight demo generator `h2/_demo/fight_demo_gen.mjs` (`guide/fights-combat.md` "Knocked down").
Fights at the floor (owner 2026-11-07: the dead lying / crawling / coming up through the floor, blows aimed down for every weapon,
knife + pistol): `guide/ground-fights.md` — blows land ON the head, never stand on the body, a body on the floor is hit down and goes
flat, coming up is an `emerge` climb (never a pop-in); fight-gen beats `stab_down` / `chop_down` / `stomp` / `shoot_down`, dead `state`.
Same module (engine pass 2026-11-07 b): the hero knocked down and fighting from the floor (`knocked` → `stab_up` / `kick_off` → `roll` →
`getup`), grabbed from behind (`grabbed` → `elbow_back` / `headbutt_back` / `stab_back` / `duck_out`), the dead out of a hole in the wall /
a vent (`wall_out`, dead `state: "wall"`), a crowd swarming the hero (`behavior: "swarm"`, `shove`), crawling along the depth (motion 7).
The blow for the weapon in hand and the head's height (stairs, crouch, floor): strike `pose: "auto"` / fight-gen `hit` —
`guide/fight-matrix.md`; after any blow-pose / weapon / placement change run `node pipeline/h2/fight-matrix.mjs <stage dir>`.
**Fight variety (owner 2026-11-07, motion 8):** a fight never repeats one blow or one fall — the engine varies written blows by kind
at the same height (keeping their contact), the kill's fall follows the blow (crumple / knees / spin / thrown …), each wind-up and
follow-through its own length, some half steps back, about one kill in four set up by a body blow — `guide/fight-variety.md`. Gate:
`node pipeline/h2/fight-variety.mjs <ep dir> --part N` clean (REPEAT / TOP / RUN / FALLS); `vary: false` / `finisher: false` keep a
strike as written.
**Combat levels (owner 2026-11-08, motion 10):** every hero fights at its job's level — ELITE (soldier, assassin, bodyguard…: fierce
snap, ≤ 16 dead per shot with a hand weapon, kills ≥ 0.45 s apart, the whole kit), SKILLED (firefighter, police, hunter…: firm blows, 1 kill in 3 set up,
≤ 10 dead, ≥ 0.7 s, the job's tool, no combos / two weapons), ORDINARY (every civilian job: rough wide blows that carry the body on, 1
kill in 2 set up — half of them a MISS —, a back-off after each blow, ≤ 6 dead with a hand weapon met 1–2 at a time, ≥ 1.2 s, never surrounded, the early
rounds at a dead one miss). Script frontmatter `combat: { level, score, rubric, edge, weak, main_weapon, gun_level?, arc? }` (prompt for
the script agent: `docs/script-agent-combat-level-prompt.md`) → ingest → `h2-init` → `cast.json characters.<id>.combat`; `arc` days →
`h2-merge` writes `stage.combat`. Plan fights at the level's numbers (fight-gen reads the level and warns); gate
`node pipeline/h2/fight-level.mjs <ep dir> --part N` clean (COUNT / FAST / KIT / SURROUND) — `guide/fight-levels.md`.
**Dead per shot by WEAPON (owner 2026-11-09):** max dead and kill spacing = level × weapon tier (`pipeline/h2/combat-tiers.mjs`):
bare/improvised 12/7/4 · hand weapon 16/10/6 · pistol/bow 20/12/8 · long gun 30/20/12 · mounted MG no limit/no limit/40 (ELITE/SKILLED/
ORDINARY); gun kills follow faster (long gun 0.3/0.45/0.8 s). Table: `guide/fight-levels.md`; script agent: `docs/script-agent-combat-level-prompt.md`.
**Action detail (owner 2026-11-19, after H2-E038: "mass kills and fights too sparse"):** every [FIGHT] / mass kill meets `pipeline/h2/guide/action-detail.md`
(blocking map, every kill's contact on screen, nobody idle, natural heaps, mass kill = build-up / contact / peak / aftermath); choreography agents get
`pipeline/h2/FIGHT_BRIEF.md` + the episode's scene table; gate `node pipeline/h2/action-detail.mjs <ep dir> --part N | --file …` clean. Engine kit motion 18.
**Armed allies fight (owner 2026-11-21, every video):** a supporting character with a weapon (in hand, slung, on its loadout) who stays in a fight
scene joins it in every shot — blows, aimed rounds, reload, shove — never stands watching; only an ally who flees is exempt. Gate: action-detail code
ARMED (`nofight: "<reason>"` on the actor only for a real reason: wounded, driving, carrying a child).
- **Strict `nofight` discipline (owner 2026-11-21):** NEVER use `nofight` as a shortcut to pass `action-detail` `ARMED` — only for a literal physical inability (wounded, driving/piloting, carrying someone, unarmed, or an explicit script hold-fire stealth beat), never "surprised" or "watching".
- **Continuous fights, one agent per fight, local script trim (owner 2026-11-13), Act while narrating (owner 2026-11-27, H2-E040), Reactive zombies, Multi-voice dialogue, Briefing motion/cutaways & Lookahead pre-roll (owner 2026-11-28, H2-E040):** every `[FIGHT]` scene and mass kill gets its own dedicated choreography agent (`h2/parts/_fight_<ID>.json`, `h2/fights/<ID>_gen.mjs`, `<ID>.handoff.md`); actions run **simultaneously while narration speaks** ("vừa kể vừa thực hiện"), planners **look ahead 1–2 shots (`k+1`, `k+2`) to pre-roll heavy vehicles/machines (`POP_VEHICLE` in `carry.mjs`), arrivals, and prop prep** before their cue line, and **live zombies immediately react and charge on any sound or sight**; rapid multi-speaker dialogue uses **distinct character voices** (`direction.json` `voices`/`parts`) + synced speaker mouths/facing and **trims repetitive `"he/she/X said"` tags**; long talk-only stretches (≥ 15–20 s) MUST be broken up with **animated motion-graphic diagrams/callouts (`tactical_card`, charts, maps) or visual cutaways**; trim/merge verbose lines in local `source/script_final.md` (`% CUT`, Drive stays read-only) + re-voice affected lines so blows play relentless in real time (`run >= 220 px/s`, `walk >= 120 px/s`, `0` cut diffs).
- **Melee martial-arts mix & friendly fire (owner 2026-11-20/22):** melee fights mix free hand and feet (shoves, kicks, elbows, knees) with the weapon, and unarmed or close-in gun windows use martial arts / CQB (butt stroke, muzzle shove, point-blank shot, fire on the move); unarmed protected allies actively evade or fight back, never freeze; when allies fire near the hero, the hero visibly ducks/dives out of the line of fire; never mask a bite/kill behind an extra crossing the lens (cut right before contact; perspective screens use `quad4`); never stroll or stand in the open beside live dead (`threat-check.mjs` clean).
Every fight part: `node pipeline/h2/reach-check.mjs <ep dir> --file h2/parts/pNN.json` (owner 2026-10-31: no blow may land from out of
reach; attacker and target on the same ground line).

H2 standards (owner 2026-10-17): occlusion only through plate cut-outs; phones/monitors/boards/notes always
legible (`phone_ui` chat, `screen`, `paper`, inserts) — never an empty box; written BEFORE the voice ends and never cropped by the
frame (owner 2026-11-24: motion 44 times / fits them, gate `pipeline/h2/text-fit.mjs`, run by h2-merge); no FILE NOTE, no full-frame
page over a shot; SURVIVAL RULE card = big illustration + rule; no picture < 1 s (FLASH CUT); calm camera (SHOT_GUIDE §4). Open ideas and plate corrections: `pipeline/h2/H2_BACKLOG.md`.
**Engine passes & motion levels (2 → 49+ & opt-in kits — full per-pass reference in `docs/h2-engine-passes.md` + `pipeline/h2/ENGINE_INDEX.md`):**
- `h2/cast.json → motion` is written by `h2-init` from the highest line of `channel/h2/motion_levels.txt` (each episode keeps its level; none = 1 — never change it after a render because patches would mismatch).
- **Removed features — NEVER plan (owner rules):** depth tint (`stage.atmos`, removed 2026-11-23), handheld camera drift/roll in fights (`cam.handheld`, removed 2026-11-23; still camera on fights stays the rule), and horizon roll at sea (owner 2026-11-24: "giữ yên").
- **Active passes → guide & gate (h2-merge runs these automatically):**
  - **2–15** natural motion, stairs/slopes, ground fights, variety (8–9), combat levels (10), stairs/cleaver/deck/melee/fall_off (11–15) → `guide/everyday-acting.md`, `guide/fight-matrix.md`, `guide/ground-fights.md`, `guide/fight-variety.md`
  - **19–21** laser cut, carry (`lift`/`set_down`/`support` — never pop onto a shoulder with `on` alone), loadout (`stow`/`draw`/`swap`) → `guide/fights-combat.md`, `guide/everyday-acting.md`, `guide/cast-items.md`
  - **23** tired/winded (~18 rest poses; never `hands_on_knees` by default; gate `tired-check.mjs`) → `guide/everyday-acting.md`
  - **24, 27, in-car** 3-D vehicles, two-wheelers, `car_cabin` / `plate_scroll` → `guide/vehicles.md`, `guide/car-interior.md`
  - **25–26** 3-D depth gait + `pair_carry`; melee methods (`fend`/`pin`/`trip`/`takedown`/`clinch`) → `guide/everyday-acting.md`, `guide/fight-variety.md`
  - **28–29, 31** camera depth (`plate-depth.mjs` parallax: `plates_meta.parallax`, auto-off on stairs/bars/climbs, indoor gain 0.28, clamped cam & `fg` kmap sync; `stage.slowmo`, `feel`), rim light / `motes` / `notice` / `embrace` / `help_up` / `tend`, J/L-cut cinema audio (31) → `guide/camera-depth.md`, `guide/everyday-acting.md`
  - **32–37** fire extinguisher (32/36), fight accuracy (33), living gunmen (34), hand-to-hand (35), backlog visual fixes (37) → `guide/extinguisher.md`, `guide/fight-matrix.md`, `guide/gunmen.md`, `guide/hand-to-hand.md`, `guide/close-quarters.md`
  - **38–42** archery/crossbow (38), animals & riding (39/41), riot baton/shield & splitting axe (40), kit gaps (42) → `guide/archery.md`, `guide/animals-farm-site.md`, `guide/riot-axe.md`
  - **43, 45–46** water/swim (43), blasts/fire/smoke (45: real explosions shake camera, never blows; `stage.aftermath`), barricades (46: `gap_arms`/`boards`/`furniture`/`assault`) → `guide/water.md`, `guide/blasts-smoke.md`, `guide/barricades.md`
  - **47 + opt-in kits** injuries (`cast.json injury`, `hurt`/`treat`; gate `injury-check.mjs`), locks (`doors[name].lock`; gate `lock-check.mjs`), restraints (`bound`, `chain_line`; gate `bound-check.mjs`), climbing/crossing (`plates_meta.obstacles`, `cross`/`climb`; gate `cross-check.mjs`), small fires + cooking (`on_fire`, never `on`/`at`; gate `fire-check.mjs`) → `guide/injuries.md`, `guide/locks.md`, `guide/restraints.md`, `guide/climbing.md`, `guide/small-fires.md`
  - **48–49 + stealth** crowd push (`pushables`; gate `push-check.mjs`), stealth (`aware`, `hide` object, `sneak_to`; gate `stealth-check.mjs`), boats 3-D (`mooring.cleat`, never `at`; no horizon roll; gate `boat-check.mjs`) → `guide/crowd-push.md`, `guide/stealth.md`, `guide/boats.md`
  - **50 + briefing (2026-11-28)** a long step-in after a finished `go` folds into the go, furniture topple front/back + stack on a fallen piece (50); OBJ `briefing` motion graphics (bars/trend/compare/progress/radar/route/checklist), director-check TALK (≥ 18 s talk only) → `guide/fight-matrix.md`, `guide/barricades.md`, `guide/briefing.md`
  - **51 + action fusing (2026-11-29)** a shut plate door draws nothing / an open one cuts its occluder (people behind / in a barred gate show), 2-D vehicles drive a `path`, painted-open slide doors, `body_pile` `s`/`ground`; fuse-takes `fuse_action: 1` (h2-init writes it) fuses moving vehicles + blows across take boundaries under a melee guard → `guide/set-pieces.md` "Motion 51", `docs/h2-engine-passes.md`
  - **Weather + boarding (no motion level, opt-in, 2026-11-24)** ONE `stage.weather { kind, intensity, wind, ramp, … }` per scene (rain/snow/storm/sand/fog in perspective, wind on the cast, lightning `strikes`, OBJ `whirlwind`, step `blown`; write it once per scene — carry.mjs carries it, change only by `ramp` / time skip / `change`; a storm needs a stormy plate variant; gate `weather-check.mjs`), boarding: ONE actor per person, steps `board { vehicle, entry, seat, how }` / `alight` hand them between seat and ground at the vehicle's own door (never `hide` a rider + `show` a twin; gate `board-check.mjs`) → `guide/weather.md`, `guide/boarding.md`
  - **Darkness + light beams (no motion level, opt-in, 2026-11-28)** `stage.dark { k, pools, keys, plate }` darkens the whole stage and every light cuts a soft hole: torch / phone torch / headtorch carriers light by themselves, OBJ `light_beam { follow, aim keys }` (the arm points it), ceiling lamps (`stutter` on, `fail` off), fire / muzzle flash found automatically; every contact lit (gate `dark-check.mjs`) → `guide/darkness.md`
  - **Scavenge kit (no motion level, opt-in, 2026-11-28)** OBJ `stash` (painted shelves or a drawn shelf / table / crate / box / duffel / backpack) with real `items` that thin out; steps `rummage` (hand to each thing, crouch / reach, side steps, into the pack / a bag / onto a table, `pace: rush` + `toss` / `spill`), `unpack`, `count_items`; foley automatic → `guide/scavenge.md`
  - **Time-lapse (no motion level, opt-in, 2026-11-28)** `stage.timelapse { days, plates: { day, night }, sun, tally }` = days passing in one still shot (light variants cross-fade, sun patch, chalk tally each dawn) + actor `routine` / `night` (chores in fast motion, asleep at night); carry cuts around it → `guide/timelapse.md`
  - **Trap kit (no motion level, opt-in, 2026-11-29)** OBJ `trap` (wire / stakes / pit / lure) + step `set_trap`: the engine finds who crosses it on the final paths — the dead trip and get up, are held at the stakes, drop into the pit; a lure calls the aware dead; foley automatic → `guide/traps.md`
  - **52 saddle combat (2026-12-01)** fighting from a two-wheeler's seat or a horse's back: `ride_strike { target | targets | crowd }` (the engine finds the contact as the mount passes; a `strike` on a rider is converted), long guns / crossbow / bow (`ride_shoot`, also `{ crowd }`), the weapon carry, the level shapes blows — never a standing pose on a bike; gate `saddle-check.mjs` → `guide/saddle-combat.md`
  - **Unpop — nobody pops (no motion level, opt-in, 2026-12-01, E040: 483 POPIN)** never `hidden` + `show` / `hide` inside the picture: actor `enter: { from: "crowd" }` / `exit: { into: "crowd" }` (engine hand-off with a crowd member), else a doorway, a cut-out or off-frame; `pop-check` POPIN / VANISH + fight-read SLOW are required gates in PLAN / REVIEW / FIGHT briefs; fixer `pipeline/h2/unpop.mjs <ep> --parts N [--write]` (+ `unslow` / `unjig`) → `guide/everyday-acting.md` "Entrances and exits"
  - **Legible writing: loupe (no motion level, opt-in, 2026-11-30, E037 41:19)** never push the camera past ≈ ×2.5 to read writing — OBJ `loupe { from, x, y, w, h | r, at, until, content: page | logbook | label | object }` = a screen-space zoom bubble that pops out of the small thing, crisp text; a fused take no longer stacks replacing `logbook_open` / `paper` / `writing`; `text-fit` proposes it (SMALL / PUSH, info) → `guide/writing-text.md` "Loupe"
  - **Pre-render H2 QA gate & pinned HyperFrames (2026-11-30 P0)** `h2-merge` runs all 22 read-only QA gates concurrently (≤ 4 workers, auto-throttles to 2 under `< 4 GB` free RAM or active GPU lock; mutating passes stay sequential; clears old JSON before run + records `CRASH`); `render`/`chunks`/`patch` enforce `pipeline/h2/h2-gate.mjs` opt-in via `cast.json` `gate: 1` (written by `h2-init`, or `--gate`; blocks stale/`--no-gates`/`CRASH`, `SLOW`+`POPIN`/`VANISH`+`build:STACK`/`CLIP` (stacked SFX, stem > 0 dBFS; merge auto cues idempotent via `h2/auto-sfx.mjs`, old episodes `h2/auto-sfx-repair.mjs`) = `BLOCK` with no `*` waivers, waivers hash stage+plate/fg, cast/engine changes = stale → re-merge); `HF_RENDER`/`HF_SNAP` pinned in `pipeline/lib/common.mjs`; `weapon-check` runs in `h2-bundle` → `docs/render-patch-cache.md`
  - **P1 operational hardening (2026-11-30)** `stills.mjs` cleans real `h2/preview/stills_*` safely (junction/symlink-immune); `visual-smoke` & remote `bench.ps1`/`check-font.mjs` enforce `H2Hand` (`Segoe Print`) via `document.fonts.check`; `qc-mp4.mjs` (`run.mjs qc`, non-blocking post-render) runs read-only MP4 QC (`black`/`freeze`/`silence`/`ebur128` TP, excluding cold-open/still/breath/ending); `visual-smoke` covers m32–51/opt-in kits (`m32_51.json`, 14 checks, GPU-lock guard); 5 new animal foley species (`cat`/`goat`/`pig`/`chicken`/`wolf`, 10 additive groups, `FOLEY_V` kept at 17 with non-wiping `kit_groups`); opt-in `--ffmpeg-audio` direct audio mix in `render-chunks.mjs` (`lib/ffmpeg-audio.mjs`, HyperFrames remains default, null-tested on E039+E040) → `docs/render-patch-cache.md`
  - **P2 merge idempotency & patch cache sync (2026-11-30)** `h2/merge-idempotency.mjs` (`run.mjs h2-idempotency` + auto-run on `--fixture` inside `run.mjs h2-smoke`) verifies full & partial `merge.mjs --no-gates` double-run produces 0 diffs across entire `shots.json` (fixed `music_cues` drop filter, `fuse-takes` pre-`stripCarry`, and `actors?.length` injury/combat-arc guard); `render-patch.mjs` now shares `lib/trim-comp.mjs` and auto re-seeds existing `.chunks/<kind>/` after normal and `--shift-at` patches (`--no-reseed` to skip; never after `--ignore-global` / `--audio-only`, whose unpatched frames show the old build) → `docs/render-patch-cache.md`
- **Dual-agent sync (`Claude Code <-> Antigravity`) after every engine pass / rule edit:** write detailed new-pass specs in `docs/h2-engine-passes.md` + `pipeline/h2/guide/*.md` (re-run `engine-index.mjs`), and add only a **1-line summary** in `CLAUDE.md` (so always-on rules stay under Antigravity's 18k-token threshold / 20k cap). Never edit `.agents/rules/` or `.agents/skills/` by hand — hooks sync automatically; run `node pipeline/sync-agent-rules.mjs --check` to verify rules, feedback, skills mirror, and token budget stay green.
**Auto foley + direction gate** (owner 2026-11-22): footfalls, body falls, blows + swings, rounds and door open / shut are heard from the
engine's own events at the exact frame (`node pipeline/h2/foley.mjs <ep>` → `h2/foley.json`, run by h2-merge + build; kit `pipeline/foley-kit.mjs`
→ `channel/audio/foley_kit.json`; surface per plate `plates_meta.surface` / `indoor`; cast.json `foley: 1`, written by h2-init — older episodes only
on the owner's word) — planners never cue steps / blows / falls / plain gunshots by hand: `guide/foley.md`. `node pipeline/h2/director-check.mjs
<ep> --part N` clean (NOTICE / FEEL / SLOWMO / STILL / MOTES / TALK + the scene kits DARK / LOOT / DAYS / TRAP: the tools where the narration asks; `dirOk` + `dirWhy`): `guide/director.md`,
PLAN_BRIEF "Direction", REVIEW_BRIEF G.
Every engine pass: `regress.mjs compare` sets `e029_pre` (motion 1), `m2_e029` (2), `m3_check` … `m10_check` (3–10) stay all identical, and
`node pipeline/run.mjs h2-smoke` passes (real Chrome: the WebGL parallax, rim lights, no depth tint, no handheld and lazy mount that the Node regress cannot see; since 2026-11-23 it runs on the FROZEN fixture `pipeline/h2/fixtures/smoke/`, so a red smoke = the engine — `--live` / `--freeze` / `--engine <dir>` in `visual-smoke.mjs`). An intended change that a set shows: read every diff, then `regress.mjs rebase --set <set> --src <source>` (accepts only that source; a diff from someone else stays visible).
A new weapon / prop type that fights: `node pipeline/h2/weapon-check.mjs` (one list: rig `H2.WEAP_RE` + `pipeline/h2/weapon-kinds.mjs`). fight-tempo also flags STALL (3+ blows in a row on one dead one without the kill; 4+ at ORDINARY, whose GAP limit is + 0.6 s); allies' fire at the dead is not SITDUCK.

## When the user says "dựng video E###" / "build E###" — start with `docs/episode-start.md`

Read `docs/episode-start.md` before fetching/ingesting a script, writing `voice/direction.json`, running the voice, or filling
sounds (`audio-lib.mjs fill` / `takes`): Drive fetch + ingest exits, voice direction rules (Chatterbox, Whisper QC), sound kit. Then
follow the H2 runbook above. The script rules every planner needs stay here:
- Drive is read-only; only the locked `<ID>_script_final.md` (never a draft Google Doc); the local `source/` copy is the input.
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
- **Shorts** ("tạo short E###"; ONLY for an episode the owner names, every Short ≤ 180 s, covers) → `docs/shorts.md`.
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
pipeline/                the scripts (Node ESM + Python helpers); SHOT_GUIDE.md · h2/ (H2 tools + H2_SHOT_GUIDE.md core, guide/ modules, ENGINE_INDEX.md)
episodes/E###_job_world/ source/ (locked script copy + meta) · episode.json · voice/ ·
                         timeline.json · cast.json · shots.json · cast/ · images/ · video/ (HyperFrames) · renders/
                         H2 adds h2/ (cast.json, plates/, plates_meta.json, fg/, parts/, inserts/, filenotes.json, sheets/)
docs/                    procedures moved out of CLAUDE.md (episode start: ingest/voice/sound, h2-engine-passes, engine-architecture, patch/cache, YouTube notes, thumbnails, Shorts, dashboard, upload/site; archived: H1 runbook, H3 trailer, legacy two-video)
ref & docs/              reference video, image API docs, .secrets (API key — never print or copy it)
```

## Rules

- Drive is read-only. The local copy in `episodes/<ep>/source/` is the production input; later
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
  Life goes on → its open question → ~1 s breath without voice (ambience/SFX/music keep playing, `voice.mystery_hold_s`) → Scorecard → "The <job> file closed." → the animated case-file card: old stained file on a dark desk under a weak lamp (art per WORLD in `channel/style/ending/<W##>/`, shared by every episode of that world and different between worlds; made once per world by `node pipeline/ending-assets.mjs --world W##` — the first episode of a new world must create it, after checking/adjusting that world's art direction in KITS), portrait + 3 polaroids from the episode, typed notes, cover flips shut with a dust puff, a worn red rubber stamp slams down (blur → sharp, ink specks, shake), the lamp flickers. Camera grammar in SHOT_GUIDE §4 (owner 2026-10-17: calm by default — ≈40 % still, ≈45 % slow drift, ≤15 % accents on the hits; never the same picture twice in a row).
- The episode code (E###) is an internal production id: never put it on screen (cards, scorecard, file card, shorts); use the job / world / channel name.
- `pipeline/fixtures/E000_script_final.md` builds a pipeline test episode (`E000_barista_zombie`, not a real episode; its
  folder was deleted 2026-10-18 — re-ingest the fixture when a test is needed).
