# H2 guide module — robots

Robot kit (engine pass H2-E032 B, commando × zombie, 2026-11-09): `sentinel` (a floor turret that rises out of a hatch), `gun_arm`
(a 6-axis industrial arm folded into a wall recess — with a gun, a gripper or nothing; also hung from a ceiling or on a floor
pedestal), `turret_dome` (a gate / shore dome, rows with perspective, folds open), `robot_dog` (four-legged robot: walk, trot,
limp, stop, sit, lie, siren, carried, charging), `drone` (white quadcopter with a loudspeaker: flight, ring, key card, burst,
landed, held), and the tablet app `turret_ui` (drawn by `tablet_ui { app: "turret_ui" }` / `screen { app: "turret_ui" }` — engine
pass C). Built for reuse: every machine has colour, size, state and view parameters.

Code: ONE block in `channel/h2/stage.js` between `// ---- H2-E032 engine pass B (robots, 2026-11-09)` and `… B END` (additive:
shots without these types are unchanged; mount = the `H2_E025.mount` chain). Demos (borrowed plates, `B_stage_ep`):
`episodes/H2-E032_commando_zombie/h2/_demo/B_run.mjs gen | validate | preview | video` with the shot files `B_sentinel.json`,
`B_gunarm.json`, `B_range.json` (the Day-30 Range), `B_gate.json` (the Day-51 causeway gate), `B_dog.json`, `B_drone.json`
(contact sheets `B_*.jpg`, key-motion clip `B_range_range_wide.mp4`).

**How they are drawn.** A small 3-D kit: each machine is a set of convex solids (flat shading per face, a bold ink silhouette, thin
panel seams, bolts, lenses, cables) seen from the PLATE's own camera — the ground line (`plates_meta.ground`) gives the horizon,
so each object gets its own elevation / azimuth from where it stands on screen (a turret at the left edge shows its right flank, an
arm high on a wall is seen from below). Override per object with `el` / `az` (deg); `plates_meta[plate].focal` (px, default 1300)
sets how strong the perspective is; a flat ground line (a section view such as `stairshaft_dark`) = no perspective (el 12°).
Size: `s` = px per figure unit (100 = 1.8 m) — default the plate's figure scale at the object's floor point; `size` multiplies.
Sorting: every robot is sorted with the actors by its floor point (`z` overrides; `layer: "back"` / `front: true` as usual).

**Angles.** `pan` = yaw on the ground, deg: **0 = straight at the lens**, 90 = to the screen right, −90 = left, 180 = away.
`tilt` = deg up (+) / down (−). Both take a number or smooth keys `[[t, deg], …]`.

## Aimed fire (sentinel, gun_arm, turret_dome)

Rounds are scheduled when the shot mounts and EVERY round goes at a target; the gun (head / arm / dome) follows its targets through
a servo — lag, a little overshoot, a settle (`freq` Hz, `damp`, `speed` deg/s caps the swing) — and holds on its last target
between bursts (`hold: false` = back to its pan keys).
- `fire: [[t0, t1], …]` bursts (rounds at `rate`/s: sentinel 12 (twin barrels alternating), gun_arm 9, dome 7) · `shots: [t…]`.
- `crowd: index | "<crowd id>" | [ … ]` = **hunt that crowd**: each round picks / keeps a visible dead one (the nearest in yaw to
  where the gun points: a scythe sweep; `order: "near"` = nearest first), `perKill` rounds (sentinel 3, arm 3, dome 2) and it drops
  (the crowd kill machinery: a dust puff, a fall by `downStyleOf`, eyes closed; `fall` fixes the style). Several guns share the
  crowd without double kills. `arc: [yaw0, yaw1]` limits a gun's field (arms default ±85° round their wall normal), `range` (px),
  `max` (kills). With nothing left to hunt the gun stops firing (`dryFire: true` keeps it).
- `target` / `targets` (like gunfire: actor key | object id | `[x, y]` floor point | `{ point, floor }`): a dead actor is killed by
  its first round (a bullet `hit`); a LIVING actor is never hit — the rounds go `miss` units over the head (18) — unless
  `kill: true`; a `drone` target bursts at its first round (unless the drone has its own `burst`); point rounds raise spurts
  (`hitKind: "ground" | "metal"` — rounds ringing off cover; `spurts: false`). `targetUntil: t` = the explicit target only before
  t, the crowd hunt after (a turret that fires over the hero, then swings to the dead).
- `track: { actor | obj | point | crowd, from?, until?, lead?, pt?, miss?, tilt? } | [ … ]` = follow without firing (or between
  bursts): "the nearest turret swivels past you", "a turret jerks back toward you" (`speed: 420, freq: 3.4` = a hard jerk),
  "the turrets swivel to follow the drone" (`obj: "drone"`), "every dome turns to the blast" (`point: [x, y]`).
- Effects: alternating muzzle stars + core + halo, tracers that stop at the target, smoke puffs, brass tumbling to the floor,
  barrel recoil, body vibration while firing, the eye red while hunting. `flash`, `tracer: false`, `tracerEvery`, `brass: false`,
  `smoke: false`.
- `empty: t` — the click: no more rounds, the barrels kick once, a wisp of smoke, the eye goes amber, the head sags.
- `wreck: true | t` — sparks in bursts, dark smoke, a bent barrel, the head dropped and rolled, scorch marks, eye off.
- `eye: "green" | "red" | "amber" | "blue" | "off" | "#hex" | [[t, colour]]` overrides the automatic eye (off down, green armed,
  red hunting / tracking, amber empty).
Sound is placed by the planner (SFX lines): `node pipeline/sfx-find.mjs turret servo` / `machine gun burst` / `hydraulic` / `click empty`.

## `sentinel` — the floor turret

```json
{ "type": "sentinel", "id": "s1", "x": 560, "y": 760, "rise": [0.4, 2.2], "crowd": "far", "fire": [[2.6, 4.4], [5.0, 8.4]] }
```
Round floor hatch (bolted rim) → telescoping column (ribbed sleeve, bolted collar, inner column with a cable) → turntable → cradle
+ yoke → a squat armoured head: twin barrels with cooling-hole jackets and muzzle brakes, ammo boxes on both flanks, a sensor
module with the eye lens, two hydraulic rams behind, a ribbed ammo feed chute. Parts below the floor show only through the hatch.
- `x, y` = the hatch centre on the floor. `hatch: "slide"` (two half lids slide under the rim) | `"iris"` (six blades turn open).
- `state: "up" | "down"` before the first move; `rise: [t0, t1]` (lids open first — dust — then the column climbs, hits its stop
  and bounces; sparks at the rim); `lower: [t0, t1]` (down, then the lids close). Several: `[[…], […]]`.
- `view: "front" | "side" | "3q"` (+ `face`) = the rest angle when no pan is given. `color` ("#8c9399").
- `list: [{ x, y, … }, …]` = many turrets in one object (each item overrides; each becomes its own sorted object; ids `<id>1…`).

## `gun_arm` — a robot arm holding a gun, folded into a wall

```json
{ "type": "gun_arm", "id": "a1", "x": 250, "y": 470, "side": "left", "floor": 700, "unfold": [0.6, 3.0], "crowd": "far", "fire": [[3.2, 8.6]] }
```
Wall recess with sliding panel doors (amber lights) → base plate → shoulder turret (rolls) → shoulder housing → upper arm →
elbow housing → forearm → wrist flange → tool. Two hydraulic rams slide with the joints, two cable loops sag and swing after a move,
joint lights show the state. 2-bone IK points the gun at the aim (`aim` = the same yaw / pitch servo as the turret).
**Finish (owner 2026-11-09: white reads high-tech):** by default every arm (any tool, any mount) is WHITE — glossy off-white shells
(#f2f4f5, a cool-grey shade side + the bold ink outline so it holds against pale walls), dark graphite joint rings, rams, cable
sleeves, base and wrist (#2e3338), cyan accent rings on the joint caps and a thin glowing cyan seam along each link; the gun stays
black; the recess doors are white with a cyan seam where they meet and a graphite lip. The joint dot shows the state (cyan armed,
red hunting, amber empty). `color` (any hex: e.g. "#d9a12a" industrial yellow, "#8c9399" steel) switches to the old flat
industrial finish (dark joints, no light seams).
- `x, y` = the centre of the recess opening on the wall; `side: "left" | "right" | "back"` (or `wallYaw` deg = the wall normal,
  90 = facing right — use it on curved / angled walls); `floor` = screen y of the floor under the mount (size + where brass lands;
  default ≈ 2.5 m below). `size`.
- `state: "out" | "folded"`, `unfold: [t0, t1]` (doors slide apart, then shoulder, elbow, wrist unfold in turn with overshoot),
  fold: [t0, t1] (the reverse). `doors: "slide"` (default) | `"swing"` (two leaves swing out) | `false`; `doorColor` (default white #e9edf0).
- `tool: "gun"` (default: a short black carbine with a drum magazine) | `"gripper"` (two fingers, `grip: 0..1 | [[t, v]]` open) |
  any other value = no tool. `reach: [[t, x, y, h?]]` = the wrist goes to that floor point (h units up) — labs, factories. `pose: [[t, j1, j2, j3]]`
  = manual joint keys (deg). `elbow: "up" | "down"`.
- `mount: "wall"` (default) | `"ceiling"` (hangs down: the sky-lobby sculpture — `size: 3`, `pose` keys, no doors) | `"floor"`
  (a pedestal arm). `color` = the industrial finish instead of the white one (above).
- Same fire / crowd / target / track / empty / wreck / eye / list fields as `sentinel`.
- **A wall facing the camera (a back wall: `range_floor`'s cage wall, `range_wide`'s far wall)**: `mount: "back"` (or `side: "back"`,
  `wallYaw` ≈ 0). The arm unfolds OUT of the wall toward the hall and swings left / right / down at the dead in front of the wall
  (3-D 2-bone IK: the gun foreshortens when it points at the lens, shows its profile when it points sideways); at rest it points out
  and down toward the frame centre (never straight at the lens); its field is ±105° (`arc`); the recess defaults to `recess: 0.75`
  (size multiplier; 1 on side walls) with a lighter niche. Mount it about 2–2.5 m up the wall (on `range_floor` y ≈ 560–600 with
  `floor: 805`; the measured `arm_*` spots at y 640 are chest height: the dead pass right under the gun and it aims steeply).
  Recipe: `{ "type": "gun_arm", "mount": "back", "floor": 805, "crowd": ["dL", "dR"], "perKill": 3, "list": [{ "x": 205, "y": 575,
  "fire": [[0.3, 4.8]] }, { "x": 1500, "y": 575, "fire": [[0.4, 4.8]] }, { "x": 1700, "y": 575, "fire": [[0.5, 4.8]] }] }` (+ `unfold`
  when they come out on screen). Keep two back-wall arms ≥ 200 px apart at that scale (the recesses would overlap).

## `turret_dome` — the gate / shore turret

```json
{ "type": "turret_dome", "id": "d", "x": 545, "y": 418, "ground": 715, "count": 6, "gap": 115, "track": { "obj": "drone", "from": 0.6 },
  "list": [ {}, {}, {}, {}, { "fire": [[6.0, 6.25]], "target": "drone" }, {} ] }
```
A squat bolted base with a speaker grille, a grey dome split by a slot, one barrel through the slot, a sensor eye on the right half.
- `x, y` = where the base sits (a gate top, the shore); `ground` = screen y of the floor beneath (size, height for the aim);
  `post: true` = a steel post down to the ground. `size`.
- Rows: `count` + `gap` (units, 75) + `along` (deg on the ground, 90 = to the right) — each next dome placed in perspective from
  the plate's ground line; `list` = per-dome overrides by index (ids `<id>1…`).
- `state: "up" | "folded"`, `fold: [t0, t1]` per dome in its `list` item (the barrel slides in, the dome splits, both halves fold down open — a lane opens),
  `rise: [t0, t1]` (back). `speaker: [[t0, t1]]` (the grille crackles: rings + a flickering light). `front` (deg: the grille's
  facing, 0 = the lens). `color` ("#8a9096"). Fire / track / eye like `sentinel` (Part 10: `track: { point: [x, y] }` on all, `until`
  = "turn toward you, all at once, and stop").

## `robot_dog` — the knee-high robot dog

```json
{ "type": "robot_dog", "id": "dog", "x": 560, "y": 930, "gait": "limp", "bad_leg": "rl", "speaker": true, "siren": [[0.3, 6.5]],
  "moves": [{ "t": 0.2, "to": [1000, 930], "dur": 3.4 }], "stop": 2.9, "kick": [5.15] }
```
Boxy grey body with panel seams, a black sensor head with a glossy visor and a light, hip housings, two-segment legs (knees bend
backward), round rubber feet. Heading on the ground follows the walk (front / back / 3-quarter views come by themselves).
- `x, y` = feet on the floor; `moves: [{ t, to, dur | speed, gait }]` or `path: { points, at, dur, gait }`; `gait: "walk" | "trot" |
  limp`; `yaw` (deg / keys) or `face` when standing.
- `bad_leg: "rl" | "rr" | "fl" | "fr"` — the clipped leg: straight, stiff, dragging behind (with the limp gait: the body rolls and dips on
  it). `hit: t` = sparks off that leg + a dent that stays. `stop: t` = the leg locks mid-stride, the body judders and halts, the light
  blinks red. `kick: [t…]` = it jolts forward (pair with an actor's front-kick pose).
- `pose: "stand" | "sit" | "lie" | [[t, pose]]` (0.6 s blends). `speaker: true` (a round speaker bolted on its back), `siren:
  [[t0, t1]]` (red flashing light + rings from the speaker), `charging: true | { x, y }` (a cable to a wall charger box, slow green
  light), `light` (colour / keys), `color` ("#9aa1a8").
- `carried: "<actor>"` (+ `carry: [t0, t1]`) = across that actor's back / shoulders, legs dangling, behind his head and fists — pair
  with agent A's pose / cycle `carry_robot_dog`. `carryYaw` (35).

## `drone` — small white quadcopter with a loudspeaker

```json
{ "type": "drone", "id": "drone", "x": 380, "y": 860, "s": 1.6, "card": true, "path": { "points": [[380, 860], [560, 640], [820, 520], [960, 470]], "at": 0.4, "dur": 5.4 } }
```
White body, four arms with motors, spinning rotor discs (blur + streaks), a round speaker puck under the belly, skids, a front LED.
- Position: `x, y` (screen) + `moves: [[t, x, y]]` (smooth keys) or `path: { points, at, dur, ease }` (ease "inOut" default, or linear) (a smooth
  curve). Size: `s` or `ground` (floor y under it); `minPx` (26) keeps it readable in a wide shot (a stair core). `yaw` (25 = a
  three-quarter view), `bob` (hover), `tilt: false` (no lean into its travel), `el` (default ≥ 14°: seen a little from above).
- `ring: [[t0, t1]]` — a phone ringing from its speaker (ring-ring … ring-ring rings), the LED red. `light` / `glow: false`.
- `card: true | { color, len }` — an orange key card dangling on a string, swinging with the drone's moves; it flutters down
  after a burst.
- `burst: t` — hit: flash, puff, white pieces and rotors flying, spinning, falling to `floor` (screen y; default off the bottom).
  A dome / turret round aimed at the drone sets it by itself.
- `landed: true` / `state: "landed"` (on a shelf or the ground: rotors still, two blades), `held: "<actor>"` (+ `hold: [t0, t1]`: in that actor's
  hands, rotors still).

## `turret_ui` — the tablet app (Mara's tablet)

```json
{ "type": "tablet_ui", "app": "turret_ui", "full": true, "clock": "05:47:12", "turrets": 8,
  "states": [[0, "all", "armed"], [0.6, "all", "firing"], [2.0, 5, "override"], [4.6, 5, "firing"], [5.4, 2, "empty"]],
  "ammo": [[0, 0.82], [6, 0.31]], "kills": [[0, 112], [6, 236]],
  "alert": [{ "at": 2.0, "text": "REMOTE OVERRIDE · GULL ISLAND" }, { "at": 4.4, "text": "MARA QUINN · LOGGED IN · ISLAND CONTROL", "color": "green" }],
  "log": [{ "at": 0.4, "text": "S1–S8 HATCH OPEN" }, { "at": 2.0, "text": "S6 · REMOTE COMMAND", "color": "red" }] }
```
Top bar (title, LIVE dot, running clock), a grid of turret tiles (top-view icon turning with `pans: [[t, i | "all", deg]]` (0 =
up), state ring + label: armed / tracking / firing / empty / down / override (blinking red) / offline / damaged, ammo bar), a right
column (total ammo, a counter that counts `kills` up, the `log` lines typing in), and an alert banner that blinks in (red, or green).
`link: true` mirrors the sentinels of the same shot (their pan, rounds, empty). Same frame / font / colours as pass C's camera grid.

## Recipes (H2-E032)

- **The Range rises (Day 30)**: sentinels with staggered `rise` (`list`), arms with `unfold`, all `crowd: [the crowds]`; crowds
  `behavior: "move"` toward the hero; `perKill` 5–6 keeps the scythe going for the whole shot (more dead = more crowds entering).
  The hero lying face down; the nearest turret `target: "you", targetUntil: 3.0, fire: [[2.4, 2.9], [3.9, 8.8]]` = the first
  burst over his back, then the crowd. "Swivels past you": `track: { actor: "you", from, until }` then pan keys / the hunt.
- **Remote override**: `track: [{ actor: "you", from, until }]` + `speed: 420, freq: 3.4` (a jerk) and the eye `"red"`; a POV shot
  of the barrel at the lens: pan 0, tilt −5. Cut to the tablet: `turret_ui` with `alert`. "Got it back": eye keys → green,
  `track` ends, `crowd` hunt resumes. "The turrets click empty": `empty: t` per gun (stagger by 0.2–0.6 s).
- **Causeway gate (Day 51)**: `turret_dome` `count: 6` on the gate top; drone `card: true` on a `path` toward the gate; all domes
  `track: { obj: "drone" }`; three fold on the card's signal; the fourth `fire` + `target: "drone"` (it bursts); later every dome
  `track: { point: [blast x, y] }`.
- **Shore turrets (Day 60)**: domes along the shore (`count`, `along`), `track: { actor: "you", from: t, until: t + 0.6 }` then
  pan keys holding = "turn toward you, all at once, and stop"; `speaker` on the gate dome.
- **Stair core (Day 27)**: drone `minPx`, `ring`, a `path` zig-zagging down the flights (linear ease); the dead below follow.
- **Robot dog (Days 27–30)**: charging behind the store (`pose: "lie"`, `charging`), carried (`carried`), `hit` as he runs,
  speaker + `siren`, the limp gait, `stop` mid-bridge, `kick` from Calder's front kick.
- **Sky lobby sculpture (Part 1)**: `gun_arm { mount: "ceiling", size: 3, tool: "gripper", pose: [[0, j1, j2, j3]] }`.

## H2-E033 island machines (engine pass O, 2026-11-11)

Code: `channel/h2/stage.js` block `// ---- H2-E033 engine pass O (island items, 2026-11-11)` … `O END` (additive; the machines reuse this
module's 3-D kit, exported as `H2_E032B.kit`). Demos: `episodes/H2-E033_commando_zombie_part2/h2/_demo/O_run.mjs validate | preview |
video --file O_cart.json | O_robot.json` (a demo stage `O_stage_ep` with rough ground lines for the unmeasured E033 plates; contact
sheets `_demo/O_cart_*.jpg`, `O_pov.jpg`, `O_robot_*.jpg`). Robots and station machines are WHITE high-tech (white + graphite + cyan
lights), never factory yellow (owner 2026-11-09 / 11-11).

Motion keys shared by both machines: `path: { points: [[x, y], …], at, dur | speed, ease }` and/or `moves: [{ t, to: [x, y] | points,
dur | speed, ease, back? }]` (one after another, each from where the last ended; `back: true` = it travels tail first, e.g. the cart
reversing up its rail). The heading on the ground follows the travel (smoothed, seen from the plate's camera: 3/4, side, front, back
come by themselves); `yaw: deg | [[t, deg]]` overrides it (0 = at the lens, 90 = screen right). Size from the plate's ground line at
the floor point (`s` / `size` override); `el` / `az` override the view as for the robots above.

### `shuttle_cart` — the station's white rail cart
```json
{ "type": "shuttle_cart", "id": "cart", "path": { "points": [[700, 420], [610, 460], [550, 510], [505, 610], [470, 686]], "at": 0.2, "dur": 3.4, "ease": "out" },
  "door": [[3.9, 0], [4.6, 1]], "door_side": "left", "lights": [[0, 5]], "speaker": [[4.5, 5]] }
```
A small autonomous pod (≈ 2.9 m × 1.6 m × 2.1 m): white body, graphite skirt band, a cyan light line under the windows, raked
windscreen, a panoramic glass roof, a monorail bogie under the floor, two head lamps + a cyan bar on the nose.
- `x, y` = the rail top under its middle (or the path). It glides along the path and SETTLES when a move ends (the nose dips and
  comes back). `pitch: deg | keys` (+ nose up: the climb), `lights: [[t0, t1]]`, `speaker: [[t0, t1]]` (rings from the grille over
  the door: "a speaker talks in Mara's voice").
- `door: [[t, 0..1]]` slides the door (lower white leaf + framed glass) back along the outside toward the tail: a real opening shows
  the seats and the riders. `door_side: "left" | "right"` (of the cart; a cart coming at the lens shows its LEFT side on screen right).
  `lock: t` = the lock light by the door turns red (a quick blink) — pair with a clunk SFX; `lockLight: false` hides it.
- Riders: actors `ride: "cart"`, `seat: "s1" | "s2" | "s3" | "s4"` (front left / front right / back left / back right) — seated
  (sit_chair), side figures when the cart is seen from the side, front / back figures when it comes at / goes from the lens; seen
  through the glass (the inside is drawn behind them, the near walls / roof / glass in front). Boarding: walk the actor to the door,
  then `rideOn: [[t, 1e9]]` from the moment it is in.
- `rail: { points, posts? }` draws a single steel rail on low posts along those points — only for a plate with NO painted track.
- Known limits: the cart is a rigid box (no articulated bogie on a curve); riders do not turn their heads on their own.

### `cabin_pov` — the windscreen POV frame (screen space)
```json
{ "type": "cabin_pov", "speed": 0.7, "bumps": [2.6], "press": [3.4, 3.9] }
```
The cart's cabin seen from the back seat, fixed on screen over any landscape plate (`hud` is set by itself; drawn in front): white
A-pillars and roof header with a sensor pod, two side windows, the windscreen, parked wipers, a graphite dash top, a console with a
BLANK dark screen and round amber buttons. `speed: 0..1 | keys` (0 = parked), `sway` (× the rocking), `bumps: [t…]` (a jolt),
`rail: false` (else the single rail ahead with its posts flicking past = parallax), `vp: [x, y]` (where the rail ahead runs over the
hill), `press: [t…]` (a button lights for 0.3 s and goes dark: "nothing you press will stop it"), `color`. Give the plate a slow
`cam` drift / pan under it (the near posts and side-window streaks run faster = the parallax). Used for the six [WIDE] montage lines
of Part 1 (bay_from_hill_dawn, station_hill_dawn …). The plate `cart_cabin_dawn` is the painted inside instead (no code frame there).

### `harbour_robot` — the white tracked utility robot
```json
{ "type": "harbour_robot", "id": "robot", "path": { "points": [[1480, 790], [1100, 745], [760, 735], [640, 748]], "at": 0.3, "dur": 9, "ease": "none" },
  "lights": [[0, 12]], "fall": { "at": 9.3, "water": 880 } }
```
≈ 1.7 m long, 1.1 m tall: white hull with a chamfered nose, graphite belly band, cyan status light, a dark sensor head with a cyan
eye, graphite tracks with road wheels and moving lugs, a rotating BRUSH ROLLER on two arms in front (bristles turn; `brush: true |
[[t0, t1]]`, default while it moves) and an ORANGE rotating beacon on a short mast (a beam sweeps round, a flash each time it faces
the lens; `beacon: true | [[t0, t1]]`, default on). `lights` = white work lamps. `color` / `trim` recolour it.
- `fall: { at, water (stage y of the surface below the edge), drop?, fwd?, splash? (false), size? }` — at `at` (put it where the path
  reaches the quay edge) it rolls over: the nose tips down about the front of the tracks, it drops under gravity, a `plunge` splash
  at the water (added by itself), sinks below the line; the beacon goes dark under water.
- Sound: brush whir + track rumble while it moves, beacon tick, the splash.

### Crowd phase `follow` — the dead trail a moving object
```json
{ "kind": "zombie", "mix": "gull_island", "n": 22, "area": [1500, 720, 1880, 860], "behavior": "idle",
  "phases": [{ "at": 0.6, "behavior": "follow", "obj": "robot", "lag": 1.4, "gap": 0.22, "spread": 0.5, "speed": 80 }, { "at": 11, "behavior": "idle", "face": 1 }] }
```
Each member walks (shamble, arms out) to a point that trails the object's path by its own delay: `lag` (s, 1.0: the first one), `gap`
(s between members, by how near each starts), `spread` (0.45: the herd keeps its shape), `speed` (px/s to catch up, 70), `keep`
(figure units, 85: never closer than that to the object), `gait`, `until` (s; default the object's `fall.at` or the end of its
moves — they stop where they got to). A later phase `idle` / `still` (with `face`: "the herd turns round") or `move` (from where
they stopped) works. Any object with a position: harbour_robot, robot_dog, drone, vehicle, shuttle_cart, anything with path/moves.
Two crowds for "the herd follows FAR, twenty break off": one `follow`, one ordinary `move` to the door. Members drawn by this phase
skip crowd `kill` waves (kill them in a later shot / another crowd).

## Crowd `follow` + `trail` (H2-E033 engine pass 2C, 2026-11-11)

The pass-O `follow` gives every member its own delayed copy of the object's path: a herd wider than the path bunches, cuts the
corners and can get ahead of the object. Add **`trail: true | { lanes? (2), width? (px, 0.6 figure heights), spacing? (figure
heights between ranks, 0.62), speed? (px/s) }`** to the follow phase: each member takes a slot ON the object's own trail — `keep`
behind it (85 units), then rank after rank `spacing` apart, `lanes` abreast inside `width` —, walks there at a capped speed (≥ 1.25 ×
the object's top speed), is never let ahead of the object and keeps its distance from the others. The rest of follow (until, gait, arms,
later idle / still / move phases) is unchanged; without `trail` = as before.
```json
"phases": [{ "at": 0.6, "behavior": "follow", "obj": "robot", "lag": 1.0, "gap": 0.22, "speed": 80, "trail": { "lanes": 2 } }]
```
Demo `episodes/H2-E033_commando_zombie_part2/h2/_demo/E2C_trail.json` (A = plain follow: one overtakes; B = trail: strung out behind).

## H2-SP01 security robots (engine pass B, 2026-11-19)

The white humanoid security robots of "Machine from the Future" (look: Drive README Writing Rules 5.19 — white, futuristic, man-height,
smooth rounded shells, thin pale-blue light lines, a pale-blue eye strip; damage = cracks, scorch, torn panels, the base stays white).
They are ACTORS on the human joint rig, so every pose, cycle, `go`, `strike`, `grip`, reach step, fight-matrix blow and fall works on
them and against them. Code: rig.js block `H2-SP01 engine pass B` (the body item, poses, cycles), stage.js block `H2-SP01 engine pass B`
(gaits, falls, cuts, objects; a pre hook on the `H2_E025.mount` chain + one post hook at the end of the mount, `OBJ.__sp01Bpost`).
Opt-in: nothing changes without a security_robot actor or one of the new objects. Demo
`episodes/H2-SP01_machine_zombie/h2/_demo/sp01_B_gen.mjs` → `sp01_B_demo.json`, contact sheets `_demo/sp01_B_*.jpg` (previewed on
E038's barn plate: SP01 has no plates yet).

**The robot.** BODY `security_robot` in the figure's body list draws the whole robot over the joints and hides the stick figure (line,
hands, head): white limb shells with graphite joint rings and a pale-blue light line on each forearm / shin, shoulder pads, round mitts,
boots, a white torso with a waist joint and panel seams, a rounded white helmet with a dark visor band and the eye strip. Side view: the
far limbs a shade greyer; front / back views: arm and hip sockets set out to the sides. Cast entry (SP01 `security_robots`): `hair:
{ style: "bald" }, headwear: [], face: [], body: [{ type: "security_robot" }]` (a generic demo actor: `dress` with the same fields).
Item fields (an actor's `robot: { … }` is merged into its item for that shot — the way to key a cast robot's eye / head per shot):
- `eye: "on" | "alert" | "off" | "flicker" | "scan" | [[t, state], …]` (stepped keys, shot time). `alert` = the strip brightens to white
  with a short lens flare at the key ("its blue strip brightens"); `off` = dark (the Day-3 bank window); `scan: true` (or state "scan")
  = a bright dot sweeping along the strip (sentinels on the steps), `scanRate` (2.2).
- `turn: deg | [[t, deg], …]` — the head turned from its profile toward the lens (90 = looking straight out of the screen; smooth keys,
  side view): "the last one's head turns toward the hedge".
- `burnt: true | 0..1` (soot + scorch blotches), `pocks: true | n` (bullet pocks with cracks), `torn: true` (the chest panel torn open,
  wires), `missing: ["arm0" | "arm1" | "leg0" | "leg1" | "head" | "upper" | "lower"]` (static, for wrecks), `color`.
- A robot actor gets `idle: false` by default (no breathing / sway: it stands machine-still); its `go` gaits map to the robot gaits
  (walk / shamble / limp → `robot_walk`, run / sprint → `robot_run`, sneak / stalk → `low_run`; `march` kept); its strikes get
  `vary: false, finisher: false`.
- **Poses**: `robot_stand` · `robot_stand_front` · `robot_stand_back` (sentinel stance) · `robot_ready` (guard) · `robot_low` (the
  fast-and-low crouch, held) · `robot_swing_wind` → `robot_swing` (the heavy flat arm swing, arm 1) · `robot_punch_wind` → `robot_punch`
  · `robot_grab` (both arms out) · `robot_tear` (yanks back) · `robot_twist` (pairs with a grip) · `robot_slumped` (on its knees, head
  down: the chest-kill rest) · `robot_lie_back` · `robot_lie_front`.
- **Gaits** (`go.gait`; the cycles `robot_walk` / `robot_march` / `robot_run` / `robot_low` also work as `cycle`): `robot_walk` (stiff, upright, 100 px/s), `march` (in step, straight arms swinging: give a file the same start
  and speed and they stay in step), `robot_run` (360), `low_run` ("fast and low": a deep forward lean, arms swept back, 380). Front /
  back depth walks use the shared depth walk.

**Cuts and kills** (stage, at mount). A `strike` at a robot takes `cut`:

| `cut` | what happens | its fall |
|---|---|---|
| `"waist"` | cut in half at the waist joint: a white-blue slash glow, sparks + white shell shards, smoke; the upper half slides off the cut, topples AWAY from the blade, drops and lands (a small bounce); the legs buckle onto their knees; both cut faces glow white → orange → dark (2.5 s), loose wires | `robot_legs` |
| `"head"` | the blade takes its head: the helmet flies up, over and down, bounces and rolls, dark; the neck stump sparks and glows | `crumple` |
| `"chest"` | the blade through its chest: sparks, the eye stutters and goes dark, it slumps onto its knees | `robot_slump` |
| `"eye"` | (also every head-high bullet kill) the strip pops white and goes dark, blue glass + sparks, it falls stiff as a plank | `robot_stiff` |
| `"arm"` / `"arm0"` / `"arm1"` | the arm comes off at the shoulder (sparks, a sputtering glowing stump), falls and lies on the floor; NOT a kill: the robot drops forward onto its other hand and stays reaching (alive, `z_prone_reach`: "it falls, still reaching"); kill it later | `legs` (alive) |
| `"off"` | a plain kill: eye dark, sparks | the blow's fall |

Without `cut` a kill is read from the weapon: a blade (laser_blade, sword, knife, cleaver, axe …) by the blow's kind — side / back swing
= waist, thrust = chest, chop / rising = head; a bullet = eye (pt head) or chest; anything else = off. Cut strikes default to `weight:
"kill"` and small pushes (the halves land near the legs). Robots never get the dust puff (the kits' puffs are removed for them); body
blows / non-kill rounds give a small spark burst. A grip the robot still holds lets go at its kill. Blows: `pose: "sword_mid"` +
`wind: "sword_side_wind"` for the waist, `sword_cut_side` for the head, `sword_thrust` for the chest, `sword_cut_down` (+ `wind:
"sword_high"`) for the arm — an explicit pose (`pose: "auto"` aims at the head and gives a head cut).

**Reach-check** (pipeline/h2/reach-check.mjs, pass B): a blade blow at a robot is measured with the whole blade (fist → tip) against the
struck part, less the shell (≈ 4.5 units) — a cut goes THROUGH the robot; blows at anything else are measured as before. The cut-off
arm lands just behind where the robot ends up (it falls forward, still reaching); the cut-off head lands clear of its own body.

**The robot's own blows.** A strike BY a robot works like any strike (step-in, hit-stop, the target's recoil): `{ t, strike: { target:
"n", pose: "robot_swing", wind: "robot_swing_wind", weight: "heavy" } }`. `miss: true` = it misses (no hit, the arm sweeps on): pair it
with the hero's `duck_slip` just before and a `robot_fx { kind: "dent" }` where the arm lands ("you duck a white arm that dents a
gatepost"). Grabs use the existing `grip`: "tears the rifle off your shoulder" = robot `pose: "robot_grab"` + `grip: { actor: "n", at:
"shoulders", hand: 1 }`, then `grip: null, pose: "robot_tear"` while the hero takes `slip_off { item: "rifle_slung", prop: "rifle", to:
[x, y], end: "land" }` (the rifle flies off and lands); "twists your dead arm till the shoulder cracks" = `grip: { actor: "n", at: "hand0",
hand: "both" }` + `pose: "robot_twist"` (blend 0.35), the hero `pose: "hit_gut"` + `robot_fx { kind: "shoulder", actor: "n", pt:
"shoulders" }` (his shell cracks: sparks + white chips), then the blade through its chest (`cut: "chest"`).

**Objects.**
- `robot_fx { x, y | actor + pt, at, kind, dir?: ±1, sparks?, shards?, smoke?, size?, floor?, seed? }` — kinds `cut` · `chest` · `eye`
  (blue glass, a white pop) · `neck` · `arm` (sputters on 1.3 s) · `hit` · `shoulder` · `dent` (wood chips + a dent mark that stays) ·
  `sparks`. Sparks on gravity arcs, white shards that tumble and come to rest on `floor`, a thin smoke wisp. Added by itself for every
  robot hit / kill; write it by hand for the hero's shell, a gatepost, a wall.
- `robot_bay { x, y (the opening's bottom centre) | quad: [TL, TR, BR, BL], w?, h?, open: t | [t0, t1], close?, frame?: false, wall?:
  true, light?: false, color?, count + gap | list }` — a white wall bay: the dark recess (cyan light strip, two charging clamps) drawn
  behind every actor, two white leaves that slide apart into the wall (a pale-blue seam light that brightens just before), a frame and a
  status light sorted with the actors at the floor line. A robot stands IN the bay at the bay's x and y − 4 (front view
  `robot_stand_front`): behind the leaves until it steps out (`go` to a y below the bay). Default size 46 × 116 figure units (≈ 0.8 × 2.1
  m). `quad` = a bay on a side wall in perspective (measure the painted bay's corners). `frame: false` when the plate paints the frame;
  `wall: true` draws a white wall panel round a code-drawn bay (a plate without bays). A row: `count: 5, gap: 160` (or `list`) — each
  bay its own sorted object.
- `robot_wreck { x, y, variant?: 0..6, face?, burnt? (1), pocks? (5), smoke?: true, size? }` — a burnt white robot lying where it fell
  (the rig's own robot, eye dark): 0 on its back · 1 face down, an arm gone · 2 the upper half alone · 3 slumped on its knees · 4 headless
  on its side · 5 chest torn open, an arm gone · 6 a leg gone. `robot_wrecks { rows: [{ y, x0, x1, n, jitter? }] | area: [x0, y0, x1, y1]
  + n, seed?, burnt?, smoke? (share, 0.25), size?, variants? }` = many (each sorted at its own y).

**Recipes (H2-SP01).**
1. *Day 0 memory, the white corridor*: bays on the corridor walls (`quad` per painted bay, or a frontal row `count` + `gap`), all `open`
   at the same t; one robot in each (`robot: { eye: [[0, "off"], [open + 0.25, "on"]], scan: true }`), every one `go` out at the same t
   (+ 0.02 s each) = "all at once, in a perfect line". "Twenty pour out" = more bays / robots streaming out with `robot_run`. The laser
   cuts one in half: hero strike `cut: "waist"` ("white shell shatters through the air" = the cut's shards; a `robot_fx { kind: "cut" }`
   on another for more).
2. *Day 1 Northgate's steps*: robots in `robot_stand` / `robot_stand_front` on the steps (`idle` is off by itself), `scan: true`.
   *Day 3 bank window*: one `robot_stand_front`, `eye: "off"`, behind the glass occluder.
3. *Day 30 riverbank*: six `low_run`; the first: hero `gunfire { target: "<robot>", shots: [t] }` (pt head = the eye shot, stiff fall);
   one `cut: "waist"`; the grab + tear + `cut: "arm1"` (it falls still reaching; finish it later or leave it); robots and dead in the
   doorway = strikes at both with the usual fight rules (the dead keep the dust puff).
4. *Day 38 lane*: three robots `march` in single file (same speed, 130 px apart); the last one `turn: [[t, 0], [t + 0.4, 70]]` + `eye:
   [[0, "on"], [t + 0.35, "alert"]]`; the hedge burst: the first `cut: "head"`; the swing (`miss: true`) + hero `duck_slip` + `robot_fx
   dent` on the gatepost; the next `cut: "waist"`; the last grabs `hand0` and twists, `robot_fx shoulder` on the hero, `cut: "chest"`.
5. *Day 39 Camp Merrow gate / Day 59–60 Fort Ashby*: `robot_wrecks { rows: [...] }` before the gate ("a dozen" / "rows"), `smoke` ≈ 0.3.

**Sound** (SFX lines by the planner — `node pipeline/sfx-find.mjs <words>`; request the missing ones for the kit): servo whine /
hydraulic step (robot walk; the march = a crisp metallic footfall in unison), sliding bay door + pneumatic hiss, an eye-strip power-up
chirp (alert = a rising electronic tone), laser blade through metal (a hot sizzle + crack), ceramic shell shattering, electric spark
crackle, a heavy machine body hitting the ground, a power-down whine (eye off), a metal arm clanging into wood (the gatepost), a rifle
torn off its strap.

**Known limits.** Cut-off pieces fall in the plane of the screen (a robot cut while walking at the lens drops its half sideways); the legs
after a waist cut always buckle onto their knees; front / back depth walks use the human depth walk (less stiff); `turn` works in side
view only; the cut snapshot is taken at mount from the robot's joints at the blow (seek-safe), so a blow written on a moving robot
cuts it where it is at that moment.

## H2-SP01 drones and the swarm (engine pass C, 2026-11-19)

The white drones of "Machine from the Future" (Writing Rules 5.19: white, futuristic, four rotors, a pale-blue ring of light; from Day 33
armed — a short black gun under the body; damage = cracks, scorch, torn panels; burning = flames + black smoke on the white shell). Code:
stage.js block `H2-SP01 engine pass C` (+ rig.js block of the same name: two new sword poses). OPT-IN: `drone` with `model: "sp01"`
and the new objects; the old E032 drone (no `model`) is drawn by its own code, unchanged. Everything is a pure function of t; targets,
hits, cuts and falls are decided at mount (a pre hook before every kit). Demo `episodes/H2-SP01_machine_zombie/h2/_demo/sp01_C_gen.mjs`
→ `sp01_C_demo.json` (preview on E038's plates) + `sp01_C_gates.json` (the hero as SP01's `you`, for the fight gates); contact sheets
`_demo/sp01_C_sheet1…5.jpg`.

**The drone.** A smooth white saucer (a squashed dome, a waist band, a bowl, a graphite belly plate), a dark sensor eye at the front, four
white arms to ducted rotors (spinning blur + streaks; two still blades when down), and the pale-blue RING OF LIGHT round its waist (glow +
blue + white core) with a bright dash turning round it. Drawn with the robots' 3-D kit seen from the plate's camera, by default a little
from ABOVE (20–42°: the white shell and the ring read; `below: true` = from under, the belly shows; `el` fixes it). Below `lodPx` (26 px
across) it is a light far glyph (white body, pale rotor discs, the blue ring) — a swarm in the distance reads as a pale cloud.

```json
{ "type": "drone", "model": "sp01", "id": "d1", "ground": 760, "size": 1.25, "moves": [[0, 200, 300], [1.6, 820, 330], [4.0, 860, 330], [6, 1600, 280]],
  "sweep": { "floor": 790, "amp": 28, "rate": 0.3, "hold": [[1.7, 4.0, 980]] } }
```
- **Where**: `x, y` (screen: its centre) + `moves: [[t, x, y]]` (smooth keys) | `path: { points, at, dur, ease: "inOut" | "none" | "in" | "out" }`
  | `wander: { area: [x0, y0, x1, y1], speed? (60 px/s), seed? }` (drifting up and down a lane "like gulls"). A hold = two equal keys.
- **Size**: `ground` (the floor y under it → the plate's scale there; ALWAYS give it for a drone in the sky) | `s` (px per unit), `size` (×; 1 ≈
  a 0.6 m drone), `minPx` (14). `yaw` (22: a three-quarter view; deg or keys), `bob` (hover), `tilt: false` (no lean into its travel), `z`
  (sorting; default the floor under it).
- **Light ring**: `light: "blue" | "red" | "amber" | "white" | "off" | "flicker" | "#hex" | [[t, v]]` (stepped), `spin` (0.55 rev/s: the
  dash). It flickers while it burns and goes dark when it is down.
- **Sweep** (the searching cone): `sweep: true | { floor (y the light lands on), amp (26°), rate (0.22 Hz), width (15°), flat (0.26), alpha
  (0.13), on: [[t0, t1]], hold: [[t0, t1, x]] }` — a pale-blue cone from the belly to an ellipse on the ground swinging side to side, a scan
  line across the spot; `hold` = it locks on that x ("hangs still over a spot for a long minute") and eases back out.
- **Speaker**: `speaker: true` (a grille puck under the belly) + `talk: [[t0, t1]]` — uneven sound rings out of the grille and the ring of
  light pulsing with the voice (Day 17: a woman's voice; the voice itself = the voice track, fx "speaker").
- **Armed**: `armed: true` — a short black gun on a mount under the belly; it AIMS: at the round's target 0.45 s before it fires, else its
  travel direction (`aim: deg | [[t, deg]]`, 90 = straight down) or `track: "<actor>" | { actor | obj | point, from, until }` ("gun swinging").
  It never points up through the body. Fire: `fire: [[t0, t1]]` (`rate` 7/s) and / or `shots: [t…]`, `target` / `targets` (per round, like
  gunfire): an actor key | `[x, y]` | another drone's id | `{ actor, pt?, hit?: true, disarm?: true, to?: [x, y], miss?, pose? }`.
  - a DEAD actor: its first round kills it (bullet hit, `fall`); `kill: false` = no kills.
  - a LIVING actor: the rounds go `miss` (18) units over the head (the tracers fly on past) — unless `hit: true` ("rounds tear across his
    face": a jolt + sparks and white chips on a machine shell / a dust puff on a man) or `disarm: true` (the held gun spins out of the hands
    and lands at `to`, the hands are empty from that round; pair a pose).
  - a point: a spurt (`hitKind`: ground | metal | glass | water; `spurts: false`). "The glass beside her bursts" = rounds at the window
    point with `hitKind: "glass"` (+ a `glass_burst` / `glass_crack` by hand for a whole pane).
  - effects: muzzle flash, tracers (the last three rounds), gun smoke; `tracer: false`. Rounds after its death are dropped unless
    `fireFalling: true` ("one fires as it falls").
- **Shot down**: `shot: t` — a flash, sparks, an arm with its rotor and white shards flying off (they land on the floor), grey smoke
  streaming, it spins down (`fall: { to: [x, y] | floor: y, dx?, dur?, spin? (2.2), rest?: "side" | "belly" | "flat" | "tilt" }`; default:
  ≈ 420 px down, drifting with its travel) and lands with a bounce, dust and sparks, then lies as a wreck (cracks, a missing arm, rotors still,
  ring dark). Set BY ITSELF by a hero `gunfire` aimed at its id (the last round of the first run: one shotgun shot, or two rifle rounds
  `shots: [t, t + 0.25]`), and by another armed drone's round.
- **Cut in two**: `cut: t` (+ `cutAng`) — set by itself by a blade `strike` whose target is its id (fights-combat.md "Blade and rounds at a
  drone": `pose: "auto"` picks the cut for its height). The drone splits along the blade's line: two halves part, fall turning and land
  flat, the cut edges glow white → orange → dark (2.4 s), sparks and white chips. Uses `fall.floor` / `floor` / `ground`.
- **Burning**: `burn: true | t` — flames on the shell (the painted fire), thick black smoke trailing behind it (puffs left along its path),
  the shell blackening (`burnt: 0..1` fixes the soot). With `tumble: { at, to: [x, y], dur? }` it tumbles end over end out of the sky to `to`
  and burns on where it lies ("burning drones tumble out of the north mouth").
- **Wreck**: `wreck: true` (x, y = where it lies on the floor) + `variant` 0–5 (0 on its side, an arm gone · 1 belly up · 2 tilted on a broken
  arm · 3 two halves · 4 belly up, burnt · 5 flat, crushed), `burnt`, `burn: true` (still burning), `smoke: true` (grey wisps), `fire: false`,
  `armsGone: [i]`. Broken rotor guards, rotors still, the ring dark.
- **Belly text**: `belly: "NORTHGATE AERIAL WORKS · UNIT 0114"` — the unit number on the belly plate when the belly faces the camera
  (`below: true`, a wreck belly up) at ≥ 40 px; too small to read in a normal shot: the legible close-up is `drone_belly`.

### `drone_belly` — the close insert (Day 33: "NORTHGATE AERIAL WORKS · UNIT 0114")
```json
{ "type": "drone_belly", "x": 640, "y": 880, "w": 300, "rot": -8, "text": ["NORTHGATE AERIAL WORKS", "UNIT 0114"], "burnt": 0.4 }
```
The wreck lying belly up, seen from straight above, drawn flat at `x, y` (stage px; `w` = across the rotor guards): the white shell rim, the
dead light ring, the graphite belly plate with the stencil in white League Gothic (each line fitted to the plate: always legible), rivets,
the gun stub below the plate, broken rotor guards (`broken: [arm indices]`, default [1]), scorch (`burnt`), cracks (`cracked: false`),
smoke wisps (`smoke: false`). Use a close camera on the car-park plate (`cam: { from: [x, y, 3] }`) so it fills about half the frame.

### `drone_swarm` — the ~60 (Day 43)
```json
{ "type": "drone_swarm", "id": "sw", "n": 60, "armed": true, "ground": 560, "size": 1.35, "spread": [230, 90], "swirl": 0.45, "gap": 0.012, "lag": 0.1,
  "rise": { "y": 372 }, "path": { "points": [[620, 470], [700, 300], [900, 190], [1250, 150], [1700, 120]], "at": 0.2, "dur": 5.6 } }
```
Expands at mount into `n` sp01 drones (ids `<id>1 … <id>n` — each one can be shot, cut, burn, or get its own fields through
`members: { "7": { … } }`), each following a LEADER `lag` + rank × `gap` s behind (small gap = a tight cloud, larger = a stream), at its
own place in the cloud (`spread` px, or [rx, ry]) orbiting slowly (`swirl` rad/s), at a depth scale in `depth` ([0.72, 1.12]). Leader:
`path` (as above) or `follow: "<object id | actor key>"` (+ `above` px over it, `dx`) — "they dive after the decoy car" (a vehicle's
`moves` are read). `rise: { y }` = every member is cut off below that line (it rises from behind the hills). `into: { point: [x, y], r? (320),
at? }` = "like smoke into a chimney": the cloud narrows as the leader nears the point and each member fades into it as it arrives (the leader's
path should end there); the tunnel mouth's dark interior on the plate does the rest. `haze` (0.5 | false) = a soft white glow round the
cloud (the humming cloud at distance). `armed`, `light`, `burn`, `lodPx`, `size`, `s`, `ground`, `z` / `layer` pass to the members.

### `drone_wrecks` — "about sixty lie burnt in the tunnel and across the road"
`{ "type": "drone_wrecks", "id": "w", "area": [x0, y0, x1, y1], "n": 30 | "rows": [{ "y", "x0", "x1", "n", "jitter"? }], "seed", "burnt" (share
burnt, 0.85), "fire" (share still burning, 0.12), "smoke" (share smoking, 0.3), "size", "variants"? }` — many wreck drones, each sorted at its own
y (they never pile on one spot).

### Recipes (H2-SP01)
1. *Day 1 / 2 / 10 / 44 — a drone over the street*: `moves` across the sky with a hold, `sweep` with `hold` on the spot it hangs over; give
   `ground` = the street's y under it. Day 31 "like gulls": 4–6 drones with `wander` areas at different heights / grounds.
2. *Day 17 — the speaker drone over the gate*: `speaker: true, talk: [[…]]` (the "mother" voice on the voice track); the hero `gunfire {
   kind: "shotgun", target: "<drone id>", shots: [t] }` → it bursts, spins down, smokes and lies (`fall.to` on the ground beyond the gate).
3. *Day 33 — the armed drone over the roof*: `armed: true`, `moves` up from behind the roofline (an occluder of the roof hides the start),
   `fire` windows with `targets` = Sara (rounds over her: she ducks) then window points (`hitKind: "glass"`); the hero `gunfire { kind:
   "rifle", target: "<id>", shots: [t, t + 0.25] }` → spins down into the car park (`fall.to`). Cut to `drone_belly` for UNIT 0114.
4. *Day 43 — the swarm*: (a) `drone_swarm` with `rise` over the hills; (b) the dive: `follow: "<decoy car id>"` or a `path` down the road
   ending in the south mouth + `into`; (c) the tanker: `explosion` + `fire` + `smoke` at each mouth (tanks-rail / core; `fx.shake` allowed);
   (d) burning drones out of the north mouth: drones `burn: true, armed: true` on a `path` out of the mouth + `tumble`; (e) the hero cuts them
   out of the air: blade `strike { target: "<drone id>", pose: "auto" }`; one fires as it falls: `shot` (or `tumble`) + `fire` at
   `{ actor: "you", pt: "head", hit: true }` + `fireFalling: true` — the hero takes the hits and moves (fight-tempo SITDUCK); another shoots
   the rifle out of his hands: `targets: [{ actor: "you", disarm: true, to: [x, y] }]`, then the blade comes out (`prop: laser_blade, out`
   keys); (f) the aftermath: `drone_wrecks` in the tunnel and across the road (+ the `fire` / `smoke` shares).
5. *Day 60 — one last drone at Sara*: `armed`, a diving `path` from the trees, `track: { actor: "sara", from, until }` (the gun swinging),
   the hero beside her `strike { target: "<id>", pose: "auto" }` (above her head → `sword_cut_over` / `sword_cut_rise`), `fall.floor` = her
   floor: the halves drop at her feet.
6. *The cleave* (every SP01 [FIGHT]): strike `cleave` — fights-combat.md "Cleave".

**Sound** (SFX lines by the planner; `node pipeline/sfx-find.mjs <words>`; request the missing ones): drone hum (a small quadcopter, a
higher electric whine), the swarm hum (a deep swelling drone of many rotors), the drone speaker voice (fx speaker), a small drone gun burst
(a light fast rattle), rounds snapping past / into glass, a drone hit (plastic crack + sparks), a drone spinning down (rotor whine falling
in pitch) + its crash on asphalt (plastic and metal clatter), `laser-blade-sweep` / `laser-blade-cut` (a hot sizzle through a shell),
burning drones (crackle + whoosh), the tunnel blast (a long roar out of both mouths).

**Known limits.** The gun is drawn flat (2-D) under the 3-D body; a cut splits the drone along one straight line in the screen plane (the
halves fall in the picture plane); swarm members do not avoid each other (the orbit spreads them); the far glyph has no gun; `into` fades
members at the point (no occluder by itself: the painted mouth / an fg occluder sells the "inside"); belly text on the 3-D drone is tiny —
use `drone_belly` for anything that must be read.

## H2-SP01 v13: mirror shields and the reflected laser (engine pass v13, 2026-11-20)

Day 30 security footage of Day 0 (CAM 07, the white corridor): "The second rank steps forward behind shields polished bright as mirrors.
Your beam hits the first shield and comes straight back. It strikes your own left forearm, again and again, while you keep firing. The
emitter glows red, then black, and sparks pour out through your skin. You switch to the blade and go through them the old way, shields and
all." Code: rig.js + stage.js blocks "H2-SP01 engine pass v13". OPT-IN: a robot without `shield` and an arm_laser without the fields below
draw exactly as before. Demo `_demo/sp01_v13_gen.mjs` shots `V_rank2`, `V_bounce`, `V_shield_cut`, `V_cut_close` (sheets
`_demo/sp01_v13_sheet3.jpg`, `sheet4.jpg`).

**The shield** — BODY `security_robot` `shield: "mirror"` (or `true`; `"white"` = a plain matte white shield), `shieldHand` (0), `glint`
(true: a bright sweep across the face every ~3.4 s | false | `[t…]`). Set it per shot on a cast robot with `robot: { shield: "mirror" }` (merged
into its item). A tall white shield (≈ 63 × 25 units: knee to eye) held in front by the shield hand WHATEVER the pose or gait says (the arm is
locked to the carry; walks / marches / strikes keep working): polished like a mirror — a chrome gradient, two white reflection streaks, a
reflected horizon band, a white bevel, a graphite edge in side view (three-quarter, so the polished face reads), face-on in front view (a
shield wall at the lens). Pose **`robot_shield_brace`** = braced behind it. On the robot's death the shield falls: a blade kill through the
waist (`cut: "waist"`, or a side swing with a blade) **cuts the shield in two at the same line** — the top piece slides off and drops flat, the
lower piece topples, both cut edges glow white → orange → dark; any other kill (eye shot, chest, head, off) drops it whole and it topples flat;
`cut: "arm0"` on the shield hand drops it with the arm. Reach: write the blows as for a bare robot (the blade goes through the shield);
the shield adds ≈ 15 units in front of the body, so start the hero a step further back if the picture crowds.

**The reflected laser** — `arm_laser` (pass E) new fields:
```json
{ "type": "arm_laser", "actor": "n", "hand": 0, "to": { "actor": "r1", "pt": "shield" },
  "pulses": { "at": 0.5, "n": 7, "on": 0.18, "off": 0.16 }, "bounce": true, "burn": 2.9 }
```
- `to: { actor: "<robot>", pt: "shield" }` aims at the face of that robot's shield (`dx` / `dy` to move the spot).
- `pulses`: `{ at, n, on? (0.16), off? (0.12) }` | `[[t0, t1], …]` — firing again and again (each pulse = one beam on).
- `bounce: true` (| `{ from: t }`) — the beam comes STRAIGHT BACK off the mirror into his own left forearm: a white star + flare on the
  shield, the return beam (a hair beside the out-going one so both read; it turns hot orange as the emitter heats), a burst of sparks on
  his forearm each pulse.
- the **emitter** (a lens on his forearm near the wrist): `emitter: "auto"` (default with bounce) = blue → **red** as the returns heat it
  (`heatTime` 0.9 s of returns = full red, glowing and pulsing) → **black** at `burn`; or explicit keys `[[t, "blue" | "red" | "black"]]`.
- `burn: t` — the emitter burns out: a white-orange burst, then black and smoking; pulses after it give **no beam**, only sparks spitting out.
- `spit: [[t0, t1]] | [t…]` — sparks POURING out through the skin (default `burn → burn + 2.6 s`), with a blue bloom on the dead lens.
- `OBJ.arm_laser.times(o)` → `{ pulses: [t…], burn }` (for the SFX: laser-fire per pulse, laser-ricochet, emitter-burnout, electric-sparks).
- Poses for the shooter: **`laser_aim_l`** (the left forearm straight out at shoulder height, the right fist back) and
  **`laser_aim_l_hit`** (the arm jerked back by the return, the shoulder turned away): alternate them on the pulses — `{ t: pulse + 0.05,
  pose: "laser_aim_l_hit", blend: 0.06 }`, `{ t: pulse + 0.16, pose: "laser_aim_l", blend: 0.1 }` — "while you keep firing"; after the burn
  `cower` / `guard` / a look at the arm.

**Recipe (CAM 07, 3–4 shots under the grey `cctv` of set-pieces.md "H2-SP01 v13"):** (1) `ng_corridor_alarm_dusk` straight on: the first
rank already in pieces (`robot_wreck`s / waist cuts by the arm_laser of pass E), the second rank of 3–4 shield robots `march` forward in line
(front view, `shield: "mirror"`, glints) = "steps forward behind shields"; (2) `ng_corridor_side_alarm_dusk` side on: Nine `laser_aim_l`, the
arm_laser with `pulses` + `bounce` at the first shield → red → `burn` → sparks pouring, he jerks back on each return; (3) the blade comes out
(`laser_blade out` keys), he runs in and cuts them through, shields and all: `strike { target, pose: "sword_mid", wind: "sword_side_wind", cut:
"waist" }` per robot, a `sword_thrust` `cut: "chest"` for one more. Space the robots ≥ 300 px apart at that framing so each cut reads.

**Limits:** the shield is a flat plank (no curvature), drawn three-quarter in side view whatever the robot's turn; it does not block bullets
or blades by itself (write the kills as usual); the reflection is stylised (no real mirror image of the scene); arm_laser bounce draws the
return along the incoming line (a mirror square on to him) — for an angled ricochet use a second plain arm_laser / `gunfire` tracer.


## Pieces across a cut (kit 2026-11-23, any level) — robot `was_cut`
A security robot cut apart in one shot starts the next one already in pieces: actor `was_cut: "<cut>" | ["<cut>", …]` (cuts: waist, head, arm0, arm1)
(+ `cut_dir`: ±1, the side the pieces fell; default behind it = −face). The pieces lie where the in-shot cut leaves them — the same fall, long
over: the upper half on the floor beside the kneeling legs, the helmet past the neck, the arm behind it — and the lower half takes the fall's
last pose (waist: the kneeling legs, head: crumpled) unless the actor writes its own `pose`. Copy x / y / face from the cut shot (SP01
sh_s6_033 → 034 no longer needs `robot_wreck` stand-ins). Demo `episodes/H2-SP01_machine_zombie/h2/_demo/kit42_robots.json` (KW_ref = the cut
shot, KW_after = the next one).
