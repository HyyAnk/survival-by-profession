# Auto foley (2026-11-22)

Owner 2026-11-22: "sounds placed by hand drift off the picture or go missing" — E038 had 47 `gunfire` objects and many fight shots
with no shot / blow sound at all. Auto foley turns what the engine DRAWS into one-shot sounds at the exact frame, so every footfall,
fall, blow, round and door is heard — and only those that are on screen.

## What is heard (nothing to write)

| kind | from the engine | sound |
|---|---|---|
| step | an ACTOR's foot that swung (faster than the other foot) comes to a stop — side walks, depth walks, runs, stairs, fight footwork alike | the plate's surface, walk / run by the stride; a short sneaking stride softer; zombie actors × 0.8 |
| fall | any person (actor or crowd member) whose head drops fast from standing to the floor and stops: sits (knock-down) or lies flat (kill); a body already down dropping flat = a smaller thud | the surface's body fall; flat louder; falls < 0.12 s apart merge into one louder thud |
| hit | every contact the engine writes on a body (a written strike, an auto set-up / finisher, a varied blow — all as the video shows them) | by the attacker's weapon at that moment: fist / kick, blunt (bars, tools, gun butts), blade (knives, swords, axes, pitchforks); a kill harder |
| swish | the swing before a weapon blow (0.11 s before contact); a MISS (engine `_miss` or `miss`) = the whoosh alone | heavy for bars / tools, light for blades and fists |
| gun | every round of every `gunfire` (shots + bursts, the engine's own times) | pistol / rifle (carbine, hmg) / shotgun, the indoor set with an echo on indoor plates; `silenced` and the crossbow are silent; a burst faster than 0.09 s plays every round, the in-between ones softer |
| door | `hinge` / `rolldoor` keys: opening from shut, closing (latch), a shut in < 0.35 s = a slam | wood or metal (rolldoor, or `door` / `material` naming steel / iron / shutter / gate) |
| blast / fire / smoke (motion 45) | every explosion / door_blast / he_burst, fuel catching (molotov pools, sheets, path fires), a lit rag, a flame-jet burst, a burning bottle thrown + smashing, a fire on screen, a smoke grenade, people in room smoke | `bang-near` / `bang-in` / `bang-far` + `debris-fall`, `ignite` / `ignite-small`, `throw-burn`, `glass-smash`, `fire-bed` / `fire-roar` every 2.7 s, `smoke-hiss`, `cough` — `blasts-smoke.md` |

Volume follows the figure's size on screen (√ of its height over 35 % of the frame, 0.45 … 1.15): a far figure is quieter, never
lost under the scene bed. Nothing off frame is heard (rounds are, they carry). The usual mix still applies on top (lib/sfxmix: steps
are `soft`, rounds `loud`; under the narration they drop to the class's `under` level; every line stays ≥ 13 dB over the stem).

## Spatial audio & cinema cuts (v4 / motion 31)

- **Auto foley spatial metadata (`FOLEY_V = 4`):** `foley.mjs` computes three acoustic cues per event from the live camera frame:
  - `pan` (−0.52 … +0.52): constant-power stereo pan from the actor/event X across the visible frame.
  - `dist` (0 … 1): distance rolloff for small/far figures (screen height < 24 % of frame) → soft low-pass filter (`9200 → 2800 Hz`) in `premix.mjs` and `foley-mix.mjs` (`spatialFilter` in `foley-lib.mjs`).
  - `room` (`true` on indoor plates for non-gun foley): short subtle indoor early reflections (`aecho 19|41 ms`), skipped on indoor gunshots which already use the `gun-*-in` reverb samples.
- **Planned SFX spatial & radio filters:** any planned cue in `s.sfx` also accepts optional `pan` (−0.65 … +0.65), `dist` (0 … 1), `room: true`, and `radio: true` (or `fx: "radio"`, 350–3200 Hz band-limited walkie/comms EQ).
- **J-cut / L-cut scene ambience (`build.mjs`):** enabled automatically at `cast.motion >= 31` (or `cast.cinema_audio: true` / `--cinema-audio`), or per scene via `scenes[k].jcut` / `scenes[k].lcut` (seconds, `true`, or `false` to disable). Incoming scene beds pre-lap ≈ 0.45 s before the visual cut and outgoing beds tail ≈ 0.40 s past it; automatically skipped across cards, chapters, cold opens, recaps, `ambience_from`/`ambience_until`, or consecutive scenes sharing the same bed id.

Slow motion and `stage.time` warps: engine events are moved onto the shot clock; a clock running backwards or held (a cold-open
rewind piece) is silent, and nothing plays after a cold open's freeze (build.mjs).

## Surface and indoors

Per plate: `plates_meta[plate].surface` (concrete, road, wood, grass, gravel, dirt, mud, wet, metal, tile, carpet, stone, snow, sand,
hay) and `indoor` (true / false) win; else the base plate's; else the plate prompt — a floor said outright ("standing on the sand floor",
"a concrete floor", "the muddy track") weighs most, then surface words (the first half of the prompt double); default concrete.
Per shot: `stage.surface` / `stage.indoor`. `node pipeline/h2/foley.mjs <ep> --report` prints every plate's surface and why, and
every shot's cues — set `surface` in plates_meta where it reads wrong (a mown field painted with a gravel lane, a barn floor of hay).

## Planned SFX and foley

Plan by hand only what the engine cannot hear: the dead's snarls and groans, screams, engines, alarms, fire, glass, impacts on THINGS
(a bar on a shutter), stings, the scene bed. A planned cue of the same kind near an event replaces that event's foley (build.mjs,
`foley-lib.foleyFor`): a step cue covers its own length (≈ 2.6 s when it has no `dur`), a gun cue 0.25 s before to 0.9 s after, a hit
± 0.2 s, a fall − 0.3 / + 0.35 s, a door ± 0.5 s — so a special sound (a revolver's boom, a vault door) is written as a normal cue.
`foley: false` on a shot (part file) = no foley there (a dream, a muted moment).

## Pipeline

- Kit: `node pipeline/foley-kit.mjs` (once per channel; `--force` after a recipe change) cuts single hits out of the library's
  multi-hit files → `channel/audio/sfx/foley/*.mp3`, `fol-<group>-<n>` items in library.json, `channel/audio/foley_kit.json`
  (52 groups, ≈ 250 hits). The pick never repeats the last item of a group.
- Events: `node pipeline/h2/foley.mjs <ep> [--file h2/parts/pNN.json | --shots a,b] [--force] [--report]` runs every stage shot
  in the node engine at 30 fps (≈ 0.3 s a shot) → `h2/foley.json` (per shot: sig + cues). A shot is redone only when its stage,
  length or plate surface, the engine or the kit changes. `run.mjs h2-merge` and `run.mjs build` run it (cast.json `foley: 1`,
  written by h2-init since 2026-11-22; older episodes stay as they were — add `foley: 1` only on the owner's word, the audio changes).
- Build: `build.mjs` places the cues of every shot whose foley entry is current (a stale one is left out and reported:
  "foley: N stale shot(s)"); the build line prints "(N auto foley)".
- Check by ear on a demo: `foley.mjs <ep> --demo <demo.json> --json <cues.json>`, then `node pipeline/h2/foley-mix.mjs <cues.json>
  <demo.json> <out.wav> --video <silent render.mp4> --out <with sound.mp4>`. Demo: `episodes/H2-E038_farmer_zombie/h2/_demo/foley_gen.mjs`
  → `h2/preview/foley_demo.mp4`.

## H2-E039 prison kit (2026-11-23)
`H2Stage.E039.events(S)` lists the kit's own events and `foley.mjs` places them (older shots hear nothing new): `arc-crackle` (a `fence_wire`
going live, then every ≈ 1.6 s while live), `zap` (each body touching it), `switch-throw` + `gen-start` / `gen-stop` (a `generator`'s lever /
`run` / `dead`), `can-roll` + `gas-hiss` (`tear_gas`), `pin-ext` (step `pull_pin`), `cough-gas` (step `gassed`), `grate-clang` (`vent_grate`
`fall` landing), `chain-rattle` / `chain-cut` (`bar_chain`), `cans-ring` (`noise_trap` `ring`, every 1.2 s), `cam-servo` (`camera_pole` turning),
`gate-roll` (`cell_doors`), `gun-dry` + `belt-feed` (the `humvee` roof gun's dry clack / a fed belt), `tap-pipe` (step `tap`). Kit recipes in
`pipeline/foley-kit.mjs` (cut from the library; `tap-pipe` would be better from a dedicated single "pipe-tap-single" SFX). The generator's
running roar, the fence hum, the cell-door chime and the gas-filled corridor stay planned beds / cues.

## Limits

- Animals (hooves) and vehicles (tyres, brakes) are not heard yet; crowd members' steps are not heard (a crowd is a bed).
- A body falling off frame is silent; a fall slower than ≈ 110 head-units / s (a slow sit, a lie-down) is not a fall.
- A two-foot jump landing is not a step.
- Blows by a crowd member (crowd `kill` waves) are heard only as the falls; their cause (gunfire) has its own rounds.

## fight-gen with auto foley (2026-11-22)

With h2/cast.json `foley: 1`, fight-gen writes NO generic cue — plain gunshots (`pistol-shot-*`, `rifle-shot`, `shotgun-blast*`), body drops,
`punch-body-thud`, `kick-body`, `punch-whoosh-miss`, `punch-block-forearm`, knife swish / thrust, `gun-club-thud`, `extinguisher-head-clang`: the
engine hears them at the exact frame (a body drop written at T + 0.55 doubled the real fall). The special ones stay: `bullet-whiz-ear`,
`bullet-ricochet`, `bullet-graze-grunt`, `gun-knocked-from-hand`, `head-slam-wall` (it covers the blow's own cue), draws, pumps, drags, rolls.
PLAN_CLASS: `kick-body` = a blow, `head-slam*` = a blow, `punch-whoosh-miss` = the swing (a hand-written one covers the foley swish).

## H2-E037 pass A (2026-11-29)
`H2Stage.E037A.events(S)` → foley.mjs (one block, after E040 pass A). Groups (pipeline/foley-kit.mjs): `scissor_lift` height moving →
`lift-motor-hum`, `estop` → `lift-estop-clunk`, `jolt` → `lift-jolt-clank`, `sway` / `shake` → `rail-rattle` (also `lift_pov`); `bale_wall`
gap out / back → `bale-drag-scrape` + `bale-thud`, `wired` → `wire-twist`, `hits` → `bale-wall-creak`, `break` → `bale-wall-collapse`, `burn.at`
→ `fire-catch`; `baler` → `baler-press` / `baler-eject`; `yard_lights.blaze` → `lights-blaze-hum`; a `big_switch` / `breaker` state change →
`switch-throw-clunk`; `arc_run` → `arc-crackle-big`; `stage.dark` keys jumping dark / a battery screen going black → `power-down-thunk`;
`sprinkler.spray` start → `sprinkler-burst`; `tyre_cage` moves → `cage-roll-rattle`; `floor_chain.jerk` → `chain-snap-taut`;
`pallet_jack.crack` → `jack-crack`; `singing_toy.sing` → `toy-song-tinny`; `propane_heater` → `heater-hiss`. FOLEY_V not bumped (only new
objects make events). SFX fill wanted: `lift-estop-clunk`, `bale-thud`, `baler-press`, `toy-song-tinny`, `lights-blaze-hum` (stand-in
sources are listed in the kit). Build the kit in the main checkout after the merge: `node pipeline/foley-kit.mjs`.

## H2-E040 pass A (2026-11-25)
`H2Stage.E040A.events(S)` (only its new objects / steps make events; older shots hear nothing new): `tandem_heli` — `heli-rotor` (a cue
every 2.4 s while it turns), `heli-spinup` / `heli-winddown` (its `run` window), `heli-ramp`, `heli-wash`, `heli-strain` (`overload`),
`heli-tail-strike` + `heli-crash` (`crash`; the explosion itself is the motion-45 bang), `heli-fall`; containers — `container-door`,
`container-slam`, `stack-groan` + `container-crash` (tip); `mg_post` / `lane_fire` — `mg-burst`, `gun-dry`, `belt-feed`; `horn_speaker` — `pa-call`;
`wall_pour` — `horde-pour`; `plank_bridge` — `plank-creak`; `canopy_pov` — `canopy-flap`; parachute `cut` — `canopy-cut`; step `pole_push` —
`pole-shove`. Groups in `pipeline/foley-kit.mjs` (run `node pipeline/foley-kit.mjs --only heli` etc. in the main checkout after the merge:
the worktree has no audio). SFX fill wanted: `heli-tandem-rotor-loop`, `heli-overload-strain`, `canopy-cutaway-snap`, `steel-pole-shove-thud`,
`container-tip-crash`, `pa-evac-loop`.

## H2-E039 pass B (2026-11-23)
`H2Stage.E039B.events(S)` → `foley.mjs` (block "e039b"): `stack-groan` (a `car_stack` starting to go) + `stack-crash` + `dust-rumble` (its landing),
`cabin-crash` (a `site_cabin` crushed; a `car_drop` landing elsewhere / in the POV), `chain-release` (`car_drop` let go), `crane-slew`
(`crane_levers` pushed), `forklift-hydraulic` (`fork_lift` / `fork_tilt`), `forklift-engine` (a forklift with `run`), `chain-rattle` + `gate-roll`
(`cage` rattled / its door), `rung-snap`, `rope-tie` (`tie_hands`), `boost-grunt` (`boost`), `paper-flip` (`wall_calendar` turned), `water-boil`
(`tin_fire` `boil`). Recipes in `pipeline/foley-kit.mjs` (cut from the library). Missing / better SFX for the fill: "car-stack-collapse-long" (a
wall of cars going over, steel on steel), "forklift-diesel-idle" (bed), "cage-mesh-rattle".

## H2-E039 pass C (2026-11-24)
`plate_tip` → `stack-groan` (the first block's creak), `stack-crash` (each landing ≥ 0.4 s apart), `dust-rumble` (after the last);
`plate_piece` with `drop` → `chain-release` + `cabin-crash` at the contact; a squash with no drop → `dust-rumble`. Read through
`H2Stage.E039B.events` (pass C chains its `H2Stage.E039C.events` into it) — foley.mjs is unchanged.

## H2-E040 engine pass B (2026-11-25)
`H2Stage.E040B.events(S)` → one block in foley.mjs (kind `e040b`; nothing unless a shot uses the pass's names): tide gates `e40-brake-clunk` /
`e40-gate-groan` / `e40-gate-slam` / `e40-river-roar`, the swept herd `e40-herd-swept` + `splash-small`, `wind_wheel` → `e40-ratchet`, `rope_walk` /
rope ladders → `rs-rope-creak`, `go_under` → `splash-body`, `oar_float` → `e40-oar-knock`, `sky_flare` → `e40-flare-pop` + `e40-flare-hiss`,
`drain_tunnel` crawls → `e40-tunnel-scrape`, its hatch → `grate-clang`, `pulled_off` → `fall-dirt`, a far `hospital_ship` → `boat-ship-horn`,
`radio_call` → `e40-radio-static`. Kit recipes in `pipeline/foley-kit.mjs` (`node pipeline/foley-kit.mjs --only e40-`). Two sources are not in the
library yet — generate them with the SFX fill: `sluice-gate-thud` ("a huge steel river-barrier gate leaf swinging hard against its concrete stop:
a deep booming clang and a long metal shudder") and `crawl-brick-scrape` ("knees, elbows and boots scraping along a wet brick storm drain, someone
crawling slowly"); until then those groups use their other sources. FOLEY_V unchanged (the engine signature already re-runs foley).
## Weather pass (2026-11-24, FOLEY_V 17)
`H2Stage.WX.events(S)` → `foley.mjs` (block "weather"): beds every ≈ 3.2 s — `wx-rain-light` / `wx-rain` / `wx-rain-heavy` / `wx-rain-roof` /
`wx-rain-muffled`, `wx-wind-breeze` / `-strong` / `-gale` / `-muffled`, `wx-sand`, `wx-blizzard`, `wx-whirl`, `wx-hail` (4 s slices, 0.6 s fades,
`foley_kit.py --bed`, mix soft) — and one-shots `wx-gust`, `wx-thunder-near` / `-far`, `wx-hail-metal`, `wx-debris-clatter` / `-soft`, `wx-bang`,
`wx-flap`, `wx-tree-split`, `wx-fire-hiss`, `wx-umbrella`. A cue's class is its group's (rain / wind / sandst / blizzard / whirl / hail / gust /
thunder …, `foley-lib.weatherClass`): a planned rain / wind / thunder cue covers it (a loop or `amb-` bed: the rest of the shot; a `storm` bed
covers rain + wind); `foleyFor(cues, sfx, dur, beds)` also drops weather beds of a class the scene's own bed already plays (`beds` = its names).

## H2-E037 pass B (2026-11-29)
`H2Stage.E037B.events(S)` (one block in foley.mjs, no FOLEY_V bump: only the new objects / steps make events): `knock-tap` / `knock-heavy` (step
`knock_code`, one per mark) + `lk-bolt` (its `answer.bolts`), the line truck (`engine-crank`, `engine-catch`, `forklift-hydraulic` at each boom
move, `boom-rattle`, `bonnet-open` / `bonnet-slam`, `bin-latch`), the arc flash (`arc-crackle` before, `arc-flash-boom`, `glass-rattle` with a
`window`, `fire-roar` when the fires catch), `yard-hum`, `clamp-on` (each `ground_cables` cable's `at`), `lamp-buzz` (a code / lit lamp line
coming on), `arc-crackle` (a `live` fallen line). New groups in `pipeline/foley-kit.mjs` — build the kit in the main checkout after the merge
(`node pipeline/foley-kit.mjs`). SFX fill wanted: knuckle-tap-steel-door, arc-flash-whiteout-boom, bucket-truck-boom-whine,
sodium-streetlight-strike-buzz.

## H2-E037 pass C (2026-11-29)
`H2Stage.E037C.events(S)` → one block in `pipeline/h2/foley.mjs` (tag `e037c`), existing groups only: `rail-rattle` (a scissor-lift rider
knocked against the rail / folding over it), `arc-crackle` (a `shock_stiff` body, one per 0.25 s). The bucket climbs ride the boarding
events (`climb` / `land`), the bale haul pass A's drag / thud, the heap's fire pass A's `fire-catch`. No new kit group, no FOLEY_V bump.

## H2-E037 pass E (2026-11-30)
`H2Stage.E037E.events(S)`, pushed into pass B's list (heard through the existing `e037b` block of `pipeline/h2/foley.mjs`: no new branch, no
FOLEY_V bump — only the new objects / keys make events): `hum-rise` (a `yard_corona`), `arc-crackle` (its crawling arcs), `lamp-buzz` (its
lamps), `arc-crackle-big` + `arc-zap` (every other jump of an `arc_chain`) + `cable-whip-snap` (its `cables`, or a `ground_cables` with per-cable
`fault`), `shock-thump` (`arc_flash.ring`), `cp-glass-crack` (`arc_flash.glass.crack`), `fire-roar` + `metal-cool-tick` (`yard_burn`). The
transformer bursts are motion-45 explosions: their bangs come from the blast foley. New groups in `pipeline/foley-kit.mjs` (build the kit in
the main checkout after the merge: `node pipeline/foley-kit.mjs --only hum-rise` … or all). SFX fill wanted: arc-jump-zap-big,
cable-burn-through-snap, shockwave-thump-low, hot-steel-cooling-ticks.

## Engine pass G — the loupe (2026-11-30)
`H2Stage.LOUPE.events(S)` → one block in `pipeline/h2/foley.mjs` (tag "loupe", no FOLEY_V bump: only the zoom bubble makes events): "loupe-pop" (a
soft paper pop at `at`), "paper-flip" (each `content.flip`), "loupe-write" (each write-on window), "loupe-out" (`until − out`). New groups
"loupe-pop" / "loupe-write" / "loupe-out" in `pipeline/foley-kit.mjs` from existing library sounds (paper-flutter-draft, paper-touch-soft,
pen-write-paper, pencil-scratch-paper, paper-slide, paper-rustle-soft) — build the kit in the main checkout after the merge
(`node pipeline/foley-kit.mjs`); until then only the page turns are heard.

## H2-E041 pass C (2026-12-01)
`H2Stage.E041C.events` chained into `H2Stage.E039B.events` (foley.mjs unchanged, existing kit groups, no new sounds): a `plate_piece`'s
`lights` coming on → `lights-blaze-hum`; its `tip` → `stack-groan` (wheels over the lip) + `stack-groan` (it goes) + `dust-rumble`; its
`breakup` → `container-crash` + `dust-rumble`; `gpu_cart` `run` from t > 0 → `engine-catch`, its cable tearing out → `cable-whip-snap` +
`poke-sparks`; tug `barSnap` → `chain-snap-taut`; `ditching` → `splash-small` ×2. Boarding music = a planner's music cue. FOLEY_V unchanged.

## H2-E043 pass A (2026-12-04)
`H2Stage.E043A.events` (tag `e043a`, existing kit groups only, FOLEY_V unchanged): rope_coils shake → `bale-thud`, shove → `bale-drag-scrape`;
clamber → `bale-drag-scrape` + landing `step-metal-run` / `body-drop-floor`; davit swing → `cp-creak`, falls → `rope-pay`, splash-down →
`splash-body`; glass sheet → `cp-glass-crack` + `glass-smash`; hinge shear → `door-slam-metal`; pour_off front → `splash-small` (≥ 0.26 s apart);
rope_throw → `swish-heavy`, `rs-rope-creak` (yank), `body-drop-floor` (trip), `fall-metal` (the gun lands), `gun-shotgun` (fire); haul pole →
`clamp-on`; searchlight → `switch-throw-clunk`.

## H2-E043 pass B (2026-12-04)
`H2Stage.E043B.events` chained into `H2Stage.E039B.events` (foley.mjs unchanged, existing kit groups, no new sounds; nothing unless a shot
uses the pass's names): a `plate_piece` with `water` / `wash` starting its `path` → `stack-groan`; its water entry → `splash-body` +
`dust-rumble`; the `wash` slopping over its `over` edge → `splash-small`; `topple` → `cp-crash-wood`; a crowd `sweep` → `dust-rumble` (the
first one under the hull); `drag_chain` rip → `chain-snap-taut` + `container-crash`; `windlass_run` running → `boat-anchor-drop` every ≈ 3 s,
its stop + every `brake_release` / `brake_set` → `e40-brake-clunk`; `fall_through { wood }` → `cp-creak` (crack) + `cp-crash-wood` (break) +
`fall-wood` (landing). Better sources to add with the SFX fill one day: "anchor-chain-roar-long" (a windlass paying out 10 s), "ship-launch-
groan" (a hull sliding down greased ways). FOLEY_V unchanged.

## H2-E043 pass C (2026-12-05)
Chained into `H2Stage.E043A.events` (existing kit groups only): `count_shells` → `rs-cuff-click` per shell · `strap_hang` → `rs-rope-creak` ·
`hand_flares` `lit` → `match-strike` + `e40-flare-hiss` · `hand_pump` (painted lever) → `lift-jolt-clank` per stroke · `bed_frame` → `cp-scrape-metal`
(lift) + `wire-twist` per tie. `free { by: "hand" }` → the restraints events (`rope_creak`, `rope_knot`).

## H2-E045 pass H events (2026-12-07)
`H2Stage.E045H.events` is chained into `H2Stage.E039B.events` (foley.mjs is unchanged; it uses existing kit groups, no new sounds). A
`drop { skid }` → `sl-clatter-stone` when the gun lands + `cp-scrape-metal` for the slide (volume grows with the distance). Nothing for
shots without `skid`.

## H2-E045 pass A events (2026-12-05)
`H2Stage.E045A.events` (pipeline/h2/foley.mjs, tag `e045a`): `church_bell` stroke → `e45-bell-toll` (not roomed) · `bite` → `e45-bite` ·
`anoint` oil cap → `rs-cuff-click` · `wheelchair` move / jam → `cart-roll` / `cart-rattle` · `strap_lace` grow / creak / snap → `rope-tie` /
`rs-rope-creak` / `cable-whip-snap` · crowd_barrier `heave` / drop → `cp-scrape-metal` · dropped candles → `e45-candle-drop`. New kit groups
`e45-bell-toll`, `e45-bite`, `e45-candle-drop` (pipeline/foley-kit.mjs): build them once with `node pipeline/foley-kit.mjs --only <group>`.

## H2-E045 pass B (2026-12-05)
`H2Stage.E045B.events` chained into `H2Stage.E039B.events` (foley.mjs unchanged, existing kit groups, no new sounds; nothing unless a shot
uses `suspension_bridge`): a loaded bridge (load ≥ 0.4) → `rs-rope-creak` every ≈ 2.8 s until the first snap · each cable snap (and the
implied one at `fall`) → `chain-snap-taut` + `stack-groan` (the deck rolling) · `fall` → `dust-rumble` (its src includes "bridge-collapse").
The fire kill of a `crowd_sea` is heard through its fuel sheet (`ignite`, `fire-bed`). SFX fill wanted: "steel-cable-snap-whip" (a big
cable parting with a whip crack), "rope-bridge-creak-loaded", "wind-gorge-gust".


## H2-E044 pass B (2026-12-06)
`H2Stage.E044B.events` chained into `H2Stage.E039B.events` (`99zw_e044b_9events.js`, existing kit groups only, zero output unless an E044B object/key is present): `blueprint_roll` unroll / passGap -> `paper-flip` · `horn_panel` `switchAt` -> `switch-throw-clunk` + `arc-zap` · `roof_fold` `sag` -> `stack-groan`, `v_fold` snap (`at`) -> `chain-snap-taut` + `stack-groan`, impact -> `stack-crash` + `dust-rumble`, `horn` -> `boat-horn` + `bale-thud` at `buryAt` · `trench_fire` flare -> `e40-flare-hiss`, catch -> `ignite` + `fire-roar` + `fire-bed`, `topBlast` -> `fire-catch` + `fire-roar` · `bunk_gate` `lean` -> `fence-strain` + `chain-rattle`, `tear.at` -> `chain-snap-taut` + `fence-collapse` + `debris-fall` + `e40-gate-groan` · `hand_wheel` `jamBar` creep -> `e40-gate-groan`, `at` -> `lk-bar` + `grate-clang` · `vehicle` `water_crash` -> `splash-body` + `boat-gurgle` (stopping before `gurgle[1]`) · `crowd` `enter_water` -> staggered `splash-small` / `splash-body` · `brick_breach` `hits` -> `knock-heavy`, `firstBrick` / `openAt` -> `sl-clatter-stone` + `debris-fall`.
