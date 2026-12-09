# H3 move list — what the 3-D engine needs, judged against what H2 really uses (2026-12-09)

Source: the H2 vocabulary (`pipeline/h2/ENGINE_INDEX.md`: 1,147 poses, 118 cycles, 34 down styles; tables `POSE` / `CYCLE` /
`BLOWS` / `VARIANTS` in `channel/h2/src/rig/`) and how often each name appears in the 152 part files of 15 built episodes and the
90 fight files. H2 poses are single key poses blended by the engine; H3 moves are clips (hand-keyed or motion capture) on the
motion core — so one H3 clip often covers several H2 poses, and the count below is far smaller than 1,147.

**Rule learned the hard way (the bat scene):** a blow with a weapon is NOT taken from motion capture on this rig. The head is
45 cm across on a short body; a swing that is right on a human skeleton drags the hands through the head and twists the spine.
Weapon blows, shoves, grapples and zombie attacks are written by hand for the rig (`clips/combat.js`) and checked with
`node pipeline/h3/motion-strip.mjs`. Motion capture stays for gaits, falls, get-ups and loose acting, where it works.

Status: **have** = in the clip library and measured · **part** = something stands in for it · **—** = missing.
"H2 uses" = occurrences in the built episodes (what the stories actually need — the reason for the order).

## Wave 1 — the fight core (a zombie episode cannot be built without these)

| # | Move (H3 name proposed) | H2 names it replaces | H2 uses | Status |
|---|---|---|---|---|
| 1 | `brace` — the one ready stance while waiting for a charge, bare and armed | step `brace`, `alert`, `guard` | 2,740 | part (`idle_alert`, `hold_off`, `melee_ready`) |
| 2 | `shove` — both palms, a step in | `shove`, `palm_strike` | 288 + 44 | **have** |
| 3 | `kick_front` / `kick_push` — hand-keyed for the rig, chamber + strike | `front_kick`, `push_kick`, `side_kick` | 278 + 170 + 49 | **have** (`kick_front`, `kick_push`; no side kick) |
| 4 | `knee_clinch`, `elbow` — close in | `knee_strike`, `elbow_strike` | 47 + 26 | — |
| 5 | `punch_jab`, `punch_cross`, `punch_hook` — hand-keyed, for chains | `jab`, `cross`, `hook`, `uppercut` | low (bare hands never kill the dead) | part (mocap punch / combo / boxing) |
| 6 | bar / bat family: `bat_overhead`, `bat_side`, `bat_down` (floor) + `bat_backhand`, `bat_thrust`, `bat_low` (knees) | `bar_chop`, `bar_swing`, `bar_backhand`, `bar_jab` / `bar_thrust`, `bar_low`, `bar_ground_chop`, `bat_*` | 55 + 75 + 35 + 103 + … | **have** 6 of 6 |
| 7 | blade family (machete / sword): `blade_cut_side`, `blade_cut_down`, `blade_thrust`, `blade_floor` | `sword_cut_side`, `sword_cut_down`, `sword_thrust` | 127 + 35 + … | **have** (`blade_cut_side`, `blade_cut_down`, `blade_thrust`, `blade_floor`, stance `blade_ready`) |
| 8 | knife family: `knife_thrust`, `knife_icepick` (reverse grip, down), `knife_slash`, `knife_up` (under the chin), `knife_floor` | `blade_thrust`, `blade_icepick`, `blade_slash`, `blade_up`, `blade_ground` | medium | **have** (`knife_thrust`, `knife_icepick`, `knife_slash`, `knife_up`, `knife_floor`, stance `knife_ready`) |
| 9 | weapon methods: `fend` (shove off with the weapon, no kill), `pin` (to a wall) | steps `fend`, `pin` | 86 + 110 | — |
| 10 | zombie attacks: `z_lunge_bite`, `z_grapple` + `z_claw_high`, `z_claw_swipe`, `z_lunge_low`, `z_pounce_floor` (onto one who is down), `z_grab_back` (from behind), `z_ankle_grab` (from the floor) | `lunge`, `grapple`, `grip`, `snap`, motion-57 `z_*`, `z_grab_back`, `z_prone_reach` | 1,372 + 480 + 646 + 915 | **have** 7 of 8 (+ the `bite` layer) — `z_ankle_grab` waits for the crawling dead (row 17) |
| 11 | falls of the dead, one per kind of blow: back, crumple + `z_dead_fold`, `z_dead_spin`, `z_dead_knees`, `z_dead_fwd`, `z_dead_thrown`; `z_wall_slump` | down styles `back` 775, `crumple` 550, `spin` 234, `fold` 229, `knees` 216, `fwd` 165, `thrown` 93 | 2,262 | **have** 7 of 8 (+ `z_dead_still` for one killed where it lies) — no `z_wall_slump` |
| 12 | knockdowns that get up: `z_knockdown_back`, `z_knockoff_crouch` + `z_knockdown_sit` (sat down hard, eyes open), `z_knockdown_side`; get-ups from back / front / side | `hit.getup` 753, `rise` 605, `down: sit` | 1,358 | **have** 2 + 4 get-ups |
| 13 | the living one on the floor: `ground_kick_back` + `ground_guard` (arms up), `ground_push_off`, `ground_roll_away`, `getup_fast` | `supine_guard`, `supine_push` 70, `lie_back_kick`, `tuck_roll` | ~150 | **have** 1 + get-ups |
| 14 | hit recoils as short clips (on top of the procedural hit): `hit_gut`, `hit_head`, `stagger_back` | `hit_gut`, `hit_head`, `stagger`, `jolt` | ~135 | part (procedural hit) |
| 15 | zombie at a barrier: `z_bang` (pounding a door), `z_strain` (pressing a fence), `z_reach_through` | `z_bang` 705 + 225, `z_strain` 123, `press` | 1,053 | — |
| 16 | zombie on a body: `z_crouch_over` (tearing at it), `z_on_top` | `z_crouch_over` | 473 | part (`bite` on a prey that is down) |
| 17 | zombie low: `z_crawl`, `z_floor_claw`, `z_drag_self` | `z_crawl*`, `z_floor_claw` | medium | part (`z_crawl` after a leg hit, `z_prone_reach`; no `z_floor_claw` / `z_drag_self`) |

## Wave 2 — firearms (H3 has the pistol and the long gun in the hands; the handling is thin)

| # | Move | H2 names | H2 uses | Status |
|---|---|---|---|---|
| 18 | long gun stances: ready, low ready, aim + `longgun_aim_kneel`, `longgun_aim_down` / `_up` (the aim layer covers the angle), `longgun_patrol` | `aim` 1,203, `low_ready` 491, `ready` 379, `aim_kneel` 262, `aim_down` 125 | 2,460 | **have** 3 of 6 |
| 19 | `shotgun_pump`, `reload` (standing / kneeling), `dry_fire` (the empty click) | `pump` 247, `reload`, `dry_fire` 75 | ~400 | — |
| 20 | pistol: draw, aim, low + `pistol_aim2` (two hands), `pistol_point_blank`, `holster` | `pistol_aim` 219, `pistol_low` 122 | ~400 | **have** 3 of 6 |
| 21 | fire on the move: walk + aim (upper layer over a gait — the core does this already), backing off while firing, strafe | `aim_move`, `back: true` | medium | part (layers exist, no stage proof) |
| 22 | long gun as a club: `butt_strike`, `gun_club_down`, `muzzle_shove` | `butt_*`, `gun_club*` | low | — |
| 23 | cover: run / roll to cover, pop up and fire, flinch under fire | motion 34 gunmen | low | — |

## Wave 3 — everyday acting (most of the screen time of any episode — H2's top ten are all here)

| # | Move | H2 names | H2 uses | Status |
|---|---|---|---|---|
| 24 | standing variants: `stand_relaxed`, `hands_on_hips`, `arms_crossed`, `wait_shift` | `stand` 7,893 | 7,893 | **have** (all 4) |
| 25 | low work: `crouch`, `kneel`, `kneel_tend`, `pick_floor`, `reach_forward`, `reach_up` | 1,473 + 765 + 1,387 | ~3,900 | **have** (all 6 + `kneel_help_mocap`, `pickup_mocap`) |
| 26 | sitting / lying: `sit_chair`, `sit_floor`, `sit_slump`, `lie_back`, `lie_side`, with sit-down / stand-up transitions | 854 + 1,302 + 935 | ~3,300 | **have** (all 5 + chair / floor down and up; prefab `chair`) |
| 27 | gestures (upper-body layers): `point`, `beckon`, `wave`, `nod`, `shake_head`, `hand_to_ear`, `look_far`, `hold_phone`, talk gestures | `point` 1,033 | ~1,500 | **have** (`point`, `beckon`, `wave`, `nod`, `shake_head`, `hand_to_ear`, `look_far`, `hold_phone`, `phone_to_ear`, `talk`) |
| 28 | fear: `cower`, `hands_up`, `hands_to_face`, `hug_knees` | | medium | part (`scared_mocap`, `duck_mocap`, `startle_back`) |
| 29 | tired / hurt (owner rule: varied): `hands_on_knees`, `lean_wall` -> `slide_wall` -> `sit_wall`, `clutch_arm` / `_side`, breath layer light / hard / spent | motion 23 set | medium | part (wounded gaits) |
| 30 | doors and things: open / shut a door, push, pull, carry a box (load walk), hand over | | high in story shots | — |

## Wave 4 — two bodies (the reach / hold / strut layer of the core carries these; they need their clips)

| # | Move | H2 names | H2 uses | Status |
|---|---|---|---|---|
| 31 | `support_walk` pair | `support`, `limp_supported` | 38 + 25 | **have** (gait + holds) |
| 32 | lifts and carries: fireman, cradle, on the back; set down | `lift` 191 | 191 | — |
| 33 | drags: by the collar, by the ankles | `drag` 47, `collar_drag` | ~60 | — |
| 34 | `help_up`, `embrace`, `tend` (kneeling over a wounded one) | | ~40 | part (`kneel_help_mocap`) |
| 35 | two carry one thing: stretcher, crate, beam | `pair_carry` 102, `stretcher45` 58 | 160 | — |
| 36 | throw over a rail, slam into a wall (the one bare-hand kill) | `throw_over`, `slam` | low | — |

## Wave 5 — getting around

Jump + land, vault a low thing, climb a ladder / a fence, stairs up and down, crawl (hands and knees, belly), balance on an
edge, swim / wade. H2: `jump` 156, `climb*`, `crawl`, `z_stair` 34. Status: — (all).

## What the SYSTEM must do (not clips) — taken from H2's combat rules, `docs/fight-rules.md`

| H2 mechanism | H3 state |
|---|---|
| One line per blow; the engine builds wind-up -> swing -> follow-through -> recover | **have**: contact `attack` (clip timed onto the hit, step into range, blow lands, reaction chosen) |
| Head blow kills, body blow only knocks down (`hit.getup`) | **have** as the default of `attack` (`result`) |
| Reach: the striking point lands on the target; attacker and target on one ground line | **have** (`range` per clip, `to: { actor, gap }`, weapon `tip`, an automatic run-up when the target is too far; a warning when a blow cannot reach) |
| `pose: "auto"`: pick the blow whose striking height fits the target | **have**: `move: "auto"` (family of the attacker's weapon, level floor / low / mid / high from where the target point is) |
| `VARIANTS`: never the same blow twice, a blow that flows on from the last (forehand -> backhand) | **have** (`blow` kind per clip; the fall of a kill follows the kind of blow and never repeats the fall before it) |
| `combo`: chained hits, no recover between them | **have** (a second `attack` may start before the first one's recover — the bat scene) |
| Hit-stop (2 / 3 / 5 frames), tempo `fierce` | — (clip `rate` exists; no hit-stop) |
| Set-up blow 0.32–0.5 s before one kill in four | by hand (the bat scene does it) |
| Combat level x weapon tier (who may do what, how fast, how many dead per shot) | — |
| Gates: IDLE > 0.4 s under threat, blow spacing 0.45–0.65 s, FLIP, SKATE, OVERLAP, reach | part: `motion-check.mjs` measures overlap, reach gap, foot slide, pops — no idle / spacing / variety gate yet |
| Zombies never use martial moves (`ZOMBIE_MARTIAL`) | by convention (`z_*` clips only) |

## Done so far

- 2026-12-09, wave 1 core (owner's go-ahead): rows 3, 6, 7, 8, 10, 11 + the blow picker and the no-repeat rule. Test stage
  `episodes/_h3_combat_test/` (`node pipeline/h3/motion-combat.mjs`).

- 2026-12-09, the fall system (owner: "is the fall system complete? shot / melee / vehicle / height, left / right / front / back"):
  rows 11–12 and 14 reworked into cause x zone x direction — 21 falls of the dead (back / front / left / right, dead or only
  down), each with a twin for the living, 2 get-ups, drops from a height (`clips/falls.js`, stage `episodes/_h3_fall_test/`).
- 2026-12-09, hazards (owner: "a simple vehicle so the hit is real, the dead crawl on after a leg hit, stairs / over a rail"):
  `scene.vehicles` (car / van / pickup on a path, the hit timed by the bumper, thrown by speed, side hits), row 17 `z_crawl` +
  `z_prone_reach` (default after a leg hit that does not kill), `z_stairs_tumble`, `z_over_rail_back` / `_fwd` + landings, all
  with living twins. Stage `episodes/_h3_hazard_test/` (`node pipeline/h3/motion-hazards.mjs`).
  Still open: `z_floor_claw` at a foot / `z_ankle_grab`, `z_wall_slump`, a fall through glass / a roof, vehicles that turn.

- 2026-12-09, wave 3 rows 24–27 (owner: "làm 4 nhóm đầu tiên trước"): 29 clips in `clips/acting.js`, phone prop, `chair`
  prefab. Test stage `episodes/_h3_acting_test/` (`node pipeline/h3/motion-acting.mjs`); notes in `docs/h3-architecture.md`
  "Everyday acting".

- 2026-12-09, rounds that land (owner: "pistol / long gun / heavy gun x head / body / leg"): `engine/ballistics.js` (the
  table), clips `z_head_sit_back / _l / _r / _front` (+ living twins), `engine/sever.js` (a limb comes off like a doll's).
  Stage `episodes/_h3_shot_test/` (`node pipeline/h3/motion-shots.mjs`); notes in `docs/h3-architecture.md` "Rounds that land".
  Still open: a limp / a broken stride after a jolt, roll over and crawl after a leg hit that ends supine, a heavy-gun prop.

- 2026-12-09, paces (owner: "100 % = a person's walk; jog 200, loaded 140, zombie wander 20, chase 160, crawl 60 / 40"):
  `engine/pace.js` (the scale + multipliers, segment `pace` / `mods`), gaits `jog`, `z_wander`, `z_chase`, `z_crawl_active`;
  a leg shot = never up again, crawls by the arms. Stage `episodes/_h3_pace_test/` (`node pipeline/h3/motion-pace.mjs`).

## Proposed order

1. **Wave 1 rows 3, 6–8, 10–12** first (kicks, the rest of the bat family, blade + knife families, the zombie attack family,
   the falls by kind of blow) — together with the `auto` picker and the no-repeat rule, this is a full fight.
2. Rows 9, 13–17 (fend / pin, the floor fight, barriers, crawling dead) — the set pieces around a fight.
3. Wave 3 rows 24–27 (stand, low work, sit / lie, gestures): the bulk of non-fight screen time.
4. Wave 2 (firearm handling), then waves 4 and 5 as episodes ask for them.
