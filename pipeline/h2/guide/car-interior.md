# H2 guide module — car interiors (scenes inside a moving car)

Engine pass 2026-11-23 (owner: "seats inside the car and cars on the move, for the scenes inside the car"). Code:
`channel/h2/src/stage/99f_car_cabin.js` (+ one hook line in `30_shot_runtime.js`: the object-seat branch calls `OBJ[type].seatCur`, and
`car_cabin` sorts with the actors; one line in `96_motion_24_27_3d.js`: vehicle `cruise`). Additive, no motion level (the "37" in `cab37_*` / `CAB37` / `cruise37` is the pass tag, not motion 37): older shots draw exactly
as before. Demo (not the video): `episodes/H2-E018_teacher_zombie/h2/_demo/cab37_gen.mjs` → `cab37_demo.json` (8 shots) → `node
pipeline/h2/preview.mjs episodes/H2-E018_teacher_zombie --file h2/_demo/cab37_demo.json --tag cab37`.
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first). Exterior cars, their keys and riders: `guide/cars.md`, `guide/vehicles.md`.

## What to use for which line

| The line | Build it with |
|---|---|
| "You drive on, Mia beside you, Leo asleep in the back" (people + the car moving, wide) | `car_cabin` `view: "side"` — the car cut away on the camera side, the plate sliding past |
| A conversation in the front seats, faces | `car_cabin` `view: "front"` — from the bonnet, looking in through the windscreen |
| What they see ahead / the road coming at them / the backs of their heads | `car_cabin` `view: "rear"` — from the back seat, looking forward |
| The driver's eyes on the road, hands on the wheel (POV) | the E027 `dashboard` object (`guide/cars.md` "Objects") |
| The car seen from outside driving along, held in frame | a 3-D vehicle with `cruise` over a `plate_scroll` (below) |
| The car crossing the frame / turning / arriving | a vehicle with `moves` / `path` as before (`guide/vehicles.md` "Motion 24") |

The PLATE of a cabin shot is the OUTSIDE: a landscape / street plate painted with no car in it (the cabin is code). Side view: a lateral
eye-level plate (a road and land running across the frame: `fields_storm_day`). Front / rear view: a plate looking ALONG a road to its
vanishing point (`highstreet_day`); give that point as `vp`.

## `car_cabin`

```json
{ "type": "car_cabin", "id": "cab", "view": "side", "speed": 0.9, "steer": [[0, 0], [2, 0.3], [3.5, 0]], "bumps": [1.2], "rain": true, "color": "#6b7f5a" }
```
Riders: `{ "who": "you", "x": 960, "y": 900, "ride": "cab", "seat": "driver" }` (x / y are ignored while riding; `rideOn: [[t0, t1]]` as for
vehicles). Seats: **`driver`, `passenger`, `back`** (behind the driver), **`back2`** (behind the passenger), **`back3`** (the middle of the
bench). Left-hand drive; `rhd: true` puts the wheel on the right. One rider per seat (validate warns).

**Views** (the drawing fills the frame at the default size; the camera may push in / pull out a little — keep `cam` still or a slow drift,
the car moves, not the camera):
- **`side`** (default `s` 6.2: the whole car, ≈ 80 % of the frame width, riders ≈ 40 % of the frame height — a full shot) — the car cut away
  on the camera side like a theatre-set section: the near lower body, the wheels (they roll with the speed), the roof skin, bonnet + boot,
  head / tail lamps; inside: the far door with its windows (the plate shows through), headliner, dome lamp, mirror, dashboard + wheel,
  the seats. `face: -1` = nose to the left (then the near seats are the passenger's side). Near seats (driver + back with `face` 1) sit
  in front; the far seats (passenger, back2) a little back and up so their faces show behind the near riders; `back3` between. The plate
  slides past toward the tail (mirrored tiles: no seam), blurred with speed. `scroll` = plate px / s at speed 1 (520). `bands: [{ y: [y0,
  y1], k }]` = strips that slide at k × (far land slow, road fast); default one strip. `x` / `y` move the car (default: centred, wheels on
  y ≈ 875); the ground under it is the plate's — use a plate whose road / ground lies near y 850–900.
- **`front`** (default `s` 9.5) — from the bonnet: the bonnet, A-pillars, roof, wing mirrors; through the windscreen the driver (screen
  right with LHD) and passenger, the back row behind / beside them, the rear window with the road running away. The steering wheel turns
  with `steer`, the driver's hands stay on its rim. Everything around the car = the plate flowing AWAY from the camera (two copies zooming
  out about `vp`, cross-faded) + roadside posts receding.
- **`rear`** (default `s` 10) — from behind the back seat: the backs of the front seats with headrests, the riders' heads above them, the
  dashboard, the mirror, the windscreen and side windows with the plate flowing TOWARD the camera about `vp`, posts coming at you. Back-row
  riders are big over-the-shoulder figures at the bottom corners (seen from behind; validate does not count them for framing).

**The drive** (all keys are pure functions of t):
- `speed: 0..1.5 | [[t, v]]` (0.8; 1 ≈ 50 km/h; 0 = standing: no flow, only the idle shake unless `run: false`).
- `steer: −1..1 | [[t, v]]` — − = a left turn: the wheel turns, the riders lean out of the turn (front / rear views), the view outside slides.
- `brake: [t | [t, hold]]` — the riders are thrown toward the nose and spring back (give the speed keys a drop too); a drop in `speed`
  alone also throws them forward (proportional to the deceleration).
- `bumps: [t…]` — a pothole: cabin + riders bounce (riders a beat later). `rough: 0..1` road judder (0.25 while moving).
- `crash: t | { at, power }` — the speed dies in 0.12 s, the riders are thrown forward hard and back, the car shakes (the outside does not).
  Pair it with `crack` and an SFX impact.

**Inside / outside extras**: `night: true` (darker cabin, dash glow, lamps on, a blue wash), `lamps: false` (night: no street-lamp light
sweeping through the cabin), `posts: "pole" | "lamp" | "tree" | false` (front / rear: roadside posts, default pole / lamp at night; side:
off unless set — then they flick past in FRONT of the car), `road: { lane: dx }` (front / rear: lane dashes from `vp`, dx = px from the vp
at the bottom of the frame — only on a plate whose road has no painted lines), `rain: true` (streaks + drops on the glass; front / rear wipers
run by themselves), `wipers: true | [[t0, t1]]`, `crack: t | [{ at, u, v }]` (a star in the windscreen / side glass, u / v = 0..1 across the
glass), `glare: [[t0, t1]]` (headlights flaring from outside), `slap: [{ t, win, u, dur }]` (a dead hand slaps the glass from outside, holds,
drags down with a smear; `win`: side `front` | `back`, front view the windscreen, rear `windscreen` | `left` | `right`), `flow: false`
(the outside stands still: parked), `blur: false`, `hands: false` (the driver's hands leave the wheel to its pose). Colours: `color`
(body), `trim`, `seat`, `lining`. Every field is checked by validate (an unknown field warns).

**Riders' poses.** With no pose step a rider sits in the seat pose of the view (driver: hands on the rim; others: hands in the lap; front
view facing the camera, rear view from behind). A pose step keeps the rider seated: a named pose becomes its ARMS on the seated legs
(`{ t, pose: "point" }`, `"cower"`, `"phone_call"` …; `"stand"` = back to the seat pose). In the front / rear views side-view arm poses read
as gestures to the side — prefer `look`, `expr`, `say` / `expr: "talk"`, small arm poses. Expressions, talk, blinks, props in hand work as
anywhere. The riders lurch, bounce and lean with the drive by themselves — no hand-made shake steps for the road.

**Other figures**: an actor OUTSIDE the car seen through the glass needs a `z` between the outside (cabin z − 20) and the far wall (− 10):
`z: 2985` with the default cabin z 3000; an actor in front of everything (something crossing the camera) `z` > 3000.

**Sound**: engine / road loop by speed, wipers, rain on the roof, the brake squeal, the crash — SFX by hand (`sfx-find.mjs car interior`).

## `plate_scroll` + vehicle `cruise` — the car seen from outside, held in frame (a tracking shot)

```json
{ "type": "plate_scroll", "speed": 650, "bands": [{ "y": [0, 600], "k": 0.3 }, { "y": [600, 1080], "k": 1 }] }
{ "type": "vehicle", "kind": "car", "id": "car", "x": 900, "y": 905, "face": 1, "run": [[0, 99]], "cruise": 520 }
```
- `plate_scroll { speed: px/s | [[t, px/s]] (+ = the world moves screen-left: a vehicle driving right), band?: [y0, y1] | bands?: [{ y, k }],
  blur?: false }` — the plate (mirrored tiles) slides under every actor / vehicle, blurred with speed. Bands: far strip slow, road fast. A
  painted car / person in the plate slides too — use a plate with nothing that should stay put.
- vehicle `cruise: units/s | [[t, v]]` (3-D vehicles: motion ≥ 24 or `mesh: true`) — the wheels roll and the speed effects run while the
  car holds its `x, y` (no `moves`). Match it to the scroll: wheels look right at cruise ≈ scroll speed ÷ the car's `s`.

## Army-truck cab (`body: "truck"`, engine pass 2026-11-24)

Owner on H2-E018 (24:38–26:47): "the scene inside the truck is not reasonable" — painted cab plates with stick figures on guessed chairs and
props hanging in the air. Code: `channel/h2/src/stage/99g_truck_cab.js` (registers `CAB37.BODIES.truck`; `99f_car_cabin.js` dispatches to
it). Additive, no motion level: a cabin without `body` draws exactly as before. Demo: `episodes/H2-E018_teacher_zombie/h2/_demo/truckcab_gen.mjs`
→ `truckcab_demo.json` (`preview.mjs … --file h2/_demo/truckcab_demo.json --tag truckcab`). Built in E018 p05 / p06 (sh_s5_055 … sh_s6_019).

```json
{ "type": "car_cabin", "id": "cab", "body": "truck", "view": "side", "speed": 0.7,
  "fit": { "radio": { "talk": [[0.4, 5]] }, "rack": "rifle", "extinguishers": 2, "box": { "out": [[0.2, 0], [0.85, 1]], "open": [[0.9, 0], [1.5, 1]] },
           "can": true, "lap": [{ "seat": "back" }, { "seat": "back2" }] } }
```
A forward-control (cab-over) military truck cab with a crew row, olive like the exterior `army_truck`: flat upright two-pane windscreen,
steel dashboard with gauges, a near-horizontal wheel, gear lever, ribbed floor. **Right-hand drive by default** (British Army; `rhd: false` =
wheel on the left). Every rider sits ON a bench (hip on the cushion, thighs level, feet flat on the floor — pose `truck_sit`).
- **Seats**: `driver`, `mid`, `passenger` (front bench) + `back` (behind the driver), `back2` (behind the passenger), `back3` (middle) on the
  crew bench. `fit.crew: false` = a short two-door cab (no crew row; the rear wall right behind the front bench).
- **Views**: `side` (s 5.6) = the near wall cut away like a set section: roof / front face / floor slab cut edges, benches, feet on the floor,
  the box under the passenger place, the front wheel under the cab turning, the canvas-covered bed behind. `face: 1` (nose right) shows the
  truck's LEFT side (passenger + back2 near), `face: -1` the driver's side. Wheels on stage y ≈ 1037 by default — `ground: <y>` puts them on a
  plate's road. `front` (s 9, the cab face low in frame) = from ahead through the two panes: front bench, the crew peeking between, the rack
  on the rear wall; a `mid` rider sits behind the centre pillar (use it in side / rear). `rear` (s 9) = from the crew bench: the front bench
  back with its extinguishers, the dashboard radio, the windscreen + door windows with the road coming at you; crew riders are big
  over-the-shoulder figures in the corners.
- **`fit`** — the fittings are part of the drawing (they sit on their surfaces and ride with the cab; never loose `prop` objects in a cab):
  `radio: true | { talk: [[t0, t1]] }` (a set on the dashboard; talk = lamp blinks + rings from the speaker; side + rear, its back in front);
  `rack: "rifle" | "empty" | { gun: true, until: t }` (rear wall above the passenger-side crew place; `until` = lifted out at t — pair it with
  the rider's `wear: "rifle_slung"`; front view, an edge-on stub in side view); `extinguishers: 0..2` (+ `band`) clipped to the back of the
  front bench (side + rear); `box: true | { out, open, mags: 6, rations: true }` (the steel box under the passenger place slides forward and
  opens — magazines + a rations crate; side view); `can: true | "#hex"` (10 L water can on the floor between the rows; side);
  `lap: [{ seat, item: "retort_stand" | "carbine", rot, dx }]` (a long thing across a seated rider's thighs, rides with them; side view);
  `card: { at, to: "passenger", off: 0.8 }` (the driver's free hand leaves the rim `off` s before `at`, reaches across and lets a laminated
  card go at `at` — it drops into that lap; any view).
- **Rider poses** (every cabin, not only the truck): an arms ARRAY works on the seated legs (`{ arms: [{ ik: [-24, -40] }, { ik: [12, -27] }] }`);
  `"wheel"` in it = that hand keeps the seat's grip (`{ arms: ["wheel", { a: 60, e: 60 }] }` = one hand on the rim); a full pose object with
  its own `legs` (e.g. `lean: 30` to reach down into the box) is kept as written.
- **Plates**: side = a lateral plate with its ground near the wheel line (`meadow_dawn`, `primary_x_day`, `layby_dusk`); front / rear = a plate
  along a road with `vp` (`hillroad_day` [950, 250], `highstreet_day` [1460, 580]); dawn on a day plate = `light: "dawn"` + a cool tint.
- **Truck limits**: laps, box and can draw only in the side view; in the side view the far-lane rider sits behind the near one (the driver is
  mostly hidden behind the passenger with `face: 1` — use `face: -1` or the front view for her); the rack rifle in the front view sits high on
  the rear wall (it can read as "on the roof" at a glance); the front view is mostly the flat cab face — push the camera in to the panes.

## Known limits

- The front / rear flow is a cross-faded zoom of one plate: fine in motion, it can look doubled on a plate with big sharp shapes close to the
  camera — keep the speed ≥ 0.5 or `flow: false`.
- Side view: the far riders are drawn over the near seat backs (a cheat, so their faces show); the ground under the car is the plate's, so
  the plate's road must be near the wheel line.
- Back-row faces in the front view peek beside the front riders (they are smaller and higher); a `back3` rider in the rear view blocks
  the windscreen — use it only for a beat.
- One cabin per shot; no doors that open (cut to an exterior vehicle shot with `door`).
