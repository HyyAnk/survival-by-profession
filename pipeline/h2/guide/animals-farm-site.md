# H2 guide module — animals-farm-site

Animals and birds (actors + crowds), the tractor, farm props, the construction-site kit (moustache, ear defenders, pry bar, sparks, rope traverse), peacock, resort dead.
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).

_From: Carrying props (H2-E002, owner 2026-10-18). With `cast.json → "carry": true` a held prop keeps screen-up_

**Animals (engine 2026-10-20, H2-E005).** A cast entry with `kind: "animal"` and `species: "collie" | "sheep" |
"bullock" | "cow"` is a four-legged stick animal in the channel look (side view only, same scale as people: the plate's
ground line sizes it; a sheep stands ≈ 0.4 of a person, a collie ≈ 0.35, cattle ≈ 0.75). As an ACTOR (`who: "bess"`):
`pose` = `stand alert graze look_back crouch (a collie working sheep) sit lie lie_head_down`; `go: { to, gait }` with
gaits `walk trot run limp sneak` (speeds ≈ 95 / 170 / 330 / 50 / 55 px/s); `cycle: { name: "walk"|"trot"|"run"|"limp" }`
on the spot; `face`, `hide/show`, `fade`. No `expr`, `say`, `prop` or `hands` (animals don't hold things). As a CROWD:
`{ kind: "animal", who: "ewe" | ["bullock", …], n, area, face, behavior: "graze" (default: heads down, some up) |
"alert" (every head up, facing `face` — a flock that bunches and stares: give a tight `area`) | "lie" | "mill" (drifting
about, `amp`) | "move" (with `go: {to, at, dur, gait: "walk"|"trot"|"run", spread, end: "stand"|"graze"|"alert"}`),
jerk: [t] (heads jerk up), freeze, seed }`. A flock of 20 = `n: 20`; a herd of 80 = a dense near crowd ≤ 30 + a far
smaller crowd area. Cast variants carry injuries (`bess@wire` part 3, `bess@towel` part 4).

**Tractor (H2-E005).** `{ type: "tractor", x, y (wheels on the ground), s?, face?, moves: [{ at, dur, to: [x, y], ease? }],
run: [[t0, t1]] (engine on: shake + exhaust puffs), z? }` — an old red tractor with no cab, sorted with the actors.
Riders: an actor with `ride: true` (or the tractor's `id`), `seat: "driver"` (sits, default) | `"back"` | `"back2"`
(standing on the drawbar) and optional `rideOn: [[t0, t1]]` is carried by the tractor (its own x/y are ignored while
riding; outside `rideOn` it is a normal actor — climb down with a `go`).

_From: Precipitation (H2-E005). `{ type: "precip", kind: "hail"|"rain"|"snow", n?, area?: [x0,y0,x1,y1], speed?, angle?, size?,_

Farm props (H2-E005): `crook` (your shepherd's crook, carried upright, foot on the ground), `hazel_stick` (the drover),
`sack` (grain / potatoes, hangs from the hand), `bin`, plus `jerrycan` (water cans), `tin`, `notebook`, `key`, `phone`.
Body items: `tow_strap` (Esme), `polo` (Lenny), `boots` (wellies), headwear `flat_cap`.

**Construction site (H2-E005 construction worker, 2026-10-21).**
- **Facewear `moustache`** (Mack, mockup `h2/mockups/moustache_options.png`, option A): a thick block over the upper lip, drawn
  under the eyes and mouth like `beard`; the mouth sits a little lower and gets a thin skin rim when it talks/gapes. `{ type:
  "moustache", color, thin?: true }` = a pencil-thin one. (Engine: any FACEWEAR with `under` / `fill` / `patch` / `mouthDy`.)
- **Headwear `ear_defenders`** (yellow ear muffs): list it AFTER the hat — `headwear: [hard_hat, ear_defenders]` (`you@ear`):
  band arching over the hat + a cup on the ear (side: one cup, front/back: both). Made for wearing over a hat.
  **On the bare head / hair** (H2-E026): `{ type: "ear_defenders", head: true, color }` — the band sits on the hair top, bigger padded
  cups over the ears (H2-E026 `you@ears`, red `#df5f4a`, sh_s1_084: put on with a cross-fade twin while the hands are at the head;
  the painted pair on the bench is `plate_patch`ed away at the same beat).
- **Sack over the shoulder / on the back** (H2-E026): `prop: { type: "sack", shoulder: true, scale? (1.1) }` + pose `carry_shoulder`
  (the near fist up at the shoulder grips the twisted neck). Side view: the sack hangs down the back BEHIND the body lines (the neck
  runs on to the fist); front view: behind the near shoulder; back view: over the back. Walks with any gait (the prop keeps its
  place); without `shoulder` the sack hangs from the hand as before.
- **Props** (hand tools follow the forearm; hanging things are `upright` with `carry`): `pry_bar` (≈0.75 m, in line with the
  forearm: hangs down the leg, claw end out; a jab with `hook_low`), `disc_cutter` (two hands at hip height — CARRY sets both
  arms; add object `sparks`), `impact_wrench` (pistol grip: aim it with `point` / `hold_phone`), `hand_saw` (blade on along
  the forearm, teeth down when reaching forward), `cricket_bat` (hangs forward-down at the side), `shoes_pair` (Ellis: a black
  pair hanging by the heels), `chalk` (with `write_board`), `throw_bag` (red pouch on its line; a `rope` `load` can carry it),
  `wrench` (heavy adjustable, like the hammer), `lunch_box`, `telescope` (a free `prop` object on a sill, origin = tripod feet,
  `scale` ≈ the figure's s), hammer with a cloth-wrapped head `{ type: "hammer", wrapped: true }` (or `hammer_wrapped`).
- **Poses with the pry bar** (two hands on it): `bar_brace` + `prop: { type: "pry_bar", upright: true }` — braced stance, bar
  upright in front of the chest (pressed against a chest or a door); `bar_hook` + `prop: { type: "pry_bar", upright: true,
  rot: -40 }` — low lunge, the claw at ankle height ahead (hooking a heel). Any `rot` / `propTo` still re-aims it.
- **Sparks**: object `{ type: "sparks", follow: "<actor>" (from the bottom of the disc_cutter it holds) | x, y, angle? (deg in
  the facing frame, 0 forward, 90 down; default 135), spread?, len? (px), n?, rate?, at, until }` — drawn in front by default.
- **Rope traverse**: pose `hang_rope` and `go: { to, gait: "traverse" }` (≈ 30 px/s) — slung under a horizontal rope, hands
  over hand, ankles hooked over it behind. The actor's `y` is the ROPE LINE (not the feet); give a fixed `s` and `offWalk: true`,
  draw the rope (`shape` / `rope`) at that y. No shadow while hanging. Climbing DOWN a face-on ladder = `go: { to (lower y),
  gait: "climb_back" }` (checked: works as the climb up, the cycle is symmetric).
- **Peacock** (`kind: "animal", species: "peacock"`, the first bird — two legs, own pose/cycle tables `BIRD_POSE` /
  `BIRD_CYCLE`): ≈ 0.45 of a person tall, blue body, long closed green train with eyespots resting on the ground behind, small
  crest. Poses `stand alert call (the shriek: beak open) peck perch look_back flap fly` (`graze` → peck, `lie`/`sit` → perch);
  cycles / gaits `walk run` (`go`, also `trot` → run), `flap` (wings beating on the spot, small hops) and `call` (`cycle`),
  `fly`: `go: { to: [x, y in the air], gait: "fly", dur?, ease? }` — wings beat 3.2×/s, legs trail, the train streams behind,
  the bird keeps its take-off size (give actors on roofs a fixed `s`; `offWalk: true`). `perch` sits the belly on the actor's y
  (a roof ridge / tank edge) with the train hanging down behind. Crowds: `{ kind: "animal", who: "peacock", behavior:
  "graze"|"alert"|"perch"|"call"|"flap"|"move" …, phases: [{ at, behavior: "move", go: { to, dur, gait: "fly", spread } }] }`
  — a flock flying off keeps its take-off size.
- **Resort dead** (W01 `zr_*`, mix `"resort"`): `zr_bathrobe` (white robe), `zr_polo` / `zr_polo_blue` (holiday polos, white
  cap), `zr_sunhat`, `zr_dress`, `zr_swimmer` (swim cap + towel), `zr_staff` (black waistcoat, hotel staff), `zr_chef` (toque +
  white apron); the mix adds plain W01 zombies. Use `mix: "resort"` on Silverholm, `"street"` on the bridge and in Kelby.

_From: Engine pass (H2-E010, 2026-10-22 — singer, stadium)_

- **Species** `pigeon` (a small grey bird ≈ 0.17 of a person; bird poses/cycles as the peacock: `perch` on a roof ridge, `fly`):
  crowds `{ kind: "animal", who: "pigeon", n, area, behavior: "perch", phases: [{ at, behavior: "move", go: { to, dur, gait: "fly",
  spread } }] }` — "pigeons burst into the air". Bird species may now set `crest`/`spots`/`facePatch: false`, `trainW`, `headFill`.

_From: Engine pass (H2-E011, 2026-10-24 — train conductor, Ardmoor Central; rig items)_

- **Species** `terrier` (Pip: small wiry brown terrier ≈ 0.7 × the collie, darker saddle, pointy upright ears, short upright tail,
  bearded muzzle): every animal pose / gait (`stand alert sit lie look_back crouch dangle`, gaits `walk trot run limp sneak`) +
  pose `bark` (head up, mouth open) and cycle `bark` (`cycle: { name: "bark", rate: 2.5 }` = yapping). Animal poses may now open a
  terrier's mouth with `beak` / `mouth` 0..1 (blends between poses).

## H2-E033: the Labrador (engine pass O, 2026-11-11)

Species `labrador` (Vale's black Labrador, rig 2026-11-11: the spaniel's build a size up, solid black, otter tail). Code: rig.js block
"H2-E033 engine pass O". Demo `episodes/H2-E033_commando_zombie_part2/h2/_demo/O_dog.json` (sheets `h2/preview/O_dog/snaps/`).
- **Jaw**: the Labrador now has a lower jaw + a dark-red mouth (closed = the approved head), so `bark` (pose / cycle) and any pose with
  `mouth` / `beak` open its mouth (max ≈ 32°). Engine: a species head may set `F.jawMax` / `F.jawPv` (the terrier keeps 44° at 2.6, 0.8).
- **Cycle / pose `woof`** — the big dog's bark: each bark thrusts the head forward and down, the jaw opens wide, the forelegs brace forward,
  the body jolts; works for any dog with a jaw (labrador, terrier). `{ t, cycle: { name: "woof", rate: 1.4–1.8 } }` + rings:
  `{ "type": "ringwaves", "follow": "dog", "from": "head", "dx": 60, "notes": [[t0, t1]] }`. `bark` (head up, yapping) still works.
- **Pose `paws_up`** — reared on the hind legs, forepaws up and forward (on a rail / a sill / the bow). **In a boat**: an animal can
  `ride` a boat seat like a person; on `bow` a standing Labrador is hidden by the gunwale — give it `do: [{ "t": 0, "pose": "paws_up" }]`
  so the head and forepaws show over the bow (boat seats ignore `seatDx/seatDy`). `{ "who": "dog", "ride": "b", "seat": "bow", "do": [{ "t": 0, "pose": "paws_up" }] }`.
- **Prop `dog_bed`** (free `prop`) `{ color? (#5a6e7a rim), cushion? (#c9c1ae), part?: "back" | "front" }` — an oval padded bed, ≈ 46 units
  wide, origin = the floor under its middle, `scale` = the figure size there. Lying in it: two objects (`part: "back"`, then `part: "front"`
  with `front: true` so the low front rim covers the legs) + the dog `pose: "lie"` at the bed's x, y − 2 × s.

## H2-E038 cattle (engine pass A, 2026-11-20)

The county show's cattle and the farmer's herd. Code: rig.js block "H2-E038 engine pass A" (+ three one-line hooks: the cattle head
scale, `H2_E038.make` in animalFigure, `.draw` in drawAnimal), stage.js block of the same name (crowd member specs, `abeh`). Demo shots
A_cattle / A_cattle_close in `episodes/H2-E038_farmer_zombie/h2/_demo/e038_A_demo.json`.
- **Colour per animal** (cast or crowd): `color` (body), `headColor`, `look: { patches: false }` (a plain beast; `cow` draws black patches
  by default). Coats by name for crowds: `coats: ["red", "black", "white", "pied", "roan", "dun"]` (or `{ color, headColor, patches }`
  objects) — each member picks one (seeded by `seed`): "pied" = the black-and-white cow, the others plain. The show cattle =
  `coats: ["red", "black", "white", "pied"]`; your herd = `coats: ["black"]`.
- **Crowds without cast entries**: `{ kind: "animal", species: "cow" | "bullock" | "calf" | "sheep" …, n, area, coats?, calves?: n (the
  first n members are calves), bell?: true | [member index…] }` — `who` is not needed (a written `who` still wins).
- **Species `calf`** — ≈ 0.55 of a cow, a bigger head for its size, black by default (`color` / coats as above).
- **`bell: true | { color }`** (cast or crowd) — Clover's brass bell on a leather strap round the neck, swinging a little. Clover = a
  white cow with a bell: `{ kind: "animal", species: "cow", color: "#f2efe6", headColor: "#f2efe6", look: { patches: false }, bell: true }`
  (crowd: `species: "cow", coats: ["white"], bell: true`). The bell rung in the hero's hand = PROP `cow_bell` (cast-items.md).
- **Poses** (actors `pose`, crowds `behavior`): `bawl` (head thrown up, mouth open — cattle now have a mouth that opens), `drink` (head
  down into a trough at knee height), `slam` (a cow shoving its pen gate: head down, braced forward), `tangled` (caught in barbed wire:
  legs splayed, the wire drawn in coils round the legs, the black cow of Day 39). Cycles `bawl` (head up / mouth open, down / shut) and
  `slam` (lunges into the gate, rocks back). Crowd `behavior: "bawl"` = a bawling herd (each member on its own rhythm: staggered
  head-ups), `"drink"`, `"slam"`, `"tangled"`. Existing: `alert` (every head up, facing the crowd's `face` — a point [x, y] turns every
  head toward one place), `move` with `gait: "run"` (the stampede; a flock of sheep bursting out of the hurdles = a sheep crowd `move`
  run), `graze`, `lie`, `mill`.

## H2-E038 set pieces: herds, pens, troughs (engine pass B, 2026-11-20)

Code: stage.js block "H2-E038 engine pass B" (all opt-in). Demo (not the video): `episodes/H2-E038_farmer_zombie/h2/_demo/e038_B_gen.mjs`
→ `e038_B_demo.json` (real E038 plates, hand-read demo `stage.grounds`), sheets `h2/preview/e038B/snaps/contact-sheet-*.jpg`. Report
`h2/engine_report_B.md`. The fire / grain / fog / machine pieces of the same pass: set-pieces.md "H2-E038 set pieces".
- **`stampede`** — a herd galloping along a ground path, in ANY view: `{ type: "stampede", id, path: [[x, y], …] (the run's centre line on
  the ground, start → end; past the end they run on straight), at? (0: the front leaves path[0]), speed? (m/s, 9; ramps up over `ramp` 0.8 s)
  | keys?: [[t, metres]] (the front's distance along the path), len? (m, 24: first nose to last tail), width? (m, 5), n? (30), species?
  ("cow"; "bullock", "calf", "sheep"), coats? (["red", "black", "white", "pied"] — pass A coat names), polled?: true (no horns), hit? (m,
  1.1: contact radius for `trample`), focal? (1800 px), dust? (1), scale?, until?, seed? }`. Each beast is drawn by the way its run goes on
  the screen: ACROSS → the rig's side-view animal at a gallop; TOWARD the camera → a code front view (head low, horns, ears, forelegs pumping,
  muzzle); AWAY → a code back view (rump, swinging tail, hind legs kicking dust). Perspective comes from the plate's ground line (metres along
  the path, so a head-on herd grows as it nears the lens; a level side-on stage keeps one size). Beasts leave the path start one after another
  (`len` deep: "they bolt out of the pens"), each sorted with the actors at its feet, dust puffs behind every hoof set. `pos` / points
  `front`, `tail` (crowd `follow { obj: "<stampede id>" }` = half the dead streaming after the herd out of the gate).
  Recipes: the avenue head-on (avenue_east_night: `path [[985, 565], [975, 800], [960, 1060]]`), away toward the gate (the same reversed),
  side along the pens (avenue_pens_night: `path [[-250, 930], [2300, 960]]`). A herd held in by the avenue barriers: keep `width` ≤ the
  avenue (≈ 6 m). Demo shots B_stampede_head, B_stampede_side, B_stampede_away.
- **Crowd kill `trample`** — `kill: { trample: "<stampede id>" | "<animal crowd id>" (an animal crowd with an `id` and a `move` run phase),
  at? (0), frac? (1), falls?: { thrown, under } (weights, 0.45 / 0.55), jitter? }` — each member is hit the moment a running beast reaches it
  (contact from the herd's real positions): THROWN (flung 1.6–3.6 m the herd's way, up and down hard) or knocked flat UNDER the hooves (drawn
  under the herd while it passes); a dry puff, a dust puff where it lands, then it lies still with closed eyes. Members the herd never reaches
  live (the fire line behind takes the ones that turn back: pass A `kill { fire, burn }`). Like the vehicle run-down rule: SFX at the first
  contact. Cartoon: no blood, no hoof contact shown on a body.
- **`gate_row`** — steel pen gates thrown open one after another: `{ type: "gate_row", from: [x, y], to: [x, y] (the line of the gate posts
  on the ground), n? (6), h? (m, 1.3), at? + gap? (0.35 s: gate i swings at at + i·gap) | open?: [t0, t1, …], dur? (0.6), swing? (deg, 100),
  dir? (1 toward the camera), hinge? ("left" | "right"), depth? (0.45: how far a swung leaf reaches down the screen ÷ its width), bars? (5),
  color?, show?: "swing", slam?: [[t0, t1, i?]] (rattling in the frame: cattle slamming it) }` — each leaf sorted at its foot, a small bounce
  at the end. Over a plate PAINTED with the gates (avenue_pens_night): `show: "swing"` (leaves drawn only while they swing) + ONE `plate_fade
  { plate: "avenue_pens_open_night", at: <at>, dur: n·gap, dir: "right", feather: 0.02, region: <the pen row> }` sweeping the row in step,
  so each painted gate turns into the painted open one as its code leaf swings (owner rule: the moving door matches the painted door).
  avenue_pens_night gate posts: `from [705, 712]`, `to [1665, 738]`, n 6. Demo B_gate_row.
- **Cattle in the pens** (existing + pass A): bawling = crowd `behavior: "bawl"`; slamming the pen gates (Day 30 cold open) = `behavior:
  "slam"` + `gate_row { slam }`; every head on the stock gate (Day 7 HOOK) = animal crowd `look: [{ at, to: [x, y], spread }]` or a phase
  `{ at, behavior: "alert", face: [x, y] }`; drinking = `behavior: "drink"` at a `trough`. Bursting out = a phase `move { gait: "run" }`.
- **`hurdles`** — a row of wooden sheep hurdles that topple in a ripple: `{ type: "hurdles", from, to (foot line), n? (10), h? (m, 0.9),
  color?, fall?: { at, from?: "left" | "right" | [x, y], gap? (0.07 s), dur? (0.32), dir? (1 toward the camera) }, dust?: true }`. With a
  sheep crowd phase `move { gait: "run" }` (the thousand = a near crowd ≤ 30 + `crowd_sea`-style far rows) and `dust_wave`. Demo B_hurdles.
- **`trough`** — troughs, tubs and buckets with a water level: `{ type: "trough", x, y (front-bottom middle), kind? ("trough" | "tub" |
  "bucket"), w? (m: 2.2 / 0.9 / 0.32), level?: [[t, 0..1]] | n (0.6; 0 = dry), persp? (0.7), color?, water?, rain?: true (rings: the Day 9
  rain catch, tubs filling in the downpour), inflow?: { from: [x, y], on?: [[t0, t1]] } (a stream in: the pump spout, a hose), z? }` — 3/4
  from above, sorted at its foot. Demo B_pens_trough (+ the pump's bucket in B_pump).
- **`flies`** — `{ type: "flies", x, y | follow: "<actor>" | area: [x0, y0, x1, y1] (thick as smoke round the pens / the food), r? (36), n?
  (24), size? (1.6), speed? (1), color?, at?, until? }` — tiny dark dots buzzing in a cloud (in front). Use n 60–120 over an area for "thick
  as smoke"; read best at zoom ≥ 1.4.
- **Small beats (existing names)**: the cow in barbed wire = pass A `tangled`; the wire cut = `snip_cut` + `bolt_cutters`; she gallops off =
  an animal actor `go { gait: "run" }`; the dead swerve after her = crowd phase `follow { actor: "<cow key>" }` (set-pieces.md); the burning
  bale dragged = prop `hay_bale` + `carry_fire` (set-pieces.md).

## Motion 18 A: trample contact, herd gallop, body heaps (action-detail pass, 2026-11-19)

_From: owner after H2-E038 Mass Kill 1 (15:27–16:22) — the cut went from the dead running to a field of flat bodies in rows; the moment
the herd hits them was hardly shown; the cattle read as flat white blobs, the rear view near the lens stiff._

Code: `channel/h2/stage.js` block "motion 18 pass A" + one-line hooks in `OBJ.stampede.draw` and after it (`OBJ.__stp38`), and in
actorJoints (an actor's kill fall onto the heap). All gated on motion 18 (`cast.json → motion: 18`, or `stage.motion: 18` on one shot);
below it the stampede and `trample` draw exactly as in pass B above. Demo (E038's real stampede shots sh_s5_018 → 030 at motion 18 + T1
side hit with `kill.react`, T2 head-on, T3 a kill wave against a rail): `episodes/H2-E038_farmer_zombie/h2/_demo/m18A_gen.mjs` →
`m18A_demo.json`, sheets `h2/preview/m18A/` (before: `h2/preview/m18A_before/`), regress set `m18_A`. The heaps (where every dead
body ends): ground-fights.md "Motion 18 A".

**Herd at a gallop (automatic, `stampede`):** a four-beat gallop (hind far, hind near, fore far, fore near; each hoof down 42 % of
the stride, folded high in the swing), the body rising and dipping over the planted leg and rocking nose-down / nose-up, head and neck
LOW and pumping, tail streaming; every beast its own size (± 10 %) and phase. A run slanting into the depth draws the side view
foreshortened (a three-quarter view) instead of flipping straight to the front / back drawing. The code FRONT view (coming at the
camera): chest and shoulders with the back beyond, the head held low in front of the chest, forelegs pumping (the swinging leg folds,
its hoof lifts), hind legs between them, hooves; the BACK view (running away): two haunches, cow-hocked hind legs kicking back at the
camera (the hoof soles show), forelegs beyond, the tail flying, ears and horn tips over the shoulders; both roll and bob with the
stride. Dust rises at every hoof strike and stays where it rose (the herd runs out of it). Nothing to write.

**Trample contact (crowd kill `trample`, automatic):** each member is struck by ONE beast (its body, about 2.6 × 1.7 m, not a point),
at the moment that beast reaches it; members inside the herd's band that every beast only just missed are struck at their closest
pass (`reach`, 1.5 body sizes); members clear of the band live. The struck beast jolts (head tossed up, a stumble, a half-step lag).
The hit shows a dry dust burst with clods and straw thrown up and out at the contact point, a puff where the body lands, the body's own
dry puff, eyes shut after 0.12 s — never gore. The falls (`falls` weights, default thrown .55 · under .45; a list with only `thrown` / `under` splits by
itself):
- **thrown** — knocked up and back along the herd's run (1.4–2.8 m, up to 1 m high), turning over in the air, lands, bounces, tumbles
  on 0.4–1.2 m (a full roll when it tumbles far), comes to rest;
- **spun** — struck from the side: spun round (it flips side to side), flung sideways out of the herd's line, falls face down;
- **over** — tossed up over the beast's shoulder (about 1–1.4 m), head over heels, lands almost where it was struck, behind the beast;
- **under** — knocked flat (forward if hit from behind) and dragged 0.7–1.6 m along the run under the hooves, drawn UNDER the herd
  while it passes, jolted each time another beast runs over it;
- **into** — thrown into the next dead one ahead (within 2.4 m): that one goes down too (`knocked`) and the first lands on it (a pile).

Keys: `falls: { thrown, under, spun?, over?, into? }` (weights; writing `spun` / `over` / `into` turns the automatic split off),
`reach?` (1.5), `react?` (below), plus pass B's `at`, `frac`, `jitter`. Every body then rests in the heap (ground-fights.md).
- **Before the hit** the dead react by motion 18 B (fights-combat.md "Motion 18 B": startle, freeze, flee ahead of the herd, stumble,
  turn; crowd `react`); the contact is computed where the member really is. `kill: { trample, react: true | { run, brace, turn } }`
  gives THIS pass's last-metre reactions instead (2.5–5.5 m before the beast: run for it, brace with the arms up, turn to face it);
  write it with crowd `react: false` so the two do not stack. One that runs clear keeps running; one braced and missed stays braced.
- Planner checklist: the victims stand INSIDE the herd's `width` (ground metres) for a clean sweep. A head-on herd (`path` toward the
  camera) starts well short of the horizon: points near the horizon are tens of metres away and the herd takes seconds to arrive
  (avenue_east_dark_night: `path: [[982, 680], [968, 900], [958, 1180]], at: -0.6`, demo T2). Bodies thrown along a side-on run travel
  2–4 m with the herd: keep the crowd a few metres inside the frame on the herd's exit side.
- The crowd's kill list carries the fall each victim really takes (thrown → `thrown`, spun → `spin`, over → `fold`, under → `fwd` /
  `back`, into → `crumple`, knocked → `knees`), so the gates (action-detail SAMEDEATH) count real falls, not one "back".
- The kill RATE of a trample is physical (each victim dies when a beast reaches it): 50+ dead in a 3 s shot (E038 sh_s5_021) still
  drops faster than the eye can count. To make each one read, put fewer dead inside the herd's band, spread them deeper along the
  path, or slow the herd (`speed`) / lengthen it (`len`).

## Hurdles wired / bowing, the show tractor's tow (H2-E038 v08, 2026-11-20)

Code: stage.js block "H2-E038 engine pass v08" (OBJ.hurdles is wrapped: a hurdle row without the new fields draws exactly as before).
- **`hurdles`** (pass B, above) + `wired?: true` (wire twists at every joint, top and bottom: "you and Doyle wire sheep hurdles and bales
  into the gaps"), `stakes?: true` (a stake driven at every joint: "stake sheep hurdles behind the north fence wire"), `bow?: { keys: [[t,
  0..1]] | at + dur + to, u? (0.5: where along the row), w? (0.3 of its length), deg? (48: the lean at 1), dir? (1 toward the camera),
  shake?: false }` — the panels lean in under the press, most at `u`, creaking while it rises ("the hurdles behind its wire bow inward":
  pair it with a `wire_fence { bulge }` at the same u). A `fall` still topples them ("the hurdles lie flat in the mud" = `fall: { at: -1 }`,
  or timed to the dead pushing through); each panel takes the larger of the two angles. Demo V_hurdles (fence_side_night).
- **The show tractor towing the trailer** (Day 7): the old red `tractor` (above; `color` for a green one) pulls `vehicle kind:
  "cattle_trailer"` with `tow: "<tractor id>"` — vehicles.md "Combine harvester, cattle trailer (H2-E038 v08)". Demo V_tow
  (avenue_pens_night). **Two show tractors backed against the fence posts** (Day 29 / 30) = two parked `tractor` objects at the posts
  (`face` toward the field, no `run`), drawn behind the fence's cut-out / `wire_fence` by their `y`; "the north fence bows over the
  tractors" = the `wire_fence` bulge (and `plate_fade` to the lean / gap twins as in pass B).

## Animals pass 1 (2026-11-23): the horse, riding, dogs that fight, animal sound

Owner: "Engine về động vật … làm gói 1 trước". Code: rig `channel/h2/src/rig/98_animals39.js` (the horse, horse / dog / rider poses,
`H2.animalPts`), stage `channel/h2/src/stage/99j_animals39.js` (mount hook + `H2_ANIM39.ride`, one line in `30_shot_runtime.js`), foley
(`pipeline/h2/foley.mjs` animals), fight-gen dog beats. All additive (no motion level). Demos (not the video):
`episodes/H2-E018_teacher_zombie/h2/_demo/anim39_demo.json`, `anim39_close.json`, `FG_dog.fight.json` → `fg_dog_part.json`; regress `m39_check`.

**An animal with no cast entry**: `who: "animal:<species>"` + `key` (+ `dress: { color, headColor, mane, blaze: true, tack: false, saddleCloth,
saddleColor, height }`) — like `who: "generic"` for people. The story's own animals still go in cast.json (`kind: "animal", species`).

### The horse — species `horse`
Bay by default (`color`, `headColor`, `mane` (#1e1611), `blaze: true` = a white stripe down the face); a long head with pricked ears and a
forelock, a mane along the neck, a long tail; tack by default (bridle + bit, saddle on a saddle cloth, girth, stirrup, reins to the pommel;
`tack: false` = bare). Every animal pose and gait: `walk` / `trot` / `run` (the gallop) — a go with no `dur` / `speed` moves at a horse's pace
(walk 1.15×, trot 1.6×, run 1.9× a person's). Poses `rear` (up on the hind legs, forelegs folded), `buck` (hind legs kicked up), `spook`
(head flung up, braced back), `lie`, `fall`, `lie_dead`.

### Riding
- On it from the start: the rider actor `ride: "<horse key>"` (x / y ignored while riding).
- Getting on / off: steps `{ t, mount: { horse: "<key>", dur? (0.8) } }` (the rider stands beside the horse first — walk it there) and
  `{ t, dismount: { dur? (0.7), to?: [x, y] } }` (it lands beside the horse; its later walks start there).
- Every frame the rider sits on the saddle point of the horse's own pose: rising and dipping with the walk / trot / gallop, tilting with a
  `rear` / `buck`. Pose `ride_horse` at a walk / standing, `ride_gallop` (up in the stirrups, crouched forward) at a gallop, `horse_mount`
  while getting on / off. A named pose on the rider keeps the ride legs: `point`, `wave`, an aim pose (`aim` / `pistol_aim` — gunfire from the
  saddle). The rider is drawn in front of the horse (the near leg down its flank).
- **Fighting from the saddle (motion 52, 2026-12-01)**: `ride_strike` (a couched lance at the gallop, sabre / bat blows, a crowd), a long gun in both
  hands, the crossbow, the bow at any gait, the weapon carry — `guide/saddle-combat.md` "On horseback"; gate `saddle-check.mjs`.
- Sound: hooves by gait (below); `rear` / `spook` → a whinny, `buck` → a snort.

### Dogs that fight (any dog: collie / terrier / spaniel / labrador)
- **`bite: { target, part?: "leg" | "arm", hold? (1.2), pull? (14 units), topple?: true, getup? (1.4), lunge?: false, after? (1.4) }`** at t =
  the jaws shut: the dog leaps in from where it is (`lunge`: legs stretched, jaws open; a short step when it is already close), shuts its jaws
  on the near calf (`bite_pull`, braced back) or, reared up, the forearm (`bite_high` — a big dog), tugs (the dead one jerks — a `struggle`
  — and is dragged `pull` units toward it), with `topple` drags it down at the end (a knockdown: it sits down hard and gets up after `getup`),
  then holds its ground snarling (cycle `snarl`: head pumping, jaws snapping) for `after` s. A bite never kills: head blows kill — the hero
  finishes it (a shot / a blow at the downed one).
- **`bark_at: { target?, dur? (1.6), rate? }`** — turns to it and barks (`woof` for the labrador / terrier, the head-up `bark` for the others).
- **`knocked: { dir?, dist? (40 units), getup? (1.2) | false }`** — swatted away: flung back, lands lying, gets up (put the dead one in reach:
  this step does not move it).
- Poses `bite_pull`, `bite_high`, `lunge`, `snarl` + cycle `snarl` for hand-written beats.
- **fight-gen**: a dog teammate (`team: [{ "who": "animal:labrador" | "<cast dog>", "key": "dog", "at": [x, y] }]`) and beats
  `dog_bite { t, by: "dog", target?, part?, hold?, topple?, pull? }` (the dead one comes in like a shot one and is met on its way) and
  `dog_bark { t, by, target?, dur? }`. Follow a topple with the hero's `shot` / blow at that dead one.
- Gates: action-detail reads an animal's head (it has no rig joints): a dog standing still near the dead is IDLE — keep it biting, barking or
  snarling.

### Sound (auto foley, FOLEY_V 8)
Hooves while a horse / cow / deer moves (about one cue a second: `hoof-walk` / `hoof-trot` / `hoof-gallop` by its go gait), the whinny / snort
above, a dog's barks through a bark / woof cycle (`dog-bark`, `dog-bark-small` for the terrier / spaniel), a growl when its jaws shut, a yelp
when knocked. A rider's legs are never heard as steps. Kit groups in pipeline/foley-kit.mjs (sources generated 2026-11-23: horse-hooves-walk,
horse-trot-dirt, horse-gallop-dirt, horse-whinny, horse-snort, dog-growl, dog-yelp).

### Weak-spot pass (same day)
- **Front / back views for every four-legged animal** (horse, dogs, cattle, sheep, deer): actor `view: "front" | "back" | "side" | "auto"` or steps
  `{ t, view }`; at **motion 39** (h2-init writes it) or `view: "auto"` an animal walking / running mostly along the depth turns head-on when it
  comes down the screen and shows its rump when it goes up it. Front = chest, forelegs in front, the face (eyes, muzzle, ears, blaze, bridle);
  back = haunches, hind legs, the tail (a horse's long tail, a dog's wagging, a cow's switch), the back of the head. The gait cycles still move
  the legs (a lifted foot = shorter leg). A rider follows: `ride_horse_front` / `ride_horse_back` (astride, a leg down each side), behind the horse's head
  head-on. Pose `lie_side` = alive on its side (eyes open; `lie_dead` closes them).
- **The rider's far leg** is hidden behind the horse (both legs on one line in `ride_horse` / `ride_gallop`).
- **`knocked: { by: "<key>" }`** — knocked BY that figure: the dog springs into its reach first (when it is not), that figure swats / kicks
  (`z_reach_down` for the dead, `kick` for people) and the dog is flung `dist` (70 units) away in an arc, lands lying, gets up.
- **A small dog biting an arm** (`bite { part: "arm" }` by a dog too small to reach it reared up): it leaps and HANGS off the forearm by its
  jaws (pose `bite_hang`, attached to the dead one, drawn in front of it, legs dangling) for `hold`, the dead one shaking it, then drops off
  and keeps snarling (`topple` still pulls the dead one down).

### Known limits
- Front / back views are drawn straight on (no three-quarter view between them and the side); a horse turning on the spot cuts from side to
  front. Lying animals stay in the side view.
  (Motion 41 below: a view step now turns through the three-quarter view, and a slanting walk draws it.)

## Animals packages 2 + 3 (motion 41, 2026-11-23)

Owner's backlog item (packages 2 / 3 of the animals pass). Code: rig `channel/h2/src/rig/98b_animals41.js`, stage
`channel/h2/src/stage/99m_animals41.js` (+ one-line hooks in `drawAnimal`, `fbDraw` / `animalPts` keys, the stampede rear view in
`85d_motion_18_action_detail.js`). Demos (not the video): `episodes/H2-E018_teacher_zombie/h2/_demo/anim41_demo.json` (+ `anim41_gen.mjs`),
`anim41_close.json` (+ `anim41_close_gen.mjs`), `episodes/H2-E038_farmer_zombie/h2/_demo/anim41_stp.json` (sh_s5_021 at motion 18 vs 41);
regress `m41_check`.

**Motion 41** (h2-init writes it; per shot `stage.motion: 41`) changes how animals already planned draw — nothing to write:
- **Idle life**: a standing / sitting animal looks at who is near (head up / down to their head; over its shoulder when they are behind —
  never at its own rider), its ears flick now and then, hoofed tails (horse, cattle, goat, deer, pig) swish at flies, a cat's tail sways, a
  grazing head comes up chewing every few seconds, a dog wags at a person close by. **Alarm**: a dead one within about 6 m → head up, ears back,
  a dog's tail tucked, a cow's / horse's tail up. Only on a standing / sitting animal: a bite, a run, a carry are never turned off their line.
  Opt out per animal `life: false`; `life: { wag: false, look: false, alarm: false }`; a written `look: "<actor key>"` picks who it watches.
  `life: true` turns it on in an older episode.
- **Three-quarter view on a slanting walk**: a walk / run that goes into the depth at a slant (more than about 20° off the side, less than the
  head-on / from-behind cut-off of motion 39) draws the side view turned into the depth — foreshortened, the near end lower and bigger, the far
  legs higher — instead of a flat side view sliding up / down the screen.
- **Turns**: a `{ t, view }` step between the side and head-on / from-behind turns through the three-quarter view in about 0.3 s (no cut).
- **The gallop head-on / from behind** (actors in the motion-39 front / back views): the body rolls and bobs with the stride; from behind each
  haunch rises over its own planted leg. **The stampede seen from behind** (E038 sh_s5_021, the "stiff rear view near the lens"): the rump bobs
  and rolls harder and sways, each haunch rises over its planted hind leg and drops in the swing, the hind hooves kick higher, the tail flies,
  the head bobs.

**At any level (new keys, additive):**
- **Species** (cast `kind: "animal", species` or `who: "animal:<species>"`, colours by `dress` / `color` / `headColor`):
  - `cat` (ginger; `color` for another coat) — pointed ears, whiskers, a long tail curled up; poses `hiss` (legs drawn in, head low, jaws
    open, ears flat at motion 41), `sit`, `crouch`, `lunge` (a pounce), every gait.
  - `goat` (white; `horn` colour) — curved horns, a goat's beard, ears out sideways, a short tail that flicks; pose `butt` (head down, driving in).
  - `pig` (pink) — round snout, floppy ear, short legs, curly tail; `graze` = rooting.
  - `wolf` (grey, pale muzzle, bushy tail) and `feral_dog` (lean brown, a scar) — long muzzle with a jaw that opens (snarl / lunge / bark /
    `howl`: sitting, muzzle up). **The dog fight kit works for them** (`bite`, `bark_at`, `knocked`, fight-gen `dog_bite` / `dog_bark` with
    `who: "animal:wolf"`): a bite is still never a kill.
  - `chicken` (a bird: white hen, red comb + wattle, tail held up; `dress: { look: { body, headFill, train, wing } }` for a brown hen) —
    bird poses / cycles `stand`, `peck`, `walk`, `run`, `flap`, `fly`, `perch`.
  - Head-on / from-behind drawings for cat, goat, pig (own heads), wolf / feral_dog (the dog head).
- **Three-quarter on purpose**: `view: "q_front"` (turned toward the camera) / `"q_back"` (turned away), on the actor or as steps.
- **A lead on a dog** (a person): `lead: "<dog key>"` or `lead: { dog, len? (80 units, about 1.4 m), hand? (1), heel? (true), side? ("near" |
  "far"), color? (#8a2c1f) }`, or steps `{ t, lead: … }` / `{ t, lead: null }` (unclipped). The rope runs from that hand to the dog's collar,
  hanging slack or drawn straight, behind both figures. **Heel**: through every walk / run of the holder the dog walks / runs beside, a little
  ahead (`side: "far"` = on the far side) — unless the dog has its own `go` steps in that window or `heel: false`. **Held at the end**: a dog
  never gets further than the lead; walking / running past it, it stays at the end, legs still going (it pulls); standing there it takes
  `strain` (leaning into the collar). The holder's hand goes low and forward when slack and reaches out toward the dog when taut.
- **Carrying a small animal** (cat, dog, chicken, piglet, kid goat): a person's `holding: "<animal>"` (+ `hold_how`) from the start, or steps
  `{ t, hold_animal: { target, how?: "arms" | "under_arm" | "up", dur? (0.8) } }` (it crouches, both hands go to the animal, lifts it) and
  `{ t, put_animal: { to?: [x, y], dur? (0.7) } }` (crouches, sets it down in front of it or at `to`; the animal's later steps start there).
  `arms` = curled up across both forearms at the chest (pose `held`); `under_arm` = tucked under the near arm at the hip (a hen); `up` = held
  up in front under its forelegs, hind legs dangling. The animal rides the holder's hands every frame (walks, turns, front / back views), in
  front of the body (behind it in a back view), no shadow.
- Planner notes: walk the holder to the animal before `hold_animal`; the hands are full while holding (no other prop in them). Give a leashed
  dog its own goes only when it should leave the holder's side (a pull, a lunge at a dead one: it stops at the lead's end).

### Known limits (motion 41)
- Sound (added 2026-11-30, P1-5, additive without bumping `FOLEY_V`): `cat-meow` / `cat-hiss`, `goat-bleat` / `goat-butt`, `pig-oink` / `pig-squeal`, `chicken-cluck` / `chicken-squawk`, `wolf-howl` / `wolf-growl` auto-foley groups are in `channel/audio/foley_kit.json` and triggered by `pipeline/h2/foley.mjs` on those 5 species' poses/steps (`hiss`, `call`, `bawl`, `butt`, `graze`/run, `peck`/`flap`/fly, `howl`/`snarl`/`bite_*`). Feral dogs continue to bark and growl as dogs.
- Lying animals and birds stay in the side view; birds have no idle life.
- The three-quarter view is the side drawing turned (a skew), not a drawn 3/4 head; at a steep slant it reads best small / mid frame.
