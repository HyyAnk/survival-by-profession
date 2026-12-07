# H2 guide module — everyday-acting

Natural motion (motion 2) and the everyday-acting poses and cycles: people living, waiting, talking, working, resting.
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).

_From: Natural-motion engine passes (motion 2: 2026-11-06, motion 3: 2026-11-07). Test shots:
`episodes/H2-E026_sculptor_zombie/h2/_demo/motion3_demo.json`; motion 2 vs 3 video `h2/preview/motion3_compare.mp4`._

## Motion levels — `h2/cast.json → "motion": 1 | 2 | 3 … 29`

`node pipeline/run.mjs h2-init` writes `motion: 11` into every new episode's cast (2026-11-11). Levels 7–10: the ground-fight kit
(`guide/ground-fights.md`), fight variety (8 / 9, `guide/fight-variety.md`), combat levels (10, `guide/fight-levels.md`). **11** (H2-E033
engine pass 2F) turns on by default what an older episode opts into per shot: strikes on a sloped stair line step ALONG it and pick the
blow from there (a body blow at the chest) — strike `slope_fix`, `guide/fight-matrix.md` "On a stair (pass 2F)"; a pistol in hand 0 aims
its own forearm — gunfire `aim_fix`, `guide/close-quarters.md` "Hand-0 pistol aim (pass 2F)"; kill falls end in REST SHAPES and lie on
stair treads (a numeric slope / a tumble end too, a steep flight across one tread), a tumble with no `to` rolls down its flight —
`rest`, `guide/ground-fights.md` "Rest shapes (pass 2F)" + "Bodies on steep stairs (pass 2F)". Each one: `false` on the field turns it
off at 11. Regress set `m11_check`. Each level keeps everything of the one
below; an episode never changes level after its first render (patches would mismatch). No field = motion 1 (everything built
before 2026-11-06, frame-identical). H2-E029 is motion 2. Every engine pass: `pipeline/h2/regress.mjs compare` (sets
`e029_pre` = motion 1, `m2_e029` = motion 2, `m3_check` = motion 3, `m4_check` = motion 4, `m5_check` = motion 5 — made from temporary copies of E026 / E021
with that `motion`; for a new level baseline the same way BEFORE the pass).

## Motion 29 (2026-11-21) — two people: embrace, help up, a hand on the shoulder, tend a wound. Light / air / suspense: `guide/camera-depth.md`

Steps written on ONE of the two (the one who acts); the engine writes the other's steps (facing, pose, its own grip) and walks the
actor in first when it stands too far (a `go` from the step's t — the action starts on arrival). On with cast / stage motion ≥ 29
(h2-init writes 29). Built on `grip` (hands on another body, IK every frame), so both keep moving. Demo `_demo/m29_gen.mjs`.

- **`embrace: "<key>" | { with, dur? (2.4), gap? (18 units), rock? (true), pats? (true) }`** — face to face, the `hug` pose on both,
  both pairs of hands on the other's back (upper + lower), the pair rocking together slowly, the actor's hand patting the back; both
  let go and stand at t + dur. Stage the two ≈ a body apart or let the actor walk in. The one drawn in front (the actor when it walks
  in) rests its head on the other's shoulder, the other's head tips back a touch — the heads never stack.
- **`help_up: "<key>" | { target, dur? (1.6), gap? (24) }`** — the actor bends and reaches down a hand; the one on the floor (lying:
  sits up first) takes it (its hand rides on the actor's), the actor leans back pulling, the other comes up through a kneel to standing;
  the actor then steps half a pace back, still facing (`back: false` = stays).
- **`shoulder: "<key>" | { to, dur?, squeeze? (true), gap? (19) }`** — the `comfort` pose, the hand ON the other's shoulder (follows
  it), a slow squeeze; with `dur` it lets go and stands. Pair it with `feel: "grief"` on the other.
- **`tend: "<key>" | { target, at? ("arm" | "leg" | "head" | "side"), dur? (3), bandage? (true) }`** — over a lying body: `kneel_tend`;
  by a seated / kneeling one: kneeling upright; a standing one: standing — both hands on the spot, circling as they wind; a bandage
  (white turns, ink-outlined) grows on the limb from 0.6 s and STAYS for the rest of the shot (later shots: a cast body item, e.g.
  `wrist_tape`, or `body_add`).
- Written by these steps (usable alone too): poses `m29_reach_low` (bent, a hand reaching down), `m29_pull` (leaning back, pulling),
  `m29_tend_stand` (both hands forward at chest height); object `bandage29 { actor, at, t0, t1 }` (the growing bandage).

## Motion 28 (2026-11-21) — head turns, feelings (`feel`). Camera depth (parallax, slow motion): `guide/camera-depth.md`

Owner 2026-11-21: "the quiet scenes stand still and tell the story" — the body carries how the person feels, and a look over the
shoulder is a turn, not a flip. On with cast / stage motion ≥ 28 (h2-init writes 28). Demo `_demo/m28_gen.mjs`, regress `m28_check`.

**Head turns (nothing to write).** Every look back — the motion-4 auto look at a talker / threat behind, a rider's glance (motion 27,
`rpose: "tw_look_back"`), `lookBack` steps (CQB kit, rounds aimed behind) — now TURNS over ≈ 0.2 s: the face slides across the head
to the front-on middle (both eyes, mouth centred), the hair / headwear change side there, the face slides on to the back profile;
the same way back. A `lookBack: <deg>` tilt grows with the turn. The auto look ramps from the last 8 frames, so a talker who starts
gets the turn after a short reaction (≈ 0.25 s).

**Feelings: `feel`** — actor field or step `{ t, feel: "<name>" | null | { name, k? (0–1.5, 1), blend? (0.6 s), cry?, expr? (false),
breath? (false), arms? (false) } }`. From `t` the feeling rides ON TOP of whatever the body does (standing, seated, walking, holding a
tool, talking), cross-fading over `blend`; `null` ends it (the breath goes back to calm). Not on zombies. The step sets the face
(an `expr` step) and the motion-23 breath for you — an `expr` / `breath` / `tired` step written at the SAME t wins; later steps win
as usual (`expr: false` / `breath: false` in the feel = leave them alone).

| feel | body | face / eyes | breath | on its `t` |
|---|---|---|---|---|
| `fear` | hunched forward, head sunk into the shoulders, a fine tremble in the hands; idle hands drawn to the chest | scared; eyes dart about (a new place every ½–1 s), more blinks | quick, shallow | a startle (jerks back, then hunches) |
| `grief` | slumped, head hanging, idle arms hanging, a sob hitch in the shoulders every ≈ 3 s | sad, eyes down (`cry: true` or k > 1: crying, tears) | slow | — |
| `relief` | loosens: shoulders drop, chest open | relieved | one big breath that eases to calm over ≈ 2.6 s | the long breath out: head back, shoulders up, then down |
| `tense` | braced a little forward, head down a touch, the faintest tremble | determined (eyes narrowed), few blinks | very slow, held | — |
| `anger` | chest out, head down a touch, fists at the sides (idle), a tremble | determined | hard, through the nose | a jolt forward |
| `shock` | recoils, head sunk, idle hands to the chest | terrified → scared after 1.2 s, eyes wide | held 1.2 s, then quick | thrown back ≈ 0.8 s |

Idle arms change only on a free, still, resting body that is not talking (stand / sit / kneel poses, nothing in the hands, no grip);
every other pose keeps its arms and gets the posture, tremble and face. Walking: half the posture; `fear` / `shock` faces also
give the motion-4 scared walk. Lying / folded bodies (spine past 60°): face only.

Write it where the line says how someone feels ("her hands won't stop shaking", "he can't look at it", "for the first time in
days he breathes") instead of a held pose: `feel` keeps the body alive for the whole scene. Change it when the feeling changes —
a scene that goes fear → relief is two steps.

## Motion 25 (2026-11-21) — depth walks / runs in 3-D, turning back along the depth. Nothing to write

Owner 2026-11-21: "a run toward / away from the camera and back looks bad, the arms and legs splay out". The motion-4 depth walk bent
every knee and elbow out to the SIDE (2-D IK in the screen plane): bow legs, chicken-wing arms on a run, front and back runs the same
drawing, a reversal flipped from the back view to the front view in one frame. With `h2/cast.json motion >= 25` or a shot's
`stage.motion: 25`:
- **3-D limbs** (rig `H2.depthWalk3`, used for actors AND crowds — every `go` that motion 4 draws front / back): the feet stride along
  the depth (the nearer foot a little lower on the screen), the swinging knee drives forward toward / away from the camera
  (foreshortened, only a touch outward), the standing knee gives under the weight. Run: heel kick, a flight phase (lowest at
  mid-stance), arms bent ~90° pumping forward / back close to the body (the hand up to the chest, back past the hip — never sideways).
  Walk: nearly straight arms swinging forward / back. The dead reach toward the camera (front) / hang forward (back), lurching over
  the standing leg. Pose format (any pose may use it): leg `{ ik3: [x, y, z], pole?, toe? }`, arm `{ fk3: [swing, abduction, elbow,
  forearm-in] }` in front / back views (`rig.js` "motion 25").
- **Turning back along the depth**: a `go` whose depth view is the opposite of the walk / run just before it (it interrupts it or
  starts < 0.25 s after it) brakes into the turn and turns through the side view — back → side (a braking plant, leaning back on a
  run) → front — over 0.36 s (run) / 0.5 s (walk) / 0.62 s (shamble), and BOTH moves ease out / in at the turn (no full-speed
  reversal in one frame). Write it as two plain `go`s, the second starting where the first ends.
- A `go` that switches between a side walk and a depth walk (or back) blends over 0.22 s; chained depth `go`s in the same view keep the
  step phase (no foot pop at the boundary); a stop out of a depth walk blends from the last stride (0.35 s), not from a stand pose.
- Not changed: named cycles `walk_front … shamble_back` (motion-4 drawings), the supported limp, depth crawls.

Test: `episodes/H2-E038_farmer_zombie/h2/_demo/m25_depth_gen.mjs` (each scene `_old` = motion 24 / `_new` = 25), regress set
`m25_check`.

### Motion 25: carrying heavy / big things (one person, two people)

Owner 2026-11-21: "add carrying heavy / big things — and two people carrying one heavy thing".
- **One person** (nothing to write; motion 25): the carry rules (`stage.js CARRY`: a crate / hay bale / battery in both hands, a tray
  held level, a bucket hanging straight …) are ON by default — before they needed `cast.json carry`, which no recent episode had, so a
  crate dangled from one hand. Seen front / back the hold is solved in 3-D (the hands in front of the belly at the rule's height, the
  elbows down and out, the two-hand load between the hands; from behind it is hidden behind the body). A heavy thing (`PROP_HEAVY`,
  the two-hand loads, or a prop's own `heavy: true | false`) makes a depth walk a LOAD walk: shorter steps, feet wider, knees bent
  under it, a waddle; one hand: that arm hangs straight, the other goes out, the body leans away from it.
  - **Never on a fighting weapon** (fix 2026-11-21, H2-E038 re-staging at `stage.motion: 26`: the pitchfork's carry rule pulled the
    fork low / to the side while the hit flashed at the head, reach-check 37–81 units short): a prop the actor FIGHTS WITH in that shot
    takes no carry rule — the actor has any `strike` / `combo` / `fend` / `pin` / `trip` / `takedown` / `clinch` step in the shot
    (`stuck` rides on a strike), or the prop has `fight: true`; weapon = any fight-matrix weapon (pitchfork, staff, pry bar, halligan,
    axe, bat, hedge_slasher, sword, cleaver …) or a long carried tool (fork_hay, crook, hazel_stick, gaff_hook, oar, snooker_cue,
    walking_stick). For the whole shot, also while he walks with it between blows (= the motion-24 hold the fights were built on). Nothing
    to write: `carry: false` on such a prop is no longer needed (harmless). A prop held by someone who does not fight keeps its rule.
- **Back view keeps the costume** (fix 2026-11-21): seen from behind at motion ≥ 25 an `apron` stays readable in its colour (straps
  crossed over the back, waist band + bow + tails, the skirt's two halves either side of the legs) instead of the old waist-tie line
  that read as a bare figure on a run away from the camera. Other back-view items were already drawn (only small front details —
  necktie, bow_tie, chest_radio, earpiece — are hidden from behind, as before).
- **Two people — object `pair_carry`** `{ type: "pair_carry", id, a: <front bearer>, b: <back bearer>, load?: "crate" | "chest" | "box" |
  "log" | "beam" | "plank" | "door" | "ladder" | "stretcher" | "bench" (H2-E018 v13b: a steel lab bench, worktop + legs — cast-items.md
  "H2-E018 v13b items"), len?, w?, h?, r?, color?, grip?: "low" | "shoulder", lift?: t, put?: t,
  liftDur? (1.0), spot?: [x, y], follow?: false, skew?: false | -1 | 1, place?: false, headFront?: true }` — the load is drawn in 3-D in the plate's
  perspective between the two pairs of hands every frame (across, toward / away from the camera, diagonal; the near bearer in front of
  it, the far one behind). Defaults: crate 44 units between the grips, chest 50, box 40, log 118 + 18 over each end (on the
  shoulders), beam 120 (shoulders), plank 118, door 100 (flat), ladder 130, stretcher 104 (canvas between two poles).
  - Write the `go`s on **a only**: b gets the same moves at the same times, a load-length behind along a's way (in 3-D, so the gap
    is right along the depth); b also starts in place behind a. A go without `dur` / `speed` = a slow load walk (0.75 ×). A walk
    nearly straight along the depth puts b ≈ 16° to one side (toward the frame's middle; `skew`) so the near bearer does not hide him
    and the load. Give b go steps of his own inside the carry window (or `follow: false`) to steer him yourself.
  - **Going back the other way**: an a-go ≥ 120° from the last one swaps the lead — b now walks first (ahead of a on the new way), both
    turn, their grips swap over 0.45 s (the one in front holds it behind him). Write it as a plain go on a.
  - `lift: t` — both crouch, grip it off the floor and stand up over `liftDur`; `put: t` — down again, hands off. No `lift` = carried
    from the start. On the floor it stays where it lies (it never slides with a bearer walking in or away): before the lift where they
    pick it up, after the put where they set it down.
  - **`spot: [x, y]`** (with `lift`): the load lies there from the start, its a end toward a's first carry move; both bearers WALK IN to
    their grips by themselves (from wherever they stand, arriving just before `lift`, facing the way it will be carried).
  - Bearers: both hands on it every frame (side view: a holds it behind his hips, b in front; front / back views: hands at its sides,
    the arms reaching back / forward in 3-D), the load walk in depth. `grip: "shoulder"` (log / beam): on both near shoulders, one hand
    up on it, the other swings.
  - Stretcher rider: actor `ride: "<pair_carry id>", seat: "bed"` — lies along the canvas, head toward b unless `headFront: true`: across
    the plate `lie_back`; carried along the depth the body is shortened to the canvas and turned along it — a profile lying face up when
    the canvas runs across the screen, seen from the feet / head when it runs up / down the screen.
  - **Set down onto furniture (H2-E045 pass J, 2026-12-07, no motion level)** — `onto: { x, y, lift?, rot?, z?, walk? }` with `put: t`:
    "they lay the stretcher across the two pews", "the crate goes on the table". `x, y` = the floor point under the middle of where the
    load ends up (MEASURED like a stretcher45: on a pew the floor line in front of it), `lift` = the top it lies on in units (pew / bench
    seat 25, table 42, `0` = the floor — use it also for a floor set-down that the next shot continues), `rot` = screen tilt (deg).
    The bearers bend only as far as the height needs, their hands stop at the top, the load's ends land on the spot at `put + 0.58 ×
    liftDur` and stay; hands off by `put + liftDur`. Before `put` each walks to his grip spot at his end (a's end = the one nearer a;
    9 / 12 units outside the ends; facing the way they carried it) — or, with no time for a walk, his last walk before `put` is aimed
    there (`walk: false` = neither). Write a's / b's last walks to about there (`H2Stage.ONTO45.rest(S, id).grips` = the exact spots).
    A stretcher rider glides onto the stretcher45 rider rule during the lowering and is exactly on it from the landing (`lie_back`,
    `x = x + face × 49 × s`, `y = y − lift × s`, `s = scaleAt(y)`, feet toward a's end, `z = (onto.z ?? y + 1) + 1`); a `struggle` /
    `snap` on the rider keeps running. The load keeps the carry's own 3-D drawing (no swap) and sorts behind the bearers once they let go
    (`onto.z ?? y + 1`). **The next shot / take continues it** with `{ "type": "stretcher45", "look": "carry", x, y, lift, len, color?,
    pole? }` (len = the carry's whole length: `len` of the pair_carry, default 124) + the rider as a plain actor `{ x, y, s, z, face,
    "pose": "lie_back" }` — the same pixels (barricades.md "pass C"). In a fused take the same-id pair_carry is ONE object (fuse-takes
    merges it and shifts `lift` / `put` to the take clock). Give the pair_carry `color` / `pole` when the later stretcher45 has its own.
    `{ "type": "pair_carry", "id": "pcB", "a": "man_b", "b": "corin", "load": "stretcher", "len": 110, "put": 3.0, "onto": { "x": 1240,
    "y": 800, "lift": 25 } }` → next shot `{ "type": "stretcher45", "look": "carry", "x": 1240, "y": 800, "lift": 25, "len": 110 }` +
    `{ "who": "margit_sell@dead", "x": 1052.09, "y": 704.13, "s": 3.835, "z": 802, "face": -1, "pose": "lie_back" }`.
    Demo: `episodes/H2-E045_parish-priest-shrine_zombie/h2/_engine_J/j_onto.json` (floor + pews, then the continuing shot).
  - Old manual kits stay as they were: `stretcher_carry` (hands written by hand), `strap_load` (the strap drum).
- **A person carried by one (motion 20 `lift`) along the depth**: at motion 25 the carrier's load walk may go toward / away from the
  camera (before: always side-on, a crab walk). Shoulder (fireman): her hips on his shoulder, the shins hanging in front of his chest,
  the body, arms and upside-down head down his back. Arms (cradle): across his forearms, her length across the screen. Back
  (piggyback): behind him, her head over his shoulder, legs round his waist. The carrier walks the load gait, no sideways tilt.

Test: `episodes/H2-E038_farmer_zombie/h2/_demo/m25_carry_gen.mjs` (single carriers `_old` / `_new`, then crate lift + carry across +
set down, stretcher with a rider toward the camera, log on the shoulders away, door on a diagonal, a chest walked in to (`spot`) and
carried there and back, a person over the shoulder toward the camera + a piggyback away).

## Motion 6 (2026-11-07) — added on top of motion 5

- **Feet on the treads**: a stair ground entry with `steps: n` (plates_meta `grounds[]` or a shot's `stage.grounds`: `line` from
  the bottom to the top nosing + the tread count, counted on the plate when it is measured) puts each foot ON its tread — flat at
  that tread's height — instead of on the slope line; a planted foot that cannot reach a lower tread lowers the body. Without
  `steps` the motion-5 slope feet stay. THE ONE THING TO WRITE: count the steps when measuring a stair plate.
- **Mouth shapes from the voice**: `pipeline/h2/envelope.py` (run by `run.mjs build` when env.json is missing / older than the
  narration) now also writes `m`, one shape per frame read from the spectrum, with thresholds relative to that voice: open (a),
  wide / teeth (s, f, sh — the hiss above 3 kHz), round (o, u — dark), closed (silence), half-open spread (e, i — bright).
  While an actor `say`s, the mouth takes the voice's shape; `chat` / `expr: "talk"` (no voice) keep the motion-5 syllables.
  (E026 narration: open 53 %, round 21 %, wide 15 %, spread 11 %; the loudness `v` is unchanged.)
- **Smears on feet and jumps**: a foot that flies ≥ 22 units at ≥ 200 units / s in a blend ≤ 0.2 s (a kick at a door, a stamp)
  and every `gait: "jump"` (the leading foot through the take-off) get a `trail`; `smear: false` on the step = none.
- **Flinch distance**: dies out at ~8.5 figure heights from the bang (motion 5 kept a quarter at any distance).

Test: `episodes/H2-E026_sculptor_zombie/h2/_demo/motion6_demo.json`, motion 5 vs 6 video `h2/preview/motion6_compare.mp4`.

## Motion 5 (2026-11-07) — added on top of motion 4, nothing to write

- **Feet on stairs and slopes**: on a plate ground with a sloped `line` (stairs are measured as their nosing line), each planted
  foot sits on the slope (the uphill foot higher, the knee re-solved) and a climber leans into it (downhill: back a little).
  Before, both feet stayed level and one floated over the tread. (E026: 60 shots on sloped ground, E029: 122.)
- **Mouth shapes while talking**: one shape per syllable (~6.5 a second: open, wide, round, nearly closed), crossfading — the
  talking mouth no longer just opens and shuts. Works with `say` (the voice envelope) and `chat` / `expr: "talk"`.
- **Smears on snappy hand moves**: a pose step whose hand flies ≥ 28 units at ≥ 220 units / s in a blend ≤ 0.2 s (a throw, a
  swat, a slap on a table, a quick grab) gets the fight `trail` arc on that hand. Not near a blow, not with weapon poses, not
  for riders; `smear: false` on the step = none. (≈ 16–44 per episode, 4–7 % of the shots.)
- Motion-4 refinements: a move counts as toward / away from the camera from 45° (diagonals walk front / back too); stopping
  out of a depth walk blends into the side pose over 0.3 s; mood / load walks are stronger (they read in a wide shot); a
  WALKER glances back over the shoulder at a talker / threat behind; a flinch fades with the distance to the bang (≈ ¼ at
  10 figure heights).

Test: `episodes/H2-E026_sculptor_zombie/h2/_demo/motion5_demo.json`, motion 4 vs 5 video `h2/preview/motion5_compare.mp4`.

## Motion 4 (2026-11-07) — added on top of motion 3, nothing to write

- **Walking toward / away from the camera**: a ground `go` (walk, run, sprint, sneak, shamble, limp) mostly up / down the screen
  (≥ 1.5 × as much as across, ≥ 40 px) is drawn from the front (coming down the screen, toward the camera) or the back (going up
  it): feet under the hips, the stepping foot lifts, hips shift over the standing foot, small arm swing (a run pumps bent arms,
  the dead reach / hang); 0.13 s turn back to the side view when it stops. Crowd members moving that way too. Not with
  `go.cycle` / `go.pose`, not around a blow; `go.depth: false` = keep the side walk. The cycles are also there to use by name:
  `walk_front walk_back run_front run_back shamble_front shamble_back` (rate ≈ 0.95 / 1.45 / 0.7).
  (In the episodes up to E029 ≈ 1,540 such moves were drawn crab-walking sideways.)
- **Getting up into a walk**: a walk / run that starts from a still pose eases out of it — 0.2 s from standing poses, 0.42 s
  from a crouch, kneel, seat (303 moves in the earlier episodes popped upright in one frame). Not around a blow.
- **Looking back**: when the talker (or a dead one on the move) has been BEHIND a still living actor for 0.3 s, the head turns back
  over the shoulder (the CQB `lookBack` drawing) and the eyes look out of it; it turns forward again when the talk ends. Not
  while moving, holding a gun, gripping, down, or in a front / back / tipped pose.
- **Flinching**: gunfire rounds (not silenced, not the shooter's own), explosions, a main gun, lightning and bursting glass make
  every living actor duck the head, lean away, raise the hands a little and squeeze the eyes shut for ~0.5 s (rapid fire: the
  first round full, the rest a third; holding a gun: a small one). `flinch: false` on an actor = steady (a soldier in cover).
- **Walking by mood / load**: `scared` / `terrified` walk hunched forward with higher arms; `tired` / `sad` / `crying` walk head
  down with a small arm swing; a heavy thing in the hand (`bucket_full`, `jerrycan`, `ammo_can`, `cello_case`, `sack` …) leans
  the walker into the effort.

Test: `episodes/H2-E026_sculptor_zombie/h2/_demo/motion4_demo.json`, motion 3 vs 4 video `h2/preview/motion4_compare.mp4`.

## Motion 3 (2026-11-07) — added on top of motion 2, nothing to write

- **Feet step instead of skating**: a foot on the floor in both poses that must travel > 4 units lifts on an arc (≤ 7 units);
  two such feet step in turn, the one with further to go first (stand → lunge skated 14 + 21 units before). Blends ≥ 0.15 s.
- **Turns**: a standing person whose facing changes (a `face` step, or a `go` the other way) passes through the front view
  for 0.13 s (4 frames) instead of flipping in one frame. Not seated / kneeling / lying, not with a gun / sword / CQB / bow
  pose or a gun prop, grip, hands, attached, down, on a cycle or a `go` with `cycle` / `pose`, not within 0.4 s before /
  0.5 s after a blow involving the actor, and not for a facing set in the first 0.05 s of the shot.
- **Walks start and stop**: a ground `go` (walk, run, sneak, shamble, limp, sprint) without its own `ease` speeds up over its
  first 0.24–0.36 s and slows over its last ones (trapezoid speed, same arrival time; the cycle follows the distance, so
  the feet stay planted). A `go` that continues another move keeps its speed at that end. No ramp on a `go` with `cycle` /
  `pose`, or when a blow involving the actor falls during the move or within 0.6 s after it (contact positions never shift).
- **Eyes follow**: a living actor with no `look` of its own, not talking, and no expression gaze looks at whoever is talking
  (`say` / `chat`) in the shot, else at the nearest dead one on the move (eyes only; a side head cannot turn). Set `look`
  to aim the eyes yourself; `idle: false` = off. (Fix 2026-11-07, H2-E027: two riders in one car, one of them chatting, gave
  NaN eyes — a rider target had no finite y; the gaze is now skipped when a position is not finite.)
- **Takes and blinks**: every expression change blinks (hides the switch). A living face turning `scared` / `terrified` /
  `alert` jerks the head back and leans away for ~0.5 s (`shout` leans in).
- **Secondary motion** (point 7): hanging hair (`under` styles: ponytails and braids swing fully, long hair worn down a little;
  short hair and buns stay put, as in life), coat hems (`jacket` length coat: the hem flares back ~5 units on a run, kicks
  forward on a stop), scarf ends, backpacks, and things carried hanging by a handle (bags, buckets, lanterns, briefcases, keys …:
  rig `PROP_HANG`, the prop held `upright`; `swing: false` on the prop = still) follow the body on a damped spring driven by the
  actor's speed + a little of its acceleration: walking off the hair lifts back (~9°, then ~7°), a run whips it back (up to 40°,
  then ~13° streaming), stops swing it forward (~5° from a walk, ~21° from a run) and it settles; each footfall bounces it, and
  seen from the front / back it swishes once per stride. Side view: when the head pitches (a bow, `pick_floor`) gravity pulls the
  hanging hair toward straight down, more the deeper the bend. Crowd members on a `move` get the same (closed-form spring on
  the move's start / arrival). Nothing to write; hair a hand grabs (`grip at: "braid"`) follows the swung tip. A standing turn
  is skipped while the hands hold anything but a hanging carry (it would float beside the front-view hands). Test: `episodes/H2-E026_sculptor_zombie/h2/_demo/secondary_demo.json`, video
  `h2/preview/secondary_compare.mp4`.
- **Zombie life**: a dead ACTOR held in `z_stand z_still z_back z_front z_crouch_over z_reach_up z_front_up` sways unevenly,
  the head lolls, the reaching arms drift out of step, and every 2.4–4.2 s it twitches (the crowd `jerk` shake);
  `z_crouch_over` tears at what it is bent over. `idle: false` = a still body. Never with grip / hands / struggle / attached / down.

## Motion 2 (2026-11-06)

What motion 2 does, with nothing to write:

- **Bones keep their length through a blend.** Motion 1 slid every joint along a straight line: an arm swung past the shoulder
  shrank to ~45 % mid-blend (stand → swing_wind), a leg to ~89 % (stand → kneel). Now the spine turns about the hip, each limb
  turns about its parent on the shortest arc, and a foot that is on the floor in both poses slides along the floor (IK, no
  lift, no sink). Weapon poses (gun aim, sword, CQB, bow) keep the hands on their old path — the hand-to-gun / grip / string
  geometry is unchanged — and solve the elbow at the arm's real length.
- **Overlapping action** on every pose change with `blend` ≥ 0.2 s (not between weapon poses — aim, sword, CQB, bow keep the single blend their timing was tuned on): hips and legs lead (done at 80 % of the blend), the spine
  follows, the arms trail, the head arrives last. Every part still lands exactly at the end of the blend, so step timing
  never moves. Blends < 0.2 s (hits, swings, draws, the strike engine) are untouched.
- **Anticipation + follow-through** on BIG changes (hip drop > 5, spine turn > 12°, a hand travelling > 18 units) with
  `blend` ≥ 0.3 s: the body dips the other way first (up before crouching, the arm back before reaching), and spine / arms /
  head pass the pose by a few % and settle. Legs never overshoot.
- **Idle life**: a living person held in a resting pose for more than ~1 s sways slowly (spine, feet stay put) and now and then
  glances down / up; seated people glance and settle. Poses: `stand alert arms_crossed hold_phone hands_on_hips lean_wall
  hands_in_back think_chin look_far wait_shift` and `sit_chair sit_floor hug_knees sit_bucket sit_slump sit_elbows_knees
  sit_wall`. Never the dead, never crowds, never with `grip` / `hands` / `struggle` / attached / down, side view only.
- **Talk gestures**: while an actor `say`s in `stand` / `alert` / `wait_shift` with empty hands, the front hand makes small
  open-hand beats and the head nods on the words.

Planner rules:
- Slow, big changes get a real `blend` (0.5–0.9 s: kneeling down, getting up, reaching high, lowering a body) — that is where
  the overlap and the anticipation show. Snappy beats keep 0.1–0.25.
- `flow: false` on a pose step = the old single smooth blend (a mechanical move, a puppet-like beat on purpose).
- `idle: false` on an actor = a statue (hiding dead still, holding breath, a frozen beat, a body posed for a photo).
- Do not hand-build sway, glance or talk-hand steps any more; spend the steps on story actions.

## Everyday poses (side view, facing right)

Standing attitudes: `hands_on_hips` · `shrug` · `think_chin` (hand at the chin, the other arm across the waist) ·
`hand_to_ear` (listening) · `look_far` (shading the eyes) · `wipe_brow` · `hands_up` ("don't shoot": two L-shaped arms) ·
`hands_clasped` (worry, prayer) · `hands_in_back` · `wait_shift` (weight on one leg) · `lean_wall` (a wall BEHIND: face away
from it) · `peek` (round a corner AHEAD, the hand on its edge) · `reach_up_high` (top shelf) · `hands_on_knees` (out of breath — since motion 23 one of many rest poses: "Tired, winded, hurt (motion 23)" below).

With others: `hug` (two huggers ≈ 16 units apart, facing each other) · `comfort` (hand on the shoulder of someone ≈ 20 units
ahead).

Eat / drink / phone: `drink` (head back, hand at the mouth — give the bottle / mug `rot`) · `eat` (bowl in the back hand, the
front hand at the mouth) · `kneel_phone` · `sit_phone` (= the hold_phone arms; mixing `{legs, arms}` still works).

Low work: `pick_floor` (squat, the back hand on the knee, the front hand on the floor ahead) · `kneel_reach` (kneeling, both
arms forward: replaces the common mix kneel + reach_forward) · `kneel_tend` (kneeling, both hands low on someone lying ahead —
first aid, checking a body).

Sitting: `sit_type` (at a desk; `CYCLE type`) · `sit_slump` (exhausted, head down) · `sit_elbows_knees` (leaning forward,
hands together at the knees: worry, waiting) · `sit_wall` (on the floor, back to a wall behind, knees up).

Lying: `sleep_curl` (on the side, knees drawn up, the back arm under the head) — with `expr: "sleeping"`.

## Everyday cycles (`cycle: { name, rate }`)

| cycle | rate | what |
|---|---|---|
| `beckon` | ≈ 1 | come here: the front forearm flicks toward the face |
| `type` | ≈ 2.5 | typing at a desk (seated, hands peck alternately) |
| `pant` | ≈ 1.3 | out of breath, hands on the knees, back heaving (motion 23: prefer a rest pose + `breath`) |
| `nod` | ≈ 1.6 | yes: the head dips and comes back (2–3 cycles) |
| `sob` | ≈ 2.2 | hands to the face, the shoulders shaking (with `expr: "crying"`) |
| `scrub` | ≈ 1.5 | wiping / scrubbing / stirring: the front hand circles. `y` = hand height (default −44, a counter; ≥ −20 = the floor: the actor kneels), `x`, `r` (radius, 4) |
| `fidget` | ≈ 0.25–0.5 | shifting weight from foot to foot while waiting |

## Silhouette (H2-E030 — engine pass F, 2026-11-08)

A person seen only as a dark shape — standing against a lamp / a bright doorway, or a stranger kept mysterious until the reveal
(Gus before the Day-60 finale: his white walrus moustache must not show).
- **Actor** `silhouette: true | { color?, from?, until?, fade? }` — the WHOLE figure (head, hair, headwear, face items incl. moustache /
  beard / glasses, body items, held props, contact shadow) is drawn as ONE flat dark shape (default `#14161a`) with a thin ink ring
  round its outline and NO face features (no eyes, mouth, moustache). `from` / `until` (s, shot time) = on from / off at, fading over
  `fade` (default 0.3 s).
- **Step** `{ t, silhouette: true | false | { color?, fade? } }` in `do` — switch on / off with a short fade from that time (the reveal:
  `{ t: 2.4, silhouette: false }`, or `silhouette: { fade: 0.8 }` on the base and a slow reveal step `{ t, silhouette: false, silFade: 0.8 }`).
- The pose, walk, talking mouth and props all keep moving under it; only the drawing is flattened (an SVG filter on the figure
  group; a `thermal` filter on the same actor comes back when the silhouette goes off). Off by default — actors without the key are untouched.
- Demo `episodes/H2-E030_unemployed_zombie/h2/_demo/F_items.json` shots `f_sil` (static, `until` reveal, step on / off, a carrier with a
  crate in colour `#262a33`) and `f_sil_close`.

## H2-E031 pass 2A (2026-11-10): shaking the head, heaving, low two-hand reaches

- **Cycle `shake_head`** `{ n? (3 shakes), amp? (1; 1.3 = hard), rate? (≈ 2.4; 3 = hard), base? (a pose name to shake over — `"stand_front"`
  reads best; default a relaxed side stand), lines?: false }` — "no": the head yaws left-right (the face slides across the head with a
  small tilt), eased in and out, still after `n` shakes (the base pose holds after). A hard shake (amp ≥ 0.8) draws two short motion arcs
  each side of the head at the fast middle of each swing (`lines: false` = none). Side view reads (the eyes swing to the head's front edge
  and back toward the camera) but FRONT view reads best. Write it as a step: `{ t, cycle: { name: "shake_head", n: 4, amp: 1.3, rate: 3,
  base: "stand_front" } }` (a cycle on the actor's base, outside `do`, does not run). Jo behind the bullpen fence (p08 sh_s8_026): the
  base pose = her pose there. The mirror of `nod`. Demo `A2_items.json` `shake_head`.
- **`heave_low` → `heave_up`** — lifting a fallen edge off someone: `heave_low` = a deep squat, back straight and tipped forward, arms
  straight down past the knees, both hands UNDER the edge at shin height ahead (grip ≈ x 26–28, y −10 rig units); `heave_up` = the legs
  drive up, back straight (leaning back a touch), the edge at chest height (hands ≈ x 16–19, y −58). Give the lift a slow `blend`
  (0.8–1.0) + `expr: "shout"`; pair it with B2's `pallet` `lift` keyed to the same times (the far edge = the pivot). Demo `heave`.
- **`kneel_reach_low`** (on one knee, leaning in, both hands to the floor ahead ≈ x 20–23, y −3: a bag, a body, a ball), **`kneel_reach_knee`**
  (kneeling, both hands to a thing standing by the front knee ≈ x 17–19, y −12: a bucket, a crate — p04 sh_s4_011), **`crouch_reach_low`**
  (squatting on both feet, both hands to the floor ahead ≈ x 19–22). Stand the thing at the hands' x: free prop x = actor x + face × hand x × s.
- **`carry_heavy`** — a heavy load hugged low in both arms (two stacked crates, a box of tins), leaning back; see `cast-items.md` "pass 2A".

## Engine pass 2C (H2-E033, 2026-11-11): crowds that go in through a door, crowds that wait restlessly

Both are opt-in fields on a zombie / human crowd (or one of its `phases`); a crowd without them renders as before.

- **`enter` — into a doorway / tunnel mouth** (instead of a one-off fg cut-out the dead walk behind): a phase
  `{ at, behavior: "enter", to: [x, y] | "<spot>", … }` (alias `enter: { at: [x, y], … }`). `to` = the floor point in the mouth.
  Each member walks there (nearest first) and goes through ONE at a time (`gap` s, 0.55; `lanes` 1 = single file, 2 for a wide door);
  the later ones queue a little behind (`queue` 0.24 figure heights apart, pressing toward it, arms out); going in it turns its back
  (`dir` [0, -1] = up the screen into the depth; [±1, 0] = a side door), walks `depth` px past the point (0.35 figure heights),
  darkens toward `dark` (#0b0c0e), shrinks to `shrink` (0.85) and fades out over the last `fade` s (0.8). Gone members stay gone.
  `w` (px, mouth width), `gait` (shamble / walk / run), `speed` (px/s). The plate's arch occluders (fg, z ≈ the mouth's floor y) still
  frame them. Crowd `kill` waves skip members inside this phase. Throughput ≈ one member per `gap` + its walk-up: 9 dead ≈ 6–8 s.
  ```json
  { "kind": "zombie", "mix": "gull_island", "n": 9, "area": [760, 760, 1180, 900], "face": 1, "behavior": "idle",
    "phases": [{ "at": 0.4, "behavior": "enter", "to": "mouth", "gap": 0.6, "gait": "shamble" }] }
  ```
  Demo `episodes/H2-E033_commando_zombie_part2/h2/_demo/E2C_enter.json` (tunnel mouth + the two courtyard arches).
- **`restless: 0..1` — a waiting crowd that lives** (a queue at a stair foot, at a door, behind a barricade): on the crowd (every
  idle phase) or on an `idle` phase (`restless: 0` there = off). Members shuffle their feet (a step forward, a step back, one foot after
  the other), bob and snap their heads, reach out harder now and then; the front share (`press`, 0.34 of the crowd, measured toward
  its `face` number or point) leans in and surges forward in pushes. They keep their place (no drift); a `kill` wave drops them where they
  stand (the offsets die out over 0.35 s before the kill). Humans: weight shift, small steps, eyes wandering. Only `idle` (not `still`,
  `bang`, moving or `swarm`). 0.4 = uneasy, 0.8 = straining. Demo `h2/_demo/E2C_restless.json` (A plain idle, B restless 0.8 + a kill,
  C a human queue).

## H2-E034 engine pass B1 (2026-11-12): quail, the outer-edge walk

Rig block "H2-E034 engine pass B1 (rig)"; gait registration in stage.js block "H2-E034 engine pass B1". Demo
`episodes/H2-E034_ninja_zombie/h2/_demo/B1_acting.json` (sheet `_demo/B1_stage_ep/h2/preview/B1_acting/snaps/`).
- **Pose `quail`** (side) / **`quail_front`** / **`quail_back`** — hiding as a tight still ball on the floor or a grating (Day 19 / 47):
  an UPRIGHT crouched ball (feet flat on the floor, hips low on the heels, knees to the chest, back rounded forward, head tucked down
  onto the knees, arms wrapped round the shins) — a small round lump, not lying curled on its side (that is `sleep_curl`). Hold it still: actor `idle: false` (no breathing
  shift), `blink: false` for a frozen stare, or `expr: "eyes_closed"`. Differs from `hug_knees` (sitting on the floor, back upright)
  and `cower` (arms over the head).
- **Gait `edge_walk`** (cycle `edge_walk`, ≈ 38 px/s at s 1.8) — the slow careful silent walk on the outer edges of the feet (Day 33
  / 47): body level, knees soft, short deliberate steps with a high lift and a slow set-down, arms held a little out for balance.
  `go: { to, gait: "edge_walk" }`; pose `edge_walk` = a still frame of it. Not `sneak` (a crouch) and not `stalk` (a deep crouch).
- Step-over poses `step_over_a` / `step_over_b` (a thread / a low obstacle) — use the step `step_over` (set-pieces.md "Tin on a thread").
- **Pose `back_pain`** (side: bent forward and a little sideways, the near hand pressed to the lower back, the other on the thigh, head
  down) · **`back_pain_high`** (the hand over the shoulder to the upper back) · **`back_pain_front`** (front view: leaning to one side,
  the hand on the side of the lower back). Give `expr: "worried"`; in a fight, the fight-gen beat `pain` (close-quarters.md).

## Motion 15 (H2-E037 engine pass C, 2026-11-19) — cycles on a seated / kneeling body, an arm in front of the head
On with h2/cast.json `motion: 15` or a shot's `stage.motion: 15` (decided at mount). Demo `episodes/H2-E037_electrician_zombie/h2/_demo/e037_C_demo.json`
(shots C_seat15, C_shush15); regress set `m15_check`.
- **Cycles keep a low pose's legs.** A cycle (`nod`, `pant`, `scrub`, `shake_head`, `sob`, `beckon`, `fidget` …) on a figure whose held pose is
  low (`sit_chair`, `sit_floor`, `kneel`, `crouch` … — hips ≥ 10 units down) moves only the upper body: the legs, hip drop and hip x stay the
  held pose's; the cycle's head (tilt / yaw), arms and the swing of its lean ride on the held lean (its forward lean capped at +25); arm
  reach points (`ik`) move with the lowered shoulder; `pant` puts the hands on the held pose's knees. Before (and below motion 15) the cycle
  stood the figure up for its length (E037 PB: nods and pants on the sitters / kneelers). A cycle whose own pose is already low (`type`, a
  floor `scrub`) is kept as it is. Cycle field `legs: "base"` = on at ANY motion level (any held pose); `legs: false` = the old stand-up.
  Write the held pose first (`pose: "sit_chair"`), then the cycle step; end it with a pose step (the held pose again).
- **An arm drawn in front of the head** (any motion level — new names only). Poses: `shush` (side view: the near hand's index finger up
  across the lips, head dipped), `shush_front` (front view), `hand_over_mouth` (side: the palm over the mouth — a gasp held in, "don't
  scream"), `hands_over_eyes` (front view: both hands over the eyes). Before, a hand at the face was drawn UNDER the head and read as a hand
  at the jaw. A pose carries `armFront: 0 | 1 | "both"` (+ `finger: [dx, dy]`, the index finger from that hand, figure units) — write your
  own pose object with them for other gestures (a hand over the eyes against glare, scratching the head from the front). The actor field /
  step `armFront: 0 | 1 | "both" | false` forces it for any pose (false = never; unset = the pose decides). The arm stays in front while it
  blends in / out. Side-view `shush` reads facing either way.

## Carry, lift, set down, support (motion 20, 2026-11-20)

Owner: "support a person, carry a person, put a person down" (SP01 7:04: a body popped from the floor onto the shoulder, dropped off it).
Gate: `h2/cast.json motion ≥ 20` OR the shot's own `stage.motion: 20` (an older episode's re-staged shot). Below it the steps are ignored
(validate warns); old `on` + `draped` shots draw exactly as before. Code: `channel/h2/stage.js` + `rig.js` blocks "motion 20 pass: carry".
All steps go on the CARRIER / HELPER; the carried body needs no steps (give it its lying / sitting pose and its `expr`).

- **`lift: { target, carry?: "shoulder" | "arms" | "back", dur? (1.2), at?: [x, y], face?, walk? }`** — from `t` he walks / side-steps to
  her side (a spot a step in front of her in depth; `at` overrides it, `walk` = the approach in s), turns to her if needed, kneels and bends
  (back + knees), both hands reach and GRIP her body (shoulder: upper thigh + knee; arms: under the knees + under the back; back: both
  thighs, hands behind him), and rises with the load. Her joints travel continuously from the exact frame before the lift into the
  carried pose (bone-length blend, per-part lag: hips lead, arms trail, head last — the limp head and arms hang), her root follows his
  shoulder / hip, the hands stay on her body every frame. Carried poses: `draped` over the shoulder (head down his back), **`cradled`**
  (face up across his forearms, head and arms dangling, knees over his near arm; carrier **`cradle_carry`**), **`ride_back_limp`** on
  his back (carrier `carry_back`). Timing (k = dur / 1.2, from the arrival t1): bend 0.35k · grip by 0.36k · she leaves the floor at 0.38k
  and is on him at 0.85k · standing in the carry pose at 1.2k. `lift: { target, dur: 0 }` = already carried from `t` (a shot that
  STARTS with her on him — give him the carry pose, her any pose). Lying bodies: shoulder / arms read best; piggyback from a sitting body.
- **Carrying**: his own `go`s while she is on him become a LOAD WALK — no `dur` / `speed` written → 0.8 × the gait speed, side-on only
  (no depth view; motion 25: depth views too — "Motion 25: carrying heavy / big things"), leaning 6° into the load (arms: 3° back); her arms / head / shins swing with his steps and settle after the lift. A
  `face` flip while carrying swings both round his root over 0.24 s (no mirror pop). Fights while carrying: strike as usual (025).
- **`set_down: { target, to?: [x, y], pose?: "lie_back" | "lie_side" | "sit_floor" | "sit_wall", face?, dur? (1.2), end? ("kneel") }`** —
  he goes down on one knee, she slides off the shoulder / out of the arms in his hands along an arc to the floor (hips first, the head
  LAST — it settles, never bounces), his hands move from the carry grips to her neck + chest (lie) / back + thigh (sit), let go after
  contact (≈ 0.9k → 1.1k), he ends in `end`. She ends exactly in `pose` at `to`. Defaults: lie → her head toward him, ≈ 30 units in front
  of his knee (arms carry: her hip 20 units in front); sit → facing him in front (piggyback: behind him). Start it AFTER his walk ends
  (validate warns). An old `on: { actor }` carry is taken over by a set_down automatically (its `on` steps are dropped).
- **`support: { target, side?: "near" | "far", weak?: true | "<pose>" } | null`** — his arm round her waist, her arm over his shoulders
  (both hands really there every frame), she leans on him and they walk on HIS root: his `go` moves both (give it a slow `dur`); she
  limps (`limp_supported`, back view `limp_supported_back` on his arm-0 side, front view a depth walk), easing in / out of the walk with
  him; standing still she is `m20_lean_on`. Side view: `near` = she is a step in front of him in depth (drawn over him), `far` behind.
  `support: null` lets go: she stands (0.5 s) — or with `weak` sinks to `sit_floor` (or the pose named) over 0.9 s, ready for a lift.
- **New poses** (any motion level): carrier `m20_reach_low` / `m20_reach_mid` / `m20_heave` / `m20_heave_arms` / `m20_heave_back` /
  `m20_lower` / `m20_lay` / `cradle_carry`; carried `cradled` / `ride_back_limp`; supported `m20_lean_on`.
- Demo `episodes/H2-SP01_machine_zombie/h2/_demo/m20_carry_gen.mjs` (8 shots: shoulder / arms / piggyback lifts, carry + lay down,
  set down against a pillar, support side / walking away, the full rescue). Regress set `m20_check`.

## Tired, winded, hurt (motion 23, 2026-11-20)

Owner: "the tired pose is one single bend-over-and-pant for every case". Before: every winded body = `hands_on_knees` / cycle `pant`
(77 shots in E020–E038, also where the line said "lean on the wall / a desk / the fork", "throws up", "slides down the wall", "holding
his arm", "your knee throbs"). Now: a REST POSE that fits the place, the hands and the hurt + a BREATH LAYER on top of any pose.
Code: `channel/h2/rig.js` + `stage.js` blocks "motion 23 pass: tired / winded". Pose sheet: `node pipeline/h2/pose-sheet.mjs --tired`.
Demo `episodes/H2-E038_farmer_zombie/h2/_demo/m23_tired_gen.mjs` (7 shots). Regress set `m23_check`.

**Rest poses (any motion level; side view facing right; places in figure units from the root, a standing figure ≈ 96 tall):**

| pose | what | place it |
|---|---|---|
| `hands_on_knees` | the old one: bent double, hands on the knees | — keep it for one beat per part at most |
| `bent_hold` | bent, one hand on the front knee, the other hanging with what it holds (gun, knife, pan) | — |
| `hips_bent` | hands on the hips, bent a little, head down (walking it off) | — |
| `head_back` | hands on the hips, chest out, head tipped back gulping air (fit bodies) | — |
| `hands_on_head` | (old) fingers on the head — a fit body recovering | — |
| `brace_wall` | one hand flat on a wall AHEAD, leaning into it, head hanging | wall at x ≈ 30 |
| `brace_wall_arm` | spent: the forearm up the wall, the brow against it | wall at x ≈ 27 |
| `brace_low` | both hands on a desk / counter / sink / cart / rail ahead, arms locked, head down | edge x ≈ 22, top y ≈ −44 |
| `lean_tool` | both hands stacked on a long tool planted upright (fork, staff, sledge, bat, crook) | the hand-1 prop is stood upright, foot on the floor |
| `lean_tool_low` | the same on a short bar (crowbar, pry bar, axe ≈ 33), bent lower | as above |
| `kneel_spent` | down on one knee, both hands on the up knee, head hanging | — |
| `all_fours` | on hands and knees, head hanging (spent or sick) | — |
| `lean_wall` → `slide_wall_mid` → `sit_wall` | back to a wall BEHIND, sliding down it (step `slide_down`) | wall behind at x ≈ −12 |
| `sit_legs_out` | on the floor, legs straight out, leaning back on both hands | — |
| `lie_gasp` | flat on the back, one knee up, a hand on the chest, the other arm out | — |
| `retch` / `retch_brace` | doubled over to throw up: a hand on the knee (or a support ahead at x ≈ 24, y ≈ −44), the other on the stomach | — |
| `clutch_arm` | the hurt arm (hand 1) held to the stomach, the other hand gripping it | — |
| `clutch_side` | a hand pressed to the ribs, bent toward it | — |
| `clutch_knee` | weight on the back leg, the hurt front leg out, a hand on that knee | — |

**Breath layer** (motion 23: h2/cast.json `motion ≥ 23` or the shot's `stage.motion: 23`) — actor field / step
`breath: "light" | "hard" | "spent" | null | { level, calm?, rate?, fog?, mouth?, sweat? }`:
- From `t` the body breathes on top of whatever pose / cycle it holds: a quick in-breath, a long out-breath; a bent body rocks about
  the hip, an upright one lifts its shoulders, a lying one lifts its chest; the head lifts on the in-breath; hard / spent = the mouth
  gulps (light = closed; `mouth: false` keeps it shut, a number = how wide). Rates ≈ 0.42 / 0.92 / 1.2 breaths per s; spent breaths are
  uneven. Hands resting ON something (knees, wall, desk, tool, floor — `H2.TIRED23[pose].plant`) stay put; the elbows give.
- `calm: s` — eases down to light over ≈ s seconds (getting the breath back: use it on the beat after a fight).
- `fog: true` — a puff of breath on every out-breath (cold night, winter dawn: the line "your breath smokes").
- `sweat: 0–1` — the sweat beads. `null` ends it. Changes cross-fade over 0.4 s. Walking / running: a third of the heave.
- The old `pant` cycle is left alone (it heaves by itself).

**Step `tired`** — `{ t, tired: { pose?: "auto" | <pose>, breath?: "hard" | "light" | "spent", near?: "wall" | "low" | "tool" |
"floor" | "wall_back", wound?: "arm" | "side" | "knee", sick?: true, blend? (0.5), calm?, fog?, sweat?, expr? } }` — the rest pose and
the breath in one step (`tired: "spent"` / `tired: "brace_wall"` short forms). `auto` picks: wound → clutch_*; sick → retch (near low /
wall → retch_brace); near → the braced pose; a long tool in hand → lean_tool (bar → lean_tool_low); anything else in hand → bent_hold /
hips_bent; spent → kneel_spent / hands_on_knees / all_fours; by the actor's combat level — ELITE recovers standing (head_back,
hips_bent, hands_on_head), SKILLED hips_bent / head_back / hands_on_knees, ORDINARY doubles over (hands_on_knees, kneel_spent,
hips_bent) — never the pose the actor already holds. spent sets `expr: "tired"` unless `expr` is given. Write `near` from the plate:
the place must really be there (a wall / desk edge at the distance in the table).

**Step `slide_down: { dur? (1.4) }`** — from `lean_wall`: down the wall to `sit_wall` (validate warns from another pose).

**Planning rules (owner 2026-11-20):**
- Draw the rest the LINE says: lean on a wall / a desk / the fork / the rail, throw up, slide down, hold the arm, the side, the knee, lie
  gasping. `hands_on_knees` only when the line just says "out of breath", once per part per actor.
- Every winded beat gets a breath (`breath` or `tired`); after a fight `calm: 4–8` so it settles while the scene goes on.
- Rests vary: never the same rest pose for one actor twice in a part (unless the same rest continues over the next shots); a fit job
  (soldier, firefighter, athlete) recovers standing (head_back, hips_bent), a civilian doubles over / goes down on a knee.
- Two people resting in one shot rest differently (one braced, one standing).
- Cold scenes: `fog: true`.
- Gate: `node pipeline/h2/tired-check.mjs <ep dir> [--part N | --file …]` clean (REPEAT / TOP / CLAUSE / FOG; NOBREATH = a note).
- E041 gate pass (2026-12-02): a `slide_down: { slide }` step is the evac chute (OBJ `evac_slide`, aircraft.md), not this wall slide —
  tired-check no longer counts the slide_wall_mid / sit_wall the motion-23 pass lays on it as rest beats (nor the clause "slides down"
  on an evac_slide shot), and validate drops its "starts from …, not lean_wall" warning. TOP counts rest BEATS: one rest carried over
  the next shots (same actor + pose, ≤ 8 s between beats, what REPEAT calls continuity) is one beat, not one per shot.

## Side-lying arms rest (motion 30, 2026-11-22)

H2-E018 v12 E5 (p02 sh_s2_036_1: sleeping Leo in a navy puffer showed a coat / arm post sticking straight up). The side-lying poses are
a standing figure turned −90° about the feet, so its front faces the sky: an arm written "forward" rose into the air — a thin line bare,
a coloured post in a `jacket` / coat sleeve. At motion ≥ 30 (cast) `sleep_curl` lays its front arm along the body (hand on the hip) and
`lie_side` rests both (the back arm along the floor under the head, the front one on the hip); legs unchanged. Crowds `behavior: "lie"`
and the bodies that use `lie_side` get the resting arms too. Older episodes keep their drawing.

## Motion 44 (2026-11-23) — steps keep the facing (fights read)

Owner on H2-E018: "the fights look chaotic, the figures move erratically". The core turned a figure to ANY `go` longer than 2 px: a
5–60 px shuffle, half step or back-off spun it round (E018: 564 such turns; 113 figures turning round twice within 1.2 s in its fights).
At motion ≥ 44 (cast or `stage.motion`), nothing to write:
- a ground `go` whose sideways distance is under 0.35 × the figure's height (≈ one step) and that names no `face` keeps the facing the
  figure has at that moment (set by a face step, a blow, an aim…) — it steps / shuffles / hops back without turning;
- a `go` with gait `walk_back` / `run_back` / `shamble_back` that moves mostly ACROSS the screen = backing off: the side gait, facing
  kept (those names are the BACK-VIEW depth walk; along the depth they stay that);
- `face` on the go still wins; long moves turn as before; crawls, climbs, slides, jumps, flights, riders, animals untouched.
Gate for the blocking that is left: `node pipeline/h2/fight-read.mjs <ep> [--check] --part N` — FLIP (turns round twice in 1.2 s),
SKATE (slides > 0.45 × its height without stepping), RUSH (faster than a sprint), OVERLAP (two living figures inside each other),
FIRE (a round through an ally), JITTER (below). Fix brief: `pipeline/h2/FIGHT_READ_BRIEF.md`. Module `src/stage/99o_motion44_steps.js`.

### Motion 44 also: text in time and in frame, plate doors (owner 2026-11-24, H2-E018 25:05 / 5:47 / 5:31 / 14:43)
- **Text reads before the voice ends.** paper / screen rows: the last row is written by 70 % of the shot (85 % when the reveal starts after
  half the shot) — `step` shrinks by itself (≥ 0.3 s a row); a `word` reveal ends by 75 %. Write `at` early (the note shows while the line
  reads it); the narration never waits for the pen.
- **Text fits.** A plain paper whose rows do not fit its sheet (title + lines at the 46 px pitch, or a line wider than the sheet) is drawn
  with the auto-fit layout (`fit: true`: smaller hand, wrapped) instead of running off the bottom.
- **Text stays in the frame.** Gate `node pipeline/h2/text-fit.mjs <ep dir> [--part N]` (h2-merge runs it): CROP = a paper / phone / screen
  leaves the camera frame while it is on (move it in, make it smaller, frame wider); LATE / SQUEEZE for older motion levels.
- **A plate door goes with its plate.** A `plate_fade` to ANOTHER place inside one shot fades out the moving doors measured on the old plate
  (hinge / rolldoor / slidedoor / shutter `{ door }`) under the same sweep — unless the new plate has a door of that name (a lights-off twin).
  Module `src/stage/99o_motion44_steps.js` (helpers in the same file).

### Brace — waiting for the charge (owner 2026-11-24, H2-E018 13:40)
"Waiting for the dead to charge, the figures twitch non-stop — getting into position they must be steady; even scared, a ready stance
holds, it does not jerk and flail (the schoolboy above all)." E018 had 35 runs of FAKE activity, written to pass the idle gates: short
`go`s back and forth every 0.6 s (a walk cycle starting and stopping, arms swinging off the weapon), an `aim_kneel` whose aim / lean
rocked ±7 every 0.6 s, the head snapping left / right every 0.5 s.
- A figure that waits for the dead to come (a ready stance, a weapon up, an aim held for a clear lane) writes ONE step:
  `{ t, brace: <s> | true | { dur, breath: "light" | "hard" | "spent" | false, pose } }` (any motion level) — the pose taken and held,
  feet planted, breathing (hard by default); the engine's idle life / auto gaze / `feel` on top. `fight-tempo` (GAP / WAIT) and
  `action-detail` (IDLE) read it as ready, not idle — for at most 4 s and only while no dead one is within 1.5 m (then it acts).
- Life while waiting = `breath`, `tremble`, `feel: "fear"`, ONE `look` at what matters, a `jolt` on a bang, a single step back when one
  comes close — never a loop. A real reaction (raise the weapon to guard, flinch back into a doorway, step in to line up the blow) beats a brace.
- fight-read code **JITTER**: short gos reversing 3+ times in ≈ 3 s (or in / back / in within 2.4 s not ending in a blow), gos to the
  spot the figure stands on (walking in place), ONE pose whose aim / lean rocks A-B-A-B, the head flipping side 3+ times in 3 s — with no
  blow / round / grab between. Fix by hand, or `node pipeline/h2/unjig.mjs <ep dir> [--parts N] [--write]` (turns each run into a brace,
  drops it outright where no dead is in the shot; backups `h2/parts/_bak_unjig_pNN.json`). Two different poses repeated (wind / blow,
  pull / reach) are work done twice — never a jitter. Helpers `pipeline/h2/brace.mjs`.


## Entrances and exits — nobody pops (unpop pass, 2026-12-01, no motion level)
Owner 2026-12-01 (H2-E040, 483 POPIN + 65 VANISH in its last gates: "sửa triệt để"): a figure never appears or vanishes inside the picture.
438 of E040's pops were an actor `hidden: true` + a `show` step in view, then a `go` (the dead "bursting out of the crowd"); the crowd layer
had no hand-off. Write one of these instead (pop-check exempts each; `pipeline/h2/pop-check.mjs` header):
- **Out of / into a crowd** — actor `enter: { from: "crowd", crowd?: <crowd index | id>, r?: px, at?: s, look?: "crowd" | "actor" }`: at its
  entry (`at`, else its first `show`) the crowd member nearest its spot (within r: max(180 px, 1.6 heights); same kind; not killed / shot;
  scale ±25 %; the go after it stays ≤ 3.6 heights / s (2.8 for the living), a run stays ≥ 2.3 heights / s and ≥ 0.7 of the planned distance, from the planned side) leaves the crowd and the actor starts in its place, facing its way — a nameless dead
  actor also takes the member's look (`look: "actor"` keeps its own); no go after it → a short run (dead) / walk (living) to the planned spot.
  `exit: { into: "crowd", crowd?, r?, at?, blend?: 0.8 }` = the mirror at its last `hide`: the nearest member (held out until then) slides from
  the actor's spot into its crowd place. Keep the `hidden` + `show` / `hide` steps: the keys only change what happens at them. In a Master
  Take the keys ride on the take's actor (fuse-takes puts `at` on the take clock). Engine `stage/99zj_unpop.js`, `H2Stage.UNPOP.summary(S)`
  (`enter` / `exit` claims, `miss` with the reason: no member within r, all killed, too fast …).
- **Out of a doorway** — start it in a painted-open door (`plates_meta.doors[k].painted: "open"`) or a door object open there and move it out
  (it must move ≥ 0.28 heights in 0.55 s).
- **From behind a cut-out** — start it where an opaque `fg` (alpha ≥ 0.85) hides the WHOLE figure (feet above the occluder's z) and move out.
- **From off-frame** — start it just outside the camera's frame on its ground line and run in (the dead 2.4–3.2 heights / s, the living walk
  1.3–1.8 or run) so it reaches the old target at the old time; `show` happens off-frame.
- **Exits** — walk / run on out of frame, into a doorway or behind a cut-out and `hide` there; a body down stays (no hide); a body in water
  `fade`s (0.4 s) — never a hide in view.
Fixer: `node pipeline/h2/unpop.mjs <ep dir> [--parts N,M] [--only id,…] [--write] [--json out]` — reads pop-check's rows on the current part
files (`pop-lib.mjs checkPlan`: part stages → Master Take compiler → carry, in memory), tries the rules above in that order on the mounted
shot / take and keeps a fix only when pop-check no longer flags that figure (crowd hand-off also tried a little later with the same arrival;
speeds the slowest that fits); writes `h2/parts/pNN.json` (backups `_bak_unpop_pNN.json`), prints `id · who → rule`, LISTS the rest (an
actor continuing from an earlier shot of a fused take, no time before the arrival …) for a hand fix. Then `part-gates.mjs <ep> --part N`
(pop-check + fight-read: a changed entry must not add SLOW / FLIP / RUSH).

## Acting basics: prop turn, pose mixer, cycles on the move, strides, head tilt, talk, stare (engine passes 2026-10-21)

(moved here verbatim from the core `H2_SHOT_GUIDE.md` on 2026-12-01.)

**Engine pass 2026-10-21 (after H2-E005) — use these instead of the old workarounds:**
- **Turning a held prop over time**: step `propTo: { rot, dur, ease }` (degrees, + = clockwise in the figure's facing frame;
  works on upright props too: a crook swung forward at an ankle ≈ `rot: 90`). `prop: {type, rot}` on a later step now
  re-aims the same prop instead of being ignored.
- **Pose mixer**: `pose: { legs: "kneel", arms: "reach_forward", lean?, ht?, bob?, sway?, view? }` (or `base: "…"` + one
  part) — the legs/body height of one pose with the arms of another. New poses `kick` (near leg swung high forward) and
  `hook_low` (both arms low forward: a crook hook, a jab).
- **Moving with a cycle**: `go: { to, gait, cycle: "climb"|"wave"|"paddle"|"crawl"|…, rate?, cx? }` runs that cycle while
  moving (phase from the distance, or `rate` cycles per second; `cx` = the ladder offset for `climb`). Animals: `go: { gait:
  "climb" }` (or `cycle: "climb"`) scrambles up a ladder; pose `dangle` = carried / lowered on a strap (use `offWalk` + a rope).

**Engine pass 2 (2026-10-21):**
- **Strides are calibrated**: each gait's stride is measured from its own leg swing and scales with the figure's size, so the
  planted foot stays put for big and small (far) figures alike. Default speeds are unchanged (stage px/s): give a far,
  small walker its own `speed` or `dur` so it does not race.
- **Actor head tilt**: step `head: deg` (− = looking up, + = down).
- **Talking without a quoted line**: `expr: "talk"` or a step `chat: seconds` moves the mouth in a speech rhythm (reported
  speech, someone explaining off-mic); `say` stays for quoted lines (lip-sync to the voice).
- **No blinking**: actor `blink: false` (or a step `blink: false|true`) — a stare.

## Crowds: depth sort, heads turning, phases and scatter (engine passes 2026-10-21)

(moved here verbatim from the core `H2_SHOT_GUIDE.md` on 2026-12-01.)

**Engine pass 2026-10-21 (after H2-E005) — use these instead of the old workarounds:**
- **Crowds always depth-sort** with the actors, objects and occluders by their feet y (a herd you walk inside, a crowd behind
  a gate). A crowd that must stay behind everything (a far view through a window) takes `layer: "back"`.

**Engine pass 2 (2026-10-21):**
- **Crowds turn their heads**: crowd `look: [{ at, to: "up"|"down"|"camera"|[x, y], dur?, spread? }]` — "every face turns up
  to the glass" (`up`: they lean back and look up), "turns toward your voice" (`[x, y]`: they face it and tilt to it), one
  after another over `spread` seconds. Works on animal crowds too (necks rise / turn).

**Engine pass 4 (2026-10-21):**
- **Crowds change behaviour in a shot**: `phases: [{ at, behavior, go?, face?, pose?, panic?, expr? }]` after the crowd's own
  `behavior`/`go` — each phase picks up where the crowd was (a move stops where they got to when the next phase starts);
  `go.at` is relative to the phase. `go.away: [x, y]` (+ `dist`) scatters every member away from a point (a flock bolting, a
  crowd fleeing a bite) instead of toward `go.to`. Works for zombie, human and animal crowds; `look`, `jerk`, `freeze` still
  apply on top. A crowd that finished a move keeps facing the way it went.

## Seated front / back view, actor `view`, a pose at t 0 (motion 54, H2-E041 engine pass B, 2026-12-02)

Engine `stage/99zo_e041B_seat.js` + `rig/99zo_e041B_seat.js` (+ one gated line each in `rig/00_core_joints.js` `joints()`,
`stage/00_core_timeline.js` `seatCycle15` and the pose blend, `stage/99zj_e041a_1turb.js` seated crowd). Gate motion 54; below it every
shot draws as before. Demo `episodes/H2-E041B_Bdemo/h2/_demo/b_demo.json` (BV_aisle, BV_head, BV_t0).

- **Seated seen from behind / the front.** A seated pose (`sit_chair`, `sit_belt_grip`, `sleep_seat`, `brace_seat` … — both feet forward
  on the floor) drawn in `view: "back"` / `"front"` gets depth legs: the thighs run into the depth, knees a little apart, the shins down to
  the floor (a stool read, never the side-view thighs splayed sideways), each hand where the side pose puts it (same height, forward =
  into the depth: hands in the lap stay in the lap). From behind: back of the head, no face, hair `back`, the **lap belt hidden**
  (behind the body / seat back); from the front the lap belt crosses the lap. Lean is not drawn in a depth view (a brace reads upright —
  use the side view for the brace itself). Write it as `pose: { "base": "sit_belt_grip", "view": "back" }`, the actor key `view`
  (below), or a crowd `view: "back"` (the seated / seat_drop / brace crowd phases of the cabin kit now draw it; before 54 they ignored it).
  A down-the-aisle plate (`upper_cabin_aisle_*`, camera at the back): the passengers face AWAY = `view: "back"`; the seat-row occluders
  hide everything under the shoulders.
- **Actor key `view: "back" | "front"`** (+ step key `view`, from that step on; `"side"` returns): every held pose without its own view
  is drawn in that view — `stand` → `stand_back` / `stand_front`, `z_stand` → `z_back` / `z_front`, any other pose → `{ base, view }`; a
  `view` step without a pose re-draws the held pose in the new view (default blend). Before motion 54 the key did NOTHING on people
  (E041 `view: "front"` on You in sh_s5_021_1 / 023 drew the side view). Walking gaits keep their own depth / side views.
- **Cycles keep the view**: `nod`, `shake_head`, `sob` … on a front / back held pose stay in that view (a seated one keeps its legs —
  motion 15 rule); before 54 a `nod` on a back-view seat turned the figure to the side view and stood it up.
- **No face on a back head**: the face group was already hidden; the `low_bun` back hair drew two arcs at the bun that read as a
  mouth — now an off-centre swirl (motion 54 shots only).
- **A pose at t 0**: a pose step at `t ≤ 0.05` with no `blend` = the figure is in that pose from frame 0 (a seat / kneel written at t 0
  used to stand the figure up for the default 0.25 s blend ≈ 5 frames). An explicit `blend` and carry's own t 0 steps stay as written.
  `blend: 0` anywhere now means NO blend (before 54 it read as 0.25 — the E041 P07 `blend: 0` workaround did nothing).

```json
{ "who": "ezra_kade@rifle", "key": "kade", "x": 716, "y": 847, "face": -1, "view": "back", "pose": "sit_belt_grip", "offWalk": true,
  "do": [ { "t": 1.1, "cycle": { "name": "nod", "rate": 1.6 } }, { "t": 2.6, "cycle": null } ] }
{ "kind": "human", "mix": "aurelia_passengers", "n": 20, "seats": [[688, 746], …], "view": "back", "behavior": "seated",
  "pose": "sit_belt_grip", "belted": true }
```

## H2-E043 pass C — counts, a strap hang, the two-man carry, the collar lift (2026-12-05, no motion level, opt-in)
Module `channel/h2/src/stage/99zr_e043C_1acts.js` (mount pre hook — runs before the restraints / motion-20 / motion-54 kits — + joints hook
`e043c_acts`). Demo `episodes/H2-E043_sailor-cruise_zombie/h2/_engine_C/c_acts.json`.
- **Step `count_shells: n | { n, every? (0.45 s), keep?: true, scale? (1.4) }`** — on an actor holding a pump gun (`prop`, hand 1): the gun low across
  the waist (`shell_thumb43`), the shells thumbed out one by one into the lead palm (prop2 `shells_palm` n = 1 … n, a small jolt and a click each),
  then the palm raised to the chest and looked at (`shell_look43`). `keep: false` = 1.2 s later prop2 + pose return. `{ "t": 0.35, "count_shells": 5 }`.
- **Step `count: { look?: ["<actor>" | [x, y], …], n? (without look), every? (0.6 s), hand? (0 = prop2 | 1), from? (1), scale? (1.3) }`** — the hand
  raised at the shoulder (`hands`) counting on its fingers (`count_fingers` 1 … 5, round again), the head turning to each person in turn; at the end
  `hands: null` and the hand's prop back. `{ "t": 1.5, "count": { "look": ["leo", "agnes", "greer", "sofia"], "every": 0.6 } }`.
- **Drag key `lift: true | "<pose>"`** (with `alive: true`, `at: "collar"`) — the target is crouched / kneeling / on top of someone: it is yanked up to
  `z_stand` / `stand` (or the pose; `liftDur` 0.45 s) as the dragger arrives, then hauled backward on its feet (the motion-54 standing haul,
  injuries.md §8) — no floor drag. `{ "t": 1.9, "drag": { "target": "d5", "at": "collar", "alive": true, "lift": true, "to": [1010, 925], "dur": 1.2 } }`.
- **Step `strap_hang: { from: [x, y] | { actor, at? ("hand1") }, len? (6 units of strap above the hands), sway? (7°), strap? ("#6a5f3a" | false),
  until?, pull?: "<actor>", release?: t }`** — hanging under a rail by a bag strap: arms straight up (`hang_strap43`), the hands `len` under the
  anchor, the body swinging and dying out (no ground shadow), the strap drawn from the anchor to his chest. Outboard of a rail = put the hull /
  deck edge in front as an `fg` cut-out (E043 sh_s2_020: `deck_edge`, z 690) and the anchor ON the rail top (only hands and head show). `pull` = a
  dead one hangs from his feet below him; at `release` it drops away. (Named `strap_hang`: the E037 `hang` step is another kit.)
- **Support key `with: "<actor>"`** (two-man carry) — on the first helper's `support { target, side, with }`: the second helper walks up to her other
  side (a little ahead of her, 8 units the other way in depth), grips her waist (`grip { at: "waist", hand: 0 }`), copies every walk of the first
  helper (offset) until its `support: null`; her other arm is over his shoulders (IK, side view), her bad leg held off the ground, bent back (`leg`:
  0 | 1, default 1; `hop: false` = not). Side view stacks three figures: frame it 3/4 or from the front for a clear read.

## H2-E045 pass A — the rite (2026-12-05, no motion level, opt-in)
Module `channel/h2/src/stage/99zu_e045a_1rite.js` (step keys only).
- step `anoint: "<actor>" | { target, mode?: "oil" | "cross" (oil), dur? (2.2), kneel?: true | false (auto: a lying / floor-sitting /
  kneeling / downed target = kneel) }` — the near hand reaches the target's forehead and the thumb traces a small cross (down, then across);
  `oil` = the `oil_stock` in hand 0, opened at +0.35 s (foley `rs-cuff-click`), a soft gleam left on the forehead for 3 s. Pose `anoint_kneel45` /
  `anoint_stand45` + facing are set for the step, the pose before comes back at the end. Living or dead, lying / seated / standing target.
  Place the anointer at the HEAD end of a lying target, ≈ 0.25–0.3 heights off (kneeling over the body reads wrong).
  `{ "t": 0.2, "anoint": { "target": "d1", "dur": 2.6 } }`.
- step `bless: true | "self" | { over?: "self" | "<actor>" | [x, y], dur? (1.6) }` — the sign of the cross: `self` = forehead → chest → far
  shoulder → near shoulder; `over` = the hand raised in front (pose `bless45`) traces a cross in the air, turned to `over`.
  `{ "t": 0.5, "bless": { "over": "d1" } }`.

## H2-E044 pass A — I-beam balance walk, brick-hole pass, bandage unwind, escalator slide (2026-12-06, no motion level, opt-in)
Modules `channel/h2/src/rig/99zv_e044a_rig.js`, `channel/h2/src/stage/99zv_e044a_steps.js`.
- **Gait & Cycle `balance_walk`** + **Pose `beam_wobble`** — cautious heel-to-toe tightrope walk along narrow steel I-beams (arms held wide for balance, eyes down on the beam, exact foot-travel stride so feet never skate: `{ "t": 0.2, "go": { "to": [1160, 560], "dur": 2.2, "gait": "balance_walk" } }`), paired with `pose: "beam_wobble"` when a slung load pulls the walker off balance.
- **Step `pass_hole`** `{ hole: [x0, y0, x1, y1] | "<door/obstacle id>", to: [x, y], dir?: "in" | "out" ("in"), dur? (1.1), hideEnd?: bool, endPose?: string }` — living actor ducks low (`pass_duck44`) and steps cleanly through a breached brick wall opening; stage-space `<clipPath>` clips the figure to `hole` while on the far side of the wall so limbs never poke over intact brickwork (`hideEnd: true` hides the actor once inside a dark room).
- **Step `unwind_bandage`** `true | { hand?: "l" | "r" | 0 | 1 ("l"), dur? (1.4), mark?: bool (true) }` — raises both hands (`treat47_stand`), circles the opposite hand around the wrapped wrist while a white bandage ribbon unspools, suppresses any `inj47` `mitt` on that hand at `0.62 * dur`, and reveals a dark charcoal cartoon bite-crescent (`mark: true`, non-gore) on the bare hand/wrist.
- **Step `stair_slide`** `{ from?: [x, y], to: [x, y], dur? (0.95), pose?: "back" | "feet" ("back"), stayDown?: bool (true) }` — rapid slide down steep wooden escalator steps on one's back (`stair_slide_back44`) or heels (`stair_slide_feet44`), pitched to the slope with tread-bump vibration, dust puffs, `bd-slide-down` foley, and `sit_legs_out` landing.
- **Poses** `sit_pole_lap` (Rosa seated on floor at dawn, spear laid horizontally across her knees in both hands), `lean_wheel_bar` (Dorota leaning full weight onto a bar wedged in a blast-door wheel), `draw_on_hand` (drawing on the back of a raised hand).
