# H2 guide module — aircraft

Flying: fighter jets, cockpit/pilot's-eye shots, airflow, missiles, flight feel (E022).
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).
**Getting on / off aircraft and helicopters** (airstairs / a jet bridge / the escape slide / a cockpit ladder, a helicopter door or skid under the rotor, the rear ramp, the winch hoist): steps `board` / `alight` — `guide/boarding.md`.

## H2-E022 engine pass (fighter pilot)

2026-10-30, Dunmarsh Air Base. Demo shots + previewer: `episodes/H2-E022_fighter-pilot_zombie/h2/_demo/e022_demo.json`
(`node episodes/H2-E022_fighter-pilot_zombie/h2/_demo/preview_demo.mjs --tag x [--shots id,id]`, `--validate` = no browser),
contact sheet `…/_demo/e022_demo_sheet.png`. Rig units: a person = 100 (1.8 m).
- **Hair `long_braid`** (women's set v2 — Elin; in the catalog / sheets / init / registry lists): a sleek pulled-back cap and ONE
  thick braid. Side view: it hangs from the nape behind the neck and back to the waist (an `under` mass, behind the body line,
  turning with the head); back view: down the centre of the back; front view: hidden. `{ "style": "long_braid", "color": "#141414" }`.
  The tip is exposed (`J.braidTip`): a zombie **catches the braid** with a step `grip: { actor: "elin", at: "braid", hand: 1 }`.
- **Headwear `flight_helmet`** `{ type, color? (#1f2f52 navy shell), visor? (#d9a838 gold), up?: true }` — a hard helmet over the
  hair with an ear cup and visor-cover ridge; the gold visor DOWN over the eyes (default) or `up: true` on the brow. No oxygen
  mask. (Engine: headwear `opts: { <flag>: { parts } }` = another state of the same item picked by an entry flag.)
- **Prop `flight_helmet`** `{ type, up?, color?, visor? }` — the helmet carried by its chin edge, dome away from the fist (follows the
  forearm: hangs at the side, the hard dome leads in a swing). As a club: `strike: { target, wind: "swing_wind", pose: "swing_high"
  (new: a flat swing at head height) | "swing_through" | "swing_low", pt: "head", weight: "kill", smear: { tip: 25 } }`.
- **Body `boots_neck`** `{ type, color? (#1e1f22), cord? }` — a pair of black flight boots tied at the tops on a cord round the neck,
  hanging on the chest (side / front; back view = the cord at the nape). No laces.
- **Prop `crossbow`** `{ type, empty?: true }` — a black hunting crossbow in the gun family (`GUN.crossbow`): carried at the ready
  like the carbine, aimed with `aim` / `aim_up` / `aim_down` / `aim_kneel` / `ready` (support hand under the fore-end), limbs seen
  edge-on at the front, string drawn back with a bolt on the rail. **The shot**: object `gunfire { actor, kind: "bolt", shots: [t],
  tracer?: [x, y] }` — no flash / smoke / brass; the bolt (dark shaft, white vanes) flies to the `tracer` point in 0.14 s (else 0.3 s
  straight on); add a step `prop: { type: "crossbow", empty: true }` at the same t (string forward, no bolt) and the target's
  `hit: { kind: "bullet", pt: "head", weight: "kill" }` at t + 0.14. The small hand `mirror` prop is already a signal mirror (pair
  it with a `glint`).
- **Fighter** `{ type: "vehicle", kind: "fighter", id, x, y (wheels on the ground), s?, face?, variant?: "fighter"|"trainer"|"queen",
  color?, radome?, tail? (fin colour), glass?, canopy: [[t, 0..1]], gear: false | true | [[t, 0..1]] (1 = down), missiles?: n (fighter 2,
  others 0), fire: [[t, i]], ab: [[t0, t1]], run, lights, moves, tilt, hit: t, leak: [[t0, t1]], chain?: true, tow?: "<tug id>" }` —
  a grey single-seat jet (#8b949c, darker belly, lighter spine, radome line, ventral intake, pitot, edge-on wing + tailplane, single
  fin, nozzle petals, panel lines, red beacon while `run`), 910 × 300 units ≈ 16 m (s 0.6–1.2 on the apron, 0.3–0.8 in the sky).
  `canopy` 1 = lifted ≈ 38° about its rear hinge; `fire: [[t, i]]` drops missile i off its rail, the motor lights at +0.22 s, it
  accelerates away leaving a lingering white trail (in the jet's own frame — for a missile across the stage use OBJ `missile`);
  `ab` = full afterburner: a violet cone ≈ the jet's length with an orange core, five shock diamonds, shimmer, a soft nozzle glow,
  flicker, and (gear down) a dust sweep along the ground behind; `run` alone = shake + faint heat haze; `hit` = a flash, sparks and
  a dark puff on the near (left) wing + a shudder; `leak` = a thin fuel mist trailing from the wing. Seats: fighter / queen `pilot`;
  trainer `front`, `back` (raised) — riders sit (head and shoulders under the canopy, the helmet reads). Variants: `trainer` = the
  white two-seat tandem trainer, red nose and fin, one long canopy, no missiles; `queen` = the stripped hangar queen: bare metal
  with primer-green panels, missing panels showing dark gaps, no missiles, `chain: true` = a chain from the nose wheel to a ring in
  the ground. Example: `{ "type": "vehicle", "id": "f1", "kind": "fighter", "x": 980, "y": 740, "s": 1.2, "run": [[0, 4]], "canopy":
  [[0.3, 0], [2.2, 1]] }` + actor `{ "who": "you@helmet", "ride": "f1", "seat": "pilot" }`.
- **Airliner extras (VEH `jet`, all off by default — the old look is unchanged)**: `faces: true | [[t0, t1]]` (a grey dead face
  pressed in every cabin window, mouths working, hands on the glass), `cockpit: true` (a lit cockpit behind the glass; glass 0.3
  and the side shade open unless set) + riders `ride: "<jet id>"`, seat `cockpit` (behind the windscreen) or **`cockpit2`** (sitting,
  in the side window: Ada in the right seat), `engineFire: [[t0, t1]]` (flames + a soft black smoke trail from the near engine),
  `breakup: t | { at, roll? (40°) }` (the far wing folds up over the fuselage and tears away, debris burst, a fireball and smoke,
  the airframe rolls; add `tilt` / `moves` for the fall). Shot down = OBJ `missile` arriving at the jet at t + `breakup: t` +
  `engineFire: [[t, end]]`. (The old jet still draws its ground shadow line with `gear: false`: frame it out in sky shots.)
- **OBJ `missile`** `{ type: "missile", from: [x, y], to: [x, y], at, dur? (1.2), s? (px per unit, 0.5), ease? ("in"), trail? (s it
  lingers, 4), boom?: false, front?: true }` — the white missile (205 units ≈ 3.7 m) with a bright motor flame, a soft puffy white
  smoke trail that lingers and fades, and on arrival a flash, a fireball, a star burst and a smoke ball (cartoon, no gore).
- **Crash truck** `kind: "crash_truck"` `{ color? (#d9df3a lower), upper? (#f2f2ee), axe?: false, beacon, siren: [[t0, t1]], lights,
  run, moves }` — the ARFF crash tender, 6 × 6, 690 × 216 units ≈ 12 m: big windscreen cab (glass 0.3, lit interior), roll-shutter
  lockers, ladder on the roof, roof water cannon, a red fire axe in its side bracket (`axe: false` = the empty bracket), rear brass
  tap, amber + red roof lights (`beacon`), siren sound rings. Seats `driver`, `passenger`, `middle` (heads in the cab windows).
- **Bowser** `kind: "bowser"` `{ color? (cab, #2f5fa0), tank? (#e3e6ea) }` — the aircraft fuel lorry, 580 × 196 units ≈ 10 m: cab +
  long silver-white cylindrical tank with baffle lines, manholes, a walkway rail, rear ladder and the hose reel cabinet. Seat `driver`.
- **Tug** `kind: "tug"` `{ bar?: true }` — a small low yellow electric tow tractor (180 units long, roll bar), open seat `driver` (drawn
  in front). `bar: true` = the tow bar back to its eye at rig `[-268, -14]`. **Towing**: give the towed fighter `tow: "<tug id>"` — its
  nose wheel follows the bar's eye every frame (its own `x` / `moves` are ignored); move only the tug.
- **OBJ `cablecar`** `{ type: "cablecar", id, cable: [[x0, y0], [x1, y1]], u? (0..1) | moves: [{ at, dur, u, ease? }], s? (1), color?
  (#c8322a), lit?: true, door: [[t, 0..1]], sway? (deg, 2.5), z? }` — the track rope + a thin haul rope across the frame, a carriage
  on four sheaves (follows the cable's slope), the hanger arm and a boxy red cabin (192 × 158 units ≈ 2.8 m: big windows, sliding
  side door with its own window that runs over the right window, bumper skirt, roof housing, grab rails); it hangs plumb and swings
  (more when it starts / stops); `lit` = a warm interior and a soft glow. **Riders**: `ride: "<id>"`, seat `in` / `in2` (standing
  inside, behind the glass; the interior is a back layer) or `door` (standing in the open doorway, drawn in front: open `door` first).
- **Crowd `blast`** (the afterburner mass kill — crowd `kill` drops members where they stand, so this is new): `blast: { at, from:
  [x, y] (the nozzle), dir: -1 | 1 (the way they are thrown), wall: x (they pile up there), dur? (2: the blast front's sweep, nearest
  first), n | frac?, flight? (0.7 s), lift? (60 units), style? }` — each member is lifted off its feet, tumbles along an arc, slams
  into the wall line (a dry puff), slides down it, keels over and lies still with closed eyes, a dust puff at its feet. Pair it with
  the fighter's `ab` from the same t; the wall = the plate's concrete blast wall. Example: crowd `{ kind: "zombie", mix: "airport",
  n: 22, area: [260, 690, 920, 820], face: 1, blast: { at: 0.9, from: [1010, 620], dir: -1, wall: 120, dur: 1.6 } }`.
- **Sliding hangar doors** — the plate's own painted leaves (owner rule: never a guessed box): measure each leaf into
  `plates_meta[plate].doors[name] = { kind: "slide", quad: [tl, tr, br, bl] (the closed leaf), dir: -1 | 1 (slides toward the quad's
  left / right edge), travel?: 0.96 (of its width), inside?: colour }` and name it in the shot: `{ type: "slidedoor", door: "hangar_l",
  open: [[t, 0..1]] }` (+ one for `hangar_r` = the pair sliding apart). The painted leaf slides, opaque, along its top / bottom edges'
  line (perspective kept), the opening shows `inside` (or `insidePlate`), sorted with the actors at the leaf's foot (people inside
  the hangar stay behind it). `validate.mjs` checks the door is a measured `slide`. Without a painted door: `doors { x, y, w, h, open,
  opaque: true }` = two steel leaves (the old glass `doors` unchanged).

**Engine pass (H2-E019, 2026-10-30 — CEO, Lumen Towers):** test shots `episodes/H2-E019_ceo_zombie/h2/_demo/items_demo.json`
(cast `items_demo_cast.json`, stills `items_contact_*.jpg`, `items_skybridge_moments.png`).
- **Hair**: `swept_crop` (women's set v2 — Mara: short cropped cut, a long side-swept fringe over the forehead falling across one
  brow, the sides clipped close, a tapered nape; in the catalog / init / sheets lists), `spiky` (men's short hair standing up in sharp
  tufts — Jun, `color` "#2f6fd6"), `wispy` (old man: bald crown, ragged flyaway tufts round the sides / back — a U from behind —, three
  strands floating on top — Otto, white).
- **Face**: `brows` (thick bushy eyebrows, `color` default white; they ride up for wide / blank eyes, down for squint / tired, and shift
  with the gaze — no extra keys), `earring` (a small gold hoop on the ear just behind the jaw line, both ears in front / back view; works
  over a `beard`; `color` #d4a017), `freckles` (dots on the cheeks, `color` #b8794a). New generic facewear fields: `strokeW` (outline
  width, 0 = none), `init(path, entry, F)`, `frame(path, entry, F, view, ex, gz)`.
- **Headwear** `bellhop_cap` (small round flat-topped pillbox sitting tilted on the crown, darker band — `band` overrides #8a6a12 —, a
  shine, a thin chin strap; `color` #d4a52a).
- **Body**: `secateurs_cord` (red-handled secateurs hanging blade-down on a thin cord on the chest; `color` = handles, `cord`; back view
  = the cord only), `hood_down` (a hoodie's hood bunched behind the neck: side lump, front two folds, back the hood on the upper back;
  `color`; list it AFTER the white `jacket` that makes the hoodie).
- **Props**: `fountain_pen` (slim silver pen across the fist, dark nib forward). To make it flash: `{ type: "fountain_pen", glint: true }`
  flashes whenever the pen's on-screen angle sweeps through the sun angle `sun` (deg, default −40 = nib up-forward) — any arm move or a
  `propTo: { rot, dur }` turn that crosses it gives a flash, i.e. "it flashes every time it turns"; `glint: [t, …]` = a 0.45 s flash at
  those shot times; for a big flash in a wide shot add the stage `glint` object with `follow: "<actor>"` (new: it rides that actor's
  hand; `from: "head"`, `dx`, `dy`). `award_block` (clear glass award gripped by one end, swung like a club — `throw_wind` → `slap_down`;
  `cracked: true` = a crack straight through). `cake` (white iced cake on a silver board, a plain square logo plate on top, no letters;
  `slices: n` = cut into n pieces (n ≥ 8: two rows), `left: k` = pieces still there (default two thirds: some taken — the board and the
  sponge cut faces show); on a table: objects `{ type: "prop", prop: "cake", slices: 16, left: 16, x, y (the table top), scale ≈ the
  figures' s }`). `pitchfork` (carried upright like `crook` / `oar`, foot on the floor; CARRY arm [11, −46]). `sports_bag` (navy holdall
  hanging from the hand by its handles; `back: true` = strapped on the back, hands free; `open: true` = burst open, watches in the mouth —
  as a stage `prop` on the tarmac next to a `spill`).
- **Species** (cast entries `{ kind: "animal", species: "rat" | "rook" }`): `rat` (small dark quadruped with a long thin tail trailing on
  the ground: a figure is ≈ 6–7 rats long; poses stand / graze (sniffing) / alert / lie, gaits walk / trot / run (the scurry); a pack =
  animal crowd `{ kind: "animal", who: "rat", n, area, behavior: "move", go: { to, dur ≈ 1–1.6, gait: "run" }, stagger, scale }` — crowd
  `scale` multiplies the plate's figure scale, so ≈ 0.85 keeps rats rat-sized), `rook` (black crow, heavy grey beak with the pale bare
  face; bird poses / cycles; a flock bursting off trees = `behavior: "perch"` then a phase `{ at, behavior: "move", go: { to: [x, high],
  dur, gait: "fly", spread } }`, `stagger` 0.5).
- **W01 dead** (look rule: bare figures, one garment colour): `zo_valet`, `zo_cook`, `zo_guest_gown` / `_blue` / `_pink`, `zo_hotel_staff`
  / `_teal`, `zo_office_shirt` / `_b` (shirtsleeves + loosened tie), `zo_crane` (the dead buyer: silver hair, white shirtsleeves — not in
  any mix), `zo_city_hoodie` / `_parka` / `_tee` / `_dress`; mixes `hotel`, `office`, `city` (W01 `note_vellmouth`).
- **Vehicle** `minibus` (the hotel's white airport minibus, plain, high roof, 390 × 156 units): every vehicle field + `door: [[t, 0..1]]`
  slides the SIDE door back along its rail (open = dark doorway with a step). Seats `driver`, `front`, `s1`..`s6` (seated, front → back),
  `a1` (aisle), `door` (standing in the open doorway, drawn in front), `floor` (lying flat inside, hidden under the windows).
- **Object `skybridge`** (Day-30 mass kill): `{ type: "skybridge", a: [x, y], b: [x, y] (the floor line's two ends at the tower faces), h
  (tube height px: ≈ 30–70 in the wide exterior, 200–300 close), packed: 0..1 | [[t, v]] (the dead inside — two rows of dark reaching
  silhouettes), seed, lit (default true: warm interior + ceiling lights), tear: [[t0, 0], [t1, 1]] (crack + sparks + puff + falling
  glass at `a`, a torn stub stays on tower A; the tube swings down hanging from `b`, the dead slide to the free end, a damped wobble),
  swing (deg, 82), fall: [[t0, 0], [t1, 1]] (drops, accelerating), ground: y (the landing line: cut below it, a dust / glass burst where
  the free end hits, then the top topples and the tube slams down flat and crushed — `lie: false` keeps it standing), drop (px fallen
  without a ground: 1400), color, glass }`. Sorted behind the actors. A plate that already paints the bridge keeps it after the tear —
  pair the tear with a `plate_fade` to a twin plate without the bridge (or ask for a gap plate).
- **Object `handcart`** (a two-wheeled wooden cart with a blue water barrel; an object, sorted with the actors): static `{ type: "handcart",
  x, y, s?, face?, barrel?: false, color?, drop?: [[t, 0..1]] (1 = resting on its handle tips — the static default; 0 = held level) }`;
  pulled `{ type: "handcart", actor: "otto", pull: true, hand?: 1, drop?: [[t0, 0], [t1, 1]] }` — the grip follows the actor's hand, the
  cart trails behind it at the actor's scale and the wheels turn; give the puller `hands: [null, [-12, -50]]` (arm back, facing away
  from the cart) and walk it; `drop` = let go: the cart stops where it was at t0 and the handles fall (end the `hands` then).
- **Object `spill`**: `{ type: "spill", x, y (the bag's mouth on the ground), t (burst time), n (14), spread (px, 240), dir? (−1 | 1),
  s?, glints?: false, seed, color? }` — gold watches hop out, skid and spin to a stop over 0.5–1.1 s, then twinkle now and then.
- **Gait `limp`** (H2-E022, human): `go: { to, gait: "limp" }` (speed 50 px/s default) — the hurt leg (leg 0) swings short and stiff,
  the body dips and sways while it bears weight, the good leg takes the long step, one arm out for balance. Use it for a sprained ankle.

### H2-E022 rev 2 — flight feel, aircraft art, pilot's-eye shots (owner 2026-10-31)

Owner on the first cut: "the planes don't feel like they are flying", "the black bar under the plane", "the missile shot makes
no sense for distance and angle", "too simple, not cinematic". Rules for every flying shot from now on:
- **Air moves past**: every in-flight shot gets `airflow` (behind: `{ type: "airflow", dir, speed, wisps, streaks, alpha,
  area }`; in front: `front: true`, a few streaks + `puffs: 1` = a near cloud bank sweeping over the plane). `dir` = the way
  the air streams: -1 (left) when the aircraft flies right, 1 when it flies left. Close shots 2000–3200 px/s, wide 700–1500.
- **The aircraft floats**: `fly: true | { bob, surge, pitch, rate }` on a fighter / jet vehicle (riders follow). Bank with `tilt`.
- **Parallax camera**: move the camera with the aircraft (`cam.keys` + the vehicle's `moves` together) so the painted sky and
  ground slide behind it.
- **Contrail** behind a distant jet: `{ type: "contrail", follow: "<vehicle id>", life, width, stretch }`.
- **Pilot's-eye chase**: plate `sky_pov_nose_dusk` (+ `h2/fg` coaming / HUD posts) with `airliner_rear` (`span` grows as you
  close in, `roll`, `fire`, `hit`, `breakup`, `lights: false`) and `missile_pov` (`from` just off the coaming, `to` the target
  engine, `size`/`far` for perspective, `curve`). Never fire a missile at a target a few metres away in side view.
- Aircraft art rev 2: fighter = short chin intake (no long dark slab), near wing / tailplane in perspective, two-tone grey,
  ventral fin, petal nozzle; missiles under the wing pylon + wing-tip rail (after a launch, later shots set `fire: [[-60, 0]]`
  so the fired one is gone). Airliner = swept near wing with flap lines, turbofan with fan face, navy cheatline + red pin line,
  grey belly, tail swoosh (no text).


## Engine pass (H2-E032 commando, 2026-11-09, agent C) — the team helicopter and its cabin

Code: `channel/h2/stage.js` block `// ---- H2-E032 engine pass C (vehicles + effects, 2026-11-09)` (+ two one-line hooks: `tractorAt` →
`VEH[kind].posAt`, `vehTilt` → `VEH[kind].pivotFor`). The small far `heli` and `air_ambulance` are unchanged. Demo:
`episodes/H2-E032_commando_zombie/h2/_demo/C_heli.json` + `C_cabin.json` on the demo stage `C_stage_ep` —
`node episodes/H2-E032_commando_zombie/h2/_demo/C_run.mjs preview --file C_heli.json --tag x` (`strip --shots <id>` = 9 samples,
`validate`). Contact sheets `_demo/C_heli*.jpg`, `C_uh_crash.jpg`, `C_cabin.jpg`.
- **`utility_heli`** `{ type: "vehicle", kind: "utility_heli", id, x, y (the SKIDS on the ground / the belly in the air), s?, face? (1 =
  nose right), color? (#3d4449 charcoal; "#4a5236" olive), moves, run, rotor: false, door, cabinLight?, hover?, lurch?, tail_strike?,
  crash?, hang?, fire?, burn?, wreck?, rope?, wash?, pad?, washColor?, searchlight?, beacon / light }` — a military utility helicopter in
  side view (≈ 15 m = 840 rig units, a person = 100): round nose with the big windscreen + chin window, cockpit door, the big sliding
  cabin door, rear window, engine deck with twin exhausts + intake grille, mast fairing, tapered boom, stabiliser, swept fin with the
  tail rotor, skids with cross tubes, a searchlight pod under the nose, the fast-rope bar over the door, rivet rows and panel seams. No
  text or markings. Reads at s 0.4 (a far shape) up to s 1.4 (a close door).
  - `door: 0..1 | [[t, 0..1]]` slides the door back along its rail; the cabin behind (a back layer) has the red night light (`cabinLight:
    "red"` default | `"white"` | `"off"`), the troop bench with red webbing, the far window, an extinguisher; the cockpit panel glows.
  - `hover: true | { bob (px, 6), rate, roll (deg, 0.8) }` = the hover float (riders and the rope move with it). `wash: true` + `pad: y`
    = the downwash on the ground under it: rippling rings, dust puffs pushed outward, grit streaks — by rotor speed and height.
  - `rope: { len (rig units, 330), sway (px, 10), at? (thrown out: the coil unrolls in 0.7 s), until?, slide: [[t, u]], slide2? }` = the
    fast rope from the bar, hanging plumb whatever the tilt, swinging in the wash. Seat `rope` (and `rope2`) rides it: `u` 0 = hands at
    the bar … 1 = at the rope's end; the rider's hands are on the rope (agent A's pose `fast_rope` is the seat default; add `{ cycle:
    "fast_rope" }` while sliding, `fast_rope_brake` at the bottom). Hand the actor back with `rideOn` and a `go` to the deck ("drops
    the last three metres rolling": `rideOn` end + `go { gait: "jump" }` + `tuck_roll`).
  - `lurch: [[t, deg]]` (− = nose up) tilts it about the rotor hub with a shudder while it swings. `tail_strike: t` = the tail rotor
    hits something: a spray of sparks + blade bits flying off (world space, gravity), the tail rotor gone (a smoking stub), the body
    thrashing. `crash: { t, land: [x, y], slide?: [x, y], fall? (0.55), slideDur? (1.5), hang? (deg), edge? (stage x) }` = it drops onto
    `land` (accelerating), bounces, the skids splay flat, it slides to `slide` with sparks spraying back from the skid shoes and
    scrape marks, the rotor dies in ~1.5 s with two blades bent; then the tail drops `hang` degrees over the edge (hinge = `edge` or
    the rear skid end) with a heavy wobble. Riders move with all of it. `hang: deg` alone = already hanging (later shots).
  - `fire: [[t0, t1]]` = flames run along the belly from the tail end to the nose, a fire glow, black smoke columns rising and drifting;
    `burn: true | [[t0, t1]]` = the whole machine burning (bigger flames up the side, heavy smoke). `wreck: true` = the burned shell
    (soot, blistered ash patches, rust-brown heat streaks, glass gone with jagged teeth, the door gone, bent drooping blades, no tail
    rotor, embers glowing, a thin pale smoulder) — pair with `hang` for the Day 0 wreck over the roof edge.
  - `searchlight: true | [[t0, t1]] | { on, aim: [x, y] | [[t, x, y]] }` = a beam from the nose pod to the aim point + a pool of light.
  - Seats: `pilot` / `copilot` (sitting behind the glass), `cabin1..3` (on the troop bench, through the open door), `door` / `door2`
    (standing in the doorway), `sill` / `sill2` (sitting on the sill, legs out over the skid: drawn in front), `rope` / `rope2`.
  - Recipe Day 0 (`uh_crash`): on the pad, `moves` up 180 px, `lurch: [[0.6, 0], [1.2, -12], [1.8, 9], [2.2, 14]]`, `tail_strike: 2.0`,
    `crash: { t: 2.3, land, slide, hang: 16 }`, `fire: [[4.6, 99]]`, `fx.shake` at the impact (a big world event); sfx: a metal scream
    at the strike, a slam + scrape, then a fire roar. The rookie lunging at the pilot inside = two riders (`cabin1` → a copy at `copilot`).
- **`heli_cabin`** `{ type: "vehicle", kind: "heli_cabin", id, x? (960), y? (auto), s? (auto: fills the frame width), door?: 0..1 | [[t,
  0..1]] (the far door: 1 = open, default), cabinLight?, run? (vibration, default on), bob? (px, 4), rope? }` — INSIDE the helicopter,
  looking across at the far door: quilted wall panels, the troop benches with red webbing, grab rails, the fast-rope bar and bag, the
  red dome-light wash, the ribbed floor with tie-down rings, dark near pillars and a near seat back. The door opening shows the PLATE —
  use an aerial night-city plate as the view out (the cabin bobs against it = flying). Seats `bench1..bench4` (facing the camera),
  `door` (on the sill), `near1` / `near2` (on the near side, seen from behind, drawn in front). A tablet in a lap: `tablet_ui { app:
  "cams", follow: { actor, hand, w } }` (set-pieces.md "H2-E032").
- Known limits: `utility_heli` is side view only (no head-on); the cabin seats keep the cabin's scale (a near rider is not bigger —
  use a non-riding actor with its own `s` for a big near figure); the rope rider tilts with the airframe (hover tilts are small).

## H2-E034 engine pass B1 (2026-11-12) — the private jet, the jump, the parachute

Code: stage.js block "H2-E034 engine pass B1" (VEH `bizjet`, OBJ `parachute`) + rig.js block "H2-E034 engine pass B1 (rig)" (poses).
Demo `episodes/H2-E034_ninja_zombie/h2/_demo/B1_chute.json` (sheet `_demo/B1_stage_ep/h2/preview/B1_chute/snaps/`). Sensitivity:
the jet flies ON and away; never near a building, never a crash.
- **Vehicle `bizjet`** `{ type: "vehicle", kind: "bizjet", id, x, y, s (≈ 0.3 in a sky wide: the jet ≈ 17 m), face, gear: false (in
  flight), tail? (fin colour), color?, door?: [[t, 1]] (the rear cabin door open: a dark doorway), doorLight?: true (a warm cabin glow
  spilling out of it), nav?: false, moves: [{ at, dur, to, ease: "none" }] }` — a small white business jet: slim fuselage, swept low
  wing, two engines on the rear fuselage, T-tail, a row of small oval windows; red tip light, white strobes double-flashing, a red
  beacon (always on unless `nav: false`). The cockpit / cabin interiors are plates + `cabin_pov` (agent B2).
- **The jump**: an actor (`offWalk`, `s` = the jet's `s`, `hidden` until the jump) shown at the doorway — stage point = jet `x +
  face × (−96) × s`, `y − 112 × s` at that moment (seat `door`) — `{ t, show: true }`, `go` out (`pose: "exit_dive"`, 0.3 s), then pose
  **`skydive`** (belly to the earth, back arched, arms out and bent, knees bent; side view) with a long `go` down (`ease: "in"`) and
  `resize` smaller as it falls away; the jet keeps its `moves`.
- **OBJ `parachute`** `{ follow: "<actor key>", open?: t (the sleeve streaks up out of the pack, the canopy fills from a crumple with a
  puff — nothing before), collapse?: t (on landing it loses its shape and settles beside / behind), dir?: ±1 (where it settles,
  default behind), ground?: y (where it lies), water?: true + sink?: t (it lies on the lake, then sinks with a ring), gather?: [t0, t1]
  (pulled in to a bundle at the hands), color? ("#3a3e44" dark grey), cells? (7), size? (1: span ≈ 2.5 × the figure), sway? (1),
  line? }` — a ram-air canopy seen front-on (a wide arc of cells) high over the jumper, its lines to the shoulders, two steering
  lines to the hands, swaying gently. Under it: pose **`chute_hang`** (hands up on the toggles, legs loose) → **`chute_flare`** (hands
  pulled down, legs forward) just before the feet touch → `land` → `stand`. `open: −5` = already open at the shot's start. The jumper
  descends with a `go` (`offWalk`, a fixed `s`). Wear the `@chute` variant (parachute_pack). SFX `canopy-crack-open` ("a parachute
  canopy snaps open at night, one loud cloth crack, then wind"), `canopy-collapse-water`.


## H2-E034 engine pass B2 (2026-11-12) — jet cockpit POV + cabin decompression

Code: `channel/h2/stage.js` block `H2-E034 engine pass B2`. Demo `h2/_demo/B2_flight.json` → `h2/preview/B2_flight/snaps/contact-sheet-*.jpg`.

### `cabin_pov` `style: "jet"` — a small jet's cockpit at night, the pilot's view (Day 0)
(The default `cabin_pov` = the white rail cart's windscreen frame: guide/robots.md.)
```json
{ "type": "cabin_pov", "style": "jet", "bank": [[0, 0], [3.5, -6], [6, -6]], "pitch": [[0, 0], [6, -4]], "warn": [[2.4, 6]] }
```
Fixed on screen (hud, drawn in front) over the city plate: a dark frame with two windscreen panes split by a centre post, side windows,
the glare shield with its light spill, the panel with four glowing displays (two attitude displays — sky / ground, the horizon rolls with
`bank`, moves with `pitch` — a map arc with a magenta route, engine dials), round standby dials, green / amber lamps, the master
caution (`warn: [[t0, t1]]` = it blinks red: "the control tower stopped answering"), the throttle quadrant and the two yokes. `bank: deg |
keys` also rolls the whole frame a little the other way (the world banks), `shake: [[t0, t1, px]]`, `lit` (0..1), `glare: false`, `yoke:
false`. Under it: plate `city_below_night` with a slow `cam` drift (from [960, 440, 1] to [1000, 452, 1.05]); the runway lights =
`blink_lights` points along the two runway lines (≈ (1337, 240) → (1910, 294) and (1372, 262) → (1910, 316), `pattern: "together"`, `rate`
0.7, `size` 7, colour "#fff2c0": "blink on and off, nothing is landing"); the fires = `glow { flicker: true, color: "#ff6a2a", r 46 }` on
the painted fires; cars stopped on the bridges are painted. The side cut-away `cockpit_night` is the plate for the cockpit with people.

### `decompress` — loose things sucked out of an opening (Day 0, the cabin door kicked open)
```json
{ "type": "decompress", "to": [200, 560], "at": 0.65, "area": [640, 600, 1500, 860], "n": 26, "dur": 1.4, "until": 4.4 }
```
Papers and napkins (fluttering, tumbling), glasses and cups (spinning) lift from the `area` one after another (nearest to the opening
first, over `dur`), speed up along a bowed path to the opening `to`, shrink a little and are gone through it (`out` px past it); a white
condensation fog bursts over the cabin at `at` and rushes out (`fog: false`); thin wind streaks stream into the opening until `until`
(`lines: false`). `kinds` (["paper", "napkin", "paper", "glass", "cup"], cycled), `s` (px per rig unit — the figures' scale there; the
default reads the plate ground at the area), `size` (× 1), `seed`, `front` (true). Pair: `plate_fade` cabin_night → `cabin_open_night`
(dur 0.12, the door gone), `fx.shake` 0.5 s, people grabbing seats / crouching, the wind-roar SFX (`cabin-decompression-roar`).


## Transport helicopter (kit 2026-11-23, any level) — vehicle `transport_heli`
`{ type: "vehicle", kind: "transport_heli", id, x, y (the wheels on the ground / its belly line in the air), s?, face? (1 = nose right), color?
("#4a5236" olive, "#3d4449" charcoal), moves, run (rotor spin-up / wind-down like utility_heli), rotor: false, ramp, door, hover?, cabinLight?,
beacon, lights, tilt }` — a tandem-rotor transport seen side-on (≈ 16 m = 880 units; two three-blade rotors turning opposite ways, a sponson,
two engine pods on the rear pylon, fixed wheels, a row of cabin windows, the crew door behind the cockpit).
- **`ramp: 0..1 | [[t, v], …] | { at, dur? (1.6), open? (1), close? }`** — the rear ramp lowers about its hinge under the tail until its lip
  touches the ground (open = the ridged tread face up); the cargo opening behind it shows the cabin (red night light, troop-seat webbing;
  `cabinLight: "white" | "off"`). The lip on the ground is ≈ 470 units behind the centre: stage x − face × s × 470.
- **`door: 0..1 | [[t, v], …]`** — the crew door opens dark. `hover: true | { bob, rate, roll }` — a gentle bob and roll in the air.
- **Seats**: `pilot` / `copilot` (behind the cockpit glass), `cabin1` … `cabin4` (troop seats, heads in the windows), `door` (in the crew door),
  `ramp` / `ramp2` (standing ON the ramp, up / low end — they follow it as it lowers; drawn in front). Walk people off with a `go` from the
  ramp lip once it is down.
Demo `episodes/H2-E018_teacher_zombie/h2/_demo/kit42_heli.json` (KH_ramp / KH_hover / KH_zoom).

## H2-E040 items: the night drop, the heavy helicopter in 3-D (engine pass A, 2026-11-25)
Code: `channel/h2/src/stage/99t_e040a_heli.js` (`tandem_heli`), `99t_e040a_air.js` (`canopy_pov`, `canopy_snag`, parachute `cut`, look `nvg`);
foley `H2Stage.E040A.events` (set-pieces.md "H2-E040 items"). No motion level: every piece is a new name / an opt-in key. Demo
`episodes/H2-E040_navy-seal_citadel_zombie/h2/_engine_A/e040A_gen.mjs` → `e040A_demo.json` (stage episode `_engine_A/stage_ep/`; shots `D_*`, `H_*`).

### `tandem_heli` — the big grey twin-rotor transport, in 3-D in the plate's perspective
`{ type: "tandem_heli", id, x, y (the GROUND point under it), s? (the figure scale there; default the plate's), alt?: m | [[t, m]] (the wheels
above that ground), moves?: [{ at, dur?, to: [x, y], ease? }] (the ground point travels), yaw?: deg | [[t, deg]] (0 = nose to screen right,
90 = nose at the camera, 180 = left, −90 = away; none = the way it moves, else `face` ±1), pitch? / roll?: deg | keys (added), hover?: true |
{ bob, rate } (a bob above 0.5 m — automatic above 28 rig units), color? ("#5f666b"), rotor?: false (stopped) | run?: [[t0, t1]] (spin-up 4 s,
wind-down 8 s; none = turning all shot), ramp?: 0..1 | [[t, v]] | { at, dur? (2.2), open? (1), close? }, door?: 0..1 | [[t, v]] (crew door, right
front), cabinLight?: "red" | "white" (the windows lit, the hold's inside tinted; default dark), beacon? (false), lights?: [[t0, t1]] (landing
lights: cones on the ground), wash?: true | { r? (m, 17), dust? } , overload?: { at, dur? }, smoke?: true | [[t0, t1]], fall?: { at, dur? (3.2),
spin? (1.6 turns), dir? (±1), to?: [x, y], blast?: true, size? (px) }, crash?: { at, wall?: [x, y], tip? (deg, 62), dur? (1.25), to?: [x, y],
side? (±1), explode?: true, size? (px, 300 × s), fire?: { line | paths, from?, at?, speed? (180), width? (2.4), h? }, burn? (s, 40) }, wreck?: true
| { side? (±1; default the side away from the camera down, so the roof / windows face the lens), pitch?, smoke?: true, fire?: true }, dyn?: false
(no automatic nose-down / bank from the ground track), z? }`
- ≈ 16 m long (15.5 m fuselage = 860 rig units), the rotor discs 17 m across; the rounded fuselage, the cockpit glass (windscreen, eyebrow,
  side and chin panes), the forward pylon hump, the tall aft pylon with an engine pod on each side, sponsons, four wheels. Lit by the
  motion-24 shading (flat faces, ink silhouettes). The ground under it keeps a soft shadow that fades with height.
- **Flight**: write the ground point's `moves` + `alt` keys; the nose follows the move it is on (blended over 1.8 s across moves) and pitches
  nose-down to speed up / up to brake, banking in turns. A far one (over the sea, over the city): a ground point just under the horizon +
  `s` small (0.1–0.3) — `alt` lifts it from there (keep `alt` modest: 20 m at s 0.16 is already a third of the frame up).
- **Rotors**: two blurred discs (front clockwise, rear the other way) with three blade streaks each; spinning down they slow to drooping
  blades; `overload` cones them up, adds a nose-down wobble and black exhaust (the climb is the planner's: slow `alt` keys).
- **Ramp + hold**: the ramp lowers about its hinge until its lip is on the ground (ridged tread up); the hold's inside (troop-seat webbing,
  a floor) shows through the open back; riders sit / stand between the inside and the outer skin. Seats (actor `ride: "<id>", seat`): `pilot` /
  `copilot` (behind the glass) · `door` (standing in the crew door) · `cabL1`…`cabL5` / `cabR1`…`cabR5` (troop seats along the left / right
  wall, facing in: front / back sitting views when the camera sees the side, profiles when it sees the tail) · `aisle1`…`aisle6` (standing,
  packed) · `ramp` / `ramp2` (on the ramp, drawn in front). Riders tilt with the airframe.
- **Step `board: "<heli id>" | { heli, seat?, dur?, gait?, speed? (150 rig units/s) }`** — the actor walks to the ramp lip (the walk's `dur`
  from the distance, or `dur`), up the ramp and along the hold into the seat (a free one, the hold filling from the front, when none is
  given), then sits / stands there. Write one per person, staggered (a line of refugees up the ramp). Getting OFF: `rideOn` ends + a `go`
  from the lip (`H2Stage.E040H.lip(o, t)` gives it).
- **Wash** (below 28 m): dust rings rolling out on the ground, grit streaks, figures within ≈ 1.6 × `r` lean into it (a flutter; riders and
  bodies down are left alone), every `tent` object near it gets `shake` windows while the wash blows.
- **`crash`** (Day 30): from `at` the tail strikes the wall top at `wall` (sparks, scraped dust), it tips back (`tip`°, tail down), swings
  (`side`) and drops in `dur` onto its side at `to`; then an `explosion` (motion-45 look) where it lands, three `fire`s on the wreck burning for
  `burn` s, and `fire.line` / `fire.paths` = a `path_fire` that runs the fuel through the tent rows (a crowd `kill: { fire: "<id>_fuel" }` works
  on it). The wreck stays (rotors broken, no wash). Frame it WIDE (owner rule), the wall top's screen point as `wall`.
- **`fall`** (Day 25 "drops out of the sky"): spinning (`spin` turns), nose down, a smoke + fire trail left in the air behind it (puffs that
  grow and drift with `wind`), a distant `explosion` + column where it hits. `smoke` alone = an engine on fire (the trail only).
- **`wreck`** (Day 27 crash site): lying on its side, broken blades, the ramp still opens the hold (`ramp: 1`); `pilot` seat behind the
  glass; `smoke` / `fire` on the engines. Pair a dark hold = the plate's empty street + this; if the plate agent painted the wreck, use
  `hinge` / measured openings instead.
- Not done: the rotor wash does not move hair / coats separately (the lean only); no crew chief at the door gun; the occluder routing of
  the motion-24 vehicles (a near plate cut-out in front of the airframe) is not wired — put it on the far side of painted things.

### The night drop: `canopy_pov`, parachute `cut`, `canopy_snag`, far bridges blowing
- **`canopy_pov`** `{ type: "canopy_pov", at?, until?, color? ("#2c3136"), cells? (9), edge? (px, 120: the leading edge's height in the
  middle), sway? (1), bank?: deg | [[t, deg]] (a turn: everything tilts, the inside toggle pulled), flare?: [[t0, t1]] (both toggles down to the
  waist, the leading edge lifts), hands?: false, glove?, sleeve?, rim? ("#ffb46a": the city glow on its underside; null = none), lines? }` —
  frame-fixed (in front): the underside of your square dark canopy across the top of the frame (cell ribs, open cell mouths along the leading
  edge), suspension lines to the four risers, your fists on the toggles in the bottom corners. Under it: the city plate (`city_drop_night`)
  with a slow `cam` drift. Keep the [WIDE]'s far things (the floodlit citadel, the bridges) below `edge`.
- **Bridges blowing far away**: small `explosion`s on the painted bridges, `look45: true, size: 40–55, shake: false, flash: false, blast:
  false, debris: 3–4, smoke: 8`, staggered 0.9–1.2 s apart along the river (demo `D_pov`).
- **Landing run-out** (Day 0 "hits the gravel running"): parachute `{ follow, open: -5 }` + the jumper (`offWalk`, `s` fixed) `chute_hang` →
  a `go` down (`ease: "in"`) → `chute_flare` 0.4 s before touchdown → a short `go` with `gait: "run"` (0.6 s) → the knife pose; then
  **parachute `cut: t`** — cut away: from `t` the lines go slack, the canopy crumples and the wind takes it up and away, tumbling, gone by t +
  2.2 (`cutDir` ±1: the wind's side; default behind the jumper). The other four canopies = more `parachute`s on actors coming down behind
  (`collapse` when they land). Demo `D_land`.
- **`canopy_snag`** `{ type: "canopy_snag", x, y (the hook: the streetlight's arm), s?, color? ("#f1f1ec" white), size? (1 ≈ 3.6 m wide),
  drop? (m, 2.6), sway? (1), wind? (±1: leans), lines?: false, len? (m, 4.5), to?: "<actor key>" (the lines run to that actor's shoulders:
  still clipped on), cut?: t (the lines cut: they shorten and swing free) }` — a deflated canopy draped over the arm by its middle, the halves
  hanging in scalloped cell lobes, fold panels, a ragged hem, swinging; the lines in a bundle below. Sorted by depth at its hem. Demo `D_snag`.

### Night vision: stage `look: "nvg"`
`stage.look: "nvg"` (+ `stage.nvg: { … }` = any `nvg_view` key: `tubes`, `r`, `gap`, `grain`, `bloom`, `tint`, `at`, `until`) puts an
`nvg_view` on the shot (green phosphor over the whole picture, grain, the tube vignette, bright muzzle flashes bloom). Use it on the Day 35 /
Day 41 POV shots; the actor's helmet NVG flipped down = the `nvg_flip` step (cast-items.md). Demo `W_nvg`.

## H2-E041 items — the cabin (engine pass A, 2026-12-01)
Code: `channel/h2/src/rig/99zj_e041a_cabin.js` (poses, cycles, props, body item), `src/stage/99zj_e041a_0carts.js` (meal carts),
`99zj_e041a_1turb.js` (turbulence + cabin crowd states), `99zj_e041a_2kit.js` (the cabin kit objects), `99zj_e041a_3smoke.js` (smoke-crawl
steps), `99zj_e041a_9events.js` (foley `H2Stage.E041A.events` → groups in `pipeline/foley-kit.mjs`, event name = group name). No motion
level: every piece is a new name / an opt-in key. Interiors are side-on cut-aways, NOSE LEFT (forward = −x). Demos:
`episodes/H2-E041_flight-attendant_zombie/h2/_engine_A/` — `e041A_gen.mjs` → `e041A_demo.json` (test plates: poses, carts, turbulence),
`e041A_gen2.mjs` → `e041A_kit.json` (the REAL `fwd_cutaway_warm` + the kit + the smoke crawl); stage episode `_engine_A/stage_ep/`.
**A two-deck cut-away has no perspective in its ground line**: give the shot `stage.horizon: <the deck floor − 0.75 × a figure>` (or
plates_meta `horizon`) so carts / bins / crowd-push pieces stand side-on on that deck; put things on the deck's floor line (`y` = the deck,
crowds `ground: "<deck id>"` from plates_meta `grounds`), never the frame's floor.

### Meal carts — furniture kinds `meal_cart`, `meal_cart_half`, `overhead_bin`
The motion-46 furniture box model (`{ type: "furniture", id, kind, x, y, yaw? (0 = side-on, 90 = end-on) … }`): every furniture key works
(`lay`, `tilt`, `stack` + `dx`/`dy`, `moves[]` with `by` / `drag`, `skid`, `shake`, `topple { at, dir, dur }`, assault `pieces`, crowd push
`pushable`, `obstacle: true` = climbed over with `cross` / `climb`). A steel cart (0.8 × 0.3 × 1.03 m): drawer fronts + latch on each end,
four casters, a red brake + green release pedal at each foot. `overhead_bin` = a bin torn off its rail (the Day 21 wall).
- **`brake`?: true | false | [[t, 0 | 1]]** on a cart (default ON; off by itself while a `moves` entry runs) — shown on the pedals; an
  `assault` hit skids a braked cart about a third (a squeal), a free one three times as far (a rattle).
- **Step `brake_cart: { obj, on? (true), stop? (true), walk? (true), after? }`** — he walks to the cart's end, the heel stamps the pedal
  (poses `cart_stamp_up` → `cart_stamp`, a clack). `stop`: a cart rolling LOOSE (a `moves` entry without `by`, `ease: "none"`) stops dead.
- **Step `roll_cart: { obj, to: [x, y], dur?, drag?, with?, brake? (true), after? }`** — brake off, pushes (or `drag`s) it to `to`, brake
  on: the GATE cart that rolls aside and locks back.
- **Step `pinned: { between: ["<cart>", "<cart>"], free: t, by?, out? }`** — the victim squeezed upright between two carts (`cart_pinned`)
  until they are dragged apart (write the carts' `moves`); at `free` the helper hauls her out.
- **`cart_chain { cart, to: [x, y] (the seat leg), at?, by? (kneels and wraps it), slack? (8), lock? (true), color? }`** — a chain cart → seat
  leg, sagging, taut when shoved; it caps the cart's skid at `slack`.
- **`cargo_net { quad: [tl, tr, br, bl], at?, dur? (0.9), mesh? (30), sag?, color?, hooks?, hits?: [t…], bulge?, push? ([-1, 0]), floor? }`**
  — webbing lashed across a barricade, unrolled from the top at `at`, bulging when the dead shove from behind.
- Tipping carts (Day 17) = `topple`; climbing over a cart wall = `cross { obstacle: "<cart id>" }` on a cart with `obstacle: true` (the whole
  heap it stands in is one obstacle, in profile).

### Turbulence — `stage.turbulence` + the cabin crowd states
- **`stage.turbulence { from?, to?, amp? (0.6), roll? (deg), heave? (px), drops?: [t | { t, g?, dur? }], lurch?: [{ t, dir? (−1 = toward the
  nose), g?, dur? }], ceiling?: y, cam?: false, cast?: false, seed? }`** — a big world event: the camera rolls and heaves, each drop sinks it
  and slams back, each lurch pitches everything toward `dir` (braking / the crash stop). The cast reacts by itself: seated figures sway and
  lift on a drop (a `lap_belt` holds them to a third), standing ones sway / hop / stagger (actor `turb: false` = none).
- **Step `thrown: { to?: "ceiling", ceil?, drift?, land? ("all_fours"), rise? (1.1; false = stays down), hang? }`** — thrown UP against the
  ceiling on a drop (`thrown_up` → `ceiling_flat`), down in a heap, up on hands and knees. Time it on a `drops` entry.
- Crowd phases: **`tumble { ceil, drops?, drift?, walls?, rise? }`** (the dead flung against the ceiling like laundry, heaped, getting up),
  **`luggage { dir?, dist?, dur?, stop?: x, spin? }`** (thrown down the aisle lying, piled against `stop`), **`seated { pose?, belted? }`**,
  **`seat_drop { spread? (0.3), side?, duck? }`** ("forty people drop into their seats as if you'd pulled a string"), **`brace { spread?,
  mix? }`** (the brace position, all at once). **`seats: [[x, y], …]`** on the crowd or the phase = member k sits in seat k (the hip's
  floor point — measure the painted seats), else where it stands.
- **`loose_items { items?: [{ kind: "cup" | "bottle" | "bag" | "tray" | "pillow" | "book" | "can", x, y }], area? + n?, ceil?, floor?, seed? }`**
  — loose things that fly up with every drop and slide with every lurch.

### Cabin acting — poses, cycles, props, body item (rig)
Poses (side view): `brace_seat`, `brace_seat_fwd`, `sit_belt_grip`, `sleep_seat` (+ body `blanket` = under a blanket), `sick_bag`,
`handset_talk`, `vest_over_head` → `vest_tie` (then step `wear: "lifejacket"`), `cart_stamp_up` / `cart_stamp`, `cart_pinned`, `seat_grab`,
`thrown_up`, `ceiling_flat`, `cpr_up` / `cpr_down`, `defib_pads`, `defib_clear`, `crawl_grab`, `crawl_axe_wind` / `crawl_axe`,
`pull_down_reach` / `pull_down`, `supine_bar_block` (on the back, a haft across under a jaw: prop `{ type: "crash_axe", rot: 90 }`),
`ext_shield` (the extinguisher across the face, teeth on steel). Cycles: **`cpr`** (step `{ t, cycle: { name: "cpr", rate: 1.8 } }`, the
kneeler's hip ≈ 30 units short of the chest of a `lie_back` body), `seat_sway`. Props: **`crash_axe`** (short, yellow insulated handle — a
hand weapon, fight matrix `bar` 22: strike `pose: "auto"` works; jab it in a narrow passage with the `bar_*` thrusts), **`pike_pole`**,
**`knife_pole`** (two-hand thrusting poles in the `pole` family: `fend` / `pin` / `pole_hold_off` / strike `pose: "auto"` — "the pole holds
one while you take the other"), `sick_bag`, `defib_case { open? }`, `life_vest`, `handset`. Body item **`lap_belt { color?, always? }`** (a
seat belt across the lap, drawn when the figure sits). The extinguisher as a club = the motion-32 kit (`ext_ram`, `ext_smash`, `ext_hook`,
strike `pose: "auto"`).

### The cabin kit — objects `cabin_lights`, `blinds`, `interphone`, `defib`, `ext_bracket`, `floor_hatch`, `bunk_curtain`, `cockpit_levers`, `slide_window`, `rope_reel`
- **`cabin_lights { plate (the twin: night / dark), at, rows?: [[x0, x1], …] | n? (8) + span?, band?: [y0, y1] (one deck, ceiling → floor),
  every? (0.35), dir? (1 = nose → tail, −1), fade? (0.12), flicker? (true), out? (t: back on, last out first on) }`** — the cabin lights
  switched off ROW BY ROW over a twin plate (hard row edges, a short flicker first; plate cut-outs get the twin too). preview / build /
  smoke ship the twin. The window rows seen from OUTSIDE belong to the exterior pass (its own field).
- **`blinds { windows? (default plates_meta `windows`: [[x0, y0, x1, y1], …]), at, every? (0.12), dir?, close? (1), up? (t), color? }`** —
  window blinds pulled down along a row, one after another (and raised again at `up`).
- **`interphone { x, y (the wall cradle), by?, hand? (1), color?, coil? (14), chime?: [t…] }`** — the crew handset in its cradle; while
  `by` holds prop `handset` (write the steps `{ t, prop: "handset", pose: "handset_talk" }` … `{ t, prop: null }`) a curled cord runs from
  the cradle to his hand. `chime` = PA chimes.
- **`defib { x, y (floor point of the case), body? (the actor on the floor), chest?: [x, y], open? (t), pads? (t), shock?: [t…], side?,
  color?, s? }`** — the AED open on the floor: lid with a screen and a pulse trace, a red shock button blinking while charged, two cables
  to two pads on the chest; each shock = a flash + the body jolts (written on `body`). Pair with `cpr` / `defib_pads` / `defib_clear`.
- **`ext_bracket { x, y (the bottom of the bottle on the wall), by?, rip? (t), after? ("ext_guard"), color?, s? }`** — the extinguisher in
  its wall bracket; at `rip` `by` tears it off (`raise_hand` → prop `fire_extinguisher` + `ext_lift` → `after`), the strap swings empty.
- **`floor_hatch { id, x, y (the deck line), w?, open?: [[t, 0..1]], hinge? (−1 = the lid hinges at its left edge), depth?, panel? (t),
  bolts?: [t…], straps? (t), s? }`** — the square floor hatch in a side-on deck: the lid swings up, the dark shaft shows; a steel panel laid
  over it, bolts driven in one by one, two cargo straps ratcheted across (Day 15). **Step `drop_through: { hatch, to: [x, y] (the landing on
  the deck below), dur? (0.42), after? }`** — walks to it, crouches (`wo_crouch`), drops (`slide_drop`) and lands (`wo_land`).
- **`bunk_curtain { x0, x1, y0 (rail), y1 (hem), open?: [[t, 0..1]] (drawn aside to x1), rip? (t: torn off its hooks from the x0 end),
  color?, folds? }`** — the crew-rest bunk curtain.
- **`cockpit_levers { x, y (top of the pedestal), throttle?: [[t, 0..1]] (idle → full forward), brake?: [[t, 0 | 1]] (parking brake,
  1 = set), face? (−1), n? (2), s? }`** — throttles + the parking-brake handle, side-on (give `s` ≈ 2–3 on a close cockpit plate).
- **`slide_window { quad: [tl, tr, br, bl] (the painted side window), open?: [[t, 0..1]], dir? (1 = slides toward the tail), sky?,
  color? }`** — the cockpit's sliding side window (fix 2026-12-03: the pane slides into the wall's pocket — only the part still inside the
  frame is drawn, the slid-out part no longer floats over the wall as an empty grey box); **`rope_reel { x, y (under the ceiling), to: [x, y] | "<actor>" (his hand), pay?: [[t,
  0..1]], color?, s? }`** — the escape-rope reel above it and the rope paying out.

### Smoke crawl (Day 47) — `room_smoke` + new steps
The smoke is the motion-45 **`room_smoke`** (blasts-smoke.md: a layer from the ceiling down, drawn over the figures; people above the edge
cover / crouch / cough) — give it a `box` as wide as the corridor; crawl with gait `low_crawl` (a prop stays in hand 1: the axe). New steps
on the crawler:
- **`crawl_sweep: { target, finish? (t + 1.1; false = legs only), head? (84: units from its feet to its head), after?, puff? (true) }`** —
  both hands take the ankles (`crawl_grab`), the dead goes down on its back at t, he comes up on his knees, shuffles up beside its head
  (`crawl_axe_wind`) and the axe comes down (`crawl_axe`) at `finish`: a dry dust puff, the body jolts and lies still. For the fight gates
  write the finisher as your own `strike` (finish: false).
- **`pull_down: { who, after? ("smoke_crouch"), mine?, crawl?: [x, y] }`** — the crouching helper takes a standing person's belt
  (`pull_down_reach` → `pull_down`) and hauls them down under the smoke; `crawl` = then both crawl there.
- **Fixed 2026-12-02 (H2-E041 fix pass):** until then both steps did nothing in a real shot — the steps they add were tagged with the
  hidden marker pass B's slide hook (`e041b_slide`, which runs after it) strips on a re-mount, so the dead one never fell, the crawler
  never grabbed / chopped, and only the events list was left. The smoke pass has its own marker now (`_e41sm`): the poses, the fall,
  the jolts, the puff and the foley (crawl-grab, body-drop-floor, axe-chop-floor, pull-down) all run (checked on the engine's own demo
  `_engine_A/e041A_kit.json` S_smoke). Hand-written stand-ins (`pose: "pull_down_reach"` / `"pull_down"` steps, a manual knock-down) can
  go back to `crawl_sweep` / `pull_down`.

### Foley
`H2Stage.E041A.events` → cart-brake-clack, cart-brake-squeal, cart-roll, cart-rattle, chain-rattle, net-strain, turbulence-rumble,
cabin-drop, cabin-slam, cabin-lurch, body-ceiling-thud, luggage-slide, seat-drop, cabin-lights-off / -on, blind-pull, handset-lift / -hang,
pa-chime, defib-open / -charge / -shock, ext-rip, hatch-open / -slam, panel-drop, bolt-drive, strap-ratchet, curtain-slide / -rip,
throttle-push, park-brake, window-slide, rope-pay, body-drop-floor, crawl-grab, axe-chop-floor, pull-down. The kit groups are in
`pipeline/foley-kit.mjs` (additive, FOLEY_V kept) — slice them once in the MAIN checkout after the merge:
`node pipeline/foley-kit.mjs --only <group>` for the new groups (until then only chain-rattle sounds). As of 2026-12-02 the committed
`channel/audio/foley_kit.json` still lists none of these groups (the main checkout's working copy has them): commit the sliced kit, or
foley drops every pass-A cue (the engine events fire; `pick` finds an empty group).
## H2-E041 items (pass B, 2026-12-01) — the double-deck jet outside: landing, parked, the run through the dead, the crash, slides, rope

No motion level (new names only; modules `src/stage/99t_e041b_a_jet.js`, `_b_slide.js`, `_c_runway.js`, `src/rig/99t_e041b_poses.js`).
Demos: the episode's `h2/_engine_B/B2_demo.json` (generator `B2_gen.mjs`: landing, run wide, run tracked, crash, lights out, edge lamps,
cockpit rope, slide stream) + the first agent's `B_jet.json` (coded jet) / `B_slide.json` (slide stream, soft slide + climbers + release, named riders).

### OBJ `bigjet` — the fictional double-deck airliner as ONE moving piece (painted or coded)
`{ type: "bigjet", id, layer: "actors", x, y (the MAIN GEAR on the runway centre line), face: 1 | -1 (nose right / left), ppm? (px per metre;
default from the plate's ground at y), art?, moves?: [{ at, dur, to: [x, y], ease? }], cruise?: px/s | [[t, px/s]], turn?: { at, dur? (6) },
land?: { at, flare? (5°), nose? (1.5 s), sink? }, alt? / pitch?: [[t, v]], nose_fold?: t | { at, dur?, deg? }, sink?, slide?: [[t0, t1]],
grass?: [[t0, t1]], engines?: { near_in | near_out | far_in | far_out: { on | start, spool?, flameout?, reverse?: [[t0, t1]], stop?, smoke? } },
crash?: { at, dust? }, cabin_lights?, flaps?, shadow?: false, shake?: false, points? }`.
- **The look = the PAINTED jet** (E039 lesson: a code jet next to a painted one reads as clip-art). Cut it out once:
  `python pipeline/h2/jet_cutout.py <ep>/h2/plates/jet_alone_strip.jpg <out.json> --mode ink --region … --seed … --nose-gear … --pod
  near_in:… --pod near_out:… --row upper:<box>:auto --row lower:<box>:auto --painted black --plate-id jet_alone_strip` (modes `plain` /
  `twin` / `ink`; `--preview <png>` — LOOK at it: a sky pocket under the belly needs a `--seed`; keep the region's bottom 2–5 px above the
  painted ground line or the line is cut out with the jet, then set `ground` to the painted contact line). Paste the JSON as `art` (plus
  `tint: { color, alpha }` to grade the daylight cut-out into a dawn / dusk / night plate). Without `art` the jet is drawn in code (same
  frame, same overlays). The nose gear (`nose_gear`) folds away; the near pods (`layers`) sort in front of the dead between hull and pod.
- **Landing** (Day 1): `moves` in from off-frame + `land: { at }` (nose up, mains touch with smoke puffs, the nose wheel comes down) +
  `engines: { near_in: { on: true, reverse: [[t0, t1]] }, near_out: … }`; ease "out" on the roll-out.
- **Parked**: no moves; `cabin_lights: { upper: "lit" | "night" | "black" | [[t, state]], lower, out?: { at, gap?, row?, from?, groups? },
  on?, flicker? }` — on a cut-out with `art.rows` (`xs` from `--row …:auto` keeps each lit window on its painted one).
- **The Day 30 run**: wide = `moves` across the frame (ease "in"); tracked = the jet held (`cruise` keys) over `plate_scroll { speed }` with
  the SAME keys. `engines.near_in: { start: t }` (exhaust shimmer + a start puff; every dead head turns: crowd `look: [{ at, to }]`),
  `flameout: t` (a flame burst from intake / exhaust, black smoke trailing) — after a few ingests (`H2Stage.E041B.rundown(S)` lists them).
- **The end**: `grass` (earth thrown) → `nose_fold: t` (crack, the nose drops) → `slide: [[t0, t1]]` (dust + sparks + furrow) → `crash: { at }`
  (dust burst at the nose, shake) + `fence_burst` + `wall_cave`; then `plate_fade` to the painted wreck twin under the dust. On a 3/4 plate
  (`base_fence_hangar_dawn`) leave `ppm` out so the jet shrinks as its `moves` go up-screen toward the hangar.
- Points for other objects (`H2Stage.E041B.point(S, id, name, t)` / an `evac_slide.door`): `cockpit_window`, `upper_front`, `upper_rear`,
  `lower_front`, `lower_mid`, `lower_rear`, `nose_gear`, `main_gear`, `belly_panel`, `nose`, `tail`, `roof`, `wing_tip`.

### crowd `rundown: { jet, all?, ingest?, getup?, scroll? }` — the dead on the runway run down (owner rule "vehicles run down the dead")
On any crowd in the jet's path: every member is hit when the part of the jet in its lane reaches it — nose wheels (|lat| ≤ 1 m: they go
under the nose, fold under the wheels, lie flat behind), main gear (≤ 6.8 m), a pod at head height (14 / 26 m ± 1.9: thrown back off the
lip or spun aside), a RUNNING engine swallows the ones in front of its mouth (lifted in, a dry puff out of the back). `all: true` = the ones
between gear and pods are knocked down by the wash too. Cartoon: closed eyes, dust, no blood; the path opens behind the jet and a long
line of bodies stays. ≈ 250 dead = 4 crowds × 60 in lanes 30–40 px deep along the runway (far dots = `dead_sea`). Every contact is on screen.

### Run-over deaths vary + heaps (`rundown.vary` / `rundown.heap`, 2026-12-02, no motion level, on by default)
Module `channel/h2/src/stage/99zl_rundown_heap41.js` (mount post `e041_rdvary`, after pass B's rundown). Owner bar guide/action-detail.md §2
(varied deaths by cause, natural heaps, never a grid) — MK1 had 41 % "thrown" and identical bodies in rows. Each victim, seeded by crowd
`seed` + member, gets a death by what hit it: a pod at speed → thrown along the travel (`thrown`), flipped over the lip and dropped behind it
(`fold`), spun aside (`spin`), knocked down and slid face first (`fwd`); a slow pod → spin / knees / slid; nose + main gear → crumpled under
the wheel (`crumple`, hidden behind the bogie while it rolls over), slid (`fwd`), flat on the back (`back`), legs swept, knees then over
(`knees`); the wing wash (no `getup`) → back / knees / spin. The label is the crowd kill style the gates read (`C._kills[i].style`; no style
over ≈ 35 %). Rest = a shape of the fall's family (rest_back / _arms / _knee / curl · rest_front_reach / _leg / knees_fold · lie_side), its own
facing (≈ 40–50 % roll over on landing), across / diagonal / steeply slanted. Heaps: in landing order a body landing near an earlier one is
pulled onto it (share `heap.pull`, default 0.6) and DRAPES over it (motion-18 bumps, ≤ 2–3 high, drawn on top); `heap.at: [[x, y], …]` (world
px) = pile centres instead (the gear's track, a fence foot). The motion-18 `lie` fields of any shot with a `bigjet` (the bodies the jet left
behind) pile the same way (share 0.8; `heap.pile: false` or `heap.pile: { pull }` on that crowd). `rundown.vary: false` = the old single fall,
`rundown.heap: false` = no piles; ingested and wash-getting-up members draw as before. Check: `H2Stage.E041B.rdVary(S)` → labels per crowd +
bodies piled. Gates: action-detail selects a `rundown` crowd as action / mass (its members counted like a kill wave); director-check counts a
moving `bigjet` (moves / cruise / land / turn / slide / crash / nose_fold) as movement and a rundown under it as the fight + its kills (no
NOTICE / FEEL / STILL on the jet run). Known gap (not fixed): a `plate_fade` cannot hide a code-drawn / cut-out `bigjet` (it draws over the fade).

### OBJ `window_rows` — window rows over a PAINTED jet (or a building)
`{ type: "window_rows", rows: [{ from, to, n | xs: [x…], w?, h?, state? }], painted?: "lit" | "black", out?: { at, gap?, groups?, from?:
"left" | "right", rows?: "all" | "each", to? }, on?, flicker?, glow? }` — Day 14 "the rows went out one after another" on a close painted
jet (`nose_under_night`); `xs` = each painted window's x (the row detector of `jet_cutout.py --row …:auto`); the glow is one soft band along
each lit run.

### OBJ `fence_burst` and `wall_cave` — where the sliding nose goes through
`fence_burst { line: [[x, y], [x, y]] (the fence foot, near → far), h?, posts? (5), at | jet: "<bigjet id>" (bursts when its nose crosses),
dir?, color?, wire?, dust?: false }` — posts end over end, the wire whips and falls. `wall_cave { quad: [tl, tr, br, bl], at | jet, dur?
(0.7), depth? (0.5), sheets? (6), color?, dark?, dust? }` — a torn dark hole opens, sheets buckle and fall, dust; pair with `plate_fade` to
the painted wreck ≈ 1 s later.

### OBJ `evac_slide` + steps `slide_down` / `slide_climb` / `slide_fall` — the big yellow evacuation slides
`{ type: "evac_slide", id, layer: "actors", top: [x, y] | jet + door (a bigjet point), foot?: [x, y] | h? (m), deploy?: t | { at, dur? (1.6) }
(bangs out of the door and swells to the ground), soft?: v | [[t, 0..1]] (sags, hangs down the hull like a ramp), release?: t (the handle:
it drops away down the hull with whoever is on it), stream?: { at, n, gap? (0.9), to?, spread?, run?, carry?: [i…], stay? } (anonymous people
jump, slide arms crossed, run off at the bottom), climbers?: { at, n, gap?, area? | from?, reach? (0.12), slip? (0.4), over?: true (hands
over the sill), knock?: [t…], mix?, seed? } (the dead claw up a SOFT slide, some slide back) }`.
Named actors: `{ t, slide_down: { slide, to?, gait?, carry?: true, with?: "<carrier>" } }` (Dana with Rosie on her lap, You with Sam:
`carry` on the carrier, `with` on the one held), `{ t, slide_climb: { slide, from?, to?, dur?, slip?: [u…] } }`, `{ t, slide_fall: { slide } }`.
Poses (rig): `evac_jump`, `evac_slide`, `evac_carry`, `evac_lap`, `evac_limp`; cycle `z_claw_up`.
Fix 2026-12-03 (H2-E041 build look): everyone on the slide (stream, climbers, named `slide_*` actors) rides the near tube's centre line, so the
tube in front hides only hips and legs — torso, arms and head show (it hid all but the head); the ground shadow is a flat ellipse under the
toe only (the old band from under the door to the toe floated over the foreground as a grey box). **Plan the slope:** `foot` ≈ 1.0–1.45 × the
door height out from `top` (slope 35–45°); a foot almost under the sill (e.g. top [1065,562] → foot [980,945], 77°) draws a near-vertical slide.

### The escape rope at the cockpit window — existing names + new poses
The rope = the core `rope { id, from: <cockpit window px>, to: <ground px>, throw: { at, dur, arc } (dropped from the reel), sway, load? }`
(with an `id` it is a climbing obstacle); up / down hand over hand = `climb { obstacle: "<rope id>", dir }` (climbing.md), the dead reaching
for the boots = its `grab: { by, at, free: "kick" | "pulled" }`; a climber at the top ends ON the anchor — `hide` him there (into the
window). New poses: `sill_haul` (leaning out over the sill, arms down to a collar — the haul over the sill = climb `help`), cycle
`rope_haul_up` (hauling the rope up hand over hand: jugs / a pack ride the rope's `load`), `rope_let_go` (Pete: hands open, falling back —
cut before contact), cycle `palms_burn` (Day 55: palms out and shaken after a fast slide; the slide itself = `rope_drop`). The dead cannot
climb a rope (gate DEAD).

### OBJ `edge_lights` — runway edge lamps going out one by one (Day 29 03:00) or coming on
`{ type: "edge_lights", id, points?: [[x, y, r?], …] | lines?: [[[x, y], [x, y]], …] (near → far, n? 24, far? 0.18 perspective), size?,
color?, glow?, flicker?, painted?: "lit", cover? (5), clone?: [dx, dy], dim? (0.32), state?, out?: { at, gap? (0.14), from?: "far" | "near",
lines?: "together" | "each" }, on? }`. On a night plate with PAINTED lamps: `painted: "lit"` + `points` from
`python pipeline/h2/lamp_points.py <plate.jpg> --region x0,y0,x1,y1` — each lamp going out is covered by the plate's own ground cloned from
beside it (a feathered, dimmed disc: it reads as a dead lamp, a faint disc stays on the brightest near ones); a plate without painted lamps
draws them (`lines`). A line of headlights leaving the base = 3–5 `far_lights` on one path, staggered `at`.

### The rest of the Pass B beats — existing names (no new code)
- The army truck racing down + the container: `army_truck` 3-D + `container` (set-pieces "Containers in 3-D"); the far gate's soldiers
  firing into the air = small gunmen aiming up + `gunfire` muzzle flashes; floodlights sweeping the plateau = `light_beam` (darkness.md)
  aim keys / `floodlight_tower`; the dead turning as one and walking off toward a sound = crowd `look` + `phases: [{ at, behavior: "move",
  go }]` ("half the runway empties"); far masses = `dead_sea { toward }`.
- Under the belly (Day 27): the water panel = the plate's painted panel (`plates_meta.doors` + `hinge`), the water = core `pour` into a held
  jug; Pepper barking at the window = dog kit `bark_at` + crowd `look` toward the nose, then back.

### Foley (`H2Stage.E041B.events` → foley.mjs; kit groups in foley-kit.mjs)
`jet-touchdown`, `jet-reverse`, `jet-engine-start`, `jet-flameout`, `jet-gear-crack`, `jet-belly-scrape`, `jet-crash-wall`, `fence-burst`,
`bd-slide` / `bd-slide-down` (reused), `slide-claw`, `slide-release`, `lamps-out-clack`, `lamps-on-hum`. SFX the fill should generate:
jet-touchdown-squeal, jet-reverse-roar, jet-flameout-cough, gear-collapse-crack, belly-scrape-grind, hangar-wall-crash, slide-claw-vinyl,
slide-release-drop, lamps-out-clack (until then each group falls back to the nearest existing sound).
## H2-E041 items (pass C): Carrick Hill + the sky (engine pass C, 2026-12-01, no motion level)
Code `channel/h2/src/rig/99t_e041c_ramp.js` + `src/stage/99t_e041c_{a_ramp,b_tipjet,c_sky,d_foley}.js`. Every name is opt-in: a shot naming
none draws exactly as before. Demos: `episodes/H2-E041_flight-attendant_zombie/h2/_engine_C/` (`e041C_gen.mjs` + `e041C_real.mjs` →
`e041C_demo.json`, stage episode `stage_ep/`; real-plate shots `C_board`, `C_push`, `C_fall`, `C_cabin`, `C_hands`; stand-in shots `R_*`, `S_*`,
`T_standin`). Foley: `guide/foley.md` "H2-E041 pass C".

### The ground kit (Final Boarding, Day 53–55)
- **OBJ `mobile_stairs`** — free-standing passenger stairs (white flight, orange trim, grey chassis, wheels, a dropped tow bar):
  `{ type: "mobile_stairs", id, x, y (the FOOT: middle of the first riser, on the ground), top: [x, y] (the platform's door edge = the sill),
  s?, sTop? (scale at the top; a flight coming AT the camera from a side-on hull is bigger at its foot), base? (y of the ground under the
  platform), w? (m, 1.5), wdir?, platform? (m, 1.3), steps? (default rise / 0.19 m), bent?: k | [k…] (0-based from the bottom: that tread
  hangs bent), color?, trim?, frame?, rail?, moves?: [{ at, dur, to }], z? }`. Mounts the grounds `<id>` (the flight: feet on the treads) and
  `<id>:top`; points `foot`, `top`, `head`, `tread:<k>`. In profile: foot and top level-ish apart (`top` beside the door); coming at the
  camera: `top` above `foot` + `sTop`.
- **Step `stairs`** `"<id>" | { id, dir?: "up" | "down", test?: true, pace? (s per tread, 0.36; 0.8 with test), gait? }` — he walks to the
  foot (the platform for `down`) and takes the flight tread by tread; `test` = every tread tried with the weight first, the bent one sags
  under the foot, he takes it back and steps OVER it (the Day 53 beat). The step writes its own length back as `_dur`.
  **Mid-flight start (H2-E043 pass B, opt-in):** `{ id, from: "here", dir? }` — the climb starts from the tread under the actor (a carried-over
  figure already on the flight): up = from there to the head (its share of the treads × `pace`), then onto the platform; down = straight
  down to the foot. A figure standing on the flight when the shot opens sorts in front of the stairs' side from the first frame (before, it
  was drawn behind the flight, and the plain step walked to the foot / the platform first). `test` is not combined with `from: "here"`.
  Code `99zq_e043B_3small.js` (`stairsHere`); demo `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_B/b_stairmid.json`. A plates_meta
  stair flight (`grounds` with `steps`) already starts anywhere: a `go` from mid-flight keeps the feet on the treads.
- **OBJ `board_stream`** — the dead by the hundred walking ONE path in single file and gone through a door:
  `{ type: "board_stream", id, path: [ [x, y] | [x, y, s] | { stairs: "<mobile_stairs id>" } | { ramp: [[x, y, s?], [x, y, s?]] } … ],
  n? (40), at? (0; negative = already flowing at the cut), gap? (s between two, 0.9), jitter?, speed? (m/s, 1.0), stairSpeed? (0.6),
  rampSpeed? (0.4), slip? (0..1, 0.5: some slide back down a ramp / soft slide), spread? (px, 14), spacing? (m on the stairs, 0.8: the rest
  queue at the foot, shuffling), mix? | who?, seed?, max? (60 on screen), until?, into?: false, pack? (m, 0.55) }`. `ramp` = a soft slide /
  a bank clawed up on all fours (put it along a `bd_slide`'s line). START THE PATH OFF FRAME (members fade in over 0.25 s at the first
  point; unpop). `into: false` (a cabin aisle filling): nobody leaves the end — member k stops k × `pack` m short of it and stands swaying,
  so the aisle packs from the far end toward the way in. `H2Stage.E041C.boarded(S, id, t)` = how many are in by t.
- **OBJ `gpu_cart`** — the diesel ground power unit (small yellow cart, louvred cover, panel lamp, exhaust stack) + its thick cable:
  `{ type: "gpu_cart", id, x, y, s?, face?, color?, run?: true | [[t0, t1]] (shake, exhaust puffs, green lamp), moves?, bar?: [[t, 0..1]]
  (its tow bar; an actor `grip: { obj: id }` drags it), cable?: { to: [x, y] | { obj: "<plate_piece id>", pt: "<anchor>" }, plug?: t,
  len? (m, 9), tear?: t | false (default: by itself when the socket is further than `len`), color? } }`. The cable sags, lifts, quivers taut
  and TEARS OUT (the plug whips back, a spark); `H2Stage.E041C.tearAt(S, id)` = that moment.
- **VEH `tug` `barSnap`**: `t | { piece: "<plate_piece id>", after? (0.2) }` — at that frame the tow bar breaks at its middle: the tug's
  half drops and drags, the far half whips up, spins and is gone. `{ piece }` = the moment that piece's wheels go over its `tip.edge`.
  The jumper: the driver `alight { vehicle: "<tug>", how: "jump", to }` just before (the boarding kit's jump-off + roll).
- **Step `marshal`** `"stop" | "come" | "push" | "wave" | "down" | { signal, dur?, rate?, view?: "front" | "side", beckon?, hold?, wands?: false }`
  — the ramp agent's signals with two lit ORANGE wands (PROP `marshal_wand`, put in both hands by the step): stop = crossed overhead, come
  = both pointing down at one side then beckoning, push = the push-back sweep, wave = one wand overhead, down = lowered. Poses
  `marshal_stop`, `marshal_stop_side`, `marshal_come`, `marshal_come_side`, `marshal_push_side`; cycles `marshal_come`, `marshal_push`,
  `marshal_wave`. A far figure on a roof (Abel, Day 43) reads with `view: "front"`.

### The painted jet that moves — new opt-in keys on `plate_piece` (set-pieces.md "OBJ plate_piece")
Cut the jet out of its plate (`plate_cutout.py` against the clean twin; `cover` = that clean twin). Keys (none of them = the old piece):
- `place: { x, y, s?, rot? }` — drawn on ANOTHER plate (`plate` = the plate it is cut from): its `pin` (default the outline's bottom middle)
  at [x, y]. `path: [{ at, dur, by?: [dx, dy] | to?: [x, y], s?, rot?, ease? }]` — it travels.
- `tow: "<tug id>"` — it follows the tug's own travel (move ONLY the tug) until the bar snaps.
- `tip: { wheel: [x, y] (the main gear's contact on the painted jet), edge: [x, y] (the lip at that depth), at? (default: the frame the
  wheel crosses the edge), sag? (6°), hold? (0.9 s groan), sagDur? (0.5), dur? (2.4: the fall), angle? (40°), slide?, creep?, drop?, snap?
  (0.2), dust?, dustColor?, shake? (5 | false) }` — over the lip: it sags, a held groan, then tips back and slides out of frame; torn turf,
  clods and dust at the lip, two camera shakes. `H2Stage.E041C.tipTimes(S, id)` = `{ t0, tSnap, tGo, tGone }`.
- `lights: { rows: [{ a: [x, y], b: [x, y], n, w?, h?, skip?: [i…] }] (the painted windows, measured), doors?: [[x, y, w, h]], on?: t |
  [[t, 0..1]] (they light up bank by bank: `sweep` 1.2 s, `bank` 6), off?: t | { cart: "<gpu_cart id>" } (dead at that frame, one
  flicker), color? ("#ffd98a"), glow?, halo?, haloSize?, spill?: { y, k? } (light on the ground under the hull), reach? (px: the pool it
  throws into `stage.dark`, default 0.42 × its width), cast?: false, heads?: { fill: 0..1 | [[t, 0..1]] | { stream: ["<board_stream id>"…],
  seats? }, from?: "a" | "b" } }` — a lantern in the fog; the windows fill with heads row after row from the `from` end (a door's end)
  as the stream boards. Pair with `stage.dark: { k: 0.55–0.65, auto: true }` (darkness.md) for the night.
- `anchors: { name: [x, y] }` — points that ride it (`{ obj: "<id>", pt: "<name>" }`: the GPU cable's socket, the nose gear).
- `carry: ["<object id>"]` — other objects ride it (a slide hanging from a door).
- `breakup: { at, n? (5), cuts?, down? ([-60, 150] px/s), spread? (46), hop? (60), spin? (70), stop?, dust?, dustColor?, dustFor? (7),
  dustBlur?, shake? (4) }` — at `at` it breaks into painted chunks that tumble on and lie still in dry dust. No fire, no blast.
- `haze: { from: y, to: y }` — lost in the fog as it sinks from y to y.

### The sky (Day 0–1)
- **OBJ `holding_stack`** `{ cx, cy, rx, ry? (0.2 rx), n? (12), gap? (px between heights, 30), period? (s per lap, 50), s?, seed?, windows?
  (true), body? (0.5; 0 = lights only), leave?: [{ i, at, to: [x, y], dur? (14) }], out?: [{ i, at }], at?, until? }` — a dozen jets' nav +
  strobe lights circling on racetracks at different heights; near legs show a short lit window row.
- **OBJ `ditching`** `{ from: [x, y], to: [x, y] (the sea line there), at? (0), dur? (9: the flat glide), len? (px, 120), run?, lights?
  (true), out? (2.2 s after the touch), sink? (4), color?, spray?, glow? }` — a far jet out of fuel sinks to the sea with its lights on,
  touches tail first, a long low white plume, slows, the nose settles and it is gone. `H2Stage.E041C.ditchTimes(o)`.
- **OBJ `light_rows`** `{ rows: [{ a, b, n, color?, size?, size2?, twin?: [dx, dy] }], twinkle?, halo?, out?: { at, gap? (0.7), order?:
  "list" | "reverse", each? (s inside a row), flicker? } | [{ row, at, each? }], on?: { at, gap?, each? }, at?, until? }` — a runway's /
  an apron's / streets' far lights going dark row by row (or coming on). Burning districts = existing `fire` + `glow` + `smoke` objects.

### Small props + poses (rig)
PROP `paper_cup { color?, sleeve?, lid?, steam? }` (the tea / the coffee, upright) · PROP `envelope { color?, lying? }` · PROP `stapler` ·
PROP `envelope_stapler` (Ruth's envelope under the stapler, a free `prop` on a desk; the writing = loupe / insert) · PROP `raw_palms
{ color?, wet? }` (a palm rubbed raw with two blisters: `prop` + `prop2` = both hands) · POSES `calm_hands` / `calm_hands_front` (hands
open and low: the pharmacy stand-off), `step_test`, `palms_out` / `palms_out_kneel` (forearms out, palms up under a pour), `palms_look` ·
CYCLE `z_stair` (the dead climbing: knees high, arms out). The hands beat: `{ pose: "palms_out_kneel", prop: { type: "raw_palms", wet:
true }, prop2: { type: "raw_palms", wet: true } }` + a pourer holding a `jug` with `hands: [null, [30, -92]]` + OBJ `pour { actor, to:
<the palms> }` (demo `C_hands`).

### Planner recipe — Final Boarding on `whitejet_end_side_*` (layout §2: tail LEFT at the edge, nose RIGHT)
1. Boarding (night): `stage.dark { k ≈ 0.6, auto }`; `plate_piece` jet = the outline + `lights` (on, `heads.fill.stream`); `mobile_stairs` at
   the front door (top = the sill); `bd_slide` at the rear door + a `board_stream` with a `ramp` along it; `board_stream` up the stairs
   (`path` from off frame); `gpu_cart` under the nose, `cable.to { obj: jet, pt: socket }`; tug on the nose gear (`bar: true`); You with
   `marshal`. 2. Push-back: same jet + `cover` (the clean twin) + `tow: "tug"` + `tip { wheel, edge }`, `lights.off { cart }`; tug `moves`
   (+ `barSnap { piece }`), Abel `alight { how: "jump" }` ≈ 0.5 s before the wheels reach the lip; the stairs rolled clear. 3. The far fall
   on `hillside_below`: the same outline with `plate` = the jet plate, `place` + `path` (tail first) + `breakup`. 4. The aftermath = the clean
   twin. Measured jet points on `whitejet_end_side_fog` (re-measure on the final plates): window row y 551 from x 930 to 1572, front door
   sill (1612, 582), rear door sill (888, 582), main wheel (1206, 690), nose gear (1603, 688), the lip at that depth x ≈ 330.
Not built here (reuse): the cockpit escape rope (pass B / `fast_rope`), the crew-panel light switching (pass A `cabin_lights` / a twin
cross-fade), the terminal fire / smoke / fog (small-fires, blasts-smoke, weather `fog`), the army truck in the ditch (`army_truck` `tilt` +
a belted rider with `cycle: "bang"`), the guardrail fall (`fall_off`).

## Plates, doors, cut-outs (motion 54, H2-E041 engine pass group E, 2026-12-02)
Module `channel/h2/src/stage/99zo_e041E_plates.js`; every item reads `S.m54` (cast / stage `motion` ≥ 54). Demo
`episodes/H2-E041B_Edemo/h2/_demo/e041E_auto.json` + `e041E_haul.json`.

- **`window_rows` on the plate's measured rows** — `{ "type": "window_rows", "rows": "plate", "out": { "at": 0.4, "gap": 0.35, "groups": 9,
  "from": "left" } }`: `rows: "plate"` (or no `rows`) = every row of `plates_meta[plate].jet.rows` + `plates_meta[plate].window_rows`; a row by
  name `"upper"` or `{ "row": "upper", "state": … }`; the plates_meta form `{ y, from: x, to: x, n, xs?, w?, h? }` is accepted (before it drew
  nothing); `painted` defaults to `jet.painted`. The rows now sort with the figures just in front of the plate occluder under them (the `jet`
  fg of `runway_jet_side_*`, z 800, used to hide them) — figures in front of the jet still cover them; `z` forces a depth. Put each painted
  window's `xs` (+ `w`, `h`) in the plates_meta row (the cut-out JSON's `rows` has them) so every strip sits on its window; a far jet's rows
  go in `plates_meta[plate].window_rows: { name: { from: [x, y], to: [x, y], n, w, h } }`.
- **A plate door's own `inside`** — `{ "type": "hinge", "door": "exit_u", "open": [[0, 1]], "inside": "#b7bfc4" }`: the object's colour wins
  over `plates_meta.doors[…].inside` (hinge / slidedoor / rolldoor; also the `interior` colour default). Before it was ignored: an open door
  on a painted-closed cut-away drew the near-black hole.
- **Crowd `s`** = `scale` (a crowd's size factor; `scale` wins when both are written).
- **OBJ `cutout`** — an opening in the plate a figure is seen through or passes through (a window / hatch in a hull, a hole in a wall):
  `{ "type": "cutout", "poly": [[x, y]…], "inside"?: "#151a20" | false, "insidePlate"?, "rim"?: "#1a1f2b" | false, "rimW"?: 2.4,
  "within"?: ["talia"], "pass"?: [{ "who": "you", "at"?, "dur"?, "from"?: "left" | "right" }], "sill"?: y }`. `within` = figures inside: only
  what shows in the opening is drawn (the hull hides the rest). `pass` = a figure going in: from `at` its body above the sill shows only in
  the opening and on the side it comes from (that edge closes in behind it over `dur`), what is still below the sill hangs outside; after
  `at + dur` it is inside. No `at` = from its `haul` by a `within` figure (0.6 → 1 of the haul). Haul-in recipe (Day 23 "she pulls you in by
  your collar", `nose_under_night`): the hauler `within`, `s` fixed at the climber's size, feet ≈ 45 px under the sill (head and shoulders in
  the opening); the climber on the rope, then `haul: { by, from: "collar", to: [x inside, sill + 12], over: <sill y>, pull: [22, -50] (hauler
  units, in front of it = through the window), land: "crouch", dur: 1.6 }`, then `go` down behind the sill (only the head shows). Make the
  opening big enough for a body (≈ 1 × 1.4 m: a painted cockpit window of 0.5 m is too small — open a hatch-size `poly` over it).
