# H2 guide module — boats

Boats (launch, cruiser, lifeboat, trawler, ferry, rowboat, houseboat): riders, wakes, waves, sea dead; captain props and headwear.
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).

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
