# Riot kit + splitting axe (motion 40)

Owner 2026-11-23: "Bổ sung engine dùi cui, khiên chống bạo động và rìu bổ củi". First user H2-E039 (arms dealer, prison): the armoury's
riot batons + shields for the whole group Day 1-30 ("two hands, the head, back to the wall"), a farmhouse splitting axe Day 35-60.
Engine: `channel/h2/src/rig/99_riot_axe40.js` + `channel/h2/src/stage/99k_riot_axe40.js` (+ one line in `40d_combat_pistol_turn_e033_2f.js`:
the step-in reads a strike's `_sh40`). Regress set `m40_check` (demo `episodes/H2-E018_teacher_zombie/h2/_demo/riot40_demo.json`, made by
`riot40_gen.mjs`); fight-matrix rows `riot_baton`, `riot_shield`, `split_axe` (30 / 30 ✓ at motion 40).

Everything NEW (props, options, poses, steps, objects) works at any level. Only the automatic parts (the shield guard, the shield bash,
over-the-rim blows) need motion 40 — h2/cast.json `motion: 40` (h2-init writes it) or a shot's `stage.motion: 40`.

## Props

| prop | look | fight matrix |
|---|---|---|
| `riot_baton { color?, lying? }` | black straight baton: ribbed rubber grip at the fist, lanyard knob behind, black shaft, round tip 24 past the fist | bar family, len 24 (the short-tool rules: no low sweep) |
| `riot_shield { rim: "#1c1d20", lying? }` | the clear shield with a black edge band (E039's armoury shields). Older options stay: `color` (opaque, e.g. the black SWAT shield) + `window` | — (hand 0) |
| `splitting_axe { color? (#b9874e), head? (#4d545a), lying? }` | long hickory haft with a swelled knob, heavy wedge head, the edge LEADS (blade-first like the motion-10 fire axe) | sledge family, len 44: two-hand heavy blows (sledge_chop / high / mid / smash, floor sledge_ground_smash), never a thrust |

`lying: true` = flat on the floor: as a free object (`{ type: "prop", prop: "riot_shield", rim: "#1c1d20", lying: true, x, y, scale }` —
"the shield and baton stay on the armoury floor") or the motion-21 `drop` of the baton.

The riot pair: **shield in hand 0 (`prop2`), baton in hand 1 (`prop`)**:
```json
{ "who": "you", "prop": { "type": "riot_baton" }, "prop2": { "type": "riot_shield", "rim": "#1c1d20" }, "pose": "shield_guard" }
```
A shotgun slung for later = the motion-21 `loadout` (`back` slot) as usual; `swap` / `drop` the baton and the shotgun comes up one-handed over
the shield (`shield_aim` keeps the gun on its top edge).

## Motion 40: what the engine does by itself

- **Shield guard** — while hand 0 holds a riot shield, the shield stays UP in front (its window at the eyes, its foot at the knee) whatever
  hand 1 does: every blow, walk, aim, floor blow. Poses named `shield_*` own arm 0 (bash, aim, cover …); a planner's `arm0` layer wins;
  `prop2: { "type": "riot_shield", "guard": false }` = the old drawing (the arm follows the pose).
- **Shield bash** — a written `shove` by a shielded fighter IS the shield punched out (`shield_bash`), and every body blow of his reaches to
  the shield's FACE (≈ 12 past the fist): the engine's step-in stops there — the dead never end up inside the shield.
- **Behind the shield** — a dead one standing on his line within the shield's reach draws BEHIND the shield (its reaching arms hidden),
  whoever planned it there.
- **Over the rim** — a shielded fighter's `pose: "auto"` kills at a standing head with a bar-family weapon alternate `shield_rim` (the baton
  chopped down over the shield's top edge) with the matrix's own pick (first one over the rim). Heads low / on the floor keep the matrix blow.

## Steps (any level)

- **`{ t, shield_take: { target?, push? (12), slide? (5), close?: true, guard?: true } }`** — a charge taken on the shield: braced, the
  shield punched into it at t (a light body blow: thud + hit-stop, no fall), it reels back `push` units, he gives `slide` units, then back to
  `shield_guard`. A target further off than the shield's face comes in AT A RUN to it (`close: false` = where you planned it); it is put a
  hair up the screen (−3 px) so it draws BEHIND the shield. "Two come round the ovens; you take them on the shield and strike twice" =
  `shield_take` d1 → auto kill d1 → `shield_take` d2 → auto kill d2.
- **`{ t, shield_pin: { target, into?: x | to?: [x, y], hold? (0.7), kill?: true | "<ally key>" | false, close?: true } }`** — "your shield
  slams it into the frame": the shield drives it back to the wall / door frame (`into` = the frame's x; default 34 units back), it
  struggles there (`z_pin_wall`), he leans in (`shield_brace`); after `hold` the kill over the rim (`shield_rim` with a bar-family weapon,
  else `auto`) — or an ally's head blow (`kill: "vance"`), or nothing (`kill: false`: write your own).
- **`{ t, split_wood: { block?: "<chop_block id>", n? (1), gap? (1.6), place?: true, after? } }`** — the splitting axe up overhead
  (`axe_split_wind`), down through the log at t (`axe_split` → `axe_split_low`, the head bitten into the stump), then `axe_rest` (or
  `after`). n logs, one every `gap` s. `place` walks him to where the axe head meets the log (≈ 75 units from the block) 1.25 s before.

## Objects (any level)

- **`chop_block { id?, x, y (floor), s?, log?: false, splits?: [t], chips?: false, bark? }`** — a chopping stump (24 units) with a log
  standing on it (top 41 up = the `axe_split` contact). At each split (the `split_wood` times, or your own `splits`) the log falls in two
  halves to either side (they lie there), chips fly; a fresh log stands ≈ 0.9 s later until the last split.
- **`woodpile { x, y, s?, w? (64 units), rows? (4) }`** — split logs stacked ends-out on two bearers (the farmhouse woodpile).

## Poses (any level)

Facing right, hand 0 = shield, hand 1 = baton: `shield_guard` (baton cocked high behind) · `shield_brace` (shoulder in, legs driven:
holding a door, taking a charge) · `shield_take` (the shield punched into a body — a `body` blow) · `shield_rim_wind` → `shield_rim` (over
the top edge, tip into the face ≈ [55, −84]) · `shield_poke` (the baton's end driven level over the rim ≈ [58, −86]).
Baton without a shield: `baton_2h_wind` → `baton_2h` (two hands on the grip, overhead, down onto the head — the Day-1 lesson for Doc and
Tully) · `baton_poke_wind` → `baton_poke` (one-hand straight jab: "you drive the baton's end through the gap" of a barred gate).
Splitting axe: `axe_split_wind` → `axe_split` → `axe_split_low`, `axe_rest` (head on the block, leaning on the knob). Its fight blows come
from the sledge family (`pose: "auto"`), `sledge_ready` as the guard.
Kinds for the variety / falls (blowKind): shield_rim, baton_2h, axe_split = down; baton_poke, shield_poke, shield_take = thrust.

## Planning notes (E039)

- An ORDINARY ally with a baton: write the two-hand blow by name the first time (`pose: "baton_2h", wind: "baton_2h_wind", vary: false`),
  then `auto` — the level's misses / back-offs still apply. Allies with shields hold a line by standing side by side in `shield_guard`
  (a shield wall is just placement: same y ± 6 px, 40-50 units apart).
- Through the bars of a chained gate: the dead on the far side, `baton_poke` / auto blows from this side; the bars are the plate (or a
  `fence` / occluder) — the poke reaches 24 + its arm.
- Doc's "stout stick" cut at the woodpile = a `split_wood` with n 1 at the block, then `prop: "walking_stick"` handed over (`give`).
- "Splitting axe on your back" (Day 57): BODY item **`axe_back { tool?: "splitting_axe" | "fire_axe" }`** — slung across the back on a
  strap, the head up behind the shoulder; hidden while that tool is in a hand. One shot: actor `body_add: [{ "type": "axe_back" }]`; for good:
  the cast variant's `body`.
