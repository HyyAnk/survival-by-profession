# H2 guide module — set-pieces

Story set pieces and big objects: TV studio (seat_bank, robot_cam, ob_truck, barrier, fence, shelf, bike styles), hand siren, scope cart, glass_burst, tackle, lightning, the Stone, glass case, Walker, shackle, phone cord, glass lift, cradle, lock gates, wall text, E027 objects + recipes, E029: rope descent (rope_drop, tower_face, facade_blast), water (wade water line, floodwater, float_debris, underwater, grille), stair_core + door_dust, slide_prop, rifle-scope sway, fountain; E030: roll_cage (the mass kill), coins, coin_carpet, scaffold + scaffold_hatch, phone_ui delivery app, door_hands, foil_blanket; E031: rack_fold (the Day-27 mass kill), net_booth, batting_cage, speed_sign, floodlight_tower, mown_letters, veg_rows, roller_gate, padlock_snap; E031 pass 2B: rack_fold palette + reveal, pallet, orange, net_booth front, batting_cage storage, sight_hud path, crowd bang in back view.
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).

_From: Engine pass (H2-E014, 2026-10-25 — surgeon, hospital: stage objects)_

- **Hand siren** `{ type: "hand_siren", id, x, y (the tripod's feet), s? | scale? (× the plate size at y, default 1), face? (1 = crank
  on the right), color? (#4f5a52), crank: [[t0, t1, rate?]] (rev/s, default 1.2), rings: true | number (size ×), ringColor?, phase? }`
  — a big old round air-raid siren on a short iron tripod (person = 100: drum Ø 46 units ≈ 0.8 m centred 80 up ≈ chest height, domed
  cap, 18 slots, rust touches; crank hub at [12, −61] ≈ waist height, arm 11). While cranking the handle turns, the rotor vanes spin up
  behind the slots (blur) and coast down ≈ 2.5 s after the crank stops; `rings` = expanding sound rings both sides of the drum (fade with
  the rotor). Far / small on a tower: a small `s` (0.5–0.8); the rings scale with it. **The cranking hand**: actor step
  `grip: { obj: "<siren id>", hand?: 1 | 0 | "both" }` (new: `grip.obj` follows any object exposing `gripPt` — the siren's knob) puts
  the hand(s) on the knob every frame so the arm turns the crank; stand the actor ≈ 30–40 units beside the hub on the crank side
  (crank left = `face: -1`, actor left of it facing right), same `s`. Add the wail sound + a `glow` if needed.
- **Scope cart** `{ type: "scope_cart", id, x, y (castors on the floor), s? | scale?, face?, feed: "off" | "feet" | "stair" |
  "landing" | "kitchen", turn?: t, cable?: [x, y], seed? }` — a hospital endoscopy tower on 4 castors (≈ 100 units = 1.75 m with the
  monitor; screen 32 × 20 units at y −100…−80), processor + light-source boxes, the scope hung coiled on the post; `cable` = the black
  scope tube from the light-source port, down to the floor, one loop, along the floor to that stage point (the gap under a door).
  The screen shows a round green-tinted endoscope image (vignette, slight barrel bend, scan flicker, scope wobble):
  `feet` = floor level under a door: the black door bottom, a narrow strip of light, a dozen pairs of grey-green shins + bare feet
  swaying; `turn: t` = from t the feet turn (staggered) and run out of the strip, leaving it empty; `stair` = a dark stairwell, landing
  after landing packed with dead heads and shoulders (swaying); `landing` = two dead standing on a dim landing, swaying; `kitchen` =
  a ward kitchen floor (tiles, cupboards, fridge corner, a cup on its side); `off` = a dark screen. **Close-up insert**:
  `screen_only: true, x, y (centre), w (px, default 960)` = the monitor alone, big (16:10 bezel) — the same feeds.

## Engine pass (H2-E020)

2026-10-31, intern, Corran Television Centre (Studio A, the seating bank, camera three, the OB truck) → the road to the harbour
camp. Demo shots + previewer (demo cast `cast_demo.json`, flat demo plates in `_demo/plates/`, other episodes' plates read only):
`node episodes/H2-E020_intern_zombie/h2/_demo/preview_demo.mjs --file e020_engine_demo.json --tag eng [--shots id,id] [--at …]`
(stage objects) and `--file e020_rig_demo.json --tag rig` (hair, body items, props, poses); `--validate` = no browser.
Rig units: a person = 100 (≈ 1.75 m).

- **Object `seat_bank`** — THE mass-kill set piece, the retractable telescopic seating bank, fitted to the painted bank by its edges:
  `{ type: "seat_bank", view: "up" | "down" | "side", quad: [tl, tr, br, bl], rows (12), seats (24 per row), aisles? ([0.3, 0.7]),
  fold: 0..1 | [[t, v]], lit? (true), under?, seat?, steel?, tilt?, shudder? (2.5 px), puffs? (true), crowd?: { n, kind: "zombie",
  mix?, seed?, rows?: [k0, k1], fig? } }`. `quad`: tl→tr = the TOP row's back edge at the back wall, bl→br = the floor line at the
  bottom row's front (or `back: [[x,y],[x,y]]` + `floor: [[x,y],[x,y]]`) — measure both off the plate. Views: `up` = from the studio
  floor looking up at the seat fronts (risers with aisle step lights, blue seats, steel decks); `down` = from the box ledge above
  the top row looking DOWN the bank (the top-row edge is then the NEAR, lower line on screen; decks and seat backs, risers face
  away); `side` = a section, `a: [x, y]` (floor at the bottom row's front) + `b: [x, y]` (the top row's back edge at the wall):
  stepped carriages with braces. `fold` 0 = open, 1 = closed: from the BOTTOM row up, each row folds its seat backs flat, its dead
  are knocked back into the dark gap (up / down: they drop behind the fascia; side: they topple back toward the wall), a dust puff
  runs along the row, then the row slides back under the one above (the rows already in slide with it); at 1 the stacked fascias
  form a flat steel face (side: a wall at the back). A grinding judder while it moves (`shudder`). `lit: false` = the dark bank
  (darker steel, amber step lights). `under` = the colour of what the retracted rows uncover (default a dark void; for the studio
  floor give a floor grey, or pair the fold with a `plate_fade` to a twin plate with the bank shut). `tilt` = the share of each
  row's strip that is riser (up 0.72, down −0.3: tune it so the rows match the painting). `crowd.fig` = a person's height in row
  strips (up 2.8, down 1.7, side 4); members are W01 zombies (`mix`) reaching up, arms working. Drawn behind the actors. Example
  (the Day-27 kill from the floor): `{ "type": "seat_bank", "view": "up", "quad": [[330, 150], [1590, 150], [1760, 880], [160,
  880]], "rows": 12, "fold": [[0.6, 0], [6.6, 1]], "crowd": { "n": 34, "kind": "zombie", "seed": 3 } }` — the motor grind SFX from
  the fold start; camera shake (if any) only on the last slam.
- **Object `robot_cam`** ("camera three") `{ type: "robot_cam", x, y (pedestal foot), s?, face?, pan?: deg | [[t, deg]] (0 = lens
  in profile along `face`, 90 = straight at us: the lens shortens and the big blue front glass opens up), tilt?: deg | [[t, deg]]
  (+ = down), zoom?: 0..1 | [[t, v]] (the barrel extends), tally?: 0|1 | [[t, v]] (red light on top + glow), hum?: [[t0, t1]] (servo
  vibration) + rings?: true (sound arcs), sink?: [[t, 0..1]] (power dies: the head droops, the lens drops, the tally goes out),
  color?, cable?: false, z? }` — heavy pedestal on three casters, two-stage column, steering ring, pan/tilt yoke, box body,
  viewfinder, lens + hood; ≈ 1.6 m to the lens; sorted with the actors. "It turns to look at the box" = `pan` keys 0 → 70 + `tilt`
  up (−8) + `tally` on. (On a monitor: no live feed object yet — use a `screen` / insert picture.)
- **VEH `ob_truck`** — the outside-broadcast truck: `{ type: "vehicle", kind: "ob_truck", id, x, y, face?, color?, backDoors?:
  [[t, 0..1]], gen?: [[t0, t1]], genRings?: true, lever?: [[t, 0..1]], run, lights, … }` — 690 × 222 units (≈ 12 m × 3.9 m),
  plain white box body (no text / logos), roof rails, a satellite dish folded flat on the roof, side door with steps, lockers,
  rear doors (`backDoors` swings the near leaf out, racks inside), and a generator bolted on the rear chassis: `gen` = running
  (vibration, exhaust puffs from its stack, `genRings` sound arcs), `lever` = its red start lever (0 down → 1 thrown; Petra pulls it:
  put her at the truck's rear, pose `reach_forward` → `raise_hand`). Cable socket at rig [−352, −58] → stage `[x − face·s·352,
  y − s·58]` (s = the plate scale at y): start a `rope { style: "hose", w: 3 }` there for the cable to the bank's motor. Seats
  `driver`, `passenger`. Static mostly; every vehicle field works; size from the plate's ground line like any vehicle.
- **VEH `lorry` back doors** (Day 33, the food lorry): `backDoors: [[t, 0..1]]` on any `lorry` swings the near rear leaf out (dark
  box inside, stacked brown boxes; `cargo: false` = empty); `torn: true` = the leaf hangs off one hinge, skewed and open. Boxes
  flying out = free `prop` objects `box_tins` with `go: { to, at, dur, arc, spin }`.
- **Object `barrier`** — steel crowd-control barriers (2.3 m × 1.1 m sections, galvanised tubes, 13 pickets, flat feet) in a line:
  `{ type: "barrier", from: [x, y], to: [x, y] (the feet), n?, s?, color?, lean?: deg | [[t, deg]] (+ toward the camera), push?:
  [[t, 0..1]] (a crowd pressing from the far side: the sections judder and lean toward us — put a crowd behind it with `behavior:
  "bang"`), moves?: [{ at, dur, from?, to: [[x0, y0], [x1, y1]], ease? }] (dragged into a new line: a funnel = two barriers
  angled in), gaps?: [i…], z? }` — sorted with the actors at its nearest foot.
- **Object `fence`** — a tall chain-link fence (posts + top rail + mesh, ≈ 2 m): `{ type: "fence", from, to, h? (115 units), post?
  (140), s?, color?, mesh?, lean?: 0..1 | [[t, v]] (up to 55°), dir? (1 = toward the camera, −1 away), fall?: [[t0, 0], [t1, 1]]
  (goes down flat from its lean, accelerating, a small bounce, dust along the base and where the top lands), moves?, gate?: { at:
  [u0, u1] (fraction of the line), open?: [[t, 0..1]] (~85°), hinge?: "left" | "right", toward?: false (swings away), color? } }` —
  the gate leaf stays standing while the rest falls ("shut the yard's far gate" = `open` keys 1 → 0). A plate-painted gate: measure
  it and use `hinge { door }` instead (owner rule: moving doors = the painted door).
- **Object `shelf`** — a supermarket shelf unit (1.8 × 1.25 × 0.5 m) stocked with tins: `{ type: "shelf", x, y (the foot it pivots
  on), s?, face? (shelf fronts), dir? (±1 the way it falls on screen; default backward), view?: "side" | "front", tilt?: 0..1 | [[t,
  v]] (side: tips over about the foot, 1 = flat; front: falls toward the camera, foreshortened), tins?: false, color?, z? }` — loose
  tins drop off and roll as it passes 25 %. Day 53, the old man pinned: an actor `lie_back` with the shelf at tilt ≈ 0.9 over his
  legs (`z` above his); heaving it up = tilt keys going down while You / Petra `push` / `bar_strain` at its top end.
- **OBJ `bike`** (existing shots unchanged — the old teal e-bike stays the default): `style: "pedal"` = a plain pedal bicycle (dark
  frame, chainring + crank + chain, no battery), `color` = the frame, `bell: [t, …]` (a ring burst ≈ 0.6 s each) | `[[t0, t1]]` — a
  silver bell on the bar that shakes, with small sound arcs; `lie: true | [[t, 0..1]]` = knocked over, lying on its side (wheels
  flattened to ellipses) — the cyclist pinned under it (Day 35): an actor `lie_back` under it, the bike `layer: "actors"` with a `z`
  above his. Riding = as before (actor `pose: "ride"` + `{ type: "bike", with: "<actor>", style: "pedal", bell }`).
- Known limits: `seat_bank` is a code drawing fitted to a quad — it does not cut the painted bank out of the plate (cover it fully
  with the quad, or plate_fade to a twin); its perspective is linear per row (fine for one camera; tune `tilt`); the top row's seats
  fold only at the very end (fold ≥ 0.97). `robot_cam` has no live screen feed. `fence` / `barrier` lean and fall are a 2-D
  approximation (the top offset straight down / up the screen) — good on eye-level plates, check it on steep top-down views. The
  `cable_reel` on the shoulder sits behind the head (no hand on the drum).

## Engine pass (H2-E018 teacher)
- **Object `glass_burst`** — toughened glass bursting into crumbs (the vending-machine front, the atrium balustrade panels in the
  mass kill): `{ type: "glass_burst", pane: [tl, tr, br, bl] | box: [x0, y0, x1, y1], at (the knock), from?: [x, y] (the struck
  bare edge; default bottom-left), craze?: 0.22 (white crazing runs across the pane, then it goes), n?: 70, fall?: px (560),
  ground?: y (the crumbs land and lie), seed? }`. The painted pane stays until the burst: pair it with `plate_fade { plate: <the
  twin without the glass>, region: <the pane quad>, at: at + craze, dur: 0.05 }`. Panels going one after another = one
  glass_burst + one region plate_fade per panel, staggered (0.25–0.5 s). SFX `glass-break` at each burst. Drawn in front.
- **Object `tackle`** — a block and tackle: `{ type: "tackle", top: [x, y] (the hook on the girder), low: y | [[t, y], …] |
  { actor, gap?: 150 } (the lower block rides above that actor's head: the loop she sits in), sheaves?: 2 (four falls), s?: 1,
  fall?: [x, y] | { actor, hand } (the hauling end), color? (orange line), squeal?: [[t0, t1]] (blocks jiggle while it runs) }`.
  Lift someone by moving the ACTOR (`go` straight up with `offWalk`) and give `low: { actor }`; the haulers pull with a `pull`
  cycle / hand-over-hand poses, each with a `rope` from the fall to their hands.
- **Object `lightning`** — `{ type: "lightning", from: [x, y], to: [x, y] (the strike point), at, dur?: 0.32, branches?: 3,
  flash?: true, seed? }`: a jagged white-violet bolt, two flickers, the frame blinks, a spark at the strike. Thunder = SFX. At motion 30: a real strike — see "Lightning strike (motion 30)".
- Already in the engine for this story: `slidedoor` (the school's sliding bar gate along its rail), `glow { code }` (the
  fort's Morse lamp, the mirror flashes on the library glass), `glass_crack` (the frosted panel by the steel door), `vehicle
  army_truck`, the helicopter (`kind: "heli"`), `rope` with `load` (the string line carrying bottles), `megaphone`, `mirror`.

## Engine pass (H2-E026 set pieces)

2026-11-03, Kingsford (sculptor). Code: ONE block in `channel/h2/stage.js` between `// ==== H2-E026 SET PIECES BEGIN` / `END` (all
additive; the only touch on an older object: `sparks` also takes `from` / `dir` / `t0` / `t1` / `width` — no existing shot uses them).
Test shots: `episodes/H2-E026_sculptor_zombie/h2/_demo/setpiece_demo.json` (16 shots on borrowed plates under alias ids + flat demo
plates; E025 demo cast as stand-ins): `node episodes/H2-E026_sculptor_zombie/h2/_demo/preview_demo.mjs --file setpiece_demo.json --tag a
[--shots d03_walker_fall] [--at 0.2,0.6]` → `_demo/preview/<tag>/snaps/`; `… --validate` (engine run at 13 times, no browser).
Sizes: `s` = px per rig unit (a person = 100 units ≈ 1.75 m, so 1 m ≈ 57 units) unless a field says otherwise; default = the plate's
ground scale at the object's foot y. Swords are always the sword kit's drawing (`PROPS.sword`, see "Engine pass (H2-E026 sword kit)").

### The Stone (`stone`) — Day 0
`{ type: "stone", id, x, y (ground under the boulder's middle), s?, face? (1: the shadow side + the brass stud to the right; −1 mirrors),
w? (m, 1.5), h? (m, 0.85: its top ≈ 48 units = the guard height of the kit's `sword_pull`), color?, sword?: true | false, style?
("stone"), expose? (blade units above the slot, 7), strain?: [[t0, t1]] (a big pull that does not move it: the hilt judders), pull?:
{ at, dur? (1.2), actor?, handoff? } (the Stone's own sword slides up out of the slot; gone at at + dur when `actor` is given), stud?:
t | [t…] (the brass stud is stamped: it sinks, a click flash), paint?: false (+ `slotAt: [x, y]`, `poly`: the plate paints the
boulder: only the sword, cut at the slot, and a plate cut-out over its foot), seed?, z? }` — rough grey granite (speckles, cracks, lit
top, shadow side), a dark slot on top with its front lip over the blade. Sorted with the actors at y. Points (`grip: { obj }`, rope
ends): `grip` (the hilt), `stud`, `slot`, `top` (where Ray lies across it).
- **Ray straining (Day 0 open)**: the Stone with its own sword + `strain`, Ray BEHIND it (feet y 3 px above the Stone's y, so the
  boulder hides his legs) in pose `sword_pull`, standing so the pose's guard point [17, −48] lands on the slot (with `face: -1` on the
  Stone: Ray x ≈ Stone.x − 15·s, facing right), `tremble`.
- **The pull (the recipe — the held sword IS the stone sword)**: objects `[{ type: "sword_free", style: "stone", grab: { actor: "you", t:
  T } }, { type: "stone", x, y, face, sword: false, stud: t_stamp }]` (sword_free first: it sits in the back layer; the Stone is sorted
  with the actors and hides the buried blade — no `front: true` needed, which would also cover anyone standing in front of it). You:
  stamp the stud from the front (`stamp_up` → `stamp`, the foot on point `stud`), step BEHIND the Stone (feet y ≈ Stone.y − 3, x so the
  guard [17, −48] sits over point `slot`), `{ t: T − 0.3, pose: "sword_pull" }`, `{ t: T, prop: { type: "sword", style: "stone" } }`,
  `{ t: T + 0.2, pose: "sword_pull_out", blend: 0.7 }`, then `sword_high` / `sword_ready`. The blade rises out of the boulder (the
  Stone covers the part still inside). Demo `d01a_stone_strain`, `d01b_stone_pull`.
- `pull` on the Stone itself is for shots without the actor's sword pose (a far wide, an insert): the blade slides up over `dur`.

### The First's case (`glass_case`)
`{ type: "glass_case", id, x, y (floor under the front face's middle), s?, face?, sword?: true | false, style? ("first"), crack? (true),
tape?, smash?: t (front + side glass burst into crumbs via `glass_burst`, jagged teeth stay in the frame), craze? (0.05), from?: [x, y]
(the struck point), taken?: t (the sword leaves its stand: give the actor the sword prop at the same t), lit? (true: a soft spot), z? }`
— ≈ 2.1 m (dark plinth 0.85 m + glass box), the First standing on its point on a little stand. Points: `grip` (its hilt, 1.6 m up),
`pane`, `top`. Jack: elbow (`elbow_strike`) at the pane at `smash − 0.1`, `grip: { obj: "case", hand: 0 }` (left hand), then the prop.

### The Walker (`walker`) — the Day 27 mass kill
A 12 m welded-steel giant leaning forward mid-stride (dark blue-grey plates, a lit facet on every plate's upper edge, a shadow facet
below, weld seams with beads, plain head, bold ink). `{ type: "walker", id, x, y (floor under the FRONT TOE = the pivot of the fall),
s? (px per rig unit) | ppm? (px per metre; default the plate scale at y × 57), dir? (1 faces + falls to the right), color?, edge?,
stays?: [[x, y], [x, y]] (the truss ends of the two stays, stage px; default 15.5 m up and back) | false, release?: [t0, t1] (each
stay's shackle trips: a spark at the truss end, the bow opens, the stay whips and falls slack off the giant's back), fall?: { at, dur?
(3.5: slow, then faster — an inverted pendulum), rest? (m, 0.55: the dead it lands on) }, fallen?: true (lying still: later shots),
shake?: px | false (the world shake on impact, default 16 + an aftershock — world events are where shake is allowed), dust?: false,
crush?: { crowd?: index | [index] | "all", band? (px of feet y around y, 60) }, z? }`.
- The fall: the whole statue pivots rigidly on the front toe (the back foot lifts off = "it takes its step"), speed lines behind the
  head in the last 0.45 s, impact = the head lands first and the body settles onto the pile (0.32 s), soft dust rolling out along
  the whole length (some puffs behind it, some in front), debris on arcs that stay on the floor, a floor wave, the injected shake.
  Fallen it lies face-down on a slant with its rigid back leg raised (≈ 4 m) — that is the fallen silhouette in every later shot.
- `crush`: every member of the named crowd(s) whose feet are within `band` of y and inside the body's span disappears the moment the
  steel above it comes down to head height (at the impact at the latest) — "nothing in its shadow moves". Put the packed dead in the
  fall line (crowd area from ≈ x + 1 m to x + 12 m, `face` toward the phone); crowd ≤ 30 + a far crowd if needed.
- Riders on the fallen back (Day 29 "ran along the fallen giant's back"): actors `ride: "<walker id>", seat: "back:0.3"` (u 0 = the
  hips … 1 = the head; the raised legs are not walkable) or `"back:0.05-0.9@1.0-4.0"` (runs from u .05 to .9 between t 1.0 and 4.0)
  + step `{ t: 0, cycle: { name: "run", rate: 1.7 } }`. They stand on the exact top surface of torso / neck / head, drawn above it.
- Points: `head`, `pivot`, `fist`, `stay0` / `stay1` (the lugs on the back), `anchor0` / `anchor1`, `back:u`.
- **Top view through the glass floor** (`view: "top"`, Day 27 from the lounge): `{ …, view: "top", x, y (the pivot on screen), axis?
  (screen deg the giant falls toward, 90 = down the frame), ppm (px per metre on the hall floor), cam? (camera height above the floor,
  m, 26: near things look bigger — the standing giant's head and shoulders loom, then recede as it falls), nadir?: [x, y] (screen point
  straight below the camera; default the centre), clip?: [x0, y0, x1, y1] (the glass panel: everything inside it) + frame? (true: the
  panel's steel frame + glass sheen in front), crowd?: { n, area: [x0, y0, x1, y1], toward?: [x, y] (the phone), pack?: { at, dur, k }
  (they close in toward it), r? (head px, 9) } }` — the giant as steel tubes in 3-D perspective, the dead seen from above (shoulders +
  grey head + reaching arms) packed in its fall line, frozen under it on impact, dust spreading out flat. Use a plate of the polished
  floor seen from above (no people painted) and a `glow` on the phone.

### The shackle close-up (`shackle`) — Day 27 on the catwalk
`{ type: "shackle", x, y (the padeye on the catwalk rail), s? (9 = close-up), angle? (deg the stay leaves at, screen: 0 right, 90 down;
125), trip?: t, rail?: true (a handrail tube through the anchor), color? }` — anchor plate with two bolts, a steel bow, the pin with a
red-tipped trigger lever, the stay's eye in the bow. `trip`: the lever kicks (0.05 s), the pin flies out and drops, the bow swings open,
the eye whips away down the stay's line (the cable waves, then settles), spark + ring. Point `trigger` (for `sword_pommel_strike`: put
the pommel there; kneeling `{ base: "sword_pommel_strike", legs: "kneel" }`). Drawn in front.

### The phone on the cord (`phone_cord`) — Day 27
`{ type: "phone_cord", from: [x, y] (the vent), to: [x, y] (where it lands), lower?: { at, dur? (2.5) } (none = already lying there),
ring?: true | [[t0, t1]], vent?: true, s?, size? (3 × life-size so it reads in a hall) }` — hangs and turns on the cord, lands, tips flat
(screen up), the cord goes slack; ringing = a pulsing screen glow, vibration, sound arcs. Pair with the crowd's `look` (to "up") and a
`move` phase toward `to` ("they pack round the phone").

### The glass lift (`lift_car`) — Day 0 20:01
`{ type: "lift_car", id, x, y (car floor, front edge) | y: [[t, y], …] (travel up / down its rail), s?, doors?: [[t, 0..1]] (1 = open,
centre-opening glass leaves), press?: t (the call button lights + flash), grab?: [[t0, t1]] (grey fingers of the dead curled round both
leading edges, gone when the gap closes), rail?: [yTop, yBottom], lit? (true), z? }` — steel frame, glass sides and back (the plate
shows through), lit ceiling panel, a direction arrow that lights while it moves, crosshead + cables. Riders `ride: "<id>"`, seat `in` /
`in2` / `in3` (inside, behind the front glass) or `door` (in the doorway, in front). Points `button` (`grip: { obj, hand }` → the hand
on it), `door`, `floor`. The dead approaching = a crowd `move` that reaches the doors as they close; Jack at the gap = an actor at the
door with `reach_forward`.

### The window-cleaning cradle (`cradle`) — Day 30 / 31
`{ type: "cradle", id, x, y (platform floor centre at t 0, level), s?, len? (m, 4), top?: [[x, y], [x, y]] (the two davit sheaves at the
roof edge), state?: "parked" | "hang" (default) | "crooked", drop?: { at, dur, by (px) } (both cables pay out fast; it swings), jam?:
{ at, end?: 0 | 1 (the cable that jams), tilt? (deg, 28), dur? (0.7) } (that end stops dead, the other runs on until it hangs crooked,
then sways), crooked?: { end, tilt } (the static Day 31 state), sway? (px, 4), saw?: [[t0, t1]] (the RUNNING cable is sawn at
`sawAt` u from the top, 0.05: it judders, sparks, strands fray), fray? (0..1), brake?: t (a puff at each hanger: brakes let off),
davit?: { roof: y, back?: px, side?: ±1 } (draw the two davit arms), rail?: true (parked: a roof trolley under it), color? (yellow
hangers), z? }` — aluminium deck + kick plate, waist-high double rail with stanchions, yellow end hangers, steel cables (ink + pale core:
they read on dark glass). Riders `ride: "<id>"`, seat `"p:0.3"` (u along the platform) or `left` / `mid` / `right`: they stand on the
deck and tip with it (legs behind the kick plate). Points `a`, `b` (cable ends), `saw`, `p:u`. Jack sawing = an actor at the roof edge
by `top[1 − jam.end]` with cycle `sword_saw`, the blade at point `saw`.

### Small pieces
- `glass_string` `{ a: [x, y], b: [x, y] (the hooks either side of the door), n? (5), sag? (18), s?, ring?: t | [t…] (they swing and
  chime: sparkles), lift?: { at, dur? (0.5), actor?, by? } (Nick lifts it off: the ends go into his two hands, or rise and fade) }` —
  wine glasses hung upside down by their stems.
- `belt_sander` `{ x, y (floor under the bench), s?, face? (1: the sander on the right end), run?: [[t0, t1]], grind?: [[t0, t1]] (a fan
  of sparks from the belt contact), dir? (deg in the facing frame: 0 forward, 90 down; 160), len? (px), spread?, n?, width? (2) }` —
  work bench + a green belt sander; point `contact` (put the blade there: `reach_forward` + the sword). "Sparks across the glass
  floor": `len` 300–400, `dir` 120–150.
- `sparks` (the old object) now also takes `from: [x, y]`, `dir` (= angle), `t0` / `t1` (= at / until) and `width` (× thickness).
- `plunge` `{ x, y (the water surface), at: t | [t…], size? (1 = a body), s? }` — white crown, droplets, foam, rings. Drawn in front.
- `wheelie_bin` `{ path: [[x, y], …] (the water line it floats along), at?, dur?, spin? (turns/s, 0.35), s?, color?, lid?, sink? (0.45) }`
  — bobbing, rocking, turning (the handle and wheels come round), cut at the water line, a wake + ring. `current` `{ area, dir?, speed?,
  n?, color?, alpha? }` — pale streaks running with the flood (slower and smaller toward the far edge). Day 53: both on the river road.
- `blade_piece` `{ from: [x, y] (in the air), to: [x, y] (rest), floor?, at, dur? (1.3), spins? (3.5), s?, style? ("first") }` — a
  HAND-PLACED snapped blade: tumbles, hits the stone floor (sparks), skids slowing and comes to rest lying flat. The usual way is the
  sword kit's step `blade_snap` (object `sword_piece`), launched from the held sword at the clash.

### Lock gates (`lock_gate`) — Day 47 (signature)
`{ type: "lock_gate", x0, x1 (the walkway ends), y (the deck = the feet line), water (y of the water in the lock below), s?, paint?: true
(false: the plate paints the gates → only the rail + splashes), walls?: true (stone lock walls + coping at both ends), rail?: "back"
(default: the white handrail on the far side, behind the figures) | "front" | "none", drops?: [{ at, x, size? }] (a body hitting the
water: plunge), ripple?: true, color? }` — seen end-on down the lock: deck boards, the timber gate faces with beams and the mitre post,
dark water below. One person wide: walkers at feet y = y, x in [x0 + 20, x1 − 20]. **A body dropping off**: the actor (`offWalk:
true`) after the blow (strike with `down: false`) `{ t, go: { to: [x, water + 5], gait: "jump", arc: 10, dur: 0.4, land: false } }` +
`{ t: t + 0.4, sink: { depth: 0.1, edge: "water", to: 1, dur: 0.5 } }` + a `drops` entry at t + 0.4. The herd behind = a crowd on the
far towpath + 2–3 actors feeding onto the walkway one at a time. Demo `d12_lock_gate`.

### Kingsford's walls (code text, never painted by Muse)
- `wall_paint` `{ quad: [tl, tr, br, bl] (the wall area), text ("THE KNIGHT WILL SAVE US"), color? ("#f1ede2"; red "#c8322b"), font?,
  fill? (0.86: letter height ÷ quad height), align?, at?, dur? (s to paint left → right; 0 = already there), drips? (true), alpha? }` —
  every letter on the quad's own perspective, squeezed into its slot (any font), a dry-brush second coat, paint drips.
- `mural_helmet` `{ x, y (the painted face's centre), r (head radius px), face? (1 / −1 profile, 0 front), rot?, color?, visor?, at?,
  dur? }` — the black motorcycle helmet painted over a mural's face (visor band, a glint, drips). The murals themselves (sword in a
  stone, figure with the right hand on the hilt, left foot forward) are painted on the plate by Muse WITHOUT text.
- `banner` `{ x, y (top bar middle), w, h, art? ("sword_stone" | "none"), cloth?, ink?, stone?, sway?, ropes? }` — the cloth on the
  cathedral tower, rippling (more at the bottom), the sword-in-a-stone emblem painted on it.

Not done in this pass: a front view of the Walker; a flatter "slid" landing (the rigid fall keeps the raised back leg); the lift's grey
hands are fingers on the leaf edges only (an arm reaching through needs an actor); the cradle cable never snaps (it holds, as in the
script).

## Engine pass (H2-E027 set pieces)

2026-11-03, F1 driver (Elmport Motor Hall, the Corkscrew shutter, the Roof Ring, Ridge Park). Code: ONE block in `channel/h2/stage.js`
between `// ==== H2-E027 SET PIECES BEGIN` / `END` (all additive; the crowd behaviors hook in through `H2_E025.mount` → `C._e25`, chained,
only on crowds that use them). Test shots: `episodes/H2-E027_f1-driver_zombie/h2/_demo/setpiece_demo.json` (16 shots on borrowed plates
under alias ids + flat demo plates; E025 stand-in cast, `kaya` = Nina): `node episodes/H2-E027_f1-driver_zombie/h2/_demo/preview_demo.mjs
--file setpiece_demo.json --tag x [--shots d05_shutter_down] [--at 0.2,0.6]` → `_demo/preview/<tag>/snaps/`; `--validate` = engine run at
13 times, no browser. Contact sheets: `_demo/preview/setpieces1…4/snaps/`. `s` = px per rig unit (a person = 100 units, 1 m ≈ 57) —
default the plate scale at the object's foot y. Already in the engine and used as-is: `precip { kind: "rain", sheet: true }` (storm +
splashes), `lightning`, `glint`, `glow { code }`, `rolldoor { door }`, `hand_chain`, `screen`, `phone_ui`, crowd `lie` / `rise` / `kill`,
`plunge`, `ringwaves`, `vehicle` lights / beacon (the cars agent owns `VEH.roadster/rally/saloon/rocket`, `far_lights`, `dashboard`, hazards).

### Objects
- **`start_lights`** `{ x, y (middle of the bar's top), w? (px, 560; 60–90 = far), times?: [t1…t5] | at? + step? (1.0) | lit?: n, out?: t,
  gantry?: true | { x0, x1, ground, color } | false (the plate paints it), glow?: true }` — black bar, five black pods, two red lamps each
  (dark red glass off; white-hot core + halo on), a red wash under it; the steel truss gantry on two lattice legs. `OBJ.start_lights.lit(o, t)`.
- **`tyre_wall`** `{ x0, x1, y (ground under the front row), s?, rows? (4 ≈ 0.85 m), back?: true (a darker second row), tilt? (0.3), belt?:
  "#c8322b" (a plain band across the middle — no text, no stripes), hit?: { at, x, dir? (±1), force? (1), spill? }, shake?, z? }` — stacks of
  black tyres (tread grooves, top ring with its hole). `hit`: near stacks shove back and spring, top tyres fly on arcs, bounce once, roll
  and lie flat; dust + rubber bits. Sorted with the actors at y.
- **`tyre_rack`** `{ x, y, s?, w? (m, 1.2), tiers? (2), n? (3), view?: "front" (treads) | "end" (rings), tilt? (deg | keys: jammed at a
  slant), shake?, face?, color? }` — steel square-tube rack with tyres. Points `top`, `foot`.
- **`rain_tarp`** `{ x0, x1, y, s?, h? (m, 1.05), depth? (m, 1.8), color? ("#2f6fa8"), fill?: [[t, 0..1]], rain?: true, spill?: t, sag? }` —
  a tarp on two end-on tyre racks, 3/4 from above: it sags, the grey pool grows, rain rings on it, `spill` = a stream off the front lip.
  Points `low` (pool), `lip`.
- **`drain_cover`** `{ x, y, w? (px, 70), persp? (0.34), quad?, bars? (7), wet?, glint?: t | [t…] | true, mark?: true (a chalk tick: your
  braking marker) }` — on the ground, behind the actors.
- **`shutter`** `{ quad: [tl, tr, br, bl] | door (plates_meta door → its quad), open: [[t, 0..1]] (1 up, 0 down — as rolldoor), paint?: true
  | false (only the panel + marks over a plate `rolldoor { door }` with the same `open`), hood?: true (the drum box), color?, panel?: { u,
  v (0.42: its middle above the bottom rail ÷ the height), w, h } | false, behind?: { n (3), at?, sit?: t (faces sink: Day 23), lit? },
  hammer?: [[t0, t1]], rate? (6), shake?: [[t, dur, amp]], z? }` — slats with lit edges, side guides, bottom rail with a rubber lip; the
  small glass panel rides on the curtain with grey dead faces + palms pressed to it; `hammer` = jolts, a bulge and bang marks + dents
  on the curtain. Points `panel`, `bottom`, `switch` (just right of the opening).
- **`thuds`** `{ area | points, hammer?: [[t0, t1]], times?: [t…], rate? (5), size? (26), dents? }` — fists on any door / car window.
- **`chain_winch`** `{ x, y (gearbox), bottom (loop bottom ≈ waist), s?, wind?: [[t0, t1, dir]] (dir 1 = shutter up), speed? (90), side? }`
  — wall gearbox (bolts, big gear + pinion turning, shaft up) + the `hand_chain` loop. `grip: { obj: "<id>", hand }` → the front strand.
- **`floodlights`** `{ heads: [[x, y]…] | x, y, n, gap, ground? (poles), size? (58), aim?: [x, y] | angle?, len? (620), spread? (30), lit?,
  keys?: [[t, 0|1]], flashes?: { at, n (5), on (0.3), off (0.3) }, pool?, haze? (0.2) }` — steel heads on poles, soft cones + pools.
- **`blink_lights`** `{ points: [[x, y, color?]…], color? (amber), rate? (1.5), duty?, size? (12), pattern?: together | alternate | alarm |
  chase, ring?: [x, y] }` · **`car_alarm`** = the same, pattern alarm + sound arcs (ring defaults above the points).
- **`launch_film`** (F1 story; the rally story uses `launch_screen`, section "H2-E027 v03 opening") `{ quad: [tl, tr, bl], h? (225), at?, t0?, loop? (9), scene?: "cut" | "wide" | "close", text?, textAt?: [t…], textPos?:
  "left" | "bottom", glow? (0.16), flicker?, off?: t }` — the giant screen: dark hill circuit with a white single-seater running its lap
  (red light trail, headlight cone), then the close side-on pass over a streaking track; "Tonight. / Ridge Park. / Two a.m." in League
  Gothic, one line after another. No logos, no numbers on the car.
- **`mirror_flash`** `{ x, y | follow: actor (+ hand, dx, dy), to?: [x, y], n? (5), at, on? (0.35), off? (0.35), times?, size? (46),
  mirror?: "wing" | "hand" | false, angle? }` — star + halo at the glass, a beam with sparkles to `to`. **`window_flash`** `{ x, y, w?
  (18), h? (13), n, at, on, off, times?, color?, halo? (70), board?: { at, dir } }` — the far window answering; the board drops first.
- **`laser_measure`** `{ from: [x, y] | { actor, hand }, to: [x, y] | { obj, pt }, at, until?, readout?: "20.4 m", panel?: [x, y], count?:
  true (digits roll 0.6 s), sweep?: [[t, [x, y]]…], color?, w?, dot?, size? }` — beam + glow, pulsing dot, red-digit display. The rig
  draws the measure prop; this draws only the light.
- **`bell_ring`** `{ x, y | follow (+ from: hand | head, hand), rings?: [t…] | ring?: [[t0, t1]], rate? (4), size?, color? }` — ringing marks.
- **`sound_unit`** `{ socket: [x, y], to: [x, y] | { actor, hand }, pull?: { at, dur (0.55) }, s?, size? (8), wire? }` — the black box
  sits in the socket, comes out on the yank (spark) and dangles under the hand on its wire.
- **`wet_sheen`** `{ area, lights?: [[x, y, color?]…], ripples? (40), alpha? (0.55) }` — shimmering light columns + rain rings on wet ground.
- **`skylight`** `{ quad, cols? (4), rows? (3), bar? (10), sheen?, dirt?, rain? }` — glazing bars + glass shine in front of a view down.

_From: Engine pass (H2-E027 set pieces)_

### Recipes per story beat
- **Day 0 launch**: `launch_film` on the giant screen quad (the plate paints a dark screen) + `glow` spill on the stage; the start of the
  flight = the cars agent's Roadster. **Day 0 20:06 shutter**: `shutter { quad, open: [[0, 0.6], [1.8, 0.08]] }` coming down as the car
  passes under (the car's roof at the bottom rail), then `hammer: [[t, end]]` + `fx.shake` none (owner: no shake on blows) + the fists SFX;
  Nina at point `switch`. **Spin into the tyre wall**: `tyre_wall { hit: { at, x, dir } }` + the car's `moves` ending at x; `fx.shake` ≤ 6
  on the impact is a world event (allowed).
- **Day 7 rack**: `tyre_rack { tilt: 10–15, shake }` against the Roadster's wheel; **Day 9 track walk**: `drain_cover { mark: true }` +
  the plate's missing barrier; **Day 11 floodlights**: `floodlights { flashes: { at, n: 5 } }` + boulevard crowd `look: [{ at, to: "up" }]`.
- **Day 13 jump measure**: `laser_measure { from: { actor: "nina", hand: 1 }, to, readout: "20.4 m" }`; **Day 15 blackout**: `plate_fade`.
- **Day 21 skylight**: `skylight` over the hall plate + one `glow` on the silver car. **Day 23**: shutter `behind: { sit: t }` close-up;
  the ramp dead `phases: [{ at, behavior: "sit_down", order: "left" }]`; slumped later = `behavior: "slump"`.
- **Day 25 / 30 tarp**: `rain_tarp { fill: [[0, 0.2], [dur, 1]], rain: true }` (+ `spill` when it brims). **Day 27 alarm**: `car_alarm`
  on the show car's lamps (+ `ring`), the standing dead `move` to it, the lying ones stay `lie`.
- **Day 30 storm + mass kill**: `precip { kind: "rain", sheet: true }` + `lightning` + `wet_sheen { lights }`; at the shutter you on the
  `chain_winch { wind }` (grip), the shutter `open` rising, then the ramp crowd `behavior: "slump"` → `{ at, behavior: "sit_up" }` →
  `{ at, behavior: "rise" }` → `move`. The north turn: the rally car stopped one car-length short, `drain_cover { glint }` behind it, two
  `pour_edge` crowds (near: `edge` = the missing-barrier x, `clip: false` side-on; far: small `scale`, `clip: true` from the track view)
  with `dur` ≈ 10 s across the shots (`at` negative in later shots to keep the line running).
- **Day 47 bell**: `bell_ring { follow: "courier", ring: [[t0, t1]] }`, then nothing (the bell stops). **Day 33 sound unit**: `sound_unit
  { socket (dashboard hole), to: { actor: "nina", hand: 1 }, pull: { at } }`. **Day 37 hazards**: cars agent (`blink_lights` for any
  painted car). **Day 60**: `mirror_flash { follow: "you", mirror: false (rig prop) | "wing", to: tower window, n: 5 }`, then
  `window_flash { x, y, board: { at }, at, n: 5 }`; Leo's hand bell = `bell_ring`; 02:00 `start_lights { times, out }` on the gantry.

Not done in this pass: a missing-barrier gap object (paint it); the shutter's curtain is code-drawn (over a painted shutter use `paint:
false` + `rolldoor { door }`); `pour_edge` runners are side-view figures (a head-on view toward the camera reads as side profiles).

## Engine pass (H2-E026 wk3) — figures in a memory flash
- `stage.flash[k].actors = [{ who (cast id@variant | "g<seed>" | "generic"), x, y (the FLASH plate's coordinates), face?, view?:
  "back" | "front", pose? (name or pose object) | cycle?: { name, rate?, phase? }, pound?: true | deg (raised arms rock: fists on a
  shutter), expr?, look?: [x, y], prop?, s? }]` — figures drawn on that flash's plate at its own ground scale, inside the flash (the
  `look: "memory"` sepia applies to them), following the flash camera; they breathe and blink, no steps. A flash without `actors` is
  unchanged. Example sh_s10_015 (Day 0 Hall One: guests hammering the back shutter, the woman in green turning to camera).

## Engine pass (H2-E029 set pieces) — rope descent, water, the stair core, the charge, the scope, the fountain
Block `// ===== H2-E029 set pieces =====` in `stage.js` (+ poses / items in rig.js `// ===== H2-E029 cast items =====`). All additive.
Demos (part B): `episodes/H2-E029_assassin_zombie/h2/_demo/sp_*.json` on the demo stage `sp_stage_ep` —
`node episodes/H2-E029_assassin_zombie/h2/_demo/sp_run.mjs strip --file sp_rope_demo.json --shots sp_rope_drop` (9-sample strip →
`_demo/sp_strip_<shot>.jpg`), `… preview --file … --tag x`, `… validate --file …`. Look at the strips before copying a recipe.

### B1 — the rope (Day 0 descent, Day 31 down the glass)
- **`rope_drop`** = the rope AND its rider's seat. `{ type: "rope_drop", id, top: [x, y] (the rail it is clipped to; may be above the
  frame), x? (the hanging line; default top x), y: [[t, hipY, ease?], …] | number (the rider's HIP on the stage; ease of the move that
  starts at that key: "in" = faster and faster, "out" = slowing into a stop, "inOut" default, "none"), s? (rider px/unit; give it on a
  plate with no ground — 1.0–1.3 for a medium descent), face? (1), spin?: turns/s | [[t, turns]] (slow turn round the rope: side →
  front → side the other way → back; KEY IT TO A WHOLE NUMBER AT A BRAKE), brake?: [t, …] (stop with a bounce: 0.35 m stretch, two
  damped bounces, pose rope_brake for 0.7 s), bounce? (px), swing?: [{ at, dur? (1.6), out? (px away from the wall, 170), kick?: {
  win?: [x0, y0, x1, y1] (the pane → a glass_burst at at + dur), from? ([x, y] the struck point; put it on the OUTSIDE edge so the
  crumbs fly in), in? (px past the glass, 150), hide?: true, n?, fall?, ground? } }], wall? (1 = the glass is on the +x side), tail?
  (240 px of free rope below the brake hand), color? (#1c1d20), w?, streaks?: true (speed lines past ~300 px/s), run?: [[t, px,
  ease?]] (distance dropped "off screen": a tower_face scrolls with it), until }`.
  Rider: `{ who: "you", ride: "<id>", seat: "rider", x, y }` (x / y unused while riding). The rope picks the pose: rope_drop /
  rope_drop_front / rope_drop_back by the spin, rope_brake after a brake, rope_tuck (swinging out), rope_kick (the feet forward into
  the glass); the body hangs along the rope (rotated about the HIP) with a small idle sway. The actor's own `pose` steps override (a
  pistol aim while hanging = engine A's `arm1`). The rope threads anchor → guide hand → steel descender at the hip → brake hand → a
  swaying tail. `rideOn: [[t0, t1]]` hands the actor back (it then stands where its own x / y / steps say). Point `{ obj: id, pt:
  "top" }` = the anchor, any other name = the hip.
- **Keying the descent** (the "fast and high" drop, `sp_rope_drop`): keep the rider roughly still on screen (`y` changes ~50 px) and
  move the WORLD: `run: [[0, 0], [0.4, 0, "in"], [1.4, 900, "none"], [3.0, 3300, "out"], [3.8, 3500]]` + `tower_face { view: "side",
  scroll: { rope: "<id>" } }` → the balconies stream up past the boots at ~1300 px/s, speed lines on; `spin: [[0, 0], [3.4, 1]]`;
  `brake: [3.7]` = the squeeze on the descender. Camera close (zoom 1.6–1.8 on the rider). A drop where the rider crosses the frame
  instead: key `y` with ease "in" (`sp_rope_blast`).
- **Kick-in** (`sp_rope_kick`): hang the rope 60–80 px out from the glass (the feet reach it in rope_kick), `swing: [{ at, dur: 1.6,
  out: 230, kick: { win: [the pane — edge-on in a side view], from: [outside edge x, feet y] } }]` → out (tucked), back legs-first,
  the glass bursts at at + dur, the rider goes in and hides 0.3 s later; the rope then hangs free, swaying. Inside the room next shot
  (`sp_room_land`): `glass_burst` on the window at 0.1 s (from the outer edge), the actor `show` + `go: { to: bed, gait: "jump", dur:
  0.5, arc: 50, pose: "rope_kick", land: false }`, then `go: { to, dur: 1.2, cycle: "breakfall", rate: 0.8 }` across the bed.
- **`tower_face`** — a code glass facade over the plate (back layer, clipped to its box): `{ type: "tower_face", x0, x1, y0? (0), y1?
  (1080), view?: "front" (the face toward the camera: storeys of panes + balcony fronts) | "side" (the corner: the side face as glass,
  balcony slabs + glass side panels + rails jutting LEFT of x0), floor? (storey px, 150), bay? (pane px), depth? (balcony px),
  scroll?: [[t, px]] | { rope: id, k? } (px slid UP), lit? (0.3 warm-lit panes), color?, glass?, slab?, balcony?: false, skip?:
  [storey indices] (no balcony there — a bare stretch for a kick-in), blown?: { floor, at } (that storey black and burnt), smash?: [{
  box, at }] (panes gone: a dark hole), seed? }`. Storey index = the row counted from the top at scroll 0 (row k spans y0 + (k − 1) ×
  floor … y0 + k × floor).
- **`facade_blast`** — a storey blowing out (the suite blast seen from the rope, `sp_rope_blast`): `{ type: "facade_blast", box: [x0,
  y0, x1, y1] (the storey's window band), at, n? (70 glass shards), fall? (900 px), spread? (260 px/s), toward?: true (seen from
  below: the shards grow as they fall at you), fire?: true, smoke?: true, char?: true, size? (fireball scale), seed? }` — a flash along
  the band, fireballs bursting out of the windows and cooling to smoke, big tumbling glinting shards raining past the rider, lasting
  flames in the openings + smoke columns. Pair: `tower_face.blown` on the same storey (at + 0.05), `fx.shake` 0.6 s / 9 px (a big
  world event), `fx.flash`, sfx `city-boom-roll` + a new `glass-shards-rain` (h2-merge generates it), `rope-creak` for the rope.

### B2 — water (Day 45 lower town + the bus roof, Day 49 the underpass)
(Water pass, motion 43: one level over time for `wade` / `floodwater` / `float_debris` — `stage.water`, surface swimmers, `climb_out`, `tow`, `surface`, rain on figures — `guide/water.md`.)
- **The water line — two ways, both with `wade`**: (a) people WADING at different distances = each its own `sink: { depth, edge:
  "water" }` (chest 0.55, waist 0.45, knees 0.22) + `wade {}` → a foam ring where each body meets the water, two slow rings and a V
  wake when it moves (each ring sorts just in front of its own body); (b) one SURFACE LINE against a wall / a bus / a ladder = `wade {
  water: y }` → every actor and crowd member whose feet are below y is cut EXACTLY at y (no sink keys): a body climbing out rises out
  of it, one slipping back sinks into it, a swimmer with the line at the neck treads; an actor / crowd field `water: y` overrides the
  line for that one. Fields: `who?`, `crowds?: true | false | [i]`, `color?` (#e9e2cf foam on brown water; "#f2fbff" clear), `alpha?`,
  `wake?`, `rings?`.
- **`floodwater`** — an OPAQUE water band in front of code objects (a half-sunk bus, a car, a shop front): `{ type: "floodwater", y
  (surface), x0?, x1?, y1? (1080), color? (#6b5233 brown; "#2c3a3a" black), alpha?, z? (things sorting below z are hidden under it;
  default y1), ripples?: true }`. A flood painted on the plate needs no band — only code objects do.
- **Half-sunk bus** (`sp_bus`): `vehicle { kind: "bus", s: 1.6, y: 1000 }` + `floodwater { y: 850, z: 1010 }` (window level) + `wade {
  water: 850 }`; people on the roof = `stage.grounds: [{ id: "roof", area: [bus x0, roofY − 12, bus x1, roofY + 12], ground: [[roofY,
  100 × s], [roofY + 1, 100 × s]] }]` (roofY = bus y − 158 × s) + actor `ground: "roof"` (or `ride: "<bus id>", seat: "roof" | "roof2"`).
  The dead clawing up the side facing you: actor `z` above the band (1030), fixed `s`, `offWalk`, `go: { to: [x, roofY + 70], dur,
  cycle: "z_climb_back", rate: 1.6 }` (seen from behind; at an END of the bus seen side-on: `z_climb_side`); knocked off: `pose:
  "z_slip"` + `go: { to: [x, below the line], dur: 0.55, ease: "in" }` + `plunge { x, y: the line, at: + 0.25 }`. Into the water to the
  neck: `go … gait "jump", pose "z_slip"` to feet = line + 0.86 × figure height, `z` above the band, `plunge`, then `cycle: { name:
  "tread", rate: 1.4 }`. (A knife blow from the roof = engine A's strike on the climber.)
- **`float_debris`** — things floating: `{ type: "float_debris", items: [{ kind: "bin" | "suitcase" | "sign" | "crate" | "tyre" | "bag"
  | "plank" | "ball", x, y (the water line under it), s?, color?, drift? (px/s), rot?, spin?, at? }], s?, drift? (12), bob? (4), foam? }`
  — bobbing, rocking, drifting, cut at the line, a foam ring. Shop signs are plain boards (NO text). (`wheelie_bin`, E027, still works.)
- **Underwater** (`sp_under`): **`underwater`** `{ type: "underwater", color? (#123228), alpha? (0.55 murk over the plate), haze? (0.16
  over the figures), surface?: y (the bright rippling underside; omit when off frame), shafts? (5), particles? (60), bubbles?: true |
  [actor keys] (a wobbling stream from each mouth; default every human), rate? (2.2/s), burst?: [[actor, t], …] (a big cough of
  bubbles — "your lungs burn"), at, until }`. Swimmers: poses `dive` (head-first, angled down) and `swim_under` (streamline) + cycle
  `swim_under` (breaststroke: the arms sweep, frog kick) — drawn LYING along the swim and lifted so the actor's **y = the hip line**;
  fixed `s`, `offWalk`; move with `go: { to, dur, cycle: "swim_under", rate: 0.9–1.2, pose: "swim_under" }`; face −1 swims left.
- **`grille`** `{ type: "grille", box: [x0, y0, x1, y1], bars? (9), rails? (3), color? (#59606a), rust?, snag?: { actor, at (caught),
  cut? (t), bar? (x), point? ("back"), color? (default the actor's jacket colour) } }` — round steel bars, rails, bolts, rust; the snag
  = a stretched twist of the jacket from the bar to the actor's back (put `struggle` on the actor: he is held); at `cut` the jacket
  stays on the bar, limp, swaying. At `cut` swap the actor to a no-jacket variant (two actor copies: `hide` the old one, `show` the
  `you@nojacket` copy at the same place) and swim away. Jade with the knife: prop `combat_knife`, swimming in with `swim_under`.

### B3 — the stair core (the Day 30 mass kill)
- **`stair_core`** `{ type: "stair_core", id, x0, x1 (the inner walls), y0 (the floor line of landing 0, the lowest shown), storey? (220
  px), levels? (5), start? ("left": landing 0's side; then they alternate), landing? (px), slab?, risers? (16), wall? (46), s? (figure
  px/unit; default storey ÷ 171 = a 3 m storey), color?, back?, rail?, door?, doors?: true (plain steel doors, NO numbers), lamps?: true,
  below?: true, above?: true, drop?: { at, from, to, slabs? (3), blast?: [x, y] (the charge's explosion, clipped to the shaft),
  blastSize?, pile? (y), dust? (4.5 s), size? (dust scale) }, seed? }` — a section through the core: back wall, cut side walls with the
  floor slabs, one flight per storey zig-zagging between landings (sawtooth treads, a far-side steel rail), a door + bulkhead lamp on
  each landing. `drop`: flights `from … to − 1` and the landings between break (the ones nearest the blast first, 0.06–0.5 s), each into
  `slabs` pieces that fall with gravity (9.8 m/s² at the figure scale), turning, onto a rubble mound on landing `from`; the dead on them
  fall WITH their slab, tumble off (z_slip) and fade into the dust just before landing; a huge dust cloud billows up the shaft (clipped
  to it) and settles after `dust` s; landings `from` and `to` keep broken stubs; everything above `to` stays.
- **The dead on the stair**: a crowd `{ kind: "zombie", n (≤ 30; stack 2–3 crowds for "hundreds"), area: [any — required, ignored],
  on: "<core id>", flights?: [i, …] (default all), u?: [0.04, 0.72] (where on each flight), climb?: px/s (they shamble up, turning at
  each landing), climbAt?, face?: "down" }` — the core places, poses and sorts them; after the drop the ones below stop at the broken
  landing and stand. Actors: `ride: "<core id>", seat: "f<i>:<u>"` (on flight i, facing up it; `rideFace: -1` = down) or `"l<i>:<u>"`
  (landing i, u 0 = the wall … 1 = the stair edge); they fall with their slab too. Point `{ obj: "<core id>", pt: "l3" }` = landing 3.
- Recipe `sp_core_drop`: x0 520, x1 1400, y0 1010, storey 200, levels 5; crowds on flights [0, 1, 2] and [2, 3], climb 22; you on
  `l4:0.35`; `drop: { at: 2.4, from: 1, to: 4, blast: [640, 588], dust: 3.2 }`; `fx.shake [[2.4, 1.6, 14]]` (a collapse: shake is
  allowed), `fx.flash`; sfx `quarry-blast-boom` / `bridge-collapse` (+ a new `stair-collapse-roar`), then silence (the scene bed cut). Camera wide (the whole core); a
  second shot closer on the falling flights (zoom 1.6 on the blast landing, at → at + 1.2 s).
- **`door_dust`** — dust jetting under every door along a corridor (`sp_corridor_dust`): `{ type: "door_dust", doors: [[x, floor y,
  door width], …], at, dur? (3), reach? (240 px), dir? (1 = toward the camera | [dx, dy]), stagger? (0.08), color?, n? (12 puffs),
  height? (60) }` — low flat puffs shooting out of each gap and rolling over the carpet, a pale line in the gap. Pair `fx.shake` 1.2 s.

### B4 — the charge
- Prop **`charge`** (rig): a small black block the size of a phone held flat, one tiny red light, no text: `{ type: "charge", light?:
  false, blink?: true }`. Pose **`slide_send`**: crouched low, the hand swept forward along the floor.
- **`slide_prop`** `{ type: "slide_prop", prop? ("charge"), from: { actor, hand? (1) } | [x, y], to: [x, y] (on the floor), at, dur?
  (0.9), spin? (deg it turns flat on the floor, seen side-on as the block narrowing and widening; 200), scale?, s?, light? / blink?,
  until }` — leaves the hand at `at` (the hand's place AT that time), drops, skids slowing (ease out), wobbles, a scuff of carpet dust,
  lies there. Recipe `sp_charge`: actor `prop: "charge"`, pose crouch → `slide_send` at 0.7 → `prop: null` at 1.0; `slide_prop { from: {
  actor: "you" }, to: [door x, floor y], at: 1.0, until: <the blast> }`; the blast = `explosion` at the charge + `glass_burst` on the
  windows + `fx.shake` (a big world event).

### B5 — the scope (Day 60)
- **`sight_hud`** new fields (old shots unchanged): `style: "rifle"` (a rifle scope: black outside the circle, a soft dark edge inside,
  a thin black duplex crosshair with mil dots, no scales), `r?` (470), `color?: "white"` (a white reticle on a dark view), `sway?: px`
  (breathing: a slow figure-8, 4.2 s), `bpm?` | `beats?: [t…]` (heartbeat nudges: lub-dub), `beat?` (7 px), `hold?: [[t0, t1]]` (breath
  held out: the sway dies to 15 % in 0.8 s), `fire?: t` (a white flash, the view kicks up and settles, the reticle jolts). Sway / beats /
  fire move the CAMERA under the fixed scope (they work with the green tank style too).
- Recipe `sp_scope`: a plate of the far tower; the Duke `duke@dead` at the rail, small (s ≈ 0.34 at zoom 3.2 → the target small in the
  circle), `chain_ankle` to a ring; `sight_hud { style: "rifle", sway: 30, bpm: 72, hold: [[2.6, 9]], fire: 5.0 }`; the hit = the Duke's
  `down: "back"` at fire + 0.05. "Breathe out, wait for the gap" = the hold; key `beats` so the fire time falls between two of them.

### B6 — the plaza fountain
- **`fountain`** `{ type: "fountain", x, y (the pool centre on the water), rx, ry? (rx × 0.3; a high view ≈ 0.6), rim?, jets? (12 round
  the ring), centre?: true, h? (the tallest jet px), bpm? (118), show?: [[t, "wave" | "chase" | "pulse" | "burst" | "rise"]] (default: a
  new pattern every 8 beats), lights?: true, colors?, off?: t (the show stops: jets fall in 0.6 s, lights out in 0.4 s, the water
  settles — the Day 15 blackout), still?: true (flat water, no show), green?: true (still green water with scum — Day 31), water?,
  stone?, z?, seed? }` — stone ring, lit water, coloured glows under each jet, tapered jets with droplet crowns rising and falling to
  the beat. It sorts as TWO layers (back rim + water + far jets / front lip + near jets), so people in the pool stand between: give
  them `sink: { depth: 0.18–0.25, edge: "water" }` + `wade {}` (the Day 31 dead up to their knees: crowd `behavior: "still"`). From
  the rope (a [WIDE] high view) use a small rx, `ry ≈ 0.55 × rx`, `h ≈ rx`. Recipes `sp_fountain_show`, `sp_fountain_off`,
  `sp_fountain_green` (`sp_misc_demo.json`).

### Limits (part B)
- `rope_drop` spin is 4 discrete views (side / front / side / back), not a smooth turn; the kick-in reads best in a SIDE view of the
  facade (the pane edge-on). The descender is drawn in front of the rider (the rope is in the front layer).
- `stair_core` is a stylized single-flight zig-zag (no depth between flights): bodies near the top of a flight overlap the flight
  above (drawn in front of it) — keep `u` ≤ 0.72. The rubble always comes to rest on landing `from` (or `pile`).
- `wade { water }` cuts horizontally in the figure's own frame: a figure rotated by its pose (lying, swimming) is cut along its axis.
- The scope's sway is a camera move: the plate needs room round the target (the camera stops at the plate edge).

## H2-E027 v03 rally set pieces (2026-11-06)

Code: `channel/h2/stage.js` block `===== H2-E027 v03 rally set pieces =====` (before `window.H2Stage`). Demo shots d08–d12 in
`episodes/H2-E027_rally-driver_zombie/h2/_demo/v03_demo.json` (previewer: guide/cars.md "H2-E027 v03 rally cars").
- **`track_blocks`** `{ x, y (floor line, centre of the stack), s?, n? (3 per row), rows? (2), w? (110 units ≈ 2 m), h? (44 ≈ 0.8 m), gap?
  (2), stagger? (true), end?: true (end-on jersey profile, w 60), color? (#a9a69e), jolt?: [[t0, t1]] (shuddering under blows from
  behind: blocks jump, dust from the joints), push?: [[t, px]] (the stack slides, + = right: the Link door creeping it back / the forklift
  shoving it), lean?: [[t, deg]] (top row tips), z? }` — concrete track blocks: the Link door barricade ("two high"), the Arena track edge.
  Back layer by default (behind actors); `layer: "actors"` + `z` to sort with them.
- **`fireworks`** `{ bursts?: [{ x, y, at, r? (110 px), color?, kind?: "peony" | "willow" | "ring", n? }], auto?: { area: [x0, y0, x1, y1],
  from?, to?, rate? (1/s), r?, colors? }, rise? (true: a trail climbs 0.7 s first), base? (trail start y), water?: y (glow + shimmer on
  the water under each burst), glow? (true), z? }` — the launch-show barge over the basin (Day 0): streaking sparks that fall and
  twinkle out, a soft flash halo. No smoke.
- **`ext_blast`** `{ follow: actor (+ hand? 1, dx?, dy?) | x, y, to?: [x, y] (default ≈ 2.6 figure heights ahead at chest height),
  spray?: [[t0, t1]] (default [[at, at + 1.2]]), size?, color? }` — Otto's fire-extinguisher blast: a white jet widening from the nozzle,
  puffs racing along it, a cloud at the far end that lingers ~1.6 s after each burst; drawn in FRONT of actors (`front: false` behind).
  Hold the `fire_extinguisher` prop with `point`; the dead in the cloud reel back blind (`stagger`, `hands_to_face`).
  **Motion 32 replaces this handling** (nozzle in the free hand, the jet bursting on the body, `empty`, `target`): `guide/extinguisher.md`.
- **`sight_hud` `style: "spyglass"`** `{ r? (430), cx?, cy?, ring? (true: thin brass rim), tint? (true: faint warm cast), sway?, beats?,
  hold? }` — the keeper's telescope POV ("Gull Fort through the telescope"): black outside a round view with a soft dark edge, no
  reticle, no text; the camera (`cam` on the far plate, zoom ≈ 2–2.6) moves under it with `sway`.
- Existing pieces this story uses: `barrier` (stage-front crowd barrier: `lean` / `push`; "folds flat" = `lean` toward ±85), `mirror_flash`
  (Day 60, `mirror: "wing"`), `window_flash` (the tower answering five times), `glass_crack` / `thuds` (fists on the Link glass),
  `chain_winch` (loading door), `floodwater` / `water` (the ford), `gunfire` + `bullet_hit` (the Toll), `smoke` (burnt barge).

## H2-E027 v03 opening — the launch-stage LED wall (2026-11-07)

Code: `channel/h2/stage.js` block `// ── H2-E027 v03 opening: launch_screen ──` (after "H2-E027 fixes END"). Replaces `launch_film` for the
rally story (the F1 hill-circuit film does not fit it). Plate `launch_stage_v2_dusk`: the wall is small on the LEFT, `screens.giant_screen`
= `[[241, 558], [575, 561], [240, 740]]` (h 218). Demo shots op01–op03 in `episodes/H2-E027_rally-driver_zombie/h2/_demo/opening_demo.json`.
- **`launch_screen`** `{ quad: [tl, tr, bl] (the screen's corners on the plate, as `screen`), h? (local height of a 400-wide picture, 225),
  at? (film time 0 = the shot's `at`; negative = already running), phases?: [[t, "show" | "glitch" | "static" | "off"], …] (default "show";
  before the first phase = off), lines?: [[t, "TEXT"], …] (default `[[at + 1, "TONIGHT."], [at + 2, "ONE FLIGHT."]]`: League Gothic,
  white with a soft blue glow, fading in one by one; the last TWO stay, older on top), loop? (9 s: one glide of the car), glow? (0.22: the
  wall's light spilling round it), seed? }` — an LED video wall: dark blue-black gradient, a blue horizon haze, a fine pixel grid, a slow
  diagonal light sweep. "show": a big glowing white Roadster silhouette (side view, no logo, no text on the car) glides slowly across on
  three flickering white thruster jets, wheels turning, a soft reflection line and a faint mirrored car under it, a sparkle trail behind.
  "glitch": horizontal tear bands (slices shifted sideways), RGB split of the car and the words, frozen-frame jumps, flicker, noise
  flashes. "static": grey noise bars + a rolling bar. "off": black glass with a faint diagonal glint. Everything clipped to the quad.
  Readable at the plate's 15 % adult scale (the words ≈ a quarter of the wall height). Story beats: the show under the countdown, `glitch`
  when the panic starts, `static` → `off` when the power goes.

## H2-E030 (unemployed × zombie, 2026-11-07, engine agent B)
`channel/h2/stage.js` block `===== H2-E030 set pieces (agent B) =====`. Demos (runner `B_run.mjs`, plates borrowed from E013 / E017 / E019 /
E028 / E029 in `_demo/B_stage_ep`): `episodes/H2-E030_unemployed_zombie/h2/_demo/B_cage.json`, `B_hatch.json`, `B_misc.json`.

### The roll-cage run (`roll_cage`) — the Day 27 mass kill
`{ type: "roll_cage", id, path: [[x, y] | [x, y, s]…], t0? (0), count? (1), gap? (1.1 s), queue? (px), v0? (30 u/s), acc? (120 u/s²),
plough? (4), pile? (40 u), tip? (55°), crowds? ([indexes]), crash? (46 u), coins? (true | n per cage, 70), shake? (4 px | false),
tear?: { actor, hand? (1), at? }, state?: "crushed", s?, scale?, color? (steel #9aa3ab), sack? (canvas #a39e91), face?, layer?,
view? (auto | "side" | "front" | "back" | yaw deg), persp? ([ox, oy]), falls? ([names] | { name: weight }) }`
- A steel roll cage on four castors (44 long × 40 wide × 108 u high ≈ 0.8 × 0.7 × 1.9 m): mesh on all four sides, open top, two
  shelves, packed with grey canvas coin sacks (tied necks). `path` = the ramp from where the cages stand, down and round into the tunnel
  (a smooth curve; a 3rd value per point = the plate scale there — use it on a ramp / stair whose height the floor `ground` does not
  cover, e.g. truck_tunnel_night `ramp_down`). Each cage gathers speed down it (`acc`; it never slows), rattles, sways, its castors spin,
  white speed lines trail it once it is fast.
- **The view follows the path (engine pass C, 2026-11-07):** the cage is a real 3D box whose long axis runs along the path heading on
  the ground — side view where the path crosses the frame, FRONT view where it comes straight at the camera (down a ramp toward the
  lens), back view going away, every angle between, blended as the curve turns. Faces turned away are drawn first (dark, dim mesh), then
  the floor, shelves and sacks (deepest first, tipped with the cage), then the near mesh and frame. The heading is read from the path on
  the screen with the plate slant `persp: [ox, oy]` (default ox = (960 − x) / 2400 toward the frame centre, oy 0.38 = how far a step
  into depth climbs the screen); `view` forces it (`"front"`, `"side"`, `"back"` or a yaw in degrees, 90 = at the camera). Size = the
  path point's 3rd value `s` (else the plate's ground) — give `s` on a ramp so it grows as it comes down. A jammed cage tips about its
  leading (one in three: trailing) bottom edge in 3D, slews round up to ±22° and buckles; in front view it tips toward the lens.
- Cage k leaves at `t0 + k × gap` (before that: cage 0 waits at the start; the others appear at their start time, or wait in line
  behind it with `queue: px`). The hero shoving each off = a `push` pose step at each start time near the path's start.
- **The kill:** every stage crowd member (`crowds` to limit) the cage reaches goes down — **each its own fall** (engine pass C: seeded
  per body, never the same fall twice in a row, like motion 8): `flat` = knocked flat along the travel (on its back when it faced the
  cage, face down when hit from behind), `thrown` = lifted and thrown ahead (only one that faced it), `under` = dragged down UNDER the
  cage (drawn behind it while it rolls over / once it has jammed on top), `spin` = clipped by a corner and spun aside, `knees`,
  `crumple`. A moving cage: mostly flat, then thrown / under (more thrown when fast); at the jam: crumple / flat / under / knees, flung
  out round the pile. `falls` limits or weights them (`["flat", "under"]` or `{ flat: 3, thrown: 1 }`). Every body: a dry puff on the
  chest at the hit, a small ground dust puff where it lands, then lying still, eyes closed — no gore. After `plough` bodies (or the path's end, or the cage ahead) it JAMS:
  tips over about its leading foot (`tip`°, a bounce), the mesh buckles, the sacks split, dust bursts out, the dead within `crash` u are
  killed and those out to 1.9 × `crash` knocked onto their backsides (they get up), a camera shake (`shake` px; false = none), and a
  `coins` spray of silver hail bounces out along the ramp. Later cages stop `pile` u short of the one before: **the pile grows back up the
  ramp** and blocks the tunnel mouth. Each cage sorts with the actors at its own ground y.
- `tear: { actor, hand }` = the last cage tears out of that hand (a white impact star at the fist, at the last start + 0.12 s; or `at`)
  — pair it with the actor's reaction (`hands_to_face`, `tremble`) and the body item / variant for the cut hand (agent A).
- **Aftermath** `state: "crushed"` = every cage already jammed, tipped and burst along the end of the path (no motion, no kills): the
  crushed cages blocking the tunnel mouth. Put the dead there as a crowd `flat` (lying still) and a `coin_carpet` round the pile.
- Recipe (Day 27): wide side view of the ramp (≤ 25 %), the hero at the top shoving (`push` steps on each `t0 + k × gap`), the packed
  dead in the tunnel facing up the ramp (`crowd` `move` toward its foot), `roll_cage` count 4–6, gap 1.0–1.2; SFX: steel cage rattle
  rising, crunch + coin cascade on each jam (`sfx-find.mjs coins`); cut to the head-on view (camera at the ramp foot, the cages
  coming AT the camera, growing) and then the aftermath close.

### Coins (`coins`, `coin_carpet`)
- `coins { x, y (the ground point under the burst), at, n? (60), dir? ([dx, dy] screen direction, or ±1), speed? (160 u/s), spread?
  (55°), h0? (40 u: start height), s?, scale?, size? (1), seed?, z?, layer? }` — silver discs flung out of a burst sack: they fly flipping
  and glinting, bounce three or four times lower each time, slide on and settle flat, a few twinkling on. Silver hail down a ramp = `dir`
  along the ramp, big `n`. The roll cage spawns one per jam (no need to add them).
- `coin_carpet { poly: [[x, y]…] | area: [x0, y0, x1, y1], tilt? (0.45: how flat the coins look — 0.3 a low eye, 0.6–0.7 a high
  view), density? (1), glints? (60), color? (#cfd4d8), alpha?, edge? (true: loose coins spill past the border), seed? }` — a field of
  overlapping silver coins sized by the plate's ground (smaller far off), soft brighter / duller drifts, a beaded rim, sun glints coming
  and going (never smaller than a few px: they read in a far view). Back layer: people stand on it — "thousands standing on a carpet of
  silver" = a plaza `coin_carpet` + a `still` / `move` crowd on it.

### Scaffold (`scaffold`, `scaffold_hatch`)
- `scaffold { x, y (ground line under the left standard), s?, bays? (3), bay? (137 u ≈ 2.4 m), lifts? (3), lift? (114 u ≈ 2 m), boards?:
  [lift numbers], net?: true (green debris netting), toe?, rail?, braces?, color? (tube), board?, z?, layer? }` — tube-and-fitting
  scaffold in elevation: standards, ledgers, couplers, facade braces, boards + toe boards, guard + mid rails. Lift n's deck top is at
  `y − n × lift × s`. Only when the plate cannot carry it (a code cut-away); painted scaffolds stay painted.
- `scaffold_hatch { x (the hinge end), y (the deck top), s?, w? (46 u), hinge?: "left" | "right", open: [t…] + shut: [t…] (each swing
  `dur`, 0.5 s) | open: [[t, 0..1]], max? (105°), ladder?: true | { down? (114 u), up? (57 u), lean? (8°) }, deck?: [x0, x1] (draw boards
  round the hole), lidColor?, board?, z?, layer? }` — the trap hatch in a board deck (side elevation): the lid swings up on its hinge and
  rests past upright; on `shut` it bangs down with a jolt and a dust tap. The climber = an actor with a fixed `s` + `offWalk`, `go` gait
  `climb_back` up the ladder to the deck y, then a walk / crouch on the deck (he passes the hole in front of the deck).

### The delivery app (`phone_ui` `app: "delivery"`)
`phone_ui { app: "delivery", order: { customer, dropoff, note?, fee?, label? ("NEW ORDER"), at? (default at + 0.5), timer? (30 s on the
countdown ring), buzz? (true) }, accept?: t, title? ("Rider"), status? ("Online"), time?, hold?: "left" | "right", x, y, w, at, front:
true }` — the green rider app: status bar + app bar with the online pill, a map strip (streets, river, the dashed route from the blue dot
to the red drop-off pin), the order card sliding up (label chip, fee, customer, drop-off with a pin, the note in a grey box) and a big
ACCEPT button with a countdown ring; the phone buzzes in short bursts until `accept` (button pressed → ACCEPTED ✓). Full-screen insert
= a big `w` (470) in the middle; in the hand = `hold` (the fist and thumb stay over the app). Text from the shot, English, short.
- **Engine pass D (2026-11-08):** each delivery phone's clip id now carries its shot + object index (`<shot id>o<k>`), so two delivery
  phones at the same x / y in one composition no longer clash (the second used to show the bare chat app). **Idle screen**: with no
  `order` (or before `order.at`) the app shows a waiting card instead of an empty "Customer" card — a pulsing green radar ring round a
  scooter-and-box glyph, "No orders yet", "Waiting for orders nearby…", a grey "Today · 0 deliveries" pill, and a pulse round the blue
  you-dot on the map; no route, pin or buzz. `idle: { title?, line?, sub? ("" = no pill) }` overrides the texts. `online: false` = the
  header switch off (grey, knob left, "Offline") and the card "You're offline" / "Go online to get orders", no pulse. With an `order`
  the idle card shows until the order card slides up over it. Demo `_demo/D_items.json` (`d_phone_idle`, `d_phone_order`,
  `d_phone_off`), sheet `_demo/D_items.jpg` / `D_close.jpg`.

### Arms through closing doors (`door_hands`)
`{ type: "door_hands", doors?: ["<plates_meta door>", "<door>"] | gap?: { x, y (floor), h (px), w: [[t, px]] }, n? (3), at?, until?,
pull?: t, side? (0 = alternate left / right when two doors: arms fan out through the gap; 1 / −1 one way), reach? (38 u), color?
(grey-green hands), grab? (clutch rate Hz, 1.6), s?, z? }` — bold black stick arms of the dead pushed out through the gap at different
heights, each with an ELBOW (engine pass C: two bones — upper arm out of the gap, elbow mostly hanging low, one in four up, forearm to
the wrist; the wrist lunges in and out so the elbow works) and a grey-green palm along the forearm with four two-joint fingers and a
thumb that open wide and clutch shut on each arm's own rhythm (they fly open when it is yanked back), wriggling; they fit only while the gap is wider than an arm and are squeezed as it narrows; `pull` yanks
them back through in 0.2 s (kicked, a slam). `doors` reads the two measured leaves (kind "slide" or "leaf") and their open keys from
the shot's `hinge` / `slidedoor` objects with those `door` names. Goods lift: the doors closing on the arms = both leaves keyed down to
≈ 0.2 (a hand's width on a leaf door), `shake` while jammed, the hero's `kick` at `pull`, then both to 0. (`lift_car` keeps its own
`grab` fingers.)

### Foil blanket (`foil_blanket`)
`{ type: "foil_blanket", actor, at?, until?, slide?: t, dur? (1.1), head?: true (over the face: a body under a sheet), color? (#c9ced3),
gold?: true }` — a crinkled silver emergency blanket draped over a LYING actor (neck or head to the feet, ≈ 0.2 m over the body), following
his joints every frame (a tremble shows through), creases + white highlights + a glint. `slide` = he sits up (give the actor `pose:
"sit_floor"` with `blend` 0.6–0.8 at about the same t): the blanket slips down off the chest to the legs, then slides off onto the floor
beside him as a crumpled heap.

## Engine pass (H2-E020 v05, 2026-11-07) — the lamp bar, the follow spot, studio fixes

Intern v05 (Day 0 platform, Day 7 lamp bar, the pole fights). Demo `episodes/H2-E020_intern_zombie/h2/_demo/e020v05_engine_demo.json`
(`node pipeline/h2/preview.mjs episodes/H2-E020_intern_zombie --file h2/_demo/e020v05_engine_demo.json --tag v05demo`). The pole /
clamp props: `cast-items.md` "H2-E020 v05"; their blows: `fight-matrix.md` "Pole and clamp families".

- **Object `lamp_bar`** — a long motorised bar of hanging black stage lamps on two steel cables from the grid: `{ type: "lamp_bar",
  id, x (centre), y: px | [[t, y]] (the bar's screen y; each key segment eases in / out like a motor), s? (figure scale at the bar's
  depth; or `sAt: y` = scaleAt of the plate at that y; default 1), len? (m, 4.5) | w? (px), top? (−60: where the cables go up into
  the grid), lamps? (6), lit?: 0..1 | [[t, v]] (lens glow + soft cones down; `cones: false`, `coneLen` 320), sway? (2), stop?: t | [t…]
  | [{ t, amp }] (a jolt — every key where it stops moving does this by itself: the bar swings and settles, the riders swing more),
  tilt?: deg | [[t, deg]], judder?: [[t0, t1]] (the motor running), clips?: [{ u (0..1 along the bar), len? (m, 1.3) }] (a black belt
  strap with a karabiner), crates?: [{ u, from: [x, y] (bottom centre while it sits on the pallet), hook: t (hooked on: lifted onto the
  bar in 0.4 s, then hangs on a sling under the lamps and rides with it), size? (m, 0.6), sling? (m, 0.75), kind?: "box" | "wrap"
  (shrink-wrapped tins), color? }], color?, layer? ("back" default = behind the actors; any other + `z` = sorted), z? }`.
  **Riders**: actor `ride: "<id>", seat: "clip:0"` = clipped by the belt to strap 0, hanging under the bar, legs free, swinging as a
  pendulum behind the bar (any pose: the pole poses work — give the rider a pose step at t 0, else it is `stand`); `seat: "hang:0"` =
  pose `harness_hang`, the waist at the strap end. Points `a`, `b` (ends), `u:0.4`, `clip:0` (the strap end), `crate:0`.
  Plates: `grid_down_lit` (steep view from the grid: `spots.bar_top` [1496, 200], `bar_low` [1496, 480] = 2 m over the pallet top
  [1496, 640]; s ≈ 0.95), `set_lit` (eye level: the bar comes down from above the frame top over the pallet [1512, 918], s ≈ 2.9 there
  — use `top: -60` and a `y` key from above the frame). Day 7 recipe: `y` keys down (Petra on the controls), `stop` jolt as it halts
  2 m over the pallet, You (`clip:0`) `pole_hook_down` → `pole_pull_down` ("you hook the shrink-wrap and tear it open"), pole kills
  down at the dead climbing the pallet (`pose: "auto"`: their heads are below his feet → the drops), crates `hook` at the pull, then
  `y` keys back up ("two crates on the bar, the bar flying back up"). Tins spilling = free `prop` objects `box_tins` with `go`.
- **Object `follow_spot`** — a big black follow spotlight on a tripod stand: `{ type: "follow_spot", x, y (the tripod's feet), s?,
  face? (1 = the lens toward +x), aim?: deg | [[t, deg]] (0 level along `face`, + down) | target?: [x, y] | [[t, [x, y]]] (aim at a
  stage point; eased), beam?: 0..1 | [[t, v]] (default 1 = on), len? (1400 px), spread? (4.5° half-angle), color?, pool?: true (a soft
  ellipse at `target`), flicker?: [[t0, t1]], clamp?: true | { off?: t (ripped free: gone, a torn chain stub left), side?: ±1, tug?:
  [t…] (yanked: it swings) }, z?, layer? }` — ≈ 1.45 m to the pivot, the body ≈ 1 m (front barrel, lens, iris knob, rear operator
  handle), sorted with the actors at its feet. Points `lens`, `handle` (`grip: { obj, hand }` = the operator's hand on it), `pivot`,
  `clamp`. The platform plates (`platform_side_*`, `bank_front_*`) have the spot PAINTED: there the object is only for the clamp
  (`clamp` alone over the painted stand: draw the object at the painted stand's feet, or use it on plates without a painted spot /
  for close-ups and aimed beams). Day 0: `clamp: { off: t, tug: [t − 0.15] }` + You `reach_forward` → `{ t, prop: { type:
  "light_clamp" } }` → `clamp_over` / auto strike at the dead at the ladder foot.
- **`seat_bank` seat colour**: `seat: "red"` = the red seats of the E020 plates (backs + cushions, lit and `lit: false`); a hex `seat`
  colours the backs only (+ new `seatHi` for the cushions); the default stays blue for every shot already built. **E020: always
  `seat: "red"`.**
- **`hand_chain` `wheel: false`** (documented before, now honoured): no code pulley wheel — for a PAINTED chain hoist. Day 60 on
  `gate_hoist_day`: `{ type: "hand_chain", x: 1015, top: 400, bottom: 700, wheel: false, haul: [[t0, t1, 1]] }` over the painted hand
  chain (strands x 1000–1118 from the hoist body, pull at x ≈ 1015, `spots.pull` [1015, 600]) + You `pose: "pull"` / hands IK on point
  `grip`; "the gate hangs from a hand chain hoist… you let go of the chain" = the haul stops, the chain hangs still (the hoist holds).
  The gate itself is off this plate (`gate_below` = the load chain's edge): show it rising on `gate_close_day` with its measured door.
- Checked, unchanged: `robot_cam`, VEH `ob_truck` (generator, lever, back doors, cable socket), prop `laptop` — fit the story as built.
- Known limits: `lamp_bar` is drawn flat (side-on) — fine on `grid_down_lit` and `set_lit`, no perspective foreshortening along the
  bar; the riders' belt strap ends at the hip (the figure hides the karabiner); a crate's tear / the shrink-wrap opening is not
  animated (spill tins with props). `follow_spot` has no painted-spot cut-out (the code spot is drawn over a painted one).


## Engine pass (H2-E032 commando, 2026-11-09, agent C) — barricade, night vision, camera grid, blasts

Code: `channel/h2/stage.js` block `// ---- H2-E032 engine pass C (vehicles + effects, 2026-11-09)`; the blown-span keys `land` / `truss` are
guarded lines inside the H2-E025 span code. Demos on `episodes/H2-E032_commando_zombie/h2/_demo/C_stage_ep` (runner `C_run.mjs`:
`preview | strip | validate --file …`): `C_barricade.json`, `C_nvg.json`, `C_cams.json`, `C_fx.json`, `C_span.json`; sheets
`_demo/C_bar*.jpg`, `C_nvg.jpg`, `C_cams*.jpg`, `C_fx*.jpg`, `C_span.jpg`.

### Barricade on a stair landing (`barricade`)
`{ type: "barricade", id, x, y (the foot of the stack on the landing, at the top of the flight), ground?: "<grounds id with a line>" |
line?: [[x, y], …] (the flight it falls down; any order — top = the smaller y), steps? (from the ground entry, else 12), dir? (±1, the
way the flight goes down; default from the line), s? (default the plate scale at x, y), size? (1 ≈ 2.5 m tall, 3 m wide), color? (desk
tops #cfc6b4), seed?, gap?: { at, dur? (0.9), to: [x, y] (the floor point where the lifted desk is put down), rot?, piece? (0) },
hands?: { n? (3), at?, until? }, topple?: t, pile?: [x, y], dust?: false, layer?, z? }` — office desks (laminate top, steel leg panel,
drawer pedestal), a desk on its end, an upside-down desk, office chairs (back, seat, gas lift, castor base), a filing cabinet, jammed
in a heap; sorted with the actors at its foot y. `gap` = one desk lifted out and set down (the pieces above sag into the hole);
`hands` = grey-green arms reaching through the gaps from the flight side, clawing; `topple` = it creaks for half a second, then piece
by piece slides off the landing and tumbles down the flight — gravity along the slope, hopping on the treads, spinning — and comes to
rest in a heap at the bottom (`pile`), a dust cloud rolling down after it. Pair with `fx.shake` (1–1.5 s, "a crash like a car wreck")
and a crash SFX. The hero stepping through the gap = an actor `go` past the `gap.to` desk. The dead below = a crowd on the flight's
ground (`ground: "<flight>"`); after the topple they run up (a `move` phase).

### Night-vision view (`nvg_view`)
`{ type: "nvg_view", at? (the goggles come down), until? (they go up), strength? (1), ramp? (0.22 s), tubes?: 2 | 1, r? (560), gap?
(600), grain? (0.55), bloom?: true, tint? (#7dff8a), flicker? (0.04), flip?: false }` — the whole picture (plate, figures, effects)
turns green monochrome, brighter, a little contrast, highlights bloom (a CSS filter on the camera with an SVG bloom); a frame-fixed
overlay draws the binocular double-tube vignette (soft union edge, a darker falloff, a faint bright rim), moving grain and a slow
flicker; at `at` the tubes open out of black with a green-white flare. Use it on the line that says it ("the kitchen turns green") and
keep it for the shots seen through the goggles; one tube (`tubes: 1`) for a monocular. Pair the actor's goggles: agent A's
`combat_helmet` `nvg` + the flip step (cast-items.md).

### Tablets and the camera grid (`tablet_ui`, `screen { app }`, app `cams`)
- **`tablet_ui`** `{ type: "tablet_ui", app ("cams" | "turret_ui" | any registered app), x, y (centre), w? (px, 900), rot?, at, until,
  full?: true (the screen fills the frame as an insert, fixed over the camera), follow?: { actor, hand? (1), dx?, dy?, w? (figure units,
  60) } (the tablet rides on the actor's hand), sway? (px), front?: false, …the app's own fields }` — a rugged dark tablet (rubber
  corners, bezel, a glass sheen) held up to the camera, or the full-frame screen.
- **`screen { app: "cams", quad, h? (250) }`** draws the same app onto any monitor / tablet quad in the plate (old screens unchanged).
- **App `cams`** `{ feeds?: ["ring_road", "hospital", "stadium", "ferry", "corridor", "towers", "static"] | [{ kind, label, cam }],
  clock? ("02:40:00", ticks with the shot), title? ("PORT MERROW · TRAFFIC CAMERAS"), black?: [[index, t]] (that feed glitches with
  static for 0.28 s and cuts to black with "NO SIGNAL"), focus?: index | [[t, index | null]] (one feed grows to fill the grid in
  0.35 s; null = back to the grid) }` — a top bar (title, red LIVE dot, clock) over a 2×2 / 3×2 / 3×3 grid of night CCTV feeds, each a
  small drawn scene that moves: a jammed ring road with doors open and people running between the lanes, a hospital forecourt with
  ambulances in a heap (beacons flashing), a stadium emptying with something chasing the crowd, a ferry ramp with a mob and the boat
  pulling away, an office corridor where a guard goes down, the two towers with a helicopter light; each with REC, a timestamp, a
  "CAM 0n · PLACE" label, scanlines and a grey-green CCTV cast.
- Other agents' apps: `const APPS = OBJ.__tabApps` (non-enumerable registry; `APPS[name] = { make(G, W, H, o, id), draw(E, o, t, on,
  S) }`, G already clipped to W × H) — agent B's `turret_ui` uses it, so `tablet_ui { app: "turret_ui" }` and `screen { app:
  "turret_ui" }` both work.

### Real scenes in the feeds (`cams` scene feeds, `cctv`) — H2-E032 engine pass 2 (2026-11-09)
_Owner: "the monitor pictures are very sketchy, just dots — build the BIG scenes first, then bring them back into the monitor"._
Build each camera place as its own full-frame shot first (plate, cars, crowds, the dead, boats — a normal stage), with the `cctv`
overlay; then the grid shows the SAME scenes small. The old pictogram feeds (`"ring_road"`, `{ kind }`) still work and draw as before.
- **Scene feed** `{ label, cam?, scene: { plate, cam, actors, crowd, objects, tint, … }, offset? (s added to the clock), loop?, dur?,
  align? (0..1, 0.5: where the "cover" crop sits across — a 3×2 tile shows ≈ 2/3 of the frame width), sat? (0.32), grade?: false,
  crowdMax? (14 members per crowd), tint / tintAlpha / scan / noise / vignette / rec (false = off) }` — the same engine mounts and
  draws the stage inside the tile (live, seekable: it plays on the tablet shot's time), fitted to the tile, under the CCTV look:
  desaturated grade, grey-green cast, scanlines, moving grain, vignette, a slow interference band, blinking REC, timestamp,
  `CAM 0n · LABEL`. `black` (glitch → NO SIGNAL) and `focus` work; a focused scene tile is RE-LAID OUT to the grid (re-fitted, text
  at its size), never stretched. A grid can mix scene and pictogram feeds; `cols` forces the column count.
- **Shot feed** `{ label, shot: "<shot id>" }` = the tile shows that full shot's stage (+ its length as `dur`). Resolved by the build
  tools (`pipeline/h2/feeds.mjs`: `h2-merge` writes the copy into shots.json, preview / build resolve it too — from shots.json, every
  part file and the previewed `--file`); merge / preview print `feed i: shot … not found` and the tile shows static. A feed never
  shows its own shot; tablets / `cctv` inside the referenced shot are dropped from the copy.
- **`cctv`** `{ type: "cctv", at?, until?, label ("RING ROAD · J4"), cam? (1 → "CAM 01"), clock? ("02:40:00", ticks), date?, rec?, tint?,
  tintAlpha?, scan?, noise?, vignette?, sat? (0.35), grade?: false, size? (1.15) }` — the full-frame CCTV look over a BIG scene, fixed
  over the camera (the camera may drift under it); the picture is desaturated through the camera layer's CSS filter. One [WIDE]
  traffic-camera line = one full stage shot of that place + `cctv`; the grid shot reuses it with `shot:`.
- Minimal:
  ```json
  { "type": "tablet_ui", "app": "cams", "full": true, "clock": "02:40:33", "focus": [[0, null], [2.6, 1]],
    "feeds": [ { "label": "FLOOR 58 · DRONE", "scene": { "plate": "feed_floor58_night", "cam": { "from": [1150, 700, 1.25] },
                 "actors": [ { "who": "dead", "x": 1130, "y": 560, "do": [ { "t": 0, "go": { "to": [1150, 700], "gait": "run", "dur": 0.85 } } ] } ] } },
               { "label": "RING ROAD · J4", "cam": 2, "shot": "sh_s1_006" }, "towers" ] }
  ```
  and in `sh_s1_006`: `objects: [{ "type": "cctv", "label": "RING ROAD · J4", "cam": 2, "clock": "02:40:36" }]`.
- Cost: every scene tile is a whole stage drawn each frame — 4–6 tiles with small crowds render fine (demo `_demo/E2_cams.json`,
  H2-E032); keep each tile to a few actors + ≤ 14 crowd members (the cap does the rest). Tiles hidden by a focus or gone black are
  not drawn. Plates of nested scenes are placed by build / preview (with their painted margin).
- Demo: `episodes/H2-E032_commando_zombie/h2/_demo/E2_cams_gen.mjs` → `E2_cams.json` (four full-frame `cctv` scenes on the episode's
  feed plates, a 2×2 grid with a focus, a 3×2 grid with a `shot:` feed + a pictogram + one feed going black, the tablet held in the
  helicopter cabin) on the demo stage `E2_stage_ep` (`E2_setup.mjs`); sheets `_demo/E2_cams*.jpg`.

### Blasts for the fights (`door_blast`, `grenade_roll`, `collapse`, the blown footbridge)
(At motion 45 every `explosion` / sub-explosion / the door_blast core draws the one fireball look and throws / knocks / flinches the living near it; molotov, room smoke, smoke grenades, aftermath — `blasts-smoke.md`.)
- **`door_blast`** `{ type: "door_blast", door?: "<plates_meta door>" | quad?: [tl, tr, br, bl] | box?: [x0, y0, x1, y1], at, dir?: "in"
  (default: blown away from the camera into the dark) | "out" (at the camera) | "left" | "right" (side-on: it tumbles that way, lands
  flat and skids), charge?: true | [x, y] | false (the black charge with a blinking red light on the door from `chargeAt` till the
  bang; default at the handle), chargeAt?, inside? (#0b0d0f) | insidePlate?, smoke?: true, size?, debris?, seed?, layer?, z? }` — the
  painted leaf is CUT OUT OF THE PLATE and moves; a white flash + a hot core + sparks at the charge, smoke jets out of all four frame
  edges, debris, a lingering cloud rolling out of the opening, a scorch. Sorted just in front of the door's floor line, so the plate's
  own door occluders (e.g. `fire_leaf_*`) do not hide it — drop those occluders (`fgOff`) in later shots where the dead come through.
  Breach recipe: actor pose `charge_slap` (agent A) with `prop: "charge"` at the door → `door_blast { door, chargeAt: <slap>, at:
  <bang> }` + `fx.shake` (0.4 s) + the mercenaries' `jolt` / `flinch` at the bang.
- **`grenade_roll`** `{ type: "grenade_roll", from: { actor, hand? (1) } | [x, y], to: [x, y] (where it stops on the floor), at (the
  release), dur? (0.9), fuse? (default at + dur + 0.5), s?, size? (fireball px, 70 × s), glass?: { pane | box, from?, n?, fall?, ground? }
  (a glass_burst at the bang), kill?: { r, r2, … } | true (the explosion's crowd kill), smoke?, color? }` — agent A's grenade skids out
  of the hand, bounces, rolls slowing and wobbles to a stop (the spoon pings off at the release), then a real `explosion` (with its
  crowd kill) and the `glass_burst`. "The rail panel blows out": `glass: { box: <the panel> }` + a `plate_fade` to a twin plate without
  the panel at the bang (else the painted panel stays behind the crumbs). The thrower: pose `grenade_roll` at the release, then a dive.
- **`collapse`** `{ type: "collapse", box: [x0, y0, x1, y1] (the opening; y1 = its floor), at, kind?: "frame" (a steel door frame: I-beams
  drop across it) | "tunnel" (a tunnel mouth caving in), fill? (1 = buried shut), arch?: false, dur? (1.4), slabs? (n), beams? (3),
  charge?: [x, y] (a fireball at `at`), color? (#8d8a84), steel?, dust? (5 s), toward?: false, seed?, layer?, z? }` — a jagged crack
  runs along the top edge, concrete slabs (bevelled, rebar) break off one after another and fall under gravity turning, onto a heap
  that rises with a bumpy top and rock chunks until the opening is buried, grit falls, a roaring dust cloud bursts out and hangs.
  "The charge brings the steel frame down" = `kind: "frame", charge`; "the far mouth drops shut in a roar of concrete" = `kind:
  "tunnel"` + `fx.shake` (1.5 s). Sorted in front of the opening's floor line (the plate's occluders there do not hide it).
- **`bridge_span`** (tanks-rail.md) new keys: `land: y` = the blown halves fold down until their free ends rest on a surface at y (the
  carriage roofs of a train below) instead of a river — no water cut, no splashes, a dust burst where each end lands, and the dead
  riding the span (`crowd.on`) tumble onto that surface and lie still; `truss: true | { h, color }` = the lattice sides of a steel
  footbridge (top chord, verticals, diagonals) on the whole span and on both halves. Recipe (`C_span.json`): `from` / `to` across the
  cutting, `land` = the train roof line under the middle, `blast`, a crowd `on` the span running at it, `fx.shake` 1 s.
- Known limits: `grenade_roll` leaves the painted glass panel unless a twin plate fades it; `door_blast` "in" shrinks the leaf
  toward the opening's centre (no true 3-D fall); `collapse` dust is a soft cloud (it hides the heap for ~1.5 s).

## Engine pass (H2-E026 fixes) — moved here from the core 2026-11-09

2026-11-04, after the H2-E026 render review. All opt-in; shots that do not use these options render as before.
- **Actor fade-in / any fade** (stage.js `actorState`): step `fadeIn: dur` (0 → 1, also shows a hidden actor) or `fade: { to, dur,
  from? }` (the old `fade: dur` = fade out is unchanged). **Cross-fade a turn** (human → `@dead`): both actors at the same x / y / pose,
  the twin `hidden: true`, `z` a hair above, `breatheAs: "<the other's who>"` (actor field: share the idle breathing so the outlines
  match), the same `look` / `head` / `jolt` / `tremble` steps on both; twin `{ t, fadeIn: 0.9–1.0 }`, the original `hide` after it.
  Shudder = identical `jolt` steps on both. Example sh_s1_008.
- **Pose `slump_over`** (rig.js): dead body draped over a hip-high object ahead (feet on the floor behind, hips at its edge, torso
  across the top ≈ 42 units up, head hanging face-down, arms dangling down its front). `slump_over_kneel`: on both knees over a lower
  top (≈ 30 units). Put the actor in FRONT of the object (feet y > its z) with the hips at its near edge. Example sh_s1_019.
- **Cycle `clap`** (rig.js; one cycle = one clap, rate ≈ 3; `{ view: "front" }` variant). Actors: `{ t, cycle: { name: "clap", rate },
  freeArm: "both" }` (`freeArm: "both"` = both arms drawn over the garment). Human crowds: `cycle: "clap" | { name, rate? (3), share?
  (0..1 of the members, 1), from? }` on the crowd or a phase — each member its own phase and ±15 % rate, the rest keep `pose`;
  members facing the camera (`look` "camera") clap in the front view; crowd clappers get both arms over their clothes. Example sh_s1_004.
- **`down` on a slope**: `down: { style, slope: true | "auto" | deg, slopeAdd? }` (also inside a `strike` / `hit`). The lying body tips
  about its feet onto the ground line as it lands; `true` = the screen slope of the plate ground entry's `line` under the feet (or the
  nearest sloped `line` within 60 px — a foot on the nosings sits on the area's edge). A lying body can then slide down the flight with
  a plain `{ t, go: { to, dur, ease: "in", face: <its face> } }` (give `face`, or the body flips). Examples sh_s4_005 / sh_s4_006.
- **Phone video player** (`phone_ui` with `app: "video"`): `{ clip: "<insert id>", channel, title, len (s), start? (s into the clip at
  `at`), playing?: true | false | [[t, bool]], views?: "…" | [[t, n]] (counts up), likes?, comments?, kb?: [k0, k1] (Ken-Burns zoom
  over kbDur, default [1, 1.08] / 6 s) | false, pan?: [dx, dy] | [[x0, y0], [x1, y1]] (px), align? ("xMinYMid": keep the picture's
  left side), jitter? (hand-held shake px, 1.2), bigPlay?: false, hold? }` — the clip fills the screen (slice), top bar "‹ Channel ·
  0:42", right rail like / comment / share, caption + views, progress bar + elapsed / total + play / pause glyph (big ▶ when paused).
  Examples sh_s2_030 (playing, views counting up), sh_s2_033 (plays, then paused on the frame).
- **Walker top view `look: "man"`** (`walker { view: "top", look: "man" }`): the giant reads as a steel MAN — helmet head (crest, visor
  rim, seam), shoulders, back plate with welded seams + spine, arms with fists, knee plates, legs, boots, a floor shadow — same 3-D
  skeleton and fall as before. `tilt` (0.5) / `tiltDir` (screen deg, −90): a high oblique camera (each metre of height moves the point
  `tilt` m up the frame), so the standing giant rises up the frame and lies flat once fallen; `persp` (0 with tilt, else 1) = radial
  near-bigger; `shadow: { dir (35), len (0.35), alpha (0.3) } | false`; `over` (default true) keeps the giant, its shadow and dust above
  every other back object (other top-view crowds, the phone glow, route lines). `body: false` (any look) = draw only the object's crowd
  (crowd-only walker objects under a plate that paints the giant, sh_s2_016). Examples sh_s4_014 / 016_2 / 024 / 026_2 / 030.
- Known limits: the "man" top view is a stylised high-angle view (not a true nadir); the fallen giant keeps the rigid raised back leg.

## Engine pass (H2-E031 baseball, 2026-11-10, agent C) — the rack fold, nets, light towers, mown letters, roller gate

Code: `channel/h2/stage.js` block `// ---- H2-E031 engine pass C (warehouse + ballpark, 2026-11-10)` (mount chained on `H2_E025.mount`, a no-op
without these types). Demos on `episodes/H2-E031_baseball-player_zombie/h2/_demo/C_stage_ep` (runner `C_run.mjs validate | preview --file …`):
`C_rack.json` (`rf_aisle`, `rf_side`, `rf_down`, `rf_day27`), `C_truck.json`, `C_park.json`, `C_net.json`, `C_gate.json`; sheets `_demo/C_*.jpg`.
Sizes are metres (1 m = 57 rig units). Timing keys are `hit`, `drop`, `springs` … — never `at`, which would hide the object before it.

### The rack fold (`rack_fold`) — the Day 27 mass kill
`{ type: "rack_fold", id, from: [x, y], to: [x, y] (the run's AISLE-SIDE foot line, near end → far end), far?: [[x, y], [x, y]] (the
opposite run's foot line, matched to from / to — a view DOWN the aisle: the run falls toward it) | toward?: [dx, dy] (px per rig unit at
s = 1 across the aisle; default [0, 0.38] = toward the camera, the plate's perspective makes the falling part grow), s?: [sFrom, sTo],
bays? (8), bay? (m, 2.7), h? (m, 12), levels? (5), depth? (m, 1.1), aisle? (m, 3.2), reach? (m: where the heap ends across the floor;
default aisle + 1.2 down an aisle, else max(aisle + 1.2, h / 2)), hit?: t (the reach truck strikes; nothing moves before it), strike?
(upright index, 0 = the near end), taped?: true, bend? (m, 0.2), lean? (0.8 s), per_bay? (0.24 s), fall? (1.35 s), knee? (0.28),
state?: "down", load?: "mixed" | "boxes" | "water" | "tins", spill_frac? (0.4), spill?: false, tins? (9 per bay), dust?: false,
dust_alpha? (0.62), kill?: false, crowds?: [i…], falls?: [styles], shake? (px, 7 | false), backfill?: true | "#color", backfill_h? (m),
beam? (#e8742a), upright? (#2f5f9e), seed?, layer? }`
- A run of steel pallet racks drawn in perspective from the foot line: blue upright frames (front + back posts, zig-zag bracing),
  orange beams per level, pallets with loads (cardboard boxes with a tape cross, shrink-wrapped water, tin stacks with red label bands),
  an empty slot here and there. `taped` = the struck upright bent like a knee at 1.25 m, wrapped in yellow tape (the bend grows at `hit`
  with a white impact star).
- **The fold**: at `hit` the struck bay creaks over (`lean`), then bay after bay outward from the struck upright (`per_bay`) the lower
  part tips into the aisle and the upper part comes down past horizontal onto the floor at `reach`, CRUMPLING as it lands (the steel
  shortens into kinked members and tumbled loads: "a hill of steel"), a small bounce. Gravity-like (slow start, fast end). ~40 % of the
  upper loads break loose and fly (ballistic, spinning) and land on the heap / the floor; tins burst out at each landing and bounce and
  roll; a dust cloud rolls out of each bay and drifts along the run; a camera shake per bay (`shake`; collapse = a big world event).
- **The dead**: every crowd member under the fall is killed when the steel passes 1.9 m above it (the kill machinery: dry puff, its own
  fall from `falls`, eyes closed) and the bay — sorting with the actors by the floor its current shape covers — comes down OVER it
  (buried). Members nearer than `from` or beyond the heap are untouched. Keep the 200 packed dead as a crowd (≤ 30 figures) inside the
  aisle between `from` and the heap's far edge.
- **`state: "down"`** = every bay folded and crumpled, loads scattered (no motion, no kills): later shots ("nothing under it moves").
- **The plate**: the code run replaces the painted one. Paint aisle forty WITHOUT that run, or give `backfill: true` (the dim next aisle
  behind it, revealed as it falls; `backfill_h` = its height) or a `plate_fade` twin at `hit`.
- Points (`{ obj, pt }`): `strike` (the taped knee: where the reach truck's forks hit), `top_near` / `top:<bay>` (on the top beam: the
  hero standing on the run), `foot_near`, `heap:<bay>` (on the fallen heap).
- Recipe (Day 27): the view DOWN aisle forty from the near end (`far` = the opposite run), the dead packed in the aisle (a crowd facing
  the shutter — the fold kills them), the reach truck (`vehicles.md` "H2-E031") driving into the strike point with `ram` = `hit`; cut to
  the side view (`toward`) mid-fall; then `state: "down"` + the reach truck `buried`. SFX: steel groan on `lean`, a rolling crash growing
  bay by bay, tins clattering, the long roar + dust hiss.

### Nets: `net_booth`, `batting_cage`, `speed_sign`
- **`net_booth`** `{ x, y (the FRONT edge's middle on the floor), s?, w? (m, 6), d? (m, 3), h? (m, 3), persp?: [vx, oy], door?: { u?
  (0.12), w? (m, 1), open?: [[t, 0..1]], hinge? }, mat?: true, hits?: [{ t, u, v?, push? (m, 0.45), r? (m, 0.8), hold? (0.35), side?:
  "front" | "back" }], press?: [{ t, until, u, v?, push?, r?, side? }], gap? (m, 0.14), color?, frame?, alpha? (0.7) }` — the pitch
  booth: a steel frame with a diamond net on all sides (see-through), the green mat with a white rubber. The back + sides sort behind the
  people inside, the front panel in front of them (inside = between the two floor lines); fans pressed outside stand in front of the
  front line or behind the back line. `hits` = a body crashing into the net: it bulges out round the point and springs back (the mascot
  and the radar man crash into the net = a hit on the door side at that beat); `press` = fans holding it bowed, quivering. The door is a
  net leaf that swings out toward the camera (kicking it open = `open` 0 → 1 in 0.25 s). Points `door`, `inside`, `back_mid`.
- **`speed_sign`** `{ x, y (the box's middle), w? (px, 160), value?: 94 | [[t, value]], count?: { from, to, at, dur? (0.35) } (the
  reading rolls up: a pitch clocked), unit? ("MPH"; "" none), color? (#ff3b2f), flash?: [[t0, t1]], pole?: y | false, front?: false }`
  — a black radar sign with red seven-segment digits (unlit segments faintly visible), the unit underneath, a glow. Drawn in front.
- **`batting_cage`** `{ from, to (the cages' FRONT foot line, near → far), wall?: [[x, y], [x, y]] (the wall's foot line) | toward?, s?,
  n? (4), len? (m, 3.5), h? (m, 3.2), depth? (m, 3.5), doors?: [{ i, open: [[t, 0..1]], loose?: true, u? (0.18) }], rattle?: [[t0, t1]
  | [t0, t1, cage]], hits?: [{ t, i, u?, v?, push? }], gap?, color?, frame?, alpha? }` — netted cages along a tunnel wall: front nets
  with a door, partitions and tops back to the wall, frames. Each cage sorts at its near foot: the dead shut inside (a `bang` crowd /
  actors in the cage) stay behind the net; `rattle` shakes a cage's net (the dead shoving); a `loose` door swings past open and wobbles
  ("a cage door swings loose, and the first dead lunge out"). Points `door:<i>`, `cage:<i>`.

### The light tower (`floodlight_tower`)
`{ x, y (the foot), s?, h? (m, 40), base? (m, 3.2), top? (m, 1.3), bank?: { w? (m, 9), rows? (4), cols? (8), tilt? (12°) }, facing?:
"camera" | "away", ladder?: "right" | "left" | false, hoops?: true, lit?: true | false, keys?: [[t, 0|1]], cone?: true | { aim: [x, y],
len?, spread? (38°) }, flare? (1), color? (#fff7e0), steel? (#5a6168), sky?: true (thin lines for a far tower) }` — a tapering
two-leg lattice mast with struts and X bracing, two concrete footings, the outside iron ladder with stand-offs and safety hoops (the
front halves sort with the actors at the foot: a climber stays inside the cage), a walkway + rail under the lamp bank, the bank of
rows × cols lamps tilted to the field. `keys` on = **the blaze at ten o'clock**: the lamps strike row by row with a pop, the bank blooms
(glow + star flare, drawn in front), the cone of light falls toward `aim`. `facing: "away"` = dark backs with light spilling past the
edges (a tower seen from outside the ballpark). Far towers over the rooftops: `s` 0.05–0.1 + `sky`. Points `ladder_foot`, `ladder_top`,
`ladder:<0..1>`, `bank`, `platform`. **The climb** (Day 60, "one-armed, forty metres into the dark"): an actor with a fixed `s` (the
tower's s), `offWalk`, `go` gait `climb_back` from `ladder_foot` toward `ladder_top` (cut the 40 m into 2–3 shots: foot, mid-tower
against the sky, the platform).

### Mown letters (`mown_letters`) and vegetable rows (`veg_rows`)
- **`mown_letters`** `{ quad: [tl, tr, br, bl] (the grass on the plate; tl-tr = the far edge), text: "SORRY DAD" (\n = 2 lines), size?
  (0.62), font? (League Gothic), stripes? (12), angle? (0°), letter_passes? (2.6: narrower passes inside the letters), light?: "moon" |
  "day" | "dusk", colors?: [pale, dark], contrast? (1), reveal?: [[t, 0..1]], grass?: true, edge?: true, slices? (28) }` — a field of
  mown bands drawn into the quad with perspective (strip-warped), the words mown the other way: the same two greens, narrower passes
  and a lighter sheen inside the letters. `reveal` 0 = only stripes ("from the stands they're only stripes"), 1 = the words read ("from up
  here, they're letters"). Code text, exact; the plate never paints it. Best from the tower top looking down (a quad that fills most of
  the frame); in a low oblique the letters squash.
- **`veg_rows`** `{ quad, rows? (14), angle?, light?: "day" | "moon" | "dusk", sprouts?: true, slices? (20), seed? }` — dark furrows and
  pale ridges with rows of plants (left field; skip it when the plate paints the rows). People with hoes stand on it (back layer).

### The roller gate (`roller_gate`) and the padlock (`padlock_snap`)
- **`roller_gate`** `{ quad | door | x, y, w, h, color?, open?: [[t, 0..1]], stuck?: m (1: jammed this far off the floor) | false,
  drop?: t (the chain hauled: the last metre falls, slams, bounces, a dust burst along the floor, a shake — `shake: false` / `slam_shake`
  px), grind?: { at, dur? (4), from? (1), to? (0) } (a fire shutter grinding down: stuttering, juddering, grit from the hood), hands?: { n?
  (5), at?, until? (≤ drop), color? } (grey arms reaching UNDER the gap from the far side, clawing and slamming the floor), hammer?,
  hood?, panel?, behind?, z? }` — the `shutter` curtain (slats, guides, drum box, bottom rail) with these moves, sorted at the floor line
  (the hero's slide under the gap passes in front of the dead behind it; the slide itself = agent A's `slide_feet`). The chain = a
  `chain_winch` beside it with `wind` on the haul. Day 0 ("a steel fire shutter grinds down over the warehouse doors") = `grind`;
  Day 31 = `stuck: 1` + `hands` + `hammer` + `drop`. Points `bottom`, `gap`, `switch`.
- **`padlock_snap`** `{ x, y (the lock on the gate), ground?: y (the floor: scale + where it lands), s?, size? (1), hits?: [t…], springs?:
  t, chain?: true, color? (#d9a93a), front?: true }` — a brass padlock on a chain loop: each hit jumps it on the chain with a white star and
  sparks; at `springs` the shackle pops open, the lock drops and bounces on the floor, the chain slackens. Pair with agent A's
  `bat_chop_mid` strikes on the same beats. `car_alarm` already exists (blink_lights pattern alarm).

### Known limits (agent C)
- `rack_fold` in the camera-facing view (`toward`) reads as a crushed, slumped run more than a fall across the aisle — the hero view is
  down the aisle (`far`); very near bays (s > 4) fill the frame with steel: frame the aisle from the near end, a little back.
- The heap is code steel + loads over a backfill or a twin plate; the plate's own painted run must go.
- The reach truck's `buried` mound is drawn in the truck's own units (approximate in 3q); `net_booth` is a one-point box (straight on);
  `mown_letters` needs a near-top-down quad to read; `padlock_snap` is small at room scale (use `size` 2–3 in a wide).

## Engine pass (H2-E031 pass 2B, 2026-11-10) — rack palette + bay reveal, pallet, oranges, booth front, storage cages, scope path, back-view bang

Code: `channel/h2/stage.js` block `H2-E031 engine pass 2B`. Demos `episodes/H2-E031_baseball-player_zombie/h2/_demo/B2_*.json` (sheets
`h2/preview/B2_*/snaps/`).

- **`rack_fold` palette** — `palette: "warehouse_dawn"` (sampled from E031 `aisle40_side_dawn`: uprights #44667f, beams #a8653c,
  grey-beige cartons #7d7664, blue-grey tins, dim pallets, grey dust) | `"day"` (the old colours) | `{ upright, beam, box, box_top,
  box_edge, tin, tin_label, water, water_top, water_edge, pallet, dust }` (any subset; missing tops / edges are derived). Flat keys
  `box_color`, `box_edge`, `tin_color`, `water_color`, `pallet_color` work too; `upright` / `beam` still win. The falling loads, burst tins,
  dust and the end heap (`state: "down"`) all follow it. Match the plate: sample its uprights, beams and cartons.
- **`rack_fold` per-bay reveal** — `reveal: "bay"` draws each bay only from its own lean start (`reveal_lead` s before, 0.03): the PAINTED
  bay shows until its code twin takes over, so ONE object replaces a stack of one-bay objects. `reveal_plate: "<twin plate>"` (or
  `{ plate, dur?, dir? ("down"), feather? (0.18), pad? (24 px) }`) adds a `plate_fade` per bay over that bay's own region (standing +
  fallen shape), from the same time over the bay's fall: the painted run gives way to the twin (e.g. `aisle40_down_dawn`) bay by bay. Use it
  with a side-on run (`toward`); for the down-aisle view the bay regions are diagonal boxes. Recipe (E031 sh_s4_043): `from [268,935] to
  [1899,935], s [1.25,1.25], bays 7, bay 3.27, h 8.42, levels 5, strike 0, taped, palette "warehouse_dawn", load "boxes", hit, lean 0.12,
  per_bay 0.38, reveal "bay", reveal_plate "aisle40_down_dawn"`.
- **`pallet`** `{ type: "pallet", id, x, y (the PIVOT edge on the floor), s?, face? (1: the unit runs from the pivot to +x; the lifter at +x),
  w? (m, 1.2), deck? (m, 0.15), h? (m, 0.95 load height; 0.3–0.5 = one tier of packs: a slab on a leg), load?: "water" | "boxes" | "none",
  wrap? (true: the shrink film + sheen), tilt? (deg), lift?: [{ at, angle (deg), dur? (1.1), strain? (s, 0.35: shaking effort before it
  moves) }], drop?: t (let go: it falls back flat with a thud bounce), spill?: { at, n? (7), dir? (1 = out at the near end), split? (true:
  the film tears) }, color? (deck wood), z?, layer? }` — a pallet of shrink-wrapped bottled water (bottle tiers follow `h`), or cartons, or
  an empty deck; heavy eased lifts with a strain shake; bottles roll out across the floor. Sorted with the actors at `y` (the pinned
  person lies at a smaller y so the unit is drawn over the leg). Points: `grip` (the near BOTTOM edge — hands under it; at angle a it is
  w·sin a off the floor: knee height ≈ 20°, chest ≈ 60°), `near_top`, `pivot`, `under`. Poses for the lifter: A2's `heave_low` →
  `heave_up`. Demo `B2_pallet.json`.
- **`orange`** `{ type: "orange", x, y, r? (rig units, 2.4 ≈ 4 cm), s?, color?, roll?: [[t, x, y] | [t, [x, y]], …], drop?: px, wave?:
  { n (12), area: [x0, y0, x1, y1], to: [dx, dy] (±30 % each), at?, spread? (s, 0.5), dur? (s, 1.6), drop? (px) }, seed?, z? }` — small
  oranges with a stem dimple + leaf (the leaf turns with the roll), a highlight, a contact shadow; a `wave` spills a crate's worth that
  drop, bounce and roll out slowing. Each orange sorts with the feet around it. Demo `B2_pallet.json` `b2_oranges` (E031 sh_s1_017).
- **`net_booth` `front`** — `"low"` = the front net only up to `low_h` (m, 1.0) with a rail on top (faces inside read in full shots; the
  door becomes a low gate with the same swing; front hits bulge the low net), `"open"` = no front net (front posts + top bar only). Sides,
  back, presses and the mat as before. Use "low" for the E031 pitch booth (sh_s1_002–013). Demo `B2_net.json`.
- **`batting_cage` `style: "storage"`** — wire-mesh storage cages matched to the painted cages of E031 `tunnel_side_dark`: pale grey-blue
  square-tube posts and rails outlined in ink, a kick rail, a top rail, the mid rail, a mullion + padlock (double mesh doors) on each
  cage without a `doors` entry, fine dark chain-link (defaults gap 0.09, color #16232a, alpha 0.6, frame #6f878e — all overridable). Doors,
  rattle, hits, sorting and points as the netted cages. Demo `B2_cage.json` (tunnel_dark + tunnel_side_dark).
- **`sight_hud` centre + path** — style `"rifle"` now honours `cx` / `cy` (the circle's centre on the frame) and `path: [[t, x, y] | [t,
  [x, y]], …]` (the circle travels: a scope sweeping onto a target near the frame edge); style `"spyglass"` takes `path` too. Sway / beats /
  hold / fire still move the camera under it; the rifle's flash + reticle jolt are kept. Without cx / cy / path both draw as before.
  Demo `B2_scope.json` (E031 sh_s8_047).
- **Crowd `behavior: "bang"` + `view: "back"`** — the crowd pounds the gate / shutter / wall in front of it with its BACK to the camera
  (z_back body, both forearms up over the shoulders hammering in turn, a shoulder shove on each blow). Side / front view crowds bang as
  before. On from motion 10 (`h2/cast.json → motion ≥ 10`, every new episode) or with the crowd's `bang_back: true`;
  `bang_back: false` keeps the old side pose; episodes below motion 10 keep their frames. Replaces hand-placed `{ base: "z_back", arms:
  "z_bang" }` actors (E031 sh_s6_019/020). Demo `B2_bang.json`.

## Sequel opening — "Previously" (H2-E033 engine pass R, 2026-11-11)

The model for every series part 2, 3 … (script frontmatter `series: { prev, offset }`, a `> PREVIOUSLY` scene of `[RECAP]` lines at the
top of Part 1). Spec + beat table: `docs/series-sequel.md`. Four pieces, all generic:

**1. `series_open` card (R0, the "Previously." shot).** The part file gives the line's shot `"layout": "series_open"` (no stage);
`recap-import.mjs` writes it into shots.json. build.mjs rebuilds the PREVIOUS episode's closing case file from its own inputs
(`pipeline/lib/sequel.mjs prevFileCard`: its portrait, polaroids, notes, world ending kit) and starts on the exact frame that episode
ended on (before its master fade; measured on H2-E032: mean pixel difference ≈ 2/255). Then: the lamp flickers twice under a slow push-in;
two rubber-stamp bars slam one after the other into an X over FILE CLOSED (`channel/style/ending/<W##>/stamp_x1.png` / `stamp_x2.png`,
made once per world by `python pipeline/stamp-x.py --world W##`, same worn ink as `stamp.png`; never marker strokes, never a "REOPENED"
stamp); the cover flips OPEN (the close reversed, dust puff); the letterbox closes to 2.39 and PREVIOUSLY types on top right at the
voice's "Previously."; the camera dives into polaroid 1 — a 16:9 still of the first recap shot's first frame (`images/<id>__dive.jpg`,
written by `run.mjs stills`) — which grows until its picture fills the frame and the white border slides out. The first recap shot opens
on that picture (its `hold` keeps it still for 0.25 s, then it moves). Sound: lamp buzz + flickers, the ending card's stamp slam on
each bar, paper + a sub boom on the open, a typewriter tick under PREVIOUSLY, a whoosh into the dive, a ≈ 3–4 s sting of the previous
episode's music (its climax cue's mood). Optional shot field `series_open: { bars: [1.25, 1.65], open, dive, dive_dur, type, tag, sting
(mood / bed id / false) }` (local seconds).

**2. Recap shots — re-staged, never cut from the old MP4.** One recap line = 1–3 pictures, each ≥ 1.3 s. In the part file:
```json
{ "id": "sh_s1_003_1", "src": "H2-E032:sh_s1_053", "window": [1.0, 2.6], "ramp": [[0, 0.7], [0.9, 1]], "share": 1.6 },
{ "id": "sh_s1_003_2", "src": "H2-E032:sh_s1_054", "window": [0.6, 3.4], "caption": "DAY 0 · THE SPIRE ROOF", "share": 2,
  "override": { "cam": { "from": [900, 560, 1.0], "to": [880, 575, 0.97] } } }
```
then `node pipeline/h2/recap-import.mjs <ID> [--file h2/parts/p01.json] [--add-cast] [--dry]`. It splits the line's shot into
`_1`, `_2` … (lengths by `share`), copies each source `stage` ("%" resolved on the source length, `say` → `chat`), adds `time`, `look:
"recap"`, `recap.caption` (default: the source scene's bar without the clock time — check it: a scene can change place), applies
`override`, re-times the source SFX through the warp (marked `recap: true`), inherits every plate the stages use (plates.json `reuse`,
plates_meta, fg, jpg / __ext / __iron; a plate id already used by a different painting here becomes `<id>__e032`), copies inserts, and
reports cast / variants missing here (`--add-cast` copies them as `from_prev`). Re-runnable: edit the fields, run it again, then merge.
Without `speed` / `ramp` the window is fitted to the shot length. Prefer the wide, readable shot of each beat, then a closer action shot;
cut on light (a flare, a muzzle flash) or a silence beat before the last line.

**3. Stage fields (stage.js block "H2-E033 engine pass R"; absent = frames identical to before):**
- `time: { offset, speed?, ramp?: [[t, speed], …], hold?, dur? }` — the shot's local clock t drives the stage clock offset + ∫ speed
  (ramp keys at shot-local seconds, linear between, held outside; `hold` = seconds frozen at offset first; `dur` = the stage clock's
  length, i.e. the source shot's: camera `from → to`, `"%"` times). Every motion reads the stage clock — walks, gunfire, crowd kills,
  camera keys, flashes, objects — so a slowed / ramped window stays one piece. Works on any shot (slow motion of a story beat too).
- `look: "recap"` + `recap: { caption?, tag?: "PREVIOUSLY", flicker?: true, grain?: 1, weave?: 1, bars?: true, wipe?: { at, dur } }` —
  saturation ≈ 45 %, cool shadows / amber highlights (blend layers), film grain (moves every frame), gate weave, vignette, 2.39 letterbox,
  a one-frame flicker on the cut, caption bottom-left + the red tag top-right (IBM Plex Mono). Keep it apart from `look: "memory"`
  (sepia + paper edge = a memory inside the story).
- `transition: "recap_wipe" | { type: "recap_wipe", at?: 0, dur?: 0.7, riser?: true }` — on the FIRST STORY SHOT, on the same plate as
  the last recap shot: it opens in the recap grade, which wipes off left → right (a bright edge), the letterbox opens to 16:9, the
  Situation Bar waits until the wipe is done, and build adds a riser that peaks on the wipe's end. Stage that shot so it starts where
  the last recap shot ends (same plate, camera, people in the same places) — then the two meet with no visible cut; its first sound hit
  (E033: the gate slam) is the first full-band sound.

**4. Sound + YouTube.** Recap SFX are low-passed ≈ 3 kHz + a short reverb + 2 dB down (build `recapSfx`), and the per-line ducking keeps
them ≥ 13 dB under the voice. Chapters: "0:00 Previously", then Part 1 at the end of the recap (render.mjs). The Part 1 Short starts
after the recap (lib/short-units.mjs). The description links the previous part: youtube.json `previous` ("Part 1: <title> <url>"),
else the previous episode's publish.json video url.

Demo `episodes/H2-E033_commando_zombie_part2/h2/_demo/R_recap.json` (R0 → sh_s1_054 window 0.6–2.6 ramp 0.7 → 1 → sh_s10_029 on the
gate → a stand-in story shot on `island_gate_dawn` with `recap_wipe`); contact sheets `h2/preview/R_recap/` + `R_fix/`
(`preview.mjs` draws `series_open` shots too: `dive_still` = a still path, else `images/<id>__dive.jpg`).


## Cold open — the job's big moment told first (owner 2026-11-18)

Non-fighting jobs open on a later moment of their own story (script rule: `docs/script-agent-opening-hook-prompt.md`): Part 1's first
scene is `> COLD OPEN · DAY 30 · 21:03 · PLACE` with 3–5 `[COLD]` lines (frontmatter `cold_open: { day, from, cut }`), then Day 0 opens on
the card "30 DAYS EARLIER / DAY 0" (build, automatic). `part-pack --part 1` prints the cold scene, its source scenes and the cut;
`part-pack` of the source part prints "COLD OPEN SOURCE" and the payoff shots (the cold-open lines repeated word for word there).

**Order.** Plan the SOURCE part first (the full scene, staged as itself: the payoff shots are the same pictures the viewer saw at 0:00),
`h2-merge`, then write Part 1's cold shots as references and import them:
```json
{ "id": "sh_s1_002", "src": "sh_s5_024", "window": [0.4, 4.4] },
{ "id": "sh_s1_004", "src": "sh_s5_026", "override": { "cam": { "zoom": 1.25 } } },
{ "id": "sh_s1_005_1", "src": "sh_s5_027", "window": [0, 3], "share": 1 },
{ "id": "sh_s1_005_2", "src": "sh_s5_028", "window": [0, 2.4], "share": 1 }
```
`node pipeline/h2/cold-open.mjs <ID> [--file h2/parts/p01.json] [--dry]` → `h2-merge` again. Fields as recap-import (`src` = a shot id of
THIS episode, `window`, `speed` / `ramp`, `hold`, `override`, `share` for `_1`/`_2` pieces, `keep_sfx`); it copies the source stage ("%"
resolved on the source length, `say` → `chat`, its `transition` dropped) + `time`, and the source's SFX inside the window; the look stays
the story's (no recap grade). It warns when a source is not on the cold day, a window leaves its source, or the cold open reaches the
LAST shot of its source scene (the outcome must stay unseen — stop at `cold_open.cut`). `src_sig` on each cold shot lets h2-merge flag a
cold open copied from an older plan of its source ("re-run cold-open.mjs") — re-run it after every change to the source part.
It also writes the cold-open LOOK, the freeze point and the climax cue (below, "Look"): re-run it after a voice re-time too.

**Picture.** Pick the source moments that show the job as the weapon and the hero in mortal danger: prefer the WIDE picture of the place
and the threat, then one closer action beat; end on the cut (a hand on the lever, the door opening), never the result. A faster `speed`
(1.1–1.3) or a short `ramp` push keeps the 15–25 s tight. Lines with no matching source picture (a summary line) may be staged by hand on
the same plate and day (a stage without `src`). Fight gates (fight-tempo, fight-variety, fight-level, reach-check) see the cold shots like
any shot: a fight copied from a clean source stays clean.

**Look (pass CO, owner 2026-11-20: "the cold open read like the next scene, not the climax").** `cold-open.mjs` now marks the cold open as its
own piece, automatically: every cold shot gets `stage.look: "cold_open"` (engine H2R in stage.js) = a 2.2:1 letterbox the whole cold open
(2.39 cut the feet of full / medium figures), a punchier grade (contrast + saturation up, teal shadows, hot highlights, heavy vignette,
grain, a light gate weave); the FIRST cold shot `cold.in: "open"` — the letterbox opens out of black on a boom (`trailer-boom-hit`); the
LAST `cold.out: { freeze }` — 0.12 s after the last cold line the picture FREEZES (one white frame, the colour drains, every cold sound and
the music stop dead, a hit), then RUNS BACKWARDS (rate auto: lands near the shot's first frame at the cut) with tracking lines, a shaky
picture and a red ◀◀ mark, VCR rewind sound (`vcr-scrub-rewind`), a last white frame → the "30 DAYS EARLIER" card (its own rewind
sweep is dropped). Day 0 opens back in 16:9, normal look. Music: `part.music_cues` gets `{ cold: true, mood: "climax", from the first
cold line, to the last, lead 0, fade_in 0.05, fade_out 0.08, tail = to the freeze }` (build.mjs: cue `fade_in` / `fade_out` / `offset`).
Tuning in the part file: a shot's `cold: { aspect, grade (0–1+), grain, weave, in, out: { freeze, hold (0.3), rate } }` merges over the
defaults, `cold: false` drops the look on that shot; `cold_music: { mood?, vol?, offset? }` or `false`; a cue of your own over the cold
lines wins (no cold cue added). The freeze needs ≥ 0.8 s between the last cold line and the card (cold-open.mjs flags less, exit 1; E038 had
1.48 s). Engine fields: `stage.look: "cold_open"`, `stage.cold { in: "open" | "slide", out: true | { freeze?, hold?, rate? }, aspect?,
grade?, grain?, weave? }`; `H2R.coldClock` is exported.
**Rewind montage (owner 2026-11-20, E038: "rewind all the way back to the cold open's first picture, 1–2 s longer; the scrub sound is
not a tape").** `voice.cold_open_rewind_s` (2.0, tts.py) adds that many seconds after the last cold line. Give the last cold line extra
pieces AFTER the freeze piece: `{ id: "<last line shot>_N", src, window, reverse: true, share }`, one per earlier cold picture in reverse
order (the freeze piece's own `_1` first, the opening picture last), shares = seconds (≈ 0.22 each). cold-open.mjs plays each window
BACKWARDS (`time.offset` = window end, negative speed, no SFX), marks them `cold.rw` (drained, tracking lines, ◀◀, shake) and the last
`cold.end` (white frame into the card); the freeze piece gets `cold.out.tail` (no white frame there). build.mjs runs ONE tape-rewind
sound from the freeze to the cold scene's end: **`rewind-std` = THE standard rewind (owner 2026-11-21, `ref & docs/sfx/Rewind - Sound Effect.mp3`, 2.69 s; library `fit: true` = stretched up to ×1.25 to the rewind's length, own timbre kept)** — `vhs-tape-rewind-3` only as a fallback. Every piece of a
rewind montage is < 1 s on purpose (the FLASH-CUT rule does not apply to it).
**Rhythm (planning — the look cannot fix a slow edit).** A cold open is a trailer: 6–10 pictures of 1.2–3 s (a line split with `_1`/`_2`
pieces and `share`), each shorter than the last, `speed` 1.1–1.3 (`cold-open.mjs` notes every shot that plays SLOWER than it happened —
E038 ran ×0.86–1.0), a `ramp` into slow motion (≈ 0.35) on the beat before the cut, `cam` shake allowed on a WORLD event in it (a fence
going down, a stampede starting — never on a blow). Plan the WIDE of the threat first, then closer beats.

**Card + sound.** The first Day-0 shot carries `day_card.earlier` (tts.py, `voice.cold_open_card_s` 2.4 s): "30 DAYS EARLIER" types in red
IBM Plex Mono on black, DAY 0 slams in at 0.95 s; typing + a cinematic hit. The cold scene's Situation Bar shows "DAY 30 · 21:03 · PLACE".
No extra chapter (Part 1 at 0:00 covers it); the Part 1 Short keeps the cold open and is titled by Day 0.

### H2-E037 pass D2: the flash exit (opt-in, 2026-11-30, no motion level)
When the cold open's last line IS a blinding light (an arc flash, a blast, a sun), the cut can be the white itself instead of the
freeze + rewind: the picture blows out to FULL WHITE from a point, the "N DAYS EARLIER / DAY 0" card plays ON WHITE, and the card
DISSOLVES from white into the first Day-0 shot while the letterbox opens back to 16:9. Every other cold open is unchanged.
- **Switch it on** in `h2/cast.json`: `"cold_open_out": "flash"` (or `{ "flash": { …defaults… } }`). Set it BEFORE the voice: tts.py then
  holds only `voice.cold_open_flash_s` (0.5 s) after the last cold line instead of `cold_open_rewind_s` (2.0) — an episode already voiced
  re-times with `run.mjs voice` (cold-open.mjs notes > 1.8 s of plain white before the card). A part-file `cold.out.flash` alone works
  too, but keeps the rewind gap (a long white).
- **Tune it on the LAST cold shot** of the part file (cold-open.mjs reads it, writes `stage.cold.flash`, drops `cold.out` — no freeze,
  no rewind montage: reversed pieces are an error): `"cold": { "out": { "flash": { "at": [x, y], "word": "sun" } } }` —
  `t` (shot seconds; default: the last cold line's LAST word, estimated from its place in the text), `word` (that word of the last line
  instead), `at` (stage point the light comes from — the window, the switchyard; default frame centre; `screen: true` = screen px),
  `dur` (0.25: first bloom → full white), `pre` (true: two blue-white arc stutters 0.24 / 0.11 s before), `streak` (true: a horizontal
  anamorphic streak), `tint` ("#cfe4ff": the bloom's edge), `dissolve` (0.6: the card's white → picture).
- **Engine** (stage `99z_e037d_flash.js`): mount pre hook `e037d_flash` (`cold.out.flash` → `cold.flash`, no `out`), frame hook
  `e037d_flash` (order 90): an overlay above the cold look and its letterbox — stutters, a bloom growing from `at` past the far corner,
  over-exposure (screen), the streak, then a white wash, full from `t + dur` to the cut. It runs on the shot's REAL clock (the stage
  clock of a `src` re-stage is inverted through `H2R.warp`). `H2Stage.FLASH37D = { of, realT }`.
- **Build** (build.mjs): every cold sound stops at full white; a crackle on the stutters (`electric-arc-crackle`), the boom
  (`arc-flash-boom` → fallback `fol-arc-flash-boom-1`), a ringing tone (`ear-ring`, 3 s) across the white and the card; no freeze hit, no
  rewind, no rewind sweep on the card; the cold music cue stops at full white (cold-open.mjs `tail`). The card = `overlays.dayCard(…,
  { flash, aspect, dissolve })`: white, the kick typed in dark red, DAY 0 slammed in dark ink (inline styles: SEGMENT_CSS unchanged); in its
  last `dissolve` s the text fades, the white dissolves, the black 2.2 bars shrink to 0.
- **The first Day-0 shot** needs nothing new: it plays under the card from its own 0 s (the planner opens it on the white store ceiling
  tubes and tilts down — E037 `sh_s1_007_1`). Check the join with `preview.mjs … --cards` (draws `day_card`s the way build.mjs does).
- Demo: `episodes/H2-E037_electrician_zombie/h2/_engine_D/e037D2_gen.mjs` → `stage_ep2/` (cold-open.mjs + preview `--cards`).


## Exhibit — opening frame F4 (Writing Rules v5.33, first H2-E030 v06, 2026-11-20)

Script: `> EXHIBIT · DAY N · ITEM` bar at the very top of Part 1, its own `% CAST`, 2–3 `[EXHIBIT]` lines (the first "Exhibit one: …"),
frontmatter `exhibit: { day, item, insert, payoff }`; one exhibit line comes back word for word in the scene on `exhibit.day`.
- Plan: one shot per `[EXHIBIT]` line (plan.mjs punch tag) showing ONLY the exhibit — the insert named in `exhibit.insert` (`phone_ui`,
  `paper`, `screen` …) big and legible on a dark plain plate, a slow push-in, no figure acting. No Situation Bar and no day card (tts.py:
  the exhibit bar is outside the day count, and Day 0 after it opens with no card, like a first scene).
- Build: `build.mjs` slams an "EXHIBIT 1" red rubber stamp (`overlays.exhibitStamp`, top right, worn ink) onto the scene's first shot
  with a stamp SFX; it stays until the last exhibit shot ends.
- Payoff: the shot(s) on `exhibit.day` that repeat the line show the SAME insert data (part-pack prints both sides: EXHIBIT / EXHIBIT PAYOFF).
- Chapters: "0:00 Exhibit" when the exhibit lasts ≥ 10 s (YouTube's first-chapter minimum), else it stays in Part 1's chapter;
  Shorts: the exhibit belongs to no Short (`lib/short-units.mjs`), the Part 1 Short is titled by Day 0.

## H2-E033 engine pass O (island items, 2026-11-11) — marks, signals, scanners, charges, glass doors, the fort collapse

Code: `channel/h2/stage.js` block `// ---- H2-E033 engine pass O (island items, 2026-11-11)` (additive). Demos in
`episodes/H2-E033_commando_zombie_part2/h2/_demo/` run with `node O_run.mjs validate | preview --file <f>` (a demo stage with the E033
plates): `O_marks.json` (→ `O_marks_1.jpg`, `_2.jpg`, `O_torch.jpg`), `O_collapse.json` (→ `O_collapse_1.jpg`, `_2.jpg`, `O_wf.jpg`),
`O_glass.json` (→ `O_glass.jpg`), `O_domes.json` (→ `O_domes.jpg`).

### Paper and wall marks
- **`wall_notes`** — dated notes taped up a wall (the spiral stair): `{ type: "wall_notes", notes: [{ x, y, w? (70), h?, rot?, date: "DAY 61",
  lines?: ["still here"], color?, ink?, at? }], s? (× sizes), flutter? (true), tape? (true), front? }` — cream paper, a tape strip, the
  date big in the hand font, one or two short lines. Legible from zoom ≈ 1.5 at w 70; bigger `w` / `s` for a wider frame.
- **`sketch`** — a charcoal drawing on a wall, drawn stroke by stroke: `{ type: "sketch", x, y (top-left), w, h, art: "lighthouse_stair" |
  strokes: [[[u, v], …], …] (0..1 polylines), at, dur, color? ("#2b2a28"), width?, rough? (a second faint pass), tip? (a smudge at the
  drawing point) }`. Built-in art `lighthouse_stair` (the tower, the spiral stair zig-zag, gallery, lamp room, light rays, an arrow up).
  The drawer: pose `write_board` facing the wall at the drawing's edge (pump_house_night: the wall 560–1500 × 150–700).
- **`scratches`** — fresh gouges on stone: `{ type: "scratches", x, y, n? (3), len? (46 px), angle? (72°), gap? (10), w? (4), at?, dur? (0.5),
  color?, dark? }` (fort_gate_dawn: the left gate pillar ≈ 772, 690 at zoom 2.2).
- **`glow` `pattern`** — a light flashing a signal: `glow { …, pattern: [3, 3], unit? (0.22 s on), off? (0.22), pause? (1.0 between
  groups), rest? (2.2 before it repeats), loop?, at }` — "a torch flashes three times, then three again". Use a small hard core (`r` 12–16,
  `#ffffff`, alpha 1) + a wide soft halo (`r` 120, warm, alpha 0.6) with the same pattern. You answering = the same pattern on a `glow`
  that follows his hand (`follow`, `from: "hand"`).

### Screens, scanners, charges
- **`tablet_ui` `cracked`** — `cracked: true | "tr" | "tl" | "br" | "bl"` (+ `crackSeed`): a star of cracks across one corner of the glass, the
  app still drawing under it (Mara's tablet after the blast). The held prop `tablet { cracked: true }` is the rig's (cast-items.md).
- **`face_scan`** — "the doors open for Mara's face": `{ type: "face_scan", follow: "mara" | x, y, r? (34 px), at, dur? (1.1), ok? (true
  green tick ring | false red cross blinking), panel?: [x, y] (a wall scanner lighting cyan → green, a faint fan of light at the face), hold? }`.
  Open the door (`rolldoor` / `hinge` / `slidedoor`) at `at + dur` + a soft chime.
- **`charge_set`** — the quarry charges taped to a vault wall and wired: `{ type: "charge_set", points: [[x, y], …], s?, n? (3 red
  cylinders per cluster), at?, step? (wired one after another), wire_to?: [x, y] (the site radio / firing point), armed?: t (LEDs blink),
  blast?: t (gone), color?, layer? }`. The crate of charges / a single stick in the hand are rig props (`charge_crate`, `charge_stick`).

### Glass doors (`hinge` `glass`)
`hinge { door: "<measured leaf door>", open, glass: true | { alpha? (0.22), frame? (0.07 of the width), rail?: v (a cross bar), color? (brass
"#a07a34"), tint?, tintAlpha? (0.14), reflect? } }` — the leaf cut from the painting turns see-through inside a solid frame: a figure
BEHIND it (feet above the door's `z`) shows through with a faint tint + a reflection streak; one in front can press its hands on it
(pose `{ base: "push", view: "back" }`; the one behind `{ base: "push", view: "front" }`). Works on a door painted OPEN that code shuts
(its patch still hides the painted open leaf). Demo `O_glass.json`: lamp_room_dawn `glass_door`, the turned father behind, Mara outside.
H2-E045 pass E (motion ≥ 55): on a leaf painted CLOSED the code frame, tint and streak fade in over the first 6 % of the swing — a shut glass
door shows the painting's own frame (a grey outlined rectangle stood over the shut ward door, H2-E045 look2 11:31).

### The fort collapse kit (Day 107 mass kill)
The painted hill / wall is cut out of the plate itself and moved; code stones; a soft puff dust cloud (radial-gradient puffs) that hides
the swap to a painted after-state twin. Pair with `explosion` (the charge), `fx.shake` (a collapse may shake), crowd `kill`, sfx.
- **`hill_sink`** — `{ type: "hill_sink", poly: [[x, y], …] (the mound: crest along the top, ground line along the bottom), at, dur?
  (1.3), depth? (70 px), shake? (4), dust?: false | { dust keys, wave: { dust keys } }, hang? (7 s the crest cloud lingers) }` — the plate
  inside the outline shifts down (the hill sinks, cut at the ground line), cracks run across the slope 0.35 s before, a dust cloud bursts
  along the crest and a dust wave rolls from its foot toward the camera. The land behind slides down over the gap (a band of the back wall
  can show doubled once the dust thins — hold the shot ≤ 5 s after `at`, or fade to a twin painted sunk). Demo: tunnel_mouth_dawn.
- **`wall_fall`** — `{ type: "wall_fall", poly (the wall section), base?: y, at, crack? (0.9 s before), dur? (1.6), pieces? (6 slabs),
  dir? (−1 / 0 / 1), toward? (0.4), reveal_plate?: "<twin>" (the painted rubble, shown under the dust; build/preview ship it), reveal?:
  poly, back?: colour (sky, when there is no twin), blocks? (24), color?, dust?, seed? }` — cracks run, the slabs topple and sink into the
  heap at the foot, stones bounce out, a thick dust cloud rolls out and hangs while the twin fades in. Use the twin of the SAME light
  (`fort_rubble_day` matches `fort_courtyard_day`; for the dawn beat a dawn rubble twin is needed). Demo: fort_courtyard_day → fort_rubble_day.
- **`dust_wave`** — `{ type: "dust_wave", x0, x1, y, at, rise? (0.9), h? (160), hang? (3.5), toward? (px down-screen), side? (px), n? (26),
  grow? (1.6), color?, alpha? }` — any dust cloud rolling off a line, drawn over the actors ("dust rolls over the courtyard": toward 400).

### Turret domes over painted heads (radar_mast plates)
The radar_mast plates have small turret heads painted on the round rock bases (`plates_meta.radar_mast_night.domes`: x, y, ground, h). A
code `turret_dome` must cover the painted head fully: `size` = 1.15 × h ÷ (48 × the plate scale at `ground`) — for radar_mast_night
1.8 · 1.35 · 2.0 · 1.8 · 1.92 · 1.92 · 1.83 (list order); `O_domes.json` / `O_domes.jpg`. The near roof rail (an `fg` occluder) should hide
the base of the dome at (1100, 686).

## H2-E033 engine pass 2C (2026-11-11) — doors that hand off to a twin plate, paper that fits

- **hinge `twin`** — a painted door (plates_meta `doors`) swung by `open` keys, handing off to a pixel-locked twin plate painted in
  the END state: `{ "type": "hinge", "door": "gate_l", "open": [[1.0, 1], [1.6, 0]], "twin": "island_gate_shut_dawn" }` (or `twin: {
  plate, at? (default the last open key), dur? (0 = a cut, > 0 a cross-fade), region? ([[x, y], …]), pad? (6) }`). The leaf swings over
  its patched opening as before; at the hand-off the twin's painting takes the door region (hull of the closed + open quads + the patch,
  in the plate layer) AND the finished leaf (sorted at the door's z, so it is in front of figures standing behind the door), and the
  moving leaf, the patch and the occluders' copy of the old painting go — one door in every frame, no double. With **`seeThrough:
  true`** (mesh / bar gates; cut `<plate>__iron.png` for BOTH plates with `python pipeline/h2/iron.py <plate.jpg> --rect x0,y0,x1,y1`)
  the moving leaf is only ironwork, figures behind show between the bars, the patch now hides the painted-open leaf while it moves
  (plain `seeThrough` leaves it), and after the hand-off the twin's own ironwork is the leaf. preview / build ship the twin plate (+ its
  iron png). E033 has `island_gate_dawn__iron.png` + `island_gate_shut_dawn__iron.png` (rect 760,595,1480,900). Weak: the moving leaf
  is the painted one mapped onto its swing, so mesh bars bend a little mid-swing. Demo
  `episodes/H2-E033_commando_zombie_part2/h2/_demo/E2C_hinge_twin.json` (A plain, B twin, C twin + seeThrough with Mara behind).
- **paper / wall_notes `fit: true`** — paper: text spacing scales with the sheet and wraps to it; the size is the largest ≤ `size`
  (30) × `s` at which the title + every (wrapped) line fit; margins, ruled lines, outline and shadow scale too; `s` scales the whole
  sheet (w, h, text); a wrapped line writes on as one line. wall_notes: `s` now scales each note's `h` too (before it scaled only `w`
  when `h` was given), the date and the lines shrink to the note and wrap (as many rows as fit). Without `fit` = as before (a paper
  under ~200 × 110 px overflows). Demo `h2/_demo/E2C_paper_fit.json` (left as before, right with fit).

## H2-E034 engine pass B1 (2026-11-12) — the mark, signals, the cord, the ladder bridge, the leap, the skylight, the thread, the slip

Code: `channel/h2/stage.js` block "H2-E034 engine pass B1" + rig.js block "H2-E034 engine pass B1 (rig)". Everything is opt-in (new
names / fields). Blades that stay in (thrown / left in by strike `leave` / the step `pull` that draws one out / placed `blades`) →
`baseballs.md` "Blades that stay in". Quail + outer-edge
walk → `everyday-acting.md`. Parachute + private jet → `aircraft.md`. Demos: `episodes/H2-E034_ninja_zombie/h2/_demo/B1_*.json` on the
stage `_demo/B1_stage_ep` (`node episodes/H2-E034_ninja_zombie/h2/_demo/B1_gen.mjs`, then validate / preview `--file ../B1_<x>.json`);
contact sheets `_demo/B1_stage_ep/h2/preview/B1_<x>/snaps/`.

### The school's mark (`scratches` `glyph`)
`{ type: "scratches", glyph: "circle_line", x, y (the centre), r? (px, 22), angle? (deg of the line, −24), surface?: "paint" | "stone" |
"steel", fresh?: true, cut?: [t0, t1], at?, fadeIn?, w?, color?, dark?, alpha?, rough?, seed? }` — a small circle cut by one straight
line, scratched into the surface: a pale scratch line (bare plaster under paint / fresh stone / bright metal on steel) with a dark lip.
`fresh` = pale dust specks + a faint pale halo round it; `cut` = scratched in stroke by stroke (the circle, then the line) with a bright
point at the tip; `at` + `fadeIn` = it fades up slowly (Day 41: "it is there on the wall by his head at dawn" — nobody is seen cutting
it). Any other mark: `strokes: [[[u, v], …], …]` (polylines in −1..1 × r). The old `scratches` (gouges) are unchanged without
`glyph` / `strokes`. Insert-friendly: push in to zoom 2.2–2.6 on it (r 18–24 reads); in a wide it is a small pale ring.

### Signals (already in the engine — use these)
- **Three blinks, then three again** (Day 15, a far dark roof): two `glow` objects with `pattern: [3, 3]` — a hard core (`r` 6–8,
  `#ffffff`, alpha 1) + a soft halo (`r` 60–80, warm, alpha 0.6), same `at` (set-pieces "glow `pattern`": `unit`, `off`, `pause`,
  `rest`, `loop`). Push the camera in on the roof (zoom ≥ 1.5) or the light is a dot.
- **The roof flash** (Day 59 / 60): `glint { x, y, at, dur, size, blinks? }` (one sun flash, `blinks: 2` = an answer) or a `glow`
  with `pattern: [1]`, `loop: false`.

### The cord: hook slide, hand over hand, sacks (Day 27)
- A fixed line = `rope { id, from: [x, y], to: [x, y], sag? (px), w: 3, color: "#d8d2c0" }` (array ends).
- **Step `ride_line`** `{ t, ride_line: { rope: "<rope id>", from? (0..1 along the rope from its from end, 0), to? (1), dur? |
  speed? (px/s), style?: "hook" | "hands" | <a hanging pose name, e.g. "apron_slide">, ease?, hook?: false, n? (12) } }` — the actor (`offWalk: true`, a fixed `s`;
  its `y` = the LINE) travels along the rope's sagging curve, HANGING under it. `hook` (default; never the standing rig pose of that name) = hanging from the folding hook (prop `slide_hook`, put
  in the hands for you) in pose `hook_slide`, legs tucked, speeding up (`ease: "in"`); `hands` = climbing hand over hand (cycle
  `hand_over_hand`: each hand grips and re-grips along the slope, legs swinging; slow, `ease: "none"`), ending in pose `hang_line`;
  a pose name = slide hanging in that pose. Several `ride_line` steps chain (slide down, then later climb back up from where it stopped).
- **Rope `loads`** `[{ prop? ("sack"), from: t0, to: t1, rev?: true (travels toward the rope's from end: hauled UP to the cradle),
  scale? (3), dy? (px it hangs under the line, 10), swing?, keep? }]` — several loads one after another on one line. The hauler at the
  top: `cycle: { name: "haul_line", rate: 1.1 }` (hand over hand at chest height, rocking back on each pull).

### The ladder bridge (Day 30)
- **Laid / thrown across**: `ladder { id, from, to, s?, go: { at, dur, from?, to?, arc? (px: the moving end lifts on an arc) } }` —
  start it lying on the roof (a twin plate without the painted ladder), swing the far end across the gap.
- **Step `cross_ladder`** `{ t, cross_ladder: { ladder: "<id>", from? (0.04), to? (0.96), dur?, gait? ("crawl"), tilt?: false } }` —
  on hands and knees along the ladder (the actor `offWalk`, fixed `s`, its `y` = the ladder line), tipped to its slope.
- **Kicked off**: `ladder { …, fall: { at, end?: "to" | "from" (the end that goes first, to), dur? (1.1), floor?: y (it lands,
  clatters and lies there), drop? (px before it is gone, 900) } }` — the kicked end drops off its edge, the ladder swings down about
  the other end, then falls free turning (out of the picture into the alley, or onto `floor`). Kick = pose `kick` on the actor at
  `at − 0.2`. SFX `ladder-clatter-alley` (desc "an aluminium ladder falls three floors and clatters on concrete in an alley").

### The leap and the herd off the edge (Day 30)
- **Leap + landing roll**: `go: { to (the far roof), gait: "jump", arc (px), dur, land: false }` → `go: { to, gait: "tuck_roll", dur
  ≈ 0.7 }` → pose `crouch` → `stand`. A sprint before it (`gait: "sprint"`).
- **The herd following off the edge** = the crowd behaviour `pour_edge` (`at`, `edge: [x, y]`, `from`, `speed`, `gap` 0.2–0.3, `clip`
  default: they drop out of sight behind the edge) — hundreds = a long `n` reused line; cartoon, no gore.
- **OBJ `dust_puffs`** `{ x0, x1, y (the floor line they rise from), at?, until?, rate? (puffs / s, 3) | times?: [t…], size? (px, 46),
  rise? (px, 70), color? ("#cfc8b8"), alpha? (0.55), clip?: y (only above it), seed? }` — soft dust puffs rising from below the edge as
  they land out of sight (also: rubble landing, a body hitting a floor below).

### The skylight fall (Day 30)
- **Step `fall_through`** `{ t, fall_through: true | { dur? (0.5), depth? (px, 1.4 × its height), pose? ("z_fall" for the dead,
  "jump_air"), glass?: false, hole?: { w, h } } }` — the actor (running onto the glass: `offWalk`, fixed `s`, feet on the pane) drops
  straight down through it: cut away at the surface line as it falls (`sink`), then hidden; with `glass` (default) a `glass_burst`
  of crumbs round the feet and a **`glass_hole`** in the pane. Two dead = two actors, ≥ 0.6 s apart. SFX `glass-break` at t.
- **OBJ `glass_hole`** `{ x, y (centre on the glass), w (px), h? (w × 0.32), at, color? }` — a jagged dark hole with pale broken edges
  (back layer: on the plate). The next shot: the twin plate with the pane broken (`podium_roof_broken_day`) or keep the `glass_hole`.

### Tin on a thread (Day 41 / 49)
- **OBJ `tripwire`** `{ from: [x, y], to: [x, y] (the thread's ends at ankle height), tin?: u (0..1, 0.5) | false, drop? (px, 14 × s),
  s?, color?, rattle?: [t…] (the tin jolts and swings, small sound rings), touch?: [t…] (brushed: the thread dips, the tin jerks),
  layer: "actors", z? }` — a fine pale thread with an empty tin hanging from it. Across a side-on tunnel the thread runs into the depth:
  give it a short slant (far end higher, near end lower). SFX `tin-rattle-once`.
- **Step `step_over`** `{ t, step_over: true | { dur? (1.1), d? (units across, 30) } }` — a careful high step: the lead knee lifts over
  (pose `step_over_a`), the body moves across, the trail knee follows (`step_over_b`), back to the pose before. Put t when the lead
  foot is ≈ 10 units before the thread.

### A worn item slips off (Day 47, the stethoscope)
- **Step `slip_off`** `{ t, slip_off: { item: "stethoscope" (a body item type), to: [x, y] (where it hits: the floor below the
  catwalk), end?: "clang" (steel ring — every dead head turns to it) | "land", floor?, rest?, prop? (default = the item) } }` — the body
  item is gone from t and the prop (`stethoscope`, a free / thrown prop: tubes, ear pieces, chest piece; `lying` look) falls from the
  neck, hits, bounces and comes to rest lying flat. `item` may also be HEADWEAR (`moto_helmet` …): the helmet is gone from the head
  at t and the prop (`moto_helmet`) falls from the head (`end: "land"` on soft ground). SFX `stethoscope-clang` (desc "a stethoscope falls four metres and clangs on a
  steel floor in a silent hall").

## H2-E034 engine pass B2 (2026-11-12) — the fire road, the bunker door, rain shafts, the hose, the pram

Code: `channel/h2/stage.js` block `H2-E034 engine pass B2`. All opt-in (new types / new fields). Demos `h2/_demo/B2_fire.json`,
`B2_set.json`, `B2_bunker.json` (sheets `h2/preview/B2_fire|B2_set|B2_bunker/snaps/contact-sheet-*.jpg`).

### `keypad` — a steel keypad with a small screen (Day 60)
```json
{ "type": "keypad", "x": 1080, "y": 566, "w": 58, "cover": [[0, 0], [1.2, 0], [1.45, 1]], "pry": 1.25, "code": "0417", "keys": [2.0, 3.6], "ok": 3.9 }
```
`x, y` = its centre, `w` = the steel plate's width in px (on fire_alcove the painted one is `regions.keypad` → w 58; an insert close-up
w ≈ 520 with `hud: true` so it stays fixed while the camera drifts). Four corner bolts, a dark screen, 12 keys (3 × 4) with their digits.
`cover: [[t, 0..1]]` = the steel cover over the keys, hinged on its left edge (1 = levered open: swung out to the left, the screen stays
visible); `pry: t` = it pops (sparks + a jolt — the kunai point); `keys: [t0, t1]` = the code typed digit by digit (each key lights as it
is pressed, the digits appear on the screen; `stars: true` = `****`); `ok: t` = the screen turns green with a tick; `screen` (glow
colour), `glow: false`, `rot`, `front`, `hud`. The hand: `hands: [null, [x, y]]` at the keypad (the alcove: the hero half behind the
shield's edge).

### `heat` — steel glowing red-hot ("the shield glows red a hand's width from your faces")
`{ "type": "heat", "poly": [[916, 466], [1043, 457], [1045, 864], [916, 844]], "heat": [[4.6, 0], [6.4, 0.85]], "layer": "actors", "z": 881 }`
— a deep red wash over the painted steel, an orange-hot rim, a flicker, a soft halo, heat waves rising. `poly` | `box`, `heat: [[t, 0..1]]`
(or `at` + `grow` + `die: [t, dur]`), `edge` (rim px), `shimmer: false`, `halo: false`. When the steel is a plate occluder (`fg`), sort
it just above that piece: `layer: "actors", z: <occluder z> + 1` (people standing nearer than z stay in front). The painted twin
`fire_alcove_fire` already paints the shield hot: fade to it, or use `heat` on the cold plate to show it coming up.

### `fire_jets` — wall nozzles shooting fire (the fire road mass kill)
```json
{ "type": "fire_jets", "rows": [ { "a": [55, 848], "b": [864, 583], "n": 14, "dir": [1, -0.06], "len": 760, "w": 95, "kb": 0.12 },
                                  { "a": [1900, 853], "b": [1070, 583], "n": 14, "dir": [-1, -0.06], "len": 760, "w": 95, "kb": 0.12 } ],
  "at": 1.0, "sweep": { "dur": 1.4, "from": "far" }, "until": 5.0, "sputter": 1.0 }
```
Each jet = a licking tongue of flame (red edge, orange body, yellow core) + a stream of fire puffs flowing out of the nozzle + small flames
licking UP off its top edge + a warm halo + dark smoke rolling off. `rows` (a → b = nearest → farthest nozzle, `n`, `dir` all parallel —
across the tunnel / along it — or `aim: [x, y]`, `len` / `w` px at `a`, `kb` = size at b ÷ size at a for a view down a tunnel; the
plates_meta `paths.nozzles_l / nozzles_r` give the nozzle points) or single `jets: [{ from, to | dir + len, w, endX }]`. `endX` (on a
row or a jet) = they stop where they reach that x and splash up and down the surface (the shield: fire_alcove `endX: 916`). `sweep: {
dur, from: "far" | "near" }` = the nozzles open in order along the row ("sweeps the tunnel end to end"; without it all open at `at` —
"every nozzle opens at once"); `until` = the fuel runs dry: each jet sputters (blinks, shrinks) over `sputter` s and a last smoke puff
leaves each nozzle. Each jet is depth-sorted with the actors at its nozzle's y (dead nearer than the jet stand in front of it);
`front: true` / `layer: "back"` = all over / under. The kill: the crowd's `kill { at: <at + 0.5>, dur: <sweep dur + 0.8>, order: "far" |
"near", from: <the far end> }` (they drop where they stand in waves, closed eyes, dust — never burning bodies); after it a `smoke { …,
fade: [t, dur] }` and the soot twin `fire_alcove_open`. Pair a warm `glow` (`flicker: true`) and the roar SFX (`fire-jets-roar`,
`fire-jets-sputter-out`).

### The blast door slides open (`slidedoor` on fire_alcove)
`{ "type": "slidedoor", "door": "blast", "open": [[0.6, 0], [3.4, 1]] }` + `{ "type": "plate_fade", "plate": "fire_alcove_open", "at": 3.4,
"dur": 0.25, "region": [[1400, 200], [1870, 200], [1870, 950], [1400, 950]] }` — the measured leaf (plates_meta `doors.blast`) slides right,
the opening shows the lit store room (the door's `open_plate` twin), then the painted open twin takes over. Engine pass B2: a slide door
measured with words — `dir: "right" | "left"`, `open_quad` (the opening fully open → its `travel`), `open_plate` (the opening shows that
twin unless the shot sets `insidePlate`) — now works (before, a word `dir` made the leaf vanish). Weak spot: the code leaf slides OVER
the painted frame on its right (the twin shows it gone into the wall) — keep the slide short and fade to the twin as it ends.

### `downpour` — rain pouring down a vent shaft like a waterfall (Day 37)
`{ "type": "downpour", "x": 940, "top": 182, "y": 700, "w": 120, "spread": 1.4, "at": 0.9, "pool": 190 }` — a falling column (pale water
with moving white streaks) that falls in from the shaft mouth over `grow` (0.8 s), a pale light column behind it (`light: false`),
droplets jumping up and spray at the floor, a mist cloud, ripples, a puddle spreading to `pool` px (over `poolGrow` 4 s). `until` +
`stop` (s) = it thins and the tail falls away. `n` streaks (14), `color`, `alpha` (0.55). Sorted with the actors at `y` (the dead stand
in it, the two walk in front). brant_platform_day: shafts at x 477 / 940 / 1400, mouth y 182, floor y 700 (spots `vent_l/m/r`). On the
painted rain twin `brant_rain_day` the same object (`grow: 0`, `at: -1`, `light: false`, wider `w` 160, `alpha` 0.35) livens the
painted waterfalls. SFX a loud rain-down-shafts bed + `precip` outside.

### Hose soak (Day 9): `water { actor }`, `smoke { fade }`
```json
{ "type": "rope", "style": "hose", "from": [328, 645], "to": { "actor": "you", "hand": 1 }, "sag": 60 },
{ "type": "water", "actor": "you", "hand": 1, "tip": 9, "spray": true, "w": 9, "arc": 30, "at": 1.0, "grow": 0.3, "until": 6.4,
  "aim": [[1.0, [950, 560]], [2.6, [970, 760]], [3.6, [990, 800]], [5.4, [1010, 860]]] },
{ "type": "smoke", "x": 962, "y": 798, "w": 130, "h": 160, "n": 9, "color": "#5a5c60", "alpha": 0.4, "fade": [3.6, 2.2] }
```
`water` new fields: `actor` (+ `hand`, `tip` = units past the hand along the forearm: the `hose_nozzle` mouth) = the jet leaves the held
nozzle wherever the hand goes; `aim: [[t, [x, y]], …]` = the landing point sweeps (the door, then the carpet); `spray: true` = a fan of
fine side streams + mist where it lands. `smoke { fade: [t, dur] }` = the smoke thins and dies out ("the fire burns itself out"). The
actor holds `prop: { type: "hose_nozzle" }` with `hands` raised / lowered on the aim beats; the hose = `rope style: "hose"` from the
cabinet (corridor_dusk spot `hose_anchor`) to the hand; a `wet_sheen` on the carpet after. Keep steam (a white `smoke`) small: a big
white puff reads as a blob.

### `pram` — a classic pram (Day 9, Day 19)
`{ "type": "pram", "id": "pram", "x": 1150, "y": 812, "face": 1, "rock": [2.3] }` + the actor step `{ "t": 1.9, "grip": { "obj": "pram",
"hand": 1 } }` — a dark blue bassinet on springs with a folding hood, four spoked wheels, the handle bar at the back (face 1 = handle on
the LEFT). `rock: [t, …] | [[t, amp]]` = one rock forward-back on its springs (1.4 s), `hood: 0..1 | keys`, `roll: [{ at, dur, to: [x,
y] }]` (pushed, wheels turn), `color`, `s` / `scale`, `z`. `grip: { obj: "<pram id>" }` puts the hand on the handle and it moves with the
rock ("he stops by the pram and rocks it once"). corridor_pram_dawn PAINTS a pram outside the middle door: there, cover the painted one
exactly with the code one (≈ x 1000, y 812, check the size) or stage the rock on corridor_dusk.

### `plate_fade` on plates with a painted margin (fix 2026-11-12)
A twin with plates_meta `ext` now fades in from its own `<twin>__ext.jpg` at its own margin, and the sweep / `region` mask span the whole
extended picture: with the camera below zoom 1 the fade covers the margin too (before: a 1920 × 1080 twin left a seam round it — cabin_night →
cabin_open_night). preview / build ship the twin's `__ext.jpg`. On by default from H2-E034 (cast.json `episode` ≥ E034); older (rendered) episodes keep the old fade unless the object has `ext: true`;
`ext: false` = the old 1920 × 1080 fade. Demo `B2_fade_ext`
(`h2/_demo/B2_flight.json`, zoom 0.8).

### The bunker screen + the star on the cloth (Day 60) — a recipe, nothing new
- The monitor: `{ "type": "screen", "app": "cams", "quad": <plates_meta bunker.screens.monitor>, "cols": 1, "title": "SOUTHGATE SQUARE",
  "clock": "07:41:12", "feeds": [ { "label": "SQUARE · ROOF", "scene": { "plate": "square_dawn", "cam": { "from": [1690, 370, 4.2] },
  "actors": [ { "who": "your_training_brother", "x": 1700, "y": 402, "s": 0.55, "z": 5000, "do": [ { "t": 1.2, "pose": "raise_hand" },
  { "t": 3.0, "pose": "stand" }, { "t": 3.4, "fade": 0.35 } ] } ] } } ] }` — one feed fills the monitor (CCTV look, REC, clock). The shot's
  own actors (You + Lisa at the desk) stay in the shot — fix 2026-11-12: before, in the browser any scene feed pulled every actor of the
  shot into the monitor (each mounted stage now finds its own layers; demo `B2_bunker_desk`). A figure on a roof needs `z` above the
  plate's roof occluders.
- The readable beat ("raises one hand, then is gone"): the same scene as a full shot with `cctv { label, cam, clock }` (set-pieces
  "Real scenes in the feeds") — demo `B2_bunker_cctv`; then cut back to the monitor.
- The desk: free props `{ "type": "prop", "prop": "cloth", "x": 1560, "y": 652, "scale": 2.6, "color": "#141416" }` + `{ "type": "prop",
  "prop": "shuriken", "x": 1560, "y": 645, "scale": 2.6, "points": 8, "lying": true }` (spots `desk_cloth_anchor`, `contract_anchor`) — give
  them `front: true`: the bunker's desk occluder hides a free prop on the desk top otherwise; the page = `paper` (also `front: true`) (its text in an insert / `paper` lines on a close-up). At the wide desk framing they are small — push in (zoom ≥ 2.4).

## H2-E034 engine pass C (2026-11-12) — flash objects, prop options kept, glow over the figures, doors inside occluders

Code: stage.js block "H2-E034 engine pass C" (+ rig.js `setProp`: `wrap` redraws a held prop). Demo
`episodes/H2-E034_ninja_zombie/h2/_demo/B1_C.json`, sheets `_demo/B1_stage_ep/h2/preview/C_items/snaps/`.
- **Memory flash `objects`**: `stage.flash[k].objects = [ …any stage objects… ]` in the FLASH plate's coordinates (the anchor + the school
  mark `scratches { glyph }`, a `prop`, a `glow` …) — drawn inside the flash with its memory look, following its `cam`, beside its
  `actors` (no steps). Scale / ground lookups read the flash plate; give `s` where an object needs one.
- **Prop options carry over**: a later step that gives the SAME prop type again keeps the earlier one's look options — `wrap`,
  `suppressor`, `scope`, `color`, `points`, `size`, `short` — unless it names them (`wrap: false` takes the cloth off). `wrap: true` in a
  later step switches the cloth on mid-shot. Grip / aim options (`reverse`, `rot`, `hand`) are NOT carried.
- **`glow` `over: true`** (or `layer: "front"`) — drawn over the figures with `blend: "screen"` (default; `blend: false` = normal) so a
  red-hot shield / a fire lights the faces in front of it.
- **Doors inside an occluder** (data, no engine change): a measured plate door whose four corners lie inside a plate occluder is lifted
  just above it ONLY when it has no `z` of its own; a measured `z` below the occluder's z keeps the occluder's copy of the closed painting
  on top, so the door never seems to open. market_cross_day `doors.hatch` has `z: 895` under `booth_low` (z 896): delete that `z` (or
  set 897), or give the shot's object `"z": 897` (`{ type: "hinge", door: "hatch", open, z: 897 }`). Its `open` corners swing the leaf
  only 3 px past the hinge (an edge-on sliver): for a leaf that reads, e.g. `open: [[1066, 832], [1041, 806], [1041, 892], [1066, 926]]`.

## Set pieces (H2-E035 chef)

Engine pass B, 2026-11-15 (`channel/h2/stage.js` block "H2-E035 engine pass B"; rig.js: prop `kitchen_trolley` + the motion-12 cleaver,
`guide/fight-matrix.md`). Everything is opt-in: new types or a new field on an old object. Demo shots on the real E035 plates:
`episodes/H2-E035_chef_zombie/h2/_demo/B_gen.mjs` → `B_sets.json` (validate / preview `--tag B` on the episode dir). `at` on every object
below still means "on from `at`" EXCEPT `plate_drop` (drawn from the start: `at` = the release) and glass_burst `bulge` (before the burst).

### `plate_drop` — a painted thing cut out of the plate falls (the Day 30 screen wall)
`{ type: "plate_drop", id, poly | pieces: [{ poly, delay?, dur?, dy?, dx?, rot?, scale?, pivot?, bounce?, topple? }], at (release), dur?
(0.75 free fall), dy? | floor?: y (its bottom edge stops there), dx?, rot? (deg), scale? (< 1 = falls AWAY: a view from above), pivot?,
release?: { side: "left" | "right" (lets go first), t? (0.18), deg? (7) }, hang?: { deg? (0.6), period? (3), pivot?, phase? } (sways before
`at`), hole?: "always" (with `hang` and no `at`: a painted thing that only SWINGS), bounce? (10), topple?: { dur? (0.45), k? (0.24) } (after
the floor it slaps over toward the camera, its dark back up), reveal_plate?: "<twin painted after>" (fills where it hung), patch?: [dx, dy]
(the plate copied from an offset fills the gap instead; with reveal_plate too the twin comes only at the settle — needed from ABOVE, where
the wreck lies inside the outline it hung in), back? (colour), settle?: { at?, dur? } | false (whole-frame crossfade to reveal_plate,
default 0.9 s after the last impact, 1.4 s), cover?: poly (from the settle the twin's wreck inside it is drawn OVER the crowd: bodies under
it hidden), dust?: false | { size? (1), color? ("#a39d93"), …dust keys, wave: {…} }, debris? (30), shake? (px 14 at the last impact,
added to fx.shake — a collapse; false = none), shadow?: true (+ floor), front: true (side view: over the crowd) | layer: "actors" + z (from
above: behind the truss occluder and the hero), seed? }`. Points for ropes: `{ obj: "<id>", pt: "tl" | "tr" | "bl" | "br" | "top" |
"centre" | [x, y] | "p1:tl" }` — they move with the piece. `H2Stage.OBJ.plate_drop.impact(o)` = the last impact time.
- **The plate's own occluder of the thing must go**: `stage.fgOff: ["screen"]` on truss_view_night (its `screen` occluder would keep the
  painted screen on top).
- Recipe, side (skyring_stage_dark_night): pieces screen `[[572,156],[1342,156],[1342,584],[572,584]]` + the two hanging speaker stacks
  (`[[414,276],[528,276],[528,449],[414,449]]`, `[[1379,276],[1493,276],[1493,449],[1379,449]]`, `delay` 0.1 / 0.16, `dy` 300, `rot` ∓24,
  `topple: false`), `at` 3.2, `dur` 0.62, `floor` 735, `release: { side: "right", t: 0.22, deg: 5 }`, `topple: { k: 0.32 }`, `front: true`,
  `reveal_plate: "skyring_stage_fallen_night"`, `cover` [[540,600],[1420,600],[1500,960],[480,960]]; crowd on the stage (area
  [640,765,1280,815]) with `kill: { at: ≈ at + release.t + dur, dur: 0.3, frac: 0.9, order: "near" }`; the two inner painted straps hidden
  with `plate_patch` strips from ±40 px along the truss and code straps on top (below). Demo `B_drop_side`.
- Recipe, from the truss (truss_view_night): poly `[[498,540],[1426,540],[1426,842],[498,842]]`, `dy` 40, `scale` 0.55, `pivot` [960,690],
  `layer: "actors"`, `z` 1000 (under the truss occluder), `patch: [0, -210]`, `reveal_plate: "truss_fallen_night"`, `dust: { size: 0.7 }`,
  `fgOff: ["screen"]`. Demo `B_drop_truss`.

### rope `style: "strap"` — orange ratchet straps that fray, snap and whip
`rope { style: "strap", from, to ([x, y] | { actor, hand } | { obj, pt }), w? (7), color? ("#e8742a"), sag?, ratchet?: u (0.25; false),
cut? (u, 0.6), fray?: 0..1 | [[t, v]] (the band thins at the cut, loose fibres), snap?: t, whip?: [x, y] | { actor, hand } (the upper end
lashes across that point first, 0.1 s — the hero's palm), lowerFor? (s, 0.9: the lower end stays, then goes with the load) }` — a flat band
with an ink edge and a light core; after the snap the upper end recoils up to a short swinging tail, the lower end swings down from `to`
(riding a plate_drop point). Painted straps under it: hide them with a narrow `plate_patch` first. Demos `B_drop_side` (two), `B_strap_cut`
(the cut with a cleaver, kneeling on the truss, `whip` to his hand; give him `z` above the truss occluder).

### `mullions` — the turning floor (window bars + warm reflections sliding past)
`{ type: "mullions", region? (poly: only inside — a hall's glass wall), gap? (260), w? (26), color? ("#161c22"), edge? ("#55636e"), speed?
(px/s, −70; + = right), bars?: true (false = reflections only), refl?: true | false | { n?, color? ("#ffcf8a"), alpha? (0.13) }, stop?:
{ at, dur? (2.6), shudder? (7 px) }, start?: { at, dur? }, tilt?, y0? / y1? }` — behind the actors. "The city slides past the glass":
city_*_dusk, `speed` −90, `gap` 300, `w` 30 + a slow camera pan the other way (`cam.from` x 1010 → `to` 910). The hall: `region` = the
glass band (skyring_hall_dusk ≈ box 560–1660 × 380–640), `bars: false`. "Shudders to a stop": `stop: { at, dur: 2.6, shudder: 8 }` + a
small `fx.shake` at the end. Demos `B_turn_city`, `B_turn_hall`, `B_stop_city`. city_district_dusk has a painted arched frame at both edges.

### plate_fade `flicker` — lights stuttering
`plate_fade { plate, at, dur, flicker: [[t0, t1], …], flickerRate? (9 Hz), seed? }` — inside each window the faded picture flashes on / off
irregularly; outside, the fade as written. Day 13: on skyring_hall_wreck_night `plate: "skyring_hall_dark_night"`, `at` 0.6, `dur` 0,
`flicker: [[0.6, 2.2]]` (dark after). Demo `B_flicker_hall`.

### `door_rack` — the tall wheeled steel rack, pulled off the wall and wedged across the swing doors
`{ type: "door_rack", x, y (floor under the middle of its front), w (front posts), h (castor top → top shelf), shelves? (4), depth? (0.16),
depthY? (0.25), color? ("#a3adb4"; "#7d868c" on the dark plates), lay?: "upright" | "side", moves?: [{ at, dur, to: [x, y], ease? }]
(rolled across, rocking on its castors), bend?: 0..1 | [[t, v]] (bows toward the camera; > 0.6 the shelves crease), skid?: [[t, px]]
(toward the camera, "a hand's width" ≈ 20), dx?, shake?: [[t, dur, amp]], z? }` — sorted with the actors. The kitchen_doors wall rack =
`x` 251, `y` 790, `w` 377, `h` 432 (plates kitchen_doors_norack_lit / _dark have it removed: Day 0 `moves: [{ at, dur: 2.4, to: [960,
790] }]`); across the doors `x` 960, `y` 792, `w` 440. Doors pushed a finger's width: `hinge { door: "swing_l" | "swing_r", open: [[t, 0],
[t + 0.15, 0.06], …], shake }` (kitchen_doors_* meta). Day 21 / 23 / 29 = `bend` 0.3 / 0.5 / 0.85 + `shake` on each hit. Demos
`B_rack_carry`, `B_rack_doors` (both on the norack twin with the doors given as demo `stage.doors` until it is measured).

### `porthole` — grey faces at a round door window, the glass cracking
`{ type: "porthole", x, y, r (the GLASS circle), actors?: ["<key>", …] (W01 actors standing behind the door: drawn ONLY inside the glass),
faces?: [{ at?, until?, dx?, dy?, s? (0.55), palm?: true, press?: [[t0, t1]] }] (code heads instead), tint? (0.28), crack?: { at, dur?
(0.45), x?, y?, len? }, bang?: [[t, dur, amp]], z? }`. z order: door leaves (hinge z 748) < the dead behind (`z` 752, pose `z_front`, feet
≈ y 760) < the porthole (`z` 760) < the rack (792). kitchen_doors glass: left (859, 417) r 33, right (1063, 417) r 33. On the measured
kitchen_doors plates drop the occluders `porthole_l` / `porthole_r` / `shelf_rack` (`fgOff`) when the rack stands across. Demo `B_rack_doors`.

### `food_lift` + slidedoor `dir: "up"` — the dumbwaiter
`{ type: "food_lift", id, hatch: [x0, y0, x1, y1] | door_ref: "<plates_meta slide door>" (its quad = the hatch, its strip = the door strip),
car?: [[t, dy]] (the painted car moved: + down / − from above; the shaft dark behind, cut to the opening), cover?: [{ box, from?: [dx, dy] |
color? }] (hides painted bits of the car — kitchen_pass_lit's middle shelf: `box: [1060, 532, 1224, 560], from: [0, -44]`), door?: [[t,
0..1]] + strip? (its own door; or the slidedoor below), bell?: { x, y, rings: [t…] | [[t0, t1]], box? (the painted bell, jiggled) },
button?: { x, y, r?, on: [[t0, t1]] | t, color? }, squeal?: [[t0, t1]], z? }` | a code car in a cutaway `{ x, y: [[t, y]], w, h, cable?,
color? }`. Riders: actor `ride: "<id>"`, `seat: "in"` (folded `hug_knees`, sized to the car, `fit` ×), cut to the opening. `grip: { obj:
"<id>" }` = the call button. Points `button`, `bell`, `car`.
- **slidedoor `dir: "up" | "down"`** (plates_meta door `{ kind: "slide", dir: "up", quad, painted: "open" + strip | "closed", inside?,
  travel?, panelRows? }`): the hatch panel slides up into the wall (clipped to the hatch). Painted open (kitchen_pass_lit `hatch`): the
  moving panel = the painted bottom strip with the handle + steel stretched from 3 rows under the handle; painted shut (loading_dock
  `hatch`): the painted panel is cut and slid up over `inside`. `{ type: "slidedoor", door: "hatch", open: [[t, 1], [t + 0.9, 0]], z }` —
  with a rider give it a `z` above the food_lift's (default the hatch bottom + 220).
- servery17's flap: the plain `hinge { door: "hatch_flap", open }` (meta leaf with `hinge: "top"`; `z` 900 to close over a rider).
- Demos `B_lift_pass` (button, bell, Ivy folded, the door down, the car leaves), `B_lift_servery` (car arrives from above, the flap),
  `B_lift_shaft` (code car down the cutaway).

### `hand_wheel` — the red iron wheel turned for rescue
`{ type: "hand_wheel", id, x, y (hub), r (rim outer), rim?, spokes? (6), angle0? (deg of a spoke), handle? (1.3 r), hub?, crank?: { angle,
r }, turn?: [[t0, t1, turns]], color? ("#8f3a2f"), back?: "<wall colour>" (covers the painted wheel: a disc to just past the rim + a band per
painted handle + the painted crank), backR?, shaft?: { to, w }, label?: { text ("\n" = new line), x, y, w, h, size?, font?, color? },
squeal? }` — the hand follows the crank: actor `grip: { obj: "<id>", hand }`. pastry_wheel: `x` 1172, `y` 565, `r` 126, `rim` 17, `angle0`
−96, `handle` 164, `hub` 45, `crank: { angle: 134, r: 161 }`, `back` "#4f575e", `shaft: { to: [1318, 569], w: 15 }`, the enamel plate
`label: { text: "TURN FOR\nRESCUE", x: 1403, y: 483, w: 92, h: 60 }`. Demo `B_wheel`. The crank's far side is out of a standing figure's
reach (the arm straightens toward it): stand him at x ≈ 1000 and keep each shot's `turn` short, or cut between half turns.

### paper `chalk: true` — chalk on a blackboard
`paper { chalk: true, x, y (centre), w, h, title?, lines, write?: [t0, t1] (letters appear in order), size? (38), color?, align?, lead? }`
— white chalk letters (H2Hand) with a broken grainy stroke and a faint smudge. Legible at zoom 1 from size 34 (kitchen_pass board `x` 1478,
`y` 436, `w` 290, size 34: "WATER / FOOD / 2 WAYS DOWN"); "2 INSIDE / DAY 44" size 44 on the kitchen_lit board (468, 486). Demos
`B_chalk`, `B_chalk_close`.

### glass_burst `bulge` + `shards` — the glass screen giving way
`glass_burst { …, bulge?: { at, dur?, px? (14) } (a bowed sheen + strain lines before the burst), shards?: { n? (14), size? (22), slide?
(320: they skid across the floor toward the camera), ground? } }`. The crowd: `behavior: "bang"` (or idle + `restless`) behind the pane, then
a `move` / `enter` phase through it. backstage_corridor: the meta glass occluders (`glass_l` / `glass_r`) stay after the burst (no twin
without the glass) — keep the crowd out of the pane outline after the burst, or cut. Demo `B_glass`.

### Kitchen bits
- Gas burners: `fire { gas: true, x, y, w: 34, h: 16 }` at kitchen_lit `spots.burner_*` (y 604); a pot = `prop { prop: "pot" }` + steam =
  `smoke { color: "#ffffff", alpha: 0.35, w: 60, h: 160, n: 6 }`.
- The hood ROAR: `plate_patch { region: <the hood>, from: [0, 0], shake: [[t0, t1, amp]] }` (new `shake`: the patched piece rattles; also the
  trawler's hold hatch jolting) + **`vent_air`** `{ area: [x0, y0, x1, y1], to?: [x, y] (the intake) | dir?: "up" | "down" | "left" |
  "right", on?: [[t0, t1]], n? (12), speed? (240), len? (90), wave? (6), color?, alpha? (0.22) }` — faint wavy air lines sucked up a hood.
- The meat trolley: the old `trolley` prop is a wire SHOPPING trolley — use the new prop **`kitchen_trolley`** `{ color?, load?: "meat" |
  "boxes" | "pots", handle?: −1 | 1, lying? }` (two steel shelves, posts, castors, a push bar). Demo `B_kitchen`.

### prop `hide` / `clip` / `ring` — the phone down the ice chute
`prop { …, hide?: poly (not drawn inside it: the chute beyond its mouth), clip?: poly (drawn only inside), ring?: [[t0, t1]] (rings + a
screen glow ride on the prop), ringScale?, glowColor? }`. ice_chute_roof_dawn: the phone slides down the trough (`go` ease "in") and
vanishes into the roof slot (`hide` [[740,536],[1010,536],[1010,760],[740,760]]; `layer: "actors"`, `z` 560 so the `chute_upper`
occluder does not hide it); market_stalls_dawn: out of the chute end (600, 470) onto the floor (`go` with `arc`, `spin`), `hide` the duct
box (520, 0, 680, 505), `ring` once it lands. Demos `B_chute_roof`, `B_chute_market`. The free phone is small at the plate scale — push in.

### The trawler: hinge `sway`, cam `sway`
- **hinge `sway: { amp (of 90°), period? (3.2), at?, phase? }`** — the leaf rocks round its `open` (measured or code doors).
  trawler_deck_dawn `{ type: "hinge", door: "hatch_cover", open: 0.8, sway: { amp: 0.2, period: 3.4 } }` + `fgOff: ["hatch_lid"]` (the
  painted lid's occluder) + `impact` at the swing peaks (t = period / 4 + k × period) on a head beside it.
- **cam `sway: { roll? (0.5°), period? (7), heave? (px), phase? }`** — the whole picture rolls slowly (it becomes `cam.roll` keys; the view
  zooms in just enough to keep the corners on the plate) and rises / falls by `heave`.
- The locked hold hatch knocking: `thuds { points: [[1145, 790]], times }` + `plate_patch { region: the hatch, from: [0, 0], shake }`; the
  mast lantern `glow { x: 1590, y: 190, r: 80, color: "#ffcf6a", flicker: true }`. Demo `B_trawler`.

### Also new
- `stage.doors: { name: <door like plates_meta.doors> }` — a door measured for ONE shot (demo / test shots; episode doors belong in
  plates_meta); used only when the plate's meta has no door of that name (hinge, rolldoor, slidedoor, shutter).
- `door_rack`, `porthole`, `food_lift` are sorted with the actors by their `z` (`layer: "back"` / `front: true` opt out).

## Engine pass (H2-E035 fix, 2026-11-15) — a screen painted in perspective (`screen { quad4 }`)
- **`screen { quad4: [tl, tr, br, bl], slices? (32), … }`** (also `screen { app, quad4 }`) — the four painted corners of the screen FACE
  in stage px, used instead of the three-corner `quad` when the plate paints the screen in perspective (a trapezoid: one edge nearer and
  taller, top and bottom edges sloping toward each other). The old `quad` is an affine map: the picture becomes a parallelogram whose
  far edge slopes the wrong way and spills off the painted face (the H2-E035 LED wall). `quad4` maps the same W × h local picture
  (`insert`, `lines`, `ui`, `app`) with the true projective map, drawn as a mesh of exact-affine triangles: `slices` cells along the
  axis with the stronger perspective, and as many rows across it as keep every cell flat within ~0.15 px (no zig-zag lines, no
  seams). The opaque backing (`bg`), the glow and the dark bezel are drawn once in stage px. Opt-in: `quad` shots render as before.
  Measure the corners with `pipeline/h2/plate_zoom.py <plate> x0,y0,x1,y1 out.png --quad tl,tr,br,bl` and store them in
  `plates_meta[plate].screens.<name>4` (H2-E035: `skyring_hall_*` → `screens.led4`). A screen seen front-on keeps `quad`.

## Set pieces (H2-E036 SWAT)

Engine pass B, 2026-11-15 (`channel/h2/stage.js` block "H2-E036 engine pass B" + two opt-in hooks: crowd `kill.fire` in crowdKills,
plate_drop `lean` in the E035 block; rig.js props `braid_cut`, `scissors`, `headset` → `guide/cast-items.md`). Everything is opt-in. Demo
shots on the real E036 plates (demo `stage.grounds`): `episodes/H2-E036_swat_zombie/h2/_demo/B_gen.mjs` → `B_sets.json` (validate /
preview on the episode dir `--file h2/_demo/B_sets.json --tag B`). Vehicles (`swat_truck`, `box_truck { view: "rear" }`): `guide/vehicles.md`.

### `fuel_sheet` — spilled fuel spreading, lit, a wall of fire (the Day 30 mass kill)
(At motion 30: soft edge, rainbow sheen, a continuous fire sheet, the dead sinking — "Fire on still water (motion 30)".)
`{ type: "fuel_sheet", id, poly (the sheet at full spread, measured on the plate's ground), from: [x, y] (the source: pits / hose),
at (it starts to run), dur? (4 s to fill the outline), persp? (0.45: y distances count ÷ persp, so it spreads wide and flat), color?
("#434a55"), alpha? (0.42), sheen?: true | false | "strong" (rainbow film + drifting glints), edge? (0.06: wobble of the wet front),
ignite?: { at, from? (default `from`: where the flare lands), speed? (px/s along the ground, 520), h? (flame height in figure units at
that spot, 1), w? (width factor, 1), n? (tongues, 80), low? (0.45: the height a spot burns down to), burn? (s to get there, 4), bands?
(9: depth bands the flames are sorted in), smoke?: true, glow?: true, front?: true (a glowing line racing ahead), wind? (px/s the smoke
drifts, 40), die?: [t, dur] }, burnt?: true (the sheet goes black under the fire), flames?: "actors" (default: sorted with the figures
in depth bands — a body in front of a band is drawn over its flames) | "front" | "back", seed? }` — the sheet lies on the ground (behind
the figures); the fire front spreads from `ignite.from` at `speed` (and waits for the fuel where the sheet has not reached yet), each
spot flares up, roars, then burns lower; heavy black smoke rolls off the burning spots; an orange glow over the fire.
- **`ignite.bed: false`** (H2-E045 pass E, any level): no glowing bed under the fire sheet (motion 30's orange glow masked to the sheet). At
  motion ≥ 55 a sheet with `alpha: 0` (an invisible carrier: fire running over stalls / a slope seen from above) has no bed by default
  (`bed: true` keeps it) — the bed read as a lit haze box with straight sides round the stalls (H2-E045 look2 28:11 / 28:33).
- **Fire glow (H2-E045 pass F, motion ≥ 55, every motion-30 fire sheet — `fuel_sheet` ignite and every `path_fire`):** each depth band gets
  a GLOW layer under its fringes — the row's outline filled + stroked (0.4 × flame height) in warm orange, blurred (≈ 0.3 × the flame height),
  `mix-blend-mode: screen`, opacity 0.9 — so each burning patch throws a halo of light onto the roofs / grass it burns; the dark outline layer
  drops to 0.6. Before, the fringes read as flat orange stickers (look3 28:11 MK1).
- **The herd caught**: crowd `kill: { fire: "<fuel_sheet id>", frac? (1), style? ("mix"), fall?, jitter? (0.25), fx? }` — each member drops
  the moment the fire front reaches its feet (a dry puff, eyes closed, lies still; cartoon, never gory); members never on the sheet live.
  Works with a moving crowd (the herd running into it). `OBJ.fuel_sheet.ignAt(o, x, y)` = when the fire reaches that point (null = never).
- **Seen from above** (a plan-view plate): `view: "top"` on the fuel_sheet / path_fire — "Top-down fire (H2-E045 pass I)" below.
- **Painted fire (motion 13, H2-E036 fix pass 2026-11-16, stage.js `F13`)**: the ignite flames and every `fire` object (not `gas`) are drawn
  as real cartoon fire instead of single orange triangles — each flame = 2–4 licking tongues of varied height, each flickering and swaying
  on its own, a dark-red → orange → yellow gradient with a thin red outline, an inner orange tongue, a soft blurred pale-yellow core and a
  blurred glowing bed that joins neighbours into one burning mass; embers rise from the lit flames; the sheet's smoke is heavier (54
  darker puffs, higher, wider). Automatic at motion ≥ 13, no new fields; motion < 13 keeps the old flames frame for frame.
- Recipe (gate_wall_fallen_dawn, Demo `B_fuel_gate`): sheet `[[1330,900],[700,915],[200,890],[80,800],[150,700],[420,664],[800,650],
  [1080,642],[1250,690],[1340,800]]`, `from` [1250, 880], `dur` 3.6; the flare `flare_shot { from, to: [1000, 860], at: 5.2, dur: 0.9 }`;
  `ignite { at: 6.1, from: [1000, 860], speed: 420, h: 1.0, n: 120, low: 0.35 }`; a 70-strong crowd running in with `kill.fire`. Keep the
  sheet in the middle ground: flames near the lens are figure-tall and wall off the picture. The painted states (gate_fuel_dawn,
  gate_fire_dawn, apron_hall_fire_dawn, terminal_fire_dawn) carry the later shots; a `fire` / `smoke` on top where it must grow.
- The bowser park (Demo `B_bowser`): lids levered off = `plate_drop { poly: <lid>, at, dur: 0.45, dy: 0, dx: ∓170, rot: ∓6, bounce: 2,
  reveal_plate: "bowser_park_fuel_dawn", settle: false, shake: false, dust: false, debris: 0, front: true }` (lid 5 = [[880,987],[1037,987],
  [1043,1047],[875,1047]], lid 6 = [[1104,987],[1269,987],[1277,1047],[1101,1047]]); vehicle `bowser` + `fuel_hose { from: <reel>, to:
  <nozzle on the ground>, reach }` + `water { from: <nozzle>, to, color: "#b8ae8c", core: "#f2ecd8", grow: 0.3 }` (the gush) + `fuel_sheet`.

### `fire_sectors` — interlocking fields of fire (the Day 57 firing line)
`{ type: "fire_sectors", shooters: [[x, y], …] (each rifle on the rail), far: [[x0, y0], [x1, y1]] (the far edge, split evenly) | ends:
[[x, y], …] (n + 1 points), overlap? (0.15 of a sector each side: neighbours overlap), at?, until?, grow? (0.9 s: drawn out from the
rail), colors? (["#ffd34a", "#8fd8ff"] alternate), alpha? (0.12), lines?: true (dashed sector edges), hold?: [[x, y], …] (the line the herd
breaks against: dashed white, appears after the wedges), actors?: [key | null, …] (sector i flares for 0.12 s at each round that actor's
`gunfire` fires), flash? (0.2 extra alpha) }` — a tactical overlay on the ground, behind the figures. stands_rail_lines_night (Demo
`B_sectors`): ten shooters at y 905 x 120…1740, `far` [[160, 540], [1760, 540]], `hold` along the near grass edge [[300,604],[620,626],
[960,632],[1300,626],[1620,604]]; officers = back-view actors at the rail (`pose: { base: "aim", view: "back" }`, `offWalk`) with `gunfire`
`target` points on the track, the crowd's `kill` waves (`order: "near"`, `from` the rail) on the same beats. Show it once (the plan), then
let the painted lines + the volleys carry the fight.

### `strip_curtain` — hanging steel / PVC flaps in a doorway (the belt tunnel, cold doorways)
`{ type: "strip_curtain", quad: [tl, tr, br, bl] (the curtain plane: top rail + the strips' bottom ends, measured), n? (9), color?
("#5d666e"), alpha? (1; clear PVC ≈ 0.5), inside?: "<colour>" | false (filled behind the strips — covers the painted ones: daylight
beyond = a pale colour, a dark hall = dark), part?: true (any actor or crowd member whose feet are inside the doorway's span pushes the
strips aside and lifts them), reach? (px, 60), burst?: t | [t…] (they fling apart and swing back — the dead bursting through), sway? (px,
2: idle), dir? (1), z? (default its bottom line) }` — sorted with the figures. tunnel_dark (Demo `B_tunnel`): the landside flaps RIGHT =
quad [[1536,341],[1920,298],[1920,780],[1536,733]], `n` 11, `color` "#56606a", `inside` "#c9d0cb", `z` 700; the near flaps LEFT = [[0,38],
[230,43],[235,998],[0,998]], `n` 7, `color` "#2c3237", `inside` "#11161a". gate_wall_* the belt-tunnel flap in the pit ≈ [[1515,805],
[1790,805],[1790,935],[1515,935]] (`inside` dark).

### `cargo_box` — a silver ribbed cargo container (the wall being built, Day 0)
`{ type: "cargo_box", id?, x, y (the ground under the middle of its near face), s? (else the plate's scale there), view? ("long" | "end"),
len? (units, 330 ≈ 6 m), h? (140), wide? (end face, 140), depth? (units: the other face in 3/4, + = recedes right, − left), top? (units:
the roof seen from above), color? ("#c3c9ce"), moves?: [{ at, dur, to, ease? }], grind?: true (dust + a scrape at the base + a judder while
it moves), tilt?: [[t, deg]], pivot?, shake?: [[t, dur, amp]], z? }` — sorted with the figures. "Ortiz shoves a container into place":
`forklift` + `cargo_box` with the same `moves` timing (the box's x = the fork tips + half its length). Demo `B_cargo`. The containers of
the finished wall are PAINTED (gate_wall_*): a code box only while it moves, then cut to the plate.

### plate_patch `bulge` / `thumps` — the cold-store door pushed from inside (Day 7)
`plate_patch { region: <the door>, from: [0, 0], bulge?: px | [[t, px]] (swells toward the camera: wider by that many px at the edge,
half as much in height, standing on its foot), thumps?: [t…] | [[t, px]] (a shove: swells 6 px (or px) in 0.07 s and springs back),
bulgeAt?: [x, y] (default the bottom middle) }` — coldstore_door_day door = [[813,409],[1093,409],[1093,758],[813,758]]; keep it ≤ 10 px
(Demo `B_coldstore`: bulge 0 → 5, thumps 5–10 px with door-thud SFX). Then the door swings out = `hinge` on its measured leaf.

### plate_drop `lean` — tilting before it falls (Day 17: the top row leans, the top one slides off)
`plate_drop { …, lean?: [[t, deg]], leanPivot?: [x, y] (default the piece's bottom middle) }` (also per piece) — the cut piece tilts by the
keys until `at`, and the release / fall goes on from that tilt. A plate_drop with `lean` and no `at` only leans (`hole: "always"` + `patch:
[0, −112]` fills the slivers it uncovers with the sky above). gate_wall_day top row: containers [[157,409]–[380,513]], [380–611], [611–873],
[873–1169] (y 409–513); Demo `B_wall_fall`: three lean ±1–1.6°, the top-left one leans −4.5° about its bottom-left corner [157, 513],
`at` 4.1, `release: { side: "right", t: 0.22, deg: 9 }`, `floor` 640, `topple`, `reveal_plate: "gate_wall_fallen_day"` (+ settle, dust,
shake 12 — a collapse). Then the crowd pours through the gap (fallen twin).

### `drone_hud` + cams feed `hud: "drone"` — the drone's camera (Day 0 [WIDE] lines)
`{ type: "drone_hud", at?, until?, alt? (m | [[t, m]], 120), bat? (% | keys, 78; ≤ 20 red), speed? (m/s | keys), heading? (deg | keys:
the compass tape slides), clock? ("15:10:00", ticks), label? ("DRONE 1"), rec?: true, size? (1.5), color? }` — fixed over the camera
(like `cctv`): corner brackets, centre reticle, compass tape + heading, blinking REC + clock, battery, ALT / SPD, GPS. One [WIDE] drone
line = a full shot of the drone_* plate + this (Demo `B_drone`). On the tablet: `tablet_ui { app: "cams", cols: 1, title: "DRONE 1 · LIVE",
feeds: [{ label, scene | shot, hud: "drone", alt, bat, heading, tint: false, scan: false, noise: false, vignette: false, rec: false, grade:
false, hudSize? (1.6) }] }` — the colour feed with the same OSD (Demo `B_drone_tab`).

### Already in the engine (recipes, nothing new)
Cargo-hall shutters bursting open / the car-wash door / the medical-room shutter torn open = `rolldoor` on the measured door (`open`
keys; jammed = short jerks [[t,0],[t+.2,.12],[t+.5,.1],[t+.9,.45],[t+1.3,1]] + `shake`); the glass office door blown by the shotgun, the
barber's glass door, the gym fire door = `hinge` (`glass: true`) + `door_blast` / `glass_burst` (+ the twin barber_broken_day); the rocking
bus at the fence = `plate_patch { region, from: [0, 0], rock: [[t0, t1, px]] }`; the truck cab road moving past = `mullions { region:
<window band> }` + cam `sway`; the torch flame / cooking smoke = `fire` / `smoke` on the painted spots; the cockpit kit box = a `hinge` leaf
measured over the painted red box + prop `flare_pistol` in it.

## Motion 13 (H2-E036 engine pass, 2026-11-16)

With `motion: 13` (h2/cast.json):
- **A level deck seen edge-on** (plates_meta / stage `grounds` entry whose foot `line` is level, e.g. hall_stair_day `deck` at y 524):
  `size_x: [[x, px], …]` = the figure height by x (its depth runs along x), piecewise linear — no hand-set `s` needed. A foot within
  20 px of a level line, inside its x span, belongs to that ground even outside its thin `area` (before, a foot at y 506 fell to the
  plate's default ground and drew ~20 px tall). A shot's one-off `stage.grounds` now also counts at mount (strike reach, rounds, fight
  passes), not only when drawing.
- **`fuel_sheet` char** (`burnt` ≠ false): a soft, ragged, blotchy scorch (the outline warped by noise and blurred, outside the sheet's
  hard clip; darker scorch + grey ash patches) whose tone comes from the sheet's `color`; `char: { color?, alpha? (0.72), soft? (18 px),
  ragged? (120 px) }`. Shots that switched it off (`burnt: false` + soft `glow` patches, E036 sh_s5_035 / 037) are unchanged.
- **slidedoor `dir: "up" | "down"` painted closed**: the opening behind the rising / falling panel shows `insidePlate` (or the door's
  `open_plate`) instead of the flat `inside` colour (E036 sh_s10_042: give the shutter `insidePlate: "medroom_open"`).
- **`region` as a box**: any object's `region` written `[x0, y0, x1, y1]` (4 numbers) is read as that rectangle (mullions, plate_fade,
  plate_patch …) — before it drew NaN paths (E036 sh_s4_014).
- **`shake` row without an amplitude** (2026-11-21, H2-E016 sh_s5_021): `hinge` / `rolldoor` / plate doors (+ glass leaf, plain hinge,
  roll shutter, tractor) read `shake: [[t, dur]]` as amp 2 px — before, the missing amp made the leaf's corners NaN for the whole
  window (the plate leaf's clip polygon + image matrix: "Expected number" in the render log). Write `[[t, dur, amp]]`. A plate leaf with
  a non-finite corner now hides for that frame instead of drawing NaN. `nan-scan.mjs` samples every 0.1 s + just after every keyed
  time (it used to look at 5 moments only and missed this 0.2 s window; `--quick` = the old 5).

## Set pieces (H2-E037 electrician, engine pass B, 2026-11-18)

Theme park Lumen Kingdom. Code: `channel/h2/stage.js` block `// ---- H2-E037 engine pass B (theme-park set pieces …)` (before
`window.H2Stage`). Demo `episodes/H2-E037_electrician_zombie/h2/_demo/e037_B_gen.mjs` → `e037_B_demo.json` (18 shots on the real
E037 plates with demo `stage.grounds`); sheets `h2/preview/e037B/snaps/contact-sheet-*.jpg`. Regress set `e037_B`. The coaster + the
dark-ride cars are in `guide/trains.md` "Coaster train + dark-ride cars (H2-E037)", the buggy in `guide/vehicles.md`, the props in
`guide/cast-items.md` "H2-E037 pass B props".

- **`airbag`** (Gulch Town, Day 0) `{ id, x, y (the ground under the middle of its FRONT bottom edge), w? (m, 8), d? (m, 6), h? (m, 1.8),
  s?, persp? (0.06: how much of the top shows; 0.25 from a balcony), skew?, inflate?: [[t, 0..1]] (0 flat on the dirt, crumpled; it
  swells in waves while it fills), color? ("#2f6fd0"), blower?: { x, y, run: [[t0, t1]], s? } (the small blower box: fan blur, sound
  arcs, a fat hose to the bag's end), dents?: [{ at, u, k? }] (an extra knock), land? (1: the bounce when a rider arrives), z? }` — sorted
  with the figures at y. **Riders**: `ride: "<airbag id>", seat: "top@u"` (lying, default pose `lie_back`: the bag dents under her,
  dents deeper and springs back at her arrival = her `rideOn` start), `"stand@u"` (standing, wobbling), `"sit@u"`, `"edge@u"` (crouched on
  the front top edge), `"climb@u"` (a dead clambering up the front face over its `rideOn` window: `z_climb_side`, wobbly, then standing on
  top); u = −1 (left end) … 1 (right end), `"top@u,v"` v = 0 front … 1 back. A rider with its own `do` pose steps keeps them: put a
  `pose: "lie_back"` step at the landing. Seat point for hand-placed steps (front top edge): `[x + u·0.46·w·pxm, y − h·pxm]`, pxm =
  s × 55.6 px per metre.
  Recipe (B_airbag): `inflate: [[0, 0], [1.4, 0], [3.4, 1]]` + `blower.run` from 1.2; Nell on the balcony (`ground: "balcony"`) →
  `go: { to: <seat point>, gait: "jump", dur: 0.75, arc: 14, pose: "lie_back" }` + `{ t: landing, pose: "lie_back" }` + `ride: "bag",
  seat: "top@0.05", rideOn: [[landing, t_off]]`; the dead `seat: "climb@0.55", rideOn: [[t0, t_knock]]` then at t_knock `fall_off: { to:
  [x + 70, ground y], dur: 0.7, dir: 1, dead: true }` (its own x / y = the seat point); she rolls off = `go` jump / `tuck_roll` from the
  bag's end after her `rideOn`. SFX `blower-start-roar`, `airbag-thump`.
- **`breaker`** (Gulch post, the power-house switchboards) `{ id, x, y (the handle's pivot), s?, len? (units, 30), face? (1: sticks out to
  the right), up? (deg, −62: ON), down? (deg, 62: OFF), state?: 0 | 1 | [[t, 0|1]] (each change SNAPS in 0.14 s with an overshoot;
  NOT `on` — that is every object's visibility windows), box?: "post" | "board" | "panel" | false (a grey box on a wooden post / a tall
  switchboard cabinet / a small panel; false = the plate paints it), boxW?, boxH?, color?, handle? (#c8322a), grip?, cover?: [[x, y], …]
  + coverColor (paint over a PAINTED handle), lamp?: [x, y] | true (green while on, red off), hum?: true (sound arcs while on), spark?:
  true (a blue-white spark at each throw), lever?: "<name>" (plates_meta[plate].levers[name] = { pivot, len (px), up, down, face },
  measured like a door), layer?: "actors", z? }`. The hand rides the grip: the actor's step `grip: { obj: "<breaker id>", hand: 1 }` a
  beat before the throw + a `raise_hand` (shove up) / `push` (yank down) pose at the `state` key, `grip: null` after. B_breaker_post,
  B_powerhouse (Hollis yanks the main breaker down: hum + lamp go off). The room's hum / lights following it = the breaker's own `hum` /
  `lamp` + a `plate_fade` to the dark twin (powerhouse_dim / _dark) at the same time.
- **`wall_speaker`** (the canyon speakers, Day 30) `{ x, y (grille centre), s?, size? (1 ≈ 0.6 m), face? (0 / ±1: turned 30°), beats?:
  [t…] | loop?: { at, period? (3.0), words? (3), gap? (0.8), until? } ("Three. Two. One." looping), rings?: true, color?, rock?: true
  (rough rock surround), glow?: true }` — the cone kicks on each word, rings race out both ways. Heads turn = crowd `look: [{ at, to: [x, y]
  of the speaker, spread }]`. B_speakers.
- **Crowd `ledge`** (the dead dropping off the 4 m rim paths into the canyon; tumbling out of a vent shaft) — on a crowd: `ledge: { m?
  (4: metres above the crowd's OWN ground) | h? (px), dx? (metres, signed: the rim lies that far to the side on the screen — a rim path
  BESIDE a canyon seen along its length), at? (the first drop), spread? (6 s: all drops spread over it), order? ("random" | "left" |
  "right" | "near"), from?: [x, y] (every member drops OUT of this point — a vent / hatch mouth — hidden before its drop), clip?: y
  (hidden above this screen y while falling: the shaft mouth), land? ("crouch" | "sit" | "flat"), getup? (s), tumble? (deg 70), stay?:
  true }`. The crowd's `area`, behaviour, phases and `look` are on its LOWER ground (the canyon floor / the room); before its drop each
  member stands / shambles on the ledge (`m` up, `dx` aside, same depth and size), steps off, falls, lands with a dust puff, gets up, and
  its behaviour carries on from there (its clock waits). B_speakers (`m: 4, dx: ∓3.2` from both rims), B_vent (`from: [1720, 270], clip:
  285, land: "sit"` + `behavior: "move"` toward the camera). SFX `body-drop-concrete` on the first landings.
- **`hatch_fx`** (the Undercroft hatches) `{ quad: [tl, tr, br, bl] (the painted hatch opening), edge? ("bottom": the edge that lifts —
  light shows there), crack?: [[t, 0..1]] (a bright line + light falling down from it), color? ("#fff1c4" day / "#a9c8ff" moon), rays?,
  ray? (px 420), thumps?: [t…] (pounding from above: dust sifts from the edges, the bolt rattles), dust?, bolt?: { at: [x, y], len?, dir?,
  slide: [[t, 0..1]] (1 = shot home), rattle? } }`. Pair it with plate_patch `{ region: <quad>, from: [0, 0], thumps: [[t, px]] }` (the
  lid jolting, E036) and, for the lid really swinging up, `hinge { door }` with a measured leaf (`hinge: "top"`; a demo may carry
  `stage.doors`). The ladder climb = the existing `go: { gait: "climb_back" | "climb" }` with a fixed `s` + `offWalk` (B_hatch). Measured
  canteen_hatch_dark hatch quad: [[1204, 123], [1406, 55], [1536, 105], [1336, 155]].
- **`tremor`** ("the stair shakes like a struck bell") `{ at? | pass?: { train: "<coaster id>", m } (at = when the nose passes that metre
  mark), dur? (1.8), amp? (px 4), hz? (14), actors?: [keys] (they shake with it), region?: [[x, y], …] (that part of the PLATE rings too: a
  plate cut), cam?: px (adds an `fx.shake` — allowed: a big world event, never on blows) }`. The two dead losing their grip = their own
  `fall_off { to | null, dur, dir, dead: true, hide? }` steps inside the tremor. B_tremor (staffstair_foot as a stand-in stair),
  B_coaster_launch (`pass` at the tower foot).
- **rope `taut`** `{ …, taut: [[t, 0..1]], slack? (px sag when loose, ¼ of the length) }` — slack → tight as a wire (`sag` = the tight
  sag, default 2 % of the length), with a twang as it is pulled. Day 47 (B_rope_gap): the swing = `rope { from: anchor, to: { actor:
  "nell", hand: 1 } }` + her `go: { to: far side, dur: 1.6, arc: −46 (a dip), pose: "hang_rope" }`; then `rope { from: anchor, to: far
  railing, taut: [[t, 0], [t + 1, 1]] }` + her `pull` pose; You cross with `ride_line { rope, gait: "hand_over_hand" }` (E034 B1); the
  marsh dead = crowd `sink: { depth: 0.45, edge: "water" }` + `wade {}` + `look: [{ at: 0, to: "up" }]`.
- **screen `lineColors`** `["#…" | null, …]` — one colour per `lines` row (the cancelled cue amber, the re-enabled one red; B_schedule:
  `quad4` on control_room_night [[1515, 135], [1828, 98], [1828, 520], [1515, 478]], `size` ≈ 17 so the long lines fit).
- **coins `kind: "berries"`** `{ …, color? ("#231b30") }` — round glossy black berries knocked out of a hand (bounce and roll). With the
  held prop `berry_bowl` (B_props).
- **tablet app `show_button`** — `tablet_ui { app: "show_button", cracked: true, title?, button? ("LIGHTS OUT · RUN"), note? ("PRESSED
  20:41"), wake?: t (black → flickers awake: the portable pack clipped on), press?: t, photo?: "<insert>" (lock screen, Wes grinning) +
  unlock?: t }` (B_tablet; also `screen { app: "show_button", quad4 }`).
- **fuel_gauge `chalk`** — see `guide/tanks-rail.md` "Fuel gauge".
- **Reused, nothing new**: the power pack's leads to a screen / tablet / radio = `rope { style: "hose", w: 2, color: "#c8322a" }` from the
  prop to the device; the DO NOT OPERATE tag on a switch = prop `lockout_tag` (a close insert: `paper`); the extension ladder against the
  Halo leg = `ladder { from, to }` (B_boat_ladder); cable cutters snipping a feed = pose `snip_cut` + prop `bolt_cutters` (red); a blue
  water drum filling = prop `water_drum` + `pour { from: <hose mouth>, to }` or `water { color }`; the moored tour boat drifting in slow
  circles = `boat { kind: "launch", circle: { cx, cy, rx, ry, period } }` (boats.md); the dark-ride herd following the cars = crowd
  `follow` + `trail` (robots.md) with `obj: "<coaster_train id>"` (it trails the LAST car; give the phase `until` or a later phase).
- **The Halo cabin (Day 0), existing tools**: the sway = `cam.roll: [[t, deg], …]` (±1°, H2-E028); the swing that misses = `glass_crack {
  x, y, len, grow: [[t, 0], [t + 0.4, 1]] }` on the window (SFX `glass-crack`); the cabin sinking = `plate_fade { plate:
  "halo_cabin_low_night", dir: "down", dur ≈ 2.5 }` (the painted low twin) + a slow `cam` drift, or a plate_patch of the window region
  sliding (`from` keyed by shots); B_halo_cabin.

## H2-E037 engine pass C (2026-11-19): a door that opens onto a room — hinge `interior`
A `hinge` on a door painted CLOSED used to fill the opening with a flat colour (`inside`; or a pixel-locked twin with `insidePlate`).
`interior` (on the hinge object, or the door's `plates_meta` entry; any motion level) shows a room behind it instead:
- `interior: true | { color? (the door's inside, "#16191c"), floor? (0.24 — how deep the threshold light lies on its floor; 0 = none),
  light? ("#c9b48a"), jamb? (true — the wall's thickness on the hinge side) }` — a dark room going back (darker at the top), the outside
  light on its floor past the threshold, the jamb, a thin frame line. Demo C_hinge15_dark (hub_castle_day `castle_door`).
- `interior: { plate: "<plate id>", src?: [x0, y0, x1, y1] }` — a cut of ANY painted plate (a dark corridor, a store room, a twin of another
  camera) mapped onto the opening (`src` = that plate's region in stage px; default the door's own box), dimmed by the shot's tint; the
  colour underneath where it does not cover. On the hinge object only (build / preview ship that plate). Demo C_hinge15_plate.
`insidePlate` (same-camera twin) is unchanged and wins over `interior`.
- **H2-E045 pass E (2026-12-06) — `interior.paint` + door `arch`** (no motion level; data opt-in, set in `plates_meta[plate].doors.<door>`):
  - `interior: { paint: true, color?, light?, reach? (0.55: how far the threshold light reaches in), vp?: [u, v] (vanishing point in the
    opening, [0.5, 0.52]), depth? (0.42: back wall ÷ opening), square?: true (a level back wall: a pointed / slanted-top leaf; a double door =
    `vp: [1, v]` on the left leaf + `[0, v]` on the right, both `square`), grain? (0.07), jamb? }` — a PAINTED room through the opening:
    ceiling, side walls, back wall and floor in one-point perspective (soft-edged, darker going back), the outside light as a soft pool on the
    floor, faint joints running to the vanishing point, a soft shadow inside the frame and a light paint grain. The plain interior (a dark
    gradient + a flat floor shape) read as a flat slab with a flat floor plank in every open doorway (H2-E045 look2 0:17, 3:56, 13:25, 24:17,
    28:37, 31:22). The plain interior's `floor` is ignored under `paint` (use `reach`).
  - door `arch: { spring: v (0.2: where the arch springs, a fraction of the quad's height from its top), kind?: "pointed" | "round" }` — an
    arched door measured as a quad: the leaf AND the opening behind it are cut to the arch, so the quad's top corners (painted wall) neither
    swing with the leaf nor show as dark slab corners. E045 data: `recon_chapel.chapel_door` `arch { spring 0.23 }`, every interior `paint`,
    bronze double doors `vp` + `square`, sacristy rooms `#211b15` (scripts `episodes/H2-E045_…/h2/_engine_E/paint_doors.mjs`, `door_fixes.mjs`).

## H2-E045 pass G (2026-12-07): grates and code-drawn leaves — `swing_leaf`; hinge `gap` / `follow`
No motion level; opt-in names / keys (engine `99zz_e045g_doors.js`). Which tool:
| The thing | Build it with |
|---|---|
| a door / gate / hatch PAINTED on the plate (closed or open) | `hinge { door }` (core "Doors that move") — unchanged |
| a grate / barred gate / iron or plank door that is NOT painted (painted open arch, an empty doorway, a grate in front of the camera) | `swing_leaf` |
| a painted leaf opened "a hand's width" / a crack someone looks through | `hinge { door, open: 0.1, gap: "hand" }` |

### `swing_leaf` — a code-drawn hinged leaf
```json
{ "type": "swing_leaf", "id": "grate", "quad": [[560, 470], [860, 470], [860, 890], [560, 890]], "hinge": "left", "swing": "in",
  "look": "bars", "spikes": true, "push": { "by": "you", "dur": 0.75, "to": 0.92 } }
{ "type": "swing_leaf", "id": "irondoor", "door": "cellar_arch", "open": [[0, 0], [0.4, 0.07], [0.62, 0]], "shake": [[0.4, 0.35, 2.2]] }
{ "type": "swing_leaf", "id": "grate_l", "quad": [...], "hinge": "left", "locked": [[0.35, 0.7], [1.55, 0.8]] }
```
- Where: `quad` = the CLOSED leaf `[tl, tr, br, bl]` in stage px (bottom corners on the floor), or `door` = a plates_meta door (below).
  `hinge` `left | right | top | bottom` (default the door's / left), `swing` `in` (away from the camera, default) | `out` (toward it), `dir` ±1
  forces the sense.
- Look (style v4.1, one solid colour, ink edges, no small details): `look` `bars` (frame + n vertical bars + `rails` [0.5]; `bars` n (from
  the shape), `bar` (0.018), `frame` (0.05), `spikes: true` = pointed finials) · `grille` (bars + 3 rails) · `iron` (plate, raised border,
  two straps) · `planks` (plank seams, two battens, a Z brace — `brace: false`); `color` (bars #2d3033, iron #3b3d3e, planks #6b4a2e — the
  shot's `tint` is mixed in unless `tint: false`); `latch: false`; `thick` (0.05 of the height: the edge face seen when it turns). An `arch`
  on the door cuts the leaf to it.
- Motion: `open` `[[t, 0..2]]` or a number (0 shut, 1 = 90°, 2 = flat back against the wall; eased between keys) · `push: { by?: actor key
  (its first push / shove / kick pose + 0.2 s when `at` is missing), at?, dur? (0.7), to? (0.85), settle? (true: a small swing back and
  forth at the end) }` — the eased shove; keep the actor's own `pose: "push"` step · `locked: [[at, dur, amp?]] | true` — rattles against
  its latch (a jolt of 1–2 % + a side judder) and never opens; `locked: true` with a `push` = the push only rattles · `shake: [[at, dur,
  amp]]` (judder) · `at` / `until`.
- Depth: the leaf sorts with the actors at its MOVING foot line (the middle of its bottom edge; `z` fixes it): someone behind the closed bars
  shows between them, someone walking through the open gate passes in front of the swung leaf. `inside: true | colour` paints the dark
  opening behind the leaf (an empty doorway in a wall; not needed when the plate paints the opening dark). `cuts: ["<fg id>"]` masks those
  occluders inside the closed quad while it is open (an occluder that holds something painted in the doorway).
- Perspective: with no measured `open` corners the quad is lifted to 3-D from the plate's ground scale at its foot and turned about the
  hinge edge — `ground: "<grounds id>"` when it stands on a stair / another ground, `horizon` / `vp` (960) / `focal` (1700) to override, `foot`
  = the ground line under a RAISED leaf (a hatch up a wall: the leaf is above that line). With measured `open` corners (door `open` or
  `open_quad`) it runs on the plate-door ellipse.
- Foley (automatic, `H2Stage.E045G.events`): opening = `door-open-metal` (bars / iron) / `door-open` (planks) + a hinge `cp-creak` on a
  push or a slow opening, `grate-clang` when a pushed grate reaches its stop, shut = `door-close` / `door-slam(-metal)` (< 0.35 s), every
  0.6 s of `locked` = `lk-gate-rattle` / `lk-rattle`, each `shake` = `cp-rattle-metal` / `cp-creak`.
- Measuring a leaf into a PAINTED OPEN doorway / arch (no leaf painted): `python pipeline/h2/plate_zoom.py h2/plates/<plate>.jpg x0,y0,x1,y1
  out.png --step 10 [--quad …]` → `plates_meta[plate].doors.<name> = { kind: "leaf", quad: the opening [tl, tr, br, bl] (bottom = the
  threshold), hinge, painted: "none", swing, ground?, foot?, arch?: { spring, kind } (a round / pointed head), leaf_look?: "iron" | "bars" |
  "planks" | "grille", leaf?: { color, … any swing_leaf look key } }`; then `swing_leaf { door: "<name>" }`. `painted: "none"` is for
  swing_leaf only (a `hinge` on it would move a copy of the dark opening). Every light twin of the place that uses it gets the same entry.
  E045: `conduit_night.doors.cellar_arch` (quad [[158,166],[296,170],[296,385],[158,386]], hinge right, swing out, `ground: "cellar_stair"`,
  iron #2c2e2f). A door PAINTED closed stays a `hinge` (measured like any plate door; `interior.paint` for the room behind): E045
  `morrow_fell.doors.granary_hatch` (plank hatch up on the stilts, swing out) and `cellar_door` (the cheese cellar = the plank door by
  `house_door`).
- Demo `episodes/H2-E045_parish-priest-shrine_zombie/h2/_engine_G/g_demo.json` (`G1_grate` push open, `G1_locked`, `G3_cellar` shoved from
  inside, `G3_cellar_open`, `G3_granary`, `G3_cheese`).

### hinge `gap` / `follow` — a readable slit, occluders that move with the leaf
- `hinge { door, open: [[t0, 0], [t1, 0.1]], gap: "hand" | "head" | "body" | px, gapAt? (0.1) }` — at `open` = `gapAt` the free edge stands
  `gap` px off its closed place (hand 0.16 / head 0.26 / body 0.42 of a figure's height at the door's foot). A head-on leaf moves its free
  edge only by W (1 − cos θ), so open 0.08–0.1 used to show no slit at all. The angle is remapped continuously (0 → 0, `gapAt` → the slit,
  1 = 90° unchanged); nothing changes when the leaf already opens wider than `gap` there.
- `follow: true` (implied by `gap`; `follow: false` with `gap` keeps the motion-51 cut only) — the plate occluders that hold the painted
  leaf (named `cuts`, else the ones in the door's plane: |z − door z| ≤ `cutZ` 40, overlapping the quad) lose their part inside the closed
  quad while the leaf is open (also below motion 51) and a copy of that part rides the leaf's corners AT THE OCCLUDER'S OWN z. Whoever stands
  in the slit (feet just behind the door's z) shows through it; the leaf — closed part and swung part — still hides what is behind it.
- E045 P6: `G2_before` (open 0.1, no gap: the abbess is hidden) vs `G2_gap` (`gap: "hand"`: her face in the slit).

## H2-E037 engine pass C2 (2026-11-19): a painted thing that moves — plate_patch `move` + `ride`
A piece cut from a plate travels over a clean plate (a parade float rolling down the street). Any motion level; no `move` = unchanged.
- The shot's `plate` = a plate-locked twin painted WITHOUT the thing (`parade_route_night_empty`); `fgOff: ["<its occluder id>"]` when
  the twin's `fg` still carries the thing's occluder (copied fg files do).
- `{ type: "plate_patch", insidePlate: "<the plate it is painted on>", region: [[x, y] …] (a tight outline — the plate's own fg occluder
  polygon of it is ideal), from: [0, 0], feather?: 1–2, layer?: "actors", move: [{ t, dx?, dy?, scale?, ease? }], ride?: { bob?, sway?,
  hz?, idle? }, pivot? }`
  - `move`: the piece's offset from where it is painted (stage px) and its size at t (about `pivot`, default the region's bottom middle =
    where it stands), eased between keys; `ease` on a key = the ease INTO it (`"inOut"` default, `"in"` pull away, `"out"` roll to a stop,
    `"none"` steady). Before the first key / after the last: held. Going away up the street: `dy` up + `scale` < 1.
  - `ride`: soft-tyre life while it moves — bob (px, 1.6) and a slow roll (deg, 0.5) at `hz` (1.3), scaled by its speed (full at ≥ 60 px/s);
    `idle` (0–1) keeps a part of it while it stands (an engine running). Painted wheels do not turn: keep the bob small and the moves
    eased so the still spokes do not read.
  - `layer: "actors"` without `z` sorts it at its moving pivot (figures in front of / behind it as it passes); a `z` fixes it.
  - Composes with `rock` / `shake` / `bulge` / `fade` / `at` / `until`.
Demo C_float_move (`episodes/H2-E037_electrician_zombie/h2/_demo/e037_C_demo.json`, parade_route_night → parade_route_night_empty).

## `stage.memoryFilter` (H2-E037 weak-spot pass, 2026-11-19)
A per-shot CSS filter string that replaces the default memory grade (`sepia(0.62) saturate(0.55) contrast(0.94) brightness(1.06)`)
on a `look: "memory"` shot — the vignette and cream edge stay. Use a lighter grade when a clue's colour must read in a memory (the orange
first-aid wristbands of E037: `"sepia(0.3) saturate(0.95) contrast(0.95) brightness(1.04)"`). Absent = the default, unchanged.

## Set pieces (H2-E019 CEO, engine pass B, 2026-11-18)

Code: `channel/h2/stage.js` block "H2-E019 engine pass B" (all opt-in). Demo (not the video): `episodes/H2-E019_ceo_zombie/h2/_demo/e019_B_gen.mjs`
→ `e019_B_demo.json`, stage dir `_demo/stage_ep` (pass-1 plate copies, hand-read `stage.grounds`). Report: `h2/engine_report_B.md`. Demo shots: B_opening, B_sea,
B_sprinkler, B_generator, B_panel, B_bell, B_stampede, B_pulldown, B_dozer, B_window, B_tent, B_dock, B_grassfire, B_flock.

### `crowd_sea` — fifty thousand on a square (rows of tiny figures to the horizon)
`{ type: "crowd_sea", quad: [farL, farR, nearR, nearL] (the ground it covers, far edge first), rows? (24), per? (people per row at the near
edge, 70), size?: [far px, near px] (figure height; default the plate's scale at the two edges), surge?: { at, to: [x, y], dist? (60 px at
the near edge), dur? (2.5) } (the mass leans and flows toward `to`, far rows later), panic?: 0..1 | [[t, v]] (share with arms up, 0.25),
bob? (1), dead?: { at, from: "far" | "near" | [x, y], speed? (rows/s, 1.5), share? (0.3 turn grey-green), down? (0.25 go down: the head
sinks into the crowd and is gone) }, balloons? (n gold dots over the heads), holes?: [[x, y, r]…] (nobody there), seed? }` — each person =
a white round head + a short black body (+ two arm strokes when panicking); thousands cost a few paths. Behind the actors by default. Use it
for everything smaller than ≈ 30 px; real `crowd`s (≤ 30 each) for the near rows. "At the back, people go down under others" = `dead`
from "far" with `down` — cartoon: heads sink out of sight, no bite.

**crowd_sea, motion 17** (owner 2026-11-19, H2-E038 0:40: "far too many white circles with black sticks, not people"). Before motion 17 the
sea packs `per` people per row whatever their size and outlines every head on one path, so big figures or many rows on a shallow quad
become a carpet of overlapping white rings over black stalks. At motion 17 (`cast.json motion ≥ 17` or `stage.motion: 17`; older shots
draw exactly as before) the same fields give PEOPLE: rows ≥ `rowGap` (0.17) figure heights apart (perspective: near rows further apart),
people ≥ `space` (0.3) figure heights apart, odd rows staggered, loose rows; each member = head ≈ 1/5 of the height + one solid-colour
garment (shirt / coat / dress) + short or long hair or a cap on most + legs and arms, drawn row by row far → near so the filled garments
hide the bodies behind (only heads + shoulders of the back rows show). Depth: lines thin with the size, colours fade toward a haze (night /
dusk / day guessed from the plate id; `haze: "#rrggbb"` or `false`); under ≈ 6 px each person is a coloured fleck + head dot + leg line, with
a dark mass band between dense rows. The dead get grey-green heads (kept bright) and muted, dirty clothes. Motion unchanged (bob, panic arms,
surge, dead spreading, `down`, balloons — now on a string). New optional fields: `colors` (garment palette), `hair` (hair palette), `caps`
(cap palette), `haze`, `rowGap`, `space`, `facing: "away"` (backs of heads: all hair — a crowd fleeing up the road) | `"toward"` (dot eyes
on members ≥ 24 px — an audience facing the camera). `per` / `rows` stay upper bounds: the sea never packs denser than rowGap / space.
Demos `H2-E038_farmer_zombie/h2/_demo/crowd17_demo.json`, `H2-E019_ceo_zombie/h2/_demo/crowd17_demo.json`; regress set `crowd17_pre`
(every crowd_sea shot of E019 + E038 at their own level).

### `crush_rail` — the stage-front crush barrier that BUCKLES
`{ type: "crush_rail", from: [x, y], to: [x, y] (feet line), h? (m, 1.15), post? (m, 1.6), color?, buckle?: [[t, 0..1]], at? (0..1 along,
0.5), width? (0.18), sag? (0.45 of its height: the top rail crumples DOWN), dir? (1 = it leans toward the camera, −1 away — a crowd on the
camera side pushing toward the stage = −1), push?: [[t, 0..1]] (judder under the press), cover?: { plate: "<twin painted without the rail>" |
from: [dx, dy], pad? (12) } (hides a rail PAINTED on the plate: its box filled from the pixel-locked twin — best — or with the plate copied
from an offset, which only works when plain ground lies behind the rail), z? }` — galvanised posts, top + mid rail, flat feet, bold ink outline; sorted with the actors at its feet.
stage_front_day: `from [285, 788]`, `to [1898, 788]`, `dir: −1` (the painted rail's front run). Its stage skirt shows between the painted
pickets, so an offset `cover` leaves a pale box: ask for a twin painted WITHOUT the front rail (`cover: { plate }`) for the buckle shots.

### `balloons` — gold balloons tearing loose and climbing; shrivelled ones on a wire
`{ type: "balloons", x, y (tie point) | follow?: { actor, hand }, n? (7), color? (gold), size? (px radius), len? (0.5 figure heights),
loose?: t (they tear loose and climb), spread? (s, 0.7), rise? (px/s, 130), wind? (px/s, 26), sway? (1), area?: [x0, y0, x1, y1] (a FIELD of
single balloons held at hand height over a crowd, each letting go at its own time in [loose, loose + spread]), shrivelled?: true (limp,
wrinkled, hanging), wire?: [[x, y], [x, y]] (shrivelled ones spaced along a tram wire), seed? }` — give `front: true`.

### `sprinkler` — ceiling sprinklers drowning a fire
`{ type: "sprinkler", heads: [[x, y]…], spray?: [[t0, t1]] (NOT `on`: `on` hides an object outside its windows), floor?: y (where the spray lands), spread? (40°), n? (22 streaks per head), color?,
mist? (0.22), size? (8), splash?: true }` — chrome heads, a cone of falling streaks, a mist cone, splash rings; after `t1` a few drips for
2.5 s. With it: `fire { die: [t, dur] }`, `smoke { fade: [t, dur] }`, a `wet_sheen` on the floor (`on: [[t, …]]`). Give `front: true`.

### `machine_run` — a PAINTED machine running (the generator, the bulldozer grumbling, a van idling)
`{ type: "machine_run", box?: [x0, y0, x1, y1] | poly? (the painted machine: cut from the plate, it shudders), stack?: [x, y] (exhaust
mouth), dir? (deg, −90 up), run: [[t0, t1]], start?: t (cranks: three coughs + black puffs over 1.3 s; begin `run` at start + 1.3), stop?: t
(coughs dry over 1.6 s, a last black puff, still), amp? (1.4 px), rate? (5 puffs/s), puff? (1), color? (pale exhaust; cough puffs are black), rings?: [x, y] | false, ringScale?,
lamp?: [x, y] (green running, amber cranking, dark off) }`. genroom_dark: `box [680, 460, 1372, 795]`, `stack [880, 395]` (the elbow pipe's mouth), `dir −165`, `lamp [1300, 560]`.
yard_night (the painted dozer): `box [928, 598, 1290, 798]`, `stack [1076, 610]`, `dir −100`, `rings: false`, `puff 0.7`.

### `alarm_panel` — the voice-alarm panel with zone switches
`{ type: "alarm_panel", quad?: [tl, tr, br, bl] (over the painted panel) | x, y, w, zones? (6), labels? (["CAR PARK", "MARKET", "COURT",
"GALLERY", "BASEMENT", "ALL"]), state?: [[t, i | "all", 0 | 1]], lit?: [i…] (on from the start), live?: [[t0, t1]] (red LIVE lamp), title? ("VOICE ALARM ·
ZONES"), mic?: true }` — levers flip, lamps go green. The hand: the actor's `grip: { obj: "<panel id>" }` (from just before the first flip
to after the last; `grip: null` to let go) follows the switch being flipped. Points `sw<i>`, `mic`. A close insert = the same object with a
big `w` and a still camera. control_lit: the painted panel's switch area `quad [[1628, 352], [1838, 342], [1838, 520], [1628, 520]]`; the
wall of screens = ONE `screen { app: "cams", quad: [[492, 211], [1392, 211], [492, 636]] }` (feeds, `title`, `focus`, `black`).

### `bell_swing` — the brass hand bell rung high in the dark
`{ type: "bell_swing", x, y (the hand on the handle = pivot), size? (px), swing?: [[t0, t1]], rate? (2 swings/s), amp? (40°), stop?: t
(stops DEAD mid-swing, held tilted, rings die), hand?: true (a dark hand + forearm from above: the ringer unseen), arm? (25°), glint?,
rings?, halo? (0.35) }` — pair with crowd `look: [{ at, to: [x, y], spread }]` (every head turns up to it).

### `lit_window` — the window lit at nine
`{ type: "lit_window", quad | x, y, w, h, color? ("#ffc56a"), dark? (unlit glass), level?: [[t, 0..1]] (light level; 0 paints the glass
dark — a painted-lit window going out, or a dark one lighting up; NOT `on`), fill? (0.3: how much lit colour covers the glass — low over
a window painted lit so its room still shows, 0.9 for a dark window lighting up), flicker? (0.04), halo? (1), shadow?: { at, dur? (2.6), dir? (1), h?
(0.75), stoop?: true } | […] (a stooped shadow crossing behind the glass), sign?: { text ("OPEN 9 TO 9"), v? (0.7), w? (0.5) }, ride?: { obj,
pt } (moves with an object point — a `plate_drop` piece corner `"p3:tl"`: "the last thing to fall, still lit") }`.
City-wide lights dying / a far building lighting up stay `plate_fade` between twins (owner rule); a far single light coming on = `glow`
with `on: [[t, 99]]` (+ `pulse`). parade_window_night_lit glass = `quad [[795, 300], [1125, 300], [1125, 680], [795, 680]]`; yard_night's
top-corner window = `[[297, 165], [345, 160], [345, 262], [297, 262]]`.

### `binocular_view` — the round double-tube POV in natural colour
`{ type: "binocular_view", at?, until?, r? (520), gap? (560), tubes? (2), rim?, sway? (6 px hand drift) }` — `nvg_view`'s tubes without
the green. The binoculars' glint seen from outside = `glint` / `mirror_flash`.

### `tent` — pitched dome tents torn by wild swings
`{ type: "tent", x, y (front foot middle), w? (m, 2.2), h? (m, 1.25), color?, door?: true, rip?: [{ at, u? (−1..1), v? (0..1 up), len?
(0.45), angle? (−60°) }], sag?: [[t, 0..1]] (a snapped pole), shake?: [[t, dur]], paint?: false (only the rips, over a tent PAINTED on the
plate), z? }` — sorted with the actors at its foot. outdoor_lit's painted tents: green ≈ x 600–840 (foot y 780), orange 840–1056, grey
1092–1344.

### Crowds: `contagion` (when one runs, they all run) and `pour_in` (the dead come OUT through a door at us)
- crowd `contagion: { at, from: [x, y] (the first runner's spot), react? (0.3 s), speed? (1400 px/s), sight? (560 px: one catches the run
  only from a runner this close), jitter? (0.12) }` — every `move` phase starts for each member when the run reaches it, member to member
  (a member nobody runs near never starts). Write the run as a phase `{ at, behavior: "move", go: { to | away, dur, gait: "run" } }` with
  the same `at`. The leader that sets it off is an actor (`who: "dead"` / generic zombie) lurching, then `go { gait: "run" }`. The pigeon
  (Day 39), the trip (Day 51), the ramp (Day 57) all = this.
- crowd `pour_in: { from: [x, y] (floor point in the door / gap), at? (0), gap? (0.2 s), speed? (360 px/s), gait? ("run"), fade? (0.35),
  order? ("near" | "far" | "random") }` — each member waits unseen, comes out at its turn, runs to its own spot in `area`, then does the
  crowd's behaviour; keep `move` phases for after the last one is out (n ≈ (last phase at − at) ÷ gap). Pair with the open door.
- crowd `ledge { …, dead: true }` (new option of E037's ledge): a body that drops lands with its eyes closed and lies still (use `stay:
  true`, `land: "flat"`): the bodies off the ramp's end piling up below, seen from the service road.

### Recipes (existing names) for the E019 beats
- **Opening-day crush** (stage_front_day): near human crowds `panic: true` moving at the rail + `crush_rail` + `balloons` (area + a bunch
  on the rail) + `crowd_sea` on the stage_pov plate. Doors slam and lock: the painted doors (measure `doors` → `slidedoor { door }`) +
  `glow` red lamp (`pulse`). Hammering on the glass: actor `cycle: { name: "bang" }` + `thuds { points, hammer }`. Guests behind the
  glass = actors behind a plate occluder with `alpha` 0.4–0.5 (`fg`), poses `quail_back` / `hands_to_face`, a `go` back. Pulled down in
  the near crowd: an actor `sink: { depth: 0, to: 1, at, dur: 0.5, edge: "crowd" }` (cut away before contact). Keypad gate:
  `keypad { code: "....", keys: [t0, t1], ok }` (+ a close insert, `hud`), the gate = `hinge { door }` slammed (`open` 1 → 0 in 0.3 s +
  `shake`).
- **Gallery shutter** (Day 1): `rolldoor { door, open: [[t, 0], [t + 2.4, 1], [t2, 1], [t2 + 1.6, 0]], shake: [[t, 2.4, 2]] }` on the
  measured roll door (plate painted OPEN = rolled up: the code draws the curtain; plate painted shut → `src.plate` twin, see the core) +
  `ringwaves` at the motor box + screaming-motor SFX; the dead below: crowd `look` (`spread`), then a `move` / climb phase.
- **Food hall fire**: `fire { grow }` at the fryer, more `fire` objects up the shopfront with later `at`; `smoke { h: 600+, drift }` for
  the black smoke up the atrium, a second `smoke` into the stair mouth (`drift` sideways); then `sprinkler` + `fire.die` + `smoke.fade`
  + `wet_sheen` (the foodhall_wet plate for later shots).
- **Escalators** (Days 1, 11, 30): plates_meta `grounds` entry with `line` (bottom nosing → top nosing) + `steps` = the tread count; at
  motion ≥ 6 feet land on treads, motion 11 kills lie ON treads and `tumble` rolls a body down the flight. Boot wedged in the broken step:
  pose `caught_ankle` (one leg held back) + `tremble`; You yank it free with `heave_low` / `kneel_reach`, then she steps on. The dead on all
  fours up the steps: `go { gait: "z_crawl" }` (or crowd `cycle`), grabbing an ankle = ground-fights' `grabbed` / `caught_ankle`. Side
  panels and handrails: plate `fg` occluders (z at each step's foot y).
- **Sound lures**: `alarm_panel` + `wall_speaker` (E037: cone kick + rings per word; ceiling speakers = `ringwaves` at the speaker) +
  `machine_run` on the generator (start, run 12 min → cut, `stop`); car alarms = `car_alarm { points }` (indicators flash + arcs) on the
  painted cars; the dead streaming up the ramps = crowd `move` / `enter`; the bell = `bell_swing` + crowd `look` up + `stop`.
- **Loading dock** (Day 30): `rolldoor { door }` + `hand_chain` (pull) or `chain_winch`; torches `beam` from the hand; the van =
  `vehicle { kind: "van", run, moves }` (or `machine_run` on a painted one); the dead pouring in = crowd `pour_in`; the camel-coat man
  pulled down at the escalator foot = actor `sink` / cut before contact.
- **MASS KILL 1, the pull-down**: dozer = the painted one + `machine_run` (or VEH `dozer`); steel ropes = `rope { from: dozer hitch, to: the
  columns, taut: [[t, 0.2], [t + 0.6, 1]] }` (E037 `taut`); inside the hall: `plate_drop` pieces = the column bases kicked out (`dx` ±60,
  `rot`, short `dur`) then the roof slabs (`dy` to the floor, staggered `delay`) + crowd `kill { at, order: "random", frac: 1 }` + `dust_wave`
  + `fx.shake`; outside: the Parade as `plate_drop` pieces, one per storey band (ground floor first, each band falling further, the top
  corner LAST: biggest `delay`), `lit_window { ride: { obj, pt: "p<k>:tl" } }` on the top-corner piece, `reveal_plate` = the rubble twin
  (yard_rubble_night) under `dust`, `dust_wave { toward }` over the yard, `shake` (a collapse may shake). The cabin door slam = `hinge`.
- **MASS KILL 2, the ramp stampede**: the phone = `phone_cord { from, to, ring }` (hanging past the end) + `ringwaves`; the herd below =
  crowd `contagion` + run phase toward the ramp foot; the deck = crowd `pour_edge { edge: <broken end>, from: <ramp foot>, gap, drop,
  clip: false }` (side-on runners leaving the end in the air); from below = crowd `ledge { from: <end>, stay: true, dead: true, land:
  "flat" }` with a small `area` (the pile grows) + `dust_puffs`; the phone dies = ringwaves end, the crowd `freeze`/`still`; the rest into
  Fields' doors = `glass_burst` / `glass_crack` + crowd `move`.
- **Birds**: species `pigeon`; a flock lifting off = animal crowd `graze` → phase `move { gait: "fly", to: [x, high], spread }`, `stagger`
  0.2–0.3; a pigeon bursting from a hedge = an animal actor `go { gait: "fly" }` + `sink` in the hedge; one landing among the dead = actor
  `go` fly → `peck`, the nearest dead lunges (`lunge`) and runs, the herd = `contagion`.
- **Grass fire** (Day 53): `fuel_sheet` with an invisible sheet = the verge (`alpha: 0`, `sheen: false`, `dur: 0.01`), `ignite { from: the
  upwind end, speed: 200–300, h: 0.8–1, low: 0.25, wind: 80–100 }`, `burnt: true`; the dead stumbling out of the smoke = crowd `move {
  away: <fire> }` (+ `contagion` so the nearest go first); the burned verge = a `plate_fade` to the black twin (embankment_fire).
- **Light events**: lights dying district by district = `plate_fade { dir }` between lit / dark city twins (never black shapes); Fields
  lighting up far away / You switching it all off = `plate_fade` twins (+ `region`); a single far light = `glow { on: [[t, 99]] }`; the lit
  window, its shadow and sign = `lit_window`; binoculars = `binocular_view`.
- **Small props / UI**: wall of camera screens = `screen { app: "cams" }` over the painted screens (one quad for the whole wall or one per
  screen); counts = `label`; leasing files = `tablet_ui { app }` / an insert with `paper` lines; mirror flash / gold watch / binocular glint
  = `mirror_flash` / `glint`; chalk M + arrow = `scratches { strokes, surface: "stone", cut: [t0, t1] }` (drawn on over time) or
  `wall_paint { text: "M →" }`; torch beams = `beam` (Orrin's long torch: prop `torch { look: "long" }`); oil worked into a hinge = `pour
  { from: hand, to: hinge }` with `oil_bottle`; brass padlock = prop `padlock` / `padlock_snap`; KWAN'S bowl = prop `noodle_bowl` as a free
  `prop`; ladder dropped through a hatch = `ladder` + `hinge` hatch; cage door giving way = `hinge { door, open, shake }` on the painted
  mesh door (+ `thuds`); cold-room door banged from inside = `plate_patch { thumps }`; tent torn = `tent`; camping chair = prop
  `picnic_chair`; a food-court table tipped into the dead = `shape { keys }` / `plate_drop` of the painted table; a hatch slammed and sat
  on = `hinge` + actor `sit_floor`; paddling pool / rain tanks = painted + `water` / `splash`; the jackknifed lorry + crates = painted +
  prop `box_tins` / `bread_crate`; lying under a lorry = actor `lie_front` with a `z` under the lorry's occluder; builders' cabin = painted
  (+ `hinge` door); solar light tower = `floodlight_tower`; trams with shrivelled balloons = `balloons { shrivelled: true, wire }`; the
  cardboard signs = prop `placard { text }`; forty opened envelopes = prop `envelope_stack`.

## H2-E038 set pieces (farmer, engine pass B, 2026-11-20)

Code: `channel/h2/stage.js` block "H2-E038 engine pass B" (all opt-in) + two one-line hooks: crowdKills (`trample` / `sink` waves) and
crowdState (`C._st38`, only on a crowd with a `paths` / `heave` phase). Demo (not the video): `episodes/H2-E038_farmer_zombie/h2/_demo/
e038_B_gen.mjs` → `e038_B_demo.json` on the real E038 plates (hand-read demo `stage.grounds`; real shots use plates_meta). Report
`h2/engine_report_B.md`. Herds, pen gates, hurdles, troughs, flies and crowd kill `trample`: animals-farm-site.md "H2-E038 set pieces".

### Fire: `bonfire`, `embers`, `carry_fire`, `path_fire`
- **`bonfire`** `{ type: "bonfire", x, y (front foot of the pile, middle), w? (px, 420), h? (px, 520: flame height), lit?: [[t, 0..1]] (1:
  lighting / dying), pile?: true (a code heap of dark pallets — only for a plate painted WITHOUT it), flames?: false (no code flames: the plate
  paints them), embers? (40), wind? (px/s, 30), shimmer?: true (heat haze), smoke?: true, glow?: false | { r?, alpha? (0.22) } (an orange
  light pool over the sand and everyone near it, in front), z? }` — painted M13 flames in three overlapping fires, sparks rising and drifting,
  heat haze, black smoke, the light flickering; sorted with the actors at `y`. arena_bonfire_night (fire painted): `x 1030, y 700, w 380, h
  520` makes the painted fire move. Demo B_bonfire.
- **The Day 0 crush** (recipe): the panicking show crowd = human crowd `mix: "show_living"` running at the fire (`move { gait: "run" }`,
  `panic`), then a phase `heave { toward: <the rail>, press }` (below) packed against it; the steel rail that HOLDS = `crush_rail { push }`
  without `buckle` (over the ring rail's front run); the barrier that folds beside him = a second `crush_rail { buckle }`; him slammed back =
  pose `quail_back` at the rail, then `go` along the rail with `shove` poses as he shoves free; the far grandstand emptying = `crowd_sea {
  surge }`; the avenue jammed solid at the gate = `crowd_sea` + near crowds in a `heave` phase.
- **`embers`** `{ type: "embers", area: [x0, y0, x1, y1] | x, y, w?, n? (36), rise? (px/s, 60), wind? (px/s, 80), life? (s, 3), size?
  (2.6), color?, at?, until? }` — glowing sparks blowing over (the horse lines downwind of the burning barn). Give `front: true`.
- **`carry_fire`** `{ type: "carry_fire", actor, hand? (1), dx?, dy? (figure units from the hand; a bale DRAGGED behind: dx −34, dy 34), w?
  (40), h? (60), grow? (s), at?, until?, smoke?: true }` — a fire riding the actor's hand (the burning bale: prop `hay_bale` in that hand; a
  torch), sorted just in front of him. Demo B_carry_fire.
- **`path_fire`** `{ type: "path_fire", id, paths: [[[x, y], …], …] | line: [[x, y], …] (the corn paths / the straw line behind the pens,
  ground polylines), width? (m, 1.6), from? ([x, y]: where it is lit; each path catches when the front reaches its start), at? (0), speed?
  (px/s, 260 — "with the wind"), h? (1.4 figure units: taller than the corn), low?, burn?, wind? (px/s smoke drift, 60), smoke?, die?, burnt?:
  true, n? }` — expanded at mount into one invisible `fuel_sheet` per path (ids `<id>#0`, `<id>#1` …: the fire races down every path, burns
  down, leaves black); a crowd `kill: { fire: "<path_fire id>" }` becomes one fire wave per path — the dead in the paths stop where the fire
  reaches them (add `burn: true` for the burning run, pass A). Near the lens keep `h` ≈ 1.2 and `low` ≈ 0.12 (`burn` 2.5) so the near flames
  drop as the front races away. The black maze after = `plate_fade` to maze_top_burnt_night. Demo B_maze_fire.
- **Buildings burning** (hay barn, sheep pens, grandstand, stables — recipe): `fire { grow }` objects along the roof line with staggered `at`
  (M13 painted flames), `smoke { h: 600+, drift }`, `glow`, `embers` downwind; the burnt state = `plate_fade` to the burnt twin
  (pens_burnt_*, sheep_burnt_night, arena_stand_burning_night, show_high_burning_*).

### Grain: `grain_funnel` + crowd kill `sink`, `grain_sink`, `conveyor`
- **`grain_funnel`** `{ type: "grain_funnel", id, x, y (its middle on the slope), r? (px, 70), tilt? (0.42), at? (0: opens), grow? (1.0 s),
  shut?: t (fills back in over 1.2 s), color? ("#d9b75e") }` — a dark cone opening in the grain, grain spiralling down into the hole.
- **Crowd kill `sink`** `kill: { sink: "<funnel id>" | ["id", …], at? (0), gap? (0.2 s, nearest first), speed? (px/s at scale 1, 110: the
  slide in), dur? (1.5 s going under), reach? (px), frac? (1) }` — each member slides into its nearest funnel as it opens, arms flung up, the
  grain closing over chest, head and hands last (a grain heap rings the body at the cut); gone. Members climbing the pile before = a `move`
  phase up the slope (on the side-on store a LEVEL ground: one figure size).
- **Mass kill 2 (Day 47) recipe** on grainstore_day: dead climbing = zombie crowds `move` toward the catwalk (+ `crowd_sea` on the slope for
  "hundreds deep"); `conveyor` running (below) + `machine_run` / `ringwaves` for the noise; the pile sinks = `hill_sink { poly: <the pile>,
  at, dur: 2.5, depth: 120 }` (hold ≤ 5 s after, then cut to grainstore_sunk_day); `grain_funnel`s on the slopes a little after `at`; crowd
  `kill { sink }`; the gates shut = `shut`. Pile poly used in the demo: `[[90, 1000], [300, 640], [560, 420], [790, 325], [1000, 420], [1250,
  600], [1500, 800], [1720, 1000]]`. Demo B_grain_store.
- **`grain_sink`** `{ type: "grain_sink", actor, at, depth? (0.35: thighs; 0.7 chest), dur? (1.2 s: "in one breath"), out?: { at, dur?
  (1.0) } (hauled back out), color? }` — the actor goes DOWN into the grain (a `slide` go straight down + a straight `sink` cut kept on the
  surface, both written into its steps at mount) with a heap of grain ringing the body at the cut, streaming in. Give the actor a fixed `s`
  (else it is fixed at its size where it stands at `at`). The haul: the puller's `grip: { actor }` + `lean_pull`. The uncle chest-deep
  (flashback) = the same with `depth 0.7` under `stage.memoryFilter`. Demo B_grain_bin (Doyle, grainbin_day).
- **`conveyor`** `{ type: "conveyor", from: [x, y], to: [x, y] (the belt's top line), w? (px, 22), run?: [[t0, t1]], speed? (px/s, 140),
  grain?: true, legs?: <floor y>, color? }` — a belt with moving cleats and heaps of grain riding it, end rollers, a hum mark while it runs.

### Fences and crowds that follow / press / walk paths
- **`wire_fence`** `{ type: "wire_fence", from, to (foot line), posts? (9), h? (m, 1.3), strands? (4), barbed?: true, post?: "wood" | "steel",
  color?, bulge?: { keys: [[t, 0..1]], u? (0.5) | actor? ("<key>": the bulge rides that actor's x), w? (0.22 of the length), m? (0.8 m), dir?
  (1 toward the camera) }, crack?: [t, …] (posts snap and fold one after another, nearest the bulge first: splinter marks), fall?: t | { at,
  dur? (0.6) } (the wire tears: the pushed stretch goes down flat), z? }` — the farm wire fence (barbed strands sag between posts and lean
  under the press). fence_side_night: `from [326, 690]`, `to [1938, 700]`, posts 9 (over the painted posts — for the lean / fall shots fade to
  fence_side_lean_night / north_fence_gap_night, or ask for a twin painted without that stretch: the painted wire stays straight under it).
  Demo B_fence.
- **Crowd `follow` on an actor** — the existing follow phase with `actor: "<key>"` (or `obj: "<actor key>"`) trails an ACTOR; `along?: y` =
  they keep to that ground line and only track his x (Day 27: he walks the north fence ringing Clover's bell, three hundred dead follow along
  the far side: `{ at, behavior: "follow", actor: "you", along: 640, keep: 40, gap: 0.15, arms: true }` + `wire_fence { bulge: { actor:
  "you" } }`). The herd's tail works the same way: `follow { obj: "<stampede id>" }`.
- **Crowd phase `paths`** `{ at, behavior: "paths", lines: [[[x, y], …], …], speed? (m/s: 0.9; 3.2 with `gait: "run"`), gait?, gap? (0.7 s
  between members on one line), spread? (px, 10) }` — every member walks from where it stands to the start of its line (member i → line
  i % n) and on along it, single file; stops at the end. Kills, `look`, `sink` all see the path position (crowdState hook). The dead pouring
  into the corn paths = this + crowd `sink: { depth: 0.5, edge: "leaves" }` (half hidden by the corn).
- **Crowd phase `heave`** `{ at, behavior: "heave", amp? (12 px at scale 1), rate? (Hz, 0.45), wave? (px, 700), toward?: [x, y], press?
  (0.5), pose?, panic? }` — a packed crowd that cannot move, swaying as one body in rolling waves and leaning on what holds them.

### Machines in the set: `big_wheel`, `wind_wheel`, `hand_pump`
- **`big_wheel`** `{ type: "big_wheel", x, y (hub), r (px), seats? (16), turn? (deg/s, 6) | [[t, deg/s]], stop?: t (eases to a halt over 4
  s), bulbs? (48 + 2 per spoke), lit?: [[t, 0|1]] | bool, riders? (0.7), color?, legs?: { foot: y, spread? } }` — the funfair wheel turning
  slowly, gondolas hanging level and swaying, tiny riders, bulbs chasing. Behind the figures. funfair_hub_night paints only the A-frame and
  hub: `x 1363, y 419, r 300`. On funfair_night the wheel is painted lit (leave it, or cover it with the same object). Demo B_big_wheel.
- **`wind_wheel`** `{ type: "wind_wheel", x, y (hub), r, blades? (18), turn? (deg/s, 40) | [[t, deg/s]], color? }` — the iron farm
  windmill's fan wheel over the painted one (r a little bigger), a blur disc when fast. sheep_lines_night: `x 1392, y 182, r 120`.
- **`hand_pump`** `{ type: "hand_pump", id, x, y (its foot), side? (1: handle to the right), strokes?: [[t0, t1]], rate? (0.9 strokes/s), up?
  (32°), down? (−14°), paint?: false (the handle only, over a painted pump), squeal?: true (a squeal mark each upstroke), water?: true (a gush
  each downstroke), spout?, into?: "<trough id>", color?, s? }` — the iron lever pump; the pumper's step `grip: { obj: "<pump id>", hand:
  "both" }` rides the handle (`gripPt`); the level rising = the `trough`'s `level` keys over the strokes. sheep_lines_night's pump on the
  well: `x 1248, y 868`. Demo B_pump (with wind_wheel + a bucket).

### Air: `fog_bank`, `wind_ripple`
- **`fog_bank`** `{ type: "fog_bank", from? ("right" | "left" | "far": rolling in off the river toward the camera), at? (0), dur? (6 s),
  top? (y, 300), bottom? (1080), layers? (4) | z?: [y, …], density? (0.85), color?, x0?, x1?, until? + fade? (3 s) }` — soft blurred white
  layers sorted with the figures at their depth lines: a figure behind more layers fades to a pale grey shape, then is gone (the dead lose
  her in it). store_yard_dawn: `from: "far", top: 380`; the painted fog twins (store_yard_fog_dawn, jetty_fog_dawn) carry the later shots.
  Demo B_fog.
- **`wind_ripple`** `{ type: "wind_ripple", poly (the standing crop), dir? (deg, 0 = to the right), speed? (px/s, 160), gap? (420), w? (140),
  alpha? (0.24), color?, at?, until? }` — pale gust bands rolling across the wheat / corn (the field swaying). Demo B_wheat.

### Recipes for the other E038 beats (existing names)
- **Wheat**: figures in standing wheat = actor / crowd `sink: { depth: 0.45 (waist) | 0.6 (chest), edge: "grass" }`; the dead rising out of
  the wheat at the next tramline (Day 33) = an actor `sink { depth: 1.05, to: 0.5, at, dur: 1.2, edge: "grass" }` (+ `rise` from a lying pose);
  the drover walking off into it (Day 55) = `go` away with `sink` growing; boot prints (Day 60) = `footprints`; tramlines are painted.
- **Water**: the river ford running brown over the road = `current` / `water` (boats.md) on ford_day; anyone in the river = `wade`; troughs /
  tubs = `trough` (animals-farm-site.md); the downpour = `precip { kind: "rain", sheet: true }` + `rain_tarp`.
- **Lights**: the arena floodlights flicker and die at midnight (Day 13) = `floodlights { keys }` + `plate_fade { flicker }` to
  arena_stand_dark_night; Marlow going black street by street = `plate_fade { plate: "marlow_dark_night", beats, dir }` or one `plate_fade`
  per street `region` with staggered `at` + `flicker` (owner rule: twins, never black shapes); single lit windows = `lit_window { level }`.
- **Small set pieces**: the pickup = `vehicle { kind: "pickup" }` (driving / stopping at the ford edge / buried in dead = crowd `swarm` on it);
  the red diesel tank on stilts → pickup / burner tank = `fuel_hose` + `pour`; the stock-gate padlock opened with a key = prop `padlock {
  open }` + `key` + the measured `hinge { door }`; the narrow steel door held then bolted (Doyle, Day 30) = `hinge` + `thuds` + `door_hands`;
  the shotgun blast into a porch post = `gunfire` + `bullet_hit` + `plate_patch { thumps }`; the well's iron lid lifted = `plate_drop` /
  `hinge`; the two-finger whistle = a hand-at-mouth pose + `ringwaves { follow, from: "head" }`; the generator roaring (Day 47) and falling
  silent (Day 51) = `machine_run { start, run, stop }`.

## H2-E037 engine pass C4 (2026-11-19): a copied shot draws the SAME fight — `stage.vseed`
Every shot-id seed in the engine (motion-8 blow variants / wind-ups / set-ups, rest shapes, crowd arrows / blades, the figures' blink /
sweat / sink offsets) reads `stage.vseed || shot.vseed || shot.id`. `cold-open.mjs` writes `vseed: "<source shot id>"` into every
cold stage (always), `recap-import.mjs` into every recap stage when the episode is at motion ≥ 15 or with `--vseed` (an older sequel
re-imported without it keeps its rendered recap shots). With it the copy's figures are drawn frame for frame as the source's at the same
stage clock (E037 sh_s1_002 = sh_s5_019_1, sh_s1_003_2 = sh_s5_025: 5/5 frames; without it 2–4/5 — blinks and variants drifted). DOM ids
keep the shot id. No vseed = unchanged. An `override` may set its own `vseed`.
**reach-check on a warped stage** (`stage.time`: cold / recap copies) now renders each contact at the SHOT time where the stage clock
reaches it, and skips blows outside the copy's window (not on screen there). Before, it rendered the contact's stage time as shot time
— another frame of the fight — and reported cold copies "out of reach" / "stands on the body" while their sources were clean (E037
sh_s1_002 / 003_1 / 003_2: 6 + 2 false alarms). `H2Stage.warp(time, t)` is exported for tools. fight-tempo / fight-variety /
fight-level read step times (the source clock): on a copy they report the source's fight, sped up / slowed down by `speed`.

## Building collapse (H2-E019 pass C, 2026-11-19)

Engine block "H2-E019 engine pass C: collapse kit" in `stage.js` (+ one hook line in `crowdKills`). Opt-in names only: `roof_fold`,
`facade_fold`, `dust_billow`, crowd kill `under`. Demo `episodes/H2-E019_ceo_zombie/h2/_demo/e019_C_gen.mjs` → `e019_C_demo.json`
(preview it with the stage dir `_demo/stage_epC` = the final plates); regress set `e019_C`. In the video: p05 sh_s5_053 → sh_s5_058
(`h2/fights/MK1_C_patch.mjs`). A collapse may shake the camera: both objects add a GROWING `fx.shake` themselves (`shake: false` = none).

**The kit's dust** is round and cartoon-clean: every cloud is drawn in three passes (all outline discs, then all bodies, then a lighter
lobe on each top), so a mass has ONE billowing silhouette with a thin darker outline, a light-top / dark-foot gradient that moves with
it, and puffs that die by SHRINKING (never see-through balls, never a flat grey block). `alpha` on a cloud = the whole cloud see-through.

### `roof_fold` — a roof / ceiling / galleries folding into a hall (the dead below)
`{ type: "roof_fold", id, at (the first column kicks), columns?: [col…], slabs: [slab…], wave?, creak? (0.8), sky?, back?, floor?, glass?,
streams?, shafts?, debris?, dust?, wall?, shake?, seed? }`
- **col** `{ poly (the painted column, measured), foot? (y, default its bottom), cut? (y where the base breaks off — put it ABOVE the rope
  knot so the knot rides the base; default foot − 14 % of the height), top? (y: the top breaks loose there 0.28 s in and falls on its own),
  dir? (1 = the base kicks right, toward its rope), t? (s after `at`, default 0.3 × i: one after another), kick? (px, 80), fall? (deg the
  shaft tips, default −dir × 70), patch?: [dx, dy] (the plate copied from that offset fills the gap it leaves; a slab crossing the column
  carries the same fill) | back? (colour), z? }` — the base slides toward its rope and twists, the shaft's foot rides it and drops to the
  floor while the shaft tips over and lands with a rebound; grit sprays from the base; a dust burst at the kick and along the fallen shaft.
  The plate's own occluders of those columns must go: `stage.fgOff` (parade_hall_dark: `["col1", "col2", "col3", "col_r2"]`).
  Rope ends ride the bases: `rope { from: { obj: "<roof id>", pt: "c<i>" } }` (points `c<i>` = the knot, `c<i>:foot`, `s<i>` = slab i's middle).
- **slab** `{ poly (cut from the plate: roof, skylight, a gallery band), land: [x0, y0, x1, y1] (the floor box it ends on — always give
  it: its front edge y1 sorts it with the crowd, and the crowd kill `under` reads it), hinge? [x, y] (the wall edge it hangs from;
  default the top corner farther from the middle), t? (s after `at`; default from `wave`), sag? (px, 18), swing? (deg, 24), hold? (s it
  hinges, 0.34), fall? (s, 0.55), spin? (deg mid-air), rot? (deg lying), kind?: "glass" (a skylight: mullions, more glass) | "concrete",
  beams? (n steel I-beams sticking past its edge), rebar? (n), heap? (px: the rubble mound it becomes) }` — cracks run along its outline
  while it sags for `creak` s → it hinges down off its wall edge → it lets go and falls (gravity, a turn), squashing flat onto its `land`
  box → it becomes a rubble mound (outlined blocks, rebar) with a dust burst and a bounce of chunks. The opened roof shows `sky` (a colour
  or vertical stops `[[y, colour]…]`, default night blue: a gap reaching y < 40), else `back`.
- **wave** `{ x? (the first column's x), speed? (px/s, 900), start? (s after `at`, 1.0) }` — a slab without `t` lets go at start + |its
  middle x − x| / speed: the roof goes from the first column outward, never all at once.
- **debris** (n, 90): ¾ fall with the slabs (from their broken edges; each its own size, spin and arc; they hit the floor, bounce once and
  skid), ¼ rain from the roof over the whole collapse; loose ones land in `floor: [y0, y1]` ([700, 1000]); all sorted with the crowd.
- **glass** `{ box, at? (s after `at`), n? (80) }` — a sheet of roof-glass shards fluttering down, glinting, lying a moment.
- **streams** `[[x, y, t0, t1?]]` — plaster pouring from a crack (t after `at`): a thin grit column with grains, to the floor.
- **shafts** `[{ x, w?, top?, to?, lean?, t? }]` | `true` — light through the opened roof (from the first slab's release + 0.3 s).
- **dust** `{ color?, size? }` — every impact's round billowing burst (low, spreading).
- **wall** `{ at? (s after `at`; default 0.4 s before the last slab lands), dur? (2: s to reach the camera), y? (the back line, 640), h?
  (its height at the back, 170), n?, color? } | false` — the rolling dust WALL that swallows the frame LAST: a billowing top row and foot
  row of puffs, a solid shaded body between them and, inside, big SOFT puffs (no outline) drifting with specks of grit; its foot is sorted with the crowd (a dead one in front of it
  stays in front until it passes) and once past the camera it sits over the front layer (ropes, sparks) — the swallowed frame still boils.
- **shake** (px, 16): grows creak → each column → each slab (the last the hardest) → the wall.
- **Times for SFX / looks**: `OBJ.roof_fold.times(o)` → `{ creak, snaps: [column kicks], roar (the first slab lets go), lands: [slab hits],
  patter (after the last), wall }`. Library sounds that fit: `concrete-groan` (creak), `columns-kick-out-crack`, `bridge-crack` (snap),
  `glass-shards-rain`, `parade-collapse-roar` / `stair-collapse-roar` (roar), `debris-settle` (patter).

**Crowd kill `under`**: `kill: { under: "<roof_fold id>", pad? (24), jitter? (0.1), fall?, style?, frac?, at?, dur? }` — each dead one
goes down as the slab whose `land` box (± pad) holds its feet lands (a dust puff, no gore); the ones under no slab die at `at` + a spread
over `dur` if the wave has an `at`; the DUST WALL buries every one still up as its front reaches its feet (`wall: false` on the
wave = not); a death after the cut is dropped. A collapse over two shots = the
same crowds + the same `roof_fold` in the next shot with `at` shifted by the cut (the ones already buried lie dead from its start). Give
the crowd `look` keys: UP at the roof before the slabs (`{ at, to: "up" }`), a flinch round at the first column (`jerk`).

Worked example — the interior (parade_hall_dark; `HALL` in `_demo/e019_C_gen.mjs`, used by sh_s5_054 / 055): four columns (col1 x 761–839,
`cut` 660, `top` 300, `patch` [100, 0]; col2 1053–1127; col3 1354–1441; col4 = the un-roped painted column 1314–1353, foot 722), ten slabs
(the left gallery in two, the upper left, the skylight in two `kind: "glass"`, the back gallery in two, the upper right, the right gallery
in two), each `land` box over one region of the crowd (back rows y 626–706, middle 712–798, near left / right 830–1062), `wave { x: 800,
speed: 500, start: 1.55 }`, `glass { box: [720, 0, 1200, 135] }`, four `streams`, two `shafts`, crowds with `kill { under: "roof" }`, `fgOff`
of the column occluders. 054: `at` 1.6 (ropes taut 0.35 → 0.9, kicks 1.6 / 1.88 / 2.16 / 2.4, the first slabs land 4.0–4.7 s); 055: the same
object with `at` 1.6 − 4.75 (the rest lands 0.2–1.3 s, the wall from 0.9 s swallows the frame by ≈ 3.2 s).

### `facade_fold` — a building front folding down (seen from outside)
`{ type: "facade_fold", id, at (the ground floor starts to buckle), rows: [line…], cols: [x…], gap?, g?, jitter?, vee?, peel?, split?,
windows?, keep?, heap?, reveal_plate, sky?, settle?, last?, plume?, skid?, reach?, debris?, bury?, shake?, seed? }`
- **rows** `[[[x, y], [x, y]], …]` — the roofline (a little ABOVE the painted cornice), each storey line, the wall foot: straight lines
  across the front (a receding front = their slopes); **cols** `[x…]` the bay edges. Cells = storey × bay, each cut in `split` ([2, 2])
  jagged chunks; 12–24 cells read well, ≈ 100 chunk cuts is the most one shot should carry.
- Motion: the ground floor BUCKLES (squashes, tilts) and sinks; each storey rides down on the one below and PANCAKES (`gap` s between
  storeys, 0.36, ground floor first; `g` px/s², 650 — slow: a building falls for ≈ 1.5 s); a cell's chunks spread, drop and turn as it is
  crushed; the top band PEELS out (`peel` deg, 12: tips toward the camera) and drops; `vee { x, w? (600), depth? (46), lead? (0.35) }` = the
  roofline sags in a V toward x and those bays go first; `jitter` (s, 0.2) staggers the bays. Everything sinks into a RISING rubble line
  `heap` ([[x, y]…], the rubble twin's top, left → right): below it the twin shows, above it the pieces vanish; the part of the final heap
  not built yet shows `sky` (stops `[[y, colour]…]` sampled from the plate's own sky; default = yard_night's).
- **Behind the front = its dark INTERIOR, never sky**: a deep-shadow backing with floor-slab edges riding down with their storeys and
  dark column lines fills every crack and gap while the bay stands (its top sinks with the bay; `interior: { top?, foot?, slab? }` =
  colours); dust puffs out of each cell's cracks as it goes (`gapDust: false` = none).
- **windows** `[[x0, y0, x1, y1]…]` (the measured glass) — each pops when its cell goes: the hole goes black, every other pane flies out
  turning and shrinking, glass shards.
- **keep** `[poly…]` — things painted IN FRONT of the front that stay (a lamp post, a solar panel, a sign): cut out of every falling piece
  in its own coordinates and redrawn from the plate on top. The plate's `fg` occluders (the tower, the dozer) still draw over the pieces.
- **last** `{ poly, when? (s after `at`; none = it stands all shot), sway? { deg? (0.8), period? (2.2) }, tip? (deg, −10), drop? (px, 180),
  dur? (0.7), window?: [[x, y] × 4] (the lit glass on it), glow? ("#ffc56a"), die? (s, 1.3), bury? (px), dust? }` — THE LAST THING
  STANDING: it sways while the rest goes, then tips and drops onto the heap (its foot vanishes into it); the window stays lit on the piece
  (it turns with it, a halo follows) and its glow flickers and dies only AFTER it lands; a dust burst where it lands.
- **plume** `{ at?, h? (560), toward? (260), R? (70), n? (64), clear? (s after `at`), drift? (px/s, 60), color?, warm?: { x, r? (700),
  color? } (the side lit by a lamp: puffs within r of x take that warmer tint), soft? (0.62: the soft layers' density), x0?, x1? } | false`
  — the huge LAYERED plume along the whole width (also in front of a standing `last` bay's lower floors, kept low there): soft
  translucent outer puffs behind, a denser core (outline only on its front puffs, darker underneath), a soft veil in front, small wisps
  breaking off its edges; each bay's puffs rise when its ground floor goes, boil up and roll toward the camera; it thins core-first
  (the soft haze lingers) and drifts sideways; under it `settle { at, dur }` crossfades the picture to `reveal_plate` (default 0.6 s after the last storey).
- **skid** (n, 26): chunks thrown out over the yard that skid toward the camera, up to `reach` px (320) below the foot; **debris** (n, 40)
  off the cells' lower edges.
- **Times**: `OBJ.facade_fold.times(o)` → `{ buckle, storeys: [per row, top → bottom], heap: [t0, t1], last: [falls, lands] | null, glowOut,
  end }`. Points `"last:tl"`, `"last:window"`, `"r<row>c<col>"`.
- The ropes from the machine: `rope { taut: [[0, 0.75], [0.2, 1], [snap, 1], [snap + 0.12, 0.15], [snap + 0.3, 0.75], [snap + 0.55, 0.1]],
  until }` (taut and humming, then slack with one whip) + `machine_run` on the painted dozer.

Worked example — the exterior (yard_night; `FACADE` in the demo generator, used by sh_s5_056 / 057): `rows` roof [[0, −90], [1192, 150]],
storeys [[0, 195], [1190, 358]] and [[0, 437], [1190, 490]], foot [[0, 702], [1190, 692]]; `cols` [300, 440, 578, 710, 828, 930, 1025,
1192]; `vee { x: 560, w: 700, depth: 54 }`; 16 `windows`; `heap` = yard_rubble_night's rubble top; `reveal_plate: "yard_rubble_night"`;
`keep` = the solar panel + lamp head + pole; `last` = the corner bay x 0–300 with THE window [[57, 22], [125, 22], [125, 138], [57, 138]]
(`tip` 10, `drop` 170). 056: `at` 0.55, no `last.when` (it stands, swaying, lit); 057 (closer on the left): the same object with `at`
0.55 − 4.2 (the twin settled, the plume thinning) and `last.when` so it drops at 1.45 s, lands 2.2 s, the glow dies by ≈ 3.5 s, + a
`dust_billow` haze.

### `dust_billow` — the kit's round cartoon dust on its own
`{ type: "dust_billow", x0, x1, y (the line it rises off), at, h? (120), spread? (80), toward? (60), R? (46), n? (18), life? (3), drift?
(px/s), grow? (0.32), stagger? (0.18), alpha? (the whole cloud), color? ("#a39d93"), hang?: true (puffs re-born in a loop: dust hanging and
drifting until `until`), soft?: true | density (a soft haze: radial-fade puffs, no outline — use it for dust that HANGS), seed?, front? (false = in the object
layer) }` — an impact puff, a burst at a wall foot, dust hanging over rubble
after a collapse (sh_s5_058: `hang`, `alpha` 0.3, drifting right like the plume).

**Limits**: slabs are flat cut-outs (a hinge is an in-plane turn, not a 3-D fold toward the camera); a `land` box is a rectangle (the mound
is drawn over it — put it on open floor); a body whose feet are outside every `land` box needs the wave `at`; `facade_fold` cells are
straight quads (a curved or stepped front needs more `cols`); the heap is one polyline (no overhangs); `keep` areas show the plate as
painted (a lit lamp stays lit); a collapse longer than one shot = the same object in the next shot with `at` shifted by the cut.

## H2-SP01 looks, screens and the time ring (engine pass D, 2026-11-19)
Code: `channel/h2/stage.js` block "H2-SP01 engine pass D" (+ one hook line at the top of `renderShot`). OPT-IN: a shot changes only with the
looks / fields / app / objects below (or a machine under `look: "thermal"`). Demo `episodes/H2-SP01_machine_zombie/h2/_demo/sp01_D_gen.mjs`
→ `sp01_D_demo.json` (on E038 plates), sheets `_demo/sp01_D_sheet1…11.jpg`. Every effect is a pure function of the shot time, seeded by the
shot id (seekable, frame-identical on re-render).

### Looks — `stage.look` (a frame-fixed overlay on the shot + a CSS grade on the camera; the Situation Bar / machine HUD stay ungraded)
- **`"glitch"`** — the opening flash (Part 1 `> MEMORY · DAY 0 · TIME UNKNOWN`): cold-white desaturated grade with a white haze at the
  edges; horizontal TEAR bands (slices shifted sideways) + RGB split through an SVG filter on the shot; colour tear bands, digital blocks,
  white flash frames, dark dips, grain, scanlines; FROZEN frames and stutter hold the STAGE clock (figures, camera, effects all hold).
  Tune with **`stage.glitch`** `{ amount? (1), base? (0.1: tearing between bursts), tears? (2.4 bursts / s), freeze? (1.1 frozen frames / s),
  split? (4 px RGB split), tearPx? (120: max slice shift), noise?, scan?, flicker?, blocks?, color?, seed?, bursts?: [[t, dur, k]] (extra
  heavy bursts on a beat — a blow, a robot cut), holds?: [[t, dur]] (a frozen frame written in), stutter?: [[t0, t1, fps (10)]] (the picture
  steps at fps), lost?: t | { at } }`. **`lost`** = "Signal lost.": at `lost` a static burst (snow, heavy tearing, 0.28 s), the picture
  collapses to a bright horizontal line (0.18 s), the line shrinks to a dot (0.25 s), the dot fades, then BLACK to the end of the shot.
- **`"memory_glitch"`** — the machine's memories (Day 3 corridor, Day 15 freezer hall): desaturated cold grade (≈ 22 % colour, a pale-blue
  cast), a white haze and a thin cold-white + pale-blue frame line (NOT the channel's sepia `memory`, which stays for commentary lines), a
  constant 1.6 px RGB split, rare light tearing (0.55 / s) and rare short freezes. The same `stage.glitch` fields tune it.
- **`"prologue"`** — 2051: colder and darker (`stage.prologue { sat? (0.42), bright? (0.78), tint? ("#6c8094"), tintAlpha? (0.34), vignette?
  (0.72), dust? (18 floating motes), ash? (0: falling ash flakes — outdoors) }`), ash-grey lifted shadows, a dark vignette. The HUD boot
  (`stage.hud.boot`, a build overlay) sits on top, ungraded.
- **`"grey"`** — Nine's power-save vision (Day 53+): plate AND figures grey, blacks lifted, a soft vignette. `stage.grey { at? (0), dur? (0
  = grey from the start; > 0 = the colour drains to grey over dur s), lift? (0.12), blink? (t | true = at: a 2-frame power-save dip), noise?
  (0..1 grain) }`.
- **`stage.fadeBlack: [[t, alpha], …]`** (any look, or alone) — a black over the whole shot, eased between keys: "Black. Then your system
  restarts" = `[[0, 1], [1.0, 0]]` on the first prologue shot; "When the world comes back grey" = `[[0, 1], [0.4, 1], [1.4, 0]]`; "Then the
  grey goes black" = `[[t, 0], [t + 0.9, 1]]`.
- `stage.glitch` also works on a shot of another look (no grade of its own) — e.g. a hit on Nine's optics. Plate light checks
  (`lightcheck`) skip `glitch` / `memory_glitch` shots, as they skip `memory`.
- **Recipe, the opening flash (5 lines ≈ 15–20 s, "fast and glitching", no time on screen — the parser already hides that Situation Bar):**
  one shot per line, every one `look: "glitch"`, quick cuts on the white-hall plates; line 1 the waist cut (`bursts` on the blow), line 2
  bays + robots pouring out (`holds` on the line), line 3 a blade sweep / `cleave`, line 4 the round steel door with frost (`smoke`, white),
  line 5 "Signal lost." = a short shot with `glitch: { lost: 0.2 }`. SFX: static / glitch hits on the bursts, an electric whine down at `lost`.

### Heat sight on machines (`look: "thermal"`, guide tanks-rail.md)
Under `look: "thermal"` an actor wearing BODY `security_robot`, `machine_shell` or `machine_face` (the robots and Nine — "your shell runs
cold, colder than the air"), an sp01 `drone`, `drone_swarm`, `drone_wrecks`, `drone_belly`, `robot_wreck(s)`, `robot_bay` now read as dark
cold machines (darker than the flat-grey dead); the living still glow white. Nine in the `prologue` variant (bare skin, no shell) stays hot.
`thermal: "machine"` forces the cold machine read on any actor / crowd / object; `thermal: "hot"` keeps one hot (a burning robot).
- **The dead run cold (v13b, 2026-11-20, OPT-IN)** — `stage.thermal: { dead?: "cold" | "grey" (default: the old flat grey), deadAlpha? (0.2: the
  faint dark outline left of a cold dead body; 0 = gone), plateDoors? (true) }` with `look: "thermal"`: every zombie actor / crowd is drawn as a
  near-invisible dark outline (the white head fill vanishes, the black lines at deadAlpha) — v13 rule "heat sight sees ONLY the living";
  the living still glow, machines stay the dark machine read. `plateDoors`: `hinge` / `rolldoor` / `slidedoor` / `shutter_drop` objects take
  the plate's grade (they are cut from the plate) instead of the grey "cold" object read. SP01: sh_s1_057, sh_s1_058.
- **Cut-outs grade (v13b, with any `stage.thermal` object — `thermal: {}` alone is enough)**: the plate cut-outs (`fg` occluders) take
  EXACTLY the plate's CSS grade (`grayscale(1) brightness(0.45) contrast(1.1) blur(1px)` as one sRGB matrix + the 1 px blur, on the
  cut-out's image). Without it (older shots, the E025 demo — regress c32_old) the old lighter matrix (+0.03, no blur) on the clipped group
  stays: light patches with hard polygon edges over cars / doors. Every new thermal shot over a plate with `fg` should carry `thermal: {}`.

### GP-Altron on screens — app `"altron"` (screen / tablet_ui / altron_kiosk)
`screen { app: "altron", quad | quad4, h?, … }`, `tablet_ui { app: "altron", full: true, … }` (the full-frame insert: the words readable) or
the kiosk below. App fields: `{ power? (t: the screen lights — a white flash, the ring opens; default the object's at), field?: "white"
(default: the screen lit white, a white ring with a pale-blue glow) | "dark" (a white ring on black), text?: "WELCOME. YOU ARE ON TIME." |
[[t, "text"], …] (each replaces the last; "\n" = a break; typed in at cps? 22 with a block cursor; IBM Plex Mono, auto-fit, ≤ 3 lines),
textAt? (power + 0.9), talk?: [[t0, t1], …] (the ring pulses with the voice: it breathes bigger, its halo flares, ripples run outward —
match the GP-Altron TTS lines), spin? (16 °/s: the ring's gaps, arcs and ticks turn), size?, big? (a smaller ring, bigger words: small
screens), textSize?, crack?: t | { at, x?, y? } (a fist through it: cracks run out from x, y (0..1), a white flash, 0.5 s of flicker, then dark
cracked glass with a stuck cyan line; the voice stops), phases?: [[t, "off" | "on" | "glitch" | "dead"], …] }`. On a `screen` the halo round
the screen pulses with the voice and dies with it. Voice the `talk` windows with the GP-Altron TTS voice (docs/special-episodes.md).
- **`altron_kiosk`** `{ type: "altron_kiosk", kind: "pay" (car-park pay station; x, y = its foot) | "atm" (a cash machine set in a wall;
  x, y = the floor below it) | "post" (a bus-stop info screen on a pole) | "doorbell" (a video doorbell, x, y = its centre: its ring light
  glows / pulses), s?, face?, sign?: false (pay: the blue P), eye?: true | [[t0, t1]] (the lens glows: watching; default while lit),
  shakes?: [[t, dur, amp]], z?, layer?, + the app's fields (power, field, text, talk, spin, crack, phases) }` — a white code-drawn machine
  (keypad, card / ticket / cash slots, a speaker grille, the lens above the screen); kiosk screens default to `big` words. With `crack`
  it shakes and glass shards drop to its foot. Do NOT use the object `at` as the power-on (it hides the whole machine before it): write
  `power`. Sorted with the actors at its `y`.
- Recipes: **Day 2** pay machine = a wide two-shot (`altron_kiosk pay`, `power` on "the screen lights up white", `text: "Good afternoon,
  Sara."`, `talk` on the quote) + a close (cam z ≈ 3.4 on the screen: the words read) + Nine's `cross` / `jab` pose step at `crack.at − 0.05`.
  **Day 3** "eyes everywhere" = a quick run of closes on `post` / `atm` / `doorbell` kiosks (in a wide they are tiny). **Day 15 memory** =
  `look: "memory_glitch"` + the freezer-door screen as a `screen` quad on the plate, then the full-frame insert (`tablet_ui app: "altron",
  full: true`) for "Words appear under the ring". **Day 30** "The terminal screen turns white" = `screen { app: "altron", quad (the plate's
  terminal), power, text: [[t, "HELLO AGAIN."], …], talk }`.

### The Day-30 security archive — `cams` + `archive`
`screen { app: "cams", quad, title: "NORTHGATE · SECURITY ARCHIVE", clock: "20:52:00", archive: { date?: "DAY 0", rate?: n | [[t, n], …]
(the footage clock's speed, step keys: 1 = real time, 21600 = a day in 4 s), bar?: false, from?, to? (footage seconds the timeline bar
spans) }, feeds: [{ label: "FREEZER HALL", cam: 3, scene: {…} | shot: "<shot id>" }] }` (or `tablet_ui { app: "cams", full: true, … }` for the
readable insert) — LIVE becomes an amber ▶ PLAYBACK (▶▶ 6 H/S / 30 MIN/S / ×4 while `rate` races), the top-bar and tile clocks read
`DAY 0  20:52:14` and roll the day over (`DAY 1 …` past midnight), an amber timeline bar + playhead runs along the bottom.
- **Staging the archived scenes:** build each moment as its OWN full stage shot in the part file (plate = the freezer hall; Nine in his
  `memory` variant walking in, laser blade out; the screen by the round door with "WELCOME. YOU ARE ON TIME." (an `altron_kiosk` or a
  `screen` quad); the blast door slamming down on his left arm = a `rolldoor` / `shape` with `keys` dropping (the door itself: set-piece
  pass); white robots stepping out of `robot_bay`s on both sides; the blast through the window), with NO look (the feed gives the CCTV grade),
  then show it on the terminal with `feeds: [{ shot: "<that shot id>", label, cam }]` (h2-merge / preview / build copy its stage into the
  feed — `pipeline/h2/feeds.mjs`). One terminal shot per narrated line: "timed 20:52 on Day 0" = the screen in the room (Sara at it), then the
  full-frame insert; "You lie there and don't move, and the timestamp runs on: twenty-four hours" = an insert of the car-park shot (Nine
  lying in the glass) with `archive.rate: [[0, 1], [1.0, 21600]]`, `clock` = the footage time of the fall. `offset` on a feed starts it later.
- Words on a wall screen at plate scale are small: give the readable beat a close camera or the full-frame insert.

### The time ring — `time_ring`
`{ type: "time_ring", x, y (the floor under the ring's centre), s?, face?, view?: "front" | "three" (48°) | "side" | yaw° (0 = the table's
axis at the camera) | "pov", tilt? (0.22: how far the camera looks down), persp? (0.0018: depth perspective), table?: false, cables?: false,
hum? (1: the idle pulse — the glow breathing at 0.8 Hz, light orbs running round the inner edge, blinking status lights), blaze?: t | { at,
dur? (1.6), flood?: false, hold?: false (fade back out after) }, z?, layer? }` — "a white ring taller than a man around a steel table":
Ø ≈ 150 units (a figure is 100) of white ceramic housing (graphite seams, a 3-D rim, a dark plinth, cables on the floor), its inner edge
glowing white with a pale-blue bloom, a light disc inside, a halo on the wall and a pool of light on the floor; the steel table (top 50
units, a slab with its visible sides, legs, a shelf) runs through it. **blaze** ("The white ring … blazes, and the light swallows you"): the
glow flares, the disc fills white, 18 rays turn out of the ring, then the light floods out from the ring and the frame goes PURE white (a
frame-fixed white over the prologue grade) and stays white (cut on it). A figure lying on the table: `pose: "lie_back"`, `s` = the ring's
scale, `y` = ring y − 52·s, `z` = ring y (it sorts between the ring's far half and its near half — the near half covers him where the ring
turns; past ≈ 50° his head can hide behind it: use 30–48° or move him), `offWalk: true`. **`view: "pov"`** (lying on the table, looking
up): `x, y` = the ring's centre in px (below the frame, default 960, 1500), `R?` (1150 px), `band?` (190 px) — the ring's inner band arching
across the top of the frame, over the plate's occluders; `blaze` works the same.
- Prologue recipe: shot 1 `look: "prologue"`, `fadeBlack: [[0, 1], [1.0, 0]]`, `hud: { boot: true }`, the ring `three` with Nine on the
  table, Jon `reach_forward` over him, fighters at consoles (`screen` quads glowing); the photo on his chest = a `paper` / insert; the last
  line = `blaze` (then cut to Day 1).

**Limits:** the glitch tear is a filter on the whole shot box (strips at the frame edges show the background when a band slides — the
look); a frozen frame also freezes `fx.shake` and camera moves; `lost` needs ≥ 1 s after it in the shot; looks are not drawn inside nested
feed scenes (only their held clock); the ring's near / far split is two layers (a figure walking THROUGH the ring sorts by its z only);
the kiosk is front-on only (a turned machine: paint it in the plate and use `screen { app: "altron", quad4 }`).

## H2-SP01 set pieces (engine pass E, 2026-11-19)
Code: `channel/h2/stage.js` block "H2-SP01 engine pass E" (before `window.H2Stage`) + three hook lines (crowd kill `shock` in `crowdKills`,
`OBJ.__sp01Epost` after pass B's post hook, `A.hsNow` = the figure scale each frame); `channel/h2/rig.js` block "H2-SP01 engine pass E" (time
keys on Nine's items + 4 props). OPT-IN: a shot changes only with the names below (one automatic part: a bullet `hit` on an actor wearing
`machine_shell` / `machine_face` sparks — only SP01 has those). Demo ON THE REAL SP01 PLATES: `episodes/H2-SP01_machine_zombie/h2/_demo/
sp01_E_gen.mjs` → `sp01_E_demo.json` (40 shots), sheets `_demo/sp01_E_sheet1…14.jpg`. Every effect is a pure function of the shot time.

### New objects
- **`phone_ring`** — every phone ringing: `{ phones?: [[x, y, s?, rot?]…] (lying on a floor) | scatter?: { box: [x0, y0, x1, y1] | poly, n,
  seed? } | windows?: [[x0, y0, x1, y1]…] | { quad: [tl, tr, br, bl] (a façade's window grid), cols, rows, w? (0.42), h? (0.55), skip?, only? },
  at?, until?, stagger? (0.5 s), wave?: { from: [x, y], speed } (rings spread street by street), cadence?: "uk" (two rings, a pause) | "steady",
  period? (3), size? (px), rings? (sound arcs), pool? (light on the floor), halo? (a soft glow round a ringing window), color? }` — floor phones
  = black phones whose screens light pale blue, a buzz-jitter on each ring, a light pool + ring arcs; windows = a cold glow + a lit screen dot.
- **`beam_fall`** — a roof beam crashing down: `{ from, to (as it LIES), w?, at (lands), drop? (320 px), tilt? (24°), kind?: "timber" | "iron",
  color?, debris? (12), dust?, lift?: { at, dur? (0.9), end? (1 = the `to` end rises), h? } (prised up with a bar), roll?: { at, dur?, dx?, dy? }
  (shoved off), layer: "actors", z }` — falls with gravity and a turn, a shadow under it, bounces, bits fly, dust puffs.
- **`dust_plume`** — a dust cloud standing over a ruin and leaning off "like a flag": `{ x, y (base), w? (300), h? (520), at?, rise? (4 s), lean?
  (220 px), flag? (streams sideways at the top), n? (46), speed? (10 s per puff), color?, shade?, alpha? (0.8), base?: true (a lumpy outlined
  foot), seed? }`; `at: -12` = already standing at the cut.
- **`mouth_blast`** — "the tunnel breathes in, and then fire comes out of both ends": `{ mouths: [{ x, y (the opening's floor centre), w, h, dir?:
  [dx, dy] (the way out on screen; [0, 1] = at the camera), reach? (1.6 × w), up? (smoke climb px), s? }], at (the bang), breathe? (0.7 s: the
  opening darkens, specks streak IN), dur? (2.4), burn? (true: flames lick out of the top of the arch after), smoke?, glow?, puff? (46: the
  biggest ball's radius in units), front? (true: over a plate_fade to the burning twin) }` — lobed cartoon fireballs per puff (white → yellow →
  orange → red → black smoke), a glow on the surroundings, a black smoke column. `OBJ.mouth_blast.times(o)` → `{ breathe, bang }`.
- **`live_line`** — a live line snapping off a frame and dropping into water: `{ from (the end that tears loose), to (still fixed), drop
  (where the loose end lands), at, dur? (0.85), sag?, w? (4), sparks?, arc? (crackling at the live end), until? }` — `times(o)` → `{ snap, lands }`.
- **`water_surge`** — white light running across flooded ground: `{ id, from: [x, y], area: poly (the water), at, speed? (1100 px/s), dur?
  (2.6), veins? (14), flatten? (0.45), color?, glow?, sheet? (0.45), kill?: [actor keys] }` — forked veins grow out of `from` (clipped to the
  water), the sheet glows. **Crowd kill `{ shock: "<surge id>", style? ("fold"), fall? (0.7), jitter?, frac? }`**: each dead one standing IN the
  area folds into the water the moment the light front reaches its feet (with a crackle). `kill: [keys]` on the surge does the same for actors.
- **`dead_sea`** — the far rows of a wading horde (thousands, cheap): `{ quad: [farL, farR, nearR, nearL], rows? (14), per? (40), size?, toward?:
  [x, y], speed? (14 px/s), at?, shock?: "<surge id>", water? (rings at the feet), holes?, seed? }` — grey-green heads, short bodies, arms
  forward; shocked = a ring flash, then folded into the water (a low hump + the head).
- **`charge_cable`** — Nine's heavy copper charging cable from the port under his ribs: `{ actor, to: [x, y] | { obj, pt } | { actor, hand },
  port?: "rib" | "hand0" | [ux, uy], pair? (true: two cables), sag?, w?, color?, clamp? (the copper clamp at `to`), flow?: true | [[t0, t1]]
  (pale-blue pulses running INTO him), surge?: t | { at, dur? (0.35) } (a white-hot flash races up the cable into his chest: sparks at both
  ends, the cable glows orange and smokes), unplug?: t (+ unplugDx: the plug end drops where he stood) }`. Day 7 generator, Day 35 lorry
  batteries, Day 39 barracks generator, Day 49–51 transformer: the same object, `to` = the battery / generator terminal.
- **`searchlight`** — a tower light sweeping, then locking on someone: `{ x, y (the lamp), aim?: [x, y] | keys, sweep?: { a, b, period? (5) },
  lock?: { actor, at, dur? (0.5) }, r? (70 px pool), tilt?, color?, alpha? (0.3), lamp? }`.
- **`machine_hit`** — rounds on Nine's shell: `{ actor, pt? ("chest"), at: t | [t…], dx?, dy?, size? (1.4), marks? (a dark pock stays) }` —
  a white flash, sparks, white ceramic chips that fall to his feet, a smoke wisp, NO blood. **Automatic**: a `gunfire` round (or a bullet `hit`)
  on an actor wearing `machine_shell` / `machine_face` becomes this (the dry body puff is dropped). Write the soldiers' gunfire with `kill:
  false, hit: { stop: false, push: 0 }`: he stands and takes it.
- **`frost_seep`** — cold mist out of a freezer door's seams: `{ ring?: [cx, cy, rx, ry] (the round vault door) | rect? | seams?: [[x0, y0, x1,
  y1]…] (several doors), at?, rate? (9 /s), fall? (110), floor?: y, crawl? (30 px/s), spread? (600), burst?: t | [t…] (a door opens: a big cold
  cloud rolls out), color?, edge? ("#a9c6d6": the blue rim that reads on a white hall), alpha?, seed? }`.
- **`arm_laser`** — Nine's LEFT-forearm laser (Day 0 memory only): `{ actor, hand? (0), to: [x, y] | [[t, [x, y]]…] (a sweep) | { actor, pt },
  on?: [[t0, t1]], w?, color? }` — a white-core pale-blue beam from the wrist, a muzzle glow, sparks where it hits. Pair it with the robot's
  `hit: { cut: "waist", weight: "kill", by }` (pass B) where the sweep crosses it.
- **`sheet_cover`** — a white sheet over a body on a steel table: `{ x, y (the table top), len?, s?, face? (the head side), color?, table?
  (true), h?, drop?, breathe? (false), layer: "actors" }`.
- **`stretcher_carry`** — a canvas army stretcher between two bearers: `{ id, a: <front bearer>, b: <back bearer>, color?, pole?, sag?,
  layer: "actors" }` — the poles run hand to hand every frame; the rider = actor `ride: "<id>", seat: "bed"` (lies along it, `lie_back`).
  Bearers walk with `hands` held low (front `[[-6, -44], [-4, -44]]`, back `[[14, -44], [12, -44]]`) and `prop: null`.
- **`seat_coat`** — a coat over a car seat's headrest (the decoy): `{ ride: "<vehicle id>", seat? ("driver"), color?, window? }` — drawn just
  above the car, clipped to its side windows, a glass tint over it; it rides the car's moves.
- **`notebook_page`** — Sara's notebook (the readable insert): `{ full?: true | x, y, w, art?: "hand" | "arm" | "both", draw?: [t0, t1] (the
  pencil lines go down in order, a pencil follows), text?, textAt?, cps? (13), pencil?, lines?, paper?, rot? }` — ruled cream paper on the black
  cover; the arm's shell plate by plate (seams, the blade slot, the elbow ring, a cross-section) and the hand (each finger joint plate by
  plate, the thumb, hatching); `text` = her handwriting (H2Hand). `full` draws in the front layer.
- **`painted_sun`** — the children's yellow sun painted on concrete (Nine's 2051 memory): `{ x, y, r? (80), rays? (12), color?, drips?,
  wall? (the concrete colour | false), faded?, full? (the concrete fills the frame, front layer) }`.
- **drone_swarm `into.hole` / `into.behind`** (fixes pass C's fade in the air): `into: { point, r?, at?, hole?: poly (the tunnel opening as
  painted: a member within `r` × 0.7 of the point is drawn only INSIDE it and darkens into the tunnel), behind?: poly (a portal / hill face in
  front of the opening: members are hidden where they overlap it), dark? (0.85), clipK? (0.7) }`.

### Rig keys (rig.js pass E) — Nine's items over time
- `machine_face { eye?: [[t, "blue" | "off"]…] (stepped), power?: 0..1 | [[t, v]…] (the eye glow dims: shutdown) }`.
- `machine_shell { power?: 0..1 | keys (the cell's glow through the chest plate dims), darkAt?: [[t, [parts]]…] (the parts that go dead
  grey from t on — the blast door / the beam crushing the arm) }`.
- `arm_scar { bold: true, stitches: [[t, n]…] }` — the stitches go in one by one (Day 14).
- Props: `usb_drive` (the black drive), `sample_bag` (Sara's white cold-sample bag on a strap), `suture` (the curved needle + black thread;
  the long thread = `rope { from: { actor, hand: 1 }, to: { actor: "n", hand: 0 }, w: 1, color: "#111" }`), `photo_print` (Sara's small
  photo). Already there: `walkie` (the police radio), `crowbar`, `notebook`, `hat` (a cap in the hand), `grenade`, `stretcher` (wheeled).

### Recipes per beat (plate · key fields · timing · SFX to request)
1. **East-wing collapse, Day 25.** *Lever*: `winch_truck_night`, Sara `ground: "truck_deck", z: 990` (above the truck occluder), `breaker {
   lever: "winch", box: false, state: [[0, 0], [t, 1]] }` + her `grip { obj, hand: 1 }` → `push` at t; the cable `rope { from: [975, 830] (spot
   cable_out), to: [150, 640] (wing_hole), taut: [[0, 0], [t + 0.15, 0], [t + 0.8, 1]], slack: 110, front: false }`; `tremor { actors: ["sara"] }`
   (SFX winch-clunk, cable-twang, engine-strain). *Columns*: `roof_east_night` looking down into the wing — six of the painted columns
   (`E_columns`: x 477 / 570 / 656 / 730 / 788 / 840) as `roof_fold.columns` 0.22 s apart + `sparks` at each `cut`, ropes column to column
   (`{ obj: "roofE", pt: "c<i>" }`), `phone_ring scatter` over the floors, the packed dead `crowd { kill: { under: "roofE" } }`, then the roof
   slabs + `dust_billow` (SFX columns-kick-out-crack ×6 "like gunshots", parade-collapse-roar). *The wing folds*: `aldrics_yard_night` +
   `facade_fold` (rows / cols / windows in `E_fold`, `reveal_plate: "aldrics_yard_ruin_night"`, `settle`) + the corridor `roof_fold` (one slab
   hinged at the main-building end) + `phone_ring windows` (the wing's window holes) until the fold. *The noise over the city*:
   `aldrics_high_night` + `plate_fade` → `aldrics_high_collapse_night` + `dust_plume` + `dust_billow`. *The beam*: `aldrics_yard_ruin_night`
   close (cam z ≈ 3.6 on (1240, 715)), Nine `lie_back` at (1240, 742) `offWalk`, his shell `darkAt` at the landing, `beam_fall { from: [1150,
   772], to: [1262, 716], at, layer: "actors", z: 775 }` across his left arm / shoulder + `dust_billow` + `fx.shake` 0.35 s (a world event)
   (SFX beam-crash, metal-crunch). *Dug out*: the same beam with `at` in the past + `lift` (Sara `bar_hook` → `bar_strain`) + `roll` (`push`),
   a hanging `dust_billow { hang, soft }`; Nine is `you@crushed` from here. *The flag* (CLIFF): `aldrics_high_dust_day` + `dust_plume { at: -12,
   lean: 300, flag: 320 }` + sp01 drones `wander` round it.
2. **91 phones.** Day 1 `linden_ext_dusk`: `phone_ring windows { quad: [[1278, 258], [1556, 120], [1556, 735], [1278, 652]], cols: 6, rows: 7 }`
   + the end face `{ quad: [[1812, 118], [1874, 118], [1874, 738], [1812, 738]], cols: 1, rows: 7 }`; the street dead `look` up at the block,
   then a `phases` move to the door. Day 21 / 25 the wing in the dark: `roof_east_night`, a night `tint`, `phone_ring scatter` (cam z ≥ 2 so the
   phones read). Day 19 the dark houses: `roof_night`, `phone_ring windows` (a list of small boxes on the houses) + `wave { from, speed: 420 }`,
   `rings: false`. SFX phones-ringing-many (a bed: give it `dur`).
3. **Harrow Hill, Day 43.** The swarm in: `harrow_wide_dawn` (`into: { point: [478, 650], r: 120, hole: <the south opening> }`, `size` ≥ 2,
   `minPx` 12) and `tunnel_south_day` (`into.hole` = the painted arch, `E_swarm_south`). The decoy: `tunnel_north_day`, `vehicle { kind: "car",
   glass: 0.3 }` + `seat_coat { ride, color: "#5d6b3a" }`, `run`, `moves` into the mouth. The rounds on the tanker: `tunnel_in_dawn`
   `bullet_hit { kind: "metal", size: 3 }` + `sparks` ×2, the third + a `water { color: "#d9c27a" }` jet (fuel). The ledge: Nine `ground:
   "ledge", offWalk`, `gunfire { target: [x, y] down the mouth }`, then `grenade_pin` → `grenade_throw_wind` → `grenade_throw` ×3 + `prop
   grenade` arcs into the dark. The blast: `mouth_blast` on `harrow_wide_dawn` (south (472, 672) dir [-1, 0.45], north (1368, 670) dir [1,
   0.35]) + `plate_fade` → `harrow_wide_fire_day`; on `tunnel_north_day` one big mouth (x 962, y 770, w 380, h 250, `burn: false, puff: 34`) +
   `plate_fade` → `tunnel_north_fire_day`, burning drones `path` + `tumble` out; later the `*_burnt_day` plates. `fx.shake` ≈ 1 s (a world
   event). SFX tunnel-inhale (0.7 s before), fuel-explosion-big. Sara out of the culvert: `culvert_day`, crawl poses.
4. **Kellbridge, Day 51.** Sirens: `blink_lights { pattern: "alarm" }` on the mast lamps + `ringwaves`. The horde: `dead_sea { quad: [[220, 612],
   [1420, 575], [1420, 770], [300, 800]] }` + a near `crowd` (≤ 20) moving at the control building + `wade {}`. Charging:
   `sub_transformer_night`, Nine `ground: "transformer_steps"`, `charge_cable { to: [1350, 890] (spot clamp), flow: true }`. Breakers:
   `sub_switch_night` platform (`ground: "platform"`), two `breaker { box: "panel", state, spark, lamp }` + `grip` / `push` (or
   `sub_transformer_night` `lever: "brk_l" / "brk_r"`). The line + the light: `live_line { from: [930, 235], to: [680, 190], drop: [700, 720] }` →
   `water_surge { from: <drop>, area: plates_meta regions.flood, at: <lands> }` + `plate_fade` to `sub_yard_surge_night` (0.25 s, `to` 0.75) and
   back + crowd `kill: { shock }` + `dead_sea { shock }`; the sirens' `until`. The surge back: `charge_cable { surge, unplug }` + Nine `jolt` →
   `go` with `arc` off the steps → `lie_back`, `smoke`, his face / shell `power` keys to 0 + `eye` off, `fadeBlack` (pass D). SFX
   line-snap-spark, electric-surge-water, sirens-die, surge-crack, power-down-whine.
5. **Northgate Day 0 (memory / the archive feed).** The blast door: `freezer_cam_night` + a shot `doors: { blast_slam: { kind: "roll", quad
   (the blast door), rail: 0.04, src: { quad, slats: 1, plate: "freezer_cam_open_night" } } }` (the slab texture from the twin painted DOWN) →
   `rolldoor { door: "blast_slam", open: [[0, 1], [t, 1], [t + 0.27, 0.36], …] }` stopping on his arm + `sparks` + his shell `darkAt` (SFX
   blast-door-slam). Frost: `freezer_hall_night`, `frost_seep { ring: [1029, 516, 93, 84], floor: 600 }` + `plate_fade` →
   `freezer_hall_frost_night` + the screen (pass D app altron). 22:00 every freezer: `freezer_cam_night` → a `plate_fade` region to
   `freezer_cam_open_night` + `frost_seep { seams, burst }`. Thrown through the glass: `glass_burst { box: the right window }` + Nine `jolt` →
   `go { arc }` → `hide`. The left laser: `arm_laser` (`ng_corridor_side_dusk`, look `memory_glitch` / `glitch`). In the archive: build these as
   their own shots and show them with `cams { feeds: [{ shot }] }` (pass D).
6. **Day 60, Fort Ashby.** `ashby_field_dawn`: four `searchlight`s at the tower lamps ([351, 366], [721, 355], [1225, 338], [1680, 321]) `sweep`,
   two `lock` on Nine; `machine_face.scarf.slip`; soldiers on `ground: "tower_l" / "tower_r"` (`offWalk`). The rounds: `gunfire { target: "n",
   pt: "shoulders" | "chest" | "head", kill: false, hit: { stop: false, push: 0 } }` → automatic `machine_hit` sparks + white chips; Nine never
   raises the blade (no prop), turns `stand_front` over Sara (`crouch`), then `kneel`. The shutdown: `look: "grey"` + the face `power` / `eye`
   keys + the shell `power` + `slump_over_kneel` + `fadeBlack`. Chains: `rope { style: "chain" }` straps across him. The stretcher:
   `stretcher_carry` + the rider `seat: "bed"`; the commander `commander@capless` with `prop: { type: "hat" }` (two copies: `hide` / `show`).
   The lab: `ashby_lab_night`, `sheet_cover`.
7. **Props and inserts.** The photo on his chest: `prop photo_print` (`front: true`, a close cam; the readable photo = an insert). The USB:
   Sara `prop: usb_drive` at the `backup_in_night` terminal. The notebook: `notebook_page { full, art: "both", draw, text: "Unit Nine. I'll see
   you in the future.", textAt }` (SFX pencil-scratch, pencil-write). The radio loop: `prop walkie` on the grass (`front`, scale 6) + `glow {
   pulse }` + `ringwaves { notes }` (voice: the radio fx). The sun: `painted_sun { full: true }` under a light `glitch`. Stitching: Nine
   `sit_floor`, his left forearm out (`hands`), `arm_scar { bold, stitches: keys }`, Sara `kneel_tend` + `prop suture` + the thread `rope`.
   The sample bag: Sara `prop: sample_bag`. **Blade overheat recipe** (90 s → cool 15 s → out): `laser_blade { heat: [[t0, 0.55], [t1, 1]],
   out: [[…, 1], [t2, 1], [t2 + 0.3, 0], [t3, 0], [t3 + 0.25, 1]], steam: true }` + a `guard` pose while it is in (SFX blade-overheat-whine,
   blade-retract-hiss, blade-extend); across a fight, put the 90 s mark on the shot whose line says it.

**Limits:** `roof_fold` seen from the high roof leaves flat dark gap shapes where the slabs were (there is no interior twin of the wing —
the dust covers it within ~1 s); `seat_coat` knows only the `car` kind's windows (others need `window`); `dead_sea` folded bodies are humps,
not full figures; `mouth_blast` balls are cartoon lobes — on a close, wide mouth keep `puff` ≤ 34 and let the painted fire twin carry the
rest; `arm_laser` does not cut by itself (write the robot's `hit { cut }` at the sweep); phones in a façade grid are evenly spaced (use a
`windows` list of boxes for an irregular painted façade).

## H2-E037 items (Walmart, engine pass A — the store, 2026-11-29)
Code: `channel/h2/src/stage/99z_e037a_*.js` (0core · lift · bales · lights · flood · bits · zz_export) + rig `99z_e037a_props.js`. **No motion
level**: new object types, one new screen app, the `switch` step on two more objects, one new `float_debris` kind — a shot that names none of
them draws as before. Demo (stand-in W01 plates, the E037 plates were not painted yet): `episodes/H2-E037_electrician_zombie/h2/_engine_A/`
(`e037A_gen.mjs` → `e037A_demo.json`, 15 shots; sheets `stage_ep/h2/preview/e037A/snaps/contact-sheet-*.jpg`). The bale wall + baler are in
`guide/barricades.md` "H2-E037 items", the props in `guide/cast-items.md` "H2-E037 items", the sounds in `guide/foley.md` "H2-E037 pass A".

### The signal code — `CODE37` (shared with pass B: the streetlights, the porch light, the knocks)
Every light / needle / knock that "spells" something reads ONE helper (global `CODE37` in the stage bundle, also `H2Stage.CODE37`): Morse
timing — a dot = 1 unit on, a dash = 3, 1 unit off inside a letter, 3 between letters, 7 before it repeats. `code: "SOL"` (letters) or
`"... --- .-.."` (dots / dashes). S-O-L = three short, three long, one short one long two short; H-E-R-E = `.... . .-. .`. Options on any
object that takes a code: `unit` (0.22 s), `dash` (3), `gap` (1), `letter` (3), `word` (7), `rest` (7), `at`, `until`, `loop` (true).
`CODE37.at(code, t, opt)` → 0..1 · `CODE37.seq(code, opt)` → `{ on: [[t0, t1]…], period }` · `CODE37.times(code, opt, t0, t1)` (foley ticks).

### The scissor lift (Day 0)
- **`scissor_lift`** `{ id, x, y (the floor under the middle of its base), yaw? (0: long side to the camera, the +x end to screen right),
  len? (m, 2.6), wide? (1.15), height?: m | [[t, m]] (the DECK height; folded 1.3, Day 0 = 9 — keys ease: rise / sink, the arms fold),
  stages?, color? ("#f2b51c"), deck?, rail?, sway?: [[t, amp m (0.25), dur? (2.6)]] (rocks along its length, more the higher it is), shake?:
  [[t0, t1, amp?]] (a fight on it), jolt?: t | [t…] (the emergency stop: a hard dip, a bounce, a lurch), estop?: t (the red mushroom goes
  down, the beacon stops), beacon? (amber, flashing while it moves), ctrl?: ±1 (the control-box end) }` — a 3-D yellow lift: base, castors,
  the scissor stack (rear pins fixed, front pins sliding), the deck, guard rails (top / mid / toe board), the control box.
- **Seats** (actor `ride: "<lift id>"`): `"deck"` / `"deck@u"` / `"deck@u@v"` (u along 0..1, v across 0 near rail .. 1 far rail) — the rider
  stands ON the deck and rises / sinks / sways / jolts with it, sorted between the far rails and the near rail; `"end"` / `"end0"` (`@v`) =
  folded over the +x / −x end rail, hips on the top rail (`slump_over`, eyes closed) — "he folds across the rail" and rides down with it.
  A rider's `deck: [[t, u]]` / `deckV` slides it along the platform (the lunge). Two copies for "turns, fights, folds": the standing one
  `rideOn: [[0, t]]`, the draped one `rideOn: [[t, 99]]`. Strikes between riders play their poses (give `pose` + `wind`; reach-check passes
  at u 0.3 ↔ 0.58).
- Off the edge (H2-E037 pass D1): rider steps `hang` / `hang_regrip` / `hang_grab` / `pull_over` / `mantle` and the attacker's
  `lean_over_rail` — hanging below the end edge by the fingers, pulling him over (his 9 m fall), hauling back over the rail: guide/climbing.md
  "Hanging from a lift's edge".
- Hands on the controls: `grip: { obj: "<lift id>", hand: 1 }` (gripPt = the lever; point `"ctrl"` / `"estop"`) + `push` at `estop`.
- **`lift_pov`** `{ rail?: true, color?, sink?: { at, dur? (6), by? (px, 280), zoom? (0.1) } | drop?: [[t, 0..1]], sway?: [[t, deg (2.5), dur?]],
  jolt?: t }` — camera A ON the platform: the rail fixed across the bottom of the frame (hud), the store sliding UP past you as the lift
  sinks (a camera move down the plate — give the shot cam zoom ≥ 1.3 so the plate has room), the sway as a roll, the jolt as a dip.
- Recipe Day 0: `L_fight` (sway at Danny's lunge, `estop` + `jolt` 0.05 s later, `shake` through the swings, the draped copy), `L_sink`
  (`height: [[t0, 9], [t1, 1.3]]`, the crowd running in below), `L_pov` (camera A).

### Garden-center lights (Day 27)
- **`yard_lights`** `{ rows?: [{ from, to (a floor line), n, kind?: "reindeer" | "tree" | "mix", size? (m: 1.35 / 2.2), face?: ±1 | "mix" }],
  items?: [{ kind, x, y, size?, face?, graze? }], blaze?: t (they blaze on in a wave from each row's `from`, each blinking twice then
  steady — NOT `on`, that is every object's visibility), stagger? (1.6 s), out?: t, color? ("#ffe6a6" warm | "#eef6ff"), colors? (mixed
  bulbs on the trees), twinkle?, glow? (1), dark? (0.65: the unlit plastic), dazzle?: true | [crowd i…], dazzleDur? (12), seed? }` — wire
  light-up reindeer (bulbs along every wire; a third grazing, head down) and lit Christmas trees (tiers, a garland spiral, a star), each on
  its own foot line (the dead walk BETWEEN them), a glow along the wires, a halo + a floor pool each. `dazzle`: the zombie crowds' heads snap
  up at the blaze, then they drift in among the lights at a slow shamble. Give a dark plate / `tint`; the grille dropping behind them =
  `shutter_drop` / a measured `rolldoor`.

### The flood + the switch (mass kill 1, Day 30) — reuse first
- Pump + sprinklers: `sprinkler { heads, spray: [[t, …]], floor, front: true }` (19:04). The water: `stage.water { depth: [[t, d]] (0 → 0.2 =
  shin), area, ramp: 0 }` + `floodwater { y (the floor's far edge), alpha: 0.42, z: 600 }` + `wade {}` (guide/water.md). Boyd in the middle:
  `gunfire { actor, targets: [[x, ceiling y]] }`; the dead wading to him: crowd `move { to: Boyd }` with `jerk` at the shots.
- **`big_switch`** `{ id, x, y (the lever's PIVOT), floor? (the walkway under it: its size), s?, face? (1: lever on the right), state?: 0 | 1 |
  [[t, v]] (1 = thrown: lever DOWN; snaps with an overshoot), color? ("#8d969c"), handle?, lamp? (red → green), conduit?: [[x, y]…], flash?
  (blue-white light out of the seams at a throw), post? (a rail post down to `floor`), layer?: "actors" }` — the big grey switch bolted to the
  mezzanine rail. **Step `switch: "<big_switch | breaker id>" | { obj, to?: "on" | "off", dur? (0.55) }`** — both hands on the handle (IK),
  the throw, the state key at t + 0.6 × dur (the generator's own `switch` is unchanged). Stand the actor ≈ 0.5 m from the lever side.
- **`arc_run`** `{ lines: [[[x, y]…] | { pts, delay? }…] (the sprinkler pipe through its heads, the steel shelf rails), at, speed? (1700 px/s),
  dur? (1.2), color?, glow?, width? (3), drops?: { y | ys: [y per line], every? (240), rate? (8) } (bolts from the line into the water),
  sparks?, flash? (0.35 blue wash), seed?, front? }` — blue light cracking along every line, forking, jumping down to the water.
- The kill: `water_surge { id, from: Boyd, area: the floor, at: just after arc_run.at }` + crowd `kill: { shock: "<surge id>" }` (every dead
  one in the water folds as the light front reaches it — SP01 pass E). Boyd dies inside the flash: `hide` at the surge (no body).
- Lights out: `stage.dark { k: 0.94, keys: [[t, 0], [t + 0.2, 1]], beams: false }`; Sol's torch on still water: `light_beam { follow: "sol",
  from: "hand", aim }` (or `x, y, dir, aim`); the battery screen goes black (`screen { app: "battery" }` state `black`).
- **`float_debris` kind `"vest"`** — `{ kind: "vest", x, y (the water line), color? ("#1f6fc4") }`: a store vest floating flat (`at` = after the
  flash). Demo `F_pump`, `F_kill`, `F_switch`.

### The battery screen + your meter (Day 14 – 30)
- **`screen { app: "battery", quad | quad4, battery: [[t, "detected" | "lost" | "pct" | "black"]…], pct?: n | [[t, v]], title? }`** — GRID
  DETECTED (green, a charging bar, a plug icon), GRID LOST (red, a blinking warning triangle), the percentage (amber under 30, the battery
  bar), black (dead, no glow). The words are from the script (layout M); nothing else is printed.
- **`panel_meter`** `{ x, y (the dial's centre), floor? (its size; y + 160), s?, color? ("#f2c424"), clips?: [[x, y], [x, y]] (red / black
  leads to the panel), needle?: 0..1 | [[t, v]] | { code: "SOL", unit?, at?, until?, loop?, lo? (0.06), hi? (0.9) } }` — a yellow analog
  test meter clipped to the panel; with a `code` the needle swings ON / OFF in the CODE37 pattern with a meter's overshoot. Demo `M_panel`, `M_meter`.

### Small store bits
- **`tyre_cage`** `{ id, x, y, yaw?, w? (1.3), d? (0.8), h? (1.7), tyres? (6), color?, moves?: [{ at, dur?, to, yaw?, drag? }], shake? }` — the
  steel wheeled tyre cage (mesh, castors, tyres stacked); gripPt = the face to push / pull: `grip: { obj, hand: "both" }` + walk / walk_back.
- **`floor_chain`** `{ from (the roller door's bottom rail), to (the floor ring), sag? (22 px), taut?: [[t, 0..1]], jerk?: [t…] (the door heaves:
  snaps taut, rattles), padlock?: true, color?, s? }` — the tow chain run through the rail, padlocked to a floor ring (Sol, Day 0).
- **`pallet_jack`** `{ id, x, y, yaw? (0: forks to screen right), color? ("#d8a21c"), handle? (deg), lift? (m), crack?: t (the forks buckle, a
  snap, the handle springs back) }` — two wedged under the shutter's edge (Day 26), one cracking (Day 29).
- **`tv_stack`** `{ x, y, yaw?, cols? (3), rows? (4), w? (1.25), h? (0.8), d? (0.18), color?, fall?: { at } }` — boxed TVs stood on edge (a dark
  screen panel on each box, no text), behind the shutter; `fall` = they topple toward the camera.
- **`singing_toy`** `{ x, y, s?, kind?: "bear" | "robot", sing?: [[t0, t1]], color? }` — the tummy light pulses, notes float up (Day 7).
- **`propane_heater`** `{ x, y, s?, lit?: true | [[t0, t1]], glow? }` — the radiant head glowing orange, a warm pool; a light for stage.dark.
- Reused, no new code: the dock's inspection flap = a measured `hinge` door (its own small quad in `plates_meta.doors`); the front glass
  exploding inward = `glass_burst`; the shelving wall rocking / tilting / crashing = `plate_tip` (painted) or `pushable` `shop_shelf` rows
  (guide/crowd-push.md); the shutter tearing out of its rails = `plate_tip` on the painted shutter (+ `dust_billow`); the silver emergency
  blankets = `foil_blanket`; hands pounding over the bale wall = `gap_arms`.

## H2-SP01 v13 (engine pass v13, 2026-11-20) — the POV, the shutters, the floor charge, the grey footage, the valve sound system
Code: `channel/h2/stage.js` block "H2-SP01 engine pass v13" (after pass E) + `channel/h2/rig.js` block of the same name (the shield, the
warm shell, three poses — robots.md "H2-SP01 v13", cast-items.md "H2-SP01 machine items"). OPT-IN: new object names (`pov_arms`,
`shutter_drop`, `floor_charge`, `valve_amp`, `speaker_cabinet`) and new fields on old objects (cctv `archive` / `grey` / `line`,
charge_cable `audio`, the arm_laser v13 fields in robots.md); without them every object draws as before. Demo ON THE REAL SP01 PLATES:
`episodes/H2-SP01_machine_zombie/h2/_demo/sp01_v13_gen.mjs` → `sp01_v13_demo.json` (21 shots), sheets `_demo/sp01_v13_sheet1…8.jpg`.

### `pov_arms` — Nine's own forearms in first-person view (Day 1 20:13 / 20:14 / 20:16)
Screen space (a full-frame layer fixed over the camera: the plate may drift / zoom under it); a pure function of t, so 1–2 s cuts hold up.
```json
{ "type": "pov_arms", "bgBlur": 7, "bgDim": 0.25, "glass": true, "strain": 4,
  "dead": { "x": 930, "y": 380, "r": 330, "strain": 3, "tilt": -6, "snap": [1.45] },
  "right": { "wrist": "neck", "hand": "grip", "tremble": 2 } }
```
- **Arms** `right` / `left`: `wrist` = `[x, y]` | point keys `[[t, [x, y]], …]` | `"neck"` / `"collar"` (the hand rides on the dead man's throat /
  collar; named keys `[[0, "neck"], [0.45, "collar"]]` blend 0.25 s = **the grip slipping**), `from` (the forearm's root below the frame
  edge; default 300–420 px out to its side), `hand`: `"relax" | "open" | "claw" | "fist" | "grip" | "point" | [[t, shape], …]` (blended
  0.12 s; default `grip` on the right when there is a `dead`), `tremble` (px | `[[t0, t1, px]]`: "your right hand trembles"), `rot`. The
  forearm is his black skin with the light rim of his cast figure (`halo`), the charcoal jacket sleeve up to `cuff` (0.46; `sleeve: false`
  = bare); the hand is seen from its back (palm + four finger strokes + thumb, the light rim — it reads on the black neck).
- **Left forearm** (default `torn: true`): the torn skin with the white shell plate (pale-blue seam) and the round **laser emitter** near
  the wrist — `emitter`: `"blue" | "red" | "black"` (default black: burnt out) | `"off"` | keys; `sparks`: `[t, …]` bursts | `[[t0, t1]]`
  pouring (big blue-white streaks thrown up off the skin and falling, a blue bloom on the lens, a smoke wisp after); `fizz: [t]` = a failed
  shot (the lens flickers weak and dies: "Nothing."); `fire: [[t0, t1]]` + `beam: [x, y]` = a working beam (Day 0 only).
- **Right forearm** `blade: { out: keys, heat?: keys, len? (760 px) }` — the laser blade sliding out past the hand (a glowing slot along
  the forearm, the prop's heat colours) and back in: `out: [[0, 0], [3.0, 0], [3.3, 1], [4.2, 1], [4.5, 0]]`.
- **`dead`** (the face that fills the frame): `x, y` | `xy` keys (head centre), `r` (px, 330) | keys ("Closer." = r 340 → 400), `snap: [t…]`
  (each bite: the jaw drops 0.16 s and slams shut, teeth showing), `tilt` (deg | keys), `strain` (px jitter), `collar` (a grubby off-white
  torn shirt collar round the neck: default `"#d6d1bf"` | colour | false), `arms` (default true: its stick arms reaching past him to the
  frame sides), `fill` (default a W01 head colour). Blank white eyes, the small dark-red W01 mouth, the stick neck and body: the W01 dead,
  close. Keep the collar on screen when the grip slips there: r ≤ 430 with the head centre at y ≤ 340. Do NOT pose a dead actor at a huge
  `s` for this (its line weights scale with it): use `dead`.
- **Frame**: `glass` (true | n: broken-glass shards at the frame edges, out of focus), `shake: [[t, dur, amp]]` (POV jolts), `strain` (px:
  the struggle jitter on both arms), `bgBlur` (px) / `bgDim` (0..1): the plate goes soft and dark behind the close face (depth); `at` / `until`.
- **Roll (v13b, 2026-11-20)**: under `cam.roll` (or `cam.sway`) the `dead` face tilts WITH the plate (about the frame centre, as the camera
  does) and a `"neck"` / `"collar"` wrist follows it; the forearm roots stay under the frame (they are the viewer's). `roll: false` = the old
  screen-fixed layer; `roll: deg` = its own fixed tilt. Point wrists (`[x, y]`), the glass and the sparks stay screen-fixed. The dead face's
  colour is random per shot: write the same `dead.fill` on every cut of one dead man (SP01 opening: `"#a9b8a3"`).
- **Cut-to-cut variety (SP01 v13b, the 0:00–0:17 opening)**: one dead man over 4 cuts = alternate the two POV plates (`ng_carpark_pov_up_dusk`
  straight up · `ng_carpark_pov_up2_dusk` head turned: a car flank + wheel right, the tower slanted, the lamp left), alternate the dutch
  (`cam.roll` − / +, the painted tilt of up2 adds to a negative roll), and change what fills the frame: the face mid-size with the place
  readable (r ≈ 250–290, `bgBlur` 4) → lower face + throat + his hand (head high, r ≈ 430, `w` 210) → the mouth at frame centre (r 1000 →
  1250, `y = 540 − r/2`, the right hand an explicit point at the chin) → the whole head + the collar slip (r 340 → 390).
- Recipes. **20:13 opening (fast cuts, 1–2 s each, between the [MEMORY] glitch shots)**: plate `ng_carpark_dusk` (or a POV plate painted for
  it), cam on the sky / tower (`cam: { from: [960, 330, 1.25] }`), `bgBlur` 7–8. "A dead face, a hand's width from yours" = `dead` + `right {
  wrist: "neck" }`; "Its teeth snap. Closer." = r keys + `snap` + `shake`; "Your grip slips on its collar." = `wrist: [[0, "neck"], [0.45,
  "collar"]]`, `hand: [[0, "grip"], [0.42, "claw"], [0.78, "grip"]]`. **20:14** the left arm comes up: `left { wrist: keys, hand: "open",
  fizz: [t1], sparks: [t2, [t2 + 0.2, t3]] }` ("Nothing." / "blue sparks spit out"). **20:16 damage check**: no `dead`, the plate sharp over
  the car park, `left { sparks: [[t0, t1]] }` bottom-left, `right { blade: { out: … } }` bottom-right ("slides out clean and bright, and slides
  back in"); the white HUD itself is the build overlay `stage.hud` (docs/special-episodes.md "Machine HUD").

### `shutter_drop` — the lobby's steel shutters dropping all at once ("as if on cue")
`{ type: "shutter_drop", doors: ["<door>", …] | "all", at, dur? (0.34), stagger? (0), from? (1), to? (0), bounce? (true), dust? (true),
sparks? (false), shake? (px), layer?, z? }` — each door is a plate-measured roll door (`plates_meta[plate].doors`, kind "roll", or the shot's
`stage.doors`): the painted door itself drops with gravity (`rolldoor` underneath), bounces once, dust puffs along its floor line.
`"all"` = every measured roll door of the plate, so it works with whatever roll doors the `ng_lobby_night` plate agent measures. A door
painted UP takes its slats from a twin painted DOWN (`src.plate`, core "Doors that move"): put `plate_fade { plate: <twin>, at: <slam>,
dur: 0.05, region: <the door quad> }` in the same shot — that ships the twin to preview / build and locks the door shut.
`OBJ.shutter_drop.times(o)` → `{ slam }`. SFX shutters-slam (several, together), the alarm.

### `floor_charge` — the floor under his feet blows apart in a white flash
`{ type: "floor_charge", x, y (the floor under his feet), at, size? (1: radius ≈ 46 units there), flash? (true: a white dome + rays + a
full-frame white flash 0.3 s, no fireball), tiles? (16 white floor slabs thrown up and back down), hole? (true: a jagged crater stays, its
rim hot → dark), smoke? (true), tell? (s: a white line flickers along the floor seam before — the trap arming), tile?, seed? }` — the crater on
the floor (under the actors), the burst / slabs / smoke over them. Throw him with his own steps: `{ t: at, jolt: { lean: -16, dur: 0.2 } }`,
`{ t: at + 0.02, go: { to, dur: 0.5, arc: 200 }, pose: "fall_back" }`, `{ t: at + 0.6, pose: "lie_back", blend: 0.15 }`; `fx.shake` ≈ 0.5 s
(a world event). `OBJ.floor_charge.times(o)` → `{ blast }`. SFX floor-charge-blast (a sharp white crack, no fire roar), debris, body drop.

### The grey security footage on ONE camera — `cctv` `grey` / `line` / `archive`
`{ type: "cctv", cam: 3, label: "LOBBY", date: "DAY 0", clock: "20:31:07", grey: true, line: true, archive: { playback: true } }` → the whole
picture grey (`grey`: no colour, a cold grey cast), scanlines / grain / REC as before, and ONE corner line **"CAM 03 · LOBBY · DAY 0
20:31:07"** ticking (`line`; `corner`: "bl" (default) | "tl" | "tr" | "br"). `archive: { rate?: n | [[t, n], …], playback? (true: an amber
▶ PLAYBACK / ▶▶ 6 H/S tag), bar? (true: the amber timeline + playhead), from?, to? }` — the footage clock races with `rate` and the `date`
rolls over midnight (DAY 0 → DAY 1). "The timestamp runs on: twenty-four hours" = `archive: { rate: [[0, 1], [1.0, 21600]], from: 0, to:
90000 }` on the car-park shot. Without `grey` / `line` / `archive` a cctv draws as before.
- **Day 30 recipe (the four cameras)**: each camera line = its own full stage shot with the `cctv` (grey, line, archive) — CAM 03 the lobby
  (`ng_lobby_night` + `shutter_drop`), CAM 07 the white corridor (`ng_corridor_alarm_dusk` / `ng_corridor_side_alarm_dusk`: bays, the mirror
  shields + the reflected laser, robots.md "H2-SP01 v13"), CAM 12 the freezer hall (`freezer_hall_night`: `screen` app altron "WELCOME.
  YOU ARE ON TIME." + `floor_charge`), CAM 14 the car park (`ng_carpark_day0_night`, Nine lying, the racing clock); cut back to Sara and Nine
  at the terminal between cameras (pass D `cams` + `archive` on the terminal screen; `feeds: [{ shot }]` reuses these shots small).

### The valve sound system (Day 21–25) — `valve_amp`, `speaker_cabinet`, the cables, the lead in his port
- **`valve_amp`** `{ type: "valve_amp", id, x, y (the floor under its front), s?, face?, lit? (0 | false), switch?: t, howl?: [[t0, t1]]
  (default switch → end), crushed?: true | t, smoke?, layer: "actors" }` — the old valve amplifier: a wooden case (≈ 52 × 22 units:
  knee-high), four glass valves with glowing filaments + two black transformers on top, a graphite front plate (VU meter, knobs, pilot lamp,
  the input jack) and **the big switch**: `switch: t` flips the lever up (a spark, the valves flare, the needle slams over), then the valves
  pulse with the howl. `crushed: t` = smashed flat from t (broken valve stumps, glass on the floor, the meter cracked, the lever bent, a smoke
  wisp). Points (rope / cable ends `{ obj: "<id>", pt }`): `"input"` (front jack), `"out"` (speaker terminals, its side), `"power"` (mains
  lead, back), `"switch"`, `"top"`.
- **`speaker_cabinet`** `{ type: "speaker_cabinet", id, x, y, s?, face? (1: its side shows on the right; -1 left), size? (1: ≈ 46 × 96 units
  — a wardrobe, as tall as a man), howl?: t | [[t0, t1]], power? (1), rings? (true), ringColor?, grille? (false: the bare cones), tilt?,
  layer: "actors" }` — a wooden cabinet with a big paper cone, a horn and a port; `howl` = the siren: the cone pumps (its pitch sweeping),
  sound rings roll out of it, the cabinet shudders, dust shakes off the front. Points `"in"` (terminals low on its side), `"cone"`, `"top"`.
- **The cables**: `rope { from: { obj: "amp", pt: "out" }, to: { obj: "c1", pt: "in" }, w: 4–5, color: "#121314", sag, front: false }`
  amp → cabinet → cabinet (black on a dark floor reads thin: w ≥ 4 at a normal framing).
- **The lead in his port**: `charge_cable { actor: "n", audio: true, to: { obj: "amp", pt: "input" }, flow: [[switch, end]] }` — one thin
  black lead (not the copper pair) from the port under his ribs to a chrome jack plug in the amp's input, drawn over the amp; `flow` = white
  pulses running OUT of him (his voice). `jack: false` hides the plug.
- Recipes. **Day 21** wiring: `eastwing_in_night`, cabinets along the floors (`column_*` / `between_cols_*` spots), cables cabinet to cabinet
  back to the corridor. **Day 22 fight**: the cabinets + cables in the shot, two dead tangled in a cable loop (a `rope` with keys). **Day 25**
  "You throw the amplifier's switch": `eastwing_corridor_night`, the amp at his feet in the doorway (`switch` on the line; Nine
  `reach_forward` → `push`), the lead in his port; "It howls out of the east wing" = the cabinets `howl` from the same t (+ 0.05 s each),
  and from outside `aldrics_yard_night` + `ringwaves { scale: 1.6, color: "#f2f6ff", notes }` on the wing's window holes; **the dead
  turning** = crowd `look: [{ at, to: <the wing> }]` + `phases` running at the wing (the turn reads in its first 0.5 s: ≤ 25 near the camera,
  the far mass = `dead_sea`). **The amp crushed**: `valve_amp { crushed: t }` under the corridor roof's `roof_fold` / `dust_billow`. SFX
  amp-switch-clunk, valve-hum, siren-voice-howl (his voice line through a siren fx), siren-voice-howl-far.

**Limits (v13 set pieces):** `pov_arms` draws the forearms flat (no perspective foreshortening; put `from` below the frame edge) and the
dead face front view only (turn it with `tilt`); `floor_charge` does not move actors (write the throw); `shutter_drop` needs measured roll
doors (no guessed boxes); the amp / cabinet are code-drawn front + one side (no back view); the cables are plain ropes (no plugs at the
cabinets).

## Fire (motion 17) — fire pass after H2-E038 (2026-11-19)

On with `h2/cast.json → motion: 17` (h2-init writes 17 since 2026-11-19) OR a shot's `stage.motion: 17` (decided at mount, `S.m17`).
Below 17 every fire draws exactly as before (rendered episodes / patches unchanged). No new fields: the same objects draw better.
Demo: `episodes/H2-E038_farmer_zombie/h2/_demo/fire17_demo.json` (11 E038 shots at motion 17; preview tag `fire17`); regress set `m17_check`.

- **Flame unit F17** (`fire`, `fuel_sheet` / `path_fire`, `carry_fire`, `bonfire`, flame_jet licks, burning bodies): 3–5 SLENDER licking
  tongues (half width ≈ 0.27 × height) with sharp tips that sway more than their roots, the tallest off-centre, a small flick that breaks
  off the top and rises. Outlines are drawn UNDER all the fills, so overlapping units read as ONE mass with one outer outline.
- **`fire`**: units are sized from its height (≈ 0.5 h apart, half width 0.16–0.34 h) and kept inside `w` — a wide fire gets MORE units,
  never fat ones; a tall narrow `n` no longer makes needles.
- **Fire ROW** (2026-11-20, E038 15:21 "far fire line jagged"): `fire` objects side by side on one line (y within 0.2 h, heights within
  40 %, gap ≤ 0.15 w) draw as ONE front — no edge dip and units reaching the edge on a touching side, heights evened (0.8–1.0). A lone
  fire is unchanged. Write a fire line as several `fire` objects ≈ 0.9 w apart, or one wide `fire`.
- **`fuel_sheet` / `path_fire`**: no 1.3 overshoot (1.12), slimmer units (0.27 h), and without `ignite.hmax` a near-lens cap of ≈ 330 px
  (the E038 sh_s5_017 "big flat blobs").
- **`bonfire` over a PAINTED fire**: when a plate occluder (`fg`) covers the bonfire's base with a z past its `y` (the painted pile), the
  code flames sort just in front of it, 0.72 × as tall, screen-blended at 0.7 — they make the painting move. (Before: the occluder hid
  their lower half, only dark tips showed = red spikes, E038 0:37–0:45.) `z` set by hand still wins.
- **Burning bodies** (actor `burn`, burn strikes, crowd kill `burn`): one flame MANTLE of 15 units on the bones (torso, head, thighs,
  knees, shins, elbows, hands) rising world-up with round bottoms (scallops, no steps) and ONE gradient over the whole mantle; catches
  from the chest out (0.1 s per ring), dies from the hands / feet in; a dark smoke column, an orange pool of light on the ground.
- **Char**: the WHOLE figure is tinted toward charcoal (clothes, hair, headwear, head; ink lines stay ink; the held prop keeps its
  colour); glowing specks pulse on the body after the fall and die out over ≈ 12 s; grey wisps while it smoulders. Burnt bodies in a
  LATER shot: keep writing `burn: { at: <negative>, fall: <negative> }` (as E038 did) — at motion 17 they are fully charred.
- **flame_jet**: tongues lick up off the stream's top edge (fade as the jet detaches), a bloom of F17 flame rolls up at its end instead
  of the four outlined balls, puffs without outlines, root a little thicker.

## Motion 18 B: crowd reactions, sink/swallow, crowd clumping (action-detail pass, 2026-11-19)

Gated on motion 18 (`cast.json → motion: 18` or `stage.motion: 18`): the same fields draw exactly as before below it. Code: stage.js
block "motion 18 pass B". Crowd reactions (`react`, automatic per kill cause), clumps and gait variety: fights-combat.md "Motion 18 B".
Demo: `episodes/H2-E038_farmer_zombie/h2/_demo/m18B_demo.json` (E038's grain-store shots sh_s8_015_1 … sh_s8_030 and stampede shots
sh_s5_019 … 022 at motion 18 + tests `m18B_T_sink_med`, `m18B_T_react_mix`, `m18B_T_400`); regress set `m18_B`.

### The sink / swallow (crowd kill `sink` + `grain_funnel`, nothing new to write)
The E038 kill events stay (who, when, the slide's start: `at`, `gap`, `speed`, `dur`, `frac`, `reach` as in "Grain"); at motion 18:
- **Before the pull** (automatic reaction, fights-combat.md): when its funnel opens the member startles, freezes, scrambles up the
  slope, crawls or reaches at the next one.
- **Dragged** to the funnel's rim, accelerating, feet first: 60 % clawing UP the slope (facing away, legs scrabbling, arms clawing),
  40 % falling back into it (arms flung up); a kick of grain at its feet; already shin-deep.
- **Spirals in** to its own spot round the cone (not all into the hole: 0.3–0.6 of the funnel radius, ±0.2–0.6 rad of swirl) and goes
  under in STAGES — knees, waist, chest, chin, head, the last raised hand — a quick drop, then a struggle that bobs back up on each;
  arms flailing up, one clawing down at the surface every ~0.7 s, grabbing the next one when one is within reach (it turns to it).
- A grain **collar** heaped round the body at the cut (a small ring round the wrist when only the hand is left); a **spray** of grain
  streaks and two **rings** where the head goes under, smaller ones where the hand does. Cartoon, no struggle past the arms, no gore.
- The crowd's own `sink` (the dead standing knee-deep in the grain) carries on from the same depth.
- Members the wave does not take (`frac` < 1, outside `reach`) slide toward the funnel, dig in and scrabble, crawl away: they survive.
- **`grain_funnel` at motion 18** also draws a **dimple** growing round the cone (1.25 → 2.6 × `r` over `grow` + 2.8 s), **grain streaks**
  spiralling in from ≈ 3 × `r` (dark + light, `streaks?` 30, `spin?` 1: −1 turns the other way) and **slump rings** contracting into it —
  all fade with `shut`. Reads in a wide (the streaks scale with `r`).
- Wide-shot tips: keep the funnels' `r` ≥ 80 px at zoom 1; open them staggered (0.2 s apart); `gap` 0.09–0.2 so the pull rolls round
  each cone; a medium on one funnel (as `m18B_T_sink_med`) is the contact beat where the stages read one by one.

### `grain_flow` — the surface of a pile running (new object, opt-in by name)
`{ type: "grain_flow", poly: [[x, y], …] (the grain surface) | area: [x0, y0, x1, y1], to: [[x, y], …] (where it drains: the funnels, the
gates under the pile; each streak runs to its nearest) | dir?: [dx, dy] (instead of `to`), at? (0), until?, fade? (0.6 s), n? (60), speed?
(px/s, 110), len? (px, 34), w? (px, 2.2), color? ("#d9b75e"), seed? }` — streaks of grain sliding downhill to the drains, light and dark,
appearing and fading on a staggered clock. Behind the figures; streaks outside `poly` are hidden (give the poly of the heap that is
left AFTER a `plate_fade` / `hill_sink`, so they stay on grain). Mass Kill 2 "the mountain sinks" (sh_s8_027) = `grain_flow { poly:
<the sunk heap>, to: [the floor gates], at: <the drain> }` + the crowds' `react { cause: "drain", carry }` + the existing `plate_fade`.

## Harvest (H2-E038 v08, 2026-11-20) — mass kill 2: the combine through four hundred dead

Code: stage.js block "H2-E038 engine pass v08" + one opt-in line in crowdKills (`W.harvest` → `OBJ.__hvKills`). The machine itself:
vehicles.md "Combine harvester, cattle trailer (H2-E038 v08)". Demo `episodes/H2-E038_farmer_zombie/h2/_demo/v08_engine_demo.json`
(V_harvest_side, V_coop_field, V_harvest_front, V_harvest_rear, V_turn, V_choke_die, V_slap_close, V_pov, V_cab).

- **Crowd kill `harvest`** `kill: { harvest: "<combine id>" | "<reel_pov id>", at? (0), frac? (1), band? (m, 4.5: half the header's width),
  body? (m, 1.9: half the wheel track — these are also run over), falls?: { swept, knocked, crumple, over, back, spun } (weights, default
  .3 / .2 / .15 / .12 / .13 / .1), wade?: depth (0.45: the living stand waist-deep in the uncut wheat; off where the `swath` is cut and once
  they fall), reach? (POV, px: 12) }` — each member is struck the moment the LOWERED header of a RUNNING combine reaches it (contact from the
  machine's real path, side / front / rear view; a raised header passes them):
  - **swept** — a reel bat across the head: onto its knees and over, or folded straight toward the machine (forward if it faced it,
    backward if it fled);
  - **knocked** — the cutter bar takes the shins: folds over the header; **crumple** — straight down into the header;
  - **over** — tossed up over the reel onto the table; **back** — thrown ahead, flat, then the header runs over it;
  - **spun** — caught by the header's end (outer third of the band only): spun out, lies beside the swath.
  A dry puff on the body, a dust burst at the header, eyes shut. Side view: it goes under the header — hidden while the machine passes
  over it — and shows again in the stubble with a dust puff once the tail (inside the wheel track: flattened, and the wheels bump over it)
  or the header's back (outside the track) has passed. Front / rear views: the machine covers it by depth; a rear view shows it lying in
  the stubble once the machine has driven on. Kill-list falls for the gates: knees / fwd / back / fold / crumple / thrown / spin. Cartoon: no gore,
  nothing shown inside the header. Members the header never reaches live (they keep walking — keep the dead out of the machine's path
  where its header is up, or they walk "through" it).
  - On a `reel_pov` (the cab POV plate): members that walk into the reel's top edge while it turns are swept forward and dragged down
    under the painted header (its fg hides them).
  - Planning: put the dead INSIDE the band (side view: the centre line is 1.75 m farther than the combine's `y`; on wheat_harvest_day row 2
    the band is y ≈ 640–760), facing / walking at the machine. The kill rate is physical (≈ 2 m/s × the band): spread them along the row.
- **`swath`** `{ type: "swath", vehicle: "<combine id>", reveal_plate?: "<stubble twin>", region?: [[x, y]…] (only there: the row band —
  wheat_harvest_day regions.rowN as a polygon), band? (m, 4.5), lift? (m, 0), wheat? (m, 1.0), lead?: false, cut?: [[[x, y]…]…],
  occluders?: false, feather? (px, 5), stubble?: "code" (TEST fill only) }` — the stubble twin (the same view harvested; owner rule: a
  changed state = the painted twin) revealed along the header's track while it cuts, behind the figures. The plate's cut-outs (the standing
  wheat fg) are removed over the cut strip up to the crop's height (`wheat`), so the machine and the dead lying in the stubble are not
  hidden by wheat that is gone. `lift` ≈ 1 keeps the near part of the strip behind the uncut wheat nearer the camera (physically right,
  but on a low camera it hides most of the stubble — 0 shows the whole strip). A machine already cutting at the shot's first frame has its
  own footprint (tail → header) cut (`lead: false` = only from the header on). `cut` = strips already harvested in earlier shots.
  Plates: wheat_harvest_day ↔ wheat_harvest_cut_day (side-on rows: row 2 = the hero row, drive line y 711), coop_field_day ↔
  coop_field_cut_day (near rows); the head-on tramlines (wheat_tramlines_day) have no stubble twin yet (`stubble: "code"` only to test).
  A row cut in an EARLIER shot = start the next shot on the cut twin, or `cut` polygons.
- **`reel_pov`** `{ type: "reel_pov", id?, box: [x0, y0, x1, y1] (the painted reel's front on screen), rate? (rev/s, 0.75) | keys?: [[t, rev/s]],
  run?: [[t0, t1]], choke?: t (jams at once), die?: t (runs down), bats? (6), color? ("#b8402f"), blur? (0.6), tines?: false, clip?: [[x, y]…],
  dir? (1), front?: false }` — combine_pov_day paints its reel still: this draws a soft band of the reel's colour (the blur of a turning
  drum) over the painted bats plus code bats + tines turning on it (front bats moving DOWN = the sweep); when it stops (`choke`, `die`, out
  of `run`) the code fades and the painted reel is the stopped reel. In front of the plate's cut-outs. combine_pov_day: `box: [175, 645,
  1835, 852], clip: [[236, 600], [1712, 600], [1748, 960], [200, 960]]` (inside the cab pillars).
- **`glass_slap`** `{ type: "glass_slap", area: [x0, y0, x1, y1] (the pane; hands rise from its lower edge y1), slaps: [t | { t, u?, dur?
  (1.6), pair?: false }], size? (px: palm width, 34), smear?: false, front?: false }` — the combine's `slap` for PAINTED glass (combine_cab_day
  `glass_front` [990, 160, 1290, 726] with `size` ≈ 56; combine_pov_day the windscreen, hands from its bottom edge). In front of the cut-outs.
- Beat recipes (Day 47): roar + heads turn = combine `run` (black puff) + crowd `react`/`look` at the machine; "drops the header" = `header`
  keys 1 → 0 over ≈ 1.2 s; "row after row" = `moves` along the row + `turns` + the next row (wheat_harvest_day rows 2 / 3); "hands slap…" =
  `slap` (code cab) / `glass_slap` (cab plates); "the header chokes, the engine dies" = `choke`; "four hundred lie still in the stubble" =
  the cut twin + a crowd killed at t ≤ 0 with `rest: "mixed"` lying in the strip; "Cass covers you down the ladder" = `climb_cab { down }`.

## H2-E016 Meridian set pieces (engine pass B, 2026-11-20)

Block `// ---- H2-E016 engine pass B START (stage …)` in `stage.js` (before `window.H2Stage`) + POSE block `// ---- H2-E016 engine pass B START
(rig …)` in `rig.js`. Everything OPT-IN (new types / fields / steps; no hook line outside the blocks: the mount pre-pass is chained on
`H2_E025.mount`). Trains, the handcar, the horn: `guide/trains.md` "H2-E016 Line Four". Demo (not the video):
`episodes/H2-E016_lawyer_zombie/h2/_demo/e016_B_gen.mjs` → `e016_B_demo.json` (21 shots on the real E016 plates, hand-read demo grounds),
sheets `h2/preview/e016B/snaps/` (+ `e016B2` re-check).

### The work cradle — `cradle { moves, stall }` + step `board` (Day 0 / Day 13)
- `cradle` (H2-E026) takes **`moves: [[t, y], …]`** (the platform floor's stage y: it rises / sinks along the facade, smooth between keys,
  the two cables lengthen / shorten from the fixed `top`) and **`stall: t | { at, jolt? (px at s 1, 9) }`** (the motor dies: it stops
  where it is, dips and bounces once and swings ≈ 12 px, dying out — "the motor dies halfway"). With either field the size is fixed (`s`,
  or the plate scale at the first key) and `top` stays put: GIVE `top` (the two davit sheaves on the roof edge). Riders as before
  (`ride` + seat `p:0.3` / `left` / `mid` / `right`): their feet stay on the deck, they travel with it. The motor hum is a sound (`sfx`).
- "In a minute it passes the sill" = key the floor so the rail top (floor − 63 × s) crosses the sill y at that time.
- **Step `board: "<obj id>" | { obj, seat?, dur? (0.7), arc? (22 px), gait? ("jump"), pose?, end?, until? }`** — from where the actor
  stands it jumps / clambers onto an object's seat (any object with seats: `cradle`, `trolley` rear / front, `lift_car`, `metro_fx`, a
  `train` door / cab …) and rides it from t + dur (writes the `go` to the seat's spot at that time + `ride` / `seat` / `rideOn`). Out of a
  window: `{ t, pose: "climb_sill" }` (a knee up on the sill, hands on it) then `board` 0.4 s later. An actor with no pose steps takes the
  seat's own pose after landing; with pose steps, `end` (default the seat's pose name or "stand").
- **Step `haul_aboard: { target, obj, seat?, dur? (0.9) }`** on the one already aboard (Tess on the cradle, Otis in the cab door):
  `haul_collar_reach` → `haul_collar` (reach down, grab the collar, haul back) while the target does `climb_sill` + a `board` onto `seat`.
- Lifting Harriet over a sill = motion 20 `lift` (from the room) + `set_down { to: <a spot on the deck> }`, then her own `board` (dur 0.2,
  arc 0) to ride the deck; or `haul_aboard` when she can climb.
- Demo `B_cradle_rise` (facade_side_day: up from below to the middle window, you board, Tess hauls Harriet), `B_cradle_stall`.

### `whisper_arc` — the whispering wall (Day 11)
`{ type: "whisper_arc", from, to ([x, y] | { actor, at: "mouth" | "head" }), along?: [[x, y], …] (the curve the sound runs on — the
dome's wall in perspective; from / to are added at its ends), curve? (px bow of a plain from → to line, + = up; 0.22 × the distance),
at? (the sound leaves), dur? (2.4 s travel), gap? (px between dots, 15), r? (2.5 px), color? ("#e8f1ff"), alpha? (0.72), tail? (0.5 of the
line lit behind the head), fade? (1.1 s after arrival), knock?: true (two small ring marks travel the line 0.28 s apart instead of the
whisper's sound marks), size? (1) }` — a faint dotted line running round the wall with two small sound arcs at its head; no text. The
receiver's head turn = his own `face` / `look` step at at + dur. "You knock twice — two knocks come back" = a second arc with `knock`.
Demo `B_whisper` (gallery_across_night).

### `oak_doors` — the courtroom's oak double doors (Day 29–30)
`{ type: "oak_doors", id, x (the seam), y (the floor), w (both leaves px), h (px), color? ("#5e3a1f"), frame?: true, eye? (0.55 of h:
the camera height for the swing perspective), open?: [[t, 0..1]] (both leaves swing TOWARD the camera, 1 ≈ 85°; keys 1 → 0 = slammed
shut), bow?: [[t, 0..1]] (they bulge under the weight: the seam opens into a dark slit at mid height, panels curve), thump?: [t…] |
[[t, amp]] (a jump under fists, ≈ 0.25 s), crack?: [{ at, leaf?: 0 | 1, line?: [[u, v], …] (u 0 hinge … 1 seam, v 0 floor … 1 top), dur?
(0.5) }] (a white crack runs down a panel), burst?: t | { at } (both leaves fly open at the lens and slam the walls: splinters, dust),
lock?: t (a key turned: a click star at the keyhole), brace?: { from: [x, y] (the tube's foot), to?: [u, v] (on leaf 1, [0.92, 0.45]),
ring?: [t…] (its clamp bolt rings), color? } (the scaffold tube jammed against them), splinters?: true, z? }` — two raised-panel oak
leaves, brass ring pulls, the dark opening behind. MEASURE the painted doors and cover them exactly. Points: `seam`, `lock`, `leaf0`,
`leaf1`, `brace`. The dead pouring through after `burst` = crowd `pour_in { from: <the doorway floor> }` (or a crowd waiting behind the
leaves at a z just under the doors' y, then a `move` phase). Locking from outside: POSE **`slam_shut`** (both palms driving a leaf shut)
with `open` keyed 1 → 0 at that t, then POSE **`key_turn`** (near hand at lock height turning, the other flat on the leaf) + `lock` at
the turn; then `thump` ("the doors jump under their fists") + `thuds` / sfx. Demos `B_doors_burst`, `B_doors_lock`
(rotunda_balcony2_night — demo numbers, not measured).

### `ring_burst` — a blow that rings (gavel, bolt, bell)
`{ type: "ring_burst", x, y | pt: [x, y] | { actor, at } | { obj, pt }, rings: [t…], size? (34 px), color? ("#fff3cf"), n? (2 rings),
spokes? (8), dur? (0.5) }` — rings + short spokes bursting from the point (drawn in front). The gavel call (Day 27): `ring_burst` on the
bench at each blow (or pass A's `gavel_block { bang: { ring } }`) + crowd `look: [{ at: <first blow>, to: [bench x, y] }]` (they turn to
it). Demo `B_gavel_call`.

### Crowd phase `fill` — the dead fill a room (the gavel call)
`phases: [{ at, behavior: "fill", spots: [[x, y], …] (one per member: gallery benches, the jury box, the aisle, the bench steps), from?:
[[x, y], …] (the shared way in: the doors, the aisle), speed? (m/s), gait? ("run"), gap? (s), spread? }]` — written as a `paths` phase
(E038) with one line per member (`from` + its spot): member i takes spot i, single file through the doors, they stop at their spots
(paths is the crowd's last movement phase). Demo `B_gavel_call` (court_one_day, 20 dead).

### The Hall of Records burn (MK1 Day 30, the cold open)
- **`fire_door`** `{ type: "fire_door", x (the opening's centre), y (its floor), w, h (the opening px), at_glow? (at_drop − 3), at_drop,
  dur? (0.24: fast, heavy, no bounce), window?: true (a small wired-glass pane), color? ("#6c7378"), paint?: true, link?: [x, y],
  dust?: true, z? }` — the steel door hangs open over the opening in two guide channels on ONE small chain link under a hook; from
  `at_glow` the link goes dull red → orange → white (a growing halo, sparks dripping), at `at_drop` it snaps (two halves fly) and the door
  drops straight down and seals the opening (a white slam line along the floor, dust out both sides). `paint: false` = the door is
  PAINTED on the plate (records_aisle / records_back): only the link, glow, slam and dust are drawn — drop the painted door with a
  `plate_drop { pieces: [{ poly: <the door> }], at: at_drop, dur: 0.24, floor: y, bounce: 0, topple: false, patch: [0, −<door h>] }`.
  Pair `fx.shake` 0.4 s at at_drop + dur (a big world event), sfx steel boom. Cold open: cut on the white link, before at_drop. Points
  `link`, `top`, `bottom`. Demo `B_fire_door`.
- **`fire_chain`** `{ type: "fire_chain", points: [[x, y, w?, h?], …] (in the order they catch), at? (0), gap? (0.6 s), w? (70), h? (110),
  grow? (0.8), glow?, die? }` → one `fire` per point at at + i × gap (a motion-17 fire ROW where they touch): the shelves going up one
  after another as he backs away with the torch. Demo `B_records_burn`.
- **`ceiling_smoke`** `{ type: "ceiling_smoke", line: [[x, y, thick?], …] (the ceiling line; thick = band depth px, 60), from? (0 | 1:
  the end it rolls from), at?, speed? (140 px/s), color? ("#2e2c2e"), alpha? (0.72), puff? (34 px) }` — dark smoke rolling along under
  the ceiling, billowing at its front, thickening behind.
- **`heat_haze`** `{ type: "heat_haze", area: [x0, y0, x1, y1], n? (14), alpha? (0.12), color? }` — pale wavy strands rising over a fire.
- "The light draws them deeper" = crowd `look` at the fire + a `follow` phase on the actor (members in a `follow` phase skip kill waves:
  the burning dead are a SECOND crowd by the fires with `kill: { …, burn: true }`), or E038 `path_fire` + `kill { fire }`.
- **Step `tear_free: "<dead key>" | { by, dur? (0.7), d? (16) }`** — the dead one reaches for his near sleeve (it gets `reach_forward`),
  he leans back in POSE **`tear_pull`**, at 0.7 × dur he rips free (a jerk away, white rip marks + a scrap at the sleeve), the dead one
  staggers and comes on again. **Step `fumble: true | { dur? (0.6) }`** — the held prop twists and nearly drops (rot keys), both hands
  snatch it (POSE **`fumble_catch`**), back to the pose before. Demo `B_records_burn` (records_aisle_night).

### The depot gate — `chain_gate` + step `squeeze` (Day 49)
`{ type: "chain_gate", from: [x, y], to: [x, y] (its foot line), h? (2.1 m), posts? (3), cell? (9 units), bend?: [[t, 0..1]] (the mesh
bows toward the camera under the weight), u? (0.5), w? (0.5 of the length), m? (0.7 m), gap?: { u?, w? (0.75 m), h? (1.1 m), at?, dur?
(0.6) } (the mesh tears open at the foot, wire curled back), hands?: n (grey fingers hooked through the mesh, clutching), barbed?: true,
color?, s?, z? }` — posts, top rail, diamond mesh, barbed strand; sorted at its foot line. The press behind = a crowd `heave` phase
(E038) on the far side. **Step `squeeze: { to: [x, y], dur? (1.4), end? }`** — POSE **`squeeze`** (side-on, head tucked, the lead hand
low) and a slow slide through the gap to `to`; five one by one = staggered `t`. Demo `B_depot_gate` (depot_gate_dawn).

### Small set pieces
- **`sash`** `{ type: "sash", box: [x0, y0, x1, y1] (the window opening), up?: [[t, 0..1]] (the lower sash slides up in front of the upper:
  1 = the bottom half open), color? ("#ece6d6"), glass?, open? ("#14181d": what the open half shows), bars? (1), z? }` — over a painted
  window; the hand on it = `reach_up_high`. Demo `B_sash`.
- **`blanket_pair`** `{ type: "blanket_pair", actors: ["a", "b"] (side by side), color? ("#a94a3a"), stripe?: true, drop? (40 units below
  the shoulders), at?, until? }` — one blanket round both backs and shoulders, the heads free. Demo `B_chalk_blanket`.
- **`chalk_mark`** `{ type: "chalk_mark", x, y, size? (60 px), kind? ("cross" | "x" | "tick" | "circle" | "line"), at?, dur? (0.5; 0 = already
  there), color?, alpha?, rot? }` — a grainy chalk mark drawn stroke by stroke (the arcade's crossed doors: `dur: 0`). Demo `B_chalk_blanket`.
- **`bubbles`** `{ type: "bubbles", x, y (the surface), at?, dur? (2.6), n? (16), w? (40 px), size?, color? }` — bubbles breaking the surface,
  fewer and fewer. "Taken under the black water": the actor's step `sink { depth: 0.55, to: 1.15, dur: 0.35, edge: "water" }` + `plunge`
  + `bubbles` at the spot; nobody seen after. Wading chest deep with things held up = `sink { depth: 0.55, edge: "water" }` + `wade` + POSE
  `overhead` + the prop. Demo `B_wade_under`.
- **`bar_gate`** `{ type: "bar_gate", box: [x0, y0, x1, y1], bars? (12), rails? (2), open?: [[t, 0..1]] (slides `dir`ward into the wall),
  dir? (1), arms?: n (grey arms out between the bars toward the lens, elbows, clutching hands — pulled back as it opens), rattle?: [[t0,
  t1]], color?, z? }` — the station's steel gate / the gallery's iron gate. Demo `B_bar_gate`.
- **Two on one rope, a rope worked from above** (pass A's "not done"): `rope_drop` (E029 B1) takes **`top: { actor, dx? (18 units ahead
  of him), dy? (72 units above his feet) }`** — the rope runs from that figure's hands (Tess on the roof edge / at the tall window lowering
  or hauling you: give her `lean_pull` + cycle `hand_over_hand` / `haul_line` while the rope's `y` keys move; "she hauls, you kick free
  into the air" = `y` keys going up + your `rope_kick`) — and a **second rider**: an actor `ride: "<rope id>", seat: "rider2"` hangs
  beside the first in a harness (pose `harness_hang` or the rope's `pose2`; his own pose steps win). List the `rider` before the `rider2`
  among the actors. Demo `B_rope_two` (facade_side_night).

### Recipes (existing names) for the other E016 beats
- Water heater tap filling buckets = `tap { open }` on the heater + `pour` into a free `prop` bucket (core). Handbag emptied onto stones =
  prop `handbag { open: true }` + free props (`mints`, `tissues`, `phone`, `key_ring`) with `go { arc, spin }` to the ground. Glass case
  smash = pass A `glass_case { contents: "mace", smash }`. Chalk on a blackboard / wall text = `paper { chalk }` / `wall_paint`.
- The platform court (Day 39): a human crowd ring (`face: [x, y]` = the centre), you `hands_tied` + prop `wrist_rope`, the boss `untie` +
  a `wrist_rope { cut: true }` step; the dead on the tracks below in POSE **`reach_rung`** (both hands clawing up at a platform edge /
  a ladder's bottom rung) or `z_reach_up`. Demo `B_platform_court`.
- The Day 0 viaduct train with every door open, tiny figures dropping from its doors = train `kind: "metro"` + `doors: [{ car: "all", open }]`
  + small crowds `move` from each door spot down to the track y with `gait: "jump"` (far: s ≈ 0.05).


## Motion 30 (2026-11-22, H2-E018 fix pass): fire on still water, lightning strike

Shared level `motion: 30` (h2/cast.json or a shot's `stage.motion`) — see vehicles.md "Motion 30" for the level note; below 30 nothing
changes. Demos (not the video): `episodes/H2-E018_teacher_zombie/h2/_demo/e2_fire.json` (p10 sh_s10_045/046), `_demo/e3_lightning.json`
(p07 sh_s7_008) → sheets `h2/preview/e2/snaps/`, `h2/preview/e3/snaps/`.

### Fire on still water (motion 30) — `fuel_sheet`
- **Soft sheet:** the outline is a soft mask (the outline ∩ the spread, ragged by noise and blurred) — no hard polygon edge. `soft?` (px, 10),
  `ragged?` (px, 26).
- **Rainbow sheen:** thin-film oily swirls (magenta / gold / green / cyan / violet bands) drifting slowly over the dark film; `sheen: "strong"`
  0.25, default 0.17, `sheen: false` = none (the old pink gradient wash is gone at 30).
- **A continuous sheet of fire** (with `ignite`): rows of joined flame fringes over the whole lit area (outline / outer / mid / core per
  row, sorted with the figures in the depth bands), each tongue lit when the fire reaches it, surging tallest AT the front (a running wall of
  fire) and settling to a low burning carpet (`low`, `burn`) behind; the front is RAGGED (`ignite.ragged`, s of noise on the catch time,
  0.16); a soft orange bed glows on the sheet behind the front. The old flame units still burn over it (taller licks); the clean white
  `front` ring is dropped. `ignite.rows?` (42: max rows), `ignite.sheet: false` = units only. Heights follow `h` / `hmax` as before.
  Smoke stays `ignite.smoke` (turn it on for a big burn).
- **Varied flame (follow-up 2026-11-22):** each tongue has its own height (≈ 1 in 8 a tall lick that throws flicks — tips that break off
  and rise, shrinking), width (low tongues stay slender, never flat mounds), flicker rate, some neighbours merged into one wide lick;
  tips are translucent (gradient to ~25 % at the top, a faint outline there). Behind the front each tongue settles to a PATCH level
  (clustered noise: burning patches, low edges, bare glowing water between, slowly breathing) — dense at the front, low and patchy over
  the burnt water. Over the rows only every third old flame unit burns (the taller licks), none in a burnt-out patch. A close shot with
  a tiny `h` / `low` (e.g. 0.16 / 0.3) reads as scattered low flames on glowing water — raise them for a fuller burn.
- **No rings on burning water:** `wade` foam / ripple rings fade out (0.35 s) where a visible motion-30 fuel_sheet is burning at (or just
  below) the ring.
- **The dead sink:** a crowd in the water (`sink: { depth, edge: "water" }`) — each member killed (any kill wave, e.g. `kill: { fire:
  "<fuel_sheet id>" }`) goes UNDER as it falls: its sink depth runs to `sink.under` (1.3) over ~1.3 s from the kill. Staging still decides
  who is killed (a crowd without a kill wave keeps standing in the fire).

### Lightning strike (motion 30) — `lightning`
Same keys (`from`, `to`, `at`, `dur` 0.4, `branches` 4, `flash`, `seed`). A real strike: a jagged midpoint-displaced bolt with forks (2
levels) continued up past `from` into the sky (`sky: false` = start at `from`), a glow halo; the frame WHITES OUT for 3 frames (0.9 → 0.72
→ 0.42), the bolt holds, a dark gap, one re-strike (main channel + a little flash), fade by `dur`; a tiny 2-frame burst at `to` (no
lingering disc); sparks thrown out under gravity (`sparks`, 26); a white-hot split running down from `to` that cools to orange in ~0.8 s
(`split: false | { len (90 px), dir (deg from straight down) }`). The white-out / flicker run on VIDEO time — a `stage.slowmo` window
over the strike does not stretch it; sparks and the split slow down with the shot. Pair it with a `plate_fade` to the struck plate
(split tree) right after the white-out, `smoke`, thunder `sfx`. `w` scales the bolt width.

## Occluder jolts (H2-E018 v13, 2026-11-23) — `stage.fg_fx`

A plate cut-out (an `fg` occluder: a painted steel cabinet, a bench stack, a door leaf) shakes or tilts a few px about its base when the
story hits it from behind — bodies pounding a cabinet, a stack shoved. Any motion level, opt-in. Engine: `99i_e018_fightfix.js` (a frame
hook; outside the keys' windows the piece has no transform: frame-identical).

- **`stage.fg_fx: { "<fg id>": { jolt: [[t, px, dur? (0.35)], …], rock: [[t, deg, dur? (0.7)], …], pivot?: [x, y] } }`** — for the
  plate's own pieces (plates_meta / `h2/fg/<plate>.json` ids); a shot's own `stage.fg` piece may carry `jolt` / `rock` / `pivot` itself.
- `jolt`: a sharp shove that rings out (≈ 7 Hz, damped; + a little lift and a tilt of 0.12° per px). `rock`: one tilt about the base
  that settles (`deg`, − = the other way). The pivot defaults to the bottom middle of the polygon. Keep it to a few px / 1–3°: what the
  move uncovers is the same plate, so a small move reads right — a big one shows the doubled edge.
- Pair it with the sound (`hit-metal` / `cabinet-thud`) and the dead's struggle behind it. Demo `v13f_fgjolt` (prep_cabinet_night's
  `cabinet`) in `episodes/H2-E018_teacher_zombie/h2/_demo/v13f_fight.json`.

## Shape keys on one axis (debt pass 3, 2026-11-23)
`shape` keys take `scaleX` / `scaleY` beside `scale` (about `origin`, default the path's start): a cloth unfurling, a banner dropping.


## Motion 42 (kit-gap drawing fixes, 2026-11-23)
At cast / shot `motion: 42` (h2-init writes 42; older levels keep the old drawing):
- **`look: "thermal"`** grades the plate cut-outs (fg occluders) EXACTLY like the plate (the `thermal: {}` grade by default) — no lighter
  patches with polygon edges round cars / doors. The dead stay flat grey unless `thermal: { dead: "cold" }`. At ANY level a crowd going
  through an `enter` phase keeps its thermal tint (before, the doorway dimming wiped it). Demo `SP01 _demo/kit42_thermal.json` (KT_m41 / KT_m42).
- **`pov_arms` + `cam.roll`** — the whole first-person layer (forearms, hands, the dead face) turns with the roll about the frame centre, the
  arm roots sinking further under the frame so they never show; the glass shards stay on the frame edges. `roll: "all"` = the same at any
  level, `roll: false` = screen-fixed. Demo `SP01 _demo/kit42_roll.json`.
- **`hill_sink`** sinks the pile as ONE piece inside its own outline: what is painted above the crest (a back wall, a catwalk) stays put, the
  strip it leaves shows the plate there in deep shadow (or `gap: "#hex"`); `hold: [[x, y], …] | [poly, …]` = parts inside the outline that
  stay as painted, in front (a catwalk deck crossing the pile); `drag: true` = the old slide at any level, `drag: false` = the new one at any
  level. Demo `E038 _demo/kit42_hill.json` (KS_m41 doubled deck / KS_m42 / KS_m42_hold).
- **Low and dying flames** (the F17 unit: the motion-18 mantle on a lying body, a low-burning `fuel_sheet` / `path_fire`, a dying `fire`) shrink
  into small tongues instead of flattening into orange lenses / strips; **far fire rows** (motion-30 sheet rows whose flames are under 60 px)
  merge into a ragged band — higher valleys, wider licks — instead of a row of saw teeth. Demo `E038 _demo/kit42_fire.json`.

## H2-E039 items: the prison kit (engine pass A, 2026-11-23)
Code: `channel/h2/src/stage/99q_e039_prison.js` (+ one line in `94a_motion_28_30.js`: an object type with `OBJ[type].light29` lights the figures
itself — motion 29). Opt-in by name; no motion level. Demo `episodes/H2-E039_arms-dealer_zombie/h2/_demo/e039_A_gen.mjs` → `e039_A_demo.json`
(copy in `H2-E018_teacher_zombie/h2/_demo`; shots `B_*` fence / generator, `C_*` tear gas, `D_*` vents, `E_*` prison bits).
### The electrified fence (Day 14, Day 30)
- **`fence_wire`** `{ id, from, to (the FOOT line under the wires), h? (m, 2.6: the top strand), low? (m, 0.35), strands? (5), posts? (n, every
  ≈ 3 m), color?, insul?, live?: [[t0, t1]] (fed: jagged blue arcs crawl along the strands and jump between them, a hum glow, blue light on the
  figures near it), arcs? (4 at once), across?: false (no jumps), bow?: [[t, m]] (the run bows toward the camera — the crowd leaning on it —,
  `u` (0.5) / `w` (0.5) where / how wide, `dir: -1` = away), touch?: [[t, u]] (extra sparks), auto?: false (else every crowd member killed with
  style `"shock"` in the shot sparks and spits fire where it touches the wire, then smokes `smoke` s, 3), smokeColor?, glow?: false, z? }` — steel
  strands on insulator posts (white knobs), drawn over the plate's painted fence, sorted at its foot (the dead pressed on it from outside stay
  behind it). Lights out = end the `live` window; the floodlights dying = `floodlights { keys: [[t, 1], [t2, 0]] }` (existing).
- **Crowd kill style `"shock"`** — `kill: { at, dur, n, order, style: "shock", fall? (1.3) }`: the body stiffens, arms jerked out, shudders,
  then drops back flat (cartoon, no burns); with a `fence_wire` in the shot each one sparks + smokes. (Kill key `shock: "<surge id>"` is the
  SP01 water surge — a different thing.) "The rest fall back as if bitten" = a later crowd phase `move` away from the wire.
- **Crowd phase `climb_over`** `{ at, behavior: "climb_over", go: { to, dur, arc? (46 px), gait? (shamble), spread } }` = a `move` whose path
  arcs up over the fallen (the next rank climbing over the front one).
- **`body_pile`** `{ id, from, to (its foot line, along the gate / wire), h?: m | [[t, m]] (its height — it grows with the kills: "a second wall"
  up to ≈ 5 m), depth? (m, 1.4), burnt?: false, smoke?: false, seed?, climb?: false, z? }` — a mound of tangled bodies (heads, bent arms and
  legs at every angle, more as it rises), charred grey with smoke wisps. With `id` it adds a stage ground of that id: a crowd / actor with
  `ground: "<id>"` keeps the pile foot's size while it climbs it (crowd phase `climb_over` / `move` with `go.to` up the heap to the rail).
### The generator (Day 14, Day 30)
- **`generator`** `{ id, x, y (the front bottom edge's middle, on the floor), w? (m, 2.6), color? ("#e2b322"), face? (1: the control panel + the
  main switch at the right end), lever?: [[t, 0 | 1]], run?: [[t0, t1]] (none = while the lever is on, from 0.3 s after it, with a black cough),
  cables?: [[x, y], …] (a heavy cable run from the box — to the fence), dead?: t (it dies mid-breath: a last black cough, the shake stops) }` —
  a big yellow standby generator on skids: louvres (glowing a little while it runs), an exhaust stack (grey puffs while running), a panel with
  a green lamp, the red main-switch handle; running, it shakes. Point `switch` / `lever` = the handle.
- **Step `switch: "<generator id>" | { obj, to?: "on" | "off" (default: the other way), dur? (0.55) }`** — the actor reaches up, both hands
  on the handle (IK while it moves), throws it (`lever_up` → `lever_down`); the generator's lever key lands at t + 0.6 × dur. Stand the actor
  ≈ 0.6 m from the panel end. "Hal lies face down, the main switch pulled" = a later `switch … to: "off"` (or `lever` keys) + `dead`.
### Tear gas (Day 30)
- **`tear_gas`** `{ id, x, y (where the canister lies) | roll: { from, to, at?, dur? (0.9) } (rolled in through the bars, tumbling), hiss? (t;
  default the roll's end), area?: [x0, y0, x1, y1] (the corridor: the cloud fills it in `fill` s (4) and stays inside) | r? (m, 4), density?
  (0.82), color?, clear?: t (thins away over 6 s), canister?: false, s? }` — the grey canister spinning on the floor, a white jet puffing out of
  its head, a soft white cloud rolling out low and filling the space, drawn over the figures in it.
- Steps **`pull_pin: true | { roll?: "<tear_gas id>" }`** and **`gassed: true | { until?, cough?: false }`** (cast-items.md "H2-E039 items").
  The rinse ("Eli tips a water bottle over your face") = the existing `pour { actor, to: <the face> }` with `bottle_water` in the pourer's hand
  (pose `pour_over`, `slap_away` beats) over a figure lying back (`lie_back`) or sat with the face up (`face_up`) and `expr: "gassed"`.
### The vents (Day 21, 27, 30)
- **`duct`** `{ id, from, to | points: [[x, y], …] (the duct's FLOOR line inside, on screen; bends = more points), h? (px: its inside height —
  0.62 m at the floor's size), wall? (px), color? ("#a3abb2"), inside? ("#4a5258"), seams? (px), torch?: "<actor key>" (a torch beam inside from
  that actor's head along the duct, clipped to it), grates?: [{ u (0..1 along), w? (px), open?: [[t, 0..1]] }], z? }` — the duct cut away
  along its length: the inside, the far wall's seams, the top and bottom walls in section; the crawler sits between the far wall and the near
  cut edge. The child: an actor with gait `low_crawl` along the floor line, sized so its standing height ≈ 2.2 × `h` (`s`), `offWalk: true`,
  prop `torch { mouth: true }`; after the crawl a still prone pose (`lie_front`). Taps back at a bend = step `tap` (rings + sound, no arm pose
  while crawling).
- **`vent_grate`** `{ id, quad: [tl, tr, br, bl] | x, y, w, h (the painted vent opening), bars? (7), color?, hole? (what shows behind), open?:
  [[t, 0..1]] (lifted on its top edge), fall?: t (clangs down: drops, lands flat on `floor`, one bounce, a small skid), floor?: y, z? }` — a
  steel vent grate with its frame and screws over a dark hole.
- **Step `drop_down: { to: [x, y], hang? (0.35), dur? (0.42) }`** — write the actor at its hanging place (feet below the opening by its
  hanging length; hide it until the grate is gone: `hidden: true` + a `show` step): it hangs by both hands (`hang_grip`), lets go at t, falls
  to `to`, lands in a crouch and stands; it keeps the landing spot's size. A boy dragged out of a low vent by his ankle = the existing
  `drag { target, at: "ankle", alive: true, to }` (close-quarters.md).
- **Step `tap: n | { n?, gap? (0.3), low?: true, hard?: true, rings?: false, at?: [x, y] }`** — n knocks of the near hand (`tap_up` /
  `tap_hit` up at a pipe overhead, `tap_low_up` / `tap_low` at a low pipe), small sound rings at the hand, the foley `tap-pipe`. With a
  `spanner` in the hand: tapping a water pipe; once / twice = left / right.
### Prison bits
- **`camera_pole`** `{ id, x, y (the pole's foot), h? (m, 6), s?, pan?: deg | [[t, deg]] (0 = the lens at the camera, ±90 = side-on), tilt?
  (16), arm? (m, 0.7), side? (1), size? (1), color?, rec?: false }` — the yard camera on its tall pole turning away and back (its motor heard).
- **`cell_doors`** `{ doors: ["<plates_meta slide door>", …], open: [[t, 0..1]] | at + dur? (0.9), stagger? (0: every door at once), order?:
  "right", insidePlate? }` — one key for a whole tier of measured sliding cell doors (one `slidedoor` each, sorted at its own foot); the
  chime itself is a planned SFX. The guard station's wall of camera screens going black one by one = the existing `screen { app: "cams",
  black: [[i, t]] }` (above, "Tablets and the camera grid").
- **`bar_chain`** `{ id, a, b (the two bars / posts it is wrapped round, at the wrap height), wraps? (2), slack? (px, 14), lock?: false |
  { color? }, rattle?: [[t0, t1]] | [t…], cut?: t (a link snaps with sparks at `u` (0.5), both ends drop and swing, the padlock falls to
  `floor`), floor?: y, color?, size? (px a link), z? }` — a heavy chain looped round two bars with a brass padlock. Bolt cutters = prop
  `bolt_cutters` + pose `snip_cut` on the cut beat. Rolling sally-port gates = the measured `slidedoor` (hauled by hand: `pull` poses on its beat).
- **`noise_trap`** `{ id, from, to (the wire's ends across the road), cans? (7), chains? (2), sag?, ring?: [[t0, t1]] | [t…] (everything swings
  and clatters, small ring arcs), s?, color? }` — tin cans and lengths of chain strung on a wire across the road.
- **`bin_fire`** `{ id, x, y (the drum's foot), s?, lit?: true | [[t0, t1]], spit?: false, birds? (2), at? / cook? (s, 30: the birds brown),
  turn?: false, color? }` — a fire in a steel drum (glowing holes, flames over the rim, sparks), a rod on two forks with the chickens roasting;
  warm light on the figures near it.
- **`torch_flash`** `{ actor (the torch's holder) | x, y, at? (0), n? (3), on? (0.25), off? (0.25), every?: s (repeat), color?, size? }` — torch
  signal flashes (a white star + halo at the torch head), n at a time; lights the figures near it.
- Reused, unchanged: `floodlights` keys (die on cue), `smoke`, `chain_gate { bend, hands }` (a chain-link section bowing under a crowd),
  `wire_fence { bulge }`, `slidedoor`, `padlock_snap`, `beam` (a torch beam from the hand / head), `glow`, `stage.lights`.

## H2-E040 items: the container wall, the ramp, the citadel (engine pass A, 2026-11-25)
Code: `channel/h2/src/stage/99t_e040a_wall.js` (+ the helicopter / drop pieces in `99t_e040a_heli.js` / `99t_e040a_air.js`: aircraft.md
"H2-E040 items"; the guns: fights-combat.md "H2-E040 items"). Opt-in by name; no motion level. Demo `episodes/H2-E040_navy-seal_citadel_zombie/
h2/_engine_A/e040A_gen.mjs` → `e040A_demo.json` (shots `W_*`). The E040 plates were not measured when it was made: measure them, never copy the
demo's hand-written scales.
### Containers in 3-D (`container`)
`{ type: "container", id, x, y (the ground point under the middle of the footprint), s?, yaw? (deg: 0 = the long side faces the camera, 90 =
an end), len? (m, 6.1 | 12.2), n? (boxes end to end, 1), gap? (m), stack? (tiers, 1), colors? (cycled box by box), rust? (0.5), doors?: { end?
(1 | −1), box? (0), tier? (0), open?: 0..1 | [[t, v]] | { at, dur? (0.6), open? (1), close? (slammed shut in 0.22 s) }, leaves?: "both" | "left"
| "right" }, tip?: { at, dur? (1.5), tier? (0 = the whole stack; 1 = only the top tier), boxes?: [i…], side?: "near" | "far", dust?: true },
z? }` — corrugated steel boxes in the plate's perspective (the motion-24 kit: ribs, rails, corner posts, rust streaks); the doors swing out
about their corner posts (the dark inside shows); a tip rocks, goes over about its bottom edge, a top tier drops to the ground, lands on its
side, dust bursts. Use it for code containers the story moves (the Day 17 stack that tips inward when not painted, the container Cruz
holds open — `doors.open: { at, close }` = the dead slam it on him; stand him in the doorway), the kill lane's rows (`yaw: 90`, `n: 8`) when
not painted. A PAINTED stack going over = `plate_tip` (below); a painted door = a measured `hinge` door. One `container` object = one
box, a row or a stack; each `container` sorts with the figures at its ground point; a `container` door's foley and a `container` tip's crash
are automatic (foley.md).
### The ramp of bodies (`body_ramp`) and the wave over the top (`wall_pour`)
- **`body_ramp`** `{ type: "body_ramp", id, foot: [[x, y], [x, y]] (the wall's foot line), toe?: [[x, y], [x, y]] (where the slope meets the
  ground; default 0.7 × the wall's height in px nearer), wall? (m, 5.2), h: 0..1 | [[t, v]] (its height at the wall as a part of the wall:
  Day 21 = 0.5, Day 29 = 0.9, Day 30 = 1), burnt?: true | [[t, 0..1]], smoke?, density? (0.7), seed?, climb?: true (stage ground `id`: crowds /
  actors with `ground: "<id>"` keep the toe's size walking up), z? }` — a slope of lying stick bodies in W01 clothes over a dark mass, sorted at
  the wall's foot (whoever stands on it draws over it). Day 25's burn: `burnt` keys + a `fuel_sheet` / `path_fire` up the slope + the smoke
  column (`smoke` object).
- **`wall_pour`** `{ type: "wall_pour", top: [[x, y], [x, y]] (the wall's top line), foot: [[x, y], [x, y]] (its foot on our side), at?, until?,
  rate? (14 /s), run?: [x, y] (they run on toward it), runFor? (s, 1.6), size?, seed? }` — cheap glyph dead heaving over the top, toppling,
  dropping down the face, landing, running on: "the dead pour over the top like a breaking wave". The near rows = real crowds starting where
  they land (`kill` waves from `lane_fire`). Demo `W_lane`.
### Razor wire, sandbags, speakers, a plank
- **`razor_wire`** `{ type: "razor_wire", id, from, to (foot line), h? (m, 0.9), rows? (1 | 2: two coils + one on top), stakes? (m, 3), color?,
  glint?: true, bury?: 0..1 | [[t, v]] (bodies piled over it), shake?: [[t0, t1]], z? }` — concertina coils (helix loops with barbs, the back
  loops thinner) on stakes; floodlights catch the blades. The front ranks held at it = crowds whose `go` stops at its line (+ `press`).
- **`sandbags`** `{ type: "sandbags", id, from, to | ring: { x, y, r (m, 1.5), open? (deg gap toward the camera), half?: "far" | "near",
  flat? (0.32) }, h? (m, 1.0), color? ("#b9a57a"), z? }` — rows of rounded bags laid like bricks in perspective; the lane's mouth (Day 30).
- **`horn_speaker`** `{ type: "horn_speaker", id, x, y (pole foot), h? (m, 6; 0 = mounted: x, y = the cluster), s?, horns? (3), face? (±1 | 0),
  talk?: [[t0, t1]] (the PA on: mouths pulse, sound rings), color? ("#8e959a") }` — the grey civil-defence horns ("Proceed to the northeast
  evacuation point." = a `talk` window + the voice / SFX `pa-evac-loop`); heads turning to them = crowd `look`. Silent from Day 30 = no window.
- **`plank_bridge`** `{ type: "plank_bridge", id, from, to (its rest points on the two roof edges), w? (m, 0.3), color?, load?: ["<actor>"…],
  sag? (m, 0.14 per person), bounce?: true, drop?: t, z? }` — a board in perspective that bows under the people in `load` (their feet follow
  the bow); she crosses on her knees = a `go` from `from` to `to` with a low gait. Demo `W_plank`.
### Step `pole_push`
`pole_push: "<target key>" | { target, dur? (0.5), fall?: { to?: [x, y] | null, drop? (px, 900), dur? (0.9), spin? } }` — the actor (a
`light_pole` in both hands, `color: "#9aa3a8"` for steel) cocks back (`pole_thrust_wind`), drives the steel end into the climber's chest at t
(`pole_mid`), recovers (`pole_ready`); the climber goes over backward off the wall top (`fall_off`: down the ramp / out of frame). Day 21+.
### Reused for E040 (no new code)
Floodlights white on the wire / dying Day 35 = `floodlights { keys }`; swinging onto the tents = `searchlight { sweep }`; the flight board =
OBJ `writing` (writing-text.md: lines added / crossed out); the door stretcher (Day 1) = `pair_carry { load: "door" }` + the rider `seat: "bed"`
(everyday-acting.md; demo `W_stretcher`); a painted container stack tipping inward = `plate_tip`; the crowd climbing over the fallen steel =
crowd phase `climb_over`; heads turning to the rotors = crowd `look` at the helicopter.

## H2-E039 pass B: the scrapyard + Act 2 (engine pass B, 2026-11-23)
Code: `channel/h2/src/stage/99r_e039_scrapyard.js` (rig: `src/rig/99f_e039_act2.js`). Opt-in by name; no motion level. Demo
`episodes/H2-E039_arms-dealer_zombie/h2/_demo/e039_B_gen.mjs` → `e039_B_demo.json` (on the episode's own plates; shots `F_*` scrapyard, `G_*` Act 2
bits). The plates were not measured when it was made: every demo shot carries its own `grounds` — use plates_meta once it exists.
**Pass A fixes (same pass):** `tear_gas` is translucent and wispy by default (two soft layers, thicker at the floor; the figures read through at
≈ 50 %; `density` still scales it); `body_pile` is a heap of lying stick bodies (W01 heads, orange overalls, charred when `burnt`) over a thin dark
base; `generator` takes the room's light (`light` 0..1, 0.5 — 1 = daylight yellow): shaded body, end wall, louvre vents, a lit panel + gauge;
the Humvee seen from behind shows its tyres under a slimmer rear bumper and the ring gunner's elbows out to the grips.
### Day 49 — the stacks fall (mass kill)
- **`car_stack`** `{ id, from, to (the foot of the stack's LANE face, on screen — lay it on the painted wall's foot), h? (m, 7.5), n? (5 layers),
  cols? (1: cars side by side per layer along the lane face), depth? (m, 4.3: the cars lie ACROSS the lane — their sides face the camera on the near
  end, their noses the lane, as the plates paint the walls), dir? (−1 | 1: the lane side; default toward the frame's middle), colors?, shade? (0.78:
  the night on it; 0.5 for predawn), seed?, eye? (m, 1.7), show?: "tip" (drawn only once it starts to go — over a painted wall the painted stack
  stays until then; recommended), tip?: { t, lean? (0.7 s creak + shudder), dur? (1.3 s topple, gravity), reach? (m, = h: where the top lands
  across), dir?, away?: true (it goes over AWAY from its lane face: the forklift's side) }, fade?: [t, dur], dust?: s (4.5) | false, dustColor?, z? }`
  — boxes in the plate's perspective, one car per layer cell (body, glasshouse, wheels, dents; noses + lamps on the lane face). Going over: it
  creaks and leans, the column topples into the lane, past ≈ 50° the cars break loose and flop flat (wheels down or on the roof) spread across the
  lane two deep, bounce once; dust billows + a low skirt roll off the heap. Points `top`, `mid`, `far`.
- **`stack_fall`** `{ id, stacks: ["<car_stack id>", …] (falling order: the forklift's stack first), start, gap? (0.05: the next stack starts when
  the one before is 35 % of its way down + gap ≈ 0.7 s apart — they knock each other over), lean? (0.9) / lean2? (0.25) / dur? (1.25), shake?: px
  (5: a camera rumble on every landing — collapses only) | false, fade?: { at, dur? (1.2) } (every code stack fades: pair it with a `plate_fade`
  to the fallen twin at the same at / dur, under the dust) }` — writes each stack's tip time (a stack's own `tip.t` wins).
- Crowd kill wave **`crush: "<stack_fall id>" | true`** (`kill: [{ crush: "sf" }]`, with other waves or alone; `style` (crush), `fall` (0.42),
  `fx`) — every member standing under a stack that goes over is flattened as its top comes down past head height (DOWN style `crush`: knees
  buckle, flat on the face, a dry dust puff); the rest stay up. Pack the lane with crowds per depth band (`look` at the shout).
- Recipe (Day 49, camera Q `scrapyard_lane_predawn`): stacks along both walls (sections of 2–3 cars, `show: "tip"`), the first = the tallest at
  the lane's middle on the south (right) wall; crowds per band `look: [{ at, to: <the forklift side> }]` + `kill: [{ crush: "sf" }]`; `stack_fall`
  with `fade` and a `plate_fade` to `scrapyard_lane_fallen` at the same time (the twin is a different size — fine, it is scaled). The forklift
  shot (`F_forklift`): a `car_stack` side-on with `tip: { away: true }` over the forks.
### Day 47 — the crane drop
- **`site_cabin`** `{ id, x, y (the front wall's foot, middle), w? (m, 6), h? (m, 2.6), d? (m, 2.4), side? (1 | −1: the end wall seen on that side),
  color? ("#8f8170"), roof?, trim?, shade? (0.72), door?: u (0.18), windows?: false, lit?: true | [[t0, t1]], crush?: t (roof caves in a V, the walls
  fold out flat in 0.36 s, glass bursts, dust, a short jolt — `shake: false`), cover?: { box | region, from: [dx, dy], feather?, at? (crush + 0.1) }
  (the PAINTED cabin wiped with the plate's own texture under the dust, drawn inside the object under the code cabin — a free `plate_patch`
  sits above sorted objects and would hide the wreck too), dust?: false, z? }` — an old portable site cabin, three-quarter. Over a painted cabin:
  lay it on it (+ `cover`), or hand off to the crushed twin (`crane_cabin_crushed_night`) with a `plate_fade` under the dust. Points `door`, `roof`.
- **`car_drop`** `{ id, hook: "<crane_hook id>" (a crane_hook WITHOUT a load), pt? ("hook"), drop?: t, onto?: "<site_cabin id>" (lands on its roof:
  the cabin's crush = the impact) | land?: y, w? (m, 4.2), h? (m, 1.0), color?, shade?, chains? (m, 1.4), dust?: false, z? }` — a crushed car slab
  on four chains under the hook (swinging with it); let go it falls (gravity), lands, bounces, settles on the wreck.
  **`view: "top"`** (the POV from the crane cab): `{ from: [x, y] (where it hangs on screen), to: [x, y] (the cabin roof's middle), size? (px at the
  start: big — it hangs just under the window, 1100), d0? (m, 4.5) / d1? (m, 20) (lens → car / lens → roof), drop, yaw? }` — the car seen from
  above shrinking away with gravity onto the roof, a dust burst. Pair the POV with the twin `crane_pov_crushed_night` (plate_fade at the landing).
- **`crane_levers`** `{ id, x, y (the console's front top edge), s?, l?: [[t, −1..1]], r?: [[t, −1..1]], color? }` + step **`levers: "<id>" |
  { obj, until? }`** on the seated operator (pose `lever_sit`): both hands ride the joysticks (red release button on the right one). Points `l`, `r`.
  `crane_pov_night` paints its own levers: there the POV needs no figure.
### Day 47 — the cage
- **`cage`** `{ id, hang: [x, y] (where its chain hangs: the post's hook), ground?: y (sizes it; hang.y + 300), len? (m, 0.8: chain to the roof —
  scrapgate_night's hook is high: 2.2), w? (1.5) / h? (1.7) / d? (1.1) m, color?, mesh?, riders?: ["<key>", …] (the people inside, written standing on
  its floor (y = the floor line) with a fixed `s` + `offWalk`: they swing with it), rattle?: [[t0, t1]] | [t…] (the crew shaking it), open?: [[t, 0..1]]
  (the door — the front's left half — swings out), lock?: false, sway? (deg, 1.2) }` — a steel mesh box on a chain: back + floor drawn behind the
  people, the front mesh + frame in front (thin lines: faces read through). Point `lock` / `door` (for `padlock_snap` + the axe), `floor`.
### Smaller Act 2 objects
- **`rung_snap`** `{ x, y (the rung's middle), w? (px, 44), at, floor? (y), color?, s? }` — a rung drawn over the painted one snaps: both halves
  jerk down, one tears free and falls, a spark. The climber: a short `go` down (gait jump) + step `fall: { style: "back" }` (ground-fights.md).
- **`tin_fire`** `{ x, y, s?, lit?, boil?: t (bubbles + steam), water?: false }` — a fire no bigger than a hand between two stones, a tin on them.
- **`wall_calendar`** `{ x, y (its nail), w? (56), h? (78), turn?: t (flips over on its nail to the blank back), mark?: [col, row], color?, art? }`.
- **`cast_shadow`** `{ actor, to?: [dx, dy] (where the head's shadow falls per unit of height: [0.55, −0.16] long and sideways; a shadow straight
  up-screen hides behind the walker — frame it side-on), alpha? (0.34), color?, from?, until? }` — the actor's own shadow from its real joints
  (drawn after the actors each frame; it walks with them).
- Reused, unchanged: `crane_hook` (cranes.md), `padlock_snap` (the axe on the cage lock), `bonfire` (campfire), `pour` (bottle into the funnel),
  `tent` / `screen`, `plate_fade`, `plate_patch`, gunmen kit (motion 34) for Dutch / Vance, `gun_club` (the empty shotgun as a club, Day 31),
  `split_wood` + `chop_block` (motion 40), crowd `look`, `fall` / `lie_gasp`.

## H2-E039 pass C: painted falls (engine pass C, 2026-11-24)

Owner's bar for the Day 49 stacks / the Day 47 crane drop: "it must look like the painted world, not flat clip-art over it". So the thing
that falls IS the painting: a piece of the plate (or of a twin) is cut along a traced outline and moved in the plate's own 3-D camera; a CLEAN
twin (same camera, the thing removed) shows where it stood; the FALLEN / CRUSHED twin paints the result. Module
`channel/h2/src/stage/99s_e039_passC.js` (no motion level: opt-in by name). Prefer these over pass B's code `car_stack` / `car_drop` /
`site_cabin` whenever the thing is painted on the plate. Demo: `episodes/H2-E039_arms-dealer_zombie/h2/_demo/e039_C_gen.mjs`.

**The outlines — `pipeline/h2/plate_cutout.py`** (the difference between a plate and its twin = the outline, in stage px):
`python pipeline/h2/plate_cutout.py <plate.jpg> <twin.jpg> <out.json> --region "x,y;x,y;…" [--foot "x,y;x,y"] [--keep 1] [--fill] [--thresh 30]
[--preview <png>] [--seam <twin out.jpg> [--seam-onto <img>]]`. `--foot` = the thing's foot line: the difference finds only its TOP silhouette
cleanly (against the sky), every column is filled down to the foot (a wall's low cars look like the twin's stubs). `--seam` writes the twin
Poisson-blended onto the plate inside the cut (+15 px) so the clean twin has no colour step at the outline — do it once per twin, keep the raw
one in `h2/_rejected/`. LOOK at every `--preview`. E039 outlines: `h2/cutouts/lane_L.json`, `lane_R.json`, `tallstack.json`, `cc_car.json`, `pov_car.json`.

**Twins to paint** (`h2/plates.json` base twins, `node pipeline/run.mjs h2-plates <ep> --only <id>`): a CLEAN twin (the walls / the stack gone,
nothing in their place but low stubs and what is behind) and a FALLEN / CRUSHED twin (the heap). Paint the fallen twin with `base` = the CLEAN
twin, so everything but the heap is identical to it (the platelock keeps it). Check lamps: the model lights lamps that were off — patch them.

### OBJ plate_tip — a painted wall / stack tips over its foot line
`{ type: "plate_tip", id, poly | polys (outline), foot: [[x, y] near, [x, y] far] (its foot line on the ground: the edge it tips over),
cover: "<clean twin>", land?: "<fallen twin>", h? (m, 5: the layer bands — read the painted height), layers? (5), block? (m, 4.5) | blocks?,
t, order?: "far" | "near" | [i…], gap? (s, 0.2), lean? (0.55), dur? (1.05), angle? (84), brk? (28), away?: m (tips AWAY from the lens about its
back edge: pushed from the front), dir?, rest? (30), landAt? (62), heap? (2.6), landReach? (m), stub? (2.2), landFeather? (16), reveal?: [{ t? |
after?, poly, dur?, drop? }], dust? (s, 5) | false, dustColor?, dustMax? (230), dustBlur? (12), veil? (0.3 | false), shake? (4) | false,
fade?: [t, dur], shade? (0.3), keep?, horizon? / eye? / focal? }`
- The wall is cut into blocks along the foot line (`block` m) × `layers` bands; each piece is the painting itself, mapped through the plate's
  camera (horizon + camera height from the ground scale) as it rotates about the foot line: no line art is added. Past `brk` the layers come
  apart (up the column, out toward the fall, a little spin); the run goes block after block (`order: "far"` = it comes at the camera).
- `land`: each block's footprint (across the lane `landReach` m, `heap` m high, + where it stood up to `stub` m) shows the fallen twin's
  painted heap from its landing (soft edge, a small settle) and the block's pieces fade out from `landAt`° — a painted face lying flat reads as
  a smear; the twin paints the wrecks in volume. `reveal` shows more of the twin (the caved shed roof right after the last landing).
- Dust: grit off the top at the creak, billows + a skirt rolling along the floor at every landing, grit flung; `veil` thickens over the `fade`.
  Pair `fade` with a `plate_fade` to the fallen twin at the same time. Camera shake on landings ≥ 0.32 s apart (collapses only).
- Crowd kill wave `crush: "<plate_tip id>" | true` (with others: `kill: [{ crush: "wallR" }, { crush: "wallL" }]`): a member under a block is
  flattened when the block's top passes head height and vanishes under it (`bury: false` keeps the body).
- The wall's own plate occluders: switch them off with `fgOff` when the cut overlaps one (`h2/fg/<plate>.json`), or the occluder stays standing.

### OBJ plate_piece — a painted thing on the hook / a painted cabin folding
`{ type: "plate_piece", id, poly, plate? (the picture it is cut from: the CRUSHED twin for the car that lands — it ends exactly where the twin
paints it), cover? (shown under the outline once it moves), from?: [dx, dy, s?, rot?] (its pose while it hangs, relative to the painted place),
drop?: t | { t, onto?: "<plate_piece id>", contact?: px (where its bottom meets the roof, relative to the painted place) }, pov?: { d0? (m, 5),
d1? (m, 24), contact? (m) } (from the cab: it shrinks with perspective as it falls away), hang?: { at: [x, y], k?, hook?, chains?: false },
sway? (1.2), squash?: { t?, dur? (0.32), to? (0.3), base: [x, y], dir? ([0, 1]), bulge? (0.1) } (a drop `onto` it sets `t` = the contact),
fade?, dust? (s, 3.2) | false, dustColor?, dustBlur?, shake? (5) | false, z? }`
- Side view (`C_crane_drop`): cabin = plate_piece of the shot plate with `cover` = the crushed twin, `squash`, `fgOff: ["cabin"]`; car =
  plate_piece of the crushed twin with `from` (up under the jib), `drop.onto: "cabin"`, `hang`; `plate_fade` to the crushed twin + `fade` on both
  pieces ≈ 0.35 s after the contact (`H2Stage.E039C.piece(o, S, t).tc` gives it).
- H2-E041 pass C adds opt-in keys `place`, `path`, `tow`, `tip`, `lights`, `anchors`, `carry`, `breakup`, `haze` (a painted jet pushed over an
  edge, its lit windows, a far fall that breaks apart): `guide/aircraft.md` "H2-E041 items (pass C)".
- From the cab (`C_crane_pov`): only the car piece with `pov`, no squash; plate_fade right at the contact, under the dust.
- `crane_levers` `console: false`: only the two joysticks (over a painted console — `crane_cab_inside_night`).

### The forklift in 3-D
`{ type: "vehicle", kind: "forklift", mesh: true, … }` = a motion-24 3-D forklift (yellow body, black counterweight band, overhead guard on
four posts, seat + wheel inside the guard, two-rail mast + carriage + forks, tilt rams) at any heading / held `view` + `yaw`; `lift` /
`mast` / pass-B `fork_lift` / `fork_tilt` drive it; seat `driver`. Without `mesh: true` a forklift keeps its flat drawing at every level.


## H2-E040 items (pass B, 2026-11-25) — the flare, the rope raid, the drain

Code `channel/h2/src/stage/99y_e040b_d_escape.js`; rig poses in `channel/h2/src/rig/99y_e040b_water.js`. New names only, no motion level. Demos
`episodes/H2-E040_navy-seal_citadel_zombie/h2/_engine_B/B_escape.json`; regress set `e040_B`.
- **OBJ `sky_flare`** — a signal flare fired high over the yard: `{ type: "sky_flare", from: [x, y] | actor: "<key>", apex: [x, y], at, rise? (1.3 s),
  hang? (9 s burning), drift? ([60, 220] px: it sinks on its smoke), color? ("#ff3b2a"), size? (9 px), light?: false | { reach? (1500 px), k? (1.25) },
  tint? (0.16: a red wash over the frame), seed? }` — the trail of smoke puffs, a pop at the top, the burning star with its halo drifting down; every
  figure gets the red rim / lit head (motion-29 light list, via the object's own `light29`). The dead turning to it = crowd `look: [{ at: <the pop>,
  to: <apex>, spread: 0.6 }]`; the bell = an SFX. The flare pistol in hand = `prop: { type: "pistol", kind: "flare" }` (cast-items.md).
- **Step `pulled_off`** — `{ t, pulled_off: { to: [x, y] (where it lands among them), dur? (0.75), by?: ["<dead key>", …], hide?: t } }` — a climber on a
  rope (`abseil` / climbing) or a wall: one boot yanked (pose `rope_hang_ankle`, a jolt), the fall backward (`pulled_down`) onto `to`, a sprawl
  (`lie_back`), hidden under the dead at `hide` (default 0.9 s after landing); `by` reach up just before (`z_reach_up`) and stoop over him after
  (`z_crouch_over`). Cartoon: no blood. Foley `fall-dirt`.
- **OBJ `drain_tunnel`** — an old brick storm drain / a dug crawl tunnel cut away along its length (a section like `duct`): `{ id, from: [x, y], to:
  [x, y] (the floor line inside), h? (px inside height at `from`, 90: crawl height ≈ 0.5 of a standing figure), style?: "brick" | "dug", trickle?:
  true (water running toward `to`; `flow: -1` = toward `from`), hatch?: { u (0..1), w? (60 px), open?: [[t, 0..1]] (the grate lifts), light? },
  dark? (0.5), torch?: ["<actor key>" …] (beams from their heads the way they face), color?, z? }` — brick courses, the vault's shadow, a few dark
  bricks, the roof and the floor slab in section, the hatch opening in the roof. The crawlers: gait `low_crawl` along the floor line (`offWalk`,
  fixed `s`); the dead through the hatch: `hidden` + `show` + step `drop_down` (set-pieces "Prison bits"); the fight in it: knife strikes,
  `stab_up` from the floor (ground-fights.md). The drain mouth into the canal: a painted mouth + the actors' `go` out of it into `stage.water`
  knee-deep (`depth` 0.25). Foley: `e40-tunnel-scrape` (crawls), `grate-clang` (the hatch).
- Day 33 (poles passed up the wall) = the existing `give` step + `scaffold_tube` / `track_bar` props; Day 41 (the rope down the
  south side) = `rope` + `abseil` (archery.md) + `pulled_off`.

## H2-E037 pass B items (2026-11-29) — the road + the dam

Electrician × Zombie, Act 2. Engine: `channel/h2/src/stage/99z_e037b_road.js`, `99z_e037b_dam.js` (+ the truck: vehicles.md "H2-E037 pass B"),
rig `channel/h2/src/rig/99z_e037b_props.js`. **No motion level**: every piece is a new object / step / key; a shot without them draws as
before. Demo: `episodes/H2-E037_electrician_zombie/h2/_engine_B/e037B_gen.mjs` (13 shots, W01 plates of other episodes).

**The code (one helper for every light, knock and needle of the story)** — `H2Stage.E037B.code`: `marks(code, wpm)`, `duration(code, wpm)`,
`level(spec, t, delay?)` (0..1), `times(code, wpm, at)` (`[{ t, long, end }]`). `code` = letters in real Morse (`"SOL"` = · · · / — — — /
· — · ·, `"HERE"` = · · · · / · / · — · / ·) or an explicit pattern (`".../---/.-.."`: `.` short, `-` long, `/` between letters, `//` between
words). PARIS timing, `wpm` 5 by default (dot 0.24 s, dash 0.72 s: SOL ≈ 6.0 s, HERE ≈ 5.8 s). spec = `{ code, wpm?, at?, until?, repeat?
(gap s before it starts again, 2.4; false = once), attack? (0.04), decay? (0.12), dim? (0) }`. (`morse_lamp`, tanks-rail.md, stays the
signal-lamp object with its own 8 wpm timing.)

- **`code_light`** — streetlights / a porch light flashing the code: `{ x, y | points: [[x, y, s?], …] | line: "<power_line id>", code?: "SOL" |
  spec, wpm?, at?, until?, repeat?, chain? (s per lamp: 0 = together, > 0 = the code travels lamp to lamp), lit?: true | [[t0, t1]] (steady on
  outside the code), head?: "porch" | "street" | "none" (default "porch"; "none" = the plate's painted lamp is the head), color? ("#ffd59a"),
  r?, halo? (70 × scale), cone? (street: a soft cone down), drop? (m to the ground: 7 street / 2.4 porch), pool? (true), reach? (380), s? }`.
  Each lit lamp lights the figures (motion-29 light) and opens a pool in `stage.dark`. **On a plate with its lamps painted lit** (Alder's
  street) put `stage.dark { k ≈ 0.6 }` over it so the painted glow drops between flashes (better: a lamps-off twin plate, owner rule "lights
  out = twin plate") and `head: "none"` points on the painted heads.
- **`power_line`** — the line of tall poles beside the road: `{ id, poles: [[x, y], …] (each pole's FOOT) | from, to, n? (6: feet evenly spaced
  in depth along a straight line), h? (m, 12), arm? (2.6 m crossarm), wires? (3), sag? (m, 1.1), beyond? (true: the wires run off the frame
  past the end poles; [near, far]), color? (pole wood), wire?, wind? (0.4 sway), lamps?: true | [pole i…] (streetlight arms + cobra heads),
  lampSide? (±1; default toward the frame's middle), lampH? (8 m), lampColor?, code?: spec (+ chain), lit?, fallen?: { pole, wire? (0 left / 1
  middle / 2 right), ground: [[x, y], …] (where it lies, first point = touch-down), live?: true | [[t0, t1]] (crackle + blue glow at its end),
  gone? (true: that span's wire is missing) }, front? }`. Far poles are drawn first; the line sits on the plate behind the cast (`front: true`
  = over it). Day 39's dead line across the tarmac = `fallen` (no `live`); at nine = `live: [[t, …]]`. `H2Stage.E037B.lampPts(S, id)`.
- **The dead turn toward the light** — reuse: the crowd's `look: [{ at, to: [lamp x, y], spread }]` + `phases: [{ at, behavior: "move", go: {
  to, gait: "shamble" } }]` timed to the first mark (`code.at`); the far herd = `dead_sea { toward }`.
- **`glow { morse }`** — any glow flashes the code (visual only; a lamp that lights figures = `code_light`). **`thuds { code, wpm?, at? }`** —
  one bang per mark.
- **Step `knock_code`** — `{ t, knock_code: { code ("SOL"), wpm? (5), at?: [x, y] (the struck point; default ahead of the hand at head
  height), hand?, size?, endPose?, answer?: { bolts?: n | [t…], after? (2 s) } } }` — knuckles up (`knock_up`), a quick tap per dot, a slow
  heavy knock per dash (`knock_hit`), impact marks on the door; `answer.bolts` = bolts heard sliding back inside (foley `lk-bolt`). Stand the
  knocker at the door's edge, side-on.
- **`dead_sea { faces: true, look: [{ at, to: "up" | "camera", dur?, spread? }] }`** — eye dots on every head; "thousands of faces turn up"
  row by row. **`dead_sea { die: t }`** — every head folds at t (a packed far yard killed by the flash; no water rings unless `water: true`).
- **`arc_flash`** — Day 55's "one white sun": `{ x, y (the yard's middle), at, size? (420 px), hold? (0.4 s white), fade? (2.4 s), pre? (0.25 s
  blue crackle before), whiteout? (true: the whole frame white, frame-fixed; false = only the sun + bloom), window?: [tl, tr, br, bl] (seen
  through this glass from inside: the glass flares a frame early, the room washes white, then the panes rattle), rattle?, shake? (px, 16; a
  world event — allowed; false = none), fires?: [[x, y, size?], …] (catch at at + 0.5: `fire` + a black `smoke` column each), smoke?,
  afterimage? (a violet blot while the eyes clear), glow? (an orange glow over the yard after) }`. The dead in the yard: crowd `kill: { at,
  dur: 0.2, n: 99, style: "shock", fall: 1.1 }` (stiffen, drop, lie still) + the far mass `dead_sea { die: at }`; the burnt yard after =
  `plate_fade` to a burnt twin. Camera R = `window` on the control-room plate; camera Q = the open yard, `whiteout` on.
- **`ground_cables`** — `{ cables: [{ from, to, sag?, at? (clamped on), by?: { actor, hand?, from? } (before `at` the loose end is in that
  hand) }], w? (6 px), color?, clamp?, fault?: t (white-hot, then gone in sparks — give it the flash's `at`) }`. The hanger: prop `cable_coil`
  (carried), `ground_clamp` (in the hand), pose `clamp_up` (both hands up at the bar), `coil_carry`.
- **`yard_hum`** — `{ points: [[x, y, r?], …], at?, until?, k? (0.55), color? ("#9fd8ff"), pulse? (1.1 s), crackle? }`: the transformers' cold
  glow at nine (+ light on the figures).
- **`logbook_open`** — `{ quad: [tl, tr, br, bl] (the open book, both pages), cover?, left?: { text, write?, done?, hand?: "adult" | "child",
  size?, ink?, writer? }, right?: { … }, front?, z? }` — cover, two ruled pages, the spine; the words are `writing` objects made by it
  (`write: [t0, t1]` writes Theo's capitals on). A close insert: camera ≥ 3× on the desk.
- **Reused, no code**: the big breaker on the panel = `breaker { box: "board", state }` + Theo's `grip` (both hands: two grip steps) +
  `raise_hand`; Ray's hard hat = free `prop { prop: "hat", kind: "hard_hat", color: "#f2c230", lying: true, scale }` + `writing { text: "RAY",
  tool: "marker", quad on the crown }` (the one allowed text: a prop); the powerhouse door's bolts = locks.md `bolt` / `slide_bolt` (or the
  knock's `answer`); the spillway panel's dust = `writing { surface: "window" }` finger marks / a grey `screen`.
- Rig: props `cable_coil`, `ground_clamp`; poses `knock_up`, `knock_hit`, `bucket_ctrl` (hands on the bucket levers), `clamp_up`, `coil_carry`.

## Motion 51 (2026-11-29) — plate doors that stop hiding people, 2-D vehicle paths

At cast / shot motion ≥ 51 (`99zh_integration51.js`; full notes docs/h2-engine-passes.md "Motion 51"):
- **A shut plate door draws nothing.** A `hinge` / `slidedoor` with `door` (leaf or slide, painted closed) at `open` 0 and not shaking leaves the
  plate as painted — someone standing behind a barred gate shows between the bars. No plan change: put the figure behind the gate (feet above
  the door's z) and the plate's bar cut-out covers them where the bars are.
- **An open door cuts its occluder.** While it is open, the plate occluder in the door's plane loses the closed quad (people stand in / walk
  through the open gate in front of the opening, not behind painted bars that have swung away). Name the occluders yourself with
  `cuts: ["rail_bars"]` on the object (or in plates_meta `doors[name].cuts`); `cuts: false` keeps them whole; `cutZ` (40 px) widens the plane.
  The swinging leaf itself is still an opaque copy of the painted leaf (a barred leaf hides who is right behind it while it swings: let them
  wait until it is open, or use `seeThrough` with the plate's `__iron.png`).
- **Painted-open slide doors** (any level): `kind: "slide"`, `painted: "open"` in plates_meta — the leaf slides back over the opening as `open`
  goes 1 → 0 (default 1 = as painted); the wall it leaves is copied from one leaf further along the wall (`patch: { from: [dx, dy] }` overrides).
- **2-D vehicles drive a `path`** (bus, ob_truck, lorry … — any kind without a 3-D mesh): `path: { points, dur | speed, ramp?, ease? }` or
  `legs: [...]` like the 3-D vehicles (guide/vehicles.md); one `face` for the shot (the first leg's direction unless you write it). Below
  motion 51 the path is ignored — use `moves`.
- OBJ `body_pile` takes `s` / `ground` (any level).

## H2-E037 pass C (2026-11-29) — doors and windows, roll-door slats, small breakers, shock_stiff, the lift fight
No motion level (new keys; the doors that drew nothing now draw). Modules `99z_e037c_doors.js`, `99z_e037c_fixes.js`, `99z_e037c_kit.js`.
Demo `episodes/H2-E037_electrician_zombie/h2/_engine_C/e037C_demo.json` (`C3_*`, `C4_bays`, `C5_*`, `C8_shock`, `C9_lift`).
- **Hinged leaves that had no effect.** A measured `leaf` without `open` corners (the lodge window) threw in the draw, a leaf painted OPEN
  without `open` / `patch` threw in make: the `hinge` silently did nothing. Now `hinge { door, open, … }` also takes
  `swing?: "in" | "out"` (no measured `open`: the 90° corners are estimated edge-on beside the hinge — "in" (default) away from the camera,
  "out" toward it: a casement, a shutter, a gate toward us);
  `fix?: { quad?, hinge?, open?, painted?, flat?, painted_quad?, patch? }` merged over the plates_meta door for this shot (corrected numbers
  until plates_meta is fixed); `flat: true` = the leaf is painted standing open FLAT against the wall (180°, a shutter folded back):
  `painted_quad` = where it is painted (default the closed quad mirrored about the hinge edge), `open` runs 0 … 2 (0 shut over the opening,
  1 = 90°, 2 = flat as painted), the painted leaf's place is covered with the wall beyond it while the leaf is away;
  `paint?: { color?, style?: "boards" | "panels" | "glass" | "plain", knob?: false }` = the leaf drawn in code (flat colour, ink edges, planks
  / panels / panes) instead of the plate's pixels — use it on a painted-open leaf seen edge-on (no usable texture). Doors that already
  worked draw exactly as before. (`sash` — a sash window slid up — exists: guide set-pieces "sash".)
- **`rolldoor` `slat?: "top" | n`** (or `src.slat` on the door): the code curtain repeats that painted slat of `src.quad` (0 = the top one)
  instead of the LOWEST one — the lowest is often behind what stands in front of the door (Auto Care: the tyre rack, the car on its lift),
  and every moving slat copied that car / rack (the lift posts / car of a night bay painted shut). Use `slat: "top"` on every Auto Care bay
  door (and any door with a car / rack in front). `paint: true | { color? ("#5d6a73"), line? }` = the curtain drawn in code instead (flat
  steel slats, a seam each, a darker bottom rail) on exactly the pieces the copy would show — for a door whose whole painted curtain is
  hidden (autocare_night bay 2 behind its shelving: there a plate_patch thump stays the better lean).
- **`breaker` `box: false`** (a handle on a painted panel): the grip, hub and lever width scale with the handle's length (a 12 px handle
  carried a 9 px black grip = a black blob); the grip takes the handle colour, darkened, unless `grip` is set.
- **Kill style `"shock_stiff"`** — crowd kill waves (`kill: { …, style: "shock_stiff", fall: 1.3 }`, the water_surge wave `{ shock, style }`
  too) and an actor's `down: { style: "shock_stiff" }`: the body jerks rigid (arms out, legs locked, a fast tremble), a small blue crackle
  runs over it, it topples stiff and lies; a wisp of smoke rises ~2.5 s. In a wet shot (`stage.water` / `wade` / `floodwater`) the lying
  body sinks under the water line. `dead_sea { …, shock: "<surge>", style: "shock_stiff" }`: each far figure stiffens arms-out with a blue
  flicker, folds under, smokes. Foley: `arc-crackle` (H2Stage.E037C.events).
- **`scissor_lift` fight**: lift `knock: true | { d? (m, 0.3), dur? (0.28) }` — every `strike` on a rider standing on it slides him along the
  deck away from the striker at the contact (clamped inside the end rails; the striker steps in with his own `deck` keys for the next
  blow — reach-check sees the new distance). Rider step `knock: { d?, dir? (+1 toward the +x end), dur? }` once. Rider step
  `over_rail: { end?: "end" | "end0" (default: the end he moves toward / is nearer), dur? (0.45), dead?: true }` — he stumbles into the end
  rail and folds over it (the lift's own `end` seat, slump_over), one actor. Foley `rail-rattle`.

## H2-E037 pass E: the arc flash set piece (2026-11-30, no motion level)

Owner: "mass kill 2 isn't spectacular yet". Engine `channel/h2/src/stage/99z_e037e_a_arcs.js` (E1 build-up, E2 the fault) +
`99z_e037e_b_peak.js` (E3 silhouettes, E4 the peak, E5 the aftermath). Opt-in by name only: a shot without these names / keys draws as
before. It extends pass B's `arc_flash` / `ground_cables` / `yard_hum` (still valid) and reuses the motion-45 `explosion`, `fire`, `smoke`,
`embers`, `glass_crack`, pass C `shock_stiff`, SP01 `water_surge` (a phantom one runs the arc kills), `stage.dark` (lights open pools).
Demo: `episodes/H2-E037_electrician_zombie/h2/_engine_E/` (`e037E_gen.mjs`, `e037E_demo.json`, stage_ep previews).

### E1 — the yard hums: `yard_corona`
`{ type: "yard_corona", points: [[x, y, r?], …], at?, until?, keys?: [[t, k], …] | k? (1) + rise? (3 s from at), color? ("#a8c4ff"),
core?, ambient? (0.35: one big blue screen glow over the yard), lines?: [[[x, y], …], …], crawl? (3 arcs / s per line), insulators?:
[[x, y], …], lamps?: [[x, y, r?], …], shimmer? (true), clip?: [[x, y], …] (a window), seed? }` — a pulsing corona on each bushing group
(halo + jagged violet-blue filaments + a hot core), glowing insulator beads, small bright arcs crawling along the hung cables / bars, the yard
lamps flickering and stuttering, a hum haze. `r` 50–80 on a wide (transformer heads), 16–26 through the control-room window. Lights the
figures (motion-29 rim, dark pools). The dead react: crowd `look: [{ at, to: "up", spread }]` + `jerk: [t]` (existing keys).
Give it `layer: "actors", z: <the tanks' foot y − 120>` on a wide so the crowd in front covers it. Foley `hum-rise`, `arc-crackle`, `lamp-buzz`.

### E2 — the fault: `arc_chain` (+ cables, bursts, kills)
`{ type: "arc_chain", id, path: [[x, y, gy?], …], at, gap? (0.14), hold? (0.9), end?, width? (4), color?, branches? (3), rough? (0.24),
bloom? (90), pool? (240 | false), sparks? (16 | false), wash? (0.22), reach? (760), clip?, cables?: "<ground_cables id>", bursts?: [{ x, y,
size? (90), t?, lid? (true), oil? (true), smoke? (false) }], silhouette? (0.55), seed? }` — `path` = frame tops / bar ends in the order the
fault jumps; a big branching white-blue bolt reaches node to node every `gap` s and burns (flickering) for `hold` s or until `end`; a node with
`gy` also strikes down to the ground (+ a blue-white light pool there); every node blooms and throws a spark shower that bounces on its
ground line; the whole frame flickers blue-white (`wash`). `cables` = the hung `ground_cables`: each whips, goes white-hot and burns through
in the middle when the chain reaches its nearest node, the two ends swing down from the clamps glowing orange and cool (per-cable by hand:
`ground_cables.cables[i].fault: t` / `whip: true`). `bursts` = each transformer bursting in sequence (default: the chain at its nearest node
+ 0.15 s): a motion-45 fireball (`blast: false`, its bang is the blast foley), the lid blown up spinning and landing, an oil `fire` that
stays (`oil: false` = none), a smoke column only with `smoke: true`.
- **Kills**: crowd `kill: { arc: "<arc_chain id>", frac? (e.g. 0.45: the dead in the arc path), style? ("shock_stiff"), fall?, jitter? }` —
  each is struck when the chain's front reaches it (pass C shock_stiff: rigid, crackle, drop); write the rest as an ordinary wave at the flash
  (`{ at: <arc_flash.at + 0.02>, dur: 0.35, n: 99, style: "mix" | "shock_stiff" }`). `dead_sea { arc: "<id>" }` = the far rows the same.
- Foley: `arc-crackle-big` (start), `arc-zap` (every other jump), `cable-whip-snap`.

### E3 — backlit silhouettes: `stage.silhouette`
`stage.silhouette: true | { keys?: [[t, k], …], max? (1), ink? ("#06070b"), rim? ("#f2f7ff"), rimW? (1.6), glow? (2.6), crowd? (true),
actors? (true), objects? (["dead_sea", "body_pile", "smoke", "explosion"]), plate?: false | { at? (0.21: the luminance that splits black /
white) }, black?: [fg ids], clip?: [[x, y], …] }` — without `keys` it follows the light: every `arc_flash` (√ of its level) and every
`arc_chain` × its `silhouette`. While up: every figure (each crowd member / actor, never a whole layer) turns flat black with a thin bright
rim; the plate, its fg cut-outs, plate twins (`plate_fade` / `plate_patch`) and objects sorted with the figures (a breaker cover, a vehicle)
all take ONE backlit ink look — the bright world blown to white, the dark steel and ink lines black — so they stay seamless and keep their
occlusion; 400 dead read as a black forest against a white sun. `black` = fg cut-outs of a backlit structure that turn solid black (the
control-room window: `["win_frame_l", "win_frame_r", "mullion_1", "mullion_2", "win_top", "transom", "rail_low", "sill"]`); `clip` = crowd
members whose feet are outside it are hidden while it is up (the dead seen through the window stay in it). A `plate_fade` to the burnt
twin reads best AFTER the ink look (≈ 2 s after the flash). `arc_flash { backlit: true }` turns it on by itself.

### E4 — the peak: new `arc_flash` keys
`backlit: true` (the frame white and the window flare go BEHIND the figures; the white holds only at the peak and drains in ≈ 0.6 s so the
ink world shows), `ring: true | { gy?, speed? (1500), flat? (0.3), max? (2600), dust? (true), dome? (true) }` (an expanding ground shock
ring + dust kicked along it + the air dome with a dark refraction band; through a `window` it stays inside the glass), `star: true | { n?,
len? }` (lens-star spikes round the sun), `glass: { panes?: [[tl, tr, br, bl], …], crack?: [[x, y, len?], …], bow? (true), at? (at + 0.2) }`
(with `window`: the panes bow toward the room and wobble, cracks race across at the boom — foley `cp-glass-crack`), `shadows: true | { from?:
[x, y], len? (2.4), alpha? (0.85), actors? }` (each actor's own outline thrown as a long hard black shadow across the floor away from the
light), `rays: true | { k?, len?, floor? }` (the window's light patch on the floor + shafts into the room). `shake` (pass B) is the world-event
shake; `stage.slowmo` works with all of it. Foley `shock-thump` with `ring`.

### E5 — the aftermath: `yard_burn`
`{ type: "yard_burn", fires: [[x, y, w? (160), h? (2.2 w)], …], at? (0), grow?, smoke? (true), embers? (true), hot?: "rails" | [[[x, y],
…], …], cool? (10), grade? (0.32), warm? (0.55), reach? (2.4), wind? (140), seed? }` — tall oil fires on the transformers, heavy smoke columns
(already risen at the cut) lit orange from below, embers, the gantry bars (`"rails"` = plates_meta rails) glowing red-hot and cooling, a warm
firelight round the fires (`warm` multiplies the lit ground orange — the burnt twin is painted by day —, `grade` lifts it) and firelight on
the bodies / darkness pools. Pair with `stage.dark { k: 0.84, auto: true, pool: 1.2 }` on the day-painted `switchyard_burnt`. Foley
`fire-roar`, `metal-cool-tick`.

## Rope styles, phone signal, flashes of other plates, moving shapes (engine passes 3 + 5, 2026-10-21)

(moved here verbatim from the core `H2_SHOT_GUIDE.md` on 2026-12-01.)

**Engine pass 3 (2026-10-21):**
- **Rope styles**: `rope { style: "chain" }` (steel links: a chained gate, a chain across doors) and `style: "hose"` (a black
  rubber hose from a tank tap to a hand).

**Engine pass 5 (2026-10-21):**
- **Phone signal**: `phone_ui { signal: 0..4 | [[t, n], …], notice: { text, at, until? } }` — the bars change on their beat;
  at 0 they grey out and the line under the contact reads "No service"; `notice` puts a grey pill across the chat ("Call
  failed", "Message not sent").
- **Flashes of other plates in one shot**: `stage.flash: [{ at, dur, plate, cam?: { from: [x,y,z], to: [x,y,z] }, look?:
  "memory" }]` — quick cut-ins of other places inside one narration line ("the hooter, the stair, the sale ring, the
  parlour"), plate only (no figures), ≥ 1 s each (no FLASH CUT), the stage underneath carries on.
- **Moving shapes**: `shape { d, …, keys: [[t, { x?, y?, rot?, scale?, alpha? }], …], origin?, ease? }` — a plank swung onto a
  window, a board sliding, a sign falling.

## H2-E042 set pieces — Cold Open optic/bolt-cam, workshop, Iron Beast plow_crush & Bay Bridge pour_off (2026-12-02, opt-in)

Added in `channel/h2/src/stage/99zn_e042a_biker.js`, `99zn_e042b_ironbeast.js`, and `99zn_e042b_bridge.js` (100 % opt-in).

- **Cold Open custom rewind card (`cold_open.card`):**
  In episode frontmatter / `episode.json`, `cold_open.card` (e.g. `"YESTERDAY"`) prints that exact string on the post-cold-open transition card (`overlays.mjs dayCard`, `build.mjs`, `preview.mjs`) instead of computing `"N DAYS EARLIER"`. When omitted, numeric `"N DAY(S) EARLIER"` is unchanged.
- **`sight_hud { style: "green_dot" }`:**
  Opt-in green-dot crossbow optic reticle on `OBJ.sight_hud` (round scope bezel, thin crosshair ticks, glowing neon-green centre dot, drop stadia marks, breath `sway`/`bpm`, `hold` steady windows, `fire` recoil flash).
- **`crossbow_ecu` (Pass E042-C — Cinematic Cold Open Front Down-the-Barrel / Eye ECU & Slow-Mo Trigger Release):**
  - `{ type: "crossbow_ecu", mode: "front", hairColor?, narrow?: [t0, t1], breath?, push?, dur? }` — **cinematic head-on down-the-barrel opening (0:00)**: looking straight past the gleaming 3-blade steel broadhead & wide symmetrical bent steel prod limbs right through the translucent circular glowing green-dot reflex optic lens into the protagonist's narrowing right aiming eye (left off-eye squinted shut, neon-green dot reflected in cornea, genuine foreground-vs-face parallax push-in; auto foley `heartbeat-slow`).
  - `{ type: "crossbow_ecu", mode: "eye", hairColor?, narrow?: [t0, t1], breath?, push?, dur? }` — side-profile extreme close-up of the protagonist narrowing his eye behind the silhouetted crossbow optic tube (auto foley `heartbeat-slow`).
  - `{ type: "crossbow_ecu", mode: "release", at?, fire?, dur? }` — macro diagonal close-up of the gloved finger squeezing the trigger, sear flash, elastic S-wave bowstring whip, curved steel prod limbs snapping forward, 3 concentric Mach compression rings + dust sparks, and the steel bolt launching off the rail (auto foley `rifle-dry-click` + `string-crack`).
- **`bolt_cam` (Cold Open arrow-cam & Pass E042-C `mode: "bullet_time"`):**
  - Default 2-D mode: `{ type: "bolt_cam", from: [x0, y0], to: [x1, y1], at?, dur?, spin? (24), pass?: [{ t, y, s?, color? }] }` (auto foley `arrow-flight`).
  - **Cinematic 3-D bullet-time tracking mode (`mode: "bullet_time"`):**
    `{ type: "bolt_cam", mode: "bullet_time", tight?: true, at? (0), hit (3.3), target?: "<actorKey>", targetHead?: [x, y], dir? (1), spin? (2.6), cars?: [{ p0, p1, y, z, yaw, roll, color }], camTrack? (true), camZoom? (2.55 when tight else 1.48), camPullAt?, camPullDur?, camPullZoom?, stick? (true), wall_pin?: { at?, wall_x, wall_y?, floor_y?, ang? } }`
    True 3-D orbiting chase camera tracking a shaded 8-facet spinning steel bolt (`tight: true` pulls camera ultra-close so the bolt fills ~65 % of frame and zooms aggressively to `2.65×` right into the target's face!) past 3 grounded 3-D wrecked sedans along a 3-D asphalt highway corridor, wiping cleanly into the live stage plate & diving straight into the `target` actor's forehead (`A.J.head.c`) → 2-frame hit-stop + kinetic shockwave star + cartoon dust burst. With `wall_pin`, the bolt drives straight through the head into a concrete wall (etching permanent 8-branch radial spiderweb concrete cracks + tumbling gravel chunks + fine plaster dust, pinning the zombie standing upright in `POSE.wall_pin` while the camera pulls smoothly back to `camPullZoom`); auto foley `airborne-hush`, `arrow-hiss-sky`, `arrow-hit` + `stone-crack-cobbles`, `concrete-grit-trickle`.
- **Biker workshop & highway micro-objects (`99zn_e042a_biker.js`):**
  - `weld_arc`: `{ type: "weld_arc", follow?: "<actor>" | x, y, on: [[t0, t1]], size? }` — intense blue-white welding arc core, flickering glow & cascading golden sparks (auto foley `arc-crackle`).
  - `lathe`: `{ type: "lathe", x, y, s?, run?: [[t0, t1]], tarp?: bool }` — metalworking shop lathe with rotating chuck/spindle & optional dust tarp.
  - `stair_funnel`: `{ type: "stair_funnel", from: [x0, y0], to: [x1, y1], n? (4), shake?: [[t0, t1]] }` — jagged barbed/concertina wire coils strung across a stairwell choke point (auto foley `cp-scrape-metal`).
  - `chalk_bars`: `{ type: "chalk_bars", x, y, s?, color?, draw?: { at, dur } }` — three rough hand-drawn white chalk tally bars drawn sequentially stroke-by-stroke.
  - `ricochet`: `{ type: "ricochet", hits: [{ t, x, y, dir?, size? }] }` — metallic bullet-ricochet spark bursts off car hoods/fenders (auto foley `lk-ricochet`).
- **`guardrail_ramp` (Day 51/55 Bay Bridge wide flush twin-beam steel plank ramp):**
  `{ type: "guardrail_ramp", id?, x, y, s?, face?, view?: "side" | "deck_fwd" | "deck_rev", tail?: [tx, ty], w_px?, tail_w?, len? (4.0), h? (0.55), w? (0.6), built?: 0..1 | [[t, 0..1]], z? }`
  One continuous 60 cm wide solid steel plank formed by two wide corrugated highway W-beam planks bolted **flush edge-to-edge (zero air gap)** over solid cracked concrete wedge blocks & steel cribbing right up to `[x, y - Hpx]` — wide enough for inline motorcycle tyres to ride smoothly up the centre, narrow enough (`60 cm`) to trip one front wheel of an armored pickup (`plunge_off { wheel_trip: true }`). Views: `"side"` (side-3/4 bridge profile with oblique 3-D top steel deck, rolled side flange, bevelled entry apron, 4 splice straps & 8 bolts), `"deck_fwd"` (on-deck perspective from `tail` up to raised lip `[x, y - Hpx]`), `"deck_rev"` (reverse across-chasm view looking into the overhanging steel lip & concrete cribbing). `built` (`0 → 1`): `0..0.28` first wide plank → `0.28..0.52` concrete wedges → `0.52..0.76` second wide plank bolted flush → `0.76..1.0` splice straps & 8 bolts.
- **Pass D — Salvaged guardrail plank & 3-D gunfight concrete cover (`99zv_e042d_cover_ramp.js`):**
  - `guardrail_beam`: `{ type: "guardrail_beam", id?, x, y, len? (3.6), w? (18), rot? (-8), s? (1), color? ("#8f98a3"), at?, until?, go?: { to: [x2, y2], at, dur, rotTo?, ease? }, z? }` — wide 3-D corrugated W-beam steel plank with rolled flanges, dark steel edge thickness & slotted end bolt holes (sortable at `z ?? y`; auto foley `cp-scrape-metal` on `go`).
  - `concrete_pillar`: `{ type: "concrete_pillar", id?, x, y, w? (58), h? (230), d? (30), side? (-1 | 1), top_cap? (true), pedestal? (true), hazard? (false), color? ("#787f87"), s? (1), chips?: [{ t, rx?, ry?, sz? }], at?, until?, z? }` — crisp 3-D two-face toll-island concrete crash pier / column anchored at `[x, y]` (bevelled pedestal, optional diagonal yellow/black `hazard` band, warm floodlit `side: -1` face, form-board joints/tie-rod dots, `top_cap: false` for overhead canopy columns, and `chips` permanent jagged bullet craters + `0.28s` flying concrete spall/dust bursts + auto foley).
  - `concrete_barrier`: `{ type: "concrete_barrier", id?, x, y, len? (175), h? (86), d? (36), yaw? (-12), side? (-1 | 1), hazard? (false), color? ("#7c838b"), s? (1), chips?: [{ t, u?, ry?, sz? }], at?, until?, z? }` — authentic 3-D highway Jersey K-rail concrete barrier angled along `yaw°` (8-vertex inverted-T/trapezoid end-cap profile, flared toe bevel, 2 base drainage/forklift slots, optional `hazard` stripes, and timed `chips` craters + `0.28s` spall bursts + auto foley).
- **Crowd `plow_crush` (Mass Kill #1 — Iron Beast V-plow parting & guardrail pinning):**
  On any zombie crowd: `plow_crush: { vehicle: "<iron_beast id>", band? (4.2 m), wake? (2.2 m), rail_y?: [yTop, yBot], clear_y?: [yMin, yMax], frac? (1), heap?: true }`.
  Pre-samples the V-plow prow across the shot, launches contacted dead outward away from the centreline (`wake` + optional `clear_y` bike lane kept cleanly clear!) into varied air tumbles (`thrown`/`spin`/`fold`/`crumple`) and natural roadside guardrail piles (`drape` heaps + closed eyes). Populates `C._kills`, counts as active action in `action-detail.mjs` / `director-check.mjs`, and emits spaced `hit-blunt` foley events (`H2Stage.E042B.events`).
- **Crowd `pour_off` (Mass Kill #2 — Bay Bridge waterfall cascade into sea):**
  On any running zombie crowd: `pour_off: { lip_x, dir? (1), water_y (960), vx? (155), g? (980), spread_x? (42), over_vehicle?: "<id>", splash?: true, frac? (1) }`.
  Members approaching `lip_x` (optionally vaulting over `over_vehicle`'s hood) launch off the broken concrete edge in tumbling air flails (`airFlail`), submerge cleanly below `water_y`, and trigger sea-foam splash crowns + expanding ripple rings + spaced `splash-small` foley events (`H2Stage.E042B.events`). Populates `C._kills` and counts in `action-detail.mjs` / `director-check.mjs`.

## H2-E043 pass A — a glass wall falling in one sheet (2026-12-04, no motion level, opt-in)
- **`glass_pane { sheet: true }`** `{ quad: [tl, tr, br, bl] (the pane standing; bottom edge on the floor), fall: { at, dur? (0.7), dir? (1 = toward the
  camera) }, floorK? (0.42), color?, cover?: "#hex" (painted over where it stood once it falls), shards? (26) }` — the whole wall tips about its
  bottom edge in ONE sheet, lands flat and shatters: shards spread a little, crumbs bounce and settle, the outline of the fallen sheet stays.
  The crowd-push `glass_pane` (no `sheet`) is unchanged. Foley `cp-glass-crack` + `glass-smash`.

## H2-E043 pass B — the shipyard launch (2026-12-04, no motion level, opt-in)
Module `channel/h2/src/stage/99zq_e043B_1launch.js` (+ one dispatch line in `40a_combat_gunfire.js` crowdKills) and `99zq_e043B_3small.js`
(wood). Every key below is new: a piece / crowd / object without it draws exactly as before. Demo
`episodes/H2-E043_sailor-cruise_zombie/h2/_engine_B/b_launch.json` (+ `b_small.json` B_wood).
- **`plate_piece` key `water`** `{ y | poly, at?, foam? (true), splash? (true), color?, shake? (px) }` — the painted hull cut where it goes
  under the water: `y` = everything below that line is hidden; `poly` = the water region (only the part inside it is hidden — the basin
  beyond the quay; the hull over the slipway stays whole) with the foam line at the poly's top. Foam blobs along the line where the outline
  crosses it inside the water (busier while it moves fast), a big splash column where it first goes in (`H2Stage.E043B.waterTimes(S, id)` =
  `{ tIn, xIn, wy }`), `shake` = a camera shake there (set pieces only — never on blows). Works on top of pass C's `path` / `place`.
- **`plate_piece` key `wash`** `{ at? (default the water entry + 0.15), from: [x, y] (on the water line), dir? (±1), speed? (px/s 300),
  reach? (px 1400), h? (px 46), len? (px 260), over?: [[x, y]…] (the quay edge it spills over), boats?: ["<id>"] | false, color?, foam? }`
  — the displacement wave: a dark hump with a white crest rolling across the basin and dying out over `reach`; where it reaches the `over`
  line a sheet of water and spray slops over the edge and drains, leaving a wet sheen for a few seconds. Boats (`type: "boat"`) within
  `reach` ahead of it (or the ones named) heave as the crest passes: roll + pitch keys are added to the boat at that moment (its own keys
  outside that window are kept).
- **`plate_piece` key `rock`** `[[t0, t1, deg, period?]] | { at, until?, deg? (2), period? (2.6), heave? (px) }` — afloat: rocking about
  the waterline under its middle, dying out by `t1` (plus a small heave). Pass C's `path` with `rot` keys levels the hull first.
- **`plate_piece` key `topple`** `t | { at, dir? (±1, 1 = falls right), dur? (0.55), angle? (84), pivot? ([x, y] in the painted place;
  default its foot corner on the fall side), slide? (px 10: the foot kicked out first), bounce? (6°), dust?, dustColor? }` — a painted thing
  knocked out at its foot (a timber SHORE under a hull, a post): it tips about its foot, slow then fast, clatters flat with a bounce and a
  dust puff; `cover` (the twin without it) shows from `at`. **Shores (Day 51 / 53):** `slipway_night` paints the shores and
  `slipway_night_noshores` is the twin without them → one `plate_piece` per shore cut from the plate with `cover: "slipway_night_noshores"`
  + `topple { at }` on the sledgehammer's contact (`sledge_*` poses on the striker); after the last one the scene can `plate_fade` to the
  twin. No new shore object was needed.
- **Crowd kill `sweep`** `{ sweep: "<plate_piece id>" | { piece }, edge?: [[x, y], [x, y]] (the leading low edge in the PAINTED place;
  default the side of its box facing its travel), pad? (12 px along the edge), band? (px past the edge's low end, 0.35 × its length),
  style? ("crush"), fall? (0.3), fx? (true), bury? (true), under? (true), over? }` — each dead one goes down the moment the moving piece's
  edge reaches its feet (it must stand AHEAD of the edge: the ones already behind it at t 0 are left), flattened and faded out under it;
  the piece sorts in front of the crowd it sweeps (`under: false` = keep the depth sort). Put them on the ways down-slope of the stern.
- **Object key `sweep`** `"<plate_piece id>" | { piece, edge?, pt?: [x, y], under? }` on ANY object (a `generator`, a crate, a painted
  `plate_piece` cut with its own `cover`) — it folds flat and is gone as the edge passes its point (`pt`, else its `x, y` / its box's
  bottom middle). `H2Stage.E043B.sweepTimes(S, id)` = when each one went.
- **Launch recipe (`launch_dusk`, Day 55):** the ferry = a `plate_piece` cut from the plate with `cover: "launch_dusk_empty"`, `path` (stern
  first down the ways — along the ways' slope —, slowing after each drag-chain rip: `H2Stage.E043B.ripTimes`, then levelling with `rot`),
  `water { poly: the basin }`, `wash { from: the stern's entry point, over: the far quay edge, boats: ["tug"] }`, `rock` once afloat,
  `anchors` for the drag chains' shackles; the dead on the ways below the stern `kill: { sweep: "ferry" }`; the painted generator = a
  `plate_piece` with `cover` + `sweep: "ferry"`; drag chains = `drag_chain` (guide/boats.md) over the painted piles. Limits: `point()` /
  `carry` riders do not follow `rock` / `topple` (small angles); without the empty twin as `cover` the painted ferry stays behind as a ghost.

### `fall_through { wood }` — a rotten tread gives way (H2-E043 pass B)
`{ t, fall_through: { wood: true, depth? (px: down to the landing, 0.55 × the figure's height), dur? (free fall), dx? (px), land?
("sit_treat47"; the dead: "crouch"), hurt?: "leg_r" | { at, by } (motion ≥ 47: the injury pass's `hurt` on landing), ground? (the landing's
ground id, or null), hole?: false | { w }, crack? (true), cut? (false: a `sink` cut at the tread line) } }` — a crack under the foot, the
tread breaks (splinters thrown and falling, dust, a jagged dark hole with the broken plank ends sagging down), the figure drops straight
down to the landing and STAYS there (land, then the land pose clutching the leg). The glass / skylight `fall_through` is unchanged (no
`wood` = the old step). OBJ **`wood_break`** `{ x, y (the tread's top), w?, at, crack?, hole?, th?, color? }` = the same break on its own;
with a broken twin plate (`clinic_dawn_broken`) give `hole: false` and `plate_fade` to the twin at the break. Foley: `cp-creak` (the crack),
`cp-crash-wood` (the break), `fall-wood` (the landing) — automatic.

## H2-E043 pass C — lead rope, painted pump lever, bed frame, ladder sway (2026-12-05, no motion level, opt-in)
Module `channel/h2/src/stage/99zr_e043C_2objs.js`. Demo `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_C/c_objs.json`.
- **OBJ `lead_rope`** `{ from: { actor, at? ("neck" | "hand0" | "hand1" | a body point) }, lenM? (2.5 m) | len? (px), color? ("#c9c2a8"), collar?
  (true at the neck: a loop round it), k?, layer? }` — a rope tied round a neck / held in a hand whose free end drags on the floor behind the
  walker: a slack drop from the tie to the floor just behind the feet, then lying along the path he came (it slides after him; standing, the rest
  lies straight back in a lazy S). Sorts with the figures just in front of its walker (`layer: "back"` = behind everything).
  `{ "type": "lead_rope", "id": "lr", "from": { "actor": "ines", "at": "neck" }, "lenM": 2.5 }` (F09: replaces the neck → ankle `chain_line`).
- **`hand_pump` over a PAINTED lever** — keys `painted: "pump"` (reads the shot plate's plates_meta `pump { pivot, tip }`) or `pivot: [x, y]` +
  `tip: [x, y]`; `swing?` (50° down per stroke), `grip?` (0.8: where along the lever the hands hold), `cover?: "#wall colour"` (a strip + a disc
  over the painted lever and its ball, the stage `tint` repeated on it), `w?` (px), `color?`. At rest the code lever lies exactly on the painted
  one; on a stroke it swings down from it; `grip: { obj, hand: "both" }` puts both hands on the grip point. Foley: `lift-jolt-clank` at the
  bottom of each stroke. tender_lobby: the painted lever is high — the hands are at head height at rest, at the chest at the stroke's
  bottom; stand the pumper at x ≈ 1215. `{ "type": "hand_pump", "id": "pump", "x": 1316, "y": 593, "painted": "pump", "grip": 0.6, "cover":
  "#5f7e8c", "paint": false, "squeal": false, "water": false, "strokes": [[2, 99]] }`. Without `painted` / `pivot` the pump draws as before.
- **OBJ `bed_frame`** `{ quad: [[x, y] ×4] (TL, TR, BR, BL where it ends), up?: { at, dur? (0.8), from?: [dx, dy] (px; default [0, 40 % of its
  height]), rot? (deg) }, wire?: [[x, y, t], …], color? ("#7b8389"), mesh?: true, shake?: [[t, dur, amp]] }` — a steel bed frame (tube rim, a
  sagging diamond spring mesh) lifted into place across a doorway; each `wire` is a twisted tie that appears and twists tight at its time
  (foley `wire-twist`; the lift `cp-scrape-metal`). The hands: the actor's poses (`raise_hand`, `boost_high`) / `hands`.
- **`rope_ladder` keys** `sway: [[t, amp], …]` (keyed amplitude: "swings once, then hangs still" = `[[0, 2.2], [1.4, 0.6], [2.6, 0]]`) and
  `foam: false` (no foam ring at its foot). A number `sway` as before.

## Distant zombie hordes (`dead_sea` look v4, 2026-12-05)
Module `channel/h2/src/stage/99z_e042_dead_sea_v4.js`. Active automatically at `motion >= 53` (or at any motion level with `look: "v4"`; pass `look: "legacy"` / `"dots"` for the old pinhead sticks).
- Draws every distant horde figure (`h = 10..48 px`) as a miniature style-v4.1 W01 stick-figure zombie sorted into back-to-front depth bands: round grey-green head (`#8c9b87` / `#7d8d79` / `#95a38e`, `0.24 * h` diameter) with proportional `#0d0f12` outline (`max(1.1, h * 0.065)`) and dark dot eyes facing its travel/target direction (`h >= 14`), `12°–24°` forward-hunched spine, two animated shambling/dragging bent legs (asymmetric limp), two uneven outstretched/clawing arms, and a soft elliptical ground shadow on dry road (`water: true` adds water rings on flooded shots).
- **Scale & lane rules**: always match `size: [farPx, nearPx]` to the plate's true exterior perspective scale (or omit `size` to read `100 * scaleAt(plate, y, x, ground)`), never mix miniature `dead_sea` figures on the same ground plane as full-size `crowd` zombies, and keep `quad` on open asphalt/apron lanes using `holes: [[x, y, r] | [x, y, rx, ry]]` or `avoid: [[[x, y], …]]` around painted vehicles, pumps, or piers.

## H2-E045 pass A — church bell, rope, wicket peep (2026-12-05, no motion level, opt-in)
Module `channel/h2/src/stage/99zu_e045a_2bell.js` (new object types / step keys only).
- OBJ `church_bell { id, x, y (the headstock axle = pivot), size? (px across the mouth; 0.6 of a figure at y), face? (1: wheel + rope on the
  right | -1), swing: [[t0, t1]…], rate? (strokes/s, 0.5), amp? (deg, 150 = full-circle ringing | 40 = a chime), falter?: [[t0, t1]] (dips
  to 45 %, loses its beat), stop?: t (dies out over ≈ 2 s, then hangs dead), frame?: true, wheel?: true, rope?: { y, x?, len? (60) } | false,
  rings?: true, color? ("#b07d3a"), cover?: [[x, y]…] + coverColor? (hide the painted still bell), sound?: false }` — swings with momentum
  (builds over ≈ 2.4 strokes, decays after the end), the clapper lags and strikes at each swing end (rings + foley `e45-bell-toll`), the wheel
  turns with it and feeds the rope. `{ "type": "church_bell", "id": "b1", "x": 960, "y": 300, "swing": [[0.5, 6]], "rope": { "y": 820 } }`.
- step `bell_pull: "<bell id>" | { obj, until?, hand? }` — the ringer hauls the rope (cycle `bell_pull45` in step with the bell: hands on the
  sally, pulled to the hip, riding back up, up on the toes); `until` = the bell's end / stop + 1 s. Stand the ringer on the rope's fall line.
- OBJ `rope_free { x, y (top), len (px), swing?: [[t, deg]…], period? (2.4), stop?: { at, by?: "<actor>", hand? (1) }, wrist?: { actor,
  hand? (1), at? (0) }, sally?: true, color? }` — a bell rope still swinging after the bell stopped; `stop.by` = that actor's hand reaches the
  rope's end and stills it; `wrist` = the end tied round a wrist (drawn to the hand with a loop) — e.g. a lying figure's.
- OBJ `peep_view { box: [x0, y0, x1, y1], shape?: "grille" | "slot" | "rect", bars?: { n (5), dir: "v" | "h" | "grid", w (12) } | false,
  rim? ("#4b3b26"), open?: [[t, 0..1]] (a shutter slides over it; 1 = open), sway? (px, 4), at?, until? }` — POV through the wicket grille:
  the door fills the frame round the opening (always in front), iron bars + rivets, the visitors seen through. Stage the visitors normally.
- **H2-E045 pass D (2026-12-06) — a PAINTED bell that swings.** A flat `cover` polygon next to a code bell reads as two bells (the code
  bell's shape never matches a painting). On a plate with a painted bell:
  - `art: { poly: [[x, y]…] (the painted bell's outline: crown, body, lip, clapper; stage px), plate? (default the shot's plate), rope?: [x, y]
    (where the painted rope leaves the clapper) }` — the painting itself is cut out and swings about `x, y` (put them on the crown, where the
    straps hold it); the code bell and clapper are not drawn; the sound rings start at the painted lip.
  - `cover: "<twin>" | { plate, poly? }` — a plate twin painted WITHOUT the bell (and its rope) under everything in the back layer, so the
    swinging bell never shows the still one behind it (same as `suspension_bridge` cover; build / preview ship it). Keep `amp` a chime
    (20–30°) unless the twin is clean. The flat `cover: [[x, y]…]` + `coverColor` stays for a tiny bell in a dark bell-cote.
  - `wheel: false` → the rope is tied to the clapper (`art.rope` or the code clapper) and swings with the bell down to the sally; the rope
    is at most `rope.w` px wide (6; a 400 px bell used to draw a 14 px cream pole); `rope.color` (e.g. `"#7a5236"`, the painted rope's brown).
  - `rope.y` = the sally's REST height: put it at the ringer's chest (feet y − 0.65 × figure height), never at the head — `bell_pull` lifts
    the hands to it and the arms vanish behind the head.
  Demo `episodes/H2-E045_parish-priest-shrine_zombie/h2/_engine_D/d_bell.json` (bell_chamber_dusk + the interim twin `bell_chamber_dusk_nobell`).
- **H2-E045 pass E (2026-12-06):** the `cover` twin and the swinging `art` take the shot's `tint` like a cut-out occluder (they sit in the SVG
  above the tint layer — under a sunset tint they read as a pale smear round the bell and a pale strip down the rope line). The twin
  `bell_chamber_dusk_nobell` is now an AI repaint (h2-plates `base`) used ONLY inside the cover polygon, the base plate everywhere else
  (`_engine_E/bell_twin_E.py`: the repaint also dropped the oak frame). Bridge chapel: the painted rope is erased from `bridge_chapel` /
  `bridge_chapel_gone` (texture clone, `_engine_E/rope_erase.py`) — the code rope is the only rope; with `bell_pull` it ends in the hands.
- **`rope.fade: { y, len? (36) }`** (H2-E045 pass F, 2026-12-06, any level, opt-in): the rope comes out of a dark vault / ceiling hole at
  stage y `y` — hidden above it, fading in over `len` px (a luminance mask on the rope's ink + colour strokes; the sally is untouched). Use
  it wherever the rope's top would otherwise stop dead at a painted edge (look3 45:26: the bridge chapel's rope ended at the arch apex and
  read as hanging from mid-air). Bridge chapel: `"rope": { "y": 705, "x": 1483, "len": 60, "fade": { "y": 600, "len": 56 } }` — the plates
  `bridge_chapel` / `bridge_chapel_gone` carry a soft vault shadow in the top of the porch arch for it (`_engine_F/vault_shade.py`). Demo
  `h2/_engine_F/f_rope.json`.

## H2-E045 pass A — procession candles, wheelchairs (2026-12-05, no motion level, opt-in)
Module `channel/h2/src/stage/99zu_e045a_3crowd.js`.
- crowd_sea key `candles: true | { color? ("#ffcf5a"), shield? (true), glow? (0.22), share? (1), drop?: { at, share? (0.6), spread? (s, 1.2:
  front rows first) } }` — every member holds a small flame at chin height (raised when it panics); `drop` = the candles fall to the flags and
  gutter out over ≈ 4 s (foley `e45-candle-drop`). Pair `drop.at` with the sea's `panic` keys.
- crowd key `hold: "candle" | "phone" | <prop> | { type, share? (1), drop?: t | true (= the crowd's first panic / run phase), plain? }` — each
  member (the share) carries the prop (`candle` = `procession_candle`; `plain: true` = the old pink candle); dropped ones lie lit and gutter out.
  `"hold": { "type": "candle", "drop": true }`.
- OBJ `candle_field { quad: [farL, farR, nearR, nearL], rows? (16), per? (60), size?: [far, near] (px; 0.09 of a figure), lit?: true | false |
  [[t0, t1]], burnt?: true (white stubs in grey shields, many lying over), shields? (true), seed? }` — the carpet of vigil candles / stubs.
  H2-E045 pass E: a burnt-out field (`burnt` / `lit: false`) = low melted wax stubs on pale puddles, shields lying crumpled flat, thin
  low-contrast edges (the standing grey shield round each white stub read as hundreds of tiny white boxes, look2 10:11).
  H2-E045 pass F (motion ≥ 55): a burnt field draws SOOTED VOTIVES — squat dark glass cups with a dark rim ellipse, toppled ones lying
  dark, dropped paper shields muted with no edge, a faint dark puddle; nothing white (the cream stubs / white lying candles still read as
  tiny white boxes on pale stone at 10:11, next to the plate's own painted dark votive rings, which this matches).
- OBJ `wheelchair { id, x, y, face? (1), rider?: "<actor>" (rides it, pose sit_chair), by?: "<actor>" (pusher snapped behind, hands on the
  handles, walks every move), moves: [{ at, dur, to: [x, y], ease? }], jam?: [[t0, t1]] (judders in the crush), grab?: { at, by?, pull? (26),
  dur? (0.5) } (yanked back by a dead one's hands), tip?: { at, dir? (1 | -1), dur? (0.5) } (an EMPTY chair only), scale?, color? }` — foley
  `cart-roll` / `cart-rattle`. `{ "type": "wheelchair", "id": "w1", "x": 520, "y": 900, "rider": "r1", "by": "agathe", "moves": [{ "at": 0.5, "dur": 3.5, "to": [980, 900] }] }`.

## H2-E045 pass B — the Pilgrims' Bridge, the crowd sea in a fire / on a curved band (2026-12-05, no motion level, opt-in)
Modules `channel/h2/src/stage/99t_e045b_1bridge.js` (bridge), `99t_e045b_2sea.js` (crowd_sea keys), `99t_e045b_9events.js` (foley). Demos
`episodes/H2-E045_parish-priest-shrine_zombie/h2/_engine_B/b_bridge.json` (cameras V and U), `b_sea.json` (fire kill, curved band).

**`suspension_bridge`** — a footbridge of steel cables + planks over a gorge: towers at both ends, two main cables sagging between them,
hangers down to the deck edges, a plank deck with a dark side face. `{ type: "suspension_bridge", id, near: [[xL, yL], [xR, yR]] (the deck's
two edges at the near anchor, stage px), far: [[xL, yL], [xR, yR]] (at the far anchor), len? (m, 80), width? (m, 2), mpx? (px per metre at
the near end; default the plate scale there when the plate has a ground, else near width ÷ width — GIVE IT on a gorge plate: ≈ a 1.75 m
figure's px height ÷ 1.75), depth? (far ÷ near distance; default near width ÷ far width — perspective-correct planks, hangers, sag),
towers?: false | { h (m, 4.5) }, low? (m, 1.1: the cables' height above the deck mid-span), hang? (m, 2.5), planks? (m, 0.6), sag? (m, 1.2
at rest), loadSag? (m, 2.4 more when full), load?: 0..1 | [[t, v]] (default 0.5 when anything rides it), sway?: m | [[t, m]] (0.25 + 0.2 ×
load), period? (s, 3.2), snap?: [{ at, side: "L" | "R", u? (0.02: where along the cable it parts, 0 = near tower) }], roll? (deg, 70), fall?:
t (default = the second snap), gorge? (y, 1180), cover?: "<plate>" | { plate, poly? }, color?, steel?, railsFront?: true }`.
- Before any snap it sways (mid-span most, a second harmonic), bobs and sags with the load. A **snap**: white flash + sparks where the
  cable parts, the snapped cable whips (a damped wave running along it) and drops slack with the deck edge, the deck ROLLS toward that
  side about the intact cable (70°, the ends held by the abutments, a small wobble). The **fall** (or the second snap): the other cable
  goes too and the span drops — the middle first, the ends tear free ≈ 1.1–2.5 s later — out of the frame below `gorge` (cut there).
- **Riders**: a real crowd `on: "<bridge id>"` (stands / walks where placed: give `s`, the gorge plate has no ground there), a
  **`crowd_sea` `ride: "<bridge id>"`** (NOT `on` — every object's `on` is its visibility window) with its `quad` = the deck (far edge first:
  `[far L, far R, near R, near L]`) — the packed 400 = `rows: 120, rowGap: 0.06, per: 6` and an all-dead sea `dead: { at: -9, speed: 99,
  share: 1, down: 0 }`; an actor `ride: "<bridge id>", seat: u | "deck:u" | { u, w (m from the centre) } | [[t, u], …]`. Each one moves with
  the deck point under its feet (sway, sag, roll — real figures tilt with it), slides to the low side once the deck under it passes
  18–32° of roll, goes over the edge, falls tumbling (real figures; the sea's tiny ones fall upright) and vanishes below `gorge`; whoever is
  still on it goes down with the fall. Near the abutments the roll is small: the dead there hold on until the fall.
- **Cover**: `cover: "<empty-gorge twin>"` draws that plate under everything in the back layer (`poly` = only there), so the painted
  bridge is replaced by the code one in every shot that names the object; without a twin, draw it over the painted bridge (match `near` /
  `far`, `sag`, `low` to the painting) or use the twin as the shot's plate. preview.mjs / build.mjs ship the cover plate.
- **Takes**: `fuse-takes.mjs` keeps ONE bridge per id across a Master Take (no take cut for it): its `snap[].at`, `fall`, `sway` / `load`
  keys move to the take clock, a later shot's copy joins the first (per side the earliest snap, the earliest fall, keys appended). Write
  the bridge with the same id in every shot on the plate; a shot after a snap restates it with a time before its own start (`snap: [{ at:
  -2, side: "L" }]` = it already went) — the fused take keeps the real time, a cut (unfused) shot opens with the deck already rolled.
- Camera V (the bridge running away across the frame): `near` = the north end's two deck corners big on one side, `far` small across the
  gorge. Camera U (along it from the south end): `near` wide at the bottom, `far` small up the frame (a gate of two posts at the near end).
- Points: `point(name)` `near` / `far` / `mid` / `deck:0.4` (for ropes, cameras). `H2Stage.E045B.bridge` = `{ geo, state, move, snaps,
  fallAt, deckPt, cablePt }`.

**`crowd_sea` `kill: { fire }`** — the packed far dead in a fire drop in rows as the front passes: `kill: { fire: "<fuel_sheet | path_fire
id>" | [ids], front?: { from: [x, y], speed (px/s, 220), at, persp? (0.45) } (a front without a sheet), frac? (1), flame? (true: a small
flame flick as each one sinks), heap? (true: a dark burnt band where they fell), embers? (true), sink? (0.5 s) }` — each member's time =
when the sheet's fire reaches its feet (`OBJ.fuel_sheet.ignAt`; a `path_fire` = all its sheets); members never on the sheet live. Day 27
candle chapels: the wax = `fuel_sheet` over the chapels' floor (`alpha` low, `sheen: false`, `ignite { at, from: <the grate>, speed }`), the
near rows real crowds with `kill: { fire }`, the far ones this sea. `H2Stage.E045B.seaFireTimes(S, o)`.

**`crowd_sea` `band: { path: [[x, y], …] (FAR end first), w: px | [far px, near px] }`** — the members laid on a curved band (the Day 0 crowd
surging up the two curving ramps: one sea per ramp) instead of the straight quad; `quad` may be left out (made from the band's ends;
`size` still sets the far / near figure heights). Surge, panic, dead, kill and ride work on the laid-out positions.

**Thrown candle into wax (checked, no new code)**: `throw: { style: "lob", to: [x, y], prop: "candle", end: "land", rest: [x, y], flight:
0.7 }` on the thrower + a small `fire { x, y, w: 6, h: 10, at: <landing>, until: <catch> }` at the rest spot ("it just burns a moment") +
the wax `fuel_sheet` with `ignite: { at: <landing + 1–1.5 s>, from: <rest spot>, speed: 40–80 (slow, then it runs) }`. Demo
`h2/_engine_B/b_candle.json`.

## Top-down fire (H2-E045 pass I, 2026-12-07, no motion level, opt-in)
Module `channel/h2/src/stage/99zy_e045i_topfire.js`. Demo `episodes/H2-E045_parish-priest-shrine_zombie/h2/_engine_I/i_topfire.json`
(Day 27 MK1 seen from the bell chamber: sh_s4_064 / 065 / 069 on `tower_down_dusk`). The old `fuel_sheet` / `path_fire` flames are rows
of upright tongues for a side / three-quarter camera; from straight above they read as scattered flame stickers. For a plan-view plate
(`plates_meta.topdown`, a camera looking down from a tower, a roof, a drone) write the fire with **`view: "top"`**:

- **`fuel_sheet { …, view: "top", top?: { … } }`** and **`path_fire { …, view: "top", top?: { … } }`** (every path sheet of it; same
  `paths` / `width` / `from` / `at` / `speed` / `h`) — the wet film stays as before; the fire is drawn in plan view: a **continuous
  burning bed** of overlapping cells, each lit when the front reaches it (flare ≈ 0.25 s, roar, then down to `low` over `burn` s), **flame
  tongues seen from above** (lobed radial flicker: a hot white-yellow core, orange, a red-orange body and a **dark-red rim** round the
  sheet's outside edge), the **bright advancing front** (white-hot cells at the front), **char** spreading behind it with glowing specks,
  a **glow** spilling onto the floor round the fire (screen-blended, blurred), the **walls** you name lit by it, **embers** spiralling up
  and out, and **smoke puffs** that grow, drift and thin as they rise toward the lens.
- `ignite.edge: [[x, y], …]` (fuel_sheet, view top) — the front starts along that line (the wax lit along a wall) instead of the point
  `ignite.from`. `persp` defaults to **1** in view top (the spread is not foreshortened); `ignAt` follows both, so every crowd / crowd_sea
  `kill: { fire }` stays in step with the drawn front.
- `top` keys (all optional): `size` (1.3: cell radius × the figure height × 0.42 × `ignite.h`), `r` (px: a fixed cell radius instead),
  `gap` (1.0: cell spacing ÷ radius), `max` (420 cells a sheet), `ragged` (0.18 s: jitter of the front), `low` (0.5), `burn` (s, `ignite.burn`
  or 5), `lean` ([0, −0.3]: tongue lean in cell radii, up the frame = away from a camera tilted forward), `wind` (number or [x, y]: extra
  lean; default from `ignite.wind`), `flicker` (1), `flames` ("under" = the tongues lie under the crowd seas so the burning bodies read
  on the bed — default; "over" = sorted with the figures, over them, under a near occluder), `under: false` (do not move the floor layer
  under the crowd seas), `glow` (false = off), `glowAlpha` (0.8), `spill` (px blur, 1.4 × cell radius), `walls` ([[poly], …]: cliff
  faces / walls lit by the fire, light falling off with distance), `wallAlpha` (0.5), `wallSpill` (px), `smoke` (default `ignite.smoke`;
  `{ n, dens (0.5), life (3.4 s), grow (2.4), wind [x, y] px/s, color, under }` or false), `embers` (false | a count), colours `bed`,
  `char`, `rim`, `outer`, `mid`, `core`, `glowColor`, `wallColor`, `z` (the flame / smoke band's sort depth, default the sheet's bottom).
- **`crowd_sea` in a top fire** (automatic when its `kill.fire` names a view-top sheet; `view: "top"` or `kill.top: true` forces it,
  `kill.top: false` keeps the old sink) — each member caught by the front **slumps** (knees give, 0.25 s), **tips over sideways**
  (72–98°, accelerating, a small bounce) and **lies where it fell** with eyes closed, arms flung out, a flame of its own licking over the
  torso for ≈ 2.5 s, sooting darker in three steps. Nobody vanishes (the old kill sank them a few px and removed them, which reads as a
  pop from above); a surging member falls where the surge had carried it. Cartoon, never gory.
- Smoke: give `smoke: false` on the sheet when a `smoke_path` already carries the column (065 / 069), or a light `top.smoke: { n: 18,
  dens: 0.4 }` when nothing else smokes (064).
- Cost: one path per layer (bed, char, rim, outer, mid, core, hot, embers) + ≤ 34 smoke circles + one blurred glow per sheet, like the
  side-view fire; the fallen bodies are ≈ 20 paths per sea.

```json
{ "type": "path_fire", "id": "edge", "view": "top",
  "top": { "smoke": { "n": 18, "dens": 0.4 }, "walls": [[[1140, 260], [1330, 260], [1330, 830], [1140, 830]]] },
  "paths": [[[700, 800], [697, 560], [693, 300]], [[730, 772], [1125, 772]], [[742, 595], [1125, 595]], [[756, 431], [1090, 431]]],
  "width": 4.6, "from": [700, 800], "at": -0.9, "speed": 260, "h": 1.05, "smoke": false, "burnt": true }
```
`H2Stage.E045I.topOf(o, S)` = the resolved `top` options of a sheet (null = side view).

## suspension_bridge riders (H2-E045 pass C, 2026-12-06, no motion level, opt-in)
Module `channel/h2/src/stage/99zv_e045c_1bridge.js` (wraps `OBJ.suspension_bridge.seat`); demo `episodes/H2-E045_parish-priest-shrine_zombie/h2/_engine_C/c_bridge.json`.
- **Drawn towers (H2-E045 pass F, 2026-12-06, motion ≥ 55):** the towers were flat grey code boxes (look3 45:26–45:51). At m55 each post is
  weathered timber — a lit front face + a darker side face, a cap block, two grain lines, an iron band under the top — and the cross beam has
  a shadowed underside; ink scales with the bridge (`lw`). Same geometry as before (`towers.h`), older shots unchanged (module
  `99t_e045b_1bridge.js`, `tw55Make` / `tw55Draw`).
- **Fix (every bridge shot):** a rider gone below the gorge used to return a NaN seat — its NaN sort depth scrambled the whole actor layer, so an
  actor listed before the riders could sort under a plate occluder and vanish (MK2 sh_s9_023 / 024: Ilse). A gone rider now sorts at the back
  (z −1e6). The seat's deck point is handed to the fall exactly (no screen-point inverse any more: on a long thin deck seen end-on that inverse
  diverged and the rider fell as NaN — gone mid-air, a crowd rider at 0,0); the pass-B `invert` is grid-seeded for the crowd riders.
- **Keyed seats with a sideways offset:** `seat: [[t, u, w], …]` (w = m across the deck from its centre line, + toward the deck's R edge; an entry
  without w keeps the last) or `seat: { u: u | [[t, u], …], w: m | [[t, w], …] }` — runners spread across the deck instead of single file.
  `{ "who": "dead@hiker", "key": "f1", "ride": "pb", "seat": [[0, 0.5, -0.7], [3.2, 0.12]], "do": [{ "t": 0, "cycle": { "name": "run" } }] }`.
  The old forms (`u`, `"deck:u"`, `{ u, w }`, `[[t, u]]`) draw as before.
- **`alight` off the deck:** a rider's step `{ t, alight: { to?: [x, y] | "<plates_meta spot>", gait? ("walk"), dur?, pose? } }` (no `vehicle`, or
  `vehicle` = the bridge id) — run the seat to the deck end (u 0 / 1) by `t`; at `t` the ride ends (rideOn clipped), his ground x / y become that
  deck point and he walks / runs to `to` (default 0.8 m past the nearer deck end); a cycle before it ends in `pose` ("stand"). board-check counts
  it (no LEFT). `{ "t": 2.0, "alight": { "gait": "run", "to": [960, 900] } }`.

## H2-E044 pass A — stairwell / ash `well_drop`, floor stretchers, mattress target, 1942 bronze plaque (2026-12-06, no motion level, opt-in)
Module `channel/h2/src/stage/99zv_e044a_steps.js`.
- **OBJ `well_drop`** `{ id?, prop: "<prop>" | { type, … }, from: [x, y], to: [x, y], at, dur? (1.6), s0?, s1? (0.18), spin? (420), railHit?: number | bool, puff?: "ash" | "smoke" | false, vanish?: bool }` — spinning perspective-shrinking drop (`s0 → s1` under gravity) for deep stairwells and multi-storey drops. `railHit: 0.28` (or `true`) adds a stair-rail clang deflection + sparks + `grate-clang` foley mid-fall; `puff: "ash"` raises a dark charcoal soot plume and leaves the tiny prop lying in the ash (`vanish: false`), while `puff: "smoke"` swallows the prop into smoke (`vanish: true`).
- **OBJ `stretcher_floor`** `{ id?, x, y, s?, face? (1 | -1), angle? (0), rider?: "<actor>", blanket?: color | false ("#4b535d"), pillow?: color | false, color? ("#5e6b54"), pole? ("#8a9198") }` — static collapsible canvas-and-pole floor stretcher on stirrup feet; automatically seats `rider` supine (`lie_back`, tired expression) between the back pole/pillow and the front pole/blanket cover (`sh_s3_088`).
- **OBJ `mattress_roll`** `{ id?, x, y, s?, face?, hits?: [t…] }` — strapped upright shelter mattress drill target with chalked X, rocking & puffing dust on jabs (see `fights-combat.md` "H2-E044 pass A").
- **OBJ `plaque`** `{ id?, x?, y?, w? (360), h? (150), quad?: [tl, tr, br, bl], lines: string | string[], color? ("#364b3f"), rim? ("#587363"), textColor? ("#c3d4c7"), rivets?: bool, verdigris?: bool }` — bevelled green-patinated 1942 cast-bronze shelter plaque (`Public Shelter No. 2 / 1942`), flat or homography-mapped to a measured `quad`.

## H2-E044 pass B — ice rink V-fold (`roof_fold`), `horn_panel`, `trench_fire` & `brick_breach` (2026-12-06, opt-in)
Modules `channel/h2/src/stage/99zw_e044b_{2rink,3fire,6breach_train}.js`; `fuse-takes.mjs` merges `roof_fold`, `horn_panel`, `trench_fire`, `brick_breach`, `bunk_gate` and `crowd_sea` cleanly across multi-shot takes.

- **Mass Kill #2 — Kellside Ice Rink (`roof_fold` `sag` + `v_fold` + `horn`, `crowd_sea.kill.under`, `OBJ.horn_panel`):**
  - **`roof_fold` opt-in keys (`sag`, `v_fold`, `horn`, `cover`, `settle`, `settled`):**
    `{ "type": "roof_fold", "id": "rink_roof", "at": 1.35 (99 before collapse), "settled"?: bool (post-collapse resting V-heap + lingering snow dust `dust` s, no drop/shake/foley), "sag"?: 22 | [[0, 20], [3.5, 34]] (bowed open steel Pratt-truss chords + diagonals creaking overhead before `at` — no indoor snow shown until roof opens), "v_fold": { "left": [[x0,y0],[x1,y1],[x2,y2],[x3,y3]], "right": [[x0,y0],[x1,y1],[x2,y2],[x3,y3]], "hinge_x"?: 960, "land_y"?: 805, "land"?: [y0, y1], "hold"?: 0.30, "fall"?: 0.68, "snow"?: true, "snowColor"?: "#eef3f8" }, "horn"?: { "x": 960, "y": 292, "w"?: 82, "h"?: 46, "on"?: [[0.1, 1.55]] | true, "buryAt"?: 1.62, "wireTo"?: [1560, 410] }, "cover"?: "<plate>" | { "plate", "poly"?, "feather"?: 36 }, "settle"?: "<plate>" | { "plate", "at"?, "dur"? } }`
    Single wide-span mid-roof V-hinge fold (no columns): open bowed steel trusses sag (`sag`), snap at the centre splice (`at`), fold down in a single V-hinge (`v_fold`) dumping heavy rain-soaked grey-white snow slabs + sculpted V-wing snow-and-steel heap + soft radial snow-mist billows + `fx.shake`, while the centre-ice scoreboard/goal `horn` rides `sag` down into the V-trough and muffles out over `0.45 s` at `buryAt`. Exposes `point("sag" | "mid" | "hinge" | "horn")` for `laser_measure`. Set `"settled": true` on subsequent shots after collapse so the roof stays collapsed.
  - **`crowd_sea` & `crowd` `kill: { under: "<roof_fold id>" }` (+ `shape: "ellipse"`):**
    `{ "type": "crowd_sea", "id": "rink_sea", "shape"?: "ellipse" (organic radial ellipse instead of rectangular grid), "quad": [[520,560],[1410,560],[1580,825],[360,825]], "count": 380, "size": [26, 66], "kill": { "under": "rink_roof", "pad"?: 28, "at"?: 1.75, "dur"?: 0.55, "frac"?: 1, "sink"?: 0.38, "snow"?: true } }` — crushes all `crowd_sea` (and foreground `crowd`) members inside the `v_fold` footprint as the V-hinge hits the ice, burying fallen bodies under wet snow mounds.
  - **OBJ `horn_panel`:**
    `{ "type": "horn_panel", "id"?: "hp", "x": 1110, "y": 575, "s"?: 1.15, "battery"?: [1020, 690] | true, "wire"?: [720, 260] | true, "switchAt"?: 1.0, "on"?: bool, "by"?: "<actor>", "hand"?: "R" | "L" }` — glass-booth goal-horn switch box wired to a heavy 12 V ice-resurfacer battery with red/black jumper clamps (`switchAt` flips toggle + red LED + terminal spark; `by` reaches to flip it).

- **Mass Kill #1 — Escalator Trench Fire (`OBJ.trench_fire` + `crowd` / `crowd_sea` `kill: { fire }`):**
  `{ "type": "trench_fire", "id": "esc_fire", "quad": [[nearLx, nearLy], [nearRx, nearRy], [farRx, farRy], [farLx, farLy]] (NEAR/bottom end of shaft first -> FAR/top arch last), "at"?: 0.1, "delay"?: 0.7 (road-flare sputter on wooden steps before trench effect catches), "runDur"?: 2.2 (accelerating Coanda flashover `u ~ tau^1.65` up the 30 deg wooden trench), "rows"?: 24, "h"?: 1.1, "flare"?: [x, y] | true, "topBlast"?: true | { "x", "y", "w", "h" } (ticket-hall mouth fireball), "draft"?: true (inrush air streaks + orange floor glare), "twin"?: "<lit plate>" | { "plate", "at"?, "dur"? }, "smoke"?: true, "padAcross"?: 0.22 }`
  Exposes `OBJ.trench_fire.ignAt(o, x, y)` and wires directly into both `crowd` `kill: { "fire": "esc_fire" }` and `crowd_sea` `kill: { "fire": "esc_fire", "dur"?: 1.15 }` so ~400 packed zombies ignite and collapse row-by-row as the flame front overtakes their shaft depth (cartoon silhouette drop + dust puff, never gore).

- **Brick Infill Breach (`OBJ.brick_breach` — `sh_s4_067–068`):**
  `{ "type": "brick_breach", "id": "nt_hole", "quad": [[tlx, tly], [trx, try], [brx, bry], [blx, bly]] (doorway opening INSIDE the brick wall below the intact masonry arch), "hits"?: [0.45, 1.25, 2.05] (pickaxe mortar puffs + stepped cracks), "firstBrick"?: 2.25 (one brick tumbles inward into black void), "openAt"?: 0.85 (14 bricks tumble inward/downward opening dark crawl hole framed by ragged stepped courses + floor rubble), "holePlate"?: "north_tube_west_hole", "rubble"?: true, "brickColor"?, "mortarColor"? }`
  Pair with Pass A `pickaxe` strikes and step `pass_hole` to duck cleanly through the opened void while keeping the arch overhead 100 % intact.
