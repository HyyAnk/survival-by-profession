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
| 1 | `brace` — the one ready stance while waiting for a charge, bare and armed | step `brace`, `alert`, `guard` | 2,740 | **have** (`brace`, `brace_low`; the weapon stances `melee_ready` / `blade_ready` / `knife_ready` ride on top as the upper layer) |
| 2 | `shove` — both palms, a step in | `shove`, `palm_strike` | 288 + 44 | **have** |
| 3 | `kick_front` / `kick_push` — hand-keyed for the rig, chamber + strike | `front_kick`, `push_kick`, `side_kick` | 278 + 170 + 49 | **have** (`kick_front`, `kick_push`; no side kick) |
| 4 | `knee_clinch`, `elbow` — close in | `knee_strike`, `elbow_strike` | 47 + 26 | **have** (`knee_clinch` — both hands on the head, `elbow`, + `kick_side`, a push blow) |
| 5 | `punch_jab`, `punch_cross`, `punch_hook` — hand-keyed, for chains | `jab`, `cross`, `hook`, `uppercut` | low (bare hands never kill the dead) | **have** (`punch_jab`, `punch_cross`, `punch_hook`, `punch_uppercut` — hand-keyed, chain jab -> cross -> hook -> uppercut) |
| 6 | bar / bat family: `bat_overhead`, `bat_side`, `bat_down` (floor) + `bat_backhand`, `bat_thrust`, `bat_low` (knees) | `bar_chop`, `bar_swing`, `bar_backhand`, `bar_jab` / `bar_thrust`, `bar_low`, `bar_ground_chop`, `bat_*` | 55 + 75 + 35 + 103 + … | **have** 6 of 6 |
| 7 | blade family (machete / sword): `blade_cut_side`, `blade_cut_down`, `blade_thrust`, `blade_floor` | `sword_cut_side`, `sword_cut_down`, `sword_thrust` | 127 + 35 + … | **have** (`blade_cut_side`, `blade_cut_down`, `blade_thrust`, `blade_floor`, stance `blade_ready`) |
| 8 | knife family: `knife_thrust`, `knife_icepick` (reverse grip, down), `knife_slash`, `knife_up` (under the chin), `knife_floor` | `blade_thrust`, `blade_icepick`, `blade_slash`, `blade_up`, `blade_ground` | medium | **have** (`knife_thrust`, `knife_icepick`, `knife_slash`, `knife_up`, `knife_floor`, stance `knife_ready`) |
| 9 | weapon methods: `fend` (shove off with the weapon, no kill), `pin` (to a wall) | steps `fend`, `pin` | 86 + 110 | **have** (`fend`: stagger + `knockBack`; `pin` -> `pin_hold` with the dead in `z_pinned`; both `auto: false`) |
| 10 | zombie attacks: `z_lunge_bite`, `z_grapple` + `z_claw_high`, `z_claw_swipe`, `z_lunge_low`, `z_pounce_floor` (onto one who is down), `z_grab_back` (from behind), `z_ankle_grab` (from the floor) | `lunge`, `grapple`, `grip`, `snap`, motion-57 `z_*`, `z_grab_back`, `z_prone_reach` | 1,372 + 480 + 646 + 915 | **have** 8 of 8 (+ the `bite` layer; `z_ankle_grab` is timed by the stage — no contact kind yet) |
| 11 | falls of the dead, one per kind of blow: back, crumple + `z_dead_fold`, `z_dead_spin`, `z_dead_knees`, `z_dead_fwd`, `z_dead_thrown`; `z_wall_slump` | down styles `back` 775, `crumple` 550, `spin` 234, `fold` 229, `knees` 216, `fwd` 165, `thrown` 93 | 2,262 | **have** 8 of 8 (+ `z_dead_still`; `z_wall_slump` named only, `fall: "z_wall_slump"`, living twin `wall_slump`) |
| 12 | knockdowns that get up: `z_knockdown_back`, `z_knockoff_crouch` + `z_knockdown_sit` (sat down hard, eyes open), `z_knockdown_side`; get-ups from back / front / side | `hit.getup` 753, `rise` 605, `down: sit` | 1,358 | **have** 2 + 4 get-ups |
| 13 | the living one on the floor: `ground_kick_back` + `ground_guard` (arms up), `ground_push_off`, `ground_roll_away`, `getup_fast` | `supine_guard`, `supine_push` 70, `lie_back_kick`, `tuck_roll` | ~150 | **have** (`ground_kick_back`, `ground_guard`, `ground_push_off`, `ground_roll_away`, `getup_kneel`, `getup_fast`) |
| 14 | hit recoils as short clips (on top of the procedural hit): `hit_gut`, `hit_head`, `stagger_back` | `hit_gut`, `hit_head`, `stagger`, `jolt` | ~135 | **have** (`hit_gut`, `hit_head`, `hit_stagger` — picked by zone x strength on a living stagger, skipped while it holds something) |
| 15 | zombie at a barrier: `z_bang` (pounding a door), `z_strain` (pressing a fence), `z_reach_through` | `z_bang` 705 + 225, `z_strain` 123, `press` | 1,053 | **have** (`z_bang`, `z_strain`, `z_reach_through`: loops with `barrier: { z, y }` — where the barrier face stands) |
| 16 | zombie on a body: `z_crouch_over` (tearing at it), `z_on_top` | `z_crouch_over` | 473 | **have** (`z_crouch_over` + a `bite` on one that is down; `z_on_top` + a `look` and holds — the bite's hip shift pulls it off) |
| 17 | zombie low: `z_crawl`, `z_floor_claw`, `z_drag_self` | `z_crawl*`, `z_floor_claw` | medium | **have** (`z_crawl`, `z_prone_reach`, `z_floor_claw`, `z_drag_self`, `z_ankle_grab`; `z_roll_prone` / `_turn` from the back onto the front) |

## Wave 2 — firearms (H3 has the pistol and the long gun in the hands; the handling is thin)

| # | Move | H2 names | H2 uses | Status |
|---|---|---|---|---|
| 18 | long gun stances: ready, low ready, aim + `longgun_aim_kneel`, `longgun_aim_down` / `_up` (the aim layer covers the angle), `longgun_patrol` | `aim` 1,203, `low_ready` 491, `ready` 379, `aim_kneel` 262, `aim_down` 125 | 2,460 | **have** (2026-12-10, `clips/firearms.js` / `human.js` `LG_AIM`, stage `_h3_wave2_guns`): `longgun_aim_kneel`, `longgun_patrol`, `longgun_aim_down` / `_up`; cheek weld on every long-gun aim (stand, kneel, down, up, pump, walking aims, `cover_pop`): chest leans forward over the gun, the aim's look tips / cants the head onto the stock (`WELD_HEAD`, runtime weld in `WEAPONS.longgun.weld`), stock 0.2–1 cm off the head and never in it, eye 5–8 cm off the sight line (head centre 20–25 cm over the bore — the rig has no neck joint) |
| 19 | `shotgun_pump`, `reload` (standing / kneeling), `dry_fire` (the empty click) | `pump` 247, `reload`, `dry_fire` 75 | ~400 | **have** (2026-12-10): `shotgun_pump` (fore-end slides 12 cm), `reload` + `reload_shells` standing and kneeling (own kneeling work pose, muzzle clear of the knee, mag seats within 1 cm; props `mag` / `shell` in hand), `dry_fire` (click, mag tap, port check), `pistol_reload`, `pistol_dry_fire` (grip tap) |
| 20 | pistol: draw, aim, low + `pistol_aim2` (two hands), `pistol_point_blank`, `holster` | `pistol_aim` 219, `pistol_low` 122 | ~400 | **have** (2026-12-10): `pistol_aim2`, `pistol_point_blank`, `holster` + `pistol_redraw` (the support arm of the draw comes from `pistol_draw`) |
| 21 | fire on the move: walk + aim (upper layer over a gait — the core does this already), backing off while firing, strafe | `aim_move`, `back: true` | medium | **have** (2026-12-10, `clips/firefight.js`, stage `_h3_wave2_move`): `aimGait` set (`aim_walk`, `strafe_l/_r/_fl/_fr/_bl/_br`, `back_step`; a gait segment with `face` + `to`); aim windows within 0.6 s chain (`chainAim`: the gun swings target to target), the gun is kept in support-hand reach, the support hand rides 30 % of the recoil; 0 pops, arms ≤ 18°/frame, aim held to the end of every walk |
| 22 | long gun as a club: `butt_strike`, `gun_club_down`, `muzzle_shove` | `butt_*`, `gun_club*` | low | **have** (2026-12-10, hand-keyed): `butt_strike` (butt ≈ 1 m out at head height), `muzzle_shove` (≈ 80 cm with a step), `gun_club_ready` + `gun_club_down` (wind-up keeps the receiver ≥ 3.5 cm off the head), picked by `move: "auto"` through family `longgun` (REACH 1.1). Reloads work the charging handle with the elbow out to the side (≤ 22°/frame). A stage must place `gun_club_ready` after a blow window (inside one it is dropped) |
| 23 | cover: run / roll to cover, pop up and fire, flinch under fire | motion 34 gunmen | low | **have** (2026-12-10): `run_to_cover` → `cover_arrive` → `cover_crouch`, `cover_pop` (shoulders 1.10 m behind a 1.13 m crate: only head, shoulder tops and gun clear it), `roll_to_cover` (1.9 s sideways log roll, every joint ≤ 25°/frame, barrel ≥ 3 cm off the head, gun off the floor), `flinch_fire` (additive) + `flinch_jolt` per round. Open: the gun 3–4 cm into the right thigh in `cover_crouch` (−4 cm in the flinch), up to 9.7 cm into the torso while lying in the roll |

## Wave 3 — everyday acting (most of the screen time of any episode — H2's top ten are all here)

| # | Move | H2 names | H2 uses | Status |
|---|---|---|---|---|
| 24 | standing variants: `stand_relaxed`, `hands_on_hips`, `arms_crossed`, `wait_shift` | `stand` 7,893 | 7,893 | **have** (all 4) |
| 25 | low work: `crouch`, `kneel`, `kneel_tend`, `pick_floor`, `reach_forward`, `reach_up` | 1,473 + 765 + 1,387 | ~3,900 | **have** (all 6 + `kneel_help_mocap`, `pickup_mocap`) |
| 26 | sitting / lying: `sit_chair`, `sit_floor`, `sit_slump`, `lie_back`, `lie_side`, with sit-down / stand-up transitions | 854 + 1,302 + 935 | ~3,300 | **have** (all 5 + chair / floor down and up; prefab `chair`) |
| 27 | gestures (upper-body layers): `point`, `beckon`, `wave`, `nod`, `shake_head`, `hand_to_ear`, `look_far`, `hold_phone`, talk gestures | `point` 1,033 | ~1,500 | **have** (`point`, `beckon`, `wave`, `nod`, `shake_head`, `hand_to_ear`, `look_far`, `hold_phone`, `phone_to_ear`, `talk`) |
| 28 | fear: `cower`, `hands_up`, `hands_to_face`, `hug_knees` | | medium | **have** (2026-12-10, `clips/acting2.js`: `cower`, `hands_up`, `hands_to_face`, `hug_knees` + mocap `scared_mocap`, `duck_mocap`, `startle_back`) |
| 29 | tired / hurt (owner rule: varied): `hands_on_knees`, `lean_wall` -> `slide_wall` -> `sit_wall`, `clutch_arm` / `_side`, breath layer light / hard / spent | motion 23 set | medium | **have** (`hands_on_knees`, `lean_wall` -> `slide_wall` -> `sit_wall`, `clutch_arm` / `clutch_side` layers over any gait, additive `breath_light` / `_hard` / `_spent`) |
| 30 | doors and things: open / shut a door, push, pull, carry a box (load walk), hand over | | high in story shots | **have** (`door_push`, `door_pull`, `door_shut` -> `door_hold` on `hinged_door`, `push_heavy`, `pull_heavy`, `pick_box` / `carry_box` / `carry_stand` / `put_box` + prefab `prop_box`, `hand_over` / `take_from`) — open: a hand-held box prop and yawed door frames in the director |

## Wave 4 — two bodies (the reach / hold / strut layer of the core carries these; they need their clips)

| # | Move | H2 names | H2 uses | Status |
|---|---|---|---|---|
| 31 | `support_walk` pair | `support`, `limp_supported` | 38 + 25 | **have** (gait + holds) |
| 32 | lifts and carries: fireman, cradle, on the back; set down | `lift` 191 | 191 | **have** (2026-12-10, `clips/twobody.js`, `engine/motion-carry.js`, stage `_h3_wave4_pairs`): `fireman_lift` / `fireman_set_down` + rider `carried_lift` / `carried_set_down` (wrists held, pulled over the shoulder, `motion.ride` faded in ≤ 0.3 s, `rot` cancels the carrier's lean), cradle, piggyback (thighs round the hips, hands under the knees) |
| 33 | drags: by the collar, by the ankles | `drag` 47, `collar_drag` | ~60 | **have** (2026-12-10, `clips/twobody.js`, `engine/motion-carry.js`, stage `_h3_wave4_pairs`): collar drag two-hand / one-hand (head 15 cm below the hands, free hand on the thigh), ankle drag (arms trail on the floor, released along it) |
| 34 | `help_up`, `embrace`, `tend` (kneeling over a wounded one) | | ~40 | **have** (2026-12-10, `clips/twobody.js`, `engine/motion-carry.js`, stage `_h3_wave4_pairs`): `help_up` (hands meet, helper steps 0.43 m back), `embrace` (hands beside the spine), `tend` |
| 35 | two carry one thing: stretcher, crate, beam | `pair_carry` 102, `stretcher45` 58 | 160 | **have** (2026-12-10, `clips/twobody.js`, `engine/motion-carry.js`, stage `_h3_wave4_pairs`): stretcher (patient in `lie_stretcher` on the canvas), crate, beam; props via `scene.pairProps`, drawn by the director (`createPairProps` in `engine/props-pair.js`); crate palms on the side faces ≤ 10 mm through squat, lift, carry and set, heads ≥ 26 mm apart |
| 36 | throw over a rail, slam into a wall (the one bare-hand kill) | `throw_over`, `slam` | low | **have** (2026-12-10, `clips/twobody.js`, `engine/motion-carry.js`, stage `_h3_wave4_pairs`): throw over a rail (grabbed mid-charge, hoisted by the belt, released into the rail fall), wall slam (claws on the collar, forearm press); the dead one only claws (`z_held_struggle`) |

## Wave 5 — getting around

Jump + land, vault a low thing, climb a ladder / a fence, stairs up and down, crawl (hands and knees, belly), balance on an
edge, swim / wade. H2: `jump` 156, `climb*`, `crawl`, `z_stair` 34. Status: **have** (2026-12-10, `clips/moving.js` + `engine/motion-terrain.js`): `jump_across`, `jump_up`, `jump_down`, `land`, `vault`, `ladder_on` / `climb_ladder` / `ladder_off`, `climb_fence`, `stairs_up` / `stairs_down` (feet on the treads), `crawl_hands_knees`, `crawl_belly`, `balance_walk`, `wade`, `swim`. The fence let-go no longer flips the arm (the reach elbow plane is carried forward, `armHint` in motion-track.js; let-go fade 0.28 s; shoulders ≤ 32°/frame). A stairs stop plans its last step onto idle's stance at any stop distance (`motion-terrain.js` `planStop`; any gait with `settle: true`). Open: a water prefab, stairs / ladder prefabs, a mirrored vault; Stage `_h3_wave5_moving`: 0 pops.

## What the SYSTEM must do (not clips) — taken from H2's combat rules, `docs/fight-rules.md`

| H2 mechanism | H3 state |
|---|---|
| One line per blow; the engine builds wind-up -> swing -> follow-through -> recover | **have**: contact `attack` (clip timed onto the hit, step into range, blow lands, reaction chosen) |
| Head blow kills, body blow only knocks down (`hit.getup`) | **have** as the default of `attack` (`result`) |
| Reach: the striking point lands on the target; attacker and target on one ground line | **have** (`range` per clip, `to: { actor, gap }`, weapon `tip`, an automatic run-up when the target is too far; a warning when a blow cannot reach) |
| `pose: "auto"`: pick the blow whose striking height fits the target | **have**: `move: "auto"` (family of the attacker's weapon, level floor / low / mid / high from where the target point is) |
| `VARIANTS`: never the same blow twice, a blow that flows on from the last (forehand -> backhand) | **have** (`blow` kind per clip; the fall of a kill follows the kind of blow and never repeats the fall before it) |
| `combo`: chained hits, no recover between them | **have** (a second `attack` may start before the first one's recover — the bat scene) |
| Hit-stop (2 / 3 / 5 frames), tempo `fierce` | **have** (2026-12-10): `engine/hitstop.js` — on by default for every melee `attack` (`hitStop: 0` / `motion.hitStop: false` / `scene.hitStop: false` = off); a per-actor clock remap, the scene does not stretch (the freeze eats the follow-through and the start of the reaction); `tempo` fierce / firm / rough warps wind-up / follow-through, chain `dt` 0.45 / 0.55 / 0.65 |
| Set-up blow 0.32–0.5 s before one kill in four | by hand (the bat scene does it) |
| Combat level x weapon tier (who may do what, how fast, how many dead per shot) | **have** (2026-12-10): `engine/combat-levels.js` (the H2 table); cast / scene `combat: { level, main_weapon, gun, tempo }` -> default tempo, blow pool, kill spacing of `t: "meet"` kills; gate COUNT / FAST in `fight-check.mjs`. Not yet: ORDINARY's back-off and MISS set-ups, set-up share per level, hit-stop on shots |
| Gates: IDLE > 0.4 s under threat, blow spacing 0.45–0.65 s, FLIP, SKATE, OVERLAP, reach | `motion-check.mjs` measures overlap, reach gap, foot slide, pops; `node pipeline/h3/fight-check.mjs <ep>` gives advice (never blocks) IDLE / WAIT, SPACING, REPEAT, COUNT, FAST and prints every blow's hit-stop and wind-up |
| Zombies never use martial moves (`ZOMBIE_MARTIAL`) | **have** (2026-12-10): the compile refuses a non-zombie attack by a zombie; `fight-check.mjs` BLOCKS (exit 1) on any martial / weapon / gun clip in a zombie's segs / upper / layers / add, decided by clip metadata |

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
  Still open: a fall through glass / a roof, vehicles that turn (`z_floor_claw`, `z_ankle_grab`, `z_wall_slump` came with wave 1b).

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

- 2026-12-09, wave 1 finished (owner: "làm nốt đợt 1"): rows 1, 4, 5, 9, 13–17 + `z_wall_slump`. The living in
  `clips/combat2.js` (21 clips, stage `episodes/_h3_wave1b_living/`, `node pipeline/h3/motion-wave1b-living.mjs`), the dead in
  `clips/zombie-wave1b.js` (11 clips, stage `episodes/_h3_wave1b_dead/`, `node pipeline/h3/motion-wave1b-dead.mjs`); notes in
  `docs/h3-architecture.md` "Wave 1b". Still open from wave 1: engine wiring that would make these one line each — a contact
  kind `ankle_grab`, the wall slump picked by a wall behind, the roll-over before the crawl, `bite` option `hips: false`, a strut
  that pushes along the arm; a fall's `then` cannot hold a later attack.

## Proposed order

1. **Wave 1 rows 3, 6–8, 10–12** first (kicks, the rest of the bat family, blade + knife families, the zombie attack family,
   the falls by kind of blow) — together with the `auto` picker and the no-repeat rule, this is a full fight.
2. Rows 9, 13–17 (fend / pin, the floor fight, barriers, crawling dead) — the set pieces around a fight.
3. Wave 3 rows 24–27 (stand, low work, sit / lie, gestures): the bulk of non-fight screen time.
4. Wave 2 (firearm handling), then waves 4 and 5 as episodes ask for them.
