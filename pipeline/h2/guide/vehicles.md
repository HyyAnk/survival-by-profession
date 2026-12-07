# H2 guide module — vehicles

Road and airport vehicles: jet, minibus, forklift, airstairs, police car, school bus, tow truck, sinking, riders (seatDx/seatDy), air ambulance; mirror, glint, ladder; scooter (E030); reach truck (E031; buried heap of racking, pass 2B); car door + tyre colour (E031 pass 2B); combine + cattle trailer (E038 v08); **motion 24: 3-D vehicles** (combine, tractor, cattle trailer, car, saloon, police car, pickup, van, box truck, lorry — real volumes in any heading, heading from the path, `path` curves).
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).
**Getting on / off** any vehicle (car / van / truck / bus doors, a pickup bed, a roof, airstairs, a helicopter door or skid, an APC / tank hatch, a queue, a crash spill, dragged out, a jump onto / off a moving one): steps `board` / `alight` — `guide/boarding.md` (the old `get_in` / `get_out` still draw as before).

**Engine pass (H2-E009, 2026-10-22 — pilot, airport):**
- **Jet** `{ type: "vehicle", kind: "jet", id, x, y (wheels on the ground), s, face?, tail? (fin colour, default navy), shade: [[t,
  0..1]] (the sun shade on the cockpit SIDE window: 1 = pulled across / closed, 0 = open — the dark glass shows; "the shade slides
  open" = a key from 1 to 0 over ~1.5 s), slides: [[t0,t1]] (grey evacuation slides from both doors to the ground), door: [[t,
  0..1]] (front door open: a dark opening), run: [[t0,t1]] (engines turning: heat-haze puffs behind the engine, red beacons
  flashing top and bottom, a slight shake), lights, moves, tilt: [[t, deg]] (− = nose up: the take-off rotation, about the main
  wheels), gear: false (wheels up, in the sky) }` — a white short-haul twin, 1960 × 670 rig units (a person = 100: the jet ≈ 19
  people long). Never painted: always this object. In far views give it its `s` from plates_meta (`vehicles.jet`); a jet in the
  sky = `gear: false` + `moves` + a small `s`. Seat `cockpit` (tiny, behind the windscreen).
- **Minibus** `kind: "bus"` (the airline crew bus; the hotel shuttle = the same with `band: "#7a1f2a"`): white, side windows (riders
  show through), coloured side band (`band`), roof hatch (`hatch: [[t, 0..1]]` lid opens), `door: [[t, 0..1]]` front side door,
  `tilt: [[t, deg]]` + `pivot: [x, 0]` (rig units: [125, 0] = the front wheel, [-130, 0] = the rear wheel) — the bus rocking /
  starting to tip; riders tilt with it. 420 × 166 units. Seats: `driver`, `front`, `s1..s4` (seated), `a1`/`a2` (standing in the
  aisle), `hatch` (standing up through the roof hatch, chest above the roof), `roof`/`roof2` (standing ON the roof, drawn in front).
- **Forklift** `kind: "forklift"`: yellow, `lift: [[t, 0..1]]` forks up, `load: true | [[t0,t1]]` a pallet of shrink-wrapped water
  on the forks, `beacon: [[t0,t1]]` the amber light flashing (reversing — add the beeping sound), seat `driver`.
- **Airstairs truck** `kind: "stairs"` (a small cab with a long stair rising to the rear; top platform ≈ 2.7 m).
- **Any vehicle**: `hazard: [[t0,t1]]` flashes the indicator lamps orange front and back (the car alarm), `tilt` + `pivot`.

_From: Engine pass (H2-E012, 2026-10-24 — police officer, prison)_

- **Vehicles**: `kind: "police_car"` (the car body, white, plain blue side band, blue roof light bar — `beacon` flashes it) and
  `kind: "riot_van"` (the ambulance body, white with a blue band, blue roof beacons, rear doors at the LEFT end: `rear: [[t, 0..1]]`).

**Engine pass (H2-E013, 2026-10-24 — bus driver, school):**
- **School bus** `{ type: "vehicle", kind: "school_bus", id, x, y (wheels on the ground), s?, face?, color? (#f2b51c), moves, run, lights,
  hazard, tilt + pivot, door, door_glass, rear, hatch, mirrors, sag, rims, sparks, stacked }` — the yellow conventional ("Type C") bus in
  side view, 700 × 185 rig units (a person = 100: ≈ 12 m long, 3.2 m to the roof; roof line y −185, windows y −160…−104, floor −72),
  engine hood to the front, black bumpers + two black rub rails, nine side windows, the windscreen corner, the folding door just behind
  the hood, the rear emergency door at the back end, a roof hatch at x −40…6. Reads at s 0.15–0.4 (wide shots) and up to s ≈ 1.3.
  Plates_meta / planners: `vehicles: { school_bus: { x, y, s, face } }`, `kind: "school_bus"`.
  - `door: [[t, 0..1]]` the two glass leaves fold to the jambs (a dark stairwell); `door_glass: false` = the glass smashed out (jagged
    shards in empty frames, see-through). `rear: [[t, 0..1]]` the rear door swings out (a dark doorway). `hatch: [[t, 0..1]]` lid lifts.
  - `mirrors: false` = **"the mirrors are gone"** (unbolted, not smashed): the crossview discs ahead of the hood and the side mirrors by
    the windscreen are left as bare black stalks with bracket plates. Default (true) shows them.
  - **"Tyres let down"**: `sag: [[t, 0], [t + 3, 1]]` — the body sinks 10 units, the tyres flatten and bulge (riders and roof riders
    sink with it). **Shredded to the rims**: `rims: true | [[t0, t1]]` (steel rims on the ground with rags of rubber, body −11),
    `sparks: true` = sparks at the rims while `moves` runs. `stacked: true` = the two back windows packed with sacks to the roof.
    `lights` = headlights + the cabin windows glowing warm.
  - Seats (`ride: <bus id>`, `seat`): `driver` (at the wheel, seen through the windscreen corner), `front`, `s1`…`s8` (seated along the
    windows front → back; heads and shoulders in the glass), `a1`…`a3` (standing in the aisle), `rear` (standing in the rear doorway,
    drawn in front — open `rear`), `step` (on the door steps, drawn in front — open `door`), `hatch` (standing up through the hatch,
    chest above the roof), `hatch_kneel` (**Priya spotting**: kneeling inside, half out of the open hatch, forearms on the roof — pose
    `hatch_lean`), `roof` / `roof2` (standing on the roof, in front), `roof_kneel` (**Day 0 "kneeling on the roof of your own bus"**:
    pose `kneel` by the hatch). Default poses: seated seats `sit_chair`, kneel seats as named, the rest `stand`; a pose step overrides.
    `validate.mjs` now warns on an unknown vehicle kind or seat.
- **Tow truck** `{ type: "vehicle", kind: "tow_truck", id, x, y, s?, face?, color? (cab, #8e2a22), crane: [[t, 0..1]], beacon, run, lights,
  moves, tilt, sink }` — Dutch's wrecker, 490 × 172 units (≈ 8.5 m): red cab + lockers, a steel boom on a turret behind the cab, cable and
  hook, exhaust stack. **"Crane raised"** = `crane: [[0, 1]]` (0 = boom stowed low back along the bed, 1 = raised high: tip ≈ 345 units up,
  hook on a longer cable; animate it with keys). `beacon` flashes the two amber roof lights. Seats `driver`, `cab_roof` (standing on the cab
  roof, drawn in front: "he climbs onto his cab roof, shouting"). A crane jammed under the Coal Lane arch = the raised truck behind an `fg`
  occluder of the arch (z = the arch's front base) + `fx.shake`.
- **Sinking in soft ground** — any vehicle: `sink: [[t, 0..1]]` slides it down under a cut at its ground line by up to its wheel radius
  ("sinks to its axles"; `M.sinkDepth` overrides); riders sink with it.
- **Mirror on a post** `{ type: "mirror", x, y (the post foot), h? (mount height in figure units, 120; ≈ 90 = face height), post?: "lamp" |
  "barrier" | "pillar" | "none" (the plate paints the post), s?, face? (1 = bracket and mirror face to the right), turn? (0 face-on … 0.6,
  default 0.3), swing?: [[t, deg]], shake?: [[t0, t1]] (rattling under blows), flash?: [[t0, t1]] (a sun-glint star on its face), tape?: true
  (blue tape on the bracket: "your" mirror), reflect?: true (a faint blurred dead head in the convex face), z? }` — sorted with the actors at
  its foot y; a bright silver disc with a dark rim (r 13 units ≈ 0.45 m) that reads small. **"A dead man beating at a mirror"** = one of the
  dead as an actor with `face` toward it and `do: [{ t: 0, cycle: { name: "bang", rate: 1.6 } }]` (new cycle `bang` = the crowd's bang
  as a cycle; a static `pose: "z_bang"` also works), feet ≈ 55 × s px from the post on the mirror's face side, `h` ≈ 90 so the disc is at
  his head, mirror `shake` + `reflect`; a line of them on the canal road = one mirror object per lamp post + a crowd / actors with
  `behavior: "bang"` facing each. Mirrors jammed in the mud = free `prop` objects `bus_mirror` (see below).
- **Glint** `{ type: "glint", x, y, at, dur?, size? (px, 40), to?: [x, y], blinks?: n, color? }` (drawn in front): a single sun flash (star +
  halo), `to` = the flash streaking across the city to that point ("a flash goes skimming across the city"), `blinks: 2` = a far answer
  blinking twice in `dur` (the clock tower). Pair a glint with a held `bus_mirror_small` raised out of the hatch.
- **Ladder** `{ type: "ladder", from: [x, y], to: [x, y], s?, w? (rail spacing, 16 units), color?, go?: { at, dur, from?, to?, ease? }, layer?:
  "actors" + z? }` — an aluminium ladder between two stage points (bridging the sports-block roof to the bus roof; leaning on a wall); `go`
  moves its ends (lowering it onto the bus). Default behind every actor. Also a free `prop` `ladder` (foot at the origin, `len` units, `rot`).

**Engine pass (H2-E014, 2026-10-25 — surgeon, hospital: stage objects):**
- **Riders, any vehicle**: `seatDx` / `seatDy` (rig units) on the actor shift it along the cabin from its seat — put two riders
  within arm's reach for a `grip` (H2-E014 s1_003: the patient sits up on the stretcher, `pose: "sit_floor"`, and grips the
  paramedic's hand; she leans back with `pull` + `tip: -9`). Frame such an action CLOSE (cam z ≈ 3–4) so the hands read.
- **Air ambulance** `{ type: "vehicle", kind: "air_ambulance", id, x, y (the SKIDS on the pad surface), s?, face? (1 = nose right), color?
  (#c8322a), run, rotor, door, rock, beacon | light, lights, wash, pad, stretcher, moves, tilt + pivot }` — the hospital's medical
  helicopter in side view (AW169 class), plain red with a white lower band, dark windows, no text. Rig units (a person = 100): 820 long
  nose → fin (≈ 14.6 m), cabin roof y −174 (≈ 1.75 figures), rotor hub y −234 (≈ 2.35 figures), main rotor Ø 672 (≈ 12 m), cabin floor
  y −46, door opening x −50…96 × y −150…−44 (open: −20…96). Reads at s 0.6–1.5 (s 1.3 = a 1060 px helicopter next to a 130 px figure).
  - `run: [[t0, t1]]` rotor spins up over 2.5 s (blades fade into a blurred disc + the tail-rotor disc), winds down over 6 s after t1;
    no `run` = always at speed (flying); `rotor: false` = parked, blades stopped and drooping.
  - `door: 0..1 | [[t, 0..1]]` the sliding cabin door runs back along its rail (1 = open, the dark cabin with its far window and a seat
    shows). `stretcher: true` = a stretcher in the cabin (white mattress, orange straps), seen through the open door.
  - `rock: amount | [[t, amount]]` the whole body rocks on its skids in irregular jerks (pivots on the skid end that stays down; riders
    rock with it) — something heavy thrashing inside: irregular thumps, each a short damped sway (rev 2, owner 2026-10-25: the
    old constant shake looked fake); 1 ≈ ±0.8° at a thump, 0.3 = a restless twitch; keep it ≤ 1.1.
  - `beacon` / `light`: `true | [[t0, t1]]` red anti-collision beacons (roof, belly, fin tip) flash; default = while the rotor turns.
    `lights` = the landing light under the nose.
  - `wash: true` downwash on the pad (rippling rings + spray streaks outward), scaled by rotor speed and height; the shadow stays on the
    ground. `pad: y` = the ground under it while it flies (default the lowest y of its `moves`). Landing: start high (`x, y` in the sky),
    `moves: [{ at, dur, to: [x, padY], ease: "out" }]` + `wash`, then `run` ending a few seconds after touchdown.
  - Seats (`ride: "<id>"`, `seat`): `pilot` / `copilot` (sitting behind the cockpit glass), `door` / `door2` (standing in the cabin,
    seen through the open door), `stretcher` (lying on the cabin stretcher, pose lie_back, head to the tail), `sill` (sitting on the
    door sill, legs out over the skid; drawn in front). The cabin interior is a back layer (z − 2) behind the riders — any vehicle kind
    can now return `V.back` for that.

**Engine pass (H2-E027 v03 rally, 2026-11-06)** — `channel/h2/stage.js` block `===== H2-E027 v03 rally set pieces =====`:
- **Catering van** `kind: "catering_van"` = the `van` (every van key) in cream `#f2efe6` with a serving hatch on the side: the dark
  opening with a shelf of bottles, the awning flap propped up on two struts, a steel counter; `shut: true` = the hatch flap down;
  `lights` = the hatch glows warm inside.
- **Van on its side** `kind: "van_down"` — a white panel van lying on its side seen TAIL-ON (160 × 112 units: roof to the left, the
  underside with its two tyres sticking out to the right, rear doors split across, tail lamps, bumper). Seats `top`, `top2` (standing on
  the upturned side, drawn in front: the van lad). The dead climbing at him = actors at its foot with `z_climb_side`, in front (larger y).
  A side-view van cannot lie on its side (`tilt: 90` stands it on its nose) — frame it tail-on or paint it.
- **Forklift `blocks: true | [[t0, t1]]`** (+ `blocks_n?: 1 | 2`, `block_color?`) — concrete track blocks on the forks (they rise with
  `lift`). Pushing a free stack = drive the forks to a `track_blocks` object and key its `push` by the same px. "The forklift's back
  wheels lift" = `tilt` (+, nose down) about `pivot: [44, 0]` (the front wheel).
- Reused, nothing new: the Toll's patrol boat = boat `kind: "launch"` (`color: "#3a4038"`, `run`, `moves`) with a Toll's man at `bow`
  (`prop: "rifle"`, `pose: "aim"`; shots = `gunfire`) and the leader at `helm`; the car on the dyke road = `saloon` (any colour) with
  `moves`; Otto's forklift = `forklift`.

**Engine pass (H2-E030, 2026-11-07 — unemployed rider, agent B)** — `channel/h2/stage.js` block `===== H2-E030 set pieces (agent B) =====`:
- **Scooter** `{ type: "scooter", id, x, y (wheels on the ground), s?, face?, color? (#c8322a: the hero's red petrol delivery scooter;
  the young rider's teal = #1f8a8a), box?: true (a cube delivery box on the flat rear rack; boxColor?), moves?: [{ at, dur, to, ease }] |
  path?: { points: [[x, y] | [x, y, s]…], at?, dur? (eased) | speed? (u/s, 260) + ramp? (s to reach it, 0.8), ease? }, lean? (max deg,
  14), tilt?: [[t, deg]], run?: [[t0, t1]] | true, kickstart?: { at, tries? (2), gap? (0.7) }, stop?: t, lights?: [[t0, t1]] | true,
  horn?: [t…] | [[t0, t1]], bump?: [t…], fallen?: true | [[t, 0..1]], pin?: "<actor>", wreck?: true, z? }` — a small step-through
  scooter, 100 × 80 rig units (a person = 100): small wheels, rear cowl over the back wheel, rubber-mat floor, front leg shield up to
  the headset + headlamp + mirror, handlebar, seat, flat steel rack (+ `box`), exhaust under the rear, kick lever, pillion peg.
  - `path` = a smooth curve through the points (a 3rd value = the plate scale there, else the plate's ground); it rides with a real
    ground speed (smaller in the distance), faces its way, and **leans into the curves** by its speed (`lean` = the cap, 0 = upright).
    Plain `moves` = straight runs (no lean). `face` follows the path; a stretch toward / away from the camera keeps the last facing.
  - `run` = engine on: vibration + exhaust puffs. **`kickstart`**: each try is a cough (a jolt + a dark puff), the last one catches and
    it runs on (until `stop`). **The rider kicks it (engine pass C):** a rider at seat `rider` gets the kick automatically — per try
    the near foot lifts onto the lever (`scooter_kick_up`, 0.3 s before), stamps it down at the try time (`scooter_kickstart`, the
    cough), holds, lifts for the next try, and settles back on the floor 0.6 s after the last; the steel kick lever (near side, by the
    rear wheel) swings down under the sole and springs back up. A shot that gives that actor its own pose steps keeps them instead.
  - `lights` = headlamp + a soft beam ahead. `horn` = ring waves at the bars (0.6 s per time). `bump: [t]` = the front wheel rides over
    something (a body): the nose kicks up and drops — **a dead one run down** = that actor's `down` step at the same t (+ `hit`), the
    front wheel reaching his x (front wheel = x + face × 33 × s).
  - **`fallen`** (true or keys 0..1) = lying on its side (engine pass C): the side silhouette turned ~85° about its long axis onto
    the ground — toward the camera (handlebar, mirror and seat toward the lens, below the wheel line; `fallDir: -1` = fallen away), the
    wheels flat ellipses (the rear one still spinning), a near-black copy under it = the machine's thickness, a ground shadow;
    `fallSlant` (0.45) = how steeply the camera looks down (0.3 low eye … 0.7 high); keys 0..1 animate the fall. With `run` it ROARS: the rear wheel spins,
    thick smoke, hard shake. **`pin: "<actor>"`** = lies across that actor's legs (fallen, placed past his feet, drawn in front of him;
    `dx` / `dy` px nudge): the rider pinned under it = an actor in `lie_back` / `lie_side` + this. `wreck: true` = twisted front wheel,
    bent bars, cracked shield (parked wreck).
  - Riders: `ride: "<scooter id>"`, `seat: "rider"` (alias `driver`) | `"pillion"` (alias `back` / `passenger`) — default poses
    `ride_scooter` (feet on the floor, hands on the grips) / `ride_scooter_pillion` (feet on the pegs, hands round the rider's waist);
    carried, leaned, bumped and shaken with it; drawn in front of the body. A pose step overrides (a look back, `point`). `rideOn`
    limits the ride (getting off = a separate actor key / `rideOn` end + a `go`). Box and pillion share the rack: not both.
  - Demo: `episodes/H2-E030_unemployed_zombie/h2/_demo/B_scooter.json` (ride on a curve, kick-start, fallen + pinned + wreck, run-down,
    close two-up) — runner `B_run.mjs`; contact sheets `C_sc_kick.jpg` (the kick, frame by frame) / `C_sc_fall.jpg`.


**Engine pass (H2-E032 commando, 2026-11-09, agent C)** — `channel/h2/stage.js` block `// ---- H2-E032 engine pass C`:
- **Security truck** `{ type: "vehicle", kind: "security_truck", id, x, y (wheels on the ground), s?, face? (1 = nose right), color?
  (#eceeec), view?: "side" | "rear" | "front" | "3q", moves, run, lights, hazard, roof_gun? (true), tarp?: true, tarp_off?: t, gun?: [[t,
  elev]] (− up), pan?: [[t, deg]] (alias `yaw`), belt?: n, dry?: t, glow?: [[t, 0..1]], shieldColor? (#7d8186) }` — a white armoured
  cash-truck (≈ 7.7 m = 430 units, 3.1 m to the box roof; no text, logos or stripes): small armoured windscreen + cab window, a box with
  tiny gun-port windows, crew door, rear door, bolts, lower skirt + rub strip, dual rear wheel, bumpers, step, tank, mirror.
- **The roof gun emplacement** (rev 2, owner: "ụ súng" must read): a raised steel ring (a short drum with a bolt row) and a pale hatch
  rim; a plain curved steel **gun shield** with side wings on the carriage (it turns with `pan`); a chunky heavy machine gun — receiver
  with feed cover, perforated barrel jacket, barrel, slotted muzzle brake, carry handle, sights, **spade grips** — on a cradle yoke, a
  box feed with the brass belt hanging to an olive ammo can. Sizes: side view the gun is ≈ 46 % of the roof length (≈ 150 units); rear /
  front view the shield + wings span almost the roof width. Firing adds a heavier muzzle flash (`gunfire.size` defaults to 1.7 for
  this truck), a hot glow round the muzzle, a smoke cloud rolling off the gun, the shield lit orange by each round, brass pouring off
  the roof, and the gun + shield shaking with every round (the kick runs back along the bore).
  - `tarp: true` = the emplacement under a lumpy grey tarp with rope ties; `tarp_off: t` = pulled off (lifts at the front, slides back,
    drops over the side in ~1.1 s). `pan` traverses gun + shield.
  - Firing = `gunfire { vehicle: "<id>", kind: "hmg", bursts: [[t0, n, gap?]], target | targets: [[x, y] | "<actor>", …] }` — the
    tracers go AT the targets; drop the dead with crowd `kill` waves on the same beats (`order: "near"`, `from` = the gun side).
    `belt: n` = the one belt: a brass belt laid back along the roof shortens as it fires; rounds past n do not fire. `dry: t` = **the
    dry clack**: the bolt slams home (a jolt, a small grey puff, no flash); rounds after it do not fire.
  - Seats: `ring` (the gunner standing in the ring behind the shield, head + shoulders + hands clear; side view: pose `gunner` + `grip:
    { obj: "<id>", hand: "both" }` puts the hands on the spade grips as the gun moves; rear / front / 3q: the seat's own back / front
    view holds the grips — no `grip` step), `driver` / `passenger` (behind the cab glass; front view too), `roof`, `back`.
  - **`view: "rear"`** (tail-on: "you on the roof gun NEAR, facing FAR" down a tunnel): the rear doors, lamps (`lights` / `run`),
    bumper, wheels; the gunner from behind in front of the shield's inner face, the grips and ammo can beside him, the barrel running
    away over the shield and swinging with `pan`; the tracers fly into the depth at the targets.
  - **`view: "front"`** (a camera down the tunnel looking at the gun): the cab front (windscreen with the driver behind it, grille,
    headlamps lit by `lights`, bumper, mirrors), the box face over the cab, the ring, the shield face with its gun port and a notch the
    gunner's head shows through, and the barrel coming AT the lens — at `pan: 0` a foreshortened jacket ring + muzzle brake + dark bore;
    panning swings it out to full length. **`"3q"`** = the same front with the right side of the box receding (two windows, a wheel).
  - Demo `episodes/H2-E032_commando_zombie/h2/_demo/C_truck.json` (`st_rear` tarp off + bursts + waves + belt out + dry clack, `st_side`,
    `st_front` barrel at the lens then panned, `st_3q`, `st_close` on the gun) — `C_run.mjs`; sheets `_demo/C_truck_1..3.jpg`.
  - Known limits: the 3q side face is a flat receding panel (not a true perspective box); the rear-view barrel is a short stub above the
    shield at `pan` 0 (pan it a few degrees so it reads); on steep-perspective plates give the truck its own `s`.


**Engine pass (H2-E031 baseball, 2026-11-10, agent C)** — `channel/h2/stage.js` block `// ---- H2-E031 engine pass C`:
- **Reach truck** `{ type: "vehicle", kind: "reach_truck", id, x, y (wheels on the floor), s?, face? (1 = forks right), color? (#f07d1a),
  view?: "side" | "3q" (front three-quarter) | "rear3q" | yaw?: deg, lift?: [[t, 0..1]] (the forks up the triplex mast — the stages extend
  as needed; 1 = `max_lift`, m, 10.5), reach?: [[t, 0..1]] (the mast slides forward on the straddle legs), load?: true | [[t0, t1]],
  beacon?: [[t0, t1]], moves, run, hazard, ram?: t (drives INTO something: the nose dips about the load wheels, the body kicks back, the
  mast whips), buried?: true | [[t0, t1]] (a hill of steel to the roof: only the bent roof guard and the dented door show, a hole round
  the door), dent?: true, door?: [[t, 0..1]] (the near half door wrenched open) }` — Tess's orange warehouse reach truck, ≈ 2.7 m + 1.6 m
  straddle legs, roof guard 2.3 m, mast 4.2 m lowered: counterweight body with the operator well, half door, overhead guard (four posts,
  grid roof), amber beacon, straddle legs with load wheels, drive wheel, triplex mast, carriage + forks. Built as small 3-D boxes (faces
  culled + depth-sorted), so `3q` / `yaw` turn it properly. Seat `driver` (sit_chair, seen above the half door; the rider rocks with the
  ram). Day 27: `moves` ending at the rack's `strike` point with `ram` = the rack's `hit`; later shots `buried: true, dent: true` and the
  door wrenched open (`door`) as the hero drags Tess out (end her ride at that beat). Demo `_demo/C_truck.json` (`rt_side` drive + ram +
  lift, `rt_3q`, `rt_buried`), `_demo/C_rack.json` `rf_day27`.

## Engine pass (H2-E031 pass 2B, 2026-11-10) — reach-truck heap, car door, tyres

- **`reach_truck` `buried`** now draws the fallen racking itself, not a dome: dark-backed cartons packed to the hill line, tumbled front
  cartons (boxes / water packs / tin trays), pallet boards, bent upright FRAMES with their zig-zag bracing and loose members with one sharp
  kink, a beam over the gap and an upright down its side, the member bent over the roof guard, tins at the foot — in the rack palette
  (`palette` / `upright` / `beam` / `box_color` … on the truck; default `"warehouse_dawn"`, dimmed a little). A GAP round the near half
  door shows the cab; with `door` keys the dented door swings OUT over the heap toward the camera (≤ 64°, a little bigger and lower as it
  comes near) in front of the dark cab and the seat back. `heap: "dome"` = the old mound. On E031 `aisle40_down_dawn` the painted hill is
  an occluder at z 950: give the truck `z` ≥ 955 (or y > 950) so it draws over it. Demo `_demo/B2_truck.json`.
- **Car door** (kind `car` / `police_car`): `door: { side?: "near", at, dur? (0.45), open? (0..1), close?: t } | [[t, 0..1]]`. The front door's
  seam + handle are drawn whenever `door` is set. Opening: hinged at its FRONT edge it swings out toward the camera (narrower, slightly
  bigger and lower as it comes near, a thickness strip on its free edge, a small overshoot), the front window travels with it, and the
  dark interior + seat back show in the opening. The open door is its own layer sorted at its free edge's depth: a figure standing in the
  doorway (y between the car's y and ≈ car y + 0.13 × door width × s) is drawn over the body and under the door. Side view only (the
  generic car has no 3q view; for a 3/4 car use the E027 kinds). Point `door` (the floor at the handle). Demo `_demo/B2_car.json`.
- **Depth note (car wheels)**: the vehicle already sorts with the actors at its wheel line — a figure at a greater y is drawn over the whole
  car, wheels included. What looked like "wheels over the actor" (E031 p09) was black legs vanishing over the near-black tyre. `tyre:
  "#3d4247"` (any vehicle with generic wheels) gives a dark-grey tyre the legs read against.

**Engine pass (H2-E036 SWAT, pass B, 2026-11-15)** — `channel/h2/stage.js` block `// ---- H2-E036 engine pass B (SWAT set pieces`. Demo
`episodes/H2-E036_swat_zombie/h2/_demo/B_gen.mjs` → `B_sets.json` (`B_truck_apron`, `B_truck_gap`, `B_crate_tunnel`, `B_crate_tip`).
- **Scale note (every vehicle)**: a vehicle reads its size from the plate's DEFAULT ground (`plates_meta.ground`), not from the area
  grounds (`grounds` / `stage.grounds` — it looks them up without an x). On a plate whose `grounds` differ, or in a demo with only
  `stage.grounds`, give the vehicle its `s` (= figure px at its wheel line / 100).
- **SWAT truck** `{ type: "vehicle", kind: "swat_truck", id, x, y (wheels on the ground), s?, face? (1 = nose right), color? (#1f3150
  dark police blue; Hale's convoy = matte grey "#3d4247"), moves, run, lights, hazard, tilt + pivot, beacon?: true | [[t0, t1]] (the
  red / blue light bar on the cab roof, alternating), hatch?: [[t, 0..1]] (the roof hatch lid swings up), rear?: [[t, 0..1]] (the rear
  doors swing out: a dark doorway + the pale inside of the near leaf; since 2026-11-17 the back is a narrow 3/4 rear face — two doors, centre split, small windows, handles, hinges, step; open = the doorway fills it with a bench inside, the leaf hangs on its outer edge; the truck reaches x = −216 at the back), rock?: amount | [[t, amount]] (irregular thumps of a herd against
  its side, lifts and rocks it: 1 ≈ ±1°; riders rock with it), soot?: 0..1 | [[t, v]] (scorched black: dark blotches and streaks — the
  airport fire, Hale's soot-black truck Day 41), laptop?: true | [[t0, t1]] (the screen glowing on the dash behind the windscreen),
  reverse?: [[t0, t1]] (white reversing lamps: backing into the gap — add the beeper SFX) }` — the armoured police truck (BearCat class,
  ≈ 6.1 m = 360 × 175 units): armour seams with bolt rows, small armoured windows, gun-port plugs, ram bumper, roof rail, antenna,
  mirror, spot lamp, running board; no text or badges. Seats: `driver`, `passenger`, `back`, `back2` (seated, heads in the small
  windows), `hatch` (standing up through the roof hatch, the roof hides him below the chest — open `hatch` first; give him `prop: carbine`
  + `pose: "aim"`), `roof` (standing on the roof, drawn in front), `rear` (standing at the open rear doors), `step` (both in front).
  "Backing into the gap": `face` stays toward the nose, `moves` toward the gap, `reverse` + `run`; the herd hits it = `rock` keys on the
  impact beats (crowd `behavior: "bang"` at its side). Hale's convoy: four of them, `color: "#3d4247"`, `lights`.
- **Box truck tail-on** `{ type: "vehicle", kind: "box_truck", view: "rear", id, x, y (tyres on the ground), s?, color? (#eceeed),
  moves (into the depth of a deep plate: give `s` keys by placing it — or let the plate scale shrink it), shutter?: 0..1 | [[t, 0..1]]
  (the roller shutter: 1 = rolled up, the box open), load?: "mixed" (default) | "crates" | "sacks" | false (the white blue-sealed crates
  stacked along the walls + rice sacks), seal? (crate seal colour), lamp?: true (a weak ceiling lamp inside), lights?: [[t0, t1]] (tail
  lamps), brake?: [[t0, t1]] (bright), tilt + pivot: [±82, 0] (tipping onto its side: tilt keys 0 → ≈ 86, + = falls to the right about
  the right tyres; ease it in: [[t, 0], [t + 0.4, 22], [t + 0.75, 86], [t + 0.9, 82], [t + 1.05, 86]]), split?: t (the box bursts:
  cracks, the shutter pops open, crates + sacks spill out of the opening, slide and settle, rice fans out of the sacks, a dust cloud),
  spill?: { n? (9 crates), sacks? (4), dir? (±1: which way they slide, default the tip side), reach? (px, 260), drop? (px below the
  wheels where they land, 30) }, seed? }` — the box lorry from behind: rear frame round the opening, sill, under-run bar, step, dual
  tyres, mirrors, tail lamps; the inside (walls, floor, ceiling, the load) is a back layer behind the riders. Seats (rear view):
  `tail` (standing on the box floor at the tailgate — the gunman firing back), `in1` / `in2` (inside, left / right), `floor` (sitting:
  `sit_floor`, Rhea tied), `hang` (hanging on the tailgate climbing in, drawn in front, `climb_hold`). Side view (`view` unset) is
  unchanged. Day 60 recipe: marathon_tunnel_night = `shutter: 1`, `moves` up the slope (y 770 → 650, `ease: "in"`), a rider at `tail`
  aiming back, Rhea at `floor`, "you" sprinting after; roadgate_night = `tilt` + `pivot: [82, 0]` + `split` + `fx.shake` at the
  impact, the crowd / tractor in front, then `plate_fade` to `roadgate_wreck_night` (the painted wreck) and `until` on the truck just
  after the fade.

## Motion 13 (H2-E036 engine pass, 2026-11-16)

With `motion: 13`: a vehicle / tractor (and its riders, gun, exhaust, crowd contacts) takes its size from the plates_meta / stage
`grounds` AREA it stands on (looked up by x and y), not only the plate's default ground line. Riders aim from their seats (gunfire
from a seat: `guide/fights-combat.md` "Motion 13"). A vehicle driving into depth already scales every frame (E036 sh_s1_135: 0.759 →
0.381, continuous) — the "steps" seen there were the contact sheet's sampling, not the engine.

### Trucks run the dead down (motion 13, H2-E036 F08 refight, 2026-11-16)

Owner rule: a truck that drives into the dead RUNS THEM DOWN (knocked under the bumper / flattened, a few shoved aside) — never passes
through them. The tank's crowd `crush` (`guide/tanks-rail.md` "Crowd crush") now works for every side-view road vehicle at motion ≥ 13:
`crowd { …, crush: { vehicle: "<truck id>", band?, near?, shove?, bump? } }` on `swat_truck`, `box_truck` (side view), `army_truck`, `lorry`,
`van`, `pickup`, cars … The hull geometry comes from the vehicle's own drawing (nose / tail = ±L/2 + bumper, wheels, under-body height
`ch` 46 units; `swat_truck` measured: nose 198, tail −190, cl 182, ch 44 — `VEH.<kind>.crushGeo` overrides) instead of the tank's. Same
behaviour: the ram catches each member in its ground band (`band` 60 × s px behind the wheel line, `near` 10 × s in front), it folds
under the front, is dragged under and hidden inside the footprint, and shows FLATTENED with a dust puff once the whole truck has rolled
past it (a truck that stops over them keeps them hidden); members just off the band (`shove` 40 × s) are knocked aside, sit, get up and
carry on. Each run-over bumps the truck (front then rear wheels), capped at ±2° however packed the crowd is (`bumpMax` on the vehicle).
Rules of thumb (sh_s1_130 / 131 / 133 / 134 / 135):
- Contact needs the vehicle's `moves`. Give `crush` ONLY to crowds the truck drives INTO while moving; a crowd that runs at a PARKED truck
  (banging its side or ram) must stop short of the nose (≥ 10 × s px ahead) and has no `crush` — else they are "run over" by a standing truck.
- Put the run-down crowd on the truck's ground line (y − 60·s … y + 10·s); the flank that hammers its side stays nearer than y + 64·s.
- Later shots of the same place: crowd `flat: { lies: [...] }` (no vehicle) where the bodies lie behind it.
- SFX: new `truck-runover-thump` ("a heavy armoured truck rolling over bodies: dull heavy thumps under the tyres, the chassis jolting, no
  bone sounds, no gore") at the contacts. Demo `episodes/H2-E036_swat_zombie/h2/_demo/F08_crush_demo.json` (side, both directions).
Code: `channel/h2/stage.js` `GEO25` (block "H2-E025 GUN", the crush code reads it) + block `// ---- H2-E036 F08 truck crush` (the bumps).
Below motion 13 nothing changes.
- **U-turn seen from high** `swing: { at, dur? (0.9), min? (0.16) }` on any side-view road vehicle (motion 13): the drawing narrows to
  edge-on and opens out mirrored (cos curve, the side flips half-way), so a truck facing right ends facing LEFT. Pair it with a short
  reverse leg (`moves` + `reverse`) before it; the data `face` is unchanged (riders keep their seats — `hide` them for the swing) and the
  next shot continues with the opposite `face`. Reads best on a high plate (E036 sh_s1_134 on `junction_high_dawn`, 3.95 → 4.55 s).

## Park utility buggy (H2-E037 engine pass B, 2026-11-18)

`{ type: "vehicle", kind: "buggy", id, x, y, s?, face?, color? ("#e8ece6"), moves, run, lights, … every vehicle key }` — the park's
electric utility buggy, side view: a low white body, an open bench seat, a park-green canopy on four posts, a small flat cargo bed,
≈ 3 m long (180 units), 1.9 m to the canopy. Seats `driver`, `passenger`, `bed`, `bed2` (sitting on the cargo bed), `step` (standing on
the back step, in front). The service yard's parked rows are painted (yard_dawn); use the code buggy only for one that moves (frame the
painted one out). Demo B_buggy (yard_dawn: You driving, Nell beside him).

## Bulldozer (H2-E019, engine pass B, 2026-11-18)
`{ type: "vehicle", kind: "dozer", id, x, y, s?, face?, color? ("#e8b324"), moves, run, lights, … every vehicle key }` — the yellow crawler
bulldozer, side view: steel tracks with road wheels, sprocket and idler, the front blade on push arms, the engine hood with grille and
exhaust stack, the cab with its roll-cage roof at the back, a ripper on the rear. ≈ 5 m over the blade (290 units), 3.1 m to the cab roof.
Seats `driver` (in the cab, behind the glass), `step` (standing on the track by the cab, in front). Points for rope / cable ends `{ obj,
pt }`: `hitch` (the ripper drawbar — the steel ropes of the Day 30 pull-down), `blade`, `stack`. The yard plates paint the dozer: use
the PAINTED one with `machine_run` (shudder + exhaust; set-pieces.md "Set pieces (H2-E019 CEO)") and keep the code dozer for a shot where
it drives. No moving blade / tracks (the road wheels do not turn). Demo B_dozer (yard_night).

## Combine harvester, cattle trailer (H2-E038 v08, 2026-11-20)

Code: `channel/h2/stage.js` block `// ---- H2-E038 engine pass v08 START (stage …)` (all opt-in: new kinds / types / fields). Demo (not the video):
`episodes/H2-E038_farmer_zombie/h2/_demo/v08_engine_gen.mjs` → `v08_engine_demo.json` (14 shots on the real E038 plates), sheets
`h2/preview/v08eng/snaps/contact-sheet-*.jpg`; report `h2/engine_report_v08.md`. The harvest kill and the stubble reveal: set-pieces.md
"Harvest (H2-E038 v08)".

- **Combine** `{ type: "vehicle", kind: "combine", id, x, y, s?, face? (1 = header to the right), view?: "side" | "front" | "rear", livery?:
  "red" | "green", color?, cab?, roof?, rims?, reel_color?, glass?, moves, run, header?, reel?, choke?, die?, turns?, slap?, lights?, beacon?,
  hazard?, cut?: false, vx?, z? }` — a modern combine in the channel look: the threshing body with louvred engine bay + rotary screen, the
  grain tank, the folded unloading auger, the exhaust stack, a high glass cab (the driver shows through the glass) on a railed platform,
  the side ladder, big front drive wheels + small rear steer wheels, the feeder house and the header (end plate with the crop-divider
  point, cross auger, cutter bar) with the bat REEL on its arms. ≈ 10.9 m spreader → header points (620 units), cab roof 4.6 m, header
  9 m wide (front / rear views). No text, logos or numbers. **Livery** default `"red"` = red body / header / reel + BLACK cab and roof (the
  E038 plates' machine: combine_cab_day, combine_pov_day, ridge_harvest_day); `"green"` = green, pale roof, yellow reel; `color` / `cab` /
  `roof` / `reel_color` override. The Day 3 exhibit (machinery_row_day) is PAINTED — never a code combine there.
  - **`y` in side view = the NEAR wheels' ground line** (like every vehicle); the machine's centre line is 1.75 m farther. Front / rear
    views: `x, y` = the ground under the machine's middle; each part (header 4.5 m ahead, front wheels, cab, tank, rear) is drawn at its
    own depth and size from the plate's ground line (`FOC` 1800) and slides toward the drive's vanishing point (`vx`, else where the line of
    its `moves` meets the horizon) — keep a head-on / tail-on drive near that line; it sorts at its nearest part (header front / rear).
  - `header: 0..1 | [[t, 0..1]]` (1 = raised, default; 0 = dropped onto the stubble = cutting; ≈ 0.85 m lift about the feeder pivot).
    `reel` rev/s (0.75 down, × 0.45 raised; eases up / runs down). `run` = engine on (shake, grey exhaust; a black puff for 1.6 s at each
    start). `choke: t` = the header chokes: the reel and knife jam at once, a burst of straw out of the header, black smoke, the machine
    shudders 1.3 s and the engine dies (`die` = choke + 1.3 unless written; `die: false` keeps it running); `die: t` = engine off (the run
    is clipped there, a last black puff, the reel runs down). While it cuts (running, header < 0.35, moving > 0.25 m/s) the header throws
    ears / stalks over the cutter bar, dust rises round it and chaff fans out of the back (`cut: false` = none).
  - `turns: [{ at, dur? (2.4) }]` (side view; at motion 24 a real 3-D arc, see "Motion 24"): the U-turn at the headland — the drawing narrows edge-on and opens out facing the other way
    (the facing flips at the half-way point, riders turn with it: the driver shows from the front while it is edge-on). Lift the header
    for the turn and move it onto the next row in the same time (`moves` to the next row's line).
  - `slap: [t | { t, u? (0..1 along the glass), dur? (1.6), pair?: false }]` — dead hands slap the cab glass: two grey-green forearms come
    up from below the glass edge, the palms slap flat with spread fingers, hold, drag down and drop away; a dusty smear fades (no blood).
    Side view on the side glass, front view on the windscreen. "…slide off, and fall under the wheels" = the falls are the crowd's.
  - Seats (`ride: "<id>"`, `seat`): `driver` (seated behind the glass, pose `drive`; front / rear views a front / back sitter), `platform`
    (standing at the cab door, in front), `ladder` (on the ladder, `climb_hold`, in front). Points (`{ obj, pt }`): `ladder_foot`,
    `ladder_top`, `platform`, `cab`, `header`, `reel`, `stack`. A prop leaning on the ladder (Cass's catch pole) = a free `prop` near
    `ladder_foot` with `rot` and a `z` just over the machine's `y`.
  - Wheels bump over the dead the header put under it (set-pieces.md "Harvest").
- **Step `climb_cab`** `{ t, climb_cab: { vehicle: "<combine id>", dur? (2.2), seat? ("driver"), down?: true } }` — UP: from the ladder foot
  (walk the actor there first, `offWalk: true` on the actor) it climbs the ladder (gait `climb_back`, drawn in front of the machine), steps
  along the platform to the cab door and rides the seat from then on (`ride` / `seat` / `rideOn` written for it unless the actor has its
  own). DOWN: off the seat at t (end its `rideOn` there), out onto the platform, down the ladder to the foot. The actor gets the machine's
  size as its fixed `s` when it has none. The machine must stand still while it is climbed.
- **Cattle trailer** `{ type: "vehicle", kind: "cattle_trailer", id, x, y, s?, face? (1 = tongue to the right), color? ("#c9ced2" silver),
  ramp?: [[t, 0..1]] (the back ramp: 1 = down), straw?: false, tow?: "<tractor id | vehicle id>", arm? (m, 4.6: coupler → axle) }` — the long
  silver stock trailer, side view: slatted sides with uprights, rounded front, tandem axle, A-frame tongue + jack, tail lamps. With `tow`
  it rides on the tug's drawbar (a `tractor`: the hitch behind its rear wheel; a vehicle kind with `hitch`; else the tug's rear end) and its
  wheels follow the drawbar's own track (a tug swinging into the depth pulls it round behind) facing the way it is pulled. Day 7 "you start
  a show tractor… drag the trailer inside" = `tractor { run, moves }` + the trailer `tow` + You at the tractor's `driver` seat; on the stock
  gate plates the trailer is PAINTED (stockgate_jam_night → stockgate_empty_night → stockgate_parked_night): cut to a side-on code tow, or
  `plate_fade` between the painted states. A tug that reverses pushes it wrongly (only pulling is modelled); side view only (at motion 24:
  a true 3-D tow through any turn, see below).

## Motion 24: 3-D vehicles (engine pass 2026-11-21)

Owner after H2-E038: "the cars and the combine harvester are too sparse … when a vehicle turns round it looks like a single flat card
being rotated". Code: `channel/h2/stage.js` block `// ---- motion 24 pass: 3-D vehicles START` (near the end) + one-line hooks in
`tractorAt` (`path`), the rider seat (`V24.rider`) and the H2-E038 v08 block (hvEvents / swGeo / preClimb). Demo (not the video):
`episodes/H2-E038_farmer_zombie/h2/_demo/m24_vehicles_gen.mjs` → `m24_vehicles_demo.json` (17 shots; `M_occ_combine` / `M_occ_car` = plate occluders); sheets `h2/preview/m24*/snaps/`,
before / after `h2/preview/m24ba/snaps/before_after_m23_vs_m24.jpg`. Regress set `m24_check`.

**On:** h2/cast.json `motion >= 24` (h2-init writes 24), a shot's `stage.motion >= 24`, or a vehicle's own `mesh: true`; `mesh: false`
keeps the old drawing. **Rebuilt kinds:** vehicle `combine`, `cattle_trailer`, `car`, `saloon`, `police_car`, `pickup`, `van`,
`box_truck`, `lorry` and object type `tractor`. Every other kind (and `box_truck` with `view: "rear"` / `split` / `spill`, and any car with
the E027 flight / flood keys `flypath` `thrust` `retro` `boost` `fill` `burst`) keeps its older drawing at motion 24.

**How they are drawn.** Each vehicle is a set of convex solids (lofts through rings: chamfered boxes, cylinders, plates) with flat
shading per face, a bold ink silhouette per part, thin seams and decals (panel / door seams, handles, sills, grille slats, head / tail /
indicator / reverse lamps, blank plates, bumpers (narrow dark chrome-grey bars at wheel-hub height ≈ 1/8 of the body, wrapping the
corners — never a body-colour panel; sorted in front of the wheels only when their outer face looks at the camera), mirrors, wipers, roof ditches, wheel arches; tyres with tread blocks or chevron lugs, rims with
turning spokes / nuts, hubs). The camera is the plate's: horizon + camera height from `plates_meta.ground`, focal `plates_meta.focal ??
1800` (a milder wide angle than the robots' 1300, so a vehicle at the frame edge never turns edge-on; `focal` on the object overrides; a flat ground = a 12° look-down) — true perspective, so the near end of a long machine is bigger.
Size = `s` as before (default the plate's figure scale at its wheel line). No text, numbers or logos anywhere.

**Position.** `x, y` keep their meaning: the ground line of the NEAR side when it stands side-on; the body's centre is half its width
farther away (a constant depth offset, whatever its heading). `moves` as before, or new **`path: { points: [[x, y]…], at? (0), dur?
(eased by `ease`, default inOut) | speed? (rig units/s, 200 ≈ 13 km/h) + ramp? (0.8 s) }`** — a smooth curve laid out on the ground in
the camera's world, so a U-turn or a swing toward the camera is a real arc (prefer `path` over corner-to-corner `moves` for any turn).
Sorting: with the actors at the screen y of its nearest footprint corner (`z` overrides). **Plate occluders (fg cut-outs) by real depth**
(coordinator fix 2026-11-21): every solid knows the ground y under its own nearest point; a solid farther than an occluder's foot line
(`fg.z`) is drawn in an extra group sorted just behind that occluder (`E.layers`, one hook in the sort), so a far part never shows over a
near wall / fence / pen rail — e.g. the header clears the standing wheat before the body does; a rider whose seat is behind an occluder is
sorted behind it too. A plate with an open doorway cut into a building's occluder still shows what is behind the building through it —
do not drive a vehicle behind such a building.

**Heading** (deg on the ground, 0 = nose to screen right, 90 = toward the camera):
- follows the path / moves tangent, smoothed (`steer_tau`, 0.18 s); before the first motion it already faces the way it will go;
  `reverse: [[t0, t1]]` (or `back: true`) = backing up (nose opposite the motion) — a vehicle that backs up needs it;
- explicit instead with `steer: false`, `view` ≠ "side" (`front` 90, `rear` −90, `three_quarter` 32, `rear_quarter` −32; `steer: true`
  keeps steering with a view), `turn_rate` (deg/s, a turntable) or no motion: then `face` / `view` / `yaw` keys as in cars.md;
- while steering, `yaw` keys ADD a slew (fishtail, flick); `spin` adds whole turns; the motion-13 `swing` is ignored (the path turns it);
- front wheels steer into turns (atan(wheelbase · yaw rate / speed), ±34°; the combine steers its REAR wheels), the body rolls out of a
  turn (`roll: false` / `roll_k`), pitches on accel / brake (`pitch: false` / `pitch_k`), `tilt` + `pivot` (+ = nose down), `bump`,
  `jump` pitch, the combine's harvest bumps; wheels roll by the distance driven; brake lights come on when it slows.

**Keys that still work:** `run` (shake + exhaust), `lights` (lamps, soft halos, a beam on the ground; `beam: false`), `hazard`, `beacon`
(amber lamps; the police bar blue / red), `brake`, `reverse` (white lamps), `door` (car kinds: the near front door swings out on its
front hinge, dark doorway behind; `door.side: "left" | "right" | "far"`), `ramp` (cattle trailer: the back ramp swings down to the
ground, dark inside + straw), `shutter` (box truck: the rear roller shutter rolls up), `wreck` (lamps dead) + `smoke` (dark smoke from
the bonnet), `sink` (lowers the body; no cut at the ground), `water` (clip), `glass` (tint opacity), `glassColor`, `color`, `cabColor`
(lorry), `roof`, `rims`, `tyre`, `rhd: true` (steering wheel on the right), `jump` / `float` (the shadow stays on the ground). Riders keep
their seats (`ride` / `seat` / `rideOn` / `seatDx` / `seatDy`, new `seatDz` = across): they sit INSIDE — the inside of the cabin and every
solid behind the cabin are a back layer behind the riders, the outer panels and the glass (tinted, with a light streak) are drawn over
them; size and place follow the seat's depth; head-on / tail-on they become front / back figures (`riderView: false` = off).

Seats: car / police_car / saloon `driver`, `passenger`, `back`, `back2` (left-hand drive); pickup `driver`, `passenger`, `bed`, `bed2`;
van, box_truck, lorry `driver`, `passenger`; tractor `driver`, `back`, `back2` (standing on the drawbar); combine `driver`, `platform`,
`ladder`; cattle_trailer `in1`, `in2` (hidden behind the slats). Points (`{ obj, pt }`): car kinds `nose`, `tail`, `roof`, `wheel`,
`window`, `door` (the floor at the near door); pickup + `bed`, `tailgate`; tractor `hitch`, `seat`, `stack`, `nose`; trailer `ramp`,
`coupler`, `tail`; combine `ladder_foot`, `ladder_top`, `platform`, `cab`, `header`, `reel`, `stack`. validate.mjs knows the new seats.

- **Combine**: threshing body (trim line, louvres + rotary screen turning with `run`, access doors, sieve slots), grain tank with
  windows + an open extension showing the grain (`grain` colour), engine deck, exhaust stack, glass cab (pillars, door mullion, wipers,
  work lamps, two beacons) on a railed platform, the side ladder (on the camera side at t = 0; `ladder: "left" | "right"`), the folded
  unloading auger on the other side, feeder house, header in five strips (back wall, pan, end plates, crop dividers, cutter bar with the
  oscillating knife, cross auger with turning flights), the bat REEL (arms, tube, six bats with tines, end spiders), lugged drive tyres,
  small rear steer tyres. Every v08 key works: `livery`, `header` (raised about the feeder pivot), `reel`, `run`, `choke`, `die`, `cut`,
  `slap` (on the glass that faces the camera: side window or windscreen), `turns` (with `moves` onto the next row in the turn's time it
  becomes a half-circle arc bulging forward and the heading follows it; a turn that does not move it rotates it in place, `dir: ±1`),
  `climb_cab` (the ladder in 3-D), crowd kill `harvest` (contact at the real header edge in any heading, landing points, hidden under the
  footprint, shown flattened once it has passed, wheel bumps) and `swath` (the strip under the header's front edge; `lift` is ignored).
  `view: "front"` / `"rear"` are just headings now (90 / −90).
- **Tractor** (type `tractor`): narrow hood with grille + headlamps, front weight, exhaust stack + air intake, fuel tank, footplate, seat,
  steering wheel, big lugged rear tyres under arched mudguards (tail + work lamps), steps, drawbar + hitch, linkage; `cab: true` = a glass
  cab with a beacon on the roof; `beacon` without a cab = an amber lamp on the mudguard. Bigger than the old tractor (rear tyre ≈ 1.5 m).
- **Cattle trailer** `tow: "<tractor | vehicle>"`: the coupler rides the tug's hitch and the axle follows the drawbar's own track
  (a tractrix), so a 90° turn pulls it round behind in true 3-D; slatted sides, rounded front, tandem axle in dark arches, A-frame
  tongue + jack, tail lamps, back ramp. Only pulling is modelled; the tug must be a 3-D vehicle too (else the old trailer is drawn).

```json
{ "type": "vehicle", "kind": "car", "id": "car", "x": 260, "y": 840, "color": "#4f6f96", "run": [[0, 99]], "lights": [[0, 99]],
  "path": { "points": [[260, 840], [900, 840], [1380, 870], [1420, 950], [1100, 990], [400, 985]], "at": 0.3, "dur": 8.2 } }
{ "type": "tractor", "id": "tr", "x": 1150, "y": 600, "run": [[0, 99]], "path": { "points": [[1150, 600], [1000, 640], [880, 760], [700, 860], [380, 880]], "dur": 9 } }
{ "type": "vehicle", "kind": "cattle_trailer", "id": "trl", "x": 1300, "y": 560, "tow": "tr", "ramp": 0 }
{ "type": "vehicle", "kind": "pickup", "id": "pk", "x": 520, "y": 860, "turn_rate": 40 }
```

Performance (node, engine only, per frame): a busy combine-harvest shot 4.5 ms (old drawing 1.0), a car U-turn 1.8 ms (old 0.1); DOM
≈ 350 paths per car, ≈ 900 per combine with its fx.

Known limits: the crowd `crush` (trucks running the dead down) keeps its side / front geometry — exact for a vehicle driving straight,
approximate through a turn; riders in the cattle trailer and the van's cargo box are hidden; `sink` has no ground cut; `seat_coat` is not
3-D; parts sort per solid (a rare overlap at an extreme angle can show); every kind not listed above keeps its older side drawing (next
pass: school_bus, swat_truck, ambulance / riot_van, army_truck, apc, tow_truck, fire_engine, minibus / bus, transporter, the E027 cars).

## Motion 27: two-wheelers (2026-11-21)

Owner 2026-11-21: "how are the two-wheel vehicles?" → "do all of it". Before: the old `bike` object (pedal / e-bike: side view only, the
rider's legs never pedalled, no lean) and the E030 `scooter` object (path + lean + kick-start, but a flat card along the depth). Both stay
exactly as they were. NEW: vehicle kinds drawn in 3-D in the plate's perspective (the motion-24 renderer: any heading from the `path`,
wheels rolling by distance, riders seated in 3-D) — they exist only in 3-D, so they work in any episode (the steps below need motion 27).

- **Kinds** `{ type: "vehicle", id, kind, x, y | path, face?, color?, run?, lights?, beacon? (police), … }`: `motorbike` (street: tank,
  seat, engine, chrome exhaust, mirrors), `police_bike` (white fairing with blue / red lamps — `beacon`, panniers), `dirt_bike` (tall,
  knobby tyres, high fender, number panel; dust on hard throttle), `scooter` (step-through, rounded: a curved leg shield fixed to the frame, a body-colour floor with a rubber mat, bulging rear cowls,
  a padded saddle, a headset cover the bars come out of, a rounded front mudguard), `bicycle`
  (diamond frame, saddle, chainring + cranks turning with the wheels). `run: true` / `lights: true` = the whole shot. The front fork, bars
  and wheel steer about the head; each wheel shows its rim from either side.
- **Lean**: into every turn of the `path` by speed × turn rate (`lean_k` scales it, ±42° max); parked with nobody on it = on its side
  stand (`stand: true | false`, `standSide`); a rider stopped puts a foot down (`footDown: false` = not).
- **`wheelie`** `[{ at, dur, deg? (34; bicycle 22) }]` — the front lifts about the rear contact; **`stoppie`** (front contact, deg 18);
  **`jump`** (the motion-24 car jump keys) works too.
- **`skid`** `[{ at, dur, dir? (±1) }]` — the rear swings out ≈ 32°, a dark tyre mark on the ground, dust; **`crash: { at, side? ("near" |
  "far"), spin? (25°), throw? (140 units), }`** — it goes down on its side and slides on along its path (sparks while it moves, a long
  scrape mark); its riders are THROWN: an arc forward (0.5 s, limbs flung out, turning over), a tumble along the ground (0.55 s), then
  lying (`lie_back`). `throw: false` = they stay with it. End the `path` where the slide stops.
- **Riders**: actor `ride: "<id>"`, `seat: "driver"` | `"pillion"` (alias back / passenger). Side poses on the pegs / floor board /
  pedals (a bicycle rider's feet follow the cranks), hands on the bars (pillion: round the rider's waist); toward / away from the camera a
  front / back figure with 3-D limbs; the rider TILTS with the machine (lean, wheelie, pitch). A written `pose` step from the start of a
  ride window overrides it.
- **Steps on a rider (motion 27)**: `{ t, mount: { vehicle, seat?, dur? (0.9) } }` — he walks to its near side if he is not there, swings
  a leg over, rides from t + dur (sets ride / seat / `rideOn`); `{ t, dismount: { dur? (0.8) } }` — off on the near side, leg back over,
  standing; `{ t, ride_kick: { target, getup? (1.4) } }` — a kick at a dead one beside the machine (it is knocked down, `hit.getup`, then
  `rise` as usual); `{ t, rpose: "<pose>" | null, dur? }` — a pose held on the machine: `tw_look_back`, `tw_tuck` (head down, flat out),
  `tw_pillion_aim` (a held one-hand aim pose, no rounds), `tw_kick` / `tw_kick_load`.
- **`{ t, ride_shoot: { targets | target, shots? [t…] (default t, t + every …), every? (0.5), gun? ("pistol"), pt?, kill?, lead? } }`**
  (fix pass 2026-11-21) — a rider fires from the seat: it makes a `gunfire` object on that actor (`turn: false`), the gun arm aims at each
  target live from the 3-D seat (`rideSpot13` reads the machine), each round drops its dead one, a target behind turns the head back with
  the arm. The rider gets a pistol if it holds nothing. From the side the pillion is always drawn BEHIND the driver, so an arm aimed forward
  passes behind his back (not across his face). A `gunfire` written by hand on a rider aims the same way.
- **Look back** (fix pass): a `tw_look_back` rpose now turns the HEAD back over the shoulder too; on its own a rider moving with a dead one
  (an actor or a zombie crowd member) behind it within ≈ 9 heights glances back 0.6 s in every 2.4 s and watches the road the rest of the
  time (`lookBack: false` on the rider = never). The motion-4 auto look-back is off for two-wheeler riders (it held the head turned back
  the whole ride).
- **Crowd crush**: `crowd { …, crush: { vehicle: "<bike id>" } }` — a two-wheeler NEVER runs a body flat (fix pass 2026-11-21: they
  lay under it like under a truck). Its track is narrow (band 14 / near 8 / shove 30 units × scale; `band` / `near` / `shove` override):
  a dead one ON the track is flung off it — forward and aside, a short low arc, turning, lands lying (a crowd `kill` event) — when the
  machine is fast (≥ `throwAt`, 140 units/s), knocked down and gets up when it is slow (a bicycle, a walking pace); one beside the track is
  knocked aside and gets up. The machine wobbles at each hit (a roll + a kick of the front). Give `crush` only to a crowd it drives INTO.
- **Fighting from the seat (motion 52, 2026-12-01)** — blows (`ride_strike`, a plain `strike`), long guns in both hands / one arm, the crossbow and the bow, the carry of a
  weapon while riding, the gate `saddle-check.mjs`: `guide/saddle-combat.md`. At motion 52 a pistol `ride_shoot` / `ride_kick` work as below.
- Known limits: a pillion shooting forward has its muzzle flash beside the driver's head (2-D side view); the look-back is a head flip
  (no in-between); the old `bike` / `scooter` objects keep their old drawing — use the vehicle kinds for new shots.

Demo: `episodes/H2-E038_farmer_zombie/h2/_demo/m27_bikes_gen.mjs` (turntable of the five, a motorbike on an S-curve toward the camera, a
bicycle + a two-up scooter + a dirt-bike wheelie, mount / ride off / look back / skid stop, a kick then a crash with the rider thrown, a
dirt bike through six dead; fix pass: the pillion shooting three dead from the seat while the driver glances back, the rounded scooter
close, a fast dirt bike flinging dead aside + a slow bicycle knocking one down). Regress set `m27_check`.

## Motion 30: army_truck in 3-D (engine pass 2026-11-22, H2-E018 fix pass E1)

Also at motion 30 (every 3-D vehicle): the ground shadow is a soft darker core inside the wheels + a faint wider falloff (op 0.13 / 0.07) instead of one hard 0.2 slab.

**Motion 30 (2026-11-22, H2-E018 fix pass)** is a shared level (E1–E3 here / set-pieces.md, E4–E6 in fights-combat.md "Dragged under",
everyday-acting.md "Side-lying arms rest", tools). On with h2/cast.json `motion >= 30` (E018 is on 30) or a shot's `stage.motion >= 30`;
below 30 every older episode renders exactly as before (helper `M30E(S)` in stage.js). `mesh: true` on the truck forces it at any level.

`vehicle` kind **`army_truck`** is now one of the motion-24 3-D kinds (code: block "motion 30 (H2-E018 fix pass E1)" inside the motion-24
block of `channel/h2/stage.js`): short-nosed olive cab (grille, blackout headlamps, bumper, mirrors, steps, arched front fenders, glass with
the driver INSIDE), dropside cargo bed (plank lines, hinges), a canvas tilt over hoops (rounded top, hoop ribs, rope eyes), knobby single
tyres (front steer, tandem rear), side lockers. Same footprint as the flat card (L 430, cab at +x, wheels −150 / −92 / 150, r 26), so `x, y,
s, face` of old shots keep the truck where it was; everything in "Motion 24" applies (heading from moves / path, `reverse`, `view`,
`yaw`, `run`, `lights` + beam, `brake`, `hazard`, `tilt`, `bump`, plate occluders by depth, crowd `crush`).
- **The back:** OPEN by default — the tilt's rear is a hole with the flap rolled up on top; inside: dark canvas, floor planks, side benches,
  a dark bulkhead at the front (so the cab never shows through). `flap: "closed"` = shut canvas back.
- **`tailgate: 0..1 | [[t, v]…]`** — the bed's back drops on its bottom hinge (1 = hanging down): soldiers jumping off the tail.
- **Seats:** `driver`, `passenger` (cab), `back`, `back2`, `back3`, `back4` (benches in the bed; when someone rides a `back*` seat the bulkhead
  is left out so it never covers them). **Points:** `nose`, `tail`, `tailgate` (bed floor at the back edge — jump-off point), `bed`, `roof`
  (tilt top), `cab_roof`, `door`. Colours: `color` (canvas), `cabColor`, `bedColor`, `rims`, `tyre`.
- **New for every 3-D vehicle at motion 30: `legs: [{ points, at?, dur? | speed?, ease?, back?: true }, …]`** — several `path` curves one
  after another (each starts where the last ended; it holds between legs). A three-point turn on screen: leg 1 `back: true` (backing up an
  arc — nose opposite the motion, reverse lamps), leg 2 forward out of the turn. Each leg is a smooth curve on the ground; heading, steering
  and wheel roll follow it. Only the 3-D (motion ≥ 24) drawing reads `legs` (other modules that follow a vehicle by its `path` — e.g. a ride
  that follows `o.path` — do not; put riders on seats).
- **Flat-era shots that slid the truck sideways:** at motion 30 a moving truck faces its motion (a flat `face: -1` truck moving right now
  turns to drive right). If it was backing up, add `reverse: [[t0, t1]]`.

Demo (not the video): `episodes/H2-E018_teacher_zombie/h2/_demo/e1_turn.json` (three-point turn with `legs`, tail view with `tailgate`,
front 3/4 with lights) → sheets `h2/preview/e1turn/snaps/`; E018 shots at motion 30: `_demo/e1_truck.json` → `h2/preview/e1/snaps/`.


## Van doors (kit 2026-11-23, any level) — `door` / `doors` on the 3-D `van`
The motion-24 `van` opens its doors as 3-D parts (like the car's front door). `door: 0..1 | [[t, v], …] | { part?, at, dur?, open?, close?, side? }`
(one door) or `doors: [ { part, … }, … ]` (several, each with its own times). `part`:
- `"cab"` (default — the old number / keys form means this one) — the cab door swings out hinged at its front edge (≈ 64°): the lower panel with
  its handle + the window frame, the doorway dark behind it; `side: "near" (default) | "far" | "left" | "right"`.
- `"side"` — the sliding cargo door between the seams at x −10 … 60: it steps out, then runs back along the body (fully open = 70 units back);
  the dark opening shows behind it.
- `"rear"` — the two back leaves hinged at the corners swing out (`swing` degrees, default 100; the left leaf a beat behind the right); the
  dark load space shows. Seen side-on only their edges show — use `view: "rear_quarter"` / `"rear"` to see them.
Points for actors: `door` (cab), `side_door`, `rear_door` (176 units behind the centre). Closed doors draw exactly as before.
Demo `episodes/H2-E018_teacher_zombie/h2/_demo/kit42_van.json` (KV_cab / KV_side / KV_rear).

## H2-E039 items: the Humvee (engine pass A, 2026-11-23)
Code: `channel/h2/src/stage/99p_e039_humvee.js` (+ the one export line `V24.kit` in `96_motion_24_27_3d.js`). Opt-in by its kind; no motion
level. Demo `episodes/H2-E039_arms-dealer_zombie/h2/_demo/e039_A_gen.mjs` → `e039_A_demo.json` (copy in `H2-E018_teacher_zombie/h2/_demo`),
shots `A_hmv_run`, `A_hmv_rear_feed`, `A_hmv_hatch_oil`, `A_hmv_toward`, `A_van_bus`.
- **Vehicle `humvee`** `{ type: "vehicle", kind: "humvee", id, x, y | path | legs | moves, s?, face?, view?, color? ("#c2a878" sand), run, lights,
  brake, door / doors (part `"cab"` = the front doors, `"rear"` = the rear doors, as the van), smoke, gun?: false | [[t, elev]] (− = up, −4),
  pan?: deg | [[t, deg]] (the ring's traverse: 0 = over the nose, + = toward the right side, ±180 = over the tail), shield?: true (a plain gun
  shield + wings on the ring), belt?: n (rounds in the belt; none = endless), feeds?: [[t, n]] (a new belt of n at t), dry?: t (the dry clack;
  automatic at the first round past the belt), glow? | barrel_glow?: [[t, 0..1]] | "auto" (the barrel heating dull red; `auto` = with the rounds
  fired), hatch?: 0..1 | [[t, v]] (the roof hatch lid; default open while someone rides `ring` / `hatch`), oil?: t | { at, rate? (1), steam?:
  true } (a round in the engine: oil runs from under the bonnet into a spreading black pool, steam out of the grille) }` — ALWAYS drawn in 3-D
  (the motion-24 kit; `mesh: true` is implied): a wide, low, boxy sand-coloured body — flat bonnet with an upright-slot grille between round
  lamps, a square glass cab with two doors a side, a hard top over the cargo bay, olive bumpers, big lugged tyres in dark wheel arches, mirrors,
  a whip aerial, the ring mount on the roof (a steel drum, the dark hatch opening, the lid hinged at the back) and the heavy machine gun on its
  pintle (receiver, perforated jacket, barrel, muzzle brake, spade grips, an olive ammo can on its left, a brass belt that runs out).
  It turns, drives a `path`, rolls / pitches, rolls its wheels like the other 3-D kinds; `view: "rear" | "front" | "three_quarter"` hold it.
- **Seats**: `driver` / `passenger` / `back` / `back2` (inside, behind the glass) · **`ring`** = the gunner standing in the roof hatch, cut at the
  hatch rim (waist up), turning with the ring: side-on to the gun (facing its way), seen from the front / from behind when the bore points at /
  away from the lens; both hands on the spade grips by themselves unless a `pose` step is written · **`hatch`** = the same place, any pose (a
  man standing in the hatch with a shotgun: `pose: "aim"`; `face` steps turn him) · `roof` (standing on the roof deck behind the ring).
  Points: `nose`, `tail`, `roof`, `hatch`, `engine`, `feed` (the belt side of the gun, left), `door`, `rear_door`.
- **The roof gun**: `gunfire { vehicle: "<id>", kind: "hmg", bursts: [[t0, n, gap?]], target | targets }` — rounds past the belt (+ fed belts) do
  not fire, the dry clack at the first missing one, the tracers go AT the targets, a heavier flash (`size` 1.5), brass onto the roof, the gun
  kicks back with each round; drop the dead with crowd `kill` waves on the same beats ("it hammers the first rank flat").
- **Step `feed_belt: "<humvee id>" | { veh, n? (100), dur? (1.4) }`** (an actor standing at the vehicle's side, by the gun's left): a full
  `belt_box` lifted up (pose `feed_up`, both hands IK on the gun's feed point), the new belt in at t + 0.6 × dur (the vehicle's `feeds`).
- "It ploughs down the hill road through the dead" = a `path` through a crowd + the existing run-down (vehicles run down the dead).
- The white prison transport van = `van { color: "#f4f5f2" }` (no text: draw nothing on it), the staff bus = `bus` (both checked; the 2-D bus
  takes `moves`, not `path`).
- Limits: the gunner's cut is a straight line at the rim (seen from very low, his waist may show a little above the rim edge); the gun layer
  sorts in front of the gunner only while the bore comes toward the lens; no radio / interior detail (Day 23's radio = an insert or `screen`).

## H2-E039 pass B: the forklift tips a stack (2026-11-23)
- Forklift **`mast: [[t, deg]]`** — the forks tipped (− back / up, + forward / down) about the mast foot; any forklift.
- Steps on its driver (`ride: "<forklift>"`, or `veh` on anyone): **`fork_lift: { to? (1), dur? (1.2) }`** (keys `lift`) and **`fork_tilt: { deg? (−8),
  dur? (0.8) }`** (keys `mast`); foley `forklift-hydraulic` on each, `forklift-engine` with `run`. The stack on the forks = `car_stack` with
  `tip: { t, away: true }` timed on the lift (set-pieces.md "H2-E039 pass B"). Give the forklift a night colour in dark plates (`color: "#a07e22"`).
- Humvee (pass A) fixes: a slimmer rear bumper at the body line (the tyres show under it from behind), the ring gunner seen from behind / in
  front holds the grips with his elbows out.

## H2-E039 pass C: the 3-D forklift (2026-11-24)
`kind: "forklift"` + `mesh: true` draws it in 3-D with the motion-24 kit (any level; without `mesh: true` the old flat side view stays, every
level): body, counterweight, overhead guard, seat + wheel, mast (tilts about its foot: `mast` / `fork_tilt`), carriage + forks (`lift` /
`fork_lift`, 1 = 2.7 m), tilt rams; `beacon: [[t0, t1]]` (a range list, not `true`). E039 Day 49: `view: "rear", yaw: 32` under the tall stack
(plate_tip `away`: set-pieces.md "H2-E039 pass C").

## H2-E037 pass B: the line truck (2026-11-29)

A power company bucket truck, always 3-D (the motion-24 kit; `channel/h2/src/stage/99z_e037b_truck.js`). Opt-in by its kind name.
`{ type: "vehicle", kind: "line_truck", id, x, y | moves | path, s?, face?, yaw?, color? (white), boomColor? / bucketColor? ("#e7b923"),
innerColor?, run?, lights?, beacon? (amber roof beacon), boom?: { slew?: deg | keys (0 = stowed over the tail, 90 = out to its right side,
−90 left, 180 over the cab), elev?: deg | keys (−3 = on its rest, 70 = up), ext?: 0..1 | keys (the upper section telescopes +4 m) },
rattle?: [[t0, t1]] (boom + bucket shake: a thrashing dead lineman), swing? (true: the bucket lags on a slew), lanyard? (a harness strap tip →
bucket), bonnet?: 0..1 | keys | { at, dur?, close? } (lifts at the front, the engine + battery show), bins?: 0..1 | keys | { at, dur?, close?,
side? } (the tool compartments' doors swing up: an axe, coiled cables inside), outriggers?: 0..1 | keys, start?: t | { at, cough? (1.1) } (cranks,
two black coughs + jolts, catches: runs from then on unless `run` is written), dead? (flat battery: no lights) }`.
Seats: `driver` / `passenger` (cab), `bucket` / `bucket2` (standing in the level bucket, cut at its rim, riding the boom — a dead lineman =
the `dead_lineman` cast + `cycle: { name: "z_strain" }` + `rattle` + `lanyard`), `bed` (on the body deck). Boarding: `board { vehicle, entry:
"bucket" }` (the stowed bucket behind the tail) / `entry: "front"`. Points: `engine`, `bonnet`, `battery` (Sol's hands on the battery swap),
`bin_l` / `bin_r`, `step`, `door`. Helpers: `H2Stage.E037B.truck.bucketPt(S, id, t)` / `tipPt` / `boom(o, t)`.
Recipes — Day 39: across the road, `boom { slew: 60, elev: 40, ext: 0.3 }`, `rattle`, `lanyard`, `outriggers: 1`, `bins { at }` for the raid
(the axe / gloves / coil = props taken out). Day 47: `bonnet` up, a `car_battery` prop carried from a verge car, `start { at }`; the fight round the
cab; both riders `seat: "bucket" / "bucket2"` (`bucket_ctrl` on the operator), boom keys up → slew over the `dead_sea { faces, look: up }` →
down onto the deck; `alight` / a `go` onto the deck plate. The truck is big: keep it ≥ 1/3 frame away or the raised bucket leaves the top.
Foley: engine-crank / engine-catch, forklift-hydraulic (the boom moving), boom-rattle, bonnet-open / bonnet-slam, bin-latch.

## Motion 51: a `path` on a 2-D vehicle (2026-11-29)
A road vehicle without a 3-D mesh (bus, ob_truck, lorry, minibus …) takes `path` / `legs` at motion ≥ 51: the curve is laid out in stage px
and driven as `moves` (same `dur` / `speed` + `ramp` / `ease` keys as motion 24; one `face` per shot = the first leg's direction unless written;
a vehicle with both `moves` and `path` keeps its moves and validate-time warns). Below 51 a 2-D vehicle ignores `path`. Notes: set-pieces.md "Motion 51".

## H2-E037 pass C: in / out of the bucket where it is (2026-11-29)
No motion level (opt-in keys). Module `channel/h2/src/stage/99z_e037c_bucket.js`. One actor throughout — never `hide` a rider + `show` a ground
twin (board-check TWIN). board-check and cross-check stay clean.
- **Out of a raised bucket**: rider step `{ t, alight: { vehicle, from: "bucket", to?: [x, y] | "<plates_meta spot>", how?: "step_over" | "hop",
  via?: [[x, y] | "<spot>", …], over?: "front" | "left" | "right" | "back", dur?, ground?: "<ground id>" | "plate" } }`. At `t` he lets go,
  turns to the rim (hands on it), a knee up, pushes up, crouches ON the rim at the bucket's CURRENT boom pose, then steps down (step_over,
  1.7 s) or hops (1.35 s) to `to` — through each `via` point first (a crash barrier's top: `via: ["barrier"]`, +0.25 s each). The wall he
  crosses = `over`, else the one nearest `to` (front / left / right; the boom side only when named). His legs stay behind the bucket wall
  (a clip by the bucket's own silhouette below the rim) until he is on the rim; over a wall the camera cannot see he stays behind the bucket
  and lands behind it. Default `to` = just outside that wall at the bucket floor's level (a bucket resting on a deck). His size carries on
  from the bucket (a constant stage ground) unless `ground` names one (`"plate"` = the plate's lines) or the actor has `s`.
- **Into a lowered bucket**: `{ t, board: { vehicle, entry: "bucket", how: "step_over" | "hop", seat?: "bucket" | "bucket2", over?, dur?,
  pose? ("stand"; "bucket_ctrl" = hands on the controls), gait? } }` on a bucket that is NOT stowed (or any bucket with `how` step_over / hop):
  he walks to the wall nearest him and climbs over the rim into the bucket where it is (lower it to the road with a negative `elev`, e.g.
  `boom: { slew: -90, elev: -21 }` = the bucket floor on the road beside the truck); he rides from the climb's start. A stowed bucket with
  no `how` keeps pass B's tail entry.
- `H2Stage.E037B.bucketWalls(S, id, t, seat?)` → `{ front|back|left|right: { rim, out, seen } }` (screen points) to place `to` / `via`.
- Foley: the climb + the landing ride the boarding events (`climb`, `land`). Demo `episodes/H2-E037_electrician_zombie/h2/_engine_C/`
  shots `C1_out` (sh_s8_029 rebuilt: both of them over the rim, via the barrier top, onto the deck) and `C1_in`.

## Code vehicles: car … plough, haul truck, helicopter, ambulance (engine passes 2026-10-21/22)

(moved here verbatim from the core `H2_SHOT_GUIDE.md` on 2026-12-01.)

**Engine pass 2026-10-21 (after H2-E005) — use these instead of the old workarounds:**
- **Vehicles**: `{ type: "vehicle", id, kind: "car"|"van"|"pickup"|"recovery"|"lorry"|"livestock"|"plough", x, y (wheels on the
  ground), s?, face?, color?, cabColor?, glass? (0..1), moves: [{ at, dur, to: [x, y], ease? }] (reversing = moving against
  `face`), run: [[t0,t1]] (shake + exhaust), lights: [[t0,t1]], beacon: [[t0,t1]] (flashing roof light: recovery, plough),
  ramp: [[t, 0..1]] (livestock: 1 = rear ramp down on the ground, 0 = shut), z? }`. Riders: actors with `ride: <id>` and
  `seat` — car `driver`/`passenger`, van `driver`, pickup `driver`/`bed`/`bed2`, recovery `driver`/`bed`, lorry/livestock
  `driver`, plough `driver`/`back`/`back2`; they are drawn inside, seen through the window. When a vehicle painted on the plate
  must move, frame the shot so the painted one is out of view (or cover it with a `shape` in the ground colour) and use a
  code vehicle instead.

**Engine pass (H2-E008, 2026-10-22):**
- **Haul truck** `{ type: "vehicle", kind: "haul", id, x, y (wheels on the ground — or the lake bottom: wheels may stand in
  water), s?, face?, moves, run, lights, flash: [[t0, t1, rate?]] }`: a two-storey mine haul truck (900 × 470 rig units: a
  person = 100), yellow, tipper body over the rear wheels, canopy over the cab, the cab up on the front deck reached by a steep
  steel ladder from the front bumper (ladder foot at rig [432, 0], top [392, -300] — climbers use these × s), deck rail. `flash`
  = the blast code on its roof work lights (three short, one long, repeating; `rate` 2 = twice as fast) with a big halo that
  reads even when the truck is tiny (far shots: s 0.03–0.08). Seats `cab` (standing at the wheel behind the windscreen) and
  `deck` / `deck2` (the open front walkway left / right of the cab: drawn IN FRONT of the body). Any `vehicle` takes `water: <stage y>`:
  everything below that y is cut away (wheels standing in a lake). Moss is never painted on a plate: always this object. **Helicopter** `kind: "heli"` (small, no wheels; `y` = its belly
  in the sky; `moves` to fly it; the rotor spins while `run` or always when no `run`).

**Engine pass (H2-E007, 2026-10-22):**
- **Ambulance** `{ type: "vehicle", kind: "ambulance", id, x, y (wheels on the ground), s?, face?, moves, run, lights,
  beacon: [[t0, t1]] (the two roof beacons flash blue), rear: [[t, 0..1]] (the back doors at the left end: 0 = shut, 1 = wide
  open, dark empty body), z? }`: a white box ambulance (320 × 176 rig units: a person = 100; ≈ 6.5 m long, 2.8 m tall — size it
  from the plate's ground line), cab to the right, a red side band (as the painted Kiln Lane ambulances). Seats `driver` (behind the windscreen) and `back`.
  A silent roll = `moves` with no `run`; driving = `moves` + `run`; turning round = `face`.

## H2-E042 vehicles — cruiser, flatbed_ramp, iron_beast, armored pickup & plunge_off (2026-12-02, opt-in)

Added for `H2-E042` (`Outlaw Biker`, `99zn_e042a_biker.js`, `99zn_e042b_ironbeast.js`, `99zn_e042b_bridge.js`); 100 % opt-in, zero impact on older episodes.

- **`cruiser` (3-D V-twin highway cruiser motorcycle, Motion 27 + Motion 52 compatible):**
  `{ type: "vehicle", kind: "cruiser", id, x, y, face?, color?, electric?: true, stripped?: true, baffle?: 0..1, rack_gun?: "sawn_off" | "shotgun" | "rifle" | "crossbow", chalk?: true, bent?: true, wobble?: [{ at, dur, amp?, roll? }], run, lights, path, jump, skid, ... }`
  Low slung cruiser silhouette (raked chrome forks, wide swept handlebars, teardrop tank, V-twin finned engine + dual cloth-wrapped exhausts, low saddle + pillion pad). `electric: true` swaps V-twin/pipes for Nora's matte-black hybrid battery pack & hub motor (silent cruise); `stripped: true` strips saddlebags/fenders for the bridge jump; `chalk: true` draws three white chalk bars on the tank; `rack_gun` mounts a quick-draw weapon along the front fork; `bent: true` tilts the front fork asymmetrically (`7.5°`); `wobble: [{ at, dur, amp?, roll? }]` adds high-speed handlebar tank-slapper oscillation after landing. Seats `driver`, `pillion` (works natively with `ride_strike` / `ride_shoot`). Points: `bars`, `tank`, `exhaust`, `saddle`, `fork`, `rear_wheel`.
- **`flatbed_ramp` (3-D flatbed tow truck with tilted ramp bed):**
  `{ type: "vehicle", kind: "flatbed_ramp", id, x, y, face?, color?, ramp?: 0..1 (default 0.72), beacon?, lights?, ... }`
  Heavy flatbed recovery truck whose rear steel deck pivots into an angled motorcycle jump ramp (`ramp: 0` flat → `1` steep). Seat `driver`. Points: `ramp_lip`, `ramp_foot`, `cab`, `winch`.
- **`iron_beast` (alias `plow_truck` — 3-D armoured highway winter V-plow truck):**
  `{ type: "vehicle", kind: "iron_beast" | "plow_truck", id, x, y, face?, color?, stage?: "stock" | "welding" | "armored", vplow?: bool, grille?: bool, flanks?: bool, caged_lamps?: bool, flash_twice?: t, horn?: [[t0, t1]], axle_snap?: t, snap_roll?, snap_yaw?, run, lights, beacon, smoke, path, ... }`
  Massive 3-axle diesel winter truck (`stage: "stock"` yellow straight plow → `"welding"` half-armoured → `"armored"` flared steel V-plow, welded rebar cab window grilles, bolted highway-guardrail flank armour, caged lamps, dual chrome roof air-horns, vertical exhaust stack, smoking wake behind dual rear tyres). `flash_twice: t` blinks the headlamps twice; `horn: [[t0, t1]]` emits acoustic shock arcs + foley `boat-ship-horn`; `axle_snap: t` snaps the front axle with sparks, hood smoke, nose drop & sideways wedge + foley `chain-snap-taut`. Seats `driver`, `passenger`, `step_l`, `step_r`. Points: `nose`, `wing_l`, `wing_r`, `hitch`, `cab_step`, `horn`, `stack`, `roof`, `tail`, `door`. Pair with crowd `plow_crush` (`guide/set-pieces.md`).
- **Armored `pickup` opt-in keys & roof hatch seat:**
  Existing 3-D `kind: "pickup"` gains opt-in `armored: true` (steel bull-bar ram bumper, bolted door/bed flank plates, windscreen rebar, rollbar), `hatch: 0..1 | [[t, v]]` (circular steel roof-hatch ring + hinged lid + waist-up `seat: "hatch"` clipped cleanly via `VEH.pickup.riderCut`), and `flood: [[t0, t1]]` (twin roof floodlight pods + glow).
- **3-D vehicle `plunge_off` (off a bridge lip into ocean):**
  Any 3-D vehicle accepts `plunge_off: { at, dur? (1.4), vx? (190), vy0? (18), g? (640), roll? (165), pitch? (-68), yaw? (44), wheel_trip?: true, trip_dur? (0.24), reverse_shove?: true, water_y?: 980, splash?: true, splash_size? (3.4) }`. With `wheel_trip: true`, one wheel catches the narrow ramp and twists sharply before pitching & rolling nose-down below ground level (suppressing deck shadow/headlight beam automatically); clips cleanly behind `water_y` into a huge sea-foam splash crown + expanding ripple ring, submerges riders, and fires foley `cp-scrape-metal` + `splash-body`.
- **3-D vehicle `chasm_x: [x0, x1]` & `no_ground: [[t0, t1]]` (airborne chasm jump polish):**
  On any 3-D vehicle (`cruiser`, `pickup`, `car`, etc.), `chasm_x: [xMin, xMax]` (stage X span of an open bridge gap) or `no_ground: [[t0, t1]]` suppresses the deck ground shadow and flat road-surface headlight cone while over open ocean air, while keeping the convex headlamp lens & halo glowing cleanly on the vehicle body across the full jump.
- **V-Plow stalled-car parting `plow_shove` & 3-D `suv` (Pass E, `99zx_e042e_plow_cars.js`, 2026-12-06, opt-in):**
  Any stalled 3-D `vehicle` (`car`, `suv`, `van`, `pickup`, `saloon`, `police_car`, etc. — including the new 3-D `kind: "suv"` 5-door highway SUV with roof rails & seats `driver`/`passenger`/`back`/`back2`) accepts:
  `"plow_shove": { "by"?: "ib", "at"?: 1.45, "to": [665, 672], "yawTo"?: -32, "roll"?: -10, "jolt_roll"?: -6, "dur"?: 0.62, "hit_dist"?: 85, "done"?: false, "sparks"?: true }`
  - `done: true`: already shoved aside before `t = 0` — holds `to` (if given), `yawTo` (`steer: false`), and `roll` continuously without sparks or foley.
  - Otherwise, contact `tHit` uses explicit `at` or auto-scans `0 .. shotDur` (`1/30 s`) for the first frame where `by`'s V-plow prow (`[256, 22, 0]`) or left/right wing (`[198, 22, ±86]`) enters `hit_dist ?? (92 * P_by.s)` px of `[x, y]`.
  - Before `tHit`, sits still at `[x, y]` with initial `yaw` (`steer: false`); over `[tHit, tHit + dur]` (`expoOut` `1 - (1 - u)^3`), shoves `[x, y] -> to` (updating live 3-D footprint z-sort & `PLX28` depth so the plow truck and trailing bikes sort cleanly without z-popping), spins `yaw -> yawTo`, shudders into `roll` (`roll * e + sin(u*pi) * jolt_roll`), emits bright orange/white grinding metal sparks + dust/paint chips at the fender edge (`sparks !== false`), and fires automatic foley `cp-scrape-metal` (`vol: 0.9`); holds cleanly after `tHit + dur` and fuses seamlessly in `fuse-takes.mjs`.


## H2-E044 pass B — vehicle `water_crash` (flooded Level 4 sump, 2026-12-06, opt-in)
Module `channel/h2/src/stage/99zw_e044b_5water.js` (`fuse-takes.mjs` shifts & merges `water_crash` across takes).
- **Vehicle `water_crash`:**
  Any 2-D or 3-D `OBJ.vehicle` (including `kind: "minibus"`) accepts `"water_crash": { "at": 1.15, "water_y": 790, "sinkTo"?: 0.82 (0..1 hull submergence), "dur"?: 2.2, "pitch"?: 16 (nose-down deg in `face` direction), "splash"?: true, "gurgle"?: [1.25, 4.30] | true }`.
  At `at`, the vehicle hits `water_y` nose-first with a white foam splash crown, airborne droplets, and expanding wake rings; clips cleanly at the undulating waterline (`water_y`) as it pitches nose-down and settles to `sinkTo`, dims headlamps into murky underwater cones, and emits underwater muffled horn vibration rings + rising grille air bubbles during `gurgle` that stop cleanly at `gurgle[1]` when the horn dies.
  `{ "type": "vehicle", "id": "van1", "kind": "minibus", "x": 540, "y": 640, "s": 1.18, "face": 1, "lights": true, "moves": [{ "at": 0, "dur": 1.15, "to": [1080, 800], "ease": "in" }], "water_crash": { "at": 1.15, "water_y": 790, "sinkTo": 0.80, "dur": 2.1, "pitch": 16, "gurgle": [1.25, 4.30] } }`
- **Slope `pitch` & `plow_crowd` (`99zz_e044p_polish.js`, 2026-12-07, opt-in):**
  Any 2-D/3-D `OBJ.vehicle` accepts `"pitch"?: deg | [[t, deg]]` (tilts nose around its ground wheel contact along sloped ramps until `water_crash` hits) and `"plow_crowd"?: true | { "radius"?: 95, "style"?: "side" | "back", "dur"?: 0.45, "from"?: 0 }` (triggers crowd knockdown along the vehicle's swept path).
