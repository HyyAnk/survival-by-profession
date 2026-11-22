# H2 guide module — tanks-rail

Tanks (main gun, run-over, coax MG, turning), the E025 cast items, rail + set pieces of E025.
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).

## Engine pass (H2-E025 tank)

2026-11-02, tank commander (Two-One / Two-Two). Code: `channel/h2/stage.js` block "H2-E025 (tank commander …): THE TANK" (after
`OBJ.glass_crack`). Demo + previewer (borrowed E021 plate `apron_dawn`, demo cast = E021 cast):
`node episodes/H2-E025_tank-commander_zombie/h2/_demo/preview_demo.mjs --file tank_demo.json --tag t [--shots id,id]` (`--validate` =
no browser). Rig units: a person = 100 (1.8 m).

**Vehicle `tank`** `{ type: "vehicle", kind: "tank", id, x, y (track bottom on the ground), s?, face?, color? (#5b6340 olive), moves,
run | engine: [[t0, t1]], lights, tilt, sink, … }` — every vehicle field works (moves / tilt / pivot / sink / z). Side view, plain
olive steel, NO numbers, markings or text — Two-One and Two-Two are the same drawing. Size: hull 430 units long (7.7 m), turret roof
139 (2.5 m), the 120 mm gun 290 long from its trunnion (muzzle ≈ 2.8 m past the nose) — the same px per metre as `apc`, `army_truck`
and a figure at the same `s` (checked side by side, `tk_00_scale`). Parts: 7 road wheels, rear drive sprocket (teeth), front idler,
3 return rollers, the belt with moving links, side skirts (`skirts: false` = bare running gear), engine-deck louvres, rear exhaust
grille, tow hooks front and rear, headlight guard, turret with stowage basket + rolled tarp, smoke dischargers, gunner's sight,
commander's sight, two antennas, stowed tow cables and a tool rack on the hull side.
- **Tracks move by themselves**: wheels turn and the links run round the belt by the distance actually moved (`moves`); reversing
  turns them back; nothing turns when it stands. Dry ground: pale dust behind the tracks while moving (`dust: false` = none).
- **Engine**: `run` (or `engine`) = vibration + exhaust puffs; every run range STARTS with a dark diesel cloud from the rear
  exhaust (~2 s).
- **Turret**: `turret: [[t, deg]]` yaw (+ = the gun swings toward the camera: drawn in front; − = away: behind the turret). The gun
  foreshortens with cos(yaw), end-on (≈ 90°) it becomes a muzzle ring; past 90° the turret mirrors (gun over the engine deck).
  `elev: [[t, deg]]` main-gun elevation (− = up, default −3). Firing it (script v03.1): object `main_gun` (= `gunfire { vehicle,
  weapon: "main", … }`) — see "Main gun + run-over (v03.1)" below.
- **Roof machine gun** on the commander's cupola pintle — keys exactly like `apc`: `gun: [[t, elev]]` (− up, default −4), `yaw: [[t,
  deg]]` (foreshortens), `glow: [[t, 0..1]]` (barrel heating red). Fire it with `gunfire { vehicle: "<tank id>", bursts: [[t, 5]],
  tracer: true }` (flash, smoke, brass, tracers, recoil kick, the belt feeding). Gunner: the `hatch` rider with `pose: "gunner"` and
  a step `grip: { obj: "<tank id>", hand: "both" }` (both hands on the spade grips while the gun moves). Example `tk_03_mg`.
- **Seats** (`ride: "<tank id>"`, `seat`, `rideOn`): `hatch` = commander head-out in the cupola, from the waist up, hands resting on
  the rim by default (any pose step replaces it); `hatch2` = loader's hatch (same); `driver` = head-out in the driver's hatch at
  the front of the hull (head only — keep `elev` ≤ −3 so the barrel clears the head); `deck` (standing), `deck2` (sitting,
  `sit_floor`), `deck3` (crouching) = on the engine deck, drawn IN FRONT of the hull (Isla / Ashby riding on the back);
  `glacis` = crouched on the front slope, drawn in front (a dead one up on the slope, toward the cab window). A zombie climbing ONTO
  the glacis is a normal actor `go` (+ `offWalk`, fixed `s`), then `ride … seat: "glacis"` once up.
- **Hatch lids**: each lid opens by itself while a rider is in its seat; keys `hatchOpen`, `hatch2Open`, `driverOpen` (`[[t, 0..1]]`
  or a number) override. Every lid shut and no riders = **closed down**.
- **Tool rack**: a sledgehammer clamped on the hull side; `sledge: [[t, 0]]` (or `false`) hides it from t (he rips it off) — give the
  actor `prop: { type: "sledgehammer" }` at the same t (`tk_04_deck_sledge`). `cables: [[t, 0]] | false` hides the two stowed tow
  cables (taken off to tow).
- **Mud (Day 53)**: `sink: [[t, 0..1]]` (0.2 ≈ a hand's width, 1 = 0.6 m: the tracks gone) cuts the tank at the ground and draws a
  lumpy wet mud mound along the tracks; the running gear goes mud-brown (also `mud: true` or `muddy: [[t, 0..1]] | 0..1` without
  sinking; the brown is clipped to the track loop — 2026-11-03 fix of a pale box under the tracks on `underquay_*`); moving in mud
  flings clods off the tracks instead of dust. `ruts: true` = two dark track lines left behind from where it started. Example `tk_08_mud`.
- **Plain numbers**: every tank key (`turret`, `elev`, `gun`, `yaw`, `glow`, `sink`, `muddy`, `tilt`, `hatchOpen`…, `sledge`,
  `cables`, `taut`) takes a constant number as well as `[[t, v]]` keys.
- **Slopes / bumps**: `tilt: [[t, deg]]` + `pivot` like every vehicle (riders tilt with it).
- **Front view** `view: "front"` — head-on, 206 units wide: both tracks (links running while it comes on), hull front, turret front,
  the gun end-on: the muzzle ring at its true height (`elev` −3 ≈ level with the turret roof, the barrel's underside showing below
  it), headlights (`lights`), smoke dischargers. Move it toward the camera with `moves` (down the plate: it grows by the ground line)
  — the tunnel-mouth shots (`tk_10_front`). Simpler than the side view (no turret yaw, no mud).
  **Riders (2026-11-03)**: `hatch` (commander) and `hatch2` (loader) = waist-up out of their turret hatches, `driver` = head and
  shoulders out of the hull roof at the front-centre, in front of the turret, the muzzle ring still in front of his head. They are
  drawn IN FRONT of the tank and cut away below their hatch rim (`VEH.tank.riderCut`), so no body or legs ever show behind or under
  the hull; default poses face the camera (hands on the rim / arms down) — a `pose` step replaces them (keep it a front-view pose:
  `stand_front` or an object `{ view: "front", legs, arms }`). The deck / glacis seats do NOT exist in front view
  (they fall back to the commander's hatch): use the side view for anyone riding on the back. Test `fix_demo.json → fx_front`.

**Object `tow_cable`** `{ type: "tow_cable", vehicle: "<tank id>" (from its rear hitch) | from: { vehicle, at: "hitch"|"front"|[x, y]
} | [x, y], to: [x, y] | [[t, [x, y]], …] (a moving end: the carriage coupling, the span's nose) | { vehicle, at } | { actor, hand },
taut: [[t, 0..1]] (0 = slack, lying on the ground; 1 = straight, humming), ground?: y (where the slack lies), w? (px), at, until }` — a
thick steel cable (ink, steel core, twisted lay) with an eye at each end; drawn in front. Day 30: the eye over the coupling (`to` = the
coupling point), slack → taut as Garvey takes it up, then the end moves with the carriage (keyframe `to` at the carriage's speed).
Day 47: `to` keyframes along the span nose's arc as it swings. Example `tk_05_tow` (a car on the cable).

**Smoke screen (Day 27)** — tank key `smoke_screen: [[t0, t1]]` (+ `smoke: { len, h, depth, grow, wind, thin, pre, alpha }`) or
object `smoke_wall { vehicle | from: [x, y], at, emit? (3 s), pre? (s already poured: later shots of the same screen), dir? (default
behind the tank), len? (px it reaches ≈ 1600 × s), h? (≈ 520 × s), depth? (ground band toward the back ≈ h/4), grow? (4), wind? (10
px/s), thin?: [t0, t1], alpha? (0.5 per veil slice), slices? (3), n?, seed? }`. Thick white smoke pours from the rear exhaust (from
wherever the tank was at each moment) and rolls out into a huge soft wall over seconds, drifts and later thins to a haze. An opaque
soft body + billows hide the plate; `slices` soft veils are sorted WITH the actors across the wall's depth band, so a figure deeper
inside stands behind more of them: the dead in the smoke read as grey shapes, the ones at its front edge clearer, Isla and Ashby in
front of the wall stay crisp. For "grey shapes drift past them an arm's length away": the cans party at the front edge (y ≥ the
tank's y), the crowd 40–120 px deeper. Examples `tk_06_smoke_pour` (pouring), `tk_07_smoke_inside` (`smoke_screen: [[-8, -3]]` =
poured before the shot; `thin` at the end).

**Thermal sight** — `stage.look: "thermal"`: the plate goes dark grey (and the shot's plate cut-outs), every living figure glows
white-hot, the dead and cold steel are flat dark grey, a running tank shows a white-hot engine deck + exhaust (`warm: [[t0, t1]]` or
`thermal: "hot"` for one that just stopped). Overrides on any actor / crowd / object: `thermal: "hot"|"cold"|"off"` (also without the
look; `stage.thermal: { dead: "cold" }` = the dead near-invisible, set-pieces.md "The dead run cold"). Pair it with **`sight_hud`** `{ type: "sight_hud", shape?: "round"|"wide", color? (green | "white"), range?: [[t, 0..1]],
elev?: [[t, 0..1]], lock?: [[t0, t1]] (blinking target brackets), rec?: false }` — fixed to the frame (the camera pans under it):
dark field outside a round (or wide) view, reticle with a centre chevron, range ticks, stadia marks, side and bottom scales. No text.
Example `tk_09_thermal` (Tully's view: white shapes on the silo, Two-Two grey; the dead walking out of the tunnel).

**Fuel gauge** `{ type: "fuel_gauge", x, y, r? (90), level: [[t, 0..1]], run?: [[t0, t1]] (needle trembles), screen?: true (pinned to
the frame), at, until }` — a dark round dial, white ticks over 240°, red zone at empty, pump glyph, pale needle; no letters ("the gauge
climbs to full", "drops like a stone"). Example `tk_11_gauge`.
**Chalk marks** (H2-E037 pass B): `fuel_gauge { …, chalk: [v | [v, t_drawn], …], chalkColor? }` — a grainy chalk stroke on the glass
beside the needle at each level (0..1): the older days stay (dimmer), the newest is brighter; with a time it is drawn stroke by stroke over
0.5 s at t ("Hollis chalks a line beside the needle"). Demo B_powerhouse (the dial painted on powerhouse_lit's tank: `x: 1302, y: 680, r:
42`), B_gauge_insert (`screen: true, r: 300`).

Hooks touched outside the block (small): `vehGun(o, t, S, weapon)` asks `VEH[kind].gunAt` first (the tank's MG / main gun),
`muzzleNow` passes `gunfire.weapon`, `mountShot` calls `H2_E025.mount(S)` (smoke screens + thermal). 2026-11-03 fix pass: the
vehicle ride code asks `VEH[kind].riderCut(o, seat, t)` → `{ y, holes, pose }` (rider drawn in front, clipped below y with holes —
`applyLean` takes `cur.cutHoles`), and `drawPlateDoor` lifts a door above a plate occluder that contains it. Test shots
`h2/_demo/fix_demo.json` (front riders, mud, span, firing box; `preview_demo.mjs --file fix_demo.json`).

### Main gun + run-over (v03.1)

2026-11-03, script v03.1: the tank FIRES ITS MAIN GUN (HE) into the dead and RUNS THEM OVER. Code: `channel/h2/stage.js` block
`// ==== H2-E025 GUN BEGIN` / `END` (+ two small hooks: `drawCrowd` asks `C._e25`, `drawFence` takes `o.fallX`), `channel/h2/rig.js`
(`tank_shell` + `shell_*` poses, after `belt_box`). Cartoon, no gore (CLAUDE.md "Kills on screen"): dry dust puffs, the dead drop and lie
still with closed eyes. Demo: `episodes/H2-E025_tank-commander_zombie/h2/_demo/gun_demo.json` on this episode's own plates —
`node episodes/H2-E025_tank-commander_zombie/h2/_demo/preview_demo.mjs --ep --file gun_demo.json --tag gun --shots <ids>` (`--ep` = this
episode's cast / plates / plates_meta + fg; `--validate` = no browser). Shots: `gd_01_fire_side` (side view into a crowd),
`gd_02_bridge_far` (burst alone, packed bridge, `deck_view_dusk`), `gd_03_front_fire` (head-on down `street_long_day`),
`gd_04_front_crush` (head-on run-over), `gd_05_runover_side` (side run-over + fence), `gd_06_quay_yaw` (turret yawed away, down a quay),
`gd_07_mg` (roof MG), `gd_08_loader` (`tank_turret`: the loader's round).

**Object `main_gun`** `{ type: "main_gun", vehicle: "<tank id>", at: t | shots: [t…], target?: [x, y] | [[x, y], …] (one per shot; the
GROUND point it lands on), flight? (0.1 s: the burst is at t + flight — use that time for SFX / actor reactions), size? (1: the muzzle
blast), burst?: false | { size, r, r2, throw, dir, … any he_burst field }, shake?: true | amp, flash?: true, rock? (deg, 3), smoke?: false,
dust?: false (over water), streak?: false, wind? (px/s, 10), smokeLife? (4.5 s) }` — also written `{ type: "gunfire", vehicle, weapon:
"main", shots, target }`. Per round, automatically:
- at the muzzle (it follows `turret` yaw and `elev`, side and front view): a big spiky fireball stretched along the bore (round when the
  gun points at / away from the camera), a white core, a warm halo, a white blast-wave ring racing out; a ring of smoke round the bore
  (edge-on in side view, a full ring head-on) + a forward cloud that billows and drifts for ~4 s; dust kicked off the ground under the
  barrel (head-on: both sides of the hull);
- the 120 mm TUBE recoils ≈ 26 units in 0.05 s and runs back out over 0.8 s (it slides under the mantlet); the hull rocks back on its
  suspension (nose up ~2°, damped, × cos(yaw); riders rock with it); head-on the hull hops a little and the muzzle ring shrinks;
- a hot shell streak from the muzzle to `target` in `flight` s, then a thin fading trail (head-on with no target: no streak — the round
  comes at the camera);
- with a `target`: an `he_burst` there at t + flight (below), its crowd kills and its shake.
`shake: true` = a short shake at the shot (0.3 s) + a bigger one at the burst (0.5 s) — owner rule: shake only for big world events; a
tank gun qualifies, so it is opt-in per shot. One main-gun round every ≥ 4 s per object (the smoke pool is per latest round; a real
loader needs ~6 s anyway). The gunner and loader are inside (not drawn); the commander may be head-out in `hatch`.

**Object `he_burst`** `{ type: "he_burst", x, y (the ground point), at, size? (1 = a fireball ≈ 2.3 m at that depth: 120 px × the
plate scale), r? (kill radius px along the ground, 1.15 × fireball), r2? (knock-down radius, 2.1 ×), flat? (2.2: a depth difference counts
that much more — the kill area is a ground ellipse), throw? (1: how far the dead are thrown), dir?: ±1 (throw them all one way: away from a
quay edge), crowds?: false | [crowd indices], debris? (7), smoke? (s, 4.5), scorch?: false, shake?: true | amp, flash?: true, seed? }` —
the same burst alone, for "seen from the target end" (the far end of the packed bridge; the gun out of frame). The `explosion` fireball
lifted half its size off the ground + a dust ring rolling out along the ground + a low dust cloud that lingers + soil clods on arcs + a
short soil spray + a dark scorch on the ground (back layer, stays). It is sorted with the actors at its ground y: the dead nearer the camera
stay in front of the fireball. `explosion { …, kill: { r?, r2?, y? (ground), flat?, throw?, dir?, crowds? } | true }` gives an existing
explosion the same crowd kill.
- **Crowd kill (automatic, every non-animal crowd in the shot)**: members inside `r` at the burst time are lifted off their feet and
  thrown back AWAY from the burst (nearest highest and furthest, a backflip for the closest), land flat on their back / side with a small
  bounce, a dry body puff and a ground dust puff, eyes closed, still; the blast front reaches them nearest first (≤ 0.06 s). Members
  between `r` and `r2` are knocked down: driven back, sit down hard, eyes OPEN, sit 1–2.4 s, scramble up (`hit.getup` style) and carry on
  with the crowd's behaviour from where they were (their clock is held while they are down: no jump). Named ACTORS are not touched: give
  them their own `hit` / `down` steps at the burst time (t + flight).

**Crowd `crush`** `{ vehicle: "<tank id>", band? (px of ground depth the hull covers behind its track line; 60 × scale), near? (px in front
of it, 10 × scale), shove? (px either side of the band: knocked aside, 40 × scale), bump? (deg, 0.9) }` — the tank drives THROUGH the
crowd; contact is automatic from its `moves` (the hull nose reaching each member). In the band: the nose catches it, it folds back / forward
(some sideways) under the front, pushed along a little, is dragged under the track line, drawn behind the hull (the tracks / skirts hide
it), a dry puff, eyes closed; it lies FLATTENED (squashed to 70 %) on the ground behind the tank with a dust puff as the rear sprocket
leaves it. The hull bumps over every body (nose up as the front road wheels climb, nose down as the rear ones do; tracks keep running).
Just off the band: shoved aside (pushed along + out toward / away from the camera), sit, get up and carry on. Side view: give the crowd
area the tank's ground line (≈ y − 60·s … y + 10·s); head-on (`view: "front"`, the tank coming at the camera): the dead in its path
(|x − tank x| < half its width) fold and drop below the hull front and stay under it; those at the track edges are shoved out sideways.
Pair with SFX at the contact times (the crowd's first contact ≈ when the nose reaches the crowd area).
**r6 (owner 2026-11-03)**: side view, the body is dragged under as it folds so it lies WHOLLY under the hull, is cut away inside the
track footprint (a clip in the member's units) and shows again only once the rear of the footprint has passed ALL of it (dust puff) —
never a head or feet out under the idler / sprocket. So the tank must roll its own length (7.7 m) past the contact for the bodies to
come out within the shot: a tank that stops over them keeps them hidden. Later shots of the same place: crowd `flat: { lie:
"lie_back"|"lie_side"|"lie_front", vehicle? }` (n 1, tiny `area` at each body, `face`) = the dead already run over, lying flattened,
eyes closed; with `vehicle` they stay hidden while the tank's footprint touches them and show (puff) once it has left (sh_s2_027,
sh_s4_023/025/027).

**Fence flattened**: `fence { from, to, crush: { vehicle: "<tank id>", dur? (0.5 s) } }` — when the nose reaches the fence line it leans
and goes down flat (side view: SIDEWAYS in the tank's travel direction, `fallX`; head-on: toward the camera) with the usual bounce + dust,
and is sorted under the tank from then on. In side view draw the fence across the path as a receding line (near end low on the screen,
far end higher: `from: [1330, 990], to: [1560, 840]` on `yard_ground_day`); "the dead pressed against it going down with it" = a crowd with
the same `crush` right behind the fence (`behavior: "bang"`, `face` toward the tank).

**Roof MG (checked 2026-11-03)**: commander `ride … seat: "hatch"`, `pose: "gunner"` + step `grip: { obj: "<tank id>", hand: "both" }` and
`{ type: "gunfire", vehicle: "<tank id>", bursts: [[t, 5], …], tracer: [x, y] }` — flash, tracers, brass, belt feed, recoil, both hands on
the spade grips as `gun` / `yaw` move (`gd_07_mg`). Kills = a crowd `kill` wave from the gun.

**The loader's round (inside, plate `tank_turret`)** — rig prop `tank_shell` `{ type: "tank_shell", breech?: [x, y] (figure units from the
loader's feet, facing right: the chamber mouth; draws a steel breech ring there and hides the round past it), ram?: t (s: it slides on
into the chamber over the 0.25 s before t, then it is gone; the breech stays), color?, tip? }` — a long brass case + an olive HE projectile
with a yellow band (no text). It lies along the line between the two hands (base just behind hand 1). Poses: `shell_lift` (from a low
rack) → `shell_hold` (cradled at the chest) → `shell_push` (arms out, into the breech) → `shell_ram` (the rear fist rams it). On
`tank_turret` (s ≈ 8, feet below the frame): `{ who: "rhys", x: 430, y: 1180, s: 8, offWalk: true, face: 1, pose: "shell_lift", prop:
{ type: "tank_shell", breech: [64, -63], ram: 2.5 }, do: [{ t: 0.8, pose: "shell_hold", blend: 0.45 }, { t: 1.7, pose: "shell_push",
blend: 0.45 }, { t: 2.5, pose: "shell_ram", blend: 0.12 }] }` (`gd_08_loader`). The plate has no painted breech: the prop draws it.

**Ammo belt up through the hatch (Rhys → the commander)**: side view, Rhys in the loader's hatch (`ride: "<tank id>", seat: "hatch2"`) with
`prop: { type: "belt_box", full: true }` and a lifting pose (`{ legs: …, arms: "raise_hand" }` or `reach_forward`), the commander in
`hatch` turns (`face`) and takes it: at t the box moves from Rhys's step (`prop: null`) to the commander's step (`prop: { type:
"belt_box", full: true }`, a `reach_forward` pose a beat before). Interior version: on `tank_turret` hold it up toward `hatch_anchor`.

**Recommended SFX** (library ids; new ones are generated by `audio-lib.mjs fill` from the cue's `desc`): main gun — new
`tank-main-gun-fire` ("120 mm tank cannon firing: a huge deep boom with a sharp crack and a pressure thump, short rumble tail"), burst —
new `he-shell-impact` (or `mid-air-explosion`, `bridge-blast`, `quarry-blast-boom`) at t + flight, + `metal-boom` for a breech clank; run-
over — `tank-tracks` + `tank-engine-rev` under the shot, new `tank-crush-thump` ("dull heavy thump under steel tracks, a clank, no
bone sounds") at each contact; fence — `chain-link-fence-collapse` / `fence-crash`; roof MG — `hmg-burst`, `hmg-burst-short`; loader —
new `breech-slam` ("a 120 mm round shoved into the breech, the breech block slams shut: heavy steel clack").

Limits: side view and head-on only (no 3/4 view); head-on there is no turret yaw (the gun points at the camera); crush contact needs the
tank's `moves` (a tank parked over a crowd crushes at t 0); events are computed once at mount from each member's own path (a member
knocked by a burst is not re-checked against a later crush); one burst / crush event chain per member (the first kill ends it).

### Coax MG + turning (H2-E025 fix, 2026-11-03)

Owner review: "a real tank has a machine gun beside the main gun" and "the tank can never turn". Code: `channel/h2/stage.js` block
`// ==== H2-E025 COAX+TURN BEGIN` / `END` (+ hooks: `VEH.tank._k` export in the tank block, `H2_E025._g25` export in the GUN block,
the ride code passes `t` to `seatFor(o, sk, t)`, the roof MG ignores coax rounds). Opt-in only: a tank without `coax` / a coax
gunfire / `turn` draws exactly as before. Demo: `h2/_demo/coax_turn_demo.json` (`preview_demo.mjs --ep --file coax_turn_demo.json`):
`ct_01_coax_side` (= sh_s1_032), `ct_02_turn_front_side` (= sh_s2_025), `ct_03_turn_side_front_side` (both directions + coax head-on).
- **Coaxial MG** (fired by the gunner inside — no rider, no hand): `{ type: "gunfire", vehicle: "<tank id>", weapon: "coax", bursts:
  [[t, n]] | shots, target?: "<actor key>" | [x, y], targets?: [per shot: key | [x, y] | null = keep the last], pt? ("head"), kill?
  (true), hit?: { …extra hit fields, e.g. down: "drape" } | false, spurts?: false }`. A short dark barrel stub appears over the
  120 mm tube at the mantlet (side view; head-on: a port on the mantlet beside the muzzle ring; `coax: true` on the tank shows it
  without firing) and moves with `turret` / `elev`. Each round: small flash at the stub tip, smoke, tracers (every 2nd; all when
  aimed at a target) to the target's LIVE point, brass thrown out of the turret side that lands on the hull deck. An actor target
  takes a bullet `hit` when the round arrives (kill by default: one kill per target); `[x, y]` rounds kick up ground spurts by
  themselves (a burst walking onto the target: `targets: [[x1, y1], [x2, y2], "zf"]`). Aim the turret/gun yourself so the bore
  points at the target (`turret` yaw + `elev`, + = down; sh_s1_032: yaw 16, elev 8.5 for a target 750 px right and 90 px lower).
  SFX `mg-burst` at the burst. Rate 0.075 s (`FIRE.coax`).
- **Kill fall `down: "drape"`** (any `hit` / strike): the body folds forward and ends bent double over something waist-high
  (sandbags, a rail, a car bonnet), arms hanging, still, eyes closed. Stand the victim right in front of the thing it folds over.
- **Turning** — tank key `turn: [[t, "side"|"front"], …]`: between two keys with different views the hull swings round (give it
  0.6–1.2 s; smooth ease): ONE drawing at a time (r6, owner 2026-11-03: no double tank) — the outgoing view squashes to a narrow
  width (side × 0.4 ≈ 172 units, sheared into depth `turnShear` 0.1), the views SWAP in one frame at `turnSwap` (52°) where both
  are that width, under a dust burst over the tracks + lower hull (in front of both), and the incoming view expands (front × 0.84 → 1); tracks and wheels run for the pivot, a slight rock (`turnRock`, 1) and a settle after. Both directions; `face` =
  the side the nose points to in side view. Keep `view` off (`turn` decides). `moves` still move it (come at the camera in front
  view, then swing). Riders blend from their side seat to their front seat with the drawing; deck / glacis riders hide once it
  faces you (behind the turret). Not supported on a turning tank: the main gun, mud / sink, a turn while firing the coax side-on.
- **Crush during a turn**: a crowd `crush: { vehicle }` on a turning tank uses the tank's turning footprint (a rotated hull on the
  ground, depth `turnDepth` 0.29 px per unit): a member the hull sweeps over folds and lies under it (`deep`: units inside the
  hull end before it folds, 60); as it folds it is dragged wholly inside the hull's current footprint and cut away under it (r6: never
  a head or feet out past the track ends); one only grazed by the edge (`shove`, 40) is
  knocked down and gets up. Put the members on the side-view ground band (y ≈ tank y − 15…−40 px at s 2) where the swinging
  ends will reach them; the hull bumps over each. sh_s2_025: crushes at 3.15 / 3.27 s (SFX `tank-crush-thump` there).

## Engine pass (H2-E025 rail + set pieces)

Code: one block in `channel/h2/stage.js` between `// ==== H2-E025 RAIL BEGIN` / `END` (+ one clause in `rope`: object ends).
Test shots `episodes/H2-E025_tank-commander_zombie/h2/_demo/rail_demo.json` (13 shots on E011 / E024 / E021 / E006 plates with the
E011 cast as stand-ins; run from a scratch copy holding those plates: `node pipeline/h2/preview.mjs <copy> --file <demo> --tag rail`).
`validate.mjs` knows the new train fields and seats. No text, numbers or logos on any vehicle.

**New train kinds** (through the `TRAIN[kind].e16` hooks, so `moves`, `run`, `dim`/`head`, `tail`, `rails`, riders and the depth sort
work as for every train). **Side view only** (`view: "front"` / `track` are not drawn for these kinds). `x` = the front buffer, `face`
1 = front to the right; car numbers are 1-based over the WHOLE consist (the loco is car 1), −1 = last, `"all"`. Lengths (rig units,
person = 100): loco 1000 (≈ 18 m), carriage 1150, container / van wagon 760, 26 between cars; body ≈ 205–230 tall over the rail.
- `kind: "evac"` — the evacuation train: a navy diesel loco (cabs both ends, yellow nose panels, grilles, roof fans, exhaust while
  `run`) + `cars` carriages (default 6; light grey, navy window band, mustard bi-parting doors, gangways, bogies whose wheels turn).
  - `cabWin: [[t, 0..1]]` — the front cab's side window pane slides back into the wall (1 = fully open: a hand / head comes through).
  - `cabDoor: [[t, 0..1]] | n` — the front cab door (hinged at its rear edge) swings open. The dead clawing at it = a zombie crowd
    in front of the loco (`face: [x, y]` at the door, `behavior: "bang"`); door stage x ≈ `x + f·s·(−150…−212)`.
  - `deadCars` (default the last four: `[-4, -3, -2, -1]`) — those carriages are packed: two rows of grey heads in every window
    (`packed: false` drops them), the dead standing in each doorway, and `faces` (0–2 per door, default 2; array = per car) grey
    faces PRESSED to the door glass (flattened cheek, blank eyes, open mouth, palms on the glass).
  - `bulge: [[t, 0..1]] | n` — the dead cars' doors strain: the two leaves bow apart in the middle (a lens of dark gap), grey
    fingers through the gap past ~0.45, the leaves rattle. `burst: t` — every door of `burstCars` (default `deadCars`) bursts at
    once (≤ 0.08 s apart): the leaves pop out of their runners, tumble and land flat on the ballast in front, a puff of dust, the
    doorway full of the dead — the crowd / actors pour out from there (start them at the doorways, `x + f·s·door_x`).
  - `doors: [{ car, door?: 0|1, open: [[t, 0..1]] }]` — doors slid open (Day 0: "its front doors hang open").
  - per-car motion: `tilt: [{ car, keys: [[t, deg]], pivot?: "front"|"rear"|"mid"|[lx, ly] }]` (twist), `jerk: [{ car (−1),
    at, amp? (6) }]` (the coupling snatch: a decaying lurch + twist), `poses: [{ car, keys: [[t, { dx, dy, rot }]], pivot?, set? }]`
    (added to the car's base pose; rig units).
  - Seats (`ride: <id>`, `seat`): `cab` (behind the front cab side window), `window` (at that window, drawn IN FRONT — give the actor
    `sink: 0.56` so only head and arms show over the sill; then haul her out with `go` / a `ride` change), `cab_door` (in the cab
    doorway, in front), `door` / `door:N` (an open coach door).
  - Points (rope / cable ends): `coupling` (the loose three-link coupling hanging at the tail: "the cable's eye over the coupling"),
    `nose`, `cab`, `cab_door`, `door:N`, `roof`. Day 30: `{ "type": "train", "id": "ev", "kind": "evac", "x": 9817, "y": 905, "s":
    1.2, "bulge": 1, "burst": 6.2, "jerk": [{ "car": -1, "at": 5.8 }], "moves": [{ "at": 3, "dur": 3, "to": [9617, 905], "ease": "in" }] }`
    + `{ "type": "tow_cable", "from": { "vehicle": "tank" }, "to": { "obj": "ev", "pt": "coupling" }, "taut": [[2, 0], [3, 1]] }`.
- `kind: "containers"` — a freight of 40 ft containers on fish-belly flat wagons (`cars` 8, `loco: true` adds the loco in front),
  seeded colours (`colors: { k: "#…" }` by 0-based car). Each container has a **side door pair** in the middle of its long side
  (side view: the doors face the camera so a figure can stand in them; real end doors would face the next wagon).
  `open: [{ car, keys: [[t, 0..1]] }]` — the leaves swing out toward the camera (0 shut … 1 ≈ 150°, folded back, inner face
  showing, locking rods on the outside). `cargo: "tins" | "boxes" | "empty"` or per car `{ "3": "tins", "*": "boxes" }` — tins =
  pallets of tins stacked to the roof (rows of tins with coloured label bands under shrink-wrap, no text). Seat `door:N` = standing in
  container N's doorway on its floor (drawn in front; a zombie behind the pallets = an actor riding `door:N` too, or entering).
- `kind: "wreck"` — the derailed freight in the tunnel: an orange-red freight loco + `cars` (3) brown planked vans (`wagon:
  "container"` for containers), already posed off the rails (loco nose down, vans twisted ±5–10° and spread; `wrecked: false` =
  straight). `cabDoor: 0.5` (half open), `cabWin: 1` (the window she climbs out of: seat `window` + `sink`), `alarm: [[t0, t1]]` (the
  battery alarm: red beacon on the cab roof flashing ~2.2 Hz, `alarmRate`, with a red halo over the tunnel walls, `alarmR`; the
  scream is `sfx`), `coupled: [[t, 1|0]]` (the coupling between loco and van 1: at 0 it hangs from the van's hook — "she lifts it
  free"), `poses` to SLIDE the vans aside when the tank pushes (`{ "car": 2, "keys": [[2.0, {}], [3.6, { "dx": -150, "dy": 24, "rot":
  10 }]] }`, eased). Point `alarm`. Use a `tint` on the dark tunnel plates; the halo still reads.

**Points on objects** — `rope` and the tank's `tow_cable` ends take `{ obj: "<id>", pt: "<name>" | [dx, dy] }` (resolved every
frame, so the end follows a moving / swinging / tilting object). Names: trains above; `swing_bridge` nose / tail / pivot / bolt /
`deck:0.6`; `bridge_span` a / b / mid; `bridge_cabin` door / window / crank; `firing_box` handle; `hand_chain` top / grip;
vehicles: `VEH[kind].points[name]` if the kind defines it, else `[dx, dy]` rig units from its origin (face-aware). In code:
`H2Stage.OBJ.__point(S, id, name, t)`.

**`bridge_span`** — the span that is blown (Day 0). Drawn over the painted bridge plate (paint the piers / approaches; this is the
breaking span). `{ type: "bridge_span", id, from: [x, y], to: [x, y] (deck top at the two piers), depth? (girder px, 5 % of the
length), water: y (the river surface under it), blast?: t, charges? (6), brk? (0.5: where it snaps), lift? (px the middle rises, 9 %),
fold? (1.5 s), drop? (64°: how steep the halves end), state?: "stumps", parapet?, color?, piers?: true (only for plates without
piers), seed? }`. Before `blast` the span is drawn WHOLE (no break line; 2026-11-03), so it can stand in any earlier shot with a later
`blast` or none. At `blast`: white charge flashes with spark lines along the underside, a crack at the break, the middle LIFTS
(0.42 s), then the two halves hinge on their piers and FOLD down into the river (fast start, slowing in the water, a small wobble),
debris on arcs, two big crowned splashes where each end goes in (+ two smaller as the deck follows), dust drifting downstream for
~6 s; everything below `water` is cut away, the halves settle and sink a little = the two broken stumps. `state: "stumps"` = that end
state, static (match a stumps twin plate, or draw it over the bridge plate for the later shots). Add `explosion` objects on the
charges for the big fireball. **Riders**: a crowd with `on: "<span id>"` stands on the deck and moves with its half (lifted, tipped);
past ~20° each member tumbles off and falls, and vanishes under the water line — give the crowd the deck's ground (`ground: "<id>"`
from plates_meta grounds) and feet on the deck line; `behavior: "move"` keeps them running at you until the blast. An actor:
`ride: "<span id>", seat: <stage x>` stands there and rotates with the deck. Example `demo_07_bridge` (22 dead on the span).
H2-E032 (agent C): `land: y` (the halves come down onto a surface — train roofs — instead of a river; the dead land and lie) and
`truss: true` (a steel footbridge's lattice sides) — set-pieces.md "H2-E032".

**`explosion`** `{ type: "explosion", x, y, at, size? (fireball radius px, 160), debris? (12), ring? (true), smoke? (s, 6), seed? }` —
flash, layered fireball lobes (white → yellow → orange → dark rim), ground shock ring, dark debris on arcs, spark lines, a soft smoke
column that lingers. Drawn in front. Cartoon, no gore. Pair with `fx.shake` (a big world event: shake is allowed) and `sfx`.

**`swing_bridge`** — the dock swing bridge (Day 47). `{ type: "swing_bridge", id, pivot: [x, y] (deck level over the pivot drum),
open: [dx, dy] (the nose from the pivot when OPEN, lying along the quay), shut: [dx, dy] (the nose when SHUT, across the entrance),
tail? (0.28: counterweight end behind the pivot), width? (0.17 of the length), h? (truss height at the pivot, px; default 4.5 m from
the plate scale), swing: [[t, 0..1]] (linear between keys), steps? (n "a metre at a time" groans per full swing: each step moves in the
last 45 % of its slot, holds otherwise; 8–12), clang?: t (default = the first key that reaches 1: a bounce + dust at the nose),
bolt: [[t, 0..1]] (the locking bolt at the tail end shoots into the quay socket: sparks), color?, layer?: "actors" + z }`.
Measure `open` and `shut` on the plate as the nose positions on the ground (they are treated as two perpendicular ground directions of
the same length): the nose runs on the ellipse through both, so the camelback truss foreshortens as it turns (end-on when open along a
receding quay, broadside when shut). Far truss, deck, near truss, pivot drum, counterweight, the seat shoe the nose lands on. The tank's
`tow_cable` `to: { obj: "<span id>", pt: "nose" }` follows the nose. Example `demo_09_swing`.

**`bridge_cabin`** — the control cabin at the pivot. `{ type: "bridge_cabin", id, x, y (foot of the front wall's middle), s?, face?,
door: [[t, 0..1]] (swings out; 1 = hanging open past 90°), light?: [[t0, t1]], crank?: true (red handwheel on a pedestal beside it),
crankTurn?: [[t0, t1]], color?, roof?, z? }` — sorted with the actors. Seats `inside` (on the raised floor behind the window glass:
head and chest show — Garvey working the brake, the dead at his door = a crowd at its `door` point) and `door` (in the doorway, in front).
Day 47 end: `door: 1`, no rider (absence), `bolt` stays 1.

**`morse_lamp`** — real Morse. `{ type: "morse_lamp", x, y (far lamp) | follow: { actor, hand?, dx?, dy? } (the lens of a held
`signal_lamp`; dx/dy figure units from the hand, default [7, 9]), text, wpm? (8), t0? (the message start in shot time; negative = it
began in the previous shot), repeat?: gap s, color?, r? (core px), halo? (px), flare?, beam? (near: a cone the way the actor faces),
beamLen? }`. PARIS timing (dot 1.2 / wpm s, dash 3, gaps 1 / 3 / 7), fast shutter attack / decay; dark between marks. The narrator
reads the words — draw no subtitles. Hold the held prop at `light: "off"` so only this lamp flashes. Lengths at 8 wpm (12 wpm):
TWO TWO ALIVE 16.6 s (11.1) · SEVEN NO FUEL STAY 21.4 (14.3) · WE ARE COMING 16.0 (10.7) · NO STAY 9.1 (6.1) · TWO ONE COMING
19.0 (12.7) · DONT COME 12.1 (8.1) · COMING 9.2 (6.1) · TWO ONE 8.8 (5.9) — a long message spans several shots: give each shot the
same message with `t0` = message start − shot start, or raise `wpm`. `H2Stage.OBJ.morse_lamp.duration(text, wpm)` / `.marks(…)`.

**`log_screen`** — the signal tower's train log. `{ type: "log_screen", quad: [tl, tr, bl] (as `screen`; E011 signal_box plates have
`screens` in plates_meta), title?, rows: ["15:30 …" | { time, text, red?: true, color? }], at?, step? (s per row, 0.4; 0 = all at
once), select? (highlighted row; default the red one), diagram?: true (a track-diagram strip on top), cursor?, die?: t (the picture
collapses to a bright line, a dot, black — "every screen dies at once": give every screen the same `die`), flicker?, bg?, color? }`.
The font fits the longest row: keep the quad ≥ ~550 px wide ON SCREEN (cam zoom ≈ 2 on a 480 px console screen) so the rows read.
Day 13 rows: `15:30 LINE CLOSED TO BRENNOCK` · red `16:02 VARNE · SIGNAL PASSED AT DANGER` · `16:20 FREIGHT · TUNNEL`. The
painted screens on the plate die with a lights-off twin (`plate_fade`, dur 0.05) on the same beat; the yard's lamps going out =
`plate_fade` to the dark twin (fast `dur` for the grid failing, `beats` / `dir` for "street by street").

**Yard pieces**
- `hand_chain { x, top (pulley y), bottom (loop bottom y), s?, haul: [[t0, t1, dir?]], speed? }` — the shed door's hand chain: pulley
  wheel + a looped chain whose links run while hauled. Pair it with the plate door `rolldoor { door: <measured>, open: [[t, 1], [t2, 0]] }`
  over the same seconds (a tall shed door is just a tall measured `doors` quad — `kind: "roll"`) and the hauling actors' hands at
  the chain (`pose: "pull"`, IK `hands`). Point `grip`.
- `door_jack { foot: [x, y], to: [x, y] (the handle / latch), s?, shake?: [[t, dur, amp]], color? }` — a red screw jack wedged from
  the floor under the handle ("at the latch, not in the middle"), sorted at its foot; `shake` with the door's jumps.
- `fuel_hose { from: [x, y] (pump outlet), to: [x, y] | { actor, hand } | { obj, pt }, reach?: [[t, 0..1]] (carried out from the
  pump), flow?: [[t0, t1]] (pulses run, the dial spins), pump?: { x, y, s? } (a pump cabinet with a dial), sag?, w?, front? }` — thick
  black hose with a fuel nozzle at the free end (drawn in front so it can reach the tank's filler on the deck).
- `firing_box { x, y, s?, face?, cable?: [[x, y], …], sandbags? (true), armed?: [[t0, t1]] (red lamp blinking), fire?: t (the T
  plunger is driven straight DOWN into its collar over the 0.14 s before t — home AT t: spark at the terminals, the box jolts, lamp
  green), plunger?: [[t, 0..1]] | n (key the push yourself, e.g. a slow lean then the slam; overrides the automatic push) }` — the small
  green firing box in a nest of sandbags with its cable away over the bags (Day 0 "the firing box in the sandbags"). The hand-held box
  is a rig prop (cast agent). Point `handle` (the T bar; it follows the T down).
  Close shot: `s` 5–7 (`sandbags: false` on a close plate).

Not done in this pass: perspective (`track`) / head-on views of the three new kinds; a tank wagon type; a painted-plate stumps twin
(the plate agent paints it; `state: "stumps"` matches it).

**Held cards and phone photos (H2-E025 p05 fix, 2026-11-03 — owner: "no floating code rectangles")** — code in `stage.js`
(block `H2-E025 P05 CARD` + `phone_ui`):
- **OBJ `licence_card`** `{ x, y (card centre), w? (380), rot? (-6), at, rise? (0.4), who? ("isla": the cast figure's head and
  shoulders in the photo box, front view), band? / stripe? (company colours), flip?: [[t, 0..1]] (0 = back toward us, 1 = face:
  "turned toward camera"), hold?: "right"|"left"|false (stick hand + thumb, arm off the bottom of the frame), front: true }` — a
  rounded ID card with a colour band, a ring-and-rails company mark, the photo, grey lines for the printed fields, a chip; the back
  has a magnetic stripe. No readable text. Example: sh_s5_022.
- **`phone_ui { app: "photos", date, log: { title, rows: ["15:30 …" | { time, text, red }] }, zoom?: [[t, k]] }`** — the phone's
  photo viewer showing a photo of a monitor (rows wrapped to fit, the red row highlighted; `zoom` pinches in on it), thumbnails
  and a toolbar. Any `phone_ui` (chat or app) takes **`hold: "right"|"left"`** = a stick hand holding it up to the camera.
  Example: sh_s5_023.
