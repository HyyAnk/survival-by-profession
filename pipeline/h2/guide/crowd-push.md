# Crowd push: things knocked over by a crowd or the dead (motion 48)

Hordes and panicking crowds used to walk THROUGH painted objects, and painted objects never moved. Only one-off pieces existed:
`crush_rail { push, buckle }` + crowd phase `heave` (H2-E027 / E038, set-pieces.md), `furniture` `topple` + `assault` (barricades.md),
vehicles running down the dead, `plate_tip` (a painted wall / stack coming apart, set-pieces.md). This pass adds ONE model:

| The line | Build it with |
|---|---|
| "The dead pile into the crowd barriers; the barriers go over and they pour across" | a row of `crowd_barrier` (+ the crowd walking at them) |
| "The cabinet across the door rocks, then crashes down" (a PAINTED thing) | OBJ `pushable { name }` (plates_meta) or `{ quad, poly, twin }` |
| "Panic: the market stalls go over, fruit everywhere, people trip" | `stall`, `street_sign`, `cone`, `camp_tent`, `cart` in the crowd's path |
| "The shop window bows, cracks, bursts — they flood in" | `glass_pane` (code) or a painted pushable with `glass: true` |
| "You shove the shelf over onto them" / "kick the bin at it" | actor step `shove_obj { obj }` / `{ obj, kick: true }` |
| "You put your shoulder to the barrier and hold it" | actor step `press { obj, until }` (counts against the crowd's push) |
| "You drag the barrier down in front of them" | actor step `topple { obj, dir }` |
| "The truck ploughs through the cones and barriers" | nothing to write: a `vehicle` whose path hits a pushable knocks it |
| "Three shots later the barriers still lie there" | cast.json `carry: 1` → carry.mjs writes `stage.pushDown` (or `down: true`) |

Engine: `channel/h2/src/stage/99v_crowdpush.js` (mount post hook `crowdpush48`, a chained crowd member hook `C._e25`, frame hook
`crowdpush48_card`, `H2Stage.PUSH`). Cartoon, never gory: dust puffs, cans and fruit rolling, glass shards — no blood.

## What is pushable

**The 3-D kit** (pushable by default; `pushable: false` pins one): drawn in the plate's perspective (the furniture projection of motion 46:
one unit at its floor point = the plate scale), sorted with the actors at its floor point. Keys every kit object takes: `x, y` (the floor
under its middle), `yaw` (deg, 0 = its front to the camera), `color`, `w` / `h` (units, 100 = a figure ≈ 1.8 m), `size` (×), `id`.

| type | size (units) | mass | how it goes | own keys |
|---|---|---|---|---|
| `crowd_barrier` | 128 × 40 × 61 | medium | wobbles, skids a little, tips about its long edge | — |
| `road_barrier` | 111 × 33 × 45 | heavy (concrete) / medium (`material: "plastic"`, red) | only creeps under a press; a vehicle shoves it round | `material` |
| `cone` | 22 × 22 × 39 | light | kicked aside, tumbles, rolls | — |
| `bin` | 32 × 40 × 56 | light (empty) / medium (`full`) | tips, the lid flips, rubbish spills | `full` |
| `cart` | 60 × 32 × 62 | light | rolls away (coasting), turns a little | `full` (goods in it) |
| `street_sign` | 34 × 30 × 56 (A-frame) / `style: "post"` 40 × 124 | light / heavy | A-frame folds flat; a post sign's panel SWINGS while pressed, the post tips only under a big press | `style`, `face` (panel colour), `board`, `swing: [[t, deg]]` |
| `stall` | 100 × 45 × 122 | medium | tips, canopy and all; fruit spills | `canopy`, `canopy2`, `cloth` |
| `shop_shelf` | 67 × 28 × 100 | medium | tips; goods spill | `goods: "cans" \| "boxes"` |
| `scaffold_tower` | 139 × 67 × 222 | heavy | rocks; goes over only under a big press, a vehicle or `force` | — |
| `glass_pane` | 60 × 4 × 110 | medium | cracks (twice) under the press, then bursts: shards fly and lie; no tipping | `frame: false`, `frameColor`, `glassColor` |
| `camp_tent` | 100 × 76 × 62 | light | folds: the ridge sags and leans the way it is pushed | — |

(The engine already had `barrier`, `shelf`, `scaffold`, `tent`, `sign` — those names keep their old drawings; see "Older objects".)

**A painted thing**: OBJ `pushable { name }` reads `plates_meta[plate].pushables[name]`, or the same keys written on the object (a one-off):

```json
"pushables": { "cabinet": { "quad": [[302, 558], [440, 535], [440, 880], [311, 963]], "poly": [[214, 552], [420, 530], [441, 535], [441, 882], [312, 966], [214, 957]],
  "depth": 30, "twin": "prep_cabinet_none_night", "side": "#2f3d45", "mass": "medium", "fall": "right", "spill": "bottles", "fg": ["cabinet"] } }
```

- `quad` = its FRONT face as painted [TL, TR, BR, BL]: BL → BR is its foot line on the floor (the edge it stands on), TL / TR above them;
  `poly` = its whole outline (front + the side / top that show); only `poly` → quad = its box. Measure like a door:
  `python pipeline/h2/plate_zoom.py h2/plates/<plate>.jpg x0,y0,x1,y1 out.png --step 20 --quad x,y,…` (stage px).
- `depth` (units, 20), `side` (the colour of its unpainted faces — back, sides, top — pick it from the painting), `kind` (a kit name: takes
  that kind's mass and spill), `mass`, `fall`, `spill`, `glass: true` (cracks / bursts in place instead of tipping), `mode: "slide"`.
- The cut-out is the painting itself, mapped through the plate's camera (two affine triangles of the front plane; the outline clipped on
  top) as it rocks, tips, slides; its other faces are flat `side` colour, so a thing falling FACE DOWN shows its plain back — realistic.
- **Plate prep (the gap it leaves)**: best = a pixel-locked twin painted WITHOUT it (`twin`, the `base` mechanism of h2-plates — same
  camera, same light; build / preview ship it by themselves). Else `patch: { from: [dx, dy] }` (plate copied from an offset — only over
  plain floor / wall). Else a soft blurred shadow patch (reads as "a dark mark where it stood"; fine far away, weak close up).
- `fg`: the ids of plate occluders (`h2/fg/<plate>.json`) cut from the same thing — hidden from the moment it moves.
- Every light variant of the place gets the same `pushables` (and its own twin).

**Obstacles of the climbing pass** (`plates_meta[plate].obstacles`, guide/climbing.md: `line` = foot line, `top` = painted top edge):
an obstacle with `pushable: true | { mass, fall, … }` is a painted pushable cut along its face (line → top). A SEE-THROUGH one (chain-link,
bars: the obstacle's `see`, or `see: "mesh" | "bars"` on a painted pushable) cannot be cut out — its picture is mostly what lies behind it —
so once it moves it is drawn in code (posts, rails, the mesh diamonds or the bars in its `color` / `cell`) and the gap is the plate blurred;
without a twin the painted posts still show as a soft smear: give a see-through painted fence its `twin`. At motion 48 every solid
obstacle (fence_chain, fence_bars, gate, barrier, wall, crate, car) holds crowds at its face even without `pushable` (pinned: it never
moves); `gaps` (open spans) let them through. Read through `H2Stage.CLIMB.obstacles(S)` — nothing is copied.

**Older objects** with `pushable: true | { mass, fall, … }` are driven through their own keys (only keys the plan left empty):
`furniture` (topple via `_top46`, skid, shake), `crush_rail` (`push` judder, `buckle`), engine-drawn `fence` / `barrier` with `from` / `to`
— through the CLIMBING PASS'S RESPONSE (guide/climbing.md "The response"): our count goes in as its `pressure` keys (net push ÷ (hold +
4), 0..1), its own pressers add theirs, ITS give (0.85 held 0.8 s) decides when it goes; a shove / topple / vehicle / `give_at` of ours
becomes its fall keys; its wrapped draw bulges, judders and drops it, we read the result back (crowds held / released, sound). Without the
climbing pass in the engine: E020 barrier `lean` / `push`, fence `lean` / `fall` / `dir` from our own timeline; E020 `shelf` (`tilt`, `dir`), E019 `tent` (`sag`, `shake`), and any
other type with `x, y` (E030 `scaffold`, …): tipped as a flat card about its foot (`pushable: { w, h }` in units).

## The press

Pressure is counted every 1/30 s, a pure function of t (seek-safe):
- **crowd members** — their UNBLOCKED paths: a member that reaches the face (within ≈ 9 units of it, inside its length) presses until
  it gives; a runner counts up to 2.5 (its speed at the contact), an animal 2;
- **actors** walking into it (never held: plan them round it, or `cross`); `press` steps 1.5 each; object key
  `press: [{ t, until?, by?: "<crowd id>" | crowd index | ["actor"…], from?: "front" | "back" | "left" | "right" | [x, y], n? }]`
  (a packed crowd leaning on it — `from` = the side the pressers are ON; `n` = how many; default the crowd's size, else 4);
- pressers on opposite sides CANCEL (the hero holding a barrier against the dead); the wobble shows every contact.

Masses (`mass`; override the numbers with `hold` = pressers it holds without moving, `need` = the push past `hold` × seconds that makes
it give):

| mass | hold | need | what it does |
|---|---|---|---|
| light | 0 | — | the first body to touch it kicks it aside (tumbles, slides ≈ 1 m, spins) |
| medium | 1 | 2 | 2–3 pressers rock it, 4–6 push it over in about a second |
| heavy | 4 | 7.5 | only rocks until ≈ 8–10 press for a second; one shove only rocks it |

Then: wobble (a few degrees, rocking about the pushed edge) → a short skid → it tips about the edge the push points to (a thin thing —
barrier, pane, shelf — only about a long edge), accelerating → a bounce → it rests, carried into the next shots. `fall: "toward" |
"away" | "left" | "right" | [x, y]` forces the direction (toward = at the camera). Contents spill as it passes ≈ 35°: `spill: "cans" |
"bottles" | "papers" | "boxes" | "fruit" | "rubbish" | "tubes"` (+ `spillN`), each item thrown, bouncing once and rolling / sliding to rest.

Forcing: `give_at: t` (it gives then, whatever the press), `topple: { at, dir }` (falls then — not on furniture, whose own `topple` stays),
`down: true` (already lying: the earlier shot knocked it over; `fall` = which way it lies), `pin: true` (never moves; still holds crowds).

## Crowds held, then flooding over

A member that reaches a standing pushable (not light, not a cart) STOPS at its face — leaning in, hands on its top, a jostle; a later
arrival near an earlier one stands a little further back — and presses until it gives. Then its own clock runs on from where it stopped
(shifted by the time it was held), so the crowd pours over / round it; crossing the fallen thing it steps up and over it, and some
stumble (a lurch onto a knee and a hand, or flat on the face and up again ≈ 2 s; `stumble` = the share, default 0.3, 0.4 heavy, 0.15
glass; the front rank more). A heavy thing that never gives holds them for the rest of the shot. Kills still land: a member put down
while held falls where it pressed. Members that meet it near an end walk round it.

## Steps

- `press: { obj, until? | dur?, pose? ("push_hold46"), after?, n? (1.5) }` — both hands on it (`grip`), leaning in; counts as a presser
  pushing AWAY from him (cancels the crowd on the other side). On an obstacle of the climbing pass, `press` is theirs (the dead leaning on
  a fence): this pass adds no poses there, only counts it.
- `shove_obj: { obj, kick?: true, dir?, force?, after? }` — t = the contact (a push wind-up before it, `shove` / `push_kick`): light → it
  flies; medium → it goes over (`dir`, default away from him); heavy → it only rocks (`force: true` to topple it). The DEAD where it lands
  are knocked down (onto their backside, eyes open) and get up ≈ 1.5 s later — actors get `down` / `rise` steps, crowd members their own
  knock; never a kill.
- `topple: { obj, dir, force?, after? }` — he grips it and pulls / pushes it over (falls ≈ 0.25 s after t), knocking the dead under it
  like `shove_obj`.
- **Vehicles**: any `vehicle` whose nose reaches a pushable knocks it — light things fly (up to ≈ 6 m), medium go over and slide, a
  concrete `road_barrier` is shoved round; nothing to write.

## Carry, gate, sound

- **Carry** (cast.json `carry: 1`): h2-merge's carry.mjs mounts each shot with pushables and writes what is down / moved into the next
  shots of the same place as `stage.pushDown: [{ key (id / plates_meta name), ang, d, off, spin }]` (re-made every merge). The engine
  starts it in that state. Without carry write `down: true` yourself.
- **Gate** `node pipeline/h2/push-check.mjs <ep dir> [--part N | --file …]` (h2-merge runs it → `h2/push_check.json`): `CROSS` a crowd /
  an actor walking through a standing solid thing nobody holds them at (plates_meta pushables / obstacles below motion 48, furniture /
  crush_rail / barrier / fence without `pushable`, an actor through a non-light pushable), `STAND` a fallen thing standing again later
  in the scene, `HEAVY` a heavy thing toppled by one walker / one shove, `WARN` engine warnings.
  **E041 gate pass (2026-12-02) — CROSS skips three non-crossings** the engine's start-spot test reports: **moving furniture** (the thing
  has left its start spot > 20 px at that moment — its `moves`, also the ones `roll_cart` / `cart_chain` write at mount — or the walker
  is one of a move's `by` pushers while it rolls), **another floor** (the walker's ground at that moment — `ground`, a step's `ground`
  / `go.ground`, the ground of a `go` running then or ≤ 0.3 s before, e.g. a `gait: "jump"` onto a raised `ground: "top"` — is not
  one the thing stands on: its `ground`, else every stage / plates_meta ground whose `area` holds its foot, so a cart at the stair head
  is on the deck AND the flight; a crowd's `ground`), and **a cross / climb under way** (a `cross` / `climb` / `vault` step or a `go`
  with gait jump / vault / climb running then — the engine compiles them into walks before it tests). A walk through a standing,
  unmoved thing on the same floor still trips it.
- **Sound** (auto foley, FOLEY_V 13, `H2Stage.PUSH.events`): a rattle / creak as it starts to give, the skid scrape, the landing by
  material (metal clang, wood crash, a shelf of tins, a scaffold), glass cracking then bursting, cans rolling, a cart rattling off, a
  tent folding; bodies stumbling get the usual body-fall foley. Kit groups `cp-*` (pipeline/foley-kit.mjs, cut from library SFX).

## Motion 48 (the automatic parts)

At `motion: 48` (h2/cast.json, or a shot's `stage.motion: 48`): every pushable measured in `plates_meta[plate].pushables` is live without
being named (`stage.pushOff: ["<name>"]` keeps one out), and every solid obstacle of the climbing pass holds the crowds that walk into it.
Below 48 nothing happens unless the shot names a pushable / uses a kit type — old shots draw exactly as before.

## Demos (engine check, not the video)

`episodes/H2-E018_teacher_zombie/h2/_demo/push_kit.json` (every kit object; a horde into a row of crowd barriers; the next shot with
`down: true`), `push_painted.json` (the painted cabinet of prep_cabinet_night pushed over through the door + its twin; the hero shoving it
onto two dead), `push_street.json` (a panicking crowd through a market; the dead bursting a glass panel, a shelf of tins, a scaffold that
only rocks), `push_vehicle.json` (a car through cones / bin / barriers / a concrete barrier / a cart), `push_hero.json` (shove_obj, kick,
press + topple), `push_fence.json` (an engine-drawn fence through the climbing response; a painted chain-link obstacle pushed over; motion
48 holding the dead at an obstacle), `push_gate.json` (the gate's own CROSS / HEAVY / STAND cases). Preview:
`node pipeline/h2/preview.mjs episodes/H2-E018_teacher_zombie --file h2/_demo/push_<name>.json --tag cp_<name>`. Regress set `cp48_check`.

## Limits (honest)

- Kit drawings are solid boxes / tubes / prisms (no soft bodies); a stall's canopy falls rigid with it; a tent only folds.
- The painted cut-out maps the front plane; its side faces are flat colour — a painted thing seen strongly from the side shows its painted
  side mapped onto the front plane (slightly stretched while it tips). A thing falling toward the camera ends face down (plain back).
- The blurred shadow patch (no twin) reads as a smudge close up — ask for a twin for anything big in a near shot.
- Crowds `freeze` intervals are not mapped into the hold clock (rare); crowd members held never climb over a standing thing (use the
  climbing pass for people who should).
- Two-sided presses (hero vs. crowd) cancel as vectors; a sideways press on a thin thing still tips it about a long edge.

## H2-E045 pass A — barrier heave (2026-12-05, no motion level, opt-in)
Module `channel/h2/src/stage/99zu_e045a_3crowd.js`. crowd_barrier key `heave: { at, by?: "<actor>", end?: "L" | "R" (R), h? (units, 9: a
hand's width), dur? (0.6), drop?: t, grip? }` — a barrier lying on someone (`down: true`): one end lifted about the far foot, the heaver's hands
on it (pose `heave45`, foley `cp-scrape-metal`); the pinned actor crawls out with its own steps while it is up; at `drop` it falls back. Give the
barrier a `z` above the pinned actor. `{ "type": "crowd_barrier", "id": "cb1", "x": 960, "y": 840, "down": true, "z": 990, "heave": { "at": 1, "by": "you", "drop": 3.8 } }`.
