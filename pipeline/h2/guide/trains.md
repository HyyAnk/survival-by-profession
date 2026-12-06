# H2 guide module — trains

Trains (diesel, express, sleeper, commuter, freight, shunter, stone wagons), perspective tracks, flood, rail trolley, railway props, station crowd mixes.
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).
**Getting on / off a train** (a car door `car:N:W` that slides open on screen, between carriages `gap:N`, onto the roof `roof:N`, the passenger gone `inside`): steps `board` / `alight` — `guide/boarding.md`.

**Engine pass (H2-E011, 2026-10-24 — train conductor, trains):**
- **Train** `{ type: "train", id, kind: "diesel"|"express"|"sleeper"|"commuter"|"freight_loco", view?: "side"|"front", x, y (the RAIL
  TOP), s?, face?, cars?, moves, head, glare?, dim, lights, cab_lights, dead, deadCars?, deadFace?, seen?, doors, tail, run, beam?,
  beamLen?, rails?, glass?, color?, band?, roof?, doorColor?, panel?, stripe?, lower?, z? }` — sorted with the actors at the rail y
  (`z` overrides); plate occluders (`fg`) cut it like any figure, and the glare also lights those cut-outs. Size = the plate's ground
  line at the rail y (or `s`), rig units: a person = 100, a carriage ≈ 23 m = 1150 (diesel, commuter, freight) / 1200 (express,
  sleeper) long, 26 between cars, the body 205 tall above the rail (roof strip 213; a train ≈ 3.9 m), floor 52, doors 2 m (top
  166), wheels r 21. Static trains stay painted on the plates: use this object for trains that MOVE, light up, open doors or glare.
  - Kinds (defaults): `diesel` = "the three o'clock", old regional DMU, dark green, yellow cab panel, one central headlight + two
    markers, roof horns, roof exhaust while `run`, 3 cars · `express` = white intercity, dark window band, sloped nose, 5 cars ·
    `sleeper` = dark-blue locomotive (1000 long) + dark-blue carriages with small cabin windows and a gold line, 6 cars (loco + 5) ·
    `commuter` = white with blue doors, 4 cars · `freight_loco` = orange over grey, cabs both ends, 3-axle bogies, exhaust, 1 unit
    (no passenger doors). Multiple units (diesel, express, commuter) have a cab at both ends; the sleeper's last carriage is plain.
  - **Side view** (default): `x` = the FRONT end (the nose), the cars trail behind it; `face: 1` = front to the right. `moves: [{ at,
    dur, to: [x, y], ease? }]` slide it (default ease inOut; "out" = crawls in and stops at the buffers, "in" = pulls away);
    reversing = moving against `face`. Two sliding doors per carriage side, windows in a row, bogies on y = 0.
  - **Front view** `view: "front"`: the cab face head-on (≈ 152 wide, 214 tall: windscreen, yellow panel on diesel / commuter /
    sleeper loco, headlight(s), markers, coupler, roof horns); `x` = its centre. `moves` steps may carry `s` (the scale at the end
    of the step) so it grows as it comes at the camera. Markers show white with the headlight, red with `tail` (a train going away).
  - **Perspective** (tracks receding to a vanishing point): `track: [[x_near, y_near, s_near], [x_far, y_far, s_far], …]` = the rail
    centre line on the ground at two (or more, for a curve) depths with the figure scale there (measure s like a ground line:
    a person standing between the rails there = s × 100 px); `pos` = where the FRONT is along the track (0 = the first point …
    1 = the last; < 0 / > 1 extrapolate), moved by `moves: [{ at, dur, to: <pos number>, ease? }]`; `face: 1` = heading toward the
    near end (arriving: the cab face toward the camera, cars trail away behind it), `-1` = heading away (the near end shows the
    rear face: tail lamps; a headlight then only glows faintly far off). Drawn as the cab face at the near end + the side facing the
    camera receding along the line (picked automatically; `side: "left"|"right"` forces the screen side), roof shown only when the
    camera is above it. Carriage lengths are real distances along the line: if the train looks too long / short for the plate, give
    `trackLen` (metres from the first to the last track point — the clean fix) or `focal` (default 1700). Sorted at the near
    end's rail y. lights / dead / doors / tail / run / head all work as in side view. Check the plate's buffers / platform edges
    are `fg` occluders (z = their front base) so the train stops BEHIND them. Close up (s ≈ 3) tiny steps may show on long
    horizontal lines (the side is mapped in slices); `slices` (default 40) raises the pool.
  - `head: [[t0, t1]]` (or `true`) — the headlight BLAZING: hot lamp + a huge soft glare over the plate (side ≈ 950 units radius,
    front / perspective ≈ 1500) under the figures (they read as dark silhouettes against it), a beam cone + lit ground ahead along the
    track (side view; `beam: false` / `beamLen` 2600), and a small bloom over everything at the lamp. `glare: 0..1.5` (default 1)
    scales it (0.6 for a near train that should not white out the frame). Pair it with crowd `look` (heads turn to it) + `freeze`.
    `dim: [[t0, t1]]` = headlights on normally (lamp lit, faint glow, no glare) — the express before "full beam".
  - `lights: [[t0, t1]]` — every carriage window lit warm inside (+ a warm spill under the train in side view); otherwise windows are
    dark glass. `cab_lights` = the cab glass lit. `tail: [[t0, t1]]` red tail lamps at the back end. `run: [[t0, t1]]` = engine
    running: vibration + roof exhaust (diesel, freight). `horn` is sound only (put it in `sfx`).
  - `dead: true | [[t0, t1]]` — the windows PACKED with the dead (W01 grey-green heads shoulder to shoulder, two rows, blank white
    eyes, some dark coat shoulders; seeded per train `id` / `seed`). Visibility follows the light: full over lit windows; with the
    windows dark only a faint hint (0.16), rising to ≈ 0.55 while `head` blazes (the glow off the tunnel walls); `seen: 0..1` sets it.
    `deadCars: [n, …]` (1-based, −1 = last) limits them to some carriages; `deadFace: 1` (default, facing the front / the light),
    `-1` (the rear), `0` (the camera).
  - `doors: [{ car, door?, open: [[t, 0..1], …] }]` — `car` 1-based (1 = the front car, −1 = the last, `"all"`), `door` 0 = the car's
    front door, 1 = its rear door (default both): the two leaves slide apart onto the body, the opening is dark (lit warm with
    `lights`) and, with `dead`, packed with the dead standing in it (front row of three stick zombies facing the light, rows of heads
    over a packed mass behind) — "the last carriage's door slides open". Only the near side of the train is drawn.
  - `rails: true` (side view only) draws two rails + sleepers across the stage at the rail y — for plates without painted track.
  - **Riders**: actors with `ride: <train id>` + `seat` (they ignore their own x/y, skip the walk check): side view `cab` (standing at
    the controls behind the front cab window, seen through the glass; drawn behind the body), `rear_cab` (the back cab: a train
    backing out), `door` (standing in the first open door of `doors`, else car 1's front door; drawn in front of the body); front
    view `cab` / `cab2` (behind the windscreen, left / right, pose `stand_front`); perspective `cab` / `cab2` (behind the near end's
    windscreen) and `door`. `rideOn: [[t0, t1]]` limits it.
- **Flood** `{ type: "flood", color? ("#fffdf2"), alpha? (0.85), at, dur? (fade in, 0.4), off? (fade out from), out? (0.6), keys?:
  [[t, alpha], …] (instead of at/dur/off), from?: [x, y] (radial: brightest there, `edge` × alpha at the frame edges, default 0.45;
  `r` 1500), front?: true }` — a full-frame wash: "the concourse turns white". Default it lies over the plate (and the plate's
  occluder pieces) but UNDER the figures, so the dead stay crisp dark silhouettes in the white; `front: true` washes everything (a
  flash-blind). For "you flick the headlights to full beam": the express `dim` → `head` at the beat + a `flood` from the lamps
  (`from` = the headlights' stage point, alpha 0.6–0.75, dur 0.4–0.6) + crowd `freeze` / `look` on the same beat. Do not use `fx.flash`
  (it only flashes and fades) or a giant `glow` (no fade in/out) for this.
- **Worked numbers** (test plates): `trainshed_night` arriving on the free track left of the painted train: `track: [[345, 645, 0.59],
  [1560, 555, 0.083]]`, `pos` 3.2 → 0 (ease out) with `head`; backing away dark: `pos` 0 → 2.2 (ease in), no `head`, `run`.
  `platform20_dark` into the near-left buffers: `track: [[600, 905, 3.0], [1250, 616, 0.45]]`, `pos` 6 → 0.02 — at s 3 the cab face
  is ~630 px tall and its glare whites the frame (lower `glare` if the line is not about the glare). These track values are
  eyeballed, not measured: measure each plate's track points into the shot (or plates_meta) with `plate_zoom.py`.

**Engine pass (H2-E016 v04, 2026-11-02 — lawyer, the railway in Act 2):** test shots + contact sheets
`episodes/H2-E016_lawyer_zombie/h2/_demo/rail_demo.json` / `rail_contact_1..4.jpg` (E011 plates `country_station_dusk`, side rail y 905
s 1.78, and `viaduct_dusk`, `track: [[0, 741, 1.06], [1800, 346, 0.11]]`).
- **Train `kind: "shunter"`** — a green class-08-style diesel shunting engine, 515 units (≈ 9 m) over the buffers: long bonnet in front
  (top 152; louvred side doors, exhaust stack, headlamp), tall cab at the rear (roof 224, side window, door, grab rails), six 1.15 m
  spoked wheels with a coupling rod that goes round with them, yellow/black chevron buffer beams (`chevrons: false` = plain red), no
  text. `color` (#2f6b3a), `roof`, `plough: true` = a big grey steel snowplough on the front (side: a curved mouldboard from the rail
  head to the footplate, reaching 46 ahead of the buffers; head-on: a V wedge ±88 wide, wider than the engine), `cabDoor: true |
  [[t, 0..1]]` = the cab side door swings open. Side, `view: "front"` (cab windows over the bonnet, grille, one headlamp, markers,
  plough) and perspective `track` (the bonnet face at the front + the cab front drawn 330 back; leaving = the cab's rear end with
  tail lamps) all work, with `moves`, `head` / `dim` (glare from the bonnet lamp), `run` (vibration + exhaust from the stack),
  `tail`, `rails`. Riders `ride: <id>` + `seat`: side `"cab"` (behind the cab side window, back layer interior), `"door"` (standing in
  the cab doorway, drawn IN FRONT — open `cabDoor` first; pose **`lean_cab`** = hanging out of the doorway looking ahead, the rear hand
  on the grab rail); front view + perspective `"cab"` / `"cab2"` (behind the cab front windows, over the bonnet; leaving = seen from
  behind through the rear windows). `{ "type": "train", "id": "sh", "kind": "shunter", "plough": true, "x": 1300, "y": 905,
  "s": 1.5, "face": 1, "run": true, "dim": true, "cabDoor": [[0.4, 0], [1.1, 1]], "moves": [{ "at": 0, "dur": 4, "to": [1700, 905] }] }`
  + `{ "who": "kett", "ride": "sh", "seat": "cab" }`, `{ "who": "you", "ride": "sh", "seat": "door", "do": [{ "t": 1.2, "pose": "lean_cab" }] }`.
- **Train `kind: "stone_wagons"`** — a rake of open four-wheeled mineral wagons, no locomotive: 370 units (6.5 m) each over the
  buffers (body 330, sides 142 high, the heap of pale crushed stone to ≈ 180), ribbed steel sides in mixed grey / rust colours
  (seeded by `id` / `seed`; `color` = all one colour) with a middle door, rust streaks, W-irons + springs, spoked wheels that turn,
  three-link couplings, and a red **brake wheel** on a post at the back end of each wagon. `cars` 30 (1–40). `brakes: [[t, n], …]` =
  how many brake wheels are wound OFF by t (linear between keys; `brakeFrom: "front"` default = wagon 1 is the front, `"rear"`): each
  wheel spins three turns in the 0.6 s before its wagon counts as off and its brake blocks pull off the wheels. A runaway = `moves`
  with ease `"in"` (side `to: [x, y]`, track `to: <pos>`). `derail: { at, dur? (2.4), n? (5) }` = the front n wagons pitch (the
  front one nose-down), drop off the rail, squash as they tip, slide apart; stone flies out and pours into mounds on the ground; a
  soft dust cloud rolls up over them (end the rake's moves at `at` + ~0.7 s, ease `"out"`, so the rest stops behind). Side, front
  view (one wagon end) and perspective track (wagon end face, stone tops seen from above) work. `{ "type": "train", "id": "wg",
  "kind": "stone_wagons", "cars": 30, "x": 1900, "y": 905, "face": 1, "brakes": [[0.3, 0], [3.6, 4]], "moves": [{ "at": 3.6,
  "dur": 3, "to": [2400, 905], "ease": "in" }] }`; Wellgate crash: `{ …, "cars": 12, "moves": [{ "at": 0, "dur": 2.6, "to":
  [1500, 905], "ease": "in" }, { "at": 2.6, "dur": 0.7, "to": [1600, 905], "ease": "out" }], "derail": { "at": 2.6, "n": 5 } }`.
- **`{ type: "trolley" }`** — the platelayers' hand-pumped rail trolley (stage object, sorted with the actors): a 2.6 m wooden deck on
  four small rail wheels, an A-frame with a see-saw pump handle (ends ±48, pivot 94 above the rail), a gear + connecting rod under the
  deck. `x, y` (the rail top under its middle), `s`, `face` (1 = front to the right), `moves` (as a train: `[{ at, dur, to: [x, y],
  ease }]`; the wheels turn), `pump: true | [[t0, t1]]` (the handle see-saws, `rate` strokes/s 1.1, `amp` deg 20), `jam: t` (it
  stops dead there whatever the moves say: the deck pitches forward and bounces, the riders lurch, a puff of dust at the front
  wheel), `color` (deck wood), `rails: true`, `z`. Riders `ride: <id>` + `seat: "rear"` (at the back end, facing forward) / `"front"`
  (at the front end, facing back): both hands on their end of the handle, bending into each down-stroke in sync with it; a `do`
  pose step overrides. `{ "type": "trolley", "id": "tr", "x": 500, "y": 905, "s": 1.78, "pump": [[0, 9]], "jam": 3.2, "moves":
  [{ "at": 0, "dur": 4, "to": [1500, 905], "ease": "none" }] }` + `{ "who": "you", "ride": "tr", "seat": "rear" }`, `{ "who":
  "kett", "ride": "tr", "seat": "front" }`.
- **Props (rig.js, checked held by a figure):** `sledgehammer` (≈ 0.9 m, grip at the butt, hanging its head rests on the ground),
  `mace` (≈ 1.2 m silver-gilt civic mace, the fist a quarter up the staff), `cleaver`, `brake_lever` (Exhibit Twelve, ≈ 0.8 m, knob
  behind the fist, forked eye + manila tag; `tag: false`), `legal_pad` (screen-up, ≈ 22 × 31 cm). All but the pad follow the forearm.

_From: Engine pass (H2-E011, 2026-10-24 — train conductor, Ardmoor Central; rig items)_

- **Props along the forearm**: `points_crank` (Hana's ≈ 0.9 m steel crank: the L-shaped crank handle behind the fist, square socket
  at the far end — swung like the pry bar: `swing_wind` → `swing_through` / `swing_low`), `ladle` (Bruno's long steel ladle, bowl at
  the far end: hangs bowl-down by the leg, swung like a club). `spray_can` redrawn (same size): aerosol body, domed shoulder, white
  actuator; `color` (Mo: `#2f5fd0`), `spray: true` = a moving mist cone from the nozzle — hold it `upright: true` with an arm out
  (`point`): `prop: { type: "spray_can", color: "#2f5fd0", upright: true, spray: true }`; the painted words = a `word` object.
- **Crank on the shoulder**: pose `carry_shoulder` + `prop: { type: "points_crank", upright: true, rot: 130 }` (the bar rests on
  the near shoulder, the crank handle in front of the fist; also works for `pry_bar`). Walking with it: `go` + step
  `hands: [null, [6.4, -66.6]]` + the same prop.
- **Cycle `crank`** (`cycle: { name: "crank", rate: 0.8, x?, y?, r?, sx?, stand? }`): both hands turning the points crank in circles
  over the point machine ahead — crouched by default, `stand: true` = bent over standing; `x, y` = the crank axis in figure units
  (default 21, −33, knee-to-hip height), `r` handle radius (5), `sx` = how far ahead of the axis the socket sits on the ground (9).
  Give the actor `prop: { type: "points_crank" }`: while the cycle runs the crank is drawn from the grip in the hands down into a
  small socket box on the ground ahead (the plate's point machine sits there); outside the cycle it is the normal held bar.
- **Trolley** (free floor prop): `{ type: "prop", prop: "trolley", x, y (wheels on the floor), scale: figure size / 100, flip?,
  color? (frame), grip? (handle colour) }` — side view, wire basket, handle at the back (left; `flip: true` = handle right). Pose
  `push_trolley` puts both hands on the handle when the trolley's x = pusher x + face × 50 × s (s = the pusher's figure size / 100,
  same y). Moving: the actor `go` (walk) with step `hands: [[21.6, -57.4], [22.4, -57]]`, and the prop `go: { to, at, dur, ease:
  "none" }` with the same times and distance.

- **W01 crowd mixes**: `station` (Ardmoor Central and the line: commuters in suits / coats with `shoulder_bag`s, an office woman,
  travellers with rucksacks, sports kit = polo + `shorts`, station staff in navy jumpers, porters in navy `conductor_cap`s, drivers
  in dark uniform with a headset round the neck, + plain dead; ids `zt_*`), `beach` (the sunburnt coast dead from Day 17: shorts,
  tees, beach towels round the neck, a sundress, a bucket hat, + `zr_swimmer` / `zr_sunhat`; `zb_*`), `country` (fields and Kelby:
  overalls, flat caps, wax / quilted jackets, wellies; `zy_*`). See W01 `note_station`.
- Rig hooks (engine): a prop drawing may set `g.__tick(t)` (animated on the figure clock: flare, spray mist) and `g.__place(J)`
  (draws itself in the figure frame: the turning crank); poses may carry `crank: { T, S, G }` into the joints.

_From: Engine pass (H2-E014, 2026-10-25 — surgeon, hospital: stage objects)_

**Perspective trains = projected, not sliced (owner review 2026-10-26, H2-E011):** a `train` with `track` is drawn by projecting
every shape of its side drawing point by point through the track's true perspective (near-plane clipped), as plain paths: no
seams, no saw teeth, exact on curved track. The projected nodes exist only while their shot is on screen (freed when it leaves:
render workers stay ≈ 1.5–4 GB). The old clipped-slice renderer is kept behind `slicesMode: true` for comparison only;
`slices`, `sliceStep`, `seamPass` no longer matter. Check a train shot with 3–4 frames 1/30 s apart (smooth motion, no flips).

## Diesel track trolley (H2-E034 engine pass B2, 2026-11-12)

`trolley` + `kind: "diesel"` = the small yellow diesel track trolley (the old hand-pumped `trolley` is unchanged without `kind`). Side view.
```json
{ "type": "trolley", "kind": "diesel", "id": "tr", "x": 700, "y": 900, "face": 1, "start": 0.5, "fuel": 0.56,
  "moves": [ { "at": 2.8, "dur": 3.2, "to": [1150, 900], "ease": "in" } ] }
```
- `x, y` = the RAIL TOP under its middle (the near rail's head on the plate); `s` from the plate ground (or give it); ≈ 4 m long (224
  units), deck 0.7 m up. `face` 1 = front to the right. `cab: "front"` (default — as painted on the E034 depot plates and the POV plate
  `depot_line_night`: dark engine block + big round headlamp at the front end, the yellow console with the round gauge and the throttle
  lever, the driver's box seat with a brown back, the long flat bed behind) | `"back"` (the flat bed in front with a low side rail, the
  driver STANDING at the console behind it, the engine at the back, a small lamp on the bed's front end — the Day 55 staging "You on the
  flat bed FRONT, Lisa at the controls behind you").
- `moves` as a train (`[{ at, dur, to: [x, y], ease }]`; moving against `face` = reversing — the wheels turn backward, the throttle
  lever goes back by itself). `start: t` = cranks: a cough + a black puff at t, it dies, catches at t + 1.1 with a big black puff
  ("starts on the second try, loud as a truck") and runs from there (shake, grey exhaust puffs from the stack, the stack flap
  chattering); `run: [[t0, t1]] | true` = already running; `stop: t` = engine off (a last puff). `lights` (default = while running;
  `true` / `false` / `[[t0, t1]]`): the headlamp + a long soft beam ahead (`beam`: px, 700; `false` = lamp only) + the red tail lamp.
  `fuel: 0..1 | [[t, v]]` = the needle of the round gauge on the console (red zone at empty); `throttle: [[t, −1..1]]` = the lever
  (default follows the travel). `color` (#c9a83a mustard), `engine` (grey), `z`.
- **The gauge insert** ("a little over half", "she watches the needle"): `{ "type": "fuel_gauge", "screen": true, "x": 960, "y": 540,
  "r": 300, "level": [[0, 0.58], [2.5, 0.52]], "run": [[0, 3]] }` (tanks-rail.md) — the same dark dial with the red zone.
- **Riders** (`ride: "tr"`): `seat: "driver"` (cab front: sitting on the box seat; cab back: standing at the console — one hand on the
  throttle knob, it follows the lever), `"bed"` (standing on the flat bed, knees soft against the sway: free to fight — `strike` /
  `do` poses work as on the ground), `"bed2"` (crouched mid-bed), `"bed_back"` (at the bed's far end facing back: reversing, watching
  the rear). `grip: { obj: "tr" }` = a hand on the throttle knob ("Lisa puts her hand over the throttle").
- **Riders act like anyone on the ground** (fix 2026-11-12): any `do` pose step (lying `lie_back` / `sleep_curl` / `rest_*` / `quail`, `sit_floor`, `kneel_tend`, a shiver `tremble`) and a step `face: -1` (turn round toward the back end; `face: 1` = forward again) work on the seat; a lying pose on a bed seat is laid along the flat bed (head toward the end it faces away from), never off the end. Blows, throws and grips read the rider's seat position: `{ t, throw: { style: "hip", to: { actor: "z1", pt: "head" } } }` from the bed at a dead one on the track works (demo `B2_tr_throw`; before, validate crashed in `samp`); poses + turning: `B2_tr_poses`.
- **The dead grabbing on** (Day 55 "they climb on faster than a blade can meet them", "the last one grabs the rail by Lisa"): a dead
  actor that stands on the track (its own `x, y`, NO front/back `pose` of its own) + `ride: "tr"`, `rideOn: [[t_grab, 99]]` and an object
  seat `{ pos: "front" | "back" | "side", dx? (units from the middle), at: t_grab, from: [x, y] (= its own x, y: it lunges from there
  over 0.35 s — time `t_grab` to when the trolley's end reaches it), climb?: [t0, t1] (pulls itself up onto the deck: ends crouched on
  it), off?: t (lets go / killed: drops off the side of the track — near side, or `side: "far"` behind — and is LEFT BEHIND lying as the
  trolley runs on), side?: "near" | "far" }`. While on, it hangs leaning into the end / side rail, hands on the deck edge, feet dragging
  on the sleepers (more drag the faster the trolley). The kill = the hero's `strike` at t (the victim's `down` comes with it) and the same
  t as `off`. Example `h2/_demo/B2_trolley.json` → `B2_tr_fight`: four dead met by a trolley running at ~180 px/s, one grabbing the side.
- Shots: the trolley really travels across the plate (a 6 s shot ≈ 1100 px at 180 px/s) with the camera drifting along (`cam.from` →
  `to`); reach-check cannot see riders (it warns "gap" on blows from the bed — look at the preview instead). A run through a long
  tunnel: cut between plates, or the painted POV plate `depot_line_night` (+ `cabin_pov`-like speed: `airflow` / `rush` streaks).
- SFX: `diesel-crank-cough` ("a small diesel engine cranks, coughs and dies"), `diesel-start-roar` ("it catches on the second try and
  roars, loud as a truck in a tunnel"), `diesel-idle-loop` (bed with `dur`), `rail-clatter-run`.
Demo + sheets: `h2/_demo/B2_trolley.json` → `h2/preview/B2_tr/snaps/contact-sheet-*.jpg` (start + rolling, the fight on the bed,
the gauge insert, reversing with a hand on the throttle).

## Coaster train + dark-ride cars (H2-E037 engine pass B, 2026-11-18)

Code: `channel/h2/stage.js` block "H2-E037 engine pass B" (+ hooks: crowdKills `W.train` → `OBJ.__trainKills`; E033's `segsO` skips
moves whose `to` is a number, so crowd `follow` works on track objects). Demo shots B_coaster_launch, B_coaster_side, B_starfall in
`episodes/H2-E037_electrician_zombie/h2/_demo/e037_B_demo.json` (generator `e037_B_gen.mjs` — copy its `metres()` helper).

**`coaster_train`** `{ type: "coaster_train", id, kind? ("coaster" | "ride_car"), track: [[x, y, s, m?], …], horizon? (y of the
plate's horizon, 540), focal? (1700), cars? (coaster 6, ride_car 5), car? (m, 2.6 / 1.5), gap? (m, 0.35 coupled / 2.4 apart), pos? (m,
nose start), moves?: [{ at, dur, to: m, ease? }], color?, dummies?, launch?: [t…], smear?, dust?, dustM?: [m0, m1], width? (m, 3.5),
music?, lamp?, jam?, fade?: [m0, m1], clip?: [x0, y0, x1, y1], rails?: true, z?, layer? }`
- `track` = the RAIL centre line on the screen in the direction the train runs forward (the nose leads toward higher points); `s` =
  the figure scale there (a 1.8 m person standing on the rail = s × 100 px). Measure s from the plate's ground lines — on a floor seen
  in depth s grows linearly with y: s = (y − horizon) / k; give the same `horizon` to the object. A climb / a top hat painted at the
  far end takes ONE s (its depth) for all its points. `m` (metres, optional) overrides the distance worked out from the perspective
  (screen + s + focal). The track is smoothed through the points. Each car is a real 3D box on it (seen from the side, head-on, going
  away, climbing straight up, over the top — all from the track's shape); its lateral is carried along the track (a floor curve turns
  it, a climb keeps it).
- Motion: `pos` (m) + `moves` `to` = metres along the track (ease `"launch"` = a hard launch then flat out; `"out"` = climbing / coasting
  to a stop; `"in"` = rolling back gathering speed; `"inOut"`, `"none"`). Moving back = rolling backward, rear first. A pass that
  climbs the tower and rolls back: launch to the tower foot, `out` up to near the top, `in` back down (B_coaster_launch: 0 → foot (6 s
  launch) → top − 4 (2.6 s out) → foot × 0.55 (4.4 s in)). "Coasts to a stop when the station lights die" = a last move with ease
  `"out"` + `plate_fade` to the dark twin.
- Looks: coaster = six red open cars (the front one with a wedge nose), pale water-dummy shapes in the seats (no faces; `dummies:
  false` = empty), lap bars, a darker lower band, wheels on the visible side. `launch: [t]` = a blue-white streak along the fins under
  the train + a dust kick; above 8 m/s speed lines stream off the cars and a ghost trails them (`smear: false` = off); dust kicked off
  the floor behind it when fast (`dustM` = only on that stretch, e.g. the canyon floor, not the tower). `clip` = the train only inside
  that rectangle (the booth's panel / window frame in front: B_coaster_launch clips at the panel top y 790). `rails: true` draws two
  rails + sleepers along the track (a plate without painted track; B_coaster_side).
- Sorted with the figures: every car at its own rail y (the dead between cars in depth sort right).
- **The crowd kill** — on each crowd in the canyon: `kill: { train: "<coaster id>", frac? (1), falls?: { thrown, flat, aside }, jitter? }`
  (one wave of the kill list). Every member inside the corridor (the track ± `width`/2 — set `width` to the canyon floor) is hit the
  moment the LEADING end of the train reaches it (forward: the nose; rolling back: the last car): `thrown` ahead and up against the
  nearer wall, `flat` folded under the cars (hidden while they pass over, lying flat on the track after), `aside` spun into the wall —
  fast = mostly thrown / flattened, slow = knocked aside; a dry puff on the body, a dust puff where it lands, lying still, eyes closed. One
  hit per member (the first pass); bodies end piled along the walls. Members on the rim paths (outside the corridor) are untouched: give
  the rim / dropping crowds no `train` wave. Pair: `tremor { pass: { train, m: <tower foot> }, cam: 5 }` for the tower ringing, SFX
  `coaster-launch-whoosh` (launch), `truck-runover-thump` at the first contacts, `coaster-roar-pass` on the climb.
- Planner numbers: hundreds of dead = several crowds in depth bands (narrower far away: the canyon floor's width at each band; 15–25 each,
  B_coaster_launch has 74 in 4 bands); later shots of the same canyon = crowd `flat` / `rest` lies (E036 recipe) along the walls.
- Points (`point`): `"nose"` / `"tail"`; `OBJ.coaster_train.pos` = the last car (crowd `follow`).

**`kind: "ride_car"`** — the Starfall dark-ride cars: small open cars (1.5 m, dark blue / purple `color`) one after another `gap` m apart
on a floor track, each with a little speaker box on its back: `music: [[t0, t1]]` = notes + sound rings from every car, `lamp: [[t0,
t1]]` a small front lamp; `jam: { at, car? (0 = the lead), spark? }` = the circuit's breaker trips: every car stops where it is, that car
jolts and throws a breaker spark, the music and lamps die; `fade: [m0, m1]` = the cars fade into the dark between those metres (the dome
door: B_starfall fades over the last 6 m of the track). The herd follows the music in: crowd `phases: [{ at, behavior: "follow", obj:
"<id>", lag, gap, speed, trail: { lanes: 2 } }, { at: <jam + 0.8>, behavior: "idle", face: 1 }, { at, behavior: "move", go: { to: <out
into the square> } }]`.

Limits: one rigid box per car — on a very sharp bend (the top of the hat) neighbouring cars open a small gap; no track drawing except
`rails` (the plate paints it); the kill reads the crowd's own motion (members that walk into the corridor after the train passed are not
hit by that pass); `width` is one value for the whole track.

## H2-E016 Line Four — metro, the handcar on its side, the horn (engine pass B, 2026-11-20)

stage.js block "H2-E016 engine pass B" (shared with set-pieces.md "H2-E016 Meridian set pieces"). Opt-in. Demo shots in
`episodes/H2-E016_lawyer_zombie/h2/_demo/e016_B_demo.json` (`B_metro_ladder`, `B_metro_inside`, `B_metro_fall`, `B_handcar`,
`B_shunter`, `B_bus_follow`), sheets `h2/preview/e016B/snaps/`. Pass B2 (2026-11-21, the bridge mass kill): `fall.style: "pitch"` +
`fall.from`, `chock_out[].fly` — first used in E016 p08 sh_s8_044 / 047 / 049, sheet `h2/preview/p08_mfx/snaps/`.

- **Train `kind: "metro"`** (`metro`) — the silver Line Four car (`"metro"`): the commuter drawing (two sliding doors a side, a window row, a cab at both
  ends) in brushed silver with grey doors, 6 cars. Side, front and perspective `track` views, `doors`, `dead`, `lights`, `moves`, riders
  as any train. The stalled train at Civic Square / the six cars on Track Nine / the viaduct train = this.
- **`metro_fx`** `{ type: "metro_fx", id, train: "<train id>", … }` — the extras of a SIDE-view metro (in front / track views it draws
  nothing):
  - `chocks?: true | [i, …]` — yellow steel wheel chocks on the rail (i = wheel index from the front, 0-based; true = every wheel), placed
    where the wheels stand at t 0, `chockSide?` (1: on the wheel's front side — downhill when the front faces down the slope; −1 behind);
    `chock_out?: [{ i, at, dir? }]` — the track bar knocks it out (a clank star; it skids off, hops and lands upside down). The bar blow =
    pass A `bar_knock_wind` → `bar_knock` (or `tbar_ground`) by the chock (point `chock:i`).
    **`chock_out[].fly: true | { dist? (m, 1.0), drop? (m toward the lens, 0.35), height? (m, 0.55), dur? (s, 0.5), spin? (turns, 1.5) }`**
    (pass B2, 2026-11-21, opt-in — use it): after the clank the chock TUMBLES clear of the wheel on a short arc off the rail and lands
    upside down on the ballast in front of it (a small dust puff) — clearly gone from under the wheel. Without `fly` = the old skid.
  - `runners?: [{ at, from (car, 1-based), to (car), speed? (m/s, 4), n? (1), gap? (s, 0.45), kind?: "zombie" | "human", color? }]` —
    figures running INSIDE the train, seen only through the windows and the door glass: "he runs in at the back car and through all
    six" = a `human` runner 6 → 1; "the dead pour after him inside" = a zombie runner with `n` and `gap`.
  - `slap?: [{ car, win? | door? (0 | 1: the door glass), at: t | [t…], size? }]` → `glass_slap` hands on that pane (faces hammering the
    glass of a standing train as the doors close on them; close the doors with the train's own `doors` keys, one car after another).
  - `ladder?: { end?: "front" | "rear", color? }` — a steel ladder hooked over the roof at the cab end. Riders `ride: "<metro_fx id>"`,
    seat `"roof:u"` (lying flat on the roof, u 0 = the front … 1 = the rear; drawn in front of the body) or `"ladder:v"` (on the ladder,
    pose `climb_hold`). The dead clawing at the bottom rung: POSE **`reach_rung`** (set-pieces.md recipes) at the point `ladder_foot`.
  - `fall?: { edge: x (stage px where the deck ends), water: y (the river's surface), splash? (3) }` — the cars that roll past the edge
    droop nose-down (up to 10°), tip over at half their length one after another, drop nose first under gravity (turning toward
    vertical) into the river with a `plunge` splash each, and sink below the line; the train itself is clipped at the first car still on
    the deck. The dead inside stay inside (`dead: true` shows their heads at the windows). The silent roll down the slope = the train's
    `moves` with `ease: "in"` (no `run`, no `head`; no sound), through the tunnel mouth by the plate's occluder.
    **`fall.style: "pitch"`** (pass B2, 2026-11-21, opt-in — use it for every new fall; the default above stood the cars upright in the
    water): a deterministic rigid-body run per car (1/120 s steps). The front rides out over the corner with a slight sag (`sag`°, 2.5);
    once the car's middle passes the edge it PITCHES nose-down about the corner (gravity torque × `tip`, 3) while it keeps sliding on
    (pushed by the train, pulled by gravity × `slide`, 1.2); its rising tail lifts the coupled nose of the car behind (≤ 14°, a coupler bar
    drawn between them); the tail clears the corner and the car flies on with its spin, knifes into the river nose first at a steep angle
    (a sheet of spray thrown both ways + mist, drawn OVER the car, + a `plunge` crown of size `splash`; the spray rides the line where the
    body cuts the water, a churning foam band marks that line), the water brakes it, it turns toward `settle`° nose-down (55) and is
    below the surface within `sink` s (2.0) of the nose hitting (a smaller splash when the tail goes in). The next car follows right
    behind, one after another. Fields: `edge`, `water`, `splash?`, `style: "pitch"`, `deck?` (rail y at the edge; default the train's y),
    `sag?`, `tip?`, `slide?`, `settle?`, `sink?`, `spray?` (sheet size × 1), **`from?: n`** = n cars of this train already went over in an
    earlier shot: n virtual cars ahead of the train's first car (same length, the train's motion extrapolated back before t 0), so a later
    angle opens with the last of them still going in and the first car on screen coupled behind it — keep the train's `cars` = the cars
    still on the deck (H2-E016 sh_s8_049: `cars: 2, fall.from: 4`). Side view only; still no figure falls out.
  - Points: `ladder_foot`, `ladder_top`, `roof:u`, `wheel:i`, `chock:i`.
- **Hand trolley (the maintenance siding's handcar)**: `trolley` (no kind) takes **`kneel: true`** (every rider pumping on his knees) or
  per rider seat **`"rear_kneel"` / `"front_kneel"`** (POSE **`pump_kneel`** is the same body for a still shot), and
  **`derail: t | { at, slide? (22 units), lift?: [[t, units]] }`** — at `at` the travel and the pump freeze, the front wheel jumps the
  rail (nose up, a hop), it tips over TOWARD the camera and slams down on its side: the frame flattens away and its underside faces the
  lens (deck planks, the four wheels, the axles, the gear), dust at the slam; `lift` keys raise the lying trolley ("the mace jammed under
  the wheel and heaved: it lifts a hand's width" ≈ 6–8 units, with pass A's `lever_set` → `lever_heave` at point `wheel`). End the riders'
  `rideOn` at `at` and give them their own fall steps (`lie_back`, POSE **`trapped_foot`**: sitting, the near leg straight out under the
  wheel, propped back on one hand). Points `wheel` (the low front wheel, on the ground), `wheel_far`, `deck`. The mace snapping and dropping
  through a gap in the sleepers = pass A `mace { snap: t }` + a free prop `mace_head` with `go { to: <below the frame>, spin }`. The dead
  climbing the viaduct's service stairs and over the rail = actors `climb` cycle on the stair `grounds` + E034 `step_over` / `climb_sill`.
- **Otis's orange shunter**: train `kind: "shunter"` with `color: "#e07a1f"`, `plough: false`, `run`, `dim`, `cabDoor`; Otis rides
  `seat: "door"` in `lean_cab`. **`horn_blast`** `{ type: "horn_blast", train: "<train id>" + pt? ([lx, ly] train units from the nose;
  shunter default [-150, -170]) | obj: "<any object id>" + pt | follow: "<actor>" | x, y, blasts: [[t0, t1], …], dir? (the train's face),
  steam?: true, color?, size? }` — sound arcs fanning out from the horn while it blows + a jet of vapour, lingering after: "three long
  blasts" = three windows. Hauling three aboard = step **`haul_aboard: { target, obj: "<shunter id>", seat: "cab", dur }`** on Otis
  (set-pieces.md: the target climbs and boards the cab seat). Its cab at night with the radio = the painted `diesel_cab_night` plate +
  prop `radio`.
- **The city bus (Day 57)**: `vehicle { kind: "bus" }` (plain, no text) with `moves` out of the garage gate, `horn_blast { obj: "<bus id>",
  pt: [150, -110], blasts }`, and the herd turning after it = crowd phase `follow { obj: "<bus id>", trail: { lanes } }` (robots.md);
  fading into the distance = the bus's `moves` off frame + the crowd's `until`.


## H2-E044 pass B — metro `headsign` & cab `driver` (2026-12-06, opt-in)
Module `channel/h2/src/stage/99zw_e044b_6breach_train.js`.
- **`train` `headsign` & `driver`:**
  On `OBJ.train` (`kind: "metro"` / `"commuter"`, side view or `view: "front"`):
  - `"headsign": "NOT IN SERVICE"` — renders an amber LED destination matrix board on the front cab brow (`view: "front"`) and side cab frieze (automatically counter-scaled when `face: -1` so text always reads left-to-right, never mirrored).
  - `"driver": true | { "pose"?: "controls" | "slump", "claw"?: true }` — draws a belted dead driver figure inside the cab behind the windscreen / side cab window (`claw: true` raises a scratching hand against the glass as the empty code train slides past).
  `{ "type": "train", "id": "t1746", "kind": "metro", "cars": 3, "x": 1820, "y": 725, "s": 1.24, "face": -1, "lit": true, "headlights": true, "headsign": "NOT IN SERVICE", "driver": { "pose": "controls", "claw": true }, "moves": [{ "at": 0, "dur": 4.8, "to": [780, 725], "ease": "out" }] }`
