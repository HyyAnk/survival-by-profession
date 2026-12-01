# H2 Engine Architecture & Maintenance Guide

## 1. Modular Engine Source (`channel/h2/src/`)

`channel/h2/rig.js` and `channel/h2/stage.js` remain classic single-IIFE browser/Node-VM bundles so every consumer (`build.mjs`, `preview.mjs`, `reel.mjs`, `sheets.mjs`, `engine-node.mjs`, `regress.mjs`, HyperFrames) loads them with zero runtime overhead.

Their source-of-truth modules live under:
- `channel/h2/src/rig/` (35 modules + `_header.js` / `_footer.js` / `manifest.json`)
- `channel/h2/src/stage/` (72 modules + `_header.js` / `_footer.js` / `manifest.json`)

The bundle is the modules concatenated **in manifest order** (not file-name order), then any module the manifest does not
list in file-name order (see "Working on the engine without merge conflicts"), joined by LF. Every module runs in the
same outer scope, so ORDER MATTERS: a later pass may patch / wrap what an earlier one defined (`OBJ.x = { ...OBJ.x, … }`,
`POSE.y = …`). Moving code between modules is only safe when the concatenation stays the same — `h2-bundle --stats` shows the sha.

### Workflow
Edit the focused module inside `channel/h2/src/rig/` or `channel/h2/src/stage/`, then rebuild:

```bash
node pipeline/run.mjs h2-bundle          # rebuild rig.js & stage.js + node --check
node pipeline/run.mjs h2-bundle --check  # verify dist matches src byte-for-byte
node pipeline/run.mjs h2-bundle --stats  # print module line/size breakdown
```
Line endings: the bundler reads every module through CRLF → LF and writes LF (2026-11-23; tools on Windows had written some
modules CRLF, some LF). `.gitattributes` keeps LF on checkout.

### Working on the engine without merge conflicts (infra pass 2026-11-24)
Episode sessions and engine passes run at the same time, and every one of them used to edit the same few files (manifest last
line, the `S.m<n>` flag line, the motion number in `init.mjs`, the two dists, ENGINE_INDEX) — git stopped on all of them at every
merge, and two passes once took the same motion number. Now:
- **A new module is a new file, never a manifest edit.** The bundler appends every `<digits>…` `.js` file of the folder that
  `manifest.json` does not list, in file-name order, after the listed ones. Name it to sort last (`99t_<pass>.js`, `99u_…`); the
  manifest only keeps the order of the modules it already lists (that order is not alphabetical — never re-sort it).
- **A new motion level comes from the registry:** `node pipeline/h2/motion-level.mjs reserve "<pass name>" --guide <file>` picks
  the next number free in this checkout, on every local branch and in the machine-wide reservations
  (`~/.cache/sbp/motion_reserve.json`), and appends its line to `channel/h2/motion_levels.txt`. `h2-init` writes the highest line;
  `S.m37 … S.m99` already exist (`30_shot_runtime.js` makes them in a loop) — read `S.m<n>`, add nothing there. h2-bundle runs
  `motion-level.mjs check` and STOPs on a number used twice (a union merge keeps both lines, so a clash shows right away).
- **Generated files never conflict:** `.gitattributes` marks `rig.js`, `stage.js` and `ENGINE_INDEX.md` `merge=h2gen` (git keeps
  our copy; driver registered once per clone with `node pipeline/h2/merge-generated.mjs --setup`). After any engine merge:
  `node pipeline/run.mjs h2-after-merge` (bundle + engine-index + motion check), then regress + h2-smoke, then commit. `run.mjs
  build` / `h2-merge` STOP while the dists differ from src/, so a forgotten regenerate cannot reach a render. ENGINE_INDEX carries
  content hashes, not file times, so the same engine always gives the same index.
- **Engine edits happen on a branch / worktree, also while building an episode.** An episode session that needs a new engine item
  makes it in a worktree (or a branch) and merges it, instead of leaving engine modules uncommitted in the main checkout — a dirty
  main checkout blocks every other merge (H2-E039, 2026-11-24). Episode files (`episodes/`) are gitignored and unaffected.
- The module-map table below is optional: a pass describes its module in the module's own banner; add a row only for a new area.

### Module map (2026-11-23 split)
The 12 biggest modules (each 180–760 KB, named by episode range) were split at their own section headers into chunks named by
content, ORDER KEPT — the bundle came out byte-identical. A chunk name = `<old number><letter>_<what is in it>.js`; the section
banner at the top of each chunk says which pass wrote it and which guide documents it. Find a feature by `grep` over `src/`,
or by these names:

| area | rig | stage |
|---|---|---|
| core | `00_core_joints`, `20_creatures_figure` | `00_core_timeline` (hooks, motion gates, episode-id gates), `30_shot_runtime` |
| props / attire / crowds / objects | `10_attire_props`, `50_combat_kits` | `10_crowds_objects` (phone_ui apps) |
| vehicles, boats, trains, doors | — | `20a_vehicles_road_bus_ambulance`, `20b_vehicles_boats_trains`, `20c_rail_projector_shunter`, `20d_doors_e014_objects`, `96_motion_24_27_3d`, `99f_car_cabin` |
| combat | `30c_combat_e021_e022`, `95_motion_32_extinguisher`, `97_archery38` | `40a_combat_gunfire`, `40b_combat_e025_tank`, `40c_combat_strike_m14_m15`, `40d_combat_pistol_turn_e033_2f`, `60a_e026_sword_e029_cqb`, `99_motion_32_extinguisher`, `99b`–`99e` (motion 33–36), `99i_e018_fightfix` |
| motion passes | `90_motion_21_30` | `75_recap_slowmo_plx28`, `85d_motion_18_action_detail`, `92_motion_19_23`, `94a_motion_28_30`, `98_motion_31_export` |
| animals | `98_animals39`, `98b_animals41` | `99j_animals39`, `99m_animals41` |
| kit gaps (debt pass 4) | `99c_kit_gaps42` | `99l_kit_gaps42` (+ van doors in `96_motion_24_27_3d`) |
| water (motion 43) | `99d_water43` | `99n_water43` (+ one line in `60f_e029_set_pieces` wade: `it.wlFn`) |
| blasts / fire / smoke (motion 45) | `99e_blast45` | `99o_blast45` (+ the `S.m45` flag in `30_shot_runtime`) |
| barricades (motion 46) | `99f_barricade46` | `99r_barricade46` |
| injuries (motion 47) | `99t_injury47` | `99t_injury47` (+ one line in `30_shot_runtime` after `FIX18.afterAuto`: `INJ47.afterAuto`) |
| locks on doors / gates / shutters (no motion level) | — | `99v_locks` (wraps the draw of hinge / slidedoor / rolldoor; guide/locks.md) |
| small fires / cooking (no motion level, 2026-11-24) | `99t_smallfire` | `99t_smallfire` (mount pre hook `smallfire`, `H2Stage.SF`) |
| climbing / crossing (no motion level) | — | `99v_climb` (obstacles, steps `cross` / `climb` / `press`, mount pre hook `climb` — registered last so it runs FIRST —, onJoints `climb`, wrapped `OBJ.fence` / `OBJ.barrier` draws, OBJ `__cl_mesh` / `__cl_fingers`, `H2Stage.CLIMB` for foley / cross-check) |
| crowd push (motion 48) | — | `99v_crowdpush` (mount post `crowdpush48`, chained crowd hook `C._e25`, frame hook `crowdpush48_card`, `H2Stage.PUSH`; reads `H2Stage.CLIMB` when present) |
| stealth (no motion level, 2026-11-24) | `99w_stealth` (poses st_* / z_sniff / z_listen, cycles st_creep / st_lowrun, expressions held_breath / play_dead) | `99w_stealth` (mount pre `stealth49`: the steps → ordinary steps, the living, then the dead, then the living again for sneak_to; mount post `stealth49`: the awareness simulation → dead actors' steps + a chained crowd hook `C._e25`; frame hook `stealth49_cheeks`; OBJ `hide_box` / `tall_grass` / `__st49_throw` / `__st49_debris` / `__st49_pov`; gaits st_creep / st_lowrun added to GAIT / SPEED; `H2Stage.STEALTH` for stealth-check / threat-check / foley) |
| boats 3-D (motion 49) | — | `99w_boats49` (wraps OBJ.boat make / draw outermost; kinds table `KB`, mount post hooks `boats49` / `buoy49`, OBJ `mooring` / `buoy_throw`, `H2Stage.B49` events / check / seats; one line in `30_shot_runtime.js`'s boat-ride branch: `B49.rider`) |
| weather (no motion level, 2026-11-24) | `99x_weather` (props umbrella_inv / paper_sheet) | `99x_weather` (state `wxOf` from `stage.weather` / `weather_carry`; wraps OBJ.precip (only `_wx` objects take the new drawing), `secMotion` (wind on swinging hair / coats); OBJ `__wx_back` / `__wx_front` / `__wx_debris` / `__wx_fly` / `__wx_branch` / `whirlwind`; mount pre `weather` + `weather_senses`, post `weather_fire`; joints hook `weather`; one line in `10_crowds_objects.js` (crowd hook `C._wx`) and two in `99w_stealth.js` (`S._wxSight` / `S._wxHear`); `H2Stage.WX` state / at / strikes / summary / events / warn for carry.mjs, weather-check.mjs, foley.mjs) |
| boarding (no motion level, 2026-11-24) | — | `99x_boarding` (mount pre `boarding` — registered last, runs FIRST: board / alight / get_in+entry / vehicle `boarding` / `alighting` / `pile` → ordinary steps + the vehicle's door keys; reassigns `trainSeat` for the new train seats `roof:N` / `gap:N` (others fall through); adds door-leaf parts to a 3-D vehicle's mesh when a step opens a door its drawing lacked; OBJ `bd_airstair` / `bd_bridge` / `bd_ladder` / `bd_slide` / `bd_hoist`; new 3-D seats cargo / cargo2 / roof / cab_roof; `H2Stage.BOARD` check / events / entriesOf / geo for board-check / foley) |
| saddle combat (motion 52) | — | `99zi_saddle52` (mount pre / post + joints hook `saddle52`, OBJ `sd_trail`, `H2Stage.SADDLE`; one line in `96_motion_24_27_3d.js`: `TW27_SPOT` returns `rot` / `thrown`; pass 2: `TW27_SPOT` wrapped for horse riders, crowd events `C._e25ev` / `C._kills` tagged `_sd`, wobbles `_h27` tagged `_sd`; guide/saddle-combat.md, gate `saddle-check.mjs`) |
| per-episode kits / set pieces | `30a`–`30f` (E009–E024), `40_ep_e025_e029`, `60a`–`60e` (E030–E034), `70a`–`70c` (E035–E038, E019, E020), `80_robots_sp01_e016`, `96_e018_v13_items`, `97b_e018_v13b` | `50a`–`50f` (E019–E025), `60b`–`60h` (E026–E030), `70a`–`70e` (E031–E032), `80a`–`80f` (E033–E036), `85a`–`85c` (E037, E019, E038), `90a`–`90f` (SP01, E019 collapse), `94b_e038_v08`, `94c_e016_meridian`, `99h_e018_v13b` |

### Gates: motion level first, episode id only for three old fixes
A new behaviour that changes how an existing shot draws waits for a **motion level** (`cast.json → motion`, per shot
`stage.motion`). The three older fixes that were gated on the episode id (stairs, one-hand aim, plate_fade margins) are on in every
episode since debt pass 3 (2026-11-23, owner); `epSince()` stays as a no-op. Never add an id gate — take a motion level.

### Key Stage Modules
- `00_core_timeline.js`: `HOOKS` registry, `M2..M30E` gates (the episode-id gates were removed in debt pass 3: `epSince()` = true), `F13` fire, actor kinematics & `actorJoints` dispatcher
- `30_shot_runtime.js`: `mountShot`, `renderShot`, LRU lazy mount/unmount `segment` (`MAX_INACTIVE = 1`, look-ahead: the next shot mounts 1 s before its cut so its `<image>`s are loaded at its first frame), minimal DOM z-order reconciliation
- `75_recap_slowmo_plx28.js`: `H2R` time warp, `SLOWMO28`, `PLX28` WebGL plate parallax (camera-unchanged frame skip, resolution cap, `dispose`; `fire` / unfollowed `glow` shift by the depth map at their point — `mapK` / `setAt`)
- `94a_motion_28_30.js`: Motion 28 feelings, Motion 29 figure rim lights / motes / suspense / two-people, Motion 30 crowd drag
- `99_motion_32_extinguisher.js` (+ rig `95_motion_32_extinguisher.js`): Motion 32 fire extinguisher kit — `EXT32S.norm` (called in `mountShot`), the nozzle `ext_blast`, `m32_sprayMove` joints hook; rig: `grip: "auto"` prop, ext poses, matrix family `ext`, CQB field `nz`
- `99b_motion_33_accuracy.js`: Motion 33 fight accuracy — `M33S.place` (called in `mountShot` right after `resolveAutoBlows`: named weapon blows get `_sp` + `_place33` and the auto step-in in `addStrikes`), `M33S.variant` (ungated, called by `poseOf`: `<blow>~d8 / ~u6 / ~s2` names)
- `99c_motion_34_gunmen.js`: Motion 34 living gunmen — `GUN34.pre` as the mount pre hook `m34_gunmen` (gunfire `miss` → aimed points + `bullet_hit` impacts, `wound` / `disarm` → clutch + `drop` steps, before the motion-21 pass expands them)
- `99d_motion_35_hand.js`: Motion 35 hand to hand — `HAND35.pre` as the mount pre hook `m35_hand` (defend → block / miss + defender poses, `ko`, `slam` → grip + absolute `go`s + kill hit with `rest.against`, `exchange35` places living-vs-living empty-hand blows in time order)
- `99e_motion_36_dead.js`: Motion 36 — `DEAD36.pre` (mountShot, before resolveAutoBlows): a body killed and struck again lies where it fell (`_d36` read by poseBefore / spotBefore / posBefore); the motion-36 extinguisher fixes live in `99_motion_32_extinguisher.js` (`norm(st, m36)`: hand-0 swap, `comp36` kneeling composites; ext_blast body-in-the-jet; sprayMove starting pose)
- `99f_car_cabin.js`: in-car scenes (2026-11-23, no motion gate) — OBJ `car_cabin` (side / front / rear set-ups, seats via `OBJ.car_cabin.seat` + `seatCur`, the one hook in `30_shot_runtime.js`'s object-seat branch keeps a posed rider seated), OBJ `plate_scroll`, `H2Stage.CAB37`; the vehicle key `cruise` is read in `96_motion_24_27_3d.js` (`cruise37`). Guide `pipeline/h2/guide/car-interior.md`, regress set `cab37_check` (the "37" in CAB37 / cab37 / cruise37 is that pass's tag, NOT motion 37)
- `99h_e018_v13b.js` (+ rig `97b_e018_v13b.js`): H2-E018 v13b items (2026-11-23, no motion level except two parts at motion ≥ 36) — mount pre hook / onJoints hook `v13b`: step `mag`, fire_axe `carry: "shoulder"` arm IK + free-arm gestures, the low-crawl axe drag marker `J._lc13b`, `drop` of any prop (OBJ `v13_drop`), OBJ `roll` (drum / cooler bottle, pusher bend), weapon light (OBJ `v13_wlight` + a motion-29 light along the beam), `PC25.LOAD.bench` (drawn through the one-line `sp.draw` hook in `96_motion_24_27_3d.js` draw25), smoke `area` + depth-sorted smoke (motion ≥ 36); rig: the clear `reload` cycle (motion ≥ 36). Guide `pipeline/h2/guide/cast-items.md` "H2-E018 v13b items", regress set `v13b_check`
- `99i_e018_fightfix.js`: H2-E018 v13 fight fixes (2026-11-23, no new motion level: bayonet `bayo` + `stage.fg_fx` opt-in at any level; the exact fixes only where the drawn result was wrong, at cast / shot motion ≥ 36 or `stage.fix18: true`) — `FIX18.afterAuto(S)` (one line in `mountShot` after `M33S.place`: bayonet thrusts `pose: "bayo"` / `auto` + bayonet → `bayo_thrust~x..y..a..` placed like motion 33 or `bayo_down~` by the ground step-in; pitchfork fend tines on the chest + fork step back; `z_on_top` targets `ground: false`; `look_far` kept through a go by an arm-1 layer), `FIX18.afterStrikes(S)` (one line right after `addStrikes`: a tiny go that left the striker facing away at the contact; a pin's hold follows from the landed spot in the landed pose), mount pre hook `fix18_bayo` (`auto` → `bayo`), frame hook `fix18_fgfx` (order 5: `stage.fg_fx` occluder jolt / rock transforms). Guides: fight-matrix.md "Bayonet thrusts", fight-variety.md "Motion 26" (pin hold + fork fend fix), set-pieces.md "Occluder jolts", fights-combat.md "H2-E018 v13 small fight fixes"; demo `episodes/H2-E018_teacher_zombie/h2/_demo/v13f_fight.json`
- `99k_riot_axe40.js` (+ rig `99_riot_axe40.js`): Motion 40 riot kit + splitting axe — mount pre hook `riot40` (gate `S.m40`; steps `shield_take` / `shield_pin` / `split_wood`, shove → `shield_bash` + `_sh40` shield-face reach read by the step-in in `40d_combat_pistol_turn_e033_2f.js`, auto → `shield_rim`), onJoints `riot40_guard` (arm 0 holds the shield up, blended by the pose blend), OBJ `chop_block` / `woodpile`; rig: props `riot_baton` / `riot_shield { rim, lying }` / `splitting_axe`, poses, WEAPON riot_baton (bar 24) + splitting_axe (sledge 44), kinds table `VARIANTS.riot40`. Guide `pipeline/h2/guide/riot-axe.md`, regress `m40_check`
- `99m_animals41.js` (+ rig `98b_animals41.js`): animals packages 2 + 3 (2026-11-23) — gate `S.m41` (set with m37..m40 in `30_shot_runtime.js`) for idle life, slanting-walk three-quarter views, view turns, the gallop roll (fb views + the stampede rear view in `85d`); opt-in at any level: species cat / goat / pig / wolf / feral_dog / chicken, `life`, `view: "q_front" | "q_back"`, a person's `lead` (mount pre hook `animals41`: heel goes, OBJ `__lead41` rope, the dog held at the lead's end), `holding` / `hold_animal` / `put_animal` (holder windows, `_haulOrder` holder first, the animal seated in this frame's hands through the wrapped `H2_ANIM39.ride`), onJoints `animals41` (hands to / round the animal, the lead hand slack / taut); rig: `H2_A41.pre / post / fbGait` (one line each in `drawAnimal` / `fbDraw`), per-species keys `fbKind / fbHead / fbWide / fbScale / fbTail / mouthPt`, bird `tailAng`. Guide `pipeline/h2/guide/animals-farm-site.md` "Animals packages 2 + 3", regress `m41_check`
- `99l_kit_gaps42.js` (+ rig `99c_kit_gaps42.js`): kit gaps 2026-11-23 (debt pass 4) — VEH `transport_heli` (`H2Stage.TH42`: rear ramp, seats `ramp` / `ramp2` via `seatFor`), mount pre hook `kit42` (`prop.pair` → hand-0 twin, `glasses_off` / `glasses_on` → arm-1 layer steps + a facewear hider on `F.acc`, robot `was_cut` → `_death` / `_armsOff` at t −60 from a standing snapshot), onJoints `pair42` (both arms hang), OBJ `bed_line` (seat + `seatCur`). Gate `S.m42` (set with m37..m41 in `30_shot_runtime.js`) for the drawing fixes elsewhere: thermal exact cut-out grade (`40b`), `pov_arms` whole-layer roll (`90f`), `hill_sink` keep / `hold` (`80a`), `F17.drawU` low-unit cap (`00_core_timeline`, read via `CUR.m42`), far fire rows (`80f`). Ungated: the van doors (`96`, KIND.van parts), crowd `enter` keeps a mount filter (`80b`). Regress `m42_check`
- `99l_writing.js` (+ rig `99c_writing.js`): writing + signs (2026-11-23, no motion level: new types / keys only) — OBJ `writing` (single-stroke hand font `GL`, surface quad → homography, wrap + fit, tools drawn at the tip, `gripPt` = the tool's grip, marks, erase mask + dust), OBJ `sign` (held card, hands set by the mount hook, turn / raise), `word.quad` (→ wall_paint layout); mount pre hook `writing` (writer grip + prop hide + side steps + step aside; sign holder hands; a writing on an occluder sorts in front of it; `S._wrwarn` → validate); rig: poses write_desk / write_sit_desk / write_low / write_wall / hold_sign / hold_sign_high. Guide `pipeline/h2/guide/writing-text.md`, regress `wr_check`
- `99o_motion44_steps.js`: Motion 44 (2026-11-23, owner on H2-E018 fights) — mount pre hook `m44_steps` (gate `S.m44`): a short ground `go` without `face` (< 0.35 × the figure's height sideways) and a sideways `walk_back` / `run_back` / `shamble_back` get a hidden `_k44` on a copy of the go; the go facing line in `00_core_timeline.js` skips the turn for it. Guide everyday-acting.md "Motion 44", gate `pipeline/h2/fight-read.mjs`
- `99l_carry_take.js`: one place = one take (2026-11-23, owner on H2-E018) — camera hook `carry_take` (onCam order 1): a shot with `stage.carry.cam` (written only by h2-merge's `pipeline/h2/carry.mjs`, cast.json `carry: 1`) opens on the previous shot's last frame and glides into its own camera over `carry.glide` s (zoom eased in log space). No motion gate: shots without `stage.carry` draw exactly as before. The actors' carry-over is stage data written by carry.mjs. Guide H2_SHOT_GUIDE §3 rule 2, fix brief `pipeline/h2/CARRY_BRIEF.md`
- `99n_water43.js` (+ rig `99d_water43.js`): the water pass, motion 43 (2026-11-23) — gate `S.m43` (set with m37..m42 in `30_shot_runtime.js`) for
  the wading arms (joints hook `water43`), footfall crowns + drips in the rain, the hose mist colour (mount pre hook), water foley; opt-in at any level:
  the SURF poses (rig `H2.WATER43.SURF`: the overlay `__w43` cuts a surface swimmer at its own y with `applySink` after the actors are drawn, foam /
  stroke splashes / wake), mount pre hook `water43` (steps `climb_out` → go steps + `A.water` + a `wade` if none, `tow` → go cycle tow + grip + the
  target's `attach` / `towed`, `surface` → `sink` keys; the shared level `stage.water` / object `level` / `depth` / `link` → `o._w43`), mount post hook
  `water43` (installs `it.wlFn` on the wade lists 60f built: the level / depth per body, swimmers skipped), wrapped `OBJ.floodwater` / `OBJ.float_debris`
  draws (y from the level), joints hook (the climb out by phase, floating bodies bob), OBJ `puddle`; `H2Stage.W43` (surfNow / strokeNow / wadeDepth /
  rainOn / groundWet / climbs / rises) for `pipeline/h2/foley.mjs`. Guide `pipeline/h2/guide/water.md`, regress `m43_check`
- `99o_blast45.js` (+ rig `99e_blast45.js`): blasts / fire / smoke, motion 45 (2026-11-23) — gate `S.m45` (set with its own line after m37..m43 in `30_shot_runtime.js`) for
  the `explosion` look (wrapped `OBJ.explosion` make / draw: `fbMake` / `fbDraw` = an F17-layer fireball + tongues, shock / dust ring, landed debris,
  `scorch`, lingering column; the look decided at make from `o._stage.m45`, else the cast's motion; `look45` forces it), the wrapped `door_blast` core,
  mount post hook `blast45` (blasts on the living: `go` arc + `down` `blast_back` / `blast_fwd` (new DOWN / RISE rows) + `rise`, `sit` / `fwd` knock-downs,
  `blast_kneel` / `shield_face` / `shield_duck` pose pairs; `fx.shake` / `fx.flash` added per bang; room-smoke reactions), joints hook `blast45` (the
  thrown body turns about the hip in the air); opt-in at any level: mount pre hook `blast45` (`light_molotov` / `throw_molotov` / object `molotov` →
  `carry_fire` on the rag + OBJ `__fly45` (the spinning bottle / canister) + `fuel_sheet` pool + OBJ `__burst45` (glass + splash + whoomp) + actor `burn` /
  crowd burn waves; `throw_smoke` → `smoke_grenade`; `stage.aftermath` → `scorch` objects; explosions made sortable at their ground line), OBJ `scorch`,
  `room_smoke`, `smoke_grenade`; `H2Stage.B45` (bangs / ignitions / fires / throws / smashes / smokes / coughs / scars / warn) for `foley.mjs` and
  `carry.mjs` (carryAftermath). Guide `pipeline/h2/guide/blasts-smoke.md`, regress `m45_check`
- `99r_barricade46.js` (+ rig `99f_barricade46.js`): the barricade pass, motion 46 (2026-11-23) — gate `S.m46` (its own line in `30_shot_runtime.js`)
  for the automatic parts (an arm by a strike's contact jerks back, the arms of a killed `gap_arms.actors` dead go limp, brace poses by an `assault` door
  jolt); opt-in at any level: OBJ `gap_arms` (`openings46`: one opening model per shape — slit (door_hands' leaf edges, re-implemented as `leafEdge46`;
  `door_hands` itself untouched) / bars / boards / hole / car_window / under / over; door_hands' two-bone arm + hand generalised: `armAt46` / `solve46` /
  `handD46`; actors behind clipped to the openings like `porthole`), OBJ `boards` (`boardsCfg46`, `boardGaps46` = the openings for gap_arms, `gripPt` =
  the board being held), OBJ `furniture` (box model `FUR` drawn in 3-D with the pair_carry projection `g3` / `pj46`, `orient46` lay / tilt / topple,
  `furPos46` moves / stack / skid / shake, `gripPt` = the push face) + `PC25.LOAD.<kind>` furniture loads for `pair_carry`, OBJ `assault` (the conductor:
  mount pre hook `barricade46` writes hinge `open` / `shake`, furniture `_sk46` / `_sh46` / `_top46`, boards `crack` / `off`, door_rack `shake` /
  `skid`, barricade `topple`, bracers' `slide` jolts, a breach `gap_arms`; originals kept in `_orig46` so a re-mount rebuilds them), steps `hit_arm`
  (poses built for the arm's height: `blowPose46`), nailing (`nailPose46`), grabs (victim go / struggle / ally grip); `H2Stage.B46.events(S)` →
  `pipeline/h2/foley.mjs`; `S._b46warn` → validate. Guide `pipeline/h2/guide/barricades.md`, regress `m46_check`
- `99u_restraints.js` (+ rig `99u_restraints.js`): the restraints pass (2026-11-24, no motion level: new keys / steps only) — mount pre hook `restraints` (registered last → runs first: the bound state per actor from the actor / `stage.bound` / the cast, the steps cuff / zip_tie / tie_hands (new form) / chain_to / lead_prisoner / free / slip_out / step_through / a bound actor's struggle → the actors' own steps + hand keyframes; fixed-anchor goes clipped at the chain's end (jolt + strain); shackled gaits → `rs_shackle`; blows of tied hands mapped), onJoints `restraints` (wrists to the tied point, struggle wrench, ankles close, `F._rsNow` for the rig item), `actorState` wrapped (props out of tied hands, actor-anchor leads / catch pole), OBJ `__rst_chain` (the line from the anchor, taut / sagging); rig: BODY `rs_bind` (wrists / ankles / chair turns / gag / blindfold / hood), `rs_*` poses, cycles `rs_shackle` / `rs_strain` / `rs_rock`; `H2Stage.RST.events / summary / state` → `pipeline/h2/foley.mjs`, `pipeline/h2/bound-check.mjs`; `S._rswarn` → validate. Guide `pipeline/h2/guide/restraints.md`, regress `rs_check`
- `59_shared_utils.js`: `H2S_UTIL` (kv, tlist, sOf, adopt, toFront) shared by the set-piece modules 60b / 60c. Rig `99b_kit_props.js`: bowling_ball, fire_bell, the long-gun trigger finger.
- `98_motion_31_export.js`: the `window.H2Stage` export only — motion 31 draws nothing any more (its atmospheric depth tint `stage.atmos` was removed 2026-11-23, owner: "bỏ tính năng làm mờ xa/gần"; its handheld micro-drift `cam.handheld` was removed 2026-11-23 too; a written `stage.atmos` / `cam.handheld` is ignored). Its J-cut / L-cut ambience lives in `pipeline/build.mjs`.

---

## 2. Hook Registry (`H2Stage.hooks`)

All engine pass lifecycle extensions register through the centralized `HOOKS` registry in `00_core_timeline.js` instead of wrapping `H2_E025.mount` or reassigning `actorJoints`:

- `HOOKS.onMount(name, { pre, post })`: `pre` runs LIFO (outer-to-inner), `post` runs FIFO (inner-to-outer), executed via `HOOKS.runMount(S)` inside `mountShot`.
- `HOOKS.onJoints(name, (A, st, t, depth, J) => J)`: post-processes `actorJointsCore`; returns a `prevFn(A, st, t, depth)` helper for passes that need the pre-hook joint chain.
- `HOOKS.onCam(name, (S, C, c, t, out) => void, order)`: modifies planned camera (`c.x`, `c.y`, `c.z`, `out.roll`) before clamping and corner-safe roll scaling.
- `HOOKS.onFrame(name, (S, t, z, cB28) => void, order)`: post-camera frame hooks (e.g. `10: m29_lights` → `30: plx28_frame`).
- `HOOKS.onUnmount(name, (S) => void, order)`: GPU/DOM cleanup on LRU shot eviction (e.g. `plx28_dispose`).

Inspect live hook execution order at any time via `H2Stage.hooks.summary()`.

---

## 3. Verification Workflow

**Every engine pass (moved verbatim from CLAUDE.md 2026-12-01):** Every engine pass: `regress.mjs compare` sets `e029_pre` (motion 1), `m2_e029` (2), `m3_check` … `m10_check` (3–10) stay all identical, and
`node pipeline/run.mjs h2-smoke` passes (real Chrome: the WebGL parallax, rim lights, no depth tint, no handheld and lazy mount that the Node regress cannot see; since 2026-11-23 it runs on the FROZEN fixture `pipeline/h2/fixtures/smoke/`, so a red smoke = the engine — `--live` / `--freeze` / `--engine <dir>` in `visual-smoke.mjs`). An intended change that a set shows: read every diff, then `regress.mjs rebase --set <set> --src <source>` (accepts only that source; a diff from someone else stays visible).


A pass with its own new frames: before the first edit to the engine take a regression baseline —
`node pipeline/h2/regress.mjs baseline --set <name>` (~600 shots of recent episodes + their `_demo` shots, rendered in node, no browser,
~15 s) — and compare it after the change: every old frame must be identical (exit 1 + the first differing characters of each changed
frame otherwise); `--engine <dir>` renders a backup copy of the engine. (Moved from H2_SHOT_GUIDE §4 step 7, token pass 4.)

After any engine change:

1. **Bundle check**: `node pipeline/run.mjs h2-bundle --check`
2. **Node SVG regression check** (verifies additive zero-regression across motion levels):
   ```bash
   node pipeline/h2/regress.mjs compare --set e029_pre
   node pipeline/h2/regress.mjs compare --set m29_check
   ```
3. **Real-Chrome visual smoke test** (Playwright + local assets + WebGL `PLX28` + M29/M31 SVG filters + no-handheld / edge check on a combat shot + LRU backward-seek determinism):
   ```bash
   node pipeline/run.mjs h2-smoke
   ```
   It runs on the FROZEN fixture `pipeline/h2/fixtures/smoke/` (fixture.json + the plates it needs; 2026-11-23 — on the live H2-E018 another
   session's re-cut turned it red with no engine change). `--live [<ep>]` = the old mode, `--freeze [<ep>] [--parts <dir>] [--night <id> …]`
   re-makes the fixture (only on purpose, from a state that passes), `--engine <dir>` runs an older rig.js + stage.js (bisect: engine or data?).
4. **Docs + dual-agent sync check (`Claude Code <-> Antigravity`)**:
   - Write full pass details in `docs/h2-engine-passes.md` and the topic guide (`pipeline/h2/guide/*.md`), regenerate `pipeline/h2/ENGINE_INDEX.md` (`node pipeline/h2/engine-index.mjs`), and add only a **1-line summary** (plus any new hard prohibition / gate) to `CLAUDE.md` so the always-on rule budget stays under Antigravity's 18,000-token threshold (20,000 hard cap).
   - Never edit `.agents/rules/` or `.agents/skills/` directly (auto-synced by hooks).
   - Run:
     ```bash
     node pipeline/sync-agent-rules.mjs --check
     ```
     Confirm `OK` across `CLAUDE.md` lossless sync, Claude memory feedback, `.agents/skills/` mirror, and always-on token budget.
