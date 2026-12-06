# Blasts, fire, smoke (motion 45)

Owner 2026-11-23 asked whether smoke / fire / explosions need work and approved a pass. Before it: fire was mature (motion 17 flame unit
F17, motion 30 / 42 fixes — `fire`, `fuel_sheet`, `path_fire`, `bonfire`, `flame_jet`, `carry_fire`, `embers`, actor `burn`, crowd kill
`burn`); explosions were one old circle-lobe `explosion` (H2-E025) plus one-off blasts per episode (`door_blast` / `grenade_roll`,
`facade_blast`, `floor_charge`, `flash_burst`, `dust_billow`) with no effect on the living; no molotov; no aftermath that stays; no auto
foley for bangs / fire; smoke only as scattered patches (`smoke`, `smoke_wall`, `ceiling_smoke`). This pass EXTENDS those (the F17 flame
unit, `fuel_sheet`, actor `burn`, crowd kill `fire`, the knock-down / getup kit) — no parallel copies.

Engine: `channel/h2/src/rig/99e_blast45.js` (props `molotov` / `smoke_can`, poses) + `channel/h2/src/stage/99o_blast45.js` (the explosion
look, mount hook `blast45`, joints hook `blast45`, OBJ `scorch` / `room_smoke` / `smoke_grenade` / `molotov`, `H2Stage.B45` for the tools).
`pipeline/h2/carry.mjs` carries the aftermath, `pipeline/h2/foley.mjs` hears it (FOLEY_V 10). Regress set `m45_check` (demos
`episodes/H2-E018_teacher_zombie/h2/_demo/blast45_bang.json`, `blast45_molotov.json`, `blast45_smoke.json`, `blast45_after.json`,
`blast45_carry.json`; contact sheets `h2/preview/b45*`).

**Owner rule 2026-11-23: never a distance fade / tint / blur on figures.** Smoke is a real layer drawn over or around them.

Everything NEW (steps, objects, keys) works at any motion level. Only what changes a shot already built waits for **motion 45**
(h2/cast.json `motion: 45` — h2-init writes it — or a shot's `stage.motion: 45`):
- the `explosion` look (and every sub-explosion: `grenade_roll`, `throw_grenade`, the tank's HE bursts, the blown stair flight) and
  the fire core of `door_blast`;
- the living near a blast thrown / knocked down / flinching;
- a camera shake + a short warm flash on a real explosion (never on a blow);
- people in `room_smoke` covering the mouth / crouching;
- the foley below.

## One explosion look

`explosion { x, y (the burst centre), at, size? (fireball radius px, 160), debris? (12), ring?, smoke? (s, 6), seed?, kill? }` keeps every
field. At motion 45 it draws:
- a white flash, then ONE burning mass with ONE outline — the F17 layers: the outline of the ball and of six licking tongues sit under
  all the fills, so it reads as one fire (no stacked circles); white-hot core, orange middle, dark-red edge;
- it rises and cools into a grey smoke ball, then a smoke column that thins but lingers for the rest of the shot (`linger`, 0.3; false =
  none) drifting with `wind` (px/s, 20);
- a white shock ring and a dust ring rolling out along the ground — its back half is drawn behind the figures, the front half over them;
- debris thrown out that LANDS on the ground band round the blast and lies there; sparks; a scorch on the ground with smoulder wisps and
  embers (`scorch: false` = none);
- sorted with the figures at its ground line (`ground`, default y + 0.45 × size): a figure nearer the camera stands in front of it
  (`front: true` = over everything, as before).
New keys: `ground`, `scorch`, `linger`, `wind`, `shake: false`, `flash: false`, `blast` (below), `look45: true | false` (force the look on
/ off for one explosion). `door_blast` keeps everything; only its round core / flash at the charge becomes a small fireball of the same
look. `floor_charge` stays a white blast (no fire, by design); `facade_blast` is unchanged.

## Blasts on the living (motion 45, automatic)

Every explosion / door_blast / he_burst sorts the actors by distance in FIGURE HEIGHTS at the blast's depth (depth × 2.2 — the ground is
foreshortened):
- **near** (`r1` = max(0.9, 1.3 × the fireball radius in heights)) — THROWN up and away from it, turning in the air (onto the back if it
  faced the blast, face down if not), lands flat (down styles `blast_back` / `blast_fwd`), lies a beat, gets up (`rise`). The dead: lie
  still, eyes shut, a dry puff — a kill.
- **mid** (`r2` = max(1.8, 2.6 × R)) — KNOCKED: driven back a step and down onto the backside (`sit`; onto the front if it faced away),
  scrambles up. The outer half, standing: down on one knee with the forearm over the head (`blast_kneel`), back up after ≈ 1.4 s.
- **far** (`r3` = max(3.5, 5 × R)) — FLINCH: the forearm up across the face (`shield_face`, the bang ahead) or hunched with both arms over
  the head (`shield_duck`, behind). Standing people only; a walker keeps walking (the motion-4 flinch already jerks it); the dead don't.

Poses (also by hand): `blast_air` (thrown back, arched), `blast_air_fwd` (thrown forward), `blast_kneel`, `shield_face`, `shield_duck`.
Internal objects the steps add: `__fly45` (the flying bottle / canister), `__burst45` (the smash).

Opt out / limit: actor `blast: false` (untouched) | `"flinch"` | `"knock"` (the most it takes); explosion `blast: false` or
`blast: { r1, r2, r3 (heights), stay: true (the thrown stay down) }`. An actor with its own `hit` / `down` / `fall` / `strike` / `burn`
near the bang is left as written. One whose later `go` / `pose` steps fall inside its knock-down is reported by validate ("blast /
molotov / smoke (motion 45)") — move them after the `rise`. Crowds: the explosion's crowd `kill: { r, r2 }` as before (tanks-rail.md).

## Molotov

Props: `molotov { color? ("#5f7f4a" green glass, "#8a5a2a" brown), rag?, fill? }` (upright in the fist), `lighter` (the old prop).
- step **`light_molotov: true | { dur? (1.0), lighter?: false }`** — pose `molotov_light` (the lighter in hand 0 at the rag), the rag
  catches at 0.6 × dur and burns (a flame riding the rag, a `carry_fire`), then pose `molotov_hold`. Gives the bottle to hand 1 if empty.
- step **`throw_molotov: { to: [x, y] (where it smashes, on the floor), dur?, arc?, spread? (m, 1.6: the pool's radius), burn? (s, 7),
  h? (flame height in figure units, 0.85), id?, kill?: ["<key>"] | "auto" | false, crowd?: false, smoke?: false, after? }`** — overhand
  (`grenade_throw_wind` → `grenade_throw`, released at t + 0.34); the bottle spins along the arc, its rag streaming fire and smoke; it
  smashes (glass, a fuel splash, a small whoomp), the pool spreads and catches at once — a `fuel_sheet` (id `molotov_<key>_<n>` or `id`):
  flames, glow, char that stays, a pool-sized smoke column; it dies down after `burn`. Not lit before = lit already.
- **The dead in it catch fire** (the existing actor `burn`: flames, a burning stagger, the fall, smoulder): `kill: "auto"` (default) =
  every dead actor the fire reaches, when it reaches it; a list = those, even outside it. **Crowds**: every zombie crowd gets a burn wave
  on the fire (`kill: { fire: id, burn: true }`) — only members the fire reaches catch (`crowd: false` = none).
- object **`molotov { from: [x, y], to, at (the release), …the same keys }`** — one thrown from off frame.

## Smoke

- **`room_smoke { box: [x0, y0 (ceiling), x1, y1 (floor line)], at?, fill? (s, 8), low? (y of its lower edge at the end; 0.55 down the
  box), from?: [x, y] (it runs along the ceiling from there first), color? ("#4f4b47"), alpha? (0.74), haze? (0.28), roll? (px/s 18),
  clear?: [t, dur], react?: false, layer?: "back" }`** — a dark layer with a billowing lower edge that comes down from the ceiling, drawn
  OVER the figures (a real layer, not a fade). At motion 45 each standing person it reaches covers the mouth and nose (`smoke_cover`) when
  the edge reaches the face, and crouches under it (`smoke_crouch`) when it comes below the chest; they cough (foley). A walker keeps its
  gait — write a low gait yourself (`crawl`, `sneak`, `low_crawl`); actor `smoke: false` = no reaction.
  **Soft edges (H2-E045 pass D, 2026-12-06):** at motion ≥ 55 (or `soft: true | px` on any level) the dense top and the haze band are
  blurred (`soft` px, 34): a box narrower than the frame no longer reads as a grey rectangle with hard sides / top / band; `soft: false` =
  the old hard layer. `smoke_path` billows are blurred by `soft` × w (0.13; was 0.05 — a hard-edged column).
  **H2-E045 pass E:** a soft layer's billows along the edge are soft too — no outline, blurred (0.45 × `soft`), each its own size, height
  and drift (a rigid row of identical scalloped cartoon puffs ran along the top of the frame, look2 28:21). E045 shots still at motion 54
  need `soft: true` on the room_smoke.
- **`smoke_grenade { x, y (where the canister lies), at, dur? (12 s of pouring), color? ("#d8d6d0"; coloured "#d06a3a" / "#6a8fd0"),
  spread? (m, 4), dir? (±1), can?: false }`** — the canister on the floor, a jet hissing out sideways, billows piling up and rolling out
  along the ground into a wall that hides what is behind it, thinning over 6 s after `dur`. Step **`throw_smoke: { to, pour? (12),
  color?, spread? }`** — the same overhand throw with a `smoke_can` in hand 1, the canister pours 0.3 s after it lands.
- Poses for writing it by hand: `smoke_cover`, `smoke_crouch`, `cough` (+ cycle `cough_bent` = bent over, fist at the mouth; cycle `cough` = the H2-E039 standing cough), `hand_over_mouth`, the motion-23 tired poses.

## Aftermath that stays

- **`scorch { x, y, w? (160), h?, alpha? (0.78), debris? (n lying), smoulder? (3 wisps | false), embers?, column?: true | { h, alpha },
  age? (s since it happened: wisps / embers / column thin out over ≈ 60–90 s), grow? }`** — on the ground behind the figures.
- **`stage.aftermath: [{ x, y (ground), size (the blast's fireball px / the fire's width), kind?: "blast" | "fire", age?, debris?,
  column? }]`** — a scorch per entry (debris lying for a blast, the thin column while young). **h2-merge's carry pass writes it** (cast
  motion ≥ 45): every explosion / molotov pool of a shot is carried into the next stage shots on the same plate in the same scene (entries
  marked `auto`, re-made each run; your own entries are kept). Another plate of the same place (another angle) or a later scene: write it
  yourself.

## Foley (motion 45, FOLEY_V 10)

Heard from the engine's own events (no hand cues): every blast (`bang-near` / `bang-in` on indoor plates / `bang-far` when the fireball
is small on screen) + `debris-fall` after a big outdoor one; a fire catching (`ignite` for a pool / sheet, `ignite-small` for a lit rag or
a flame-jet burst); a burning bottle thrown (`throw-burn`) and smashing (`glass-smash`); a fire on screen ≥ 5 % of the frame width = a
crackle bed cue every 2.7 s (`fire-bed`, `fire-roar` when it fills a quarter of the width); a smoke grenade hissing; coughs in room
smoke. A planned SFX of the same class covers it (foley-lib PLAN_CLASS: bang, debris, ignite, smash, throwb, firebed, hiss, cough) —
so a hand-placed explosion / crackle ambience is never doubled.

## Limits

- `facade_blast` keeps its own fire; `floor_charge` is a white blast with no fire and no throw (throw him by hand, as before).
- A walker reached by room smoke does not change its gait; moving actors in the far zone only get the motion-4 flinch.
- The thrown landing is on the ground at the actor's own depth (no walls / rails stop the flight); a blast next to stairs throws along
  the flat — give `blast: false` and stage it by hand there.
- The aftermath carries on ONE plate; it does not follow a cut to another angle of the place.

## smoke_path / fog_bank from below (H2-E045 pass B, 2026-12-05, no motion level, opt-in)
Module `channel/h2/src/stage/99t_e045b_3smoke.js`; demo `episodes/H2-E045_parish-priest-shrine_zombie/h2/_engine_B/b_smoke.json`.
- **`smoke_path { path: [[x, y], …] (the route the smoke's head travels: from the fire UP the cliff face into the window), from?: [[x, y], …]
  (the fire line: plumes rise from it into the stream's foot), at? (0), speed? (px/s, 140), w? (px at the foot, 150), grow? (1.8 × at the
  head), density? (0.85), color? ("#3d3936"), edge? (halo, "#262322"), reverse?: { at, to: [[x, y], …], speed? } (the wind swings round:
  the stream bends at its head and pours along `to` — back down into the grotto / the conduit), fill?: "<room_smoke id>" (that
  room_smoke's `at` is set to the moment the head arrives at the end of the route: the grate view fills, then the coughing), until?, fade?
  (3), front?: true }`** — a thick soft stream of billows flowing along the route, swelling as it climbs, thinning at the head. Behind the
  figures by default. Give the fire under it `smoke: false` (path_fire / fuel_sheet) so the two columns don't double.
  `H2Stage.E045B.smokeArrive(o)` = the arrival time. Day 27 camera I / the grotto: the 45 m fire line = `path_fire`, this stream up the
  face; the inside = `room_smoke` with `fill` naming it.
- **`fog_bank { from: "below", edge? (y: the rim / col edge it comes up over; default `bottom`), top? (y it climbs to, 300), at?, dur? (6),
  density?, until? / fade? }`** — the cloud rises from below the edge with a billowing top, the far layers first, and spills over toward
  the camera (the layers still sort with the figures: a figure behind more layers greys out). Day 47 the cloud coming up over the col.


## H2-E044 pass B — escalator trench effect (`trench_fire`, 2026-12-06, opt-in)
- **OBJ `trench_fire { id, quad: [nearL, nearR, farR, farL], at?, delay?, runDur?, rows?, h?, flare?, topBlast?, draft?, twin?, smoke? }`** (`99zw_e044b_3fire.js`) — King's Cross inclined wooden-escalator trench flashover: road flare sputters on bottom grease/timber (`delay`), then a perspective-foreshortened sheet of multi-tongue flame accelerates upslope (`runDur`), bursts out of the upper ticket-hall mouth (`topBlast`), pulls lobby draft streaks (`draft`), and ignites `crowd` + `crowd_sea` row-by-row via `kill: { fire: "<id>" }`. Full keys & example in `guide/set-pieces.md` "H2-E044 pass B".
