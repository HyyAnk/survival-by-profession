# H2 guide module — fights-combat

Fights and kills: grips, struggle, strike/hit/combo/down, knocked down + rise, reach rule, mocap poses, guns + gunfire + bullet_hit + aimed fire, knives, crowd kill, apc, fireman's carry, martial arts (E023), the sword kit (E026).
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).
Close quarters (a thing in each hand, per-arm layers, a pistol fired back over the shoulder, twin knives, throws over rails, tumbles,
drags, the shotgun pump / dry click / club): `guide/close-quarters.md` (H2-E029 CQB kit).

_From: Construction site (H2-E005 construction worker, 2026-10-21)._

**Fights (engine pass 2026-10-21, H2-E005 owner note "fights too simple").** Stage every fight beat by beat: anticipation →
contact → reaction, with real weight (the pushed body moves, feet slide, knees bend), exact contact points, a back-and-forth
struggle, a stagger or a fall out of frame; camera accents only on the hits (`fx.punch` + a small `shake`), an impact sound on
contact; no gore, no bite shown, nobody killed on screen. Worked examples: H2-E005 `sh_s2_010…014`, `sh_s5_005…012`,
`sh_s6_023…029`, `sh_s9_015…027` (h2/patches/fights.json).
- **Poses**: attacker `lunge` (body thrown forward, arms out) · `grapple` (hands on, legs braced) · `shove` (arms locked out);
  defender `bar_drive` (pry bar upright in both fists at chest height, legs driving: "drive him back") · `bar_strain` (forced
  back: knees bent, bar pulled in to your own chest) · `resist` (leaning into a push, heels sliding); hits `hit_chest` (taking a
  blow / a body) · `stagger` (reeling back, arms flung out) · `fall_back` (mid-fall backwards) · `fold` (knees giving way);
  swings (the tool follows the forearm) `swing_wind` (raised back over the shoulder) → `swing_low` (low follow-through: the
  knees) → `swing_through`. `crouch` / `kneel` now rest the hands by the knee (no more zombie arms).
- **Step `blend: s`** on a pose step = how long the change takes (default 0.25): 0.06–0.12 for a hit, 0.4–0.8 for a strain.
- **Step `grip: { actor, at, hand?: "both"|0|1, spread?, dx?, dy?, elbow?, blend? } | null`** — the hands land ON another actor
  and stay there while both move (IK every frame). `at` = `chest shoulders neck head face hip back knee knee2 ankle|heel|foot
  foot2 hand0 hand1` or `[x, y]` figure units of the other actor; `spread` = units between the two hands (18 on a chest with the
  pry bar upright = the bar ACROSS his chest); `dx/dy` nudge in your own units. `null` lets go (hands blend back to the pose).
- **Step `attach: { to, dx, dy?, blend? } | null`** — your feet ride on another actor's feet + (dx, dy) stage px: drive him back
  (you `go`, he is attached and slides with you, feet sliding), be pushed back, a locked pair whirling. `null` (or a `go`) leaves
  you where you were carried. Contact distance ≈ 0.42 × figure height between the two hips; a different `dy` sets who is drawn
  in front (the one whose arms / bar must read).
- **Step `struggle: { dur, amp (px), rate (Hz), lean?, dir?, phase? } | null`** — an irregular, deterministic back-and-forth;
  an attached partner rides along, so a locked pair sways together.
- **Step `tip: deg | { to, dur, ease ("in" default), pivot?: [x, y] units } | null`** — whole-body rotation about the feet (or
  `pivot`): − falls backwards, + pitches forward (over a rail: pivot ≈ `[8, -56]` = the rail top). Persists until changed.
- **Step `jolt: lean | { lean, ht?, bob?, dur? (0.4) }`** — a hit recoil laid over any pose (sharp in 0.05 s, decays); several add.
- **Step / actor `freeArm: 0 | 1 | null`** (H2-E014 rev 7) — draws that arm OVER the body items: a patient's arm ripped out from
  under his blanket / strap to grab someone (`freeArm: 1` + `grip: { actor, at: "chest", hand: 1 }`). **Fights around a
  stretcher** (owner 2026-10-28: the first lift fight was unreadable): keep ONE blocking for the whole sequence — the patient lying
  in front, the person fighting him at the head end facing along the body (his head at their hip, their hands on his neck /
  shoulders), drawn BEHIND him (`z` below his) once he grabs so his arm reads across their chest; a helper comes in from the free
  side; frame the hands close (cam z 1.5–2.8); real grips, never drawn "arm" lines.
- **Step `snap: { dur, rate (Hz, 3), amp (deg, 9) } | null`** — teeth snapping: sharp forward jerks of the head and body.
- **Step `z: n | null`** — draw depth from now on (a body going over a rail comes in front of the rail occluder).
- **Objects**: `impact { actor + pt (a grip point name) | x, y, at, dur? (0.28), size? }` — a contact burst (white strokes + ring)
  where a blow lands; `trail { actor, hand? (1), tip? (units along the held tool: pry bar ≈ 34, bat ≈ 44), at, until, len? }` —
  the swing's motion arc. Both draw in front.
- **Camera**: `cam.keys: [[t, [x, y, z]], …]` (eased between keys: hold → push in on the hit → hold) and `fx.punch: [[t, dur,
  amount]]` (a quick push-in that eases back, zoom × (1 + amount); 0.04–0.07).

**Combat (engine pass H2-E021, 2026-10-30 — README 2026-10-29: ≥ 2 rescue kills per video + one job-based mass kill).**
_Several weapons on one figure (slots on back / chest / hip / thigh / belt), carry holds (patrol, shoulder_carry …), stow / draw / swap /
sling_front / pick_up / drop / toss: guide/cast-items.md "Loadout, slings, swaps (motion 21)"._
_Long guns aimed and fired ON THE MOVE (gunfire during a go, `aim_move`, go `back: true`, strafe, pump / reload on the move), `muzzle_shove`,
gunfire `pb: true` (point blank), `give`, `grab_item`, grenades from the pouches + `throw_grenade`: guide/close-quarters.md "Guns on the
move, hand-overs (motion 22)"._
The dead are now put down ON SCREEN, cartoon-like: no blood, no wounds, nothing cut — a hit is a dry pale dust puff, the body
drops and lies still with its eyes closed (a puppet switched off). People (a looter, a raider) are dropped the same way, never
lingered on. Stage every kill as a beat: wind-up → contact (impact / bullet_hit + `fx.punch` + a short `shake` + an impact SFX)
→ the fall (`down`) → a breath on the result. Test shots: `episodes/H2-E021_soldier_zombie/h2/_demo/combat_demo.json`
(`node pipeline/h2/preview.mjs <ep> --file h2/_demo/combat_demo.json --tag combat --at 0.1,0.3,0.5,0.7,0.9`).
- **Weapons (rig PROPS)**: guns `carbine` (black M4-style: stock, red-dot sight, curved magazine), `marksman` (long, fat
  silencer, scope, folded bipod), `shotgun` (pump, wood), `pistol`; `combat_knife` (point forward out of the fist), `magazine`,
  `ammo_can`, `walkie`, `handset` (`taped: true` = microphone gone). Old ones still work: `fire_axe`, `bat`, `baton`, `spade`,
  `pry_bar`, `cricket_bat`, `gaff_hook` (boathook), `riot_shield`, `pepper_spray`. Body: `rifle_slung` ({ gun }: on the back,
  hidden while a gun is in hand), `knife_chest` (sheath high on the chest; the handle goes when the knife is drawn),
  `chest_radio`, `bandage_arm`. Headwear: `combat_helmet`, `beret`, `tank_helmet`; shaggy `ghillie_cape` (+ headwear `hood`).
- **How a gun is held** (automatic): a gun in hand 1 sits at the ready (trigger hand at the chest, muzzle low) through every
  walk, run and plain pose. Gun poses aim it and put the support hand ON the handguard: `aim` · `aim_up` · `aim_down` ·
  `aim_kneel` (motion ≥ 13, H2-E036: a real kneeling firing stance — rear knee ON the ground under the hip, its shin flat behind, front
  foot planted ahead with the thigh level and the shin upright, torso upright, gun shouldered; below 13 the old low squat-like pose) ·
  `aim_prone` (on the belly, propped on the elbows) · `hip_fire` · `ready` · `butt_wind` → `butt_strike` (the
  stock driven forward at a head) · `butt_down` (at one on the ground). Cycle `reload` (motion ≥ 36: the CLEAR reload — gun tipped, mag to the hip pouch, slap, charging handle, cast-items.md "H2-E018 v13b items"; rate ≈ 0.6: mag out, new mag from the
  chest pouch, slap, charging handle). Pass 2F (H2-E033): `cycle: { name: "reload", pose: "kneel" | "crouch" }` reloads on one knee /
  crouched (the hands follow the lower shoulder); `kind: "shells", n: 4` = the SHOTGUN shell feed (the trigger hand holds the gun at
  the chest, the support hand takes a red shell from the belt and thumbs it in under the receiver, n times, then racks the pump;
  rate ≈ 1 / (0.8 × n) s; works with `pose`). Demo `episodes/H2-E033_commando_zombie_part2/h2/_demo/E2F_reload.json`. Pose fields for your own gun poses: `aim` (deg, 0 level, + muzzle down, 180 = back),
  `gunHold: "ready"|"port"|"low"`, `grip2` ([along, across] gun units | false). A gun carried by the hand without a stance:
  prop `{ type: "carbine", hold: "free" }`. Pistol: one hand along the forearm (`point`-like poses).
- **Knife and hands**: `knife_ready` → `knife_thrust` (+ `grip: { actor, at: "shoulders", hand: 0 }`: the free hand holds
  it) · `knife_high` (up under the chin at a rail) · `knife_low` (finishing one on the ground) · `pin` (kneeling over one,
  both hands down) · `stamp_up` → `stamp` · `hook_low` / `kick` (sweep the legs) · `shove` / `slap_down` (knock a barrel aside).
  Hand signals: `sig_fist` (stop), `sig_flat` (get down), `point` (go). Belly crawl: `go: { gait: "low_crawl" }` (dead ground).
- **Step `down: "back"|"fwd"|"fold" | { style, dur? (0.9; 0 = already lying) }`** — hit → knees / fall → lying still, eyes
  closed; a move in progress stops where it was hit; nothing after it moves the body (keep it lying in later shots with
  `down: { style, dur: 0 }` at t 0). Pair it with `jolt` on the hit and a `bullet_hit` / `impact` at the contact point.
- **Step `strike` (2026-10-30) — use it for EVERY blow instead of hand-built pose/jolt/down/impact/shake steps.** Put it on
  the attacker, step `t` = the CONTACT moment: `{ target: "<actor key>", pose: "butt_strike", wind?: "butt_wind", recover?:
  "<pose>" | false (default: the pose held before), weight?: "light"|"heavy"|"kill" (heavy), pt?: "head"|"chest", down?: style |
  false, grip?: { actor, at, hand } (knife: the free hand holds it, let go on recover), smear?: { tip, hand? } (a swung tool's
  arc), hit?: { …extra hit fields } }`. The engine writes the beat from the hand-drawn timing rules: wind-up reached and HELD →
  the swing in 2–3 frames → **hit-stop** (attacker and target freeze on the contact frame 2/3/5 frames for light/heavy/kill
  while the impact burst and flash keep playing; they then catch up fast, so later steps and SFX stay on time) →
  follow-through → recover. The target gets a `hit`: its recoil is full ON the contact frame (no ease), then `down` (kill →
  "back" unless given). A 1–3-frame white flash (heavy α 0.28, kill α 0.42; light none — motion 13: a local glow at the contact, "Motion 13" below). **The camera stays still on blows**
  (owner 2026-10-31: camera shake is for collapses and big world events — the fights are a small part of a big story; never
  add `shake`/`punch` to a fight beat): `cam: true` on one strike brings back its stepped impact shake (`fx.hitshake`) + push-in
  for a rare hero blow only. Do NOT also add `impact`, `jolt`, `down`, `shake` or `punch` for the same blow. Still add the
  impact SFX at the contact time in the shot's `sfx`.
- **Step `hit` on its own** (on the victim, step t = contact) for a bullet or a thrown object landing: `{ kind?: "melee"|
  "bullet", weight?, pt?, down?, dir?: ±1, stop?: false, with?: ["<shooter key>"], impact?: false, fx?: false }` —
  `kind: "bullet"` makes the dry body puff (do not add a `bullet_hit` for that body too; ground misses still need one).
  Test shots (old hand-built butt strike vs the new step): `episodes/H2-E021_soldier_zombie/h2/_demo/strike_demo.json`.
  A strike with a `target` steps in to its reach by itself (see the martial arts kit; `step: false` = no step).
  `hit` also takes `pose` (the victim snaps into `hit_head` / `hit_gut` on contact and, if it stays up, returns to its pose
  ~0.5 s later) and `push` (rig units it is knocked back without stepping: heavy 8, kill 12 by default; step `slide: { d, dir,
  dur }` does the same by hand). `smear: { foot: 0|1 }` draws a kick's arc.
- **Step `combo`** (attacker, t = the first contact): `{ target, hits: ["jab", "cross", { pose: "hook", gap: 0.34 }], gap?: 0.3,
  each?: "light", weight?: "heavy", pt?, down?, smear? }` — one strike per hit, no recover between them, the target recoils on
  every hit and only the last can fell it. A hit object takes any strike field (`wind`, `pt`, `smear`, `hit`).
- **Martial arts kit (2026-10-31, poses read off CMU motion capture and tidied for a clear profile).** Facing right; limb 0 =
  LEAD (front foot / hand), limb 1 = REAR (power side). Rest: `guard` (boxer's stance), cycle `bounce` on the spot, move in
  guard with `go: { gait: "walk", cycle: "shuffle" }`. Hands: `jab` (lead) · `cross` (rear) · `hook` · `uppercut_load` →
  `uppercut` · `lunge_punch` (karate oi-zuki, other fist at the hip) · `elbow_strike` · `palm_strike` · `parry`. Kicks (wind =
  the `_load` chamber): `front_kick_load` → `front_kick` · `roundhouse_load` → `roundhouse` (head height) · `side_kick_load` →
  `side_kick` (lead leg, body tipped back) · `back_kick_load` → `back_kick` (target BEHIND: the heel goes back) · `knee_strike`
  (+ `grip: { actor, at: "head", hand: "both" }` = the clinch) · `sweep_kick` (pt "knee", down "back"). Blocks (lead arm, deep
  front stance): `block_high` · `block_mid` · `block_low`. Reactions: `hit_head`, `hit_gut`. Ceremony / training:
  `salute` (fist in palm), `bow_salute`, `horse_stance` (front view). Catalog + fights: `h2/_demo/martial_demo.json`
  (`pose_*` shots = every pose; `mart_*` = combo, roundhouse, front kick push, side kick, knee clinch, block + counter, sweep +
  back kick, training). Spacing is automatic: a `strike` with a target reads the blow's reach off its pose and slides the
  attacker in during the wind-up / swing until the hand or foot meets the body (`step: false` keeps the planned spot; a combo
  closes the distance once). Still check the contact frame.
- **Knocked down, not killed (2026-10-31, owner rule for fight scenes: body blows fell the dead, only HEAD blows kill)**:
  `hit.getup: s` — the blow DRIVES the body back (`push`, default 24 units over 0.5 s, stumbling) and it sits down hard on its
  backside, hands propped behind, eyes OPEN (down style `sit`, set for you — owner 2026-10-31: a knockdown never lies flat like
  the dead), sits that long, then scrambles up where it sits (step `rise: { dur? 1.1 }`: sitting → leaning forward → crouched →
  its next pose or move; put the pose it rises into, e.g. `z_stand`, at the rise time, then the next `go`). Pick `push` so it
  lands clear of the other bodies (`fight_demo_gen.mjs` does). `lie: true` on the hit keeps the old flat fall (H2-E019 p07).
- **Every blow must reach (owner 2026-10-31: blows landed from out of reach)**: run `node pipeline/h2/reach-check.mjs <ep dir>
  [--file h2/parts/pNN.json] [--all]` on every fight part — it renders each strike / combo contact in node and prints the gap
  from the striking hand / foot / elbow / knee / crowbar tip to the struck head circle / trunk / leg (rig units, how far beyond
  and above/below); exit 1 when any gap is over `--gap` (6). Keep attacker and target on the SAME ground line (y within a few
  px: a kick at a body standing a step deeper hits air), and remember a light hit's recoil still carries the head back ~4 units
  at the next hit of a combo. A `go` now starts from where earlier pushes left the body (the push no longer offsets its goal). A head blow (`pt: "head"`, weight kill) is the kill: eyes shut,
  it never rises. Crowbar (prop `pry_bar` in hand 1, tip 33 units past the fist): `bar_ready` · `bar_chop_wind` → `bar_chop`
  (overhead, lands at head height) · `bar_swing_wind` → `bar_swing` (flat, head height) · `bar_low_wind` → `bar_low` (knees:
  a knock-down) · `bar_thrust` (into the gut: a knock-down); smear `{ hand: 1, tip: 33 }`. Fight demos (martial artist × 20
  dead, both sides, ~1 blow a second): `h2/_demo/fight_demo_script.md` → `fight_demo_gen.mjs` (times every zombie to arrive
  exactly in range: reach from the strike pose, target from the zombie's lunge with the recoil; a combo's early hits push it
  into the next blow's range; the fighter never turns mid-blow) → `fight_demos.json`; sound `fight_demo_audio.mjs`.
- **New poses from motion capture**: `python -I pipeline/h2/mocap_pose.py scan <file.bvh> --out sheet.jpg` finds every strike
  (chamber / peak / recover) and draws the capture (grey) under the rig rebuild; `frames <file.bvh> --at a:b:step --toward
  ft_r@F --lead F` shows chosen frames side on. It prints rig angles to copy into POSE (round them, push the silhouette for a
  clear profile). CMU BVH set: `D:\1a Cursor Project\ngquegod\cmu-mocap-master\data` (karate 135_*, blocks/punches 144_*,
  boxing 014/13_17…, jump kicks 090_*; index `cmu-mocap-index-text.txt`).
- **Step `on: { actor, at?: "shoulders", dx?, dy? } | null`** — a body carried across the shoulders: the rider takes pose
  `draped` (face down, head and arms one side, legs the other) and rides the carrier; the carrier takes pose `fireman` (walk
  with `hands: [[9, -82], [13, -77]]` so the arms keep holding while the legs walk).
  Motion 20 (2026-11-20): the lift onto the shoulder, the carry, the set-down and support walking as steps on the carrier (`lift` /
  `set_down` / `support`, hands on the body every frame, no pop) — guide/everyday-acting.md "Carry, lift, set down, support (motion 20)".
- **Object `gunfire`** `{ actor | vehicle, shots: [t…], bursts: [[t0, n, gap?]], kind?, tracer?, brass?, floor?, size? }` —
  muzzle flash (star along the bore; the silenced rifle only coughs a small pale puff), drifting smoke, brass that jumps out,
  tumbles and lies on the floor (`floor`: the y it lands on), tracers (`tracer: true | [x, y]`; the heavy gun every 3rd round)
  and recoil (jolt steps added to the shooter automatically). Kinds by gun: carbine `rifle`, marksman `silenced`, `shotgun`,
  `pistol`; a vehicle's gun `hmg`. Fire in pairs (two shots 0.15 s apart), the heavy gun in bursts of five with a breath.
- **Object `bullet_hit`** `{ actor + pt? ("chest"|"head"…) | x, y, at: t | [t…], kind: body|ground|metal|water|glass, size? }` —
  body = a dry pale puff (never red); ground = the sand / concrete jumps up (shots at your feet); metal = sparks.
- **Crowd `kill`** `{ at, dur, n | frac, order: "near"|"sweep"|"far"|"front"|"random", from: [x, y], dir?, style?: "mix"|
  "back"|"fwd"|"fold", fall? (s), jitter?, fx? }` (or an array of waves) — members drop one after another in that order where
  they stand / walk (a mass kill: "they fall in rows"); the rest keep their phases. Crowd `go.arc` (px) = members spilling
  OVER something (the dead pouring over the armoured car).
- **Vehicles**: `apc` (olive armoured car, four big wheels, roof hatch, heavy machine gun on a pintle, ammo boxes behind the
  hatch; keys `gun: [[t, elevation]]` (− up), `yaw: [[t, deg]]` (barrel swung toward / away: it shortens), `glow: [[t, 0..1]]`
  (the barrel heating red); seats `hatch` (gunner waist-up: pose gunner + `grip: { obj: "<apc id>", hand: "both" }` = hands on
  the spade grips as the gun moves), `roof`, `driver`, `back`); `army_truck` (olive cab + canvas tilt). `glass_crack`
  `{ x, y, len, grow: [[t, 0..1]], seed, dir? }` = a crack running across glass (the old `crack` is a quick radial star).

## Engine pass (H2-E023 karate)

2026-10-31, Okabe Dojo / Fairhaven Centre. Test shots: `episodes/H2-E023_karate-sensei_zombie/h2/_demo/karate_demo.json`
(`node pipeline/h2/preview.mjs episodes/H2-E023_karate-sensei_zombie --file h2/_demo/karate_demo.json --tag karate`;
`node pipeline/h2/reach-check.mjs … --file h2/_demo/karate_demo.json --all`). All look-rule 5.9: solid colours, no text / stripes.
- **Body `gi`** `{ type, color? (#f3f1ea), torn?: true }` — karate jacket: collar band crossing into a V (front), one diagonal lapel
  (side), wide sleeves to mid-forearm (the bare forearm shows), hem at the upper thigh. `torn` = the near sleeve (arm 1) ripped off
  below the elbow with a ragged flap + a ragged hem (Day 30–31).
- **Body `karate_belt`** `{ type, color? (#1b1b1d), edge?: "<colour>" }` — band at the waist, square knot at the front, two tails
  (side: at the front edge; front: an inverted V; back: band only). `edge` = worn tips + a little fraying (the black belts "worn
  grey"). Works over `gi`, `jacket` (tracksuit top, porter's tunic `length: "coat"`); it tucks itself UNDER the garment's near
  sleeve so the arm passes in front. List it after the garment.
- **Body** `forearm_guards` / `shin_guards` `{ color? (#232326) }` — foam pads (shin pad runs over the instep). Sparring gloves =
  `gloves_white { color, r: 3.2 }` (new `r` = glove size; default 2.5 unchanged). `splint { hand?: 0 }` — a pale wooden ruler taped
  along the forearm into the hand, three white tape bands (hand 0 by default so hand 1 still holds the staff / props).
  `wrist_tape { hand?: 1 }` — a wide white tape band wound round the wrist (Kai's clue; reads at medium size, shows past red gloves).
  `tabard { color? }` — cleaner's tabard: front + back panel, open sides (side view shows the gap). `pill_tin { color?, cord? }` —
  a small tin on a cord at the chest (cord only in back view). `sleeve_stain { hand?: 1, color? (#4a2f2a) }` — one jacket sleeve
  soaked dark (dark brown, never red); list it after the jacket. Ines's shoulder radio = the existing `chest_radio`.
- **Hair (women's set v2, one outline each)**: `curly_bun` (Ines — curly, scalloped hairline, a round curly bun high on the crown,
  joined to the cap where the outlines cross) and `soft_crop` (Agnes — very short, soft waves, swept back off the brow, tapered
  nape). Both in the catalog / sheets / init lists. Kai's top knot = `bun`, Ezra = `dreads_up`, Joon = `bald`.
- **EXPR `kiai`** — eyes screwed shut, mouth open ×1.55 (new EXPR field `mouthK` scales an open mouth). `shout` stays as it was.
- **Prop `staff`** `{ color? (#a8743e), broken?: true (the snapped hoe pole: weathered, shorter, splintered end), tilt? (16),
  plate?: "#hex" | true (H2-E018: a steel SIGNPOST — a plain solid sign plate with a thin white rim on the striking end; carried it
  stands plate UP above the head, the foot on the floor; same poses / reach as the staff) }` —
  wooden bo ≈ 1.8 m, hand 1. In any non-staff pose it stands beside the body, top leaning forward clear of the face, foot on the
  floor (carry / walk / stand). In the `staff_*` poses it runs along the rear forearm, 68 units past the fist and 32 behind it, and
  the other hand lands ON it (pose `aim` + `grip2`, as the guns): `staff_ready` (chudan, tip at chest height) · `staff_sweep_wind`
  → `staff_sweep` (low sweep at the knees: pt "knee", a knock-down: `hit.getup`) · `staff_butt` (the BACK end jabbed up into a face;
  wind = `staff_ready`) · `staff_thrust` (straight into the gut / chest: knock-down) · `staff_chop_wind` (raised behind the head) →
  `staff_chop` (overhead onto a head: the kill). Smear `{ hand: 1, tip: 68 }` (butt: `tip: -32`). These poses carry `reachTip`
  (68, butt −32): the strike step-in and `reach-check.mjs` both reach with the staff end (no need to plan the distance). The engine
  only steps IN, never back: put the long blows (chop, sweep, thrust) before a close butt strike on the same target side.
  Leaving the staff poses for a walk pops the staff from the forearm line to upright — cut or hold a beat there.
- **Props** `wine_bottle` (dark green, held by the neck, forearm frame — swings like a club), `car_battery` (black box, red/grey
  terminals, strap; screen-up, CARRY both hands at the hips), `bike_lamp` (small red rear lamp held up, glowing; `off: true` dark).
  `staff`, `fire_extinguisher`, `binoculars`, `torch`, `bucket`, `camp_stove`, `bottle`, `phone` already existed.
- **Kata (the mystery's signature)**: poses `sanchin_ready` (short inward-knee stance, both forearms up in kamae), `sanchin_step`
  (feet passing, fists chambered at the hips), `sanchin_strike` (slow straight punch, other fist at the hip), `sanchin_turn` (front
  view, kamae); cycle `sanchin` on the spot (`{ t, cycle: { name: "sanchin", rate: 0.2 } }` = one both-sides round in 5 s). The
  wrong turn = the same cycle with the opposite `face`.
- **Poses**: `referee_ready` (arm raised) → `referee_stop` (arm chopped flat forward between the fighters, "Matte!"); `arm_lock`
  (hook + clamp; add `grip: { actor, at: "hand1", hand: "both" }`); breakfall `breakfall_1` (dive onto the lead arm) →
  `breakfall_2` (inverted over the shoulder) → `breakfall_3` (up on one knee, arm slapping back) and cycle `breakfall` (stand →
  roll → stand once; `go: { to, gait: "walk", cycle: "breakfall", rate: 0.8, dur: 1.25 }` rolls forward); `lie_back_load` →
  `lie_back_kick` (on his back, knees in, then a heel low into the knees / hips: `strike { pose: "lie_back_kick", wind:
  "lie_back_load", pt: "knee", step: false }`) — like `lie_back` the actor's x is the FEET end (head ≈ 75 units behind): stand the
  attacker within ±5 units of that x. `hand_on_shoulder_walk` (pose + cycle: single file in the dark, one hand on the shoulder
  ahead; `go: { gait: "walk", cycle: "hand_on_shoulder_walk" }`, keep each ≈ 28 units behind the next). Bows: `bow_salute`.
- **W01 dead** (note_norbridge): new mixes `supermarket` (green aprons `zd_market_apron` / `_b` / `_c`), `gym` (`zd_gym_tee` /
  `_pink` / `_grey` / `_black`), `fields` (`zd_field_coat` / `_parka` / `_jacket` / `_gown`); the mall reuses `mall`, the hospital
  `hospital`.
- **Tools**: `reach-check.mjs` now also checks attackers without a `key` (it skipped them silently) and reads a pose's `reachTip`;
  the cast book packs 4+ variants of a main character closer (they ran into the expression panel).

_From: Held cards and phone photos (H2-E025 p05 fix, 2026-11-03 — owner: "no floating code rectangles") — code in `stage.js`_

### Aimed gunfire (H2-E018 rev, owner 2026-11-03: "the soldiers fire the wrong way, the rounds never hit the dead")
Every round fired AT someone names its target; never a gun pointing level into a fence while the dead are up the road.
`{ type: "gunfire", actor: "<shooter>", shots: [t…] | bursts, target: "<actor key>" | [x, y], targets?: [per shot: key | [x, y] |
null = the last], pt?: "head", kill?: true, hit?: { …extra hit fields } | false, aim?: false, lead?: 0.28 }` — the engine
(stage.js `aimGunfire`): before each shot the shooter turns to face the target and its gun pose becomes `{ base: <its aim pose>,
aim: <bore angle from the trigger hand to the target point> }` (swings on over `lead` s, only when the target or the angle changes);
the tracer runs to the target's LIVE point and stops there; an actor target takes a bullet `hit` when the round arrives
(5200 px/s): head + kill → dry puff, falls back, eyes shut (W01: head shots kill). A second round into a body already dropped makes
no new hit. No white kill flash (a volley would strobe). `[x, y]` = a round into a crowd / the ground (pair it with a crowd `kill`
wave at the same times, or a `bullet_hit`). Shoot ACROSS the picture: a target straight above/below the muzzle reads as firing
into the sky — stage shooters and targets so the bore is within ±40° of level (pick shooters to the side of the target).
Keep targets clear of solid occluders (a hoarding hides the hit). Test: `node <scratch>/gtest.mjs`-style engine-node mount prints
the aim angles; preview the shot. Cass point-blank: target at arm's length, `pt: "head"`, `hit: { with: ["cass"] }` freezes both.

### Gun aim in back view (H2-E031 pass 2A, 2026-11-10)
A shooter with his BACK to the camera, firing away into the depth (a line of crew on a wall firing out at the field; a guard at a window).
Write the aim pose through the pose mixer with `view: "back"`: `pose: { base: "aim" | "aim_down" | "aim_up" | "aim_kneel" | "hip_fire" |
"aim_ground" | "pistol_aim" | "pistol_aim2", view: "back", yaw? }` (carbine, marksman, shotgun, rifle, crossbow, pistol, revolver). Drawn:
the arms forward out of sight past the shoulders (the trigger elbow cocked out to the side, the support elbow out and a little down), the
long gun's butt at the right shoulder and the gun foreshortened into the depth — the side drawing compressed along its length, its height
kept world-vertical (sight up, magazine down) — with a **`yaw`** (deg, default 24, + = toward the figure's facing side; |yaw| 18…60: a gun
pointing straight away would hide behind the head; `face: -1` mirrors it). The far end rises a little (the camera above the horizon); a
down-aim (`aim_down`, `aim_ground`, a positive `aim`) dips it, an up-aim only lifts it a little (seen from behind, a target high on the
screen is FAR away). A pistol: the gun arm straight forward from the right shoulder (`pistol_aim2`: the other hand cupped under it). The
legs stand square to the camera; `aim_kneel` kneels on the right knee. `H2.gunMuzzle` follows: `gunfire` flash, smoke, brass and tracer leave
the far end of the barrel. `gunfire` with a `target` keeps the back view and yaw (B2 pass: the re-aim carries `view` / `yaw`); its round
still drops the target. Vary `yaw` (14–40) and `face` across a line of shooters so they do not read as copies. A gun CARRIED in back view
(`stand_back` / walking away with a rifle: `gunHold`) is unchanged. A blend from a side aim into the back aim turns the gun over the blend.
Demo `episodes/H2-E031_baseball-player_zombie/h2/_demo/A2_aimback.json` (`aimback_kinds`, `aimback_more`, `aimback_wall` = seven crew firing
out, `aimback_close`, `aimback_turn`).

## Engine pass (H2-E026 sword kit)

2026-11-03, Kingsford (sculptor). Code: rig.js block "H2-E026 sword kit" (prop, sheath, poses) + stage.js block "H2-E026 sword kit
(stage side)" (steps, clash, objects). Test shots: `episodes/H2-E026_sculptor_zombie/h2/_demo/sword_demo.json` (generator
`sword_demo_gen.mjs`; demo cast + borrowed flat plates in `_demo/stage_ep`): `node episodes/H2-E026_sculptor_zombie/h2/_demo/run_demo.mjs
preview --shots sd_09_clash --at 0.2,0.29,0.5 [--tag x]` · `… run_demo.mjs reach --all` · `… run_demo.mjs validate`. Everything is
additive: E021 / E023 / E024 / E025 render the same SVG frame for frame with and without the sword hooks (1 656 episode shots + 21 demo shots compared, 7 frames each).
NEVER blood: no red on blades, no wounds; "blood to the hilt" is not drawn. A sword kill = the W01 kill (dry dust puff, the body
drops, eyes closed).

### The sword (prop `sword`)
- Steel long sword ≈ 1.1 m = 61 units: blade 47, cross guard 13 wide, dark leather grip 10, round pommel. Origin of the drawing =
  the GUARD, +y = toward the point. Held: the fist sits on the grip 3 units below the guard; a two-hand pose puts the other fist on
  the grip too (never on the blade).
- `{ type: "sword", style?: "stone" (his: bright steel, dark-brown grip; default) | "first" (Jack's: same shape, darker grip) |
  "replica" (the merch blades: dull flat grey, thin guard), tape?: true (black tape round the blade by the guard: the First Day 51+),
  cracked?: true (a hairline by the guard: the First), crackline?: true (H2-E026 wk3: the crack made to READ in a close insert — a
  dark hairline with a bright lit edge running on out of the tape's edge (or from the guard without tape) + a pulsing star glint on
  it; example sh_s10_011_1), notched?: true (a saw-tooth edge: his sword Day 47+), bent?: deg (folded at
  the middle; + folds the far half the way + aim turns = down when the blade points forward, − up), broken?: true (hilt + a 14-unit
  stump: the First after the snap), len?: 1 (blade length factor), carry?: −45 (wrist angle in non-sword poses), hand?, lefty? }`.
- In a sword pose (below) the blade follows the pose's own angle; in any other pose (stand, walk, run, hit, fall) it is carried on
  along the forearm turned 45° at the wrist (point forward-down, kept off the floor); front / back views hang it down and a little
  out. A sword falls with the hand when its holder goes `down`.
- Free (not held): stage object **`sword_free`** `{ x, y (the GUARD, px), rot?: 0 (0 = point DOWN, hilt up: in the Stone, on a hook
  point-down; ±90 = lying flat, −90 = point to the right; ≈ ±12 = leaning by a door), s? (px per unit; default the plate scale at y),
  flip?, …every sword option, grab?: { actor, t } }` — the hook / bar / door / Stone sword. The plain `{ type: "prop", prop: "sword",
  x, y, rot, scale }` works too (same origin).
- Prop **`blade_piece`** (rig): the broken-off blade of the First (the jagged end to the point), origin = its middle.

### The sheath (body `sheath`, prop `sheath`)
- Body `{ type: "sheath", side?: "right" (hilt over the RIGHT shoulder, default) | "left" (Day 57+), empty?: true | false, style?:
  "stone" | "first" (the hilt in it), color?, strap? }` — brown leather scabbard on the back, darker throat and chape. List it after
  the garment. Default: EMPTY (no hilt, a dark mouth) while the actor holds a non-replica sword, full otherwise — the hilt
  disappears by itself when the sword is drawn and comes back when it is put away. `empty: true` = forced empty (the sword hangs on
  the lounge hook); `empty: false` = forced full.
- Side view: the scabbard behind the back, its top leaning back so the grip and pommel stand clear behind the head, a strap over
  the shoulder. Front view: the hilt over that shoulder (side right = screen LEFT with face 1, the figure's right) + a strap across the
  chest. Back view: the whole scabbard across the back, hilt over the right shoulder (screen right). Reads at ≈ 120 px figure height.
- Free prop `{ type: "prop", prop: "sheath", x, y, rot, scale, empty?: false (+ style) }` — empty unless `empty: false`; origin =
  the mouth, +y = toward the chape (the demo case, the table).
- The SWORD RULE in cast terms: `you` wears the sheath from Day 1 (`side: "right"`), a `@left` variant (sheath `side: "left"`,
  `lefty: true`) from Day 57; resting places = `sword_free` on the hook / by the hatch + the sheath `empty: true`.

### Poses (side view facing right; the sword in hand 1; every name also exists as `<name>_l`)
Each carries `sword: { aim, hand, grip2, out, bend, len }` and `reachTip` (units from the fist to the striking point: 38 = the
blade's sweet spot, 50 = the point, −9.5 = the pommel) — the strike step-in, the smear and `reach-check.mjs` all measure ALONG THE
BLADE (`H2.toolTip`). Own poses: `sword: { aim (deg: 0 level forward, + down, 180 back), grip2?: −5.5 (the other fist, units along
the blade; false = one hand), hand?: 1, out?, bend?, len? }`; give a different aim per step with `arg` where the pose takes one.
- Guard / rest: `sword_ready` (two hands at the belly, point at eye height, reach 50) · `sword_low` (one hand, point down by the
  front foot) · `sword_parry` (blade up before the chest: catches a cut) · `sword_parry_high` (blade level over the head).
- Cuts: wind `sword_high` (raised over the right shoulder, blade back behind the head) → `sword_cut_down` (the diagonal cut at
  contact: blade slanting into neck / shoulder; pt "head" + weight "kill" = the kill) → recover `sword_cut_follow` (follow-through
  low, point by the floor). Wind `sword_side_wind` (blade cocked back level) → `sword_cut_side` (the flat neck cut). Thrust: wind
  `sword_thrust_wind` → `sword_thrust` (point in under the chin, reach 50).
- The draw (run by the step, below): `sword_draw` (hand on the hilt behind the shoulder, blade still in: out 0) · `sword_draw_out`
  (arm high and back, the blade sliding up out of the scabbard: out 0.7) · `sword_draw_over` (over the head, point up and back).
- Salute (Day 17, the Knight): `sword_salute_face` (hilt at the chin, blade up before the face / helmet) → `sword_salute_sky` (up to
  the sky) → `sword_salute_point` (pointed down at someone; `arg` = the aim: `{ pose: "sword_salute_point", arg: -25 }` points UP
  at the lounge). ≈ 0.9 s per pose, blend 0.35.
- `sword_raise_high` (one hand, blade straight up overhead: the Knight on the steps; "you raise your sword").
- The Stone: `sword_pull` (both hands on the hilt at waist height, leaning back, blade straight down; the guard sits at [17, −48]
  units = a 0.85 m stone) → `sword_pull_out` (hands over the head, the point at the lip of the stone; the next pose clears it).
- `sword_pommel_wind` → `sword_pommel_strike` (blade up, the pommel driven down: the shackle triggers; reach −9.5). Kneeling on the
  catwalk: `{ base: "sword_pommel_strike", legs: "kneel" }`.
- `sword_at_throat` (standing over one lying on its back, the point at the throat; `arg` aim, default 66). With `lie_back` the
  lying actor's x is the FEET end (head ≈ 75 units behind): stand the swordsman ≈ 40 units past the head.
- `sword_saw` (pose) + cycle `sword_saw` (`{ t, cycle: { name: "sword_saw", rate: 1.6 } }`: sawing at a cable with the edge, both
  hands; put the cable under the blade ≈ 40 units ahead at waist height).
- `sword_on_knees` (sitting at chair height, the sword across the knees, the other hand on the flat: Anna looks at the notches; sit
  her on a chair / bench object).
- Folding a replica: `sword_bend_start` → `sword_bend` (crouched, the front foot on the blade's middle, both hands pull the hilt up;
  the blade bends live from −30 to −65 over the blend: `{ t, pose: "sword_bend", blend: 0.8 }`), then give the prop `bent: -65` so it
  stays folded.
- Front views (hand 0 = the figure's RIGHT hand): `sword_ready_front` (blade up and out, foreshortened), `sword_low_front`,
  `sword_raise_high_front`. No front salute (the head covers a blade before the face) — use the side view.

### Left-handed (Jack always; you from Day 57)
- Cast / actor field **`lefty: true`** (cast entry or variant: `jack`, `you@left`) — every sword pose that actor takes is played
  left-handed, also inside `strike` / `combo` and in `reach-check`. Or name it per step: `sword_ready_l`.
- What it changes: FRONT / BACK views are mirrored — the sword in hand 1 (front: the figure's LEFT hand, screen right with face 1),
  the blade angle mirrored. A SIDE view draws the same (one body line, no near / far arm): the sword stays in hand 1 — so put
  sword-arm items (Jack's `arm_guard`) on hand 1 and the other arm's items (your bound right forearm Day 57+) on hand 0. In the usual
  staging (you face right, Jack faces left) both read correctly. A lefty's sword in a non-sword pose also sits in the left hand (front
  view).

### Steps (stage)
- **`draw_sword`** `true | { dur?: 0.7, to?: "sword_ready", prop?: { type: "sword", … } (default: the sheath's style) }` — the draw
  from the back: hand up to the hilt over the shoulder (0.2 s) → the sword appears in the hand exactly where the sheath's hilt was
  (the sheath goes empty) → the blade slides up out of the scabbard → over the head → into `to`. Needs body `sheath`; side view.
  SFX at t + 0.25: a steel draw ring (`sword-draw-ring`).
- **`sheathe`** `true | { dur?: 0.8, to?: "stand" }` — "you slide the sword home": over the head → point down into the mouth → slid
  in → the hand leaves the hilt (prop null at t + 0.68·dur; the sheath shows the hilt again). SFX `sword-sheathe-slide` at t + 0.5.
- **`blade_snap`** `true | { to?: [x, y] (where the blade piece comes to rest; default 260 px on, on the holder's foot line), flight?:
  0.55, spin?: 2.5 (turns), arc?: 60, slide?: 40 (px skid), spark?, s? }` on the HOLDER at t — the prop becomes `broken: true` (stump
  in the hand), a jolt, a spark at the break, and object `sword_piece` throws the blade: it flies spinning from where the blade
  was, lands, skids, settles flat and lies. Usually written for you by a clash `snap` (below).

### Strikes, kills and the clash
- Every blow = ONE `strike` step ("Combat" above): `{ t (contact), strike: { target, pose: "sword_cut_down", wind: "sword_high",
  recover: "sword_cut_follow", weight: "kill", pt: "head" } }`. The step-in reaches with the blade (reachTip), the swing smear follows
  the striking point automatically (`smear: false` = none), hit-stop, recoil, flash, no camera shake. A sword kill (weight "kill",
  any sword pose) also puts a dry dust puff on the body. Body cuts knock the dead down (`down: "back", hit: { getup: 1.2 }` — `down`
  is needed for the knock-down), head / neck cuts kill — the W01 rule. Run `reach-check.mjs` on every sword fight part.
- **Clash** (blade on blade): `strike { target, pose, wind, clash: true | { bend?: deg, snap?: true | { to, …blade_snap fields },
  push?: 5 (units the defender is driven back), size?, along? (units on YOUR blade for the spark; default: where the two blades
  cross), flash?: 0.22 | false }, weight? }` — the defender should be in a sword pose (`sword_parry`, `sword_parry_high`,
  `sword_ready`). The step-in stops where your blade (30 units out) meets the OTHER BLADE, not the body; no hit on the body: a bright
  gold-white spark star + flying sparks where the blades cross, both freeze for the hit-stop, the defender is shoved back a little,
  you rebound after it. SFX `sword-clash-ring` at t. reach-check measures a clash to the other blade.
  - Day 30 "Jack turns your cut aside like a door": you `sword_cut_down` + `clash: true` on Jack in `sword_parry`.
  - Day 55 the replicas fold: `clash: { bend: 70 }` (the crewman's prop becomes `bent: 70` on contact; − folds it the other way).
  - Day 60 the First SNAPS: you (`you@left`) `sword_cut_side` + `clash: { snap: { to: [x, y] } }` on Jack in `sword_ready` → his
    sword `broken: true`, the blade spins across the nave floor and lies (`sword-blade-snap` + `blade-skid-stone`). Later shots: Jack's
    prop `{ type: "sword", style: "first", tape: true, broken: true }`; the piece on the floor = `{ type: "prop", prop: "blade_piece",
    x, y, rot: -90, scale }`; "you put the broken half in his hand" = Jack's prop `blade_piece` (+ `rot`).
- Engine limits for fights: the step-in only steps IN; and a strike plans against the other actor's PLANNED spot (`x` / its `go`) —
  after a big step-in by one fighter, give him a `go` back to a known spot before the other one strikes (sd_09_clash does).

### Staging recipes
- **Day 0, the Stone pull**: the sword stands in the Stone = `{ type: "sword_free", grab: { actor: "you", t: 1.3 } }` with NO x / y:
  it stands exactly where your sword fist will hold it (your pose at grab.t, `sword_pull`) and disappears at grab.t. The Stone
  object (set pieces) goes AFTER it in `objects` and in front of the actor (`front: true`) so it hides the lower blade (the guard
  sits 48 units up: make the stone top there). Actor: `go` to the stone → `{ t: 0.85, pose: "sword_pull", blend: 0.3 }` → `{ t: 1.3,
  prop: { type: "sword" } }` → `{ t: 1.35, pose: "sword_pull_out", blend: 0.7 }` → `{ t: 2.3, pose: "sword_raise_high" }` (sd_12_stone).
  Ray straining (it never comes out): `sword_free` with explicit x / y (or a `grab` time after the shot), Ray in `sword_pull` +
  `tremble: 0.6` + expr `shout`, no prop. Stamp the brass stud first: `stamp_up` → `stamp`.
- **The draw from the back** (Day 1+): `{ t, draw_sword: true }`; put it away `{ t, sheathe: true }`. Day 57+: `you@left` (sheath
  side left, lefty) — same steps.
- **The salute** (Day 17): poses `sword_salute_face` (t) → `sword_salute_sky` (t + 0.9) → `sword_salute_point` (t + 1.8, `arg` aim).
- **Pommel on the shackles** (Day 27): `strike { pose: "sword_pommel_strike", wind: "sword_pommel_wind", weight: "heavy" }` with no
  target + an `impact` / `sparks` object on the shackle at t + SFX; the Walker set piece takes it from there.
- **On your back, the First at your throat** (Day 30): you `lie_back` (+ `down: { style: "back", dur: 0 }` if you fell), Jack
  `sword_at_throat` ≈ 40 units past your head.
- **Sword on the hook / by the door / on the bar**: `sword_free` `rot: 0` (point down, guard on the hook), `rot: ±12` (leaning), `rot:
  ±90` (lying) + the sheath `empty: true` on the body.
- SFX names to request (h2-merge generates missing ones from the cue desc): `sword-draw-ring`, `sword-sheathe-slide`, `sword-swish`
  (each swing), `sword-hit-dull` (a cut landing, dry, no gore), `sword-clash-ring`, `sword-blade-snap`, `blade-skid-stone`,
  `pommel-clank-steel`.

### Known limits
- A side view cannot show which hand holds the sword (one body line): handedness reads in front / back views and in the story.
- The blade is drawn in the figure's prop layer: it passes behind the head (right for a wind-up behind the head; a blade "before
  the face" needs the hand clearly in front, as `sword_salute_face` does).
- `draw_sword` / `sheathe` are side-view only; the sliding blade is drawn over the empty scabbard (out 0 → 1) — reads at 0.7 s.
- Stage object names: the set-piece block owns object `blade_piece` (`{ from, to }`, hand-placed); the sword kit's thrown piece is
  object `sword_piece` (written by `blade_snap` / clash `snap`). Rig PROP `blade_piece` is the sword kit's drawing.

## Motion 13 (H2-E036 engine pass, 2026-11-16)

All of it only with `h2/cast.json → motion: 13` (written by `h2-init` for every new episode from 2026-11-16); below 13 every frame is as
before (`regress.mjs compare`: the `m*_check` / episode sets stay identical).
- **Rounds at a RUNNING dead one** (a `go` with gait `run` / `sprint` at the hit): the varied kill fall (motion 8) is picked from
  `fwd` / `crumple` / `fold` (falls that carry the body on), never `spin` / `knees`, which held a runner upright ≈ 0.5 s (E036 F20,
  sh_s8_042–043). A written `hit.down: "spin" | "knees"` on a runner starts at its second key (no upright beat). No data to write.
- **Firing from a seat**: a rider (`ride` + `seat`, vehicle or tractor) is aimed, sized and faced from its seat (the aiming code used
  to read its unset x, y as 0, 0 — the arm pointed at the ground, the round landed late). `gunfire { actor: <rider>, turn: false }`
  (pistol arm) works from the driver's / passenger's seat; an `aim`-family pose on a sitting seat keeps the sitting legs
  (`{ base: "aim", legs: "sit_chair" }`). Riders inside a vehicle are still drawn behind its body: the arm reads through the window.
- **`fall_off`** (a body over a rail / off a stair, also `throw_over`'s victim): `spin` defaults to 0 — tipped over (to ±100°), it falls
  nearly flat and lands on its back (`dir` −1) / front (+1). The old half-turn (`spin` 0.5) read as a flip in mid-air (E036 sh_s1_141,
  sh_s1_143_1); write `spin: 0.5` to get it back.
- **`attach { to, dx, dy, blend: 0 }`** lands at once on its own frame. Before, `blend: 0` divided 0 by 0 on that frame: the attached
  actor drew at NaN (missing) for one frame — H2-E035 sh_s3_038 (≈ 9:09) "you" is missing at t 0 (rendered at motion 12: left as is;
  a patch would need the episode raised to 13, or `blend: 0.01` in that shot).
- **No full-frame white on a blow (E036 re-fight, 2026-11-16 — owner: every blow / round must read).** Below 13 a heavy blow flashed
  the whole frame (α 0.28, a kill 0.42; CQB runs 0.14 / 0.2) and washed out the contact frame — the re-fight agents dimmed it by hand
  with strike `flash: 0.12 … 0.18`. At 13 the blow's flash is LOCAL: the `impact` burst carries a small soft white glow (two discs,
  ≈ 0.12 s; kill 1, heavy 0.6, light none) and a kill's burst sits on the head (kills are head blows; `pt` still wins); every melee
  kill also gets the W01 dry dust puff on the struck point (`bullet_hit` kind body — the CQB / sword kits' own puffs are kept, never
  doubled). The frame tint comes back only on a marked hero blow: strike / hit `cam: true` or `hero: true` → a faint 0.05 s white at
  ≤ 0.1 (a numeric `flash` lowers it). Strike `flash: false` drops the glow and the tint; a numeric `flash` on a routine blow does
  nothing now (old hand-dimmed shots need no edit). Stage `fx.flash` lists written in a shot (explosions, flashbangs) are untouched.

## Flame weeder fights (H2-E038 engine pass A, 2026-11-20)

_The farmer's flame weeder (H2-E038, every fight Day 0 / 1 / 21 / 27 / 30 / 60). Code: stage.js block "H2-E038 engine pass A (stage)",
rig.js block "H2-E038 engine pass A". Demo `episodes/H2-E038_farmer_zombie/h2/_demo/e038_A_gen.mjs` → `e038_A_demo.json` (on E037's
`carpark_day`; sheets `episodes/H2-E037_electrician_zombie/h2/preview/e038A/snaps/`). Cartoon fire, never gory._

- **The kit**: body `weeder_tank` + prop `weeder_wand` + the wand poses (`cast-items.md` "H2-E038 items"). The wand is a GUN-family prop
  (`GUN.weeder_wand`, muzzle = the cone's mouth): at the ready (low, tip down) in every walk / plain pose; the wand poses aim it, the
  support hand on it.
- **Object `flame_jet`** `{ actor, bursts: [[t0, t1], …] | at + until, len? (m, 4), spread? (deg half-angle, 9), sweep?: [deg0, deg1]
  (swung across each burst, + = tip down), targets?: [key…] (aimed at their chests, swept across them in order), aim?: [x, y], dry?: { at,
  cough?: [t…], gurgle?: true, last?: t }, smoke?: false, glow?: false, color? }` — a bold orange stream with a dark outline from the wand
  tip (it follows the held wand every frame): an outer tongue, an orange body, a yellow core, rolling flame blobs flowing out, a ball of
  flame rolling at the end, black smoke rising off it (1.5 s after the burst), an orange light on the ground. Each burst grows out in 0.14 s
  and its tail detaches and flies on for 0.3 s after `t1`. `dry` = the tank runs out: from `at` no burst runs; each `cough` = a short
  broken puff at the nozzle; `gurgle` = a sputter of tiny puffs between them; `last` = one last 0.55 s tongue (¾ length), then nothing
  ("the wand coughs, spits one last tongue of fire, and dies"). Put the pilot out with a prop step `{ t, prop: { type: "weeder_wand",
  pilot: false } }`. Drawn in front of the figures. Reads at a wide framing (figure ≈ 20 % of the frame).
- **Burning dead — actor field `burn`** `{ at, run?: { to: [x, y] } | { steps: n, gait?: "run" | "stagger" }, fall?: t | "auto" (default:
  at + 1.2–2.6 s, never > at + 10), style?: "crumple" | "knees" | "face" | "back" (default varied), smoulder?: false }` — from `at` the
  figure wears cartoon flames (tongues licking up the body, the head, the hands; an orange glow; black smoke trailing up and back), its
  head and body darken to charcoal; it runs / staggers on (`run`; caught on the move without `run` = it staggers on 2 steps; standing = it
  flails on the spot, cycle `burn_flail`), then FALLS as a kill at `fall` (the eyes close, it lies still) and SMOULDERS: the flames die to
  a few low licks, then thin grey wisps over a charcoal body for the rest of the shot. Cycles `burn_run`, `burn_stagger`, `burn_flail`.
  A dead with a written `down` after `at` keeps that one (no second fall).
- **Burn strike** (the hero's blow with the weeder): step `{ t, strike: { pose: "burn" | "auto" (a weeder_wand in hand 1, no `club: true`)
  | "wand_aim" | "wand_aim_low" | "wand_aim_up" | "wand_sweep", target | targets: [a, b, …], burst? (0.5 + 0.25 × (n − 1)), burn?: { run,
  fall, style } (given to every target), len?, spread?, recover? ("wand_ready" | pose | false), face? } }` — NOT a melee blow (no step-in,
  hit-stop or recoil): the engine (mount, before every fight pass) raises the wand into the burn pose 0.22 s before `t` (turned to the
  first target; "burn" / "auto" pick `wand_aim` / `wand_aim_low` (a head below / on the floor) / `wand_aim_up` (a ladder, over a rail) by
  the first target's head — `H2.MATRIX.wandPick`; three or more targets = `wand_sweep`), fires a `flame_jet` from `t` for `burst` s at the
  targets (swept across them in order), gives target i `burn { at: t + 0.08 + i × burst / n }` (a written `burn` on the target wins), and
  drops back to `wand_ready` 0.2 s after the burst unless the hero has another step then. "You burn them both" = `targets: [a, b]` (one
  burst, they drop one after the other 1–3 s later).
- **The wand as a club** (when the dead are too close): `strike { pose: "wand_club", wind: "wand_club_wind", target, weight: "heavy", hit:
  { getup: 1.2 } }` — a body blow (knocked back, gets up), measured at the wand's front (`tool` 40 is added); never varied.
- **Crowd waves**: crowd `kill: { at, dur, order, from, …, burn: true | { run?: px (along the way it faces; default on as it was going,
  0.6 × its height when moving), fall?: s from catching to dropping (1.2–2.6), style?, smoulder? } }` — each member of the wave catches at
  its kill time, runs / staggers on with flailing arms, then drops and smoulders (the same look as an actor's `burn`). The fuel-sheet fire
  `kill: { fire: "<fuel_sheet id>", burn: true }` gives the members caught by the sheet the same burning run (without `burn`: as before,
  they drop where they stand). Use `burn.fall`, not the wave's `fall` (that is the fall's length, as before).
- **Combat tier**: the wand is the LONG-GUN row (SKILLED ≤ 20 dead per shot, kills ≥ 0.45 s apart; one burst's targets count as one
  burst). The owner capped the flame weeder at 40 dead per [FIGHT] for this story (`action_note`): split a 40-dead fight over ≥ 2 shots.
- **Catch pole hold** (Cass): step `{ t, pole_hold: { target, until? (t + 3), release?: false } }` on the holder (holding `catch_pole`) —
  `catch_ready` 0.3 s before, `catch_hold` at t; the target steps into the loop (feet 95 units ahead of the holder: the cable loop round its
  neck) and strains against it (cycle `z_strain`: leaning in, arms clawing, feet scrabbling) until `until`; the holder eases to
  `catch_ready` at `until`. The hero's blow on the held dead one is a normal strike (`pose: "auto"`); place the hero within reach.

- **Tools** (fight-gen and the gates; shared numbers in `pipeline/h2/combat-tiers.mjs` — `isBurnStrike`, `burnSchedule`, `BURN_REACH`):
  - A **burn strike** = a step `strike { pose: "burn" | "wand_aim" | "wand_aim_low" | "wand_aim_up" | "wand_sweep" | "auto" (with a
    `weeder_wand` in the striking hand, unless `club: true`), target | targets, burst?, burn?: { fall, run, style } }`. Target i catches
    at T + 0.08 + i × burst / n (burst 0.5 + 0.25 × (n − 1)) and falls at `burn.fall` or catch + 1.2–2.6 s (gates take 1.9).
  - **fight-gen beats**: `burn { target?, burst?, fall?, run?, style?, dist? }` (one dead placed ≈ 1.5 figure heights out — `dist` in
    heights —, it runs in and catches as it arrives), `burn_pair { targets?: [a, b] }`, `sweep_burn { targets?: [3–4] | n }` (a line
    1.2 → 2.1 heights out, pose `wand_sweep`), `pole_hold { target?, by?, until? }` (by = the teammate holding a `catch_pole`; the dead
    one is placed at the pole's end, fist + 86 units, and keeps that spot for the finishing blow / burn). Burn beats write ONE strike
    with pose `burn` (sweep: `wand_sweep`) and nothing on the targets (the engine adds their burn); hand 1 must hold `weeder_wand`
    (warned). Warns: a target past 228 units, targets on both sides, a fall after the cut, a pole_hold without a catch_pole. SFX
    `flame-weeder-burst` at T, `fire-whoosh` per catch, a body drop at each fall, `catch-pole-snare` on a hold. Use open lanes
    (`choke: false`): the dead keep coming while the burnt ones stagger on.
  - **fight-level**: the weeder is the LONG-GUN tier (SKILLED 20 dead per shot, ≥ 0.45 s; the owner's cap for E038 is 40 per FIGHT
    passage — keep the count per passage by hand). Each target is a kill (COUNT); FAST spaces burn STRIKES (one burst's targets are
    one burst; a burn next to a hand kill keeps the hand spacing); the burner is the job's tool (no KIT flag; wand + another weapon
    is two weapons). A hand-written `flame_jet` of the hero + a dead's own `burn` count the same way (grouped by burst). `catch_pole`
    = melee tier, never a kill weapon; `pole_hold` is never counted.
  - **fight-tempo**: a burn is a blow at T and keeps the hero busy for its burst (START / GAP / WAIT read it); a burning dead is
    finished when it catches (no GAP / STALL / LATE over its 1–3 s burn); a dead burning from t ≤ 0.05 is no threat; a dead held in
    a `pole_hold` loop is no live threat while held; burns are never SLOWBLOW.
  - **fight-variety**: burn strikes are skipped for REPEAT / TOP / RUN (printed as "N burn strikes"); their falls count in FALLS at
    the fall time (the engine's `down` step, else the written `burn.style`, else one of the engine's varied falls).
  - **reach-check**: each burn target is measured at its catch time — the horizontal distance from the attacker's hand to the
    target's nearest body point ≤ 228 units × the attacker's scale, and in front of it (else "BEHIND"); the foot-line difference is
    printed, not judged (the engine aims wand_aim / _low / _up by the head). `wand_club` (any blow with a `weeder_wand` in hand) reaches
    40 units past the fist; a `pole_hold` is measured 0.25 s after the loop closes with an 86-unit tip at the neck.
  - Test: `episodes/H2-E038_farmer_zombie/h2/_demo/tools_burn_test.fight.json` → `tools_burn_test.json` (burn_t1 generated; burn_t2
    hand-written: wand_club, auto = burn, flame_jet + own `burn`, crowd `kill { burn }`; burn_t3 faults: out of reach, behind, FAST).


## Cleave — one stroke through two or three (H2-SP01 engine pass C, 2026-11-19)

"The blade takes two and three to a stroke" (SP01, every [FIGHT], SPECIAL level). Code: stage.js block `H2-SP01 engine pass C` (mount,
before every kit). Opt-in: a strike without `cleave` is unchanged.

```json
{ "t": 1.2, "strike": { "target": "z3", "cleave": ["z2", "z1"], "pose": "sword_cut_side", "wind": "sword_side_wind", "tempo": "fierce" } }
```
- `target` = the FARTHEST dead one in the sweep (the step-in puts the blade's tip on it); `cleave` = the nearer ones standing along the
  blade, in the order the blade passes them. Each is hit `cleaveGap` (0.05 s) after the one before — a few frames apart — with its own
  kill: weight kill, pt head, the dry dust puff (motion 13), and each a DIFFERENT fall from the blow's family (a side cut: spin / fold /
  back / crumple / knees — the stroke's own target gets one too unless `down` is written).
- The stroke is a normal strike: wind-up, swing, smear, ONE hit-stop on the attacker; it gets `vary: false, finisher: false, weight:
  "kill"` by default (the sweep stays a sweep).
- Blocking: a LEVEL cut at neck height — `sword_cut_side` (+ `sword_side_wind`). Stand the dead along the blade: feet at ≈ 36 / 50 / 64
  figure units from the attacker (fist 26 → tip 76 for the laser blade), a few px apart in depth (y ± 10–20) so they read as a bunch; the
  heads lean in onto the blade. reach-check measures each one with the whole blade (fist → tip) against its neck / head.
- White security robots in a cleave are cut (pass B): the stroke's own target by its `cut`, the others by `cleaveCut: [cut, …]` (default:
  chest, waist, head in turn — different falls).
- Gates (guide/fight-levels.md): fight-level COUNT counts every one, FAST sees one blow; fight-tempo finishes each at its contact;
  fight-variety counts one blow; validate warns on a cleave key that is not an actor / repeats the target / makes more than three.
- fight-gen beat: `{ "t": 0.9, "kind": "cleave", "n": 3 }` (or `targets: [keys]`, `pose`, `wind`, `gap`) — places 2–3 dead along the blade on
  the attacker's line, writes the strike; give that lane `"choke": false` (a choke queue makes each wait for the one ahead to drop). SPECIAL
  only (warns at other levels), a blade (laser_blade / sword) in hand 1. SFX `laser-blade-sweep`, `laser-blade-cut` (request them).
- Demo: `episodes/H2-SP01_machine_zombie/h2/_demo/sp01_C_gen.mjs` shots `C_cleave` (three dead), `C_cleave_robots` (two robots).

### Blade and rounds at a drone (H2-SP01 pass C)
- A `strike` whose `target` is a DRONE's id (an object, guide/robots.md "H2-SP01 drones"): no step-in, no hit on anyone; the drone is cut
  in two along the blade at the contact. `pose: "auto"` picks the cut for its height above the attacker's feet: > 122 units
  `sword_cut_rise` (+ `sword_low`; new pose, the rising cut overhead), 98–122 `sword_cut_over` (+ `sword_side_wind`; new, level over the
  head), 66–98 `sword_cut_side`, 40–66 `sword_mid`, lower `sword_cut_low`. The attacker turns to it. Place the hero so the drone's path
  crosses the blade at T (reach-check: "drone gap").
- A `gunfire` whose `target` / `targets` names a drone id: the rounds aim at the drone's live point (the shooter turns, the bore angle,
  the tracer); each round sparks and jolts it, the LAST round of its first run kills it (one shotgun shot = down; "two rifle rounds
  through its rotors" = `shots: [t, t + 0.25]`); `kill: false` = sparks only.

## Laser cut (motion 19, 2026-11-20)

Owner: "the laser blade cuts the dead apart very easily; at the cut a short flash of light, like burning, that goes out very quickly".
Code: stage.js block `motion 19 pass: laser cut` (mount chain after every kit + OBJ.__sp01Bpost wrapper + one body item on the victim;
objects `lcut19_piece`, `lcut19_fx`; falls `lc19_legs` / `lc19_legs2` / `lc19_legs3` / `lc19_slump`). Nothing changes below motion 19.
- **Gate**: h2/cast.json `motion >= 19` (h2-init writes it) OR the shot's `stage.motion >= 19`; the blow is a `strike` by an actor holding
  `laser_blade` at the contact; the target is not a white robot (those keep pass B's `cut`) nor an animal. Auto = the DEAD only, kill
  blows only. `strike.lcut: "<kind>"` forces a cut on any figure; `lcut: false` = the old kill (dust puff, fall). Cleave members are cut
  too (`cleaveLcut: kind | [kind, …]` per member, else each a different one of waist / diag / neck).
- **Kinds** (auto by the blow: side / back swing → `waist` or `diag`, varied so no two run; down chop → `diag`; rising / `cut_over` /
  `cut_rise` → `neck`; thrust → `chest`; `cut_low` → `waist`; a target already low / on the floor → `chest`):
  - `waist` — a level cut through the torso at the blade's height at the contact (kept in the lower half: spine 0.28–0.60);
  - `diag` — slanted 46° down away from the blade (shoulder to the far hip; centre 0.42–0.72 by the blade's height);
  - `neck` — the head comes off (arcs away, bounces, rolls, eyes shut), the body drops to its knees and folds over them;
  - `chest` — no split: the blade goes through, a white flash out of the back, a burnt hole that stays (dark, glowing rim cooling), a
    normal fall (motion 8 picks it);
  - `arm0` / `arm1` — NOT a kill: the arm drops off at the shoulder (a stub stays, glowing), the dead one keeps coming one-armed (a
    later blow kills it as usual). Write it on a `weight: "heavy"` strike (a kill weight is turned into heavy).
- **Cut apart** (bloodless — the laser cauterises: no blood, no innards): from the contact the body that is left is clipped along the cut
  (the line follows its spine as it falls; after waist / diag its arms are dropped, after neck it keeps them); the cut-off part is the
  victim's own figure at the contact pose, clipped to its side, falling rigidly: it slides off the cut (diag slides further down the slant),
  turns away from the blade, drops and lands ON the floor line beyond where the legs end up (never through the floor), a small bounce,
  then lies still. The legs fall `lc19_legs` (knees, tip back) / `lc19_legs2` (sit down hard) / `lc19_legs3` (stay kneeling), varied.
- **Glow**: the blade's path flashes white-hot along the cut for ≈ 2 frames (gone by 0.16 s), both cut edges glow white → orange → red
  → a dark seared line in ≈ 0.45 s, 3–6 embers, a thin smoke wisp off each edge for ≈ 1.4 s. No dust puff, no impact burst.
- **Easy cutting**: no hit-stop (attacker or victim), no recoil, no push before the split — the swing runs straight through; a cleave
  reads as one smooth sweep.
- Pieces stay where they land for the rest of the shot; a LATER shot shows them with the 19b remains below (actor `cut`, crowd
  `remains`). Crowd members killed by the blade are cut too (19b).
- **The blade meets the cut** (reach fix 2026-11-20): kills aim at the head, so the blade crossed the dead one at the jaw while the
  waist / diag / chest cut ran 8–15 units lower. Now the cut height follows the blade inside its band (waist 0.28–0.70, diag
  0.42–0.76, chest 0.45–0.80 of hip → neck; neck fixed), the wielder DIPS into the cut (a `bob` jolt peaking at the contact, ≤ 12
  units, none when the blade is > 20 units over the band: that is a miss to fix in the choreography), and an AUTO waist / diag cut
  whose blade is at the neck / head beyond the dip's reach becomes a neck cut. Only blade blows cut: a kick / elbow / knee by the
  wielder (a written pose without a sword frame) stays a plain blow.
- **reach-check** measures a laser cut (the victim's engine cut at that contact) with the WHOLE visible blade (3 units past the fist →
  its drawn end) against the engine's own cut line (its kind, from the joints snapped at the contact); the row prints
  `blade→<kind> cut`. A big gap with the target "above" = the blade passes over the head (aim lower: `sword_cut_side` / `sword_mid`,
  or `lcut: "neck"`); "beyond" by tens of units = the wielder faces away / stands too far.
- Gates: fight-level / fight-tempo / fight-variety / action-detail read the laser kills like any other (each kill has its own fall
  style). validate warns on an unknown `lcut` / `cleaveLcut` value and on `lcut` below motion 19.
- SFX to request: `laser-blade-cut` (the hiss-snap through), `laser-sizzle` (the edge cooling, ≈ 0.5 s), `laser-blade-sweep` (a cleave).
- Demo: `episodes/H2-SP01_machine_zombie/h2/_demo/m19_laser_gen.mjs` → `m19_laser_demo.json` (L_waist, L_diag, L_neck, L_chest,
  L_arm, L_cleave, L_fight, L_close, L_off = lcut false). Regress set `m19_check` (`regress.mjs compare --set m19_check`).
### Crowds and remains (19b, 2026-11-20)

Owner (SP01 upgrade): the crowd the blade kills is cut apart like the actors, and a body cut in one shot lies cut in the next. Code:
stage.js block `motion 19b pass: crowd laser cut + remains` (inside the motion 19 block; OBJ.__sp01Bpost wrapped after post19, the cut
members' crowd member hook, body items first on the figure; object `lcut19_rem`). Same gate (motion ≥ 19); a shot without a wielder
near a crowd kill and without `cut` / `remains` is untouched (`m19_check` identical).
- **Crowd kills (live)** — a plain crowd `kill` wave (no kit: not fire / train / trample / sink / shock / under / burn / arrow / crush /
  blast) whose member dies at t ≥ 0 is cut when:
  - the wave says so: `lcut: true | "waist" | "diag" | "neck" | "chest" | [kinds, …]` (a list = one per member in kill order;
    arm kinds are not crowd kills) or `by: "<actor key>"` (cut when that actor holds the laser_blade at the kill);
  - or by itself: a `laser_blade` wielder stands within reach of the member at its kill time (≤ 1.35 member heights across, ≤ 0.4 in
    depth) and no gun / turret object hunts that crowd (`crowd: …`). `lcut: false` on the wave or on the crowd = the old kill.
  - **Timing**: a cut member's kill snaps onto the wielder's blow there (a `strike` within 0.3 s = its contact; a sword cut pose step
    such as `sword_cut_side` / `sword_cut_down` / `sword_thrust` / `sword_cut_low` = its time + 0.03 s); members of one stroke follow
    35 ms apart, the way the blade sweeps. `sync: false` on the wave keeps the wave's own times.
  - **Kinds**: forced, else the blow (side → waist / diag, down → diag, rising / cut_over → neck, thrust → chest, cut_low → waist),
    one stroke's members each a different one (waist → diag → neck), else seeded waist / diag / neck never twice running. Falls as the
    actor cut (lc19_legs / legs2 / legs3, lc19_slump for neck, chest = the wave's fall + a burnt hole), piece, glow, embers, wisp, no
    dust puff. A crowd with `freeze` or `layer: "back"` is never cut.
  - Staging: write the waves at the swings (`at` = the blow, `dur` ≈ 0.1, `n` 1–3, `order: "near"`, `from` = the hero) — e.g. a swarm
    on the hero with a wave per swing, or a cleave = a strike on the front actor + a wave `{ at, dur: 0.12, n: 3, order: "near", by }`.
- **Remains (the already dead, a later shot)**:
  - actor `cut: "waist" | "diag" | "neck" | "chest" | "arm0" | "arm1" | "auto"` (or on its `down: { style, dur: 0, cut }`) on a
    body dead from t 0 (a `down` at t 0 with dur 0, or a `rest_*` / `lie*` pose) — validate warns otherwise;
  - crowd `remains: "laser" | true | { whole?: 0.2, kinds?: [..], smoulder?: s }` (or `cut: "mix" | "<kind>" | [kinds / "whole"]`)
    on the members dead from t 0 (kill waves at t ≤ 0, `lie` crowds — heaps, `rest: "mixed"` fields): a seeded mix ≈ waist 27 %,
    diag 20 %, neck 15 %, chest 10 %, arm 8 %, whole 20 %.
  - Drawn: the body as the engine lays it (heap rest, drape, lie pose), clipped along the cut (after waist / diag its arms go with the
    upper part); the cut-off part lies a short gap off the cut (≈ 11–19 units, a small turn; a head rolled 25–75°; an arm 7–13
    units off the shoulder); an upright upper part (a body dead kneeling / folded) is laid down flat beside it ON the body's floor
    line; never below the floor. Seared dark edges (no glow — it cooled long ago), chest = a dark burnt hole, the piece's eyes shut.
    `smoulder: s` on the actor / crowd = faint smoke off the edges, gone by s seconds into the shot (`true` = 5).
  - Continuity: the cut is seeded from the shot and body, not copied from the cut shot — write the same kind (`cut: "waist"` on the
    actor killed with `lcut: "waist"`) and place the body where the earlier shot left it.
- Gates: validate warns on a bad `lcut` / `by` / `remains` / `cut` value, on a crowd `remains` without dead-from-t-0 members, on an
  actor `cut` not dead from t 0, and on these fields below motion 19.
- Demo `episodes/H2-SP01_machine_zombie/h2/_demo/m19b_gen.mjs` → `m19b_demo.json` (R_swarm: 10 cut by auto waves; R_cleave: actor +
  3 crowd members in one stroke; R_after: the next shot — actor remains + a smouldering heap, Nine with a `body_add` loadout; R_field:
  30 bodies `remains: "laser"`; R_close: waist / diag / arm remains). Regress set `m19b_check`.
- **Loadout in upgraded shots only** (motion 21, SP01): a `loadout` body item in `h2/cast.json` draws at EVERY motion level (the
  body item is not gated; only the steps are) — it would change the rendered level-15 shots. Give Nine / Sara their slotted weapons
  per shot: actor `body_add: [{ type: "loadout", slots: [ … ] }]` (+ `body_hide` for an item it replaces) next to `stage.motion: 21`.

## Motion 18 B: crowd reactions, sink/swallow, crowd clumping (action-detail pass, 2026-11-19)

Owner after H2-E038: the dead in the path of a herd / a drain / a fire kept the same walk until they died; mass kills read sparse.
Code: `channel/h2/stage.js` block "motion 18 pass B" + one-line hooks in crowdState (`C._st18b`) and drawCrowd (`C._rx18`). Everything
is gated on motion 18 (`cast.json → motion: 18`, or `stage.motion: 18` on one shot); below it nothing changes. The sink / grain flow is
in set-pieces.md "Motion 18 B". Demo: `episodes/H2-E038_farmer_zombie/h2/_demo/m18B_gen.mjs` → `m18B_demo.json` (regress set `m18_B`).

**Automatic (nothing to write).** At motion 18 a zombie / living crowd with a kill wave whose CAUSE is known reacts as death comes at
it, member by member, staggered and varied — nobody keeps a plain walk:
- `kill: { trample: "<stampede id>" | "<animal crowd id>" }` — each member reacts when the herd's front is 7–15 m away: a startle (arms
  flung up, head back), then it freezes for a beat, turns and runs ahead of the herd (mostly along the herd's run: the barriers stay
  between them), stumbles and crawls, or just turns to face it. The trample contact is computed on the displaced member (it can be
  caught a little later; one standing clear of the herd's `width` lives).
- `kill: { sink: "<grain_funnel id>" … }` — when the funnel under them opens: a startle, freeze, scramble a metre up the slope, crawl,
  claw upward, reach at the next one; then the funnel drags them (set-pieces.md). Members the funnel does NOT take (`frac` < 1 /
  `reach`) slide down toward it, dig in and scrabble (clawing up the slope) or sit back and claw, crawl away — they live.
- `kill: { fire: "<fuel_sheet / path_fire id>" }` (+ `burn`) — when the fire front is 3.5–8.5 m off: freeze, run away from it,
  stumble, push the one in front.
- `react: false` on the crowd = no automatic reactions.

**Crowd `react` (planner steering, any crowd at motion 18):**
`react: { at?, from?: [x, y] | "<object id>" (stampede, grain_funnel, fuel_sheet, path_fire) | "<actor key>", cause?: "trample" | "sink" |
"fire" | "drain" | "point", mix?: { turn, freeze, flee, stumble, crawl, climb, push, pile, reach, slide } (weights), spread? (s, 0.5),
away?: "up" | "down" | "left" | "right" | [x, y], dist? (m), speed? (m/s), pile?: [x, y], target?: "<actor key>" | [x, y], share?
(0..1, 1), carry?: bool }`
- `at` = when it starts (+ each member a random 0…`spread` s; a static `from` adds 0.03 s per metre: the ones nearest react first).
  Without `at` the onset comes from the cause (above). `from` = the threat: members turn to it and run AWAY from it; `away` overrides
  the flight direction (`"up"` = up the screen: up a pile / away from the camera).
- Kinds (each member draws one by the `mix` weights): **turn** (startle, faces the threat, a small step back, zombies reach at it,
  the living hold their hands up), **freeze** (stock-still, trembling, 0.3–0.85 s, then flees), **flee** (runs `dist` m at `speed`,
  arms flailing or pumping, depth runs when the way is up / down the screen; then stands trembling — the living with their hands at
  their faces), **stumble** (runs, trips forward, crawls on), **crawl** (drops and crawls away), **climb** (clambers away on all fours,
  bobbing up as if over the fallen), **push** (shoves the one in front, leaning in), **pile** (runs to `pile` — a rim, a gate, a
  barrier — and packs there: a third climb on top of the others, the rest crushed and straining), **reach** (leans and reaches at
  `target` / the threat), **slide** (slid down toward the threat — grain, mud, a drain — then digs in and scrabbles back).
- Defaults per cause (subtle): trample `turn 2 · freeze 2.5 · flee 3 · stumble 2 · climb .6 · push .6`, sink `turn 2 · freeze 2 · flee 2 ·
  crawl 1 · climb 1.2 · reach .8`, fire `turn 1 · freeze 1.5 · flee 4 · stumble 2 · push 1`, drain `stumble 2 · slide 3 · flee 2 · freeze
  1 · climb 1`; `dist` trample 1.8 m, sink 0.9, fire 2.6, drain 1.2, point 2.2 (the living × 2.5).
- `carry: true` keeps the crowd's own movement under the reaction (cause `"drain"` does it by default: the dead carried down a sinking
  pile while they stagger). Otherwise the member leaves its walk where the reaction starts.
- The reacting member stays on its ground: its feet keep inside the crowd's `area` band (+ 0.6 m of depth) — it never runs up over
  a ridge into the wall. Kills, trample contact, sink slides and `look` all see where it really is (crowdState hook).
- Recipes: the dead in the avenue as the herd comes = nothing to write (the trample wave); the dead on the sinking pile (before the
  funnels) = `react: { at, cause: "drain", away: "up", mix: { stumble: 2, slide: 3, flee: 2, freeze: 1, climb: 1 } }` + `grain_flow`;
  a living crowd panicking at a fire = `react: { at, from: [fire x, y], mix: { freeze: 1, flee: 3, stumble: 1, push: 1 } }`; the dead
  bunching at the gate the herd pins them on = `react: { from: "<stampede>", mix: { pile: 3, push: 1, climb: 1 }, pile: [gate x, y] }`;
  the dead reaching at the hero on the catwalk = `react: { at, target: "you", mix: { reach: 3, climb: 1 } }`.

**Crowd clumping + gait variety (automatic at motion 18).** A crowd of ≥ 8 (not animals) is laid out in uneven CLUMPS with gaps and a
few stragglers (never the evenly spread grid), speeds vary ±25 %, the front of a moving crowd pushes ahead (faster, leaning in, arms
clawing forward), the rear lags and looks up; the dead walk as lurchers, limpers, slope climbers (on all fours up a pile), one arm
hanging, heads lolled; back-view walkers sway and reach up. `clump: false` keeps the old layout; `clump: { size? (6 members per clump,
bigger for big crowds), tight? (0.2), loose? (0.14 stragglers), speed? (0.25) }` tunes it. Same seed + area + plate = the same clumps in
every shot (continuity across cuts). 400 members render (cost: the layout at mount; per frame one pose tweak).

## action-detail gate (owner 2026-11-19)
2026-11-22 (motion 32–36 kits): an extinguisher jet (`ext_blast` following an actor) is a beat every 0.4 s of each spray (no IDLE while
spraying, it counts for DENSITY); `slam`, `fend` / `pin` / `trip` / `takedown` / `clinch` are blows; the one a blow is aimed at with a
`defend` makes a move. fight-tempo the same, and: the LIVING who fight the hero (a gunman firing at him, an opponent striking him) are
threats (a knockout / surrender / wound / disarm puts them out), STALL counts only blows at the dead, and `cower` / `duck_slip` / `peek`
count as cover for SITDUCK.

Owner after H2-E038: "the mass-kill and fight scenes should be done in more detail, more exact — right now they look quite sparse".
`node pipeline/h2/action-detail.mjs <ep dir> [--part N | --file h2/parts/_fight_F08.json | --shots a,b | --from id --to id] [--all]
[--verbose] [--json out.json]` runs the engine every 0.1 s of the action shots (strikes, combos, gunfire, burns, crowd kills / swarms /
sinks, actor down / kill / grab, mass-kill objects; plus every shot of their scenes and the scene right after a mass kill; `--file`
/ `--shots` check every shot they name) and reads what is DRAWN: figures (upright / lying, joints, size on screen), the camera frame,
cut-outs, fog / smoke / dust over the figures, the stampede herd, the crowd kill events. One line per problem: shot · mm:ss · code.
Fight agents run it on their fragment before handing back; reviewers run it on the part. It sits next to fight-tempo / fight-variety
/ fight-level / threat-check (those read the plan; this one reads the frame).

| code | what it measures | fix |
|---|---|---|
| IDLE | an upright figure that carries the action holds still (root, head, hip, hands, feet inside 2.5 % of its height) > 0.8 s while a live dead one is on screen — the hero with a dead one ≤ 12 m, an ally fighting hand to hand or with a dead one ≤ 3 m, a dead one killed in the shot (waiting for its blow) or ≤ 3 m from a living one, a crowd being killed / ≤ 6 m from the hero when ≥ 50 % of it stands still. An aim / guard pose may hold 1.2 s; its own blow / round breaks the run; bang / still / lie / sit crowds and held poses (z_bang, reach_up, rest_*) are skipped | give every held figure a beat: a step, a look-back, a reload, a breath-heavy pose change, a flinch; the dead keep coming (go / lunge), a crowd being killed surges, shoves, climbs over the fallen |
| AFTER | after a mass kill (the shots after its last contact, and the next scene) the hero / allies frozen > 2 s — the owner's "the end in the hall is figures standing still" (H2-E038 15:58–16:22). Fires on most quiet shots today because held figures do not move at all (idle life < 1 % of the height): read it as a list of shots to give acting, not as a fault of the plan | small acting: look round, breathe, wipe, sag, sit down, a hand on the wound, a turn to the door |
| OFFSCREEN | the share of the shot's kills whose contact READS < 60 %: the victim off the camera frame, behind a cut-out, under 3 % of the frame height, under the stampede herd, fogged (< 35 % shows), killed at the cut (contact before the first frame), a trample kill with no animal on it; it must read in ≥ 40 % of the 0.5 s from the contact. Bodies laid down at frame 0 (kill `fall` ≤ 0.1) or killed before the shot are bodies, not kills. Across cuts: a dead actor up at the end of shot N lies dead at the start of N+1 with no kill, or a shot opens on ≥ 6 more bodies than 1.5 × what the scene has shown | frame the victims at the contact, start the shot before the contact, keep the herd / wall off the blow, show the kill instead of cutting to the bodies |
| DENSITY | shot: action beats (strike, combo hit, round, kill, dodge / roll, go under threat, grab / lunge) smoothed over 0.5 s fall under the level's minimum (ELITE 1 / 0.6 s, SKILLED 1 / 0.8 s, ORDINARY 1 / 1.1 s) for > 1.5 s while the dead are engaged (≤ 15 m of a living figure; shots with ≥ 3 blows / rounds / kills). Scene: blows / rounds / kills per engaged second (≥ 10 s) under 1 / (2.5 × that interval) | more blows and kills, shorter holds; the dead arrive sooner; split a long approach off as a build-up shot |
| SAMEDEATH | a scene (≥ 10 deaths) where > 40 % fall the same way, or end in one rest pose with one facing | strike `down` / fall styles, crowd kill `style: "mix"`, `rest: "mixed"`, vary the facings |
| GRID | ≥ 6 bodies at rest in a frame: ≥ 70 % head the same side with regular spacing (nearest-neighbour CV < 0.3), ≥ 60 % of ≥ 12 bodies the very same shape ("identical bodies"), or in a mass kill ≥ 10 bodies of which < 15 % touch another at the same depth (no heaps) | scatter, overlap, pile them where the killing was densest; mixed rest shapes |
| HERO | a mass-kill scene (≥ 12 deaths) whose hero is in no contact shot, or under 4 % of the frame height in all of them (wides are fine when he reads) | one contact shot with the hero in it (his action causing it, his reaction) |
| PHASES | a mass-kill scene with < 2 shots of readable kill contact, or no aftermath shot (bodies / the hero) after the last contact | build-up → contact (≥ 2 shots) → peak → aftermath |
| FOG / DARK | the main figures (hero + the shot's fighters / victims) show through fog_bank layers / smoke / dust at < 40 % for ≥ 40 % of the shot (≥ 1.2 s); a dark stage tint ≥ 0.6 | fewer / thinner fog layers in front of the fight (`z` lines behind the figures), lower `density`, lift it (`until`) for the blows |

`--verbose` prints per shot: level, beats (rate, longest low stretch), kills (readable), hero size, bodies first → last frame, the body
layout numbers (head side, same shape, Clark–Evans, straight, CV, touch), fog minimum; per mass-kill scene its phases; per scene the
contact rate. Calibration 2026-11-19: H2-E038 P5 / P8 / F08 (the owner's notes all show) against H2-E036 (the SWAT fights he liked).

## Missed blows that ring (H2-E016 engine pass A, 2026-11-20)

`strike { …, miss: true | "ring" | { ring?: true, along?, size?, short? (14) } }` on a living fighter (the robot kit's own `miss` is
unchanged): the blow is swung and MISSES — no hit, no hit-stop, never varied, never set up by a finisher, the ORDINARY body carried on past
it (motion 10's `_miss`); `step: false` unless written, and he swings from `short` units too far back (slides back 0.34 s before the
contact, in again after it) so the end stops short of the head. `"ring"` = the blow rings off stone / a rail / a door frame: a short spark
burst (`clash`) at the weapon's end at the contact (`along` = the weapon's len). Put the stone / rail / frame where the end stops. The dead
one keeps coming; the next blow (the kill) steps in. reach-check skips misses; fight-level counts no kill; fight-tempo counts the blow.

**fight-gen** (H2-E016 A): `miss_ring { target?, ring?: false }` (the miss above; SFX `melee-miss-ring`), `second_blow { target? }` (an
auto KILL on the same dead one — default: this attacker's last target; never set up again: the miss was the set-up), `drag_free { by,
target (a living actor of the fight), to, at? ("collar"), dur? }` (an ally pulls someone out from under / away: step `drag { …, alive:
true }`). With a baton / bar / bat in hand 1, `stab_up` = `supine_swing` (fight-matrix.md "H2-E016"); with a bar of len ≥ 55 in hand 1,
`chop_down` = `tbar_ground`. Test: `episodes/H2-E016_lawyer_zombie/h2/_demo/tools_e016_test.fight.json` → `tools_e016_test.json`
(fight-level, fight-tempo, fight-variety, reach-check clean).

## Dragged under (motion 30, 2026-11-22)

H2-E018 v12 E4 (p01 sh_s1_024: the helpers grabbed by Pryce / the bandaged kids fell and lay in the open). A victim of the dead is
pulled DOWN INTO THE CROWD — no gore, nothing left lying in the open. Gated: `h2/cast.json motion ≥ 30` or the shot's `stage.motion ≥ 30`
(else the fields are ignored with a warning). Demo: `episodes/H2-E018_teacher_zombie/h2/_demo/e4_drag_under.json`.
- **Actor victim** — a step on the VICTIM at the moment the dead have hold of it:
  `{ t, drag_under: "<attacker key>" | { by: key | [keys], dur? (0.9), cover?: [keys], sink? (0), edge? ("crowd"), reach? (true) } }`.
  The engine writes the rest: the victim is yanked toward them (`m30_yanked`), buckles (`m30_buckle`), ends on its knees with one hand
  reaching up (`m30_under`; `reach: false` = `m30_under_low`) while a `sink` cut with the ragged crowd edge rises over it (gone by
  t + dur, then `hide`). Each attacker grips its shoulders (unless it already does), steps in over it (a little nearer the camera) and
  bends over it (`z_crouch_over`, tearing). Each `cover` actor (any key — another dead one, a panicking extra) runs onto the heap in
  front of the spot and bends over too. The victim's / attackers' / cover actors' `go` steps after t are dropped (nobody runs off from
  under the pile) and the victim's poses inside the window are replaced. Do not write the victim's own fall / lie steps.
  `sink: 0.3` (≤ 0.6) = attackers + cover also go that far down into the crush — ONLY inside a packed crowd: in open ground a cut-off
  body reads as sinking into the asphalt.
- **Crowd victims** — a crowd kill wave `drag: true | { dur? (0.7), edge? }`: the members it takes drop to their knees and sink below
  the crowd line (no dust puff, no body left). Pair it with dead on them (a zombie crowd `swarm`, actors) so the eye has a cause.
- Staging: stick figures do not occlude, so the vanish reads from the HEAP — 1 attacker + 1–2 cover bent over the same spot, and a packed
  crowd around it (keep that crowd `freeze` / `push` there, not all `flee`: an emptied yard leaves the heap alone in the open). The `% CAST`
  count still applies to cover actors (use dead already in the scene). Limits: no crowd member is steered onto the heap (only actors);
  a crowd `sink` on the same crowd overrides the per-member drag cut.

## H2-E040 items: machine guns on the walls and the kill lane (engine pass A, 2026-11-25)
Code `channel/h2/src/stage/99t_e040a_wall.js`; no motion level. Demo `episodes/H2-E040_navy-seal_citadel_zombie/h2/_engine_A/e040A_demo.json`
(`W_mg`, `W_lane`).
- **`mg_post`** `{ type: "mg_post", id, x, y (the tripod's foot), s?, aim?: [x, y] | [[t, [x, y]]], ring?: true | { r? (m, 1.4), open?, h? (m,
  0.6), color? } (a sandbag pit round it: a far half behind the gunner, a near half in front), fire?: [[t0, t1]], rate? (rounds/s, 11), tracer?
  (every 4th), dry?: t (the belt runs out: the click, it stops), feed?: [[t, dur? (1.6)]] (a new belt: silent while fed; firing again after),
  kill?: true | [crowd index…], killRate? (0.45), spread? (px, 60), impacts?: true, z? }` — a belt-fed gun on a tripod (the belt hanging from the
  box, brass flicking, a muzzle flash, kick), tracers to dust kicks round the aim point. Seat `gunner` (actor `ride: "<id>", seat: "gunner"`:
  kneeling behind it). The feed's hands = the gunner's `mg_feed` pose on the `feed` window.
- **`lane_fire`** `{ type: "lane_fire", guns: [{ from: [x, y] (the muzzle; off the frame = from behind / above the camera: the tracers come
  over the lens, thick near it) | post: "<mg_post id>", walk?: [[t, [x, y]]] (the aim point walked by the radio call), aim?, fire?: [[t0, t1]],
  rate?, dry?, feed?, spread?, color?, width? (px, 7) }], kill?: true | [crowd index…] (rounds drop the members nearest their impacts: kill waves
  written for you, ≈ `killRate` per round), killRate? (0.45), impacts?: true }` — Day 30: every gun on the inner wall and both towers into the
  lane = 3–5 guns with `from` below / above the frame, `walk` keys at the radio lines ("Left tower, far end. Cruz, the middle."), one `dry` + a
  `feed` (the middle surges: a crowd phase `move` faster there), the front rows fall in rows (motion-18 heaps pile in the lane). Mounted MGs
  are unlimited (fight-levels.md) but they run dry: write the `dry`.
- Foley: bursts (`mg-burst`, a cue per 2.4 s of fire, quieter for off-frame guns), `gun-dry`, `belt-feed` (foley.md "H2-E040").

## H2-E018 v13 small fight fixes (2026-11-23)

Engine `channel/h2/src/stage/99i_e018_fightfix.js`; each one only touches a case that was drawn wrong, at cast / shot motion ≥ 36 (the
level H2-E018 is built at) or with the shot's `stage.fix18: true` (an older episode's shot opting in) — below that, as rendered. Demo `v13f_small`, `v13f_ontop`
in `episodes/H2-E018_teacher_zombie/h2/_demo/v13f_fight.json`.
- **A tiny `go` in a wind-up** (< 20 px, no `face` written) that left the striker facing AWAY from the target at the contact (it started
  after the blow's turn to the target: "a 3 px step right flips the facing of a fighter about to strike left") keeps facing the target
  (a small step back / sideways). A go that turns him earlier, with the blow's own turn after it, is unchanged.
- **A blow at a dead one in `z_on_top`** (crouched over someone) is a standing blow placed from the attacker's own side (`ground: false`):
  never the floor step-in's walk round to the "head end", across the body under it. Its head is low (≈ −40): the matrix picks a low blow.
- **`look_far` through a walk:** a `go` while `look_far` (or `{ arms: "look_far" }`) is held keeps the shading hand up for the walk
  (an arm-1 layer; an actor with an `arm1` layer of its own keeps it as written).
- Pin hold / fork fend: guide/fight-variety.md "Motion 26"; bayonet thrusts: guide/fight-matrix.md "Bayonet thrusts"; occluder jolts:
  guide/set-pieces.md "Occluder jolts".

## Gate fixers (gate-fix pass 2026-12-03)

**Gate lean (owner 2026-12-08, `docs/gate-lean.md`):** `part-gates --fix` now runs only the breakage fixers (unpop · unthrough · unjig ·
unjump). unread · unslow · unidle · untempo · unreach run only with `--fix-all` (or `--strict --fix`), on the owner's word: the blind A/B
found them neutral or harmful (E045 sh_s3_053: unreach's 0.2 s step walked Tobias into the dead; p08 sh_s8_034: unidle's brace became a
combat crouch during a calm line). The descriptions below stay for those runs.

Fight agents ran the gates a median 21 times each, hand-editing mechanical rows (reach-check alone failed 398 runs in 12 days → unreach). `node pipeline/h2/part-gates.mjs <ep> (--part N | --file h2/parts/<frag>.json) --fix`
runs the fixers ONCE with `--write` on that target, then every active gate again (a fix can break a clean one). Each fixer also runs alone
(`<ep dir> (--part N | --parts N,M | --file f) [--write] [--json out]`, no `--write` = the list; last line `<name> · <target> · fixed K / found M (left: L)`;
every fix is measured in the engine and kept only when its row is gone and nothing new appears; backups in `h2/parts/_bak/`, which join-parts skips):
- **Fused takes (H2-E043 pass D, 2026-12-04):** since the gates see the build (fuse), fight-read names the SHOT a row's moment falls in
  (`takeIdAt`; `t` = video time, the message adds `[take clock; <shot> own clock N s]`) and reads a take when any of its shots is asked
  (`--shots` / a fragment of followers). unread / unslow map the row to that shot's own clock (t − its start) and never write a step before 0 or
  past its end (unread: refused as "a step outside the shot's own clock"); unpop refuses an edit outside the row's shot (the add's take time −
  the shot's offset). unjig / unidle / unthrough read the part files as written (no fused clock). Before, unread wrote t 28.15 into the 3.45 s
  sh_s1_002_1 (E043).
- **unread.mjs** (fight-read OVERLAP / SKATE / FLIP / RUSH; `--codes`): SKATE — the held pose comes off the go, a gait with no cycle walks, a blow's
  step-in slide becomes a short walk / run to the contact spot; RUSH — the go's `dur` grows to ≤ 2.6 heights / s (it starts earlier when a blow fixes
  the arrival); FLIP — carry's glide-in is written with the kept facing, or the in-between face steps hold it; OVERLAP — the less busy figure moves
  0.25 × its height inside the walk area. Checked with fight-read, reach-check, carry, action-detail and injury-check. Left for hand: blows in the first
  0.4 s of a carried shot with a long step-in, cart / carry-driven runs.
- **unidle.mjs** (action-detail IDLE): a living figure waiting at a distance gets one `brace` (≤ 4 s, centred on a longer wait; breathing only from
  motion 23); a dead one at arm's reach cycles `z_strain` and returns to its pose before its next step / the blow at it; a still `idle` crowd gets
  `restless`. Never moves a time or a spot. Left for hand: a dead one within 1.5 m on the same floor (needs a blow, shove or dodge), seated / slumped
  figures, moving crowds, waits over ≈ 5.4 s. action-detail (same pass): `seated` crowds are exempt and BRACE_NEAR counts only the dead on the
  figure's own floor (foot lines within 0.35 × height — the dead on a deck below no longer cancel a brace).
- **unreach.mjs** (reach-check: blows out of reach, 2026-12-04): reads reach-check's own rows (`reach-check --json out`: the contact frame's
  dx / dy, feet, scale) and tries, smallest first: `vary: false` on the written strike when the engine's variant (`pose~u6`) misses → the
  attacker's last `go` before the blow lands dx further / nearer (its `to` only) → a short `walk` / `walk_back` step before the wind-up
  (`face` kept) → its start `x` → a held spot (`step: false` + the attacker placed by the contact frame: the engine's step-in never steps
  back, and re-picks the blow at the new distance, so a small scan both ways) → the dead target's `go` / start. A target on another foot
  line also gets its y (same ground line). Never outside the walk area / across a plates_meta obstacle, never a take, never "you" as the
  moved target. Every candidate is measured as a copy of the shot (`stage.vseed` = its id) in one reach-check run per round; kept only when
  its row is gone and no other blow of the shot misses (a ≥ 15 % nearer one is taken tentatively, ≤ 3 in a chain); then fight-read, carry,
  action-detail, threat-check, fight-variety, fight-tempo before → after (a new row reverts that shot, bans the edit, one more try). Backup
  `_bak_unreach_<file>` beside it. Left for hand: gunfire bores, STANDS ON THE BODY, blows whose struck point is far above / below the
  blow (`swing_low` at a standing head, a kick at a crouched chest: the dead one's pose or the blow's `pt` is wrong), engine-added blows.
  E043 test: F11 10 → 2, F12 4 → 1 (the gun row), an old F06 12 → 9, no other gate changed. reach-check rows carry no ALL-CAPS code.
- **untempo.mjs** (fight-tempo LATE / START / GAP, 2026-12-04; `--codes`): rows from fight-tempo itself (`--file <doc> --json`); edits the HERO
  only, never moves a written time / spot / blow. START → one `brace` from max(0, first action − 4 s) up to his first action (no action at all:
  4 s from 0); GAP → a `brace` over the gap (≤ 4 s, a longer one centred; to the cut when threats are left), or his brace just before / after it
  widened when the union fits 4 s. LATE → his first action starts in the shot: a motion-26 `fend` (push 10: no kill, no knock-down) 0.12 s after a
  closing dead one arrives in reach on his ground line; arriving only at the cut → its last run starts earlier (same spot, same dur) when nothing
  of its own is in the way; stopping short (≤ 3.2 heights, plates_meta `ground`) → he steps in (walk / run to 0.55 heights off it on its ground
  line, ending as it arrives) and fends; the START / GAP rows the new fight brings are braced in the same run (the shot goes back to its original
  if one is left). A rider braces in his held pose (written into the brace). Verified per shot: fight-tempo + action-detail (a brace with the hero
  still IDLE in it = a dead one within 1.5 m → reverted), a LATE fix also reach-check, fight-read --check + carry --check (shot + next) and
  fight-variety. Left for hand: a hero seated / down / gripping an object (pumping, hauling — work, often a waiver), the dead beyond 3.2 heights
  or arriving with < 0.9 s left, a hero already moving at the contact, motion < 26, a brace that does not count (dead at arm's reach).
- Generator → JSON is ONE way: block the fight in `h2/fights/<ID>_gen.mjs`, then `--fix` writes `_fight_<ID>.json`, and every later change
  is an Edit on the JSON — `fight-kit` refuses (exit 3) to re-run a generator over a fragment changed since it wrote it (sha in
  `h2/fights/<ID>.gen_sha`); a real re-block = `node …_gen.mjs --reblock`, then `--fix` again (FIGHT_BRIEF step 5).
- unslow.mjs (SLOW), unjig.mjs (JITTER), unpop.mjs (POPIN / VANISH) now take `--file` too. unthrough.mjs (cross-check THROUGH): `guide/climbing.md`.
- **unjump.mjs** (carry JUMP, 2026-12-04; FIXERS entry `{ name: "unjump", gate: "carry", codes: ["JUMP"] }`): carry keeps the measured seam on each
  JUMP item (`jump.moves` prev / seam / raw, `jump.late`, `jump.intr` + `jump.keep`); per boundary in time order, per figure: **start** — the next
  shot's `x` / `y` moved by the drawn offset to where the previous shot leaves it (x only on a `ground`); **end** — when the next shot pins the
  figure from t 0 (a door action, a seat, a step-in) or it must act within 1.2 s, the previous shot's LAST go (only looks / faces / poses / breath /
  talk after it) is re-aimed by the same offset, else a short walk (1.3 heights / s, a run over 2.4) is added in a quiet tail; **keep** — a figure
  "left out of this shot, but standing in its framing" is written into the shot where it stood (pose, props; a living one looks at the nearest
  figure, a body stays down) unless it is a live dead one, the shot is `close`, or it would stand on one of the shot's own figures; **vehicle
  start** — a rider on the same vehicle in the same seat on both sides: the vehicle's plain `x` / `y` start moves by the rider's offset. Each trial
  re-checks the scene (pop-lib checkPlan: fuse + carry) and is kept only when the figure left the row and nothing new appears, then reach-check, fight-variety
  and fight-read run on the edited shot (no new row); a moved spot never leaves the walk box (plain floor) or crosses a measured obstacle it did
  not cross before; a row that stays a cut keeps none of its figure fixes. Cap 1.5 × the figure's height. Left for hand: seat swaps, a path
  vehicle, a change of `ground`, a live dead one left out in the framing, a busy end of the previous shot, a pinned spot off the walk area, a
  start that a blow / facing depends on (reach-check / FLIP).
  Same pass: fuse-takes no longer doubles an event written on both shots of a take (a vehicle `jump` spanning the cut — H2-E042 sh_s1_062).
- Known engine bug (open): unpop's `enter: { from: "crowd" }` hand-off can crash `drawHit` (stage.js) in a later frame — the re-run gates show it as a crash.

## H2-E043 pass A — the thrown rope loop (2026-12-04, no motion level, opt-in)
- **Actor step `rope_throw`** `{ target, at?: "ankles" | "gun" | "wrist" | "neck", flight? (0.5), yank? (s after the step; default release + flight +
  0.35), result?: "trip" | "disarm", to?: [x, y] (where a wrenched gun lands), fire?: true, color? }` — the thrower winds up and throws
  (`throw_wind` / `throw_release` / `reach_forward` / `lean_pull` written unless it has poses there), the loop flies spinning and closes on the point,
  the line stays in the hand (sagging, taut on the yank). `trip` = the target's feet yanked out (`down: back` + a slide toward the thrower: a dead
  one is down, not killed — finish it with a head blow); `disarm` = the arms flung up, the gun torn out (prop → null), flying to `to` (default at
  the thrower's feet) and lying there; `fire` = it goes off at the sky on the yank. Foley `swish-heavy`, `rs-rope-creak`, `body-drop-floor`,
  `fall-metal`, `gun-shotgun`. `{ "t": 0.6, "rope_throw": { "target": "g1", "result": "disarm", "fire": true } }`.
- The `marlinspike` (cast-items.md "H2-E043 pass A") fights as the spike family.

## H2-E045 pass A — bites, drag back (2026-12-05, no motion level, opt-in)
Module `channel/h2/src/stage/99zu_e045a_1rite.js`. Cartoon: no blood, a dust puff at the tear.
- step on a DEAD actor `bite: { target, at?: "hand" | "forearm" | "neck" | "shoulder" | "face" (hand), dur? (0.8), tear?: t, arm? (1) }` — the
  head locks on the body point (hand / forearm: the pair meet halfway, the victim's arm pulled to the teeth, the dead's hands grab it; neck:
  the victim's hands push the head off), chewing judder; at `tear` (else t + dur) the victim tears free: dust puff, victim pose `clutch_arm` for
  0.9 s, the dead jerks back. Foley `e45-bite`. Place them within ≈ 0.35 heights. `{ "t": 0.5, "bite": { "target": "v1", "at": "hand", "tear": 1.7 } }`.
- step on a DEAD actor `drag_back: { target, at?: "ankle" | "leg" | "collar" (ankle), to: [x, y], dur? (2) }` = the close-quarters floor
  `drag { alive: true, lie: true }` done by the dead: grips at t + 0.3, walks backward to `to`; the lying victim slides, both arms clawing past
  the head in turn. Lay the victim FEET toward `to` (a lying figure's head points to −face: victim `face` = sign(to.x − its x)), else
  `H2Stage.E045A.warn(S)` lists it. `{ "t": 0.6, "drag_back": { "target": "v3", "to": [1060, 900], "dur": 2.4 } }`.
- `processional_cross` fights as the staff family, `ice_axe` as the bar family (cast-items.md "H2-E045 pass A"); any matrix blade can be
  `wrapped`.

## H2-E044 pass A — planted ranging pole, belted cab zombie, mattress drill, shaft tumbles (2026-12-06, no motion level, opt-in)
Modules `channel/h2/src/rig/99zv_e044a_rig.js`, `channel/h2/src/stage/99zv_e044a_steps.js`.
- **Step `plant_brace`** `"{target}" | { target, butt?: [dx, dy] | [wx, wy], worldButt?: bool, catchAt?: t, hold? (1.05), finish?: "heave" | "ally" | false, dropPole?: bool, dropTo?: [x, y] }` — bearer plants the `ranging_pole` butt firmly against a bench leg / bunk post (`butt` in figure units default `[-18, -2]`, or stage px when `worldButt: true` / `|x| > 140`) and crouches (`plant_brace44`). The charging dead one runs onto the angled steel point at `catchAt` (dust burst, foley `pole-shove`) and is held snapping ~1 m from the bearer's face (`z_plant_caught44`) until `endT`: `finish: "heave"` heaves upward into the head (`pole_rise` kill, optional `dropPole: true` clatters the pole down via `v13_drop`); `finish: "ally"` holds it pinned until an ally's kill blow lands. `{ "t": 0.25, "plant_brace": { "target": "z1", "catchAt": 0.85, "finish": "heave", "dropPole": true } }`.
- **Pose / Cycle `z_seat_claw`** — belted dead cab driver straining and clawing forward in a seat (`BODY.cab_belt` diagonal + lap strap attached automatically). Any lethal strike (`weight: "kill"`) on a `z_seat_claw` actor slumps it dead in the seat (`sit_slump`, eyes closed, belt retained) instead of knocking it onto the floor.
- **OBJ `mattress_roll`** `{ id?, x, y, s?, face? (1 | -1), color? ("#6d767e"), stripe?, strap?, hits?: [t…] }` — upright strapped shelter mattress with chalked X target for weapon drills; jolts, indents, rocks, puffs dust and cues `bale-thud` foley on each `hits` timestamp (plus nearby targetless strikes).
- **`tumble` key `endOverEnd: true`** `{ endOverEnd: true, to?: [x, y], across?: "<actor>", dur? (1.15), spins? (2), bounce? (14), dead?: bool }` — splayed ragdoll head-over-heels shaft tumble (`tumble_flail44`) with stair-bounce arcs and dust puffs; `across: "sully"` lands the body across that survivor's lower legs.
- New matrix weapons: `ranging_pole` (`pole` 105 / `short: true` 68), `pickaxe` (`sledge` 44), `felling_axe` (`bar` 36), `bread_knife` (`knife` 19) — see `cast-items.md` "H2-E044 pass A".
