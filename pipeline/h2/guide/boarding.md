# Boarding — getting on and off every vehicle (boarding pass, 2026-11-24)

No motion level (additive: new steps / keys only; every older shot draws as before). Engine: `channel/h2/src/stage/99x_boarding.js`
(mount pre hook `boarding`, registered last so it runs FIRST: its steps become ordinary `go` / `z` / `ground` / `pose` / `haul` / `hide` /
`show` steps every later pass reads). Gate: `node pipeline/h2/board-check.mjs <ep dir> --part N` (h2-merge runs it). Foley: FOLEY_V 17.
Demos: `episodes/H2-E018_teacher_zombie/h2/_demo/board_*.json`; regress set `bd_check`.

Why (owner on H2-E018 27:58: "why does the engine so often forget people or make them pop in?"): plans hid a rider and SHOWED a second
copy of him on the road. **One person = one actor.** He rides a seat (`ride` / `seat` / `rideOn`), and a `board` / `alight` step hands
him between the seat and the ground at the threshold of the entry — never `hide` one copy and `show` another.

## The steps

Step `board { vehicle, … }` gets him on, step `alight { vehicle, … }` gets him off:

```json
{ "t": 0.3, "board":  { "vehicle": "van", "entry": "side", "seat": "cargo", "how": "walk", "by": "jess", "help": "you", "side": "near", "close": true } }
{ "t": 2.0, "alight": { "vehicle": "van", "entry": "side", "to": [1300, 920], "how": "hop", "by": "you", "help": "leo" } }
```

- `t` = the moment he sets off. **board**: from wherever he stands he walks / runs to the entry's foot (a moving vehicle: he runs to
  where the door will be), opens the door (a hinged car / cab door: a hand on the handle; a bus / train / sliding cabin door / ramp is
  opened by the crew just before he gets there), steps / climbs over the threshold IN FRONT of the body, goes through it (behind the
  body from there, seen through the glass) and rides from the seat; the door shuts behind him. **alight**: the door opens, he rises off
  the seat, goes to the threshold, steps / hops / climbs down to the foot (then to `to` if given); the door shuts after him.
- `vehicle` (required) — the object id. A boat, a two-wheeler, a horse or the combine get their own way automatically (`board` → boats'
  `board { boat }` / `mount` / `climb_cab`; `alight` → `ashore` / `dismount` / `climb_cab { down }`).
- `entry` — a name from the table below (default: the entry whose seats hold `seat`, else the first).
- `seat` — default: the first free seat behind the entry (passengers before the driver / pilot). `inside` = gone in, out of sight
  (any number; a train door, a jet): hidden while riding, shown again at the threshold when he alights.
- `how` — default from the sill height, the vehicle, the rotor and his injury: `walk` · `step` (a hop up) · `climb` (hands and feet: a
  cab, a hatch, a roof) · `duck` (head down under a turning rotor) · `dive` (head first under threat; the door SLAMS behind him; `arms: 3`
  puts the dead's arms in through the car window) · `moving` (run alongside, a jump onto the moving vehicle) · `jump` (onto / OFF a
  moving vehicle: off = the landing carries the vehicle's speed, then a roll) · `pulled` + `by: "<rider>"` (run alongside, the rider leans
  out and hauls him in — the H2-E030 haul kit) · `hop` (down off a high step) · `slide` (a jet's escape slide; on a car seat = slide out)
  · `roll` · `dragged` + `by: "<who>"` (alight: hauled out by the collar, the dragger backs off) · `helped` + `help: "<who>"` (a bad leg:
  slow, the helper comes to the foot and gives a hand) · `slow` · `hoist` (a helicopter's winch, below) · `spill` / `crawl` (out of a
  crash on hands and knees) .
- `close: false` keeps the door open (the next boarder; a queue does it for you) · `close: <t>` shuts it then · `slam: true`.
- `side` ("near" default | "far" | "left" | "right") — which side of a 3-D vehicle (the near side is the one you see).
- `gait`, `dur` (the climb's own length), `half: true` (the vehicle may move while he is half in — a getaway), `opener: true` (someone
  inside opens it: no hand on the handle).
- An injured actor (motion 47 `injury`, leg): `light` = slower, `bad` = `helped` (or slow on his own), never hops / vaults.
- `get_in` / `get_out` (99t_get_in_out.js) keep their old drawing; a `get_in` / `get_out` carrying `entry` or `how` runs as board / alight.

**Depth**: a 3-D vehicle sorts as ONE body at its nearest corner, so anyone standing beside it would be drawn behind it. The step puts
him in front (`z`) while he is at its side, behind it from the threshold in. After an alight he keeps that front depth until his `to`
walk ends (no `to`: until a later step of yours sets `z: null`). A helper / the dead at the door get the same front depth.
**Size**: from the foot to the seat his size is the vehicle's own scale at the entry (a synthetic ground `bd:<n>`), so climbing up a cab
does not shrink him as if he walked away.

## Entries per kind

| kind | entries (type) | seats behind them |
|---|---|---|
| `car` `saloon` `police_car` (3-D) | `front` (door) · `back` (rear door — a leaf this pass draws, key `door_back`) · `window` (dive in) · `roof` | driver, passenger / back, back2 / roof (new) |
| `pickup` (3-D) | `front` (cab door — leaf drawn) · `bed` (over the side) · `tailgate` · `roof` | driver, passenger / bed, bed2 / roof |
| `van` (3-D) | `front` (cab door, part cab) · `side` (sliding door, part side) · `rear` (two leaves, part rear) · `roof` | driver, passenger / `cargo`, `cargo2` (new: hidden in the closed box) / roof |
| `box_truck` `lorry` (3-D) | `front` (cab door — leaf drawn, a climb) · `rear` (tailgate) · `roof` | driver, passenger / cargo, cargo2 / roof |
| `army_truck` (3-D) | `front` (cab door — leaf drawn) · `tailgate` · `roof` | driver, passenger / back … back4 / cab_roof |
| `humvee` · `tractor` · `cattle_trailer` | front / back / hatch · step / back · rear ramp | their seats |
| `bus` | `door` (folding, key `door`) · `roof` | s1 … s4, front, a1, a2 … driver last |
| `school_bus` | `door` (folding leaves) · `rear` (emergency door) · `roof` | s1 … s8 …, rear |
| `minibus` · `ambulance` · `riot_van` | `door` (sliding) · front / rear | their seats |
| `utility_heli` · `air_ambulance` | `door` (sliding, the rotor: `duck`) · `skid` (sit on the sill / skid) | cabin…, door…, stretcher / sill |
| `transport_heli` | `ramp` (key `ramp`, opens over 1.6 s before he gets there) · `door` | cabin1…4, ramp, ramp2 / door, pilot |
| `jet` | `front` (airstairs drawn by the step: OBJ `bd_airstair`) · `bridge` (a jet bridge: OBJ `bd_bridge`) · `rear` (airstairs) · `overwing` · `slide` / `slide_rear` (the escape slide: OBJ `bd_slide`, inflates with a bang) | `inside` (+ cockpit) |
| `fighter` | `ladder` (OBJ `bd_ladder`) | its seat |
| `apc` · `tank` | rear door · `hatch` (climb on, drop into the hatch: head out) · tank `front` (glacis) | back / hatch, roof / hatch, deck… |
| `army_truck` `fire_engine` `humvee` (2-D) | front · tailgate | their seats |
| any other 2-D kind | `door` at its first seat (key `door` when the drawing has one) | its seats |
| `train` (side view) | `car:N:W` (car N from 1, door W 0 / 1: a sliding door — list it in the train's `doors`, the step writes its `open`) · `gap:N` (between car N and N + 1) · `roof:N` · `door` (= the first car door) | `inside` (gone in), `door` (in the doorway) / `gap:N` (holding on) / `roof:N` (crouched on the roof) |
| boats · bikes · horses · combine | their own steps (boats.md, vehicles.md "Motion 27", animals-farm-site.md, set-pieces) | — |

**Doors on screen**: the step writes the vehicle's own key (`door`, `doors[]` with `part`, `ramp`, `door_back`, a train door's `open`)
— unless the PLAN already wrote that key: then the plan rules and the gate checks it is open when he passes (NODOOR). Two boarders less
than 0.9 s apart keep one opening (a queue). Kinds whose drawing had no leaf (pickup, box truck, lorry, army truck cab; a car's rear door)
get one drawn by this pass, only when a step opens it.

## Crowds (keys on the vehicle object)

```json
"boarding":  [{ "t": 0.2, "entry": "side", "actors": ["leo", "jess", "you"], "seats": ["cargo", "cargo2", "passenger"], "gap": 0.8, "last": { "how": "dive", "by": null } }]
"alighting": [{ "t": 0.4, "entry": "door", "actors": ["s1", "s2", "s3"], "how": "spill", "gap": 0.6, "to": [[1350, 930], [1500, 990], [1650, 1040]] }]
"pile":      { "t": 1.6, "actors": ["z1", "z2", "z3"], "entry": "front", "arms": 3 }
```
- `boarding` — a queue at one door, in order: each runs to his place in the line, steps up one place each time the one at the door is in,
  boards; the door stays open until the last, who is pulled in / dives as it shuts (`last`). `gap` defaults to the climb time + 0.4 s.
- `alighting` — a group out through one door one after another (`how: "spill"` = passengers out of a crash on hands and knees, then up).
- `pile` — the dead charge the entry that just shut and bang on it (z_bang + the bang cycle); `arms` on a car = arms in through the window
  (`gap_arms car_window`, the barricade pass).

## The winch hoist

`board { vehicle: "<heli>", how: "hoist", seat? }` — he stands under the door (where he is at `t`); a cable runs from the hoist arm over
the door to his harness (OBJ `bd_hoist`, drawn to his body every frame), he rises in `harness_hang` at ≈ 1.5 figures / s, is swung in
at the door and rides. `alight { how: "hoist", to: [x, y] }` lowers him to `to`. The helicopter may hover (its `posAt` bob is followed by
the cable's top).

## The gate — `board-check.mjs`

`node pipeline/h2/board-check.mjs <ep dir> [--part N | --file … | --demo …] [--report]`, run by h2-merge (`h2/board_check.json`):
SEATPOP (a ride starts mid-shot with no board step: he pops onto the seat) · LEFT (a ride ends with no alight) · TWIN (a second copy of a
rider stands on the ground — one actor: board / alight) · SEAT (two riders on one seat at once) · NODOOR (the plan keeps the door shut as
he passes) · MOVING (on / off a moving vehicle without `moving` / `jump` / `pulled` / `hoist`) · HALF (the vehicle moves while he is half
in / out) · NOTIN (alight from a vehicle he does not ride) · WARN (no such vehicle / entry, one actor riding two vehicles, a train door
missing from `doors`). pop-check counts board / alight as a safe way in / out.

## Foley (FOLEY_V 17, from `H2Stage.BOARD.events`)

Car doors open / close / slam (`bd-car-*`), truck cab doors (`bd-truck-*`), sliding doors (`bd-slide-door`), the bus's folding door +
air (`bd-bus-door`), train doors + the door chime (`bd-train-door`, `bd-train-chime`), the helicopter ramp (`bd-ramp`), the threshold
(`climb-metal`, `bd-tailgate`, `bd-hatch`, airstair / ramp treads `step-metal-walk`), landings (`land-feet`, `bd-land-metal`), rolls
(`bd-roll`), rotor wash at the door (`bd-rotor`), the winch (`bd-winch`), the escape slide (`bd-slide`, `bd-slide-down`), the dead
banging a shut door (`bd-bang`), a haul grunt (`boost-grunt`). Planners never cue these by hand.

## Not covered (yet)

- A 3-D vehicle's FAR side door does not open on screen (it is hidden by the body anyway); a car's back seat uses the rear-door leaf only
  on the near side.
- Riders inside a 2-D bus / train are drawn behind the body; nobody walks the aisle (seat to seat) — re-board or cut.
- Trains in perspective (`track`) / front view keep their old seats only; boarding uses the side view.
- The airstairs / jet bridge are simple drawn props (no tread-by-tread feet); a real painted jet bridge in a plate is better measured as
  a ground + occluder.
- Crowd MEMBERS (`crowd`) do not queue / pile through `boarding` / `pile` — name actors.
