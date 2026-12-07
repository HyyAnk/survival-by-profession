# H2 guide module — cast-items

Rig items added per story for CAST DESIGN: hair (women's set v2), headwear, body items, facewear, props and poses of each story, W01 crowd mixes.
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).

**Owner rule 2026-11-06: NEVER the `belly` item** (nor any round shape in the middle of a body) — it reads as a disc stuck on the
stick figure. A heavy / huge character = `height`, a `coat`, props; `run.mjs h2-cast` STOPs on `belly`. The item stays in the rig
only so old rendered episodes still patch identically.

_From: Engine pass (H2-E009, 2026-10-22 — pilot, airport)_

- **Hair** `buzz` (bleached-blond buzz cut), `dreads_up` (grey dreadlocks tied up on the crown). **Facewear** `moustache` with
  `handlebar: true`. **Body** `guitar_case` (on the back), `neck_pillow` (travel pillow round the neck). **Props**: `guitar` (by the
  neck along the forearm, swung like a club), `golf_club`, `walking_stick` (upright, foot on the floor), `megaphone_orange` (Clara's
  cabin megaphone with its siren button), `whisky` (amber bottle, upright), `box_tins` and `cushion` (both hands), `watch` (hangs
  by its strap). W01 crowd mix `airport` (travellers with neck pillows / backpacks / coats, cabin crew, pilots, ground crew in
  orange with ear defenders, security, suits + plain dead).

**Engine pass (H2-E010, 2026-10-22 — singer, stadium):**
- **Hair** `twin_braids` (women's set v2: one cap with a centre parting + two short braids to the shoulders; side view = one braid
  behind the nape). **Headwear** `cat_ears` (thin headband + two cat ears; `shield` = inner-ear colour; it is "light-up": add a
  small soft `glow` with `follow` in the dark). **Body** `earpiece` (coiled clear wire from the ear into the collar),
  `lanyard_passes` (a lanyard with a fan of three laminated passes; `keys: true` hangs the van keys on it), `bow_tie`,
  `glow_sticks` (neon loop round the neck with a halo; `color`). Ear defenders round the neck = `headset_neck` in orange.
- **Props**: `mic_gold` (gold wireless mic, grille forward along the forearm — raise it to the mouth with a hand IK / pose mixer),
  `rake` (steel garden rake, swung like a club), `laptop` (battered open laptop, 3/4 view with a lit screen; free prop on the floor
  or on the knees, `scale` = figure s / 100; held flat in both hands with carry), `cable_jack` (black cable with a gold jack plug
  held out), `gloves` (a pair of green gardening gloves hanging, upright), `marker`, `pass_card` (one laminated pass held up,
  upright; `text` = handwriting, "\n" for new lines — small at normal size: push in ≈ 2× or add a `paper` object for the words).

_From: Engine pass (H2-E010, 2026-10-22 — singer, stadium)_

- W01 crowd mix `stadium` (concertgoers in plain tees, glow sticks, a bucket hat, stewards in plain dark jackets + plain dead).

_From: Engine pass (H2-E018 v05, 2026-11-06 — teacher, the point and the screen)_

- **Props**: `safety_screen` (the clear demo-bench safety screen, chest-wide, half a riot shield's height, dark weighted foot bar,
  held up in front by its back handle: CARRY upright) and `lab_point` (a lab-stand steel rod ground to a point, ≈ arm span:
  along the forearm, short butt behind the fist; arm forward = a thrust). The pair: `prop` = lab_point in the strong hand,
  `prop2` = safety_screen in the other (screen up, point driven over / past its edge).

_From: Engine pass (H2-E012, 2026-10-24 — police officer, prison)_

- **Body**: `belt_cuffs` (silver handcuffs hanging at the belt), `fob_watch` (a nurse's white watch on the left chest),
  `glasses_cord` (reading glasses on a cord on the chest), `cuff_wrist` (one handcuff locked on a wrist, the open second cuff
  dangling; `hand` 0|1).
- **Props**: `pepper_spray` (small black canister, nozzle forward — point it; the mist = a pale `smoke`), `riot_shield` (a tall
  clear shield held up in front of the body: CARRY upright), `drip_stand` (steel drip stand swung like a club, wheeled base at the
  far end), `snooker_cue` (carried upright like a staff, butt on the floor), `book_bag` (canvas bag of books hanging) /
  `book_bag_held` (hugged in both arms), `noodle_stack` (an armful of noodle packs, both hands), `lantern` (hurricane lantern
  hanging: add a warm `glow` following the hand), `spade`, `bat` (wooden club bat), `biscuits` (a packet held up), `bowl`
  (an empty tin bowl). W01 mixes `prison` (dead prisoners in maroon tracksuits + dead prison officers in white shirts and black
  ties) and `avonley` (street dead + escaped prisoners); variant `zp_police` = a dead police officer in a navy stab vest.

**Engine pass (H2-E011, 2026-10-24 — train conductor, Ardmoor Central; rig items):**
- **Hair** `side_plait` (women's set v2, now in the hair catalog / registry with `twin_braids`: one seamless outline — a cap
  with a side parting and ONE long plait over the near shoulder down to the chest, lumpy braided segments + a band and tuft at
  the tip; back view = the plait's root running over the left shoulder), `afro` (a big round afro ≈ 1.5 × the head, scalloped
  edge, the face left open). **Facewear** `sideburns` (bushy mutton chops ear → jaw with tufted edges, no moustache, no chin
  beard; drawn under the eyes / mouth like the beard; default `#dcd9d0` so white chops read on a white head; back view = two tufts
  at the head's edge). **Headwear** `conductor_cap` (flat-topped railway peaked cap: crown `color` default burgundy `#6e1f2e`,
  straight `band` default near-black, short glossy black `peak` — new generic third colour: any headwear may now give
  `peak` / `peakHi` paths, cast field `peak` = its colour; no badge). Short hair shows under it at the back and sides.
- **Body** `hoops` (big silver hoop earrings `color` `#c9ccd1`, `r` (2.7): side view one, front / back both — drawn in the head
  group so they turn with the head, over hair), `pocket_watch` (silver watch on a chain looped from a coat button to the watch at
  the hip; `lace: true` = on a tan bootlace round the neck, the watch on the chest, `laceColor`), `dog_in_coat` (a small brown
  terrier's head peeking out of the coat front at chest height under a coat-coloured lapel — `color`, `dark`, `coat` (default: the
  figure's jacket colour), `scale`; front view = the dog face-on in a V collar; back view hidden), `shorts` (`color`, thighs to
  above the knee), `shoulder_bag` (commuter bag on a strap across the body, flat bag at the hip; `color`).

_From: Engine pass (H2-E013, 2026-10-24 — bus driver, school)_

- **Hair** `short_curls` (women's set v2 — Priya; in the hair catalog / registry / init lists), `mullet` (Dutch: spiky crown + fringe, long
  shaggy tail behind to the shoulders). **Headwear** `aviators` (pushed up on the head: gold frame `color`, dark lenses `lens`, white glint;
  reads over a black buzz cut), `hairnet` (translucent net + mesh + elastic edge, `color`; its own cut over a `top_bun`, a fitted cap
  over a bald / short-haired head), `bike_helmet` (black shell with vent cut-outs, short visor, thin chin strap; the hair shows under the
  edge and through the vents), `headband` (`color`). Engine: headwear may now set `fillRule`, `opacity`, `strokeW`, `bandKey` / `bandFill`
  ("same" = its own colour), `peakFill`, stroke `lines` (`lineColor` / `lineW` / `lineOpacity`), `peakHi` without a peak (`hiColor`,
  `hiW`) and `byHair: { <hair style>: { side, front, back, band?, lines? } }`.
- **Body** `stopwatch_cord` (orange stopwatch on a dark cord on the chest; `color`, `cord`), `tow_hook` (heavy steel hook on a black strap
  over the shoulder, the hook at the back hip; `color` = strap, `hook`), `clicker` (silver tally counter dangling from the near wrist;
  `hand` 0|1), `belt_bottle` (steel bottle clipped at the hip; `color`).
- **Props** (with cast `carry`; upright ones are also in rig `PROP_UPRIGHT`): `stopwatch` (held up, face to the viewer: `hold_phone` /
  `point`), `clicker` (tally counter in the fist), `bus_mirror` (the big round crossview mirror: carried at the side, the hand on its top rim;
  `{ type: "bus_mirror", grip: "stalk", upright: false }` + `raise_hand` = held up by its stalk; a free `prop` object = the stalk planted
  in the ground, the disc on top — "jamming mirrors into the mud"; `tape: true`), `bus_mirror_small` (the inside rear-view mirror held up
  above the head in both hands), `mirror_bundle` (round bundle in grey cloth, string-tied, carried at the side), `steel_bottle`,
  `first_aid_box` (by its handle along the forearm: hangs, and swings like a club with `swing_wind` → `swing_through`), `padlock_bunch`
  (hangs from the hand; as a free `prop` on a door handle `rattle: [[t0, t1]]` or `shake: [[t, dur, amp]]` jiggles the bunch and each
  lock — any free prop takes `rattle` / `shake` now), `mop` (handle through the fist along the forearm, head to the floor; jammed through
  door handles = a free `prop` with `rot: 90`), `bread_crate` (crate of loaves in both hands), `oat_bag` (drawstring bag; a `rope` `load`),
  `bench` (free floor prop 70 × 26 units, or carried in both hands pointing forward — with pose `shove` / `push` the arms lock out and it
  rams ahead: CARRY rules may now carry `poses: { <pose>: { arm, arm2 } }`), `ladder` (free prop). A prop with `carry: false` (or the
  stalk grip) opts out of its CARRY arms.
- **Poses / cycles**: pose `hatch_lean`, cycle `bang`. **W01**: mixes `school` (the dead of Greystone High: `zsc_blazer`, `zsc_blazer_fair`,
  `zsc_blazer_dark`, `zsc_blazer_long`, `zsc_blazer_pony` — the majority — teachers `zsc_tweed`, `zsc_cardigan`, `zsc_lanyard`, dinner
  lady `zsc_tabard`, + `z_plain`) and `hadleigh` (the city: plain / tie / cap / long hair / strands / beanie, a few blazers, `zh_nurse`,
  `zh_patient`, `za_suit`, supermarket `zsc_shop`); see W01 `note_school`. The cast book's zombie page now shows the mixes the cast
  note names (+ street) once the W01 kit is too big for one page.

_From: Engine pass (H2-E014, 2026-10-25 — surgeon, hospital: rig items)_

- **Hair** `long_straight` (women's set v2 — Maya; in the hair catalog / registry / init / sheets lists): long, straight, glossy, a blunt
  hem just below the shoulders, side parting on the figure's right. **Streak** (generic): `hair: { style, color, streak: "#f2f0ea" }` draws
  the style's `streak: { side, front, back, under: { side, front, back } }` shapes in that colour (over the hair / over the hanging mass) —
  only long_straight has them: side view a white forelock along the fringe; front view parting → fringe swoop → down the screen-right
  curtain to the hem; back view down the back length. Maya = `{ style: "long_straight", color: "#141414", streak: "#f2f0ea" }`.
  `high_top` (men's black high-top fade: short faded sides, a tall flat-topped block with a line-up at the forehead). Styles may now set
  `gloss: { side, front, back }` = soft white sheen strokes (long_straight's shine, high_top's lighter faded sides).
- **Body** `chest_radio` (black two-way radio clipped high on the left chest, stubby antenna up past the shoulder, grey grille; hidden in
  back view; `color`), `mask_neck` (white surgical mask hanging round the neck under the chin, 2 pleat lines, ear loops; hidden in back
  view; `color` #eef3f4), `plaster` (plaster-of-Paris casts drawn OVER the stick lines: `arms: [0, 1]` = forearm from just below the elbow
  to the knuckles, `legs: [0, 1]` = shin knee → ankle, `hand: 0|1` = a hand-and-wrist splint (white mitt, fingers straight), `soft: true` =
  wet, sagging, greyer #d9d6cc with a drip; `color` #f4f2ea).
- **Props** (no CARRY entries needed: upright ones are in rig `PROP_UPRIGHT`): `umbrella` (`color` #c8237a; closed = along the forearm —
  arm hanging = a walking stick with the hook handle up and the spike on the floor, arm forward (`point` / `reach_forward`) = held like a
  spear, tip forward; `open: true` = screen-up over the head from the hand — 8 ribs, scalloped hem, ≈ 20 units of shaft under the canopy:
  raise the hand (`raise_hand`) so the canopy clears the head), `tv_camera` (plain dark grey broadcast camera ON THE FIGURE'S RIGHT
  SHOULDER whatever the hand: side view along the shoulder behind the head, lens forward past the face; front view lens to us at
  screen-left; back view the battery end at screen-right — put the hand on the lens with new pose `cam_shoulder` (side)), `doctor_bag`
  (brown leather Gladstone bag hanging by its handle, brass clasp; `color` #7a4a2a), `capsule` (clear pneumatic-tube sample capsule held up
  by its lower cap: blue end caps `color`, a phone inside), `water_drum` (blue 25 L drum with a screw cap, carried by its top handle;
  `back: true` = strapped on the back — side view behind the back, back view over it, front view only the straps; the hands stay free;
  `color` #2f6fd0), `scope` (flexible endoscope: black handpiece in the fist, a thin black cable bowing out along the forearm, silver tip
  with a tiny light; `len` default 34), `salt_sachet` (tiny white paper sachet torn open, held up), `gloves_blue` (a pair of blue nitrile
  gloves hanging; `color` — `gloves` keeps its fixed gardening greens). Changing `open` (umbrella) or `back` (drum) mid-shot redraws the
  prop.

_From: Engine pass (H2-E014, 2026-10-25 — surgeon, hospital: stage objects)_

- **W01 crowd mixes** (see W01 `note_ravelin`): new hospital dead `zh_theatre` (green theatre scrubs #3f8a6a + pale-green paper
  cap), `zh_theatre_glasses` (+ round glasses), `zh_pharmacy` (pale-green tunic #b9d8c2), `zh_porter_orange` (rust-orange polo
  #c0602a — `polo` works in variants), `zh_gown` (pale-blue gown, coat length), `zh_gown_plait` (gown + long grey `side_plait`).
  Mixes `ravelin_hospital` (wards / theatres / stairwells / helipad: mostly staff + patients), `ravelin` (the city: street dead + a
  few hospital), `ravelin_banks` (the huge riverbank crowd: street + office + shop + every hospital variant, long hair, strands).

_From: Engine pass (H2-E020)_

- **Hair `curly_puff`** (women's set v2 — Petra; in the catalog / init / sheets lists): dark curly hair pulled up tight and tied
  HIGH in one big round curly puff on the crown (a pineapple puff). One seamless outline: the sleek pulled-back cap with a soft
  hairline + the scalloped puff (side view: a little behind the crown; front / back: centred); curl strokes in the puff, the tie
  line at its base. `{ "style": "curly_puff", "color": "#1b1b1d" }`.
- **Body `tool_roll`** `{ type, color? (#f07a1a), strap? (#2b2b2b), at?: "back" | "hip" }` — Petra's bright orange canvas tool
  roll, rolled and tied with two dark straps. `back` (default): across the back on a strap running diagonally over the chest
  (side: behind the shoulder; front: the strap + the roll's end over the shoulder; back: diagonal across the back); `hip`: hanging
  level at the back hip from a strap over the far shoulder. **Prop `tool_roll`**: rolled, hanging level below the fist by its strap;
  `open: true` = unrolled flat on the floor (free `prop`, origin = the floor; squashed in perspective) with a spanner, two
  screwdrivers (red / yellow), pliers and a nut driver in its slots; `open: "top"` = the same seen from above (close-up / insert).
- **Body `mittens`** `{ type, color? }` — socks pulled over both hands (a soft mitt with a cuff up the wrist). **Headwear
  `scarf_ears`** `{ type, color? (#b8473a) }` — a scarf wrapped over the head and both ears, knotted under the chin (face open).
- **Props**: `cable_reel` (yellow-flanged drum of fat black cable on a steel A-frame, carried by its top handle; `shoulder: true` =
  on the shoulder behind the head (pose `carry_shoulder`); `floor: true` = origin at its feet for a free prop; the cable paying out
  = a stage `rope { style: "hose", w: 3, from: <drum>, to: { actor, hand } | [x, y] }`), `granules_tub` (white tub on a wire handle,
  blue granules, a blue scoop standing in it; `scoop: false`), `bin_bag` (black, hanging by its knotted neck; `open: true` = held
  open by the gathered mouth; `fill` 0.2..1 = how full — a later step `prop: { type: "bin_bag", open: true, fill: 0.9 }` swells it as
  things go in; drop things in with free `prop` objects `go`-ing to its mouth), `bread_loaf` (round crusty cob, three score marks;
  `steam: true` = warm, wisps rising — held or a free prop), `peach_tin` (peach-orange label with a plain peach, no letters; `tin`
  now also takes `color` for its label), `chair` (plastic canteen chair, `color` (#2f7fc0); held by the top of its back and swung
  like a club: `swing_wind` → `swing_through`, or a `strike` with `smear: { tip: 45 }`; free prop `stand: true` = standing on the
  floor), `champagne_bucket` (silver ice bucket, ring handles, ice, a green bottle neck with gold foil; `bottle: false`; origin =
  the rim — on a table: y = table top − 13·scale), `joystick` (camera three's control box: stick, red button, a lead; held flat in
  the palm with `hold_phone`, or a free prop on a desk, origin = its bottom), `sofa` (plain dark leather three-seater seen long side
  on, ≈ 2 m: free prop, origin = the floor under its middle, `scale` ≈ the figures' s, `color`; shove it with `go: { to, at, dur,
  ease }` and an actor in pose `push` beside it; `layer: "actors"` sorts it with people; `rot` a few degrees = one end jammed on a
  door). `clipboard` takes `color` (You's blue clipboard: `#2f6fd0`; the default stays tan). Already in the kit and fine for this
  story: `megaphone`, `hand_bell`, `fire_extinguisher`, `champagne`, `shotgun`, `tv_camera`, `torch`, `bike_lock`, `box_tins`, `tin`,
  `bucket`, `bar_stool`, body `scarf`, `gloves_white`, `overalls`, `tool_belt`, VEH `lorry`, `van`, SPECIES `rook`, OBJ `beam`,
  `screen`, `rolldoor`, `ringwaves`.
- **Poses**: `hold_chest` (a flat thing — the clipboard — clutched to the chest), `megaphone_up` (the hand raised to the mouth —
  give the megaphone `rot: 180` so the cone points forward: `prop: { type: "megaphone", rot: 180 }`), `z_reach_up` / `z_front_up`
  (the dead reaching UP, head tipped back: side / face-on — under the Sponsors' Box, at a high window).

## Cast items (H2-E025 tank)
Rig pass for the tank commander (Brennock Yard → Varne, 2026-11-02; `channel/h2/rig.js` block "H2-E025"). Test page:
every item drawn and checked in the cast book `episodes/H2-E025_tank-commander_zombie/h2/sheets/png/`.
- **Tank crew coverall** = body `overalls` + `jacket` (length `jacket`) in ONE olive (`#5f6b45`), overalls FIRST so the jacket
  hides the bib straps: a one-piece. The three coverall men are told apart by the head: You = dark `messy_short` + black
  `headset_neck` (`#1d1f21`); Garvey = bald + grey `moustache`, 1.1 tall, line 3; Tully = black `curly` + sand `scarf`, 1.06,
  line 2.3; Rhys (Day 0) = bald + `freckles`, 0.92.
- **Hair** `side_shave` (women's set v2, Isla; registry + catalog + init + sheets lists): short black hair, one side clipped,
  the long top swept over and down to the cheek on the other side. Give the cast hair `streak` = the stubble shade
  (`{ style: "side_shave", color: "#141414", streak: "#9a9ea2" }`): side view = the long top outlined + a flat grey stubble
  patch inside the head outline; front / back = the clipped crescent. Men: `flat_top` (Doyle: the `high_top` block pressed
  down to ≈ 2.5 units over the crown, faded sides; no band line).
- **Body** `evac_tag` `{ color?, string?, stamp?: true | "#3f9a4a" }` — a white paper evacuation tag on a string round the
  neck, hanging STRAIGHT DOWN from the chest whatever the lean (a hunched zombie's tag dangles); two faint grey scribble lines,
  never letters. The Brennock dead have NO stamp (the mystery); `stamp: true` = the green checkpoint ring (an insert or a
  living evacuee for contrast). `cassock` `{ color? (#1c1c1f), collar?: "#f4f2ec" | false }` — the priest's robe to the ankles
  (the hem follows the legs, flares in a walk), long sleeves, a small white collar tab. `padded_jacket` `{ color }` — a puffy
  jacket bulging at the sides, thick sleeves, a high padded collar; one solid colour (the dead lorry driver, `dead@lorry`).
- **Props** `firing_box` `{ plunger?: 0..1, lamp?: true, cable?: units (34) | false, color? }` — the demolition firing
  device: a small green box, a T plunger on top (0 = up, 1 = pushed home), a red ready lamp, a cable hanging from its foot.
  Screen-up; carried in both hands at the chest with the cast `carry` override (`"carry": { "firing_box": { "upright": true,
  "arm": [16, -58], "both": true } }` — already in this cast). Change `plunger` / `lamp` per step (`prop: { type:
  "firing_box", hand: 1, lamp: true }` → `{ …, plunger: 1 }` at the fire line); the box redraws from the step's prop.
  **A readable push (2026-11-03)**: `push: t` (shot s) drives the T straight DOWN over the 0.14 s before t, then the lamp turns
  green (`prop: { type: "firing_box", hand: 1, lamp: true, push: 6.2 }`); or key it yourself `plunger: [[6.0, 0], [6.2, 1]]`;
  `lamp: true | [[t0, t1], …]`. Free stage prop `{ type: "prop", prop: "firing_box", x, y, scale }`: `y` = the ground under the
  box (its foot), the cable lies along the ground (`cable` units, − = to the right), the ink thins at a big `scale` (≈ 30 fills
  a close shot); same `plunger` / `push` / `lamp` keys. For the box in its sandbag nest prefer the stage object `firing_box`
  (Engine pass rail, Yard pieces). `belt_box` `{ full?: true, color? }` — the olive machine-gun ammunition box, lid open,
  carried by its handle (empty = Rhys's empty box; `full` = a brass belt over the lip). Radio = `walkie` with `color:
  "#2f3328"` (a dark troop radio), the handset = `handset`. Water / fuel = `jerrycan` (`level`, `color`).
- **Signal lamp Morse**: `signal_lamp` takes `morse: "TWO TWO ALIVE"` (letters / digits, or raw `".-- / -.."`), `t0` (s, when
  the message starts on the figure clock = shot time), `unit` (s per dot, 0.2 default: dash 3, letter gap 3, word gap 7) and
  loops after a 10-unit pause (`loop: false` = once). The lens, halo and beam switch on/off exactly with the code (held, or as
  a free `prop` object on the silo top). Since this pass every signal lamp is drawn lit + dark, so a later step may switch
  `light: "off"` ↔ lit or start a `morse` without a redraw (the lit colour = the first step's `light`). `window.H2.morseOn(t, t0, msg, unit, loop)` gives the same timing for a matching
  `glow` / SFX clicks (the stage `glow { code }` is a fixed generic pattern, not real Morse). Keep messages short on screen
  (≈ 0.2 s units: "TWO TWO ALIVE" ≈ 9 s).
- **Sledgehammer in both hands** (prop `sledgehammer` in hand 1; the other fist rides ON the handle via the pose's `grip2`):
  `sledge_ready` (port, head up) · `sledge_rest` (head on the ground, leaning on the shaft) · `sledge_lift` (raised up beside
  the shoulder) · `sledge_wind` (overhead, head behind) → `sledge_chop` (flat at head height ahead: a head blow, `reachTip`
  44) · `sledge_swing_wind` (drawn back flat at shoulder height) → `sledge_chop` · `sledge_lift` → `sledge_smash` (down onto a
  lock / hasp at waist height or the ground, `reachTip` 44). As a blow: `strike: { target, wind: "sledge_wind", pose:
  "sledge_chop", pt: "head", weight: "kill", smear: { hand: 1, tip: 44 } }`; a padlock / container hasp: `sledge_lift` →
  `sledge_smash` with SFX. Do NOT use the generic `swing_*` poses with the sledgehammer (their forearm points the head the
  wrong way). Carried in one hand it hangs, head on the ground.
- **W01 crowd mixes** (`channel/h2/worlds/W01.json`): `brennock` (the dead INSIDE Brennock: evacuees `zbr_tag*` with the
  tag + a few untagged), `train` (the rear carriages: tagged travellers in coats), `varne` (Varne's dead — the bridge on Day 0,
  the tunnel, the city, the docks: NO tags; street + city + dockers' overalls). Variant `zbr_lorry` = the padded-jacket lorry
  driver. Cast `dead@*` mirrors them for named single figures.

## Cast items (H2-E026)
Rig pass for the sculptor (Kingsford Exhibition Centre → Saint Mark's, 2026-11-03; `channel/h2/rig.js` block "H2-E026 cast").
Checked in the cast book `episodes/H2-E026_sculptor_zombie/h2/sheets/png/`. Swords, the sheath and the replica blades are the
separate "H2-E026 sword kit" block.
- **Headwear** `moto_helmet` `{ color? (#18191c), visor? (#2c3542), up?: true }` — the Knight's glossy black full-face motorcycle
  helmet, bigger than the head (shell + chin bar). Visor DOWN (default) = a dark smoked window over the whole face: eyes and mouth
  are hidden, never draw an expression on it. `up: true` = the visor raised onto the brow, the face shows through the opening (eyes
  + mouth; the chin bar stays). List hair `bald` under it (nothing pokes out). Side / front / back views; one glint, no stripes.
- **Prop** `moto_helmet` (same options) — held by its chin edge, dome away from the fist (hanging at the side, tucked, swung). Free
  on the floor: `{ type: "prop", prop: "moto_helmet", x, y, scale, rot: 180 }` sits it dome-up (origin = the chin edge on the
  ground). Day 60: the helmet comes off → `jack@unhelmed` + this prop.
- **Body** `fencing_jacket` `{ color? (#f7f6f1), hem?: "torn", torn? }` — Anna's plain white fencing jacket (the jacket item +
  a high stand collar; no closure line drawn: look rule). `hem: "torn"` = cut short with a ragged hem (her strips became your
  bandage, `anna@stripped`). `fencing_mask` `{ color? (#1b1b1d) }` — a black mesh fencing mask clipped to the belt, hanging
  straight down at the hip (front view: beside the screen-left thigh; back view: the other side).
- **Body** `arm_guard` `{ hand?: 1, color? (#7a4a28), torn?: true, lining? (#d9c39a) }` — Jack's brown leather stage-fight bracer
  on ONE forearm. Jack's is on hand 1 = his LEFT in front view (the guide's hand rule) = the sword hand (the First is a hand-1 prop).
  `torn` = the outer half bitten open to the pale lining with a leather flap hanging (from the end of Day 0 on).
- **Torn sleeves** (generic, 2026-11-03): `jacket`, `padded_jacket` and `fencing_jacket` take `torn: { hand?: 1, at?: 0.6 }` (or a
  list) — that sleeve ends at `at` along the sleeve (0 shoulder … 0.5 elbow … 1 cuff) with a ragged edge, the bare stick arm below.
  You = `{ hand: 1, at: 0.62 }` (cut below the elbow in the Day 30 duel), Nick = `{ hand: 1, at: 0.14 }` (torn off at the shoulder,
  Day 23). In a plain side-view stand the full far sleeve still shows behind; the tear reads once the arms separate.
- **Body** `camera_strap` `{ color? (#1b1c1f), strap?, camera?: false }` — Nick's small black camera hanging on a strap round the
  neck (side view: lens forward; back view: only the strap). `camera: false` (`nick@filming`) = only the strap: the camera is in his
  hand as **prop** `video_cam` (a small black handheld camcorder, screen-up, lens forward, red record dot; pose `hold_phone`).
- **Body** `shoulder_cloth` `{ hand?: 1, color? (#f6f4ee) }` — Pete's white tea towel folded over one shoulder (side view: an end
  down the chest and one down the back; front / back view on the `hand` side). Pete = `belly` + `apron` (burgundy) + this.
- **Body** `boxing_robe` `{ color? (#d4a531), belt? }` — Ray's gold boxing robe: the cassock cut without its collar tab + a tied belt
  (knot + two tails) + a tone-on-tone shawl lapel. `wrist_plaster` `{ hand?: 0, color? (#e2b98f) }` — a small skin-coloured sticking
  plaster across one wrist (Ray's bite, Day 0; reads in a close shot).
- **Prop** `mic_hand` `{ color? }` — Lucy's black handheld mic with a silver grille (held like `mic_gold`).
- **You** — hand 1 = his RIGHT (the sword hand; the cut sleeve and the Day 55 bandage = `wrist_tape { hand: 1 }` are on it); from
  Day 57 he fights LEFT-handed: give the sword prop `hand: 0`. Variants by where the sword is: `you` (no sword on the body: Day 0
  and every rest in a safe place), `@sheath`, `@torn` (rest) / `@cutsleeve` (out) Day 30+, `@bandage` / `@bandage_rest` Day 55+,
  `@left` (sheath moved, hilt over the LEFT shoulder) Day 57+.
- **W01 crowd mixes**: `exhibition` (the opening-night dead of Hall One: `zx_dinner*` black dinner suits with bow ties, `zx_gown_*`
  emerald / navy / plum / gold gowns + the gala `zg_*`, waiters in black with a white serviette `zx_waiter` / `ze_waiter`, event
  crew `zx_crew`) and `kingsford` (the city, canal and river dead: coats, parkas, hoodies, a dress + a few gala strays). Living
  crowds: `generic_humans` = the Day 0 guests in evening dress; the 200 survivors = crowd `who: ["survivor", "survivor@b", …]`,
  Jack's crew = `who: ["crew", "crew@b", "crew@c", "crew@d", …]` (hoods up; torches = actor props + `glow`).

## Cast items (H2-E027)

Rig items for the F1 driver story (`channel/h2/rig.js`, block `── H2-E027 cast items ──`). Cast: `episodes/H2-E027_f1-driver_zombie/h2/cast.json`
(its `design_note`s say which item is whose). Test page of every pose / prop below: scratch only (re-make one with `H2.figure` + `H2.draw`).

- **Hair** `dutch_plait` (women's set v2, Nina): one raised plait along the crown from the brow to the nape (a ridge of braid lobes on the
  head outline, chevrons inside) that hangs on as ONE thick plait down the back to the waist; side view: the hanging plait is an `under`
  mass behind the body; back view: down the middle of the back; front view: hidden (only the ridge on top). `tip` = the plait's end
  (stage grip `at: "braid"`). Registered in the women's lists (`sheets.mjs`, `init.mjs`, `hair-catalog.mjs`). `long_dreads` (men's,
  the courier): a scalloped cap + long locks hanging to the shoulders as separate outlined capsules — reads under `bike_helmet`.
  `comb_over` (men's, the first buyer): a thin sheet combed over the dome from a low parting + a fringe round the back / tufts at the ears.
- **Headwear** `race_helmet` `{ color? (gold #d9a91e), visor? (#1f262e), up?: true }`: a gold full-face racing helmet a little bigger
  than the head, a NARROW dark visor at the eyes, a small rear spoiler, gloss strokes. Visor down = the face is hidden (you@helmet);
  `up: true` = the visor raised onto the brow and the eyes show through the eye port (you@visorup, use it when the face must read in a
  car). Hide the hair under it (variant `hair: bald`). `headset` (Leo): black band over the head, one ear cup, a boom mic to the mouth.
- **Facewear** `walrus_big` `{ color?, strand? }` (Hugo): a thick bushy walrus moustache over the upper lip, drooping past both mouth
  corners, ragged tufts + strand lines (init/frame hooks); the talking mouth shows under its fringe (`mouthDy` 2.6). The older smaller
  `walrus` (Pell) is unchanged. Never on the protagonist (h2-cast STOPs on beard / moustache there).
- **Body** `race_suit` `{ color }` = a one-piece racing suit (sleeves to the wrist, legs to the ankle, a small stand collar; one solid
  colour — no patches / stripes / zips); you = white `#f4f3ee`, Act 2 `@worn` `#d9d3c3`; zombies in red / grey race suits in W01.
  `trousers` `{ color }` = plain full-length trousers (the presenter's cream suit = jacket + trousers in one colour). `laser_strap`
  `{ color?, laser?: false }` = Nina's orange laser measure on a strap across the body, hanging at the near hip; `laser: false` (nina@measuring)
  = only the strap while the measure is in her hand. `flag_belt` `{ color?, pole? }` = Hugo's green flag rolled on its short pole, tucked
  in the belt (hugo@noflag once it is in his hand or wedged in the stair door). `bow_tie` options: `loose: true` (untied: two ribbon ends
  hanging) and `shirt: true | colour` (a white shirt-front V under the tie — a black tie on a black jacket finally reads; the guests,
  the tuxedo dead and W01 `zmh_suit` use it).
- **Props** (hand 1 by default; local +y = along the forearm):
  - `race_helmet` `{ up?, color?, hold? }` — default: held by the chin edge, dome away from the fist (hanging at the side; swung with
    `swing_wind` → `swing_through` or `swing_high`; rammed with `lunge` / `reach_forward`; smashing a window). `hold: "arm"`
    = carried UNDER THE ARM against the hip, upright, visor forward (it places itself from the elbow / hand; front view: at the hand) —
    pair it with pose `helmet_carry`. Lost on Day 55: you@wet / you@nohelmet have no race_helmet in `props`.
  - `laser_measure` `{ color?, on?: true }` — the orange device along the forearm, lens at the far end (`on` = a red dot). The BEAM is
    the stage object `laser_measure` (Engine pass H2-E027 set pieces); its exact origin = `H2.toolTip(J, H2.LASER.tip)` (hand 1). Pose
    `laser_aim` (arm out at eye height).
  - `gas_lance` — black grip, steel wand (≈ 34 units), brass nozzle, a hose trailing back from the grip. Pose `lance_aim` (the wand level
    at chest height; Day 0 Nina at your chest).
  - `green_flag` `{ color?, pole?, furl?: true }` — a short pole with a green cloth near the tip; the cloth ripples on the figure clock
    (`__tick`); `furl` = rolled on the pole. Poses `flag_low` (lowered ahead, Day 0), cycle `flag_wave` (overhead, side to side). Wedged
    through door handles = a free `prop` object `{ type: "green_flag", rot: 90, furl? }` across the handles.
  - `water_crate` (a blue crate of six bottles) and `bar_box` (an open cardboard box of energy bars, plain wrappers) — both hands: the
    cast's top-level `carry` sets `{ upright, arm: [16, −54], both }` (pose `carry_front` or any walk).
  - `wing_mirror` (a car wing mirror twisted off by its stalk, glass class `h2-mirror`) — pose `mirror_up`; the flash = stage
    `mirror_flash { follow: "you", mirror: "wing" | false }`. `tweezers` (tiny, hold_phone). `wheelchair` — a FREE floor prop (upright,
    origin = the floor under the front of the seat, facing right, seat top at y −24, big rear wheel, front caster, push handles): sit a
    figure with `sit_chair` at x ≈ −1 of it, or leave it empty beside the first buyer.
  - Existing props the story uses: `bar_stool` (the café stool, swung), `hand_bell` (Leo; arm level → `rot: 90` so the bell hangs below
    the fist; rung = stage `bell_ring`), `map` (the folded map with a red line), `mic_hand` (presenter), `bucket_full` (Hugo's ankle),
    `torch`, `bottle_water`, `blanket` (body item: two figures under one blanket = one each, same colour: you@blanket + nina@blanket).
- **Poses** (side view facing right): `drive` (seated in a car: hip low, legs forward to the pedals, both hands on a wheel ahead of the
  chest at ≈ [15, −51]) · `drive_brace` (arms locked, leaning back, head up — the jump / the landing) · `helmet_carry` · `laser_aim` ·
  `lance_aim` · `push_car` (low and long, both arms straight to the boot at ≈ 0.52 of the figure height) · `shake_hand` (two figures
  facing each other ≈ 34 units apart: the hands meet at x 17) · `rail_lean` (outside the banister, leaning back, both hands on the rail at
  chest height) · `rail_hang` (hanging from a rail overhead, legs dangling) · `drag_back` (walking backwards, hands low ahead: dragging
  Nina through the window; the dragged one = `lie_back` / `draped` moved with `on`) · `sit_bucket` (sitting, the near leg out straight to a
  bucket at x ≈ 40, propped on the hands) · `mirror_up` · `flag_low`. Cycles: `chain_pull` (hand over hand down a hanging chain 10 units
  ahead — the shutter; rate ≈ 0.8) · `winch` `{ x, y, r }` (turning a wall winch wheel at chest height, default axis [20, −64], r 6; rate
  ≈ 0.7) · `flag_wave` (rate ≈ 1.2). Existing ones for this story: `lie_front` (flat in the ferns), `low_crawl` (the service tunnel),
  `fireman` / `draped` (carrying a person), `sit_chair` / `sit_floor` / `hug_knees`, `limp` (Hugo from Day 21, Nina from Day 55), `ride` /
  `ride_foot_down` (the courier on stage object `bike { style: "pedal", color: "#1d1d1f", bell }`).
- **W01** (`channel/h2/worlds/W01.json`): `zmh_*` launch-night dead (dinner suits with shirt fronts, grey / navy suits, gowns red / teal /
  black / silver, launch crew in black polos, hall staff in navy + id badge, waiters in black waistcoats, a driver in a red race suit),
  `zrp_*` Ridge Park fans (team caps, rain jackets, a fleece, a mechanic in a grey race suit). Crowd mixes `motorhall` (Day 0–30),
  `elmport` (the city, Day 31+), `ridgepark` (the circuit fences, Day 49+).

## Cast items (H2-E028 crane operator)

Rig items for the crane operator story (`channel/h2/rig.js`, block `── H2-E028 cast items ──`). Test pages (every view, walk / run,
common poses): `episodes/H2-E028_crane-operator_zombie/h2/_demo/e028_items.mjs` → `e028_items.png`, `e028_heads.png`, `e028_close.png`.

- **Hair** `fringe_pixie` (women's set v2, Lily: `{ style: "fringe_pixie", color: "#141414" }`): very short cropped back and sides close
  to the head, a piecey choppy top (small tufts on the crown outline), and a LONG side-swept fringe. Front view: it parts high on the
  screen-right and falls diagonally across the brow to the screen-left cheekbone in two pointed pieces, its inner edge OUTSIDE the eye
  (also the wide `scared` eye). Side view: it swoops forward off the crown and hangs in front of the brow to the cheek, ahead of the eye.
  Back view: a close cap, piecey nape, one fringe tip peeking past the head on the screen-right. Registered in the women's lists
  (`sheets.mjs`, `init.mjs`, `hair-catalog.mjs`).
- **Body** `arm_sling` `{ hand?: 1, color? (#f2efe6), strap? }` (Danny): a pale triangular sling round that forearm, its point at the
  elbow, the strap from the wrist end up to the neck. It **pins the arm** (`lockArm`, a new BODY hook applied in `draw()` for every pose,
  cycle and blend): elbow at the side under the shoulder, forearm across the chest (≈ 90°), the hand at the opposite chest; side view = the
  forearm end-on (a short stub forward). Back view: only the strap round the back of the neck, the forearm a stub going out of sight. The
  other arm keeps the pose. A prop in the pinned hand would sit in the sling: give Danny's props `hand: 0` (or put the sling on
  `hand: 0` if he must use arm-1 poses such as `hold_phone` / `point`).
- **Body** `camera_strap` `lens: "long"` (+ `lensColor?`, default `#f2f0ea`): the same strap and black body, a long white telephoto lens
  hanging DOWN from it (a little forward in side view) with a black band near the front and a dark front ring; back view: only the strap.
  `camera: false` = only the strap (the camera is in her hand). Without `lens` the item looks as before (Nick, H2-E026).
- **Prop** `photo_cam` `{ color? (#1b1c1f), lensColor? (#f2f0ea) }`: the same camera held up: origin = the grip hand, body with a
  viewfinder hump, the white telephoto lens level forward (≈ 18 units). Upright (PROP_UPRIGHT): in a default stand / walk it hangs in the
  hand at hip height, lens forward. **Pose** `cam_eye`: hand 1 on the grip by the face (the camera at the near eye, its back tucked
  behind the head), hand 0 under the lens; lens level forward.
- Lily shooting: `{ "body": [{ "type": "camera_strap", "lens": "long", "camera": false }], "props": [{ "type": "photo_cam" }] }` + pose
  `cam_eye`; Lily walking with it: `{ "type": "camera_strap", "lens": "long" }`.
- **Fix pass (agent Y, 2026-11-05; rig.js block `H2-E028 fix pass (agent Y)`)**:
  - **Body** `sleeve_char { hand?: 1, color? (#211e1c), skin? (#d4594a) }` — the forearm's sleeve burnt black from the elbow to the cuff
    (thick charcoal band, ragged burnt threads past the cuff, an ash-grey scorched edge, a torn burn hole showing red skin). List it after
    the garment. E028 `you@burnt` (Day 17, sh_s3_019–020: "your sleeve is black, and the skin under it is only red").
  - **Body** `palm_cut { hand?: 1, color? (#8a2a1e) }` — an open cut across the palm: the hand drawn as a pale palm with a red-brown slash
    and one drip (never gory). Reads at medium / close size: hold the hand up (`hands: [null, [9, -70]]`) and push in. E028 `lily@cut`.
  - **Pose** `lie_back_legs_up` — on the back, knees bent, calves level ≈ 20 units up (a shock patient with the legs raised on a crate).
    Like `lie_back` the actor's x is the FEET end; the calves sit ≈ 10–34 units behind it (face −1: to the right). Crate under them:
    `prop crate` scale ≈ 1.9 × the figure scale, its top ≈ 20 units × s above the floor (sh_s4_031). Blend into it from `lie_back`.
  - **Poses** `sit_reach_down` / `sit_reach_turn` — seated, turned (face TOWARD the switch), leaning ≈ 76–79° over the seat side, hand 1
    down at a floor panel; key `hands: [null, [x, y]]` (figure units from the feet) exactly onto the switch and slide the actor ≈ 5 units
    down / toward it with a `go` (the hip leaves the cushion). `_turn` = the twist (lean + 3°). E028 sh_s8_013/014 (mcab_dawn isolator).
  - **Props** `isolator_knob { color? }` (red T-knob on its square plate, origin = the spindle, bar vertical at rot 0) and `ignition_key`
    (a silver key hanging from its slot, origin = the slot) — stage `prop` objects drawn exactly over the painted ones; the turn =
    `go: { to: <same x, y>, at: <seconds>, dur: 0.25, spin: 90 }` (go `at` is in SECONDS). Hide a painted key that turns with two thin
    `plate_patch` strips copied from the bare panel beside it.

**Cast option `hairNape: false` (H2-E028 fix pass 2026-11-05, opt-in).** On a character or variant: in the BACK view no hair is
drawn (neither the style's back shape nor the nape fill), so the back of the head stays white under headwear — short hair under a
hard hat (You, H2-E028: base + every variant) otherwise read as a brown face from behind at small size. Side and front views keep the
hair; every other cast is unchanged (`rig.js` setView).

**Back-view hair fix (H2-E026 wk3, engine bug fix, back view only).** From behind, a short hair hem left the lower back of the white
head showing as a crescent that read as a grin (crowds seen from behind: H2-E026 29:43). Every filled hair style now fills the lower
back of the head with its hair colour in the back view (`F.hairNape`, inside the head ring, no outline) — except `bald`, `comb_over`
and `wispy` (deliberately bare). The `bun` back path's knot was wound the wrong way (the overlap cut a white lens out of it) — fixed.
Side and front views are unchanged.

## Cast items (H2-E029 assassin)
Block `// ===== H2-E029 cast items =====` in rig.js (engine agent B, 2026-11-06). All additive: only entries that name the new options
change. Close-ups + lineup: `episodes/H2-E029_assassin_zombie/h2/_demo/sp_misc_demo.json` shot `sp_cast` (demo cast in
`_demo/sp_stage_ep/h2/cast.json` = the story looks as stand-ins, NOT the approved cast).
- **Hair** `fringe_bob` (women's set v2 — Jade: `{ style: "fringe_bob", color: "#141414" }`): a SHARP jaw-length bob — a dead-straight
  blunt fringe cut across the brow just above the eyes, straight vertical curtains, a crisp level hem at the jaw, square corners, a
  gloss band on the crown; side view = the straight fringe at the front, the curtain edge straight down behind the eye, no flips. Reads
  apart from `blunt_bob` (higher fringe, chin length, curved) and `sleek_bob` (no fringe, curved hem). In the catalog / init / sheets
  lists (`node pipeline/h2/hair-catalog.mjs` → `channel/h2/hair_catalog.png`).
- **Hair** `low_bun` (women's set v2 — the croupier): hair pulled back smooth from the brow into a neat round bun LOW at the nape (side
  view: behind the neck, below the crown line; back view: the bun at the nape); the cast hair's `streak: "<colour>"` = thin lighter
  streaks swept back into it — grey-streaked: `{ style: "low_bun", color: "#4a4744", streak: "#b9b6b0" }`. In the lists too.
- **Jacket `collar: "roll"`** — a roll-neck sweater: a thick rolled band round the neck in the jacket colour with one fold line (You:
  `{ type: "jacket", color: "#1d2740", length: "jacket", collar: "roll" }` = the dark-navy roll-neck). Every view.
- **Beard `style: "goatee"`** — a moustache joined round the mouth to a pointed chin beard (the doorman: `{ type: "beard", style:
  "goatee", color: "#9a9a9a" }`); the talking mouth shows on it. Never on the protagonist (owner rule).
- **Shades `rim: "<colour>"`** — the lens outline and temple arm in that colour (Reid: `{ type: "shades", color: "#2a2c30", rim:
  "#c9a24a" }` = dark lenses in gold rims).
- **Body `robe`** — a long white silk dressing gown: the boxing robe's cut (long, sleeves, wrap lapel) with a tied sash a shade darker:
  `{ type: "robe", color? (#f4f2ec), sash? }` (the Duke).
- **Body `bandage_arm` option `wrap: true`** — a wider bandage with an ink edge and three wrap lines, so it reads over a white sleeve
  (the Duke's left forearm: `{ type: "bandage_arm", hand: 0, wrap: true }`). Without `wrap` it is unchanged.
- **Body `chain_ankle`** — a steel cuff round one ankle: `{ type: "chain_ankle", foot?: 0 | 1, color?, tail?: n (a few loose links
  hanging from it) }`. The CHAIN is the stage object **`chain_ankle`** `{ type: "chain_ankle", actor, foot? (the body item's foot, else 0),
  to: [x, y] (the floor ring / the radiator pipe), len? (px of chain; default 1.4 × the distance at t = 0), anchor?: "ring" | "pipe" |
  "none", color?, floor? (y the slack lies on; default the ring's y) }` — links along a hanging curve, the slack lying on the floor and
  swinging after a lunge, pulled straight when the actor reaches the end (keep the actor's moves within `len` of the ring). The Duke:
  `duke@dead` (a `kind: "zombie"` variant) + the cuff in the cast + the object in each shot (`sp_scope`, `sp_cast`).
- **Bellboy** = a plain `jacket` in plum (`#5e2a4f`), no braid / buttons. **Gloves**: `gloves_white` with `color: "#141414"` = his
  black leather gloves; white for Teo — both read on a pistol hand (checked: `sp_cast`).
- **Prop `charge`** — the small black block (phone-sized, held flat, one tiny red light, no text): `{ type: "charge", light?: false,
  blink?: true }`; slid across a floor with the stage object `slide_prop` (guide/set-pieces.md "H2-E029").
- **Poses** (planner use in guide/set-pieces.md "H2-E029"): rope `rope_drop`, `rope_drop_front`, `rope_drop_back`, `rope_brake`,
  `rope_tuck`, `rope_kick` (set by `rope_drop` itself); `slide_send` (crouched, the hand swept forward along the floor: the charge);
  water `dive`, `swim_under` + cycle `swim_under` (lying along the swim; the actor's y = the HIP line), `tread` + cycle `tread` (upright,
  sculling, bobbing: the water at the neck), the dead `z_climb_side` / `z_climb_back` + cycles (clawing up a side: end-on / from
  behind), `z_slip` (knocked off backwards, arms flung up). The existing `oar` prop serves the boatman.

## Props (H2-E027 v03 rally, 2026-11-06)

Code: `channel/h2/rig.js` block `── H2-E027 v03 rally props ──` (after the rally cast items). Hand 1 by default; demo shot `d08_props` in
`episodes/H2-E027_rally-driver_zombie/h2/_demo/v03_demo.json`.
- `wheel_brace` `{ color? }` — the four-armed steel cross (≈ 0.6 m), forearm frame: one arm in the fist, hub 15 units on, arms ±16,
  striking end 32 past the fist (+ sockets). Swung with the crowbar poses (`bar_ready`, `bar_swing_wind` → `bar_swing`, `bar_chop_wind` →
  `bar_chop`, `bar_low`, `bar_thrust`) or `swing_wind` → `swing_through`; smear `{ hand: 1, tip: 32 }`; reach-check knows tip 32.
  Breaking Ivy's window = a strike at the car + the car's `burst`.
- `wheel_brace_l` `{ color? }` — the keeper's plain L brace: bar to 26 units past the fist, a short socket leg across, flat lever end
  behind the fist. Same poses; tip 26.
- `prompt_book` `{ open?, color? }` — the thick black ring binder stuffed with white pages (screen-up; the hand at its bottom corner by the
  spine): `hold_chest` ("clutching her prompt book"), any walk / carry; `open: true` = held open (`hold_phone`): two black covers, white
  page blocks with grey writing lines (no readable text), the rings down the middle.
- `launch_key` `{ color?, cord? }` — the red key with a grey blade on a black cord hanging from the fist. **Body** `launch_key { hand?: 0|1 }`
  = the same key hanging from the WRIST (Day 0: "the launch key hangs from her wrist"), the hand stays free (a cast variant).
- `spyglass` `{ closed?, color? (#c9a24a) }` — the keeper's brass hand telescope (the old `telescope` is a tripod scope), screen-up, origin
  = the eyepiece hand: three draw tubes ≈ 27 units forward; `closed` = pushed in (11 units; carried / under the arm). **Pose
  `spyglass_eye`** = at the eye, hand 0 under the tube. Her POV = `sight_hud { style: "spyglass" }` (set-pieces.md).
- Confirmed, nothing new: team radio = `walkie` `{ color: "#e8761e" }` (stubby aerial; `scale: 1.3` for "chunky" in a close),
  `fire_extinguisher` (+ the blast `ext_blast`), `jerrycan` (water `{ level }`), `fuel_can` (motion 30: a real red plastic petrol jerrycan — rounded body, X pressing, three-bar handle, black spout, same box / grip; `color`), `hammer` (Otto), `pistol`, `torch`,
  `wing_mirror` (snapped off the pickup) + pose `mirror_up`.

## Cast items (H2-E030 unemployed — engine pass A, 2026-11-07)

Demos: `episodes/H2-E030_unemployed_zombie/h2/_demo/A_*.json` (+ contact sheets `A_*.jpg`; runner `A_run.mjs gen | validate |
preview --file A_x.json`, stage `A_stage_ep` = the E003 `stairwell` plate). Blow families `spike` / `stand`: `fight-matrix.md`.

**Hair `curly_topknot`** (Hazel; women's set v2, one seamless outline) — dark curly hair scalloped round the hairline, gathered up
into a TALL round curly bun right on top of the crown (pinched neck with a soft band line; the bun's top ≈ 24.6 above the head centre
against `curly_bun`'s ≈ 20: a clearly taller silhouette) + two small loose corkscrew ringlets at the temples (one in side view).
New hair key **`curls: { side|front|back: [{ d, p }] }`** (any style may use it): loose curls drawn OVER the head, one path each,
swinging about their root `p` with the motion-3 hair swing (lag / footfall bounce / swish; gravity on a bow) — `curlAmp` (0.6;
topknot 0.9). In the hair catalog (`node pipeline/h2/hair-catalog.mjs`) and the init / sheets women's lists.

**Prop `podger`** `{ color? (#9aa3ab), grip? (#4b535a), ink? (0.85), reverse?: true, lying?: true }` — the scaffolder's podger
spanner, the hero's signature weapon (redesigned 2026-11-09 — the owner read the first version as a needle): a chunky CLOSED ring
head (Ø 7, see-through hexagonal hole with a thin ink edge, a glint) on a short flared neck, a THICK handle (2.9 at the grip) with a
dark grip band where the fist holds it, then a long smooth taper to a blunt point; one silhouette (ink pass under a steel fill pass),
one highlight along the shaft. ≈ 27 units with the ink. Held at the grip band, SPIKE FORWARD: the point 14 units past the fist
(`H2.E030.PODGER_TIP`, unchanged), the ring centre 9 behind it. At full-figure framing the ring + hex hole read at the hand / belt
(check: `h2/_demo/H_podger_before_after.jpg`). **`lying: true`** = the free stage form: flat on a floor / bed / table, spike to +x,
origin = the middle of its lower edge, soft contact shadow: `{ type: "prop", prop: "podger", lying: true, ground: true, scale: 1, x, y }`
(hand size at that floor spot; `scale` 3–5 + a pushed-in camera = the close insert, the hex hole clear; `rot` tilts it, `flip`
points it left). Old raw-px stage props (`scale: 3.8, rot: 90`, no `lying`) draw the new design the old way. In any CQB / spike pose it lies at the
pose's blade angle (like `combat_knife`); otherwise along the forearm (a hanging arm = spike down). `reverse: true` = icepick grip.
Fight matrix family **`spike`**: `strike: { target, pose: "auto" }` / fight-gen `hit` / `stab_down` / `chop_down` with it in hand 1
pick `spike_up` (a head a stair above) · `spike_thrust` · `spike_hook` · `spike_mid` · `spike_low` · floor `spike_ground`
(+ variant `spike_rise`); winds `spike_up_wind`, the knife winds `blade_*_r_wind`. Written blows: `tool: 14`, smear `{ hand: 1, tip: 14 }`.
**Body `belt_podger`** `{ color? }` — the podger (same 2026-11-09 design) pushed through the belt on the near hip (ring head just above the belt, spike down
the thigh); hidden while either hand holds a `podger`. **Drawing it** (arm-layer idiom, ≈ 0.35 s):
`{ t, arm1: { pose: "podger_reach", blend: 0.14 } }` → `{ t + 0.17, prop: { type: "podger" } }` → `{ t + 0.21, arm1: null, armBlend: 0.16 }`
(then the fight pose, e.g. `twin_guard`). Out of the backpack: the same with `pack_reach` (the hand over the shoulder into the pack;
use the `day0` variant without `belt_podger`). Putting it back: the reverse (`prop: null` at the hip).

**Prop `coat_stand`** `{ color? (#5d646b), carry?: true }` — a heavy steel office coat stand: round heavy disc base (≈ 9.4 wide,
edge-on slab with a domed top), straight pole (≈ 40), three short curled hooks + a knob. Weapon grip: hand 1 (front fist) 10 below
the hooks, the base's far face 31 past it (`H2.E030.STAND_TIP`), hand 0 ON the pole 8 behind (`grip2 [-8, 0]`). **`carry: true` +
`upright: true`** = carried upright by one hand at mid-pole, base low (pose `stand_carry`, any walk). Poses (the BASE strikes):
`stand_ready` (two-handed across the body) · `stand_swing_wind` → `stand_swing` (the big two-hand swing: wound right up over the rear
shoulder, base arced over into the head) · `stand_swing_hi` (a head a stair above) · `stand_ram_wind` → `stand_ram` (base rammed
straight out, arms locked, legs driving: the PIN — hold `stand_ram` after the strike with a pose step; `hit: { push }`, `down: false`)
· `stand_side_wind` → `stand_low` (a flat low swing) · `stand_ground_wind` → `stand_ground` (base slammed down on a head on the floor).
Fight matrix family **`stand`** (len 31): `pose: "auto"` picks them by the head's height. A free-standing stand in a set = `prop`
object `{ prop: "coat_stand", scale }` (≈ 0.7 m at scale 1; scale ≈ 2 for a full-height office stand).

**Lifting straps kit** (movers' black straps, a loop at each end, `color?` #1d1f22):
- Prop `lifting_straps` — a pair bunched in one fist, two long loops hanging (upright, swings when carried).
- **Two-person carry**: poses `strap_carry_top` (the upper one, facing UP the stair, leaning forward, arms down-back holding the
  loop behind his hips) and `strap_carry_bottom` (the lower one, facing up, forearms through the other loop, the load low in front);
  cycles `strap_top_walk` / `strap_bottom_walk` (the same arms over a short stair step: `go { to, dur, cycle, rate ≈ 1.1 }`). Stage
  object **`strap_load`** `{ a: <upper carrier key>, b: <lower carrier key>, load?: "water_drum" (default: the blue drum on its side) |
  "box" | { type: <prop>, c?: [x, y] (the prop's centre), half?, w?, rot?, color?, scale? }, sag? (16), swing? (1), jerk?: [t…],
  rail?: "left" | "right", color?, s?, z? }` — the strap from a's hands down under the load to b's forearms every frame, the load at
  the low point swaying (a jerk = a hard swing + a jolt; with `rail` it bangs on that side: a white burst), sized by the carriers.
  Geometry helper `H2.strapLine(handA, handB, { s, sag, half, w, swing, dx })` (screen px → `{ d, c, ang, under }`).
- **`strap_whip`**: prop `strap_fly` `{ color?, len? (34) }` (one strap streaming from the fist, the far loop open; follows the pose's
  tool angle) + poses `strap_whip_wind` (swung round overhead behind) → `strap_whip` (cracked out low: the end loop at the shins,
  ≈ 34 ahead). `strike: { target, pose: "strap_whip", wind: "strap_whip_wind", pt: "knee", down: "legs", weight: "heavy", tool: 34 }`
  = the dead one's legs wrapped, it falls forward.
- **Strapped piggyback**: body **`strap_carry`** `{ color?, back? (16), rider?: false }` on the CARRIER (`carry_back`; the rider
  `ride_back` + `attach { to, dx ≈ −13.5·s, dy ≈ −22·s }`, the same `s`, `z` = carrier y − 1): one black strap looped round both
  bodies at the hips (front view: a band + buckle across the waist).

**Body items**: `bandage_hand` **`wrap: true`** (opt-in; the plain white pad stays the default) = the palm wrapped in a strip: two
crossing wrap lines + a short loose tail (Hazel's cut palm, the hero's torn hand). **`burn_wrap`** `{ leg: 0|1 (1 = far / rear),
color? }` = a red burn on the calf seen through clear cling film (pale translucent wrap, thin edges, a glint). **`arm_scar`**
`{ hand: 0|1, stitches?: true, color? }` = a thin pale scar down the forearm (+ three stitch ticks). **`waistcoat` `tablet: true`**
(`tabletColor?`) = a small dark tablet slab peeking out of the chest pocket (no screen, no text; side / front). **Prop
`delivery_pack`** `{ color? (#f07d1a) }` = the cube delivery backpack as a free / held thing (shrugged off, thrown, floating), held by
its top straps, upright.

**Poses** (side view; each blends from / to a stand with every limb attached): `kick_wedge_wind` → `kick_wedge` (the lead foot
sweeps forward LOW along the floor: a wedge under a door) · `hold_off` (lead forearm jammed under a lunging dead one's jaw ≈ 22
ahead, the other hand on its shoulder, leaning back braced — pair with the dead's `z_bang` / a lunge ≈ 30 ahead) ·
`haul_collar_reach` → `haul_collar` (hooks its collar, hauls it backward off someone: leaning far back; pair with a `grip` at
"neck" and `drag`) · `shrug_off` (one shoulder dips, the arm sweeps back: a backpack slides off — swap to a variant without the
pack + a free `delivery_pack` prop dropping) · `lift_low` → `lift_to` (lifts a person up to another's reaching hand: from a crouch,
hands at the other's waist, to a full stretch overhead; the lifted one `reach_up_high` + `attach`) · `scooter_kick_up` →
`scooter_kickstart` (astride the scooter, agent B's `ride_scooter` seat: the near foot onto the kick-start lever, stamped down).
`podger_reach` / `pack_reach` = the draw reaches above.

**Engine pass (H2-E020 v05, 2026-11-07 — intern: the lighting pole + the lighting clamp):** (blows and heights: `fight-matrix.md`
"Pole and clamp families"; demo `episodes/H2-E020_intern_zombie/h2/_demo/e020v05_engine_demo.json`)
- **Prop `light_pole`** `{ type: "light_pole", lead?: "steel" (default) | "hook", carry?: "upright" | "shoulder" | "trail", tilt? (6),
  color? (#c9d0d6), hand? (1) }` — a 4 m (228 units) thin silver aluminium pole, a steel J-hook at the top end, a plain steel end at
  the other; ink outline + silver core + a highlight (reads at 20 % frame height). In the `pole_*` fight / work poses it runs along the
  rear forearm, the lead end 150 past the fist, 78 behind; `lead: "hook"` = the hook end forward in every pose ("you drive the hook
  into its head", Day 53). Pose `pend` turns it end over end (hook catches bring the hook forward, the drops the steel end down):
  foreshortened through the depth about its middle, seen end-on mid-turn. Carried (any non-pole pose): `upright` = beside the body,
  hook up, steel end on the floor (walk with it); `shoulder` = on the near shoulder, front end a little down, the tail rising behind
  the head (pose `pole_shoulder` puts the hand on it; walking: the hand swings off it — give `hands` IK); `trail` = the back end on
  the floor behind (pose `pole_trail`). Poses `pole_carry`, `pole_shoulder`, `pole_trail` (the last two set `pcarry` themselves).
- **Non-fight pole poses**: `pole_aim_lamp` — the lighting crew's memory: arms up, head back, the pole raised high (−70°), hook
  leading (Day 17 [JOB:GRIND]); `pole_hook_down` → `pole_pull_down` — hooking down from above (clipped to the lamp bar: the
  shrink-wrap / a crate on the pallet below, Day 7) and pulling up; pair with `lamp_bar` `crates[].hook` at the pull. `pole_ready` =
  the guard.
- **Prop `light_clamp`** `{ type: "light_clamp", hang?: true, color? (#4f555b), hand? (1) }` — a heavy steel C-clamp with its T-bolt on
  a short safety chain, held by the chain's end: along the forearm like any hand tool (the clamp 26 past the fist); `hang: true` =
  the chain straight down from the fist whatever the arm does. Hanging on the follow spot's stand before he rips it free:
  `follow_spot` `clamp: { off: t }` + the actor's `{ t, prop: { type: "light_clamp" } }` at the same t (`set-pieces.md` "H2-E020 v05").
- Known limits: the stick arms are short (29 units), so the hands sit ~16 units (0.3 m) apart on the pole, not 0.4–0.6 m; going
  from a carry pose into a pole pose the pole jumps from upright to along the forearm at the blend's start (as the staff does: put
  the pose step on a cut or a fast move); the long tail of a choked drop / ram towers up behind (≈ 3 m) — keep the camera wide.

## Cast items (H2-E030 — engine pass D, 2026-11-08)

Demos: `episodes/H2-E030_unemployed_zombie/h2/_demo/D_items.json` (runner `D_run.mjs validate | preview --file D_items.json`, stage
`D_stage_ep` = plates `goodslift_day` / `back_street_day`); sheets `D_items.jpg`, `D_close.jpg`, `D_macro.jpg`.

**Prop `phone` options** `{ type: "phone", screen?: "off" (or `off: true`), cracked?: true }` — `screen: "off"` = black glass with a
dull glint, no app (a flat dead phone: Gus's); `cracked: true` = an impact chip low on the glass with jagged cracks running out to the
edges (dark lines on a lit screen, pale lines on black glass) — the hero's cracked phone; both together = a dead cracked phone. Without
them the phone is drawn exactly as before. Changing `screen` / `cracked` in a later step redraws it.

**Prop `hat`** `{ type: "hat", kind: "<any HEADWEAR type>", color?, band?, peak?, visor?, <the headwear's option flags, e.g. up: true>,
view? ("side" | "front" | "back"), tilt? (deg), lying?: true, hooked?: true, lining? (colour | false) }` — a headwear item OFF the head,
drawn from the same HEADWEAR paths (crown, band, peak, lines, shine) at head size, plain (look rule: no shield / badge). Gus's navy porter
cap = `{ type: "hat", kind: "conductor_cap", color: "#1f2a44" }`.
- **In a hand** (default; screen-up, no `carry` needed): the fist on its back rim, the hat out in front of the fist, tipped up 14°
  (`tilt` overrides) so the dark lining of the opening shows under the rim — that lining is what makes an empty hat read as a hat.
- **`hooked: true`** — hanging from the fingers by the brim, crown tipped forward-down (a cap dangling from a hand).
- **`lying: true`** — on the floor resting on its rim, crown up, with a soft contact shadow; origin = the middle of its lower edge.
  Use it as a stage prop with `ground: true` (below) so it is head-sized at that spot: `{ type: "prop", prop: "hat", kind:
  "conductor_cap", color: "#1f2a44", lying: true, ground: true, x, y }`. `tilt: 90` / `-90` = knocked over on its side (lining shows).
- Pocketed = the prop step `prop: null` (no pockets on clothing). Picked up: free `prop` object until the pick-up step, then the actor's
  `prop: { type: "hat", … }`.
- `kind: "moto_helmet"` works the same (visor = `visor`, `up: true` = visor raised); the older `PROPS.moto_helmet` (held by the chin edge,
  dome away) stays as it was.

**Stage `prop` at the ground scale** `{ type: "prop", prop, x, y, ground: true, scale? (× figure units, 1) }` — the prop drawn at the
size it has in a figure's hand at that floor spot (the plate's ground scale at y) instead of the raw px `scale` (3). For hats, dropped
tools, phones on the floor.

**Free-standing `coat_stand`** — a stage `{ type: "prop", prop: "coat_stand", x, y, size? (1) }` (no `carry`) always fits: full height =
the figure height at its feet × `size` (1 ≈ 1.75 m), standing upright with x, y = the bottom of its round base on the floor. `scale` is
ignored for it (`fit: false` = the old raw-scale drawing, origin at the grip). A free prop sits behind the actors unless `layer:
"actors"`. In a hand it is unchanged (`scale: 2` for full height, `carry: true, upright: true`).

**Body `palm_cut { fresh: true }`** (or `drip: false`) — the fresh-cut variant: the pale palm with ONE thin dark-red line across it
(#6e1612), no drip, no blood flow (the default `palm_cut` keeps its slash + one drip). Reads at close size: hold the hand up and push
in. Hazel's cut palm before it is bandaged = `hazel@cut` with `{ type: "palm_cut", hand: 1, fresh: true }`.

## Cast items (H2-E030 — engine pass F, 2026-11-08)

Demos: `episodes/H2-E030_unemployed_zombie/h2/_demo/F_items.json` (runner `F_run.mjs validate | preview --file F_items.json`, stage
`F_stage_ep`, demo-only variants `you@demo_scar*`); sheets `F_items_1.jpg` (silhouette, crates), `F_items_2.jpg` (scars), crops
`F_sil_zoom.jpg`, `F_scar_zoom.jpg`. The actor **silhouette** is in `guide/everyday-acting.md` → "Silhouette".

**Prop `crate` `{ color? }`** — the crate now takes `color` (held or a free stage `prop`): wooden crates `#8a6a44`; the slats are drawn
in the colour × 0.7. No `color` = the blue plastic crate exactly as before. Same for **`water_crate` `{ color? }`** (default blue
`#4f7fa8`; the bottles stay). `bread_crate` already took `color` (default red `#c8452a`).

**Body `arm_scar` `{ hand: 0|1, bold?: true, width?, stitches?, color? }`** — `bold: true` = a scar that reads at full-figure framing:
an ink-backed white zig-zag over the forearm (elbow → wrist, 16–86 %) with clear stitch ticks across it, each tick ink-backed so it
reads where it pokes past the arm line onto the plate. `stitches`: default 5 when bold, a number = that many, `false` = none. `width` =
the scar line's width (default 0.9 thin / 1.5 bold); `color` (bold default `#fff7f2`). Without `bold` the thin pale scar is unchanged
(`width` also works on it). Use bold for the hero's forearm scar in full / medium shots; the thin one for close-ups.


## Cast items (H2-E032 commando — engine pass A, 2026-11-09)

Demos: `episodes/H2-E032_commando_zombie/h2/_demo/A_*.json` + contact sheets `A_*.jpg` (runner `A_run.mjs gen | validate | preview
--file A_x.json`; stage `A_stage_ep` = the E029 `corr10_night` corridor + a DEMO-ONLY cast — the episode cast is not touched):
`A_wear` (every wearable in side / front / back + close), `A_nvg` (goggle flips), `A_mags` (magazine count going down), `A_props`,
`A_poses`, `A_motion` (fast-rope drop, charge slap, grenade thrown + rolled, wound press, drone watch), `A_hair`, `A_lab`.

**Night-vision goggles on `combat_helmet`** — `{ type: "combat_helmet", color, nvg: "up" | "down", nvgColor? (#1c1d20) }`. A black
twin-tube goggle on a flip mount (shroud plate on the helmet brow) + a counterweight pack on the back of the helmet. `"down"` = the
tubes in front of the eyes: side view one tube forward of the face with rubber eyecups over both eyes and a green lens line at the
tip; front view two round green lenses with a glint over the eyes, the bridge and the mount arm up to the shroud. `"up"` = flipped
up 150° on the mount (which slides it in) so it rests on the front slope of the helmet, eyes free. Drawn in 3D and projected, so the
flip turns through every angle in side and front view; back view shows the pack only. Colours per character: hero olive `#5b6136`,
Calder tan `#b59a6a`, rookie black `#1f2023` (helmet `color`). The helmet's chin strap was already there.
**Step `nvg`** (any actor step): `nvg: "down" | "up"` or `{ to, dur? (0.25) }` — the flip, eased with a small overshoot at the detent.
Actor field `nvg` = the state at the start of the shot (else the cast entry). Recipe with the hand (the hero keeps the carbine in
hand 1, so the lead hand flips): `{ t, arm0: { pose: "nvg_flip_l", blend: 0.16 } }, { t: t + 0.25, nvg: "down" }, { t: t + 0.65,
arm0: null, armBlend: 0.2 }` (`nvg_flip` = the same with hand 1 for an empty-handed figure). Pair the "kitchen turns green" beat with
engine C's `nvg_view`.

**Headwear `balaclava`** `{ color? (#1c1d20), mouth?: true (a mouth hole: the talking mouth shows) }` — a black knit hood over the whole
head and down the neck with one eye-slot band: the dot eyes and the skin colour show through the slot, so a turned mercenary shows
grey-green (W01 `zlab_merc`, or a cast variant with `kind: "zombie"`). List it FIRST when a helmet / cap goes on top. A soft crown
highlight and a back seam only.

**Facewear `eyepatch`** `{ side?: "left" | "right" (the character's own eye, default left), color? (#141416) }` — a black oval patch
over one eye + a thin strap (front: over the brow to the far temple; side: across the temple to the back of the head; back: across
the back of the head). It keeps the patch on the same eye whichever way the figure faces (near eye or far eye in side view).

**Body `combat_shirt`** `{ color? (charcoal #3a3d42 · sand #c2a878 · olive #5b6136) }` — the main garment: a fitted long-sleeved
shirt in one solid colour, slimmer than `jacket`, tucked at the belt, sleeves to the wrist, a small stand collar. No pockets / zips.

**Body `chest_rig`** `{ color? (tan #b59a6a), mags?: 0–4, magColor? (#2a2c2f), grenades?: 0–2, nadeColor? (#55703a) }` — a solid tan
vest panel over chest and belly with shoulder straps (back view: the H-harness), one colour. `mags` = a row of plain magazine blocks
across the belly (front view: the count reads; side view: one block standing proud, a second behind it at ≥ 3); `grenades` = small
green grenades high on the chest, one each side. **Steps `mags: n` / `grenades: n`** (any step) = the count from then on; one fewer
= that block slides up out of the rig and fades (0.22 s) — the story's "four magazines left on your chest" → 0. Actor fields `mags` /
`grenades` set the start of the shot. Front view the panel sits between the hanging sleeves (it shows full width); an arm brought
across the chest, and the near arm in side view, are redrawn over it in their sleeve colour (combat_shirt / jacket) or as a bare arm.
List it after the shirt (and before `key_card`).

**Body `key_card`** `{ color? (bright orange #f07d1a), cord? (#18191b) }` — an orange key card on a black lanyard hanging on the chest
(over a chest rig), swinging with the walk (motion 3: the stage computes the swing for any figure that wears one); hidden while a
`key_card` prop is in either hand. (`id_badge` stays the plain office badge.)

**Body `wristwatch`** `{ hand?: 0, color? (#1d1f22), screen? (#59e0d0), on?: true }` — a black smartwatch on the wrist; lit = a cyan
screen + soft halo. **Step `watch: true | false`** wakes it (a white flash, then the glow) / darkens it — "her watch wakes the drone".

**Props**
- **Revolver** (Voss) — IN HAND always `prop: { type: "pistol", kind: "revolver" }`: the one-hand pistol family everywhere (pistol
  poses, gunfire kind `pistol`, holster, fight-gen, the fight matrix `pistol_fire`) with the revolver's own muzzle
  (`GUN["pistol:revolver"]`, 15.2 units out): silver frame and cylinder, long barrel, brown grip, hammer spur, a shine line.
  `{ color? (#c9ced3), grip? (#3b2a1e) }`. Never `type: "revolver"` in a hand (that name is not a gun). Free stage form: `{ type:
  "prop", prop: "revolver", lying: true, x, y, scale }` ("his silver revolver in the grass").
- **`hard_drive`** `{ color? (#1a1b1d), led?: true, lying?: true }` — the matte-black drive, a deck of cards in size, upright on the hand;
  `hold_chest` clutches it to the chest ("like a passport").
- **`grenade`** `{ color? (#55703a), pin?: false, lever?: false, centered?: true }` — small green round grenade, grey fuse head, spoon
  lever, pin ring; drawn 1.3× life size so it reads in a fist. Thrown / rolled = a free `prop` object `{ type: "prop", prop:
  "grenade", centered: true, pin: false, lever: false, x, y, scale: s, at, go: { to, at, dur, arc, spin, ease } }` starting at the
  throwing hand: `H2.E032A.GRENADE_HAND[pose]` (figure units × s, x mirrored by face): `grenade_throw` (37.6, −80), `grenade_roll`
  (30, −8). Rolled: `arc: 0`, `spin` ≈ 1000, `ease: "out"`, y = floor − 2.8 × s. Engine C's blast takes over where it stops.
- **`key_card`** (prop) `{ color?, cord?, lanyard?: false }` — the card held up by its edge, the black lanyard loop hanging under the hand.
- **Carbine options** `{ type: "carbine", suppressor?: true, scope?: true }` — a long black can on the muzzle (+11 units: the muzzle
  point / tracers / flash move with it, and gunfire fires kind **`silenced`** by itself when the actor's gun has `suppressor`) and a
  small scope instead of the red dot. `{ type: "pistol", suppressor: true }` works too (+7.4). The `marksman` (scope + fat silencer) as before.
- **Breaching charge** = the existing prop `charge` (set-pieces): `{ type: "charge", rot: 90 }` stands it flat on a door; after the
  slap a free `prop` `{ prop: "charge", rot: 90, blink: true, at }` stays on the door at the hand point.

**Poses** (side view facing right; hand 0 = lead, hand 1 = rear / prop hand)

| Pose | What | Notes |
|---|---|---|
| `fast_rope` · `fast_rope_front` · `fast_rope_back` · `fast_rope_brake` | sliding down a hanging rope (no harness): both hands above the head ON the rope, knees bent, boots clamping it; brake = knees up, lower hand pulled in | rope line at figure x = `H2.E032A.ROPE_X` (4.2): actor x = rope x − face × 4.2 × s; `air` (no shadow); fixed `s`, `offWalk` |
| cycle `fast_rope` `{ rate (≈1.8), brake?: 0–1 }` | the slide: hands flutter, boots re-clamp, a little sway | `go: { to, gait: "slide", cycle: "fast_rope", rate, dur, ease: "in" }`, then pose `land` (blend 0.12) |
| `charge_slap_wind` → `charge_slap` | the charge at the chest → the palm slapped flat on a door at chest height | hand 1 at (24.5, −66): the door ≈ 25 units ahead |
| `grenade_pin` | grenade at the chest in hand 1, hand 0 drawing the ring away | step `prop: { type: "grenade", pin: false }` at the pull |
| `grenade_throw_wind` → `grenade_throw` | overhand: arm cocked back high, lead arm pointing → release | release at the `grenade_throw` step + 0.1 s |
| `grenade_roll_wind` → `grenade_roll` | from a crouch, one knee down: the arm swung back low → swept forward along the floor | hand 1 at (30, −8) |
| `nvg_flip` · `nvg_flip_l` | a hand at the goggle mount on the helmet brow (hand 1 · hand 0) | use `nvg_flip_l` as an `arm0` layer over a gun pose |
| `pistol_knife` (arg aim) · `pistol_knife_low` | crossed-wrist CQB: pistol straight out in hand 1, the knife hand braced under the pistol wrist, blade forward-down; low = both lowered, ready | `prop: pistol`, `prop2: combat_knife` (close-quarters.md) |
| `wound_press` + `wound_held` | kneeling, both hands pressed flat on another's shoulder, leaning in + the one held: sitting back against a wheel / wall, head back, one hand limp on the floor | presser feet `H2.E032A.WOUND_DX` (39) × s in front of the sitter's feet, facing back; sitter expr `tired` / `eyes_closed`, presser `worried` |
| `carry_robot_dog` · `carry_robot_dog_front` + cycle `carry_robot_dog` | the knee-high robot dog across the back of the shoulders, fists at the chest gathering its legs; the cycle = a loaded walk, arms held | engine B's `robot_dog { carried: "<actor>" }` lies across the shoulders |
| `drone_watch` | flying a drone from the wristwatch: the lead wrist raised in front of the face, the other hand tapping it | body `wristwatch` hand 0 + step `watch: true` |
| `scope_spot` | looking through a rifle's scope held up (not firing): cheek on the stock, muzzle a touch up | `prop: { type: "marksman" }` (or a scoped carbine) |

**Hair `tousled_pixie`** (women's set v2 — Mara, platinum `#e8e4d8`; reserved for H2-E032 in `hair_registry.json`) — a very short
pixie, close at the nape and over the ears, with a longer textured top swept UP and to one side: a little height at the crown, soft
swept points along the top, three or four soft pointed tufts (hair `curls` pieces rooted in the top mass) leaning the same way, and a
short side-swept bang ending in a soft point at one temple (never over the eyes). One seamless outline per view. The tufts swing with
the head / walk (motion 3: hair key `e32swing: true` makes the stage compute the swing for this style). Clearly another silhouette
than `pixie` (flat cap + fringe), `fringe_pixie` (long diagonal fringe) and `swept_crop` / `soft_crop` (no raised top). In the hair
catalog and the init / sheets women's lists.

**The dead of a robotics HQ (W01)** — variants `zlab_coat`, `zlab_coat_grey` (+ torn tie), `zlab_coat_blue`, `zlab_coat_woman`,
`zlab_coat_woman_blue` (white / pale-blue lab coats = `jacket` length `coat`, `torn: true` sleeves), `zlab_suit_torn`,
`zlab_suit_torn_grey` (torn suits), `zlab_merc` (a turned mercenary: black balaclava + black jacket, grey-green in the eye slot);
crowd mixes **`lab`** (any lab / research building) and **`halvard`** (+ turned mercenaries and office suits).

**Under the hood (engine pass A):** headwear entries may define `init(F, entry, i)` (called once in `figure()`), per-frame work goes in
`F.hooks` (called in `draw()` with view, joints, state, facing) — the goggles and the eyepatch use it. The step state lives on the
figure (`F.k32`, filled by `H2.E032A.stepState(A, t)` from the stage before each draw).

## Cast items (H2-E031 baseball — pass A, 2026-11-10)

Demos: `episodes/H2-E031_baseball-player_zombie/h2/_demo/A_*.json` (+ sheets `A_*.jpg`; runner `A_run.mjs gen | validate | preview
--file A_x.json`, shots in `A_shots.mjs`, stage `A_stage_ep` = the E003 `stairwell` plate + demo-only cast designs). Bat blows / heights:
`fight-matrix.md` "Bat family v2 + bat_handle (H2-E031)". The thrown ball itself (flight, hits, clangs, note balls): `baseballs.md` (agent B).

**Body `jersey`** `{ color? (cream #efe6cf), sleeve?: "short" | "long" }` — a plain baseball / softball jersey, ONE solid colour: a loose
torso panel worn OUT over the belt (hem a little below the hip), wide sleeves to the elbow (`long` = to the wrist), a V neck in front
view. No number, text, piping or buttons. Not `polo` (sleeves stop well above the elbow, tucked) nor `combat_shirt` (fitted, long, stand
collar). You = `{ type: "jersey", color: "#efe6cf" }`, Jo = `{ type: "jersey", color: "#8cc4ea" }`.

**Body `ball_bag`** `{ color? (#1d1e20), open?: true, strap? }` — a black canvas bag of practice balls slung across the back on a diagonal
strap: side = the bag behind the back, its mouth up by the shoulder; front = the strap across the chest + the bag's end at the far hip;
back = the bag diagonal over the back. `open: true` = three white balls at the mouth (a variant per state: closed / open). **Prop
`ball_bag`** `{ open?, count? (0–9; default 7 when open / lying), scuffed?, lying?: true, color? }` — held: hanging below the fist by its two
handles (upright, swings when carried); `lying: true` = a free stage prop on the floor, unzipped, the balls heaped in its open mouth
(origin = the floor under its middle; scale ≈ the figures' s, 10–12 + a pushed-in camera for "seven scuffed balls" — `count: 7,
scuffed: true`).

**Softball glove** (tan #c8894a leather, a darker pocket, laced web between thumb and fingers, a wrist strap). **Body `softball_glove`**
`{ hand?: 0 (the LEFT hand — default; 1 = the other), color?, lace? }` — worn, following the forearm (catching: `raise_hand` /
`reach_forward`; at rest it hangs by the leg). **Prop `softball_glove`** `{ name? ("JO": marker on the palm heel — readable from a
≈ 5× close, stays readable when the figure faces left), lying?: true, color? }` — held up by its strap, fingers up, the pocket to the
viewer (`hold_phone` = "you turn the glove over"); `lying: true` = on a floor / a truck bed on its side (origin = the floor).

**Mascot: body `fox_suit` + headwear / prop `fox_head`** (orange #ec7a22, white #f6f2ea, dark #1b1b1d).
- `fox_suit` `{ color?, bib?, tail?: false }` — a giant fox costume: a loose wide torso panel (straight sides — never a round belly),
  thick orange sleeves over arms (the black hand circles = paws) and legs (dark feet), a long POINTED white chest bib (side view: a
  sliver on the chest edge), a big bushy tail from the back of the hip with a white tip (behind the body in side view, over it in back
  view, a tuft in front view; swings with the walk — motion 3 — or sways slowly). Works on a zombie: cast `{ kind: "zombie", body:
  [{ type: "fox_suit" }] }` — the grey-green head shows with no fox head on.
- `HEADWEAR fox_head` `{ color? }` — worn: the costume head ≈ 1.5 × the stick head (ears to −30 head units), the dot face hidden;
  muzzle, inner ears, black nose, painted eyes drawn per view (side / front / back); tips with a lying head.
- `PROP fox_head` `{ worn?: true, lying?: true, color? }` — the same head as a thing. Default = held in both hands at the chest, face
  forward (pose **`hold_head_big`**; origin hand 1). **Taking it off on screen** ("rips off his giant fox head"): cast the shot's actor
  WITHOUT fox_head headwear (a variant) and give him `prop: { type: "fox_head", worn: true }` (drawn on the head, over the face) →
  `{ t, pose: "head_pull_off", blend: 0.25 }` (both hands up at the head) → `{ t + 0.35, prop: { type: "fox_head" } }` (now in the
  raised hands) + `{ t + 0.35, pose: "hold_head_big", blend: 0.3 }` → `{ t2, prop: null }` + a free stage prop `fox_head` falling
  (`go … spin`, `until` its landing) and a `fox_head` `lying: true` prop from the landing on ("lying on the mat"). Demo
  `A_props.json` shot `fox_head_off`.

**Prop `radar_gun`** `{ color? (#1b1c1e), reading? ("94": digits on the small rear screen, readable only big) }` — the handheld speed
gun: pistol-shaped body, wide lens bell (dark glass + glint), grip + trigger, a small green-lit screen on top at the back. Aimed like the
pistol (`point`, the pistol poses). The radar man.

**Bat v2** — `bat` `{ wood?: "ash" (pale natural, grain line) | "maple_black" (glossy black display bat) | default (old warm tan),
broken?: true, lying?: true, upright?: true }`. At motion ≥ 10 — or with any of `wood` / `broken` / `v2` — the bat runs ON along the
forearm (knob 5 behind the fist, end 44.4 past it = the fight matrix's 44), at the pose's own angle in the bat poses below; a bat that
would poke into the floor tips forward to clear it, and from a hanging arm the wrist cocks the end ~24° forward (never a third leg).
Below motion 10 with no new field the old across-the-fist drawing is unchanged (E012 / E021). `lying: true` = a free stage prop on the
floor ("ash bat at your feet"; origin = the middle of its lower edge). A wood / broken change mid-shot redraws.
- **`bat_handle`** `{ wood? }` — the jagged splintered handle of a broken bat (pale inner wood at the break, also on the black bat): a
  stab weapon, fight matrix family `spike` (14 past the fist — `pose: "auto"` / fight-gen picks `spike_*`). **`bat_barrel`** `{ wood?,
  lying? }` — the broken-off top (free stage prop, centred; spin it with `go.spin`; `lying: true` on the floor). **The bat breaking on a
  head** (Day 0): the swing strike + `{ t: <contact>, prop: { type: "bat_handle", wood: "maple_black" } }` + a free `bat_barrel`
  object from the contact point spinning away (`at` = contact, `until` its landing) + a `lying` one after; then "drive the jagged handle
  into his temple" = `strike { pose: "auto" }` with the handle in hand. Demo `A_fight.json` `maple_breaks_handle`.
- **Bat poses** (two hands: hand 1 at the handle, hand 0 just below it toward the knob — `aim` + `grip2`; the bat at the pose's angle via
  `cqb.blade`): `bat_stance` (the load: hands back by the rear shoulder, bat up-back, front foot light — "hold the bat back and let it
  come"; the guard), `bat_swing_wind` (the deeper coil), contact `bat_swing_level` (standing head) / `bat_swing_high` (a head a stair
  above) / `bat_swing_mid` (crouching / a stair below) / `bat_swing_low` (kneeling), follow-throughs `bat_swing_follow` (wrapped over the
  front shoulder, back foot on its toe) / `bat_swing_low_follow`, `bat_chop_wind` (overhead) → `bat_chop` (a head on the floor) /
  `bat_chop_mid` (a padlock / waist height) / `bat_chop_high` (down onto a standing head), `bat_sweep_wind` → `bat_sweep` (knee height:
  `strike { pose: "bat_sweep", wind: "bat_sweep_wind", pt: "knee", down: "legs", weight: "heavy", tool: 44 }` = it falls on its face),
  `bat_shoulder` (carried on the rear shoulder, one hand), **`bat_carry_l`** (the bat in the LEFT hand angled down-forward, a ball in the
  right at the chest: `prop: { type: "baseball" }`, `prop2: { type: "bat", wood: "ash" }` — "bat in your left hand, a ball in your
  right"; walking with it the bat follows forearm 0). Give a swing its follow-through with strike `recover: "bat_swing_follow"`.

**Throws** (hand 1 = the throwing hand; hand 0 = the glove side, pointing at the target then tucked). Agent B's stage step `throw` writes
these (wind → release at t → follow; `H2.E031A.THROW_STYLES`); by hand: pose steps + `prop: null` at the release + B's ball object.
- crow hop (outfielder, the long throw): `throw_crowhop_skip` (the airborne skip — move it with `slide: { d: ≈ 22, dur: 0.32 }`, NOT
  `go` gait `jump`, which swaps in jump_air / land) → `throw_crowhop_wind` (landed on the rear foot, arm cocked right back, glove arm at
  the target) → `throw_crowhop` (release high in front of the head) → `throw_crowhop_follow` (bent far over, arm down to the front
  knee, the back leg off the floor swinging through).
- `throw_hip_wind` → `throw_hip` → `throw_hip_follow` (the quick side-arm snap from the hip, no wind-up — "you fire a ball from your hip").
- `throw_turnless_wind` → `throw_turnless` → `throw_turnless_follow` (cocked across the chest, whipped straight BACK: the ball leaves toward
  −x while the body keeps facing +x — "you throw without turning"; add `lookBack: true` for a glance).
- `throw_down_wind` → `throw_down` → `throw_down_follow` (the glove hand on a rail, the throwing hand up by the ear → driven straight down
  past the rail: a tin down a stairwell).
- `throw_lob_wind` → `throw_lob` → `throw_lob_follow` (underhand, a high arc onto a roof / over a wall). The old `throw_wind` →
  `throw_release` stays the plain overhand.
- `H2.E031A.THROW_HAND[<pose>]` = the ball centre at that pose (rig units, facing +x); `H2.E031A.ballAt(J, hand)` live from the joints
  (the fist + 2 along the forearm); `H2.E031A.ballArt(g, [x, y], r, { scuffed, note })` = the ball drawing.

**Props**: `baseball` `{ scuffed?, note? (marker scribbles; the readable note words are B's insert), r? (2) }` (held at the fingertips;
a free prop's origin = its centre), `pebble` (a small grey river stone), `tin` (exists; `color` = label — a red tomato tin `#c8322a`),
`marker` (exists), `crowbar` (= `pry_bar`: same drawing, fight matrix bar 33), `steel_bar` (exists: the shelf bar, Day 3–7),
**`hoe`** `{ color?, blade? }` (≈ 1.5 m garden hoe, blade 50 past the fist set square to the handle; two hands with **`hoe_raise`** →
**`hoe_chop`** (the blade into the soil ahead; hand 0 twelve units up the handle) — the captives digging rows; carried along the forearm
otherwise), **`forklift_keys`** `{ color? (fob #f07d1a) }` (two keys on a ring with an orange fob; hanging from the fist, or
`hand: "mouth"` = in the teeth: the fob sticks out of the mouth, the keys dangle — "her orange keys in her teeth"). While a figure holds
`forklift_keys` its body `lanyard_keys` hides its key (the same keys). Tess's lanyard: `{ type: "lanyard_keys", color: "#2b2b2b",
keyColor: "#f07d1a" }`. Frank's white radio = `walkie` `{ color: "#f2f2ee" }`; Tess's pistol in the belt = the CQB `holster`.

**Poses** also: `slide_drop` → `slide_feet` → `slide_pop` — the feet-first slide under a gate at full run: from a sprint
`{ t, pose: "slide_drop", blend: 0.08 }` → `{ t + 0.1, pose: "slide_feet", blend: 0.1, slide: { d: 80–100, dur: 0.75 } }` (on the hip,
front leg straight, the other bent under, arms up; the `slide` step = the decelerating skid) → `{ t + 0.9, pose: "slide_pop", blend: 0.14 }`
→ `go` run on (demo `A_throw.json` `slide_under`). `hold_head_big`, `head_pull_off` (above).

## Cast items (H2-E031 — pass 2A, 2026-11-10: the weak spots)

Demos: `episodes/H2-E031_baseball-player_zombie/h2/_demo/A2_items.json` + `A2_aimback.json` (sheets `A2_*.jpg`; runner `A2_run.mjs gen |
validate | preview --file A2_x.json`, shots in `A2_shots.mjs`, stage `A2_stage_ep` = the E003 `stairwell` plate + the REAL cast with demo
variants `tess@cleaver` / `butcher@cleaver`). The gun aimed in back view: `fights-combat.md` "Gun aim in back view (H2-E031 pass 2A)".

**Body `belt_cleaver`** `{ hip?: "right" (default: the near hip in side view) | "left" (the far hip: behind the body in side view), color?
(blade #c3c8cc), handle? (#5a3d25) }` — the butcher's cleaver hooked through its hole on a belt loop, blade DOWN along the thigh, edge
forward (front / back view: on that hip, edge outward); drawn over an apron / a coat. Hidden while either hand holds a `cleaver` (prop or
prop2). The draw = the belt_podger idiom: `{ t, arm1: { pose: "belt_reach", blend: 0.25 } }` (hand to the handle on the near hip) →
`{ t + 0.3, prop: { type: "cleaver" } }` → `{ t + 0.35, arm1: null, armBlend: 0.3 }`; hanging it back = the reverse with `prop: null`.
Tess Day 47 → 60: a variant with `{ type: "belt_cleaver" }` after her polo (with the CQB `holster` on the same hip, give the cleaver
`hip: "left"`). Demo `A2_items.json` `cleaver_views`, `cleaver_draw`.

**Prop `ball_bag` zipped / unzip** — `{ lying: true, zipped: true }` = the bag SHUT on the floor (a domed top, the zip line along it with its
pull at one end, two handles, no mouth, no balls); add `unzip: { at (s, the free prop's / actor's clock), dur? (0.9) }` = the pull runs along
the top, the mouth opens behind it and the balls (`count`, default 7; `scuffed`) rise into view — it ends as the open lying bag. One object
for "he sets the bag down, unzips it: seven scuffed balls" (p10 sh_s10_037–038): `{ type: "prop", prop: "ball_bag", lying: true, zipped:
true, unzip: { at: 0.9 }, count: 7, scuffed: true, x, y, scale }` (scale ≈ the figure's px per unit at that y, ≈ 3.5–4 on a full shot;
bigger in a close). Without `zipped` / `unzip` the lying bag is the old open one. Demo `A2_items.json` `bag_unzip`.

**Prop `water_crate` `{ stack: 2 }`** (or 3) — two crates, one on the other (the top crate on the lower crate's rim, its bottles hidden),
carried LEVEL on both hands (between the two fists, a little ahead) whatever the forearms do; `color` as before. Hug it low with
**`carry_heavy`** (hands under it at belly height, leaning back — the top crate's bottles reach the chin; the head stays drawn over
them) or high with `carry_front`. One crate (no `stack`) is unchanged (rotates with the forearm). The butcher hoisting two crates (p08
sh_s8_022–024): `{ t, pose: "crouch_reach_low" }` → `{ t + 0.45, prop: { type: "water_crate", stack: 2 }, pose: "carry_heavy", blend: 0.6 }`.
Demo `A2_items.json` `crates`.

**Headwear `beanie` seen from behind** (B2's ask, 2026-11-10): the back-view dome ran into the cuff band and the overlap filled as a hole —
a pale band + a dark line across the back of the head at eye level that read as a visor / a face on the W01 beanie dead (`zo_city_parka`,
`z_beanie`, `zf_beanie`, `zo_fisher`, `zv_fair_tee`, `zbr_tag_beanie`). At motion ≥ 10 the back-view dome now stops at the cuff top (one
solid hat + cuff, the bare back of the head below). Side / front (the band reads as a folded cuff there) and episodes below motion 10 are
unchanged. Test `A2_beanie.json`. Note: E032 (motion 10, rendered) has ≈ 4 shots with a beanie zombie seen from behind — a later patch of
those shots draws the fixed beanie.

## H2-E033 engine pass O (rig items, 2026-11-11)

Code: `channel/h2/rig.js` block `// ---- H2-E033 engine pass O (rig items, 2026-11-11)` (before `window.H2`) + one-line hooks (setProp
redraws on a `badge_light` change; the pole block exports `pp`; fight-gen / reach-check know `boat_hook`). Demo
`episodes/H2-E033_commando_zombie_part2/h2/_demo/O_props.json` (contact sheets `h2/preview/O_props/snaps/`).
- **Guard pistol LED** — `prop: { type: "pistol", color: "#7d8288", badge_light: "green" | "red" | "off" }`: a small LED window on
  the grip, lit green / red with a soft halo (`off` = dark). A later step with another colour redraws it. The refusal (Day 85/90):
  `{ t, prop: { …, badge_light: "red" } }` then `{ t + 0.3, dry_fire: true }` (SFX `gun-dry-click`). A pistol without the field is unchanged.
- **`grip_trainer`** `{ squeeze?: 0..1 | [[t, v], …] (shot clock), reps?: squeezes per second (a loop), color? (#e9ecef) }` — a steel
  spring taped between two white robot finger joints (graphite knuckles, grey tape), held in the fist; the joints close and the spring
  compresses. Pose `hold_phone` (hand up in front) reads best; it is small — a medium / close (`s` ≥ 6) to show the squeeze.
  `{ "who": "you", "pose": "hold_phone", "prop": { "type": "grip_trainer", "reps": 1.4 } }`.
- **`boat_hook`** `{ color? (#b08a5a wood | "#c9d0d6" aluminium), carry?: "upright" | "shoulder" | "trail", tilt?, hand? (1) }` — a harbour
  boat hook: a pole with a steel head (straight spike + a hook curving back) at the LEAD end. In the **pole family** (fight matrix
  `WEAPON.boat_hook = { fam: "pole", len: 150 }`, every `pole_*` pose, strike `pose: "auto"`, fight-gen `hook` / `sweep` / `chop_down`,
  reach-check tip 150): it runs on along the rear forearm like the `light_pole` (lead end 150 units past the rear fist ≈ 2.7 m, butt 14
  behind) so the pole blows reach exactly as measured — it is therefore a LONG (≈ 3 m) hook; the head always leads. Carried upright:
  head up, butt on the floor. New pose **`pole_hold_off`**: braced back, the hook level at chest height (≈ 120 units ahead of the rear
  fist) — holding a lunging dead one off at the pole's length: put the dead one's chest ≈ 125 × s px ahead of the hero's feet.
  Jab = strike `{ target, pose: "pole_jab", wind: "pole_jab_wind" }` (reach 110).
  **Shorter / longer hook (H2-E043 pass E4, 2026-12-04, opt-in, any motion level):** `"prop": { "type": "boat_hook", "len": 90 }` — `len` =
  units from the rear fist to the head (40–240; default 150 ≈ 2.7 m; 90 ≈ 1.6 m, −40 %). The head stays at the lead end, same size; the
  butt still 14 behind the fist. Carried upright the butt stays on the floor (the head ≈ head height at 90), on the shoulder the balance
  point keeps its share of the length, trailed the butt drags on the floor. In a pole pose the pose's slide is scaled with the length
  (lead end = (150 + pslide) × len / 150), and every blow reaches with that: right before the strikes are built the bearer's pole
  pose becomes the variant `<pose>~h<len>` (reachTip × len / 150; `H2.MATRIX.hookPose(name, len)`) — the engine's step-in, an `auto` /
  motion-33 placement (`_sp`), motion 54 pin / fend range, pass D `reach: "fit"` (its slide caps follow the len), fight-gen's spacing and
  reach-check all read it. An `auto` (or a varied head blow) picked for the 150 hook is re-picked for the short tip's height (never the
  same blow twice in a row when another meets it). Tip points at 90 (units ahead / above the feet, standing): `pole_up` 112 / −83,
  `pole_chop` 122 / −81 (standing heads), `pole_thrust` 117 / −72 and `pole_rise` 103 / −71 (neck / a stooped head), `pole_mid` 119 / −58
  (chest), `pole_low` 125 / −43, `pole_hold_off` 77 / −57 (put the lunging chest ≈ 80 × s px ahead of his feet), drops only ≈ 0.5 m below
  the deck (`pole_drop` 44 / −29). No `len` = the 150 hook, byte for byte. Code `channel/h2/src/rig/60d_e033_island.js` (prop, `hookPose`,
  `hookLen`) + `src/stage/99zt_e043E4_hook.js` (the rename) + guarded lines in 99zo / 99zs; demo
  `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_E4/e4_demo.json` (+ `e4_ep.json`: sh_s1_071 / 075 / 076 with len 90).
- **`fire_extinguisher { hang: true }`** — carried hanging by its carry handle (black head, lever, gauge, red cylinder, a plain white band,
  the hose down its side), swinging a little with the walk. Without `hang` the old one (along the forearm, swung as a club) is unchanged.
- **`protein_bar_box`** `{ open?: true, color? (#c9a46a card), band? (#2f8f6a) }` — a small card box held by its top (upright); `open` =
  the lid torn up, four wrapped bars inside. **`protein_bar`** `{ open?: true, color? (#b9c3c9 foil), band? }` — one bar in the fist;
  `open` = the foil torn back, the brown bar showing. No text. (`bar_box` = the older open box carried in both hands.)
- **`site_radio`** `{ alarm?: true | [[t0, t1], …], color? (#f2b51c), lamp? (#ff6a1e) }` — a chunky yellow site radio / alarm: grey end
  caps, carry handle (held by it, hanging upright), round speaker grille, a dome lamp on top that flashes orange with a halo while the
  alarm runs. As a free `prop` object it stands on its feet at (x, y). Sound: `ringwaves { follow: "<actor>", from: "hand", dy: -20 }`
  (held) or `ringwaves { x, y }` just above the lamp (free), `notes` = the ringing windows.
  `{ "type": "prop", "prop": "site_radio", "x": 1450, "y": 1010, "scale": 4, "alarm": true }`.
- **`charge_crate`** `{ lid?: true, color? (#6b6a3e olive), n? (6) }` — a crate of red quarry charge cylinders, lid off (red caps + wire
  tails over the rim). Held in BOTH hands it sits level between the fists (`carry_front` / `carry_heavy`); free `prop` = on its foot.
  **`charge_stick`** `{ wire?: false, color? }` — one red charge cylinder with a two-wire tail, in the fist (the existing `charge` = the
  small black E029 block with a red light). The wired set on a brick vault is a stage object (agent O's stage block).
- **`tablet { cracked: true }`** — a crack star across the glass's top corner, the screen still lit (redraws when `cracked` changes).
- **W01 mix `gull_island`** (Gull Island, H2-E033): `zgi_coat` / `zgi_coat_grey` / `zgi_coat_woman` (station staff in torn white /
  pale-grey lab coats), `zgi_overalls` / `zgi_overalls_grey` (slate / grey overalls), `zgi_docker` (solid orange overalls),
  `zgi_docker_beanie` (orange jacket + navy beanie), `zgi_islander_knit` / `zgi_islander_coat` / `zgi_islander_woman` (plain coats), plus
  `z_plain` and one `zgi_guard` (the turned station guard: white plain `combat_helmet` + grey jacket, torn; no badge / number). Mix
  **`gull_guards`** = all guards (the spiral stair). Every `zgi_*` id is also an actor `who`. Solid garments only.

## Combined variants `who: "id@a+b"` (H2-E033 engine pass 2C, 2026-11-11)

An actor (or a crowd `who` list, a fight-gen actor, a flash figure) may wear two (or more) variants at once: `"calder@bare+scarf"`
= Calder bare-headed (variant `bare`: headwear []) with the scarf (variant `scarf`). Merged in order: the first variant replaces the
base fields as always; each later one replaces the fields it names, except the item lists (`headwear`, `body`, `face`), which merge
per item SLOT (item type + `hand`): a later item replaces the same slot, items only in the earlier lists stay, an empty list `[]`
clears the slot (`bare`'s headwear). `"mara@cold+tied"` = scarf + mittens + cuffs. Every part must be a variant of that character
(an unknown one stops validate). Single variants are unchanged. part-pack prints the rule; recap-import checks each part.
Demo `episodes/H2-E033_commando_zombie_part2/h2/_demo/E2C_variants.json`.

## Cast items (H2-E034 ninja)

Engine pass A (2026-11-12), rig only. Code: `channel/h2/rig.js` block `// ---- H2-E034 engine pass A (ninja items, 2026-11-12)` (before
`window.H2`) + one-line registrations: fight matrix `WEAPON.kunai` (knife family), stage.js `THROWABLE` / `R_UNITS` for kunai and
shuriken (their options fly with them), `CARRY.baby`, step `draw_pistol` / `holster_pistol` field `reach`; fight-gen and reach-check
treat a kunai as a knife. Demo (not the video): `episodes/H2-E034_ninja_zombie/h2/_demo/A_gen.mjs` → `A_items.json` on the demo stage
`_demo/A_stage_ep` (demo cast, E032 demo plates); contact sheets `_demo/A_stage_ep/h2/preview/A/snaps/contact-sheet-*.jpg`, throws
in flight `…/preview/A_tc/`, a fight-gen test with two kunai `…/preview/A_fg/` (`h2/fights/A_fg.fight.json`).

**Props**
- **`kunai`** `{ color? (#17181b), ring? (true), reverse?: true, halo? (pale rim on a dark blade; false = none), grip? (#34373c),
  lying?: true, centered?: true }` — the black double-edged throwing knife: leaf blade, cord-wrapped grip (three wrap lines), ring
  pommel behind the fist. The point is 12.6 units from the fist (= the long `combat_knife`), so it is a KNIFE everywhere: every CQB
  knife pose (`twin_guard`, `blade_*_l/_r` …), strike `pose: "auto"` (fight matrix family `knife`), fight-gen beats (`thrust`,
  `slash`, `stab_down` …, `hands: { "0": { "type": "kunai", "reverse": true }, "1": { "type": "kunai" } }`), reach-check. Forward grip
  by default, `reverse` = icepick; a CQB pose's blade angle wins as for combat_knife. Thrown: `{ t, throw: { style: "over" | "hip",
  to: { actor, pt: "head" } } }` with the kunai in hand — it spins in flight and kills on a head hit (the ball object; the blade
  stuck in the head / wall after the hit is pass B). Floor: `{ type: "prop", prop: "kunai", lying: true, x, y (floor), scale }`.
  Never `combat_knife` with a kind — `type: "kunai"`.
- **`shuriken`** `{ color? (#9aa0a6 steel), points? (4 | 8), size? (1), lying?: true }` — a flat steel star with bright facets, an ink
  edge and a dark centre hole; 4 points = his, `points: 8` = the training brother's. In the hand it sits flat just past the fist
  (`hold_phone` shows it; any pose). Thrown with `throw` (`style: "hip"` = the quick flick; the ball object spins it flat on a
  near-straight line at short range; `end: "none"` = a miss flying on). True size: ≈ 18 px across at s = 5 — a medium or closer
  shows it in flight; a wide shows the trail. Floor: `lying: true` (foreshortened), or upright on a wall with `rot`.
- **`baby`** `{ color? (#f4f2ea) }` — the swaddled baby held in both arms at the chest: a white bundle across the forearms, a round
  white head with dot eyes peeking from the hood at the front end. Upright (PROP_UPRIGHT). Pose **`hold_baby`** (side) /
  **`hold_baby_front`** (front view) puts both hands under it; with cast `carry: true` the stage's `CARRY.baby` holds both hands on it
  in every pose and walk.

**Body items** (list after the garment)
- **`shuriken_pouch`** `{ color? (#17181b), side? "left" | "right" }` — a small black belt pouch on the hip with a buckle-less flap
  (a pale edge line so it reads on a black jacket). Side view: front of the hip; front view: the figure's left = screen right
  (face 1); back view: screen left.
- **`kunai_belt`** `{ color? (#34373c grips), n? (3) }` — kunai handles with rings tucked at the small of the back, drawn over the
  garment: side view a small fan of handles up and back behind the lower back, back view three handles side by side (a parachute
  pack listed after it covers it), front hidden. Each hand holding a `kunai` takes one handle away. Story: `n: 3` Day 0, `n: 2` after
  the jet (a variant).
- **`holster { at: "thigh", suppressor?: true, side?, color? }`** — a drop-leg holster strapped to the right thigh (follows that thigh:
  side view leg 1, front leg 0 = screen left, back leg 1), two thigh straps, a drop strap from the belt, the grip up and back out of
  its top; `suppressor` = the can showing below it. Grip and can vanish while a hand holds a pistol. Draw / holster from it:
  `{ t, draw_pistol: { reach: "thigh_reach", prop: { suppressor: true } } }` (pose **`thigh_reach`** = the hand down at the thigh grip;
  without `reach` the hip pose `holster_reach`), `holster_pistol: { reach: "thigh_reach" }`. Without `at` the old hip holster.
- **Suppressed pistol** = the existing `{ type: "pistol", suppressor: true }` (H2-E032): a long black can on the muzzle (≈ 0.6 of the
  slide; the muzzle point moves out with it), and every `gunfire` from it is kind `silenced` by itself: a tiny flash, a small pale
  puff, no big smoke, brass. SFX: `silenced-cough` (library) — or name a new `pistol-suppressed-*` id for h2-merge to generate.
  Dario's loud pistol = a plain `pistol`.
- **`parachute_pack`** `{ color? (#17181b), strap? (#3a3d42) }` — a flat black container on the back (side: a slab behind the back;
  back: the whole container with its flap seams), grey shoulder straps + chest strap (front: both straps and the chest strap; side:
  the near strap over the shoulder to the hip). Day 0 variant only; the canopy is pass B.
- **`back_dressing`** `{ color? (#f4f2ea), stain?: true | "#b0302a", torn?: true }` — the stitched cut: a long white gauze strip taped
  diagonally across the upper back (back view: shoulder blade → the other side's lower ribs, tape at both ends; side view: the strip
  on the back of the torso; front view: two tape ends over the left shoulder). `stain` = a small red seep (mild), `torn` = the lower
  half peeled up off the skin (the end tape gone). Hidden whenever another body item covers the torso (jacket, shirt, gi, overalls …),
  so it can stay in a variant that later puts the jacket on — the jacket-off / stitching variant shows it.
- **`forearm_wraps`** `{ color? (#8e949a steel grey), hand? (both) }` — cloth bands wound from the wrist to just below the elbow on both
  forearms, four diagonal wrap lines, a pale end line at the wrist; over the jacket sleeves, every view. USE THIS for "steel-grey cloth
  wraps on both forearms" — `forearm_guards` (H2-E023) are plain foam pads with no wrap, `hand_wrap { hand: "both" }` wraps only the hands.
- **`baby_sling`** `{ color? (#f4f2ea), baby?: true | false }` — a white cloth sling across the body from the far shoulder to the near
  hip, the swaddled baby in it at chest height (round white head, dot eyes, no hair, peeking over the sling's edge); `baby: false` =
  the empty sling (after the father lifts her out: a variant `@empty`, and give the father the `baby` prop). Back view: the strap only.

**Hair `top_knot`** (men) — short-cropped black cap (smooth edge, like `crop` / `messy_short` without the tufts) + a small tight knot
high at the back of the crown with a pale tie line. The ninja: `hair: { style: "top_knot", color: "#141414" }`. `bun` stays the
women's bun (a big round bun: on a man it reads as a woman's bun — checked in `A_hair`). Not in any women's list (no hair registry).

### H2-E034 engine pass B1 (rig items)
- **Body `flight_bag`** `{ color? (#2b2b2b), at?: "hip" (default) | "chest", strap? (#55595e) }` — the pilot's small black flight bag
  clipped to the parachute harness (a soft case, a flap, a grey clip strap up to the harness); side: in front of the hip / chest; front:
  the figure's right side of the belly; back: hidden. List it after the garment and `parachute_pack`.
- **Prop `carbine` `wrap: true | "<colour>"`** (#8e949a) — a dull cloth wound round the handguard and the barrel (diagonal turns, a
  loose end): "hide anything that shines". `{ type: "carbine", wrap: true }` in every shot that holds it.
- `parachute_pack` side view now sits behind the back (it used to cover half the torso, so a white `combat_shirt` read black). In a side
  view the near arm and the harness strap still cover most of a narrow torso: a white shirt reads best in front / back views.

## Cast items (H2-E035 chef)

Engine pass A (2026-11-15), rig only (+ W01 crowd mixes, + phone_ui `case`). Code: `channel/h2/rig.js` block `// ---- H2-E035 engine
pass A (chef items, 2026-11-15)` (before `window.H2`) + stage.js block "H2-E035 engine pass A (stage)" (phone_ui case only); fight matrix
`WEAPON.cake_knife` / `WEAPON.pruning_shears` (knife family), reach-check `TIP`, fight-gen's knife checks read the knife family (any
knife-family prop counts as a knife for `thrust` / `slash` / `stab_down` / `stab_back` / `hook`), fight-matrix rows `cake_knife`, `shears`.
All opt-in: an old cast draws byte-identical. Demo (not the video): `episodes/H2-E035_chef_zombie/h2/_demo/A_gen.mjs` → `A_items.json`
on `_demo/A_stage_ep` (demo cast, E030 kitchen plates); contact sheets `_demo/A_stage_ep/h2/preview/A/snaps/contact-sheet-*.jpg`, a
fight-gen test with the cake knife `…/preview/A_fg/` (`h2/fights/A_fg.fight.json`), the matrix `…/h2/fights/matrix.md` (30/30 ✓).

**Headwear**
- **`veil`** `{ color? (#f6f4ef), dust? (true → #b9b8b2 + a dirtier hem edge), length? ("long" to the knees | "short" to the shoulder
  blades), opacity? (0.8) }` — the bride's veil fixed at the back of the crown: list it AFTER the hair (`top_bun`: the bun stays visible
  above it). Head part: side = a fold down the back of the head, front = two thin edges at the temples, back = over the back of the
  head below the bun. The falling sheet is drawn in figure space (a headwear hook): side view behind the head and back, flaring to a
  soft scalloped hem; front view two thin edges flaring outside the shoulders; back view the whole sheet over the back (hem scallops,
  two soft folds). Translucent (fill-opacity 0.8). Sways and trails with motion ≥ 3 (walk / run); works on a zombie head (grey-green
  under it). Clara turned: `kind: "zombie"`, `hair: { style: "top_bun", color }`, `headwear: [{ type: "veil" }]` (later `dust: true`),
  `body: [{ type: "dress", color: "#f6f4ef" }]`.
- **`skullcap`** `{ color? (#17181b) }` — a close-fitting black kitchen skullcap: a plain dome down to just above the ears, no cuff and
  no seams (the `beanie` has a turned-up band). Back view: it covers the whole back of the head (a white strip left under a cap edge reads as a grin on a bald head).

**Body items** (list after the garment)
- **`side_towel`** `{ color? (#f4f4f0), hip? "left" (default) | "right" }` — the white kitchen towel tucked into the waist at the hip,
  a folded top band, hanging flat to mid-thigh; follows that thigh, a small swing at motion ≥ 3. Drawn over the legs in every view (the
  signature item must read): side view the left hip sits a touch back of the hip line, the right a touch forward; front view the
  figure's left = screen right (face 1); back view screen left. Hidden while a hand holds the prop `towel_cloth`. (BODY `towel` = a
  towel round the shoulders — a different item.)
- **`shears_belt`** `{ color? (#c8322b handles), side? "right" (default) | "left" }` — red-handled pruning shears hooked on the belt at
  the hip, blades DOWN, handles up (side view: right = over, left = the far hip, behind the body; front: the figure's right = screen
  left; back: screen right). Hidden while a hand holds `pruning_shears`.
- **`ankle_wrap`** `{ leg? (1 = the right), color? (#e9e4d6 florist's tape) }` — tape round the ankle and over the foot (not the shin),
  three wrap lines. (`bandage_leg` = a wrap round the shin.)
- **`forearm_marks`** `{ kind: "scars" (default) | "burn", arms? ([0, 1] for scars, [1] for a burn; a number = one arm), color? }` —
  skin marks on the stick forearm, drawn over everything (sleeves too — use it with bare / rolled arms): `scars` = pale criss-cross
  oven-burn lines wrist → elbow (#efd2bf with a thin ink edge), readable at a 2× push-in (the first head chef; the hero's Day 55
  close-up); `burn` = one fresh red-pink patch on the forearm (#e0707a, Day 7 pan-handle burn).
- **`bandage_hand` `twist: true`** (+ `twistColor?` #3f8f3a; with `wrap: true` for the wrapped look) — a small green wire twist tied
  off on the back of the bandaged hand: a 3-turn spiral + a short tail (Daniel's left hand Day 0: `{ type: "bandage_hand", hand: 0,
  wrap: true, twist: true }`; the hero's left palm from Day 30 the same with his `hand: 0`).
- **The cut palm before it is wrapped** = the existing **`palm_cut`** `{ hand: 0, fresh: true, color: "#b0302a" }` (a pale palm with
  one thin red line across it; mild).

**Props**
- **`cake_knife`** `{ color? (#d9dde2 blade), ribbon? (#ffffff), reverse?: true, lying?: true }` — the long silver cake knife: slim
  blade, rounded tip, point 20.2 units past the fist (1.6 × the combat knife), white handle, a white ribbon bow at the bolster with two
  short tails that flutter (in hand 1). A KNIFE everywhere: CQB blade poses (`twin_guard`, `blade_*_r` …), strike `pose: "auto"`
  (matrix family knife, len 20.2), fight-gen `hit` / `thrust` / `slash` / `stab_down`, reach-check. In a bar pose (`bar_chop_wind` →
  `bar_chop`, an overhead chop) it lies on along the forearm. Floor: `{ type: "prop", prop: "cake_knife", lying: true, x, y, scale }`.
  No two-hand cleaver hooks exist (the cleaver has none either).
- **`pruning_shears`** `{ color? (#c8322b handles), open? (true = 18° | degrees), lying?: true }` — held in the fist, blades forward
  (a knife: CQB poses aim them), red handles in the hand. Matrix family knife, reach 7.4 (a short stab: strike `pose: "auto"`); works
  in `point`, `reach_forward`; pose **`snip_cut`** (side) = the shears (hand 1) up at chest height cutting a wire / strap the other
  hand holds taut just beyond (give it `open: true` then `open: false` for the snip).
- **`cake` `tiers: n`** `{ tiers: 7, stand? (true), color? (#fbfaf6), trim? (#e9e2d0 piping), knocked?: true }` — the tiered wedding
  cake on a tall silver stand, a FREE prop (origin = the floor under the stand; scale = the figures' s → 7 tiers ≈ 1.1 × a figure):
  white drums getting smaller, a cream piping line round each tier's base, sugar flowers (ivory / pale pink) on top. `knocked: true` =
  toppled on its side (Day 0 stampede): the stand lying, the bottom tiers together, the upper ones rolled apart (one upright, one
  upside down, two broken open), icing smears + crumbs — about 4 × the standing cake's width to the right of the origin. Without
  `tiers` the old celebration cake (`slices`, `left`) is unchanged.
- **`veil`** (prop) `{ color?, dust? }` — the veil lying crumpled on the floor (a free prop, origin = the floor under its middle, ≈ 60
  units long, a bunched heap at the left end, the scalloped hem toward the camera): Day 30 "a long white veil lies still at the edge
  of the steel".
- **`towel_cloth`** `{ color? (#f4f4f0) }` — the towel bunched in the fist (smothering a phone on a counter: the fist on it with
  `reach_forward` / `slap_down`; a cloth round the hand), a corner hanging below. Upright at the hand. The wearer's `side_towel` hides.
- **`wire_spool`** `{ color? (#3f8f3a) }` — a small spool of green florist's wire held in the fingers (just past the fist), a short
  loose end. Works in hand 1 or as `prop2` (hand 0).
- **`walking_stick` `kind: "broom"`** `{ color? (#d8c08e pole), rag? (#b5ad9e) }` — a broom handle used as a crutch: drawn in figure
  space from under the armpit through the hand down to the floor, a rag pad wrapped round its top; it leans with every arm position
  (the arm raised: it hangs from the fist). Carry it in the hand on the hurt side (hand 1 for Ivy's right ankle). Cycle
  **`crutch_limp`** = the limp with the RIGHT leg (1) hurt and the broom in hand 1 swinging forward with that foot and planting just
  ahead of it, the free arm 0 swinging opposite: `{ t, go: { to, gait: "limp", cycle: "crutch_limp" } }` (a side-view walk). Pose
  **`crutch_stand`** = leaning on it, the hurt foot off the floor. Ivy Day 31–55: `ankle_wrap { leg: 1 }` + `prop: { type:
  "walking_stick", kind: "broom" }`. (The old `crutch` prop is the metal underarm crutch.)
- **`party_speaker`** `{ color? (#1a1b1e), ring? (#6fd0ff), playing?: true | [[t0, t1], …], floor?: true }` — the round black battery
  party speaker: a drum on its side, a big round grille, a carry strap on top. In the hand it hangs by the strap (swings at motion ≥
  3); `floor: true` = a free prop standing on the floor (origin = under it). `playing` = the grille ring pulses softly and small note
  marks rise and fade (no text). Sound: add a `ringwaves { x, y, scale, notes: [[t0, t1]] }` object on it and a music / speaker SFX.
- **`phone` `case` / `color`** — `case: "<colour>"` = a case round the phone (a slightly larger slab in that colour), `case: "clear"` =
  a pale translucent rim; `color` = the phone body (default #1d2226; `"#f2f2ee"` = white). Daniel: `{ type: "phone", case: "#23345c" }`;
  Ivy: `{ type: "phone", color: "#f2f2ee", case: "clear" }`. The same fields on the stage object **`phone_ui`** (held up to camera):
  `case: "#23345c"` = a navy case rim round it, `color: "#f2f2ee", case: "clear"` = a white phone in a clear case.
- **`beef_strips`** `{ n? (5), color? (#5a2a1e) }` — a hank of dark salted beef strips tied on a string: the knot at the origin (the
  fist, or a hook: a free prop hangs from its origin), strips hanging in different lengths; swings.
- **`canvas_bag`** `{ color? (#c9b48a) }` — a plain canvas holdall (the bag of cured beef): two handles up to the fist, a soft flat
  body, a fold line (no print); swings. `sack` stays the burlap sack (weave + a faded red band) — use `canvas_bag` for "a canvas bag".

**Not in this pass.** The `cleaver` is NOT in the fight matrix: strike `pose: "auto"` / fight-gen `hit` with a cleaver = the boots (a
kick). Write cleaver blows by name — `strike: { pose: "bar_chop", wind: "bar_chop_wind", tool: 20, … }`, `bar_swing`, `bar_backhand`,
floor `bar_ground_chop` (fight-gen `chop_down` already takes `bar_ground_chop`). Registering it (bar family) would change the built
E016 / E031 cleaver fights, so it needs a motion-gated pass. The stage set pieces (LED wall, food lift, Sky Ring, ice chute, trawler)
= pass B.

**W01 crowd mixes** (`note_aster`): **`aster_wedding`** (the Sky Ring dead: `zas_suit_charcoal` / `_navy` / `_black` (+ torn ties),
`zas_dress_plum` / `_teal` / `_rose` / `_gold` / `_black`, `zas_waiter` = white jacket + burgundy waistcoat (≈ 12 %), `zas_cook`
(white jacket + apron), `zas_cook_cap` (white jacket + black skullcap), `z_plain`), **`wrenhaven_porters`** (`zwh_porter` orange dock
jacket + black rubber boots, `zwh_porter_beanie` + grey beanie, `zwh_fishmonger` green rubber apron + boots), **`wrenhaven`** (the
city: residents `zwh_resident_coat` / `_beanie` / `_woman` / `_bob`, a few guests and porters, `zwh_shop` navy apron, plain dead).

## Engine pass C (H2-E035 chef, 2026-11-15)

Code: `channel/h2/rig.js` block `// ---- H2-E035 engine pass C (2026-11-15)` + `channel/h2/stage.js` block of the same name (both before
the `window.*` export). All opt-in. Demo `episodes/H2-E035_chef_zombie/h2/_demo/C_items.json` (generator `C_gen.mjs`), sheets
`h2/preview/C1 … C4/snaps/`.

**Phone screens (stage object `phone_ui`)**
- **`phone_ui { app: "music" }`** — a music player: `title`, `artist`, `source?` ("PLAYING FROM" line, "Party Mix"), album art =
  `art: "<insert id>"` or `artColors: [c0, c1]` (soft gradient square, default orange → rose), `bg?: [top, bottom]`, `len?` (s, 214),
  `pos?` (s at `at`, 0), `playing?: true | false | [[t0, t1], …] | [[t, bool], …]` (default true; `paused: true` = paused), progress bar
  + elapsed / −remaining that advance only while playing, big white play / pause button (the icon follows `playing`), `device?`
  ("PARTY SPEAKER": the green connected pill with 3 equaliser bars that move while playing; `""` = no pill), `accent?` (pill colour
  #4ade80), `liked?`, `thumb?: true | [[t0, t1]]` (a bold stick thumb from the lower right hovering over play; it presses the button at
  every play / pause change and at `taps: [t…]`), `notice?` (a banner that slides down over the header — see `lock`). All usual fields:
  `time`, `signal`, `hold`, `color` / `case` (Ivy: `color: "#f2f2ee", case: "clear"`), `x, y, w, at`. Legible at w ≥ 380.
- **`phone_ui { app: "lock" }`** — the lock screen: big clock `time` ("04:12"), `date` ("Thursday 15 August"), padlock, `carrier?`
  (status-bar left text, none by default), `wall?: [top, bottom]` or `wallpaper: "<insert id>"`, notification cards under the clock:
  `notice: "text" | { title?, text, at?, until?, icon?: "battery" | "msg" | "bell", when? ("now") } | [ … ]` (each fades in at its `at`,
  default `at + 0.3`); with `lowBattery` and no `notice` the card "Low Battery / N% battery remaining" (red battery icon) appears by
  itself (`notice: false` = none). Torch + camera buttons at the bottom: **`torch: true | [[t0, t1]]`** lights the torch button white
  (Day 60: the phone torch switched on). A text starting with a number + % (`"4% battery …"`) is refused by validate (time-string rule):
  write `"Only 4% battery left"`.
- **`battery: pct | [[t, pct], …]` + `lowBattery?: true | false`** on ANY `phone_ui` (chat, weather, alarm, photos, video, delivery,
  music, lock) — the status bar shows the level: icon filled to pct, "N%" beside it (signal bars shift left); low (default pct ≤ 20) =
  icon and figure red #ff3b30. Day 57 "it shows four percent": `{ app: "lock", battery: 4, lowBattery: true, … }`.

**Phone torch**
- **prop `phone` `torch: true | [[t0, t1], …]`** — a white LED dot with a soft halo at the phone's top end, lit inside the intervals
  (in the hand, or a free `prop` phone lying on a crate). Can be added by a later step of the same held phone.
- **stage `beam { follow, kind: "phone" }`** — a phone torch: from the actor's hand (`hand?`, default the prop's hand / 1), a short
  wide soft cool-white cone (`len` 300, `spread` 150, `angle` 12° below level, or `aim: [x, y]`) + a small bloom at the phone. It is lit
  only while the held phone's `torch` is (no `torch` field = always). A beam without `kind` whose actor holds a phone WITH `torch` is a
  phone torch too. (Plain `beam { from: "hand" }` with a phone already worked = the long narrow torch cone.) Day 57 roof / Day 60 logbook.

**Props**
- **`hairpin`** `{ color? (pearl #e9e4da), metal? (gold #c9a24a), glint?: false, lying? }` — a small hairpin with a pearl head pinched
  between finger and thumb (two short ink strokes at its foot), standing up above the fist; a small 4-point glint twinkles on the pearl
  every 1.6 s. ≈ 7 units tall: `scale` 1.5–2 for a 2× push-in. `lying: true` = on its side (free `prop` on a table / the pass, scale ≈ 3.4).
  Pose **`hold_small`** — the hand raised in front of the chest, head tipped down (looking at a small thing in the fingers).
- **`jacket_folded`** `{ color? (navy #1f2a44), hand? (1), size? (1), rest?: "chair" | "crates" | "floor" | "table", lying? }` — Daniel's
  suit jacket folded in half: navy, a lapel V with a button, a sleeve end, a sheen along the fold. HELD = over the carrying forearm (the
  fold on the arm, the cloth hanging down, follows the arm every frame) — use pose **`carry_draped`** (that forearm level at the waist).
  FREE (stage `prop`): default = draped over a chair back / rail, origin = the fold (put it on the top rail); `rest: "crates" | "floor" |
  "table"` or `lying: true` = folded flat on a surface, origin = under its middle (scale 4–4.5 in a store-room wide). It is `rest`, not
  `on` (`on` = the stage's visibility field). A free prop behind a plate occluder (a crate) needs `layer: "actors", z` to show.
- **free `walking_stick`** (both kinds) — `floor: true` = standing on its foot (origin = the foot; lean it with the prop's `rot`, e.g.
  −12 against a counter); `lying: true` = flat on the floor (origin = under its middle). `kind: "broom"` as a free prop with neither flag
  stands on its foot too (it drew nothing before). Held sticks unchanged.
- **free `cleaver` `lying: true`** — flat on a counter / the floor, blade face up, origin = under its middle (like `cake_knife` `lying`;
  `rot: 90` is no longer needed). In the hand nothing changes.

## Cast items (H2-E036 SWAT)

Engine pass A (2026-11-15), rig + two stage objects. Code: `channel/h2/rig.js` block `// ---- H2-E036 engine pass A (SWAT items, 2026-11-15)`
(before `window.H2`), `channel/h2/stage.js` block of the same name (before `window.H2Stage`) + one-line hooks: the pose mixer adds a pose's
`aimRot` to an aimed-gunfire `aim` (only `mg_prone` has one), `AIM_POSES` += `mg_prone`, `mg_kneel`, `shield_aim` (aimed gunfire keeps these
poses and only turns the bore); `pipeline/h2/reach-check.mjs` TIP `halligan: 34`; `pipeline/h2/fight-matrix.mjs` row `halligan`;
`pipeline/h2/combat-tiers.mjs` HEAVY += `belt_mg` (the tripod gun = a mounted machine gun: no cap); `pipeline/h2/sheets.mjs` hair registry
`hair_change` (below); W01 `zkw_*` + four mixes. Demo (not the video): `episodes/H2-E036_swat_zombie/h2/_demo/A_gen.mjs` → `A_items.json` on
`A_stage_ep` (E021 apron plates, demo cast); sheets `A_stage_ep/h2/preview/A/…`, `A2`, `A3`, `A4`; matrix `A_stage_ep/h2/fights/matrix.md`.

**Headwear `visor_helmet`** `{ color? (#1b1c1f black), visor? (clear #d4e8f2 | any colour), dark?: true, opacity? (0.22), up?: true,
lineColor? (#4a4f57) }` — the tactical helmet (combat_helmet dome, chin strap, rim) with a full FACE VISOR hinged at the temples. Down
(default) = a pale clear shield over the whole face: the eyes, mouth and expression read through it, two white glints + a shell shine;
`dark: true` = a smoked visor (#262b33, 0.94): faceless (Hale's men). `up: true` = raised onto the brow (face fully clear; a dark visor
raised shows a dark band). Side / front / back. Team colours: hero black, team olive #5b6136, Ortiz sand #c2a878, Hale's men matte grey
#7d8288 + dark. A W01 dead head under a raised visor reads grey-green (`zkw_guard`, the bitten officers' twins). The visor state is static
per cast entry: change it with a variant (`you@up`).

**Prop `halligan`** `{ color? (#8e959b), lying? }` — the forcible-entry bar along the forearm (fist on the shaft): far end = the HEAD (flat
adze one side, tapered pick the other) 31–36 units past the fist, a two-prong flat CLAW 7–14 behind it. **Fight matrix: bar family,
len 34** — strike `pose: "auto"`, fight-gen `hit` / `chop_down` / floor blows, every `bar_*` pose (`bar_ready`, `bar_jab`, `bar_chop_wind`
→ `bar_chop`, `swing_high`, `bar_ground_chop` …); reach-check tip 34; matrix 10/10 (`A_stage_ep/h2/fights/matrix.md`). Prying a pit lid /
a bar handle = the pry bar's `bar_brace` / `bar_hook` poses. Free: `{ type: "prop", prop: "halligan", lying: true }` (horizontal).
**Motion 14** (2026-11-18): seven halligan blows (`hal_hook`, `hal_overhead`, `hal_rise`, `hal_return`, `hal_spike_down`, `hal_pick_up`,
`hal_haft`), kicks drawn with the bar cocked (`hk_*`), knockdown kicks → auto finish: `fight-variety.md` "Motion 14".
**Body `halligan_back`** `{ color? }` — the bar across the back (side view: the head over the back shoulder behind the helmet, the claw at
the hip; front / back: diagonal, the head over one shoulder); hidden while a halligan is in either hand.

**Body `flashbangs`** `{ n? (2, 0–3), color? (#1c1d20) }` — small black stun cans on the vest straps (list after `chest_rig`; side view one
can at the chest; hidden from behind). **Prop `flashbang`** `{ color?, pin?: false, lever?: false, centered?: true }` — the can in the fist
(upright). Throw = the grenade recipe (`grenade_pin` → `grenade_throw_wind` → `grenade_throw`, then a free `prop` `{ prop: "flashbang",
centered: true, pin: false, lever: false, x, y, go: { to, at, dur, arc, spin, ease } }` from `H2.E032A.GRENADE_HAND[pose]`).
**Stage object `flash_burst`** `{ x, y, at, size? (px 220), smoke?: false, ring?: false, seed? }` — the bang: a white core + big white halo
+ a ring of uneven white rays (0–0.12 s, gone by 0.6 s), a ground ring, then low grey smoke (≈ 3 s). No fireball. Pair with
`fx.flash: [[at, 0.25, "#ffffff"]]`.

**Prop `belt_mg`** `{ color? (#1e1f22), tripod?: false, belt?: false, can?: false, stand?: true (free) }` — a belt-fed machine gun on a LOW
TRIPOD. In hand 1 it is a GUN (`GUN.belt_mg`, kind **hmg**: gunfire `{ actor }` bursts at gap 0.085, tracers every 3rd, brass, a light
recoil); the three tripod legs, the olive ammo can and the brass belt (feed tray → can) are drawn DOWN TO THE FIGURE'S GROUND (y 0)
whatever the pose. Poses: **`mg_prone`** (arg = aim; lying behind it, the support hand on the butt stock; aimed gunfire works — the pose's
`aimRot: -90` is added by the mixer), **`mg_kneel`** (kneeling behind it, gun at chest height — a taller tripod), **`mg_feed`** (the
loader kneeling beside it, both hands low at the belt; place him ≈ 20 × s px behind the gun's mount). `tripod: false` = carried (up the
container ladder): a short belt end, no legs. Free: `{ type: "prop", prop: "belt_mg", stand: true, x, y (ground), scale }` (the gun left
by the pallets). combat-tiers: heavy (no cap). On a container roof the gunner's y = the roof line; the legs reach that line.

**Flare pistol** — IN HAND `prop: { type: "pistol", kind: "flare" }`: an orange flare gun (fat barrel, wide bore, chunky grip, hammer) in
every one-hand pistol pose / holster / gunfire (kind pistol; give the gunfire `brass: false`); free `{ type: "prop", prop: "flare_pistol",
lying? }` (in the emergency kit). **Stage object `flare_shot`** `{ actor | from: [x, y], to: [x, y], at, dur? (0.9), arc? (px 140), color?
(#ff4a1a), size? (px 15), burn? (s 4), trail?: false, seed? }` — the burning flare: white-hot core in a red-orange ball + glow, a smoke
trail (a puff every dur / 14, each rising and fading over ≈ 1.6 s), then sputtering sparks where it lands for `burn` s. With `actor` it
leaves that actor's muzzle (keep him still while it flies). The fuel catching = `fire` objects / the fire wall (pass B).

**Riot shield, black** — `riot_shield { color: "#1c1d20", window?: false }`: opaque black, a light inner rim (reads on a dark plate), a
small clear viewing window near the top, always held UPRIGHT at the hand (its own `__place`). The SWAT shield = **prop2** (hand 0, the left
arm) with the gun in hand 1: poses **`shield_aim`** (arg = aim: the shield low from shoulder to knee, the pistol / carbine over its top
edge; aimed gunfire keeps the pose), **`shield_cover`** (crouched behind it, the gun low — rounds sparking on the shield: `bullet_hit`
metal), **`shield_walk`** (as the pose and as `arm0` / `arm1` layers in a walk). Without `color` / `window` the old clear shield is unchanged.

**`cuff_wrist { chain: "cut" }`** — the cuff ring with two short links and a cut open hook (Rhea from Day 1; without `chain` = the open
second cuff, still a prisoner). **`bandage_arm { upper: true }`** — the white band high on the upper arm (the bearded prisoner's shoulder).

**Prop `bolt_cutters`** `{ color? (#c8322b grips), open?: true }` — along the forearm, short jaws at the far end (`reach_forward` at a chain).
**Prop `cold_crate`** `{ color? (#f4f5f2), seal? (#1e7bff), broken?: true, cracked?: true, label?: false | "torn", lid?: false, stack?: n |
[cols, rows] }` — the white insulated cold-chain crate with a bright blue strap seal + round seal tag and a white barcode label (no text):
carried in BOTH hands (`carry_front` / `carry_heavy`, level between the fists); free = on its foot; `stack` = a pile (free only).
`broken` = the seal snapped (Day 47), `cracked` = a crack down one side (the crate that cracked in the hold).
**Prop `ship_label`** `{ color?, torn?: false }` — the white label torn off a crate (barcode + three grey lines; the readable address goes
on an insert / paper close-up), upright in the fingers (`hold_phone` / `hold_small`).
**`tablet { case: "<colour>" }`** — a rugged case round the tablet: the flight-bag tablet = `{ type: "tablet", color: "#c9ced3", case:
"#18191b" }` (+ `tablet_ui` for its screen).

**Facewear `gas_mask`** `{ color? (#2a2c30) }` — a black half-face respirator over nose + mouth with a round filter canister at the front and
a head strap; the eyes stay free; works under the clear visor (`you@mask`: Day 0 15:00–15:50).

**Hair registry `hair_change`** (`pipeline/h2/sheets.mjs`) — a story beat that changes a woman's hair is declared on the character:
`hair_change: { variant: "crop", style: "swept_crop", color, day: 43, why }` (Rhea's braid cut off on Day 43). h2-cast records it in her
registry entry (`change`), counts it in the "used by other stories" check, and logs a `!` warning for any OTHER variant of a named
character (not an `extra` group, whose variants are other people) that changes the hair without it. The base style stays the one checked for Ep. 1 ↔ Ep. 2 / sequel identity.

**W01 Kestwick dead** (`note_kestwick`): `zkw_loader`, `zkw_loader_beanie`, `zkw_loader_bald`, `zkw_loader_woman` (solid orange overalls),
`zkw_driver` (grey-blue work jacket + navy cap), `zkw_driver_brown`, `zkw_crew`, `zkw_crew_woman` (white shirt + dark torn tie),
`zkw_traveller` (blue backpack), `zkw_traveller_coat`, `zkw_resident`, `zkw_resident_tee`, `zkw_resident_woman`, `zkw_resident_hoodie`,
`zkw_athlete` (red top), `zkw_guard` (Hale's turned guard: matte-grey visor_helmet, dark visor raised, black shirt). Mixes
**`kestwick_cargo`** (the terminal), **`kestwick_freighter`** (the freighter decks), **`kestwick`** (city, airport road, bridge, gym,
barber), **`kestwick_stadium`** (the stadium herds).

### H2-E036 pass B props (2026-11-15)
rig.js block "H2-E036 engine pass B". Demo `episodes/H2-E036_swat_zombie/h2/_demo/B_sets.json` shot `B_props`.
- prop **`braid_cut`** `{ color? (#1b1b1d), band? (#c8322b: the tie at the cut end), len? (22), lying?: true }` — the cut plait, held by the
  cut end (hangs from the fist); free = falling with `go { to, spin, arc }` or lying on the floor (Day 43).
- prop **`scissors`** `{ color? (steel), handles? (#1b1b1d), open?: 0..1, lying?: true }` — barber's scissors, blades up out of the fist.
- prop **`headset`** `{ color? (#1d1e20) }` — a radio headset lying on the road (band, ear cup, boom mic, cord end): Hale's, Day 60
  (free prop; scale ≈ the plate's figure px / 100).

## Motion 13 (H2-E036 engine pass, 2026-11-16)

- prop **`pallet_stand`** `{ color? (#6b7178), carry?: true }` — a steel pallet / load stand (square post, flat cradle bar with two lips,
  splayed two-foot base). Same frame and grips as `coat_stand`: every `stand` family pose (`stand_ready`, `stand_swing(_wind)`,
  `stand_ram`, `stand_low`, `stand_ground`), the fight matrix (`pose: "auto"`), and a free stage `prop` fits to the figure height at its
  feet (`size`, 1 ≈ 1.75 m). New prop: no motion gate needed (E036 sh_s3_038 used `coat_stand` for Rhea's stand).
- free `jerrycan` `scale`: checked — a free prop's `scale` is honoured (E036 demo `m13_props`: scale 2 / 6 / `ground: true`); the
  PB note was not reproducible (likely `size`, which only the stands read).

## H2-E037 items (engine pass A, 2026-11-17)
Additive only (nothing drawn before changes).
- PROP `halligan` `{ look: "bender" }` — the electrician's **conduit bender**: a metre-long steel pipe handle (rubber grip cap at the butt) with a
  curved cast-iron SHOE + hook lip at the far end. Same frame and reach as the halligan (fight matrix bar family, len 34, every motion-14
  long-bar blow, reach-check tip 34): write it as `prop: { type: "halligan", look: "bender" }`; only the drawing differs. `shoe` = iron colour.
- PROP `padlock` `{ color? }` — body colour (default brass): Hollis's red lockout padlock = `{ type: "padlock", color: "#c8302a" }`.
- HEADWEAR `cowboy_hat` `{ color? }` — creased crown, wide brim curled up at the sides; one solid colour (nonzero fill). World dead `zlk_cowboy` / `zlk_cowgirl`.
- HEADWEAR `firefly_head` `{ color? }` + PROP `firefly_head` `{ color?, sit?, lying?, float?, rope?, worn?, hand? }` — the Lumo mascot head:
  a round FUZZY yellow ball, big black eyes, two antennae with yellow tips. `sit: true` = upright on a shelf (origin = its bottom; other
  mascot heads = another `color`), `lying: true` = tipped on the floor, `float: true` = bobbing face-up in water under a dark water line
  (origin = the water line; `rope: true` adds a short cord to the left = tied to a boat rail; `water` = the water patch colour — match the plate — `waterOpacity`, or `water: false` = ripple line only), held (default) = both hands (pose
  `hold_head_big`), `worn: true` = on the wearer's head. The Lumo suit = BODY `fox_suit { color: "#4c8c3c", bib: "#f2d23c" }`.
- W01 world: dead `zlk_*` + crowd mixes `lumen` (theme-park guests with glow-stick necklaces, scare actors in miner hats, cowboys, fuzzy
  mascots without heads, green-fleece staff), `lumen_gulch`, `lumen_mine` (`note_lumen`).

## H2-E037 pass B props (2026-11-18)

Registered from `channel/h2/stage.js` (block "H2-E037 engine pass B") into the rig's PROPS. Held or as a free `prop` object (`scale` ≈
the figure scale × 100 / 30 for a desk thing). Demo B_props / B_schedule (`h2/_demo/e037_B_demo.json`).
- `power_pack` `{ lit? (true: green LED), leads? (true: two short red / black leads with crocodile clips) }` — the portable power pack
  (upright). Long leads to a screen / tablet / radio = `rope { style: "hose", w: 2, color: "#c8322a" }` (a black one beside it).
- `wristband` `{ color? ("#f07d1a"), lying?: true }` — the orange first-aid wristband: a flat loop on the floor (the six in the holding
  room = six free props, small `rot` each) or a band held up. Its printed text only in a close insert (`paper` / an insert picture).
- `recorder` `{ lit?: true, text? ("CH3 20:41") }` — the black desk radio recorder; `lit` = the green display glowing (wired to a
  `car_battery` with two hose-style ropes). Dead = no `lit`.
- `lockout_tag` `{ color? }` — the paper DO NOT OPERATE tag on its string (red band, three text lines too small to read); tied to a switch =
  a free prop at the handle; the words read in a close insert (`paper { lines: ["DANGER", "DO NOT OPERATE", "HOLLIS"] }`).
- `berry_bowl` `{ n? (9) }` — a small bowl heaped with glossy black berries (held: `prop: { type: "berry_bowl", upright: true }`); knocked
  out of her hand = `prop: null` on the knock + `coins { kind: "berries", x, y, at, n, dir, speed }` (set-pieces.md).

## H2-E020 Morrow Park items (engine pass A, 2026-11-18)

Additive only (Morrow Devices robotics assembly campus + Glenmere).
- PROP `halligan` `{ look: "fence_post" }` — the mechatronics intern's **1 m aluminium fence post** from a robot cell: square extruded silver profile bar with a T-slot groove down its face, black end cap at the butt and sheared floor-bracket lug at the striking end (`lying?: true`). Bar family (`len: 34`, every motion-14 long-bar blow, reach-check tip 34, strike `pose: "auto"`).
- PROP `halligan` `{ look: "torque_wrench" }` — Juno's **long steel torque wrench with a black grip**: knurled matte-black handle, micrometer lock collar, chrome-steel shaft and teardrop ratchet head with a square drive lug (`lying?: true`). Bar family (`len: 34`, motion-14 long-bar blows).
- BODY `teach_pendant` `{ color?, cord?, lit?: true }` + PROP `teach_pendant` `{ color?, lit?: true, lying?: true }` — Ansel's grey handheld robot controller on a neck strap (glowing pale-cyan screen + red emergency-stop mushroom button; body item hides while held as a prop). Upright in hand (`hold_phone`).
- PROP `multimeter` `{ color? ("#f2c424"), battery_out?: true, lying?: true }` — Juno's small yellow pocket multimeter (Day 55: `battery_out: true` shows the 9 V block popped out).
- FACEWEAR `beard` `{ style: "thick", color? }` — Gus's thick bushy full beard + moustache hanging below the chin in scalloped tufts (never reads as a flat mask).
- PROP `torch` `{ look: "heavy", lying?: true }` — Gus's big black security flashlight along the forearm with a flared bezel and warm lens.
- W01 world: dead `zmp_*` + crowd mixes `morrow` (campus / corridor / gate hall / warehouse: pale-blue anti-static smocks, pink line smocks, winter coats + woolly hats, white hooded clean-room suits, cooks, bus driver), `morrow_clean` (clean room: white hooded suits), `morrow_canteen` (cooks + smocks), `glenmere` (bus park, hill road, city, bridge, supermarket, Riverside Row) (`note_morrow`).

## H2-E037 engine pass C (2026-11-19) — wearing an item again, one shot's own items, dropped-item colour, recorder top
Demo `episodes/H2-E037_electrician_zombie/h2/_demo/e037_C_demo.json` (C_wear15, C_recorder15). Any motion level unless marked.
- **Step `wear: "<item>" | { item, prop?: false }`** — a body item (or headwear) is ON again from t: after a `slip_off` of it (set-pieces.md
  "A worn item slips off"), or one that started the shot off. The prop the slip_off dropped is gone at that moment (picked up; `prop:
  false` keeps it lying). Cycles work: slip_off → wear → slip_off …. Give the hands the gesture with a pose step around it (`crouch` to
  pick it up, `carry_front` to buckle it). Rope coil after a climb: `slip_off { item: "rope_coil", prop: "rope_hank", end: "land" }` →
  later `wear: "rope_coil"`.
- **Actor `body_off: ["<item>", …]`** — worn items that start the shot OFF (put on later with `wear`). The item must be in the figure's
  body / headwear (its cast entry, its variant, or `body_add`).
- **Actor `body_add: [{ type, … }]` / `body_hide: ["<type>", …]`** — this shot only: wear an extra BODY item (`{ type: "chest_radio" }`)
  / leave a cast body item or headwear off (`"belt_radio"`), without a new variant (E037 R4: Pryce's chest radio for one shot). The approved
  cast is not edited. Types must exist in BODY (`body_add` of an unknown type fails the mount).
- **`slip_off { color?, propArgs? }`** — the dropped prop's colour / options (`rope_hank { color }`, …). At **motion 15** it takes the worn
  item's own `color` by default (Nell's grey rope lands grey, not the default tan). A free `prop` object already passes its fields to the
  drawing: `{ type: "prop", prop: "rope_hank", color: "#8a8f94", x, y }`.
- **`recorder { top?: true }`** — the top face (lid with the speaker grille, carry handle) and the right end: a box seen from above the
  desk, not a flat front; the display text is fitted. Default on at h2/cast.json **motion ≥ 15** (cast level only — a per-shot motion does
  not reach props); `top: false` = the flat front.

## H2-E019 Merrick items (engine pass A, 2026-11-18)
_CEO × Merrick Grand mall (W01). Code: rig.js block `H2-E019 engine pass A`. Additive: new names / looks / flags only (regress: every
standard set identical). Demo: `episodes/H2-E019_ceo_zombie/h2/_demo/A_stage_ep` (`h2/_demo/e019_A_demo.json`, preview tag `e019A`)._
- **Prop `golf_club`** (motion ≥ 14, or `iron: true`) — the long golf iron: drawn ON along the forearm on the bat-v2 frame (PROPS.bat's
  placement + floor clearance): black rubber grip 5 behind the fist (both hands), thin steel shaft, the small angled iron head at 44–47
  (toe to −x). `color` (shaft), `head`, `lying: true` (free prop on the floor). Fight matrix: `WEAPON golf_club` = bat family 46 → the
  two-hand bat blows (`bat_swing_level` / `_high` (a stair above) / `_mid` / `_low`, `bat_chop_high`, floor `bat_chop`, variety
  `bar_backhand` / `bar_jab`) — `fight-matrix.md` "H2-E019 weapons". Below motion 14 without `iron` = the old across-the-fist drawing.
- **Prop `halligan { look: "ribbon_scissors", open?: 0..1, color? (#d8b04a) }`** — the giant gold ceremonial ribbon scissors (Day 0): two
  gold ring handles round / behind the fist, the pivot just past it, the closed blades one long narrow gold blade to a point 34 past the
  fist; `open` spreads the two pieces about the pivot (blade one way, its ring the other — the ribbon cut). Halligan frame = bar family
  len 34, every motion-14 long-bar blow (`hal_hook` into the temple, `hal_overhead` crack, `hal_haft` = the handle jab at one too close).
- **Prop `halligan { look: "strainer", color? (#c08a34 brass), mesh? }`** — Hana's long-handled brass noodle strainer (a spider): brass rod,
  a hanging ring at the butt, a wide shallow round wire-mesh basket at 26–36. Bar family 34: jab the basket into a face = `bar_jab`
  (or auto blows); hook / trip an ankle = `strike { target, pose: "bar_low" (or "swing_low"), pt: "knee", down: "legs", weight: "heavy" }`.
- **Prop `baton { tele: true }`** — the black TELESCOPIC baton racked open: foam grip at the fist, three dark sections to a ball tip 24
  past it (the existing `baton` WEAPON entry: bar family 24). Without `tele` the conductor's baton, unchanged.
- **Prop `torch { look: "long", color? (#c4cbd1), on?: false }`** — Orrin's long silver torch along the forearm (knurled barrel, flared
  head, warm lens ≈ 17 past the fist). Beams stay stage `beam` objects.
- **Hair `stick_bun`** (women's set v2, one outline; added to the WOMEN lists of init / sheets / hair-catalog; Hana, H2-E019) — the top_bun
  outline: black hair pulled up smooth into a high round bun. Its identity is **Headwear `chopsticks { color? (#b03a2e red lacquer) }`**
  — two chopsticks crossed through the bun, thick ends out above it (side / front / back). Works over `top_bun` too.
- **Headwear `party_hat { color? (#d8b04a) }`** — the opening-day paper party hat: a plain cone on the crown, one solid colour (no
  stripes, no pom-pom, no text). Living crowds (generic_humans) and the W01 `zmg_*` dead wear it.
- **Body `necktie { color? (#d4a93a gold), loose?: true, shirt?: false | colour }`** — a long tie from the collar to about the belt, over
  the jacket (list it AFTER the jacket), a white shirt V at the collar; `loose` = the knot pulled down, the blade swinging a little (the
  CEO from Day 1); hidden from behind; side view = a narrow strip in front of the chest that trails at motion 3.
- **Body `bottle_strap { color? (#cfe3e6), strap?, n? (3) }`** — empty plastic bottles hanging neck-up from a strap across the chest,
  bunched at the hip (the canal-bridge leader, Day 33).
- **Prop `placard { text?, color? (#c9a46e cardboard), ink?, w? (26), h? (15), rolled?: true }`** — a cardboard sign in thick black marker
  (`"YOU NEVER\nREAD MY\nLETTERS"`, the window sign `"OPEN\n9 TO 9"`): held upright by its lower edge in front of the body, the text big,
  centred, never mirrored; `rolled` = a rolled tube in the fist. Free prop (propped in a window): origin = the middle of its lower edge.
  Readable at a full shot; use an insert / close for the read.
- **Prop `solar_panel { open?: false, lying?: true, cable?: false }`** — the folding solar charger (laptop size): two dark-blue cell panels
  with a centre hinge in a black frame, a thin black cable; held upright like the placard, `lying` = flat on a sill / roof.
- **Prop `noodle_bowl { text? ("KWAN'S NOODLES"), print? (#c8322b), full?: true, lying?: true }`** — Kwan's white bowl with the red print
  (legible only in a close / insert, scale 4–6); `full` = noodles in broth.
- Existing items this story uses: `wristwatch { color: "#d4a93a", screen: "#f3ead2" }` (the gold watch), `chest_radio`, `bandage_leg`
  (Bryn's shin), `apron`, `jersey` (the boy's football shirt), `padded_jacket`, `overalls` (waders / brown overalls), `glasses_cord`,
  `key_ring`, `binoculars`, `tablet` (+ `tablet_ui`), `hand_bell`, `padlock`, `chalk`, `oil_bottle`, `box_tins`, `pot`, `phone`, `ladder`,
  `walking_stick`, `rifle`, `shoulder_bag`.
- **W01 dead `zmg_*`** (world note `note_merrick`): mix **`merrick`** = opening-day shoppers in a paper party hat + one coat colour
  (`zmg_party_red`, `zmg_party_gold` (dress), `zmg_party_blue`, `zmg_party_silver`), guests (`zmg_suit` + a dark necktie, `zmg_suit_hat`,
  `zmg_dress_red`, `zmg_dress_black`), shop staff in polos + lanyard (`zmg_staff`, `zmg_staff_b`), a food-hall cook in a black apron
  (`zmg_cook`), plain dead; mix **`merrick_dock`** = the two Day 0 delivery drivers in brown overalls (`zmg_driver`, `zmg_driver_cap`).

## H2-E019 pass B props (2026-11-18)
- **`envelope_stack`** `{ n? (12 edges), open?: true (torn flaps on the top one), band?: true (a red rubber band) }` — the stack of forty
  opened letters (Day 17 "every envelope open"), held in one hand (`prop: { type: "envelope_stack" }`) or a free `prop` on a desk. The
  words on them only in a close insert (`paper`). Set pieces of the same pass (balloons, crush rail, sprinklers, machine_run, alarm panel,
  bell, lit window, tents, crowd_sea, contagion, pour_in) → set-pieces.md "Set pieces (H2-E019 CEO)".

## H2-E038 items (engine pass A, 2026-11-20)
- Code: rig.js block "H2-E038 engine pass A" (+ stage.js block of the same name). Additive (regress: every set identical). Demo
  `episodes/H2-E038_farmer_zombie/h2/_demo/e038_A_demo.json` (shots A_wand_poses, A_pitchfork, A_catch_pole, A_shotguns, A_cast_items,
  A_cattle_close …). The fights (flame jet, burning dead, burn strikes, pole hold): `fights-combat.md` "Flame weeder fights".
- BODY **`weeder_tank`** `{ color? (#8d9298 steel grey), straps?: false, hose?: false, empty?: true (story only: nothing changes) }` — the
  steel cylinder on the back (round top, ≈ 0.55 of the torso) on two shoulder straps, a black hose from its foot round the hip to the
  grip of a held `weeder_wand` (no wand in hand: a slack loop at the hip). Side: on the back; front: the two straps; back: over the back.
- PROP **`weeder_wand`** `{ pilot?: false, lying?: true }` — the long black burner wand (≈ 1.1 m, 63 units): trigger grip + valve at the
  back (the trigger hand), a support grip, a steel cone at the tip with a tiny flickering blue pilot flame. A GUN-family prop (it reads
  `aim`; carried at the ready in walks). Poses (side view, support hand on the wand): `wand_ready` (low, tip down at the hip) · `wand_aim`
  (level at the hip, feet planted wide, leaning in) · `wand_aim_low` (tip down at the ground / a body on the floor) · `wand_aim_up` (up a
  ladder / over a rail) · `wand_sweep` (the sweep stance; the swing = the jet's `sweep`) · `wand_club_wind` → `wand_club` (swung like a bar:
  a body blow) · `wand_carry` (over the near shoulder, tip back and up, the free arm swinging; give it with a walk).
- PROP **`catch_pole`** `{ color? }` (Cass) — a 1.5 m steel pole (86 units past the rear fist), a black rear grip, the cable loop at the far
  end; GUN-family frame. Poses `catch_ready` (pole forward-low) · `catch_hold` (braced back, pole level at a standing dead one's neck
  ≈ 100 units ahead). The hold itself = step `pole_hold` (fights-combat.md).
- PROP **`pitchfork`** (the farm fork: long wooden handle, THREE steel tines). New: at h2/cast.json **motion ≥ 16** or with `fight: true`
  the fork in a pose that sets `aim` (every `staff_*` blow and wind, `fork_lift` / `fork_toss`) is drawn on along the aim with the TINES
  LEADING (tine tips 66 past the fist = the matrix's striking point, the handle 34 behind the fist where the other hand holds it). Before
  this the fork stayed upright in the staff poses (only `staff_ground_*` flipped it). Blows the script uses: the thrust into a head =
  `strike { pose: "auto", weight: "kill" }` (staff family: `staff_thrust` / `staff_chop` / `staff_up` by the head), "drive the tines
  down" at one on the floor = `staff_ground_wind` → `staff_ground_thrust` (`ground: true, pt: "head"`, fight-gen `stab_down`), the
  shove-off = `strike { pose: "shove", hit: { getup } }` (motion 9 varies it). Carried (no aim): upright as before. `hay: true` = a forkful
  of hay on the tines; PROP **`fork_hay`** = the pitchfork with hay. Poses **`fork_lift`** (low in the hay, both hands) → **`fork_toss`**
  (swung up and over a rail) — feeding scenes.
- PROP **`shotgun { look: "double", open?: true }`** — the grain man's double-barrelled shotgun: two barrels with a rib, wooden stock
  and fore-end, the break-open hinge (`open` = broken open), no pump (a `pump` step does nothing visible). Fires like the shotgun
  (`gunfire`, kind shotgun). The plain BLACK pump shotgun = `{ type: "shotgun", color: "#1c1d1f" }` (`color` = stock + pump; receiver and
  barrel are black already) with `pump` / `reload { kind: "shells" }` as before. PROP **`shell_box`** `{ color? (#c8302a), open?: true
  (shell heads showing) }` — a small red box of shells, no text.
- Small props: **`cow_bell`** `{ color? (brass), strap? }` (Clover's big brass bell on its leather strap, held by the strap, bell hanging;
  ring it with stage `bell_ring { follow, from: "hand" }`) · **`dance_ticket`** `{ n? (2), color? (#f2a6c4 pink), text?: false, top?: true (words only on the front ticket of a fanned pair), read?: true (the front ticket's words stay readable when the holder faces left — opt-in 2026-11-20), big?: true (with `read`: the pair fanned wider, BIG words on every ticket fitted to the card — legible in a medium shot, E038 8:00), lying?:
  true }` (two small pink tickets SHOW DANCE · CLOSING NIGHT · ADMIT ONE — legible only in a close insert: a free prop at scale 8–12) ·
  **`padlock { tag: "#c8302a", open?: true }`** (a key in the lock with the red PEN 17 key tag hanging; `open` = the shackle sprung up;
  the words only in an insert) · **`blanket { fill: "#8fc4ea" }`** (the folded sky-blue fleece; `fill`, because `color` was always
  ignored and older shots pass it) · **`feed_tub`** `{ color? (#1f2022), full?: true | colour }` (a big black rubber feed tub, free prop
  or carried) · **`vet_case`** `{ color? }` (the vet's heavy grey case, by its handle) · **`kit_roll`** `{ color?, ties?, lying?: true }`
  (one rolled canvas kit roll). Existing: `key_ring` (Doyle), `bucket`, `bottle_water` (the water bottle), `hay_bale`,
  `sack`, `crook`, `jerrycan`, `phone`.
- HEADWEAR **`straw_hat`** `{ color? (#d9b96a) }` (Amos: a round crown, a wide flat brim, a few broken straws poking out of the brim; one
  solid colour); in the hand = PROP **`straw_hat`** (= `hat { kind: "straw_hat" }`: `hooked`, `lying`, `tilt` as the hat prop). Checked:
  `cap` (the hero's faded olive cap: `{ type: "cap", color: "#5f6b3a" }`), `flat_cap` (the father, brown).
- FACEWEAR: **`beard { style: "long" }`** (or `long: true`; `color`) — the drover's long grey beard from the sideburns to a point on the
  chest. Existing: `sideburns` (Amos, `color: "#f2efe6"`), `walrus` (Doyle, white). Never on the protagonist.
- BODY **`work_shirt`** `{ color? (#9a4a2a rust), rolled?: false }` — a plain work shirt, sleeves rolled to the elbow (a turned-up cuff
  band), an open collar V (the hero). BODY **`scrubs`** `{ color? (#2f6b4a bottle green) }` — the vet's scrubs top, short sleeves, a
  V-neck (Cass). Long white steward's coat = `jacket { length: "coat", color: "#f2efe6" }`; denim work jacket = `jacket { color:
  "#3f6a9a" }`; mud-brown oilskin = `jacket { length: "coat", color: "#6b5236" }`.
- BODY **`dusty`** `{ color? (#cbbf9f), head? (#d3cdbd) }` — grain dust from cap to boots on a LIVING figure (the grain man): a grey-beige
  film over the body lines and every item listed before it, a few specks, the head tinted grey-beige (a dead head keeps its colour).
  List it LAST; one shot only = actor `body_add: [{ type: "dusty" }]`.
- Hurt knee from Day 41: `bandage_leg { leg: 0, color }` + `go { gait: "limp" }` (the human limp, H2-E022: leg 0 = the hurt one, short
  and stiff, a dip on every step — `aircraft.md` "Gait limp"). The limp always favours leg 0 — check in the preview that it is the bandaged one on screen; the knee wrap goes on the same leg.
- **W01 Marlow County Show** (world note `note_show`): mix **`show`** = the dead of the show (`zsh_*`: showgoers in summer polos with shorts or
  wellies, summer dresses + wellies, stall holders in a blue / maroon apron, a burger-van cook (white paper_cap + black apron), stewards in the long
  white coat (`zsh_steward`, `zsh_steward_b`), `zsh_straw` / `zsh_straw_dress` in `straw_hat`, navy / red caps; plain dead); **`show_living`** = the LIVING
  crowd (`zshl_*`, kind human: families, gran, grandads, teens; `zshl_kid_*` height 0.6 = far only); **`county`** = Act 2 farm folk + Marlow townspeople (`zco_*`).

## H2-E037 engine pass C3 (2026-11-19) — the chrome torque wrench + its belt hook
Demo C_wrench15 (`episodes/H2-E037_electrician_zombie/h2/_demo/e037_C_demo.json`). Any motion level (the fight matrix entry: motion 15,
guide/fight-matrix.md "Motion 15: the wrench").
- **Prop `wrench { look: "torque", color?, grip? }`** — a heavy CHROME torque wrench ≈ half a metre (≈ 32 units, longer than the plain
  adjustable `wrench`, which is unchanged without `look`): black rubber grip at the butt in the fist, chrome collar and round shaft with a
  highlight, a round ratchet head with the square drive and the small direction lever at the far end. Same forearm frame as `wrench`
  (held in hand 1 / `prop2`, or a free `prop` object). `color` = the chrome (#cfd6dc), `grip` = the rubber (#2a2d31).
- **Body `belt_wrench { side?: "near" (default) | "far", color?, grip? }`** (`hip: "right" | "left"` also read) — the torque wrench hung
  by its grip on the belt, head DOWN along the thigh (the far hip = behind the body in side view); hidden while either hand holds a
  `wrench`. Draw = the belt_cleaver idiom: `{ t, arm1: { pose: "belt_reach", blend: 0.25 } }` → `{ t + 0.3, prop: { type: "wrench", look:
  "torque" } }` → `{ t + 0.35, arm1: null, armBlend: 0.3 }`; hanging it back = the reverse with `prop: null`. One shot only: actor
  `body_add: [{ type: "belt_wrench" }]` (pass C); for good: a cast variant.

## H2-SP01 machine items (engine pass A, 2026-11-19) — Nine, the machine hero

Demo: `episodes/H2-SP01_machine_zombie/h2/_demo/sp01_A_gen.mjs` → `sp01_A_demo.json` (6 Skin states side / front, the blade out /
hot / cooling / at rest, eye off). Hand 0 = his LEFT arm (the dead laser; crushed Day 25), hand 1 = his RIGHT arm (the blade).

- **Body `machine_shell { parts: [...], dark?: [...], crack?: true, cell?: false, flicker?: true, slot?: false }`** — the white ceramic
  shell where the skin is torn (draw Nine to the latest `@ STATUS · Skin`): each part = a white plated segment over the stick line
  (ink outline, pale-blue seam, a cyan joint ring where two plated parts meet, a torn-skin zigzag where skin goes on). Parts:
  `forearm_l` `upper_l` `arm_l` `forearm_r` `upper_r` `arm_r` `shoulder_l` `shoulder_r` `neck` `knee_r` `shin_r` `chest` (the chest
  plate with the glowing cell: only without the jacket, Day 45+). `dark: ["arm_l"]` = dead grey metal with dents (Day 25+, with
  `limp_arm`); `crack` = the chest plate cracked over the cell (Day 51+); `flicker` = the cell glow stutters (low power). While a
  `laser_blade` is out, a glowing slot shows along the right forearm. Put it AFTER `jacket` in the body list (the plates sit over the
  sleeves = the sleeve torn there). With a `laser_blade` in a sword pose the left hand comes up in a guard by the chin (one-handed blade).
- **Body `machine_face { eye?: "blue" | "off", flicker?: true, scarf?: true | { color?, slip?: t } }`** — the bare white shell of his
  right face half (Day 43+): plate, torn seam, panel lines, a glowing pale-blue eye in place of that dot eye; the eye goes dark on
  `expr` `eyes_closed` / `sleeping` (shutdown, low-power sleep) or `eye: "off"`. `scarf` = Sara's grey scarf over the shell half,
  knotted at the back of the head (Day 45+); `slip: t` = it slips down and off from shot time t (Day 60, the searchlight).
- **Body `limp_arm { hand?: 0 }`** — the crushed left arm hangs dead whatever the pose (Day 25+). List it after `machine_shell`.
- **Prop `laser_blade { out?: 0..1 | [[t, v], …], heat?: 0..1 | [[t, v], …], steam?: true, len?: 1 }`** — the blade of light: no hilt,
  white core in a pale-blue glow, sliding out of the forearm slot (`out` keys in shot time: `[[0.2, 0], [0.45, 1]]` = it slides out).
  Fight matrix family `sword` (`WEAPON.laser_blade`, reach 50): every sword pose and `strike pose: "auto"` work, one-handed. `heat`
  keys turn it amber → orange-red (the 90-second overheat); `out` → 0 with heat left = it slides back in, a hot ember + steam at the
  slot (15 s cool). At rest (no sword pose) it runs on along the forearm. Combat level `SPECIAL`: guide/fight-levels.md.
  At motion 19 its kills CUT the dead apart (waist / diag / neck / chest hole / arm, a white-hot edge that cools fast, no dust puff):
  guide/fights-combat.md "Laser cut (motion 19)".

### H2-SP01 engine pass E (rig keys + props, 2026-11-19)
Time keys on Nine's items (an item without them draws as before): `machine_face { eye: [[t, "blue" | "off"]…], power: 0..1 | keys }`,
`machine_shell { power, darkAt: [[t, [parts]]…] }`, `arm_scar { bold, stitches: [[t, n]…] }`; props `usb_drive`, `sample_bag`, `suture`,
`photo_print`. Rounds on his shell spark automatically (`machine_hit`). Recipes: guide/set-pieces.md "H2-SP01 set pieces (engine pass E)".

### H2-SP01 engine pass v13 (the warm shell, 2026-11-20)
Day 32 "You push your power up a notch and let the shell run warm, and you sit close": BODY `machine_shell { warm: true | 0..1 | [[t, v], …],
warmColor? }` or the separate item BODY **`shell_warm { level?: 0..1 | keys (1), color? ("#ffb070") }`** for one shot on a cast variant
(`body_add: [{ "type": "shell_warm", "level": [[0.5, 0], [2.5, 1]] }]`) — a soft amber glow round his chest and shoulders, breathing slowly,
and the white shell plates a shade warmer. Subtle (a night plate shows it; a bright day plate hardly). Without it nothing changes. Demo
`_demo/sp01_v13_gen.mjs` `V_warm` / `V_warm_add`. The POV forearms (`pov_arms`) and the reflected laser (arm_laser `bounce`): set-pieces.md /
robots.md "H2-SP01 v13".

## Loadout, slings, swaps (motion 21, 2026-11-20)
Owner 2026-11-20: "characters wear / hold / carry many weapons". Rig + stage blocks "motion 21 pass: loadout". GATED: the steps below
work with `h2/cast.json motion ≥ 21` or a shot's own `stage.motion: 21` (decided at mount); below that they are ignored and validate
warns. The body item and the holds draw at any level (new names: nothing old changes). Demo + recipes:
`episodes/H2-E033_commando_zombie_part2/h2/_demo/m21_loadout_gen.mjs` → `m21_loadout_demo.json` (regress set `m21_check`).

**Body `loadout { slots: [ { slot, item, color?, suppressor?, kind?, muzzle?: "up", empty?: true, scale?, side?, strap? } ] }`** — several
weapons on one figure, each in its slot, each the item's own solid art (no text, no detail added), on its sling strap. One weapon per slot.
**Actor `loadout` (H2-E045 pass E, 2026-12-06, motion ≥ 55):** a shot may add / change slots without a new variant — actor
`loadout: { slots: [{ slot: "belt", item: "ice_axe" }] }` (or the shorthand `loadout: { belt: "ice_axe" }`) is MERGED slot by slot into the
cast's loadout (the actor's entry wins; `{ slot, empty: true }` clears one); a `body_add` loadout merges the same way. The slot draws from
t = 0 and a later `draw` / `stow` uses it. Below motion 55 the key is ignored as before (old episodes unchanged). The older stopgap — hand
`prop` + `{ t: 0, stow: { slot, dur: 0.01 } }` — still works with it and draws ONE item (the stow into the same item's slot is silent).
**H2-E045 pass F — packs on the lying, leather holster (2026-12-06, motion ≥ 55; rig `99zw_e045f_items.js` + stage mount hook `e045f_m55`,
which marks every actor / crowd figure of an m55 shot `F.m55`):** a loadout `pistol` slot with no `color` of its own draws its pouch in tan
leather (#7a5434) with a dark belt loop — the black holster on a black cassock read as a pocket (look rule; look3 48:25); give the slot a
`color` to choose another. The body `backpack` is soft-cornered (a bag, not a sharp code box) and follows the body down: a figure tilting past
~40° with its back toward the ground slides the pack under itself (gone when flat on its back); lying face down it rides flush on the back
(look3 39:55 / 42:44 / 45:51: grey / purple boxes floating beside the dead).

| slot | takes | side view | front view | back view |
|---|---|---|---|---|
| `back` | long gun | behind the back, muzzle down (`muzzle: "up"` = up past the shoulder) | behind: only the stock over one shoulder + the muzzle below the other hip show, the strap across the chest | over the back, diagonal |
| `back2` | long gun | crossed with `back` (an X) | the other diagonal | the X over the back |
| `chest` | long gun | on its front sling across the chest, muzzle down, hands free | diagonal over the chest | behind (ends show) |
| `shoulder` | long gun | hanging behind the near shoulder by the sling, muzzle up | muzzle up past the shoulder | over the shoulder blade |
| `hip` / `thigh` | pistol | holster on the hip (as body `holster`) / strapped on the thigh | the figure's right hip / thigh | the other side |
| `chest_knife` | knife | sheath high on the chest, handle up | on the chest | hidden |
| `back_sword` | sword | scabbard behind, hilt up behind the head | hilt over one shoulder | scabbard over the back |
| `belt` / `belt2` | hatchet, machete, cleaver, crowbar, hammer … (also a knife / pistol) | hung at the back / front of the hip (axe heads up, blades down) | the right / left hip | the other side |
| `bandolier` / `pouches` | gear, no weapon (`color`, `pouch`) | a band across the chest with 3 pouches / 2–3 pouches on the belt | same | same |

**Loadout slots for the E041 tools (H2-E041 fix pass, 2026-12-02):** the cabin `crash_axe` hangs from `belt` / `belt2` like the hatchet
(head up on the belt) and also takes `hip` (drawn like a belt tool); the two-hand poles `pike_pole` / `knife_pole` are LONG — `back` /
`back2` / `shoulder` (drawn turned onto the slot's line, head up by default, the butt by the calves, the point high over the shoulder;
`muzzle: "down"` turns them); the `fire_axe` also rides in `back` / `back2` (head up at cast motion ≥ 52; it still takes `belt`). A stow /
swap with no slot named first tries the old rule (the same slot as before for every older loadout), then these slots, then the item's
**home** — a slot the loadout gains for it: crash axe → `belt` (else `belt2`), poles → `back` (else `back2`), fire axe → `back` (only at
motion ≥ 52). So "stow before the rope climb / a carry" works with no loadout entry; before, validate warned `no free slot` / `slot back
takes a long, not …` and the tool stayed in the hand. A later `draw` / `draw: "crash_axe"` takes it back from that slot.

**Fire axe hung low on the back — slot key `low: true` (H2-E043 pass E, 2026-12-04, opt-in, no motion level):** `{ "slot": "back",
"item": "fire_axe", "low": true }` (also `back2`, and any head-up short long-slot tool that is not a pole). The default head-up hang puts
the axe head beside the ear — in front / back view it reads as horns or an axe in the skull (E043 hero, Iris). With `low` the head sits at
the shoulder blade (front / back view: ⅕ down the torso, 5 off the spine on the head's side; side view: just under the shoulder, behind
the back) and the handle runs diagonally down across the back past the OPPOSITE hip to the thigh (front / back 38° off vertical, side 20°;
the strap follows). Front view still cuts the torso out (only the head by one shoulder and the butt by the other thigh show). The grip a
`draw` reaches for moves with it. Without the key every figure draws exactly as before. Demo: `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_E/e_axe_low.json`.
**Pass E2 (2026-12-04, same key):** the head lies FLAT on the back, so the `low` axe head is drawn foreshortened across the haft (local-y
scale `ys`): side view 0.3 (edge-on: a short red nub behind the shoulder blade — the full blade stuck out sideways at shoulder height),
front view 0.3 with the head on the spine ≈ 0.3 down the torso (hidden behind the body; only the handle shows, diagonal past the opposite
hip), back view 0.6 with the head 3 off the spine ≈ 0.28 down (the whole axe diagonal over the back, the blade inside the silhouette).
Demo: `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_E2/e2_demo.json` (shot `E2_axe`).
**Pass E3 (2026-12-04, same key; supersedes E2 for side / back):** the red head still read as a wing / collar beside the shoulder. Side
view: the head sits on the spine ≈ 0.34 down the torso INSIDE the torso cut-out (layer `bc`, the front view's clip: hidden behind the
body), the haft 8° off the spine (back2 16°) so only the handle end trails below the hip at the BACK. Front view unchanged (hidden, the
handle past the opposite hip). Back view: 20° off vertical, the blade turned down (`ys` −0.3), the head shape centred on the spine ≈ 0.36
down — inside the body outline, never above the shoulder line. The strap now ends on the haft (prop x 4 → shoulder → x 28), not in the air
past the handle. Demo: `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_E3/e3_demo.json` (shot `E3_axe`: side ±1, front, back, back2, iris@axe).

Any other slot id draws as `back`. A slotted weapon HIDES only while THAT weapon is in a hand: the hand's prop carries `m21: "<slot>"`
(the steps set it; a hand prop with no `m21` hides the first slot with the same type — so a plain `prop: "pistol"` empties the hip);
`m21: "free"` = a second gun of the same type (picked up / caught) that hides nothing. A pistol in hand never hides the rifle on the back.
At motion 21 the old `rifle_slung` follows the same rule (hidden only while its own gun is held). New props `hatchet` (head at the +y
end) and `machete` (fight matrix: bar family, len 18 / 30). Keep a loadout to 3–5 silhouettes (2 long guns + pistol + knife + one tool
reads; more is clutter).
**Hatchet edge (H2-E037 fix F, 2026-11-30):** the `hatchet` head now has its cutting edge on −x (the side that LEADS a forward / downward
chop, as `fire_axe` e32fwd) and a short flat poll on +x; before, the edge faced the holder (owner: "the hatchet's blade looks reversed").
Module `rig/99z_e037f_hatchet_edge.js`; no motion level (regress sets with hatchet demos rebased: e037_C, m21_check, m33_pre, m44_check).

**Gun holds** — how a held LONG gun is carried when not aiming: `prop: { type, hold: "<hold>" }` keeps it through walks, runs and plain
poses, arms steady (the gun never swings); poses of the same names stand in it: `low_ready` (muzzle low, both hands) · `patrol` (muzzle
down across the body, both hands) · `shoulder_carry` (on the shoulder, muzzle up and back; the free arm swings) · `one_hand_carry` (at the
side by the grip, muzzle down) · `overhead` (both hands over the head: wading, crossing) · the old `ready` / `port` / `low`.
Step **`gun_hold: "<hold>"`** changes it on a held gun with a 0.35 s arm move (`"ready"` = the default).

Step keys: Step `stow` · Step `draw` · Step `swap` · Step `sling_front` · Step `pick_up` · Step `drop` · Step `toss` · Step `gun_hold`.
**Steps** (the hands really travel to the weapon: IK paths through the slot's grip; a long gun's angle blends from the hand to the slot,
so nothing pops; side view is the reference — front / back views work, read the frames):
- **`stow { slot?, hand?, dur? }`** (long 0.7 s, short 0.45) — the held weapon into its slot (default: the slot it came from, else the
  first free one that takes it): the hand carries it there (a long gun swings round onto the back), lets go, returns to the pose.
- **`draw { slot | item, hand?, to?, hold?, dur? }`** (long 0.75, short 0.45; `draw: "hip"` / `draw: "pistol"` shorthand) — the hand to
  the slot, the weapon into it, out to `to` (a pose step: `pistol_aim`, `knife_ready`, `aim` …) or the hold. A long gun's support hand
  meets the handguard at the end.
- **`swap { from?, to: slot | item, hand?, pose?, dur? (0.85) }`** — stow + draw in one beat: "rifle onto the back, the shotgun off the
  back" (`to: "back2"` or `to: "shotgun"`). With an empty hand it is a draw.
- **`sling_front { slot? ("chest"), dur? (0.5) }`** — the held rifle drops onto its front sling, hands free (then `draw: "hip"`). The
  chest slot is added when the loadout has none.
- **`pick_up { prop: "<object id>", to?: "hand" | "<slot>", hand?, dur? (0.9) }`** — kneel (pose `m21_pick`), the hand to the weapon on
  the floor, up with it (into the hand as `m21: "free"`, or straight on into a slot). The object: a `drop`ped gun (below) or a free
  `prop` object (its `scale` = the actor's figure scale, `flip` matching the picker's facing — validate says when not). Stand the actor
  so the gun lies ≈ 22–28 units ahead of the feet (validate warns beyond reach). The object hides from the grab (the step sets `until`).
- **`drop { hand?, to?: [x, y], ahead? (16 units), id?, rot?, dur? (0.42) }`** — the held weapon falls (gravity, a bounce) and lies on
  the floor as object `m21_gun` (`id` to pick it up). A falling ally's gun: `drop` at the t of its `down`.
- **`toss { to: "<actor>", catch?: "hand" | "<slot>", hand?, catchHand?, catchAng?, dur? (0.55 flight), arc? (60 px), id? }`** — an
  underhand toss: wind back (0.22 s), release, the gun arcs over turning (a quick half-turn mid-air when the two face each other), the
  catcher's hands come up and take it (into the hand, or then on into a slot). Then `gunfire` from the catcher as usual.
- Strikes, `gunfire`, `reload`, `pump`, `dry_fire` and `strike pose: "auto"` (fight matrix) use whatever the steps put in the hand.
  fight-level KIT / COUNT read the drawn weapons (combat-tiers.mjs `withLoadout`; give `item` on a `pick_up` for the gate).
- validate warns: a draw from an empty slot, a stow into a taken slot, two long guns in one slot, a slot that does not take that item,
  an unknown pick-up object / toss target, a hand already full, the steps below motion 21.
- Sounds (shot `sfx`): `gear-rustle-sling` (a swap), `carbine-catch` (a catch), `gun-lift-metal` (a pick-up) exist; new names to
  generate with a `desc`: `gun-sling-rattle` (onto the front sling), `rifle-swing-shoulder` (onto the back), `gun-drop-floor`,
  `holster-draw`, `knife-draw`.
- Known limits: the hand paths are built for side view; a step during a `go` works but the hand targets ride on the shoulder (fine for
  a walk, not for a sprint); the held gun is drawn over the body while it travels to a back slot (it goes behind on arrival).
- Motion 22 adds hand to hand `give` (a weapon / prop out of one figure's hands — or off its slot — into another's), `grab_item` (a robot /
  zombie rips a slotted or held weapon away and flings it: it lies as an `m21_gun` that `pick_up` takes later) and a grenade drawn from
  `pouches` (`draw: { slot: "pouches", item: "grenade" }`): guide/close-quarters.md "Guns on the move, hand-overs (motion 22)".

## H2-E038 v08 items (2026-11-20)

- **PROP `hedge_slasher`** `{ color? ("#9a6b3c" handle), blade? ("#9aa3aa"), lying? }` — Cass's long-handled hedge slasher (from Day 3): a
  plain wooden handle ≈ 1.2 m with a knob end (room for both hands: the rear hand 7 behind the fist), a steel ferrule and a broad curved steel
  blade whose cutting edge runs down the LEADING side and hooks over at the tip; drawn on the bat-v2 forearm frame (two hands, the blade
  meets the head at ≈ 46). Held in hand 1 in the bat poses (`bat_stance` ready, `bat_swing_wind` / `bat_chop_wind` winds); carried at her
  side in a walk it hangs blade-down by the leg. `lying: true` = a free stage prop on the ground (`{ type: "prop", prop: "hedge_slasher",
  lying: true, ground: true, x, y }`). The rack of slashers at the hedging stall is painted (machinery_row_day) — "takes a slasher" = a
  `plate_patch` / cut at the take, then the held prop. Blows: fight-matrix.md "The hedge slasher".
- The **catch pole** leaning on the combine's ladder = a free `prop` `catch_pole` (pass A) at the ladder foot (`rot` ≈ −74, `z` just over
  the machine's `y`) — vehicles.md "Combine harvester".

## H2-E016 Meridian items (engine pass A, 2026-11-20)

_Lawyer × Zombie (Meridian Civic Hall → Line Four → Northgate). Demo `episodes/H2-E016_lawyer_zombie/h2/_demo/e016_A_demo.json` (gen
`e016_A_gen.mjs`, on E037's `carpark_day`); report `h2/engine_report_A.md`. Blows: fight-matrix.md "H2-E016: coupling pin, flanged mace,
track bar, gavel"; misses: fights-combat.md "Missed blows that ring (H2-E016)"._

**The two-hand hold (side view).** A `coupling_pin`, a `track_bar`, a `mace { look: "flanged" }` and a `scaffold_tube { two: true }` in
hand 1 are held in BOTH fists in every pose, cycle and blend: hand 0 lands on the prop (pin 6, mace 7, bar / tube 12–14 units behind the
fist), so the fight matrix's one-hand bar blows become two-hand swings. A long one whose end would go into the floor (a bar hanging from a
standing figure) is turned up about the fist until its end rests on the floor ahead — carried low, the end drags. `two: false` = one hand.
Front / back views and a hand 0 holding its own prop (`prop2`) keep the old hold.

- **BODY `headphones`** `{ color? (#f2f2f2) }` — white over-ear headphones hanging round the NECK (the young juror): the band behind the
  neck, two big cups on the collarbones (side: the near cup in front, the far cup's rim behind; front: both cups; back: the band + the cup
  edges).
- Checked, unchanged: **`necktie { loose: true }`** = the loosened burgundy tie on the light-grey `jacket` (side / front; hidden from the
  back); **`glasses_cord`** (Harriet) and **`lanyard_keys { keyColor: "#d9b24a" }`** (Otis's brass key on a dark cord) read at medium size;
  scorched hands from Day 30 = **`bandage_hand { hand: 0 | 1, wrap: true }`** on both hands + **`bandage_arm { hand: 1, wrap: true }`** on
  the right forearm (white wrap lines read on the light-grey sleeve, side and front).
- **PROP `coupling_pin`** `{ bagged?: false, tag?: true, lying?, color? (#8e959c), two?: true }` — Exhibit Four: a steel coupling pin ≈ 0.5 m
  (a thick rod, a round head 17 past the fist, the thin end with a cross-hole 6 behind it where hand 0 grips), steel grey; `tag` = a plain
  white exhibit tag on a string through the cross-hole (no text); `bagged: true` = inside a clear evidence bag with a blank white label.
  `bagged` may change in a shot (a `prop` step `{ type: "coupling_pin", bagged: false }` = the bag ripped off): the drawing shows the live
  one. On the exhibit table = a free prop `{ type: "prop", prop: "coupling_pin", bagged: true, lying: true, x, y, scale }` (give it `until` =
  the grab). **Pick (this pass):** he rips the bag off as he swings (`bagged: false`, the tag stays on) — a bagged club reads as a parcel.
- **POSE `grab_blind`** — facing the threat, hand 1 reaching back behind him blind, flat on a table top ≈ 0.78 m (−25, −45), hand 0 up in
  front, the head tipped back. Then the `prop` step ≈ 0.3 s later and `bar_ready`.
- **PROP `mace` `{ look: "flanged" }`** — the city mace of THIS script: a metre-long gilded silver mace, a gold staff with silver collars,
  a knop 9 behind the fist, a FLANGED head (a ball ringed with radial blades + a finial) 40–52 past the fist; two-hand hold. `snapped: true`
  (or `snap: t` = from t on) = the head broken off, a jagged stump at 38; the head itself = **PROP `mace_head`** `{ lying? }` (origin = its
  middle) as a free prop that falls: `{ type: "prop", prop: "mace_head", x, y, scale, at: t, go: { at: t, dur: 0.55, to, arc, spin, ease:
  "in" } }`. `lying: true` = on a table / the floor. Without `look` (and no snapped / snap) `mace` is the old v04 crowned mace, unchanged.
- **POSE `lever_set` → `lever_heave`** — a long prop in hand 1 (the mace) used as a LEVER, its far end under a wheel ≈ 72 ahead on the
  floor, both fists on the butt end, body low; heave = hips dropped, leaning back, pulling up (add `tremble`).
- **Stage `glass_case { contents: "mace" }`** — the case holds the flanged mace lying diagonally on two small brass rests (no sword);
  `smash: t` as before (an `bar_chop` with the baton at the pane at t − 0.05), `taken: t` = the mace leaves the case (give the actor
  `prop: { type: "mace", look: "flanged" }` at the same t). Point `grip` = the middle of the staff.
- **PROP `track_bar`** `{ color? (#4a4f55), lying?, two?: true }` — a long plain dark-steel bar ≈ 1.4 m: a plain round end 16 behind the
  fist, a chisel end 62 past it; two-hand hold (hand 0 12 behind). POSES (the bar's angle = the forearm, `grip2` puts hand 0 on it):
  `bar_bang_rail_wind` → `bar_bang_rail` (the chisel end brought down hard on a rail ≈ 70 ahead, rail head −10) + **CYCLE
  `bar_bang_rail`** `{ rate? (1.1) }` (repeated bangs to call the yard; contact at phase 0.5); `bar_knock_wind` → `bar_knock` (a low
  swing along the floor knocking a wheel chock ≈ 90 ahead); `tbar_ground_wind` → `tbar_ground` (the end rammed down onto a head on the floor).
- **The gavel** — the existing PROP `gavel` (handle across the fist, head ≈ 11 past it). POSE `gavel_ready` (behind the bench, the head on
  the block ≈ (20, −45)), `gavel_raise`; **CYCLE `gavel_bang`** `{ rate? (1.6) }` — brought down hard, again and again (contact at t0 +
  (k + 0.5) / rate). **PROP `gavel_block`** `{ color? (#6e4426), bang?: { at, rate? (1.6), until?, contact? (0.5), ring?: true } }` — the
  round wooden sound block (origin = the middle of its foot; place it under the gavel head: ≈ figure x + 18 units, y − 45 units); with
  `bang` (the same `at` / `rate` as the cycle) a small crack burst + a ring line flies up off it at every blow (the visual "sound").
- **The baton** — the court officer's black baton = existing `baton { tele: true }` (black grip, three steel-black sections, ball tip 24
  past the fist; plain `baton` is the white conductor's baton). Blows: fight-matrix (bar family 24).
- **Tess** — her stonemason's hammer = existing `hammer` (short wooden handle across the fist, steel head; bar family 18 — reads as a
  stone hammer at medium size). **PROP `gas_torch`** `{ flame?: false, glow?: true, color? (#2f6fd0) }` — the small blue gas canister torch
  (≈ 0.25 m) on along the forearm: the blue canister in the fist, brass valve + nozzle; `flame: true` = a short flickering blue-white cone
  with a small cold glow round the nozzle and the hand. POSES `torch_light` (the torch held out at a shelf at chest height, ≈ 28 ahead),
  `torch_light_low` (waist height). **PROP `tool_bag`** `{ color? (#8f8460) }` — her canvas tool bag (webbing handles, a spanner and a red
  G-clamp jaw out of the top; hangs and swings).
- **Two knocks:** POSE `tap_glass` + **CYCLE `tap_glass`** `{ rate? (0.8) }` (knuckles on a window at face height ≈ 22 ahead: two quick
  taps then a still beat — one double tap per cycle; step a pose after ≈ 0.6 s for just one); POSE `tap_hand` + **CYCLE `tap_hand`** (two
  fingers tapping the back of another's hand at the waist, Day 60).
- **Collar drag:** for a real drag use the step `drag { target, at: "collar", alive: true, to }` (close-quarters.md; fight-gen
  `drag_free`). For hand-built shots: POSE `collar_drag` (one hand down at a collar ≈ 22 ahead, leaning far back, the free arm out) +
  POSE `collar_dragged` (sat on the floor, legs out, heels scraping, both hands up at the collar).
- **Small props:** `verdict { open? }` (the folded white jury form; open = unfolded, ruled grey lines, no words — the words go in an insert;
  upright) + POSE `read_verdict` (held in both hands, head down); `glasses_held { color? (#6b3e1e) }` (the clerk's round tortoiseshell
  glasses in a fist); `scaffold_tube { lying?, two? }` (a long silver tube: 20 behind the fist, 66 past it); `clamp` (a steel scaffold
  coupler); `handbag { color? (#8a5a3a), open?, lying? }` (Harriet's: hangs and swings; open = flap up); `biscuit_tin { color? (#2f5d8a),
  open? }`, `mints`, `tissues` (what she empties onto the stones: free props); `whistle { color? (#c9a63a) }` (the station master's brass
  whistle at the lips) + POSE `blow_whistle` — a `cord_whistle` body item then runs its cord up to the hand and stops drawing its hanging
  whistle; `wrist_rope { color?, cut? }` (a rope loop round both wrists, drawn at hand 1) + POSE `hands_tied` (wrists together in front)
  + POSE `untie` (the boss bent a little, both hands at the other's wrists ≈ 24 ahead; give it `combat_knife`; then the tied one's `prop:
  null` + a free `wrist_rope { cut: true }` at the feet).
- Checked, reused as they are: `photo_print` (Harriet's photo), `key_ring` (silver ring + keys; a brass ring for Otis = `lanyard_keys`
  `keyColor`), `logbook` (battered black book; the open page = a close insert), `radio`, `phone`, `solar_panel`, `blanket { fill:
  "#7d858b" }` (grey fire blanket — the default is already grey), `bucket`, `bottle_water`, `food_tray` (sandwiches + a cup), `chalk` +
  stage `wall_paint` (the chalk cross on a door), `rifle`, `lantern` (Otis's: a bare-tier improvised club), `cord_whistle` (body),
  `harness` (body) / `harness_hang` / `abseil` (pose + cycle) / stage `rope_drop` (ONE rider: "two on one rope" and "lowers you on her
  rope through the tall window" are engine pass B set pieces), `rope_hank`, `harness_bundle` (the harness she drops), cycles `haul_line` /
  `hand_over_hand` (hauling the rope).

_Names of this pass (props / body / poses / cycles):_ `headphones` · `coupling_pin` · `grab_blind` · `mace_head` · `lever_set` · `lever_heave` ·
`track_bar` · `bar_bang_rail` · `bar_knock` · `tbar_ground` · `gavel_ready` · `gavel_raise` · `gavel_bang` · `gavel_block` · `gas_torch` ·
`torch_light` · `torch_light_low` · `tool_bag` · `tap_glass` · `tap_hand` · `collar_drag` · `collar_dragged` · `verdict` · `read_verdict` ·
`glasses_held` · `scaffold_tube` · `clamp` · `handbag` · `biscuit_tin` · `mints` · `tissues` · `whistle` · `blow_whistle` · `wrist_rope` ·
`hands_tied` · `untie` · `supine_swing` · `supine_swing_wind`.

## H2-E018 v11 options (2026-11-21)
- **`carbine { bayonet: true }`** — a steel bayonet fixed under the muzzle (black ring + blade, point ≈ 13 units past the muzzle). Held
  prop only (`rifle_slung` draws the plain gun). Cass's "bayonet first while they are few": thrust with the gun's existing aim / butt-stroke
  poses, contact at the blade tip.
- **`fire_extinguisher { band }`** — a solid colour band round the cylinder: blue `#2f6fd0` = dry powder (the cloud), black `#17191b` = CO2.
  Works on the club drawing and on `hang: true` (the label band takes the colour). Without `band` = unchanged.
- **`glow_stick`** `{ lit?: true, color? (#7fe39a), halo? (1) }` — a thin chemical light stick in the fist (along the forearm): pale tube,
  bright green core, soft green halo when lit (no flame). On a floor / thrown: a free prop + a `glow` object for its light. (H2-E018 v11)
- **`beaker`** `{ liquid? (#9fd3e6; null = empty), flask?: true }` — lab glassware held like `jar`: a clear beaker with a pouring lip
  and ticks (or a conical flask), liquid inside; a flaming beaker = the prop + a `fire` object at its mouth. (H2-E018 v11)

## H2-E018 v13 items (2026-11-23)

Code: `channel/h2/src/rig/96_e018_v13_items.js` (additive, no motion level). Test: `episodes/H2-E018_teacher_zombie/h2/_demo/v13items_demo.json`.
- **PROP `retort_stand`** `{ color?, base?, carry?: true }` — a lab retort stand: steel rod, a boss-head clamp, a heavy cast-iron base plate
  across the far end (an L, like the real stand). Swung "iron end up" in two hands: the **stand** family of the fight matrix (len 31, the same
  frame and poses as the H2-E030 `coat_stand`: `stand_swing` / `stand_swing_hi` / `stand_ram` / `stand_low` / floor `stand_ground`, winds
  `stand_*_wind`; strike `pose: "auto"` / fight-gen `hit` pick by the head). `carry: true` + actor prop `upright: true` + pose `stand_carry`
  = carried upright at mid-rod, base low.
- **BODY `gauntlets`** `{ color? (#1c1e21) }` — black elbow-length chemical gauntlets on both arms (a rubber sleeve from below the elbow,
  rolled cuff, the fist covered). One solid colour. Story variant item (`body_add` or the `@gauntlets` variant), not part of a base look.

## H2-E018 v13b items (2026-11-23)

Code: rig `channel/h2/src/rig/97b_e018_v13b.js` + stage `channel/h2/src/stage/99h_e018_v13b.js` (mount pre hook / onJoints hook `v13b`).
Every item is a new field / step / object (no motion level) except the two marked **motion ≥ 36** (cast or `stage.motion`: H2-E018 and later),
which change what an existing `drop` step / crawl drew. Test: `episodes/H2-E018_teacher_zombie/h2/_demo/v13b_demo.json` + `v13b_close.json`
(regress set `v13b_check`).
- **Magazine out — carbine / marksman `mag: false`**: the gun drawn with an EMPTY magazine well (a dark slot). Step **`{ t, mag: false | true }`**
  = the held gun's prop with `mag` changed (no redraw, any hold / aim); or write the prop step yourself. "Out → handed over → back in":
  `mag: false` on the gun, the other actor holds `magazine` (prop) and gives it (`reach_forward` → `prop: null`), then `mag: true`. Also body
  `rifle_slung { mag: false }` and loadout slots `{ slot, item: "carbine", mag: false }`.
- **Weapon light — carbine / marksman `light: true | { len? (units, 260), spread? (deg, 9), color?, k? }`**: a black torch under the
  handguard (pale lens) and a soft torch BEAM from the lens that follows the gun every frame (aim, lowered, swung), a hot spot at the lens; the
  beam's light falls on the figures in it (motion 29 rim light, a light placed along the beam). Dark corridor / night plates; a prop step
  without `light` turns it off.
- **Fire axe on the shoulder — `prop: { type: "fire_axe", carry: "shoulder", edge?: "down", hand? }`**: the holding hand takes the haft in front
  of the chest (the stage IKs that arm), the haft rests on the near shoulder, the head behind the back (blade up; `edge: "down"` = down the back).
  Works under walk / run / idle / kneel / crouch without any pose workaround (no `carry_shoulder` + `upright` + `rot`). The OTHER arm is free:
  a one-arm gesture pose (`point`, `point_up`, `raise_hand`, `hand_over_mouth`, `shush`, `salute`, `hold_phone`, `beckon`, `wipe_brow`, `wave`)
  or prop `free: true` plays that gesture on the free arm. To swing it, a prop step without `carry`. Front / back views: the haft up over
  the shoulder.
- **Fire axe dragged in a low crawl (motion ≥ 36)**: gait `low_crawl` with a `fire_axe` in hand draws it lying flat in the leading hand, the
  head forward, the haft trailing back under the body (it no longer pokes out along the forearm). (A `fire_axe` loadout slot on the back does
  not exist: the axe is a belt `tool`.)
- **Free lying axe — `{ type: "prop", prop: "fire_axe", x, y, lying: true, rot? }`**: flat on the floor (the head on its side, foreshortened),
  `rot` = its HEADING on the floor (0 = haft across the screen, 90 = into the depth), origin = the middle of the haft; never upright any more.
  Add `ground: true` for hand size.
- **Step `drop` for any held prop (motion ≥ 36)**: `{ t, drop: true | { hand?, to?: [x, y], ahead? (units, 12), dur? (0.42), rot?, id? } }` —
  a prop that is not a weapon (extinguisher, bottle, bag, radio …) or a `fire_axe` leaves the hand at t, falls (gravity, a small bounce) and
  LIES on the floor for the rest of the shot: the extinguisher on its side, the axe flat (as above), other props with their long axis level
  (`rot` = the lying angle). Weapons (guns, knives, bars …) keep the motion-21 drop. Pick it up again with a `prop` step.
- **Rolling drum / bottle — object `roll`** (engine-made helpers, never written by a plan: `v13_drop` = a dropped prop, `v13_wlight` = the weapon light beam) `{ type: "roll", kind: "drum" (blue plastic barrel) | "steel_drum" | "cooler_bottle" (19 L water-cooler
  bottle), by?: "<actor key>", ahead? (units in front of his feet, r + 15), at, until?, ramp? (0.25 s), crouch?, r? / len? (units), color?, cap?,
  yaw? (deg, 24), dir?: 1 | -1, z? }` — a drum / bottle ON ITS SIDE, its end face toward the camera, turning by the distance it travels (the
  lid's bung / the bottle's ring and a seam stripe run round; the water in the bottle stays at the bottom). **`by`**: it rolls in front of that
  actor wherever his own `go` steps take him, and from `at` he bends over it with both hands on its top (hips down, back bent until the hands
  reach; a bottle: lower) — write a slow walk (`dur`). Without `by`: `from: [x, y], to: [x, y], dur? (2), ease?: false` rolls it on its own
  (a push and let go, a drum rolling down the yard). It appears at `at`.
- **Water drum standing — prop `water_drum` `anchor: "base"`**: a free drum (`type: "prop"`) stands ON its origin (without it the drum hangs
  below its origin like the carried one — kept for old shots).
- **The clear reload (motion ≥ 36, or cycle `clear: true`; `clear: false` = the old one)** — fights-combat.md "Combat": cycle `reload` read
  as a FROZEN figure (only the support hand moved ~10 units in front of the chest, a black magazine on a black glove). Now: the muzzle tips up
  and the head looks down at the well while the magazine is out, the hand takes the old one down to the belt pouch at the hip and comes
  back with the new one (drawn grey), the slap jolts the body, the charging handle is pulled back to the cheek. Works with `pose: "kneel" |
  "crouch"` and on the move; shells (`kind: "shells"`) unchanged. Repro: `_demo/v13b_reload.json`.
- **Bench carried by two — `pair_carry` `load: "bench"`** (everyday-acting.md "Motion 25"): a steel lab bench, dark worktop (`top`, #2b2f33),
  steel legs + foot rail (`color`, #8d9399); default 70 units between the grips + 6 over each end, 30 deep, 40 high (legs hang 32 below the grips,
  clear of the floor at a low grip); `lift` / `put` set it on its legs.
- **Smoke `area: [x0, y0, x1, y1]`**: the motes / dust form is accepted (puffs rise from the area's bottom edge over its height); before, an
  `area` smoke drew nothing.
- **Smoke sorted by depth (motion ≥ 36, or `z` / `sort: true` at any level)**: the cause of the H2-E018 V04 "hard white rectangle" (plate
  `backstair_benched_night`, sh_s4_032): smoke always lay in the BACK layer, under every plate cut-out, so the shot's occluder polygons (the
  wall / slab rectangles round the bench stack, z 508) hid it everywhere except in their gaps and cut it into straight-edged white blocks.
  Now a smoke is drawn among the figures and cut-outs at its SOURCE line (`y`; the `area`'s bottom edge; `z` = an explicit depth): a smoke in
  front of a cut-out (source below its z) drifts over it softly; one behind it is hidden by it like a figure (expected — give `z` greater than
  the occluder's z, or `front: true`, when the smoke must hang in front). `sort: false` / `layer: "back"` = the old back layer. Repro +
  check: `_demo/v13b_smoke2.json` (copy of sh_s4_032 + smoke; regress set `v13b2_check`). A smoke gradient id the shot id cannot carry in
  `url(#…)` is cleaned too.

## Debt pass 3 kit (2026-11-23)
- **Props `bowling_ball { color? }`** (held under the fingers, screen-up) and **`fire_bell { color?, brass? }`** (the round red alarm gong on a
  wall plate; as a free prop `ring: [[t0, t1]]` shakes it with ring waves).
- **The trigger finger**: carbine / marksman / shotgun draw the index finger along the trigger guard (`finger: false` on the prop = none).
- **Cans pour**: `jerrycan` / `fuel_can` tip from their spout corner under a `pour` object (`POUR` table), like the jug and bottles.
- **`dance_ticket`** is unmirrored by default (`read: false` = the old mirrored drawing).


## Kit gaps 2026-11-23 (debt pass 4, any level)
- **The pair carry — `prop: { type, pair: true }`** (actor field or a `prop` step): the same thing in BOTH hands (two fuel cans / jerrycans,
  two buckets, two bags — any hanging prop): hand 0 gets its twin (the hand-0 prop), both arms hang straight down by the sides with a short swing
  through every walk (side view; front / back views keep the motion-25 carry). A later `prop` step without `pair` (or `prop: null`) drops the
  twin too, unless that step writes its own hand-0 prop. Pose `carry_two` = the same arms held still. Demo `E018 _demo/kit42_cans.json` KC_pair.
- **Steps `glasses_off` / `glasses_on`** — `glasses_off: true | { item? (the face item; default any *glasses* / shades), keep?: false (pocketed
  about 1.25 s later), color? }`: the near hand goes up to the hinge by the eye (the arm drawn over the head), the glasses leave the face at
  t + 0.32 into the fist (`glasses_held` in the worn frame's colour) and the hand comes down in front of the chest (held until a later step frees
  arm 1 — `{ t, arm1: null }`). `glasses_on: true | { item?, color? }` = the reverse (on the face at t + 0.38, the arm free at t + 0.5); a
  figure whose first glasses event is `glasses_on` starts the shot without them. Hand 1 must be free. The poses `glasses_reach` /
  `glasses_hold` also work as plain poses or `arm1` layers. Demo KC_glasses.
- **OBJ `bed_line` — lying on a painted bed** `{ type: "bed_line", id, head: [x, y], feet: [x, y] (the mattress top at the pillow end / the
  foot end — any slant: a bed seen in perspective, a 305 px bed), fit? (0.94: the figure's length / that distance), pillow?: true | "#hex" |
  false, blanket?: "#hex" | false ("#7d8fa6"), cover? (0.62: how far up from the feet — 0.45 waist … 0.8 shoulders), drape? (units over the
  near side, 9), z?, layer? }`; the rider `{ who, ride: "<id>", seat: "lie" | "lie_side" | "lie_front" }` lies along the line, scaled to fit it,
  head on the pillow (behind the rider, sorted just behind him), the blanket drawn over him. A written `pose` step still wins (sit up …). Demo KC_bed.

## H2-E037 items (engine pass A, 2026-11-29) — store props
Rig `channel/h2/src/rig/99z_e037a_props.js` (no motion level: new names only).
- **`buster_bar`** — THE PALLET BUSTER `{ color?, grip?, lying? }`: a long steel bar, black rubber grip at the fist, a forked iron head (a
  crossbar, two hooked claws on −x) 44 past the fist. WEAPON `buster_bar` = sledge, 46: two-hand blows like the splitting axe (`axe_split_wind`
  → `axe_split`, strikes `pose: "auto"`); named `…_bar` so every weapon list counts it as a hand weapon (weapon-check).
- **`conduit_staff`** `{ color?, lying? }` — a length of galvanised conduit used as a staff (Boyd's drills). WEAPON `conduit_staff` = staff, 68.
- **`car_jack`** `{ color? ("#c8322a"), open? (0..1) }` — a scissor car jack carried by its base (`carry_front`); a tool, not a weapon.
- The bolt cutters on the lift (Day 0) are the existing `bolt_cutters` (not a matrix weapon): give the strikes a named `pose` + `wind`
  (`bar_swing` / `bar_chop` and their `_wind`).

## H2-E039 items (engine pass A, 2026-11-23)
Rig: `channel/h2/src/rig/99e_e039_prison.js` (the steps in `src/stage/99q_e039_prison.js`). Opt-in names; no motion level. Demo
`episodes/H2-E039_arms-dealer_zombie/h2/_demo/e039_A_demo.json` (shots `C_teargas`, `C_rinse`, `D_duct`, `B_generator`).
- **Prop `gas_canister`** `{ color? ("#8f969c"), pin?: false (the ring pulled), lever?: false, centered?: true (a free rolling prop), hiss?: true
  (a thin white jet from its head) }` — the grey tear-gas canister (a dark band, no text), upright in the fist.
- **Prop `torch { mouth: true }`** — the plain torch held crosswise in the teeth (both hands free), pointing the way the face looks; any
  other torch draws as before. Its beam inside a duct = `duct { torch: "<key>" }`, elsewhere `beam { follow, from: "head" }`.
- **Poses** (side view, facing right): `pull_pin_a` (the canister in both hands at the chest) → `pull_pin` (hand 0 yanks the ring out) ·
  `lever_up` → `lever_down` (both hands on a high handle, thrown down) · `tap_up` → `tap_hit` (a knock up at a pipe overhead) · `tap_low_up`
  → `tap_low` (a knock at a low pipe) · `hang_grip` (hanging by both hands from an edge overhead) · `eyes_shut_hold` (hunched, both palms
  over the eyes) · `face_up` (sat on the floor, leaning back on a hand, the face turned up) · `pour_over` (bent over a face, the bottle
  high) · `slap_away` (hand 0 swiping someone's hands off their face) · `feed_up` (both hands up at roof height, lifting a box).
- **Cycles**: `eye_rub` (rate ≈ 2: both hands grinding at the eyes) · `cough` (rate ≈ 1.4: bent forward, a fist at the mouth, jerking) · `gag`
  (rate ≈ 1.1: on the knees, retching).
- **Expressions**: `gassed` (eyes screwed shut and streaming, mouth open) · `squint_hurt` (eyes half shut and wet).
- **Step `pull_pin: true | { roll?: "<tear_gas id>" }`** — the canister in hand, the ring yanked out at t + 0.35 (the pin sound), then with
  `roll` a low underarm roll (`grenade_roll_wind` → `grenade_roll`): the canister leaves the hand at t + 1.1 and that `tear_gas`'s roll starts.
- **Step `gassed: true | { until?, cough?: false }`** — `expr: "gassed"`, `eyes_shut_hold`, then `eye_rub` with a coughing fit every ≈ 2.6 s
  (the `cough-gas` foley); rinse, never rub = a later `pour` + `face_up` / `lie_back` (set-pieces.md "Tear gas").

## H2-E039 pass B items (engine pass B, 2026-11-23)
Code: `channel/h2/src/rig/99f_e039_act2.js` (props / poses) + `src/stage/99r_e039_scrapyard.js` (steps). Opt-in by name; no motion level. Demo
`episodes/H2-E039_arms-dealer_zombie/h2/_demo/e039_B_demo.json`.
- PROP **`cloth_funnel`** `{ color? (#3f6fb5) }` — Eli's hoodie folded into a cone, mouth up (hold it in hand 0 / `prop2` under a `pour`).
- POSES (facing right): `tie_kneel` / `tie_kneel2` · `lie_front_tied` · `boost_low` → `boost_high` · `boost_step` (a child) · `catch_one_hand` ·
  `aim1_long` (a long gun one-handed from the hip, the other arm down — with `limp_arm` / a sling) · `check_chamber` · `choke_hold` · `lever_sit` ·
  `offer` · `coat_over_arm` · `raise_hand_back` / `raise_hand_back_l` (seen from BEHIND walking away, one hand raised) · `reach_wall` ·
  `strain_pour` · `sit_fire`.
- Step **`tie_hands: { target, dur? (2.2) }`** — kneels at a man lying face down (tie_kneel ↔ tie_kneel2), his hands go behind his back
  (`lie_front_tied`) and a `wrist_rope` shows at 60 %. Write the tier beside the target.
- Step **`boost: { target, dur? (1.1), to?: [x, y] (the child's foot on a rung; 0.8 m up), climb?: [x, y] (then on up, gait climb_back) }`** — the
  hands cupped at the ladder's foot, the child stepped up to the rungs.
- Step **`catch_one: { target, drop? (px, 40) }`** — the child slips down `drop`, his free arm shoots up and grips her hand (she hangs: hang_grip).
- Step **`check_gun: true | { dur? (1.8) }`** — a long gun checked by feel: tipped up (check_chamber), `pump`, sighted (aim), ready.
- Step **`hand_over: { to, prop? (the giver's prop), dur? (0.9) }`** — arm out (offer), the receiver's hand comes up, the prop changes hands.
- Step **`takedown: { target, how: "choke" | "haft", turn?: false }`** — a LIVING man taken from behind with no blade (the motion-26 knife takedown
  is unchanged without `how`): the sneak, a hand over his mouth, then `choke` = the arm round his neck, a short struggle, he sags and is lowered
  (eyes closed, no puff, no blood) · `haft` = one butt / haft blow to the head, he drops. Works at any motion level.
- Step **`fork_lift: { to? (1), dur? (1.2), veh? }`** / **`fork_tilt: { deg? (−8), dur? (0.8), veh? }`** on a forklift's driver (vehicles.md).
- Body items already in the kit for these beats: `arm_sling` (Day 57–60), `limp_arm { hand }` (the arm hanging useless), `wrist_rope` prop.

## Cast items of the early passes: props, generic actors + `dress`, beard mouths, E008 + E007 kit (2026-10-21/22)

(moved here verbatim from the core `H2_SHOT_GUIDE.md` on 2026-12-01.)

**Engine pass 3 (2026-10-21):**
- **Props**: `hay_bale` (both hands, in front), `food_tray` (canteen tray, both hands), `blanket` (folded, both hands),
  `key_ring`, `chain` (hanging, with a padlock), `hose_nozzle`; body item `blanket` (wrapped over the shoulders: cast
  variants `you@blanket`, `esme@blanket`); `prop: { type, hand: "mouth" }` holds a prop in the teeth (a torch while climbing —
  a `beam` follows it from the mouth).

**Engine pass 4 (2026-10-21):**
- **Anonymous people as actors**: `who: "generic"` (+ `seed`, + `key` when there are several) or `who: "g<seed>"` (the same
  person as generic crowd member <seed>) is a full actor — `do` steps, props, `say`/`chat`, poses. Generic actors (only
  they) take `dress: { hair, headwear, body, face, height }` to look like someone specific: the grandfather in a memory
  (grey `flat_cap`, white `beard`, brown coat), a passer-by in a red coat. Never use `dress` to restyle the approved cast.

**Engine pass 5 (2026-10-21):**
- **Mouths on beards**: a bearded face now opens a small skin-coloured patch round the mouth when it talks or gapes, so the
  mouth reads on the beard (no change for faces without a beard).

**Engine pass (H2-E008, 2026-10-22):**
- **Props** (rig.js): `megaphone`, `fire_extinguisher`, `bar_stool` (both swung like clubs along the forearm), `rifle`, `candle`
  (upright; add a small warm `glow` that follows the hand for its light), `jug`, the five pictogram cards `card_water`,
  `card_danger`, `card_quiet`, `card_come`, `card_no` (held up upright: white card, thick black pictogram, no letters), and
  `hard_hat_lamp` (Oduya's orange helmet with its lamp: carried by the brim, or a FREE prop lying on the floor; add a `glow`/
  `beam` for the lamp). Body item `drawing_tube` (a long cardboard tube slung on the back). W01 crowd mix `quarry` (the dusty
  dead of the quarry: overalls grey/orange, hard hats, opening-party dress and grey suit, plain street dead).

**Engine pass (H2-E007, 2026-10-22):**
- **Headwear** `mortarboard` (graduates: black square board + skull cap) and `bonnet` (the dean's soft velvet bonnet). **Body**
  `chest_lamp` (a small red bike lamp clipped to the chest with a red glow; `color`).
- **Props** (rig.js): upright (CARRY) `roses` (a bunch of yellow roses in a paper cone), `kit_bag` (big orange paramedic bag),
  `tablecloth` (white cloth hanging from the hand — waved), `oil_bottle`, `iv_bag` (a fluid bag with its line), `crate` (in both
  hands); along the forearm `mic_stand` (the base forward — jabbed); FREE floor props `stretcher` (wheeled trolley stretcher: a
  lying figure goes on top, feet line ≈ the mattress) and `carry_chair` (tracked evacuation chair, handles at the back = left;
  a sitting figure on it; move chair and rider with the same `moves`).
- **Crowds**: generic_humans entries may carry a 3rd "extra fields" object (graduation gowns = `["jacket", "#1b1b1b",
  { "length": "coat" }]`). W01 mixes `campus` (the dead in black graduation gowns, mortarboards, library staff with lanyards),
  `hospital` (nurses in blue scrubs `zh_nurse`, a porter in white `zh_porter`, a patient in a dressing gown `zh_patient`) and
  `crew` (ambulance crews in green uniforms `zk_crew`).

## H2-E042 cast items & poses — biker kit (2026-12-02, opt-in)

Added in `channel/h2/src/rig/99zn_e042a_biker.js` (strictly opt-in; complies with H2 look rule 5.9 — solid colours, no logos/patches/pockets/zips).

- **Body items:**
  - `biker_vest` (or `waistcoat { biker: true }`): sleeveless matte-black leather vest with solid notched collar lapels (`color`, default `#1c1e21`).
  - `forearm_guards { look: "tyre" }`: dark vulcanised motorcycle-tyre rubber forearm bite-guards bound with two thin wire wraps (`color`, default `#1a1c1e`).
- **Headwear:**
  - `welding_goggles` (dark round brass-rimmed welding goggles pushed up on forehead) and `welding_goggles_down` (pulled down over eyes for cutting/welding shots).
- **Hand props:**
  - `bike_chain`: heavy dark-steel motorcycle drive chain (len 36 on forearm swing frame; also `wrap: true` for knuckle-wrapped close combat; `sag` curve; `lying: true` free coiled chain on ground). Registered in `H2_MATRIX.WEAPON` (`fam: "bar", len: 36`), `HOME21` (`belt`), `weapon-kinds.mjs` (`MELEE`), and `reach-check.mjs` (`TIP: 36`).
  - `shotgun { look: "sawn_off" }`: compact double-barrel sawn-off coach shotgun with twin side-by-side bores & curved pistol grip (`GUN["shotgun:sawn_off"]`).
  - `welding_torch`: oxy-acetylene brass welding torch with blue cone flame tip (pair with OBJ `weld_arc { follow: "<actor>" }`).
  - `welding_goggles`: upright carried welding goggles in hand.
  - `wrench { look: "socket" }`: steel L-ratchet socket wrench.
- **Poses & Expressions:**
  - `under_bumper`: supine mechanic pose on back reaching arms straight up under a vehicle chassis.
  - `chain_wrap`: two-hand close stance wrapping a drive chain tightly around the lead knuckles.
  - `wall_pin`: standing wall-pinned kill pose (slumped flat against a wall, head pinned upright, knees buckled, arms hanging limp; pair with `expr: "eyes_closed"` and `bolt_cam { wall_pin }`).
  - `crossbow_lower`: relaxed one-hand lowered crossbow stance at the hip.
  - `EXPR.smirk` (narrowed confident eyes + upturned smirk), `EXPR.grin` (wider confident biker grin; opt-in `mouth: "smirk"`), and `EXPR.wall_pin_dead` (unconscious wall-pinned zombie: closed eyes + slack open zombie mouth, no blink).

## H2-E041 pass C — inhaler, radio talk, standing brace, child on the hip (motion 54)

Code: `channel/h2/src/rig/99zo_e041C_props.js` (prop + poses), `channel/h2/src/stage/99zo_e041C_steps.js` (steps, puffs, radio light),
the hip kind in `stage/92_motion_19_23.js` (motion-20 carry block). New names draw at any level; only `brace` (below) and `carry: "hip"`
need motion ≥ 54 (`h2/cast.json motion` or the shot's `stage.motion: 54`).

- **Inhaler** — prop `inhaler { color? ("#2f6fb0"), cap?: true, bag?: true (sealed in a clear bag), lying?: true (on its side) }`: an
  L-shaped asthma puffer, upright in the hand (silver canister on top, the mouthpiece pointing back at the face). Step
  **`puff: true | <s> | { dur? (1.6), exhale? (true) }`**: the puffer goes to the lips (pose `inhaler_puff`; `prop: "inhaler"` is given in
  hand 1 when it holds none — a held weapon is swapped, so holster it first), a mist puff at the mouthpiece at +0.5 s, the breath held,
  back to the pose held before at the end, a faint exhale. Pose `inhaler_hold` = held up in front of the chest and looked at. A loupe
  shows it with `content: { kind: "object", box: [...], objects: [{ "type": "prop", "prop": "inhaler", "bag": true, "lying": true, x, y, "scale": 2.2 }] }`
  (write the same prop object in the scene). Foley: `H2Stage.E041C.events(S)` → `inhaler-puff`.
- **Radio talk** — step **`radio_talk: true | <s> | { dur? (2), say? (true) }`**: the walkie-talkie (hand 1; `prop: "walkie"` given when it
  holds no `walkie` / `handset` / `radio`) keyed at the mouth (pose `radio_talk`, the other hand free), its red TX light on while keyed,
  the mouth talking (`say` for the dur unless one is written), then back to the pose held before. Pose `radio_listen` = the radio held by
  the cheek, listening. Events `radio-key` / `radio-unkey`.
- **Standing brace** — pose **`brace`**: feet wide, knees bent, weight forward, both hands up in front (any level, any figure). At motion
  ≥ 54 a `brace` step with no pose of its own, on a figure holding `stand` (or no pose), takes it — a gun in hand takes `ready` —
  instead of the plain stand (below 54: held pose kept, as before). `{ brace: { pose: "…" } }` still names any pose.
- **Child on the hip** — **`lift: { target, carry: "hip" }`** (motion ≥ 54; below it falls back to `shoulder`): she bends (`hip_reach`),
  takes the child under the seat and the back, straightens (`hip_heave`) into `hip_carry`; the child rides `ride_hip` — astride her hip,
  on her camera side, legs round her waist, one arm round her neck (IK) — and walks / runs / turns with her as one (the motion-20 load walk,
  leaning back 3°; front / back walks at motion 25 too). A hand holding a prop stays on it (only the under-hand grips). **`set_down:
  { target }`** of a hip carry: she bends (`hip_lower`) and stands the child on its feet beside her (default `pose: "stand"`, facing her
  way, ≈ 13 units ahead), ending in `stand` (`end` to change). `lift: { target, carry: "hip", dur: 0 }` = already on her hip from `t`.
  H2-E045 pass F (motion ≥ 55): the child rides pose `ride_hip45` — a clean straddle seen side-on (front thigh forward-down round her belly,
  back thigh back round her back, both shins hanging) instead of `ride_hip`'s near shin folded back under the thigh, which read as a zig-zag
  (look3 29:56, Bea on Imogen).
- Demo `episodes/H2-E041B_Cdemo` (shots C_inhaler / C_radio / C_brace / C_hip).

## H2-E043 pass A — sailor kit (2026-12-04, no motion level, opt-in)
Rig `channel/h2/src/rig/99zp_e043a_props.js`, stage `99zp_e043a_1ship.js` (rope_flake) + `99l_writing.js` (the `paint_stick` tool).
- **BODY `binoculars_strap`** `{ color? ("#1d1f22"), strap? }` — binoculars on a neck strap on the chest (front: both barrels side by side; side,
  fix round 2026-12-04: the pair in profile, longer than tall — two slim tubes, the far one offset up + forward in a lighter tone so its edge
  reads, round eyepiece cups at the chest end, lens lines at the front: no longer one dark "camera" box on small figures); hidden while a hand
  holds `binoculars`. Replaces a `camera_strap` stand-in (cast.json is the main session's job).
- **BODY `rope_coil` `style: "loop"`** (fix round 2026-12-04, opt-in) — a real coil of rope over one shoulder: four round rings stacked from the
  shoulder down to the opposite hip, white rope (`color`, `color2` = alternate rings) with a thin ink outline, `wrap` = the binding where the loops
  gather at the shoulder; rounder from the front, a little edge-on from the side. `{ "type": "rope_coil", "style": "loop", "color": "#f2efe6",
  "color2": "#d6d1c2", "wrap": "#8a8578" }` (the hero's mooring line). Without `style` the old bandolier bundle (climbing rope) exactly as before;
  `slip_off` / `wear` work the same.
- **PROP `marlinspike`** `{ color? ("#b9c0c6"), lanyard? ("#c8b07a" | false), reverse?, lying? }` — a sailor's steel spike: a melee weapon of the
  `spike` family (`MATRIX.WEAPON.marlinspike = { fam: "spike", len: 14 }`, fight-matrix entry `marlinspike`, MELEE): the podger's blows
  (`spike_thrust` / `spike_hook` / `spike_up` …), one hand (hand 1), `twin_guard` ready.
- **PROP `paint_stick`** `{ color? }` — a solid paint marker; as the `writing` tool `"tool": "paint_stick"` it lays a thick white stroke (white
  crosses on doors: `{ "type": "writing", "surface": "door", "tool": "paint_stick", "text": "X", "quad": […], "writer": "you", "write": [0.6, 2.6] }`).
- **FACEWEAR `hood_shadow` `face: "hidden"`** — the shadow fills the whole face opening, fully opaque (fix round 2026-12-04), and that actor
  draws NO face features at all — eyes, blink, mouth, talking mouth, expressions, tears (the figure's face group is switched off every frame), so
  nothing shows faintly through: `"face": [{ "type": "hood_shadow", "face": "hidden" }]` (Pavel); without it the old translucent shade.
- **PROP `walking_stick` `color`** — the stick in that colour (`"#9aa3ab"` steel) with a dark ferrule; without `color` as before.
- **OBJ `rope_flake`** `{ x, y, by?: "<actor>", grow: [[t, 0..1]], style?: "eights" | "coil", r? (m, 0.45), color?, feed?: true }` — rope flaked down in
  figure-eights (or coiled) on the floor, the laid part growing; `by`'s hands work at the end of the laid rope (crouch / kneel the actor yourself),
  a line runs up from the floor to its hands.

## H2-E043 pass C — small items (2026-12-05, no motion level, opt-in)
Module `channel/h2/src/rig/99zq_e043c_items.js`. Demo `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_C/c_acts.json` (C_shells, C_count, C_flare, C_rag, C_ring).
- **PROP `shells_palm`** `{ n? (1, 0–8), color? ("#b8262b") }` — shotgun shells lying in a cupped open palm (screen-up). Written for you by the
  step `count_shells` (everyday-acting.md "H2-E043 pass C"), as `prop2` with `scale: 1.4`.
- **PROP `count_fingers`** `{ n (0–5; 0 = a fist) }` — a counting hand, n fingers up (screen-up). Written by the step `count`.
- **PROP `hand_flares`** `{ n? (1–3 red road flares in the fist), lit?: t | true | false, smoke?: true, color? ("#c8322a") }` — the first flare is
  struck at shot time `lit` (a white flash, the cap gone, a red flame with sparks, pink smoke rising). Its light on the room = a `glow` with
  `follow: "<actor>", from: "hand"`, `at` = the strike. Foley: `match-strike` + `e40-flare-hiss` at `lit`. Example: `"prop": { "type":
  "hand_flares", "n": 3 }` (handed over) · `"prop": { "type": "hand_flares", "lit": 1.2 }` (struck and raised: `raise_hand`).
- **PROP `ring_box`** `{ open?: t | true, color? ("#6d1530" velvet), ring?: true, glint?: [[t0, t1]] }` — a small velvet box held in the palm; the
  lid flips up at `open`: a gold ring with a stone in the cream slot, a glint. Small: give `scale` 1.5–2 in a close shot.
- **PROP `ring`** `{ color? ("#e2b93b"), stone?: true, glint?: [[t0, t1]] }` — a gold ring worn on that hand (round the fist, a star glint
  inside `glint`): `"prop2": { "type": "ring", "glint": [[1.9, 3.8]] }` + `hands` / `raise_hand` to hold it up. **BODY `ring`** `{ hand? (0), color?,
  stone?, glint? }` = the same ring on a cast variant.
- **FACEWEAR `face_rag`** `{ color? ("#8b8f7c") }` — a cloth tied over the nose and mouth (lower face covered, the talking mouth hidden), the knot
  and two tails at the back of the head (side / back views). A cast variant: `"face": [{ "type": "face_rag" }]`.
- **POSES** `shell_thumb43` (gun low across the waist, lead hand cupped under the port), `shell_look43` (palm up at the chest, gun at the hip, head
  down), `hang_strap43` (both arms straight up on a strap, legs loose), `carry2_43` (both arms out and up: the hurt one of a two-man carry).

## H2-E043 pass F — covered food tray (2026-12-04, no motion level, opt-in)
Module `channel/h2/src/rig/99zt_e043F_cloche.js`. Demo `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_F/f_cloche.json`.
- **PROP `food_tray` `cover`** `{ type: "food_tray", cover?: true, lift?: t, color? ("#c9ced2" steel) }` — a domed steel cloche (rim, knob, a
  highlight) over the tray; the food is hidden under it. `lift: t` = at shot time t the cloche tips up off the tray on its far rim (0.45 s,
  forward of the carrier) and stays open, the sandwiches + cup show. Example: `"prop": { "type": "food_tray", "cover": true }` ("a covered
  tray"). Without `cover` the tray draws exactly as before.

## H2-E045 pass A — priest kit (2026-12-05, no motion level, opt-in)
Module `channel/h2/src/rig/99zu_e045a_items.js`. Shots / cast without these names / keys draw exactly as before.
- PROP `crucifix { color? ("#4a2f1e"), metal? ("#d9b24a") }` — a hand cross held screen-up; lift it with pose `crucifix_up45`.
- PROP `ritual_book { color? ("#2f4f8f"), open?: true }` — a small book screen-up in the hand (pose `read_book45`).
- PROP `oil_stock { open?: true, color? ("#c9ced3") }` — a tiny screw-top oil vial (the `anoint` step hands it over by itself, everyday-acting.md).
- PROP `procession_candle { color? }` — a white candle in a paper shield, lit, with a soft halo (crowd `hold: "candle"` uses it, set-pieces.md).
- PROP `processional_cross { bent?: deg | [[t, deg]…], color? ("#6b4a2f"), brass? ("#d4a531") }` — a tall brass cross on a wooden shaft
  (32 behind the fist, head 68 past it). WEAPON matrix `staff`, len 68: every `staff_*` technique swings it along the forearm; in any other
  pose it stands beside the body, cross UP, foot on the floor. `bent` kinks the shaft at 0.55 of its length (animated by keys: bent after a blow).
  `"prop": { "type": "processional_cross", "bent": [[0, 0], [2.4, 0], [2.5, 28]] }`.
- PROP `ice_axe { color? ("#c8a46a"), head? ("#8f989f") }` — ash shaft, curved PICK on −x (leads every chop), adze on +x, spike at the butt.
  WEAPON `bar`, len 30 (one-handed like the fire axe); reach-check tip 30.
- prop key `wrapped: true | "#hex"` on any melee weapon of the fight matrix (the hammer keeps its own `hammer_wrapped`) — a cloth sock over the
  head / blade ("wrap every blade in socks"): `"prop": { "type": "ice_axe", "wrapped": true }`.
- BODY `surplice { color? ("#f4f2ec"), len? (0.42) }` — a server's white surplice: short wide A-line to mid-thigh, wide bell sleeves; list it after the main garment.
  Pass E (2026-12-06): a LYING wearer's hands that rest inside the surplice outline stay tucked in the sleeves (the ink dots read as coat
  buttons on the white panel); a raised hand / a `freeArm` shows as before.
  Pass F (2026-12-06, motion ≥ 55): lying (|up.y| < 0.6) the surplice lies FLAT along the body — hugging the chest on the sky side (0.85 →
  1.15 × the yoke), draping a little onto the floor on the ground side (0.6 × the flare), bell mouths 4.6 instead of 7.4 — instead of the
  A-line laid in profile, which read as a big wedge (p03 sh_s3_044_2 / 045, 20:05).
- BODY `armband { arm? (1 near | 0), color? ("#b8322c") }` — a plain solid band round the upper arm (no text, no badge).
- BODY `stoop { deg? (12) }` — a stooped old man: the upper body bent forward from the hip whenever he stands / walks upright in side view
  (a raised hand keeps its target). `deg` = the real torso angle (the pose's own lean counts). Subtle at 12°; 18–22 reads clearly in a wide.
- BODY `cassock { rolled: true }` — sleeves rolled to mid-forearm with a turned cuff; without `rolled` the old cassock.
- POSES `anoint_kneel45`, `anoint_stand45`, `bless45`, `crucifix_up45`, `read_book45`, `bite45`, `drag_back45`, `heave45`; CYCLE `bell_pull45`.
- **E045 A2 fix (2026-12-06, cast book):** `armband` sits 5 units down the upper arm from the arm's visible shoulder (front / back: the torso
  corner, like shirt sleeves) — hidden in side view while that arm lies inside the torso panel, riding the torso's outer edge in front / back
  (a `freeArm` shows it where it is); `surplice` redrawn (no front-opening line, symmetric bells over the body in front / back, the hand at the
  bell mouth); `stoop` turns `J.up` only 40 % (the coat hem stays under the hips), the head 25 %, resting arms hang (moved with the shoulder,
  not turned). The cast sheet's expression crop re-centres on the drawn head (`sheet-pages.js head()`). Only E045 uses them; regress identical.

## H2-E045 pass C — belt slots, lap hold, broom (2026-12-06; the hatchet home at motion 55, the rest no motion level)
Rig `channel/h2/src/rig/99zv_e045c_items.js`, stage `99zv_e045c_3objs.js` (lap hold); demo `episodes/H2-E045_parish-priest-shrine_zombie/h2/_engine_C/c_items.json`.
- **Belt slot for the ice axe and the hatchet:** `ice_axe` hangs on `belt` / `belt2` head up like the hatchet (TOOL_UP21 / TOOL_LEN21 30) and a
  `stow` with no slot named and no loadout entry sends it to its home `belt` → `belt2` (the hatchet too, at motion ≥ 55); `draw: "ice_axe"`
  takes it back. "The axe vanishes when stowed" is fixed: `{ "t": 0.4, "stow": true }` … `{ "t": 3.0, "draw": "ice_axe" }` (motion ≥ 21 steps).
- **Lap hold:** poses `lap_hold45` (seated on a chair / bench / pew) and `lap_hold_floor45` (on the floor, back to a wall, knees up) — a long gun
  lies level across the thighs / knees (`aim: 0`, the support hand on it by `grip2`); a staff-family prop (staff, broom, pitchfork, knife_pole,
  pike_pole, spear, processional_cross, boat_hook) is turned level for those poses by the mount (prop `rot` = −the forearm angle) and put back at
  the next pose. Seat the figure on the furniture with an actor `z` just above the furniture's y (it sits in front of the seat).
  `{ "who": "ilse_varden@shotgun", "prop": { "type": "shotgun" }, "pose": "lap_hold45", "z": 898, … }`.
- **PROP `broom`** `{ color? (handle), head? (bristles), band? }` — a yard broom (handle 22 behind / 44 ahead of the fist, bristle head to 60);
  carried upright with the bristles on the floor, every staff technique along the forearm (WEAPON staff, 58: a training spear).

## H2-E045 pass H — skidding drop, bandage roll, hip-carry free arm (2026-12-07; the tuck default at motion 56, the rest opt-in)
Modules `channel/h2/src/stage/99zz_e045h_items.js` + `channel/h2/src/rig/99zz_e045h_items.js`. Demo
`episodes/H2-E045_parish-priest-shrine_zombie/h2/_engine_H/h_demo.json`. The loupe `fist` is in writing-text.md "Fist in a loupe".
- **Step `drop` key `skid: true | { dx?, dy?, to?: [x, y], dur?, spin? (0.5), rock? (6) }`**: a dropped weapon (anything the motion-21
  `drop` takes: pistol, long gun, knife, bar…) lands at the drop's `to` / `ahead` point, SLIDES along the floor with friction (fast at first,
  then slower, then it stops) and turns a little about the vertical axis (`spin` in turns; it always ends in its rest facing). `dx` / `dy` in px
  (default 40 units in the dropper's facing direction) or `to` = the rest point. `dur` = the slide time (default from the distance,
  0.35–1.1 s). The object lies at the REST point: a later `pick_up` with the same `id` takes it there (stand the picker 22–28 units
  from the rest point). Foley comes by itself: a clatter on landing + a metal scrape for the slide.
  `{ "t": 0.45, "drop": { "hand": 0, "id": "ilse_gun", "to": [940, 870], "skid": { "dx": 128 } } }` → `{ "t": 2.3, "pick_up": { "prop": "ilse_gun" } }`.
  Not for engine-made drops (m34 `disarm`) or non-weapon props (`v13_drop`).
- **PROP `bandage_roll`** `{ color? ("#f6f4ee"), tail?: true | len (a loose end, units), left? (0.35–1: how much is left on the roll) }`:
  a small white roll held screen-up, its spiral end toward the camera. It works as a free floor `prop` too. Hand it over with `give`
  (motion 22): `{ "t": 2.5, "give": { "to": "emrys", "hand": 1, "dur": 0.7 } }`. (E044's `unwind_bandage` takes a bandage off a wrist;
  there is no wrap-on step.)
- **POSE `show_up45`**: a small thing lifted to eye level in front of the face, the elbow down ("she shows the roll", a key, a vial).
- **Hip carry: rider actor key `tuck: "chest" | "around" | "free"`** (with `lift { carry: "hip" }`, E041 pass C above): the rider's free
  arm (arm 0). `chest` = her hand on her own chest, `around` = round the carrier's neck beside her other hand, `free` = the old arm that pokes
  forward. Default `chest` at motion ≥ 56; below it, `free`. Side view only (the front / back depth ride already tucks it).
  `{ "who": "bea", "key": "bea", "x": 880, "y": 790, "face": -1, "tuck": "around" }`.

## H2-E044 pass A — metro architect & shelter cast kit (2026-12-06, no motion level, opt-in)
Modules `channel/h2/src/rig/99zv_e044a_rig.js`, `channel/h2/src/stage/99zv_e044a_steps.js`. Untouched shots and characters draw byte-identical.
- **PROP `ranging_pole`** `{ short?: bool (68 units = Rosa's 1.3 m spear; default 105 = 2 m steel survey pole), len?: number, stain?: bool, bands?: number (6 full / 4 short), color? ("#c8382e"), white? ("#f2efe6"), point?: "up" | "down", lying?: bool }` — red-and-white survey pole with hardened pointed steel foot. Fight matrix `WEAPON.ranging_pole` (`fam: "pole"`, `len: 105`; `hookLen` / `hookPose` scales reach to `105` or `68` when `short: true`). In `BODY.loadout` `back` / `back2` (`HOME21.ranging_pole = ["back", "back2"]`) it rides on a compact steep diagonal (`scale` 0.64 by default) tucked below the crown so no horns stick out beside the head in any view.
- **PROP `pickaxe`** `{ color? ("#a88454"), head? ("#4a4f55"), lying?: bool }` — 1942 double-pointed iron pickaxe on wooden haft (`WEAPON` `sledge`, `len: 44`, `TWO_W` two-handed).
- **PROP `felling_axe`** `{ color? ("#b5834a"), head? ("#3f454b"), lying?: bool }` — short curved fawn-foot wood-hafted felling axe (`WEAPON` `bar`, `len: 36` for fast short swings). Supports low diagonal back carry without horns in both `BODY.axe_back { tool: "felling_axe" }` and `BODY.loadout { slots: [{ slot: "back", item: "felling_axe" }] }` (`HOME21.felling_axe = ["back", "back2"]`).
- **PROP `bread_knife`** `{ color? ("#cfd5db"), handle? ("#5c3d24"), reverse?: bool, lying?: bool }` — baker's long serrated bread knife (`WEAPON` `knife`, `len: 19`, CQB blade angles supported).
- **PROP `steel_rule`** `{ color? ("#c4cbd2"), folded?: bool, lying?: bool }` — architect's straight / folding steel rule with brass hinge pin and edge ticks (no digits, Rule 5.9).
- **PROP `drawing_tube`** `{ color? ("#181a1e"), cap? ("#3a3e45"), strap? ("#2c2f36" | false), open?: bool, lying?: bool }` — held or free cylindrical architect's plan tube (`open: true` = cap off, rolled cream blueprints protruding). Distinct from the back-worn `BODY.drawing_tube`.
- **PROP `mug` `text`** `{ type: "mug", text?: string, color? ("#f2efe6"), textColor? ("#22252a") }` — legible uppercase side text (e.g. `"LEON"`) auto-fitted onto the ceramic mug; without `text`/`color` the original mug draws unchanged.
- **HEADWEAR `bobble_hat`** `{ color? ("#cc292b"), pomColor?: color }` — snug winter knit beanie with ribbed cuff and top pom-pom (single solid colour by default for Rule 5.9).
- **HEADWEAR `hijab`** `{ color? ("#1c1e22") }` — single-piece matte head-and-neck wrap framing the face oval, with a dynamic collarbone/shoulder drape so head tilts never leave a bare neck gap.
- **BODY `cab_belt`** `{ color? ("#343a42"), always?: bool }` — diagonal + lap cab seatbelt with latch buckle (auto-attached by `z_seat_claw`).
- **POSES** `sit_pole_lap` (floor-seated, long pole/spear laid horizontally across the knees in both hands), `beam_wobble` (off-balance catch on an I-beam), `z_seat_claw` (+ `CYCLE.z_seat_claw`), `lean_wheel_bar` (leaning full body weight down onto a bar wedged in a wheel), `plant_brace44`, `plant_heave44`, `z_plant_caught44`, `pass_duck44`, `stair_slide_back44`, `stair_slide_feet44`, `tumble_flail44`, `draw_on_hand`; **CYCLE / GAIT** `balance_walk`.
