# H3 death kinds — how the dead die (owner 2026-12-10)

The owner's list (2026-12-10) plus suggestions, as one map from **cause** to **what the body does** and **what it leaves**.
The rule for every kind: cartoon, never gory — no blood, no organs, no wounds; loose parts come off like a doll's
(`sever.js`), dust instead of splatter. A zombie dies only when its **head** is destroyed; losing an arm or a leg alone
does not kill it (it crawls / keeps biting).

Two axes, so a new cause reuses what exists:
- **cause** → the way down (fall clip, direction, throw) — `motion-track.js` contacts / fx.
- **what is left** → one of a few corpse states that stay for the rest of the scene (corpses are ground: piles, tread-on,
  `docs/h3-fx-roadmap.md`, memory "H3 bodies 10 % / 40 %").

## The kinds

| Kind | Cause | What is left | Status |
|---|---|---|---|
| Shot | pistol / long gun / heavy gun × head, body, leg | whole body; heavy gun: parts off | **built** — `ballistics.js` (owner table 2026-12-09) |
| Dismembered | heavy round, blast, blade | parts off (`sever.js`); without a head blow it lives on (crawls) | **built** for rounds + blasts |
| **Crushed** | vehicle runs over · a structure comes down · a heavy thing | **pressed flat**, head always squashed, random arms / legs / head loose | **built 2026-12-10** (below) |
| Blown apart | explosion, core / near | core: head + arms + legs all off, the trunk thrown hardest, burnt · near: 1–2 limbs off | **built** (near F3; core 2026-12-10, below) |
| Torn by a heavy gun | heavy gun | parts off, down for good | **built** (`ballistics.js`) |
| Smashed by a fall | fall from height onto hard ground | 3.5 m+: killed, half squashed · 7 m+: pressed nearly flat, parts loose · dust ring | **built 2026-12-10** (below) |
| Burned | molotov, fuel, fire | staggers, drops, charred + smoulder | **built** (F1 / F4 `burns`) |
| **Electrocuted** | live wire, rail, substation, fence, taser | locks stiff + jerks, arcs over the body, sparks; high: drops dead, sooty, smoking · low: thrown off, gets up | **built 2026-12-10** (below) |
| **Pinned / run through** | arrow, bolt, spear, javelin, stake, rebar, pitchfork | the shaft stays in; pinned to a wall (head: hangs dead · body: struggles alive) or to the ground | **built 2026-12-10** (below) |
| Drowned / sunk | deep water (off a quay, a bridge, out of a boat; a swimmer spent) | the living fight at the surface, go under, float face down (or stay under); the dead go under and hang in the murk | built 2026-12-10 (below) |
| Head smashed | sledgehammer, stomp, bat, a brick from above | whole body, a small dent + cracks where it hit | built 2026-12-10 (below) |
| Caught in a machine | the rollers of a press line (`sceneSpec.machines`) | the dead: through, out on the belt flat as paper · the living: pulled in and gone, the machine jams · `free`: torn loose (the dead leave the arm) | built 2026-12-10 (below) |
| Cut in half | machete / sword / chainsaw, a wire, a blast door | the top half crawls on (the dead), the living die | built 2026-12-10 (below) |
| Frozen | cold store, freezing night, liquid nitrogen | frost creeps up, it slows and locks, topples stiff · the dead shatter into ice, the living lie frozen | built 2026-12-10 (below) |

**Never: Rotting** (owner 2026-12-11: "hệ thống không bao giờ có chuyện Rotting"). The dead never rot, weaken or drop on
their own with the story clock (day 50–60 or any day) and never get a rotting look — never build, plan or list it.

## Crushed — pressed flat (built 2026-12-10)

Owner: "Bẹp kiểu ép dẹt lại và rụng rời tay hoặc chân, đầu ngẫu nhiên, đầu tất nhiên là phải bị bẹp."

- **Collapse** (`roof_fold`, `beam_fall`, `facade_fold`, `stack_fall`, `collapse`): every zombie `crushList` kills is
  pressed flat 0.05 s after the piece reaches it (`z_dead_crumple` as before, flattened over 0.22 s). The ones beside it
  (`near`) are untouched.
- **Vehicle**: a fall contact from a vehicle with `crush: true` —
  `{ kind: "fall", actor: "z1", zone: "torso", from: { vehicle: "car" }, crush: true }` — the bumper takes it under:
  a kill, knocked down fast (no throw), pressed flat at once (0.16 s) so the car's front never passes through a standing
  body; it lies flat behind the car. Without `crush` a vehicle hit throws the body as before.
- **The body**: `squash.js` scales the figure's root along the world up axis to 14 % of its height and 22 % wider
  (`track.flats: [{ t, dur, k, spread }]`), a pure function of t.
- **Loose parts** (random per body, seeded): each arm 45 %, each leg 35 %, the head 30 %, at least one, at most three;
  arms at the elbow or shoulder, legs at the knee or hip. They are squeezed out along the ground (a low skid, not a
  flight) away from what crushed them (a vehicle: sideways from its centre line), pressed flat too, with grey-brown dust
  on the ground.
- **Off switches**: `scene.flatten: false` (the old crumple only), `scene.dismember: false` or cast `sever: false` (flat but
  whole), cast `crush: false` (never crushed). The living are never flattened (zombies only).
- **Not yet**: crowd LOD1 bodies (instanced) under a collapse do not flatten; a heavy object dropped on its own (piano,
  container) needs an fx kind that feeds `crushList`.

## Smashed by a fall (built 2026-12-10)

A zombie that falls from a height (`{ kind: "fall", cause: "height", … }`, the drop = its `y` − `to`) onto hard ground:
(the 3.5 m / 7 m lines: owner-approved 2026-12-10, "Giữ nguyên")

| Drop | What happens |
|---|---|
| < 3.5 m | as before: lands, gets up (unless the contact says `kill`) |
| 3.5 – 7 m | killed: lands, squashed to 55 % of its height, at most one part loose (half the crush odds), a dust ring |
| ≥ 7 m | smashed: pressed to 30 %, 1–3 parts loose (the crush odds), a bigger dust ring |

The squash comes 0.02 s after the landing, over 0.08 s. The dust ring is fx-scene.js `dust_wave` (soft particles, not
spheres) of radius 1.5 m × 1 / 1.4. Switches: `soft: true` on the contact (water, a mattress, a pile of bodies) or
`smash: false` = none; `scene.smashFrom` / `scene.smashHard` move the 3.5 / 7 m lines; `scene.flatten: false` turns all
flattening off. The living are never smashed (zombies only).

## Blown apart (built 2026-12-10)

Owner: "Nổ tung hẳn". An explosion's zones (`motion-track.js`, F3) get a **core** inside the near zone: one of the dead
closer than `zones.core` (default 1.1 m × `size`; `core: 0` = none) to the blast is blown apart — head, both arms and both
legs come off at once (arms / legs mostly at the shoulder / hip), the trunk is thrown hardest (`throwK` 1.9 × size^¼) and
burns like every near body. The pieces (`sever.js` `burst`) fly harder and higher than a near-zone limb (head highest),
spread wide round the blast instead of in one line, tumble fast, and burn / char with the body (fx-scene.js). The near
zone (core … 2.6 m) still takes 1–2 limbs, mid knocks down, far flinches. `scene.dismember: false` / `zones.sever: false`
= no pieces (the core is then just near). The living are never blown apart.

## Blast kinds (built 2026-12-10)

Owner: "Nên được thay đổi tùy theo tính chất vụ nổ". An explosion's `type` (`channel/h3/engine/blast-types.js`) sets its
zones — radii in metres × `size` — what a near body loses, how far it is thrown and whether it burns. `zones` on one blast
still overrides any field (`core`, `r`, `r2`, `r3`, `limbs`, `pool`, `throw`, `burn`, `burnDur`, `sever`).

| type | core (blown apart) | near | mid | far | limbs near (far half / close half) | throw | bodies burn |
|---|---|---|---|---|---|---|---|
| generic (no type) | 1.1 | 2.6 | 5.5 | 9 | 1 / 2 | ×1 | yes |
| grenade (frag) | 0.9 | 3.0 | 6.0 | 10 | 1 / 3 (shrapnel) | ×0.85 | no |
| gas (cylinder, propane tank) | 1.6 | 3.4 | 6.5 | 11 | 0 / 1 (it burns more than it cuts) | ×1.15 | yes, 18 s |
| fuel (car, fuel drum) | 1.3 | 3.2 | 6.0 | 10 | 1 / 1 | ×1.05 | yes, 18 s |
| charge (dynamite, C4, demolition) | 2.0 | 3.6 | 7.0 | 12 | 2 / 2 | ×1.3 | no |
| mine (land mine) | 1.0 | 2.2 | 4.5 | 8 | 1 / 2, legs first | ×1 | no |
| rocket (RPG, shell) | 1.5 | 3.2 | 6.5 | 11 | 2 / 2 | ×1.2 | yes |

Set automatically: a `grenade` → "grenade", a `car_blast` → "fuel" (`blastType` to change it), a collapse `charge` →
"charge". A plain scene explosion with no `type` behaves exactly as before. The crowd engine (crowd-sim.js) scales its
own zones by the same kind. The look of the blast itself (fireball, dust, sparks) is still the same for every kind — only
`size` changes it.

Fixed on the way: fx-scene.js `addDustWave` drew every particle at z ≈ 1 (the particle size shadowed the source's `sz`):
every dust wave not near z = 1 was in the wrong place (collapse dust, explosion `wave`).

Demo: `node pipeline/h3/motion-crush.mjs [--probe]` → `episodes/_h3_crush_test/` (a sedan through two of the dead with
`crush`, one without, a beam onto one, three walking off 2.6 / 5 / 11 m ledges, an explosion with two in its core, four kinds of blast side by side). Seek gate clean (`fx-seek-check.mjs`), motion-check clean.

## Pinned / run through (built 2026-12-10, owner approved as built 2026-12-10: "Ổn, giữ nguyên")

A shaft that goes in and STAYS: it flies from the shooter (or a point), goes through, and rides on that bone from then on
(a body thrown onto a wall hangs on it, one on the ground keeps it standing out of it). Cartoon: no blood, no wound — the
shaft is the story. Shafts are drawn bigger than life (the heads are big): arrow ≈ 1.1 m, bolt ≈ 1 m, both 2.2–2.4× thick.

```
contacts: [{ kind: "impale", t, actor, by: "<shooter>" | from: [x, y, z], item, zone, side, pin, wall, back, flight }]
```

| zone × pin | the dead | the living |
|---|---|---|
| head · `wall` | thrown back onto the wall, hangs there by the head, dead (`z_pin_wall_head` → `z_pinned_head`) | — (falls as from a round) |
| body · `wall` | thrown back onto the wall, pinned ALIVE, struggling and snapping at the shooter (`z_pin_wall_body` → `z_pinned`) | falls as from a round |
| head · `ground` (it lies) | dead where it lies, the shaft standing up out of the head | — |
| body · `ground` (it lies) | stuck there: face down it claws at the ground, else it goes on in place | — |
| head · none | the fall of a head shot (a kill), the shaft stays in | the same |
| body · none | a jolt, it walks on with the shaft in it (only the head kills the dead) | falls as from a round |
| leg · none | down, never up again (owner leg rule), the shaft in the thigh | the same |

- `item`: `arrow` (48 m/s) · `bolt` (60) · `spear` (17, a low arc) · `javelin` (20, arc) · `stake` (30) · `rebar` (40) · `pitchfork`
  (15, arc). Arrow, bolt, pitchfork = the kit models (`bow` arrow, `pole_tool` pitchfork); spear, javelin, stake, rebar = code
  shafts. `flight` overrides the time in the air (a stake / rebar driven down by hand: ≈ 0.2 s).
- `pin` default: `ground` for one that lies, else none. A wall pin needs `wall: [x, z]` (a point of the wall's face; the body is
  stood 0.3 figure-m in front of it) or `back` metres (default 0.7) behind it. A leg is never pinned to a wall.
- A pinned zombie lets go of what it held / bit. The shooter's hands are not driven by the contact (plan his aim / throw).
- Files: `engine/impale.js` (the shafts: flying + stuck on the bone, pure in t), `engine/clips/impale.js` (the three clips),
  `motion-track.js` (the `impale` contacts), `director.js` (mount + apply).

Demo: `node pipeline/h3/motion-impale.mjs [--probe]` → `episodes/_h3_impale_test/` (16 s: a crossbowman, a bolt through a head
onto the wall, a thrown spear pinning one alive, a bolt in a body that walks on, an arrow in a thigh, a rebar and a stake
driven down into two that lie). Seek gate clean at 1.45 / 3.4 / 10.1 / 12.3 s, motion-check clean (pops 0).

## Electrocuted (built 2026-12-10, owner approved as built 2026-12-10: "Ổn, giữ nguyên")

```
contacts: [{ kind: "shock", t, actor, volt: "high" | "low", dur, at: [x, y, z], kill }]
```

- The body LOCKS the instant it touches (mid-stride: a walk that was slowing there is cut at full pace): up on its toes, back
  arched, head thrown back, arms flung out, fingers spread — and jerks in small fast twitches while the current runs
  (`z_shock` / `shock`, a 0.2 s loop). Jagged blue-white arcs (a bright core + a soft wide glow, redrawn 20× a second, each
  flickering) jump from `at` to the nearest hand / foot and crawl over the body. Sparks fly off `at` (a burst at the first
  touch); a blue flash light at `at` and one at the chest flicker with the current.
- **high** (default; power line, third rail, substation, a live cable in water): `dur` 1.4 s, then a dead crumple where it
  stands (`z_dead_crumple` / `fall_crumple`) — the dead die of it too (the current cooks the head). Sooty scorch (not a burn:
  half dark, hardly any glowing rims), thin smoke off the chest and head for ~5 s.
- **low** (taser, electric fence, car battery): `dur` 0.7 s, then thrown back off the source; the dead get up again, nobody
  dies, no scorch. `kill` overrides the volt's default.
- `at` = where the current goes in (the wire, the fence, the rail at the feet); default the right hand at t.
- A shocked zombie lets go of what it held / bit.
- Files: `engine/clips/shock.js` (the two clips), `engine/shock.js` (the arcs, pure in t), `fx-scene.js` (sparks, flash,
  scorch, smoke: `tracks[id].shocks`), `motion-track.js` (the `shock` contacts), `director.js` (mount + apply).

Demo: `node pipeline/h3/motion-shock.mjs [--probe]` → `episodes/_h3_shock_test/` (15 s, night: a zombie walks into a cable off a
pole, one grabs an electric fence, a man leans on it, one steps onto a live rail). Seek gate clean at 2.5 / 2.7 / 5.5 / 8.3 /
12 s; motion-check: the lock and jerks count as hits, the few pops left are in the walk starts and the stock knockdown.

## Head smashed (built 2026-12-10, reworked the same day after the owner's look; owner approved the rework 2026-12-10: "Ổn, giữ nguyên")

Owner 2026-12-10 on the first version (the whole head pressed flat along the blow): "bị đập dẹt quá hơi vô lý, chỉ nên lõm 1
chút và có vết nứt ở chỗ bị đập". Now: a SMALL DENT where the blow lands + dark CRACKS running out of it; the rest of the head
keeps its shape, the body stays whole. Cartoon, never gory: no blood, no pieces — a dent, cracks, a puff of grey dust. Always a
kill (a head blow).
- **Dent:** a smooth dimple, angular radius 0.5 rad round the hit point, depth `dent` × head radius (a little uneven), in 0.06 s.
  Everything fixed on the skull dents with it (head, outline, cap, beard, the face patch — the face is re-laid every frame because
  it turns to the camera); hair / veils that hang are left alone.
- **Cracks:** 5–7 jagged radial cracks (0.4–0.72 rad long, most with a side branch) + two broken ring pieces at the dent's edge,
  dark ribbons 11 mm above the dented skin, running out from the centre over 0.15 s. Under a cap they are hidden.
- **Hit point** = the side the blow comes from: a stomp / floor blow → the top (world up); an overhead blow (`blow: "down"`) →
  toward the striker, 37° up; a side swing → toward the striker, a little up; a `smash` contact with no `from` → straight up.
- **Automatic on weapon blows:** an `attack` contact that kills on the head of a zombie smashes it when the clip's blow is
  `stomp`, or the striker's cast `melee` is a sledge / maul / hammer / mallet. `smash: true` (or a number = dent depth) forces it
  for any weapon (a bat), `smash: false` turns it off. dent: sledge / maul 0.17, stomp 0.13, other 0.12, `smash` contact 0.14.
- **New clip `stomp_head`** (unarmed, right foot, floor level, 0.95 s): knee high, arms out, the heel drives down on a lying
  head, steps back.
- **`smash` contact** (no striker, e.g. something falls on it): `{ kind: "smash", t, actor, from?, down?, dent?, kill?, fall?,
  drop?: "brick" | "rock", dropH? }` → a head kill + the dent; `drop` draws the brick / rock falling from `dropH` m (default 3)
  straight onto the head at t, bouncing off to the side and lying on the ground (closed form, pure in t).
- Melee kind `sledge` / `maul` is drawn (wooden handle + iron head) in `motion-props.js`.
- Files: `engine/clips/smash.js`, `engine/headsmash.js` (dent, cracks, the dropped thing), `motion-track.js` (`smashHead`, the
  attack hook, the `smash` contact, `tracks[id].heads`), `fx-scene.js` (the dust puff), `director.js`.

Demo: `node pipeline/h3/motion-smash.mjs [--probe]` → `episodes/_h3_smash_test/` (13 s: a sledge, a stomp on a crawling one, a
bat swing, a brick off a wall). Seek gate clean at 2.7 / 5.1 / 7.9 / 10.75 s; motion-check pops 0 (one 126 mm/frame foot set-down
at the end of the stomp, 5.27 s).

## Cut in half (built 2026-12-10, owner approved as built 2026-12-10: "Ổn, giữ nguyên")

A body cut through at the waist (the hip line: between the pelvis and the spine). Cartoon, never gory: no blood, no insides —
it parts like a doll's, each half closed by a flat cap in the trunk's outermost layer (a coat over a tee: the coat), a small
grey puff.
- **Lower half** (hips + both legs + what hangs there: the coat's skirt, a holster): copied out of the figure as it stands at
  the cut into a rigid piece (`sever.js` `copyLimb` with a `skip` bone). It carries on with 55 % of the body's speed for
  0.45 s, stands a beat (0.1–0.18 s) and topples over stiffly about its feet (~u² over 0.5–0.6 s, a small bounce) — on the
  move to one side of the way it ran (never onto the upper half), standing still away from the blow.
- **Upper half** = the figure: from the cut its pelvis bone is scaled to nothing (hips' skin and legs collapse into the
  waist) and the spine scaled back up. It DROPS the height of its legs onto its hands (`z_cut_drop` / `cut_drop`, 0.85 s;
  thrown on by its own speed when it was running). The dead are not killed by it (owner rule: only a head blow kills
  them): they crawl on by the arms at what cut them / what they were after (`z_crawl`, 40 % pace), or lie reaching at it
  when it is already near (never a crawl backwards); a head blow finishes them. The living die of it (lies still, eyes
  closed).
- **How:** an `attack` with `cut: true` (aims at the pelvis by itself; new clip `blade_cut_waist` — a machete swung flat at
  the belt), or a `{ kind: "cut", t, actor, from?, kill?, then? }` contact with no striker (a wire across the road, a steel
  door, a sheet of glass, a rotor). `kill` / `then` override the defaults.
- Only the waist, only flat across: no diagonal or top-to-bottom cut (the figure is skinned: a cut through the mesh would
  need a mesh slicer).
- Files: `engine/cut.js` (the piece, the bone scales, caps, puff — pure in t), `engine/clips/cut.js` (`z_cut_drop`,
  `cut_drop`, `blade_cut_waist`), `motion-track.js` (`cutBody`, the attack hook, the `cut` contact, `tracks[id].cuts`),
  `sever.js` (`copyLimb` exported with `skip`), `director.js`.

Demo: `node pipeline/h3/motion-cut.mjs [--probe]` → `episodes/_h3_cut_test/` (13 s: a machete at the waist, then the head; a
zombie chasing into a wire across a street; one cut from the side standing). Seek gate clean at 2.75 / 6.1 / 6.6 / 10.7 s;
motion-check pops 1 (a hip of the hidden legs at 6.07 s).

## Drowned (built 2026-12-10, owner approved as built 2026-12-10: "Ổn, giữ nguyên")

In water over the head (the scene's `water` prefab gives the line). Cartoon, never grim: no faces under water up close, no
bodies on the bottom — splashes, rings and bubbles.
- **The living**: they fight at the surface (`drown_struggle`, upright, the face turned up out of the water, the arms slapping
  the water by turns — a splash and a ring at each slap — the legs kicking, the head bobbing under and up; 3.6 s), then go
  under (`drown_under`: both arms reach up, the head goes down past them and the whole body sinks ~1.15 m, going slack, eyes
  closed; bubbles from the head for ~3 s, thinning out). Then `end: "float"` (default): `under` s later (2 s) it comes up
  slowly and floats face down at the surface, the arms hanging (`drown_float`, a slow ring); or `end: "sink"`: it stays under.
- **The dead** do not breathe, and only a head blow kills them: they thrash and claw at the air (`z_drown_struggle`, 1.6 s),
  go under, and hang in the murk ~0.5 m under the surface, swaying, the arms drifting up (`z_drown_hang`) — seen dimly
  through the water, out of the fight, not dead (`kill: true`: it hangs still, eyes closed).
- **How**: `{ kind: "drown", t, actor, water?, dur?, under?, end?, kill? }`. From t the actor is in the water: walked / ran /
  fell off an edge before it (its root drops in with a big splash: a crown of droplets + two rings), or it was swimming (a
  `swim` segment with `water`: it gives out where it is). `water` = the water line's y (default: that of its swim).
- The body sinking is the root (`rootY` curve to the segment's `toY`); a pelvis lowered in the pose is held up by the feet.
- Files: `engine/clips/drown.js` (the six clips, `DROWN_FLOAT`), `engine/drown.js` (droplets, rings, bubbles — pure in t),
  `motion-track.js` (`drown` contacts → `tracks[id].drowns`), `director.js`.
- Fixed on the way (any figure below y 0, swimmers too): the blob shadow was lifted to y 0 and scaled up — a big disc over the
  water; it now stays at the feet (`motion-track.js`, the shadow in the pose apply).

Demo: `node pipeline/h3/motion-drown.mjs [--probe]` → `episodes/_h3_drown_test/` (19 s: a man walks off a quay → floats; a
zombie chases off it → hangs under; a swimmer gives out → sinks). Seek gate clean at 3.1 / 7.5 / 13.2 / 17.5 s; motion-check
pops 0 (its "ground slide" up to 109 mm/frame is the bodies in the water, which it takes for standing on the ground).

## Caught in a machine (built 2026-12-10, owner approved as built 2026-12-10: "Ổn, giữ nguyên")

A press line (`engine/machine.js`): a steel housing with two big rollers at its mouth and a belt out of its far end. A hand
is caught between the rollers; cartoon, never gory — no wounds, the body is never seen crushed in the rollers.
- **Dragged in** (all): the hand held at the nip (IK), it is pulled to the mouth in jerks over `drag` s (1.3), leaning back,
  the feet skidding, the free arm flailing (`caught_drag` / `z_caught_drag`); then bent down over the rollers, the head
  brought to the nip, and pulled in head first, lifted level with it, the legs last (`caught_in`, 0.95 s).
- **The dead**: through the rollers (hidden in the housing, pressed flat there — `squash.js`, 10 % thick, no loose parts)
  and out of the far end on the belt at the belt's speed, flat as paper (`caught_flat`); it slides off the belt's end onto
  the floor and lies there (`caught_drop`, `caught_lie`). The head went through: dead.
- **The living**: pulled in and gone — nothing comes out (death by absence). The machine jams: the rollers and the belt
  stop, the housing shudders, grey smoke from its top, the red lamp on top flashes.
- **`free: true`**: torn loose at the last moment and thrown back two steps (`caught_free` / `z_caught_free`); the dead
  leave the caught arm in the rollers (`sever.js` `swallow`: the piece is gone, a stump at the shoulder) and come on
  (`then`, default a stand) — only a head blow kills them; the living are let go.
- **How**: the machine in the scene — `machines: [{ id, type: "rollers", pos: [x, z], yaw, h?, len?, out?, speed?, color? }]`
  (pos = the middle of the mouth; things travel along `yaw`; nip / belt height 0.8, housing 2.2, belt 1.8, 0.9 m/s) — and
  `{ kind: "caught", t, actor, machine?, drag?, free?, then? }` (default machine: the nearest). The actor should be about
  an arm's length in front of the mouth at t (it is pulled there either way, from within ~1.5 m).
- Files: `engine/machine.js` (the machine, `machineFrame`, the jam — pure in t), `engine/clips/machine.js` (9 clips),
  `motion-track.js` (`caught` contacts → `tracks[id].caught`), `sever.js` (`swallow`), `director.js`.
- Not yet: other machines (an auger, a wood chipper, a combine's reel, a roller door / lift — those stay crushed); the
  machine is no collider (others walk through it); no machine sounds (hum, clank, jam) in the foley yet.

Demo: `node pipeline/h3/motion-machine.mjs [--probe]` → `episodes/_h3_machine_test/` (16 s: a zombie through machine A; a
worker caught at machine B — it jams; a zombie torn loose at machine C, the arm left behind). Seek gate clean at 3.6 / 5.2 /
10.4 / 13.4 s. motion-check pops 8: the pull into the nip (pelvis 5–8 cm/frame at 3.47–3.6 s and 9.67–9.8 s — the yank is
fast on purpose), the root back onto the belt top inside the housing (4.3 s, unseen), and gait starts.

## Frozen (built 2026-12-10, weak spots fixed 2026-12-10, waiting for the owner's look)

Cartoon, never gory: ice blue and frost, and when it breaks only clear ice shards — nothing of a body inside.
- **Frost**: from t it creeps up the body from the feet to over the head over `dur` s (2.2) — every material of the figure
  (skin, clothes, hair, the face) turns ice blue below a rising, slightly ragged line, with white frost specks
  (`engine/freeze.js`, a shader hook on cloned materials: other figures keep theirs). Sound: a frost crackle.
- **Slows and locks**: its own clock slows to a stop over the same time (half its motion again, easing to nothing) and
  holds — a statue mid-step, face and hands as they were, no blink. The clock lives in `motion-track.js` (`freezeFwd` /
  `freezeInv`): `evalTrack`, `rootAt` and `trackEvents` read a frozen track on it, so the director, motion-check, the
  gates and the foley all see the statue (no footsteps while frozen); what was planned after the lock is dropped.
- **Topples**: it stands `stand` s (0.8) and tips over stiff about its feet (~0.6 s, faster and faster) — away from `from`
  [x, z] if given, else the way it was going. **Knocked over**: `by: <actor>` = at that actor's first blow after the lock
  (a kick, a shove — plan the striker's clip as usual; the statue falls away from the striker and starts tipping at once);
  `fall: <t>` = at that moment; `fall: false` = it stays a statue.
- **Shatters** (the dead, `shatter` default true): where it lands, into ~43 thin clear ice shards along the body (head,
  trunk, arms, legs) thrown low along the ground — tumbling, one bounce, a short slide, settling flat — soft frost powder,
  and a soft frost patch on the ground (12 mm up). The head too: dead. Sound: glass break + the crunch of the shards.
  The living (`shatter` default false) lie there frozen stiff, a small rock as they land (thud + ice crack).
- **Thaws** (`thaw: <t>`, after the lock): the frost melts off from the head down over 1.3 s, a dark puddle spreads at its
  feet, and its clock starts again — up to full speed over 0.8 s — going on with what it was doing; what is planned from
  the thaw on (segments with `t0` ≥ thaw, in scene time) is moved onto its clock. No fall, no shatter. Sound: ice crackle.
- **How**: `{ kind: "freeze", t, actor, dur?, stand?, fall?, by?, shatter?, from?, thaw? }`.
- Files: `engine/freeze.js` (frost, topple, shatter, thaw — pure in t), `motion-track.js` (the clock, `freeze` contacts →
  `tracks[id].freeze`), `director.js` (mount, no blink), `pipeline/h3/fx-foley.mjs` (the sounds).
- Not yet: a frozen body is no collider for others; a thawed zombie does not drip.

Demo: `node pipeline/h3/motion-freeze.mjs [--probe]` → `episodes/_h3_freeze_test/` (22 s: a zombie frozen mid-step topples
and shatters; a frozen statue kicked over by a man shatters — the probe prints the foot's distance to the body at the
kick, 6 cm; a man freezes and lies there; a frozen zombie thaws and shambles on). Seek gate clean at 2.4 / 4.8 / 10.4 /
15.6 / 18.8 s; motion-check pops 0; foley: frost ×3, shatter ×2 (break + crunch), frozen body lands, thaw.
