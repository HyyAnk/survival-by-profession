# H2 guide module — close-quarters

Close-quarters fighting (H2-E029 CQB kit): two hands two things (`prop2`), per-arm pose layers (`arm0` / `arm1`), gunfire that aims only the gun arm (`turn: false`), twin knives and their poses, sheaths, holster, pistol in one or two hands, strikes with either hand and against several targets with a turn between, bodies over rails / down stairs / dragged, the shotgun pump, dry fire and the gun as a club.
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; strike / combo / hit / down / reach basics are in `guide/fights-combat.md`).

Code: rig.js block `// ===== H2-E029 CQB kit =====` (props, body items, poses, J.cqb, H2.toolTip of either hand) + stage.js block of the same name
(steps, arm layers, gunfire turn:false, fall_off / tumble / drag / throw_over). Everything is additive: every older shot renders the
same SVG frame for frame (`node pipeline/h2/regress.mjs compare --set e029_pre`: 612 shots of E021/E023/E026/E027/E028 + their demos).
Demo (test shots, not the video): `episodes/H2-E029_assassin_zombie/h2/_demo/cqb_demo.json` from `cqb_demo_gen.mjs`, run with
`node episodes/H2-E029_assassin_zombie/h2/_demo/cqb_run.mjs preview|strip|contact|validate|reach` (flat demo plates `cqb_plates.py`;
strips `_demo/cqb_strip_<shot>.jpg`, pose catalog `_demo/cqb_catalog.jpg`, contact frames `_demo/cqb_contacts.jpg`).
W01 rules hold: no blood, nothing cut — a blade kill is the dry dust puff, the body drops and lies still with closed eyes. Only head
blows / head shots kill; body blows knock the dead down (`hit.getup` + `rise`, fights-combat "Knocked down").

## Two hands, two things
- Actor field / Step `prop2` = what hand 0 (the LEAD hand in side view) holds; `prop` stays hand 1 (the REAR hand). Same forms as
  `prop` (string | `{ type, … }` | null), same PROPS, drawn in every view, carried through walks, runs, cycles and falls (`down` keeps both
  in the hands). Never `prop: { hand: 0 }` together with `prop2` (validate: error).
- A two-handed gun pose (`aim`, `ready` …, support hand on the handguard) plays ONE-HANDED while hand 0 holds a prop2: the support arm
  keeps its own pose angles.
- The assassin: `prop: { type: "pistol", halo: true }` (right hand) + `prop2: { type: "combat_knife", color: "#17181b", short: true }`
  (left), or a knife in each hand. Hand 0 / hand 1 = left / right for him (side view facing right).

## Per-arm pose layers — `arm0` / `arm1`
- Step `arm0` / `arm1` (or actor field): `"<pose>" | { pose, aim?, blend? (0.15) } | null` — that arm (shoulder → elbow → hand +
  its prop) takes its angles from the named pose (figure frame: an arm along `aim` stays on that line whatever the body leans; it turns
  with a lying / tipping body), the rest of the body from `pose` / the cycle / the strike. Persists until changed; `null` (+ optional
  `armBlend`) blends the arm back to the body's pose. Works in walks and runs (the gun arm stays up while the legs run), under
  `strike` / `combo` of the OTHER hand, under hit / jolt recoils. Side-view poses only (a layer on a front-view body looks odd).
- `aim` = the pose's argument: for `pistol_aim` / `pistol_aim_back` the gun angle (deg, 0 level forward, + down, 180 back).
- The signature beat: `{ pose: "blade_brace_l", grip: { actor: "<zombie>", at: "neck", hand: 0 } }` (the left blade braced in the one in
  front) + `{ arm1: { pose: "pistol_aim", aim: 182 }, lookBack: true }` — or simply gunfire `turn: false` (below), which writes the arm
  and the head for you.
- Step `lookBack` `true | tilt` (or actor field): the head turned back over the shoulder (the head drawing mirrored: the face looks behind
  while the body faces on; tilt + = looking down behind). `false` turns it forward again. `pistol_aim_back` turns it by itself.

## Gunfire that aims only the gun arm — `turn: false`
`{ type: "gunfire", actor, shots, target | targets, pt?: "head", turn: false, hand?: 0|1, pose?: "pistol_aim", lead?: 0.2, hold?: 0.6 |
false, kick?: 14 }` — the shooter keeps its facing and pose (a blade braced in the one in front, a run, a crouch); the arm that holds
the gun (prop → hand 1, prop2 → hand 0; or `hand`) swings onto the bore angle `lead` s before each round (blend ≤ 0.16 s) — any angle,
behind you too — the head turns back when the target is behind (|bore| > 100°), the muzzle flash, tracer and the target's bullet `hit`
work as aimed gunfire (fights-combat "Aimed gunfire"); the recoil is on the ARM (the forearm flicks the muzzle up `kick`° and settles in
≈ 0.16 s; a tiny body jolt). `hold` s after the last round the arm comes back (0.3 s) and the head forward; `hold: false` keeps the aim.
Default (`turn` absent) = the old behaviour (the shooter turns, the whole pose swaps). The ±40°-of-level advice stays for the picture:
behind-the-back shots are level-ish by staging (target on the same ground line). `reach-check.mjs` prints each round's bore angle, the
target point and how far the bore passes from it (0.1–1.7 units in the demos).

### Aimed pistol fire that turns the shooter (H2-E030 engine pass G, 2026-11-08)
From H2-E030 on (`h2/cast.json` `episode` ≥ E030), a gunfire WITHOUT `turn: false` whose gun hand holds a one-hand `pistol` (prop → hand 1,
else prop2 → hand 0, or `hand`) no longer takes the long-gun aim pose: the shooter turns to face each target (`face` step ≈ `lead` + 0.06 s
before the round) and the ARM aims exactly as `turn: false` does (arm layer `pistol_aim` | gunfire `pose`, arm kick, the arm down `hold` s
after the last round). Before, the pistol sat at the shoulder in the rifle stance (`aim`; motion 7 `aim_ground` at a low target) with the
support hand reaching past its muzzle — aimed down a stairwell it read as pointing UP. Facing left and right now aim alike, any angle
(down a stairwell, at a body on the floor, level, up a flight). Gunfire `oneHand: true` opts an older episode in; `oneHand: false` keeps the
old long-gun stance. Long guns are unchanged.
Also from E030 (both aimed paths, long guns too): the aim reads the shooter's and the target's scale on their OWN ground (`ground` /
go `ground`: a landing, a stair flight, a deck — the plate's main ground gave 10–20° errors there) and, on a ground with `steps`
(motion 6), the body lowered onto its treads. Stair `line`s of more than two points: the tread model now runs from the first to the LAST
point (it stopped at the 2nd point: a figure on the upper treads stood far below the flight) — E030 on, older episodes as rendered.
Measured (demo probe, 300+ rounds on a landing, a flight, the floor, both facings): the bore passes ≤ 1.5 units from the target point.
Demo `episodes/H2-E030_unemployed_zombie/h2/_demo/G_pistol.json` (sheet `h2/preview/G_pistol/`). Staging note: a figure on a flight
behind its handrail occluder aiming UP the flight hides its arm behind the rail — aim across the rail, or from the landing.

## Knives, sheaths, holster
- Motion 21: knife / pistol / tool slots in a body `loadout` (`chest_knife`, `hip`, `thigh`, `belt`) with the generic `draw` / `stow` /
  `swap` steps — guide/cast-items.md "Loadout, slings, swaps (motion 21)". `draw_pistol` / `draw_knives` work as before.
- Prop **`combat_knife`** new options (any of them switches to the CQB drawing: a touch bolder, a bright steel edge, a pale rim round a
  dark blade so a black knife reads over a dark sleeve / a black glove / a night plate; `halo: false` = no rim): `color` (assassin
  `#17181b`), `short: true` (point 10 units from the fist; long 12.6), `reverse: true` (icepick grip: the blade out of the little-finger
  side, ≈ 96° from the forearm). A CQB pose sets each hand's blade angle itself (a hook stab turns any knife into the icepick grip); a
  reverse knife keeps its own grip in poses written for the forward grip. Old knives (`{ type: "combat_knife" }`) draw as before.
- Prop `pistol` `halo: true | "<colour>"` = the same pale rim (draw_pistol sets it).
- Body **`knife_sheaths`** `{ color?, short?, reverse? }` — two black sheaths crossed at the small of the back, a handle toward each hand
  (side view: a small X behind the lower back; back view: the X over the garment, handles out to each hip; front: hidden). A handle
  disappears while that hand holds a combat_knife (hand 1 ↔ prop, hand 0 ↔ prop2). `short` / `reverse` / `color` go to the knives
  `draw_knives` puts in the hands. List it AFTER the garment.
- Body **`holster`** `{ side?: "right", color? }` — black holster on the hip, the pistol grip up and back out of it; empty while a hand
  holds a pistol. Side view: the near hip; front: the figure's right hip = screen left (face 1); back: screen right.

## Poses (side view facing right; limb 0 = LEAD hand, limb 1 = REAR hand; `_l` strikes with hand 0, `_r` with hand 1)
Every blade blow carries `reachTip` (the knife point) and its striking hand: the strike step-in, the smear and `reach-check` measure from
THAT hand's blade (short knives: the stage swaps the blow to its `__short` twin, reach −2.4). Reach = feet to the furthest point, rig
units (long knife / short knife) — a target's feet stand at reach + 2:
| Pose (wind = `<pose>_wind`, e.g. `blade_thrust_l_wind`) | What | Reach long / short | Point at (x, y) |
|---|---|---|---|
| `twin_guard` | low stance, lead blade forward at chest height, rear blade raised by the cheek | – | – |
| `twin_guard_front` | front view: both blades out low and wide | – | – |
| `blade_thrust_l` / `_r` | straight stab at head height (temple / eye): the kill | 41.8 / 39.4 | 42, −86 |
| `blade_hook_l` / `_r` | reverse-grip hammer stab down into the side of the head (wind: the fist raised over the head) | 36.0 / 33.7 | 36, −83 |
| `blade_up_l` / `_r` | upward under the chin, very close (wind: the fist low at the belt) | 25.9 / 25.1 | 26, −79 |
| `blade_slash_l` / `_r` | flat backhand cut at head height (wind: the fist at the rear shoulder, blade back) — the smear makes the arc | 40.4 / 37.9 | 40, −86 |
| `blade_low_l` / `_r` | down at one on the ground / crawling / climbing at your feet (deep crouch) | 34.5 / 33.8 | 35, −2 |
| `blade_brace_l` / `_r` | that forearm braced on a zombie's throat at arm's length, its blade in it (+ `grip: { actor, at: "neck", hand }`) | – | – |
| `blade_cross` | both forearms crossed high, the blades an X: catching a lunger at the neck | 26.9 / 25.7 | 27, −94 |
| `twin_turn` | front view, mid-turn, both blades out wide and up — mirror-symmetric, so the facing flip inside the turn shows no arm swap (~0.15 s between blows at both sides) | – | – |
| `twin_turn_wide` | front view, one blade high, one low: a HELD beat ("blades high and low"), never across a facing flip | – | – |
| `knife_draw_both` | both hands behind at the sheath handles | – | – |
| `holster_reach` | the hand at the holster grip (draw / holster run it as an arm layer) | – | – |
| `pistol_aim` (arg aim) | one hand, the arm straight along the gun | – | – |
| `pistol_aim_back` (arg aim, 182) | torso forward, the arm back over the shoulder, head turned back | – | – |
| `pistol_point_blank` (arg −32) | bent arm, the muzzle at arm's length under a chin | – | – |
| `pistol_low` · `pistol_click` | ready (muzzle down) · the empty click (wrist up) | – | – |
| `pistol_aim2` (arg aim) | both hands, shooter's stance (only when hand 0 is empty) | – | – |
| `heave` · `pulled` | arms thrown up and forward (throw_over) · a victim leaning back from a grip, heels skidding, clawing at the arm | – | – |
| `gun_club_wind` → `gun_club` | a long gun swung by the barrel like a bat (shotgun / carbine / marksman; reachTip 40 = by the butt) | 59.6 (shotgun) | 60, −84 |
| `aim_prone_rail` | prone, the scoped rifle resting on a low rail: rail top ≈ 100 units ahead of the feet, 9 units up | – | – |
| `cqb_ball` · `cqb_flat` | the tumble's tucked shape · straight (lie_back without its turn) | – | – |
Every name: `blade_thrust_l` · `blade_thrust_l_wind` · `blade_thrust_r` · `blade_thrust_r_wind` · `blade_hook_l` · `blade_hook_l_wind` · `blade_hook_r` · `blade_hook_r_wind` · `blade_up_l` · `blade_up_l_wind` · `blade_up_r` · `blade_up_r_wind` · `blade_slash_l` · `blade_slash_l_wind` · `blade_slash_r` · `blade_slash_r_wind` · `blade_low_l` · `blade_low_l_wind` · `blade_low_r` · `blade_low_r_wind` · `blade_brace_l` · `blade_brace_r`.
The stage swaps a blow to its short-knife twin by itself (`blade_thrust_l__short` · `blade_thrust_r__short` · `blade_hook_l__short` · `blade_hook_r__short` · `blade_up_l__short` · `blade_up_r__short` · `blade_slash_l__short` · `blade_slash_r__short` · `blade_low_l__short` · `blade_low_r__short` · `blade_cross__short`: reach −2.4).
Own CQB poses: `H2.CQB.cqbPose(body, [arm0, arm1], { hand, tip, look, club, rev })` with arms `{ T: [x, y] (the fist), elbow?, blade:
deg (the knife's direction) } | { aim, bend? } | { a, e }`.

## Steps
- Step `draw_knives` `true | { hand?: "both" | 0 | 1, dur?: 0.45, to?: "twin_guard", prop? }` — hands behind to the sheaths, the knives
  appear in them at t + 0.2·k (the handles vanish), then `to`. One hand: an arm layer (`to` = that arm's layer pose; none = back to the
  body pose). SFX `knife-draw-whisper` at t + 0.2. Step `sheathe_knives` `true | { hand?, dur?: 0.5, to?: "stand" }` (gone at t + 0.28·k).
- Step `draw_pistol` `true | { hand?: 1, dur?: 0.35, to?: "pistol_aim", aim?, prop? }` — an arm layer: the hand to the holster, the
  pistol (halo) in it at t + 0.15·k, the arm into `to` (the layer stays: clear it with `arm1: null`). SFX `holster-draw`.
  Step `holster_pistol` `true | { hand?, dur?: 0.4 }` (gone at t + 0.22·k).
- Step `pump` `true | { dur?: 0.35 }` — rack the shotgun: the support hand slides the fore-end back 5 units and forward (cycle
  `shotgun_pump` on the gun pose held before), a small jolt. Standing (a cycle does not run during a `go`). SFX `shotgun-pump`.
- Step `dry_fire` `true | { hand?, amp?: 9 }` — the click: no flash, the gun hand jerks. SFX `gun-dry-click`.
- Step `throw_over` (attacker) `{ target, rail: y | [x, y] (the rail top, stage px), dur?: 0.6, to?: [x, y] | null, fall?: { dur, spin,
  drop, hide, dead }, recover? }` — grip the shoulders (`grapple`) → `heave` at t + 0.45·dur → the target's `fall_off` starts then (it
  tips away from you about the rail top) → grip let go at t + 0.6·dur → recover at t + dur + 0.1.
- Step `fall_off` (victim) `{ to?: [x, y] (the middle of the lying body on its floor) | null, drop?: 1400 px, dur?: 0.8, spin?: 0.5,
  pivot?: [x, y] units (the rail top; default [∓7, −54]), dir?: −1 (− over backwards, + pitching forward), dead?: true, hide?: true,
  slope?, puff? }` — 30 % of dur tipping over the pivot (to ±100°), then falling with gravity (ease-in), slowly turning, lands lying on
  its back / front (whichever its turn ends nearest), eyes closed (dead), a ground puff; `to: null` keeps falling `drop` px and hides.
  It replaces the kill's own drop. Give `z` so the body passes in front of / behind the rail occluder. SFX `body-drop-carpet` /
  `body-drop-concrete` at t + dur.
- Step `tumble` (victim, at the blow's contact + 0.17) `{ to: [x, y] (the hip of the lying body), dur?: 0.9, spin?: 1, knock?: ["<key>" |
  { actor, hit }], slope?: "auto", dead?: true }` — rolls backward down the slope about the hip (tucked, then straight), lying on its
  back at the end (`slope: "auto"` tips it onto the plate's stair line). Each `knock` actor takes a hit when the rolling hip passes 10
  units before it (default light + 10-unit stumble back; give `hit: { down, getup }` to fell it).
- Step `drag` (dragger) `{ target, at?: "ankle" | "collar" | <body point>, to: [x, y], dur? (distance at 22 units/s), hand?: "both",
  alive?, end?: "stand" }` — steps to the grip (0.3 s; beyond the feet for ankles, beyond the head for the collar — give `to` on THAT
  side), grips at t + 0.3, the body's legs (ankle) / shoulders (collar) come up into the hands (down styles `cqb_ankle` / `cqb_collar`, back flat with `cqb_ankle_off` / `cqb_collar_off`), walks backward in `drag_back` (legs
  stepping backward: cycle `cqb_drag`) from t + 0.45, the body slides along (attach, a small wobble) with its eyes shut, let go at the
  end: the body settles flat. A living person pulled along: use `grip` + `attach` yourself.
- Victim pose **`pulled`** — a zombie dragging a person by the waistcoat / hair: zombie `grip: { actor, at: "chest" }` + a `go` backward
  (`go.pose: "grapple"`, `face` kept), the person `attach: { to: <zombie>, dx }` + `pose: "pulled"` + a struggle + `grip: { actor:
  <zombie>, at: "hand1" }` (hands clawing at its arm). Release both with `attach: null` / `grip: null` when it drops.

## Strikes with either hand, against several targets
- **`strike.hand: 0|1`** = which hand strikes (default: the CQB pose's own hand, else 1): the step-in, the smear, reach-check measure
  from that hand's tool (a knife along its real blade, short or long).
- **`strike.face: ±1` (+ `turn`: 0.15)** — the attacker plays `twin_turn` for `turn` s before this blow's wind-up / swing and the
  facing flips in the middle of it; the blow recovers into the pose held before the turn.
- **`combo` hits may name their own `target`, `hand`, `face`** ("left blade, the first drops; right blade, the second"): such a combo
  is written out as single strikes, so each target falls on its own hit (a target hit again later in the run is not felled early).
  Timing of a turned hit without a wind-up: turn 0.15 + swing 0.1 (kill / heavy) → keep `gap` ≥ 0.69 after a kill (hit-stop 0.167 +
  catch-up 0.27 + turn + swing).
- **The white flash** (fix 2026-11-06: quick kills washed the frame white again and again): strike / combo-hit **`flash: false |
  <alpha>`** on any blow. A CQB blow (a CQB pose, or a run of blows) flashes lighter (kill 0.2, heavy 0.14) and not at all when another
  flash fired on the shot less than 1.2 s before — one clean flash on the first kill of a run. Old poses keep their flash.
- Every blade kill also gets the dry dust puff on the struck body; the club keeps the melee burst only. No camera shake (`cam: true` only
  for a rare hero blow).

## Recipes (the story's beats)
- **Stair top, one body wide** (Day 0): hero on the landing in `twin_guard`; each dead walks up to the landing edge (same ground line)
  and is met: `blade_thrust_l` (kill) → `blade_hook_r` (kill, `down: { style: "back", slope: "auto" }`) → `blade_thrust_l` + on that one
  `tumble: { to, knock: [the two behind] }` at contact + 0.17. ~0.85 s a blow. Demo `cq_f1_stair_top`.
- **Corridor hold, knife + pistol** (Day 0, 10th floor): `prop: pistol, prop2: knife, arm1: "pistol_low"`; stab the near one with the
  left blade; gunfire `turn: false` at the far one (the arm swings up, then down); a close one `blade_up_l`; the one from behind:
  gunfire `turn: false` (arm back, head back). Demo `cq_f2_corridor_hold`.
- **Hold one side, save the other** (Day 19 / 31 / 45 / 55): `blade_brace_l` + `grip: { at: "neck", hand: 0 }` on the one in front
  (it struggles at arm's length: feet ≈ 38 units apart), `draw_pistol: { to: "pistol_low" }`, gunfire `turn: false` at the one
  dragging the teammate behind you; then `grip: null` and a left-blade kill. Demo `cq_f3_signature`.
- **Over the rail**: `throw_over: { target, rail: [x, y], to }` (demo `cq_f4_throw_rail`). **Clear the doorway**: teammates `drag` the
  bodies by the ankles / collar (`cq_f5_drag`). **The doorman's shotgun**: gunfire → `pump` → gunfire → `dry_fire` → `gun_club_wind`
  → strike `gun_club` (`cq_f6_shotgun`). **Draws**: `cq_f7_draws`. **Turn through four** (Day 31): one combo with a target and `face`
  per hit (`cq_f8_twin_turn`). **Running with the gun up**: `arm1: { pose: "pistol_aim", aim }` + a `go` (`cq_f9_run_aimed`).
- SFX names to request (h2-merge generates missing ones): `knife-draw-whisper`, `knife-swish` (each blow, at the swing), `knife-stab-dull`
  (contact), `pistol-shot-indoor`, `pistol-shot-outdoor`, `gun-dry-click`, `holster-draw`, `shotgun-pump`, `body-drop-carpet`,
  `body-drop-concrete`.

## Tempo "fierce" (owner 2026-11-06: fights must never hesitate) — the default
A `strike` / `combo` / `hit` with `tempo: "fierce"` keeps its pose and weight but drops the cinematic hold: wind-up × 0.4, hit-stop
≤ 2 frames, catch-up × 0.4, follow-through and recover blend × 0.5 (engine `strikeW`; no tempo = the old timing, older episodes stay
identical). fight-gen writes it on every blow and runs lanes at `gait: "run"` unless the fight file says `"tempo": "cinematic"`.
Spacing then: a kill every ≈ 0.45 s is possible (hold 0.067 + catch 0.11 + wind 0.17 + swing 0.1). Gate every fight with
`node pipeline/h2/fight-tempo.mjs <ep dir> [--part N | --file <fragment>] --gap 0.4`: START (idle at the cut-in under threat), GAP,
WAIT (guard held > 1 s before a blow), SITDUCK (shot at in the open), LATE (the dead close in, he fights only next shot).
LATE counts as his action (2026-11-23, H2-E018 v13) also his extinguisher cloud (an `ext_blast` with `follow` / `actor` / `by` = him) and,
under an ally's cover fire in the shot, getting a gun into his hands (`draw` / `draw_pistol` / `sling_front` / `swap`, a `prop` step to a gun).
Pass 2F (H2-E033, 2026-11-11): START / GAP count only the time some dead one is LIVE — not after it is killed (a kill strike / round /
dead `down`) and not while it SITS knocked down (strike `hit.getup`, `down { alive }` until its `rise`, a sitting start pose until it
moves): a hero who kills one and lets a knocked-down one get up first is no longer a GAP (demo `h2/_demo/E2F_tempo.json`). A shot
with no dead actors on screen (a door held against them) is gated as before.
H2-E036 (2026-11-16): a dead one is LIVE only once it is ON SCREEN — `hidden` until its `show` / `fadeIn` step (the dead behind a
closed door), `hide` / `fade` to 0 ends it, a `wall_out` / `emerge` (no `below`) counts from its step, a start x off the 1920-px plate
from the moment its `go` crosses the edge (a sleeping hero is no START before the door bursts). gunfire `bursts: [[t0, n, gap?]]`
count as rounds at their times (gap by the gun: rifle 0.11, hmg 0.085, pistol 0.25 …) — write MG fire as bursts, not shot lists.

## Fight choreographer — `pipeline/h2/fight-gen.mjs` (the standard way to stage a fight)
Write a compact choreography; the generator writes the shot: every actor, step, gunfire object, SFX cue and a calm camera, merged into
the part file by shot id. It places every zombie where its blow lands (reach read off the engine's own pose geometry, the same rule as
the strike step-in: reach + 2 units), times it to lunge in as the blow lands, queues them one body wide at a choke, adds the turns
between sides, the falls / tumbles / throws, the drags, the grabs, and checks that the beats fit the shot.
- `node pipeline/h2/fight-gen.mjs <ep dir> <shot id> --dry` — the timeline + warnings, writes nothing.
- `node pipeline/h2/fight-gen.mjs <ep dir> <shot id> --check` — write + validate + reach-check (the bore line of every round too).
- `node pipeline/h2/fight-gen.mjs <ep dir> <shot id> --strip` — write + a 9-frame strip → `h2/fights/<shot id>.strip.jpg` (LOOK at it).

Input `<ep>/h2/fights/<shot id>.fight.json`. Output: the shot in the part file that holds it (`--part h2/parts/pNN.json` when none does;
created if missing) gets `stage.actors` / `objects` / `crowd` / `grounds` / `cam` and `sfx`; generated items carry `gen: "fight"` and are
replaced on every run, everything else in the shot (plate, occluders, a plate_fade, hand-added actors) stays. Duration = shots.json `dur`
(or `"dur"` in the file). Exit 1 and nothing written on any ERROR.

**Fields** (positions: `[x, y]` stage px or a plates_meta `spots` name; times: seconds or `"NN%"` of the shot):
- `hero` `{ who: "you", key?, at, face, hands: "twin" | "knife_pistol" | "knife" | "pistol" | { "0": prop, "1": prop }, pose?, ground? }`
  — knives take the cast's `knife_sheaths` (colour, `short`); the pistol gets `halo`.
- `team` `[{ who, key?, at, face, pose?, prop?, prop2? | hands?, expr? }]` — teammates (beats `by` their key).
- `lanes` `{ "R": { side?: 1, n?, from?, choke?: true, gap?: 0.45 (× figure height between queued), gait?: "shamble" | "walk" | "run",
  ground?: "<grounds name>" (a stair flight: slots and spots on its line), clear?: "<key>" | ["<key>", …], clear_to? }, "L": … }` —
  `choke: true` = one body wide: the queue stands slot behind slot, moves up a slot as the one in front drops, the next lunges in from
  slot 1 (with `from` the whole queue walks in first). `choke: false` = open floor: each comes straight in from `from`, starting just far
  enough out to arrive on time. `clear` = teammates take turns walking to each body and dragging it clear by the ankles to `clear_to`
  (≈ 3 s per body per teammate: two clearers keep up with one kill per ~1.5 s; the rest lie where they fell — warned).
  **On a stair lane (2026-11-23):** with `ground` every queued slot, the off-frame / default `from` and an open-floor walk-in start stand on the
  flight's line (an explicit `from: [x, y]` is kept as written). A NAMED standing blow (thrust / slash / club …) at a dead one more than ≈ 12 %
  of a figure height above / below the attacker on that line becomes `hit` (the fight matrix picks the blow for its head; printed as
  `· beat N: thrust → hit`); `exact: true` on the beat keeps the written blow. **`offWalk` is written by itself** for every fighter on a named
  ground with a line (stair flight, wall top, roof) or whose places in frame are mostly outside the plate's walk area (printed as
  `offWalk: …`); `offWalk: false` on the actor / dead entry keeps it off.
- `dead` `[{ id, lane, who? (a world variant), enter?: "walk" | "climb", from?, pose? }]` (or just `lanes.<L>.n`; beats with `target:
  "auto"` take the next one in the lane). Zombies with no beat form the living queue (they shuffle and sway, never frozen).
- `beats` `[{ t, by?: hero, kind, target?: "auto" | id, lane?, hand?: 0|1, kill?: true, wind?: false, after?: "fold" | "tumble" |
  "over", knock?: 2, rail?, to?, flash?, turn?, until? }]`:

| kind | does |
|---|---|
| `thrust` `hook` `up` `slash` `low` `cross` | a blade blow with that hand (`hand`; twin knives alternate 0 / 1). Kill = head (W01); `kill: false` = a body blow → knocked down, gets up (`getup`). `wind: false` = a fast follow-up without wind-up. A target at the other side → a `twin_turn` before it (no wind-up). `low` on a climber (`enter: "climb"`) puts its head on the point at the edge |
| `brace` | `blade_brace_<l|r>` + the hand on its neck; it struggles at arm's length until `until` or the next blow on it (then it surges in: the finish) |
| `shot` `shot_back` `point_blank` | the hero's one-hand gun: gunfire `turn: false` (the arm aims, back over the shoulder too) with `target` |
| `fire` | a teammate's gun: aimed gunfire (turns to it); a pistol fires `turn: false` |
| `club` `punch` `kick` `shove` `swing` | `gun_club` · `cross` (a long gun in hand: a `butt_strike`) · `front_kick` · `shove` · `bar_swing` (extinguisher); body blows knock down + rise unless `kill: true` |
| `throw_over` | grip, heave, over `rail` (a plates_meta `rails` name or `[x, y]`); lands at the rail's `drop_to` (or `to`; `"off"` / null = falls out and hides) |
| `drag` | a teammate drags a body (`target`) by `at` ankle / collar to `to` |
| `pump` `dry` `draw_knives` `draw_pistol` `holster` `sheathe` | the steps of the same names (`draw_pistol` → `to: "pistol_low"`) |
| `move` | `by` goes `to` (gait run) |

  `after: "tumble"` rolls the killed body down the lane `dist` (1.5 figure heights) into the next `knock` queued (the first of them goes
  down and gets up); `after: "over"` + `rail` tips it over a rail; in a choke the dead fold where they stand unless `after` says.
- `grabs` `[{ zombie, who, at?: "chest", t, pull?: [x, y] }]` — the zombie gets the teammate and drags it away; the teammate leans back
  (`pulled`), clawing at its arm; both let go the moment that zombie drops (the beat that kills it).
- `crowd` — engine crowd entries passed through (a crowd that keeps coming behind the fight). `cam`: `"auto"` (default: the hero, the
  team and every fighting zombie framed full, figures ≈ 40 % of the frame height, a 3 % drift, no shake) | `{ from, to }` | `"keep"`.
  `indoor` (true) / `floor` ("carpet" | "concrete" | "water") pick the SFX; `fit: "none"` forbids squeezing; `mix` = zombie variants.

**What it guarantees and checks.** Every blow: the target's feet at reach + 2 units on the attacker's ground line (a WARN when a lane's
ground puts it > 6 % of a figure off that line); the lead time (wind-up + swing + turn); spacing after the attacker's last blow (hit-stop +
catch-up must end before the next wind-up — an ERROR names the earliest time); arrivals (a WARN names how late and the beat time that
works); the beats fit the shot (squeezed down to 80 %, else an ERROR; a fight ending before 55 % of the shot is warned: motion runs to
the cut). One SFX per contact: `knife-swish` at the swing, `knife-thrust` at contact, `body-drop-carpet` | `body-drop-concrete` |
`body-splash-water` as the body lands, `pistol-shot-indoor` | `-outdoor`, `shotgun-blast[-indoor]`, `shotgun-pump`, `gun-dry-click`,
`gun-club-thud`, `extinguisher-head-clang`, `kick-body`, `punch-body-thud`, `holster-draw`, `knife-draw`, `body-drag-carpet`,
`cloth-grab-struggle` — new ones carry a `desc` (h2-merge generates them). Timing it uses: kill wind 0.42 / swing 0.1 / hold 0.167 /
catch 0.27, heavy 0.36 / 0.1 / 0.1 / 0.2; turn 0.15; a zombie arrives 0.12 s before contact (0.15 for a brace / throw); a queued one
moves up 0.12 s after the one ahead drops (0.45 s a slot) and lunges in at ≈ 300 px/s (s 2.6) — so in a choke keep ≥ 0.75 s between
kills (≥ 0.96 s when the next blow winds up); on open floor at both sides ≥ 0.69 s (a turn). Plates: `ground`, `grounds` (the engine's
array or the measure brief's `{ name: { ground, line } }` — the used ones are written into `stage.grounds` for the engine), `spots`,
`rails` (`line`, `drop_to`).

**Worked examples** (demo stage `episodes/H2-E029_assassin_zombie/h2/_demo/cqb_stage_ep/h2/fights/`, each strip next to its file):
1. `fx_choke_queue.fight.json` — a doorway one body wide: eight dead in the queue (`lanes.R: { n: 8, choke: true, gap: 0.38, clear:
   ["teo", "croupier"], clear_to: "clear_to" }`), seven kills at 1.0 / 1.98 / 2.78 / 3.76 / 4.56 / 5.54 / 6.34 s (thrust, hook, thrust
   `wind: false`, slash, up `wind: false`, …), the eighth still at the door at the cut; the crew drags the first two bodies clear.
2. `fx_signature.fight.json` — the split beat: `hero.hands: "knife"`, lanes R (choke, `from`) and L, `grabs: [{ zombie: "zb", who:
   "croupier", at: "chest", t: 0.2 }]`, beats `brace` (hand 0, za) → `draw_pistol` (hand 1) → `shot_back` (zb: she staggers free) →
   `thrust` (hand 0, za: it surges in when let go) → `holster`.
3. `fx_both_sides.fight.json` — four at once from both sides on open floor (`choke: false`): thrust R → hook L → slash R → up L at
   0.72 s spacing: three `twin_turn`s, no wind-ups after the first.
Feature tests in the same folder: `fx_stair_tumble` (a queue on the stair's ground line, the third tumbles into the two behind),
`fx_team_shotgun` (fire, pump, fire, pump, the click, the club, a butt stroke; the rest of the lane queues alive), `fx_rail_climb` (over
the gallery rail by name + a climber met by `low`).

Ground beats (`stab_down`, `chop_down`, `stomp`, `shoot_down`) and the dead's `state` (prone / supine / crawl / emerge): `guide/ground-fights.md`.
Combat levels (motion 10): fight-gen reads each fighter's level (cast / arc / stage.combat / the file's `"level"`, `team[].level`) — set-up
rate, ORDINARY missed rounds, warnings on dead count / kill spacing / kit: `guide/fight-levels.md`.

## Pitfalls
- Same ground line: a zombie one stair tread lower is 11 units shorter — the head stab passes over it. Let the next one step up onto the
  landing before the blow (reach-check catches it).
- The step-in only steps IN, and plans against the target's planned spot; after a big step-in give the hero a `go` back to a known spot.
  Place targets at reach + 2 (the table) and it does not move at all.
- `blade_low` against a lying body: a lying body's x is its FEET end (head ≈ 75 units behind) — use `step: false` and place the hero by
  the head yourself.
- A layer pose is read for ONE arm: pick a side-view pose whose arm reads on its own (`pistol_aim`, `pistol_low`, `holster_reach`,
  `knife_draw_both`); a layer stays until `arm<i>: null`.
- `pump` is a cycle: not during a `go`. `draw_pistol` leaves the arm layer on (`to`) — clear it when the pistol should follow the body.
- A `drag` needs the body lying (a `down`, or `down: { style: "back", dur: 0 }` at t 0) and `to` on the dragger's side; `drag` moves
  the dragger itself to the grip first (do not also `go` there). (Not the crane plate's `drag`: that is a load field, guide/cranes.md.)
- Front / back views: the knives and the holster are drawn, the layers and strikes are side-view tools.

- **H2-E020 v05 (2026-11-07) pole beats**: with `light_pole` in hand 1 — `hook` (`at: "legs"` | `"collar"`), `sweep`, `chop_down` → `pole_ground`, `hit` → the pole family (`fight-matrix.md` "Pole and clamp families").


## Cast items (H2-E032 commando — engine pass A, 2026-11-09)
- **`pistol_knife`** (arg = aim, deg) · **`pistol_knife_low`** — the crossed-wrist guard: pistol straight out in hand 1 (`prop`), the
  knife hand 0 (`prop2: combat_knife`) braced under the pistol wrist, blade forward-down; `_low` = both lowered to the belly, ready.
  A HELD stance between rounds / before the first blow; gunfire with `turn: false` swings the pistol arm off it, blade blows
  (`blade_thrust_l` …) come from it like from `twin_guard`. Demo `episodes/H2-E032_commando_zombie/h2/_demo/A_props.json`, `A_poses.json`.
- **Revolver** = a pistol: `prop: { type: "pistol", kind: "revolver" }` — every pistol pose, step (`draw_pistol`, `dry_fire` …), the
  holster and gunfire kind `pistol` work; the muzzle is the revolver's (15.2 units). Never `type: "revolver"` in a hand.
- **Suppressed guns**: `{ type: "carbine" | "pistol", suppressor: true }` — the muzzle moves out with the can and gunfire uses kind
  `silenced` by itself (no `kind` needed). Scoped carbine `scope: true`. Details: `cast-items.md` "H2-E032".

## Hand-0 pistol aim (H2-E033 engine pass 2F, 2026-11-11) — gunfire `aim_fix`

_From: E033 P2 — a pistol in the LEFT hand (`prop2`, gunfire `hand: 0`) fired from the hip and missed its `target` by ≈ 170 units: the
arm layer took `pistol_aim`'s arm 0, which is the FREE arm of that pose (the bore never followed the target)._

- **`aim_fix: true`** on a gunfire (default at **motion 11**; `false` = the old picture) whose rounds come from hand 0: the arm layer is
  the mirrored aim pose — `pistol_aim_l` (and `pistol_aim2_l`, `pistol_aim_back_l`, `pistol_point_blank_l`, `pistol_click_l`: the same
  poses with the arms swapped) — so the LEFT forearm aims along the bore at each target, turning to it like the right hand
  (`turn: false` keeps the body's facing and aims the arm over the shoulder). Rounds from hand 1 are unchanged.
- The new `_l` poses also work as hand-written arm layers: `arm0: { pose: "pistol_aim_l", aim: 12 }` holds a left-hand pistol up and aimed
  (E033 sh_s3_027's `arm0: { pose: "pistol_aim" }` shows the free arm — use `_l` in a patch).
- Rendered shots that fire from hand 0 (E033 motion 10) keep the old pose unless the field is added.
- Demo `h2/_demo/E2F_aim0.json` (`E2F_aim0_fix`, `_fix_noturn`, `_old` for the comparison; `h2/preview/E2F_aim0/snaps/contact-sheet.jpg`).

## H2-E034 engine pass B1 (2026-11-12): kunai draws, fight-gen kunai beats, pain beat

- **Step `draw_kunai`** `true | { hand?: 0 | 1 | "both" ("both"), to?, dur? (0.45), prop? }` — the CQB knife draw with kunai: the
  hand(s) behind to the small of the back (`knife_draw_both`), the kunai in the hand at 0.2 s, into `to` (`twin_guard` / an arm layer).
  A `draw_knives` by a figure that wears `kunai_belt` and no `knife_sheaths` draws kunai the same way. The belt shows one handle fewer
  for each kunai held. A `throw` after it throws the kunai.
- **fight-gen with kunai** = exactly as with `combat_knife`: `hook` with a knife in hand is the knife hook (`blade_hook_l` / `_r`,
  never the light-pole hook), `cross` = `blade_cross` (the two-blade X, one pose, no wind). A beat's `vary` / `finisher: false` are
  written onto its strike.
- **fight-gen beat `pain`** `{ t, kind: "pain", pose? ("back_pain" | "back_pain_high" | "back_pain_front"), dur? (1.0), expr?
  ("worried"), recover? }` — "your back burns" after a run of kills: the hand to the back, bent, wincing, then back to the guard.

## H2-E035 engine pass A (2026-11-15): any knife-family prop is a knife
- fight-gen (`thrust`, `slash`, `hook`, `stab_down`, `stab_back`, `hit`) and reach-check treat every prop of the fight matrix knife family as
  a knife: `combat_knife`, `kunai`, the long `cake_knife` (20.2 past the fist) and the short `pruning_shears` (7.4): `"hands": { "1": { "type":
  "cake_knife" } }`. Items: `cast-items.md` "Cast items (H2-E035 chef)". The `cleaver` is not in the matrix (write its blows by name).

## Guns on the move, hand-overs (motion 22, 2026-11-20)
Owner 2026-11-20 (H2-SP01 upgrade): "a shooter does not always stand still — fire on the move"; close-quarters gun fighting with footwork; the
protected woman fights less and weaker. Rig + stage blocks "motion 22 pass: guns on the move + hand-overs". GATED: `h2/cast.json motion
≥ 22` or the shot's own `stage.motion: 22` (decided at mount); below it the steps are ignored and validate warns ("motion 22 …"). Demo:
`episodes/H2-SP01_machine_zombie/h2/_demo/m22_gen.mjs` → `m22_demo.json` (12 shots, regress set `m22_check`).
Step keys: Step `aim_move` · Step `muzzle_shove` · Step `give` · Step `grab_item` · Step `throw_grenade` · Step `lean_on`.

**Long guns aimed and fired on the move** (carbine / marksman / shotgun in hand 1, both hands):
- Automatic: a `gunfire` (not `turn: false`) whose rounds fall during a walk / run / sneak of its shooter → from ≈ 0.4 s before the first
  round to `hold` (0.55) after the last, the upper body holds the aim pose while the legs run the gait. The bore follows the target's live
  head every frame (switching targets over 0.2 s), recoil (`jolt`) rides on it, the muzzle flash / tracer / hit work as standing fire. A
  standing gunfire is unchanged.
- Step **`aim_move: { target?: "<key>" | [x, y], pt?: "head", pose?: "aim" | "hip_fire" | "aim_down" …, until?, blend? (0.2) } | null`** —
  aim whatever the legs do (walking, standing) until `null` / `until`; with an actor target the shooter turns to face it whenever it crosses.
- The gait: a steady "tactical" walk (hip bob × 0.45, 2.5 units lower), feet re-solved. A move in a window gets `face` toward the target
  and stays side-on (`depth: false`); a move AGAINST the facing steps **backward** (the cycle runs in reverse: the planted foot stays put).
  A move mostly in depth = **strafe** (side-on, short side steps). Turning to a target on the other side swings round over 0.16 s.
- Go field **`back: true`** (any actor, motion 22): keep the facing, step backward, 0.65 × speed when no dur / speed.
- `pump` and `cycle: reload` written during a walk ride on the moving body (the gun cycle over the gait).
- An ORDINARY shooter (`combat.level` / gun level ORDINARY, e.g. Sara) firing a shotgun on the move: each kick staggers her back (lean
  −9, hip back 3.5 units, ≈ 0.5 s) on top of the level's ×1.7 recoil and the missed first rounds (fight-levels.md).
- Pistols are not touched (on the move they use `arm1: pistol_aim` / gunfire `turn: false`, above).

**Close-quarters gun moves** (reuse: butt strokes `butt_wind` → `butt_strike`, the club `gun_club`, kicks `front_kick` …):
- Step **`muzzle_shove: { target, getup? (0.9), push?, down?: false, tempo? }`** = a heavy strike `m22_shove_wind` → `m22_shove` (the gun
  upright across the chest in both hands, driven into the chest): a knockdown (`hit.getup`, falls `back`); `down: false` = a stagger back
  `push` (14) units, no fall — then the round.
- Gunfire **`pb: true`** (point blank, long gun): each round's pose = `m22_aim_close` (the retention aim, the gun pulled in) aimed at the
  head, the shooter slides (≤ 0.2 s, at T − 0.26) so the muzzle meets the head's near side; `after: "<pose>"` = the pose 0.45 s after the
  last round. Known limit: a strike step-in written just before (added later at mount) is not counted — stand the shooter where the blow
  leaves him, or accept a muzzle a few units into the head.
- Kick → shot: `strike { pose: "front_kick", wind: "front_kick_load", down: "back", hit: { getup: 2 } }`, then a gunfire at the same
  dead one ≈ 0.5 s later (it aims down at the sitting body: `aim_ground`). Give `down` with `getup` — without it the blow only jolts.
- Butt stroke → shot on the move: the `butt_strike` knockdown, then a backward `go` with a gunfire in it (demo `m22_butt_move`).
- Recipes in the demo: `m22_advance_fire`, `m22_back_fire`, `m22_strafe`, `m22_sara_back`, `m22_shove_pb`, `m22_kick_shot`, `m22_butt_move`.

**Hand-over** — step **`give: { to: "<key>", item?: "<slot>" | "<type>", hand?, recvHand?, into?: "hand" | "<slot>", dur? (0.6) }`** on the
giver: the hand(s) go out to a point between the two (chest height), the receiver's hand meets it at 0.6·dur, the item changes hands at
0.8·dur, both let go by dur + 0.3. A long gun is presented upright, both of the giver's hands on it; the receiver takes it by the grip and
her support hand joins (`m21: "free"`: hides none of her slots). `item: "<slot>"` draws it off the giver's loadout first (the slot then
shows empty); `into: "<slot>"` stows it on the receiver after. Stand them facing each other ≈ 30–60 units apart (validate warns > 62).
Works for small props too (`jacket_folded`, `peach_tin` …).

**Torn off** — step **`grab_item: { from: "<key>", slot? | item? | hand?, fling?: [x, y] | false, dur? (0.45 reach), hold? (0.3), fly?
(0.6), arc? (70 px), spin? (1), id? }`** on the grabber (a robot, a zombie): its hand goes to the slot grip (live, on the victim's body) or
the victim's hand, takes the weapon at t + dur (the slot empties / the hand opens, the victim is yanked), pulls it back, flings it at t +
dur + hold: an `m21_gun` object flies in an arc to `fling` (default ≈ 80 units behind the grabber) and lies there; `pick_up: { prop: "<id>" }`
takes it later (stand the picker so it lies ≈ 22–28 units ahead of the feet). `fling: false` = the grabber keeps it. Default slot: the first
long gun on the victim's loadout (needs the body `loadout`, motion 21).

**Grenade from the pouches** — `draw: { slot: "pouches", item: "grenade", to?: "grenade_pin", dur? (0.5) }` (also `draw: "grenade"`): the hand
to the belt pouches, a grenade in it; then **`throw_grenade: { to: [x, y] (floor), dur? (flight, by distance 0.45–1.1), arc?, fuse? (0.5),
size? (70 × plate scale), kill?: ["<key>", …], after? }`**: `grenade_throw_wind` → `grenade_throw`, release at t + 0.34, the grenade (prop
`grenade`, pin and spoon off) arcs to `to`, sits, then an `explosion`; each `kill` actor is blown down (dry puff). A crowd kill: write the
explosion's `kill` yourself (or use `grenade_roll`, set-pieces).

**Seated lean** — step **`lean_on: { target: "<key>", dur? (0.8) } | null`**: the upper body turns about the hip (≤ 42°) so the head rests on
the target's shoulder, the head tilted into it (live: follows the target). Built for two sitting side by side (sit_floor / sit_chair / a
bench); give the leaner a `z` so the right one is in front. `null` lifts the head again (0.6 s).

**`set_down` onto a raised surface** (motion 20 step + **`surface: y`**, the top in stage px; `to: [x, y]` = the floor line under it, which
sets the size; `z?` (default to[1] + 60) = draw depth in front of the table's occluder — give it above the fg `z`): the body is laid ON the
top (pose `<pose>~m22s<lift>`), the carrier stands and bends over it (`m22_lower_table` / `m22_lay_table`) and ends standing (`end`).
Demo `m22_table` (the anatomy theatre's steel table: `surface: 846`, `to: [960, 990]`, `z: 1030`).

validate (motion 22 lines): give to a non-actor / with an empty hand / too far apart / not facing; grab_item with nothing in the slot / hand;
aim_move target / no long gun; muzzle_shove target; gunfire pb with no long gun; throw_grenade without `to` / without a grenade in hand;
lean_on target; set_down surface without `to` / not above the floor; any of these below motion 22.
Not built (still workarounds, brief §4): broken-gun pieces, pulling a person under a van, the crowd lifting him, hands pulling Sara
through a gate; long-gun aim on the move is side view only.

## Motion 37 (2026-11-23): backlog visual fixes
`h2/cast.json → motion: 37` (h2-init writes it) or a shot's `stage.motion: 37`; every older episode draws exactly as before. Demos (not the
video): `episodes/H2-E018_teacher_zombie/h2/_demo/tumble_lr_demo.json`, `phonenotice_demo.json`, `m37_misc_demo.json`; regress set `m37_check`.
- **A body down / tumbling on a slope** (`down` / `tumble` with `slope: "auto"` or a number): lies ALONG the line whichever way it faces —
  before, `face × slope` tipped a left-facing body the other flight's way (a right-hand flight stood it head-up against the rail) — tilted
  at most 24° (a 50° flight stood it on its head) and turned about its hip, so it stays on the treads. Episodes ≥ E030 / flights with `steps`
  still take the tread rest (`rest`, motion 11) where it applies.
- **A one-hand gun** (`gunfire turn: false`) aims by the scale on the shooter's OWN ground in every episode (was: ids ≥ E030 only — a roof /
  bus-roof shooter aimed low unless it carried a hand-tuned `s`).
- **The pitchfork** in a fight pose draws its tine tips at 66 = the matrix's striking point (they reached 70: the tines passed the head).
- **`phone_ui` `notice` over a thread** (`messages`): the pill sits just above the input bar and the chat scrolls up so the newest bubble ends
  above it (it covered the middle of the thread).

New keys at any level (additive): gunfire **`tracerBack: true`** — the tracers run in the BACK layer (behind every actor and occluder: rounds
passing behind the people in the foreground) while the flash, smoke and brass stay with the gun; sliding **`doors`** **`behind: "#hex"`**
(the gap the leaves open is filled — the room / dark beyond — so the plate's painted closed panels no longer show through the moving glass)
and **`glass: 0..1`** (the panels' opacity, 0.45).
