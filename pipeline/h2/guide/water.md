# Water pass (motion 43)

Owner 2026-11-23 asked what water upgrades the engine needs and approved a water pass. Before it, every water item had been built
inside one episode's module and none shared a water model: `wade` / `floodwater` / `float_debris` / `underwater` + `swim_under` / `dive`
(H2-E029, set-pieces.md "B2 — water"), `current`, `plunge` (H2-E026), boats (boats.md), the hose `water` jet + `downpour` (H2-E034),
`precip` rain / hail / snow, `wet_sheen`, actor `sink` + `keepHands`, cycle `tread`. This pass EXTENDS those (no parallel copies):
one water level they all read, swimmers at the surface, climbing out, towing, floating bodies, the dead rising out of the water, rain
on the figures and the ground, water foley.

Engine: `channel/h2/src/rig/99d_water43.js` (poses / cycles) + `channel/h2/src/stage/99n_water43.js` (mount hook `water43`, joints hook
`water43`, the overlay `__w43`, OBJ `puddle`, the level wrappers on `floodwater` / `float_debris`, `H2Stage.W43` for the tools) + one line
in `60f_e029_set_pieces.js` (`wade` reads a per-body line `it.wlFn`). Regress set `m43_check` (demos
`episodes/H2-E018_teacher_zombie/h2/_demo/water43_swim.json`, `water43_level.json`, `water43_rain.json`; contact sheets
`h2/preview/water43_*`).

Everything NEW (poses, steps, keys, objects) works at any motion level. Only what changes a shot already built waits for **motion 43**
(h2/cast.json `motion: 43` — h2-init writes it — or a shot's `stage.motion: 43`):
- a person walking in water from the knees up (≥ 0.18 of the body, ≤ 0.8) holds the arms out over the water (balance, pushing through),
  the dead lurch side to side;
- splash crowns at every footfall on wet ground (a `precip` rain on, or plates_meta `surface: "wet"` / `wet: true`), in a puddle and in
  shallow water (under 0.3), and drips off figures standing / walking in the rain;
- the spray mist of a hose `water { spray, core }` in its `core` colour (it was always white — the old H2_BACKLOG line "`water` ignores
  `color`" was already fixed for the jet itself in engine pass 3; only the mist was left);
- water foley (below).

## Swimming at the surface

The surface poses put the figure AT the water line: **the actor's `y` = the water line**, the body lies just under it, the engine cuts
it there by itself (no `sink`, no `wade` needed) and draws the foam round the body, the strokes' splashes, the kick and a V wake when it
moves. Give the swimmer a fixed `s` when it crosses the depth (the plate's ground scale at the water line is usually right on a lake).

| name | what | move with |
|---|---|---|
| `swim` (cycle + pose) | front crawl: face down, the head half out and turning up for a breath every stroke, one arm recovering over the water, the other pulling under, a flutter kick (froth behind) | `go: { to, dur, cycle: "swim", rate: 0.8–1.0, ease: "none" }` |
| `swim_breast` (cycle + pose) | breaststroke: glide → out-sweep → in-sweep with the head and shoulders up for the breath (a ring) → arms shoot forward; frog kick | `cycle: "swim_breast", rate: 0.6–0.75` |
| `tow` (cycle + pose) | the rescuer's side stroke, head up, arm 0 back to the towed body | the `tow` step does it |
| `towed` | on the back, face up, limp, the head leading | the `tow` step does it |
| `float_face` | a body floating face down (the drowned, the dead): the back awash, the crown of the head, arms and legs hanging; bobs and turns slowly by itself | `go` with `pose: "float_face"` = drifting |
| `float_back` | floating face up, the face and chest at the surface | idem |
| `z_float` | the dead face down, arms reaching on ahead along the surface (still grabbing as they drift) | idem |

```json
{ "who": "you", "x": 1240, "y": 700, "face": 1, "pose": "swim", "do": [{ "t": 0, "go": { "to": [1600, 690], "dur": 4, "cycle": "swim", "rate": 0.9, "ease": "none" } }] }
```

`tread` (H2-E029) stays the upright swimmer with the water at the neck: `sink: { depth: 0.82–0.86, edge: "water" }` (its y = its feet).
Under the surface: `underwater` + `swim_under` / `dive` (set-pieces.md "B2").

## Climbing out — step `climb_out`

`climb_out: true | { lip: y (the dock / deck / boat side top the body climbs onto, stage px), to?: [x, y] (where it stands after; default
0.3 body heights past the edge, at `lip`), water?: y (the surface; default: stage.water's level, a `wade` water line, the swimmer's own y,
or 0.82 body below its feet), dur? (2.0), how?: "edge" | "ladder", pose?: "stand" (the pose it ends in), face?, drip? (3 s) }`

From the water (a swimmer at the surface or a body treading / wading) at the edge: the hands come up onto the lip (0–22 %), it heaves the
body up with the arms locked, water pouring off (22–55 %), a knee over the lip (55–80 %), it stands on the deck (80–100 %); the body
is cut at the water line the whole way (the engine sets the actor's `water` and adds a `wade` when the shot has none), drips for
`drip` s after. `how: "ladder"` = the `climb` gait up to the lip (a ladder painted or drawn at the actor's x), then a step onto the deck.
The actor's size is fixed to the edge's (`s` from the plate's ground at `lip`) — put the swimmer AT the edge first (the hands reach ≈
15 units ahead of its x). Foley: the water pouring off at the heave.

```json
{ "t": 0, "go": { "to": [1128, 740], "dur": 1.7, "cycle": "swim", "rate": 0.95, "ease": "out" } }, { "t": 1.8, "climb_out": { "lip": 708, "to": [1040, 708], "dur": 2.3 } }
```

Pulled out by someone on the deck / a boat: `haul` (boats.md "Haul"). Climbing onto a boat by yourself: `climb_out { lip: <gunwale y> }`.

## Towing someone — step `tow`

On the rescuer: `tow: "<target>" | { target, to?: [x, y] (default where it is), dur? (4), rate? (0.85), at? ("chest" — where the hand holds),
hand? (0), gap? (30 units: the towed body's hip behind the rescuer's), face?, pose? ("towed": the target's pose), after? ("tow": the
rescuer's pose at the end) }` — expands into the engine's own steps: the rescuer swims the `tow` side stroke to `to`, its hand 0 grips
the target's chest (`grip`), the target turns onto its back (`towed`, mirrored so the head leads) and is carried at `gap` behind
(`attach`). Release later with the rescuer's `grip: null` and the target's `attach: null` (or its own `go`).

## Floating bodies, the dead rising out of the water — step `surface`

- A floating body: pose `float_face` / `float_back` / `z_float` at the water line, drifting with a `go` that keeps the pose. It bobs and
  turns slowly by itself (any level).
- **`surface: true | { dur? (1.4), depth? (0.5: how deep it stands after), from? (1.2: under), splash? (true), drip? (2.5) }`** — a body
  under the water comes up: its own `sink` goes from `from` to `depth` (edge "water"; an earlier `sink` is kept, else it starts under),
  the head breaks the surface with a crown + ring, water streams off it. Then wade it on (`go` with its sink kept). The engine adds a
  `wade` (rings) when the shot has none.

```json
{ "who": "hoodie_dead", "key": "riser", "x": 640, "y": 760, "pose": "z_stand", "do": [{ "t": 0.8, "surface": { "dur": 1.5, "depth": 0.55 } }, { "t": 2.5, "go": { "to": [760, 770], "dur": 1.8, "gait": "shamble" } }] }
```

- A body dropping in: the old recipe still holds (`go` down with pose `z_slip`, `plunge { x, y: the line, at }`, the actor's `water: y` cuts
  it) and then `z_float` / `tread`. Demo `W43_plunge`.

## One water level over time — `stage.water`

`stage.water = { level?: y | [[t, y], …] (THE WATER LINE in stage px — one line for every body: a wall, a bus side, a ladder, a bank
seen side on), depth?: d | [[t, d], …] (the water over a FLAT floor in body heights — knee 0.25, waist 0.5, chest 0.72 — every body is cut
at that height over its OWN feet, so near and far bodies sink alike), area?: [x0, y0, x1, y1] (where the floor is under water, depth mode;
default all), ramp? (px, 60: the depth eases in over that much inside the area's edge — a shore) }`

Keys between keys ease (smooth). Read by:
- **`wade`** without a `water` of its own: every actor and crowd member is cut at the level / at its depth (an actor's / crowd's own
  `water: y` still wins; riders are left alone; surface swimmers are cut at their own y). Foam rings at each body.
- **`floodwater`**: level mode = its `y` follows the level; depth mode = its `y` (the band's top at t = 0) rises by the depth gained ×
  the plate's scale there. A translucent indoor flood: `alpha` 0.4, `z` below every body (600) — the bodies are cut by `wade`.
- **`float_debris`**: every item rises with it (level mode: by the level's rise, scaled to the item's depth; depth mode: by the depth
  gained × the scale at the item).
- Per object instead of the stage: `level` / `depth` (+ `area`, `ramp`) on that `wade` / `floodwater` / `float_debris`, or `link: "<id>"`
  = another water object's.

```json
"water": { "depth": [[0, 0.06], [0.8, 0.1], [4.6, 0.66]], "area": [0, 740, 1920, 1080], "ramp": 0 },
"objects": [{ "type": "floodwater", "y": 742, "alpha": 0.42, "color": "#5d716c", "z": 600 }, { "type": "wade" }, { "type": "float_debris", "items": [{ "kind": "bin", "x": 560, "y": 920 }] }]
```
A flood rising against a jetty / quay seen side on: `"water": { "level": [[0.4, 1020], [4.6, 912]] }` + an opaque `floodwater { z }` just
behind the people's feet (they stay in front, cut by `wade`). Demos `W43L_depth`, `W43L_line`.

## Rain on the figures and the ground

- **`puddle`** `{ type: "puddle", x, y (its middle on the ground), w (px), h? (w × 0.22), color? (#3c4a52), sheen? (#9fb6c2: the sky's
  band), alpha? (0.55), rain?: true | false (rings where drops hit: default while a `precip` rain is on, or stage.wet), rate? (7 rings / s),
  drip?: [x, y] (one drip into it — a ring every `every` s, 1.6), seed? }` — on the ground behind the figures; a foot landing in it
  throws a bigger crown.
- At motion 43 with a `precip` rain on (or a wet plate): a splash crown + spreading ring at each footfall (seek-safe: worked out from the
  actor's own walk), drops falling off the hands / chin / hem of everyone out in it. **`stage.wet: true | { rain?, ground? }`** turns
  both on at any level without a precip (a wet street after the rain: `{ rain: false }` = splashes only).
- Under cover: actor `dry: true`, or `stage.dry: [[x0, y0, x1, y1], …]` (feet inside = under an awning / a porch: no drips).
- Shallow water (a body cut under 0.3 of its height) splashes at every footfall at motion 43, rain or not.

## Water foley (motion 43, `pipeline/h2/foley.mjs`, FOLEY_V 9)

| kind | from the engine | kit group |
|---|---|---|
| wade | a footfall of a body standing in water from 0.1 up (chest-deep, ≥ 0.6: no footfall) | `wade-walk` / `wade-run` |
| swim | a surface swimmer's stroke (crawl: each arm; breaststroke: each kick; tow: each cycle) | `swim-stroke` |
| splash | a `plunge` (a body dropping in), a `surface` step (the head breaking the surface), `climb_out` (the heave, water pouring off) | `splash-body` / `splash-small` / `water-climb` |
| lap | a `boat` on screen (bobbing), every ≈ 3.2 s | `water-lap` |
| step | in the rain / on a wet plate the steps take the wet set | `step-wet-*` |

A swimmer or a floating body lying in the water is never heard as a fall; steps inside a climb-out are covered by its splash. A planned
SFX of the class (`wade…`, `swim-strokes…`, `body-splash…`, `water-lap…`: foley-lib PLAN_CLASS) covers the engine's cue as usual. Kit:
`node pipeline/foley-kit.mjs --only wade` (… `swim-stroke`, `splash-body`, `splash-small`, `water-climb`, `water-lap`).

## Fight matrix in the water

`node pipeline/h2/fight-matrix.mjs <stage dir> --situations wade,water_waist,water_chest` (optional rows, only when named):
- `wade` — the dead waist-deep on the hero's own floor: every weapon reaches (the cut never moves the head: 37 / 37 ✓ at motion 43).
- `water_waist` / `water_chest` — the dead in the water beside a dock / deck the hero stands on (its feet 0.8 / 1.0 body heights below,
  cut waist / chest deep). These read exactly like `below2` (a head below the hero's feet): the knives, spikes (podger, bat_handle), the
  pole, clamp / sling, mace, track bar and guns reach; bars, axes, bats, sledges, staffs, the boot, the sword and the gun butt do not.
  Plan those blows with the hero KNEELING / lying at the edge (pose `kneel` + a low blow), a long reach (pole, track bar) or a round.

## Limits

- One water level per shot (`stage.water`): two separate waters at different heights = per-object `level` / `depth`.
- The surface cut is a flat line: a swimmer seen from high above (the lake from a bridge) still reads as a head + arm + foam, not a body
  under clear water.
- Towing grips the chest under the surface: the rescuer's arm is mostly hidden; the two heads + one foam trail carry it.
- No waves on the cut line beyond the small wobble of `edge: "water"`; big swell = the boat `bob` + `current`.
- Crowds do not swim; a crowd in a flood wades (`sink` / the level). The dead floating in numbers = several `z_float` actors.


## H2-E040 items (pass B, 2026-11-25) — the tide, the barrier, the flooded underpass

Code `channel/h2/src/stage/99y_e040b_a_tide.js` (+ `99y_e040b_b_rescue.js`), rig `channel/h2/src/rig/99y_e040b_water.js`. New names only, **no motion
level** (nothing already built draws differently). Demos `episodes/H2-E040_navy-seal_citadel_zombie/h2/_engine_B/` (copies in the stand-in episodes'
`h2/_demo/e040B_E033.json` · `e040B_E030.json` · `e040B_E039.json`); regress set `e040_B`.

**OBJ `tidal_gate`** — a row of steel gate leaves in 3-D in the plate's perspective (the motion-24 camera from `plates_meta.ground`), concrete piers,
a walkway, a control house; each gate's hand brake lets go at its own time and the river's weight swings its leaves open.
`{ type: "tidal_gate", id, from: [x, y], to: [x, y] (the gate row's FOOT on the water, left → right), n? (4), h? (m above the water, 9), pier? (m, 4.5),
pierDepth? (m, 5.5), toward?: true (the leaves open toward the camera = the sea side; false = away), mitre?: true (two leaves per bay; false = one),
brakes?: [t, …] (gate i's brake let go), swing? (s closed → open, 9), maxAng? (76), head?: m | [[t, m]] (the river above the sea; default 1.6 m, falling
as the gates open), deck?: true | { w? (m, 3.2), rail?: false }, house?: { at (pier index), w? (6 m), h? (3.2 m), color?, roof?, doorColor? },
ladders?: [pier index …] (rung ladders down the piers' sea faces into the water), patch?: true | { sky, water, far } (paint over gates painted SHUT on
the plate so an open bay shows the river), color? ("#71818a"), pierColor?, deckColor?, rust?: true, spill?: true, layer? }`.
A leaf opens: a jolt at the brake, a slow start, gathering, a judder against its stop; an open bay pours white water (a tongue from the river level
down to the sea, streaks, a standing wave, foam fanning out). It sorts with the figures (piers / leaves at their feet, the deck behind the walkers,
the near rail in front). Climbers on the sea face (the dead up the pier ladders) are in front of it: give them `z` (e.g. 2000) or keep them below
the deck. `H2Stage.E040B.tide.openAt(o, i, t)` → `{ k (0..1), a (deg) }`, `.gateGeom(o, S)`.
- The brakes from the control house: `brakes` by hand, or **step `wind_wheel`** with `release: { gate, i }` (that gate's brake goes when the
  winding ends).

**OBJ `tide_flow`** — the river's surface running out. `{ type: "tide_flow", area: [x0, y0, x1, y1] | [[x, y], …], gate?: "<tidal_gate id>" (streaks
head for the open bays, by their opening) | to?: [x, y] | dir?: [dx, dy], speed?: px/s | [[t, v]] (180), n? (70), len? (46 px at scale 1), color?,
alpha? (0.7), foam?: true, debris?: n (planks / branches tumbling along), seed? }`. A second one below the gates (`dir: [0, 1]`) = the sea side.

**Crowd key `swept`** — the herd in the water (crowd `kind: "zombie"`; do NOT give it `sink`): wading chest-deep (cut at `depth`), then torn off
the bed (lifted, tumbling, arms up), carried through the open bays and out, pulled under past the deep-water line (a ring + bubbles) and never back.
`swept: { depth? (0.66), gate?: "<tidal_gate id>" (each member goes through the nearest bay that opens, after it opens) | via?: [x, y], at?: t
(release; default the first brake + 1.2 s), spread? (s, 2.5: by distance to the bay), speed? (px/s at scale 1, 300), out?: [x, y] (where the stream
fans out past the gates), fan? (px, 260), under: y | [[x, y], [x, y]] (the deep-water line), lift? (0.2), tumble?: true, keep?: [i …] }`. Before the
release the crowd moves by its own phases (`move` toward the gates). Its foam / rings sort with each body (overlay `__sw40`, depth buckets).
`H2Stage.E040B.tide.swPlan / swState` for tools (each member's release `tr` and going-under `tu`). 2,000 dead = several crowds of 150–250 on wide
plates (one crowd per band of depth); the far ones only heads.

**Step `wind_wheel`** — `{ t, wind_wheel: { wheel: "<sluice_wheel id>", dur? (6), rate? (0.8), release?: { gate, i } | [ … ], pose? ("stand") } }` —
the actor stands in front of the wheel (feet below it; the wheel's `z` lower so the figure is in front); both hands ride the rim and re-grip every
quarter turn, the body pumps into each pull (cycle `wheel_wind`); the wheel gets `turn` keys over the winding when it has none. Ratchet clicks.

**Recipes (Day 49–53).** The dead climbing out onto the walkway = `climb_out { lip: <deck y>, how: "ladder" }` at a pier ladder's x (+ actor `z`);
the walkway fight = the usual strikes (knife, steel pole `pole_*`); Cruz bars the control house = the lock kit (`lock { kind: "crossbar" }` on a
`hinge` door at the house's door point `o._house40.door`, step `bar_door`) + the dead hammering (`assault` / cycle `bang`); "the river drops" =
`stage.water.level` keys or a darker `plate_fade` twin; "the heads go under one by one" = the `swept` crowd's `under` line in a wide.

**OBJ `oar_float`** — two oars lashed into a float. `{ type: "oar_float", id, x, y (the water line under its middle), s?, face? (1 = blades right),
len? (m, 2.8), gap? (m, 0.42), color?, blade?, lash?, bob? (1), moves?: [{ at, dur, to, ease }], along?: { rope: "<rope id>", u: [[t, u]] (0..1
from the rope's `from` end), water?: y (the line it floats on) | drop? (px under the rope, 24) } }`. Riders `ride: "<id>"` + seat `sit` (pose
`float_sit`), `sit2`, `hold` (in the water at the back end, `float_hold`), `push` (swimming behind it, `swim_push`). Pushing it while swimming =
the float's `moves` + the swimmer's own `go { cycle: "swim_push" }` alongside (or `ride … seat: "push"`). Hauled across = `along` a `rope` + the
haulers' cycle `haul_line`.

**Step `rope_walk`** — `{ t, rope_walk: { rope: "<rope id>" (array ends), to: [x, y] (feet on the bottom), dur? | speed? (45 px/s at scale 1),
rate? (0.7) } }` — hand over hand along a rope while wading: a go in the cycle `rope_wade`, both hands ON the rope (each grips and holds while the
body passes, then re-grips ahead). Put the rope at about shoulder height (the feet ≈ 0.75 body heights below it).

**OBJ `wash_line`** `{ from: [x, y], to: [x, y], amp? (3 px), w? (2.6), color?, slosh? (1), flow? (px/s), alpha? }` — foam where water meets a
solid (a bus side, a wall, a gate face). **OBJ `sink_bubbles`** `{ x, y (the water line), at, dur? (2.2), n? (7), r? (4) }` and **step `go_under: true |
{ dur?, r? }`** (on the victim, at the kill: a ring + bubbles at its spot, at the water line of `stage.water` / its own sink).

**The bus half-sunk** = the existing vehicle key `water: y` (a 2-D `bus` / `school_bus`, or a 3-D kind: the body clipped at that screen line) +
`wash_line` along it + riders on `roof` / `roof2` (children `scale` 0.6). The dead wading round it = actors cut by `stage.water` (+ `wade {}`).

**Rig (any level):** cycles / poses `wheel_wind`, `swim_push` (at the surface: in `H2.WATER43.SURF`), `rope_wade`; poses `float_sit`, `float_hold`
(surface), `rope_hang_ankle`, `pulled_down`, `ladder_back`.

Foley (`H2Stage.E040B.events` → `pipeline/h2/foley.mjs`): `e40-brake-clunk`, `e40-gate-groan` (×2 per leaf), `e40-gate-slam` (the stop),
`e40-river-roar` (every 2.6 s once a gate is open), `e40-herd-swept`, `splash-small` (every third member going under), `e40-ratchet` (quarter turns),
`rs-rope-creak` (rope walks), `splash-body` (go_under), `e40-oar-knock`. Limits: the leaves have no water cut of their own (they stand on the sea's
line); the swept herd is drawn by the crowd hook (no fight-gen / kill counting — a mass kill by the tide is metadata); `rope_walk` needs a rope
with array ends.

## Coloured pours on the `water` jet (engine pass 3, 2026-10-21)

(moved here verbatim from the core `H2_SHOT_GUIDE.md` on 2026-12-01.)

**Engine pass 3 (2026-10-21):**
- **Coloured pours**: `water { …, color, core }` — grain `#d9b75e`/`#f4e2a6`, diesel `#c8322a`/`#f08a6a`, milk `#f4f2ec`.


## H2-E044 pass B — crowd `enter_water` (flooded ramp pursuit, 2026-12-06, opt-in)
Module `channel/h2/src/stage/99zw_e044b_5water.js`.
- **Crowd / phase `enter_water`:**
  On a `crowd` object (`"enter_water": { ... }`) or any entry in `crowd.phases[]` (`{ "at": 0.6, "chase": [1080, 815], "speed": 1.45, "enter_water": { "water_y": 790, "maxSink"?: 0.96, "splash"?: true, "stopInWater"?: true } }`), chasing zombies charge down a ramp into floodwater below `water_y`: each runner triggers an entry splash + ripple ring on crossing `water_y`, clips cleanly at the undulating waterline, wades deeper (`maxSink`), and slows to a motionless standing halt in deep black water (`stopInWater: true`) without resurfacing or counting as drowning kills. Pair with `vehicle` `water_crash` (`guide/vehicles.md`).
