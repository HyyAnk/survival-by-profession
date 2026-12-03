# Climbing and crossing — fences, walls, gates, roofs, ladders (climb pass, 2026-11-24)

**Camera for every climb (owner 2026-11-25, H2-E039 7:58: "cảnh trèo lên chỉ nên là 1 cảnh wide có người leo lên thay vì paralax làm cảnh méo"):** a climb (ladder, tower, wall, fence, rope, pipe, a heap) is ONE steady WIDE shot — a still camera with the whole climb, foot to top, in frame — and `stage.parallax: false`; every shot of the same climb on that plate keeps the same still camera (carry runs them as one take). Never push in / tilt up after the climber or zoom to 1.5–2 on the ladder: the plate parallax warps the painted ladder / tower / wall.

Before this pass climbing existed only in pieces (the ladder gaits `climb` / `climb_back`, climb_cab, climb_sill, the E039 boost /
drop_down, haul, water climb_out, hang / ledge poses) and **nothing measured a fence / wall / car / roof edge**: planners placed hands
by eye and figures walked straight through painted fences. Now an obstacle is measured once per plate (like a door), and ONE step
crosses it — the engine puts the hands ON the painted top edge, the feet on its face, takes the body over, lands it, hides what is behind.

| Script says | Write |
|---|---|
| "He vaults the wall", "over the fence", "scrambles over", "climbs the gate", "ducks under the barrier", "squeezes through the bars" | `cross { obstacle }` (`how` only to force one) |
| "Up onto the roof / the wall / the car", "up the drainpipe / the rope / the ladder", "hand over hand up the wall" | `climb { obstacle }` (`dir: "up"` by default) |
| "Jumps down", "lowers himself off the edge and drops" | `climb { obstacle, dir: "down", how?: "jump" \| "hang_drop", to? }` |
| "Gives her a leg up", "pulls him up onto the roof", "passes the rifle over first" | `boost: "<ally>"`, `help: "<ally on top>"`, `pass: { to }` on the step |
| "The dead press against the fence", "fingers through the wire", "arms through the bars", "the fence gives way" | dead step `press { obstacle, collapse? }` |
| "A hand grabs his ankle as he climbs" | `cross / climb { …, grab: { by: "<dead>", free?: "kick" \| "pulled" } }` |

Step keys: step `cross`, step `climb`, step `press` (on the dead). Engine: `channel/h2/src/stage/99v_climb.js` (no rig module: the climbing skeleton is solved in the stage). **No motion level** — every key
and step is new; shots without them draw exactly as before (all stored regress sets identical). Demos (engine check, not the video):
`episodes/H2-E018_teacher_zombie/h2/_demo/climb_gen.mjs` → `climb_wall.json` (a low stone wall at four levels + an injury, back over toward
the camera, up / down), `climb_fence.json` (the 3.4 m chain-link gates: up the mesh and over, the dead pressing behind, ankle grabs),
`climb_up.json` (a site cabin roof: pull-up + jump down with a roll, boost + help from above + hang-drop, ladder, rope),
`climb_drawn.json` (engine-drawn fences: a side-on crossing with a slung carbine and a pass over, the dead pressing until it falls, a
fence pushed down by its pressers), `climb_bars.json` (a guard rail + the dead's arms through a barred gate), `climb_holds.json` (a
drainpipe, hand / foot holds), `climb_gate.json` (one fault per gate code). Previews:
`node pipeline/h2/preview.mjs episodes/H2-E018_teacher_zombie --file h2/_demo/climb_<name>.json --tag cl_<name>`. Regress set `climb_check`.

## Obstacles — measured like doors

`plates_meta[plate].obstacles[name]` (every light variant of the place gets the same obstacles), or per shot `stage.obstacles` (an object
`{ name: {…} }` or an array with `name`):

```json
"obstacles": {
  "wall_r": { "kind": "wall", "line": [[1070, 727], [1920, 727]], "top": [[1070, 657], [1920, 656]], "w": 16, "h": 51 },
  "gates":  { "kind": "fence_chain", "line": [[470, 772], [1440, 772]], "top": [[470, 437], [1440, 437]], "w": 2, "gaps": [[0.45, 0.55]] }
}
```

- `line` = the FOOT line (where it stands on the ground), `top` = the painted TOP edge, **`line[0]` under `top[0]`** (the hands are put on the
  top at the same fraction along it). `h` (figure units, 100 = a person) is optional: the engine measures it from line / top and the
  ground scale, and warns when a written `h` disagrees (re-measure).
- `kind`: `fence_chain` (mesh, see-through) · `fence_bars` / `gate` / barrier (bars, see-through) · `wall` · `sill` · `crate` · `car`
  (solid; one can stand on them) · `roof_edge` (climbed onto, never crossed) · `pipe` · rope · ladder (climbed along: `line` = its foot,
  `top` = its top; a ladder's two rail feet / tops).
- `w` (units): thickness (wall 14, crate 34, car 46, fence 2 …: how far the body goes before it drops). `see_through`: `true` / `"mesh"` /
  `"bars"` / `false` (the kind's default otherwise). `gaps: [[u0, u1]]`: open spans (a gate standing open — walking through is fine
  there). `holds: [[x, y] …]`: hand / foot holds up a wall (`how: "holds"`). `color` / `cell` / `bars`: the mesh / bars drawn over a body
  behind a painted see-through obstacle. `occl: false`: no plate cut-out. `onto` (ladder / pipe / rope): the obstacle it leads onto (its top
  is where the climber ends). `surface`: an existing ground id for the top (else a ground of its own, the size of its foot line).
- **Engine-drawn obstacles** need no measuring: every fence / barrier (the top from its `h`), ladder (rail spacing `w`), rope
  (lower end → anchor) and site_cabin (its front wall's roof edge) object with an `id` is an obstacle of that name.

**Measuring** (like `plate_zoom.py` for doors):

```
python pipeline/h2/obstacle_zoom.py <ep dir> <plate> x0,y0,x1,y1 out.png --line x,y,x,y --top x,y,x,y --name wall_r --kind wall --w 16
```

draws the foot line (green), the top edge (magenta) and the uprights over the enlarged plate (the plate's other obstacles thin), prints the
height at both ends in figure units and the entry; `--write [--also <twin>,<twin>]` stores it in plates_meta.json. Measure the top where
the hands go (the front edge of a wall's coping, a fence's top rail), the foot where the face meets the ground (not the grass in front).

## `cross { obstacle, at?, how?, to?, dur?, land?, gait?, run?, boost?, pass?, grab?, view? }`

- `at`: where along it — `u` (0..1), a stage x (a line across the screen) or y (a line running into the picture), or `[x, y]`; default the
  actor's own x / depth. `to`: the landing spot (default ≈ 22 units beyond the far face). The run-in is automatic: the actor goes to the
  take-off point first (sprint before a vault, run / walk otherwise; `gait`, `run: s` to force), then crosses. `t` = when it sets off.
- **Front-on** obstacles (the line runs across the screen) are crossed into / out of the picture: seen from behind (back view) going
  away, from the front coming toward the camera. **Side-on** ones (the line runs into the picture) are crossed across the screen in
  profile.
- `how: auto` picks by the height in THE ACTOR'S figure units, its combat level (cast `combat`, `stage.combat`) and its injury state
  (motion 47, cast `injury` / the shot's `injury`):

| height (units) | ELITE | SKILLED | ORDINARY | bad leg | bad arm |
|---|---|---|---|---|---|
| ≤ 24 | `step` (a high step) | `step` | `step` | `step` | `step` |
| ≤ 58 (waist) | `vault` (a hand on top, legs swung over) | `vault` | `vault` ≤ 40, else `scramble` | `scramble` | `vault` one-handed |
| ≤ 92 (chest) | `mantle` (wall) / climb_over (fence) | same | `scramble` (belly on top, legs over one by one) | `scramble` | `scramble` |
| fence ≤ 230 | climb_over (≥ 112: up the mesh first, toes and fingers in it) | same | same, slower | slower | warns: boost |
| wall > 92 | `pull_up` (jump, hang, pull, press, a knee on top, over and down) | same | same — warns over 110 | slower | warns: boost / `help` |

  Also `under` (bent double under a barrier's top rail, a hand on it), `squeeze` (side-on through a narrow gap), boost (with `boost:`).
  Durations: SKILLED is the base, ELITE × 0.78, ORDINARY × 1.32; a bad arm × 1.4, a bad leg × 1.3, ribs × 1.15; tall fences take longer.
- A drop from high (> 118 units) ends in a forward roll (tuck_roll) for ELITE / SKILLED unless `land: "crouch"` or the next step follows
  at once.
- **Occlusion** (automatic): a solid PAINTED obstacle crossed into / out of the picture gets a plate cut-out along its face (foot line →
  top edge) — a body behind it is hidden below the top; the plate's own occluder over it (`fg`) is used instead when there is one (its
  depth, its look — e.g. island_gate_day's 0.4-alpha gate). A painted see-through one draws its mesh / bars over the body behind it only
  (masked to the figure's drawing). Engine-drawn fences sort with the figures by themselves.
- **Hands**: a long weapon in hand (rifle, carbine, shotgun, axe, bar …) is slung for the climb when the actor has a loadout slot for it
  (motion 21, cast body loadout / `body_add`: stow before, draw after); otherwise the gate says LONGGUN — sling it, pass it over
  first (`pass`), or drop it. A pistol / knife stays in the hand.
- `pass: { to: "<ally>", item?: "prop" | "prop2" }` — before the climb the item goes up to the top edge, the ally's hand comes up and
  takes it (the ally should stand at the far side / on top); the climb starts 1 s later.
- `boost: "<ally>"` — the ally runs to the face beside the take-off, cups its hands (boost_low → boost_high); the climber's foot goes
  into them and is lifted, hands to the top, then over (a scramble for ORDINARY / a bad leg, else a mantle). The cupped hands are read
  from the ally's own poses, so foot and hands meet.
- `grab: { by: "<dead>", at?: 0.42 (fraction of the climb), free?: "kick" | "pulled", dur? }` — the dead one comes to the face (a shamble)
  and reaches up; its hand closes on the trailing ankle (the foot is held there, pulled down), the climb stops; `kick`: the free foot
  stamps at its head three times, the last one knocks it down (it gets up 1.5 s later), the climb goes on · `pulled`: dragged back down the
  face, flat on the near side (`down`, then `rise`).

## `climb { obstacle, dir?: "up" | "down", how?, at?, to?, dur?, onto?, boost?, help?, view? }`

- Up (onto a wall / crate / car / roof edge, ending on its top): `mantle` (≤ 70 units: hands on top, a jump, a knee on it, stands up) ·
  `pull_up` (higher: the hang, the pull, a knee onto it, kneel, stand) · boost · `help: "<ally on top>"` (a haul: the ally on top grips
  the hand and pulls the climber over the edge — haul's own drawing) · `holds` (hands and feet move from hold to hold, `obstacle.holds`).
  The climber ends ON the top: its ground becomes `"ob:<name>"` (the size of the foot line) and it is drawn in front of the obstacle while
  it stands there.
- Along: ladder (hands on the rungs, one hand moves while the other holds, feet three rungs lower; steps off onto `onto` at the top) ·
  `pipe` (a drainpipe: hands round it, feet against the wall) · rope (hand over hand, legs round the rope). Down the same way with
  `dir: "down"`.
- Down from a top: `jump` (crouch at the edge, the jump, the landing — a roll from high for ELITE / SKILLED) · `hang_drop` (crouch, hands on
  the edge, turn to face the wall, lower to arm's length, drop, land). Default: `jump` up to 70 units, `hang_drop` above (ELITE jumps).

## The dead and obstacles — `press { obstacle | obj, at?, dur?, until?, gait?, go?, collapse? }`

The dead cannot climb (a `cross` / `climb` on one of them is ignored, gate DEAD — a heap is crowd climb_over, guide set-pieces). With
`press` they shamble to the face on their side, turn to it and lean on it, rocking, hands on it:
- chain-link (painted or drawn): hands on the mesh at chest height, grey-green fingers hooked through it in front of the mesh;
- bars (painted `fence_bars` / `gate` / barrier): a gap_arms of their own (barricade pass) — the body seen only between the bars, arms
  out through them toward the camera;
- a low wall: hands over the top edge.
- An engine-drawn fence / barrier bulges toward the pressers' other side (≈ 7° at most) and keeps juddering while they press; climbers
  make it sway. `collapse: t` (or the fence's own fall keys) brings it down flat at t (dust along the base and where the top lands) and
  the pressers stumble on over it.

`press: { obj: "<id>" }` naming an object that is NOT an obstacle (a pushable of the crowd-push pass) is left as written for that pass —
no warning, no acting here.

## The response — pressure → bulge → give → fall (reusable API)

One model for "pushed until it gives": every pass that pushes on an obstacle uses it instead of copying it.
- On an engine-drawn fence / barrier, plain keys: `pressure: [[t, 0..1]]` (written by a plan or by another pass at mount: a crowd, a car
  nosing in), `give?: 0.85` (the pressure it gives way at; > 1 = never), `giveDur?: 0.8` (s held at / over it), `fallDur?: 0.7`, `dir?`
  (1 = falls toward the camera). The dead in `press` add ≈ 0.2 each (eased in / out); with only pressers and no `pressure` key it never
  gives by itself (`press.collapse` or the fence's own `fall` keys bring it down). It bulges up to ≈ 7° (fence `lean` 0.13) juddering,
  then — the pressure held over `give` for `giveDur` — falls flat (`fall` keys made for it: dust along the base and where the top lands).
  A written `fall` always wins. Climbers add their sway on top.
- In code: `H2Stage.CLIMB.response({ pressure: (t) => v | [[t, v]] | v, dir?, give?, giveDur?, fallDur?, maxLean?, fall?, t0?, t1?, seed? })`
  → `stateAt(t)` = `{ pressure, lean, dir, fallT (null = never), fall (0..1), fallen, rest: "flat" | null, fallKeys }` — pure,
  deterministic (the give is found by a 30 fps scan of `t0..t1`). `H2Stage.CLIMB.fenceState(o, t)` = the same for a fence / barrier object
  in a mounted shot (its `pressure` + pressers + `fall`); after each draw the object also carries it as `o._clState`.
- Carry to the next shot on the same plate: `H2Stage.CLIMB.carryOut(o, tEnd)` → `{ fall: [[0, 1]], dir }` (it lies flat) or `{ lean, dir }`
  (still bulging) or `{}` — write those keys on the same fence in the next shot.
- `H2Stage.CLIMB.obstacles(S)` → `{ name: { kind, line, top, see, w, stand, gaps, holds, obj, … } }`; `CLIMB.stands(ob, t)` = still up (a
  drawn fence that has started to fall no longer blocks: cross-check skips it); `CLIMB.geom(S, ob, at, P)` = the crossing point
  `{ u, L, T, sc, dirL, topD, hU }`.

## Sound (auto foley, FOLEY_V 12)

From the engine's own events (`H2Stage.CLIMB.events` → `pipeline/h2/foley.mjs`, block "climb"): hands / boots on a chain-link fence
("climb-fence"), on steel / bars / a car ("climb-metal"), on a wall ("climb-wall"), on a rope ("climb-rope"); an effort grunt on the pull
("boost-grunt"); the landing ("land-feet"); a roll ("fall-soft"); a chain-link fence rattling under a climber ("fence-rattle"); the dead
hitting it ("fence-hit", bars: "grate-clang"); a drawn fence straining under them ("fence-strain") and going down ("fence-collapse"); the
kicks at a grabbing hand ("swish-light" + "hit-blunt"). One cue per actor and sound within 0.22 s. Recipes in `pipeline/foley-kit.mjs`
(cut from the library, no new recordings).

## The gate — `pipeline/h2/cross-check.mjs`

`node pipeline/h2/cross-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--shots a,b]` — every shot on a plate with obstacles (or
with a cross / climb / press), drawn by the engine at 10 fps. h2-merge runs it (`h2/cross_check.json`). Fix every line:

| code | meaning | fix |
|---|---|---|
| THROUGH | feet cross a measured obstacle's foot line with no cross / climb then (a drawn fence once it is going down does not count) | `cross { obstacle }`, go round, or through a `gaps` span |
| HANDS | a hand > 2.5 units off the painted top at a hold (out of reach) | re-measure the top / take off nearer / another `how` |
| INJURY | a vault on a bad leg, a pull-up / climb-over / rope / pipe with a bad arm and no boost / help | boost, `help`, another way |
| HIGH | > 140 units alone, ORDINARY over 110 alone, a bad arm on a tall one | boost / `help` / a ladder |
| LONGGUN | a long weapon in hand with no loadout slot and no pass | loadout slot (motion 21), `pass`, `drop` |
| DEAD | a cross / climb on one of the dead | `press`, a heap, crowd climb_over |
| NOOB | an obstacle name the shot does not have | measure it / fix the name |
| WARN | the rest (a written `h` that disagrees with line / top, a crossing inside an open gap, a failed mount) | read it |

`validate.mjs` prints the same pass warnings per shot (`climb: …`).

## Known limits (2026-11-24)

- A PAINTED chain-link fence never moves (no sway / bulge / collapse: the plate cannot bend) — use an engine-drawn fence object when
  the fence must shake or fall. Its mesh over a body behind is the pass's own (diamond lines in `color`, `cell` px), not the painted one.
- Front / back views: climbing legs are 2-D (knees lift / splay a little like a frog on a ladder); free legs pointing toward / away from
  the camera are drawn straight and foreshortened. Side views read best for long climbs.
- The engine-drawn fence's bulge is a 2-D lean of the whole fence (fence lean), not a dent where each dead one presses; the pressers'
  hands sit on the upright face (a few px off the leaning mesh at the peak).
- The booster stands beside the climber (side-on, facing it); in a front-on crossing the two overlap a little.
- `pass` hands the item from top edge to hand; it does not fly. A thrown bag over the wall = motion 21 toss.
- A grab during `climb` up a ladder / pipe / rope is not supported (crosses and wall climbs only).
- Under PLX28 parallax (motion 28 WebGL plate) the mesh mask follows the figure, not its parallax wrapper — check a moving camera.

## Head-on steps (H2-E037 pass C, 2026-11-29)
The stair model (`grounds[].line` + `steps`, motion 6) is SIDE-ON: the treads' height is read along screen x. A flight seen head-on (porch
steps going up INTO the picture: its line nearly vertical on screen) breaks it — off the few-px-wide line the feet height extrapolates by
hundreds of px, and any foot within 60 px of the line takes it (figures in the yard beside the church porch drew ~150 px low, legs
stretched). The engine warns (validate: `climb: <id>: STAIRS — the flight's line runs into the picture`) on a `steps` line with
|dx| < 0.5·|dy|. Measure a head-on flight as an `area` (or `poly`) ground with its own size line and NO `line` / `steps`:
`{ "id": "porch_steps", "area": [x0, y0, x1, y1], "ground": [[y_top, px], [y_bottom, px]] }` — the root walks up the screen as he climbs and
the size follows. Shots keep `ground: "porch_steps"` on their `go`s. Module `99z_e037c_kit.js`; demo `_engine_C` `C6_steps_old` / `C6_steps`.

## Hanging from a lift's edge (H2-E037 pass D1, 2026-11-30)
No motion level: new step names only — step `hang`, step `hang_regrip`, step `hang_grab`, step `pull_over`, step `mantle` (the hanger),
step `lean_over_rail` (the attacker). Module `channel/h2/src/stage/99z_e037d_hang.js` (mount hook `e037d_hang`, onJoints `e037d_hang`,
OBJ `__hang37d` = the dust, `H2Stage.HANG37` events / quiet / plan). For RIDERS of a `scissor_lift` (`ride: "<lift id>"`, a `deck@u@v`
seat; guide set-pieces "The scissor lift"). Every hand / hip / foot point is EDGE-LOCAL (metres out from the platform's end edge, up from the
deck, across) mapped through the lift each frame: the hands never drift off the edge through a rise / sink, sway, shake or jolt. Side view:
the END edges of a lift at |yaw| ≲ 40° (validate warns otherwise). The lift gets a sway impulse at the catch, a regrip, the release and the
mantle (its own `rail-rattle`).

| Script says | Write (on the rider) |
|---|---|
| "the jolt throws you both against the rail" | lift `estop` + `jolt`, both riders `knock: { d: 0.3, dir: ±1 }` at the jolt (pass C) |
| "your boots skid off the edge, you're hanging by your fingers" | `hang: { from: "slip" }` (or `true`) — skid, fall onto the deck, out feet first under the end rail, the fingers catch (≈ 0.85 s) |
| (the next shot of a cut, already hanging) | `hang: { from: "already", side: "end0" }` at t 0 |
| "one hand lets go and re-grabs" | `hang_regrip: { hand: 1 }` |
| "he leans over the rail, teeth snapping at your knuckles" | the attacker: `lean_over_rail: true` (a rider of the same lift; give him `deck` keys toward that end first) |
| "you grab his vest" | `hang_grab: { target: "<his key>" }` |
| "you pull — he tips over your head, falls nine metres, lies still" | `pull_over: { target, drop_to?: [x, y] }` (writes his fall: ≈ 1.4 s from 9 m, lands on his back, eyes closed, dust puff, lies still) |
| "you haul yourself back over the rail" | `mantle: {}` (≈ 2.2 s: top rail, the pull, a boot on the deck lip, hips over the top rail, a leg over, onto the deck) |

- `hang` options: `side?: "end" | "end0"` (default the end nearer his deck u), `lat?` (m across; default his seat v), `dur?` (slip 0.85),
  `kick?` (true; false = dangling), `swing?` (1 = the catch swing ×), `expr?` ("terrified" unless he has a later `expr` step).
- `hang_grab { target, hand? (1), dur? (0.3) }` — a one-arm chin-up, the body swung in under the edge, the free hand on his vest.
- `pull_over { target?, dur? (0.9), drop_to?: [x, y] (the floor point under the lying body's hip; default 1.1 m out, 0.45 m nearer the
  camera — the head lies toward the lift), puff? (true) }` — the release is at t + 0.45·dur; the hero ducks in as he goes past, his hand back
  on the edge ≈ 0.7 s later (start `mantle` ≥ release + 0.6 s: validate warns).
- `mantle { dur? (2.2), expr? ("determined") }` — he ends standing on the deck 0.35 m in from that end (his `deck` key + a `stand` pose are
  written for him), facing the platform until his next `face` step (a lift rider's facing is the lift's: give `rideFace` in later shots).
- `lean_over_rail { side? (the hanger's end), dur? (0.45: the lunge to the rail), snap? (true), hip? (0.88 m), lean? (128°), lat? }` — he
  leans out over the MID rail (under the top rail), arms down clawing at the hanger's fingers, jaw snapping (the mouth opens / shuts ≈ 3×
  a second); once grabbed he is pulled further out. He lies where he landed for the rest of the shot (the next shot: a lying dead actor,
  `pose: "lie_back"`, eyes closed — not a rider).
- Occlusion: the hanger is drawn in front of the whole lift (his arms over his head: the hands in front of the face), the leaner between its
  far rails and its near rail (riders' depth), the faller in front of it, the body on the floor at its own depth.
- Foley (no kit change, no FOLEY_V bump; chained into `H2Stage.E037C.events`): `climb-metal` (the boots skid, a regrip, the mantle),
  `lift-jolt-clank` (the fingers slap onto the edge, he hits the rail, the body scrapes over it), `sl-snarl` (the snaps, every 1.5 s),
  `boost-grunt` (the grab, the yank), `swish-heavy` (the body going past), `fall-<plate surface>` (the landing, full volume). `foley.mjs`
  reads no footfalls / falls off the limbs this pass drives (`HANG37.quiet`). Missing SFX for the fill: `fingers-slip-steel-edge` (fingers
  scrabbling on a steel deck edge), `long-fall-whoosh` (a body dropping past, a rush of air), `zombie-teeth-snap` (jaw clacks).
- Limits: the long near / far edges are not built (the hang reads side-on only); a hanger is not a target for strikes / gunfire; the leaner's
  fall needs the hero's `pull_over` (pass C `over_rail` folds a body over the END rail instead).
- Demo `episodes/H2-E037_electrician_zombie/h2/_engine_D/e037D1_gen.mjs` → `e037D1_demo.json` (`D1_wide` / `D1_close` / `D1_fall` on
  `mainaisle_floor_lit`, `D1_high` on `mainaisle_lift_lit`, `D1_already` = the +x end, no kicks); report `_engine_D/engine_report_D1.md`.

## Ground lines, stairs, size blending, resize, jumps (engine pass 3, 2026-10-21)

(moved here verbatim from the core `H2_SHOT_GUIDE.md` on 2026-12-01.)

**Engine pass 3 (2026-10-21):**
- **Several ground lines**: `plates_meta.<plate>.grounds` (or a one-off `stage.grounds`) = `[{ id, area: [x0,y0,x1,y1] |
  poly: [[x,y]…], ground: [[y, px], [y, px]] }]` — a raised cow standing, a stair, a deck on the water, a rooftop. Feet inside
  an area take its size; an actor (or crowd) with `ground: "<id>"` uses that line anywhere; a step `ground: "<id>" | null`
  switches it (climbed up / stepped down). Parlour plates have `stalls` (the raised standing, s 3.1).
  A STAIR flight: an entry with `line: [[x,y],[x,y]]` (bottom nosing → top nosing) and `steps: n` (count the treads on the
  plate) — at motion 6 the feet stand on the treads (without `steps`: on the slope line).
- **Size never jumps**: during a `go` the size blends from the take-off size to the landing size (an `arc` no longer shrinks the
  figure); `go.ground` names the line at the landing.
- **Resize over time**: step `resize: { scale: k | s: px-per-unit, dur, ease }` (× the plate size, or an absolute size now).
- **Jumping / dropping down**: `go: { to, gait: "jump", dur?, arc?, ground? }` — an airborne tuck along an arc (default arc
  ≈ 45 figure units), then a short landing crouch (`land: false` to skip) before the next pose. Poses `jump_air`, `land`.

## unthrough.mjs — THROUGH rows fixed by tool (gate-fix pass 2026-12-03)

`node pipeline/h2/unthrough.mjs <ep> (--part N | --file f) [--write]` (also run by `part-gates … --fix`) fixes cross-check THROUGH rows. For the `go`
that carries a figure over a measured foot line it tries, in order: stopping short (tiny moves), the nearest `gaps` span (detour ≤ 25 %), a
`cross { obstacle, at }` for the living (timed to land before the old arrival and before the figure's next action), a farther gap, then round the
line's nearer end. Each try is drawn and kept only if the figure no longer walks through, no new row appears and it reaches the old spot in time.
The dead never get a cross. Left for hand: figures with no go (emerge from a pile, chase, carry), the dead with no gap (`press`), crossings too slow
for the time, and a hop whose arc crosses the line with both feet on one side (a cross-check false positive). Backup `h2/parts/_bak/`.

## Sliding down a ladder — `climb { how: "slide" }` (H2-E043 pass B, 2026-12-04, opt-in)
`{ t, climb: { obstacle: "<ladder / pipe / rope>", how: "slide", dur?, to?, face? } }` — always DOWN (no `dir` needed): from standing on
the top onto the rails, both hands and both boots on the rails (not the rungs), the body slides down fast — accelerating, a short brake near
the foot — then hops off the foot into a crouch at `to` (default beside the foot), the hands letting go. Default length ≈ 0.12 s per third
of a figure height + 0.55 s (a 40 m crane ladder is still a cut, not one slide: write the slide on the last flight). Only on a vertical
obstacle (a plates_meta `ladder` / `pipe` / `rope`, or an engine-drawn `ladder` / `rope` object with an `id`); on any other obstacle it
warns and falls back to `auto`. A ladder climbed down without `how` stays the rung-by-rung climb. Code: `99v_climb.js` (`CLIMB_HOWS`,
`slideFrame`). Demo `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_B/b_small.json` (B_slide). Day 49 (Tomas + Danny down the fire tank):
one `climb { how: "slide" }` each, ≈ 0.4 s apart, then a `go` with `gait: "sprint"` from the landing.
