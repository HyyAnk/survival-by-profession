# Baseballs — thrown balls, tins and note balls (H2-E031 pass B, 2026-11-10)

Thrown things on the stage: the step `throw` on a thrower, the object `ball` (alias `baseball`) in flight and after it lands, and
the object `note_ball` (the marker note on a ball, in a close / insert). Code: `channel/h2/stage.js` block "H2-E031 engine pass B";
the throw poses and the held props (baseball, tin, pebble) are agent A's (rig.js "H2-E031 pass A", `guide/cast-items.md`).
Demos: `episodes/H2-E031_baseball-player_zombie/h2/_demo/B_balls.json` (40 m-style clang ×3 with the dead turning, turnless throw
cracking a skull behind a counter, hip throw, wrist disarm, jaw, tin down a stairwell), `B_glass.json` (skylight → gutter, a ball
landing at someone's feet, one rolling to the feet, a still pile), `B_notes.json` (note close, long note, writing "WHO ARE YOU?");
runner `node episodes/H2-E031_baseball-player_zombie/h2/_demo/B_run.mjs gen | validate --file f | preview --file f | video …`.

## Step `throw` — the whole throw on the thrower (use it for every throw)

On the thrower, step `t` = the RELEASE: `{ t: 2.4, throw: { style?, to, …any ball field } }`.
- `style`: `"crowhop"` (outfielder: one skip forward on the rear foot, full overhand throw, long follow-through — the default for a
  long throw "on a line"), `"hip"` (a quick side-arm snap from the hip, no wind-up), `"turnless"` (thrown across / behind the body
  without turning: the body keeps facing away), `"down"` (over a rail, straight down a stairwell), `"lob"` (underhand, a high arc onto
  a roof / over a wall), `"over"` (the old `throw_wind` → `throw_release`). Each writes its wind-up keys before `t`, the release at
  `t`, the follow-through and a recover to the pose held before (crowhop ≈ 0.55 s before → 0.7 s after; hip 0.12 → 0.45).
- The hand empties AT `t` (the held ball / tin / pebble in `prop` or `prop2` → null) and the ball object starts from that
  hand (the ball centre of agent A's pose). Re-arm for the next throw with a later prop step (the ball again) ("he takes another
  from the bag"). Throws ≥ 1.3 s apart for crowhops.
- The thrower turns to face the target first (not `turnless`; `turn: false` = keep the facing). Crow hop: a `slide` of `hop` units
  (22) forward during the skip (`hop: 0` = none).
- Overrides: `wind` (s before t), `windPose`, `pose` (the release pose), `follow: false`, `recover: "<pose>" | false`, `after` (s).
- `prop`: what is thrown (default = what the hand holds, else the ball): ball, tin, pebble, stone or any rig prop (drawn
  tumbling). A held note ball (A's ball prop with `text`) keeps its words in flight.
- Every other field goes to the ball object (below): `to`, `end`, `path`, `dist`, `floor`, `rest`, `kill`, `hit`, `turn`, …

## Object `ball` (alias `baseball`) — a thrown ball / tin from release to rest

`{ type: "ball", from: "<actor key>" | [x, y], t (release), to: [x, y] | { actor, pt, hand? }, end?, path?, dist?, speed?,
flight?, apex?, arc?, floor?, rest?, prop?, text?, size?, minR?, … }` — usually written for you by the `throw` step; write it by hand
for a thrower off-screen ("someone throws from across the road", "something arcs out of the back of the last truck").
- **Flight under gravity**: apex = g·F²/8 metres above the chord, at the depth of the ball — so a pro throw (36 m/s, 40 m in ≈ 1.1 s)
  is a near-flat line and a lob climbs high. `path`: `"line"` (36 m/s; hip 30, turnless 26) · `"arc"` (18 m/s) · `"lob"` (13 m/s) ·
  `"down"` (thrown down at 5 m/s, accelerating). Flight time = distance ÷ speed, the distance measured from the screen AND the depth
  (the ball shrinks as it flies away and grows toward the camera — size and spacing follow 1 ÷ distance). `dist` (metres) = the real
  throw length when the thrower is off-screen (`from: [x, y]` outside the frame has no depth: give `dist`, e.g. 40 across the road);
  `flight` (s) / `speed` (m/s) / `apex` (m) / `arc` (0..1 of the width, arrow-style) override it. Release P0 from an actor = its hand;
  from a point the ball is at the target's depth unless `s0` / `floor0`.
- Looks: white leather, red seams (with stitches when big), a short white trail over the last ≈ 0.09 s and a speed stretch in flight,
  spin. Never smaller than `minR` px (3.2) so it reads in a wide; `size` scales it. `prop: "tin"` etc. draws that prop tumbling.
- **Scale on a wall / roof**: a target point above the ground line (a shutter, a skylight) has no ground scale — give `floor: y` (the
  floor under it: the ball drops to it) or `s1` (px per rig unit there).
- **Ends** (`end`; default `hit` with an actor target, else `bounce`):
  - `hit` + `to: { actor, pt }` — `pt: "head"` / `"temple"` / `"face"` on a dead one = the KILL (W01: crack flash, dry puff, it drops
    back, eyes shut — "the ball cracks off its skull and it topples back"); on a living man = a heavy blow, no kill (`kill: true` to
    kill). `"jaw"` on a living man = he staggers (head snaps back, pushed 12). `"wrist"` / `"hand"` = the held gun is knocked out: it
    spins away, lands and skids ~2.4 m (`skid` m; `disarm: false` keeps it), the man clutches the wrist (`after: "<pose>" | false`).
    `"chest"` on a dead one = a jolt, it keeps coming. `hit: {…}` adds / overrides the hit fields (`down`, `push`, `pose` …). The ball
    pops back toward the thrower and drops to the victim's floor (behind a counter that stands in front of the victim it drops out of
    sight: the floor ball sorts with the actors and occluders by depth).
  - `clang` — steel (a shutter, a skip, a car): a bright flash + star on the spot, three sound-ring waves, the ball drops, bounces and
    comes to rest at the foot. **Every dead head turns to it**: zombie crowds get a `look` at the spot + a `jerk`, zombie actors that
    are not moving face it (`turn: false` = none; `range` px limits it). `shake: "<id>"` jolts that shutter object (set-pieces). Several
    clang balls on the same spot pile up side by side at its foot (`pile: "<name>"` groups them by hand; `rest: [x, y]` = an exact spot).
  - `glass` — a thud on sloping glass (a pale ring), a tiny hop, it rolls down `roll: [[x, y], …]` (the slope, accelerating; `rollDur`)
    and drops into the gutter at the last point (gone behind the lip; `fall: y` = it falls on to that floor instead).
  - `bounce` / `land` — `to` is the GROUND point: it bounces (land: one small hop) and rolls to `rest: [x, y]` or `{ actor, dx?, dy? }`
    (rest at someone's feet: "a ball rolls to your feet", "lands on the parapet at your feet"). A little dust at the first bounce.
  - `catch` — `to: { actor, pt: "hand", hand? }`: it ends in that hand (the catcher gets the ball prop at arrival).
  - `none` — a miss: it flies on out of the picture.
- **A ball lying still**: no `t` / `from`: `{ type: "ball", x, y (the ground point), pile?: n, text? }` — the balls already at the
  shutter's foot, a ball on the parapet, the seven balls in the bag ("Seven scuffed balls": prefer agent A's `ball_bag` prop open).
- Layer: in flight over everything (`layer: "front"` keeps it there after the end too); on a floor it sorts by depth (`z` overrides)
  through an internal helper object `ball_ground` (made by the ball — never write it).

## Object `note_ball` — the note (THE mystery: it must read)

`{ type: "note_ball", x, y, r (px, 230), text | lines, spin?: deg | [[t, deg]…], pitch? (14), roll? (−6) | keys, wobble? (true),
scuff? (0.7), grass? (0.6), write?: { at, dur, marker?: true, arm?: true }, held?: true | "left" | "right", light?: true | { x, y, r,
color }, bg?: true | color, at?, fadeIn?, until?, front? }` — a big scuffed, grass-stained practice ball in a close: the words in black
marker (H2Hand) wrapped on the sphere between the seams, each letter foreshortened toward the limb.
- `text` wraps by itself to ≤ 4 lines, breaking after a full stop; give the lines yourself with `\n` (or `lines: [...]`) for a long
  note: `"TOMORROW. TWO A.M.\nDON'T OPEN THE DOCK.\nHE LIES."`. 1–3 lines read best; keep each line ≤ ~20 characters.
- `spin` (deg, 0 = the words face the camera) as keys turns the ball in the hand until the words come round: `[[0, -95], [1.4, 0]]`.
- `write: { at, dur }` = the words appear letter by letter under a black marker (felt tip on the letter, a stick arm to the frame
  edge) — Day 25 "you write on a practice ball: WHO ARE YOU?". Use `scuff: 0.2, grass: 0` for a clean practice ball.
- `held` = a bold stick arm from the lower edge, the hand a thick line cupped round the lower rim. `light` = a warm torch pool behind
  it ("you read it by torchlight"); `bg` = a dark backdrop over the whole frame (the insert look, front layer). The plate stays under it,
  so any plate works. Inserts in `h2/inserts.d` are AI pictures without text — the note is always this object, never an insert image.
- A note ball in flight / lying: the `ball` object with `text` draws the same words when it is big enough (≥ 6 px radius), smudges
  otherwise.

## Recipes (H2-E031)

- **Day 27 mass kill**: rack top near end, `throw { style: "crowhop", to: <the shutter spot>, end: "clang", floor: <shutter foot y>,
  shake: "dock1" }` three times ≥ 1.3 s apart with re-arm steps; the aisle crowd `phases` move toward the shutter after the first
  clang (the clang already turns their heads); later shots: `{ type: "ball", x, y: <foot>, pile: 6 }` at the shutter.
- **2 a.m. skylight**: `ball { from: [-160, 160], t, to: <glass point>, dist: 40, path: "arc", end: "glass", roll: [<down the pane>,
  <gutter>], floor: <roof y>, text }` + SFX at t + flight; then the `note_ball` close.
- **Tin down the stairwell**: `throw { style: "down", prop: "tin", to: { actor: "<nearer dead>", pt: "temple" } }` on the top landing.
- **"You throw without turning"**: `throw { style: "turnless", to: { actor, pt: "head" } }` with the thrower facing away.
- **Wrist**: `throw { style: "over", to: { actor: "gunman", pt: "wrist" } }` — the pistol skids across the tiles.
- **Answer from the truck / over the wall**: `ball { from: [<off-screen>], t, dist: 14, path: "lob", to: <ground at the feet>, end:
  "land", rest: [...] , text: "THE PARK." }`.

## SFX

In the library: `metal-clang` (shutter ring — a short sharp one; `ball-clang-far` for far away), `brace-head-crack` / `bone-crack`
(skull crack), `glass-thud-bodies` (too heavy for a ball — see below), `can-rattle` (tin landing), `throw-whoosh-soft` (the throw),
`marker-scrawl-paper` / `marker-squeak` (writing on the ball), `bat-swish`. Missing (add with `desc` in the shot's `sfx` so the build
generates them): `ball-clang-shutter` ("a baseball thrown hard rings off a steel roller shutter in a big empty warehouse, one bright
metallic clang with a long ring"), `ball-skull-crack` ("a baseball cracks off a skull, one hard hollow knock, no gore"),
`ball-thud-skylight` ("a baseball hits a sloping glass skylight at night, one hard thud, then it rolls down the glass and drops into a
metal gutter"), `ball-bounce-concrete` ("a baseball drops and bounces three times on concrete, then rolls"), `glove-pop` ("a
baseball caught in a leather softball glove, one sharp pop"), `ball-wrist-smack` ("a baseball smacks into a wrist, a pistol clatters
and skids across tiles").

## Known limits

- The dead turn their FACES / profiles to a clang; a crowd's side / back view is fixed per shot — for "they turn their backs and pour
  toward the shutter" cut to a shot whose crowd has `view: "back"` or `face: [x, y]` toward the shutter.
- A ball is a few px in a wide (true size); the trail and the clang flash carry it — push in (zoom ≥ 1.5) for a hit you must see.
- `pt: "wrist"` takes the gun from `prop` (else `prop2`); `to.hand: 0` names the lead hand.

## Blades that stay in (H2-E034 engine pass B1, 2026-11-12)

Code: `channel/h2/stage.js` block "H2-E034 engine pass B1" (a wrapper on the ball object + a stuck-blade item on the figure). Demo:
`episodes/H2-E034_ninja_zombie/h2/_demo/B1_blades.json` (stage `_demo/B1_stage_ep`, made by `_demo/B1_gen.mjs`).
- **Point first (`nose: true`, 2026-11-14, H2-E034 owner):** on a `throw` / `ball` with a prop (kunai, knife): the blade flies straight along its path, point first, no spin — a decisive killing throw. `noseOff` (deg) turns it for a prop drawn on another axis. Opt-in; without it the prop spins as before.

- **Thrown kunai / shuriken stay in.** A `throw` (or a `ball`) whose prop is `kunai` or `shuriken` and that ends `hit` on an actor now
  STAYS stuck in the part it hit (`to.pt`: `head`, `back`, `chest`, `shoulder` …) at the angle it arrived, and rides that body as it
  falls and lies (it turns with the head / torso). A head hit on a dead one kills as before. `stick: false` = the old pop-off and
  drop; `stick: true` makes any thrown prop stay in. `depth` = units buried (kunai 5, shuriken ≈ half its radius).
  `{ t: 2.4, throw: { style: "hip", to: { actor: "z1", pt: "head" } } }` with `prop: { type: "shuriken", points: 8 }` in the hand.
- **`end: "stick"`** — `to: [x, y]` on a wall / door / post: the blade bites in at that point along its flight (a short quiver) and
  stays (`floor: y` = the floor under it, for the depth sort; `depth`). "The kunai goes into the door frame beside his head."
- **`end: "skid"`** — off a helmet visor / a steel plate (`to: { actor, pt: "head" }` or a point): sparks and a star flash at the
  contact, the blade spins away up and over and lands LYING (flat, the prop's `lying` look) at `rest: [x, y]` (the gutter; default
  1.4 m on, on the target's floor), a short slide. `skid: { dir? (±1, default on along the throw), up? (m, 0.4), dist? (m), dur? (0.55),
  slide? (m, 0.22), rot? }`. An actor target jolts a little (a light hit; `hit: false` = none). SFX `kunai-skid-visor` (name it with a
  `desc`: "a steel throwing knife glances off a motorcycle helmet visor, a sharp scrape and ting, it clatters into a gutter").
- **Melee: strike `leave: true`** (or `leave: "<part>"`) — the blade in the striking hand stays in the target at the contact (the
  hand empties; the hand is `strike.hand`, else the one holding a kunai): `{ t, strike: { target: "z3", pose: "blade_thrust_r",
  weight: "kill", pt: "head", leave: true } }`.
- **Step `pull`** `{ t, pull: "<key>" | { from: "<key>", hand? (1) } }` — the last blade stuck in that body slides out over 0.14 s and
  is in the hand (prop / prop2). Stand / crouch at the HEAD end first (`crouch_reach_low`, `kneel_reach_low`).
- **Placed bodies** (shot earlier): actor `blades: [{ type: "shuriken" | "kunai", part ("head"), angle (deg: 0 = out forward, 180 =
  out of the back, −90 = up — turns with the part; `world: true` = fixed on screen), points?, size?, depth?, scale? }]` — Day 21 "an
  eight-point star in its head" (`points: 8`), Day 39 the courier "between his shoulders" (`part: "back", angle: 180` on a body in
  `lie_front`), Day 45 "in the back of the head" (`angle: 180–210` on bodies face down). Crowd `blades: { type, part, angle, spread?
  (30), n | frac, points?, seed? }` on a lying crowd (`behavior: "lie"`; those lie on their backs: use `angle: −70`, the top of the head).
- **Ball `lie: true`** (any thrown / dropped prop): once it has come to rest it is drawn lying flat (`lying` look) — the stethoscope on
  the floor, a kunai in a corner.
- **A `throw` after a `pull`** throws the pulled blade (it is in the hand from `pull` t + 0.14: the type of the last blade thrown at / left
  in that body, else its placed `blades`, else a kunai; `pull: { from, prop }` names it).

## Upright throw (H2-E034, 2026-11-13)

`throw { style: "upright" }` — the cold throw standing STRAIGHT (owner, H2-E034 sh_s1_027 "standing straight, you throw"): feet planted
as in `stand`, torso vertical, no crouch, no lunge, no step, the free hand hanging at the side; only the throwing arm (hand 1) moves —
up beside the head with the blade behind the ear (`throw_upright_wind`, 0.5 s before t) → a short straight release forward at shoulder
height (`throw_upright`) → the arm left pointing at the target (`throw_upright_follow`), recover 0.9 s after. Flight on a line at 24 m/s.
Works with any held throwable (kunai, shuriken, ball). A slow, deliberate wind-up: `wind: 0.75`; keep the arm out and lower it yourself
later: `recover: false` + a `pose: "stand", blend: 0.9` step. Example (a thrown kunai that stays between the eyes):
`{ t: 2.1, throw: { style: "upright", wind: 0.75, to: { actor: "thorne", pt: "head" }, kill: true, hit: { down: false, push: 2 }, recover: false } }`
with `prop: { type: "kunai", hand: 1 }` on the thrower. Code: rig.js / stage.js blocks "H2-E034 upright throw (2026-11-13)" (opt-in:
a new style name only).
