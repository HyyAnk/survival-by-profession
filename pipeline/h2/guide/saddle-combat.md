# Saddle combat — fighting from a two-wheeler's seat or a horse's back (motion 52, 2026-12-01)

Owner 2026-12-01: "làm engine chiến đấu trên yên xe", then "bổ sung các engine cần thiết cho các điểm yếu" (pass 2, the same day:
crowds as targets, horseback, the combat level, faster falls, the driver ducking, the lance head-on). The riders of the motion-27
two-wheelers (`motorbike`, `police_bike`, `dirt_bike`, `scooter`, `bicycle` — `guide/vehicles.md` "Motion 27") and the riders of a horse
(`guide/animals-farm-site.md` "Riding") fight from the seat: hand weapons, long guns, the crossbow, the bow. The legs stay on the pegs /
the pedals / in the stirrups and the mount's own riding pose runs on (pedalling, foot down at a stop, the tilt into a turn, the rise and
dip of the gallop); only the upper body fights. Engine `channel/h2/src/stage/99zi_saddle52.js` (mount pre + post hooks and a joints hook
`saddle52`, OBJ `sd_trail`, `H2Stage.SADDLE`). **Gate: `h2/cast.json → motion ≥ 52` (h2-init writes it) or the shot's `stage.motion: 52`**
— below it a `strike` or a crossbow `shoot` on a rider still stands him up on the machine, and `ride_strike` is ignored (saddle-check: `M52`).

Step keys: Step `ride_strike` · Step `ride_shoot` (long guns, crossbow, a crowd) · `strike` / `combo` / `shoot` / `span` on a rider ·
`gunfire` whose actor rides. Still from motion 27: `mount` / `dismount`, `ride_kick`, `rpose`, a pistol `ride_shoot`, crowd `crush`.

## Blocking first (what makes a saddle blow land)

- The mount has to pass **beside** the target: the same depth (ground scale within ≈ 20 %) and the head within the weapon's reach of the
  rider's shoulder (≈ 29 units of arm + the weapon: bat 44, crowbar 33, machete 30, hatchet 18, fire axe / sledge 44, pitchfork / staff 66–68;
  a figure is 100 units tall). In a side view put the dead one 20–40 px nearer the camera than the mount's line (`y` a little bigger) and ON
  its way in `x`; head-on / tail-on put it one arm + weapon to the side of the track.
- You write **roughly when** (`t`); the engine finds the contact frame itself (below). A dead one the mount never comes near = a miss +
  a `saddle-check` line saying how far short.
- A driver on the move has ONE hand: one-hand swings, a couched shaft, a pistol, a long gun fired one-armed. Both hands = the pillion, a
  driver who has stopped (the foot goes down by itself), a rider on HORSEBACK (the reins are dropped to shoot), or `hands: 2` on a
  two-wheeler (no hands on the bars — an ELITE moment, use it rarely).
- The dead still react (owner 2026-11-28): give them `go` steps at the rider — the contact search follows their real paths.

## Step `ride_strike` — a blow from the seat

```json
{ "who": "you", "ride": "m1", "seat": "driver", "prop": "bat", "x": 0, "y": 0,
  "do": [{ "t": 2.3, "ride_strike": { "target": "z1" } }] }
```

`ride_strike: { target | targets | crowd, kind?, pt?, weight?, tempo?, exact?, window?, miss?, kill?, down?, getup?, hands?, hit?, n?, every? }`

- **Contact time**: the engine scans `t ± window` (0.6 s) for the frame where the weapon's striking point (≈ 86 % along it) meets the head
  at full reach with the head still AHEAD of the shoulder (behind it for `kind: "back"`), nearest the written `t`. `exact: true` = at `t`
  as written. `targets: ["z1", "z2", …]` = one blow each as the mount passes them, from `t` to the end of the shot, in the order it
  reaches them (blows never overlap: the next wind-up starts as the last one comes back).
- **A crowd as the target** — `crowd: true` (every zombie crowd) | a crowd index | `[indices]` | a crowd `id`: one blow at EACH member the
  mount passes within reach, in the order it reaches them, never closer together than the rider's level takes (`every`, default ELITE
  0.45 / SKILLED 0.7 / ORDINARY 1.2 s, 0.6 without a level), at most `n`. The members it cannot reach — or has no time for — are left
  standing: run them down with the crowd's `crush: { vehicle }` (a member a `crush` / a kill wave already took is skipped). A struck member
  is flung off the mount's line (the faster the further) or, for a body blow, knocked down and gets up.
- **Kinds** (picked by itself; `kind` forces one): `over` — overhand, the default: the weapon comes up over the shoulder and down onto the
  head; `under` — a rising cut (weapons ≤ 32 units: hatchet, machete; every second blow of a row); `back` — at one already passed (the head
  turns back); `thrust` — a straight push of the point; `lance` — a long shaft (pitchfork, staff, a spear) couched under the arm at
  ≥ 60 units/s: the shaft tracks the head, the mount's speed does the work, the body is thrown (head-on / tail-on too: the shaft slants to
  the side the dead one stands on); `punch` — an empty hand (a knock-down).
- **What the dead one does**: `pt: "head"` (default) with a weapon = a kill; any other `pt`, an empty hand or `kill: false` = knocked down,
  gets up after `getup` (1.4 s). At speed (≥ 50 units/s) there is no hit-stop on the body and its fall is a short one that carries it off
  at once (`back` / `thrown` / `fwd`, driven along the mount's travel, down in 90 / speed s, 0.35–0.8) — never a fall that holds it
  upright in the mount's way. `down` / `hit` override as on a `strike`.
- `hands: 2` / a pillion with a weapon ≥ 26 units: the second hand on the handle. A heavy tool (sledge, fire axe, bat ≥ 44) in ONE hand
  from the driver's seat winds up ≈ 1.5 × longer. `miss: true` = a planned miss (passes over the head; the whoosh alone).
- A plain **`strike`** (also `pose: "auto"`, fight-gen's output) or **`combo`** written on a rider inside its ride is the same blow: the
  engine converts it (a named blow's direction picks the kind: back / thrust / up → under / down → over).
- No hit-stop and no camera shake (the mount never freezes); a smear on the weapon's end; the head goes with the blow; a two-wheeler wobbles
  a little at every landed blow.

## Long guns from the seat — `ride_shoot` / `gunfire`

`ride_shoot: { targets | target | crowd, shots? [t…], every? (0.5), n?, range?, gun?, pt?, kill?, lead? (0.4), hold? (0.55), hands? }` as in
motion 27. With a carbine / marksman / shotgun in hand 1 (motion 52):
- **Both hands, shouldered** — the pillion, a driver who has stopped, a rider on horseback — at a target in FRONT of the shoulder; the
  pillion half-stands on the pegs and fires over the driver, who DUCKS under the muzzle (drawn in front of him while it aims). At a target
  BEHIND: one arm back over the shoulder, the head turned.
- **One arm** — a driver on the move (the other hand stays on the bar). `hands: 2` forces both, `hands: 1` one.
- The bore follows the target's head every frame (targets switch over 0.24 s), recoil on every round by the shooter's gun level (a one-armed
  long gun kicks hard; ORDINARY × 1.7). An ORDINARY shooter's early rounds at one dead one fly past its head (the level's own rule): the
  bore goes where they really go.
- **A crowd** — `crowd: true | index | [indices] | id`, `n` rounds (3) `every` (0.6 s) or `shots: [t…]`, `range` (520 units): each round at
  the nearest member still standing (the front arc first), which drops where it stands. Works for a pistol too.
- A `gunfire` object written by hand whose `actor` rides is aimed the same way (a pistol: the motion-27 one-hand aim; never the standing
  full-body aim).

## The crossbow and the bow

- **Crossbow** — `shoot: { to: { actor, pt? } | [x, y], … }` (the archery step) or `ride_shoot` with a crossbow in hand: aimed like the
  long gun, the bolt leaves the real muzzle, the string goes forward. **`span: { dur? (2.2), rate? }`** in the saddle: the crossbow
  nose-down on the thigh, the free hand cranks, the string comes back (latched) — only the pillion, a stopped driver or a rider on a
  standing / walking horse should span; one bolt per span (`saddle-check` warns).
- **Bow** — the same `shoot` step: its nock / set / draw / loose beats ride the arm layers (archery's `move`); the pillion rises on the
  pegs (the driver ducks), a rider on horseback shoots at any gait (mounted archery). A two-wheeler's driver cannot draw a bow on the move.

## On horseback

The rider of a horse (`ride: "<horse key>"`, or after `mount: { horse }`) gets the whole kit at motion 52: `ride_strike` (a couched
lance at the gallop, sabre / bat / axe blows, a crowd), `ride_shoot` and `gunfire` with a long gun in BOTH hands (one arm at a target
behind), the crossbow, the bow, the carry. The kit keeps out while the rider climbs on / off and whenever you pose the rider by hand (a
written `pose` keeps working as before: the ride legs + that pose's arms). A rider in the saddle for the whole shot also gives the
engine's own aim code its seat (where the rounds leave, which way the dead fall).

## The combat level in the saddle (`guide/fight-levels.md`)

The rider's level (`cast.json characters.<id>.combat`, a shot's `stage.combat.<key>`) shapes the blows without data: the tempo (ELITE a
snap, SKILLED firm, ORDINARY a long rough wind-up); an ORDINARY rider's blow carries the body on past the contact and comes back late, the
two-wheeler wobbles hard, and in a row of three or more (`targets` / `crowd`) **one blow in three goes wide** (never the last; that dead
one stays standing — `miss: false` on the step = none). The spacing of a crowd row and the recoil follow the level too. `saddle-check`
`FAST` judges the real kill spacing against level × weapon.

## The carry (automatic at motion 52)

A long weapon in hand 1 while riding (side view): bat / bar / blade / axe ≥ 16 units **on the shoulder**; pitchfork / staff / spear
**couched** level under the arm, tines forward; the driver's / horse rider's long gun or crossbow **across the lap**; the pillion's long
gun at **port arms** in both hands. A pistol or a knife stays in the hand on the bar. Head-on / tail-on views keep the hands down between blows.

## Gate — `saddle-check.mjs` (h2-merge runs it when the episode has a two-wheeler, a horse or a `ride_strike`)

`node pipeline/h2/saddle-check.mjs <ep dir> [--part N | --file <part / demo json>] [--all]` mounts the shots in the engine and measures:

| code | meaning |
|---|---|
| `REACH` | at its contact frame the weapon passes > 7 units from the head (not a planned miss) |
| `MISS` | the engine itself turned the blow into a miss — out of reach from the seat near `t`; the line says by how much |
| `BORE` | a long-gun round / bolt whose bore passes > 14 units from its target at the release |
| `FAST` | two kills by one rider closer than its combat level × weapon takes (`guide/fight-levels.md`; the real contact times) |
| `M52` | `ride_strike` in a shot below motion 52 |
| `WARN` | mount warnings: an unknown target, bolts without a span, a crowd none of which comes within reach / range |

`--all` lists every blow with its contact time, kind, target (`crowd <index> #<member>` for a crowd) and gap — "a miss: the level's" marks
the ORDINARY rule's misses. Read it to place cuts and sounds. Exit 1 on anything but `WARN`; h2-gate blocks a render on `REACH` / `MISS` /
`BORE` / `M52`. The fight gates read `ride_strike` as strikes (fight-tempo counts a rider on a moving machine / horse as busy); auto foley
hears the swing, the hit (a crowd member's too), the fall, the rounds, the bolt and the crank by itself — never cue them by hand.
Exact frames for a look: `node pipeline/h2/preview.mjs <ep dir> --file … --times <shot>@<contact s>,<shot>@<s>`.

## Recipes (demo `episodes/H2-E038_farmer_zombie/h2/_demo/saddle52_gen.mjs` → `saddle52_demo.json`, 20 shots)

- `sd_bat_pass` — one bat blow in passing. `sd_mow` — four dead in a row, `targets`, a machete (over / under alternate).
- `sd_back` — a plain `strike`, then `kind: "back"` at one already passed. `sd_lance` — a couched pitchfork at speed.
- `sd_two_up` — the pillion's two-hand fire axe + the driver's `ride_kick`.
- `sd_carbine_pillion` — the pillion's carbine: two ahead (both hands, over the ducking driver), one behind (one arm, the head turned).
- `sd_shotgun_driver` — one-armed on the move, then stopped and shouldered.
- `sd_xbow` — bolt, `span` in the saddle, second bolt. `sd_bow` — a bow from the pillion seat.
- `sd_bicycle` — a hatchet from a bicycle (the legs pedal on), a sword from a scooter going the other way.
- `sd_toward` / `sd_toward_lance` — head-on: the blow mirrored to the side the dead one stands on; the couched fork slanting to it.
- `sd_crowd_mow` — `ride_strike: { crowd: true }` through nine dead. `sd_crowd_shoot` — `ride_shoot: { crowd: true, n: 5 }` from the pillion seat.
- `sd_horse_lance` / `sd_horse_sword` / `sd_horse_bow` / `sd_horse_carbine` — the kit on horseback (gallop, trot).
- `sd_ordinary` — `combat: { you: "ORDINARY" }`: rough blows, the second of four goes wide, the scooter wobbles.
- A rear gunner for a whole chase: seat the pillion backward (`rideFace: -1`) — "behind" is then its front arc (both hands).

## Known limits

- Blows are drawn in the picture plane: a swing at a dead one on the far side of the mount reads the same as one on the near side; there
  is no flat horizontal swing.
- A struck body falls on the mount's line: at speed the front wheel / the horse passes in front of / over it for a few frames.
- Head-on / tail-on: `back` becomes `over`; the carry keeps the weapon hand down. A crowd row along the depth is planned the same way but
  reads best from the side.
- Crowd rounds drop the member where it stands (a crowd kill); crowd blows have no `pt` choice per member.
- A rider who mounts / dismounts a horse inside the shot: the kit works, but the engine's own aim code still reads its written x / y for
  the fall direction of what it shoots (ride the whole shot for exact falls).
- Other mounts (a camel, a cart, a boat) and the four-wheel vehicles' seats are not covered: there the motion-13 seat aim + written poses apply.
