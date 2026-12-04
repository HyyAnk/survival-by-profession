# H2 guide module — boats

Boats (launch, cruiser, lifeboat, trawler, ferry, rowboat, houseboat): riders, wakes, waves, sea dead; captain props and headwear.
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).
**One step for every vehicle**: `board { vehicle: "<boat id>" }` / `alight { vehicle, to }` on a boat run as this module's `board { boat }` / `ashore { to }` (`guide/boarding.md`).

**Engine pass (H2-E006, 2026-10-21):**
- **Boats**: `{ type: "boat", id, kind: "launch"|"cruiser"|"lifeboat"|"trawler"|"ferry", x, y (the WATERLINE under the hull's middle), s?,
  face? (1 = bow right), color?, glass?, moves: [{ at, dur, to: [x, y], ease? }], run: [[t0,t1]] (vibration, exhaust, foam wake
  astern, bow wave while moving), bob?: amp (default 1: rises/falls and rocks; 0 = still), tilt?: [[t, deg]] (+ = clockwise: a
  capsize lurch), lights?: [[t0,t1]] (nav lights + lit windows), hang?: { from: [x, y] | [[x,y],[x,y]], until: t, water?: y }
  (hangs on two falls from the davit; lower it with a `moves` step down to the water y — it sinks into the water line), turn?:
  [[t, ±1]] (the hull swings round to that heading over 1.2 s around t — narrows end-on and widens the other way; a boat
  circling = a near lane one way, a turn, the far lane back, a turn), circle?: { cx, cy, rx, ry, period, phase?, dir?, heel? }
  (goes round a flat ellipse on the water, replaces `moves`/`turn`: broadside on the near/far side, end-on — hull ≥ 20 % wide,
  leaning `heel`° into the turn — at the ends; with `run` it leaves a curved foam trail along the path just sailed; `trail: true`
  gives that trail to a boat on `moves`; H2-E014 s1_007: a pleasure boat circling with nobody at the wheel), z? }`. Ease names:
  `none` (linear) | `in` | `out` | `inOut`. `cruiser` = a small white river cabin cruiser (≈ 9 m, L 460): navy boot stripe + red
  sheer line, forward cabin with ports, open cockpit under a navy canopy, bow rail, stern pennant; seats helm / bow / stern / sit1.
  The hull below the water y is cut away (pale edge line at the water); sorted with the actors at the waterline; size from the
  plate's ground at the water y (or `s`; a 20 m trawler is ≈ 11 figure heights long, the 45 m ferry ≈ 25 — give the ferry a
  small `s` in wide shots). Riders: actors with `ride: <boat id>` + `seat`, carried and rocked with the hull, drawn just behind
  it (`rideOn: [[t0,t1]]`, `rideFace: -1` faces the stern). Seats — launch (navy, white canopy aft): `helm` (standing at the
  wheel, hands on it), `bow`, `stern`, `sit1`, `sit2` (sitting low in the cockpit); lifeboat (PARTLY enclosed — owner 2026-10-21:
  orange hull, white rubbing strake + grab lines, short white canopies over the bow quarter and the stern helm, a long OPEN
  cockpit amidships behind a low gunwale, so riders show from the waist up; hooks for the falls on the two canopies; console with
  the wheel + compass binnacle): `helm` (standing at the stern just forward of the hood, hands on the wheel unless a pose step
  is given), `mid1`, `mid2`, `mid3` (seated in the cockpit; a pose step like `point` / `throw_wind` stands them up), `row1`,
  `row2` (seated rowing positions, facing the STERN by default; rowlocks on the gunwale), `lean` (kneeling at the gunwale,
  leaning out over the side: drawn IN FRONT of the hull and cut at the gunwale except where the arms come over the side —
  default `lean_out` reaching down the hull, `reach_forward` = `lean_out`, `pull` = `lean_pull` (hauling up to the chest), any
  other pose keeps the kneel with that pose's arms; haul someone with `grip: { actor, at: "hand1" }` then `pose: "pull"`; the
  person in the water is a normal actor next to the hull at the boat's size with `sink: { edge: "water" }` (animate `go` up +
  `sink.to` together): in front of the hull, pressed against its side). Old names still work: `hatch`→`helm`, `hatch2`→`mid1`,
  `inside1`→`mid2`, `inside2`→`mid3`. **Rowing**: boat field `row: [[t0,t1]]` (+ `rowRate`, strokes/s, default 0.55) — `row1` /
  `row2` riders take cycle `row` (reach, pull to the chest, lean back), each with an OAR from the fists through the rowlock into
  the water (blade in on the drive, lifted clear on the recovery); with `moves` the hull surges a little on each drive and
  leaves a short wake. Any actor can row by hand with `cycle: { name: "row", rate }` (the oar is drawn when it rides `row1/row2`).
  Riders' legs are hidden by the hull: a bandaged leg (`@leg`) only reads off the boat (deck / beach, `sit_floor` + `kneel`);
  trawler (dark green, wheelhouse forward, yellow gantry + net drum aft): `wheel` (in the wheelhouse
  window), `deck1..3` (aft deck behind the bulwark); ferry (white, blue band, bridge on top): `deck1..3` (upper-deck rail, tiny).
- **Props**: `fire_axe` (below motion 10 drawn ACROSS the fist; motion 10 = on along the forearm, blade-first — fight-matrix.md
  "Axe blade-first"), `spanner`, `baton` (points on along the forearm), `cello_bow` — tools in the fist; `cello` (held by the
  neck, endpin on the floor: works seated), `cello_case` (hangs level by its side handle), `gaff_hook`, `oar` (carried upright
  like the crook), `crutch` (pad under the arm, foot on the floor), `lifebuoy` (hangs from the hand), `compass` (hand-bearing,
  hold_phone pose), `champagne` — with cast `"carry": true` the upright ones stay screen-up and reach the floor. Free `prop`
  objects with origin = the floor: `grand_piano` (lid up, keyboard at +x; `flip: true` mirrors any free prop), `music_stand`;
  their `scale` = the figure size there / 100.
- **Headwear** `captain_cap` (white crown, near-black band + peak; `band` colour), `seaweed` (list it last, like frost). **Body**
  `medal` (gold disc on a ribbon, left chest; `color` = ribbon), `lifejacket` (orange vest, collar, arms drawn over it — sleeves
  if a jacket is worn under it), `wet` (3–5 drops falling from hands / hem / hair, ≈ 1 s, on the figure's clock), `bandage_leg`
  (`leg` 0|1, dark-green cloth wrap). W01 mixes `gala` (`zg_gown_red/black/silver`, `zg_tux`, `zg_waistcoat`, `zg_tie`,
  `zg_plain`) and `sea` (`zw_plain`, `zw_cap`, `zw_tie`, `zw_strands`, `zw_long_hair`, `zw_gown_silver`, `zw_jacket`: wet +
  seaweed) — the sea dead wading ashore: crowd `sink: { depth, edge: "water", to: 0, dur }`.

**Engine pass (H2-E030, 2026-11-07 — agent B):**
- **Houseboat** boat `kind: "houseboat"` + every boat key (`run` exhaust from the stern pipe + wake, `moves` — backing off = a move against
  `face`, `lights` = lit windows + lanterns, `bob`, `tilt`, `turn`): a canal narrowboat, 940 × 150 rig units (≈ 16.5 m): low black hull
  with a raised bow and a rounded stern, a long cabin (`color`, default green #2f5d3a) with a row of small cream-framed windows (`trim`),
  doors at both ends, roof (`roof`) with a handrail and a chimney, a low rail on the bow deck, rope fenders, a brass tiller, two lamp
  poles with lanterns that hang straight and swing a little behind the hull's roll. `count: n` = a line of them roped together astern
  (`gap` u, 70; `colors: [lead, 2nd, 3rd…]` — null keeps the lead's), a water edge each. **Each follower moves on its own rope (engine
  pass C):** its own bob and roll, the lead's pitch echoed 0.3 s a boat later, a slow yaw (shortens up to 5 %), and a tow lag — it trails
  the lead's `moves` by 0.45 s a boat, so the gap opens (rope taut, up to 18 u) when the line pulls away and closes (rope sags, up to
  30 u) when it slows or backs off.
  `horn: [t…] | [[t0, t1]]` = ring waves off the cabin front. Size: 940 × s px — at canal_day's water (s ≈ 0.85) one boat ≈ 800 px.
  Seats: `bow` (standing on the bow deck behind the rail), `sit1` (sitting there), `stern` (at the tiller), `roof` / `roof2` (standing on
  the cabin roof), `side` (on the gunwale). **Every boat of the line has them:** `"<seat>@<i>"` (i 0 = the lead, `"bow@1"` = the bow
  of the second boat, `"roof@2"` …) — the rider rides that hull's own bob / lag / roll (core hook `BOAT[kind].seatAt`; demo
  `_demo/C_boat.json`). Riders are drawn just behind the hull (the bulwark hides the legs). **Leaning out to grab**
  someone: the `bow` rider with pose `lean_out_grab` (reaching) → `lean_pull` (+ `grip: { actor, at: "hand1" }`); the one in the water =
  a normal actor at the hull side with `sink: { edge: "water" }` (animate `go` up + `sink.to` together), then `go` onto the deck / a
  `ride` seat. Nosing up to steps: `moves` with ease "out" until the bow (x − face × 470 × s) meets the landing edge; z sorts by the
  waterline (`z` to force it behind a landing). Demo `episodes/H2-E030_unemployed_zombie/h2/_demo/B_boat.json`.

## Haul — hauled up / aboard by a hand or the collar (H2-E030 engine pass E, 2026-11-08)

_Before: a person "lifted to a hand" floated up on an `attach` while the hand reached at nothing._ Step `haul` on the HAULED actor:

`haul: { by: "<hauler>", from?: "hand" | "collar", grip?: 1, hand?: 1, to?: [x, y] | toRel?: [dx, dy], dur?: 1.4, over?: y, pull?: [x, y],
land?: "crouch", lifter?: "<actor>", after?, z?, face?, air?, auto?: true }`

- `by` the hauler (a `ride` seat on a boat / vehicle works: its seat this frame); `from: "hand"` (its hand `grip`, default 1 — give the
  free hand, not the one holding a prop) or `"collar"` (the hauler's fist at the neck, both arms reaching up for the rail); `hand` = the
  hauler's hand (1).
- `to` where it lands (stage px) or `toRel` px from the hauler's feet — it then rides along (a bobbing / backing boat). Land BEHIND the
  hauler on the deck (a hauler facing −1: `toRel: [+45, −2]`). `over` = the rail / edge top (default the hauler's feet − 14 units);
  `land` = the pose it lands in; `after` = the hauler's pose after it lets go (default `stand`).
- **Phases (× dur)**: 0–0.15 lock — the hauler's hand closes on the hand / collar, the body turns to hang from it (a body out of the
  hauler's reach is drawn in to the hand: never a gap); 0.15–0.6 pull — the held point rides from where it was to the hauler's fist
  (`lean_pull`; `pull` overrides it, hauler units), the body hangs from it, the held arm stretched along the pull (bent down to the fist
  when the body is higher than the fist), the legs scrambling; 0.6–0.84 over — tipped forward over the rail, a knee hooked, the trailing
  foot clearing the rail top; 0.84–1 lands in a crouch (`land`). Draw depth `z`: from the rail on, just behind a riding hauler.
- **The hauler** gets its steps by itself (unless it has its own `grip` in that window or `auto: false`): `grip` on the hand / collar +
  `lean_out_grab` at t, `lean_pull` at the lock, lets go at 0.8, `after` / `stand` at 0.86. Its grip stays exactly ON the held point
  through its pose blends; the two bodies are locked (the hauled body hangs where the hauler's fist pulls, the hand follows).
- **A lifter below** (`lifter: "you"` — the one in `lift_low → lift_to`, the hauled one `attach`ed to its hands): its hands follow the
  hauled one's feet until the pull takes over; the hauled one, held up in the air, may come down to the rail top as it is drawn in
  (`air: true` forces that for a body that was not `attach`ed). A body standing on its floor is never pushed down through it.
- Not for a body hauled UP a tall wall (more than about one body height): chain two hauls or use `climb`.

Demo `episodes/H2-E030_unemployed_zombie/h2/_demo/E_haul.json` (`E_haul_hand` = s10_022 with Hazel lifted by the hero to the old man's
hand; `E_haul_collar` = s10_023 the hero by the collar; contact sheets `h2/preview/E_haul/snaps/`).


## H2-E033 engine pass O (2026-11-11) — the skiff, the sluice, swimmers in a channel

Code: `channel/h2/stage.js` block `// ---- H2-E033 engine pass O (island items, 2026-11-11)`. Demo `episodes/H2-E033_commando_zombie_part2/h2/_demo/O_water.json`
(`O_run.mjs preview --file O_water.json` → `_demo/O_water_1.jpg`, `_2.jpg`).
- **Boat kind `skiff`** — Vale's small white open motor boat (≈ 4.8 m, L 270): low sheer rising to a raised bow, graphite rub strake + boot
  stripe (`boot`), a small centre console with a windscreen, a bow grab rail, an outboard on the transom (`motor` colour; its leg into the
  water; exhaust + wake while `run`). Every boat key works (moves, run, bob, tilt, turn, lights, circle/trail). Seats `helm` (standing at
  the console, hands on it), `bow` (forward), `sit1`, `stern`. **The dog in the bow**: actor `who: "dog", ride: "<id>", seat: "bow"` with
  `do: [{ t: 0, pose: "paws_up" }]` — head and forepaws over the bow (a black dog on dark water reads weakly: keep the water lit or the
  boat near). Far run across the bay: `s` ≈ 0.3 on rocks_view_dawn, `moves` straight, `run`.
  ```json
  { "type": "boat", "kind": "skiff", "id": "skiff", "x": 300, "y": 990, "s": 1.0, "face": 1, "run": [[0, 5]], "moves": [{ "at": 0, "dur": 5, "to": [820, 1000], "ease": "none" }] }
  ```
- **`sluice_wheel`** — the iron handwheel that shuts a sluice: `{ type: "sluice_wheel", id, x, y (hub), r (px), tilt? (0.9: 1 = face-on),
  turn: [[t, 0..1]] (0 open → 1 shut), turns? (3), dir?, spokes? (6), color?, rust?, stem? (px), gate?: { x, y, w, h, drop, color? } (a gate
  panel sliding down), back?: colour + backAlpha (a disc inside the rim that hides a wheel PAINTED on the plate — sluice_day has one at
  928, 446, r ≈ 104), z? }`. The figure turning it: actor in front (feet below the wheel's `z`) with pose `heave` / `pull` + `hands` on the
  rim, or `cycle: { name: "crank", rate: 0.55 }` for a long turn.
- **`current` `strength` / `link`** — `current { …, strength: 0..1 | [[t, v]] }` or `link: "<sluice id>"` (strength = 1 − its turn): the
  streaks slow and fade out as the gate shuts ("the current dies"). The PAINTED current on the plate does not change: for the held
  after-state fade to a calm-water twin (`plate_fade`) when the line says the water stopped.
  ```json
  { "type": "sluice_wheel", "id": "sluice", "x": 928, "y": 446, "r": 104, "tilt": 0.96, "back": "#4a4f4c", "backAlpha": 0.92, "color": "#5a4a3a", "turn": [[1.0, 0], [5.6, 1]], "turns": 1.5, "z": 470 },
  { "type": "current", "area": [260, 760, 1260, 1075], "dir": -1, "speed": 170, "n": 70, "color": "#f6ead2", "alpha": 0.8, "link": "sluice" }
  ```
- **Swimmers in the channel (recipe, existing kit)**: heads at the surface = actor `sink: { depth: 0.72, edge: "water" }` + `cycle: { name:
  "tread", rate: 1.4 }` + object `wade {}` (foam rings); pulled by the current = a slow `go` along the flow (`ease: "none"`) with the
  `current` streaks; a dead one grabbing from behind = the dead actor `sink` 0.6–0.7, pose `z_grab_back`, the hero `grabbed_back`; diving
  in = `go … gait "jump"` + `plunge`; under the surface = `underwater` (set-pieces.md). Give swimmers a bigger fixed `s` in a close (the
  channel is far on sluice_day). Weak: the grab reads mostly by the heads touching (the arms are under the line).

**Water pass (motion 43, 2026-11-23):** swimmers AT the surface (`swim` / `swim_breast` cut at their own y — no sink), climbing out onto a
dock / boat side (`climb_out`), towing (`tow`), floating bodies (`float_face` / `z_float`), the dead rising (`surface`), a rising flood level and
water foley (boats lapping): `guide/water.md`.

## Hands above the water / in a grab — actor `keepHands` (H2-E033 engine pass 2C, 2026-11-11)

Without it a raised `hands` target is lost while an actor sinks or is held: a vertical `go` (the sink move) becomes a depth walk whose
stop pose drops the arms, a face change plays a turn, `grabbed_back` / a grip lay their own arms over it, and an arm cannot reach far
above the head, so under the water line nothing shows. Actor **`keepHands: true | { blend? (s, 0.25), stretch? (1.5) }`**: the
`hands` targets are laid on LAST (after the pose, walks, turns, grips, the grabbed pose and every blend); each new `hands` eases in
over `blend`; while the actor is in `sink` an arm may stretch up to `stretch` × its length so the hand clears the surface (the stretched
part is under the water). With it a vertical `go` while the actor uses `sink` is no depth walk and a face change no turn. `hands:
null` gives the arms back to the pose. Use it for a swimmer going under with a hand reaching out, the hero grabbed from behind in
the channel clawing at the air, a hand reaching up out of a hole. Demo `episodes/H2-E033_commando_zombie_part2/h2/_demo/E2C_keephands.json`
(A / C = the P9 shots as built, B / D = the same with keepHands).


## Boats 3-D (motion 49)

Boats pass 2026-11-24 (code `channel/h2/src/stage/99w_boats49.js`, block "boats 3-D pass (motion 49)"; one hook line in `30_shot_runtime.js`'s
boat-ride branch). Boats are real 3-D volumes in the PLATE's perspective, built with the motion-24 kit (vehicles.md "Motion 24: 3-D vehicles"):
the same plate camera (horizon + camera height from `plates_meta.ground`, focal `plates_meta.focal ?? 1800`), a lofted hull (stations stern →
bow, flat-shaded faces, one bold ink silhouette per part) **cut at the water plane in 3-D** — every face is clipped at the water, so a hull heading
into depth is cut along its own perspective water line, with a foam line where it meets the water. Cabins, wheelhouses, funnels, masts, sails,
containers are solids on it.

**Which boats.** An EXISTING kind (`launch`, `cruiser`, `lifeboat`, `rowboat`, `skiff`, `trawler`, `ferry`, `houseboat`) is redrawn only at
motion ≥ 49 (cast.json `motion`, the shot's `stage.motion`) or with its own `mesh: true`; `mesh: false` keeps the old drawing at any level, and so
do a davit `hang` and a houseboat line `count` > 1. The NEW kinds exist only in 3-D (any level): `canoe`, `kayak` (`tandem: true` = two
cockpits), `speedboat` (`motors: 1 | 2`), `rib` (`tube` colour), `jetski`, `sailboat`, `yacht`, `tug`, `barge` (`cargo: coal | sand | gravel |
containers | empty`, `pusher: false`), `patrol_boat`, `cargo_ship`, `container_ship`. `rowboat` takes `motor: true` (an outboard on the transom).
Size: the plate's scale at the waterline (or `s`); a 200 m container ship at the far side of a harbour wants a small `s` (≈ 0.02–0.05); close
up it becomes a hull wall filling the frame.

**Where and which way.** `x, y` = the waterline under the hull's middle. Motion: `moves` (as before), `path: { points, speed | dur, at?, ease? }`
(a smooth curve laid on the water — true arcs into depth; the motion-24 `path`), `circle` (as before; now a real turn with the heel), `drift:
true | { dir: [px/s, px/s], yaw (deg wander, 14), from?, until? }` (no power: it creeps and the bow wanders; no wake). The heading FOLLOWS THE
TRACK when the boat is powered (`run`, `row`, `paddle`, a sailboat) or on a `path` / `circle`; a written `face` + a `moves` step against it =
going astern (backing off keeps the bow); `reverse: [[t0, t1]]` forces astern, `steer: false` keeps `face` / `yaw` / `view` (`front`, `rear`,
`three_quarter`, `rear_quarter`). The old `turn: [[t, ±1]]` is now a real 180° swing with the bow through the near side (`turnVia: "far"` = away).

**Sea and speed.** `sea: calm | chop | swell | storm` (boat or `stage.sea`): heave, pitch and roll by the sea, smaller on big hulls (`bob` still
scales it, 0 = still). Speed comes from the track: planing kinds (`skiff`, `launch`, `cruiser`, `speedboat`, `rib`, `jetski`, `yacht`,
`patrol_boat`) rise onto the plane (a bow-up hump near 40 % of top speed, then flatter), every boat squats / lifts on acceleration and heels into
its turns (planing kinds inward, displacement hulls a little outward). Driving hard into a `chop` / `swell` / `storm` = **slams** (the bow lifts
off a crest and drops, spray sheets thrown off both sides; `slam: false` = never, `slams: [t…]` by hand). Spray sheets at the planing step,
a bow wave by speed, prop wash + a **perspective Kelvin V** laid on the water along the stern's own track (curved through turns, capped so a fast
small boat never draws a wedge wider than ≈ its length; drawn in the stage's back layer — under every figure — and clipped to
`plates_meta.water.area / .poly` or `stage.water.area` when the plate has one), exhaust puffs while `run`. Keys `pitch` / `roll: [[t, deg]]`;
the old `tilt` is mapped to pitch (bow down for +).

**Sail.** `sailboat`: mast, boom, mainsail (a belly to leeward) and jib; `wind: { from: "left" | "right" | "front" | "back" | deg, k: 0..1 }`
(or `stage.wind`) heels the hull to leeward and sets the boom out; `gybe: [t…]` swings the boom across; `sail: false` = sails down.

**Sinking, capsizing, fire.** `sink: { at, dur (7), how: "stern" (bow up, goes under) | "bow" | "settle" (swamped, level) | "capsize" (+ `then:
"sink"`, `dir`) }` in stages (settle + list → bow up → slides under), bubbles and ripple rings where it went down, debris drifting out (planks,
a cushion, a lifebuoy, a jerry can). `fire: { at, until?, where: "stern" | "mid" | "bow" | "cabin" | [x, y, z], size } | [ … ]` — the M17 flames
+ a smoke column riding the boat (they go out under water). `lights: [[t0, t1]]` lights every window warm.

**Riders.** `ride: "<boat id>"` + `seat` as before (existing seat names kept: `helm`, `bow`, `stern`, `sit1`, `mid1`…, `row1`, `lean`, `wheel`,
`deck1`…; old aliases work). The seat is placed in 3-D (size by its own depth, the figure rotated with the deck's up vector) and **every part of
the boat is sorted against every rider by its nearest point** — a rider stands inside, behind the near gunwale / a wheelhouse front, in front of
the far side, the interior, the deck. End-on (bow or stern to the camera) unposed riders turn into front / back figures. Seat types: `stand`
(BALANCE: knees bend with the sea / speed / roll, the body leans against the pitch, a hand to the rail when it rolls — `rail` points on cruiser,
sailboat, trawler, patrol_boat), `sit`, `helm` (hands on the wheel, which turns with the steer), `tiller` (hand on the outboard's tiller or a
sailboat / narrowboat tiller swinging with the steer), `row` (both oars in 3-D through the rowlocks while the boat's `row` runs; blades dip under
the water line), `kayak` (the double paddle while `paddle: [[t0, t1]]` runs, `paddleRate` 0.85), `floor` (canoe: the single paddle on one side,
switching every `switch` strokes (5); bow and stern paddle on opposite sides), `jetski` (straddling, hands on the bars). A written pose step
takes the rider over (as before). Seat names per kind: `H2Stage.B49.seats(kind)`; `seats: { name: [x, y, z, type] }` on the boat adds your own.

Steps:
- `board: { boat, seat, dur? (0.7) }` — a jump from where the actor stands to the seat (the arc lands on the seat as it moves); it rides from there.
- `ashore: { to: [x, y], dur? }` — a jump off the seat to the shore point; it stands there afterwards.
- `pull_start: { pulls?: 2, catch?: true }` — a rider at an outboard yanks the cord (the cord drawn from the cowling); with `catch` and no
  `run` written the engine starts at the last pull (`run` from there).

**Lines.**
- OBJ `mooring { boat, cleat?: "bow" | "stern" | "mid" | [x, y, z], to: [x, y] | "<plates_meta spot>" | { obj, dx?, dy? }, len? (m; default the
  distance at t 0 × 1.08), cast_off?: t, by?: "<actor>" (gets a crouch + throw), drop?: true (cast into the water instead), bollard?: true,
  color? }` — the rope from the boat's cleat (it rides the boat) sagging or taut (the restraints `chain_line` rope); cast off = the shore end
  thrown aboard. NOT `at` (that is every object's start time).
- Boat key `anchor: { drop: t, haul?: t, at?: "bow" | "stern" }` — the anchor falls from the hawse with a splash and bubbles, the chain stays
  slanted to where it went in as the boat swings; hauled, the chain comes back under the bow and the anchor rises dripping.
- OBJ `buoy_throw { by, at (release), target?: "<actor>" | to?: [x, y], line?: true, grab?: t, haul?: [t0, t1], flight? (0.8) }` — the thrower
  winds up and throws (auto pose steps when it has none there), the ring flies spinning, lands with a splash, bobs; the target holds it from
  `grab`; the line from the thrower's hand sags, taut while `haul` (move the swimmer with its own `go` / `tow`).

**The dead and boats.**
- Boat key `boarders: [{ actor, at (0 stern … 1 bow, 0.5), side: "near" | "far" | "port" | "starboard", from?, grab?, climb?, aboard?, off? }]`
  — the actor swims in from where it was (`from` = `grab − 0.8`), hangs with both hands on the gunwale (cut at the water line, clawing), hauls its
  chest over at `climb`, tumbles in at `aboard` (then it is aboard: give it steps), or at `off` lets go, falls back and goes under (a splash).
  A `strike` at it with no `off` written takes its contact time as `off` — the hero's oar / boathook / gaff blow (`prop: "oar"`) knocks it off.
  Near side: drawn in front of the hull, side-on; far side: peering over the far gunwale behind the boat.
- Run down: a 3-D boat moving faster than 20 % of its top speed whose hull passes over a DEAD actor in the water (`sink` with `edge: "water"`,
  or a surface pose `swim` / `float_face` / `z_float` / `tread`) shoves it along the bow and under (it flails, goes under, bubbles, gone; the
  hull rides up with a thump) — never gore. `ram: false` = never, `ram: ["key"…]` = these actors too. Crowd members are NOT run down (weak spot).
- The dead aboard a drifting boat: zombie actors riding it (`pose: "z_stand"`), the boat on `drift`.

**Foley** (FOLEY_V 15, `pipeline/h2/foley.mjs` from `H2Stage.B49.events`): outboard / inboard / ship / jet-ski engines by throttle (a cue per ≈ 2.4 s
of a run), the pull cord + the catch, slams, slaps at rest in a chop, oar and paddle strokes, the anchor chain out / in, horns (`horn: [t…]`,
a ship's horn on big hulls), hull thuds (`thud: [t…]` against a dock, a body run down), splashes, a sinking boat's gurgle, a mooring line
creaking. Kit groups `boat-*` (foley-kit.mjs; library `boat-*` sounds, ElevenLabs 2026-11-24).

**Gate** `node pipeline/h2/boat-check.mjs <ep dir> [--part N | --file <part>]` (h2-merge runs it → `h2/boat_check.json`):
OFFBOARD (a rider gets on / off a moving boat with no `board` / `ashore`), LAND (a 3-D boat's footprint outside the plate's water area), WAKE
(an old-drawing boat with `run` on while holding still: it lays a wake with no speed), MOOR (a boat drifting farther than its line before
`cast_off`). Demos `episodes/H2-E018_teacher_zombie/h2/_demo/boat3d_kinds.json` · `boat3d_people.json`,
`episodes/H2-E030_unemployed_zombie/h2/_demo/boat3d_dead.json` · `boat3d_sea.json` · `boat3d_gate.json` (gate findings on purpose); regress set
`b49_check`.

```json
{ "type": "boat", "kind": "speedboat", "id": "sb", "x": 1750, "y": 900, "face": -1, "sea": "chop", "run": [[0, 9]],
  "path": { "points": [[1750, 900], [1450, 720], [1250, 600]], "speed": 320 } },
{ "type": "boat", "kind": "rowboat", "id": "rb", "x": 900, "y": 990, "face": 1, "row": [[0, 1.4]],
  "boarders": [ { "actor": "z1", "at": 0.24, "side": "near", "grab": 1.2, "climb": 2.3 } ] },
{ "type": "mooring", "boat": "sk", "cleat": "bow", "to": [1080, 730], "cast_off": 2.4, "by": "you", "bollard": true },
{ "type": "buoy_throw", "by": "you", "at": 0.9, "target": "leo", "haul": [2.4, 5] }
```

**Weak-spot pass (2026-11-24 b)** — same level 49, new keys:
- **Deck scenes**: boat `deck: true` = its `x, y` is a point ON THE DECK, so the plate's ground is the deck (the water plane lies the freeboard
  below; `deckAt` = the boat-local x of that point, `deckY` = a raised deck). The deck moves under a still camera (heave / pitch / roll by the
  sea — never a camera roll); riders and FREE actors standing on the plate stand on the deck and sort by their feet against every rail /
  wheelhouse face (each face / line segment sorts on its own in a deck scene). E.g. the aft deck of a patrol boat looking forward:
  `{ "type": "boat", "kind": "patrol_boat", "deck": true, "deckAt": -330, "x": 960, "y": 1000, "view": "rear", "bob": 0.7 }`.
- **Ladders / scrambling nets**: boat `ladders: [{ at (0 stern … 1 bow), side: "near" | "far" | "port" | "starboard", net?: true, w?, color? }]`
  drawn on the hull side; actor step `climb_aboard: { boat, ladder (index, 0), seat?, dur? }` — it swims to the ladder foot, climbs hand over
  hand (seen from behind on the near side, cut at the water line while in it), goes over the rail and rides `seat` (default the first standing
  seat). For a ship's ladder / net up a big hull.
- **The dead of a CROWD run down**: a zombie crowd in the water (`sink` with `edge: "water"`, or `water: true`) — the members the hull passes
  over are shoved along the bow and pulled under (crowd member hook, chained); `ram: false` = never, `ram: [keys…]` (add `"crowd"` for crowds).
- **Fire aboard lights the figures** (motion 29 light): a flickering warm light at the fire, riders and people near it get the rim / lit head.
- **The wake keeps off painted ground**: besides the water area, every `plates_meta.grounds` polygon that is not water (a jetty, a landing, a
  quay) is cut out of the wake; a boat's own `waterArea: poly | [x0, y0, x1, y1]` sets the water for a plate with none. Gate code **NOMASK**: a
  moving powered 3-D boat on a plate with no water area and no ground polygons (its wake can lap onto a painted quay).
- **Water line for a sunk figure**: actor `sink: { depth, edge: "water", line: true | y }` — its `y` (and its go targets' y) is the WATER LINE:
  the feet go `depth` × its height under it and the figure is drawn at the size a body at the line has (a figure near the camera no longer
  floats above the painted water).
- Hulls have more stations and soft panel seams (no wire cage close up).

No horizon roll at sea — owner 2026-11-24: "Không, giữ yên" (the camera stays still; the sea moves the boats, never the frame). Still open: the near-side boarder is drawn side-on (a back view reads as a
black blob); a ship's ladder works on a boat lying still or slow (no climbing a fast-moving hull); crowd members with `sink` near the camera
still have to be placed by their feet (`sink.line` is for actors).


## H2-E040 items (pass B, 2026-11-25) — the fishing boat, the hospital ship, rope ladders

Code `channel/h2/src/stage/99y_e040b_c_ships.js` (+ two lines in `99w_boats49.js`: `B49.kit` = the hull builders for later modules, and a ladder
entry with `rope: true` is skipped by the rigid-ladder drawing). New names only, no motion level (3-D boats as before: motion ≥ 49 or `mesh: true`;
the new kind exists only in 3-D). Demos `episodes/H2-E040_navy-seal_citadel_zombie/h2/_engine_B/B_ships.json`; regress set `e040_B`.
- **Boat kind `hospital_ship`** — ≈ 130 m (L 7200): a white hull with a green band and RED CROSSES on both sides (a symbol on a hull — never on
  clothing), a dark boot, three white decks of windows (`lights: [[t0, t1]]` = warm), a white funnel with a red band, masts, rails. Keys:
  `color`, `band`, `boot`, `glass`, `crosses: [x …]` (boat units along the hull, default two). Seats `bridge`, `bow`, `deck1`…`deck4` (+ `pack`).
  Far silhouette: a small `s` (0.05–0.15); a hull wall alongside: `s` 0.25–0.4 with the camera on the ladder.
- **Boat key `pack: n | { n, x0?, x1? (boat units along the deck), y? (the deck), zs? (0.8 of the half beam), rows? }`** — n standing seats `p1`…`pN`
  packed on the deck (jittered rows): "29 people standing on the deck" = 29 riders `{ who, ride: "<boat>", seat: "p7" }`. Works for any 3-D kind;
  the trawler's default range is its aft deck.
- **Trawler (the script's fishing boat)**: `color: "#2f5f8a"` (blue hull), `nets: true | "#colour"` (a heaped net with orange floats on the stern),
  `deckColor`, `house` (the wheelhouse colour). The radio = an actor at the `wheel` seat with prop `handset` + step `radio_call: true` (a foley cue:
  `e40-radio-static`).
- **Rope ladders**: boat `ladders: [{ at, side, rope: true, sway?, color? }]` — drawn swaying by an automatic OBJ `rope_ladder` (two side ropes +
  wooden rungs from the rail down into the water, sorted just in front of the near hull side); climbing it = the motion-49 step `climb_aboard: {
  boat, ladder, seat?, dur }` (one at a time, children first). **OBJ `rope_ladder`** stands alone too: `{ top: [x, y], len (px) | bottom: [x, y],
  w? (26 px), rungs? (22 px), sway? (1), color?, rung?, water?: y, layer? }`.
- Day 57 (the shallows): the dead at the stern rail = motion-49 `boarders` struck `off` with the boat hook (`prop: "boat_hook"`); oars at the
  gunwale = strikes with `prop: "oar"`. Day 60: the boat `drift: true`, the ship `moves` toward it, `horn`, the rail lined with faces = riders on
  `pack` seats of the ship.
- Foley: `boat-ship-horn` (a far hospital ship without its own `horn`), `rs-rope-creak` (rope ladders), `e40-radio-static` (`radio_call`).
- Limits: the rope ladder hangs straight down the hull side (no slack loop on the water); `pack` riders are actors (29 actors in one shot is fine);
  the cross is a flat decal on the hull side, seen only from that side.

## H2-E043 pass A — ship + crowd (2026-12-04, no motion level, opt-in)
Engine `channel/h2/src/stage/99zp_e043a_1ship.js` / `99zp_e043a_2crowd.js` / `99zp_e043a_3acts.js` (+ the `tender` kind and two `_dv43` lines in
`99w_boats49.js`, two in `20b_vehicles_boats_trains.js`). Demos `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_A/*.json` (REPORT.md there).
- **Boat kind `tender`** (3-D only) — the ENCLOSED cruise-ship tender: orange hull, white canopy walls (pass E3), a row of windows all round (the riders inside
  show through the glass: the helmsman at `helm` reads through the aft windows), white crowned roof, open foredeck (`bow`) + stern deck (`stern`),
  seats `helm`, `sit1`…`sit8` (inside), `bow`, `stern`; keys `color`, `roof`, `glass`, `boot`, `wall`. 10 m long: give `s` so a rider matches the plate
  (a figure = 100 hull units tall). `{ "type": "boat", "kind": "tender", "id": "t4", "x": 1000, "y": 760, "s": 0.42, "searchlight": true }`.
  Pass E2 (2026-12-04): the two grey foredeck rails lie ON the deck edge (toe rails 1.5 up, 3 in, one line per side sorting on its own
  depth) — raised 8 with no stanchions they floated past the bow's outline as two rods when the boat was angled (yaw). Demo
  `_engine_E2/e2_demo.json` shots `E2_tender_a` / `E2_tender_b`.
  Pass E3 (2026-12-04): ONE hull — the canopy walls are white (the roof colour; new key `wall` = another colour) and every wall / window
  face is its own part with its own ink outline. Orange walls on the inset ring, inked as one convex hull per ring (the forward bulkhead's
  far corner joined to the near wall's aft corner), read as a second offset orange hull with black diagonals through the windows when the
  boat was angled (H2-E043 sh_s6_006_2). Orange = the hull only. Demo `_engine_E3/e3_demo.json` shots `E3_tender_a` / `E3_tender_b`.
- **Boat key `searchlight`** (any boat): `true | [[t0, t1]] | { at?: [bx, by, bz] (boat units; default the roof lamp), aim?: [x, y] | [[t, [x, y]], …],
  on?, m? (28 m), angle? (11°), color? ("#fff4d6"), haze? (0.2) }` — a lamp on the cabin roof (the tender draws its lamp housing) and a soft
  visible cone that rides the boat as it bobs; in a `stage.dark` shot also a real `light_beam` (it opens the darkness). Aim keys sweep it.
- **Ashore through the cabin door — `via`** (H2-E043 pass D, any 3-D boat; meant for the enclosed `tender`): step `alight: { vehicle, to, via:
  "bow" | "stern", dur?, hop? }` (or `ashore: { to, via }`; boat key `exit: "bow"` = every ashore of that boat) — the rider stands up (0.25 s),
  walks the aisle INSIDE (seen through the windows), out through the canopy door (kind `exits`: tender bow door → foredeck, stern door → stern
  deck) and takes a low step across to `to` (a fifth of the old arc: never over the roof). `dur` = the whole move (default the walk at ≈ 1.15
  heights / s + `hop` 0.5 s: ≈ 2.4–3.2 s from sit1–sit8 / helm), so stagger riders ≈ 0.4–0.6 s apart and start their own walks after it.
  `{ "t": 0.1, "alight": { "vehicle": "t4", "to": [1222, 843], "via": "bow" } }`. Without `via` / `exit`: the old jump arc. Demo
  `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_D/d_tender_via.json`.
- **OBJ `davit`** `{ x, y (the davit foot on the deck edge), side? (1 = outboard to the right), h?, reach?, pair? (px), out: [[t, 0..1]], boat: "<id>",
  lower?: [t0, t1] | [[t0, t1]], water? (y), drop?, color? }` — two arms swing the named boat out and lower it on the falls to the water (it is afloat
  from the end of `lower`: run / moves after). Write the boat at the water point under the swung-out head; a 3-D boat lifts off the water while it
  hangs (heave), a 2-D one gets `hang`. Foley `cp-creak`, `rope-pay`, `splash-body`.
  `{ "type": "davit", "x": 1480, "y": 560, "h": 46, "reach": 52, "boat": "t3", "out": [[0.5, 0], [2.6, 1]], "lower": [3.0, 6.6], "water": 905 }`
- **haul key `pole`** `true | "boat_hook" | { by? (who holds it; default the hauler), dur? (1.6), to? }` — the rescue pole: it reaches out, its
  hook takes the hauled one's collar, the swimmer is towed along it to the boat, then the normal haul runs at t + dur (the step is moved there).
  The holder's prop is put away for the tow (given back after when the holder is not the hauler). A hauler riding a 3-D boat is found at its seat.
  `{ "t": 0.8, "haul": { "by": "tomas", "from": "collar", "pole": { "by": "iris" } } }`.
- **Crowd `pour_off` `door: [[x, y], …]`** (side view, the E042 `lip_x` physics) — a member past its lip is drawn ONLY inside the door polygon (camera
  inside the hull: the dead run out of a doorway in the wall; past the sill they show only in the opening, dropping out of sight).
- **Crowd `pour_off` `face: "front"`** `{ lip: [[x0, y0], [x1, y1]] (the sill seen face-on), water_y, door?: poly (the dark opening: a member still inside
  is drawn only in it), at? (0), every? (0.22 s), walk? (0.7 s), back? (0.22 × height), g?, splash?, frac? }` — the hull door FACES the camera: the
  dead come up out of the dark opening one after another, pitch out and fall straight down the hull, cut at the water line (splash crown + rings),
  never come up (counted as kills for the gates). Give the crowd `scale` so the members fit the painted door.

## H2-E043 pass B — windlass, drag chains, compass (2026-12-04, no motion level, opt-in)
Modules `channel/h2/src/stage/99zq_e043B_2chains.js` (windlass + drag chains + the brake steps) and `99zq_e043B_3small.js` (compass). Demos
`episodes/H2-E043_sailor-cruise_zombie/h2/_engine_B/b_windlass.json`, `b_launch.json`, `b_small.json` (B_compass).
- **OBJ `windlass_run`** `{ id, path: [[x, y]…] (the PAINTED anchor chain from the gypsy to the hawse pipe), brake?: { x, y, r, tilt?
  (0.42: ry / r), rot? (deg: turn the ellipse to the painted wheel — 90 = seen edge-on), spokes? (6), color? }, run?: [[t0, t1]] (default:
  from a `brake_release` step + 0.12 s to the next `brake_set` + 0.1 s), speed? (links/s 16), stop?: t, sparks?: true | false | [x, y] (the
  gypsy; default the path's 2nd point, + the hawse), rust?: true | false | { dir: [dx, dy] (px/s across the deck) }, link? (px: match the
  painted links), color? ("#6e4a32") }` — the chain drawn over the painted one (a dark bed hides the painted links), alternate face-on /
  edge-on links moving gypsy → hawse; it spins up heavy (0.8 s), blurs into a rust streak when fast, throws sparks at the gypsy and the
  hawse, sheds rust blowing across the deck; at the stop it stops hard (0.18 s) with a shudder and a rust cloud. The brake handwheel is drawn
  over the painted one and turns with the hands. Points `brake`, `rim`, `gypsy`, `hawse`. `H2Stage.E043B.windlass(S, id)` = runs + brakes.
- **Steps `brake_release` / `brake_set`** `"<windlass id>" | { obj, dur? (0.55 / 0.8) }` — both hands to the wheel's rim (IK from where the
  actor stands: place it at the wheel, facing it), a hard spin down-and-round (release: the chain starts 0.12 s later) or a heave back (set:
  the chain stops). The hands ride the rim while the wheel turns, then go back to the pose. Write the next action after `t + dur`.
- **OBJ `drag_chain`** `{ id, pile: [x, y] (the heap's foot), to: [x, y] | { obj: "<plate_piece id>", pt: "<anchor>" } | { obj, dx, dy },
  slack? (px of chain in the heap, 0.6 × the start distance), rip? (t | false; default the moment it has paid out), heap? (9 loops), k?,
  color? ("#6b4630"), dust? (true), drag? (true) }` — a heap of heavy drag chain shackled to the hull (an `anchors` point of the
  `plate_piece`): as she slides the line pays out and the heap shrinks; fully out it goes taut, quivers and TEARS the pile off its bed (rust
  burst, the loops thrown toward the hull, the line whipping), then the torn end is dragged after her with a dust trail. `rip: false` = it
  holds (taut, quivering). `H2Stage.E043B.ripTimes(S)` = `{ id: t }` (ease the hull's `path` after each). Over PAINTED piles: put `pile` on
  the painted heap (the drawn heap covers it while whole; after the rip the painted heap still shows — cut it as a `plate_piece` with
  `cover` + `topple` / `sweep` if it must go).
- **OBJ `compass_view`** `{ at?, until?, bearing: deg | [[t, deg]…], target?: [x, y] (frame px of the light on the horizon), flash?: period
  s | true (4) | false, swing? (3°), scale? (px per degree 22), band? ([610, 880]), r? (500), color?, lubber? ("#ff7a3c"), sway? (4 px) }` —
  the hand-bearing compass POV through its prism: a round eyepiece over the picture (frame-fixed, like `nvg_view` / `binocular_view`), the
  floating card band with every degree ticked and every ten numbered in big figures (`270`, `280` …), the orange lubber line with the sight
  above it, the reading swinging in and settling at each new key (overshoot, damped), a little hand drift; `target` + `flash` = the light
  blinking under the sight. Day 23: `bearing: [[0, 270], [<t of the line>, 274]]` on `wing_port_storm`, the lighthouse at the sight.

## H2-E043 pass C — drag-chain heap cover, a sweep in front of the hull (2026-12-05, opt-in)
Module `channel/h2/src/stage/99zr_e043C_2objs.js`.
- **`drag_chain` key `cover`**: `"pile_a"` | `{ heap: "pile_a", at? (0 | "rip" | t), dur? (0.12) }` (the shot plate's plates_meta `kit.heaps[heap]
  = { poly, cover: "<heap-free twin>" }`) or `{ poly: [[x, y], …], plate?: "<plate id>" | color?: "#hex", at?, dur?, soft? (px blur) }` — that
  piece of the heap-free twin is drawn under every figure and object (with the stage `tint`), so the PAINTED heap is gone and only the code
  heap shows: it shrinks as it pays out and tears away at the rip. Default `at: 0` (the code heap replaces the painted one from the start).
  launch_dusk(_empty): heaps `pile_a`–`pile_d` (feet [900, 850], [1090, 872], [1250, 905], …), twins `launch_dusk_noheaps` / `launch_dusk_empty_noheaps`.
  `{ "type": "drag_chain", "id": "dc_c_a", "pile": [900, 850], "to": { "obj": "ferry", "pt": "c_a" }, "rip": 1.6, "cover": "pile_a" }`.
  build.mjs / preview.mjs ship the twin plate.
- **Crowd sweep `under: false`** (pass B key): the swept dead fold flat and stay OPAQUE, lying in front of the hull (they faded to see-through
  zig-zags before); `bury: true` on the wave = the old fade.
