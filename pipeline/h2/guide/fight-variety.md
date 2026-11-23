# H2 guide module — fight-variety

Motion 8 (`h2/cast.json → motion: 8`, written by `h2-init` since 2026-11-07): a fight that keeps killing the dead never repeats one
blow or one fall. The engine varies what the plan writes, deterministically (the same shot always renders the same), and
`fight-variety.mjs` measures it. Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → `pipeline/h2/ENGINE_INDEX.md`;
blows by weapon and height: `fight-matrix.md`; floor fights: `ground-fights.md`).

_From: owner 2026-11-07 ("scenes that keep killing zombies repeat one pose over and over"). Measured then: E028 85 % of the blows
the same as the one before (bar_swing 73 %), E027 63 %, 97 % of E028's kills falling `back`._

## What the engine does (nothing to write)

1. **The blow** — every head blow of a weapon family has variants of the same height and KIND (`down` from above, `side` swing /
   hook, `back` backhand, `thrust`, `up` rising): `H2.MATRIX.VARIANTS`. A strike from a family (`bar_swing`, `blade_thrust_r`,
   `gun_club`, `roundhouse` …) at a dead one, or `pose: "auto"`, takes one of them — never the blow this actor used last in the
   shot, one that flows on from it weighs more (a forehand into a backhand, a chop into a thrust), the written one a little more.
   A written blow keeps its contact: the attacker is placed as for the written blow, then eased across (≤ 16 units) so the
   variant's contact point lands where the written one's did (none fits → the written blow). The knees take height differences.
   Not swapped: duels with the living (a sword fight with a person), `clash` (blade on blade), `combo`, `ground`; CQB knives only
   between blows of the same blade point. **Restyled instead** — a written sword blow (its kit stages the fight), a duel / clash blow
   (the parry stays timed to the same contact), or any blow with no other variant that fits, used again right after itself (and the first sword blow of a shot, 3 in 4, so neighbouring shots differ): the same blow
   from another stance (`<blow>~s1` deep lunge / `~s2` weight back / `~s3` stepping through — the feet move, the arms and the
   weapon at the contact do not) and, for a sword, another wind-up (high / drawn to the side / low): a new arc into the very same
   contact. Never a kick (its legs are the blow). `vary: false` on a strike keeps it exactly as written.
2. **The fall** — a kill without its own `down` falls by the blow's kind: a chop → `crumple` (the legs go, straight down, curled) /
   `knees` / `fold`; a swing → `spin` (twisted round, arms flung, onto its back) / `fold` / `back`; a thrust → `back` / `knees`
   (onto its knees, a beat, then over) / `thrown`; a rising blow → `thrown` (lifted back, lands flat further off) / `back` / `spin`.
   Never the same fall as the last kill in the shot; a written `down: "back" | "fold" | "fwd"` that repeats the last one becomes
   one of the same direction. Rounds (`gunfire`) and crowd `kill` waves draw from the same falls.
3. **Life in each blow** — the wind-up 0.85–1.2 × and the follow-through 0.8–1.25 × its length (the contact frame never moves), a
   little extra lean / height in the wind-up, and about one blow in three a half step back out of it (never toward the next dead
   one, never before a held-spot blow or a walk / shot of the same actor).
4. **Set-ups** — about one standing kill in four is set up by a body blow on the trunk in the gap since the attacker's last blow
   (0.32–0.5 s before the kill; a relentless fight keeps its tempo): a front kick, a shove or a knee for empty hands / a knife (by
   the real gap), the bar's end into the gut (`bar_jab`) for a bar / bat, a staff thrust, a sledge into the ribs, a butt stroke for
   a long gun (never with a sword). Placed both ways so it lands, and checked as reach-check measures it (dropped if it would not
   land); it may meet a dead one still coming (a stop-kick) but not one leaping, down / getting up, on another floor or riding.
   Before a held-spot kill (`step: false`) or a CQB knife kill the attacker steps in, strikes and steps straight back out (and the
   blow does not push), so the kill lands exactly as written; otherwise it reels the dead one back a step and the kill follows.
   `finisher: true` on a kill strike asks for one, `false` forbids it. fight-gen (motion 8) marks about one `melee` / `hit` kill in
   four (CQB `blade` kills too) and brings that dead one in 0.64 s early. The set-up is chosen and placed BEFORE the step-in pass
   (a CQB attacker is never stepped in twice).
5. **fight-gen, shot dead** — an open lane of dead that are only shot comes as a ragged line: each drops at its own place (the
   first far out, later ones closer — the pressure grows), a little in front / behind, walking in from just far enough back inside
   the walk area (one held at the edge sways there and sets off in time). They used to start and stop on one spot and pile up.
6. **One-hand gun** (motion 7+): the arm stays up between rounds of separate gunfire objects (it used to drop as the next aim rose:
   every other round of a 0.8 s rhythm fired from a lowered arm).

**The point family (lab_point, 2026-11-07, H2-E018)**: standing-head variants `point_chop` (rod raised to the sky `point_high_wind`,
elbow high, driven down: kind down) · `point_swipe` (from behind `point_swipe_wind`: side) · `point_backhand` (from across the chest
`point_back_wind`: back) · `point_rise` (from low `point_low_wind`: up) · `point_thrust` — every tip within 7 of the thrust's. A written
`cross` with a lab_point in hand 1 counts as the point thrust (E018's old convention) and is varied like it. **Held-spot blows**
(`step: false`: a stair, a doorway): a varied blow eased across to the written contact eases back onto its spot in the recovery
(before 2026-11-07 the eases added up and the later held blows landed short), and the variant must land within 0.5 of the written
blow (2 for blows that step in). Changed only motion-8 shots with held varied blows (m8_check re-baselined; E027 has none).
**The rod never crosses its holder's face (2026-11-08, owner: "que cắt mặt")**: a held pose whose forearm would put the lab_point
(56.5 past the fist, butt 9 behind) within 3 units of the head — `guard`'s upright fists, `look_far`, `hand_to_ear`, a ladder
climb — holds that arm in the point guard instead (bar_ready's arm: fist at the chest, the rod forward and up). Blow poses
(`reachTip`) keep their arcs; `point_back_wind` now draws the rod back across the neck (it rose over the face). Engine
`rodArms` (stage.js, before `carryArms`; table `ROD_LEN`, add a long forearm prop there). E018: 357 frames → 3 (blend frames).

## Body blows (motion 9, 2026-11-07, H2-E018)

A written `shove` (weight light / heavy, never a kill) at a dead one varies like a weapon blow (family `body`, striking point = the
leading hand / foot): `shove` · `shield_bash` (the near arm — a shield / screen in hand 0 — punched out, the weapon arm cocked high
behind for the kill; wind `shield_bash_wind`) · `shoulder_ram` (shoulder dropped, elbows tucked; `shoulder_ram_wind`) · `push_kick`
(a push kick at chest height; `front_kick_load`). Every contact lands where the shove's hands do (≈ [41, −66]); the attacker is eased
as for any variant (a held spot eases back). A shove written without a wind-up gets the variant's own when ≥ 0.6 s since the last
blow. Not varied: set-up blows (`_fin`), duels with the living, `vary: false`, below motion 9 (E027 and every episode at ≤ 8 stay as
rendered). Measured: E018 3 % of blows like the one before (13 % at motion 8, shove runs of 6 gone).

**STALL** (fight-tempo): 3+ blows in a row on one dead one without the kill reads as hesitation — drive it back ONCE (a shove, or a
continuous screen push: pose `push` + a `go` while it walks back), then kill.

New poses: `high_kick` (the leg as high as it goes: a head a stair above), `sword_cut_low` / `sword_cut_low_l` (the follow-through stopped low: a head
just over the floor, one coming up), `bar_backhand_wind` → `bar_backhand` (the bar cocked upright before the face, swung across), `bar_jab_wind` → `bar_jab`
(drawn right back to the hip, then both hands drive the bar's end into the face / gut), `butt_hook` (a long gun swung sideways, the stock leading), `gun_club_down_wind`
→ `gun_club_down` (the gun brought down like a club), `gun_club_up_wind` → `gun_club_up` (swung up from the hip). Falls `crumple`,
`knees`, `spin`, `thrown` (DOWN styles; also usable by hand: `down: "spin"`).

## The gate

`node pipeline/h2/fight-variety.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--motion N] [--json] [--verbose]` mounts every
fight shot through the engine (it sees what the video will show) and per attacker in video order flags `REPEAT` (> 25 % of the
blows the same as the one before, with ≥ 5 blows), `TOP` (one blow > 45 %, with ≥ 8), `RUN` (3+ in a row, shot id + mm:ss) and
`FALLS` (> 35 % of the kills falling like the one before). `--motion 7` vs `8` shows what motion 8 changed. Run it with
`fight-tempo.mjs` on every fight part; reach-check now measures the engine's own steps (varied blows, set-ups), so a blow motion 8
moved shows there too — fix it with `vary: false` / `finisher: false` on that strike.
A shot whose only blows are motion-26 steps (`fend` / `pin` / `trip` / `takedown` / `clinch`) or a `muzzle_shove` is a fight shot too
(2026-11-23, H2-E018 v13): the engine's strikes from them count, e.g. a pin's head kill by the bearer or the ally named in `kill`.

## Measured (E026–E029 at motion 8, the same reach-check result as at motion 7)

| | blows like the one before | kills falling like the one before |
|---|---|---|
| E027 rally driver | 63 % → 3 % | 75 % → 5 % |
| E028 crane operator | 85 % → 21 % | 97 % → 7 % |
| E029 assassin (doorman 92 % → 17 %) | 9 % → 5 % | 84 % → 13 % |
| E026 sculptor (swords: restyled) | 34 % → 14 % (knight 50 % → 17 %) | 87 % → 21 % |

## Known limits

- A written sword blow keeps its blow (restyled only: stance + wind-up); plan sword kills as `pose: "auto"` (fight-gen `hit`) for
  different blows.
- Set-ups are rare in dense written fights (the dead keep charging / leaping / getting up — the engine never guesses a body in
  the air): fight-gen-built fights get them (about one kill in four).
- Variants exist for standing heads; on the floor the family's one floor blow is used (ground-fights.md).
- Boots at head height have one blow (`roundhouse`): an empty-handed fight varies by its kicks / punches as written.

## Pole family (H2-E020 v05, 2026-11-07)

A standing kill with `light_pole` varies among `pole_thrust` (thrust), `pole_chop` (down), `pole_jab` (thrust, choked), `pole_rise`
(up) — all at −84 — and `pole_up` / `pole_mid` / `pole_low` at their own heights; the drops and `pole_ground` are kept (one per
height). Their kinds drive the falls as for every family. A written pole blow is varied by its END point (≤ 8 units,
`H2.MATRIX.FAR`). The clamp varies as the bar family (minus `swing_low`) + `clamp_over`. Demo gate run: 8 blows, 7 kinds, no
REPEAT / TOP / FALLS.

## Motion 14 (H2-E036 engine pass M14, 2026-11-18) — halligan / long-bar blows and kicks

_Owner 2026-11-18 (E036 SWAT, ELITE, halligan): "close-quarters fights should also mix in KICKS that shove the dead back, and the
weapon attacks need to be a bit more varied"._ Only at motion 14: `h2/cast.json → motion: 14`, OR a shot's own **`stage.motion: 14`**
(an older episode's re-staged fight shot; E036 stays at 13 and sets it per shot). Below 14 every frame is as before (`regress.mjs
compare`: every set identical). The per-shot field adds only the motion-14 items, on top of the episode's level (the variety rides on
motion ≥ 8, the space-maker kicks on a combat level, motion ≥ 10). Code: rig.js block `H2-E036 engine pass M14` (poses, `MATRIX.M14`),
stage.js hooks "M14" (`kick14`, `kickBar14`, `crowd14`, `addSpaceKicks14`).

**New long-bar blows** (bar family with len ≥ 30: `halligan`, `pry_bar`, `steel_bar`, `fire_axe`; not bat / cleaver / hammer / baton).
The bar lies on along the forearm, so whenever it points forward the halligan's PICK points down: every level blow drops the pick /
adze onto the head. Striking point = the bar's end (len), [x, y] attacker units at len 34:

| wind-up → blow | kind | reads as | end |
|---|---|---|---|
| `hal_hook_wind` → `hal_hook` | side | one hand cocked high behind the head, swung flat into the temple, the off arm flung back, rear heel turning | [69, −79] |
| `hal_overhead_wind` → `hal_overhead` | down | both fists on the shaft raised straight back over the head, brought down: the pick drops onto the crown | [66, −80] |
| `hal_rise_wind` → `hal_rise` | up | from low behind the hip, the hook brought up under the chin, the body rising onto the rear toes (short: 52) | [52, −91] |
| `hal_return_wind` → `hal_return` | back | the backhand that chains off a forehand: its wind-up IS a forehand's follow-through (bar low across the body) | [60, −75] |
| `hal_overhead_wind` → `hal_spike_down` | down | both fists drive the pick steeply down at a head BELOW (a stair below, crouching, kneeling, sitting) | [68, −38] |
| `hal_pick_wind` → `hal_pick_up` | up | one hand, from low, the pick hooked up over a head a stair ABOVE | [48, −114] |
| `hal_haft_wind` → `hal_haft` | thrust | CLOSE: the bar upright in both fists, the shaft driven into the face of one too close to swing at (the fist strikes) | [26, −78] |

- `pose: "auto"` / fight-gen `hit` and the motion-8 variety take them with the old bar blows at the head's height (pickVariant: never
  the last blow; a forehand flows into the backhand return …); `pickBlow` also gives `hal_pick_up` / `hal_spike_down` at the ends (a
  head a stair above / below). The haft is offered only when the head is < 46 units away (M13 distance), so a dead one right on him
  gets the short blow instead of a step back. A written `bar_*` blow varies into them too (same hand height, contact eased as for any
  variant); written `hal_*` names are bar-family blows (varied the same way; `vary: false` keeps one). Their kinds drive the falls.
- An axe never jabs (motion 10) — `hal_haft` is a thrust, so an axe never gets it.

**Kicks** (`push_kick`, `front_kick`, `side_kick`, `back_kick`):
- **Written**: `{ t, strike: { target: "z3", pose: "push_kick" } }` at a dead one (not `weight: "kill"`) is a KNOCKDOWN by default:
  `down: "back"` + `hit.getup: 1.2` (pushed 24 units, sits down hard, eyes open, climbs back up) — `knock: <s>` sets the sitting time,
  `knock: false` keeps the old push only; `pt` defaults to "chest"; with no `wind` it gets its chamber (`front_kick_load`,
  `side_kick_load`, `back_kick_load`) when the fight leaves ≥ 0.45 s. A written kick stays a kick (no motion-9 body variant). Then
  **kick → step in → head blow**: the next strike `{ target: "z3", pose: "auto", weight: "kill" }` 0.6–1.2 s later finds the head
  where the kick left it (falling / sitting / on the treads: knockAt with its real size, the push along a stair flight) and steps in —
  usually `hal_spike_down` / `bar_low` at a sitting head. Write the finish as `auto` (a fixed standing-height pose whiffs).
- **With a long bar in hand** every kick is drawn as its `hk_*` twin (`hk_push_kick`, `hk_front_kick(_load)`, `hk_side_kick(_load)`,
  `hk_back_kick(_load)`): the kick's legs, the bar cocked high for the blow that follows, the off arm out.
- **Set-up kicks (automatic, ELITE / SKILLED, long bar)**: the motion-8 finisher set-up may now be a push / front kick to the chest
  (3 in 5 when one fits) instead of the bar's end into the gut; it drives the dead one back 18 units, folded (`hit_gut`), and the kill
  steps in after it. When another live dead one stands within ~110 units of the hero at the kill, the set-up rate rises to 0.4.
- **Space-maker kicks (automatic, ELITE 0.6 / SKILLED 0.4 where one fits; any melee weapon but a sword)** — only where they fit
  exactly, so nothing else in the shot moves: (a) **back kick**: killing B in front while C stands still right behind him (heel
  reach ± a 14-unit ease, eased back after), 0.6 s before the kill the heel goes back into C (knockdown, `getup 0.9`); (b) **push
  kick**: after a kill, the next strike (`pose: "auto"`, ≥ 0.95 s later) is at another dead one C standing still 36–80 units in front:
  ~0.5 s after the kill a push kick sits C down and the auto blow finishes it on the floor. Conditions on C: standing, on his ground,
  not walking / struck / shot / doing anything in the window, every later blow at it `pose: "auto"`. Strike `space: true` on the kill
  asks for one wherever it fits, `space: false` forbids it. Planners who want a kick for sure write it (above).
- Variety: a kick between two weapon blows does not count as "the last blow" (the next blow still differs from the one before it).

**Demo** `episodes/H2-E036_swat_zombie/h2/_demo/melee14_gen.mjs` → `melee14_demo.json` (every shot `stage.motion: 14`): catalogue
`m14_cat_*` (every pose), `m14_flat` (back kick at one behind + hook kill, push kick after it → spike_down on the sitting one, turn
and kill, a written push kick → auto finish), `m14_written` (six written `bar_chop` kills → bar_swing / backhand / jab / chop /
hal_hook …), `m14_stair` (pick_up at a head treads above, written push kick → knockdown on the treads → finish, turn → spike_down
at one climbing below). Sheets `h2/preview/melee14_cat/`, `melee14_flat/snaps/tiles.jpg`, `melee14_stair/snaps/tiles.jpg`. Gates on
the demo: fight-variety clean (17 blows, 10 kinds, 13 % like the one before), fight-level clean, reach-check 14 / 15 (the one miss is
an old-family `bar_jab` variant of a written chop, 6.8). Regress set `m14_check` (E036 shots + every E036 demo file at the new engine).

Known limits: the space-maker kicks need a dead one standing still (a charging one is left to the planner: write the kick); a written
fixed-pose blow after a kick does not see the knockdown (write `auto`); fight-tempo reads the part file, so engine-added kicks do not
fill its GAP counts; floor blows are unchanged (`bar_ground_chop`).

## Motion 26: melee methods (2026-11-21) — new blows, guard steps, fend, pin, trip, takedown, clinch, stuck

Owner 2026-11-21: "are the fights with long / short weapons varied enough in methods and stances?" — the matrix picked blows well, but
the bar blows all ended arm-straight / bar level, the knife ones all overhead, a fighter walked normally between blows, and there were
no weapon methods beyond hitting. GATE: `h2/cast.json motion ≥ 26` or the shot's `stage.motion: 26` (below it the new steps are
ignored, validate / the engine warn). Code: rig.js + stage.js blocks "motion 26 melee pass"; pose sheet:
`node pipeline/h2/pose-sheet.mjs --poses bar_overhead2,bar_whip,bar_upper,bar_lunge,blade_icepick_r,blade_under_r,blade_backslash_r,…`.
- **(a) New blows, picked by the variety engine like the old ones** (nothing to write): bar family (`pry_bar`, axe, hammer, baton,
  bat, clamp …) `bar_overhead2` (two hands, deep lunge, down) · `bar_whip` (flat, the free arm flung back) · `bar_upper` (rising from
  low) · `bar_lunge` (lunging jab); knife `blade_icepick_r` (reverse grip, down onto the skull) · `blade_under_r` (up under the chin) ·
  `blade_backslash_r` (backhand). Each has its `_wind`. Also usable by name in a `strike`. The LEFT-hand knife (`knife_l`: the knife
  held in hand 0, or a CQB `prop2` blade beside a pistol in hand 1) has every one mirrored: `blade_icepick_l`, `blade_under_l`,
  `blade_backslash_l`, `blade_chin_l`, `knife_fend_l`, `stealth_hold_l` — the variety engine and the macros below pick them by themselves.
- **(b) Guard stepping** (nothing to write): a `walk` / `sneak` go with a melee weapon in hand inside a fight window (a blow within
  0.3 s before / 0.6 s after it) is a shuffle under that family's guard (`knife_ready`, `bar_ready`, `bat_stance`, `staff_ready`,
  `sword_ready`, `pole_ready`, `sledge_ready` …), the front foot stepping, the rear sliding up — not a stroll. Runs stay runs.
- **(c) `{ t, fend: { target, push? (18 units), tempo? } }`** — the weapon shoves the dead one off at the chest (bar / bat / sledge:
  a cross-check; knife: palm shove, blade cocked; staff / pole / sword / gun / boots: their chest thrust): it reels back `push` units
  (a real move, so the next blow steps in to where it is), no kill, no knock-down. Use it to make room, then kill.
- **(d) Long weapons** (staff, pole, sword, point; the tines-first `pitchfork` — E038, `fight: true` / cast motion ≥ 16 — draws along its
  aim from the rear fist, not like the staff poses, so its pin / trip take its AUTO blow at chest / knee height, without the range step): **`{ t, pin: { target, to: [x, y]
  (the wall / barrier point it is driven to), hold? (0.9), kill?: true | "<ally key>" | false } }`** — a chest thrust drives it back
  against the wall (`z_pin_wall`, struggling), the bearer holds it there; then the head blow — his own auto blow, or an ally's
  (`kill: "cass"`). **`{ t, trip: { target, finish?: true, gap? (1.0), getup? (1.6) } }`** — a low sweep / hook at the legs, it goes
  down flat on its back; `finish` = the floor blow `gap` s later (`finish: false` → leave it to an ally: `strike pose: "auto"`).
  Both keep the weapon's range: too close → a quick step back first (the shaft never passes through the body). A floor blow at a body
  knocked down by a planned blow now finds it where it lies (long weapons thrust along the body from the side they stand on, short
  ones go round to the head end a step clear of it).
- **(e) Short weapons**: **`{ t, takedown: { target, turn?: false } }`** — stealth: he sneaks in behind it SLOWLY from his last step
  (or the shot start; at most 3 s) to 0.35 s before `t` — never standing about first —, the free hand over its head (`stealth_hold`), the
  reverse-grip stab down into the skull at `t`, the body lowered to its knees (`lower_body`). A victim facing him turns away (distracted)
  as the sneak starts (`turn: false` = keep its facing as written); it must not be attacking. **`{ t, clinch: { target } }`** — the free hand grabs the collar
  0.3 s before, the knife up under the chin (`blade_chin_r`) at `t`, it crumples.
- **(f) strike `stuck: true | { hold? (0.55) }`** on a kill (bar, axe, pick, fork, knife …) — the weapon sticks: the hand follows the
  head down, bent over hauling (`pull_stuck`), then a foot braced on the body and the yank back (`pull_free`), then the guard.
- **Auto blows at motion 26** (fix 2026-11-21, H2-E038 Cass's hedge_slasher picked `bar_overhead2` with `vary: false` and landed short):
  a `strike` with `pose: "auto"` and `vary: false` keeps the fight matrix's own pick (no variety at all — so none of the (a) blows); a
  `stuck` strike is `vary: false` too. Without `vary: false` the (a) blows (`bar_overhead2` / `bar_whip` / `bar_upper` / `bar_lunge`,
  the knife ones) join the variety pool of an auto blow only when they REACH from where the fighter stands at least as well as the
  matrix's pick (± 2 units): their ends lie at other distances (with the len-46 slasher overhead2 hits 83 units out, the bat blows
  58–78), and the step-in is capped (forward to 18 units from the target's feet, back BACK13_STEP; `step: false` = none). A WRITTEN blow
  with `vary: false` was already kept as written.
- Gates: fight-tempo / fight-level / action-detail read these steps as the strikes they become (`combat-tiers.mjs m26Shot`, the slow
  sneak included); validate / reach-check measure the engine's expanded blows.
- Step-ins and `go`s: the step-ins of a fighter's blows add up (a floor finish walks him round the body; the next blow starts from
  there), and a blow always turns him to its target first. A `go` written between blows is ABSOLUTE — he walks to that point from
  wherever the step-ins left him — so write it to where he should end up (after a floor finish: the head end of the body), or leave
  it out and let the next blow step in.

- **Pin hold + fork fend fix (H2-E018 v13, 2026-11-23; cast / shot motion ≥ 36 or the shot's `stage.fix18: true` — older episodes draw as
  rendered; `channel/h2/src/stage/99i_e018_fightfix.js`):** the bearer of a
  `pin` now follows the pinned body from where the LANDED thrust left him (the step-in / step back of the blow, the keepRange step) and
  holds the landed blow's own pose (fitted `~u6` / the pitchfork's auto pick) — before, he walked on from his pre-blow spot in the
  family's `staff_thrust`, the shaft / tines up to 30 units through the body (E018 sh_s7_026, E038 `m26_pin`). The tines-first
  **pitchfork**: a `fend` lands the drawn tine tips ON the chest line (≈ 1 unit short, a shove — not the placed blows' 9 units in), and a
  fork fend / pin thrust at a dead one closer than the fork can reach with the capped step back (24 units) takes a quick step back
  first (as `keepRange` does for staff / pole / sword). Demo `v13f_pin_fork`, `v13f_fend_fork` in `episodes/H2-E018_teacher_zombie/h2/_demo/v13f_fight.json`.

Demo: `episodes/H2-E038_farmer_zombie/h2/_demo/m26_melee_gen.mjs` (the same crowbar fight at motion 25 / 26, a knife takedown of a dead
one that first faces him + clinch, the same with the LEFT-hand knife beside a pistol, a staff pin to the barrier with the ally's kill + a
trip with the ally's floor finish). Regress set `m26_check`.
