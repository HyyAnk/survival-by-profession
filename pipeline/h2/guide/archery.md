# H2 guide module — archery

Bows, archery poses, step `shoot`, arrows in flight / stuck, quiver count, hunt kit, birds and animals of the hunt (E024).
Part of `pipeline/h2/H2_SHOT_GUIDE.md` (read the core first; names → modules in `pipeline/h2/ENGINE_INDEX.md`).

## Engine pass (H2-E024 archery)

2026-11-01, Wyke Castle game fair → the moor → Scarth. Test shots: `episodes/H2-E024_hunter_zombie/h2/_demo/archery_demo.json`
(the episode had no shots.json / plates yet, so the official tools run on a demo stage with borrowed plates:
`node episodes/H2-E024_hunter_zombie/h2/_demo/run_demo.mjs preview --shots ad_04_shoot_flat,ad_07_ansel_sky --at 0.3,0.6,0.9 [--tag x]`
and `… run_demo.mjs validate`; frames in `…/_demo/stage_ep/h2/preview/<tag>/snaps/`). Look rule 5.9 everywhere: solid colours.
All items below are additive: existing episodes render byte-identical (checked frame by frame on E005/E010/E011/E014/E019/E021/E022/E023).

### Bows (props held in the BOW hand)
- **The bow is held in hand 0** (the front arm, toward the target); the string comes back to the **draw hand = hand 1**. Give the
  prop as an object or a string — `prop: { type: "compound_bow" }` / `"compound_bow"` (the bow ignores `hand`). Every bow draws
  itself from the pose (riser at hand 0, string straight at rest, bent back to hand 1 at full draw, limbs flexing with the pull).
- `compound_bow` — the hero's: black riser + grip, short limbs, two cams, cables, a sight with a green pin, a short stabiliser.
  `broken_string: true` = the Day-30 snap done (two loose halves hang from the cams; no arrow can be nocked).
- `longbow` — Ansel's six-foot yew war bow: one tall curve, pale sapwood back + dark heartwood belly, leather grip, horn nocks; as tall
  as he is (its lower tip rests on the ground in `bow_rest`). Free prop on a table: `{ type: "prop", prop: "longbow", x, y, scale:
  figure s, rot: 90 }`. On his back: body item `bow_slung` (below).
- `fishing_bow` — the cheap bowfishing recurve (dark green) with a round spool REEL bolted under the grip. `arrow: "fish"` nocks the
  heavy white barbed arrow and draws the fine line from the reel to its tip (the arrow object then carries the line, below).
- Which arrow is nocked: `arrow: "hero" | "ansel" | "fish"` on the prop (defaults: compound / fishing → hero, longbow → ansel).
  Arrows: **hero** = black carbon shaft, orange vanes, grey broadhead · **ansel** = long pale wooden shaft, long white goose
  feathers, square iron bodkin · **fish** = heavy white shaft, no vanes, barbed point. The string, the nocked arrow and the line are
  drawn OVER the head (the string touches the face, the vanes show at the jaw).
- Arrow in the fist: prop `arrow` `{ type: "arrow", style?: "hero"|"ansel"|"fish", note?: true }` (forearm frame, point forward);
  `arrow_note` = Ansel's white arrow with a paper wrapped round it and tied (Day 25). Free prop: origin = its middle, use `rot`.

### Archery poses (side view; `arg` = the aim)
The pose builder puts the draw hand ON the jaw (anchor under the jaw, string to the face), the bow hand at arm's length on the
arrow line through it, the draw elbow out behind (the T-form). **Aim** (deg, + = down, − = up) = the arrow line: a step
`{ t, pose: "bow_draw", arg: 25 }` or a mix `pose: { base: "bow_draw", aim: 25 }`. The body leans into steep shots (bending at
the waist shooting down, leaning back shooting up), the head follows the arrow.
- `bow_rest` — bow held low at the side, no arrow. `bow_ready` — the hunter's ready position: arrow nocked, bow low and canted
  forward-down, fingers on the string.
- `bow_nock` — the draw hand reaches back over the shoulder to the quiver, an arrow comes out (in hand). `bow_set` (`arg` aim) —
  the arrow on the string, bow up in front, about to draw. `bow_set_kneel`.
- `bow_draw` (arg aim, default 0) — full draw. `bow_hold` = the same, held steady. `bow_loose` (arg) — the release: the string
  snaps back, the arrow is gone, the draw hand flies back past the ear, the bow arm stays up.
- `bow_draw_down` / `bow_loose_down` (default aim 40: shooting down from a wall or a high seat) · `bow_draw_up` / `bow_loose_up`
  (default −45: a high clout arc) · `bow_draw_kneel` / `bow_loose_kneel` (kneeling behind a battlement; arg aim).
- `longbow_draw` / `longbow_loose` (Ansel, default −35) — the English draw to the ear, the body leaned into the bow, a high angle.
- `bow_half_draw` (arg, default −4) — trying the war bow: the string only halfway. Add `tremble: 0.5` (arms shaking), expr worried.
- `bow_block` — the bow held crossways in both hands as a bar against a lunging dead (grip in hand 0, hand 1 on the upper limb).
- `bow_draw_back` — "on your back in the heather, holding it off with the bow": lying on the back, the bow held up across the chest
  in both hands. Like `lie_back` the actor's x is the FEET end (head ≈ 75 units behind): put the dead (`z_crouch_over`, facing
  him) over his chest, ≈ 40 units behind his x.
- Cycle `bow_shoot` — `{ t, cycle: { name: "bow_shoot", rate: 0.4–0.6, aim, kneel?: true } }`: nock → set → draw → hold → loose in one
  go, repeating (the mass-kill night). The release is at 0.84 of each cycle (t0 + 0.84 / rate + n / rate): put an `arrow` object
  (with `loose: false`) or a crowd kill wave there.

### Step `shoot` — one aimed shot, the whole beat (use it for almost every shot)
On the archer, step `t` = the RELEASE: `{ t: 2.4, shoot: { to: { actor: "z1", pt: "head" } | [x, y], arc?: 0 (flat) … 1,
flight?: s, aim?: deg (auto from the target and the arc), hold?: 0.5 (s at full draw), nock?: false (the arrow is already on the
string: starts from bow_set), stance?: "kneel", style?, stick?, hit?, kill?, down?, recover?: "<pose>" | false (default bow_rest
0.6 s after), after?: 0.6 } }`. It writes: `bow_nock` at t − hold − 0.95 (one arrow out of the quiver count), `bow_set`
t − hold − 0.5, the draw t − hold − 0.22, the loose at t, the recover; and the arrow object. Longbow → `longbow_draw/loose`.
Leave ≥ 1.5 s before the release for the nock (or `nock: false`). Two quick shots: the first with `recover: false`, the second
`hold: 0.3` ≥ 1.3 s later.

### Object `arrow` — a silent arrow in flight that STAYS where it lands
`{ type: "arrow", from: "<archer key>" | [x, y], to: [x, y] | { actor, pt: "head"|"chest"|"shoulder"|"neck"|"hip"|… }, t (the
release), flight?: s (auto ≈ distance / 1700 px/s + arc × 0.9), arc?: 0 … 1, style?: hero|ansel|fish (default: the bow's arrow),
stick?: "body" (auto with an actor) | "wood" (a beam, a gate post, a tree: buried a little, a short quiver) | "ground" | "water"
(a splash, it sinks) | "none" (flies on: a miss), hit?: { …the target's hit fields } | false, kill?: true, down?: style, line?: true,
sag?, depth?, s? (px per unit), loose?: false, front?: false }`.
- No flash, no smoke, no brass — a bow is silent (put a soft string thump SFX at t, the hit sound at t + flight). The arrow flies
  nose-first along a parabola (arc 0 = flat and fast; 0.3–0.5 = a clout arc; 1 = dropping almost straight down), a faint streak.
- **Into a body** it stays stuck at the angle it arrived and rides the body as it falls and lies (an extra body item). **A head hit
  is a kill** (W01 rule: `hit { kind: "bullet", weight: "kill", down: "back" }` — a dry puff, the body drops, eyes shut; it falls
  away from the shot). **A body hit (shoulder, chest) does NOT stop the dead** ("He doesn't even slow"): a small light jolt, no
  hit-stop, it keeps coming. `kill: true` makes any part lethal; `hit: false` = no reaction. Animals (the hind): the arrow goes in
  and is not drawn stuck (give `to` the chest, then the animal runs / falls).
- With `from` = an archer holding a drawn bow, the release pose (`bow_loose` …) is added at t for you when the last pose before t is
  a draw pose (keeps its aim). From off-screen (Ansel on the church tower): `from: [1700, -500], arc: 0.35, style: "ansel"`.
- **The fishing line**: a `fish` arrow from an archer with the `fishing_bow` (or `line: true`) draws its line from the reel to the
  arrow in flight and after it sticks (it sags a little and hums once). Afterwards the line can become the rope: a `rope` with
  `from: { actor: "you", at: "reel" }` (new rope endpoint: the reel of the bow that actor holds) `to: [the arrow point]`, `w: 5`,
  tan — "you tie the flag rope to your end, Bryony hauls it across"; later a fixed `rope` from beam to battlement.

### The string snap (Day 30)
Step `{ t, bow_snap: true }` on the archer at full draw: a crack flash at the nock, the string halves flick loose from the cams and
hang, the nocked arrow is gone, a jolt; the bow stays `broken_string` from then on (later shots: `prop: { type: "compound_bow",
broken_string: true }`). Then `{ t: +0.8, pose: "bow_rest", blend: 0.6 }` — "the bow is dead in your hands".

### Arrows already stuck (bodies shot earlier)
- Actor field `arrows: [{ part: "head"|"chest"|"shoulder"|"neck"|…, angle: deg, world?: true, style?: "ansel", len? }]` — `angle`
  = where the fletched end points: 0 = out forward (the way the figure faces), −90 = straight up, 180 = back. Without `world` it
  turns with the body part (an arrow in an upright head, angle −60, still sticks out of the head when the body lies); `world: true`
  = fixed on screen (best for bodies that never move).
- **Pinned to a field gate** (Day 51): pose `z_pinned` (face-on, slumped, head lolled, knees giving) + `expr: "eyes_closed"` +
  `arrows` with `world: true` angles pointing up-out (e.g. −150 / −30), feet on the gate's foot line.
- Crowd field `arrows: { n | frac, style?: "ansel", part?: "head"|"chest"|"mix", angle? (−70), spread? (30), each? (1), world?
  (true), seed? }` — the dead lying in the ditch / on the road with white arrows (`behavior: "lie"`).
- **Mass kill with arrows** (Day 27): a crowd `kill` wave takes `arrow: { from: [x, y] (the roof / the archer's bow), style?,
  flight? (0.3), arc? (0.12), part? }` — each member's arrow flies in and arrives exactly at its drop; it lies with the arrow in it.
  Pair it with the archer's `bow_shoot` cycle, crowd `look` toward the bodies ("the ones beside it turn to look at it"), never at
  the shooter. Thump + impact SFX on a few drops only.

### Quiver and the arrow count
- Body `quiver` `{ type, count? (6; 0 = empty), fletch? ("#ff6a13"), long?: true (Ansel's long white goose feathers, pale shafts),
  color? (#2a2522), at?: "back" (default) | "hip" }` — a back quiver: side view tilted behind the shoulder with the fletching rising
  behind the head, back view on the back, front view the fletching over the shoulder.
- Actor field `quiver: n` overrides the count in a shot; steps `{ t, quiver: n }` change it; a `shoot` that nocks takes one out
  (0.15 s after the reach). The story count: 8 (Act 1) → 6 (Day 17, `you@fish` from Day 30) → 5 → 4 → 3.
- Body `bow_slung` `{ bow: "longbow" | "compound_bow" | "fishing_bow" }` — a bow across the back, hidden while that bow is in hand
  (`ansel@slung`).

### Hunt kit, birds, animals
- **Falconry**: body `falconer_glove` `{ hand?: 0, color? }` (long tan gauntlet). Species `hawk` (Harris hawk: dark brown, chestnut
  wings, yellow cere), `falcon` (slate back, dark hood, pale breast), `eagle_owl` (big, tawny, round face disc, ear tufts, orange
  eyes) — bird poses / cycles as the peacock / rook (`stand alert peck perch flap fly`). Cast `height` scales them (hawk 1.5,
  falcon 1.35, owl 1.8). **On the glove**: give the bird a fixed `s` (= the falconer's s), `offWalk`, and a step `{ t, perch: {
  actor: "jago", hand?: 0 } }` — its feet stay on that hand every frame (raise the glove with `hands: [[16, -84], null]`).
  **Thrown into the sky**: a later `go: { to: [x, high], gait: "fly", dur }` takes off from the glove (the engine hops it there
  first); `perch: null` lets go without a move. Rooks lifting off a field: species `rook` crowd, `behavior: "graze"` → phase
  `{ at, behavior: "move", go: { to: [x, high], dur, gait: "fly", spread } }`, `stagger` 0.5.
- **Red-deer hind** `deer_hind` (cast `deer_hind`): long legs and neck, big ears, pale rump patch, no antlers (≈ 1.1 m at the
  shoulder). Poses `stand alert graze look_back lie` + gaits `walk trot run`; new animal poses (any species) `fall` (the legs buckle)
  and `lie_dead` (on its side, legs out, eye shut): "she runs twenty metres and goes down in the bracken" = `go … gait run` →
  `pose: "fall"` → 0.4 s → `pose: "lie_dead"`. Body `deer_shoulders` = a gutted hind over a carrier's shoulders (approximate; prefer a
  rope haul).
- **Spaniels**: species `spaniel` (white with a liver saddle and head, floppy ears, a wagging docked tail) — every dog pose / gait.
- **Tree seat + harness** (Day 47): body `harness` (dark shoulder straps, waist belt, leg loops: `you@harness`, `jago@harness`); pose
  `tree_sit` (back to the trunk, legs hanging; the actor's y = the SEAT, `offWalk`, fixed `s`); object `tree_seat` `{ x (trunk centre),
  y (seat top), s, side: −1 | 1 (the seat sticks out on that side), trunk (px wide at that height — measure the plate), tether?: {
  actor, top? (px above the seat, 34 × s), slack? }, slip?: t, color? }` — the seat platform + strut, the straps round the trunk,
  the yellow tether to the actor's back. **Jago's slip**: `slip: t` tips his seat down (it hangs, rattling) and at the same t the actor
  `go: { to: [x, y + 1 m in px], dur: 0.22, ease: "in", pose: "harness_hang", face: 1 }` → then `cycle: { name: "harness_hang", rate:
  0.5 }` (swinging gently on the tether). Put the actor beside the trunk: x = trunk edge ± 6 × s.
- **Rope over the fire** (Day 30): a sloping `rope` (beam → battlement, lower end on your side); Dora = `dora@noapron` with prop
  `apron_loop` (her apron looped over the rope, drawn from hand to hand over the rope) and pose `apron_slide` (hanging under the rope:
  the actor's y = the ROPE line, `offWalk`, fixed `s`); slide her with `go: { to: [x2, y2 on the rope], gait: "slide", pose:
  "apron_slide", dur }`; you on the wall: pose `lean_out_grab` then `grip: { actor: "dora", at: "hand0", hand: 1 }` ("you grab her by
  the wrist"). Fire/smoke objects under the rope.
- **Abseil** down the castle wall: pose `abseil` (feet on the wall to the right, body leaning back, hands on the rope; the actor's y =
  the HIP) + a `rope` from the top; going down = `go: { to, gait: "slide", cycle: "abseil", rate: 1, dur }` (fixed `s`, `offWalk`).
- **Stalking** low behind a field wall: gait `stalk` (a deep crouch walk, 45 px/s) — `go: { to, gait: "stalk" }`.

### Cast items (rig)
- Hair: `blunt_bob` (women's set v2 — Bryony: black chin-length bob, straight blunt hem, straight fringe), `tight_curls` (women's
  set v2 — Dora: short silver tight curls, scalloped edge) — both in the catalog / init / sheets / registry lists; men: `low_ponytail`
  (Jago: slicked back, tied at the nape, the tail to the shoulders), `long_plait` (Ansel: the long_braid outline, a long plait down
  the back; a men's name so the women's registry skips it).
- Facewear: `walrus` (Pell's bushy grey moustache drooping over the mouth corners; the mouth still talks), `round_glasses` `{ color?:
  "#c8322a" }` (Bryony's red round frames), `hood_shadow` (the raiders' faces in the shadow of the hood: list with headwear `hood`).
- Headwear: `ghillie_hood` (the plain hood + shaggy tufts).
- Body: `ghillie_suit` (shaggy strips over the whole body: standing a walking bush, lying `lie_front` a heap of grass), `chain_mail`
  `{ color?, tunic? (#a8302a), broad?: true }` (Hugh: a grey hauberk with a very fine ring texture, long sleeves, the red tunic hem
  below), `iron_keys` (a big iron key ring on the belt), `ring_cord` (a wedding ring on a cord; the carved bow = an insert), `belly`
  `{ color, size? }` (plump: list it between the dress and the apron in the dress colour), `finger_tape` `{ hand?: 1 }` (white tape on
  the draw fingers, Day 27–30), `hand_wrap` `{ hand?: 1 | 0 | "both", color?, stain?: "#b0302a", drip?: true }` (a cloth wrap; the
  stain + a few small red drops = Ansel's bleeding hand Day 0 — mild, cartoon; Bryony's burned hands = plain wraps), `harness`,
  `quiver`, `bow_slung`, `falconer_glove`, `deer_shoulders`.
- Props: `fire_torch` (wooden torch with a live flame on the figure clock, upright — add `glow { follow, from: "hand", color:
  "#ff8a2a", flicker: true }`), `nail` (scratching the days: pose `write_board`), `poker`, `rope_hank` (the flag rope coil), `tape_roll`,
  `iron_keys` (the ring handed over), `picnic_chair`, `arrow_barrel` (free floor prop: a barrel full of orange-fletched arrows ≈ 0.75 m,
  `count`, `empty: true`, `fletch`), `harness_bundle` and `tree_seat_prop` (the stalker's kit), `apron_loop`. Already in the kit:
  `pry_bar` (crowbar), `steel_bar` (the iron bar on the well grille; `bent: deg` = kinked mid-bar, H2-E018 bent lab stand; held along the forearm with `rot: 90`), `bucket` (+ a `rope` for the well), `binoculars`, `candle`, `torch`
  (flashlight), `pot`, `sack`. 
- W01 crowd mixes: `gamefair` (the fair dead: wax jackets + flat caps, tweed, stallholders in white / green aprons, re-enactors in red /
  green / brown tunics, anoraks, a blue fleece; variants `zgf_*`) and `valley` (the dale herd: street + country + fair + town).
- Known limits: bows are side-view props (front / back views show them upright at the hand: fine for carrying, not for shooting
  face-on); the draw hand at the jaw is hidden by the head (the string and vanes show the anchor); `deer_shoulders` is approximate.

## Archery pass 2026-11-23 (owner: "engine về bắn cung, bắn nỏ … làm cả 3 gói")

Code: rig `channel/h2/src/rig/97_archery38.js` (bolt style, crossbow / retrieve / back-front poses, the bow drawn edge-on) + the archery block of
`src/stage/50c_e024_hunter_archery.js` (shoot, arrow, span / pull / pick) + one line each in `60a_e026_sword_e029_cqb.js` (a bow pose on the arm layers keeps
its bow), `40a_combat_gunfire.js` (gunfire `boltFly`), `00_core_joints.js` (blends keep `view3`). Everything is ADDITIVE (new keys / steps / poses:
older shots draw the same, regress `arch_old`); only one thing waits for **motion 38** (h2-init writes it): a bow `shoot` while a `go` is
running shoots ON THE MOVE by itself. Demos (not the video): `episodes/H2-E018_teacher_zombie/h2/_demo/arch38_demo.json`, `FG_arch.fight.json`,
`FG_xbow.fight.json`; regress set `m38_check`.

### The crossbow (the same `shoot` step)
`{ t, shoot: { to: { actor, pt } | [x, y], hold? (0.35), quick?, fire?, stick?, kill?, recover? ("ready"), after? (0.7), aimed?: false } }` with
`prop: { type: "crossbow" }` in hand: the engine turns the shooter and aims like a long gun (`aim`; `aim_ground` at a body on the floor or a
crawler — it dies where it lies), a bolt (arrow style **`bolt`**: short dark shaft, white vanes) leaves the MUZZLE and flies ≈ 2600 px/s,
sticks and hits like an arrow (a head shot kills), the string goes forward (prop `empty`), a small kick, back to `ready`.
- **Step `span`** `true | { dur? (2.4, ≥ 1.4), rate? (crank turns / s, 1.8), quiver?: false, recover? }` — spanned again: nose down, a foot in
  the stirrup (`xbow_span`), the support hand turning the crank at the butt (cycle `xbow_crank`), the string comes back in steps (prop `span:
  0.34 / 0.67`, then `latched`), a bolt laid on the rail (`xbow_load`, one out of the quiver count), up to `ready`. validate warns on a shot
  with no bolt on (two shots without a span between, or a prop with `empty`).
- Prop keys (any level): `span: 0..1` (the string on its way back), `latched: true` (back, no bolt).
- **Spanned BY HAND**: `span: { by: "hand", dur? (2.6, ≥ 2.0), quiver?, recover? }` — a slow bend down (0.85 s), the crossbow set down nose first at
  the front foot (stage object `xbow_ground`, sorted with the actors), a foot in the stirrup, both hands at the string (`xbow_hand_low`) pulling
  it up to the latch (`xbow_hand_up`: the string runs from the limb tips to the hands, clicks onto the latch 1 s before the end), picked up
  latched, a bolt laid on (`xbow_load`), `ready`. Foley: the string creaking back (`xbow-hand`) + the latch click (`xbow-latch`). fight-gen:
  beat `span { by: "hand" }`. Prop key `nostring: true` = the crossbow drawn with no string (the stage draws it).

### The bow: quick, on the move, at a body on the floor
- `shoot.quick: true` — instinctive: hold 0.12 s, the nock / set / draw at 0.62 × the usual times (two quick shots ≥ 0.9 s apart).
- `shoot.move: true` (auto at motion 38 when a `go` runs at the release) — the bow poses ride the ARM layers (`arm0` / `arm1`), the legs keep
  walking / running, the bow keeps its draw and nocked arrow. fight-level flags it below ELITE / SKILLED (ORDINARY stops to shoot).
- A body on the floor / a crawler: `to: { actor, pt: "head" }` aims down by itself (the bow leans into it); at motion 38 (and every bolt) the
  hit leaves the body where it lies (no jump).

### Fire arrows
`shoot.fire: true` (or `fire` on an `arrow` object; `fire: { … }` = actor `burn` fields): a flame on the point from `lit` s (1.2) before the
release (the nocked arrow at full draw / the crossbow's muzzle), streaming back in flight; into a BODY it sets it alight (actor `burn` at the
hit: flail / stagger, fall, char — the motion-17 mantle at cast motion ≥ 17); into wood / the ground it burns on `burnFor` s (6).

### Retrieving arrows (the count goes up)
- **`pull_arrow: { target, part?, at?: [x, y], approach?: false, quiver?: false, recover? }`** at t = the yank: the archer walks up first when
  it stands away — the walk ends where the draw hand reaches the arrow's REAL point on the body as it lies (read after the falls are built),
  OFF the body past the stuck end, facing back at it (or `at`) —, bends over it (`bow_reach_low` from t − 0.4), yanks the last arrow stuck in that body
  (or that `part`) out — it leaves the body — (`bow_pull_up`, the arrow in the draw hand), back in the quiver (`bow_nock`, +1), `bow_rest`.
- **`pick_arrow: { arrow?: "<arrow object id>", at?: [x, y], approach?: false, quiver?: false, recover? }`** — the archer walks up to the arrow
  (the nearest arrow / bolt shot to a point and stuck in the ground or wood before t, or that object; it ends 27 units short of it by
  t − 1.05), a slow crouch from t − 1.0 (`bow_pick`), picked up at t, back in the quiver.

### From behind and in front (package 3)
`shoot.view: "away"` — the archer seen from BEHIND shooting into the picture: poses `bow_nock_away` / `bow_set_away` / `bow_draw_away` /
`bow_loose_away` (view back: the bow edge-on beside the head, the string to the jaw, the arrow along the depth); the arrow flies away
shrinking to the target's size, foreshortened (`fore` 0.4). Put the archer low in frame, the target far up the floor.
`shoot.view: "toward"` — the archer facing the CAMERA (poses `bow_nock_toward` / `bow_set_toward` / `bow_draw_toward` / `bow_loose_toward`,
view front, the bow hand in front of the face, the point head-on): the arrow comes AT the
lens nose-on (a steel diamond, the vanes a cross) growing to `s1` (3.2 × by default) and flies out of the picture (no `to` needed; stick none).
Free `arrow` objects take the same depth keys: `depth3: true`, `s1` (end scale), `fore`.

### Sound, gates, fight-gen
- **Auto foley** (FOLEY_V 7): bow / crossbow release, arrow flight (> 0.22 s), the landing (body / wood / ground), the crank, an arrow pulled /
  picked / drawn from the quiver, every other landing of a crowd arrow volley — kit groups `bow-release`, `xbow-shot`, `xbow-span`,
  `arrow-flight`, `arrow-body`, `arrow-wood`, `arrow-ground`, `arrow-pull`, `quiver-draw` (pipeline/foley-kit.mjs). Never cue them by hand.
- **Gates**: fight-tempo and fight-level read every `shoot` / actor `arrow` as a round (a kill = a head / neck shot or `kill: true`; tier pistol
  for bows and crossbows) and the nock → release / the crank / a pull as busy (combat-tiers.mjs `archShot`); director-check counts arrow kills;
  action-detail mounts the real steps.
- **fight-gen** beats: `arrow` / `bolt` `{ t, target, pt?, quick?, fire?, kill?, move?, nock?: false, recover?: false }` (also any `shot` with a
  bow / crossbow in hand), `span { t, dur?, rate? }`, `pull_arrow { t, target? (default: the last one this archer shot) }`; hands `{ "1":
  { "type": "compound_bow" } }` start in `bow_ready`, a crossbow in `ready`. It warns on bow shots < 1.4 s apart (0.9 quick).

### Crowd volleys (kill waves with `arrow`)
`kill: { …, arrow: { from, style?: "bolt" | …, fire?: true | { burn fields }, s0? | depth3?: true, fore? } }` — `fire`: lit arrows streaming
flame, every member it drops catches fire (the wave's `burn`, motion-17 mantle); `s0` / `depth3`: the arrows start big near the lens (s0,
default 2.4 × the member's size) and shrink to the member (shot from behind the camera into the crowd), foreshortened (`fore` 0.4).

### Known limits
- Bows from behind / in front are drawn almost end-on (tapered limbs curving back with the draw, cams, string to the hand); the side view stays
  the default, `view` shots are for a beat or two.
- `pull_arrow` walks past a body lying across its path (it steps over it on the way to the stuck end).
