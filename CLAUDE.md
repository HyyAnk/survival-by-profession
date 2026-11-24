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
   validates + previews its shots: `node pipeline/h2/validate.mjs <dir> --file h2/parts/pNN.json`,
   `node pipeline/h2/preview.mjs <dir> --file … --tag pNN`). **Planner brief = `pipeline/h2/PLAN_BRIEF.md` (standard) + the episode's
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
- **Continuous fights, one agent per fight, local script trim (owner 2026-11-13):** every `[FIGHT]` scene and mass kill gets its own dedicated choreography agent (`h2/parts/_fight_<ID>.json`, `h2/fights/<ID>_gen.mjs`, `<ID>.handoff.md`); never pace a fight slow-motion line-by-line to narration — trim/merge verbose fight lines in local `source/script_final.md` (`% CUT`, Drive stays read-only) and re-voice affected lines so blows play relentless in real time (`run >= 220 px/s`, `walk >= 120 px/s`, `0` cut diffs).
- **Melee martial-arts mix & friendly fire (owner 2026-11-20/22):** melee fights mix free hand and feet (shoves, kicks, elbows, knees) with the weapon, and unarmed or close-in gun windows use martial arts / CQB (butt stroke, muzzle shove, point-blank shot, fire on the move); unarmed protected allies actively evade or fight back, never freeze; when allies fire near the hero, the hero visibly ducks/dives out of the line of fire; never mask a bite/kill behind an extra crossing the lens (cut right before contact; perspective screens use `quad4`); never stroll or stand in the open beside live dead (`threat-check.mjs` clean).
Every fight part: `node pipeline/h2/reach-check.mjs <ep dir> --file h2/parts/pNN.json` (owner 2026-10-31: no blow may land from out of
reach; attacker and target on the same ground line).

H2 standards (owner 2026-10-17): occlusion only through plate cut-outs; phones/monitors/boards/notes always
legible (`phone_ui` chat, `screen`, `paper`, inserts) — never an empty box; written BEFORE the voice ends and never cropped by the
frame (owner 2026-11-24: motion 44 times / fits them, gate `pipeline/h2/text-fit.mjs`, run by h2-merge); no FILE NOTE, no full-frame
page over a shot; SURVIVAL RULE card = big illustration + rule; no picture < 1 s (FLASH CUT); calm camera (SHOT_GUIDE §4). Open ideas and plate corrections: `pipeline/h2/H2_BACKLOG.md`.
Natural motion (engine passes 2026-11-06/07): `h2/cast.json → motion: 15` (written by `h2-init` since 2026-11-19; 2 = bone-length blends, overlap,
anticipation, idle life, talk gestures; 3 adds feet stepping, turns, walk ramps, auto gaze, takes/blinks, zombie life, hair/coat/scarf/backpack swing;
4 adds front/back depth walks, pose→walk ease, look-back, flinch at bangs, mood/load walks; 5 adds feet on stairs/slopes, mouth shapes,
snappy-move smears and the motion-4 refinements; 6 adds feet on the treads (`steps`), mouth shapes read from the voice (env.json `m`),
foot / jump smears, flinch that dies out with distance; 7 = the ground-fight kit's automatic parts: a blow at a low target placed by its head,
long guns lean into aim_ground at a body on the floor, rounds aim at a knocked-down body, a one-hand gun's arm stays up between rounds; 8 = fight
variety, above; 9 = body blows vary too — a written shove at a dead one becomes shield bash / shoulder ram / push kick, `guide/fight-variety.md`; 10 = combat levels, above, `guide/fight-levels.md`; 11 = the E033 pass-2F fixes by default: blows on a stair step along its line and
aim by the head / chest from there, a left-hand pistol aims its own forearm, kills end in rest shapes and lie ON stair treads, tumbles roll down the flight —
`guide/fight-matrix.md` "On a stair", `guide/close-quarters.md` "Hand-0 pistol aim", `guide/ground-fights.md` "Rest shapes"; 12 = the meat cleaver in the fight matrix (bar family, len 18; short bar tools skip `swing_low`) — `guide/fight-matrix.md` "Motion 12: the cleaver" (H2-E035); 13 = the H2-E036 pass (level-deck `size_x`, flat `fall_off`, seat fire, rounds at climbers / runners, soft fuel char, shutter `insidePlate`) — "Motion 13" in fights-combat / ground-fights / vehicles / set-pieces / cast-items; 14 = the H2-E036 melee pass (owner 2026-11-18: 7 halligan / long-bar blows hal_hook / overhead / rise / return / spike_down / pick_up / haft, written kicks = knockdowns finished by an auto head blow, kicks with the bar cocked, kick set-ups and space-maker back / push kicks at ELITE / SKILLED — guide/fight-variety.md "Motion 14", regress set m14_check; per shot `stage.motion: 14`); 15 = the H2-E037 pass C (blows / rounds at a body after `fall_off` / `tumble` read where it lies, cycles on a seated / kneeling body keep its legs, a slipped-off item's prop takes its colour, recorder top face — "Motion 15" in ground-fights / everyday-acting / cast-items, regress set m15_check; per shot `stage.motion: 15`; new at any level: poses `shush` / `hand_over_mouth` / `hands_over_eyes` + `armFront`, step `wear`, actor `body_add` / `body_hide` / `body_off`, hinge `interior`); each is also a per-shot field for
an older level) — `guide/everyday-acting.md`. Each episode keeps its level (none = 1); never change it after a render (patches would mismatch).
Engine passes 2026-11-20 (h2-init writes `motion: 29`): **19 = laser cut** (a `laser_blade` kill cuts the dead apart — waist / diag / neck /
chest hole / arm off, bloodless, white-hot edge that cools in ≈ 0.45 s, no dust puff, no hit-stop; `strike.lcut`; `guide/fights-combat.md`
"Laser cut (motion 19)", regress `m19_check`) · **20 = carry** (steps `lift` / `set_down` / `support`, poses `cradled` …; never pop a body
onto a shoulder with `on` alone — `guide/everyday-acting.md` "Carry, lift, set down, support", `m20_check`) · **21 = loadout** (body
`loadout` slots back / back2 / chest / shoulder / hip / thigh / belt …, carry holds, steps `stow` / `draw` / `swap` / `sling_front` /
`pick_up` / `drop` / `toss`; `guide/cast-items.md` "Loadout, slings, swaps (motion 21)", `m21_check`).
**23 = tired / winded** (owner 2026-11-20: "one bend-over-and-pant for every case"): ~18 rest poses at any level (`brace_wall`, `brace_low`,
`lean_tool`, `head_back`, `hips_bent`, `kneel_spent`, `all_fours`, `retch`, `clutch_arm/side/knee`, `lie_gasp`, `slide_wall_mid` …), the
BREATH layer on any pose (`breath: light | hard | spent`, `calm`, `fog`), step `tired` (auto rest by place / wound / tool / combat level),
step `slide_down` — draw the rest the line says, never hands_on_knees by default; gate `node pipeline/h2/tired-check.mjs <ep dir> --part N`
clean (REPEAT / TOP / CLAUSE / FOG) — `guide/everyday-acting.md` "Tired, winded, hurt (motion 23)", `m23_check`.
**24 = 3-D vehicles** (owner 2026-11-21, h2-init writes 24: "vehicles turn like a flat card"): combine, tractor, cattle_trailer, car, saloon, police_car,
pickup, van, box_truck, lorry drawn as real 3-D volumes in the plate's perspective — any heading / held 3/4 view, heading follows the path (new `path`
curves, `steer: false`, `reverse`), steering wheels, body roll / pitch, riders inside behind the glass, a true tractrix tow, the combine's header edge
in 3-D for `harvest` / `swath`; other kinds keep their drawing; `mesh: true | false` per vehicle — `guide/vehicles.md` "Motion 24: 3-D vehicles", `m24_check`.
**25 = depth gait in 3-D** (owner 2026-11-21: "runs toward / away from the camera splay the arms and legs"): front / back walks and runs (actors +
crowds) solved in 3-D — knees / elbows bend toward the camera, a run pumps bent arms close to the body, a reversal along the depth brakes and
turns back → side → front with both moves easing at the turn — nothing to write; carry rules on by default (a crate in both arms, a
heavy load walk) and OBJECT `pair_carry` (two bearers, crate / chest / log / beam / plank / door / ladder / stretcher drawn in 3-D between
their hands, b follows a, walks in to a `spot`, `lift` / `put`, swaps the lead on a walk back, stretcher rider), a person carried (motion 20) toward / away from the camera — `guide/everyday-acting.md` "Motion 25" + "carrying heavy / big things", `m25_check`.
**26 = melee methods** (owner 2026-11-21: "are long / short weapon fights varied enough?"): new contact silhouettes in the variety engine (bar
overhead2 / whip / upper / lunge, knife icepick / under / backslash), guard stepping between blows, steps `fend` (shove off with the weapon),
`pin` (long weapon drives it to a wall, ally kills), `trip` (+ floor finish), `takedown` (stealth from behind), `clinch` (collar + chin stab),
strike `stuck` (weapon sticks, foot on the body, yank) — `guide/fight-variety.md` "Motion 26", `m26_check`.
**27 = two-wheelers** (owner 2026-11-21: "do all of it"): vehicle kinds `motorbike` / `police_bike` / `dirt_bike` / `scooter` / `bicycle` in 3-D
(lean into turns, side stand, `wheelie` / `stoppie`, `skid`, `crash` with the rider thrown, crowd crush), riders on pegs / pedals that tilt with
the machine, steps `mount` / `dismount` / `ride_kick` / `rpose` — `guide/vehicles.md` "Motion 27: two-wheelers", `m27_check`.
**28 = camera depth, head turns, feelings** (owner 2026-11-21: "make the videos more gripping", h2-init writes 28): plate PARALLAX — run
`node pipeline/h2/plate-depth.mjs <ep dir>` once the plates are measured (depth map per plate, CPU), then every moving camera over a plate
with only free objects redraws it by depth (WebGL; near things sweep past, far ones lag; `stage.parallax`) · SLOW MOTION `stage.slowmo`
(any level; stage-clock warp, look, h2-merge re-times SFX + whoosh) · head looks back TURN instead of flipping · `feel` fear / grief / relief /
tense / anger / shock on top of any pose — `guide/camera-depth.md`, `guide/everyday-acting.md` "Motion 28", `m28_check`.
**29 = light, air, suspense, two people** (owner 2026-11-21, h2-init writes 29): every figure near a light (glow, bonfire, muzzle flash,
explosion, burning body, torch, `stage.lights`) gets a rim + lit head + shadow away from it · `motes` dust / ash / paper / moths / pollen /
leaves (auto dust in warm lamps) · step `notice` (turn + startle + sting), `under_door` (no focus pull: removed 2026-11-22) · steps `embrace` /
`help_up` / `shoulder` / `tend` (bandage) — `guide/camera-depth.md`, `guide/everyday-acting.md` "Motion 29", `m29_check`.
**30 = H2-E018 v12 fixes** (3-D army_truck, `legs`, lightning, fuel_sheet, drag_under). **31 = cinema audio — owner TRIAL
2026-11-22 ("tôi muốn thử nghiệm hiệu quả mới", h2-init writes 31)**: J-cut / L-cut ambience across scene cuts (`pipeline/build.mjs`). **The depth
tint of the same trial (`stage.atmos`: far figures faded toward the plate's air colour) is REMOVED (owner 2026-11-23: "bỏ tính năng làm mờ
xa/gần")**: no figure, crowd member or object is tinted / faded / blurred by distance at any motion level (old episodes too); a written
`stage.atmos` / `atmos: false` is ignored — never plan it. Code: `src/stage/98_motion_31_export.js` (now only the `H2Stage` export). **The handheld camera drift + roll of the same trial is REMOVED (owner
2026-11-23: shaking / tilting the camera in fights "không hợp lý, bỏ")**: no shot drifts or tilts on its own, a written `cam.handheld` is ignored
— never plan it; a still camera on fights stays the rule.
**32 = the fire extinguisher** (owner 2026-11-22: "how to spray, how to hold it as a weapon — make it believable", h2-init writes 32): one hand on
the carry handle always; spray = pin, the nozzle / CO2 horn in the free hand on a hose, the jet from the nozzle bursting on the first body
(`ext_blast` `target` / `empty` / `kind`); weapon = both hands, the BASE hits (ext_ram / ext_smash / ext_hook / ext_upper / ext_ram_low /
ext_drop, matrix family `ext` for `pose: "auto"`); old `point` / bar-blow plans convert by themselves; foley hit-ext / spray-ext / pin-ext —
`guide/extinguisher.md`.
**33 = fight accuracy** (owner 2026-11-22, h2-init writes 33): a weapon blow written BY NAME at a standing dead one is aimed and placed like
`pose: "auto"` (its point ≈ 9 into the head / chest, step in / back ≤ 24, knees fit the height; a height the knees cannot reach — a deck, a stair,
a thrust at a head — takes the same kind's blow that fits, else the nearest kind, else the matrix's answer); `<blow>~d8 / ~u6 / ~s2` names are valid
at any level; reach-check measures fend / pin / trip steps (fend along the haft); fight-gen spaces kind-written blows for the weapon's real length —
`guide/fight-matrix.md` "Motion 33", regress `m33_check`.
**34 = living gunmen** (owner 2026-11-22, h2-init writes 34): guards / raiders who shoot back — their rounds at the hero MISS on purpose (past the head,
at the feet, into his cover), the one shot at ducks / runs / rolls to cover, firing from cover pops up; a gunman shot is `down` / `wound` / `disarm`, or
surrenders; gunfire `miss` / `wound` / `disarm`, fight-gen `gunmen` + beats enemy_fire / take_cover / fire_at / reload / surrender — `guide/gunmen.md`, regress `m34_check`.
**35 = hand to hand** (owner 2026-11-22, h2-init writes 35): people vs people — strike `defend: block | parry | slip | duck`, exchanges placed in TIME
order across both fighters, `ko: true` (knocked out, eyes closed, never killed by bare hands); empty hands vs the dead — kicks / shoves knock down,
step `slam { target, into }` drives the head into a wall (the kill; slumps against it); fight-gen `opponents` + beats attack / slam — `guide/hand-to-hand.md`, regress `m35_check`.
**36 = extinguisher fixes + blows at the dead** (owner 2026-11-22, h2-init writes 36): spraying while walking keeps the nozzle in hand (also from the starting
pose), whoever stands in the jet takes the burst even with a `target`, `{ legs: "kneel", arms: "ext_*" }` = one composite pose (hands down with the body,
nozzle / club kept), the bottle in hand 0 moves to hand 1; a body killed earlier in the shot and struck again LIES where it fell (auto = floor blow,
no push, no second fall) — `guide/extinguisher.md` "Motion 36", regress `m36_check`. E018 rendered at 32: these reach it only if the owner raises it.
**37 = backlog visual fixes** (2026-11-23, h2-init writes 37): a body down / tumbling on a slope lies along it whichever way it faces (≤ 24°, about
the hip), one-hand guns aim by the scale on their own ground in every episode, pitchfork tine tips at the matrix point, `phone_ui` notice above the
input bar over a thread; new keys at any level: gunfire `tracerBack`, sliding `doors` `behind` / `glass` — `guide/close-quarters.md` "Motion 37", regress `m37_check`.
**Archery pass + 38** (owner 2026-11-23 "làm cả 3 gói", h2-init writes 38): the crossbow takes `shoot` (aimed like a long gun, a `bolt` from the muzzle that
sticks / kills) + step `span` (crank, latch, load); bow `shoot.quick` / `move` (on the move — automatic at motion 38 during a go) / `fire` (lit arrows set bodies
alight) / `view: "away" | "toward"` (from behind / at the lens); steps `pull_arrow` / `pick_arrow` (the count goes back up); auto foley for every release / flight /
landing / crank / pull; fight-tempo / fight-level / director-check read shoot + arrows as rounds; fight-gen beats `arrow` / `bolt` / `span` / `pull_arrow` —
`guide/archery.md` "Archery pass 2026-11-23", regress `m38_check` + `arch_old` (older archery byte-identical).
**Animals pass 1** (owner 2026-11-23 "làm gói 1 trước", no motion level): species `horse` (tack, mane, rear / buck / spook) + riding (`ride: "<horse>"`,
steps `mount` / `dismount`, the rider on the saddle every frame, aim poses from the saddle); dogs fight (`bite` lunge + hold + `topple`, never a kill;
`bark_at`, `knocked`); `who: "animal:<species>"` for an animal with no cast entry; auto foley for hooves / whinny / bark / growl / yelp; fight-gen
beats `dog_bite` / `dog_bark`; weak-spot pass: front / back views for every four-legged animal (actor `view`, automatic along the depth at **motion 39**; h2-init writes 40 since the riot pass) with riders `ride_horse_front` / `ride_horse_back`, `knocked { by }`, a small dog hanging off an arm (`bite_hang`), `lie_side` — `guide/animals-farm-site.md` "Animals pass 1", regress `m39_check`.
**Animals packages 2 + 3 = motion 41** (2026-11-23, h2-init writes 41): idle animals look at who is near (ears flick, tails swish / wag, alarm at the dead), a
slanting walk draws the three-quarter view, a view step turns through it, the gallop head-on / from behind (stampede too) rolls and works its haunches;
at any level: species `cat` / `goat` / `pig` / `wolf` / `feral_dog` / `chicken`, `view: "q_front" | "q_back"`, a person's `lead: "<dog>"` (heel, held at the
lead's end), `holding` + steps `hold_animal` / `put_animal` — `guide/animals-farm-site.md` "Animals packages 2 + 3", regress `m41_check`.
**Kit gaps + 42** (2026-11-23 debt pass 4, h2-init writes 42): at motion 42 `look: "thermal"` grades plate cut-outs exactly (no light patches), `cam.roll` turns the whole
`pov_arms` layer, `hill_sink` sinks the pile inside its own outline (`hold` polygons stay; `drag: true` = old), a low / dying flame (lying bodies, low sheets) is a small tongue,
far fire rows merge into a ragged band. Any level: van `door` / `doors[]` part `cab` / `side` / `rear`, vehicle `transport_heli` (rear `ramp`, seats on it), `prop: { type, pair: true }`
(a can in each hand), steps `glasses_off` / `glasses_on`, OBJ `bed_line` (a figure lying fitted to a painted bed + pillow / blanket), robot `was_cut` (pieces carried
across a cut) — guides vehicles / aircraft / cast-items / robots / set-pieces, regress `m42_check`.
**40 = riot kit + splitting axe** (owner 2026-11-23 "Bổ sung engine dùi cui, khiên chống bạo động và rìu bổ củi", h2-init writes 40; first user H2-E039):
props `riot_baton` (bar 24), `riot_shield { rim }` (clear, black edge band) / `lying`, `splitting_axe` (sledge 44: two-hand heavy blows, never a thrust);
at motion 40 the shield in hand 0 stays UP through every blow / walk (guard), a written shove = `shield_bash` reaching to the shield face, auto kills
alternate `shield_rim` (over the top edge); steps `shield_take` / `shield_pin` / `split_wood`, objects `chop_block` / `woodpile`, poses `baton_2h`
("two hands, the head") / `baton_poke` (through bars) at any level — `guide/riot-axe.md`, regress `m40_check`, fight-matrix rows riot_baton / riot_shield / split_axe.
**43 = water pass** (owner 2026-11-23 approved, h2-init writes 43): one water model shared by the old per-episode water items (wade / floodwater /
float_debris / plunge / boats / precip — extended, never copied). At any level: surface swimmers `swim` (crawl) / `swim_breast` / `tow` / `towed` /
`float_face` / `float_back` / `z_float` (the actor's y = the water line, cut there by itself + foam / strokes / wake), steps `climb_out` (onto a dock /
deck / boat side / ladder), `tow` (rescue), `surface` (the dead rising out of the water), ONE level over time `stage.water { level | depth, area, ramp }`
(+ per-object `level` / `depth` / `link`) read by wade / floodwater / float_debris, OBJ `puddle`, `stage.wet`, actor `dry` / `stage.dry`. At motion 43:
wading arms over the water, splash crowns at footfalls + drips in the rain / on a wet plate, the hose mist in its core colour, water foley (wade steps,
strokes, plunges, rising / climbing out, boats lapping; FOLEY_V 9) — `pipeline/h2/guide/water.md`, regress `m43_check`, fight-matrix rows `wade` /
`water_waist` / `water_chest`.
**45 = blasts, fire, smoke** (owner 2026-11-23 approved; renumbered from 44 — 44 = the E018 fight-read steps fix; h2-init writes 45): one explosion look — the fireball in the F17 flame style (one mass, one
outline, licking tongues), a shock ring + a dust ring rolling along the ground, debris that lands and lies, a scorch, a smoke column that lingers, sorted at
its ground line (also every sub-explosion and the door_blast core); the living near a blast THROWN (near) / KNOCKED onto the backside or a knee (mid) /
FLINCH shielding the face (far), by distance in figure heights, through the knock-down / rise kit (actor `blast: false | "flinch" | "knock"`, explosion
`blast`); a real explosion shakes the camera + a short flash (never a blow); people in `room_smoke` cover the mouth / crouch; blast / fire / smoke foley
(FOLEY_V 10). Any level: steps `light_molotov` / `throw_molotov` (the pool is a `fuel_sheet`, the dead in it `burn`, crowds get a burn wave) /
`throw_smoke`, objects `molotov`, `scorch`, `room_smoke` (a layer OVER the figures — never a depth fade), `smoke_grenade`, `stage.aftermath` (carry.mjs
carries each blast's scorch / debris / column into the next shots on the same plate) — `pipeline/h2/guide/blasts-smoke.md`, regress `m45_check`.
**46 = barricade pass** (owner 2026-11-23 approved, h2-init writes 46; 44 = the E018 fight-read fix, 45 = the parallel smoke / fire / explosion pass): one generic kit next to the
one-off `door_hands` / `barricade` / `door_rack` / `porthole` (unchanged). At any level: OBJ `gap_arms` (the dead's arms through ANY gap — `shape`
`slit` / `bars` / `boards` / `hole` / `car_window` / `under` / `over`; `faces`; `actors` behind drawn only inside the gap = stab / shoot a head through
it as a normal strike target; `grab` wrist / collar / pack + `by` ally; `hits` / step `hit_arm { obj, chop }` — a chop is a dry dust puff, the forearm
drops, never blood), OBJ `boards` (planks over a window / doorway in perspective, `by`: held up + hammered one by one at the board's height, `crack` /
`off`), OBJ `furniture` (desk, table, wardrobe, fridge, sofa, bookshelf, cabinet, chair, mattress in 3-D: `yaw`, `lay`, `tilt` (a chair under a
handle), `stack`, `moves[].by` pushed with push_walk, `topple`; pair_carry `load: "<kind>"`), OBJ `assault` (the door gives a finger's width per hit,
`pieces` skid / shake / crack, `brace` actors jolt, `breach` opens a gap with arms, `collapse`), brace / pull / chop poses (`*46`), auto foley
(nails, bangs, cracks, topples, chops). At motion 46: an arm by a written blow jerks back, a gap actor killed leaves its arms limp, a brace pose by an
assault door jolts unnamed — `pipeline/h2/guide/barricades.md`, regress `m46_check`.
**47 = injury pass** (2026-11-24, h2-init writes 47): ONE injury state per character — cast.json `injury: [{ at: leg_l|leg_r|arm_l|arm_r|hand_l|hand_r|
side|shoulder(_l|_r)|head, sev: light|bad, from?, heal?, item?, treated? }]` (or a variant's; per shot actor `injury` / `stage.injury.<key>`; h2-merge
writes each shot's `stage.day`) → in every shot the engine draws the dressing on THAT limb (wrap / splint / tq / mitt / patch / ribs / head band / sling;
never hand-write bandage_leg / arm_sling for an injury), a bad leg limps on its own leg (the old limp favoured leg 0) with no kick / run, a bad arm
stays in its sling (one-hand blows, `aim1_long`), ribs clutch + breathe hard after exertion, a head winces; step `hurt { at, by: graze|cut|fall|blast|
crush|strain }` (jolt, clutch, knee, cry — no blood) and step `treat { how: tourniquet|splint|sling|bandage|stitch|pills|water, by? }` (self one-handed or
an ally's `tend`; the dressing appears when it ends); fight-gen / fight-level read a hurt hero as a handicap; foley FOLEY_V 11; gate
`node pipeline/h2/injury-check.mjs <ep> --part N` clean (SIDE / RUN / TWOHAND / HAND / KICK / POP / GONE / ITEM / LOW; h2-merge runs it) —
`pipeline/h2/guide/injuries.md`, regress `m47_check`. Index 0 = left / support side, 1 = right / the prop hand.
**Locks** (2026-11-24, no motion level, opt-in): any measured door / gate / shutter gets `lock { kind: padlock_hasp | chain_padlock | bolt |
deadbolt | door_chain | crossbar | zip_handles | keypad, state, side, with, len, at, size, strain, arms, painted }` (door object or
`doors[name].lock`) — hardware drawn on the painted door, the door held at the lock's limit (a `strain` = the dead pushing: it rattles, the
chain goes taut, `arms` through the gap; unlocked while pushed = it bursts), a lock painted on the plate covered by `painted.patch`; steps
`try_door`, `unlock` / `lock` (`fumble`, `drop`), `slide_bolt`, `chain_up`, `bar_door`, `keypad`, `pick_lock`, `cut_lock`, `shoot_lock`,
`pry`, `kick_in`, `shoulder_door`; lock foley from engine events; state carried to the next shot of the place (`stage.lock_carry`, carry.mjs);
gate `node pipeline/h2/lock-check.mjs <ep> --part N` clean (OPEN / STATE / KIND / THRU / GAP / STEP, run by h2-merge) —
`pipeline/h2/guide/locks.md`, regress `lk_check`.
**Restraints** (2026-11-24, no motion level): ONE persistent `bound` state per actor — the shot actor's `bound`, else `stage.bound.<key>`, else the
cast / variant's `bound` (`{ hands: front | back | none, by: rope | cuffs | zip | chain, ankles?, to?: { anchor: chair | post | pipe | bed | wall | vehicle |
<obj id> | "actor:<key>", point, base?, len (m), at: wrist | ankle | neck | waist, pole? }, gag?, blindfold?, hood? }`): wrists together front / behind in
every pose, nothing in the hands, shackled ankles shuffle (`rs_shackle`), a chain clips goes at its end (jolt + strain, taut line, clank), a chair
holds the seat. Steps `cuff` / `zip_tie` / `tie_hands { how: stand | seat | chair | post }` / `chain_to` / `lead_prisoner` / `free { by: key | knife |
bolt_cutter | pick | break }` / `struggle` (bound only) / `slip_out` / `step_through`; a chained or pole-held dead one lunges and snaps short; tied
hands fight with joined fists / kicks (front) or head / kicks / shoulder (back) — mapped by the engine and fight-gen; every chain / rope / lead is OBJ `chain_line` (reusable: 2+ points or threaded `via`, slack ↔ taut by `len` / keyframes, `padlock`, `shake`, `H2Stage.RST.chain`); foley from the engine
(FOLEY_V 12, kit `rs-*`); gate `node pipeline/h2/bound-check.mjs <ep> --part N` (PROP / CHAIN / FREE / SWITCH / BLOW / SPEED, run by h2-merge) —
`pipeline/h2/guide/restraints.md`, regress `rs_check`. Cartoon: a hood is a plain sack, never torture or degrading framing.
**Climbing / crossing** (2026-11-24, no motion level): every fence / wall / gate / barrier / sill / roof edge / crate / car / pipe / rope / ladder a
figure gets over or onto is MEASURED like a door — `plates_meta[plate].obstacles[name] = { kind, line (foot line), top (the painted top edge, line[0]
under top[0]), w?, see_through?, gaps?, holds? }` (`python pipeline/h2/obstacle_zoom.py <ep> <plate> box out.png --line … --top … --name … --write`;
engine-drawn fence / barrier / ladder / rope / site_cabin objects with an id are obstacles by themselves). Then ONE step: `cross { obstacle, at?, how?,
to?, boost?, pass?, grab? }` (auto vault / step / mantle / scramble / climb_over / pull_up by the height in the actor's figure units, its combat level and
its injury — ELITE vaults, ORDINARY scrambles, a bad leg never vaults, a bad arm needs a boost; hands ON the painted top, feet on the face, the body over,
the landing, a roll from high; a solid painted obstacle hides the body behind it by a plate cut-out, a see-through one draws its mesh / bars over it; a
long gun is slung for the climb with a loadout slot) and `climb { obstacle, dir: up|down, how?: mantle|pull_up|ladder|pipe|rope|holds|jump|hang_drop,
help?: "<ally on top>" }`; the dead `press` against it (fingers through mesh, arms through bars, drawn fences bulge, `collapse`), never climb.
Never walk a figure through a measured obstacle: gate `node pipeline/h2/cross-check.mjs <ep> --part N` clean (THROUGH / HANDS / INJURY / HIGH /
LONGGUN / DEAD / NOOB; h2-merge runs it); foley FOLEY_V 12 — `pipeline/h2/guide/climbing.md`, regress `climb_check`.
**48 = crowd push** (2026-11-24, h2-init writes 48): things knocked over by a crowd / the dead / a shove / a vehicle — 3-D kit `crowd_barrier` / `road_barrier` / `cone` / `bin` / `cart` / `street_sign` / `stall` / `shop_shelf` / `scaffold_tower` / `glass_pane` / `camp_tent` (pushable by default), a PAINTED thing cut out of the plate (OBJ `pushable { name }` from `plates_meta[plate].pushables` — front `quad` + `poly` + `twin` painted without it, or the keys inline), `pushable: true | {…}` on furniture / crush_rail / barrier / fence / shelf / tent / any object, climbing-pass obstacles with `pushable`. At any level: pressure by count + push direction (crowd members' paths, runners harder, actors, `press` keys, opposite sides cancel) → wobble → skid → tip → bounce → rest, `mass` light (kicked aside by one body) / medium / heavy (only rocks), spills (`spill` cans / bottles / papers / boxes / fruit / rubbish / tubes), glass cracks then bursts, carts roll, post signs swing, tents fold; crowd members HELD at a standing thing until it gives, then flood over it (some stumble / fall and get up); steps `press { obj }`, `shove_obj { obj, kick? }` (knocks the dead under it down — never a kill), `topple { obj, dir }`; keys `give_at`, `topple`, `down`, `pin`, `fall`; vehicles knock pushables by themselves; carry.mjs writes `stage.pushDown` into the next shots of the place. At motion 48: every plates_meta pushable is live unnamed and every solid obstacle holds crowds. Gate `node pipeline/h2/push-check.mjs <ep> --part N` clean (CROSS / STAND / HEAVY; h2-merge runs it); foley FOLEY_V 13 (`cp-*`) — `pipeline/h2/guide/crowd-push.md`, regress `cp48_check`.
**Stealth: hiding, cover, sneaking past the dead** (2026-11-24, no motion level, opt-in): a shot with a stealth step, an actor / crowd
`aware` or `stage.aware` / `stealth` / `noises` / `pov_mask` makes its dead AWARE (others draw exactly as before): they hear noises with a radius in
metres (footfalls by gait × the plate surface, `misstep`, a thrown thing landing, talk / `shout`, gunfire, doors, glass, blasts, lock / push events,
an actor's `noise { r }`, `stage.noises`) and see in a cone (blocked in 3-D by plate cut-outs / solid obstacles between them, darkness, smoke; a
crouched / prone / still / hidden figure is hard to see; a suspicion meter) → hear / investigate (stopping at the first counter) / sniff / search /
lose interest and wander back into their plan, or spot / snarl / charge (walking round counters: `aware.path: false` = stop at the first one),
idle heads glance back over the shoulder — simulated once at mount (actors get steps, crowd members a track); a hider still hidden at a cut is
carried into the next shot of the place (carry.mjs `stage.hide_carry`).
Hero steps: `hide: { spot: behind | under_table | under_bed | under_car | closet | locker | in_vehicle | among_bodies | tall_grass | water, at?, obj? }`
(an OBJECT — `hide: true` keeps "off stage"; closets / lockers get an engine `hide_box` with louvres, OBJ `tall_grass`), `play_dead`, `hold_breath`
(cheeks, heartbeat, hush), `sneak_to { to, via, gait (st_creep default), dash }` (freezes while a head is turned this way, dashes when all look
away), `misstep`, `distract { throw: stone | bottle | can, to }`, `peek`; the dead: `near_miss { target }`, `sniff`, `search`; `aware { sight, cone,
hear, spot: false | t, return, … }`; `stage.pov_mask` (slats / keyhole / gap). Hide him BEFORE the dead come in (`behind` snaps him against the nearest cover).
Gate `node pipeline/h2/stealth-check.mjs <ep> --part N` clean (SEEN / SPOTTED / UNHEARD / NOSPOT / BODIES; h2-merge runs it); threat-check counts a
hidden / sneaking unspotted hero as in cover and flags OPEN (in the open beside aware dead, unseen by luck); foley FOLEY_V 15 (`sl-*`, hush windows
→ duck_fx.py) — `pipeline/h2/guide/stealth.md`, regress `st_check`, debug `pipeline/h2/stealth-debug.mjs`.
**49 = boats 3-D** (2026-11-24, h2-init writes 49): boats as 3-D volumes in the plate's perspective (the motion-24 camera), the hull CUT AT THE WATER in
3-D (a foam line where it meets it); existing kinds redrawn at motion 49 / `mesh: true` (`mesh: false`, a davit `hang`, a houseboat line keep the old
drawing); NEW kinds at any level: `canoe`, `kayak`, `speedboat`, `rib`, `jetski`, `sailboat` (wind heel, boom, `gybe`), `yacht`, `tug`, `barge` (`cargo`),
`patrol_boat`, `cargo_ship`, `container_ship` (a far silhouette or a hull wall). Heading from the track (`moves` / `path` / `circle`; against `face` =
astern), `sea: calm | chop | swell | storm`, planing + slams with spray, heel into turns, a perspective Kelvin V + prop wash on the water (clipped to
`plates_meta.water`), `drift`, `sink { how: stern | bow | settle | capsize }` (bubbles, debris), `fire` aboard, `anchor { drop, haul }`, `thud`, `horn`.
Riders sorted part by part (inside the gunwale, behind a wheelhouse), balance on a moving deck, seat types helm (wheel turns) / tiller / row (3-D oars) /
kayak + canoe paddling (`paddle: [[t0, t1]]`) / jetski; steps `board` / `ashore` (jumps), `pull_start`; boat `boarders` (the dead at the gunwale: hang,
`climb`, `aboard`, `off` = struck off, a strike sets it); the dead in the water run down by a moving hull (they go under, never gore); OBJ `mooring { boat,
cleat, to, cast_off, by, bollard }` (key `cleat`, never `at`), OBJ `buoy_throw { by, at, target, haul }`. Foley FOLEY_V 15 (kit `boat-*`); gate
`node pipeline/h2/boat-check.mjs <ep> --part N` clean (OFFBOARD / LAND / WAKE / MOOR; h2-merge runs it). No horizon roll at sea (owner 2026-11-24: "giữ yên" — the
camera stays still, never plan one). Weak-spot pass: deck scenes (`deck: true` + `deckAt`: the plate's ground is the deck), hull `ladders` + step `climb_aboard`,
crowds of the dead in the water run down, fire aboard lights figures, the wake cut off `plates_meta.grounds` (+ boat `waterArea`, gate NOMASK), actor
`sink.line` (placed by the water line) — `pipeline/h2/guide/boats.md` "Boats 3-D (motion 49)", regress `b49_check`.
**Weather** (2026-11-24, no motion level, opt-in): ONE `stage.weather { kind: clear | drizzle | rain | storm | snow | blizzard | hail |
sandstorm | fog, intensity?, wind: speed | { dir, speed, gust }, ramp: [[t, v, w?]], indoor? / window? / cover?, strikes?, debris?, settle?,
front?, sway? }` per scene drives everything: precipitation in perspective (far drops land on their foot line + splash rings, near ones over
the figures, the slant from the wind now), the plate's grade + ONE haze layer (the place fades, never a figure), wind on the cast (lean into a
headwind, gust stagger, forearm over the face in hail / sand / blizzard / storm, hair / coats streaming via motion 3, headwind walks slower),
the dead leaning, debris skipping across, pushables pressed over (crowd push), painted trees / grass in `sway` regions (plates_meta) bending,
lightning `strikes` (thunder after dist × 2.94 s, a flash that lights the figures, `hit` splits a tree / drops a branch / lights a fire), OBJ
`whirlwind` (knocks the living down, flings the dead, topples pushables), a sandstorm `front` wall, snow `settle` + footprints, step `blown`
(umbrella inside out, a map torn away); rain douses campfires, masks noise / shortens sight for stealth, wets the water pass, sets boats' `sea`.
Write it ONCE per scene: h2-merge (carry.mjs) carries the end state into the next shots (`weather_carry`, thunder still due → `thunder_carry`);
change it only by a `ramp`, a time skip or `change: "<reason>"`. A stormy state needs a stormy plate variant (h2-light / plates.json `base`).
Gate `node pipeline/h2/weather-check.mjs <ep> --part N` clean (JUMP / INDOOR / THUNDER / STILL / PLATE; SWAY notes; h2-merge runs it); foley
FOLEY_V 17 (`wx-*` beds / gusts / thunder / debris / flaps) — `pipeline/h2/guide/weather.md`, regress `wx_check`. No camera shake / roll for wind.
**Scenes inside a car** (owner 2026-11-23, no motion level): `car_cabin` (view `side` = the car cut away on a tracking shot, `front` =
through the windscreen, `rear` = from the back seat; the PLATE is the outside with no car in it), seats `driver` / `passenger` / `back` / `back2` /
`back3` (`ride` + `seat`; a posed rider stays seated), the drive `speed` / `steer` / `brake` / `bumps` / `crash` moves the riders; a car seen from
outside held in frame = `plate_scroll` + vehicle `cruise` — `pipeline/h2/guide/car-interior.md`, regress `cab37_check`.
**Small fires + cooking** (2026-11-24, no motion level, F17 flames + motion-29 light): OBJ `campfire` (`size` tiny / small / camp, `state`
laid → smoke → flame → blaze → embers → out over time, stones, teepee wood, glow pool, `signal` white column), `stove` (camp_gas / hob /
wood_stove), `candle`, `lantern` (+ actor `lamp` for a held one); steps `gather_wood` / `lay_fire` / `strike` (match burns down, lighter,
ferro sparks) / `light` (needs a flame: strike first or `from` a lit fire) / `blow` / `fan` / `add_wood` / `poke` / `douse` (water / dirt /
stomp / blanket) / `blow_out` / `stir` / `take_pot` / `put_pot` / `pour_hot`; `pot` / `kettle` / `pan` / `can` sit on a fire with `on_fire`
(NEVER `on` / `at`: the engine's time windows) and heat → simmer → boil (steam, lid rattle, spout jet, sizzle); `roast_stick`; `burn_item`
(paper / letter / photo / map / rag / book / cloth, `lit`, held + `drop` into a fire); a `rag_torch` lit at the rag. Carried across cuts of
one place by carry.mjs (dies down over a time skip); gate `node pipeline/h2/fire-check.mjs <ep> --part N` clean (LIGHT_NOSRC / LIT_NOSTEP /
STEAM_OFF / STEAM_COLD / HOT_HANDLE / STATE; h2-merge runs it); auto foley FOLEY_V 11 — `pipeline/h2/guide/small-fires.md`, regress `sf_check`.
**Auto foley + direction gate** (owner 2026-11-22): footfalls, body falls, blows + swings, rounds and door open / shut are heard from the
engine's own events at the exact frame (`node pipeline/h2/foley.mjs <ep>` → `h2/foley.json`, run by h2-merge + build; kit `pipeline/foley-kit.mjs`
→ `channel/audio/foley_kit.json`; surface per plate `plates_meta.surface` / `indoor`; cast.json `foley: 1`, written by h2-init — older episodes only
on the owner's word) — planners never cue steps / blows / falls / plain gunshots by hand: `guide/foley.md`. `node pipeline/h2/director-check.mjs
<ep> --part N` clean (NOTICE / FEEL / SLOWMO / STILL / MOTES: the motion-28/29 tools where the narration asks; `dirOk` + `dirWhy`): `guide/director.md`,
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
docs/                    procedures moved out of CLAUDE.md (episode start: ingest/voice/sound, patch/cache, YouTube notes, thumbnails, Shorts, dashboard, upload/site; archived: H1 runbook, H3 trailer, legacy two-video)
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
