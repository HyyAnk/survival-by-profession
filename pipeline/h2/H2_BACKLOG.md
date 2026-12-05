# H2 backlog

## OPEN — the whole list (kept current: move an item to its dated section below as DONE when a pass closes it)
Collected 2026-11-23 from the dated sections below. The source episode / shot is in brackets.

**Engine — drawing**
- Animal sounds for the new species (meow / bleat / oink / cluck / howl: no foley-kit groups yet) [animals packages 2 + 3, 2026-11-23].
- A painted half-open hinged door needs a plate variant; E001–E004 keep their box doors until rebuilt.

**Engine — kit gaps**
- `ob_truck` side view only (`box_truck` is 3-D since motion 24) [E020 sh_s5_023].
- lamp_bar `clip` ride: `rideFace` cannot change over time [E020 sh_s2_012/014].

**Gates / tools**

**Engine hygiene** (2026-11-23 debt pass — done: LF bundle, module split, `EP_SINCE` table, motion-33 `aimAt` shared with 99i)
- Small helpers copied per pass (`adopt`, `toFront`, `tlist`, `kv`, `sOf` in `60b` and `60c`; `propAt` in `50c` and `70a` with
  different signatures). Harmless (each in its own IIFE); hoist only when a pass touches them.
- Per-episode chunks still mix domains (a set-piece pass holds vehicles, props and fixes together): regroup by domain only section by
  section, never by reordering the bundle blindly (later passes patch earlier ones — order matters).

---

# History — after the first full H2 episode (new E001, 2026-10-17)

The first full build: 217 shots (210 stage + 5 status cards + scorecard + file card), 40 plates, 16.75 min. These are
the gaps the six planning agents hit, grouped by where the fix belongs. Each one was worked around inside the shot JSON,
so nothing is blocking — they are the agenda for optimising H2.

## Engine (channel/h2/stage.js, rig.js)
- **Occlusion**: no way to put a figure behind plate furniture (desk, car, glass, reeds, door). Agents redraw the
  occluder as a `shape` in the actor layer. Fix: a per-plate *foreground mask* (cut-out PNG layer of the plate,
  `fg` region) or a `mask` object that clips actors below a line.
- **Doors**: `doors` only slides; no hinged door that swings shut / opens a crack; fill opacity fixed at 0.45.
- **Generic humans can't be actors** (no props, no `do` steps). Crowds can't change behaviour mid-shot
  (`at`/`until`/`fade` on crowds). → allow `who: "g12"` (a generic id) as an actor; crowd `phases`.
- **Movement + cycle**: `go` overrides `cycle` (no climbing up a ladder, no paddling while gliding). → `go.cycle`.
- **Poses don't combine** (kneel legs + reach arms): needs a pose mixer `{legs: "kneel", arms: "reach_forward"}`.
- **Props**: `setProp` ignores a new spec of the same prop type (rotation can't change); missing props: bucket,
  crisps, medicine box, ice pack, bag/backpack, jacket, badge, chain/padlock, glass shard, kayak/boat.
- **Shapes can't move or animate**; `footprints` colour fixed; `glow.follow` only tracks heads.
- **`lie_*` poses** extend toward the back (face −1 needed); no "sleeping in bed" pose (head on pillow, blanket).
- **Jump arcs shrink the figure** (scale follows the airborne y) → scale from the take-off ground y.
- DONE 2026-11-23 (writing pass, guide/writing-text.md): `word.quad` lays the word in perspective; hand writing = OBJ `writing` in an engine single-stroke font (no font file). Still open: `label` / `paper` / `placard` text uses `H2Hand` = the local Segoe Print only (a render PC without it falls back to cursive).
- **`water_ground`** (second ground line, e.g. figures on water, on a tower platform) is not read → support
  `grounds: [{area, ground}]` per plate.
- `say` only flaps on quoted lines; whispers ("danger") get no mouth.

## Plates (episodes/<ep>/h2/plates_meta.json) — measured corrections, not applied (shots already compensate)
| plate | correction |
|---|---|
| leisure_doors | figures ×1.35; doors x 600–1270, threshold ≈ [950,770]; landing y 745–810 is walkable |
| er_doors_out | figures ×0.9; sliding opening x 828–1228, y 352–807 |
| nurses_station | switch box at ≈ (1650,818); floor reaches x 1780 at y 1010 |
| waiting_room | desk back ≈ (330,732–765); sliding doors x 1132–1364, y 368–636 (painted closed); chairs oversized |
| iso_exterior | ground ≈ [[800,212],[1060,300]]; door x 880–1010, y 545–795 → outer_door ≈ [945,800] |
| airlock / airlock_dawn | ground ≈ [[800,380],[1000,630]] |
| airlock_flashback | ground ≈ [[840,440],[1060,610]] |
| iso_ward | ground ≈ [[600,230],[1000,560]]; beds y 560–610 need ×1.3–1.4 |
| classroom_flashback | ground ≈ [[610,280],[770,505]] |
| courtyard_garden | ×1.55 → ground ≈ [[790,370],[1040,540]] |
| bedroom_night | ×1.4 → ground ≈ [[800,590],[1060,780]] |
| river_morning | ground ≈ [[640,140],[1060,330]] |
| river_boat | figures on water need ≈ ×0.65–0.85 (second ground line) |
| river_to_supermarket | rooftop figure s ≈ 0.5 |
| lobby | figures right behind the glass (y 700–750) ×0.9; main door x 67–387 |
| sports_hall(_night) | back wall ×0.85; sleepers ×0.75 |
| diving_tower | far deck ×0.5; near deck too thin to stand on |
| pool_hall | whiteboard writing area x 95–290, y 480–750 |
| firstaid_room | figures ≈ 20 % small near door/bed; couch pad y ≈ 612 |
**Lesson**: estimating `ground` from a grid is not good enough — measure against a known object (door 2 m, chair seat
0.45 m, bench, railing 1 m) per plate, or let the plate prompt include a reference object at a known spot.

## Pipeline
- `run.mjs voice` re-times shots while agents plan → plan with `%` everywhere (SFX `at` now also accepts `%`).
- Split shots (`_1`, `_2`) carry no `clause` text in this cut → agents guessed split points.
- H1 card photos (status polaroid, scorecard portrait, file-card polaroids) come from stage stills
  (`h2/preview/stills`, `_portrait.json`) — automate as `pipeline/h2/stills.mjs`.
- `hyperframes check` needs `--timeout 120000` for a full H2 episode (heavy SVG mount).
- One planning agent per 1–2 parts worked (≈ 25 min each, 6 in parallel).

## From H2-E005 (Farmer, 2026-10-21)
- Animals: climb / carried state (a dog pushed up a ladder, lowered on a strap), lying on the side, front/back views.
- Animal crowds depth-sort with actors only when the plate has occluders (planners add a dummy `fg`): always sort crowds.
- `water` ignores `color` (grain / diesel pours); no hose object; no kick pose; no hay-bale prop / carry pose.
  - CHECKED 2026-11-23 (water pass): `water` reads `color` / `core` since engine pass 3 (grain / diesel pours, the hose jet); only the hose `spray` mist stayed white — motion 43 draws it in `core` (guide/water.md).
- Movable vehicle bodies (recovery truck reversing, lorry ramp swinging up), opening gates (mart gates painted shut).
- `phone_ui`: signal bars / "no service" state.
- A shot carries one plate: no quick multi-plate memory flashes inside one narration line (split the cut instead).

## Done in the engine pass 2026-10-21
- Vehicles (`vehicle`: car, van, pickup, recovery, lorry, livestock with a rear ramp, plough) with moves, riders seen
  through the windows, lights, beacon, exhaust; hinged doors and gates (`hinge`: door, steel, field_gate, bars).
- Held props turn over time (`propTo`), a re-given prop re-aims (setProp no longer ignores the same type), `rot` works on
  upright props; pose mixer (`{legs, arms}`), poses `kick`, `hook_low`.
- `go.cycle` (move while running a cycle); animal `climb` cycle and `dangle` pose.
- Crowds always depth-sort with actors (opt out: crowd `layer: "back"`).
Still open from the lists above: animals lying on the side / front-back views, `water` colour, hose and hay-bale props,
`phone_ui` signal state, multi-plate flashes in one shot, moving `shape`s, generic humans as actors, crowd phases,
jump arcs scaling, second ground line.
- Engine pass 2 (same day): calibrated strides (no foot sliding at any size), torch beam from the hand (`aim`), crowd `look`
  (up / down / camera / a point), actor `head` tilt, mouth for unquoted talk (`expr: "talk"`, `chat`), `blink: false`,
  `h2-light` plate-light vs scene-time check (also in h2-merge). The light check found 8 clear mismatches in H2-E005 and 9 in
  H2-E004 (both already rendered) — see `node pipeline/run.mjs h2-light <ID>`.
- Engine pass 3 (same day): several ground lines per plate (`grounds` areas / ids, actor + crowd `ground`, step `ground`),
  size blends take-off → landing during a move (jumps no longer shrink), step `resize`, gait `jump` (+ poses `jump_air`,
  `land`), props hay_bale / food_tray / blanket / key_ring / chain / hose_nozzle, body `blanket`, held in the mouth
  (`hand: "mouth"`), `water` colour, rope styles chain / hose.
Still open: animals lying on the side / front-back views, generic humans as actors, crowd phases, partial occlusion,
`phone_ui` signal state, multi-plate flashes, moving `shape`s.
- Engine pass 4 (same day): generic people as actors (`who: "generic"` / `"g<seed>"`, `dress`), crowd `phases` (behaviour
  changes inside a shot, chained positions) + `go.away` scatter, crowds keep their travel facing after a move.
Still open: animals lying on the side / front-back views, partial occlusion, `phone_ui` signal state, multi-plate flashes,
moving `shape`s.
- Engine pass 5 (same day): partial occlusion `sink` (actors, steps, crowds; grass / leaves / crowd / water edges),
  `phone_ui` signal + notice, `stage.flash` (other plates cut in inside one shot; build.mjs + preview.mjs place the images),
  moving `shape` keys, a readable mouth on beards.
Still open: animals lying on the side / front-back views.
- 2026-10-21 (owner): chat bubbles wrapped at 24 characters and sized by character count, so text ran past the bubble and
  off the phone screen. Now wrapped by the measured word widths (Inter em table in stage.js `textWidth`), long words split.
  Rendered videos affected: H2-E005 (17 of 26 messages, 14–26 px over), H2-E002-2 (1, 9 px) — fixed on their next build.

## Plate doors (2026-10-21, owner review of H2-E005 at 1:46)
The north shutter was a flat grey box with guessed corners and thin slats that did not match the painting. Done: measured
`plates_meta.doors` (roll / leaf), the moving door is cut from the plate itself (strips for a roll shutter, two affine
triangles for a leaf), leaf swing on the closed→open ellipse, `patch` / `inside` behind it, `plate_zoom.py`, validator
warning. H2-E005: north_shutter (3 light variants), landing_shutter, lorry_ramp. Open: a door whose painted state shows
neither side clean (painted half open hinged door) still needs a plate variant; older episodes (H2-E001…E004) keep their
box doors until rebuilt.

## From H2-E029 fight agents (2026-11-06)
- DONE motion 37 (2026-11-23: every episode at 37 aims by the scale on the shooter's own ground — it was ids ≥ E030 only) — gunfire `turn:false` aims with the actor's explicit `s` and ignores its ground-line scale (bus roof s8_014 needed `s: 1.33`;
  rope rider s1_037 aimed ~80 px low, target offset by hand). Fix in stage.js, then remove the hand offsets in E029 p01/p08.
- DONE 2026-11-23 (queue slots already on the lane's `ground` line; now also the default / left-right `from` + the open-floor walk-in start, and a named standing blow at a head clearly above / below on the flight becomes `hit`, `exact: true` keeps it — guide/close-quarters.md "On a stair lane") — fight-gen: a sloped queue (stairs) puts every zombie at the front zombie's y; it should follow the ground line per zombie.
- DONE 2026-11-23 (fight-gen writes `offWalk` for fighters on a lined ground or mostly off the walk area; `offWalk: false` keeps it off) — fight-gen: does not set `offWalk` for actors on non-walk grounds (stair flights, roofs); agents add it in a post-pass.
- DONE motion 34 (2026-11-22, fight-gen `gunmen` + beats enemy_fire / take_cover / fire_at / surrender — guide/gunmen.md) — fight-gen: the guards of Day 0 (living men who shoot back) cannot be generated: enemies are always zombies without guns.
- DONE 2026-11-23 (debt pass 4: `prop.pair`, OBJ `bed_line`, steps `glasses_off` / `glasses_on`) — No two-can carry prop (rope `load` cannot offset from the hand); no lying pose fitting a 305 px bed; no glasses-off step.
- DONE 2026-11-23 (gunfire `tracerBack: true`: tracers in the back layer, flash / smoke / brass with the gun — guide/close-quarters.md "Motion 37") — gunfire `front: false` does not draw tracers behind the actors (E029 s10_030/031 turned tracers off instead).
- DONE 2026-11-13 (env.json `norm` + env5, stills redrawn only when their shot changed; tween durations fuzzy-matched 2026-11-22 — docs/render-patch-cache.md) — render-chunks (E029 2026-11-06): re-voicing 8 lines changed the narration envelope everywhere (envelope.py normalises to the
  WHOLE narration's 95th percentile), so 12 unchanged blocks hashed differently (env3 line only) and a re-stilled status-card
  background (byte-different jpg, same picture) flagged one more → 65 % "to render" instead of 15 %. Relinked by hand
  (scratchpad env_relink.py). Fix: freeze the envelope scale per episode (store it at the first full render) or let sigMatch
  ignore env3 for blocks without a re-voiced line; hash stills by pixels, not bytes.

## From H2-E018 v05 (teacher, 2026-11-06) — engine gaps the planners/reviewers worked around
- DONE motion 33 (2026-11-22: fight-gen spaces kind-written blows for WEAPON len + writes `tool`; the engine aims named blows) — **fight-gen + long weapons**: reach and thrusts are measured from knife geometry; `lab_point` (56-unit rod) thrusts angled up past
  the head and the auto step-in pushed the hero through the queue. Workaround used everywhere: `strike` pose `cross`, wind `bar_ready`,
  `step:false`, `smear {hand:1, tip:55}`, targets ~90 units feet-to-feet. Wanted: fight-gen weapon profiles (rod/spear/bar reach).
- **Plates_meta `ext` scalar vs real margins**: reused v04 metas carried `ext: 0.25` while the `__ext.jpg` margins were different →
  stretched plates at zoom < 1. Fixed by template-fitting each `__ext.jpg` (scratchpad extfit.py logic): plate-extend should refuse a
  scalar or verify `ext` against the image (or h2-merge should check it).
- DONE 2026-11-23 (`plate_fade out: t | { at, dur, beats }`) — `plate_fade` has no reverse/fade-out. NOT REPRODUCED 2026-11-23 (vehicles sort live by their ground y; a van at y 880 draws over an actor at 860 and under one at 900, old and motion-24 vans): vehicles are not depth-sorted with actors (a van wheel drew over the fisherman); NOT REPRODUCED 2026-11-23 (reach-check and the render both put a `lie_front` head on the face side and the auto blow lands on it): `lie_front`:
  reach-check and the renderer put the head on opposite sides; DONE (cycle `shake_head`): no head-shake cycle; OPEN: `jerrycan` has no pour tilt.
- Missing props: bowling ball, round fire bell (code shapes used), a signpost with a panel (a `staff` pole used), a BENT bar, a
  transport helicopter with a rear ramp (olive `air_ambulance` used; DONE 2026-11-23: vehicle `transport_heli`); DONE 2026-11-23 (`car_cabin` + `plate_scroll`, guide/car-interior.md): passing scenery for cab windows (cab shots feel parked). (The signpost panel `staff.plate` and `steel_bar.bent` were added 2026-11-07, below.)
- DONE 2026-11-23 (sliding `doors` `behind: "#hex"` fills the gap the leaves open, `glass: 0..1`) — Glass `doors` (library double doors) draw semi-transparent leaves while opening.
- DONE motion 37 (2026-11-23: along the line whichever way the body faces, ≤ 24°, about the hip — guide/close-quarters.md "Motion 37") — (H2-E018, 2026-11-07) `tumble` with `slope: "auto"` on a right-hand flight (`flight_r`) rolls the body the LEFT flight's way —
  sh_s5_039 used flat tumbles instead. New opt-in rig options this pass: `staff.plate` (signpost plate), `steel_bar.bent`.

## From H2-E020 v05 fix pass (2026-11-08)
- DONE 2026-11-23 (debt pass 4: van `door` / `doors[]` parts cab / side / rear) — `van` kind: no `door` option — the cab door had to be hand-drawn shapes (E020 sh_s6_030).
- lamp_bar `clip` ride: `rideFace` cannot change over time — turning on the bar needs two "you" copies swapped by hide/show (E020 sh_s2_012/014).
- PARTLY DONE (motion 24: `box_truck` is a 3-D vehicle — any heading / 3/4 view; `ob_truck` still side only) — `ob_truck` / `box_truck`: side view only — no rear/front/yaw view like the car kinds (E020 sh_s5_023 used a plain code box).
- No visible trigger finger / hand on a long gun in aim poses — a "close on the finger on the trigger" beat cannot be drawn (E020 sh_s10_044).
- `shape` scale is uniform only — a cloth rising/unfurling cannot stretch on one axis (E020 sh_s3_004).

- DONE 2026-11-19 (pass C, motion 15: guide/ground-fights.md "Motion 15") — (H2-E037 F09, 2026-11-18) after a `fall_off` step the body's position used for blow placement (fight matrix / reach-check head lookup) stays at its START point, so a later blow at the fallen body can't find its head — fix: update the target's resting root after fall_off.
- DONE 2026-11-19 (pass C: motion 15 / cycle `legs: "base"`; poses `shush` / `hand_over_mouth` / `hands_over_eyes` + `armFront` — guide/everyday-acting.md "Motion 15") — (H2-E037 PB, 2026-11-19) any CYCLE (nod, pant, scrub, shake_head) on a seated or kneeling figure stands it up — cycles should keep the base pose's legs (sit_chair / kneel) and only move the upper body / head. Also: an arm can't be drawn IN FRONT of the head (finger-to-lips reads as a hand at the jaw).
- DONE 2026-11-19 (pass C: step `wear`, actor `body_add` / `body_hide` / `body_off`, slip_off `color` / `propArgs`, `recorder { top }` — guide/cast-items.md "H2-E037 engine pass C") — (H2-E037 reviewers R3/R4, 2026-11-19) wish list: put a worn body item back on a figure mid-shot (rope_coil after use); a colour for a dropped free prop (rope coil); hide / add one cast body item for one shot (Pryce's chest radio); `recorder` prop needs a top face.
- DONE 2026-11-19 (pass C: hinge `interior` — dark room / a cut of any plate; guide/set-pieces.md "a door that opens onto a room") — (H2-E037, 2026-11-18) a `hinge` on a painted-closed door filled the opening with a flat colour.

## From H2-E038 (Farmer, 2026-11-19) — engine wishes found while building
- DONE (H2-E038 A: burn strikes measured as flame reach) — reach-check cannot see burn strikes (the mount strips `strike { pose: "burn" }` before `contacts()`): agents checked burn reach by hand.
- NOT REPRODUCED 2026-11-22 (motion 33 pass: the F03 sh_s2_007 shove and a demo both sit down hard on the current engine) — A shove with `hit.getup` sometimes leaves the dead STANDING (F03 sh_s2_007, F07): the knockdown had to be written by hand.
- DONE motion 42 (2026-11-23: the pile sinks inside its own outline, `hold` keeps a catwalk) — `hill_sink` on a plate drags everything above the polygon (the catwalk + back wall) down with the pile: MK2 used a plate_fade to the sunk twin.
- DONE motion 37 (2026-11-23: tine tips drawn at 66 = the matrix point) — The pitchfork is drawn longer than the reach the fight matrix accepts: tines pass the head at accepted distances (p06 010_1, p07 024).
- DONE motion 17 (fire pass 2026-11-19, set-pieces.md "Fire (motion 17)"): `path_fire` near the lens draws big flat flame blobs (needs h ≈ 1.2, low ≈ 0.12); p05 sh_s5_017 / cold open sh_s1_006.
- DONE motion 37 (2026-11-23: over a thread the pill sits above the input bar and the chat scrolls up — it covered the middle of the thread) — `phone_ui` `notice` with a message thread clears the chat bubbles.
- DONE motion 17 (whole-figure char): Burnt bodies keep their clothes' colours after a cut (only the head reads charcoal) — p05 sh_s5_012/014.
- Code rear view of galloping cattle near the lens is big and stiff (p05 sh_s5_021).

- DONE motion 17: bonfire code flames under the painted-pile occluder showed as red spikes (E038 0:37–0:45); burning bodies drawn as stacked candle flames; far `crowd_sea` = a sheet of white rings (E038 0:40, E019) — crowd_sea motion 17 note in set-pieces.md.
- action-detail SAMEDEATH counts every sink kill as "back" although motion 18 B draws clawing / falling-back variants (E038 sh_s8_028) — read the sink event's variant.
- DONE motion 42 (2026-11-23: low / dying units = small tongues, far rows merged) — Motion 18 body flame mantle on lying bodies at close range: flames thin strips once dying (E038 sh_s10_029); far path_fire lines at the horizon still a little saw-toothed (sh_s5_018).
- dance_ticket text mirrored when the holder faces left — opt-in `read: true` added 2026-11-20 (cast-items.md); make it default at the next motion level.

## From H2-SP01 v13 re-plan (2026-11-20)
- DONE (v13b `thermal: { dead: "cold" }` + motion 42 exact cut-out grade + the crowd `enter` tint kept, 2026-11-23) — `look: "thermal"`: plate cut-outs (fg occluders, e.g. cars) are greyed differently from the plate → lighter patches with visible polygon edges (SP01 sh_s1_058); dead from a crowd `enter` phase are not tinted cold; dead still read as faint grey figures (v13 rule: the dead run cold = should vanish / near-black).
- DONE motion 42 (2026-11-23: the whole layer turns with the roll; `roll: "all"` at any level) — `cam.roll` tilts the plate but barely the `pov_arms` layer (screen-space) → POV dutch angles read weak (SP01 sh_s1_002/003/007).
- DONE 2026-11-23 (debt pass 4: actor `was_cut`) — Robot cut halves are not carried across cuts (next shot needs `robot_wreck` approximations) (SP01 sh_s6_033 → 034).
- action-detail IDLE flags the kneeling legs of a waist-cut robot as an idle robot (false alarm, SP01 sh_s6_067).

## From H2-E038 armed-allies pass (2026-11-21)
- DONE motion 33 (2026-11-22, guide/fight-matrix.md "Motion 33": named weapon blows aimed + placed like auto; `~u6` names valid at any level) — Named pitchfork poses (`staff_thrust` …) do not aim at the target; only `pose: "auto"` lands; `staff_thrust~u6` → "unknown pose" when named (A57, sh_s9_022).
- DONE motion 33 (the height re-pick: same kind that fits, else nearest kind, else pickBlow) — From a raised deck / porch, body blows at a dead one standing on the ground below miss by 11–17 u for bat_swing_mid / bar_backhand / bar_fend / bat_sweep; only bat_swing_low reaches (A57).
- DONE (verified 2026-11-22: the motion-26 fix of 2026-11-21 keeps slasher variants at the head's height, ≤ 2 u) — motion-26 reach filter checks distance, not height: an un-`vary:false` slasher kill can vary to bar_whip and land ~11 u too high (engine fix agent note).
- DONE 2026-11-22 (reach-check: fend along the haft; fend / pin / trip / takedown / clinch shots counted) — reach-check measures `fend` shoves from the slasher tip, not the haft contact → false warnings (A21 sh_s3_032).

## Engine hygiene (2026-11-23)
- DONE — `h2-smoke` judged the LIVE H2-E018, so another session re-cutting E018 turned it red (5/7) with no engine change. It now runs on a
  frozen fixture `pipeline/h2/fixtures/smoke/` (`visual-smoke.mjs --freeze` to re-make it, `--live` for the old mode, `--engine <dir>` to bisect).
- DONE — the motion-31 atmos tint measured "far" by screen height (230 px), so on a wide shot (every figure small) it tinted the foreground cast
  too; now by depth in the plate (scale ÷ the plate's near foot line). Found by the frozen smoke.
- DONE 2026-11-23 (owner: "bỏ tính năng làm mờ xa/gần") — the motion-31 atmos depth tint is REMOVED everywhere (filters `at31_*`, frame hook
  `m31_atmos`); a written `stage.atmos` is ignored; motion 31 keeps only the J-cut / L-cut ambience. Smoke checks `m31_no_depth_fade` /
  `m29_rim_no_depth_tint` replace the atmos ones.
- Note — several older fixes are gated on the episode id ≥ E030 (`stairsOn` tread rest, `e30G` one-hand aim) instead of a motion level; motion 37
  opened the aim one to every episode. The tread rest (`stairRest`) looks wrong on steep flights (≈ 50°: the body hangs head-down), so it stays gated.

## Archery pass (2026-11-23)
- DONE — crossbow on par with the bow (`shoot`, bolts that stick, `span`, quiver count), auto foley for bows / crossbows, gates read arrows,
  fight-gen beats, quick / on-the-move / fire arrows, pull / pick arrows, bows from behind / in front (guide/archery.md "Archery pass 2026-11-23").
- DONE 2026-11-23 (weak-spot pass) — fight-gen's shot-beat placement in a choke lane sent the front dead one to queue slot 1 BEHIND where it
  stood (it walked away from the shooter): it now comes on toward the hero; `pick_arrow` walks up to the arrow; `pull_arrow` stands by the
  arrow's real point on the lying body, off the body; crowd arrow volleys take `fire` / `bolt` / depth; the crossbow can be spanned by hand
  (`span { by: "hand" }`); the bow from behind / in front has tapered limbs that bend with the draw.

## Animals pass 1 (2026-11-23)
- DONE 2026-11-23 (regress review) — the animals pass's `Object.assign(POSE, …)` overwrote the old piggyback rider pose `ride_back` (H2-E030 Hazel,
  H2-E018 reedbed: the child on the back drawn as a horse rider from behind; regress e033b_F + labpoint_e018all). The horse views are now
  `ride_horse_front` / `ride_horse_back`, and a taken pose name throws. `m34_check` rebased (the only diff: one far figure's atmos level, the
  motion-31 atmos-by-depth fix). `regress.mjs compare --dump <dir>` writes old / new SVG of each changed shot for a look.
- DONE — the horse + riding (mount / dismount, gallop seat, aim from the saddle), dogs that bite / hold / topple / bark / get knocked, animal
  foley, fight-gen dog beats, `who: "animal:<species>"` (guide/animals-farm-site.md "Animals pass 1").
- DONE 2026-11-23 (weak-spot pass) — animals in front / back views (motion 39 auto along the depth), riders head-on / from behind, lying on the side alive (`lie_side`), the rider's far leg hidden, `knocked { by }`, small dogs hanging off an arm.
- DONE 2026-11-23 (packages 2 + 3, motion 41) — gaze / tail / ear life, three-quarter view (slanting walks, view turns, `q_front` / `q_back`),
  a lead on a dog (heel, held at the end), people carrying small animals (`holding`, `hold_animal` / `put_animal`), species cat / goat / pig /
  wolf / feral_dog / chicken, the gallop head-on / from behind + the stampede rear view (E038 sh_s5_021) — guide "Animals packages 2 + 3".
  OPEN: sounds for the new species.

## Engine debt pass 2 (2026-11-23)
- DONE — one weapon list: the engine's loadout / drop list is `H2.WEAP_RE` (rig 90_motion_21_30.js; the stage's isW21 + the v13b drop read it,
  byte-identical); the pipeline's tier / foley lists live in `pipeline/h2/weapon-kinds.mjs` (combat-tiers.mjs, foley.mjs import it);
  `node pipeline/h2/weapon-check.mjs` checks every fight-matrix weapon (found kunai / boat_hook / bat_handle counted as bare hands — fixed;
  the improvised / burner ones are listed with their reason in NOT_MELEE). 22 matrix weapons stay outside H2.WEAP_RE on purpose (widening it
  would change old shots' motion-21 drops) — `weapon-check --all` lists them.
- DONE — the archery `actorAt` scales a rider by `rideS` like 70d (an arrow from a horse / bike seat leaves the real bow; no old shot changed).
- DONE — motion 40: BODY `axe_back` (a long axe slung on the back, hidden while held) and a dead one pressed onto a raised shield draws behind it.
- DONE — `pipeline/h2/ext-check.mjs` (run by h2-merge): plates_meta.ext vs the real __ext.jpg — a different scale per axis = error, a uniform
  scale = a warning. All episodes clean except 5 uniform-scale warnings in H2-E030 (alley_arches_day, corridor_day, interview_day, kitchen_day,
  potwash_day: × 0.57-0.80, aspect exact — most likely resized files; E030 is rendered: look before re-using those metas).
- DONE — action-detail: SAMEDEATH reads the motion-18 B sink variant (sink_claw / sink_back; E038 p08 clean now); IDLE skips what a motion-19
  laser cut leaves standing. SP01 sh_s6_067 is a REAL idle (robot r2 stands 1.9 s after its missed swing — no cut in today's data): a planning fix.
- DONE — 78 working copies that were CRLF (the index was already LF) rewritten LF; regress `compare --dump <dir>`.

## Engine debt pass 3 (2026-11-23, owner: "I don't care if old episodes change")
- DONE — the episode-id gates are gone (`EP_SINCE` / `epNum` removed, `epSince()` = true): stairs (feet / rests / falls along the stair line),
  the one-hand gun aim on its own ground and the plate_fade margin fade are on in EVERY episode.
- DONE — `stairRestJ` on a flight steeper than 35° ON SCREEN (a steep stair side-on or one running up the screen): a rigid body tilted at
  most 30° with the flight, joints draped onto the treads (never inside them) — the head-down hang is gone (demo `E018 _demo/stair_rest_d3.json`).
- DONE — `H2.isMelee` (rig 90): WEAP_RE or any fight-matrix weapon except the extinguisher / burner — the motion-21 stow / draw / drop and the
  v13b drop take staffs, pitchforks, maces, poles … as weapons.
- DONE — the set-piece helpers copied word for word into 60b / 60c (`kv`, `tlist`, `sOf`, `adopt`, `toFront`) live once in
  `src/stage/59_shared_utils.js` (`H2S_UTIL`).
- DONE — kit gaps: the trigger finger on carbine / marksman / shotgun (`finger: false` = none), `shape` keys `scaleX` / `scaleY`, jerrycan /
  fuel_can pour (POUR spout + tilt), `dance_ticket` unmirrored by default (`read: false` = old), props `bowling_ball` / `fire_bell`
  (`src/rig/99b_kit_props.js`).
- DONE in debt pass 4 (below) — the van doors, the transport helicopter, the two-can carry, the bed lying pose, the glasses-off step and the
  thermal / cam.roll POV / robot halves / hill_sink / flame-mantle items.

## Engine debt pass 4 — kit gaps + motion 42 (2026-11-23; modules `src/stage/99l_kit_gaps42.js` + rig `99c_kit_gaps42.js`, regress `m42_check`)
- DONE (any level) — `van` doors: `door` / `doors[]` with `part` "cab" (swings out like the car's) / "side" (the sliding cargo door) / "rear"
  (two leaves) — guide/vehicles.md "Van doors" [E020 sh_s6_030].
- DONE (any level) — vehicle `transport_heli`: tandem rotors, rear `ramp` lowering to the ground, crew `door`, seats on the ramp —
  guide/aircraft.md "Transport helicopter" [E018 v05].
- DONE (any level) — the two-can carry `prop: { type, pair: true }` (a twin in hand 0, both arms hanging); steps `glasses_off` / `glasses_on`;
  OBJ `bed_line` (a figure lying fitted to a painted bed of any length / slant + pillow + blanket) — guide/cast-items.md "Kit gaps 2026-11-23" [E018, E029].
- DONE (any level) — robot `was_cut`: the pieces of a robot cut in the shot before, lying where the cut left them — guide/robots.md "Pieces
  across a cut" [SP01 sh_s6_033 → 034].
- DONE (motion 42) — `look: "thermal"` cut-outs take the plate's exact grade (no light patches); (any level) a crowd `enter` phase keeps the
  thermal tint. The dead as near-black = the existing `thermal: { dead: "cold" }` [SP01 sh_s1_058].
- DONE (motion 42, or `roll: "all"`) — `cam.roll` turns the whole `pov_arms` layer [SP01 sh_s1_002/003/007].
- DONE (motion 42, or `drag: false`) — `hill_sink` sinks the pile inside its own outline; `hold` polygons (a catwalk deck) stay [E038 MK2].
- DONE (motion 42) — a low / dying F17 flame unit is a small tongue, never a flat lens (lying-body mantle, low sheets); far fire rows merge
  into a ragged band [E038 sh_s10_029, sh_s5_018]. All in guide/set-pieces.md "Motion 42".

## 2026-11-25 (H2-E039 v08b)
- DONE 2026-11-28 (motion 50) — furniture topple `front` / `back` draws the piece sunk ~60 px below the floor (`orient46`, `99r_barricade46.js`); `left` / `right` are right.
- DONE 2026-11-28 (motion 50, when the lower piece is down at the shot's start) — `stack` stacks on the lower piece's `lay` shape, not its toppled shape: a toppled rack can't carry another (V30 used a tilt lean instead).
- DONE 2026-11-29 (integration pass, `H2Stage.GUNRACK.obAt`) — cross-check measures a furniture obstacle where it lies at the climb step for the whole shot (walks near it before it falls are checked against the fallen pose).
- DONE 2026-11-28 (also action-detail, fight-tempo, fuse-takes) — threat-check treats every world variant (incl. living `zbrl_*` inmates) as the dead (`WVAR.has(id)` in `pipeline/h2/threat-check.mjs`).
- DONE 2026-11-29 (motion 51) — A gate OBJ hides figures standing behind it even when shut; the armoury bars cut-out covers the gate leaf (people vanish through the open gate) — E039 split it per shot.
- DONE 2026-11-29 (furniture `lay` side / back / front = down from the start; actors with a cross / climb step were already skipped) — push-check doesn't recognise a `climb` step onto a toppled pushable. (push-check CROSS now skips a toppled / fallen furniture / barrier / fence and cross-check THROUGH a pushed-over pushable; a climb step ONTO a lying pushable still needs a repro shot.)
- DONE 2026-11-27 (PLX28 safety + accuracy pass, guide/camera-depth.md) — Parallax (motion 28) is driven by the PLANNED camera before the plate-edge clamp (`30_shot_runtime.js` ~531 passes `c` unclamped) while the picture uses the clamped camera; far figures pull focus away and near walls / occluders double (E039 27:43). Now: clamped `cB28` + `want` keys, foreground-human 70th-pct focus, `fg` cut-outs read median `kmap` depth inside `f.poly`, `(x, y, gid)` / `sNow` scale per sortable, `plates_meta[plate].parallax` control + auto-off on stairs / painted bars & railings / climbs, indoor default gain `0.28`.
- DONE 2026-11-28 (validate ERROR) — OBJ `shape` without `d` draws `d="undefined"` (11 console errors, `hyperframes check` fails) — validate should require `d` (E039 sh_s3_044 shell marks).
- DONE 2026-11-28 (motion 50, 99zb_fix50.js) — A written `go` before a `strike` on the same actor throws off the strike's step-in (a 146 px lunge instead of ~43) — `40c_combat_strike_m14_m15.js` ~226–238 (E039 sh_s3_034_2).

## 2026-11-29 integration pass (motion 51 + action fusing) — docs/h2-engine-passes.md "Motion 51"
- DONE (motion 51) — E039 engine report: a painted-open slidedoor crashed makePlateDoor; the 2-D bus had no `path`; `body_pile` had no `s` / `ground`.
- DONE (cast.json `fuse_action: 1`) — fuse-takes kept every cut at a moving vehicle and before any blow; now fused with the vehicle merge + melee guard.
- Open: top-down heads (a view from above for figures) — not built; needs its own pass when a script asks for it.
- Open: boats / helicopters still keep the take cut when they move (their seats / water need their own merge).
- Open: the melee guard keeps the cut when fuse's position bridge moved a fighter (E039: 17 boundaries, 22–218 px) — a bridge that lands each
  fighter on its own blow's spot before the first blow would fuse those too.
- Open: a swinging plate leaf is an opaque copy of the painted leaf (a barred leaf hides who is right behind it while it swings) — auto
  `seeThrough` when the plate has `__iron.png` would fix it.


- (2026-12-05, H2-E043) board-check LEFT false flag on `alight {via:"bow"}` (engine pass D): the boarding pre-pass consumes the via step, so `near()` in 99x_boarding.js (~716) never sees it — the D2 `viaEnd` window did not help. Check against the computed exit record (`S._bdRec`) instead. Waived sh_s6_004 / sh_s6_005.
- (2026-12-05, H2-E043 MK1) `pour_off` falls: party-dress skirts do not rotate with the tumbling body (loose triangles mid-air) — E043 used the crew mix instead. Rotate skirt / long-coat hems with the fall.
