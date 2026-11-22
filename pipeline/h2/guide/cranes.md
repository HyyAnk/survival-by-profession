# H2 guide module — cranes

Crane kit (engine pass H2-E028, crane operator × zombie, 2026-11-05): `crane_hook` (hook block on wire ropes with real swing and
loads: beam + fir tree, skip, road plate, girder, cage, bag, bottles), `jib` (code lattice jib: luffing, slew, catwalk, tip light,
bend, tear, cab drop), `crane_tie` (a wire between two jibs), `mobile_crane` (white truck crane), `hookcam` (the cab monitor),
`plate_patch` (hide a painted crane), jib `lean` + `cab`, camera `cam.roll`, hand prop `steel_shackle`, vehicle `tip` (a bus pushed onto its side); recipes for every E028 crane beat.

Code: ONE block in `channel/h2/stage.js` between `// ==== H2-E028 CRANE KIT BEGIN` / `END` (all additive; the vehicle roll-over key acts
only on a vehicle that names it). Test shots: `episodes/H2-E028_crane-operator_zombie/h2/_demo/crane_demo.json` (12 shots on the real
E028 plates) → `node pipeline/h2/preview.mjs episodes/H2-E028_crane-operator_zombie --file h2/_demo/crane_demo.json --tag x --shots
c06_tie_tear[,…] [--at 0.2,0.6]`. Every piece is a pure function of t (the swing is integrated from t 0 on a fixed grid: scrubbing
gives the identical frame).

**Scale.** `s` = px per rig unit (a person = 100 units, 1 m = 57 units) at the depth of the thing — set it by hand for anything in
the air: `s` = the figure height in px at that depth ÷ 100 (the plate's ground line under it), or `ppm` = px per metre. Wide plates
(quay_gap_*: figures ≈ 30 px) → `s` 0.3–0.45 (0.45 reads better than true size); lantern_edge_day ≈ 1.15; hole_edge_day ≈ 1.6–1.8;
rig_day ≈ 3–3.5; plaza_night at the circle ≈ 2.6; footbridge_dawn at the gap ≈ 0.33.

## `crane_hook` — hook block, wire ropes, swing, loads

```json
{ "type": "crane_hook", "id": "hk", "top": [[0, [760, 168]], [5.5, [1300, 168]]], "len": [[0, 260], [5.5, 380]], "s": 0.45,
  "load": { "kind": "skip" }, "breeze": 1.5 }
```
- `top`: the trolley / boom-head point the ropes hang from — `[x, y]`, keyed `[[t, [x, y]], …]` (slew / trolley travel; keys ease
  in and out, so the load lags and swings when it starts and stops), or a point on another object `{ obj: "<jib id>", pt: "trolley" }`
  / `{ obj: "<mobile_crane id>", pt: "head" }` (follows it). `trolley: true` draws a small trolley at the top (plates paint their own).
- `len`: px from the top to the block (keyed = hoist up / down) or `lenM` metres (keyed). `falls` 2 (default) / 4 ropes, `gap`, `w`.
- Swing (pendulum about the top, driven by the top's sideways acceleration, damped): `swing: { k? (0.5 = how hard the top's
  moves kick it; 1 = full physics), damp? (0.08), from? (deg at t 0), natural? (s, the period; default from the rope length, 2.2–9 s),
  amp? + period? + decay? + at? + phase? }` — `amp` adds a forced sway (deg) on top (a load already swinging at the cut: `amp: 6`).
  `breeze: deg` = a slow small sway; `wind: [[t0, t1, deg], …]` = gusts that push it over and let it swing back.
- `blockColor` (orange, with black cap and chevrons), `z` (draw depth; default the load's bottom y — sorted with the actors), `layer:
  "back"` (behind every actor) / `front: true`.
- Bare hook on a surface: `scrape: [[t0, t1]]` (sparks at the hook's bottom), `bang: [t…]` / `{ times, side, kick }` (jolts + sparks).
- Points (rope ends, `ptAt`, other objects' `{ obj, pt }`): `top`, `block`, `hook`, `load`, the load's points (below), seats.

**Loads** `load: { kind, … }` (or `load: "beam"`); every load hangs a little more level than the rope (`level` 0.6; 0 = rigid with
the rope, 1 = always level). `drop: { at, by? (px, 600), g? (1800), spin? (deg), stay?: true (lands and stays; else gone at `by`),
recoil? (m) }` lets the load go (chains go with it, the hook kicks up).
- `beam` — grey steel I-beam (`m` 4.2 long) on two yellow slings, a fir tree tied upright on top (`tree: false` = none) that shakes with
  the swing (`shake` ×). `yaw` (deg, keyed) / `spin` (deg/s): the beam turns on the hook (foreshortens). Points `end_l`, `end_r`, `tree`.
- `skip` — steel tipping skip (2.2 m, `color`) on four chains. `tilt` (deg, keyed), `bang: { times: [t…], side: ±1 (the corner that
  strikes), kick? (deg, 7) }` = a jolt away + a shower of sparks at that bottom corner; `scrape: [[t0, t1]]` + `side` = continuous sparks
  (steel dragged on concrete). Riders: actor `ride: "<id>"`, `seat`: `in` / `in2` / `mid` (standing inside, chest up over the
  rim, behind the front wall; tilt + swing with it) or `hang` / `hang_l` (outside on a chain, pose `hang_rope`, in front). Points `rim`,
  `corner_l`, `corner_r`.
- `plate` — a 1-tonne steel road plate (`w` 3 m × `d` 1.5 m) hanging flat on four chains. **Dragged:** `drag: true | [[t0, t1]]` +
  `pos: [[t, [x, y]], …]` (its centre on the ground, keyed) — it lies on the ground (size from the plate's ground at `pos`; `sg` to
  override; `persp` 0.4 = how much of the top shows), the chain runs from its lug (the edge toward the top) to the hook and the ropes
  go up at the angle; while it moves: sparks off both ends + grey scrape streaks along the road with a hot orange tail (`scrape:
  false` = none). Before `t0` it hangs (lift it, set it down, drag); after `t1` the hook swings back to vertical. `drop` at the drag
  end = it falls (into the Hole). Points `lug`, `plate`.
- `girder` — the footbridge closing piece: white deck box with handrails, `m` (20) long, on two slings; `yaw` / `spin` foreshortens
  it as it slews. Points `end_l`, `end_r`, `deck`.
- `cage` — yellow people cage (2.2 m) on four chains, mesh back, rails + toe board in front. Seats `in`, `in2`, `in3` / `mid`.
- `bag` (blue sack on a short rope, `color`) · `bottles` (six water bottles in a net).

## `jib` — lattice crane jib in side elevation

```json
{ "type": "jib", "id": "yj", "root": [645, 140], "len": 725, "angle": 0, "depth": 22, "color": "#e3b21e", "tip_light": true,
  "trolley": 0.97, "tear": { "at": 3.2, "dur": 1.5, "land": [1530, 610] } }
```
- `root` (the pivot at the mast top, `[x, y]` or keyed), `len` (px), `face` (1 = points right), `angle` (deg above horizontal,
  keyed = luffing up / down; Marco's red jib ≈ 45–60), `slew` (deg, keyed: 0 side-on … 90 pointing at the camera — the visible length
  shrinks with cos), `depth` (px, the lattice height; default 6 % of len), `color` `#e3b21e` yellow / `#c8321e` red / `#f2f2ee` white,
  `lw`.
- Parts: `catwalk` (default on), `rail: true` (handrail posts), `tip_light: true` (red, blinks `blink` Hz; `blink: 0` = steady),
  `trolley: u | [[t, u]]` (0 root … 1 tip, under the bottom chord; point `trolley` = where the hook hangs), `mast: { h, w?, dx? }`
  (lattice stub below the root), `counter: { len, weight?: false }` (counter-jib + concrete weight), `apex: px` (A-frame above the
  root + pendant lines to the jib and the counter-jib).
- Events: `bend: { at?, dur? (0.6), k (deg the outer part folds down), near (u, 0.72) }` (no `at` = already bent; the tip quivers
  after), `tear: { at, dur? (1.5), to? (final deg) | land: [x, y] (the tip comes to rest on that height — or on the point if it is in
  reach), drop? (px the broken end slides down), slide?, bounce? (deg, 3), sparks?, dust? }` = snaps at the root (a stub stays on the
  mast, torn edges), swings down about the break with gravity, bounces once, sparks + a dust burst where the tip lands;
  `drop: { at, by (px), dur? (0.22) }` = the whole crane drops (the cab drop seen from outside); `shake: [[t0, t1, px]]` = shudder.
- `s` (rider scale) + actor `ride: "<jib id>", seat: "u:0.35"` = standing on the catwalk at u, tilted with the slope (the Day 27 jib
  walk; give the actor a `walk` cycle and key the seat with separate shots or `rideOn`). Points `root`, `end` (the tip), `pivot` (the break),
  `trolley`, `u:0.4` (top chord), `under:0.4` (bottom chord), `apex`, `counter`.
- `cab: { w?, h?, dx?, dy?, color?, glass? }` — the operator's cab box on the mast top under the root (default the jib colour, a
  pale window on the jib side).
- **Lean (the whole crane tips over)** `lean: deg | [[t, deg], …]` (+ = out toward the jib side) rotates mast + cab + counter-jib +
  jib (and its points / riders) together about the mast foot (`leanAt: [x, y]` to override). A shudder when it starts to move
  (`leanShake`, 0.7°), a settle wobble at the last key, `creak: [t…]` = small shudders later while it hangs (`creakAmp` 0.5°). Pair
  with `bend` (the jib folded at the tip). E028 Day 35 on `back_street_day` (the painted red crane hidden with three `plate_patch`
  strips from the sky on the left): `{ type: "jib", id: "rj", root: [1137, 125], len: 386, angle: -4, depth: 17, color: "#a8544c",
  bend: { k: 44, near: 0.61 }, catwalk: false, mast: { h: 110, w: 36 }, counter: { len: 140 }, apex: 80, cab: { w: 46, h: 42, dy: -6 },
  lean: 15 }` (patches: see p06 sh_s6_057).
- **Inside a tilting cab:** camera `cam.roll: deg | [[t, deg], …]` (stage, every plate) turns the whole picture about the frame centre
  and zooms in just enough that no corner leaves the plate (≈ +10 % at 5° on a zoom-1.04 frame; keep the cam centred for less
  zoom). E028 sh_s6_052: `roll: [[0, 0], [0.9, 0], [1.7, 5.5], [2.4, 5], [6.3, 5.5]]` + `fx.shake` at the crack.
- Default layer back (behind actors); `layer: "actors"` sorts it.
- **Lattice ABOVE the catwalk (the jib_night_dark look)** — the code jib hangs its lattice below the root line; for a jib whose painted
  triangles stand on top of the walkway use `angle: 180, face: -1` (a mirrored half-turn = flipped vertically, still pointing right)
  with a positive `depth` (= the panel count stays len / depth; a negative depth gives only 3 panels). Then the root line is the
  catwalk / bottom chord and `u:` points sit on it; jib SEATS turn upside down — place the rider as a normal actor at
  `x = root.x + u · len · cos(slew)`, y = the catwalk, and key `go` steps at the slew keys (E028 sh_s4_024–026: `root: [168, 610], len:
  1800, depth: 222, lw: 9`, slew keyed 0 → 24 → 15 → 20 with the wind, `shake`, `cam.roll` ±2°; patches: the band y 360–606 from
  `[0, -300]` (sky) in three strips round the painted spire + y 600–678 from `[0, 78]` (the buildings: the seam hides under the code
  chord). Hanging under it (feet off the catwalk): `crane_tie` from `{ actor, hand: 0 }` to `{ obj, pt: "u:0.56" }` and the actor's `go`
  following that point's x. Tip light: `tip_light` is drawn at `depth` scale (huge at 222) — leave it off.
- **Over a painted jib:** hide the painting with `plate_patch` (below) from the start of the shot and draw the code jib in its place
  (match `root`, `len`, `angle`, `depth` to the painting). The "_fallen" twins were redrawn loosely — never fade across them; cut.

- **Turning far cranes (fix pass 2026-11-05)** `slewView: k` (0.2–0.35, how much the camera looks down) makes `slew` a 3/4 plan-view
  rotation: the jib swings round the mast on an ellipse (foreshortens, dips toward the camera, crosses to the other side past 90°) and
  the counter-jib + weight swing the opposite way; the lattice depth stays vertical. `turn: { rate (deg/s, ± = direction), stop? (s:
  eases to a halt), ease? (0.9), from? }` adds a steady slew (with a tiny settle at the stop). E028 sh_s1_009 (as built): plate `city_day_clear` = a
  locked twin of `city_day` with every painted crane removed (patching the jibs out of a busy city left ghosts), all eight cranes in
  code on the painted positions (`mast: { h }`, the nearest with `cab` + a hook carrying the `glass` load, the Lantern's red one with
  `angle: 16`), stops 0.9 … 5.0 s ("one by one, they stop turning"), and one-off `stage.fg` boxes for the cab frame (z 5000) so the
  cranes stay outside the glass. Not combined
  with `tear` / `bend` (side views only).

## `mast_bend` — a lattice mast with its caged ladder that bows (fix pass 2026-11-05)
`{ type: "mast_bend", id, x (centre), top, bottom, w (px), bow: px | [[t, px]] (+ = right), kink? (u of the bulge, 0.55), creak?: [t…]
(+ `creakAmp` px: a shudder), shake?: [[t0, t1, px]], color? (#b8892c), lw?, panels?, ladder?: false, cage?: false, climb?: [[t, u]],
seatDy?, s? }` — top and bottom fixed, the X-braced lattice, the centre ladder (rails + rungs) and the cage hoops follow the curve.
Rider: actor `ride: "<id>", seat: "climb"` (follows `climb`, u 0 top … 1 bottom, tilted with the bow) + `do: [{ t: 0, cycle: { name:
"climb_back", rate: 1.6 } }]`; points `u:0.4`. Hide the painted mast with `plate_patch` boxes first: sh_s5_027 uses a top strip `[826, 122, 1096, 214]` from `[-300, 0]`,
the left half `[818, 196, 1030, 1000]` from `[-250, 0]` (bright side) and the right half `[900, 196, 1150, 1000]` from `[260, 0]` with
`feather: 36` (dark side) — overlapping halves, the soft seam between the light and dark sky leaves no ghost column. E028 sh_s5_027 on `mast_storm`: `x 958, top 112, bottom 978, w 226, color #94712a, bow [[0,0],[0.7,0],[1.15,34],
[2.35,36],[2.75,64]], creak [0.75, 2.45]`.

## `rig_fall` — a torn rig section dropping (fix pass 2026-11-05)
`{ type: "rig_fall", from: [x, y], to: [x, y] (centres), rot0?, rot1? (deg, + = right end down), w? (520), h? (30), mesh? (120 px of
grey mesh screen on posts; 0 = none), scale?, at (tears loose), hang? (0.6 s: sags, creaks, sparks at the torn end), dur? (0.75 s fall),
sag?, bounce?, dust?, sparks?, color? }` — grey chequer deck + mesh panel with torn ends; lands with a bounce, sparks and a dust burst.
Use `front: true` over a crowd and `until` to drop it once it is out of frame. E028 sh_s5_031 on `slab_down_storm` (whose painted
fallen section is in the foreground): camera `keys` held close on the dead (z 2 at [1250, 380]) while the code section hangs and falls
through the frame (lands out of view, `until: 1.75`), then pulls back to z 1 onto the painted section — no fade between twins.

## Load `glass` (fix pass 2026-11-05)
`load: { kind: "glass", w? (m, 3), h? (m, 3.6), n? (4 sheets), gap? (units, 9), yaw? (keyed), spin? (deg/s), color? (#9fdcd6),
sling? }` — a stack of pale blue-green translucent panels with mullions, white glints (flare when a face turns to the camera) and two
clamp bands, on a spreader bar + two slings; `spin` turns the stack (faces narrow, the sheets fan out in depth). E028 sh_s1_010 on
`crane_glass_day`: `plate_patch` boxes over the painted panels (`[1150, 372, 1402, 826]` from `[-240, 0]`) and ropes, then `crane_hook
{ top: [1274, 152], len: 160, s: 1.2, load: { kind: "glass", w: 3.2, h: 4.2, gap: 16, spin: 42 }, swing: { amp: 3.5 } }`.

## `plate_patch` `rock` (fix pass 2026-11-05)
`rock: [[t0, t1, px], …]` (+ `rockHz` 1.6, `pivot` [x, y], default the region's bottom middle) lifts and tilts the patched piece in
time — a painted object heaved in place (`from: [0, 0]`, `layer: "actors"` + `z` so the dead behind stay behind it).

## `crane_tie` — one wire between two points (the Day 30 wrap)
`{ type: "crane_tie", from: { obj: "yj", pt: "trolley" }, to: { obj: "rj", pt: "u:0.95" }, taut: [[0, 0.2], [1.6, 1]], sag?, wrap?:
true | n (coils round the `to` end), twang?: [t…] (it hums), snap?: t (parts in the middle: both halves whip and fall to hang),
w? (px, 3), color? }` — ends are any point (`[x, y]`, keyed, `{ obj, pt }`, `{ actor, hand }`).

## `mobile_crane` — white truck crane
`{ type: "mobile_crane", id: "mc", x, y (wheels on the ground, middle of the truck), s? | scale?, face? (1 = cab + boom to the right),
outriggers: 0..1 | keys (0–0.5 beams out, 0.5–1 jacks down, the truck lifts a hair), boom: deg | keys (0 = stowed over the cab),
ext: 0..1 | keys (telescopes to `max` m, 40), beacon?: true | [[t0, t1]], glass? (0.42), z? }` — carrier ≈ 11 m with cab, 4 axles,
outriggers, slew house + counterweight, operator cab (rider seat `op`, `driver` = the truck cab, pose `sit_chair`; seen through the
glass), 4-section boom + luffing cylinder. Points `head` (the boom head: give the hook `top: { obj: "mc", pt: "head" }`), `pivot`,
`cab_door`, `truck_door`, `[dx, dy]` (rig units). **The plates paint a folded crane** (mobilecrane_day face −1 at ≈ x 985, y 800,
s 1.62; footbridge_dawn ≈ x 330, y 540, s 0.46): the code crane covers its body, but a raised boom uncovers the painted stowed boom —
`plate_patch` it (region round the painted boom) or keep those shots before the raise.

## `hookcam` — the hook camera on the cab monitor
`{ type: "hookcam", quad: [tl, tr, bl] (the monitor face, as `screen`), insidePlate: "hookcam_rig_day" | "hookcam_street_day" (the
picture: another plate, copied by build/preview), view?: [x, y, zoom] | keyed (the part of that plate shown), sway? (px), hook?:
false, hookScale?, load?: { w, h, color } (a beam seen from above under the block), cross?: false, readouts: [{ label: "LOAD",
value: "1.9 t" | [[t, "2.0 t"], …], alarm? }, { label: "WIND", value: "38 km/h" }], alarm?: [[t0, t1]] (the LOAD row + frame flash
red: the load alarm), flicker?, at, until }` — green crosshair + corner marks, scanlines. The monitor is small in cab plates: frame
the shot close (cam z 2.5–3) or cut to the hookcam plate full frame. Figures on the monitor picture are not drawn (cut to the
full-frame plate for the dead in the hook-cam view).

## `plate_patch` — hide a painted thing with the plate's own texture
`{ type: "plate_patch", region: [[x, y], …] | box: [x0, y0, x1, y1], from: [dx, dy] (where the cover texture comes from, relative:
[0, -75] = the sky just above), feather? (px), insidePlate?, at?, fade? }` — the plate itself shifted by `from`, cut to the region.
Put it FIRST in `objects` (back layer, under the code jib). Sky / cloud / fog backgrounds hide best; check the seam and move `from`.

## Vehicle `tip` — a side-view vehicle rolls onto its side
`tip: { at, dur? (1.1), dir: "away" (default: rolls away from the camera; ends with the underside, chassis and tyres facing us) |
"toward" (rolls toward the camera; ends with the roof facing us, the far side's windows on top, tyres sticking up), under?: true
(with "toward": a dark chassis strip, axles and whole wheels up in the air over the top edge — fix pass 2026-11-05), view? (deg the
camera looks down, 28), depth? (rig units, the vehicle's width), push?: [[t0, t1]] (rocks to and fro before `at`: the dead heaving),
dust? }` on any `type: "vehicle"` side view (`bus` = a city bus with `scale` 1.4–1.6, `band`; `school_bus`, vans, cars). "away"
reads strongest; use "toward" when the camera is on the side it falls to. Pair with a `fx.shake` ≤ 6 at `at + dur` (a world event).

## Hand prop `steel_shackle` (Marco's shackle)
A galvanised D-shackle (grey `#8a9096`, ≈ 0.15–0.2 m): the screw pin across the fist, the bow out past the knuckles (tip ≈ 13 units).
Actor `prop: { type: "steel_shackle", hand: 1 }`; a strike with it = `strike: { pose: "bar_swing", wind: "bar_swing_wind", pt: "head",
smear: { hand: 1, tip: 13 } }` (a short hook into the jaw). Lying on a deck: `{ type: "prop", prop: "steel_shackle", scale ≈ 1.3 × the
figure scale, rot }`. Not the stage object `shackle` (the catwalk release shackle, set-pieces.md).

## The sling (H2-E028 v06: his weapon from Day 3) — hand prop `sling_shackle` + body `lifting_sling`
- Hand prop `sling_shackle { hand: 1, len? (19), hang?, color? (#e8742a) }`: the steel shackle on a short orange lifting sling, held by
  the webbing eye; the band runs from the fist along +x like a bar prop, the shackle at its end (striking tip ≈ 33). A blow =
  `strike: { pose: "bar_swing", wind: "bar_swing_wind", pt: "head", smear: { hand: 1, tip: 33 } }`. Carried loose:
  `prop: { type: "sling_shackle", hand: 1, hang: true, upright: true }` (band straight down from the fist, shackle at the bottom).
- Body `lifting_sling { color? }`: the same sling worn as a sash — far shoulder → near hip, the shackle hanging at the hip. It hides
  itself while the actor holds `sling_shackle` (no double sling). E028: on `you` and every `you@…` variant; `you@day0` = before Day 3.


## Already in the engine for this story
- **Work-lamp signals** on floor seventy / the Needle: `morse_lamp { x, y, text: "D", wpm: 5 }` = long, short, short ("stand clear,
  the hook is coming"); `text: "T"` = one long flash and dark; `repeat` for a nightly loop (tanks-rail.md). Lens look: `glow`.
- **Cab drop seen from inside the cab** (Day 30): `fx.shake` [[t, 0.5, 14]] + the camera `from` → `to` jumping the view UP by
  ≈ 40–60 px in 0.15 s (the world rises = the cab drops), a glass crack on the front glass (fights-combat.md), then the storm swing. From outside:
  `jib.drop` on the code jib.
- Rain / storm: `precip { kind: "rain", sheet: true }`, `lightning`; rig lights: `blink_lights`; the dead walking off an edge: crowd
  `pour_edge` (set-pieces.md, E027).

## Recipes (E028 beats; coordinates from plates_meta spots)
- **Day 0 — the beam sweeps the waiter off the top deck** (`rig_day`, figures ≈ 340 px): `crane_hook { top: [[0, [420, -260]],
  [3.4, [1500, -260]]], len: 330, s: 3.0, load: { kind: "beam" }, swing: { amp: 4 } }`; the waiter shambles toward the swinging tree,
  at the beam's pass (`point` `end_l` reaching him ≈ t 2.5) `jolt` + `go` away with `arc` + a fall-back pose, `fade` past the mesh. The
  hook-camera version: `hookcam { insidePlate: "hookcam_rig_day", load: { w: 90, h: 16 } }`.
- **Day 19 — the skip crosses Quay Street with Lily inside** (`quay_gap_day`): `crane_hook { id: "skip", top: [[0, [760, 168]],
  [5.5, [1300, 168]]] (under the painted jib), len: [[0, 260], [2, 230], [5.5, 380]] (down to lantern_38 ≈ [1300, 742]), s: 0.45,
  load: { kind: "skip" }, breeze: 1.5 }` + Lily `ride: "skip", seat: "in"`; push in (z 1.35–1.5) or use lantern_edge_day for the
  landing.
- **Day 19 — the skip bangs along the slab edge, the dead step off** (`lantern_edge_day`, slab y 520): `crane_hook { top: [[0, [560,
  -120]], [5.5, [1400, -120]]], len: 365, s: 1.15, load: { kind: "skip", bang: { times: [1.0, 2.4, 3.8], side: 1 }, tilt: [[0, 0],
  [2, -6], [4, 4]] } }` (skip bottom on the slab edge; bays `bay_1…3`), crowd `move` to the clang, then `pour_edge` off the edge
  beyond the skip; SFX steel clang per bang. The dead man on the chain: `ride: "<skip id>", seat: "hang"`, then `rideOn` ends at the
  column `bang` and he falls (`go` down + fade).
- **Day 21–27 — the dead hook drags across the Lantern roof at night** (`lantern_night_dark`, roof ≈ y 440): `crane_hook { top:
  [[0, [900, -300]], [6, [1400, -300]]], len: 640, s: 0.55, scrape: [[1.5, 4.5]], wind: [[2.5, 4.5, 10]] }` (no load; the hook
  grazes the roof with sparks). Wide: `quay_gap_night` with `s` 0.4.
- **Day 30 — the tie and the tear** (`quay_gap_storm`): `plate_patch` the painted yellow jib (`region` [[655,118],[1385,118],
  [1385,182],[655,182]], `from` [0, -75]) and the red jib (strip along it, `from` [-110, 0]); `jib` yj (root [645, 140], len 725,
  depth 22, yellow, tip light, trolley 0.97, `tear: { at, dur: 1.5, land: [1530, 610] }`), `jib` rj (root [1478, 340], len 270,
  angle 47, depth 16, red, `bend: { at, k: 70, near: 0.72 }`), `crane_tie { from: { obj: "yj", pt: "trolley" }, to: { obj: "rj",
  pt: "u:0.95" }, taut: [[0, 0.2], [1.6, 1]], wrap: true, twang: […], snap: <tear at + 0.05> }` + `precip` rain + `lightning`;
  `fx.shake` at the landing. Then CUT to `quay_gap_storm_fallen` (painted). Inside the cab: the cab-drop recipe above.
- **Day 35 — the road plate dragged into the Hole** (mass kill; `hole_edge_day`, road y 900–1000, s ≈ 1.6–1.8): `crane_hook { top:
  [[0, [2300, -700]], [7, [2500, -700]]] (Marco's boom far up right), len: 1400, s: 1.6, load: { kind: "plate", drag: [[1.0, 7]],
  pos: [[0, [520, 960]], [1.0, [520, 960]], [6.5, [1350, 950]]] } }` + crowd `move`/run after it (`gait: "run"`); SFX metal scream.
  The edge: `plate_fade` to `hole_edge_day_down` (the hoarding down), the plate `drop: { at, by: 260 }` at the drag end into the pit,
  the crowd `pour_edge` after it; `quay_down_day` from above for the long drag.
- **Day 47 — the closing piece into the bridge gap** (`footbridge_dawn`, gap 900–1210 at y ≈ 530, barge [1065, 600]): `mobile_crane
  { id: "mc", x: 330, y: 540, s: 0.46, outriggers: 1, boom: 28, ext: [[0, 0.75], [6, 0.8]] }` + `crane_hook { top: { obj: "mc", pt:
  "head" }, len: [[0, 250], [6, 400]], s: 0.33, load: { kind: "girder", m: 18, yaw: [[0, 35], [6, 0]] }, swing: { amp: 3 } }` —
  rises off the barge (start len long, key it shorter), slews round (`yaw` → 0), lowers into the gap; Lily's arms-out stop = an
  actor on the near half. Close: `bridgegap_dawn` (`gap_mid` [1440, 700]) with `s` ≈ 2.4 and the girder `m` 20.
- **Day 49 / 55 — the hook going down to the plaza circle** (`plaza_night`, circle [995, 905]): `crane_hook { top: [995, -900],
  lenM: [[0, 10], [5, 29]], s: 2.6, load: { kind: "bottles" } | "cage" (people), breeze: 2 }`; from the top: `c7_down_dusk` is
  painted (rope + circle) — no code needed. The torches lifting = human crowd `pose` raise.
- **Day 55 — the dead push a bus over** (`plaza_night`, bus ring y ≈ 600–700): `vehicle { kind: "bus", x: 1280, y: 700, scale: 1.5,
  band: "#7a1f2a", tip: { at, dur: 1.1, dir: "toward", push: [[0.4, at]] } }` in front of the painted ring, crowd `bang` behind it,
  `fx.shake` [[at + 1.0, 0.4, 6]]; then `plate_fade` to `plaza_night_breach` on the next shot. As built (sh_s9_011, owner review:
  the code bus did not match the painted buses): NO code bus — the PAINTED bus heaves (`plate_patch { region: the bus, from: [0, 0],
  layer: "actors", z: 676, rock: [[t0, t1, 13]], until: T }` + `fgOff: ["buses"]` and one-off `fg` boxes for the other buses), thuds
  with dust puffs, the dead's hands at the gaps; at T a white `fx.flash` + dust + `plate_fade { plate: "plaza_night_breach", at: T,
  dur: 0.05 }` (a cut: the bus already lies broken into the camp) + shake on the landing; the dead pour, campers scream and run.
- **Day 47 / works yard — the mobile crane unfolds** (`mobilecrane_day`): `mobile_crane { x: 985, y: 800, s: 1.62, face: -1,
  outriggers: [[0, 0], [2, 1]], boom: [[2, 0], [5.5, 18]], ext: [[4, 0], [6.5, 0.05]], beacon: true }` + a bare `crane_hook` from
  its `head`; you in the cab = actor `ride: "mc", seat: "op"`.

## Limits
- One swing per hook: a load is either dragged (`drag`) or swinging at a time; big top moves in a short time swing hard — lower
  `swing.k` or slow the keys. A seek backwards re-integrates from t 0 (≤ 60 s of shot, cheap).
- Loads, the jib and the truck crane are side views (the beam/girder `yaw` and the jib `slew` only foreshorten); a jib seen end-on
  or from below is the plate's job.
- The skip/cage riders stand; poses are the planner's (`hold_chest`, `crouch` looks under the rim). Lily inside is only chest up —
  frame close to read her.
- `plate_patch` copies texture; it cannot invent what is behind a big painted object on a busy background (the mobile crane on its
  yard): there, keep the code object exactly over the painting.
