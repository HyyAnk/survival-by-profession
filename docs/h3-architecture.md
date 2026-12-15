# H3 3D Production Engine Architecture

**Fresh demos** — [compile, build and render one scene from its recording](h3-demo.md).

**Film look (2026-12-12)** — [production defaults, controls, continuity and verification](h3-film-upgrade.md).
Stages with a standard production lighting preset use Film on rebuild. Explicit `look.mode` wins.

H3 is a **pure-JSON, 3D real-time WebGL + HyperFrames** production pipeline completely isolated from H2 (`channel/h2/`, `pipeline/h2/`, `pipeline/build.mjs`, `pipeline/run.mjs` remain untouched).

## Strict Isolation & Layout

```
channel/h3/
  vendor/           Local self-contained Three.js r183 + GSAP 3.13 (zero CDN)
  textures/common/  Shared 1024px AI hand-painted textures (walls, floors, wood, steel)
  engine/
    materials.js    Deterministic PRNG (mulberry32), texture loader, 4-step toon gradient, canvas decals
    renderer.js     MSAA HalfFloat render target + Sobel Normal/Depth outline composer (ZERO grain)
    colliders.js    Auto WorldColliders (surface/solid/door OBB) + capsule separation + limb clamping
    rig.js          Style v4.1 3D articulated stick figure (2-spine, ankles, holster, surface-offset IK)
    anim.js         Library of continuous kinematics, collapses, takedowns, blinks & zombie chomps
    prefabs.js      Data-driven 3D architectural prefabs (walls, desks, benches, hinged/cell doors)
    fx.js           Rain streaks, shedding droplets, muzzle flash, tracer, brass casings, smoke & puffs
    fx-core.js      FX particle pools (flame / smoke / dust / spark / ember / glint / water): GPU billboards, closed-form in the shader, bone anchors
    fx-scene.js     scene.fx (opt-in): fire, smoke, explosion + aftermath (flash, shake, debris, scorch), burning / charring bodies — docs/h3-fx-roadmap.md
    fx-water.js     F8 water vs fire: extinguisher (spray), hose / water_cannon jets, ceiling sprinklers, open-air rain, douse, pressurized steam, FIRE_UNDER_WATER gate
    fx-debris.js    Shared 3-D debris (rubble / brick / wood / glass): instanced, closed-form throw → bounce → slide → rest (lies flat)
    fx-break.js     scene.fx glass (free pane / skylight / prefab glass: cracks, shards, glints), door_blast (hinged_door leaf off), wall_break (jagged hole / floor breach)
    director.js     Generic JSON timeline evaluator, path sampler, shot muzzle baker, camera & IK pass
    cutaway.js      Cutaway camera: wild walls, lifted roof / storeys, lens presets (pure data — "Cutaway camera" below)
    camera-kit.js   Camera kit: set-ups by name (sizes, two-shot, over-the-shoulder, pan / track, push-in, arc) + calm / accent
    motion.js       Motion core 1: pose channels, the clip format, the generic sampler, blends, layer masks
    motion-ik.js    Motion core 2: skeleton dimensions, FK, two-bone leg / arm IK, body-on-ground
    motion-track.js Motion core 3: one actor's motion track — compile (root, gait phase, planted feet) + evaluate
    motion-props.js Props placed by the motion core (the long gun both hands hold)
    motion-vehicle.js Vehicles: old box cars on straight runs + (wave 6) City Kit models on turning paths — steering, roll, joints, seat / wheel points
    vehicle-geo.js  Wave 6: a City Kit vehicle's geometry (anchors, joints, wheel rim, side doors) from its code model, for the motion core
    vehicle-glass.js Wave 6e: side windows, windscreen, bonnet, and grab poles measured from City Kit vehicle meshes
    vehicle-cam.js  In-Vehicle & Vehicle-Tracking Camera Rig: cabin (`windscreen`, `backseat`, `dash`, `cockpit`) & tracking (`chase`, `wheel`, `orbit`) mounts derived from `vehicleGeo`
    motion-board.js Wave 6b/6c: getting in / out through a car door, up a high cab, over a pickup's tailgate, astride a two-wheeler (+ its feet at stops, thrown in a crash); motion-bike.js (6c-2) the two-wheeler stunts; bike-decor.js the ramps, tyre / scrape marks, dust and sparks — `motion.board` / `motion.alight` expanded into clip, rides, reaches, door / tailgate / stand keys
    motion-board-water.js Watercraft: quay/pier boarding & alighting (boat_step_in/out, 1.8 m quay boat_climb_in/out, big_boat boat_board_deck), hull dip/roll keys
    watercraft-fx.js Watercraft FX: seekable Kelvin bow V-wake, stern prop wash, catenary mooring lines to bollards, bow/prop/oar spray descriptors -> fx-scene.js `pools.water`
    clips/          The clip library: gait.js (foot-space gaits baked to keys), human.js, zombie.js, watercraft.js, index.js
    index.js        High-level mountH3Scene() entrypoint
    city.js         City loader (W7): a city layout → ground + City Kit models per tile at 3 LODs, massing, colliders, anchors, fog (docs/world-loader.md)
    crowd-sim.js    Crowd simulator (opt-in scene.crowds): deterministic 10 Hz bake (velocity + KIN limits, steering, spline read), door push/break, fireAreas flee/burn
    crowd.js        Crowd renderer: LOD0 pooled rig3 near camera + the real rig3 figure INSTANCED to midDist (crowd-instanced.js) + LOD1 capsules beyond, per-instance charring shader
    items.js        Item loader (W7): City Kit v2 items → makeItem / holdItem (grip into the fist) / itemLight (docs/world-loader.md)
    sky.js          Sky & weather (opt-in world.sky): hour → sun / moon / sky light, painted dome, rain / snow / splashes, wet / snowy ground, lit windows ("Sky & weather" below)

pipeline/h3/
  validate.mjs      Checks world/cast/scene JSON schemas, prefab types, camera continuity & audio stems (+ the camera gate)
  cam-gate.mjs      Camera gate: a subject hidden behind a wall, the camera inside a wall, bad cut specs (plain node)
  build.mjs         Copies H3 assets + JSON -> <ep>/video/, generates index.html & runs hyperframes check
  episode.mjs       Multi-place episode: several place stages in ONE composition (h3_episode.json) — see "Multi-place episodes"
  snapshot.mjs      Renders PNG verification frames via hyperframes@0.8.156 (--browser-gpu)
  render.mjs        Acquires GPU lock, runs segmented render (hyperframes@0.9.28) + -14 LUFS loudnorm (one composition alone)
  render-blocks.mjs Block render cache + patch of a whole episode (run.mjs render / patch) — docs/render-patch-cache.md "H3"
  production-plan.mjs    Verify reusable blocks, explain misses, retain current and previous cache entries
  production-cache.mjs   SHA-256 receipts, ordered delivery identity and verified MP4 replacement
  production-audio.mjs   PCM reuse per episode file and one master across the timeline
  production-run.mjs     Single writer per episode, batch limit, progress and disk estimate
  blocks.mjs        Its model: blocks per place, the content hash of each, the block composition (clock shifted to the block)
  motion-check.mjs  Measures a motion-core stage in plain node: planted-foot drift, ground slide, floor, pops
  motion-fx.mjs     Writes the FX demo stage episodes/_h3_fx_test/ (fire, explosion among the dead, burning bodies)
  motion-crowd.mjs  Writes & checks the Crowd Engine demo stage episodes/_h3_crowd_test/ (60 zombies: door burst + fuel_sheet mass burn)
  motion-break.mjs  Writes the breakables demo stage episodes/_h3_break_test/ (window, door blast, wall breach)
  fx-check.mjs      FX gate (validate runs it): FX_SCHEMA, FX_POOL_OVERFLOW, FX_ANCHORS_FULL + the FX timeline
  sky-audio.mjs     Generates continuous ambient weather audio stem (sky_auto.wav) when world.sky is present
  fx-foley.mjs      Auto-foley generator (F9): reads fxScene.timeline() + trackEvents + doors/vehicles/shots -> foley_auto.wav (auto-attached by build.mjs / episode.mjs unless scene.audio.fx or scene.audio.foley is already set or scene.foley === false)
  audio-score.mjs   H3 Score & Spatial Ambience Engine: spatial room/exterior beds (`ambience_auto.wav`, shuffled multi-take crossfades) + beat/fight BGM (`bgm_auto.wav`), voice-ducked for -14 LUFS mastering
  fx-seek-check.mjs Seek gate: snapshots A, B, C, A — the two A frames must match (no state carried between frames)
  motion-gauntlet.mjs  Writes the motion test stage episodes/_h3_motion_test/ (shot targets read off the tracks)
  mocap-import.mjs  BVH motion capture -> clips (channel/h3/mocap/import.json -> engine/clips/mocap.js)

episodes/<H3-EP>/   ONLY data (world.json, cast.json, scene.json, audio/, optional textures/) — NO JS
```

## Key Guarantees

- **Zero Grain**: No post-process noise shader anywhere in `renderer.js`; crisp clean ink contours on hand-painted toon materials.
- **Zero Mesh Clipping**:
  1. Furniture/door prefabs (`booking_desk`, `holding_bench`, `cell_door`, `wall_box`) auto-register `WorldColliders`.
  2. `solveArmIK(..., surfaceOffset = 0.08)` offsets hand grips radially away from target radius so hands never burrow into chests.
  3. `enforceFigureColliders` clamps knees/ankles upward onto horizontal furniture (`surface`), enforces floor contact, and pushes bodies outside swinging door OBBs (`hinged`/`cell_door`) and solid obstacles.
  4. `separateActorCapsules` maintains minimum horizontal separation between nearby actors.
- **Zero Z-Fighting**: Mounted boards/glass/screens/papers keep `>= 6–25 mm` normal separation with zero overlapping box volumes; architectural walls and door frames use exact butt joints, enforced by `[COPLANAR_ZFIGHT]` in `pipeline/h3/validate.mjs`.
- **Fast Multi-Episode Workflow**: Reuse shared `channel/h3/textures/` and `PREFAB_BUILDERS`; new episodes only require authoring `world.json`, `cast.json`, and `scene.json` + audio stems, then running:

```powershell
node pipeline/h3/validate.mjs episodes/H3-TEST-E046_custody
node pipeline/h3/build.mjs episodes/H3-TEST-E046_custody
node pipeline/h3/snapshot.mjs episodes/H3-TEST-E046_custody --at "1.5,8.5,13.5,18.5,23.0,39.77,48.90,59.85,70.0"
node pipeline/h3/render.mjs episodes/H3-TEST-E046_custody
```

## One 16:9 video — no Shorts, no trailer (owner 2026-12-11)

Owner: "H3 sẽ không bao giờ làm video theo kiểu tách ra nhiều short hay trailer gì theo chiều dọc 9:16". An H3 story is ONE long
16:9 video and nothing vertical is cut from it: no Shorts (`run.mjs shorts`, `short-covers.mjs`, `shorts.mjs`), no trailer (the old
Muse trailer chain `pipeline/h3/trailer*.mjs` + `docs/h3-trailer.md` was deleted; it predates the 3-D H3 and was never used), no
text-free twin (`clean-twin.mjs` skips H3, `render.mjs --clean` STOPs), no Short upload (`youtube.mjs`). Every one of them STOPs on
an H3 episode (`lib/common.mjs` `isH3Episode` / `noVerticalForH3`); the dashboard shows no Shorts tile, tab or warning for H3, and
the H3 upload notes carry no Shorts section. A script's `parts[].short_title` is ignored (Drive README 2026-10-20 already says so).
The Shorts tools stay only for finished H2 episodes.

## Multi-place episodes (2026-12-10, `pipeline/h3/episode.mjs` — a single stage builds exactly as before)

A stage folder is ONE place (one `world.json`). A stretch of story that moves between places = an episode folder with
`h3_episode.json` listing the place stages in order; `episode.mjs` puts them in ONE HyperFrames composition: one build, one
render, one clock (no drift at the joins), one audio mix. First used on the E046 slice (`episodes/H3-SLICE-E046_p1`, 3 places).

```jsonc
// <episode>/h3_episode.json
{ "title": "…",
  "audio": { "narration": "narration.wav" },           // <episode>/audio/, played from 0 over the whole video
  "places": [
    { "id": "custody",   "dir": "../H3-SLICE-E046_sc1", "audio": ["fx"], "fadeIn": 0.55, "fadeOut": 0.35 },
    { "id": "gym_doors", "dir": "../H3-SLICE-E046_sc2", "audio": ["fx"], "fadeIn": 0.35, "fadeOut": 0.4 },
    { "id": "locker",    "dir": "places/locker" } ] }   // dir default: places/<id>
```

- `start` (default: right after the previous place; a gap = black + a warning, an overlap = error), `duration` (default the stage's
  `scene.duration`; may only shorten it), `audio` = the stage's `scene.audio` stems (+ `"sky"`) to keep (default all) — a stretch cut from
  one long narration keeps it at the episode level and each place keeps only its `fx`. `fadeIn` / `fadeOut` = through black at the
  place's edges (default 0.55 s in on the first place, 0.75 s out on the last, hard cuts between).
- Each place keeps its own local clock (0 = its first frame) and is still validated, snapshotted and tuned alone with
  `build.mjs`; `episode.mjs` runs every place's gate first. Situation bars come from each place's `scene.overlays`, shifted.
- Assets: engine, vendor, textures and the union of the places' GLB models are shared under `video/assets/`; each place's JSON (and
  its city layout) under `assets/places/<id>/`; per-place audio under `assets/audio/<id>/`. A texture name used by two places
  must be the same file.
- Every place has its own canvas + director, all mounted before the first frame (a seek must render synchronously); only the place
  under the clock is drawn. Chrome allows 16 WebGL contexts per page: at most 12 places per episode file — a longer run = one
  episode file per part, renders joined.
- `snapshot.mjs` / `render.mjs` take the episode folder like a stage folder (length from `video/hyperframes.json`).

```powershell
node pipeline/h3/episode.mjs episodes/H3-SLICE-E046_p1
node pipeline/h3/snapshot.mjs episodes/H3-SLICE-E046_p1 --at "98.2,98.6,163.85"
node pipeline/h3/render.mjs episodes/H3-SLICE-E046_p1
```

A whole episode renders through the **block render cache** (2026-12-11, `run.mjs render H3-E###`; after a fix `run.mjs patch
H3-E### --dry-run` → `patch`): a block per place (places start on whole frames), hashed on every built file its frames read,
only changed blocks re-rendered, joined frame-exact, one soundtrack at −14 LUFS. [Production Optimization](render-patch-cache.md#h3-production-optimization) records progress in `renders/production.json`. Content receipts allow interrupted captures to resume even before the first manifest exists. A checked ordered list of picture and audio digests determines whether the final is current. A new candidate must pass stream verification and complete its film scan before replacing the current MP4.

## Scene compiler (S3, 2026-12-10, `pipeline/h3/compile-scene.mjs` — a locked, voiced H3 script → stage folders)

**Occupational accessories (WP2).** [Wardrobe progression](h3-character-v3.md#wp2--diễn-tiến-trang-phục) reads timed appearances and actor-specific cues before stage selection. The compiler records episode decisions in `compile_report.json`. `castIdentity` resolves them through the existing wardrobe event path, with authored losses taking precedence. Part continuity consumes the stage's `compiled.wardrobeProgression` without changing episode data. Hand-built stages stay intact.

**Accessory QA (WP4).** [The gate](../pipeline/h3/compile/wardrobe-qa.mjs) checks the final cast and loose hats against `compiled.accessoryPlan`. S3 records `filmQA.accessories` and review findings in the stage report and gaps. Validation rechecks the input files and estimates release framing on the current camera. Multi-place builds compare losses and room history across full main-line takes before writing assets. Archived takes without the new plan retain their existing checks. See [codes and review guidance](h3-character-v3.md#wp4--kiểm-tra-phụ-kiện).

**Wardrobe study (WP5).** The [isolated runner](../pipeline/h3/pilot/wardrobe-demo.mjs) times local narration, compiles three scenes together and prepares two Parts. Only the copied takes receive the study camera. The [packaged checks](../pipeline/h3/pilot/wardrobe-proof.mjs) read the final composition and verify the four roles, seven release checkpoints, and kitchen return. The bridge verifies the [separate local evidence](../pipeline/h3/bridge/wardrobe-evidence.mjs) before reporting a wardrobe demo. No production episode or S5 input fields change.

**Hat motion (WP3).** [Staging](../pipeline/h3/compile/hat-motion.mjs) pairs a timed wardrobe loss with `scene.hatMotions` after hand and prop staging. [The director](../channel/h3/engine/hat-motion.js) samples the release pose once and evaluates hand placement, flight and ground contact in scene time. S3 and Part preparation share [room continuity](../pipeline/h3/compile/hat-continuity.mjs). A resting model carries its own appearance and transform without referencing a live actor. [Cue contract and limitations](h3-character-v3.md#wp3--tháo-và-rơi-mũ).

**Crowd wardrobe.** After camera repairs, S3 [checks simultaneous garment cuts](h3-zombie-wardrobe.md#phân-bổ-trong-đám-đông) at 30 fps. It writes stable actor costumes and sparse `wardrobeCuts` per simulated group. The asset planner and the renderer read the same cuts. Single-stage and Part validation recompute the visible groups from the final inputs, including edits after compilation.

**Wardrobe colour.** S3 `compile/wardrobe-colour.mjs` uses the hero garment and role to tone generated fabric in `cast.json` and sparse `crowds[].wardrobeDyes`. The simulation resolves these before rendering. Checked scene and Part builds use `wardrobe-review/` to project torsos on the staged camera and clock, sample the actual HyperFrames output and optionally adjust unlocked clothes once across the packaged take. The review writes `video/wardrobe-review.json`. Source stages remain intact. See [limits and exceptions](h3-zombie-wardrobe.md#phân-bổ-trong-đám-đông).

**Protagonist uniform.** Before the crowd palette is computed, `compile/hero-wardrobe.mjs` resolves an explicit uniform and substitutes an occupational base colour for solid yellow. The garment parser separates item colours from clothing. Rig D draws an optional `yellowStripe` independently of the base dye. Compiled stages with stale yellow tops on `you` fail validation with `HERO_WARDROBE`. See [named characters](h3-zombie-wardrobe.md#vai-có-tên).

**Production design (Đợt 16).** The [set planning workflow](h3-venue-script-fit.md) shares the Venue Fit requirement extractor and plan comparison across S5, ingest and S3. S3 checks only current stage inventories and lists missing or kept scenes separately. The output directory receives both `production-design.md` and `production-design.json`. The screening pilot reads the summary in `compile_report.json` when available. These reports never change stage geometry or grant approval.

**Venue construction (Đợt 17).** The [scripted film set pilot](h3-venue-sets.md#đợt-17--scripted-film-sets) binds the reviewed episode digest and site or proposal to a unit. S3 applies its layout before building the set and installs its geometry before actor placement, camera, vehicle clearance and QA. The isolated set owns its surroundings and dressing. `--film-sets` requires `--sets-local` and an explicit output below the episode's `reviews/` directory. Ordinary S3 retains existing layout priority. A preview sheet, a staged take and an Atlas state check are separate review artifacts.

**Film props (Đợt 18).** The [E047 review workflow](h3-film-props.md) adds `--film-props` to the local film set pilot. S3 binds the reviewed source to timed items before QA. Scene validation and single-stage or Part packaging check the model digest and variant against a local allowlist. Only the staged kit receives these modules. The live player uses the standard scene item, screen and vehicle paths. The production design report separates local samples from Atlas availability.

**Character performance (Đợt 20).** The [local acting review](h3-venue-rehearsal.md#đợt-20--diễn-xuất-nhân-vật) adds `--film-acting` after rehearsal. The compiler derives `scene.filmActing` v1 from timed dialogue, living actors and confirmed blocking. Only the locked E047 landing uses the bench-specific staging. The speech engine keeps the mouth track and yields automatic turns to directed participants. The director samples spine and head after grounding, resolves both partners from the same pose and solves hand contact before attaching props. Validation rejects inconsistent dialogue, timing and watch states. The rehearsal report separates compiled decisions from rendered evidence. Old stages omit the plan and retain the earlier playback path.

**Spatial rehearsal (Đợt 19).** The [E047 contact pass](h3-venue-rehearsal.md#đợt-19--diễn-tập-trên-cảnh-h3) runs after the normal camera corrections and before the camera gate. Only `--rehearse --film-props --film-sets --sets-local` enables the pilot. Stage reports retain path samples, displaced routes and transfer distances. Playback uses the existing two-bone solver after grounding and before resolving hand props. The browser inspector observes the ordinary camera through `inspectFrame`. Recorded markers are bound to the compiled scene digest. Runtime cues are internal production data and add no Script Room syntax.

**Production Pilot (Đợt 15)**. The compiler reads day-card holds and day jumps from the recorded timeline. For a same-day cold open it compares the single clock in `cold_open.from` with the next Situation Bar. The opening time is visible in the bar. A direction to cut back in time remains a shot review item for the physical clock. `scene.overlays.statusCards` carries silent ledger rows and local times to the shared H3 overlay builder. A named cast member can carry a trailing action or radio note. The first on-camera line in a cold open favors the speaker. A bus leaving the scene alone does not put the entire cast inside. See [full-episode inspection](render-patch-cache.md#h3-production-pilot).

The optional local `episodes/<episode>/staging.json` binds to the exact S5 `bridge` digest. Each entry in `scenes` identifies a Situation Bar by `bar`. For exterior scenes, `exterior` opens the layout and `pavement` requests a street anchor. For an open crossing on a local exterior street, `clearRoadside: true` omits the generated tree and lamp rows in that scene. Apply consistently across reverse angles. Atlas streets are excluded. An explicit `coaches` list replaces inferred transit for that scene, including an empty list for a mention off camera. A coach takes `driver` (an on-set ID), `yaw` in radians, `lights` and `path` keys with local `pos: [x,z]`. The first key starts at zero. Later keys use `at` with a line ID or `end`. Optional `sounds` entries use library `name`, `line`, `edge` (default end), `offset` and `length` in seconds and `level` in LUFS. The local FX stem is mixed alongside automatic Foley. Each optional `background` group supplements the foreground cast with `kind` (living or zombie), `count`, a spawn `box` [x0,z0,x1,z1] and an ordered `route` of `to` points [x,z] with `pace`. The first point starts at zero and later points use `at` with a line ID. Inspect crowd density and visibility in the rendered shot. Local street ground extends to cover the full coach approach. After screening, use an optional `camera` list for obscured shots. Each correction selects an existing cut by its exact scene-local `at` in seconds and sets `on` (actor ID or IDs), `from` in degrees, `size` and `height` in metres. It replaces the old move with a fixed frame and runs before camera and film QA. An unknown or repeated cut fails compilation. Inspect the affected scene again after a retake. Duplicate bars, missing cues and stale packages fail compilation. Recompile and rebuild before patching. These overrides stay in V and do not modify the locked script.

**Automated Film QA (13).** After timing speech and finalizing the set, `compile/film-view.mjs` projects posed heads and upright crowd proxies at roughly 5 Hz (3–48 samples per interval). It checks declared speakers, reactions and selective group turns. `compile/film-qa.mjs` may propose a bounded height or yaw change on at most three eligible shots per stage. It keeps the original on a failed camera gate, new warnings or lost framing. The final camera feeds cinematic and handoff review. Passage checks share the crowd simulation. `scene.compiled.filmQA` mirrors the stage report. Skipped or preserved scenes carry no fresh evidence. See [QA review](h3-story-package.md#đợt-13--automated-film-qa).

Both stage and block rendering run stream validation then `film-output.mjs` using the H3 profile in `qc-mp4.mjs`. The adjacent MP4 QA report records file size and modification time, audio metrics, dark intervals (mean Y ≤ 52 sampled at 2 Hz for at least 2 s), black, freeze and silence findings. Editorial findings are advisory. Scan failures return a nonzero exit code. For PCM mixes only, `film-mix.mjs` tries one correction when integrated drift exceeds 1.5 LU and is at most 4 LU. The candidate must be closer, within tolerance, ≤ −1 dBTP, within 50 ms of picture and add no silence events. The block audio key versions this policy. The standalone verifier never edits media.

The bridge step S3 (`docs/script-h3-bridge.md` §3): the script data does the blocking, agents only finish what the compiler marks.

```powershell
node pipeline/run.mjs ingest H3-E###        # episode.json (H3)
node pipeline/run.mjs voice H3-E###         # voice FIRST: compile STOPs on an estimated timeline (--estimated-ok = a test)
node pipeline/run.mjs compile H3-E###       # → <ep>/h3/stages/sNN_<place>/ + h3/pNN/h3_episode.json + compile_report.md + gaps.json
node pipeline/run.mjs build H3-E###         # every h3/pNN through episode.mjs (each place gated first); --stage s02 = one stage via build.mjs
node pipeline/run.mjs snapshot H3-E### --at "3,20,45"
node pipeline/run.mjs render H3-E###        # render.mjs per part (GPU lock, ≤ 4 workers) → renders/<ID>_final.mp4
```

**One stage per Situation Bar** (one place = one continuous take, clock 0 = the bar's first line, end = the next bar). Per stage:
- `world.json` — the set from the layout data (`pipeline/h3/compile/set.mjs`): zones side by side along +x (shared walls with
  doorways, butt-jointed corners — no coplanar faces), marks → furniture (`booking_desk`, `holding_bench`, `chair`, cell fronts,
  lockers, `screen_wall` / `display_screen`), doors (`roller_shutter`, `gym_double_doors`, dark backing for unknown doorways), lamps by the bar's hour,
  `rooms` for the cutaway camera, a dark ground round the set (a camera outside a room sees floor), Đ4 fortify of that day.
  A place without layout data gets a 10 × 8 m stand-in room (+ a gap).
- `cast.json` — rig D from each script `look` (`compile/lexicon.mjs`: garment, hair, headwear, colours; never a beard on "You",
  women get hair) + hands of the day (Đ4 hands / loadout, then `% STAGE · <item> right hand`). Words with no rig item → gaps.
- `scene.json` — `% STAGE` positions at marks (the dead "from" a door wait behind its wall until their line), state clips from the
  `% CAST` notes (sitting → a seat is placed under them, on the floor → clear of the furniture), 0.8 m elbow room, entrances and walks
  to marks / zones from the line verbs, **paced to their line** (2026-12-11): a living walk that would arrive > 1 s after its
  line goes walk → brisk walk (×1.2) → jog (200 %) → sprint (280 %, `run` clip; "sprints / dashes / flat out" only), two hands on
  one thing ×0.9; a calm scene tops out at a jog and sets off up to 3 s before its line (pre-roll, after the person's last
  segment) before it jogs, a scene with the dead loose / a fight jogs or sprints first; "runs" = a jog (a sprint under threat
  only if a jog is late); a line that SAYS "walks / steps" stays a walk (brisk + pre-roll at most, never a run against its words); the dead never run (a `run` verb on one = `z_chase` 160 %). Still > 2 s late at the top pace → a gap
  that names the fix (nearer mark, the line before, a cut). What was sped up / pre-rolled → `stage.paces`, `totals.paced` and
  a report section. **Bodies**: a living person standing < 0.6 m from where one of the dead was put down (its spot when hit)
  as a later fight starts, or where a walk ends after that fight → a `move` gap (corpses are ground: tread on one only on the
  move; the engine already bows gaits round them) — with free time before, the compiler steps them off it instead. **PROXIMITY_DEAD**: a living person idling < 2 m from loose dead ≥ 3 s outside a fight → ONE gap per person (how many, the nearest, the longest stretch); the dead the script holds (cuffed / zip-tied / chained / strapped, not "breaking free") are left out. Unused dead in a vehicle scene start out on the road ahead (pressure, below), not round the stage origin beside the living (H3-E903 s03: the riders idled 0.8 m from them by the bike). Dialogue (`NAME: "…"` lines → speaker faces the
  listener, `talk` clip unless armed, `look`, a `speech` entry for the mouth pass), calm camera from the camera kit (wide on the
  first line / `[WIDE]`, over-the-shoulder on dialogue, full on the subject of a line, merged when the key repeats or a line is
  < 2.2 s), accents (`beat` + `move`) **only on `[BEAT]` lines**, `cut.room` from where the subjects stand during the shot (omitted on `vehicle` camera shots).
  The camera gate (`cam-gate.mjs`) runs inside the compiler: a wall the camera sits in or films through is added to that shot's
  `cut.hide` (≤ 3 rounds); what is left is a gap.
- **Vehicles & transit** (`compile/vehicles.mjs`, 2026-12-11): detects road vehicles from `% CAST` / `% STAGE` / props / narration (`inferVehicleModel`, non-road watercraft/rail/aircraft flagged as a layout gap), connects outdoor `roadLine` / `roadSpan` (`city-anchor.mjs` + `set.mjs` along-X and along-Z streets), compiles seek-safe `scene.vehicles[]` curves (swerves, hard brakes, reverses, bike stunts, `car_tip`/`car_crash`/`car_fire`/`car_blast`, `shoves` on stalled cars), maps driver/passenger/bed/pillion/hatch/aisle `ride`, `board` (walk/dive, high cab, moving bed `jump` / `pulled` + `haul`), `alight` (`step` / `quick` / `jump`), `reach` (wheel/bars), in-vehicle dialogue/narration & tracking cameras (`vehicle-cam.js`: calm `backseat` / `over_shoulder` / `dash` / `windscreen` / `follow: "pan"` on `quarter` / `side`, accents only on `[BEAT]`), and extends `compile/fight.mjs` for Wave 6d/6e (`bike_pistol_aim*`, `pillion_longgun_aim`, `car_window_aim_l/r`, `bed_shoot_aim`, `hatch_gunner_aim`, `xbow_aim_seat` / `xbow_span_seat`, lateral road intercepts, vehicle ram `crush: true`, and dead-at-car `slap` / `reach_in` / `sit_fend_window*` / `bonnet` + brake-throw `off` / `drag_out` + `dragged`).
- **Pre-fight dead proximity (`PROXIMITY_DEAD`) & corpse/obstacle locomotion**: `clearSpot` keeps walk destinations ≥ 2.1 m from loose active zombies, ≥ 0.68 m from lying dead bodies, and clear of solid fixtures (`booking_desk`, counters, beds — including default dimensions for typed prefabs without explicit `size`); `routeAroundSolids` inserts clean mid-side/corner bypass waypoints when a straight walk would intersect a large obstacle; `v.move` prefers destination marks after `to / toward / into / reach`; post-fight `bodyFrom` automatically inserts a short `walk` sidestep off corpses (or adjusts trailing walk destinations) whenever a living actor stands `< 0.6 m` from a down body and time permits; `PREROLL_MAX` is 3.0 s; `compile-scene.mjs` flags any living actor standing idle within `< 2.0 m` of a loose active zombie for `>= 3.0 s` outside fights / vehicle rides.
- `audio/narration.wav` — the stage's cut of the narration (each stage builds / snapshots alone).

**Hand work = `todo`** in scene.json (also listed in `compile_report.md`):
- `kind: "fight"` — a `[FIGHT]` line + the combat lines after it (+ the line that brings the dead in): `t0/t1`, the lines with
  times, the `% STAGE` blocking, marks with coordinates, the actors with positions and hands, a brief. With `draft: true` the
  **fight generator** (`pipeline/h3/compile/fight.mjs`, v1 2026-12-10) has already built the fight (below) and filled
  `todo.generated` (`arrivals`, `rounds`, `kills`, `blows`, `notes`); the fight agent looks first and tunes only what reads wrong,
  keeps t0 / t1 continuous, sets `done_by`. `--no-draft` leaves the window empty.

**Fight generator v1** (`compile/fight.mjs`, called per `[FIGHT]` block by compile-scene.mjs). It writes only things the engine
already knows — no new clips:
- Each narration line splits at `, and` / `;` where a new living one acts ("You drop two, and Rhona's baton takes the third");
  a clause with no living subject stays with the one before ("You fire, and the man on the booking desk goes still"). Each clause
  gets its share of the line's time.
- **Arrivals** ("comes at you", "lunges", "three come through", "twelve make it"): the dead charge at `z_chase` (160 % of a walk,
  `engine/pace.js`), spread side by side, out of the door they were behind (a hinged / gym door opens on that line; another type
  is a gap). "at you" / a name = that target, else each goes for the living one nearest it. A clause that only brings them in times
  the charge to arrive as the NEXT blow / round of the narration comes (start no later than its own line); still early = it lunges
  (`z_lunge_bite`, on a "lunges" line) or grabs (`z_grapple`) — never stands and waits (owner 2026-12-09).
- **Rounds** (`fires`, `drop two`, `one drops`, a summary "five shots, five down" kills only what is still missing): one `shots`
  entry + `aim` (one aim at a time, handed over) + `pistol_aim` + a `fall` contact `{ cause: "shot", gun, zone, from }` so
  `engine/ballistics.js` decides the fall (head: sit then tip over; a leg = down toward the round and it crawls on; a pistol in the
  body = a jolt). Zone only when the line says it ("in the leg", "into the chest"), else the head. Timing BY DISTANCE: a charging
  body is shot at ~5 m inside the line, never out of range (pistol 12 m, long 25 m), never after it reaches; point-blank cues
  ("a hand's width", "at your throat") fire as it lunges (`pistol_point_blank`); one shooter's rounds ≥ 0.5 s apart (long 0.75 s);
  a standing body out of range is stirred by the shots and comes on first. A friend on the line of fire goes through the
  **line-of-fire solver** (below). Feet turn only past 0.6 rad (≈ 0.35 s a radian).
- **Blows** ("Rhona's baton takes the third"): an `attack` `{ t: "meet", move: "auto", from }` — the engine steps in, picks the blow
  and the hit-stop; the hand weapon becomes the cast's `melee` (baton → a black `pipe`, bat, machete, knife, sledge).
- **Line-of-fire solver (2026-12-11)**: the line is checked AT the moment the round fires (`planT`: the same spacing / step /
  charge-distance rules as `shoot`), not at the clause start; a friend low on the floor (sitting on it, kneeling, crouched) is under
  a head-high round. A friend in the way is cleared in this order: (1) the **shooter steps** — side-steps of 0.9 / 1.6 / 2.4 / 3.2 m
  across the line or 1–1.6 m forward on a diagonal, inside the set, clear of solids, elbow room, ≥ 1.3 m from the dead, the round
  still ≤ 0.6 s after its line (≤ 1.7 m = a side-step facing the target, longer = walk there and turn: a 2.4 m strafe slid its feet);
  (2) an **unarmed friend ducks** (`crouch` for a head shot ≥ 1.2 m in front of the muzzle) **or steps aside** 1.0–1.4 m — never an
  armed ally (its own blows may come in any later clause) nor one held in place (pinning, sitting, riding, just bitten); (3) the round
  goes to **another dead one the line allows** (any, or one ≤ 2.5 m from the spot the line names); (4) the round **moves inside its
  clause** to a moment the line is clear (never past a charging body's reach). What was done → `todo.generated.lof`; only a round none
  of these clears is a note / gap ("fires at deadN past <friend> … the friend is held in place / the set is too tight").
- **Pressure — the dead never stand through a fight (2026-12-11, owner: the dead never wait to be hit)**: one of the dead on its feet
  that no line sends in or kills (not held by the script — cuffed / tied …, not behind a door, not pinned / reaching through) keeps
  coming, from the fight's start (or the end of its own last move) until the next fight of the stage (`nextT0`, whose lines may bring
  it in) or the stage end. **On a road** (a living one rides a moving vehicle in the fight): each one gets its own pass time spread
  over the moving part of the fight; it is put out on the road ahead, drifting (`z_wander`) along the shoulder toward the traffic
  from the stage start, stirs (½ s `z_idle`, head up) and charges (`z_chase`) out of the shoulder, swipes (`z_claw_swipe`) at the
  vehicle as it passes ~1.4 m off its flank (the swipe steps 0.26 m in) (sides alternate), then chases after it — falling behind ("still chasing at the end"),
  or pounding (`z_bang`) on its back where it has stopped. **On foot**: it closes in on the nearest living one in a slow spiral
  (up to half a circle — circling for an opening, never straight onto a fighter it cannot reach) at the zombie paces its way needs
  (wander 20 % · limp 72 % · chase 160 %, never a run), inside the set and clear of solids and the other living, and ends ~2.3 m off
  (still coming; no PROXIMITY_DEAD after the fight). The engine bows its gait round bodies on the floor. What each one does →
  `todo.generated.pressure`; only one with no room to keep coming is a note ("stands through the fight … hold it off frame / behind a
  door, or give it a line"). Not yet: being shoved back by a blow to a neighbour, or held off frame / behind a door until its turn.
- **Camera**: per line, who acts + who they kill + every dead body on the move then (`frame.on`, `follow: "pan"`); a `[BEAT]`
  inside a fight frames the pair at medium instead of a push-in on one.
- **Held door** (compile-scene.mjs crowd step): when a `[FIGHT]` sends the foreground dead through the door the crowd is behind,
  the crowd (`scene.crowds[].held`) only presses on a point 0.9 m outside it and never breaks it (no `doorBreak` / `crowdBreak`)
  unless a line floods them in ("pour in", "flood through", "swarm in"); the door's wall gets `collider` + an opening at the door,
  the crowd is no wider than that wall; the bolt line opens the doors a body's width (0.55 rad), not wide. Living positions in the
  generator are read at the time (`posL`), never `at` (= where a person ends up after every line).
- **Fight camera side**: a fight shot takes the next angle of the round whose camera (≈ 6 m off the subjects) stays inside the
  set's x-range and in front of its back wall (`fromInside`), never out behind a wall in the horde.
- **Notes & Extended Systems (2026-12-11)** (`→ todo.generated.notes` + gaps): fewer bodies than the line asks, no clear line of fire, a lunge line the layout makes too far, a round after its line.
  - **Hydraulic joints & elevated vehicle platforms (2026-12-11, `motion-vehicle.js`, `vehicle-geo.js`, `motion-carry.js`, `motion-board.js`, `fx-foley.mjs`)**: `geoFromModel` preserves anchor `node` parents and measures `geo.hydraulics` sub-bounds from model meshes (no edits to approved City Kit models); `applyJointChain` & `jointChainQuat` transform every parented anchor (`forklift` `mast` -> `fork`, `truck.bucket` / `line_truck` `boom` -> `bucket_floor`/`bucket_stand`/`bucket_rim_*`/`bucket_controls`, `emergency.fire_engine` `ladder` -> `ladder_top`/`ladder_top_stand`/`ladder_rung@u`/`ladder_rail_*@u`, `work_machine.mobile_crane` `slew` -> `boom` -> `hook`/`hook_hang` + dynamic drop cable, `excavator` `slew`->`boom`->`bucket`, `military` `turret`->`gun`->`muzzle`); `attachVehicleHydraulics` compiles declarative `spec.hydraulics`/`spec.crane`/`spec.lift`/shorthand timelines & `target` aiming (manual `spec.joints` still win); `rideAttach` keeps elevated platform riders gravity-upright (`worldUp: true`) with dynamic seat tracking and elevated `_rideFloor`; `expandBoards` supports `onto: "fork" | "bucket" | "ladder" | "crane"` (including climbing up & down tilted `fire_engine` aerial ladders); `fx-foley.mjs` emits `hoist-motor` / `crane-creak` / `robot-servo` hydraulic cues. Verified via `node pipeline/h3/motion-hydraulics.mjs --probe` (`episodes/_h3_hydraulics_test/`).
- **Road vehicles & vehicle combat (`compile/vehicles.mjs`, Wave 6a–6e, wired in `compile-scene.mjs`)**: `detectSceneVehicles` scans `% CAST`, layout marks, props, and narration (`groupCount` supports compound numbers like `twenty-four`), computes `roadSpan` for `set.mjs` (`set.road` fallback + `VEHICLE_MODELS` mark reservation, widening `world.city.stage.r0/r1`), and `compileSceneVehicles` compiles driving paths, swerves, brakes, reverses, bike stunts, `plow_shove` stalled obstacles, rider `board`/`ride`/`alight`/`reach` tracks, and `car_crash`/`car_tip`/`car_fire`/`car_blast` FX. During riding windows, `compile/fight.mjs` compiles mounted window/bed/motorbike aiming (`car_window_aim_*`, `bed_shoot_aim`, `bike_pistol_aim`, `xbow_aim_seat`), bike melee, `crush: true` run-downs, window slaps/reaches, bonnet climbs, and collar drag-outs, paired with calm interior/tracking `vehicle-cam.js` camera shots (`accentMax <= 15 %`).
  - **> 12 Crowds inside combat (`crowdCtx` in `compile-scene.mjs` + `fight.mjs` + `crowd-sim.js`)**: `scene.crowds[]` is built before `fights` so `fight.mjs` receives `crowdCtx` (`zombieCrowds`, `crowdKills`, `promoteZombie`). When `pool.length < arrivalCount`, `promoteFromCrowd` promotes crowd members into full fight actors (`crowd_z_N` with `showAt` and `handoffs`) whose spawn coordinates, yaw, and palette are resolved back by a `compileCrowds` pre-pass before `cast.json` / `scene.json` emission (fixing e.g. `H3-E902` `s02_gym_doors` `s1_031` arrival gap cleanly); door floods trigger `releaseCrowdFlood`; gunfire when foreground `cands` are exhausted emits distance-sorted `crowdKills` (`crowd-sim.js` skips `t < m.t0` and promoted members, dropping the nearest `count` bodies to `ck.at`); thrown grenades estimate `crowdEst` kills from crowd density.
  - **Vehicles never pass through things (owner 2026-12-11, E903 test render: "Ô tô đi xuyên qua các vật thể khác…")** — a gate, a road router, a solver and a mending pass:
    - **Gate `VEHICLE_THROUGH`** (`pipeline/h3/vehicle-check.mjs`, run by `validate.mjs` step 10 for any stage with road vehicles): every frame, each road vehicle's body (lower body + cabin + bed walls from `vehicleGeo`; one box for bus / truck / van / military / work machine; a narrow box for bikes) against actors' joints, crowd members, prefabs (a `wall_box` keeps its openings), city places + building masses near the paths (omits / clears honoured) and the other vehicles. Through ≥ 12 cm = `[VEHICLE_THROUGH]` — an ERROR on a compiled stage (`scene.compiled`), a warning on a hand-built one; `[VEHICLE_GRAZE]` / `[VEHICLE_OVER]` (a body lying under the car with no wheel bump) / `[VEHICLE_STILL_SEATED]` (an alight that never happened) are advice. Allowed: riders inside their ride, board / alight windows, arms in slap / reach_in / drag_out windows, bonnet riders, `fall` contacts from the vehicle (hit window), shove targets at the shove, crowd vehicle hits. CLI: `node pipeline/h3/vehicle-check.mjs <episode|stage dirs> [--all] [--json f] [--no-city]` prints mm:ss on the video clock. Off: `scene.vehicleCheck: false` or env `SBP_H3_VEHICLE_CHECK=0`.
    - **Drives follow the streets** (`compile/road-route.mjs`): in a city scene a moving vehicle's line is routed on the layout's real roads (`routeOnRoads`: nearest road ≥ 5 m wide, heading-wise, turning onto the next road at a road end ≤ 110°, no dead ends < 25 m; `routeViaNearestRoad` when the set is far from a road). Keys are densified every 7 m along the route (times from the inverse ease profile) so the spline cannot cut a corner through a block; the stalled obstacle sits on the route. A drive that starts > 3 m from the set is logged.
    - **Shoves are solved** (`motion-vehicle.js` `solveShove`, engine): a pushed car is kicked off sideways + ahead, slides on its tyres (friction, spin decay) and is pushed out along the minimum separation axis whenever the pusher (which lurches back on the hit) overlaps it — solved to the scene end, seek-safe (60 Hz table). Opt-in by `shoves` as before.
    - **Crowds keep out of car bodies** (`crowd-sim.js`): each tick, members are pushed out of every ground vehicle's box (+ agent radius) to its nearest side.
    - **People walk round parked cars** (`compile-scene.mjs` `routeAroundVehicles`): a vehicle standing still during a move is an obstacle; the walk takes 1–2 corner waypoints round it (living, the dead and boarding walks). Dressing keeps off the vehicle paths.
    - **No phantom vehicles**: a generic action verb ("the baton crashes across…", "halts", "heads down") adds a vehicle only when the scene itself names one (its text, a rider note or a layout vehicle mark) — `detectSceneVehicles`.
    - **Mending pass** (`compile/vehicle-clear.mjs`, run by the compiler before writing each stage, up to 3 rounds; report `stage.vehicle_clear` + gaps for what is left): a `wall_box` on the path gets a gateway opening; another prop is moved off the lane; one of the dead in a moving vehicle's way is hit by it (`fall` `from: { vehicle }`, run over + flattened when heavy / `crush`, knocked flying otherwise; thrown by a shoved car to the side whose landing stays clear of the car's slide and spin; a body already killed that a shoved car slides onto is pinned under it and pressed flat — never one that gets up); a living non-rider steps aside 1.1 s ahead; a figure standing inside a vehicle at the start is placed beside it. Off: `scene.vehicleClear: false` / `--no-vehicle-clear`.
  - Verified end-to-end by `node pipeline/h3/test-s3-vehicles-crowds.mjs` (`pipeline/fixtures/H3-E903_script_final.md`: patrol car combat, pickup bed + grenade + `> 12` crowd, motorbike mount/stunt/melee/pistol, precinct hall living/zombie crowds + `booking_desk` detour) passing `validate.mjs`, `fight-check.mjs`, and `motion-check.mjs` across all 4 stages. Still manual `gap`s: non-road vehicles (`watercraft` / `rail` / `aircraft`), a real duck under a claw (the back-off is a step back), and a turned one's own attack.

**Fight v2a (2026-12-11)** — levels, set-ups, bites, turning, grabs, throws, reloads:
- **Levels into the cast**: compile-scene writes `cast.json → actors.<id>.combat = { level, gun }` — the hero's from the frontmatter
  `combat` (its `arc` by the scene's day), a fighting character's from its own `combat` (`supporting[]`, …). Before v2a the engine
  never saw a level from a compiled scene (no tempo, no blow pool, no kill spacing). One shooter's rounds keep the level's spacing
  for its gun (`combat-levels.js` LIMITS, gate FAST: SKILLED pistol 0.6 s).
- **Set-ups + misses — in the ENGINE** (`motion-track.js`, the attack expansion, so hand stages get them too): a share of a hero's
  `t: "meet"` + `move: "auto"` hand kills of the dead on foot get a set-up first (`LEVELS.fin`: ORDINARY 1 in 2, SKILLED 1 in 3,
  ELITE 1 in 8, SPECIAL 1 in 16, deterministic). A set-up is a body blow (`point: "chest"`, `result: "stagger"`: thrown back half a
  step, on it comes again) or — `LEVELS.miss` of them, ORDINARY only — a MISS: the swing lands one beat (`dt`) before the dead one
  is in reach, in place (no step into its path), no hit / hit-stop / reaction, then an ORDINARY hero gives half a step back
  (`back_step`, facing it) when the next blow leaves room. A dead one already in reach when the try may start is not missed (the
  set-up turns into the body blow). The kill after a set-up keeps its own range and time (`approach: false` unless set: no run-up
  that cuts the set-up short). `fightLog` / fight-check show `miss` + `setup`. Opt out: `setup: false` on the blow, scene
  `setups: false`; force one: `setup: true | "body" | "miss"`. Never from a vehicle, never by the dead.
- **Bites** ("bites Pruitt's arm", "sinks its teeth into Kit", "X is bitten"; the object of the bite is the victim): the dead one
  charging him (else the nearest up) comes in (`to` gap 0.8), `z_grab_front` → `z_clinch_bite` (neck) / `z_arm_bite` (arm words) or
  `z_grab_back` → `z_back_bite` (behind words); `bite` contact (neck / `elbowL` / `shoulderR`) + claw `hold`s on his shoulders
  (chest from behind); the living one `arm_guard_bitten` / `back_grabbed`, then tears free (`bitten_recoil_*` / `bitten_lurch_neck`);
  the biter is shoved back (`z_stagger_back`) and stays up — no round or blow of the same line takes it before it lets go.
- **Turning on screen** (a living one, never "you", with "turns," / "turns." / "eyes gone grey" / "sits up" … AND bitten earlier in
  the fight, a bitten / infected / feverish `% CAST` state, or a dead word in the line): `turn_fast` on its feet, `turn_slow`
  (slow / sick words), `turn_wake` from the floor, then `z_idle` (engine/turn.js greys it). From then on the generator fights it
  as one of the dead (`todo.generated.turned`); the cast keeps the living figure (the look turns with the clip). Its prey (the
  nearest living one), if within 1.7 m with its legs free, backs off ~1.9 m facing it (`back_step`) — right when the bitten one
  staggered into it, else as the fit starts — to a spot inside the set, never past the one turning, clear of the others, stairs
  and solid fixtures, toward the open (+z) side; the one turning comes up facing where its prey got to, turned toward the open
  side by up to 75° when that would be the back wall (a profile reads, a back does not). The generator tracks the bitten one's
  stagger (root motion of `bitten_recoil_*` / `bitten_lurch_neck`, `shifts` in fight.mjs). The line's camera sees the face:
  `faceFrom` in compile-scene.mjs (fight `out.face`) puts the lens three-quarter front of where it looks, prey beside it, never
  with stairs / solid fixtures on the way out from the face (2026-12-11). `turn_fast`'s fit throws the arms up in a V over the
  shoulders on each arch so it reads in a still frame from any side.
- **Ankle grabs** ("a hand closes on Kit's ankle", "takes his boot"): an `ankle_grab` contact from a crawler (`down: "leg"`, else
  the nearest dead) — the engine finds the moment the foot passes in reach and trips them; a crawler > 1.6 m off is a note.
- **Throws** ("Rhona throws the bottle / the grenade into …"): scene `fx` `grenade` (fuse 1 s) / `molotov` at the mark the line
  names, else the thickest knot of the dead ≥ 4 m from every living one (none: the farthest knot + a note); the engine throws
  (`throw_lob`). The dead within the grenade's 2.6 m count as killed; a following blast / fire line ("it bursts", "they burn")
  fires no rounds (its count vs the blast's is a note; molotov dead are a note — the engine's burning dead flee, they don't die).
- **Reloads / dry clicks** ("Kit reloads", "swaps the mag", "the pistol clicks empty"): `pistol_reload` / `reload` /
  `reload_shells` / `pistol_dry_fire` / `dry_fire` on the shooter's upper body; no round inside it. The generator counts rounds
  per shooter and only NOTES a magazine run dry (pistol ~15, long ~8) — a reload the narration does not speak would put a gesture
  against its words.
- The COMBAT lexicon (`compile/lexicon.mjs`) knows these words, so they keep a `[FIGHT]` block going. `findMark` no longer matches
  a mark with an empty name on every line (a v1 bug: every line "named" the first such mark).
- `kind: "show"` — fallback `todo` only if a `% SHOW` line could not be matched; normal `% SHOW` lines now compile automatically via `pipeline/h3/compile/show.mjs` into `scene.shows` + live 3D `screen_wall` / `booking_desk` feeds.
- A stage with `"hand": true` or a `todo` with `done_by` is never recompiled (delete its folder to start over); `--scenes 2-4`
  recompiles only those and keeps the rest of the part in its episode file.

**Gaps** (`gaps.json`, the same idea as Đ6 `needs`): items with no model / prefab, moves with no clip, layout tokens the reader
did not understand, crowds over 12 bodies, walks that do not fit their line, camera-gate leftovers.

**Đ3 / Đ4 reader** (`pipeline/h3/compile/layout.mjs`, 2026-12-10): reads `episode.json → h3` (ingest, `pipeline/lib/layout.mjs`; writer
rule `docs/script-agent-layout-continuity-prompt.md`). The script names spots, never metres, so the reader guesses — every guess is in its
`ASSUME` list and the report: zone kind + size from its id / `what` (corridor, cells, hall / gym, dock, small room, lobby / control, yard /
roof), widened for what stands on its walls; zones side by side in door-chain order (a door between zones that do not touch in that row →
a back-wall doorway + gap); mark kind from its `item` (`furniture.desk` → desk) or the words of `what` / id ("the foot of the stair" = a
spot); zone ids are spots too (the zone's middle); a zone with no marks behind one door (the gym behind the gym doors) is not built —
its door is a back-wall door and the zone id means that door; doors to `outside` take a free end wall first (double doors: the back wall,
the only wall `gym_double_doors` stands in today); door state open / broken = an open gap; two things on one wall slide apart. `% STAGE`
clauses map `at / by / behind / near / on …` → at, `from / through / via` → from, `to / into / toward / past` → to, `exit`; `hold`
(`<item> right hand`) overrides that scene's loadout for its holder. Hands = `carryOn(loadout, who, day)` (`both` = two-handed; a pistol on
the belt is holstered, drawn on the first shot), zone states follow `then` by day, fortify = `h3.fortify` from `day` to `broken_day`.
A script without the blocks (no `episode.json → h3`) compiles too: stand-in rooms, empty hands, `% STAGE` kept as text for the agents.

Sample: `pipeline/fixtures/H3-E902_script_final.md` (E046 Part 1 scenes 1–3 + the control room, in the H3 format with Đ1–Đ5 blocks)
→ `episodes/H3-E902_s3_fixture/` (data only; the first run, on a provisional reader, is `episodes/H3-E900_s3_fixture/`). Numbers and the
cannot-do list: `docs/script-h3-bridge.md` "S3 — trạng thái".

## Motion graphics & animated 3D screens (`% SHOW`, 2026-12-10, deterministic / seek-safe)

Long talk stretches (`% SHOW · …` lines) and control-room / device displays render through one shared deterministic 2D Canvas engine (`channel/h3/engine/show-draw.js`, zero `Math.random()`, `mulberry32` only):

- **10 visual modes (`SHOW_MODES`)**: `route` (city street map from `atlas.json` + `streets/<CITY>.json`, moving unit `dots`, `offAt` tracker loss + `[OFF]` red `X`, callout `rings`), `floorplan` (zones/doors/marks/actors/arrows), `cctv_grid` (multi-camera monitor grid with `alertAt` and deterministic `NO SIGNAL` static on `offAt`), `radar`, `bars`, `trend`, `compare`, `progress`, `checklist`, `terminal` (`dark`, `blueprint`, `casefile` themes).
- **2D HUD overlays (`channel/h3/engine/show-overlay.js`)**: `#show-canvas` (z-index 35, under sitbar 40) driven per frame by `updateShowOverlays(canvas, shows, t)` with `card` / `right` / `left` / `pip` / `split` / `full` / `cutaway` layouts and deterministic 0.35 s slide-in / 0.30 s fade-out. `episode.mjs` shifts `shows`, `dots[].offAt`, `dots[].path[0]`, and `feeds[].offAt`/`alertAt` across places; `validate.mjs` checks `t0 < t1`, mode validity, and episode-code redaction.
- **Animated 3D screens (`channel/h3/engine/screens3d.js`, `prefabs.js`, `items.js`, `director.js`)**: `createScreenSurface` maps `drawShowPanel` onto a 30fps-quantized `THREE.CanvasTexture` (`MeshBasicMaterial`, `toneMapped: false`, `excludeFromOutline: true` so Sobel ink passes never distort UI, screen planes offset `>= 12 mm` to prevent Z-fighting). Used on `screen_wall` (multi-monitor wall + central map), `display_screen` (wall/desk board), `booking_desk` twin monitors, `sceneSpec.screens`, and held items (`attachItemScreen` using City Kit v2 `screen`/`page` anchors on e.g. `phone.tablet`). `cutaway.js` classifies `screen_wall` and `display_screen` as `"mount"`.
- **Scene compiler & demo (`pipeline/h3/compile/show.mjs`, `pipeline/h3/motion-show.mjs`)**: classifies `% SHOW` specs into `route` / `floorplan` / `cctv_grid` / `radar` / `compare` / `terminal` cards, generates maps directly from the home city's street graph + floorplans from compiled `set` zones/marks/openings/fortify, and upgrades `screen_wall` + `booking_desk` prefabs with live feeds. Demo & seek check: `node pipeline/h3/motion-show.mjs` → `episodes/_h3_show_test/`.

## Overlay, Ending, Memory & Sequel Engine (2026-12-10, deterministic / seek-safe)

- **Scene post-looks & time-warps (`channel/h3/engine/looks.js`, wired into `director.js`)**: `warpStageTime` deterministically maps stage playback (`offset`, `speed`, `ramp`, `hold`, `dur`); `createLookController` handles whole-stage/windowed/per-shot `look: "memory"` (warm faded sepia + cream inner glow vignette, zero grain on normal toon), `look: "recap"` (~45 % saturation, cool shadows `#203a52` / amber highlights `#f2c286`, vignette, 30 fps grain, 1-frame cut flicker, gate weave, 2.39 letterbox, bottom-left caption, top-right `PREVIOUSLY` tag), and `transition: "recap_wipe"` (left-to-right wipe with cream glow seam).
- **Overlays, cards & ending pipeline (`pipeline/h3/overlays.mjs`, `build.mjs`, `episode.mjs`, `compile-scene.mjs`)**: renders `situationBars`, `dayCards`, `ruleCards` (`survivalRuleCard` on world desk art with diagram paper-alpha keying + `[RULE]` `ruleCard`), `scorecard` (scoring v7, `docs/scoring-v7.md`: `scores.expected` → hatched expected cells under the proved bars, ▲/▼ chips, "EXPECTED · LABEL · x/100" typed on "Expected" and struck by a marker as the proved stamp slams on "Proved"), `fileclosed` (`"The <job> file closed."` + animated cover/stamp/dust/lamp flicker), and sequel `seriesOpen` (`seriesOpenCard` + X-stamp + cover open + 16:9 polaroid dive + recap audio low-pass/reverb mastering + voice-ducked SFX). `ending-stills.mjs` (`node pipeline/run.mjs ending-stills <ep>`) renders 3D portrait/polaroids + `h3/ending/meta.json` (read by `pipeline/lib/sequel.mjs` `prevFileCard`); without pre-rendered stills, `CAPTURE_BINDINGS` captures mounted WebGL frames automatically at init.

## Dialogue: mouths from the voice, turn to the listener, speaker framing (2026-12-10, opt-in — a scene without `speech` renders as before)

Gaps 17 / 19 of `docs/h3-slice-e046-p1.md`: mouths were faked by flipping the whole expression every 0.1 s (the brows jumped)
and speakers could be tiny or cut by the frame edge. Now a scene lists who speaks when (`engine/speech.js`):

```jsonc
"speech": [
  { "actor": "pruitt", "t0": 72.25, "t1": 73.39, "to": "you", "env": "0333222232221000000331000013200000", "line": "s1_017", "auto": true },
  { "actor": "you", "t0": 77.93, "t1": 79.21, "to": "pruitt" } ]          // a hand entry: env filled by speech.mjs
```

- **Mouth**: a layer of every living face (`setTalk(0–3)` on rig3 D, drawn by `richFace`): 0 = the
  expression's own mouth; on the drawn face 1 = a small dark oval, 2 = open with a
  band of upper teeth, 3 = wide. Brows, lids and eyes stay the expression's (a blink still blinks); a `shout` / `panic` opens
  wider, a smile (D) is wider and flatter, a frown (D) pulls the corners down. `env` = one digit per 1/30 s from `t0`; without it a
  made-up syllable beat runs (≈ 4.5 a second, shut at word gaps). The dead never speak (validate STOPs); other faces ignore it.
- **Turn**: with `to`, the speaker turns to the listener by what is still missing between where its face points now (a clip's
  own `look`, a gesture) and the listener's head — about the world up axis, chest 35 % (≤ 26°), head the rest (≤ 49°), pitch
  ≤ 17° (a head tipped back comes down a little) — faded in 0.3 s / out 0.35 s; the listener looks back, head only. The
  chest never turns for a listener or for anyone with a gun, shield or weapon in hand (it would swing the muzzle / shield off
  its clip — seen on the slice: the hero's pistol came round onto the constable). Turns to the
  same person less than 1 s apart join, so a back-and-forth does not swing away between lines. `turn: false` (busy aiming,
  fighting, driving) / `listen: false` switch either off; an explicit `lookAt` or a motion-track `look` window owns the head.
- **Expression**: keep ONE expression over a spoken line (`exprTracks` `{ t0, t1, expr: "shout" }`) — never the old flip pattern.

`pipeline/h3/speech.mjs` writes it:

```powershell
node pipeline/h3/speech.mjs episodes/H3-SLICE-E046_sc1 --from H2-E046 [--offset 0] [--map custody_sergeant=pruitt] [--dry-run]
```

`--from` reads the episode's `timeline.json` (line start / end), `episode.json` (H3 dialogue lines `NAME (to X): "…"` → speaker +
listener) and `voice/voice.json` (a line in several voices: `voices` + `spans` — `tts_chatterbox.py` records the spans since
2026-12-10; older voices are cut at the pauses that best match each part's word count in `direction.json`). Its entries carry
`auto: true` and are rewritten each run (a hand-set `to` / `turn` / `listen` carries over); hand entries are kept. `env` is
re-read from the stage's narration (`scene.audio.narration`) every run: loudness against the line sets how wide, the dip between
syllables (against the loudest frame within ± 120 ms) shuts it again — unless `envHand: true`.

An explicit radio or offstage listener remains in the script. Only a listener present in the local cast (after `--map`) is a valid `speech.to` or eyeline target. The speech pass reports an absent listener and retains the on-camera speaker and mouth timing.

**Gate** (`cam-gate.mjs`, run by validate): `[SPEAKER_CUT]` (error) a speaker in the shot with the head over the frame edge, or the
chest in and the head out, for half the line or more; `[SPEAKER_SMALL]` (advice — a wide on purpose is fine) under 15 % of the frame
height for 80 % of a line of ≥ 1 s; `[SPEAKER_BACK]` (advice) the face turned more than 100° away from the camera (the drawn face slides toward the camera up to there —
rig3 makeFace; the turn to the listener included) for 60 % of the line — the drawn mouth does not read; `[SPEAKER_HIDDEN]` (advice) the head
behind structure. A speaker wholly off frame is not flagged (a voice off is film grammar). On the E046 slice it flags Rhona's "Push!" (sc2 23.72, from behind); Pruitt
at 72.25 / 75.63 reads side-on / from behind in the picture but passes — his old `eval*` clip track turns him past what the
spec says (see limits)

**Known limits** — the gate judges a standing body (feet + head 1.5 m), not a seated or lying one, and furniture (a desk, monitors)
in front of a speaker is not an occluder; the facing comes from the spec (motion root, path direction, track `yaw` / `yaw0→yaw1` /
`lookAt`) — a clip that turns the body on its own is not followed; eyes and mouths hidden by a visor, hair or props (gap 19, second
half) are not checked; no visemes (lip shapes per sound) — loudness only, enough at this face size.

## Rig v3 D — the only H3 figure; cinematic look, character viewer (2026-12-08; old rigs removed 2026-12-10)

**Owner 2026-12-10 ("Xóa bỏ cả hệ thống rig model cũ đi nhé"): rig v2 (`rig.js` `createFigure`, the bare ink stick figure) and the
look-test variants A / B / C are removed. Every H3 figure — cast, crowd, viewer — is `createFigure3` variant D; a cast `rig` field is
ignored (validate warns on a value other than `"d"`). `rig.js` keeps only what the motion system shares: `createGear` (riot shield,
pistol + slide + muzzle, holster — hung on D's joints), `setPistolHolstered` / `setPistolSlideKick`, the pose state
(`neutralPoseState` / `blendPoseStates` / `applyPoseState`), `getBodyPointWorld`, `solveArmIK`, `lookHeadAt`. `dimsForRig(null)` is still
the clips' authoring skeleton (the old v2 proportions, `RIG_BUILD.v2`); any other value = D. Stages authored on v2 with `eval*` tracks
(e.g. the E046 slice) now render on D. Found on the way: `evalDeskKillCollapse` read the director's `{ surfaceY }` as a number —
NaN pelvis of the shot prisoner and NaN arms of every officer whose IK held him (sc1 from 39.75 s, torso-less figures); fixed in `anim.js`.** The lines below keep their history.


- `engine/rig3.js` — `createFigure3`: same skeleton / joint names / pose API as `rig.js`; always variant `d` (A / B / C removed 2026-12-10). `d` = the owner's "stylized 3D" reference: soft lit surfaces, drawn expressive face (`richFace`), the dead with glowing eyes, hoodie / trousers / cap / backpack.
- `engine/skinmesh.js` — one-piece skins for variant `d`: body and every garment are one smooth-blended distance-field surface each (surface nets, authored in an A-pose), the body is cut away under clothes, half-rotation helper joints (bones 12–15) keep shoulders and hips from collapsing.
- `engine/cine.js` — cinematic composer, `world.json → "look": { "mode": "cine", tone, exposure, env, ao, bloom, dof, vignette }`; uses `vendor/addons/` (files copied from npm `three@0.187.0`).
- `director.js` additions: rig dispatch, look switch, `world.outline` (ink strength 0..1), light `shadowRadius`, track action `"pose"` (explicit joint angles: `pose: { shR: [x, y, z], elR, hipL: […], kneeL, … }`); `prefabs.js`: `glow_orb`.
- **Viewer** — `node pipeline/h3/viewer.mjs --open` (or `Mo H3 Viewer.bat`, or the `h3-viewer` launch config) → http://localhost:4318/viewer/ : orbit a figure, switch rig / outfit / expression / look, play a motion, drive single joints with sliders, tint the under-body pink to spot poke-through, save a PNG. Static and read-only.
- Test stages: `episodes/_h3_rig3_looktest/` (old showcase cast), `episodes/_h3_rig3_d_cine/` (night, cine), `episodes/_h3_rig3_armpit/` (joint stress poses — run it after any body / garment change).
- **Sculpted accessories (Blender)** — `pipeline/h3/blender/build_assets.py` builds cap, shoe (upper + sole), fist, the open hand shapes (`hand`, `hand_*` — one parametric builder, table `HAND_SHAPES`: bend + fan per finger, a thumb path), the claws (`claw`, `claw_reach`, `claw_limp`, table `CLAW_SHAPES`), backpack (pack + flap + strap), hood (hood + collar, rigid on the upper chest — the fallback) and the skinned hoodie (below) and writes `channel/h3/models/*.glb` in rig coordinates: `"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python pipeline/h3/blender/build_assets.py -- channel/h3/models [names…]` (names = only those assets). Soft parts are unions of simple closed shapes fused by a voxel remesh (`fuse()`, `keep` < 1 thins the result), then touched up per vertex (`sculpt()`): the script is the only source, no hand edits. `shade_creases()` bakes drawn-in crease shading into a part as vertex colours (`COLOR_0`; today the fist — the gaps between its fingers); `assets.js` keeps that attribute and `rigAssetMeshes(name, (part, hasColor) => …)` lets the rig pick a vertex-colour material for it. `engine/assets.js` loads them (`await preloadRigAssets()` — the director does it when a cast uses rig `d`); a part that is not loaded falls back to the procedural shape, and with `hood.glb` loaded the hoodie skin leaves its own hood lump out (`skinGeometry(…, { hood: false })`). `build.mjs` copies `models/` into the composition. Close-up stage: `episodes/_h3_rig3_assets/`; hood / pack from behind in the stress poses: `episodes/_h3_rig3_hoodback/`.
- **Hands (variant D)** — `fig.setHands()` selects a shape at each wrist. The actor's `"hands": "<shape>" | { "L": …, "R": … }` in `cast.json` sets the default. A segment may override it. Unknown shapes fall back to the base hand. The classic rig swaps whole shapes. Grouped human hands can also close the pad and thumb independently.

  | shape | the living — use | | shape | the dead — use |
  |---|---|---|---|---|
  | `fist` (base) | standing, fighting | | `claw` (base) | walking, clawing |
  | `open` | relaxed, walking, talking | | `reach` | lunge, grab: fingers thrown wide |
  | `flat` | stop, push, a hand on a door | | `limp` | a body that is down — automatic with `dead_closed` |
  | `spread` | fright, surrender, "wait" | | | |
  | `point` | pointing | | | |
  | `thumb` | thumbs-up | | | |
  | `two` | "two", a V | | | |
  | `grip` | a thick handle (bat, bar, rail) | | | |
  | `pinch` | a small thing between thumb and index | | | |
  | `trigger` | the pistol hand — automatic for the hand with the drawn pistol (the gun is seated in it: `fig.pistolGrip`) | | | |
  | `cup` | carrying, receiving, offering | | | |
  | `grab` | snatching, catching an edge, climbing | | | |

  The shield hand stays a fist. **Wrists**: pose keys `wristL` / `wristR` = `[x, y, z]` rad on the hand joint (`fig.setWrists()`): `y` turns the palm about the forearm, `z` bends the hand toward its palm / its back (left hand: + = back), `x` tilts it sideways; the wrist of every hand asset is a ball, so nothing opens. Examples in `episodes/_h3_rig3_hands/scene.json` (stop = `wristL: [0, -1.57, 1.2]`, `wristR: [0, 1.57, -1.2]` with `flat`). **Loading**: the director loads only what a production names — `rigAssetsFor(cast, scene)` = base set + the shapes in cast / track `hands` + `hand_trigger` for an armed actor + `claw_limp` for the dead (the viewer loads everything). Sources: `HAND_SHAPES` / `CLAW_SHAPES` tables in `build_assets.py` (a new shape = one table entry + its name in `assets.js`). The hoodie sleeve gathers into a cuff over its last centimetres (`skinmesh.js`, `gather`). Viewer: "Bàn tay" + wrist sliders. Test stage: `episodes/_h3_rig3_hands/` (every shape, claws, pistol hand, wrists).
- **Skinned hoodie with cloth folds (variant D, 2026-12-09)** — `hoodie.glb` is the WHOLE hoodie as one surface: `build_assets.py build_hoodie()` runs `pipeline/h3/blender/export_skin_base.mjs` (node: the engine's own field-made hoodie without its hood lump, A-pose, 5 mm grid — `skinGeometry(…, { hood: false, h: 0.005 })`), fuses the sculpted hood onto it (`hood_mesh(0)` + a filler under the cushion's edge, seam relaxed), mirrors it (`mirror_x`), models the cloth in sleeve coordinates (`arm_frame`: along / radius / angle) — cuff and hem bands with the fabric stacking above them, three tilted forearm folds, elbow creases + bag, tension folds out of the armpit, two flank folds, each a `fold()` ridge + valley of ≤ 5 mm, all functions of |x| so left = right — thins it (collapse, seam kept dense), bakes crease shading (`shade_creases(blur=2)`) and writes attribute `_RIGID` (1 on the hood and collar). **No weights in the file**: `skinmesh.js skinAssetGeometry(vk, V, name, geo)` skins it with the SAME weight function as the body and the field-made garments, read at each vertex, so it moves with them exactly; the `_rigid` share of a vertex follows the upper chest only (the hood never twists with the neck). `rig3.js`: variant `d` + asset loaded → this mesh (vertex-colour cloth material) and no separate hood; otherwise the old path (field-made hoodie + rigid `hood.glb`, or the hood lump) — verified pixel-identical with the file removed. `assets.js` `GARMENT_ASSETS`: `hoodie` + `hood` are loaded only for a cast that wears a hoodie. Needs `node` on PATH when building. The body under it is unchanged (still cut away under the garment). Another garment the same way = a base in `export_skin_base.mjs`, a builder, a `GARMENT_ASSETS` entry and its branch in `rig3.js`.
- **Skinned tee, coat and trousers (variant D, the living, 2026-12-09)** — `tee.glb`, `coat.glb`, `trousers.glb`, built the same way (`build_tee` / `build_coat` / `build_trousers`, shared `skin_base()` + `finish_garment()`), skinned by `skinAssetGeometry`; `rig3.js` `sculpted(asset, colour, torn)` picks them for rig `d` when loaded and the clothes are not torn — **the dead keep the engine's torn garments**, and a missing file = the field-made garment (verified against the old snapshots with the files removed). Their bases are the `sculpt` variants of the engine's fields (`skinGeometry(…, { sculpt: true, h: 0.004 })`, never drawn at run time — too fine for the 12.5 mm grid): every opening is **hollow** behind a 1 cm rim, 16–30 mm deep (`mouth()`: tee sleeve mouths + hem, coat cuffs + hem, trouser cuffs), cut almost square (the rim must stay thicker than a grid cell; Blender rolls the lip); the **coat's skirt is one tube around both thighs** (a stadium section following the A-pose legs, narrowing into the waist — the field-made coat is a tongue between the legs) and the coat has a **stand collar** with a V at the front. Blender: `mirror_x`, folds on outward-facing cloth only (`limb_out` / `trunk_out`, so the inside of an opening is never pushed), lips smoothed, collapse with the rims kept dense, `shade_creases`, then **the inside of every opening darkened** (`in_mouth` → vertex colour × 0.14) — and `softMat`'s rim light is switched off where the baked colour is that dark (`rimK`, below every other asset's shading, so nothing else changed). Folds: tee = hanging folds toward the hem, flank folds, armpit fan, sleeve and hem stitch lines, a low neck band; coat = two winding forearm folds, elbow creases + bag, waist fold, skirt flutes, back vent, turned hems, the front closing as a soft step (the wearer's left side over the right: the ONE deliberate asymmetry, 2.8 mm) and `_RIGID` on the collar; trousers = stacking above the cuff, knee hollow + kneecap bag, a thigh fold, crotch fan, seat fold (ridges only below y 0.83, so nothing pushes through a shirt or hoodie hem; the waist is untouched). `GARMENT_ASSETS`: `shirt → tee`, `overalls → tee + trousers`, `coat`, `trousers`, loaded for the living only. Test stage `episodes/_h3_rig3_garments` (tee + coat figure, six poses; `snaps_before` = the field-made garments).
- **Four more garment blocks (variant D, 2026-12-09, owner: "cả bốn khối áo")** — cast keys: `jacket: "#hex"` (the coat cut at the hip: suit / chef's / work jacket, cardigan), `robe: "#hex"` (the coat down to the ankles: cassock, greatcoat), `sleeves: "long"` on a `shirt` (sleeves to the wrist) and on `overalls` (then ONE piece from a stand collar to the ankles, a coverall, instead of tee + trousers in one colour). `skinmesh.js` kinds `jacket`, `robe` (always one tube around both legs), `shirtlong`, `coverall` exist both as run-time fields (the fallback, and the torn jacket / robe of the dead) and as `sculpt` bases; `jacket.glb`, `robe.glb`, `shirtlong.glb`, `coverall.glb` come from `build_coat(name, hem, skirt, flute, vent)`, `build_tee(name, long=True)` and `build_coverall()` (shared `long_sleeve()`, `leg_folds()`, `stand_collar()`, `top_inside()`); `assets.js` `LONG_SLEEVE_ASSETS`. The dead: `sleeves: "long"` is ignored (torn tee, torn tee + trousers). Variants A–C draw a jacket or robe as their one coat; the old rig (v2) does not know these keys. Do not wear a shirt under a coat / jacket / robe (same offset, the surfaces would fight); a `vest` goes over any of them. The robe follows each leg by the body's own weights, so in a long stride it wraps the front leg and pulls taut behind; taut cloth keeps the normals of its rest shape and would glow in the rim light, so the robe's skirt carries a rim mask: `softMat` multiplies the rim by the baked colour's ALPHA (`finish_garment(rim=…)`, 0.15 below the hip of the robe, 1 everywhere else and on every other asset). A per-pixel test of the surface against its shading normal was tried first and drew dark hatching in the hoodie's armpit. An attempt to skin the skirt as a tent between the legs let the knee push through it and was dropped. Test stage `episodes/_h3_rig3_blocks` (four figures, six poses + the dead).
- **Identity items (variant D, 2026-12-09, owner: "Làm nhóm này")** — what tells one figure from the next. In `rig3.js`, drawn by code: `hair: "shaggy"` (a mop with an uneven fringe and locks lying off it); `helmet` + `visor: false` (a combat helmet: the riot visor is left out) + `goggles: "#hex"` (strap and two lenses pushed up above the brow); `hardhat: "#hex"` (a level shell with a brim all round); `glasses: "#hex"` — drawn ON the rich face (`richFace(expr, isZombie, glasses)`), because the face slides toward the camera and a 3-D frame would stay behind (the living only); `collar: "#hex"` (clerical collar: a band inside the stand collar, rigid on the upper chest). Sculpted (`build_assets.py`): `scarf.glb` (`scarf: "#hex"`: wound once round the neck, one end on the left of the chest, laid on the coat's own surface by ray casts, skinned by `skinAssetGeometry`, the winding `_RIGID` — over a coat, jacket, robe, coverall or shirt, not over a hoodie) and three more things for the back, chosen with `pack: "cube" | "tank" | "tube"` next to `backpack: "#hex"` (`pack_cube.glb` a delivery box, `pack_tank.glb` a tank on a frame, `pack_tube.glb` a drawing tube on one sash; parts `pack` / `flap` / `strap` like the backpack, shared `pack_straps()`; not loaded = the backpack). `assets.js` `PACK_ASSETS`; scarf and pack variants are loaded only for a cast that names them. Also: the coat's skirt now carries the rim mask too (0.35). Test stage `episodes/_h3_rig3_identity` (five wardrobe entries, five poses).
- **The rest of the wardrobe + fixes (variant D, 2026-12-09, owner: "làm tiếp các món còn thiếu và khắc phục các điểm còn yếu")** — New cast keys. By code in `rig3.js`: `beanie: "#hex"` (+ `bobble: "#hex"`), `peakedCap: "#hex"` (band, flat crown, dark peak), `beard: "#hex"` (a shell round the jaw; side characters only — a beard DRAWN on the face read as a grin and was dropped). Garment `dress: "#hex"` (`skinmesh.js` kind `dress`: short sleeves, no collar, the robe's tube skirt to mid-calf; `dress.glb` from `build_coat(…, dress=True)`). Cloth worn over a garment, sculpted and skinned like the scarf (`rig3.js` `worn()`, `assets.js` `WORN_ASSETS`; the dead wear the same pieces dulled): `lanyard: "#hex"` (+ `badge`; GLB parts `band`, `badge`), `towel` (side towel at the left hip), `stole` (over both shoulders, ends to the thighs), `apron` (bib, skirt to the knee, neck loop, waist ties) — built with `surface()` / `band_on()` / `sheet_on()` in `build_assets.py`: every piece is pressed onto the garment base it belongs on (nearest points, ray casts), so it sits on the cloth and gets its weights. Fixes: shaggy hair = locks lying along the head (not spikes); `goggles` = night-vision tubes flipped up on a mount; glasses also on the dead (askew) and on the simple faces of variants A–C; **pack straps are skinned**: `strap_part()` presses the old guide lines onto the coat's own surface in the A-pose (`band_on`) and writes the part `strap` in the SKIN's coordinates with `_RIGID` (the back end stays with the pack) — the pack and flap stay upper-chest local — so a raised arm lifts the straps; simply skinning the old rigid straps sank them into the cloth and was dropped; the delivery box is no wider than the back; the rim mask of coat / robe / dress skirts now covers only the strip between the legs (their sides keep the rim); under a robe or dress the body's legs are not drawn above the hem (a raised knee pushed a bare leg through a dress). `pipeline/h3/build.mjs` copies only the models the cast and scene load (`rigAssetsFor`), not the whole folder. Test stages `episodes/_h3_rig3_worn`, `episodes/_h3_rig3_heads`.
- **Last wardrobe round (variant D, 2026-12-09, owner: "làm tiếp các điểm chưa được sửa và năm món còn lại")** — **Free skirts**: robe, dress and the sculpted coat carry `_SKIRT` (below the hip): `skinmesh.js` `skirtWeights` blends the two legs across the body (each leg's own side follows it, the 14 cm between them span as a tent), follows the knee's bend by 45 % and lets the back hang a little from the seat — the long stride no longer wraps the front leg like a trouser leg. To make that safe nothing is drawn inside such a skirt: body cover `skirt` (legs gone above the hem) and the trousers lose every triangle above the hem (`rig3.js` `freeSkirt`, `garmentHems()`; field-made trousers get `opts.under`). The dead's and the fallback coat stay the old tongue and keep the legs. **Layering**: an outer garment (hoodie, coat, jacket, robe, suit) hides the shirt — the shirt is not drawn, so the two no longer flicker; a tie shows on a shirt or in a suit's V only. **Suit** (`suit: "#hex"` + `shirt` for the front, `tie` optional): `skinmesh.js` kind `suit` (the jacket without stand collar), `suit.glb` = part `suit` (lapels round a V down to a button point, modelled as relief, the closing below it) + part `front` (the shirt in the V, laid on the base by `sheet_on`), coloured by `sculpted(…, others)`. **Scarf over a hoodie**: `scarf_hoodie.glb`, the same builder with a wider winding over the hood's rolled collar, picked automatically. **Headwear / hair by code**: `hat: "#hex"` + `hatKind: "straw" | "flat" | "beret"` (the hair shows below it), `hijab`, `veil`, `hair: "ponytail" | "braid" | "long"`; the beard shell is thinner. **The dead**: torn hoodie (the engine's own, hem in teeth, stained) and torn vest (lower edge in teeth). A missing variable scope made every figure fail silently once — a syntax check is not enough, look at the frames.
- **Zombie skin (variant D, owner 2026-12-09: "da tay da mặt nên hơi xanh green")** — the dead's face and hands are grey-green, the body stays dark grey: `rig3.js` variant `zSkin` (hands, material `zskin_d`) and the base + grey blotches of `zombieHeadTexture`. Other variants unchanged.
- **Weak-spot round (variant D, 2026-12-09, owner: "nếu còn thì phải sửa đổi, khắc phục cho hợp lý")** — supersedes the "nothing is drawn inside a free skirt" part of the round above. **Skirts**: a garment's `_SKIRT` share is skinned to eight helper bones (`rig3.js` `skirtBones`, bones 16–23 of the A-pose skeleton; `skinmesh.js` `skirtWeights`): per leg a FRONT panel that follows the thigh only as far as it points forward and a BACK panel that follows it only as far as it points back (and a thigh raised past ~30° more and more, so a seated figure's skirt lies under it), each with a lower bone below the knee that hangs straight down in the pelvis' frame unless the shin pushes it its own way; no twist. Front / back blend by the direction from the leg's axis (both faces of a hem's lip get the same weights), the two legs blend between their inner faces. Legs and trousers inside are drawn whole again, with `softMat` option `sink` (their part above the hem is drawn 10 cm deeper than it is, so the cloth wins where a bend lets them touch). A raised knee now lifts the front of the skirt and the cloth falls from the knee; the foot stays on its leg. **Hair tails**: `sweepGeometry` (a tube swept along points) — the ponytail is one lock that swells behind its tie and runs to a point, the plait three strands woven in figures of eight, each with a tie ring. **What hangs from the head** (`hangOn(pivot, follow, gravity, away)`): the lengths of long hair, the tail, the plait, a veil's fall and a hijab's drape sit in a group that undoes `follow` of the head's turn against the upper chest and leans by `gravity` toward the real down — a pure function of the pose (seekable), a tail is kept out of the skull by `away`. Hats stay rigid on the head (they are). **Suit lapels**: `suit.glb` gets a third part `lapel` — two flaps of the suit's cloth laid on the chest (`sheet_on`, 6.5 mm thick, a notch below the collar, underside and edge walls darker), instead of relief in the main surface; `rig3.js` colours `front` with the shirt, every other part with the suit. **The dead's hoodie**: left sleeve torn off below the elbow, right one in rags above the wrist (`skinmesh.js` `tornSleeve`; the body shows as far as the rags end). **Straps**: the weights of a `*_strap` part are evened out along the band (14 rounds toward the neighbours' mean), so it bends as one strip over the shoulder. **Folds that follow the pose**: `skinmesh.js` `addBendFolds` gives every garment four morph targets (`BEND_TARGETS` elbowL, elbowR, kneeL, kneeR: ridges of gathered cloth on the inside of the joint, with normal deltas); a watcher object under the root sets their weights from the joint angles on every frame. The baked folds stay as the rest state. **Old rig**: `rig.js` `castForV2` maps every item rig v2 does not know to the nearest one it has (robe / jacket / suit / dress -> coat, hoodie -> shirt, hardhat -> helmet, cap / hat / beanie -> peakedCap, hijab / veil -> a bob in the cloth's colour, braid -> ponytail, long -> bob, shaggy -> swept_crop); a cast of its own items comes back untouched, so the default stage is unchanged. **Model size**: `build_assets.py` `pack_glb` rewrites every exported GLB compact (KHR_mesh_quantization: 16-bit positions with scale + offset on the node, x symmetric about 0; 8-bit normals and shading; 16-bit indices) — about a third smaller with no visible change; `assets.js` `floatAttribute` turns the attributes back into floats before anything else reads them (`H3_NO_PACK=1` keeps the raw export). Test stages: `_h3_rig3_skirt` (stride, knee up, seated, kick, heel back, legs apart), `_h3_rig3_hang` (nod, look up, turn, tilt, bow), `_h3_rig3_bend` (elbows, knees, arms forward), `_h3_rig3_v2map` (new items on the old rig). Lesson again: a patch written through a shell heredoc turned `\\n` inside a JS string into a real line break and every frame came out blank — `shoot.sh` in the scratchpad now checks the syntax as a module and flags blank frames before anything is looked at.
- **Hair round (variant D, 2026-12-09, owner: "Tạo phương án, sửa đổi khắc phục các điểm yếu còn lại" + hair for characters without headwear)** — supersedes the hair-tail, long-hair and veil parts of the weak-spot round above. **`hair3.js`** (new module, rig3.js `addHeadwear` asks it first): every style is ONE closed shell with a real thickness (`shellGeometry`: rows from the crown down a meridian to `end(pf)`, an outer and an inner wall joined at the tip; past `dep` the shell leaves the head and hangs, with `out(pf, h)` for flare / lying on the back / waves and `ridge(pf, u, h)` for strands, partings, curls). What hangs bends with the pose without a seam: each vertex turns about the head centre by its own share (`hangW`, 0 on the head → 1 at the tips) of the `hangOn` group's turn (`bendShell`, 20 slerp levels, positions and normals rewritten when the turn changes) — turning about the head centre keeps every point's distance to it, so a length can never pass through the head. Tails and plaits are tubes bound to a centre line (`tailRest`: each vertex keeps its point and its place in that point's frame); `bendTail` rebuilds the line on every pose — the follow-only turn of `hangOn`, then each segment turned toward the real down by k (kRoot at the tie → kTip by 60 % of the length) — and pushes a point back out where it would come nearer the head centre than 1.08 R + its radius (or its rest distance), keeping segment lengths: a ponytail drapes over the crown in a deep bow, a plait wraps round the back of the head. Pure functions of the pose (seekable). Styles (`HAIR_STYLES`): men buzz (its colour mixed a little toward the skin) · side_part (parting groove, volume to one side) · slick_back (comb lines, high hairline) · curly_top (curl bumps, short sides) · receding (bald crown: a band that loses its thickness where it runs out) · man_bun; women pixie · top_bun · ponytail · braid · twin_braids · lob (straight fringe, chin length) · long · long_wavy · curly_cloud. Short men's cuts taper to a soft point at the nape; long styles keep the cheeks clear (`faceLine`: the face slides up to ~45° round the head toward the camera). Under a brimmed `hat` the crown is pressed to the hat's radius. The older caps (crop, swept_crop, shaggy, bob, curly_bun, messy_zombie) stay in rig3.js; `sweepGeometry` and the old ponytail / braid / long code are gone. **Veil** = a hair3 shell too (`buildVeil3`: crown, shoulders at the sides, shoulder blades behind, soft folds widening to the hem). Rig v2 maps every new style to its nearest cap (`rig.js` `V2_NEAREST_HAIR`). Catalogue with Vietnamese labels and who each suits: `channel/h3/wardrobe.json` `hair` (v6). **Skirt insides** (`build_assets.py` `finish_garment` with `skirt`): where a garment hangs as a skirt, the inside is one even moderate shade over the whole inner wall, chosen by the normal (`trunk_out`), instead of the opening's dark strip that ended in a ragged line a few cm up — coat, robe, dress rebuilt. **More pose folds**: `BEND_TARGETS` adds shoulderL / shoulderR (arm lifted: ridges across the top of the shoulder), hipL / hipR (thigh forward: ridges across the fold of the hip, not under a free skirt) and waist (lower spine bent forward: rolls across the belly) — nine morph targets; rig3.js' watcher drives them from the arm's lift, the thigh's forward swing and the spine's forward bend. Test stages: `_h3_rig3_hair_m`, `_h3_rig3_hair_f`, `_h3_rig3_hair_l` (front, 3/4, side, back, nod, look up, bow, deep bow, head turned), `_h3_rig3_folds2` (arms up, seated, bow, arms forward).
- **Last two weak spots (2026-12-09, owner: "tiếp tục khắc phục các điểm còn yếu")** — **Heel kicked back under a long skirt**: `rig3.js` `skirtDir` let every lower skirt bone hang at least ~20° below level, so with the shin swung back and up (heel to the seat, a running stride) the back panel stood off as a wedge and the calf came out through its top. The BACK lower bone now follows the shin while it swings back, drooping only a little (its limit rises from −0.35 to +0.12 as the shin goes back): the cloth lies on the calf and the hem ends near the ankle; the front panel still hangs from the knee, so a tent of cloth spans between them. Stride, raised knee and seat are unchanged. **Rig v2 headwear and long skirts**: `rig.js` `castForV2` no longer swaps a v3 item for a different v2 one — it sets internal keys no v2 cast uses (`v2hat` {straw, flat, beret}, `v2cap`, `v2beanie` (+ bobble), `v2hardhat`, `v2hijab`, `v2veil`, `v2skirt`) and `createFigure` draws each in v2's simple shapes: straw hat (crown + wide brim), flat cap (low crown that clears the short hair + a darker peak), beret (a tilted disc), baseball cap (dome + bill), beanie (dome + rolled band), hard hat (dome + brim), hijab (the head covered round the face + a drape round the neck), veil (the same wrap, shorter, + a fall down the back), and an A-line skirt from the hips for a robe (long) or a dress (to mid-shin) under v2's coat. A cast of v2's own items still comes back untouched — default stage identical. Stage `_h3_rig3_v2map` now has all of them (priest, nun, hijab, straw hat, beret, flat cap, hard hat, beanie, cap, dress).
- **Weak-spot round 3 (2026-12-09, owner: "tiếp tục khắc phục các điểm còn yếu")** — **Skirt kick folds**: `skinmesh.js` `BEND_TARGETS` adds `skirtKickL` / `skirtKickR` (eleven targets): on a free skirt's `_skirt` share below the knee, pleats down the flanks (pushed sideways only — the underside of a rolled hem faces down) plus a sag of the hem where the cloth is shared between the hanging front and the lifted back panel (`4·wF·(1−wF)` squared, so a vertex of the front alone never drops below the hem); rig3.js' watcher drives them from how far the shin points back seen from the pelvis. The cloth between knee and heel now falls in folds with a curved lower edge instead of one flat triangle. **Rig v2 accessories**: `castForV2` maps glasses, backpack (+ `pack` cube / tank / tube), scarf, lanyard + badge, apron, towel and stole to internal keys (`v2glasses` … `v2stole`) and `createFigure` draws them in v2's simple shapes (rims on the face decal's eyes, askew on the dead; pack + straps; scarf ring + end; cords + badge; bib + skirt panel; towel at the hip; stole band + two strips; dulled on the dead). **Rig v2 skirt**: four pieces — FRONT and BACK halves that fold at knee depth (above it the cloth turns over the thigh, below it it hangs from that ring, turned only as far as the shin needs, down to ONE level hem), each turn the least that keeps both legs inside (bisection over points along thighs and shins, per frame in `updateMatrix`, so seekable), plus two side pieces a little inside them that hang straight and fill the side gap. Stride, raised knee, seat, heel kicked back, straight leg forward: no leg passes through, the cloth lies over a raised knee and falls from it. Stage `_h3_rig3_v2acc` (accessory wearers on the old rig, skirt pose set).
- **Weak-spot round 4 (2026-12-09, owner: "khắc phục các điểm còn yếu")** — **Rig v2 skirt as one surface**: the four pieces are replaced by ONE cone (32 round × 20 down) reshaped every frame from two turn pairs — the FRONT (t over the thigh, tl below knee depth, level hem) and the BACK, each the least that keeps the legs inside (same bisection) — and each vertex takes the front pair, the back pair or a blend by its direction round the axis (smoothstep of cos φ). The flanks run smoothly from front to back: no side pieces, no gap, no straight inner panel in a wide stride, no facets. **Rig v2 hanging accessories**: `hang(parent, hinge, parts, {out, push})` — a group at the hinge that turns its down toward the real down every frame, never into the body (`out`: front items swing only forward, a hip towel only outward) and, for the apron, at least as far as the thighs push it (least forward angle that keeps each thigh / shin point behind the panel). Scarf end, lanyard + badge and the two stole strips hang free of a bowed chest; the apron lies over a raised thigh or a lap. Stage `_h3_rig3_v2bend` (accessories on the old rig, head / bow pose set).
- **Wardrobe table (2026-12-09, owner: build the wardrobe from blocks, the table first)** — `channel/h3/wardrobe.json`: `jobs` (the protagonist of every job that has an episode — `look` = the locked script's words, `source` = its folder) and `extras` (stock side characters that recur in the scripts), each as `items` (head · main garment · signature item, rule 5.9), a rig-D `cast` entry made of EXISTING blocks only, `fit` (`exact` | `close` | `stand_in`) and `missing` (ids of `blocks.missing`: the garments, headwear, hair and neck / face / back items rig D cannot draw yet, each with its stand-in). `python pipeline/h3/wardrobe_sheet.py` checks the table, writes the stage `episodes/_h3_wardrobe`, renders it and composes `wardrobe_jobs.jpg` + `wardrobe_extras.jpg` (figure, name, fit, missing blocks) and prints the gap list, most wanted block first (`--no-render` = checks + list only). The viewer lists every entry after its own presets (`Nghề · …`, `Phụ · …`, `*` = a block is missing). A new job = one entry from its script look; a new block = remove its id from `blocks.missing`, add it to `blocks.have`, update the entries that waited for it. Hand props (crossbow, rope, pen …) are named in `props` but are not wardrobe.
- **Contact shadow (2026-12-11, owner on the H3-E903 / E990 test: "Dưới chân zombie có vòng tròn … hơi bị sơ sài"; every H3 stage, no
  opt-in)** — `engine/contact-shadow.js` replaces the round blob disc every rig3 figure carried (a `CircleGeometry` + radial texture: the ink
  pass outlined its edge = the ring under the feet, and at night it read lighter than the ground). `fig.shadow` is now ONE quad in the root
  whose shader darkens the ground under 13 capsules read from the posed joints every render (`onBeforeRender`, seek-safe): two feet, shins,
  thighs, torso, head, upper arms, forearms + a stance strip between two planted feet. Each part's gaussian widens and fades as it rises
  (feet fade over 0.16 m, legs 0.30, torso 0.50…) — darkest right under a planted foot, gone as it lifts; a lying / sitting / crawling body
  leaves its own shape; the quad is sized to the body each frame and fades out before its edge (no ring at any distance). It sits on the
  root's plane (what the feet stand on: pavement, bridge deck, stair tread, truck bed) 18 mm up + polygon offset, no depth write; a figure
  that follows the city ground gets the slope (`userData.groundAt`, not across a kerb / step); hidden on a ladder / rope / in the water
  (`applyTrackResult`). Passes that draw the scene with one override material (ink normals, soft-particle depth, masks) skip it. Strength
  follows the light: the director rates the scene's lights each frame (`contactStrengthFor`: a high sun casting shadows vs sky / lamp /
  non-shadow fill; a weak key — the moon, a dim indoor key — counts by its strength against a daylight sun) → ≈ 0.28 under a clear sun
  (its own shadow does the work), up to ≈ 0.95 at night / indoor lamps / overcast; soles and a lying torso get a tighter dark core; override
  `world.contactShadow: { strength }` (0–1, fixed), `{ scale }` (× the auto value) or `false` (off). Instanced crowd members
  (`crowd-instanced.js`) get the same look: one instanced quad per member, its capsules in a float-texture row; LOD0 pooled figures carry their
  own. `applyPoseState` no longer scales it (`shadowScale` is ignored; `shadowVisible: false` still hides it). Proof stages (gitignored):
  `episodes/_cs_*` in the `h3-contact-shadow` worktree.
- **Polishing with the live Blender MCP server (`blender` tools, 2026-12-08)** — the loop that works: edit `build_assets.py` → headless run into a scratch folder → import the GLBs into the open Blender next to a reference mannequin (the engine's own skins exported as OBJ: `skinGeometry` runs in plain node) → `look` / `measure check` → engine stages. The server's guarded exec policy has no file access, so the script cannot be run inside the live Blender; nothing is modelled by hand there.

## Motion core (2026-12-09, opt-in — actors without a `motion` block run the old `eval*` actions, pixel-identical)

**Zombie departures (Z13).** `zombie-departure.js` stages anticipation in available rest before a directed chase. It adjusts the heading table before foot locks are compiled and samples the support and swing goals in the existing IK pass. `zombie-reaction.js` supplies the same head, chest and pivot timing to `crowd-sim.js` and Film crowd poses. The actor's travel tables, arrival and authored expression tracks retain priority. See [timing and exclusions](h3-zombie-v3.md#z13--phản-ứng-trước-khi-đuổi).

**Shield contact.** The [shield timeline](h3-stance-carry.md) normalises legacy right-hand loadouts before hand planning. Resolved speech participants let the compiler turn a held shield beside the left shoulder during ordinary dialogue. The same-day performance snapshot stores the closing pose (`ready`, `rest` or `stowed`) by actor and prop. The renderer fits the left fist and forearm to the two model anchors after the body pose. The back mount releases the arm layer.

**Human hands.** New regular `compile-scene.mjs` stages select `scene.handModel = "grouped"` for living Rig D actors. Archived stages without the field and comparison rehearsals retain classic hands. The [contact review](h3-venue-rehearsal.md#tay-người-và-tiếp-xúc-trong-bản-thử-h3) sets grouped hands explicitly. Earlier trials with `filmActing.hands = "grouped"` or `hold.fingers` still work. Explicit `classic` conflicts with those trials. Crowd models keep their own settings.

`human-hand.js` shares geometry for a grooved pad and separate thumb. Each mesh owns its closure weight. Pointing and pressing separate the index, the V sign also separates the middle finger, and `finger-pose.js` builds a flexible little finger on demand for a link. A relaxed hanging hand uses `limp`. At `turn_dead`, `turn.js` hides the living group and selects a claw, reaching or limp hand per wrist. Time determines visibility before item placement, including on reverse seeks. Cast zombies use their own claws.

`director.js` samples the body, then runs `hand-performance.js` before prop placement. The schedule reserves each side at the current time using attachment states, transfer windows, explicit IK, rehearsal and transformation. Never infer ownership from the previous rendered frame. The following passes use existing clip and scene data.

| Pass | Scope |
| --- | --- |
| `gesture-hands.js` | Free-hand closure follows gait, speech beats and expression. The thumb trails the pad by 65 ms. Preserve keyed wrists and incompatible gesture layers |
| `seated-hands.js`, `support-hands.js`, `hand-clearance.js` | Fit a free hand along the posed thigh and clothing, or on declared seat, armrest, desk, bed and ground surfaces. Preserve deliberate lifts and poses |
| `traversal-hands.js` | Terrain-generated reaches for rungs, ropes and ledges, plus balance. `motion-terrain.js` supplies the support frame |
| `partner-hands.js`, `partner-carry.js` | Explicit holds for assisted rise, embrace, greeting, hand in hand and guidance at the back. Cradle and piggyback use the existing matched rider and carrier tracks after the rider is attached. Proximity alone cannot start a hold |
| `partner-holds.js`, `laced-fingers.js` | A stage hold with `clasp` fits a wrist or shoulder against clothing, or interlaces four separate fingers per hand. Only the specified pair uses this geometry during the hold |
| `item-hands.js` | Grip centres and closure for four fixed grips and 14 variants fitted by radius or thickness in cast, scene and motion items. Preserve authored grips and unsupported sizes or states |
| `board-hands.js`, `wrist-comfort.js` | After item and venue placement, fit the visible plank surface, soften unbound wrist bends and correct the measured round repair grip. Where that grip crosses a slat, draw the hand and attachment back together |
| `hand-tasks.js` | After camera and portrait placement, coordinate an attached water bottle with the mouth and cap, or place the nib of an open pen on the desk. Preserve explicit direction |

After rendering, `hand-audit.js` checks hand selection and wrist validity. `hand-checks.js` samples displayed contact surfaces and fitted grip anchors. The read-only `director.handReport()` snapshot retains the worst time and value per actor, side, code and target, with a limit of 64 entries and an overflow flag. The inspection callback can reset the measurement window after initial playback. These checks never move the actor or change the selected shot.

Both the compiler's acting contract and the player call `handModelError` from `hand-performance.js`, including on scenes without an acting plan. An explicit null, unknown model or incompatible classic choice is invalid. Absence of the field remains valid for archived scenes.

Run `node --test pipeline/h3/compile/film-acting/*.test.mjs` for clip coverage, Rig D, transitions and contact checks. The catalog test samples raw wrist transforms and hand selection. The offline `hand-sheets.mjs` projects one selected phase per clip at two heights from two viewpoints. See the [review commands](h3-venue-rehearsal.md#tay-người-và-tiếp-xúc-trong-bản-thử-h3) for the real-time player probes. CPU timing in the test excludes drawing and loading.

The director solves the supporting arm before attachment, then resolves contacts against the updated prop after the normal item pose pass. `prop-contact.js` handles handoff, listening and cord tension. Both stopwatch passes call `buttonPose` in `finger-contact.js`. The default `press` shape extends a curved index. A wrist transfer event or seated `hold.fingers` may set `pressFinger` to `"index"` or `"thumb"`. Direction owns the explicit override for a continuous action, including E047 line s10_052. Recompile earlier contact trials to pick up this direction.

For a left wrist handoff using the index, `prop-rehearsal.js` reads the donor's current attachment after placement. The case follows the same pinch before and during the lift. The receiver's wrist socket controls it after transfer. Reaching and listening use the event window, including the return.

For the seated pair, `seated-hands.js` samples the supported sitting segment before finger interaction. It seats the watch wearer's outside hand on the bench and fits the other relaxed hands to the hip-to-knee direction. `fitLap` caches bind-pose indices and the hand's underside, then samples the deformed clothing each frame. The button and little-finger passes override the inside wrists and blend back to support. The independent diagnostic `measureLapGap` projects pad and thumb vertices onto the live thigh triangles. Bench checks use the declared plane. This scope adds no Script Room syntax or general collision guarantee.

One clip format, one sampler, one crossfade, body layers and analytic correctors replace "one hand-written `eval*` function per
scene + one hand-coded blend per action pair". Everything is a pure function of `(track, t)`: a track is compiled once from the
scene JSON (tables at 120 Hz) and never changes, so HyperFrames can seek any frame in any order. No simulation, no `Math.random`.

**Files** — `engine/motion.js` (channels, clips, sampler, blends, masks) · `engine/motion-ik.js` (dimensions, FK, IK, ground) ·
`engine/motion-track.js` (`compileTrack` / `evalTrack` / `applyTrackResult`, `compileSceneTracks`, `trackEvents`) ·
`engine/motion-props.js` (long gun) · `engine/clips/*.js` (the library). All of it runs in plain node (no DOM).

**Pose channels** = the rig's pose state (Euler XYZ per joint, hinges as numbers — the keys of `neutralPoseState`) plus `wristL` /
`wristR`, the weapon frame `wpnPos` / `wpnRot` (chest space, +z = barrel) and three weights: `wpnK` (right arm follows the weapon
frame), `suppK` (left hand on the weapon), `groundK` (0 = the feet carry the body, 1 = the body rests on the ground). Inside a clip
channels are interpolated one by one (like f-curves); between clips and layers poses are blended as quaternions (shortest arc).

**Clip format** (`defineClip`, data only — see the comment block in `motion.js`):

```js
{ name, label, kind: "cycle" | "oneshot" | "pose" | "additive", dur, mask,
  stride, backward,                       // cycle: metres per cycle at height 1 -> phase = distance / stride (feet never skate)
  base: { ...pose },                      // what every channel starts from (default: the rest pose)
  keys: [{ u: 0..1, ease, pose: { shL: [x, y, z], elL, pelvisPos: [...], … } }],
                                          // a key lists only the channels it sets: channels are keyed independently, so shifting
                                          // a key in u gives overlap. ease = how the channel ARRIVES: "spline" (default) |
                                          // "linear" | "inOut" | "in" | "out" | "back" (overshoot) | "hold"
  contacts: { L: [[u0, u1]], R: [...] },  // flat-foot intervals: the foot is pinned to the ground there
  root: [{ u, z, x, yaw, ease }],         // one-shot root motion in the actor's frame (z = forward)
  events: [{ u, name }],                  // named moments (unholster, leap, hit_ground, step_L …) -> `trackEvents(track)` for foley
  expr: [[u, "bite_open"], …], hands: [[u, "reach"], …] }   // face + hand shapes from u on
```

Gaits are written in **foot space** (`clips/gait.js bakeGait`: where each ankle is relative to the body through one cycle — stance,
swing arc, heel strike / toe-off — plus pelvis bob / sway / turn, spine counter-turn, arm swing) and baked to 24 keyed poses per cycle,
so they are ordinary keyed clips for the sampler. Everything else is keyed by hand on the rig's own channels.

**Motion track** (`scene.json → actors.<id>.motion`):

```jsonc
"motion": {
  "start": { "pos": [x, z], "yaw": 1.57 },
  "segs":  [ { "t0": 0, "clip": "idle_alert" },                    // the full-body track: any clip -> any clip, crossfade `fade`
             { "t0": 1.2, "clip": "walk", "to": [x, z], "fade": 0.4 },   // a cycle travels to `to` and arrives at the next t0
             { "t0": 3.4, "clip": "run",  "to": [x, z], "fade": 0.4 },   // walk <-> run stay in step (shared gait phase)
             { "t0": 5.2, "clip": "idle_alert", "yaw": 1.57, "fade": 0.45 },
             { "t0": 9.0, "clip": "z_lunge_bite", "fade": 0.14 } ],      // a one-shot brings its own root motion (`to` scales it)
  "upper": [ { "t0": 5.75, "clip": "pistol_draw", "fade": 0.12 }, { "t0": 6.61, "clip": "pistol_aim", "fade": 0.08 },
             { "t0": 12, "clip": null, "fade": 0.5 } ],             // upper-body layer track (null = hand the upper body back)
  "layers": [ { "mask": "armL", "segs": [...] } ],                  // more partial layers; masks: lower upper arms armL armR head torso
  "add":   [ { "t0": 3, "t1": 4, "clip": "…additive clip…" } ],
  "hits":  [ { "t": 8.6, "dir": [1, 0], "strength": 1, "side": 0.5 } ],   // impact reaction by direction (world push) and strength
  "aim":   [ { "t0": 6.45, "t1": 7.95, "target": { "actor": "z3", "y": 1.6 }, "fade": 0.3 } ],   // or [x, y, z]
  "look":  [ { "t0": 10, "t1": 18, "target": { "actor": "z2", "y": 0.7 }, "weight": 0.8 } ]
}
```

Shots still come from `scene.shots` (`actor` = the shooter): they drive recoil. `cast.json`: `"pistol": true` (rig prop) or
`"longGun": true | { wood, metal }` (motion-props; carried at low ready by itself — `motion.carry`). `exprTracks` still wins over a
clip's own expression. An `eval*` track can also hold single clips: `{ "action": "clip", "clip": "idle_alert", "pos": [x, z], "yaw", "fade" }`
(crossfades from whatever the segment before it shows).

**Layers** — lower body (the full-body track: locomotion, falls) · upper body (aim, carry … → "run while aiming" needs no clip of its
own) · additive (clips in `add`, plus analytic breath, the dead's twitch, recoil, hit reactions) · head look-at · face / hand tags.

**Correctors** (all analytic, in `evalTrack`, in this order): follow-through (spine, then head and arms trail the hips by 30 / 60 ms,
`motion.overlap`) → body and ground (nothing under the ground; a kneeling figure is carried by its knees; a lying body rests on it —
`groundK`; the big head makes the spine arch until it rests) → planted feet (the blended contact tags give intervals — flickering tags of
measured data are joined or turned into a step; the ankle is
pinned to the world spot it has when the interval starts, flat, heading kept; the pelvis comes down as far as a pinned leg needs; a
foot left behind or standing off its spot takes one settling step, one foot at a time) → two-bone leg IK → weapon (aim turns spine +
chest and the weapon frame, the kick is added on the frame, both hands are put on it by arm IK with the keyed elbow as pole, wrists
follow the gun) → limbs over the ground → look-at. Root: every segment starts where the one before it ended; positions are eased with
a moving average (wide on gaits, narrow inside one-shots), so a start from rest and a stop take about 0.7 s INSIDE their segment —
time a move a little longer than distance / speed.

**How to add a move** — (1) write a clip spec in `clips/human.js` / `clips/zombie.js` (or a gait description for `bakeGait`) and add it
to the exported list; a new cycle needs `stride`, a move that stands or lands needs `contacts`, a move that lies down keys `groundK`,
a move that travels needs `root`; (2) look at it: viewer → "Bật chế độ Motion" (below); (3) use it in a stage and run
`node pipeline/h3/motion-check.mjs <episodeDir>`. No engine code, no director change.

**Proof set (wave 1)** — the living: `idle_alert`, `walk`, `run`, `startle_back`, `backpedal`, upper: `pistol_draw`, `pistol_aim`,
`pistol_low`, `longgun_ready`, `longgun_raise`, `longgun_aim`; the dead: `z_idle`, `z_shamble`, `z_run`, `z_lunge_bite`,
`z_knockdown_back` (body hit — it is not dead), `z_getup_back`, `z_dead_back`, `z_dead_crumple` (the two head-shot falls).

**Judging tools**
- Viewer Motion mode (`node pipeline/h3/viewer.mjs --open` → "Bật chế độ Motion"): pick a clip, a "from →" clip (transition, with a
  fade slider), an upper-body layer (a gun outfit adds shots → recoil), a hit from a side; play / pause, frame steps, scrub, 1× / 0.5× /
  0.25× / 0.1×; ground grid (1 m), foot markers (green = pinned, yellow = settling step, grey = in the air), camera follow, a live
  planted-foot drift number. A gait runs laps of a circle (steady state, with turning).
- `node pipeline/h3/motion-check.mjs <episodeDir>` — per actor: planted-foot drift (mm / frame), ground slide of unpinned flat feet,
  lowest body point, pops (a joint step the frames around it do not explain; jumps right after a shot / hit / landing are listed apart).
- Test stage `episodes/_h3_motion_test/` (22 s gauntlet, written by `node pipeline/h3/motion-gauntlet.mjs`): hero idle → walk → run →
  stop → draw → fire; dead: shamble → run → lunge; knocked down and up again; two head-shot falls; startled backpedal; long gun.

**Motion capture (pilot, 2026-12-09)** — `channel/h3/mocap/`: `raw/` = BVH files as downloaded (CMU database mirror, Bandai Namco
Research dataset 1; sources + licences in `SOURCES.md`), `import.json` = which moves are taken from them.
`node pipeline/h3/mocap-import.mjs` retargets them and writes `engine/clips/mocap.js` (generated; `clips/index.js` registers it).
- Retarget is by DIRECTION, not by copying angles: limbs take the directions of the source bones, the torso frames are built from the
  joint positions (hip line, shoulder line, spine), the head keeps its turn against its own average, the pelvis its height in leg
  lengths. The rest pose of a file is never trusted (the Bandai skeleton has none that stands upright). Both skeletons are mapped in
  `MAPS`; another source = one more entry there.
- Clips come out **dense** (`dense: { n, channels }` in the clip format: n evenly spaced samples, rotations as quaternions — no Euler
  wrap or gimbal trouble); contacts are detected (foot low and still), a lying body gets `groundK` from its pelvis height.
- `"kind": "oneshot"`: frames `[f0, f1]`, the travel becomes root motion; heading options `rootYaw: false` (+ `facing: "travel"`) and
  `lieStart: "supine"` (starts in the engine's own lying orientation, turns to the standing heading as the hips come up).
- `"kind": "cycle"`: the importer finds the pair of left touch-downs that match best inside `frames`, closes the loop, takes the travel
  out and measures the stride — the result is an ordinary gait for `"to"` moves (phase 0 = left foot down).
- `"also": [{ name, label, expr, … }]` registers the same motion under more names (e.g. a `z_` name for the dead).
- Pick ranges with `node pipeline/h3/mocap-import.mjs --inspect channel/h3/mocap/raw/<file>.bvh 0.25` (pelvis height, travel, heading,
  foot contacts every 0.25 s, and "front · travel" — negative on a walk would mean a mirrored source).
- Library (2026-12-09, 38 clips from 38 source files, 36 MB raw, `mocap.js` 859 KB):
  - gaits — the living: `limp_mocap`, `dragleg_mocap`, `hurt_stomach_mocap`, `walk_tired_mocap`, `walk_old_mocap`, `walk_scared_mocap`,
    `sneak_mocap`, `run_careful_mocap`, `run_tired_mocap`, `walk_back_mocap` (backward); the dead: `z_mummy_mocap`, `z_drunk_mocap`,
    `z_dragleg_mocap`, `z_hurt_mocap`, `z_limp_mocap`
  - falls + getting up — `slip_back_mocap`, `rug_fall_mocap` (clean backward fall), `fall_face_mocap` (a stunt: jump, land flat),
    `getup_back_mocap`, `getup_quick_mocap`, `z_slip_back_mocap`, `z_getup_mocap`, `z_getup_quick_mocap`
  - fear, caution — `duck_mocap`, `scared_mocap`, `look_around_mocap`, `stumble_mocap`
  - fight — `punch_mocap`, `punch_combo_mocap`, `boxing_mocap`, `back_punch_mocap`, `kick_mocap`, `slash_mocap`, `sword_mocap`, `chop_mocap`
  - world, care — `push_mocap`, `pickup_mocap`, `kneel_help_mocap`
  Measured like the hand-keyed ones (idle -> clip -> idle): planted-foot drift 0.00 mm on all 38, nothing under the ground in the clips
  themselves (a get-up tested from a standing idle shows the blend, not the clip).
- More tools: `--brief <files…>` (one line per file: length, travel, pelvis height every 0.5 s — finds falls, ducks, kneels) and
  `--brief … --limbs` (fastest wrist / ankle per 0.5 s — finds strikes). `"backward": true` for a gait that travels against its facing;
  `"cycleDur": [min, max]` narrows the cycle search (runs: `[0.4, 0.95]`).
- Not there yet: strafes (the core has no sideways travel), fingers / wrists from mocap, two-actor moves (pull, carry: both sides exist
  in CMU as subject A / B), and no clip of a person being shot — the head-shot falls stay hand-keyed.
- The pelvis of a retargeted pose is the middle of the source's two HIP JOINTS (its root joint sits higher: used as the pelvis it
  kept every leg overstretched and the knees popped); a foot counts as standing only while it is flat (not once the heel lifts).
- Test stage `episodes/_h3_mocap_reel/` (38.5 s, written by `node pipeline/h3/mocap-reel.mjs`): a scout (look around -> sneak -> duck ->
  scared -> back away -> falls backward -> gets up -> limps off), a brawl (punch -> kick -> knocked down -> gets up -> punch combo),
  a parade of eight gaits. `motion-check.mjs` on it: planted drift 0.00 mm, 7 pops (drunk gait).
- The clip library is loaded by the director only for a scene that uses a clip (`motion` block or track action `"clip"`).
- **Regression check and GPU load**: `_h3_cast_showcase` compared with its reference shows single pixels off by one level, at places
  that change from run to run, whenever something else animates on the GPU (a viewer tab that plays). That is capture noise, not a code
  change: close or pause the viewer tabs and repeat (3 / 3 identical on 2026-12-09) before suspecting the engine.

**Two bodies that touch — `reach` (2026-12-09)** — a hand or a foot goes to a point of the world or of ANOTHER actor's body and
stays on it: grabs, pushes, a punch or kick that lands, a second hand on a handle, an arm round a shoulder.
- `motion.reach: [{ t0, t1, limb: "handL" | "handR" | "footL" | "footR", target: { actor, point, offset, frame } | [x, y, z], fade,
  fadeOut, weight, surface, lean, hand, freezeAt, push }]`. Points: `head chest pelvis neck shoulderL/R elbowL/R handL/R kneeL/R
  footL/R`. `offset` is in the other actor's own frame (x = its left, z = its front) or, with `frame: "joint"`, in a held hand's frame
  (a second hand on a bat: +z runs along it). The hand stops at the skin (`surface`, default by point), the torso leans in when the
  arm is too short (`lean`), `hand` = hand shape while it holds.
- A shove: `freezeAt` (the spot stays where it was — the palms do not chase a body that flies off) + `push: { t, dist, dur }` (the
  spot moves away from the one who pushes, so the arms extend INTO the shove); start the pushed one's fall about 0.1 s before `push.t`.
- The other body is read WITHOUT its own reaches (two actors may hold each other, no recursion) — still a pure function of t.
- `scene.json → contacts` writes reaches (and hit reactions) from one line each:
  `{ kind: "strike", t, by, limb, on, point, strength, side, lead }` (the limb lands at t, the struck one gets a hit from that side)
  and `{ kind: "hold", t0, t1, by, limb, on, point, offset, frame, hand, release, push }`.
- Mocap strikes say when and with what they land: an import entry with `"facing": "strike"` turns the clip so the blow goes along the
  root's front and stores `clip.strike = { u, limb }` (+ a `strike` event) — a stage computes the hit time from it.
- `motion-check.mjs` reports the **contact gap**: how far the hand / foot stays from the spot while it holds.
- Also new: segment option `match: 0.3` (a one-shot may start up to that share into itself, at the sample closest to the pose it takes
  over from — a compile-time search); `cast.json → "melee": "bat" | "pipe" | "machete"` (motion-props, in the right fist) with the
  upper clip `melee_ready`; a pinned gait foot is let go when its leg would lock straight (3-D reach), and stays free for the rest of
  that stance.
- Test stage `episodes/_h3_contact_test/` (27.5 s, `node pipeline/h3/motion-contact.mjs`): lunge -> face to the face, hands on the
  shoulders -> both palms on the chest -> shove -> down; a two-handed bat blow on the head; a wounded walker supported by a helper; a
  person on the ground and the dead going for the nearest part (the legs).

**The dead bite — `bite` (owner rule 2026-12-09)** — a zombie that reaches a person is there to BITE, not to push or hold: its face
always strains toward the prey (hand, arm or face of someone standing; the NEAREST part — face, arm, leg, belly — of someone on the
ground), its hands grab and cling, and it never lunges in with its head down.
- `motion.bite: [{ t0, t1, target: { actor, point: "nearest" | "head" | "handL" | … }, fade, crouch }]`, or one line in `scene.contacts`:
  `{ kind: "bite", t0, t1, by, on, point, hands: [pointForLeftHand, pointForRightHand] | "nearest" | false, handsFrom }` (bite + the two grabbing hands).
- What it does, before the feet are pinned: the hips keep a torso's length from the bite (closer and the head would shoot past it) and
  sink for a low target; the torso leans along the line hips -> bite so the head leads; the face stops at the prey's skin, coming from
  its own side and level with it; in step 5 the head turns onto the prey (it may crane far up out of a leaning torso); the mouth is
  open on the way in and snaps once the face is within half a metre. "nearest" is a soft choice between the prey's head, hands, feet
  and belly — it glides from one part to the next, it never jumps.
- `z_lunge_bite` lands upright behind its face now (the old end pose bowed).
- `motion-check.mjs`: per biter "face to the prey" (distance, and how many degrees the face looks away from it at most), and per pair of
  actors "bodies inside each other" (torso / head spheres).
- A held weapon lands with its END: reach / strike option `tip: [0, 0, 0.55]` — the hand stops a weapon's length short and the wrist
  lays the weapon on the spot.

**Two bodies never share a place — keep-apart, and who sees whom (2026-12-09, on by default for scene tracks)**
- *Keep-apart* (`evalTrack` step 1c, before the feet are pinned): the torso and head spheres of every other motion actor within
  1.6 m push this body's pelvis sideways (over a body that rests on the ground also upward) until they only touch; the skin is soft
  (it starts to give 4 cm before the touch — no jolt at the meeting). A body that rests on the ground (`groundK`) is not moved; the
  others go round it. A reach's lean stops where the chest or the head would enter the other body. `scene.apart: false` or
  `motion.apart: false` switches it off (a carried body, a pile).
- *Who sees whom* — two actors may hold each other, so reading "the other body" is ordered and never circular. Three levels per
  actor and time: **bare** (no reaches, no bite, no keep-apart) -> **provisional** (its reaches worked out against everyone's bare
  body) -> **final**. An actor sees the FINAL body of everyone before it in the order and the PROVISIONAL body of everyone after it.
  Order: the dead first, the living after them (the living put their hands exactly on the body that comes at them and lean away
  from it; the dead grab the arms that push them); `motion.rank` overrides. Results are remembered per (actor, level, time), so a
  frame costs at most three evaluations per actor.
- *Share of an overlap*: all of it against a final or a resting body, half against a provisional one (it will give way too), all of
  it again for the one that drives in (a biter stops at the skin by itself).
- *Reach points added*: `armL` / `armR` = the spot of that arm (shoulder - elbow - hand) that lies about two thirds of an arm's
  length from the reaching shoulder — a soft choice that glides along the arm (a grab takes the arm where it can get it; with two
  big heads touching, shoulders and chest are out of reach). `nearest` on a hand of a biter = beside the spot it bites.
  A sole stops at the skin too (foot reaches).
- *Both hands on one handle*: a reach onto the actor's OWN hand (`target: { actor: <itself>, point: "handR", offset, frame: "joint" }`)
  is solved last, against the body as it is by then (after the strike's own reach), and where that arm would be too short the
  other hand comes in toward its shoulder (soft limit from 82 % of the arm's length) — the second hand never leaves the handle.
- `bite` contact: `hands` default = the arms of a prey on its feet, `"nearest"` (both hands at the spot it bites) for a prey that is
  down; `handsFrom` starts the grab later than the bite (after the landing of a leap). A `nearest` bite follows where the part has
  been over the last 0.3 s (a kicking leg does not throw the biter about); knees count as parts.
- Segment option `by: [dx, dz]` = a move from wherever the segment starts (a body that crawls on from where it fell).
- A foot that a change of stance (a crossfade of two standing poses) carries along the ground is lifted, not dragged.
- New clips: `hold_off` (braced, leaning AWAY, arms forward — the base under a `hold` on something that bites) and
  `ground_kick_back` (on the back, on the elbows, kicking and pushing itself away; a cycle that travels against its facing, events
  `kick_L` / `kick_R` — a stage turns them into `strike` contacts with `limb: "footL" | "footR"`).
- Hand shapes are separate models (no finger joints): a change of shape cannot be blended, so the new shape comes in at 84 % size
  and settles over three frames (`fig.setHands(want, settle)`, motion actors only).
- `motion-check.mjs`: the contact gap is now measured against the other body AS DRAWN (its final pose), a hand that has let go
  (a shove) no longer counts, and a shove counts as an impact for the one who shoves.
- Mocap importer: every gait loop closes exactly on every channel (what is left between u = 1 and u = 0 after the per-channel
  closing — the pelvis against the travelling root — is spread over the cycle); `smooth: <passes>` on an entry smooths a source cycle
  with a jerk in it round the loop (`run_careful_mocap`: 3). `node pipeline/h3/motion-seams.mjs`: seam step against the steps
  inside the cycle — all 15 mocap gaits are inside or within 12 % of their own fastest in-cycle step.

**Combat system — one line per blow (2026-12-09)** — `scene.contacts`:
`{ kind: "attack", t, by, on, move, point, result, fall, after, gap, rate, strength }` — `t` is the moment the blow LANDS.
- The attacker gets the attack clip timed so that its `strike` falls on `t`, steps in (or back) to the clip's own `range` of the
  target point and faces it; an upper-body stance (a weapon held ready) lets go for the blow and returns after it; a second attack
  may start before the first one's recover (a chain). The blow lands through the `strike` reach — hand, foot, or the END of the
  weapon (`tip`). The one who is hit gets a hit reaction and, by `result`, its clip: **a weapon blow to the head kills
  (`z_dead_back`), a blow to the body only knocks down or staggers** (owner rule; `result` / `fall` override). A kill ends that
  actor's later segments and whatever it held or bit.
- Attack clips live in `clips/combat.js`, **hand-keyed for this rig** — a head 45 cm across on a short body: motion-captured
  swings drag the hands through the head and twist the spine (the first bat scene). Each carries `strike { u, limb, tip, both }`,
  `range` (root to target centre, figure metres), `level` (high / mid / low) and a step in its root motion. Now: `bat_overhead`,
  `bat_side`, `bat_down` (a target on the ground), `shove`; for the dead `z_grapple` (it surges against the arms that hold it) and
  `z_knockoff_crouch` (thrown onto its back from a crouch — it does not stand up first).
- Segment targets that follow another body: `to: { actor, point, gap, at }` (a gait walks to `gap` metres short of it; a clip with a
  step has the step scaled, also backward) and `face: { actor, at }`. The scene is then compiled in three passes — a track sees the
  others as the pass before left them, never a circle. A blow that cannot reach its range is reported once
  (`[H3 motion] … cannot reach its range`).
- `hold` contact option `strut: true | <0..1>`: the holding arm is a strut — the held spot cannot come closer to the holder's
  shoulder than most of the arm (the clinch: both palms on the head that snaps at him, the face strains and does not get there).
- Evaluation levels are four now: bare (nothing) -> raw (its bite, no reaches) -> provisional -> final; the hands that push a biter
  find it where the bite has put it.
- A hand or a free foot is pushed out of another body's torso / head (step 3c); hand reaches keep the elbow down and outward (no flip).
- Judging a move without the browser: `node pipeline/h3/motion-strip.mjs <clip> [--weapon bat --grip --target dist,height]` draws
  the skeleton from the side and the front at N moments (`motion_strip.py`, Pillow).
- **Wave 1 of the move list (same day)** — clips: `clips/combat.js` builder `attack({ family, blow, level, range, tip, wind, hit, follow })`
  + the bat family complete (`bat_backhand`, `bat_thrust`, `bat_low`), the blade family (machete, one hand: `blade_cut_side` /
  `_cut_down` / `_thrust` / `_floor`), the knife family (`knife_thrust` / `_up` / `_icepick` — reverse grip, the prop turns in the
  fist / `_slash` / `_floor`), kicks (`kick_front`, `kick_push`); `clips/zombie-combat.js`: `z_claw_high`, `z_claw_swipe`,
  `z_lunge_low`, `z_pounce_floor` (stays crouched over the body), `z_grab_back`, and the falls `z_dead_spin` / `_thrown` / `_fold` /
  `_fwd` / `_knees`, `z_dead_still` (killed where it lies).
- **The picker**: `move: "auto"` (or no `move`) takes a blow of the attacker's FAMILY (`cast.melee`: bat / pipe -> "bat", machete
  -> "blade", knife -> "knife", none -> "unarmed", a zombie -> "zombie") at the LEVEL of the target point when the blow lands
  (floor < 0.32 m, low < 0.62, mid < 1.12, high), never the `blow` kind it struck before, by preference one that flows on
  (side -> back, down -> side …). A kill's fall is picked by the kind of blow (`fallFor` on the fall clips) and is never the fall
  before it. A weapon is held in its ready stance by itself and a long one with both hands (`motion.upper: []` / `grip: false` = no).
- **Run-up**: a target further than twice the step that is in the blow -> the attacker runs up first (`approach: false | "<gait>"`).
  A stage says who strikes whom when; it does not count metres.
- **Settling**: scenes with moves that go to other bodies are compiled in passes until no root moves any more (at most 24; only the
  tracks whose targets moved are compiled again). Two actors that each go to the other never settle — the compile says so.
- Stage `episodes/_h3_combat_test/` (`pipeline/h3/motion-combat.mjs`): bat x3 dead, machete x3, knife x2 + bare hands, the dead on the living.
- **A fight is continuous (owner rule 2026-12-09: the dead never run up and stand waiting to be hit — the swing starts while they
  still charge)**:
  - `t: "meet"` on an `attack` — the blow lands the moment the two are in range of each other (the attacker where it is when the
    blow starts, the other where it is when it lands). `dt` = at the earliest that long after this attacker's blow before (a
    chain, default 0.55 s), `from` = not before. A target that is DOWN or never comes is gone after (`chase: false` = it waits).
  - gait option `through: true` = a charge: it does not slow toward its goal; segments with `impact: true` (the fall, the stagger,
    the knockdown the combat system inserts) are hard moments — the root smoothing never reaches across them (it used to slow a
    runner down BEFORE the blow that kills it).
  - a body blow that only staggers plays `z_stagger_back` and the dead comes on again; a knockdown is followed by default by a
    get-up after 1.6 s and the same charge again (`then: [...]` overrides, `then: []` = it stays down).
  - other contacts may hang on a blow: `t0: "@<attack id>+0.1"`.
  - the estimates the expansion needs (meet time, level, run-up) come from rough single-actor compiles: `lite` (moves go at where
    the log says the others stood) and `alone` (moves go at the others' `lite` tracks).
- **Two hands on one handle**: reach option `grip: <metres along the handle>` — the second FIST (not its wrist) sits on the handle's
  own line, the hand takes the other hand's orientation (the mirrored hand closes round it from the other side); automatic for
  `cast.melee` bat / pipe. The handle runs 0.16 below the right fist now. Check grips on a close-up:
  `node pipeline/h3/motion-closeup.mjs <episode> --actor <id> --part handR --at "t1,t2"` -> `episodes/_h3_closeup/`.
- **The fall system (2026-12-09) — every way down, by CAUSE x ZONE x DIRECTION** (`clips/falls.js`, `goDown` / `pickFallClip` in
  `compileSceneTracks`). One line per fall: `scene.contacts: { kind: "fall", t, actor, cause, zone, from, dir, kill, then, land, to }`.
  - `cause`: shot | melee | push | vehicle | blast | trip | height · `zone`: head | torso | leg · `from`: `{ actor }` or `[x, z]` — where
    the hit comes FROM. The body falls AWAY from it, by quarters of its own facing: from the front -> onto its back, from behind ->
    onto its front, from its left -> to its right, from its right -> to its left (`dir` says it outright). It turns into its fall.
  - `kill` (default: the dead with zone "head" — owner rule: only a head hit kills the dead) closes the eyes and lets the hands go
    limp on the segment (`expr` / `hands` on a segment override the clip's tags); the clips themselves serve both. One that is not
    killed gets up by itself after 1.6 s — `z_getup_back` or `z_getup_front` by how the fall `ends` — and takes up what it was
    doing (`then: [...]` overrides, `then: []` = stays down). One that already lies does not fall again (`z_dead_still`).
  - Every fall clip carries `fall: { dir, zones, causes, ends, rank, side }`; `rank` may differ by cause (a SHOT in the belly folds
    it — `z_gut_fold` —, a BLOW in the body throws it back). No two falls in a row are the same.
  - Clips: back `z_dead_back` / `_spin` / `_thrown`, `z_knockdown_back`, `z_gut_fold`, `z_sweep_back` (legs taken from under it),
    `z_vehicle_back` (thrown 4 m) · front `z_dead_fwd` / `_crumple` / `_fold`, `z_knockdown_fwd`, `z_leg_out_r` / `_l` (a leg shot
    from under it), `z_thrown_fwd` · sides `z_dead_side_r` / `_l`, `z_dead_knees`, `z_knockdown_side_r` / `_l` · get-ups
    `z_getup_back`, `z_getup_front`. Left twins are mirrored (`mirrorClip`); **every fall has a twin for the living** from the
    living stance (`fall_back`, `fall_side_l`, `knockdown_fwd`, `gut_fold`, `leg_out_r`, `vehicle_back`, `getup_front` … — `livingTwin`).
  - **Height**: the root has a `y` now — `start.y`, a segment's `y` (it stands on something that high), a segment with
    `drop: { to }` (it comes down as a stone falls, pure in t). `cause: "height"` puts the body in the air (`z_fall_air` / `fall_air`)
    until the ground, then lands it: `land: "front" | "back"` (`z_land_front` / `_back` + twins) or, the living only, `"feet"`
    (`land_feet`). The blob shadow stays on the ground below.
  - An `attack` uses the same system for the one it hits (hit from the side or from behind: the directional falls; a low blow at
    the legs from the front: `z_sweep_back`).
  - Stage `episodes/_h3_fall_test/` (`pipeline/h3/motion-falls.mjs`): 7 shot scenarios, sweep, side blow, thrown both ways, 4 drops.
  - NOT there yet: falls steered off a pile, a wall slump, a fall THROUGH something (glass, a roof), a vehicle that turns.
- **Hazards (2026-12-09): the things that do the hitting — vehicles, a leg shot that leaves a crawler, stairs, a rail**
  (stage `episodes/_h3_hazard_test/`, `pipeline/h3/motion-hazards.mjs`).
  - **Vehicles** (`engine/motion-vehicle.js`, drawn by the director): `scene.vehicles: [{ id, type: "car" | "van" | "pickup",
    color, ease, path: [{ t, pos: [x, z] }, …] }]` — a simple box model (body, cabin, glass bands, bumpers, lamps, wheels) on a
    path that is a pure function of t (`vehicleAt(spec, t)` -> x, z, yaw, speed); `ease: "brake"` eases the LAST leg to a stop.
    A fall with `from: { vehicle: id }` and NO `t` happens the moment the front of that vehicle reaches the body; `cause:
    "vehicle"` is implied. The body is thrown the way the vehicle travels, as far as its speed says (throw x speed / 8 m/s,
    0.5–1.6): hit from the front -> `z_vehicle_back`, from behind -> `z_thrown_fwd`, side-on -> `z_knockdown_side_*` thrown far.
    STAGE RULE: the driver brakes on the hit — a path knot AT the hit, then a `brake` leg shorter than the throw (≈ 2.5 m at
    9 m/s), or the bumper ends on the body it threw. The vehicle is not a collider: nobody walks round it, it is not ground.
  - **Crawling on after a leg hit**: one of the dead that loses a leg and is not killed does not get up — it CRAWLS on after
    what it was after (`z_crawl`, 0.5 m/s, toward the same `to: { actor }`), or, if it was going nowhere, lies propped on an arm
    and claws (`z_prone_reach`). Killed where it crawls -> `z_dead_still_front` (on its back: `z_dead_still`). `then: [...]`
    overrides. (Core fix with it: a rest clip that cuts a gait before it arrives starts at its own `t0` — it used to wait for
    the arrival that never came.)
  - **Stairs**: `{ kind: "fall", t, actor, cause: "stairs", toPos: [x, z], toY }` — `z_stairs_tumble` / `stairs_tumble` (one and
    a half turns, head over heels, 2.1 s) while the root comes down the slope (segment `ramp: { to, over }`); the actor starts
    on the landing with `start.y`. The get-up waits for the fall to end (max(1.6 s, fall + 0.25)).
  - **A rail** (waist high): `cause: "rail"`, `from` = where the push comes from (pushed from the front -> over BACKWARD,
    `dir: "front"` or a push from behind -> over FORWARD), `to` = the height of the ground on the far side (a balcony: lower).
    Two clips each way: over it (`z_over_rail_back` / `_fwd`, the hips stop on the rail, the body goes on, head down), the drop
    if the far side is lower (segment `drop: { to, after }`), and the landing (`z_rail_land_front` / `_back`): it comes down
    on its head and topples away from the rail — backward over the rail ends PRONE, forward ends SUPINE, the head toward the
    rail. STAGE RULE: the body stands ~0.4 m in front of the rail (the clips travel 0.8 m over it + 1.05 m in the landing).
  - Every clip above has its twin for the living (`stairs_tumble`, `over_rail_back`, …) except the crawl (the dead only).
  - Limits: steps are not ground (the tumble follows a straight ramp and crosses the step edges); rail and vehicle are not
    colliders (the stage puts the body where the clip expects them); a crawler's hands are not pinned (they slide a little as
    it hauls); a vehicle only drives straight legs (no turn, no skid, no suspension, the wheels do not spin) — lifted by wave 6a
    below for a vehicle with a `model` and `curve: true`.
- **Wave 6a (2026-12-10): vehicles you ride — City Kit models, turning paths, riders on the seats, hands on the wheel**
  (moves roadmap rows 39–40; stage `episodes/_h3_wave6_vehicles/`, `node pipeline/h3/motion-wave6-vehicles.mjs [--probe]`).
  - **The model**: `scene.vehicles[]` gets `model: "car" | { id, variant, state, seed }` (any vehicle of `channel/atlas/kit/
    items.json`: car, van, pickup, truck, bus, emergency, motorbike). `engine/vehicle-geo.js` builds its geometry from the code
    model (anchors, joints, bbox, wheel radius / base, the steering-wheel rim measured from its mesh) — `await prepareVehicles(
    scene, kitBase)` before `compileSceneTracks` (the director and `motion-check.mjs` do it; kit.mjs is only loaded then). The
    director draws it through `engine/items.js` (`makeItem`); `build.mjs` copies the kit when a scene has a model vehicle.
    Size: `scale`, default `VEHICLE_SCALE` (car 1.16 — at the kit's real size a seated figure's 45 cm head meets the roof and
    its knees the wheel). Without `model` the old boxes are drawn exactly as before.
  - **Turning paths** (`curve: true`): straight runs between the `path` points, each corner rounded `round` m back along both
    runs (cubic Bézier, curvature 0 where it meets the runs; key `round` overrides; a key on the straight between its
    neighbours is a pass-through — it times the drive, e.g. a brake right after a hit, and does not shrink the corners); distance(t) = a monotone cubic through the
    keys (`v` = a key's speed; `ease` start / brake / smooth = from rest / to a stop / both); `stop: true` = a cusp, `reverse:
    [[t0, t1]]` = legs driven backwards (the body faces against the travel). Tables at 120 Hz, still a pure function of t:
    `vehicleAt` -> x, z, yaw, speed, vel (signed), dist, steer (bicycle model from the curvature, ±35°, smoothed both ways),
    roll (out of a turn) and pitch (brake dive / squat), ≤ 2°. The fall search times a hit on the curve by the model's bumper
    and width (`vehicleHalfLength` / `vehicleHalfReach`).
  - **Joints** (`applyVehicle`): `steer_fl/_fr` (motorbike `steer`) = the steering, `steering_wheel` = −steer × `STEER_RATIO`
    3.5 (± ≈ 120°: a real ratio would need hand-over-hand), `wheel_*` spin by the signed distance; any joint can be keyed:
    `joints: { door_fl: [[t, deg], …] }` (eased between keys; a key list for the steering overrides it).
  - **Riders**: `motion.ride: [{ t0, t1, vehicle, seat: "seat_driver" | "seat_front" | "seat_rear_l" …, offset, sway }]`
    (motion-carry.js): the pelvis sits at the seat anchor + `SEAT_OFFSET` (model metres: 3 cm up, 13 cm back to the backrest),
    the body takes the vehicle's whole frame (yaw, roll, pitch), the root follows the seat (blob shadow, others' checks), the
    upper body sways out of turns and lurches on brake / throttle a beat late (`sway`, 0 = off). No foot contacts: the feet
    ride with the car. Hands on the wheel: `reach` targets `{ vehicle, point: "wheel_l" | "wheel_r" }` (the rim at ten to two,
    turning with the wheel up to ±45°, then the rim slides through the hands — further round a hand drops behind the dash) or `wheel@<deg>` / any anchor; the
    elbow-pole memory reads where the spot WAS at earlier steps (a spot on a moving car).
  - **Clips** (`clips/vehicles.js`): `sit_drive` (car seat legs, both hands forward, eyes on the road), `sit_ride` (a passenger:
    hands on the thighs, looks out), `sit_drive_back` (backing up: looks over the right shoulder, hands stay on the wheel). The legs are fitted to the kit car: thighs up ≈ 20°, knees splayed past the rim, shins
    almost upright so the feet go under the dash.
  - **Filming it**: the wheel sits low behind the dash — the hands read through the DRIVER'S SIDE WINDOW from a little above
    (`frame: { on: driver, size: 3.2, from: <the inside of the turn>, height: 2.9 }, follow: "pan"`), not through the windscreen.
  - **Seat gate**: `motion-wave6-vehicles.mjs --probe` — head under the roof, hands on the rim (≤ 2 cm), knees clear of the rim
    over the whole stage (`HEAD_ROOF` / `HAND_OFF` / `KNEE_RIM`).
  - Not yet (waves 6b–6e): getting in / out (the ride starts at t0 already seated — car doors: wave 6b below), the high seats, two-wheelers (the motorbike
    model loads, but no lean and no rider clip), fights from a vehicle; the pickup / van kit models put the driver on −x (the
    car on +x) and have no steering-wheel joint.
- **Wave 6b (2026-12-10): getting in and out of a car door** (moves roadmap row 37; stage `episodes/_h3_wave6b_board/`,
  `node pipeline/h3/motion-wave6b-board.mjs [--probe]`).
  - **Writing it**: `motion.board: [{ t, vehicle, door: "fl" | "fr" | "rl" | "rr", seat, how: "walk" | "dive", then, wheel }]`
    and `motion.alight: [{ t, how: "step" | "quick", shut }]` (vehicle / door default to the last board). The actor walks to
    the door first: a walk `to: { vehicle, point: "board_fl" }` (a vehicle point where the vehicle is at the arrival; a walk
    whose next segment is a board comes to rest). `engine/motion-board.js` expands each event, inside `compileSceneTracks`, into
    the clip segment, the ride and the reaches; the scene JSON is not changed.
  - **Board** (`car_get_in`, 2.6 s): the near hand on the outside handle, the door swings to `geo.doors[d].open` (55°, or the
    model's max), a step into the opening with its back to the seat (the segment's `rootPlan`: a root path in world points,
    baked into its own copy of the clip's root keys), sits on the seat's edge facing out, the legs swing in while the ride's
    `path` turns it to face forward onto the seat, leans out and pulls the door shut by the inside pull (the slam speeds up
    into the frame: door key ease `"in"`). Then `sit_drive` (the driver, with the hands on `wheel_l` / `wheel_r` until it gets
    out) or `sit_ride`, unless the stage writes its own segment by then. `how: "dive"` = `car_dive_in` (1.6 s): yanks it open,
    goes in head first, slams it.
  - **Alight** (`car_get_out`, 2.5 s): the near hand off the wheel first, the inside pull, the door opens, the legs swing out,
    it stands up in the opening, steps out of the door's arc to `shut_<door>` (beside the open door's far end) and pushes it
    shut by its far end (from there it stands on the door's inner side: the hand on `edge_<door>`). `how: "quick"` = ×1.6, the door left open, it stands in the opening. The stage writes the walk away.
  - **Seat side**: the clips are authored for a door hinged on the LEFT of one who faces the car (the kit car's left doors);
    a door on the other side uses the mirrored twin `_m` (`mirrorClip`), picked from the hinge's side. Default seat by door:
    fl -> seat_driver, fr -> seat_front, rl / rr -> seat_rear_l / _r. The pickup / van / truck models put the driver's door on
    −x: they get the mirrored clip by themselves.
  - **Doors** (`vehicle-geo.js` `geo.doors`): every vertical-hinge `door_f*` / `door_r*` measured from its own mesh (leaf
    length, bottom / top, outer / inner face); vehicle points that swing with the door: `handle_<d>` (outside, near the far
    end), `pull_<d>` (inside, near the hinge — reachable from the seat with the door open), `edge_<d>` / `rim_<d>` (the
    panel's inner / outer face at its far end, under the window: held from inside / a hand from outside); on the ground: `board_<d>` (behind the door, outside its arc), `shut_<d>` (beside the open door's far end). The
    door keys come from the engine (`setAutoJoint`, several actors on one door are time-merged) unless the stage keys that
    door in `joints` itself. Joint keys may carry an ease: `[t, deg, "in" | "out" | "linear"]`.
  - **The ride's path** (motion-carry.js): a vehicle ride takes `path: [{ t, pos: [x, y, z] (model metres, added to the
    seat), yaw (added), lead }]` — `lead` = how far ahead of the pelvis the feet are in that pose, so the root tables stand
    where the feet stand and the hand-off ground <-> seat has no jump (the gap a board steps into is computed from the seat:
    seat + `SEAT_OFFSET` + the edge + `lead`). `point: "root"` (no seat offset) = a body standing ON a vehicle floor —
    the groundwork of `stand_ride` (6b-2).
  - A parked vehicle: `path: [{ t: 0, pos }]` (one point) + `yaw` stands it there (before, a one-point curve path stood it at
    the origin).
  - **Board gate**: `motion-wave6b-board.mjs --probe` — every held hand on its door point / the wheel (≤ 3 cm, `HAND_OFF`),
    no body point through an open door leaf (`THROUGH_DOOR`), the head under the roof once inside (`HEAD_ROOF`).
  - **6b-2 (2026-12-10): the high places** (moves roadmap rows 38 + 40; stage `episodes/_h3_wave6b_climb/`,
    `node pipeline/h3/motion-wave6b-climb.mjs [--probe]`). The same `board` / `alight`:
    - **A high cab door** (its sill `yMin` × the vehicle's scale > 0.6 m: the box truck, the fire engine) picks
      `cab_climb_in` (3.6 s, `_m` mirrored by the hinge side): the hand on the low outside handle, the door opens to 68°,
      it faces the cab at `climb_<d>` (opposite the step), the hands on the frame's grab points `grab_<d>` (by the hinge) /
      `grab2_<d>` (the opening's rear post), the leading foot on the step `tread_<d>` (a foot reach), up onto the cab floor, pulls
      the door shut from the doorway (`CAB_PULL`: sitting, the open door is out of reach), sits. The way out =
      `cab_climb_out` — the whole plan played backwards (down the step facing the cab, the door shut at the end).
    - **The pickup's bed**: `board: [{ t, vehicle, onto: "bed", spot, hold }]` = `bed_climb` (4.2 s): from `tail_board`
      (behind the shut tailgate) both hands on its top, the tailgate drops to 90° (`geo.tailgate`, keys by the engine), hands
      on the bed floor inside the hinge, a push-hop (`HOP`: one knee drives up, the other leg pushes off) onto the tailgate — the knee's shin flat on it — both knees, stands, two steps up the bed, then
      `stand_ride` with both hands on the back edge of the cab roof (`geo.roofBack`, found from the body) until it gets out.
      `spot: [x, z]` (bed metres) moves where it stands, `hold: false` = no hands on the roof. Out = `bed_climb_out`: back
      down the bed, over the tailgate, and it lifts the tailgate shut.
    - **Floor rides**: the climbs are a floor ride (`point: "root"` — the soles on the step / tailgate / floor; the figure
      lifted an ankle height, as the foot plant stands it on the ground) with the seat ride on top (`layer: 1` — a ride
      drawn over the lower layers whatever its start). Their ground keys sit an ankle height lower and hold until the last
      planted foot leaves (`off`): a root that rises under a planted foot sinks the pelvis, then pops.
    - **Reversed clips**: `reverseClip(clip, name, label)` (clips/vehicles.js) plays a clip backwards — keys, eases (in <->
      out), contacts, hand/expression tags, events (door_open <-> door_shut, sit <-> stand, tailgate_down -> _up).
    - **Vehicle points** added: `climb_ / tread_ / grab_ / grab2_<d>` (body-fixed), `gate_px` / `gate_nx` (the tailgate's
      top corners, turning with it), `tail_board`; any point + an offset in model metres: `"bed+0.3,1.01,1.04"`.
    - **A wide cab** (the seat > 0.38 m in from the door: the pickup, 0.395; the car is 0.358): getting in, the hand on the door's edge draws it in to
      32° while it sits, and its inside pull sits nearer the seat — the pull stays within reach.
    - **Settling**: a vehicle path's tables run 1.5 s past the last point, standing — the brake dive / roll settle back to
      level once it has stopped (before, the last sample's dive stayed on: a parked pickup's tail 8 cm up).
    - **Climb gate**: `motion-wave6b-climb.mjs --probe` — held hands / feet on their points (≤ 3 cm), no body point through an
      open door leaf, the head under the cab roof, the feet on the bed floor while it rides standing (± 3 cm).
  - **6c (2026-12-10): two wheels** (moves roadmap rows 41–43; stage `episodes/_h3_wave6c_bikes/`,
    `node pipeline/h3/motion-wave6c-bikes.mjs [--probe]`). The kit's `motorbike` family (cruiser, dirt, street, scooter,
    bicycle), `motion-vehicle.js` `TWO_WHEEL(spec)`:
    - **The machine**: leans INTO a turn (`atan(v² κ / g)`, ±42°, instead of a car's roll out of it), leans over onto its
      kickstand (9° with `stand` down), plus the engine's `_lean` keys (degrees, + = its left: a foot put down at a stop).
      The grips `grip_bar_l/r` turn with the bars (the `steer` joint); a bicycle's chainring, cranks and pedals turn
      together (`crank` joint, added to `channel/atlas/kit/models/motorbike.mjs`, one turn per 2.6 wheel turns) and
      `pedal_l/r` = the `foot_l/r` points turned with it.
    - **Getting on** (`board: [{ t, vehicle }]` on a two-wheeler = `bike_mount`, 2.4 s, from its LEFT): walk to `mount_l`
      (beside it, the near grip an arm's length ahead), the near hand on its grip, the machine pulled upright (the stand
      folds) and tipped a few degrees toward the rider, the right leg goes up behind and over the seat (the root goes across), the far hand takes its grip as the body
      leans over, stands astride, the seat ride takes the pelvis onto the seat (`BIKE_OFFSET` [0, 0.05, 0.05]). Getting off
      (`alight`) = `bike_dismount`, the plan played backwards (the stand goes down at the end). The rider leans WITH the
      machine (the ride follows its whole frame; `sway: 0`).
    - **The pillion**: `board: [{ t, vehicle, seat: "seat_pillion", hold: "<rider>" }]` (only the cruiser has one) — the
      same mount from `mount_pillion`, the hands round the rider's waist (reaches to its pelvis, offsets ±0.15 m), the feet
      up by the swingarm (`pillion_l/r`: no pegs on the models yet), `pillion_ride`.
    - **The feet** (written by the engine, `bikeFeet`): on the pegs `foot_l/r` (a bicycle: on the turning pedals) while it
      moves (> 0.7 m/s); at a stop the left foot steps down to `ground_l` (beside the seat, on the ground however it leans)
      and the machine leans onto it — 6° on a low seat; a tall seat (dirt bike, bicycle) leans further (+45° per metre of
      seat over 0.72 m) and the rider slides toward the foot, forward off the saddle (the seat ride's `path`). Just astride,
      the left foot first steps (up, then down onto the spot).
    - **Riding clips**: `bike_ride`, `bike_tuck` (flat out), `bike_look_back` (over the right shoulder), `pillion_ride`.
    - **Reach `pole`**: a fixed elbow direction in the chest's frame (`motion-track.js` 3b) — the hands on the bars keep their
      elbows out and down whatever the lean / the look back do to the clip's own elbow (the carried pole flipped there).
      Reaches are solved in list order: one whose arm is short leans the torso in, so the far hand comes first.
    - **Bike gate**: `motion-wave6c-bikes.mjs --probe` — hands on the grips, feet on the pegs / pedals / the ground spot
      (≤ 3 cm), the pelvis on the seat + its path (≤ 3 cm).
  - **6c-2 (2026-12-10): stunts, the crash, getting on from the right** (roadmap rows 42–44; stage
    `episodes/_h3_wave6c_stunts/`, `node pipeline/h3/motion-wave6c-stunts.mjs [--probe]`). `engine/motion-bike.js`:
    a vehicle's `stunts: [...]` laid over its driven path INSIDE `vehicleAt` (so the frame, the seats, the rides, the reaches
    all follow; `vehicleFrame` now lifts `pos.y` by the place's `y`):
    - `{ kind: "skid", t0, t1, side: "right" | "left", angle: 35, release }` — the rear swings out to `side` about the front
      wheel's contact (the path should brake to a stop by t1); it stays at that angle (until `release`).
    - `{ kind: "wheelie", t0, t1, angle: 28 }` / `{ kind: "stoppie", t0, t1, angle: 14 }` — up about the rear / front wheel's
      contact (the frame goes up and along so that wheel stays on the ground), a small wobble while held.
    - `{ kind: "jump", t0, t1, h }` — a parabola from t0 to t1 (`h` default g T² / 8), nose up at the lip, level, a touch
      down for the landing; lifted so neither tyre goes into the ground. No ramp is drawn.
    - `{ kind: "crash", t, side: "left" | "right", mu: 0.9, spin: 0.6, riders: { <actor>: "lie" | "getup" } }` — it goes
      over onto `side` (78°, lifted by its lowest anchor: bar end / peg) and slides along the heading it had, slowing at
      μ g; the authored path after t is not used; the stand / `_lean` stop. Everyone on it is thrown (`motion-board.js`
      `bikeThrown`): seat ride, grips, pegs let go at t (0.2 s fade), `bike_thrown` (1.8 s: up off the seat, out over the
      bars head first, onto the front at 0.21, a bounce, the skid to 0.72, PRONE) on a root path from the seat the way it
      was going (flight 0.5 m + v · 0.42 s + skid v² / (2 · 0.55 g), angled away from the side it falls to — a pillion further out), then
      `getup_front` + `idle_alert` (or it lies: `riders.<id>: "lie"`). Later alight / board events of that machine are
      dropped (with a warning).
    - **From the right**: `board: [{ t, vehicle, side: "right" }]` — `bike_mount_r` / `bike_dismount_r` (mirrored, the left
      leg goes over), `mount_r` / `mount_pillion_r`, the far hand first, the tip toward the rider negative; the alight keeps
      the side it got on from unless it says otherwise.
    - **The swing over the seat** (owner review of 6c: the leg went through the seat): the body bends forward over the bars
      and the leg kicks up behind (hip extended) before it goes over; standing astride the root is still a quarter of the
      way toward the side it came from (the planted foot stays in reach; the seat ride takes the pelvis over); the swung
      leg is not planted again (the engine's reach takes it). A tall seat (over 0.72 m) stands further out (+0.35 m per
      metre) and tips the machine further toward the rider (6° + 40° per metre). The pillion: `pillion_mount` /
      `pillion_dismount` (bent less — its chest would go into the rider's back), `mount_pillion` 0.2 m ahead of the front of
      its seat (the leg goes over the seat more than the backrest), the hands round the waist with a `pole` (elbows out). Riders
      of one vehicle no longer step round each other (`rideFilter` pairs them: a pillion's leg over the seat behind the
      rider pushed the rider's pelvis).
    - **Stunt gate**: `motion-wave6c-stunts.mjs --probe` (the same limb / seat checks as the bike gate) + motion-check.
  - **6c-2 pass 2 (2026-12-10, owner: "Khắc phục các điểm yếu còn lại")**:
    - **Off the peg**: a tall seat (over 0.85 m: dirt bike, bicycle), a seat with a pillion seat + backrest behind it
      (the cruiser) and the pillion itself are mounted off the near peg / pedal (`bike_mount_peg[_r]` /
      `bike_dismount_peg[_r]`, `pillion_mount_peg` / `pillion_dismount_peg`: both feet leave the ground at 0.3): the near
      foot reaches its `foot_l` / `pedal_l` / `pillion_l`, a pelvis ride (`motion-board.js`, PEG_LEG 0.76 m over the
      peg) lifts the body on it while the leg goes over, then hands over to the seat ride. The pillion's leg goes out to
      the side, nearly straight (not kicked back into the backrest), its pelvis kept back off the rider. Clearance of the
      swung leg over the machine top (+ 4 cm): dirt +5 cm (was −21), cruiser rider +4 / +4 (−18 / −2), pillion +13 / +13
      (−27 / −28), bicycle −4 / +6 (−23 / −23). Only a low plain seat (street, scooter) is still mounted from the ground.
    - **The ramp**: `jump.ramp: true | { len: 2.4, h: 0.5, w: 1.3 }` — a plywood kicker (`engine/bike-decor.js`) whose lip
      is where the rear tyre leaves at t0; the tyres climb its slope, the arc from the lip lands at t1 (`rampOf`, gravity
      solved to land on time), level to a touch nose-down. The rider stands up on the pegs over every jump (+0.2 m on the
      seat ride's path, knees taking the landing).
    - **Marks + dust** (`bike-decor.js`, hooked in `director.js` + `fx-scene.js`): the rear tyre's black streak through a
      skid, a short mark at a landing and under a stoppie's front; the crash's two grey scratches (bar end, peg) to where
      it stops; dust from the skid, the landing, the ramp lip, the crash; sparks along the slide. Ribbons at 12 mm over
      the ground, growing with t (draw range), not inked.
    - `bike_thrown` ends lying flat (legs down along the ground; the falls' PRONE had the shins up).
    - The gates skip a reach / seat ride while a later one of the same limb / point has taken over.
  - **6d (2026-12-10): fighting from vehicles** (roadmap rows 45–47; stage `episodes/_h3_wave6d_combat/`,
    `node pipeline/h3/motion-wave6d-combat.mjs --probe`):
    - **Blows from the seat (`clips/vehicle-combat.js`)**: `ride_strike_over` / `_under` / `_back` / `_thrust`, `ride_lance`
      (`lance` / `spear` / `pole` geometry in `motion-props.js`), `ride_punch`, and `ride_kick` (+ `_l` left-side mirrors via
      `mirrorCombatClip`). In `motion-track.js`, `riderAt` scans `t: "meet"` along the moving vehicle's seat trajectory, plays the
      blow on a partial layer (`clip.mask`) so the off-hand stays on wheel / handlebar (`releaseBoardLimbs` in `motion-board.js`,
      suppressing standing `clipGrip`), skips `hitStop` when `speed > 1.5 m/s`, and throws the struck zombie along vehicle travel.
    - **Shooting from seat / window / bed / hatch & crossbow**: `bike_pistol_aim` (`suppK: 0`, off-hand stays on bar),
      `pillion_longgun_aim` (auto-inserts `bike_duck` on motorbike `seat_driver` when aiming forward within ±1.15 rad),
      `car_window_aim_l` / `_r` (torso & pistol extend outside door sills), `bed_shoot_aim`, `hatch_gunner` / `hatch_gunner_aim`
      (`hatch_top`), and `xbow_aim_seat` / `xbow_span_seat` (`crossbow` prop in `motion-props.js` + `director.js` animating string
      draw & bolt).
    - **Run-down, crowd crush & `plow_shove`**: two-wheelers (`TWO_WHEEL`) always fling victims aside and never call `flatten`;
      4-wheelers crushing bodies record axle-timed `addVehicleBumps` in `motion-vehicle.js`; `crowd-sim.js` + `crowd.js` test
      vehicles against crowds (heavy 4-wheelers flatten under wheels with LOD0/LOD1 Y-squash + emit bumps; bikes/plows fling aside);
      `attachVehicleShoves` computes seek-safe `plow_shove` impact kinematics (push, yaw spin, outside roll, friction decay) and
      `fx-foley.mjs` adds rider combat, crossbow snap/latch, crowd thud, and shove scrape cues.
  - **6e (2026-12-10): the dead at the car, onto / off a moving vehicle** (roadmap rows 48, 49, 40-bus; stage
    `episodes/_h3_wave6e_dead_car/`, `node pipeline/h3/motion-wave6e.mjs --probe`, then `motion-check.mjs` on it). All opt-in:
    new `board` / `alight` hows, expanded in `engine/motion-board-moving.js` (hooked into `expandBoards` by 3 additive lines).
    - **The car's glass, measured** (`engine/vehicle-glass.js` -> `geo.glass`): each door window's pane (x, sill and top y,
      z span; `glass: false` when the model has none — wrecked), the windscreen plane, the bonnet's slope, a bus's grab
      poles. The dead stand outside a pane that is there; arms go in only through an open / broken one (the gate checks).
    - **At the window**: `how: "slap"` (`z_car_glass_slap`, palms slap the pane in turn by `reach` pulses, face at it) or
      `"reach_in"` (`z_car_reach_in`, leaned over the sill, both arms in clawing at `at`); a short step-in (`z_glass_in` /
      `z_window_in`, arms up first). The one inside can play `sit_fend_window` (`_m` for a right-hand window).
    - **The bonnet**: `how: "bonnet"` — `z_bonnet_climb` from the nose (hands on the bonnet, a knee, crawl) then
      `z_bonnet_claw` at the windscreen; it rides the car; `off: t` (or the first hard brake / swerve) throws it with the
      car's speed (`z_fall_air` -> `z_land_back` / `_front` sliding on, `getup: true` optional).
    - **Hauled out by the collar**: the dead `how: "drag_out", who`, the one in the seat `alight: { how: "dragged", by }` (same
      t): the door opens, both hands on the collar (body reaches), out over the sill, dropped, dragged back `dist` m (the walk
      back is keyed against the root's own travel, `DRAG_WALK`, so the planted feet never snap). `hold` = seconds the hands
      stay on after the drag.
    - **A moving pickup's bed** (tailgate dropped): `board { onto: "bed", how: "jump" }` (`bed_jump_on`: hands on the tailgate,
      knee, up, to `spot`) · `how: "pulled", by` with the one in the bed's `how: "haul", who` at t − `HAUL_LEAD`
      (`haul_in` kneels at the tailgate, wrist in hand, heaves; `bed_hauled_in`) · `alight { how: "jump", side }`
      (`bed_jump_off` over the side rail, the flight with the pickup's speed, `land_roll` along the way it was going).
    - **A bus aisle**: `board { onto: "aisle", spot }` — `stand_ride_pole`, a hand on the nearest grab pole.
    ```json
    "z4": { "motion": { "segs": [{ "t0": 14.2, "clip": "z_chase", "to": [24, 3.35], "arrive": 15.4 }],
      "board": [{ "t": 15.45, "vehicle": "cC", "how": "bonnet", "getup": true }] } },
    "dd": { "motion": { "ride": [{ "t0": 0, "vehicle": "cD", "seat": "seat_driver" }], "segs": [{ "t0": 0, "clip": "sit_drive" }],
      "alight": [{ "t": 11.0, "vehicle": "cD", "how": "dragged", "by": "z5" }] } },
    "z5": { "motion": { "board": [{ "t": 11.0, "vehicle": "cD", "how": "drag_out", "door": "fl", "who": "dd", "dist": 2.4 }] } },
    "rp": { "motion": { "board": [{ "t": 30.95, "vehicle": "pk", "onto": "bed", "how": "pulled", "by": "hr", "spot": [0.35, -0.35] }] } },
    "hr": { "motion": { "board": [{ "t": 0.3, "vehicle": "pk", "onto": "bed" }, { "t": 29.73, "how": "haul", "who": "rp" }],
      "alight": [{ "t": 36.2, "how": "jump", "side": "left" }] } }
    ```
    - Not yet: one dead per window (no crowding), the dead climbing onto a moving car from the side, `hatch_in`, roof
      climbs; a runner pulled onto anything but a pickup bed; the feed after a drag overlaps the body (~15 cm).
  - Not yet: pillion pegs and a pillion seat on the other variants (models); the dead pulling a rider off; a crash
    into something (it only goes down on open ground); the bicycle's swing still grazes the saddle at its lowest.
  - Not yet: `hatch_in` (no kit model has a roof hatch), getting in or out of a MOVING vehicle (the vehicle must stand still
    from `t` to the end of the clip; not checked), sliding doors (`side_door` of the van), the bus, the fire engine's crew
    cab (only its front doors measured: a step 0.54 m found), the steering wheel of the pickup / truck (no joint).
  - **Watercraft Engine (2026-12-10):** `small_boat` (`rowboat`, `skiff`, `rib`, `canoe`, `raft`), `big_boat` (`houseboat`,
    `trawler`, `patrol`), and `cruise_ship` (`mid_cruise`, `mega_cruise`) float and bob/pitch/roll in sync with undulating
    toon water (`water.js` `SEA_STATES` `calm|chop|swell|storm`, `waterWaveAt(x, z, t)` & vertex shader `sbpWaveY`,
    `prefabs.js` `water` / `quay` / `pier`, `city-ground.js` + `city.js` `quays`/`piers` metadata).
    - **Hydrodynamics & joints (`motion-vehicle.js`, `vehicle-geo.js`):** 4-station buoyancy heave/pitch/roll scaled by hull
      length (`watercraftSeat`, `attachWatercraftEnv`), inward planing heel & bow-up trim (`skiff`/`rib`/`patrol`), slight
      outward displacement heel (`rowboat`/`canoe`/`raft`/`houseboat`/`trawler`/`cruise_ship`), automatic `oar_l`/`oar_r`
      rowing cycle, `motor` trim, spinning `radar`, derived `gunwale_l/r`, `deck_l/r`, `oar_grip_l/r`, `helm_l/r`, and
      `P._rideFloor` (`motion-carry.js` + `motion-track.js`) for low bilge leg clearance.
    - **Wakes, mooring & spray (`watercraft-fx.js`, `fx-scene.js`, `cine.js`):** Seek-safe dynamic Kelvin bow V-wake & stern
      propeller wash ribbons (`excludeFromAO` so GTAO never darkens transparent wakes), catenary mooring lines to
      quay/pier bollards (`resolveMooring`), and deterministic bow/prop/oar splash bursts in `fx-scene.js` `pools.water`.
    - **Quay/pier boarding (`clips/watercraft.js`, `motion-board-water.js`):** Auto-detects port/starboard & dock height:
      `boat_step_in`/`_out` for low piers, `boat_climb_in`/`_out` for 1.8 m city quays, `boat_board_deck`/`_alight_deck`
      for `big_boat`/`cruise_ship`, plus `_boardDip`/`_boardRoll` boat weight response, foley (`fx-foley.mjs`
      `boat_wash`/`boat_motor`/`boat_moor`), and schema gates (`validate.mjs`).
    - Verified (`episodes/_h3_watercraft_test/`, `node pipeline/h3/motion-watercraft.mjs --probe`): buoyancy heave/heel/joints
      + spray + reach gaps clean, `motion-check` 0.00 mm drift, `validate` PASS, `fx-seek-check` 0.000/255 diff, and all
      Wave 6 regression probes clean.
  - **6f (2026-12-11): heavy vehicles (`work_machine`, `military`, `emergency`), roof hatch entry, roof climbing, & large `truck` cargo decks**
    (roadmap rows 38 & 40; stage `episodes/_h3_wave6f_heavy/`, `node pipeline/h3/motion-wave6f-heavy.mjs --probe`):
    - **Geometry (`engine/vehicle-geo.js`)**: adds `geo.hatches` / `geo.hatch` (cupola pivot, radius, `parent`, `openDir`),
      `geo.roof` (walkable upper deck `y`, `zMin/zMax`, `stepY`, `zBackEdge`), and `geo.cargo` (unified cargo bed geometry
      covering both `pickup` `bed` and large `truck` `cargo` decks — `box` `rear_door`, `flatbed` `ramp`, `army` `tarp`, `tow`, `bucket`, `semi` — skipping low chassis ledges when scanning cab/headache rack height > `yFlr + 0.85`).
    - **Joint Automation & Local Points (`engine/motion-vehicle.js`, `engine/motion-track.js`)**: `attachVehicleFx` runs
      in `compileSceneTracks` after `attachVehicleShoves` so collision shoves auto-dip `blade`/`plow`, `tank_fire`/`cannon_fire`/`apc_fire`/`turret_fire` FX & `spec.turret` track targets with smooth rest lead-in, `excavator` (`slew`+`boom`+`bucket`) and `boom`-only target IK work alongside `mobile_crane`, and `track_l`/`track_r` `scroll` with drive distance. `hatch_top`/`hatch_ring`/`hatch_rim_*`/`hatch_deck`/`hatch_drop` follow only `H.parent` (never flipping with the open `hatch` lid), while `hatch_handle` follows `"hatch"`. Added `roof_*`, `cargo_*` (and `ramp_end`, `tail_board` fallback), and `cab_*` open-cab points for doorless `work_machine`/`military` cabs.
    - **Clips, Boarding & S3 Compiler (`clips/vehicles.js`, `engine/motion-board.js`, `engine/motion-board-moving.js`, `compile/lexicon.mjs`, `compile/vehicles.mjs`, `fx-foley.mjs`)**: adds `hatch_in`/`_out`, `hatch_drop_in`/`_climb_out`, `roof_climb`/`_out`, `roof_stand`/`roof_crouch`, `truck_climb`/`_out` (`rear_door`/`ramp`/`tarp`), `cab_open_in`/`_out`, moving `truck` cargo bed `jump`/`pulled`/`haul`/`jump_off`, `emergency:swat` lexicon & S3 roof/hatch/cargo seat assignment, and `hatch`/`ramp`/`rear_door`/`cage` foley cues.
- **Wave 1b (2026-12-09): the rest of wave 1 of the move list — roadmap rows 1, 4, 5, 9, 13–17 + the wall slump.**
  - *The living* (`clips/combat2.js`, stage `episodes/_h3_wave1b_living/`, `node pipeline/h3/motion-wave1b-living.mjs`):
    `brace` / `brace_low` (THE one held guard while the dead come — never fidgeting; the weapon stances ride on top as the upper
    layer); bare hands `punch_jab` / `_cross` / `_hook` / `_uppercut`, `elbow`, `knee_clinch` (both hands on the head), `kick_side`
    (a push blow) — built by `blow()`, which keys the arms 0.08 s ahead of the body (the follow-through lag) and holds full
    extension from 0.045 s before to 0.03 s after the strike (`hitEase: "linear"` for a wind-up that turns the shoulder far); `fend` (the shaft held crosswise, result stagger, `knockBack`) and `pin` -> `pin_hold` (pressing pulses) with the
    dead in `z_pinned` (back to the wall, jaw-first bite thrusts), neither picked by `move: "auto"`; the floor: `ground_guard`,
    `ground_push_off` (a hold + then a push attack from the ground), `ground_roll_away` (ends on hands and knees), `getup_kneel`,
    `getup_fast` (both end in the brace guard); recoils `hit_gut` / `hit_head` / `hit_stagger`.
  - *Engine (`motion-track.js`)*: clip keys `result` (default result of the blow), `auto: false` (never picked), `hold` / `holdFor`
    / `holds` (pin), `knockBack` (how far a stagger throws the dead), `grip` (where the second hand sits during this clip),
    `stepMin` (how far the target-step may move the hips back), `strike.{ offset, surface, reach, freeze, keepHand }`; the chain
    table knows jab / cross / hook / upper / elbow / knee. **A standing LIVING target that is only staggered now plays a recoil**
    picked by zone x strength (head -> `hit_head`; strength >= 1.25 or a leg hit -> `hit_stagger`; else `hit_gut`), then goes back
    to its stance; `recoil: <clip>` picks one, `reaction: false` = the old procedural hit only. No recoil while it holds something
    (a `hold_*` / `held` stance, or a hold contact running or starting within 0.3 s), and none after a `grab`.
  - *The dead* (`clips/zombie-wave1b.js`, stage `episodes/_h3_wave1b_dead/`, `node pipeline/h3/motion-wave1b-dead.mjs`): barrier
    loops `z_bang` (fists on a door, a lean-in on each blow), `z_strain` (both hands clamped on a chest-high rail, the face over it),
    `z_reach_through` (an arm through bars, the face at the gap) carry `barrier: { z, y }` — where the barrier face stands from the
    root (figure metres x scale; `y` = the top of a rail): a stage stands the body at `face + barrier.z x scale`. `z_crouch_over`
    kneels on its heels over a body that is down, with a `bite` (`hands: false`, `crouch: 0`; start it at the hips' rest point).
    `z_on_top` straddles a living one on its back: aim it with a `look` at the prey's head, not a `bite` (the bite's hip shift pulls
    it off), with `hold`s on the shoulders and the prey's hands on its head (no struts). `z_floor_claw` (propped on an elbow, rakes),
    `z_drag_self` (a cycle, dead legs flat, stride 0.6), `z_ankle_grab` (a strike from prone: time it at the end of the victim's foot
    stance, two claw `hold`s on that foot with `lean: 0`, and a `fall` cause trip, zone leg, dir front; turn the grabber ~0.5 rad
    toward the runner's path so the runner falls past its head). `z_wall_slump` is a fall with `dir: "wall"` (named only:
    `fall: "z_wall_slump"`, living twin `wall_slump`; stand it 0.25 figure-m in front of the wall). `z_roll_prone` / `_turn` take
    one on its back onto its front after a leg hit (the turn version ends facing its first way) — chain them in `then` before
    `z_crawl`.
  - *Barrier / gap / hole / window extension (2026-12-10)* (`clips/zombie-barriers.js`, stage `episodes/_h3_barriers_test/`,
    `node pipeline/h3/motion-barriers.mjs`): `z_reach_door_slit` (vertical cracked-open door gap), `z_reach_under_door` +
    `z_reach_under_grab` (prone flat under door / raised shutter gap + floor ankle snatch), `z_reach_wall_hole` (chest-height
    breach), `z_reach_low_hole` (kneeling low breach/vent), `z_reach_boards` (upper + lower plank gaps), `z_reach_over_top`
    (reaching up and over a tall wall/fence), `z_glass_slap` + `z_reach_in_window` (car window slap / reach-in, roadmap row 48),
    and `z_reach_recoil` / `z_reach_recoil_low` (arm-hit / door-slam recoils); mapped in `compile/lexicon.mjs` (`ZOMBIE_STATE`) and
    kept in place by `compile-scene.mjs`.
  - Measured: `_h3_wave1b_living` 0 drift, 2 pops (at the 15° threshold); `_h3_wave1b_dead` 0.02 mm drift, 0 pops;
    `_h3_barriers_test` 0.00 mm drift, 0 pops, fight-check & validate clean; the older stages (combat, contact, fall, hazard,
    shot) give their old numbers.
  - Not yet: `bite` option `hips: false`, a strut that pushes along the arm; a fall's `then`
    cannot hold a later attack (falls are expanded after attacks); `z_drag_self` reaches only ~20 cm past the head (arm vs head size);
    a bar / door / rail is not a collider. (Completed 2026-12-10: `{ kind: "ankle_grab" }` contact wiring, auto-picking `z_wall_slump`/`wall_slump` from `wall_box`/`roller_shutter` behind the actor, and auto-chaining `z_roll_prone`/`z_roll_prone_turn` before `z_crawl` on supine leg hits.)
- **Wave 3 (2026-12-10): everyday acting 2 — roadmap rows 28–30, new clips, nothing old changed** (`clips/acting2.js`, 25 clips;
  stage `episodes/_h3_wave3_acting/`, `node pipeline/h3/motion-wave3-acting.mjs`, 45 s). Fear: `cower` (forearms in front of the
  face — the head is too big for arms over it), `hands_up`, `hands_to_face` (palms on the cheeks), `hug_knees` (`groundK` 1; chain
  after `sit_floor_down`). Tired / hurt (owner rule: the rest varies as the line says): `hands_on_knees`; `lean_wall` ->
  `slide_wall` -> `sit_wall` (feet stay put; the wall face stands `clip.wall.z` x scale behind the root — the seat and the back of
  the head touch it); `clutch_arm` (`layers: [{ mask: "arms" }]`) and `clutch_side` (`layers: [{ mask: { shR: 1, elR: 1, wristR: 1,
  lowSpineRot: 0.5, upChestRot: 0.6 } }]`, so its lean toward the hurt side shows) over any gait; `breath_light` / `_hard` /
  `_spent` = kind "additive" in `motion.add: [{ t0, t1, clip, fade }]`. Doors: `door_push`, `door_pull` (end in the doorway or
  beside it; a gait walks through), `door_shut` -> `door_hold` (both palms at head height either side of the bowed head); each
  carries `door: { hinge, width, handle, plane, hingeSide, swing: { u0, u1, from, to } }` in the actor's frame -> a `hinged_door`
  with `openAnim` (see `doorFor` in the stage; the doorway runs along z, so the actor faces ±x). Things: `push_heavy` /
  `pull_heavy` (heavy gaits, `to`; the stage sizes a pushed thing so the palms are at 70 % of its height), `pick_box` ->
  `carry_box` (upper layer over `walk`) / `carry_stand` -> `put_box` (box `clip.box`: size, floor spot), `hand_over` + `take_from`
  (same t0, 0.9 x scale apart, the prop swaps hands at u 0.52). Authoring helpers `armAt` (a wrist at a world point for that pose,
  FK on rig D) and `legsTo` (legs solved to fixed foot spots). Prefab `prop_box` (`engine/props-acting.js`, hooked into
  `prefabs.js`): a box / crate with an optional baked `path [[t, x, y, z, yaw]]` from the hands. Not yet: a box that follows the
  hands by itself (a `box` in motion-props or a prefab `follow: { actor }` updated after the actors), door frames at any yaw, door /
  pushed-thing colliders; hands placed on the world are solved for rig D (~9 cm off on rig v2); no get-up of its own from
  `hug_knees` / `sit_wall`.
- **System pass (2026-12-10): hit-stop, tempo, combat levels, fight gates.**
  - `engine/hitstop.js`: every melee `attack` freezes the attacker and the one hit for 2 / 3 / 5 frames (light = jab / cross /
    strength < 0.9 · heavy = a normal blow, knockdown, push, pin · kill), then that actor's clock runs fast back onto the scene
    clock (H2's `aClock`). A per-actor time remap compiled into `motion.hitStops`: the scene never stretches, later clips keep
    their times, the freeze eats the follow-through and the start of the reaction. `evalTrack` evaluates a track on its own clock
    and reads other bodies at real time; `trackEvents` returns real times. ON by default; off with `hitStop: 0` on a contact (a
    number = that many frames), `motion.hitStop: false`, `scene.hitStop: false` (= the old output exactly). Grabs, shots, falls
    and vehicles get none. motion-check lists the restart after a freeze as an impact accent, never as a pop.
  - Tempo: `tempo: "fierce" | "firm" | "rough"` on an attack (or `combat.tempo`) warps the attack segment (`warp`: wind-up x1.6 /
    1.25 / 1, follow-through x1.7 / 1.3 / 0.9; the strike stays on `t`) and sets the chain `dt` (0.45 / 0.55 / 0.65 s); fierce caps
    the freeze at 2 frames. No tempo = the old timing.
  - `engine/combat-levels.js`: H2's level x weapon-tier table (ELITE / SKILLED / ORDINARY / SPECIAL x bare / melee / pistol / long /
    heavy). Cast `actors.<id>.combat = { level, main_weapon, gun, tempo }` (or a plain level string), `scene.combat.<id>` overrides:
    sets the default tempo, takes blow kinds out of the picker (SKILLED: upper, elbow, knee; ORDINARY: also hook and back, and no
    combo flow) and holds a `t: "meet"` kill for the level's kill spacing (ORDINARY melee 1.2 s). No `combat` = unchanged.
  - ZOMBIE_MARTIAL: the attack expansion throws when a zombie is given a non-zombie move (`isZombieClip`: a `z_` name or family
    "zombie"; `isMartialClip`: a strike, a fighting family, a weapon or a martial name).
  - `node pipeline/h3/fight-check.mjs <ep>`: BLOCK `ZOMBIE_MARTIAL` (any martial / weapon / gun clip in a zombie's segs / upper /
    layers / add / attacks — exit 1); advice only (gate lean) SPACING, IDLE / WAIT, REPEAT, COUNT, FAST; prints every blow's
    hit-stop and wind-up. Stage `episodes/_h3_system_fight/` (`node pipeline/h3/motion-system-fight.mjs`): an ELITE machete hero
    (fierce) beside an ORDINARY pipe hero.
  - Not yet: ORDINARY's half-step back-off and MISS set-ups, the set-up share per level, "no two weapons"; the picker does not
    check range (an auto-pick can choose a blow that is too long for a body already in the arms); `rootAt` (planning, the
    director's position snapshot) is not remapped by a hit-stop — off by at most 0.17 s around a hit.
- **Wave 5 + 5b (2026-12-10): getting around** (`clips/moving.js`, `engine/motion-terrain.js`, `prefabs.js`, stages `episodes/_h3_wave5_moving/` + `episodes/_h3_wave5b_climb/`, `node pipeline/h3/motion-wave5-moving.mjs` + `node pipeline/h3/motion-wave5b-climb.mjs --probe`). Clips: `jump_across` (a run-up leap of 2.6 m), `jump_up` (onto a 0.7 m block), `jump_down` (off a ledge, `toY`), `land`, `vault` / `vault_left` (mirrored, both hands on a 0.9 m wall), `mantle` (~1.25 m chest-high wall/crate), `wall_climb` (~1.95 m solid wall: catch lip, brace feet on wall face, haul up), `ladder_on` / `climb_ladder` / `ladder_off` & `ladder_down_on` / `climb_ladder_down` / `ladder_down_off` (ascending & descending rungs 0.3 m apart), `rope_on` / `climb_rope` / `climb_rope_down` / `rope_off` / `rope_down_off`, `climb_fence` (1.8 m: mesh, top rail, astride, drop), `stairs_up` / `stairs_down` + zombie `z_stairs_up` / `z_stairs_down`, `crawl_hands_knees`, `crawl_belly`, `balance_walk`, `wade`, `swim`; paces in `engine/pace.js`. Prefabs in `prefabs.js`: `stairs` / `stair_flight`, `ladder`, `rope`, `ramp` / `slope`, `water` / `water_surface`. Segment options: `stairs`, `ladder`, `rope`, `slope`, `toY`, `top` / `at`, `water`, `strideK`; plus `director.js` passes `city` `surfaceAt` into `compileSceneTracks` so `terrainTrack` adapts planted foot height & slope pitch (`terrainPitch`) on hills/bridges (`handlesCityGround`). **Zombie traversal rule**: zombies may walk stairs (`z_stairs_up` / `z_stairs_down` / `stairs_*`) and are blocked from climbing ladders (`ZOMBIE_LADDER`) or ropes/walls/fences/vaults (`ZOMBIE_CLIMB`) in `combat-levels.js` (`assertZombieTraversal`), `fight-check.mjs`, and `validate.mjs`. `compile/lexicon.mjs` + `compile-scene.mjs` + `compile/set.mjs` compile traversal verbs and `rope` / `ramp` marks automatically. A flight of stairs that stops (and any gait with `settle: true`) ends on a planned last step (`motion-terrain.js` `planStop`).
- **Wave 2a (2026-12-10): firearm handling — roadmap rows 18–20, 22** (`clips/firearms.js`, props in `engine/motion-props.js`:
  the rifle model and tags `pump`, `charge`, `mag` / `nomag`, `mag:L`, `shell:L`, `pmag:L`, `holster`, `prack`; stage
  `episodes/_h3_wave2_guns/`, `node pipeline/h3/motion-wave2-guns.mjs`). Clips: `longgun_aim_kneel` / `_down` / `_up`,
  `longgun_patrol`, `shotgun_pump`, `reload` / `reload_shells` (+ kneeling work poses), `dry_fire`, `pistol_aim2`,
  `pistol_point_blank`, `holster`, `pistol_redraw`, `pistol_reload`, `pistol_dry_fire`, and the long gun as a club `butt_strike`,
  `muzzle_shove`, `gun_club_ready`, `gun_club_down` (hand-keyed blows, family `longgun`). Every key of a reload must carry the gun
  channels (a key without them eases back toward the carry). Limits: the 45 cm head cannot drop onto the stock (the aims raise the
  gun to ≈ 2 cm off the head instead); `gun_club_ready` inside a blow window is dropped by the auto stance; the load-time range
  calibration samples more simply than the full evaluation (club heights set from stage measurement).
- **Wave 2b (2026-12-10): fire on the move + cover — roadmap rows 21, 23** (`clips/firefight.js`, stage `episodes/_h3_wave2_move/`,
  `node pipeline/h3/motion-wave2-move.mjs`). `aimGait(theta)` builds walk / jog gaits at any heading against the aim: `aim_walk`,
  `strafe_l` / `_r` / `_fl` / `_fr` / `_bl` / `_br`, `back_step`; a `face` / `strafe` segment picks the gait from the angle between
  travel and aim (`gait.js` `travel: [x, z]`). Cover: `run_to_cover` → `cover_arrive` → `cover_crouch`, `cover_pop` (+ an aim
  window), `roll_to_cover` (a sideways log roll — a forward roll would put this rig's head into the floor), `flinch_fire`
  (additive; `cover_pop` keeps the shoulders just above a crouched-head + 6 cm crate). Engine: `familyOf` a long gun → `longgun` (REACH 1.1, FLOW `butt` → down), an automatic `longgun_ready` stance in
  `upper`, `upperOwn`, and the obstacle bow now ignores bodies lying wholly to one side. Aim windows (every scene): `chainAim()`
  holds a window at full weight until the next one (starting ≤ 0.6 s later, `AIM_CHAIN_GAP`) has faded in, so the gun swings target
  to target (`chain: false` opts out); targets blend in start order; under an aim the gun is pulled in until the support grip is
  within 0.96 of arm reach (`AIM_REACH`); the support hand follows 30 % of the recoil push (`SUPPORT_PUSH` — the old full follow
  folded the straight arm in one frame). `clampChain` → `foldHinge()`: lifting an ankle out of the floor bends the knee / elbow
  further instead of pushing it under (`_h3_shot_test` lowest −36 → −3.5 mm; some fall hips 3–13°/frame faster).
  `flinch_jolt` (additive, 0.25 s) = one twitch per incoming round.
- **Wave 4 (2026-12-10): two bodies — roadmap rows 32–36** (`clips/twobody.js` TWOBODY_CLIPS + TWOBODY_RIDES,
  `engine/motion-carry.js`, `engine/props-pair.js`, stage `episodes/_h3_wave4_pairs/`, `node pipeline/h3/motion-wave4-pairs.mjs`,
  strips `node pipeline/h3/motion-pair-strip.mjs`). `motion.ride` pins the rider's `point` to the carrier's `joint`
  (`settleRides` / `rideAttach` / `rideFilter` hooks in `motion-track.js`); a ride's `rot` cancels the carrier's lean at the
  hand-off, so a body draped on its own is taken without turning — the fireman's lift is two clips on one t0 (`fireman_lift` +
  `carried_lift`, `fireman_set_down` + `carried_set_down`: wrists held, pulled over the shoulder, ride faded in ≤ 0.3 s, then
  up). Also cradle, piggyback, collar drag (two-hand / one-hand), ankle drag, `help_up`, `embrace`, `tend`, stretcher
  (`lie_stretcher`), crate and beam carried by two (`scene.pairProps` via `pairPropAt` / `buildPairProp`), throw over a rail and
  wall slam (the dead one claws only, `z_held_struggle`). A backpedal away from a body needs `over: true` or the pile pass swerves
  it. The director draws `scene.pairProps` through `createPairProps` (props-pair.js): each thing is built once and placed every
  frame from its bearers' hands as drawn (`worldJoints(evalTrack)`), the same joints the checks and pair strips read. The crate
  lift / set keys are solved densely onto one hand spot beside the side faces (`liftAt`), and the crate gaits use `steady` (no
  chest twist or roll), so the palms stay on the faces (≤ 10 mm). Engine files run in the browser: never read `process.env`.
- **Bites on the living + turning on screen (2026-12-10, roadmap row 16b)** (`clips/bite.js` BITE_CLIPS, `clips/turn.js`
  TURN_CLIPS, look `engine/turn.js`; stage `episodes/_h3_bite_living/`, `node pipeline/h3/motion-bite-living.mjs [--probe]`:
  `--probe` prints each bite's face-to-skin gap and the turn times). Every clip is opt-in by name; none enters `move: "auto"`
  (`break_free` is the only one with a `strike`, `auto: false`).
  - *The dead*: `z_grab_front` (step in, claws onto both shoulders, `then` `z_clinch_bite`), `z_clinch_bite` (pose: the face
    drives at the neck, the jaw snaps), `z_back_bite` (out of `z_grab_back`: arms locked round his chest, face at his shoulder),
    `z_arm_bite` (the face on a forearm raised between them), `z_drag_down` (hangs its weight on the shoulders, goes down WITH
    him, root 0.62 — start it at a `gap` ~0.8 clinch, it ends over his thighs; `then` `z_pin_bite`), `z_pin_bite` (astride,
    claws on his shoulders, snapping down at him). Each is driven by a `bite` contact (`hands: false`: the hands are `hold`s).
  - *The living*: `forearm_bar` (forearm across its throat + the other palm on its shoulder), `held_struggle` (palm on its face,
    twisting), `break_free` (both palms into its chest at u 0.34, two stumbling steps back, `then` `brace`), `pulled_down`
    (`then` `pinned_bar`: on his back, arms up at it), `arm_guard_bitten` (left forearm raised, right palm shoving its head),
    `back_grabbed`, `bitten_recoil_arm` / `bitten_recoil_neck` (tear free backwards), `bitten_lurch_neck` (bitten from behind:
    lurches FORWARD out of the hold), `bitten_hold_arm` / `bitten_hold_neck` (standing, clutching it), layer `clutch_neck`
    (mask `armR` over any gait). No blood, no wound: the clutch tells it.
  - *How to stage* (the stage is the worked example): the dead one comes in by `to: { actor, gap: 0.8 }` and the grab; the
    living one's arms are `hold` contacts on the dead one's BODY points (`neck` with a fist + `strut: 0.6`, `shoulderR` flat
    `strut: 0.8`, `head` flat `strut` 0.62–0.92, never with an `offset`) — a strut is what keeps the snapping face off him; the dead one's claws are
    `hold`s on his `shoulderL` / `shoulderR` (or `chest` from behind). The break is a `strike` (both hands) + `z_stagger_back`
    on the dead one (or one `attack`, move `break_free`, result `stagger`). End the struts and the bite before the push, with
    fades ≥ 0.3 s; switch a limb from one hold to the next end-to-start, never overlapping.
    ```json
    { "kind": "bite", "t0": 1.6, "t1": 6.9, "by": "za", "on": "va", "point": "neck", "hands": false, "fade": 0.3, "fadeOut": 0.3 },
    { "kind": "hold", "t0": 1.62, "t1": 5.3, "by": "za", "limb": "handL", "on": "va", "point": "shoulderR", "offset": [0, 0.02, 0.03], "hand": "claw", "lean": 0 },
    { "kind": "hold", "t0": 1.5, "t1": 5.0, "by": "va", "limb": "handR", "on": "za", "point": "neck", "offset": [-0.09, 0, 0.02], "strut": 0.6, "hand": "fist", "fade": 0.5, "lean": 0 },
    { "kind": "hold", "t0": 1.65, "t1": 5.0, "by": "va", "limb": "handL", "on": "za", "point": "shoulderR", "offset": [0, -0.04, 0.03], "strut": 0.8, "hand": "flat", "lean": 0 },
    { "kind": "strike", "t": 7.2, "by": "va", "limb": "handR", "on": "za", "point": "chest", "lean": 0, "lead": 0.3, "hold": 0.1, "strength": 1.2 }
    ```
    An arm bite: `bite` `point: "elbowL"` + his free palm on its `head` with `strut: 0.92` (without it the face sinks into the
    arm). On the floor: no bite while he holds it up (holds without struts, it snaps above his chest), then `bite` `crouch: 0`
    from where his arms give out.
  - *Turning*: `turn_slow` (6 s: sways, sinks to its knees, the head drops, jerks up dead), `turn_fast` (2.6 s: seizes, doubles
    over, snaps up, lurches forward), `turn_wake` (3.6 s, from `lie_back`: lies still, jerks, sits up, gets up dead). All end in
    the dead stance and go on into `z_idle`. Their events `turn_pale` and `turn_dead` drive `engine/turn.js` (built only when a
    track has them: `createTurns` in director.js): the face and hands drain to the dead's grey-green with blotches (shader mix on
    the figure's own cloned materials) and the bare body ink to the dead's grey between the two; at `turn_dead` the dead face
    (the track's dead expression or `dead_snarl`), claws, and the neck sinks to the dead posture in 0.5 s. Clothes and hair stay.
    The actor stays LIVING in the cast (gates, rank): give it `z_*` clips after the turn. `rig3.js` exports `richFace` for it.
  - Measured: stage motion-check 0 pops, fight-check clean; bites face-to-skin (`--probe`): held off by a forearm bar 36–83 mm
    (min 40 / mean 119 while the palm drives it back), arm 2–33 mm, from behind 24–61 mm, on the floor 88–95 mm; hold gaps
    ≤ 74 mm (13 cm for a moment as two go down together); `_h3_wave4_pairs` / `_h3_wave1b_dead` motion-check identical. Weak: the neck bite on one lying on his
    back stops ~9 cm short (the overlap rule keeps the face off his chest — it reads as the collar); a hold on a point of the
    other's arm while that one holds this one's arm jitters (hold a body point); a `head` hold with an `offset` jumps when the
    other's head turns — use the plain `head` point.
- **Fix pass (2026-12-10, after the waves).** A reach's elbow plane is carried forward (`armHint` / `carriedPole` in
  motion-track.js): re-derived from the pre-reach pose on a 1/30 s grid up to 0.5 s back, it turns at most 25° per step toward
  the clip's elbow hint, weighted by how well defined that hint is — a pure function of (track, t), so a hand passing through the
  hint's blind spot never flips the arm (a target on a moving body is held in that body's frame). A `t: "meet"` blow whose
  run-up is squeezed by more than a quarter lands later instead of sprinting; a gait going *to* a body lying down does not bow
  round that body; a gait taking over at > 1.5 m/s during a one-shot's settling step plants on its own stance (fixes the
  `_h3_fall_test` fm knee pop that hit-stop's catch-up exposed; the linear catch-up stays — an eased one widened held-contact
  gaps). A body falling from a height has no foot pinned: `compileLocks` takes no lock inside a `drop` segment and a lock
  that ends where a drop starts lets go in 0.03 s (a pin held while the root falls folded the knee, then snapped — `_h3_fall_test`
  lh / lh2). Long-gun cheek weld: the rig has no neck joint, so the chest leans forward and over the gun, the gun comes up under
  the cheek and the aim's look tips / cants the head onto the stock (`WELD_HEAD` in clips/firefight.js, `WEAPONS.longgun.weld`
  keeps the stock ≥ 4 mm off the head sphere through any target, gait or recoil): stock 0–1 cm off the head, the eye 5–8 cm off
  the sight line (head centre stays 20–25 cm over the bore — the minimum with the stock touching). `cover_pop` shoulders 1.10 m
  behind a 1.13 m crate; `roll_to_cover` 1.9 s, ≤ 25°/frame.
- The list of moves H3 still needs, judged against what the built H2 episodes use: `channel/h3/moves-roadmap.md`.

**Bodies on the ground are ground — treading on them, piles, going round (2026-12-09, `scene.piles: false` = off)**

**Current rule (2026-12-12)** — S3 enables [solid contacts](h3-solid-contacts.md). Only a pair of active zombies may
overlap up to 10% of the thinner diameter. Humans, inactive bodies and solid objects have zero allowance, including
ground contact. The rules below describe the earlier stages retained for comparison.

Legacy rule (2026-12-09) — two bodies on their feet may be inside each other by at most ~10 % of the thickness of the thinner
part; once one of them is DOWN, by ~40 % — so the living can tread on the dead, the dead can climb over each other, and a mass
kill leaves a real pile. `SINK = { up: 0.1, down: 0.4, foot: 0.25 }` in `motion-track.js` (a foot presses in less than a body
that lies on another: it must read as standing ON it — the owner confirmed 25 % on 2026-12-09).

- **Who counts as ground**: a body in an INERT stretch — its clips say it rests on the ground (`groundK > 0.3`) and nothing of
  its own reaches, bites or is held there (`downSpans` / `inertSpan`; `motion.inert: false` = never). A corpse, one that is
  knocked down until it gets up. It becomes ground over the time it takes to come to rest and stops being ground as it rises.
- **One body for everyone, no circle**: an inert body is read by all at ONE level (final). It reads only inert bodies that went
  down BEFORE it and, while it still falls, the others "alone" (level `a`: their clips and the floor). Order of levels:
  alone < inert final (by the time each went down) < bare < raw < provisional < final (by rank).
- **A pile (step 1d)**: a body that goes down where others lie comes to rest ON them. Its final lie is worked out ONCE, for the
  pose it comes to rest in (`lieSnapshot`): hips, chest and head each get the height the bodies under them ask for, the torso
  tilts between them, arms and legs hang down to the floor or to what lies under them. While it falls it only blends toward
  that. Straight up and down only: a pile grows upward, nobody is shoved aside.
- **Feet (steps 1a + 2)**: a planted foot stands on what lies under its spot; between two stands the foot is carried over
  whatever lies between them; the hips ride half-way between the two feet. Under a foot EVERY part of a body is ground: torso,
  head, legs, arms and hands (owner 2026-12-09: a foot must not pass through an arm). Nobody steps up onto a head (under a foot
  a body counts at most as high as a chest is thick). A body that LIES DOWN on others does not count their arms (an arm that
  sticks up out of a pile would carry the next body on its hand). `evalTrack` returns `standsOn: { L, R }` (metres over the floor).
- **Round or across** — `motion.corpses`: `"around"` (default of the living) = a gait bows round the torsos that lie in its
  way, sideways only, and is back on its line at both ends of the segment (what follows starts from an exact spot);
  `"over"` (default of the dead) = straight across, treading on them. One segment: `over: true`.
- **The three treads** (stage recipes, `pipeline/h3/motion-pile.mjs`):
  across a body to get on = a gait segment with `over: true` ·
  one foot up on it = walk to ~0.42 m short of it, then clip `foot_on_body` (the lifted foot finds its own height) ·
  both feet on it = a gait `to: [x, z]` ON the body with `over: true`, then a standing clip.
- **Measured** (`motion-check.mjs`): "bodies deeper inside each other than the rule allows" (10 % / 40 %), the deepest overlap
  anywhere, "feet planted on a body". `--no-piles` = the same stage without these rules (A/B).
- Limits: limbs of two lying bodies can still cross (a lying body rests on torsos, heads and legs, not on arms); a body that
  falls takes ~0.5 s to become ground — a foot that crosses it sooner passes through it; a fall is not steered away from a
  pile (the clip decides where it lands); a runner that meets one staggering backward still runs into it.

### Rounds that land: the gun x the zone (owner 2026-12-09, opt-in)

What a body does when it is shot is a table — the GUN x the ZONE x where the round came from (`engine/ballistics.js`,
`shotPlan`). It is asked by the fall system (`goDown`) only when a `kind: "fall"` contact with `cause: "shot"` names the
gun (`gun: "pistol" | "long" | "heavy"`) or the scene sets `ballistics: true` (then the gun is the shooter's, from the
cast: `gun`, else `heavyGun` / `longGun` / `pistol`). A contact with `clip` or `dir`, or a scene without either switch,
falls as before.

| | head | torso / shoulder / arm | leg |
|---|---|---|---|
| **pistol** | drops straight down onto its seat where it stands, sits a beat, tips over — back / left / right / forward by a seeded throw (`topple` says it outright). A kill. Clips `z_head_sit_back / _l / _r / _front` | NO fall: a jolt (a `hits` entry), the shoulder that is hit goes back — the trunk turns —, it walks on | the leg goes from under it: wherever the round came from it turns that way as the leg gives and goes down on its FACE toward it (`z_leg_out_l / _r`). Owner 2026-12-09: the dead NEVER get up again after a leg shot — they crawl by the arms (`z_crawl`, 40 %) at their prey, or at what shot them, and lie there clawing (`z_prone_reach`); only a head shot ends them |
| **long** | thrown AWAY from the round (front: `z_dead_thrown` / `_back` / `_spin` in turn; flank: onto the far side; behind: forward). A kill | reels to the SIDE that was hit (`side: "L" / "R"`, else seeded) and goes down, gets up, comes on. `side: "C"` / zone `"belly"`: folds and goes over backward. A round from its flank with no side said: over away from it | as the pistol |
| **heavy** | the head comes off (owner 2026-12-09: "cho rời đầu"), the body is thrown hard. A kill | the arm on that side comes off (zone `"arm"`: at the elbow, else at the shoulder; `at` says it), the body is thrown. A kill | the leg comes off (at the knee; `at: "hip"`), down toward the round. A kill |

- Contact fields added: `gun`, `zone` also `"shoulder" | "arm" | "belly"`, `side: "L" | "R" | "C"` (where on the body),
  `topple`, `at`, `sever: false` (this round takes nothing off). `scene.dismember: false` = no limb comes off
  anywhere in the scene (the falls and kills stay).
- A heavy round kills whatever it hits — the one exception to "only a head hit kills" (`kill: false` overrides).
- **Limbs that come off** (`engine/sever.js`, `track.severs`): cartoon, never gory — like a doll's: no blood, no wound, a
  ball at the joint on both sides (a head: a ball on the neck), a puff of dust. At mount the figure is posed at the moment of the hit and the limb is
  COPIED out of it as a rigid piece (the skinned triangles of the limb's bones baked in that pose + the rigid meshes on
  those bones: hand, shoe; sleeves and trouser legs come along because they are skinned to the same bones). From the hit
  on, the limb's root bone on the body is scaled to nothing and the piece flies: a closed-form throw away from the round
  (arc, one bounce, a short slide; a tumble that ends lying flat). Pure in t; nothing is built in a scene without a sever.
- Stage `node pipeline/h3/motion-shots.mjs` -> `episodes/_h3_shot_test/` (41.5 s, 30 actors, 30 rounds, one patch and one
  gunner per take; the generator prints what every round did).
- Limits: several that crawl at one prey can end partly on top of each other (each stops
  at its own seeded distance, 0.9–1.8 m); a foot that is in the air when the round lands can travel fast for a frame (up to 10 cm) as
  the fall clip plants it; pieces rest on the floor only (not on bodies) and are not ground for feet; a whole arm or leg
  (`at: "shoulder" | "hip"`) keeps the bend it had and may lie a little into the floor; the living fall by the same table (twins) but nothing takes a limb off the living unless a scene
  aims a heavy gun at them. (Completed 2026-12-10: torso/jolt shots break stride and switch to `z_limp`/`limp`, supine leg hits auto-chain `z_roll_prone`/`z_roll_prone_turn` before `z_crawl`, and `heavyGun` builds its own heavy support-gun prop in `motion-props.js`.)

### Paces: one speed scale (owner 2026-12-09, opt-in — `engine/pace.js`)

100 % = a person walking normally (`walk`: 1.21 m/s on rig d at height 1). Every pace has a gait whose natural speed IS the pace.

| pace | % | gait | |
|---|---|---|---|
| `walk` | 100 | `walk` | a person walking |
| `jog` | 200 | `jog` (new) | a person running lightly |
| `sprint` | 280 | `run` | flat out (my addition; not in the owner's list) |
| `z_wander` | 20 | `z_wander` (new) | the dead drifting about, nothing to go at |
| `z_chase` | 160 | `z_chase` (new) | the dead going at what stirred them — a fast lurch, one foot always down: they have NO run |
| `z_crawl` | 60 | `z_crawl_active` (new) | the dead crawling on purpose, legs sound (arm hauls, the other knee pushes) |
| `z_crawl_hurt` | 40 | `z_crawl` | by the arms alone, legs dragged — after a leg shot |

Multipliers `mods` (names or numbers, multiplied in; `paceK` = one more number): `carry` 0.9, `heavy` 0.7 (`jog` x `heavy` = 140 %,
the owner's "running with a heavy thing"), `hurt` 0.7, `tired` 0.85, `hurry` 1.2, `chased` 1.15 — carry / heavy / the 140 % are
the owner's, the rest first values to tune.

- A gait segment: `{ t0, pace: "z_chase", mods: ["hurt"], to: … }` — the clip is the pace's own unless `clip` is given, and with
  no `arrive` the body travels at that speed (the time follows from the way). A segment with `arrive` is timed as before.
- `paceMps(pace, dims, mods)` = metres per second for a figure (stages place their actors with it).
- `z_run` (270 %) and `z_shamble` (47 %) stay in the library for the older stages; new scenes use the paces.
- Stage `node pipeline/h3/motion-pace.mjs` -> `episodes/_h3_pace_test/` (11 s, nine lanes; the generator measures every lane off
  the tracks and prints the table — all nine on the scale to the percent).
- Limits: a pace only sets the speed along a `to` — nothing yet chooses the pace from the story (who is stirred, who carries
  what); no load is drawn for `carry` / `heavy`; `jog`, `z_wander`, `z_chase`, `z_crawl_active` are first hand-set gaits, judged
  on frame sheets only.

**Limits (wave 1)** — the head has no neck channel (a lying head is placed by arching the spine); toe-off and heel strike are not
pinned (only the flat part of a stance); turning on the spot is a chain of settling steps, not an authored turn; hits are additive
only (the fall is a clip the stage picks); a knee / elbow under the ground is lifted by turning the limb, cloth is not; a reach
moves one limb — it does not move the roots (two bodies must be staged within arm's length); keep-apart knows torsos and heads
only, plus hands and free feet against them (an arm of one body may still cross a leg of another; bodies on the ground: see above); the dead see the living one's
PROVISIONAL arms, so a grab on an arm that is itself reaching can sit a few centimetres off; with two big heads face to face,
shoulders and chest are out of each other's reach — hands go to the head or the arms; attack clips exist for the bat only (see
the roadmap), there is no blow picker, no hit-stop, no fight gates yet.

### Everyday acting (2026-12-09, roadmap rows 24–27 — new clips, nothing old changed)

`clips/acting.js` (`ACTING_CLIPS`, registered in `clips/index.js`), 29 clips. Test stage `episodes/_h3_acting_test/`
(`node pipeline/h3/motion-acting.mjs`, 30 s, 24 actors, one group per row).

| Group | Clips | How to use |
|---|---|---|
| standing | `stand_relaxed`, `hands_on_hips`, `arms_crossed`, `wait_shift` (pose clips, loop) | instead of `idle_alert` when nobody is under threat |
| low work | `crouch`, `kneel` (left foot forward, right knee down), `kneel_tend` (both knees, pressing a patient — stage it ~0.7 m from the lying body, facing it), `pick_floor` (oneshot, `then` back up), `reach_forward` / `reach_up` (upper masks: layer them over a standing clip) | kneeling is carried by the knees (the ground corrector lifts a knee that sinks) |
| sit / lie | `sit_chair_down` → `sit_chair` → `sit_chair_up`; `sit_floor_down` → `sit_floor` → `sit_floor_up`; `sit_slump` (back against a wall, ~0.3 m in front of it), `lie_back`, `lie_side` | the chair clips fit the `chair` prefab (seat 0.42 m): the actor stands where the FEET go, ~0.4 m in front of the chair's centre, facing away from its back (seated, the pelvis sits 0.39 behind the feet). Floor / slump / lie use `groundK: 1` (the core settles the body on the ground, any rig) |
| gestures | `point` (pose), `beckon` / `wave` / `talk` (cycles), `nod` / `shake_head` (oneshot, mask `head`), `hand_to_ear`, `look_far`, `hold_phone` (prop `phone:L`), `phone_to_ear` (prop `phone:R`) | upper-body layers over a standing clip (`upper: [{ t0, clip }]`); nod / shake on a `head` layer. Side-on reads best for `point` / `beckon` (an arm toward the camera foreshortens) |

- **Arms by target, not by angle**: `armTo(side, wrist, pole)` in `acting.js` solves the arm with the engine IK for a wrist
  position in chest space (rig-v2 units: shoulders ±0.15 / 0.22, arm 0.28 + 0.26, head centre 0.5 up) and writes the Euler
  triplet NEAREST the hanging arm — the two Euler triplets of one turn interpolate very differently per channel, the other one
  swings the arm round the long way. An arm straight overhead sits near the Euler pole: write it by hand (`reach_up`).
- **A channel keyed only in later keys holds its first value from u 0** (channels are keyed independently): a transition that
  ends on the ground must key `groundK: 0` (and `shadowScale`) at its start, or the body "lies" from frame 1 and drops.
- **Props**: a clip's `prop: "phone:L" | "phone:R" | "can:L" | "can:R"` shows that prop in that hand (`motion-props.js PROP_MAKERS`); like `hands` /
  `expr`, the leading clip's tag wins unless an upper layer weighs ≥ 0.5.
- **Prefab `chair`**: `{ type: "chair", pos, yaw, seatH 0.42, width 0.46, depth 0.44, color, id }` (`prefabs.js`), back on its −z side; an `id` adds a "surface" collider.
- **Hand shapes of motion clips**: `assets.js rigAssetsFor` loads every hand shape for an actor with a `motion` block (before,
  only the shapes a cast / old track named were loaded, so every clip hand tag fell back to the fist).
- **Wrists by direction**: a flat / cupped hand at the head needs its wrist turned so the fingers point the right way (the hand
  continues the forearm otherwise and climbs over the head) — the angles in `look_far` / `hand_to_ear` / `phone_to_ear` were
  solved for finger + palm direction in chest space.
- **Standing knees (engine, 2026-12-09)**: `HUMAN_STAND` puts the ankle at y ≈ 0 while a planted foot is held flat at
  `ankleH` (0.034) — every planted stand bent its knees 25–40 degrees. `motion-track.js standOnFeet` (end of `preIKPose`)
  lifts a body by up to ankleH, ONLY for clips marked `stand: true` (`idle_alert`, `stand_relaxed`, `hands_on_hips`,
  `arms_crossed`, `wait_shift`, `reach_up`), by their share of the blend; the lift fades as a knee nears the ground, as
  the hips come down (crouch, seat, a fall) and with groundK, and never lets a planted leg reach past 99 % (the lock,
  `compileLocks maxLeg`, now holds to 99.5 %, was 98.5 %). The standing weight leg now bends ~15 degrees. Gaits, blows,
  startles and falls are NOT lifted (lifted, a stride locks its leg straight and the knee snaps when the lock lets go).
  Checked on all ten H3 motion stages: pops 35 against 36 before, planted drift unchanged.
- **Picking up**: prefab `can` (`{ type: "can", pos, color, hideAt }`) + clip `pick_floor` (`prop` "can:R" from the grab,
  u 0.48) + a following segment `prop: "can:R"` (a segment's own `prop` wins over its clip's) — the floor can hides at the
  grab, the same can is in the hand from then on. Place the floor can under the hand at the grab (stage `a09`).
- **Timed prefabs**: any prefab takes `showAt` / `hideAt` (seconds) — `prefabs.js buildWorldPrefabs`.
- **Hand axes (rig D)**: fingers = the hand's −y; the PALM is the hand's −x on the right hand (+x on the left). A fold of
  the fingers toward the palm is a turn about the hand's z (`beckon`); a turn about x swings them sideways.
- **CPR** (`kneel_tend`, a 0.6 s pose loop = 100 a minute): up on both knees, thighs upright, chest pitched ~0.75 rad, arms
  straight down onto the sternum, hands stacked; stage the knees ~0.33 m from the patient's centre line, facing it (the
  stage puts the rescuer on the far side, facing the camera).
- **Coat / robe / dress on a seated or squatting body** (`rig3.js skirtBones`): with the thigh raised forward the BACK
  panel's lower bone now goes on along the thigh (a lap) instead of dropping from the knee to the floor as a curtain.
- **Floor sit**: `FLOOR` puts the feet flat ~0.47 m in front of the hips and the hips 0.55 m behind the root, so the
  feet stay where they stood (the old pose folded the shins under the floor and the ground clamp bent them back).
- Measured on the stage: planted-foot drift 0.00 mm, pops 0, lowest point −3.5 mm; the floor sitter's back foot slides
  2.35 mm/frame for a few frames as it sits (idle_alert stands with that foot back, the floor sit is symmetric).

## Sky & weather (2026-12-09, opt-in — a world without `"sky"` renders as before)

`engine/sky.js`, built by the director only when `world.json` has `"sky"`. Everything is a function of the timeline time
(seekable): drops, flakes, splashes, clouds and lightning come from `t` and fixed seeds.

```json
"sky": {
  "time": "dusk",                 // midnight · predawn · dawn · sunrise · morning · noon · afternoon · golden · dusk/sunset · evening · night, or an hour 0–24
  "weather": "rain",              // clear · cloudy · overcast · haze · fog · rain · storm · snow · blizzard
  "intensity": 1,                 // scales the rain / snow amount
  "keys": [ { "t": 0, "time": "golden", "weather": "cloudy" },
            { "t": 18, "time": "dusk", "weather": "storm" },
            { "t": 40, "weather": "cloudy", "wet": 1 } ],   // eased between keys; a key keeps what it does not name
  "sun": { "shadow": true, "bounds": 30, "size": 2048, "follow": false, "center": [0, 0, 0], "yaw": 0 },
  "shelter": [[x0, z0, x1, z1]],  // roofed areas: no rain / snow / splashes inside (≤ 8)
  "precip": { "radius": 16, "floor": 0, "splash": true },
  "flashes": [12.4, 30.1],        // lightning times; absent = seeded flashes while flash > 0 (skyFlashTimes)
  "sound": true,                  // the weather stem (rain / wind beds + thunder), see "Sound" below
  "castWet": 1, "castSnow": 1,    // how wet / snowy the cast gets (0 = keep them dry)
  "indoor": false,                // true = only the light of the hour (no dome, precipitation, wet ground)
  "lights": true, "dome": true, "ground": true
}
```

- **Light of the hour**: one key light (the sun by day — east `+x` at sunrise, south `+z` at noon, west at sunset, `sun.yaw`
  turns the path; the moon by night, both ≈ 0 at the hand-over, so no jump) + a hemisphere sky light, colours from an hour
  table (`HOURS`). With `sky.lights` on, the `hemisphere` / `directional` entries of `world.lights` are dropped (validate
  warns); point / spot lamps stay. `sun.follow` (default on in a city) keeps the shadow box in front of the camera.
- **Weather values** (each preset in `SKY_WEATHERS`, any of them overridable in a key): `cloud`, `rain`, `snow` (1 = steady,
  2+ = heavy), `vis` (sight in metres: fog end), `wet`, `cover` (snow on the ground 0..1), `dim` (sun cut), `grey` (sky
  washed to cloud grey), `flash` (lightning rate), `wind` `[x, z]` m/s. `wet` / `cover` stay where a key leaves them:
  rain stops → `{ "weather": "cloudy", "wet": 1 }` keeps the street wet.
- **Fog**: the scene's own fog (world.fog or the city fog) is the clear-weather fog; `vis` shortens it. The ink outline fades
  with the same fog (`renderer.js setFog`; never called without a sky = unchanged).
- **Dome**: gradient, sun glow + disc, moon, stars, a drifting cloud layer, lightning; sits on the camera, inside `camera.far`.
- **Rain / snow**: instanced screen-built streaks / soft flakes in a box (`precip.radius`) round the camera, depth-tested.
  A **height map** (a top-down depth render, 256², round the camera, figures left out; only while something falls) stops
  drops and flakes on roofs, awnings, bus shelters, cars and furniture and puts the splash rings on whatever surface is
  there (never on a slope or an edge). `shelter` rects stay for rooms with no ceiling mesh; `precip.floor` is only the
  fallback height.
- **Ground**: every lit material of the set darkens when wet, gets puddles on flat ground (sky-tinted), and takes snow on
  upward faces (patchy below `cover` 1). City Kit windows (`glass` ≈ half the window cells, `glass_shop` most) and
  `lamp_glow` light up at night / under heavy cloud (`city.glow`); massing stand-ins get a lit window grid on their walls
  (≈ 4 in 10, none on the ground floor) — in a sky scene only (`createCity({ massGlow })`: their walls then have their own
  material; a city without a sky keeps its exact old draw order).
- **Cast**: darker with a cool sheen on the tops while wet (`wet`), snow settling on hair, head and shoulders while it
  snows (`snow`); `castWet` / `castSnow` scale it.
- **Lightning** = one list for picture and sound: `skyFlashTimes(spec, duration)` (exported from sky.js).
- **Sound** (`pipeline/h3/sky-audio.mjs`, run by `build.mjs`): one stem `assets/audio/sky_weather.wav` (stem `sky`) — a
  rain bed (`amb-rain-heavy-night`), a downpour bed crossfading in for storms (`amb-storm-downpour`), a wind bed for gales
  and blizzards (`amb-wind`), gains following the keys; thunder on every flash (near cracks 0.1–0.6 s after a storm flash,
  far rolls 0.8–2.4 s after weaker ones). Beds at the ambience level, thunder at the loud level (`sfxmix.mjs MIX`);
  `indoor` low-passes it all. `sound: false` = no stem. The build prints what it placed.
- Gate: `pipeline/h3/validate.mjs` runs `checkSkySpec` (names, key order, hours, shelter rects).
- Test stage: `episodes/_h3_sky_test/` — a Bellhaven street through dawn, noon, rain, dusk storm (lightning 13.2 s), night
  rain, snow, fog, night blizzard, golden hour, clear night (4 s each, 40 s).
- Regression (2026-12-09): `_h3_city_test` with and without the sky edits differs by ≤ 1 level on ≤ 3 pixels — the same as
  two renders of the same build.
- Multi-place H3 compositions register a readiness promise before loading scene modules, then signal the fast renderer once all places, ending pictures and the timeline are mounted. Snapshots have up to six minutes to initialise. Inspect the pixels as well as the CLI result.
- Known: `pipeline/h3/snapshot.mjs` (hyperframes snapshot 0.8.156) returns the FIRST capture of a run blank in city
  scenes (raising `--timeout` and warming up the page did not help; a plain puppeteer seek draws it): put a throw-away
  time first in `--at`.

## Hero highlight

**S3 default (2026-12-15).** When both the cast and the scene contain `you`, the scene compiler writes
`"hero": { "actor": "you" }` into `world.json`. A world supplied by the set takes priority. Recompiling the same episode
and scene in place preserves its explicit `hero` settings, including `false` to disable the effect. Remove the field
and recompile to restore the default. A fresh demo has its own output directory. Hand-finished stages are kept as before.
Existing packages need a fresh compile and build to pick up the default. Standalone worlds without `hero` still render unchanged.

`channel/h3/engine/hero.js` (`createHeroHighlight`) makes one figure read first among the extras and the dead — the H3 answer to
the H2 rig's `halo` stroke. Screen-space, drawn over the finished frame of either composer (toon + ink or cine); no rig, material
or composer is touched. The director mounts it when `world.json` has `"hero": { "actor": "you", … }`.
**Owner's pick (2026-12-09, comparison variant 2): colour + line + glow** — `"hero": { "actor": "you" }` alone gives exactly that
(`line: false` / `glow: false` switch one off); rim, pool and focus stay off unless a scene asks for them:

- `line { color, width, strength }` — light outline round the VISIBLE silhouette (an occlusion-tested mask: a figure passing in
  front cuts the line), `glow { width, strength }` — soft falloff outside it.
- `rim { color, width, strength, dir }` — back-light edge inside the silhouette on the side facing `dir` (screen x right, y up).
- `pool { radius, strength }` — the frame falls off in brightness away from the hero (radius = fraction of the frame height).
- `focus: true` — cine look: depth of field focuses on the hero's head instead of the camera's look point.
- `auto` (default on) — line / glow / rim fade as the hero fills the frame (full ≤ 35 % of the frame height, 30 % at ≥ 75 %).

The colour layer comes from the cast. S3 keeps the episode wardrobe. In the comparison fixture the hero wears the one saturated garment and extras are pulled ≈ 75 % towards grey.
Comparison stage `episodes/_h3_hero_test/` (`hero_compare_toon.jpg`, `hero_compare_cine.jpg`: five variants × wide / medium).
Cost: two extra scene draws per frame (flat materials, shadows not re-rendered) + one full-screen quad. Not built yet: more than
one highlighted figure, a per-shot on / off or strength track.

**In motion (2026-12-09)** — test stage `episodes/_h3_hero_motion/`, written by `node pipeline/h3/hero-highlight-test.mjs
[--look toon|cine] [--hero on|off]` (12 s: walk, run, draw, two shots; a person walks the other way in front of the hero, people
stand in front of and behind its path, one of the dead crosses in front; still wide, panning wide, push-in to medium, tracking
medium). `--hero off` renders the same stage without the highlight, so (on − off) frame by frame is the highlight alone.
- **The line and the glow sit at the hero's own depth** (`cover`, default 0.3 m): the mask target also keeps the frame's depth, and
  a hero pixel lights a neighbouring pixel only when what stands there is not more than `cover` nearer the camera. Before this
  the ring was drawn on whoever covered the hero — the person in front looked outlined. Edge pixels hold part hero, part
  neighbour with one depth value for both, so the hero side reads the farthest depth around a pixel and the receiving side the
  nearest (otherwise a thin grey ghost of the line runs along the person in front).
- At a medium framing (hero ≈ 60–70 % of the frame height) `auto` leaves the line at about half strength — it is barely there.
  The owner saw it and kept it (2026-12-09); `auto: false` or a higher `line.strength` in a world brings it back when asked.

## Cutaway camera: film a room from outside it (2026-12-09, opt-in — a camera shot without `cut` / `lens` renders as before)

A 3-D room is a closed box. A camera inside it is pinned against a wall and needs a 20 mm lens (every stage before this
pass sits at `fov` 50–54), a wide shot of a small room is impossible and a wall or a floor above always stands in the way.
`engine/cutaway.js` gives the camera what a film set has — walls that come out and no roof — from data, and
`pipeline/h3/cam-gate.mjs` checks that the camera really sees the people the shot is about.

**World side** (`world.json`, once per place):

```jsonc
"rooms":  { "hall": { "box": [[-9.375, 0, -4.075], [5.675, 3.65, 4.375]] } },   // the room's CLEAR inside (inner faces)
"levels": [ { "id": 0, "y": [0, 3.66] }, { "id": 1, "y": [3.66, 7.2] } ],        // storeys — only for a place with more than one
"wallCap": "#12161a",                                                            // optional: full-height walls get a flat ink top face
// per prefab, all optional:  "cut": "wall" | "mount" | "keep" | "backdrop"   "on": "<prefab id>"   "level": n   "cap": "#hex"
```

Every prefab has a class: **wall** (structure: `wall_box`, `ceiling_plane`, doors, shutter), **mount** (hangs on a wall or
ceiling: clock, board, lamp, pipe, CCTV, alarm), **backdrop** (`storm_backdrop`: a painted view behind a door, made for a camera
inside — gone in every shot from outside) or **keep** (floor, furniture, anything unknown). `cut` overrides it — a
`wall_box` used as a crate or a counter gets `"cut": "keep"`. `on` ties a thing to one prefab (hidden with it, and only with it).
A prefab's storey is read from its height (`ceiling_plane` belongs to the storey under it); `level` overrides.

**Shot side** (`scene.json → camera.shots[]`):

```jsonc
{ "t0": 8, "t1": 17, "lens": "normal", "cut": { "room": "hall" }, "subjects": ["you", "officer1"],
  "pos0": [-2.6, 3.0, 19.4], "pos1": [-1.4, 3.0, 19.4], "look0": [-2.2, 1.3, 0], "look1": [-1.6, 1.3, 0] }
```

- `cut.room` — the room being filmed, or a list (`["hall", "corridor"]` = the floor plan in one frame, `["hall", "office_up"]` =
  two storeys like a dollhouse). `cut.hide` / `cut.keep` = prefab ids added to / taken out of the result. `cut.lift: n` hides
  every storey above `n` (`false` = never); `cut.share` = the threshold of step 1 (default 0.12); `cut.shadows: true` = the
  hidden things still cast their shadows in this shot (default: they cast none, see below).
- `lens` — `"wide"` 24 mm · `"normal"` 35 mm · `"long"` 50 mm · `"tele"` 85 mm, or a focal length in mm; an explicit `fov` wins.
  Outside the room the camera is far back on a longer lens: the whole room in frame without wide-angle distortion.
- `subjects` — who the shot is about, for the gate (default: the hero, `world.hero.actor` or `you`).

**The rule** (`resolveCut(world, shot)`, the same function in the browser and in the gate):

1. Structure goes when it **hides a real share of the room from the camera**: sight lines run from the camera to points filling
   the room's air, and a wall-class prefab that cuts 12 % of them or more is hidden. The wall in front goes; a corner view takes
   two walls; a camera high above takes the ceiling; a side wall seen edge-on, a post or a pillar in the foreground stays.
   A prefab wholly inside a filmed room never goes, and nothing goes while the camera is inside the room.
2. With the camera above the room's top, **every storey above the room's is lifted off whole** — walls, floors and furniture —
   and the room's own ceiling goes too (a `ceiling_plane` has no upper face; its lamps would hang in the air).
3. What belongs to a wall that went goes with it: the other pieces of the same wall plane around the room (a lintel, the strip
   over a window), the doors standing in it, the mounted things nearer to it than to a wall that stays.

The hidden set is **fixed for the whole shot** (the union over the start, middle and end of the camera move): nothing appears or
vanishes inside a take; it changes only at a cut. **The lamps of hidden things still shine** (a hidden mesh is skipped in every
camera pass — colour, ink outline, AO, hero mask — by emptying its draw range in `onBeforeRender`; `visible` is not touched, so
lights inside a prefab stay on): the room's brightness was measured the same in all eight test shots. **Hidden things cast no
shadow** by default — in the first test they still did, and the shadow of a wall or door that is not there (a strip along the
opened edge, a door's patch on the floor) was the most visible flaw. `cut.shadows: true` keeps them (the shadow pass does not
call `onBeforeRender`, so the mesh is still drawn into the shadow maps): for a sun-lit place whose lifted roof must keep the
room as dark as in the shots from inside.
The cast is never cut.

**Gate** — `node pipeline/h3/cam-gate.mjs <episodeDir> [--verbose] [--scene other.json]`, run by `validate.mjs` (so by `build.mjs`):

| code | level | meaning |
|---|---|---|
| `[CAM_BLOCKED]` | error | a subject is in frame but behind standing structure for half the shot or more (head and chest lines both cut) |
| `[CAM_IN_WALL]` | error | the camera is inside a `wall_box` that is still standing |
| `[CAM_CUT]` | error | a cut names a room or prefab id that `world.json` does not have, or an unknown lens |
| `[CAM_BLOCKED]` | warning | another actor is in frame the whole shot but never seen — behind a wall on purpose? |
| `[CAM_CUT]` | warning | a cut that hides nothing |

`--verbose` prints, per shot, the lens, the hidden prefabs and how long each actor is in frame / hidden and behind what — read it
before taking a snapshot. Limits: an actor is two points (1.5 m and 1.05 m above the feet: a body on the floor is judged as if
standing); doors and furniture are not occluders; prefab boxes of doors and decor are estimates (`prefabBox`).

**Wall openings** (2026-12-10) — `wall_box` `openings: [{ x, y, w, h }]` cuts window / door holes in ONE wall (x = the hole's
centre along the wall from its centre, y = its bottom above the wall's base); with `collider` the solid parts round each
hole register as `<id>:p0 / s0 / h0 …`. Use it instead of piers + sill + header boxes: box joints draw a seam line (AO / ink).

**Wall caps** — `world.wallCap` (or `cap` on one `wall_box`) draws the TOP face of full-height walls (≥ 2 m) in flat ink: from
above a cut wall reads as a cut wall, not as a stretched wall texture. Opt-in, because low `wall_box` blocks show their tops in
ordinary shots.

**Building a place for it** — the floor must run under every room (a back room without floor is a hole from above); the outside
faces of walls and whatever stands outside (rain, a dark shell behind a door) are in the picture once the camera is outside.

**A tool, not the default look** (owner 2026-12-09: "this is a film system") — the shots of an episode are film / TV camera
work: eye-level and over-the-shoulder set-ups inside the scene, close and medium sizes on the beats, moves that follow the
action. The cutaway is there for when a shot needs it. Its everyday use is the invisible one — a wall taken out behind the
camera so a normal film shot can stand back on a longer lens (the viewer never notices a wall is gone). The views that SHOW the
cut (dollhouse, two storeys, the floor plan from above) are rare beats: an establishing shot of a place, a layout the story
needs the viewer to understand — never the way a scene is covered.

**Planning notes** — a room wants one camera side per scene (keep the 180° line: the same wall stays out); a cut state never
changes inside a take; the void beyond an opened wall is the world's `background` colour, so keep the frame on the room or let
the dark read as the set's edge; a new prefab type gets its class in `CLASS_BY_TYPE` and, if it is not a plain box, its box in
`prefabBox`. Test stage: `episodes/_h3_cutaway_test` (the custody hall + corridor with an upper storey; eight shots — the old
pinned camera, wild wall, corner, crane with the roof and upper storey off, two storeys, the floor plan, a corridor travelling
shot, a long lens through the wall; `scene_blocked.json` = the wild-wall shot without its cut, which the gate refuses).
Not in this pass: a true section cut (a clipping plane with the cut faces filled in ink, orthographic camera) and the section
sliding through a building — the rule above removes whole prefabs, it does not slice them.

## Camera kit: film set-ups by name (2026-12-09, opt-in — a camera shot without `frame` is the old pos0 / pos1 shot)

**Owner rule (2026-12-09), the reason for the design:** this is a film system, so the kit speaks film — but cinematic camera
work goes ONLY on the beats that need emphasis, in moderation: a viewer tired by camera work misses the story. The kit therefore
has two halves, and the gate keeps the second one rare.

| CALM coverage — the body of every scene | ACCENTS — a few beats per scene |
|---|---|
| `wide`, `full`, `medium`; a two-shot; over-the-shoulder | `close`; `angle: "low" / "high"`; a `move` (push-in, pull-out, arc, crane) |
| locked off (`follow: "still"`) or a tripod pan (`"pan"`, default) | `follow: "track"` (the camera travels with the subject); a tele lens |

`engine/camera-kit.js` (pure arithmetic, shared by the director and the gate) builds the camera from where the bodies are:

```jsonc
// scene.json → camera.shots[]
{ "t0": 17, "t1": 21.3, "frame": { "two": ["officer1", "officer2"], "size": "medium", "from": 0 } },             // calm
{ "t0": 26, "t1": 30.5, "frame": { "ots": ["you", "zHoodie"], "shoulder": "right" } },                            // calm
{ "t0": 30.5, "t1": 34.5, "frame": { "on": "you", "size": "medium", "from": 60, "axis": ["you", "zHoodie"] },
  "move": { "size": "close" }, "beat": "the first shots" },                                                        // accent
{ "t0": 42.5, "t1": 50, "frame": { "on": "you", "size": "full", "from": 0 }, "follow": "pan", "cut": { "room": "hall" } }
```

- **`frame`** — who: `on: "id"` or a list (all of them in frame), `two: [a, b]` (square to the line between them), `ots: [a, b]`
  (over a's shoulder onto b; `shoulder`, `back` = metres behind it, default 2.2). **`size`**: `wide` (the figure ≈ 25 % of the
  frame height), `full` (≈ 43 %), `medium` (waist up), `close` (head and shoulders), or a number = the metres of height the frame
  shows at the subject. **`from`**: where the camera stands, compass degrees round the subject — 0 = on the +z side looking
  toward −z, 90 = on the +x side (a two-shot takes the side of the line nearer to it). `angle: "eye" | "low" | "high"` or
  `height` (camera y); `shift: [x, y]` puts the subject off-centre (0.33 = a third); `axis: [a, b]` marks a single as part of a pair.
- **`follow`** — `"pan"` (default): the camera stands where the shot starts and turns with the subject; `"track"`: it travels
  with the subject; `"still"`: nothing moves. The subject is followed through a 0.7 s window, so the camera does not copy a twitch.
- **`move`** — the END state: `size` (push-in / pull-out, even to the eye), `from` (arc), `height` (crane), `back` (ots), `ease`.
- **`lens`** as in the cutaway pass; default by size: wide / full 35 mm, medium and ots 50 mm, close 85 mm.
- **`beat`** — the story beat an accent is there for. An accent without one is advice from the gate.
- **With the cutaway** — a framed camera often lands where a wall is, or outside the room: add `cut: { room }` and the wall
  behind the camera is out (the invisible use — nothing of the cut is in frame at `full` or tighter; a `wide` from outside
  shows the floor's edge and the void, so it reads as a cut).

**Where the bodies are** — the director samples posed feet and heads on the same 10 Hz grid as the camera gate. During setup, `cameraBake` caches the two neighbouring samples for each sight line, cut, or entrance. It fills the complete smoothing window for moving shots, then playback reads only the finished table. A body on the floor is framed where it lies and a still shot can lock to where a body stood at the cut. Static city collision boxes are filtered by 8 m cells before the exact local test. Moving objects remain in order, and edits or deletions invalidate the affected cache. The gate has no figures: it estimates from path / motion track / track `pos` with the head 1.5 m up.

**Gate** (`pipeline/h3/cam-gate.mjs`, same command) — errors: `[CAM_FRAME]` (unknown actor, an actor never on stage in the
shot, bad size) next to the cutaway's `[CAM_BLOCKED]` / `[CAM_IN_WALL]` / `[CAM_CUT]`, now run on the kit's camera (a kit camera
keeps 0.3 m clear of walls, because the gate's bodies are estimates). Advice, never a fail, and only for a scene that uses the kit:

| code | meaning |
|---|---|
| `[CAM_RHYTHM]` | accents take more than 15 % of the running time (`scene.camera.accentMax`), two accents back to back, or an accent without `beat` |
| `[CAM_AXIS]` | two shots of one pair in a row from opposite sides of the line between them (180° rule) |

Every run prints the rhythm line — `still 42 % · pan 43 % · drift 0 % · accent 15 % (limit 15 %)` — and `--verbose` the kind of
each shot with its reasons, the set-up and the camera position.

**Test stage** `episodes/_h3_camera_kit_test` — the custody scene covered in 13 shots: a wide, pans with the hero, a two-shot,
an over-the-shoulder, a medium, full shots from where a wall is, and three accents with their beats (push-in on the first shots,
low close-up when cell four bursts open, an arc at the end) = 15 % of 72 s. `scene_loud.json` is the same scene shot the wrong
way (accents on 49 %, the line crossed): the gate's advice in full.

**Known limits** — `from` is a compass direction, not "in front of / behind" the actor (no facing is read); other bodies and
furniture between the camera and the subject are not checked (look at the frame); the over-the-shoulder head is large on this
rig (≈ a third of the frame width); no rack focus, no handheld; a `wide` needs room — in a small place it wants the cutaway.

## Score & Spatial Ambience Engine (2026-12-10, `pipeline/h3/audio-score.mjs`)

Complements `sky-audio.mjs` (weather) and `fx-foley.mjs` (F9 event foley) across `compile-scene.mjs`, `build.mjs`, and `episode.mjs`:

- **Spatial Ambience (`resolveStageAmbience` + `buildStageAmbience`)**: classifies space from `set.mjs` (`world.category`, `world.outdoor`, `world.lighting.hour`, `world.rooms`, `world.prefabs`, `world.sky`) across `police_station` (control / booking / cells / dock), `sewer`, `metro_station`, `street`, `supermarket`, `hospital`, `school`, `fire_station`, `warehouse`, `office`, `residential`, `roof`, `dock_water`, `park`, `parking`/`yard`, and `default_interior`. Joins all library takes (`takeOf`) in a seeded non-repeating shuffle with 3 s equal-power crossfades and LUFS matching, applies indoor/tunnel EQ, trims `-2.5 dB` when `sky_weather.wav` is already active, and self-ducks via a 50 ms RMS / 400 ms smoothed voice profile (`100 ms` lookahead, ≥ 14.5 dB under narration: `MIX.ambience.gap` −33 LUFS / `under` −35+ LUFS).
- **Script-Beat & Tension Score (`planSceneMusicCues` + `planEpisodeMusicCues` + `buildBgmStem`)**: plans `music_cues` from `[COLD]`/`[HOOK]` (`curious`/`suspense`), `[DANGER]` (`suspense`), `[FIGHT]`/`[BEAT]` (`tension`/`climax`, merged across adjacent beats and places), `[MEMORY]` (`somber`), `scorecard` (`calm`), and `fileclosed` (`ending`). Selects non-repeating full `gemini-*` tracks from `channel/audio/library.json` (4 s `acrossfade` chaining if a cue exceeds track length), applies a 2.4 kHz `-2.5 dB` speech presence carve, and ducks between `bgm_volume_under_voice` (0.11) and `bgm_volume_open` (0.32 in pauses ≥ 1.2 s) before `render.mjs`'s final −14 LUFS two-pass linear `loudnorm`.
- **Opt-out / overrides**: silent test stages (`scene.audio: {}` without `narration`, `ambience`, or `music_cues`), `scene.ambience: false`, `scene.bgm: false`, or hand-mixed `scene.audio.fx` (without explicit `scene.ambience`) remain silent / untouched.

## Living Crowds, Evacuation Flows & Victim Handoffs (`scene.crowds[].kind: "living"`, 2026-12-11)

Extends `crowd-sim.js`, `crowd.js`, `compile-scene.mjs`, and `validate.mjs` so Day 0–3 scenes (`% CAST` living groups > 12) render via the Crowd Engine (no `"crowd instancer handles the dead only"` gap):

- **Simulation (`crowd-sim.js`)**: `kind: "living"` adds civilian palette/skin defaults, `pace.js` speeds (`walk`, `limp`, `jog`, `sprint`, `panic`), new states `CS_WALK` (11), `CS_PANIC_RUN` (12), `CS_COWER` (13), `CS_SQUEEZE` (14), weighted `exits[]`, waypoint `flow[]`, doorway funneling/wall-corner steering, panic triggers (explosion/gunfire/zombie proximity + contagion), and reactive threat flee reusing `fleeDir` / `fleeUntil` (`CS_FLEE`). Zombie crowds support `target: "living"` or `{ crowd: "<id>" }`.
- **Rendering (`crowd.js`)**: separate LOD0 pools (`nearZombiePool`, `nearLivingPool`) with living expressions, `makeLivingCrowdFaceTexture()` (`headLiving` vs `headZombie` `InstancedMesh` sharing the 10 body-part `InstancedMesh`es), and living `evalCrowdPose` states (`CS_WALK`, `CS_PANIC_RUN`, `CS_SQUEEZE`, `CS_COWER`, upright `CS_FLEE` / `CS_BANG`).
- **Instanced real figures (2026-12-11, owner: "tại sao zombie đám đông không dùng các variant model của zombie bình thường"):** `crowd-instanced.js` draws every crowd member between the LOD0 pool and `midDist` (crowd spec, default 40 m; 0 = off) with the REAL rig3 D figure: 3 look variants per kind (`CROWD_VARIANTS` dead: hoodie / shirt / jacket + messy_zombie hair; living: shirt crop / shirt bob / jacket), one hidden driver figure each; every part (skinned body + garments, rigid head / hair / hands, hull) is one InstancedMesh; per frame the driver is posed with the member's `evalCrowdPose` and its joint matrices go to a float texture row that the vertex shader skins from (shadow depth too). Per instance: root transform (height, crush), shirt / trouser colour (marker-coloured materials), face expression (one face mesh per `CROWD_EXPRS`), char / embers. Left out: bend-fold morphs. Cost: 300 dead ≈ the same snapshot time as the capsules (12 → 13 s for 6 frames); `fx-seek-check` on `_h3_crowd_test` PASS. LOD1 capsules (past midDist) use rig3's surface, the dead's face texture with glowing eyes, an ink hull and zInk forearms. The compiler's dead crowds ask `maxNear: 16`.
- **No body through a closed wall (owner 2026-12-11: "các zombie tuyệt đối không được xuyên thấu qua các vùng tường kín"):** `crowd-sim.js` treats every `wall_box` as solid unless it says `collider: false` (compiled sets carry no collider field — before, their walls let crowds through); a wall keeps a body off its FACE by radius + reach (`WALL_REACH_DEAD` 0.36 m: head and arms lean forward; `WALL_REACH_LIVING` 0.14 m), only by the radius past its end so door jambs stay passable; a step that crosses a wall's mid-plane in one tick goes back; spawns avoid the band; a body that falls turns to the nearest way that does not lay it across a wall. Check: 0 of 7k sampled positions too close on `_h3_crowd_test` + `s02_gym_doors` (222 before). Override passes (ink normals in `renderer.js`, soft-particle depth in `fx-scene.js`, hero mask in `hero.js`) draw the instanced crowd through `crowd-registry.js` (`crowdInstHide` / `crowdInstDraw`, a skinning copy of the override material) — without it they drew every member in the driver's rest pose, the faint outlined "wire figures" seen through walls.
- **Full-Actor Handoff (`handoffs`)**: `handoffs: [{ actor, at, member?, near?, guideDur? }]` hides the promoted crowd member (`visible: false` at `t >= at` across LOD0/LOD1 and collision separation) while the matching full `rig3` actor (`showAt: at`, palette/transform via `crowdSim.handoffPose(actorId)`) takes over to run existing `bite` / `turn` clips (`turn.js` / `bite.js`). Probe: `node pipeline/h3/motion-crowd-living.mjs` → `episodes/_h3_crowd_living_test/`.

## Crowd motion: smooth, orderly, real pace (2026-12-11)

Owner on the H3-E903 test render: "Các đoạn đám đông mô phỏng đang có cảm giác giật và lộn xộn hơi bị nhanh quá so với
môi trường thực tế." Causes and the fix, all in `crowd-sim.js` (bake) + `crowd.js` (pose); the bake stays 10 Hz:
- **Velocity with body limits (`KIN`)**: every member on its feet has a velocity that changes no faster than a body can
  (living walk 1.4 m/s² up / 2.4 down, run 3.0 / 3.6; the dead 1.9 / 2.6; a dead body still drifting 0.7) and a facing
  that turns at most `turn` rad/s toward a calmed heading (an EMA of the velocity; the slower a body goes the slower it
  turns: a jostle in a jam is a side-step, not a spin). A body brakes into its stop (not at a flow waypoint it walks past).
  Velocity after a tick = what the body really did (the solver may have held it back).
- **Steering, not shoving (`steerVel`)**: from a snapshot of the tick (order-free) each member queues behind the one in its
  way (matches its forward speed, keeps ~0.5 m; `queue` 1.0 living … 0.55 the dead, who press on), side-steps early to
  the side with room (`sidePref` when centred), turns away from a coming collision (time to closest approach under
  `look` s), and keeps a little personal space. The separation / wall / door solver is unchanged and is only the
  last-resort constraint now (overlap ≤ 10 % standing holds).
- **Smooth path**: after the bake a 5-tap binomial pass smooths x / z / yaw of every body on its feet (`SMOOTH_STATES`,
  no handoff window, flat ground), keeping a point only when it is no deeper in a wall / box / closed door and no closer
  to a standing neighbour than 90 % of two radii; `evalMember` reads those ticks as a Catmull-Rom spline (`crOk` flags:
  falls, throws and handoff snaps read straight). Yaw is spline-read on the unwrapped angle.
- **Feet on the ground**: the gait phase of a moving tick (`MOVE_STATES`) = distance really travelled / `crowdStride`
  (`CROWD_STRIDE`: metres per gait cycle at height 1 from the pose's leg swing — walk 1.3, chase 1.75, run 2.1, shamble
  1.0, squeeze 1.25; each body ±6 % `strideK`, so a file of runners never steps in lockstep). Before, the legs ran at speed / 1.12–1.28: a panic run cycled ~1.9× too fast (the "hurried" look)
  and a member held by the crowd kept running on the spot. The gait shown follows the real speed with hysteresis (a slow
  runner in a jam walks, a stopped one stands / cowers / squeezes), a locomotion state is kept ≥ `DWELL` 0.35 s, and
  `crowd.js crowdPose` blends from the state before over 0.3 s (`prevState`, `stateAge` from the bake) — no one-frame pops.
- **Real pace by state**: the dead with a chase pace (`z_chase`; an old `z_run` / `run` = the chase, the dead have no run)
  do not all charge at once. A member far from its target (> `noticeR`, default 18 m) shambles toward it (z_shamble);
  once it notices (target within `noticeR`, audible event or a stirred dead within 3 m) it brakes and pivots.
  [Z13](h3-zombie-v3.md#z13--phản-ứng-trước-khi-đuổi) uses the longer of the individual delay (0.2–1.5 s)
  and the turn time (0.48 s + 0.22 s per radian). Explicit speeds, timed routes and handoffs retain the previous drift.
  The cue directs the head. The selected route directs the pivot and chase. Individual speed spread: the dead 0.80–1.12,
  the living 0.88–1.10. The living panic after their own
  delay (`alarm`: shot 0.15–1.0 s, blast 0.1–0.7 s, scripted `panicAt` / `panic: true` 0–0.6 s, a dead within
  `panicRadius` 0.15–0.6 s, contagion 0.3–0.9 s) and run at their own pace (`panicK`: 200–252 % of the walk, was 252 %
  for all) reached over ~1 s. The spec still wins: `speed` (crowd or member) is the exact speed; `pace` is the top pace;
  `stir: false` = the old instant charge (still limited by `KIN`).
- **[Z14 sound pursuit](h3-zombie-v3.md#z14--đổi-đích-theo-tiếng-động)**. The scene compiler preserves optional sound locations before camera planning. `zombie-hearing.js` samples sources at emission. `motion-obstacles.js` supplies the same walls and doors to both consumers. `crowd-hearing.js` changes the active destination before steering and preserves prior turns for seeks. `zombie-approach.js` uses settled actor positions and recompiles only available foreground roles through the normal gait and IK pipeline. An actor's authored commitments take priority. Unpositioned audio stays audio-only.
- **[Z15 investigation](h3-zombie-v3.md#z15--tìm-kiếm-khi-mất-dấu-âm-thanh)**. `zombie-approach.js` schedules a search at each reachable stop. `crowd-hearing.js` starts one on arrival or sustained lack of movement and releases the sound destination on expiry. `zombie-search.js` samples the recorded intervals in absolute time, blending interrupted head and shoulder turns into the next reaction. Film extras and foreground motion share the gesture without changing the foot solver. Set `search: false` on a motion or crowd to retain Z14 behavior.
- **[Z16 sound routes](h3-zombie-v3.md#z16--đường-vòng-tới-nguồn-âm)**. On sound acquisition, `zombie-route.js` runs bounded A* over visible corners and doorway approaches in the existing obstacle map. Solid checks include both ends of each crossing. Door state is sampled at planning time. `zombie-approach.js` compiles connected gait cycles with the initial gaze aimed at the original source. `crowd-hearing.js` holds the intermediate points while `crowd-sim.js` retains collision response and final braking. Set `detour: false` on a motion or crowd to skip this planner.
- **[Z17 waiting at doors](h3-zombie-v3.md#z17--chờ-cửa-mở)**. `motion-doors.js` supplies passage times for sight, sound, routing, the crowd collision solver and queue release. `zombie-door.js` checks the crossing time and chooses an alternate route or a waiting position on the approach side. A foreground track schedules a conditional departure within the search interval. The crowd solver checks the live door each tick, including pressure breaks. Both retain the original sound point and cancel the wait when a new target wins. Foreground tracks compile before crowd simulation and only know authored break times.
- **[Z18 claw contact](h3-zombie-v3.md#z18--cào-cửa-khi-chờ)**. `motion-obstacles.js` records the thickness and first movement of a solid hinged leaf independently of passage time. `zombie-approach.js` schedules an optional contact on a foreground wait cue. `zombie-scratch.js` slows both hands on arrival, then uses two-bone arm IK to slide the nearer claw along the stationary surface. A new bearing or the start of door movement releases the wrist. The root and feet retain their Z17 timing. The mesh test checks both hands against the rendered Rig D claw.
- **[Z19 scratch sound](h3-zombie-v3.md#z19--tiếng-cào-thu-hút-đám-đông)**. After actor contacts settle, `compileSceneTracks` samples the reach midway through each surviving stroke. `track.scratches` records the surface point, door ID and scene start and end. `scratch-foley.mjs` converts these times to the playback clock and selects a wood or metal recording. Film, the crowd audit and other full-scene checks pass the compiled `tracks` to `compileCrowds`. Crowd and named listeners share `scratchEvents` for positive `motion.scratchRadius` values, independent of the audience mix.
- **[Z20 named listeners](h3-zombie-v3.md#z20--vai-riêng-nghe-tiếng-cào)**. After confirmed contacts, `zombie-approach.js` replays direct sounds and the fixed set of strokes once for eligible free tails in actor ID order. Scheduled scratchers and roles with `motion.hearScratches: false` keep their direct tracks. Direct pursuit and door resumption take priority. `zombie-listeners.js` checks routes and arrival occupancy for six marks on the listener's side, clear of the swing. Only successful reactions replace tracks and invalidate pose and contact caches. This pass cannot create more strokes or transfer the original goal. Test with `node --test pipeline/h3/zombie-listeners.test.mjs`.
- **Hero-set dressing is solid to the crowd too**: a `dressing` prefab's `colliders: [{ p, s }]` (a shelf unit) joins the
  crowd's solids (H3-E903 s04: civilians walked through the dock shelf). Parked vehicle bodies are the vehicle-collide pass.
- **Seek-identical**: `bakeTick` snaps a time that lands on a tick, so a render block that starts mid-way (t = start +
  n/30, another float) reads the same tick — the 1-in-3-frame offset in H3-E903 s04 (2:29–2:31) was the state read from
  the tick before at k ≈ 1.
- **Measure**: `node pipeline/h3/crowd-check.mjs <stageDir> [--json out]` — accel / jerk, direction change and yaw step
  per frame, foot slide, pace % of the walk per state, onset spread (when each member first reaches 70 % of its top
  speed), overlap, seek. Before → after (p95): E903 s04 accel 124 → 2.8 m/s², turn 157° → 7.0°/frame, yaw step 20.3° →
  3.1°, foot slide mean 2.26 → 0.02 m/s, seek 2 → 0 member-frames; `_h3_crowd_test` turn 8.3° → 3.1°, foot slide
  0.88 → 0.02, the door horde onset 0.07 s for all → 0.67–1.37 s; `_h3_crowd_living_test` accel 26.6 → 3.1, yaw step
  33.9° → 4.5°, panic run 254 % → 201 % median. Door break in `_h3_crowd_test` 3.8 s → 5.1 s (the horde arrives later); commuters
  through the door in `_h3_crowd_living_test`'s 14 s 45 → 33 (an orderly queue, panic person by person).

## Crowd Mound Climbing (`scene.crowds[].mound`, 2026-12-10)

Opt-in schema, simulation, 2-tier LOD poses, auto-foley, and demo stage (`checkCrowdMoundSpec` / `compileCrowds` in `channel/h3/engine/crowd-sim.js`, `evalCrowdPose` / `createCrowdRenderer` in `channel/h3/engine/crowd.js`, `pipeline/h3/validate.mjs`, `pipeline/h3/fx-foley.mjs`, demo `pipeline/h3/motion-crowd-mound.mjs` -> `episodes/_h3_crowd_mound_test/`) for slow multi-zombie clambering mounds against a wall/obstacle (individual zombies in `motion.segs` remain governed by `ZOMBIE_CLIMB` / `ZOMBIE_LADDER`):

```jsonc
"mound": {
  "wall": "outer_wall",        // world.prefabs id (solid wall_box); OR omit `wall` and pass `at`, `normal`, `width`
  "at": [x, z],                // optional when `wall` is given; required otherwise
  "normal": [nx, nz],          // outward unit-ish vector toward approaching crowd (required if `wall` omitted)
  "width": 6.0,                // climbing span along the wall in metres (required if `wall` omitted)
  "maxHeight": 2.8,            // peak height (0, 15] m (default 2.8)
  "baseY": 0,                  // ground height at wall foot (default 0)
  "depth": 3.6,                // optional mound foot depth > 0.4 m (default derived from maxHeight / tan(slopeAngle))
  "buildRate": 0.28,           // slow mound rise m/s at base saturation (default 0.28)
  "climbSpeed": 0.48,          // slow clamber speed up the slope m/s (default 0.48)
  "slopeAngle": 38,            // repose angle 15–65 deg (default 38)
  "t0": 0,                     // optional start time >= 0 s
  "spillOver": false,          // allow topping over the wall once maxHeight is reached
  "collapseOnBlast": true,     // explosions at the base collapse the mound
  "collapseOnFire": true       // fireAreas at the base collapse/weaken the mound
}
```

## Transport & Rail Engine (Watercraft, Rail / Train, Helicopter — 2026-12-10)

Full spec & JSON schemas live in [`docs/transport-vehicles-engine.md`](transport-vehicles-engine.md):

- **Watercraft** (`channel/h3/engine/water.js`, `watercraft-fx.js`, `clips/watercraft.js`, `motion-board-water.js`, probe `pipeline/h3/motion-watercraft.mjs` → `episodes/_h3_watercraft_test/`): buoyancy + wave heave/pitch/roll + turn heel, oar/propeller wakes & spray bursts, shore mooring ropes, pier/quay boarding, auto-foley.
- **Rail / Train Engine** (`channel/h3/engine/rail.js`, `clips/rail.js`, `motion-board-rail.js`, probe `pipeline/h3/motion-rail.mjs` → `episodes/_h3_rail_test/`): 3D arc-length Catmull-Rom `scene.rails[]` + procedural track/ties/platforms/catenary (`createRailTracks`), two-bogie chord pinning across S-curves and grades, multi-car `consist` auto-expansion + seek-safe articulated inter-car gangway bellows (`createRailArticulation`), timeline sliding doors (`stops[].doors`) with speed safety interlock, platform ↔ train boarding & stanchion pole riding, headlights, track-clack/brake/door foley.
- **Helicopter Engine** (`channel/h3/engine/motion-aircraft.js`, `clips/aircraft.js`, rotor/blur/downwash helpers in `motion-vehicle.js`, probe `pipeline/h3/motion-heli.mjs` → `episodes/_h3_heli_test/`): seek-safe monotonic rotor RPM (`rotorRpmAt`) + tip-blur discs, 3D airspeed pitch/flare/bank, sliding doors + `door_grab_*` anchor, winch cable + 3D rope ladder (`createAircraftDecor`), skid/ladder/winch/rooftop-jump boarding, rotor downwash dust (`aircraftDownwashFx` + `fx-scene.js`), searchlight, rotor/foley cues.
- **In-Vehicle & Tracking Camera Rig + Unified Vehicle Lights** (`channel/h3/engine/vehicle-cam.js`, `motion-vehicle.js`, `camera-kit.js`, `director.js`, probe `pipeline/h3/motion-vehicle-cam.mjs` → `episodes/_h3_vehicle_cam_test/`): cabin (`backseat` over-the-shoulder, `windscreen`, `dash`, `driver_pov`, `cockpit`, `cabin`, `helm`, `aisle`) & relative tracking (`chase`, `hood`, `side`, `fender`, `wheel`, `quarter`, `orbit`, `overhead`) cameras derived from `vehicleGeo`, `glass_clear` `noInk` outline pass-through, unified `createVehicleLights` (`wrecked`/`burnt`/`blackout` cut-off), plus vehicle door/engine foley & `cam-gate.mjs`/`validate.mjs` support.

## Aircraft / Helicopter Engine (Wave 6f, 2026-12-10)

Supports helicopters (`model: "helicopter"` / `IS_AIRCRAFT`) on 3D flight trajectories (`path[].pos: [x, y, z]`) across `vehicle-geo.js`, `motion-vehicle.js`, `motion-aircraft.js`, `clips/aircraft.js`, `motion-board.js`, `motion-carry.js`, `fx-scene.js`, `city-paint.js` / `city.js`, `prefabs.js`, `director.js`, `fx-foley.mjs`, and `validate.mjs`:

- **Rotors & Blur Discs (`motion-vehicle.js`, `vehicle-geo.js`, `director.js`)**: `geo.heli` extracts `rotor_main` / `rotor_tail` pivots + radii, `door_l` / `door_r`, `winch`, and cabin dimensions; deterministic integrated `rotorRpmAt` / `rotorAngleAt` drive spinning blades + speed-scaled translucent `rotorBlurTexture` rings (`v.noInk` excluded from Sobel outline), plus `light_head` spotlight cones.
- **3D Flight Attitude (Pitch & Roll)**: longitudinal acceleration + forward cruise pitch the nose down, braking/flare pitch the nose up (`pitchAccel`, `pitchCruise`), curved turns bank smoothly into the turn (`bankScale`), and hover micro-bob + attitude fade smoothly to zero on skid touchdown (`spec._ground`).
- **Rotor Downwash (`aircraftDownwashAt`, `aircraftDownwashFx`, `fx-scene.js`, `city-paint.js`, `prefabs.js`)**: `attachAircraftEnv` computes the exact surface/rooftop elevation `groundY` underneath the aircraft; `aircraftDownwashFx` emits deterministic radial `pools.dust` puffs and `"downwash"` timeline beats; `uDownwash[4]` shader uniforms bend & flatten both city grass tufts (`city-paint.js` / `city.js`) and standalone `grass_patch` prefabs (`prefabs.js`).
- **Skid Boarding, Rope Ladders, Winch, & Rooftop Jump (`clips/aircraft.js`, `motion-aircraft.js`)**: `board` / `alight` supports skid step-in (`heli_board_skid`/`heli_alight_skid`), hanging 3D swaying rope ladders with keyframed or `deployAt`/`retractAt` curves (`how: "rope_ladder"` up via `climb_rope` + `heli_ladder_in`, and down onto ground or rooftops via `heli_ladder_out` + `climb_rope_down`), hoist winch hangs (`heli_winch_hang`), and rooftop jumps (`how: "jump"` -> `heli_jump_out` + gravity `fall_air` + `land_roll` settling at `toY`), with multi-actor overlapping sliding-door interval merging. Zombies are blocked from helicopter rope ladders/climbs via `ZOMBIE_CLIMB`.
- **Auto-Foley & Verification (`fx-foley.mjs`, `pipeline/h3/motion-aircraft.mjs`, `pipeline/h3/motion-heli.mjs`)**: auto-cues `helicopter-idle-close`, `helicopter-lift-away`, `helicopter-river-pass`, `helicopter-lurch-far`, `helicopter-wind-down`, `heli-landing-close`, `helicopter-door-slide`, and `rope-ladder-climb`. Stage `episodes/_h3_aircraft_test/` (`node pipeline/h3/motion-aircraft.mjs --probe`, `validate.mjs`, `motion-check.mjs`, `build.mjs`, `snapshot.mjs`) + `episodes/_h3_heli_test/` + all Wave 6 regression probes clean.

## Wave 7 — survival life (2026-12-11)

Everyday survival acting across `motion-handoff.js`, `item-keys.js`, `board-up.js`, 69 new clips (rows 50–58), 6 new City Kit items (`plank`, `fixings`, `cutlery`, `fire_starter`, `zip_tie`, `duct_tape` in `review`), S3 compiler support (`compile/survival.mjs` + `lexicon.mjs`), and probe gates:

- **Item hand-off & joint-key core (`channel/h3/engine/motion-handoff.js`, `channel/h3/engine/item-keys.js`, opt-in via `director.js`)**:
  - `scene.placedItems[]` places furniture/appliances with slot metadata and world colliders; Wave 7 `scene.items[]` (`{ id, kit: { id, variant, params }, at: { world | place+slot | actor+hand | mount } }`) tracks movable props; `actor.motion.items[]` sequences `take`, `stow` (into bag/backpack with rising `fill` param or body mount), `put` (world or place+slot resting flush via `surfaceRestOffset`), `give` (actor-to-actor), `draw`, and `grip2` (two-hand IK onto `grip_l`). Supports clip `grab`/`release` tags (`t: "clip"`).
  - `scene.itemKeys[]` drives placed item joints via explicit `[t, v, ease]` curves or `by: { actor, clip, hand? }` derived deterministically from the actor's fist path between `grab` and `release`.
- **Fortify prefabs & moving colliders (`channel/h3/engine/board-up.js`, registered in `prefabs.js`)**: `board_up` spawns boards and nails at their nail times matching `fx-break.js` `addBoards` geometry (`len = w + 0.3, bh = 0.16, bt = 0.03`) with hero-set state helpers; `tipped_furniture` + `createMovingCollider` update AABB/OBB colliders deterministically with `t`.
- **Clip families (rows 50–58, `channel/h3/engine/clips/index.js`)**:
  - `survival-search.js` (rows 50–51, 18 clips), `survival-fortify.js` (rows 52–53, 11 clips), `survival-camp.js` (rows 54–56, 24 clips), `survival-hands.js` (row 57, 7 clips incl. additive `hand_tremble`), `survival-pair.js` (row 58, 9 clips incl. `zip_tie_wrists`/`zip_tied` pair and `hug_knees_up`/`sit_wall_up`).
- **S3 compiler (`pipeline/h3/compile/survival.mjs`, `pipeline/h3/compile/lexicon.mjs`, 1-line hook in `compile-scene.mjs`)**: matches rows 50–58 verbs (replacing the 4 legacy `needs` gaps), picks furniture/openings/items from marks/dressing/loadout (or reports gaps), walks/seats actors at working spots, and emits `placedItems`, `items`, `motion.items`, `itemKeys`, `board_up`, `tipped_furniture`, `tally` decals, `fire` FX, and additive `hand_tremble` layers.
- **Verification & gates**:
  - `node pipeline/h3/motion-wave7-core.mjs --probe` (`episodes/_h3_wave7_core/`)
  - `node pipeline/h3/motion-wave7-survival.mjs --probe` (`episodes/_h3_wave7_survival/`): `HAND_OFF_PROP`, `PROP_POP`, `THROUGH_FURNITURE`, `HAND_IN_HEAD`, `HAMMER_MISS`, `SEEK_DETERMINISTIC`, `validate.mjs`, `motion-check.mjs`
  - `node pipeline/h3/test-s3-survival.mjs` (`pipeline/fixtures/H3-E904_script_final.md`)
