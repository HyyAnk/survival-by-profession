# H2 guide module — ground-fights

Fights at the floor: the dead lying (face down / on the back), crawling (also along the depth), coming up through the floor, a
hatch or a hole in the WALL; blows, stamps and rounds aimed DOWN for every weapon class; a knife + pistol pair; an ankle grab; the
HERO knocked down and fighting from the floor; grabbed from behind and breaking free; swarmed by a crowd. The blow for the weapon
in hand and the head's height (stairs, crouching, on the floor) is chosen by the fight matrix (`fight-matrix.md`). Part of `pipeline/h2/H2_SHOT_GUIDE.md`
(read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`; fights in general: `fights-combat.md`, `close-quarters.md`).

_From: the ground-fight kit (2026-11-07, owner: "zombies lying on the floor or coming up through it were not staged sensibly;
think through the angles and situations for long weapons, short weapons, guns and a one-hand weapon with a pistol"). Before it,
only 6 of 545 blows in E021–E029 went at a low target, and the dead "coming up" through a hatch popped in half out._
Tests: `episodes/H2-E026_sculptor_zombie/h2/_demo/ground_demo.json` (video `h2/preview/ground_demo.mp4`) and fight-gen
`episodes/H2-E026_sculptor_zombie/h2/_demo/ground_stage_ep/h2/fights/fx_ground_kp` / `fx_ground_team` (`.strip.jpg`).

## The rules it keeps

- **The blow lands ON the head**: every ground pose carries its striking point (blade / tool end / foot) at the height of a
  head lying on the floor (−10 … −12 units) a fixed distance ahead. A strike with a ground pose (or `ground: true`) places the
  attacker by THAT point and the target's real head (`pt`, default head) — not by the target's feet, which for a lying body are a
  whole body length away. The attacker turns to face the head if needed.
- **Never stand on the body**: put the dead with its head TOWARD the attacker (fight-gen does it); the step-in only covers the
  last stride. A body whose legs point at the attacker makes it stand on them — reverse its `face`.
- **The head end**: for a body lying across the screen the placement always puts the attacker at its HEAD end (the side away from its
  body), even if it stood on the other side — so plan its approach on that side (a long slide across a body reads badly).
- **A body on the floor is hit DOWN**: the hit drives the head into the floor (no throw-back, no slide) and it goes still where it
  lies (`flat` face down, `flat_back` on its back) — never the standing falls (`back` / `fold` / `fwd`). Rounds too.
- **Coming up is a climb, never a pop-in**: `emerge` (below). Killed half out, it drops back down the hole.

## The dead on / under the floor (cast poses, zombie side)

| name | what |
|---|---|
| `z_prone` | face down, chest propped, head clear of the floor |
| `z_prone_reach` | face down, one arm reaching up at a leg ahead (alive, waiting) |
| `z_floor_claw` (cycle, rate ≈ 1.1) | face down, clawing at the floor on the spot |
| `z_crawl` (cycle / pose / **gait**) | dragging itself on the belly, arms reaching in turn, head up — move with `go: { to, gait: "z_crawl" }` (≈ 32 px/s at s 1.8); it ends its move still crawling. Motion 7: a z_crawl move mostly up / down the screen (≥ 45°, ≥ 24 px) crawls ALONG the depth by itself — `z_crawl_toward` (down the screen: the `z_lie_toward` body head first, arms reaching and pulling in turn) / `z_crawl_away` (up: seen from the feet) — and ends straight in its pose (give it `z_lie_toward*` / `z_lie_away`) |
| `z_supine_claw` | on its back, arms clawing up |
| `z_prone_dead` | the `flat` end pose (killed face down) |
| `z_lie_toward` / `z_lie_toward_reach` | lying ALONG the depth, head toward the camera (low on the screen, the body foreshortened up into the distance; `_reach` = arms out toward the camera). Its shadow runs the body's length. Killed: `still` (it stays as it lies) |
| `z_lie_away` | lying along the depth, feet toward the camera, spread out (reads less well than `_toward`: prefer that) |
| `z_legs_buckle` | the first frame of the `legs` fall (below) |

**`emerge`** step on a dead actor standing at the hole's lip (its stage x, y): `emerge: true | { dur?: 1.8, edge?, to?: pose after
(z_stand), hole?: true | { until?, w? } }`. Hidden below the floor before the step; the hands come over the lip (0–25 %), grip it as
head and shoulders rise (25–55 %), it heaves up and gets a knee onto the lip (55–80 %), stands (80–100 %). The cut stays on the lip.
`hole: true` draws a dark hole there (for a plate without a hatch / hole; object `floor_hole { x, y, w?, at?, until? } | { actor }`
works on its own too). A blow at the floor meets the head just over the lip at ≈ 42 % of the climb; a kill before 80 % drops it
back down. A painted hatch: give the actor a `z` below the hatch lip occluder as before (H2_SHOT_GUIDE "Dropping through a hatch").

**A cutaway (dollhouse) hatch** — the room under the hole is in view: `emerge: { …, below: <stage y of the floor it stands on> }`
(H2-E028 2026-11-08). No clip: the dead one stands on that floor (crates, a lower deck) reaching up through the hole until the climb
lifts it (the plate's slab occluder hides the floor's thickness); killed half out it drops back onto that floor (then e.g. a
`fall_off` in the next shot to the floor below). Blow placement / reach / `pose: "auto"` read the same capped depth. Where a crowd
already fills the room below, leave `below` out: the plain clipped climb reads better (E028 Day 17 hatch).

**A painted hole / hatch**: list it in plates_meta `<plate>.holes: { "<name>": [x, y] }` (the lip's centre on the floor; `spots`
names work too) and give the step `emerge: { at: "<name>", … }` — the actor is put on that lip (its own x, y are ignored). Leave `hole`
out when the plate paints the opening (`hole: true` only for a plate without one).

**Cut from under it**: a blow at a STANDING dead one's legs — `pt: "knee" | "knee2" | "foot" | "ankle"` with `down: "legs"` (motion 7: by
itself) — drops it onto its hands and face down (`z_legs_buckle` → `z_prone_reach`), ALIVE (only head blows kill): it is driven back as it
drops so its head lands in front of the attacker, then stays on the floor (crawl it on with `go: { gait: "z_crawl" }`, finish it with a
ground blow). E.g. `strike: { target, pose: "bar_low", wind: "bar_low_wind", pt: "knee", down: "legs" }`.

**Ankle grab**: the dead (prone) `grip: { actor: "<hero>", at: "foot2" | "ankle", hand: 0 }` at the moment the hero passes its head;
the hero takes `caught_ankle` (pitched forward, the held rear leg out behind, arms flung) — then a `stomp_head` / `stab_down`.

## Blows at the floor (attacker side; each `<wind>` → `<blow>`; stand-off = how far ahead the point lands, units)

| weapon (prop) | wind → blow | lands ≈ |
|---|---|---|
| CQB knives (`combat_knife` in the E029 kit) | `blade_ground_r_wind` → `blade_ground_r` (hand 1) · `blade_ground_l_wind` → `blade_ground_l` (hand 0): kneel, pin, drive the blade down | 27 |
| a knife along the forearm (`combat_knife` outside the kit) | `knife_ground_wind` → `knife_ground_stab` | 33 |
| knife (hand 0) + pistol (hand 1) | `kp_ground_wind` → `kp_ground_stab` — the pistol keeps covering ahead; `kp_shoot_down` = the pistol aimed down, knife up in guard | 26 |
| bar family along the forearm: `pry_bar` `steel_bar` `bat` `cricket_bat` `golf_club` `fire_axe` `hammer` `baton`… | `bar_ground_wind` (overhead) → `bar_ground_chop` | 57 |
| `sledgehammer` (two-hand, aim) | `sledge_lift` → `sledge_ground_smash` | 72 |
| `staff`, `pitchfork` (aim; a pitchfork turns its tines along the arms for these two poses) | `staff_ground_wind` → `staff_ground_thrust` | 84 |
| `sword` | `sword_high` → `sword_cut_follow` (it already ends at the floor) | 33 |
| a long gun (butt) | `butt_wind` → `butt_down` | — |
| boots | `stamp_up` → `stomp_head` (the foot lands ON the head) | 16 |
| guns | aimed gunfire at `pt: "head"` of a body on the floor: a long gun leans into `aim_ground` (motion 7: by itself when the target is low; else give the pose `aim_ground`); a one-hand pistol `turn: false` aims the arm (also `pistol_ground`; from E030 a pistol aims the arm with or without `turn: false`: close-quarters "Aimed pistol fire that turns the shooter") | — |

Any of the old low poses (`knife_low`, `blade_low_*`, `pin`, `stamp`) can be placed the same way with `ground: true` on the strike.

## fight-gen (the standard way: `pipeline/h2/fight-gen.mjs`, close-quarters.md)

- `dead[]` takes `state: "prone" | "supine" | "crawl" | "emerge" | "toward" | "away"` (+ `from` = where a crawler starts / where it comes up for a shot
  beat; `dur` for `emerge`). A prone one claws on the spot; a crawler crawls in to arrive as the blow lands (or to ≈ 1.8 figure
  heights from the hero by a shot); an emerging one climbs up timed to its beat. A dead one with no blow spot never comes up / lies down
  where another body is or will be (the nearest free floor 1.4–4.5 figure heights out, in frame; a WARN when there is none).
- beat kinds `stab_down` (the knife in `hand`; with a pistol in hand 1 and the knife in hand 0 → `kp_ground_stab`), `chop_down`
  (by the tool in hand 1: bar family / sledgehammer / staff / pitchfork / sword / a long gun's butt), `stomp`, `shoot_down` (the
  hero's one-hand shot or a teammate's aimed fire at the head on the floor). The dead is placed with its head on the blow's point a
  step out (the attacker steps in over the wind-up, a planned `go`), its body pointing away; SFX `knife-thrust` / `melee-floor-chop` /
  `stomp-head`.

**reach-check** (and so validate / h2-merge) flags `STANDS ON THE BODY` when a foot of the attacker lands inside a lying body's length
(the head excluded) — at every motion level. It found two in E029 (sh_s2_012, sh_s3_029).

## The hero down (knocked onto the back, fighting from the floor)

Poses (the `lie_back` frame: arm angle 0 = along the floor toward the feet, 90 = straight up; `lean` props the upper body):
`supine_guard` (on the back, knees up, forearms up), `supine_push` (both arms shoving up at the one on top), `supine_stab_wind` →
`supine_stab` (the knife driven up into a head over him, reachTip 12.6), `supine_aim` (a pistol up from the floor), `lie_back_load` →
`lie_back_kick` (both feet), `tuck` + the `tuck_roll` cycle / gait (a roll along the floor, lowest point always on the floor).
The dead one on top: `z_on_top` (kneeling over his legs, clawing down at his chest).

- step **`fall: { style: "back" | "front", then?: pose (supine_guard / crawl), dur? 0.8, after?: pose }`**: an alive fall onto the back
  (front), then the floor pose; the next `rise` step climbs back into the pose held before the fall (or `after`).
- **fight-gen beats**: `knocked` (it lunges into him: he falls back, it comes down on top, kneeling over his legs, its head over the
  point of his knife) → `stab_up` (a kill: knife up into its head) | `kick_off` / `push_off` (both feet / both hands: it is driven
  off AWAY from him, sits down hard and climbs back up after `getup` s) → `roll` (`to`: a tuck roll along the floor; he comes up
  crouched FACING the fight again) → `getup` (after a roll: into his pose; else a `rise`). Then any blow / shot as usual.
  Demos `ground_stage_ep/h2/fights/fx_down_stab` / `fx_down_kick` (`.strip.jpg`).

## Grabbed from behind (and breaking free)

Poses: `z_grab_back` (the dead one ~35 units behind, facing the same way, arms round his chest by a `grip` on `chest`),
`grabbed_back` (pulled back, hands on its arms), `elbow_back_load` → `elbow_back` (the elbow driven back, the body leaning into it),
`headbutt_load` → `rear_headbutt` (the head snapped back), `knife_back_wind_r` → `knife_back_r` (hand 1) / `knife_back_wind_l` → `knife_back_l` (hand 0) (a blade back past the
hip, reachTip 12.6), `duck_slip` (dropping out of the hold).

fight-gen beats: `grabbed` (from the lane at his BACK, a WARN if it comes from in front: it runs in and locks on, the pair sways in
the hold until the escape) → one escape: `elbow_back` (it lunges in to bite and meets the elbow: knocked down, climbs back up),
`headbutt_back` (it reels back a step), `stab_back` (a kill; the knife hand by itself) or `duck_out` (he drops out of the hold, slides
forward and turns; it stumbles into the gap and turns). He turns to face it after each; then finish it (`hit`, `shot`). reach-check
measures the elbow / the back of the head. Demos `fx_grab_elbow` / `fx_grab_head` / `fx_grab_stab` / `fx_grab_duck`.

## Out of a hole in the wall / a vent

Step **`wall_out: { at?: "<plates_meta holes name>" | [x, y], w?, h?, dur? 2.2, break?, low? }`** on a dead actor; its x, y = where it
lands on the floor (in front of the wall). Before the step it is behind the wall (hidden). Then, front view, seen ONLY through the
hole (a clip in the hole's ragged outline), it comes toward the camera out of the dark (scale 0.72 → 1, fading in), clawing, hands on
the edges; the clip opens as it pulls itself out (40–58 %), it drops to the floor (a high hole), lands in a squat and stands (front
view; it turns when it moves). `low` (a vent at the floor; automatic when the hole's centre is < 45 units over the floor): it crouches
out and stands. `break: true` = the wall bursts as it starts (plaster chunks thrown out onto the floor, a dust puff, rubble left
under the hole); without it the hole is already there. Object `wall_hole` is added by itself (the dark hole, cracks, rubble).
Shot while still in the hole: its head snaps back and it sinks into the dark (aimed rounds go at its head IN the hole).
plates_meta `holes` may give `{ "x", "y", "w", "h" }` for a painted vent.

fight-gen: `dead[]` `state: "wall"`, `hole: [x, y] | "<name>"`, `land?: [x, y]` (default: under the hole, on the hero's line),
`break?`, `low?`, `dur?`, `out?` (when it starts; default: timed to come out and walk straight into its first beat; a `shot` beat
takes it while it is still in the hole). Demo `fx_wall_fight`; by hand `h2/parts/pw2.json` (`fx_wall`).

## Swarmed (a crowd on the hero)

Crowd phase **`{ at, behavior: "swarm", on: "<actor key>" | [x, y], dur? 1.2, stagger? 0.12, ring? 0.3, gait? "run", shove?: [t, …] }`**
(zombie crowds). Each member runs to a slot round the target (the side it starts on, three to a layer: one a little behind, one
level, one IN FRONT that hides him; further layers behind), nearest first; then it presses: leaning in, the front layer's hands
clawing at his chest, heads bobbing to bite. `shove` times: the front layer is driven out and leans back, then presses in again. A
crowd `kill` wave drops them where they press (`order: "near"`, `from` = the hero). The hero inside: `grabbed_back` + `struggle`,
then a shove / blows. Demo `h2/parts/pw4.json` (`fx_swarm`).

## Motion 7 automatics around these (nothing to write)

- A round aimed at one knocked down by an earlier blow (a strike with `hit.getup`, or any push) goes where the push left it, at its
  head in the fall / sit / climb; an `auto` blow is chosen and placed the same way (a sitting head gets a low blow). Explicit
  `slide` steps count too.
- A body already low (kneeling over him, crouched, sitting) that is knocked down does not pop up into the standing recoil first;
  hit again while down, the new fall starts where it lies; a kill cancels the climb back up that a knockdown had scheduled.

**Gate `pose-pops.mjs`** (`node pipeline/h2/pose-pops.mjs <ep dir> [--part N | --file …]`, part-gates runs it on shots with a `lie_`
pose): POSEPOP = a figure lying most of a shot that pops upright for < 0.6 s (a pose glitch), checked at 30 fps. E041 gate pass
(2026-12-02): only a pop the camera SHOWS counts — at least one frame of the pop with the figure's box (standing height, ± 0.3 of it
across) inside the camera rect; a body off frame that glitches is not reported.

## Known limits

- A body lying along the depth is a foreshortened front view: blows reach its head from either side. `z_crawl_away` shows the face
  (a front view), not the back of the head.
- A swarm presses round the target where it stands (it does not carry him along); kill waves drop the members at their slots.
- `wall_out` is a hole in the BACK wall (toward the camera); a hole in a side wall: stage a walk out of a door-like cut by hand.

## Below a rail (H2-E020 v05, 2026-11-07: the pile on the top row, the ladder foot, the barrier gap)

The dead one stands on a LOWER ground (the top row under the spot platform, the landing at the ladder foot, the far side of a
barrier) and its head comes up to or below the attacker's feet. `pose: "auto"` measures the real height (positions + scales):
- pole: a head ≈ 1 m below → `pole_drop` (the pole near upright, steel end down, choked; rammed down past the rail), ≈ 1.7 m below
  → `pole_drop_deep`; between them the knees fit (`~d10` / `~u6`). The drops reach only ≈ 50 units ahead: stand at the rail, the
  pile right under it (`platform_side_*`: the rail's front edge (1333,598)–(1556,627), `pile_levels` / `pile_foot` in plates_meta).
- clamp: `bar_low` at a head ≈ 1 m below, `clamp_over` (leaning out, swung down from high behind) ≈ 1.7 m below.
- Give each dead one its own `y` / `s` on the lower ground (`offWalk: true`, climbing between `pile_levels` with `go`); the plate's
  occluders hide what is under the platform. A climber met by a blade's low cut stays fight-gen `enter: "climb"`; the pole has no
  climber recipe in fight-gen yet — write the strikes (`pose: "auto"`) as in the demo shot `v05_pile_rail`.
- `fight-matrix.mjs … --situations below,below2` checks every weapon at these heights.

## Bodies on stairs (H2-E030 engine pass E, 2026-11-08)

_Before: a body killed on a flight lay as one straight plank along the slope line (`down.slope`), sometimes in mid-air past the
flight's top / foot or off its open edge._ Now a body that comes to REST LYING on a ground with `steps` (plates_meta `grounds[]` with a
step-nose `line` + `steps`) lies ON the treads, by itself:

- **Bent along the flight**: every joint keeps its distance along the body, measured along the step-nose line from the feet (the
  root), so the hips and shoulders rest on the noses (sagging a little into the tread corner), the head lies up- or downhill by
  the fall (`back` / `spin` / `thrown`: behind the way it faced; `fwd` / `fold` / `crumple` / `knees`: ahead) — face it the way the
  blow drives it.
- **Draped**: hands, elbows, knees and feet sag down onto the tread below their edge.
- **Past the ends**: the part of the body beyond the top nose lies flat on the landing, beyond the foot flat on the floor (a
  neighbouring ground `line` at about that height, else flat at the end's height) — no mid-air plank.
- **Never off the open edge**: the body (every joint and the head's rim) is kept behind the flight's front edge — the ground's
  `poly`, or a plates_meta `rails` entry whose `floor_y` is `"grounds.<this ground id>"` (wharf_steps_night `steps_edge`). A flight with
  neither keeps the body within about a riser of the line (a crowd member's random `y` snaps onto the flight as it falls).
- **Persists**: a later shot with the same actor at the same spot and `down: { style, dur: 0 }` (fight-gen `state: "dead"`) draws the
  same rest at t 0. Blends in over the second half of the fall (the standing part of the fall is unchanged).
- Works for every lying fall (`down` steps, strike kills incl. `pose: "auto"` / fight-gen `hit`, crowd `kill` waves, `still` on a body
  already lying). NOT for: a body that does not end lying (`sit` knock-downs), a body thrown over (`fall_off` / `throw_over` / `tumble`:
  the CQB kit moves it), a numeric `slope` (the old rigid tip), `stairs: false` on the down step / on the crowd.
- `slope: "auto"` / `true` on a stepped ground now means this rest (leave it in or drop it).
- **Gate**: from H2-E030 on (h2/cast.json `episode` ≥ E030); an older episode only with `stairs: true` on the down / the crowd — its
  rendered stairs bodies (E026, E029) stay the old tip.
- The rest follows the plate's measured `line`: a line drawn mid-tread (wharf_steps_night) puts the bodies mid-tread; a mis-measured
  line puts them off the painted steps (fix the plates_meta line, not the shot).

Demo `episodes/H2-E030_unemployed_zombie/h2/_demo/E_stairs.json` (kills + persist + crowd wave on `stair_flight_dark`, open edge on
`wharf_steps_night`; contact sheets `h2/preview/E_stairs/snaps/`).

## Rest shapes (H2-E033 engine pass 2F, 2026-11-11) — `rest`

_From: E033 P1 fix report — every body lay alike whatever its fall (crumple / knees / fold / fwd / back all ended in the same two
lies) and, for one attacker side, every head pointed the same way._

`rest: "style"` on a **strike** (passed to its hit), a **hit** (gunfire `hit: { rest: "style" }` too), a **`down`** step, a `tumble` /
`fall_off` (default at **motion 11** for every kill fall; `rest: false` = the old lie). The fall plays as before and ENDS in the rest
shape its style gives, a small seeded variation per body (arms, knee, head roll):

| fall style | head behind (driven back) | head ahead (driven forward) |
|---|---|---|
| `back` | `rest_back` (flat, one arm flung over the head) · `rest_back_knee` (one knee up) | — |
| `thrown` | `rest_back_arms` (both arms back over the head, legs splayed) · `rest_back` | — |
| `spin` | `rest_back_arms` | `rest_front_reach` (twisted onto its face, one arm reaching on) |
| `fwd` | — | `rest_front_reach` · `rest_front_leg` (face down, a calf up) |
| `fold` | `rest_curl` (knees drawn up, arms in) | `rest_front_leg` |
| `crumple` | `rest_curl` | `rest_knees_fold` (folded over its knees, face on the floor) |
| `knees` | — | `rest_knees_fold` · `rest_front_reach` |

The head goes the way the blow drives the body (its `dir` against the way it faced); ground kills (`flat`, `still`, `legs`) and
knock-downs (`sit`) are unchanged. `rest: "<a rest pose name>"` forces one shape; its small variation is still hashed from the shot id, so
the same body drawn in the next shot shifts a little — **`rest: "rest_curl~v3"`** (suffix `~v0` … `~v5`, H2-E036 fix pass 2026-11-16) pins
the variation: write the same string on the kill's `hit` and on that body's `down` (dur 0) in every later shot (E036 sh_s3_016 → 018 → 020;
the kill fall also slides the body ~30–50 px along the shot's direction — place the later shots' bodies where the engine left them). The rest poses are ordinary poses too
(`pose: "rest_curl"` for a body already lying at t 0).

- **`rest: { against: x }`** — slumped against a wall (a crate, the well, a tank) at stage x: the blow drives the body back until its
  back meets x, it slides down it and ends `slump_wall` (sitting, head dropped onto the chest, arms dead, legs out; fall style
  `wall_slump`). Put x on the wall's face on the side the body stands (the back is ≈ 9 units behind its feet).
- **`slump_wall`** (pose) = the real slump for a body sitting against a wall at t 0; `sit_wall` stays the LIVING sitter (upright, knees up).
- **Crowds** `rest: "mixed"` (or a rest pose name): a crowd's `kill` waves end in mixed rest shapes, and `behavior: "lie"` members lie in
  mixed shapes (`rest_back`, `rest_curl`, `rest_front_reach`, `rest_back_knee`, `rest_front_leg`, `rest_back_arms` by seed) instead of
  all `lie_side` — a field of bodies.
- Demo `h2/_demo/E2F_rest.json` (a knife fight with four rest falls, the well slump, a crowd volley wave + a lying field; contact sheet
  `h2/preview/E2F_rest/snaps/contact-sheet.jpg`); pose sheet `h2/_demo/E2F_restsheet.json` (`h2/preview/E2F_restsheet/`).

## Bodies on steep stairs (H2-E033 engine pass 2F, 2026-11-11) — with `rest`

_From: E033 P10 reports — an automatic lie on a near-vertical / curved flight landed off the edge; `tumble` with no `to` left the body
standing; a gunfire kill with `fwd` + a numeric `slope` tipped rigidly over the treads; `sit_wall` read as standing._

With `rest` on the fall (or motion 11), on a ground with `steps`:
- **A gentle flight** (spiral_stair_side_dawn, desal_stair_day): the body lies bent ON the treads ("Bodies on stairs" above) — now also
  for a numeric `slope` (ignored), the end of a `tumble` / `fall_off`, and a plate whose `rails` entry is a HANDRAIL above the treads (it
  is no longer taken for the flight's open front edge — that lifted bodies off the stair into the air).
- **A steep / curved flight** (a segment steeper than ≈ 50°, or a line that doubles back in x: spiral_stair_dawn `flight_low`,
  `flight_mid`): the body lies flat **across one tread**, slid inside the flight's band (its `poly` at that height; no poly: centred on the
  line). A body longer than the tread is centred (its head may touch the stringer).
- **`tumble` with no `to`** + `rest` (or motion 11): it rolls DOWN its flight `treads` treads (default 3) along the line and ends lying on
  them (the old tumble without `to` did nothing: the body stayed up).
- Demo `h2/_demo/E2F_stairbody.json` (kills + a tumble on spiral_stair_side_dawn, kills on the spiral flights of spiral_stair_dawn, Mara
  `slump_wall`; `h2/preview/E2F_stairbody/snaps/contact-sheet.jpg`, before `h2/preview/E2F_stairbody_before/`).

### Lying tops in a pile (H2-E034 engine pass C, 2026-11-12)
Torso garments (tee / polo, jacket / coat, combat shirt, dress) follow every rest / lying shape, but in a DENSE pile of dead (the limbs
buried under the next bodies) a flat-filled square-cornered top reads as a coloured board across the bodies (H2-E034 sh_s10_027:
white / red tees, the blue dress, brown coats with a shoulder bag). Opt-in **crowd / actor `soft_lie: true`** draws a lying body's top
body-shaped (rounded shoulders, a soft chest curve, a rounded hem). It helps; what helps most is the data: fewer dead per area (spread
the `area`, or two rows with a gap), `scale` a little smaller for the back rows, and fewer bright tops in the mix (add plain dead:
`who` lists / `mix: "street"` for some rows).

## Motion 13 (H2-E036 engine pass, 2026-11-16)

With `motion: 13`: **a kill at a dead one in its `emerge` climb** (a round or a blow, `weight: "kill"`) stops the climb ON THE HIT —
not at the later fall. Killed before 80 % it drops straight back down the hole from that depth (0.05 s after the hit); at ≥ 80 % (a
knee on the lip) it falls from where it knelt, never first climbing on to its full height. Before, the climb went on through the round's
flight + hit-stop + hold (≈ 0.4–0.6 s): the dead one "stood up and walked off" (E036 F23 dropped `emerge` for it). Aim rounds as before
(the round flies to the live head); a round fired at ≥ 80 % lands on a body already almost out.

## Motion 15 (H2-E037 engine pass C, 2026-11-19) — blows and rounds at a body after `fall_off` / `tumble`
On with h2/cast.json `motion: 15` or a shot's `stage.motion: 15`. Once a `fall_off` / `tumble` WITH `to` has landed (t ≥ step t + its `dur`),
every aim at that body reads where it LIES — the fight matrix's head lookup (`pose: "auto"` picks a ground blow at its head), strike
step-ins, gunfire `target`, `hit` placement: x = `to` ± 46 units (the renderer's own end of the fall), y = `to[1]`, lying on its back /
front as the fall ends (`lie_back` / `lie_front`). Before, all of them read the body's START point (E037 F09: a blow at a dead one thrown
down the bank found no head → reach gap 122 units in the demo; now 0). Mid-fall and `to: null` (fell out of the frame): unchanged. A `go`
written after the landing takes over again. Nothing to write beyond the level: the attacker walks to the body (same ground line) and
strikes `pose: "auto"` (demo C_fall15). reach-check measures the drawn body, so it already agreed with the picture.


## Motion 18 A: trample contact, herd gallop, body heaps (action-detail pass, 2026-11-19) — the heaps

_From: owner after H2-E038 — the dead after a mass kill lay in a regular grid, all horizontal, same side; nothing piled or tangled._

On with `cast.json → motion: 18` or `stage.motion: 18` (code: stage.js block "motion 18 pass A"; the trample and herd half is in
animals-farm-site.md "Motion 18 A"). Every dead body of an m18 shot gets a REST in one heap registry per shot (all crowds together):
- **Which bodies:** crowd `kill` waves (the plain waves: volleys, blows, `order` sweeps; the fire / train / sink / burn / shock kits keep
  their own), `trample` victims, and `behavior: "lie"` crowds that are bodies (`rest` or `heap` set, and no other behaviour in the shot:
  the starved dead that later `rise` keep the old lie). Heap bodies have their eyes shut.
- **Shape:** the rest shapes of motion 11 (`rest_back`, `rest_back_arms`, `rest_back_knee`, `rest_curl`, `rest_front_reach`,
  `rest_front_leg`, `rest_knees_fold`) by the way the body fell (back / face down), each with its seeded variation. A kill-wave body
  slides 8–30 units on along its fall while it drops (it ends near, not exactly on, the spot where it stood).
- **Orientation:** ACROSS the frame (either way round), DIAGONAL (foreshortened and slanted into the depth) or ALONG THE DEPTH (the
  depth-lying poses, head toward or away from the camera). Weights: kill waves and lie fields across .5 · diagonal .3 · depth .2; a
  herd running across the frame .55 / .35 / .1; a herd running along the depth .15 / .3 / .55 (bodies flung down the path lie along it).
  ALONG THE DEPTH since 2026-11-20 (heapfix) = a rest shape on a STEEP DIAGONAL (25–40° off the depth axis, foreshortened by the plate's
  own ground perspective, never a squashed front view that read as a short standing figure) with a long low floor shadow (0.13).
- **Piles:** bodies are placed in settle order; one that lands on an earlier body (similar depth, overlapping ≥ 22 %) DRAPES over it:
  lifted where they overlap, the rest of it on the ground, drawn on top. Piles stack about 2–3 bodies high, no more. An actor killed in
  the shot (`down`, not `alive`) whose body falls onto heap bodies lies ON them (over the second half of its fall; its rest shape is
  the motion-11 one). The engine sets a non-enumerable `A._m18` on every actor of an m18 shot for this.
- **Lie fields** gather into piles: 2–5 seeded pile centres in the `area` (or `heap.at`), each body pulled part of the way to its
  nearest one (`pull` 0.3; 0.12 when motion 18 B already laid the crowd out in clumps), so the field is dense in places and sparse at
  the edges.
- Crowd field **`heap`** (m18 only): `false` (off: the old waves and lie) | `{ at?: [[x, y], …] (pile centres), n? (number of
  centres), pull? (0.3), over?: [[x0, y0, x1, y1, h], …] (an obstacle: its foot line on the ground + its height in metres: a barrier,
  a row of bales, a trough edge), tilt? (deg: a slope the bodies lie on), orient?: { across, diag, depth } (weights), shapes?: [rest
  pose names] }`. A body whose rest falls across an `over` line (within about 22 units of depth) is folded over it: hips on top, torso
  and arms hanging in front, legs behind (over a low bale the legs reach the ground). Measure `h` on the plate (the hips sit at `h`).
- Recipes: the field after the stampede = the lying crowds as before (`behavior: "lie", rest: "mixed"`) at motion 18: piles and
  tangles with nothing else written; denser where the herd struck = one `heap.at` there. Bodies against the pen barrier:
  `heap: { over: [[0, 714, 1920, 862, 1.1]] }` (avenue_pens_burnt_night, demo T3).
- **Plain and fire kill waves at motion 18** (automatic, any crowd kill without a kit of its own; `heap: false` = off): no fall style
  takes more than ≈ 40 % of a crowd's kills — a wave written with one `style` keeps it for about a third and moves the rest to its
  family (back → spin / thrown / crumple / fold / knees, fold → crumple / knees / fwd …); a dense wave is spread to at most 12 kills a
  second from its first kill (60 written into 1 s now take ≈ 5 s), so each drop reads.
- **Held upright poses at motion 18** (actors, automatic): a living actor holding a named upright pose (aim, guard, ready, stand …)
  breathes and shifts its weight — the torso sways ≈ ±3.5° over 3–7 s and the head nods with the breath, so the head moves ≈ 2–3 % of
  the figure's height (before: < 1 %). Not zombies (they have zombie life), nor seated / kneeling / lying / rest / slumped / hanging /
  bang poses, nor grips, `hands`, struggles, falls; `idle: false` on the actor switches it off.

## A club swung up from the floor (H2-E016 engine pass A, 2026-11-20)

On his back (the `knocked` / supine frame) with a baton, bar or bat in hand 1: POSE `supine_swing_wind` (the club cocked back over his
head along the floor) → `supine_swing` (swung up into the head of the one kneeling over his legs, `z_on_top` ≈ 10 units past his hip).
fight-gen `stab_up` writes it with such a weapon (fight-matrix.md "H2-E016"); twice = the second kills.
