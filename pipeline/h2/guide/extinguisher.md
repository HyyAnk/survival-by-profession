# The fire extinguisher (motion 32)

Owner 2026-11-22: "how to spray, how to hold it as a weapon — make it believable". Motion 32 (h2/cast.json `motion: 32`, written by
`h2-init`, or a shot's `stage.motion: 32`). Below 32 every old shot draws as rendered (the club along the forearm, `hang`, the blast
from the fist). Engine: `channel/h2/src/rig/95_motion_32_extinguisher.js` + `src/stage/99_motion_32_extinguisher.js`.

## How a real one is handled (what the engine draws)

- **One hand is always on the carry handle** (hand 1, the striking hand). The bottle never floats along a forearm like a bar.
- **Carry:** it hangs upright under that fist, the hose clipped down its side, swinging a little with the walk.
- **Spray:** pull the pin, then the free hand takes the hose — the bottle hangs by the hip, the free hand aims the nozzle (powder) or
  the black horn (CO2) along its forearm. The jet leaves the NOZZLE, goes where it points and **bursts on the first body in its way**.
- **Weapon:** both hands, like a battering ram — the handle hand behind, the free hand under the cylinder, and the **BASE** hits. The
  blows: ram (straight into the face), smash (lifted overhead, brought down on the skull), hook (cocked over the shoulder, swung round),
  upper (low by the hip, up under the jaw), low ram (a crawler / kneeling head), drop (lifted, base down, slammed on a head on the floor).
- Spray first, then fight with the empty bottle: that is the believable order (`empty: t` on the blast).

## What to write

```json
"prop": { "type": "fire_extinguisher", "band": "#2f6fd0" }          // blue band = powder (the cloud); "#17191b" = CO2 (horn, whiter)
"do": [
  { "t": 0.2, "pose": "ext_pin" }, { "t": 0.55, "pose": "ext_pin_out" },      // pin pulled (auto foley: the pin)
  { "t": 0.9, "pose": "ext_spray" },                                           // level · ext_spray_high (faces) · ext_spray_low (legs, a fire's base)
  { "t": 2.0, "go": { "to": [520, 880], "gait": "walk", "back": true } },      // keeps spraying while it backs away
  { "t": 3.4, "pose": "ext_guard" },                                           // both hands, base forward — ready
  { "t": 3.9, "strike": { "target": "d1", "pose": "auto", "weight": "kill", "pt": "head" } }   // the ext blow for that head
]
"objects": [{ "type": "ext_blast", "follow": "you", "spray": [[1.0, 3.2]], "empty": 3.0 }]
```

- The stage gives the prop `grip: "auto"` itself; write `grip` only to force one: `"carry"`, `"spray"` (nozzle in hand whatever the
  pose), `"ram"` (two-hand ram along the hands).
- **Poses** (hand 1 = handle): `ext_guard` · `ext_ram_wind` → `ext_ram` · `ext_overhead` → `ext_smash` · `ext_hook_wind` → `ext_hook` ·
  `ext_low_wind` → `ext_upper` · `ext_ram_wind` → `ext_ram_low` · `ext_lift` → `ext_drop` (floor) · `ext_pin` · `ext_pin_out` ·
  `ext_spray` · `ext_spray_high` · `ext_spray_low`. Each blow pose reaches `reachTip` 19.6 (the base rim) along its `cqb.club` angle.
- **Strikes:** `pose: "auto"` takes the matrix family `ext` (weapon `fire_extinguisher`, len 19.6) by the head's height and the floor;
  a written ext blow varies within the family (motion 8). Combat tier: improvised (`guide/fight-levels.md`).
- **`ext_blast`** at motion 32: `follow` = the sprayer (the nozzle is found on his prop) · no `to` = where the nozzle points, stopped
  by the first body in the jet (the cloud bursts on it) · `target: "<key>"` = at that actor's head · `to: [x, y]` = a fixed point ·
  `empty: t` = runs dry (three weak spurts) · `kind: "co2"` = whiter, smaller · `cloud` (0.6) = the cloud's opacity factor ·
  `nozzle: false` = the old fist origin. A burst written while the nozzle is NOT in his hand (a wind-up, a regrip) stops there — its cloud
  lingers. The dead in the cloud react as written (`hands_to_face`, `stagger`, `grab_blind`).
- **Old plans convert by themselves** at motion 32 (E018 style): `point` with a blast following him → `ext_spray`; `pull` → `ext_pin`;
  `carry_front` → `ext_guard`; a held `swing_wind` / `bar_*_wind` → the ext wind-up of that kind; a strike written as a bar / bat /
  `swing_*` blow → the ext blow of the same kind (thrust → ram, down → smash, side / back → hook, up → upper, low → ram_low, floor → drop),
  its `tool` / `smear.tip` → 19.6. Kicks, shoves and `pose: "auto"` stay as written.
- **Auto foley** (cast `foley: 1`): the base on a head / body = `hit-ext` (a metal clang), a burst every ≈ 0.95 s of a spray =
  `spray-ext`, `ext_pin_out` = `pin-ext`. A planned SFX named `extinguisher-burst` / `*pin-pull*` covers its cue.

## Check

Look at the spray from its first frame: the hose runs from the valve head to the free hand, the jet leaves the nozzle, the cloud is ON
the body it hits. In a fight, every contact frame shows the BASE on the head (`node pipeline/h2/reach-check.mjs <ep> --file …`).

## Motion 36 (owner 2026-11-22: five things the motion-32 kit did not do)

`motion: 36` (cast or `stage.motion`). Below 36 every shot draws as rendered (E018 was rendered at 32).
- **Spraying on the move**: the spray arms are kept while walking / backing / running also when the spray pose is the actor's STARTING
  pose (`pose: "ext_spray"` with no step), and for a kneeling spray composite — the nozzle never drops out of the hand.
- **A body in the jet stops it, target or not**: whoever stands between the nozzle and the aim point (`target` / `to` / the nozzle's
  own line) takes the burst — the cloud bursts on him, the one behind stays clear.
- **Kneeling**: write `{ legs: "kneel", arms: "ext_spray" }` (or `{ base: "ext_guard", legs: "kneel" }`, `arms: "point"` with a blast):
  it becomes one pose `ext_spray~on_kneel` — those legs, the ext arms with the IK hands brought down by how far the shoulder dropped, the
  nozzle / club grip and `reachTip` kept (before: the hands stayed at standing height and the nozzle fell out of the hand). A plain
  `kneel` still carries the bottle hanging by its handle.
- **The bottle in the other hand**: an extinguisher in `prop2` (hand 0) — never in hand 1 in the shot — is moved to hand 1 for the
  whole shot (what hand 1 held goes to hand 0; strike / smear `hand` swapped), so it is carried, sprayed and swung like any other.
- **A second blow at one already down** (any weapon, `stage/99e_motion_36_dead.js`): its kill fall is fixed to "back" (unless "fwd" is
  written) and from 0.5 s after the kill it LIES — the auto blow is the floor blow at its head (`ext_drop`), the step-in goes to the
  head, rounds aim there; the blow lands with no push, no recoil and no second fall.
- Demo + regress: `episodes/H2-E038_farmer_zombie/h2/_demo/m36_ext_gen.mjs 36` → `m36_ext_demo_36.json`, set `m36_check`.

