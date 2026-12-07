# Barricade pass (motion 46)

Owner 2026-11-23 asked whether the engine should get better barricades and the dead's arms through gaps, and approved a pass. Barricade
scenes are in almost every zombie story, but before this pass the engine only had one-off pieces built for one episode each:
`door_hands` (arms through a door slit, H2-E030), the stair `barricade` heap (H2-E032), `door_rack` (H2-E035), `porthole` (H2-E035),
`grille` (H2-E029). This pass adds ONE generic kit on top of them (they still draw exactly as before):

| The line | Build it with |
|---|---|
| "Arms through the gap / between the boards / through the bars / under the door / over the wall / through the car window" | `gap_arms` (below), one per opening |
| "A face pressed into the gap", "you stab it through the bars" | `gap_arms` `faces` (code heads) or `actors` (real dead standing behind: drawn only inside the gap, strike them as usual) |
| "It grabs Leo's wrist / collar / backpack and pulls" | `gap_arms` `grab` (the victim's steps are written for him; `by`: an ally pulls him free) |
| "You hack at the arm", "the hand drops to the floor" | actor step `hit_arm` (+ `chop: true`) — or `gap_arms` `hits` |
| "You nail boards over the window" | `boards` with `by: "<actor>"` (each board held up + hammered, poses built for its height) |
| "You shove the wardrobe across the door", "the two of you carry the table over" | `furniture` + `moves[].by` (push) / `pair_carry` with a furniture `load` |
| "A chair jammed under the handle" | `furniture` `kind: "chair"` + `tilt` (+ pose `wedge46` for the one jamming it) |
| "The door bangs, a finger's width each time, the wardrobe skids, the boards crack" | `assault` (the conductor: writes the keys onto the door / furniture / boards / door_rack / barricade) |
| "You put your back against the door" | poses `brace_back46` / `brace_shoulder46` / `brace_low46` + `assault.brace` |
| "The door gives — arms everywhere", "the whole barricade comes down" | `assault.breach` / `assault.collapse` |

Engine: `channel/h2/src/rig/99f_barricade46.js` (poses) + `channel/h2/src/stage/99r_barricade46.js` (OBJ `gap_arms` / `boards` /
`furniture` / `assault`, mount hook `barricade46`, the pair_carry furniture loads, `H2Stage.B46` for the tools). One line in
`30_shot_runtime.js` (`S.m46`). Demos (engine check, not the video): `episodes/H2-E018_teacher_zombie/h2/_demo/barricade46_gaps.json`
(bars + a stab through them, a grab + ally + chop, a door slit + hands under the door, a hole in a wall + a wall top, a car window),
`barricade46_boards.json` (nailing a doorway shut, then the assault on the boards), `barricade46_furniture.json` (every kind, a push, a
pair carry, a chair tilting), `barricade46_assault.json` (a door barricaded with furniture, a bracer, hits, breach, collapse); previews
`node pipeline/h2/preview.mjs episodes/H2-E018_teacher_zombie --file h2/_demo/barricade46_<name>.json --tag b46_<name>`. Regress set
`m46_check`.

Everything NEW (objects, keys, steps, poses) works at any motion level. Only the automatic parts wait for **motion 46** (h2/cast.json
`motion: 46` — h2-init writes it — or a shot's `stage.motion: 46`):
- an arm by a written blow jerks back by itself: any `strike` whose contact lands within ≈ 22 units of an arm's hand (a blow at a dead one
  standing at the gap, a swing that passes the arms) — no `hits` to write;
- the dead named in `gap_arms.actors` own the arms whose roots are nearest them: when one is killed, its arms go limp and slide back in;
- an actor in a brace pose (`brace_back46` / `brace_shoulder46` / `brace_low46`) by an `assault` door jolts with every hit without being
  named in `brace`.

Cartoon, never gory: a chopped arm is a dry dust puff, the forearm and hand drop and lie still, the stump pulls back. No blood, ever.
Occlusion stays the rule for PAINTED furniture (plate cut-outs); the code furniture, boards and arms sort with the actors by their floor y.

## `gap_arms` — the dead's arms (and faces) through any gap

```json
{ "type": "gap_arms", "id": "g1", "shape": "bars", "box": [1000, 155, 1680, 905], "xs": [1019, 1064, 1109], "n": 6, "at": 0.3, "actors": ["z1", "z2"] }
```

Keys (any shape): `id` (needed for `grab` / `hit_arm`), `shape`, `n` (arms: 3 slit / hole / car window, 5 bars / boards, 4 under, 10 over),
`at` (the arms push out, each a little after the other), `until`, `side` (±1: which way they reach across the screen; default each arm
its own), `toward: [dx, dy]` (a screen direction they reach in — a door on a side wall: `[1, 0.3]`), `reach` (units, 34), `color`
(grey-green hands `#a9b8a3`), `s` (figure px per unit; default the plate scale at the gap's floor — give it, or `floor`, for a window high
on a wall; `[s_a, s_b]` = along the root line, a wall top running into the distance), `floor` (stage y of the floor the dead stand on),
`seed`, `z`, `pull: t` (all yanked back in for good — a slam, a kick), `pulls: [[t0, t1]]` (driven back in, out again after t1),
`arms: [{ gap?, u?, len?, ang?, at?, until?, of? }]` (per-arm overrides: which opening, where along it 0..1, its owner actor),
`dark: true | "#colour"` (fill the openings dark — the inside of a hole; a hole gets it by default), `rim` (the hole's rim colour).

| `shape` | geometry | what you see |
|---|---|---|
| `slit` | `doors: ["<plates_meta door>", "<door>"?]` (the leaves' moving edges; their `hinge` / `slidedoor` objects open them) or `x, y` (floor), `h`, `w: px \| [[t, px]]` | `door_hands` (which stays as it was): arms out of a door crack, squeezed as it narrows, gone when it shuts |
| `bars` | `box` or `quad` (TL, TR, BR, BL of the bars' panel) + `xs: [x…]` (the painted bars, stage px) or `bars: n` (evenly), `bw` (bar px, 7) | arms between the bars at the dead's shoulder height (`v0` / `v1` = 0..1 down the panel to override) |
| `boards` | `boards: "<boards id>"` | arms through the gaps between the boards that are up — a board springing off opens a bigger gap by itself |
| `hole` | `x, y, r` or `rx, ry`, `jag: true` (a broken edge) | a dark hole in a wall (`dark` default on) with a face / arms out of it |
| `car_window` | `box` / `quad` of the window opening | arms in through a car's window (`toward` into the cabin); give `z` over the car |
| `under` | `x0, y0, x1, y1` (the door's bottom edge on the floor, either end) or `x, y, w`, `h` (gap px, 10) | hands flat on the floor, fingers scrabbling, out from under a door |
| `over` | `line: [[x, y], [x, y]]` (the wall / fence TOP edge) | a forest of arms rising over a wall: the shoulders behind it, only what rises over the top edge shows |

**Faces**: `faces: n | [{ at?, until?, gap? | u?, v? (0..1 along the opening's root line), dx?, dy? (units), s? (× the figure head), press?:
[[t0, t1]] (squashed into the gap), color? }]` — grey-green heads drawn only inside the openings (behind bars: the painted bars stay over
them). **Real dead**: `actors: ["<key>", …]` — dead actors standing behind the barrier (give them `pose: "z_front"` facing the camera, a
floor y just behind the barrier line) are drawn ONLY inside the openings, every frame. Strike them through the gap like any target:
`strike { target, pose: "auto", weight: "kill", pt: "head", step: false }` — reach-check and the fight matrix measure them as usual; the
body falls behind the barrier (cut by the openings). At motion 46 their arms go limp when they die.

**Grabs**: `grab: [{ arm (index, 0), actor, at, part: "wrist" | "collar" | "pack", pull? (px toward the gap; default a third of the way,
≤ 16 units), free? (t: he breaks free; default the first hit on that arm, else at + 1.6), by?: "<ally>", after? ("alert"), steps?: false }]`
— the arm's hand closes on his hand 0 / neck / back and follows it every frame (stretching up to 1.3 × its length). The engine writes his
steps: he faces the gap (wrist) or away from it (collar / pack: `pulled_back46`), `pulled46` + a `go` toward the gap with a `struggle`, then
at `free` he lurches back clear. `by`: the ally runs in behind him, both hands on his back (`help_pull46` + `grip`), and heaves him back
at `free`. A rider (`ride`) or `steps: false`: the arm only holds the point (write his acting yourself).

**Hits / chops**: actor step `hit_arm: { obj: "<gap_arms id>", arm? (default the arm whose hand is nearest), chop?: true, pose?, wind?,
step?: false }` — contact at the step's t. The pose is built for the arm's height and distance: a stomp at the floor (`under`), a one-hand
chop, a short stab (knife / screwdriver in hand), a two-hand blow (axe / bar / bat); he faces it and steps in to ≈ 24 units when it is
further than 30. The arm jerks back (0.2 of its reach for 0.2 s, out again over 0.55 s, the fingers flung open); `chop` = cut at the
forearm: a dust puff, the piece drops with a spin and lies on the floor under the gap, the stump pulls back to a third and stays. Without
an actor: `hits: [{ at, arm, chop? }]` on the object. A grab on that arm is released at the hit.

Recipes:
- Door slit + hands under it (a door held shut on a side wall): `hinge { door, open: [[0, 0], [0.6, 0.07]] }` + `gap_arms { shape: "slit",
  doors: ["<door>"], side: 1 }` + `gap_arms { shape: "under", x0, y0, x1, y1 (the leaf's bottom edge), toward: [1, 0.3] }`.
- Bars / a fence: measure the painted bars once (`xs`), put the dead 5–30 px behind the bars' floor line with `pose: "z_front"`, name them
  in `actors`, `faces` only for heads you will not strike.
- A car window (inside, `car_cabin` rear / front view): `quad` of the side window, `toward` into the cabin, `z` over the cabin, a grab of
  a rider's `collar` (the arm holds; write the rider's `terrified` / `point` yourself).

## `boards` — planks nailed over a window / doorway

```json
{ "type": "boards", "id": "bd1", "quad": [[104, 317], [304, 317], [304, 758], [104, 758]], "floor": 758, "by": "you",
  "boards": [{ "at": 0.5, "v": 0.2 }, { "at": 2.9, "v": 0.42 }, { "at": 5.3, "v": 0.64 }] }
```

`box` / `quad` (the opening, TL, TR, BR, BL — a window on a side wall is a perspective quad), `boards: n | [{ v (centre, 0..1 down the
opening), th (thickness share, ≈ 0.62 / n ≤ 0.2), tilt (v difference between the ends, ± 0.03–0.08), over (past the frame, 0.07), at (put
up), nails: [t…] (hammered in; default with `by`: at + 0.55 / 1.0 / 1.45 / 1.9), crack: t, off: t, dir: ±1, color }]`, `floor` (stage y the
nailer stands on / the planks fall to), `by` (the nailer), `hold` (where his hand holds the board, 0..1 along it, 0.38), `after` (his pose
after the last nail, "stand"), `color`, `s`, `z`. Without `at` a board is up from the start (nails in).

- `by`: the engine gives him a hammer (if hand 1 is empty), his hand 0 grips the board (`grip: { obj }`), and per nail an up / hit pose
  built for the board's HEIGHT over his feet (standing ≥ 60 units, bent over 38–60, kneeling under 38). Stand him ≈ 20–25 units in front of
  the opening's middle, facing it. Each nail: a spark + the board judders; the nail head appears.
- A board put up slides into place over 0.3 s. `crack`: a jagged split along its middle. `off`: the nails pop at one end, it swings out
  about the other, then drops to the floor with a spin and lies there (dust).
- Arms through the gaps: `gap_arms { shape: "boards", boards: "bd1" }` (gaps update as boards go up / come off).

## `furniture` — movable furniture in 3-D

```json
{ "type": "furniture", "id": "f1", "kind": "wardrobe", "x": 820, "y": 880, "yaw": 80, "moves": [{ "at": 0.9, "dur": 2.6, "to": [470, 900], "by": "you" }] }
```

Drawn in 3-D in the plate's perspective (the pair_carry projection: one unit at its floor point = the plate scale there), solid colours,
bold black edges, sorted with the actors at its floor y. Kinds (units, 100 = a figure ≈ 1.8 m): `desk` (78 × 40 × 42, drawer pedestal),
`table` (90 × 50 × 42), `wardrobe` (56 × 33 × 110, two doors), `fridge` (33 × 36 × 100), `sofa` (105 × 50 × 47), `bookshelf` (50 × 17 × 105,
books), `cabinet` (filing, 26 × 36 × 74, four drawers), `chair` (25 × 25, back 50), `mattress` (75 × 106 × 12, quilted), `gun_rack` (67 × 25 × 105.5, below).

Keys: `x, y` (the floor under its middle), `yaw` (deg: 0 = its front to the camera, 90 = its front to the right), `color` / `top`,
`lay: "side" | "side_r" | "back" | "front" | "stand"` (on its side / on its back, front up / face down / a mattress or table stood on end),
`tilt: deg | [[t, deg]]` (leans back about its rear-bottom edge — a chair wedged under a handle ≈ 25–35, its BACK toward the door),
`stack: "<furniture id>"` (+ `dx`, `dy` px: on top of that piece, moving with it; falls off when it topples), `moves: [{ at, dur (1.5), to:
[x, y], yaw?, ease?, by?: "<actor>" | ["<a>", "<b>"], rate?, after? }]` (it slides, rocking a little), `skid: [[t, px]]` + `push: [dx, dy]`
(screen direction of the skid; default toward the camera), `shake: [[t, dur, amp]]`, `topple: { at, dur? (0.7), dir: "front" | "back" |
"left" | "right" (its own sides: front = toward the camera at yaw 0) }` (falls over about that bottom edge, a bounce, dust), `zb` (sort
bias px), `z`, `sink` (units, stacked pieces: how far it settles into the piece under it; default the kind's — 0 for all but `gun_rack`).

- **Pushed**: `moves[].by` — the pusher walks to the far side of it (away from where it goes), both hands on it (`grip: { obj }` at the
  middle of that face, hand height), `push_walk` along with it, `after` ("stand"). It needs an `id`. Two pushers: `by: ["you", "cass"]`
  (side by side; only the first has his hands placed). Write the move on the furniture only.
- **Dragged**: `moves[].drag: true` (with `by`) — he stands on the side it moves TOWARD, facing it, both hands on that face (an upright of
  a rack), leaning back, and walks backward with it (the CQB body-drag pose + its backward walk cycle, close-quarters.md); his head looks over his shoulder where he goes.
- **Carried by two**: `pair_carry { load: "table" | "desk" | "chair" | "mattress" | "sofa" | "bookshelf" | "filing_cabinet" | "wardrobe" |
  "fridge" }` — the same drawing between the bearers, its longer side along the carry (everyday-acting.md "Motion 25").
- A heavy piece over a door: put it a hand's width in front of the door's floor line with `push` pointing the way the door opens.

### `gun_rack` (2026-11-25, H2-E039 Day 30; no motion level)

A free-standing EMPTY armoury rack: an open steel frame — two uprights on floor runners, top bar, back rail, bottom bar, and two cradle
bars held forward of the uprights (barrels high, butts low), each with a row of six empty U cradles. ≈ 1.2 m × 0.45 m × 1.9 m (67 × 25 ×
105.5 units), steel grey (`color` default `#6f7780`; `top` the lighter bars). Everything above works on it: `yaw`, `lay` ("back" = lying
on its back, cradles up, 25 high; "side" = on one upright, 67 high), `tilt`, `moves[].by` (push or `drag: true`), `topple` (lands with a
metal clang: foley `fall-metal`, motion ≥ 46 like every barricade sound), `stack` (a rack on a rack settles 10 units into the open frame:
`sink`), assault `pieces`, crowd push `pushable`. Engine: `channel/h2/src/stage/99x_gunrack.js` (+ `drag` / `sink` / the export in
`99r_barricade46.js`).

**A climbing obstacle by itself**: a gun_rack with an `id` (any furniture with `obstacle: true`; `obstacle: false` turns a rack off) is a
climbing-pass obstacle of kind `gun_rack` (stand on top, metal climbing sounds) in a shot whose `cross` / `climb` / `press` step names
it — measured in 3-D at the time of the first step that names it: the foot line = the near bottom edge of its whole HEAP (the piece + what
it is stacked on / what is stacked on it), under the named piece's span; the top = the named piece's highest bars / uprights (not the
runner tips or prongs) at each end — a standing rack's top bar, a lying rack's side, the upper rack of a heap. Climb the TOP piece:

```json
{ "type": "furniture", "id": "r1", "kind": "gun_rack", "x": 700, "y": 1000, "yaw": 90, "lay": "back" },
{ "type": "furniture", "id": "r2", "kind": "gun_rack", "x": 700, "y": 1000, "yaw": 96, "lay": "back", "stack": "r1", "dx": 60, "dy": 4, "tilt": 4 }
… actor "do": [{ "t": 0.6, "climb": { "obstacle": "r2", "how": "mantle", "at": 0.55 } }]
```

A lying rack's origin is its old FLOOR point (lay rotates about it): `lay: "back"` + `yaw: 90` runs from `x` to the right ≈ 105 units —
place the stacked one with `dx`. Toppling one onto another is two shots (the topple, then the heap stacked) or a cut on the landing.
Demo `pipeline/h2/fixtures/gun_rack/gun_rack_demo.json` (standing / yawed / lying racks; one dragged off the wall and toppled; the heap
climbed under the vent) on H2-E039's `armoury_gassed_night`: `node pipeline/h2/preview.mjs episodes/H2-E039_arms-dealer_zombie --file
<abs path of the demo> --tag gun_rack`.

## `assault` — a barricade under attack (the conductor)

```json
{ "type": "assault", "door": "steel", "hits": { "from": 0.8, "to": 6.0, "every": 0.85 }, "pieces": ["f2", "f3"], "brace": ["cass"],
  "breach": { "at": 4.2, "open": 0.1, "arms": 3 }, "collapse": 6.6 }
```

`door` (a plates_meta door: its `hinge` / `slidedoor` object in the shot, or one is added), `hits: [t…] | { from, to, every }`, `give`
(0.035: the door opens that much on each hit and settles back), `hold` (its rest value between hits; default its value before the first),
`creep` (0: added to `hold` per hit — "a finger's width more each time"), `pieces: ["<id>"]` (what takes the hits: `furniture` shakes and
skids `skid` px (3) per hit along its `push`; `boards` jolt, every other hit cracks a board, the middle one springs off at the breach, all
come off at the collapse; `door_rack` shakes + skids; the E032 `barricade` topples at the collapse), `brace: ["<actor>"]` (each hit jolts
him off the door 3 units and he shoves back; at the collapse he is thrown clear into `brace_low46`), `breach: t | { at, open (0.16), arms
(4), faces?, actors?, side? }` (the door bursts to `open`; a `gap_arms` slit on that door is added), `collapse: t | { at, open (1), skid
(40), dir, topple: false }` (the door flies open, furniture skids and topples, boards come off), `amp` (shake px, 3), `dust: false` (dust
sifting off the door's top edge per hit). Pair with `fx.shake` on the big hits / the collapse and the bang SFX the auto foley adds.

## Poses (rig)

`brace_shoulder46` (shoulder into the door ahead), `brace_back46` (back against the door behind him), `brace_low46` (slid down against it),
`push_hold46`, `wedge46` (jamming a chair under a handle), `hold_board46`, `hammer_up46` → `hammer_hit46`, `pulled46` (grabbed by the
wrist, leaning back), `pulled_back46` (grabbed from behind), `help_pull46` (the ally), `arm_chop46_wind` → `arm_chop46`, `arm_stab46`,
`arm_bash46_wind` → `arm_bash46`. The nailing and `hit_arm` steps build their own poses for the height they work at.

## H2-E037 items (engine pass A, 2026-11-29, no motion level) — the bale wall, the baler
Code `channel/h2/src/stage/99z_e037a_bales.js`. The furniture kinds are household pieces, so the pressed-cardboard bale is its own object.
- **`bale_wall`** `{ id, from: [x, y], to: [x, y] (the floor line under the wall's face, across the doors), rows? (2), bale?: { w? (m, 1.5),
  h? (1.1), d? (1.0) }, color? ("#b08657"), wire? (band colour), wired?: true | { at, dur? (3) } (bands appear bale by bale — Sol wires them),
  gap?: { col (0 = the `from` end), row? (0), out?: m | [[t, m]] (pulled out toward the camera: ≈ 1.2 = a gap one body wide), side? (−1),
  gone?: t }, bow?: m | [[t, m]] (the middle bows toward the camera and holds), hits?: [t…] (shoves from behind: a pulse + dust off the seams),
  break?: { at, dir? (−1), spread? (0.8) } (the top row tips first, then the bottom row: they lie on their faces, the dead pour through),
  burn?: { smoke?: t, at?: t, spread? (4), h? } (smoke curls from the seams, then `fire` along the top column by column) }` — fridge-sized bales
  of pressed cardboard (crushed layers in three browns, slivers of printed box, ragged flaps), steel bands. Points `gap` / `mid` / `top`;
  gripPt = the gap bale's face (hauling it out: `grip: { obj, hand: "both" }` + `walk_back` over the `out` keys; heaving it back: `push`).
  The dead one at a time through the gap: actors walking through `point("gap")` after `out` is ≈ 1.2.
- **`baler`** `{ id, x, y, yaw?, color? ("#3f7a52"), press?: [[t0, t1]] (the platen pumps behind the barred gate), eject?: t (a finished bale
  slides out), bale? }` — the store's vertical baler (Day 8, small).
- Demo `episodes/H2-E037_electrician_zombie/h2/_engine_A/` shots `B_gap`, `B_bow`, `B_break`, `B_burn` (the H2-E020 dock door as a stand-in:
  4.5 m = 3 columns; the E037 swing doors are 12 m = 8).

## Sound

`H2Stage.B46.events(S)` → foley.mjs (at motion 46, like the water foley at 43): each nail (`hit-blunt`), each assault hit (`door-slam`
/ `door-slam-metal` for a steel door), a board cracking / springing off and a piece toppling (`fall-wood`), the collapse, a chop
(`hit-blade`), a blow at an arm (`hit-blunt`). Scrapes of furniture pushed have no kit sound yet (add an SFX cue).

## Limits

- Furniture is drawn as solid boxes (no glass, no open doors / drawers); a piece pushed is always side-view pushed (the pusher's view is
  side, as for push_walk). Two pushers: only the first one's hands are placed on it.
- Arms are 2-D strokes: an arm reaching straight at the camera reads as a shorter arm; give `toward` for a door on a side wall.
- `over` arms are cut at the top edge (none hang down the near side of the wall).
- A painted barricade / painted furniture is still occluded by plate cut-outs; this kit does not move painted things.

## Motion 50 — furniture topple front / back, stacks on a fallen piece (2026-11-28)

At motion ≥ 50: `topple: { dir: "front" | "back" }` falls forward (toward the camera side of the piece) / backward onto the floor —
below 50 it turned the wrong way and sank ~60 px through the floor (E039 used a `tilt` lean instead). A piece `stack`ed on one that is
already down when the shot starts (its topple ends at ≤ 0 s: `topple: { at: -1, dir }`) sits on top of the lying body, over its
middle; a piece stacked on one that topples DURING the shot still slides off it as before. `dx` / `dy` on the stacked piece still
nudge it.

## H2-E037 pass C (2026-11-29) — a bale gap that reads, the heap, fire on the fallen, the hauler, TV pallets
No motion level. Modules `99z_e037c_bales.js`, `99z_e037c_kit.js`. Demo `episodes/H2-E037_electrician_zombie/h2/_engine_C/` `C2_side`,
`C2_tip`, `C2_heap`, `C7_pallets`.
- `bale_wall` `gap.dir?: "out"` (default, as before: straight toward the camera — from a camera in front of the wall the bale hides its own
  hole) | `"left"` / `"right"` (out by the bale's depth + 0.1 m, then sideways along the wall toward the `from` / `to` end, in front of its
  neighbour: the hole shows; `out` = metres travelled, ≈ depth + width, e.g. `[[1.2, 0], [4.6, 2.5]]` for a 1.3 m bale) | `"tip"` (out 0.25 m,
  then it tips toward the camera onto its face; `out` 1.2 = flat: the hole opens ABOVE it). `gripPt` follows (the camera face during the
  pull, the end face during a sideways slide, the top edge on a tip).
- Actor step `{ t, haul_bale: { wall: "<bale_wall id>", stand? (m off the face, 0.55), gait? } }` — he walks to the bale, takes it in both
  hands at the first `gap.out` key after `t`, walks back with it (heaving it back in: forward) keeping `stand` off the face he holds, steps
  round to the end face for a sideways slide, lets go at the last key. Foley = pass A's drag / thud from the `out` keys.
- `break.heap: true` — the toppled wall lands as a heap: each bale its own throw, spin and lean, a few stay up or rest half tipped, top-row
  bales land ON the fallen ones or roll beyond — never one low row.
- `burn` after a `break` (`break.at` ≤ `burn.smoke` / `burn.at`): the smoke and the flames sit ON the fallen bales (their top faces once
  settled), not in the air where the wall stood (a fix: MK1 sh_s5_051–052_1 can drop their separate fire objects).
- `furniture` kinds `tv_pallet` (a wooden pallet, deck boards on three runners, piled with flat TV boxes on edge, five deep, two tiers ≈ 1.6 m;
  plain cardboard, no print) and `tv_pallet_low` (one tier ≈ 0.95 m) — every furniture key works: `moves[].by` push / `drag`, `skid`, `assault`
  jolts, `topple`, `stack`, `pushable`. "TV pallets dragged across the swing doors" (F03) = `{ type: "furniture", kind: "tv_pallet", yaw: 90,
  moves: [{ at, dur, to, by: ["you", "sol"] }] }`.

## H2-E043 pass A — rope coils, clamber, a sheared hinge (2026-12-04, no motion level, opt-in)
- **OBJ `rope_coils`** `{ from: [x, y], to: [x, y] (the floor line), n?, rows? (1: stacked), depth? (1: rows going back), d? (coil Ø m, 0.75),
  h? (m, 0.2), color? ("#c8b07a"), seed?, shake?: [t | [t, amp]], shove?: { at, dur?, to: [dx, dy], i?: [indices] }, z? }` — a LOW BED of heavy
  mooring-rope coils (3-D drums: spiral top, rope wraps on the side), each coil sorted with the actors at its own floor y. Foley `bale-thud` on a
  shake, `bale-drag-scrape` on a shove. `{ "type": "rope_coils", "id": "coils", "from": [640, 850], "to": [1340, 850], "rows": 2, "shake": [1.3] }`.
- **Actor step `clamber`** `{ obj?: "<rope_coils | hinge with shear | any object with gripPt>", over?: [[x, y], …] | top?: [x, y], to?: [x, y] (default:
  mirrored across the top), how?: "headfirst" | "scramble" | "belly", dur? (1.1), land?: "stand" | "z_crawl" | "z_fall", rise?: true }` — the dead
  (or anyone) over a low barricade / through a high gap: hands onto the top, belly over, tipping down the near side headfirst (scramble = knees up
  and over, belly = slides over feet first), landing to stand / crawl / sprawl (and get up). It is a `go` (strikes find it where it is), drawn in
  front of the barricade from the top on. START IT RIGHT BEHIND THE BARRICADE (a go to it first): further than 0.9 × its height warns
  (`S._clb43warn`). Also closes E041's "the dead can't climb seats": `obj` a furniture / seat row with a gripPt, or `over` its top line.
- **hinge `shear`** `{ at, drop? (px, 0.16 × the door height), tilt? (14°), dur? (0.35) }` — the top hinge shears: the leaf (a code door or a measured
  plate door) sags and tips in from the top; the wedge gap above it shows the dark opening (a dead one behind the door shows through it). gap_arms
  `shear: "<hinge id>"` = arms reaching in over the leaf through the wedge (shape `car_window` on the wedge, `at` = when it opened); clamber
  `obj: "<hinge id>"` = a dead one in headfirst through the wedge. Foley `door-slam-metal`.

## H2-E045 pass A — pews and straps (2026-12-05, no motion level, opt-in)
Module `channel/h2/src/stage/99zu_e045a_3crowd.js`.
- furniture `kind: "pew"` — an oak church pew 220 × 45 × 50 units (seat, back, book ledge, under-panel, two end panels); every furniture key
  works (`yaw`, `lay: "side"` = stood on end / on its side, `topple`, `moves` = spilled / shoved); `pair_carry { load: "pew" }` carries one.
  `{ "type": "furniture", "id": "pw1", "kind": "pew", "x": 640, "y": 740, "yaw": 0 }`.
- OBJ `strap_lace { through: [[x, y] | "<furniture id>" | { obj, dx?, dy? } …], color? ("#2a3f6a"), w? (1.4), grow?: { at, dur, by? } (laced
  on along its length, `by`'s hand follows the end; foley `rope-tie`), creak?: [t…] (a jolt + `rs-rope-creak`), snap?: t (tears in the middle,
  ends whip and drop; `cable-whip-snap`), sag? (0.05) }` — luggage straps threaded through pews and the gate bars.
  `{ "type": "strap_lace", "through": [[420, 700], "pw1", "pw2", [1420, 690]], "grow": { "at": 0.4, "dur": 2.4, "by": "jory" }, "snap": 4.6 }`.

## H2-E045 pass C — bench, chair break, stretcher on furniture (2026-12-06, no motion level, opt-in)
Stage `channel/h2/src/stage/99zv_e045c_3objs.js`; demo `episodes/H2-E045_parish-priest-shrine_zombie/h2/_engine_C/c_objs.json`.
- furniture **`kind: "bench"`** — a short plain wooden bench, 83 × 20 × 25 units (≈ 1.5 m; a pew is 220): every furniture key (moves / lay / tilt /
  topple / stack), pair_carry load `bench`. Wedged under a door handle: `{ "type": "furniture", "kind": "bench", "x": 1500, "y": 760, "tilt": 30 }`.
- furniture **`break: { at, dir? ("back" | "front" | "left" | "right"), dur? (0.5) }`** on a `kind: "chair"` — at `at` the back (the rear posts
  above the seat + the rail) snaps off and topples to the floor, the seat stays on four short legs; foley `cp-crash-wood` at `at`, `panel-drop`
  when it lands. `{ "type": "furniture", "kind": "chair", "x": 790, "y": 815, "yaw": -90, "break": { "at": 1.2 } }`.
- **OBJ `stretcher45`** `{ x, y (floor point under its middle), len? (110 units ≈ 2 m), lift? (25 = a pew / bench seat; a table 42; the floor 0),
  rot?, color?, pole?, z? }` — a canvas stretcher lying ON furniture; it sorts just in front of the furniture at the same y (z = y + 1). The one
  on it: `pose: "lie_back"`, `y` = stretcher y − lift × the figure scale there, `s` = that scale, `z` = stretcher y + 2.
  `{ "type": "stretcher45", "x": 1450, "y": 940, "lift": 25 }` + `{ "who": "margit_sell", "x": 1620, "y": 854, "s": 3.46, "z": 942, "pose": "lie_back" }`.
  The rider's `x` = stretcher x + face × 49 × s (the body centred on it; face = the feet's side).
  - **`look: "carry"`** (H2-E045 pass J, 2026-12-07; `99zz_e045j_onto.js`) — the same stretcher drawn with the pair_carry 3-D drawing (two inked
    poles, sagging canvas; `len` = the whole length, default 124 = a carried stretcher; `color` / `pole` as the pair_carry's) — the
    continuation of a pair_carry `onto` set-down (everyday-acting.md "Set down onto furniture"): the same keys draw the same pixels, so the
    shot after the set-down (or the take) carries on with no pop. Without `look` = the flat drawing above, as before.

## H2-E044 pass B — `bunk_gate` & `hand_wheel` `jamBar` (2026-12-06, opt-in)
Module `channel/h2/src/stage/99zw_e044b_4gate.js`.
- **OBJ `bunk_gate`:**
  `{ "type": "bunk_gate", "id": "bg1", "quad": [[tlx, tly], [trx, try], [brx, bry], [blx, bly]], "gap"?: [x0, y0, x1, y1] (40 cm chest-high fighting slot across the middle; auto-computed if omitted), "frames"?: 6 (bolted tubular steel bunk frames + wire mesh + chains), "chains"?: [[wx, wy], ...] (wall anchor bolts), "lean"?: 0 | [[0, 2], [2.4, 8]] (inward load bow + rattling chains on Day 13), "tear"?: { "at": 1.35, "dur"?: 0.72, "hingeSide"?: "far" | "R" | "L", "swingDeg"?: 72, "dir"?: 1, "spall"?: true } (Day 17: near-wall anchor bolts rip out of wet tiled brick with tile/mortar spall chunks + snapped dangling chains and the whole gate swings open like a hinged door around the far anchor), "cover"?: "<plate>", "color"?, "chainColor"?, "z"? }`.
  Pair with `gap_arms { "gate": "bg1", "count": 6, "side": "L" | "R" }` (auto-fills `box` from the `bunk_gate` chest slot and stops reaching arms when `tear.at` swings the gate open) and hero `ranging_pole` thrusts through the slot.
- **`hand_wheel` `jamBar`:**
  Existing `OBJ.hand_wheel` accepts `"jamBar": { "at": 1.25 (0 = already wedged), "by"?: "dorota", "angle"?: -28, "creep"?: [[0, 0], [1.25, 36]] (slow wheel turn + judder under dead shoving before `at`), "len"?: px, "barColor"?: "#2d323a" }` — slides a heavy steel pry-claw crowbar cleanly through the blast-door wheel spokes against the bulkhead stop with a metallic spark + rebound jolt (`by` grips the handle and hides any duplicate held prop).
  `{ "type": "hand_wheel", "id": "hw_s", "x": 1568, "y": 592, "r": 54, "jamBar": { "at": 1.25, "by": "dorota", "angle": -26, "creep": [[0, 0], [1.25, 38]] } }`
