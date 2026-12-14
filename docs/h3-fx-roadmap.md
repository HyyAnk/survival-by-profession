# H3 FX roadmap — fire, explosions, smoke, destruction

Status 2026-12-09: **owner approved the plan; first pass BUILT (F0 core + a first cut of F1 fire, F2 smoke, F3 explosion,
F4 burning bodies).** Owner decisions 2026-12-09: (1) fire / smoke style = **soft and glowing** ("mềm và rực hơn"), not toon
bands + ink rim; (2) the dead near a blast **lose limbs AND burn**; (3) burnt bodies **change colour (char) and carry scorched
marks**; (4) prove it with demo stages.

**Built (first pass):** `channel/h3/engine/fx-core.js` (GPU particle pools: flame / smoke / dust / spark / ember, closed-form
in the shader, anchors that follow bones, blotch texture), `channel/h3/engine/fx-scene.js` (`scene.fx` kinds `fire`, `smoke`,
`explosion`, `burn`; light pool; screen flash; camera shake; debris rubble; scorch + hot glow decals; charring of burning bodies
with scorched patches + glowing rims; burning severed limbs), `motion-track.js` (explosion → near / mid / far reactions,
`throwK`, blast severs, `burns` on tracks), `sever.js` (exposes `pieces`), `director.js` (3 hook lines). Demo stage:
`node pipeline/h3/motion-fx.mjs` → `episodes/_h3_fx_test/`. Format of each kind: the header comment of `fx-scene.js`.
Lesson: GLSL lives in JS template strings — a backtick in a shader comment ends the string and breaks EVERY H3 stage.
Lesson: the cine look's normal / AO pass swaps materials — instanced billboards keep their corners in `aCorner` and an all-zero
`position`, else each pool draws a black 1 m square at the origin. Lesson: never put an FX point light inside a body.

**Weak spots of the first pass — fixed 2026-12-09:** the flash no longer washes the picture (≈ 0.045 · power, additive);
smoke / dust / flames fade into the ground (`aGround` + `vWorldY` soft floor) and near the lens (view-depth fade); fire
tongues are teardrops that stay upright (`uRot` 0.12) plus a slow base glow, so a fire close to the lens reads as one mass.

**F0 completed 2026-12-09:** `at: { actor, dx, dy, dz }` (where that actor stands at the event's t — `fxPoint` in
motion-track.js, used by the blast reactions and fx-scene.js alike); `fxScene.timeline()` (t, kind, at, power, until — for
foley F9 and the gates); gates `pipeline/h3/fx-check.mjs` (FX_SCHEMA, FX_POOL_OVERFLOW with caps flame 24k · smoke 8k · dust 3k
· spark 3k · ember 4k · debris 600, FX_ANCHORS_FULL; runs the real fx-scene.js in node on the compiled tracks with stand-in
bones / walls / doors; validate.mjs runs it when scene.fx or a burn exists) and `pipeline/h3/fx-seek-check.mjs` (A, B, C, A
snapshots, the two A frames must match: both demos 0.000 / 255). `burn` events may sit in scene.fx too. The blotch texture is
a DataTexture (the modules run in node). Explosion `light: false | [x, y, z]`: a blast behind a wall puts its light where the
flash comes out — the toon look lights a wall from behind (half-Lambert), a light inside a room glows through its wall as a ring. `lightPower` scales it (a small charge near a wall: ~0.35); the flash light grows with size^1.5. **Soft particles** (2026-12-09,
after the review of the first F5 sheets): `fxScene.prepass(renderer, camera)` (director, right before `composer.render()`) draws
the scene's opaque depth at half size (particles, flash and everything see-through hidden, shadows not redrawn); flame / smoke
/ dust fade where they meet a wall, the ground or a body (`softZ` 0.35 / 0.8 / 0.6 m) — no straight cut edge anywhere; the
flame mask is also zero at its quad's border (no flat-bottomed tongues).

**F5 first pass BUILT 2026-12-09:** `channel/h3/engine/fx-debris.js` (shared instanced debris: rubble, brick, wood, glass —
closed-form arc → bounce → slide → rest, flat pieces turn to lie flat; on the scene root, never in a prefab; the explosion
rubble moved into it) and `fx-break.js` (scene.fx kinds `glass` — a free pane or every glass pane of a prefab, crack lines
from `crackAt`, shards away from `from`, glints where they lie —, `door_blast` on a `hinged_door` — the leaf is hidden
and a copy tips away, slaps flat, slides; its glass breaks; splinters, hinge sparks, dust —, `wall_break` on a `wall_box` —
the wall's geometry is swapped for one with a jagged hole, or an arch from the floor with `floor: true`; bricks / chunks
and dust out of the side away from `from`). New particle kind `glint`. Format: the header of fx-break.js. Demo:
`node pipeline/h3/motion-break.mjs` → `episodes/_h3_break_test/` (window ~1.6 s, door 4.5 s, wall 7.5 s, the dead walk
through the empty door frame and the breach). **F5 second pass 2026-12-10 (owner: "khắc phục các điểm yếu còn lại"):** Voronoi pre-fractured glass (cells packed round
the hit, jagged edge pieces stay in the frame, fine bits), `glass sheet: true` (tips over whole, shatters where it lands),
`glass by: "<actor>"` (breaks when that body passes through — a figure through a window), `wall_break hits: [...]` (battered:
the hole grows hit by hit), `boards` (boards over an opening snap one by one), the wall's world collider opens with the
hole, cam-gate sees through a breach from its time on, textured walls (`color` on the event for the pieces; shared texture
`channel/h3/textures/common/brick_wall.jpg` from `pipeline/h3/make-brick-texture.mjs`, tile 0.9 x 0.6 m). Fire: particle kind
`ball` (the fireball is round puffs, not tongues), a core layer of wide low tongues in every fire, one mass of fire over a
burning body (shoulder + hip), lighter rubble. Under the cine look the particles draw in their own pass after GTAO and
before bloom (`fxScene.overlayPass()` → `composer.addFxPass`, layer 30, depth from the soft-particle prepass), so AO / ink
lines never cut through smoke or fire. Glass panes and Voronoi cells are UNLIT (`MeshBasicMaterial`) with a sheen map +
alphaMap (`makeSheenTextures`: dark clear tint, a pale diagonal streak and rim, never white): lit or env-reflecting glass
went grey/milky or blew out white under bloom (2026-12-10 tests). Cells carry pane UVs (the streak runs on across the
pieces) and a pale broken-edge material (group 1); shards are dark translucent (opacity 0.38). Near-lens flames glow less
(`nearK`, < 4.5 m). Third round 2026-12-10: an explosion breaks every glass in its reach by itself (`glassRange` ??
7·size^0.7 m, front at ~300 m/s; glass `blast: false` opts out, explosion `glass: false` too; glass without `t`/`by` needs
one in reach — fx-check), `glass skylight: true` (a flat pane at `at[1]`; shards drop, or pop up first when a blast breaks
it), `glass lead` (by: break this long before the root crosses; 0.3 for a vault through a window — demo 21–25 s uses the
`vault` clip with `at`/`top` on the sill), burning bodies: cooler, bigger, denser mass flames (no white separate blobs),
zombie head texture keeps its blotches off the sphere poles and the head sphere squeezes its u to 0.5 at the poles
(`poleSafeSphere`: the mip-level star at the crown is gone), the explosion's hot ground glow fades in ~2 s (a long dark-red
glow read as blood), `wall_box openings` (one holed wall, no seams) for the window wall of the vault demo. **F5 skylight completion 2026-12-10:** `by` on a skylight (`glass { skylight: true, by }`) + `fall_through` motion segment / contact with downward Voronoi shard velocities and automatic root height drop (`fall_air` / `z_fall_air` → landing).

**Cluster 1 BUILT 2026-12-10 (owner: "Làm cụm 1"): grenade + molotov (F3), fuel sheet (F1), fire on contact + the dead
shying from fire (F4).** One pure expander `channel/h3/engine/fx-expand.js` (format in its header) turns `grenade` /
`molotov` into the explosion / `fuel_sheet` they make, with computed times; motion-track.js (bodies) and fx-scene.js
(pictures) both call it, so they agree. `grenade { by | from, t = release, to, fuse, size, roll, blast }`: the thrower gets
the new `throw_lob` clip (clips/combat.js, release at u 0.52) turned to `to`; arc → hop → roll → explosion where it lies.
`molotov { by | from, t, to, spread, dur, fleeR }`: rag lit in the hand ~0.9 s before (a flame on an anchor + a light),
spinning bottle, smash = green glass, a flame burst, sparks, then a fuel sheet lit from the centre. `fuel_sheet { at + r |
poly, t, spread, ignite: { t, from, speed } | false, dur, die, h, burnt, flee, fleeR }`: a dark wet sheen grows from its
centre, a fire front runs from `ignite.from` (grid of small fire units, each lit when the front reaches it, one light + one
smoke column for the sheet), then a burnt patch. Bodies (`fireAreas`): one of the dead whose root is inside a fire / sheet
after the front reached that spot, while it burns, catches fire and goes down 2–3 s later (`z_dead_crumple`); cast
`fireproof` never; the living only with `burnable`. When a sheet / pool / fire with `flee: true` lights, the dead 0.5 m–
`fleeR` (default 3 + 1.5 × size, ≤ 8.5 m) from its edge shy away: half a step back facing it (`z_stagger_back`), a shuffle
round on a curve, then the chase pace away (no run), then stand facing it; one already charging (`z_chase` toward prey)
keeps coming into the fire (cast `timid` turns anyway, `fearless` never). fx-check: schema for the three kinds. Demo:
`node pipeline/h3/motion-fire.mjs` → `episodes/_h3_fire_test/` (18 s: grenade 1.6 → blast 3.8, molotov 6.4 → pool 7.3,
fuel strip lit 11.0, charging dead burn in it 11.5–13.8). Look lessons (5 look rounds): the spill is UNLIT, dark
cool tint, its edge feathered 0.4 m in and its sides wobbled (`wobble`, default 0.22 m) — a glossy band mirrored the moon /
blasts as floating balls, a hard straight edge read as a plank or a mat; the burning sheet is a low carpet of round `ball`
puffs + a ground glow decal per unit, tongues only on ~45 % of the units (low licks, one in six a tall clump) — tall
tongues on every unit read as rows of campfires / candles; each unit leaves a burnt blotch. One of the dead set alight on
the move staggers on only 0.8–1.4 m before it crumples (it no longer runs its charge out on fire). Still open: the explosion's
own leftover fire (`burn`) keeps the older taller fire unit; a rag-lit bottle held at the hip lights the thrower's face hot.
Weak-spot round 2026-12-10 (owner: "khắc phục các điểm yếu"): one shared `carpetUnit` in fx-scene.js (carpet of `ball` puffs,
alpha 0.24 / heat ≤ 0.6, tall tongue clumps on ~1 unit in 12, ground glow, burnt mark, then an ember bed that glows ~3 s
after the unit dies + a matching weaker light) drives fuel sheets AND the explosion's leftover fire (scorch = its mark);
blast flash light peak 110 → 78 and fireball heat ≤ 0.76 (the core no longer blows out white); sheet light at 1.5 m and
7·√area (bodies standing in it were washed white); rag light 0.35 and cooler, smaller rag flame; grenade 18 cm, a wider
landing + hop puff. Auto-burn on fire contact lasts 8 s (12 before). The dead shying from fire: their walk now eases to a
stop short of where it was going (`to` = where it would be 0.18 s before the stop), a beat facing the fire, a quarter
turn shuffle, then the chase away (smooth 1.2): worst foot slide 120 → 38 mm/frame, no pops. Still open: the smoke shows a
faint green / magenta tint in places (5.2 s, 6.2 s of the demo), the `fire` kind keeps its older tall look (approved F1).

**Cluster 2 BUILT 2026-12-10 (owner: "làm tiếp cụm 2"): F2 smoke, gas, dust, air, steam + the living reacting to smoke.**
Formats in the header of `fx-expand.js` (shared by motion-track.js and fx-scene.js, like cluster 1):
`room_smoke { box, ceil, t, pre, from, speed, fill, low, dark, alpha, clear }` (rolls along under the ceiling from `from`,
then the layer comes down to `low`; `pre` = already coming in before t), `smoke_grenade` / `tear_gas { by | from, t, to,
fuse, dur, spread, h, color }` (thrown with `throw_lob` like a grenade: a canister that skids, pops — sparks, a burst, a jet
along the ground — and builds one billowing cloud; tear gas pale yellow and low), `dust_wave { at | line, dir, t, r, speed,
h, hang, color }` (a ring or a front of brown dust rolling out; `explosion { wave: true | {…} }` adds one), `motes { type:
ash | dust | embers, box, y, n, t, until }` (ash falls from t), `steam { at, t, until, w, rate }`. New clips (clips/acting2.js):
`cover_mouth` (right sleeve across the lower face, arm layer), `cough` (additive, two jerks every 1.6 s), `cough_bent` (bent
over, hand on the knee, fist at the mouth). **Auto reaction** (motion-track.js, `smokeAreas`): the living whose head is in
thick smoke / gas (head height by clip: crawl 0.55, crouch 1.0, stoop 1.3, else 1.5 × height) cough and cover the mouth
while their hands are free; one standing still in tear gas bends over coughing; crouch / crawl under a room's layer and the
head is clear (the cough stops 1.4 s later). Cast `smokeReact: false` = never; the dead never react. fx-check: schema for
the six kinds. Engine fixes on the way: smoke / dust colour variation is one factor for r, g, b (a factor per channel was the
green / magenta tint — same random stream, layouts unchanged); per-particle soft-depth scale for smoke / dust (colour `w`,
`heat` in the add call: 1 = as before; room smoke 0.3, gas 0.35) so a layer covers a body standing in it instead of fading
round it; the explosion's hot ground glow is amber and gone in ~1.5 s (it read as blood, all blasts). Demo:
`node pipeline/h3/motion-smoke.mjs` → `episodes/_h3_smoke_test/` (24 s: a room filling from the back door while `you` covers
up, stoops and crawls out under the layer; a street at dusk: a smoke grenade, tear gas on two people, steam off a vent, a
blast with a dust ring, ash). Look lessons (4 rounds): the rig's head is huge — a sleeve target from chest-space numbers
landed at the chin, then over the eyes; judge it front AND side (the forearm level, elbow raised, fist at the far cheek);
puffs under a layer must be small (a big puff hangs 0.4 × its size below its centre: the layer read as a fog wall to the
floor); vary puff size / height or a cloud reads as a row of balls; a pop needs a burst so the cloud starts as one mass.

**Cluster 3 BUILT 2026-12-10 (owner: "Sang cụm 3"): F7 vehicles — what happens TO a car.** Events in `scene.fx` naming a
`scene.vehicles` id (format in the header of the F7 block in `motion-vehicle.js`): `car_crash { vehicle, t, crumple: 0.34,
glass, smoke }` (turns `wrecked`, the front crumples — the geometry of every later state is pushed back from the nose —,
glass bursts forward, sparks off both front corners, a dust slap, radiator steam), `car_fire { vehicle, t, fire: 2.5, until,
size, soot }` (grey smoke, then flames on the bonnet under a black column; the paint goes to soot), `car_blast { vehicle, t,
size: 1.3, flip: { side, h, dist, crush }, parts: ["hood", "door_fl"], fire, zones, wave }` (an explosion the cast reacts to —
thrown, limbs off, burning —, the car turns `burnt` (char), lifts, rolls over toward `side` and lands on its roof with the
cabin crushed to the belt line; the bonnet / door fly off as copies of the kit's joint groups and lie flat; the wreck burns
on), `car_tip { vehicle, t, side, dur }` (falls onto its side about the wheels' edge and slides on with its path, sparks off
the panel), `scrape_sparks { vehicle, t, until, point }`. One source: `attachVehicleFx` reads the events onto the specs
(states, soot keys, flip, tip, parts); `vehicleFrame` applies the flip / tip (so riders and points follow); `fx-expand.js`
adds the smoke / fire / explosion (so motion-track's blast reactions and burns see them); `fx-scene.js` draws glass, sparks,
parts (it now gets the built vehicles). Kit: `item-three.js` / `items.js` expose `part(name)` (a joint's group). fx-check:
schema + one blast per car, no tip after a blast. Demo: `node pipeline/h3/motion-cars.mjs` → `episodes/_h3_car_test/` (26 s).
Lessons: `addSmoke`'s `dark` is how LIGHT the smoke is (0.05 = black); black smoke gets `heat: 0.98` (no warm glow — it read
brown); a fire right against a wall needs `lightPower` ~13 or the wall turns a flat salmon slab; a bare `wall_box` with no
`tex` draws pink-beige — give it one; sparks in daylight need ≥ 7 cm sprites; a burnt kit car has no roof panel — on its
roof it stood on its pillars (now crushed down, a low hop); the kit's rust rims read red-hot (burnt = char lerp 0.92,
wreck-fire `lightPower` 10). **Spark fix (2026-12-10, every demo):** the spark pool's view-space stretch drew NOTHING — every
spark since F0 was invisible; the streak is now built in the world (length on the velocity, width turned to the camera,
`stretch` 0.45). Car / blast sparks are orange (`[1, 0.62–0.68, 0.26–0.32]`), ricochets stay white. A blast's black column
kept the fire's warm under-glow 1.5 s on (orange-tan): `explosion { warm: false }` (car_blast sets it). The tan cloud of
`wave` is dust — opt-in only, off in the demo.

**Cluster 4 BUILT 2026-12-10 (owner: "Sang cụm 4"): F6 big structures.** New module `channel/h3/engine/fx-collapse.js`; each
event builds its own pieces (never a merged city tile): `roof_fold { at, w, d, h, mode: v | pancake | lean, side, sag, cols }`
(creak + grit, then the middle drops into a V / the slab pancakes / one side swings down; the middle columns buckle OUT from
the middle, the eave columns are pulled in), `beam_fall { at: [x, y, z], len, yaw, pivot: a | b | none }`, `facade_fold { at,
w, h, rows, cols, stagger, peel }` (panels tip about their foot, fly, break into four flat slabs where they land),
`stack_fall { at, n, gap, size }` (dominoes: each one's top edge rests on the next one's back face, the last lies flat),
`collapse { mode: pancake | lean | span, charge }` (a frame's floors drop onto each other with columns buckling out / it tips
over whole / a bridge span breaks in the middle and folds into the gap between its piers; approaches stand on abutments).
One pure plan (`planCollapse`) is read three times: fx-expand turns `charge` into small explosions (blast reactions) and
impacts into `dust_wave`s; motion-track's `crushList` kills a body a heavy piece comes down on (`z_dead_crumple` at ×2.4,
read at 1.9 m so it is down before the piece; a flinch at the first crack; cast `crush: false`); fx-scene draws it
(`createCollapses`). Demo `node pipeline/h3/motion-collapse.mjs` → `episodes/_h3_collapse_test/` (37 s, 5 set pieces).
Lessons: motion-track's `lite(id)` compiles a whole track — cache it per body (the first crush pass took 115 s); a V fold
needs a roof deeper than twice its height or it hangs straight down; columns get `slack` so a creak never bends them.
Weak-spot pass (same day): the dead under a falling piece — and those it comes down beside (`near`, they live) — put both
hands up at it from the first crack (reach adds, path untouched); facade slabs crack in place (no gaps for heads), demo
facade `thick: 0.44`; `stack_fall` items are shop gondolas (open ends, middle back panel, runs of cartons / tins / bottles,
yellow price strips); `collapse span { water: { y, w, d, color } }` = an opaque canal (`water.js`) between the banks, its
charge leaves no fire and burns no body (`zones.burn: false`, `linger: 0`). The crushed dead are pressed flat by the
separate squash pass (`squash.js`, another session, owner 2026-12-10).
**Pressed flat (owner 2026-12-10):** a zombie the crush list kills, or one run over by a vehicle contact with `crush: true`, is
pressed flat (`squash.js`, head always squashed) and random arms / legs / the head come loose (`sever.js` `squash`) — the
whole death-kind map (shot, crushed, blast, fall, burn …, built / open) is `docs/h3-death-kinds.md`.

Owner asked for a full system for fire / blasts / smoke / destruction in the three.js
H3 engine, ported from what H2 already does (H2 inventory: `pipeline/h2/guide/blasts-smoke.md`, `small-fires.md`,
`set-pieces.md`, `extinguisher.md`, `foley.md`; code `channel/h2/src/stage/99o_blast45.js`, `99t_smallfire.js`,
`90b_e019_collapse_kit.js`, `99zy_e045i_topfire.js`, `99zw_e044b_3fire.js`, `src/rig/99e_blast45.js`).

**H3 surface contacts (2026-12-13)** — Keep `target` (XYZ) on each scene shot. For a named performer, preserve
`on` (actor id), `zone` and optional `side`. The paired fall contact sets the reaction time. Legacy XYZ stages
can recover a unique match within 80 ms. Ambiguous events retain their authored endpoint. The sampled mesh triangle
drives the streak endpoint, flecks and persistent scuff as the rig moves. A mark only appears on resolved geometry.
Named figures and individual set meshes support marks. The camera-facing portrait is excluded from binding
so a change of view cannot drag a mark across the head. The reaction layer uses the incoming gait, contact
side and the next beat to blend gestures. Flecks detach after the first few frames.

For crowds, the fight compiler pairs `shots[].crowdId` with `crowdKills[]` using `actor`, `shotT` and
`crowdId`. Keep the zone and contact time when editing the scene. Recompile older crowd sequences to add
these links. Crowd marks follow an estimated point on a joint, keyed by simulation member through camera
cuts and pooled rig swaps. The renderer batches them and culls small distant figures. Nearby members
can stagger, sway or step around a fallen neighbour.

On a shot or set prefab, `impactMaterial` accepts `cloth`, `skin`, `concrete`, `wood`, `metal`, `glass` or `dirt`.
The engine otherwise uses rig materials, common prefab types and textures. Dirt leaves no mark. Glass gets a small
star crack. Full pane breakage remains a separate scene event. Run `node pipeline/h3/motion-shots.mjs` with
`H3_SHOT_TEST_DIR` set to a scratch folder for an isolated fixture, then build that folder with `pipeline/h3/build.mjs`.

The automatic foley mix uses material, location and scene time, including holds and speed ramps.
For visual review, run `python -B pipeline/h3/impact_check.py <stage>` on a freshly built, single-stage
composition. Headless Chromium samples up to nine poses per event and writes `impact-report.json` in
the stage directory. Use `--json <path>` to redirect it. Times and distances are in seconds and metres.

- Errors include a missing linked contact, a streak tip or fleck origin over 12 mm away at contact,
  a missing reaction cue at that time or a visible scuff more than 4 mm from its posed triangle.
- Review warnings cover framing, estimated fleck coverage above 22% of a reference head area, abrupt
  movement, sliding feet, wrist overlap and three identical reaction signatures in a row. Check the
  poses around each flagged time, especially for intentional skids or airborne falls. Framing tests
  the camera frustum only. Coverage is a geometric estimate. Crowd marks have no triangle drift test.
- Cropped events are counted as skipped. Exit codes are 0 for a clean run or warnings, 1 for errors
  and 2 for a failed run. Add `--strict` to fail on warnings as well.

The original H3 baseline included rain, shed drops, muzzle flash, tracer, casings, thin smoke and
dust puffs for impacts, booms and falls. `ballistics.js` / `sever.js`: gun × zone reactions, doll-like limb loss with a dust
puff. A fall `cause: "blast"` exists but only filters fall clips (`motion-track.js:2055`) — no radius, no fan-out, no FX.
Item states `wrecked` / `burnt` / `broken` / `scorched` exist in the catalog but are build-time only.

---

## 0. Rules every phase follows

**Owner rules carried over from H2 (with their dates):**
- Cartoon, never gory: a dry dust puff, the body drops and lies still. Severed parts come off like a doll's — no blood, no wound
  (`docs/fight-rules.md`, H3 shot reactions 2026-12-09).
- Camera shake and flash ONLY on real explosions and collapses — never on blows (2026-10-31, 2026-11-23). No handheld drift.
- Never fade, tint or blur figures by distance; smoke is a real layer drawn over them (2026-11-23).
- Fire reads as ONE mass with one outline — no stacked circles, no saw teeth, no big flat blobs near the lens (E038, 2026-11-19).
- Smoke never has hard rectangular sides and never repeats identical scallops (E045 D/E, 2026-12-06).
- A mass kill has build-up → contact → peak → aftermath, varied deaths, natural heaps (E038; H3 piles: 2026-12-09).
- A crowd seen from above burns in top-down fire; the dead never pop out of the picture (2026-12-07).
- The aftermath (scorch, debris, smoke column) stays for the rest of the scene on that set.
- H3 camera: accents in moderation — cinematic set-ups only on emphasis beats (≤ 15 %), calm coverage otherwise (2026-12-09).
- 3-D: no coplanar opaque faces (< 8 mm) — decals / scorch sit ≥ 10 mm off the surface or use polygonOffset (2026-12-08).

**Engine constraints (from `docs/h3-architecture.md` + the code):**
- Every frame is a pure function of `t`. Render workers seek out of order (`render.mjs`, 4 workers) → NO state carried between
  frames. Particles are closed-form: `p(t) = p0 + v·a + ½g·a²`, size / alpha / colour = curves of the age `a`.
- Randomness only from `hash01(seed, …)` (stateless) or `makeRng` at mount. `Math.random` is banned.
- All pools preallocated at mount (fixed sizes per scene from its events). Lights preallocated at intensity 0 so the shader
  light count never changes between frames.
- Opt-in: a scene without FX events builds nothing (zero cost, regress identical).
- Every FX object goes into `excludeFromOutline`; dense smoke sets `userData.inkMask = true` (hides ink lines behind it).
- Fire: `depthWrite:false`, additive or premultiplied blending. Default look has no bloom → glow = a halo sprite + emissive
  colours; in cine mode push the core above 1.0 so UnrealBloom catches it.
- Performance: every mesh is drawn twice (colour + normal/depth) at 1080p MSAA, 4 workers on one GPU → InstancedMesh + one
  ShaderMaterial per FX family (the `water.js` `uTime` pattern), never one Mesh per particle.
- Debris lives OUTSIDE wall prefabs (else a cutaway that hides the wall hides its debris too).

---

## 1. Phases at a glance

| Phase | What | Depends on | Owner check |
|---|---|---|---|
| **F0** | FX core: event schema, particle pools + shaders, lights, shake / flash, event bake, test stage, seek gate | — | look sample A/B (fire + smoke style) |
| **F1** | Fire: flame unit, `fire` + rows, fuel sheet, path fire, small fires, fire light, burnt ground | F0 | demo reel |
| **F2** | Smoke, dust, steam: columns, room smoke, grenades, dust billows, motes; smoke reactions | F0 | demo reel |
| **F3** | Explosion + blast reactions (zones, throw, kill), grenade / molotov / door blast / floor charge, aftermath | F1, F2 | demo reel |
| **F4** | Burning figures + fire vs crowds (mantle, burn run, char, smoulder, flee) | F1, F3 | demo reel |
| **F5** | Debris system + glass, doors, walls (pre-fractured, colliders updated) | F0 (F3 for blast-driven breaks) | demo reel |
| **F6** | Big structures: collapse, roof fold, beam fall, facade, dust wave | F2, F5 | demo reel |
| **F7** | Vehicles: state over time (clean → wrecked → burnt), engine fire, tank blast + flip, tip over, sparks | F1, F3, F5 | demo reel |
| **F8** | Water vs fire: extinguisher, hose, sprinkler, rain, douse → steam | F1, F2 | demo reel |
| **F9** | Auto-foley from FX events, gates, docs, guide, memory | all | built (`fx-foley.mjs` + `build.mjs` / `episode.mjs`) |

F1, F2 and F5 can run in parallel after F0 (different files). F3 joins them. One engine branch / worktree per phase; merge to main
after each green phase (shared-checkout rule).

---

## 2. F0 — FX core (foundation, blocking)

**Files:** new `channel/h3/engine/fx-core.js` (pools, shaders, curves), `fx-events.js` (schema, bake, expansion),
`fx-light.js` (light pool, flicker), `fx-camera.js` (shake / flash impulses). Hook in `director.js` next to
`createFxSystem` (`:330`) and call `apply(t)` right after `fx.update` (`:963`). `fx.js` (rain / gunfire) stays as it is.

Tasks:
1. **Event schema** `scene.fx[]` (scene time, not `world.fx` which stays ambience):
   `{ id, kind, t, at: [x,y,z] | { actor, point } | { item, point } | { prefab, point }, ...params }`.
   `until` / `die: [t, dur]` for things that end. Schema check in `pipeline/h3/validate.mjs`.
2. **Event bake** at mount: resolve `{ actor, point }` / item `flame` points to world positions at `t` by posing the scene
   (same method as the muzzle bake, `director.js:805-817`). Moving sources (a carried torch) are sampled each frame instead.
3. **Particle pools** (`InstancedMesh` + camera-facing billboard in the vertex shader), one per family:
   `flame` (tongues), `smoke` (soft puffs), `dust`, `spark` (stretched streaks), `ember` (tiny glowing dots), `chunk` (3-D
   debris, lit). Per-instance attributes: seed, birth time, origin, velocity, life, size curve id. The shader computes
   position and look from `uTime` — the CPU only writes attributes at mount.
4. **Look shaders**, matched to the H3 look (ink outline, flat colour):
   - flame: noise-scrolled tongue mask, 3 toon bands (white-yellow core, orange, dark-red edge), a thin dark rim drawn IN the
     shader on the outer mass only (one outline for overlapping tongues, the H2 F17 rule);
   - smoke / dust: soft-edged puff with 2–3 toon bands, edges broken by noise (no hard sides, no identical scallops), colour
     from a grey / brown / white palette, `inkMask` when thick;
   - spark / ember: emissive streak / dot, halo for the default (no-bloom) look.
5. **Light pool** (`fx-light.js`): 4–6 `PointLight`s at intensity 0 mounted once; each frame the strongest active sources
   (fireball flash, fires by size, burning bodies, torches) take the slots; flicker = hashed noise of `t`. Existing world
   lights with `flickerOnBoom` react to any blast (generalise `boomShakeFrom`).
6. **Camera impulses** (`fx-camera.js`): `shake(at, power, dur)` decays with distance to the camera, hashed noise (seekable);
   `flash(t, strength, dur)` = a uniform added in the composite pass (`renderer.js` / `cine.js`). Only `explosion`,
   `collapse` and kinds that ask for it may call them (gate `SHAKE_NOT_BIG`).
7. **FX event output**: `fxTimeline()` returns `[ { t, kind, at, power, screenShare } ]` for foley (F9) and for gates.
8. **Test stage** `episodes/_h3_fx_test/` + generator `pipeline/h3/motion-fx.mjs` (one stage per demo:
   `--demo fire|smoke|blast|glass|wall|car|douse`), rendered with `snapshot.mjs` / `render.mjs`.
9. **Seek gate** `pipeline/h3/fx-seek-check.mjs`: render frame `t` cold, then after seeking `t+3`, `t-2`, back to `t` → the
   pixels must be identical (catches any hidden per-frame state). Runs in every phase.
10. **Perf budget**: measure frame time on the test stage (target ≤ +25 % over the same stage without FX at the busiest
    frame); pool sizes capped per kind, overflow = gate `FX_POOL_OVERFLOW`.

**Owner check:** a sample sheet — fire style A (toon bands + ink rim) vs B (softer, glowier) and smoke A vs B, in the default
and the cine look — before F1 / F2 build on one style.

---

## 3. F1 — Fire

Port of H2 F17 + `fire` + `fuel_sheet` + `path_fire` + small fires kit.

1. **Flame unit** (3-D F17): a cluster of 3–5 tongue billboards around a centre, height `h`, width ≈ 0.27 × h, swaying tips,
   flicks that break off the top and fade. Size cap near the lens (no flat blobs filling the frame).
2. **`fire { at, w, h, from, grow, until, die: [t, dur], gas, wind }`** — a wide fire gets more units, not fatter ones;
   `gas: true` = blue hob flame. **Fire row**: fires on one line / polygon merge into one front (`line: [[x,z]…]`,
   `poly: [[x,z]…]` spread units along it).
3. **`smoke` from fire**: every fire > small emits a column (F2 `smoke_column`) unless `smoke: false`.
4. **`fuel_sheet { poly, from, at, dur, sheen, ignite: { at, edge, speed }, burn, low, burnt, die, view: "top" }`**: a ground
   decal that spreads from `from` (rainbow sheen), then a fire front runs across it and settles into a low carpet; `burnt`
   leaves a char decal. `view: "top"` = the plan-view bed for mass kills seen from above.
5. **`path_fire { line | paths, width, from, speed, h, wind, die, burnt }`**: fire running along ground lines (expands into
   fuel sheets).
6. **Small fires** (prefab-like FX bound to an item / spot): `campfire` (laid → smoke → flame → blaze → embers → out),
   `bonfire`, `bin_fire`, `candle`, `lantern`, `torch` / `rag_torch` (on an item `flame` point, follows the hand), `stove`
   (gas), `embers`. Item kit models with `flame` points (`camp`, `camp_cook`, `burner_wand`, `throwable`) light up.
7. **Steps for actors** (motion tracks): `strike` (match / lighter), `light { target }` (needs a flame source — gate
   `FIRE_NO_SOURCE`), `blow`, `fan`, `blow_out`.
8. **Fire light**: each fire feeds the light pool (warm, flickering, strength by size); figures near it get the light from the
   real 3-D lighting — no tint on figures.
9. **Burnt ground**: `scorch` decal (also used by F3), ≥ 10 mm off the floor (no z-fighting).
10. Demo: a fire row on a street, a fuel sheet lit and running, a campfire life cycle, a torch carried through a dark room.

---

## 4. F2 — Smoke, dust, steam

1. **`smoke_column { at, from, rate, h, wind, dark, until }`** — the rising plume of a fire / wreck, drifting with the wind,
   widening with height.
2. **`room_smoke { box, from, fill, low, alpha, soft, clear }`** — a layer that comes down from the ceiling and fills the room,
   drawn over the figures (slab stack of soft puffs with noise-broken edges, `inkMask`), `clear` thins it out.
3. **`smoke_grenade { at, t, dur, spread, color }`**, **`tear_gas`** (pale, low, spreading), **`smoke_path`** (a trail),
   **`fog_bank`**.
4. **Dust**: `dust_billow { x0, x1, y, h, hang }`, `dust_wave` (rolls out from a collapse / blast along the ground),
   `door_dust`, `dust_plume`.
5. **Air**: `motes { kind: ash|dust|paper|embers, box, density }` floating particles.
6. **Steam**: from pots, doused fires, water on hot metal (F8 uses it).
7. **Actor reactions** (motion library, mocap where possible): `cough_bent`, `hand_over_mouth`, `smoke_crouch` (walk low),
   `smoke_cover`. A gate notes figures inside dense smoke with no reaction (advice only, gate lean).
8. Demo: a room filling with smoke while a figure crawls out, a smoke grenade in a street, a dust wave.

---

## 5. F3 — Explosion + blast reactions

1. **`explosion { at, t, size, debris, ring, smoke, ground, scorch, linger, wind, shake, flash, kill: { r, r2 }, front }`**,
   timed like H2 motion 45:
   - t+0: white flash (camera flash + light pulse);
   - fireball: one flame mass, white core → orange → dark-red edge, expands fast and cools into grey smoke;
   - the smoke becomes a column that lingers (`linger`) and drifts (`wind`);
   - a shock ring + a dust ring roll out along the ground;
   - debris arcs out and lands where it falls (F5 `chunk` pool), sparks;
   - scorch decal + smouldering bits stay for the rest of the scene;
   - camera shake by distance; world lights flicker.
2. **Blast contact expansion** in `compileSceneTracks` (next to the vehicle auto-fall, `motion-track.js:2400-2432`): every
   actor within the zones gets a fall contact with `cause: "blast"`, `from: at`:
   - **near** (< r): thrown away (throw scale by distance), lands, gets up (`rise`) — the dead near a blast are killed (dust
     puff, lie still); optional sever on zombies (`sever: true`, uses `sever.js`, bloodless);
   - **mid** (< r2): knocked down / onto the backside / `blast_kneel`;
   - **far**: flinch, `shield_face`, `shield_duck`;
   - actor opt-out `blast: false | "flinch" | "knock"`.
3. **Variants sharing the look:**
   - `grenade { from, to, fuse, size }` — thrown arc (closed form), bounce, roll, then explosion; step `throw_grenade`;
   - `molotov` — step `light_molotov` + `throw_molotov { to, spread, burn }`: spinning bottle with burning rag, smash
     (glass + flame burst), a fuel sheet pool (F1), the dead in it burn (F4);
   - `door_blast { door, charge, chargeAt }` — the leaf flies (F5);
   - `floor_charge` — white blast with no fire, crater;
   - `gas_tank` / `propane` — a bigger blast with a lingering fire.
4. **Aftermath**: scorch, debris and the column persist to the end of the scene (pure: they are scene events, so any later `t`
   just draws them in their "settled" state).
5. Demo: a grenade in a group of the dead (near / mid / far zones), a molotov on a crowd, a door blast.

---

## 6. F4 — Burning figures + fire vs crowds

1. Actor **`burn { at, run, fall, out }`**: a flame mantle bound to the bones (small flame units at chest / shoulders / head,
   follow the skeleton), clips `burn_run` / `burn_stagger` / `burn_flail` (mocap if the set has them, else procedural
   layers), then fall, char (a charcoal material swap on the body — the only allowed colour change, it is a state, not a
   distance tint), smoulder with glowing specks and thin smoke for ~12 s.
2. Fire **contact**: an actor that enters a fire / fuel sheet area gets `burn` automatically (unless `fireproof`).
3. **Crowd fire front**: the dead inside a burning area burn and fall; those at 3.5–8.5 m flee from the front; seen from above
   they slump and lie where they fell (top-down rule). Bodies stay (piles rule 2026-12-09).
4. Burning bodies feed the light pool.
5. Demo: a molotov line stopping a horde, a burning zombie running then falling.

---

## 7. F5 — Debris system + glass, doors, walls

1. **`fx-debris.js`**: a shared pool of 3-D chunks (InstancedMesh per material: glass, brick, concrete, wood, metal) with the
   closed-form throw of `sever.js` (arc → one bounce → slide → rest), hashed per piece; resting pieces stay for the scene.
2. **Pre-fracture at mount**: a pane / wall / door split into pieces (Voronoi cells in its plane, thickness kept); intact mesh
   shown until the break time, then the pieces take over (no geometry built per frame).
4. **Glass**: prefab `glass_pane { crackAt, breakAt, from, sheet }` — crack decal grows, then shards fly away from the impact
   or fall; `sheet: true` tips over whole and shatters on the ground; existing glass in `hinged_door` / `cell_door` /
   windows gets a `breakAt`. Actor step `fall_through` (motion segment or contact, or auto-triggered by `glass { skylight: true, by }`)
   drops the actor cleanly through the roof pane while shattering shards downward.
4. **Doors**: `door_blast` (leaf off its hinges, flies, lands), `breach` (gives a little on each hit, then bursts), boarded
   doors whose boards snap.
5. **Walls**: `wall_box { breakAt, hole: poly, from, kind: brick|concrete|plaster }` — chunks blow out, a hole remains,
   dust; `brick_breach` (pickaxe makes a hole step by step).
6. **Colliders** follow: the prefab's `update(t)` re-sets / removes its collider at the break (`cell_door` pattern).
7. **Gates**: `DEBRIS_IN_PREFAB` (debris must not be a child of a wall the cutaway can hide), COPLANAR check on crack decals,
   pieces never inside the floor.
8. Demo: a car through a shop window, a door blast, a wall breach, a figure through a skylight.

---

## 8. F6 — Big structures

1. **`collapse { box, kind: frame|tunnel|floor, at, charge }`**: beams and slabs fall in order, dust wave, shake.
2. **`roof_fold { columns, slabs, sag, settled }`**, **`beam_fall`**, **`facade_fold { rows, cols, peel }`** (a building face
   peels and falls), **`stack_fall`** (shelves / crates topple in a chain).
3. City buildings are merged per tile (`city.js:114-160`), so a building that collapses must be a separate prefab placed on
   its lot (atlas `featured` lots), not the merged tile mesh.
4. Bodies under falling slabs: killed (dust puff) — `kill.under`.
5. Demo: a roof that sags then folds onto a crowd; a bridge span blown.

---

## 9. F7 — Vehicles

1. **State over time**: `kit_item` prefab (loads a kit model with `makeItem`) with `states: [{ at, state }]` — swaps clean →
   `wrecked` → `burnt` with `showAt` / `hideAt` under a smoke / flash cover; or a `soot` uniform 0..1 that darkens the body
   gradually.
2. **Engine fire**: bonnet smoke → flames at the engine / `flame` points → burnt state.
3. **Fuel tank blast**: explosion (F3) + the car lifts, spins and lands upside down (closed-form arc + rotation), doors /
   bonnet fly (F5 chunks).
4. **Tip over / overturned**, **sparks** on metal scraping (plow shove), **glass** of the windows bursts on a crash.
5. `scene.vehicles` box models get the kit models (bridge to `motion-vehicle.js`).
6. Demo: a car crash → smoke → fire → blast → burnt wreck.

---

## 10. F8 — Water vs fire (BUILT 2026-12-10)

`channel/h3/engine/fx-water.js` + `fx-core.js` (`water` droplet shader/pool) + `fx-scene.js` + `motion-props.js` + `clips/acting2.js` + `clips/combat2.js` + `motion-vehicle.js`:
1. **Extinguisher (`spray`)**: actor step `spray { target, agent: powder|co2 }` or `scene.fx` event — tank/nozzle rig prop (`attachExtinguisher`) + clips (`ext_spray`, `ext_spray_low`, `ext_spray_high`, `ext_pin`, `ext_guard`) + melee blows (`ext_ram`, `ext_smash`, `ext_hook`, `ext_drop`, guarded against zombie use in `combat-levels.js`); crisp white cone stopped by first body/wall, fires die with steam bursts; standing/charging zombies hit in the face/upper body by the cone automatically recoil and become blinded (`sprayBlindEvents` → `z_blind_recoil` → `z_blind` / `z_blind_stumble` + `dead_blind` expression; opt-out `blind: false` on event or `blindReact: false` on cast).
2. **Hose / water cannon (`hose` / `water_cannon`)**: pressurized ballistic jets raycast against walls/actors/floor with splash + wet puddle decals + optional knockdown (`waterKnockEvents`); `hose` renders flexible canvas hose line from `fire_engine` anchor to nozzle; `water_cannon` auto-aims turret joint (`sweep` or keyframed/static `target`).
3. **Ceiling sprinklers (`sprinkler`)**: `heads` / `box` emit sprinkler nozzles + rain drops + wet floor sheen, douse fires, and thin `room_smoke` via `sprinklerSmokeFactor` (ending actor coughs cleanly).
4. **Open-air rain & cover**: `world.sky` rain or `world.fx.rainBox` puts out uncovered fires (`rainAt`), while covered fires (`shelter`, roof slab above, `covered: true`, `waterproof: true`) keep burning.
5. **`douse { with: water|dirt|stomp|blanket }`** + **directional `steam`** (`steam { dir|to, speed, spread, alpha }`): water splashes/bucket prop + steam, dirt clods/mound, foot stomp ash/sparks, 3-D flame-retardant blanket drape mesh.
6. **Gate**: `[FIRE_UNDER_WATER]` in `pipeline/h3/fx-check.mjs` (flags fires scheduled to burn inside sprinkler/rain without cover), pool budget `water: 12000`.
7. **Demo**: `node pipeline/h3/motion-water.mjs` → `episodes/_h3_water_test/` (21 s, all F8 mechanics + skylight `fall_through`, 0.000 seek drift).

---

## 11. F9 — Sound, gates, docs

1. **Auto-foley (BUILT — `pipeline/h3/fx-foley.mjs`)**: reads `fxScene.timeline()`, `expandFx`, `waterSources`, `trackEvents(track)` + `track.adds` (`cough`), `scene.shots`, `world.prefabs` doors, `crowdSim.doors`, and `scene.vehicles` → generates spatialized, voice-ducked WAV stem `foley_auto.wav` automatically attached to `scene.audio.foley` by `pipeline/h3/build.mjs` and `pipeline/h3/episode.mjs` (skipped when `scene.audio.fx` / `scene.audio.foley` already exists unless `scene.foley === true`, or disabled when `scene.foley === false`).
   - Classes: footsteps (surface-aware walk/run/wade), falls, melee/weapon strikes + swings + pins, gunfire, doors + crowd door rattle/burst, `bang-near` / `bang-in` / `bang-far` by camera distance, `debris-fall`, `ignite` / `ignite-small`, `throw-burn`, `glass-crack` / `glass-smash` / `cp-glass-burst`, `fire-bed` / `fire-roar` (by screen share of fire ≥ 5 % / 25 %), `smoke-hiss` / `douse-hiss`, `cough`, `sprinkler-burst`, `water-spray-jet` / `water-main-gush`, `smother` / `dirt-throw` / `stomp-embers`, `car-skid-thud` / `tyre-wall-hit` / `cabin-crash` / `cp-clang` / `cp-scrape-metal`, `stack-groan` / `stack-crash` / `dust-rumble`.
   - CLI: `node pipeline/h3/fx-foley.mjs <stageDir> [--out <wav>] [--attach] [--dry-run] [--report] [--json] [--force]`. Names reuse `channel/audio/library.json` + `foley_kit.json`; hand-planned `scene.sfx` of the same class suppresses automatic cues. Ambience beds stay long and seamless (owner 2026-10-18).
2. **Gates** in `validate.mjs` (gate lean: breakage blocks, taste = advice): `FX_SCHEMA`, `FX_POOL_OVERFLOW`, seek check,
   `SHAKE_NOT_BIG`, `FIRE_NO_SOURCE`, `DEBRIS_IN_PREFAB`, COPLANAR on decals (block); smoke with no reaction, fire with no
   light, blast with no aftermath (advice).
3. **Docs**: `docs/h3-fx.md` (every FX kind with params and a picture), module map in `docs/h3-architecture.md`, a 1-line
   entry in `CLAUDE.md`, memory note; this roadmap marked done phase by phase.
4. Final reel: every demo stage in one render for the owner.

---

## 12. Open questions for the owner

1. Fire / smoke style: toon bands + ink rim (matches the H3 ink look) or softer and glowier? (F0 sample sheet answers it.)
2. Blast on the dead: thrown and killed only, or also limbs off (bloodless, like the heavy gun)?
3. Burning figures: OK to char the body (charcoal colour) after a burn, as H2 does?
4. Which episode / scene will use it first? It sets the order of F3–F8 after F0–F2.
