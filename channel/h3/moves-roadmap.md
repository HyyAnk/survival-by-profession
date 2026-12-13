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
| 15 | zombie at a barrier: `z_bang` (pounding a door), `z_strain` (pressing a fence), `z_reach_through` + door/gap/hole set (`z_reach_door_slit`, `z_reach_under_door`, `z_reach_under_grab`, `z_reach_wall_hole`, `z_reach_low_hole`, `z_reach_boards`, `z_reach_over_top`, `z_reach_recoil`, `z_reach_recoil_low`) | `z_bang` 705 + 225, `z_strain` 123, `press`, H2 `gap_arms` (`slit`/`under`/`bars`/`boards`/`hole`/`over`) | 1,053 | **have** (`clips/zombie-wave1b.js` + `clips/zombie-barriers.js`, stage `_h3_barriers_test`: loops + grab/recoil oneshots with `barrier: { z, y, kind }`) |
| 16 | zombie on a body: `z_crouch_over` (tearing at it), `z_on_top` | `z_crouch_over` | 473 | **have** (`z_crouch_over` + a `bite` on one that is down; `z_on_top` + a `look` and holds — the bite's hip shift pulls it off) |
| 16b | bites on the LIVING + turning on screen: the dead grab one standing from the front (`z_grab_front` -> `z_clinch_bite`), from behind (`z_grab_back` -> `z_back_bite`), bite a raised arm (`z_arm_bite`), drag one down and pin him (`z_drag_down` -> `z_pin_bite`); the living bar the throat (`forearm_bar`), struggle (`held_struggle`), break free (`break_free`: a push that staggers it), are pulled down (`pulled_down` -> `pinned_bar`), guard with an arm (`arm_guard_bitten`), are held from behind (`back_grabbed`), bitten (`bitten_recoil_arm` / `_neck`, `bitten_lurch_neck`, `bitten_hold_arm` / `_neck`, layer `clutch_neck`); `turn_slow` / `turn_fast` / `turn_wake` | `bite`, `grapple`, `turn: slow / fast / wake` | (in row 10's count) + `turn` | **have** (2026-12-10, `clips/bite.js`, `clips/turn.js`, look `engine/turn.js`, stage `_h3_bite_living`) |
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

Jump + land, vault (right & mirrored `vault_left`), climb a ladder (up & down) / a fence / a wall (`mantle`, `wall_climb`) / a rope (`rope_on`, `climb_rope`, `climb_rope_down`, `rope_off`, `rope_down_off`), stairs up and down (`stairs_up`, `stairs_down`, plus zombie `z_stairs_up`, `z_stairs_down`), crawl (hands and knees, belly), balance on an edge, swim / wade, sloped ramps (`ramp` / `slope` prefabs & `city.surfaceAt` foot pitch). H2: `jump` 156, `climb*`, `crawl`, `z_stair` 34. Status: **have** (2026-12-10, `clips/moving.js` + `engine/motion-terrain.js` + `prefabs.js` `stairs`/`ladder`/`rope`/`ramp`/`water`): `jump_across`, `jump_up`, `jump_down`, `land`, `vault`, `vault_left`, `mantle`, `wall_climb`, `ladder_on` / `climb_ladder` / `ladder_off`, `ladder_down_on` / `climb_ladder_down` / `ladder_down_off`, `rope_on` / `climb_rope` / `climb_rope_down` / `rope_off` / `rope_down_off`, `climb_fence`, `stairs_up` / `stairs_down`, `z_stairs_up` / `z_stairs_down`, `crawl_hands_knees`, `crawl_belly`, `balance_walk`, `wade`, `swim`. **Zombie rule (owner 2026-12-10)**: zombies can walk stairs (`z_stairs_up` / `z_stairs_down` / `stairs_*`) and never climb ladders (`ZOMBIE_LADDER`) or ropes/walls/fences/vaults (`ZOMBIE_CLIMB`), enforced by `compileTrackCore`, `fight-check.mjs`, and `validate.mjs`. Stages: `_h3_wave5_moving` (0 pops), `_h3_wave5b_climb` + `--probe`.

## Wave 6 — vehicles (owner OK 2026-12-10; 6a built the same day, 6b car doors + high seats the same day, 6c two wheels the same day, 6c-2 stunts + crash the same day)

H2 builds vehicles fully (`pipeline/h2/guide/vehicles.md` motion 24 3-D vehicles + motion 27 two-wheelers, `guide/boarding.md`,
`guide/car-interior.md`, `guide/saddle-combat.md` motion 52, `guide/cars.md`). H3 today: `scene.vehicles` (`engine/motion-vehicle.js`)
— a car / van / pickup box on straight runs, heading snapped per run, nobody inside; it can only hit the dead (`z_vehicle_back` /
`_front` …). Counts below from the same 152 part files: 2,055 vehicle objects (1,533 parked, 326 on a `path`, 187 of them curved),
2,198 actors riding a seat. Boats, horses, aircraft and trains are not in this wave.

| # | Move (H3 name proposed) | H2 names it replaces | H2 uses | Status |
|---|---|---|---|---|
| 37 | car door in / out: `car_get_in` / `car_get_out` (walk to `enter_*`, hand on the handle, door joint opens, duck, leg in, sit, door shut; out = the reverse, foot out first), any door (driver / passenger / rear) + `car_dive_in` (head first under threat, door slams) and `car_slide_out` | `board` / `alight` (car, pickup, van cab, humvee), `get_in` / `get_out`, `how: walk / dive / slide`, vehicle `door` / `doors` | 62 + 21 + 6 + 7 = 96 (+ `door` 90, `doors` 69 on vehicles) | **have** (6b, 2026-12-10: `motion.board` / `motion.alight` through any side door of a parked vehicle, mirrored for the other side; `car_get_in` / `car_get_out` / `car_dive_in`; the slide-out = `alight how: "quick"`, door left open; the door keyed by the engine) |
| 38 | climb up into a high seat: `cab_climb_in` / `_out` (truck / bus step, hand on the grab), `bed_climb` (over a pickup side / tailgate), `hatch_in` (drop into a roof hatch, head and shoulders out), `roof_climb` | `board how: climb / step / hop`, `climb_cab`, seats `bed`, `roof`, `hatch`, `gunner` | rider-shots: bed 136 · roof 132 · gunner 104 · hatch 93 (+ climb steps 10) | **have** (6b-2: `cab_climb_in`/`_out`, `bed_climb`/`_out`; 6f, 2026-12-11: `cab_open_in`/`_out` doorless cabs, `truck_climb`/`_out`, `hatch_in`/`_out` & `hatch_drop_in`/`_climb_out`, `roof_climb`/`_out` + `roof_stand`/`roof_crouch`) |
| 39 | `sit_drive` — the driver: seated in the seat anchor, hands on the wheel rim (both; one off to point / shout / shoot), feet on the pedals, the wheel turns with the path's turn rate and the hands go round with it, head looks into the turn, lurch on a brake / a hit, bounce on bumps | seat `driver` (3-D cars, vans, pickups, trucks), `car_cabin` `steer` / `brake` / `bumps` / `crash`, the E027 `dashboard` | 391 rider-shots at a wheel (212 of them moving) + vehicle `steer` 524 | **have** (6a, 2026-12-10: `sit_drive` + hands on `wheel_l` / `wheel_r` turning with the wheel, sway / lurch; car only — the pickup / van models have no steering-wheel joint) |
| 40 | passengers: `sit_ride` (front / back seat: hands on the lap / the dash / the grab handle, lean out of turns, brace on a brake, look out of the window), `stand_ride` (pickup bed / truck back / bus aisle: a hand on the rail, sways with the vehicle) | seats `passenger`, `back*`, `bed`, `roof`, bus / truck benches, `aisle*` | ≈ 1,500 rider-shots off the driver's seat (all vehicles; passenger 56, back 99) | **have** (6a: `sit_ride`; 6b-2: `stand_ride` in a pickup bed; 6e: `stand_ride_pole` in a bus aisle; 6f, 2026-12-11: `stand_ride` on large `truck` cargo beds/flatbeds/box/army + moving bed jumps & roof decks) |
| 41 | motorbike / bicycle riding: `bike_ride` (seat, hands on `grip_bar_l/r`, feet on `foot_l/r`, the rider leans WITH the machine, a foot goes down at a stop), `bike_tuck` (flat out), `bike_look_back`; bicycle: feet on the turning cranks | two-wheeler riders (`cruiser`, `dirt_bike`, `scooter`, `bicycle`), `rpose` `tw_tuck` / `tw_look_back`, `footDown` | 384 rider-shots (275 at the bars, 187 moving); `tw_tuck` 109, `tw_look_back` 26 | **part** (6c, 2026-12-10: `bike_ride` / `bike_tuck` / `bike_look_back`, lean into turns, feet on pegs / turning pedals, a foot down at a stop) |
| 42 | `bike_mount` / `bike_dismount` — from the near side, leg swings over, kick-stand up / down | `mount` / `dismount` | 42 + 46 = 88 | **have** (6c: `bike_mount` / `bike_dismount` from the left, the stand folds / goes down; 6c-2: from the right `side: "right"`, the leg kicked up behind and over) |
| 43 | `pillion` — behind the rider, hands round the waist (or one free to shoot) | seat `pillion`, `tw_pillion_aim` | 101 + 4 | **part** (6c: `pillion_ride`, hands round the rider's waist; the cruiser only, no pegs on the models; one hand free to shoot: 6d) |
| 44 | bike stunts + crash: `skid_stop` (rear swings out), `wheelie`, `stoppie`, jump landing; `bike_crash` = the machine goes down and slides, the rider is thrown (fall cause `vehicle`, a rider twin of the thrown falls) | `skid`, `wheelie`, `stoppie`, `jump`, `crash: { throw }` | 24 + 4 + 4 + 8 = 40 | **have** (6c-2, 2026-12-10: vehicle `stunts` skid / wheelie / stoppie / jump (+ `ramp`) / crash, motion-bike.js; riders thrown by `bike_thrown`, then get up or lie; tyre / scrape marks, dust, sparks: bike-decor.js) |
| 45 | blows from the seat: `ride_strike` over / under / back / thrust / lance (one hand while driving, the wave-1 weapon families as an upper layer over the seated legs) + `ride_kick` at one beside the machine, `ride_punch` | `ride_strike`, `ride_kick`, a `strike` / `combo` written on a rider | 36 + 5 (51 two-wheeler rider-shots carry a blow or a shot) | **have** (6d, 2026-12-10: `clips/vehicle-combat.js` `ride_strike_over`/`_under`/`_back`/`_thrust`, `ride_lance`, `ride_punch`, `ride_kick` + `_l` left mirrors; off-hand keeps wheel/bar grip, `t: "meet"` scans vehicle path, zero hit-stop at speed) |
| 46 | shots from the seat / window / bed / hatch: pistol one-handed from the bars, long gun from the pillion (driver ducks), out of a car window, over the cab from the bed, the hatch gunner; a crossbow span in the saddle | `ride_shoot`, `gunfire` by a rider, seats `gunner` / `hatch`, `span` | gunner 104 + hatch 93 seats, 13 four-wheel rider-shots with a shot step, `span` 11 | **have** (6d, 2026-12-10: `bike_pistol_aim`, `pillion_longgun_aim` with auto `bike_duck`, `car_window_aim_l`/`_r`, `bed_shoot_aim`, `hatch_gunner`/`_aim`, `xbow_aim_seat` + `xbow_span_seat` + `crossbow` prop) |
| 47 | run-down, extended: the hit through a TURN (bumper at the real heading), a crowd run-down (a truck goes over them — the body bump lifts a wheel; a bike flings them aside, never flat), a car shoving a stalled car (`plow_shove`), a plough through a crowd | `crush`, `plow_shove`, `plow_crowd`, `plow_crush`, `pour_off` | 136 + 140 + 31 + 11 + 29 = 347 | **have** (6d, 2026-12-10: bumper hit along curved heading, wheel bumps `addVehicleBumps`, two-wheelers always fling aside / never crush flat, `crowd-sim.js` + `crowd.js` vehicle crush/throw + LOD0/LOD1 flatten, `attachVehicleShoves` `plow_shove` kinematics) |
| 48 | the dead at the car: `z_glass_slap`, `z_reach_in_window` (arms through the window at the driver), a dead one on the bonnet / climbing on, hauled out of the seat by the collar (wave-4 drag from a seat) | `glass_slap`, `climbers`, `bonnet`, `board how: dive` + `arms`, `alight how: dragged` | 6 + 12 + 30 + 2 = 50 | **done** (2026-12-10: `z_glass_slap`, `z_reach_in_window` in `clips/zombie-barriers.js` for a stand-alone window; wave 6e at a real car: `z_car_glass_slap` / `z_car_reach_in` at the measured window, `z_bonnet_climb` + `z_bonnet_claw` thrown off on the brake / swerve, `z_drag_out` + `car_dragged_out` — `board how: slap / reach_in / bonnet / drag_out`, `alight how: dragged`) |
| 49 | onto a moving vehicle: run alongside + jump on, `haul_in` (the rider leans out and pulls him in), jump off + roll | `board how: moving / jump / pulled`, `haul` | 17 + 6 = 23 | **done** (2026-12-10 wave 6e, the pickup bed: `bed_jump_on`, `bed_hauled_in` + `haul_in`, `bed_jump_off` + `land_roll` — `board onto: "bed", how: jump / pulled / haul`, `alight how: jump`; other vehicles' running boards / roofs not yet) |

## Wave 7 — survival life kit (2026-12-11)

**Looting and inventory extension (2026-12-13)** — [authoring and verification](../../docs/h3-looting.md).
59 additional clips cover furniture, pickup, pack handling, six pocket locations and reactions.
Run `node pipeline/h3/loot-demo.mjs` to generate the eight-shot supply room review stage.

| # | Move | Scope | Clips / Kit | Status |
|---|---|---|---|---|
| 50 | search furniture | drawers (low/mid/high), shut / hip-shut, rummage, cabinet, fridge, locker, shelf scan, check under bed/desk | `open_drawer_low`, `open_drawer_mid`, `open_drawer_high`, `shut_drawer`, `shut_drawer_hip`, `rummage_drawer`, `open_cabinet`, `open_fridge`, `open_locker`, `search_shelf`, `check_under` (`clips/survival-search.js`) | **have** (2026-12-11, Wave 7; real model handle heights + `itemKeys.by` drawer/door sync; `check_under` / `search_body` verified) |
| 51 | search things | rummage floor bag, stuff open bag, backpack on/off, turn can label, pat down corpse, count items on table | `rummage_bag`, `stuff_bag`, `bag_on`, `bag_off`, `read_label`, `search_body`, `count_supplies` (`clips/survival-search.js`) | **have** (2026-12-11, Wave 7; tied into `motion-handoff.js` bag `fill` + `h3-stance-carry.md` mounts) |
| 52 | fortify | hold board, hammer nail / high, wedge chair under handle, tip furniture, stack lift, test barricade, peek gap | `hold_board`, `hammer_nail`, `hammer_nail_high`, `wedge_chair`, `tip_furniture`, `stack_lift`, `test_barricade`, `peek_gap` (`clips/survival-fortify.js` + `board-up.js`) | **have** (2026-12-11, Wave 7; hand-keyed hammer blows <= 2 cm of nail point + `hammer_nail` foley + `board_up` prefab + moving colliders) |
| 53 | chains & ties | wrap chain round two handles + padlock, waist-height rope knot, duct tape wrap | `chain_handles`, `tie_rope`, `tape_wrap` (`clips/survival-fortify.js`) | **have** (2026-12-11, Wave 7) |
| 54 | food & fire | eat from can / hands, drink bottle + share, stir camp stove, strike match / lighter / lantern | `eat_can`, `eat_hands`, `drink_bottle`, `drink_share`, `cook_stir`, `light_match`, `light_lighter`, `light_lantern` (`clips/survival-camp.js`) | **have** (2026-12-11, Wave 7; mouth clearance verified on Rig D, flame events drive `fx` fire/glow) |
| 55 | rest & watch | lay bedroll, sleep side/back, wake fast/slow, seated watch, window peek, despair head-in-hands, chalk wall tally | `bedroll_lay`, `sleep_side`, `sleep_back`, `wake_start`, `wake_slow`, `keep_watch_sit`, `look_out_window`, `rest_head_hands`, `tally_wall` (`clips/survival-camp.js`) | **have** (2026-12-11, Wave 7; `tally` wall decal) |
| 56 | care & tools | bandage self / partner, wash face, sharpen blade, clean gun on lap, write notebook, trace map on table | `bandage_self`, `bandage_other`, `wash_face`, `sharpen_blade`, `clean_gun`, `write_notebook`, `read_map_table` (`clips/survival-camp.js`) | **have** (2026-12-11, Wave 7; hand-keyed `sharpen_blade`, Rig D head/mouth clearance verified) |
| 57 | fine hands | type at PC, click mouse, scroll phone, radio PTT at mouth, load magazine, additive hand tremble, count rounds | `type_keyboard`, `mouse_click`, `scroll_phone`, `radio_talk`, `load_magazine`, `hand_tremble` (`kind: "additive"`), `count_rounds` (`clips/survival-hands.js`) | **have** (2026-12-11, Wave 7; `desktop_pc` keyboard height + `radio` walkie mouth clearance) |
| 58 | restraint + get-ups | zip-tie pair, bound stand/sit/walk, cuff to rail, untie, plus `hug_knees_up` and `sit_wall_up` | `zip_tie_wrists`, `zip_tied`, `bound_stand`, `bound_sit`, `bound_walk`, `cuff_to_rail`, `untie`, `hug_knees_up`, `sit_wall_up` (`clips/survival-pair.js`) | **have** (2026-12-11, Wave 7) |
| 58a | restraint variations | cuff and release pairs, hands behind, kneel, lie, chair, post, escort, struggle and escape | 19 clips in `clips/captive.js` and `clips/restraint-actions.js`. See [staging and attachment sites](../../docs/h3-restraints.md) | **have** (2026-12-13, P1) |
| 58b | restrained zombies | shamble, sway, struggle, bite attempts, paired-wrist swipe and rail reactions | 11 clips in `clips/zombie-bound.js` and 21 [shared performances](../../docs/h3-restraints.md#p15-zombie-reactions) | **have** (2026-12-13, P1.5) |

**What the ENGINE needs for wave 6 (not clips):**

| Need | State today |
|---|---|
| **Vehicles from the City Kit, placed in the scene.** — **have** (6a) `scene.vehicles[].model: { id, variant }` → `makeItem` (LOD by distance, toon look), joints keyed on the timeline: `door_*` / `side_door` (slide) / `back_*` / `tailgate` / `hood` / `trunk`, `steering_wheel`, `steer_fl/fr` (motorbike `steer` = fork + front wheel), `wheel_*` spun by distance, `stand`; lamps through `itemLight` (`light_head_*`, `light_tail_*` = brake lights when it slows). The hit geometry (bumper line, width) from the variant's `size`, replacing the `SIZES` boxes. | `engine/items.js` (W7) loads the kit but only puts an item IN A HAND (cast `items` → `holdItem`); nothing places an item in the world or keys its joints over time. All seven models (`car`, `van`, `pickup`, `truck`, `bus`, `emergency`, `motorbike` incl. variants cruiser / dirt / street / scooter / bicycle) are built and owner-approved (Kho 3D, 2026-12-09). `docs/item-models.md` line 12 still says the loader is "not done" — true for vehicles only. |
| **Anchors the clips need, missing on the models**: steering-wheel grips (`grip_wheel_l/r`, riding the `steering_wheel` joint), pedals (`pedal_l/r`), door handles (`handle_fl` …), the window sill line (an arm out / a shot out), `seat_pillion` + pillion pegs on every bike variant (today only `cruiser` has `seat_pillion`), the handlebar grips on the `steer` joint. | 6a derives the wheel grips from the `steering_wheel` joint's own mesh (`wheel_l` / `wheel_r` / `wheel@deg`); pedals, handles, sills and pillion pegs are still to add to the models (the item brief, `pipeline/atlas/ITEM_BRIEF.md`) and re-approve in Kho 3D. |
| **Turning paths** in `motion-vehicle.js` — **have** (6a; two-wheeler lean, `skid`, `crash` still to come): a smooth curve through the points (arc-length, `speed` + `ramp` or keyed times), heading = the smoothed tangent, `reverse` windows, front wheels steer by wheelbase × yaw rate / speed, body roll out of a turn and pitch on brake / accel, a two-wheeler's lean (speed × turn rate, ±42°), `skid` / `crash` — still a pure function of t (seek-safe, like everything in the core). The hit test follows the curve. | straight runs, yaw snapped per run, no steering / roll / lean. |
| **Riders parented to the vehicle** — **have** (6a; the hand-off ground ↔ seat through a car door: 6b, a ride `path` + `lead`): actor `ride: { vehicle, seat, from, to }` — the root follows the seat anchor's world matrix every frame (the wave-4 `motion.ride` that the fireman carry uses), hands / feet pinned by IK to the wheel / bar / pedals / pegs, an inertia layer (sway out of turns, lurch on a brake / crash, bounce on bumps), the ground ↔ seat hand-off inside `car_get_in` / `bike_mount` without a pop, the rider inside a cabin seen through the kit's glass. | the ride hook exists for one body on another (wave 4); nothing rides a vehicle. |
| **Fights from a vehicle** — **have** (6d, 2026-12-10): `attack` on a riding attacker scans along the vehicle path (`riderAt`), picks `ride_*` blows (+ auto `_l` mirror), keeps off-hand grip (`releaseBoardLimbs`), skips hit-stop at speed, auto-ducks bike driver under forward pillion fire, and throws bodies along travel; `crowd-sim.js` + `crowd.js` vehicle crowd crush (truck wheels crush flat + bump, bike/plow fling aside); `plow_shove` vehicle displacement. | `attack` assumes a standing attacker who steps into range. |
| **Gates** — **part** (6a: `motion-wave6-vehicles.mjs --probe` = HEAD_ROOF / HAND_OFF / KNEE_RIM; 6b: `motion-wave6b-board.mjs --probe` = HAND_OFF / THROUGH_DOOR / HEAD_ROOF; motion-check reads model vehicles) — (`motion-check.mjs` / a new `vehicle-check`): rider root on the seat (≤ 2 cm), hands on the grips (≤ 3 cm), feet on pegs / pedals, no pop at the seat hand-off, the door open while a body passes it (H2 NODOOR), no limb through the car body, no wheel off the ground except a planned jump / wheelie. | — |
| **In-vehicle & tracking camera** (`engine/vehicle-cam.js`, 2026-12-10) — **have**: interior cabin rigs (`backseat` over-the-shoulder, `windscreen`, `dash`, `driver_pov`, `passenger`, `cockpit`, `cabin`, `helm`, `aisle`) + vehicle-relative tracking (`chase`, `hood`, `side`, `fender`, `wheel`, `quarter`, `orbit`, `overhead`) with `horizon` leveling, `glass_clear` `noInk` Sobel pass-through, unified `createVehicleLights`, and vehicle door/engine foley events. Stage `_h3_vehicle_cam_test` (`motion-vehicle-cam.mjs --probe`). | — |

**Proposed order:**
1. **6a — the base**: City Kit vehicles placed + joints on the timeline, turning paths, riders parented to a seat, `sit_drive` with the
   wheel steering (car first). Test: a car on an S-curve with a driver steering and a passenger leaning.
2. **6b — in and out**: `car_get_in` / `_out` (driver / passenger / rear door, dive in, door slam), `sit_ride` / `stand_ride`, then the
   high seats (`cab_climb_in`, `bed_climb`, `hatch_in`).
3. **6c — two wheels**: `bike_mount` / `_dismount`, `bike_ride` (lean, foot down at a stop, tuck, look back), `pillion`, bicycle
   pedalling, `skid_stop` / `bike_crash` with the rider thrown.
4. **6d — fighting from vehicles**: shots from the seat / window / bed / hatch, `ride_strike` / `ride_kick` from the bike, the
   run-down through turns + crowd crush + plough / shove.
5. **6e — as episodes ask**: the dead at the car (row 48), onto a moving vehicle (49), the bus / truck / emergency entries, in-car camera (**done** 2026-12-10).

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
| Combat level x weapon tier (who may do what, how fast, how many dead per shot) | **have** (2026-12-10): `engine/combat-levels.js` (the H2 table); cast / scene `combat: { level, main_weapon, gun, tempo }` -> default tempo, blow pool, kill spacing of `t: "meet"` kills; gate COUNT / FAST in `fight-check.mjs`. Set-ups + MISS + ORDINARY back-off drawn since 2026-12-11 (fight v2a: set-up share `fin`, miss share `miss`, in the attack expansion — docs/h3-architecture.md "Fight v2a"). Not yet: hit-stop on shots |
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
  Still open: none (2026-12-10: `z_limp` / `limp` + broken stride after a jolt, `z_roll_prone` / `_turn` before `z_crawl` on supine leg hits, and `heavyGun` prop in `motion-props.js` built).

- 2026-12-09, paces (owner: "100 % = a person's walk; jog 200, loaded 140, zombie wander 20, chase 160, crawl 60 / 40"):
  `engine/pace.js` (the scale + multipliers, segment `pace` / `mods`), gaits `jog`, `z_wander`, `z_chase`, `z_crawl_active`;
  a leg shot = never up again, crawls by the arms. Stage `episodes/_h3_pace_test/` (`node pipeline/h3/motion-pace.mjs`).

- 2026-12-09, wave 1 finished (owner: "làm nốt đợt 1"): rows 1, 4, 5, 9, 13–17 + `z_wall_slump`. The living in
  `clips/combat2.js` (21 clips, stage `episodes/_h3_wave1b_living/`, `node pipeline/h3/motion-wave1b-living.mjs`), the dead in
  `clips/zombie-wave1b.js` (11 clips, stage `episodes/_h3_wave1b_dead/`, `node pipeline/h3/motion-wave1b-dead.mjs`); notes in
  `docs/h3-architecture.md` "Wave 1b". Still open from wave 1: `bite` option `hips: false`, a strut
  that pushes along the arm; a fall's `then` cannot hold a later attack. (2026-12-10: `{ kind: "ankle_grab" }` contact, `z_wall_slump` auto-pick from walls behind, and roll-over before `z_crawl` wired in `motion-track.js`.)

- 2026-12-10, wave 6a (owner: "Duyệt, làm 6a"): City Kit vehicles in the scene (`engine/vehicle-geo.js`, model drawing +
  joints in `engine/motion-vehicle.js`), turning paths (`curve: true`: rounded corners, monotone speed, cusps, reverse legs,
  steering / roll / pitch), riders on vehicle seats (`motion.ride: [{ vehicle, seat }]`, sway / lurch), hands on the steering
  wheel (reach `{ vehicle, point }`), clips `sit_drive` / `sit_ride` / `sit_drive_back`. Stage `episodes/_h3_wave6_vehicles/`
  (`node pipeline/h3/motion-wave6-vehicles.mjs --probe`): seat gate clean, motion-check 0 pops; hazard / wave 4 / wave 5 /
  combat stages measure identical to before. Notes in `docs/h3-architecture.md` "Wave 6a".
- 2026-12-10, wave 6b part 1, car doors (owner: "Duyệt, merge vào main rồi làm 6b"): `engine/motion-board.js` expands
  `motion.board` / `motion.alight` (any side door, `how: dive` / `quick`) into the clip, a ride with a `path` (seat edge facing
  out -> the seat), the reaches (handle, door edge, inside pull, wheel) and the door's keys; door geometry + door points in
  `vehicle-geo.js` / `motion-vehicle.js`; clips `car_get_in` / `car_get_out` / `car_dive_in` (+ mirrored `_m`). Stage
  `episodes/_h3_wave6b_board/` (`node pipeline/h3/motion-wave6b-board.mjs --probe`): board gate clean, motion-check 0 pops;
  the older stages measure identical. Still in 6b: the high seats (`cab_climb_in`, `bed_climb`, `stand_ride`; the floor ride
  `point: "root"` is in). Notes in `docs/h3-architecture.md` "Wave 6b".
- 2026-12-10, wave 6b part 2, the high places (owner: "Làm 6b-2 ở đây"): a high cab door (sill > 0.6 m) climbs
  (`cab_climb_in` / `_out`: handle, grab points, a foot on the step, the door pulled shut from the doorway, sits); `board onto:
  "bed"` climbs over a pickup's tailgate (`bed_climb` / `_out`, the tailgate keyed by the engine) and rides `stand_ride` with
  the hands on the cab roof; the way out = the clip played backwards (`reverseClip`). Floor rides (soles on the spot, ground
  keys held until the last foot leaves), ride `layer`, tread / tailgate / roof geometry from the model, a wide cab draws its
  door in while sitting, vehicles settle level after stopping. Stage `episodes/_h3_wave6b_climb/` (`node
  pipeline/h3/motion-wave6b-climb.mjs --probe`): climb gate clean, motion-check 0 pops; board gate clean; the older stages
  identical (wave 6a: the same but for the vehicles settling after their stop).

## Proposed order

1. **Wave 1 rows 3, 6–8, 10–12** first (kicks, the rest of the bat family, blade + knife families, the zombie attack family,
   the falls by kind of blow) — together with the `auto` picker and the no-repeat rule, this is a full fight.
2. Rows 9, 13–17 (fend / pin, the floor fight, barriers, crawling dead) — the set pieces around a fight.
3. Wave 3 rows 24–27 (stand, low work, sit / lie, gestures): the bulk of non-fight screen time.
4. Wave 2 (firearm handling), then waves 4 and 5 as episodes ask for them.
- 2026-12-10, wave 6c, two wheels (owner: "Duyệt làm 6c"): the kit's motorbike family leans into turns, onto its kickstand and
  onto the rider's foot at a stop; `bike_mount` / `bike_dismount` from the left (stand up / down), `bike_ride` / `bike_tuck` /
  `bike_look_back`, `pillion_ride` (hands round the rider's waist), feet on the pegs / the turning pedals (a `crank` joint
  added to the bicycle model) / down at a stop (tall seats lean further and slide toward the foot), reach `pole` (elbows out
  on the bars). Stage `_h3_wave6c_bikes`: bike gate clean, motion-check 0 pops; 6a / 6b gates clean, regress identical.
  Still to come (6c-2): `skid_stop`, wheelie / stoppie, jump landing, `bike_crash` with the rider thrown.
- 2026-12-10, wave 6c-2 (owner: "Duyệt làm 6c-2"): `engine/motion-bike.js` — a vehicle's `stunts` (skid with the rear out,
  wheelie, stoppie, jump, crash: down on its side and sliding) laid over its path inside `vehicleAt`; riders of a crashed
  machine are thrown (`bike_thrown`, root path from its speed) and get up or lie; getting on from the right (`side: "right"`);
  the leg swing goes up behind and over (tall seats tip the machine further; `pillion_mount` for the pillion). Stage
  `_h3_wave6c_stunts`: stunt gate clean, motion-check 0 pops; bike / 6b / 6a gates clean, regress identical.
- 2026-12-10, wave 6c-2 pass 2 (owner: "Khắc phục các điểm yếu còn lại"): mounting off the peg (tall seats, the cruiser, the
  pillion: the leg clears the seat / backrest), a plywood kicker ramp for jumps (`ramp`), the rider standing on the pegs in
  the air, tyre / scrape marks + dust + sparks (`engine/bike-decor.js`), thrown riders lie flat. Gates clean, 0 pops.
- 2026-12-10, wave 6d, fighting from vehicles (rows 45–47): `clips/vehicle-combat.js` (`ride_strike_over`/`_under`/`_back`/`_thrust`,
  `ride_lance`, `ride_punch`, `ride_kick` + `_l` mirrors, `bike_pistol_aim`, `bike_duck`, `pillion_longgun_aim`, `car_window_aim_l`/`_r`,
  `bed_shoot_aim`, `hatch_gunner`/`_aim`, `xbow_aim_seat`, `xbow_span_seat`), `crossbow` & `lance` props in `motion-props.js` +
  `director.js`, `releaseBoardLimbs` one-hand rule & board grip release in `motion-board.js`, rider `attack` path scan / auto-duck /
  no-hitstop / bike-never-crushes in `motion-track.js`, `plow_shove` + wheel `bumps` in `motion-vehicle.js`, vehicle-vs-crowd crush &
  throw in `crowd-sim.js` + `crowd.js`, foley hooks in `fx-foley.mjs`. Stage `_h3_wave6d_combat`: probe + validate + fight-check + all
  Wave 6 regression gates clean. Notes in `docs/h3-architecture.md` "Wave 6d".
- 2026-12-10, barrier / gap / hole / window set (rows 15 & 48): `clips/zombie-barriers.js` (`z_reach_door_slit`, `z_reach_under_door`,
  `z_reach_under_grab`, `z_reach_wall_hole`, `z_reach_low_hole`, `z_reach_boards`, `z_reach_over_top`, `z_glass_slap`,
  `z_reach_in_window`, `z_reach_recoil`, `z_reach_recoil_low`), S3 lexicon & compiler keep-place regex (`lexicon.mjs`,
  `compile-scene.mjs`), stage `episodes/_h3_barriers_test/` (`node pipeline/h3/motion-barriers.mjs`): motion-check 0 drift / 0 pops,
  fight-check clean, validate clean.
- 2026-12-10, bites on the living + turning on screen (row 16b): `clips/bite.js` (18 clips: the dead `z_grab_front`, `z_clinch_bite`,
  `z_back_bite`, `z_arm_bite`, `z_drag_down`, `z_pin_bite`; the living `forearm_bar`, `held_struggle`, `break_free`, `pulled_down`,
  `pinned_bar`, `arm_guard_bitten`, `back_grabbed`, `bitten_recoil_arm` / `_neck`, `bitten_lurch_neck`, `bitten_hold_arm` / `_neck`,
  layer `clutch_neck`), `clips/turn.js` (`turn_slow`, `turn_fast`, `turn_wake`: events `turn_pale` / `turn_dead`) and the look
  `engine/turn.js` (skin drains to the dead's grey-green with blotches, dead face, claws, the neck sinks; opt-in by the events;
  hooks: `director.js` create + apply, `rig3.js` exports `richFace`). Stage `_h3_bite_living` (`node pipeline/h3/motion-bite-living.mjs
  --probe`): motion-check 0 pops, fight-check clean, wave 4 / wave 1b checks identical. Notes in `docs/h3-architecture.md` "Bites on the living".
  Still open: a neck bite on one lying on his back lands ~9 cm short (the overlap rule keeps the face off his chest: it reads as the
  collar); two hands that hold each other's arms (A grips B's elbow while B claws A's arm) jitter — hold a body point instead.
- 2026-12-10, wave 6e, the dead at the car + onto / off a moving vehicle (rows 48, 49, 40-bus): `clips/at-vehicle.js`
  (`z_car_glass_slap`, `z_car_reach_in`, `z_glass_in` / `z_window_in`, `z_bonnet_climb`, `z_bonnet_claw`, `z_drag_out`;
  `sit_fend_window`, `car_dragged_out` (+ `_m`), `bed_jump_on`, `bed_hauled_in`, `haul_in`, `bed_jump_off` (+ `_m`), `land_roll`
  (+ `_m`), `stand_ride_pole`), the placing in `engine/motion-board-moving.js` (3 additive hooks in `motion-board.js`), the
  glass / windscreen / bonnet / grab poles measured from the models in `engine/vehicle-glass.js` (`geo.glass`, one line in
  `vehicle-geo.js`). Stage `episodes/_h3_wave6e_dead_car/` (`node pipeline/h3/motion-wave6e.mjs --probe`): gate clean (hands on
  glass / bonnet / bed / rail / pole ≤ 3 cm, the collar and the wrist held, nothing through a pane), motion-check 0 pops; the 6a /
  6b / 6b-2 / 6c probes clean and 7 older stages hash-identical. Notes in `docs/h3-architecture.md` "Wave 6e".
  Still open: the dead kneeling to feed after the drag overlaps the body ~15 cm (z_crouch_over's own reach); the runner's
  belly-first haul is a fast, stiff fly-in; one dead per car side (no crowding at a window).
- 2026-12-10, watercraft engine: `water.js` `SEA_STATES` + `waterWaveAt` + vertex waves, `prefabs.js` `quay`/`pier` + undulating
  toon `water`, `city-ground.js`/`city.js` `quays`/`piers` exposure, `motion-vehicle.js` 4-station buoyancy, planing inward
  vs displacement outward turn heel, `oar_l/r` / `motor` / `radar` automation & `attachWatercraftEnv`, `watercraft-fx.js`
  seekable Kelvin bow V-wake, prop wash, mooring ropes & `fx-scene.js` spray/oar splashes, `clips/watercraft.js` +
  `motion-board-water.js` pier step / 1.8 m quay climb / deck boarding, `cine.js` GTAO `excludeFromAO` guard, plus
  `fx-foley.mjs` & `validate.mjs` support. Stage `episodes/_h3_watercraft_test/` (`node pipeline/h3/motion-watercraft.mjs
  --probe`): probe + motion-check + validate + fx-seek-check (0.000/255) + Wave 6 regression probes all clean. Notes in
  `docs/h3-architecture.md` "Watercraft Engine".
- 2026-12-10, wave 6f, aircraft / helicopter engine: `vehicle-geo.js` `geo.heli` extraction, `motion-vehicle.js` 3D
  flight paths (`monotoneSigned`), accel/cruise pitch-down & flare pitch-up, turn bank roll, ground landing settle,
  integrated `rotor_main`/`rotor_tail` spin + translucent blur discs (`noInk`), `ropeLadderAt` (`deploy` curves + downwash
  sway), `clips/aircraft.js` (`heli_sit_pilot`, `heli_sit_cabin`, `heli_board_skid`/`_alight_skid`, `heli_ladder_in`/`_out`,
  `heli_jump_out`, `heli_winch_hang` + `_m`), `motion-aircraft.js` (`attachAircraftEnv`, multi-actor door interval merging,
  rope ladder UP/DOWN & rooftop `jump` + `land_roll`, `createAircraftDecor`, `aircraftDownwashFx`), `fx-scene.js` radial
  downwash dust + `city-paint.js` / `city.js` / `prefabs.js` (`grass_patch`) downwash grass bend shader, `director.js` +
  `fx-foley.mjs` + `validate.mjs` (`ZOMBIE_CLIMB`). Stages `episodes/_h3_aircraft_test/` (`motion-aircraft.mjs --probe`)
  and `episodes/_h3_heli_test/` (`motion-heli.mjs --probe`) + WebGL snapshots + all Wave 6 regression probes clean. Notes
  in `docs/h3-architecture.md` "Aircraft / Helicopter Engine".
- 2026-12-10, In-Vehicle & Vehicle-Tracking Camera Rig + Transport Engine completion: `engine/vehicle-cam.js` (`windscreen`, `backseat`, `dash`, `driver_pov`, `cockpit`, `cabin`, `helm`, `aisle`, `chase`, `hood`, `side`, `fender`, `wheel`, `quarter`, `orbit`, `overhead` with `horizon` leveling & `damping`), `vehicle-glass.js` upper canopy filter for helicopters, `vehicle-geo.js` bus/boat door matching (`door_front/mid/rear`, `wheelhouse_door`), `motion-vehicle.js` unified `createVehicleLights`/`applyVehicleLights` (`wrecked`/`burnt`/`blackout` cutoff + beacon) + `glass_clear` `noInk` outline pass-through, `camera-kit.js`/`director.js` (`near=0.04`, `up`, `glassOpacity`), `validate.mjs`/`cam-gate.mjs`/`fx-foley.mjs` (vehicle door/engine cues). Stage `episodes/_h3_vehicle_cam_test/` (`motion-vehicle-cam.mjs --probe`): probe + validate (0 warnings) + motion-check (0 pops) + fx-seek-check (0.000/255) + snapshots + all 11 Wave 6/transport regression probes clean. Notes in `docs/transport-vehicles-engine.md` §5.
- 2026-12-11, wave 6f heavy vehicles + roof hatch / roof climb / truck cargo decks (rows 38 & 40 completed): `vehicle-geo.js` adds `geo.hatches` (`hatch`), `geo.roof` (walkable deck + rear step), and `geo.cargo` (unified `pickup` `bed` + large `truck` `cargo` decks: `box`, `flatbed`, `tow`, `army`, `bucket`, `semi`). `motion-vehicle.js` wires `attachVehicleShoves` collision blade/plow dip, `tank_fire`/`apc_fire`/`turret_fire` turret+gun tracking (with smooth rest lead-in), `excavator` 3-joint IK (`slew`+`boom`+`bucket`) & `boom` target tracking, `scroll` tracks (`track_l`/`track_r`), `hatch_*` (`hatch_top`/`hatch_ring` stay on `H.parent`, never flipping with open `hatch` lid), `roof_*`, `cargo_*`, and `cab_*` open-cab points; `motion-track.js` runs `attachVehicleFx` after `attachVehicleShoves`. `clips/vehicles.js`, `motion-board.js`, and `motion-board-moving.js` add `hatch_in`/`_out`, `hatch_drop_in`/`_climb_out`, `roof_climb`/`_out` (`roof_stand`, `roof_crouch`), `truck_climb`/`_out` (`rear_door`/`ramp`/`tarp`), `cab_open_in`/`_out`, and moving truck bed jumps/hauls; `lexicon.mjs`, `compile/vehicles.mjs`, and `fx-foley.mjs` updated. Stage `episodes/_h3_wave6f_heavy/` (`node pipeline/h3/motion-wave6f-heavy.mjs --probe`): all 12 heavy vehicle checks `[OK]`, all 5 actor reach/floor/pop checks clean (`<= 3.5 cm`), `validate.mjs` PASS, `motion-check.mjs` 0.00 mm planted drift, all existing Wave 6/transport regression probes clean. Notes in `docs/h3-architecture.md`.


## Wave 8 — Bơi, lái xe và nhảy dù

| # | Nhóm | Chuyển động | Dùng trong | Trạng thái |
|---|---|---|---|---|
| 59 | Bơi trên mặt nước và lặn | 12 | Wave 8 | **have** `swim_crawl` `swim_back` `swim_breast` `swim_fly` `swim_side` `swim_hurt` `swim_tired` `swim_pack` `swim_tow` `swim_float` `swim_deep` `swim_glide` |
| 60 | Đạp nước và chuyển tư thế | 9 | Wave 8 | **have** `swim_tread` `swim_scan` `swim_panic` `swim_rest` `swim_dive` `swim_surface` `swim_push` `swim_stop` `swim_entry` |
| 61 | Lái ô tô | 15 | Wave 8 | **have** `drive_mirror_l` `drive_mirror_r` `drive_mirror_center` `drive_dials` `drive_blind_l` `drive_blind_r` `drive_shift` `drive_panel` `drive_window` `drive_regrip_l` `drive_regrip_r` `drive_brace` `drive_accel` `drive_swerve_l` `drive_swerve_r` |
| 62 | Hành khách và xe máy | 11 | Wave 8 | **have** `ride_bump` `ride_lurch` `ride_turn_back` `ride_handle` `ride_belt` `ride_dash` `bike_check_l` `bike_check_r` `bike_balance_l` `bike_balance_r` `bike_absorb` |
| 63 | Rơi tự do và nhảy dù | 15 | Wave 8 | **have** `chute_exit` `chute_fall` `chute_bank_l` `chute_bank_r` `chute_unstable` `chute_open` `chute_hang` `chute_turn_l` `chute_turn_r` `chute_snag` `chute_flare` `chute_land` `chute_hard_land` `chute_water_land` `chute_release` |
| 64 | Quan sát, ra hiệu và phản ứng | 15 | Wave 8 | **have** `scan_sky` `scan_below` `scan_horizon` `water_breath` `shade_eyes` `shield_spray` `wipe_brow` `wipe_water` `hold_strap_l` `hold_strap_r` `water_edge_l` `water_edge_r` `rescue_reach` `call_across` `signal_help` |

## Wave 9 — Tư thế và mặt đỡ

| # | Nhóm | Số clip | Dùng trong | Trạng thái |
|---|---|---|---|---|
| 65 | Ghế và sofa | 15 | Wave 9 | **have** `sit_upright` `sit_relaxed` `sit_lean_back` `sit_lean_forward` `sit_edge` `sit_cross_legs` `sit_elbows_knees` `sit_armrest` `sit_stool` `sit_high_stool` `sit_sofa_sink` `sit_sideways` `sit_exhausted` `sit_sleep` `sit_alert` |
| 66 | Nằm nghỉ | 24 | Wave 9 | **have** `lie_supine` `lie_knee_up` `lie_hands_behind` `lie_belly_hands` `lie_spread` `lie_pant` `lie_shade` `lie_spent` `lie_left` `lie_right` `lie_curled` `lie_pillow_arm` `lie_hug_pillow` `lie_side_prop` `lie_side_straight` `lie_cold` `lie_prone` `lie_prone_hands` `lie_prone_elbows` `lie_prone_look` `lie_prone_knee` `lie_prone_low` `lie_prone_rest` `lie_prone_push` |
| 67 | Chuyển tư thế | 22 | Wave 9 | **have** `seat_lower` `seat_rise` `floor_recline` `supine_sit` `bed_recline` `bed_rise` `roll_left` `left_to_back` `left_to_prone` `prone_to_left` `roll_right` `right_to_back` `right_to_prone` `prone_to_right` `prop_elbows` `lower_elbows` `elbows_push` `push_to_elbows` `push_kneel` `kneel_to_push` `kneel_rise` `stand_kneel` |
| 68 | Làm việc tại bàn | 17 | Wave 9 | **have** `desk_palms` `desk_one_hand` `desk_chin` `desk_elbows` `desk_nap` `desk_brace` `desk_read` `desk_write` `desk_sign` `desk_page` `desk_type` `desk_mouse` `desk_eat` `desk_reach` `desk_push` `desk_pull_in` `desk_push_out` |
| 69 | Địa hình | 10 | Wave 9 | **have** `ground_cross` `ground_stretch` `ground_one_knee` `ground_hands` `ground_tree` `ground_slope` `ground_cold` `ground_under_table` `ground_step` `ground_curb` |
| 70 | Cử động khi nghỉ | 10 | Wave 9 | **have** `rest_breath` `rest_sigh` `rest_scan` `rest_doze` `rest_shiver` `rest_shift` `rest_stretch` `rest_wrist` `rest_startle` `rest_guard` |
