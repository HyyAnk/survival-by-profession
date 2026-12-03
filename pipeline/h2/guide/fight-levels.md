# H2 guide module — fight-levels

Motion 10 (`h2/cast.json → motion: 10`, written by `h2-init` since 2026-11-08): every fighter fights at the level of its JOB. Part of
`pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → `pipeline/h2/ENGINE_INDEX.md`; blows: `fight-matrix.md`; variety:
`fight-variety.md`; fight-gen: `close-quarters.md`).

_From: owner 2026-11-08 ("some jobs fight far better than others — classify how well and how fast each hero puts the dead down,
skilled or clumsy, into three levels with three skill sets"; then "ORDINARY a little more effective, or the fights drag"; then
"raise the number of dead at every level"). The script agent writes the level: `docs/script-agent-combat-level-prompt.md`._

## Where the level comes from

- Script frontmatter `combat: { level, score, rubric, edge, weak, main_weapon, gun_level?, arc? }` (+ `combat: SKILLED` on a
  supporting / extra entry) → ingest → `h2-init` writes `characters.<id>.combat = { level, gun?, arc?, edge, weak, main_weapon }`
  (an existing cast only gets the levels it lacks; its motion is never changed).
- `arc: [{ day, level, why }]` — `h2-merge` writes `stage.combat.<actor key> = { level }` into every shot whose Situation Bar day
  is past the arc entry (fight-gen, fight-tempo and fight-level read the day the same way).
- A shot may set `stage.combat: { <actor key>: "ORDINARY" | { level, gun } }` by hand (an injury beat); a fight file may set
  `"level"` (hero) / `team[].level` (fight-gen writes it into stage.combat). Shot level > arc > cast.
- No level (old casts, the dead, generic people) = exactly as before (motion 9).

## The three skill sets (planning numbers)

| | ELITE | SKILLED | ORDINARY |
|---|---|---|---|
| jobs | soldier, assassin, bodyguard, karate sensei, tank commander | firefighter, fighter pilot, police, hunter (`gun: ELITE`), guard, builder | every civilian job |
| tempo (engine) | `fierce` (snap) | `firm`: wind × 0.62, hit-stop ≤ 0.1, follow × 0.72 | `rough`: wind × 0.85, follow × 1.05, body carried past the contact |
| kills set up (body blow first) | 1 in 8 | 1 in 3 | 1 in 2 — half of them a MISS |
| kill spacing (min) | 0.45 s | 0.7 s | 1.2 s (1.2–1.8 s) |
| dead per shot / passage (max) | by weapon, table below (a choke stream may go on) | by weapon (2–3 close at a time) | by weapon (1–2 at a time, never surrounded) |
| kit | everything: combos, two weapons, CQB, swords, roll + fire, fire on the move | the job's tool at full power, shove / push kick, stomp, butt stroke, team play — no combos, no two weapons | improvised / the job's tool, wide swings, panicked kicks, knocked down → kick off, grabbed → twist free / an ally; no combos, no two weapons, stops to shoot |
| guns | 1 round per dead, recoil × 0.8 | braced, recoil × 1 | rounds before the last at a dead one fly past its head (write 2–3 per dead), recoil × 1.7 |
| after each blow | — | — | backs off half a step (13 units, 0.4 s) when the next blow is ≥ 0.9 s away, then goes in again |

### Dead per shot and kill spacing by WEAPON (owner 2026-11-09: "weapons help a lot; many guns can put down very large numbers")

`pipeline/h2/combat-tiers.mjs` (read by fight-level.mjs and fight-gen.mjs; gates only, the render never reads it). The shot's tier =
the strongest weapon the fighter holds or fires in it; two gun kills in a row use the gun's spacing, a kill by hand keeps the melee
spacing. Max dead = how many the fighter fights in one shot (and the script's limit per fight passage); spacing = min s between kills.

| weapon tier | ELITE | SKILLED | ORDINARY |
|---|---|---|---|
| bare — empty hands, improvised things (chair, extinguisher, tray, mic stand, laptop) | 12 · 0.45 s | 7 · 0.7 s | 4 · 1.2 s |
| melee — a real hand weapon (knife, axe, crowbar / bars, bat, hammer, baton, machete, sword, spear; a gun's butt) | 16 · 0.45 s | 10 · 0.7 s | 6 · 1.2 s |
| pistol — pistol, revolver; bow, crossbow | 20 · 0.4 s | 12 · 0.6 s | 8 · 1.0 s |
| long gun — carbine, rifle, marksman, shotgun, SMG | 30 · 0.3 s | 20 · 0.45 s | 12 · 0.8 s |
| heavy — mounted / vehicle MG (`hmg`, coax), LMG | no limit · 0.15 s | no limit · 0.2 s | 40 · 0.3 s |

**SPECIAL** (H2-SP01 only, `combat.level: "SPECIAL (beyond ELITE)"` → `SPECIAL`, the machine hero): bare 20 · 0.3 s, melee (the
`laser_blade`) 40 · 0.22 s, pistol 30 · 0.3 s, long gun 45 · 0.22 s, heavy no limit · 0.12 s; engine tempo `fierce`, 1 kill in 16 set up,
recoil × 0.6, the whole ELITE kit. The script's caps (≈ 200 dead per `[FIGHT]` to Day 30, ≈ 150 after) spread over several shots; the
blade takes two or three to a stroke (write the strike's `cleave: ["<key>", …]` — fights-combat.md "Cleave", engine pass C; fight-gen
beat `cleave`), and every long fight shows the 90-second overheat → 15 s cool beat.

Guns still need ammo in the story (a reload, the last round, a dry click) and ORDINARY still stops to shoot, misses before the
killing round and is never surrounded. A crowd `kill` wave (the mass kill set piece) is not counted by any gate.

## What the engine does (nothing to write)

1. `applyLevels` (before the finishers): each leveled fighter's strikes / combos written `tempo: "fierce"` or with no tempo take the
   level's tempo (`firm` / `rough` written by hand work at any motion; `cinematic` stays). A slower wind-up never starts inside the
   fighter's last blow (capped to the room since its hit-stop).
2. Finishers (`fight-variety.md` §4) at the level's rate. ORDINARY: half the set-ups are a **miss** (`_miss`): the same set-up blow
   (front kick / shove / knee, or the long weapon's jab) eased back so its end stops ≥ 9 units short of the body — or swung at the
   air when the dead one is still coming (a miss may meet a charging one) — no hit, no hit-stop, the body pitched forward 0.5 s
   (lean 15). Then the kill. A set-up with a long weapon now carries `tool` (its reach) so reach-check measures its end.
3. ORDINARY heavy / kill blows carry the body on (lean 8 for 0.38 s after the hit-stop) and the half step back follows every blow
   with room (motion 8 does it one blow in three).
4. Guns: an ORDINARY shooter's rounds before the LAST round at the same dead one are re-aimed 16–28 units beside and 10–24 above
   its head (`o._missAt` lists them; reach-check skips them) — the last round drops it. One-hand guns (`turn: false`) kick by the
   level too (`kick` 14 × recoil).

## fight-gen

Reads the level (cast / arc by the shot's day / stage.combat / the fight file's `"level"`). Marks set-ups 1 in 8 / 3 / 2 (bringing
that dead one in 0.64 s early); an ORDINARY `shot` / `fire` beat at a dead one gets a missed round 0.3 s before it (+ its SFX).
Warns: no level at motion 10; `hands: "twin" | "knife_pistol"` below ELITE; more dead than the level takes; kills closer than its
spacing; ORDINARY attacked from both sides on open floor; ORDINARY `shot_back` / `brace`. Plan ORDINARY fights at ≥ 1.2 s per kill
(a choke queue: 1.4–1.5 s), SKILLED ≥ 1.0 s in a choke (a set-up needs the dead one in place 0.64 s early).

## The gates (every fight part, with fight-tempo / fight-variety / reach-check)

- `node pipeline/h2/fight-level.mjs <ep dir> [--part N | --file …]` — COUNT (dead per shot, by level × weapon), FAST (kill spacing, by weapon), KIT (two weapons
  or a combo below ELITE; ORDINARY firing on the move), SURROUND (ORDINARY attacked from both sides within 1.5 s). Clean = only the
  summary line.
- `fight-tempo.mjs` reads the level: GAP allows + 0.2 s (SKILLED) / + 0.6 s (ORDINARY) — the engine fills those gaps with set-ups and
  back-offs —, STALL counts 4 blows on one dead one at ORDINARY (3 otherwise).
- **LATE skips passers-by (E041 gate pass, 2026-12-02)**: LATE ("the dead close in but the hero only fights in the next shot") reads
  each dead one's whole walk (its `go` steps in order from its start x): it counts only when the walk ENDS nearer the hero than it
  started (by > 20 px) and on the side it came from (or within 80 px of him). A dead that walks PAST him (its path crosses his spot and
  goes on > 80 px) or comes and goes away again is a passer-by, not engaging.
- **Cleave (H2-SP01 pass C)**: a strike's `cleave` = ONE stroke. fight-level counts every dead one it passes for COUNT, and its kills
  are one blow for FAST (the spacing runs from the stroke to the next blow). fight-tempo finishes each cleave victim at T + i × 0.05
  (no live threat after the stroke). fight-variety counts the stroke as one blow; each victim's fall counts in FALLS (the engine gives
  them different falls). reach-check measures each victim at its own contact with the whole blade (fist → tip) against the neck / head.
- **Armed drones (H2-SP01 pass C)**: a `drone` whose `target` / `targets` names the hero is hostile fire for fight-tempo's SITDUCK
  (he moves, takes cover or is hit on purpose and reacts).

## Demo and measures

`episodes/H2-E029_assassin_zombie/h2/_demo/levels_ep/` — the same doorway with a pry bar at ELITE (8 kills / 7 s, 1 set-up), SKILLED
(6 kills, 2 set-ups), ORDINARY (4 kills, 2 set-ups); `lv_ord_long` / `lv_ord_long2` (12 s, axe / baton: 2 misses + 3 glances in 7
kills); guns `lv_gun_elite` (5 rounds, 5 kills) / `lv_gun_ordinary` (6 rounds, 3 kills). Strips in `h2/fights/`, the misses in
`h2/preview/lvmiss/`. reach-check: 32 / 32 blows land; fight-tempo clean. Motion 10 forced on E018 / E026 / E028 / E029: 0 errors,
0 NaN — those fights were planned at ELITE spacing, so at ORDINARY fight-level flags them FAST / COUNT (as it should).

## Known limits

- A miss / set-up needs room: kills closer than 0.72 s get none (the level's spacing gives it). A dead one leaping, down, getting up,
  on another floor or riding gets none.
- The level does not change a written blow's kind (a hand-written `combo` at ORDINARY stays a combo: fight-level flags it).
- SKILLED guns do not miss; ORDINARY melee misses are body-blow shapes (kick / shove / knee / the weapon's jab), not the kill blow.
- Never change an episode's motion after a render (patches would mismatch); motion 10 only for new casts.
