# H2 guide module — cars

Cars (E027: the four story cars + show cars): keys, motion, spin, jumps, objects and recipes for car shots. At motion 24 the generic
`car` / `saloon` / `police_car` / `pickup` / `van` are 3-D bodies: `guide/vehicles.md` "Motion 24: 3-D vehicles".
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).

## Engine pass (H2-E027 cars)

Code: `channel/h2/stage.js` block `// ── H2-E027 cars ──` … `// ── H2-E027 cars END ──` (just before `window.H2Stage`) + one line in
`tractorAt` (`car27Lift`: the jump arc / float bob). Additive: every older vehicle kind draws exactly as before. Demo (borrowed plates,
E026 stand-in cast): `episodes/H2-E027_f1-driver_zombie/h2/_demo/cars_demo.json` →
`node episodes/H2-E027_f1-driver_zombie/h2/_demo/cars_preview.mjs --file cars_demo.json --tag <t> --shots <ids>` (`--validate` = run
every shot through the engine, no browser). No text, numbers or logos on any car (the Tesla name is narration only).

### The four story cars + show cars (`{ type: "vehicle", kind, id, x, y (tyres on the ground), s?, face?, color?, … }`)
Rig units: a person = 100 (1.8 m), nose to the right (`face: -1` = to the left). Drawn by the block: body with cut wheel arches, shaded
lower body, seams, mirror, glass pieces (riders behind show through), own rims (rotating spokes, brake caliper, motion-blur disc above
≈ 260 units/s), lamps with soft glows, head-on / tail-on drawings.
- **`roadster`** (238 × 67, ≈ 4.3 m) — the Tesla Roadster: white, long sloping nose, black glass roof, side scoop, dark aero rims, red
  calipers, three thruster bells under the floor. Seats `driver`, `passenger`.
- **`rally`** (212 × 78) — Hugo's boxy 80s group-rally hatch: bottle green (#1f5a38), flared arches, roof air scoop, two round spot lamps on
  the bonnet (`spots`), black mud flaps behind the wheels (they flick back with speed and bounce), cream cross-spoke rims, roll-cage bar in
  the rear window, long soft springs (`susp` 1.8: bigger dive / bounce on every landing). Petrol: `run` = shake + exhaust. Seats
  `driver`, `passenger`.
- **`saloon`** (280 × 81, ≈ 5 m) — the long black electric saloon, no badges: chrome window line, flush handles, shoulder highlight,
  slim lamps. Seats `driver`, `passenger`, `back`, `back2`.
- **`rocket`** (258 × 70) — the white single-seat prototype: open cockpit with an EMPTY seat (seat back, harness straps hanging over the
  rim, small wheel), aeroscreen, roll hoop fin, rear wing on two posts, black lower body, five of its ten thruster bells visible, slim
  headlights. It drives itself: no rider (seat `driver` exists if ever needed).
- **`showcar`** `style: "a"` hatchback (red) · `"b"` SUV with roof rails (blue) · `"c"` low coupe (yellow) · `"d"` saloon shape (silver);
  any `color`. Seats `driver`, `passenger`, `back` (the dead shut inside: riders with a `bang` cycle). Under hall spotlights a soft
  light band glides across the body (always on for show cars; `sheen: true` on any of the four).
- **`transporter`** (940 × 222, ≈ 17 m) — two-deck car carrier: red cab (`color`), grey deck frame (`deck`), six plain cars on the decks
  (`cars: ["#hex", …]`, up to 6). **`box_truck`** (450 × 200) — parked white 7.5 t box lorry, panel seams, rear shutter rail. Both are
  generic vehicles (moves / tilt / lights / hazard / riders `driver`).
Riders sit in a low reclined driving pose (hands to the wheel for `driver`, hands on the lap for the others: `VEH[kind].seatPose`); seat
roots are tuned so a head sits in the window. A pose step on the rider overrides it.

### Keys of the four cars (+ show cars)
- Lights: `lights: [[t0, t1]]` (lamps + soft glow + a long beam fading out ahead; `beam: false` = glow only), tail lamps glow with them;
  **brake lights** come on by themselves while the car decelerates. `hazard: [[t0, t1]]` = amber indicators blink (side, nose and tail
  faces). `spots: [[t0, t1]]` (rally) = the bonnet lamps blaze with a wide beam.
- **`thrust: true | [[t0, t1]]`** (roadster, rocket) — the cold-gas roar: white jets under the floor (flickering, raked back with speed,
  streaks), a white mist shot down that hits the ground and rolls out both ways, plus a big white ground burst in the first 0.3 s.
- **`wreck: true | t`** — crumpled nose (folded panel, raised bonnet edge, cracked windscreen), headlights dead; a number = it crumples
  at t with a jolt and a spray of sparks (the tyre wall). **`smoke: true | [[t0, t1]]`** — dark smoke curling up from under the front
  (`wind` px/s, −16). **`bent: true | t`** — the front wheel is bent: it leans (narrow ellipse) and wobbles as it rolls ("a front wheel
  shrieking": add `sparks: [[t0, t1]]` = sparks from the front wheel while it runs).
- `mirror: false | t` — the wing mirror is gone (twisted off at t). `oil: true | [[t0, t1]]` — oil drips from the belly and splats.
- `fill: [[t, 0..1]]` — muddy water rising inside the cabin (0 = sill, 1 = roof line), level stays horizontal on screen when the car
  tilts. `burst: t | { at, win: 0|1 }` — a side window crazes for 0.18 s then bursts (crumbs fly, jagged edge, the far window shows).
- `wet: true` — rain glints and drops on the body (night rain; the scene's rain is `precip { kind: "rain" }`, ground shine = the set-piece
  `wet_sheen`). `glass: 0..1` glass tint as every vehicle.
- Every generic key works: `moves`, `run`, `tilt` + `pivot`, `sink`, `water`, `z`, riders (`ride` / `seat` / `rideOn`).

### Motion (all keys are pure functions of t)
- **Driving**: `moves` with `ease` as usual — wheels roll with the distance, the body **pitches by itself** (squats on acceleration, dives
  on braking; `pitch: false` off, `pitch_k` scale), rims blur at speed. `lock: [[t0, t1]]` = wheels locked (a skid: they stop turning;
  with speed it smokes). `wheelspin: [[t0, t1]]` = wheels spinning on the spot. `tyre_smoke: [[t0, t1]]` = white tyre smoke left behind in
  the world (soft puffs that grow and drift up). `spray: [[t0, t1]]` = water thrown back and up from both tyres + a wet mist (replaces
  the smoke on a wet road). `bump: [t, …]` = a kerb / pothole: one spring bounce.
- **Jump / flight** — `jump: [{ at, dur, h (px of arc height), pitch?: [p0, p1] (deg at take-off / at touch-down, default [−8, 4]; − = nose
  up), comp? (spring dive on landing, 8 units), bounce? (px, ≈ 12 % of h), kick? (nose dip after landing, 3), sparks?: false, dust?:
  false | "#colour" }]`. The car follows its `moves` plus a parabola of height `h`; give the jump its own **linear** move step over exactly
  `[at, at + dur]` at the speed the car arrives with (ballistic), and end that step at the landing point (a lower roof = a lower y). In
  the air the wheels droop, the shadow stays on the ground (fades with height); on touch-down: spring dive + one bounce + nose kick,
  sparks and dust from both wheels. A jumping car keeps the scale of its start line (`s` is set from `y` if not given — give `s` when it
  crosses into a very different depth). For a ramp take-off, tilt it up the ramp with `tilt` keys and set `tilt` back to 0 at `jump.at`
  (`pitch[0]` takes over).
- **Spin** — `spin: [{ at, dur (1.2), turns (1), dir (±1), ease ("out") }]`: the car turns about its vertical axis (side → head-on →
  other side → tail …) while its `moves` carry it on; tyre smoke pours out (not on water / float). End on whole or half turns for a side
  view (1, 1.5, 2). Combine with `lock` and an `out`-eased move (it slides to a stop), and `wreck: t` + `smoke` for the tyre wall.
- **Views / yaw** — `view: "side" | "front" (nose to camera) | "rear" | "three_quarter" | "rear_quarter"`, `yaw: deg | [[t, deg], …]`
  (added to view; 0 = side facing `face`, 90 = head-on, 180 = the other side, −90 = tail-on), `turn_rate: deg/s` (+ `turn_ph`: a show car on
  a turntable). The side drawing narrows with cos(yaw) and the nose / tail face (bumper, lamps, intake, tyres, windscreen raked to the
  roof, bonnet / boot surface) grows beside it; the nearer face is drawn on top, faces fade in from ≈ 5° (full by ≈ 18°). **Static 3/4 views are a
  cheat** (two flat faces) — fine in motion (spins, swing-ins, slow turntables) and at ≤ 20°; for a held close shot use side, front or
  rear. Riders move with the yaw (they stay side-on figures: in front / rear views they are mostly hidden behind the dark glass).
- **Toward the camera** — `view: "front"` + `lights` + a `moves` step down-screen (larger y): the plate's ground line scales it up as it
  comes (leave `s` off), headlight glare grows; `bump` for road texture.
- **Float / sink** — `float: [[t0, t1, amp?]]` (bob px, 5) lifts and rocks the car on moving water; `water: <stage y>` cuts it at the water
  (any vehicle) and now adds a foam line + ripples where the body meets the water; slam nose-down with `tilt` (+) about `pivot: [130,
  −10]` (the nose) and a short `in` move into the ditch; `fill` rises; `burst` the window.

### Objects
- **`far_lights`** — THE LAP: `{ type: "far_lights", path: [[x, y], …] (stage px, the far circuit), at, dur, size? (2.6 px), gap? (5 px
  between the lamps), glow? (16 px), color? ("#fff4d6"), ease? ("none"), flashes? (n), flashAt? (default at + dur), flashOn? (0.22 s),
  flashOff? (0.3 s), out? (true), trail? (true), beam? (true) }` — a pair of tiny bright dots running the polyline at constant speed with a
  soft glow, a faint forward beam and a short light trail; moving up-screen (away) it shows red tail dots. After the run: `flashes`
  bright pulses (all dark between), then out. Draw the path along the painted hill circuit; recurring ~10 times: keep the same path per
  plate.
- **`dashboard`** — the POV cockpit. `{ type: "dashboard", front: true, style: "roadster" | "saloon" | "rally", x? (0), y? (1080: the
  bottom), w? (1920), screen?: "TEXT" | [[t, "TEXT"], …], sub?: same, battery?: pct | [[t, pct]], warn?: [[t0, t1]] (screen blinks red),
  lit? (true | false | [[t0, t1]]), wheel?: [[t, deg]] (steering), hands?: true (white race gloves on the rim, sleeves from the bottom
  corners; they turn with the wheel), needles?: [k, k, k] (rally gauges 0..1, keys allowed), frame? (true: A-pillars, roof header,
  mirror), shake?: [[t0, t1, px]] }`. Roadster: one tilted landscape screen centre-right, round wheel. Saloon: tall portrait screen +
  battery strip behind the wheel, wood trim. Rally: three round gauges in a binnacle, toggle switches, roll-cage bars, no screen unless
  given text. Screen text is code (IBM Plex Mono, glowing, always fitted to the screen width): "THRUST · ONE FLIGHT", "THRUST · EMPTY",
  battery %. The plate shows through the windscreen — keep the camera still in POV shots. Always `front: true`.
- **`turntable`** — `{ type: "turntable", x, y (disc centre on the floor), r (px half width), h? (rim px, r × 0.07), rate? (deg/s, 6),
  color?, rim?, led? (true), spot? (false: a soft spotlight cone from above), z? }` — a low round platform (top disc ellipse, rim band,
  turning radial marks, light ring). Put the car at `x, y − h` with `turn_rate` = the same rate (`showcar` or the roadster).

### Recipes (story beats)
- **Day 0 ramp + flight over the truck** (`c04_roadster_jump`): roadster `moves` [0–1.2 s `in` to the ramp lip, jump step `none` 1.25 s
  across, `out` roll-off], `tilt: [[0.95, 0], [1.15, −9], [1.2, 0]]`, `thrust: [[1.05, 2.1]]`, `jump: [{ at: 1.2, dur: 1.25, h: 520, pitch:
  [−12, 5], comp: 9 }]`, `lights`; box truck parked under the arc; you in `driver`. First turn landing "something snaps": a later shot
  `bent: true` + `sparks` + dashboard `screen: "THRUST · EMPTY"`, `warn`.
- **Spin into the tyre wall** (`c05`): `moves` one `out` step, `lock` from the spin, `spin: [{ at, dur: 1.6, turns: 1 }]`, `wreck: <the
  hit t>`, `smoke: [[hit, …]]`; the tyre wall = set-piece `tyre_wall` (impact scatter) at the stop point.
- **Wet-track late braking** (`c06`): rally, `lights` + `spots` + `run`, linear approach then a long `out` move, `lock` + `spray` over
  the slide, `yaw: [[t, 0], [+0.5, 16], [+1.1, −9], [+1.7, 3], [+2, 0]]` (fishtail), `wet: true`; stop one car length (≈ 210 units × s)
  short of the edge.
- **Off the roof onto the car-park roof** (`c07`): rally jump step to a lower y (the lower roof line), `h` 150–200, `pitch: [−10, 1]`
  (hangs nose-up), `comp: 10` (soft springs bounce hard), then an `out` slide into the pillar + `wreck` if it hits; `oil` from then on.
- **Bridge jump** (`c08`): saloon at its plate scale, lights off, jump over the gap `pitch: [−9, 7]` (front wheels catch first, the back
  slams: `kick: 5`), `h` ≈ 120 at s 0.7.
- **Day 55 ditch** (`c09`): saloon `float` + `spray` + `spin: [{ turns: 1, dir: −1, ease: "inOut" }]` drifting on the moving water, then
  `tilt` to +26° about `pivot: [130, −10]` with an `in` move into the ditch, `water: <surface y>`, `fill` rising to 0.85, `burst: { at,
  win: 1 }` (Nina's window; the helmet swing is the actor), `hazard` on.
- **The lap** (`c10`): `far_lights` on the far hill path, `dur` 5–8 s, `flashes: 5` at the end; Day 11 answer = the set-piece
  `floodlights` flashing five times back.
- **POV** (`c11`, `c12`): `dashboard` over a windscreen-view plate; Day 0 `screen: [[0, "THRUST · ONE FLIGHT"], [t, "THRUST · EMPTY"]]`,
  `warn`, `shake` on the landing; Day 33 saloon `battery: 66`.
- **The Rocket's empty lap** (`c13`): rocket `lights` from two a.m., `run`, `moves` with `in` ease out of the garage; no rider.

### Known limits
- **Motion 24 (2026-11-21) — `car`, `saloon`, `police_car`, `pickup`, `van` (+ `box_truck`, `lorry`) are real 3-D bodies**: any yaw, held
  3/4 views, U-turns on a `path`, heading from the path, steering wheels, riders inside behind the glass — `guide/vehicles.md`
  "Motion 24: 3-D vehicles". The two lines below still hold for the E027 kinds (roadster, rally, rocket, showcar, rally_red,
  rally_white, pickup_old) and for every episode below motion 24.
- 3/4 views are two flat faces (side squashed + nose face): good in motion, approximate when held. No top-down / high-angle car views.
- Riders are side-on figures; in head-on views they are mostly hidden. A rider does not turn round with a 180° `yaw` (use `rideOn` and
  a second rider facing the other way if a car is held reversed).
- A jumping car keeps one scale (`s`); `z` follows its ground line (set `z` if it must pass in front of / behind a crowd differently).
- FX particles (smoke, mist, dust, spray, sparks) are world-space and seek-safe; they read best at s ≥ 0.8.

## Engine fixes (H2-E027 weak spots, 2026-11-04)

Code: `channel/h2/rig.js` block "H2-E027 fixes (2026-11-04)" (before `window.H2`) + `channel/h2/stage.js` block `// ── H2-E027 fixes
(2026-11-04) ──` (after the cars block) + two one-line hooks in stage.js (rider view, `hud`). Examples: H2-E027 sh_s1_008 / 040 / 046 / 068 /
080 / 081, sh_s9_012 / 013 / 028 / 032.
- **Riders in head-on / tail-on cars** (the four E027 cars + show cars): while a car's yaw is within ≈ 63° of head-on or tail-on (spins,
  swing-ins) its riders become front / back figures (hands to the wheel for the driver, on the lap for the others, legs tucked) instead
  of side figures whose limbs poke out of the narrow body — so spins no longer need the riders hidden. `riderView: false` on the actor
  keeps the old behaviour. Generic hook: `VEH[kind].riderView(o, seat, t)` → a pose or null.
- **Windscreen / rear glass** of the four cars + show cars follows the car's `glass` (face-view opacity = `glass` + 0.15, default
  0.92): `glass: 0.25` lets the riders show through the rear / front glass as back / front figures (sh_s5_031, sh_s8_011).
- **Two riders in one side window** (close shots): `seatDx` / `seatDy` (rig units) shift a rider along / up the cabin — e.g. the driver
  behind the passenger `seatDx: 16, seatDy: -5`; on a car tilted nose-down a forward shift also sinks the rider (check the water line). The
  driver listed first is drawn behind. A tall helmet in a low window: `seatDy` 5 + a seat pose with the feet raised (`legs ik [34, -21]`
  in a `{ t: 0, pose }` step — a bare actor `pose` is overridden by the seat pose) so neither the helmet nor the feet leave the body.
- **`hud: true`** on any object keeps it fixed on screen while the camera moves — a POV dashboard over a camera push (`cam.keys` to the
  opening) = the car surging forward. **OBJ `rush`** `{ cx, cy (the point driven at), at?, until?, n? (26), speed? (1.4), len? (0.35),
  color?, alpha? (0.55), w? (2.2), seed? }` — thin speed streaks flying outward from that point (behind the dashboard).
- **OBJ `shaft_floors`** — the shaft's front wall from a descending goods lift: floor after floor slides up past the cage (slab edge,
  yellow-black hazard strip, shut landing door with a warm sill line, a big stencilled level mark). `{ levels: ["4", "3", …], travel:
  [[t, px], …] (the last step eases out = the lift settling), y0? (1000), gap? (820), x0? / x1? (335 / 1585), clipY? (885: the cage
  floor's back edge — slabs come up from behind it), door? ([x, w]), label? (x) }`. Plate `lift_shaft_day`.
- **Cycles** (go: { gait, cycle } — the stride follows the distance; `rate` for walks into depth): `push_walk` (walking a car ahead,
  side view), `push_walk_back` (the same from behind, car going away), `support_walk` / `limp_supported` (side view: arm round the
  waist / arm over the shoulders — reads weakly side-on), `support_walk_back` / `limp_supported_back` (from behind, walking away: put
  the limping one screen-left ≈ 22 units away; her arm 1 lies across his shoulders, his arm 0 round her waist). Give the helper's
  hand prop `hand: 0` in the back view so it hangs from the free arm.
- **Props**: `earplug` (orange foam plug, ≈ 4 units: scale 1–1.3 in a close), `sports_bag { both: true, color, color2? }` = his bag on
  the back + hers (`color2`, default oxblood) in the hand (`hand`).
- **Code car on a spiral** (sh_s1_040): a roadster at `s` 0.78 behind the drum glass (z under the glass occluder) with `moves` = 72
  short linear steps along `x = cx − R sin θ, y = y0 − pitch θ / 2π + b cos θ` and `yaw` keys = −θ (deg) — it drives round the
  floors, side / tail / other side / head-on, while the camera tilts up.

## H2-E027 v03 rally cars (2026-11-06)

Code: `channel/h2/stage.js` block `// ── H2-E027 v03 rally cars ──` (inside the cars block, before `C27 = …`). Additive: three new kinds drawn by
the same makeCar / drawCar, so EVERY key above works on them (moves, jump, spin, yaw / views, lock, wheelspin, tyre_smoke, spray, lights,
hazard, brake lights, wreck, smoke, bent, sparks, mirror, oil, fill, burst, water, float, tilt + pivot, sink, riders, riderView, glass).
Demo: `episodes/H2-E027_rally-driver_zombie/h2/_demo/v03_demo.json` → `node episodes/H2-E027_rally-driver_zombie/h2/_demo/v03_preview.mjs
--file v03_demo.json --tag <t> [--shots …] [--validate]` (borrowed plates, this episode's cast). No text / numbers / logos on any car.
- **`rally_red`** (220 × 77 with the scoop, ≈ 4 m) — the red car: a LOW modern rally hatch, `#c42a22`, box-flared arches, roof scoop, a
  rear wing on a post (tail-on: a wing plane on two posts over the hatch), black mud flaps behind both wheels (flick back with speed),
  white star rims, gold calipers, splitter + diffuser, soft springs (`susp` 1.5). Seats `driver`, `passenger`.
- **`rally_white`** — the white car: the old boxy `rally` hatch in white `#efede6` with FOUR round spotlights in a row on the bonnet
  (side and head-on; `spots: [[t0, t1]]` blazes all four + the wide beam). Everything else = `rally`. Seats `driver`, `passenger`.
- **`pickup_old`** (292 × 97, ≈ 5.2 m) — the keeper's old sage-green pickup `#8fa58a`: cab, open bed (riders in the bed show from the
  chest up), chrome bumpers, square mirror on a stalk, a dent in the tailgate (tail-on: a pushed-in hollow with creases; side: a crease at
  the tail). Seats `driver`, `passenger` (upright: poses `drive` / `sit_chair`), `bed`, `bed2` (`sit_floor` in the bed). Points `bed`,
  `tailgate` (a dead one climbing over the tailgate = an actor at the tail with `z_climb_back`).
- New keys (these three kinds only):
  - **`flat: t | { at, wheels: "front" | "rear" | "both" }`** — the tyres BURST at t (a pop puff + rubber bits), then the wheel runs on its
    rim (the rim drops onto the road, rags of rubber flap round it, the body tips onto that axle; riders sink with it). "On the rims"
    = add `sparks: [[t, end]]` (sparks from the front wheel while it moves). Day 47: `flat: { at: <landing>, wheels: "both" }` + `sparks`.
  - **`star: t | [t…] | [{ at, win?: 0|1, x?, y? }]`** — a bullet star in the glass (radial cracks, a hole, a flash): "the windscreen
    stars beside your head" (win 0 = the front window piece).
  - **`bonnet: [[t, 0..1]]`** — the bonnet raised about its windscreen hinge (dark engine bay; the white car's lamps rise with it).
    Day 31 roadside fix: `bonnet` 1 + `steam` + Ivy with `jerrycan` AHEAD of the nose (people standing over the nose hide the bay).
  - **`steam: true | [[t0, t1]]`** — white steam pouring from under the bonnet front (more and higher with the bonnet open; `wind` px/s).
  - **`limp: [[t0, t1, period?]]`** — gearbox gone: the car lurches nose-up / judders every `period` s (0.62) with a dark puff from the
    belly; give it a slow linear `moves` step ("you limp back on one gear"). Day 27.
  - **`dead: t`** — the engine dies: every lamp (heads, beam, spots, tails) flickers out over 0.5 s; end `run` at t yourself. Day 30 /
    the ford Day 39 ("coughs and dies").
  - `run` gives exhaust puffs again on these kinds; `horn` is sound only (SFX), no visual.
- Recipes: **the flick** (Day 9 / 27) = `yaw: [[t, 0], [t+0.4, 38], [t+0.9, 25], [t+1.3, 0]]` + `lock` + `tyre_smoke` over the slide on an
  `out` move; the dead swept = their `down` as the tail passes. **Dry-dock jump** (Day 30) = `rally_white` up the transporter ramps
  (`tilt` keys) then `jump` + `spin: [{ turns: 0.5 }]` slewing on landing, `steam` from the landing, `dead` a few seconds later. **Ford**
  (Day 39) = `rally_white` `water: <surface y above the sills>`, `float`, `dead`, `fill` rising, `burst: { at, win: 1 }` (Ivy's window).
  **Lock jump** (Day 47) = `pickup_old` without `lights`, ramp `tilt` + `jump`, `flat` both + `sparks` on landing, `star` earlier.
  **Wing mirror** (Day 60) = `mirror: t` on the pickup (gone from t) + prop `wing_mirror` in your hand + `mirror_flash`.
- Weak: a held 3/4 view is the usual two-face cheat; a rider in a car turned 180° by `spin` stays a side figure facing the old way
  (hide it or use `rideOn`); the pickup bed has no inner walls (side view is a solid panel).

## H2-E027 v03 opening — the Day-0 flight (2026-11-07)

Code: `channel/h2/stage.js` block `// ── H2-E027 v03 opening: flight ──` (inside the cars block, after `C27 = …`) + one hook line in `tractorAt`
(`C27.flyXY`). Additive: only a car with `flypath`, `thrust_dir`, `thrust_power`, `retro` or `boost` reads it (wrappers round the car kinds'
`makeTop` / `draw` / `rock`); every other car draws exactly as before (regress `e027open` identical). Works on every car kind; the jets
need a kind with thruster bells (`roadster`, `rocket`). Demo: `episodes/H2-E027_rally-driver_zombie/h2/_demo/opening_gen.mjs` →
`opening_demo.json` (op04–op06 = the 3-shot flight) → `PRODUCER_BROWSER_GPU_MODE=software node pipeline/h2/preview.mjs
episodes/H2-E027_rally-driver_zombie --file h2/_demo/opening_demo.json --tag <t>`.
The package as described (Musk, 2018): about ten cold-gas thrusters fed from a composite pressure tank behind the seats, for acceleration,
braking and cornering, "maybe even fly / hover". Drawn: the three floor bells (lift / hover), a retro slot under the nose (braking, the
landing cushion) and a boost bell at the tail (acceleration); no text, no logos.
- **`flypath: { keys: [[tf, x, y, tilt?, s?], …], … }`** — the car follows smooth keys (monotone cubic per channel: C1, no overshoot, flat
  keys stay flat; x / y = the tyre line in stage px, `tilt` deg (− = nose up, same sign as `jump.pitch`), `s` = scale per key for a car
  coming at the camera; without `s` give the car `s`). Times are FLIGHT time `tf`; `off` = the flight time at the shot's t = 0. Outside its
  keys the car holds the first / last key — key the whole shot (approach on the ground, the lip, the air, the roll-out). Options:
  `v0` / `v1: [vx, vy]` (px/s, forced slope at the first / last key: a cut's entry velocity), `up` / `land` (tf: wheels leave / touch —
  in between the wheels droop and the speed pitch is off; at `land` the springs dive + `landing: { comp (12), kick (3), bounce (6 px),
  dust, sparks }`, `false` = none), `bob: { amp (7 px), rate (0.75 Hz), from, to, tilt (1.2°) }` (the thrusters holding it: a gentle float),
  `surface` (below), and the jets on the same clock: `thrust: [[tf0, tf1]]` (→ `o.thrust`), `thrust_dir`, `thrust_power`, `retro`, `boost`.
- **`thrust_dir: "auto" | [[t, deg]]`** — where the floor jets point, in the car frame: 0 = straight down, − = raked back (pushes the car
  forward), + = forward (brakes). `"auto"` (the default with a `flypath`) = the thrust the path needs (acceleration − gravity, smoothed
  ±0.1 s): straight down in a hover, forward when braking, back when speeding up. **`thrust_power: [[t, 0..1.5]]`** — jet length / gas
  (auto: |a − g| / g, ≥ 0.35). Top-level keys = SHOT time; inside `flypath` = flight time. Any of these keys switches the car's jets to
  the new look (plume + core + shock diamonds + nozzle glow) and replaces the old mist.
- **`retro: t | { at, dur (0.5), power (1) } | [[t0, t1, power?]]`** (inside `flypath` use the range form: validate reads every `at` as shot time) — the landing cushion: the nose slot fires forward-down, the floor jets swing
  to `retro_dir` (38°) at ≥ 1.25 × power, a short white cloud blown ahead and below (≈ 0.5 s). **`boost`** (same form, dur 0.6) — the tail
  bell fires straight back (the push off the line / up the ramp).
- **`surface: y | [[x, y, "water" | "ground"], …]`** (top level, inside `flypath`, or `plates_meta[plate].surface` — the default) — the line
  under the flying car, linear between points (two points 1 px apart = a step, e.g. the lip edge). The shadow lies on it (fades with
  height, fainter on water); the gas plume runs along each jet and spreads out where it meets it: white rolling mist on ground; on WATER
  a ring of spray drops thrown up and out, mist spreading both ways along the water, ripple rings and a foam patch under the impact
  (strength falls with height: ≈ 560 px × s × power reach). Measured: `launch_stage_v2_dusk`, `basin_clear_dusk`.
- **One flight over consecutive shots** (the cuts must not break the motion):
  1. ONE flight clock. Shot 1 `off: 0`, shot 2 `off` = shot 1's duration, shot 3 `off` = the sum … (`off` of a shot = its first frame's tf).
  2. Copy the SAME `up`, `land`, `thrust`, `thrust_dir`, `thrust_power`, `retro`, `boost`, `bob`, `landing` into every shot (global tf, so
     the jets, the float and the landing continue across the cuts). Prefer explicit `thrust_dir` / `thrust_power` keys for a split flight
     (`auto` reads each shot's own keys, so the jets can jump at a cut where the paths' accelerations differ).
  3. Each shot has its OWN `keys` in its own plate's px (a different plate = a different scale / place), covering its time range, the
     first key AT the cut frame (tf = its `off`). Same plate + same coordinates for two shots = give both the same keys: exact.
  4. Run `node pipeline/h2/flight-split.mjs <ep dir> --file <part file> [--shots a,b,c] [--car id]`: per shot the start / end state
     (tf, position, scale, velocity in car units / s, tilt, jets) and per cut `ok` or what jumps (CLOCK, speed / heading > 10 %, tilt
     > 2°, jets > 8°). `--fix` writes each later shot's `v0` = the previous exit velocity (units / s) × its scale, i.e. the car leaves
     the cut at the speed and heading it entered with, in screen terms; re-run until "all cuts continuous".
  5. Screen direction stays the same through the cuts (left → right here); match the tilt at the cut by the keys.
- **Recipe Day 0 (op04–op06)**: A `launch_stage_v2_dusk` (s 1.74): keys from rest on the deck (`v0: [0, 0]`) up the ramp (tilt −8.8)
  to the lip tf 3.1 (`up`), `boost` 1.2–3.1, `thrust` from 2.3 (ignites on the ramp, jets raked −40 → −12); cut at tf 3.3 as it leaves
  frame right. B `basin_clear_dusk` (s 0.97): first key past the lip (944, 548) with `v0` from flight-split, jets swing forward (+30)
  to brake, then straight down: the car hangs over the basin on its jets (`bob` 4.6–6.6, power 1.0) — the gas column hits the water
  (spray ring + mist), drifts right, starts down (tilt +5…8). C `landing_ramp_dusk` (keys with `s` 2.3 → 2.85, `yaw: [[0, 24], [1.7,
  0]]`): drops in from the upper left, `retro` at tf 7.65 (cloud ahead / below), `land` 8.2 (springs, `landing.comp` 12, `kick` 5), rolls
  down to the parked spot of the later shots (430, 905, s 2.85, tilt 5); `lock` + `bent` ≈ 1 s after touchdown (the front wheel folds,
  `sparks`, then `smoke`). POV dashboard shots keep `screen: "THRUST · ONE FLIGHT"` → `"THRUST · EMPTY"` after `thrust` ends.
- Weak: the 3/4 entry in C is the usual two-face cheat (fine in motion); the riders sit behind the dark glass (hardly visible at s ≈ 1);
  the gas column is drawn over painted planks (no occlusion by the plate unless an `fg` cut-out covers it).
