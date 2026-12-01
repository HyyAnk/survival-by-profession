# Small fires, cooking, things that burn (2026-11-24)

Survival stories show small everyday fire all the time: a campfire built and lit, water boiled, a can heated on a camp stove, a candle in a
dark room, a letter burnt, a signal fire, a fire put out before the dead see it. The engine's fire was built for BIG moments (`bonfire`,
`fire`, `fuel_sheet`, `path_fire`, blasts, molotovs — guide/set-pieces.md "Fire", guide/blasts-smoke.md). This pass adds the small scale:
a fire that is **built, grows, is tended and dies**, cooking with steam, small things that burn, and the hands that do it.

- **No motion level.** Every name here is new (object types, steps, poses, props, keys): a shot that names none of them draws exactly as
  before. The flames are the motion-17 F17 units (`F17.layers / unit / drawU`: one burning mass, one outline) — never a second flame
  drawing; the light on the figures is the motion-29 light list (each object's `light29`: rim + lit head at motion ≥ 29).
- Engine: `channel/h2/src/rig/99t_smallfire.js` (props, poses, cycles) + `channel/h2/src/stage/99t_smallfire.js` (objects, the mount hook
  `smallfire`, `H2Stage.SF` for the tools). Gate `pipeline/h2/fire-check.mjs` (h2-merge runs it), continuity in `pipeline/h2/carry.mjs`,
  sounds in `pipeline/h2/foley.mjs` (FOLEY_V 11). Regress set `sf_check`; demos `episodes/H2-E018_teacher_zombie/h2/_demo/smallfire_day.json`,
  `smallfire_night.json`, `smallfire_gate.json` (contact sheets `h2/preview/sf_day`, `sf_night`, `sf_torch`).
- **Key names that clash with the engine's own:** an object's `on` (time windows), `at` / `until` (shown from / until) are the ENGINE's.
  So a pot sits on a fire with `on_fire`, a paper catches at `lit`, never `on` / `at`.
  And `strike` is ALSO the combat blow step: a fire strike always names its `tool` (`match` / `lighter` / `ferro_rod` / `flint`, or the
  string itself: `"strike": "match"`) — a strike without one is a blow.

## campfire — a fire that grows and dies

```json
{ "type": "campfire", "id": "camp", "x": 960, "y": 930, "size": "camp", "state": [[0, "laid"], [3.3, "smoke"], [4.2, "flame"], [7, "blaze"]] }
```
- `x, y` = the fire's middle ON THE GROUND (sorted with the figures at that line: a figure nearer the camera stands in front of it).
- `size`: `tiny` (a hand's width, no stones) · `small` (default, a cooking fire) · `camp` (a camp fire people sit round; heat shimmer) —
  `w` / `h` (figure units, 100 = a person) override.
- `state`: one of `laid` (wood only) · `smoke` (a wisp, a glow under the wood) · `flame` (one flame) · `blaze` (full) · `embers` (no flame,
  glowing coals, a thin smoke) · `out` (grey ash, a last wisp) — or keys `[[t, state, ramp?]]`; each change ramps (smoke 0.7 s, flame 1 s,
  blaze 3.2 s, embers 5 s, out 3.5 s; the third number overrides). Default `blaze`; `lit: false` = `laid`. A `light` step writes the keys
  itself (laid → smoke → flame → blaze), so a planner usually writes only `"state": "laid"` and the steps.
- `ring: false` (no stones), `wood: "teepee" | "log" | "pile" | false` (teepee), `wind` (px/s, 18: smoke / sparks drift), `smoke: false`,
  `glow: false` (the light pool on the ground behind the figures), `shimmer: true | false`, `grill: true` (a pot seat higher), `seed`.
- `signal: t | [[t0, t1]]` — green leaves on it: a THICK WHITE smoke column (ONE body: it opens out as it climbs, bends downwind, sways,
  billows roll up its edges and it fades out high up; it builds over ≈ 1.2 s and thins out ≈ 3 s after `t1`). Pair it with an `add_wood`
  step at t ("he throws the green branches on").
- The sticks char and collapse as it burns (the teepee's apex sinks), sparks rise off the flames, the ember bed pulses, the wood glows at
  its edges. Dousing (below) adds steam / dirt / a blanket and puts it out.

## `stove`, `candle`, `lantern`

- `stove { kind: "camp_gas" | "hob" | "wood_stove", x, y (its foot / the hob's middle), lit?: true | false | [[t0, t1]], door?: [[t, 0..1]]
  (wood stove), pipe? (units, 60), color? }` — gas: a canister + burner, a ring of small BLUE tongues; hob: a grate disc with the ring; wood
  stove: a cast-iron box, the window glowing, F17 flames inside when the door is open, smoke off the flue. Pots `on_fire` it sit on its top.
  The camp stove / hob and every pot / kettle / pan / can are drawn ×1.25 life size so they read in a full / wide frame (`read: 1` = true
  size, `read: 1.5` bigger).
- `candle { x, y (its foot), h? (7), lit?: true | false | [[t0, t1]], blown?: t, holder?: "tin" | "saucer" | "bottle" | false, color? }` — a
  teardrop flame with a blue base, a halo; `blown` (or a `blow_out` step): the flame bends away and goes, the wick glows a moment, a smoke
  curl rises.
- `lantern { x, y (its foot; hang: true → the hook), state?: "lit" | "dim" | "out" | [[t, state]] }` — the hurricane lantern prop at the
  floor's scale, its glass lit / dim / dark, a halo. A HELD lantern (prop `lantern`): the actor key `"lamp": [[0, "lit"], [4, "dim"], [6.5, "out"]]`.
- At motion ≥ 29 each lights the figures near it (gas: a faint blue; candle / lantern / wood stove: warm). Day plates get a weaker glow.

## Steps for the hands

All steps are written on the actor (`do`) and expand at mount into poses / props / timings + what they do to the fire. The fire / pot /
candle is found by `fire` / `target` / `pot` (an object `id`), else the nearest one. Place the actor so the work is IN REACH: a kneeling
figure's hands are ≈ 25–30 units ahead of it — a campfire's middle ≈ 40 units (+ half its width) in front of the hips.

| step | what it shows |
|---|---|
| `gather_wood: { dur? }` | bends, picks sticks off the ground (`pick_floor`), stands with an armful (`carry_wood` + prop `wood_armful`) |
| `lay_fire: { fire, dur? (2.4) }` | kneels, both hands low on the fire's base; the sticks appear one by one (the fire's wood builds over `dur`) |
| `strike: { tool: "match" \| "lighter" \| "ferro_rod" \| "flint", kneel?, hand?, burn? (match s, 6), out?, dur? (ferro 1.4) }` | match: drawn across a matchbox, flares, burns DOWN its stick (the stick blackens) and goes out with a wisp; lighter: flicked, a steady flame until `out` / the next step; ferro / flint: the striker scraped down the rod (cycle `ferro`), a shower of sparks each stroke. Kneels when the next `light` target is low (campfire, stove, paper on the ground). A paper held in hand 1 → the flame in hand 0 (`light_held`) |
| `light: { target: "<id>" \| "torch" \| "rag", from?: "<fire / candle id>", delay? (0.3) }` | campfire → smoke → flame → blaze; stove / candle / lantern lit; a `burn_item` catches; `"torch"` = the `rag_torch` in hand 1 lights at the rag. NEEDS a flame: a strike just before (within its burn), a lit torch, or `from` a lit fire / candle (gate `LIGHT_NOSRC`) |
| `blow: { fire, dur? (1.8), then? }` | on hands and knees, the face low at the base (`blow_fire`); the flame JUMPS each breath, sparks |
| `fan: { fire, dur? (2), rate? }` | kneeling, fanning with a hand (cycle `fan_fire`); the flames lift |
| `add_wood: { fire, n? (1) }` | crouches and sets a stick on (`feed_fire` + prop `firewood`); sparks burst, the fire grows, the wood builds back |
| `poke: { fire, n? (2), rot? }` | a stick driven into the fire (`poke_fire` + prop `poke_stick`), sparks fly up at each poke |
| `douse: { fire, with: "water" \| "dirt" \| "stomp" \| "blanket", prop?, n? (stomp: 4), then? }` | water: a bucket tipped (`douse_pour`), a stream, a burst of STEAM, out fast; dirt: scooped and flung twice, clods land, a dust puff, out; stomp: `n` stamps, 2 a second (cycle `stomp_fire`: knee high, a fast stamp down) — each one squashes the flames flat, kicks up sparks + an ash puff and is heard on the heel; blanket: pressed over it (`smother_fire`), the blanket stays |
| `blow_out: { target: "<candle / lantern id>", pose?: false }` | bends to it, lips pursed (`blow_candle`); the candle goes out with a smoke curl |
| `stir: { pot, dur? (2.5), rot? }` | crouched, a wooden spoon circling in the pot (cycle `stir_pot` + prop `spoon`) |
| `take_pot: { pot, hand?, cloth? (true) }` | lifts the pot / kettle / pan off the fire by its handle (`pot_lift`), a cloth round the handle (`cloth: false` on a hot one = gate `HOT_HANDLE`) |
| `put_pot: { pot, to: [x, y] \| on_fire: "<id>" }` | sets it down |
| `pour_hot: { pot, to: [x, y] \| into: "<id>", dur? (2) }` | tips the kettle / pot (taken first if it is not held): a stream from the spout, steaming when hot |

Other poses (no step needed): `warm_hands` / `warm_kneel` (palms to the fire), `roast_sit` / `roast_crouch`, `hold_out` (something held
away), `cup_hold` / `cup_drink` (prop `mug_tin`), `match_strike`, `lighter_kneel`, `ferro_up` / `ferro_down`, `light_held`.
Props: `kettle { cloth? }`, `ferro_rod`, `flint_steel`, `poke_stick`, `firewood`, `wood_armful`, `tinder`, `rag_torch`, `spoon`, `mug_tin`,
`match_box`, `water_bottle_sf` (POUR spouts are the props' own; the old `match` prop always draws a flame — the struck match of `strike` is
the stage's own drawing).

**A rag torch.** Prop `{ "type": "rag_torch" }` in hand 1 + `light: { target: "torch", from: "<fire>" }` (or after a strike). The flame sits
ON THE RAG (read from the prop as the rig drew it). Lit `from` a campfire, the step DIPS it by itself: crouch (`poke_fire`, the torch
pointing down into the flames, `rot` 118), then at +1 s raised (`torch_light` / `then`, `rot` -10). Stand the actor 21–37 units from the
fire's middle, facing it (≈ 29 is best; gate `LIGHT_FAR` prints where to stand). Any pose / prop / cycle step of yours in [t, t + 2] or
`dip: false` = you pose it yourself. Walking after it lights: the torch arm stays UP by itself (an `arm1: torch_light` layer from the first
`go`; a written `arm1` wins). A torch already burning at the shot's start (lit in an earlier shot): `"prop": { "type": "rag_torch", "rot":
-10, "lit": true }`.

## Cooking: pot / kettle / pan / can / roast_stick

```json
{ "type": "pot", "id": "stew", "on_fire": "camp", "heat": true, "temp": 0.5, "simmerAt": 2, "boilAt": 5, "food": "stew", "lid": true }
```
- `pot | kettle | pan | can { id, on_fire: "<campfire / stove id>" | x, y, heat?: true, temp? (0..1 at the shot start), simmerAt? (s, 6),
  boilAt? (s, 12), boil?: "still" | "simmer" | "boil" | [[t, state]], lid?, whistle?: false (kettle), food?, fry?: false (pan), size?, color?,
  wind? (px/s, 14) }`.
- `heat: true` (or just `on_fire` without `boil`) = it HEATS on a lit fire / stove (faster the hotter the fire) and cools off it. `boil`
  keys = the planner says when. Still → simmer (a few bubbles, thin steam) → boil (bubbles all over, thick steam drifting with the wind).
- A pot with `lid`: the lid RATTLES at a rolling boil and steam squeezes out under it. A kettle at the boil: a JET of steam out of the spout
  (+ the whistle in the foley; `whistle: false` = none). A pan: food (`egg` / `meat` / `fish` / `bread`) and SIZZLE spits once hot.
- On a campfire the pot sits on a little wire grill over the flames, drawn IN FRONT of the fire's flames (the flames lick up round it).
- `roast_stick { actor | base: [x, y], hand?, fire: "<id>" | over: [x, y], food?: "meat" | "fish" | "sausage" | "bread" | "corn", turn?: [t…],
  cook? (s to brown, 20), done? (0..1) }` — the stick from the hand (or planted) to over the flames; the food browns only while the fire
  under it burns, grill marks show, a `turn` flips it (a quick squash), fat drips into the fire. When a pot sits on the same fire the food
  hangs beside it (toward the holder). Pose the holder `roast_sit` / `roast_crouch`.

## Things that burn: burn_item

```json
{ "type": "burn_item", "id": "letter", "kind": "letter", "actor": "you", "drop": 4.6, "into": "camp" }
```
- `kind`: `paper` · `letter` (ink lines) · `photo` (a picture with a white border) · `map` · `rag` · `cloth` · `book` (burns slowly, 14 s).
- `lit: t` (it catches then) or a `light` step on it. `dur` (s) = how long until it is gone (paper / letter 4, photo / map 5, rag 6, cloth 7,
  book 14). `from: "corner"` (default) | `"edge"` (a front rising from the bottom edge).
- Held: `actor` (+ `hand`, `angle`) — its top corner in the fist; the fire starts at the far corner, so it burns TOWARD the hand. `drop: t`
  = let go: it flutters down, still burning, to the ground in front of the holder or onto the `into` fire. Lying: `x, y` (flat on the ground).
- The flame front: a charred brown band, a glowing orange rim, the edge just ahead CURLING up (its back shows as a darker lip), the sheet
  buckling as it burns, small F17 flames along it, black ash flakes drifting up; it ends as flakes. Lying on the ground from the start it
  is drawn ×1.35 and less flattened so it reads in a full frame (`read: 1` = true size).
- Lighting a held paper: `strike` (the flame goes to hand 0, pose `light_held`) → `light: { target: "<its id>" }` → he holds it out
  (`hold_out`) as it burns.

## Continuity (one place = one take)

h2-merge's carry pass (`pipeline/h2/carry.mjs`, cast.json `carry: 1`) carries each campfire / stove / candle / lantern / pot into the next
shots of the SAME place (same plate, same scene) when the next shot does not write its own state: `sf_carry: { state, next?, temp?, auto }`
on the object with the same `id` (give your fires ids) or the same type within 80 px. A fire still ramping at the cut keeps ramping (its
remaining keys move to the next shot's clock). After a time skip in the line ("Later, …", "Hours later, …") a fire left burning has died
down (blaze → embers after ≈ 20 min, out after ≈ 2 h) and a pot has cooled. Write the state yourself whenever the line says something else.

## Gate: fire-check

`node pipeline/h2/fire-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json | --demo <file>]` — mounts every shot with these objects /
steps and prints `CODE shot (mm:ss) message`; exit 1 on any:
- `LIGHT_NOSRC` — a `light` with no flame in that hand (strike first, a lit torch, or `from` a lit fire / candle).
- `LIT_NOSTEP` — a campfire catches (laid / out → smoke / flame / blaze) inside the shot with no `light` step on it.
- `STEAM_OFF` — a vessel simmers / boils on nothing (no `on_fire`, not held). `STEAM_COLD` — it boils on a stove / fire that is not lit.
- `HOT_HANDLE` — a hot pot taken with `cloth: false`. `NOTARGET` / `NOFIRE` — a step's target is not in the shot.
- `LIGHT_FAR` — a torch dipped into a ground fire from too near / too far, or facing away (the message says where to stand).
- `STATE` — a fire / stove / candle / lantern / pot changes state across a cut of one place with no action and no time skip.
h2-merge runs it on the whole episode (`h2/fire_check.json`); validate also lists the engine's notes.

## Sounds (auto foley, FOLEY_V 11)

Heard from the engine's own events (`H2Stage.SF.events`) — never cue them by hand: match strike / flare, lighter flick, ferro scrape (each
stroke), sticks picked / laid / dropped on, sparks poked, a blow, the crackle bed by size (tiny / small / camp) and ember ticks, a gas
burner's hiss, boiling (from the first simmer), a lid rattling (each rattle burst the drawing shows), a kettle whistling (from the frame it
boils, again every 2.2 s while it stays on the heat — off the heat / poured: it stops), a pan sizzling, the hiss of a doused fire, dirt flung, embers stamped, a
blanket thrown, a candle out, stirring, a pot lifted / set down, hot water poured, paper catching / burning. A planned `fire-crackle` cue
covers the crackle bed (class `firebed`). Groups in `pipeline/foley-kit.mjs` ("small fire / cooking"); `kettle-whistle`, `pot-lid-rattle`,
`ferro-rod-scrape` were made for this pass (ElevenLabs, library.json).

## Cartoon, never gory; no smoking

Nobody is burnt by these fires on screen (a burning body is the motion-17 actor `burn`), and the props never include cigarettes: a match
or a lighter lights a fire, a candle, a lantern, a stove, a torch or a paper — never a cigarette.
