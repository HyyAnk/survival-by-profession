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
| Drowned / sunk | water | sinks, or floats face down | open (F8 water exists) |
| Head smashed | sledgehammer, stomp | whole body, head gone flat | open (re-use the crush head) |
| Caught in a machine | roller door, lift, press, conveyor | crushed (re-use crush) | open (as crush with a machine fx) |
| Cut in half | chainsaw, cable, blast door | the top half crawls on | open (needs a waist cut in `sever.js`) |
| Frozen | cold store, winter | stiff, falls and shatters | open |
| Rotting | the last days of 60 | weak, drops on its own | open (story clock) |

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
