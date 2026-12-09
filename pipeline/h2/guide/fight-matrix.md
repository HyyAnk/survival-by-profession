# H2 guide module — fight-matrix

The blow chosen by the weapon in hand and the height of the head it must hit — standing, a stair below / above, crouching,
kneeling, on the floor, coming up through it — and the test that stages every weapon × every situation. Part of
`pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → `pipeline/h2/ENGINE_INDEX.md`; floor fights: `ground-fights.md`).

_From: the fight matrix (2026-11-07, owner: "think through the angles and situations for long weapons, short weapons, guns and a
one-hand weapon with a pistol"). Before it, every blow pose was picked by hand and only checked for reach afterwards._

## `pose: "auto"` (strike)

`strike: { target, pose: "auto", weight?, pt? ("head"), hand?, weapon?, wind? }` — the engine (mount, before every other kit):

1. **the weapon**: `weapon` (a prop type), else the prop in `hand` at that moment; with no `hand`, the hand that holds a fighting
   weapon (CQB knife hands carry the blade in `prop2` = hand 0; a pistol in hand 1 is skipped). Empty hands = boots.
2. **the head's height** above the attacker's feet, in the attacker's units: the target's pose at that time (a stair below / above,
   a crouch, a kneel, sitting after a knockdown, coming up through the floor) — a body on the floor (rotated / depth-lying, head
   below −30) takes the family's FLOOR blow.
3. **the blow**: `H2.MATRIX.pickBlow(weapon, headY, { lying, hand })` — of the family's blows (high → low → floor) the one whose
   striking point (the tool's end, a knife's point, a butt, a boot) is nearest that height. Between two of them the knees bend /
   straighten (a variant pose `<blow>~d8` / `~u4`: the feet stay planted) so the point meets the head.
4. **placed by the head**: the attacker slides so the weapon's end lands ≈ 9 units INTO the head (the recoil throws it back onto
   it), turning to it if needed; the strike gets `tool` (how far the weapon reaches past the fist: step-in and reach-check use it)
   and a smear on the weapon's end.

| family (props) | blows high → floor |
|---|---|
| knife (`combat_knife`, `kunai` 12.6, `cake_knife` 20.2, `pruning_shears` 7.4 — H2-E035; hand 0 = `_l` poses) | `blade_thrust_r` · `blade_hook_r` · `blade_mid_r` · `blade_low_r` · floor `blade_ground_r` |
| bar (`pry_bar` 33, `steel_bar` 36, `fire_axe` 34, `hammer` 18, `baton` 24) | `bar_chop` · `swing_low` · `bar_low` · floor `bar_ground_chop` |
| bat (`bat` 44, `cricket_bat` 42, `golf_club` 46) | `bar_swing` · `swing_low` · `bar_low` · floor `bar_ground_chop` |
| sledge (`sledgehammer` 44) | `sledge_chop` · `sledge_mid` · `sledge_smash` · floor `sledge_ground_smash` |
| staff (`staff` 68, `pitchfork` 66) | `staff_chop` · `staff_thrust` · `staff_sweep` · floor `staff_ground_thrust` |
| sword (`sword` 50) | `sword_cut_down` · `sword_thrust` · `sword_mid` · floor `sword_cut_follow` |
| point (`lab_point` 56, ONE hand: hand 1) | `point_up` · `point_thrust` · `point_mid` · `point_low` · floor `point_floor` (winds `point_wind`, `point_floor_wind`); motion 8 standing variants `point_chop` · `point_swipe` · `point_backhand` · `point_rise` (fight-variety.md) |
| long gun (`carbine`, `rifle`, `marksman`, `shotgun`: the butt) | `gun_club` · `butt_strike` · `butt_down` · floor `butt_ground` |
| boots (empty hands) | `roundhouse` · `front_kick` · floor `stomp_head` |
| spike (`podger` 14, ONE hand: hand 1 — H2-E030) | `spike_up` (a stair above) · `spike_thrust` · `spike_hook` · `spike_mid` · `spike_low` · floor `spike_ground` (winds `spike_up_wind`, the knife `blade_*_r_wind`; variant `spike_rise`) |
| stand (`coat_stand` 31, base first, two hands — H2-E030) | `stand_swing_hi` · `stand_swing` · `stand_ram` · `stand_low` · floor `stand_ground` (winds `stand_swing_wind`, `stand_ram_wind`, `stand_side_wind`, `stand_ground_wind`) |

**The point family is one-handed**: the rod thrusts from hand 1 only; hand 0 keeps the screen grip of `cross` (a: 34, e: 120: the
`prop2` safety screen / shield held up in front of the chest) in every blow and wind — never the two-hand `staff_*` poses that take
the rod in the left hand. High → floor: level at a standing head (up at one a stair above), knees bent at a kneeling / stair-below
head, a deep lunge at a crouching / sitting one, bent over driving the point DOWN at a head on the floor (its tip ≈ 62 units ahead of
the front foot: never on the body). fight-gen `hit` and `chop_down` with `lab_point` in hand 1 take it too (SFX `point-hit-dull`).

New poses for the in-between heights: `blade_mid_r` / `blade_mid_l`, `knife_mid`, `sledge_mid`, `sword_mid`, `sledge_high`, `staff_up`,
`sword_up`, `butt_ground`. Numbers = the weapon's reach past the fist (rig units).

**fight-gen**: beat kind `hit` (`target`, `hand?`, `kill?`) = an auto blow: the dead is spotted where that blow lands and the
engine resolves the same choice. Combine with any dead `state` (ground-fights.md).

## The matrix test

`node pipeline/h2/fight-matrix.mjs <episode / stage dir> [--plate id] [--weapons knife,bar,…] [--situations stand,crouch,…] [--sheet]`
writes `h2/parts/matrix.json` (one 2 s shot per cell: the attacker with the weapon, one dead in the situation, an auto strike at
1.0 s, or aimed gunfire for the gun rows), runs reach-check (`--all --guns`) and prints the table (the blow chosen, the gap in rig
units; ✗ = out of reach / standing on the body / a round missing by > 6) → `h2/fights/matrix.md`. `--sheet` = a contact sheet of
every contact. Exit 1 when a cell fails.

Weapons: knife, knife_l (knife in hand 0 + pistol), cake_knife, shears (H2-E035: knife family), bar, axe, bat, sledge, staff, fork, point (lab_point + safety_screen in hand 0), podger,
stand (coat_stand), sword, butt, boot, rifle_fire, pistol_fire. Situations: stand, crouch, kneel, lower (a stair below), higher (a stair above), crawl, prone, supine, emerge, toward.

Run it after any change to a blow pose, a weapon, the placement or reach-check
(the stage: **`pipeline/h2/matrix_stage`** — rebuilt in H2-E016 engine pass B, 2026-11-20, outside `episodes/` so an episode clean-up
never removes it again: a flat floor on `carpark_day` (hand-set ground [[700, 210], [1000, 290]]), the H2-E019 demo cast at motion 23,
an empty shots.json. `node pipeline/h2/fight-matrix.mjs pipeline/h2/matrix_stage` → 300 cells (30 weapons × 10 situations), 0 fail;
`--weapons coupling_pin,mace,track_bar,gavel` = the H2-E016 rows (40 cells, 0 fail). The old stage `H2-E026_sculptor_zombie/…/ground_stage_ep`
is gone: the tables below were measured on it — 140 cells, 3 known fails).

## Known limits (motion 8: all 140 cells pass — `high_kick`, `sword_cut_low`, a head coming up measured where it is, knee fits ≤ 10)

- `bat` / `boot` at a head a stair ABOVE (6.3 / 14.3 units short): a kick cannot reach up a stair; a bat swings level. Go up the
  stair or use a thrust weapon.
- `sword` at one still coming up through the floor (6.3 short at the moment of the cell): time the cut a little later.
- The long-gun butt family stands close: against a crouching / lower target the bodies overlap a little.

## Spike and stand families (H2-E030 engine pass A, 2026-11-07)

- **spike** (`podger`; any later short spike / awl / ice pick in `H2.MATRIX.WEAPON` with `fam: "spike"`): the CQB knife blows with the
  spike's reach (14; the prop lies at the pose's blade angle) + `spike_up` for a head a stair above (the fist rising high, the point
  hooked up-forward). One hand (hand 1); hand 0 stays in the knife guard or free. fight-gen `stab_down` / `chop_down` with a podger in
  hand 1 → `spike_ground`; SFX as the knife. The finisher set-up (one kill in four set up by a body blow, motion 8) is not offered for
  this family yet (stage.js `LONG` table) — write a `shove` / kick before the kill if the beat needs one.
- **stand** (`coat_stand`, base first): hand 1 the front fist, hand 0 on the pole 8 behind (`grip2 [-8, 0]`), the base's face 31 past
  the fist. The ram (`stand_ram`) is the chest-height blow (also a crouching head) and the pin.
- Matrix run (2026-11-07, `ground_stage_ep`): podger 10/10 ✓ (stand `spike_hook`, a stair above `spike_up`, kneel `spike_mid~u6`, floor
  `spike_ground`), stand 10/10 ✓ (stand `stand_swing`, above `stand_swing_hi`, crouch `stand_low~u6`, kneel / lower `stand_ram`, floor
  `stand_ground`).

## Pole and clamp families (H2-E020 v05 engine pass, 2026-11-07)

_The intern's two weapons: the four-metre lighting pole (every fight of the video) and the lighting clamp (Day 0). Props, carry
poses and the non-fight pole poses: `cast-items.md` "H2-E020 v05"; heads below a rail: `ground-fights.md` "Below a rail"._

- **pole** (`light_pole`, two hands, reach 150 past the rear fist ≈ 2.6 m — the contact lands ≈ 175 units ≈ 3 m ahead of the feet,
  far beyond a staff's 68). Pole poses carry `aim` (= the rear forearm) + `grip2` (hand 0 on the pole 16 ahead, or 16 behind when an
  extended thrust puts it out of reach) + `reachTip` = 150 + `pslide`. Extra pose fields read by the prop: `pend` (+1 = the hook end
  leads, −1 = the steel end leads; a change turns the pole end over end through the depth) and `pslide` (the pole slid through the
  hands: − = choked, the rest towering behind — the drops). Blows, lead-end height above the feet (standing):

  | blow (`<wind>` → `<blow>`) | height | kind | use |
  |---|---|---|---|
  | `pole_ready` → `pole_up` | −98 | up | a head a stair above |
  | `pole_thrust_wind` → `pole_thrust` | −84 | thrust | THE kill: the lead (steel) end driven into a standing head |
  | `pole_chop_wind` → `pole_chop` | −84 | down | raised steep, brought down level onto the head |
  | `pole_jab_wind` → `pole_jab` | −84 | thrust | choked short jab from the chest (reach 110) |
  | `pole_rise_wind` → `pole_rise` | −84 | up | from the hip, angled up into the head |
  | `pole_thrust_wind` → `pole_mid` | −64 | thrust | chest / a crouching head (also the set-up jab) |
  | `pole_low_wind` → `pole_low` | −45 | down | a kneeling head |
  | `pole_drop_wind` → `pole_drop` | −12 | down | steel end DOWN, choked to 46: a head ~1 m below (over a rail, the ladder foot) |
  | `pole_drop_wind` → `pole_drop_deep` | +25 | down | a head ~1.7 m below (choked to 77) |
  | `pole_ground_wind` → `pole_ground` | floor | — | the steel end rammed down on a head on the floor ahead (`ground`) |

  Not kills (written by hand / fight-gen, never picked by `pose: "auto"`): `pole_sweep_wind` → `pole_sweep` (−58, swung into the body:
  `hit: { getup }`, the drive-back); **hook catches** `pole_hook_wind` → `pole_hook` (the collar, −71) / `pole_hook_low` (the legs,
  −10), recover `pole_pull` / `pole_pull_low` (dragged back). The legs: `strike { pose: "pole_hook_low", wind: "pole_hook_wind",
  recover: "pole_pull_low", pt: "knee", down: "legs", hit: { push: 0 }, weight: "heavy" }` → it drops onto its hands, alive (a crawler); finish it with
  `strike { pose: "pole_ground", wind: "pole_ground_wind", ground: true, pt: "head", weight: "kill" }` ("your hook takes the legs from
  one, and the steel end finishes it"). Use `pt: "knee"` (reach-check measures the leg only for `knee`). An auto blow is resolved
  BEFORE a hand-written knockdown and does not see the body on the floor — write the finisher's pose (as above) or use fight-gen.
- `pose: "auto"` / fight-gen `hit` with a pole in hand: the thrust family by the head's height, the drops for a head at or below the
  feet, `pole_ground` for a body on the floor. Motion 8 varies a standing kill among thrust / chop / jab / rise (+ `pole_up` /
  `pole_mid` / `pole_low` at their heights); a written pole blow varies by its END point (`H2.MATRIX.FAR.pole`, like staff / sword).
  The finisher set-up (motion 8) for the pole = `pole_mid` (chest jab) or `pole_sweep` (`H2.MATRIX.SETUP.pole`; stage `finBlow` now
  takes any family's `SETUP` entry — the pole is the first; spike / stand can add theirs the same way).
- fight-gen beats (pole in hand 1): `hit` (auto), `chop_down` → `pole_ground`, **`hook`** (`at: "legs"` default → `pole_hook_low`, down
  legs, alive, not pushed — it falls where it stood; a later `chop_down` on it steps in by its head | `at: "collar"` → `pole_hook`, sits down hard, `getup` 1.4), **`sweep`** (→ `pole_sweep`, knocked back, `getup` 1.2).
- **clamp** (`light_clamp`, one hand, hand 1; the clamp 26 past the fist on its chain): the bar blows except `swing_low` (26 falls 14
  short of a crouching head with it) + **`clamp_over_wind` → `clamp_over`** (−8: leaning out over the rail, whipped from high behind
  down at a head below — the Day 0 ladder) + floor `bar_ground_chop`. A written `bar_*` blow with the clamp in hand varies in the
  bar family at the clamp's reach.
- **sling** (`sling_shackle`, H2-E028 2026-11-08: a steel shackle on a short lifting sling, one hand, hand 1): the `clamp` family at
  its own reach (33) — `pose: "auto"` picks `clamp_over` at a head at the attacker's feet (over a hatch lip), `bar_ground_chop` at one
  coming up through the floor; matrix row `sling` (16/16 ✓ incl. below / below2 / emerge). reach-check TIP 33.
- Matrix: weapons `pole` (placed 2.05 × 100 × s away: the step-in only steps in), `clamp`; opt-in situations `below` (a dead one
  standing 55 units ≈ 1 m below the attacker's feet) and `below2` (100 ≈ 1.75 m) — only when named in `--situations`. Stage dir
  `episodes/H2-E020_intern_zombie/h2/_demo/pole_stage_ep` (flat s 2 over `set_dim`). Run 2026-11-07: pole 12/12 ✓ (stand
  `pole_thrust`, crouch `pole_low~u6`, kneel `pole_mid`, lower `pole_jab~d10`, higher `pole_up`, every floor cell `pole_ground`, below
  `pole_low~d10`, below2 `pole_drop_deep`), clamp 12/12 ✓ (below `bar_low~u6`, below2 `clamp_over~d10`); on `ground_stage_ep` both
  10/10 ✓. Staff / bar at `below2` fail (12–16 short): take the pole.


## Cast items (H2-E032 commando — engine pass A, 2026-11-09)
- The **revolver** is the pistol family: `prop: { type: "pistol", kind: "revolver" }` — fight-gen / strike `pose: "auto"` treat it exactly
  like `pistol` (hand 1 skipped for blows; `pistol_fire` rounds, `kp_*` knife + pistol poses). A suppressed carbine / pistol
  (`suppressor: true`) stays in its family (`rifle_fire` / `pistol_fire`, `butt` blows). No new blow poses in this pass.

## Axe blade-first (H2-E032 engine pass 2, 2026-11-09 — motion 10)
_Owner: "the character holds the axe with the blade the wrong way round"._ Root cause: `fire_axe` (H2-E006) was drawn ACROSS the fist
(the "hammer" frame: handle along +x at 90° to the forearm, blade on −y = toward the elbow), but the bar-family poses and this matrix
(`WEAPON.fire_axe` = bar, 34 past the fist) hold the tool ON ALONG the forearm. So in every chop the handle stood at a right angle to
the swing (the head nowhere near the contact point) and the edge faced the holder's own arm / back.
- **Motion 10** (stage.js `e32Fwd`, rig `PROPS.fire_axe` `e32fwd`): the axe is drawn in the forearm frame — handle on along the forearm,
  head at the far end (≈ 34 = the matrix's striking point), the cutting edge on −x = the side that LEADS whenever the arm turns
  forward / down, the spike toward the holder. Every view (side, side left = mirrored, front, back) and both hands follow from the
  frame. Carried at the side it hangs head-down by the leg; raised (`bar_ready`, `swing_wind`, `bar_chop_wind`) the edge faces
  forward / up; at contact (`bar_chop`, `swing_high`, `bar_swing`, `bar_backhand`) forward / down; floor chops (`bar_low`,
  `bar_ground_chop`) down onto the head. A written prop `rot` (posed for the old drawing) keeps the HANDLE where the planner put it
  (rot − 90; the edge then faces the other way = forward). The `cleaver` turns its edge to −x the same way (it was on the trailing side).
- **An axe never jabs** (motion 10): `pose: "auto"` / fight-gen `hit` and the motion-8 variety leave out the family's thrust kinds
  (`bar_jab`, `bar_thrust`) for `fire_axe` / `cleaver` — the head blows are chops (down / side / back / up); a written `bar_thrust`
  with an axe in hand is varied into a chop that lands at the same spot (it stays as written when none fits).
- Below motion 10 nothing changes (episodes built with the old drawing keep it).
- Matrix run (2026-11-09, `H2-E032/_demo/E2_stage_ep`, motion 10, plate `corridor56_day`): axe 10/10 ✓ (stand `bar_backhand~u6`, crouch
  `swing_low`, kneel `bar_backhand~d1`, lower `bar_backhand`, higher `swing_high~d6`, every floor cell `bar_ground_chop`); bar 10/10 ✓
  (unchanged); sledge 10/10 ✓. Demo `_demo/E2_axe.json` (every pose × right / left, front / back / walk / run, auto blows, sledge +
  cleaver, the corridor fight sh_s1_073) → `_demo/E2_axe*.jpg`.

## Bat family v2 + bat_handle (H2-E031 engine pass A, 2026-11-10)
_The baseball player's ash bat (every fight of the video) and the broken maple bat's handle (Day 0)._ Props and the non-fight bat poses:
`cast-items.md` "Cast items (H2-E031 baseball — pass A)".
- The old bat family borrowed the one-hand bar poses while the bat was drawn ACROSS the fist (at contact it pointed up, never at the
  head). Now (motion ≥ 10, or any bat with `wood` / `broken` / `v2`) the bat lies on along the forearm at the pose's own angle and the
  family uses two-hand bat poses (hand 0 on the handle by `grip2`), measured where the bat really is (`cqbToolTip` reads `cqb.blade`):

  | blow (`<wind>` → `<blow>`) | bat end above the feet (standing) | kind | use |
  |---|---|---|---|
  | `bat_swing_wind` → `bat_swing_high` | −106 | up | a head a stair above (fixes the old "bat cannot reach up a stair") |
  | `bat_chop_wind` → `bat_chop_high` | −84 | down | down onto a standing head |
  | `bat_swing_wind` → `bat_swing_level` | −82 | side | THE swing: level into a standing head |
  | `bat_swing_wind` → `bat_swing_mid` | −62 | side | a crouching head, one a stair below |
  | `bat_swing_wind` → `bat_swing_low` | −43 | side | a kneeling head |
  | `bat_chop_wind` → `bat_chop` | floor | — | a head on the floor (`chop_down`, `ground`) |

  Not picked by `pose: "auto"` (write them): `bat_chop_mid` (a padlock / waist height, −39), `bat_sweep_wind` → `bat_sweep` (knee
  height: `pt: "knee", down: "legs"`). Motion-8 variety mixes level / chop_high / high / backhand (`bar_backhand`) / jab (`bar_jab`) /
  mid / low / chop_mid at the head's height; the finisher set-up stays `bar_jab` (stage `LONG.bat`). Follow-through: strike `recover:
  "bat_swing_follow"` (`bat_swing_low_follow` after a low one). The guard = `bat_stance`.
- **`bat_handle`** (`WEAPON` spike, 14): the podger's blows (`spike_thrust` / `spike_hook` / `spike_mid` / `spike_low` / `spike_up` /
  floor `spike_ground`), the handle lying at each pose's blade angle like the podger. `crowbar` = bar 33 (the pry bar).
- Matrix: rows `bat` (now `{ type: "bat", wood: "ash" }` from `bat_stance`) and `bat_handle` (from `twin_guard`). Run 2026-11-10
  (`H2-E031/_demo/A_stage_ep`, motion 10, plate `stairwell`): bat 10/10 ✓ (stand `bar_backhand~u6`, crouch `bat_swing_low~u`, kneel
  `bat_swing_mid`, lower `bat_chop_high~d`, higher `bat_swing_high~`, every floor cell `bat_chop`), bat_handle 10/10 ✓ (stand `spike_up~d10`,
  crouch `spike_mid`, kneel `spike_mid~u6`, lower `spike_hook~d10`, higher `spike_up`, floor `spike_ground`) → `_demo/A_matrix_*.jpg`.

## On a stair (H2-E033 engine pass 2F, 2026-11-11) — strike `slope_fix`

_From: the E033 desal-stair fight — a strike that stepped in on a sloped `grounds` stair line threw the attacker 800–1300 px off (the
step-in slid along x only, sized on the plate's MAIN ground, so the attacker floated in the air); `pose: "auto"` for a heavy body blow
picked `swing_high` from the stair foot and missed; E033 p02 had to fake flat one-tread grounds._

- **The crash fix (free, every episode):** `pose: "auto"` with a pistol (or any prop that is not a fighting weapon) in the striking hand
  and no blade in the other used to throw "unknown pose auto". Now that hand counts as empty: **the boots** (a kick at a standing head,
  `stomp_head` at one on the floor). fight-gen `hit` with `hands: "pistol"` does the same (it used to stop with "no blow for pistol").
  Demo `h2/_demo/E2F_auto_pistol.json`.
- **`slope_fix: true`** on a strike (default at **motion 11**; `false` = off) whose attacker or target stands on a sloped ground line
  (a `grounds[]` entry with a `line`, a stair flight): the attacker **steps in ALONG its line** (x and y follow the line; the slide is
  sized on its own ground), stops ≥ 22 units short of the target's feet, and turns to it. With `pose: "auto"` the blow is **re-picked
  from the spot it steps to** (a few rounds of pick → place), so a head three treads up gets the high blow from where the attacker
  really stands; a heavy / light blow with no `pt` (a body blow, no kill) aims at the **CHEST** on the slope, a kill at the head. A
  written pose steps in by its reach as before, only along the line (on a stair write `auto` — a written mid-height chop at a head
  three treads up lands on the legs). The auto blow searches the spots along the line (from where it stands to 22 units short of the
  target's feet) for the one whose blow lands nearest the ideal contact; a dead one standing treads ABOVE whose head is still over the
  weapon's highest blow LUNGES DOWN at the one below 0.42 s before the blow (pose `z_reach_down`: sunk on bent knees, claws out — the head
  ≈ 40 units lower; a body blow lets it straighten again after) and the blow is placed again (a knife from four treads below reaches
  the head). The strike is then held (`step: false`, `vary: false`: its contact is exact) and its hit gets
  `along: true` — **the victim's push follows its own line** too (no body thrown off the stair into the air).
- Add `rest: "style"` on the kills (`ground-fights.md` "Rest shapes (pass 2F)"): the bodies then lie ON the treads (a handrail
  measured as a `rails` entry is no longer mistaken for the flight's front edge — that lifted bodies into the air on desal_stair_day).
- Demo `episodes/H2-E033_commando_zombie_part2/h2/_demo/E2F_stair.json` (desal_stair_day: knife auto up the flight, fire axe body
  blow, a written chop, a knife kill down the flight; contact sheet `h2/preview/E2F_stair/snaps/contact-sheet.jpg`; before:
  `h2/preview/E2F_stair_before/snaps/contact-sheet.jpg`).
- reach-check / fight-gen read the part file (the written spots), not this step-in: on a stair a blow written with `slope_fix` may show
  a reach warning the engine resolves — check the preview frame at the contact.

## Motion 12: the cleaver (H2-E035 engine pass B, 2026-11-15)

With `h2/cast.json → motion: 12` (written by `h2-init` for every new episode from 2026-11-15) the meat `cleaver` in the striking hand is a
weapon of the **bar** family (len 18 past the fist): strike `pose: "auto"` / fight-gen `hit` give the chop / swing / backhand by the head's
height, `bar_ground_chop` at a body on the floor, and motion-8 variety varies written cleaver blows among the bar family's. Below motion 12
the cleaver reads as absent from the table (a non-enumerable getter on `H2.MATRIX.WEAPON`), so an older episode's `pose: "auto"` with a
cleaver stays the boots and its written cleaver fights (E016, E031) draw exactly as before.
- At motion 12 a short bar-family tool (len ≤ 24: cleaver, hammer, baton) never takes the low sweep `swing_low` (its short head swept low
  ends ~14 units short of a crouching head): the auto pick and the variety list take the low chop instead.
- Matrix: `node pipeline/h2/fight-matrix.mjs <stage dir> --weapons cleaver` (row `cleaver`, pose `bar_ready`; listed by default only in a
  stage dir at motion ≥ 12). E035 demo stage `episodes/H2-E035_chef_zombie/h2/_demo/B_stage_ep`: 10 / 10 cells ✓ (crouch = `bar_chop~d10`).

## Motion 13 (H2-E036 engine pass, 2026-11-16)

Only with `h2/cast.json → motion: 13`; below 13 every frame is as before.
- **Sizes at the blow, not at the shot's start.** Every strike measure (the auto pick's head height, the step-in, the motion-8 variant
  ease, set-up blows, the ORDINARY back-off, the 2F stair search) read the figures' size as `A.s || scaleAt(plate, A.y)` — the size at
  the shot's START. A fighter who `resize`s or changes ground in the shot (deck ↔ floor, a stair landing) was struck with the old size:
  E036 F09 sh_s1_141 (the dead resized 1.458 → 1.62 off the deck) got blows aimed 10–12 units under the head, sh_s1_143_1 (You resized
  1.25 → 1.502 off the stair) 14.5 units over it. Now the size is the one at T (`hsT13`: where it stands then, its ground then, its
  `resize` steps — as actorState draws it; a rider: its seat). Aimed rounds (`aimHs`) take the resize multiplier too.
- **The auto step only closes the gap.** A `pose: "auto"` strike stepped to put the weapon's end 9 units into the head — wherever
  that was, BACK as far as needed when the target stood closer than the blow reaches, in the swing's 2–3 frames: E036 F13 sh_s4_030_2
  (a halligan jab, ~66 units of reach, at a dead one ~15 units off) slid You 42 units = 123 px back in 0.19 s, a jump (agents used
  `step: false`). Now the head is measured where it IS at T (a run in progress stops there); a step back is at most 24 units and
  starts with the wind-up (≥ 0.28 s: a step out, not a jump); forward it never goes past 18 units from the target's feet. The
  variety pick is kept; only when the blow it chose would need more than 24 units back is one of the family's blows that land from
  here taken instead (the least used in the shot; none lands: the pick stays). A held spot (`step: false`) keeps its pick. A target
  closer than the weapon reaches (every halligan blow reaches 60–73 units) is a planning error: reach-check reports the miss — place
  it in reach. (E036 F12 sh_s3_032_1 3.50 s d4, sh_s3_036 4.05 s pilot: the old engine hid them with 50 / 30-unit jumps back.)

## Motion 14 (H2-E036 engine pass M14, 2026-11-18)

At motion 14 (cast or a shot's `stage.motion: 14`) the bar family with a long bar (len ≥ 30: halligan, pry / steel bar, fire axe) adds
seven blows to `MATRIX.candidates` / `pickBlow` — `hal_hook`, `hal_overhead`, `hal_rise`, `hal_return`, `hal_spike_down` (a head
below), `hal_pick_up` (a head a stair above), `hal_haft` (close, < 46 units) — table and kicks in `fight-variety.md` "Motion 14". Also
at 14: a knockdown's push (knockAt) is sized on the ground the body stands on (stair / deck, not the plate's main ground), runs along a
sloped flight in the 2F stair re-pick, and the auto step-in counts it. Matrix run (2026-11-18, stage
`episodes/H2-E036_swat_zombie/h2/_demo/M14_stage_ep` = A_stage_ep at motion 14, `--weapons halligan,bar,axe,bat,cleaver`): 50 / 50 ✓
(halligan stand `hal_return~u6`, kneel `hal_return~d10`, lower `hal_return`, higher `swing_high~d6`; bar higher `hal_rise`, lower
`hal_hook~d6`; axe stand `hal_rise~d8`; bat / cleaver unchanged) → `M14_stage_ep/h2/fights/matrix.md`.

## H2-E019 weapons (engine pass A, 2026-11-18)
- **Golf iron** `{ type: "golf_club" }` at motion ≥ 14 (or `iron: true`): bat family, len 46, drawn on the bat-v2 forearm frame — the
  two-hand bat blows at every height (a stair above `bat_swing_high`, below `bat_swing_level` / `bat_chop_high`, crouch `bat_swing_mid`,
  floor `bat_chop`), motion-8 variety (`bar_backhand`, `bar_jab`). ORDINARY: wide swings, misses / glances and back-offs come from the
  level (`fight-levels.md`); the escalator / roof-hatch / corridor fights are the `lower` / `higher` / `stand` cells below.
- **Gold ribbon scissors** `{ type: "halligan", look: "ribbon_scissors" }` and **noodle strainer** `{ type: "halligan", look: "strainer" }`:
  the halligan's frame and reach (bar family 34) = every bar blow + the motion-14 long-bar blows (`hal_hook` = the swing into the temple,
  `hal_overhead` = the crack, `hal_haft` = the handle jab at one < 46 units away). Strainer trip: `pt: "knee", down: "legs"` on `bar_low`.
- **Telescopic baton** `{ type: "baton", tele: true }`: the existing baton entry (bar family 24; a short tool: no `swing_low` at motion ≥ 12).
- `fight-matrix.mjs` rows `golf`, `ribbon_scissors`, `strainer`, `tele_baton` (minMotion 14; a lower motion lists them only when named).
  Run 2026-11-18 (`episodes/H2-E019_ceo_zombie/h2/_demo/A_stage_ep`, motion 14, plate `kitchen_day`, `--weapons golf,ribbon_scissors,
  strainer,tele_baton,bat,halligan --sheet`): 60 / 60 ✓ — golf stand `bar_jab~u6`, crouch `bat_swing_mid~d`, kneel `bar_jab~d10`, lower
  `bat_swing_level`, higher `bat_swing_high~`, floor `bat_chop`; scissors / strainer as the halligan (stand `bar_swing~u6` /
  `hal_return~u6`, higher `swing_high~d6`, floor `bar_ground_chop`); tele baton stand `swing_high~d10`, higher `swing_high` →
  `A_stage_ep/h2/fights/matrix.md`, contact sheets `A_stage_ep/h2/preview/matrix/snaps/`.

## The flame weeder and the farm pitchfork (H2-E038 engine pass A, 2026-11-20)

- **`weeder_wand`** (`H2.MATRIX.WEAPON.weeder_wand = { fam: "wand", len: 62 }`, `BLOWS.wand` = `wand_aim_up` · `wand_aim` · `wand_aim_low`
  · floor `wand_aim_low`): never placed like a melee blow — a strike `pose: "auto"` (or `"burn"`) with the wand in hand 1 becomes a flame
  burst at mount, before every other kit, with the burn pose picked by `H2.MATRIX.wandPick(dx, dy, lying)` from the first target's head
  (≥ 13° below the grip or on the floor → `wand_aim_low`, ≥ 11° above → `wand_aim_up`, else `wand_aim`) — `fights-combat.md` "Flame weeder
  fights". The club = `wand_club_wind` → `wand_club` (or `pose: "auto", club: true` with the wand in hand), reaching 40 past the fist.
- **`pitchfork`** stays the staff family (66): `pose: "auto"` picks `staff_up` / `staff_chop` / `staff_thrust` / `staff_sweep` by the head,
  `staff_ground_thrust` at a body on the floor (fight-gen `stab_down` / `chop_down`). At motion ≥ 16 (or prop `fight: true`) the fork is
  DRAWN tines-first along those poses with the tine tips at the striking point (before: upright in the hand) — `cast-items.md` "H2-E038
  items". No new blow poses; the matrix numbers are unchanged.

## Motion 15: the wrench (H2-E037 engine pass C3, 2026-11-19)
At h2/cast.json `motion: 15`, or a shot's `stage.motion: 15` (an episode at 14, e.g. H2-E037, uses the per-shot field), a `wrench` in the
striking hand (plain or `look: "torque"`) is the **bar family, len 23** — a short bar tool, so never the low sweep (`swing_low`); the
chop / swing / backhand / thrust / floor chop by the head's height with motion-8 variety among them. Below 15 `WEAPON.wrench` reads as
absent (strike `pose: "auto"` with a wrench stays what it was), so older wrench fights are unchanged. fight-matrix.mjs row `wrench`
(`minMotion: 15`): every situation ✓ (stand bar_backhand, crouch bar_thrust, kneel bar_backhand, lower bar_swing, higher swing_high,
floor bar_ground_chop).

## The hedge slasher (H2-E038 v08, 2026-11-20)

- **`hedge_slasher`** (Cass from Day 3) = the **bat** family, len 46 (`H2.MATRIX.WEAPON.hedge_slasher`, non-enumerable): the wide two-hand
  bat blows by the head's height — `bat_swing_level` (the wide horizontal swing), `bat_chop_high` (overhead), `bat_swing_high` (a stair
  above), `bat_swing_mid` / `bat_swing_low` (a crouch / kneel), `bar_backhand` (a stair below), floor `bat_chop` — with motion-8 variety.
  **A slasher never jabs** (like the axe): the auto pick and the variety leave out the thrust kinds (`bar_jab`, `bar_thrust`). Body blows
  knock down (`hit: { getup }`), head blows kill; her ORDINARY level adds the misses / set-ups ("usually two to a kill", fight-levels.md).
  The prop's drawing: cast-items.md "H2-E038 v08 items". reach-check TIP 46; combat-tiers: a hand weapon.
- Matrix (2026-11-20, stage `episodes/H2-E038_farmer_zombie/h2/_demo/v08_stage_ep` = E038 cast at motion 16, plate coop_yard_day,
  `--weapons slasher,bat,golf --sheet`): slasher 10 / 10 ✓ — stand `bat_swing_level`, crouch `bat_swing_low~u`, kneel `bat_swing_mid`,
  lower `bar_backhand`, higher `bat_swing_high~`, every floor cell `bat_chop`; bat / golf unchanged → `v08_stage_ep/h2/fights/matrix.md`,
  sheets `v08_stage_ep/h2/preview/matrix/snaps/`. fight-matrix.mjs row `slasher` (`minMotion: 16`).

## H2-E016: coupling pin, flanged mace, track bar, gavel (engine pass A, 2026-11-20)

New `H2.MATRIX.WEAPON` entries (non-enumerable: the table's listing is unchanged), all **bar** family — the auto blows of the bar table
(`swing_high` · `bar_chop` · `swing_low` · `bar_low` · floor `bar_ground_chop`, motion-8 variants, motion-14 halligan blows for len ≥ 30):

| prop | len | hold | notes |
|---|---|---|---|
| `coupling_pin` | 20 | two fists (cast-items "two-hand hold") | Exhibit Four as a short club: every bar blow is a two-hand swing |
| `mace` (`look: "flanged"`) | 48 | two fists | the city mace swung like a long club; halligan blows at motion ≥ 14 |
| `track_bar` | 62 | two fists | long bar: no one-hand `hal_hook`; a head on the FLOOR = `tbar_ground` (the end rammed down ≈ 75 ahead) |
| `scaffold_tube` | 64 | `two: true` | as the track bar |
| `gavel` | 12 | one hand | "one blow off a step": auto picks the bar blow by the head's height |

- **Bars of len ≥ 55** (`H2.MATRIX.E016.LONG16`): `candidates` drops `hal_hook` (a 1.4 m steel bar is not whipped one-handed into a temple);
  `pickBlow(…, { lying: true })` = `tbar_ground` / `tbar_ground_wind` (`bar_ground_chop` would bury the bar in the floor). fight-gen
  `chop_down` with such a bar in hand 1 writes `tbar_ground` too.
- The **mace's floor blow** stays `bar_ground_chop` (len 48 < 55): the head lands on the head, the two-hand hold keeps the staff above the floor.
- ORDINARY (the hero all story, Otis, Harriet): wide two-hand swings, the level's misses and back-offs as every bar (fight-levels.md); a
  written miss that rings off stone = `strike { …, miss: "ring" }` (fights-combat.md "Missed blows that ring"). Tess SKILLED with `hammer`
  (bar 18): auto blows + a `shove` body blow knock one sideways; a gate's bars between = place her at the gate (reach-check).
- **The baton** (`baton { tele: true }`, bar 24): the temple crack = an auto blow at a standing head; from the floor (knocked down) =
  fight-gen `stab_up` with the baton in hand 1 → POSE `supine_swing_wind` → `supine_swing` (on his back, the club swung up into the head of
  the one over his legs, `tool` = the weapon's len): write two beats — the first `kill: false`, the second the kill. Hand-written: `strike {
  target, pose: "supine_swing", wind: "supine_swing_wind", weight: "heavy" | "kill", pt: "head", step: false, tool: 24, hit: { push: 0 } }`
  with the dead `z_on_top` ≈ 10 units past his hip.
- **Otis's lantern** (`lantern`): an improvised club (bare tier) — `pose: "auto"` gives the boots (no WEAPON entry); write `bar_chop` /
  `bar_swing` (+ `tool: 10`) for the one lantern smash.
- Demo: `A_pin_fight`, `A_mace_fight`, `A_gavel`, `A_track_bar`, `A_tess`, `A_baton_lantern`, `A_baton_floor` in
  `episodes/H2-E016_lawyer_zombie/h2/_demo/e016_A_demo.json` — reach-check 15 / 15 blows land (misses are not measured).

## Motion 33: fight accuracy (2026-11-22)

Owner rule "every blow must reach", from the E038 / E018 backlog. h2/cast.json `motion: 33` (written by `h2-init`) or a shot's
`stage.motion: 33`. Below 33 every built shot draws as rendered. Engine: `channel/h2/src/stage/99b_motion_33_accuracy.js`.

- **A named weapon blow lands like `auto`.** A strike written BY NAME from a weapon family (`staff_chop`, `staff_thrust`, `bat_swing_mid`,
  `bar_backhand`, `cross` with the lab rod, `ext_*` …) at a standing dead one, with that weapon in the striking hand, is aimed by the
  matrix's striking point (the weapon's real length) ≈ 9 units INTO the head / chest and placed with the auto step-in (in to 18 units
  from its feet, back at most 24). Before, it used the old "furthest hand / tool end reaches its feet" rule: it never stepped back and
  ignored height — named pitchfork blows missed by 20–34 units, body blows from a porch deck by 12–38.
- **Height:** the knees fit the blow to the head / chest (± 6 / 10, `<blow>~d8`). When they cannot (a head well above / below the blow:
  a deck, a stair, a crouch, a thrust written at a standing head) the family's blow of the **same kind** that fits is drawn, else the
  nearest kind (thrust → chop → side → up; the butt end last), else the matrix's own answer for that height (`pickBlow`: a chest below a
  deck gets a low swing or a ground chop). A blow that fits the height but would need more than 24 units of step back takes another blow
  of the same kind that lands from there. The strike keeps the written name in `_named33`; `_aim33: [height, distance]` (attacker units).
- Left as before: `step: false` (a held spot, stair flights placed by slopeStrikes), duels with the living, clashes, combos, set-up
  blows, floor blows (the ground step-in), kicks, knees, shoves, fends, burns, cleaves, knife / sword / long-gun kits. `vary` is not read
  here: motion-8 variety still varies a written blow first (vary: false keeps it); motion 33 then aims what is drawn.
- **Variant names (any level):** `"<blow>~d8"`, `"~u6"`, `"~s2"` and chains (`"staff_thrust~d7~s2"`), as reach-check prints them, are
  valid pose names — made on first use like the engine makes them (before: "unknown pose", the shot failed to mount).
- **reach-check:** shots with `fend` / `pin` / `trip` / `takedown` / `clinch` steps are measured (they are strikes only after the
  mount); a fend is measured along the whole weapon (fist → end, "haft"), not from its tip.
- **fight-gen weapon profiles:** a blow written by kind (`swing`, `club`, `punch` with a rod / bar / bat / mace …) spaces the dead one for
  the weapon's real length (fight matrix `WEAPON` len) and writes `tool` on the strike — the lab rod no longer pushes the hero through
  the queue.
- Demo + regress set: `episodes/H2-E038_farmer_zombie/h2/_demo/m33_gen.mjs [motion]` → `m33_demo_33.json`, set `m33_check`.


## Bayonet thrusts (H2-E018 v13, 2026-11-23) — strike `pose: "bayo"`

Any motion level, opt-in by name (no gate number: motion 37 / 38 belong to other passes). Engine: `channel/h2/src/stage/99i_e018_fightfix.js`.
A carbine / rifle with `bayonet: true` in hand 1 (the shot's `prop`, not `prop2`).

- **`{ t, strike: { target, pose: "bayo", weight, pt? ("head"), step? } }`** — or `pose: "auto"` while that bayonet rifle is in hand 1
  (`bayonet: false` on the strike keeps the old butt / club auto blows). The thrust is aimed by the struck point like a motion-33 named
  blow: the rifle is raised to the cheek / held at the chest / dropped to the hip so the thrust runs **level or a little raised** at the
  head (never the steep `aim_up`: a head across a bench or a cabinet top is met straight on), the blade's point ≈ 9 units INTO the head
  along the thrust; he steps in (to 18 units from its feet) or back (≤ 24) to that range. `step: false` (a held spot: behind a bench, in
  a doorway, on a landing) — no step: the arms and the rifle make the reach from where he stands (the hand pulled back / pushed out ± 12).
- A body on the floor (lying / prone / supine floor poses, `rot` poses): a **downward** thrust along the forearm (`bayo_down~x..y..`,
  `reachTip` 40.4), placed by the ground-fight step-in on the head.
- Drawn poses: `bayo_thrust~x<hand x>y<hand y>a<gun angle>` (contact), `bayo_wind~…` (drawn back, same angle), made on first use;
  `bayo`, `bayo_thrust`, `bayo_wind` exist as level placeholders. The strike keeps `_bayo18: [height, distance, angle]` (attacker units).
  reach-check measures the blade from its point (the `thrust` in the name). Written `aim` / `aim_up` + `tool` strikes are unchanged.
- Kill falls: kind `thrust` (back / knees / thrown). Demo: `episodes/H2-E018_teacher_zombie/h2/_demo/v13f_gen.mjs` → `v13f_fight.json`
  shots `v13f_bayo_open` (placed, `auto` = bayo, a crouched one, one on the floor), `v13f_bayo_bench` (`step: false` across a bench).

## Motion 50 — a go before a strike (2026-11-28, E039 backlog)

At motion ≥ 50 a long step-in (> 14 units) right after a finished `go` is folded into that go (engine `99zb_fix50.js`): the attacker
walks straight to the spot the blow needs instead of stopping where the plan guessed and lunging the rest in the swing (E039
sh_s3_034_2: a back-off go, then a 146 px lunge in 0.25 s). The contact spot is the same. A walk that would have to hurry becomes a
run / sprint; a back-off that would now have to reverse becomes a plain walk facing the blow. Plans can still write the go to a
rough spot — but a go that is still walking when the blow's swing starts is left as it was (end the go before the wind-up).

## The spade (H2-E041 fix pass, 2026-12-02 — cast motion ≥ 52)

_E041 fight agents: "every automatic blow with Kade's spade comes out as a kick"._ The `spade` prop was never in the matrix (`pickBlow`
fell back to the boots). Now `H2.MATRIX.WEAPON.spade` = the **bat family, len 46** (the blade's middle past the fist, like the golf iron /
hedge slasher), read at cast motion ≥ 52 or a shot's own `stage.motion` ≥ 52 (`H2_MATRIX._shot52`); below that it reads as absent, so an
older spade fight draws exactly as before.
- `pose: "auto"` / fight-gen `hit` / the motion-8 variety give the two-hand long-tool blows by the head's height: `bat_swing_level`,
  `bat_chop_high`, `bat_swing_high` (a stair above), `bat_swing_mid` / `_low`, `bar_backhand`, floor `bat_chop` — and, unlike the axe /
  slasher, the **jabs with the blade** (`bar_jab`, `bar_thrust`, `bar_upper`, `bar_lunge`): a spade jabs. Body blows (`pt: "chest"`) knock
  down (`hit.getup`), head blows kill, as for every weapon.
- **Drawing:** the spade of a figure that FIGHTS in the shot (a strike / combo / fend / pin / trip / takedown / clinch step — or the prop's
  own `fight: true`) is drawn on the bat-v2 forearm frame (rig `PROPS.spade` with `fight52`, set by the mount pre hook `e041fix_spade`):
  handle on along the forearm, the T-grip 9 behind the fist for the second hand, the blade at the far end. A figure that only digs /
  carries keeps the old across-the-fist spade. In a scene cut into several shots, write `prop: { type: "spade", fight: true }` on the
  fighter in the shots around the fight too, so the spade does not change its hold at a cut.
- Counted everywhere a weapon is: combat-tiers (`weapon-kinds.mjs` MELEE: a real hand weapon → fight-level COUNT / FAST), fight-variety
  (blow kinds from the matrix), reach-check (TIP 46), foley (blunt), `H2.isMelee` (motion-21 stow / draw / drop), weapon-check.
- Spacing: a 46-unit tool lands from much farther than a kick — blows written at kick distance (E041 F14's stand-ins) fail reach-check
  exactly as a golf iron / slasher would there; space the striker for the long tool (or let `pose: "auto"` place it).
- fight-matrix.mjs row `spade` (`minMotion: 52`, guard `bat_stance`).

## The bike chain (H2-E042 pass A, 2026-12-02, opt-in)

Added in `channel/h2/src/rig/99zn_e042a_biker.js`: `H2_MATRIX.WEAPON.bike_chain = { fam: "bar", len: 36 }` (36-unit flexible heavy drive chain drawn along the forearm frame, or `{ type: "bike_chain", wrap: true }` knuckle-wrapped).
- `pose: "auto"` / fight-gen / motion-8 variety pick full bar-family arcs (`bar_swing`, `bar_backhand`, `bar_chop`, `bar_jab`, etc.), and `ride_strike` (Motion 52) swings it naturally from a cruiser saddle.
- Counted across all gates: `weapon-kinds.mjs` (`MELEE`), `reach-check.mjs` (`TIP: 36`), `HOME21` (`belt` / `belt2`), `TOOL_LEN21` (`18`), and `weapon-check` (51 matrix weapons, 0 gaps).

## Pole fighters (motion 54) — pin / fend / kicks of a long two-hand weapon (H2-E041 group F, 2026-12-02)

Gate `S.m54` (cast / shot motion ≥ 54); every older shot draws as rendered. Code `channel/h2/src/stage/99zo_e041F_pole.js` (mount
post hook `pole54` after the motion-26 `pin` / `fend` expansion, the pin hold after `FIX18.afterStrikes`) + one gated line each in
`40c_combat_strike_m14_m15.js` (knockAt) and `40d_combat_pistol_turn_e033_2f.js` (written-blow step-in). Long = the `staff` / `pole`
/ `sword` / `point` families (knife_pole, pike_pole, boat_hook, staff …; the pitchfork keeps its own motion-36 rules). Write the same
steps as before — `{ t, pin: { target, to, hold, kill } }`, `{ t, fend: { target, push } }`, a written kick — the engine now:
- **Faces the dead one.** The bearer's drive go of a `pin` and every short go of his without a `face` inside the hold / a fend's recoil
  keep him facing the dead one (a wall point a few px nearer him than the dead one's spot walked him backward and turned him round for
  the rest of the shot — E041 sh_s3_029_2 / sh_s3_034); the pinned body faces the bearer (driven back, not walked off), and stays in
  `z_pin_wall` until the kill / the end of `hold` (the hit's own recovery stood it free at T + 0.55 while he still held it).
- **Keeps the pole's reach.** A `fend` / `pin` at a dead one closer than the thrust reaches takes a quick step back first (fends
  included now: a close dead one had the whole pole through its body); one further than its range + 24 units walks in first (guard
  steps, 0.3–1.1 s, ending 0.38 s before the contact) instead of a 150–260 px skating step-in — skipped when he is busy (another go /
  blow in that window). A KICK written for a long-weapon holder from out of kick range (≥ 30 units more than the kick's own reach)
  is drawn as the family's fend thrust (`pole_mid` …) with the same hit / down; validate prints `pole fighter (motion 54): …`.
  Kick only from kick range (feet ≈ 48 units apart), or write the pole blow.
- **Aims at the LIVE spot.** A knock-back (hit `push`) is where the dead one is: the fend's push go starts there (it pulled the body
  back toward him to planned + push), the range step measures from there, and the pin hold keeps the LANDED contact distance. The
  step-in no longer counts a push that a later `go` of the body has already folded in (the renderer folds slides at each go — a sync
  go after a shove made the next blow step a push-length through the body, E041 F18), and every WRITTEN blow (kick, knee, shove …)
  now steps in to the knocked-back spot as reach-check measures it — `step: false` work-rounds are no longer needed.
- **Pin wall point:** keep `to` within ≈ 45 units of where the dead one stands — the drive is 0.22 s in the held thrust; further reads
  as a slide (fight-read SKATE) and validate warns. Walk them to the wall first for a longer drive.
Demo `episodes/H2-E041B_Fdemo/h2/_demo/f_pole.json` (FP_pin · FP_fend · FP_shove (the far-wall warning) · FP_ally · FP_kick).
Not covered: a body moved by `attach` (a drag) is still aimed at its planned spot; a blow from BEHIND a dead one recoils its body
toward the striker (the hit jolt leans "back"), so a placed thrust at its back lands ≈ 17 units deep in reach-check (FP_ally).

## Pole reach fitted to the gap (H2-E043 pass D, 2026-12-04, opt-in, any motion level)

A long-pole blow (pole / staff / sword / point family: boat_hook, pike_pole, knife_pole, light_pole, staff …) written with **`reach: "fit"`**
on a `pin` / `fend` / `strike` keeps the bearer on his WRITTEN spot — no step-in (as `step: false`), no keep-range step back, no motion-54
walk-in — and slides the pole through his hands instead (the rig's `pslide`: choked up / run out) so the lead end lands on the body: variant
pose `<blow>~r<n>` (n = units slid; the lead-in pose, the thrust and a pin's held thrust share it). Caps: run out ≤ the butt behind the rear
fist (boat hook / pike poles 10, light_pole 60), choked ≤ 110 (the lead end still ≥ 40 past the fist; the rest of the shaft sticks out behind
him) — past a cap S._e43dwarn lists it and reach-check shows the miss. Code `channel/h2/src/stage/99zs_e043D_pole.js`.
`{ "t": 1, "pin": { "target": "d6", "to": [1215, 1032], "hold": 1.7, "kill": false, "reach": "fit" } }` ·
`{ "t": 2.3, "strike": { "target": "d6", "pose": "pole_jab", "pt": "chest", "down": false, "hit": { "push": 5 }, "reach": "fit" } }`
(E043 sh_s6_034 / 035: 30 / 18 units out → 0.8 / 4.5). Demo `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_D/d_pole_fit.json`.

## Hand-0 bar + low axe chops (H2-E045 pass C, motion 55, 2026-12-06)
Rig `channel/h2/src/rig/99zv_e045c_items.js` + stage `99zv_e045c_2fight.js` (the per-mount switch `H2.MATRIX.E45C.on` = shot / cast motion
≥ 55); demos `episodes/H2-E045_parish-priest-shrine_zombie/h2/_engine_C/c_bar.json`, `c_chop.json`. Below motion 55 nothing changes.
- **Left-hand bar** (a bar / bat family weapon in hand 0 = `prop2`: steel_bar, pry_bar, fire_axe, hammer, baton, hatchet, ice_axe, crash_axe,
  machete, bat …; Bastien with his right arm in a splint): a `strike { pose: "auto", hand: 0 }` takes the family's blow MIRRORED onto arm 0
  (`bar_chop_l`, `swing_low_l`, `bar_low_l`, `bar_ground_chop_l` …, winds `_l`; motion-8 variety picks among `VARIANTS.bar_l` / `bat_l`), sized
  and placed by the hand-0 tip at the weapon's length, its smear on hand 0. Before, it took the hand-1 blow and missed a standing head by ≈ 21 u.
  `{ "t": 0.8, "strike": { "target": "d1", "pose": "auto", "weight": "heavy", "hand": 0 } }`. A hand-written `_l` blow is kept as written.
  reach-check measures hand 0 with its own prop2 (before: the bare fist).
- **Low axe chops:** a short chopping tool (ice_axe, hatchet, crash_axe, machete) at a head on the floor picks, among `bar_ground_chop` and the
  deeper `axe_floor45a` / `b` / `c` (each also `_l`), the one whose END at the tool's own length is nearest the head (bar_ground_chop measured
  every tool at 34: the ice axe stopped ≈ 8 u, the hatchet ≈ 16 u short of a head on a nearer ground line, MK2 sh_s9_018).
- **Fitted knees move ik arms:** a fitted variant `<blow>~dN` / `~uN` of a pose whose arms are placed by `ik` (swing_low, swing_high …) now moves
  the ik targets with the body (name `…~dNk`) — before, the hand stayed put while the knees bent, so the end did not drop to the head.

## Zombie attack family (motion 57, 2026-12-08)
Rig `channel/h2/src/rig/99zzb_zombie_attacks.js` + stage `99zzb_zombie_attacks.js` (gate `S.m57`: `cast.motion >= 57`, `stage.motion >= 57`, or `stage.zombieAttacks`).
- **Why:** unarmed living fighters with `pose: "auto"` take `boot` kicks (`roundhouse`, `front_kick`, `stomp_head`), which looked wrong when a planner wrote `pose: "auto"` on a zombie (`kind: "zombie"` / `turned: true`).
- **What `pose: "auto"` picks for a zombie (high → floor):** `z_claw_high` (`-78`) · `z_claw_swipe` (`-67`) · `lunge` (`-61`) · `z_lunge_low` (`-42`) · floor `z_pounce_floor` (`-8`, winds `z_lunge_wind` / `z_claw_wind`); `VARIANTS.zombie` mixes those standing lunges/claws cleanly with zero kicks or weapon smears.
- **Gate (`validate.mjs` `ZOMBIE_MARTIAL`):** hard error on any zombie using human martial-arts or weapon poses (`*kick*`, `roundhouse`, `jab`, `cross`, `hook`, `uppercut`, `pole_*`, etc.) or `strike: { pose: "auto" }` at `motion < 57`.
