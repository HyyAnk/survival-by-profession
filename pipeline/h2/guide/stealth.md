# Stealth — hiding, cover and sneaking past the dead (2026-11-24, no motion level)

Hiding from the dead is the suspense beat of every episode. Until this pass the dead had no awareness: they never heard,
looked, searched or lost interest, and every near miss was hand-animated. Now a shot can switch on **awareness** and the
engine plays the dead's side by itself: they hear a noise, turn, walk to it, sniff, search, lose interest and wander back to
where they were — or they see someone, snarl and charge. The hero gets the hiding kit: hiding spots, playing dead, holding the
breath, sneaking that freezes when a head turns this way, a misstep, a thrown distraction, peeking, a POV through slats.

Engine: `channel/h2/src/stage/99w_stealth.js` + `src/rig/99w_stealth.js` (poses). Gate: `pipeline/h2/stealth-check.mjs` (run by
h2-merge). Demos: `episodes/H2-E018_teacher_zombie/h2/_demo/stealth_hide.json`, `stealth_spots.json`, `stealth_more.json`, `stealth_carry.json`;
regress set `st_check`. Debug: `node pipeline/h2/stealth-debug.mjs <ep dir> <file.json> [--shots a,b]` prints what every dead one did
(hear / investigate / sniff / suspect / lost / rejoin / spot / charge) and the hero's state every 0.5 s.

## When it is on

Only in a shot that asks for it — every other shot mounts and draws exactly as before (no motion level):
- any stealth step on an actor (below), or
- an actor / crowd `aware: true | { … }`, or `stage.aware`, `stage.stealth`, `stage.noises`, `stage.pov_mask`, `stage.hide_carry`.

In such a shot EVERY dead one (zombie actors and zombie crowd members) is aware unless it says `aware: false`. Lying / slumped /
banging / swarming crowd members and hidden actors take no part.

## The dead: what they do (nothing to write)

| state | what it looks like | from → to |
|---|---|---|
| idle | its own plan (planned walk / pose); standing still, it now and then turns its HEAD to look back over the shoulder (the body stays; ≈ 1–2 s every 3–5 s; crowds: 60 % of the members, side views only) — it sees behind it then | → hear / suspect / spot |
| hear | turns its head to the sound, freezes listening (0.2–0.5 s reaction) | → investigate (a loud or near noise: thrown thing, glass, shout, gunshot, a misstep close by) or search (a far / quiet one) |
| investigate | shambles to the sound (0.75 m/s), **walking round a counter / wall / obstacle in the way** (to its nearer end, 0.45 m clear, inside the plate's `walk` band); no way round, or a detour longer than `aware.detour` (12 m) more than the straight line → it stops at the counter and sniffs over it; `aware.path: false` = always stop at the first counter (the scripted near miss over a counter) | → sniff |
| sniff | head up sniffing (`z_sniff`), bent low over a hiding place (`z_sniff_low`) | → search |
| search | sniff / look about, the gaze swinging | → back |
| back | wanders back into its own plan (to its post, or catches up with its planned walk) and carries on | → idle |
| suspect | something half-seen: stops, faces it, sniffs (1.6 s); then cools off for 4 s | → search / spot |
| spot | snaps round at the target, snarls (heard by the dead within 8 m) | → charge |
| charge | runs at the target (round counters the same way) and stops at arm's length — the fight / flight is yours to plan | — |

**Hearing.** Every noise has a radius in metres; a dead one within it hears it (`aware.hear` scales it, a crowd behaviour `still` hears
at half). Sources: footfalls by gait × the plate surface (st_creep 0.8, sneak 1.1, crawl 0.6, walk 3.5, run 8, sprint 10 m; carpet / grass
× 0.55–0.6, tile / wood / metal / gravel × 1.2–1.4; one per 0.5 s while moving), `misstep` (glass 9, can 8, board 5, branch 6, gravel 4),
a thrown thing landing (stone 10, can 12, bottle 14), `say` (talk 5 m; `whisper: true` 1.2), `expr: "shout"` / `shout: true` (15), gunfire
(40; `silenced` 6), glass_burst (12), explosions (60), door / shutter keys (6 / 12), lock rattles, things knocked over (crowd push), barricade
bangs, a spotting snarl (8), and the planner's `noise` (below).

**Sight.** A cone from the head (`aware.cone`, 110°) out to `aware.sight` (9 m), shortened by darkness (`stage.stealth.dark` 0–0.7, else from
the tint and a night / dark / dusk plate name; a lamp / glow / fire near the target gives it back) and by smoke on screen (× 0.4). Within
1.1 m it notices all round. The line from its eye to the target's head and hip is tested in 3-D against every opaque plate cut-out and
solid climbing-pass obstacle that lies between them in depth — blocked when both are hidden, "only the top of the head shows" (× 0.35)
when only the hip is. How visible a target is: standing 1, crouched (`st_crouch`, `st_creep`, sneak) ≈ 0.5, prone / crawling 0.3, × 0.7
when still, × 1.4 running; in a closet / locker / under a bed or car / in a vehicle / in water 0.02 (0.22 peeking), under a table 0.12,
prone in tall grass 0.1, playing dead 0.02 while still. Seen, a **suspicion meter** fills (fast when close); 0.4 = suspect, 1 = spot. A
still hider in an enclosed spot / under a table / prone in grass / playing dead can only be suspected (sniffed at), never spotted — a
mistake (moving, peeking, a noise) gives him away. A hider who breathes within 1 m of a dead one is smelled (slowly); `hold_breath` stops it.
Dead outside the plate (x < 0 or > 1920) see nothing (`aware.offscreen: true` = they do).

### `aware` keys (actor / crowd / `stage.aware` for all)
`sight` (m, 9) · `cone` (deg, 110) · `hear` (× 1) · `react` (s) · `speed` (investigate m/s, 0.75) · `charge` (m/s, 4.6) · `path: false` /
`detour` (m, 12) · `return: false` (stays
where it lost interest) · `investigate: false` (turns and searches, never walks over) · `deaf` · `blind` · `glance: false | [[t0, t1] …]` ·
`glanceShare` (crowd, 0.6) · `spot: false` (never spots: suspicion only — a planned miss) · `spot: <t>` (spots at t — "it saw you") with
`target: "<key>"` · `chase: false` (snarls, does not run) · `offscreen: true`.

## The hero's steps

All are actor steps (`{ t, <step>: … }`); they turn into ordinary steps at mount (go / pose / face / z / expr / breath / tremble / sink),
so every other pass and gate reads them.

### `hide: { spot, at?, obj?, face?, gait?, pose?, until?, box?, depth? }`
**An object** — `hide: true` keeps its old meaning (off stage). The figure goes to `at` (`[x, y]` or a plates_meta spot name; else the `obj`'s
place; else where it stands) at a sneak (`gait`), tucks in with the spot's pose and faces the nearest dead one (`face` to choose). The hiding
lasts until its next go / hide / sneak_to / standing pose (or `until`).

| spot | pose | what hides him (gate NOSPOT checks it) |
|---|---|---|
| `behind` | `st_crouch` (head ≈ 0.45 of his height — under a counter's top) | a plate cut-out / solid obstacle between him and the dead: the engine SNAPS him right against the nearest one within 1.5 m whose span covers him, on the side away from the dead (`snap: false` = as written) |
| `under_table` | `st_tuck` (knees up, head down); under a `furniture` table too low for the tucked head (its height in figure units) → `st_prone` | a `furniture` table (`obj`) or a painted one with a cut-out over him |
| `under_bed` / `under_car` | `st_prone` (the body is shifted back so it lies under the obj — x is the FEET) | `obj` (bed_line / vehicle), drawn in front of him |
| `closet` / `locker` | `st_closet` | an engine `hide_box` is drawn at `at` (louvred door: he shows in thin strips; the door opens for him, shuts, opens when he leaves) — `box: false` for a closet painted in the plate |
| `in_vehicle` | `st_duck` | `obj` (vehicle) |
| `among_bodies` | `st_play_dead`, eyes shut, no blink | lying bodies within 2 m (a crowd `behavior: "lie"`, dead actors down) — gate BODIES |
| `tall_grass` | `st_prone` | a `tall_grass` object in front of his feet line |
| `water` | `stand`, sunk to the chin (`depth` 0.8) | the water in the plate |

`play_dead: {}` = `hide: { spot: "among_bodies" }` where he lies.

### `sneak_to: { to, via?: [[x, y] | spot …], gait?, dash?: true | [leg index …], watch?: [keys], pause?: false, end? }`
Moves along the legs at `st_creep` (default: a crouched walk with the head at counter height, 0.5 m/s; `gait: "sneak"` the upright sneak,
`"crawl"` / `"low_crawl"` on the floor) and FREEZES (`st_crouch` / `st_prone`) while an aware dead one within sight looks his way with a
clear line — the engine simulates the dead first (a stone already thrown, a misstep heard, near misses), so he moves while they walk to
the noise and freezes when one turns. A `dash` leg is a low run between covers (`st_lowrun`, 3 m/s — loud on hard floors: the dead may hear
it) that waits until every head is turned away for the whole run. Ends in `end` (default `st_crouch` / `st_prone`). A watcher that never
looks away holds him 5 s, then he goes anyway (a warning; the gate says if he was seen).

### `misstep: "glass" | "can" | "board" | "bottle" | "branch" | "gravel" | { kind, r? }`
He stops, the foot comes down on it (`st_misstep`: jerk back, arms out), a scared face, a look at the nearest dead one, then back to his low
pose and a tremble; the thing is drawn on the floor (shards / a can rolling away / a cracked board); a noise at his feet → the dead turn.

### `distract: { throw: "stone" | "bottle" | "can", to: [x, y] | spot, r?, hand? }`
The thing is in his hand from 0.25 s before the wind-up until it leaves it (props `st_stone` / `tin` / `bottle`; `hand: false` = none). Wind-up and release (crouched variants when he is low), the thing flies in an arc (sorted by depth along its flight), lands — stone and can
bounce / roll, a bottle bursts into shards — and the noise there pulls the dead over. Aim it where the dead can walk (they stop at counters).

### `peek: { dur?: 1.2, how?: "over" | "around" | "under" }` · `hold_breath: { dur: 3, heartbeat?: true, shake?: true, under?: false, after?, hush? }`
Peek = `st_peek_over` / `peek` / `st_peek_under` for `dur`, then back — while peeking he is more visible. Hold breath = lips pressed + puffed
cheeks (drawn in the head), no breath movement, he cannot be smelled; the hands shake in the last 40 %; at the end a hard breath out that calms
(`breath: { level: "hard", calm: 3.5 }`) and a scared face (`after`); `under: true` in water = he ducks under (sink to the top of the head).
Foley: a heartbeat every 2.8 s (`heartbeat: false` = none), the shaky breath out, and the ambience ducked by `hush` dB (4) over the window.

### On the dead: `near_miss: { target, to?, gap?: 0.75, dy? }` · `sniff: <s> | { dur, low }` · `search: <s>`
`near_miss` = the scripted near miss: it walks up to the hider (`gap` metres beside him, on its side), stops, sniffs, bends low over him,
turns its head away, then turns and walks on to `to` (default 3 m past him). During it the simulation leaves it alone (it cannot spot him).
`sniff` / `search` hold those beats for their length.

### Noises the planner adds
- actor step `noise: { r, kind? }` — a noise at the actor's feet (a dropped tray, a phone buzzing). (A NUMBER `noise` elsewhere keeps its
  old meanings — screen noise on SP01 objects.)
- `stage.noises: [{ t, at: [x, y] | spot, r, kind } | { t, actor, r, kind }]` — off-screen bangs, a car alarm, a voice down the corridor.

## Across cuts (carry.mjs)
Someone still hiding when a shot ends (closet, under the table, behind the counter, playing dead …) is still hiding in the next shots of the same
place (same plate, same scene, no `cut`) that do not start their own hiding: carry.mjs writes `stage.hide_carry: { <key>: { spot, x, y, obj?, pose },
_auto: true }` and the engine puts him there from t 0 (no walk, a closet / locker drawn with its door shut) and makes the dead aware. The table /
vehicle / bed he hides under must be in the next shot too (same object id). Write `stage.hide_carry` yourself for a hiding place that starts a scene.

## Objects
- `hide_box { kind: "closet" | "locker", x, y (front floor middle), w?, h?, color?, door?: [[t, 0..1] …] }` — usually made by `hide`; sorted with
  the actors (interior behind the hider, door in front).
- `tall_grass { x, y (front foot line), w (px, 300), h (figure units, 46), depth?, color?, sway?, density?, block?: false }` — a band of
  swaying blades drawn in front of whoever lies / crouches behind it; it blocks sight like a cut-out (`block: false` = drawn only).
- `stage.pov_mask: { kind: "slats" | "keyhole" | "gap", at?, until?, n? (slats, 6), open? (share open, 0.42 slats / 0.22 gap), tilt?, x?, y?, r?
  (keyhole), alpha? }` — the camera from inside the closet / behind a door: a black mask on the SCREEN with the opening cut out (fades in /
  out over 0.3 s). Pair it with the shot from outside.

## Poses (rig, any shot)
`st_crouch` `st_back_cover` `st_freeze` `st_peek_over` `st_peek_under` `st_prone` `st_tuck` `st_closet` `st_duck` `st_play_dead`
`st_misstep` `st_throw_wind` `st_throw_release` `st_creep` · gaits `st_creep`, `st_lowrun` · the dead: `z_sniff` `z_sniff_low` `z_listen` ·
expressions `held_breath` `play_dead` `z_search`.

## Gates
- `node pipeline/h2/stealth-check.mjs <ep dir> --part N` (h2-merge runs it): SEEN (a hider in a dead one's sight, ≤ 4 m, clear line, visibility
  ≥ 0.3 for ≥ 0.5 s, not spotted), SPOTTED (spotted and he does not run / fight within 1.5 s, in a shot that does not expect it — `aware.spot`
  or `stage.stealth.spot: "ok"` = expected), UNHEARD (a noise reaching a dead one marked `aware: false`), NOSPOT, BODIES, WARN.
- `threat-check.mjs`: in a shot with aware dead, the hero hidden / playing dead / sneaking / crouched still and NOT spotted counts as in
  cover (NEAR / HERD / FROZEN skipped); **OPEN** = the hero in the open within 5 m of aware dead for ≥ 0.5 s, unspotted only by luck.

## Planning tips
- Hide him BEFORE the dead come in (or keep them off the plate): walking to a hiding place in front of an aware dead one gets him spotted.
- Behind a counter: `hide: { spot: "behind" }` near it snaps him against it; `st_crouch` (default) or `st_back_cover`.
- A stone / bottle pulls the dead to where it lands; they stop at the first counter. Sneak the other way while they walk.
- A near miss: `near_miss` on the dead one + `hold_breath` on the hider at the same t; or let the simulation make one (a breathing hider
  within 1 m is smelled; a misstep near the counter brings them to it).
- Being found is a beat too: `aware.spot: t` (or let it happen) and plan the run / fight from there (SPOTTED needs a reaction within 1.5 s).

## Weak spots (honest)
- Path finding goes round one cut-out / obstacle at a time by its x-ends (up to four in a row); it does not know painted walls without a cut-out,
  doors, or the plate's furniture that is not cut out — a dead one may walk through those.
- A crowd member killed by a `kill` wave while the simulation moves it falls where it was; the wave's aiming (gunfire tracers, arrows) still
  aims at its PLANNED place.
- Thrown things are a plain stone / can / bottle.
- The planner still places the hider's table / vehicle / bed in the next shot for a carried hiding place.
